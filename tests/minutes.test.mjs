// SPDX-License-Identifier: Apache-2.0
import { enrollWriter } from "./helpers/library-writer.mjs";
// TCRN-CROSS-STORY-475 R1-R3 at the core (TCRN-CROSS-SUB-305): minutes are recorded in one write
// and read back with their decisions numbered D1..Dn; the minutes a conference close wrote are
// read beside them, unchanged; keys are the writer's or the next free number; replay, the cached
// read and the write agree.

import { asPinnedDevice } from "./helpers/device-home.mjs";
import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { canonicalJson } from "../dist/build/packages/protocol/src/index.js";

import {
  appendToOwnStream,
  appendStreamEvents,
  buildStreamEvents,
  readStreamManifest,
  withLibraryWriteLock,
  openLibrary,
  readDevice,
  createProject,
  FRAMEWORK_VERSION,
  createWork,
  initializeLibrary,
  materializeWorkspace,
  materializeWorkspaceFromGenesis,
  minutesById,
  minutesView,
  openLegacyWorkspace,
  recordMinutes,
  replayLegacyWorkspace,
  workspaceViewDocuments,
} from "../dist/build/packages/core/src/index.js";
// The reads and the writer are in the barrel since the CLI unit (TCRN-CROSS-SUB-307); the key
// numbering and the record check stay inside the module.
import { assertDecisionTargets, nextMinutesExternalKey, validateMinutesRecord } from "../dist/build/packages/core/src/minutes.js";
import { deriveStableId } from "../dist/build/packages/protocol/src/index.js";
import { forgeOwnStream } from "./helpers/library-forge.mjs";
import { restoreLegacyFixture } from "./helpers/legacy-fixture.mjs";

const at = (second) => `2026-09-26T11:00:${String(second).padStart(2, "0")}Z`;

async function library(context) {
  const base = await realpath(await mkdtemp(join(tmpdir(), "einzbern-minutes-")));
  context.after(() => rm(base, { recursive: true, force: true }));
  const workspace = join(base, "library");
  await initializeLibrary({ root: workspace, createdAt: at(0) });
  const projectId = (await createProject(workspace, { occurredAt: at(1), externalKey: "MIN-PROJECT", name: "Minutes" })).projects[0].id;
  const workId = (await createWork(workspace, { occurredAt: at(2), projectId, externalKey: "MIN-INIT", kind: "Initiative", parentId: null, title: "init" })).work[0].id;
  const record = (fields, second = 3) => recordMinutes(workspace, {
    occurredAt: at(second), projectId, title: "Minutes", summary: "What was decided.", decisions: ["One."], decidedBy: ["agent:claude-opus-5-5"], linkedWorkIds: [], ...fields,
  });
  return { base, workspace, projectId, workId, record };
}

test("STORY-475 AC1 (core): three decisions in one write, read back as D1 to D3 under the id the key derives", async (context) => {
  const fixture = await library(context);
  const before = (await materializeWorkspace(fixture.workspace)).version;
  const state = await fixture.record({
    externalKey: "TEST-MIN-227",
    title: "Einzbern redesign",
    summary: "Three rulings.",
    decisions: ["Rename the engine.", "Retire the conference verbs.", "Keep history readable."],
    decidedBy: ["owner:ryan", "agent:claude-opus-5-5"],
    linkedWorkIds: [fixture.workId],
  });
  assert.equal(state.version, before + 1, "one event");
  const id = deriveStableId("minutes", "TEST-MIN-227");
  assert.deepEqual(state.minutes.map((entry) => entry.id), [id]);
  const event = state.events.at(-1);
  assert.equal(event.payload.operation, "minutes.recorded");
  assert.equal(event.payload.record.schemaVersion, "einzbern.minutes.v1");
  const entry = minutesById(state, "TEST-MIN-227");
  assert.equal(entry.id, id);
  assert.equal(entry.kind, "minutes");
  assert.deepEqual(entry.decisions, [
    { number: 1, text: "Rename the engine." },
    { number: 2, text: "Retire the conference verbs." },
    { number: 3, text: "Keep history readable." },
  ]);
  assert.deepEqual(minutesById(state, id), entry, "found by id as well as by key");
  assert.deepEqual(entry.linkedWorkIds, [fixture.workId]);
  assert.ok("minutes" in JSON.parse(workspaceViewDocuments(state)["extensions.json"]), "the extension view summarises the minutes");
  assert.deepEqual(await materializeWorkspaceFromGenesis(fixture.workspace), await materializeWorkspace(fixture.workspace), "replay and the cached read agree");
  assert.equal((await materializeWorkspace(fixture.workspace)).minutes.length, 1);
});

test("STORY-475 AC2 (core): the minutes a conference close wrote in the old-layout fixture read beside the new ones", async (context) => {
  const base = await realpath(await mkdtemp(join(tmpdir(), "einzbern-minutes-legacy-")));
  context.after(() => rm(base, { recursive: true, force: true }));
  const { root } = await restoreLegacyFixture(base);
  const state = replayLegacyWorkspace(await openLegacyWorkspace(root));
  assert.equal(state.conferenceMinutes.length, 1);
  const historical = state.conferenceMinutes[0];
  const view = minutesView(state);
  assert.equal(view.length, 1);
  const entry = minutesById(state, historical.id);
  assert.equal(entry.kind, "conference-minutes");
  assert.equal(entry.externalKey, null, "a close never stored its key");
  assert.equal(entry.title, state.conferences.find((conference) => conference.id === historical.conferenceId).title);
  assert.deepEqual(entry.decisions, historical.decisions.map((text, index) => ({ number: index + 1, text })));
  assert.equal(entry.recordedAt, historical.updatedAt);
  assert.throws(() => minutesById(state, "minutes:000000000000000000000000"), (error) => error?.reasonCode === "MINUTES_NOT_FOUND");
});

test("STORY-475 R1: a key already taken is refused, and a record with no key takes the next free number", async (context) => {
  const fixture = await library(context);
  await assert.rejects(() => fixture.record({}), (error) => error?.reasonCode === "MINUTES_EXTERNAL_KEY_REQUIRED", "the first record names its key");
  await fixture.record({ externalKey: "TEST-MIN-007" });
  await assert.rejects(() => fixture.record({ externalKey: "test-min-007" }, 4), (error) => error?.reasonCode === "WORKSPACE_INPUT_INVALID" && /already exist/u.test(error.message));
  let state = await fixture.record({}, 5);
  assert.deepEqual(state.minutes.map((entry) => entry.externalKey).sort(), ["TEST-MIN-007", "TEST-MIN-008"], "the width of the digits is kept");
  state = await fixture.record({ externalKeyPrefix: "TEST-MIN-" }, 6);
  assert.ok(state.minutes.some((entry) => entry.externalKey === "TEST-MIN-009"));
  await assert.rejects(() => fixture.record({ externalKeyPrefix: "OTHER-MIN-" }, 7), (error) => error?.reasonCode === "MINUTES_EXTERNAL_KEY_REQUIRED");
  assert.equal(nextMinutesExternalKey(state), "TEST-MIN-010");
});

test("STORY-475 R1: a record out of shape, or linking work that is gone or elsewhere, is refused with nothing written", async (context) => {
  const fixture = await library(context);
  const other = (await createProject(fixture.workspace, { occurredAt: at(3), externalKey: "MIN-OTHER", name: "Other" })).projects.find((project) => project.name === "Other").id;
  const elsewhere = (await createWork(fixture.workspace, { occurredAt: at(4), projectId: other, externalKey: "MIN-ELSEWHERE", kind: "Initiative", parentId: null, title: "elsewhere" })).work.find((entry) => entry.externalKey === "MIN-ELSEWHERE").id;
  const before = (await materializeWorkspace(fixture.workspace)).version;
  const refusals = [
    [{ externalKey: "TEST-MIN-1", decisions: [] }, "MINUTES_RECORD_INVALID"],
    [{ externalKey: "TEST-MIN-1", decisions: ["ok", " "] }, "MINUTES_RECORD_INVALID"],
    [{ externalKey: "TEST-MIN-1", title: "" }, "MINUTES_RECORD_INVALID"],
    [{ externalKey: "TEST-MIN-1", decidedBy: ["Owner"] }, "MINUTES_RECORD_INVALID"],
    [{ externalKey: "TEST-MIN-1", decidedBy: ["owner:a", "owner:a"] }, "MINUTES_RECORD_INVALID"],
    [{ externalKey: "TEST-MIN-1", linkedWorkIds: ["work:000000000000000000000000"] }, "WORKSPACE_INPUT_INVALID"],
    [{ externalKey: "TEST-MIN-1", linkedWorkIds: [elsewhere] }, "WORKSPACE_INPUT_INVALID"],
    [{ externalKey: "TEST-MIN-1", projectId: "project:000000000000000000000000" }, "WORKSPACE_INPUT_INVALID"],
  ];
  for (const [fields, reasonCode] of refusals) {
    await assert.rejects(() => fixture.record(fields, 5), (error) => error?.reasonCode === reasonCode, JSON.stringify(fields).slice(0, 80));
  }
  assert.equal((await materializeWorkspace(fixture.workspace)).version, before);
  const longDecisions = Array.from({ length: 65 }, (_, index) => `D${index}`);
  const admitted = await fixture.record({ externalKey: "TEST-MIN-LONG", decisions: longDecisions }, 6);
  assert.deepEqual(admitted.minutes.find(record => record.externalKey === "TEST-MIN-LONG").decisions, longDecisions);
});

test("STORY-475 R1: replay refuses a minutes record whose id is not the one its key derives, or whose key is taken", async (context) => {
  assert.throws(() => validateMinutesRecord({
    schemaVersion: "einzbern.minutes.v1", id: "minutes:000000000000000000000000", externalKey: "TEST-MIN-1", projectId: "project:000000000000000000000001",
    title: "t", summary: "s", decisions: ["d"], decidedBy: [], linkedWorkIds: [], recordedAt: at(1), revision: 1, tombstone: false,
  }), (error) => error?.reasonCode === "MINUTES_RECORD_INVALID");
  const fixture = await library(context);
  await fixture.record({ externalKey: "TEST-MIN-1" });
  await fixture.record({ externalKey: "TEST-MIN-2" }, 4);
  // Forge the second record onto the first one's key: the stream stays intact, the rule breaks.
  await forgeOwnStream(fixture.workspace, (events) => events.map((event) => event.payload.operation === "minutes.recorded" && event.payload.record.externalKey === "TEST-MIN-2"
    ? { ...event, payload: { ...event.payload, record: { ...event.payload.record, externalKey: "TEST-MIN-1", id: deriveStableId("minutes", "TEST-MIN-1") } } }
    : event));
  const state = await materializeWorkspace(fixture.workspace);
  assert.equal(state.library.rejectedEvents.length, 1);
  assert.equal(state.library.rejectedEvents[0].reasonCode, "WORKSPACE_EVENT_CORRUPT");
  assert.match(state.library.rejectedEvents[0].detail, /duplicate minutes/u);
  assert.deepEqual(state.minutes.map((entry) => entry.externalKey), ["TEST-MIN-1"]);
});

test("STORY-818: only a named decision applies to its targets, including after partial release and withdrawal", async (context) => {
  const { workspace, projectId, record } = await library(context);
  await record({ externalKey: "HISTORY-1" });
  await createProject(workspace, { occurredAt: at(4), externalKey: "ALPHA", name: "Alpha" });
  const state = await createProject(workspace, { occurredAt: at(5), externalKey: "BETA", name: "Beta" });
  const libraryId = state.metadata.workspaceId;
  const targets = state.projects.filter(p => p.id !== projectId).map(p => ({ libraryId, projectId: p.id }));
  const local = { title: "Local", tags: [] };
  const freeze = { title: "Freeze", tags: [], targetProjects: targets };
  const first = await record({
    externalKey: "FREEZE-1", decisions: ["Pause publishing.", "Change meeting time."], decisionMetadata: [freeze, local],
  }, 6);
  const original = first.minutes.find(m => m.externalKey === "FREEZE-1");
  assert.equal(original.schemaVersion, "einzbern.minutes.v2");
  assert.throws(() => validateMinutesRecord({ ...original, schemaVersion: "einzbern.minutes.v1" }), { reasonCode: "MINUTES_RECORD_INVALID" });
  assert.throws(() => validateMinutesRecord({ ...original, decisionMetadata: [local, local] }), { reasonCode: "MINUTES_RECORD_INVALID" });
  assert.deepEqual(original.linkedWorkIds, []);
  const read = (snapshot, key) => minutesById(snapshot, key).decisions[0];
  assert.deepEqual(read(first, "FREEZE-1#D1").targetProjects, targets);
  assert.equal(read(first, "FREEZE-1#D2").targetProjects, undefined);
  assert.equal(read(first, "HISTORY-1#D1").targetProjects, undefined);
  const live = id => targets.some(target => target.projectId === id);
  const check = targetProjects => assertDecisionTargets(validateMinutesRecord({
    ...original, decisionMetadata: [{ ...freeze, targetProjects }, local],
  }), libraryId, live);
  check(targets);
  for (const invalid of [null, [], [targets[0], targets[0]], [{}], [{ libraryId, projectId }],
    [{ ...targets[0], libraryId: deriveStableId("workspace", "FOREIGN") }],
    [{ libraryId, projectId: deriveStableId("project", "UNKNOWN") }]]) {
    assert.throws(() => check(invalid), { reasonCode: "MINUTES_RECORD_INVALID" });
  }
  const next = await record({
    externalKey: "FREEZE-2", decisions: ["Keep pause on one project.", "Permit one review only."],
    decisionMetadata: [{ ...freeze, targetProjects: targets.slice(1) }, { ...local, targetProjects: targets.slice(0, 1) }],
    supersedes: [{ decision: "FREEZE-1#D1", by: "D1" }],
  }, 7);
  assert.equal(read(next, "FREEZE-1#D1").status, "obsolete");
  assert.deepEqual(read(next, "FREEZE-2#D1").targetProjects, targets.slice(1));
  await record({ externalKey: "END-1", decisions: ["Exception used."], withdraws: ["FREEZE-2#D2"] }, 8);
  const replay = await materializeWorkspaceFromGenesis(workspace);
  assert.deepEqual(replay, await materializeWorkspace(workspace));
  assert.equal(read(replay, "FREEZE-2#D2").supersededBy, null);
  assert.equal(read(replay, "FREEZE-2#D1").status, "valid");
  assert.equal(read(replay, "FREEZE-1#D2").status, "valid");
});

test("STORY-827: a format-3 library stays compatible until a decision targets another project", async (context) => {
  const root = await realpath(await mkdtemp(join(tmpdir(), "minutes-upgrade-")));
  context.after(() => rm(root, { recursive: true, force: true }));
  await initializeLibrary({ root, createdAt: at(0) });
  const file = join(root, "manifest.json");
  const read = async path => JSON.parse(await readFile(path, "utf8"));
  const legacy = { ...await read(file), formatVersion: 3, minEngineVersion: "5.10.0" };
  await writeFile(file, canonicalJson(legacy));
  const projectId = (await createProject(root, { occurredAt: at(1), externalKey: "FIRST", name: "First" })).projects[0].id;
  const state = await createProject(root, { occurredAt: at(2), externalKey: "SECOND", name: "Second" });
  const stream = join(root, "akasha", (await readdir(join(root, "akasha")))[0], "manifest.json");
  assert.deepEqual(await read(file), legacy);
  assert.equal((await read(stream)).formatVersion, 3);
  const targetProjects = [{ libraryId: legacy.libraryId, projectId: state.projects.find(p => p.id !== projectId).id }];
  const freeze = {
    projectId, occurredAt: at(3), externalKey: "FREEZE", title: "Freeze", summary: "Pause",
    decisions: ["Pause"], decidedBy: ["agent:test"], linkedWorkIds: [],
    decisionMetadata: [{ title: "Freeze", tags: [], targetProjects }],
  };
  await writeFile(stream, canonicalJson({ ...await read(stream), engineVersion: "5.10.0" }));
  const homeA = process.env.EINZBERN_HOME;
  const deviceA = await readDevice();
  const entries = () => readdir(join(root, "akasha"));
  const before = await entries();
  await asPinnedDevice(async homeB => {
    await assert.rejects(recordMinutes(root, freeze), { reasonCode: "DEVICE_FILE_INVALID" });
    assert.deepEqual(await entries(), before);
    await assert.rejects(enrollWriter(root, homeB, () => recordMinutes(root, freeze)), { reasonCode: "LIBRARY_UPGRADE_NOT_READY" });
    assert.deepEqual(await entries(), before);
  });
  const copy = root + "-explicit";
  context.after(() => rm(copy, { recursive: true, force: true }));
  await cp(root, copy, { recursive: true });
  const result = await recordMinutes(root, freeze);
  assert.equal((await read(file)).minEngineVersion, FRAMEWORK_VERSION);
  assert.equal((await read(file)).formatVersion, 4);
  assert.equal((await read(stream)).formatVersion, 4);
  assert.equal((await materializeWorkspaceFromGenesis(root)).library.rejectedEvents.length, 0);
  const { occurredAt, payload } = result.events.at(-1);
  const drafts = [{ occurredAt, payload }];
  const library = await openLibrary(copy);
  await asPinnedDevice(async homeB => {
    const deviceB = await readDevice();
    process.env.EINZBERN_HOME = homeA;
    try {
      await assert.rejects(appendToOwnStream(library, deviceB, drafts, { home: homeB }),
        { reasonCode: "LIBRARY_UPGRADE_NOT_READY" });
      assert.deepEqual(await readdir(join(copy, "akasha")), before);
    } finally {
      process.env.EINZBERN_HOME = homeB;
    }
    await appendToOwnStream(library, deviceA, drafts, { home: homeA });
    await enrollWriter(root, homeB, () => recordMinutes(root, { ...freeze, externalKey: "FOLLOW", occurredAt: at(4) }));
  });
  assert.equal((await materializeWorkspaceFromGenesis(copy)).minutes.length, 1);
  assert.equal((await materializeWorkspaceFromGenesis(root)).minutes.length, 2);

  // The root handle predates the upgrade. A synced stream may also arrive before its root.
  const plain = { ...freeze, externalKey: "PLAIN", occurredAt: at(5) };
  delete plain.decisionMetadata;
  const draft = (await recordMinutes(root, plain)).events.at(-1);
  await withLibraryWriteLock(library, async () => {
    const fresh = await readStreamManifest(copy, deviceA.deviceId);
    const events = buildStreamEvents(fresh, [{ occurredAt: draft.occurredAt, payload: draft.payload }], fresh.clockHighWater);
    assert.equal((await appendStreamEvents(library, fresh, events)).formatVersion, 4);
  });
  await writeFile(join(copy, "manifest.json"), canonicalJson(legacy));
  const delayed = await recordMinutes(copy, { ...plain, externalKey: "DELAYED", occurredAt: at(6) });
  assert.equal((await readStreamManifest(copy, deviceA.deviceId)).formatVersion, 4);
  assert.equal(delayed.library.minEngineVersion, legacy.minEngineVersion);
  assert.equal(delayed.minutes.length, 3);
  assert.deepEqual(delayed, await materializeWorkspace(copy));
  assert.deepEqual(delayed, await materializeWorkspaceFromGenesis(copy));
});
