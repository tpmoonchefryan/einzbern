// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { proveDesign } from "../scripts/design-proof.mjs";
import { verifyMessages } from "../scripts/i18n-proof.mjs";
import { messages } from "../atelier/copy.mjs";

test("Atelier loads the published component distribution and its exact offline token and font bytes", async () => {
  const report = await proveDesign();
  assert.equal(report.ok, true);
  assert.ok(report.components >= 20);
  assert.ok(report.assets > 200);
});

test("the design proof rejects a detached authority asset or a local palette", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "atelier-authority-proof-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await cp(new URL("../atelier", import.meta.url), root, { recursive: true });
  const tokens = join(root, "ds", "tokens.css");
  const bytes = await readFile(tokens);
  await writeFile(tokens, Buffer.concat([bytes, Buffer.from("/* drift */\n")]));
  await assert.rejects(proveDesign({ frontend: root }), /tokens.css/u);
  await writeFile(tokens, bytes);
  const layout = join(root, "atelier.css");
  const originalLayout = await readFile(layout, "utf8");
  await writeFile(layout, originalLayout + "\n.atelier-page {color: #0ff;}\n");
  await assert.rejects(proveDesign({ frontend: root }), /atelier\.css uses a literal color/u);
  await writeFile(layout, originalLayout);
  const splitStylesheet = join(root, "memory.css");
  await writeFile(splitStylesheet, ".atelier-page { color: rgb(0 255 255); }\n");
  await assert.rejects(proveDesign({ frontend: root }), /memory\.css uses a literal color/u);
  await writeFile(splitStylesheet, ".atelier-page { color: var(--tcrn-color-missing); }\n");
  await assert.rejects(proveDesign({ frontend: root }), /memory\.css uses an unpublished token/u);
});

test("every UI label has five nonblank copies with the same named parameters", () => {
  verifyMessages();
  assert.throws(() => verifyMessages({ ...messages, overview: ["Overview"] }), /overview/u);
  assert.throws(() => verifyMessages({ ...messages, metaCount: [...messages.metaCount.slice(0, -1), "éléments"] }), /deep-equal|deepStrictEqual|count/u);
});
