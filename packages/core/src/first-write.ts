// SPDX-License-Identifier: Apache-2.0
import { createHash } from "node:crypto";
import { lstat, readFile, readdir, realpath, unlink } from "node:fs/promises";
import { join } from "node:path";
import { lockPath } from "./device-home.js";
import { DeviceIdentityError } from "./device-identity.js";
import { writeFileAtomic } from "./atomic-file.js";

function refuse(): never {
  throw new DeviceIdentityError("DEVICE_FILE_INVALID", "Cannot verify pending library enrollment.");
}

async function regular(path: string): Promise<boolean> {
  const stat = await lstat(path);
  return stat.isFile() && stat.nlink === 1;
}

export async function pendingPath(root: string, libraryId: string, home: string, id: string): Promise<string> {
  const key = createHash("sha256").update(JSON.stringify([await realpath(root), libraryId, id])).digest("hex");
  return lockPath(libraryId, home) + "." + key + ".pending";
}

export async function hasPending(path: string): Promise<boolean> {
  try {
    if (!await regular(path)) refuse();
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

// A local intent precedes directory creation. The proposed manifest commits to
// every segment digest, sequence, clock and owner. Never truncate recovery data.
export async function prepareFirstWrite(path: string, directory: string, enroll: boolean, manifest: string, segments: ReadonlyMap<string, string>): Promise<{ complete: Set<string>; finish(): Promise<void> }> {
  const digest = createHash("sha256").update(enroll ? manifest : "empty-library\0" + manifest).digest("hex");
  if (await hasPending(path)) {
    if (await readFile(path, "utf8") !== digest) refuse();
  } else {
    try { await lstat(directory); refuse(); } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    await writeFileAtomic(path, digest);
  }
  let names: string[] = [];
  try {
    if (!(await lstat(directory)).isDirectory()) refuse();
    names = await readdir(directory);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const complete = new Set<string>();
  const temporary: string[] = [];
  for (const name of names) {
    const file = join(directory, name);
    const temp = /^\.tmp-manifest\.json-[a-f0-9]{12}$/.test(name);
    const expected = temp ? manifest : segments.get(name);
    if (expected === undefined || !await regular(file) || !(await readFile(file)).equals(Buffer.from(expected))) refuse();
    if (temp) temporary.push(file);
    else complete.add(name);
  }
  return {
    complete,
    async finish(): Promise<void> {
      await unlink(path);
      for (const file of temporary) await unlink(file);
    },
  };
}
