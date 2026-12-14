## What changes for users?

Describe the problem, the previous result and the new result. Link a public
issue if available. Identify any change to commands, output or compatibility.

## How did you check it?

Give the smallest example a reviewer can run. List the commands and results
for this commit, including failures, skipped checks and blockers. Remove
private data from all examples and output.

- [ ] I ran the affected tests and checked the generated files.
- [ ] I ran `pnpm privacy:staged` before committing.
- [ ] I ran `pnpm verify:p1` on the clean candidate and it passed.

## Trust and privacy

- [ ] The change adds no telemetry or implicit network access.
- [ ] Dependencies use exact versions and executable actions use immutable pins.
- [ ] Dependency lifecycle scripts remain disabled or have an accepted exception.
- [ ] The diff and attachments exclude private paths, credentials, runtime state and private control records.
- [ ] Release admission still checks the install-tree digest.
