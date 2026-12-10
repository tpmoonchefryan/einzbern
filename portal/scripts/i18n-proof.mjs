// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { languages, messages } from "../atelier/copy.mjs";

const portal = fileURLToPath(new URL("..", import.meta.url));
const sources = (await readdir(resolve(portal, "atelier"))).filter((name) => name.endsWith(".mjs") && name !== "copy.mjs");

export function verifyMessages(table = messages, roster = languages) {
  assert.deepEqual(roster.map(({ id }) => id).sort(), ["en", "fr", "ja", "ko", "zh-CN"]);
  for (const [key, values] of Object.entries(table)) {
    assert.equal(values.length, roster.length, key);
    const argumentNames = (value) => [...value.matchAll(/\{(\w+)\}/gu)].map((match) => match[1]).sort();
    for (const value of values) {
      assert.ok(typeof value === "string" && value.trim(), key);
      assert.deepEqual(argumentNames(value), argumentNames(values[0]), key);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  verifyMessages();
  const text = (await Promise.all(sources.map((name) => readFile(resolve(portal, "atelier", name), "utf8")))).join("\n");
  const literal = [...text.matchAll(/\bt\(["']([a-zA-Z][a-zA-Z\d-]*)["']\)/gu)].map((match) => match[1]);
  assert.deepEqual([...new Set(literal.filter((key) => !Object.hasOwn(messages, key)))], []);
  process.stdout.write(JSON.stringify({ ok: true, reasonCode: "ATELIER_COPY_VERIFIED", languages: languages.length, keys: Object.keys(messages).length }) + "\n");
}
