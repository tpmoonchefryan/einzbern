// SPDX-License-Identifier: Apache-2.0
import { openTestPage } from "./portal-support.mjs";
// Browser configuration checks run when the host supplies its existing Playwright module.
import assert from "node:assert/strict";
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createConfigBackupInventoryFixture } from "../../tests/helpers/config-backup-fixture.mjs";
import { lockPath, withFileLock } from "../../scripts/lib/registry-lock.mjs";
import { TEST_ACTOR, cli, readBoot, readOptions, request, browserResources, browserScratch, launchBrowser, startPortal, test, writeOptions } from "./portal-support.mjs";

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
const PLAYWRIGHT_SKIP = !chromium ? "Playwright is not installed; run with TCRN_PLAYWRIGHT_MODULE from the host acceptance tools." : false;
const LEGACY_ENGINE_CLI = process.env.TCRN_LEGACY_ENGINE_CLI ?? null;

async function readPortalRoute(portal, route) {
  const incoming = route.request();
  const url = new URL(incoming.url());
  assert.equal(url.origin, new URL(portal.url).origin);
  const { response, body } = await request(portal.url, url.pathname + url.search, {
    method: incoming.method(), headers: incoming.headers(), body: incoming.postData() ?? undefined,
  });
  const target = response.headers.get("x-portal-served-target");
  return { status: response.status, headers: target ? { "x-portal-served-target": target } : {}, json: body };
}

const EVIDENCE_DIRECTORY = process.env.TCRN_MODEL_HOSTS_EVIDENCE_DIR ?? null;
const RULE_ORDER_EVIDENCE_DIRECTORY = process.env.TCRN_RULES_ORDER_EVIDENCE_DIR ?? null;
const FIXTURE_TIME = "2026-12-01T12:00:00Z";
const policyFor = (host) => ({
  categories: [{ order: 10, id: "main", name: "Main", description: "" }],
  tiers: [
    { order: 10, category: "main", runner: host, model: "audit-model-one", effort: "high", note: "seed" },
    { order: 20, category: "main", runner: host, model: "audit-model-spare", effort: "high", note: "seed" },
  ],
  escalation: { enabled: false, threshold: 2, ceiling: "main" },
});

function captureApi(page) {
  const rows = [];
  const pending = [];
  const isApi = (url) => new URL(url).pathname.startsWith("/api/");
  page.on("request", (requestEvent) => {
    if (!isApi(requestEvent.url())) return;
    rows.push({ kind: "request", method: requestEvent.method(), url: requestEvent.url(), body: requestEvent.postData() });
  });
  page.on("response", (responseEvent) => {
    if (!isApi(responseEvent.url())) return;
    pending.push((async () => {
      let body = null;
      try { body = await responseEvent.text(); } catch { body = "<response body unavailable>"; }
      rows.push({ kind: "response", method: responseEvent.request().method(), url: responseEvent.url(), status: responseEvent.status(), body });
    })());
  });
  return { rows, flush: async () => { await Promise.all(pending); } };
}

async function createOrderRule(portal, boot, { id, title, order }) {
  const body = { action: "create", title, body: `${title} is an isolated rule-order test fixture.`, order };
  const result = await request(portal.url, `/api/rules/${encodeURIComponent(id)}`, writeOptions(boot.token, "POST", body));
  assert.equal(result.response.status, 200, result.body.reasonCode);
  return { request: body, status: result.response.status, receipt: result.body };
}

async function updateOrderRule(portal, boot, id, order) {
  const body = { action: "update", order };
  const result = await request(portal.url, `/api/rules/${encodeURIComponent(id)}`, writeOptions(boot.token, "POST", body));
  assert.equal(result.response.status, 200, result.body.reasonCode);
  return { request: body, status: result.response.status, receipt: result.body };
}

async function readRuleOrderState(portal, boot, fixture) {
  const api = await request(portal.url, "/api/rules", readOptions(boot.token));
  assert.equal(api.response.status, 200, api.body.reasonCode);
  const engine = await cli(["rule-list", "--project", fixture.proseRoot], fixture.deviceEnv);
  return {
    api: { reasonCode: api.body.reasonCode, version: api.body.version, rules: api.body.rules },
    engine: { reasonCode: engine.reasonCode, version: engine.version, rules: engine.rules },
  };
}

function ruleById(state, id) {
  const result = state.find((rule) => rule.id === id);
  assert.ok(result, `Expected ${id} in the rules readback`);
  return result;
}

function orderReorderRequests(traffic) {
  return traffic.rows.filter((entry) => entry.kind === "request" && entry.method === "POST"
    && new URL(entry.url).pathname === "/api/rules/reorder");
}

async function saveRuleOrderEvidence(name, evidence, page, fullPage = false) {
  if (!RULE_ORDER_EVIDENCE_DIRECTORY) return;
  const rawDirectory = join(RULE_ORDER_EVIDENCE_DIRECTORY, "raw");
  const screenshotDirectory = join(RULE_ORDER_EVIDENCE_DIRECTORY, "screenshots");
  await Promise.all([
    mkdir(rawDirectory, { recursive: true }),
    mkdir(screenshotDirectory, { recursive: true }),
  ]);
  const screenshot = join(screenshotDirectory, `${name}.png`);
  await page.screenshot({ path: screenshot, fullPage });
  await appendFile(join(rawDirectory, "browser.ndjson"), `${JSON.stringify({ id: name, ...evidence, screenshot })}\n`);
}

async function capturePage(page, name) {
  if (!EVIDENCE_DIRECTORY) return null;
  await mkdir(EVIDENCE_DIRECTORY, { recursive: true });
  await page.evaluate(() => document.fonts?.ready);
  const screenshot = `${EVIDENCE_DIRECTORY}/${name}.png`;
  await page.screenshot({ path: screenshot, fullPage: false });
  return {
    screenshot,
    url: page.url(),
    title: await page.title(),
    text: await page.locator("body").innerText(),
    accessibility: await page.locator("body").ariaSnapshot().catch(() => null),
    settings: await page.locator("[data-setting]").evaluateAll((rows) => rows.map((row) => ({
      key: row.dataset.setting, row: row.getBoundingClientRect().toJSON(),
      input: row.querySelector("input,select,textarea")?.getBoundingClientRect().toJSON(),
    }))),
    controls: await page.locator("button, [role=tab], input").evaluateAll((elements) => elements.map((element) => ({
      tag: element.tagName.toLowerCase(), role: element.getAttribute("role"), label: element.getAttribute("aria-label"),
      text: element.innerText, value: element.value, disabled: element.disabled,
    }))),
  };
}

async function seedFixture(fixture, hosts = ["dsh", "codex", "kiro", "audit-host"], cliPath) {
  const invoke = (args) => cli(args, fixture.deviceEnv, cliPath);
  const decision = await invoke([
    "minutes-record", "--workspace", fixture.workspace, "--project-id", fixture.projectId,
    "--at", FIXTURE_TIME, "--external-key", "STORY-045-HOST-POLICY-AUTH",
    "--title", "Authorize model policy fixture", "--summary", "Authorize isolated host policy fixtures.",
    "--decisions", "Set models.engine-policy for the audited hosts in this isolated device.",
    "--decided-by", "owner:governance", "--actor", TEST_ACTOR,
  ]);
  for (const host of hosts) {
    const saved = await invoke([
      "engine-model-policy-set", "--workspace", fixture.workspace, "--host", host,
      "--policy", JSON.stringify(policyFor(host)), "--at", FIXTURE_TIME,
      "--actor", TEST_ACTOR, "--decided-in", `${decision.id}#D1`,
    ]);
    if (saved.reasonCode !== "ENGINE_MODEL_POLICY_WRITE_COMMITTED") throw new Error(`Unable to seed ${host}: ${saved.reasonCode}`);
  }
  await invoke(["machine-settings-set", "--key", "portal.port", "--value", "9014", "--at", FIXTURE_TIME]);
  return decision.id;
}

async function openSeededPortal(t, browser, label, { legacyEngineCli = null, locale = "en-US", hosts, prepare } = {}) {
  // The previous engine must write its own fixture format floor before testing its Portal contract.
  const cliPath = legacyEngineCli ?? undefined;
  const fixture = await browserScratch(t, `tcrn-atelier-config-${label}-`, `TCRN-ATELIER-CONFIG-${label.toUpperCase()}`, cliPath);
  const decisionId = await seedFixture(fixture, hosts, cliPath);
  const portalOptions = await prepare?.(fixture);
  const portal = await startPortal({ ...fixture, ...portalOptions, env: legacyEngineCli ? { TCRN_WORKFLOW_CLI: legacyEngineCli } : {} });
  const { boot } = await readBoot(portal.url);
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale });
  browserResources(t).defer(() => context.close());
  return { fixture, decisionId, portal, boot, context };
}

async function editTier(page, model, note, cancel = false) {
  const row = page.getByText(model, { exact: true }).locator("xpath=ancestor::*[@role='row' or self::tr][1]");
  await row.getByRole("button", { name: "Edit", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator('[name="note"]').fill(note);
  if (cancel) {
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    return;
  }
  await dialog.locator('button[type="submit"]').click();
}

async function exerciseModelPage(t, browser, label, legacyEngineCli = null) {
  const { decisionId, portal, boot, context } = await openSeededPortal(t, browser, label, { legacyEngineCli });
  const page = await context.newPage();
  const traffic = captureApi(page);
  await openTestPage(page, `${portal.url}#/models`);
  await page.getByRole("tab", { name: "Codex", exact: true }).waitFor();
  await page.getByText("audit-model-one", { exact: true }).first().waitFor();

  const vocabulary = await request(portal.url, "/api/vocabulary", readOptions(boot.token));
  const catalog = await request(portal.url, "/api/model-policy", readOptions(boot.token));
  assert.equal(vocabulary.response.status, 200);
  assert.equal(catalog.response.status, 200);
  const tabs = await page.getByRole("tab").allTextContents();
  assert.deepEqual(tabs, ["General", "Claude Code", "Codex", "Kiro", "Antigravity", "Devin", "OpenCode", "DeepSeek Harness", "Audit host"]);
  assert.equal(catalog.body.hosts.dsh.tiers.length, 2);
  assert.equal(catalog.body.hosts["audit-host"].tiers.length, 2);

  const pageEvidence = { vocabulary: vocabulary.body, catalogHosts: Object.keys(catalog.body.hosts), tabs, captures: {} };
  pageEvidence.captures.models = await capturePage(page, `models-${label}`);
  await page.getByRole("tab", { name: "Audit host", exact: true }).click();
  await page.getByText("audit-model-one", { exact: true }).waitFor();
  pageEvidence.captures.customHost = await capturePage(page, `models-custom-${label}`);
  await editTier(page, "audit-model-spare", `Saved ${label} custom note`);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const customAuthorization = page.getByRole("dialog");
  await customAuthorization.locator('[name="decidedIn"]').fill(`${decisionId}#D1`);
  const customSavedResponse = page.waitForResponse((response) => response.request().method() === "POST" && new URL(response.url()).pathname === "/api/model-policy");
  await customAuthorization.locator('button[type="submit"]').click();
  const customResponse = await customSavedResponse;
  const customResponseBody = await customResponse.json();
  assert.equal(customResponse.status(), 200, customResponseBody.reasonCode);
  assert.equal(customResponseBody.reasonCode, "ENGINE_MODEL_POLICY_WRITE_COMMITTED");
  assert.equal(customResponse.request().postDataJSON().host, "audit-host");
  const customReread = await request(portal.url, "/api/model-policy?host=audit-host", readOptions(boot.token));
  assert.equal(customReread.body.selectedPolicy.tiers[1].note, `Saved ${label} custom note`);
  pageEvidence.customHostSave = { request: customResponse.request().postDataJSON(), response: customResponseBody, reread: customReread.body.selectedPolicy };
  await page.getByRole("tab", { name: "DeepSeek Harness", exact: true }).click();
  await page.getByText("audit-model-one", { exact: true }).waitFor();
  const deepseek = await request(portal.url, "/api/model-policy?host=dsh", readOptions(boot.token));
  assert.deepEqual([deepseek.body.selectedHost, deepseek.body.selectedStatus], ["dsh", "configured"]);
  assert.deepEqual(deepseek.body.selectedPolicy.tiers.map((tier) => tier.model), ["audit-model-one", "audit-model-spare"]);
  assert.deepEqual(deepseek.body.selectedPolicy.tiers.map((tier) => tier.runner), ["dsh", "dsh"]);
  pageEvidence.deepseekBefore = deepseek.body.selectedPolicy;
  pageEvidence.captures.deepseek = await capturePage(page, `models-dsh-${label}`);

  await editTier(page, "audit-model-spare", "Cancelled in tier editor", true);
  assert.equal(await page.getByText("Cancelled in tier editor", { exact: true }).count(), 0);
  await editTier(page, "audit-model-spare", "Unsaved local note for audit");
  await page.getByText("Unsaved local note for audit", { exact: true }).waitFor();
  await page.getByRole("tab", { name: "Kiro", exact: true }).click();
  await page.getByRole("tab", { name: "DeepSeek Harness", exact: true }).click();
  await page.getByText("Unsaved local note for audit", { exact: true }).waitFor();
  await openTestPage(page, `${portal.url}#/settings`);
  await page.getByRole("heading", { name: "Settings", exact: true }).waitFor();
  await openTestPage(page, `${portal.url}#/models`);
  await page.getByText("Unsaved local note for audit", { exact: true }).waitFor({ timeout: 8000 });
  pageEvidence.captures.draftAfterNavigation = await capturePage(page, `models-dsh-draft-return-${label}`);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  assert.equal(await page.getByText("Unsaved local note for audit", { exact: true }).count(), 0);
  await page.getByText("seed", { exact: true }).first().waitFor();

  await editTier(page, "audit-model-spare", `Saved ${label} note`);
  await openTestPage(page, `${portal.url}#/settings`);
  await page.getByRole("heading", { name: "Settings", exact: true }).waitFor();
  await openTestPage(page, `${portal.url}#/models`);
  await page.getByText(`Saved ${label} note`, { exact: true }).waitFor();
  const saveButton = page.getByRole("button", { name: "Save", exact: true });
  await saveButton.click();
  const authorization = page.getByRole("dialog");
  await authorization.locator('[name="decidedIn"]').fill(`${decisionId}#D1`);
  const savedResponse = page.waitForResponse((response) => response.request().method() === "POST" && new URL(response.url()).pathname === "/api/model-policy");
  await authorization.locator('button[type="submit"]').click();
  const response = await savedResponse;
  const responseBody = await response.json();
  assert.equal(response.status(), 200, responseBody.reasonCode);
  assert.equal(responseBody.reasonCode, "ENGINE_MODEL_POLICY_WRITE_COMMITTED");
  const reread = await request(portal.url, "/api/model-policy?host=dsh", readOptions(boot.token));
  assert.deepEqual(reread.body.selectedPolicy.tiers.map((tier) => tier.model), ["audit-model-one", "audit-model-spare"]);
  assert.equal(reread.body.selectedPolicy.tiers[1].note, `Saved ${label} note`);
  pageEvidence.save = { request: response.request().postDataJSON(), response: responseBody, reread: reread.body.selectedPolicy };
  pageEvidence.captures.savedDeepseek = await capturePage(page, `models-dsh-saved-${label}`);

  await traffic.flush();
  pageEvidence.browserApiTraffic = traffic.rows;
  if (EVIDENCE_DIRECTORY) await writeFile(`${EVIDENCE_DIRECTORY}/browser-${label}.json`, `${JSON.stringify(pageEvidence, null, 2)}\n`);
  return { portal, boot, context, page, pageEvidence };
}

test("STORY-045 AC1/AC2: model tabs read and write v1/v2 host keys, keep drafts, and reset the device port", { skip: PLAYWRIGHT_SKIP }, async (t) => {
  const browser = await launchBrowser(t, chromium, { headless: true,
    ...(process.env.TCRN_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.TCRN_CHROMIUM_EXECUTABLE_PATH } : {}) });

  const v2 = await exerciseModelPage(t, browser, "v2");
  assert.equal(v2.pageEvidence.vocabulary.schemaVersion, "tcrn.vocabulary.v2");
  assert.ok(v2.pageEvidence.vocabulary.modelPolicyHosts.includes("dsh"));
  assert.equal(v2.pageEvidence.vocabulary.modelPolicyHosts.includes("deepseek-harness"), false);

  if (LEGACY_ENGINE_CLI) {
    const v1 = await exerciseModelPage(t, browser, "v1", LEGACY_ENGINE_CLI);
    assert.equal(v1.pageEvidence.vocabulary.schemaVersion, "tcrn.vocabulary.v1");
    assert.equal(Object.hasOwn(v1.pageEvidence.vocabulary, "modelPolicyHosts"), false);
    assert.deepEqual(v1.pageEvidence.save.request.host, "dsh");
  }

  const port = v2.page.locator('[data-setting="portal.port"]');
  await openTestPage(v2.page, `${v2.portal.url}#/settings`);
  await v2.page.getByRole("tab", { name: "Atelier", exact: true }).click();
  await port.waitFor();
  assert.equal(await port.locator("input").inputValue(), "9014");
  const initialPortPage = await capturePage(v2.page, "settings-port-before-reset");
  const pointerReset = v2.page.waitForResponse((response) => response.request().method() === "POST" && new URL(response.url()).pathname === "/api/machine-settings");
  await port.getByRole("button", { name: "Reset", exact: true }).click();
  const pointerReceipt = await pointerReset;
  const pointerBody = await pointerReceipt.json();
  assert.equal(pointerReceipt.status(), 200, pointerBody.reasonCode);
  assert.equal(pointerBody.readback.currentValue, null);
  await v2.page.reload();
  await v2.page.getByRole("tab", { name: "Atelier", exact: true }).click();
  await v2.page.locator('[data-setting="portal.port"]').waitFor();
  assert.equal(await v2.page.locator('[data-setting="portal.port"] input').inputValue(), "");

  const resetAgain = await request(v2.portal.url, "/api/machine-settings", writeOptions(v2.boot.token, "POST", { key: "portal.port", value: "9014" }));
  assert.equal(resetAgain.response.status, 200, resetAgain.body.reasonCode);
  await v2.page.reload();
  await v2.page.getByRole("tab", { name: "Atelier", exact: true }).click();
  const keyboardRow = v2.page.locator('[data-setting="portal.port"]');
  await keyboardRow.waitFor();
  const resetButton = keyboardRow.getByRole("button", { name: "Reset", exact: true });
  const keyboardReset = v2.page.waitForResponse((response) => response.request().method() === "POST" && new URL(response.url()).pathname === "/api/machine-settings");
  await resetButton.focus();
  await resetButton.press("Enter");
  const keyboardReceipt = await keyboardReset;
  const keyboardBody = await keyboardReceipt.json();
  assert.equal(keyboardReceipt.status(), 200, keyboardBody.reasonCode);
  assert.equal(keyboardBody.readback.currentValue, null);
  const machineReadback = await request(v2.portal.url, "/api/machine-settings", readOptions(v2.boot.token));
  assert.equal(machineReadback.body.settings.find((setting) => setting.key === "portal.port").currentValue, null);
  await v2.page.reload();
  await v2.page.getByRole("tab", { name: "Atelier", exact: true }).click();
  await v2.page.locator('[data-setting="portal.port"]').waitFor();
  assert.equal(await v2.page.locator('[data-setting="portal.port"] input').inputValue(), "");

  const portEvidence = {
    initialValue: "9014",
    initialPage: initialPortPage,
    pointerReset: pointerBody,
    rearm: resetAgain.body,
    keyboardReset: keyboardBody,
    apiReadback: machineReadback.body.settings.find((setting) => setting.key === "portal.port"),
    reopenedValue: await v2.page.locator('[data-setting="portal.port"] input').inputValue(),
    screenshot: await capturePage(v2.page, "settings-port-reset"),
  };
  if (EVIDENCE_DIRECTORY) {
    await writeFile(`${EVIDENCE_DIRECTORY}/device-port-reset.json`, `${JSON.stringify(portEvidence, null, 2)}\n`);
  }
});

async function browserWrite(page, path, click, expectedStatus = 200) {
  const pending = page.waitForResponse((response) => response.request().method() === "POST" && new URL(response.url()).pathname === path);
  await click.click();
  const response = await pending;
  const body = await response.json();
  assert.equal(response.status(), expectedStatus, body.reasonCode);
  return { request: response.request().postDataJSON(), response: body, status: response.status() };
}

async function saveModelPolicy(page, decisionId) {
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const authorization = page.getByRole("dialog");
  await authorization.locator('[name="decidedIn"]').fill(`${decisionId}#D1`);
  const saved = await browserWrite(page, "/api/model-policy", authorization.locator('button[type="submit"]'));
  assert.equal(saved.response.reasonCode, "ENGINE_MODEL_POLICY_WRITE_COMMITTED");
  await authorization.waitFor({ state: "hidden" });
  return saved;
}

test("STORY-036: model groups retain categories, host overrides and Codex conditions", { skip: PLAYWRIGHT_SKIP }, async (t) => {
  const browser = await launchBrowser(t, chromium);
  const { decisionId, portal, context, boot } = await openSeededPortal(t, browser, "model-groups", {
    hosts: ["codex", "claude-code", "general"],
    prepare: (fixture) => cli(["machine-settings-set", "--key", "execution.codexDualConversation", "--value", "true",
      "--at", FIXTURE_TIME], fixture.deviceEnv).then(() => ({})),
  });
  const page = await context.newPage();
  const traffic = captureApi(page);
  const modelTab = (name) => page.getByRole("tab", { name, exact: true });
  const setting = (key) => page.locator(`[data-setting="${key}"]`);
  const snapshots = {};
  await openTestPage(page, `${portal.url}#/models`);
  const dual = setting("execution.codexDualConversation");
  const polling = setting("execution.codexAllowNonCoordinatorPolling");
  await polling.waitFor();
  snapshots.codex = await capturePage(page, "model-group-codex");
  await dual.getByRole("switch").click();
  const dualOff = await browserWrite(page, "/api/machine-settings", dual.getByRole("button", { name: "Save", exact: true }));
  assert.equal(dualOff.response.readback.currentValue, "false");
  await polling.waitFor({ state: "hidden" });
  await dual.waitFor();
  snapshots.codexOff = await capturePage(page, "model-group-codex-off");

  await modelTab("Claude Code").click();
  const quota = setting("models.quota.fiveHourParallelOffPercent");
  await quota.waitFor();
  assert.match(await quota.innerText(), /Inherited · General: 75/u);
  snapshots.claude = await capturePage(page, "model-group-claude");
  await quota.locator("input").fill("70");
  const overrideSave = await saveModelPolicy(page, decisionId);
  assert.equal(overrideSave.request.host, "claude-code");
  const override = (await request(portal.url, "/api/model-policy?host=claude-code", readOptions(boot.token))).body;
  assert.equal(override.selectedPolicy.quota.fiveHourParallelOffPercent, 70);
  await quota.locator("input").fill("");
  await saveModelPolicy(page, decisionId);
  const inherited = (await request(portal.url, "/api/model-policy?host=claude-code", readOptions(boot.token))).body;
  assert.equal(inherited.selectedPolicy.quota?.fiveHourParallelOffPercent, undefined);
  await quota.locator("input").waitFor();
  assert.match(await quota.innerText(), /Inherited · General: 75/u);
  assert.equal(await setting("execution.maxConcurrentHeavyRuns").count(), 0);

  await modelTab("Kiro").click();
  await page.getByText("Kiro has no tiers configured", { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Edit", exact: true }).count(), 0);
  snapshots.kiro = await capturePage(page, "model-group-kiro");

  await modelTab("general").click();
  await page.getByText("audit-model-one", { exact: true }).waitFor();
  assert.equal((await request(portal.url, "/api/model-policy?host=general", readOptions(boot.token))).body.selectedHost, "general");

  await modelTab("General").click();
  await setting("execution.maxConcurrentHeavyRuns").waitFor();
  snapshots.general = await capturePage(page, "model-group-general");
  const categories = page.locator(".atelier-model-categories");
  const beforeCodex = (await request(portal.url, "/api/model-policy?host=codex", readOptions(boot.token))).body;
  const beforeClaude = (await request(portal.url, "/api/model-policy?host=claude-code", readOptions(boot.token))).body;
  const writesBeforeDraft = traffic.rows.filter((event) => event.kind === "request" && event.method === "POST"
    && new URL(event.url).pathname === "/api/model-policy").length;
  const add = () => categories.getByRole("button", { name: "Add to draft", exact: true }).click();
  await add();
  const editor = page.getByRole("dialog");
  assert.match(await editor.innerText(), /This action changes the draft only/u);
  assert.equal(await editor.getByRole("button", { name: "Add to draft", exact: true }).count(), 1);
  await editor.locator('[name="id"]').fill("review");
  await editor.locator('[name="name"]').fill("Review model group");
  await editor.locator('[name="order"]').fill("30");
  snapshots.addCategory = await capturePage(page, "model-group-add-category");
  await editor.locator('button[type="submit"]').click();
  await page.getByText("Review model group", { exact: true }).waitFor();
  const draftCodex = (await request(portal.url, "/api/model-policy?host=codex", readOptions(boot.token))).body;
  assert.equal(draftCodex.storeRevision, beforeCodex.storeRevision, "adding a category changes only the local draft");
  assert.equal(draftCodex.selectedPolicy.categories.some((row) => row.id === "review"), false);
  assert.equal(traffic.rows.filter((event) => event.kind === "request" && event.method === "POST"
    && new URL(event.url).pathname === "/api/model-policy").length, writesBeforeDraft, "Add to draft sends no persistence request");
  await openTestPage(page, `${portal.url}#/settings`);
  await page.getByRole("heading", { name: "Settings", exact: true }).waitFor();
  await openTestPage(page, `${portal.url}#/models`);
  await page.getByText("Review model group", { exact: true }).waitFor();
  await categories.getByRole("button", { name: "Undo changes", exact: true }).click();
  await page.getByText("Review model group", { exact: true }).waitFor({ state: "hidden" });
  const undone = (await request(portal.url, "/api/model-policy?host=codex", readOptions(boot.token))).body;
  assert.deepEqual(undone.selectedPolicy.categories, beforeCodex.selectedPolicy.categories, "Undo discards the unsaved draft");
  assert.equal(traffic.rows.filter((event) => event.kind === "request" && event.method === "POST"
    && new URL(event.url).pathname === "/api/model-policy").length, writesBeforeDraft);
  await add();
  const repeated = page.getByRole("dialog");
  await repeated.locator('[name="id"]').fill("review");
  await repeated.locator('[name="name"]').fill("Review model group");
  await repeated.locator('[name="order"]').fill("30");
  await repeated.locator('button[type="submit"]').click();
  await page.getByText("Review model group", { exact: true }).waitFor();
  const categorySave = await saveModelPolicy(page, decisionId);
  const [shared, sharedCodex] = await Promise.all([
    request(portal.url, "/api/model-policy?host=claude-code", readOptions(boot.token)),
    request(portal.url, "/api/model-policy?host=codex", readOptions(boot.token)),
  ]).then((responses) => responses.map((response) => response.body));
  for (const saved of [shared, sharedCodex]) {
    assert.ok(saved.selectedPolicy.categories.some((row) => row.id === "review" && row.name === "Review model group"));
    assert.ok(saved.storeRevision > beforeClaude.storeRevision, "formal Save commits the shared category list");
  }

  const french = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" });
  browserResources(t).defer(() => french.close());
  const frenchPage = await french.newPage();
  await openTestPage(frenchPage, `${portal.url}#/models`);
  await frenchPage.getByRole("tab", { name: "Codex", exact: true }).waitFor();
  await frenchPage.getByText("audit-model-one", { exact: true }).waitFor();
  const frenchWidth = await frenchPage.evaluate(() => ({
    language: document.documentElement.lang,
    page: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  assert.equal(frenchWidth.language, "fr");
  assert.equal(frenchWidth.page, frenchWidth.viewport);
  snapshots.french = await capturePage(frenchPage, "model-group-french");
  if (EVIDENCE_DIRECTORY) await writeFile(join(EVIDENCE_DIRECTORY, "model-groups.json"),
    JSON.stringify({ snapshots, dualOff, overrideSave, override, inherited, categorySave, shared, frenchWidth }, null, 2) + "\n");
});

async function chooseProject(page, label) {
  await page.locator(".atelier-scope-switch button").click();
  await page.locator(".atelier-project-option").filter({ hasText: label }).click();
  await page.getByRole("button", { name: "Project · " + label, exact: true }).waitFor();
}

test("STORY-034: Rules saves AGENTS.md in its managed output scope from All projects", { skip: PLAYWRIGHT_SKIP }, async (t) => {
  const fixture = await browserScratch(t, "tcrn-atelier-rules-scope-", "TCRN-ATELIER-RULES-SCOPE");
  let portal;
  const original = "# Current instructions\n";
  const updated = "# New instructions\n";
  const otherProjectText = "# Another project's instructions\n";
  const agentsPath = join(fixture.proseRoot, "AGENTS.md");
  const otherAgentsPath = join(fixture.second.project, "AGENTS.md");
  await cli(["machine-settings-set", "--key", "agents.projectRoot", "--value", fixture.proseRoot, "--at", FIXTURE_TIME], fixture.deviceEnv);
  await writeFile(agentsPath, original);
  await writeFile(otherAgentsPath, otherProjectText);
  portal = await startPortal(fixture);
  const browser = await launchBrowser(t, chromium);
  const page = await browser.newPage({ locale: "en-US" });
  const agentsResponse = (method) => page.waitForResponse((response) =>
    response.request().method() === method && new URL(response.url()).pathname === "/api/agents-md");

  const loading = agentsResponse("GET");
  await openTestPage(page, `${portal.url}#/rules`);
  const loaded = await loading;
  assert.equal(new URL(loaded.url()).searchParams.get("scope"), "managed-output");
  const readback = await loaded.json();
  assert.equal(loaded.status(), 200, readback.reasonCode);
  assert.equal(readback.path, agentsPath);
  await page.getByRole("button", { name: "Project · All projects", exact: true }).waitFor();

  const agents = page.locator("section").filter({ has: page.getByRole("heading", { name: "AGENTS.md", exact: true }) });
  await agents.getByRole("button", { name: "Edit", exact: true }).click();
  await agents.getByRole("textbox", { name: "AGENTS.md", exact: true }).fill(updated);
  const saving = agentsResponse("PUT");
  await agents.getByRole("button", { name: "Save", exact: true }).click();
  const saved = await saving;
  const receipt = await saved.json();
  assert.equal(saved.status(), 200, receipt.reasonCode);
  assert.equal(saved.url(), loaded.url());
  assert.deepEqual(saved.request().postDataJSON(), { text: updated, expectedText: original, expectedPath: agentsPath });
  assert.equal(receipt.reasonCode, "PORTAL_AGENTS_MD_WRITTEN");
  assert.equal(receipt.path, agentsPath);
  await agents.getByText(updated.trim(), { exact: true }).waitFor();
  assert.equal(await readFile(agentsPath, "utf8"), updated);
  assert.equal(await readFile(otherAgentsPath, "utf8"), otherProjectText);
});

test("AC-034: Rules stores both library switches through the browser, API, and CLI", { skip: PLAYWRIGHT_SKIP }, async (t) => {
  const fixture = await browserScratch(t, "tcrn-atelier-rule-switches-", "TCRN-ATELIER-RULE-SWITCHES");
  let portal;
  portal = await startPortal(fixture);
  const browser = await launchBrowser(t, chromium, { headless: true,
    ...(process.env.TCRN_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.TCRN_CHROMIUM_EXECUTABLE_PATH } : {}) });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
  browserResources(t).defer(() => context.close());
  const page = await context.newPage();
  const traffic = captureApi(page);
  const { boot } = await readBoot(portal.url);
  const settings = await request(portal.url, "/api/settings", readOptions(boot.token));
  assert.equal(settings.response.status, 200, settings.body.reasonCode);
  const cases = [
    { key: "agents.generation", label: "Write managed sections", on: "managed", off: "none" },
    { key: "agents.sharedNavigation", label: "Write navigation", on: "written", off: "declined" },
  ];
  const evidence = { initial: {}, writes: [], reread: {}, cliReadback: {}, browserApiTraffic: traffic.rows };
  await openTestPage(page, `${portal.url}#/rules`);
  for (const item of cases) {
    const initial = settings.body.settings.find((entry) => entry.key === item.key);
    assert.ok(initial, `${item.key} is available on Rules`);
    assert.equal(initial.layer, "library", `${item.key} belongs to the library`);
    assert.equal(initial.scope, "library", `${item.key} follows the library scope`);
    const startValue = initial.currentValue ?? initial.defaultValue;
    assert.ok([item.on, item.off].includes(startValue), `${item.key} uses a supported value`);
    const control = page.getByRole("switch", { name: item.label, exact: true });
    await control.waitFor();
    assert.equal(await control.isChecked(), startValue === item.on, `${item.key} starts at its read value`);
    const writes = () => traffic.rows.filter(row => row.kind === "request" && row.method === "POST").length;
    const count = writes();
    await page.evaluate(() => {
      window.nativeConfirm = window.confirm;
      window.cancelled = [];
      window.confirm = message => { window.cancelled.push(message); return false; };
    });
    await control.click();
    const cancelled = await page.evaluate(() => { window.confirm = window.nativeConfirm; return window.cancelled; });
    assert.equal(cancelled.length, 1);
    assert.ok(cancelled[0].includes(item.key));
    assert.equal(writes(), count);
    assert.equal(await control.isChecked(), startValue === item.on);
    evidence.initial[item.key] = { value: startValue, layer: initial.layer, scope: initial.scope,
      checked: await control.isChecked() };

    for (const nextValue of [startValue === item.on ? item.off : item.on, startValue]) {
      const responsePromise = page.waitForResponse((response) => response.request().method() === "POST"
        && new URL(response.url()).pathname === "/api/settings"
        && response.request().postDataJSON()?.key === item.key);
      await control.click();
      const response = await responsePromise;
      const receipt = await response.json();
      assert.equal(response.status(), 200, receipt.reasonCode);
      assert.equal(receipt.readback.key, item.key);
      assert.equal(receipt.readback.currentValue, nextValue);
      const apiReadback = await request(portal.url, "/api/settings", readOptions(boot.token));
      assert.equal(apiReadback.response.status, 200, apiReadback.body.reasonCode);
      assert.equal(apiReadback.body.settings.find((entry) => entry.key === item.key)?.currentValue, nextValue);
      const cliReadback = await cli(["settings-catalog", "--workspace", fixture.workspace, "--project-id", fixture.projectId], fixture.deviceEnv);
      assert.equal(cliReadback.settings.find((entry) => entry.key === item.key)?.currentValue, nextValue);
      assert.equal(await control.isChecked(), nextValue === item.on, `${item.key} reflects the saved value`);
      evidence.writes.push({ key: item.key, request: response.request().postDataJSON(), status: response.status(), receipt,
        apiReadback: apiReadback.body.settings.find((entry) => entry.key === item.key),
        cliReadback: cliReadback.settings.find((entry) => entry.key === item.key) });
      evidence.reread[item.key] = apiReadback.body.settings.find((entry) => entry.key === item.key);
      evidence.cliReadback[item.key] = cliReadback.settings.find((entry) => entry.key === item.key);
    }
  }

  await page.reload();
  for (const item of cases) {
    const control = page.getByRole("switch", { name: item.label, exact: true });
    await control.waitFor();
    assert.equal(await control.isChecked(), evidence.initial[item.key].checked, `${item.key} persists after reload`);
  }
  evidence.finalPage = await capturePage(page, "ac034-rule-switches-final");
  await traffic.flush();
  evidence.browserApiTraffic = traffic.rows;
  if (EVIDENCE_DIRECTORY) await writeFile(join(EVIDENCE_DIRECTORY, "ac034-rule-switches.json"), `${JSON.stringify(evidence, null, 2)}\n`);
});

test("STORY-060: rule drops back into the same displayed position do not write or renumber sparse orders", { skip: PLAYWRIGHT_SKIP }, async (t) => {
  const fixture = await browserScratch(t, "tcrn-atelier-rule-noop-", "TCRN-ATELIER-RULE-NOOP");
  let portal;
  portal = await startPortal(fixture);
  let { boot } = await readBoot(portal.url);
  const seedWrites = [];
  for (const rule of [
    { id: "custom-alpha", title: "Alpha", order: 50 },
    { id: "custom-beta", title: "Beta", order: 51 },
    { id: "custom-gamma", title: "Gamma", order: 120 },
  ]) seedWrites.push(await createOrderRule(portal, boot, rule));
  const browser = await launchBrowser(t, chromium, { headless: true,
    ...(process.env.TCRN_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.TCRN_CHROMIUM_EXECUTABLE_PATH } : {}) });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
  browserResources(t).defer(() => context.close());
  const page = await context.newPage();
  const traffic = captureApi(page);
  const evidence = { story: "060", seedWrites, initial: null, noops: [], afterDelta: null, actualMove: null, lostResponseRetry: null, browserApiTraffic: null };
  await openTestPage(page, `${portal.url}#/rules`);
  const row = (title) => page.getByRole("row").filter({ has: page.getByText(title, { exact: true }) });
  await row("Alpha").waitFor();
  await row("Beta").waitFor();
  await row("Gamma").waitFor();
  const initial = await readRuleOrderState(portal, boot, fixture);
  evidence.initial = initial;
  assert.deepEqual(["custom-alpha", "custom-beta", "custom-gamma"].map((id) => ruleById(initial.api.rules, id).order), [50, 51, 120]);

  const betaGrip = row("Beta").locator(".atelier-sort-grip");
  const gammaTarget = row("Gamma").locator(".atelier-rule-drop-target");
  await betaGrip.dragTo(gammaTarget, { targetPosition: { x: 8, y: 2 } });
  await page.waitForTimeout(150);
  assert.equal(orderReorderRequests(traffic).length, 0, "dropping Beta on Gamma's upper half keeps the displayed order unchanged");
  assert.equal(await page.locator("[data-rule-order-feedback]").count(), 0, "a no-op drop does not show a saved receipt");
  const upperNoopRead = await readRuleOrderState(portal, boot, fixture);
  assert.deepEqual(["custom-alpha", "custom-beta", "custom-gamma"].map((id) => ruleById(upperNoopRead.engine.rules, id).order), [50, 51, 120]);
  evidence.noops.push({ gesture: "Beta dropped on Gamma upper half", reorderPostCount: orderReorderRequests(traffic).length, readback: upperNoopRead });

  await page.reload();
  await row("Beta").waitFor();
  const alphaTarget = row("Alpha").locator(".atelier-rule-drop-target");
  const alphaBox = await alphaTarget.boundingBox();
  await row("Beta").locator(".atelier-sort-grip").dragTo(alphaTarget, {
    targetPosition: { x: Math.max(4, Math.floor(alphaBox.width / 2)), y: Math.max(1, alphaBox.height - 2) },
  });
  await page.waitForTimeout(150);
  assert.equal(orderReorderRequests(traffic).length, 0, "dropping Beta on Alpha's lower half keeps the displayed order unchanged");
  assert.equal(await page.locator("[data-rule-order-feedback]").count(), 0, "the second no-op still has no saved receipt");
  const lowerNoopRead = await readRuleOrderState(portal, boot, fixture);
  assert.deepEqual(["custom-alpha", "custom-beta", "custom-gamma"].map((id) => ruleById(lowerNoopRead.engine.rules, id).order), [50, 51, 120]);
  evidence.noops.push({ gesture: "Beta dropped on Alpha lower half", reorderPostCount: orderReorderRequests(traffic).length, readback: lowerNoopRead });

  ({ boot } = await readBoot(portal.url));
  const deltaWrite = await createOrderRule(portal, boot, { id: "custom-delta", title: "Delta", order: 100 });
  evidence.deltaWrite = deltaWrite;
  evidence.afterDelta = await readRuleOrderState(portal, boot, fixture);
  assert.equal(ruleById(evidence.afterDelta.engine.rules, "custom-gamma").order, 120);
  assert.equal(ruleById(evidence.afterDelta.engine.rules, "custom-delta").order, 100);
  await page.reload();
  await row("Delta").waitFor();
  const displayedTitles = await page.locator(".atelier-rule-drop-target").allInnerTexts();
  assert.ok(displayedTitles.findIndex((title) => title.trim() === "Delta") < displayedTitles.findIndex((title) => title.trim() === "Gamma"),
    "the inserted order-100 Delta remains before Gamma at 120");

  const postsBeforeMove = orderReorderRequests(traffic).length;
  const movedResponsePromise = page.waitForResponse((response) => response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/rules/reorder");
  await row("Beta").locator(".atelier-sort-handle").first().click();
  const movedResponse = await movedResponsePromise;
  const movedReceipt = await movedResponse.json();
  assert.equal(movedResponse.status(), 200, movedReceipt.reasonCode);
  await page.locator('[data-rule-order-feedback="saved-ready"]').waitFor();
  assert.equal(orderReorderRequests(traffic).length - postsBeforeMove, 1, "an actual move sends one reorder POST");
  const afterMove = await readRuleOrderState(portal, boot, fixture);
  assert.ok(ruleById(afterMove.api.rules, "custom-beta").order < ruleById(afterMove.api.rules, "custom-alpha").order);
  evidence.actualMove = { request: movedResponse.request().postDataJSON(), status: movedResponse.status(), receipt: movedReceipt, readback: afterMove };

  let loseNextReorderResponse = true;
  await page.route("**/api/rules/reorder", async (route) => {
    if (loseNextReorderResponse) {
      loseNextReorderResponse = false;
      await route.abort("connectionreset");
      return;
    }
    await route.continue();
  });
  const postsBeforeLostResponse = orderReorderRequests(traffic).length;
  const lostRequestPromise = page.waitForRequest((requestEvent) => requestEvent.method() === "POST"
    && new URL(requestEvent.url()).pathname === "/api/rules/reorder");
  await row("Beta").locator(".atelier-sort-handle").nth(1).click();
  const lostRequest = await lostRequestPromise;
  await page.locator('[data-rule-order-feedback="unknown-ready"]').waitFor();
  await page.waitForTimeout(100);
  const postsAfterLostRead = orderReorderRequests(traffic).length;
  assert.equal(postsAfterLostRead - postsBeforeLostResponse, 1, "a lost response is not automatically replayed");
  const afterLostResponse = await readRuleOrderState(portal, boot, fixture);
  assert.ok(ruleById(afterLostResponse.engine.rules, "custom-beta").order < ruleById(afterLostResponse.engine.rules, "custom-alpha").order,
    "the independently read order is unchanged before the explicit retry");
  const explicitRetryPromise = page.waitForResponse((response) => response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/rules/reorder");
  await row("Beta").locator(".atelier-sort-handle").nth(1).click();
  const explicitRetry = await explicitRetryPromise;
  const explicitRetryReceipt = await explicitRetry.json();
  assert.equal(explicitRetry.status(), 200, explicitRetryReceipt.reasonCode);
  await page.locator('[data-rule-order-feedback="saved-ready"]').waitFor();
  const afterExplicitRetry = await readRuleOrderState(portal, boot, fixture);
  assert.ok(ruleById(afterExplicitRetry.engine.rules, "custom-alpha").order < ruleById(afterExplicitRetry.engine.rules, "custom-beta").order);
  evidence.lostResponseRetry = { request: lostRequest.postDataJSON(), clientOutcome: "ATELIER_RESPONSE_UNKNOWN",
    noAutomaticReplayCount: postsAfterLostRead - postsBeforeLostResponse,
    explicitRetryPostCount: orderReorderRequests(traffic).length - postsAfterLostRead,
    independentReadBeforeRetry: afterLostResponse,
    retry: { request: explicitRetry.request().postDataJSON(), status: explicitRetry.status(), receipt: explicitRetryReceipt },
    independentReadAfterRetry: afterExplicitRetry };
  await traffic.flush();
  evidence.browserApiTraffic = traffic.rows;
  await saveRuleOrderEvidence("story-060-noop-drag", evidence, page);
});

test("STORY-061: stale reorder feedback follows the latest GET and disabled reasons describe the displayed neighbors", { skip: PLAYWRIGHT_SKIP }, async (t) => {
  const fixture = await browserScratch(t, "tcrn-atelier-rule-feedback-", "TCRN-ATELIER-RULE-FEEDBACK");
  let portal;
  let portalB;
  portal = await startPortal(fixture);
  const { boot } = await readBoot(portal.url);
  const seedWrites = [];
  for (const [id, body] of [
    ["autonomy", { action: "enable", order: 12 }],
    ["autonomy", { action: "disable" }],
  ]) {
    const result = await request(portal.url, `/api/rules/${id}`, writeOptions(boot.token, "POST", body));
    assert.equal(result.response.status, 200, result.body.reasonCode);
    seedWrites.push({ request: body, status: result.response.status, receipt: result.body });
  }
  for (const rule of [
    { id: "custom-alpha", title: "Alpha", order: 11 },
    { id: "custom-beta", title: "Beta", order: 13 },
    { id: "custom-gamma", title: "Gamma", order: 50 },
    { id: "custom-delta", title: "Delta", order: 51 },
  ]) seedWrites.push(await createOrderRule(portal, boot, rule));
  const browser = await launchBrowser(t, chromium, { headless: true,
    ...(process.env.TCRN_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.TCRN_CHROMIUM_EXECUTABLE_PATH } : {}) });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
  browserResources(t).defer(() => context.close());
  const page = await context.newPage();
  const traffic = captureApi(page);
  const evidence = { story: "061", seedWrites, beforeConflict: null, competingWrite: null, staleResponse: null, conflictRead: null,
    retry: null, afterRetry: null, failedRead: null, recoveredRead: null, disabledReasons: null, browserApiTraffic: null };
  await openTestPage(page, `${portal.url}#/rules`);
  const row = (title) => page.getByRole("row").filter({ has: page.getByText(title, { exact: true }) });
  await row("Alpha").waitFor();
  await row("Beta").waitFor();
  await row("Gamma").waitFor();
  await row("Delta").waitFor();
  evidence.beforeConflict = await readRuleOrderState(portal, boot, fixture);

  portalB = await startPortal(fixture);
  const { boot: bootB } = await readBoot(portalB.url);
  const gammaUpdate = { action: "update", order: 120 };
  const competingWrite = await request(portalB.url, "/api/rules/custom-gamma", writeOptions(bootB.token, "POST", gammaUpdate));
  assert.equal(competingWrite.response.status, 200, competingWrite.body.reasonCode);
  evidence.competingWrite = { request: gammaUpdate, status: competingWrite.response.status, receipt: competingWrite.body,
    readback: await readRuleOrderState(portalB, bootB, fixture) };
  assert.equal(ruleById(evidence.competingWrite.readback.api.rules, "custom-gamma").order, 120);

  const firstConflictWrite = page.waitForResponse((response) => response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/rules/reorder");
  const firstConflictRead = page.waitForResponse((response) => response.request().method() === "GET"
    && new URL(response.url()).pathname === "/api/rules");
  await row("Beta").locator(".atelier-sort-handle").nth(1).click();
  const staleResponse = await firstConflictWrite;
  const staleReceipt = await staleResponse.json();
  assert.equal(staleResponse.status(), 409);
  assert.equal(staleReceipt.reasonCode, "RULE_ORDER_STALE");
  const conflictReadResponse = await firstConflictRead;
  const conflictReadBody = await conflictReadResponse.json();
  assert.equal(conflictReadResponse.status(), 200, conflictReadBody.reasonCode);
  assert.equal(ruleById(conflictReadBody.rules, "custom-gamma").order, 120);
  await page.locator('[data-rule-order-feedback="conflict-ready"]').waitFor();
  assert.match(await page.locator('[data-rule-order-feedback="conflict-ready"]').innerText(), /latest order/u);
  evidence.staleResponse = { request: staleResponse.request().postDataJSON(), status: staleResponse.status(), receipt: staleReceipt };
  evidence.conflictRead = { status: conflictReadResponse.status(), body: conflictReadBody };

  const retryResponsePromise = page.waitForResponse((response) => response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/rules/reorder");
  await row("Beta").locator(".atelier-sort-handle").nth(1).click();
  const retryResponse = await retryResponsePromise;
  const retryReceipt = await retryResponse.json();
  assert.equal(retryResponse.status(), 200, retryReceipt.reasonCode);
  await page.locator('[data-rule-order-feedback="saved-ready"]').waitFor();
  evidence.retry = { request: retryResponse.request().postDataJSON(), status: retryResponse.status(), receipt: retryReceipt };
  evidence.afterRetry = await readRuleOrderState(portal, boot, fixture);

  const alphaDown = row("Alpha").locator(".atelier-sort-handle").nth(1);
  const firstUp = page.locator(".atelier-sort-control").first().locator(".atelier-sort-handle").first();
  const lastDown = page.locator(".atelier-sort-control").last().locator(".atelier-sort-handle").nth(1);
  const alphaDisabledReason = await alphaDown.getAttribute("data-disabled-reason");
  assert.match(alphaDisabledReason ?? "", /adjacent built-in rule/u);
  const firstBoundaryReason = await firstUp.getAttribute("data-disabled-reason");
  const lastBoundaryReason = await lastDown.getAttribute("data-disabled-reason");
  assert.match(firstBoundaryReason ?? "", /first rule/u);
  assert.match(lastBoundaryReason ?? "", /last rule/u);
  evidence.disabledReasons = {
    alphaDown: alphaDisabledReason,
    firstUp: firstBoundaryReason,
    lastDown: lastBoundaryReason,
  };

  const secondGammaUpdate = { action: "update", order: 200 };
  const secondCompetingWrite = await request(portalB.url, "/api/rules/custom-gamma", writeOptions(bootB.token, "POST", secondGammaUpdate));
  assert.equal(secondCompetingWrite.response.status, 200, secondCompetingWrite.body.reasonCode);
  let failNextRulesRead = true;
  await page.route("**/api/rules", async (route) => {
    const requestEvent = route.request();
    if (failNextRulesRead && requestEvent.method() === "GET" && new URL(requestEvent.url()).pathname === "/api/rules") {
      failNextRulesRead = false;
      await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ ok: false, reasonCode: "FIXTURE_READ_UNAVAILABLE" }) });
      return;
    }
    await route.continue();
  });
  const failedConflictWrite = page.waitForResponse((response) => response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/rules/reorder");
  const failedConflictRead = page.waitForResponse((response) => response.request().method() === "GET"
    && new URL(response.url()).pathname === "/api/rules");
  await row("Beta").locator(".atelier-sort-handle").nth(1).click();
  const failedWriteResponse = await failedConflictWrite;
  const failedWriteReceipt = await failedWriteResponse.json();
  assert.equal(failedWriteResponse.status(), 409);
  assert.equal(failedWriteReceipt.reasonCode, "RULE_ORDER_STALE");
  const failedReadResponse = await failedConflictRead;
  const failedReadBody = await failedReadResponse.json();
  assert.equal(failedReadResponse.status(), 503);
  await page.locator('[data-rule-order-feedback="conflict-failed"]').waitFor();
  assert.match(await page.locator('[data-rule-order-feedback="conflict-failed"]').innerText(), /latest order could not be read/u);
  assert.equal(orderReorderRequests(traffic).length, 3, "a failed conflict read does not replay the rejected reorder");
  evidence.failedRead = { write: { request: failedWriteResponse.request().postDataJSON(), status: failedWriteResponse.status(), receipt: failedWriteReceipt },
    read: { status: failedReadResponse.status(), body: failedReadBody }, concurrentWrite: { request: secondGammaUpdate,
      status: secondCompetingWrite.response.status, receipt: secondCompetingWrite.body }, reorderPostCount: orderReorderRequests(traffic).length };

  const recoveryRead = page.waitForResponse((response) => response.request().method() === "GET"
    && new URL(response.url()).pathname === "/api/rules");
  await page.locator('[data-rule-order-feedback="conflict-failed"]').getByRole("button", { name: "Reload current order", exact: true }).click();
  const recoveryResponse = await recoveryRead;
  const recoveryBody = await recoveryResponse.json();
  assert.equal(recoveryResponse.status(), 200, recoveryBody.reasonCode);
  assert.equal(ruleById(recoveryBody.rules, "custom-gamma").order, 200);
  await page.locator('[data-rule-order-feedback="conflict-ready"]').waitFor();
  evidence.recoveredRead = { status: recoveryResponse.status(), body: recoveryBody, independent: await readRuleOrderState(portal, boot, fixture) };
  await traffic.flush();
  evidence.browserApiTraffic = traffic.rows;
  await saveRuleOrderEvidence("story-061-conflict-feedback", evidence, page);
});

test("STORY-062: reorder responses settle through same-page detail navigation and stay inside their rule context", {
  skip: PLAYWRIGHT_SKIP,
  timeout: 210_000,
}, async (t) => {
  const fixture = await browserScratch(t, "tcrn-atelier-rule-detail-settlement-", "TCRN-ATELIER-RULE-DETAIL");
  let portal;
  let portalB;
  let browser;
  let context;
  let activeGate;

  const otherProjectName = "Story 062 other project";
  const otherProject = await cli(["project-create", "--workspace", fixture.workspace,
    "--external-key", "STORY-062-OTHER-PROJECT", "--name", otherProjectName, "--at", FIXTURE_TIME], fixture.deviceEnv);
  assert.ok(otherProject.record.id);
  portal = await startPortal(fixture);
  const { boot } = await readBoot(portal.url);
  const seedWrites = [];
  for (const rule of [
    { id: "custom-alpha", title: "Alpha", order: 50 },
    { id: "custom-beta", title: "Beta", order: 51 },
    { id: "custom-gamma", title: "Gamma", order: 90 },
  ]) seedWrites.push(await createOrderRule(portal, boot, rule));

  browser = await launchBrowser(t, chromium, { headless: true,
    ...(process.env.TCRN_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.TCRN_CHROMIUM_EXECUTABLE_PATH } : {}) });
  context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
  browserResources(t).defer(() => context.close());
  browserResources(t).defer(() => activeGate?.release());
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const traffic = captureApi(page);
  const ruleReadTargets = [];
  page.on("request", (requestEvent) => {
    if (requestEvent.method() !== "GET" || new URL(requestEvent.url()).pathname !== "/api/rules") return;
    const target = JSON.parse(requestEvent.headers()["x-configuration-target"] ?? "null");
    ruleReadTargets.push({ projectId: target?.projectId ?? null, url: requestEvent.url() });
  });
  const evidence = { story: "062", seedWrites, otherProject: otherProject.record, success: null,
    conflict: null, leaveRules: null, changeProject: null, browserApiTraffic: null };
  let heldGate = null;
  const holdNextResponse = () => {
    let resolveObserved;
    let release;
    const observed = new Promise((resolveObservedValue) => { resolveObserved = resolveObservedValue; });
    const released = new Promise((resolveReleased) => { release = resolveReleased; });
    heldGate = { observed, resolveObserved, released, release: () => release() };
    activeGate = heldGate;
    return heldGate;
  };
  await page.route("**/api/rules/reorder", async (route) => {
    const gate = heldGate;
    if (!gate) return route.continue();
    heldGate = null;
    const response = await readPortalRoute(portal, route);
    gate.resolveObserved({ status: response.status, body: response.json, request: route.request().postDataJSON() });
    await gate.released;
    await route.fulfill(response);
    activeGate = null;
  });
  await openTestPage(page, `${portal.url}#/rules`);
  const row = (title) => page.getByRole("row").filter({ has: page.getByText(title, { exact: true }) });
  await row("Alpha").waitFor();
  await row("Beta").waitFor();
  await row("Gamma").waitFor();

  const successGate = holdNextResponse();
  const successDelivered = page.waitForResponse((response) => response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/rules/reorder");
  const successPostsBefore = orderReorderRequests(traffic).length;
  await row("Beta").locator(".atelier-sort-handle").first().click();
  const heldSuccess = await successGate.observed;
  assert.equal(heldSuccess.status, 200, heldSuccess.body.reasonCode);
  assert.equal(orderReorderRequests(traffic).length - successPostsBefore, 1);
  await row("Gamma").locator(".atelier-record-link").click();
  await page.waitForURL(/#\/rules\/custom-gamma$/u);
  await page.getByText("Gamma is an isolated rule-order test fixture.", { exact: true }).waitFor();
  await page.locator('[data-rule-order-feedback="saving"]').waitFor();
  successGate.release();
  const successResponse = await successDelivered;
  const successReceipt = await successResponse.json();
  assert.equal(successResponse.status(), 200, successReceipt.reasonCode);
  try {
    await page.locator('[data-rule-order-feedback="saved-ready"]').waitFor();
  } catch (error) {
    console.error(JSON.stringify({ phase: "same-page-detail-success", hash: await page.evaluate(() => location.hash),
      feedback: await page.locator("[data-rule-order-feedback]").evaluateAll((nodes) => nodes.map((node) => ({
        state: node.getAttribute("data-rule-order-feedback"), text: node.innerText,
      }))), body: (await page.locator("body").innerText()).slice(0, 1800), apiTraffic: traffic.rows }, null, 2));
    throw error;
  }
  const successReadback = await readRuleOrderState(portal, boot, fixture);
  assert.deepEqual(["custom-beta", "custom-alpha", "custom-gamma"].map((id) => ruleById(successReadback.engine.rules, id).order), [11, 12, 13]);
  assert.equal((await page.evaluate(() => location.hash)), "#/rules/custom-gamma", "the detail being viewed remains open after readback");
  const enabledControlsAfterSuccess = await page.locator(".atelier-sort-handle:not(:disabled)").count();
  assert.ok(enabledControlsAfterSuccess > 0, "sorting controls are available after the readback");
  evidence.success = { heldRequest: heldSuccess.request, heldResponse: { status: heldSuccess.status, receipt: heldSuccess.body },
    deliveredResponse: { status: successResponse.status(), receipt: successReceipt }, postCount: orderReorderRequests(traffic).length,
    routeAfter: await page.evaluate(() => location.hash), feedback: await page.locator("[data-rule-order-feedback]").getAttribute("data-rule-order-feedback"),
    enabledSortControls: enabledControlsAfterSuccess, independentReadback: successReadback };
  await saveRuleOrderEvidence("story-062-success-detail", evidence, page);

  portalB = await startPortal(fixture);
  const { boot: bootB } = await readBoot(portalB.url);
  const competingUpdate = { action: "update", order: 120 };
  const competingWrite = await request(portalB.url, "/api/rules/custom-gamma", writeOptions(bootB.token, "POST", competingUpdate));
  assert.equal(competingWrite.response.status, 200, competingWrite.body.reasonCode);

  let failNextRulesRead = true;
  await page.route("**/api/rules", async (route) => {
    const requestEvent = route.request();
    if (failNextRulesRead && requestEvent.method() === "GET" && new URL(requestEvent.url()).pathname === "/api/rules") {
      failNextRulesRead = false;
      await route.fulfill({ status: 503, contentType: "application/json",
        body: JSON.stringify({ ok: false, reasonCode: "STORY_062_CONFLICT_READ_UNAVAILABLE" }) });
      return;
    }
    await route.continue();
  });
  const conflictGate = holdNextResponse();
  const conflictDelivered = page.waitForResponse((response) => response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/rules/reorder");
  const conflictPostsBefore = orderReorderRequests(traffic).length;
  await row("Beta").locator(".atelier-sort-handle").nth(1).click();
  const heldConflict = await conflictGate.observed;
  assert.equal(heldConflict.status, 409, heldConflict.body.reasonCode);
  await row("Gamma").locator(".atelier-record-link").click();
  await page.waitForURL(/#\/rules\/custom-gamma$/u);
  conflictGate.release();
  const conflictResponse = await conflictDelivered;
  const conflictReceipt = await conflictResponse.json();
  assert.equal(conflictResponse.status(), 409, conflictReceipt.reasonCode);
  await page.locator('[data-rule-order-feedback="conflict-failed"]').waitFor();
  assert.match(await page.locator('[data-rule-order-feedback="conflict-failed"]').innerText(), /could not be read/u);
  assert.equal(orderReorderRequests(traffic).length - conflictPostsBefore, 1, "409 and its failed readback do not replay the write");
  const readError = traffic.rows.find((entry) => entry.kind === "response" && entry.method === "GET"
    && new URL(entry.url).pathname === "/api/rules" && entry.status === 503);
  assert.ok(readError, "the browser received the controlled read failure");
  const recoveryReadPromise = page.waitForResponse((response) => response.request().method() === "GET"
    && new URL(response.url()).pathname === "/api/rules");
  await page.locator('[data-rule-order-feedback="conflict-failed"]')
    .getByRole("button", { name: "Reload current order", exact: true }).click();
  const recoveryResponse = await recoveryReadPromise;
  const recoveryBody = await recoveryResponse.json();
  assert.equal(recoveryResponse.status(), 200, recoveryBody.reasonCode);
  assert.equal(ruleById(recoveryBody.rules, "custom-gamma").order, 120);
  await page.locator('[data-rule-order-feedback="conflict-ready"]').waitFor();
  const conflictReadback = await readRuleOrderState(portal, boot, fixture);
  assert.equal(ruleById(conflictReadback.engine.rules, "custom-gamma").body, "Gamma is an isolated rule-order test fixture.");
  assert.equal(await page.evaluate(() => location.hash), "#/rules/custom-gamma", "recovery keeps the same detail open");
  const retryResponsePromise = page.waitForResponse((response) => response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/rules/reorder");
  const postsBeforeExplicitRetry = orderReorderRequests(traffic).length;
  await row("Beta").locator(".atelier-sort-handle").nth(1).click();
  const explicitRetry = await retryResponsePromise;
  const retryReceipt = await explicitRetry.json();
  assert.equal(explicitRetry.status(), 200, retryReceipt.reasonCode);
  await page.locator('[data-rule-order-feedback="saved-ready"]').waitFor();
  assert.equal(orderReorderRequests(traffic).length - postsBeforeExplicitRetry, 1, "the refreshed retry is one user-triggered POST");
  const retryReadback = await readRuleOrderState(portal, boot, fixture);
  assert.equal(ruleById(retryReadback.engine.rules, "custom-gamma").order, 13);
  evidence.conflict = { concurrentUpdate: { request: competingUpdate, status: competingWrite.response.status, receipt: competingWrite.body },
    heldRequest: heldConflict.request, heldResponse: { status: heldConflict.status, receipt: heldConflict.body },
    deliveredResponse: { status: conflictResponse.status(), receipt: conflictReceipt }, readFailure: { status: 503, body: JSON.parse(readError.body) },
    recoveryRead: { status: recoveryResponse.status(), body: recoveryBody, independent: conflictReadback },
    explicitRetry: { request: explicitRetry.request().postDataJSON(), status: explicitRetry.status(), receipt: retryReceipt,
      postCount: orderReorderRequests(traffic).length, independentReadback: retryReadback },
    routeAfter: await page.evaluate(() => location.hash) };
  await saveRuleOrderEvidence("story-062-conflict-recovery-detail", evidence, page);

  const leaveGate = holdNextResponse();
  const leaveDelivered = page.waitForResponse((response) => response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/rules/reorder");
  const leavePostsBefore = orderReorderRequests(traffic).length;
  await row("Beta").locator(".atelier-sort-handle").nth(1).click();
  const heldLeave = await leaveGate.observed;
  assert.equal(heldLeave.status, 200, heldLeave.body.reasonCode);
  await page.evaluate(() => { location.hash = "#/overview"; });
  await page.locator('.atelier-page[data-page="overview"] .atelier-section').first().waitFor();
  leaveGate.release();
  const leaveResponse = await leaveDelivered;
  assert.equal(leaveResponse.status(), 200);
  await page.waitForTimeout(100);
  assert.equal(await page.locator("[data-rule-order-feedback]").count(), 0, "a late response after leaving rules adds no receipt to the new page");
  evidence.leaveRules = { request: heldLeave.request, response: { status: heldLeave.status, receipt: heldLeave.body },
    routeAfter: await page.evaluate(() => location.hash), feedbackCount: await page.locator("[data-rule-order-feedback]").count(),
    postCount: orderReorderRequests(traffic).length, postCountDelta: orderReorderRequests(traffic).length - leavePostsBefore };

  const latestBeforeProjectSwitch = await readRuleOrderState(portal, boot, fixture);
  const projectRulesReload = page.waitForResponse((response) => response.request().method() === "GET"
    && new URL(response.url()).pathname === "/api/rules");
  await page.evaluate(() => { location.hash = "#/rules"; });
  const projectRulesResponse = await projectRulesReload;
  const projectRulesBody = await projectRulesResponse.json();
  assert.equal(projectRulesResponse.status(), 200, projectRulesBody.reasonCode);
  await row("Alpha").waitFor();
  const projectGate = holdNextResponse();
  const projectDelivered = page.waitForResponse((response) => response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/rules/reorder");
  const projectPostsBefore = orderReorderRequests(traffic).length;
  await row("Beta").locator(".atelier-sort-handle").first().click();
  const heldProject = await projectGate.observed;
  if (heldProject.status !== 200) console.error(JSON.stringify({ phase: "project-switch-held-reorder", request: heldProject.request,
    status: heldProject.status, receipt: heldProject.body, sourceRulesReload: projectRulesBody,
    displayedRows: await page.locator(".atelier-rule-drop-target").evaluateAll((nodes) => nodes.map((node) => node.innerText.trim())) }));
  assert.equal(heldProject.status, 200, heldProject.body.reasonCode);
  const projectButton = page.locator(".atelier-scope-switch button");
  await projectButton.press("Enter");
  const projectMenu = page.locator(".atelier-project-popover");
  await projectMenu.waitFor();
  const otherProjectButton = projectMenu.getByRole("button", { name: new RegExp(otherProjectName, "u") });
  let releaseOtherRulesRead;
  let observeOtherRulesReadRequest;
  const otherRulesReadRelease = new Promise((resolve) => { releaseOtherRulesRead = resolve; });
  const otherRulesReadRequest = new Promise((resolve) => { observeOtherRulesReadRequest = resolve; });
  await page.route("**/api/rules", async (route) => {
    const requestEvent = route.request();
    const target = JSON.parse(requestEvent.headers()["x-configuration-target"] ?? "null");
    if (requestEvent.method() === "GET" && target?.projectId === otherProject.record.id) {
      observeOtherRulesReadRequest(requestEvent);
      await otherRulesReadRelease;
      await route.fulfill(await readPortalRoute(portal, route));
      return;
    }
    await route.fallback();
  });
  const scopeResponsePromise = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/configuration-scope"
    && response.request().method() === "POST");
  const otherRulesReadPromise = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/rules"
    && response.request().method() === "GET"
    && JSON.parse(response.request().headers()["x-configuration-target"] ?? "null")?.projectId === otherProject.record.id);
  await Promise.all([scopeResponsePromise, otherProjectButton.press("Enter")]);
  const scopeResponse = await scopeResponsePromise;
  const scopeBody = await scopeResponse.json();
  assert.equal(scopeResponse.status(), 200, scopeBody.reasonCode);
  await page.getByRole("button", { name: "Project · " + otherProjectName, exact: true }).waitFor();
  const otherRulesRequest = await otherRulesReadRequest;
  assert.equal(JSON.parse(otherRulesRequest.headers()["x-configuration-target"]).projectId, otherProject.record.id);
  const otherProjectReadsBeforeRelease = ruleReadTargets.filter((entry) => entry.projectId === otherProject.record.id).length;
  assert.equal(otherProjectReadsBeforeRelease, 1, "the selected project has one rules read in flight before the old response is released");
  projectGate.release();
  const projectResponse = await projectDelivered;
  assert.ok([200, 409].includes(projectResponse.status()), `unexpected late response ${projectResponse.status()}`);
  await page.waitForTimeout(100);
  assert.equal(await page.locator("[data-rule-order-feedback]").count(), 0, "the prior project response settles before new rule data arrives");
  assert.equal(ruleReadTargets.filter((entry) => entry.projectId === otherProject.record.id).length, 1,
    "the late response does not trigger another rules read while the selected project read is pending");
  releaseOtherRulesRead();
  const otherRulesRead = await otherRulesReadPromise;
  const otherRulesBody = await otherRulesRead.json();
  assert.equal(otherRulesRead.status(), 200, otherRulesBody.reasonCode);
  assert.equal(JSON.parse(otherRulesRead.request().headers()["x-configuration-target"]).projectId, otherProject.record.id);
  await page.waitForTimeout(100);
  assert.equal(await page.locator("[data-rule-order-feedback]").count(), 0, "a response from the prior project adds no feedback to the selected project");
  const otherProjectRuleReadCount = ruleReadTargets.filter((entry) => entry.projectId === otherProject.record.id).length;
  assert.equal(otherProjectRuleReadCount, 1, "the late response does not trigger an extra rules read in the new project");
  evidence.changeProject = { fromProjectId: fixture.projectId, toProjectId: otherProject.record.id,
    latestBeforeSwitch: latestBeforeProjectSwitch, sourceRulesReload: { status: projectRulesResponse.status(), body: projectRulesBody },
    scopeResponse: { status: scopeResponse.status(), body: scopeBody },
    rulesRead: { status: otherRulesRead.status(), projectId: JSON.parse(otherRulesRead.request().headers()["x-configuration-target"]).projectId,
      body: otherRulesBody, requestsBeforeLateResponse: otherProjectReadsBeforeRelease, totalRequests: otherProjectRuleReadCount,
      requestTargets: ruleReadTargets },
    request: heldProject.request, response: { status: projectResponse.status(), receipt: await projectResponse.json() },
    postCount: orderReorderRequests(traffic).length, postCountDelta: orderReorderRequests(traffic).length - projectPostsBefore,
    feedbackCount: await page.locator("[data-rule-order-feedback]").count() };

  await traffic.flush();
  evidence.browserApiTraffic = traffic.rows;
  await saveRuleOrderEvidence("story-062-stale-contexts", evidence, page);
});

test("STORY-064: supported legacy and current rule hashes settle 200, real 409, and failed-read retry", {
  skip: PLAYWRIGHT_SKIP,
  timeout: 240_000,
}, async (t) => {
  const fixture = await browserScratch(t, "tcrn-atelier-legacy-rule-order-", "TCRN-ATELIER-LEGACY-RULE-ORDER");
  let portal;
  let portalB;
  let browser;
  let context;

  portal = await startPortal(fixture);
  const { boot } = await readBoot(portal.url);
  const seedWrites = [];
  for (const rule of [
    { id: "custom-alpha", title: "Alpha", order: 50 },
    { id: "custom-beta", title: "Beta", order: 51 },
    { id: "custom-gamma", title: "Gamma", order: 90 },
  ]) seedWrites.push(await createOrderRule(portal, boot, rule));
  portalB = await startPortal(fixture);

  browser = await launchBrowser(t, chromium, { headless: true,
    ...(process.env.TCRN_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.TCRN_CHROMIUM_EXECUTABLE_PATH } : {}) });
  context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
  browserResources(t).defer(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const traffic = captureApi(page);
  const row = (title) => page.getByRole("row").filter({ has: page.getByText(title, { exact: true }) });
  const hashes = ["#prose", "#/prose", "#rules", "#/rules"];
  const countRequests = (method, pathname) => traffic.rows.filter((entry) => entry.kind === "request"
    && entry.method === method && new URL(entry.url).pathname === pathname).length;
  const evidence = { story: "064", hashes: [], seedWrites, failedReadRetry: null };

  for (const [index, hash] of hashes.entries()) {
    const routeStart = traffic.rows.length;
    await openTestPage(page, `${portal.url}${hash}`);
    if (index > 0) await page.reload();
    await row("Alpha").waitFor();
    await row("Beta").waitFor();
    await row("Gamma").waitFor();
    assert.equal(await page.locator('.atelier-page[data-page="rules"]').count(), 1, `${hash} resolves to Rules`);
    const before = await readRuleOrderState(portal, boot, fixture);
    const beforeOrders = ["custom-alpha", "custom-beta", "custom-gamma"].map((id) => ruleById(before.engine.rules, id).order);
    if (index === 0) assert.deepEqual(beforeOrders, [50, 51, 90]);
    else {
      assert.equal(beforeOrders[1] < beforeOrders[0], index % 2 === 1);
      assert.ok(beforeOrders[2] > Math.max(beforeOrders[0], beforeOrders[1]));
    }

    const successPostsBefore = countRequests("POST", "/api/rules/reorder");
    const successReadsBefore = countRequests("GET", "/api/rules");
    const successMoveTitle = index % 2 === 0 ? "Beta" : "Alpha";
    const successWritePromise = page.waitForResponse((response) => response.request().method() === "POST"
      && new URL(response.url()).pathname === "/api/rules/reorder");
    const successReadPromise = page.waitForResponse((response) => response.request().method() === "GET"
      && new URL(response.url()).pathname === "/api/rules");
    await row(successMoveTitle).locator(".atelier-sort-handle").first().click();
    const successResponse = await successWritePromise;
    const successReceipt = await successResponse.json();
    assert.equal(successResponse.status(), 200, successReceipt.reasonCode);
    const successRead = await successReadPromise;
    const successReadBody = await successRead.json();
    assert.equal(successRead.status(), 200, successReadBody.reasonCode);
    await page.locator('[data-rule-order-feedback="saved-ready"]').waitFor();
    assert.equal(countRequests("POST", "/api/rules/reorder") - successPostsBefore, 1, `${hash} sends one successful reorder`);
    assert.equal(countRequests("GET", "/api/rules") - successReadsBefore, 1, `${hash} sends one settlement GET`);
    const afterSuccess = await readRuleOrderState(portal, boot, fixture);
    assert.equal(ruleById(afterSuccess.engine.rules, "custom-beta").order < ruleById(afterSuccess.engine.rules, "custom-alpha").order,
      index % 2 === 0, `${hash} persisted the requested neighbor order`);
    assert.equal(ruleById(afterSuccess.engine.rules, "custom-alpha").body, "Alpha is an isolated rule-order test fixture.");
    assert.equal(ruleById(afterSuccess.engine.rules, "custom-beta").body, "Beta is an isolated rule-order test fixture.");
    const displayedAfterSuccess = await page.getByRole("row").evaluateAll((rows) => rows.map((entry) => entry.innerText)
      .flatMap((value) => ["Alpha", "Beta", "Gamma"].filter((name) => value.includes(name))));
    const expectedDisplayedOrder = index % 2 === 0 ? ["Beta", "Alpha", "Gamma"] : ["Alpha", "Beta", "Gamma"];
    assert.deepEqual(displayedAfterSuccess, expectedDisplayedOrder, `${hash} displays the saved order`);
    assert.equal(await page.evaluate(() => location.hash), hash, `${hash} remains the active route after readback`);
    const success = {
      move: `${successMoveTitle} up`, request: successResponse.request().postDataJSON(), status: successResponse.status(), receipt: successReceipt,
      browserRead: { status: successRead.status(), body: successReadBody },
      postCount: countRequests("POST", "/api/rules/reorder") - successPostsBefore,
      settlementGetCount: countRequests("GET", "/api/rules") - successReadsBefore,
      displayedOrder: displayedAfterSuccess, independentReadback: afterSuccess,
    };

    const conflictBefore = afterSuccess;
    const { boot: conflictBootB } = await readBoot(portalB.url);
    const competingUpdate = await updateOrderRule(portalB, conflictBootB, "custom-gamma", 120);
    const conflictPostsBefore = countRequests("POST", "/api/rules/reorder");
    const conflictReadsBefore = countRequests("GET", "/api/rules");
    const conflictWritePromise = page.waitForResponse((response) => response.request().method() === "POST"
      && new URL(response.url()).pathname === "/api/rules/reorder");
    const conflictReadPromise = page.waitForResponse((response) => response.request().method() === "GET"
      && new URL(response.url()).pathname === "/api/rules");
    await row("Gamma").locator(".atelier-sort-handle").first().click();
    const conflictResponse = await conflictWritePromise;
    const conflictReceipt = await conflictResponse.json();
    assert.equal(conflictResponse.status(), 409, conflictReceipt.reasonCode);
    assert.equal(conflictReceipt.reasonCode, "RULE_ORDER_STALE");
    const conflictRead = await conflictReadPromise;
    const conflictReadBody = await conflictRead.json();
    assert.equal(conflictRead.status(), 200, conflictReadBody.reasonCode);
    assert.equal(ruleById(conflictReadBody.rules, "custom-gamma").order, 120);
    await page.locator('[data-rule-order-feedback="conflict-ready"]').waitFor();
    assert.equal(countRequests("POST", "/api/rules/reorder") - conflictPostsBefore, 1, `${hash} conflict does not replay the reorder`);
    assert.equal(countRequests("GET", "/api/rules") - conflictReadsBefore, 1, `${hash} conflict causes one recovery GET`);
    const afterConflict = await readRuleOrderState(portal, boot, fixture);
    assert.equal(ruleById(afterConflict.engine.rules, "custom-gamma").order, 120);
    assert.equal(ruleById(afterConflict.api.rules, "custom-gamma").order, 120);
    assert.equal(await page.evaluate(() => location.hash), hash, `${hash} remains active after conflict readback`);
    const explicitRetryPostsBefore = countRequests("POST", "/api/rules/reorder");
    const explicitRetryReadsBefore = countRequests("GET", "/api/rules");
    const explicitRetryWritePromise = page.waitForResponse((response) => response.request().method() === "POST"
      && new URL(response.url()).pathname === "/api/rules/reorder");
    const explicitRetryReadPromise = page.waitForResponse((response) => response.request().method() === "GET"
      && new URL(response.url()).pathname === "/api/rules");
    await row("Gamma").locator(".atelier-sort-handle").first().click();
    const explicitRetryWrite = await explicitRetryWritePromise;
    const explicitRetryReceipt = await explicitRetryWrite.json();
    assert.equal(explicitRetryWrite.status(), 200, explicitRetryReceipt.reasonCode);
    const explicitRetryRead = await explicitRetryReadPromise;
    const explicitRetryReadBody = await explicitRetryRead.json();
    assert.equal(explicitRetryRead.status(), 200, explicitRetryReadBody.reasonCode);
    await page.locator('[data-rule-order-feedback="saved-ready"]').waitFor();
    assert.equal(countRequests("POST", "/api/rules/reorder") - explicitRetryPostsBefore, 1,
      `${hash} explicit post-conflict move is one user POST`);
    assert.equal(countRequests("GET", "/api/rules") - explicitRetryReadsBefore, 1,
      `${hash} explicit post-conflict move has one settlement GET`);
    const afterExplicitRetry = await readRuleOrderState(portal, boot, fixture);
    assert.ok(ruleById(afterExplicitRetry.engine.rules, "custom-gamma").order
      < Math.max(ruleById(afterExplicitRetry.engine.rules, "custom-alpha").order,
        ruleById(afterExplicitRetry.engine.rules, "custom-beta").order));
    const conflict = {
      move: "Gamma up", before: conflictBefore, competingUpdate,
      request: conflictResponse.request().postDataJSON(), status: conflictResponse.status(), receipt: conflictReceipt,
      browserRead: { status: conflictRead.status(), body: conflictReadBody },
      postCount: countRequests("POST", "/api/rules/reorder") - conflictPostsBefore,
      recoveryGetCount: countRequests("GET", "/api/rules") - conflictReadsBefore,
      independentReadback: afterConflict,
      explicitRetry: { request: explicitRetryWrite.request().postDataJSON(), status: explicitRetryWrite.status(),
        receipt: explicitRetryReceipt, browserRead: { status: explicitRetryRead.status(), body: explicitRetryReadBody },
        postCount: countRequests("POST", "/api/rules/reorder") - explicitRetryPostsBefore,
        settlementGetCount: countRequests("GET", "/api/rules") - explicitRetryReadsBefore,
        independentReadback: afterExplicitRetry },
    };
    const { boot: resetBootB } = await readBoot(portalB.url);
    const resetAfterConflict = await updateOrderRule(portalB, resetBootB, "custom-gamma", 90);
    conflict.resetAfterConflict = resetAfterConflict;
    evidence.hashes.push({ hash, before, success, conflict });
    await traffic.flush();
    await saveRuleOrderEvidence(`story-064-entry-${index + 1}`, {
      story: "064", hash, before, success, conflict,
      browserApiTraffic: traffic.rows.slice(routeStart),
    }, page);
  }

  const failedReadStart = traffic.rows.length;
  await openTestPage(page, `${portal.url}#prose`);
  await page.reload();
  await row("Alpha").waitFor();
  const { boot: failedReadBootB } = await readBoot(portalB.url);
  const staleUpdate = await updateOrderRule(portalB, failedReadBootB, "custom-gamma", 130);
  let failNextRead = true;
  await page.route("**/api/rules", async (route) => {
    const requestEvent = route.request();
    if (failNextRead && requestEvent.method() === "GET" && new URL(requestEvent.url()).pathname === "/api/rules") {
      failNextRead = false;
      await route.fulfill({ status: 503, contentType: "application/json",
        body: JSON.stringify({ ok: false, reasonCode: "STORY_064_CONFLICT_READ_UNAVAILABLE" }) });
      return;
    }
    await route.continue();
  });
  const failedPostsBefore = countRequests("POST", "/api/rules/reorder");
  const failedReadsBefore = countRequests("GET", "/api/rules");
  const failedWritePromise = page.waitForResponse((response) => response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/rules/reorder");
  const failedReadPromise = page.waitForResponse((response) => response.request().method() === "GET"
    && new URL(response.url()).pathname === "/api/rules");
  await row("Beta").locator(".atelier-sort-handle").first().click();
  const failedWrite = await failedWritePromise;
  const failedWriteReceipt = await failedWrite.json();
  assert.equal(failedWrite.status(), 409, failedWriteReceipt.reasonCode);
  const failedRead = await failedReadPromise;
  const failedReadBody = await failedRead.json();
  assert.equal(failedRead.status(), 503);
  await page.locator('[data-rule-order-feedback="conflict-failed"]').waitFor();
  assert.equal(countRequests("POST", "/api/rules/reorder") - failedPostsBefore, 1, "failed conflict read does not replay the rejected POST");
  assert.equal(countRequests("GET", "/api/rules") - failedReadsBefore, 1, "failed conflict read is one GET");
  const failedRecovery = {
    competingUpdate: staleUpdate,
    write: { request: failedWrite.request().postDataJSON(), status: failedWrite.status(), receipt: failedWriteReceipt },
    read: { status: failedRead.status(), body: failedReadBody },
    postCountBeforeRetry: countRequests("POST", "/api/rules/reorder") - failedPostsBefore,
    getCount: countRequests("GET", "/api/rules") - failedReadsBefore,
    retryControl: await page.locator('[data-rule-order-feedback="conflict-failed"]').innerText(),
  };
  await traffic.flush();
  await saveRuleOrderEvidence("story-064-failed-read", {
    story: "064", hash: "#prose", failedRecovery, browserApiTraffic: traffic.rows.slice(failedReadStart),
  }, page);

  const retryReadBefore = countRequests("GET", "/api/rules");
  const recoveryReadPromise = page.waitForResponse((response) => response.request().method() === "GET"
    && new URL(response.url()).pathname === "/api/rules");
  await page.locator('[data-rule-order-feedback="conflict-failed"]')
    .getByRole("button", { name: "Reload current order", exact: true }).click();
  const recoveryRead = await recoveryReadPromise;
  const recoveryBody = await recoveryRead.json();
  assert.equal(recoveryRead.status(), 200, recoveryBody.reasonCode);
  assert.equal(ruleById(recoveryBody.rules, "custom-gamma").order, 130);
  await page.locator('[data-rule-order-feedback="conflict-ready"]').waitFor();
  assert.equal(countRequests("GET", "/api/rules") - retryReadBefore, 1, "explicit recovery control makes one GET");
  const afterRecovery = await readRuleOrderState(portal, boot, fixture);

  const retryPostsBefore = countRequests("POST", "/api/rules/reorder");
  const retryReadsBefore = countRequests("GET", "/api/rules");
  const retryWritePromise = page.waitForResponse((response) => response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/rules/reorder");
  const retryReadPromise = page.waitForResponse((response) => response.request().method() === "GET"
    && new URL(response.url()).pathname === "/api/rules");
  await row("Beta").locator(".atelier-sort-handle").first().click();
  const retryWrite = await retryWritePromise;
  const retryReceipt = await retryWrite.json();
  assert.equal(retryWrite.status(), 200, retryReceipt.reasonCode);
  const retryRead = await retryReadPromise;
  const retryReadBody = await retryRead.json();
  assert.equal(retryRead.status(), 200, retryReadBody.reasonCode);
  await page.locator('[data-rule-order-feedback="saved-ready"]').waitFor();
  assert.equal(countRequests("POST", "/api/rules/reorder") - retryPostsBefore, 1, "the explicit move retry is one POST");
  assert.equal(countRequests("GET", "/api/rules") - retryReadsBefore, 1, "the explicit move retry has one settlement GET");
  const afterRetry = await readRuleOrderState(portal, boot, fixture);
  assert.ok(ruleById(afterRetry.engine.rules, "custom-beta").order < ruleById(afterRetry.engine.rules, "custom-alpha").order);
  evidence.failedReadRetry = {
    failedRecovery, manualRecovery: { status: recoveryRead.status(), body: recoveryBody, independentReadback: afterRecovery },
    retry: { request: retryWrite.request().postDataJSON(), status: retryWrite.status(), receipt: retryReceipt,
      browserRead: { status: retryRead.status(), body: retryReadBody }, postCount: countRequests("POST", "/api/rules/reorder") - retryPostsBefore,
      settlementGetCount: countRequests("GET", "/api/rules") - retryReadsBefore, independentReadback: afterRetry },
  };
  await traffic.flush();
  await saveRuleOrderEvidence("story-064-explicit-retry", {
    story: "064", hash: "#prose", failedReadRetry: evidence.failedReadRetry,
    browserApiTraffic: traffic.rows.slice(failedReadStart),
  }, page);
});

test("STORY-065: all health details keep positive token spacing and localized keyboard disclosures", {
  skip: PLAYWRIGHT_SKIP,
  timeout: 180_000,
}, async (t) => {
  const fixture = await browserScratch(t, "tcrn-atelier-health-details-", "TCRN-ATELIER-HEALTH-DETAILS");
  const portal = await startPortal(fixture);
  const { boot } = await readBoot(portal.url);
  const browser = await launchBrowser(t, chromium, { headless: true,
    ...(process.env.TCRN_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.TCRN_CHROMIUM_EXECUTABLE_PATH } : {}) });
  const states = [
    { id: "zh-desktop-light", locale: "zh-CN", theme: "light", width: 1440, height: 900 },
    { id: "zh-narrow-dark", locale: "zh-CN", theme: "dark", width: 390, height: 844 },
    { id: "en-desktop-dark", locale: "en", theme: "dark", width: 1440, height: 900 },
  ];
  const labels = {
    en: { expand: "Expand details", collapse: "Collapse details", healthy: "Healthy", attention: "Needs attention", copy: "Copy" },
    "zh-CN": { expand: "展开详情", collapse: "收起详情", healthy: "正常", attention: "需要处理", copy: "复制" },
  };
  const routeByCheck = {
    "engine-version": "settings", "hooks-present": "rules", "skill-copies": "settings", registry: "projects",
    "library-format": "projects", "device-stream": "projects", "managed-sections": "rules", "cloud-flag": "settings",
  };
  const evidence = { story: "065", states: [] };

  for (let stateIndex = 0; stateIndex < states.length; stateIndex++) {
    const state = states[stateIndex];
    const context = await browser.newContext({
      viewport: { width: state.width, height: state.height }, locale: state.locale, colorScheme: state.theme,
    });
    await context.addInitScript(({ locale, theme }) => {
      localStorage.setItem("atelier.locale", locale);
      localStorage.setItem("atelier.theme", theme);
    }, { locale: state.locale, theme: state.theme });
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(portal.url).origin });
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    const traffic = captureApi(page);
    await openTestPage(page, `${portal.url}#/health`);
    try {
      await page.locator(".atelier-checks > li").first().waitFor();
    } catch (error) {
      await traffic.flush();
      const failure = { story: "065", state, url: page.url(),
        shell: await page.locator("[data-atelier-shell]").evaluate((node) => ({ page: node.dataset.atelierPage,
          locale: document.documentElement.lang, theme: document.documentElement.dataset.tcrnTheme })).catch(() => null),
        body: (await page.locator("body").innerText().catch(() => "<body unavailable>")).slice(0, 3000),
        pageErrors, browserApiTraffic: traffic.rows };
      console.error(`STORY-065-DIAGNOSTIC ${JSON.stringify(failure)}`);
      await saveRuleOrderEvidence(`story-065-${state.id}-diagnostic`, failure, page);
      throw error;
    }
    await page.waitForFunction(() => document.querySelectorAll(".atelier-checks > li").length === 8);
    await page.waitForFunction(({ locale, theme }) => document.documentElement.lang === locale
      && document.documentElement.dataset.tcrnTheme === theme, { locale: state.locale, theme: state.theme });
    const labelsForState = labels[state.locale];
    const independentBefore = await request(portal.url, "/api/status", readOptions(boot.token));
    assert.equal(independentBefore.response.status, 200, independentBefore.body.reasonCode);
    assert.equal(independentBefore.body.checks.length, 8);
    const healthRows = page.locator(".atelier-checks > li");
    const count = await healthRows.count();
    assert.equal(count, 8);
    const checks = independentBefore.body.checks;
    const measurements = [];
    for (let index = 0; index < count; index++) {
      const check = checks[index];
      const healthRow = healthRows.nth(index);
      const disclosure = healthRow.locator(".atelier-check-row").getByRole("button").first();
      assert.equal((await disclosure.innerText()).trim(), labelsForState.expand, `${state.id} collapsed action copy`);
      assert.equal(await disclosure.getAttribute("aria-expanded"), "false", `${state.id} starts collapsed`);
      if (index === 0) await disclosure.press("Enter");
      else await disclosure.click();
      await healthRow.locator(".atelier-health-detail").waitFor();
      assert.equal(await disclosure.getAttribute("aria-expanded"), "true", `${state.id} expanded state`);
      assert.equal((await disclosure.innerText()).trim(), labelsForState.collapse, `${state.id} expanded action copy`);
      const rowText = await healthRow.innerText();
      assert.ok(rowText.includes(check.ok ? labelsForState.healthy : labelsForState.attention), `${state.id} renders live ${check.check} status`);
      const actionButtons = await healthRow.locator(".atelier-check-row").getByRole("button").count();
      assert.equal(actionButtons, check.ok ? 1 : 2, `${state.id} preserves the advice action for ${check.check}`);
      const copyButton = healthRow.locator(".atelier-health-detail").getByRole("button", { name: labelsForState.copy, exact: true });
      if (check.reasonCode) assert.equal(await copyButton.count(), 1, `${state.id} retains reason-code copy for ${check.check}`);
      measurements.push({ check: check.check, ok: check.ok, reasonCode: check.reasonCode ?? null,
        adviceButtonCount: actionButtons - 1, hasCopy: Boolean(check.reasonCode) });
    }

    const geometry = await healthRows.evaluateAll((rows) => rows.map((row) => {
      const action = row.querySelector(".atelier-check-row");
      const detail = row.querySelector(".atelier-health-detail");
      const actionBox = action.getBoundingClientRect();
      const detailBox = detail.getBoundingClientRect();
      const style = getComputedStyle(detail);
      const getSpace = style.getPropertyValue("--tcrn-space-2").trim();
      return {
        check: row.querySelector(".atelier-check-row strong")?.textContent,
        actionBottom: actionBox.bottom,
        detailTop: detailBox.top,
        measuredGapPx: Number((detailBox.top - actionBox.bottom).toFixed(2)),
        marginBlockStart: style.marginBlockStart,
        marginTokenPx: Number.parseFloat(style.marginBlockStart),
        publishedSpace2: getSpace,
        advicePresent: Boolean(detail.querySelector(".atelier-health-advice")),
      };
    }));
    assert.equal(geometry.length, 8);
    for (let index = 0; index < geometry.length; index++) {
      assert.ok(geometry[index].measuredGapPx > 0, `${state.id} ${geometry[index].check} has a positive action/detail gap`);
      assert.ok(geometry[index].marginTokenPx > 0);
      assert.ok(Math.abs(geometry[index].measuredGapPx - geometry[index].marginTokenPx) < 0.5,
        `${state.id} ${geometry[index].check} geometry matches its spacing token`);
      assert.equal(geometry[index].advicePresent, !checks[index].ok, `${state.id} ${geometry[index].check} advice reflects the real check`);
    }
    assert.ok(checks.some((check) => check.ok), `${state.id} covers a normal check`);
    assert.ok(checks.some((check) => !check.ok), `${state.id} covers a check that needs attention`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), state.width, `${state.id} has no horizontal overflow`);
    const copyIndex = checks.findIndex((check) => check.reasonCode);
    assert.notEqual(copyIndex, -1, `${state.id} includes a copyable check reason`);
    const copiedCode = checks[copyIndex].reasonCode;
    await healthRows.nth(copyIndex).locator(".atelier-health-detail")
      .getByRole("button", { name: labelsForState.copy, exact: true }).click();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), copiedCode, `${state.id} copies the actual reason code`);

    const pageScreenshot = join(RULE_ORDER_EVIDENCE_DIRECTORY ?? fixture.base, "screenshots", `story-065-${state.id}.png`);
    if (RULE_ORDER_EVIDENCE_DIRECTORY) {
      await mkdir(dirname(pageScreenshot), { recursive: true });
      await page.screenshot({ path: pageScreenshot, fullPage: true });
    }
    const keyboardToggle = healthRows.first().locator(".atelier-check-row").getByRole("button").first();
    await keyboardToggle.press("Space");
    assert.equal(await keyboardToggle.getAttribute("aria-expanded"), "false", `${state.id} Space collapses details`);
    assert.equal((await keyboardToggle.innerText()).trim(), labelsForState.expand);
    await keyboardToggle.press("Enter");
    assert.equal(await keyboardToggle.getAttribute("aria-expanded"), "true", `${state.id} Enter expands details`);
    assert.equal((await keyboardToggle.innerText()).trim(), labelsForState.collapse);
    await keyboardToggle.click();
    for (let index = 1; index < count; index++) {
      const disclosure = healthRows.nth(index).locator(".atelier-check-row").getByRole("button").first();
      await disclosure.click();
    }
    for (let index = 0; index < count; index++) {
      const disclosure = healthRows.nth(index).locator(".atelier-check-row").getByRole("button").first();
      assert.equal(await disclosure.getAttribute("aria-expanded"), "false", `${state.id} collapses ${checks[index].check}`);
      assert.equal((await disclosure.innerText()).trim(), labelsForState.expand);
    }
    const independentAfter = await request(portal.url, "/api/status", readOptions(boot.token));
    assert.deepEqual(independentAfter.body.checks.map(({ check, ok, reasonCode }) => ({ check, ok, reasonCode })),
      checks.map(({ check, ok, reasonCode }) => ({ check, ok, reasonCode })), `${state.id} status readback remains unchanged`);

    let adviceNavigation = null;
    if (stateIndex === states.length - 1) {
      const failureIndex = checks.findIndex((check) => !check.ok);
      assert.notEqual(failureIndex, -1);
      const check = checks[failureIndex];
      const action = healthRows.nth(failureIndex).locator(".atelier-check-row").getByRole("button").nth(1);
      const actionLabel = (await action.innerText()).trim();
      await action.click();
      await page.locator(`.atelier-page[data-page="${routeByCheck[check.check]}"]`).waitFor();
      adviceNavigation = { check: check.check, actionLabel, destination: routeByCheck[check.check], hash: await page.evaluate(() => location.hash) };
      assert.equal(adviceNavigation.hash, `#/${routeByCheck[check.check]}`);
    }
    await traffic.flush();
    const browserHealthReads = traffic.rows.filter((entry) => entry.kind === "request" && entry.method === "GET"
      && new URL(entry.url).pathname === "/api/status").length;
    assert.ok(browserHealthReads >= 1, `${state.id} captures the real browser status request`);
    evidence.states.push({ ...state, checks: measurements, geometry, browserHealthReads,
      independentBefore: independentBefore.body, independentAfter: independentAfter.body,
      copyReadback: { reasonCode: copiedCode, copied: copiedCode }, adviceNavigation, pageErrors });
    await saveRuleOrderEvidence(`story-065-${state.id}`, {
      story: "065", state, checks: measurements, geometry, browserHealthReads,
      independentBefore: independentBefore.body, independentAfter: independentAfter.body,
      copyReadback: { reasonCode: copiedCode, copied: copiedCode }, adviceNavigation, pageErrors,
      browserApiTraffic: traffic.rows,
    }, page, true);
    await context.close();
  }
});

test("STORY-040: settings read back scoped edits, keyboard help, authority retrieval and retained backups", { skip: PLAYWRIGHT_SKIP }, async (t) => {
  const browser = await launchBrowser(t, chromium);
  const { fixture, portal, context, boot } = await openSeededPortal(t, browser, "settings", {
    hosts: [],
    prepare: async (fixture) => {
      const root = join(fixture.proseRoot, "retained");
      await mkdir(root);
      await createConfigBackupInventoryFixture({
        reservedRoot: root, projectRoot: fixture.proseRoot, projectId: fixture.projectId,
        protectedRoots: [fixture.workspace, fixture.deviceEnv.EINZBERN_HOME],
        localBindingRoot: join(fixture.base, "config-backup-bindings"),
      });
      return { configBackupRoot: root };
    },
  });
  const page = await context.newPage();
  const traffic = captureApi(page);
  const setting = (key) => page.locator(`[data-setting="${key}"]`);
  const tab = (name) => page.getByRole("tab", { name, exact: true });
  const snapshots = {};
  await openTestPage(page, `${portal.url}#/settings`);
  await chooseProject(page, "TCRN-ATELIER-CONFIG-SETTINGS");
  const authority = setting("design.authority");
  await authority.waitFor();
  await page.getByRole("link", { name: "Glossary", exact: true }).waitFor();
  assert.equal(traffic.rows.filter((event) => event.url.endsWith("/api/design-authority/index")).length, 0);
  snapshots.general = await capturePage(page, "settings-general");

  const authorityURL = "https://design.tcrn-platform.com";
  const authorityRoute = "**/api/design-authority/index";
  let authorityReads = 0;
  await page.route(authorityRoute, (route) => {
    authorityReads += 1;
    if (authorityReads === 1) return route.fulfill({ status: 503, json: { ok: false, reasonCode: "FIXTURE_UNAVAILABLE" } });
    if (process.env.TCRN_MODEL_HOSTS_READ_LIVE_AUTHORITY === "1") return route.continue();
    return route.fulfill({ json: { ok: true, indexVersion: 5, entryCount: 1, docsUrl: authorityURL + "/storybook/" } });
  });
  await authority.locator("input").fill(authorityURL);
  const fetchAuthority = () => authority.getByRole("button", { name: "Fetch", exact: true }).click();
  await fetchAuthority();
  await page.getByText("Unable to verify the published Storybook.", { exact: true }).waitFor();
  snapshots.authorityFailed = await capturePage(page, "settings-authority-failed");
  await fetchAuthority();
  await page.getByText(/This response does not include a model-readable component list/u).waitFor();
  assert.equal(authorityReads, 2, "the two explicit actions cause the two reads");
  snapshots.authorityFound = await capturePage(page, "settings-authority-found");

  const path = lockPath(boot.library.libraryId, fixture.deviceEnv.EINZBERN_HOME);
  await mkdir(dirname(path), { recursive: true });
  let unlock;
  let signalLocked;
  const locked = new Promise((resolve) => { signalLocked = resolve; });
  const holder = withFileLock(path, () => new Promise((resolve) => { unlock = resolve; signalLocked(); }),
    { timeoutMs: 4000, command: "fixture-lock-holder" });
  await Promise.race([locked, holder]);
  let conflict;
  try {
    conflict = await browserWrite(page, "/api/settings", authority.getByRole("button", { name: "Save address", exact: true }), 409);
    assert.equal(conflict.response.reasonCode, "WORKSPACE_LOCKED");
    assert.equal(await authority.locator("input").inputValue(), authorityURL);
    snapshots.authorityConflict = await capturePage(page, "settings-authority-conflict");
  } finally {
    unlock();
    await holder;
  }
  const authoritySave = await browserWrite(page, "/api/settings", authority.getByRole("button", { name: "Retry save", exact: true }));
  assert.equal(authoritySave.response.readback.currentValue, authorityURL);

  await tab("Knowledge").click();
  const articles = setting("knowledge.articlesPath");
  await articles.waitFor();
  await setting("crest.userPath").waitFor();
  snapshots.knowledge = await capturePage(page, "settings-knowledge");
  await articles.locator("input").fill("docs/model-hosts/articles");
  const articleSave = await browserWrite(page, "/api/settings", articles.getByRole("button", { name: "Save", exact: true }));
  assert.equal(articleSave.response.readback.currentValue, "docs/model-hosts/articles");

  await tab("Recall").click();
  const threshold = setting("retrieval.tau");
  await threshold.waitFor();
  const recallOrder = await page.locator(".atelier-settings [data-setting]").evaluateAll((nodes) => nodes.map((node) => node.dataset.setting));
  assert.deepEqual(recallOrder.slice(0, 4), ["retrieval.promptLanguages", "retrieval.tau", "injection.perPromptBytes", "retrieval.scopeExcerptBytes"]);
  assert.equal(await threshold.locator("input").inputValue(), "3");
  snapshots.recall = await capturePage(page, "settings-recall");
  const help = threshold.getByRole("button", { name: "Threshold", exact: true });
  await help.focus();
  await help.press("Enter");
  const popover = page.getByRole("dialog", { name: "How recall scores results" });
  await popover.waitFor();
  assert.equal(await popover.locator("tbody tr").count(), 4);
  assert.equal(await popover.locator('a[href="#/recall"]').count(), 1);
  snapshots.threshold = await capturePage(page, "settings-recall-threshold");
  const popoverRect = await popover.boundingBox();
  const anchorRect = await help.boundingBox();
  assert.ok(Math.abs(popoverRect.x - anchorRect.x) < 2, JSON.stringify({ popoverRect, anchorRect }));
  await page.keyboard.press("Escape");
  await popover.waitFor({ state: "hidden" });
  assert.ok(await help.evaluate((button) => button === document.activeElement));
  await threshold.locator("input").fill("4");
  await tab("Storage").click();
  await page.getByText("Device one", { exact: true }).waitFor();
  await page.getByText("Device two", { exact: true }).waitFor();
  const backups = (await request(portal.url, "/api/config-backups", readOptions(boot.token))).body;
  assert.deepEqual(backups.groups.map(({ hostname, integrity }) => [hostname, integrity]).sort(),
    [["Device one", "verified"], ["Device two", "verified"]]);
  snapshots.storage = await capturePage(page, "settings-storage");
  await tab("Recall").click();
  assert.equal(await threshold.locator("input").inputValue(), "4");
  const thresholdSave = await browserWrite(page, "/api/settings", threshold.getByRole("button", { name: "Save", exact: true }));
  assert.equal(thresholdSave.response.readback.currentValue, "4");

  await tab("Atelier").click();
  const port = setting("portal.port");
  await port.waitFor();
  snapshots.atelier = await capturePage(page, "settings-atelier");
  assert.equal(await port.locator("input").inputValue(), "9014");
  await port.locator("input").fill("9092");
  await tab("General").click();
  await tab("Atelier").click();
  assert.equal(await port.locator("input").inputValue(), "9092");
  await port.getByRole("button", { name: "Undo changes", exact: true }).click();
  assert.equal(await port.locator("input").inputValue(), "9014");

  const catalog = await cli(["settings-catalog", "--workspace", fixture.workspace, "--project-id", fixture.projectId], fixture.deviceEnv);
  assert.equal(catalog.settings.find(({ key }) => key === "retrieval.tau").currentValue, "4");
  await traffic.flush();
  if (EVIDENCE_DIRECTORY) await writeFile(join(EVIDENCE_DIRECTORY, "settings-results.json"), JSON.stringify({
    snapshots, conflict, authoritySave, articleSave, thresholdSave, catalog, backups, recallOrder, popoverRect, anchorRect,
    authoritySource: process.env.TCRN_MODEL_HOSTS_READ_LIVE_AUTHORITY === "1" ? "published index" : "controlled index response",
    browserApiTraffic: traffic.rows,
  }, null, 2) + "\n");
});

test("Gates and Rules show proposal previews with stored rejection reasons", { skip: PLAYWRIGHT_SKIP }, async (t) => {
  const browser = await launchBrowser(t, chromium);
  const { fixture, portal, context, boot } = await openSeededPortal(t, browser, "proposals", {
    hosts: [],
    prepare: async (fixture) => {
      const scope = ["--workspace", fixture.workspace, "--project-id", fixture.projectId];
      const gate = ["--name", "audit-gate", "--command", JSON.stringify(["node", "--version"])];
      await cli(["gates-config-set", ...scope, ...gate, "--at", FIXTURE_TIME, "--covers", "previous/**"],
        { ...fixture.deviceEnv, EINZBERN_SURFACE: "atelier" });
      await cli(["gates-config-propose", ...scope, ...gate, "--at", "2026-12-01T12:00:01Z", "--covers", "revised/**",
        "--actor", "agent:audit-proposer", "--reason", "Check the revised files."], fixture.deviceEnv);
      const old = await cli(["gates-config-propose", ...scope, "--name", "legacy-gate", "--command", JSON.stringify(["node", "--version"]),
        "--at", "2026-12-01T12:00:02Z", "--covers", "old/**", "--actor", "agent:audit-proposer"], fixture.deviceEnv);
      await cli(["proposal-reject", ...scope, "--key", old.proposal.key, "--proposed-at", old.proposal.proposedAt,
        "--at", "2026-12-01T12:00:03Z", "--actor", TEST_ACTOR], { ...fixture.deviceEnv, EINZBERN_SURFACE: "atelier" });
      await cli(["rule-propose", "--project", fixture.proseRoot, "--id", "autonomy", "--action", "enable", "--order", "50",
        "--at", "2026-12-01T12:00:04Z", "--actor", "agent:audit-proposer"], fixture.deviceEnv);
    },
  });
  const page = await context.newPage();
  await openTestPage(page, `${portal.url}#/gates`);
  await chooseProject(page, "All projects");
  const proposals = page.locator(".atelier-system-proposal");
  const gate = proposals.filter({ hasText: "audit-gate" });
  const old = proposals.filter({ hasText: "legacy-gate" });
  await old.getByText(/Rejected/u).waitFor();
  assert.equal(await old.getByRole("button", { name: "Approve", exact: true }).count(), 0);
  await gate.getByText("Proposal details", { exact: true }).click();
  await gate.getByText("Check the revised files.", { exact: true }).waitFor();
  assert.match(await gate.innerText(), /previous\/\*\*/u);
  assert.match(await gate.innerText(), /revised\/\*\*/u);
  const pending = await capturePage(page, "gate-proposal-preview");
  await gate.getByRole("button", { name: "Reject", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Check the revised files.", { exact: true }).waitFor();
  await dialog.locator('[name="reason"]').fill("The change needs the previous coverage too.");
  const gateReceipt = await browserWrite(page, "/api/proposals/gate%3Aaudit-gate", dialog.locator('button[type="submit"]'));
  assert.equal(gateReceipt.request.projectId, fixture.projectId);
  await gate.getByText(/The change needs the previous coverage too\./u).waitFor();
  const rejected = await capturePage(page, "gate-proposal-rejected");
  const reread = (await request(portal.url, "/api/gates", readOptions(boot.token))).body;
  assert.deepEqual(reread.proposals.map(({ target, status, reason, rejectionReason }) => [target, status, reason, rejectionReason]).sort(), [
    ["audit-gate", "rejected", "Check the revised files.", "The change needs the previous coverage too."],
    ["legacy-gate", "rejected", undefined, undefined],
  ]);

  await openTestPage(page, `${portal.url}#/rules`);
  const rule = proposals.filter({ has: page.getByRole("button", { name: "Reject", exact: true }) });
  await rule.getByRole("button", { name: "Reject", exact: true }).click();
  await dialog.getByText(/Enabled/u).waitFor();
  const rulePreview = await capturePage(page, "rule-proposal-preview");
  await dialog.locator('[name="reason"]').fill("Review the rule details first.");
  const ruleReceipt = await browserWrite(page, "/api/proposals/rule%3Aautonomy", dialog.locator('button[type="submit"]'));
  assert.equal(ruleReceipt.request.projectId, fixture.projectId);
  await page.getByText(/Review the rule details first\./u).waitFor();
  const ruleReadback = (await request(portal.url, "/api/rules", readOptions(boot.token))).body;
  assert.equal(ruleReadback.proposals.find((record) => record.key === "rule:autonomy").rejectionReason, "Review the rule details first.");
  if (EVIDENCE_DIRECTORY) await writeFile(join(EVIDENCE_DIRECTORY, "proposal-results.json"), JSON.stringify({
    pending, rejected, gateReceipt, reread, rulePreview, ruleReceipt, ruleReadback,
  }, null, 2) + "\n");
});

test("920: cancelling either rule toggle sends no write and accepting updates the rule", { skip: PLAYWRIGHT_SKIP }, async t => {
  const fixture = await browserScratch(t, "tcrn-rule-confirm-", "RULE-CONFIRM");
  const portal = await startPortal(fixture);
  const { boot } = await readBoot(portal.url);
  await createOrderRule(portal, boot, { id: "custom-confirm", title: "Confirm rule", order: 80 });
  const browser = await launchBrowser(t, chromium, { headless: true });
  const page = await browser.newPage({ locale: "en-US" });
  const endpoint = "/api/rules/custom-confirm";
  const writes = [];
  page.on("request", request => {
    if (request.method() === "POST" && new URL(request.url()).pathname === endpoint) writes.push(request.postDataJSON().action);
  });
  await openTestPage(page, portal.url + "#/rules");
  const control = page.getByRole("switch", { name: "Confirm rule", exact: true });
  await control.waitFor();
  const initial = await control.isChecked();
  for (const checked of [initial, !initial]) {
    const action = checked ? "disable" : "enable";
    const count = writes.length;
    await page.evaluate(() => {
      window.nativeConfirm = window.confirm;
      window.confirm = message => { window.promptText = message; return false; };
    });
    await control.click();
    const message = await page.evaluate(() => { window.confirm = window.nativeConfirm; return window.promptText; });
    assert.ok(message.includes(action) && message.includes(endpoint));
    assert.equal(await control.isChecked(), checked);
    assert.equal(writes.length, count);
    const saved = page.waitForResponse(response => response.request().method() === "POST" && new URL(response.url()).pathname === endpoint);
    await control.click();
    const receipt = await saved;
    assert.equal(receipt.status(), 200, (await receipt.json()).reasonCode);
    assert.equal(writes.at(-1), action);
    await page.reload();
    assert.equal(await control.isChecked(), !checked);
  }
});
