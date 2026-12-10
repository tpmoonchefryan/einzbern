# Testing Atelier

Build the engine and run the maintained Portal suite.

```sh
pnpm run --silent build
pnpm run --silent verify:portal
```

The suite checks the offline frontend assets and copy, serves the normal route in an isolated library, and exercises the HTTP API. The release archive test checks the shipped paths and exact bytes.

For visual review, open the normal Portal route. Load its declared fonts before capturing. Use the approved desktop viewport and a device scale factor of two for image captures. Check pointer selection, keyboard focus, light and dark themes, and every approved page state separately. Record the browser capture and any difference from the Penpot reference before requesting visual acceptance.
