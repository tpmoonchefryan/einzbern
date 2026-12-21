// SPDX-License-Identifier: Apache-2.0
import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CLI, cli, scratch, rm, readBoot, readOptions, rawRequest, request } from "./portal-support.mjs";
import { portalFixture } from "./helpers/portal-fixture.mjs";
import { execFileSync, spawnSync } from "node:child_process";

async function waitForFile(path) {
  const deadline = Date.now() + 15000;
  for (;;) {
    try { await readFile(path); return; } catch { /* The held worker has not reached the gate yet. */ }
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${path}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

const portal = fileURLToPath(new URL("../portal.mjs", import.meta.url));
const worker = fileURLToPath(new URL("../../scripts/library-catalog-worker.mjs", import.meta.url));
const at = "2026-10-25T00:00:00Z";

async function registerSharedProject(fixture) {
  const created = await cli(["project-create", "--workspace", fixture.workspace, "--external-key", "SHARED", "--name", "Shared project", "--at", at], fixture.deviceEnv);
  const sharedProject = join(fixture.base, "shared-project");
  await mkdir(sharedProject);
  await cli(["library-register", "--project", sharedProject, "--library", fixture.workspace, "--project-id", created.record.id, "--at", at], fixture.deviceEnv);
  return created.record.id;
}

for (const explicit of [false, true]) test(`catalog reads real shared-library registrations and fresh metadata (${explicit ? "explicit bundled" : "default"})`, async t => {
  const fixture = await scratch("catalog-real-", `CATALOG-${explicit}`);
  const server = await portalFixture(t, "catalog-server-");
  t.after(async () => { await server.cleanup(); await rm(fixture.base, { recursive: true, force: true }); });
  const trace = join(server.base, "processes.jsonl"), observer = join(server.base, "observe.mjs");
  await writeFile(observer, 'import { appendFileSync } from "node:fs"; appendFileSync(process.env.CATALOG_TRACE, JSON.stringify({pid:process.pid,argv:process.argv})+"\\n");\n');
  const env = { ...process.env, ...fixture.deviceEnv, TCRN_PORTAL_ACTOR: "agent:test-catalog", CATALOG_TRACE: trace, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --import=${pathToFileURL(observer).href}` };
  if (explicit) env.TCRN_WORKFLOW_CLI = CLI;
  else delete env.TCRN_WORKFLOW_CLI;
  const { url } = await server.start([portal, "--library", fixture.workspace, "--port", "0"], { env });
  const { boot } = await readBoot(url);
  const before = (await request(url, "/api/libraries", readOptions(boot.token))).body.libraries;
  assert.equal(before.length, 2);
  const sharedId = await registerSharedProject(fixture);
  await cli(["project-update", "--workspace", fixture.workspace, "--id", fixture.projectId, "--name", "Fresh name", "--at", at], fixture.deviceEnv);
  const after = (await request(url, "/api/libraries", readOptions(boot.token))).body.libraries;
  assert.equal(after.length, 3);
  assert.equal(after.find(entry => entry.projectId === fixture.projectId).name, "Fresh name");
  assert.equal(after.find(entry => entry.projectId === sharedId).name, "Shared project");
  assert.equal(after.filter(entry => entry.libraryPath === fixture.workspace).length, 2);
  const processes = (await readFile(trace, "utf8")).trim().split("\n").map(JSON.parse);
  const workers = processes.filter(entry => entry.argv[1] === worker);
  assert.ok(workers.length >= 3, "startup and each catalog read use fresh workers");
  assert.equal(new Set(workers.map(entry => entry.pid)).size, workers.length);
  assert.equal(processes.filter(entry => entry.argv[1] === CLI && ["library-list", "project-list", "chain-identity"].includes(entry.argv[2])).length, 0);
  await rename(fixture.workspace, `${fixture.workspace}-original`);
  await cli(["init", "--workspace", fixture.workspace, "--project-name", "Wrong identity", "--at", at], fixture.deviceEnv);
  const refusedRefresh = (await request(url, "/api/libraries", readOptions(boot.token))).body.libraries;
  assert.deepEqual(refusedRefresh, after, "identity mismatch keeps the last good catalog");
});

test("worker keeps real missing-library degradation and rejects a replaced library identity", async t => {
  const fixture = await scratch("catalog-errors-", "CATALOG-ERRORS");
  t.after(() => rm(fixture.base, { recursive: true, force: true }));
  const read = () => JSON.parse(execFileSync(process.execPath, [worker], { env: { ...process.env, ...fixture.deviceEnv }, encoding: "utf8" }));
  const original = read();
  assert.equal(original.ok, true);
  assert.equal(original.entries.length, 2);
  await rename(fixture.workspace, `${fixture.workspace}-aside`);
  const absent = read();
  assert.equal(absent.ok, true);
  const entry = absent.entries.find(entry => entry.libraryPath === fixture.workspace);
  assert.equal(entry.name, null);
  assert.equal(entry.chain, null);
  await cli(["init", "--workspace", fixture.workspace, "--project-name", "Replacement", "--at", at], fixture.deviceEnv);
  const replaced = read();
  assert.equal(replaced.ok, false);
  assert.equal(replaced.reasonCode, "PORTAL_LIBRARY_IDENTITY_MISMATCH");
  assert.equal(replaced.detail.expected, original.entries.find(entry => entry.libraryPath === fixture.workspace).libraryId);
  assert.notEqual(replaced.detail.expected, replaced.detail.actual);
});

// Substitute only the CLI boundary in a fresh worker to control transient failures
// and registrations which cannot coexist in a healthy device registry.
function readWithCli(entries, failOnce) {
  const source = `
    const entries = ${JSON.stringify(entries)};
    const calls = [];
    process.on("exit", () => process.stderr.write(JSON.stringify(calls)));
    export function runCli([verb, , path], output) {
      if (verb === "library-list") return output.write(JSON.stringify({ entries }));
      calls.push([verb, path]);
      if (verb === ${JSON.stringify(failOnce)} && calls.filter(([v]) => v === verb).length === 1) throw Error("temporary");
      const records = entries.map(({ projectId }) => ({ id: projectId, name: "project-" + projectId }));
      output.write(JSON.stringify(verb === "project-list"
        ? { workspaceId: "A", records }
        : { libraryId: "A", identity: path }));
    }
  `;
  const preload = `
    import { registerHooks } from "node:module";
    registerHooks({ resolve(specifier, context, next) {
      if (context.parentURL?.endsWith("/library-catalog-worker.js") && specifier === "./index.js")
        return { shortCircuit: true, url: "data:text/javascript,${encodeURIComponent(source)}" };
      return next(specifier, context);
    } });
  `;
  const run = spawnSync(process.execPath, ["--no-warnings", "--import", "data:text/javascript," + encodeURIComponent(preload), worker], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  return { ...JSON.parse(run.stdout), calls: JSON.parse(run.stderr) };
}

test("worker retries only a failed command and keeps each project's own result", () => {
  const entries = [3, 1, 2].map(projectId => ({ projectId, projectPath: "/p" + projectId, libraryPath: "/a", libraryId: "A" }));
  for (const failed of ["project-list", "chain-identity"]) {
    const result = readWithCli(entries, failed);
    assert.equal(result.ok, true);
    for (const verb of ["project-list", "chain-identity"]) {
      assert.equal(result.calls.filter(([command]) => command === verb).length, verb === failed ? 2 : 1);
    }
    assert.deepEqual(result.entries.map(({ name, chain }) => [name, chain]), [
      failed === "project-list" ? [null, "/a"] : ["project-3", null],
      ["project-1", "/a"], ["project-2", "/a"],
    ]);
  }
});

test("worker distinguishes another path with the same ID and another ID at the same path", () => {
  const first = { projectId: 1, projectPath: "/p1", libraryPath: "/a", libraryId: "A" };
  const second = { ...first, projectId: 2, projectPath: "/p2" };
  const separate = readWithCli([first, { ...second, libraryPath: "/b" }]);
  assert.deepEqual(separate.entries.map(entry => entry.chain), ["/a", "/b"]);
  for (const verb of ["project-list", "chain-identity"]) {
    assert.deepEqual(separate.calls.filter(([command]) => command === verb).map(([, path]) => path).sort(), ["/a", "/b"]);
  }
  const replaced = readWithCli([first, { ...second, libraryId: "B" }]);
  assert.equal(replaced.reasonCode, "PORTAL_LIBRARY_IDENTITY_MISMATCH");
  assert.deepEqual(replaced.detail, { expected: "B", actual: "A" });
  assert.equal(replaced.calls.length, 4);
});

test("external wrapper retains per-command stderr behavior and failed refresh keeps the previous catalog", async t => {
  const fixture = await scratch("catalog-wrapper-", "CATALOG-WRAPPER");
  const server = await portalFixture(t, "catalog-wrapper-server-");
  t.after(async () => { await server.cleanup(); await rm(fixture.base, { recursive: true, force: true }); });
  const wrapper = join(server.base, "wrapper.mjs"), marker = join(server.base, "fail"), log = join(server.base, "calls.jsonl");
  await writeFile(wrapper, `import { spawnSync } from "node:child_process";
import { existsSync, appendFileSync } from "node:fs";
const args = process.argv.slice(2);
appendFileSync(${JSON.stringify(log)}, JSON.stringify(args)+"\\n");
if (args[0] === "library-list" && existsSync(${JSON.stringify(marker)})) args.push("--invalid-catalog-input");
const run = spawnSync(process.execPath, [${JSON.stringify(CLI)}, ...args], { encoding: "utf8" });
process.stdout.write(run.stdout ?? ""); process.stderr.write((run.stderr ?? "") + "wrapper stderr\\n"); process.exitCode = run.status ?? 1;
`);
  const { url } = await server.start([portal, "--library", fixture.workspace, "--port", "0"], { env: { ...process.env, ...fixture.deviceEnv, TCRN_PORTAL_ACTOR: "agent:test-catalog", TCRN_WORKFLOW_CLI: wrapper } });
  const { boot } = await readBoot(url);
  const sharedId = await registerSharedProject(fixture);
  const offset = (await readFile(log, "utf8")).length;
  const before = (await request(url, "/api/libraries", readOptions(boot.token))).body.libraries;
  assert.equal(before.length, 3);
  assert.equal(before.find(entry => entry.projectId === sharedId).name, "Shared project");
  const refreshCalls = (await readFile(log, "utf8")).slice(offset).trim().split("\n").map(JSON.parse);
  for (const verb of ["project-list", "chain-identity"]) {
    assert.equal(refreshCalls.filter(args => args[0] === verb && args[2] === fixture.workspace).length, 2);
  }
  await writeFile(marker, "fail catalog input\n");
  const refresh = await request(url, "/api/libraries", readOptions(boot.token));
  assert.deepEqual(refresh.body.libraries, before);
  assert.deepEqual(refresh.body.catalogStatus, { ok: false, reasonCode: "PORTAL_CLI_UNAVAILABLE" }, "a preserved snapshot is visibly stale after a failed refresh");
  assert.equal(refresh.body.reasonCode, "PORTAL_LIBRARY_CATALOG_STALE");
  const calls = (await readFile(log, "utf8")).trim().split("\n").map(JSON.parse);
  assert.ok(calls.filter(args => args[0] === "library-list").length >= 3);
  assert.ok(calls.filter(args => args[0] === "project-list").length >= 4);
  assert.ok(calls.filter(args => args[0] === "chain-identity").length >= 4);
});

test("a successful empty registry clears Atelier selection and refuses old selection and protected writes", async t => {
  const fixture = await scratch("catalog-empty-", "CATALOG-EMPTY");
  const server = await portalFixture(t, "catalog-empty-server-");
  t.after(async () => { await server.cleanup(); await rm(fixture.base, { recursive: true, force: true }); });
  const { url } = await server.start([portal, "--library", fixture.workspace, "--port", "0"], { env: { ...process.env, ...fixture.deviceEnv, TCRN_PORTAL_ACTOR: "agent:test-catalog", TCRN_WORKFLOW_CLI: CLI } });
  const { boot } = await readBoot(url);
  const before = await request(url, "/api/libraries", readOptions(boot.token));
  assert.equal(before.body.libraries.length, 2);
  const oldLibrary = before.body.selected;

  for (const [index, projectPath] of [fixture.proseRoot, fixture.second.project].entries()) {
    const removed = await cli(["library-unregister", "--project", projectPath, "--at", new Date(Date.parse(at) + index * 1000).toISOString(), "--yes", "true"], fixture.deviceEnv);
    assert.equal(removed.reasonCode, "LIBRARY_UNREGISTERED");
  }

  const empty = await request(url, "/api/libraries", readOptions(boot.token));
  assert.deepEqual(empty.body.libraries, []);
  assert.equal(empty.body.selected, null);
  assert.deepEqual(empty.body.catalogStatus, { ok: true, reasonCode: "PORTAL_LIBRARY_CATALOG_CURRENT" });
  assert.deepEqual((await cli(["library-list"], fixture.deviceEnv)).entries, []);

  const target = { epoch: boot.epoch, libraryId: oldLibrary.libraryId, projectPath: oldLibrary.projectPath, projectId: oldLibrary.configurationProjectId };
  const oldSelection = await request(url, "/api/library", {
    method: "POST",
    headers: { "content-type": "application/json", "x-portal-token": boot.token, "x-configuration-target": JSON.stringify(target) },
    body: JSON.stringify({ library: oldLibrary.projectPath }),
  });
  assert.deepEqual([oldSelection.response.status, oldSelection.body.reasonCode], [404, "PORTAL_LIBRARY_UNKNOWN"]);

  const protectedWrite = await request(url, "/api/settings", {
    method: "POST",
    headers: { "content-type": "application/json", "x-portal-token": boot.token, "x-configuration-target": JSON.stringify(target) },
    body: JSON.stringify({ key: "artifact.language", value: "fr" }),
  });
  assert.deepEqual([protectedWrite.response.status, protectedWrite.body.reasonCode], [409, "PORTAL_LIBRARY_SELECTION_EMPTY"]);
  assert.equal((await cli(["library-list"], fixture.deviceEnv)).entries.length, 0, "the refused write leaves the directory empty");
});

test("a pending HTML boot follows a later confirmed empty registry", async t => {
  const fixture = await scratch("catalog-empty-boot-race-", "CATALOG-EMPTY-BOOT-RACE");
  const server = await portalFixture(t, "catalog-empty-boot-race-server-");
  t.after(async () => { await server.cleanup(); await rm(fixture.base, { recursive: true, force: true }); });
  const ready = join(server.base, "html-held"), hold = join(server.base, "hold-html"), release = join(server.base, "release-html");
  const hook = join(server.base, "hold-html.mjs");
  const html = fileURLToPath(new URL("../index.html", import.meta.url));
  await writeFile(hook, `
import { syncBuiltinESMExports } from "node:module";
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
const original = fs.readFile;
fs.readFile = async function (path, ...args) {
  const value = await original.call(this, path, ...args);
  if (path === process.env.CATALOG_BOOT_HTML && existsSync(process.env.CATALOG_BOOT_HOLD) && !existsSync(process.env.CATALOG_BOOT_READY)) {
    await fs.writeFile(process.env.CATALOG_BOOT_READY, "held");
    const deadline = Date.now() + 12000;
    while (!existsSync(process.env.CATALOG_BOOT_RELEASE)) {
      if (Date.now() >= deadline) throw Error("HTML boot gate timed out");
      await delay(10);
    }
  }
  return value;
};
syncBuiltinESMExports();
`);
  const { url } = await server.start(["--import", pathToFileURL(hook).href, portal, "--library", fixture.workspace, "--port", "0"], { env: {
    ...process.env, ...fixture.deviceEnv, TCRN_PORTAL_ACTOR: "agent:test-catalog", TCRN_WORKFLOW_CLI: CLI,
    CATALOG_BOOT_HTML: html, CATALOG_BOOT_READY: ready, CATALOG_BOOT_HOLD: hold, CATALOG_BOOT_RELEASE: release,
  } });
  const { boot } = await readBoot(url);
  assert.equal(boot.library.projectPath, fixture.proseRoot);
  await writeFile(hold, "hold\n");
  const pendingBoot = (async () => {
    const htmlPage = (await rawRequest(url, "/", { headers: { "x-portal-token": boot.token } })).body;
    assert.equal(typeof htmlPage, "string");
    assert.ok(!htmlPage.includes("__ATELIER_BOOTSTRAP__"));
    return JSON.parse(htmlPage.match(/<script id="atelier-bootstrap" type="application\/json">(\{.*\})<\/script>/u)[1]);
  })();
  try {
    await waitForFile(ready);
    for (const [index, projectPath] of [fixture.proseRoot, fixture.second.project].entries()) {
      const removed = await cli(["library-unregister", "--project", projectPath, "--at", new Date(Date.parse(at) + (index + 10) * 1000).toISOString(), "--yes", "true"], fixture.deviceEnv);
      assert.equal(removed.reasonCode, "LIBRARY_UNREGISTERED");
    }
    const current = (await request(url, "/api/libraries", readOptions(boot.token))).body;
    assert.deepEqual(current.libraries, []);
    assert.equal(current.selected, null);
    assert.equal(current.catalogStatus.ok, true);

    await writeFile(release, "release\n");
    const late = await pendingBoot;
    assert.deepEqual(late.libraries, []);
    assert.deepEqual(late.registryStatus, { ok: true, reasonCode: "PORTAL_LIBRARY_CATALOG_CURRENT" });
    assert.equal(late.library, null);
    assert.equal(late.libraryName, null);
    assert.equal(late.workspace, null);
    assert.equal(late.epoch, current.epoch);
  } finally {
    await writeFile(release, "release\n");
    await pendingBoot.catch(() => {});
  }
});

test("an HTML boot waits for device preferences before taking its registry snapshot", async t => {
  const fixture = await scratch("catalog-preference-boot-", "CATALOG-PREFERENCE-BOOT");
  const server = await portalFixture(t, "catalog-preference-boot-server-");
  t.after(async () => { await server.cleanup(); await rm(fixture.base, { recursive: true, force: true }); });
  const hold = join(server.base, "hold-preferences");
  const reached = join(server.base, "preferences-held");
  const release = join(server.base, "release-preferences");
  const preload = join(server.base, "hold-preferences.mjs");
  await writeFile(preload, `
import { existsSync, writeFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
if (process.argv[2] === "machine-settings-catalog" && existsSync(process.env.CATALOG_PREFERENCE_HOLD)) {
  writeFileSync(process.env.CATALOG_PREFERENCE_REACHED, "held");
  const deadline = Date.now() + 30000;
  while (!existsSync(process.env.CATALOG_PREFERENCE_RELEASE)) {
    if (Date.now() >= deadline) throw Error("machine preference read timed out");
    await delay(10);
  }
}
`);
  const env = {
    ...process.env,
    ...fixture.deviceEnv,
    TCRN_PORTAL_ACTOR: "agent:test-catalog",
    TCRN_WORKFLOW_CLI: CLI,
    NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --import=${pathToFileURL(preload).href}`.trim(),
    CATALOG_PREFERENCE_HOLD: hold,
    CATALOG_PREFERENCE_REACHED: reached,
    CATALOG_PREFERENCE_RELEASE: release,
  };
  const { url } = await server.start([portal, "--library", fixture.workspace, "--port", "0"], { env });
  const { boot } = await readBoot(url);
  assert.equal(boot.libraries.length, 2);

  await writeFile(hold, "hold\n");
  const bootPromise = readBoot(url);
  try {
    await waitForFile(reached);
    for (const [index, projectPath] of [fixture.proseRoot, fixture.second.project].entries()) {
      const removed = await cli(["library-unregister", "--project", projectPath, "--at", new Date(Date.parse(at) + (index + 10) * 1000).toISOString(), "--yes", "true"], fixture.deviceEnv);
      assert.equal(removed.reasonCode, "LIBRARY_UNREGISTERED");
    }
    const current = (await request(url, "/api/libraries", readOptions(boot.token))).body;
    assert.deepEqual(current.libraries, []);
    assert.equal(current.selected, null);
    assert.equal(current.epoch, boot.epoch + 1);
    assert.equal(current.catalogStatus.ok, true);

    await writeFile(release, "release\n");
    const { boot: late } = await bootPromise;
    assert.deepEqual(late.libraries, current.libraries);
    assert.equal(late.library, current.selected);
    assert.equal(late.epoch, current.epoch);
    assert.deepEqual(late.registryStatus, { ok: true, reasonCode: "PORTAL_LIBRARY_CATALOG_CURRENT" });
  } finally {
    await writeFile(release, "release\n");
    await bootPromise.catch(() => {});
  }
});

test("a failed HTML registry refresh keeps the last confirmed empty selection and epoch", async t => {
  const fixture = await scratch("catalog-failed-empty-boot-", "CATALOG-FAILED-EMPTY-BOOT");
  const server = await portalFixture(t, "catalog-failed-empty-boot-server-");
  t.after(async () => { await server.cleanup(); await rm(fixture.base, { recursive: true, force: true }); });
  const hold = join(server.base, "hold-preferences"), reached = join(server.base, "preferences-held"), release = join(server.base, "release-preferences");
  const preload = join(server.base, "hold-preferences.mjs");
  await writeFile(preload, `
import { existsSync, writeFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
if (process.argv[2] === "machine-settings-catalog" && existsSync(process.env.CATALOG_PREFERENCE_HOLD)) {
  writeFileSync(process.env.CATALOG_PREFERENCE_REACHED, "held");
  const deadline = Date.now() + 30000;
  while (!existsSync(process.env.CATALOG_PREFERENCE_RELEASE)) {
    if (Date.now() >= deadline) throw Error("machine preference read timed out");
    await delay(10);
  }
}
`);
  const { url } = await server.start(["--import", pathToFileURL(preload).href, portal, "--library", fixture.workspace, "--port", "0"], { env: {
    ...process.env,
    ...fixture.deviceEnv,
    TCRN_PORTAL_ACTOR: "agent:test-catalog",
    TCRN_WORKFLOW_CLI: CLI,
    NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --import=${pathToFileURL(preload).href}`.trim(),
    CATALOG_PREFERENCE_HOLD: hold,
    CATALOG_PREFERENCE_REACHED: reached,
    CATALOG_PREFERENCE_RELEASE: release,
  } });
  const { boot } = await readBoot(url);
  await writeFile(hold, "hold\n");
  const pendingBoot = (async () => {
    const html = (await rawRequest(url, "/", { headers: { "x-portal-token": boot.token } })).body;
    assert.equal(typeof html, "string");
    return JSON.parse(html.match(/<script id="atelier-bootstrap" type="application\/json">(\{.*\})<\/script>/u)[1]);
  })();
  try {
    await waitForFile(reached);
    for (const [index, projectPath] of [fixture.proseRoot, fixture.second.project].entries()) {
      const removed = await cli(["library-unregister", "--project", projectPath, "--at", new Date(Date.parse(at) + (index + 10) * 1000).toISOString(), "--yes", "true"], fixture.deviceEnv);
      assert.equal(removed.reasonCode, "LIBRARY_UNREGISTERED");
    }
    const current = (await request(url, "/api/libraries", readOptions(boot.token))).body;
    assert.deepEqual(current.libraries, []);
    assert.equal(current.selected, null);
    assert.equal(current.catalogStatus.ok, true);

    const registry = join(fixture.deviceEnv.EINZBERN_HOME, "registry.json");
    const confirmedRegistry = await readFile(registry);
    await writeFile(registry, JSON.stringify({ schemaVersion: "unreadable-fixture", entries: "unavailable" }));
    await writeFile(release, "release\n");
    const late = await pendingBoot;
    assert.deepEqual(late.libraries, []);
    assert.equal(late.library, null);
    assert.equal(late.workspace, null);
    assert.equal(late.proseRoot, null);
    assert.equal(late.epoch, current.epoch);
    assert.deepEqual(late.registryStatus, { ok: false, reasonCode: "LIBRARY_REGISTRY_INVALID" });
    await writeFile(registry, confirmedRegistry);
  } finally {
    await writeFile(release, "release\n");
    await pendingBoot.catch(() => {});
    await server.cleanup();
  }
});

test("a delayed positive catalog read cannot restore registrations after a newer empty read", async t => {
  const fixture = await scratch("catalog-stale-positive-", "CATALOG-STALE-POSITIVE");
  const server = await portalFixture(t, "catalog-stale-positive-server-");
  t.after(async () => { await server.cleanup(); await rm(fixture.base, { recursive: true, force: true }); });
  const hold = join(server.base, "hold-catalog"), started = join(server.base, "catalog-held"), release = join(server.base, "release-catalog");
  const wrapper = join(server.base, "catalog-hold-wrapper.mjs");
  await writeFile(wrapper, `import { spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
const args = process.argv.slice(2);
const actual = spawnSync(process.execPath, [${JSON.stringify(CLI)}, ...args], { encoding: "utf8" });
if (args[0] === "library-list" && existsSync(process.env.CATALOG_HOLD) && !existsSync(process.env.CATALOG_STARTED)) {
  writeFileSync(process.env.CATALOG_STARTED, "held\\n");
  while (!existsSync(process.env.CATALOG_RELEASE)) await new Promise((resolve) => setTimeout(resolve, 10));
}
process.stdout.write(actual.stdout ?? ""); process.stderr.write(actual.stderr ?? ""); process.exitCode = actual.status ?? 1;
`);
  const { url } = await server.start([portal, "--library", fixture.workspace, "--port", "0"], { env: {
    ...process.env, ...fixture.deviceEnv, TCRN_PORTAL_ACTOR: "agent:test-catalog", TCRN_WORKFLOW_CLI: wrapper,
    CATALOG_HOLD: hold, CATALOG_STARTED: started, CATALOG_RELEASE: release,
  } });
  const { boot } = await readBoot(url);
  await writeFile(hold, "hold\\n");
  const oldRead = request(url, "/api/libraries", readOptions(boot.token));
  await waitForFile(started);

  for (const [index, projectPath] of [fixture.proseRoot, fixture.second.project].entries()) {
    const removed = await cli(["library-unregister", "--project", projectPath, "--at", new Date(Date.parse(at) + (index + 10) * 1000).toISOString(), "--yes", "true"], fixture.deviceEnv);
    assert.equal(removed.reasonCode, "LIBRARY_UNREGISTERED");
  }
  const empty = await request(url, "/api/libraries", readOptions(boot.token));
  assert.deepEqual(empty.body.libraries, []);
  assert.equal(empty.body.selected, null);

  await writeFile(release, "release\\n");
  const delayed = await oldRead;
  assert.deepEqual(delayed.body.libraries, [], "the delayed positive read answers with the newer confirmed empty registry");
  assert.equal(delayed.body.selected, null);
});

test("a superseded selection read cannot select from the last positive catalog", async t => {
  const fixture = await scratch("catalog-stale-selection-", "CATALOG-STALE-SELECTION");
  const server = await portalFixture(t, "catalog-stale-selection-server-");
  t.after(async () => { await server.cleanup(); await rm(fixture.base, { recursive: true, force: true }); });
  const raceMode = join(server.base, "catalog-race-mode");
  const countPath = join(server.base, "catalog-race-count");
  const firstStarted = join(server.base, "catalog-first-held");
  const firstFinished = join(server.base, "catalog-first-finished");
  const secondStarted = join(server.base, "catalog-second-held");
  const releaseFirst = join(server.base, "catalog-release-first");
  const releaseSecond = join(server.base, "catalog-release-second");
  const wrapper = join(server.base, "catalog-selection-race-wrapper.mjs");
  await writeFile(wrapper, `import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const args = process.argv.slice(2);
const run = spawnSync(process.execPath, [${JSON.stringify(CLI)}, ...args], { encoding: "utf8" });
if (args[0] === "library-list" && existsSync(process.env.CATALOG_RACE_MODE)) {
  const count = existsSync(process.env.CATALOG_RACE_COUNT) ? Number(readFileSync(process.env.CATALOG_RACE_COUNT, "utf8")) + 1 : 1;
  writeFileSync(process.env.CATALOG_RACE_COUNT, String(count));
  if (count === 1 || count === 2) {
    const started = count === 1 ? process.env.CATALOG_FIRST_STARTED : process.env.CATALOG_SECOND_STARTED;
    const release = count === 1 ? process.env.CATALOG_RELEASE_FIRST : process.env.CATALOG_RELEASE_SECOND;
    writeFileSync(started, "held\\n");
    while (!existsSync(release)) await new Promise(resolve => setTimeout(resolve, 10));
    if (count === 1) writeFileSync(process.env.CATALOG_FIRST_FINISHED, "finished\\n");
  }
}
process.stdout.write(run.stdout ?? ""); process.stderr.write(run.stderr ?? ""); process.exitCode = run.status ?? 1;
`);
  const { url } = await server.start([portal, "--library", fixture.workspace, "--port", "0"], { env: {
    ...process.env, ...fixture.deviceEnv, TCRN_PORTAL_ACTOR: "agent:test-catalog", TCRN_WORKFLOW_CLI: wrapper,
    CATALOG_RACE_MODE: raceMode, CATALOG_RACE_COUNT: countPath,
    CATALOG_FIRST_STARTED: firstStarted, CATALOG_FIRST_FINISHED: firstFinished, CATALOG_SECOND_STARTED: secondStarted,
    CATALOG_RELEASE_FIRST: releaseFirst, CATALOG_RELEASE_SECOND: releaseSecond,
  } });
  const { boot } = await readBoot(url);
  const oldLibrary = (await request(url, "/api/libraries", readOptions(boot.token))).body.selected;

  for (const [index, projectPath] of [fixture.proseRoot, fixture.second.project].entries()) {
    const removed = await cli(["library-unregister", "--project", projectPath, "--at", new Date(Date.parse(at) + (index + 30) * 1000).toISOString(), "--yes", "true"], fixture.deviceEnv);
    assert.equal(removed.reasonCode, "LIBRARY_UNREGISTERED");
  }

  await writeFile(raceMode, "start\\n");
  const stalePost = request(url, "/api/library", {
    method: "POST",
    headers: { "content-type": "application/json", "x-portal-token": boot.token },
    body: JSON.stringify({ library: oldLibrary.projectPath }),
  });
  await waitForFile(firstStarted);
  const laterGet = request(url, "/api/libraries", readOptions(boot.token));
  await waitForFile(secondStarted);

  await writeFile(releaseFirst, "release\\n");
  await waitForFile(firstFinished);
  const returnedBeforeConfirmation = await Promise.race([
    stalePost.then(() => true),
    new Promise(resolve => setTimeout(() => resolve(false), 100)),
  ]);
  assert.equal(returnedBeforeConfirmation, false, "selection waits for the overlapping directory confirmation before rejecting the removed target");
  await writeFile(releaseSecond, "release\\n");
  const refused = await stalePost;
  assert.deepEqual([refused.response.status, refused.body.reasonCode], [404, "PORTAL_LIBRARY_UNKNOWN"]);

  const empty = await laterGet;
  assert.deepEqual(empty.body.libraries, []);
  assert.equal(empty.body.selected, null);
  assert.deepEqual(empty.body.catalogStatus, { ok: true, reasonCode: "PORTAL_LIBRARY_CATALOG_CURRENT" });
  const oldSelection = await request(url, "/api/library", {
    method: "POST",
    headers: { "content-type": "application/json", "x-portal-token": boot.token },
    body: JSON.stringify({ library: oldLibrary.projectPath }),
  });
  assert.deepEqual([oldSelection.response.status, oldSelection.body.reasonCode], [404, "PORTAL_LIBRARY_UNKNOWN"]);
});

test("a switch can finish after a newer read confirms the same directory", async t => {
  const fixture = await scratch("catalog-same-directory-switch-", "CATALOG-SAME-DIRECTORY-SWITCH");
  const server = await portalFixture(t, "catalog-same-directory-switch-server-");
  t.after(async () => { await server.cleanup(); await rm(fixture.base, { recursive: true, force: true }); });
  const hold = join(server.base, "hold-selection-read"), started = join(server.base, "selection-read-held"), release = join(server.base, "release-selection-read");
  const wrapper = join(server.base, "catalog-switch-wrapper.mjs");
  await writeFile(wrapper, `import { spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
const args = process.argv.slice(2);
const result = spawnSync(process.execPath, [${JSON.stringify(CLI)}, ...args], { encoding: "utf8" });
if (args[0] === "library-list" && existsSync(process.env.CATALOG_SWITCH_HOLD) && !existsSync(process.env.CATALOG_SWITCH_STARTED)) {
  writeFileSync(process.env.CATALOG_SWITCH_STARTED, "held\\n");
  while (!existsSync(process.env.CATALOG_SWITCH_RELEASE)) await new Promise(resolve => setTimeout(resolve, 10));
}
process.stdout.write(result.stdout ?? ""); process.stderr.write(result.stderr ?? ""); process.exitCode = result.status ?? 1;
`);
  const { url } = await server.start([portal, "--library", fixture.workspace, "--port", "0"], { env: {
    ...process.env,
    ...fixture.deviceEnv,
    TCRN_PORTAL_ACTOR: "agent:test-catalog",
    TCRN_WORKFLOW_CLI: wrapper,
    CATALOG_SWITCH_HOLD: hold,
    CATALOG_SWITCH_STARTED: started,
    CATALOG_SWITCH_RELEASE: release,
  } });
  const { boot } = await readBoot(url);
  await writeFile(hold, "hold\n");
  const switching = request(url, "/api/library", {
    method: "POST",
    headers: { "content-type": "application/json", "x-portal-token": boot.token },
    body: JSON.stringify({ library: fixture.second.project }),
  });
  try {
    await waitForFile(started);
    const confirmed = (await request(url, "/api/libraries", readOptions(boot.token))).body;
    assert.deepEqual(confirmed.libraries.map((entry) => entry.projectPath).sort(), boot.libraries.map((entry) => entry.projectPath).sort());
    assert.equal(confirmed.catalogStatus.ok, true);
    assert.equal(confirmed.selected.projectPath, fixture.proseRoot);

    await writeFile(release, "release\n");
    const selected = await switching;
    assert.deepEqual([selected.response.status, selected.body.reasonCode], [200, "PORTAL_LIBRARY_SELECTED"]);
    const after = (await request(url, "/api/libraries", readOptions(boot.token))).body;
    assert.equal(after.selected.projectPath, fixture.second.project);
  } finally {
    await writeFile(release, "release\n");
    await switching.catch(() => {});
    await server.cleanup();
  }
});

test("a library switch succeeds on its first request after the selected registration was removed", async t => {
  const fixture = await scratch("catalog-switch-after-remove-", "CATALOG-SWITCH-AFTER-REMOVE");
  const server = await portalFixture(t, "catalog-switch-after-remove-server-");
  t.after(async () => { await server.cleanup(); await rm(fixture.base, { recursive: true, force: true }); });
  const { url } = await server.start([portal, "--library", fixture.workspace, "--port", "0"], { env: { ...process.env, ...fixture.deviceEnv, TCRN_PORTAL_ACTOR: "agent:test-catalog" } });
  const { boot } = await readBoot(url);
  const removed = await cli(["library-unregister", "--project", fixture.proseRoot, "--at", new Date(Date.parse(at) + 20000).toISOString(), "--yes", "true"], fixture.deviceEnv);
  assert.equal(removed.reasonCode, "LIBRARY_UNREGISTERED");
  const selected = await request(url, "/api/library", {
    method: "POST",
    headers: { "content-type": "application/json", "x-portal-token": boot.token },
    body: JSON.stringify({ library: fixture.second.project }),
  });
  assert.deepEqual([selected.response.status, selected.body.reasonCode], [200, "PORTAL_LIBRARY_SELECTED"]);
  assert.equal(selected.body.library.projectPath, fixture.second.project);
});

test("a delayed path match cannot select a registration removed by a confirmed catalog refresh", async t => {
  const fixture = await scratch("catalog-match-removed-", "CATALOG-MATCH-REMOVED");
  const server = await portalFixture(t, "catalog-match-removed-server-");
  t.after(async () => { await server.cleanup(); await rm(fixture.base, { recursive: true, force: true }); });
  const hold = join(server.base, "match-hold"), ready = join(server.base, "match-ready"), release = join(server.base, "match-release");
  const hook = join(server.base, "pause-realpath.mjs");
  await writeFile(hook, `import { syncBuiltinESMExports } from "node:module";
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
const realpath = fs.realpath;
fs.realpath = async function (path, ...args) {
  const value = await realpath.call(this, path, ...args);
  if (path === process.env.CATALOG_MATCH_PATH && existsSync(process.env.CATALOG_MATCH_HOLD)
      && !existsSync(process.env.CATALOG_MATCH_READY)) {
    await fs.writeFile(process.env.CATALOG_MATCH_READY, "held");
    const deadline = Date.now() + 15000;
    while (!existsSync(process.env.CATALOG_MATCH_RELEASE)) {
      if (Date.now() >= deadline) throw Error("test gate timed out");
      await delay(10);
    }
  }
  return value;
};
syncBuiltinESMExports();
`);
  const { url } = await server.start(["--import", pathToFileURL(hook).href, portal, "--library", fixture.workspace, "--port", "0"], { env: {
    ...process.env, ...fixture.deviceEnv, TCRN_PORTAL_ACTOR: "agent:test-catalog",
    CATALOG_MATCH_PATH: fixture.second.project, CATALOG_MATCH_HOLD: hold, CATALOG_MATCH_READY: ready, CATALOG_MATCH_RELEASE: release,
  } });
  const { boot } = await readBoot(url);
  const before = (await request(url, "/api/libraries", readOptions(boot.token))).body;
  assert.equal(before.libraries.length, 2);
  assert.equal(before.selected.projectPath, fixture.proseRoot);
  await writeFile(hold, "hold");
  const pending = request(url, "/api/library", {
    method: "POST",
    headers: { ...readOptions(boot.token).headers, "content-type": "application/json" },
    body: JSON.stringify({ library: fixture.second.project }),
  });
  try {
    await waitForFile(ready);
    const removed = await cli(["library-unregister", "--project", fixture.second.project, "--at", new Date(Date.parse(at) + 60_000).toISOString(), "--yes", "true"], fixture.deviceEnv);
    assert.equal(removed.reasonCode, "LIBRARY_UNREGISTERED");
    const confirmed = (await request(url, "/api/libraries", readOptions(boot.token))).body;
    assert.deepEqual(confirmed.libraries.map(entry => entry.projectPath), [fixture.proseRoot]);
    assert.equal(confirmed.selected.projectPath, fixture.proseRoot);
    await writeFile(release, "release");
    const late = await pending;
    assert.deepEqual([late.response.status, late.body.reasonCode], [409, "PORTAL_LIBRARY_CATALOG_SUPERSEDED"]);
    const knowledge = await request(url, "/api/knowledge", readOptions(boot.token));
    assert.equal(knowledge.response.status, 200);
    assert.equal(JSON.parse(knowledge.response.headers.get("x-portal-served-target")).projectPath, fixture.proseRoot);
  } finally {
    await writeFile(release, "release");
    await pending.catch(() => {});
  }
});
