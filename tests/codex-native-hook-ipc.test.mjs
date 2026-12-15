// SPDX-License-Identifier: Apache-2.0
// Isolated hook fixtures only. No socket server, RPC or real host is started.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { access, writeFile } from "node:fs/promises";
import test from "node:test";
import { runHookEvent } from "../scripts/einzbern-hook.mjs";

import { armCodexReminder, codexReminderLines, runCodexPeerHook } from "../dist/build/packages/core/src/codex-peer-hooks.js";
import { registerCodexRootScope } from "../dist/build/packages/core/src/codex-root-scope.js";
import { prepareHostNativeDispatch } from "../dist/build/packages/core/src/dispatch-workflow.js";
import { transitionWork } from "../dist/build/packages/core/src/workspace.js";
import { reconcileImplementationQueue } from "../dist/build/packages/core/src/implementation-queue.js";
import { nativeFixture, tuple } from "./helpers/host-native-fixture.mjs";
import { applyEngineModelPolicySet, engineModelPolicyOnboarding } from "../dist/build/packages/core/src/engine-model-policy.js";

test("the old IPC helper is not shipped as an active fallback", async () => {
  await assert.rejects(access(new URL("../scripts/lib/codex-native-hook-ipc.mjs", import.meta.url)), { code: "ENOENT" });
});

test("stale stop/wait invocations cannot reactivate transport even with stale payload and environment", async t => {
  const keys = ["EINZBERN_HOST", "EINZBERN_CODEX_NATIVE_HOOK_SOCKET"];
  const before = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  t.after(() => { for (const key of keys) { if (before[key] === undefined) delete process.env[key]; else process.env[key] = before[key]; } });
  process.env.EINZBERN_CODEX_NATIVE_HOOK_SOCKET = "/nonexistent/retired/socket";
  for (const host of ["codex", "claude-code", "dsh", "chatgpt-dot", "unknown"]) {
    process.env.EINZBERN_HOST = host;
    for (const event of ["subagent-stop", "collector-wait"]) {
      assert.equal(await runHookEvent({ event, payload: { agent_id: "old-collector", last_assistant_message: "EINZBERN_SUBAGENT_STOP_V1 {}" }, nativeController: { handleSubagentStop() { throw new Error("must not call retired controller"); } } }), null, `${host}/${event}`);
    }
  }
});

test("Codex entry and successful handoff consume only the registered current queue", async t => {
  const f = await nativeFixture(t);
  const { state, work, home, workspace } = f;
  const at = "2026-11-28T00:00:00Z";
  const fixtureRootId = "fixture-reminder";
  const fixtureCodexCwd = process.cwd();
  const policyDraft = engineModelPolicyOnboarding("codex");
  await applyEngineModelPolicySet({
    home: f.home,
    host: "codex",
    actor: "agent:fixture",
    occurredAt: at,
    authorization: { target: "models.engine-policy", decidedIn: `minutes:${"a".repeat(24)}#D1`, libraryId: state.metadata.workspaceId },
    policy: { ...policyDraft, tiers: policyDraft.tiers.map(row => row.category === "flagship" ? row : row.category === "main" ? { ...row, runner: "codex", model: "fixture-main-model", effort: "max" } : { ...row, ...tuple }) },
  });

  const startupEvidence = {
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
  const rootThreadId = fixtureRootId;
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

  const preparation = await prepareHostNativeDispatch(state, request, { selection: request.selection,
    argumentsValue: { prompt: "Synthetic test" }, nativeSessionId: rootThreadId }, home);
  await registerCodexRootScope({ device: home, engineLibraryRoot: workspace, state, requestValue: request,
    preparation, rootThreadId, startupEvidence });
  const scope = { initiatives: [{ id: work.id, authority: request.authorization.basis }] };
  const { scopeDigest } = reconcileImplementationQueue(state, scope);
  const load = async () => ({ library: workspace, libraryId: state.metadata.workspaceId, scope });
  const config = { enabled: true, projectId: work.projectId, nativeProjectId: null };
  const ready = { workId: work.id, revision: work.revision, finding: "ready", evidence: "fixture", reason: "verified" };
  const execution = { observedAt: new Date().toISOString(), scopeDigest, evidence: "fixture", inFlight: [], unreceived: [] };
  const arm = (changes = {}) => armCodexReminder(home, rootThreadId, {
    codexReminder: config, items: [ready], execution, ...changes,
  }, load);
  const body = { session_id: rootThreadId };
  const read = (extra = {}, event = "SessionStart", projectId = work.projectId) =>
    codexReminderLines(home, event, { ...body, ...extra }, workspace, projectId);
  await assert.rejects(arm({ codexReminder: { ...config, nativeProjectId: "wrong" } }));
  await arm({ execution: { ...execution, unreceived: ["lost"] } });
  assert.deepEqual(await read(), []);
  await arm({ execution: { ...execution, inFlight: ["worker"] } });
  assert.deepEqual(await read(), []);
  await arm();
  assert.deepEqual(await read({ agent_id: "child" }), []);
  assert.deepEqual(await read({}, "SessionStart", "other"), []);
  assert.deepEqual(await read({ session_id: "other" }), []);
  const delivered = await Promise.all([read(), read({}, "UserPromptSubmit")]);
  assert.equal(delivered.flat().length, 1);
  assert.match(delivered.flat()[0], /dispatch/u);
  await arm();
  assert.deepEqual(await read(), []);
  await arm({ codexReminder: { ...config, ownerDecisions: [work.id] },
    items: [{ ...ready, finding: "blocked", resumeWhen: "private question" }] });
  const handoff = { tool_name: "mcp__codex_app__send_message_to_thread",
    tool_input: { threadId: "target" }, tool_response: { threadId: "target" } };
  assert.deepEqual(await read({ ...handoff, tool_response: { threadId: "mismatch" } }, "PostToolUse"), []);
  for (const result of [{ isError: true }, { error: "denied" }, { ok: false }, { status: "failed" }]) {
    const tool_response = JSON.stringify({ threadId: "target", ...result });
    assert.deepEqual(await read({ ...handoff, tool_response }, "PostToolUse"), []);
  }
  const output = JSON.stringify({ threadId: "target" });
  for (const tool_response of [{ output, error: "denied" }, { output, status: "cancelled" }, { output, ok: false },
    { threadId: "target", status: "unknown" }, { threadId: "target", hostId: "different" },
    { output: JSON.stringify({ threadId: "target", exit_code: 1 }) }, JSON.stringify({ threadId: "target", exit_code: 1 })]) {
    assert.deepEqual(await read({ ...handoff, tool_response }, "PostToolUse"), []);
  }
  const [notice] = await read(handoff, "PostToolUse");
  assert.match(notice, /Owner/u);
  assert.doesNotMatch(notice, /private question/u);
  const decision = question => arm({ codexReminder: { ...config, ownerDecisions: [work.id] },
    items: [{ ...ready, finding: "blocked", resumeWhen: question }] });
  await decision("new blocker");
  const wait = { tool_name: "multi_agent_v1.wait_agent", tool_input: { targets: ["worker"] },
    tool_response: { status: { worker: { completed: "done" } } } };
  assert.deepEqual(await read({ ...wait, tool_input: { targets: ["other"] } }, "PostToolUse"), []);
  assert.match((await read(wait, "PostToolUse"))[0], /Owner/u);
  await decision("app server handoff");
  const native = { ...wait, tool_name: "multi_agent_v1wait_agent", tool_response: JSON.stringify({
    status: { worker: { completed: "OK" } }, timed_out: false,
  }) };
  assert.deepEqual(await read({ ...native, tool_response: "malformed" }, "PostToolUse"), []);
  assert.match((await read(native, "PostToolUse"))[0], /Owner/u);
  await decision("observe new worker");
  await runCodexPeerHook("PostToolUse", { ...body, tool_name: "multi_agent_v1spawn_agent" }, home);
  assert.deepEqual(await read(), []);
  for (const tool_name of ["multi_agent_v1__spawn_agent", "collaborationspawn_agent", "multi_agent_v1send_input", "multi_agent_v1.send_input", "collaboration.followup_task", "resume_agent"]) {
    await decision("new attempt " + tool_name);
    await runCodexPeerHook("PostToolUse", { ...body, tool_name }, home);
    assert.deepEqual(await read(), [], tool_name);
  }
  for (const invalid of [{ codexReminder: {} }, async () => { throw new Error("bad input"); }]) {
    await decision("refresh failure");
    await assert.rejects(armCodexReminder(home, rootThreadId, invalid, load));
    assert.deepEqual(await read(), []);
  }
  await decision("wait flags");
  for (const tool_response of [{ ...wait.tool_response, timed_out: "true" },
    { status: { worker: { completed: "OK", failed: "error" } } }]) {
    assert.deepEqual(await read({ ...wait, tool_response }, "PostToolUse"), []);
  }
  const racing = await armCodexReminder(home, rootThreadId, {
    codexReminder: { ...config, ownerDecisions: [work.id] }, execution,
    items: [{ ...ready, finding: "blocked", resumeWhen: "racing worker" }],
  }, async () => {
    await runCodexPeerHook("PostToolUse", { ...body, tool_name: "multi_agent_v1spawn_agent" }, home);
    return load();
  });
  assert.equal(racing.codexReminder, "invalidated");
  assert.deepEqual(await read(), []);
  await decision("disable outside project");
  const configPath = join(f.root, "disable.json");
  await writeFile(configPath, JSON.stringify({ codexReminder: { enabled: false } }));
  const disabled = spawnSync(process.execPath, [
    fileURLToPath(new URL("../scripts/einzbern.mjs", import.meta.url)), "execution-codex-reminder-arm", "--assessments", configPath,
  ], { cwd: f.root, env: { ...process.env, EINZBERN_HOME: home, CODEX_THREAD_ID: rootThreadId }, encoding: "utf8" });
  assert.equal(disabled.status, 0, disabled.stderr);
  assert.equal(JSON.parse(disabled.stdout).codexReminder, "disabled");
  assert.deepEqual(await read(), []);
  await decision("test disable");
  await armCodexReminder(home, rootThreadId, { codexReminder: { enabled: false } }, () => assert.fail("disabled read"));
  assert.deepEqual(await read(), []);

  // Only the responsible fixture transitions work. A hook cannot reuse a
  // previously empty roster across revisions, including validation and done.
  await decision("will be stale");
  let tick = 0;
  const move = status => transitionWork(workspace, { id: work.id, status, summary: "Independent fixture check",
    occurredAt: new Date(Date.parse(at) + ++tick * 1000).toISOString() });
  const refresh = current => arm({ items: [], execution: { ...execution,
    scopeDigest: reconcileImplementationQueue(current, scope).scopeDigest } });
  await move("ready");
  await move("active");
  assert.deepEqual(await read(), []);
  assert.equal((await refresh(await move("pending-validate"))).status, "pending-validate");
  const validated = await move("validated");
  const receipt = await refresh(validated);
  assert.equal(receipt.closureReady, true);
  assert.match((await read())[0], /ready-to-close/u);
  assert.equal((await refresh(validated)).status, "validated");
  assert.equal((await refresh(await move("done"))).status, "done");
  assert.deepEqual(await read(), []);
});
