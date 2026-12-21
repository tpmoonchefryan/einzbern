#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { lstat, readFile } from "node:fs/promises";
import { OFFICIAL_RECEIPT_BYTES, verifyOfficial } from "./install.mjs";

try {
  const [kind, file, receipt, version, ...extra] = process.argv.slice(2);
  if (extra.length || !file || !receipt || !["engine", "skill", "manifest", "dependencies"].includes(kind)) {
    throw new Error("usage: verify-official.mjs <engine|skill|manifest|dependencies> <artifact> <receipt> [version]");
  }
  const info = await lstat(receipt);
  if (!info.isFile() || info.size > OFFICIAL_RECEIPT_BYTES || !(await lstat(file)).isFile()) throw new Error("OFFICIAL_FILE_INVALID");
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  const digest = hash.digest("hex");
  const statement = verifyOfficial(await readFile(receipt), kind, digest, version ?? null);
  console.log(JSON.stringify({ ok: true, kind, digest, version: statement.version, commit: statement.commit, helperCommit: statement.helperCommit }));
} catch (error) {
  console.error(JSON.stringify({ ok: false, error: error.reasonCode ?? error.code ?? error.message }));
  process.exitCode = 1;
}
