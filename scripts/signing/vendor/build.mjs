// SPDX-License-Identifier: Apache-2.0
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const root = import.meta.dirname;
const [action, directory, output] = process.argv.slice(2);
const read = file => readFileSync(resolve(root, file), "utf8");
const lock = JSON.parse(read("inputs.json"));
const target = resolve(directory, "package.json");

if (action === "prepare") {
  writeFileSync(target, JSON.stringify({ ...lock.packages[""], private: true }) + "\n", { flag: "wx" });
  writeFileSync(resolve(directory, "package-lock.json"), read("inputs.json"), { flag: "wx" });
} else if (action === "build") {
  const tool = createRequire(target);
  const roots = read("roots.jsonl");
  if (createHash("sha256").update(roots).digest("hex") !== "b751601b8a079b8cbacff365715fa4f4dd769f90aed105cf517debc3903fcd91") {
    throw new Error("SIGSTORE_TRUST_ROOT_CHANGED");
  }
  for (const [path, pkg] of Object.entries(lock.packages)) {
    if (!path || pkg.optional) continue;
    const installed = JSON.parse(readFileSync(resolve(directory, path, "package.json"), "utf8"));
    if (pkg.version !== installed.version) throw new Error("SIGSTORE_TOOL_VERSION");
  }
  const built = tool("esbuild").buildSync({
    stdin: {
      contents: read("entry.cjs").replace('require("./roots.json")', JSON.stringify(roots.trim().split("\n").map(line => JSON.parse(line)))),
      resolveDir: resolve(directory), sourcefile: "sigstore-entry.cjs",
    },
    platform: "node", target: "node24", format: "cjs", bundle: true,
    minify: true, legalComments: "none", metafile: true, write: false, charset: "ascii",
  });
  for (const { imports } of Object.values(built.metafile.outputs)) {
    for (const { path } of imports) {
      if (!["crypto", "util"].includes(path)) throw new Error("SIGSTORE_EXTERNAL_MODULE: " + path);
    }
  }
  const source = [
    "// BEGIN GENERATED SIGSTORE",
    "// Sigstore JS, Copyright 2023, 2025, 2026 The Sigstore Authors. Apache-2.0.",
    "// Bundled and minified with fixed roots. See scripts/signing/vendor for sources and regeneration.",
    "let sigstoreVerifier;",
    "function verifySigstoreBundle(bundle, mode) {",
    "  if (!sigstoreVerifier) {",
    "    const module = { exports: {} };",
    built.outputFiles[0].text.trimEnd()
      .replaceAll('require("crypto")', 'process.getBuiltinModule("crypto")')
      .replaceAll('require("util")', 'process.getBuiltinModule("util")'),
    "    sigstoreVerifier = module.exports;",
    "  }",
    "  return sigstoreVerifier(bundle, mode);",
    "}",
    "// END GENERATED SIGSTORE",
    "",
  ].join("\n");
  writeFileSync(resolve(output), source, { flag: "wx" });
} else {
  throw new Error("Use prepare <empty directory> or build <tool directory> <new output>");
}
