// SPDX-License-Identifier: Apache-2.0
// The spec reporter remains the sole text producer. This observer never yields.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expectedDiagnosticError, openFileObserver } from "./lib/test-run-diagnostics.mjs";

// Spec prints full exceptions only at the end. Save a bounded first cause
// separately so the private file ledger stays structural and unchanged.
function saveFailure(data) {
  const cause = data.details.error.cause ?? data.details.error;
  const stack = String(cause.stack ?? cause.message ?? cause);
  const record = {
    file: String(data.file).slice(0, 1024), line: data.line, column: data.column,
    name: String(data.name).slice(0, 512), stack: stack.slice(0, 8192), truncated: stack.length > 8192,
  };
  const path = join(dirname(process.env.TCRN_TEST_CONTROLLER_DIAGNOSTIC_LEDGER), "first-failure.json");
  writeFileSync(path, JSON.stringify(record), { mode: 0o600, flag: "wx" });
}

export default async function* testFileProgressReporter(source) {
  let observer = null;
  try {
    observer = openFileObserver(process.env, {
      nodeVersion: process.version, pid: process.pid, ppid: process.ppid,
      outerPid: process.env.TCRN_TEST_CONTROLLER_OUTER_PID,
      groupPid: process.env.TCRN_TEST_CONTROLLER_PROCESS_GROUP,
    });
  } catch (error) {
    if (!expectedDiagnosticError(error)) throw error;
  }
  const started = performance.now();
  let complete = false;
  try {
    let capture = observer !== null && new URL(import.meta.url).search === "?local-full";
    for await (const event of source) {
      observer?.observe(event, performance.now() - started);
      const data = event.data;
      if (capture && event.type === "test:complete" && data.details?.error && !data.todo && !data.skip) {
        capture = false;
        try { saveFailure(data); }
        catch { /* Optional evidence cannot change the test result. */ }
      }
    }
    complete = true;
  } finally {
    observer?.finish(performance.now() - started, complete);
  }
}
