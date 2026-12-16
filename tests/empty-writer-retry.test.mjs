// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { readOrCreateDevice } from "../dist/build/packages/core/src/device-identity.js";

const cli = new URL("../dist/build/packages/cli/src/index.js", import.meta.url);
const child = `
  import fs from "node:fs/promises";
  import { syncBuiltinESMExports } from "node:module";
  import { basename, dirname } from "node:path";
  const rename = fs.rename;
  fs.rename = async (from, to) => {
    if (process.env.INTERRUPT && basename(to) === "manifest.json" &&
        basename(dirname(dirname(to))) === "akasha" &&
        JSON.parse(await fs.readFile(from, "utf8")).sequence === 1) process.exit(73);
    return rename(from, to);
  };
  syncBuiltinESMExports();
  const { runCli } = await import(${JSON.stringify(cli.href)});
  try {
    await runCli(process.argv.slice(1), { write: value => console.log(JSON.parse(value).reasonCode) });
  } catch (error) {
    if (!error.reasonCode) throw error;
    console.log(error.reasonCode);
  }
`;

for (const bound of [false, true]) {
  test(`empty library retries the original first CLI write once (${bound ? "bound" : "local"})`, async t => {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), "empty-writer-")));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const home = join(dir, "writer");
    const root = join(dir, "library");
    const env = { HOME: dir, EINZBERN_HOME: home, PATH: process.env.PATH };
    function run(args, interrupt = false) {
      const result = spawnSync(process.execPath, [
        "--input-type=module", "-e", child, ...args, "--workspace", root, "--at", "2026-12-16T00:00:00Z",
      ], { cwd: dir, env: { ...env, INTERRUPT: interrupt ? "1" : "" }, encoding: "utf8" });
      assert.equal(result.status, interrupt ? 73 : 0, result.stderr);
      return result.stdout.trim();
    }

    run(["init"]);
    if (bound) {
      const { device } = await readOrCreateDevice({ home });
      const { libraryId } = JSON.parse(readFileSync(join(root, "manifest.json")));
      env.EINZBERN_HOME = join(dir, "isolated");
      env.EINZBERN_LIBRARY_WRITER = JSON.stringify({ root, home, libraryId, deviceId: device.deviceId });
    }
    const command = ["project-create", "--name", "Alpha", "--external-key", "ALPHA"];
    run(command, true);
    const { deviceId } = JSON.parse(readFileSync(join(home, "device.json")));
    const streams = join(root, "akasha");
    const stream = join(streams, deviceId);
    const segment = join(stream, "00000001.ndjson");
    const bytes = readFileSync(segment);
    assert.equal(bytes.toString().trim().split("\n").length, 1);
    assert.equal(JSON.parse(bytes).sequence, 1);
    assert.equal(readdirSync(stream).includes("manifest.json"), false);
    assert.equal(run(["project-create", "--name", "Beta", "--external-key", "BETA"]), "DEVICE_FILE_INVALID");
    const intents = readdirSync(home, { recursive: true }).filter(name => name.endsWith(".pending"));
    assert.equal(intents.length, 1);
    const intent = join(home, intents[0]);
    const saved = join(dir, "saved-intent");
    renameSync(intent, saved);
    assert.equal(run(command), "DEVICE_FILE_INVALID");
    assert.deepEqual(readFileSync(segment), bytes);
    renameSync(saved, intent);
    const damaged = Buffer.concat([bytes, Buffer.from("!")]);
    writeFileSync(segment, damaged);
    assert.equal(run(command), "DEVICE_FILE_INVALID");
    assert.deepEqual(readFileSync(segment), damaged);
    writeFileSync(segment, bytes);
    assert.equal(run(command), "WORKSPACE_COMMAND_COMPLETED");
    assert.equal(run(command), "WORKSPACE_INPUT_INVALID");
    assert.deepEqual(readdirSync(streams), [deviceId]);
    const manifest = join(stream, "manifest.json");
    assert.equal(JSON.parse(readFileSync(manifest)).sequence, 1);
    assert.deepEqual(readFileSync(segment), bytes);

    // A committed stream with its manifest removed must never be adopted.
    rmSync(manifest);
    assert.equal(run(command), "DEVICE_FILE_INVALID");
    assert.deepEqual(readFileSync(segment), bytes);
    assert.equal(readdirSync(stream).includes("manifest.json"), false);
  });
}
