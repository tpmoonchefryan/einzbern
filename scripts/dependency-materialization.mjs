#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0

import { spawnCommandSync as spawnSync } from "../skill/mana-orchestrate/scripts/process-launch.mjs";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { isAbsolute, resolve } from "node:path";

import { createDependencyMaterialization, materializationDigest, populateDependencyStore, portablePolicyReceipt, signedDependencyDigest, verifyDependencyMaterialization } from "./lib/dependency-materialization.mjs";
import { repositoryRoot } from "./lib/files.mjs";

function fail(reasonCode, detail = "") { const error = new Error(detail || reasonCode); error.reasonCode = reasonCode; throw error; }
function argument(name) { const index = process.argv.indexOf(name); return index < 0 ? undefined : process.argv[index + 1]; }

const mode = argument("--mode");
const materialization = argument("--materialization");
if (!["fetch", "verify", "populate"].includes(mode) || !materialization || !isAbsolute(resolve(materialization))) fail("DEPENDENCY_MATERIALIZATION_ARGUMENTS");

let trustedDigest = process.env.TCRN_DEPENDENCY_MANIFEST_SHA256;
const receipt = process.env.TCRN_DEPENDENCY_SIGNED_RECEIPT;
if (mode !== "fetch" && receipt !== undefined) {
  const git = args => {
    const child = spawnSync("git", args, { cwd: repositoryRoot, encoding: "utf8" });
    if (child.status !== 0) fail("OFFICIAL_SOURCE_UNAVAILABLE");
    return child.stdout.trim();
  };
  if (git(["status", "--porcelain=v1"])) fail("OFFICIAL_SOURCE_DIRTY");
  trustedDigest = await signedDependencyDigest(repositoryRoot, receipt, git(["rev-parse", "HEAD"]),
    git(["remote", "get-url", "origin"]), trustedDigest);
}
let result;
if (mode === "fetch") {
  if (!process.argv.includes("--allow-network-fetch")) fail("DEPENDENCY_MATERIALIZATION_NETWORK_AUTH_REQUIRED");
  const root = resolve(materialization);
  await mkdir(root, { mode: 0o700, recursive: true });
  if ((await readdir(root)).length !== 0) fail("DEPENDENCY_MATERIALIZATION_ROOT_DIRTY", root);
  const store = resolve(root, "store");
  const modules = resolve(root, ".fetch-modules");
  const cache = resolve(root, ".fetch-cache");
  const fetch = spawnSync("pnpm", ["fetch", "--frozen-lockfile", "--ignore-scripts", "--store-dir", store, "--modules-dir", modules, "--config.offline=false", `--config.cache-dir=${cache}`], { cwd: repositoryRoot, encoding: "utf8", env: { ...process.env, COREPACK_ENABLE_DOWNLOAD_PROMPT: "0", npm_config_audit: "false", npm_config_fund: "false" } });
  await rm(modules, { recursive: true, force: true });
  if (fetch.status !== 0) fail("DEPENDENCY_MATERIALIZATION_FETCH_FAILED", `${fetch.stdout}${fetch.stderr}`);
  // pnpm's project index is a source-checkout symlink, not a retained package
  // artifact. It is deliberately excluded so the materialization is portable.
  await rm(resolve(store, "v11/projects"), { recursive: true, force: true });
  const receiptName = "lockfile-verified.jsonl";
  const policy = portablePolicyReceipt(await readFile(resolve(cache, receiptName), "utf8"), resolve(repositoryRoot, "pnpm-lock.yaml"));
  await rm(cache, { recursive: true, force: true });
  const verification = resolve(store, "verification");
  await mkdir(verification, { mode: 0o700 });
  await writeFile(resolve(verification, receiptName), policy, { flag: "wx", mode: 0o600 });
  result = await createDependencyMaterialization(repositoryRoot, root);
} else if (mode === "verify") {
  result = await verifyDependencyMaterialization(repositoryRoot, materialization, trustedDigest);
} else {
  const store = argument("--target-store");
  if (!store || !isAbsolute(resolve(store))) fail("DEPENDENCY_MATERIALIZATION_ARGUMENTS");
  result = await populateDependencyStore(repositoryRoot, materialization, store, trustedDigest);
}
process.stdout.write(`${JSON.stringify({ ok: true, reasonCode: mode === "fetch" ? "DEPENDENCY_MATERIALIZATION_CREATED" : "DEPENDENCY_MATERIALIZATION_VERIFIED", manifestSha256: materializationDigest(result), lockSha256: result.lockSha256, packages: result.packages.length, storeFiles: result.store.length })}\n`);
