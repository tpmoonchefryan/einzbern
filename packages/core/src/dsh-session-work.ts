// SPDX-License-Identifier: Apache-2.0
// Standalone opt-in launcher. No public engine command, hook or execution admission.
import assert from "node:assert/strict";
import { fork, type ChildProcess } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { lstatSync, fstatSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { isWorkStatus, type WorkRecord } from "../../protocol/src/index.js";
import { acceptedWebPatch, webBridge, webWelcome } from "./dsh-hooks.js";
import { deviceHome, userDisabled } from "./device-home.js";
import { readDeviceSync } from "./device-identity.js";
import { readRegistry } from "./registry.js";
import { workflowStatus } from "./work-validation.js";
import { closureReady, validateWorkspace } from "./workspace.js";

const channel = "einzbern.sidebar.137";
const home = homedir();
const cwd = process.cwd();
const modules = resolve(import.meta.dirname, "../../../node_modules");
const plugin = "dsh-mana-orchestrate";
const token = () => randomBytes(32).toString("hex");

function directory(path: string): number[] {
  const stat = statSync(path);
  assert(stat.isDirectory() && realpathSync(path) === path);
  return [stat.dev, stat.ino];
}

async function registration(): Promise<{
  identity: NonNullable<ReturnType<typeof readDeviceSync>>;
  entry: import("./registry.js").RegistryEntry;
  directories: number[][];
}> {
  const device = deviceHome();
  assert(device === join(home, ".einzbern") && !userDisabled(device));
  const identity = readDeviceSync(device);
  assert(identity);
  const matches = (await readRegistry(device)).entries.filter(entry => entry.projectPath === cwd);
  const [entry] = matches;
  assert(matches.length === 1 && entry?.projectId);
  return { identity, entry, directories: [device, cwd, entry.libraryPath].map(directory) };
}

type ProjectSnapshot = { state: Awaited<ReturnType<typeof validateWorkspace>>; rows: WorkRecord[] };
type Projection = { status: "hidden" } | { status: "ready"; items: {
  key: WorkRecord["externalKey"];
  title: string | null;
  status: ReturnType<typeof workflowStatus>;
  closureReady: boolean;
  blockedBy: string[];
  pendingOwnerDecision: boolean;
}[] };

async function registeredProject(): Promise<{
  check: () => Promise<void>;
  load: () => Promise<ProjectSnapshot>;
  project: (approved: WorkRecord) => Promise<Projection>;
  initial: Awaited<ReturnType<typeof registration>>;
}> {
  const initial = await registration();
  const { libraryPath, libraryId, projectId } = initial.entry;
  const check = async () => assert.deepEqual(await registration(), initial);
  async function load(): Promise<ProjectSnapshot> {
    await check();
    const state = await validateWorkspace(libraryPath);
    await check();
    assert(state.metadata.workspaceId === libraryId && state.library?.rejectedEvents.length === 0);
    assert(state.projects.some(p => p.id === projectId && !p.tombstone));
    const rows = state.work.filter(w => w.projectId === projectId && !w.tombstone && isWorkStatus(w.status));
    return { state, rows };
  }
  async function project(approved: WorkRecord): Promise<Projection> {
    const { state, rows } = await load();
    const row = rows.find(w => w.id === approved.id);
    if (!row || row.revision !== approved.revision) return { status: "hidden" };
    assert.deepEqual(row, approved);
    const status = workflowStatus(row);
    return { status: "ready", items: [{
      key: row.externalKey, title: row.title ?? null, status, closureReady: closureReady(state, row),
      blockedBy: [], pendingOwnerDecision: status === "pending-owner-acceptance",
    }] };
  }
  return { check, load, project, initial };
}

const combined = process.env.EINZBERN_DSH_WEB === "combined";
const port = process.env.EINZBERN_DSH_LOCAL_PORT;

function launcherReady(): boolean {
  const launcher = join(deviceHome(), "engine/hook.mjs");
  try {
    const info = lstatSync(launcher);
    return info.isFile() && info.size > 0 && realpathSync(launcher) === launcher;
  } catch { return false; }
}

function trustedHost(): string {
  let failure = "unsupported DSH build";
  try {
    const cli = realpathSync(join(modules, "@deepseek-ai/dsh/lib/bin.js"));
    const digest = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");
    assert.equal(digest(cli), "d35e3bd512c438ff509e4b0d0a39fc63d07076d340ea9d6a2a848c3a7c7e74ce");
    assert.equal(digest(join(dirname(cli), "bin-W6I3O0EG.js")), "2bd4d727edb90f1cd333a524685292ef1c7a874986bbd0543deb984e3d0d7002");
    failure = "web profile rejected";
    const profile = join(home, ".dsh/profiles/web");
    directory(profile);
    const manifest = JSON.parse(readFileSync(join(profile, "package.json"), "utf8"));
    assert.deepEqual(manifest, {
      name: "dsh-profile-web", private: true, dependencies: { [plugin]: "0.2.0" },
      dsh: { profile: { bundles: ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app", plugin] } },
    });
    for (const file of ["cordis.yml", "cordis.patch.yml"]) {
      const config = readFileSync(join(profile, file), "utf8").replace(/^#[^\n]*$/gm, "").trim();
      if (combined && file === "cordis.patch.yml") {
        failure = "unsupported official bridge build";
        const official = realpathSync(join(modules, "@deepseek-ai/dsh-hooks-claude-code/lib/index.js"));
        assert.equal(digest(official), "027d2864a8f958d548d5af88a1fceeccb56af735a3356e426c6fa35d0c829a01");
        failure = "hook launcher missing or invalid; recall unavailable";
        assert(launcherReady());
        failure = "official settings or web patch rejected";
        const expected = webBridge(deviceHome(), profile, official, port ? Number(port) : undefined);
        assert.equal(realpathSync(expected.configPath), expected.configPath);
        assert.equal(readFileSync(expected.configPath, "utf8"), JSON.stringify(expected.settings, null, 2) + "\n");
        const actual = readFileSync(join(profile, file), "utf8");
        const generated = JSON.stringify(expected.patch, null, 2) + "\n";
        assert(actual === generated || actual === acceptedWebPatch(cli, generated));
        continue;
      }
      assert(config === "[]" || (file === "cordis.patch.yml" && config === webWelcome));
    }
    failure = "sidebar plugin build mismatch";
    const installed = join(profile, "node_modules", plugin);
    directory(installed);
    for (const file of ["package.json", "lib/index.js", "lib/client.js", "cordis.patch.yml"]) {
      assert.equal(digest(join(installed, file)), digest(join(modules, plugin, file)));
    }
    return cli;
  } catch {
    console.error("DENIED:", failure + ". Web session not started. Restore the trusted profile or use the separate original installation.");
    throw new Error("DSH preflight failed");
  }
}

interface Grant {
  index: number;
  row: WorkRecord;
  handle: string;
  expiresAt: string;
  deadline: number;
  sessionId?: string;
  sent?: boolean;
}

function live(grant: Grant): boolean {
  return Date.now() < Date.parse(grant.expiresAt) && performance.now() < grant.deadline;
}

async function main(): Promise<void> {
  assert(process.argv.length === 2 && process.stdin.isTTY && process.stdout.isTTY && process.stderr.isTTY);
  const tty = fstatSync(0);
  assert(tty.uid === process.getuid?.() && [1, 2].every(fd => fstatSync(fd).rdev === tty.rdev));
  const source = await registeredProject();
  const { rows } = await source.load();
  const grants = new Map<number, Grant>();
  const sessions = new Set<string>();
  let child: ChildProcess | undefined;
  let ready = false;
  let stopped = false;
  const input = createInterface({ input: process.stdin, terminal: false });
  process.once("exit", () => { if (!stopped) child?.kill(); });

  function stop(): void {
    if (stopped) return;
    stopped = true;
    grants.clear();
    clearInterval(timer);
    input.close();
    process.stdin.pause();
    if (child?.connected) child.disconnect();
    if (child && child.exitCode === null && !child.signalCode) {
      child.kill();
      setTimeout(() => child?.kill("SIGKILL"), 3000).unref();
    }
    console.log("CLOSED");
  }
  function send(message: object): void {
    assert(!stopped && child?.connected && child.pid && child.exitCode === null && !child.signalCode);
    process.kill(child.pid, 0);
    child.send({ channel, ...message }, error => { if (error) stop(); });
  }
  function revoke(grant: Grant): void {
    if (grants.get(grant.index) !== grant) return;
    grants.delete(grant.index);
    if (grant.sent && child?.connected) send({ type: "revoke", handle: grant.handle });
    console.log("REVOKED", grant.index);
  }
  let disabled = false;
  function disable(): void {
    if (disabled || stopped) return;
    disabled = true;
    if (!combined) clearInterval(timer);
    grants.forEach(revoke);
    console.log("DISABLED", "sidebar revoked; chat host remains open");
  }
  function current(grant: Grant): boolean {
    if (!live(grant)) revoke(grant);
    return grants.get(grant.index) === grant;
  }
  function create(grant: Grant): void {
    if (grant.sent || !current(grant)) return;
    grant.sent = true;
    send({ type: "create", handle: grant.handle, cwd, expiresAt: grant.expiresAt });
  }

  async function receive(message: Record<string, unknown>): Promise<void> {
    if (stopped || disabled || message?.channel !== channel) return;
    const { type, pid, handle, sessionId, requestId } = message;
    if (type === "ready") {
      assert(!ready && pid === child?.pid);
      await source.check().catch(disable);
      if (disabled) return;
      assert(!ready && !stopped);
      ready = true;
      const secret = token();
      send({ type: "pair", secret });
      console.log("PAIR", secret);
      grants.forEach(create);
      return;
    }
    const grant = [...grants.values()].find(g => g.handle === handle);
    if (!ready || !grant?.sent || !current(grant)) return;
    if (type === "failed") return revoke(grant);
    if (type === "created") {
      assert(pid === child?.pid && message.cwd === cwd && !grant.sessionId);
      assert(typeof sessionId === "string" && /^session-[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(sessionId));
      assert(!sessions.has(sessionId));
      sessions.add(sessionId);
      const result = await source.project(grant.row).catch(disable);
      if (result?.status !== "ready") return revoke(grant);
      if (!current(grant)) return;
      grant.sessionId = sessionId;
      send({ type: "bound", handle, sessionId });
      console.log("BOUND", grant.index, sessionId);
      return;
    }
    if (type !== "read" || !grant.sessionId || sessionId !== grant.sessionId ||
        typeof requestId !== "string" || !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/.test(requestId)) return;
    console.log("READ", grant.index);
    const projection = await source.project(grant.row).catch(disable);
    if (!projection || !current(grant)) return;
    send({ type: "result", handle, sessionId, requestId, projection });
    console.log("RESULT", grant.index, projection.status);
    if (projection.status === "hidden") revoke(grant);
  }

  function launch(): void {
    child = fork(trustedHost(), ["web", "--no-open", "--host", "127.0.0.1", "--port", "0"], {
      cwd: home, execArgv: [], stdio: ["ignore", "inherit", "inherit", "ipc"],
      env: {
        ...(combined ? { EINZBERN_DSH_WEB: "combined", ...(port ? { EINZBERN_LOCAL_MODEL: "local" } : {}) } : {}),
        HOME: home, DSH_HOME: join(home, ".dsh"), EINZBERN_HOME: deviceHome(),
        PATH: dirname(process.execPath) + ":/usr/bin:/bin", LANG: "C.UTF-8", NO_COLOR: "1",
        XDG_CONFIG_HOME: join(home, ".config"), XDG_CACHE_HOME: join(home, ".cache"),
        XDG_DATA_HOME: join(home, ".local/share"), DO_NOT_TRACK: "1", OTEL_SDK_DISABLED: "true",
      },
    });
    child.on("message", message => void receive(message as Record<string, unknown>).catch(stop));
    child.on("error", stop).once("exit", stop).once("disconnect", stop);
  }

  let bridgeState = "";
  let nextCheck = 0;
  let checking = false;
  const timer = setInterval(() => {
    try {
      if (combined && child && performance.now() >= nextCheck) {
        nextCheck = performance.now() + 1000;
        const state = lstatSync(join(home, ".dsh/profiles/web/einzbern-bridge.off"), { throwIfNoEntry: false })
          ? "PAUSED" : !launcherReady()
            ? "LAUNCHER MISSING OR INVALID: delivery unknown and may continue. Create einzbern-bridge.off in the web profile to pause. Check new hook log entries; sidebar authorization unchanged"
            : "CONFIGURED: verify delivery in the hook log";
        if (state !== bridgeState) console.log("OFFICIAL BRIDGE", state);
        bridgeState = state;
      }
      if (disabled) return;
      grants.forEach(current);
      if (!checking) {
        checking = true;
        void source.check().catch(disable).finally(() => { checking = false; });
      }
    } catch { stop(); }
  }, 250);
  input.once("close", stop);
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(signal, stop);
  const display = (data: unknown) => JSON.stringify(data).replace(/[\p{Cf}\u007f-\u009f]/gu, "?");
  if (combined) console.log("Official bridge and read-only sidebar", port ? "local model 127.0.0.1:" + Number(port) : "");
  console.log("DEVICE", display(source.initial));
  rows.forEach((row, i) => console.log(i + 1, display([row.externalKey, row.revision, row.title])));
  console.log("grant N seconds | renew N seconds | revoke N | quit");
  let pending: { next: Grant; previous: Grant | undefined } | undefined;
  for await (const line of input) {
    if (stopped || line === "quit") break;
    if (line === "sidebar off" && child) {
      pending = undefined;
      disable();
      continue;
    }
    const approval = pending;
    pending = undefined;
    if (disabled) {
      console.log("DENIED");
      continue;
    }
    if (line === "confirm" && approval) {
      const { next, previous } = approval;
      const result = await source.project(next.row).catch(disable);
      if (result?.status !== "ready" && previous) revoke(previous);
      if (disabled || stopped || result?.status !== "ready" || !live(next) || grants.get(next.index) !== previous || (previous && !current(previous))) {
        console.log("DENIED");
        continue;
      }
      grants.set(next.index, next);
      if (!child) launch();
      else if (previous) {
        send({ type: "renew", sessionId: next.sessionId, handle: next.handle, expiresAt: next.expiresAt });
        console.log("RENEWED", next.index);
      } else if (ready) create(next);
      continue;
    }
    const match = /^(grant|renew|revoke) ([1-9]\d*)(?: ([1-9]\d*))?$/.exec(line);
    const index = Number(match?.[2]);
    const original = rows[index - 1];
    const previous = grants.get(index);
    if (match?.[1] === "revoke" && !match[3] && previous) {
      revoke(previous);
      continue;
    }
    const seconds = Number(match?.[3]);
    if (!original || !(seconds <= 3600) || (previous ? match?.[1] !== "renew" || !previous.sessionId : match?.[1] !== "grant")) {
      console.log("DENIED");
      continue;
    }
    const snapshot = await source.load().catch(disable);
    const row = snapshot?.rows.find(w => w.id === original.id);
    if (disabled || stopped || !row || row.externalKey !== original.externalKey) {
      if (previous) revoke(previous);
      console.log("DENIED");
      continue;
    }
    const expiresAt = new Date(Date.now() + seconds * 1000).toISOString();
    const next = { ...previous, index, row, handle: previous?.handle ?? token(), expiresAt, deadline: performance.now() + seconds * 1000 };
    pending = { next, previous };
    console.log("READ ONLY", index, display([row.projectId, row.id, row.externalKey, row.revision, row.title, workflowStatus(row)]),
      "key/title/status/closure/acceptance until", expiresAt, "revoke", index, "or quit. Type confirm");
  }
  stop();
}

if (import.meta.main) void main().catch(() => {
  console.error("DENIED: check terminal, trusted installation, device, registration and revision. For combined mode verify the official bridge build, hook launcher and exact web profile");
  process.exit(1);
});
