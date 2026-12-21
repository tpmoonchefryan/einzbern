// SPDX-License-Identifier: Apache-2.0
import "./helpers/device-home.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { nativeFixture, at } from "./helpers/host-native-fixture.mjs";
import { implementationHints } from "../dist/build/packages/core/src/implementation-hints.js";
import { registerLibrary } from "../dist/build/packages/core/src/registry.js";
import { workProjectContexts } from "../dist/build/packages/core/src/project-chain.js";

test("implementation diagnostics keep source permission independent of target mapping", async t => {
  const f = await nativeFixture(t);
  const request = { ...f.request, action: "implementation", phase: "work", context: { parent: "read", child: "read" } };
  const result = await workProjectContexts(f.state, f.work.id, f.home, request);
  assert.equal(result.dispatchAdmitted, false);
  assert.equal(result.writeAuthority, "not-granted");
  assert.deepEqual(result.implementationHints.map(h => h.code), ["source-permission-missing"]);
  assert.ok(result.executionDecision.reasons.includes("implementation-source-scope-or-permission-unresolved"));
  const sourceScope = { repository: "fixture:repo", writableRoots: [f.root], permission: "denied" };
  const denied = await workProjectContexts(f.state, f.work.id, f.home, { ...request, sourceScope });
  assert.equal(denied.dispatchAdmitted, false);
  assert.equal(denied.implementationHints[0].code, "source-permission-denied");
  assert.deepEqual(await implementationHints(f.state, [], f.request, f.home), []);
});

test("parent hint requires a registered real ancestor in the same library and never discloses paths", async t => {
  const f = await nativeFixture(t);
  const cwd = join(f.root, "parent", "worktree");
  await mkdir(cwd, { recursive: true });
  const request = { ...f.request, action: "implementation" };
  const context = { status: "unregistered", reference: { libraryId: f.state.metadata.workspaceId } };
  const hints = () => implementationHints(f.state, [context], request, f.home, cwd);
  assert.deepEqual((await hints()).map(h => h.code), ["project-registration-missing", "source-permission-missing"]);
  await registerLibrary({ projectPath: join(f.root, "parent"), projectId: f.state.projects[0].id, libraryPath: f.workspace, registeredAt: at, gitRemote: null }, f.home);
  const both = await hints();
  assert.deepEqual(both.map(h => h.code), ["project-registration-missing", "registered-parent-detected", "source-permission-missing"]);
  assert.equal(JSON.stringify(both).includes("worktree\\"), false);
  assert.equal(JSON.stringify(both).includes(JSON.stringify(f.root).slice(1, -1)), false);
  context.reference.libraryId = "workspace:other";
  const granted = { ...request, sourceScope: { repository: "fixture:repo", writableRoots: [cwd], permission: "granted" } };
  assert.deepEqual((await implementationHints(f.state, [context], granted, f.home, cwd)).map(h => h.code), ["project-registration-missing"]);
});
