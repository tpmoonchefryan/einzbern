// SPDX-License-Identifier: Apache-2.0
// Compiled public hook and isolated temporary Engine/device fixtures only.
import "./helpers/device-home.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  applyMachineSettingSet,
  CODEX_DUAL_CONVERSATION_SETTING,
  CODEX_NON_COORDINATOR_POLLING_SETTING,
  MACHINE_SETTINGS_FILE_NAME,
  readCodexConversationSettings,
} from "../dist/build/packages/core/src/machine-settings.js";
import { applyEngineModelPolicySet, engineModelPolicyOnboarding } from "../dist/build/packages/core/src/engine-model-policy.js";
import { readCodexRootScope, readSessionWork } from "../dist/build/packages/core/src/codex-root-scope.js";
import { registerCodexRootScope } from "../dist/build/packages/core/src/codex-root-scope.js";
import { prepareHostNativeDispatch } from "../dist/build/packages/core/src/dispatch-workflow.js";
import { resolveCodexPollingPolicy } from "../dist/build/packages/core/src/codex-peer-hooks.js";
import { createWork, transitionWork, annotateWork } from "../dist/build/packages/core/src/workspace.js";
import { nativeFixture, tuple, codexGuardFixture } from "./helpers/host-native-fixture.mjs";

const at = "2026-11-28T00:00:00.000Z";

function threadReadPayload(sessionId, target, toolUseId, hostId = "local") {
  return {
    session_id: sessionId,
    turn_id: "root-turn",
    tool_use_id: toolUseId,
    tool_name: "mcp__codex_app__read_thread",
    tool_input: { threadId: target, hostId },
  };
}

function readResponse(target, status = "inProgress", hostId = "local") {
  return { thread: { id: target, hostId }, page: { order: "newest_first" }, turns: [{ id: "child-turn", status }] };
}

function assertDenied(output, message) {
  assert.equal(typeof output, "string", message);
  assert.equal(JSON.parse(output).hookSpecificOutput.permissionDecision, "deny", message);
}

function evidenceForProjects(source, rootId, projects, selectedProjectId) {
  const evidence = structuredClone(source);
  evidence.conversationId = rootId;
  evidence.sourceRef = "fixture:App Server thread/start response copy for project-selection contract";
  const response = evidence.raw.result?.thread ?? evidence.raw.thread;
  response.id = rootId;
  response.projectId = selectedProjectId;
  evidence.raw.id = `start-${rootId}`;
  evidence.startupRequest.sourceRef = "fixture:App Server thread/start request copy for project-selection contract";
  evidence.startupRequest.raw.id = evidence.raw.id;
  evidence.startupRequest.raw.params.projectId = selectedProjectId;
  evidence.projectList.sourceRef = "fixture:App Server project/list response copy for project-selection contract";
  evidence.projectList.request.sourceRef = "fixture:App Server project/list request copy for project-selection contract";
  evidence.projectList.raw.id = `projects-${rootId}`;
  evidence.projectList.request.raw.id = evidence.projectList.raw.id;
  const segments = evidence.projectList.projectsPointer.slice(1).split("/");
  let parent = evidence.projectList.raw;
  for (const segment of segments.slice(0, -1)) parent = parent[segment];
  parent[segments.at(-1)] = projects;
  if (evidence.cwdReadback) {
    evidence.cwdReadback.sourceRef = "fixture:App Server thread/read response copy for project-selection contract";
    evidence.cwdReadback.request.sourceRef = "fixture:App Server thread/read request copy for project-selection contract";
    evidence.cwdReadback.raw.id = `read-${rootId}`;
    evidence.cwdReadback.request.raw.id = evidence.cwdReadback.raw.id;
    evidence.cwdReadback.request.raw.params.threadId = rootId;
    const thread = evidence.cwdReadback.raw.result?.thread ?? evidence.cwdReadback.raw.thread;
    thread.id = rootId;
    thread.projectId = selectedProjectId;
  }
  return evidence;
}

test("registered Economy root can start with a Main action and resumes only its live native child", async t => {
  const f = await nativeFixture(t);
  const fixtureCodexCwd = join(await realpath(f.root), "codex-project");
  await mkdir(fixtureCodexCwd, { recursive: true });

  let state = await createWork(f.workspace, {
    projectId: f.state.projects[0].id,
    externalKey: "INIT-112-ROOT-SCOPE-FIXTURE",
    kind: "Initiative",
    parentId: null,
    status: "active",
    title: "Synthetic root scope lifecycle",
    involvedProjects: { state: "coordination-only", targets: [] },
    occurredAt: at,
  });
  const work = state.work.find(row => row.externalKey === "INIT-112-ROOT-SCOPE-FIXTURE");
  assert.ok(work);

  let tick = 0;
  const occurredAt = () => new Date(Date.parse(at) + ++tick * 1000).toISOString();
  await applyMachineSettingSet({ path: join(f.home, MACHINE_SETTINGS_FILE_NAME), key: CODEX_DUAL_CONVERSATION_SETTING, value: "true", occurredAt: occurredAt() });
  await applyMachineSettingSet({ path: join(f.home, MACHINE_SETTINGS_FILE_NAME), key: CODEX_NON_COORDINATOR_POLLING_SETTING, value: "false", occurredAt: occurredAt() });
  const settingsFile = join(f.home, MACHINE_SETTINGS_FILE_NAME);
  const settingsBytes = await readFile(settingsFile);
  assert.deepEqual(await readCodexConversationSettings(f.home), { dualConversation: true, allowNonCoordinatorPolling: false });

  const policyDraft = engineModelPolicyOnboarding("codex");
  await applyEngineModelPolicySet({
    home: f.home,
    host: "codex",
    actor: "agent:fixture",
    occurredAt: occurredAt(),
    authorization: { target: "models.engine-policy", decidedIn: `minutes:${"a".repeat(24)}#D1`, libraryId: state.metadata.workspaceId },
    policy: { ...policyDraft, tiers: policyDraft.tiers.map(row => row.category === "flagship" ? row : row.category === "main" ? { ...row, runner: "codex", model: "fixture-main-model", effort: "max" } : { ...row, ...tuple }) },
  });

  let startupEvidence;
  const useLiveStartupEvidence = Boolean(process.env.CODEX_ROOT_STARTUP_EVIDENCE);
  if (process.env.CODEX_ROOT_STARTUP_EVIDENCE) {
    startupEvidence = JSON.parse(await readFile(process.env.CODEX_ROOT_STARTUP_EVIDENCE, "utf8"));
    if (!startupEvidence.projectList && process.env.CODEX_ROOT_PROJECT_LIST_EVIDENCE) {
      startupEvidence.projectList = JSON.parse(await readFile(process.env.CODEX_ROOT_PROJECT_LIST_EVIDENCE, "utf8"));
    }
  } else {
    const fixtureRootId = "fixture-appserver-root-thread";
    startupEvidence = {
      conversationId: fixtureRootId,
      sourceRef: "fixture:App Server thread/start response",
      raw: { id: "start-1", result: { model: tuple.model, reasoningEffort: tuple.effort, serviceTier: "default", thread: { id: fixtureRootId, cwd: fixtureCodexCwd, projectId: null, model: tuple.model, reasoningEffort: tuple.effort } } },
      conversationPointer: "/result/thread/id",
      projectList: {
        sourceRef: "fixture:App Server project/list response for selected cwd",
        raw: { id: "projects-1", result: { data: [] } },
        projectsPointer: "/result/data",
        request: { sourceRef: "fixture:App Server project/list request", raw: { id: "projects-1", method: "project/list", params: {} } },
      },
      startupRequest: {
        sourceRef: "fixture:App Server thread/start request",
        raw: { id: "start-1", method: "thread/start", params: { cwd: fixtureCodexCwd, projectId: null, model: tuple.model, config: { model_reasoning_effort: tuple.effort }, serviceTier: "default" } },
      },
      rootPolicy: {
        sourceRef: "fixture:execution-policy-resolve --host codex --category economy",
        raw: { reasonCode: "EXECUTION_POLICY_RESOLVED", host: "codex", category: "economy", origin: { kind: "device-engine", digest: "a".repeat(64), revision: 1 }, record: { category: "economy", runner: "codex", model: tuple.model, effort: tuple.effort, note: "Standard (Codex service_tier=default)" } },
      },
      cwdReadback: {
        sourceRef: "fixture:App Server thread/read response",
        raw: { id: "read-1", result: { thread: { id: fixtureRootId, cwd: fixtureCodexCwd, projectId: null } } },
        request: { sourceRef: "fixture:App Server thread/read request", raw: { id: "read-1", method: "thread/read", params: { threadId: fixtureRootId } } },
        threadIdPointer: "/result/thread/id",
        cwdPointer: "/result/thread/cwd",
      },
    };
  }
  const rootThreadId = useLiveStartupEvidence
    ? process.env.CODEX_THREAD_ID ?? startupEvidence.conversationId
    : "fixture-appserver-root-thread";
  assert.equal(startupEvidence.conversationId, rootThreadId, "injected raw evidence names the actual root thread ID");
  const codexCwd = startupEvidence.startupRequest.raw.params.cwd;
  assert.ok(typeof codexCwd === "string" && isAbsolute(codexCwd), "startup evidence supplies an absolute root cwd");
  const request = {
    schemaVersion: "tcrn.host-execution-request.v1",
    workId: work.id,
    workRevision: work.revision,
    action: "coordination",
    phase: "dispatch",
    // This first task is a bounded Main decision; root category comes from its
    // normal-creation Economy policy/readback, not this child-task selection.
    category: "main",
    rejections: 0,
    requestedAgents: 1,
    capabilities: { ...f.request.capabilities, hostKind: "codex", toolName: "collaboration.spawn_agent", sessionRef: rootThreadId },
    selection: { kind: "explicit", tuple: { runner: "codex", model: "fixture-main-model", effort: "max" } },
    authorization: { ...f.request.authorization, workIds: [work.id], actions: ["coordination"], hosts: ["codex"] },
    context: { parent: "read", child: "read" },
  };
  const requestPath = join(f.root, "root-request.json");
  const argumentsPath = join(f.root, "root-arguments.json");
  const startupPath = join(f.root, "root-startup-evidence.json");
  const outputPath = join(f.root, "root-preparation.json");
  await writeFile(requestPath, JSON.stringify(request));
  await writeFile(argumentsPath, JSON.stringify({ selection: request.selection, argumentsValue: { prompt: "Synthetic root registration fixture; no native dispatch" } }));
  await writeFile(startupPath, JSON.stringify(startupEvidence));
  const guard = await codexGuardFixture(f, codexCwd);
  const cli = fileURLToPath(new URL("../scripts/einzbern.mjs", import.meta.url));
  const env = { ...process.env, EINZBERN_HOME: f.home, HOME: guard.userHome, USERPROFILE: guard.userHome, CODEX_THREAD_ID: rootThreadId };
  // The same work and legacy settings can stay in the current conversation.
  // A pinned model may differ from the configured Main tier.
  const pinned = { kind: "explicit", tuple: { ...tuple, model: "fixture-user-choice" } };
  const ordinaryPath = join(f.root, "ordinary-request.json");
  const ordinaryArgs = join(f.root, "ordinary-arguments.json");
  await writeFile(ordinaryPath, JSON.stringify({ ...request, selection: pinned, hardLimits: { exactSelection: pinned } }));
  await writeFile(ordinaryArgs, JSON.stringify({ selection: pinned, argumentsValue: { prompt: "Prepare a bounded child" } }));
  const ordinary = spawnSync(process.execPath, [
    cli, "execution-host-prepare", "--workspace", f.workspace, "--request", ordinaryPath,
    "--arguments", ordinaryArgs, "--output", join(f.root, "ordinary-preparation.json"),
  ], { cwd: codexCwd, env, encoding: "utf8" });
  assert.equal(ordinary.status, 0, `${ordinary.stdout}\n${ordinary.stderr}`);
  const child = JSON.parse(ordinary.stdout);
  assert.equal(child.reasonCode, "HOST_PREPARATION_READY");
  assert.equal(child.attempt.argumentsValue.model, pinned.tuple.model);
  assert.equal(child.attempt.argumentsValue.reasoning_effort, pinned.tuple.effort);
  assert.equal(child.rootScopeRegistration, undefined);
  assert.equal((await readCodexRootScope(f.home, rootThreadId)).status, "unregistered");

  const command = [process.execPath, cli, "execution-host-prepare", "--workspace", f.workspace, "--request", requestPath,
    "--arguments", argumentsPath, "--codex-single-root", "true", "--codex-startup-evidence", startupPath,
    "--codex-admission", guard.admissionPath, "--output", outputPath];
  await applyMachineSettingSet({ path: settingsFile, key: "execution.ignoreTiers", value: "true", occurredAt: occurredAt() });
  const ignored = spawnSync(command[0], command.slice(1), { cwd: codexCwd, env, encoding: "utf8" });
  assert.notEqual(ignored.status, 0);
  assert.match(ignored.stderr, /EXECUTION_POLICY_INVALID|requires the Economy tier/u);
  assert.equal((await readCodexRootScope(f.home, rootThreadId)).status, "unregistered");
  await writeFile(settingsFile, settingsBytes);
  const prepared = spawnSync(command[0], command.slice(1), { cwd: codexCwd, env, encoding: "utf8" });
  assert.equal(prepared.status, 0, `${prepared.stdout}\n${prepared.stderr}`);
  const preparation = JSON.parse(prepared.stdout);
  assert.equal(preparation.reasonCode, "HOST_PREPARATION_READY");
  assert.deepEqual(preparation.rootScopeRegistration, {
    rootThreadId,
    appServerProjectId: startupEvidence.startupRequest.raw.params.projectId ?? null,
    codexCwd,
    engineWorkspaceId: state.metadata.workspaceId,
    engineProjectId: work.projectId,
    workId: work.id,
    workRevision: work.revision,
    scopeFileRef: preparation.rootScopeRegistration.scopeFileRef,
    digest: preparation.rootScopeRegistration.digest,
  });
  assert.ok(preparation.rootScopeRegistration.scopeFileRef.includes("codex-root-scopes"));
  const stored = JSON.parse(await readFile(preparation.rootScopeRegistration.scopeFileRef, "utf8"));
  assert.equal(stored.engineLibraryRoot, await realpath(f.workspace), "Engine library path remains independent from the Codex project cwd");
  assert.equal(stored.engine.workspaceId, state.metadata.workspaceId);
  assert.equal(stored.engine.projectId, work.projectId);
  assert.equal(stored.engine.workId, work.id);
  assert.equal(stored.engine.workRevision, work.revision);
  assert.equal(stored.codexCwd, codexCwd);
  assert.equal(stored.rootSelection.category, "economy");
  assert.equal(stored.rootSelection.configured.model, startupEvidence.rootPolicy.raw.record.model);
  assert.equal(stored.rootSelection.hostReadback.model, startupEvidence.raw.result.model ?? startupEvidence.raw.result.thread.model);
  assert.equal(stored.dispatchAction, "coordination", "a bounded Main coordination task can be the root's first authorized dispatch");
  assert.notEqual(stored.rootSelection.hostReadback.model, request.selection.tuple.model,
    "root model comes from normal Economy root policy and host readback, not the first Main task selection");
  assert.equal(request.sourceScope, undefined, "a bounded coordination task does not need implementation source scope");
  assert.equal(stored.startupEvidence.startupRequest.raw.params.projectId ?? null, startupEvidence.startupRequest.raw.params.projectId ?? null);
  const nativeStartThread = stored.startupEvidence.raw.result?.thread ?? stored.startupEvidence.raw.thread;
  assert.equal(nativeStartThread.id, rootThreadId);
  assert.equal(nativeStartThread.projectId ?? null, startupEvidence.startupRequest.raw.params.projectId ?? null, "thread/start response agrees with the selected native project ID");
  const projectListResponse = stored.startupEvidence.projectList.raw;
  const projectListRows = stored.startupEvidence.projectList.projectsPointer.split("/").slice(1).reduce((value, segment) => value?.[segment], projectListResponse);
  assert.equal(Array.isArray(projectListRows), true, "raw project/list evidence preserves the native project registry for the selected cwd");
  if (stored.startupEvidence.cwdReadback) {
    const readThread = stored.startupEvidence.cwdReadback.raw.result?.thread ?? stored.startupEvidence.cwdReadback.raw.thread;
    assert.equal(readThread.id, rootThreadId);
    assert.equal(readThread.cwd, codexCwd);
    assert.equal(readThread.projectId ?? null, startupEvidence.startupRequest.raw.params.projectId ?? null, "thread/read response agrees with the selected native project ID");
  } else {
    assert.equal(nativeStartThread.cwd, codexCwd, "thread/start response may itself carry the actual cwd");
  }
  assert.equal((await readCodexRootScope(f.home, rootThreadId)).status, "active");
  const source = {
    host: "codex", sessionId: rootThreadId, libraryId: state.metadata.workspaceId,
    projectId: work.projectId, device: f.home, engineLibraryRoot: f.workspace,
    binding: { kind: "codex-root", nativeProjectId: nativeStartThread.projectId ?? null },
  };
  const inspect = (changes = {}) => readSessionWork(true, async () => ({ ...source, ...changes }));
  const projection = await inspect();
  assert.deepEqual(projection, { status: "ready", role: "root", items: [{
    key: work.externalKey, title: work.title, kind: "Initiative", revision: work.revision, status: "active",
    closureReady: false, blockedBy: [], pendingOwnerDecision: false,
  }] });
  assert.deepEqual(await inspect({ sessionId: "another-session", workId: work.id }), { status: "hidden" });
  for (const change of [
    { host: "opencode" }, { projectId: "wrong" }, { libraryId: "other-library" },
    { device: join(f.root, "offline-device") }, { engineLibraryRoot: join(f.root, "offline-library") },
    { binding: { ...source.binding, nativeProjectId: "different-native-project" } },
  ]) assert.deepEqual(await inspect(change), { status: "unknown" });
  let reads = 0;
  assert.deepEqual(await readSessionWork(false, async () => { reads++; return source; }), { status: "hidden" });
  assert.equal(reads, 0);
  assert.deepEqual(await readSessionWork(true, async () => null), { status: "hidden" });
  assert.deepEqual(await readSessionWork(true, async () => { throw new Error("private"); }), { status: "unknown" });
  const workPhaseRequest = { ...request, phase: "work" };
  const workPhasePreparation = await prepareHostNativeDispatch(state, workPhaseRequest, { selection: request.selection, argumentsValue: { prompt: "Not a new dispatch" }, nativeSessionId: rootThreadId }, f.home);
  assert.ok(workPhasePreparation.attempt);
  await assert.rejects(registerCodexRootScope({
    device: f.home,
    engineLibraryRoot: f.workspace,
    state,
    requestValue: workPhaseRequest,
    preparation: workPhasePreparation,
    rootThreadId,
    startupEvidence,
  }), /requires one executable Codex dispatch request/u, "work-phase continuation cannot enroll a new root scope");
  const registrationPreparation = await prepareHostNativeDispatch(state, request, { selection: request.selection, argumentsValue: { prompt: "Dispatch evidence" }, nativeSessionId: rootThreadId }, f.home);
  assert.ok(registrationPreparation.attempt);
  const nonNullStartProjectId = structuredClone(startupEvidence);
  const changedStartThread = nonNullStartProjectId.raw.result?.thread ?? nonNullStartProjectId.raw.thread;
  changedStartThread.projectId = "unapproved-native-project-id";
  await assert.rejects(registerCodexRootScope({
    device: f.home, engineLibraryRoot: f.workspace, state, requestValue: request,
    preparation: registrationPreparation, rootThreadId, startupEvidence: nonNullStartProjectId,
  }), /thread\/start response projectId differs/u);
  const nonNullReadProjectId = structuredClone(startupEvidence);
  if (!nonNullReadProjectId.cwdReadback) {
    const readId = "invalid-project-readback";
    nonNullReadProjectId.cwdReadback = {
      sourceRef: "fixture:App Server thread/read response",
      raw: { jsonrpc: "2.0", id: readId, result: { thread: { id: rootThreadId, cwd: codexCwd, projectId: "unapproved-native-project-id" } } },
      request: { sourceRef: "fixture:App Server thread/read request", raw: { jsonrpc: "2.0", id: readId, method: "thread/read", params: { threadId: rootThreadId } } },
      threadIdPointer: "/result/thread/id", cwdPointer: "/result/thread/cwd",
    };
  } else {
    const changedReadThread = nonNullReadProjectId.cwdReadback.raw.result?.thread ?? nonNullReadProjectId.cwdReadback.raw.thread;
    changedReadThread.projectId = "unapproved-native-project-id";
  }
  await assert.rejects(registerCodexRootScope({
    device: f.home, engineLibraryRoot: f.workspace, state, requestValue: request,
    preparation: registrationPreparation, rootThreadId, startupEvidence: nonNullReadProjectId,
  }), /thread\/read response projectId differs/u);
  const wrongJsonRpc = structuredClone(startupEvidence);
  wrongJsonRpc.raw.jsonrpc = "1.0";
  await assert.rejects(registerCodexRootScope({
    device: f.home, engineLibraryRoot: f.workspace, state, requestValue: request,
    preparation: registrationPreparation, rootThreadId, startupEvidence: wrongJsonRpc,
  }), /unsupported JSON-RPC version/u);
  const wrongRootPolicy = structuredClone(startupEvidence);
  wrongRootPolicy.rootPolicy.raw.category = "main";
  wrongRootPolicy.rootPolicy.raw.record.category = "main";
  await assert.rejects(registerCodexRootScope({
    device: f.home, engineLibraryRoot: f.workspace, state, requestValue: request,
    preparation: registrationPreparation, rootThreadId, startupEvidence: wrongRootPolicy,
  }), /normal-creation Economy execution-policy-resolve readback/u);

  const originalCwd = process.cwd();
  process.chdir(codexCwd);
  try {
    const registerSelection = async (fixtureId, evidence) => {
      const fixtureRequest = { ...request, capabilities: { ...request.capabilities, sessionRef: fixtureId } };
      const preparation = await prepareHostNativeDispatch(state, fixtureRequest,
        { selection: fixtureRequest.selection, argumentsValue: { prompt: "Native project selection fixture" }, nativeSessionId: fixtureId }, f.home);
      assert.ok(preparation.attempt);
      return registerCodexRootScope({ device: f.home, engineLibraryRoot: f.workspace, state,
        requestValue: fixtureRequest, preparation, rootThreadId: fixtureId, startupEvidence: evidence });
    };
    const matchingProjectId = "fixture-registered-code-project";
    const matchingRootId = "fixture-root-with-registered-project";
    const matchingEvidence = evidenceForProjects(startupEvidence, matchingRootId,
      [{ id: matchingProjectId, roots: [{ path: codexCwd }] }], matchingProjectId);
    const matchingReceipt = await registerSelection(matchingRootId, matchingEvidence);
    assert.equal(matchingReceipt.appServerProjectId, matchingProjectId,
      "the unique registered project matching cwd is preserved in the root binding");

    const unrelatedRootId = "fixture-root-with-unrelated-registry";
    const unrelatedEvidence = evidenceForProjects(startupEvidence, unrelatedRootId,
      [{ id: "fixture-other-project", roots: [{ path: join(codexCwd, "other") }] }], null);
    const unrelatedReceipt = await registerSelection(unrelatedRootId, unrelatedEvidence);
    assert.equal(unrelatedReceipt.appServerProjectId, null,
      "an unrelated registry entry leaves the native project ID unset and uses cwd");

    const ambiguousEvidence = evidenceForProjects(startupEvidence, "fixture-root-ambiguous-projects", [
      { id: "fixture-code-project-a", roots: [{ path: codexCwd }] },
      { id: "fixture-code-project-b", roots: [{ path: codexCwd }] },
    ], "fixture-code-project-a");
    await assert.rejects(registerSelection("fixture-root-ambiguous-projects", ambiguousEvidence), /multiple App Server projects match/u);
  } finally {
    process.chdir(originalCwd);
  }
  assert.equal((await readCodexRootScope(f.home, rootThreadId)).status, "active", "rejected non-dispatch registration leaves the exact existing scope intact");
  assert.deepEqual(await resolveCodexPollingPolicy(f.home, rootThreadId), {
    mode: "single-conversation", scope: "native-children", reasonCode: "CODEX_POLLING_REGISTERED_ROOT",
  });
  assert.deepEqual(await resolveCodexPollingPolicy(f.home, "fixture-unrelated-root"), {
    mode: "dual-conversation", scope: "none", reasonCode: "CODEX_POLLING_DISABLED",
  });

  const { runCodexPeerHook } = await import("../dist/build/packages/core/src/codex-peer-hooks.js");
  const hook = (event, payload) => runCodexPeerHook(event, payload, f.home);
  await hook("UserPromptSubmit", { session_id: rootThreadId, turn_id: "prompt-1", prompt: "Check the same-root worker" });
  const childId = process.env.CODEX_NATIVE_CHILD_ID ?? process.env.CODEX_CHILD_THREAD_ID ?? "fixture-native-child-from-root";
  await hook("SubagentStart", { session_id: rootThreadId, agent_id: childId, agent_type: "worker" });
  const childQuery = threadReadPayload(rootThreadId, childId, "child-read-1");
  assert.equal((await hook("PreToolUse", childQuery)).reasonCode, "HOOK_QUERY_STARTED");
  assert.equal((await hook("PostToolUse", { ...childQuery, tool_response: readResponse(childId) })).reasonCode, "HOOK_QUERY_CHILD_IN_PROGRESS");

  await transitionWork(f.workspace, { id: work.id, status: "blocked", occurredAt: occurredAt() });
  assert.equal((await inspect()).items[0].pendingOwnerDecision, false);
  assert.equal((await inspect({ ownerDecisions: [work.id] })).items[0].pendingOwnerDecision, true);
  await transitionWork(f.workspace, { id: work.id, status: "active", occurredAt: occurredAt() });

  // Advance both workflow status and evidence while the native child remains active.
  state = await transitionWork(f.workspace, { id: work.id, status: "pending-validate", occurredAt: occurredAt() });
  state = await annotateWork(f.workspace, {
    id: work.id,
    result: {
      schemaVersion: "tcrn.native-implementation-result.v1",
      status: "pending-validator",
      ok: false,
      exitCode: null,
      command: "fixture:independent-INIT-validator",
      dependencies: [],
      evidence: "fixture:validator-started",
      revision: state.work.find(row => row.id === work.id).revision + 1,
      scopeDigest: "a".repeat(64),
      workId: work.id,
    },
    occurredAt: occurredAt(),
  });
  assert.ok(state.work.find(row => row.id === work.id).revision > work.revision);
  assert.equal((await inspect()).items[0].status, "pending-validate");
  assert.equal((await readCodexRootScope(f.home, rootThreadId)).status, "active");
  assert.equal((await hook("PreToolUse", { ...childQuery, tool_use_id: "child-read-2" })).reasonCode, "HOOK_QUERY_STARTED", "same-root child remains queryable while inProgress after pending-validation/evidence revisions");
  const secondRead = { ...childQuery, tool_use_id: "child-read-2" };
  assert.equal((await hook("PostToolUse", { ...secondRead, tool_response: readResponse(childId) })).reasonCode, "HOOK_QUERY_CHILD_IN_PROGRESS");

  const terminalRead = { ...childQuery, tool_use_id: "child-read-terminal" };
  assert.equal((await hook("PreToolUse", terminalRead)).reasonCode, "HOOK_QUERY_STARTED");
  assert.equal((await hook("PostToolUse", { ...terminalRead, tool_response: readResponse(childId, "completed") })).reasonCode, "HOOK_QUERY_LOOP_ENDED");
  assertDenied((await hook("PreToolUse", { ...terminalRead, tool_use_id: "child-read-after-terminal" })).output, "terminal child results cannot be polled again");

  state = await transitionWork(f.workspace, { id: work.id, status: "validated", summary: "Independent INIT validator accepted the fixture", occurredAt: occurredAt() });
  assert.equal(state.work.find(row => row.id === work.id).status, "done");
  const accepted = (await inspect()).items[0];
  assert.equal(accepted.status, "validated");
  assert.equal(accepted.closureReady, true);
  assert.equal((await readCodexRootScope(f.home, rootThreadId)).status, "stale", "a terminal Engine work item ends the root scope");

  await hook("UserPromptSubmit", { session_id: rootThreadId, turn_id: "prompt-unknown", prompt: "One-time unknown-target status check" });
  const unknown = threadReadPayload(rootThreadId, "fixture-unknown-target", "unknown-first");
  assert.equal((await hook("PreToolUse", unknown)).reasonCode, "HOOK_QUERY_STARTED", "existing one-time check behavior remains available");
  assert.equal((await hook("PostToolUse", { ...unknown, tool_response: readResponse("fixture-unknown-target", "unknown") })).reasonCode, "HOOK_QUERY_LOOP_ENDED");
  assertDenied((await hook("PreToolUse", { ...unknown, tool_use_id: "unknown-second" })).output, "unknown targets cannot continue a polling loop");

  await hook("UserPromptSubmit", { session_id: rootThreadId, turn_id: "prompt-unrelated", prompt: "One-time unrelated-target status check" });
  const unrelated = threadReadPayload(rootThreadId, "fixture-unrelated-root-child", "unrelated-first");
  assert.equal((await hook("PreToolUse", unrelated)).reasonCode, "HOOK_QUERY_STARTED");
  assert.equal((await hook("PostToolUse", { ...unrelated, tool_response: readResponse("fixture-unrelated-root-child") })).reasonCode, "HOOK_QUERY_LOOP_ENDED");
  assertDenied((await hook("PreToolUse", { ...unrelated, tool_use_id: "unrelated-second" })).output, "unobserved/unrelated native targets cannot continue a polling loop");

  await hook("UserPromptSubmit", { session_id: rootThreadId, turn_id: "prompt-remote", prompt: "One-time remote target status check" });
  const remote = threadReadPayload(rootThreadId, childId, "remote-first", "remote");
  assert.equal((await hook("PreToolUse", remote)).reasonCode, "HOOK_QUERY_STARTED");
  assert.equal((await hook("PostToolUse", { ...remote, tool_response: readResponse(childId, "inProgress", "remote") })).reasonCode, "HOOK_QUERY_LOOP_ENDED");
  assertDenied((await hook("PreToolUse", { ...remote, tool_use_id: "remote-second" })).output, "a remote host thread is not this root's native child");

  assert.deepEqual(await readCodexConversationSettings(f.home), { dualConversation: true, allowNonCoordinatorPolling: false });
  assert.deepEqual(await readFile(settingsFile), settingsBytes, "root registration and polling leave explicit legacy device values byte-for-byte unchanged");
  await transitionWork(f.workspace, { id: work.id, status: "done", occurredAt: occurredAt() });
  assert.equal((await inspect()).items[0].status, "done");
});

test("754: a larger host override cannot lift the generic child cap in either tier mode", async t => {
  const { workProjectContexts } = await import("../dist/build/packages/core/src/project-chain.js");
  const f = await nativeFixture(t);
  const policy = engineModelPolicyOnboarding("codex");
  const occurredAt = new Date().toISOString();
  await applyEngineModelPolicySet({
    home: f.home, host: "codex", actor: "agent:fixture", occurredAt,
    authorization: { target: "models.engine-policy", decidedIn: `minutes:${"a".repeat(24)}#D1`, libraryId: f.state.metadata.workspaceId },
    policy: { ...policy, maxConcurrentSubagents: 4 },
  });
  const path = join(f.home, MACHINE_SETTINGS_FILE_NAME);
  await applyMachineSettingSet({ path, key: "models.maxConcurrentSubagents", value: "1", occurredAt });
  const request = { ...f.request, requestedAgents: 2, capabilities: { ...f.request.capabilities,
    platformCapacity: { limit: 8, active: 1, includesParent: true, parentActive: true } } };
  for (const value of ["false", "true"]) {
    await applyMachineSettingSet({ path, key: "execution.ignoreTiers", value, occurredAt });
    const context = await workProjectContexts(f.state, f.work.id, f.home, request);
    assert.equal(context.dispatchAdmitted, false);
    assert.ok(context.executionDecision.reasons.includes("configured-children-concurrency-exceeded"));
  }
});
