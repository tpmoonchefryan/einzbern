# Contributing to Einzbern

Start with a user-visible problem and a small way to reproduce it. For help
choosing a reporting channel, see [Support](SUPPORT.md). Report possible
[vulnerabilities](SECURITY.md) privately. Follow the [code of conduct](CODE_OF_CONDUCT.md)
in issues, reviews and discussions.

## Start from upstream

Fork the repository, clone your fork and configure `upstream` to point to the
original repository. From a clean checkout, record the upstream commit and
create a separate branch.

```sh
git fetch upstream main
git rev-parse FETCH_HEAD
git switch -c my-change FETCH_HEAD
```

Keep your fork's main branch for synchronization. Inspect any divergence before
updating it. Rewriting shared history requires explicit authorization.

Use the Node and pnpm versions pinned in [package.json](package.json).
With dependencies available in the local store, run the following at the root.

```sh
node --version
pnpm --version
pnpm install --offline --frozen-lockfile --ignore-scripts
```

pnpm reads these defaults from [pnpm-workspace.yaml](pnpm-workspace.yaml).
Only intentional dependency acquisition may use `--config.offline=false`.
Keep the lockfile frozen and lifecycle scripts disabled during acquisition.

## Change the source

- **Code.** Follow the [coding guide](specs/coding-style-v1.md). Match nearby
  conventions and make the order of operations clear. Add a focused test that
  demonstrates the behavior. Include `SPDX-License-Identifier: Apache-2.0` in
  source files that accept comments.
- **Documentation.** Follow the [house style](docs/style/house-style.md).
  Edit the [Einzbern](docs/readme/einzbern/) or [Mana Orchestrate](docs/readme/mana-orchestrate/)
  templates. Keep the Simplified Chinese original and four translations in
  sync. Each repository publishes the original at the root and translations
  under `docs/`. The other root guides are in English.
- **Dependencies.** Pin exact versions, check Apache-2.0 compatibility and
  update the offline dependency policy. Pin actions to immutable commits.
  Keep telemetry, unpinned executables and implicit network access out of
  project commands. Preserve the [release digest check](specs/release-trust-v1.md).

Regenerate Einzbern's front pages with `node scripts/render-readme.mjs`.
For skill navigation, shared guide or helper template changes, run `pnpm build`
first, then `node scripts/render-helper-docs.mjs --out <helper-checkout>`.
Use a clean Mana Orchestrate checkout because the renderer overwrites generated
files. Review any extra files it reports before deciding what to keep.

## Check the candidate

Run the affected tests while developing. Review related fixes together and
regenerate affected evidence for the integrated change. Stage only intended
files, then run these checks before committing.

```sh
pnpm format:check
pnpm lint
pnpm typecheck
git diff --cached --check
pnpm privacy:staged
```

Formatting checks text and JSON hygiene. Lint checks syntax and selected
prohibited constructs. Review readability and behavior separately. Inspect the
staged diff and attachments using the [privacy guide](PRIVACY.md).

Commit locally, then run `pnpm verify:p1` on the clean candidate. Keep failures
and blockers visible. Complete all required local checks before publishing.
When independent preflight is required, `pnpm preflight` runs P1 and lessons
in a separate clone with private and sibling settings removed. Avoid repeating
equivalent runs on unchanged inputs. Run any distinct required H1 or
[release checks](docs/versioning/release-policy.md) for that same commit.

## Send the reviewed commit

Push the validated branch to your fork and open a pull request against upstream.
For updates, collect fixes on a staging branch and fast-forward the PR branch
to the tested commit. Recheck upstream before handoff. If it moved, inspect
the difference, integrate it and rerun checks affected by changed inputs.

Fork CI is optional when separately authorized. Check the upstream PR's
`ci-light` and `verify` results and retained artifacts for the exact contributor
commit. Local reports cannot establish a cloud result. Keep branch protection
in place and check main again after merging. Even with identical files, the
merge commit can have different metadata. Both light runs check privacy across
the full history reachable from their respective commits.

See [CI coverage](docs/ci-verification.md) for the limits of each check. For
host claims, consult the [capability manifest](docs/verification/host/capability-manifest.json).
Parsing registered hook files cannot establish that a host fired them. Preserve
the [superseded Claude Code receipt](docs/verification/host/claude-code.json)
for release provenance. It carries no current claim or freshness requirement.
