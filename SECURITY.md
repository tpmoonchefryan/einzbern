# Security policy

## Report a vulnerability privately

In this repository on GitHub, open **Security → Report a vulnerability**.
Use the private security advisory form. Keep exploit details, personal data
and secrets out of public issues, discussions and pull requests.

Include the affected release or commit, the impact, and the smallest example
that shows the problem. Replace real credentials and project data with invented
values. See [Privacy](PRIVACY.md) for what to leave out of attachments.

Maintainers acknowledge complete reports as capacity permits. There is no
guaranteed response time. For ordinary defects, see [Support](SUPPORT.md).

## Which versions receive fixes?

Fixes target the current default branch and the latest tagged release.
Earlier minor releases and prerelease candidates have no separate maintenance
line. For the 0.x series, upgrade to the latest minor to receive fixes.

A release qualifies for support only after separate acceptance and verification
that its unpacked tree matches the declared install-tree digest. If the digest
differs, stop installation and report the discrepancy privately.

## Supply chain

Dependency lifecycle scripts stay disabled. CI actions use immutable commit
identifiers.

Check the downloaded archive against the accompanying SHA-256 file. The
installer also compares the unpacked installation tree with its declared
digest. These checks detect differences in the bytes. They do not authenticate
the publisher. The release process produces no signature or provenance
statement. See the [release trust contract](specs/release-trust-v1.md).
