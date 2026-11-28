# Managed AGENTS.md

- Each library can select one registered directory on this device to hold its managed AGENTS.md. A managed write to another root of that library returns `MANAGED_SECTION_OUTPUT_UNREGISTERED`. Variable changes there still commit to the library. The device registry stores the selection, and older `agents.projectRoot` values are read for the library that owns the registered path.
- Fresh setup, update and repair accept `--project-root <dir>`. With no existing selection, setup uses the sole eligible registered root, or the current project on a fresh installation with no registered roots. If the current library has several eligible roots, setup asks once and reuses the answer on later runs.
- Unregistering or uninstalling the selected root invalidates the selection. Setup only offers eligible registered roots for the next selection.

[Version directory](Release-Notes-5.9.0.md)

Related modules

- [Codex implementation workflow](Release-Notes-5.9.0-Codex-implementation-workflow.md)
- [Devin host](Release-Notes-5.9.0-Devin-host.md)
