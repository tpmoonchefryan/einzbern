// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import test from "node:test";
import { syncBuiltinESMExports } from "node:module";
import fsPromises, { link, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { appendToOwnStream, createLibrary, readStreamEvents, readStreamManifest, streamDirectory } from "../dist/build/packages/core/src/index.js";
import { bindStreamWrites } from "../dist/build/packages/core/src/akasha-write-boundary.js";

async function fixture(t) {
  const base = await realpath(await mkdtemp(join(tmpdir(), "akasha-boundary-")));
  t.after(() => rm(base, { recursive: true, force: true }));
  const library = await createLibrary(join(base, ".ether"), { createdAt: "2026-09-26T00:00:00Z" });
  const device = { deviceId: "a".repeat(32), displayName: "desk" };
  const directory = streamDirectory(library.root, device.deviceId);
  const append = (index = 1) => appendToOwnStream(library, device, [{
    occurredAt: "2026-09-26T00:00:01Z", payload: { operation: "test.noted", index },
  }], { home: join(base, "device-home") });
  return { base, library, directory, append };
}

test("stream append refuses a linked device directory", async (t) => {
  const { base, directory, append } = await fixture(t);
  const other = join(base, "other");
  await mkdir(other);
  await symlink(other, directory, process.platform === "win32" ? "junction" : "dir");
  await assert.rejects(append);
  assert.deepEqual(await readdir(other), []);
});

test("stream append preserves a multiply linked uncommitted segment", async (t) => {
  const { base, directory, append } = await fixture(t);
  await mkdir(directory);
  const other = join(base, "other");
  await writeFile(other, "preserved");
  await link(other, join(directory, "00000001.ndjson"));
  await assert.rejects(append);
  assert.equal(await readFile(other, "utf8"), "preserved");
});

test("manifest replacement detects a different ordinary directory at the same path", async (t) => {
  const { library, directory } = await fixture(t);
  await mkdir(directory);
  const writes = await bindStreamWrites(library.root, directory, () => { throw new Error("changed"); });
  await rename(directory, directory + "-saved");
  await mkdir(directory);
  await assert.rejects(writes.replace(join(directory, "manifest.json"), "{}"), /changed/);
  assert.deepEqual(await readdir(directory), []);
});

for (const level of ["device", "events"]) {
  test(`923: replacing the ${level} directory between segment flush and commit preserves the previous stream and allows retry`, async t => {
    const { base, library, directory, append } = await fixture(t);
    const first = await append();
    const segment = first.manifest.segments[0];
    const displaced = level === "device" ? directory : dirname(directory);
    const saved = join(base, "saved");
    const original = fsPromises.readFile;
    let changed = false;
    // Use the real segment readback as a barrier. A competing directory change
    // completes after the flush, before the manifest replacement can start.
    fsPromises.readFile = async (path, ...args) => {
      const bytes = await original(path, ...args);
      if (!changed && path === join(directory, segment.name) && bytes.length > segment.bytes) {
        await rename(displaced, saved);
        await mkdir(directory, { recursive: true });
        await writeFile(join(directory, "manifest.json"), "unrelated");
        changed = true;
      }
      return bytes;
    };
    syncBuiltinESMExports();
    try {
      await assert.rejects(append(2), error => error.reasonCode === "AKASHA_INPUT_INVALID");
    } finally {
      fsPromises.readFile = original;
      syncBuiltinESMExports();
    }
    assert.equal(changed, true);
    assert.deepEqual(await readdir(directory), ["manifest.json"]);
    assert.equal(await readFile(join(directory, "manifest.json"), "utf8"), "unrelated");
    await rename(displaced, join(base, "unrelated"));
    await rename(saved, displaced);
    const manifest = await readStreamManifest(library.root, first.manifest.deviceId);
    assert.deepEqual(manifest, first.manifest);
    assert.deepEqual(await readStreamEvents(library.root, manifest), first.events);
    const retry = await append(3);
    const events = await readStreamEvents(library.root, retry.manifest);
    assert.deepEqual(events.map(event => [event.sequence, event.payload.index]), [[1, 1], [2, 3]]);
  });
}
