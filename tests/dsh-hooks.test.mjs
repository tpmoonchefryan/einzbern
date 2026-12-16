// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { dshHooks } from "../packages/core/src/dsh-hooks.ts";

const posix = { skip: process.platform === "win32" };

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "dsh-hooks-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const deviceHome = join(root, "device's $(echo unexpected) $HOME");
  mkdirSync(join(deviceHome, "engine"), { recursive: true });
  return { deviceHome, configPath: join(root, "dsh.json") };
}

test("one dedicated official plugin entry, stable on repeated generation", posix, (t) => {
  const options = fixture(t);
  const profile = dshHooks(options);
  assert.deepEqual(profile, dshHooks(options));
  assert.deepEqual(profile.plugin, {
    name: "@deepseek-ai/dsh-hooks-claude-code",
    config: { configPath: options.configPath, defaultTimeoutMs: 5000, stderrSummaryMaxChars: 1 },
  });
  assert.deepEqual(Object.keys(profile.settings.hooks), ["UserPromptSubmit"]);
  assert.equal(dshHooks({ ...options, timeoutMs: 120 }).plugin.config.defaultTimeoutMs, 120);
});

test("pointer events require explicit declined navigation", posix, (t) => {
  const options = fixture(t);
  const settings = join(options.deviceHome, "machine-settings.json");
  for (const text of ["{", "null", "{}", '{"values":{"agents.navigation":"written"}}']) {
    writeFileSync(settings, text);
    assert.deepEqual(Object.keys(dshHooks(options).settings.hooks), ["UserPromptSubmit"]);
  }
  writeFileSync(settings, '{"values":{"agents.navigation":"declined"}}');
  const { hooks } = dshHooks(options).settings;
  // rc.2 emits both events for one child. Only SessionStart should inject navigation.
  assert.deepEqual(Object.keys(hooks), ["UserPromptSubmit", "SessionStart"]);
  const launcher = join(options.deviceHome, "engine", "hook.mjs");
  writeFileSync(launcher, `
    let body = "";
    for await (const chunk of process.stdin) body += chunk;
    console.log(JSON.stringify([process.env.EINZBERN_HOST, process.env.EINZBERN_HOME,
      process.argv.slice(2), body, process.cwd()]));
  `);
  for (const [name, word] of Object.entries({
    UserPromptSubmit: "user-prompt-submit", SessionStart: "session-start",
  })) {
    const command = hooks[name][0].hooks[0].command;
    assert.deepEqual(hooks[name], [{ hooks: [{ type: "command", command }] }]);
    assert.ok(command.endsWith("engine/hook.mjs " + word));
    const input = JSON.stringify({ session_id: name, prompt: "$(echo unsafe)\n'引号" });
    const child = spawnSync("/bin/sh", ["-c", command], {
      cwd: options.deviceHome, input, encoding: "utf8",
      env: { EINZBERN_HOST: "claude-code", EINZBERN_HOME: "/wrong" },
    });
    assert.equal(child.status, 0, child.stderr);
    assert.deepEqual(JSON.parse(child.stdout), ["dsh", options.deviceHome, [word], input, options.deviceHome]);
  }
});

test("reject relative paths, bridge substitutions and invalid deadlines", posix, (t) => {
  const options = fixture(t);
  for (const path of ["", "hooks.json", "/tmp/\0", "/tmp/\n", "/${CLAUDE_PROJECT_DIR}", "/${CLAUDE_PLUGIN_ROOT}"]) {
    assert.throws(() => dshHooks({ ...options, configPath: path }));
    assert.throws(() => dshHooks({ ...options, deviceHome: path }));
  }
  for (const timeoutMs of [NaN, Infinity, 0, 1.5, -1, 2 ** 31]) {
    assert.throws(() => dshHooks({ ...options, timeoutMs }), RangeError);
  }
});

test("unsupported shell fails closed", { skip: process.platform !== "win32" }, () => {
  assert.throws(() => dshHooks({ deviceHome: "", configPath: "" }), /POSIX/u);
});

test("dedicated web profile has one official bridge and a local stop switch", posix, async t => {
  const { webBridge } = await import("../packages/core/src/dsh-hooks.ts");
  const { deviceHome } = fixture(t);
  const build = port => webBridge(deviceHome, deviceHome, "/trusted/index.js", port);
  assert.throws(() => build(0), RangeError);
  assert.deepEqual(build(), build());
  assert.equal(build().patch.length, 1);
  assert.equal(build(12345).patch.at(-1).insert.length, 1);
  const command = build().settings.hooks.UserPromptSubmit[0].hooks[0].command;
  const flag = join(deviceHome, "einzbern-bridge.off");
  mkdirSync(flag);
  assert.equal(spawnSync("sh", ["-c", command]).status, 0);
  rmSync(flag, { recursive: true });
  writeFileSync(flag, "");
  assert.equal(spawnSync("sh", ["-c", command]).status, 0);
});

test("web maintenance preserves originals and refuses unrelated edits", posix, async t => {
  const { maintainWebBridge } = await import("../packages/core/src/dsh-hooks.ts");
  const { readFileSync, existsSync, symlinkSync, unlinkSync } = await import("node:fs");
  const { deviceHome: home } = fixture(t);
  const profile = join(home, ".dsh/profiles/web");
  const patch = join(profile, "cordis.patch.yml");
  for (const dir of [profile, "dsh/lib", "dsh-hooks-claude-code/lib"]) {
    mkdirSync(dir === profile ? dir : join(home, "@deepseek-ai", dir), { recursive: true });
  }
  writeFileSync(join(home, "@deepseek-ai/dsh/lib/bin.js"), "");
  writeFileSync(join(home, "@deepseek-ai/dsh-hooks-claude-code/lib/index.js"), "");
  const change = action => maintainWebBridge(action, home, home);
  writeFileSync(patch, "[]\r\n");
  symlinkSync(join(profile, "missing"), join(profile, "einzbern-hooks.json"));
  assert.throws(() => change("install"), /clean dedicated/);
  assert.equal(existsSync(join(profile, "einzbern-original.patch")), false);
  unlinkSync(join(profile, "einzbern-hooks.json"));
  assert.equal(change("install"), "installed");
  const installed = readFileSync(patch);
  assert.equal(change("install"), "unchanged");
  const settings = join(profile, "einzbern-hooks.json");
  const expected = readFileSync(settings);
  writeFileSync(settings, "{}");
  assert.throws(() => change("remove"), /changed/);
  assert.deepEqual(readFileSync(patch), installed);
  writeFileSync(settings, expected);
  assert.equal(change("remove"), "removed");
  assert.equal(readFileSync(patch, "utf8"), "[]\r\n");
  assert.equal(existsSync(settings), false);
  assert.equal(change("remove"), "unchanged");
});

test("Web engine preflight follows current and checks the selected CLI and hook before use", posix, async t => {
  const { verifyWebEngine } = await import("../packages/core/src/dsh-hooks.ts");
  const { deviceHome: home } = fixture(t);
  const modules = join(home, "node_modules");
  const engine = join(home, ".einzbern/engine");
  const version = "1.2.3";
  const root = join(engine, version);
  const current = join(engine, "current");
  const entry = join(root, "scripts/einzbern-hook.mjs");
  const cli = join(root, "scripts/einzbern.mjs");
  const verify = () => verifyWebEngine(home, modules);
  for (const dir of ["launchers", "scripts"]) mkdirSync(join(root, dir), { recursive: true });
  for (const file of ["manifest.json", "package.json"]) writeFileSync(join(home, file), JSON.stringify({ version }));
  const launcher = 'import { pathToFileURL } from "node:url"; export const hookEntryUrl = (dir, v) => pathToFileURL(dir + "/" + v + "/scripts/einzbern-hook.mjs").href;';
  for (const file of [join(engine, "hook.mjs"), join(root, "launchers/hook.mjs")]) writeFileSync(file, launcher);
  const select = v => writeFileSync(current, JSON.stringify({ schemaVersion: "einzbern.engine-current.v1", version: v }));
  const install = v => writeFileSync(cli, 'console.log(JSON.stringify({ reasonCode: "ENGINE_LIST_READY", engineVersion: "' + v + '", current: { version: "1.2.3" } }))');
  install(version);
  const restore = () => writeFileSync(entry, "export function runHookEvent() { throw Error(); }");
  restore();
  assert.throws(verify);
  select("2.0.0");
  assert.throws(verify);
  select(version);
  verify();
  install("2.0.0");
  assert.throws(verify);
  install(version);
  rmSync(entry);
  assert.throws(verify);
  writeFileSync(entry, "export const other = true;");
  assert.throws(verify);
  restore();
  verify();
});
