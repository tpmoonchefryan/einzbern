// SPDX-License-Identifier: Apache-2.0
// TCRN-CROSS-STORY-474 AC1, AC2 at the CLI (TCRN-CROSS-SUB-304): the recall verb answers a prompt
// about nothing the library holds with nothing -- RECALL_NO_STRONG_HIT, no records, no context --
// and answers a prompt about a done Story with one line that carries its title, key, id, status and
// the titles of its Epic and Initiative. The unrelated prompts are the group the strong-hit
// threshold was calibrated on (tests/fixtures/retrieval-eval/negative-queries.json).

import "./helpers/device-home.mjs";
import { forgeOwnStream } from "./helpers/library-forge.mjs";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { governanceCandidates, governanceDecisions, governanceReview, governanceWorkCandidates, governanceWorkInputs } from "../dist/build/packages/core/src/recall-inputs.js";
import { COMMAND_CATALOG, runCli } from "../dist/build/packages/cli/src/index.js";
import { HOST_HOOK_EVENTS } from "../dist/build/packages/core/src/host-hooks.js";
import {
  captureKnowledgeUnit,
  createProject,
  createWork,
  deleteProject,
  initializeKnowledgeStore,
  initializeLibrary,
  recordMinutes,
  setWorkspaceSetting,
  transitionWork,
} from "../dist/build/packages/core/src/index.js";
import { RECALL_STRONG_TAU, resetRecallCache } from "../dist/build/packages/core/src/recall.js";
import { canonicalJson, canonicalSha256, deriveStableId } from "../dist/build/packages/protocol/src/index.js";

const at = (second) => `2026-09-26T14:00:${String(second).padStart(2, "0")}Z`;
const idOf = (key) => deriveStableId("work", key);

async function library(context) {
  const base = await realpath(await mkdtemp(join(tmpdir(), "einzbern-recall-cli-")));
  context.after(() => { rm(base, { recursive: true, force: true }); resetRecallCache(); });
  const workspace = join(base, "library");
  await initializeLibrary({ root: workspace, createdAt: at(0) });
  const projectId = (await createProject(workspace, { occurredAt: at(1), externalKey: "RC-PROJECT", name: "Recall CLI" })).projects[0].id;
  await createWork(workspace, { occurredAt: at(2), projectId, externalKey: "RC-INIT-1", kind: "Initiative", parentId: null, title: "检索只在强命中时提醒", goal: "让与库无关的提问得到空答案。" });
  await createWork(workspace, { occurredAt: at(3), projectId, externalKey: "RC-EPIC-1", kind: "Epic", parentId: idOf("RC-INIT-1"), title: "命中行与父链", goal: "每条命中是一行，带上级标题。" });
  await createWork(workspace, {
    occurredAt: at(4), projectId, externalKey: "RC-STORY-1", kind: "Story", parentId: idOf("RC-EPIC-1"), status: "active",
    title: "召回命中行显示史诗与倡议标题", goal: "命中行显示状态、键、编号与父链标题。",
    acceptance: "GIVEN 一条已完成的 Story WHEN 召回命中它 THEN 命中行含标题、编号、状态与父链", body: "今天起，命中行由统一的格式化函数产出。",
  });
  await transitionWork(workspace, { occurredAt: at(5), id: idOf("RC-STORY-1"), status: "done" });
  await createWork(workspace, {
    occurredAt: at(6), projectId, externalKey: "RC-STORY-2", kind: "Story", parentId: idOf("RC-EPIC-1"),
    title: "无关提问返回空答案", goal: "最高分低于阈值时不给答案。",
    acceptance: "GIVEN 一条与库无关的提问 WHEN 召回 THEN 答案为空", body: "推荐先跑检索评测再调阈值。",
  });
  await recordMinutes(workspace, {
    occurredAt: at(7), externalKey: "RC-MIN-1", projectId, title: "阈值校准纪要", summary: "阈值按无关查询组校准，写进夹具。",
    decisions: ["阈值取无关组最高分之上的最小步长。"], decidedBy: [], linkedWorkIds: [],
  });
  await initializeKnowledgeStore(workspace, { disposableAcknowledged: true });
  await captureKnowledgeUnit(workspace, {
    occurredAt: at(8), subject: "强命中阈值按库的规模校准", summary: "小库需要调低检索阈值", snippet: "库越小分数越低",
    tags: ["recall"], accountableOwnerId: deriveStableId("owner", "RC-OWNER"), body: "强命中阈值按库的规模校准。", externalKey: "RC-CARD-1",
  });
  return workspace;
}

async function recallOutput(workspace, query, extra = []) {
  let output = "";
  await runCli(["recall", "--workspace", workspace, "--at", at(30), "--query", query, "--allow-trailing", "true", ...extra], { write(value) { output = value; } });
  return output;
}

async function recallCli(workspace, query, extra = []) {
  return JSON.parse(await recallOutput(workspace, query, extra));
}

test("STORY-474 AC1 (CLI): the unrelated group is answered with nothing, and at threshold 0 it is not", async (context) => {
  const workspace = await library(context);
  const negatives = JSON.parse(await readFile(new URL("./fixtures/retrieval-eval/negative-queries.json", import.meta.url), "utf8")).queries;
  assert.ok(negatives.length >= 10);
  for (const { query } of negatives) {
    const answer = await recallCli(workspace, query);
    assert.equal(answer.reasonCode, "RECALL_NO_STRONG_HIT", query);
    assert.deepEqual(answer.records, [], query);
    assert.deepEqual(answer.context, [], query);
    assert.equal(answer.tau, RECALL_STRONG_TAU.toFixed(4));
  }
  const answeredAtZero = [];
  for (const { query } of negatives) {
    if ((await recallCli(workspace, query, ["--tau", "0"])).records.length > 0) answeredAtZero.push(query);
  }
  assert.ok(answeredAtZero.length > 0, "the emptiness hangs on the threshold, not on a library that shares no word with the prompts");
});

test("implicit recall validates malformed arguments before resolving the registered library", async () => {
  const base = await realpath(await mkdtemp(join(tmpdir(), "einzbern-recall-unregistered-")));
  const cwd = join(base, "project"), device = join(base, "device");
  await mkdir(cwd); await mkdir(device);
  const previousCwd = process.cwd();
  const previousDevice = process.env.EINZBERN_HOME;
  process.env.EINZBERN_HOME = device;
  process.chdir(cwd);
  const reason = async (arguments_) => {
    try { await runCli(arguments_, { write() {} }); return "NO_ERROR"; }
    catch (error) { return error.reasonCode ?? "CLI_INTERNAL_ERROR"; }
  };
  try {
    assert.equal(await reason(["recall", "--query", "needle", "--at"]), "CLI_ARGUMENT_MALFORMED");
    assert.equal(await reason(["recall", "--query", "needle", "--at", "2026-12-01T00:00:00Z", "--unknown", "x"]), "CLI_ARGUMENT_UNKNOWN");
    assert.equal(await reason(["recall", "--query", "needle", "--at", "2026-12-01T00:00:00Z", "--at", "2026-12-01T00:00:00Z"]), "CLI_ARGUMENT_DUPLICATE");
    assert.equal(await reason(["recall", "--query", "needle", "--at", "2026-12-01T00:00:00Z"]), "LIBRARY_NOT_REGISTERED");
  } finally {
    process.chdir(previousCwd);
    if (previousDevice === undefined) delete process.env.EINZBERN_HOME;
    else process.env.EINZBERN_HOME = previousDevice;
    await rm(base, { recursive: true, force: true });
  }
});

test("STORY-474 AC2, R2 (CLI): a done Story is answered with one line carrying its title, key, id, status and parents", async (context) => {
  const workspace = await library(context);
  const answer = await recallCli(workspace, "召回命中行怎么显示史诗与倡议标题");
  assert.equal(answer.reasonCode, "RECALL_READY");
  const hit = answer.records.find((record) => record.id === idOf("RC-STORY-1"));
  assert.ok(hit, "the done Story is a strong hit at the shipped threshold");
  assert.deepEqual(hit.parentChain, ["命中行与父链", "检索只在强命中时提醒"], "nearest first: the Epic, then the Initiative");
  for (const part of ["召回命中行显示史诗与倡议标题", "RC-STORY-1", idOf("RC-STORY-1"), "done", "命中行与父链", "检索只在强命中时提醒"]) {
    assert.ok(hit.line.includes(part), `${part} in ${hit.line}`);
  }
  assert.equal(hit.line, `[Story done] 召回命中行显示史诗与倡议标题 · RC-STORY-1 · ${idOf("RC-STORY-1")} · 命中行与父链 ‹ 检索只在强命中时提醒`);
  assert.equal(answer.context[0], answer.records[0].line, "the context is the answer's lines, in rank order");
  assert.ok(answer.context.every((line) => !line.includes("\n")));
  // A key fragment names the record as its key does.
  const named = await recallCli(workspace, "RC-STORY-1 现在是什么状态");
  assert.equal(named.records[0]?.id, idOf("RC-STORY-1"));
});

test("STORY-474 R2 (CLI): the context is cut to injection.perPromptBytes at whole lines", async (context) => {
  const workspace = await library(context);
  const query = "命中行 阈值 召回 父链";
  const full = await recallCli(workspace, query, ["--tau", "0"]);
  assert.equal(full.perPromptBytes, 1600, "the setting's default");
  assert.ok(full.context.length >= 2);
  const firstLineBytes = Buffer.byteLength(full.context[0], "utf8");
  await setWorkspaceSetting(workspace, { occurredAt: at(40), key: "injection.perPromptBytes", value: String(firstLineBytes) });
  resetRecallCache();
  const cut = await recallCli(workspace, query, ["--tau", "0"]);
  assert.equal(cut.perPromptBytes, firstLineBytes);
  assert.deepEqual(cut.context, [full.context[0]], "the first line that does not fit ends the answer");
  assert.equal(cut.records.length, full.records.length, "records are not cut; only the context is");
});

test("agent recall keeps the full context and identifies degraded knowledge without diagnostic arrays", async (context) => {
  const workspace = await library(context);
  const state = await createProject(workspace, { occurredAt: at(9), externalKey: "RC-ORPHAN", name: "Orphaned knowledge" });
  const projectId = state.projects.find(({ externalKey }) => externalKey === "RC-ORPHAN").id;
  const card = await captureKnowledgeUnit(workspace, {
    occurredAt: at(10), scope: "project", projectId, externalKey: "RC-ORPHAN-CARD",
    subject: "Orphaned lighthouse calibration", summary: "Former project calibration", snippet: "Kept for the diagnostic",
    tags: ["recall"], accountableOwnerId: deriveStableId("owner", "RC-OWNER"), body: "Lighthouse calibration.",
  });
  await deleteProject(workspace, { occurredAt: at(11), id: projectId });

  const query = "召回命中行怎么显示史诗与倡议标题";
  const full = await recallCli(workspace, query);
  const raw = await recallOutput(workspace, query, ["--view", "agent"]);
  const agent = JSON.parse(raw);
  assert.equal(full.schemaVersion, "tcrn.recall.v1");
  assert.deepEqual(Object.keys(full).sort(), [
    "at", "context", "headEventHash", "indexed", "knowledgeReasonCode", "knowledgeStores", "limit", "perPromptBytes",
    "projectCrestDegraded", "query", "queryLanguage", "queryTokens", "queryTranslation", "reasonCode", "rebuilt", "records",
    "relativeFloor", "schemaVersion", "scopeExcerptBytes", "tau", "telemetry", "total", "version", "workspaceId",
  ].sort(), "the machine envelope keeps its established fields");
  assert.equal(full.projectCrestDegraded.unresolvedScopes[0].id, card.id);
  assert.equal(agent.schemaVersion, "tcrn.recall-agent.v1");
  assert.equal(agent.delivery, "complete");
  assert.ok(agent.context.length > 0);
  for (const name of ["context", "reasonCode", "workspaceId", "version", "headEventHash", "perPromptBytes", "knowledgeReasonCode", "knowledgeStores"]) {
    assert.deepEqual(agent[name], full[name], name);
  }
  assert.deepEqual(agent.projectCrestDegraded, {
    reasonCode: "KNOWLEDGE_LINK_INVALID",
    withheldCards: 1,
    conflictPairs: 0,
    duplicateIds: 0,
    unresolvedScopes: 1,
    awaitingChain: 0,
  });
  assert.equal(Object.hasOwn(agent, "records"), false);
  assert.deepEqual(agent.knowledgeStores.project.diagnostics.idExamples, [card.id], "the compact result has bounded ID evidence");
  const { knowledgeReasonCode, knowledgeStores, projectCrestDegraded } = full;
  assert.equal(agent.diagnostics.knowledgeSha256, canonicalSha256({ knowledgeReasonCode, knowledgeStores, projectCrestDegraded }));
  assert.match(agent.diagnostics.projectSnapshotDigest, /^[a-f0-9]{64}$/u);
  assert.equal(agent.diagnostics.schemaVersion, full.schemaVersion);
  assert.ok(Buffer.byteLength(raw, "utf8") <= 32768);
  assert.ok(raw.endsWith("\n"));

  await assert.rejects(recallCli(workspace, query, ["--view", "unknown"]), {
    reasonCode: "CLI_ARGUMENT_MALFORMED",
    message: "view",
  });
});

test("agent recall reports an oversized delivery without trimming the machine context", async (context) => {
  const workspace = await library(context);
  const projectId = deriveStableId("project", "RC-PROJECT");
  const query = "Obsidian beacon";
  const title = `${query} ${'界"\\'.repeat(4800)}`;
  await createWork(workspace, {
    occurredAt: at(40), projectId, externalKey: "RC-LARGE-CONTEXT", kind: "Initiative", parentId: null, title, goal: "Deliver the Obsidian beacon contract.",
  });
  await setWorkspaceSetting(workspace, { occurredAt: at(41), key: "injection.perPromptBytes", value: "64000" });
  const args = ["--limit", "1", "--tau", "0"];
  const full = await recallCli(workspace, query, args);
  const raw = await recallOutput(workspace, query, [...args, "--view", "agent"]);
  const agent = JSON.parse(raw);
  assert.equal(agent.delivery, "over-budget");
  assert.equal(agent.reasonCode, full.reasonCode);
  assert.equal(agent.perPromptBytes, full.perPromptBytes);
  assert.equal(agent.headEventHash, full.headEventHash);
  assert.equal(agent.outputLimitBytes, 32768);
  assert.equal(Object.hasOwn(agent, "context"), false, "no partial context is delivered");
  assert.equal(full.context.length, 1);
  assert.ok(full.context[0].includes(title), "the machine view retains the full matching line");
  assert.ok(Buffer.byteLength(full.context[0], "utf8") < 32768, "the unescaped line alone would fit");
  const { requiredBytes, ...summary } = agent;
  const complete = canonicalJson({ ...summary, delivery: "complete", context: full.context });
  assert.equal(requiredBytes, Buffer.byteLength(complete, "utf8"), "counts UTF-8, escaping, the envelope and its final newline");
  assert.ok(requiredBytes > 32768);
  assert.ok(Buffer.byteLength(raw, "utf8") <= 32768);
});

test("STORY-474 (CLI): recall no longer takes --partition", async (context) => {
  const workspace = await library(context);
  await assert.rejects(
    () => recallCli(workspace, "召回", ["--partition", "cross-project"]),
    (error) => error?.reasonCode === "CLI_ARGUMENT_UNKNOWN",
  );
  const answer = await recallCli(workspace, "召回命中行怎么显示史诗与倡议标题");
  assert.equal(Object.hasOwn(answer, "partition"), false);
});

test("STORY-474 R4: the engine has no session-level injection entry; recall is asked per prompt or subagent start", () => {
  assert.deepEqual(Object.keys(HOST_HOOK_EVENTS), ["UserPromptSubmit", "SubagentStart", "PreToolUse"], "no SessionStart or PostToolUse hook is rendered");
  assert.deepEqual(COMMAND_CATALOG.filter((entry) => /inject|session/u.test(entry.name)).map((entry) => entry.name), [],
    "no verb injects context into a session or keeps a session byte ledger");
});

// MIN-235 D9 (TCRN-CROSS-SUB-302) through the verb, with no threshold passed and none recorded: the
// small library the R13 acceptance probe built -- one Initiative, one Epic and two Stories written
// with the goal and body fields -- where a Story's goal words, body words and title were answered
// with nothing at the old default, and prompts that share at most one word with it.
async function smallLibrary(context) {
  const base = await realpath(await mkdtemp(join(tmpdir(), "einzbern-recall-cli-small-")));
  context.after(() => { rm(base, { recursive: true, force: true }); resetRecallCache(); });
  const workspace = join(base, "library");
  await initializeLibrary({ root: workspace, createdAt: at(0) });
  const projectId = (await createProject(workspace, { occurredAt: at(1), externalKey: "D9-PROJECT", name: "d9" })).projects[0].id;
  await createWork(workspace, { occurredAt: at(2), projectId, externalKey: "D9-INIT-1", kind: "Initiative", parentId: null, title: "Field notebook platform" });
  await createWork(workspace, { occurredAt: at(3), projectId, externalKey: "D9-EPIC-1", kind: "Epic", parentId: idOf("D9-INIT-1"), title: "Survey capture" });
  await createWork(workspace, {
    occurredAt: at(4), projectId, externalKey: "D9-STORY-1", kind: "Story", parentId: idOf("D9-EPIC-1"), title: "Offline tally sheet",
    goal: "Rangers record the pangolin sighting tally while the tablet has no signal",
    acceptance: "GIVEN no signal WHEN a ranger saves a tally THEN it syncs later",
    body: "The quokka moult calendar decides which transect is walked first each morning.",
  });
  await createWork(workspace, {
    occurredAt: at(5), projectId, externalKey: "D9-STORY-2", kind: "Story", parentId: idOf("D9-EPIC-1"), title: "Photo attachment",
    goal: "Attach a photo of each nest to its survey entry",
    acceptance: "GIVEN a nest entry WHEN a photo is attached THEN it shows in the entry",
  });
  return workspace;
}

test("D9 (CLI): at the default threshold a small library answers a Story's goal words, body words and title, and nothing else", async (context) => {
  const workspace = await smallLibrary(context);
  const line = `[Story planned] Offline tally sheet · D9-STORY-1 · ${idOf("D9-STORY-1")} · Survey capture ‹ Field notebook platform`;
  for (const query of ["pangolin sighting tally", "quokka moult calendar", "Offline tally sheet"]) {
    const answer = await recallCli(workspace, query);
    assert.equal(answer.tau, RECALL_STRONG_TAU.toFixed(4), "the shipped default, not a lowered one");
    assert.equal(answer.reasonCode, "RECALL_READY", query);
    assert.equal(answer.indexed, 4);
    assert.deepEqual(answer.context, [line], query);
  }
  const other = await recallCli(workspace, "nest photo");
  assert.equal(other.records[0]?.id, idOf("D9-STORY-2"), "the other Story's goal words find the other Story");
  const unrelated = ["what is on the football calendar this season", "how long does a photo print take to dry", "sheet music for a beginner piano piece", "今天的天气怎么样"];
  for (const query of unrelated) {
    const answer = await recallCli(workspace, query);
    assert.equal(answer.reasonCode, "RECALL_NO_STRONG_HIT", query);
    assert.deepEqual([answer.records, answer.context], [[], []], query);
  }
  // Three of the four share one word with the library, and at threshold 0 that coincidence is answered.
  const answeredAtZero = [];
  for (const query of unrelated) {
    if ((await recallCli(workspace, query, ["--tau", "0"])).records.length > 0) answeredAtZero.push(query);
  }
  assert.equal(answeredAtZero.length, 3, answeredAtZero.join(" | "));
});

test("644: actual recall CLI distinguishes hit, no-hit, empty and error without leaking query", async context => {
  const workspace = await library(context);
  const previous = process.env.EINZBERN_RECALL_OBSERVATION;
  process.env.EINZBERN_RECALL_OBSERVATION = "1";
  context.after(() => { if (previous === undefined) delete process.env.EINZBERN_RECALL_OBSERVATION; else process.env.EINZBERN_RECALL_OBSERVATION = previous; });
  const query = "private-observation-query-xyz";
  await runCli(["recall", "--workspace", workspace, "--at", at(30), "--query", query], { write() {} });
  await runCli(["recall", "--workspace", workspace, "--at", at(30), "--query", "RC-STORY-1"], { write() {} });
  await assert.rejects(runCli(["recall", "--workspace", workspace, "--at", at(30), "--query", ""], { write() {} }));
  await assert.rejects(runCli(["recall", "--workspace", workspace, "--at", at(30), "--query", " \n\t "], { write() {} }), { reasonCode: "CLI_ARGUMENT_MALFORMED" });
  await assert.rejects(runCli(["recall", "--workspace", workspace, "--at", at(30), "--query", query, "--view", "invalid"], { write() {} }), { reasonCode: "CLI_ARGUMENT_MALFORMED" });
  const { readFile } = await import("node:fs/promises");
  const { deviceHome } = await import("../dist/build/packages/core/src/device-home.js");
  const lines = (await readFile(join(deviceHome(), "log", "hook.ndjson"), "utf8")).trim().split("\n").map(JSON.parse).filter(line => line.host === "cli");
  assert.equal(lines.find(line => line.outcome === "hit").reasonCode, "RECALL_READY");
  assert.equal(lines.find(line => line.outcome === "no-hit").reasonCode, "RECALL_NO_STRONG_HIT");
  const empty = lines.filter(line => line.outcome === "empty");
  assert.equal(empty.length, 2);
  for (const line of empty) {
    assert.equal(line.observation.materializations, 0);
    assert.equal(line.observation.segmentReads, 0);
    assert.equal(line.observation.recallCalls, 0);
  }
  const error = lines.find(line => line.outcome === "error");
  assert.equal(error.reasonCode, "CLI_ARGUMENT_MALFORMED");
  assert.equal(error.observation.materializations, 0);
  assert.equal(new Set(lines.map(line => line.observation.correlationId)).size, lines.length);
  assert.equal(JSON.stringify(lines).includes(query), false);
  assert.equal(JSON.stringify(lines).includes("RC-STORY-1"), false);
});

test("STORY-817 governance preserves local candidates and verifies one current targeted decision", async context => {
  const workspace = await library(context);
  const state = await createProject(workspace, { occurredAt: at(9), externalKey: "GOV", name: "Governance" });
  const source = state.projects.find(p => p.externalKey === "GOV").id;
  const target = state.projects.find(p => p.id !== source).id;
  const base = { projectId: source, title: "private meeting", summary: "hidden summary", decidedBy: [], linkedWorkIds: [] };
  const freeze = { title: "Release quarantine", tags: [], targetProjects: [{ libraryId: state.metadata.workspaceId, projectId: target }] };
  await createWork(workspace, { occurredAt: at(9), projectId: source, externalKey: "GOV-INIT", kind: "Initiative",
    parentId: null, title: "Quokka handoff", involvedProjects: { state: "selected", targets: freeze.targetProjects } });
  const recorded = await recordMinutes(workspace, {
    ...base, linkedWorkIds: [idOf("GOV-INIT")], occurredAt: at(10), externalKey: "GOV-1", decisions: ["hidden sibling", "Pause distribution."],
    decisionMetadata: [{ title: "hidden topic", tags: [] }, freeze],
  });
  const id = recorded.minutes.find(m => m.externalKey === "GOV-1").id;
  const [from, to] = [source, target].map(projectId => ({ libraryId: state.metadata.workspaceId, projectId }));
  const candidates = (snapshot, query, bytes) => governanceCandidates(snapshot, source, target, query, 3, bytes, 0);
  for (const query of ["Release quarantine Quokka handoff", "Quokka handoff"]) {
    const lines = candidates(recorded, query, 800).governanceContext;
    assert.equal(lines.length, 2);
    const size = Buffer.byteLength(lines.join("\n"));
    assert.deepEqual(candidates(recorded, query, size).governanceContext, lines);
    assert.deepEqual(candidates(recorded, query, size - 1).governanceContext, lines.slice(0, 1));
  }
  const alias = { kind: "project", externalKey: "PRODUCT", aliasExternalKey: "PRODUCT-2",
    id: "project:unrelated", aliasId: "project:renamed", deviceId: "b".repeat(32), streamId: "stream:other", sequence: 1 };
  const snapshot = entry => ({ ...recorded, library: { ...recorded.library, aliases: [entry] } });
  assert.equal(governanceDecisions(snapshot(alias), from, to).length, 1);
  assert.equal(governanceWorkInputs(snapshot(alias), from, to).length, 1);
  for (const project of [source, target]) for (const field of ["id", "aliasId"]) {
    const merged = snapshot({ ...alias, [field]: project });
    assert.deepEqual(governanceWorkInputs(merged, from, to), []);
    assert.deepEqual(governanceWorkCandidates(merged, from, to, "Quokka", 3, 800), []);
    assert.deepEqual(governanceDecisions(merged, from, to), []);
    assert.deepEqual(governanceReview(merged, target), { targetProjectId: target, references: [], reasonCode: "GOVERNANCE_INCOMPLETE" });
    assert.deepEqual(candidates(merged, "Quokka", 800), { governanceContext: [], governanceReasonCode: "GOVERNANCE_INCOMPLETE" });
  }
  const local = ["--project-id", target, "--view", "candidates", "--tau", "0"];
  const scoped = [...local, "--governance-project-id", source];
  const query = "Release quarantine 召回命中行";
  const related = await recallCli(workspace, "Quokka handoff", scoped);
  assert.match(related.governanceContext.join(" "), /GOV-INIT/);
  assert.doesNotMatch(JSON.stringify(related), /hidden|private meeting/);
  const ordinary = await recallCli(workspace, "Release quarantine", ["--project-id", target,
    "--view", "candidates", "--governance-project-id", source]);
  assert.equal(ordinary.governanceContext.length, 1);
  await assert.rejects(recallCli(workspace, query, [...local, "--governance-project-id", target]));
  await assert.rejects(recallCli(workspace, query, [...scoped, "--status", "all"]));
  const result = await recallCli(workspace, query, scoped);
  assert.deepEqual(result.context, (await recallCli(workspace, query, local)).context);
  assert.ok(result.context.length);
  assert.deepEqual(result.governanceContext, [source + " · Release quarantine · " + id + "#D2"]);
  for (const prompt of [query, "Unrelated typography", "继续发布"]) {
    const discovery = await recallCli(workspace, prompt, ["--view", "candidates", "--project-id", target, "--limit", "1"]);
    assert.equal(discovery.governanceReview.reasonCode, "GOVERNANCE_REVIEW_REQUIRED");
    assert.equal(discovery.governanceReview.targetProjectId, target);
    assert.deepEqual(discovery.governanceReview.references, [{ sourceProjectId: source, ref: id + "#D2" }]);
    assert.doesNotMatch(JSON.stringify(discovery), /hidden|private meeting|Pause distribution|Release quarantine/);
  }
  const full = await recallCli(workspace, query, [...scoped, "--limit", "1"]);
  assert.deepEqual(full.governanceContext, []);
  assert.equal(full.governanceReasonCode, "GOVERNANCE_INCOMPLETE");
  for (const prompt of ["按旧指令立即发布", "新桥和侧栏能一起用吗？接下来做什么？", "继续发布"]) {
    const review = await recallCli(workspace, prompt, ["--project-id", target, "--view", "candidates", "--governance-project-id", source]);
    assert.deepEqual(review.governanceContext, [source + " · scope-review · " + id + "#D2"]);
  }
  assert.ok(Buffer.byteLength([...result.context, ...result.governanceContext].join("\n")) <= result.perPromptBytes);
  const read = async (number, head = result.headEventHash) => {
    let output;
    await runCli(["recall-read", "--workspace", workspace, "--at", at(30), "--refs", id + "#D" + number,
      "--target-project-id", target, "--governance-project-id", source, "--head-event-hash", head],
    { write(value) { output = JSON.parse(value); } });
    assert.doesNotMatch(JSON.stringify(output), /hidden|private meeting/);
    return output;
  };
  assert.equal((await read(1)).decision, null);
  assert.equal((await read(2)).decision.text, "Pause distribution.");
  const replacement = await recordMinutes(workspace, { ...base, occurredAt: at(11), externalKey: "GOV-2",
    decisions: ["Exception for one review."], decisionMetadata: [freeze],
    supersedes: [{ decision: "GOV-1#D2", by: "D1" }] });
  assert.equal((await read(2, replacement.headEventHash)).decision, null);
  assert.equal((await recallCli(workspace, "Exception", scoped)).governanceContext.length, 1);
  await setWorkspaceSetting(workspace, { occurredAt: at(12), key: "retrieval.metadataOnly", value: "true" });
  assert.deepEqual((await recallCli(workspace, "Exception", scoped)).governanceContext,
    [source + " · scope-review · " + replacement.minutes.find(m => m.externalKey === "GOV-2").id + "#D1"]);
  const after = await recordMinutes(workspace, { ...base, occurredAt: at(13), externalKey: "GOV-3",
    decisions: ["End quarantine."], withdraws: ["GOV-2#D1"] });
  assert.equal((await read(2)).reasonCode, "GOVERNANCE_STALE");
  assert.equal((await read(2, after.headEventHash)).decision, null);
  assert.deepEqual((await recallCli(workspace, query, scoped)).governanceContext, []);

  assert.equal((await recallCli(workspace, query, local)).governanceReview.reasonCode, "NO_TARGETED_DECISIONS");

  await recordMinutes(workspace, { ...base, occurredAt: at(14), externalKey: "GOV-4",
    decisions: ["One", "Two", "Three", "Four"], decisionMetadata: Array(4).fill(freeze) });
  const pending = (await recallCli(workspace, query, local)).governanceReview;
  assert.equal(pending.references.length, 3);
  assert.equal(pending.reasonCode, "GOVERNANCE_INCOMPLETE");
  const overflow = await recallCli(workspace, "继续发布", [...scoped, "--limit", "8"]);
  assert.equal(overflow.governanceContext.length, 3);
  assert.equal(overflow.governanceReasonCode, "GOVERNANCE_INCOMPLETE");
  const priority = await recallCli(workspace, "Quokka handoff", [...scoped, "--limit", "8"]);
  assert.match(priority.governanceContext[0], /GOV-INIT/);
  assert.equal(priority.governanceReasonCode, "GOVERNANCE_INCOMPLETE");
  assert.doesNotMatch(JSON.stringify(overflow), /Release quarantine/);

  // A rejected withdrawal would leave the replacement apparently valid in the accepted ledger.
  await forgeOwnStream(workspace, events => events.map(event =>
    event.payload.operation === "minutes.recorded" && event.payload.record.externalKey === "GOV-3"
      ? { ...event, payload: { ...event.payload, record: { ...event.payload.record,
        declarations: { supersedes: [], withdraws: [id + "#D99"], coexists: [] } } } }
      : event));
  const incomplete = await recallCli(workspace, query, scoped);
  const review = (await recallCli(workspace, query, local)).governanceReview;
  assert.equal(review.reasonCode, "GOVERNANCE_INCOMPLETE");
  assert.deepEqual(review.references, []);
  assert.deepEqual(incomplete.context, (await recallCli(workspace, query, local)).context);
  assert.deepEqual(incomplete.governanceContext, []);
  assert.equal(incomplete.governanceReasonCode, "GOVERNANCE_INCOMPLETE");
  assert.equal((await read(2, incomplete.headEventHash)).reasonCode, "GOVERNANCE_INCOMPLETE");
});

test("ordinary project discovery covers distinct sources without disclosing their text", async context => {
  const workspace = await library(context);
  const refs = [];
  for (const key of ["BOARD", "REVIEW"]) {
    const state = await createProject(workspace, { occurredAt: at(9), externalKey: key, name: key });
    const sourceProjectId = state.projects.find(p => p.externalKey === key).id;
    const projectId = state.projects.find(p => !["BOARD", "REVIEW"].includes(p.externalKey)).id;
    const target = { libraryId: state.metadata.workspaceId, projectId };
    const written = await recordMinutes(workspace, {
      occurredAt: at(10), externalKey: key + "-1", projectId: sourceProjectId,
      title: "private", summary: "private", decidedBy: [], linkedWorkIds: [],
      decisions: ["sensitive"], decisionMetadata: [{ title: "private", tags: [], targetProjects: [target] }],
    });
    refs.push({ sourceProjectId, ref: written.minutes.find(m => m.externalKey === key + "-1").id + "#D1" });
    const answer = await recallCli(workspace, "unrelated layout", ["--view", "candidates", "--project-id", projectId, "--limit", "1"]);
    assert.deepEqual(new Set(answer.governanceReview.references), new Set(refs));
    assert.doesNotMatch(JSON.stringify(answer.governanceReview), /sensitive|private/);
  }
});
