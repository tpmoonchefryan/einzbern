// SPDX-License-Identifier: Apache-2.0
// Read-only identity proposal. A host must independently authorize sourceScope.
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readBoundRegularFile, resolveBoundDirectory, resolveOutputGitBinding } from "./lib/safe-io.mjs";

export async function proposeWorktree(entries, path, confirmedProject) {
  const root = (await resolveBoundDirectory(path)).realPath;
  const { gitDirectory, gitFile } = await resolveOutputGitBinding(root);
  if (!gitFile) throw new Error("LINKED_WORKTREE_REQUIRED");
  const common = await readBoundRegularFile(join(gitDirectory, "commondir"), { reasonCode: "INVALID_COMMON_DIR" });
  const git = (await resolveBoundDirectory(resolve(gitDirectory, common.content.toString("utf8").trimEnd()))).realPath;
  if (dirname(gitDirectory) !== join(git, "worktrees")) throw new Error("INVALID_WORKTREE_ADMIN");
  const matches = [];
  for (const entry of entries) {
    if (!entry.projectId || !entry.projectPath) continue;
    const main = await resolveBoundDirectory(entry.projectPath).catch(() => null);
    if (!main || join(main.realPath, ".git") !== git) continue;
    if ((await resolveOutputGitBinding(main.realPath)).gitDirectory === git) matches.push(entry);
  }
  if (matches.length !== 1) throw new Error(matches.length ? "AMBIGUOUS_PROJECT" : "REGISTERED_MAIN_REQUIRED");
  const { libraryId, projectId } = matches[0];
  const candidate = { libraryId, projectId };
  const result = { candidate, repository: root, writeAuthority: "not-granted" };
  if (!confirmedProject) return result;
  if (confirmedProject !== libraryId + "/" + projectId) throw new Error("CONFIRMATION_MISMATCH");
  return { ...result, projectRef: candidate, sourceScope: { repository: root, writableRoots: [], permission: "unknown" } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [path, confirmation, ...extra] = process.argv.slice(2);
  if (!path || extra.length) throw new Error("Usage: node scripts/worktree-context.mjs PATH [LIBRARY_ID/PROJECT_ID]");
  const { readRegistry } = await import("../dist/build/packages/core/src/registry.js");
  console.log(JSON.stringify(await proposeWorktree((await readRegistry()).entries, path, confirmation)));
}
