# Work status and handoff

- Check `closureReady` separately from the recorded work status. A validated
  item can still have open children. After closing an item, read back `done`
  to confirm the change.
- Host integrations can read work associated with the current session and
  surface unfinished items. Automatic reminders and a visible sidebar depend
  on support in the client. Installing the skill alone does not add a sidebar.

[Version directory](Release-Notes-5.10.0.md)

Related modules

- [Getting started and documentation](Release-Notes-5.10.0-Getting-started-and-documentation.md)
- [User controls and host guidance](Release-Notes-5.10.0-User-controls-and-host-guidance.md)
- [Dependency security](Release-Notes-5.10.0-Dependency-security.md)
- [Portal library selection](Release-Notes-5.10.0-Portal-library-selection.md)
- [Local test runs and resource limits](Release-Notes-5.10.0-Local-test-runs-and-resource-limits.md)
- [Upgrade and recovery](Release-Notes-5.10.0-Upgrade-and-recovery.md)
