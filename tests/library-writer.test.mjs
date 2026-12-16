// SPDX-License-Identifier: Apache-2.0
import test from "node:test";
import { createLibrary } from "../dist/build/packages/core/src/ether-library.js";
import { canonicalJson } from "../dist/build/packages/protocol/src/index.js";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, mkdir, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { requireLibraryWriter } from "../dist/build/packages/core/src/library-writer.js";
import { appendToOwnStream, emptyStreamManifest, withLibraryWriteLock } from "../dist/build/packages/core/src/akasha.js";
import { readDevice } from "../dist/build/packages/core/src/device-identity.js";

test("an isolated writer shares the device lock and cannot silently enroll", async t => {
  const base = await realpath(await mkdtemp(join(tmpdir(), "writer-")));
  const original = { ...process.env };
  t.after(async () => {
    for (const key of ["EINZBERN_HOME", "EINZBERN_LIBRARY_WRITER"]) {
      if (original[key] === undefined) delete process.env[key];
      else process.env[key] = original[key];
    }
    await rm(base, { recursive: true });
  });
  delete process.env.EINZBERN_LIBRARY_WRITER;
  const home = join(base, "a"), local = join(base, "b"), root = join(base, "library");
  const libraryId = "library:" + "a".repeat(24);
  const library = await createLibrary(root, { libraryId, createdAt: "2026-12-16T00:00:00Z" });
  process.env.EINZBERN_HOME = home;
  const { deviceId } = await requireLibraryWriter(root, libraryId);
  await mkdir(join(root, "akasha", deviceId), { recursive: true });
  await assert.rejects(requireLibraryWriter(root, libraryId), { reasonCode: "DEVICE_FILE_INVALID" });
  const manifest = emptyStreamManifest(library, await readDevice());
  await writeFile(join(root, "akasha", deviceId, "manifest.json"), canonicalJson(manifest));
  const denied = { reasonCode: "DEVICE_FILE_INVALID" };
  await assert.rejects(requireLibraryWriter(root, libraryId), denied);
  // A format floor alone cannot establish membership. Restart with a committed event.
  await rm(join(root, "akasha", deviceId), { recursive: true });
  const append = device => appendToOwnStream(library, device, [
    { occurredAt: "2026-12-16T00:00:00Z", payload: { type: "test" } },
  ], { workspaceWriter: true });
  assert.equal((await append(await readDevice())).manifest.sequence, 1);
  process.env.EINZBERN_HOME = local;
  await assert.rejects(requireLibraryWriter(root, libraryId), { reasonCode: "DEVICE_FILE_INVALID" });
  assert.equal(await readDevice(), null);
  const second = await requireLibraryWriter(base, "library:" + "b".repeat(24));
  await assert.rejects(requireLibraryWriter(root, libraryId), { reasonCode: "DEVICE_FILE_INVALID" });
  const binding = { home, root, libraryId, deviceId };
  process.env.EINZBERN_LIBRARY_WRITER = JSON.stringify(binding);
  assert.equal((await requireLibraryWriter(root, libraryId)).deviceId, deviceId);
  for (const mismatch of [{ root: base }, { libraryId: "other" }, { deviceId: second.deviceId }, { enroll: true }]) {
    process.env.EINZBERN_LIBRARY_WRITER = JSON.stringify({ ...binding, ...mismatch });
    await assert.rejects(requireLibraryWriter(root, libraryId), denied);
  }
  process.env.EINZBERN_LIBRARY_WRITER = JSON.stringify(binding);
  assert.equal((await append(await requireLibraryWriter(root, libraryId))).manifest.sequence, 2);
  assert.equal((await readDevice()).deviceId, second.deviceId);
  const enrollment = { ...binding, home: local, deviceId: second.deviceId, enroll: true };
  process.env.EINZBERN_LIBRARY_WRITER = JSON.stringify(enrollment);
  assert.equal((await append(await requireLibraryWriter(root, libraryId))).manifest.sequence, 1);
  delete process.env.EINZBERN_LIBRARY_WRITER;
  assert.equal((await requireLibraryWriter(root, libraryId)).deviceId, second.deviceId);
  process.env.EINZBERN_LIBRARY_WRITER = JSON.stringify(binding);
  assert.equal((await append(await requireLibraryWriter(root, libraryId))).manifest.sequence, 3);
  let busy = false;
  const write = async () => {
    assert.equal(busy, false);
    busy = true;
    await delay(40);
    busy = false;
  };
  await Promise.all([withLibraryWriteLock(library, write), withLibraryWriteLock(library, write, { home })]);
  await writeFile(join(root, "akasha", deviceId, "retirement.json"), "{}");
  await assert.rejects(requireLibraryWriter(root, libraryId), { reasonCode: "DEVICE_FILE_INVALID" });
  process.env.EINZBERN_LIBRARY_WRITER = JSON.stringify({ ...binding, deviceId: "0".repeat(32) });
  await assert.rejects(requireLibraryWriter(root, libraryId), { reasonCode: "DEVICE_FILE_INVALID" });
});
