// SPDX-License-Identifier: Apache-2.0

import { createHash } from "node:crypto";
import { cp, lstat, readdir, readFile, writeFile } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";

import { OFFICIAL_RECEIPT_BYTES, verifyOfficial } from "../../skill/mana-orchestrate/scripts/install.mjs";
import { readBoundRegularFile } from "./safe-io.mjs";
import { compareCanonicalText } from "./canonical-order.mjs";
import { validateFrozenDependencyGraph } from "./dependency-graph.mjs";

const manifestName = "dependency-materialization.json";
const schemaVersion = "tcrn.dependency-materialization.v1";

function fail(reasonCode, detail = "") {
  const error = new Error(detail || reasonCode);
  error.reasonCode = reasonCode;
  throw error;
}

function sha256(content) {
  return createHash("sha256").update(content).digest("hex");
}

function inside(root, candidate) {
  const relation = relative(root, candidate);
  return relation !== "" && !isAbsolute(relation) && relation !== ".." && !relation.startsWith(`..${sep}`);
}

async function regularDirectory(path, reasonCode) {
  const metadata = await lstat(path).catch((error) => fail(reasonCode, `${path}: ${error.code ?? error.message}`));
  if (metadata.isSymbolicLink() || !metadata.isDirectory()) fail(reasonCode, path);
  return metadata;
}

export async function inventoryMaterializedStore(storeRoot) {
  const realRoot = resolve(storeRoot);
  await regularDirectory(realRoot, "DEPENDENCY_MATERIALIZATION_STORE_INVALID");
  const records = [];
  async function visit(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries.sort((left, right) => compareCanonicalText(left.name, right.name))) {
      const path = resolve(directory, entry.name);
      const metadata = await lstat(path).catch((error) => fail("DEPENDENCY_MATERIALIZATION_STORE_INVALID", `${path}: ${error.code ?? error.message}`));
      if (metadata.isSymbolicLink()) fail("DEPENDENCY_MATERIALIZATION_STORE_INVALID", path);
      if (metadata.isDirectory()) {
        await visit(path);
      } else if (metadata.isFile()) {
        records.push({ path: relative(realRoot, path).split(sep).join("/"), size: metadata.size, sha256: sha256(await readFile(path)) });
      } else {
        fail("DEPENDENCY_MATERIALIZATION_STORE_INVALID", path);
      }
    }
  }
  await visit(realRoot);
  if (records.length === 0) fail("DEPENDENCY_MATERIALIZATION_STORE_EMPTY", realRoot);
  return records.sort((left, right) => compareCanonicalText(left.path, right.path));
}

async function exactInputs(repositoryRoot) {
  const root = resolve(repositoryRoot);
  const [packageJson, dependencyPolicy, lockContent] = await Promise.all([
    readFile(resolve(root, "package.json"), "utf8").then(JSON.parse),
    readFile(resolve(root, "scripts/policy/dependency-policy.json"), "utf8").then(JSON.parse),
    readFile(resolve(root, "pnpm-lock.yaml"), "utf8"),
  ]);
  const graph = validateFrozenDependencyGraph({ packageJson, dependencyPolicy, lockContent });
  return {
    lockSha256: sha256(lockContent),
    packages: graph.records.map(({ identity, integrity }) => ({ identity, integrity })),
  };
}

// pnpm 11 verifies package age even for an offline frozen install. Keep the
// actual producer decision, bound to its lock hash. Omit private path and stat
// data so pnpm can only reuse the record after checking the lock and policy.
export function portablePolicyReceipt(raw, sourceLock) {
  const reject = () => fail("DEPENDENCY_MATERIALIZATION_POLICY_INVALID");
  if (typeof raw !== "string" || raw.length > 8192) reject();
  let record;
  try { record = JSON.parse(raw); } catch { reject(); }
  const { lockfile, policy, verifiedAt } = record ?? {};
  const emptyList = value => Array.isArray(value) && value.length === 0;
  if (typeof lockfile?.hash !== "string" || !/^[A-Za-z0-9+/]{43}=$/u.test(lockfile.hash) ||
      lockfile.path !== sourceLock || typeof verifiedAt !== "string" ||
      !Number.isFinite(Date.parse(verifiedAt)) || new Date(verifiedAt).toISOString() !== verifiedAt ||
      !Number.isSafeInteger(policy?.minimumReleaseAge) || policy.minimumReleaseAge < 1440 ||
      !emptyList(policy.minimumReleaseAgeExclude) || policy.trustPolicy !== null ||
      !emptyList(policy.trustPolicyExclude) || policy.trustPolicyIgnoreAfter !== null ||
      Object.keys(policy).length !== 5) reject();
  return JSON.stringify({ lockfile: { hash: lockfile.hash, path: "pnpm-lock.yaml" }, verifiedAt, policy }) + "\n";
}

function canonicalManifest(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

// Keep the trusted fetch receipt separate from the transferred store. Consumers
// must receive its digest from the operator or protected build configuration.
export function materializationDigest(manifest) {
  return sha256(canonicalManifest(manifest));
}

export async function createDependencyMaterialization(repositoryRoot, materializationRoot) {
  const root = resolve(materializationRoot);
  const entries = await readdir(root).catch((error) => fail("DEPENDENCY_MATERIALIZATION_ROOT_INVALID", `${root}: ${error.code ?? error.message}`));
  if (entries.length !== 1 || entries[0] !== "store") fail("DEPENDENCY_MATERIALIZATION_ROOT_DIRTY", root);
  const inputs = await exactInputs(repositoryRoot);
  const manifest = {
    schemaVersion,
    lockSha256: inputs.lockSha256,
    packages: inputs.packages,
    store: await inventoryMaterializedStore(resolve(root, "store")),
  };
  await writeFile(resolve(root, manifestName), canonicalManifest(manifest), { mode: 0o600, flag: "wx" }).catch((error) => fail("DEPENDENCY_MATERIALIZATION_WRITE_FAILED", `${root}: ${error.code ?? error.message}`));
  return manifest;
}

export async function verifyDependencyMaterialization(repositoryRoot, materializationRoot, trustedDigest) {
  if (typeof trustedDigest !== "string" || !/^[a-f0-9]{64}$/u.test(trustedDigest)) {
    fail("DEPENDENCY_MATERIALIZATION_TRUST_REQUIRED", "Supply TCRN_DEPENDENCY_MANIFEST_SHA256 from an independent trusted fetch receipt");
  }
  const root = resolve(materializationRoot);
  await regularDirectory(root, "DEPENDENCY_MATERIALIZATION_ROOT_INVALID");
  const entries = (await readdir(root)).sort(compareCanonicalText);
  if (JSON.stringify(entries) !== JSON.stringify([manifestName, "store"])) fail("DEPENDENCY_MATERIALIZATION_EXTRA_ARTIFACT", root);
  const raw = await readFile(resolve(root, manifestName), "utf8").catch((error) => fail("DEPENDENCY_MATERIALIZATION_MANIFEST_INVALID", `${root}: ${error.code ?? error.message}`));
  if (sha256(raw) !== trustedDigest) fail("DEPENDENCY_MATERIALIZATION_TRUST_MISMATCH", root);
  let manifest;
  try { manifest = JSON.parse(raw); } catch { fail("DEPENDENCY_MATERIALIZATION_MANIFEST_INVALID", root); }
  if (raw !== canonicalManifest(manifest) || manifest?.schemaVersion !== schemaVersion || !Array.isArray(manifest.packages) || !Array.isArray(manifest.store)) {
    fail("DEPENDENCY_MATERIALIZATION_MANIFEST_INVALID", root);
  }
  const inputs = await exactInputs(repositoryRoot);
  if (manifest.lockSha256 !== inputs.lockSha256 || JSON.stringify(manifest.packages) !== JSON.stringify(inputs.packages)) {
    fail("DEPENDENCY_MATERIALIZATION_LOCK_MISMATCH", root);
  }
  const store = await inventoryMaterializedStore(resolve(root, "store"));
  if (JSON.stringify(manifest.store) !== JSON.stringify(store)) fail("DEPENDENCY_MATERIALIZATION_STORE_MISMATCH", root);
  return manifest;
}

export async function populateDependencyStore(repositoryRoot, materializationRoot, targetStore, trustedDigest) {
  const manifest = await verifyDependencyMaterialization(repositoryRoot, materializationRoot, trustedDigest);
  const target = resolve(targetStore);
  const existing = await lstat(target).catch((error) => error.code === "ENOENT" ? undefined : Promise.reject(error));
  if (existing) fail("DEPENDENCY_MATERIALIZATION_TARGET_EXISTS", target);
  await cp(resolve(materializationRoot, "store"), target, { recursive: true, force: false, errorOnExist: true }).catch((error) => fail("DEPENDENCY_MATERIALIZATION_POPULATE_FAILED", `${target}: ${error.code ?? error.message}`));
  const actual = await inventoryMaterializedStore(target);
  if (JSON.stringify(actual) !== JSON.stringify(manifest.store)) fail("DEPENDENCY_MATERIALIZATION_POPULATE_MISMATCH", target);
  return manifest;
}

// An explicit proof is mandatory once named. Neither a missing file nor a
// conflicting second pin can fall back to an unauthenticated store.
export async function signedDependencyDigest(checkout, receipt, commit, origin, pin) {
  if (!isAbsolute(receipt) || (await lstat(receipt)).size > OFFICIAL_RECEIPT_BYTES) fail("OFFICIAL_RECEIPT_INVALID");
  const { content } = await readBoundRegularFile(receipt);
  const version = JSON.parse((await readBoundRegularFile(resolve(checkout, "package.json"))).content.toString("utf8")).version;
  const digest = JSON.parse(content.toString("utf8"))?.statement?.manifestSha256;
  const statement = verifyOfficial(content, "manifest", digest, version);
  const lock = (await readBoundRegularFile(resolve(checkout, "pnpm-lock.yaml"))).content;
  if (statement.commit !== commit || origin !== "https://github.com/tpmoonchefryan/einzbern" + ".git" ||
      statement.lockSha256 !== sha256(lock) || (pin !== undefined && pin !== digest)) fail("OFFICIAL_RECEIPT_CONFLICT");
  return digest;
}
