// SPDX-License-Identifier: Apache-2.0
export const OFFICIAL_RECEIPT_BYTES: number;
export function requiresOfficialSignature(version: string): boolean;
export function verifyOfficial(bytes: Buffer, kind: "engine" | "skill" | "manifest" | "dependencies", digest: string, version?: string | null): {
  version: string;
  commit: string;
  helperCommit: string;
  lockSha256: string;
  manifestSha256: string;
  engineSha256: string;
  skillSha256: string;
  installTreeDigest: string;
  dependenciesSha256: string;
};
