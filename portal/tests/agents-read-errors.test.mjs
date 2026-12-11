// SPDX-License-Identifier: Apache-2.0

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("../portal.mjs", import.meta.url), "utf8");
const block = source.slice(source.indexOf("async function agentsRead("), source.indexOf("async function agentsWrite("));
const agentsReader = (read) => new Function("readFile", "ambiguousProse", "proseTarget", "currentProseRoot", `${block}\nreturn agentsRead;`)(read, () => null, () => "/project/AGENTS.md", () => "/project");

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
