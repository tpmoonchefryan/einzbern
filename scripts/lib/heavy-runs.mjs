// SPDX-License-Identifier: Apache-2.0
// TCRN-CROSS-SUB-484 (TCRN-CROSS-STORY-529 GWT5-7, MIN-257 D6): the machine's heavy-run semaphore.
// gates-run, the whole test suite (scripts/task.mjs test), verify-p1 (scripts/task.mjs verify-p1,
// TCRN-CROSS-SUB-493), the portal proof train (scripts/verify-portal.mjs) and release finish
// (scripts/release.mjs) each take one of the execution.maxConcurrentHeavyRuns slots before they
// start, one unless this device's machine settings say otherwise, so two of them do not run at once
// on one machine. A slot records the command its taker names: gates-run, test, verify-p1,
// verify:portal or release finish (TCRN-CROSS-SUB-502).
//
// A slot is a lock file in the device directory's locks/ (heavy.lock, then heavy-2.lock and on),
// created exclusively and owned as core's file locks are (packages/core/src/file-lock.ts):
// einzbern.file-lock.v1 with pid, token, hostname and createdAt, and the command holding it.
// EINZBERN_HEAVY_LOCK_DIR names another directory, so several device directories (one per test
// run or per agent) can share one set of slots; without EINZBERN_HOME the directory is
// ~/.einzbern/locks, machine-wide (Q7). A slot is reclaimed only from an owner on this host whose
// process is provably dead; age is never evidence, and a malformed or foreign owner is waited for.
//
// The holder puts EINZBERN_HEAVY_SLOT (its token and its slot file) into its environment, so a
// heavy run it starts -- gates-run's gates, the suite's tests, verify-p1's legs, finish's gates and
// trains -- finds the slot held for it and takes none of its own: waiting for the parent's slot would
// never end.
// A token whose slot file no longer carries it, or whose holder is provably dead, is ignored.
//
// A run that has to wait says so on stderr, on changes and every 30 seconds: one JSON
// line naming each holder's slot file, pid, command and since when. It waits as long as it takes
// unless its caller gave a timeout (HEAVY_SLOT_TIMEOUT).
//
// This file imports node: built-ins only, so scripts/task.mjs can take a slot before dist/build
// exists or after it went stale. The engine imports it by relative path, as it imports
// runtime-capacity.mjs, and the build copies it to dist/build/scripts/lib.

import { MACHINE_SETTINGS_SCHEMA_VERSION, acquireMemoryBudget, readMemoryPolicy, resolveMemoryDirectory, supportsMachineSettingsSchema } from "./memory-budget.mjs";
import { dirname } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { createHash, randomBytes } from "node:crypto";
import { closeSync, fsyncSync, mkdirSync, openSync, readFileSync, rmSync, writeSync } from "node:fs";
import { homedir, hostname } from "node:os";
import { basename, isAbsolute, join, resolve } from "node:path";

export const HEAVY_RUNS_SETTING = "execution.maxConcurrentHeavyRuns";
export const HEAVY_RUNS_DEFAULT = 1;
export const HEAVY_RUNS_MIN = 1;
export const HEAVY_RUNS_MAX = 16;
export const HEAVY_SLOT_VARIABLE = "EINZBERN_HEAVY_SLOT";
export const HEAVY_LOCK_DIRECTORY_VARIABLE = "EINZBERN_HEAVY_LOCK_DIR";
export const HEAVY_RUNS_REASON_CODES = Object.freeze([
  "DEVICE_HOME_INVALID",
  "HEAVY_SLOT_OPTIONS_INVALID",
  "HEAVY_SLOT_TIMEOUT",
  "MACHINE_SETTINGS_FILE_INVALID",
  "MACHINE_SETTING_VALUE_INVALID",
]);
// Held equal to packages/core/src/names.ts (DIRECTORY.device), device-home.ts (DEVICE_HOME_ENTRIES
// locks and machineSettings), machine-settings.ts (MACHINE_SETTINGS_VERSION) and file-lock.ts
// (FILE_LOCK_SCHEMA_VERSION) by tests/heavy-runs.test.mjs: this file imports no engine module.
export const DEVICE_DIRECTORY = ".einzbern";
export const LOCKS_DIRECTORY = "locks";
export const MACHINE_SETTINGS_FILE = "machine-settings.json";
export { MACHINE_SETTINGS_SCHEMA_VERSION };
export const LOCK_SCHEMA_VERSION = "einzbern.file-lock.v1";

const TOKEN = /^[a-f0-9]{32}$/u;
// EINZBERN_HEAVY_SLOT: the holder's token, a colon, and the slot file it holds.
const SLOT_VALUE = /^([a-f0-9]{32}):(.+)$/su;
const WAIT_CEILING_MS = 200;
const PROGRESS_MS = 30_000;
const COMMANDS = new Set(["test", "verify-p1", "gates-run", "verify:portal", "release finish", "ci:light-tests", "portal:test"]);

function projectTag(projectId) {
  if (typeof projectId !== "string" || !projectId.trim()) return null;
  return createHash("sha256").update(projectId).digest("hex").slice(0, 12);
}

export class HeavyRunsError extends Error {
  constructor(reasonCode, message, details = {}) {
    super(message);
    this.name = "HeavyRunsError";
    this.reasonCode = reasonCode;
    this.details = details;
  }
}

function fail(reasonCode, message, details = {}) {
  throw new HeavyRunsError(reasonCode, message, details);
}

/** The device directory: EINZBERN_HOME when it is set and non-empty, otherwise .einzbern in the user's home (device-home.ts). */
export function deviceDirectory(env = process.env, home = homedir()) {
  const configured = env.EINZBERN_HOME;
  if (typeof configured === "string" && configured.length > 0) {
    if (!isAbsolute(configured)) fail("DEVICE_HOME_INVALID", "EINZBERN_HOME must be an absolute device directory");
    return resolve(configured);
  }
  return join(home, DEVICE_DIRECTORY);
}

/** Where the slots are: EINZBERN_HEAVY_LOCK_DIR when it is set and non-empty, otherwise locks/ in the device directory. */
export function heavyLockDirectory(env = process.env, home = homedir()) {
  const configured = env[HEAVY_LOCK_DIRECTORY_VARIABLE];
  return typeof configured === "string" && configured.length > 0 ? resolve(configured) : join(deviceDirectory(env, home), LOCKS_DIRECTORY);
}

/** The lock file of slot `slot`, counted from 1: heavy.lock, then heavy-2.lock, heavy-3.lock and on. */
export function heavySlotPath(directory, slot) {
  return join(directory, slot === 1 ? "heavy.lock" : `heavy-${slot}.lock`);
}

/** A stored execution.maxConcurrentHeavyRuns as a number: a whole number from 1 to 16, as the machine settings catalog checks it. */
export function heavyRunsValue(value) {
  if (typeof value !== "string" || !/^-?\d+$/u.test(value)) fail("MACHINE_SETTING_VALUE_INVALID", `${HEAVY_RUNS_SETTING} needs a whole number`, { key: HEAVY_RUNS_SETTING });
  const parsed = Number(value);
  if (parsed < HEAVY_RUNS_MIN || parsed > HEAVY_RUNS_MAX) {
    fail("MACHINE_SETTING_VALUE_INVALID", `${HEAVY_RUNS_SETTING} must be from ${HEAVY_RUNS_MIN} to ${HEAVY_RUNS_MAX}`, { key: HEAVY_RUNS_SETTING });
  }
  return parsed;
}

/**
 * How many heavy runs this device lets run at once: execution.maxConcurrentHeavyRuns in its machine
 * settings, 1 when the file or the key is absent. A file that is there but unreadable refuses, as
 * the machine settings layer does, rather than reading as no preference.
 */
export function maxConcurrentHeavyRuns(env = process.env, home = homedir()) {
  let text;
  try {
    text = readFileSync(join(deviceDirectory(env, home), MACHINE_SETTINGS_FILE), "utf8");
  } catch (error) {
    if (error?.code === "ENOENT" || error?.code === "ENOTDIR") return HEAVY_RUNS_DEFAULT;
    throw error;
  }
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    fail("MACHINE_SETTINGS_FILE_INVALID", "the machine settings file is not JSON");
  }
  const values = file?.values;
  if (!supportsMachineSettingsSchema(file?.schemaVersion) || values === null || typeof values !== "object" || Array.isArray(values)) {
    fail("MACHINE_SETTINGS_FILE_INVALID", `the machine settings file is not ${MACHINE_SETTINGS_SCHEMA_VERSION}`);
  }
  return Object.hasOwn(values, HEAVY_RUNS_SETTING) ? heavyRunsValue(values[HEAVY_RUNS_SETTING]) : HEAVY_RUNS_DEFAULT;
}

// A slot's owner as file-lock.ts writes it, or null when it is not one. The command came with
// TCRN-CROSS-SUB-480 and is read as optional: an owner without one is still well formed.
function parseOwner(text) {
  try {
    const value = JSON.parse(text);
    if (value === null || typeof value !== "object" || value.schemaVersion !== LOCK_SCHEMA_VERSION ||
      !Number.isSafeInteger(value.pid) || value.pid <= 0 ||
      typeof value.token !== "string" || !TOKEN.test(value.token) ||
      typeof value.hostname !== "string" || value.hostname.length === 0 ||
      typeof value.createdAt !== "string" || !Number.isFinite(Date.parse(value.createdAt))) {
      return null;
    }
    return { pid: value.pid, token: value.token, hostname: value.hostname, createdAt: new Date(value.createdAt).toISOString(),
      command: COMMANDS.has(value.command) ? value.command : null,
      project: typeof value.project === "string" && /^[a-f0-9]{12}$/u.test(value.project) ? value.project : null };
  } catch {
    return null;
  }
}

function readOwner(path) {
  let text;
  try {
    text = readFileSync(path, "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
  return { owner: parseOwner(text), text };
}

function defaultProcessAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // Only ESRCH establishes absence; a permission or unknown failure does not.
    return error?.code !== "ESRCH";
  }
}

function provablyDead(owner, processAlive) {
  if (owner === null || owner.hostname !== hostname()) return false;
  try {
    return processAlive(owner.pid) === false;
  } catch {
    return false;
  }
}

function createExclusive(path, content) {
  let descriptor;
  try {
    descriptor = openSync(path, "wx", 0o600);
  } catch (error) {
    if (error?.code === "EEXIST") return false;
    throw error;
  }
  try {
    writeSync(descriptor, content);
    fsyncSync(descriptor);
  } catch (error) {
    closeSync(descriptor);
    // An owner that was never written would read as malformed and be waited for forever.
    rmSync(path, { force: true });
    throw error;
  }
  closeSync(descriptor);
  return true;
}

// Remove the slot at `path` if it still holds `judged`, an owner on this host whose process is
// provably dead, under an exclusive breaker as file-lock.ts does; an abandoned breaker is cleared
// the same way. Returns whether the slot is free now.
function reclaim(path, judged, content, processAlive) {
  const breaker = `${path}.breaker`;
  if (!createExclusive(breaker, content)) {
    const held = readOwner(breaker);
    if (held !== null && provablyDead(held.owner, processAlive)) reclaim(breaker, held.text, content, processAlive);
    return false;
  }
  try {
    const current = readOwner(path);
    if (current === null) return true;
    if (current.text !== judged || !provablyDead(current.owner, processAlive)) return false;
    rmSync(path, { force: true });
    return true;
  } finally {
    if (readOwner(breaker)?.text === content) rmSync(breaker, { force: true });
  }
}

// The slot a heavy run above this process holds for it, from EINZBERN_HEAVY_SLOT, or null.
function inheritedSlot(env, processAlive) {
  const match = SLOT_VALUE.exec(typeof env[HEAVY_SLOT_VARIABLE] === "string" ? env[HEAVY_SLOT_VARIABLE] : "");
  if (match === null) return null;
  const [, token, path] = match;
  let held;
  try {
    held = readOwner(path);
  } catch {
    return null;
  }
  if (held?.owner?.token !== token || provablyDead(held.owner, processAlive)) return null;
  return { token, path };
}

function holdSlot(env, slot, path, token, content) {
  const value = `${token}:${path}`;
  const previous = env[HEAVY_SLOT_VARIABLE];
  env[HEAVY_SLOT_VARIABLE] = value;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    process.removeListener("exit", release);
    if (env[HEAVY_SLOT_VARIABLE] === value) {
      if (previous === undefined) delete env[HEAVY_SLOT_VARIABLE];
      else env[HEAVY_SLOT_VARIABLE] = previous;
    }
    try {
      if (readOwner(path)?.text === content) rmSync(path, { force: true });
    } catch {
      // A slot that cannot be read back is left to the next taker's dead-owner check.
    }
  };
  // A holder that exits without releasing (process.exit on a red step) still frees its slot.
  process.once("exit", release);
  return Object.freeze({ held: true, inherited: false, slot, path, token, release });
}

/**
 * Take a heavy-run slot for `command` (gates-run, test, verify-p1, verify:portal, release finish), waiting
 * while every slot is held. Returns the slot, whose release() frees it and takes EINZBERN_HEAVY_SLOT
 * back out of `env`; when a heavy run above this process already holds one for it, returns that
 * slot as inherited, with nothing to release. `env` is read for EINZBERN_HOME,
 * EINZBERN_HEAVY_LOCK_DIR and EINZBERN_HEAVY_SLOT and is where the token is put (process.env, so
 * every process started from here inherits it). `timeoutMs` bounds the wait (HEAVY_SLOT_TIMEOUT);
 * omitted, the run waits until a slot is free.
 */
async function acquireCountSlot({ command, projectId, signal, timeoutMs, env = process.env, home = homedir(), stderr = process.stderr, processAlive = defaultProcessAlive } = {}) {
  if (typeof command !== "string" || command.length === 0) fail("HEAVY_SLOT_OPTIONS_INVALID", "a heavy run names its command");
  if (timeoutMs !== undefined && (!Number.isSafeInteger(timeoutMs) || timeoutMs < 0)) fail("HEAVY_SLOT_OPTIONS_INVALID", "timeoutMs must be a whole number of milliseconds");
  signal?.throwIfAborted();
  const inherited = inheritedSlot(env, processAlive);
  if (inherited !== null) {
    return Object.freeze({ held: false, inherited: true, slot: null, path: inherited.path, token: inherited.token, release() {} });
  }
  const requestedDirectory = heavyLockDirectory(env, home);
  const deviceHome = deviceDirectory(env, home);
  let previousDirectory;
  const token = randomBytes(16).toString("hex");
  const project = projectTag(projectId);
  const started = performance.now();
  let reported = null;
  let nextReport = 0;
  let wait = 5;
  for (;;) {
    signal?.throwIfAborted();
    // A queued process is not yet a holder. Stamp each attempt, not the start of the queue.
    const content = `${JSON.stringify({ schemaVersion: LOCK_SCHEMA_VERSION, pid: process.pid, token, hostname: hostname(),
      createdAt: new Date().toISOString(), command: COMMANDS.has(command) ? command : null, project: project ?? undefined })}\n`;
    const limit = maxConcurrentHeavyRuns(env, home);
    const directory = readMemoryPolicy(deviceHome)?.enabled ? resolveMemoryDirectory(deviceHome, requestedDirectory) : requestedDirectory;
    if (directory !== previousDirectory) {
      mkdirSync(directory, { recursive: true });
      previousDirectory = directory;
    }
    const holders = [];
    let vacancy;
    // A lower cap does not revoke existing holders, including those above the new range.
    for (let slot = 1; slot <= HEAVY_RUNS_MAX; slot += 1) {
      const path = heavySlotPath(directory, slot);
      const held = readOwner(path);
      if (held === null || (provablyDead(held.owner, processAlive) && reclaim(path, held.text, content, processAlive))) {
        if (slot <= limit) vacancy ??= slot;
        continue;
      }
      holders.push({ slot: basename(path), pid: held.owner?.pid ?? null, command: held.owner?.command ?? null, since: held.owner?.createdAt ?? null, project: held.owner?.project ?? null });
    }
    signal?.throwIfAborted();
    if (holders.length < limit && vacancy !== undefined) {
      const path = heavySlotPath(directory, vacancy);
      // Contenders compete for the same first vacancy. A loser must recount before trying another.
      if (createExclusive(path, content)) {
        const claim = holdSlot(env, vacancy, path, token, content);
        let admitted = false;
        try {
          admitted = withinCurrentLimit(claim, env, home);
          if (admitted) return claim;
        } finally {
          if (!admitted) claim.release();
        }
      }
    }
    const seen = JSON.stringify([limit, holders]);
    const waitedMs = Math.floor(performance.now() - started);
    const expired = timeoutMs !== undefined && waitedMs >= timeoutMs;
    if (seen !== reported || waitedMs >= nextReport || expired) {
      const now = Date.now();
      const details = {
        command: COMMANDS.has(command) ? command : null, project, slots: limit, waitedMs,
        cancel: signal ? "AbortSignal" : "Ctrl+C",
        holders: holders.map(holder => ({
          ...holder, heldMs: holder.since === null ? null : Math.max(0, now - Date.parse(holder.since)),
        })),
      };
      if (seen !== reported || waitedMs >= nextReport) {
        reported = seen;
        nextReport = waitedMs + PROGRESS_MS;
        stderr.write(`${JSON.stringify({ reasonCode: "HEAVY_SLOT_WAITING", ...details })}\n`);
      }
      if (expired) fail("HEAVY_SLOT_TIMEOUT", `all ${limit} heavy-run slots are held`, details);
    }
    const remaining = timeoutMs === undefined ? WAIT_CEILING_MS : timeoutMs - waitedMs;
    await delay(Math.min(wait + Math.floor(Math.random() * wait), remaining), undefined, { signal });
    wait = Math.min(wait * 2, WAIT_CEILING_MS);
  }
}

// Count even partially written owners. Only the normal acquisition loop may reclaim dead slots.
function withinCurrentLimit(claim, env, home) {
  const directory = dirname(claim.path);
  let count = 0;
  for (let slot = 1; slot <= HEAVY_RUNS_MAX; slot += 1) {
    const held = readOwner(heavySlotPath(directory, slot));
    if (slot === claim.slot && held?.owner?.token !== claim.token) return false;
    if (held !== null) count += 1;
  }
  const limit = maxConcurrentHeavyRuns(env, home);
  return claim.slot <= limit && count <= limit;
}

/** Memory admission is additional to, and cannot raise, the existing heavy-run cap. */
export async function acquireHeavySlot(options = {}) {
  const env = options.env ?? process.env;
  const started = performance.now();
  let remaining = options.timeoutMs;
  for (;;) {
    const slot = await acquireCountSlot({ ...options, timeoutMs: remaining });
    let memory;
    let admitted = false;
    try {
      options.signal?.throwIfAborted();
      memory = await acquireMemoryBudget({
        deviceHome: deviceDirectory(env, options.home), directory: dirname(slot.path), command: options.command,
        env, timeoutMs: options.timeoutMs === undefined ? 0 : Math.max(0, options.timeoutMs - Math.floor(performance.now() - started)), signal: options.signal, stderr: options.stderr,
      });
      options.signal?.throwIfAborted();
      // Memory admission can wait while the device limit changes.
      admitted = slot.inherited || withinCurrentLimit(slot, env, options.home);
      if (admitted) {
        if (memory === null) return slot;
        return Object.freeze({ ...slot, memory, release() { memory.release(); slot.release(); } });
      }
    } finally {
      if (!admitted) {
        try { memory?.release(); } finally { slot.release(); }
      }
    }
    if (options.timeoutMs !== undefined) {
      remaining = options.timeoutMs - Math.floor(performance.now() - started);
      if (remaining <= 0) fail("HEAVY_SLOT_TIMEOUT", "heavy-run capacity changed during admission");
    }
    await delay(5, undefined, { signal: options.signal });
  }
}
