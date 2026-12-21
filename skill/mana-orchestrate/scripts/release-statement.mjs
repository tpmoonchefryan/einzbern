// SPDX-License-Identifier: Apache-2.0

export const origin = "https://sign.tcrn-platform.com";
export const signingPath = "/v1/sign";
export const encoder = new TextEncoder();

const hex = /^[0-9a-f]{64}$/u;
const commit = /^[0-9a-f]{40}$/u;
const fields = ["schemaVersion", "version", "commit", "helperCommit", "lockSha256", "manifestSha256", "engineSha256", "skillSha256"];

// The signer and the offline consumer reconstruct the same bytes. No extension
// fields, path names, or arbitrary payloads are signed under this key.
export function statementBytes(input) {
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      Object.keys(input).length !== fields.length ||
      fields.some(name => !Object.hasOwn(input, name) || typeof input[name] !== "string") ||
      input.schemaVersion !== "tcrn.release-inputs.v1" ||
      !/^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/u.test(input.version) ||
      !commit.test(input.commit) || !commit.test(input.helperCommit) ||
      fields.slice(4).some(name => !hex.test(input[name]))) {
    throw new Error("OFFICIAL_STATEMENT_INVALID");
  }
  return encoder.encode(JSON.stringify(Object.fromEntries(fields.map(name => [name, input[name]]))));
}

export async function audience(statement) {
  const digest = await crypto.subtle.digest("SHA-256", statementBytes(statement));
  return origin + signingPath + "/" + Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, "0")).join("");
}
