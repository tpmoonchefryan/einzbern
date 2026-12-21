// SPDX-License-Identifier: Apache-2.0
import { realpath } from "node:fs/promises";
import type { HostExecutionRequest } from "./execution-fallback.js";
import { pathIsInside } from "./path-containment.js";
import { readRegistry } from "./registry.js";
import type { WorkspaceState } from "./workspace.js";

type Hint = { code: string; next: string; targetIndex?: number };

// The current directory can suggest a parent, never the target or its writable roots.
async function hasRegisteredParent(state: WorkspaceState, home: string | undefined, cwd: string): Promise<boolean> {
  if (!state.library) return false;
  const [registry, current, library] = await Promise.all([readRegistry(home), realpath(cwd), realpath(state.library.libraryRoot)]);
  for (const entry of registry.entries) {
    if (entry.libraryId !== state.metadata.workspaceId ||
        !state.projects.some(project => project.id === entry.projectId && !project.tombstone)) continue;
    if (await realpath(entry.libraryPath).catch(() => null) !== library) continue;
    const root = await realpath(entry.projectPath).catch(() => null);
    if (root && pathIsInside(root, current) && !pathIsInside(current, root)) return true;
  }
  return false;
}

export async function implementationHints(state: WorkspaceState, contexts: readonly Record<string, unknown>[],
  request: HostExecutionRequest, home?: string, cwd = process.cwd()): Promise<Hint[]> {
  if (request.action !== "implementation") return [];
  const hints: Hint[] = [];
  const missing = contexts.some(context => context.status === "unregistered");
  const parent = missing && await hasRegisteredParent(state, home, cwd).catch(() => false);
  for (const [targetIndex, context] of contexts.entries()) {
    if (context.status !== "unregistered") continue;
    const reference = context.reference as { libraryId: string };
    hints.push({ targetIndex, code: "project-registration-missing",
      next: "Verify the project directory, library and target ID. Review library-register --help for --project, --library and --project-id. Register only after confirmation, then recheck work-project-context." });
    if (parent && reference.libraryId === state.metadata.workspaceId) {
      hints.push({ targetIndex, code: "registered-parent-detected",
        next: "A parent of the current directory is registered. Confirm the child project independently. Parent registration grants no access." });
    }
  }
  if (request.sourceScope?.permission !== "granted") {
    hints.push({ code: "source-permission-" + (request.sourceScope?.permission ?? "missing"),
      next: request.sourceScope?.permission === "denied"
        ? "Respect the denial. Stop implementation until the authorized scope changes."
        : "Confirm repository and writable roots with the host for this worktree. Registration and other worktrees do not grant permission." });
  }
  return hints;
}
