#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { statementBytes } from "../../skill/mana-orchestrate/scripts/release-statement.mjs";
import { repositoryRoot } from "../lib/files.mjs";

const [helper, producer, files] = process.argv.slice(2);
const sha256 = async path => createHash("sha256").update(await readFile(path)).digest("hex");
const head = path => execFileSync("git", ["-C", path, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const { version } = JSON.parse(await readFile(resolve(repositoryRoot, "package.json"), "utf8"));
const { reasonCode, lockSha256, manifestSha256 } = JSON.parse(await readFile(producer, "utf8"));
if (reasonCode !== "DEPENDENCY_MATERIALIZATION_CREATED" ||
    lockSha256 !== await sha256(resolve(repositoryRoot, "pnpm-lock.yaml"))) {
  throw new Error("RELEASE_INPUTS_UNVERIFIED");
}
const record = {
  schemaVersion: "tcrn.release-inputs.v1",
  version,
  commit: head(repositoryRoot),
  helperCommit: head(helper),
  lockSha256,
  manifestSha256,
  engineSha256: await sha256(resolve(files, "einzbern-" + version + ".tar.gz")),
  skillSha256: await sha256(resolve(files, "mana-orchestrate-" + version + ".json")),
};
console.log("statement=" + Buffer.from(statementBytes(record)).toString("utf8"));
