// SPDX-License-Identifier: Apache-2.0
// INIT113 EPIC236: skill archive containment and setup/migration module ownership.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { cp, link, mkdir, mkdtemp, readFile, realpath, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test, { after } from "node:test";

const repositoryRoot = resolve(import.meta.dirname, "..");
const archiveTemplate = join(repositoryRoot, "scripts/templates/helper/create-skill-archive.mjs");
const coreBuild = join(repositoryRoot, "dist/build/packages/core/src");
const base = await realpath(await mkdtemp(join(tmpdir(), "init113-epic236-")));
after(() => rm(base, { recursive: true, force: true }));

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

test("INIT113 ARCHIVE: external output is stable and output inside the skill tree is refused before writing", async () => {
  const skillRoot = join(base, "helper", "skill", "mana-orchestrate");
  const scripts = join(skillRoot, "scripts");
  const external = join(base, "external-output");
  const generator = join(scripts, "create-skill-archive.mjs");
  await mkdir(scripts, { recursive: true });
  await mkdir(external, { recursive: true });
  await writeFile(join(skillRoot, "SKILL.md"), "# Temporary generated Skill\n");
  await cp(archiveTemplate, generator);

  const outsideArchive = join(external, "skill-archive.json");
  const outsideRun = () => spawnSync(process.execPath, [generator, "--output", outsideArchive], { cwd: base, encoding: "utf8" });
  const first = outsideRun();
  assert.equal(first.status, 0, first.stderr);
  const firstBytes = await readFile(outsideArchive);
  assert.equal(first.stdout.trim(), sha256(firstBytes));
  const second = outsideRun();
  assert.equal(second.status, 0, second.stderr);
  assert.deepEqual(await readFile(outsideArchive), firstBytes, "an outside archive is byte stable across repeat generation");
  assert.equal(second.stdout.trim(), first.stdout.trim());

  const hardlinkInside = join(skillRoot, "prior-archive-hardlink.json");
  await link(outsideArchive, hardlinkInside);
  const linkedBytes = await readFile(hardlinkInside);
  const refusedHardlink = outsideRun();
  assert.equal(refusedHardlink.status, 1);
  assert.match(refusedHardlink.stderr, /ARCHIVE_OUTPUT_INSIDE_TREE/u);
  assert.deepEqual(await readFile(hardlinkInside), linkedBytes, "a refused external hardlink write leaves the in-tree alias unchanged");
  assert.deepEqual(await readFile(outsideArchive), linkedBytes, "a refused external hardlink write leaves the requested output unchanged");
  await unlink(hardlinkInside);
  const afterHardlink = outsideRun();
  assert.equal(afterHardlink.status, 0, afterHardlink.stderr);
  assert.deepEqual(await readFile(outsideArchive), firstBytes, "removing the in-tree hardlink restores a byte-stable outside rerun");

  const existingInside = join(skillRoot, "prior-archive.json");
  const priorBytes = Buffer.from("prior archive must survive\n");
  await writeFile(existingInside, priorBytes);
  const refusedExisting = spawnSync(process.execPath, [generator, "--output", existingInside], { cwd: base, encoding: "utf8" });
  assert.equal(refusedExisting.status, 1);
  assert.match(refusedExisting.stderr, /ARCHIVE_OUTPUT_INSIDE_TREE/u);
  assert.deepEqual(await readFile(existingInside), priorBytes, "a refused in-tree write leaves existing bytes unchanged");

  const missingInside = join(skillRoot, "new-archive.json");
  const refusedMissing = spawnSync(process.execPath, [generator, "--output", missingInside], { cwd: base, encoding: "utf8" });
  assert.equal(refusedMissing.status, 1);
  assert.match(refusedMissing.stderr, /ARCHIVE_OUTPUT_INSIDE_TREE/u);
  assert.equal(existsSync(missingInside), false, "a refused in-tree write creates no output");
});

test("INIT113 ARCHIVE: a dangling external symlink cannot write its first archive inside the skill tree", { skip: process.platform === "win32" }, async () => {
  const root = await mkdtemp(join(base, "symlink-"));
  const skillRoot = join(root, "skill", "mana-orchestrate");
  const scripts = join(skillRoot, "scripts");
  const external = join(root, "external-output");
  const generator = join(scripts, "create-skill-archive.mjs");
  await mkdir(scripts, { recursive: true });
  await mkdir(external, { recursive: true });
  await writeFile(join(skillRoot, "SKILL.md"), "# Temporary generated Skill\n");
  await cp(archiveTemplate, generator);

  const internalTarget = join(skillRoot, "first-run-archive.json");
  const danglingOutput = join(external, "dangling-skill-archive.json");
  await symlink(internalTarget, danglingOutput);
  const refused = spawnSync(process.execPath, [generator, "--output", danglingOutput], { cwd: root, encoding: "utf8" });
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /ARCHIVE_OUTPUT_INSIDE_TREE/u);
  assert.equal(existsSync(internalTarget), false, "the first run does not follow a dangling output link into the skill tree");
});

test("INIT113 MIGRATE: setup contract initializes the mode modules and migration skips its registry step", async () => {
  const importCore = (name) => import(pathToFileURL(join(coreBuild, name)).href);
  const [contract, setup, fresh, maintain, restore] = await Promise.all([
    importCore("setup-contract.js"),
    importCore("setup.js"),
    importCore("setup-fresh.js"),
    importCore("setup-maintain.js"),
    importCore("setup-restore.js"),
  ]);

  assert.equal(setup.SETUP_ACTOR, contract.SETUP_ACTOR, "the existing setup API re-exports its shared actor");
  assert.deepEqual(fresh.WIRING_STEPS, contract.WIRING_STEPS, "fresh setup keeps the canonical ordered steps");
  assert.ok(contract.WIRING_STEPS.includes("registry"));
  assert.deepEqual(contract.MIGRATION_WIRING_STEPS, contract.WIRING_STEPS.filter(step => step !== "registry"));
  assert.ok(!contract.MIGRATION_WIRING_STEPS.includes("registry"), "migration leaves its migratedFrom registry writes to applyMigration");
  assert.equal(typeof maintain.planUpdateSetup, "function");
  assert.equal(typeof restore.planRestoreSetup, "function");
});
