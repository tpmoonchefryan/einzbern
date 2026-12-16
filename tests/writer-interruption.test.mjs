// SPDX-License-Identifier: Apache-2.0
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createProject, initializeLibrary } from "../dist/build/packages/core/src/workspace.js";
import { readOrCreateDevice } from "../dist/build/packages/core/src/device-identity.js";
import { openLibrary } from "../dist/build/packages/core/src/ether-library.js";
import { appendToOwnStream, appendStreamEvents, buildStreamEvents, emptyStreamManifest, readStreamManifest, withLibraryWriteLock } from "../dist/build/packages/core/src/akasha.js";

const occurredAt = "2026-12-16T00:00:00.000Z";
const request = { externalKey: "beta", name: "Beta", occurredAt };
const drafts = [{ occurredAt, payload: {} }];
if (process.argv[2] === "foreign") {
  const library = await openLibrary(process.argv[3]);
  const { device } = await readOrCreateDevice();
  const manifest = emptyStreamManifest(library, device);
  await assert.rejects(appendToOwnStream(library, device, drafts, { timeoutMs: 100 }), /bound writer/);
  await assert.rejects(appendStreamEvents(library, manifest, buildStreamEvents(manifest, drafts, 1)), /bound writer/);
} else if (process.argv[2] === "interrupt") {
  const rename = fs.rename;
  fs.rename = async (from, to) => {
    if (to === process.argv[4] && JSON.parse(await fs.readFile(from, "utf8")).sequence === 1) process.exit(73);
    return rename(from, to);
  };
  syncBuiltinESMExports();
  await createProject(process.argv[3], request);
} else test("bound writer rejects foreign append and resumes only verified first commit", async t => {
  const dir = await fs.realpath(await fs.mkdtemp(join(tmpdir(), "writer-")));
  const root = join(dir, "library");
  const home = join(dir, "b");
  const saved = { ...process.env };
  t.after(async () => {
    for (const name of ["EINZBERN_HOME", "EINZBERN_LIBRARY_WRITER"]) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
    await fs.rm(dir, { recursive: true, force: true });
  });
  delete process.env.EINZBERN_LIBRARY_WRITER;
  process.env.EINZBERN_HOME = join(dir, "a");
  await initializeLibrary({ root, createdAt: occurredAt });
  await createProject(root, { ...request, externalKey: "alpha" });
  const library = await openLibrary(root);
  const libraryId = library.manifest.libraryId;
  const { device: a } = await readOrCreateDevice();
  const { device: b } = await readOrCreateDevice({ home });
  process.env.EINZBERN_LIBRARY_WRITER = JSON.stringify({ root, libraryId, home: process.env.EINZBERN_HOME, deviceId: a.deviceId });
  process.env.EINZBERN_HOME = home;
  const stream = join(root, "akasha", b.deviceId);
  const binding = process.env.EINZBERN_LIBRARY_WRITER;
  delete process.env.EINZBERN_LIBRARY_WRITER;
  await withLibraryWriteLock(library, async () => {
    const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "foreign", root], {
      encoding: "utf8", env: { ...process.env, EINZBERN_LIBRARY_WRITER: binding },
    });
    assert.equal(child.status, 0, child.stderr);
  }, { home });
  await assert.rejects(fs.stat(stream), { code: "ENOENT" });
  process.env.EINZBERN_LIBRARY_WRITER = JSON.stringify({ root, libraryId, home, deviceId: b.deviceId, enroll: true });
  await fs.mkdir(stream);
  await assert.rejects(createProject(root, request));
  await fs.rmdir(stream);
  const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "interrupt", root, join(stream, "manifest.json")], { encoding: "utf8" });
  assert.equal(child.status, 73, child.stderr);
  assert.equal(await readStreamManifest(root, b.deviceId), null);
  assert.equal(JSON.parse(await fs.readFile(join(stream, "00000001.ndjson"), "utf8")).sequence, 1);
  const snapshot = async () => Promise.all((await fs.readdir(stream)).sort().map(name => fs.readFile(join(stream, name))));
  const before = await snapshot();
  await assert.rejects(createProject(root, { ...request, name: "Other" }));
  for (const file of [join(root, "retired-" + b.deviceId + ".json"), join(stream, "retirement.json"), join(stream, "unknown")]) {
    await fs.writeFile(file, "unknown");
    await assert.rejects(createProject(root, request));
    assert.equal(await fs.readFile(file, "utf8"), "unknown");
    await fs.unlink(file);
  }
  assert.deepEqual(await snapshot(), before);
  await createProject(root, request);
  assert.equal((await readStreamManifest(root, b.deviceId)).sequence, 1);
  await assert.rejects(createProject(root, request));
  await fs.unlink(join(stream, "manifest.json"));
  const old = await snapshot();
  await assert.rejects(createProject(root, request));
  assert.deepEqual(await snapshot(), old);
});
