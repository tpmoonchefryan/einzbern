// SPDX-License-Identifier: Apache-2.0
import { createHash } from "node:crypto";
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";
import { bundleEntry } from "./lib/bundle.mjs";
import { writeUstar } from "./lib/tar.mjs";

const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const json = (value) => Buffer.from(JSON.stringify(value, null, 2) + "\n");

export async function packDsh(root, out, pluginDir) {
  const build = join(root, "dist/build");
  const { version } = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  if (!/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/u.test(version)) throw new Error("Invalid engine version");
  const name = "einzbern-dsh-" + version;
  const entries = {
    controller: "packages/core/src/dsh-session-work.js",
    bridge: "packages/core/src/dsh-hooks.js",
    maintenance: "scripts/dsh-maintain.mjs",
  };
  const dependencies = {
    "@deepseek-ai/dsh": "0.3.0-rc.2",
    "@deepseek-ai/dsh-hooks-claude-code": "0.3.0-rc.2",
    "dsh-mana-orchestrate": "0.3.0",
  };
  const files = new Map();
  async function include(base, path) {
    const file = join(base, path);
    if (path.startsWith("../") || await realpath(file) !== file) throw new Error("Unexpected input " + path);
    files.set(path, await readFile(file));
  }
  const policy = "scripts/policy/knowledge-provenance.json";
  // Use the release graph only for discovery. Preserve native ESM entry and resource URLs.
  for (const entry of [entries.controller, entries.bridge]) {
    const { sources } = await bundleEntry(join(build, entry));
    for (const file of sources) {
      // knowledge-core also probes the source tree when running from dist/build.
      if (file !== join(root, policy)) await include(build, relative(build, file).split(sep).join("/"));
    }
  }
  for (const path of ["packages/core/data/dispatch-defaults.json", "scripts/lib/memory-executors.json"]) {
    await include(build, path);
  }
  for (const path of [policy, entries.maintenance, "specs/dsh-install.md", "specs/dsh-session-work.md"]) {
    await include(root, path);
  }
  if (!pluginDir) throw new Error("Expected --plugin verified-directory");
  const lock = {};
  for (const file of ["package.json", "lib/index.js", "lib/client.js", "cordis.patch.yml"]) {
    const input = resolve(pluginDir, file);
    if (await realpath(input) !== input) throw new Error("Unexpected plugin link");
    const bytes = await readFile(input);
    if (!bytes.length) throw new Error("Empty plugin file");
    if (file === "package.json") {
      const metadata = JSON.parse(bytes);
      if (metadata.name !== "dsh-mana-orchestrate" || metadata.version !== dependencies[metadata.name]) {
        throw new Error("Plugin version mismatch");
      }
    }
    lock[file] = digest(bytes);
  }
  files.set("plugin-lock.json", json(lock));
  const engines = { node: "24.22.3" };
  files.set("package.json", json({ name: "einzbern-dsh", version, private: true, type: "module", engines, dependencies }));
  const records = [...files.keys()].sort().map((path) => ({ path, bytes: files.get(path) }));
  records.push({ path: "manifest.json", bytes: json({
    schemaVersion: "einzbern.dsh-manifest.v1", version, entries, engines, dependencies,
    files: records.map(({ path, bytes }) => ({ path, sha256: digest(bytes) })),
  }) });
  const archive = gzipSync(writeUstar(records.map(({ path, bytes }) => ({ path: name + "/" + path, bytes }))));
  await mkdir(out, { recursive: true });
  const path = join(out, name + ".tar.gz");
  await writeFile(path, archive, { flag: "wx" });
  return { path, version, sha256: digest(archive), files: records.length };
}

if (import.meta.main) {
  const root = resolve(import.meta.dirname, "..");
  const args = process.argv.slice(2);
  if (args[0] !== "--plugin" || !args[1] || !(args.length === 2 || (args.length === 4 && args[2] === "--out"))) {
    throw new Error("Expected --plugin verified-directory [--out directory]");
  }
  console.log(JSON.stringify(await packDsh(root, resolve(args[3] ?? join(root, "dist/dsh")), args[1])));
}
