// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { readFile, rename, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { initializeLibrary, createProject, createWork, declareChainIdentity, transitionWork } from "../dist/build/packages/core/src/index.js";
import { registerLibrary } from "../dist/build/packages/core/src/registry.js";
import { readOrCreateDevice } from "../dist/build/packages/core/src/device-identity.js";

const src = resolve(import.meta.dirname, "../dist/build/packages/core/src");
const cli = join(src, "dsh-session-work.js");

test("DSH launcher refuses non-terminal input and caller-selected work", () => {
  for (const args of [[], ["--work-id", "x"]]) {
    const result = spawnSync(process.execPath, [cli, ...args], { input: "grant 1 60\nconfirm\n", encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /DENIED/);
    assert.equal(result.stdout, "");
  }
});

// util-linux script supplies an isolated controlling terminal. No DSH installation or user device.
test("local confirmation rejects stale revisions, cross-project rows, replaced libraries and disabled devices", {
  skip: process.platform !== "linux" || !existsSync("/usr/bin/script"), timeout: 30000,
}, async t => {
  const root = mkdtempSync(join(tmpdir(), "dsh-session-work-"));
  const home = join(root, ".einzbern");
  const previous = process.env.EINZBERN_HOME;
  process.env.EINZBERN_HOME = home;
  t.after(() => {
    if (previous === undefined) delete process.env.EINZBERN_HOME;
    else process.env.EINZBERN_HOME = previous;
    rmSync(root, { recursive: true, force: true });
  });
  const cwd = join(root, "project");
  mkdirSync(cwd);
  const env = { HOME: root, EINZBERN_HOME: home, NODE: process.execPath, ENTRY: cli };
  const occurredAt = new Date().toISOString();
  const libraryPath = join(root, "first");
  const other = join(root, "second");
  await readOrCreateDevice();
  let row;
  for (const path of [libraryPath, other]) {
    const { metadata: { workspaceId } } = await initializeLibrary({ root: path, createdAt: occurredAt });
    await declareChainIdentity(path, { role: "coordination", coordinationLibraryId: workspaceId }, { occurredAt });
    for (const externalKey of ["PRIMARY", "OTHER"]) {
      const state = await createProject(path, { externalKey, name: externalKey, occurredAt });
      const projectId = state.projects.find(p => p.externalKey === externalKey).id;
      const created = await createWork(path, { projectId, externalKey: externalKey + "-INIT-001", title: externalKey, kind: "Initiative",
        parentId: null, involvedProjects: { state: "coordination-only", targets: [] }, occurredAt });
      if (externalKey === "PRIMARY" && path === libraryPath) {
        row = created.work[0];
        await registerLibrary({ projectPath: cwd, libraryPath, projectId, registeredAt: occurredAt }, home);
      }
    }
  }

  const terminal = spawn("/usr/bin/script", ["-qec", 'exec "$NODE" "$ENTRY"', "/dev/null"], { env, cwd });
  t.after(() => terminal.kill());
  const output = createInterface({ input: terminal.stdout })[Symbol.asyncIterator]();
  async function until(text) {
    for (;;) {
      const { done, value } = await output.next();
      assert(!done, "unexpected end before " + text);
      assert.doesNotMatch(value, /OTHER-INIT|PAIR |BOUND /);
      if (value.includes(text)) return value;
    }
  }
  await until("PRIMARY-INIT-001");
  await until("grant N");
  terminal.stdin.write("grant 2 60\n");
  await until("DENIED");
  terminal.stdin.write("grant 1 60\n");
  assert.match(await until("Type confirm"), /PRIMARY-INIT-001.*planned/);
  await transitionWork(libraryPath, { id: row.id, status: "ready", expectedRevision: row.revision, occurredAt });
  terminal.stdin.write("confirm\n");
  await until("DENIED");
  terminal.stdin.write("grant 1 60\n");
  assert.match(await until("Type confirm"), /PRIMARY-INIT-001.*ready/);
  const device = join(home, "device.json");
  const original = await readFile(device);
  await writeFile(device, JSON.stringify({ ...JSON.parse(original), deviceId: "0".repeat(32) }));
  await until("DISABLED");
  await writeFile(device, original);
  terminal.stdin.write("confirm\n");
  await until("DENIED");
  terminal.stdin.write("quit\n");
  await until("CLOSED");

  function rejected() {
    const result = spawnSync("/usr/bin/script", ["-qec", 'exec "$NODE" "$ENTRY"', "/dev/null"],
      { env, cwd, input: "quit\n", encoding: "utf8", timeout: 5000 });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /DENIED/);
    assert.doesNotMatch(result.stdout, /INIT-001/);
  }
  await rename(libraryPath, libraryPath + "-old");
  await rename(other, libraryPath);
  rejected();
  await rename(libraryPath, other);
  await rename(libraryPath + "-old", libraryPath);
  await writeFile(join(home, "user-disabled"), "");
  rejected();
});
