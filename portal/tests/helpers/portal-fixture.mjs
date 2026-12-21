import { isolatedSpawn, registerChild } from "./isolated-http.mjs";
// SPDX-License-Identifier: Apache-2.0

import { spawn } from "node:child_process";
import { mkdtemp, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

/** Own the scratch directory and its one portal process, including failed setup. */
export async function portalFixture(context, prefix) {
  const directory = await mkdtemp(join(tmpdir(), prefix));
  const server = portalProcess(() => rm(directory, { recursive: true, force: true }));
  context.after(server.cleanup);
  return { base: await realpath(directory), ...server };
}

// Once the browser closes, let in-flight CLI writes finish before removing
// their workspace. Only observe our server's children, never signal their PIDs.
async function drainPortalCommands(child) {
  if (process.platform !== "linux") return;
  const until = performance.now() + 1000;
  while (child.exitCode === null && child.signalCode === null && performance.now() < until) {
    const children = await readFile(`/proc/${child.pid}/task/${child.pid}/children`, "utf8").catch(() => "");
    if (!children.trim()) return;
    await delay(25);
  }
}

// Also used by browser tests whose workspace has its own lifetime.
export function portalProcess(removeDirectory) {
  let child;
  let announced = false;
  let closed = Promise.resolve();
  let cleanupPromise;
  const cleanup = () => {
    cleanupPromise ??= (async () => {
      let timer;
      try {
        if (announced) await drainPortalCommands(child);
        if (child?.pid && child.exitCode === null && child.signalCode === null) {
          child.kill();
          // A broken server must not keep the test runner alive indefinitely.
          timer = setTimeout(() => {
            if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
          }, 1000);
        }
        // close also waits for stderr, and fires after an unsuccessful spawn without an exit.
        await closed;
      } finally {
        clearTimeout(timer);
      }
      await removeDirectory?.();
    })();
    return cleanupPromise;
  };
  async function start(args, { startupTimeoutMs = 15000, ...options } = {}) {
    if (cleanupPromise) throw new Error("portal fixture is already cleaned up");
    if (child) throw new Error("portal fixture already has a process");
    let stdout = "";
    let stderr = "";
    try {
      const launch = isolatedSpawn(args, { ...options, stdio: ["ignore", "pipe", "pipe"] });
      child = spawn(process.execPath, launch.args, launch.options);
      closed = new Promise((resolve) => child.once("close", resolve));
      const listening = await new Promise((resolve, reject) => {
        let pendingLine = "";
        let settled = false;
        const finish = (error, value) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (error) reject(error);
          else resolve(value);
        };
        const timer = setTimeout(() => finish(new Error("portal did not start")), startupTimeoutMs);
        child.stdout.setEncoding("utf8");
        child.stderr.setEncoding("utf8");
        child.stderr.on("data", (chunk) => { if (!announced) stderr += chunk; });
        child.stdout.on("data", (chunk) => {
          if (settled) return;
          stdout += chunk;
          pendingLine += chunk;
          let newline;
          while ((newline = pendingLine.indexOf("\n")) !== -1) {
            const line = pendingLine.slice(0, newline);
            pendingLine = pendingLine.slice(newline + 1);
            if (!line.includes("PORTAL_LISTENING")) continue;
            try {
              const listening = JSON.parse(line);
              if (listening.reasonCode !== "PORTAL_LISTENING" || typeof listening.url !== "string" || !listening.url) {
                throw new Error("missing PORTAL_LISTENING url");
              }
              announced = true;
              finish(null, listening);
            } catch (error) {
              finish(new Error("portal emitted an invalid listening announcement", { cause: error }));
            }
            break;
          }
        });
        child.on("error", (error) => finish(error));
        child.once("close", (code, signal) => finish(new Error(`portal exited ${code}${signal ? ` (${signal})` : ""}`)));
      });
      registerChild(child, listening.url, launch.options);
      return { child, url: listening.url, listening };
    } catch (error) {
      await cleanup();
      // Both pipes have closed now, so even a failure announced on stdout keeps all stderr.
      throw new Error(`portal startup failed: ${error.message}\nstdout:\n${stdout}\nstderr:\n${stderr}`, { cause: error });
    }
  }

  return { start, cleanup };
}
