// SPDX-License-Identifier: Apache-2.0
// TCRN-CROSS-STORY-527 GWT2 and GWT4, the interface's part (MIN-257 D6, Q5; TCRN-CROSS-SUB-479). A gate or
// rule change a model proposed through the CLI shows on Atelier's gates or rules page as a proposal,
// apart from the declarations. Approving it from Atelier is the write itself: the gate list then holds
// the gate (the rule list the enabled rule) and the proposals are gone, and the events record surface
// atelier and decidedIn proposal:<key>@<proposedAt>. Rejecting it keeps it, rejected, and the page
// shows a rejected proposal read only, without an Approve button. Every library, project, device and
// home directory here is a temporary one.

import "../../tests/helpers/device-home.mjs";
import { portalFixture } from "./helpers/portal-fixture.mjs";
import { execFile } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import assert from "node:assert/strict";
import test from "node:test";

const execFileAsync = promisify(execFile);
const portalRoot = fileURLToPath(new URL("..", import.meta.url));
const CLI = process.env.TCRN_WORKFLOW_CLI ?? join(portalRoot, "..", "scripts", "einzbern.mjs");
// Atelier starts only with TCRN_PORTAL_ACTOR set (TCRN-CROSS-SUB-454); this is the test's value.
const TEST_ACTOR = "agent:test-portal-proposals";
const MODEL = "agent:test-proposing-model";
// The portal is a loopback server on this machine; the offline boundary allows the page's requests to
// it, made as the page makes them, through the platform's request function.
const loopback = globalThis.fetch;

let second = 0;
const at = () => {
  second += 1;
  return new Date(Date.UTC(2026, 9, 14, 13, 0, second)).toISOString().replace(".000Z", "Z");
};

/** The CLI as a model's shell runs it: no EINZBERN_SURFACE. */
async function cli(args, env = {}) {
  const { EINZBERN_SURFACE: _surface, ...inherited } = process.env;
  const { stdout } = await execFileAsync(process.execPath, [CLI, ...args], { encoding: "utf8", maxBuffer: 32e6, env: { ...inherited, ...env } });
  return JSON.parse(stdout);
}

async function atelierCli(args, env = {}) {
  const { EINZBERN_SURFACE: _surface, ...inherited } = process.env;
  const { stdout } = await execFileAsync(process.execPath, [CLI, ...args], { encoding: "utf8", maxBuffer: 32e6,
    env: { ...inherited, ...env, EINZBERN_SURFACE: "atelier" } });
  return JSON.parse(stdout);
}

/** A registered project with its library, a scratch HOME and a device directory. */
async function scratch(t) {
  const { base, start } = await portalFixture(t, "tcrn-portal-proposals-");
  const home = join(base, "home");
  await mkdir(home, { recursive: true });
  const deviceEnv = { EINZBERN_HOME: join(base, "device", "einzbern") };
  const proseRoot = join(base, "project");
  await mkdir(proseRoot, { recursive: true });
  const workspace = join(proseRoot, ".ether");
  await cli(["init", "--workspace", workspace, "--project-name", "PORTAL-PROPOSALS", "--at", at()], deviceEnv);
  const created = await cli(["project-create", "--workspace", workspace, "--external-key", "PORTAL-PROPOSALS-PROJECT", "--name", "PORTAL-PROPOSALS", "--at", at()], deviceEnv);
  await cli(["library-register", "--project", proseRoot, "--library", workspace, "--project-id", created.record.id, "--at", at()], deviceEnv);
  return { base, home, deviceEnv, proseRoot, workspace, projectId: created.record.id, start };
}

async function startPortal(fixture, engine = CLI) {
  const listening = await fixture.start([join(portalRoot, "portal.mjs"), "--library", fixture.workspace, "--port", "0"], {
    env: { ...process.env, TCRN_WORKFLOW_CLI: engine, TCRN_PORTAL_ACTOR: TEST_ACTOR, ...fixture.deviceEnv, HOME: fixture.home, USERPROFILE: fixture.home },
  });
  const page = await (await loopback(listening.url, { headers: { "x-portal-launch": new URL(listening.url).hash.slice(8) } })).text();
  const boot = JSON.parse(page.match(/<script id="atelier-bootstrap" type="application\/json">(\{.*\})<\/script>/u)[1]);
  let target = { epoch: boot.epoch, libraryId: boot.library.libraryId, projectId: Object.hasOwn(boot.library, "configurationProjectId") ? boot.library.configurationProjectId : boot.library.projectId ?? null };
  const call = async (path, method = "GET", body = undefined) => {
    const headers = { "x-portal-token": boot.token, ...(method === "GET" ? {} : { "content-type": "application/json", "x-configuration-target": JSON.stringify(target) }) };
    const response = await loopback(new URL(path, listening.url), { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const answer = { status: response.status, body: await response.json() };
    if (path === "/api/configuration-scope" && answer.body.ok) {
      target = { epoch: answer.body.epoch, libraryId: answer.body.library.libraryId, projectId: answer.body.projectId ?? null };
    }
    return answer;
  };
  return { call, boot, url: listening.url };
}

const lastEvents = async (fixture, count) => {
  const { total } = await cli(["event-list", "--workspace", fixture.workspace, "--limit", "1"], fixture.deviceEnv);
  return (await cli(["event-list", "--workspace", fixture.workspace, "--offset", String(total - count)], fixture.deviceEnv)).records.map((record) => record.payload);
};

const proposeGate = (fixture, name, reason = undefined) => cli(["gates-config-propose", "--workspace", fixture.workspace, "--project-id", fixture.projectId, "--at", at(), "--name", name, "--command", JSON.stringify(["node", "--version"]), "--covers", "src/**", "--actor", MODEL, ...(reason === undefined ? [] : ["--reason", reason])], fixture.deviceEnv);

test("527 GWT2: Atelier's approval of a proposed gate is the write; the gate list then holds it and the proposals are empty", async (t) => {
  const fixture = await scratch(t);
  const originalReason = "Docs changes do not affect the frontend lint target.";
  const proposed = await proposeGate(fixture, "unit", originalReason);
  const { call } = await startPortal(fixture);
  const before = await call("/api/gates");
  assert.equal(before.status, 200, JSON.stringify(before.body));
  assert.deepEqual(before.body.gates, [], "a proposal is not a declaration");
  assert.deepEqual(before.body.proposals.map((proposal) => [proposal.key, proposal.status, proposal.proposedBy, proposal.reason]), [["gate:unit", "pending", MODEL, originalReason]]);

  const invalid = await call(`/api/proposals/${encodeURIComponent("gate:unit")}`, "POST", { action: "merge", proposedAt: proposed.proposal.proposedAt });
  assert.deepEqual([invalid.status, invalid.body.reasonCode], [400, "PORTAL_PROPOSAL_INPUT_INVALID"]);

  const approved = await call(`/api/proposals/${encodeURIComponent("gate:unit")}`, "POST", { action: "approve", proposedAt: proposed.proposal.proposedAt });
  assert.equal(approved.status, 200, JSON.stringify(approved.body));
  assert.equal(approved.body.approved.reason, originalReason, "the approval receipt retains the reason read from the pending proposal");
  assert.deepEqual(approved.body.gates.map((gate) => gate.name), ["unit"]);
  assert.deepEqual(approved.body.proposals, [], "the proposals area is empty after the approval");
  const after = await call("/api/gates");
  assert.deepEqual([after.body.gates.map((gate) => gate.name), after.body.proposals], [["unit"], []]);
  const [declared, settled] = await lastEvents(fixture, 2);
  const authorization = ["atelier", `proposal:gate:unit@${proposed.proposal.proposedAt}`];
  assert.deepEqual([declared.operation, declared.record.collection, declared.record.key, declared.surface, declared.decidedIn], ["config.record.set", "gate", "unit", ...authorization]);
  assert.deepEqual([settled.operation, settled.record.collection, settled.surface, settled.decidedIn], ["config.record.removed", "proposal", ...authorization]);
});

test("527: proposal reason and rejection input remain separate through the Portal readback", async (t) => {
  const fixture = await scratch(t);
  const originalReason = "The current lint scope catches application source without slowing documentation edits.";
  const proposed = await proposeGate(fixture, "reasoned", originalReason);
  const { call } = await startPortal(fixture);
  const rejectionReason = "--scope needs evidence that the expanded path is safe.";
  const rejected = await call(`/api/proposals/${encodeURIComponent("gate:reasoned")}`, "POST", {
    action: "reject", proposedAt: proposed.proposal.proposedAt, reason: rejectionReason,
  });
  assert.equal(rejected.status, 200, JSON.stringify(rejected.body));
  const readback = rejected.body.proposals.find((proposal) => proposal.key === "gate:reasoned");
  assert.equal(readback.reason, originalReason);
  assert.equal(readback.rejectionReason, rejectionReason);
  const cliReadback = (await cli(["gates-config-list", "--workspace", fixture.workspace, "--project-id", fixture.projectId, "--status", "rejected"], fixture.deviceEnv)).records[0];
  assert.equal(cliReadback.reason, originalReason);
  assert.equal(cliReadback.rejectionReason, rejectionReason);
});

test("Atelier refuses stale proposal views and settlement when a CLI override lacks the reason contract", async (t) => {
  const fixture = await scratch(t);
  const proposed = await proposeGate(fixture, "unit");
  const wrapper = join(fixture.base, "legacy-proposal-cli.mjs");
  await writeFile(wrapper, [
    'import { spawnSync } from "node:child_process";',
    `const run = spawnSync(process.execPath, [${JSON.stringify(CLI)}, ...process.argv.slice(2)], { encoding: "utf8" });`,
    'if (run.status === 0 && process.argv[2] === "commands") {',
    '  const catalog = JSON.parse(run.stdout);',
    '  const reject = catalog.commands.find((entry) => entry.name === "proposal-reject");',
    '  reject.flags = reject.flags.filter((flag) => flag.name !== "reason");',
    '  process.stdout.write(JSON.stringify(catalog));',
    '} else {',
    '  process.stdout.write(run.stdout); process.stderr.write(run.stderr); process.exitCode = run.status;',
    '}',
  ].join("\n"));
  const { call } = await startPortal(fixture, wrapper);
  for (const [path, status] of [["/api/gates", 502], ["/api/pending-actions", 409]]) {
    const response = await call(path);
    assert.equal(response.status, status, JSON.stringify(response.body));
    assert.equal(response.body.reasonCode, "PORTAL_PROPOSAL_ENGINE_UNSUPPORTED");
    assert.deepEqual(response.body.missing, [{ command: "proposal-reject", flag: "reason" }]);
  }
  const refused = await call("/api/proposals/gate%3Aunit", "POST", { action: "approve", proposedAt: proposed.proposal.proposedAt });
  assert.deepEqual([refused.status, refused.body.reasonCode], [409, "PORTAL_PROPOSAL_ENGINE_UNSUPPORTED"]);
  const pending = await cli(["gates-config-list", "--workspace", fixture.workspace, "--project-id", fixture.projectId, "--status", "pending"], fixture.deviceEnv);
  assert.deepEqual(pending.records, [proposed.proposal]);
  assert.equal(pending.headEventHash, proposed.headEventHash);
});

test("527 GWT4: a rejected proposal stays on the page read only, without an Approve button, and its approval is refused", async (t) => {
  const fixture = await scratch(t);
  const proposed = await proposeGate(fixture, "unit");
  const { call } = await startPortal(fixture);
  const rejected = await call(`/api/proposals/${encodeURIComponent("gate:unit")}`, "POST", { action: "reject", proposedAt: proposed.proposal.proposedAt });
  assert.equal(rejected.status, 200, JSON.stringify(rejected.body));
  assert.deepEqual(rejected.body.proposals.map((proposal) => [proposal.key, proposal.status, proposal.rejectedBy]), [["gate:unit", "rejected", TEST_ACTOR]]);
  assert.deepEqual(rejected.body.gates, []);
  const [event] = await lastEvents(fixture, 1);
  assert.deepEqual([event.operation, event.record.collection, event.record.value.status, event.surface], ["config.record.set", "proposal", "rejected", "atelier"]);

  const refused = await call(`/api/proposals/${encodeURIComponent("gate:unit")}`, "POST", { action: "approve", proposedAt: proposed.proposal.proposedAt });
  assert.deepEqual([refused.status, refused.body.ok, refused.body.reasonCode], [409, false, "PROPOSAL_NOT_PENDING"]);

  const again = await proposeGate(fixture, "unit");
  const shown = (await call("/api/gates")).body.proposals;
  assert.ok(shown.some((item) => item.key === "gate:unit" && item.status === "pending" && item.proposedAt === again.proposal.proposedAt));
});

test("527 GWT2: Atelier's approval of a proposed rule enables it and writes its section; the rules page keeps proposals apart from pending sections", async (t) => {
  const fixture = await scratch(t);
  const rule = "autonomy";
  const proposed = await cli(["rule-propose", "--project", fixture.proseRoot, "--id", rule, "--at", at(), "--actor", MODEL], fixture.deviceEnv);
  const { call } = await startPortal(fixture);
  const before = await call("/api/rules");
  assert.equal(before.status, 200, JSON.stringify(before.body));
  assert.equal(before.body.rules.find((entry) => entry.id === rule).state, "disabled");
  assert.deepEqual(before.body.pending, [], "no managed section waits");
  assert.deepEqual(before.body.proposals.map((proposal) => [proposal.key, proposal.status]), [[`rule:${rule}`, "pending"]]);

  const approved = await call(`/api/proposals/${encodeURIComponent(`rule:${rule}`)}`, "POST", { action: "approve", proposedAt: proposed.proposal.proposedAt });
  assert.equal(approved.status, 200, JSON.stringify(approved.body));
  assert.equal(approved.body.rules.find((entry) => entry.id === rule).state, "enabled");
  assert.equal(approved.body.atelierReceipt?.actorId, TEST_ACTOR);
  assert.equal(approved.body.atelierReceipt?.engineReceipt.approved.key, `rule:${rule}`);
  assert.deepEqual(approved.body.proposals, []);
  const agents = await readFile(join(fixture.proseRoot, "AGENTS.md"), "utf8");
  assert.match(agents, /<!-- einzbern:section id=agents /u);
  assert.match(agents, /- \*\*Autonomy\*\*/u);
  const events = await lastEvents(fixture, 3);
  assert.deepEqual(events.map((payload) => [payload.record.collection, payload.surface, payload.decidedIn]), ["rule", "managed-section", "proposal"].map((collection) => [collection, "atelier", `proposal:rule:${rule}@${proposed.proposal.proposedAt}`]));
});

test("527: all-project proposal reads keep library and project scopes distinct and settle only the named project", async (t) => {
  const fixture = await scratch(t);
  const secondRoot = join(fixture.base, "second-project");
  await mkdir(secondRoot, { recursive: true });
  const secondProject = (await cli(["project-create", "--workspace", fixture.workspace, "--external-key", "PORTAL-PROPOSALS-PROJECT-2", "--name", "Second project", "--at", at()], fixture.deviceEnv)).record;
  await cli(["library-register", "--project", secondRoot, "--library", fixture.workspace, "--project-id", secondProject.id, "--at", at()], fixture.deviceEnv);

  const foreignRoot = join(fixture.base, "foreign-project");
  const foreignWorkspace = join(foreignRoot, ".ether");
  await mkdir(foreignRoot, { recursive: true });
  await cli(["init", "--workspace", foreignWorkspace, "--project-name", "Foreign", "--at", at()], fixture.deviceEnv);
  const foreignProject = (await cli(["project-create", "--workspace", foreignWorkspace, "--external-key", "PORTAL-PROPOSALS-FOREIGN", "--name", "Foreign project", "--at", at()], fixture.deviceEnv)).record;
  await cli(["library-register", "--project", foreignRoot, "--library", foreignWorkspace, "--project-id", foreignProject.id, "--at", at()], fixture.deviceEnv);

  for (const projectId of [fixture.projectId, secondProject.id]) {
    await atelierCli(["gates-config-set", "--workspace", fixture.workspace, "--project-id", projectId, "--at", at(), "--name", "unit", "--command", JSON.stringify(["node", "--version"]), "--covers", "old/**"], fixture.deviceEnv);
    await cli(["gates-config-propose", "--workspace", fixture.workspace, "--project-id", projectId, "--at", at(), "--name", "unit", "--command", JSON.stringify(["node", "--version"]), "--covers", "new/**", "--actor", MODEL], fixture.deviceEnv);
  }
  await atelierCli(["gates-config-set", "--workspace", fixture.workspace, "--at", at(), "--name", "library-unit", "--command", JSON.stringify(["node", "--version"]), "--covers", "library-old/**"], fixture.deviceEnv);
  await cli(["gates-config-propose", "--workspace", fixture.workspace, "--at", at(), "--name", "library-unit", "--command", JSON.stringify(["node", "--version"]), "--covers", "library-new/**", "--actor", MODEL], fixture.deviceEnv);
  const rule = "autonomy";
  const ruleA = await cli(["rule-propose", "--project", fixture.proseRoot, "--id", rule, "--at", at(), "--actor", MODEL], fixture.deviceEnv);
  const ruleB = await cli(["rule-propose", "--project", secondRoot, "--id", rule, "--at", at(), "--actor", MODEL], fixture.deviceEnv);
  await cli(["machine-settings-set", "--at", at(), "--key", "agents.projectRoot", "--value", fixture.proseRoot], fixture.deviceEnv);
  await atelierCli(["gates-config-set", "--workspace", foreignWorkspace, "--project-id", foreignProject.id, "--at", at(), "--name", "foreign-unit", "--command", JSON.stringify(["node", "--version"]), "--covers", "foreign-old/**"], fixture.deviceEnv);
  await cli(["gates-config-propose", "--workspace", foreignWorkspace, "--project-id", foreignProject.id, "--at", at(), "--name", "foreign-unit", "--command", JSON.stringify(["node", "--version"]), "--covers", "foreign-new/**", "--actor", MODEL], fixture.deviceEnv);

  const { call } = await startPortal(fixture);
  const selectedAll = await call("/api/configuration-scope", "POST", { projectId: null });
  assert.deepEqual([selectedAll.status, selectedAll.body.reasonCode], [200, "PORTAL_CONFIGURATION_SCOPE_SELECTED"]);
  const gates = await call("/api/gates");
  assert.equal(gates.status, 200, JSON.stringify(gates.body));
  assert.deepEqual(gates.body.proposals.map(({ key, projectId, projectName, before }) => [key, projectId, projectName, before?.covers]).sort((a, b) => String(a[1]).localeCompare(String(b[1]))), [
    ["gate:library-unit", null, null, ["library-old/**"]],
    ["gate:unit", fixture.projectId, "PORTAL-PROPOSALS", ["old/**"]],
    ["gate:unit", secondProject.id, "Second project", ["old/**"]],
  ].sort((a, b) => String(a[1]).localeCompare(String(b[1]))));
  assert.equal(gates.body.proposals.some((proposal) => proposal.key === "gate:foreign-unit"), false, "a registered foreign library is not read into this library's proposals");
  const rules = await call("/api/rules");
  assert.equal(rules.status, 200, JSON.stringify(rules.body));
  assert.deepEqual(rules.body.proposals.map(({ key, projectId, projectName, before }) => [key, projectId, projectName, before?.state]).sort((a, b) => a[1].localeCompare(b[1])), [
    [`rule:${rule}`, fixture.projectId, "PORTAL-PROPOSALS", "disabled"],
    [`rule:${rule}`, secondProject.id, "Second project", "disabled"],
  ].sort((a, b) => a[1].localeCompare(b[1])));
  const pending = await call("/api/pending-actions");
  assert.equal(pending.status, 200, JSON.stringify(pending.body));
  assert.deepEqual([pending.body.counts.gateProposals, pending.body.counts.ruleProposals], [3, 2], "library plus two project scopes are each counted once");

  const libraryRule = await call(`/api/proposals/${encodeURIComponent(`rule:${rule}`)}`, "POST", {
    action: "approve", projectId: null, proposedAt: ruleA.proposal.proposedAt,
  });
  assert.deepEqual([libraryRule.status, libraryRule.body.reasonCode], [409, "PROPOSAL_NOT_FOUND"]);

  const crossLibrary = await call("/api/proposals/gate%3Aforeign-unit", "POST", { action: "approve", projectId: foreignProject.id, proposedAt: at() });
  assert.deepEqual([crossLibrary.status, crossLibrary.body.reasonCode], [409, "PORTAL_PROPOSAL_SCOPE_MISMATCH"]);
  const projectA = await call("/api/proposals/gate%3Aunit", "POST", { action: "approve", projectId: fixture.projectId,
    proposedAt: gates.body.proposals.find((proposal) => proposal.projectId === fixture.projectId).proposedAt });
  assert.equal(projectA.status, 200, JSON.stringify(projectA.body));
  assert.deepEqual((await cli(["gates-config-list", "--workspace", fixture.workspace, "--project-id", fixture.projectId], fixture.deviceEnv)).records.map((gate) => [gate.name, gate.covers]), [["unit", ["new/**"]]]);
  assert.deepEqual((await cli(["gates-config-list", "--workspace", fixture.workspace, "--project-id", secondProject.id], fixture.deviceEnv)).records.map((gate) => [gate.name, gate.covers]), [["unit", ["old/**"]]], "the other project's declaration is unchanged");

  const rejectedB = await call("/api/proposals/gate%3Aunit", "POST", { action: "reject", projectId: secondProject.id,
    proposedAt: gates.body.proposals.find((proposal) => proposal.projectId === secondProject.id).proposedAt });
  assert.equal(rejectedB.status, 200, JSON.stringify(rejectedB.body));
  const refusedRuleB = await call(`/api/proposals/${encodeURIComponent(`rule:${rule}`)}`, "POST", { action: "approve", projectId: secondProject.id, proposedAt: ruleB.proposal.proposedAt });
  assert.deepEqual([refusedRuleB.status, refusedRuleB.body.reasonCode], [409, "MANAGED_SECTION_OUTPUT_UNREGISTERED"], "the engine refuses to write another project's managed root");
  const rejectedRuleB = await call(`/api/proposals/${encodeURIComponent(`rule:${rule}`)}`, "POST", { action: "reject", projectId: secondProject.id, proposedAt: ruleB.proposal.proposedAt });
  assert.equal(rejectedRuleB.status, 200, JSON.stringify(rejectedRuleB.body));
  const remaining = await call("/api/gates");
  assert.deepEqual(remaining.body.proposals.map(({ key, projectId, status }) => [key, projectId, status]).sort((a, b) => String(a[1]).localeCompare(String(b[1]))), [
    ["gate:library-unit", null, "pending"], ["gate:unit", secondProject.id, "rejected"],
  ].sort((a, b) => String(a[1]).localeCompare(String(b[1]))));

  const wrongSelection = await call("/api/configuration-scope", "POST", { projectId: fixture.projectId });
  assert.equal(wrongSelection.status, 200);
  const rejectedFromOtherScope = await call(`/api/proposals/${encodeURIComponent(`rule:${rule}`)}`, "POST", { action: "approve", projectId: secondProject.id, proposedAt: ruleB.proposal.proposedAt });
  assert.deepEqual([rejectedFromOtherScope.status, rejectedFromOtherScope.body.reasonCode], [409, "PORTAL_PROPOSAL_SCOPE_MISMATCH"]);
  const approvedRuleA = await call(`/api/proposals/${encodeURIComponent(`rule:${rule}`)}`, "POST", { action: "approve", projectId: fixture.projectId, proposedAt: ruleA.proposal.proposedAt });
  assert.equal(approvedRuleA.status, 200, JSON.stringify(approvedRuleA.body));
  assert.match(await readFile(join(fixture.proseRoot, "AGENTS.md"), "utf8"), /- \*\*Autonomy\*\*/u);
  const ruleApprovalEvents = await lastEvents(fixture, 3);
  const projectRuleWrite = ruleApprovalEvents.find((payload) => payload.record?.collection === "rule");
  const projectSectionWrite = ruleApprovalEvents.find((payload) => payload.record?.collection === "managed-section");
  const projectSettlement = ruleApprovalEvents.find((payload) => payload.record?.collection === "proposal");
  assert.equal(projectRuleWrite?.record.projectId ?? null, null, "the engine's rule declaration is library scoped");
  assert.equal(projectSectionWrite?.record.projectId, fixture.projectId, "the managed write is bound to the proposal's exact project scope");
  assert.equal(projectSettlement?.record.projectId, fixture.projectId, "the exact project's proposal alone is settled");
  await assert.rejects(() => readFile(join(secondRoot, "AGENTS.md"), "utf8"), { code: "ENOENT" }, "the other project receives no managed write");
});
