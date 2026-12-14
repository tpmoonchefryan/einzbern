# Privacy

## Before sharing a report

Reproduce the problem with invented data. Copy just the command and the
relevant error, then inspect the text, screenshots, filenames and attachments.
Keep credentials, personal data, raw email addresses, machine-specific paths,
private control records, runtime state, customer or source exports and
conversation identifiers out of reports, source and release archives.

If you suspect an exposure, use the [private reporting channel](SECURITY.md).
For an ordinary defect, follow [Support](SUPPORT.md).

## Where network access is possible

Einzbern includes no telemetry client. During P1 verification, project commands
use a Node process network guard, an exact child-process allowlist, offline
package-manager defaults and static checks for network-capable imports and
tools. These controls operate inside the toolchain. Operating-system network
isolation requires a separate sandbox.

CI action startup and explicitly enabled dependency acquisition can use the
network. Acquisition keeps the lockfile frozen. Future networked features
require explicit opt-in, documented data flow, a retention policy and separate
acceptance.

## What contributors can check

Run `pnpm privacy:staged` on intended changes before committing. By default,
`pnpm verify:privacy` checks tracked filenames and contents, the origin and ref
metadata, the source archive when present, and Git objects and recursive paths
reachable from HEAD. This scope does not certify unrelated historical tags.
The [light CI checks](docs/ci-verification.md) require both the source archive
and full HEAD history. An incremental history check cannot establish that result.

The scanner uses focused deterministic patterns. Review the material yourself.
Fresh advisory checks and Codex Security scans are separate. Unreadable inputs
fail verification. Source files must be regular files with one link. Generated
output requires a validated real `dist` directory and an exclusive output
session in a clean checkout. Existing redirects fail verification. P1 assumes
no hostile concurrent changes to the workspace.

## Narrow exceptions for public metadata

The public repository URL, public hosting usernames and matching GitHub
noreply addresses are permitted where Git commit or annotated-tag metadata
requires them. Public visibility alone gives no permission to include them in
source, filenames, archives or commit messages.

The scanner recognizes two reviewed, digest-pinned repository root addresses
and canonical HTTPS GitHub Actions run links for this public engine repository.
A run link must match the complete literal
`https://github.com/<reviewed-owner>/einzbern/actions/runs/<positive-decimal-id>`
with whitespace, quotes, backticks or Markdown or HTML brackets as delimiters.
Other owners, repositories, private hosts, user information, ports, queries,
fragments, extra paths, encodings, escapes and noncanonical IDs are excluded.

Only the owner detector substitutes the exact owner occurrence before
normalization. Other detectors see the original bytes. Adjacent text, filenames,
archive headers and historical paths remain subject to scanning.

P2 allows the literal
`.context/platform/workflow-v3-capabilities/p3-local-work-graph.accepted.json`
only to specify the contract. P2 verification rejects the actual marker.
Sibling control paths and embedded control data remain prohibited.

## Release contents

The local P8 candidate contains seven files. The GitHub Release for Einzbern
includes the engine archive (`.tar.gz`) and its SHA-256 checksum file
(`.tar.gz.sha256`). The other five files are the source archive, the software
bill of materials, the release manifest, the bundle checksums and the release
notes. Keep local test keys outside the checkout and out of every artifact.
