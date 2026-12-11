// SPDX-License-Identifier: Apache-2.0
// Reproduce Atelier's offline distribution from the immutable Production source.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { officialStorybookIndex } from "../atelier/authority-reader.mjs";

const authority = Object.freeze({
  commit: "ca4e98d8eea401e9175913ab10d2444567ec3cff",
  deploymentId: 8019653754,
  deploymentStatusId: 22997152273,
  buildStatusId: 59731882805,
  storybook: officialStorybookIndex,
});
if (process.argv.length !== 3) throw new Error("Usage: node portal/scripts/vendor-atelier-design.mjs <design-system-checkout>");

const repository = resolve(process.argv[2]);
const require = createRequire(import.meta.url);
const local = (name) => require.resolve(name, { paths: [repository] });
const { build, version: esbuild } = require(local("esbuild"));
const versionOf = (name) => require(local(name + "/package.json")).version;
if (esbuild !== "0.28.1" || versionOf("react") !== "19.1.0" || versionOf("react-dom") !== "19.1.0") {
  throw new Error("Install the Production source's locked build dependencies before vendoring Atelier.");
}

const scratch = await mkdtemp(join(tmpdir(), "atelier-design-"));
const output = resolve(import.meta.dirname, "../atelier/ds");
const archived = [
  "packages/ui-react/src", "packages/ui-react/package.json",
  "packages/ui-copy-state/src", "packages/ui-copy-state/package.json",
  "packages/ui-tokens/src", "packages/ui-tokens/fonts", "packages/ui-tokens/package.json",
  "docs/design/approved-site-v2/assets/fonts/ORIGINAL-LICENSE-NOTICE.txt", "LICENSE",
];
try {
  const archive = join(scratch, "source.tar");
  execFileSync("git", ["-C", repository, "archive", "--format=tar", "--output=" + archive, authority.commit, ...archived]);
  execFileSync("tar", ["-xf", archive, "-C", scratch]);
  const ui = join(scratch, "packages/ui-react/src");
  const components = [
    "ProductShell", "ShellLocaleMenu", "ShellThemeToggle", "Icon", "Button", "IconButton", "ButtonGroup", "LinkButton", "ClipboardCopyButton",
    "Input", "NumberInput", "SearchInput", "Select", "MultiSelect", "Textarea", "Switch", "Checkbox",
    "TableShell", "Badge", "StatusDot", "EmptyState", "InlineAlert",
    "Dialog", "ConfirmActionDialog", "Popover", "Tooltip", "Tabs",
  ];
  const source = [
    'export { createElement, Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";',
    'export { createRoot } from "react-dom/client";',
    'export { createPortal } from "react-dom";',
    'export { ' + components.join(", ") + ' } from "./approved.tsx";',
  ].join("\n");
  const shared = {
    bundle: true, write: false, format: "esm", jsx: "automatic",
    alias: {
      "@tcrn/ui-copy-state": join(scratch, "packages/ui-copy-state/src/index.ts"),
      "@tcrn/ui-tokens": join(scratch, "packages/ui-tokens/src/index.ts"),
    },
    nodePaths: [join(repository, "packages/ui-react/node_modules"), join(repository, "node_modules")],
  };
  const [runtime, styles] = await Promise.all([
    build({
      ...shared, platform: "browser", target: "es2022", minify: true,
      define: { "process.env.NODE_ENV": '"production"' }, legalComments: "eof",
      stdin: { contents: source, resolveDir: ui, sourcefile: "atelier-design-entry.mjs" },
      metafile: true,
    }),
    build({ ...shared, platform: "node", entryPoints: [join(ui, "styles/index.ts")] }),
  ]);
  const { tcrnComponentCss } = await import("data:text/javascript;base64," + Buffer.from(styles.outputFiles[0].text).toString("base64"));
  await mkdir(output, { recursive: true });
  await writeFile(join(output, "react.mjs"), runtime.outputFiles[0].contents);
  await writeFile(join(output, "components.css"), tcrnComponentCss.endsWith("\n") ? tcrnComponentCss : tcrnComponentCss + "\n");
  const tokens = await readFile(join(scratch, "packages/ui-tokens/src/tokens.css"), "utf8");
  // Keep the tokens and selector bytes. Adapt the one relative path to this distribution.
  await writeFile(join(output, "tokens.css"), tokens.replace('../fonts/fonts.css', './fonts/fonts.css'));
  const fonts = join(scratch, "packages/ui-tokens/fonts");
  const localFonts = join(output, "fonts");
  await mkdir(localFonts, { recursive: true });
  const fontNames = {};
  for (const file of (await readdir(fonts)).sort()) {
    if (!file.endsWith(".woff2")) continue;
    const alias = file.slice(0, 24) + ".woff2";
    if (fontNames[alias]) throw new Error("Published font filename collision: " + alias);
    fontNames[alias] = file;
    await cp(join(fonts, file), join(localFonts, alias));
    // The compressed release uses USTAR's 100-byte name field.
    await unlink(join(localFonts, file)).catch((error) => { if (error.code !== "ENOENT") throw error; });
  }
  const css = await readFile(join(fonts, "fonts.css"), "utf8");
  await writeFile(join(localFonts, "fonts.css"), css.replace(/([a-f0-9]{24})[a-f0-9]{40}\.woff2/gu, "$1.woff2"));
  await cp(join(fonts, "manifest.json"), join(localFonts, "manifest.json"));
  await cp(join(scratch, "LICENSE"), join(output, "LICENSE.design-system.txt"));
  const fontNotice = await readFile(join(scratch, "docs/design/approved-site-v2/assets/fonts/ORIGINAL-LICENSE-NOTICE.txt"), "utf8");
  await writeFile(join(output, "fonts/LICENSE.txt"), fontNotice.trimEnd() + "\n");
  const bundledPackages = new Map();
  for (const input of Object.keys(runtime.metafile.inputs)) {
    const marker = input.lastIndexOf("/node_modules/");
    if (marker < 0) continue;
    const [first, second] = input.slice(marker + "/node_modules/".length).split("/");
    const name = first.startsWith("@") ? first + "/" + second : first;
    const dir = resolve(input.slice(0, marker) + "/node_modules/" + name);
    const metadata = JSON.parse(await readFile(join(dir, "package.json"), "utf8"));
    bundledPackages.set(name, metadata.version);
    for (const filename of ["LICENSE", "LICENSE.md", "LICENSE.txt"]) {
      const license = await readFile(join(dir, filename)).catch((error) => {
        if (error.code !== "ENOENT") throw error;
        return null;
      });
      if (!license) continue;
      await writeFile(join(output, "LICENSE." + name.replace(/[@/]/gu, "-") + ".txt"), license);
      break;
    }
  }
  const assets = {};
  for (const name of (await readdir(output, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name).slice(output.length + 1)).sort()) {
    if (name === "authority.json") continue;
    const bytes = await readFile(join(output, name));
    assets[name] = { bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
  }
  const manifest = { ...authority, components, reactPackages: Object.fromEntries([...bundledPackages].sort()), fontNames, assets };
  await writeFile(join(output, "authority.json"), JSON.stringify(manifest, null, 2) + "\n");
  process.stdout.write(JSON.stringify({ commit: authority.commit, bundledFiles: Object.keys(assets).length }) + "\n");
} finally {
  await rm(scratch, { recursive: true, force: true });
}
