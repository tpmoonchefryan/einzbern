// SPDX-License-Identifier: Apache-2.0
import { lstat, readdir, realpath } from "node:fs/promises";
import { join } from "node:path";
import { isDeviceId } from "../../protocol/src/index.js";
import { hasPending, pendingPath } from "./first-write.js";
import { deviceHome } from "./device-home.js";
import { DeviceIdentityError, readDevice, readOrCreateDevice } from "./device-identity.js";
import type { DeviceIdentity } from "./device-identity.js";

function refuse(): never {
  throw new DeviceIdentityError("DEVICE_FILE_INVALID", "Library writer unavailable. Bind an existing writer or explicitly enroll this local device.");
}

// Only the library identity and its lock follow this selection. Never redirect
// the registry, user crest, derived cache or machine settings.
export async function libraryWriter(root: string, libraryId: string, local = deviceHome()): Promise<{ home: string; device: DeviceIdentity | null; enroll: boolean }> {
  const raw = process.env.EINZBERN_LIBRARY_WRITER;
  if (raw === undefined) return { home: local, device: await readDevice(local), enroll: false };
  let binding;
  try { binding = JSON.parse(raw); } catch { return refuse(); }
  if (!binding || typeof binding.home !== "string" || !isDeviceId(binding.deviceId) ||
      binding.libraryId !== libraryId || binding.root !== await realpath(root) ||
      binding.home !== await realpath(binding.home) ||
      Object.keys(binding).some(key => !["root", "libraryId", "home", "deviceId", "enroll"].includes(key)) ||
      (binding.enroll !== undefined && (binding.enroll !== true || binding.home !== local))) refuse();
  const device = await readDevice(binding.home);
  if (device?.deviceId !== binding.deviceId) refuse();
  return { home: String(binding.home), device, enroll: binding.enroll === true };
}

async function streams(path: string): Promise<string[]> {
  try { return await readdir(path); } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function exists(path: string): Promise<boolean> {
  try { await lstat(path); return true; } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

export async function requireLibraryWriter(
  root: string, libraryId: string, crestHeads: readonly { readonly deviceId: string }[] = [], allowPending = false,
): Promise<DeviceIdentity> {
  const { home, device, enroll } = await libraryWriter(root, libraryId);
  const parent = join(root, "akasha");
  if (await exists(parent) && !(await lstat(parent)).isDirectory()) refuse();
  const chain = await streams(parent);
  if (device) {
    const id = device.deviceId;
    const directory = join(root, "akasha", id);
    if (await exists(join(root, `retired-${id}.json`)) || await exists(join(directory, "retirement.json"))) refuse();
    if (chain.includes(id)) {
      if (!(await lstat(directory)).isDirectory()) refuse();
      const { readStreamManifest } = await import("./akasha.js");
      const manifest = await readStreamManifest(root, id);
      // A published format floor has no committed event and grants no write access.
      if (!manifest || manifest.sequence === 0) {
        if (!allowPending || !await hasPending(await pendingPath(root, libraryId, home, id))) refuse();
        if (!enroll && (chain.length !== 1 || (await streams(join(root, "crest", "events"))).length)) refuse();
      }
      return device;
    }
    if (!allowPending && await hasPending(await pendingPath(root, libraryId, home, id))) refuse();
    if (enroll || crestHeads.some(head => head.deviceId === id)) return device;
  }
  if (chain.length || (await streams(join(root, "crest", "events"))).length) refuse();
  return device ?? (await readOrCreateDevice({ home })).device;
}
