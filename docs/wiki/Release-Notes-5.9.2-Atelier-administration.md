# Atelier administration

- Keep rule reordering consistent across refreshes, failed writes, and concurrent changes. Read the resulting order back from the engine and preserve the returned conflict or retry state.
- Keep new model categories in the draft until the user saves. Scope variables, model preferences, and settings to the project, library, or device identified by the engine, and display their persisted values after a write.

[Version directory](Release-Notes-5.9.2.md)

Related modules

- [Atelier navigation and design](Release-Notes-5.9.2-Atelier-navigation-and-design.md)
- [Atelier project and memory workflows](Release-Notes-5.9.2-Atelier-project-and-memory-workflows.md)
- [Release verification](Release-Notes-5.9.2-Release-verification.md)
