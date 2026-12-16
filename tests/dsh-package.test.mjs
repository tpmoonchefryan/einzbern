// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { packDsh } from "../scripts/pack-dsh.mjs";

test("standalone DSH archive keeps native entry, transitive files and package-relative maintenance", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "dsh-package-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = join(dir, "source");
  const build = join(root, "dist/build");
  function put(path, text) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
  put(join(root, "package.json"), '{"version":"1.2.3","type":"module"}');
  for (const path of ["scripts/dsh-maintain.mjs", "specs/dsh-install.md", "specs/dsh-session-work.md"]) {
    cpSync(resolve(import.meta.dirname, "..", path), join(root, path));
  }
  const core = join(build, "packages/core/src");
  put(join(core, "dsh-session-work.js"), 'import { value } from "./child.js"; if (import.meta.main) console.log(value);');
  const policy = "scripts/policy/knowledge-provenance.json";
  put(join(root, policy), '{"policy":true}');
  put(join(core, "child.js"), 'export const value = "native"; new URL("../../../../../scripts/policy/knowledge-provenance.json", import.meta.url);');
  put(join(core, "dsh-hooks.js"), 'export function trustedWebHost(home, modules, action) { if (action !== "install" || process.env.REJECT) throw new Error("preflight rejected"); } export function maintainWebBridge(...args) { if (args[3]) throw Object.assign(new Error(), { code: "ENOENT" }); return JSON.stringify(args); }');
  put(join(build, "packages/core/data/dispatch-defaults.json"), "{}");
  await assert.rejects(packDsh(root, dir), /memory-executors/u);
  put(join(build, "scripts/lib/memory-executors.json"), "{}");
  await assert.rejects(packDsh(root, dir), /--plugin/u);
  const plugin = join(dir, "plugin");
  put(join(plugin, "package.json"), '{"name":"dsh-mana-orchestrate","version":"0.2.0"}');
  await assert.rejects(packDsh(root, dir, plugin), /version mismatch/u);
  put(join(plugin, "package.json"), '{"name":"dsh-mana-orchestrate","version":"0.3.0"}');
  await assert.rejects(packDsh(root, dir, plugin), /index.js/u);
  const files = ["lib/index.js", "lib/client.js", "cordis.patch.yml"];
  for (const file of files) put(join(plugin, file), file);
  const archive = await packDsh(root, dir, plugin);
  assert.equal((await packDsh(root, join(dir, "again"), plugin)).sha256, archive.sha256);
  rmSync(root, { recursive: true });
  execFileSync("tar", ["-xzf", archive.path, "-C", dir]);
  const installed = join(dir, "einzbern-dsh-1.2.3");
  assert.equal(readFileSync(join(installed, policy), "utf8"), '{"policy":true}');
  const manifest = JSON.parse(readFileSync(join(installed, "manifest.json")));
  for (const file of manifest.files) {
    assert.equal(createHash("sha256").update(readFileSync(join(installed, file.path))).digest("hex"), file.sha256);
  }
  const lock = JSON.parse(readFileSync(join(installed, "plugin-lock.json")));
  for (const file of ["package.json", ...files]) {
    assert.equal(lock[file], createHash("sha256").update(readFileSync(join(plugin, file))).digest("hex"));
  }
  const env = { HOME: dir };
  const run = (key, ...args) => spawnSync(process.execPath, [join(installed, manifest.entries[key]), ...args], {
    cwd: dir, env, encoding: "utf8",
  });
  assert.equal(run("controller").stdout.trim(), "native");
  for (const action of ["install", "remove"]) {
    assert.deepEqual(JSON.parse(run("maintenance", action).stdout), [action, dir, join(installed, "node_modules"), null]);
  }
  env.REJECT = "yes";
  assert.match(run("maintenance", "install").stderr, /preflight rejected/u);
  assert.equal(run("maintenance", "remove").status, 0);
  delete env.REJECT;
  env.EINZBERN_DSH_LOCAL_PORT = "4321";
  const missing = run("maintenance", "install");
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /Missing DSH dependency/u);
  assert.equal(run("maintenance", "unknown").status, 2);
  assert.equal(run("maintenance", "install", "extra").status, 2);
});
