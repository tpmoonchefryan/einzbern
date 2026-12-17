### Recovery

Stop writers and synchronization. Retain the entire current library and
verify its newest events with the matching engine. Restore the pre-upgrade
backup in another directory and check it with the earlier engine. Reconcile
later events with a supporting reader before resuming shared use. Never
lower a format number manually or overwrite the upgraded copy.

Use the packaged `scripts/isolated-maintenance.mjs` for offline rehearsal.
Inspect the backup with `previewMaintenance`. Only a new private copy can
receive rehearsal receipts. Keep the copy, its dedicated device directory
and both control files together for recovery. A rehearsal cannot establish
that a real writer has stopped or that its access has been revoked.

[Version directory](Release-Notes-5.11.0.md)

Related modules

- [Governance](Release-Notes-5.11.0-Governance.md)
- [Closing work across projects](Release-Notes-5.11.0-Closing-work-across-projects.md)
- [Before enabling project targets](Release-Notes-5.11.0-Before-enabling-project-targets.md)
- [Optional DeepSeek Harness integration](Release-Notes-5.11.0-Optional-DeepSeek-Harness-integration.md)
