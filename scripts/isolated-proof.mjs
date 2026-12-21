#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0

import { createHash } from "node:crypto";
import { lstat, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnCommandSync as spawnSync } from "../skill/mana-orchestrate/scripts/process-launch.mjs";

import { repositoryRoot } from "./lib/files.mjs";
import { ENGINE_REPOSITORY_NAMES } from "./lib/names.mjs";
import { compareCanonicalText } from "./lib/canonical-order.mjs";
import { P1_TASKS } from "./p1-sequence.mjs";
import {
  readBoundRegularFile,
  safeWriteOutput,
  withExclusiveOutputSession,
} from "./lib/safe-io.mjs";
import { populateDependencyStore } from "./lib/dependency-materialization.mjs";
import { verifyOfficial } from "../skill/mana-orchestrate/scripts/install.mjs";
import "./no-network.mjs";

function run(executable, arguments_, cwd, { acceptedStatuses = [0], env = process.env } = {}) {
  if (![process.execPath, "git", "pnpm"].includes(executable)) {
    throw new Error(`ISOLATED_EXECUTABLE_NOT_ALLOWED:${executable}`);
  }
  if (executable === "git" && arguments_[0] === "clone" && !arguments_.includes("--local")) {
    throw new Error("ISOLATED_GIT_CLONE_MUST_BE_LOCAL");
  }
  const result = spawnSync(executable, arguments_, { cwd, encoding: "utf8", env });
  if (!acceptedStatuses.includes(result.status)) {
    throw new Error(`ISOLATED_COMMAND_FAILED:${executable} ${arguments_.join(" ")}\n${result.stdout}${result.stderr}`);
  }
  if ((result.stderr ?? "").trim() !== "") {
    throw new Error(`ISOLATED_COMMAND_UNEXPECTED_STDERR:${executable} ${arguments_.join(" ")}\n${result.stderr}`);
  }
  return result.stdout.trim();
}

function git(arguments_, cwd = repositoryRoot, options) {
  return run("git", arguments_, cwd, options);
}

const initialStatus = git(["status", "--porcelain=v1"]);
if (initialStatus !== "") {
  throw new Error("ISOLATED_SOURCE_BASIS_DIRTY");
}
if (process.version !== "v24.16.0") {
  throw new Error(`ISOLATED_NODE_VERSION:${process.version}`);
}
const sourceGuardUrl = pathToFileURL(resolve(repositoryRoot, "scripts/no-network.mjs")).href;
const pinnedEnvironment = {
  ...process.env,
  COREPACK_ENABLE_DOWNLOAD_PROMPT: "0",
  NODE_OPTIONS: `--import=${sourceGuardUrl}`,
  TCRN_OFFLINE_PROOF: "1",
  npm_config_audit: "false",
  npm_config_fund: "false",
  npm_config_offline: "true",
};
if (run("pnpm", ["--version"], repositoryRoot, { env: pinnedEnvironment }) !== "11.3.0") {
  throw new Error("ISOLATED_PNPM_VERSION");
}

const commit = git(["rev-parse", "HEAD"]);
const tree = git(["rev-parse", "HEAD^{tree}"]);
const origin = git(["remote", "get-url", "origin"]);
if (!ENGINE_REPOSITORY_NAMES.some((name) => new RegExp(`^https://github\\.com/[^/]+/${name.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}\\.git$`, "u").test(origin))) {
  throw new Error("ISOLATED_ORIGIN_INVALID");
}

const temporary = await mkdtemp(join(tmpdir(), "tcrn-isolated-proof-"));
const checkout = resolve(temporary, "checkout");
const dependencyMaterialization = process.env.TCRN_DEPENDENCY_MATERIALIZATION_ROOT;
if (typeof dependencyMaterialization !== "string" || !isAbsolute(dependencyMaterialization)) {
  throw new Error("ISOLATED_DEPENDENCY_MATERIALIZATION_REQUIRED");
}
try {
  git(["clone", "--quiet", "--local", "--no-hardlinks", "--no-checkout", repositoryRoot, checkout], repositoryRoot);
  git(["remote", "set-url", "origin", origin], checkout);
  git(["checkout", "--quiet", "--detach", commit], checkout);
  git(["branch", "-f", "main", commit], checkout);
  git(["checkout", "--quiet", "main"], checkout);
  git(["update-ref", "-d", "refs/remotes/origin/main"], checkout, { acceptedStatuses: [0, 1] });
  git(["symbolic-ref", "-d", "refs/remotes/origin/HEAD"], checkout, { acceptedStatuses: [0, 1] });
  git(["config", "--unset-all", "branch.main.remote"], checkout, { acceptedStatuses: [0, 1, 5] });
  git(["config", "--unset-all", "branch.main.merge"], checkout, { acceptedStatuses: [0, 1, 5] });
  git(["reflog", "expire", "--expire=now", "--all"], checkout);
  git(["gc", "--prune=now"], checkout);
  if (git(["rev-parse", "HEAD"], checkout) !== commit || git(["rev-parse", "HEAD^{tree}"], checkout) !== tree) {
    throw new Error("ISOLATED_BASIS_MISMATCH");
  }
  if (git(["remote", "get-url", "origin"], checkout) !== origin) {
    throw new Error("ISOLATED_ORIGIN_MISMATCH");
  }

  const guardUrl = pathToFileURL(resolve(checkout, "scripts/no-network.mjs")).href;
  const checkoutEnvironment = {
    ...process.env,
    COREPACK_ENABLE_DOWNLOAD_PROMPT: "0",
    NODE_OPTIONS: `--import=${guardUrl}`,
    TCRN_OFFLINE_PROOF: "1",
    npm_config_audit: "false",
    npm_config_fund: "false",
    npm_config_offline: "true",
  };
  let trustedDigest = process.env.TCRN_DEPENDENCY_MANIFEST_SHA256;
  const signedReceipt = process.env.TCRN_DEPENDENCY_SIGNED_RECEIPT;
  if (signedReceipt !== undefined) {
    if (!isAbsolute(signedReceipt) || (await lstat(signedReceipt)).size > 8192) throw new Error("OFFICIAL_RECEIPT_INVALID");
    const { content } = await readBoundRegularFile(signedReceipt);
    // Authenticate the producer's declaration first. The store importer checks
    // the actual manifest against this pin before copying any dependencies.
    const digest = JSON.parse(content.toString("utf8"))?.statement?.manifestSha256;
    const statement = verifyOfficial(content, "manifest", digest);
    const lock = (await readBoundRegularFile(resolve(checkout, "pnpm-lock.yaml"))).content;
    if (statement.lockSha256 !== createHash("sha256").update(lock).digest("hex") ||
        (trustedDigest !== undefined && trustedDigest !== digest)) throw new Error("OFFICIAL_RECEIPT_CONFLICT");
    trustedDigest = digest;
  }
  const store = resolve(temporary, "pnpm-store");
  const materialization = await populateDependencyStore(checkout, dependencyMaterialization, store, trustedDigest);
  // Release tests need the native per-checkout record pnpm appends at install.
  // Keep that cache private to this proof and available to every P1 subprocess.
  delete checkoutEnvironment.PNPM_CONFIG_CACHE_DIR;
  checkoutEnvironment.pnpm_config_cache_dir = resolve(store, "verification");
  run("pnpm", ["install", "--offline", "--frozen-lockfile", "--ignore-scripts", "--store-dir", store, `--config.cache-dir=${checkoutEnvironment.pnpm_config_cache_dir}`], checkout, {
    env: checkoutEnvironment,
  });
  const proof = run("pnpm", ["--silent", "verify:p1"], checkout, {
    env: checkoutEnvironment,
  });
  const terminal = JSON.parse(proof.split("\n").filter(Boolean).at(-1));
  if (!terminal.ok || terminal.reasonCode !== "P1_VERIFIED") {
    throw new Error(`ISOLATED_P1_REASON:${JSON.stringify(terminal)}`);
  }
  try {
    await lstat(resolve(checkout, ".git/einzbern-output.lock"));
    throw new Error("ISOLATED_OUTPUT_LOCK_RETAINED");
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }

  // The evidence the isolated P1 run wrote: its own receipt and one per rostered leg. The
  // claim ledger that used to select these paths is retired (TCRN-CROSS-STORY-467 R2).
  const evidencePaths = ["verify-p1", ...P1_TASKS]
    .map((task) => `dist/evidence/p1/${task}.json`)
    .sort(compareCanonicalText);
  const evidence = [];
  for (const path of evidencePaths) {
    const input = await readBoundRegularFile(resolve(checkout, path), {
      reasonCode: "ISOLATED_EVIDENCE_INVALID",
      hardlinkReasonCode: "ISOLATED_EVIDENCE_HARDLINK",
      pathChangedReasonCode: "ISOLATED_EVIDENCE_CHANGED",
    });
    evidence.push({
      path,
      size: input.metadata.size,
      sha256: createHash("sha256").update(input.content).digest("hex"),
      reasonCode: JSON.parse(input.content.toString("utf8")).reasonCode,
    });
  }
  if (git(["status", "--porcelain=v1"], checkout) !== "") {
    throw new Error("ISOLATED_CHECKOUT_DIRTY");
  }
  if (git(["status", "--porcelain=v1"]) !== initialStatus) {
    throw new Error("ISOLATED_SOURCE_BASIS_MUTATED");
  }
  const receipt = {
    schemaVersion: "tcrn.isolated-p1-proof.v1",
    reasonCode: "ISOLATED_P1_VERIFIED",
    commit,
    tree,
    origin,
    node: process.version.slice(1),
    pnpm: "11.3.0",
    dependencyInstall: "offline-frozen-lockfile-ignore-scripts",
    dependencyMaterialization: {
      manifestSha256: trustedDigest,
      officialSignatureVerified: signedReceipt !== undefined,
      lockSha256: materialization.lockSha256,
      packages: materialization.packages.length,
      storeFiles: materialization.store.length,
    },
    sourceBasisMutated: false,
    checkoutClean: true,
    evidence,
  };
  await withExclusiveOutputSession(repositoryRoot, async () => {
    await safeWriteOutput(
      repositoryRoot,
      "dist/evidence/p1/isolated.json",
      `${JSON.stringify(receipt, null, 2)}\n`,
    );
  });
  process.stdout.write(`${JSON.stringify({ ok: true, ...receipt })}\n`);
} finally {
  await rm(temporary, { recursive: true, force: true });
}
