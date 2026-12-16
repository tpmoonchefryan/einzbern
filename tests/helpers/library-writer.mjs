// SPDX-License-Identifier: Apache-2.0
import { readFile, realpath } from "node:fs/promises";
import { join, sep } from "node:path";
import { tmpdir } from "node:os";
import { readDevice } from "../../dist/build/packages/core/src/device-identity.js";

// Only the first write of a known independent synthetic device gets enrollment.
export async function enrollWriter(root, home, operation) {
  const temporary = await realpath(tmpdir());
  for (const path of [root, home]) {
    if (!path.startsWith(temporary + sep) || path !== await realpath(path)) throw new Error("Expected a temporary fixture");
  }
  const { libraryId } = JSON.parse(await readFile(join(root, "manifest.json"), "utf8"));
  const device = await readDevice(home);
  if (!device) throw new Error("Initialize the synthetic device before enrollment");
  const { deviceId } = device;
  const { EINZBERN_HOME, EINZBERN_LIBRARY_WRITER } = process.env;
  try {
    process.env.EINZBERN_HOME = home;
    process.env.EINZBERN_LIBRARY_WRITER = JSON.stringify({ root, home, libraryId, deviceId, enroll: true });
    return await operation();
  } finally {
    for (const [key, value] of Object.entries({ EINZBERN_HOME, EINZBERN_LIBRARY_WRITER })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}
