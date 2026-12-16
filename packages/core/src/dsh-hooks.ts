// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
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
