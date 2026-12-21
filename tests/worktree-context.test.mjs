// SPDX-License-Identifier: Apache-2.0
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { proposeWorktree } from "../scripts/worktree-context.mjs";

test("934: a linked checkout can reuse confirmed identity without inheriting write authority", async t => {
  const base = await mkdtemp(join(tmpdir(), "em-tree-"));
  t.after(() => rm(base, { recursive: true, force: true }));
  const main = join(base, "main");
  const tree = join(base, "linked tree");
  const git = (...args) => execFileSync("git", args, { cwd: base, stdio: "pipe" });
  git("init", main);
  git("-C", main, "-c", "user.name=Fixture", "-c", "user.email=fixture-identity", "-c", "commit.gpgsign=false", "commit", "--allow-empty", "-m", "test");
  git("-C", main, "worktree", "add", "--detach", tree);
  const entry = { projectPath: main, libraryId: "library", projectId: "project" };
  const preview = await proposeWorktree([entry], tree);
  assert.equal(preview.projectRef, undefined);
  const result = await proposeWorktree([entry], tree, "library/project");
  assert.deepEqual(result.projectRef, preview.candidate);
  assert.equal(result.sourceScope.permission, "unknown");
  assert.deepEqual(result.sourceScope.writableRoots, []);
  assert.equal(result.writeAuthority, "not-granted");
  await assert.rejects(proposeWorktree([entry], tree, "library/other"), /CONFIRMATION_MISMATCH/);
  await assert.rejects(proposeWorktree([entry, entry], tree), /AMBIGUOUS_PROJECT/);
  git("init", "other");
  await assert.rejects(proposeWorktree([{ ...entry, projectPath: join(base, "other") }], tree), /REGISTERED_MAIN_REQUIRED/);
  await assert.rejects(proposeWorktree([], tree, "library/project"), /REGISTERED_MAIN_REQUIRED/);
});
