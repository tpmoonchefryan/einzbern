// SPDX-License-Identifier: Apache-2.0
import "./helpers/device-home.mjs";
import assert from "node:assert/strict";
import { open } from "node:fs/promises";
import test from "node:test";
import { gzipSync, deflateSync } from "node:zlib";
import { decodeBounded, readLimited } from "../dist/build/packages/core/src/bounded-decode.js";

for (const [format, encode] of [["gzip", gzipSync], ["deflate", deflateSync]]) {
  test(format + " decoding enforces the inclusive output ceiling", async () => {
    const bytes = Buffer.from("test");
    assert.deepEqual(await decodeBounded(encode(bytes), format, 4), bytes);
    await assert.rejects(decodeBounded(encode(bytes), format, 3), { code: "ERR_BUFFER_TOO_LARGE" });
    await assert.rejects(decodeBounded(Buffer.from("bad"), format, 4));
  });
}

test("input reads enforce the byte ceiling independently of stat", async () => {
  const file = await open(new URL(import.meta.url), "r");
  try {
    await assert.rejects(readLimited(file, 4), RangeError);
  } finally {
    await file.close();
  }
});

test("928: concatenated gzip members share one output budget and failure leaves later decoding usable", async () => {
  const member = gzipSync("test");
  const archive = Buffer.concat([member, member]);
  await assert.rejects(decodeBounded(archive, "gzip", 7), { code: "ERR_BUFFER_TOO_LARGE" });
  assert.deepEqual(await decodeBounded(archive, "gzip", 8), Buffer.from("testtest"));
});
