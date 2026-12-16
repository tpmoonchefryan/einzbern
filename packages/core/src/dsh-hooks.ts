// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { isAbsolute, join } from "node:path";

interface DshHooksOptions {
  readonly deviceHome: string;
  readonly configPath: string;
  readonly timeoutMs?: number;
}

type DshHookGroups = Array<{ hooks: Array<{ type: string; command: string }> }>;

interface DshHooksConfig {
  plugin: {
    name: string;
    config: { configPath: string; defaultTimeoutMs: number; stderrSummaryMaxChars: number };
  };
  settings: { hooks: { UserPromptSubmit: DshHookGroups; SessionStart?: DshHookGroups } };
}

// DSH substitutes these placeholders before shell parsing, even inside quotes.
function checkPath(path: string): void {
  if (!isAbsolute(path) || /[\0\r\n]|\$\{CLAUDE_(?:PROJECT_DIR|PLUGIN_ROOT)\}/u.test(path)) {
    throw new Error("Expected an absolute path without DSH substitutions");
  }
}

function quote(path: string): string {
  return "'" + path.replaceAll("'", "'\\''") + "'";
}

function needsPointers(deviceHome: string): boolean {
  try {
    const settings = JSON.parse(readFileSync(join(deviceHome, "machine-settings.json"), "utf8"));
    return settings?.values?.["agents.navigation"] === "declined";
  } catch {
    return false;
  }
}

/**
 * One dedicated settings file and one official plugin entry for a POSIX DSH profile.
 * Replace both on reconfiguration and restart DSH after a navigation change.
 * Configure out-of-process agents separately. Do not co-load legacy navigation,
 * whose per-event duplicate check would still allow SubagentStart.
 * Never merge these settings into a user's Claude Code hooks.
 */
export function dshHooks({ deviceHome, configPath, timeoutMs = 5000 }: DshHooksOptions): DshHooksConfig {
  if (process.platform === "win32") throw new Error("DSH bridge requires a POSIX shell");
  checkPath(configPath);
  checkPath(deviceHome);
  checkPath(process.execPath);
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2_147_483_647) {
    throw new RangeError("Invalid DSH hook timeout");
  }
  // Keep engine/hook.mjs <event> visible to the legacy plugin's duplicate detector.
  const home = quote(deviceHome);
  const launch = `EINZBERN_HOST=dsh EINZBERN_HOME=${home} exec ${quote(process.execPath)} ${home}/engine/hook.mjs`;
  const group = (event: string) => [{ hooks: [{ type: "command", command: `${launch} ${event}` }] }];
  const hooks = {
    UserPromptSubmit: group("user-prompt-submit"),
    ...(needsPointers(deviceHome) ? {
      // rc.2 starts a session for each in-process child before its async SubagentStart.
      SessionStart: group("session-start"),
    } : {}),
  };
  return {
    plugin: {
      name: "@deepseek-ai/dsh-hooks-claude-code",
      config: { configPath, defaultTimeoutMs: timeoutMs, stderrSummaryMaxChars: 1 },
    },
    settings: { hooks },
  };
}

// The web controller owns this dedicated profile. Never merge arbitrary Cordis
// entries into it. A loopback model is optional and must be selected locally.
export function webBridge(device: string, profile: string, official: string, port?: number): { patch: unknown[]; settings: DshHooksConfig["settings"]; configPath: string } {
  const configPath = join(profile, "einzbern-hooks.json");
  const { plugin, settings } = dshHooks({ deviceHome: device, configPath });
  const disabled = quote(join(profile, "einzbern-bridge.off"));
  for (const groups of Object.values(settings.hooks)) {
    for (const group of groups) for (const hook of group.hooks) {
      hook.command = `if test -e ${disabled} || test -L ${disabled}; then exit 0; fi; ${hook.command}`;
    }
  }
  const patch: unknown[] = [];
  if (port !== undefined) {
    if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new RangeError("Invalid local model port");
    patch.push(
      { id: "llm-pi-ai", config: { providers: { local: {
        apiKeyEnv: "EINZBERN_LOCAL_MODEL", api: "openai-completions",
        baseURL: `http://127.0.0.1:${port}/v1`, models: [{ id: "local" }],
      } } } },
      { id: "agent-default-model", config: { provider: "local", model: "local" } },
    );
  }
  patch.push({ insert: [{ id: "official", ...plugin, name: official }] });
  return { patch, settings, configPath };
}

// DSH rewrites the top-level sequence when the operator accepts the welcome
// notice. Serialize the known inputs with that host's YAML implementation.
// Never parse user-supplied YAML as part of the controller's trust decision.
export function acceptedWebPatch(cli: string, generated: string): string {
  const yaml = createRequire(cli)("yaml") as {
    parseDocument(source: string): { contents: { flow: boolean }; add(value: unknown): void; toString(): string };
  };
  const document = yaml.parseDocument(generated);
  document.add({
    id: "ui-settings-general",
    name: "@deepseek-ai/dsh-client-ui-settings-general",
    config: { welcomeNoticeVersion: "2026-09-28.1" },
  });
  document.contents.flow = false;
  return document.toString();
}

export const webWelcome = [
  "- id: ui-settings-general",
  '  name: "@deepseek-ai/dsh-client-ui-settings-general"',
  "  config:",
  "    welcomeNoticeVersion: 2026-09-28.1",
].join("\n");

// Operate only on a stopped, dedicated web profile. Preserve the original
// bytes and refuse foreign edits, including other hook settings.
export function maintainWebBridge(
  action: "install" | "remove", home: string, modules: string, port?: number,
): "installed" | "unchanged" | "removed" {
  const profile = join(home, ".dsh/profiles/web");
  const path = join(profile, "cordis.patch.yml");
  const backup = join(profile, "einzbern-original.patch");
  const official = realpathSync(join(modules, "@deepseek-ai/dsh-hooks-claude-code/lib/index.js"));
  const cli = realpathSync(join(modules, "@deepseek-ai/dsh/lib/bin.js"));
  const web = webBridge(join(home, ".einzbern"), profile, official, port);
  const encode = (value: unknown): string => JSON.stringify(value, null, 2) + "\n";
  const read = (file: string): string => {
    if (!regular(file)) throw new Error("Expected an isolated regular profile path");
    return readFileSync(file, "utf8");
  };
  const old = read(path);
  const base = encode(web.patch);
  const known = (value: string): boolean => ["[]", webWelcome].includes(value.trim());
  const put = (file: string, value: string): void => writeFileSync(file, value, { flag: "wx", mode: 0o600 });
  const replace = (value: string): void => {
    put(path + ".einzbern-new", value);
    renameSync(path + ".einzbern-new", path);
  };
  if (present(backup)) {
    const original = read(backup);
    if (!known(original) || read(web.configPath) !== encode(web.settings) ||
        (old !== base && old !== acceptedWebPatch(cli, base))) throw new Error("Web profile changed. Preserve both copies for review.");
    if (action === "install") return "unchanged";
    replace(original);
    unlinkSync(web.configPath);
    unlinkSync(backup);
    return "removed";
  }
  if (!known(old) || present(web.configPath)) throw new Error("Use a clean dedicated web profile");
  if (action === "remove") return "unchanged";
  const next = old.trim() === webWelcome ? acceptedWebPatch(cli, base) : base;
  put(backup, old);
  try {
    put(web.configPath, encode(web.settings));
    try { replace(next); }
    catch (error) { unlinkSync(web.configPath); throw error; }
  } catch (error) { unlinkSync(backup); throw error; }
  return "installed";
}

function present(file: string): boolean {
  return !!lstatSync(file, { throwIfNoEntry: false });
}

function regular(file: string): boolean {
  const info = lstatSync(file);
  return info.isFile() && info.nlink === 1 && realpathSync(file) === file;
}

function bytes(file: string): Buffer {
  assert(regular(file));
  const data = readFileSync(file);
  assert(data.length > 0);
  return data;
}

function digest(file: string): string {
  return createHash("sha256").update(bytes(file)).digest("hex");
}

function metadata(file: string): Record<string, unknown> {
  const data: unknown = JSON.parse(bytes(file).toString("utf8"));
  assert(data && typeof data === "object" && !Array.isArray(data));
  return data as Record<string, unknown>;
}

function verifyPlugin(modules: string, profile: string): void {
  const plugin = "dsh-mana-orchestrate";
  const lock = join(modules, "../plugin-lock.json");
  const records = metadata(join(modules, "../manifest.json")).files;
  assert(Array.isArray(records));
  const entries = records.filter(entry => entry?.path === "plugin-lock.json");
  assert.equal(entries.length, 1);
  assert.equal(entries[0].sha256, digest(lock));
  const hashes = metadata(lock);
  for (const root of [join(modules, plugin), join(profile, "node_modules", plugin)]) {
    const pkg = metadata(join(root, "package.json"));
    assert(pkg.name === plugin && pkg.version === "0.3.0");
    for (const file of ["package.json", "lib/index.js", "lib/client.js", "cordis.patch.yml"]) {
      assert.equal(digest(join(root, file)), hashes[file]);
    }
  }
}

// Only for a previously authenticated release in a dedicated HOME. Probe
// without submitting an event or opening the user's registered libraries.
export function verifyWebEngine(home: string, modules: string): void {
  const device = join(home, ".einzbern");
  const engine = join(device, "engine");
  const version = metadata(join(modules, "../manifest.json")).version;
  assert(typeof version === "string" && /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/u.test(version));
  assert.equal(metadata(join(modules, "../package.json")).version, version);
  const current = metadata(join(engine, "current"));
  assert.equal(current.schemaVersion, "einzbern.engine-current.v1");
  assert.equal(current.version, version);
  const cwd = join(engine, version);
  const launcher = join(engine, "hook.mjs");
  assert.equal(digest(launcher), digest(join(cwd, "launchers/hook.mjs")));
  const hook = join(cwd, "scripts/einzbern-hook.mjs");
  const cli = join(cwd, "scripts/einzbern.mjs");
  assert(regular(hook) && regular(cli));
  const probe = (args: string[]) => execFileSync(process.execPath, args, {
    cwd, env: { HOME: home, EINZBERN_HOME: device }, encoding: "utf8", timeout: 10000, stdio: "pipe",
  });
  const answer = JSON.parse(probe([cli, "engine-list"]));
  assert.equal(answer.reasonCode, "ENGINE_LIST_READY");
  assert.equal(answer.engineVersion, version);
  assert.equal(answer.current?.version, version);
  const check = `
    const { hookEntryUrl } = await import(process.argv[1]);
    const url = hookEntryUrl(process.argv[2], process.argv[3]);
    if (url !== process.argv[4] || typeof (await import(url)).runHookEvent !== "function") process.exit(1);
    console.log("ready");
  `;
  assert.equal(probe(["--input-type=module", "-e", check, pathToFileURL(launcher).href,
    engine, version, pathToFileURL(hook).href]).trim(), "ready");
}

// The maintenance entry calls this before its first write. Removal remains
// available after the sidebar has gone away, subject to the original byte checks.
export function trustedWebHost(
  home: string, modules: string, mode: "sidebar" | "combined" | "install", port?: number,
): string {
  let failure = "Expected Node 24.22.3 on POSIX and a dedicated absolute HOME";
  try {
    assert(process.version === "v24.22.3" && process.platform !== "win32");
    assert(isAbsolute(home) && realpathSync(home) === home && home !== "/");
    const host = (name: string, file: string, hash: string): string => {
      const root = join(modules, name);
      const pkg = metadata(join(root, "package.json"));
      assert(pkg.name === name && pkg.version === "0.3.0-rc.2");
      const path = join(root, file);
      assert.equal(digest(path), hash);
      return path;
    };
    failure = "unsupported DSH build";
    const cli = host("@deepseek-ai/dsh", "lib/bin.js", "d35e3bd512c438ff509e4b0d0a39fc63d07076d340ea9d6a2a848c3a7c7e74ce");
    assert.equal(digest(join(cli, "../bin-W6I3O0EG.js")), "2bd4d727edb90f1cd333a524685292ef1c7a874986bbd0543deb984e3d0d7002");
    failure = "web profile rejected";
    const profile = join(home, ".dsh/profiles/web");
    const plugin = "dsh-mana-orchestrate";
    assert.deepEqual(metadata(join(profile, "package.json")), {
      name: "dsh-profile-web", private: true, dependencies: { [plugin]: "0.3.0" },
      dsh: { profile: { bundles: ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app", plugin] } },
    });
    assert.equal(bytes(join(profile, "cordis.yml")).toString().replace(/^#[^\n]*$/gm, "").trim(), "[]");
    const path = join(profile, "cordis.patch.yml");
    const patch = bytes(path).toString();
    const backup = join(profile, "einzbern-original.patch");
    const clean = (text: string) => ["[]", webWelcome].includes(text.trim());
    assert(!present(path + ".einzbern-new"));
    failure = "sidebar plugin or lock mismatch";
    verifyPlugin(modules, profile);
    if (mode === "sidebar") {
      failure = "expected a clean sidebar profile";
      assert(clean(patch) && !present(backup) && !present(join(profile, "einzbern-hooks.json")));
      return cli;
    }
    failure = "unsupported official bridge build";
    const official = host("@deepseek-ai/dsh-hooks-claude-code", "lib/index.js", "027d2864a8f958d548d5af88a1fceeccb56af735a3356e426c6fa35d0c829a01");
    const device = join(home, ".einzbern");
    failure = "hook launcher or matching engine missing or invalid";
    verifyWebEngine(home, modules);
    failure = "official settings or web patch rejected";
    const expected = webBridge(device, profile, official, port);
    if (mode === "install" && !present(backup)) {
      assert(clean(patch) && !present(expected.configPath));
    } else {
      assert(clean(bytes(backup).toString()));
      assert.equal(bytes(expected.configPath).toString(), JSON.stringify(expected.settings, null, 2) + "\n");
      const generated = JSON.stringify(expected.patch, null, 2) + "\n";
      assert(patch === generated || patch === acceptedWebPatch(cli, generated));
    }
    return cli;
  } catch {
    throw new Error("DENIED: " + failure + ". Restore the trusted installation. See specs/dsh-install.md");
  }
}
