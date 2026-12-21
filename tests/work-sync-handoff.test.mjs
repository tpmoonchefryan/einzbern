// SPDX-License-Identifier: Apache-2.0
import { asPinnedDevice } from "./helpers/device-home.mjs";
import { enrollWriter } from "./helpers/library-writer.mjs";
import assert from "node:assert/strict";
import { cp, mkdtemp, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runCli } from "../dist/build/packages/cli/src/index.js";
import { createLibrary, materializeWorkspaceFromGenesis, streamDirectory } from "../dist/build/packages/core/src/index.js";

async function cli(root, command, ...args) {
  if (command !== "work-show") args.push("--at", "2026-09-26T00:01:00Z");
  let output = "";
  await runCli([command, "--workspace", root, ...args], { write: (value) => { output += value; } });
  return JSON.parse(output);
}

const show = (root, id) => cli(root, "work-show", "--id", id);
const move = (root, id, summary, revision = 1, status = "ready") =>
  cli(root, "work-transition", "--id", id, "--expected-revision", String(revision), "--status", status, "--summary", summary);

for (const first of ["a", "b"]) {
  test("925: verify effective content after offline edits, first writer " + first, async (t) => {
    const base = await realpath(await mkdtemp(join(tmpdir(), "work-sync-")));
    t.after(() => rm(base, { recursive: true, force: true }));
    const desk = join(base, "desk");
    const laptop = join(base, "laptop");
    const a = "a".repeat(32);
    const b = "b".repeat(32);
    const transfer = (from, to, device) => cp(streamDirectory(from, device), streamDirectory(to, device), { recursive: true });
    await asPinnedDevice(async (deskHome) => {
      await createLibrary(desk, { createdAt: "2026-09-26T00:00:00Z", projectName: "Sync" });
      const project = await cli(desk, "project-create", "--external-key", "SYNC", "--name", "Sync");
      const create = async (key) => (await cli(desk, "work-create", "--project-id", project.record.id,
        "--external-key", key, "--kind", "Initiative", "--title", key, "--status", "planned")).record.id;
      const id = await create("SYNC-1");
      const other = await create("SYNC-2");
      await cp(desk, laptop, { recursive: true });
      const editDesk = () => move(desk, id, "Check two rows.");
      if (first === "a") await editDesk();
      await asPinnedDevice(async (home) => {
        await enrollWriter(laptop, home, () => move(laptop, id, "Check three rows."));
        const event = (await materializeWorkspaceFromGenesis(laptop)).events.at(-1);
        assert.equal(event.deviceId, b);
        const local = await show(laptop, id);
        assert.equal(local.record.revision, 2);
        assert.equal(local.record.summary, "Check three rows.");
        assert.equal(local.rejectedEvents, undefined);
        if (first === "b") {
          const previous = process.env.EINZBERN_HOME;
          try {
            process.env.EINZBERN_HOME = deskHome;
            await editDesk();
          } finally {
            process.env.EINZBERN_HOME = previous;
          }
        }
        assert.equal((await show(desk, id)).record.summary, "Check two rows.");
        const streams = [[desk, laptop, a], [laptop, desk, b]];
        for (const args of first === "a" ? streams : streams.reverse()) await transfer(...args);
        for (const root of [desk, laptop]) {
          const replay = await materializeWorkspaceFromGenesis(root);
          const received = replay.events.find((e) => e.deviceId === b && e.id === event.id);
          assert.equal(received.eventHash, event.eventHash);
          const merged = await show(root, id);
          assert.equal(merged.workspaceId, local.workspaceId);
          assert.equal(merged.record.id, id);
          assert.equal(merged.record.revision, local.record.revision);
          assert.equal(merged.record.summary, "Check two rows.");
          assert.deepEqual(merged.rejectedEvents.map(({ deviceId, eventId }) => [deviceId, eventId]), [[b, event.id]]);
        }
        await move(laptop, other, "Independent.");
        assert.equal((await show(laptop, other)).rejectedEvents, undefined);
        await move(laptop, id, "Reconciled.", 2, "active");
        await transfer(laptop, desk, b);
        for (const root of [desk, laptop]) {
          const recovered = await show(root, id);
          assert.equal(recovered.record.summary, "Reconciled.");
          assert.equal(recovered.record.revision, 3);
          assert.deepEqual(recovered.rejectedEvents.map(({ eventId }) => eventId), [event.id]);
          assert.equal((await show(root, other)).record.summary, "Independent.");
        }
      }, b);
    }, a);
  });
}
