# Versioning Policy

The release badge in [README.md](../../README.md) displays the version from
`package.json`. The [release policy](release-policy.md) describes when it
can change.

Accepted releases use Semantic Versioning; in the 0.x range the public API may still
change between minor versions. Every approved public release advances to a unique
package version and tag in both repositories. There is still no supported AOS
release. Schemas and trust contracts use explicit versioned identifiers independent
of package versions and may remain unchanged when the package version advances.

Compatibility or trust semantics may not change under an existing schema
identifier. Release trust is the install-tree digest a publisher states for each
release (`specs/release-trust-v1.md`); the former signed sequence and trust-root
version are retired. The release gates check that every place a release names its
package version agrees, and carry no signing, provenance or trust-archive step
(TCRN-CROSS-STORY-488 R3).
