// SPDX-License-Identifier: Apache-2.0
export function verifyOfficial(bytes: Buffer, kind: "engine" | "skill" | "manifest", digest: string, version?: string | null): {
  version: string;
  commit: string;
  helperCommit: string;
  lockSha256: string;
  manifestSha256: string;
  engineSha256: string;
  skillSha256: string;
};
