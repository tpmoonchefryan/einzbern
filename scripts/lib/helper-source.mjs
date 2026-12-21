// SPDX-License-Identifier: Apache-2.0

import { createHash } from "node:crypto";

export const HELPER_SOURCE_PATH = ".github/engine-source.json";

export function helperSourceBytes(commit, renderVersion) {
  const source = { schemaVersion: "einzbern.helper-source.v1", repository: "tpmoonchefryan/einzbern", commit, renderVersion };
  return Buffer.from(`${JSON.stringify(source, null, 2)}\n`);
}

function fingerprint(commit, version) {
  const bytes = helperSourceBytes(commit, version);
  return { bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
}

// Generate runs before the engine commit exists. Its receipt must name exactly
// the canonical source file for that parent. Rebind only that file to the
// verified single child commit, preserving its path, status and all other bytes.
export function helperChangesAtCommit(receipt, commit) {
  const { helper, engine, version } = receipt;
  const entries = helper.changes.filter(change => change.path === HELPER_SOURCE_PATH);
  const original = fingerprint(engine.head, version);
  if (entries.length !== 1 || entries[0].bytes !== original.bytes || entries[0].sha256 !== original.sha256 ||
      !helper.generatedFiles?.includes(HELPER_SOURCE_PATH) || helper.removeFiles.includes(HELPER_SOURCE_PATH)) {
    throw Object.assign(new Error("The generated helper source does not match the engine parent"), {
      reasonCode: "RELEASE_HELPER_SOURCE_MISMATCH", details: { path: HELPER_SOURCE_PATH },
    });
  }
  const bound = { ...entries[0], ...fingerprint(commit, version) };
  return helper.changes.map(change => change === entries[0] ? bound : change);
}
