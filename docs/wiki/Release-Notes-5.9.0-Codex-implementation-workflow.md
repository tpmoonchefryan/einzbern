# Codex implementation workflow

- New Codex implementation uses one user-confirmed Economy root that owns dispatch, continuation, integration and independent INIT acceptance. Main and Economy are resolved separately from the current effective category configuration; dispatch a bounded Main child only for a real Main-class decision. Once the native handoff receipt confirms the Economy root accepted the binding, the splitting conversation exits and stops polling. Existing peer receipts remain available for in-flight work.

[Version directory](Release-Notes-5.9.0.md)

Related modules

- [Devin host](Release-Notes-5.9.0-Devin-host.md)
- [Managed AGENTS.md](Release-Notes-5.9.0-Managed-AGENTS.md.md)
