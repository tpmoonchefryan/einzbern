// SPDX-License-Identifier: Apache-2.0
import { existsSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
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
    if (realpathSync(file) !== file) throw new Error("Expected an isolated regular profile path");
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
  if (existsSync(backup)) {
    const original = read(backup);
    if (!known(original) || read(web.configPath) !== encode(web.settings) ||
        (old !== base && old !== acceptedWebPatch(cli, base))) throw new Error("Web profile changed. Preserve both copies for review.");
    if (action === "install") return "unchanged";
    replace(original);
    unlinkSync(web.configPath);
    unlinkSync(backup);
    return "removed";
  }
  if (!known(old) || existsSync(web.configPath)) throw new Error("Use a clean dedicated web profile");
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
