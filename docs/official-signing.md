# Official release verification

A community build needs Node and the locked build inputs. It needs no account,
issuer service, signing key or release permission. The engine generates the
helper. The helper records its engine commit in `.github/engine-source.json`.
Keep that checkout and the package version aligned before preparing a release.

## Install and update

For a new official version, keep the three matching files together. For
example, a version X.Y.Z has the following files.

- `einzbern-X.Y.Z.tar.gz`
- `einzbern-X.Y.Z.tar.gz.sha256`
- `einzbern-X.Y.Z.tar.gz.sig.json`

Use the trusted helper's `install.mjs --archive <absolute archive path>` or
`setup --mode update --archive <absolute archive path>` with the other required
setup options. Naming the full proof path explicitly always requires the proof,
including during apply. Local verification uses the embedded Sigstore verifier,
Node built-ins and pinned roots. No network, login, gh or separate verification
tool is needed. For an online bootstrap, `install.mjs --version X.Y.Z` downloads
the files. An explicit SHA-256 never disables official verification.

Releases through 5.11.0 predate this proof format. Their historical digest
checks still apply. To install a community build of a newer version locally,
use an explicit `.community.tar.gz` file and its matching `.sha256` file.
Only use that route for a build you trust independently. Do not rename an
official artifact to suppress verification. A present but invalid proof is
always an error. An unpacked local source directory is a trusted local build
input, never a verified official download. Integrity and install-tree checks
remain mandatory. A proof failure must leave the current installation intact.

## Check dependencies offline

Before unpacking the store, run
`node <trusted-skill>/scripts/verify-official.mjs dependencies dependencies.tar.gz <receipt> <version>`.
Use the matching engine `.tar.gz.sig.json` file as the receipt. Verify the skill
archive with the same command and the `skill` argument. Stop on any error.
Extract the authenticated store into an empty isolated directory. Set
`TCRN_DEPENDENCY_SIGNED_RECEIPT` to the absolute receipt path and
`TCRN_DEPENDENCY_MATERIALIZATION_ROOT` to that directory. From the exact
clean source checkout run `node scripts/isolated-proof.mjs`. It checks
the origin, commit, package version, lock, manifest and each stored file
before using the frozen dependencies.

## Publish in two phases

Use `node scripts/release.mjs generate` with an external receipt. Keep the
receipt unchanged. Commit the generated E files first. From that commit run
`node scripts/render-helper-docs.mjs --out <M> --version <version>` again.
Only the source commit in `.github/engine-source.json` should change between
renders. Apply the recorded removals and commit the generated M files.
Run `node scripts/release.mjs finish` with the original receipt, then
`node scripts/verify-helper-generated.mjs --helper <M>` before preparing tags.

1. Protect main against deletion and force pushes. Prevent movement and deletion
   of version tags. Limit the three GitHub environments to the main branch
   and disable administrator bypass. The sole maintainer approves the
   official-publication deployment on GitHub after reviewing the two commits
   and all five digests. Allow that maintainer to approve their own dispatch.
   The signing and draft review jobs have no release write access.
   Enable immutable releases on both repositories before staging.
2. Prepare matching annotated tags pointing to the selected E and M commits.
   The E release draft initially contains the exact rebuilt engine archive
   and checksum. The M draft starts empty. The ordinary release plan stops at
   drafts. Never use it to append assets to a published release.
3. The owner dispatches [the protected workflow](../.github/workflows/official-signing.yml)
   on the selected main commit. It checks both repositories, tag object IDs,
   peeled commits, the M source pointer, the frozen store and generated files.
   The build outputs two archives, the dependency manifest, a compressed
   store and the exact UTF-8 bytes of `release-inputs.json`. This joint
   statement binds the release version and tag, source and repository IDs,
   lock, manifest, install tree and archive digests. No proof hashes itself.
4. Only the attest job receives OIDC and attestations write permission.
   The five artifact digests form a single public GitHub Actions provenance
   attestation. The signed subjects must match exactly. The policy requires
   the public transparency log, certificate transparency, GitHub OIDC issuer,
   exact workflow and branch, hosted runner, dispatch event, run, owner,
   repository and source commit. An identity from a fork, another workflow,
   a pull request or a different root fails. Public logs can expose metadata.
   Keep private evidence and unpublished reports out of all release inputs.
5. The review and approval jobs verify the signed inputs again. Only the
   approval job waits for the designated maintainer. A rerun would share
   its approval history with earlier attempts, so always start a fresh dispatch.
   Once the workflow succeeds, use a clean checkout of the signed engine commit
   and an empty directory outside both repositories. Set RUN to the approved
   run ID and PACKAGES to that directory. Use the maintainer's existing local
   GitHub CLI login. No cross-repository credential is uploaded to Actions.

   ~~~sh
   gh run download "$RUN" --repo tpmoonchefryan/einzbern --name signed-inputs --dir "$PACKAGES"
   node scripts/signing/release.mjs stage "$PACKAGES" "$RUN"
   node scripts/signing/release.mjs publish "$PACKAGES" "$RUN"
   ~~~

   Both local steps require the successful workflow run, exact signed invocation,
   protected branch heads, matching tags, immutable release settings and the
   maintainer's review for the publication environment. Both drafts are checked
   before publication. The helper is locked first, then the engine.
6. GitHub generates the immutable release proof only at publication. Check
   each published inventory, tag object and Release proof separately. The
   release signer is `https://dotcom.releases.github.com` with the dedicated
   GitHub authority and an RFC 3161 timestamp. An Actions certificate cannot
   stand in for this proof. If either publication or verification fails,
   stop distribution, retain the receipts and investigate the actual state of
   both repositories. Never rewrite a locked release. Correct errors in a new
   reviewed version.

## Offline inputs and trust maintenance

For a frozen dependency import, use the [isolated proof instructions](../fixtures/isolated-proof/README.md).
The signed path checks the exact E commit, repository, version and lock before
copying any store entries. An independent producer pin, if supplied, must agree.

Follow the [reproducible verifier build](../scripts/signing/vendor/README.md).
The application never accepts a root from an incoming proof or archive.
Update roots from independently authenticated GitHub and Sigstore trust
metadata. Review root fingerprints, validity intervals, authorities, log IDs
and changes against the previous pinned inventory. Independently reproduce
the embed, verify historical samples and negative cases offline, then
distribute the reviewed installer through a trusted channel. For compromise
or revocation, suspend publication and affected imports, remove the affected
authority or signer from policy, rebuild and redistribute the verifier and
recheck cached artifacts. Disconnected clients need the updated trusted
verifier before resuming. Offline validation cannot learn about later
revocations automatically.

See [GitHub artifact attestations](https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations)
and [immutable releases](https://docs.github.com/en/code-security/concepts/supply-chain-security/immutable-releases).
