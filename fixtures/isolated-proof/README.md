# Isolated P1 proof fixture

Before running `pnpm verify:isolated`, configure both inputs:

- Set `TCRN_DEPENDENCY_MATERIALIZATION_ROOT` to the external directory containing
  the manifest and store.
- Set `TCRN_DEPENDENCY_MANIFEST_SHA256` to the 64 lowercase hexadecimal digits
  from the approved producer's `manifestSha256` receipt for that exact artifact.
  The same variable is required for CLI modes `verify` and `populate`.

During an authorized acquisition, the trusted producer runs
`node scripts/dependency-materialization.mjs --mode fetch --materialization <empty-directory> --allow-network-fetch`
and records the JSON receipt in protected configuration separate from artifact
storage. Only the trusted producer should be able to update the expected digest.
Never calculate it from an incoming manifest or use a receipt bundled with the
download. If the receipt is missing, obtain it from the trusted producer or
repeat the approved acquisition. A digest mismatch stops import before copying.

The manifest binds every frozen lock
identity/integrity and the exact pnpm-store file inventory. The proof validates
that manifest, copies it to a newly absent dedicated store, then creates a
disposable local clone with copied objects, no alternates or hardlinks, the
exact current commit and tree, and the canonical origin URL retained without
contacting it. It removes clone-only tracking refs, installs only from that
dedicated store using `--offline --frozen-lockfile --ignore-scripts`, runs the
full P1 command with the pinned Node/pnpm pair and Node process network guard,
verifies every declared P1 evidence path, writes one ignored receipt to
`dist/evidence/p1/isolated.json`, and deletes the disposable checkout.

The disposable checkout is clean and exclusive. The full command holds one
atomic repository-local output lock shared by reset and write operations. It
rejects pre-existing redirection but does not claim protection against an
external attacker concurrently replacing parent components in the checkout.

The command never stages or edits the accepted source basis. It is not an
operating-system network sandbox and it does not run a fresh external advisory
or Codex Security scan. Its deterministic privacy scanner is not general DLP.

## Official release receipt

For a signed distribution, set TCRN_DEPENDENCY_SIGNED_RECEIPT to the absolute path
of its detached signature. This can supply the trusted manifest digest. When the
independent producer digest is also provided both must agree. See the
[release signing guide](../../docs/official-signing.md) for verification and scope.
