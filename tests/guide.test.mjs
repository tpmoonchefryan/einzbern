// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

test("guide responds to the current action, host, choice and permission without granting authority", async t => {
  const home = await mkdtemp(join(tmpdir(), "guide-"));
  t.after(() => rm(home, { recursive: true, force: true }));
  const run = (...args) => JSON.parse(execFileSync(process.execPath, ["scripts/einzbern.mjs", ...args], {
    env: { ...process.env, EINZBERN_HOME: home }, encoding: "utf8",
  }));
  const actions = {
    handoff: ["Unresolved targets block dependent work", "dispatchAdmitted=true", "selected runner/model/effort", "Evidence validation grants no execution permission"],
    submit: ["Local queues", "serial handoff", "segments before manifest", "before retry"],
    decision: ["verifiedReadback", "已记 <minutes key> Dn"],
    lesson: ["at most five", "repository-relative evidence"],
    config: ["design.authority"],
    work: ["development repairs in that INIT and reuse existing work"],
    finish: ["behavior and assertions", "Pending delivery"],
    memory: ["Reuse sufficient current context", "handoff and acceptance"],
  };
  for (const [action, phrases] of Object.entries(actions)) {
    const result = run("guide", "--host", "codex", "--action", action);
    assert.equal(result.grantsPermission, false);
    for (const phrase of phrases) assert.ok(result.next.includes(phrase), phrase);
    assert.equal(result.admission, undefined);
  }
  const execute = (host, ...flags) => run("guide", "--host", host, "--action", "execute", ...flags);
  assert.equal(execute("codex").mode, "configured");
  assert.equal(execute("codex", "--economy-root", "true").mode, "economy-root");
  assert.notEqual(execute("claude").reference, execute("codex").reference);
  assert.deepEqual(execute("claude-code"), execute("claude"));
  assert.equal(execute("claude").policyHost, "claude-code");
  assert.equal(execute("dot").mode, "host-managed");
  assert.doesNotMatch(execute("dot").next, /execution-policy-resolve/u);
  assert.equal(execute("unknown").dispatch, false);
  assert.equal(execute("codex", "--permission", "denied").dispatch, false);
  assert.equal(execute("codex", "--permission", "granted").grantsPermission, false);
  run("machine-settings-set", "--key", "execution.ignoreTiers", "--value", "true", "--at", new Date().toISOString());
  assert.equal(execute("codex").mode, "autonomous");
  assert.equal(run("guide", "--host", "codex", "--action", "memory").admission, undefined);
  run("user-switch", "--action", "disable");
  assert.equal(execute("codex").reasonCode, "USER_DISABLED");
});
