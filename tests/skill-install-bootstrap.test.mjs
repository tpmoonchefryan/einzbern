// SPDX-License-Identifier: Apache-2.0
// TCRN-CROSS-STORY-481 R3, AC2, AC3: skill/mana-orchestrate/scripts/install.mjs puts a released
// engine on a device. An archive with one byte changed is refused with
// INSTALL_ARCHIVE_DIGEST_MISMATCH and the device directory gets no file (AC2). A local --archive
// installs while every fetch throws: engine/current names its version and both stable launchers
// are in engine/ (AC3). Installing the same version again changes nothing. --version downloads the
// archive and its required integrity records from the version's release, and the script imports
// node: built-ins only, so it runs from the skill before any engine is on the device.

import "./helpers/device-home.mjs";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { copyFile, mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import test, { after } from "node:test";
import { gunzipSync, gzipSync } from "node:zlib";

import { FRAMEWORK_VERSION, computeInstallTreeDigest } from "../dist/build/packages/core/src/index.js";
import { BRAND } from "../dist/build/packages/core/src/names.js";
import { requiresOfficialSignature } from "../skill/mana-orchestrate/scripts/install.mjs";
import { readUstar, writeUstar } from "../scripts/lib/tar.mjs";

const repositoryRoot = resolve(import.meta.dirname, "..");
const installScript = join(repositoryRoot, "skill/mana-orchestrate/scripts/install.mjs");
const ARCHIVE = `einzbern-${FRAMEWORK_VERSION}.tar.gz`;

const base = await realpath(await mkdtemp(join(tmpdir(), "einzbern-skill-install-")));
after(() => rm(base, { recursive: true, force: true }));

// One release for the whole file.
const release = join(base, "release");
const packed = spawnSync(process.execPath, [join(repositoryRoot, "scripts/pack-release.mjs"), "--out", release], { encoding: "utf8" });
assert.equal(packed.status, 0, packed.stderr);
const releaseSha256 = JSON.parse(packed.stdout).sha256;
// The local pack is unsigned even when FRAMEWORK_VERSION is past the historical boundary.
// Preserve the canonical download names separately for the simulated release server.
const communityName = `einzbern-${FRAMEWORK_VERSION}.community.tar.gz`;
const community = join(release, communityName);
await copyFile(join(release, ARCHIVE), community);
await writeFile(community + ".sha256", `${releaseSha256}  ${communityName}\n`);

// Every fetch throws: a run that reaches for the network fails.
const noFetch = join(base, "no-fetch.mjs");
await writeFile(noFetch, "globalThis.fetch = async () => { throw new Error(\"this run may not fetch\"); };\n");
// Answers from the release directory by file name and logs every URL asked for.
const fakeRelease = join(base, "fake-release.mjs");
await writeFile(fakeRelease, [
  "import { appendFileSync, readFileSync } from \"node:fs\";",
  "import { join } from \"node:path\";",
  "globalThis.fetch = async (url) => {",
  "  appendFileSync(process.env.FAKE_FETCH_LOG, `${url}\\n`);",
  "  try {",
  "    return new Response(readFileSync(join(process.env.FAKE_RELEASE_DIR, String(url).split(\"/\").at(-1))));",
  "  } catch {",
  "    return new Response(\"not found\", { status: 404 });",
  "  }",
  "};",
  "",
].join("\n"));

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

/** A user home of its own under `name`; the device directory install.mjs defaults to is .einzbern in it. */
async function user(name) {
  const home = join(base, name);
  await mkdir(home, { recursive: true });
  return { home, device: join(home, ".einzbern") };
}

function install(args, { home, preload = noFetch, env = {} }) {
  return spawnSync(process.execPath, ["--import", pathToFileURL(preload).href, installScript, ...args], {
    cwd: base,
    encoding: "utf8",
    env: { ...process.env, HOME: home, USERPROFILE: home, EINZBERN_HOME: "", ...env },
  });
}

function refusal(run) {
  assert.equal(run.status, 1, run.stdout);
  assert.equal(run.stdout, "");
  const lines = run.stderr.trim().split("\n");
  return JSON.parse(lines.at(-1));
}

async function listing(root) {
  if (!existsSync(root)) return null;
  const found = [];
  for (const entry of await readdir(root, { withFileTypes: true, recursive: true })) {
    found.push(join(entry.parentPath, entry.name).slice(root.length));
  }
  return found.sort();
}

test("481-AC2: an archive with one byte changed is refused and the device directory gets no file", async () => {
  const { home, device } = await user("ac2");
  // A device that already holds something: the refusal must leave it as it is.
  await mkdir(device, { recursive: true });
  await writeFile(join(device, "keep.txt"), "kept\n");
  const before = await listing(device);
  const tampered = join(base, "tampered", ARCHIVE);
  await mkdir(join(base, "tampered"), { recursive: true });
  const bytes = await readFile(join(release, ARCHIVE));
  bytes[Math.floor(bytes.length / 2)] ^= 0x01;
  await writeFile(tampered, bytes);
  await copyFile(join(release, `${ARCHIVE}.sha256`), `${tampered}.sha256`);

  for (const args of [["--archive", tampered], ["--archive", tampered, "--sha256", releaseSha256]]) {
    const refused = refusal(install(args, { home }));
    assert.deepEqual([refused.reasonCode, refused.required, refused.actual], ["INSTALL_ARCHIVE_DIGEST_MISMATCH", releaseSha256, sha256(bytes)]);
    assert.deepEqual(await listing(device), before, "the device directory is as it was");
  }

  // The other refusals before the unpack write nothing either.
  const { home: elsewhere, device: untouched } = await user("ac2-other");
  const lone = join(base, "lone", ARCHIVE);
  await mkdir(join(base, "lone"), { recursive: true });
  await copyFile(join(release, ARCHIVE), lone);
  assert.equal(refusal(install(["--archive", lone], { home: elsewhere })).reasonCode, "INSTALL_SHA256_MISSING");
  const mismatch = refusal(install(["--archive", join(release, ARCHIVE), "--version", "9.9.9"], { home: elsewhere }));
  assert.deepEqual([mismatch.reasonCode, mismatch.required, mismatch.actual], ["INSTALL_VERSION_MISMATCH", "9.9.9", FRAMEWORK_VERSION]);
  assert.equal(refusal(install(["--version", "latest"], { home: elsewhere })).reasonCode, "INSTALL_VERSION_INVALID");
  const offline = refusal(install(["--version", FRAMEWORK_VERSION], { home: elsewhere }));
  assert.equal(offline.reasonCode, "INSTALL_DOWNLOAD_FAILED");
  assert.equal(refusal(install(["--sha256", releaseSha256], { home: elsewhere })).reasonCode, "INSTALL_USAGE");
  assert.equal(await listing(untouched), null, "no device directory was created");
});

test("935: a new local release needs proof even with a pinned digest, and a bad proof blocks a community install", async () => {
  const { home, device } = await user("proof-required");
  // Exercise the first signed version even when testing a pre-signing checkout.
  // Keep the packed tree intact and change only its enclosing directory and manifest version.
  const version = "5.11.1";
  const files = readUstar(gunzipSync(await readFile(community))).map(file => {
    const path = file.path.slice(file.path.indexOf("/") + 1);
    const bytes = path === "manifest.json" ? Buffer.from(JSON.stringify({ ...JSON.parse(file.bytes), version })) : file.bytes;
    return { ...file, path: `einzbern-${version}/${path}`, bytes };
  });
  const archive = join(home, `einzbern-${version}.tar.gz`);
  const bytes = gzipSync(writeUstar(files));
  await writeFile(archive, bytes);
  const pinned = ["--sha256", sha256(bytes)];
  const assertRefused = async source => {
    assert.equal(refusal(install(["--archive", source, ...pinned], { home })).reasonCode, "OFFICIAL_SIGNATURE_INVALID");
    assert.equal(await listing(device), null);
  };
  await assertRefused(archive);
  const local = join(home, `einzbern-${version}.community.tar.gz`);
  await copyFile(archive, local);
  await assertRefused(local + ".sig.json");
  await writeFile(local + ".sig.json", "{}");
  await assertRefused(local);
});

test("481-AC3, R3: a local archive installs while every fetch throws, and installing it again changes nothing", async () => {
  const { home, device } = await user("ac3");
  const first = install(["--archive", community], { home });
  assert.equal(first.status, 0, first.stderr);
  const report = JSON.parse(first.stdout);
  assert.equal(report.reasonCode, "INSTALL_ENGINE_READY");
  assert.equal(report.officialSignatureVerified, false);
  assert.deepEqual([report.version, report.installed, report.archiveSha256], [FRAMEWORK_VERSION, "copied", releaseSha256]);
  assert.ok(report.next.includes("setup --mode fresh"), "it names the next step");

  const engine = join(device, "engine");
  const current = JSON.parse(await readFile(join(engine, "current"), "utf8"));
  assert.deepEqual([current.schemaVersion, current.version, current.previous], ["einzbern.engine-current.v1", FRAMEWORK_VERSION, null]);
  assert.ok((await readFile(join(engine, "einzbern.mjs"))).equals(await readFile(join(repositoryRoot, "scripts/einzbern-launcher.mjs"))));
  assert.ok((await readFile(join(engine, "hook.mjs"))).equals(await readFile(join(repositoryRoot, "scripts/einzbern-hook-launcher.mjs"))));
  const digest = (await computeInstallTreeDigest(join(engine, FRAMEWORK_VERSION))).sha256;
  assert.equal(digest, report.installTreeDigest, "the installed version hashes as its manifest states");
  // The stable entry runs the version just installed.
  const commands = spawnSync(process.execPath, [join(engine, "einzbern.mjs"), "commands"], { cwd: base, encoding: "utf8", env: { ...process.env, EINZBERN_HOME: device } });
  assert.equal(commands.status, 0, commands.stderr);
  assert.equal(JSON.parse(commands.stdout).reasonCode, "CLI_CATALOG_READY");
  const skill = await readFile(join(engine, FRAMEWORK_VERSION, "skill", BRAND.helper.id, "SKILL.md"), "utf8");
  assert.match(skill, /`e <verb> --help`/u);
  assert.match(skill, /`e engine-list`: `current\.version`/u);
  const launch = (...args) => {
    const result = spawnSync(process.execPath, [join(engine, "einzbern.mjs"), ...args], { cwd: base, encoding: "utf8", env: { ...process.env, EINZBERN_HOME: device } });
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };
  const help = launch("recall", "--help");
  assert.equal(help.reasonCode, "CLI_CATALOG_READY");
  assert.equal(help.commands[0].name, "recall");
  const versions = launch("engine-list");
  assert.equal(versions.reasonCode, "ENGINE_LIST_READY");
  assert.equal(versions.current.version, FRAMEWORK_VERSION);
  // The unpacked copy went to the trash, with the manifest it set aside; nothing is left beside it.
  const trashed = await readdir(join(device, "trash"));
  assert.equal(trashed.length, 1);
  assert.ok(existsSync(join(device, "trash", trashed[0], "manifest.json")));
  assert.deepEqual((await readdir(device)).filter((name) => name.startsWith("tmp-")), []);

  const engineBefore = await listing(engine);
  const second = install(["--archive", community, "--sha256", releaseSha256, "--version", FRAMEWORK_VERSION], { home });
  assert.equal(second.status, 0, second.stderr);
  const again = JSON.parse(second.stdout);
  assert.deepEqual([again.version, again.installed], [FRAMEWORK_VERSION, "reused"]);
  const currentAgain = JSON.parse(await readFile(join(engine, "current"), "utf8"));
  assert.deepEqual([currentAgain.version, currentAgain.previous], [FRAMEWORK_VERSION, null]);
  assert.equal((await computeInstallTreeDigest(join(engine, FRAMEWORK_VERSION))).sha256, digest);
  assert.ok((await readFile(join(engine, "einzbern.mjs"))).equals(await readFile(join(repositoryRoot, "scripts/einzbern-launcher.mjs"))));
  assert.ok((await readFile(join(engine, "hook.mjs"))).equals(await readFile(join(repositoryRoot, "scripts/einzbern-hook-launcher.mjs"))));
  assert.deepEqual(await listing(engine), engineBefore, "engine/ holds the same entries");
  assert.equal((await readdir(join(device, "trash"))).length, 2);
});

test("Windows installation tolerates a held unchanged launcher and reports a held changed launcher with a clean retry", { skip: process.platform !== "win32" }, async () => {
  const { home, device } = await user("windows-held-launcher");
  const options = { home };
  const args = ["--archive", community];
  const first = install(args, options);
  assert.equal(first.status, 0, first.stderr);
  const engine = join(device, "engine");
  const hook = join(engine, "hook.mjs");
  const original = await readFile(hook);
  const encoded = Buffer.from(hook).toString("base64");
  async function withHeldHook(run) {
    const holder = spawn(join(process.env.SystemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe"), [
      "-NoProfile", "-NonInteractive", "-Command", `
        $ErrorActionPreference = 'Stop'
        $path = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${encoded}'))
        $file = [IO.File]::Open($path, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::Read)
        try { [Console]::WriteLine('locked'); [void] [Console]::ReadLine() } finally { $file.Dispose() }
      `,
    ], { stdio: ["pipe", "pipe", "inherit"], windowsHide: true, timeout: 120_000 });
    const closed = once(holder, "close");
    const lines = createInterface({ input: holder.stdout });
    try {
      assert.equal(await Promise.race([once(lines, "line").then(([line]) => line), closed.then(() => "closed before locking")]), "locked");
      return run();
    } finally {
      lines.close();
      holder.stdin.end();
      await closed;
    }
  }

  const same = await withHeldHook(() => install(args, options));
  assert.equal(same.status, 0, same.stderr);
  assert.equal(JSON.parse(same.stdout).installed, "reused");
  await writeFile(hook, Buffer.concat([original, Buffer.from("\n// older launcher\n")]));
  const refused = refusal(await withHeldHook(() => install(args, options)));
  assert.equal(refused.reasonCode, "INSTALL_LAUNCHER_UPDATE_FAILED");
  assert.equal(refused.launcher, hook);
  assert.deepEqual(refused.current, JSON.parse(await readFile(join(engine, "current"), "utf8")));
  assert.deepEqual((await readdir(engine)).filter((name) => name.endsWith(".partial")), []);
  const retry = install(args, options);
  assert.equal(retry.status, 0, retry.stderr);
  assert.deepEqual(await readFile(hook), original);
});

test("481-R3: --version requests only the versioned archive and its required integrity records", async () => {
  const { home, device } = await user("download");
  const log = join(base, "fetched.log");
  const run = install(["--version", FRAMEWORK_VERSION, "--home", device], {
    home,
    preload: fakeRelease,
    env: { FAKE_FETCH_LOG: log, FAKE_RELEASE_DIR: release },
  });
  const fetched = (await readFile(log, "utf8")).trim().split("\n");
  if (requiresOfficialSignature(FRAMEWORK_VERSION)) {
    assert.equal(run.status, 1);
    assert.equal(JSON.parse(run.stderr).reasonCode, "INSTALL_DOWNLOAD_FAILED");
    assert.equal(fetched.length, 3);
    assert.equal(fetched[1], fetched[0] + ".sha256");
    assert.equal(fetched[2], fetched[0] + ".sig.json");
    assert.equal(existsSync(device), false);
    return;
  }
  assert.equal(run.status, 0, run.stderr);
  assert.equal(JSON.parse(run.stdout).version, FRAMEWORK_VERSION);
  const escaped = FRAMEWORK_VERSION.replaceAll(".", "\\.");
  const archiveUrl = new RegExp(`^https://github\\.com/[^/]+/[^/]+/releases/download/v${escaped}/einzbern-${escaped}\\.tar\\.gz$`, "u");
  assert.equal(fetched.length, 2, fetched.join(" "));
  assert.match(fetched[0], archiveUrl);
  assert.equal(fetched[1], `${fetched[0]}.sha256`);
  assert.equal(JSON.parse(await readFile(join(device, "engine", "current"), "utf8")).version, FRAMEWORK_VERSION);
});

test("an explicit archive digest cannot skip verification of a new official download", async () => {
  const { home, device } = await user("unsigned-download");
  const log = join(base, "unsigned.log");
  const version = "100.0.0";
  const name = "einzbern-" + version + ".tar.gz";
  await copyFile(join(release, ARCHIVE), join(release, name));
  const run = install(["--version", version, "--sha256", releaseSha256, "--home", device], {
    home,
    preload: fakeRelease,
    env: { FAKE_FETCH_LOG: log, FAKE_RELEASE_DIR: release },
  });
  assert.equal(run.status, 1);
  assert.equal(JSON.parse(run.stderr).reasonCode, "INSTALL_DOWNLOAD_FAILED");
  const requests = (await readFile(log, "utf8")).trim().split("\n");
  assert.equal(requests.length, 2);
  assert.equal(requests[1], requests[0] + ".sig.json");
  assert.equal(existsSync(device), false);
});

test("481-R3: install.mjs imports node: built-ins only", async () => {
  const source = await readFile(installScript, "utf8");
  const specifiers = [...source.matchAll(/^import\s[^;]*?from\s+"([^"]+)";$/gmu)].map((match) => match[1]);
  assert.ok(specifiers.length > 0);
  assert.deepEqual(specifiers.filter((specifier) => !specifier.startsWith("node:")), []);
  assert.doesNotMatch(source, /\bimport\s*\(/u, "no dynamic import");
  assert.doesNotMatch(source, /\brequire\s*\(/u);
});

test("INIT113 HOME: next preserves the selected device directory when the environment names another one", async () => {
  const { home } = await user("selected-home-user");
  const deviceA = join(base, "device A from environment");
  const deviceB = join(base, "device B selected with spaces");
  const project = join(base, "next-project");
  await mkdir(deviceA, { recursive: true });
  await mkdir(project, { recursive: true });

  const installed = install(["--archive", community, "--home", deviceB], { home, env: { EINZBERN_HOME: deviceA } });
  assert.equal(installed.status, 0, installed.stderr);
  const report = JSON.parse(installed.stdout);
  assert.equal(JSON.parse(await readFile(join(deviceB, "engine", "current"), "utf8")).version, FRAMEWORK_VERSION);

  const at = "2026-12-01T15:45:00Z";
  const consumeNext = (next) => {
    const command = next.replace("<dir>", project).replace("<UTC>", at);
    const shell = process.platform === "win32" ? "powershell.exe" : "sh";
    const args = process.platform === "win32" ? ["-NoProfile", "-NonInteractive", "-Command", command] : ["-c", command];
    return spawnSync(shell, args, {
      cwd: project,
      encoding: "utf8",
      env: { ...process.env, HOME: home, USERPROFILE: home, EINZBERN_HOME: deviceA },
    });
  };
  const next = consumeNext(report.next);
  assert.equal(next.status, 0, next.stderr);
  const plan = JSON.parse(next.stdout);
  assert.equal(plan.reasonCode, "SETUP_PLAN_READY");
  assert.deepEqual(plan.engine, { version: FRAMEWORK_VERSION, directory: join(deviceB, "engine", FRAMEWORK_VERSION) });
  assert.ok(!plan.blockers.some(blocker => blocker.reasonCode === "SETUP_ENGINE_NOT_INSTALLED"));
  if (process.platform === "win32") assert.match(report.next, /^\$env:EINZBERN_HOME = '/u);
  else assert.match(report.next, /^EINZBERN_HOME='/u);

  const defaultInstall = install(["--archive", community], { home, env: { EINZBERN_HOME: deviceA } });
  assert.equal(defaultInstall.status, 0, defaultInstall.stderr);
  const defaultNext = consumeNext(JSON.parse(defaultInstall.stdout).next);
  assert.equal(defaultNext.status, 0, defaultNext.stderr);
  const defaultPlan = JSON.parse(defaultNext.stdout);
  assert.equal(defaultPlan.engine.version, FRAMEWORK_VERSION);
  assert.ok(!defaultPlan.blockers.some(blocker => blocker.reasonCode === "SETUP_ENGINE_NOT_INSTALLED"));
});

// Environment roots are device identities, never relative to the caller's working directory.
test("installer rejects a relative environment root before reading an archive", async () => {
  const { home } = await user("relative-environment");
  const run = install(["--archive", "missing.tar.gz"], { home, env: { EINZBERN_HOME: "relative-device" } });
  assert.equal(refusal(run).reasonCode, "DEVICE_HOME_INVALID");
  assert.equal(existsSync(join(base, "relative-device")), false);
  const explicit = install(["--archive", "missing.tar.gz", "--home", "explicit-device"], { home, env: { EINZBERN_HOME: "relative-device" } });
  assert.equal(refusal(explicit).reasonCode, "INSTALL_ARCHIVE_UNREADABLE");
  assert.equal(existsSync(join(base, "explicit-device")), false);
});
test("INIT065 normal candidate archive installs matching Skill and discoverable general-native verbs", async () => {
  // Keep the actual mkdtemp-owned fixture visible: this is the installed engine's own
  // bundled Skill, not a read from the separately checked-out Helper repository.
  const fixture = await user("init065-native-pair");
  const { home, device } = fixture;
  const result = install(["--archive", community], { home }); assert.equal(result.status, 0, result.stderr);
  const installed = join(fixture.device, "engine", FRAMEWORK_VERSION);
  assert.equal(await realpath(installed), installed, "normal archive installs a real owned version directory");
  assert.equal(relative(await realpath(fixture.device), await realpath(installed)), join("engine", FRAMEWORK_VERSION));
  const skill = await readFile(join(fixture.device, "engine", FRAMEWORK_VERSION, "skill/mana-orchestrate/SKILL.md"), "utf8");
  assert.ok(skill.includes("Execution protocol: tcrn.host-execution-request.v1."));
  const contract = await readFile(join(installed, "specs/host-fallback-v1.md"), "utf8");
  assert.ok(contract.includes("execution-host-prepare"));
  assert.equal(contract, await readFile(join(repositoryRoot, "specs/host-fallback-v1.md"), "utf8"));
  const commands = spawnSync(process.execPath, [join(installed, "scripts/einzbern.mjs"), "commands"], { encoding: "utf8", env: { ...process.env, EINZBERN_HOME: device } });
  assert.equal(commands.status, 0, commands.stderr);
  const names = JSON.parse(commands.stdout).commands.map(c => c.name);
  for (const name of ["execution-host-prepare", "execution-host-record", "execution-host-evidence", "execution-codex-peer-record", "execution-codex-peer-evidence", "execution-antigravity-swarm-record", "execution-antigravity-swarm-evidence"]) assert.ok(names.includes(name));
  // This verifies the normal installation artifact, not an actual model's new-session reading.
});
