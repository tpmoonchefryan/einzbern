# Offline Sigstore verifier

The bootstrap installer contains a generated block delimited by
`// BEGIN GENERATED SIGSTORE` and `// END GENERATED SIGSTORE`. The block
has no runtime npm dependencies. Its verifier authenticates a v0.3 Sigstore
DSSE envelope and returns its statement and signer identity. A successful
cryptographic check alone never authorizes an install. The calling policy
must enforce the expected signer, predicate, source and artifact bindings.

## Reproducible maintenance build

Use Node 24.16.0, npm and a new, trusted, empty directory outside the
repository. Run from the engine repository root. This is an explicit
maintainer operation, separate from building or installing the product.
The npm step requires access to registry.npmjs.org or a complete verified
npm cache. Only the build machine needs these tools.

```sh
node scripts/signing/vendor/build.mjs prepare "$TOOLS"
npm --prefix "$TOOLS" ci --ignore-scripts --no-audit --no-fund
node scripts/signing/vendor/build.mjs build "$TOOLS" "$TOOLS/inline.js"
```

The prepare step reconstructs a private npm project from the reviewed npm
lock in `inputs.json`. The lock includes integrity hashes for the packages
and platform-specific esbuild binaries. Use the native optional dependency
for the build platform. No lifecycle scripts are needed. The builder refuses
to overwrite its output. Compare the result byte-for-byte with the installer
block, including both markers and the final LF. Review changes to the lock,
source, roots and generated block together. Rebuild independently, verify
the public-log and timestamp paths with real attestations and negative
cases, and regenerate the Mana Orchestrate distribution from the reviewed
engine revision. Do not hand-edit the generated JavaScript.

## Trust root provenance and rotation

The snapshot in `roots.jsonl` contains the Sigstore Public Good root first
and the GitHub root second. The original SHA-256 pinned in the builder is
`b751601b8a079b8cbacff365715fa4f4dd769f90aed105cf517debc3903fcd91`.
The JSONL format is the output of `gh attestation trusted-root`. Runtime
verification uses the embedded snapshot only. It never reads roots from
the package being installed or from the network.

For a planned rotation, retrieve fresh roots on independently trusted
machines using the trusted-root command and validated upstream TUF
metadata. Check root identities, order, validity intervals, log IDs, key
changes and issuer announcements. Review the new digest separately from
the downloaded data. Retain uncompromised historical keys only for their
authorized issuance intervals. The public Actions policy requires the
public log and SCT. The GitHub release policy requires a GitHub timestamp
and a separate release identity. Never substitute one for the other.

For a compromised anchor, suspend affected approvals and distribution,
withdraw affected roots, invalidate related evidence and reissue the
verifier via an independently authenticated channel before resuming.
An offline copy cannot learn about revocation automatically. Quarantine
older installers and reassess previous approvals against the updated
policy. Routine tool upgrades follow the same review and regeneration
process, including license review and new integrity pins.

## Third-party attribution

The generated installer block includes the following Sigstore JavaScript
packages, bundled and minified with local policy adapters and trust roots.
Copyright 2023, 2025, 2026 The Sigstore Authors. Licensed under
[Apache License 2.0](../../../LICENSE). The source distributions and their
integrity hashes are recorded in `inputs.json`.

| Package | Version | License |
| --- | --- | --- |
| @sigstore/verify | 4.1.5 | Apache-2.0 |
| @sigstore/core | 4.0.2 | Apache-2.0 |
| @sigstore/bundle | 5.0.1 | Apache-2.0 |
| @sigstore/protobuf-specs | 0.5.2 | Apache-2.0 |

The build tool esbuild 0.28.2 is distributed under the MIT license.
Its executable is not part of the installer.
