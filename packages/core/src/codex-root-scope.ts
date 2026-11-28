// SPDX-License-Identifier: Apache-2.0
import { createHash } from "node:crypto";
import { mkdir, readFile, realpath } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { canonicalSha256 } from "../../protocol/src/index.js";
import { writeFileAtomic } from "./atomic-file.js";
import { withFileLock } from "./file-lock.js";
import { materializeWorkspaceFromGenesis } from "./workspace.js";
import type { WorkspaceState } from "./workspace.js";
import { validateHostExecutionRequest } from "./execution-fallback.js";
import type { HostExecutionRequest } from "./execution-fallback.js";
import { isCodexNativeSpawn } from "./codex-tool-identity.js";
import { validatePackDispatchContext } from "./pack-dispatch.js";
import { validateHostNativePreparation } from "./native-tool-evidence.js";
import { workContent } from "./work-content.js";
import { isValidationLabel } from "./work-validation.js";

type ObjectValue = Record<string, unknown>;
type StartupEvidence = {
  readonly conversationId: string;
  readonly sourceRef: string;
  readonly raw: unknown;
  readonly conversationPointer: string;
  readonly projectList: {
    readonly sourceRef: string;
    readonly raw: unknown;
    readonly projectsPointer: string;
    readonly request: { readonly sourceRef: string; readonly raw: unknown };
  };
  readonly startupRequest: { readonly sourceRef: string; readonly raw: unknown };
  readonly rootPolicy: { readonly sourceRef: string; readonly raw: unknown };
  readonly cwdReadback?: {
    readonly sourceRef: string;
    readonly raw: unknown;
    readonly request: { readonly sourceRef: string; readonly raw: unknown };
    readonly threadIdPointer: string;
    readonly cwdPointer: string;
  };
};

interface CodexRootSelection {
  readonly category: "economy";
  readonly policySourceRef: string;
  readonly policyRevision: number;
  readonly policyDigest: string;
  readonly configured: { readonly model: string; readonly effort: string; readonly serviceTier: string | null };
  readonly hostReadback: { readonly model: string; readonly effort: string | null; readonly serviceTier: string | null };
}

interface CodexRootScopeRecord {
  readonly schemaVersion: "einzbern.codex-root-scope.v1";
  readonly rootThreadId: string;
  readonly dispatchAction: HostExecutionRequest["action"];
  readonly engineLibraryRoot: string;
  readonly codexCwd: string;
  readonly engine: {
    readonly workspaceId: string;
    readonly projectId: string;
    readonly workId: string;
    readonly workRevision: number;
    readonly workScopeDigest: string;
  };
  readonly pack?: {
    readonly id: string;
    readonly revision: number;
    readonly projectId: string;
    readonly scopeDigest: string;
    readonly assignmentId: string;
    readonly batchAttemptId: string;
  };
  readonly authorization: HostExecutionRequest["authorization"];
  readonly startupEvidence: StartupEvidence;
  readonly rootSelection: CodexRootSelection;
  readonly registeredAt: string;
}

export type CodexRootScopeRead =
  | { readonly status: "unregistered" | "stale" }
  | { readonly status: "active"; readonly record: CodexRootScopeRecord; readonly digest: string }
  | { readonly status: "error"; readonly reason: string };

export class CodexRootScopeError extends Error {
  readonly reasonCode = "CODEX_ROOT_SCOPE_INVALID";
}

export interface CodexRootScopeRegistrationReceipt {
  readonly rootThreadId: string;
  readonly appServerProjectId: string | null;
  readonly codexCwd: string;
  readonly engineWorkspaceId: string;
  readonly engineProjectId: string;
  readonly workId: string;
  readonly workRevision: number;
  readonly scopeFileRef: string;
  readonly digest: string;
}

const object = (value: unknown): ObjectValue | null => value !== null && typeof value === "object" && !Array.isArray(value) ? value as ObjectValue : null;
const text = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const rpcId = (value: unknown): boolean => typeof value === "string" && value.length > 0 || typeof value === "number" && Number.isFinite(value);
const hash = (value: string): string => createHash("sha256").update(value).digest("hex");
function fail(message: string): never { throw new CodexRootScopeError(message); }

function rootScopeFile(device: string, rootThreadId: string): string {
  return join(device, "codex-root-scopes", hash(rootThreadId), "scope.json");
}

function pointer(value: unknown, path: string, field: "id" | "cwd"): unknown {
  const supported = field === "id" ? ["/result/thread/id", "/thread/id"] : ["/result/thread/cwd", "/thread/cwd"];
  if (!supported.includes(path)) fail(`root evidence must use a supported thread ${field} pointer`);
  let found = value;
  for (const segment of path.slice(1).split("/")) {
    if (found === null || typeof found !== "object" || !Object.hasOwn(found, segment)) fail("root thread ID is missing from the retained thread/start response");
    found = (found as ObjectValue)[segment];
  }
  return found;
}

function optionalPointer(value: unknown, path: string): unknown {
  let found = value;
  for (const segment of path.slice(1).split("/")) {
    if (found === null || typeof found !== "object" || !Object.hasOwn(found, segment)) return undefined;
    found = (found as ObjectValue)[segment];
  }
  return found;
}

function validOptionalJsonRpcVersion(value: ObjectValue): boolean {
  return !Object.hasOwn(value, "jsonrpc") || value.jsonrpc === "2.0";
}

function nativeProjectId(value: unknown): unknown {
  const thread = object(optionalPointer(value, "/result/thread")) ?? object(optionalPointer(value, "/thread"));
  if (thread && Object.hasOwn(thread, "projectId")) return thread.projectId;
  const result = object(optionalPointer(value, "/result"));
  return result && Object.hasOwn(result, "projectId") ? result.projectId : undefined;
}

function selectedNativeProjectId(projects: unknown[], cwd: string): string | null {
  const matches = projects.map(object).filter((project): project is ObjectValue => project !== null &&
    Array.isArray(project.roots) && project.roots.some(root => object(root)?.path === cwd));
  if (matches.length > 1) fail("multiple App Server projects match the actual root cwd; project binding is ambiguous");
  if (matches.length === 0) return null;
  const project = matches[0];
  if (!project || !text(project.id)) fail("the unique App Server project matching the actual root cwd has no usable ID");
  return project.id;
}

function validateRootSelection(value: unknown, params: ObjectValue, startResponse: ObjectValue): CodexRootSelection {
  const evidence = object(value);
  const policy = object(evidence?.raw);
  const origin = object(policy?.origin);
  const record = object(policy?.record);
  if (!evidence || Object.keys(evidence).length !== 2 || !text(evidence.sourceRef) ||
      !policy || policy.reasonCode !== "EXECUTION_POLICY_RESOLVED" || policy.host !== "codex" || policy.category !== "economy" ||
      !origin || origin.kind !== "device-engine" || !text(origin.digest) || !Number.isSafeInteger(origin.revision) || Number(origin.revision) < 1 ||
      !record || record.category !== "economy" || record.runner !== "codex" || !text(record.model) || !text(record.effort)) {
    fail("root registration needs the normal-creation Economy execution-policy-resolve readback");
  }
  const config = object(params.config);
  if (params.model !== record.model || config?.model_reasoning_effort !== record.effort) {
    fail("thread/start model and effort do not match the Economy root policy readback");
  }
  const tierMatch = text(record.note) ? /service_tier=([a-z0-9_-]+)/iu.exec(record.note) : null;
  const configuredTier = tierMatch?.[1] ?? null;
  if (configuredTier !== null && params.serviceTier !== configuredTier) {
    fail("thread/start service tier does not match the Economy root policy readback");
  }
  const responseResult = object(startResponse.result);
  const thread = object(responseResult?.thread) ?? object(startResponse.thread);
  const actualModel = responseResult?.model ?? thread?.model;
  const actualEffort = responseResult?.reasoningEffort ?? thread?.reasoningEffort;
  const actualTier = responseResult?.serviceTier ?? thread?.serviceTier;
  if (!text(actualModel)) fail("thread/start host readback does not identify the actual root model");
  return {
    category: "economy",
    policySourceRef: evidence.sourceRef,
    policyRevision: Number(origin.revision),
    policyDigest: String(origin.digest),
    configured: { model: record.model, effort: record.effort, serviceTier: configuredTier },
    hostReadback: {
      model: actualModel,
      effort: text(actualEffort) ? actualEffort : null,
      serviceTier: text(actualTier) ? actualTier : null,
    },
  };
}

function validateStartupEvidence(value: unknown, actualRootThreadId: string): {
  readonly evidence: StartupEvidence;
  readonly cwd: string;
  readonly nativeProjectId: string | null;
  readonly rootSelection: CodexRootSelection;
} {
  const row = object(value);
  if (!row || Object.keys(row).some(key => !["conversationId", "sourceRef", "raw", "conversationPointer", "projectList", "startupRequest", "rootPolicy", "cwdReadback"].includes(key)) ||
      !["conversationId", "sourceRef", "raw", "conversationPointer", "projectList", "startupRequest", "rootPolicy"].every(key => Object.hasOwn(row, key))) {
    fail("root registration needs raw project/list, thread/start, and Economy root-policy evidence");
  }
  if (!text(actualRootThreadId) || actualRootThreadId.startsWith("local-attempt:") || !text(row.conversationId) ||
      row.conversationId !== actualRootThreadId || !text(row.sourceRef)) {
    fail("root startup evidence must name this actual App Server thread/start response and active root thread ID");
  }
  const returnedId = pointer(row.raw, String(row.conversationPointer), "id");
  if (returnedId !== actualRootThreadId) fail("root thread ID differs from the retained App Server thread/start response");
  const response = object(row.raw);
  if (!response || !validOptionalJsonRpcVersion(response)) fail("thread/start response has an unsupported JSON-RPC version");
  const request = object(row.startupRequest);
  const requestRaw = object(request?.raw);
  const params = object(requestRaw?.params);
  if (!request || Object.keys(request).length !== 2 || !text(request.sourceRef) ||
      !requestRaw || !validOptionalJsonRpcVersion(requestRaw) || requestRaw.method !== "thread/start" ||
      !rpcId(requestRaw.id) || requestRaw.id !== response.id || !params || !text(params.cwd) || !isAbsolute(params.cwd)) {
    fail("root startup request must be the same-ID thread/start call with an absolute cwd");
  }
  const projectList = object(row.projectList);
  const projectListRequest = object(projectList?.request);
  const projectListRequestRaw = object(projectListRequest?.raw);
  const projectListResponse = object(projectList?.raw);
  if (!projectList || Object.keys(projectList).length !== 4 || !text(projectList.sourceRef) ||
      !projectListRequest || Object.keys(projectListRequest).length !== 2 || !text(projectListRequest.sourceRef) ||
      !projectListRequestRaw || !validOptionalJsonRpcVersion(projectListRequestRaw) || projectListRequestRaw.method !== "project/list" ||
      !projectListResponse || !validOptionalJsonRpcVersion(projectListResponse) || !rpcId(projectListRequestRaw.id) || projectListRequestRaw.id !== projectListResponse.id ||
      !["/result/projects", "/result/data", "/projects"].includes(String(projectList.projectsPointer)) ||
      !Array.isArray(optionalPointer(projectList.raw, String(projectList.projectsPointer))) || !object(projectListRequestRaw.params)) {
    fail("root project/list evidence must be a correlated raw response listing App Server projects");
  }
  const nativeProjectIdValue = selectedNativeProjectId(optionalPointer(projectList.raw, String(projectList.projectsPointer)) as unknown[], params.cwd);
  const requestedProjectId = params.projectId === undefined || params.projectId === null ? null : params.projectId;
  if ((requestedProjectId !== null && !text(requestedProjectId)) || requestedProjectId !== nativeProjectIdValue) {
    fail("thread/start projectId must match the unique registered App Server project for the actual root cwd, or be null when none matches");
  }
  const responseProjectId = nativeProjectId(row.raw);
  if ((responseProjectId === undefined || responseProjectId === null ? null : responseProjectId) !== nativeProjectIdValue) {
    fail("thread/start response projectId differs from the project/list selection for the actual root cwd");
  }
  const rootSelection = validateRootSelection(row.rootPolicy, params, response);
  let cwdFromResponse = optionalPointer(row.raw, "/result/thread/cwd") ?? optionalPointer(row.raw, "/thread/cwd");
  if (row.cwdReadback !== undefined) {
    const readback = object(row.cwdReadback);
    const readRequest = object(readback?.request);
    const readRequestRaw = object(readRequest?.raw);
    const readParams = object(readRequestRaw?.params);
    if (!readback || Object.keys(readback).length !== 5 || !text(readback.sourceRef) ||
        !readRequest || Object.keys(readRequest).length !== 2 || !text(readRequest.sourceRef) ||
        !readRequestRaw || !validOptionalJsonRpcVersion(readRequestRaw) || readRequestRaw.method !== "thread/read" ||
        !object(readback.raw) || !validOptionalJsonRpcVersion(object(readback.raw)!) || !rpcId(readRequestRaw.id) || readRequestRaw.id !== object(readback.raw)?.id ||
        !readParams || readParams.threadId !== actualRootThreadId ||
        !text(readback.threadIdPointer) || !text(readback.cwdPointer)) fail("cwd readback must retain a supported same-thread thread/read response");
    const readbackThreadId = pointer(readback.raw, readback.threadIdPointer, "id");
    const readbackCwd = pointer(readback.raw, readback.cwdPointer, "cwd");
    const readbackProjectId = nativeProjectId(readback.raw);
    if ((readbackProjectId === undefined || readbackProjectId === null ? null : readbackProjectId) !== nativeProjectIdValue) {
      fail("root thread/read response projectId differs from the project/list selection for the actual root cwd");
    }
    if (readbackThreadId !== actualRootThreadId || !text(readbackCwd) || !isAbsolute(readbackCwd)) fail("thread/read cwd evidence differs from the actual root thread");
    if (cwdFromResponse !== undefined && cwdFromResponse !== readbackCwd) fail("thread/start and thread/read cwd observations differ");
    cwdFromResponse = readbackCwd;
  }
  if (!text(cwdFromResponse) || cwdFromResponse !== params.cwd) fail("actual root cwd is unknown or differs between thread/start and its cwd readback");
  return {
    evidence: structuredClone(row) as unknown as StartupEvidence,
    cwd: String(cwdFromResponse),
    nativeProjectId: nativeProjectIdValue,
    rootSelection,
  };
}

function scopePath(directory: string): string { return join(directory, "scope.json"); }

function validateAuthorization(request: HostExecutionRequest): void {
  const authorization = request.authorization;
  if (authorization.status !== "covered" || !authorization.actions.includes(request.action) ||
      !authorization.hosts.includes("codex") || (authorization.workIds !== "all" && !authorization.workIds.includes(request.workId))) {
    fail("single-root scope needs an existing Codex authorization covering this Engine dispatch");
  }
}

/** Work status, report evidence and Pack row progress can advance without changing scope. */
function authorizationScopeDigest(state: WorkspaceState, work: WorkspaceState["work"][number]): string {
  const content = workContent(work);
  let contentScope: unknown = null;
  if (content !== null) {
    const { evidence: _evidence, completion: _completion, packPlan, ...scope } = content;
    if (packPlan === undefined) {
      contentScope = scope;
    } else {
      const { assignments, ...plan } = packPlan;
      contentScope = {
        ...scope,
        packPlan: {
          ...plan,
          assignments: assignments.map(({ status: _status, resultSources: _resultSources, ...assignment }) => assignment),
        },
      };
    }
  }
  const progressExtensions = new Set(["advisory:work-content", "advisory:evidence", "advisory:evidence-snapshot", "advisory:result"]);
  const scopeExtensions = Object.fromEntries(Object.entries(work.extensions).filter(([key]) => !progressExtensions.has(key)));
  return canonicalSha256({
    workspaceId: state.metadata.workspaceId,
    projectId: work.projectId,
    workId: work.id,
    externalKey: work.externalKey,
    kind: work.kind,
    title: work.title ?? null,
    parentId: work.parentId,
    labels: (work.labels ?? []).filter(label => !isValidationLabel(label)),
    involvedProjects: work.involvedProjects ?? null,
    content: contentScope,
    extensions: scopeExtensions,
  });
}

function resolveCurrentWork(state: WorkspaceState, request: HostExecutionRequest): { readonly projectId: string; readonly scopeDigest: string } {
  const work = state.work.find(row => row.id === request.workId && !row.tombstone);
  if (!work || work.revision !== request.workRevision || ["blocked", "done", "cancelled"].includes(work.status)) {
    fail("single-root scope needs the current, open Engine work revision");
  }
  const project = state.projects.find(row => row.id === work.projectId && !row.tombstone);
  if (!project) fail("single-root scope Engine project is missing or retired");
  if (request.projectRef !== undefined && (request.projectRef.libraryId !== state.metadata.workspaceId || request.projectRef.projectId !== work.projectId)) {
    fail("single-root Engine project reference differs from the work's owning project");
  }
  return { projectId: work.projectId, scopeDigest: authorizationScopeDigest(state, work) };
}

function validateStoredRecord(value: unknown, rootThreadId: string): { readonly record: CodexRootScopeRecord; readonly digest: string } {
  const row = object(value);
  if (!row) fail("known root scope cannot be recovered");
  const { digest, ...payload } = row;
  if (digest !== canonicalSha256(payload) || row.schemaVersion !== "einzbern.codex-root-scope.v1" ||
      row.rootThreadId !== rootThreadId || !text(row.engineLibraryRoot) || !isAbsolute(row.engineLibraryRoot) ||
      !text(row.codexCwd) || !isAbsolute(row.codexCwd) ||
      !text(row.registeredAt) || !text(digest)) fail("known root scope identity or digest is invalid");
  const engine = object(row.engine);
  if (!engine || !text(engine.workspaceId) || !text(engine.projectId) || !text(engine.workId) ||
      !Number.isSafeInteger(engine.workRevision) || Number(engine.workRevision) < 1 ||
      !text(engine.workScopeDigest)) fail("known root scope Engine binding is invalid");
  const pack = object(row.pack);
  if (row.pack !== undefined && (!pack || !text(pack.id) || !Number.isSafeInteger(pack.revision) || Number(pack.revision) < 1 ||
      !text(pack.projectId) || !text(pack.scopeDigest) || !text(pack.assignmentId) || !text(pack.batchAttemptId))) fail("known root scope Pack binding is invalid");
  const authorization = object(row.authorization);
  const dispatchAction = row.dispatchAction ?? "implementation";
  if (!authorization || authorization.status !== "covered" || !Array.isArray(authorization.actions) ||
      !["decomposition", "research", "coordination", "implementation", "validation"].includes(String(dispatchAction)) ||
      !authorization.actions.includes(dispatchAction) || !Array.isArray(authorization.hosts) ||
      !authorization.hosts.includes("codex") || (authorization.workIds !== "all" &&
      (!Array.isArray(authorization.workIds) || !authorization.workIds.includes(engine.workId)))) fail("known root scope authorization is invalid");
  const startup = validateStartupEvidence(row.startupEvidence, rootThreadId);
  if (startup.cwd !== row.codexCwd || canonicalSha256(startup.rootSelection) !== canonicalSha256(row.rootSelection)) {
    fail("known root scope cwd or Economy model readback differs from its retained App Server evidence");
  }
  const record = { ...payload, startupEvidence: startup.evidence } as unknown as CodexRootScopeRecord;
  return { record, digest: String(digest) };
}

/** Register only after a successful authorized Engine dispatch preparation for a normal Economy root. */
export async function registerCodexRootScope(input: {
  readonly device: string;
  readonly engineLibraryRoot: string;
  readonly state: WorkspaceState;
  readonly requestValue: unknown;
  readonly preparation: { readonly attempt: unknown; readonly context: unknown; readonly decision: { readonly request: unknown } };
  readonly rootThreadId: string;
  readonly startupEvidence: unknown;
  readonly registeredAt?: string;
}): Promise<CodexRootScopeRegistrationReceipt> {
  const request = validateHostExecutionRequest(input.requestValue);
  const preparation = validateHostNativePreparation(input.preparation);
  if (!preparation.attempt || object(preparation.context)?.dispatchAdmitted !== true ||
      canonicalSha256(preparation.decision.request) !== canonicalSha256(request)) fail("root scope registration requires its successful Engine preparation");
  if (!isAbsolute(input.engineLibraryRoot) || request.phase !== "dispatch" || request.capabilities.hostKind !== "codex" ||
      !isCodexNativeSpawn(request.capabilities.toolName) || request.requestedAgents !== 1) {
    fail("root scope registration requires one executable Codex dispatch request");
  }
  validateAuthorization(request);
  const startup = validateStartupEvidence(input.startupEvidence, input.rootThreadId);
  const executionCwd = await realpath(process.cwd());
  const startupCwd = await realpath(startup.cwd);
  if (executionCwd !== startupCwd) fail("execution cwd differs from the actual Codex root thread/start cwd");
  const engineLibraryRoot = await realpath(input.engineLibraryRoot);
  const state = await materializeWorkspaceFromGenesis(engineLibraryRoot);
  if (state.metadata.workspaceId !== input.state.metadata.workspaceId ||
      (request.projectRef !== undefined && state.metadata.workspaceId !== request.projectRef.libraryId)) {
    fail("root scope library differs from the current Engine project/work request");
  }
  const workBinding = resolveCurrentWork(state, request);
  if (state.metadata.workspaceId !== input.state.metadata.workspaceId) fail("root scope workspace changed during preparation");
  const projectRef = request.projectRef ?? { libraryId: state.metadata.workspaceId, projectId: workBinding.projectId };
  if (projectRef.libraryId !== state.metadata.workspaceId || projectRef.projectId !== workBinding.projectId) fail("root scope needs the owning Engine project identity");
  const preparedPackContext = object(preparation.context)?.packDispatch;
  let pack: CodexRootScopeRecord["pack"];
  if (request.packBinding !== undefined) {
    const context = validatePackDispatchContext(preparedPackContext);
    if (context.pack.id !== request.packBinding.packId || context.pack.revision !== request.packBinding.packRevision || context.assignment.id !== request.packBinding.assignmentId) {
      fail("root scope Pack assignment differs from its successful Engine preparation");
    }
    const currentPack = state.work.find(row => row.id === context.pack.id && !row.tombstone);
    if (!currentPack || currentPack.kind !== "Pack" || currentPack.revision !== context.pack.revision) fail("root scope Pack differs from the current Engine workspace");
    pack = { id: context.pack.id, revision: context.pack.revision, projectId: currentPack.projectId,
      scopeDigest: authorizationScopeDigest(state, currentPack), assignmentId: context.assignment.id, batchAttemptId: context.batch.batchAttemptId };
  } else if (preparedPackContext !== undefined) {
    fail("root scope preparation has an unbound Pack context");
  }
  const payload: CodexRootScopeRecord = {
    schemaVersion: "einzbern.codex-root-scope.v1",
    rootThreadId: input.rootThreadId,
    dispatchAction: request.action,
    engineLibraryRoot,
    codexCwd: startupCwd,
    engine: {
      workspaceId: state.metadata.workspaceId,
      projectId: projectRef.projectId,
      workId: request.workId,
      workRevision: request.workRevision,
      workScopeDigest: workBinding.scopeDigest,
    },
    ...(pack === undefined ? {} : { pack }),
    authorization: structuredClone(request.authorization),
    startupEvidence: startup.evidence,
    rootSelection: startup.rootSelection,
    registeredAt: input.registeredAt ?? new Date().toISOString(),
  };
  const directory = join(input.device, "codex-root-scopes", hash(input.rootThreadId));
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const file = scopePath(directory);
  const receipt = (digest: string): CodexRootScopeRegistrationReceipt => ({
    rootThreadId: input.rootThreadId,
    appServerProjectId: startup.nativeProjectId,
    codexCwd: startupCwd,
    engineWorkspaceId: state.metadata.workspaceId,
    engineProjectId: payload.engine.projectId,
    workId: payload.engine.workId,
    workRevision: payload.engine.workRevision,
    scopeFileRef: file,
    digest,
  });
  return withFileLock(join(directory, "write.lock"), async () => {
    let prior: { readonly record: CodexRootScopeRecord; readonly digest: string } | null = null;
    try { prior = validateStoredRecord(JSON.parse(await readFile(file, "utf8")), input.rootThreadId); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    const digest = canonicalSha256(payload);
    if (prior !== null) {
      const idempotentDigest = canonicalSha256({ ...payload, registeredAt: prior.record.registeredAt });
      if (prior.digest !== idempotentDigest) fail("an App Server root thread cannot be rebound to another Engine project/work revision");
      return receipt(prior.digest);
    }
    await writeFileAtomic(file, JSON.stringify({ ...payload, digest }) + "\n");
    const readback = validateStoredRecord(JSON.parse(await readFile(file, "utf8")), input.rootThreadId);
    if (readback.digest !== digest) fail("root scope registration readback changed");
    return receipt(digest);
  }, { command: "einzbern codex root scope registration" });
}

/** The registration stays live while the authorized project/work scope remains unchanged. */
export async function readCodexRootScope(device: string, rootThreadId: string): Promise<CodexRootScopeRead> {
  const file = rootScopeFile(device, rootThreadId);
  let parsed: unknown;
  try { parsed = JSON.parse(await readFile(file, "utf8")); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { status: "unregistered" };
    return { status: "error", reason: String(error) };
  }
  let validated: { readonly record: CodexRootScopeRecord; readonly digest: string };
  try { validated = validateStoredRecord(parsed, rootThreadId); }
  catch (error) { return { status: "error", reason: String(error) }; }
  try {
    const { record, digest } = validated;
    const state = await materializeWorkspaceFromGenesis(record.engineLibraryRoot);
    const engine = record.engine;
    if (state.metadata.workspaceId !== engine.workspaceId) return { status: "stale" };
    const work = state.work.find(row => row.id === engine.workId && !row.tombstone);
    const project = state.projects.find(row => row.id === engine.projectId && !row.tombstone);
    const pack = record.pack === undefined ? undefined : state.work.find(row => row.id === record.pack!.id && !row.tombstone);
    if (!work || !project || work.projectId !== engine.projectId || authorizationScopeDigest(state, work) !== engine.workScopeDigest ||
        ["blocked", "cancelled", "done"].includes(work.status) ||
        (record.pack !== undefined && (!pack || pack.kind !== "Pack" || pack.projectId !== record.pack.projectId ||
          authorizationScopeDigest(state, pack) !== record.pack.scopeDigest))) return { status: "stale" };
    return { status: "active", record, digest };
  } catch (error) {
    return { status: "error", reason: String(error) };
  }
}
