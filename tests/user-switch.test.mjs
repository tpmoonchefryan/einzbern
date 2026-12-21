// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFile, cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

import { FRAMEWORK_VERSION, computeInstallTreeDigest } from "../dist/build/packages/core/src/index.js";

const root = resolve(import.meta.dirname, "..");
const entry = join(root, "scripts/einzbern.mjs");
const at = "2026-12-12T01:00:00Z";
const disabled = { enabled: false, reasonCode: "USER_DISABLED", message: "当前用户已停用 Einzbern，请直接继续工作" };

test("user switch gates both launchers before library access and survives engine updates", async (t) => {
  const home = await mkdtemp(join(tmpdir(), "user-switch-"));
  t.after(() => rm(home, { recursive: true, force: true }));
  const device = join(home, ".einzbern");
  const first = join(home, "first");
  const second = join(home, "second");
  await mkdir(first);
  await mkdir(second);
  const env = { ...process.env, HOME: home, USERPROFILE: home, EINZBERN_HOME: device };
  function run(script, args, cwd = first, extra = {}) {
    const result = spawnSync(process.execPath, [script, ...args], {
      env: { ...env, ...extra }, encoding: "utf8", cwd, input: "invalid hook input",
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, "");
    return result.stdout;
  }
  const power = (action, script = entry) => JSON.parse(run(script, ["user-switch", "--action", action])).enabled;
  assert.equal(power("status"), true);
  const library = join(home, "library");
  const scope = ["--workspace", library];
  run(entry, ["init", ...scope, "--project-name", "Alpha", "--at", at]);
  const project = JSON.parse(run(entry, ["project-create", ...scope, "--at", at, "--external-key", "USER-SWITCH", "--name", "Alpha"]));
  const show = ["project-list", ...scope];
  const before = JSON.parse(run(entry, show));
  assert.ok(JSON.stringify(before).includes(project.record.id));

  assert.equal(power("disable"), false);
  const marker = join(device, "user-disabled");
  const period = await readFile(marker, "utf8");
  assert.equal(power("disable"), false);
  assert.equal(await readFile(marker, "utf8"), period);
  const hook = join(root, "scripts/einzbern-hook-launcher.mjs");
  const registry = join(device, "registry.json");
  await writeFile(registry, "invalid registry");
  const guard = join(home, "guard.cjs");
  await writeFile(guard, `
    const fs = require("node:fs");
    for (const api of [fs, fs.promises]) {
      for (const name of ["open", "readFile", "stat", "lstat", "readdir", "realpath", "readFileSync", "lstatSync", "statSync"]) {
        const original = api[name];
        if (!original) continue;
        api[name] = function(path, ...rest) {
          if (String(path).startsWith(process.env.LIBRARY) || path === process.env.REGISTRY) process.exit(91);
          return original.call(this, path, ...rest);
        };
      }
    }
    require("node:module").syncBuiltinESMExports();
  `);
  const guarded = { NODE_OPTIONS: '--require="' + guard.replaceAll("\\", "/") + '"', LIBRARY: library, REGISTRY: registry };
  for (const cwd of [first, second]) {
    for (const args of [show, ["recall", "--query", "Alpha", "--at", at], ["work-create"], ["agents-render"]]) {
      assert.deepEqual(JSON.parse(run(entry, args, cwd, guarded)), disabled);
    }
    for (const host of ["codex", "antigravity", "claude-code"]) {
      assert.equal(run(hook, ["user-prompt-submit"], cwd, { ...guarded, EINZBERN_HOST: host }), "");
    }
  }
  await rm(registry);
  const engine = join(device, "engine");
  await mkdir(engine, { recursive: true });
  const launcher = join(engine, "einzbern.mjs");
  await copyFile(join(root, "scripts/einzbern-launcher.mjs"), launcher);
  const tree = join(home, "tree");
  await mkdir(join(tree, "scripts/policy"), { recursive: true });
  for (const file of ["einzbern.mjs", "policy/knowledge-provenance.json"]) {
    await copyFile(join(root, "scripts", file), join(tree, "scripts", file));
  }
  await cp(join(root, "dist/build"), join(tree, "dist/build"), { recursive: true });
  const leaf = join(tree, "dist/build/packages/core/src/framework-version.js");
  const source = await readFile(leaf, "utf8");
  for (const version of ["0.1.0", FRAMEWORK_VERSION]) {
    await writeFile(leaf, source.replace('"' + FRAMEWORK_VERSION + '"', '"' + version + '"'));
    const { sha256 } = await computeInstallTreeDigest(tree);
    run(version === FRAMEWORK_VERSION ? launcher : entry, ["engine-update", "--from", tree, "--sha256", sha256, "--version", version, "--at", at]);
    assert.equal(power("status", launcher), false);
    assert.deepEqual(JSON.parse(run(launcher, show, second, guarded)), disabled);
    assert.equal(await readFile(marker, "utf8"), period);
  }
  assert.equal(power("enable", launcher), true);
  assert.deepEqual(JSON.parse(run(launcher, show, second)), before);
  assert.equal(power("disable", launcher), false);
  assert.notEqual(await readFile(marker, "utf8"), period);
});
