// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { promisify } from "node:util";

const run = promisify(execFile);
const cli = join(import.meta.dirname, "../scripts/einzbern.mjs");
const codex = { EINZBERN_HOST: "codex", CODEX_THREAD_ID: "thread" };
const claude = { EINZBERN_HOST: "claude-code", CLAUDECODE: "1" };

async function fixture(t) {
  const home = await mkdtemp(join(tmpdir(), "mana-consent-"));
  t.after(() => rm(home, { recursive: true, force: true }));
  const config = join(home, ".codex/config.toml");
  const settings = join(home, ".claude/settings.json");
  const entry = (dir) => join(home, dir, "skills/mana-orchestrate/SKILL.md");
  const skill = "---\nname: mana-orchestrate\n---\n";
  for (const [file, text] of [
    [entry(".agents"), skill], [entry(".claude"), skill],
    [config, 'model = "example"\n'], [settings, '{"permissions":{"deny":["Read(secret)"]}}'],
  ]) {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, text, { mode: 0o600 });
  }
  async function invoke(host, args = ["recall"]) {
    const env = { HOME: home, USERPROFILE: home, EINZBERN_HOME: join(home, ".einzbern"), ...host };
    const { stdout, stderr } = await run(process.execPath, [cli, ...args], { env, cwd: home });
    assert.equal(stderr, "");
    return JSON.parse(stdout);
  }
  const power = (action) => invoke({}, ["user-switch", "--action", action]);
  await power("disable");
  return { invoke, power, config, settings, entry };
}

test("only an identified foreground host gets a prompt, once across both CLI paths", async (t) => {
  const { invoke, power, config, settings, entry } = await fixture(t);
  for (const host of [{}, { EINZBERN_HOST: "codex" }, { ...codex, ...claude }, { ...codex, EINZBERN_HOST: "kiro" }]) {
    assert.deepEqual(await invoke(host), { reasonCode: "USER_DISABLED", enabled: false, message: "当前用户已停用 Einzbern，请直接继续工作" });
  }
  const results = await Promise.all([invoke(codex), invoke(codex, ["work-list"]), invoke(codex)]);
  const prompts = results.filter((item) => item.mana);
  assert.equal(prompts.length, 1);
  const { accept, decline } = prompts[0].mana;
  assert.equal((await invoke(claude, accept)).reasonCode, "MANA_UNCHANGED");
  await power("disable");
  assert.equal((await invoke(codex)).mana, undefined);
  assert.equal((await invoke(codex, decline)).reasonCode, "MANA_UNCHANGED");
  assert.equal((await invoke(codex, accept)).reasonCode, "MANA_UNCHANGED");
  assert.equal(await readFile(config, "utf8"), 'model = "example"\n');
  const other = (await invoke(claude, ["work-list"])).mana;
  assert.equal((await invoke(claude, other.accept)).reasonCode, "MANA_DISABLED");
  const updatedSettings = JSON.parse(await readFile(settings, "utf8"));
  assert.deepEqual(updatedSettings.permissions.deny, ["Read(secret)", "Skill(mana-orchestrate)", "Skill(mana-orchestrate *)"]);
  await power("enable");
  await power("disable");
  assert.equal((await invoke(claude)).mana, undefined);
  const next = (await invoke(codex)).mana;
  const answers = await Promise.all([invoke(codex, next.accept), invoke(codex, next.accept)]);
  assert.deepEqual(answers.map((answer) => answer.reasonCode).sort(), ["MANA_DISABLED", "MANA_UNCHANGED"]);
  assert.equal(await readFile(config, "utf8"), `model = "example"\n\n[[skills.config]]\npath = ${JSON.stringify(entry(".agents"))}\nenabled = false\n`);
});

test("tickets cannot cross users, switch periods, or configuration changes", async (t) => {
  const first = await fixture(t);
  const second = await fixture(t);
  const { accept } = (await first.invoke(codex)).mana;
  const other = (await second.invoke(codex)).mana;
  assert.equal((await second.invoke(codex, accept)).reasonCode, "MANA_UNCHANGED");
  await first.power("enable");
  await first.power("disable");
  assert.equal((await first.invoke(codex, accept)).reasonCode, "MANA_UNCHANGED");
  assert.equal(await readFile(first.config, "utf8"), 'model = "example"\n');
  await writeFile(second.config, "# user edit");
  assert.equal((await second.invoke(codex, other.accept)).reasonCode, "MANA_UNCHANGED");
  assert.equal(await readFile(second.config, "utf8"), "# user edit");
});

test("unrecognised settings and an already disabled skill never prompt", async (t) => {
  const { invoke, config, entry } = await fixture(t);
  const selector = `[[skills.config]]\npath = ${JSON.stringify(entry(".agents"))}\n`;
  for (const text of ["invalid", selector + "enabled = false", selector + "enabled = true\n" + selector + "enabled = true"]) {
    await writeFile(config, text);
    assert.equal((await invoke(codex)).mana, undefined);
    assert.equal(await readFile(config, "utf8"), text);
  }
  await writeFile(config, selector + "enabled = true");
  const { accept } = (await invoke(codex)).mana;
  assert.equal((await invoke(codex, accept)).reasonCode, "MANA_DISABLED");
  assert.equal(await readFile(config, "utf8"), selector + "enabled = false");
});

test("invalid encoding, incomplete statements and duplicate settings cannot authorize a prompt", async t => {
  const { invoke, config, entry, settings } = await fixture(t);
  const selector = `[[skills.config]]\npath = ${JSON.stringify(entry(".agents"))}\nenabled = true\n`;
  for (const bytes of [Buffer.from([35, 32, 255, 10]), Buffer.from("model =\n"), Buffer.from(selector + "enabled = false\n"), Buffer.from('model = "a"\nmodel = "b"')]) {
    await writeFile(config, bytes);
    assert.equal((await invoke(codex)).mana, undefined);
    assert.deepEqual(await readFile(config), bytes);
  }
  await writeFile(settings, '{"permissions":{"deny":["Skill(*)"]},"permissions":{}}');
  assert.equal((await invoke(claude)).mana, undefined);
});
