#!/usr/bin/env node
import { RUNTIME_CAPACITY } from "../scripts/lib/runtime-capacity.mjs";
// SPDX-License-Identifier: Apache-2.0
//
// Atelier â€” Einzbern's zero-dependency local portal, a projection of the public CLI.
// The portal owns no governance state. Chain reads and writes go through the
// bundled CLI; AGENTS.md is ordinary workspace prose and is handled with fs.

import { AsyncLocalStorage } from "node:async_hooks";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { constants, fstatSync } from "node:fs";
import { open, lstat, mkdir, readdir, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { createHash, randomBytes } from "node:crypto";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { officialStorybookIndex, officialStorybookRead, summarizeStorybookIndex } from "./atelier/authority-reader.mjs";

// Hold the same device registry lock used by register/unregister/repoint until
// the CLI's library lock and all output writes finish. This is exclusion, not
// another preflight or an authentication mechanism. Relocation takes this same
// registry-before-library lock order. The lock and its path come
// through the registry-lock bridge, as the names do through names.mjs.
import { withFileLock, registryPath, cachePath } from "../scripts/lib/registry-lock.mjs";

import { canonicalJson } from "../scripts/lib/canonical-json.mjs";

import { isGateRunRecord, compareGateRuns } from "../scripts/lib/gate-run.mjs";

import { localeMenu } from "./atelier/copy.mjs";
import { LEGACY_CONTAINER_DIRECTORY } from "../scripts/lib/names.mjs";

function execFileAsync(file, args, options) {
  return new Promise((resolve, reject) => {
    execFile(file, args, options, (error, stdout, stderr) => {
      if (error) {
        error.stdout = stdout;
        error.stderr = stderr;
        reject(error);
        return;
      }
      resolve({ stdout, stderr });
    });
  });
}

const portalRoot = dirname(fileURLToPath(import.meta.url));
// TCRN-CROSS-STORY-526 (MIN-256; TCRN-CROSS-SUB-454): the actor Atelier's writes are recorded under.
// It has no default; without it Atelier refuses to start (PORTAL_ACTOR_REQUIRED, below).
const ACTOR = (process.env.TCRN_PORTAL_ACTOR ?? "").trim();
const BUNDLED_CLI = join(portalRoot, "..", "scripts", "einzbern.mjs");
const CLI = process.env.TCRN_WORKFLOW_CLI ?? BUNDLED_CLI;
const ATELIER_SURFACE = Object.freeze({ EINZBERN_SURFACE: "atelier" });
// The entry a gate released through work-gate-release carries: who, when and why (specs/gate-v1.md, Release).
const GATE_RELEASE_ENTRY = "gate-evidence:atelier-release";
const PROSE_FILES = Object.freeze(["AGENTS.md"]);

function argument(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 && index + 1 < process.argv.length ? process.argv[index + 1] : fallback;
}

function startupError(reasonCode, detail, message = reasonCode) {
  const error = new Error(message);
  error.reasonCode = reasonCode;
  error.detail = detail;
  return error;
}

function failStartup(error) {
  process.stderr.write(`${JSON.stringify({
    ok: false,
    reasonCode: error?.reasonCode ?? "PORTAL_STARTUP_FAILED",
    ...(error?.detail ?? {}),
    error: String(error?.message ?? error),
  })}\n`);
  process.exit(2);
}

// TCRN-CROSS-STORY-526 (TCRN-CROSS-SUB-454): Atelier starts only with TCRN_PORTAL_ACTOR naming who its
// writes are recorded under. Unset or empty, it refuses before it reads a library: exit code 2 and one
// JSON line on stderr. A launcher passes the variable through from the environment it runs in.
if (!ACTOR) {
  failStartup(startupError("PORTAL_ACTOR_REQUIRED", { variable: "TCRN_PORTAL_ACTOR" }, "Atelier starts with TCRN_PORTAL_ACTOR set to the actor its writes are recorded under"));
}

// Reject cwd-relative device roots before selecting any library or reading its cache.
try { deviceHomePath(); } catch (error) { failStartup(error); }

// TCRN-CROSS-STORY-482 R3, AC1: Atelier opens the libraries this device has registered, read
// through library-list (the device directory's registry.json), and switches among them. It
// starts on the library --library names (its path or id, or its registered project); without
// one, on the library library-resolve finds from the directory the portal was started in; then
// on the portal.defaultPartition machine preference when it names a registered library; and
// otherwise on the first registered library. There is no container or partition any more: a
// library outside the registry is not something Atelier opens.
const libraryArgument = argument("library", process.env.TCRN_PORTAL_LIBRARY ?? "");
const portArgument = argument("port", process.env.TCRN_PORTAL_PORT ?? "");
const TOKEN = randomBytes(24).toString("hex");
let launchKey = randomBytes(32).toString("hex");
let launchDeadline = 0;
let lastWriteAt = 0;
const ACTIVITY_RECEIPT_CAPACITY = 256;
const ACTIVITY_RECEIPT_SCHEMA = "atelier.activity-receipts.v1";

function activityReceiptPath(libraryId) {
  return join(cachePath(libraryId), "atelier-activity-receipts.json");
}

async function readActivityReceipts(libraryId) {
  const path = activityReceiptPath(libraryId);
  const entries = new Map();
  try {
    const info = await lstat(path);
    if (!info.isFile() || info.isSymbolicLink()) return entries;
    const document = JSON.parse(await readFile(path, "utf8"));
    if (document?.schemaVersion !== ACTIVITY_RECEIPT_SCHEMA || document.libraryId !== libraryId || !Array.isArray(document.records)) return entries;
    for (const entry of document.records.slice(-ACTIVITY_RECEIPT_CAPACITY)) {
      const receipt = entry?.receipt;
      const event = entry?.event;
      if (receipt?.workspaceId !== libraryId || typeof receipt.actorId !== "string" ||
          typeof receipt.event?.eventHash !== "string" || receipt.event.eventHash !== event?.eventHash) continue;
      entries.set(event.eventHash, entry);
    }
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  return entries;
}

async function rememberActivityReceipt(libraryId, receipt, event) {
  const path = activityReceiptPath(libraryId);
  await mkdir(dirname(path), { recursive: true });
  await withFileLock(`${path}.lock`, async () => {
    const entries = await readActivityReceipts(libraryId);
    entries.delete(event.eventHash);
    entries.set(event.eventHash, { receipt, event });
    const records = [...entries.values()].slice(-ACTIVITY_RECEIPT_CAPACITY);
    const temporary = join(dirname(path), `.tmp-atelier-activity-receipts-${process.pid}-${randomBytes(8).toString("hex")}`);
    try {
      await writeFile(temporary, JSON.stringify({ schemaVersion: ACTIVITY_RECEIPT_SCHEMA, libraryId, records }), { encoding: "utf8", mode: 0o600, flag: "wx" });
      await rename(temporary, path);
    } catch (error) {
      await rm(temporary, { force: true }).catch(() => undefined);
      throw error;
    }
  });
}

async function cli(args, environment = {}) {
  const { stdout } = await execFileAsync(process.execPath, [CLI, ...args], {
    cwd: portalRoot,
    encoding: "utf8",
    maxBuffer: RUNTIME_CAPACITY.bufferBytes,
    env: { ...process.env, ...environment, NODE_NO_WARNINGS: "1" },
  });
  return JSON.parse(stdout);
}

// STORY-281: machine preferences are read through the engine, never by parsing the
// file here â€” the engine owns validation, and a second reader would be a second set of
// rules. An unreadable layer degrades to "no preference" rather than refusing to open
// the portal: these are conveniences, and none of them is worth a startup failure.
async function machineSettings() {
  try { return await cli(["machine-settings-catalog"]); } catch { return null; }
}
async function machineValue(key) {
  const catalogue = await machineSettings();
  return catalogue?.settings?.find((entry) => entry.key === key)?.currentValue ?? null;
}

async function cliResult(args, environment = {}) {
  try { return { ok: true, body: await cli(args, environment) }; } catch (error) {
    const stdout = String(error?.stdout ?? "").trim();
    const stderr = String(error?.stderr ?? "").trim();
    // A wrapper may preserve the CLI's structured stdout while adding its own diagnostics to
    // stderr. Prefer the machine-readable command result; stderr alone is not that result.
    for (const output of [stdout, stderr]) {
      try { return { ok: false, body: JSON.parse(output) }; } catch { /* try the other stream */ }
    }
    return { ok: false, body: { ok: false, reasonCode: "PORTAL_CLI_UNAVAILABLE", error: stderr || stdout || String(error?.message ?? error) } };
  }
}

const publicLibrary = ({ projectPath, libraryId, libraryPath, projectId, configurationProjectId, name, chain }) => ({ projectPath, libraryId, libraryPath, projectId: projectId ?? null, configurationProjectId: configurationProjectId ?? null, name: name ?? null, chain: chain ?? null });

// The registry's own order (by project path). A registry entry is keyed by its project: two
// projects may share one library, and the Rules page belongs to the project.
async function readLibraryCatalog() {
  // One new process per refresh; custom wrappers retain their per-command contract.
  if (CLI === BUNDLED_CLI) {
    const { stdout } = await execFileAsync(process.execPath, [join(portalRoot, "..", "scripts", "library-catalog-worker.mjs")], {
      cwd: portalRoot, encoding: "utf8", maxBuffer: RUNTIME_CAPACITY.bufferBytes,
      env: { ...process.env, NODE_NO_WARNINGS: "1" },
    });
    const result = JSON.parse(stdout);
    if (!result.ok) throw startupError(result.reasonCode, result.detail ?? {}, result.error);
    return result.entries;
  }
  const result = await cliResult(["library-list"]);
  if (!result.ok || !Array.isArray(result.body?.entries)) {
    throw startupError(result.body?.reasonCode ?? "PORTAL_LIBRARY_LIST_FAILED", {}, result.body?.error ?? "library-list failed");
  }
  const entries = result.body.entries
    .filter((entry) => typeof entry?.projectPath === "string" && typeof entry?.libraryPath === "string" && typeof entry?.libraryId === "string")
    .map(publicLibrary);
  return Promise.all(entries.map(async entry => {
    const [projects, identity] = await Promise.all([cliResult(["project-list", "--workspace", entry.libraryPath]), cliResult(["chain-identity", "--workspace", entry.libraryPath])]);
    if (projects.ok && projects.body.workspaceId !== entry.libraryId) throw startupError("PORTAL_LIBRARY_IDENTITY_MISMATCH", { expected: entry.libraryId, actual: projects.body.workspaceId }, "registered location holds a different library");
    const project = projects.body?.records?.find(project => project.id === entry.projectId);
    // Work targets use the project's effective role. The library switcher still needs the library identity.
    return { ...entry, name: project?.name ?? null, chain: identity.ok ? identity.body.identity : null,
      targetRole: project?.role ?? null };
  }));
}

// TCRN-CROSS-STORY-541 GWT3 (MIN-258 D3; TCRN-CROSS-SUB-513): whether each registered entry's project and
// library paths still exist, so the Library tab can show an entry whose library is gone.
const pathExists = (path) => stat(path).then(() => true, () => false);
const registryPaths = (libraries) => Promise.all(libraries.map(async ({ projectPath, libraryPath }) => ({ projectPath, projectPathExists: await pathExists(projectPath), libraryPathExists: await pathExists(libraryPath) })));
function syncRequestContextToSelection() {
  const context = requestContext.getStore();
  if (context === undefined) return;
  context.epoch = selectionEpoch;
  context.library = selectedLibrary === null ? null : { ...selectedLibrary, configurationProjectId: selectedConfigurationProjectId };
}

const managedOutputCatalog = (library = currentLibrary()) => cliResult(["machine-settings-catalog", "--project", library.projectPath]);

async function managedOutputPathStatus(projectPath) {
  const directory = projectPath === null ? null : await stat(projectPath).catch(() => null);
  const file = directory?.isDirectory() ? await stat(join(projectPath, PROSE_FILES[0])).catch(() => null) : null;
  return { directoryExists: directory?.isDirectory() ?? false, fileExists: file?.isFile() ?? false };
}

async function managedOutputProjection(library = currentLibrary()) {
  const result = await managedOutputCatalog(library);
  const selection = result.body?.rootSelection;
  if (!result.ok) return result.body;
  if (selection?.libraryId !== library.libraryId) return { ok: false, reasonCode: "PORTAL_CONFIGURATION_TARGET_CHANGED" };
  return { ok: true, reasonCode: "PORTAL_MANAGED_OUTPUT_READY", ...selection,
    ...await managedOutputPathStatus(selection.projectPath) };
}

let libraryCatalog;
let libraryCatalogReadSequence = 0;
let libraryCatalogConfirmedSequence = 0;
const libraryCatalogRefreshes = new Map();
let libraryCatalogStatus = { ok: true, reasonCode: "PORTAL_LIBRARY_CATALOG_CURRENT" };
try { libraryCatalog = await readLibraryCatalog(); } catch (error) { failStartup(error); }
if (libraryCatalog.length === 0) {
  failStartup(startupError("PORTAL_LIBRARY_REGISTRY_EMPTY", { remedy: "library-register" }, "this device has no registered library; register one with library-register"));
}

function sameCatalogRegistrations(left, right) {
  const identity = (entry) => JSON.stringify([
    entry.projectPath,
    entry.libraryPath,
    entry.libraryId,
    entry.projectId ?? null,
  ]);
  const ordered = (entries) => entries.map(identity).sort();
  return JSON.stringify(ordered(left)) === JSON.stringify(ordered(right));
}

function catalogSnapshot(current, status = libraryCatalogStatus) {
  return {
    entries: libraryCatalog.map((entry) => ({ ...entry })),
    selected: selectedLibrary === null ? null : { ...selectedLibrary, configurationProjectId: selectedConfigurationProjectId },
    epoch: selectionEpoch,
    status: { ...status },
    current,
  };
}

// The switcher is the portal's whole answer to "which libraries exist", so it asks the registry on
// every read rather than remembering the one it saw at boot. A successful empty answer is a real
// registry state; only a failed read keeps the last confirmed snapshot.
async function waitForLaterLibraryCatalogReads(readSequence) {
  // A stale answer is not superseded merely because a newer worker has started. Wait for the
  // overlapping reads to settle so an unchanged, successful confirmation can validate this result.
  // Reads only wait for greater sequence numbers, so this cannot form a wait cycle.
  while (true) {
    const later = [...libraryCatalogRefreshes.entries()]
      .filter(([sequence]) => sequence > readSequence)
      .map(([, refresh]) => refresh);
    if (later.length === 0) return;
    await Promise.allSettled(later);
  }
}

function refreshLibraryCatalog() {
  const readSequence = ++libraryCatalogReadSequence;
  const refresh = Promise.resolve().then(async () => {
    try {
      const next = await readLibraryCatalog();
      // A read that began before a newer registry read cannot replace its confirmed snapshot when it
      // finishes later. It can use that snapshot only after every overlapping later read confirms
      // that the registrations are still identical.
      if (readSequence !== libraryCatalogReadSequence) {
        await waitForLaterLibraryCatalogReads(readSequence);
        syncRequestContextToSelection();
        const latestConfirmed = libraryCatalogConfirmedSequence === libraryCatalogReadSequence && libraryCatalogStatus.ok;
        const unchanged = latestConfirmed && sameCatalogRegistrations(next, libraryCatalog);
        return catalogSnapshot(unchanged, unchanged ? libraryCatalogStatus : { ok: false, reasonCode: "PORTAL_LIBRARY_CATALOG_SUPERSEDED" });
      }
      libraryCatalog = next;
      libraryCatalogStatus = { ok: true, reasonCode: "PORTAL_LIBRARY_CATALOG_CURRENT" };
      libraryCatalogConfirmedSequence = readSequence;
      if (selectedLibrary !== null) {
        const selected = next.find((entry) => entry.libraryId === selectedLibrary.libraryId && entry.projectPath === selectedLibrary.projectPath &&
          (entry.projectId ?? null) === (selectedLibrary.projectId ?? null));
        if (selected !== undefined) {
          selectedLibrary = selected;
        } else {
          selectedLibrary = next[0] ?? null;
          selectedConfigurationProjectId = selectedLibrary?.projectId ?? null;
          selectionEpoch += 1;
        }
      }
      // A successful empty registry is current too. Even if this request captured an old
      // selection, its boot/read context must follow the confirmed null selection.
      syncRequestContextToSelection();
      return catalogSnapshot(true);
    } catch (error) {
      if (readSequence !== libraryCatalogReadSequence) {
        await waitForLaterLibraryCatalogReads(readSequence);
        syncRequestContextToSelection();
        const latestConfirmed = libraryCatalogConfirmedSequence === libraryCatalogReadSequence && libraryCatalogStatus.ok;
        return catalogSnapshot(latestConfirmed, latestConfirmed ? libraryCatalogStatus : { ok: false, reasonCode: "PORTAL_LIBRARY_CATALOG_SUPERSEDED" });
      }
      libraryCatalogStatus = {
        ok: false,
        reasonCode: typeof error?.reasonCode === "string" ? error.reasonCode : "PORTAL_LIBRARY_LIST_FAILED",
      };
      // A failed read keeps the last confirmed catalog and selection. The status accompanies it so
      // Atelier can distinguish this snapshot from a successful current read.
      syncRequestContextToSelection();
      return catalogSnapshot(true, libraryCatalogStatus);
    } finally {
      libraryCatalogRefreshes.delete(readSequence);
    }
  });
  libraryCatalogRefreshes.set(readSequence, refresh);
  return refresh;
}

// A library's id, its path, or its registered project's path. Paths are compared as the registry
// stores them, real; an id shared by two projects names the first of them.
async function matchLibrary(catalog, value) {
  const text = String(value ?? "");
  if (text === "") return null;
  const byId = catalog.find((entry) => entry.libraryId === text);
  if (byId) return byId;
  let path = resolve(text);
  try { path = await realpath(path); } catch { /* an absent path matches nothing below */ }
  return catalog.find((entry) => entry.libraryPath === path) ?? catalog.find((entry) => entry.projectPath === path) ?? null;
}

// STORY-355 carried over: AGENTS.md is the project's prose and never a file inside a library or
// an old chain container, which only the engine writes. A registry entry whose project sits
// inside its own library (or inside an old container) is refused rather than edited.
function proseRootFor(library) {
  const root = resolve(library.projectPath);
  const inside = relative(resolve(library.libraryPath), root);
  if (inside === "" || (!inside.startsWith("..") && !isAbsolute(inside)) || root.split(sep).includes(LEGACY_CONTAINER_DIRECTORY)) {
    throw startupError("PORTAL_PROSE_ROOT_UNSAFE", { proseRoot: root, library: library.libraryPath }, "the project's AGENTS.md must not resolve inside a library or an old chain container");
  }
  return root;
}

async function initialLibrary() {
  if (libraryArgument) {
    const named = await matchLibrary(libraryCatalog, libraryArgument);
    if (!named) {
      throw startupError("PORTAL_LIBRARY_UNKNOWN", {
        requestedLibrary: libraryArgument,
        libraries: libraryCatalog.map(({ libraryPath }) => libraryPath),
      }, "--library names no library this device has registered");
    }
    return { library: named, selectedBy: "argument" };
  }
  const resolved = await cliResult(["library-resolve", "--cwd", process.cwd()]);
  const found = resolved.ok ? libraryCatalog.find((entry) => entry.projectPath === resolved.body?.projectPath) : undefined;
  if (found) return { library: found, selectedBy: "working-directory" };
  const preferred = await matchLibrary(libraryCatalog, await machineValue("portal.defaultPartition"));
  if (preferred) return { library: preferred, selectedBy: "machine-default" };
  return { library: libraryCatalog[0], selectedBy: "first-registered" };
}

let selectedLibrary;
let selectedBy;
try {
  ({ library: selectedLibrary, selectedBy } = await initialLibrary());
  // Fail at boot rather than on the first Rules read.
  if (selectedLibrary.chain?.role !== "coordination") proseRootFor(selectedLibrary);
} catch (error) { failStartup(error); }

let selectedConfigurationProjectId = selectedLibrary.projectId ?? null;
let selectionEpoch = 0;
let targetSelectionRequestSequence = 0;
let activeTargetWrites = 0;
const requestContext = new AsyncLocalStorage();
const currentLibrary = () => {
  const context = requestContext.getStore();
  if (context !== undefined) return context.library;
  return selectedLibrary === null ? null : { ...selectedLibrary, configurationProjectId: selectedConfigurationProjectId };
};
const scopeArguments = (library = currentLibrary()) => library.configurationProjectId == null ? [] : ["--project-id", library.configurationProjectId];

async function mineActivityProjection(library, receipts, { offset, query, id }) {
  const normalizedQuery = query.normalize("NFKC").toLocaleLowerCase().trim();
  const unique = new Set();
  const candidates = [];
  let first = null;
  let pageOffset = 0;
  let limit = 24;
  for (;;) {
    const page = await cliResult(["event-list", "--workspace", library.libraryPath, "--limit", String(limit),
      "--offset", String(pageOffset), "--newest-first", "true", "--search", ACTOR]);
    if (!page.ok && page.body?.reasonCode === "CLI_EVENT_PAGE_OVERSIZED" && limit > 1) {
      limit = Math.max(1, Math.floor(limit / 2));
      continue;
    }
    if (!page.ok) return page;
    const body = page.body;
    if (!Array.isArray(body?.records) || !Number.isSafeInteger(body.total) || typeof body.workspaceId !== "string" ||
      !Number.isSafeInteger(body.version) || (body.headEventHash !== null && typeof body.headEventHash !== "string")) {
      return { ok: false, body: { ok: false, reasonCode: "PORTAL_ACTIVITY_READ_FAILED" } };
    }
    if (first === null) first = body;
    else if (body.workspaceId !== first.workspaceId || body.version !== first.version || body.headEventHash !== first.headEventHash || body.total !== first.total) {
      return { ok: false, body: { ok: false, reasonCode: "PORTAL_ACTIVITY_READ_UNSTABLE" } };
    }
    for (const event of body.records) {
      if (!event || typeof event.eventHash !== "string" || unique.has(event.eventHash)) {
        return { ok: false, body: { ok: false, reasonCode: "PORTAL_ACTIVITY_READ_UNSTABLE" } };
      }
      unique.add(event.eventHash);
      const receipt = receipts.get(event.eventHash)?.receipt ?? null;
      const actor = event.payload?.actor ?? event.payload?.actorId ?? receipt?.actorId;
      if (actor !== ACTOR) continue;
      const record = receipt === null ? event : { ...event, atelierReceipt: receipt };
      if (!normalizedQuery || JSON.stringify(record).normalize("NFKC").toLocaleLowerCase().includes(normalizedQuery)) candidates.push(record);
    }
    pageOffset += body.records.length;
    if (body.records.length === 0 || pageOffset >= first.total) break;
  }
  // Some engine events carry Atelier's actor only in the persisted receipt.
  for (const { event, receipt } of receipts.values()) {
    const actor = event.payload?.actor ?? event.payload?.actorId ?? receipt.actorId;
    if (unique.has(event.eventHash) || actor !== ACTOR) continue;
    const record = { ...event, atelierReceipt: receipt };
    if (!normalizedQuery || JSON.stringify(record).normalize("NFKC").toLocaleLowerCase().includes(normalizedQuery)) candidates.push(record);
  }
  candidates.sort((left, right) => Date.parse(right.occurredAt) - Date.parse(left.occurredAt) || (right.sequence ?? 0) - (left.sequence ?? 0));
  const snapshot = first ?? { workspaceId: library.libraryId, version: 0, headEventHash: null };
  if (id !== null) {
    const record = candidates.find((event) => event.id === id || event.eventHash === id) ?? null;
    return { ok: true, body: { ok: true, reasonCode: "PORTAL_ACTIVITY_READY", ...snapshot, kind: "event", record, records: record ? [record] : [], total: record ? 1 : 0, truncated: false } };
  }
  const records = candidates.slice(offset, offset + 24);
  return { ok: true, body: { ok: true, reasonCode: "PORTAL_ACTIVITY_READY", ...snapshot, kind: "event", total: candidates.length,
    truncated: offset + records.length < candidates.length, records } };
}

async function allMinutesPages(library, { status, query }) {
  const base = ["minutes-list", "--workspace", library.libraryPath, "--limit", "24", ...scopeArguments(library),
    ...(status === null ? [] : ["--status", status]), ...(query === null ? [] : ["--query", query])];
  let first = null;
  const records = [];
  let offset = 0;
  for (;;) {
    const page = await cliResult([...base, "--offset", String(offset)]);
    if (!page.ok) return page;
    const body = page.body;
    if (!Array.isArray(body?.records) || !Number.isSafeInteger(body.total) || body.workspaceId !== library.libraryId ||
        !Number.isSafeInteger(body.version) || (body.headEventHash !== null && typeof body.headEventHash !== "string")) {
      return { ok: false, body: { ok: false, reasonCode: "PORTAL_MINUTES_READ_FAILED" } };
    }
    if (first === null) first = body;
    else if (body.workspaceId !== first.workspaceId || body.version !== first.version || body.headEventHash !== first.headEventHash || body.total !== first.total) {
      return { ok: false, body: { ok: false, reasonCode: "PORTAL_MINUTES_READ_UNSTABLE" } };
    }
    records.push(...body.records);
    offset += body.records.length;
    if (body.records.length === 0 && offset < first.total) return { ok: false, body: { ok: false, reasonCode: "PORTAL_MINUTES_READ_UNSTABLE" } };
    if (offset >= first.total) break;
  }
  if (first === null) return { ok: false, body: { ok: false, reasonCode: "PORTAL_MINUTES_READ_FAILED" } };
  if (records.length !== first.total) return { ok: false, body: { ok: false, reasonCode: "PORTAL_MINUTES_READ_UNSTABLE" } };
  return { ok: true, body: { ...first, records, total: records.length, truncated: false } };
}

function minuteContainsQuery(record, query, metadataOnly) {
  const normalizedQuery = query.normalize("NFKC").toLocaleLowerCase();
  const searchable = [record.title, metadataOnly ? null : record.summary, record.externalKey,
    ...(record.decisions ?? []).flatMap((decision) => [metadataOnly ? null : decision.text, decision.title, ...(decision.tags ?? [])])]
    .filter((value) => typeof value === "string").join("\n").normalize("NFKC").toLocaleLowerCase();
  return searchable.includes(normalizedQuery);
}

async function minutesSearchProjection(library, { query, status, offset }) {
  const search = await allMinutesPages(library, { status, query });
  if (!search.ok) return search;
  // The catalog doesn't report its event head. Read the engine's retrieval mode
  // between the two versioned projections so they all use the same library state.
  const settings = await cliResult(["settings-catalog", "--workspace", library.libraryPath]);
  if (!settings.ok) return settings;
  const bodyWeight = settings.body?.recallScoring?.body;
  if (settings.body?.workspaceId !== library.libraryId || (bodyWeight !== null && !Number.isFinite(bodyWeight))) {
    return { ok: false, body: { ok: false, reasonCode: "PORTAL_MINUTES_READ_FAILED" } };
  }
  const inventory = await allMinutesPages(library, { status, query: null });
  if (!inventory.ok) return inventory;
  if (search.body.workspaceId !== inventory.body.workspaceId || search.body.version !== inventory.body.version ||
      search.body.headEventHash !== inventory.body.headEventHash) {
    return { ok: false, body: { ok: false, reasonCode: "PORTAL_MINUTES_READ_UNSTABLE" } };
  }
  const matches = new Map(search.body.records.map((record) => [record.id, record]));
  for (const record of inventory.body.records) {
    if (minuteContainsQuery(record, query, bodyWeight === null) && !matches.has(record.id)) matches.set(record.id, record);
  }
  const records = [...matches.values()].slice(offset, offset + 24);
  return { ok: true, body: { ...search.body, records, total: matches.size, truncated: offset + records.length < matches.size } };
}

// TCRN-CROSS-INIT-053 R46 (I06; approved contract items 2, 10): a target's repository is a
// registration, keyed by its registered project path, so one chain with two repositories is two
// registrations. The registration's own project is that registration; another project of the same
// library is that project's one registration. Several registrations of it are ambiguous: none is
// taken, and their project paths are named.
function registrationBinding(library, catalog = libraryCatalog) {
  const own = (library.configurationProjectId ?? null) === (library.projectId ?? null);
  const candidates = catalog.filter((entry) => entry.libraryId === library.libraryId && (entry.projectId ?? null) === (library.configurationProjectId ?? null) &&
    (!own || entry.projectPath === library.projectPath));
  if (candidates.length === 1) return { status: "bound", entry: candidates[0], candidates: [] };
  return { status: candidates.length === 0 ? "unconfigured" : "ambiguous", entry: null, candidates: candidates.map((entry) => entry.projectPath) };
}
// The prose and managed output of a target: none for a target without a project. /api/library,
// /api/configuration-scope and /api/agents-md all name the root this gives.
// TCRN-CROSS-STORY-540 GWT5 (MIN-258 D3(c), which replaces MIN-245 D6; TCRN-CROSS-SUB-508): a coordination
// chain's are its registration's, as its runtime rules are (projectWrite): the project root this device
// registered for it, the container it coordinates. A registration whose root is the library, or lies within
// it or an old chain container, has none: the engine then records a rule change alone and refuses a render
// (MANAGED_SECTION_OUTPUT_UNREGISTERED), and the Rules page says so.
const UNCONFIGURED_BINDING = Object.freeze({ status: "unconfigured", entry: null, candidates: [] });
function proseBinding(library = currentLibrary(), catalog = libraryCatalog) {
  if (library === null) return UNCONFIGURED_BINDING;
  if (library.chain?.role !== "coordination") return library.configurationProjectId == null ? UNCONFIGURED_BINDING : registrationBinding(library, catalog);
  const binding = registrationBinding(library, catalog);
  if (binding.entry === null) return binding;
  try { proseRootFor(binding.entry); } catch { return UNCONFIGURED_BINDING; }
  return binding;
}
const boundProseLibrary = (library = currentLibrary(), catalog = libraryCatalog) => proseBinding(library, catalog).entry;
const currentProseRoot = (library = currentLibrary(), catalog = libraryCatalog) => { const bound = boundProseLibrary(library, catalog); return bound === null ? null : proseRootFor(bound); };
const AMBIGUOUS_BINDING = "PORTAL_PROJECT_BINDING_AMBIGUOUS";
const bindingRefusal = (binding, library) => binding.status === "ambiguous"
  ? { ok: false, reasonCode: AMBIGUOUS_BINDING, outputBindingStatus: "ambiguous", candidates: binding.candidates, projectId: library.configurationProjectId ?? null }
  : { ok: false, reasonCode: "PORTAL_PROJECT_BINDING_UNCONFIGURED", projectId: library.configurationProjectId ?? null };
// A library's name is its project's canonical name from project-list, or null when the
// registration names no project or the project is gone; the page names a null in the reader's
// language, the coordination chain's included (TCRN-CROSS-INIT-053 R46 I01).
const libraryName = (library) => library?.name ?? null;

const settingsCatalog = (library = currentLibrary()) => cli(["settings-catalog", "--workspace", library.libraryPath, ...scopeArguments(library)]);
const vocabulary = () => cli(["vocabulary"]);
const commands = () => cli(["commands"]);
const ruleListing = (library = currentLibrary()) => cliResult(["rule-list", "--workspace", library.libraryPath]);

let overrideCommandCatalog;
async function proposalEngineCompatibility(needsPreview = false) {
  if (CLI === BUNDLED_CLI) return { ok: true };
  // The same 5.9.0 version string was used before proposal reasons and rule
  // previews shipped. Check the configured CLI contract before trusting its views.
  const result = await (overrideCommandCatalog ??= cliResult(["commands"]));
  if (!result.ok) {
    overrideCommandCatalog = undefined;
    return result;
  }
  const required = needsPreview ? [["rule-resolve", "preview"]]
    : [["gates-config-propose", "reason"], ["proposal-reject", "reason"]];
  const catalog = Array.isArray(result.body?.commands) ? result.body.commands : [];
  const missing = required.filter(([command, flag]) => {
    const flags = catalog.find((entry) => entry?.name === command)?.flags;
    return !Array.isArray(flags) || !flags.some((entry) => entry?.name === flag);
  });
  if (!missing.length) return { ok: true };
  return { ok: false, body: { ok: false, reasonCode: "PORTAL_PROPOSAL_ENGINE_UNSUPPORTED",
    missing: missing.map(([command, flag]) => ({ command, flag })),
    remedy: "Use the CLI packaged with this version of Atelier." } };
}

function readInstant() {
  return new Date().toISOString();
}

// TCRN-CROSS-SUB-403 (TCRN-CROSS-STORY-482 Goal, R3): Atelier opens any library in the registry,
// the large ones too. One work-list read of a library of some fifteen hundred records runs past
// the CLI's one-MiB page budget and is refused (CLI_WORK_LIST_OVERSIZED), so the work view reads
// in pages of at most WORK_PAGE_LIMIT records by --offset. Every page must answer for the library
// the first page answered for: the same workspace, version, head and total. A page that does not
// means the library moved during the read, and the read starts over rather than join two versions
// of it; after WORK_READ_ATTEMPTS reads that never held still, the view is refused. A page the
// budget refuses is asked for again at half the size, and a page of one record that the budget
// still refuses is the refusal. The /api/work result is the one it always was.
//
// TCRN-CROSS-SUB-416 (TCRN-CROSS-STORY-510): read one page after another, that library took a
// minute. The first page is still read alone: it names the version, head and total every other
// page must answer for, and the page size the budget allows. The pages after it are planned from
// that size in stretches of one page each and read WORK_PAGE_CONCURRENCY stretches at a time;
// every page is checked against the first as before, and the records are put back together in
// offset order. A page the budget refuses is halved within its own stretch, and no page reaches
// past its stretch into the next one.
// Processing windows and retry budgets, not dataset admission limits. A caller can
// choose different budgets without a source edit; the complete view still has to
// carry one identity and the exact reported total.
function workReadBudget(name, fallback) {
  const declared = process.env[name];
  const value = declared === undefined ? fallback : Number(declared);
  if (!Number.isSafeInteger(value) || value < 1 || (declared !== undefined && !/^[1-9][0-9]*$/u.test(declared))) {
    throw startupError("PORTAL_WORK_READ_BUDGET_INVALID", { name }, `${name} must be a positive safe integer`);
  }
  return value;
}
const WORK_PAGE_LIMIT = workReadBudget("TCRN_PORTAL_WORK_PAGE_RECORDS", 100);
const WORK_PAGE_CONCURRENCY = workReadBudget("TCRN_PORTAL_WORK_PAGE_CONCURRENCY", 4);
const WORK_READ_ATTEMPTS = workReadBudget("TCRN_PORTAL_WORK_READ_ATTEMPTS", 3);
const WORK_PAGE_OVERSIZED = "CLI_WORK_LIST_OVERSIZED";
const TRY_COMPLETE_WORK_READ = CLI === BUNDLED_CLI && process.env.TCRN_PORTAL_WORK_PAGE_RECORDS === undefined;

function workPageIdentity(page) {
  return {
    workspaceId: page?.workspaceId ?? null,
    version: page?.version ?? null,
    headEventHash: page?.headEventHash ?? null,
    total: Number.isSafeInteger(page?.total) && page.total >= 0 ? page.total : null,
  };
}

const sameWorkPage = (left, right) => left.workspaceId === right.workspaceId && left.version === right.version &&
  left.headEventHash === right.headEventHash && left.total === right.total;

// One work-list page at `offset` of at most `limit` records. It answers read (the size that was
// read, the page's identity and its records) or failed (a refusal of the CLI's, passed on as it
// came). A page the budget refuses is asked for again at half the size, and a page of one record
// that the budget still refuses is the refusal.
async function readWorkPage(libraryPath, offset, limit) {
  let size = limit;
  for (;;) {
    const read = await cliResult([
      "work-list", "--workspace", libraryPath,
      ...(size === null ? [] : ["--limit", String(size)]),
      "--offset", String(offset),
    ]);
    if (read.ok) {
      const identity = workPageIdentity(read.body);
      if (identity.total === null) return { state: "failed", source: { ok: false, reasonCode: "PORTAL_WORK_PAGE_MALFORMED", offset } };
      return { state: "read", size: size ?? WORK_PAGE_LIMIT, identity, records: Array.isArray(read.body.records) ? read.body.records : [] };
    }
    if (read.body?.reasonCode !== WORK_PAGE_OVERSIZED || size === null || size <= 1) return { state: "failed", source: read.body };
    size = Math.max(1, Math.floor(size / 2));
  }
}

// The records of one stretch past the first page, [offset, end), page by page, every page checked
// against the first. A page the budget refused stays halved for the rest of its stretch, and a page
// never reaches past the stretch's end, save on the last stretch: its end is the total, and it asks
// for whole pages as the serial read did.
async function readWorkStretch(libraryPath, first, { offset, end, limit, last }) {
  const records = [];
  let size = limit;
  while (offset + records.length < end) {
    const at = offset + records.length;
    const page = await readWorkPage(libraryPath, at, last ? size : Math.min(size, end - at));
    if (page.state !== "read") return page;
    if (!sameWorkPage(first, page.identity)) return { state: "unsettled", cause: "moved" };
    if (page.records.length === 0) return { state: "unsettled", cause: "short-page" };
    size = page.size;
    records.push(...page.records);
  }
  return { state: "read", records };
}

// The stretches in offset order, at most WORK_PAGE_CONCURRENCY of them out at once. Once one answers
// anything but read, no later stretch is started; every stretch before that one was started, and
// all that were started are let finish, so each of them has its answer. The answers come back in
// stretch order.
async function readWorkStretches(libraryPath, first, stretches) {
  const outcomes = [];
  let next = 0;
  let stopped = false;
  const reader = async () => {
    while (!stopped && next < stretches.length) {
      const index = next;
      next += 1;
      outcomes[index] = await readWorkStretch(libraryPath, first, stretches[index]);
      if (outcomes[index].state !== "read") stopped = true;
    }
  };
  await Promise.all(Array.from({ length: Math.min(WORK_PAGE_CONCURRENCY, stretches.length) }, reader));
  return outcomes;
}

// One pass over the library: the first page, then the stretches after it. It answers read (every
// record of one version, in offset order), failed (a refusal of the CLI's, passed on as it came)
// or unsettled (the pages did not add up to one version of the library: it moved, or a page
// repeated or skipped a record). The answers are taken in offset order: the first stretch that did
// not read is the one reported, and a record seen twice is found as the records are put together.
async function readWorkPages(libraryPath, initialPage) {
  const head = initialPage ?? await readWorkPage(libraryPath, 0, WORK_PAGE_LIMIT);
  if (head.state !== "read") return head;
  const first = head.identity;
  if (head.records.length === 0 && first.total > 0) return { state: "unsettled", cause: "short-page" };
  const stretches = [];
  for (let offset = head.records.length; offset < first.total; offset += head.size) {
    const end = Math.min(offset + head.size, first.total);
    stretches.push({ offset, end, limit: head.size, last: end === first.total });
  }
  const outcomes = [{ state: "read", records: head.records }, ...await readWorkStretches(libraryPath, first, stretches)];
  const records = [];
  const seen = new Set();
  for (const outcome of outcomes) {
    if (outcome.state !== "read") return outcome;
    for (const record of outcome.records) {
      const id = record?.id;
      if (typeof id !== "string" || seen.has(id)) return { state: "unsettled", cause: "repeated-record" };
      seen.add(id);
      records.push(record);
    }
  }
  if (records.length !== first.total) return { state: "unsettled", cause: "short-page" };
  return { state: "read", identity: first, records };
}

async function workProjection() {
  const selected = currentLibrary();
  let outcome = { state: "unsettled", cause: "moved" };
  // Each CLI invocation materializes the library. The bundled CLI can answer from one
  // materialization when the whole inventory fits its output budget.
  let initialPage = TRY_COMPLETE_WORK_READ ? await readWorkPage(selected.libraryPath, 0, null) : undefined;
  if (initialPage?.state === "failed" && initialPage.source?.reasonCode === WORK_PAGE_OVERSIZED) initialPage = undefined;
  for (let attempt = 1; attempt <= WORK_READ_ATTEMPTS && outcome.state === "unsettled"; attempt += 1) {
    outcome = await readWorkPages(selected.libraryPath, initialPage);
    initialPage = undefined;
  }
  if (outcome.state === "failed") return { ok: false, reasonCode: "PORTAL_WORK_READ_FAILED", source: outcome.source, records: [], total: 0 };
  if (outcome.state === "unsettled") {
    return {
      ok: false,
      reasonCode: "PORTAL_WORK_READ_FAILED",
      source: { ok: false, reasonCode: "PORTAL_WORK_READ_UNSTABLE", attempts: WORK_READ_ATTEMPTS, cause: outcome.cause, error: "no attempt read work-list pages that add up to one version of the library; nothing mixed is shown" },
      records: [],
      total: 0,
    };
  }
  const { identity, records } = outcome;
  // TCRN-CROSS-STORY-528 (MIN-256; TCRN-CROSS-SUB-459): each record carries its own work lease as
  // work-list reads it ({holder, claimedAt, expiresAt, active}, active by the reader's clock), null
  // when it holds none.
  return { ok: true, reasonCode: "PORTAL_WORK_READY", workspaceId: identity.workspaceId, version: identity.version, headEventHash: identity.headEventHash, total: identity.total, records: records.map((record) => ({ ...record, lease: record.lease ?? null })) };
}

// TCRN-CROSS-SUB-425 (MIN-239 D6): the knowledge list answers valid cards unless the viewer picks
// another status; removed cards come back as each is kept, with no body to read.
const KNOWLEDGE_STATUSES = Object.freeze(["valid", "removed", "all"]);

async function knowledgeProjection(status = "valid", nativeInventory = false) {
  const selected = currentLibrary();
  const at = readInstant();
  // TCRN-CROSS-MIN-225 (TCRN-CROSS-SUB-259): the knowledge view never read the retire-proposals
  // answer fetched beside the list, so that call, a full telemetry read on every load, is gone.
  const records = [];
  let listing;
  let total;
  let snapshot;
  let pageLimit = nativeInventory ? RUNTIME_CAPACITY.safeInteger : 100;
  const args = ["knowledge-list", "--workspace", selected.libraryPath, "--at", at, "--selection", "all", "--status", status, "--allow-trailing", "true"];
  const seen = new Set();
  const digest = createHash("sha256").update("[", "utf8");
  // Page until the declared inventory is complete; never present a prefix as the inventory.
  do {
    listing = await cliResult([...args, "--limit", String(pageLimit), "--offset", String(records.length),
      ...(nativeInventory && snapshot !== undefined ? ["--snapshot", snapshot] : [])]);
    if (!listing.ok && listing.body?.reasonCode === "INPUT_OVERSIZED" && pageLimit > 1) {
      pageLimit = pageLimit === RUNTIME_CAPACITY.safeInteger ? 100 : Math.floor(pageLimit / 2);
      continue;
    }
    if (!listing.ok) break;
    if (listing.body?.knowledgeStore === "absent") {
      if (records.length > 0) listing = { ok: false, body: { ok: false, reasonCode: "PORTAL_KNOWLEDGE_PAGINATION_CHANGED" } };
      break;
    }
    const page = listing.body?.records;
    const count = listing.body?.total;
    if (!Array.isArray(page) || !Number.isSafeInteger(count) || count < 0 ||
        (total !== undefined && total !== count) || records.length + page.length > count ||
        (snapshot !== undefined && listing.body?.snapshot !== snapshot) ||
        (page.length === 0 && records.length < count) ||
        page.some((record) => typeof record?.id !== "string")) {
      listing = { ok: false, body: { ok: false, reasonCode: "PORTAL_KNOWLEDGE_PAGINATION_CHANGED" } };
      break;
    }
    // selection=all keeps every differing version of an id. The engine coalesces identical
    // stored metadata, not ids, revisions or body digests; compare the complete projected record.
    // The shared serializer orders nested keys canonically and returns an entry without an LF.
    const entries = page.map((record) => canonicalJson(record));
    if (entries.some((entry) => seen.has(entry) || !seen.add(entry))) {
      listing = { ok: false, body: { ok: false, reasonCode: "PORTAL_KNOWLEDGE_PAGINATION_CHANGED" } };
      break;
    }
    total = count;
    if (typeof listing.body?.snapshot === "string") snapshot = listing.body.snapshot;
    for (const [index, entry] of entries.entries()) {
      if (records.length + index > 0) digest.update(",", "utf8");
      digest.update(entry, "utf8");
    }
    records.push(...page);
  } while (total === undefined || records.length < total);
  if (listing.ok) listing = { ...listing, body: { ...listing.body, records, total: total ?? 0, offset: 0, truncated: false, resultDigest: digest.update("]\n", "utf8").digest("hex") } };
  return {
    ok: listing.ok,
    reasonCode: listing.ok ? "PORTAL_KNOWLEDGE_READY" : "PORTAL_KNOWLEDGE_PARTIAL",
    at,
    status,
    // TCRN-CROSS-INIT-053 R46 (I04): absent when the library's knowledge store was never created (an
    // empty inventory, not a failure); present otherwise, a refused read included.
    knowledgeStore: listing.ok && listing.body?.knowledgeStore === "absent" ? "absent" : "present",
    listing: listing.body,
    records: listing.ok ? (listing.body.records ?? []) : [],
    total: listing.ok ? (listing.body.total ?? listing.body.records?.length ?? 0) : 0,
  };
}

async function knowledgeBody(id) {
  const selected = currentLibrary();
  const result = await cliResult([
    "knowledge-body",
    "--workspace", selected.libraryPath,
    "--id", String(id ?? ""),
    "--at", readInstant(),
  ]);
  return result;
}

// TCRN-CROSS-STORY-482 R4: the evolution panel (conflict retirements through knowledge-list, the
// retrieval evaluation through scripts/retrieval-eval.mjs), the host projection (plans and writes
// through scripts/host-render.mjs, the execution surface's last piece) and the session audit left
// with the mechanisms they showed. A settings write is answered by the engine's own receipt and
// nothing else; the portal starts no script beside the CLI.

function nextOccurredAt() {
  const now = Date.now();
  lastWriteAt = Math.max(now, lastWriteAt + 1000);
  return new Date(lastWriteAt).toISOString().replace(/\.\d{3}Z$/u, "Z");
}

async function targetWrite(selected, operation) {
  activeTargetWrites += 1;
  try {
    return await withFileLock(`${registryPath()}.lock`, async () => {
      const registrations = await readLibraryCatalog();
      if (requestContext.getStore()?.epoch !== selectionEpoch || selectedLibrary.libraryId !== selected.libraryId ||
          !registrations.some(entry => entry.libraryId === selected.libraryId && entry.libraryPath === selected.libraryPath && entry.projectPath === selected.projectPath && entry.projectId === selected.projectId)) {
        return { ok: false, body: { ok: false, reasonCode: "PORTAL_CONFIGURATION_TARGET_CHANGED" } };
      }
      const identity = await cliResult(["status", "--workspace", selected.libraryPath]);
      if (!identity.ok || identity.body.workspaceId !== selected.libraryId) return { ok: false, body: { ok: false, reasonCode: "PORTAL_CONFIGURATION_TARGET_CHANGED" } };
      libraryCatalog = registrations;
      return operation();
    });
  } catch (error) {
    return { ok: false, body: { ok: false, reasonCode: error.reasonCode ?? "PORTAL_CLI_UNAVAILABLE", error: String(error?.message ?? error) } };
  } finally { activeTargetWrites -= 1; }
}

async function governedWrite(build, environment = {}, selected = currentLibrary()) {
  return targetWrite(selected, async () => {
    const common = ["--workspace", selected.libraryPath, "--at", nextOccurredAt(), "--actor", ACTOR, ...scopeArguments(selected)];
    const args = build(common);
    const result = await cliResult(args, environment);
    const receipt = args[0] === "work-transition" ? null : await rememberGovernedWrite(selected, result, common[3]);
    return receipt === null ? result : { ...result, body: { ...result.body, atelierReceipt: receipt } };
  });
}

async function rememberGovernedWrite(selected, result, occurredAt) {
  if (!result.body || typeof result.body !== "object" || Array.isArray(result.body)) return null;
  const body = result.body;
  const mutation = body.mutation ?? body.result?.mutation ?? body.result ?? body;
  const committed = mutation?.persistence === "committed" || body.persistence === "committed";
  const eventHash = [mutation?.eventHash, mutation?.event?.eventHash, body.eventHash, body.event?.eventHash]
    .find((value) => typeof value === "string" && value.length > 0);
  const headEventHash = [mutation?.headEventHash, body.headEventHash]
    .find((value) => typeof value === "string" && value.length > 0);
  if (!result.ok && !committed && !eventHash) return null;

  const listed = await cliResult(["event-list", "--workspace", selected.libraryPath, "--limit", "64", "--newest-first", "true"]);
  if (!listed.ok || !Array.isArray(listed.body?.records)) return null;
  const ids = new Set([...(Array.isArray(body.ids) ? body.ids : []), body.id, body.recordId, body.key,
    body.record?.id, body.record?.key, body.variable?.id, body.readback?.id,
    mutation?.recordId, mutation?.record?.id, mutation?.record?.key].filter((value) => typeof value === "string"));
  const atTime = listed.body.records.filter((entry) => entry.occurredAt === occurredAt);
  const event = (eventHash && listed.body.records.find((entry) => entry.eventHash === eventHash)) ??
    atTime.find((entry) => ids.has(entry.payload?.record?.id) || ids.has(entry.payload?.record?.key) ||
      ids.has(entry.payload?.record?.value?.id) || ids.has(entry.payload?.record?.value?.key)) ??
    atTime[0] ?? (headEventHash && listed.body.records.find((entry) => entry.eventHash === headEventHash));
  if (!event || typeof event.eventHash !== "string") return null;
  const engineReceipt = body;
  const actor = typeof event.payload?.actor === "string" ? event.payload.actor
    : typeof event.payload?.actorId === "string" ? event.payload.actorId : ACTOR;
  const receipt = {
    schemaVersion: "atelier.activity-receipt.v1",
    reasonCode: body.reasonCode ?? mutation?.reasonCode ?? null,
    receiptDigest: createHash("sha256").update(canonicalJson(engineReceipt), "utf8").digest("hex"),
    workspaceId: engineReceipt.workspaceId ?? selected.libraryId,
    actorId: actor,
    actorSource: typeof event.payload?.actor === "string" || typeof event.payload?.actorId === "string"
      ? "engine-event" : "portal-invocation-context",
    surface: ATELIER_SURFACE.EINZBERN_SURFACE,
    surfaceSource: "portal-write-context",
    operation: event.payload?.operation ?? null,
    event: {
      id: event.id,
      eventHash: event.eventHash,
      payloadHash: event.payloadHash,
      priorHash: event.priorHash,
      streamId: event.streamId,
      sequence: event.sequence,
      occurredAt: event.occurredAt,
    },
    engineReceipt,
  };
  await rememberActivityReceipt(selected.libraryId, receipt, event);
  return receipt;
}

async function ruleOutputProject(selected) {
  const binding = proseBinding(selected);
  if (binding.status === "ambiguous") return { ok: false, body: bindingRefusal(binding, selected) };
  if (selected.configurationProjectId !== null && selected.configurationProjectId !== undefined) {
    if (binding.entry === null) return { ok: false, body: bindingRefusal(binding, selected) };
    const projectPath = proseRootFor(binding.entry);
    if (await realpath(projectPath) !== projectPath) throw startupError("PORTAL_PROSE_ROOT_UNSAFE", { projectPath });
    return { ok: true, projectPath };
  }
  const output = await ruleListing(selected);
  if (!output.ok) return output;
  const projectPath = output.body.projectPath ?? (selected.chain?.role === "coordination" ? selected.projectPath : null);
  if (projectPath === null) return { ok: false, body: bindingRefusal(UNCONFIGURED_BINDING, selected) };
  if (await realpath(projectPath) !== projectPath) throw startupError("PORTAL_PROSE_ROOT_UNSAFE", { projectPath });
  return { ok: true, projectPath };
}

async function projectWrite(build, environment = {}, selected = currentLibrary(), runtimeRule = false) {
  return targetWrite(selected, async () => {
    if (runtimeRule) {
      const target = await ruleOutputProject(selected);
      if (!target.ok) return target;
      const occurredAt = nextOccurredAt();
      const common = ["--project", target.projectPath,
        ...(selected.configurationProjectId === null || selected.configurationProjectId === undefined ? [] : ["--project-id", selected.configurationProjectId]),
        "--at", occurredAt, "--actor", ACTOR];
      const args = build(common);
      const result = await cliResult(args, environment);
      if (args[0] !== "proposal-approve") return result;
      const receipt = await rememberGovernedWrite(selected, result, occurredAt);
      return receipt === null ? result : { ...result, body: { ...result.body, atelierReceipt: receipt } };
    }
    const binding = proseBinding(selected);
    if (binding.entry === null) return { ok: false, body: bindingRefusal(binding, selected) };
    const projectPath = proseRootFor(binding.entry);
    if (await realpath(projectPath) !== projectPath) throw startupError("PORTAL_PROSE_ROOT_UNSAFE", { projectPath });
    const common = ["--project", projectPath, "--at", nextOccurredAt(), "--actor", ACTOR, ...scopeArguments(selected)];
    return cliResult(build(common), environment);
  });
}

// A render with no single output binding stays pending: the write it follows still stands.
async function renderManagedAgents(library = currentLibrary(), libraryRule = false) {
  if (libraryRule) {
    const output = await ruleListing(library);
    if (!output.ok) return output;
    if (output.body.projectPath !== null) return projectWrite((common) => ["agents-render", ...common], {}, library, true);
  }
  const binding = libraryRule ? UNCONFIGURED_BINDING : proseBinding(library);
  if (binding.entry !== null) return projectWrite((common) => ["agents-render", ...common], {}, library);
  const ambiguous = binding.status === "ambiguous";
  return Promise.resolve({ ok: true, body: { ok: true, reasonCode: ambiguous ? AMBIGUOUS_BINDING : "PORTAL_PROJECT_BINDING_UNCONFIGURED", outputBindingStatus: binding.status, pending: true, projectId: library.configurationProjectId ?? null, ...(ambiguous ? { candidates: binding.candidates } : {}) } });
}

// `pending` names the managed sections that wait for rule-resolve; `proposals` the rule changes a model
// proposed that wait for Atelier's approval (TCRN-CROSS-STORY-527).
async function rulesProjection(attempt = 0) {
  const [result, projected] = await Promise.all([ruleListing(), scopedProposalProjection("rule")]);
  if (!projected.ok) return { ...projected.body, ok: false, rules: [], pending: [], proposals: [] };
  if (!result.ok) return { ...result.body, ok: false };
  if (!sameProjectionSnapshot([result.body, projected.snapshot], currentLibrary().libraryId)) {
    if (attempt < 1) return rulesProjection(attempt + 1);
    return { ok: false, reasonCode: "PORTAL_PROPOSAL_SNAPSHOT_CHANGED", rules: [], pending: [], proposals: [] };
  }
  const rules = Array.isArray(result.body?.rules) ? result.body.rules : [];
  const pending = new Map();
  for (const rule of rules) {
    if (rule.state === "pending") pending.set(rule.section, { id: rule.section, file: "AGENTS.md", ruleId: rule.section === "agents" ? null : rule.id });
  }
  return {
    ...result.body,
    ok: true,
    pending: [...pending.values()],
    proposals: projected.proposals,
  };
}

function stableId(namespace, externalKey) {
  const key = String(externalKey).toUpperCase();
  return `${namespace}:${createHash("sha256").update(`${namespace}\u0000${key}`, "utf8").digest("hex").slice(0, 24)}`;
}

const SETTINGS_LOCK_TIMEOUT_MS = 150;
const writeSetting = (key, value, library) => governedWrite((common) => ["settings-set", ...common, "--timeout-ms", String(SETTINGS_LOCK_TIMEOUT_MS), "--key", String(key), "--value", String(value)], ATELIER_SURFACE, library);
const removeSetting = (key, library) => governedWrite((common) => ["settings-remove", ...common, "--timeout-ms", String(SETTINGS_LOCK_TIMEOUT_MS), "--key", String(key)], ATELIER_SURFACE, library);

// TCRN-CROSS-STORY-508 R8 (TCRN-CROSS-SUB-409, contract C-R14-6): the keys the system variables
// section of AGENTS.md shows. A write of one, or its removal, renders the managed sections again, so
// AGENTS.md follows the value; the escalation keys join the section under their prefix.
// A coordination library keeps design bindings in the system section. Model policy and quota settings
// are device-local and never trigger a shared AGENTS.md render.
const SYSTEM_VARIABLE_KEYS = Object.freeze(["design.authority", "models.category", "models.tiers"]);
const rendersSystemVariables = (key, library = currentLibrary()) => key === "artifact.language" || key.startsWith("design.") || (library.chain?.role !== "coordination"
  && (SYSTEM_VARIABLE_KEYS.includes(key) || key.startsWith("models.escalation.")));

// TCRN-CROSS-SUB-409 (TCRN-CROSS-STORY-508 R5, R6; contracts C-R14-2, C-R14-6): a collection key is
// a table of records, written whole, so the engine judges the whole table and refuses it with one
// reason code. The rows that code is about are found here, from the table as it was sent and the two
// tables as they stand, so the page can show the code on each of them: a repeated order on every row
// that shares it, a repeated category id on every row that shares it, and an unknown category on
// every tier that names one. A dropped category that tiers or the escalation ceiling still name is no
// row of the table sent, so it comes with what names it: the tier records, and
// models.escalation.ceiling (TCRN-CROSS-SUB-406); a restore of the default category table is refused
// only for such a category, and says which. After a write that renders the system variables section,
// every record the render withheld (secret-shaped or absolute-path) is reported on its row.
// A finding's `index` is the row's place in the table the page shows next: the table it sent when the
// write was refused, the stored table when the write landed. Any other refusal names no row, and the
// page shows it above the table with the engine's own words.
const COLLECTION_KEYS = Object.freeze(["models.category", "models.tiers"]);
const COLLECTION_IDENTITY = Object.freeze({ "models.category": "id", "models.tiers": "order" });
const ESCALATION_CEILING_KEY = "models.escalation.ceiling";

function tableOf(text) {
  try {
    const value = JSON.parse(String(text ?? ""));
    return Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

const recordOf = (value) => value !== null && typeof value === "object" && !Array.isArray(value) ? value : {};
const storedTable = (catalog, key) => tableOf(catalog?.settings?.find((entry) => entry.key === key)?.currentValue) ?? [];

function rowsSharing(rows, field) {
  const counts = new Map();
  const valueOf = (row) => JSON.stringify(recordOf(row)[field] ?? null);
  for (const row of rows) counts.set(valueOf(row), (counts.get(valueOf(row)) ?? 0) + 1);
  return rows.flatMap((row, index) => (counts.get(valueOf(row)) ?? 0) > 1 ? [index] : []);
}

function refusedCollectionFindings(key, sent, refusal, catalog) {
  const rows = tableOf(sent);
  const reasonCode = refusal?.reasonCode;
  if (rows === null || typeof reasonCode !== "string") return [];
  const on = (indices, field) => indices.map((index) => ({ index, field, reasonCode }));
  if (reasonCode === "MODELS_ORDER_DUPLICATE") return on(rowsSharing(rows, "order"), "order");
  if (reasonCode === "MODELS_CATEGORY_DUPLICATE" && key === "models.category") return on(rowsSharing(rows, "id"), "id");
  if (reasonCode === "MODELS_CATEGORY_UNKNOWN" && key === "models.tiers") {
    const known = new Set(storedTable(catalog, "models.category").map((category) => recordOf(category).id));
    return on(rows.flatMap((row, index) => known.has(recordOf(row).category) ? [] : [index]), "category");
  }
  if (reasonCode === "MODELS_CATEGORY_IN_USE" && key === "models.category") {
    const kept = new Set(rows.map((row) => recordOf(row).id));
    const tiers = storedTable(catalog, "models.tiers").map(recordOf);
    // TCRN-CROSS-SUB-406 (TCRN-CROSS-STORY-508 R3): the escalation ceiling names a category too, and a
    // write may not drop it either, so it is listed beside the tier records as models.escalation.ceiling.
    const ceiling = catalog?.settings?.find((entry) => entry.key === ESCALATION_CEILING_KEY)?.currentValue;
    return storedTable(catalog, "models.category").map((category) => recordOf(category).id).filter((id) => !kept.has(id)).flatMap((category) => {
      const references = [
        ...tiers.filter((tier) => tier.category === category).map((tier) => `models.tiers.${tier.order}`),
        ...(category === ceiling ? [ESCALATION_CEILING_KEY] : []),
      ];
      return references.length === 0 ? [] : [{ index: null, field: "id", reasonCode, category, references }];
    });
  }
  return [];
}

// A settings-remove of models.category puts back the default categories and every other category the
// stored tiers name (specs/settings-catalog-v1.md), so a restore drops only categories no tier names;
// when one of them is the ceiling's, the refusal is named against that table, above the page's table.
function restoredCategoryTable(catalog) {
  const defaults = tableOf(catalog?.settings?.find((entry) => entry.key === "models.category")?.defaultValue) ?? [];
  const ids = new Set(defaults.map((category) => recordOf(category).id));
  const named = storedTable(catalog, "models.tiers").map((tier) => recordOf(tier).category).filter((id) => typeof id === "string" && !ids.has(id));
  return [...defaults, ...[...new Set(named)].map((id) => ({ id }))];
}

function refusedRestoreFindings(key, refusal, catalog) {
  if (key !== "models.category") return [];
  return refusedCollectionFindings(key, JSON.stringify(restoredCategoryTable(catalog)), refusal, catalog).filter((finding) => finding.index === null);
}

function withheldCollectionFindings(key, render, stored) {
  const rows = tableOf(stored?.currentValue) ?? [];
  const identity = COLLECTION_IDENTITY[key];
  const withheld = Array.isArray(render?.withheld) ? render.withheld : [];
  return withheld.flatMap((entry) => {
    const index = rows.findIndex((row) => entry?.name === `${key}.${recordOf(row)[identity]}`);
    return index < 0 ? [] : [{ index, field: null, reasonCode: String(entry.reason ?? "withheld") }];
  });
}

// TCRN-CROSS-SUB-410 (TCRN-CROSS-STORY-508 R7; contract C-R14-5): a variable, a rule and a gate each
// take an optional order, passed to the engine as it was typed so the engine, not the portal, says what
// is wrong with it. An empty order is no --order: variable-set then writes a variable without one,
// and rule-enable and gates-config-set keep the order the record holds.
const orderArguments = (order) => order === undefined || order === null || String(order).trim() === "" ? [] : ["--order", String(order).trim()];

const writeVariable = (body) => governedWrite((common) => [
  "variable-set", ...common,
  "--name", String(body.name ?? ""),
  "--type", String(body.type ?? ""),
  "--value", String(body.value ?? ""),
  "--exports", (body.exports ?? []).join(","),
  ...(body.description === undefined ? [] : ["--description", String(body.description)]),
  ...orderArguments(body.order),
], ATELIER_SURFACE);
const removeVariable = (name) => governedWrite((common) => ["variable-remove", ...common, "--name", String(name)], ATELIER_SURFACE);
const variablesCatalog = () => cliResult(["variable-list", "--workspace", currentLibrary().libraryPath, ...scopeArguments()]);

async function proposalScopes(selected = currentLibrary()) {
  if (selected.configurationProjectId !== null && selected.configurationProjectId !== undefined) {
    const binding = proseBinding(selected);
    return { ok: true, snapshot: null, scopes: [{ selected, projectId: selected.configurationProjectId,
      projectName: selected.name ?? null, projectPath: binding.entry?.projectPath ?? null }] };
  }
  const projects = await cliResult(["project-list", "--workspace", selected.libraryPath, "--limit", String(RUNTIME_CAPACITY.arrayEntries)]);
  if (!projects.ok) return { ok: false, body: projects.body };
  const records = Array.isArray(projects.body?.records) ? projects.body.records : [];
  if (!Number.isSafeInteger(projects.body?.total) || records.length !== projects.body.total) {
    return { ok: false, body: { ok: false, reasonCode: "PORTAL_PROJECT_LIST_INCOMPLETE", total: projects.body?.total ?? null, received: records.length } };
  }
  const registrations = libraryCatalog.filter((entry) => entry.libraryId === selected.libraryId && entry.projectId !== null && entry.projectId !== undefined);
  const byProject = Map.groupBy(registrations, (entry) => entry.projectId);
  const scopes = [{ selected: { ...selected, configurationProjectId: null }, projectId: null, projectName: null, projectPath: null }];
  for (const project of records) {
    const matches = byProject.get(project.id);
    const unique = matches?.length === 1 ? matches[0] : null;
    const registration = unique ?? selected;
    scopes.push({
      selected: { ...registration, configurationProjectId: project.id, name: project.name ?? registration.name ?? null },
      projectId: project.id,
      projectName: project.name ?? null,
      projectPath: unique ? unique.projectPath : null,
    });
  }
  return { ok: true, snapshot: projects.body, scopes };
}

function sameProjectionSnapshot(results, workspaceId) {
  const snapshots = results.filter((body) => body && Number.isSafeInteger(body.version) && typeof body.headEventHash === "string")
    .map((body) => [body.workspaceId ?? workspaceId ?? null, body.version, body.headEventHash].join("\u0000"));
  return snapshots.length > 0 && snapshots.every((snapshot) => snapshot === snapshots[0]);
}

// Limit simultaneous Engine reads when All projects covers a large library.
async function readProposalScopes(scopes, read) {
  const batchSize = 4;
  const outcomes = [];
  for (let offset = 0; offset < scopes.length; offset += batchSize) {
    outcomes.push(...await Promise.all(scopes.slice(offset, offset + batchSize).map(read)));
  }
  return outcomes;
}

async function scopedProposalProjection(kind, selected = currentLibrary(), attempt = 0) {
  const compatibility = await proposalEngineCompatibility();
  if (!compatibility.ok) return compatibility;
  const resolved = await proposalScopes(selected);
  if (!resolved.ok) return resolved;
  const outcomes = await readProposalScopes(resolved.scopes, async (scope) => {
    const scopeFlag = scope.projectId === null ? [] : ["--project-id", scope.projectId];
    const listing = kind === "gate"
      ? ["gates-config-list", "--workspace", selected.libraryPath, ...scopeFlag]
      : ["rule-list", "--workspace", selected.libraryPath, ...scopeFlag];
    const [declarations, proposals] = await Promise.all([
      cliResult(listing),
      Promise.all(["pending", "rejected"].map((status) => cliResult([...listing, "--status", status]))),
    ]);
    const failed = [declarations, ...proposals].find((result) => !result.ok);
    if (failed) return { ok: false, body: failed.body };
    if (proposals.some(({ body }) => !Array.isArray(body?.records) || body.truncated || body.records.length !== body.total)) {
      return { ok: false, body: { ok: false, reasonCode: "PORTAL_PROPOSAL_LIST_INCOMPLETE", projectId: scope.projectId } };
    }
    const proposalRows = proposals.flatMap(({ body }) => body.records);
    const declarationRows = kind === "gate"
      ? (Array.isArray(declarations.body?.records) ? declarations.body.records : [])
      : (declarations.body?.projectId !== scope.projectId || (scope.projectId === null && declarations.body?.outputProjectId !== null) ? []
        : Array.isArray(declarations.body?.rules) ? declarations.body.rules : []);
    const rows = proposalRows.map((proposal) => {
      const before = declarationRows.find((entry) => entry.name === proposal.target || entry.id === proposal.target || entry.section === proposal.target) ?? null;
      const catalog = Array.isArray(declarations.body?.catalog)
        ? declarations.body.catalog.find((entry) => entry.id === proposal.target) : null;
      return { ...proposal, projectId: scope.projectId, projectName: scope.projectName, before,
        ...(kind === "rule" ? { ruleTitle: before?.title ?? (typeof catalog?.title === "string" ? catalog.title : catalog?.title?.en) ?? proposal.target } : {}) };
    });
    return { ok: true, rows, reads: [declarations.body, ...proposals.map((result) => result.body)] };
  });
  const failed = outcomes.find((outcome) => !outcome.ok);
  if (failed) return failed;
  const reads = [resolved.snapshot, ...outcomes.flatMap((outcome) => outcome.reads)].filter(Boolean);
  if (!sameProjectionSnapshot(reads, selected.libraryId)) {
    if (attempt < 1) return scopedProposalProjection(kind, selected, attempt + 1);
    return { ok: false, body: { ok: false, reasonCode: "PORTAL_PROPOSAL_SNAPSHOT_CHANGED", workspaceId: selected.libraryId } };
  }
  const snapshot = reads.find((body) => Number.isSafeInteger(body?.version) && typeof body?.headEventHash === "string");
  return { ok: true, proposals: outcomes.flatMap((outcome) => outcome.rows), snapshot };
}

async function pendingActionsProjection(selected = currentLibrary(), attempt = 0) {
  const compatibility = await proposalEngineCompatibility();
  if (!compatibility.ok) return { ...compatibility.body, ok: false };
  const resolved = await proposalScopes(selected);
  if (!resolved.ok) return { ...resolved.body, ok: false };
  const scoped = await readProposalScopes(resolved.scopes, async (scope) => {
    const args = ["pending-actions", "--workspace", selected.libraryPath,
      ...(scope.projectId === null ? [] : ["--project-id", scope.projectId])];
    const [actions, rules] = await Promise.all([
      cliResult(args),
      scope.projectPath === null ? Promise.resolve({ ok: true, body: {} })
        : cliResult(["rule-list", "--project", scope.projectPath]),
    ]);
    return { scope, actions, rules };
  });
  const failure = scoped.flatMap(({ actions, rules }) => [actions, rules]).find((result) => !result.ok);
  if (failure) return { ...failure.body, ok: false };
  const reads = [resolved.snapshot, ...scoped.flatMap(({ actions, rules }) => [actions.body, rules.body])];
  if (!sameProjectionSnapshot(reads, selected.libraryId)) {
    if (attempt < 1) return pendingActionsProjection(selected, attempt + 1);
    return { ok: false, reasonCode: "PORTAL_PENDING_SNAPSHOT_CHANGED", workspaceId: selected.libraryId };
  }
  // The first scope is the requested project, or the library-wide Engine counts
  // for work and migrated gates. Proposals are local to each configuration scope.
  const primary = scoped[0].actions.body;
  const counts = { ...primary.counts, gateProposals: 0, ruleProposals: 0, managedSections: null };
  for (const { scope, actions, rules } of scoped) {
    const source = actions.body?.counts ?? {};
    counts.gateProposals += Number.isSafeInteger(source.gateProposals) ? source.gateProposals : 0;
    counts.ruleProposals += Number.isSafeInteger(source.ruleProposals) ? source.ruleProposals : 0;
    if (scope.projectPath !== null) {
      const pending = Array.isArray(rules.body?.rules) ? rules.body.rules.filter((rule) => rule.state === "pending") : [];
      counts.managedSections = (counts.managedSections ?? 0) + new Set(pending.map((rule) => rule.section)).size;
    }
  }
  return {
    ...primary,
    ok: true,
    reasonCode: "PENDING_ACTIONS_READY",
    projectId: selected.configurationProjectId ?? null,
    counts,
  };
}

async function gatesProjection(attempt = 0) {
  const listing = ["gates-config-list", "--workspace", currentLibrary().libraryPath, ...scopeArguments()];
  const [result, projected] = await Promise.all([cliResult(listing), scopedProposalProjection("gate")]);
  if (!projected.ok) return { ...projected.body, ok: false, gates: [], proposals: [] };
  if (!result.ok) return { ...result.body, ok: false, gates: [], proposals: [] };
  if (!sameProjectionSnapshot([result.body, projected.snapshot], currentLibrary().libraryId)) {
    if (attempt < 1) return gatesProjection(attempt + 1);
    return { ok: false, reasonCode: "PORTAL_PROPOSAL_SNAPSHOT_CHANGED", gates: [], proposals: [] };
  }
  return { ...result.body, ok: true, reasonCode: "PORTAL_GATES_READY", gates: Array.isArray(result.body?.records) ? result.body.records : [], proposals: projected.proposals };
}

function deviceHomePath() {
  // Reuse the validated core device-home path through the existing registry bridge.
  return dirname(registryPath());
}

function isGateRun(value, libraryId, projectId) {
  return isGateRunRecord(value) && value.libraryId === libraryId && (value.projectId ?? null) === projectId;
}

async function latestGateRunProjection() {
  const libraryId = currentLibrary().libraryId;
  const match = /^(library|workspace):([a-f0-9]{24})$/u.exec(libraryId);
  if (match === null) return { ok: false, reasonCode: "PORTAL_GATE_RUN_READ_FAILED", error: "library id is invalid" };
  const directory = join(cachePath(libraryId), "gate-runs");
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); } catch (error) {
    if (error?.code === "ENOENT") return { ok: true, reasonCode: "PORTAL_GATE_RUN_READY", run: null };
    return { ok: false, reasonCode: "PORTAL_GATE_RUN_READ_FAILED", error: String(error?.message ?? error) };
  }
  let latest = null;
  for (const entry of entries.filter((candidate) => candidate.isFile() && candidate.name.endsWith(".json")).sort((left, right) => left.name.localeCompare(right.name))) {
    let run;
    try { run = JSON.parse(await readFile(join(directory, entry.name), "utf8")); } catch { continue; }
    if (!isGateRun(run, libraryId, currentLibrary().configurationProjectId)) continue;
    if (latest === null || compareGateRuns(run, latest) < 0) latest = run;
  }
  return { ok: true, reasonCode: "PORTAL_GATE_RUN_READY", run: latest };
}

function gateInput(body) {
  if (body === null || typeof body !== "object" || Array.isArray(body)) return null;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const command = body.command;
  const root = typeof body.root === "string" ? body.root : ".";
  const covers = body.covers;
  if (name === "" || !Array.isArray(command) || command.length === 0 || command.some((part) => typeof part !== "string" || part === "") ||
    typeof root !== "string" || !Array.isArray(covers) || covers.some((cover) => typeof cover !== "string") ||
    typeof body.required !== "boolean" || typeof body.enabled !== "boolean" || typeof body.releaseOnly !== "boolean" ||
    !(body.order === undefined || body.order === null || typeof body.order === "number" || typeof body.order === "string") ||
    !(body.repository === undefined || typeof body.repository === "string")) return null;
  return { name, command, root, covers, required: body.required, enabled: body.enabled, releaseOnly: body.releaseOnly, order: body.order, repository: body.repository };
}

const writeGate = (gate) => governedWrite((common) => [
  "gates-config-set", ...common,
  "--name", gate.name,
  "--command", JSON.stringify(gate.command),
  "--root", gate.root,
  ...(gate.repository === undefined ? [] : ["--repository", gate.repository]),
  "--covers", gate.covers.length === 0 ? "-" : gate.covers.join(","),
  "--required", String(gate.required),
  "--enabled", String(gate.enabled),
  "--release-only", String(gate.releaseOnly),
  ...orderArguments(gate.order),
], ATELIER_SURFACE);
const deleteGate = (name) => governedWrite((common) => ["gates-config-remove", ...common, "--name", name], ATELIER_SURFACE);

async function completeGateWrite(name, mutation) {
  if (!mutation.ok) return { ...mutation.body, ok: false };
  const latest = await gatesProjection();
  if (!latest.ok) return { ...mutation.body, ok: false, reasonCode: latest.reasonCode ?? "PORTAL_GATES_READBACK_FAILED", mutation: mutation.body, gates: latest.gates };
  return { ...mutation.body, ok: true, gates: latest.gates, gate: latest.gates.find((entry) => entry.name === name) ?? null };
}

async function completeVariableWrite(name, result) {
  if (!result.ok) return { ok: false, body: { ...result.body, ok: false } };
  const [variables, render] = await Promise.all([variablesCatalog(), renderManagedAgents()]);
  const readback = variables.ok ? variables.body.variables?.find((entry) => entry.name === name) ?? null : null;
  if (!variables.ok || !render.ok) {
    const failure = !variables.ok ? variables.body : render.body;
    return {
      ok: false,
      body: {
        ...result.body,
        ok: false,
        reasonCode: failure?.reasonCode ?? "PORTAL_VARIABLE_WRITE_PARTIAL",
        mutation: result.body,
        readback,
        variables: variables.body?.variables ?? [],
        render: render.body,
      },
    };
  }
  return {
    ok: true,
    body: {
      ...result.body,
      ok: true,
      readback,
      variables: variables.body.variables ?? [],
      withheld: variables.body.withheld ?? [],
      render: render.body,
    },
  };
}

function proseTarget(name = PROSE_FILES[0], root = currentProseRoot()) {
  if (!PROSE_FILES.includes(name)) return null;
  if (root === null) return null;
  const candidate = resolve(root, name);
  const relation = relative(root, candidate);
  if (relation.startsWith("..") || relation.startsWith(`..${sep}`)) return null;
  return candidate;
}

const KEY_PATTERN = /\b([a-z][a-zA-Z0-9]*(?:\.[a-z][a-zA-Z0-9]*)+)\b/gu;

async function reconcile(root, verifiedText) {
  const [catalog, variables] = await Promise.all([
    settingsCatalog(),
    cli(["variable-list", "--workspace", currentLibrary().libraryPath, ...scopeArguments()]),
  ]);
  const registered = new Set([
    ...catalog.settings.map((entry) => entry.key),
    ...(Array.isArray(variables.variables) ? variables.variables.map((entry) => entry.name) : []),
  ]);
  const rows = [];
  for (const name of PROSE_FILES) {
    const path = proseTarget(name, root);
    if (!path) continue;
    const text = verifiedText;
    for (const [lineIndex, line] of text.split("\n").entries()) {
      for (const match of line.matchAll(KEY_PATTERN)) {
        const key = match[1];
        const namespace = key.slice(0, key.indexOf("."));
        if (![...registered].some((entry) => entry.startsWith(`${namespace}.`))) continue;
        // TCRN-CROSS-SUB-410: a token naming a family of registered keys claims no key of its own, such
        // as the heading models.escalation the system variables section gives the three escalation keys.
        const known = registered.has(key) || [...registered].some((entry) => entry.startsWith(`${key}.`));
        rows.push({ file: name, line: lineIndex + 1, token: key, key, registered: known, kind: known ? "registered" : "unregistered" });
      }
    }
  }
  const findings = rows.filter((row) => row.kind !== "registered");
  return {
    ok: findings.length === 0,
    reasonCode: findings.length === 0 ? "PROSE_MATCHES_CATALOG" : "PROSE_CLAIMS_UNREGISTERED_KEY",
    registered: [...registered].sort(),
    rows,
    findings,
    mismatchCount: findings.length,
  };
}

// TCRN-CROSS-INIT-053 R46 (I05; approved contract item 11): the target a request was served for, from
// its request context: the selection epoch, the library, the registration's project path, the
// configuration project and the chain role.
const servedTarget = (context) => ({
  epoch: context.epoch,
  libraryId: context.library?.libraryId ?? null,
  projectPath: context.library?.projectPath ?? null,
  projectId: context.library?.configurationProjectId ?? null,
  chainRole: context.library?.chain?.role ?? null,
});
// The selection a refused request is told about: the served target and the project's name.
const selectionTarget = (context) => {
  const { chainRole, ...target } = servedTarget(context);
  return { ...target, name: context.library?.name ?? null, chainRole };
};
// A header value is Latin-1, so the JSON goes out with every character outside printable ASCII as a
// \u escape; JSON.parse gives back a project path in any script unchanged.
const headerJson = (value) => JSON.stringify(value).replace(/[^\x20-\x7e]/gu, (character) => Array.from({ length: character.length }, (_, index) => `\\u${character.charCodeAt(index).toString(16).padStart(4, "0")}`).join(""));

// Every /api/ answer past the host and token checks carries x-portal-served-target, the target it was
// served for, refusals included; a page keeps an answer only when it names the target the page shows.
// An answer to a request without the token names nothing (STORY-355).
function send(response, status, body) {
  const context = requestContext.getStore();
  const served = context?.authenticated === true ? { "x-portal-served-target": headerJson(servedTarget(context)) } : {};
  response.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...served });
  response.end(JSON.stringify(body));
}

async function readJsonBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > RUNTIME_CAPACITY.bufferBytes) throw startupError("PORTAL_PAYLOAD_TOO_LARGE", {});
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

// A target whose project has several registrations has no one AGENTS.md: reading or saving it is
// refused with the registrations to choose among (TCRN-CROSS-INIT-053 R46 I06).
const ambiguousProse = (file) => {
  const binding = proseBinding();
  return binding.status !== "ambiguous" ? null : { status: 409, body: { ...bindingRefusal(binding, currentLibrary()), file } };
};

// Open without truncating. Check the same file and directory identities before
// using the descriptor, and again before returning anything to the browser.
const proseEscape = () => Object.assign(new Error("Invalid project file"), { code: "PORTAL_PATH_ESCAPE" });
const sameIdentity = (a, b) => a.dev === b.dev && a.ino === b.ino;
async function withProseFile(path, write, action, expectedDirectory) {
  const root = dirname(path);
  const directory = await lstat(root, { bigint: true });
  if (!directory.isDirectory() || (expectedDirectory && !sameIdentity(expectedDirectory, directory)) ||
      await realpath(root) !== root) throw proseEscape();
  const before = await lstat(path, { bigint: true }).catch(error => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (before && (!before.isFile() || before.nlink !== 1n || await realpath(path) !== path)) throw proseEscape();
  const checkDirectory = async () => {
    const parent = await lstat(root, { bigint: true }).catch(error => {
      if (error.code === "ENOENT") throw proseEscape();
      throw error;
    });
    if (!parent.isDirectory() || !sameIdentity(directory, parent) || await realpath(root) !== root) throw proseEscape();
  };
  await checkDirectory();
  if (!before && !write) return "";
  const flags = write ? constants.O_RDWR | (before ? 0 : constants.O_CREAT | constants.O_EXCL) : constants.O_RDONLY;
  const handle = await open(path, flags | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0), 0o600);
  try {
    const opened = await handle.stat({ bigint: true });
    if (!opened.isFile() || (before && !sameIdentity(before, opened))) throw proseEscape();
    const check = async () => {
      await checkDirectory();
      const file = await lstat(path, { bigint: true });
      if (!file.isFile() || file.nlink !== 1n ||
          !sameIdentity(opened, file) || await realpath(path) !== path) throw proseEscape();
    };
    await check();
    const value = await action(handle, check);
    await check();
    return value;
  } finally { await handle.close(); }
}
const readProse = (path, directory) => withProseFile(path, false, handle => handle.readFile("utf8"), directory);

async function agentsRead(name, managed = false) {
  const output = managed ? await managedOutputProjection() : null;
  if (output?.ok === false) return { status: 409, body: output };
  const root = managed ? output.projectPath : currentProseRoot();
  const ambiguous = managed ? null : ambiguousProse(name);
  if (ambiguous !== null) return ambiguous;
  const path = proseTarget(name, root);
  if (!path) return { status: root === null ? 200 : 404, body: { ok: root === null, reasonCode: root === null ? "PORTAL_PROJECT_BINDING_UNCONFIGURED" : "PORTAL_PATH_ESCAPE", file: name, text: "", outputBindingStatus: "unconfigured" } };
  if (managed && !output.directoryExists) return { status: 409, body: { ok: false, reasonCode: "PORTAL_PATH_ESCAPE", file: name } };
  let text = "";
  try { text = await readProse(path); } catch (error) {
    if (error.code === "PORTAL_PATH_ESCAPE") return { status: 409, body: { ok: false, reasonCode: error.code, file: name } };
    // Only absence is an empty editor. Never return file contents or raw filesystem errors.
    if (error?.code !== "ENOENT") return { status: 500, body: { ok: false, reasonCode: "PORTAL_INTERNAL_ERROR", file: name, error: "Unable to read project instructions." } };
  }
  let editorParts;
  if (managed) {
    try { editorParts = agentsEditorParts(text); }
    catch { editorParts = null; }
  }
  return { status: 200, body: { ok: true, reasonCode: "PORTAL_AGENTS_MD_READY", file: name, path, text, editorParts } };
}

// The ordinary editor saves prose while preserving the engine-managed sections byte for byte.
function managedSectionBytes(text) {
  const markerPrefix = "<!-- einzbern:section";
  const startPrefix = "<!-- einzbern:section ";
  const endPrefix = "<!-- einzbern:section-end ";
  const sections = [];
  const seen = new Set();
  let open = null;
  let offset = 0;
  let lineNumber = 0;
  const malformed = (reason) => { throw Object.assign(new Error(reason), { reasonCode: "MANAGED_SECTION_MALFORMED", line: String(lineNumber) }); };
  const attributes = (line, prefix, names) => {
    if (!line.endsWith(" -->")) malformed("managed marker does not end with -->");
    const values = {};
    for (const token of line.slice(prefix.length, -4).split(" ")) {
      const split = token.indexOf("=");
      const name = split < 0 ? token : token.slice(0, split);
      const value = split < 0 ? "" : token.slice(split + 1);
      if (!names.includes(name) || !value || Object.hasOwn(values, name)) malformed("managed marker has missing, duplicate or unknown attributes");
      values[name] = value;
    }
    if (names.some((name) => !Object.hasOwn(values, name))) malformed("managed marker is missing an attribute");
    return values;
  };
  while (offset < text.length) {
    const end = text.indexOf("\n", offset);
    const next = end < 0 ? text.length : end + 1;
    const raw = text.slice(offset, next);
    const line = raw.replace(/\r?\n$/u, "").trim();
    lineNumber += 1;
    offset = next;
    if (!line.startsWith(markerPrefix)) {
      if (open) open.raw += raw;
      continue;
    }
    if (line.startsWith(endPrefix)) {
      const value = attributes(line, endPrefix, ["id"]);
      if (!open || value.id !== open.id) malformed("managed end marker does not match its start");
      open.raw += raw;
      sections.push({ ...open, end: next });
      open = null;
      continue;
    }
    if (!line.startsWith(startPrefix) || open) malformed("managed marker is nested or unknown");
    const value = attributes(line, startPrefix, ["id", "rev", "digest"]);
    if (!/^[A-Za-z0-9][A-Za-z0-9._:-]*$/u.test(value.id) || !/^[1-9][0-9]*$/u.test(value.rev) || !/^[a-f0-9]{64}$/u.test(value.digest) || seen.has(value.id)) {
      malformed("managed start marker has an invalid or repeated section");
    }
    seen.add(value.id);
    open = { id: value.id, raw, start: next - raw.length };
  }
  if (open) malformed("managed section has no end marker");
  return sections;
}

function agentsEditorParts(text) {
  const parts = [];
  let offset = 0;
  for (const section of managedSectionBytes(text)) {
    parts.push({ text: text.slice(offset, section.start) }, { section: section.id, text: section.raw });
    offset = section.end;
  }
  parts.push({ text: text.slice(offset) });
  return parts;
}

async function agentsWrite(body, managed = false) {
  const file = String(body.file ?? PROSE_FILES[0]);
  const output = managed ? await managedOutputProjection() : null;
  if (output?.ok === false) return { status: 409, body: output };
  const root = managed ? output.projectPath : currentProseRoot();
  const ambiguous = managed ? null : ambiguousProse(file);
  if (ambiguous !== null) return ambiguous;
  const path = proseTarget(file, root);
  if (!path) return { status: 404, body: { ok: false, reasonCode: "PORTAL_PATH_ESCAPE", file } };
  if (managed && body.expectedPath !== path) return { status: 409, body: { ok: false, reasonCode: "PORTAL_PROSE_REVISION_CHANGED", file } };
  const text = String(body.text ?? "");
  const directory = await lstat(dirname(path), { bigint: true });
  const previous = await readProse(path, directory);
  if (typeof body.expectedText === "string" && previous !== body.expectedText) {
    return { status: 409, body: { ok: false, reasonCode: "PORTAL_PROSE_REVISION_CHANGED" } };
  }
  let before;
  let after;
  try {
    before = managedSectionBytes(previous);
    after = managedSectionBytes(text);
  } catch (error) {
    return { status: 409, body: { ok: false, reasonCode: error.reasonCode ?? "MANAGED_SECTION_MALFORMED", line: error.line ?? null } };
  }
  const unchanged = before.length === after.length && before.every((section, index) => section.id === after[index].id && section.raw === after[index].raw);
  if (!unchanged) {
    const changed = [...new Set([...before.map((section) => section.id), ...after.map((section) => section.id)])]
      .filter((id) => before.find((section) => section.id === id)?.raw !== after.find((section) => section.id === id)?.raw);
    return { status: 409, body: { ok: false, reasonCode: "PORTAL_MANAGED_CONTENT_CONFLICT", sections: changed } };
  }
  const readback = await withProseFile(path, true, async (handle, check) => {
    if (await handle.readFile("utf8") !== previous) return null;
    await check();
    const bytes = Buffer.from(text);
    let offset = 0;
    while (offset < bytes.length) {
      const { bytesWritten } = await handle.write(bytes, offset, bytes.length - offset, offset);
      if (!bytesWritten) throw new Error("Project write interrupted");
      offset += bytesWritten;
    }
    await handle.truncate(bytes.length);
    return readProse(path, directory);
  }, directory);
  if (readback === null) return { status: 409, body: { ok: false, reasonCode: "PORTAL_PROSE_REVISION_CHANGED" } };
  const saved = { file, path, saved: true, matches: readback === text, text: readback };
  const judged = await rulesProjection();
  if (!judged.ok) {
    return { status: 409, body: { ...saved, ok: false, reasonCode: judged.reasonCode ?? "PORTAL_RULES_READ_FAILED", rules: [], pending: [], source: judged } };
  }
  return { status: 200, body: { ...saved, ok: true, reasonCode: "PORTAL_AGENTS_MD_WRITTEN", rules: judged.rules ?? [], pending: judged.pending } };
}

const apiAlias = (pathname) => pathname === "/api/prose" ? "/api/agents-md" : pathname === "/api/reconcile" ? "/api/agents-md/reconcile" : pathname;

// STORY-355: the portal binds loopback only, but a browser sends whatever Host header
// the request carries, and DNS rebinding lets an attacker-controlled page point that
// header at a name that still resolves to 127.0.0.1. Comparing the hostname portion for
// exact equality (never substring or prefix) closes that: `127.0.0.1.attacker.example`
// is not `127.0.0.1`. Split on the LAST colon so a port, if present, is validated as
// digits-only rather than folded into the hostname comparison.
function isLoopbackHost(hostHeader) {
  const host = String(hostHeader ?? "");
  const lastColon = host.lastIndexOf(":");
  const hostname = (lastColon === -1 ? host : host.slice(0, lastColon)).toLowerCase();
  const port = lastColon === -1 ? "" : host.slice(lastColon + 1);
  if (hostname !== "127.0.0.1" && hostname !== "localhost") return false;
  if (port !== "" && !/^[0-9]+$/u.test(port)) return false;
  return true;
}

// The routes that answer for this device or engine rather than for the selected target, and the two
// switches, which name the target they select (TCRN-CROSS-INIT-053 R46 I05). The writes are the ones the
// target check left alone before.
const TARGET_EXEMPT_READS = Object.freeze(["/api/config-backups", "/api/libraries", "/api/project-targets", "/api/machine-settings", "/api/model-policy", "/api/vocabulary", "/api/commands"]);
const TARGET_EXEMPT_WRITES = Object.freeze(["/api/library", "/api/configuration-scope", "/api/machine-settings", "/api/model-policy"]);

// Only share concurrent page reads. A later navigation must see updated settings.
const publicShell = (await readFile(join(portalRoot, "index.html"), "utf8")).replace("__ATELIER_BOOTSTRAP__", "{}");
let pageLoad = null;
const recentPages = [];
function pageSnapshot() {
  if (!pageLoad) pageLoad = (async () => {
    const [html, settings] = await Promise.all([readFile(join(portalRoot, "index.html"), "utf8"), machineSettings()]);
    const value = key => settings?.settings?.find(entry => entry.key === key)?.currentValue ?? null;
    const catalogRead = await refreshLibraryCatalog();
    return { html, locale: value("portal.defaultLocale"), theme: value("portal.defaultTheme"), catalogRead };
  })().finally(() => { pageLoad = null; });
  return pageLoad;
}

const server = createServer((request, response) => requestContext.run({ epoch: selectionEpoch, library: selectedLibrary === null ? null : { ...selectedLibrary, configurationProjectId: selectedConfigurationProjectId }, authenticated: false }, async () => {
  if (!isLoopbackHost(request.headers.host)) {
    send(response, 403, { ok: false, reasonCode: "PORTAL_HOST_REJECTED" });
    return;
  }
  try {
    const url = new URL(request.url, "http://127.0.0.1");
    const pathname = apiAlias(url.pathname);
    if (request.method === "GET" && (pathname === "/" || pathname === "/index.html")) {
      response.setHeader("Content-Security-Policy", "frame-ancestors 'none'");
      response.setHeader("X-Frame-Options", "DENY");
      const dest = request.headers["sec-fetch-dest"];
      if ((dest && dest !== "document" && dest !== "empty") ||
          (request.headers["sec-fetch-site"] === "cross-site" && dest !== "document")) {
        send(response, 403, { ok: false, reasonCode: "PORTAL_NAVIGATION_REQUIRED" });
        return;
      }
      response.setHeader("Referrer-Policy", "no-referrer");
      response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
      response.setHeader("Cache-Control", "no-store");
      const now = performance.now();
      const launch = request.headers["x-portal-launch"];
      const session = request.headers["x-portal-token"];
      if (launch === undefined && session === undefined) {
        response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        response.end(publicShell);
        return;
      }
      if (session !== TOKEN) {
        if (!launchKey || now >= launchDeadline || launch !== launchKey) {
          send(response, 403, { ok: false, reasonCode: "PORTAL_TOKEN_REQUIRED" });
          return;
        }
        // Consume synchronously before any asynchronous configuration or registry reads.
        launchKey = null;
      }
      while (recentPages.length && now - recentPages[0] >= 10_000) recentPages.shift();
      if (recentPages.length >= 24) {
        response.setHeader("Retry-After", "10");
        send(response, 429, { ok: false, reasonCode: "PORTAL_PAGE_BUSY" });
        return;
      }
      recentPages.push(now);
      const { html, locale, theme, catalogRead } = await pageSnapshot();
      const libraries = catalogRead.entries;
      const library = catalogRead.selected;
      const boot = JSON.stringify({
        token: TOKEN,
        workspace: library?.libraryPath ?? null,
        library: library === null ? null : publicLibrary(library),
        // The epoch of the selection this page is served, which the library beside it belongs to.
        epoch: catalogRead.epoch,
        libraryName: libraryName(library),
        libraries: libraries.map(publicLibrary),
        registryStatus: catalogRead.status,
        proseRoot: library === null ? null : currentProseRoot(library, libraries),
        actor: ACTOR,
        proseFiles: PROSE_FILES,
        machineDefaults: { locale, theme },
        supportedLocales: localeMenu.map(({ locale }) => locale),
        localeMetadata: localeMenu,
        defaultLocale: "en",
        fallbackLocale: "en",
      });
      if (request.headers.accept === "application/json") {
        response.writeHead(200, { "content-type": "application/json; charset=utf-8" });
        response.end(boot);
        return;
      }
      response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      response.end(html.replace("__ATELIER_BOOTSTRAP__", boot.replace(/</gu, "\\u003c")));
      return;
    }
    if (request.method === "GET" && /^\/atelier\/(?:[a-z][a-z0-9-]*\.(?:mjs|css)|ds\/(?:[a-z]+\.(?:mjs|css|json)|fonts\/(?:fonts\.css|[a-f0-9]{24}\.woff2)))$/u.test(pathname)) {
      const media = { mjs: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", json: "application/json", woff2: "font/woff2" };
      const file = await readFile(join(portalRoot, pathname.slice(1))).catch((error) => {
        if (error.code === "ENOENT") return null;
        throw error;
      });
      if (file === null) {
        response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
        response.end("not found\n");
        return;
      }
      response.writeHead(200, { "content-type": media[pathname.split(".").at(-1)], "cache-control": pathname.endsWith(".woff2") ? "public, max-age=31536000, immutable" : "no-cache" });
      response.end(file);
      return;
    }
    if (!pathname.startsWith("/api/")) {
      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      response.end("not found\n");
      return;
    }
    if (request.headers["x-portal-token"] !== TOKEN) {
      send(response, 403, { ok: false, reasonCode: "PORTAL_TOKEN_REQUIRED" });
      return;
    }
    const context = requestContext.getStore();
    context.authenticated = true;
    const allowedWithoutLibrary = new Set([...TARGET_EXEMPT_READS, "/api/library", "/api/machine-settings", "/api/model-policy"]);
    if (currentLibrary() === null && !allowedWithoutLibrary.has(pathname)) {
      send(response, 409, { ok: false, reasonCode: "PORTAL_LIBRARY_SELECTION_EMPTY", libraries: libraryCatalog.map(publicLibrary) });
      return;
    }
    // A write names the target it was made for, and so may a read (TCRN-CROSS-INIT-053 R46 I05): one
    // that names another epoch, library, configuration project or registration than this request was
    // served for is refused, with the selection as it is, rather than answered from another target. A
    // read without the header is served the current selection, as before. Device- and engine-wide
    // routes and the two switches name no target of their own.
    const write = ["POST", "PUT", "DELETE"].includes(request.method);
    const exempt = write ? TARGET_EXEMPT_WRITES.includes(pathname) : request.method !== "GET" || TARGET_EXEMPT_READS.includes(pathname);
    const declared = request.headers["x-configuration-target"];
    if (!exempt && (write || declared !== undefined)) {
      let expected;
      try { expected = JSON.parse(String(declared ?? "")); } catch { expected = null; }
      const target = context.library;
      if (expected?.epoch !== context.epoch || expected?.libraryId !== target.libraryId || (expected?.projectId ?? null) !== (target.configurationProjectId ?? null) ||
          (expected?.projectPath !== undefined && expected.projectPath !== target.projectPath)) {
        send(response, 409, { ok: false, reasonCode: "PORTAL_CONFIGURATION_TARGET_CHANGED", target: selectionTarget(context) }); return;
      }
    }
    // TCRN-CROSS-SUB-409 (TCRN-CROSS-STORY-508 R5, contract C-R14-1): both catalogs are passed on as
    // the engine wrote them, so every row keeps its shape, group and order; the page lays the settings
    // out from those three and keeps no grouping of its own.
    if (request.method === "GET" && pathname === officialStorybookRead) {
      // The published index omits CORS headers. Only this fixed public URL is read here.
      try {
        const upstream = await fetch(officialStorybookIndex, {
          headers: { accept: "application/json" },
          credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
          signal: AbortSignal.timeout(7000),
        });
        if (!upstream.ok) {
          await upstream.body?.cancel();
          send(response, 502, { ok: false, reasonCode: "DESIGN_AUTHORITY_HTTP_FAILED", upstreamStatus: upstream.status });
          return;
        }
        const summary = summarizeStorybookIndex(await readJsonBody(upstream.body), officialStorybookIndex);
        send(response, 200, { ok: true, reasonCode: "DESIGN_AUTHORITY_INDEX_READY", ...summary });
      } catch (error) {
        send(response, 502, { ok: false, reasonCode: error?.message === "DESIGN_AUTHORITY_INDEX_INVALID" ? error.message : "DESIGN_AUTHORITY_READ_FAILED" });
      }
      return;
    }
    if (request.method === "GET" && pathname === "/api/settings") {
      send(response, 200, await settingsCatalog());
      return;
    }
    // INIT-056's policy belongs to the engine on this device and is partitioned by host. It has no
    // selected-project scope; the source projection still reports any legacy project records.
    if (request.method === "GET" && pathname === "/api/model-policy") {
      const result = await cliResult(["engine-model-policy-catalog", ...(url.searchParams.has("host") ? ["--host", url.searchParams.get("host")] : [])]);
      send(response, result.ok ? 200 : 409, result.body);
      return;
    }
    if (request.method === "POST" && pathname === "/api/configuration-scope") {
      if (activeTargetWrites > 0) { send(response, 409, { ok: false, reasonCode: "PORTAL_CONFIGURATION_WRITE_PENDING" }); return; }
      targetSelectionRequestSequence += 1;
      const epoch = ++selectionEpoch;
      const library = currentLibrary();
      const body = await readJsonBody(request);
      const projectId = body.projectId === null ? null : String(body.projectId ?? "");
      const available = await settingsCatalog(library);
      if (projectId !== null && !available.projects.some((entry) => entry.id === projectId)) { send(response, 404, { ok: false, reasonCode: "PORTAL_PROJECT_SCOPE_UNKNOWN" }); return; }
      const target = { ...library, configurationProjectId: projectId, name: available.projects.find(entry => entry.id === projectId)?.name ?? library.name };
      const catalog = projectId === library.configurationProjectId ? available : await settingsCatalog(target);
      if (activeTargetWrites > 0 || epoch !== selectionEpoch || selectedLibrary.libraryId !== library.libraryId) { send(response, 409, { ok: false, reasonCode: "PORTAL_CONFIGURATION_TARGET_CHANGED" }); return; }
      selectedConfigurationProjectId = projectId;
      // The answer is served for the target it selects (TCRN-CROSS-INIT-053 R46 I05).
      Object.assign(requestContext.getStore(), { library: target, epoch: selectionEpoch });
      const binding = proseBinding();
      send(response, 200, { ok: true, reasonCode: "PORTAL_CONFIGURATION_SCOPE_SELECTED", epoch: selectionEpoch, projectId, library: publicLibrary(target), settings: catalog, proseRoot: currentProseRoot(), outputBindingStatus: binding.status, ...(binding.status === "ambiguous" ? { candidates: binding.candidates } : {}) });
      return;
    }
    if (request.method === "GET" && pathname === "/api/rules") {
      const result = await rulesProjection();
      send(response, result.ok ? 200 : 502, result);
      return;
    }
    // Device-scoped read only. The root is an explicit server startup argument, never a
    // browser path or a scan of arbitrary home directories. No restore/upload routes exist.
    if (request.method === "GET" && pathname === "/api/config-backups") {
      const root = argument("config-backup-root", null);
      if (root !== null && (!isAbsolute(root) || resolve(root) !== root)) {
        send(response, 400, { reasonCode: "CONFIG_BACKUP_ROOT_INVALID" });
        return;
      }
      send(response, 200, await cli(["config-backup-list", "--at", new Date().toISOString(), ...(root === null ? [] : ["--root", root])]));
      return;
    }
    if (request.method === "GET" && pathname === "/api/machine-settings") {
      send(response, 200, (await machineSettings()) ?? { reasonCode: "MACHINE_SETTINGS_UNAVAILABLE", settings: [] });
      return;
    }
    if (request.method === "GET" && pathname === "/api/managed-output") {
      const projectPath = url.searchParams.get("projectPath");
      if (projectPath !== null) {
        const library = currentLibrary();
        const entries = await readLibraryCatalog();
        if (!entries.some((entry) => entry.libraryId === library.libraryId && entry.projectPath === projectPath)) {
          send(response, 400, { ok: false, reasonCode: "PORTAL_LIBRARY_REGISTRATION_INVALID" });
          return;
        }
        send(response, 200, { ok: true, reasonCode: "PORTAL_MANAGED_OUTPUT_PREVIEW_READY", projectPath,
          ...await managedOutputPathStatus(projectPath) });
        return;
      }
      const result = await managedOutputProjection();
      send(response, result.ok ? 200 : 409, result);
      return;
    }
    if (request.method === "POST" && pathname === "/api/managed-output") {
      const library = currentLibrary();
      const body = await readJsonBody(request);
      if (activeTargetWrites > 0) { send(response, 409, { ok: false, reasonCode: "PORTAL_CONFIGURATION_WRITE_PENDING" }); return; }
      activeTargetWrites += 1;
      try {
        const entries = await readLibraryCatalog();
        const candidate = entries.find((entry) => entry.libraryId === library.libraryId && entry.projectPath === body.projectPath);
        const existing = await managedOutputProjection(library);
        if (!existing.ok) { send(response, 409, existing); return; }
        if (requestContext.getStore()?.epoch !== selectionEpoch || existing.projectPath !== body.expectedProjectPath) {
          send(response, 409, { ok: false, reasonCode: "PORTAL_CONFIGURATION_TARGET_CHANGED" }); return;
        }
        if (!candidate) { send(response, 400, { ok: false, reasonCode: "PORTAL_LIBRARY_REGISTRATION_INVALID" }); return; }
        const result = await cliResult(["machine-settings-set", "--key", "agents.projectRoot", "--value", candidate.projectPath, "--at", nextOccurredAt()], ATELIER_SURFACE);
        const readback = result.ok ? await managedOutputProjection(library) : null;
        send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok, readback });
      } finally {
        activeTargetWrites -= 1;
      }
      return;
    }
    if (["POST", "DELETE"].includes(request.method) && pathname === "/api/project-bindings") {
      const library = currentLibrary();
      const body = await readJsonBody(request);
      if (library.configurationProjectId === null || library.chain?.role === "coordination") { send(response, 409, { ok: false, reasonCode: "PORTAL_PROJECT_BINDING_UNCONFIGURED" }); return; }
      const remove = request.method === "DELETE";
      const result = await governedWrite(common => [remove ? "project-bindings-remove" : "project-bindings-set", ...common, "--key", String(body.key), ...(remove ? [] : ["--value", JSON.stringify(body.value)])], ATELIER_SURFACE, library);
      send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok }); return;
    }
    if (request.method === "GET" && pathname === "/api/project-targets") {
      // A target carries the project's own name or null, never an English stand-in: the page names an
      // unnamed project in the reader's language (TCRN-CROSS-INIT-053 R45 U14).
      const { entries, current, status } = await refreshLibraryCatalog();
      if (!current || !status.ok) { send(response, 409, { ok: false, reasonCode: status.reasonCode }); return; }
      const choices = new Map();
      for (const { libraryId, projectId, name, targetRole, libraryPath } of entries) {
        if (!projectId) continue;
        const key = JSON.stringify([libraryId, projectId]);
        const previous = choices.get(key);
        const role = previous && (previous.libraryPath !== libraryPath || previous.role !== targetRole) ? null : targetRole;
        choices.set(key, { libraryPath, role, target: { libraryId, projectId, name: name ?? null } });
      }
      const targets = [], excluded = [];
      for (const { role, target } of choices.values()) {
        if (role === "project") targets.push(target);
        else excluded.push({ ...target, role });
      }
      send(response, 200, { targets, excluded }); return;
    }
    // INIT068: these are transport adapters, not a second content/template authority.
    if (request.method === "GET" && pathname === "/api/work/draft") {
      const result = await cliResult(["work-draft", "--workspace", currentLibrary().libraryPath,
        "--project-id", url.searchParams.get("projectId") ?? "", "--kind", url.searchParams.get("kind") ?? "Story",
        ...["parentId", "variant"].flatMap(key => url.searchParams.get(key) ? [key === "parentId" ? "--parent-id" : "--variant", url.searchParams.get(key)] : [])]);
      send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok }); return;
    }
    if (request.method === "GET" && ["/api/work/content", "/api/work/content-context"].includes(pathname)) {
      const segmented = pathname.endsWith("content-context");
      const result = await cliResult([segmented ? "work-content-context" : "work-show", "--workspace", currentLibrary().libraryPath,
        "--id", url.searchParams.get("id") ?? "",
        ...(segmented ? ["offset", "limit", "digest"].flatMap(key => url.searchParams.has(key) ? ["--" + key, url.searchParams.get(key)] : []) : [])]);
      send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok }); return;
    }
    if (request.method === "POST" && pathname === "/api/work/content") {
      const selected = currentLibrary();
      const body = await readJsonBody(request);
      if (body.content === null || typeof body.content !== "object" || Array.isArray(body.content)) {
        send(response, 400, { ok: false, reasonCode: "WORK_CONTENT_INVALID" }); return;
      }
      const result = await governedWrite(common => body.id
        ? ["work-annotate", ...common, "--id", String(body.id), "--expected-revision", String(body.revision), "--content", JSON.stringify(body.content)]
        : ["work-create", ...common, "--project-id", String(body.projectId ?? ""), "--kind", String(body.kind ?? ""),
          "--external-key", String(body.externalKey ?? ""), "--title", String(body.title ?? ""),
          ...(body.involvedProjects === undefined ? [] : ["--involved-projects", JSON.stringify(body.involvedProjects)]),
          ...(body.parentId ? ["--parent-id", String(body.parentId)] : []), ...(body.templateReceipt ? ["--template-receipt", JSON.stringify(body.templateReceipt)] : []), "--content", JSON.stringify(body.content)],
        {}, { ...selected, configurationProjectId: null });
      send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok }); return;
    }
    if (request.method === "GET" && pathname === "/api/work/project-context") {
      const result = await cliResult(["work-project-context", "--workspace", currentLibrary().libraryPath, "--id", url.searchParams.get("id") ?? ""]);
      send(response, result.ok ? 200 : 409, result.body); return;
    }
    if (request.method === "POST" && pathname === "/api/work/involved-projects") {
      const selected = currentLibrary();
      const body = await readJsonBody(request);
      const result = await governedWrite(common => ["work-annotate", ...common, "--id", String(body.id ?? ""), "--expected-revision", String(body.revision), "--involved-projects", JSON.stringify(body.involvedProjects)], {}, { ...selected, configurationProjectId: null });
      send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok }); return;
    }
    if (request.method === "POST" && pathname === "/api/work/validation") {
      const selected = currentLibrary();
      const body = await readJsonBody(request);
      if (typeof body.id !== "string" || !["validated", "active"].includes(body.status) ||
          !Number.isSafeInteger(body.revision) || body.revision < 1 ||
          (body.summary !== undefined && typeof body.summary !== "string")) {
        send(response, 400, { ok: false, reasonCode: "CLI_ARGUMENT_MALFORMED" }); return;
      }
      let revision = body.revision;
      let evidenceReceipt = null;
      if (body.status === "validated") {
        const current = await cliResult(["work-show", "--workspace", selected.libraryPath, "--id", body.id]);
        if (!current.ok) { send(response, 409, { ...current.body, ok: false }); return; }
        const record = current.body.record;
        const content = current.body.content;
        if (!record || record.revision !== body.revision) {
          send(response, 409, { ok: false, reasonCode: "WORKSPACE_INPUT_INVALID", error: "work revision changed; reload before saving" }); return;
        }
        const candidate = content?.completion?.codeVersion;
        const ownerVisual = Array.isArray(content?.evidence) ? content.evidence.filter((entry) => entry.kind === "owner-visual") : [];
        if (ownerVisual.length > 0) {
          const supplied = Array.isArray(body.evidence) ? body.evidence : [];
          const latestAcceptance = new Map((content.acceptance ?? []).map((entry) => [entry.id, entry]));
          const problemIds = [];
          const prepared = [];
          for (const entry of supplied) {
            const acceptance = latestAcceptance.get(entry?.acceptanceId);
            const ref = acceptance?.requirement;
            const matchingStub = ownerVisual.find((stub) => stub.acceptanceId === entry?.acceptanceId);
            const valid = acceptance && matchingStub && candidate &&
              entry.kind === "owner-visual" && entry.outcome === "satisfied" &&
              entry.acceptanceVersion === acceptance.version && entry.codeVersion === candidate &&
              entry.requirement?.workId === ref.workId && entry.requirement?.requirementId === ref.requirementId && entry.requirement?.version === ref.version &&
              typeof entry.locator === "string" && entry.locator.trim() !== "" &&
              typeof entry.actual === "string" && entry.actual.trim() !== "" &&
              !/^(?:pass(?:ed)?|ok|success)$/iu.test(entry.actual.trim());
            if (!valid) { problemIds.push(String(entry?.acceptanceId ?? "unknown")); continue; }
            const { meaningDigest: _ignored, ...observation } = entry;
            prepared.push(observation);
          }
          for (const stub of ownerVisual) {
            const acceptance = latestAcceptance.get(stub.acceptanceId);
            const alreadyVerified = acceptance && stub.outcome === "satisfied" && stub.codeVersion === candidate &&
              stub.acceptanceVersion === acceptance.version && stub.requirement?.workId === acceptance.requirement.workId &&
              stub.requirement?.requirementId === acceptance.requirement.requirementId && stub.requirement?.version === acceptance.requirement.version &&
              typeof stub.locator === "string" && stub.locator.trim() !== "" && typeof stub.actual === "string" && stub.actual.trim() !== "";
            if (!alreadyVerified && !prepared.some((entry) => entry.acceptanceId === stub.acceptanceId)) problemIds.push(stub.acceptanceId);
          }
          if (problemIds.length > 0) {
            send(response, 409, { ok: false, reasonCode: "WORK_CONTENT_INCOMPLETE", evidence: { problems: [...new Set(problemIds)].map((acceptanceId) => `acceptance:${acceptanceId}:owner-visual:evidence:missing-or-invalid`), candidate: candidate ?? null } }); return;
          }
          if (prepared.length > 0) {
            const byAcceptance = new Map(prepared.map((entry) => [entry.acceptanceId, entry]));
            const nextContent = { ...content, evidence: content.evidence.map((entry) => byAcceptance.get(entry.acceptanceId) ?? entry) };
            const saved = await governedWrite(common => ["work-annotate", ...common, "--id", body.id,
              "--expected-revision", String(body.revision), "--content", JSON.stringify(nextContent)], {}, { ...selected, configurationProjectId: null });
            if (!saved.ok) { send(response, 409, { ...saved.body, ok: false }); return; }
            const readback = await cliResult(["work-show", "--workspace", selected.libraryPath, "--id", body.id]);
            if (!readback.ok) { send(response, 409, { ...readback.body, ok: false, evidence: { persisted: true, revision: null } }); return; }
            const updated = readback.body;
            const readbackEvidence = prepared.map((entry) => updated.content?.evidence?.find((stored) => stored.acceptanceId === entry.acceptanceId && stored.acceptanceVersion === entry.acceptanceVersion && stored.codeVersion === entry.codeVersion && stored.kind === "owner-visual" && stored.outcome === "satisfied" && stored.meaningDigest));
            const verified = readbackEvidence.every((stored) => stored !== undefined);
            if (!verified) { send(response, 409, { ok: false, reasonCode: "PORTAL_VALIDATION_EVIDENCE_READBACK_FAILED", evidence: { persisted: true, revision: updated.record?.revision ?? null } }); return; }
            revision = updated.record.revision;
            evidenceReceipt = { persisted: true, revision, candidate, acceptanceIds: prepared.map((entry) => entry.acceptanceId), readback: readbackEvidence };
          }
        }
      }
      const beforeRead = await cliResult(["work-show", "--workspace", selected.libraryPath, "--id", body.id]);
      if (!beforeRead.ok) { send(response, 409, { ...beforeRead.body, ok: false }); return; }
      const beforeRecord = beforeRead.body.record;
      if (!beforeRecord || beforeRecord.revision !== revision) {
        send(response, 409, { ok: false, reasonCode: "WORKSPACE_INPUT_INVALID", error: "work revision changed; reload before saving" }); return;
      }
      const result = await governedWrite(common => ["work-transition", ...common,
        "--id", body.id, "--status", body.status, "--expected-revision", String(revision),
        ...(body.summary === undefined ? [] : ["--summary", body.summary]),
      ], ATELIER_SURFACE, { ...selected, configurationProjectId: null });
      let atelierReceipt = null;
      if (result.ok && result.body.record?.id === body.id) {
        const events = await cliResult(["event-list", "--workspace", selected.libraryPath, "--limit", "64", "--newest-first", "true"]);
        const transitionEvent = events.ok && Array.isArray(events.body?.records)
          ? events.body.records.find((event) => ["work.updated", "work.annotated"].includes(event.payload?.operation) &&
            event.payload?.record?.id === body.id && event.payload?.record?.revision === result.body.record.revision)
          : null;
        if (transitionEvent) {
          const engineReceipt = result.body;
          atelierReceipt = {
            schemaVersion: "atelier.activity-receipt.v1",
            reasonCode: engineReceipt.reasonCode ?? null,
            receiptDigest: createHash("sha256").update(canonicalJson(engineReceipt), "utf8").digest("hex"),
            workspaceId: engineReceipt.workspaceId ?? selected.libraryId,
            actorId: typeof transitionEvent.payload.actor === "string" ? transitionEvent.payload.actor
              : typeof transitionEvent.payload.actorId === "string" ? transitionEvent.payload.actorId : ACTOR,
            actorSource: typeof transitionEvent.payload.actor === "string" || typeof transitionEvent.payload.actorId === "string"
              ? "engine-event" : "portal-invocation-context",
            surface: ATELIER_SURFACE.EINZBERN_SURFACE,
            surfaceSource: "portal-write-context",
            operation: transitionEvent.payload.operation,
            event: {
              id: transitionEvent.id,
              eventHash: transitionEvent.eventHash,
              payloadHash: transitionEvent.payloadHash,
              priorHash: transitionEvent.priorHash,
              streamId: transitionEvent.streamId,
              sequence: transitionEvent.sequence,
              occurredAt: transitionEvent.occurredAt,
            },
            before: { id: beforeRecord.id, revision: beforeRecord.revision, status: beforeRecord.status, title: beforeRecord.title ?? null },
            after: { id: transitionEvent.payload.record.id, revision: transitionEvent.payload.record.revision,
              status: engineReceipt.record.status, title: transitionEvent.payload.record.title ?? null },
            engineReceipt,
          };
          await rememberActivityReceipt(selected.libraryId, atelierReceipt, transitionEvent);
        }
      }
      send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok,
        ...(evidenceReceipt === null ? {} : { evidence: evidenceReceipt }),
        ...(atelierReceipt === null ? {} : { atelierReceipt }) }); return;
    }
    // TCRN-CROSS-STORY-528 (MIN-256; TCRN-CROSS-SUB-459): Atelier releases a work item's lease by
    // force, another actor's running one included: work-release --force true, which runs for Atelier
    // only, written as TCRN_PORTAL_ACTOR. Atelier's own writes are held by a lease like any other
    // actor's, so this is how it frees an item (MIN-256 R1 Q7). A lease is scoped to its work item's
    // project, so the release names no configuration scope.
    if (request.method === "POST" && pathname === "/api/work/lease-release") {
      const selected = currentLibrary();
      const body = await readJsonBody(request);
      const result = await governedWrite(common => ["work-release", ...common, "--id", String(body.id ?? ""), "--force", "true"], ATELIER_SURFACE, { ...selected, configurationProjectId: null });
      send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok }); return;
    }
    if (request.method === "GET" && pathname === "/api/work") {
      send(response, 200, await workProjection());
      return;
    }
    if (request.method === "GET" && pathname === "/api/activity") {
      const selected = currentLibrary();
      // A second Atelier process can save receipts while this one stays open.
      const receipts = await readActivityReceipts(selected.libraryId).catch(() => new Map());
      if (url.searchParams.get("mine") === "true") {
        const rawOffset = url.searchParams.get("offset") ?? "0";
        const offset = Number(rawOffset);
        if (!Number.isSafeInteger(offset) || offset < 0) {
          send(response, 400, { ok: false, reasonCode: "CLI_ARGUMENT_MALFORMED", flag: "offset" });
          return;
        }
        const id = url.searchParams.get("id")?.trim() || null;
        const mine = await mineActivityProjection(selected, receipts, { offset, query: url.searchParams.get("q") ?? "", id });
        if (id !== null && mine.ok && mine.body.record === null) {
          send(response, 404, { ok: false, reasonCode: "PORTAL_ACTIVITY_NOT_FOUND" }); return;
        }
        send(response, mine.ok ? 200 : 409, mine.body);
        return;
      }
      const args = ["event-list", "--workspace", selected.libraryPath, "--limit", "24", "--newest-first", "true"];
      const search = url.searchParams.get("q");
      if (search?.trim()) args.push("--search", search);
      const offset = url.searchParams.get("offset");
      if (offset !== null) args.push("--offset", offset);
      const result = await cliResult(args);
      const records = Array.isArray(result.body?.records) ? result.body.records.map((event) => {
        const atelierReceipt = receipts.get(event.eventHash)?.receipt ?? null;
        return atelierReceipt === null ? event : { ...event, atelierReceipt };
      }) : result.body?.records;
      send(response, result.ok ? 200 : 409, { ...result.body, ...(Array.isArray(records) ? { records } : {}), ok: result.ok });
      return;
    }
    if (request.method === "GET" && pathname === "/api/minutes/detail") {
      const selected = currentLibrary();
      const id = url.searchParams.get("id")?.trim() ?? "";
      if (!id) { send(response, 400, { ok: false, reasonCode: "CLI_ARGUMENT_MALFORMED", flag: "id" }); return; }
      const result = await cliResult(["minutes-show", "--workspace", selected.libraryPath, "--id", id, "--status", "all"]);
      if (result.ok && (result.body?.workspaceId !== selected.libraryId || result.body?.record?.id !== id)) {
        send(response, 409, { ok: false, reasonCode: "PORTAL_MINUTES_READ_FAILED" }); return;
      }
      if (result.ok && selected.configurationProjectId && result.body.record.projectId !== selected.configurationProjectId) {
        send(response, 404, { ok: false, reasonCode: "MINUTES_NOT_FOUND" }); return;
      }
      send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok });
      return;
    }
    if (request.method === "GET" && pathname === "/api/minutes") {
      const selected = currentLibrary();
      const query = url.searchParams.get("q")?.trim();
      const status = url.searchParams.get("status");
      const offset = url.searchParams.get("offset");
      if (query) {
        const pageOffset = offset === null ? 0 : Number(offset);
        if (!Number.isSafeInteger(pageOffset) || pageOffset < 0) {
          send(response, 400, { ok: false, reasonCode: "CLI_ARGUMENT_MALFORMED", flag: "offset" });
          return;
        }
        const result = await minutesSearchProjection(selected, { query, status, offset: pageOffset });
        send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok });
        return;
      }
      const args = ["minutes-list", "--workspace", selected.libraryPath, "--limit", "24", ...scopeArguments(selected)];
      if (status !== null) args.push("--status", status);
      if (offset !== null) args.push("--offset", offset);
      const result = await cliResult(args);
      send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok });
      return;
    }
    if (request.method === "GET" && pathname === "/api/pending-actions") {
      const selected = currentLibrary();
      const result = await pendingActionsProjection(selected);
      send(response, result.ok ? 200 : 409, result);
      return;
    }
    if (request.method === "GET" && pathname === "/api/knowledge") {
      const status = url.searchParams.get("status") ?? "valid";
      if (!KNOWLEDGE_STATUSES.includes(status)) { send(response, 400, { ok: false, reasonCode: "PORTAL_KNOWLEDGE_STATUS_INVALID", status }); return; }
      send(response, 200, await knowledgeProjection(status, CLI === BUNDLED_CLI));
      return;
    }
    if (request.method === "GET" && pathname === "/api/knowledge/body") {
      const result = await knowledgeBody(url.searchParams.get("id") ?? "");
      send(response, result.ok ? 200 : 409, result.body);
      return;
    }
    if (request.method === "POST" && pathname === "/api/recall/preview") {
      const selected = currentLibrary();
      const body = await readJsonBody(request);
      if (typeof body?.query !== "string" || body.query.trim() === "" || !body.query.isWellFormed() || body.query.includes("\0")) {
        send(response, 400, { ok: false, reasonCode: "PORTAL_RECALL_QUERY_INVALID" });
        return;
      }
      const at = readInstant();
      const common = ["recall", "--workspace", selected.libraryPath, "--at", at,
        "--query", body.query,
        ...(selected.configurationProjectId === null || selected.configurationProjectId === undefined ? [] : ["--project-id", selected.configurationProjectId])];
      const [preview, injected] = await Promise.all([
        cliResult([...common, "--view", "preview"]),
        cliResult(common),
      ]);
      const failed = [preview, injected].find((result) => !result.ok);
      if (failed) { send(response, 409, { ...failed.body, ok: false }); return; }
      const sameSnapshot = preview.body.workspaceId === injected.body.workspaceId &&
        preview.body.version === injected.body.version && preview.body.headEventHash === injected.body.headEventHash &&
        preview.body.workspaceId === selected.libraryId;
      if (!sameSnapshot || !Array.isArray(injected.body.context) || !Number.isSafeInteger(injected.body.perPromptBytes)) {
        send(response, 409, { ok: false, reasonCode: "PORTAL_RECALL_SNAPSHOT_CHANGED", workspaceId: selected.libraryId });
        return;
      }
      send(response, 200, { ...preview.body, ok: true,
        perPromptBytes: injected.body.perPromptBytes,
        injectedBytes: Buffer.byteLength(injected.body.context.join("\n"), "utf8"),
        injectionNeeded: injected.body.context.length > 0,
        injectionReasonCode: injected.body.reasonCode });
      return;
    }
    if (request.method === "GET" && pathname === "/api/vocabulary") {
      send(response, 200, await vocabulary());
      return;
    }
    if (request.method === "GET" && pathname === "/api/commands") {
      send(response, 200, await commands());
      return;
    }
    if (request.method === "GET" && pathname === "/api/rules/resolve") {
      const section = url.searchParams.get("section");
      if (!section) { send(response, 400, { ok: false, reasonCode: "PORTAL_RULE_RESOLUTION_INVALID" }); return; }
      const compatibility = await proposalEngineCompatibility(true);
      if (!compatibility.ok) { send(response, 409, compatibility.body); return; }
      const target = await ruleOutputProject(currentLibrary());
      if (!target.ok) { send(response, 409, target.body); return; }
      const result = await cliResult(["rule-resolve", "--section", section, "--action", "overwrite",
        "--preview", "true", "--project", target.projectPath, "--at", new Date().toISOString()]);
      send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok });
      return;
    }
    if (request.method === "POST" && pathname === "/api/rules/resolve") {
      const body = await readJsonBody(request);
      const section = String(body.section ?? "");
      const action = String(body.action ?? "");
      if (!["overwrite", "keep", "unmanage"].includes(action)
        || (body.expectedPreview !== undefined && (typeof body.expectedPreview !== "string" || !/^[0-9a-f]{64}$/u.test(body.expectedPreview)))) {
        send(response, 400, { ok: false, reasonCode: "PORTAL_RULE_RESOLUTION_INVALID", section, action });
        return;
      }
      const result = await projectWrite((common) => [
        "rule-resolve",
        "--section", section,
        "--action", action,
        ...(body.expectedPreview === undefined ? [] : ["--expected-preview", body.expectedPreview]),
        ...(body.force === true ? ["--force", "true"] : []),
        ...common,
      ], ATELIER_SURFACE, currentLibrary(), true);
      const payload = { ...result.body, ok: result.ok };
      if (result.ok) {
        const latest = await rulesProjection();
        payload.rules = latest.rules ?? [];
        payload.pending = latest.pending ?? [];
      }
      send(response, result.ok ? 200 : 409, payload);
      return;
    }
    if (request.method === "POST" && pathname === "/api/rules/reorder") {
      const body = await readJsonBody(request);
      if (!Array.isArray(body.orders) || body.orders.length === 0 || body.orders.length > RUNTIME_CAPACITY.arrayEntries ||
          body.orders.some((entry) => entry === null || typeof entry !== "object" || Array.isArray(entry) ||
            typeof entry.id !== "string" || !Number.isSafeInteger(entry.expectedOrder) || entry.expectedOrder < 1 ||
            !Number.isSafeInteger(entry.order) || entry.order < 1)) {
        send(response, 400, { ok: false, reasonCode: "PORTAL_RULE_ORDER_INVALID" });
        return;
      }
      const selected = currentLibrary();
      const result = await projectWrite((common) => [
        "rules-reorder", "--orders", JSON.stringify(body.orders),
        ...common,
      ], ATELIER_SURFACE, selected, true);
      const payload = { ...result.body, ok: result.ok };
      if (result.ok) {
        const latest = await rulesProjection();
        payload.rules = latest.rules ?? [];
        payload.pending = latest.pending ?? [];
      }
      send(response, result.ok ? 200 : 409, payload);
      return;
    }
    const ruleRoute = /^\/api\/rules\/([^/]+)$/u.exec(pathname);
    if (request.method === "POST" && ruleRoute !== null) {
      const selected = currentLibrary();
      const body = await readJsonBody(request);
      const id = decodeURIComponent(ruleRoute[1]);
      const action = String(body.action ?? "");
      if (!["create", "update", "enable", "disable"].includes(action)) {
        send(response, 400, { ok: false, reasonCode: "PORTAL_RULE_ACTION_INVALID", id, action });
        return;
      }
      const editsDefinition = action === "create" || action === "update";
      if (editsDefinition && [body.title, body.body].some(value => value !== undefined && typeof value !== "string")) {
        send(response, 400, { ok: false, reasonCode: "PORTAL_RULE_ACTION_INVALID", id, action });
        return;
      }
      // TCRN-CROSS-SUB-410 (STORY-508 R7): an enable carries the rule's order when one is given; the
      // engine places the rule's section by it and keeps it through a later disable. Both run for
      // Atelier (TCRN-CROSS-SUB-422).
      const result = await projectWrite((common) => [
        `rule-${action}`,
        "--id", id,
        ...(action === "disable" && body.force === true ? ["--force", "true"] : []),
        ...(action === "disable" ? [] : orderArguments(body.order)),
        ...(editsDefinition && body.title !== undefined ? [`--title=${body.title}`] : []),
        ...(editsDefinition && body.body !== undefined ? [`--body=${body.body}`] : []),
        ...common,
      ], ATELIER_SURFACE, selected, true);
      const payload = { ...result.body, ok: result.ok };
      if (result.ok) {
        const latest = await rulesProjection();
        payload.rules = latest.rules ?? [];
        payload.pending = latest.pending ?? [];
      }
      send(response, result.ok ? 200 : 409, payload);
      return;
    }
    if (request.method === "GET" && pathname === "/api/status") {
      const selected = currentLibrary();
      // Doctor's device-stream check briefly probes the selected library, so let it finish before status reads that library.
      const doctor = await cliResult(["doctor", "--project", selected.projectPath]);
      const status = await cliResult(["status", "--workspace", selected.libraryPath]);
      const body = status.body ?? {};
      const doctorBody = doctor.body ?? {};
      const checks = Array.isArray(doctorBody.checks) ? doctorBody.checks : [];
      const failedCheck = checks.find((check) => check?.ok === false && typeof check?.reasonCode === "string");
      const ready = doctor.ok && doctorBody.ok === true && checks.length === 8 && checks.every((check) => check.ok === true) && status.ok;
      send(response, 200, {
        ok: ready,
        reasonCode: ready ? "PORTAL_STATUS_READY" : "PORTAL_STATUS_DEGRADED",
        doctorReasonCode: failedCheck?.reasonCode ?? doctorBody.reasonCode ?? "PORTAL_DOCTOR_FAILED",
        workspaceId: body.workspaceId ?? null,
        version: body.version ?? null,
        headEventHash: body.headEventHash ?? null,
        eventCount: body.version ?? null,
        engineVersion: body.engineVersion ?? null,
        checks,
        library: {
          versionVector: body.versionVector ?? null,
          streams: Array.isArray(body.streams) ? body.streams : null,
          rejectedEventCount: body.rejectedEventCount ?? null,
          configProjection: body.configProjection ?? null,
        },
      });
      return;
    }
    if (request.method === "GET" && pathname === "/api/libraries") {
      const catalogRead = await refreshLibraryCatalog();
      const libraries = catalogRead.entries;
      const catalogStatus = catalogRead.status;
      send(response, 200, {
        ok: true,
        reasonCode: catalogStatus.ok ? "PORTAL_LIBRARIES_READY" : "PORTAL_LIBRARY_CATALOG_STALE",
        catalogStatus,
        libraries: libraries.map(publicLibrary),
        selected: catalogRead.selected === null ? null : publicLibrary(catalogRead.selected),
        epoch: catalogRead.epoch,
        proseRoot: catalogRead.selected === null ? null : currentProseRoot(catalogRead.selected, libraries),
        paths: await registryPaths(libraries),
      });
      return;
    }
    // TCRN-CROSS-STORY-541 GWT3 (MIN-258 D3; TCRN-CROSS-SUB-513): the Library tab takes an entry out of this
    // device's registry as library-unregister does: its plan first, and the removal once the page confirms it
    // (--yes true), which copies registry.json into the device's backups first. The command takes the registry
    // lock itself and names no library, so it runs outside the governed write of the selection, whose registry
    // lock it would wait on. The selected entry is refused: the page's every later read and write would be.
    if (request.method === "POST" && pathname === "/api/libraries/register") {
      const selected = currentLibrary();
      const body = await readJsonBody(request);
      if (typeof body.projectPath !== "string" || !isAbsolute(body.projectPath) || typeof body.projectId !== "string") {
        send(response, 400, { ok: false, reasonCode: "PORTAL_LIBRARY_REGISTRATION_INVALID" }); return;
      }
      const projectDirectory = await stat(body.projectPath).catch(() => null);
      if (!projectDirectory) {
        send(response, 404, { ok: false, reasonCode: "PORTAL_PROJECT_PATH_NOT_FOUND", projectPath: body.projectPath }); return;
      }
      if (!projectDirectory.isDirectory()) {
        send(response, 400, { ok: false, reasonCode: "PORTAL_PROJECT_PATH_NOT_DIRECTORY", projectPath: body.projectPath }); return;
      }
      activeTargetWrites += 1;
      try {
        const available = await settingsCatalog(selected);
        if (requestContext.getStore()?.epoch !== selectionEpoch || selectedLibrary.libraryId !== selected.libraryId) {
          send(response, 409, { ok: false, reasonCode: "PORTAL_CONFIGURATION_TARGET_CHANGED" }); return;
        }
        if (!available.projects?.some((project) => project.id === body.projectId)) {
          send(response, 404, { ok: false, reasonCode: "PORTAL_PROJECT_SCOPE_UNKNOWN" }); return;
        }
        const result = await cliResult(["library-register", "--project", body.projectPath, "--library", selected.libraryPath,
          "--project-id", body.projectId, "--at", nextOccurredAt()], ATELIER_SURFACE);
        if (result.ok) await refreshLibraryCatalog();
        send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok });
      } finally {
        activeTargetWrites -= 1;
      }
      return;
    }
    if (request.method === "POST" && pathname === "/api/libraries/unregister") {
      const body = await readJsonBody(request);
      const projectPath = String(body.projectPath ?? "");
      const confirmed = body.confirm === true;
      if (projectPath === currentLibrary().projectPath) { send(response, 409, { ok: false, reasonCode: "PORTAL_LIBRARY_UNREGISTER_SELECTED", projectPath }); return; }
      const result = await cliResult(["library-unregister", "--project", projectPath, "--at", nextOccurredAt(), ...(confirmed ? ["--yes", "true"] : [])], ATELIER_SURFACE);
      const catalogRead = result.ok && confirmed ? await refreshLibraryCatalog() : null;
      const libraries = catalogRead?.entries ?? libraryCatalog;
      const catalogStatus = catalogRead?.status ?? libraryCatalogStatus;
      send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok, confirmed, catalogStatus, libraries: libraries.map(publicLibrary), paths: await registryPaths(libraries) });
      return;
    }
    // TCRN-CROSS-STORY-541 GWT2 (MIN-258 D3; TCRN-CROSS-SUB-513): the Library tab declares the selected library's
    // chain identity, its role and the coordination library it belongs to: chain-declare, which runs for Atelier
    // only (a model's run is refused, citing a decision or not), at the library level and written as
    // TCRN_PORTAL_ACTOR. The selection keeps its registration and takes the role the library now has.
    if (request.method === "POST" && pathname === "/api/chain-identity") {
      const selected = currentLibrary();
      const body = await readJsonBody(request);
      const result = await governedWrite((common) => ["chain-declare", ...common, "--role", String(body.role ?? ""), "--coordination-library-id", String(body.coordinationLibraryId ?? "")], ATELIER_SURFACE, { ...selected, configurationProjectId: null });
      if (!result.ok) { send(response, 409, { ...result.body, ok: false }); return; }
      const catalogRead = await refreshLibraryCatalog();
      const declared = catalogRead.current && catalogRead.status.ok
        ? catalogRead.entries.find((entry) => entry.libraryId === selected.libraryId && entry.projectPath === selected.projectPath)
        : undefined;
      if (declared !== undefined && selectedLibrary.libraryId === selected.libraryId && selectedLibrary.projectPath === selected.projectPath) {
        selectedLibrary = { ...selectedLibrary, chain: declared.chain };
        const context = requestContext.getStore();
        context.library = { ...context.library, chain: declared.chain };
      }
      const catalogStatus = catalogRead.status;
      send(response, 200, { ...result.body, ok: true, catalogStatus, library: publicLibrary(currentLibrary()), libraries: catalogRead.entries.map(publicLibrary) });
      return;
    }
    // TCRN-CROSS-STORY-541 GWT2 (MIN-258 D3; TCRN-CROSS-SUB-513): the Gates page lists the gates a migration
    // carried over that still hold their work item back (work-gate-list), and the ones released through
    // work-gate-release with who, when and why; and it releases one: work-gate-release for Atelier, written as
    // TCRN_PORTAL_ACTOR, with the reason the page requires. A gate is the library's, so neither names a
    // configuration project.
    if (request.method === "GET" && pathname === "/api/migrated-gates") {
      const listing = ["work-gate-list", "--workspace", currentLibrary().libraryPath];
      const [holding, satisfied] = await Promise.all([cliResult(listing), cliResult([...listing, "--status", "satisfied"])]);
      if (!holding.ok || !satisfied.ok) { send(response, 502, { ...(holding.ok ? satisfied.body : holding.body), ok: false, gates: [], released: [] }); return; }
      send(response, 200, { ok: true, reasonCode: "PORTAL_MIGRATED_GATES_READY", gates: holding.body.records ?? [], released: (satisfied.body.records ?? []).filter((gate) => gate.extensions?.[GATE_RELEASE_ENTRY] !== undefined) });
      return;
    }
    if (request.method === "POST" && pathname === "/api/migrated-gates/release") {
      const selected = currentLibrary();
      const body = await readJsonBody(request);
      const id = String(body.id ?? "");
      const reason = typeof body.reason === "string" ? body.reason.trim() : "";
      const ticket = typeof body.ticket === "string" ? body.ticket.trim() : "";
      const impact = typeof body.impact === "string" ? body.impact.trim() : "";
      if (reason === "") { send(response, 400, { ok: false, reasonCode: "PORTAL_GATE_RELEASE_REASON_REQUIRED", id }); return; }

      let legacyUnlinkedGate = false;
      if (!ticket || !impact) {
        // Existing callers can still release a historical gate that has no affected work item.
        // Work-linked migration gates always require the same three fields at the API boundary.
        if (body.ticket === undefined && body.impact === undefined) {
          const listings = await Promise.all([
            cliResult(["work-gate-list", "--workspace", selected.libraryPath]),
            cliResult(["work-gate-list", "--workspace", selected.libraryPath, "--status", "satisfied"]),
          ]);
          legacyUnlinkedGate = listings.some((listing) => listing.ok
            && (listing.body.records ?? []).some((gate) => gate.id === id && gate.workId == null));
        }
        if (!legacyUnlinkedGate) {
          send(response, 400, { ok: false, reasonCode: "PORTAL_GATE_RELEASE_FIELDS_REQUIRED", id,
            missingFields: [!ticket && "ticket", !impact && "impact"].filter(Boolean) });
          return;
        }
      }

      const evidenceReason = ticket && impact
        ? `External ticket: ${JSON.stringify(ticket)}\nAffected work items: ${JSON.stringify(impact)}\nReason: ${JSON.stringify(reason)}`
        : reason;
      const result = await governedWrite((common) => ["work-gate-release", ...common, "--id", id, "--reason", evidenceReason], ATELIER_SURFACE, { ...selected, configurationProjectId: null });
      send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok });
      return;
    }
    // The switch reads the registry afresh, so a library registered after boot can be chosen and
    // one no longer registered cannot. Every later read and write goes to the chosen library.
    if (request.method === "POST" && pathname === "/api/library") {
      if (activeTargetWrites > 0) { send(response, 409, { ok: false, reasonCode: "PORTAL_CONFIGURATION_WRITE_PENDING" }); return; }
      const requestSequence = ++targetSelectionRequestSequence;
      selectionEpoch += 1;
      const body = await readJsonBody(request);
      const requested = String(body.library ?? body.projectPath ?? "");
      const catalogRead = await refreshLibraryCatalog();
      const catalog = catalogRead.entries;
      if (!catalogRead.current) {
        send(response, 409, { ok: false, reasonCode: "PORTAL_LIBRARY_CATALOG_SUPERSEDED", requestedLibrary: requested });
        return;
      }
      if (!catalogRead.status.ok) {
        send(response, 502, { ok: false, reasonCode: catalogRead.status.reasonCode, requestedLibrary: requested });
        return;
      }
      const matched = await matchLibrary(catalog, requested);
      if (!matched) { send(response, 404, { ok: false, reasonCode: "PORTAL_LIBRARY_UNKNOWN", requestedLibrary: requested }); return; }
      // Path matching may await realpath while another request confirms a newer registry snapshot.
      // Resolve the matched registration against that current snapshot before making it selectable.
      const confirmedCatalog = await refreshLibraryCatalog();
      if (!confirmedCatalog.current) { send(response, 409, { ok: false, reasonCode: "PORTAL_LIBRARY_CATALOG_SUPERSEDED", requestedLibrary: requested }); return; }
      if (!confirmedCatalog.status.ok) { send(response, 502, { ok: false, reasonCode: confirmedCatalog.status.reasonCode, requestedLibrary: requested }); return; }
      const next = confirmedCatalog.entries.find((entry) => entry.libraryId === matched.libraryId && entry.libraryPath === matched.libraryPath
        && entry.projectPath === matched.projectPath && (entry.projectId ?? null) === (matched.projectId ?? null));
      if (!next) { send(response, 409, { ok: false, reasonCode: "PORTAL_LIBRARY_CATALOG_SUPERSEDED", requestedLibrary: requested }); return; }
      const catalogEpoch = selectionEpoch;
      try { if (next.chain?.role !== "coordination") proseRootFor(next); } catch (error) {
        send(response, 409, { ok: false, reasonCode: error.reasonCode, ...error.detail });
        return;
      }
      if (activeTargetWrites > 0 || requestSequence !== targetSelectionRequestSequence || catalogEpoch !== selectionEpoch) { send(response, 409, { ok: false, reasonCode: "PORTAL_CONFIGURATION_TARGET_CHANGED" }); return; }
      selectedLibrary = next;
      selectedConfigurationProjectId = next.projectId ?? null;
      // The answer is served for the library it selects (I05), and names the prose root the reads and
      // writes of AGENTS.md use (I06).
      Object.assign(requestContext.getStore(), { library: { ...next, configurationProjectId: selectedConfigurationProjectId }, epoch: selectionEpoch });
      send(response, 200, { ok: true, reasonCode: "PORTAL_LIBRARY_SELECTED", epoch: selectionEpoch, library: publicLibrary(currentLibrary()), workspace: next.libraryPath, libraryName: libraryName(next), proseRoot: currentProseRoot() });
      return;
    }
    if (request.method === "POST" && pathname === "/api/settings") {
      // Bind the whole operation before awaiting the request body. A switch can
      // never redirect the mutation, managed prose render, or receipt readback.
      const library = currentLibrary();
      const body = await readJsonBody(request);
      if ((body.libraryId !== undefined && body.libraryId !== library.libraryId)
        || (body.libraryPath !== undefined && body.libraryPath !== library.libraryPath)
        || currentLibrary() !== library) {
        send(response, 409, { ok: false, reasonCode: "PORTAL_LIBRARY_CHANGED", library: publicLibrary(currentLibrary()) });
        return;
      }
      const key = String(body.key ?? "");
      const reset = body.reset === true;
      const value = String(body.value ?? "");
      const declaredScope = (await settingsCatalog(library)).settings.find((entry) => entry.key === key)?.scope;
      const writeTarget = declaredScope === "library" ? { ...library, configurationProjectId: null } : library;
      const result = reset ? await removeSetting(key, writeTarget) : await writeSetting(key, value, writeTarget);
      const libraryRule = key === "agents.sharedNavigation" || key === "agents.generation";
      const render = result.ok && (libraryRule || rendersSystemVariables(key, library)) ? await renderManagedAgents(library, libraryRule) : null;
      const collection = COLLECTION_KEYS.includes(key);
      const catalog = result.ok || collection ? await settingsCatalog(library) : null;
      const readback = result.ok ? catalog?.settings.find((entry) => entry.key === key) ?? null : null;
      const ok = result.ok && (render?.ok ?? true);
      const findings = !collection ? null
        : result.ok ? withheldCollectionFindings(key, render?.body, readback)
        : reset ? refusedRestoreFindings(key, result.body, catalog) : refusedCollectionFindings(key, value, result.body, catalog);
      send(response, ok ? 200 : 409, {
        ...result.body,
        ok,
        library: publicLibrary(library),
        ...(render === null ? {} : { render: render.body }),
        ...(!ok && result.ok && render !== null ? { mutation: result.body, reasonCode: render.body?.reasonCode ?? "PORTAL_SETTINGS_WRITE_PARTIAL" } : {}),
        readback,
        ...(findings === null ? {} : { findings }),
      });
      return;
    }
    if (request.method === "GET" && pathname === "/api/variables") {
      const result = await variablesCatalog();
      send(response, result.ok ? 200 : 502, { ...result.body, ok: result.ok });
      return;
    }
    if ((request.method === "POST" || request.method === "DELETE") && pathname === "/api/variables") {
      const body = await readJsonBody(request);
      const name = String(body.name ?? "");
      if (request.method === "POST" && body.exports !== undefined && (!Array.isArray(body.exports) || body.exports.some((target) => !["agents", "handoff"].includes(target)) || new Set(body.exports).size !== body.exports.length)) {
        send(response, 400, { ok: false, reasonCode: "VARIABLE_EXPORTS_INVALID" }); return;
      }
      const mutation = request.method === "POST" ? await writeVariable(body) : await removeVariable(name);
      const result = await completeVariableWrite(name, mutation);
      send(response, result.ok ? 200 : 409, result.body);
      return;
    }
    if (request.method === "GET" && pathname === "/api/gates") {
      const result = await gatesProjection();
      send(response, result.ok ? 200 : 502, result);
      return;
    }
    if ((request.method === "POST" || request.method === "DELETE") && pathname === "/api/gates") {
      const body = await readJsonBody(request);
      if (request.method === "POST") {
        const gate = gateInput(body);
        if (gate === null) { send(response, 400, { ok: false, reasonCode: "PORTAL_GATE_INPUT_INVALID" }); return; }
        const result = await completeGateWrite(gate.name, await writeGate(gate));
        send(response, result.ok ? 200 : 409, result);
        return;
      }
      const name = typeof body?.name === "string" ? body.name.trim() : "";
      if (name === "") { send(response, 400, { ok: false, reasonCode: "PORTAL_GATE_INPUT_INVALID" }); return; }
      const mutation = await deleteGate(name);
      const result = mutation.ok ? await gatesProjection() : null;
      const payload = mutation.ok && result?.ok
        ? { ...mutation.body, ok: true, removed: name, gates: result.gates }
        : { ...mutation.body, ok: false, ...(mutation.ok ? { reasonCode: result?.reasonCode ?? "PORTAL_GATES_READBACK_FAILED", mutation: mutation.body, gates: result?.gates ?? [] } : {}) };
      send(response, payload.ok ? 200 : 409, payload);
      return;
    }
    // TCRN-CROSS-STORY-527 (MIN-257 D6; TCRN-CROSS-SUB-479): Atelier approves or rejects one proposal
    // by its key (gate:<name> or rule:<id>) and the proposedAt the page showed, as TCRN_PORTAL_ACTOR,
    // for Atelier. The approval is the write the proposal names (proposal-approve records it with
    // decidedIn proposal:<key>@<proposedAt>); a rejection keeps the proposal, rejected. A rule's
    // approval writes AGENTS.md, so it runs in the project the rules page writes (projectWrite); the
    // others run against the library, as the gate writes do. The answer carries the page's list again.
    const proposalRoute = /^\/api\/proposals\/([^/]+)$/u.exec(pathname);
    if (request.method === "POST" && proposalRoute !== null) {
      const body = await readJsonBody(request);
      const key = decodeURIComponent(proposalRoute[1]);
      const selected = currentLibrary();
      const action = String(body?.action ?? "");
      const proposedAt = typeof body?.proposedAt === "string" ? body.proposedAt : "";
      const kind = key.startsWith("gate:") ? "gate" : key.startsWith("rule:") ? "rule" : null;
      const reason = body?.reason;
      if (kind === null || !["approve", "reject"].includes(action) || proposedAt === "" ||
          (Object.hasOwn(body ?? {}, "projectId") && body.projectId !== null && typeof body.projectId !== "string") ||
          (reason !== undefined && (action !== "reject" || typeof reason !== "string" || !reason.trim() || reason.length > 2000 || !reason.isWellFormed()))) {
        send(response, 400, { ok: false, reasonCode: "PORTAL_PROPOSAL_INPUT_INVALID", key, action });
        return;
      }
      const compatibility = await proposalEngineCompatibility();
      if (!compatibility.ok) { send(response, 409, compatibility.body); return; }
      let target = selected;
      if (Object.hasOwn(body ?? {}, "projectId")) {
        if ((selected.configurationProjectId ?? null) !== null && body.projectId !== selected.configurationProjectId) {
          send(response, 409, { ok: false, reasonCode: "PORTAL_PROPOSAL_SCOPE_MISMATCH", projectId: body.projectId,
            selectedProjectId: selected.configurationProjectId });
          return;
        }
        if (body.projectId === null) {
          target = { ...selected, configurationProjectId: null };
        } else {
          const projects = await cliResult(["project-list", "--workspace", selected.libraryPath, "--limit", String(RUNTIME_CAPACITY.arrayEntries)]);
          if (!projects.ok || projects.body.workspaceId !== selected.libraryId || !Array.isArray(projects.body.records) ||
              !Number.isSafeInteger(projects.body.total) || projects.body.records.length !== projects.body.total) {
            send(response, 409, { ok: false, reasonCode: projects.body?.reasonCode ?? "PORTAL_PROJECT_LIST_INCOMPLETE", source: projects.body });
            return;
          }
          if (!projects.body.records.some((project) => project.id === body.projectId && project.tombstone !== true)) {
            send(response, 409, { ok: false, reasonCode: "PORTAL_PROPOSAL_SCOPE_MISMATCH", projectId: body.projectId });
            return;
          }
          const registrations = libraryCatalog.filter((entry) => entry.libraryId === selected.libraryId && entry.projectId === body.projectId);
          const registration = registrations.length === 1 ? registrations[0] : selected;
          const project = projects.body.records.find((entry) => entry.id === body.projectId);
          target = { ...registration, configurationProjectId: body.projectId, projectId: body.projectId,
            name: project.name ?? registration.name ?? null };
        }
      }
      const build = (common) => [action === "approve" ? "proposal-approve" : "proposal-reject", "--key", key, "--proposed-at", proposedAt,
        ...(reason === undefined ? [] : [`--reason=${reason}`]), ...common];
      // A --project path implies its registered project scope to the CLI.
      // Use it only for a proposal that actually belongs to that project.
      const useProjectOutput = kind === "rule" && action === "approve" && target.configurationProjectId != null;
      const result = useProjectOutput ? await projectWrite(build, ATELIER_SURFACE, target, true)
        : await governedWrite(build, ATELIER_SURFACE, target);
      const latest = kind === "gate" ? await gatesProjection() : await rulesProjection();
      const lists = kind === "gate" ? { gates: latest.gates ?? [] } : { rules: latest.rules ?? [], pending: latest.pending ?? [] };
      send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok, ...lists, proposals: latest.proposals ?? [] });
      return;
    }
    if (request.method === "GET" && pathname === "/api/gates/last-run") {
      const result = await latestGateRunProjection();
      send(response, result.ok ? 200 : 502, result);
      return;
    }
    if (request.method === "POST" && pathname === "/api/machine-settings") {
      const body = await readJsonBody(request);
      const key = String(body.key ?? "");
      const now = new Date().toISOString();
      const result = body.reset === true
        ? await cliResult(["machine-settings-remove", "--at", now, "--key", key])
        : await cliResult(["machine-settings-set", "--at", now, "--key", key, "--value", String(body.value ?? "")]);
      const readback = result.ok ? await machineSettings() : null;
      send(response, result.ok ? 200 : 409, { ...result.body, readback: readback?.settings?.find((entry) => entry.key === key) ?? null });
      return;
    }
    if (request.method === "POST" && pathname === "/api/model-policy") {
      const body = await readJsonBody(request);
      const library = currentLibrary();
      // The device policy is not scoped to a project target, but the Owner decision that
      // authorizes its write is resolved from this library. A tab that changed libraries while a
      // form was open must not have its old closure write against the new selection.
      if (body.libraryId !== library.libraryId || body.libraryPath !== library.libraryPath) {
        send(response, 409, { ok: false, reasonCode: "PORTAL_MODEL_POLICY_LIBRARY_CHANGED", library: publicLibrary(library) });
        return;
      }
      const host = String(body.host ?? "");
      const decidedIn = String(body.decidedIn ?? "");
      const result = await cliResult([
        "engine-model-policy-set",
        "--workspace", library.libraryPath,
        "--host", host,
        "--policy", JSON.stringify(body.policy ?? null),
        ...(Number.isSafeInteger(body.expectedStoreRevision) ? ["--expected-store-revision", String(body.expectedStoreRevision)] : []),
        "--at", new Date().toISOString(),
        "--actor", ACTOR,
        "--decided-in", decidedIn,
      ]);
      send(response, result.ok ? 200 : 409, { ...result.body, ok: result.ok });
      return;
    }
    if (request.method === "GET" && pathname === "/api/agents-md") {
      const result = await agentsRead(url.searchParams.get("file") ?? PROSE_FILES[0], url.searchParams.get("scope") === "managed-output");
      send(response, result.status, result.body);
      return;
    }
    if (request.method === "PUT" && pathname === "/api/agents-md") {
      const body = await readJsonBody(request);
      const result = await targetWrite(currentLibrary(), () => agentsWrite(body, url.searchParams.get("scope") === "managed-output"));
      send(response, result.status ?? (result.ok ? 200 : 409), result.body);
      return;
    }
    if (request.method === "GET" && pathname === "/api/agents-md/reconcile") {
      const source = await agentsRead(PROSE_FILES[0], url.searchParams.get("scope") === "managed-output");
      if (!source.body.ok) { send(response, source.status, source.body); return; }
      send(response, 200, await reconcile(source.body.path ? dirname(source.body.path) : null, source.body.text));
      return;
    }
    // TCRN-CROSS-STORY-482 R4, AC3: every other API path is unknown, the retired ones included:
    // execution, evolution, the session audit and the host probe.
    // The host-probe verb stays in the CLI; only its page route is gone.
    send(response, 404, { ok: false, reasonCode: "PORTAL_ROUTE_UNKNOWN" });
  } catch (error) {
    if (error?.code === "PORTAL_PATH_ESCAPE") {
      send(response, 409, { ok: false, reasonCode: error.code });
      return;
    }
    send(response, 500, { ok: false, reasonCode: error?.reasonCode ?? "PORTAL_INTERNAL_ERROR", error: String(error?.message ?? error) });
  }
}));

const port = Number(portArgument || (await machineValue("portal.port")) || "4319");
const reportListenFailure = (error) => {
  process.stderr.write(`${JSON.stringify({ ok: false, reasonCode: error.code === "EADDRINUSE" ? "PORTAL_PORT_IN_USE" : "PORTAL_LISTEN_FAILED", port, host: "127.0.0.1", error: String(error.code ?? error.message), recovery: "Choose an available port with --port or stop the existing listener." })}\n`);
  process.exitCode = 1;
};
server.on("error", reportListenFailure);
if (!Number.isSafeInteger(port) || port < 0 || port > 65535) {
  reportListenFailure({ code: "PORTAL_PORT_INVALID" });
} else if (fstatSync(1).isFile()) {
  // The launch fragment is a credential. Never persist it in redirected stdout.
  process.stderr.write(JSON.stringify({ ok: false, reasonCode: "PORTAL_PRIVATE_OUTPUT_REQUIRED" }) + "\n");
  process.exitCode = 2;
} else server.listen(port, "127.0.0.1", () => {
  const bound = server.address().port;
  launchDeadline = performance.now() + 5 * 60_000;
  process.stdout.write(`${JSON.stringify({
    reasonCode: "PORTAL_LISTENING",
    url: `http://127.0.0.1:${bound}/#launch=${launchKey}`,
    workspace: currentLibrary().libraryPath,
    library: publicLibrary(currentLibrary()),
    selectedBy,
    libraries: libraryCatalog.length,
    proseRoot: currentProseRoot(),
    actor: ACTOR,
    cli: CLI,
  })}\n`);
});
