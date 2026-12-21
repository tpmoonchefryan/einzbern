// SPDX-License-Identifier: Apache-2.0
import { openTestPage } from "./portal-support.mjs";
// STORY-049: both release entry points use the same required fields and the engine's persisted evidence.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { appendHistoricalGateCreate } from "../../tests/helpers/workspace-fixture.mjs";
import { CLI, TEST_ACTOR, asDevice, cli, execFileAsync, readBoot, readOptions, request, browserResources, browserScratch, launchBrowser, startPortal, test, writeFile, writeOptions } from "./portal-support.mjs";

test("involved projects respect stable library identity, legacy lists and parent scope", async () => {
  const { inScope, projectChoices } = await import("../atelier/views-memory.mjs");
  const a = { libraryId: "one", projectId: "app" };
  const b = { libraryId: "two", projectId: "app" };
  const record = { projectId: "owner", involvedProjects: { state: "selected", targets: [a] } };
  assert.ok(inScope(record, "owner", "one"));
  assert.ok(inScope(record, "app", "one"));
  assert.equal(inScope(record, "app", "two"), false);
  assert.ok(inScope({ involvedProjects: ["app"] }, "app", "one"));
  const catalog = { targets: [a, b] };
  assert.deepEqual(projectChoices(catalog, record.involvedProjects, []), [a]);
  assert.deepEqual(projectChoices(catalog, { state: "coordination-only" }, []), []);
  assert.deepEqual(projectChoices({ targets: [a] }, null, [b]), [a, { ...b, unavailable: true }]);
});

test("STORY-763: accepted work stays unfinished until closure is read back", async () => {
  const { WorkDot } = await import("../atelier/ui.mjs");
  const { differentStatus } = await import("../atelier/views-memory.mjs");
  for (const [status, closureReady, label, unfinished] of [
    ["active", false, "active", true],
    ["pending-validate", false, "pendingValidate", true],
    ["pending-owner-acceptance", false, "pendingValidate", true],
    ["validated", undefined, "validated", true],
    ["validated", false, "validated", true],
    ["validated", true, "readyToClose", true],
    ["done", false, "closed", false],
    ["cancelled", true, "cancelled", false],
    ["expired", true, "unknown", false],
    [undefined, true, "unknown", false],
  ]) {
    assert.equal(WorkDot({ status, closureReady, t: String }).props.children, label);
    assert.equal(differentStatus.notDone(status), unfinished);
    assert.equal(differentStatus.complete(status), status === "done");
    assert.equal(differentStatus.pendingValidate(status), status?.startsWith("pending-") ?? false);
  }
});

async function loadChromium() {
  try {
    const module = process.env.TCRN_PLAYWRIGHT_MODULE
      ? await import(pathToFileURL(resolve(process.env.TCRN_PLAYWRIGHT_MODULE)).href)
      : await import("playwright");
    return module.chromium;
  } catch {
    return null;
  }
}

const chromium = await loadChromium();
const EVIDENCE_DIRECTORY = process.env.TCRN_GATE_CONSISTENCY_EVIDENCE_DIR ?? null;

test("Atelier keeps shared references visible and saves an explicit development target only on confirmation", {
  skip: chromium ? false : "Playwright is not installed",
}, async t => {
  const fixture = await browserScratch(t, "involved-picker-", "OWNER");
  const { workspace, deviceEnv, projectId, second } = fixture;
  const { declareChainIdentity } = await import("../../tests/helpers/registry-control.mjs");
  const libraryId = (await cli(["status", "--workspace", workspace], deviceEnv)).workspaceId;
  const secondId = (await cli(["status", "--workspace", second.library], deviceEnv)).workspaceId;
  const at = "2026-12-03T10:00:00Z";
  await asDevice(fixture, async () => {
    await declareChainIdentity(workspace, { role: "shared", coordinationLibraryId: libraryId }, { occurredAt: at });
    await declareChainIdentity(second.library, { role: "project", coordinationLibraryId: libraryId }, { occurredAt: at });
  });
  const original = { state: "selected", targets: [{ libraryId, projectId }] };
  const create = externalKey => cli(["work-create", "--workspace", workspace, "--project-id", projectId, "--actor", TEST_ACTOR,
    "--at", at, "--external-key", externalKey, "--title", externalKey, "--kind", "Initiative", "--involved-projects", JSON.stringify(original)], deviceEnv);
  const { record } = await create("PICKER-A");
  await create("PICKER-B");
  const { url } = await startPortal(fixture);
  const browser = await launchBrowser(t, chromium, { headless: true,
    ...(process.env.TCRN_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.TCRN_CHROMIUM_EXECUTABLE_PATH } : {}) });
  const page = await browser.newPage({ locale: "en-US" });
  const writes = [];
  page.on("request", request => {
    if (request.url().endsWith("/api/work/involved-projects") && request.method() === "POST") writes.push(request.postDataJSON());
  });
  await openTestPage(page, url + "#/work/" + record.id);
  await page.getByText(/Shared · Independent checks require/).waitFor();
  await page.getByText(/Work items referencing this project · 2/).click();
  await page.getByText(/PICKER-A · PICKER-B|PICKER-B · PICKER-A/).waitFor();
  const edit = page.getByRole("button", { name: "Edit", exact: true });
  await edit.click();
  const dialog = page.getByRole("dialog");
  const shared = dialog.getByRole("checkbox", { name: new RegExp(projectId) });
  const development = dialog.getByRole("checkbox", { name: /OWNER-SECOND/ });
  await development.waitFor();
  assert.equal(await shared.isChecked(), true);
  await dialog.getByRole("button", { name: "Cancel" }).click();
  assert.equal(writes.length, 0);
  await edit.click();
  await shared.waitFor();
  await dialog.getByRole("button", { name: "Save" }).click();
  await dialog.waitFor({ state: "hidden" });
  assert.equal(writes.length, 0, "confirming an unchanged selection does not revise the work item");
  await edit.click();
  await shared.click();
  await dialog.getByText("Select at least one project.").waitFor();
  await dialog.getByRole("button", { name: "Save" }).click();
  assert.equal(writes.length, 0, "a missing selection never removes the saved reference");
  await development.click();
  await dialog.getByRole("button", { name: "Save" }).click();
  await page.getByText(/No checks are enabled for this project/).waitFor();
  const involvedProjects = { state: "selected", targets: [{ libraryId: secondId, projectId: second.projectId }] };
  assert.deepEqual(writes, [{ id: record.id, revision: record.revision, involvedProjects }]);
  const updated = await cli(["work-show", "--workspace", workspace, "--id", record.id], deviceEnv);
  assert.deepEqual(updated.record.involvedProjects, involvedProjects);
  assert.equal(updated.record.projectId, projectId);
});

test("INIT068: the rebuilt Work page shows the engine's opening guidance without enabling the policy", {
  skip: chromium ? false : "Playwright is not installed; run with TCRN_PLAYWRIGHT_MODULE from the host acceptance tools.",
}, async (t) => {
  const fixture = await browserScratch(t, "tcrn-opening-rules-ui-", "OPENING-RULES-UI");
  const draft = await cli(["work-draft", "--workspace", fixture.workspace, "--project-id", fixture.projectId, "--kind", "Initiative"], fixture.deviceEnv);
  const { url } = await startPortal(fixture);
  const browser = await launchBrowser(t, chromium, { headless: true,
    ...(process.env.TCRN_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.TCRN_CHROMIUM_EXECUTABLE_PATH } : {}) });
  const page = await browser.newPage({ locale: "en-US" });
  await openTestPage(page, `${url}#/work`);
  await page.getByRole("button", { name: "Draft work", exact: true }).click();
  const guidance = page.locator("[data-work-opening]");
  await guidance.waitFor();
  const { reuseFirst, purpose, openWhen } = draft.openingGuidance;
  assert.equal(await guidance.textContent(), [reuseFirst.en, purpose.en, openWhen.en].join(" "));
  await page.getByText("Typed work is not enabled for this project.", { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Save", exact: true }).count(), 0);
});

function captureReleaseTraffic(page) {
  const rows = [];
  const pending = [];
  const matches = (url) => ["/api/migrated-gates", "/api/migrated-gates/release"].includes(new URL(url).pathname);
  page.on("request", (request) => {
    if (!matches(request.url())) return;
    rows.push({ kind: "request", method: request.method(), url: request.url(), body: request.postData() });
  });
  page.on("response", (response) => {
    if (!matches(response.url())) return;
    pending.push((async () => {
      let body = null;
      try { body = await response.json(); } catch { body = "<response body unavailable>"; }
      rows.push({ kind: "response", method: response.request().method(), url: response.url(), status: response.status(), body });
    })());
  });
  return { rows, flush: async () => { await Promise.all(pending); } };
}

function captureApiTraffic(page) {
  const rows = [];
  const pending = [];
  page.on("request", (request) => {
    if (!new URL(request.url()).pathname.startsWith("/api/")) return;
    rows.push({ kind: "request", method: request.method(), url: request.url(), body: request.postData() });
  });
  page.on("response", (response) => {
    if (!new URL(response.url()).pathname.startsWith("/api/")) return;
    pending.push((async () => {
      let body = null;
      try { body = await response.json(); } catch { body = "<response body unavailable>"; }
      rows.push({ kind: "response", method: response.request().method(), url: response.url(), status: response.status(), body });
    })());
  });
  return { rows, flush: async () => { await Promise.all(pending); } };
}

async function seedGate(fixture, workId, externalKey, title, occurredAt) {
  const previousHome = process.env.EINZBERN_HOME;
  try {
    process.env.EINZBERN_HOME = fixture.deviceEnv.EINZBERN_HOME;
    await appendHistoricalGateCreate(fixture.workspace, {
      externalKey, projectId: fixture.projectId, workId, title, outcomeClass: "owner_intent_required", occurredAt, actorId: TEST_ACTOR,
    });
  } finally { process.env.EINZBERN_HOME = previousHome; }
  const listing = await cli(["work-gate-list", "--workspace", fixture.workspace], fixture.deviceEnv);
  const gate = listing.records.find((entry) => entry.title === title);
  assert.ok(gate, `the isolated engine lists ${title}`);
  return gate;
}

async function persistedGate(fixture, gateId) {
  const listing = await cli(["work-gate-list", "--workspace", fixture.workspace, "--status", "satisfied"], fixture.deviceEnv);
  return listing.records.find((entry) => entry.id === gateId);
}

async function gateStatus(fixture, gateId) {
  const pending = await cli(["work-gate-list", "--workspace", fixture.workspace, "--status", "pending"], fixture.deviceEnv);
  if (pending.records.some((entry) => entry.id === gateId)) return "pending";
  return (await persistedGate(fixture, gateId))?.status ?? null;
}

async function openReleaseDialog(page, releaseButton) {
  await releaseButton.click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  const required = await dialog.locator('[name="ticket"], [name="impact"], [name="reason"]').evaluateAll((elements) =>
    elements.map((element) => ({ name: element.name, required: element.required, valueMissing: element.validity.valueMissing })));
  assert.deepEqual(required, [
    { name: "ticket", required: true, valueMissing: true },
    { name: "impact", required: true, valueMissing: true },
    { name: "reason", required: true, valueMissing: true },
  ]);
  return { dialog, required };
}

async function fillReleaseDialog(dialog, fields) {
  await dialog.locator('[name="ticket"]').fill(fields.ticket);
  await dialog.locator('[name="impact"]').fill(fields.impact);
  await dialog.locator('[name="reason"]').fill(fields.reason);
}

test("AC-028: Overview shows every pending action kind in one browser round", {
  skip: chromium ? false : "Playwright is not installed; run with TCRN_PLAYWRIGHT_MODULE from the host acceptance tools.",
}, async (t) => {
  const fixture = await browserScratch(t, "tcrn-ac028-pending-kinds-", "AC028-PENDING-KINDS");
  const common = ["--workspace", fixture.workspace, "--project-id", fixture.projectId, "--actor", TEST_ACTOR];
  const initiative = await cli(["work-create", ...common, "--at", "2026-12-03T10:00:00Z", "--external-key", "AC028-INIT",
    "--kind", "Initiative", "--title", "AC-028 pending action fixture"], fixture.deviceEnv);
  const epic = await cli(["work-create", ...common, "--at", "2026-12-03T10:00:01Z", "--external-key", "AC028-EPIC",
    "--kind", "Epic", "--parent-id", initiative.record.id, "--title", "AC-028 pending actions"], fixture.deviceEnv);
  const story = await cli(["work-create", ...common, "--at", "2026-12-03T10:00:02Z", "--external-key", "AC028-REVIEW",
    "--kind", "Story", "--status", "active", "--parent-id", epic.record.id, "--title", "AC-028 review item", "--goal", "Show every pending action kind.",
    "--acceptance", "Given pending work When Overview loads Then all action kinds are visible."], fixture.deviceEnv);
  const validation = await cli(["work-transition", "--workspace", fixture.workspace, "--actor", TEST_ACTOR,
    "--at", "2026-12-03T10:00:03Z", "--id", story.record.id,
    "--status", "pending-validate", "--expected-revision", String(story.record.revision)], fixture.deviceEnv);
  const { url } = await startPortal(fixture);
  const { boot } = await readBoot(url);
  const gateProposal = await cli(["gates-config-propose", "--workspace", fixture.workspace, "--project-id", fixture.projectId,
    "--at", "2026-12-03T10:00:04Z", "--name", "ac028-review-gate", "--command", JSON.stringify(["node", "--version"]),
    "--covers", "src/**", "--actor", "agent:ac028-proposer", "--reason", "Review the configured gate."], fixture.deviceEnv);
  const ruleProposal = await cli(["rule-propose", "--project", fixture.proseRoot, "--id", "autonomy", "--action", "enable",
    "--order", "50", "--at", "2026-12-03T10:00:05Z", "--actor", "agent:ac028-proposer"], fixture.deviceEnv);

  const enabled = await request(url, "/api/rules/batch", writeOptions(boot.token, "POST", { action: "enable" }));
  assert.equal(enabled.response.status, 200, JSON.stringify(enabled.body));
  const agentsPath = join(fixture.proseRoot, "AGENTS.md");
  const originalAgents = await readFile(agentsPath, "utf8");
  const batchLine = originalAgents.split(/\r?\n/u).find((line) => line.startsWith("- **"));
  assert.ok(batchLine, "the enabled batch rule is in the managed section");
  const labelEnd = batchLine.indexOf("**", 3) + 2;
  const body = batchLine.slice(labelEnd);
  const firstUppercase = body.search(/[A-Z]/u);
  assert.notEqual(firstUppercase, -1, "the managed principle has editable prose");
  const editedLine = `${batchLine.slice(0, labelEnd)}${body.slice(0, firstUppercase)}${body[firstUppercase].toLowerCase()}${body.slice(firstUppercase + 1)}`;
  const editedAgents = originalAgents.replace(batchLine, editedLine);
  await writeFile(agentsPath, editedAgents, "utf8");
  const renderedVariable = await request(url, "/api/variables", writeOptions(boot.token, "POST", {
    name: "deploy.host", type: "string", value: "build.example.com", exports: ["agents"],
  }));
  assert.equal(renderedVariable.response.status, 200, JSON.stringify(renderedVariable.body));
  assert.deepEqual(renderedVariable.body.render.pending, [{ id: "agents", file: "AGENTS.md" }]);

  const migratedGate = await seedGate(fixture, story.record.id, "AC028-MIGRATION-GATE", "AC-028 migration gate", "2026-12-03T10:00:06Z");
  const cliPending = await cli(["pending-actions", "--workspace", fixture.workspace, "--project-id", fixture.projectId], fixture.deviceEnv);
  const pendingResponse = await request(url, "/api/pending-actions", readOptions(boot.token));
  assert.equal(pendingResponse.response.status, 200, JSON.stringify(pendingResponse.body));
  const counts = pendingResponse.body.counts;
  for (const key of ["workValidation", "gateProposals", "ruleProposals", "managedSections", "migratedGates", "chainIdentity"]) {
    assert.ok(Number.isSafeInteger(counts[key]) && counts[key] > 0, `${key} is pending: ${JSON.stringify(counts)}`);
  }
  assert.deepEqual(Object.fromEntries(Object.keys(counts).map((key) => [key, counts[key]])),
    Object.fromEntries(Object.keys(counts).map((key) => [key, cliPending.counts[key]])),
    "the portal's pending counts agree with the CLI readback");
  const proposals = await Promise.all([
    request(url, "/api/gates", readOptions(boot.token)),
    request(url, "/api/rules", readOptions(boot.token)),
    request(url, "/api/migrated-gates", readOptions(boot.token)),
    request(url, "/api/work", readOptions(boot.token)),
  ]);
  for (const response of proposals) assert.equal(response.response.status, 200, JSON.stringify(response.body));

  const browser = await launchBrowser(t, chromium, { headless: true,
    ...(process.env.TCRN_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.TCRN_CHROMIUM_EXECUTABLE_PATH } : {}) });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
  browserResources(t).defer(() => context.close());
  const page = await context.newPage();
  const traffic = captureApiTraffic(page);
  await openTestPage(page, `${url}#/overview`);
  const pendingRows = page.locator(".atelier-pending > li");
  await pendingRows.first().waitFor();
  await page.getByText("AC-028 review item", { exact: true }).waitFor();
  await page.getByText("ac028-review-gate", { exact: true }).waitFor();
  await page.getByText("AC-028 migration gate", { exact: true }).waitFor();
  const labels = await page.locator(".atelier-pending .atelier-action-label").allTextContents();
  const labelCounts = Object.fromEntries([...new Set(labels)].map((label) => [label, labels.filter((entry) => entry === label).length]));
  assert.deepEqual(Object.keys(labelCounts).sort(), ["Awaiting review", "Declare a role", "Managed", "Proposal", "Release"].sort());
  assert.equal(labelCounts.Proposal, 2, "the gate and rule proposal rows are both visible");
  assert.equal(await pendingRows.count(), 6, "Overview renders work, two proposals, managed sections, migration gate, and chain identity");
  let screenshot = null;
  if (EVIDENCE_DIRECTORY) {
    await mkdir(EVIDENCE_DIRECTORY, { recursive: true });
    screenshot = join(EVIDENCE_DIRECTORY, "ac028-overview-all-pending-kinds.png");
    await page.screenshot({ path: screenshot, fullPage: false });
  }
  await traffic.flush();
  if (EVIDENCE_DIRECTORY) await writeFile(join(EVIDENCE_DIRECTORY, "ac028-pending-actions.json"), `${JSON.stringify({
    seeded: { story: validation, gateProposal, ruleProposal, managedRule: enabled.body, editedManagedSection: editedLine,
      variableWrite: renderedVariable.body, migratedGate },
    cliPending, portalPending: pendingResponse.body,
    detailReadbacks: proposals.map(({ body }) => body),
    browser: { url: page.url(), labels, labelCounts, rowCount: await pendingRows.count(), bodyText: await page.locator("body").innerText(), screenshot },
    browserApiTraffic: traffic.rows,
  }, null, 2)}\n`);
});

test("STORY-049 AC1: Overview and Gates releases require matching fields, support cancel, and persist the same evidence", {
  skip: chromium ? false : "Playwright is not installed; run with TCRN_PLAYWRIGHT_MODULE from the host acceptance tools.",
}, async (t) => {
  const fixture = await browserScratch(t, "tcrn-story049-gate-ui-", "STORY-049-GATE-UI");
  const common = ["--workspace", fixture.workspace, "--project-id", fixture.projectId, "--actor", TEST_ACTOR];
  const initiative = await cli(["work-create", ...common, "--at", "2026-08-11T15:01:00Z", "--external-key", "STORY049-UI-INIT", "--kind", "Initiative", "--title", "Gate UI initiative"], fixture.deviceEnv);
  const epic = await cli(["work-create", ...common, "--at", "2026-08-11T15:02:00Z", "--external-key", "STORY049-UI-EPIC", "--kind", "Epic", "--parent-id", initiative.record.id, "--title", "Gate UI epic"], fixture.deviceEnv);
  const story = await cli(["work-create", ...common, "--at", "2026-08-11T15:03:00Z", "--external-key", "STORY049-UI-AFFECTED", "--kind", "Story", "--parent-id", epic.record.id, "--title", "Affected UI work item", "--goal", "Trace gate releases through the engine.", "--acceptance", "Given a migration gate When released Then its ticket, affected work and reason are persisted."], fixture.deviceEnv);
  const overviewGate = await seedGate(fixture, story.record.id, "STORY049-UI-OVERVIEW-GATE", "Overview migration gate", "2026-08-11T15:04:00Z");
  const settingsGate = await seedGate(fixture, story.record.id, "STORY049-UI-SETTINGS-GATE", "Settings migration gate", "2026-08-11T15:05:00Z");
  const { url } = await startPortal(fixture);
  const { boot } = await readBoot(url);
  const browser = await launchBrowser(t, chromium, { headless: true,
    ...(process.env.TCRN_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.TCRN_CHROMIUM_EXECUTABLE_PATH } : {}) });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
  browserResources(t).defer(() => context.close());
  const page = await context.newPage();
  const traffic = captureReleaseTraffic(page);
  const before = await cli(["event-list", "--workspace", fixture.workspace, "--limit", "1"], fixture.deviceEnv);
  const totalEvents = async () => (await cli(["event-list", "--workspace", fixture.workspace, "--limit", "1"], fixture.deviceEnv)).total;

  await openTestPage(page, `${url}#/overview`);
  const overviewItem = page.locator(".atelier-pending > li").filter({ hasText: "Overview migration gate" });
  await overviewItem.waitFor();
  const { dialog: overviewDialog, required: overviewRequired } = await openReleaseDialog(page, overviewItem.getByRole("button", { name: "Release", exact: true }));
  if (EVIDENCE_DIRECTORY) {
    await mkdir(EVIDENCE_DIRECTORY, { recursive: true });
    await page.screenshot({ path: `${EVIDENCE_DIRECTORY}/overview-release-dialog.png`, fullPage: false });
  }
  await overviewDialog.getByRole("button", { name: "Cancel", exact: true }).click();
  assert.equal(await page.getByRole("dialog").count(), 0, "Overview cancel closes without submitting");
  const overviewCancelStatus = await gateStatus(fixture, overviewGate.id);
  const overviewCancelEventCount = await totalEvents();
  assert.equal(overviewCancelStatus, "pending", "Overview cancel leaves the gate pending");
  assert.equal(overviewCancelEventCount, before.total, "Overview cancel appends no engine event");

  const overviewFields = {
    ticket: "TCRN-049-OVERVIEW",
    impact: "STORY049-UI-AFFECTED: Affected UI work item",
    reason: "The overview release has complete evidence.",
  };
  const { dialog: overviewDialogAgain, required: overviewRequiredAgain } = await openReleaseDialog(page,
    page.locator(".atelier-pending > li").filter({ hasText: "Overview migration gate" }).getByRole("button", { name: "Release", exact: true }));
  await overviewDialogAgain.locator('button[type="submit"]').click();
  assert.equal(traffic.rows.filter((row) => row.kind === "request" && row.method === "POST").length, 0,
    "native required-field validation blocks an empty Overview release");
  await fillReleaseDialog(overviewDialogAgain, overviewFields);
  const overviewResponse = page.waitForResponse((response) => response.request().method() === "POST" && new URL(response.url()).pathname === "/api/migrated-gates/release");
  await overviewDialogAgain.locator('button[type="submit"]').click();
  const overviewHttp = await overviewResponse;
  const overviewReceipt = await overviewHttp.json();
  assert.equal(overviewHttp.status(), 200, JSON.stringify(overviewReceipt));
  assert.deepEqual(overviewHttp.request().postDataJSON(), { id: overviewGate.id, ...overviewFields });
  const overviewReadback = await persistedGate(fixture, overviewGate.id);
  assert.ok(overviewReadback);
  const expectedOverviewReason = `External ticket: ${JSON.stringify(overviewFields.ticket)}\nAffected work items: ${JSON.stringify(overviewFields.impact)}\nReason: ${JSON.stringify(overviewFields.reason)}`;
  const overviewEvidence = overviewReadback.extensions["gate-evidence:atelier-release"].value;
  assert.deepEqual([overviewEvidence.actor, overviewEvidence.reason, overviewEvidence.releasedAt], [TEST_ACTOR, expectedOverviewReason, overviewReadback.updatedAt]);

  await openTestPage(page, `${url}#/gates`);
  await page.getByText("Settings migration gate", { exact: true }).waitFor();
  const releaseButtons = page.getByRole("button", { name: "Release", exact: true });
  assert.equal(await releaseButtons.count(), 1, "the Gates page offers one pending migration release");
  const { dialog: settingsDialog, required: settingsRequired } = await openReleaseDialog(page, releaseButtons.first());
  if (EVIDENCE_DIRECTORY) await page.screenshot({ path: `${EVIDENCE_DIRECTORY}/settings-release-dialog.png`, fullPage: false });
  await settingsDialog.getByRole("button", { name: "Cancel", exact: true }).click();
  assert.equal(await page.getByRole("dialog").count(), 0, "Gates cancel closes without submitting");
  const settingsCancelStatus = await gateStatus(fixture, settingsGate.id);
  const settingsCancelEventCount = await totalEvents();
  assert.equal(settingsCancelStatus, "pending", "Gates cancel leaves the gate pending");
  assert.equal(settingsCancelEventCount, before.total + 1, "Gates cancel appends no event beyond the Overview release");

  const settingsFields = {
    ticket: "TCRN-049-SETTINGS",
    impact: "STORY049-UI-AFFECTED: Affected UI work item",
    reason: "The settings release has complete evidence.",
  };
  const { dialog: settingsDialogAgain, required: settingsRequiredAgain } = await openReleaseDialog(page, page.getByRole("button", { name: "Release", exact: true }));
  const settingsSubmitDisabled = await settingsDialogAgain.locator('button[type="submit"]').isDisabled();
  assert.equal(settingsSubmitDisabled, true,
    "the Gates release action is disabled while required fields are empty");
  assert.equal(traffic.rows.filter((row) => row.kind === "request" && row.method === "POST").length, 1,
    "native required-field validation blocks an empty Gates release");
  await fillReleaseDialog(settingsDialogAgain, settingsFields);
  const settingsResponse = page.waitForResponse((response) => response.request().method() === "POST" && new URL(response.url()).pathname === "/api/migrated-gates/release");
  await settingsDialogAgain.locator('button[type="submit"]').click();
  const settingsHttp = await settingsResponse;
  const settingsReceipt = await settingsHttp.json();
  assert.equal(settingsHttp.status(), 200, JSON.stringify(settingsReceipt));
  assert.deepEqual(settingsHttp.request().postDataJSON(), { id: settingsGate.id, ...settingsFields });
  const settingsReadback = await persistedGate(fixture, settingsGate.id);
  assert.ok(settingsReadback);
  const expectedSettingsReason = `External ticket: ${JSON.stringify(settingsFields.ticket)}\nAffected work items: ${JSON.stringify(settingsFields.impact)}\nReason: ${JSON.stringify(settingsFields.reason)}`;
  const settingsEvidence = settingsReadback.extensions["gate-evidence:atelier-release"].value;
  assert.deepEqual([settingsEvidence.actor, settingsEvidence.reason, settingsEvidence.releasedAt], [TEST_ACTOR, expectedSettingsReason, settingsReadback.updatedAt]);

  const after = await cli(["event-list", "--workspace", fixture.workspace, "--offset", String(before.total)], fixture.deviceEnv);
  const releaseEvents = after.records.map((record) => record.payload).filter((payload) =>
    payload.operation === "gate.updated" && [overviewGate.id, settingsGate.id].includes(payload.record.id));
  assert.equal(releaseEvents.length, 2, "the engine records one event for each entrance");
  assert.deepEqual(releaseEvents.map((event) => event.record.extensions["gate-evidence:atelier-release"].value), [overviewEvidence, settingsEvidence]);
  await traffic.flush();

  if (EVIDENCE_DIRECTORY) {
    await writeFile(`${EVIDENCE_DIRECTORY}/browser-api-engine-evidence.json`, `${JSON.stringify({
      gates: { overview: overviewGate, settings: settingsGate },
      cancellation: {
        overview: { closed: true, gateStatus: overviewCancelStatus, eventCount: overviewCancelEventCount },
        settings: { closed: true, gateStatus: settingsCancelStatus, eventCount: settingsCancelEventCount },
      },
      missingFields: {
        overview: { required: overviewRequired, requiredOnRetry: overviewRequiredAgain, releasePostCountBeforeSuccess: 0 },
        settings: { required: settingsRequired, requiredOnRetry: settingsRequiredAgain, submitDisabled: settingsSubmitDisabled, releasePostCountBeforeSuccess: 1 },
      },
      overview: { submitted: overviewHttp.request().postDataJSON(), receipt: overviewReceipt, engineReadback: overviewReadback },
      settings: { submitted: settingsHttp.request().postDataJSON(), receipt: settingsReceipt, engineReadback: settingsReadback },
      events: releaseEvents,
      browserApiTraffic: traffic.rows,
    }, null, 2)}\n`, "utf8");
  }
});

test("STORY-046: reloading an open activity page shows another instance's settings receipt", {
  skip: chromium ? false : "Playwright is not installed; run with TCRN_PLAYWRIGHT_MODULE from the host acceptance tools.",
  timeout: 90_000,
}, async t => {
  const fixture = await browserScratch(t, "init004-open-activity-", "INIT004-OPEN-ACTIVITY");
  const viewer = await startPortal(fixture);
  const writer = await startPortal(fixture);
  const { boot } = await readBoot(writer.url);
  const browser = await launchBrowser(t, chromium, { headless: true,
    ...(process.env.TCRN_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.TCRN_CHROMIUM_EXECUTABLE_PATH } : {}) });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
  const activity = page.locator('[data-page="activity"]');
  await openTestPage(page, `${viewer.url}#/activity/mine`);
  await activity.getByText("No results", { exact: true }).waitFor();

  const write = await request(writer.url, "/api/settings", writeOptions(boot.token, "POST", {
    key: "injection.perPromptBytes", value: "1651",
  }));
  assert.equal(write.response.status, 200, JSON.stringify(write.body));
  const receipt = write.body.atelierReceipt;
  const row = activity.getByRole("button", { name: /injection\.perPromptBytes/u });
  await page.reload();
  await row.click();
  const detailHref = `#/activity/${encodeURIComponent(`mine:${receipt.event.id}`)}`;
  await page.waitForURL(url => url.hash === detailHref);
  const visibleReceipt = page.locator(".atelier-inspector pre").filter({ hasText: receipt.event.eventHash }).first();
  await visibleReceipt.waitFor();
  assert.deepEqual(JSON.parse(await visibleReceipt.innerText()), receipt);

  await openTestPage(page, viewer.url);
  await openTestPage(page, viewer.url + detailHref);
  await visibleReceipt.waitFor();
  assert.deepEqual(JSON.parse(await visibleReceipt.innerText()), receipt);
});

test("INIT-004 STORY-031: a removed superseded card shows removal provenance under the active filter", {
  skip: chromium ? false : "Playwright is not installed; run with TCRN_PLAYWRIGHT_MODULE from the host acceptance tools.",
  timeout: 90_000,
}, async (t) => {
  const fixture = await browserScratch(t, "init004-knowledge-filter-link-", "INIT004-KNOWLEDGE-FILTER-LINK");
  const evidenceDirectory = process.env.TCRN_MEMORY_INTEGRITY_EVIDENCE_DIR;
  const cliTraffic = [];
  const readKnowledge = async (verb, ...args) => {
    const command = [CLI, verb, "--workspace", fixture.workspace, "--at", "2026-08-11T15:09:00Z", ...args];
    let receipt;
    try {
      const output = await execFileAsync(process.execPath, command, { encoding: "utf8", env: { ...process.env, ...fixture.deviceEnv } });
      receipt = { exitCode: 0, ...output };
    } catch (error) {
      receipt = { exitCode: error.code, stdout: error.stdout, stderr: error.stderr };
    }
    cliTraffic.push({ command: [process.execPath, ...command], ...receipt });
    return receipt;
  };
  await cli(["knowledge-init", "--workspace", fixture.workspace, "--acknowledge-disposable", "true"], fixture.deviceEnv);
  const common = ["--workspace", fixture.workspace, "--scope", "project", "--project-id", fixture.projectId, "--accountable-owner-id", "owner:memory-filter-test"];
  const previousSource = "docs/old-standards.md";
  const target = await cli(["knowledge-capture", ...common, "--at", "2026-08-11T15:08:01Z", "--external-key", "INIT004-REMOVED-CARD",
    "--category", "standards", "--kind", "fact", "--subject", "Replaced standards card", "--summary", "This card was replaced.",
    "--snippet", "A removed target outside the selected category.", "--tags", "legacy,standards",
    "--source-references", previousSource, "--body", "Removed card body."], fixture.deviceEnv);
  const successor = await cli(["knowledge-capture", ...common, "--at", "2026-08-11T15:08:02Z", "--external-key", "INIT004-CURRENT-CARD",
    "--category", "workflow", "--kind", "fact", "--subject", "Current workflow card", "--summary", "This card supersedes the standards card.",
    "--snippet", "The current workflow card points to its replaced predecessor.", "--tags", "current,workflow", "--supersedes", target.id,
    "--source-references", "docs/current-workflow.md", "--body", "Current workflow body."], fixture.deviceEnv);
  await cli(["knowledge-capture", ...common, "--at", "2026-08-11T15:08:03Z", "--external-key", "INIT004-OTHER-CARD",
    "--category", "standards", "--kind", "fact", "--subject", "Current standards card", "--summary", "A current card in a different category.",
    "--snippet", "This card is outside the active filter.", "--tags", "standards", "--body", "Current standards body."], fixture.deviceEnv);
  const listing = await readKnowledge("knowledge-list", "--status", "removed");
  assert.equal(listing.exitCode, 0);
  const tombstone = JSON.parse(listing.stdout).records.find(({ id }) => id === target.id);
  assert.equal(tombstone.status, "removed");
  assert.equal(tombstone.removal.supersededBy, successor.id);
  assert.equal(tombstone.sourceReferences, undefined);
  assert.equal(tombstone.category, undefined);
  const removedBody = await readKnowledge("knowledge-body", "--id", target.id);
  assert.equal(removedBody.exitCode, 1);
  assert.equal(JSON.parse(removedBody.stderr).reasonCode, "KNOWLEDGE_CARD_REMOVED");

  const { url } = await startPortal(fixture);
  const browser = await launchBrowser(t, chromium, { headless: true,
    ...(process.env.TCRN_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.TCRN_CHROMIUM_EXECUTABLE_PATH } : {}) });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
  browserResources(t).defer(() => context.close());
  const page = await context.newPage();
  const traffic = [];
  const pendingResponses = [];
  const states = {};
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("request", request => {
    if (new URL(request.url()).pathname.startsWith("/api/knowledge")) traffic.push({ kind: "request", method: request.method(), url: request.url() });
  });
  page.on("response", response => {
    if (!new URL(response.url()).pathname.startsWith("/api/knowledge")) return;
    const row = { kind: "response", status: response.status(), url: response.url() };
    traffic.push(row);
    pendingResponses.push(response.text().then(text => { row.body = text; }, error => { row.bodyError = error.message; }));
  });
  if (evidenceDirectory) {
    await mkdir(evidenceDirectory, { recursive: true });
    t.after(async () => {
      await Promise.all(pendingResponses);
      const evidence = { source: successor.id, target: target.id, tombstone, states, browserApiTraffic: traffic, pageErrors };
      await writeFile(join(evidenceDirectory, "knowledge-supersedes-filter.json"), `${JSON.stringify(evidence, null, 2)}\n`, "utf8");
      await writeFile(join(evidenceDirectory, "knowledge-cli.json"), `${JSON.stringify(cliTraffic, null, 2)}\n`, "utf8");
    });
  }

  const category = page.getByRole("combobox", { name: "Category" });
  const inspector = page.locator(".atelier-inspector");
  const listRows = page.locator(".atelier-list-pane .atelier-record-link");
  const capture = async (name) => {
    states[name] = { url: page.url(), category: await category.inputValue(),
      rows: await listRows.allTextContents(), tab: await page.getByRole("tab", { selected: true }).innerText(),
      inspector: await inspector.allInnerTexts() };
    if (evidenceDirectory) {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: join(evidenceDirectory, `knowledge-${name}.png`), fullPage: true, animations: "disabled" });
    }
  };
  await openTestPage(page, `${url}#/knowledge/${encodeURIComponent(successor.id)}`);
  await category.selectOption("workflow");
  await inspector.getByRole("heading", { name: "Current workflow card", exact: true }).waitFor();
  assert.equal(traffic.some(row => new URL(row.url).pathname === "/api/knowledge/body"), false);
  const [body] = await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname === "/api/knowledge/body"),
    inspector.getByRole("button", { name: "View", exact: true }).click(),
  ]);
  assert.equal(body.status(), 200);
  await inspector.getByText("Current workflow body.", { exact: true }).waitFor();
  await capture("current-body");
  await inspector.getByRole("button", { name: "Replaced standards card", exact: true }).click();
  await inspector.getByRole("heading", { name: "Replaced standards card", exact: true }).waitFor();
  await capture("supersedes-filter");
  assert.ok(page.url().includes(encodeURIComponent(target.id)));
  assert.equal(states["supersedes-filter"].category, "workflow");
  assert.equal(await inspector.getByText("Removed", { exact: true }).isVisible(), true,
    "the removed status must appear inside the detail panel");
  assert.equal(states["supersedes-filter"].tab, "Current");
  assert.deepEqual(states["supersedes-filter"].rows, ["Current workflow card"]);
  const sourceFact = inspector.locator(".atelier-facts > div").filter({ has: page.getByText("Source", { exact: true }) });
  const successorLink = sourceFact.getByRole("button", { name: "Current workflow card", exact: true });
  assert.equal(await successorLink.isVisible(), true);
  const [removedDetail] = states["supersedes-filter"].inspector;
  assert.ok(removedDetail.includes(tombstone.removal.actor));
  assert.ok(removedDetail.includes(tombstone.removal.basis));
  assert.equal(removedDetail.includes(previousSource), false);
  assert.equal(removedDetail.includes("All projects"), false);
  assert.equal(await inspector.getByRole("button", { name: "View", exact: true }).count(), 0);

  await successorLink.press("Enter");
  await inspector.getByRole("heading", { name: "Current workflow card", exact: true }).waitFor();
  assert.ok(page.url().includes(encodeURIComponent(successor.id)));
  assert.equal(await category.inputValue(), "workflow");
  await page.goBack();
  await inspector.getByRole("heading", { name: "Replaced standards card", exact: true }).waitFor();
  await inspector.getByRole("button", { name: "List", exact: true }).press("Enter");
  await page.waitForURL("**/#/knowledge");
  await inspector.getByRole("heading", { name: "Current workflow card", exact: true }).waitFor();
  await capture("returned-list");
  assert.equal(states["returned-list"].category, "workflow");
  assert.deepEqual(states["returned-list"].rows, ["Current workflow card"]);
  assert.equal(states["returned-list"].tab, "Current");
  assert.equal(traffic.some(row => new URL(row.url).searchParams.get("id") === target.id), false);

  await page.getByRole("searchbox", { name: "Search subject, summary or source" }).fill("no matching knowledge");
  await page.getByText("No results", { exact: true }).waitFor();
  await capture("empty");
  assert.equal(states.empty.category, "workflow");
  assert.deepEqual(states.empty.rows, []);
  assert.deepEqual(pageErrors, []);
});
