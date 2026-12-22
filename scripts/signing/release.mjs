// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { requiresOfficialSignature, verifyImmutableRelease, verifyOfficial } from "../../skill/mana-orchestrate/scripts/install.mjs";
import { archiveNames, assemble, checkApproval, checkAssets, checkTag, digest, names, owner, releaseAssets, releaseProofPath, subjectNames } from "./statement.mjs";

const [mode, directory, proof] = process.argv.slice(2);
const dir = resolve(directory);
const json = path => JSON.parse(readFileSync(path, "utf8"));
const { version } = json("package.json");
assert.match(version, /^\d+\.\d+\.\d+$/u);
assert.ok(requiresOfficialSignature(version));
const [e, m] = archiveNames(version);
const record = join(dir, "release-inputs.json");
const receipt = join(dir, e + ".sig.json");
const sums = () => subjectNames(version).map(name => digest(join(dir, name)) + "  " + name + "\n").join("");
const head = path => execFileSync("git", ["-C", path, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const commit = head(".");
const local = mode === "stage" || mode === "publish";
if (local) {
  assert.notEqual(process.env.GITHUB_ACTIONS, "true");
  assert.match(proof, /^[1-9]\d*$/u);
  assert.equal(execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim(), "");
} else {
  assert.equal(process.env.GITHUB_SHA, commit);
  assert.equal(process.env.GITHUB_REPOSITORY, owner + "/" + names[0]);
  assert.equal(process.env.GITHUB_REF, "refs/heads/main");
  assert.equal(process.env.GITHUB_REF_PROTECTED, "true");
  assert.equal(process.env.GITHUB_EVENT_NAME, "workflow_dispatch");
  assert.equal(process.env.GITHUB_ACTOR_ID, "253097889");
}
const gh = args => execFileSync("gh", args, {
  encoding: "utf8", maxBuffer: 32 * 1024 * 1024,
  env: { ...process.env, GH_HOST: "github.com", GH_PROMPT_DISABLED: "1" },
});
const full = repo => owner + "/" + repo;
const api = (repo, suffix, extra = []) =>
  JSON.parse(gh(["api", "repos/" + full(repo) + "/" + suffix, ...extra]));
function tag(repo, sha) {
  const ref = api(repo, "git/ref/tags/v" + version);
  assert.match(ref.object.sha, /^[a-f0-9]{40}$/u);
  return checkTag(repo, JSON.parse(gh(["api", "repos/" + full(repo)])),
    ref, api(repo, "git/tags/" + ref.object.sha), version, sha);
}

if (mode === "assemble") {
  const helperCommit = head("../helper");
  const statement = assemble({ version, commit, helperCommit, tagOid: tag(names[0], commit),
    helperTagOid: tag(names[1], helperCommit), lock: "pnpm-lock.yaml", dir,
    producer: json("../producer.json"), engine: json("../pack.json"), helper: json("../helper.json") });
  writeFileSync(record, JSON.stringify(statement), { flag: "wx" });
  writeFileSync(join(dir, "subjects.sha256"), sums(), { flag: "wx" });
} else {
  assert.ok(["seal", "review", "stage", "publish"].includes(mode));
  const statement = json(record);
  assert.equal(statement.commit, commit);
  assert.equal(statement.version, version);
  assert.equal(statement.lockSha256, digest("pnpm-lock.yaml"));
  assert.equal(readFileSync(record, "utf8"), JSON.stringify(statement));
  assert.equal(readFileSync(join(dir, "subjects.sha256"), "utf8"), sums());
  if (mode === "seal") writeFileSync(receipt, JSON.stringify({ statement, bundle: json(proof) }), { flag: "wx" });
  const signed = readFileSync(receipt);
  assert.deepEqual(verifyOfficial(signed, "engine", digest(join(dir, e)), version), statement);
  assert.equal(statement.skillSha256, digest(join(dir, m)));
  assert.equal(statement.dependenciesSha256, digest(join(dir, "dependencies.tar.gz")));
  assert.equal(statement.manifestSha256, digest(join(dir, "dependency-materialization.json")));
  assert.equal(readFileSync(join(dir, e + ".sha256"), "utf8"), statement.engineSha256 + "  " + e + "\n");
  const payload = JSON.parse(Buffer.from(json(receipt).bundle.dsseEnvelope.payload, "base64").toString("utf8"));
  const invocation = payload.predicate.runDetails.metadata.invocationId;
  if (local) {
    assert.equal(String(JSON.parse(gh(["api", "user"])).id), "253097889");
    const path = "actions/runs/" + proof;
    checkApproval({
      run: api(names[0], path), reviews: api(names[0], path + "/approvals"),
      environment: api(names[0], "environments/official-publication"),
      branch: api(names[0], "branches/main"), invocation, commit, runId: proof,
    });
    const helper = api(names[1], "branches/main");
    assert.equal(helper.protected, true);
    assert.equal(helper.commit.sha, statement.helperCommit);
    await deliver(statement);
  } else {
    assert.equal(invocation, "https://github.com/" + full(names[0]) + "/actions/runs/" + process.env.GITHUB_RUN_ID + "/attempts/1");
    assert.equal(process.env.GITHUB_RUN_ATTEMPT, "1");
    if (mode === "review") {
      console.log("## " + statement.tag + " signed for local delivery\n");
      console.log("Engine " + commit + " and helper " + statement.helperCommit + "\n");
      console.log("~~~\n" + sums() + "~~~");
    }
  }
}

async function deliver(statement) {
  const drafts = [];
  const inventories = releaseAssets(statement, readFileSync(join(dir, e + ".sha256")), readFileSync(receipt));
  for (const repo of names) {
    const engine = repo === names[0];
    const assets = inventories[names.indexOf(repo)];
    const files = Object.keys(assets);
    for (const file of files) assert.equal(digest(join(dir, file)), assets[file]);
    const initial = engine ? { [e]: assets[e], [e + ".sha256"]: assets[e + ".sha256"] } : {};
    const matches = api(repo, "releases?per_page=100", ["--paginate", "--slurp"]).flat().filter(item => item.tag_name === statement.tag);
    assert.equal(matches.length, 1);
    const id = matches[0].id;
    assert.ok(Number.isSafeInteger(id));
    function inspect(expected, draft = true) {
      assert.equal(api(repo, "immutable-releases").enabled, true);
      assert.equal(tag(repo, engine ? statement.commit : statement.helperCommit), engine ? statement.tagOid : statement.helperTagOid);
      const release = api(repo, "releases/" + id);
      assert.equal(release.tag_name, statement.tag);
      checkAssets(release, expected, draft);
    }
    inspect(mode === "stage" ? initial : assets);
    if (mode === "stage") {
      gh(["release", "upload", statement.tag, "--repo", full(repo),
        ...files.filter(name => !Object.hasOwn(initial, name)).map(name => join(dir, name))]);
      inspect(assets);
    }
    drafts.push({ repo, id, assets, inspect, oid: engine ? statement.tagOid : statement.helperTagOid });
  }
  if (mode === "stage") return;
  // Both drafts must pass before either one is locked. Never append after publication.
  for (const { repo, id, assets, inspect, oid } of drafts.reverse()) {
    inspect(assets);
    api(repo, "releases/" + id, ["--method", "PATCH", "-F", "draft=false"]);
    inspect(assets, false);
    let verified = false;
    for (let retry = 0; retry < 12 && !verified; retry++) {
      if (retry) await wait(5000);
      let results;
      try {
        results = api(repo, releaseProofPath(oid));
      } catch (error) {
        // The release can be visible before its attestation is indexed.
        if (retry < 11 && /\bHTTP (?:404|502|503|504)\b/u.test(String(error.stderr))) continue;
        throw error;
      }
      for (const { bundle, initiator } of results.attestations) {
        if (initiator !== "github") continue;
        try { verifyImmutableRelease(bundle, repo, statement, assets); } catch { continue; }
        verified = true;
        break;
      }
    }
    assert.ok(verified, "No matching immutable release proof for " + repo);
    gh(["release", "verify", statement.tag, "--repo", full(repo)]);
  }
}
