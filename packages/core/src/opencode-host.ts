// SPDX-License-Identifier: Apache-2.0

// OpenCode V2 has no static command-hook configuration file; lifecycle hooks live inside its
// Server Plugin API. This module owns OpenCode's configuration directory, selection detection,
// read-only CLI/Desktop identity probing, the zero-dependency managed local bridge plugin under
// `plugins/einzbern/index.js` (which delegates to the device's stable `engine/hook.mjs` with
// `EINZBERN_HOST=opencode`), and the managed subagent profiles under `agents/einzbern-*.md`
// rendered from the device model policy's `opencode` host (including `#variant` reasoning tiers).

import * as fsModule from "node:fs";
import { createHash } from "node:crypto";
import { readFile, readdir, rm } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { dirname, isAbsolute, join, posix, relative, resolve, win32 } from "node:path";

import { spawnCommandSync as spawnSync } from "../../../skill/mana-orchestrate/scripts/process-launch.mjs";
import { writeFileAtomic } from "./atomic-file.js";
import { backupsPath, deviceHome, ensureDeviceDirectory, userDisabled } from "./device-home.js";
import { utcStamp } from "./host-writable-roots.js";
import type { ModelsTierRecord } from "./models-tiers.js";
import { BRAND } from "./names.js";
import { NAVIGATION_LINES } from "./navigation-lines.js";

export const OPENCODE_HOST = "opencode" as const;
export const OPENCODE_CONFIG_DIRECTORY = "opencode" as const;
export const OPENCODE_PLUGINS_DIRECTORY = "plugins" as const;
export const OPENCODE_PLUGIN_NAME = "einzbern" as const;
export const OPENCODE_PLUGIN_ENTRY = "index.js" as const;
export const OPENCODE_PLUGIN_SCHEMA_VERSION = "tcrn.opencode-plugin-plan.v1" as const;
export const OPENCODE_PROFILES_DIRECTORY = "agents" as const;
export const OPENCODE_PROFILE_PREFIX = "einzbern-" as const;
export const OPENCODE_PROFILES_SCHEMA_VERSION = "tcrn.opencode-profiles-plan.v1" as const;
// OpenCode discovers ~/.agents/skills automatically; Einzbern already installs that copy for every device.
export const OPENCODE_SKILL_ENTRY = `~/.agents/skills/${BRAND.helper.id}/SKILL.md` as const;

const PLUGIN_MARKER = /^\/\/ einzbern:managed-plugin v1 sha256=([a-f0-9]{64})$/u;
const PROFILE_MARKER = /^<!-- einzbern:managed-profile v1 sha256=([a-f0-9]{64}) -->$/u;

export type OpenCodeSurfaceStatus = "available" | "not-detected" | "unavailable" | "unknown";
export interface OpenCodeHostIdentity {
  readonly schemaVersion: "tcrn.opencode-host-identity.v1";
  readonly observedAt: string;
  readonly cli: { readonly status: OpenCodeSurfaceStatus; readonly executable: string | null; readonly version: string | null; readonly versionEvidence: string | null };
  readonly desktop: { readonly status: OpenCodeSurfaceStatus; readonly bundlePath: string | null; readonly version: string | null };
  readonly selected: "unknown";
  readonly subagentFirstWork: { readonly status: "unknown"; readonly reason: string };
}

export class OpenCodeHostError extends Error {
  readonly reasonCode: string;
  readonly details: Readonly<Record<string, string>>;
  constructor(reasonCode: string, message: string, details: Readonly<Record<string, string>> = {}) {
    super(message);
    this.name = "OpenCodeHostError";
    this.reasonCode = reasonCode;
    this.details = details;
  }
}

export interface OpenCodeLocation {
  readonly home: string;
  // An explicit configuration directory; the platform default below `home` when omitted.
  readonly opencodeConfigHome?: string;
  readonly env?: NodeJS.ProcessEnv;
  readonly platform?: NodeJS.Platform;
}

function insideHome(path: string | undefined, home: string): path is string {
  if (typeof path !== "string" || !isAbsolute(path)) return false;
  const tail = relative(home, resolve(path));
  return tail !== "" && !tail.startsWith("..") && !isAbsolute(tail);
}

/**
 * OpenCode's user configuration directory (`${XDG_CONFIG_HOME:-$HOME/.config}/opencode`).
 * Follows XDG_CONFIG_HOME only when it names a directory inside `home`, so a run targeting another
 * home is never redirected to the invoking user's real configuration.
 */
export function opencodeConfigRoot(input: OpenCodeLocation): string {
  if (input.opencodeConfigHome !== undefined) return resolve(input.opencodeConfigHome);
  const home = resolve(input.home);
  const env = input.env ?? process.env;
  return join(insideHome(env.XDG_CONFIG_HOME, home) ? resolve(env.XDG_CONFIG_HOME) : join(home, ".config"), OPENCODE_CONFIG_DIRECTORY);
}

function entryKind(path: string): "directory" | "file" | "other" | null {
  try {
    const stats = fsModule.lstatSync(path);
    if (stats.isSymbolicLink()) return "other";
    return stats.isDirectory() ? "directory" : stats.isFile() ? "file" : "other";
  } catch (error) {
    if (["ENOENT", "ENOTDIR"].includes(String((error as NodeJS.ErrnoException).code))) return null;
    throw error;
  }
}

/** The existing user configuration directory is the selection evidence; a binary or project `.opencode/` alone is not. */
export function opencodeSelectionStatus(input: OpenCodeLocation): "selected" | "not-selected" | "unknown" {
  try {
    const kind = entryKind(opencodeConfigRoot(input));
    return kind === "directory" ? "selected" : kind === null ? "not-selected" : "unknown";
  } catch {
    return "unknown";
  }
}

function plistValue(text: string, key: string): string | null {
  const expression = new RegExp(`<key>\\s*${key}\\s*</key>\\s*<string>([^<]*)</string>`, "u");
  return expression.exec(text)?.[1]?.trim() || null;
}

/** Read-only identity. `opencode --version` starts no session; the Desktop bundle is read on macOS only. */
export function probeOpenCodeHost(input: {
  readonly home?: string;
  readonly executable?: string;
  readonly desktopBundlePath?: string;
  readonly env?: NodeJS.ProcessEnv;
  readonly now?: string;
} = {}): OpenCodeHostIdentity {
  const home = resolve(input.home ?? homedir());
  const env = input.env ?? process.env;
  const executable = input.executable ?? "opencode";
  const observedAt = input.now ?? new Date().toISOString().replace(/\.\d{3}Z$/u, "Z");
  let cli: OpenCodeHostIdentity["cli"] = { status: "not-detected", executable: null, version: null, versionEvidence: null };
  // `opencode --version` initializes XDG config/cache/state/data directories under HOME on startup.
  // Run the version probe with an isolated disposable scratch directory so probing stays strictly read-only.
  let probeScratch: string | null = null;
  try {
    probeScratch = fsModule.mkdtempSync(join(tmpdir(), "einzbern-opencode-probe-"));
    const probeEnv: NodeJS.ProcessEnv = {
      ...env,
      HOME: probeScratch,
      USERPROFILE: probeScratch,
      XDG_CONFIG_HOME: join(probeScratch, "config"),
      XDG_DATA_HOME: join(probeScratch, "data"),
      XDG_STATE_HOME: join(probeScratch, "state"),
      XDG_CACHE_HOME: join(probeScratch, "cache"),
    };
    const result = spawnSync(executable, ["--version"], { encoding: "utf8", timeout: process.platform === "win32" ? 15_000 : 5_000, maxBuffer: 16_384, env: probeEnv, shell: false, windowsHide: true });
    if ((result.error as NodeJS.ErrnoException | null)?.code === "ENOENT") cli = { status: "not-detected", executable: null, version: null, versionEvidence: null };
    else if (result.error || result.status !== 0) cli = { status: "unavailable", executable, version: null, versionEvidence: "opencode --version did not return successfully" };
    else {
      const text = `${result.stdout ?? ""}\n${result.stderr ?? ""}`.trim();
      const version = /(?:^|\n)(?:opencode\s+)?v?(\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?)(?:\s|$)/iu.exec(text)?.[1] ?? null;
      cli = { status: version === null ? "unknown" : "available", executable, version, versionEvidence: version === null ? null : "opencode --version" };
    }
  } catch {
    cli = { status: "unavailable", executable, version: null, versionEvidence: "opencode --version could not be observed" };
  } finally {
    if (probeScratch !== null) {
      try { fsModule.rmSync(probeScratch, { recursive: true, force: true }); } catch {}
    }
  }

  const candidates = input.desktopBundlePath !== undefined
    ? [resolve(input.desktopBundlePath)]
    : process.platform === "darwin" ? ["/Applications/OpenCode.app", join(home, "Applications", "OpenCode.app")] : [];
  let desktop: OpenCodeHostIdentity["desktop"] = { status: candidates.length === 0 ? "unknown" : "not-detected", bundlePath: null, version: null };
  for (const bundlePath of candidates) {
    try {
      if (entryKind(bundlePath) !== "directory") continue;
      const plist = fsModule.readFileSync(join(bundlePath, "Contents", "Info.plist"), "utf8");
      const name = plistValue(plist, "CFBundleName");
      const named = name === "OpenCode";
      desktop = { status: named ? "available" : "unknown", bundlePath, version: named ? plistValue(plist, "CFBundleShortVersionString") : null };
      if (named) break;
    } catch {
      desktop = { status: "unknown", bundlePath, version: null };
    }
  }
  return {
    schemaVersion: "tcrn.opencode-host-identity.v1",
    observedAt,
    cli,
    desktop,
    selected: "unknown",
    subagentFirstWork: { status: "unknown", reason: "OpenCode has no subagent-start hook; a subagent starts with AGENTS.md, skills and its profile text" },
  };
}

function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

async function regularFileText(path: string, reasonCode: string): Promise<string | null> {
  const kind = entryKind(path);
  if (kind === null) return null;
  if (kind !== "file") throw new OpenCodeHostError(reasonCode, `${path} is not a regular file`, { path });
  return readFile(path, "utf8");
}

// ---- Managed local bridge plugin: plugins/einzbern/index.js ----

export function opencodePluginFile(input: OpenCodeLocation): string {
  return join(opencodeConfigRoot(input), OPENCODE_PLUGINS_DIRECTORY, OPENCODE_PLUGIN_NAME, OPENCODE_PLUGIN_ENTRY);
}

/**
 * Render the zero-dependency OpenCode V2 server plugin that bridges prompt recall, declined-navigation
 * pointer injection and the `read` tool window guard to the device's stable `engine/hook.mjs`.
 * Embeds only a portable home-relative device path (never an absolute user path).
 */
export function renderOpenCodePlugin(input: {
  readonly deviceHome: string;
  readonly home: string;
  readonly platform?: NodeJS.Platform;
}): string {
  const platform = input.platform ?? process.platform;
  const paths = platform === "win32" ? win32 : posix;
  if (typeof input.deviceHome !== "string" || input.deviceHome.length === 0 || !paths.isAbsolute(input.deviceHome)) {
    throw new OpenCodeHostError("OPENCODE_PLUGIN_PATH_UNSUPPORTED", `the device directory must be an absolute ${platform} path`, { deviceHome: String(input.deviceHome) });
  }
  const relativeDevice = paths.relative(input.home, input.deviceHome).replaceAll("\\", "/") || ".";
  if (paths.isAbsolute(relativeDevice) && platform !== "win32") {
    throw new OpenCodeHostError("OPENCODE_PLUGIN_PATH_UNSUPPORTED", "the device directory needs a relative home binding", { deviceHome: input.deviceHome });
  }
  const header = "// SPDX-License-Identifier: Apache-2.0";
  const body = [
    "// Managed by Einzbern. Bridges OpenCode V2 session and read-tool hooks to engine/hook.mjs.",
    'import { execFile } from "node:child_process";',
    'import { homedir } from "node:os";',
    'import { join, resolve } from "node:path";',
    "",
    `const DEFAULT_DEVICE = ${JSON.stringify(relativeDevice)};`,
    "const MAX_SESSIONS = 256;",
    "",
    "const deviceRoot = () => {",
    "  const configured = process.env.EINZBERN_HOME;",
    '  if (typeof configured === "string" && configured.length > 0) return resolve(configured);',
    "  return resolve(homedir(), DEFAULT_DEVICE);",
    "};",
    "",
    "const remember = (map, key, value) => {",
    "  if (map.has(key)) map.delete(key);",
    "  map.set(key, value);",
    "  if (map.size > MAX_SESSIONS) {",
    "    const oldest = map.keys().next().value;",
    "    if (oldest !== undefined) map.delete(oldest);",
    "  }",
    "};",
    "",
    "const runHook = (event, payload) =>",
    "  new Promise((done) => {",
    "    try {",
    "      const device = deviceRoot();",
    '      const launcher = join(device, "engine", "hook.mjs");',
    '      const child = execFile("node", [launcher, event], {',
    '        env: { ...process.env, EINZBERN_HOME: device, EINZBERN_HOST: "opencode" },',
    "        maxBuffer: 4 * 1024 * 1024,",
    "        windowsHide: true,",
    "      }, (error, stdout) => {",
    "        if (error) return done(null);",
    '        const text = typeof stdout === "string" ? stdout.trim() : "";',
    "        if (!text) return done(null);",
    "        try { done(JSON.parse(text)); } catch { done(null); }",
    "      });",
    '      child.on("error", () => done(null));',
    "      if (child.stdin) child.stdin.end(JSON.stringify(payload));",
    "    } catch {",
    "      done(null);",
    "    }",
    "  });",
    "",
    "export default {",
    '  id: "einzbern",',
    "  async setup(ctx) {",
    "    const recallBySession = new Map();",
    "    const navigationBySession = new Map();",
    "    const sessionDirectory = async (sessionID) => {",
    '      if (typeof sessionID === "string" && sessionID.length > 0 && ctx?.session?.get) {',
    "        try {",
    "          const session = await ctx.session.get({ sessionID });",
    '          const directory = session?.location?.directory ?? session?.directory;',
    '          if (typeof directory === "string" && directory.length > 0) return directory;',
    "        } catch {}",
    "      }",
    '      const fallback = ctx?.location?.directory;',
    '      return typeof fallback === "string" && fallback.length > 0 ? fallback : process.cwd();',
    "    };",
    "",
    '    await ctx.session.hook("prompt", async (event) => {',
    "      const sessionID = event?.sessionID;",
    '      if (typeof sessionID !== "string" || sessionID.length === 0) return;',
    '      const prompt = typeof event?.prompt?.text === "string" ? event.prompt.text : "";',
    "      const cwd = await sessionDirectory(sessionID);",
    '      const answer = await runHook("user-prompt-submit", { cwd, prompt });',
    "      const context = answer?.hookSpecificOutput?.additionalContext;",
    '      if (typeof context === "string" && context.trim().length > 0) remember(recallBySession, sessionID, context);',
    "      else recallBySession.delete(sessionID);",
    "    });",
    "",
    '    await ctx.session.hook("context", async (event) => {',
    "      if (!Array.isArray(event?.system)) return;",
    "      const sessionID = event?.sessionID;",
    '      if (typeof sessionID !== "string" || sessionID.length === 0) return;',
    "      let navigation = navigationBySession.get(sessionID);",
    "      if (navigation === undefined) {",
    "        const cwd = await sessionDirectory(sessionID);",
    '        const answer = await runHook("session-start", { cwd });',
    "        const context = answer?.hookSpecificOutput?.additionalContext;",
    '        navigation = typeof context === "string" && context.trim().length > 0 ? context : "";',
    "        remember(navigationBySession, sessionID, navigation);",
    "      }",
    '      if (navigation.length > 0) event.system.push({ type: "text", text: navigation });',
    "      const recalled = recallBySession.get(sessionID);",
    '      if (typeof recalled === "string" && recalled.length > 0) event.system.push({ type: "text", text: recalled });',
    "    });",
    "",
    '    await ctx.tool.hook("execute.before", async (event) => {',
    '      if (event?.tool !== "read") return;',
    "      const cwd = await sessionDirectory(event?.sessionID);",
    '      const answer = await runHook("pre-tool-use", { cwd, tool_name: "read", tool_input: event?.input ?? {} });',
    "      const output = answer?.hookSpecificOutput;",
    '      if (output?.permissionDecision === "deny" && typeof output.permissionDecisionReason === "string" && output.permissionDecisionReason.length > 0) {',
    "        throw new Error(output.permissionDecisionReason);",
    "      }",
    "    });",
    "  },",
    "};",
    "",
  ];
  const unmarked = [header, ...body].join("\n");
  return [header, `// einzbern:managed-plugin v1 sha256=${sha256(unmarked)}`, ...body].join("\n");
}

/** owned: marker digest matches every other line; modified: marker present but mismatched; foreign: no marker. */
export function opencodePluginOwnership(text: string): "owned" | "modified" | "foreign" {
  const lines = text.split("\n");
  const index = lines.findIndex(line => PLUGIN_MARKER.test(line));
  if (index === -1) return "foreign";
  const digest = PLUGIN_MARKER.exec(lines[index]!)![1];
  return sha256([...lines.slice(0, index), ...lines.slice(index + 1)].join("\n")) === digest ? "owned" : "modified";
}

export type OpenCodePluginAction = "create" | "update" | "remove" | "current" | "conflict" | "absent";
export interface OpenCodePluginPlan {
  readonly schemaVersion: typeof OPENCODE_PLUGIN_SCHEMA_VERSION;
  readonly root: string;
  readonly path: string;
  readonly action: OpenCodePluginAction;
  readonly before: string | null;
  readonly after: string | null;
  readonly changed: boolean;
  readonly conflict: boolean;
}

export interface OpenCodePluginRequest extends OpenCodeLocation {
  readonly deviceHome: string;
  readonly install?: boolean;
}

/**
 * Plan the managed OpenCode bridge plugin file, or return null when OpenCode's user configuration
 * directory does not exist. Edited or foreign files at the managed path are conflicts and never overwritten.
 */
export async function planOpenCodePlugin(input: OpenCodePluginRequest): Promise<OpenCodePluginPlan | null> {
  const root = opencodeConfigRoot(input);
  if (entryKind(root) !== "directory") return null;
  const pluginsDir = join(root, OPENCODE_PLUGINS_DIRECTORY);
  const pluginsDirKind = entryKind(pluginsDir);
  if (pluginsDirKind !== null && pluginsDirKind !== "directory") {
    throw new OpenCodeHostError("OPENCODE_PLUGIN_PATH_UNSUPPORTED", `${pluginsDir} is not a directory`, { path: pluginsDir });
  }
  const pluginDir = join(pluginsDir, OPENCODE_PLUGIN_NAME);
  const pluginDirKind = entryKind(pluginDir);
  if (pluginDirKind !== null && pluginDirKind !== "directory") {
    throw new OpenCodeHostError("OPENCODE_PLUGIN_PATH_UNSUPPORTED", `${pluginDir} is not a directory`, { path: pluginDir });
  }
  const path = join(pluginDir, OPENCODE_PLUGIN_ENTRY);
  const before = await regularFileText(path, "OPENCODE_PLUGIN_PATH_UNSUPPORTED");
  const install = input.install ?? true;
  const wanted = install ? renderOpenCodePlugin({ deviceHome: input.deviceHome, home: input.home, ...(input.platform === undefined ? {} : { platform: input.platform }) }) : null;
  const ownership = before === null ? null : opencodePluginOwnership(before);

  if (wanted === null) {
    if (before === null) return { schemaVersion: OPENCODE_PLUGIN_SCHEMA_VERSION, root, path, action: "absent", before: null, after: null, changed: false, conflict: false };
    if (ownership === "owned") return { schemaVersion: OPENCODE_PLUGIN_SCHEMA_VERSION, root, path, action: "remove", before, after: null, changed: true, conflict: false };
    return { schemaVersion: OPENCODE_PLUGIN_SCHEMA_VERSION, root, path, action: "conflict", before, after: before, changed: false, conflict: true };
  }
  if (before === null) return { schemaVersion: OPENCODE_PLUGIN_SCHEMA_VERSION, root, path, action: "create", before: null, after: wanted, changed: true, conflict: false };
  if (before === wanted) return { schemaVersion: OPENCODE_PLUGIN_SCHEMA_VERSION, root, path, action: "current", before, after: wanted, changed: false, conflict: false };
  if (ownership === "owned") return { schemaVersion: OPENCODE_PLUGIN_SCHEMA_VERSION, root, path, action: "update", before, after: wanted, changed: true, conflict: false };
  return { schemaVersion: OPENCODE_PLUGIN_SCHEMA_VERSION, root, path, action: "conflict", before, after: before, changed: false, conflict: true };
}

/** Apply a managed OpenCode bridge plugin plan. Replaced or removed files are backed up first. */
export async function applyOpenCodePlugin(plan: OpenCodePluginPlan, input: { readonly at: string; readonly deviceHome: string }): Promise<void> {
  if (plan.conflict) {
    throw new OpenCodeHostError("OPENCODE_PLUGIN_USER_EDITED", `${plan.path} is not an unmodified ${BRAND.engine.name} plugin; preserve it for review`, { path: plan.path });
  }
  if (!plan.changed) return;
  if (await regularFileText(plan.path, "OPENCODE_PLUGIN_PATH_UNSUPPORTED") !== plan.before) {
    throw new OpenCodeHostError("OPENCODE_PLUGIN_CONCURRENT_MODIFICATION", `${plan.path} changed after planning`, { path: plan.path });
  }
  const stamp = utcStamp(input.at);
  if (plan.before !== null) {
    const backup = join(backupsPath(input.deviceHome), stamp, "host-plugins", OPENCODE_HOST, OPENCODE_PLUGIN_ENTRY);
    if (entryKind(backup) === null) {
      await ensureDeviceDirectory(dirname(backup));
      await writeFileAtomic(backup, plan.before);
    }
  }
  if (plan.after === null) {
    await rm(plan.path, { force: true });
    // Remove the managed plugin directory only when it is now empty.
    try {
      const remaining = await readdir(dirname(plan.path));
      if (remaining.length === 0) await rm(dirname(plan.path), { recursive: true, force: true });
    } catch {}
  } else {
    await ensureDeviceDirectory(dirname(plan.path));
    await writeFileAtomic(plan.path, plan.after);
  }
}

// ---- Subagent profiles: one per tier row of the device policy's opencode host ----

export type OpenCodeProfileTier = Pick<ModelsTierRecord, "order" | "category" | "model" | "effort">;

/** The subagent profile ID a tier row dispatches with. Order distinguishes rows within a category. */
export function opencodeProfileName(tier: Pick<ModelsTierRecord, "order" | "category">): string {
  return `${OPENCODE_PROFILE_PREFIX}${tier.category.replace(/[^a-z0-9-]/gu, "-")}-${tier.order}`;
}

/** Format an OpenCode model selector: appends `#<effort>` when effort is explicit and model carries no variant yet. */
export function opencodeProfileModel(tier: Pick<ModelsTierRecord, "model" | "effort">): string {
  const model = tier.model.trim();
  const effort = tier.effort.trim();
  if (effort === "" || effort === "default" || model.includes("#")) return model;
  return `${model}#${effort}`;
}

/**
 * Render one OpenCode V2 subagent Markdown profile (`mode: subagent`, `model: provider/model[#variant]`).
 * The marker digest covers every other line of the file as ownership evidence.
 */
export function renderOpenCodeProfile(tier: OpenCodeProfileTier): string {
  const name = opencodeProfileName(tier);
  const model = opencodeProfileModel(tier);
  const frontmatter = [
    "---",
    `name: ${JSON.stringify(name)}`,
    `description: ${JSON.stringify(`${BRAND.engine.name} ${tier.category} tier, policy order ${tier.order}. Dispatch it when execution-policy-resolve names this profile.`)}`,
    "mode: subagent",
    `model: ${JSON.stringify(model)}`,
    "---",
  ];
  const body = [
    `You are a worker dispatched by a main conversation that uses ${BRAND.engine.name}.`,
    "",
    `- ${NAVIGATION_LINES[1]} When no skill tool is available, read \`${OPENCODE_SKILL_ENTRY}\`.`,
    "- Follow the task prompt: it names your scope, the paths you may write and the report to return. Read your own work context before acting.",
    "- Finish with one complete report. Write long results to the file the task names and return a short summary with its path. The host delivers your final message to the main conversation; do not send it again.",
    "- Do not start subagents or message other sessions.",
    "",
  ];
  const unmarked = [...frontmatter, ...body].join("\n");
  return [...frontmatter, `<!-- einzbern:managed-profile v1 sha256=${sha256(unmarked)} -->`, ...body].join("\n");
}

/** owned: the marker's digest matches the rest; modified: marker mismatches; foreign: no marker. */
export function opencodeProfileOwnership(text: string): "owned" | "modified" | "foreign" {
  const lines = text.split("\n");
  const index = lines.findIndex(line => PROFILE_MARKER.test(line));
  if (index === -1) return "foreign";
  const digest = PROFILE_MARKER.exec(lines[index]!)![1];
  return sha256([...lines.slice(0, index), ...lines.slice(index + 1)].join("\n")) === digest ? "owned" : "modified";
}

export type OpenCodeProfileAction = "create" | "update" | "remove" | "current" | "conflict";
export interface OpenCodeProfileFile {
  readonly name: string;
  readonly path: string;
  readonly action: OpenCodeProfileAction;
  readonly before: string | null;
  readonly after: string | null;
}
export interface OpenCodeProfilesPlan {
  readonly schemaVersion: typeof OPENCODE_PROFILES_SCHEMA_VERSION;
  readonly root: string;
  readonly directory: string;
  readonly files: readonly OpenCodeProfileFile[];
  readonly changed: boolean;
  readonly conflicts: readonly string[];
}

export interface OpenCodeProfilesRequest extends OpenCodeLocation {
  // The opencode host's tier rows; null when the device policy has no opencode host.
  readonly tiers: readonly OpenCodeProfileTier[] | null;
  readonly install?: boolean;
}

/**
 * Plan the subagent profile files under `agents/`, or null when OpenCode's configuration directory
 * does not exist. Edited or foreign files are never overwritten.
 */
export async function planOpenCodeProfiles(input: OpenCodeProfilesRequest): Promise<OpenCodeProfilesPlan | null> {
  const root = opencodeConfigRoot(input);
  if (entryKind(root) !== "directory") return null;
  const directory = join(root, OPENCODE_PROFILES_DIRECTORY);
  const wanted = new Map<string, string>();
  if (input.install !== false) for (const tier of input.tiers ?? []) {
    if (tier.model.trim() !== "") wanted.set(opencodeProfileName(tier), renderOpenCodeProfile(tier));
  }
  const present: string[] = [];
  const directoryKind = entryKind(directory);
  if (directoryKind !== null && directoryKind !== "directory") {
    throw new OpenCodeHostError("OPENCODE_PROFILE_PATH_UNSUPPORTED", `${directory} is not a directory`, { path: directory });
  }
  if (directoryKind === "directory") {
    for (const entry of await readdir(directory)) if (entry.startsWith(OPENCODE_PROFILE_PREFIX) && entry.endsWith(".md")) present.push(entry.slice(0, -3));
  }
  const files: OpenCodeProfileFile[] = [];
  const conflicts: string[] = [];
  for (const name of [...new Set([...wanted.keys(), ...present])].sort()) {
    const path = join(directory, `${name}.md`);
    const before = await regularFileText(path, "OPENCODE_PROFILE_PATH_UNSUPPORTED");
    const after = wanted.get(name) ?? null;
    const ownership = before === null ? null : opencodeProfileOwnership(before);
    if (after === null) {
      if (ownership === "owned") files.push({ name, path, action: "remove", before, after: null });
      else if (before !== null) {
        // A retired policy row does not make a hand-edited or foreign file ours to
        // remove. Keep it visible as a conflict so plan/doctor can tell the user
        // why it remains, while retaining the null desired state for safe cleanup.
        files.push({ name, path, action: "conflict", before, after: null });
        conflicts.push(path);
      }
      continue;
    }
    if (before === null) files.push({ name, path, action: "create", before, after });
    else if (before === after) files.push({ name, path, action: "current", before, after });
    else if (ownership === "owned") files.push({ name, path, action: "update", before, after });
    else {
      files.push({ name, path, action: "conflict", before, after: before });
      conflicts.push(path);
    }
  }
  return {
    schemaVersion: OPENCODE_PROFILES_SCHEMA_VERSION,
    root,
    directory,
    files,
    changed: files.some(file => ["create", "update", "remove"].includes(file.action)),
    conflicts,
  };
}

/** Write a profile plan. Replaced or removed files are backed up to the device directory first. */
export async function applyOpenCodeProfiles(plan: OpenCodeProfilesPlan, input: { readonly at: string; readonly deviceHome: string }): Promise<void> {
  const blockingConflict = plan.files.find(file => file.action === "conflict" && file.after !== null);
  if (blockingConflict !== undefined) {
    throw new OpenCodeHostError("OPENCODE_PROFILE_USER_EDITED", `${blockingConflict.path} is not an unmodified ${BRAND.engine.name} profile; preserve it for review`, { path: blockingConflict.path });
  }
  const changed = plan.files.filter(file => file.action === "create" || file.action === "update" || file.action === "remove");
  for (const file of changed) {
    if (await regularFileText(file.path, "OPENCODE_PROFILE_PATH_UNSUPPORTED") !== file.before) {
      throw new OpenCodeHostError("OPENCODE_PROFILE_CONCURRENT_MODIFICATION", `${file.path} changed after planning`, { path: file.path });
    }
  }
  const stamp = utcStamp(input.at);
  for (const file of changed) {
    if (file.before !== null) {
      const backup = join(backupsPath(input.deviceHome), stamp, "host-profiles", OPENCODE_HOST, `${file.name}.md`);
      if (entryKind(backup) === null) {
        await ensureDeviceDirectory(dirname(backup));
        await writeFileAtomic(backup, file.before);
      }
    }
    if (file.after === null) await rm(file.path, { force: true });
    else {
      await ensureDeviceDirectory(dirname(file.path));
      await writeFileAtomic(file.path, file.after);
    }
  }
}

export type OpenCodeProfileStatus = "current" | "missing" | "stale" | "modified" | "not-selected";

/** Whether the profile a resolved tier names is installed as the policy renders it. */
export async function inspectOpenCodeProfile(input: OpenCodeLocation & { readonly tier: OpenCodeProfileTier }): Promise<{ readonly name: string; readonly status: OpenCodeProfileStatus }> {
  const name = opencodeProfileName(input.tier);
  const root = opencodeConfigRoot(input);
  if (entryKind(root) !== "directory") return { name, status: "not-selected" };
  let text: string | null;
  try { text = await regularFileText(join(root, OPENCODE_PROFILES_DIRECTORY, `${name}.md`), "OPENCODE_PROFILE_PATH_UNSUPPORTED"); }
  catch { return { name, status: "modified" }; }
  if (text === null) return { name, status: "missing" };
  if (text === renderOpenCodeProfile(input.tier)) return { name, status: "current" };
  return { name, status: opencodeProfileOwnership(text) === "owned" ? "stale" : "modified" };
}

interface LocalSession {
  readonly id: string;
  readonly projectID: string;
  readonly location: { readonly directory: string };
}

interface TuiLocation {
  readonly directory: string;
  readonly project?: { readonly id: string };
}

interface LocalTui {
  readonly location?: TuiLocation;
  readonly client: { session: { create(args: { location: { directory: string } }): Promise<LocalSession> } };
  readonly data: {
    session: { get(id: string): LocalSession | undefined };
    location: { default(): TuiLocation };
  };
  readonly ui: { router: { current(): { type: string; sessionID?: string } } };
}

interface LocalWork {
  readonly directory: string;
  readonly engineLibraryRoot: string;
  readonly libraryId: string;
  readonly projectId: string;
  readonly request: import("./execution-fallback.js").HostExecutionRequest;
}

interface LocalSidebar {
  create(work: LocalWork): Promise<string | null>;
  current(id: string): number | null;
  read(id: string): Promise<readonly string[]>;
  dispose(): void;
}

/** Only a trusted local controller can request creation. Never import a session ID or receipt from plugin options. */
export function openCodeSidebar(ctx: LocalTui, invalidate: () => void, enabled: boolean): LocalSidebar | null {
  const args = process.argv.slice(2);
  const directory = process.cwd();
  const location = (): TuiLocation => ctx.location ?? ctx.data.location.default();
  const project = location()?.project?.id;
  const device = deviceHome();
  if (enabled !== true || !args.includes("--standalone") || args.some(arg => arg !== "--standalone" && arg !== "--print-logs") ||
      !project || location()?.directory !== directory || userDisabled(device)) return null;

  const sessions = new Map<string, { source: import("./codex-root-scope.js").SessionWorkSource; deadline: number }>();
  let stopped = false;
  const identity = fsModule.lstatSync(device, { throwIfNoEntry: false });
  if (!identity?.isDirectory()) return null;
  function sameDevice(): boolean {
    const now = fsModule.lstatSync(device, { throwIfNoEntry: false });
    return now?.dev === identity?.dev && now?.ino === identity?.ino;
  }
  function dispose(): void {
    if (stopped) return;
    stopped = true;
    sessions.clear();
    watcher.close();
    invalidate();
  }
  let watcher: fsModule.FSWatcher;
  try {
    watcher = fsModule.watch(device, (_, file) => {
      try {
        if (!file || file === "user-disabled" || !sameDevice()) dispose();
      } catch {
        dispose();
      }
    });
  } catch {
    return null;
  }
  watcher.on("error", dispose);

  function active(): boolean {
    return !stopped && sameDevice() && device === deviceHome() && !userDisabled(device) &&
      location()?.directory === directory && location()?.project?.id === project;
  }

  function matches(session: LocalSession | undefined, id: string): boolean {
    return !!session && session.id === id && session.projectID === project && session.location?.directory === directory;
  }

  function current(id: string): number | null {
    const binding = sessions.get(id);
    if (!binding || !active() || binding.deadline <= Date.now()) return null;
    const route = ctx.ui.router.current();
    return route.type === "session" && route.sessionID === id && matches(ctx.data.session.get(id), id) ? binding.deadline : null;
  }

  return {
    dispose, current,
    async create({ directory: target, engineLibraryRoot, libraryId, projectId, request }) {
      const { capabilities, authorization } = request;
      const deadline = Date.parse(authorization.expiresAt ?? "");
      if (!active() || directory !== target || !isAbsolute(engineLibraryRoot) || !(deadline > Date.now()) ||
          (request.projectRef && (request.projectRef.libraryId !== libraryId || request.projectRef.projectId !== projectId)) ||
          capabilities.hostKind !== OPENCODE_HOST || capabilities.toolName !== "session.create" ||
          request.phase !== "dispatch" || request.selection.kind !== "host-managed") return null;
      const { validateWorkspace } = await import("./workspace.js");
      const { prepareHostNativeDispatch } = await import("./dispatch-workflow.js");
      const { recordHostNativeEvents } = await import("./native-tool-evidence.js");
      const state = await validateWorkspace(engineLibraryRoot);
      if (state.metadata.workspaceId !== libraryId || !state.work.some(row => !row.tombstone &&
          row.projectId === projectId && row.id === request.workId && row.revision === request.workRevision)) return null;
      const argumentsValue = { location: { directory } };
      const preparation = await prepareHostNativeDispatch(state, request, { selection: request.selection, argumentsValue }, device);
      if (!preparation.attempt || !active() || Date.now() >= deadline) return null;
      const raw = await ctx.client.session.create(argumentsValue);
      if (!active() || !raw?.id || !matches(raw, raw.id) || sessions.has(raw.id) || Date.now() >= deadline) return null;
      // Successful creation accepts the session only. It says nothing about model execution or work completion.
      const receipt = recordHostNativeEvents(preparation, [{
        id: "created", kind: "host-response", sourceTool: "session.create", raw, at: new Date().toISOString(),
        providerId: { pointer: "/id" }, status: { pointer: "/id", mapping: { [raw.id]: "accepted" } },
      }]);
      sessions.set(raw.id, { deadline, source: {
        host: OPENCODE_HOST, sessionId: raw.id, device, engineLibraryRoot, libraryId, projectId,
        binding: { kind: "execution", attemptId: preparation.attempt.id, receipt },
      } });
      return raw.id;
    },
    async read(id) {
      const { readSessionWork } = await import("./codex-root-scope.js");
      const result = await readSessionWork(current(id) !== null, async () => sessions.get(id)?.source ?? null);
      if (result.status !== "ready" || current(id) === null) return [];
      return result.items.map(item => item.key.replace(/[\p{Cc}\p{Cf}]/gu, "") + " " + item.status);
    },
  };
}

/** Render beside a trusted controller module. The ordinary server bridge never registers a CLI plugin. */
export function renderOpenCodeSidebar(): string {
  return `import { Plugin } from "@opencode/plugin/tui"
import { createMemo, createSignal, onCleanup, Show, For } from "solid-js"
import { openCodeSidebar, connect, enabled } from "./controller.js"

export default Plugin.define({
  id: "einzbern-work",
  async setup(ctx) {
    if (!ctx.ui?.slot || ctx.options.enabled === false) return
    const [active, setActive] = createSignal(true)
    const controller = openCodeSidebar(ctx, () => setActive(false), enabled)
    if (!controller) return
    try {
      await connect(ctx, controller)
      const remove = ctx.ui.slot({ append: "sidebar.content", render(input) {
        const selected = createMemo(() => {
          const id = input.sessionID
          const deadline = active() && controller.current(id)
          return deadline ? { id, deadline } : null
        })
        return <Show when={selected()} keyed>{({ id, deadline }) => {
          const [visible, show] = createSignal(true)
          const [open, expand] = createSignal(false)
          const [rows, setRows] = createSignal([])
          let version = 0
          const expiry = setTimeout(() => show(false), Math.min(2147483647, deadline - Date.now()))
          onCleanup(() => {
            version++
            clearTimeout(expiry)
          })
          async function toggle(): Promise<void> {
            const request = ++version
            setRows([])
            expand(!open())
            if (!open()) return
            const lines = await controller.read(id).catch(() => [])
            if (request !== version || !visible() || !controller.current(id)) return
            if (lines.length) setRows(lines)
            else show(false)
          }
          return <Show when={visible()}><box onMouseDown={toggle}>
            <text>{open() ? "▾" : "▸"} 相关工单</text>
            <For each={rows()}>{line => <text>{line}</text>}</For>
          </box></Show>
        }}</Show>
      }})
      return () => {
        controller.dispose()
        remove()
      }
    } catch {
      controller.dispose()
    }
  }
})
`;
}
