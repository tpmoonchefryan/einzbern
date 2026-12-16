// SPDX-License-Identifier: Apache-2.0
import { readFile, realpath } from "node:fs/promises";
import { join } from "node:path";
import { readOrCreateDevice } from "../../dist/build/packages/core/src/device-identity.js";
import { scopedReleaseProject as createProject } from "./release-fixture.mjs";

export async function scopedReleaseProject(fixture, ...args) {
  // Native declarations and the isolated CLI share one writer, even for an initially empty library.
  const root = await realpath(fixture.workspace);
  const home = await realpath(process.env.EINZBERN_HOME);
  const { libraryId } = JSON.parse(await readFile(join(root, "manifest.json"), "utf8"));
  const { deviceId } = (await readOrCreateDevice({ home })).device;
  fixture.environment.EINZBERN_LIBRARY_WRITER = JSON.stringify({ root, home, libraryId, deviceId });
  return createProject(fixture, ...args);
}
