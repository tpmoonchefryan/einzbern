// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const names = ["einzbern", "mana-orchestrate"];
export const owner = "tpmoonchefryan/einzbern".split("/")[0];
const ids = ["1297123276", "1300511751"];
export const sha = bytes => createHash("sha256").update(bytes).digest("hex");
export const digest = path => sha(readFileSync(path));
export const archiveNames = version => [`einzbern-${version}.tar.gz`, `mana-orchestrate-${version}.json`];
export const subjectNames = version => ["release-inputs.json", ...archiveNames(version), "dependency-materialization.json", "dependencies.tar.gz"];

export function releaseProofPath(oid) {
  assert.match(oid, /^[a-f0-9]{40}$/u);
  return "attestations/sha1:" + oid + "?per_page=100&predicate_type=release";
}

export function releaseAssets(statement, checksum, receipt) {
  const [engine, skill] = archiveNames(statement.version);
  const shared = {
    [skill]: statement.skillSha256,
    "release-inputs.json": sha(JSON.stringify(statement)),
    [engine + ".sig.json"]: sha(receipt),
  };
  return [{
    ...shared, [engine]: statement.engineSha256, [engine + ".sha256"]: sha(checksum),
    "dependency-materialization.json": statement.manifestSha256, "dependencies.tar.gz": statement.dependenciesSha256,
  }, shared];
}

export function checkTag(repo, metadata, ref, tag, version, commit) {
  assert.equal(metadata.full_name, owner + "/" + repo);
  assert.equal(metadata.visibility, "public");
  assert.equal(String(metadata.id), ids[names.indexOf(repo)]);
  assert.equal(String(metadata.owner.id), "253097889");
  assert.equal(ref.ref, "refs/tags/v" + version);
  assert.equal(ref.object.type, "tag");
  assert.match(ref.object.sha, /^[a-f0-9]{40}$/u);
  assert.equal(tag.sha, ref.object.sha);
  assert.equal(tag.tag, "v" + version);
  assert.equal(tag.object.type, "commit");
  assert.match(commit, /^[a-f0-9]{40}$/u);
  assert.equal(tag.object.sha, commit);
  return tag.sha;
}

export function assemble({ version, commit, helperCommit, tagOid, helperTagOid, lock, producer, engine, helper, dir }) {
  const [e, m] = archiveNames(version);
  const lockSha256 = digest(lock);
  const manifestSha256 = digest(join(dir, "dependency-materialization.json"));
  const engineSha256 = digest(join(dir, e));
  const skillSha256 = digest(join(dir, m));
  assert.equal(producer.reasonCode, "DEPENDENCY_MATERIALIZATION_CREATED");
  assert.equal(producer.lockSha256, lockSha256);
  assert.equal(producer.manifestSha256, manifestSha256);
  assert.equal(engine.reasonCode, "RELEASE_PACKED");
  assert.equal(engine.version, version);
  assert.equal(engine.sha256, engineSha256);
  assert.match(engine.installTreeDigest, /^[a-f0-9]{64}$/u);
  assert.equal(helper.reasonCode, "HELPER_GENERATED_VERIFIED");
  assert.equal(helper.source.commit, commit);
  assert.equal(helper.source.renderVersion, version);
  assert.equal(helper.archiveSha256, skillSha256);
  assert.equal(readFileSync(join(dir, e + ".sha256"), "utf8"), engineSha256 + "  " + e + "\n");
  return { schemaVersion: "tcrn.github-release.v2", version, repositoryId: ids[0], helperRepositoryId: ids[1],
    commit, helperCommit, tag: "v" + version, tagOid, helperTagOid, lockSha256, manifestSha256, engineSha256,
    skillSha256, installTreeDigest: engine.installTreeDigest, dependenciesSha256: digest(join(dir, "dependencies.tar.gz")) };
}

export function checkAssets(release, expected, draft) {
  assert.equal(release.draft, draft);
  if (!draft) assert.equal(release.immutable, true);
  assert.equal(release.assets.length, Object.keys(expected).length);
  const actual = {};
  for (const item of release.assets) {
    assert.equal(item.state, "uploaded");
    assert.ok(Object.hasOwn(expected, item.name));
    assert.equal(item.digest, "sha256:" + expected[item.name]);
    actual[item.name] = expected[item.name];
  }
  assert.deepEqual(actual, expected);
}

export function checkApproval({ run, reviews, environment, branch, invocation, commit, runId }) {
  const repository = owner + "/" + names[0];
  const maintainer = "253097889";
  assert.match(runId, /^[1-9]\d*$/u);
  assert.equal(String(run.id), runId);
  assert.equal(String(run.repository.id), ids[0]);
  assert.equal(run.repository.full_name, repository);
  assert.equal(run.head_repository.full_name, repository);
  assert.equal(run.path, ".github/workflows/official-signing.yml");
  assert.equal(run.event, "workflow_dispatch");
  assert.equal(run.head_branch, "main");
  assert.equal(run.head_sha, commit);
  assert.equal(branch.protected, true);
  assert.equal(branch.commit.sha, commit);
  assert.equal(String(run.actor.id), maintainer);
  assert.equal(String(run.triggering_actor.id), maintainer);
  assert.equal(run.status, "completed");
  assert.equal(run.conclusion, "success");
  // Reviews are recorded by run, so an approval cannot safely identify a retry.
  assert.equal(run.run_attempt, 1);
  assert.equal(invocation, "https://github.com/" + repository + "/actions/runs/" + runId + "/attempts/1");
  assert.equal(environment.name, "official-publication");
  assert.ok(Number.isSafeInteger(environment.id));
  assert.equal(environment.can_admins_bypass, false);
  const rule = environment.protection_rules.find(entry => entry.type === "required_reviewers");
  assert.ok(rule.reviewers.some(entry => entry.type === "User" && String(entry.reviewer.id) === maintainer));
  const approvals = reviews.filter(entry => entry.environments.some(e => e.id === environment.id && e.name === environment.name));
  assert.equal(approvals.length, 1);
  assert.equal(approvals[0].state, "approved");
  assert.equal(String(approvals[0].user.id), maintainer);
}
