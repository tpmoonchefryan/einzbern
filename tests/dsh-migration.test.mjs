// SPDX-License-Identifier: Apache-2.0
// TCRN-CROSS-STORY-809. Replay profile snapshots without requiring a DSH installation.
import "./helpers/device-home.mjs";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { dshPatchDeviceHome } from "../dist/build/packages/core/src/dsh-plugin.js";
import { inspectDshPlugin } from "../dist/build/packages/core/src/index.js";

const name = "dsh-mana-orchestrate";
const entry = "- insert:\n    - id: mana-orchestrate\n      name: dsh-mana-orchestrate\n";
const custom = "- id: theme\n  config:\n    deviceHome: /unrelated\n    color: blue # keep\n";

async function fixture(t) {
  const home = await mkdtemp(join(tmpdir(), "einzbern-dsh-"));
  t.after(() => rm(home, { recursive: true, force: true }));
  const deviceHome = join(home, ".einzbern");
  const root = join(home, ".dsh", "profiles");
  const inspect = () => inspectDshPlugin({ home, deviceHome, env: {} });
  async function profile(id, patch = custom) {
    const path = join(root, id);
    const installed = join(path, "node_modules", name);
    await mkdir(installed, { recursive: true });
    const manifest = join(path, "package.json");
    const bundle = join(installed, "package.json");
    const config = join(path, "cordis.patch.yml");
    await writeFile(config, patch);
    const declare = version => writeFile(manifest, JSON.stringify({ dependencies: { theme: "1", [name]: version } }));
    const install = version => writeFile(bundle, JSON.stringify({ name, version }));
    await declare("0.2.0");
    await install("0.2.0");
    return { declare, install, manifest, bundle, config };
  }
  return { inspect, profile };
}

test("809: partial upgrade, repair, removal and rollback keep user patches and other profiles", async t => {
  const { inspect, profile } = await fixture(t);
  const active = await profile("active", entry + custom);
  const other = await profile("other");
  await active.declare("0.1.0");
  await active.install("0.1.0");
  const before = await inspect();
  assert.deepEqual(before.causes, []);
  const previous = await Promise.all([active.manifest, active.bundle].map(path => readFile(path)));
  await active.declare("0.2.0");
  assert.deepEqual((await inspect()).causes, ["DSH_PLUGIN_VERSION_MISMATCH"]);
  await rm(active.bundle);
  assert.deepEqual((await inspect()).causes, ["DSH_PLUGIN_PACKAGE_UNREADABLE"]);
  await active.install("0.2.0");
  const repaired = await inspect();
  assert.deepEqual(repaired.causes, []);
  assert.equal(repaired.profiles[0].version, "0.2.0");
  assert.deepEqual(await inspect(), repaired);
  await active.declare("0.3.0");
  await active.install("0.3.0");
  assert.deepEqual((await inspect()).causes, []);
  await active.declare(undefined);
  await rm(active.bundle);
  const removed = await inspect();
  assert.deepEqual(removed.causes, ["DSH_PLUGIN_MISSING", "DSH_PLUGIN_PATCH_RETAINED"]);
  assert.deepEqual(removed.profiles[1], before.profiles[1]);
  await writeFile(active.manifest, previous[0]);
  await writeFile(active.bundle, previous[1]);
  assert.deepEqual(await inspect(), before);
  assert.equal(await readFile(active.config, "utf8"), entry + custom);
  assert.equal(await readFile(other.config, "utf8"), custom);
});

test("809: ambiguous patches do not claim a matching launcher, unsupported versions stay visible", async t => {
  const { inspect, profile } = await fixture(t);
  await profile("collision", "- id: mana-orchestrate\n  name: user-plugin\n");
  await profile("duplicate", entry + entry);
  const future = await profile("future");
  await future.declare("99.0.0");
  await future.install("99.0.0");
  const unreadable = await profile("unreadable");
  await rm(unreadable.config);
  await mkdir(unreadable.config);
  const { profiles } = await inspect();
  for (const row of profiles.slice(0, 2)) {
    assert.deepEqual(row.causes, ["DSH_PLUGIN_PATCH_CONFLICT"]);
    assert.equal(row.hookPathMatches, null);
  }
  assert.deepEqual(profiles[2].causes, ["DSH_PLUGIN_VERSION_UNVERIFIED"]);
  assert.deepEqual(profiles[3].causes, ["DSH_PROFILE_UNREADABLE"]);
  assert.equal(profiles[3].hookPath, null);
});

test("809: nested user data, comments and nameless manifests do not mask a malformed declaration", async t => {
  const { inspect, profile } = await fixture(t);
  const active = await profile("main", [
    "- id: theme", "  config:", "    choices:", "      - id: mana-orchestrate",
    "        name: unrelated", "- id: mana-orchestrate # custom", "  config:",
    '    deviceHome: "~/my # device" # keep', "",
  ].join("\n"));
  await writeFile(active.bundle, JSON.stringify({ version: "0.2.0" }));
  const result = await inspect();
  assert.deepEqual(result.causes, ["DSH_PLUGIN_HOOK_PATH_MISMATCH"]);
  assert.ok(result.profiles[0].hookPath.endsWith(join("my # device", "engine", "hook.mjs")));
  await active.declare(null);
  assert.deepEqual((await inspect()).causes, ["DSH_PROFILE_UNREADABLE"]);
});

test("809: successive id patches replace the path and ignore nested user fields", async t => {
  const { inspect, profile } = await fixture(t);
  const override = "- id: mana-orchestrate\n  config:\n";
  const initial = override + "    deviceHome: ~/first\n";
  const changed = override + "    deviceHome: ~/second\n";
  const nested = override + "    options:\n      deviceHome: ~/nested\n";
  await profile("changed", initial + custom + changed + "- id: mana-orchestrate\n  disabled: false\n");
  await profile("default", initial + nested);
  await profile("duplicate", entry + "- insert:\n    - id: mana-orchestrate\n");
  const noId = "- name: dsh-mana-orchestrate\n";
  await profile("missing", entry + noId);
  await profile("missing-both", noId + noId);
  const { profiles: [updated, cleared, duplicate, missing, bothMissing] } = await inspect();
  assert.deepEqual(updated.causes, ["DSH_PLUGIN_HOOK_PATH_MISMATCH"]);
  assert.ok(updated.hookPath.endsWith(join("second", "engine", "hook.mjs")));
  assert.deepEqual(cleared.causes, []);
  assert.equal(cleared.hookPathMatches, true);
  for (const row of [duplicate, missing, bothMissing]) {
    assert.deepEqual(row.causes, ["DSH_PLUGIN_PATCH_CONFLICT"]);
    assert.equal(row.hookPath, null);
  }
});

const installedPatch = entry + "      config:\n        deviceHome: ~/other-engine\n";
const enable = "- id: mana-orchestrate\n  disabled: false\n";
const homePatch = value => `- id: mana-orchestrate\n  config:\n    deviceHome: ${value}\n`;
for (const [label, patch, directory] of [
  ["quoted name", '- id: mana-orchestrate\n  name: "dsh-mana-orchestrate" # was "legacy"\n', "other-engine"],
  ["empty home", homePatch('"" # was "~/other"'), null],
  ["single quotes", homePatch("'~/a''s # path' # was 'old'"), "a's # path"],
  ["double quotes", homePatch('"~/a\\" # path" # was "old"'), 'a" # path'],
  ["plain hash", homePatch("~/a#b # old"), "a#b"],
  ["indentless config", "- id: sidecar\n  config:\n  - id: mana-orchestrate\n    name: user-data\n", "other-engine"],
  ["nested insert", "- id: sidecar\n  config:\n    insert:\n    - id: mana-orchestrate\n", "other-engine"],
  ["indentless insert", "- insert:\n  - id: mana-orchestrate\n", "conflict"],
]) {
  test(`809: preserve patch scope and scalar boundaries for ${label}`, async t => {
    const { inspect, profile } = await fixture(t);
    const text = installedPatch + patch + enable;
    const active = await profile("main", text);
    const { profiles: [row] } = await inspect();
    assert.equal(await readFile(active.config, "utf8"), text);
    if (directory === "conflict") {
      assert.deepEqual(row.causes, ["DSH_PLUGIN_PATCH_CONFLICT"]);
      assert.equal(row.hookPath, null);
    } else {
      assert.deepEqual(row.causes, directory ? ["DSH_PLUGIN_HOOK_PATH_MISMATCH"] : []);
      assert.equal(row.hookPathMatches, !directory);
      assert.equal(dshPatchDeviceHome(text), directory ? `~/${directory}` : "");
      // A decoded double quote cannot be used in a quoted launcher command.
      if (directory?.includes('"')) assert.equal(row.hookPath, null);
      else assert.ok(row.hookPath.endsWith(join(directory ?? ".einzbern", "engine", "hook.mjs")));
    }
  });
}
