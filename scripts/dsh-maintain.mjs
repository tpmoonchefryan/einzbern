// SPDX-License-Identifier: Apache-2.0
import { isAbsolute, resolve } from "node:path";
import { maintainWebBridge, trustedWebHost } from "../packages/core/src/dsh-hooks.js";

const [action, ...extra] = process.argv.slice(2);
const { HOME, EINZBERN_DSH_LOCAL_PORT: port } = process.env;
if (!["install", "remove"].includes(action) || extra.length || !HOME || !isAbsolute(HOME)) {
  console.error("Use an absolute dedicated HOME and dsh-maintain.mjs install|remove");
  process.exitCode = 2;
} else {
  try {
    const modules = resolve(import.meta.dirname, "../node_modules");
    if (action === "install") trustedWebHost(HOME, modules, action, port ? Number(port) : undefined);
    console.log(maintainWebBridge(action, HOME, modules, port ? Number(port) : undefined));
  } catch (error) {
    console.error(error.code === "ENOENT" ? "Missing DSH dependency or Web profile. See specs/dsh-install.md" : error.message);
    process.exitCode = 1;
  }
}
