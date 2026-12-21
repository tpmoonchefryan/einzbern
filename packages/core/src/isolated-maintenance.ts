// SPDX-License-Identifier: Apache-2.0
import { createHash, randomUUID } from "node:crypto";
import { chmod, cp, lstat, mkdtemp, readdir, readFile, realpath, statfs, unlink, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative, sep } from "node:path";
import { privateWindowsMaintenancePaths, openPrivateWindowsFile } from "../../../scripts/lib/windows-system.mjs";
import { canonicalJson } from "../../protocol/src/index.js";
import { readAllStreams, retireStreamDevice, streamDirectory } from "./akasha.js";
import type { DeviceRetirement } from "./akasha.js";
import { ATOMIC_TEMPORARY_PREFIX } from "./atomic-file.js";
import { readDevice } from "./device-identity.js";
import { openLibrary } from "./ether-library.js";

interface Scope {
  purpose: "isolated-copy";
  root: string;
  home: string;
  device: string;
  operator: string;
  directories: string[][];
}

interface Inspection {
  readonly deviceId: string;
  readonly manifestDigest: string | null;
  readonly events: number;
  readonly missing: readonly string[];
}

interface MaintenancePlan extends Inspection {
  readonly manifestDigest: string;
  readonly receipt: DeviceRetirement;
}

interface MaintenanceSession {
  readonly root: string;
  preview(): Promise<MaintenancePlan[]>;
  retire(plan: MaintenancePlan): Promise<void>;
}

function requireIsolation(ok: unknown): asserts ok {
  if (!ok) throw new Error("Missing or changed isolated maintenance evidence");
}

const digest = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");

async function privateDirectories(paths: string[]): Promise<string[][]> {
  if (process.platform === "win32") requireIsolation(privateWindowsMaintenancePaths(paths));
  return Promise.all(paths.map(directoryIdentity));
}

async function directoryIdentity(path: string): Promise<string[]> {
  const info = await lstat(path, { bigint: true });
  requireIsolation(info.isDirectory() && await realpath(path) === path);
  if (process.platform !== "win32") requireIsolation(info.uid === BigInt(process.getuid?.() ?? -1) && (info.mode & 0o777n) === 0o700n &&
    [0xef53, 0x794c7630, 0x1021994, 0x58465342, 0x9123683e].includes((await statfs(path)).type));
  return [String(info.dev), String(info.ino), String(info.birthtimeNs)];
}

// Only this session's exact additive receipts may differ from the cold snapshot.
async function inventory(root: string, receipts = new Map<string, Buffer>(), staged = new Map<string, string>()): Promise<string> {
  const entries: string[][] = [];
  const device = (await lstat(root)).dev;
  async function visit(path: string): Promise<void> {
    const info = await lstat(path);
    requireIsolation(info.dev === device && !info.isSymbolicLink());
    if (info.isDirectory()) {
      entries.push([relative(root, path)]);
      for (const name of (await readdir(path)).sort()) await visit(join(path, name));
    } else {
      requireIsolation(info.isFile() && info.nlink === 1);
      const bytes = await readFile(path);
      const name = basename(path);
      const temporary = name.startsWith(ATOMIC_TEMPORARY_PREFIX) && /-[a-f0-9]{12}$/u.test(name);
      const target = temporary ? join(dirname(path), name.slice(ATOMIC_TEMPORARY_PREFIX.length, -13)) : path;
      const expected = receipts.get(target);
      if (expected) {
        requireIsolation(bytes.equals(expected));
        if (temporary) staged.set(path, target);
      } else entries.push([relative(root, path), digest(bytes)]);
    }
  }
  await visit(root);
  return digest(JSON.stringify(entries));
}

async function binding(root: string, home: string): Promise<Scope> {
  const session = dirname(root);
  const device = await readDevice(home);
  requireIsolation(device && /^rehearsal-[a-zA-Z0-9]{6}$/u.test(basename(session)) && join(session, ".ether") === root);
  return { purpose: "isolated-copy", root, home, device: digest(canonicalJson(device)), operator: device.deviceId,
    directories: await privateDirectories([dirname(session), session, root, home]) };
}

const control = (root: string, home: string) => join(home, `rehearsal-${digest(root)}.json`);

export async function createIsolatedMaintenance(sourceRoot: string, privateParent: string, home: string): Promise<MaintenanceSession> {
  await privateDirectories([privateParent, home]);
  const source = await realpath(sourceRoot);
  for (const path of [privateParent, home]) requireIsolation(path !== source && !path.startsWith(source + sep));
  const snapshot = await inventory(source);
  const root = join(await mkdtemp(join(privateParent, "rehearsal-")), ".ether");
  await cp(source, root, { recursive: true, errorOnExist: true, force: false });
  if (process.platform !== "win32") await chmod(root, 0o700);
  const scope = await binding(root, home);
  requireIsolation(snapshot === await inventory(root) && snapshot === await inventory(source));
  const history = await readAllStreams(root);
  requireIsolation(!history.streams.some(s => s.deviceId === scope.operator));
  const record = { scope, snapshot, nonce: randomUUID(), at: new Date().toISOString() };
  for (const path of [control(root, home), join(dirname(root), "control.json")]) {
    if (process.platform === "win32") {
      const file = await openPrivateWindowsFile(path);
      try { await file.writeFile(canonicalJson(record)); } finally { await file.close(); }
    } else await writeFile(path, canonicalJson(record), { flag: "wx", mode: 0o600 });
  }
  return openIsolatedMaintenance(root, home);
}

export async function openIsolatedMaintenance(root: string, home: string): Promise<MaintenanceSession> {
  async function evidence(): Promise<string> {
    const record = await readControl(control(root, home));
    requireIsolation(record === await readControl(join(dirname(root), "control.json")));
    return record;
  }
  const bytes = await evidence();
  const { scope, snapshot, nonce, at } = JSON.parse(bytes);
  const receipts = new Map<string, Buffer>();
  async function verify(staged?: Map<string, string>): Promise<void> {
    requireIsolation(bytes === await evidence() && canonicalJson(await binding(root, home)) === canonicalJson(scope)
      && bytes === canonicalJson({ scope, snapshot, nonce, at }) && typeof nonce === "string" && nonce.length === 36);
    requireIsolation(await inventory(root, receipts, staged) === snapshot);
  }
  requireIsolation(canonicalJson(await binding(root, home)) === canonicalJson(scope));
  const library = await openLibrary(root);
  const { streams } = await readAllStreams(root);
  const targets = (id: string) => [join(streamDirectory(root, id), "retirement.json"), join(root, `retired-${id}.json`)];
  const plans = streams.map(({ deviceId, manifest, events }) => {
    requireIsolation(manifest && deviceId !== scope.operator);
    const manifestDigest = digest(canonicalJson(manifest));
    const receipt: DeviceRetirement = Object.freeze({
      libraryId: library.manifest.libraryId, deviceId, manifestDigest, actor: scope.operator,
      retiredAt: at, writeAccessRevoked: true,
      evidenceRef: "isolated-copy/" + digest(canonicalJson([bytes, deviceId, manifestDigest])),
    });
    for (const target of targets(deviceId)) {
      receipts.set(target, Buffer.from(canonicalJson(receipt)));
    }
    return Object.freeze({ deviceId, manifestDigest, events: events.length, missing: Object.freeze([] as string[]), receipt });
  });
  await verify();
  return Object.freeze({
    root,
    async preview(): Promise<MaintenancePlan[]> {
      await verify();
      return plans.slice();
    },
    async retire(plan: MaintenancePlan): Promise<void> {
      requireIsolation(plans.includes(plan));
      await verify();
      await retireStreamDevice(library, plan.receipt, async proof => {
        await verify();
        return canonicalJson(proof) === canonicalJson(plan.receipt);
      }, { home });
      // A staged file never counts as a committed receipt. Only discard this
      // device's verified leftovers after Akasha has completed both writes.
      const staged = new Map<string, string>();
      await verify(staged);
      const committed = targets(plan.deviceId);
      for (const path of committed) requireIsolation((await readFile(path)).equals(Buffer.from(canonicalJson(plan.receipt))));
      for (const [path, target] of staged) if (committed.includes(target)) await unlink(path);
    },
  });
}

/** Read-only inspection, without a rehearsal capability. */
export async function previewMaintenance(root: string): Promise<Inspection[]> {
  const { streams } = await readAllStreams(root);
  return streams.map(({ deviceId, manifest, events }) => ({
    deviceId, manifestDigest: manifest && digest(canonicalJson(manifest)), events: events.length,
    missing: ["exclusive-write-control", "verified-revocation", ...(!manifest ? ["manifest"] : [])],
  }));
}

async function readControl(path: string): Promise<string> {
  const info = await lstat(path);
  requireIsolation(info.isFile() && info.nlink === 1 && (process.platform === "win32" ? privateWindowsMaintenancePaths([path]) :
    (info.mode & 0o777) === 0o600 && info.uid === process.getuid?.()));
  return readFile(path, "utf8");
}

// Called after Akasha has verified both copies and the library and stream digests.
// Upgrades can change the library manifest, so this check binds only the scope.
export async function verifyIsolatedReceipt(root: string, proof: DeviceRetirement): Promise<boolean> {
  try {
    const bytes = await readControl(join(dirname(root), "control.json"));
    const { scope, snapshot, nonce, at } = JSON.parse(bytes);
    requireIsolation(scope.root === root && scope.purpose === "isolated-copy");
    const external = control(root, scope.home);
    return bytes === await readControl(external) &&
      bytes === canonicalJson({ scope: await binding(root, scope.home), snapshot, nonce, at }) &&
      proof.actor === scope.operator && proof.deviceId !== scope.operator && proof.retiredAt === at &&
      proof.evidenceRef === "isolated-copy/" + digest(canonicalJson([bytes, proof.deviceId, proof.manifestDigest]));
  } catch {
    return false;
  }
}
