// SPDX-License-Identifier: Apache-2.0

// TCRN-CROSS-STORY-548 R4, AC4: what this device's DSH profiles say about the Mana Orchestrate
// plugin, read and never written. DSH keeps no hook file Einzbern writes (host-hooks.ts,
// HOST_HOOKS_HOST_NOT_FILE_BASED); its plugin runs the stable launcher itself, so what doctor and
// the setup plan can tell is whether each profile carries the plugin, which version, and whether
// the launcher the plugin would run is the one this device directory holds.
//
//   detected      <home>/.dsh/profiles/ is a directory
//   installed     the profile's package.json lists dsh-mana-orchestrate in its dependencies
//   version       <profile>/node_modules/dsh-mana-orchestrate/package.json's version, or null
//   hookPath      <deviceHome>/engine/hook.mjs, deviceHome being the plugin entry's deviceHome in
//                 <profile>/cordis.patch.yml. Missing overrides use EINZBERN_HOME or ~/.einzbern.
//                 An unreadable or ambiguous patch leaves the launcher unknown.
//
// TCRN-CROSS-STORY-809: keep dependency declarations separate from local package evidence.
// An interrupted install or retained patch warrants review. No repair or deletion is implied.

import { lstat, readdir, readFile } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";

import { deviceHome as defaultDeviceHome } from "./device-home.js";
import { hookLauncherPath } from "./host-hooks.js";

export const DSH_PLUGIN_PACKAGE = "dsh-mana-orchestrate" as const;
export const DSH_PLUGIN_ENTRY_ID = "mana-orchestrate" as const;
export const DSH_PLUGIN_REASON_CODES = Object.freeze([
  "DSH_PLUGIN_MISSING",
  "DSH_PLUGIN_PACKAGE_UNREADABLE",
  "DSH_PLUGIN_VERSION_UNVERIFIED",
  "DSH_PLUGIN_VERSION_MISMATCH",
  "DSH_PLUGIN_PATCH_CONFLICT",
  "DSH_PLUGIN_PATCH_RETAINED",
  "DSH_PLUGIN_HOOK_PATH_MISMATCH",
  "DSH_PROFILE_UNREADABLE",
] as const);
export type DshPluginReasonCode = typeof DSH_PLUGIN_REASON_CODES[number];

export interface DshPluginInput {
  // The user's home, which holds .dsh/profiles/.
  readonly home: string;
  // The device directory whose launcher the plugin should run.
  readonly deviceHome: string;
  readonly platform?: NodeJS.Platform;
  // Where EINZBERN_HOME is read for the plugin's default; this process's environment by default.
  readonly env?: Readonly<Record<string, string | undefined>>;
}

export interface DshProfileInspection {
  readonly name: string;
  readonly installed: boolean;
  readonly version: string | null;
  // The configured launcher, when identifiable. This does not establish activation.
  readonly hookPath: string | null;
  // null if no launcher could be identified.
  readonly hookPathMatches: boolean | null;
  readonly causes: readonly DshPluginReasonCode[];
}

export interface DshPluginInspection {
  readonly detected: boolean;
  readonly profilesRoot: string;
  readonly profiles: readonly DshProfileInspection[];
  // Every profile's causes, each named once.
  readonly causes: readonly DshPluginReasonCode[];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

async function isDirectory(path: string): Promise<boolean> {
  try {
    const stats = await lstat(path);
    return stats.isDirectory();
  } catch {
    return false;
  }
}

async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, "utf8")) as unknown;
}

function unquote(value: string): string {
  // Only consume one scalar. Quotes inside a trailing comment have no meaning.
  const single = /^'(?:[^']|'')*'(?=\s+#|\s*$)/u.exec(value);
  if (single) return single[0].slice(1, -1).replaceAll("''", "'");
  const double = /^"(?:[^"\\]|\\.)*"(?=\s+#|\s*$)/u.exec(value);
  if (double) {
    try {
      return JSON.parse(double[0]) as string;
    } catch {
      // Keep unsupported YAML escapes literal.
      return double[0].slice(1, -1);
    }
  }
  return value.replace(/(?:^|\s)#.*$/u, "").trim();
}

// A package supplies its own insertion. A profile may contain only an id-based
// override. Keep nested lists and following sibling patches out of its config.
// This is a diagnostic for block mappings, not an interpreter for arbitrary YAML.
function inspectPatch(text: string): { present: boolean; conflict: boolean; configured: string } {
  type Entry = { nested: boolean; id?: string; name?: string; deviceHome?: string };
  const entries: Entry[] = [];
  let entry: Entry | undefined;
  let rootDepth: number | undefined;
  let insertDepth: number | undefined;
  let indent = 0;
  let configIndent: number | undefined;
  for (const line of text.split(/\r?\n/u)) {
    if (/^\s*(?:#|$)/u.test(line)) continue;
    const item = /^ *- +/u.exec(line);
    if (item) {
      const depth = line.length - line.trimStart().length;
      rootDepth ??= depth;
      // Only the root list and direct children of a root insert are patches.
      // A sequence can start in the same column as its mapping key.
      if (depth === rootDepth) insertDepth = undefined;
      else if (insertDepth === undefined || (insertDepth !== 0 && depth !== insertDepth)) {
        if (configIndent === 0) configIndent = undefined;
        continue;
      } else insertDepth = depth;
      indent = item[0].length;
      entry = { nested: depth > rootDepth };
      entries.push(entry);
      configIndent = undefined;
    }
    if (!entry) continue;
    const field = item ? line.slice(indent) : line.trimStart();
    const depth = line.length - field.length;
    if (depth < indent) {
      insertDepth = undefined;
      entry = undefined;
      continue;
    }
    const match = /^(id|name|insert|config|deviceHome):\s*(.*)$/u.exec(field);
    const key = match?.[1];
    if (depth === indent) {
      if (!entry.nested) insertDepth = key === "insert" ? 0 : undefined;
      configIndent = key === "config" ? 0 : undefined;
      // DSH replaces config as a whole. An omitted config preserves the previous path.
      if (key === "config") entry.deviceHome = "";
    } else if (configIndent === 0) configIndent = depth;
    if ((depth === indent && (key === "id" || key === "name")) ||
        (depth === configIndent && key === "deviceHome")) {
      entry[key] = unquote(match?.[2] ?? "");
    }
  }
  const ours = entries.filter(row => row.id === DSH_PLUGIN_ENTRY_ID || row.name === DSH_PLUGIN_PACKAGE);
  let configured = "";
  for (const [index, row] of ours.entries()) {
    // Only subsequent top-level patches targeting the same id can amend an entry.
    if ((row.name !== undefined && row.name !== DSH_PLUGIN_PACKAGE) ||
        (index > 0 && (row.nested || !row.id || ours[0]?.id !== row.id))) {
      return { present: true, conflict: true, configured: "" };
    }
    configured = row.deviceHome ?? configured;
  }
  return { present: ours.length > 0, conflict: false, configured };
}

export function dshPatchDeviceHome(text: string): string {
  return inspectPatch(text).configured;
}

function pluginDeviceHome(configured: string, input: DshPluginInput): string {
  if (configured.length > 0) {
    if (configured === "~" || configured.startsWith("~/")) return join(input.home, configured.slice(1));
    return isAbsolute(configured) ? configured : resolve(input.home, configured);
  }
  return defaultDeviceHome(input.env ?? process.env, input.home);
}

async function inspectProfile(root: string, name: string, input: DshPluginInput, expected: string): Promise<DshProfileInspection> {
  const directory = join(root, name);
  let manifest: unknown;
  try {
    manifest = await readJson(join(directory, "package.json"));
  } catch {
    return { name, installed: false, version: null, hookPath: null, hookPathMatches: null, causes: ["DSH_PROFILE_UNREADABLE"] };
  }
  if (!isObject(manifest) || (manifest["dependencies"] !== undefined && !isObject(manifest["dependencies"]))) {
    return { name, installed: false, version: null, hookPath: null, hookPathMatches: null, causes: ["DSH_PROFILE_UNREADABLE"] };
  }
  const dependencies = manifest["dependencies"] ?? {};
  const causes: DshPluginReasonCode[] = [];
  let patch = inspectPatch("");
  try {
    patch = inspectPatch(await readFile(join(directory, "cordis.patch.yml"), "utf8"));
  } catch (error) {
    if (!isObject(error) || error["code"] !== "ENOENT") causes.push("DSH_PROFILE_UNREADABLE");
  }
  if (patch.conflict) causes.push("DSH_PLUGIN_PATCH_CONFLICT");
  if (!Object.hasOwn(dependencies, DSH_PLUGIN_PACKAGE)) {
    causes.push("DSH_PLUGIN_MISSING");
    if (patch.present) causes.push("DSH_PLUGIN_PATCH_RETAINED");
    return { name, installed: false, version: null, hookPath: null, hookPathMatches: null, causes };
  }
  const requested = dependencies[DSH_PLUGIN_PACKAGE];
  if (typeof requested !== "string" || requested.trim() === "") causes.push("DSH_PROFILE_UNREADABLE");
  let version: string | null = null;
  try {
    const installed = await readJson(join(directory, "node_modules", DSH_PLUGIN_PACKAGE, "package.json"));
    if (isObject(installed) && (installed["name"] === undefined || installed["name"] === DSH_PLUGIN_PACKAGE) && typeof installed["version"] === "string") {
      version = installed["version"];
    }
  } catch {
    // A declared dependency can be missing after an interrupted install.
  }
  if (!version) causes.push("DSH_PLUGIN_PACKAGE_UNREADABLE");
  // The diagnostic recognizes the historic shell and the launcher bundle. Neither
  // recognition nor a matching path establishes that DSH loaded a compatible plugin.
  else if (version !== "0.1.0" && version !== "0.2.0" && version !== "0.3.0") causes.push("DSH_PLUGIN_VERSION_UNVERIFIED");
  if (version && typeof requested === "string" && /^\d+\.\d+\.\d+$/u.test(requested) && requested !== version) {
    causes.push("DSH_PLUGIN_VERSION_MISMATCH");
  }
  if (patch.conflict || causes.includes("DSH_PROFILE_UNREADABLE")) {
    return { name, installed: true, version, hookPath: null, hookPathMatches: null, causes };
  }
  let hookPath: string | null = null;
  try {
    hookPath = hookLauncherPath(pluginDeviceHome(patch.configured, input), input.platform ?? process.platform);
  } catch {
    hookPath = null;
  }
  const hookPathMatches = hookPath !== null && hookPath === expected;
  if (!hookPathMatches) causes.push("DSH_PLUGIN_HOOK_PATH_MISMATCH");
  return { name, installed: true, version, hookPath, hookPathMatches, causes };
}

/** Each DSH profile on this device and what it says about the plugin. Reads; writes nothing. */
export async function inspectDshPlugin(input: DshPluginInput): Promise<DshPluginInspection> {
  const profilesRoot = join(input.home, ".dsh", "profiles");
  if (!(await isDirectory(profilesRoot))) return { detected: false, profilesRoot, profiles: [], causes: [] };
  const expected = hookLauncherPath(input.deviceHome, input.platform ?? process.platform);
  const names: string[] = [];
  for (const entry of await readdir(profilesRoot, { withFileTypes: true })) {
    // node_modules beside the profiles is DSH's shared install, not a profile.
    if (!entry.isDirectory() || entry.name.startsWith(".") || entry.name === "node_modules") continue;
    names.push(entry.name);
  }
  names.sort();
  const profiles: DshProfileInspection[] = [];
  for (const name of names) profiles.push(await inspectProfile(profilesRoot, name, input, expected));
  const causes = [...new Set(profiles.flatMap((profile) => profile.causes))];
  return { detected: true, profilesRoot, profiles, causes };
}
