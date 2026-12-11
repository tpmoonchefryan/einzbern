// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const portal = fileURLToPath(new URL("..", import.meta.url));
const approved = "ca4e98d8eea401e9175913ab10d2444567ec3cff";

export async function proveDesign({ frontend = resolve(portal, "atelier"), index = resolve(portal, "index.html") } = {}) {
  const vendor = resolve(frontend, "ds");
  const manifest = JSON.parse(await readFile(resolve(vendor, "authority.json"), "utf8"));
  assert.equal(manifest.commit, approved);
  assert.equal(manifest.deploymentId, 8019653754);
  assert.equal(manifest.deploymentStatusId, 22997152273);
  assert.equal(manifest.buildStatusId, 59731882805);
  const indexText = await readFile(index, "utf8");
  const applicationStylesheets = ["atelier.css", "memory.css", "system.css", "configuration.css"];
  const used = [...indexText.matchAll(/(?:href|src)="(\/atelier\/[^"]+)"/gu)].map((match) => match[1]);
  assert.deepEqual(used, ["/atelier/ds/tokens.css", "/atelier/ds/components.css",
    ...applicationStylesheets.map((name) => "/atelier/" + name), "/atelier/app.mjs"]);
  assert.equal((indexText.match(/<script\b/gu) ?? []).length, 2);
  assert.match(indexText, /type="application\/json"[^>]*>__ATELIER_BOOTSTRAP__<\/script>/u);
  const assets = (await readdir(vendor, { recursive: true, withFileTypes: true })).filter((entry) => !entry.isDirectory());
  assert.ok(assets.every((entry) => entry.isFile()));
  const names = assets.map((entry) => relative(vendor, resolve(entry.parentPath, entry.name)).split(sep).join("/"))
    .filter((entry) => entry !== "authority.json").sort();
  assert.deepEqual(names, Object.keys(manifest.assets).sort());
  for (const path of names) {
    const bytes = await readFile(resolve(vendor, path));
    assert.deepEqual({ bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") }, manifest.assets[path], path);
  }

  const tokens = await readFile(resolve(vendor, "tokens.css"), "utf8");
  const componentCss = await readFile(resolve(vendor, "components.css"), "utf8");
  const known = new Set([...tokens.matchAll(/(--tcrn-[\w-]+)\s*:/gu), ...componentCss.matchAll(/(--tcrn-[\w-]+)\s*:/gu)].map((match) => match[1]));
  const stylesheets = (await readdir(frontend, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name.endsWith(".css")).map((entry) => entry.name).sort();
  assert.deepEqual(stylesheets, applicationStylesheets.toSorted());
  for (const stylesheet of stylesheets) {
    const styling = await readFile(resolve(frontend, stylesheet), "utf8");
    assert.doesNotMatch(styling, /:\s*(?:#[a-f\d]{3,8}\b|(?:rgba?|hsla?|oklch|color-mix)\s*\()/iu, `${stylesheet} uses a literal color`);
    const unknown = [...styling.matchAll(/var\((--tcrn-[\w-]+)/gu)].map((match) => match[1]).filter((key) => !known.has(key));
    assert.deepEqual(unknown, [], `${stylesheet} uses an unpublished token`);
  }
  const runtime = await import(pathToFileURL(resolve(vendor, "react.mjs")));
  for (const name of manifest.components) assert.ok(runtime[name], name);
  for (const name of ["ProductShell", "ShellLocaleMenu", "ShellThemeToggle", "TableShell", "ConfirmActionDialog", "StatusDot"]) assert.ok(manifest.components.includes(name));
  return { ok: true, reasonCode: "ATELIER_DESIGN_AUTHORITY_VERIFIED", sourceCommit: approved, assets: names.length, components: manifest.components.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await proveDesign({ frontend: process.env.TCRN_ATELIER_FRONTEND, index: process.env.TCRN_PORTAL_INDEX });
  process.stdout.write(JSON.stringify(result) + "\n");
}
