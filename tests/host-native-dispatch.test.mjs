// SPDX-License-Identifier: Apache-2.0
import "./helpers/device-home.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { prepareHostNativeDispatch } from "../dist/build/packages/core/src/dispatch-workflow.js";
import { recordHostNativeEvents, normalizeHostNativeRecord } from "../dist/build/packages/core/src/native-tool-evidence.js";
import { workProjectContexts } from "../dist/build/packages/core/src/project-chain.js";
import { applyMachineSettingSet } from "../dist/build/packages/core/src/machine-settings.js";
import { setWorkspaceSetting } from "../dist/build/packages/core/src/workspace.js";
import { readSessionWork } from "../dist/build/packages/core/src/codex-root-scope.js";
import { annotateWork, createWork } from "../dist/build/packages/core/src/index.js";
import { runNativeToolCommand } from "../dist/build/packages/cli/src/native-tool-commands.js";
import { nativeFixture, selection, codexGuardFixture, requestFor } from "./helpers/host-native-fixture.mjs";

test("native preparation enforces persisted device and shared child concurrency caps", async t => {
  for (const scope of ["device", "children"]) {
    await t.test(scope, async t => {
      const f = await nativeFixture(t);
      const { state } = f;
      const key = scope === "device" ? "execution.maxConcurrentAgents" : "models.maxConcurrentSubagents";
      const setting = { value: "1", occurredAt: new Date().toISOString() };
      await applyMachineSettingSet({ ...setting, key, path: join(f.home, "machine-settings.json") });
      if (scope === "children") await assert.rejects(setWorkspaceSetting(f.workspace, { ...setting, key: "execution.maxConcurrentSubagents" }), { reasonCode: "SETTINGS_KEY_DEVICE_LEVEL" });
      const reason = `configured-${scope === "device" ? "total" : "children"}-concurrency-exceeded`;
      const request = { ...f.request, requestedAgents: 2 };
      const context = await workProjectContexts(state, f.work.id, f.home, request);
      assert.equal(context.dispatchAdmitted, false);
      assert.ok(context.executionDecision.reasons.includes(reason));
      const preparation = await prepareHostNativeDispatch(state, request, { selection, argumentsValue: { prompt: "Fixture" } }, f.home);
      assert.equal(preparation.decision.status, "blocked");
      assert.equal(preparation.attempt, null);
      const withinCap = await workProjectContexts(state, f.work.id, f.home, f.request);
      assert.equal(withinCap.dispatchAdmitted, true, "missing optional occupancy does not block a request within the cap");
      const occupied = { ...f.request, capabilities: { ...f.request.capabilities, platformCapacity: { limit: 8, active: 2, includesParent: true, parentActive: true } } };
      assert.ok((await workProjectContexts(state, f.work.id, f.home, occupied)).executionDecision.reasons.includes(reason));
    });
  }
});

const report = at => ({ id: "report", at, kind: "work-report", report: { summary: "Fixture decomposition delivered", contextReads: ["fixture:AGENTS", "fixture:Skill"], artifacts: ["fixture:decomposition"], checks: [], limitations: ["Synthetic fixture, not real-host acceptance"] } });
const response = (at, state = "completed") => ({ id: `host-${state}`, at, kind: "host-response", sourceTool: "fixture.spawn", raw: { state, terminal: true }, status: { pointer: "/state", mapping: { [state]: state } }, terminal: { pointer: "/terminal", values: ["true"], contract: "Fixture terminal response contract" } });
async function prepared(t, extra = {}) { const f = await nativeFixture(t); const p = await prepareHostNativeDispatch(f.state, { ...f.request, ...extra }, { selection, argumentsValue: { prompt: "Read required context, then deliver decomposition report." } }, f.home); return { ...f, p }; }
test("T01 fixture retains INIT-064 coordination-only targets=[] through prepare/report/review", async t => {
  const f = await prepared(t); assert.ok(f.p.attempt); assert.deepEqual(f.p.context.involvedProjects, { state: "coordination-only", targets: [] });
  assert.equal(f.p.context.workContent.workId, f.request.workId);
  assert.equal(f.p.context.workContent.records[0].workRevision, f.request.workRevision);
  assert.equal(f.p.context.workContent.semanticVerification, "not-performed");
  assert.equal(f.p.context.dispatchAdmitted, true); assert.equal(f.p.context.developmentReady, false); assert.equal(f.p.decision.additionalConfirmationsRequired, false); assert.equal(f.p.decision.persistentConfigWrites, 0);
  const at = new Date().toISOString();
  const pending = recordHostNativeEvents(f.p, [report(at)]);
  assert.equal(pending.taskOutcome, "delivered-awaiting-review"); assert.equal(pending.executionFinality, "unknown"); assert.equal(pending.occupancy, "retained-or-unknown");
  const done = recordHostNativeEvents(f.p, [response(at), { id: "review", at, kind: "review", review: { status: "pass", reviewer: "fixture:independent", evidence: ["fixture:artifact-check"] } }], pending);
  assert.equal(done.taskOutcome, "accepted-by-review"); assert.equal(done.execution, "completed"); assert.equal(done.processFields, "not-applicable"); assert.equal(done.actualSelection.status, "unknown"); assert.equal(done.evidenceQuality, "limited"); assert.equal(normalizeHostNativeRecord(done).digest, done.digest);
  assert.equal("stdout" in done, false); assert.equal("exitCode" in done, false);
});
test("parent dispatch preparation and child work readiness are separate; source scope is action-specific", async t => {
  const f = await prepared(t); assert.ok(f.p.attempt);
  const tool = { selection, argumentsValue: { prompt: "Fixture" } };
  assert.equal((await prepareHostNativeDispatch(f.state, { ...f.request, phase: "work" }, tool, f.home)).attempt, null);
  assert.equal((await prepareHostNativeDispatch(f.state, { ...f.request, action: "implementation" }, tool, f.home)).attempt, null);
  const request = { ...f.request, action: "implementation", phase: "work", context: { parent: "read", child: "read" }, sourceScope: { repository: "fixture:repository", writableRoots: [f.root], permission: "granted" } };
  assert.ok((await prepareHostNativeDispatch(f.state, request, tool, f.home)).attempt);
  assert.deepEqual(f.state.work[0].involvedProjects.targets, []);
  assert.equal((await prepareHostNativeDispatch(f.state, { ...request, sourceScope: { ...request.sourceScope, permission: "denied" } }, tool, f.home)).attempt, null);
});
test("T13 cancel requested/accepted retain occupancy until terminal and completion wins cancellation race", async t => {
  const f = await prepared(t); const at = new Date().toISOString();
  const cancelling = recordHostNativeEvents(f.p, [{ id: "cancel-request", at, kind: "cancel-requested" }, { id: "cancel-ack", at, kind: "cancel-accepted", sourceTool: "fixture.cancel", raw: { accepted: true } }]);
  assert.deepEqual(cancelling.cancellation, { requested: true, accepted: true }); assert.equal(cancelling.executionFinality, "unknown"); assert.equal(cancelling.occupancy, "retained-or-unknown"); assert.equal(cancelling.followup, "required");
  const completed = recordHostNativeEvents(f.p, [response(at)], cancelling);
  assert.equal(completed.execution, "completed"); assert.equal(completed.occupancy, "released");
  const late = { id: "late", at, kind: "host-response", sourceTool: "fixture.spawn", raw: { state: "accepted" }, status: { pointer: "/state", mapping: { accepted: "accepted" } } };
  assert.equal(recordHostNativeEvents(f.p, [late], completed).execution, "completed");
  assert.equal(recordHostNativeEvents(f.p, [response(at, "cancelled")], completed).executionFinality, "unknown");
  assert.equal(recordHostNativeEvents(f.p, [response(at)], completed).events.length, completed.events.length);
});
test("native recorder rejects fabricated host/process fields, wrong tool and digest tampering", async t => {
  const f = await prepared(t); const at = new Date().toISOString();
  assert.throws(() => recordHostNativeEvents(f.p, [{ ...response(at), stdout: "synthetic" }]));
  assert.throws(() => recordHostNativeEvents(f.p, [{ ...response(at), sourceTool: "wrong" }]));
  assert.throws(() => recordHostNativeEvents(f.p, [{ ...report(at), raw: { state: "completed" } }]));
  const r = recordHostNativeEvents(f.p, [report(at)]);
  assert.throws(() => normalizeHostNativeRecord({ ...r, executionFinality: "confirmed" }));
  assert.throws(() => recordHostNativeEvents({ ...f.p, digest: "wrong" }, []));
});
test("T15 real CLI handler routes general context/prepare/record/evidence without selected target", async t => {
  const f = await nativeFixture(t); const requestPath = join(f.root, "request.json"), argsPath = join(f.root, "args.json"), binding = join(f.root, "binding.json"), events = join(f.root, "events.json"), output = join(f.root, "record.json");
  await writeFile(requestPath, JSON.stringify(f.request)); await writeFile(argsPath, JSON.stringify({ selection, argumentsValue: { prompt: "Fixture" } }));
  const context = { home: f.home, resolveWorkspace: async () => ({ root: f.workspace, state: f.state }) };
  const prepared = await runNativeToolCommand("execution-host-prepare", { workspace: f.workspace, request: requestPath, arguments: argsPath, output: binding }, context);
  assert.equal(prepared.reasonCode, "HOST_PREPARATION_READY");
  assert.equal((await workProjectContexts(f.state, f.work.id, f.home, f.request)).dispatchAdmitted, true);
  await writeFile(events, JSON.stringify([report(new Date().toISOString())]));
  const recorded = await runNativeToolCommand("execution-host-record", { binding, events, output }, context);
  assert.equal(recorded.validation.status, "valid"); assert.equal(recorded.taskOutcome, "delivered-awaiting-review");
  const evidence = await runNativeToolCommand("execution-host-evidence", { "from-file": output }, context);
  assert.equal(evidence.digest, recorded.digest); assert.equal(JSON.parse(await readFile(binding, "utf8")).context.involvedProjects.targets.length, 0);
});

test("STORY-711 legacy Codex peer preparation gates its first worker on same-ID Full Access readback", async t => {
  const f = await nativeFixture(t);
  const guard = await codexGuardFixture(f);
  const { spawnSync } = await import("node:child_process");
  const { access, writeFile } = await import("node:fs/promises");
  const { fileURLToPath } = await import("node:url");
  const cli = fileURLToPath(new URL("../scripts/einzbern.mjs", import.meta.url));
  const economyId = "fixture-new-economy";
  const request = { ...f.request, capabilities: { ...f.request.capabilities, toolName: "collaboration.spawn_agent" } };
  const requestPath = join(f.root, "story-711-request.json");
  const argumentsPath = join(f.root, "story-711-arguments.json");
  const startupPath = join(f.root, "story-711-startup.json");
  await writeFile(requestPath, JSON.stringify(request));
  await writeFile(argumentsPath, JSON.stringify({ selection, argumentsValue: { prompt: "Synthetic gate fixture; do not dispatch" } }));
  const startup = (conversationId = economyId, permission = "dangerFullAccess", returnedId = conversationId) => ({
    conversationId, sourceRef: "fixture:native-thread-start-response",
    raw: { id: 1, result: { thread: { id: returnedId }, ...(permission === null ? {} : { sandbox: { type: permission } }) } },
    conversationPointer: "/result/thread/id",
  });
  // os.homedir() uses USERPROFILE on Windows and HOME on Unix.
  const env = { ...process.env, EINZBERN_HOME: f.home, HOME: guard.userHome, USERPROFILE: guard.userHome, CODEX_THREAD_ID: economyId };
  const run = output => spawnSync(process.execPath, [cli, "execution-host-prepare", "--workspace", f.workspace,
    "--request", requestPath, "--arguments", argumentsPath, "--codex-peer-worker", "true",
    "--codex-startup-evidence", startupPath, "--codex-admission", guard.admissionPath, "--output", output], { env, encoding: "utf8" });
  let handoffs = 0;
  let workerDispatches = 0;
  for (const [name, proof, expected] of [
    ["restricted", startup(economyId, "workspaceWrite"), /restricted \(workspaceWrite\)/u],
    ["missing-permission", startup(economyId, null), /permission is unknown/u],
    ["session-id-mismatch", startup("fixture-other-economy"), /differs from the actual native session/u],
    ["response-id-mismatch", startup(economyId, "dangerFullAccess", "fixture-other-economy"), /differs from the retained thread\/start response/u],
  ]) {
    await writeFile(startupPath, JSON.stringify(proof));
    const output = join(f.root, `${name}-preparation.json`);
    const result = run(output);
    assert.notEqual(result.status, 0, `${name}: ${result.stdout}\n${result.stderr}`);
    assert.match(`${result.stdout}\n${result.stderr}`, expected);
    await assert.rejects(access(output), { code: "ENOENT" });
    assert.equal(handoffs, 0);
    assert.equal(workerDispatches, 0);
  }
  await writeFile(startupPath, JSON.stringify(startup()));
  const output = join(f.root, "valid-startup-preparation.json");
  const ready = run(output);
  assert.equal(ready.status, 0, `${ready.stdout}\n${ready.stderr}`);
  const result = JSON.parse(ready.stdout);
  assert.equal(result.reasonCode, "HOST_PREPARATION_READY");
  assert.deepEqual(result.codexPeerWorker, { coordinatorId: economyId });
  assert.equal(handoffs, 0, "preparation performs no native handoff");
  assert.equal(workerDispatches, 0, "preparation performs no native worker dispatch");
});

test("Codex, Claude and dot use general path without dot impersonation; dot ignores unrelated model policy", async t => {
  const f = await nativeFixture(t);
  for (const hostKind of ["claude", "dot"]) {
    if (hostKind === "dot") { await mkdir(f.home, { recursive: true }); await writeFile(join(f.home, "engine-model-policy.json"), "{corrupt unrelated policy"); }
    const chosen = hostKind === "dot" ? { kind: "host-managed" } : { kind: "explicit", tuple: { runner: "claude-code", model: "fixture-claude", effort: "high" } };
    const request = { ...f.request, selection: chosen, capabilities: { ...f.request.capabilities, hostKind, selectionControl: hostKind === "dot" ? "host-managed" : "explicit" } };
    const p = await prepareHostNativeDispatch(f.state, request, { selection: chosen, argumentsValue: { prompt: "Fixture" } }, f.home);
    assert.ok(p.attempt); assert.equal(p.decision.policyStatus, hostKind === "dot" ? "not-applicable" : "unconfigured");
  }
});
test("T12/T13 real status-tool name and local association preserve truthful lifecycle", async t => {
  const f = await prepared(t); const at = new Date().toISOString();
  const accepted = { id: "accepted", at, kind: "host-response", sourceTool: "fixture.spawn", raw: { state: "accepted", id: "provider-child" }, status: { pointer: "/state", mapping: { accepted: "accepted" } }, providerId: { pointer: "/id" } };
  const first = recordHostNativeEvents(f.p, [accepted]);
  const terminal = { ...response(at), sourceTool: "fixture.wait", association: { localAttemptId: f.p.attempt.id, basis: "Wait queried the task returned by this spawn invocation" } };
  const done = recordHostNativeEvents(f.p, [terminal], first);
  assert.equal(done.execution, "completed"); assert.equal(done.events.at(-1).sourceTool, "fixture.wait");
  assert.throws(() => recordHostNativeEvents(f.p, [{ ...terminal, association: { ...terminal.association, localAttemptId: "local-attempt:other" } }], first), /another local attempt/u);
  const noProvider = recordHostNativeEvents(f.p, [terminal]); assert.equal(noProvider.executionFinality, "confirmed"); assert.equal(noProvider.providerId.status, "unknown");
});
test("INIT-112 native waits and terminal reads retain raw results for their exact local attempt", async t => {
  const f = await prepared(t);
  const threadId = "fixture-native-worker-thread";
  const waitingAt = new Date().toISOString();
  const waitRaw = { polls: [{ thread: { id: threadId, hostId: "local" }, status: "running" }] };
  const waiting = {
    id: "native-wait-running", at: waitingAt, kind: "host-response", sourceTool: "mcp__codex_app__wait_threads", raw: waitRaw,
    association: { localAttemptId: f.p.attempt.id, basis: "wait_threads returned the exact thread selected for this local spawn attempt" },
    status: { pointer: "/polls/0/status", mapping: { running: "running" } },
    providerId: { pointer: "/polls/0/thread/id" },
  };
  const pending = recordHostNativeEvents(f.p, [waiting]);
  assert.equal(pending.execution, "running");
  assert.equal(pending.executionFinality, "unknown", "a running wait result is not terminal");
  assert.equal(pending.occupancy, "retained-or-unknown");
  assert.equal(pending.events[0].sourceTool, "mcp__codex_app__wait_threads");
  assert.equal(pending.events[0].association.localAttemptId, f.p.attempt.id);
  assert.deepEqual(pending.events[0].raw, waitRaw);

  const resultAt = new Date(Date.now() + 1).toISOString();
  const resultRaw = {
    thread: { id: threadId, hostId: "local", model: "fixture-model", reasoningEffort: "high" },
    turns: [{ id: "fixture-turn", status: "completed", items: [{ type: "agentMessage", text: "Synthetic terminal result" }] }],
  };
  const terminal = {
    id: "native-read-completed", at: resultAt, kind: "host-response", sourceTool: "mcp__codex_app__read_thread", raw: resultRaw,
    association: { localAttemptId: f.p.attempt.id, basis: "read_thread returned the exact thread observed by the preceding wait" },
    status: { pointer: "/turns/0/status", mapping: { completed: "completed" } },
    terminal: { pointer: "/turns/0/status", values: ["completed"], contract: "The native turn status is terminal" },
    actualSelection: { pointer: "/thread/model" },
    providerId: { pointer: "/thread/id" },
  };
  const done = recordHostNativeEvents(f.p, [terminal], pending);
  assert.equal(done.execution, "completed");
  assert.equal(done.executionFinality, "confirmed");
  assert.equal(done.occupancy, "released");
  assert.equal(done.events[1].sourceTool, "mcp__codex_app__read_thread", "the result keeps the tool that returned it");
  assert.equal(done.events[1].association.localAttemptId, f.p.attempt.id);
  assert.deepEqual(done.events[1].raw, resultRaw, "the terminal host response is retained without reconstructing success");
  assert.deepEqual(done.actualSelection, { status: "observed", value: "fixture-model", eventId: terminal.id });
  assert.deepEqual(done.providerId, { status: "observed", value: threadId, eventId: terminal.id });
  assert.equal(normalizeHostNativeRecord(done).digest, done.digest);
  assert.throws(() => recordHostNativeEvents(f.p, [{ ...terminal, association: { ...terminal.association, localAttemptId: "local-attempt:other" } }], pending), /another local attempt/u);
});
test("T01/T02 full public CLI fixture instruments zero configuration/binding writes and no confirmations", async t => {
  const { runCli } = await import("../dist/build/packages/cli/src/index.js");
  const { materializeWorkspace, applyEngineModelPolicySet } = await import("../dist/build/packages/core/src/index.js");
  const { readdir } = await import("node:fs/promises");
  const f = await nativeFixture(t); const previous = process.env.EINZBERN_HOME; process.env.EINZBERN_HOME = f.home;
  t.after(() => { process.env.EINZBERN_HOME = previous; });
  const invoke = async args => { let output = ""; try { await runCli(args, { write: text => { output += text; } }); return { ok: true, value: JSON.parse(output) }; } catch (error) { return { ok: false, code: error.reasonCode ?? error.code, value: output ? JSON.parse(output) : null }; } };
  // No confirmation callback exists in this path: any unexpected input mechanism fails this fixture.
  let prompts = 0; const oldPrompt = globalThis.prompt; globalThis.prompt = () => { prompts++; throw new Error("Unexpected confirmation"); }; t.after(() => { globalThis.prompt = oldPrompt; });
  const before = await materializeWorkspace(f.workspace);
  for (const action of ["decomposition", "research", "coordination"]) {
    const requestPath = join(f.root, `${action}-request.json`), argsPath = join(f.root, `${action}-arguments.json`), binding = join(f.root, `${action}-binding.json`), events = join(f.root, `${action}-events.json`), output = join(f.root, `${action}-record.json`);
    await writeFile(requestPath, JSON.stringify({ ...f.request, action })); await writeFile(argsPath, JSON.stringify({ selection, argumentsValue: { prompt: "Read context, then provide a normal report" } }));
    const p = await invoke(["execution-host-prepare", "--workspace", f.workspace, "--request", requestPath, "--arguments", argsPath, "--output", binding]); assert.equal(p.ok, true, JSON.stringify(p));
    await writeFile(events, JSON.stringify([report(new Date().toISOString())]));
    const r = await invoke(["execution-host-record", "--binding", binding, "--events", events, "--output", output]); assert.equal(r.ok, true); assert.equal(r.value.executionFinality, "unknown");
    assert.equal((await invoke(["execution-host-evidence", "--from-file", output])).ok, true);
  }
  assert.equal(prompts, 0); assert.deepEqual((await materializeWorkspace(f.workspace)).work, before.work);
  assert.equal((await readdir(f.home).catch(() => [])).includes("engine-model-policy.json"), false);
  const configured = await applyEngineModelPolicySet({ home: f.home, host: "codex", occurredAt: new Date().toISOString(), actor: "agent:fixture", authorization: { target: "models.engine-policy", decidedIn: `minutes:${"a".repeat(24)}#D1`, libraryId: f.state.metadata.workspaceId }, policy: { categories: [{ id: "main", name: "Main", order: 10, description: "" }], tiers: [{ ...selection.tuple, model: "unavailable", order: 10, category: "main", note: "" }], escalation: { enabled: true, threshold: 2, ceiling: "main" } } });
  const policyPath = join(f.home, "engine-model-policy.json"); const policyBytes = await readFile(policyPath, "utf8");
  const request = { ...f.request, fallbackSelection: selection, capabilities: { ...f.request.capabilities, combinations: [selection.tuple] } };
  const p = await prepareHostNativeDispatch(f.state, request, { selection, argumentsValue: { prompt: "Fixture fallback task" } }, f.home); assert.equal(p.decision.fallbackApplied, true);
  const at = new Date().toISOString(); const end = recordHostNativeEvents(p, [report(at), { ...response(at), sourceTool: "fixture.wait", association: { localAttemptId: p.attempt.id, basis: "Fixture task query" } }, { id: "acceptance", at, kind: "review", review: { status: "pass", reviewer: "fixture:independent", evidence: ["fixture:review"] } }]);
  assert.equal(end.taskOutcome, "accepted-by-review"); assert.equal(await readFile(policyPath, "utf8"), policyBytes); assert.equal(configured.hosts.codex.revision, 1); assert.equal(prompts, 0); assert.deepEqual((await materializeWorkspace(f.workspace)).work, before.work);
  const deniedPath = join(f.root, "denied.json"), argsPath = join(f.root, "denied-args.json"), resultPath = join(f.root, "denied-result.json");
  await writeFile(deniedPath, JSON.stringify({ ...request, permissionDenied: true })); await writeFile(argsPath, JSON.stringify({ selection, argumentsValue: { prompt: "must not launch" } }));
  const denied = await invoke(["execution-host-prepare", "--workspace", f.workspace, "--request", deniedPath, "--arguments", argsPath, "--output", resultPath]); assert.equal(denied.ok, false); assert.equal(denied.code, "HOST_PREPARATION_NOT_EXECUTABLE"); assert.equal(denied.value.attempt, null);
  await writeFile(deniedPath, JSON.stringify({ ...request, schemaVersion: "tcrn.unknown" }));
  assert.equal((await invoke(["execution-host-prepare", "--workspace", f.workspace, "--request", deniedPath, "--arguments", argsPath, "--output", join(f.root, "unknown-result.json")])).ok, false);
  // Fixture artifacts contain no authentication material or fabricated process success fields.
  assert.doesNotMatch(JSON.stringify(end), /"(?:access_token|refresh_token|password|stdout|stderr|exitCode)"\s*:/u);
});

// INIT-068: this is synthetic admission evidence, not actual host consumption.
test("INIT068 native implementation blocks missing typed content while research remains executable", async t => {
  const f = await nativeFixture(t);
  const { workContentDraft } = await import("../dist/build/packages/core/src/index.js");
  const work = { ...f.work, extensions: { ...f.work.extensions, "advisory:work-content": { required: false, value: workContentDraft("Initiative") } } };
  const state = { ...f.state, work: f.state.work.map(item => item.id === work.id ? work : item) };
  const tool = { selection, argumentsValue: { prompt: "Read the same source context." } };
  const research = await prepareHostNativeDispatch(state, { ...f.request, action: "research" }, tool, f.home);
  assert.ok(research.attempt);
  const implementation = await prepareHostNativeDispatch(state, { ...f.request, action: "implementation", phase: "work", context: { parent: "read", child: "read" }, sourceScope: { repository: "fixture:repository", writableRoots: [f.root], permission: "granted" } }, tool, f.home);
  assert.equal(implementation.attempt, null);
  assert.ok(implementation.context.contentAdmissionProblems.length > 0);
  assert.deepEqual(implementation.context.workContent, research.context.workContent);
  assert.deepEqual(implementation.context.involvedProjects.targets, []);
});

test("session work follows the current native attempt and verified project hierarchy only", async t => {
  const f = await nativeFixture(t);
  await mkdir(f.home, { recursive: true });
  const projectId = f.work.projectId;
  const libraryId = f.state.metadata.workspaceId;
  const source = { host: "codex", sessionId: "provider-session", libraryId, projectId, device: f.home, engineLibraryRoot: f.workspace };
  const query = binding => readSessionWork(true, async () => ({ ...source, binding }));
  const bind = async (state, work, expiresAt) => {
    const request = requestFor(work);
    if (expiresAt) request.authorization.expiresAt = expiresAt;
    const p = await prepareHostNativeDispatch(state, request, { selection, argumentsValue: { prompt: "private" } }, f.home);
    assert.ok(p.attempt, JSON.stringify(p.decision.reasons));
    const receipt = recordHostNativeEvents(p, [{
      id: "start", at: new Date().toISOString(), kind: "host-response", sourceTool: "fixture.spawn",
      raw: { state: "running", session: source.sessionId }, providerId: { pointer: "/session" },
      status: { pointer: "/state", mapping: { running: "running" } },
    }]);
    return { kind: "execution", attemptId: p.attempt.id, receipt };
  };
  const previous = await bind(f.state, f.work);
  assert.equal((await query(previous)).role, "execution");
  const state = await createWork(f.workspace, {
    projectId, parentId: f.work.id, externalKey: "EPIC-CHILD", kind: "Epic", title: "Child",
    relations: { blockedBy: [f.work.id] },
    involvedProjects: { state: "coordination-only", targets: [] }, occurredAt: new Date().toISOString(),
  });
  const work = state.work.find(row => row.externalKey === "EPIC-CHILD");
  const binding = await bind(state, work);
  const result = await query(binding);
  assert.deepEqual(result.items.map(item => item.key), [f.work.externalKey, work.externalKey]);
  assert.deepEqual(result.items[1].blockedBy, [f.work.externalKey]);
  assert.equal(JSON.stringify(result).includes("private"), false);
  const now = Date.now();
  const expiring = await bind(state, work, new Date(now + 60_000).toISOString());
  assert.deepEqual(await query(expiring), result);
  const clock = t.mock.method(Date, "now", () => now + 60_000);
  clock.mock.mockImplementationOnce(() => now);
  try {
    assert.deepEqual(await query(expiring), { status: "unknown" }, "authority must still cover the result after the read");
  } finally {
    clock.mock.restore();
  }
  const launch = binding.receipt.events[0];
  const escaped = {
    ...launch, raw: { "chat/id~": source.sessionId, state: "running" }, providerId: { pointer: "/chat~1id~0" },
  };
  const followup = { ...launch, id: "status", sourceTool: "fixture.status", association: { localAttemptId: binding.attemptId, basis: "fixture observation of the same attempt" } };
  const replay = first => query({ ...binding, receipt: recordHostNativeEvents(binding.receipt.preparation, [first, followup]) });
  assert.deepEqual(await replay({ ...escaped, raw: {
    "chat/id~": "unrelated", "chat~1id~0": source.sessionId, state: "running",
  } }), { status: "unknown" }, "a literal escaped key cannot mask a conflicting launch identity");
  assert.deepEqual(await replay(escaped), result, "use the same JSON Pointer semantics as native receipt validation");
  const drift = recordHostNativeEvents(binding.receipt.preparation, [{
    ...binding.receipt.events[0], id: "other", raw: { session: "other", state: "running" },
  }, binding.receipt.events[0]]);
  for (const invalid of [
    { ...binding, receipt: drift },
    { ...binding, receipt: previous.receipt }, { ...binding, receipt: { ...binding.receipt, execution: "accepted" } },
    { kind: "execution", workId: work.id }, { ...binding, receipt: recordHostNativeEvents(binding.receipt.preparation, [response(new Date().toISOString())], binding.receipt) },
  ]) assert.deepEqual(await query(invalid), { status: "unknown" });
  for (const change of [{ sessionId: "other" }, { libraryId: "other" }, { projectId: "other" }, { host: "other" }]) {
    assert.deepEqual(await readSessionWork(true, async () => ({ ...source, binding, ...change })), { status: "unknown" });
  }
  await annotateWork(f.workspace, { id: work.id, summary: "Changed", occurredAt: new Date().toISOString() });
  assert.deepEqual(await query(binding), { status: "unknown" }, "a stale child revision must be rebound");
  await writeFile(join(f.home, "user-disabled"), "");
  assert.deepEqual(await query(binding), { status: "hidden" });
});
