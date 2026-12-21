# Atelier

Atelier is Einzbern's local frontend for work, decisions, knowledge, configuration, and device status.

```sh
node portal/portal.mjs --library <registered-library>
```

The server requires `TCRN_PORTAL_ACTOR` and listens on loopback. Open the private URL printed at startup within five minutes. Its fragment contains a single-use key. Keep startup output private and omit the fragment from logs and bug reports. Reload the authorized tab to resume work. Restart Atelier for a new link or to revoke the session. The browser must allow session storage. Omit the library to use the registration for the working directory or the configured default. `--port 0` selects a free port.

The top band opens Overview, Work, Minutes, Knowledge, and the Work practices and System groups. Project selection scopes reads and writes. Projects and libraries manages the device's registrations. A mutation uses the existing engine API and shows the resulting receipt. A rejected write or an unknown response remains visible for inspection.

The frontend lives in `atelier/`. It consumes the published TCRN Design System components, tokens, and font bytes recorded in `atelier/ds/authority.json`. The release serves these assets locally. The browser performs an external request only when a person explicitly requests a design authority lookup in Settings.

```sh
node portal/scripts/vendor-atelier-design.mjs <design-system-checkout>
pnpm run --silent verify:portal
```

The vendoring command builds from the recorded Production commit using the design system's locked toolchain. The Portal checks validate the distribution and API. Visual review compares the running pages against the approved Penpot boards at the specified viewport, including loading, empty and failure states, controls, focus, and both themes.
