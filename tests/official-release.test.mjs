// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assemble, checkAssets, checkTag, releaseAssets, releaseProofPath, sha, subjectNames } from "../scripts/signing/statement.mjs";

test("935: annotated tags bind the public repository and peeled commit independently", () => {
  const sha = "a".repeat(40);
  const commit = "b".repeat(40);
  const tag = { sha, tag: "v6.0.0", object: { type: "commit", sha: commit } };
  const metadata = { visibility: "public", full_name: "tpmoonchefryan/einzbern", id: 1297123276, owner: { id: 253097889 } };
  const ref = { ref: "refs/tags/v6.0.0", object: { type: "tag", sha } };
  const verify = (repo, record, target) => checkTag(repo, record, ref, target, "6.0.0", commit);
  assert.equal(verify("einzbern", metadata, tag), sha);
  assert.throws(() => verify("mana-orchestrate", metadata, tag));
  assert.throws(() => verify("einzbern", { ...metadata, id: 1300511751 }, tag));
  assert.throws(() => verify("einzbern", metadata, { ...tag, sha: commit }));
  assert.throws(() => verify("einzbern", metadata, { ...tag, object: { type: "commit", sha } }));
});

test("935: assemble the exact draft and refuse changed archives, pointer, lock or asset inventory", t => {
  const dir = mkdtempSync(join(tmpdir(), "release-pair-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const version = "6.0.0";
  const commit = "1".repeat(40);
  const [record, e, m, manifest, dependencies] = subjectNames(version);
  for (const name of [e, m, manifest, dependencies, "lock"]) writeFileSync(join(dir, name), name);
  writeFileSync(join(dir, e + ".sha256"), sha(e) + "  " + e + "\n");
  const args = {
    version, dir, commit, helperCommit: "2".repeat(40), tagOid: "3".repeat(40), helperTagOid: "4".repeat(40),
    lock: join(dir, "lock"), producer: { reasonCode: "DEPENDENCY_MATERIALIZATION_CREATED", manifestSha256: sha(manifest), lockSha256: sha("lock") },
    engine: { reasonCode: "RELEASE_PACKED", version, sha256: sha(e), installTreeDigest: sha("tree") },
    helper: { reasonCode: "HELPER_GENERATED_VERIFIED", source: { commit, renderVersion: version }, archiveSha256: sha(m) },
  };
  const statement = assemble(args);
  assert.equal(statement.dependenciesSha256, sha(dependencies));
  assert.equal(statement.skillSha256, sha(m));
  const checksum = sha(e) + "  " + e + "\n";
  const [engine, helper] = releaseAssets(statement, checksum, "receipt");
  assert.deepEqual(Object.keys(helper).sort(), [m, record, e + ".sig.json"].sort());
  assert.deepEqual(engine, {
    ...helper, [e]: sha(e), [e + ".sha256"]: sha(checksum), [manifest]: sha(manifest),
    [dependencies]: sha(dependencies),
  });
  assert.equal(helper[m], sha(m));
  assert.equal(helper[record], sha(JSON.stringify(statement)));
  assert.equal(helper[e + ".sig.json"], sha("receipt"));
  assert.equal(releaseProofPath(statement.tagOid), "attestations/sha1:" + args.tagOid + "?per_page=100&predicate_type=release");
  assert.throws(() => releaseProofPath(engine[e]));
  assert.equal(statement.installTreeDigest, sha("tree"));
  assert.throws(() => assemble({ ...args, commit: args.helperCommit }));
  for (const name of [e, m, manifest, "lock"]) {
    writeFileSync(join(dir, name), "changed");
    assert.throws(() => assemble(args));
    writeFileSync(join(dir, name), name);
  }
  writeFileSync(join(dir, record), JSON.stringify(statement));
  const expected = Object.fromEntries(subjectNames(version).map(name => [name, sha(readFileSync(join(dir, name)))]));
  const assets = Object.entries(expected).map(([name, hash]) => ({ name, digest: "sha256:" + hash, state: "uploaded" }));
  checkAssets({ assets, draft: true }, expected, true);
  checkAssets({ assets, draft: false, immutable: true }, expected, false);
  assert.throws(() => checkAssets({ assets, draft: false, immutable: false }, expected, false));
  assert.throws(() => checkAssets({ assets: assets.slice(1), draft: true }, expected, true));
  assert.throws(() => checkAssets({ assets: [...assets.slice(1), assets[1]], draft: true }, expected, true));
});
