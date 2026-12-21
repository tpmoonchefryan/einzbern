// SPDX-License-Identifier: Apache-2.0
import "./helpers/device-home.mjs";
import assert from "node:assert/strict";
import { cp, mkdtemp, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { appendToOwnStream, createLibrary, readAllStreams } from "../dist/build/packages/core/src/index.js";


test("922: synced streams need no second enrollment or snapshot approval", async (t) => {
  const base = await realpath(await mkdtemp(join(tmpdir(), "akasha-origin-")));
  t.after(() => rm(base, { recursive: true, force: true }));
  const sender = await createLibrary(join(base, "sender", ".ether"), { createdAt: "2026-09-26T00:00:00Z" });
  const receiver = join(base, "receiver", ".ether");
  const publish = () => cp(sender.root, receiver, { recursive: true });
  const write = (id, index) => appendToOwnStream(sender, { deviceId: id.repeat(32), displayName: "desk" }, [{
    occurredAt: "2026-09-26T00:00:01Z", payload: { operation: "test.noted", index },
  }], { home: join(base, id) });
  await write("a", 1);
  await publish();
  assert.equal((await readAllStreams(receiver)).events.length, 1);
  await write("a", 2);
  await write("b", 3);
  await publish();
  const current = await readAllStreams(receiver);
  assert.equal(current.events.length, 3);
  assert.equal(current.streams.length, 2);
});
