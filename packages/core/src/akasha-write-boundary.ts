// SPDX-License-Identifier: Apache-2.0
import { replaceWindowsFile } from "../../../scripts/lib/windows-system.mjs";
import type { BigIntStats } from "node:fs";
import type { FileHandle } from "node:fs/promises";
import { constants } from "node:fs";
import { lstat, mkdir, open, realpath, rename } from "node:fs/promises";
import { dirname } from "node:path";
import { writeFileAtomic } from "./atomic-file.js";

async function identity(path: string): Promise<BigIntStats | null> {
  try { return await lstat(path, { bigint: true }); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

type Identity = Awaited<ReturnType<typeof identity>>;
function same(a: Identity, b: Identity): boolean {
  return a === b || (a !== null && b !== null && a.dev === b.dev && a.ino === b.ino);
}

interface StreamWriteBoundary {
  reserve(): Promise<void>;
  replace(path: string, bytes: string): Promise<void>;
  segment(path: string, mode: "a" | "w" | "wx" | "r+"): Promise<FileHandle>;
  check(): Promise<void>;
}

// Pin the library, event directory and device directory for one mutation. No
// recursive mkdir: a missing stream must never recreate a replaced ancestor.
export async function bindStreamWrites(root: string, directory: string, refuse: () => never): Promise<StreamWriteBoundary> {
  const events = dirname(directory);
  if (dirname(events) !== root) refuse();
  const parents = [root, events, directory];
  const pinned: Identity[] = [];
  for (const path of parents) {
    const entry = await identity(path);
    if (entry === null ? path !== directory : !entry.isDirectory() || entry.isSymbolicLink()) refuse();
    pinned.push(entry);
  }
  async function check(): Promise<void> {
    for (const [i, path] of parents.entries()) {
      const entry = await identity(path);
      if (!same(entry, pinned[i]!) || (entry && (!entry.isDirectory() || entry.isSymbolicLink()))) refuse();
    }
    const deepest = pinned[2] ? directory : events;
    if (await realpath(deepest) !== deepest) refuse();
  }
  await check();
  async function target(path: string): Promise<Identity> {
    if (dirname(path) !== root && dirname(path) !== directory) refuse();
    await check();
    const entry = await identity(path);
    if (entry && (!entry.isFile() || entry.isSymbolicLink() || entry.nlink !== 1n)) refuse();
    return entry;
  }
  return {
    async reserve() {
      await check();
      if (!pinned[2]) {
        await mkdir(directory);
        pinned[2] = await identity(directory);
        if (!pinned[2]) refuse();
        await check();
      }
    },
    async replace(path: string, bytes: string) {
      const before = await target(path);
      await writeFileAtomic(path, bytes, { rename: async (from, to) => {
        if (!await target(from) || !same(before, await target(to))) refuse();
        try { await rename(from, to); }
        catch (error) {
          const code = (error as NodeJS.ErrnoException).code;
          if (process.platform !== "win32" || !["EPERM", "EACCES", "EBUSY"].includes(code ?? "")) throw error;
          // A reader can still hold the old manifest. Preserve atomic-file's
          // Windows replacement and retry behavior, rechecking both paths.
          if (!await target(from) || !same(before, await target(to))) refuse();
          try { replaceWindowsFile(from, to); } catch { throw error; }
        }
      } });
    },
    async segment(path: string, mode: "a" | "w" | "wx" | "r+") {
      const before = await target(path);
      if (!before && (mode === "a" || mode === "r+")) refuse();
      const create = !before || mode === "wx";
      // Do not truncate on open. Verify the descriptor before any byte change.
      const flags = constants.O_RDWR | (constants.O_NOFOLLOW ?? 0) |
        (create ? constants.O_CREAT | constants.O_EXCL : 0) |
        (mode === "a" ? constants.O_APPEND : 0);
      const handle = await open(path, flags);
      try {
        const opened = await handle.stat({ bigint: true });
        if (!opened.isFile() || opened.nlink !== 1n || (before && !same(before, opened)) || !same(opened, await target(path))) refuse();
        if (mode === "w" && before) await handle.truncate(0);
        return handle;
      } catch (error) {
        await handle.close();
        throw error;
      }
    },
    check,
  };
}
