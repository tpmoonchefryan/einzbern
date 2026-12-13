// SPDX-License-Identifier: Apache-2.0
// TCRN-CROSS-INIT-020 INC-079 — test wiring. A test that no pipeline ever executes
// is a gate whose lifetime equals the day it was written. Used by
// scripts/test-wiring-proof.mjs (the standalone gate, wired into CI); the claim map's ADR
// reconciliation (INC-078) that also read it is retired (TCRN-CROSS-STORY-467 R2).
//
// Only files selected by the audited core and Portal runners count as wired.

import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { selectTestFiles } from "./test-roster.mjs";


function walkTestFiles(dir, out = [], root = dir) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === ".git") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkTestFiles(full, out, root);
    else if (entry.isFile() && (entry.name.endsWith(".test.mjs") || (full.split(sep).includes("test") && entry.name.endsWith(".mjs")))) {
      out.push(relative(root, full).split(sep).join("/"));
    }
  }
  return out;
}

export function judgeTestWiring({ repoRoot } = {}) {
  const problems = [];
  const scanned = [];
  try {
    readFileSync(join(repoRoot, ".github/workflows/ci.yml"), "utf8");
  } catch (error) {
    problems.push(`.github/workflows/ci.yml: unreadable (${String(error?.message ?? error)})`);
  }
  for (const base of ["tests", "portal", "packages", "scripts"]) {
    scanned.push(...walkTestFiles(join(repoRoot, base), [], join(repoRoot, base))
      .map((path) => `${base}/${path}`));
  }
  const manifest = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8"));
  const covered = [];
  for (const [suite, script, command] of [
    ["core", "test", "node scripts/task.mjs test"],
    ["portal", "portal:test", "node scripts/portal-tests.mjs"],
  ]) {
    if (manifest.scripts?.[script] !== command) problems.push(`${script}: runner differs from the audited test roster`);
    else covered.push(...selectTestFiles(scanned, suite));
  }
  const wired = new Set(covered);
  const orphaned = scanned.filter((path) => !wired.has(path)).sort();
  return {
    ok: problems.length === 0 && orphaned.length === 0,
    reasonCode: problems.length === 0 && orphaned.length === 0 ? "TEST_WIRING_VERIFIED" : "TEST_WIRING_UNWIRED",
    scanned: scanned.length,
    coveredByPipeline: covered.length,
    registered: 0,
    orphaned,
    problems,
  };
}
