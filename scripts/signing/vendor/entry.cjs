// SPDX-License-Identifier: Apache-2.0
"use strict";

const { Verifier, toSignedEntity, toTrustMaterial } = require("@sigstore/verify");
const { bundleFromJSON } = require("@sigstore/bundle");
const { TrustedRoot } = require("@sigstore/protobuf-specs");
const roots = require("./roots.json");
const material = index => toTrustMaterial(TrustedRoot.fromJSON(roots[index]));
const verifiers = {
  actions: new Verifier(material(0), { ctlogThreshold: 1, tlogThreshold: 1, timestampThreshold: 1 }),
  release: new Verifier(material(1), { ctlogThreshold: 0, tlogThreshold: 0, timestampThreshold: 1 }),
};

// Authenticate DSSE before parsing the statement. The caller must then match
// the identity, predicate and subjects against its expected release context.
module.exports = function verifyBundle(bundle, mode) {
  if ((mode !== "actions" && mode !== "release") ||
      bundle?.mediaType !== "application/vnd.dev.sigstore.bundle.v0.3+json" ||
      !bundle.verificationMaterial?.certificate?.rawBytes ||
      bundle.dsseEnvelope?.payloadType !== "application/vnd.in-toto+json" ||
      bundle.dsseEnvelope.signatures?.length !== 1 || bundle.messageSignature !== undefined) {
    throw new Error("SIGSTORE_BUNDLE_INVALID");
  }
  const input = bundleFromJSON(bundle);
  const entity = toSignedEntity(input);
  if (mode === "release") {
    if (entity.tlogEntries.length !== 0 || entity.timestamps.length !== 1 ||
        entity.timestamps[0].$case !== "timestamp-authority") throw new Error("SIGSTORE_RELEASE_TIMESTAMP_REQUIRED");
  } else if (!entity.tlogEntries.length || !entity.timestamps.some(t => t.$case === "transparency-log")) {
    throw new Error("SIGSTORE_PUBLIC_LOG_REQUIRED");
  }
  const { identity } = verifiers[mode].verify(entity);
  const statement = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(input.content.dsseEnvelope.payload));
  if (!identity?.subjectAlternativeName || statement?._type !== "https://in-toto.io/Statement/v1") {
    throw new Error("SIGSTORE_STATEMENT_INVALID");
  }
  return { identity, statement };
};
