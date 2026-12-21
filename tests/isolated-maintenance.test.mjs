// SPDX-License-Identifier: Apache-2.0
import "./helpers/device-home.mjs";
import { verifyIsolatedReceipt } from "../dist/build/packages/core/src/isolated-maintenance.js";
import assert from "node:assert/strict";
import { createPrivateWindowsDirectory, privateWindowsMaintenancePaths, queryWindows } from "../scripts/lib/windows-system.mjs";
import { link, readFile, readdir, mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { appendToOwnStream, createLibrary, createIsolatedMaintenance, openIsolatedMaintenance, previewMaintenance } from "../dist/build/packages/core/src/index.js";

import { canonicalJson, deriveStableId } from "../dist/build/packages/protocol/src/index.js";

const LAPTOP = { deviceId: "b".repeat(32), displayName: "desk" };
const DESK = { deviceId: "a".repeat(32), displayName: "desk" };

let second = 0;
const at = () => {
  second += 1;
  return new Date(Date.UTC(2026, 8, 26, 16, 0, second)).toISOString().replace(".000Z", "Z");
};

async function writeDevice(home, device) {
  await mkdir(home, { recursive: true, mode: 0o700 });
  await writeFile(join(home, "device.json"), canonicalJson({ schemaVersion: "einzbern.device.v1", ...device, createdAt: "2026-09-26T00:00:00Z" }));
}

const projectCreated = (key, occurredAt) => ({
  operation: "project.created",
  record: { schemaVersion: "tcrn.project.v1", id: deriveStableId("project", key), externalKey: key, name: key, revision: 1, updatedAt: occurredAt, tombstone: false },
});

/** A library the desk (this process) and the laptop have both written to. */
async function twoDevices(context) {
  const scratch = await realpath(await mkdtemp(join(tmpdir(), "einzbern-upgrade-")));
  const base = process.platform === "win32" ? join(scratch, "private") : scratch;
  if (process.platform === "win32") assert.equal(createPrivateWindowsDirectory(base), true);
  const previous = process.env.EINZBERN_HOME;
  const homes = { desk: join(base, "home-desk"), laptop: join(base, "home-laptop") };
  await writeDevice(homes.desk, DESK);
  await writeDevice(homes.laptop, LAPTOP);
  process.env.EINZBERN_HOME = homes.desk;
  context.after(async () => {
    process.env.EINZBERN_HOME = previous;
    await rm(scratch, { recursive: true, force: true });
  });
  const library = await createLibrary(join(base, ".ether"), { createdAt: "2026-09-26T00:00:00Z", projectName: "Upgrade" });
  for (const [device, home, key] of [[DESK, homes.desk, "DESK"], [LAPTOP, homes.laptop, "LAPTOP"]]) {
    const occurredAt = at();
    await appendToOwnStream(library, device, [{ occurredAt, payload: projectCreated(key, occurredAt) }], { home });
  }
  return { base, library };
}

test("private recovery scope is checked again on every action", async context => {
  const { base, library } = await twoDevices(context);
  const home = join(base, "operator");
  await writeDevice(home, { deviceId: "c".repeat(32), displayName: "operator" });
  const original = await previewMaintenance(library.root);
  assert.equal(original.length, 2);
  assert.ok(original.every(item => item.missing.length));
  await assert.rejects(openIsolatedMaintenance(library.root, home));
  const a = await createIsolatedMaintenance(library.root, base, home);
  const b = await createIsolatedMaintenance(library.root, base, home);
  const [plan] = await a.preview();
  await assert.rejects(b.retire(plan));
  await assert.rejects(a.retire({ ...plan }));
  await a.retire(plan);
  assert.equal(await verifyIsolatedReceipt(a.root, plan.receipt), true);
  assert.equal(await verifyIsolatedReceipt(b.root, plan.receipt), false);
  assert.equal(await verifyIsolatedReceipt(library.root, plan.receipt), false);
  await rm(join(a.root, `retired-${plan.deviceId}.json`));
  const resumed = await openIsolatedMaintenance(a.root, home);
  const [retry] = await resumed.preview();
  await resumed.retire(retry);
  await resumed.retire(retry);
  assert.deepEqual(await previewMaintenance(library.root), original);
  await writeFile(join(a.root, "changed"), "changed");
  await assert.rejects(resumed.retire(retry));
});

import { spawnSync } from "node:child_process";
import { dirname } from "node:path";
import { streamDirectory } from "../dist/build/packages/core/src/akasha.js";

const maintenance = new URL("../dist/build/packages/core/src/isolated-maintenance.js", import.meta.url);
const interrupt = `
  import fs from "node:fs/promises";
  import { syncBuiltinESMExports } from "node:module";
  const [root, home, target, phase] = process.argv.slice(1);
  const rename = fs.rename;
  fs.rename = async (from, to) => {
    if (to === target && phase === "before") process.exit(71);
    await rename(from, to);
    if (to === target) process.exit(72);
  };
  syncBuiltinESMExports();
  const { openIsolatedMaintenance } = await import(${JSON.stringify(maintenance.href)});
  const session = await openIsolatedMaintenance(root, home);
  await session.retire((await session.preview())[1]);
`;

test("resume a partial batch on either side of both receipt renames", async context => {
  const { base, library } = await twoDevices(context);
  const home = join(base, "operator");
  await writeDevice(home, { deviceId: "c".repeat(32), displayName: "operator" });
  const history = await previewMaintenance(library.root);
  for (const index of [0, 1]) for (const phase of ["before", "after"]) {
    const session = await createIsolatedMaintenance(library.root, base, home);
    const { root } = session;
    const [first, second] = await session.preview();
    await session.retire(first);
    const paths = [join(streamDirectory(root, second.deviceId), "retirement.json"), join(root, `retired-${second.deviceId}.json`)];
    const child = spawnSync(process.execPath, ["--input-type=module", "-e", interrupt, root, home, paths[index], phase], { encoding: "utf8" });
    assert.equal(child.status, phase === "before" ? 71 : 72, child.stderr);
    const bytes = canonicalJson(second.receipt);
    for (const [i, path] of paths.entries()) {
      if (i < index || (i === index && phase === "after")) assert.equal(await readFile(path, "utf8"), bytes);
      else await assert.rejects(readFile(path), { code: "ENOENT" });
    }
    const dir = dirname(paths[index]);
    const temps = async () => (await readdir(dir)).filter(name => name.startsWith(".tmp-"));
    assert.equal((await temps()).length, phase === "before" ? 1 : 0);
    if (phase === "before") {
      const staged = join(dir, (await temps())[0]);
      assert.equal(await readFile(staged, "utf8"), bytes);
      const reject = async () => assert.rejects(openIsolatedMaintenance(root, home), /isolated maintenance evidence/);
      await writeFile(staged, bytes + " ");
      await reject();
      assert.equal(await readFile(staged, "utf8"), bytes + " ");
      await writeFile(staged, bytes);
      const extra = staged + "x";
      await writeFile(extra, bytes);
      await reject();
      await rm(extra);
      const alias = join(base, "alias");
      await link(staged, alias);
      await reject();
      await rm(alias);
      const other = await createIsolatedMaintenance(library.root, base, home);
      await writeFile(staged, canonicalJson((await other.preview())[1].receipt));
      await reject();
      await writeFile(staged, bytes);
    }
    const resumed = await openIsolatedMaintenance(root, home);
    const [done, retry] = await resumed.preview();
    assert.deepEqual(retry, second);
    await resumed.retire(done);
    assert.equal((await temps()).length, phase === "before" ? 1 : 0);
    await resumed.retire(retry);
    assert.deepEqual(await temps(), []);
    for (const path of paths) assert.equal(await readFile(path, "utf8"), bytes);
    const again = await openIsolatedMaintenance(root, home);
    await again.retire((await again.preview())[1]);
    assert.deepEqual(await previewMaintenance(root), history);
  }
  assert.deepEqual(await previewMaintenance(library.root), history);
});

if (process.platform === "win32") test("maintenance refuses an otherwise valid NTFS directory readable by other users", async t => {
  const base = await realpath(await mkdtemp(join(tmpdir(), "maintenance-acl-")));
  t.after(() => rm(base, { recursive: true, force: true }));
  const path = join(base, "empty");
  assert.equal(createPrivateWindowsDirectory(path), true);
  assert.equal(privateWindowsMaintenancePaths([path]), true);
  // Only this disposable empty directory receives an extra read rule.
  const encoded = Buffer.from(path).toString("base64");
  const changed = queryWindows(`
    $p = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${encoded}'))
    $acl = [IO.Directory]::GetAccessControl($p, [Security.AccessControl.AccessControlSections]::Access)
    $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('S-1-1-0'), 'Read', 'Allow'))
    [IO.Directory]::SetAccessControl($p, $acl)
    ConvertTo-Json -InputObject $true
  `);
  assert.equal(changed, true);
  assert.equal(privateWindowsMaintenancePaths([path]), false);
});
