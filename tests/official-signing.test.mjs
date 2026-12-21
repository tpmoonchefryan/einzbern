// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { generateKeyPairSync, sign, verify } from "node:crypto";
import { test } from "node:test";
import worker from "../scripts/signing/worker.mjs";
import { audience, origin, statementBytes } from "../skill/mana-orchestrate/scripts/release-statement.mjs";

import { BRAND, LEGACY_REPOSITORY_NAMES } from "../scripts/lib/names.mjs";

const repository = LEGACY_REPOSITORY_NAMES.owner + "/" + BRAND.engine.id;
const serve = worker.fetch;
const release = {
  schemaVersion: "tcrn.release-inputs.v1", version: "5.12.0",
  commit: "a".repeat(40), helperCommit: "b".repeat(40), lockSha256: "c".repeat(64),
  manifestSha256: "d".repeat(64), engineSha256: "e".repeat(64), skillSha256: "f".repeat(64),
};
const workflow = repository + "/.github/workflows/official-signing.yml@refs/heads/main";

test("the signing service ties a single release record to an authorized job", async t => {
  const issuer = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const signer = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const env = {
    KEY_ID: "fixture",
    SIGNING_PKCS8: signer.privateKey.export({ format: "der", type: "pkcs8" }).toString("base64"),
    PUBLIC_SPKI: signer.publicKey.export({ format: "der", type: "spki" }).toString("base64"),
  };
  t.mock.method(globalThis, "fetch", async url => {
    assert.equal(url, "https://token.actions.githubusercontent.com/.well-known/jwks");
    return Response.json({ keys: [{ ...issuer.publicKey.export({ format: "jwk" }), kid: "fixture" }] });
  });
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: "https://token.actions.githubusercontent.com", aud: await audience(release),
    repository, repository_id: "1297123276", repository_owner_id: "253097889",
    actor_id: "253097889", runner_environment: "github-hosted", event_name: "workflow_dispatch",
    environment: "official-signing", ref: "refs/heads/main", ref_type: "branch",
    workflow_ref: workflow, workflow_sha: release.commit, sha: release.commit,
    sub: "repo:" + repository + ":environment:official-signing", iat: now, nbf: now, exp: now + 300,
  };
  const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
  const send = (changes, statement = release, key = issuer.privateKey) => {
    const header = encode({ kid: "fixture", alg: "RS256" });
    const data = header + "." + encode({ ...claims, ...changes });
    const jwt = data + "." + sign("sha256", Buffer.from(data), key).toString("base64url");
    return serve(new Request(origin + "/v1/sign", { method: "POST", body: JSON.stringify(statement),
      headers: { "content-type": "application/json", authorization: "Bearer " + jwt } }), env);
  };
  const response = await send({});
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.deepEqual(result.statement, release);
  assert.ok(verify("sha256", statementBytes(release), { key: signer.publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(result.signature, "base64")));
  for (const wrong of [
    { event_name: "pull_request" }, { actor_id: "0" }, { repository_id: "0" }, { workflow_ref: "other" },
    { environment: "test" }, { exp: now - 1 }, { aud: "other" }, { sha: "0".repeat(40) },
    { ref: "refs/heads/other" }, { runner_environment: "self-hosted" },
  ]) assert.equal((await send(wrong)).status, 403);
  assert.equal((await send({}, { ...release, version: "6.0.0" })).status, 403);
  assert.equal((await send({}, { ...release, extra: true })).status, 403);
  assert.equal((await send({}, release, generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey)).status, 403);
  assert.equal((await serve(new Request(origin + "/v1/sign", { method: "POST" }), env)).status, 401);
  const info = await (await serve(new Request(origin + "/v1/public-key"), env)).json();
  assert.ok(verify("sha256", Buffer.from("tcrn.key-check.v1\n" + origin + "\n" + env.PUBLIC_SPKI),
    { key: signer.publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(info.proof, "base64")));
});

test("offline receipt pins the key and binds both archives, lock and materialization", async t => {
  const { mkdtemp, writeFile, rm, readFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { pathToFileURL } = await import("node:url");
  const { spawnSync } = await import("node:child_process");
  const { createHash } = await import("node:crypto");
  const { verifyOfficial, requiresOfficialSignature } = await import("../skill/mana-orchestrate/scripts/install.mjs");
  const fixture = await mkdtemp(join(tmpdir(), "signing-contract-"));
  t.after(() => rm(fixture, { recursive: true, force: true }));
  const pair = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const spki = pair.publicKey.export({ format: "der", type: "spki" }).toString("base64");
  const source = new URL("../skill/mana-orchestrate/scripts/install.mjs", import.meta.url);
  const text = await readFile(source, "utf8");
  // Only the temporary bootstrap receives a fixture pin. Production has no key override.
  const temporary = join(fixture, "install.mjs");
  await writeFile(temporary, text.replace(/  \["tcrn-[0-9a-f]+", "[^"]+"\],/u, '  ["fixture", "' + spki + '"],'));
  const local = await import(pathToFileURL(temporary).href);
  const content = { engine: "engine", skill: "helper", manifest: "dependencies" };
  const statement = { ...release };
  for (const [kind, bytes] of Object.entries(content)) {
    statement[kind + "Sha256"] = createHash("sha256").update(bytes).digest("hex");
  }
  const signature = sign("sha256", statementBytes(statement), { key: pair.privateKey, dsaEncoding: "ieee-p1363" }).toString("base64");
  const receipt = Buffer.from(JSON.stringify({ keyId: "fixture", statement, signature }));
  for (const kind of Object.keys(content)) {
    const digest = statement[kind + "Sha256"];
    assert.deepEqual(local.verifyOfficial(receipt, kind, digest, "5.12.0"), statement);
    assert.throws(() => local.verifyOfficial(receipt, kind, digest, "5.12.1"), /signed release/);
    assert.throws(() => local.verifyOfficial(receipt, kind, "0".repeat(64)), /signed release/);
    assert.throws(() => verifyOfficial(receipt, kind, digest), /signed release/);
  }
  const changed = Buffer.from(receipt.toString().replace(statement.lockSha256, "0".repeat(64)));
  assert.throws(() => local.verifyOfficial(changed, "skill", statement.skillSha256), /signed release/);
  assert.equal(requiresOfficialSignature("5.11.0"), false);
  for (const version of ["5.11.1", "5.12.0", "6.0.0"]) assert.equal(requiresOfficialSignature(version), true);

  const archive = join(fixture, "engine.tar.gz");
  await writeFile(archive, content.engine);
  await writeFile(archive + ".sha256", statement.engineSha256);
  const run = () => spawnSync(process.execPath, [temporary, "--archive", archive + ".sig.json", "--home", join(fixture, "home")], { encoding: "utf8" });
  assert.equal(JSON.parse(run().stderr).reasonCode, "OFFICIAL_SIGNATURE_INVALID");
  await writeFile(archive + ".sig.json", changed);
  assert.equal(JSON.parse(run().stderr).reasonCode, "OFFICIAL_SIGNATURE_INVALID");
  await writeFile(archive + ".sig.json", receipt);
  assert.equal(JSON.parse(run().stderr).reasonCode, "INSTALL_ARCHIVE_INVALID");
});
