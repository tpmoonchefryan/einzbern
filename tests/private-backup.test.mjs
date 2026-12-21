// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import test from "node:test";
import { chmod, mkdtemp, readdir, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writePrivateBackup, writeFileAtomic } from "../dist/build/packages/core/src/atomic-file.js";
import { hasPrivateWindowsPermissions } from "../scripts/lib/windows-system.mjs";

test("927: backup directory and replacement stay private", async t => {
  const root = await mkdtemp(join(tmpdir(), "em-backup-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dir = join(root, "private");
  const path = join(dir, "config");
  await writePrivateBackup(path, "old");
  await writePrivateBackup(path, "new");
  assert.equal(await readFile(path, "utf8"), "new");
  if (process.platform === "win32") {
    assert.ok(hasPrivateWindowsPermissions(dir, true));
    assert.ok(hasPrivateWindowsPermissions(path, false));
  } else {
    assert.equal((await stat(dir)).mode & 0o777, 0o700);
    assert.equal((await stat(path)).mode & 0o777, 0o600);
    await chmod(dir, 0o755);
    await assert.rejects(writePrivateBackup(path, "blocked"), /BACKUP_DIRECTORY_NOT_PRIVATE/);
  }
  await assert.rejects(writeFileAtomic(path, "blocked", {
    beforeRename: async () => { throw new Error("target changed"); },
  }), /target changed/);
  assert.deepEqual(await readdir(dir), ["config"]);
  assert.equal(await readFile(path, "utf8"), "new");
});
