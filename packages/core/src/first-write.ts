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

const stagedManifest = /^\.tmp-manifest\.json-[a-f0-9]{12}$/u;

// A local intent precedes directory creation. The proposed manifest commits to
// every segment digest, sequence, clock and owner. Never truncate recovery data.
export async function prepareFirstWrite(
  path: string, directory: string, enroll: boolean, manifest: string, segments: ReadonlyMap<string, string>,
  floor?: { root: string; libraryManifest: string; streamManifest: string },
): Promise<{ complete: Set<string>; floorPublished: boolean; verify(bytes: string): Promise<void>; finish(): Promise<void> }> {
  const digest = createHash("sha256").update(enroll ? manifest : "empty-library\0" + manifest).digest("hex");
  const retry = await hasPending(path);
  if (retry && await readFile(path, "utf8") !== digest) refuse();
  let names: string[] = [];
  try {
    if (!(await lstat(directory)).isDirectory() || !retry) refuse();
    names = await readdir(directory);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const complete = new Set<string>();
  const temporary: string[] = [];
  let floorPublished = false;
  if (floor) {
    for (const name of await readdir(floor.root)) {
      if (!name.startsWith(".tmp-manifest.json-")) continue;
      const file = join(floor.root, name);
      if (!stagedManifest.test(name) || !await regular(file) || !(await readFile(file)).equals(Buffer.from(floor.libraryManifest))) refuse();
      if (retry) temporary.push(file);
    }
  }
  // Repeated interruptions can leave several staged copies of either the
  // sequence-zero floor or the final manifest. Only the final rename commits.
  for (const name of names) {
    const file = join(directory, name);
    const temp = stagedManifest.test(name);
    const expected = temp ? manifest : name === "manifest.json" ? floor?.streamManifest : segments.get(name);
    if (expected === undefined || !await regular(file)) refuse();
    const bytes = await readFile(file);
    if (!bytes.equals(Buffer.from(expected)) && !(temp && floor && bytes.equals(Buffer.from(floor.streamManifest)))) refuse();
    if (temp) temporary.push(file);
    else if (name === "manifest.json") floorPublished = true;
    else complete.add(name);
  }
  if (!retry) await writeFileAtomic(path, digest);
  return {
    complete,
    floorPublished,
    async verify(bytes: string): Promise<void> {
      if (bytes !== manifest || !await hasPending(path) || await readFile(path, "utf8") !== digest) refuse();
    },
    async finish(): Promise<void> {
      await unlink(path);
      for (const file of temporary) await unlink(file);
    },
  };
}
