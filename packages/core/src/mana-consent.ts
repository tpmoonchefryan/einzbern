// SPDX-License-Identifier: Apache-2.0
import { createHash, randomUUID } from "node:crypto";
import { lstatSync } from "node:fs";
import { lstat, readFile, realpath, rename, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";

import { writeFileAtomic } from "./atomic-file.js";
import { deviceHome, userDisabledPath, userDisabledReceipt, withUserSwitchLock } from "./device-home.js";
import { CODEX_CONFIG_FILE, HOST_HOOK_FILES } from "./host-hooks.js";
import { BRAND } from "./names.js";
import { SKILL_COPY_ROOTS, skillCopyPath } from "./skill-copies.js";

// Hook inference defaults to Codex. A default or a CLI target is never evidence
// of the foreground host. Reject nested, conflicting and redirected profiles.
function currentHost(): Host | undefined {
  const env = process.env;
  const codex = Boolean(env.CODEX_THREAD_ID?.trim() || env.CODEX_SESSION_ID?.trim());
  const claude = env.CLAUDECODE === "1";
  if (codex === claude || env.DEVIN_PROJECT_DIR) return;
  const host = codex ? "codex" : "claude-code";
  if (env.EINZBERN_HOST !== undefined && env.EINZBERN_HOST !== host) return;
  const override = codex ? env.CODEX_HOME : env.CLAUDE_CONFIG_DIR;
  if (override && resolve(override) !== join(homedir(), codex ? ".codex" : ".claude")) return;
  return host;
}

type Host = "codex" | "claude-code";

async function localFile(path: string): Promise<{ text: string; mode: number } | undefined> {
  const stat = await lstat(path);
  if (!stat.isFile() || stat.nlink !== 1 || await realpath(path) !== path) return;
  if (process.getuid && stat.uid !== process.getuid()) return;
  const bytes = await readFile(path);
  const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  if (text.startsWith("\uFEFF")) return;
  return { text, mode: stat.mode & 0o777 };
}

// Only edit the documented local file form. Ambiguous tables, duplicate
// entries and other selectors require the host's own settings UI.
function codexEdit(text: string, skill: string): string | undefined {
  const lines = text.split("\n");
  const keys = new Set<string>();
  const selectors = new Set<string>();
  let found = false;
  let features = false;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]!.trim();
    if (!line || line.startsWith("#")) continue;
    if (line === "[features]") {
      if (features || keys.has("features") || lines[++index]?.trim() !== "hooks = true") return;
      features = true;
      continue;
    }
    if (line === "[[skills.config]]") {
      const path = lines[++index]?.trim().match(/^path = "((?:[^"\\\x00-\x1f]|\\\\)+)"$/u)?.[1]?.replaceAll("\\\\", "\\");
      const enabled = lines[++index];
      if (!path || selectors.has(path) || !enabled || !/^enabled = (true|false)$/u.test(enabled.trim())) return;
      selectors.add(path);
      if (path !== skill) {
        if (path.includes(BRAND.helper.id)) return;
        continue;
      }
      if (enabled.trim() !== "enabled = true") return;
      lines[index] = enabled.replace("true", "false");
      found = true;
      continue;
    }
    // Only unambiguous top-level scalar entries are safe without a full TOML parser.
    const key = /^([A-Za-z0-9_-]+)[ \t]*=[ \t]*(?:true|false|"[^"\\\x00-\x1f]*"|0|[1-9][0-9]{0,14})$/u.exec(line)?.[1];
    if (features || selectors.size || !key || key === "skills" || keys.has(key)) return;
    keys.add(key);
  }
  if (found) return lines.join("\n");
  const newline = text.includes("\r\n") ? "\r\n" : "\n";
  return text + ["", "[[skills.config]]", `path = ${JSON.stringify(skill)}`, "enabled = false", ""].join(newline);
}

function claudeEdit(text: string): string | undefined {
  const settings = JSON.parse(text);
  if (Array.isArray(settings) || !settings || typeof settings !== "object") return;
  // A parse/stringify round trip must not drop duplicate properties or alter numbers.
  if (text.replace(/"(?:[^"\\]|\\.)*"|\s+/gu, token => token.startsWith('"') ? token : "") !== JSON.stringify(settings)) return;
  const permissions = settings?.permissions;
  if (!permissions || typeof permissions !== "object" || Array.isArray(permissions)) return;
  const deny = permissions.deny === undefined ? [] : permissions.deny;
  if (!Array.isArray(deny) || deny.some((rule) => typeof rule !== "string" || rule.startsWith("Skill") && (rule === "Skill" || rule.includes("*") || rule.includes(BRAND.helper.id)))) return;
  permissions.deny = [...deny, `Skill(${BRAND.helper.id})`, `Skill(${BRAND.helper.id} *)`];
  return JSON.stringify(settings, null, 2) + "\n";
}

async function plan(host: Host): Promise<{ file: string; next: string; digest: string; mode: number } | undefined> {
  const root = SKILL_COPY_ROOTS.find((item) => item.host === (host === "codex" ? "codex" : "claude"));
  if (!root) return;
  const skill = join(skillCopyPath(homedir(), root), "SKILL.md");
  const entry = await localFile(skill);
  if (!entry?.text.replaceAll("\r\n", "\n").startsWith(`---\nname: ${BRAND.helper.id}\n`)) return;
  const file = join(homedir(), host === "codex" ? CODEX_CONFIG_FILE : HOST_HOOK_FILES[host]);
  const config = await localFile(file);
  if (!config) return;
  const next = host === "codex" ? codexEdit(config.text, skill) : claudeEdit(config.text);
  if (!next) return;
  const digest = createHash("sha256").update(JSON.stringify([host, file, config, skill, entry.text])).digest("hex");
  return { file, next, digest, mode: config.mode };
}

async function period(): Promise<string | undefined> {
  const marker = await localFile(userDisabledPath());
  return marker && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/u.test(marker.text) ? marker.text : undefined;
}

function claimPath(host: Host): string {
  return join(deviceHome(), `mana-consent-${host}`);
}

function proof(ticket: string): string {
  return createHash("sha256").update(ticket).digest("hex");
}

export async function disabledResponse(): Promise<ReturnType<typeof userDisabledReceipt> & { mana?: { host: Host; question: string; instruction: string; accept: string[]; decline: string[] } }> {
  const receipt = userDisabledReceipt();
  const host = currentHost();
  if (!host) return receipt;
  try {
    return await withUserSwitchLock(async () => {
      const id = await period();
      if (!id) return receipt;
      const path = claimPath(host);
      if (lstatSync(path, { throwIfNoEntry: false })) {
        const claim = await localFile(path);
        if (!claim || claim.text.startsWith(id) || !/^[a-f0-9-]{36}(?: [a-f0-9]{64} [a-f0-9]{64})?$/u.test(claim.text)) return receipt;
      }
      const edit = await plan(host);
      if (!edit) return receipt;
      const ticket = randomUUID();
      await writeFileAtomic(path, [id, proof(ticket), edit.digest].join(" "));
      return { ...receipt, mana: {
        host, question: `是否同步停用当前宿主 ${host} 的 Mana Orchestrate？`,
        instruction: "只询问一次。仅用户明确同意时执行 accept，否则执行 decline。继续原任务。",
        accept: ["user-switch", "--action", "mana-accept", "--ticket", ticket],
        decline: ["user-switch", "--action", "mana-decline", "--ticket", ticket],
      } };
    });
  } catch {
    // A missing profile, unsupported syntax or unavailable lock must never block work.
    return receipt;
  }
}

export async function answerMana(ticket: string, accepted: boolean): Promise<{ reasonCode: string; host?: Host; message?: string }> {
  const host = currentHost();
  const unchanged = { reasonCode: "MANA_UNCHANGED" };
  if (!host) return unchanged;
  try {
    return await withUserSwitchLock(async () => {
      const id = await period();
      if (!id) return unchanged;
      const path = claimPath(host);
      if (!lstatSync(path, { throwIfNoEntry: false })) return unchanged;
      const claim = await localFile(path);
      if (!claim?.text.startsWith(`${id} ${proof(ticket)} `)) return unchanged;
      // Consume before any effect, including failed writes and refusals.
      await writeFileAtomic(path, id);
      if (!accepted) return unchanged;
      const edit = await plan(host);
      if (!edit || claim.text !== `${id} ${proof(ticket)} ${edit.digest}`) return unchanged;
      const temp = join(dirname(edit.file), `.tmp-${randomUUID()}`);
      await writeFile(temp, edit.next, { flag: "wx", mode: edit.mode });
      try {
        if ((await plan(host))?.digest !== edit.digest || await period() !== id) return unchanged;
        await rename(temp, edit.file);
      } finally {
        await unlink(temp).catch(() => undefined);
      }
      return { reasonCode: "MANA_DISABLED", host, message: "已更新当前宿主配置，重启宿主后生效。请继续工作。" };
    });
  } catch {
    return { reasonCode: "MANA_UPDATE_UNVERIFIED" };
  }
}
