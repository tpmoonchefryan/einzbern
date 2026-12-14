# Upgrade and recovery

- Before rolling back to an engine without the user switch, re-enable Einzbern.
  If you set `execution.ignoreTiers`, remove that key with the current engine
  before downgrading using `machine-settings-remove --key execution.ignoreTiers
  --at <UTC>`.
- Keep Einzbern and Mana Orchestrate on the same version. Back up local
  customizations before upgrading. If setup reports a conflict, review the
  managed section before retrying. To restore the prior engine, use
  `setup --mode update --rollback true` with `--project <path> --at <UTC>`.
  Review the plan, apply it with `--yes true`, then verify
  the active version with `engine-list`.
- These scheduling changes require no increase to device limits. Browser
  cleanup on Linux can briefly wait for pending CLI writes when process
  information is available. Other platforms keep the portable cleanup path.

[Version directory](Release-Notes-5.10.0.md)

Related modules

- [Getting started and documentation](Release-Notes-5.10.0-Getting-started-and-documentation.md)
- [User controls and host guidance](Release-Notes-5.10.0-User-controls-and-host-guidance.md)
- [Work status and handoff](Release-Notes-5.10.0-Work-status-and-handoff.md)
- [Dependency security](Release-Notes-5.10.0-Dependency-security.md)
- [Portal library selection](Release-Notes-5.10.0-Portal-library-selection.md)
- [Local test runs and resource limits](Release-Notes-5.10.0-Local-test-runs-and-resource-limits.md)
