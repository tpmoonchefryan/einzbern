// SPDX-License-Identifier: Apache-2.0

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("../portal.mjs", import.meta.url), "utf8");
const block = source.slice(source.indexOf("async function agentsRead("), source.indexOf("async function agentsWrite("));
const agentsReader = (read) => new Function("readProse", "ambiguousProse", "proseTarget", "currentProseRoot", `${block}\nreturn agentsRead;`)(read, () => null, () => "/project/AGENTS.md", () => "/project");

test("prose reads preserve successful content and treat only ENOENT as an empty editor", async () => {
  for (const text of ["", "# Project instructions\n"]) {
    const result = await agentsReader(async () => text)("AGENTS.md");
    assert.equal(result.status, 200);
    assert.equal(result.body.ok, true);
    assert.equal(result.body.text, text);
  }
  const absent = await agentsReader(async () => { throw Object.assign(new Error("absent"), { code: "ENOENT" }); })("AGENTS.md");
  assert.equal(absent.status, 200);
  assert.equal(absent.body.ok, true);
  assert.equal(absent.body.text, "");
});

test("prose read failures are structured and never expose private contents or filesystem errors", async () => {
  for (const code of ["EACCES", "EIO", "EISDIR", undefined]) {
    const result = await agentsReader(async () => { throw Object.assign(new Error("PRIVATE CONTENT /private/file"), { code }); })("AGENTS.md");
    assert.deepEqual(result, { status: 500, body: { ok: false, reasonCode: "PORTAL_INTERNAL_ERROR", file: "AGENTS.md", error: "Unable to read project instructions." } });
    assert.equal(Object.hasOwn(result.body, "text"), false);
  }
});

test("prose read failures have a localized explanation", async () => {
  const { languages, translator } = await import("../atelier/copy.mjs");
  assert.equal(new Set(languages.map(({ id }) => translator(id)("failed"))).size, languages.length);
});

test("921: managed read and save reject replaced directories without exposing or overwriting prose", async t => {
  const fs = await import("node:fs/promises");
  const { constants } = await import("node:fs");
  const { dirname, join } = await import("node:path");
  const { tmpdir } = await import("node:os");
  const base = await fs.realpath(await fs.mkdtemp(join(tmpdir(), "em921-")));
  t.after(() => fs.rm(base, { recursive: true, force: true }));
  const root = join(base, "managed");
  const path = join(root, "AGENTS.md");
  await fs.mkdir(root);
  await fs.writeFile(path, "original");
  const block = source.slice(source.indexOf("const proseEscape ="), source.indexOf("const apiAlias ="));
  const build = (lstat, onRead) => new Function("lstat", "open", "realpath", "constants", "dirname",
    "managedOutputProjection", "proseTarget", "rulesProjection", block + "\nreturn { agentsRead, agentsWrite };")(
    lstat, async (...args) => {
      const handle = await fs.open(...args);
      if (onRead) {
        const read = handle.readFile.bind(handle);
        handle.readFile = async (...options) => {
          const value = await read(...options);
          await onRead();
          return value;
        };
      }
      return handle;
    }, fs.realpath, constants, dirname, async () => ({ ok: true, projectPath: root, directoryExists: true }),
    () => path, async () => ({ ok: true }));
  const body = { file: "AGENTS.md", expectedPath: path, expectedText: "original", text: "saved" };
  const normal = build(fs.lstat);
  assert.equal((await normal.agentsRead(body.file, true)).body.text, "original");
  assert.equal((await normal.agentsWrite(body, true)).body.matches, true);
  assert.equal((await normal.agentsWrite(body, true)).status, 409);
  await fs.writeFile(path, "original");
  // Replace the directory after the first handle closes, before the writer opens it.
  let finishedRead = false;
  let checked = false;
  const writer = build(async (name, options) => {
    if (finishedRead && name === root) {
      if (checked) {
        finishedRead = false;
        await fs.rename(root, join(base, "old"));
        await fs.mkdir(root);
        await fs.writeFile(path, "original");
      }
      checked = true;
    }
    return fs.lstat(name, options);
  }, () => { finishedRead = true; });
  await assert.rejects(writer.agentsWrite(body, true), { code: "PORTAL_PATH_ESCAPE" });
  assert.equal(await fs.readFile(path, "utf8"), "original");
  assert.equal(await fs.readFile(join(base, "old", body.file), "utf8"), "original");
  let moved = false;
  const reader = build(async (name, options) => {
    if (!moved && name === path) {
      moved = true;
      await fs.rename(root, join(base, "previous"));
      await fs.mkdir(root);
      await fs.writeFile(path, "PRIVATE");
    }
    return fs.lstat(name, options);
  });
  const refused = await reader.agentsRead(body.file, true);
  assert.equal(refused.status, 409);
  assert.equal(refused.body.reasonCode, "PORTAL_PATH_ESCAPE");
  assert.ok(!JSON.stringify(refused).includes("PRIVATE"));
});
