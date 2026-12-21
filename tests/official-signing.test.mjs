// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { OFFICIAL_RECEIPT_BYTES, requiresOfficialSignature, verifyImmutableRelease, verifyOfficial } from "../skill/mana-orchestrate/scripts/install.mjs";
import { BRAND, LEGACY_REPOSITORY_NAMES } from "../scripts/lib/names.mjs";

const source = new URL("../skill/mana-orchestrate/scripts/install.mjs", import.meta.url);
const repo = "https://github.com/" + LEGACY_REPOSITORY_NAMES.owner + "/" + BRAND.engine.id;
const ref = "refs/heads/main";
const workflow = ".github/workflows/official-signing.yml";
const uri = repo + "/" + workflow + "@" + ref;
const issuer = "https://token.actions.githubusercontent.com";
const run = repo + "/actions/runs/123/attempts/1";
const release = {
  schemaVersion: "tcrn.github-release.v2", version: "5.12.0", repositoryId: "1297123276", helperRepositoryId: "1300511751",
  commit: "a".repeat(40), helperCommit: "b".repeat(40), tag: "v5.12.0",
  tagOid: "c".repeat(40), helperTagOid: "d".repeat(40), lockSha256: "e".repeat(64),
  manifestSha256: "1".repeat(64), engineSha256: "2".repeat(64), skillSha256: "3".repeat(64),
  installTreeDigest: "4".repeat(64), dependenciesSha256: "5".repeat(64),
};
const sha = bytes => createHash("sha256").update(bytes).digest("hex");

function claims() {
  const ids = [issuer, uri, release.commit, "github-hosted", repo, release.commit, ref, release.repositoryId,
    repo.slice(0, repo.lastIndexOf("/")), "253097889", uri, release.commit, "workflow_dispatch", run, "public"];
  const oids = ids.map((item, index) => ({
    oid: { id: [1, 3, 6, 1, 4, 1, 57264, 1, index + 8] },
    value: Buffer.concat([Buffer.from([12, item.length]), Buffer.from(item)]),
  }));
  return {
    identity: { subjectAlternativeName: uri, extensions: { issuer }, oids },
    statement: {
      _type: "https://in-toto.io/Statement/v1", predicateType: "https://slsa.dev/provenance/v1",
      subject: Object.entries({
        "release-inputs.json": sha(JSON.stringify(release)), "einzbern-5.12.0.tar.gz": release.engineSha256,
        "mana-orchestrate-5.12.0.json": release.skillSha256, "dependency-materialization.json": release.manifestSha256,
        "dependencies.tar.gz": release.dependenciesSha256,
      }).map(([name, sha256]) => ({ name, digest: { sha256 } })),
      predicate: {
        buildDefinition: {
          buildType: "https://actions.github.io/buildtypes/workflow/v1",
          externalParameters: { workflow: { repository: repo, path: workflow, ref } },
          internalParameters: { github: { repository_id: release.repositoryId, repository_owner_id: "253097889", event_name: "workflow_dispatch", runner_environment: "github-hosted" } },
          resolvedDependencies: [{ uri: "git+" + repo + "@" + ref, digest: { gitCommit: release.commit } }],
        },
        runDetails: { builder: { id: uri }, metadata: { invocationId: run } },
      },
    },
  };
}

test("935: authenticated claim policy requires exact issuer, workflow, release inputs and all five artifacts", async t => {
  // Exercise the policy in isolation without providing a configurable trust hook in the installer.
  const dir = await mkdtemp(join(tmpdir(), "claim-policy-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const copy = join(dir, "policy.mjs");
  await writeFile(copy, await readFile(source, "utf8") + "\nexport { checkProvenance, readStatement };\n");
  const { checkProvenance, readStatement } = await import(pathToFileURL(copy).href);
  checkProvenance(claims(), readStatement(release));
  for (const key of Object.keys(release)) {
    assert.throws(() => checkProvenance(claims(), readStatement({ ...release, [key]: "0".repeat(release[key].length) })), key);
  }
  for (const change of [
    p => { p.identity.subjectAlternativeName += "-other"; },
    p => { p.identity.extensions.issuer = "other"; },
    p => { p.identity.oids.pop(); },
    p => { p.identity.oids.push(p.identity.oids[0]); },
    p => { p.statement.subject.pop(); },
    p => { p.statement.subject[0] = p.statement.subject[1]; },
    p => { p.statement.subject[1].digest.sha256 = release.skillSha256; },
    p => { p.statement.predicateType = "https://in-toto.io/attestation/release/v0.2"; },
    p => { p.statement.predicate.buildDefinition.internalParameters.github.event_name = "pull_request"; },
    p => { p.statement.predicate.buildDefinition.externalParameters.workflow.ref = "refs/heads/other"; },
    p => { p.statement.predicate.buildDefinition.externalParameters.workflow.repository = repo + "-fork"; },
    p => { p.statement.predicate.buildDefinition.resolvedDependencies[0].digest.gitCommit = release.helperCommit; },
    p => { p.statement.predicate.buildDefinition.internalParameters.github.runner_environment = "self-hosted"; },
    p => { p.statement.predicate.buildDefinition.buildType = "other"; },
    p => { p.statement.predicate.runDetails.builder.id = "other"; },
  ]) {
    const proof = claims();
    change(proof);
    assert.throws(() => checkProvenance(proof, release));
  }
});

test("935: synthetic claims never replace cryptographic proof or authorize new official releases", () => {
  assert.equal(requiresOfficialSignature("5.11.0"), false);
  for (const version of ["5.11.1", "5.12.0", "6.0.0"]) assert.equal(requiresOfficialSignature(version), true);
  for (const kind of ["engine", "manifest", "skill", "dependencies"]) {
    for (const bundle of [null, {}, claims(), { dsseEnvelope: {} }]) {
      assert.throws(() => verifyOfficial(Buffer.from(JSON.stringify({ statement: release, bundle })), kind, release[kind + "Sha256"], release.version),
        { reasonCode: "OFFICIAL_SIGNATURE_INVALID" });
    }
  }
  assert.throws(() => verifyImmutableRelease({}, "einzbern", release, { file: release.engineSha256 }),
    { reasonCode: "OFFICIAL_SIGNATURE_INVALID" });
});

test("935: the standalone verifier admits a full bundle to verification and refuses oversized receipts", async t => {
  const dir = await mkdtemp(join(tmpdir(), "receipt-limit-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const tool = fileURLToPath(new URL("./verify-official.mjs", source));
  const artifact = join(dir, "artifact"), receipt = join(dir, "proof.json");
  await writeFile(artifact, "local");
  const record = JSON.stringify({ statement: { ...release, engineSha256: sha("local"), dependenciesSha256: sha("local") }, bundle: {} });
  for (const [size, reason] of [[12_000, "OFFICIAL_SIGNATURE_INVALID"],
    [OFFICIAL_RECEIPT_BYTES, "OFFICIAL_SIGNATURE_INVALID"], [OFFICIAL_RECEIPT_BYTES + 1, "OFFICIAL_FILE_INVALID"]]) {
    await writeFile(receipt, record.padEnd(size));
    const kind = size === 12_000 ? "dependencies" : "engine";
    const run = spawnSync(process.execPath, [tool, kind, artifact, receipt], { encoding: "utf8" });
    assert.equal(run.status, 1, run.stderr);
    assert.equal(run.stdout, "");
    assert.deepEqual(JSON.parse(run.stderr), { ok: false, error: reason });
  }
});
