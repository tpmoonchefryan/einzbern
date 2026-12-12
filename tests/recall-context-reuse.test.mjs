// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import test from "node:test";
import { ATELIER_SURFACE, cli, cliProcess, instant, withSurface, workspaceFixture } from "./helpers/workspace-fixture.mjs";

test("755: a standalone decision survives a new session and an old reference identifies its replacement", async t => {
  const { workspace, projectId } = await workspaceFixture(t);
  const scope = ["--workspace", workspace, "--project-id", projectId];
  const record = (second, key, text, ...extra) => cli(["minutes-record", ...scope, "--at", instant(second),
    "--external-key", key, "--title", "修复计划", "--summary", text, "--decisions", text, ...extra]);
  const first = await record(2, "BUG-MIN-1", "这个 bug 明天修");
  assert.equal(first.verifiedReadback, true);
  assert.deepEqual((await cli(["work-list", "--workspace", workspace])).records, []);

  const ref = first.ids[0] + "#D1";
  const fresh = await cliProcess(["recall", ...scope, "--query", "BUG-MIN-1#D1", "--view", "candidates", "--at", instant(3)]);
  assert.equal(fresh.status, 0, fresh.stderr);
  const candidates = JSON.parse(fresh.stdout);
  assert.ok(candidates.context.some(line => line.endsWith(ref)));
  const read = second => cli(["recall-read", "--workspace", workspace, "--refs", ref, "--at", instant(second)]);
  const original = await read(4);
  assert.equal(original.headEventHash, candidates.headEventHash);
  assert.equal(original.records[0].record.decisions[0].text, "这个 bug 明天修");

  const replacement = await record(5, "BUG-MIN-2", "这个 bug 今天修", "--supersedes", "BUG-MIN-1#D1=D1");
  const current = await read(6);
  assert.notEqual(current.headEventHash, original.headEventHash);
  const decision = current.records[0].record.decisions[0];
  assert.equal(decision.status, "obsolete");
  assert.deepEqual(decision.supersededBy, { decision: replacement.ids[0] + "#D1", status: "valid", text: "这个 bug 今天修" });
});

test("755: project variables and candidate reads stay scoped when the goal changes", async t => {
  const { workspace, projectId } = await workspaceFixture(t);
  const base = ["--workspace", workspace];
  const other = await cli(["project-create", ...base, "--at", instant(2), "--external-key", "OTHER-PROJECT", "--name", "Other"]);
  const scope = [...base, "--project-id", projectId];
  await withSurface(ATELIER_SURFACE, () => cli(["variable-set", ...scope, "--at", instant(3),
    "--name", "task.category", "--type", "string", "--value", "main", "--exports", "agents"]));
  assert.deepEqual((await cli(["variable-list", ...scope])).variables.map(row => row.value), ["main"]);
  const otherScope = [...base, "--project-id", other.record.id];
  assert.deepEqual((await cli(["variable-list", ...otherScope])).variables, []);

  const create = async (kind, key, parent = "-") => {
    const item = await cli(["work-create", ...scope, "--at", instant(4), "--kind", kind, "--parent-id", parent,
      "--external-key", key, "--title", key, "--goal", "Export reports", "--acceptance", "Report downloads"]);
    return item.record.id;
  };
  const initiative = await create("Initiative", "REPORT-INIT-1");
  const epic = await create("Epic", "REPORT-EPIC-1", initiative);
  const story = await create("Story", "REPORT-STORY-1", epic);
  const query = second => ["--view", "candidates", "--query", "REPORT-STORY-1", "--at", instant(second)];
  assert.deepEqual((await cli(["recall", ...otherScope, ...query(5)])).context, []);
  const read = second => cli(["recall-read", ...base, "--refs", story, "--full", "true", "--at", instant(second)]);
  const prior = await read(5);
  assert.equal(prior.records[0].record.fields.goal, "Export reports");
  await cli(["work-annotate", ...base, "--id", story, "--at", instant(6), "--goal", "Export encrypted reports"]);
  const changed = await cli(["recall", ...scope, ...query(7)]);
  assert.ok(changed.context.some(line => line.endsWith(story)));
  assert.notEqual(changed.headEventHash, prior.headEventHash);
  const updated = await read(8);
  assert.equal(updated.headEventHash, changed.headEventHash);
  assert.equal(updated.records[0].record.fields.goal, "Export encrypted reports");
  assert.deepEqual(updated.records[0].context.records.map(row => row.workId), [story, epic, initiative]);
});
