// SPDX-License-Identifier: Apache-2.0
import { open, type FileHandle } from "node:fs/promises";
import { promisify } from "node:util";
import { gunzip, inflate } from "node:zlib";

const unzipTar = promisify(gunzip);
const inflateBlob = promisify(inflate);
export const DECODED_BYTES_MAX = 256 * 1024 * 1024;
export const COMPRESSED_BYTES_MAX = 260 * 1024 * 1024;

// Limit zlib's output during decoding, including concatenated gzip members.
export async function decodeBounded(bytes: Buffer, format: "gzip" | "deflate", maximum = DECODED_BYTES_MAX): Promise<Buffer> {
  const decode = format === "gzip" ? unzipTar : inflateBlob;
  return decode(bytes, { maxOutputLength: maximum });
}

// The file may grow after stat. Limit reads independently and probe one extra byte.
export async function readLimited(handle: FileHandle, maximum: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  while (size <= maximum) {
    const buffer = Buffer.allocUnsafe(Math.min(65536, maximum - size + 1));
    const { bytesRead } = await handle.read(buffer);
    if (!bytesRead) return Buffer.concat(chunks, size);
    size += bytesRead;
    chunks.push(buffer.subarray(0, bytesRead));
  }
  throw new RangeError("file exceeds byte ceiling");
}

export async function readBoundedFile(path: string, maximum: number): Promise<Buffer> {
  const handle = await open(path, "r");
  try {
    const stats = await handle.stat();
    if (!stats.isFile() || stats.size > maximum) throw new RangeError("expected a regular file within byte ceiling");
    return await readLimited(handle, maximum);
  } finally {
    await handle.close();
  }
}
