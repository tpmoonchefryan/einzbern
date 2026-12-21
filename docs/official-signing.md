# Official release signing

The optional service identifies an official pair of Einzbern and Mana Orchestrate builds.
Local builds, forks, pull requests, P1 and P8 require no Cloudflare account, signing
permission, service access or private key. A fork can ship its own verifier and key under
a different identity. Existing tree, archive and lockfile checks still apply.

## Release process

An explicit release decision is still required. The release operator publishes the
two matching tags and the usual engine package and checksum. Keep that commit at the
head of the engine main branch until signing finishes. For stable versions after
5.11.0, the official installation path remains closed until the signature is attached.
Do not announce an official release until both the installed bytes and signature pass.

Run the engine repository's [Official release signatures](../.github/workflows/official-signing.yml)
workflow manually on main. The default run leaves only workflow artifacts. Selecting
`attach` permits adding the signature and canonical skill archive to the existing
engine release. It never replaces an existing asset. Use the same input artifact and
signature from a single run. The dependency store is retained as a separate workflow
artifact. Retain it with its matching signature for as long as you need reproducibility.

The input job has read-only access. It checks the release tag, checks every generated
helper file against the recorded engine commit, fetches the locked dependency set into
a new directory, and rebuilds the release offline. A byte mismatch with the published
archive stops the job. The signing job has a separate GitHub-hosted runner. Configure
the `official-signing` GitHub environment for main only and protect the workflow and
its input code through review. The service checks the initiating owner and repository
IDs, environment, job identity, workflow path, main ref, commit, time limits and the
audience bound to the complete record against GitHub's signing keys. Pull requests,
reusable jobs from other workflows and self-hosted jobs have no signing grant.

## Offline verification

Use a previously trusted copy of the helper or engine checkout. A public key supplied
by an incoming archive cannot establish its own authenticity. The official receipt
covers the version, two Git commits and SHA-256 values of the frozen lock, dependency
manifest, engine archive and canonical helper archive. It does not certify code quality.

From the root of a trusted checkout with artifact paths set in the environment, run

```sh
scripts=skill/mana-orchestrate/scripts
node "$scripts/verify-official.mjs" engine "$engine" "$receipt" "$version"
node "$scripts/verify-official.mjs" skill "$helper" "$receipt" "$version"
node "$scripts/verify-official.mjs" manifest "$dependencies/dependency-materialization.json" "$receipt" "$version"
```

Keep the engine archive, its usual `.sha256` and its `.sig.json` in one directory.
Pass the full `.tar.gz.sig.json` path to `install.mjs --archive` or
`setup --mode update --archive` to require the receipt. Both verify the bytes before
installation. A local archive path also checks its sidecar when present and permits
a community build when absent. Pin a version if a specific release is required.
A signed older version remains a signed older version. The protocol provides no
automatic freshness guarantee. Legacy installations remain digest-only.

The pinned pnpm also needs its own record that the locked packages met its release
age policy. A fresh fetch retains the real verification result in
`store/verification/lockfile-verified.jsonl` without local paths or filesystem
identifiers. The materialization covers this file, and pnpm checks the lock hash
and policy before reuse. Do not transfer an operator's shared cache or disable
age verification. Regenerate older input sets without this record at the producer.

For isolated P1 set `TCRN_DEPENDENCY_MATERIALIZATION_ROOT` to the absolute unpacked
dependency directory and `TCRN_DEPENDENCY_SIGNED_RECEIPT` to the absolute signature
file. P1 verifies the actual store against the manifest. An explicitly supplied
independent producer digest must agree. A matching lock may serve a later source
checkout. This establishes the dependency provenance only. From a clean source tree
without installed modules, start with `node scripts/isolated-proof.mjs` to avoid
pnpm auto-installing before materialization.

## Service operations

The dedicated Cloudflare Worker runs [the handler](../scripts/signing/worker.mjs) with
[the statement encoder](../skill/mana-orchestrate/scripts/release-statement.mjs).
Keep the module paths intact. The private P-256 key is the Worker secret
`SIGNING_PKCS8`. The public bindings are `KEY_ID` and `PUBLIC_SPKI`. Preserve all
three during ordinary deployments. Disable previews and workers.dev. Only the
production custom domain is admitted. Keep request headers, authorization values
and request bodies out of logging.

- `GET https://sign.tcrn-platform.com/healthz` reports readiness.
- `GET https://sign.tcrn-platform.com/v1/public-key` returns a public key and a
  fixed-domain possession proof. Compare against the independently pinned key.
- `POST https://sign.tcrn-platform.com/v1/sign` accepts one authorized release record.
  Retrying that exact record cannot authorize changes to any field.

For planned rotation, generate a new key in the protected signing environment.
Ship the new public pin alongside existing trusted pins through the current trusted
release process before switching the service. Confirm the new possession proof.
For suspected compromise, disable signing first, remove the compromised pin in a
trusted recovery build, review affected versions and redistribute trusted verifiers.
Offline copies learn revocations only when their pins are updated. Never fetch and
automatically trust a replacement public key.
