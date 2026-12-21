// SPDX-License-Identifier: Apache-2.0
// TCRN-CROSS-INIT-115: OpenCode V2 as a host. Exercises config root/selection, version probe,
// managed zero-dependency local server bridge plugin, hook runtime & read window guard,
// subagent profiles with #variant effort mapping, setup/doctor/uninstall and policy resolution.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, mkdir, readFile, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import { writeNodeExecutable } from "./helpers/executable-fixture.mjs";
import { HOST_HOOK_HOSTS, planHostHooks } from "../dist/build/packages/core/src/host-hooks.js";
import { hookHost, hookProtocolOutput } from "../dist/build/packages/core/src/hook-recall.js";
import {
  applyOpenCodePlugin,
  applyOpenCodeProfiles,
  inspectOpenCodeProfile,
  openCodeSidebar,
  renderOpenCodeSidebar,
  opencodeConfigRoot,
  opencodePluginFile,
  opencodePluginOwnership,
  opencodeProfileModel,
  opencodeProfileName,
  opencodeProfileOwnership,
  opencodeSelectionStatus,
  planOpenCodePlugin,
  planOpenCodeProfiles,
  probeOpenCodeHost,
  renderOpenCodePlugin,
  renderOpenCodeProfile,
} from "../dist/build/packages/core/src/opencode-host.js";
import { validateHostCapabilities } from "../dist/build/packages/core/src/host-capabilities.js";
import { applyEngineModelPolicySet } from "../dist/build/packages/core/src/engine-model-policy.js";
import { SetupRecorder, applyHooks, planHooks } from "../dist/build/packages/core/src/setup-fresh.js";
import { runDoctor } from "../dist/build/packages/core/src/doctor.js";
import { MODEL_POLICY_HOST_TABS } from "../dist/build/packages/core/src/vocabulary.js";
import { initializeLibrary, registerLibrary, setWorkspaceSetting } from "../dist/build/packages/core/src/index.js";
import { runCli } from "../dist/build/packages/cli/src/index.js";
import { runHookEvent } from "../scripts/einzbern-hook.mjs";

const repositoryRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const SAVED_ENV = ["EINZBERN_HOST", "EINZBERN_HOME", "DEVIN_PROJECT_DIR", "CLAUDE_PROJECT_DIR", "XDG_CONFIG_HOME", "HOME", "USERPROFILE"];
const authorization = { decidedIn: `minutes:${"a".repeat(24)}#D1`, libraryId: `library:${"b".repeat(24)}`, target: "models.engine-policy" };

async function fixture(t) {
  const root = await realpath(await mkdtemp(join(tmpdir(), "einzbern-opencode-")));
  const saved = Object.fromEntries(SAVED_ENV.map((name) => [name, process.env[name]]));
  const exitCode = process.exitCode;
  for (const name of ["EINZBERN_HOST", "DEVIN_PROJECT_DIR", "CLAUDE_PROJECT_DIR", "XDG_CONFIG_HOME"]) delete process.env[name];
  t.after(async () => {
    for (const name of SAVED_ENV) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
    process.exitCode = exitCode;
    await rm(root, { recursive: true, force: true });
  });
  const f = { root, home: join(root, "home"), deviceHome: join(root, "home", ".einzbern"), project: join(root, "project") };
  for (const directory of [f.home, f.deviceHome, f.project]) await mkdir(directory, { recursive: true });
  f.config = opencodeConfigRoot({ home: f.home, env: {} });
  f.pluginFile = opencodePluginFile({ home: f.home, env: {} });
  return f;
}

const tier = (order, category, model, effort = "default") => ({ order, category, runner: "opencode", model, effort, note: "" });
function policy(tiers) {
  return {
    categories: ["flagship", "main", "economy"].map((id, index) => ({ id, name: id, description: "", order: index + 1 })),
    tiers,
    escalation: { enabled: true, threshold: 2, ceiling: "main" },
  };
}
const savePolicy = (deviceHome, tiers, occurredAt = "2026-12-11T00:00:00Z") => applyEngineModelPolicySet({ home: deviceHome, host: "opencode", policy: policy(tiers), occurredAt, actor: "agent:opencode", authorization });
async function hookLog(deviceHome) {
  const text = await readFile(join(deviceHome, "log", "hook.ndjson"), "utf8").catch(() => "");
  return text.split("\n").filter(Boolean).map((line) => JSON.parse(line));
}

test("INIT115-1: configuration root stays inside home and directory existence is selection evidence", async (t) => {
  const f = await fixture(t);
  assert.equal(opencodeConfigRoot({ home: f.home, env: {}, platform: "linux" }), join(f.home, ".config", "opencode"));
  assert.equal(opencodeConfigRoot({ home: f.home, env: { XDG_CONFIG_HOME: join(f.home, "xdg") }, platform: "linux" }), join(f.home, "xdg", "opencode"));
  for (const value of [join(f.root, "elsewhere"), "relative", f.home]) {
    assert.equal(opencodeConfigRoot({ home: f.home, env: { XDG_CONFIG_HOME: value }, platform: "linux" }), join(f.home, ".config", "opencode"));
  }
  assert.equal(opencodeConfigRoot({ home: f.home, opencodeConfigHome: join(f.root, "explicit") }), join(f.root, "explicit"));
  assert.equal(opencodePluginFile({ home: f.home, env: {} }), join(f.home, ".config", "opencode", "plugins", "einzbern", "index.js"));

  assert.equal(opencodeSelectionStatus({ home: f.home, env: {} }), "not-selected");
  assert.equal(await planOpenCodePlugin({ home: f.home, env: {}, deviceHome: f.deviceHome }), null);
  assert.equal(await planOpenCodeProfiles({ home: f.home, env: {}, tiers: [tier(10, "main", "openai/gpt-5.4")] }), null);
  await mkdir(dirname(f.config), { recursive: true });
  await writeFile(f.config, "not a directory");
  assert.equal(opencodeSelectionStatus({ home: f.home, env: {} }), "unknown");
  await rm(f.config);
  await mkdir(f.config);
  assert.equal(opencodeSelectionStatus({ home: f.home, env: {} }), "selected");
  assert.ok(HOST_HOOK_HOSTS.includes("opencode"));
  assert.ok(MODEL_POLICY_HOST_TABS.includes("opencode"));
  assert.throws(() => planHostHooks({ host: "opencode", scope: "user", deviceHome: f.deviceHome }), { reasonCode: "HOST_HOOKS_HOST_NOT_FILE_BASED" });
});

test("INIT115-2: probe reads CLI version and macOS Desktop bundle without claiming selection", async (t) => {
  const f = await fixture(t);
  const bin = join(f.root, "bin");
  await mkdir(bin);
  const fake = await writeNodeExecutable(join(bin, "opencode"), "console.log('opencode v2.5.1');");
  const bundle = join(f.root, "OpenCode.app");
  await mkdir(join(bundle, "Contents"), { recursive: true });
  const plist = (name) => `<plist><dict><key>CFBundleName</key><string>${name}</string><key>CFBundleShortVersionString</key><string>2.5.1</string></dict></plist>`;
  await writeFile(join(bundle, "Contents", "Info.plist"), plist("OpenCode"));
  const seen = probeOpenCodeHost({ home: f.home, executable: fake, desktopBundlePath: bundle, now: "2026-12-11T00:00:00Z" });
  assert.deepEqual(seen.cli, { status: "available", executable: fake, version: "2.5.1", versionEvidence: "opencode --version" });
  assert.deepEqual(seen.desktop, { status: "available", bundlePath: bundle, version: "2.5.1" });
  assert.equal(seen.selected, "unknown");
  assert.equal(seen.subagentFirstWork.status, "unknown");
  assert.equal(existsSync(f.config), false, "probing must not create OpenCode config directory in home");

  await writeFile(join(bundle, "Contents", "Info.plist"), plist("OtherApp"));
  const mismatched = probeOpenCodeHost({ home: f.home, executable: join(bin, "missing-opencode"), desktopBundlePath: bundle, now: "2026-12-11T00:00:00Z" });
  assert.equal(mismatched.cli.status, "not-detected");
  assert.equal(mismatched.desktop.status, "unknown");
});

test("INIT115-3: equivalent Windows and POSIX paths render the same portable bridge", () => {
  const windows = { platform: "win32", home: "C:\\fixture", deviceHome: "C:\\fixture\\data\\.einzbern" };
  const linux = { platform: "linux", home: "/fixture", deviceHome: "/fixture/data/.einzbern" };
  const rendered = renderOpenCodePlugin(linux);
  assert.ok(rendered.includes('DEFAULT_DEVICE = "data/.einzbern"'));
  assert.equal(renderOpenCodePlugin(windows), rendered);
  for (const input of [windows, linux]) {
    assert.throws(() => renderOpenCodePlugin({ ...input, deviceHome: "relative" }), { reasonCode: "OPENCODE_PLUGIN_PATH_UNSUPPORTED" });
  }
  assert.throws(() => renderOpenCodePlugin({ ...linux, deviceHome: windows.deviceHome }), { reasonCode: "OPENCODE_PLUGIN_PATH_UNSUPPORTED" });
});

test("INIT115-3: managed local bridge plugin is portable, tamper-checked, backed up and never edits opencode.jsonc", async (t) => {
  const f = await fixture(t);
  await mkdir(f.config, { recursive: true });
  const userJsonc = "// user comment preserved\n{\n  \"model\": \"openai/gpt-5.4\",\n}\n";
  await writeFile(join(f.config, "opencode.jsonc"), userJsonc);

  const rendered = renderOpenCodePlugin({ deviceHome: f.deviceHome, home: f.home });
  assert.equal(opencodePluginOwnership(rendered), "owned");
  assert.equal(rendered.includes(f.home), false, "no absolute home path embedded");
  assert.equal(rendered.includes(f.deviceHome), false, "no absolute device path embedded");
  assert.ok(rendered.includes('DEFAULT_DEVICE = ".einzbern"'));

  const created = await planOpenCodePlugin({ home: f.home, env: {}, deviceHome: f.deviceHome });
  assert.equal(created.action, "create");
  assert.equal(created.changed, true);
  await applyOpenCodePlugin(created, { at: "2026-12-11T00:00:00Z", deviceHome: f.deviceHome });
  assert.equal(await readFile(f.pluginFile, "utf8"), rendered);
  assert.equal(await readFile(join(f.config, "opencode.jsonc"), "utf8"), userJsonc);

  const current = await planOpenCodePlugin({ home: f.home, env: {}, deviceHome: f.deviceHome });
  assert.equal(current.action, "current");
  assert.equal(current.changed, false);

  // Device relocation updates an owned copy after backup.
  const movedDevice = join(f.home, ".einzbern-alt");
  const updated = await planOpenCodePlugin({ home: f.home, env: {}, deviceHome: movedDevice });
  assert.equal(updated.action, "update");
  await applyOpenCodePlugin(updated, { at: "2026-12-11T00:00:10Z", deviceHome: movedDevice });
  assert.equal(await readFile(join(movedDevice, "backups", "20261211T000010Z", "host-plugins", "opencode", "index.js"), "utf8"), rendered);

  // User edit is preserved and blocks overwrite and uninstall.
  const edited = `${await readFile(f.pluginFile, "utf8")}// local edit\n`;
  await writeFile(f.pluginFile, edited);
  assert.equal(opencodePluginOwnership(edited), "modified");
  assert.equal(opencodePluginOwnership("export default {};\n"), "foreign");
  const conflicted = await planOpenCodePlugin({ home: f.home, env: {}, deviceHome: f.deviceHome });
  assert.equal(conflicted.conflict, true);
  await assert.rejects(applyOpenCodePlugin(conflicted, { at: "2026-12-11T00:00:20Z", deviceHome: f.deviceHome }), { reasonCode: "OPENCODE_PLUGIN_USER_EDITED" });
  const uninstallBlocked = await planOpenCodePlugin({ home: f.home, env: {}, deviceHome: f.deviceHome, install: false });
  assert.equal(uninstallBlocked.conflict, true);

  // Restore owned copy and uninstall cleanly.
  await writeFile(f.pluginFile, rendered);
  const removed = await planOpenCodePlugin({ home: f.home, env: {}, deviceHome: f.deviceHome, install: false });
  assert.equal(removed.action, "remove");
  await applyOpenCodePlugin(removed, { at: "2026-12-11T00:00:30Z", deviceHome: f.deviceHome });
  assert.equal(existsSync(f.pluginFile), false);
  assert.equal(existsSync(dirname(f.pluginFile)), false, "empty managed plugin directory removed");
  assert.equal(await readFile(join(f.config, "opencode.jsonc"), "utf8"), userJsonc);
});

test("INIT115-4: hook runtime handles EINZBERN_HOST=opencode recall, read guard and live bridge plugin execution", async (t) => {
  const f = await fixture(t);
  assert.equal(hookHost({ EINZBERN_HOST: "opencode", CLAUDE_PROJECT_DIR: "/ignored" }), "opencode");
  assert.deepEqual(JSON.parse(hookProtocolOutput("opencode", "UserPromptSubmit", ["one", "two"])), {
    hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: "one\ntwo" },
  });

  // Direct runHookEvent read-guard checks for OpenCode's `read` (`path`, `offset`, `limit`).
  const big = join(f.project, "large.txt");
  const bigPdf = join(f.project, "manual.pdf");
  const bigImg = join(f.project, "shot.png");
  const subDir = join(f.project, "subdir");
  await mkdir(subDir, { recursive: true });
  await writeFile(big, "line\n".repeat(10_000));
  await writeFile(bigPdf, Buffer.alloc(40_000, 65));
  await writeFile(bigImg, Buffer.alloc(40_000, 66));

  process.env.EINZBERN_HOME = f.deviceHome;
  process.env.EINZBERN_HOST = "opencode";
  const deniedRaw = await runHookEvent({ event: "pre-tool-use", cwd: f.project, payload: { cwd: f.project, tool_name: "read", tool_input: { path: big } } });
  const denied = JSON.parse(deniedRaw);
  assert.equal(denied.hookSpecificOutput.permissionDecision, "deny");
  assert.match(denied.hookSpecificOutput.permissionDecisionReason, /200 lines/u);

  const bounded = await runHookEvent({ event: "pre-tool-use", cwd: f.project, payload: { cwd: f.project, tool_name: "read", tool_input: { path: big, offset: 1, limit: 100 } } });
  assert.equal(bounded, null);
  assert.equal(await runHookEvent({ event: "pre-tool-use", cwd: f.project, payload: { cwd: f.project, tool_name: "read", tool_input: { path: bigPdf } } }), null);
  assert.equal(await runHookEvent({ event: "pre-tool-use", cwd: f.project, payload: { cwd: f.project, tool_name: "read", tool_input: { path: bigImg } } }), null);
  assert.equal(await runHookEvent({ event: "pre-tool-use", cwd: f.project, payload: { cwd: f.project, tool_name: "read", tool_input: { path: subDir } } }), null);
  assert.equal(await runHookEvent({ event: "pre-tool-use", cwd: f.project, payload: { cwd: f.project, tool_name: "shell", tool_input: { command: `cat ${big}` } } }), null);

  const rows = await hookLog(f.deviceHome);
  assert.ok(rows.length >= 5);
  assert.ok(rows.every((row) => row.host === "opencode" && row.event === "pre-tool-use"));

  // End-to-end execution of the rendered bridge plugin with a stub OpenCode server ctx.
  const library = join(f.project, ".ether");
  await initializeLibrary({ root: library, createdAt: "2026-12-11T00:00:00Z" });
  await setWorkspaceSetting(library, { key: "agents.sharedNavigation", value: "declined", occurredAt: "2026-12-11T00:00:01Z" });
  await registerLibrary({ projectPath: f.project, libraryPath: library, registeredAt: "2026-12-11T00:00:02Z", cloudHosted: false, gitRemote: null }, f.deviceHome);

  // Install a lightweight launcher pointing at this checkout's built hook entry.
  const engineDir = join(f.deviceHome, "engine");
  await mkdir(engineDir, { recursive: true });
  const hookEntryHref = pathToFileURL(join(repositoryRoot, "scripts", "einzbern-hook.mjs")).href;
  await writeFile(join(engineDir, "hook.mjs"), `
import { runHookEvent } from ${JSON.stringify(hookEntryHref)};
const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const payload = JSON.parse(Buffer.concat(chunks).toString("utf8"));
const event = process.argv[2];
const out = await runHookEvent({ event, payload, libraryPath: ${JSON.stringify(library)}, projectRoot: ${JSON.stringify(f.project)}, cwd: payload.cwd });
if (out) process.stdout.write(out);
`);

  await mkdir(f.config, { recursive: true });
  await applyOpenCodePlugin(await planOpenCodePlugin({ home: f.home, env: {}, deviceHome: f.deviceHome }), { at: "2026-12-11T00:00:05Z", deviceHome: f.deviceHome });
  const runnerScript = `
    import assert from "node:assert/strict";
    const plugin = (await import(process.env.PLUGIN_URL)).default;
    assert.equal(plugin.id, "einzbern");
    const sessionHooks = new Map();
    const toolHooks = new Map();
    const ctx = {
      location: { directory: process.env.FALLBACK_DIR },
      session: {
        get: async ({ sessionID }) => ({ id: sessionID, location: { directory: process.env.PROJECT_DIR } }),
        hook: async (name, fn) => { sessionHooks.set(name, fn); },
      },
      tool: {
        hook: async (name, fn) => { toolHooks.set(name, fn); },
      },
    };
    await plugin.setup(ctx);
    assert.ok(sessionHooks.has("prompt"));
    assert.ok(sessionHooks.has("context"));
    assert.ok(toolHooks.has("execute.before"));

    const promptEvent = { sessionID: "ses_test_1", prompt: { text: "check opencode bridge" } };
    await sessionHooks.get("prompt")(promptEvent);
    assert.equal(promptEvent.prompt.text, "check opencode bridge");

    const contextEvent = { sessionID: "ses_test_1", system: [] };
    await sessionHooks.get("context")(contextEvent);
    assert.ok(contextEvent.system.some((part) => part.type === "text" && part.text.includes("Mana Orchestrate")));

    await assert.rejects(
      toolHooks.get("execute.before")({ sessionID: "ses_test_1", tool: "read", input: { path: process.env.BIG_FILE } }),
      /200 lines/u,
    );
    await toolHooks.get("execute.before")({ sessionID: "ses_test_1", tool: "read", input: { path: process.env.BIG_FILE, offset: 1, limit: 50 } });
    await toolHooks.get("execute.before")({ sessionID: "ses_test_1", tool: "shell", input: { command: "cat " + process.env.BIG_FILE } });
  `;
  execFileSync(process.execPath, ["--input-type=module", "-e", runnerScript], {
    env: {
      ...process.env,
      PLUGIN_URL: pathToFileURL(f.pluginFile).href,
      FALLBACK_DIR: f.root,
      PROJECT_DIR: f.project,
      BIG_FILE: big,
    },
    stdio: "pipe",
  });
});

test("INIT115-5: subagent profiles map #variant effort, preserve edits, back up updates and inspect status", async (t) => {
  const f = await fixture(t);
  await mkdir(f.config, { recursive: true });
  assert.equal(opencodeProfileModel(tier(10, "main", "openai/gpt-5.4", "default")), "openai/gpt-5.4");
  assert.equal(opencodeProfileModel(tier(20, "economy", "openai/gpt-5.4", "high")), "openai/gpt-5.4#high");
  assert.equal(opencodeProfileModel(tier(30, "economy", "openai/gpt-5.4#low", "high")), "openai/gpt-5.4#low");

  const tiers = [
    tier(10, "main", "anthropic/claude-sonnet-5-5", "default"),
    tier(20, "economy", "openai/gpt-5.4", "high"),
    tier(30, "flagship", ""),
  ];
  const created = await planOpenCodeProfiles({ home: f.home, env: {}, tiers });
  assert.deepEqual(created.files.map((file) => [file.name, file.action]), [
    ["einzbern-economy-20", "create"],
    ["einzbern-main-10", "create"],
  ]);
  await applyOpenCodeProfiles(created, { at: "2026-12-11T00:00:00Z", deviceHome: f.deviceHome });
  const agents = join(f.config, "agents");
  const eco = await readFile(join(agents, "einzbern-economy-20.md"), "utf8");
  const main = await readFile(join(agents, "einzbern-main-10.md"), "utf8");
  assert.equal(opencodeProfileOwnership(eco), "owned");
  assert.ok(eco.includes("mode: subagent"));
  assert.ok(eco.includes('model: "openai/gpt-5.4#high"'));
  assert.ok(main.includes('model: "anthropic/claude-sonnet-5-5"'));
  assert.equal(opencodeProfileName(tiers[1]), "einzbern-economy-20");

  // Policy update updates owned copy after backup.
  const updated = await planOpenCodeProfiles({ home: f.home, env: {}, tiers: [tiers[0], tier(20, "economy", "openai/gpt-5.4", "medium")] });
  assert.deepEqual(updated.files.map((file) => [file.name, file.action]), [
    ["einzbern-economy-20", "update"],
    ["einzbern-main-10", "current"],
  ]);
  await applyOpenCodeProfiles(updated, { at: "2026-12-11T00:00:10Z", deviceHome: f.deviceHome });
  assert.equal(await readFile(join(f.deviceHome, "backups", "20261211T000010Z", "host-profiles", "opencode", "einzbern-economy-20.md"), "utf8"), eco);

  // User edit and foreign file are preserved.
  const editedMain = `${main}- my note\n`;
  await writeFile(join(agents, "einzbern-main-10.md"), editedMain);
  await writeFile(join(agents, "einzbern-custom.md"), "---\nname: einzbern-custom\nmode: subagent\n---\ncustom\n");
  assert.equal(opencodeProfileOwnership(editedMain), "modified");
  assert.equal(opencodeProfileOwnership("---\nname: x\n---\n"), "foreign");
  const conflicted = await planOpenCodeProfiles({ home: f.home, env: {}, tiers: [tier(10, "main", "anthropic/claude-opus-5-5"), tier(20, "economy", "openai/gpt-5.4", "medium")] });
  assert.deepEqual(conflicted.conflicts, [join(agents, "einzbern-custom.md"), join(agents, "einzbern-main-10.md")]);
  await assert.rejects(applyOpenCodeProfiles(conflicted, { at: "2026-12-11T00:00:20Z", deviceHome: f.deviceHome }), { reasonCode: "OPENCODE_PROFILE_USER_EDITED" });

  assert.deepEqual(await inspectOpenCodeProfile({ home: f.home, env: {}, tier: tier(20, "economy", "openai/gpt-5.4", "medium") }), { name: "einzbern-economy-20", status: "current" });
  assert.equal((await inspectOpenCodeProfile({ home: f.home, env: {}, tier: tier(20, "economy", "openai/gpt-5.4", "low") })).status, "stale");
  assert.equal((await inspectOpenCodeProfile({ home: f.home, env: {}, tier: tier(10, "main", "anthropic/claude-sonnet-5-5") })).status, "modified");
  assert.equal((await inspectOpenCodeProfile({ home: f.home, env: {}, tier: tier(40, "economy", "openai/gpt-5.4") })).status, "missing");
  assert.equal((await inspectOpenCodeProfile({ home: join(f.root, "other-home"), env: {}, tier: tiers[0] })).status, "not-selected");

  // With no policy, owned copy is removed while edited & foreign files remain.
  const removed = await planOpenCodeProfiles({ home: f.home, env: {}, tiers: null });
  await applyOpenCodeProfiles(removed, { at: "2026-12-11T00:00:30Z", deviceHome: f.deviceHome });
  assert.deepEqual((await readdir(agents)).sort(), ["einzbern-custom.md", "einzbern-main-10.md"]);
  assert.equal(renderOpenCodeProfile(tiers[0]).includes(f.home), false);
});

test("INIT115-6: setup, repair, doctor and uninstall handle OpenCode only where its configuration directory exists", async (t) => {
  const f = await fixture(t);
  const at = "2026-12-11T00:01:00Z";
  const opencodePaths = (recorder) => recorder.writes.filter((entry) => entry.path.startsWith(f.config)).map((entry) => entry.path.slice(f.config.length + 1)).sort();
  const doctorHost = async () => (await runDoctor({ projectRoot: f.project, home: f.home, deviceHome: f.deviceHome, platform: process.platform, env: { PATH: join(f.root, "empty-bin") } }))
    .find((entry) => entry.check === "hooks-present").detail.hosts.find((host) => host.host === "opencode");

  // Not selected: nothing planned/created, doctor reports not-selected with no causes.
  const absent = new SetupRecorder(f.deviceHome, at);
  await planHooks(absent, f.home, f.deviceHome, "written", true, undefined, false, f.project);
  assert.deepEqual(opencodePaths(absent), []);
  await applyHooks(new SetupRecorder(f.deviceHome, at), { home: f.home, projectRoot: f.project, deviceHome: f.deviceHome, at, navigation: "written" });
  assert.equal(existsSync(f.config), false);
  const notSelected = await doctorHost();
  assert.equal(notSelected.applicability, "not-selected");
  assert.equal(notSelected.plugin.state, "not-selected");
  assert.deepEqual(notSelected.causes, []);

  // Selected: missing plugin & profiles reported by doctor, then created by setup.
  await mkdir(f.config, { recursive: true });
  const userConfig = "// keep me\n{\"model\":\"openai/gpt-5.4\"}\n";
  await writeFile(join(f.config, "opencode.jsonc"), userConfig);
  await savePolicy(f.deviceHome, [tier(10, "main", "anthropic/claude-sonnet-5-5"), tier(20, "economy", "openai/gpt-5.4", "high")]);
  const missing = await doctorHost();
  assert.equal(missing.applicability, "selected");
  assert.deepEqual(missing.causes, ["OPENCODE_PLUGIN_MISSING", "OPENCODE_PROFILE_NOT_AS_EXPECTED"]);

  const planned = new SetupRecorder(f.deviceHome, at);
  await planHooks(planned, f.home, f.deviceHome, "written", true, undefined, false, f.project);
  assert.deepEqual(planned.blockers, []);
  assert.deepEqual(opencodePaths(planned), [
    join("agents", "einzbern-economy-20.md"),
    join("agents", "einzbern-main-10.md"),
    join("plugins", "einzbern", "index.js"),
  ]);
  await applyHooks(new SetupRecorder(f.deviceHome, at), { home: f.home, projectRoot: f.project, deviceHome: f.deviceHome, at, navigation: "written" });
  assert.equal(await readFile(join(f.config, "opencode.jsonc"), "utf8"), userConfig);

  const second = new SetupRecorder(f.deviceHome, "2026-12-11T00:02:00Z");
  await planHooks(second, f.home, f.deviceHome, "written", true, undefined, false, f.project);
  assert.deepEqual(opencodePaths(second), [], "second run is idempotent");
  const healthy = await doctorHost();
  assert.equal(healthy.plugin.state, "current");
  assert.deepEqual(healthy.causes, []);
  assert.deepEqual(healthy.profiles, [{ name: "einzbern-economy-20", state: "current" }, { name: "einzbern-main-10", state: "current" }]);

  // Edited plugin blocks plan and is reported by doctor without overwriting.
  const editedPlugin = `${await readFile(f.pluginFile, "utf8")}// custom\n`;
  await writeFile(f.pluginFile, editedPlugin);
  const blockedPlugin = new SetupRecorder(f.deviceHome, "2026-12-11T00:03:00Z");
  await planHooks(blockedPlugin, f.home, f.deviceHome, "written", true, undefined, false, f.project);
  assert.deepEqual(blockedPlugin.blockers.map((entry) => [entry.reasonCode, entry.path]), [["OPENCODE_PLUGIN_USER_EDITED", f.pluginFile]]);
  assert.deepEqual((await doctorHost()).causes, ["OPENCODE_PLUGIN_USER_EDITED"]);
  assert.equal(await readFile(f.pluginFile, "utf8"), editedPlugin);

  // Restore plugin, edit one profile, then uninstall: unmodified plugin and unmodified profile go; edited profile and opencode.jsonc stay.
  await writeFile(f.pluginFile, renderOpenCodePlugin({ deviceHome: f.deviceHome, home: f.home }));
  const mainProfile = join(f.config, "agents", "einzbern-main-10.md");
  const editedMainProfile = Buffer.concat([await readFile(mainProfile), Buffer.from("- mine\r\n<!-- user bytes -->\r\n")]);
  await writeFile(mainProfile, editedMainProfile);

  // Removing the tier leaves a user-edited managed profile in place and names the
  // exact conflict in both the public repair plan and doctor, without normalizing it.
  await savePolicy(f.deviceHome, [tier(20, "economy", "openai/gpt-5.4", "high")], "2026-12-11T00:03:30Z");
  const afterTierRemoval = await planOpenCodeProfiles({ home: f.home, env: {}, tiers: [tier(20, "economy", "openai/gpt-5.4", "high")] });
  assert.deepEqual(afterTierRemoval.files.map((file) => [file.name, file.action]), [
    ["einzbern-economy-20", "current"],
    ["einzbern-main-10", "conflict"],
  ]);
  assert.deepEqual(afterTierRemoval.conflicts, [mainProfile]);
  assert.equal(afterTierRemoval.files.find((file) => file.name === "einzbern-main-10").after, null);

  const repair = new SetupRecorder(f.deviceHome, "2026-12-11T00:03:40Z");
  await planHooks(repair, f.home, f.deviceHome, "written", true, undefined, false, f.project);
  assert.ok(repair.blockers.some((blocker) => blocker.reasonCode === "OPENCODE_PROFILE_USER_EDITED" && blocker.path === mainProfile));
  assert.deepEqual(await readFile(mainProfile), editedMainProfile, "setup planning preserves every edited profile byte");

  const profileDrift = await doctorHost();
  assert.deepEqual(profileDrift.causes, ["OPENCODE_PROFILE_USER_EDITED"]);
  assert.deepEqual(profileDrift.profiles, [
    { name: "einzbern-economy-20", state: "current" },
    { name: "einzbern-main-10", state: "conflict" },
  ]);
  assert.deepEqual(await readFile(mainProfile), editedMainProfile, "doctor preserves every edited profile byte");

  await applyHooks(new SetupRecorder(f.deviceHome, "2026-12-11T00:04:00Z"), { home: f.home, projectRoot: f.project, deviceHome: f.deviceHome, at: "2026-12-11T00:04:00Z", navigation: null, install: false });
  assert.equal(existsSync(f.pluginFile), false);
  assert.deepEqual(await readdir(join(f.config, "agents")), ["einzbern-main-10.md"]);
  assert.deepEqual(await readFile(mainProfile), editedMainProfile, "removing managed files preserves the retired user profile byte-for-byte");
  assert.equal(await readFile(join(f.config, "opencode.jsonc"), "utf8"), userConfig);
});

test("INIT115-7: dispatch capabilities accept opencode/subagent and execution-policy-resolve reports opencodeProfile", async (t) => {
  const f = await fixture(t);
  const capabilities = { hostKind: "opencode", invocationKind: "native-tool", selectionControl: "explicit", toolName: "subagent", toolAvailable: true, requestedSelectionSupported: "unknown", hostManagedSupported: true };
  assert.equal(validateHostCapabilities(capabilities).hostKind, "opencode");
  assert.equal(validateHostCapabilities({ ...capabilities, selectionControl: "host-managed" }).toolName, "subagent");
  assert.throws(() => validateHostCapabilities({ ...capabilities, hostKind: "opencode-cloud" }), { reasonCode: "HOST_EXECUTION_INVALID" });

  process.env.EINZBERN_HOME = f.deviceHome;
  process.env.HOME = f.home;
  process.env.USERPROFILE = f.home;
  const resolvePolicy = async (host, category, rejections) => {
    let text = "";
    await runCli(["execution-policy-resolve", "--host", host, "--category", category, "--rejections", String(rejections)], { write(value) { text += value; } });
    return JSON.parse(text);
  };
  const tiers = [
    tier(10, "main", "anthropic/claude-sonnet-5-5", "default"),
    tier(20, "economy", "openai/gpt-5.4", "high"),
    tier(30, "economy", "openai/gpt-5.4", "low"),
  ];
  await savePolicy(f.deviceHome, tiers);
  assert.deepEqual((await resolvePolicy("opencode", "economy", 0)).opencodeProfile, { name: "einzbern-economy-30", status: "not-selected" });
  await mkdir(f.config, { recursive: true });
  assert.deepEqual((await resolvePolicy("opencode", "economy", 0)).opencodeProfile, { name: "einzbern-economy-30", status: "missing" });
  await applyOpenCodeProfiles(await planOpenCodeProfiles({ home: f.home, env: {}, tiers }), { at: "2026-12-11T00:00:00Z", deviceHome: f.deviceHome });
  const first = await resolvePolicy("opencode", "economy", 0);
  assert.deepEqual(first.opencodeProfile, { name: "einzbern-economy-30", status: "current" });
  assert.equal(first.record.model, "openai/gpt-5.4");
  assert.equal(first.record.effort, "low");
  assert.deepEqual((await resolvePolicy("opencode", "economy", 2)).opencodeProfile, { name: "einzbern-economy-20", status: "current" });
  assert.deepEqual((await resolvePolicy("opencode", "economy", 4)).opencodeProfile, { name: "einzbern-main-10", status: "current" });

  await applyEngineModelPolicySet({ home: f.deviceHome, host: "codex", policy: policy(tiers.map((row) => ({ ...row, runner: "codex" }))), occurredAt: "2026-12-11T00:00:00Z", actor: "agent:opencode", authorization });
  assert.equal(Object.hasOwn(await resolvePolicy("codex", "economy", 0), "opencodeProfile"), false);
});

test("OpenCode sidebar binds only the local session it created for admitted work", async t => {
  const { nativeFixture } = await import("./helpers/host-native-fixture.mjs");
  const f = await nativeFixture(t);
  const argv = process.argv;
  const previous = process.env.EINZBERN_HOME;
  t.after(() => {
    process.argv = argv;
    if (previous === undefined) delete process.env.EINZBERN_HOME;
    else process.env.EINZBERN_HOME = previous;
  });
  // Windows TEMP can contain an 8.3 alias. Give the sidebar watcher the long path.
  process.env.EINZBERN_HOME = join(await realpath(f.root), basename(f.home));
  const directory = process.cwd();
  const location = { directory, project: { id: "local" } };
  const sessions = new Map();
  let selected;
  const ctx = {
    location,
    ui: { router: { current: () => ({ type: "session", sessionID: selected }) } },
    data: { session: sessions, location: { default: () => location } },
    client: { session: { async create(args) {
      assert.deepEqual(args, { location: { directory } });
      const id = "test-" + sessions.size;
      const session = { id, projectID: "local", location: { directory } };
      sessions.set(id, session);
      return session;
    } } },
  };
  const request = {
    ...f.request, action: "coordination", selection: { kind: "host-managed" },
    authorization: { ...f.request.authorization, hosts: ["opencode"], expiresAt: new Date(Date.now() + 60_000).toISOString() },
    capabilities: { ...f.request.capabilities, hostKind: "opencode", selectionControl: "host-managed", toolName: "session.create" },
  };
  const scope = { directory, request, libraryId: f.state.metadata.workspaceId, projectId: f.work.projectId, engineLibraryRoot: f.workspace };
  let stopped = 0;
  const connect = enabled => openCodeSidebar(ctx, () => { stopped++; }, enabled);
  process.argv = ["bun", "opencode", "--standalone"];
  assert.equal(connect(true), null, "no device");
  await mkdir(f.home, { recursive: true });
  assert.equal(connect("true"), null);
  process.argv.push("--server", "http://localhost");
  assert.equal(connect(true), null);
  process.argv = process.argv.slice(0, 3);
  const sidebar = connect(true);
  t.after(() => sidebar.dispose());
  for (const change of [{ directory: f.root }, { libraryId: "wrong" }, { projectId: "wrong" },
    { request: { ...request, authorization: { ...request.authorization, expiresAt: "2000-01-01T00:00:00Z" } } },
    { request: { ...request, projectRef: { libraryId: scope.libraryId, projectId: "wrong" } } }]) {
    assert.equal(await sidebar.create({ ...scope, ...change }), null);
  }
  assert.equal(sessions.size, 0);
  selected = await sidebar.create(scope);
  assert.equal(selected, "test-0");
  assert.deepEqual(await sidebar.read(selected), [f.work.externalKey + " planned"]);
  const first = selected;
  selected = await sidebar.create(scope);
  assert.equal(selected, "test-1");
  assert.deepEqual(await sidebar.read(first), []);
  sessions.get(selected).projectID = "other";
  assert.deepEqual(await sidebar.read(selected), []);
  selected = first;
  await writeFile(join(f.home, "user-disabled"), "");
  assert.deepEqual(await sidebar.read(first), []);
  sidebar.dispose();
  sidebar.dispose();
  assert.equal(stopped, 1);
  assert.equal(sidebar.current(first), null);
  assert.match(renderOpenCodeSidebar(), /append: "sidebar.content"/);
});
