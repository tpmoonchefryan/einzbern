// SPDX-License-Identifier: Apache-2.0
import "./helpers/device-home.mjs";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { appendToOwnStream, createLibrary, libraryUpgradeReadiness } from "../dist/build/packages/core/src/index.js";

import { createHash } from "node:crypto";
import { canonicalJson, deriveStableId } from "../dist/build/packages/protocol/src/index.js";
import { readStreamManifest, retireStreamDevice } from "../dist/build/packages/core/src/akasha.js";

const LAPTOP = { deviceId: "b".repeat(32), displayName: "desk" };
const DESK = { deviceId: "a".repeat(32), displayName: "desk" };

let second = 0;
const at = () => {
  second += 1;
  return new Date(Date.UTC(2026, 8, 26, 16, 0, second)).toISOString().replace(".000Z", "Z");
};

async function writeDevice(home, device) {
  await mkdir(home, { recursive: true });
  await writeFile(join(home, "device.json"), canonicalJson({ schemaVersion: "einzbern.device.v1", ...device, createdAt: "2026-09-26T00:00:00Z" }));
}

const projectCreated = (key, occurredAt) => ({
  operation: "project.created",
  record: { schemaVersion: "tcrn.project.v1", id: deriveStableId("project", key), externalKey: key, name: key, revision: 1, updatedAt: occurredAt, tombstone: false },
});

/** A library the desk (this process) and the laptop have both written to. */
async function twoDevices(context) {
  const base = await realpath(await mkdtemp(join(tmpdir(), "einzbern-upgrade-")));
  const previous = process.env.EINZBERN_HOME;
  const homes = { desk: join(base, "home-desk"), laptop: join(base, "home-laptop") };
  await writeDevice(homes.desk, DESK);
  await writeDevice(homes.laptop, LAPTOP);
  process.env.EINZBERN_HOME = homes.desk;
  context.after(async () => {
    process.env.EINZBERN_HOME = previous;
    await rm(base, { recursive: true, force: true });
  });
  const library = await createLibrary(join(base, ".ether"), { createdAt: "2026-09-26T00:00:00Z", projectName: "Upgrade" });
  for (const [device, home, key] of [[DESK, homes.desk, "DESK"], [LAPTOP, homes.laptop, "LAPTOP"]]) {
    const occurredAt = at();
    await appendToOwnStream(library, device, [{ occurredAt, payload: projectCreated(key, occurredAt) }], { home });
  }
  return { base, library };
}

test("retirement binds a verified revocation to one stream and fences stale handles", async context => {
  const { library } = await twoDevices(context);
  const { deviceId } = LAPTOP;
  const manifest = await readStreamManifest(library.root, deviceId);
  const manifestDigest = createHash("sha256").update(canonicalJson(manifest)).digest("hex");
  const receipt = { libraryId: library.manifest.libraryId, deviceId, manifestDigest, actor: "operator",
    retiredAt: at(), evidenceRef: "test-access-log/1", writeAccessRevoked: true };
  const revoked = new Map();
  const verify = async proof => revoked.get(proof.evidenceRef) === canonicalJson(proof);
  await assert.rejects(retireStreamDevice(library, receipt, verify), /retirement/);
  revoked.set(receipt.evidenceRef, canonicalJson(receipt));
  await assert.rejects(retireStreamDevice(library, { ...receipt, manifestDigest: "0".repeat(64) }, verify), /retirement/);
  await retireStreamDevice(library, receipt, verify);
  const check = () => libraryUpgradeReadiness(library);
  assert.deepEqual((await check()).devices.map(d => d.deviceId), [DESK.deviceId]);
  const occurredAt = at();
  const append = () => appendToOwnStream(library, LAPTOP, [{ occurredAt, payload: projectCreated("LATE", occurredAt) }]);
  await assert.rejects(append(), /retired device/);
  const audit = join(library.root, `retired-${deviceId}.json`);
  await writeFile(audit, "{}");
  await assert.rejects(check(), /retirement/);
  await rm(audit);
  await assert.rejects(append(), /retired device/);
  await assert.rejects(check(), /retirement/);
  await retireStreamDevice(library, receipt, verify);
  assert.equal((await check()).ready, true);
  assert.deepEqual(await readStreamManifest(library.root, deviceId), manifest);
});
