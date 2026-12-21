import { portalFetch as fetch } from "./helpers/isolated-http.mjs";
// SPDX-License-Identifier: Apache-2.0
import { openTestPage } from "./portal-support.mjs";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { localeMenu } from "../atelier/copy.mjs";
import { TEST_ACTOR, cli, readBoot, request, browserScratch, launchBrowser, startPortal } from "./portal-support.mjs";

let chromium;
try {
  const browserModule = process.env.TCRN_PLAYWRIGHT_MODULE;
  ({ chromium } = await import(browserModule ? pathToFileURL(resolve(browserModule)).href : "playwright"));
} catch (error) {
  if (process.env.TCRN_PLAYWRIGHT_MODULE) throw error;
}

const artifactDirectory = process.env.TCRN_SHELL_SCOPE_EVIDENCE_DIR;
const at = "2026-08-11T15:02:00Z";
const primaryName = "SHELL-SCOPE";
const secondaryName = "Shell Beta";

async function writeEvidence(name, data) {
  if (!artifactDirectory) return;
  await mkdir(artifactDirectory, { recursive: true });
  await writeFile(join(artifactDirectory, name), JSON.stringify(data, null, 2) + "\n");
}

async function capture(page, name) {
  if (!artifactDirectory) return;
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(artifactDirectory, name + ".png"), animations: "disabled" });
}

const paths = new Set(["/api/configuration-scope", "/api/library", "/api/libraries", "/api/settings",
  "/api/libraries/unregister", "/api/pending-actions", "/api/work", "/api/work/content", "/api/minutes", "/api/knowledge",
  "/api/rules", "/api/status", "/api/proposals"]);

function recordTraffic(page, prefix) {
  const entries = [];
  const bodies = [];
  const requests = new Map();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (!paths.has(url.pathname)) return;
    const row = {
      method: request.method(), path: url.pathname + url.search, body: request.postDataJSON(),
      target: JSON.parse(request.headers()["x-configuration-target"] ?? "null"),
    };
    entries.push(row);
    requests.set(request, row);
  });
  page.on("response", (response) => {
    const row = requests.get(response.request());
    if (!row) return;
    row.status = response.status();
    row.served = JSON.parse(response.headers()["x-portal-served-target"] ?? "null");
    bodies.push(response.json().then((body) => { row.result = body; }, (error) => { row.responseError = error.message; }));
  });
  return {
    errors, entries,
    async retain() {
      await Promise.all(bodies);
      await writeEvidence(prefix + "-api.json", entries);
      await writeEvidence(prefix + "-page-errors.json", errors);
    },
  };
}

async function seed(t, prefix) {
  const fixture = await browserScratch(t, "atelier-shell-scope-", primaryName);
  const engine = (command, ...args) => cli([command, "--workspace", fixture.workspace, ...args], fixture.deviceEnv);
  const project = await engine("project-create", "--external-key", "SHELL-BETA", "--name", secondaryName, "--at", at);
  const betaRoot = join(fixture.base, "beta");
  await mkdir(betaRoot);
  const registration = await cli(["library-register", "--project", betaRoot, "--library", fixture.workspace,
    "--project-id", project.record.id, "--at", at], fixture.deviceEnv);

  const work = [];
  for (const [key, projectId] of [["Alpha", fixture.projectId], ["Beta", project.record.id]]) {
    const title = key + " actual review";
    const created = await engine("work-create", "--project-id", projectId, "--external-key", "SHELL-WORK-" + key.toUpperCase(),
      "--kind", "Initiative", "--status", "active", "--title", title, "--actor", TEST_ACTOR, "--at", at);
    const transitioned = await engine("work-transition", "--id", created.record.id, "--expected-revision", String(created.record.revision),
      "--status", "pending-validate", "--actor", TEST_ACTOR, "--at", at);
    work.push({ created, transitioned });
  }
  const pending = await engine("pending-actions");
  assert.equal(pending.counts.workValidation, 2);
  await writeEvidence(prefix + "-cli-seed.json", { project, registration, work, pending,
    registry: await cli(["library-list"], fixture.deviceEnv) });
  return { fixture, beta: project.record.id, alphaWork: work[0].transitioned.record, betaWork: work[1].transitioned.record };
}

function responseFor(page, path, method = "GET") {
  return page.waitForResponse((response) => new URL(response.url()).pathname === path
    && response.request().method() === method);
}

async function nextPending(page, action, expectedProject) {
  const [response] = await Promise.all([responseFor(page, "/api/pending-actions"), action()]);
  const body = await response.json();
  assert.equal(response.status(), 200, JSON.stringify(body));
  assert.equal(JSON.parse(response.request().headers()["x-configuration-target"]).projectId, expectedProject);
  assert.equal(body.projectId, expectedProject);
  return body;
}

const projectButton = (page) => page.locator(".atelier-scope-switch button");
const route = (page, id) => page.evaluate((name) => { location.hash = "#/" + name; }, id);

test("a rebuilt Atelier preserves preferences and follows only a confirmed library selection", {
  skip: !chromium,
  timeout: 100_000,
}, async (t) => {
  const fixture = await browserScratch(t, "atelier-upgrade-selection-", "UPGRADE-SELECTION");
  const portal = await startPortal(fixture);
  const browser = await launchBrowser(t, chromium, { headless: true });
  const page = await browser.newPage({ locale: "ja", colorScheme: "light" });
  page.setDefaultTimeout(22_000);
  await page.addInitScript(() => {
    localStorage.setItem("tcrn.workflow.portal.locale", "en");
    localStorage.setItem("tcrn.workflow.portal.theme", "dark");
  });
  await openTestPage(page, portal.url + "#/projects");
  const projects = page.locator("[data-page=projects]");
  await projects.locator(".atelier-project-layout").waitFor();
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  assert.equal(await page.locator("html").getAttribute("data-tcrn-theme"), "dark");

  const { boot } = await readBoot(portal.url);
  const switchOtherWindow = async () => {
    const switched = await request(portal.url, "/api/library", { method: "POST",
      headers: { "x-portal-token": boot.token, "content-type": "application/json" },
      body: JSON.stringify({ library: fixture.second.project }) });
    assert.equal(switched.response.status, 200);
  };
  const outsideChange = page.getByText(/Another Atelier window switched/u);
  const selectedDirectory = projects.locator(".atelier-registered-directory", { hasText: fixture.proseRoot });
  assert.equal(await selectedDirectory.count(), 1);
  await switchOtherWindow();
  await route(page, "overview");
  await outsideChange.waitFor();
  assert.equal(await page.locator(".atelier-project-layout").count(), 0);
  await page.getByRole("button", { name: "Switch back", exact: true }).click();
  await outsideChange.waitFor({ state: "hidden" });
  await route(page, "projects");
  await projects.locator(".atelier-project-layout").waitFor();
  const original = await readBoot(portal.url);
  assert.equal(original.boot.library.projectPath, fixture.proseRoot);

  await switchOtherWindow();
  await route(page, "overview");
  await outsideChange.waitFor();
  await page.getByRole("button", { name: "Follow current selection", exact: true }).click();
  await outsideChange.waitFor({ state: "hidden" });
  const followed = await readBoot(portal.url);
  assert.equal(followed.boot.library.projectPath, fixture.second.project);

  for (const [index, projectPath] of [fixture.proseRoot, fixture.second.project].entries()) {
    const at = new Date(Date.parse("2026-08-11T15:09:00Z") + index * 1000).toISOString();
    assert.equal((await cli(["library-unregister", "--project", projectPath, "--at", at, "--yes", "true"], fixture.deviceEnv)).reasonCode, "LIBRARY_UNREGISTERED");
  }
  await route(page, "projects");
  await projects.getByText("This device has no registered libraries.", { exact: true }).waitFor();
  assert.equal(await projectButton(page).isDisabled(), true);
  assert.equal(await projects.locator(".atelier-project-layout").count(), 0);
  await page.reload();
  await projects.getByText("This device has no registered libraries.", { exact: true }).waitFor();
});

async function chooseProject(page, label, current = false) {
  const trigger = projectButton(page);
  await trigger.click({ trial: true });
  await trigger.press("Enter");
  const menu = page.locator(".atelier-project-popover");
  await menu.waitFor();
  const search = menu.getByRole("searchbox");
  await search.fill(label);
  const row = menu.getByRole("button", { name: new RegExp(label, "u") });
  assert.equal(await row.getAttribute("aria-current"), current ? "true" : null);
  await row.press("Enter");
  await menu.waitFor({ state: "hidden" });
  await page.waitForFunction(() => document.activeElement === document.querySelector(".atelier-scope-switch button"));
}

test("an old scope error defers directory refresh until the registration switch settles", {
  skip: !chromium,
  timeout: 100_000,
}, async (t) => {
  const browser = await launchBrowser(t, chromium, { headless: true });
  for (const trusted of [true, false]) {
    const fixture = await browserScratch(t, "atelier-switch-", "SWITCH");
    const portal = await startPortal(fixture);
    const page = await browser.newPage({ locale: "en-US" });
    page.setDefaultTimeout(15_000);
    const traffic = recordTraffic(page, "switch-" + trusted);
    // Observe the shell's passive effect, not just receipt of the HTTP error.
    // Both Projects and the shell read status, and only the latter triggers a refresh.
    const response = await fetch(new URL("/atelier/app.mjs", portal.url).href);
    assert.equal(response.status, 200);
    const source = await response.text();
    const marker = "const open = (target, id) =>";
    assert.equal(source.split(marker).length - 1, 1, "expected one observer location after the scope change effect");
    const observer = "useEffect(() => { if (scopeChanged && busy) window.scopeErrorObserved = true; });";
    await page.route("**/atelier/app.mjs", (route) => route.fulfill({ contentType: "text/javascript",
      body: source.replace(marker, observer + "\n  " + marker) }));
    await page.addInitScript((trusted) => {
      localStorage.setItem("tcrn.workflow.portal.locale", "en");
      const send = window.fetch.bind(window);
      const started = Promise.withResolvers();
      const release = Promise.withResolvers();
      window.releaseConfirmation = release.resolve;
      let switching = false;
      window.directoryReads = 0;
      window.fetch = async (path, options) => {
        if (path === "/api/status" && !switching) await started.promise;
        if (path === "/api/library") switching = true;
        if (switching && path === "/api/libraries" && ++window.directoryReads === 1) {
          const response = await send(path, options);
          started.resolve();
          await release.promise;
          if (!trusted) return Response.json({ ...await response.json(),
            catalogStatus: { ok: false, reasonCode: "UNTRUSTED" } });
          return response;
        }
        return send(path, options);
      };
    }, trusted);
    await openTestPage(page, portal.url + "#/projects");
    const button = (path) => page.locator(`[data-atelier-unregister-trigger=${JSON.stringify(path)}]`)
      .locator("xpath=ancestor::*[@role='row'][1]").locator(".atelier-actions button").first();
    await button(fixture.second.project).click();
    await page.waitForFunction(() => window.scopeErrorObserved);
    assert.ok(traffic.entries.some((entry) => entry.path === "/api/status" && entry.status === 409));
    assert.equal(await page.evaluate(() => window.directoryReads), 1);
    await page.evaluate(() => window.releaseConfirmation());
    if (!trusted) {
      // Rejected confirmation must resume refresh and offer a manual follow.
      await page.getByRole("button", { name: "Follow current selection" }).click();
    }
    await button(fixture.second.project).and(page.locator(":disabled")).waitFor();
    assert.equal(await button(fixture.proseRoot).isEnabled(), true);
    assert.equal(traffic.entries.filter((entry) => entry.path === "/api/library").length, 1);
    assert.deepEqual(traffic.errors, []);
    await traffic.retain();
    await page.close();
  }
});

test("Atelier applies board defaults, remembered choices, and real shell state through the registered Portal", {
  skip: chromium ? false : "Playwright is not installed. Run with TCRN_PLAYWRIGHT_MODULE.",
  timeout: 210_000,
}, async (t) => {
  const { fixture, beta, alphaWork, betaWork } = await seed(t, "working-directory");
  const portal = await startPortal({ ...fixture, library: null, cwd: fixture.proseRoot });
  const browser = await launchBrowser(t, chromium, { headless: true });
  const context = await browser.newContext({ locale: "en-US", colorScheme: "light",
    viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  const traffic = recordTraffic(page, "working-directory");
  let portalStdout = "";
  let portalStderr = "";
  portal.child.stdout.on("data", (data) => { portalStdout += data; });
  portal.child.stderr.on("data", (data) => { portalStderr += data; });
  t.after(async () => {
    await traffic.retain();
    await writeEvidence("working-directory-portal.json", { startup: portal.listening, stdout: portalStdout, stderr: portalStderr });
  });

  const overview = await nextPending(page, () => openTestPage(page, portal.url), null);
  assert.equal(overview.counts.workValidation, 2);
  await projectButton(page).getByText("All projects", { exact: true }).waitFor();
  await page.locator(".atelier-pending").getByText(betaWork.title, { exact: true }).waitFor();
  await capture(page, "overview-all-projects");

  const review = page.locator(".atelier-pending li").filter({ hasText: betaWork.title })
    .getByRole("button", { name: "Review work", exact: true });
  const betaDetail = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.pathname === "/api/work/content" && url.searchParams.get("id") === betaWork.id
      && JSON.parse(response.request().headers()["x-configuration-target"]).projectId === beta;
  });
  const [detailResponse] = await Promise.all([betaDetail, nextPending(page, () => review.click(), beta)]);
  assert.equal(detailResponse.status(), 200);
  assert.equal((await detailResponse.json()).record.projectId, beta);
  await page.getByRole("heading", { name: betaWork.title }).waitFor();
  await page.getByRole("row").filter({ hasText: betaWork.title }).waitFor();
  assert.equal(await page.getByRole("row").filter({ hasText: alphaWork.title }).count(), 0);
  await projectButton(page).getByText(secondaryName, { exact: true }).waitFor();
  await capture(page, "overview-review-project");
  await nextPending(page, () => route(page, "overview"), null);

  const header = page.locator(".atelier-project-popover");
  await projectButton(page).press("Enter");
  await header.getByRole("button", { name: "All projects", exact: true }).waitFor();
  assert.equal(await header.getByRole("button", { name: "All projects", exact: true }).getAttribute("aria-current"), "true");
  await header.getByRole("button", { name: /Shell Beta/u }).waitFor();
  await capture(page, "project-switch");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.activeElement === document.querySelector(".atelier-scope-switch button"));

  const bell = page.locator("[data-shell-bell]");
  const pendingCount = Object.values(overview.counts).reduce((total, value) => total + (value ?? 0), 0);
  await bell.press("Enter");
  const notificationPanel = page.locator(".atelier-notification-popover");
  const betaNotice = notificationPanel.getByRole("link").filter({ hasText: betaWork.title });
  await betaNotice.waitFor();
  assert.match(await notificationPanel.locator("h3").textContent(), new RegExp(" · " + pendingCount + "$", "u"));
  assert.equal(await notificationPanel.getByRole("link").filter({ hasText: alphaWork.title }).count(), 1);
  assert.equal(await betaNotice.getAttribute("href"),
    "#/work/" + encodeURIComponent(betaWork.id) + "?" + new URLSearchParams({ project: beta }));
  await capture(page, "notifications");
  await nextPending(page, () => betaNotice.press("Enter"), beta);
  await page.getByRole("heading", { name: betaWork.title }).waitFor();
  await nextPending(page, () => route(page, "overview"), null);

  await nextPending(page, () => route(page, "work"), fixture.projectId);
  await page.getByRole("heading", { name: alphaWork.title }).waitFor();
  assert.equal(await page.getByText(betaWork.title, { exact: true }).count(), 0);
  await capture(page, "work-registration-default");
  await nextPending(page, () => route(page, "health"), null);
  await page.locator(".atelier-section").first().waitFor();
  await capture(page, "health-all-projects");

  await nextPending(page, () => route(page, "settings"), fixture.projectId);
  await page.locator(".atelier-settings").waitFor();
  for (const view of ["settings", "overview", "projects", "health"]) {
    await route(page, view);
    const content = page.locator('.atelier-page[data-page="' + view + '"]')
      .locator(view === "settings" ? ".atelier-settings" : ".atelier-section").first();
    await content.waitFor();
    await nextPending(page, () => chooseProject(page, secondaryName), beta);
    await content.waitFor();
    await nextPending(page, () => chooseProject(page, "All projects"), null);
    await content.waitFor();
  }
  await nextPending(page, () => chooseProject(page, secondaryName), beta);
  await nextPending(page, () => page.reload(), beta);

  await route(page, "projects");
  const registered = (directory) => page.getByRole("row").filter({ hasText: directory })
    .getByRole("button", { name: "Switch to this", exact: true });
  const secondLibrary = await nextPending(page, () => registered(fixture.second.project).click(), null);
  assert.notEqual(secondLibrary.workspaceId, overview.workspaceId);
  assert.equal(secondLibrary.counts.workValidation, 0);
  await projectButton(page).getByText("All projects", { exact: true }).waitFor();
  await nextPending(page, () => route(page, "work"), fixture.second.projectId);
  await projectButton(page).getByText(primaryName + "-SECOND", { exact: true }).waitFor();
  await nextPending(page, () => route(page, "projects"), null);
  const backToMain = await nextPending(page, () => registered(fixture.proseRoot).click(), beta);
  assert.equal(backToMain.workspaceId, overview.workspaceId);
  await nextPending(page, () => chooseProject(page, "All projects"), null);
  await route(page, "work");
  await page.getByRole("row").filter({ hasText: betaWork.title }).waitFor();
  await projectButton(page).getByText("All projects", { exact: true }).waitFor();

  await route(page, "overview");
  await page.locator('.atelier-page[data-page="overview"] .atelier-section').first().waitFor();
  const avatar = page.locator("[data-shell-avatar]");
  const accountRead = responseFor(page, "/api/status");
  await avatar.press("Enter");
  const account = page.locator("[data-panel='account']");
  await account.getByText(TEST_ACTOR, { exact: true }).waitFor();
  const status = await (await accountRead).json();
  await account.getByText(status.engineVersion, { exact: true }).waitFor();
  const deviceId = status.checks.find((check) => check.check === "device-stream")?.detail?.deviceId;
  const device = status.library.streams.find((stream) => stream.deviceId === deviceId);
  assert.ok(device?.displayName);
  await account.getByText(device.displayName, { exact: true }).waitFor();
  await capture(page, "account");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.activeElement === document.querySelector("[data-shell-avatar]"));

  const language = page.locator("[data-locale-menu-toggle]");
  const theme = page.locator("[data-shell-control='theme-toggle']");
  await theme.press("Enter");
  await page.waitForFunction(() => document.documentElement.dataset.tcrnTheme === "dark");
  for (const { locale, nativeName } of localeMenu) {
    await language.press("Enter");
    const current = await page.getByRole("option", { selected: true }).getAttribute("data-locale");
    assert.equal(current, await page.locator("html").getAttribute("lang"));
    await page.getByRole("option", { name: nativeName, exact: true }).press("Enter");
    await page.waitForFunction((id) => document.documentElement.lang === id, locale);
    await page.waitForFunction(() => document.activeElement === document.querySelector("[data-locale-menu-toggle]"));
  }
  await language.press("Enter");
  await page.getByRole("option", { name: "Français", selected: true }).waitFor();
  await capture(page, "language-menu-dark");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.activeElement === document.querySelector("[data-locale-menu-toggle]"));
  await nextPending(page, () => page.reload(), null);
  assert.equal(await page.locator("html").getAttribute("lang"), "fr");
  assert.equal(await page.locator("html").getAttribute("data-tcrn-theme"), "dark");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 1440);
  await capture(page, "overview-french-dark");
  assert.deepEqual(traffic.errors, []);
});

test("a new explicitly launched Atelier also reads the whole library on Overview", {
  skip: !chromium,
  timeout: 60_000,
}, async (t) => {
  const { fixture } = await seed(t, "explicit-library");
  const portal = await startPortal(fixture);
  const browser = await launchBrowser(t, chromium, { headless: true });
  const page = await browser.newPage({ locale: "en-US" });
  page.setDefaultTimeout(15_000);
  const traffic = recordTraffic(page, "explicit-library");
  t.after(() => traffic.retain());
  const pending = await nextPending(page, () => openTestPage(page, portal.url), null);
  assert.equal(pending.counts.workValidation, 2);
  await projectButton(page).getByText("All projects", { exact: true }).waitFor();
  assert.deepEqual(traffic.errors, []);
});

test("STORY-063: selected registration actions explain their disabled reasons in all five locales", {
  skip: !chromium,
  timeout: 210_000,
}, async (t) => {
  const { fixture, beta } = await seed(t, "story-063-registration-reasons");
  const betaRoot = join(fixture.base, "beta");
  const portal = await startPortal({ ...fixture, library: null, cwd: fixture.proseRoot });
  const browser = await launchBrowser(t, chromium, { headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const traffic = recordTraffic(page, "story-063-registration-reasons");
  t.after(() => traffic.retain());
  const evidence = { story: "063", candidate: "d9f04516081378c98103fcae9744064204a46f9e",
    fixture: { currentPath: fixture.proseRoot, otherPath: betaRoot, projectId: beta }, locales: [], removalPreview: null };
  const copy = {
    en: { switchLabel: "Switch to this", removeLabel: "Remove",
      switchReason: "This registration is already selected.", removeReason: "This registration is in use and cannot be removed here." },
    "zh-CN": { switchLabel: "切换到它", removeLabel: "移除", switchReason: "此登记已选中。", removeReason: "此登记正在使用中，不能从此行移除。" },
    ja: { switchLabel: "切り替える", removeLabel: "削除", switchReason: "この登録はすでに選択されています。", removeReason: "この登録は使用中のため、この行から削除できません。" },
    ko: { switchLabel: "전환", removeLabel: "삭제", switchReason: "이미 선택된 등록입니다.", removeReason: "사용 중인 등록은 이 행에서 삭제할 수 없습니다." },
    fr: { switchLabel: "Sélectionner", removeLabel: "Supprimer", switchReason: "Cette inscription est déjà sélectionnée.", removeReason: "Cette inscription est utilisée et ne peut pas être supprimée depuis cette ligne." },
  };
  const rowFor = (path) => page.locator(`[data-atelier-unregister-trigger=${JSON.stringify(path)}]`).locator("xpath=ancestor::*[@role='row'][1]");
  const actionButtons = (row) => row.locator(".atelier-actions button");
  const reasonEvidence = async (button) => button.evaluate((element) => {
    const describedBy = (element.getAttribute("aria-describedby") ?? "").split(/\s+/u).filter(Boolean);
    return {
      disabled: element.disabled,
      title: element.title,
      ariaLabel: element.getAttribute("aria-label"),
      describedBy,
      accessibleDescription: describedBy.map((id) => element.ownerDocument.getElementById(id)?.textContent?.trim())
        .filter(Boolean).join(" "),
    };
  });
  const inspectRow = async (path, current, localeCopy) => {
    const row = rowFor(path);
    const switchButton = actionButtons(row).nth(0);
    const removeButton = row.locator("[data-atelier-unregister-trigger]");
    const switchResult = await reasonEvidence(switchButton);
    const remove = await reasonEvidence(removeButton);
    assert.equal(switchResult.disabled, current);
    assert.equal(remove.disabled, current);
    assert.equal(switchResult.title, current ? `${localeCopy.switchLabel} — ${localeCopy.switchReason}` : localeCopy.switchLabel);
    assert.equal(remove.title, current ? `${localeCopy.removeLabel} — ${localeCopy.removeReason}` : localeCopy.removeLabel);
    assert.equal(switchResult.accessibleDescription, current ? localeCopy.switchReason : "");
    assert.equal(remove.accessibleDescription, current ? localeCopy.removeReason : "");
    if (current) {
      assert.ok((await switchButton.ariaSnapshot()).includes(localeCopy.switchReason));
      assert.ok((await removeButton.ariaSnapshot()).includes(localeCopy.removeReason));
    }
    return { path, current, switch: switchResult, remove,
      switchSnapshot: await switchButton.ariaSnapshot(), removeSnapshot: await removeButton.ariaSnapshot() };
  };
  const changeLocale = async (locale) => {
    const option = localeMenu.find((entry) => entry.locale === locale);
    assert.ok(option, `locale ${locale} is available`);
    const toggle = page.locator("[data-locale-menu-toggle]");
    await toggle.press("Enter");
    await page.getByRole("option", { name: option.nativeName, exact: true }).press("Enter");
    await page.waitForFunction((selected) => document.documentElement.lang === selected, locale);
  };
  const switchTo = async (path) => {
    const button = actionButtons(rowFor(path)).nth(0);
    assert.equal(await button.isEnabled(), true, "a different registration remains switchable");
    const responsePromise = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/library"
      && response.request().method() === "POST");
    const [response] = await Promise.all([responsePromise, button.click()]);
    const body = await response.json();
    assert.equal(response.status(), 200, body.reasonCode);
    await page.waitForFunction((expectedPath) => Array.from(document.querySelectorAll("[role=row]"))
      .some((row) => row.textContent.includes(expectedPath) && row.querySelector(".atelier-actions button")?.disabled), path);
    return { request: response.request().postDataJSON(), status: response.status(), receipt: body };
  };

  await openTestPage(page, `${portal.url}#/projects`);
  await page.locator(".atelier-project-layout").waitFor();
  await rowFor(fixture.proseRoot).waitFor();
  await rowFor(betaRoot).waitFor();
  const registryBefore = await cli(["library-list"], fixture.deviceEnv);
  let currentPath = fixture.proseRoot;
  for (const locale of ["zh-CN", "en", "fr", "ja", "ko"]) {
    await changeLocale(locale);
    const localeCopy = copy[locale];
    const currentBefore = await inspectRow(currentPath, true, localeCopy);
    const otherPath = currentPath === fixture.proseRoot ? betaRoot : fixture.proseRoot;
    const otherBefore = await inspectRow(otherPath, false, localeCopy);
    await capture(page, `story-063-${locale}-current`);
    const switched = await switchTo(otherPath);
    const currentAfter = await inspectRow(otherPath, true, localeCopy);
    const previousAfter = await inspectRow(currentPath, false, localeCopy);
    await capture(page, `story-063-${locale}-after-switch`);
    evidence.locales.push({ locale, currentBefore, otherBefore, switch: switched, currentAfter, previousAfter });
    currentPath = otherPath;
  }
  if (currentPath !== fixture.proseRoot) {
    await changeLocale("en");
    const switchBack = await switchTo(fixture.proseRoot);
    evidence.switchBack = switchBack;
  }

  const inactiveRemoveButton = rowFor(betaRoot).locator("[data-atelier-unregister-trigger]");
  assert.equal(await inactiveRemoveButton.isEnabled(), true, "a non-current registration keeps its existing remove flow");
  const unregisterPromise = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/libraries/unregister"
    && response.request().method() === "POST");
  await inactiveRemoveButton.click();
  const unregisterResponse = await unregisterPromise;
  const unregisterPlan = await unregisterResponse.json();
  assert.equal(unregisterResponse.status(), 200, unregisterPlan.reasonCode);
  assert.equal(unregisterPlan.confirmed, false, "the row action opens the existing non-destructive preview");
  const dialog = page.locator(".atelier-modal-layer > .tcrn-dialog");
  await dialog.waitFor();
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await dialog.waitFor({ state: "detached" });
  await rowFor(betaRoot).waitFor();
  const rowAfterCancel = await inspectRow(betaRoot, false, copy.en);
  const unregisterRequests = traffic.entries.filter((entry) => entry.path === "/api/libraries/unregister" && entry.method === "POST");
  assert.equal(unregisterRequests.length, 1);
  assert.equal(unregisterRequests[0].body?.confirm, undefined, "cancellation never sends the confirm:true write");
  const registryAfter = await cli(["library-list"], fixture.deviceEnv);
  assert.ok(registryBefore.entries.some(entry => entry.projectPath === betaRoot));
  assert.ok(registryAfter.entries.some(entry => entry.projectPath === betaRoot), "the registration remains after canceling the preview");
  evidence.removalPreview = { request: unregisterRequests[0].body, status: unregisterResponse.status(), receipt: unregisterPlan,
    registryBefore, registryAfter, rowAfterCancel, remainingRegisteredRowCount: await rowFor(betaRoot).count() };
  await traffic.retain();
  evidence.browserApiTraffic = traffic.entries;
  await writeEvidence("story-063-registration-reasons.json", evidence);
  assert.deepEqual(traffic.errors, []);
});

test("the mobile navigation sheet keeps the group control and pin independently clickable", {
  skip: !chromium,
  timeout: 60_000,
}, async (t) => {
  const fixture = await browserScratch(t, "atelier-narrow-navigation-", "ATELIER-VISUAL");
  const portal = await startPortal(fixture);
  const browser = await launchBrowser(t, chromium, { headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 900 }, locale: "en-US" });
  page.setDefaultTimeout(10_000);
  await openTestPage(page, portal.url + "#/work");
  await projectButton(page).getByText("ATELIER-VISUAL", { exact: true }).waitFor();
  for (const [trigger, panel] of [["[data-shell-bell]", ".atelier-notification-popover"], ["[data-shell-avatar]", "[data-panel='account']"]]) {
    await page.locator(trigger).click();
    await page.locator(panel).waitFor();
    await page.keyboard.press("Escape");
    await page.locator(panel).waitFor({ state: "hidden" });
  }
  await page.locator(".tcrn-shell-brand").click();
  const sheet = page.locator(".tcrn-shell-sheet__panel");
  const group = sheet.locator(".tcrn-nav-item[role='button']").filter({ hasText: "Work practices" }).first();
  await group.waitFor();
  const targets = await group.evaluate((button) => {
    const pin = button.parentElement.querySelector("[data-pin-button]");
    const hit = (element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    };
    return { group: hit(button), pin: hit(pin), gap: pin.getBoundingClientRect().left - button.getBoundingClientRect().right };
  });
  assert.equal(targets.group, true);
  assert.equal(targets.pin, true);
  assert.ok(targets.gap > 0);
  await group.click();
  await sheet.locator('a[href="#/rules"]').click();
  await page.locator('[data-page="rules"]').waitFor();
  await sheet.waitFor({ state: "hidden" });
});

test("Repair-06 modal widths and unregister cancellation preserve the registration and focus", {
  skip: !chromium,
  timeout: 210_000,
}, async (t) => {
  const fixture = await browserScratch(t, "atelier-repair06-modal-", "ATELIER-REPAIR06-MODAL");
  const portal = await startPortal(fixture);
  const browser = await launchBrowser(t, chromium, { headless: true });

  const widthByDialog = {
    "08-03": 460,
    "10-03": 460,
    "12-03": 480,
    "12-04": 520,
    "12-05": 520,
    "12-06": 520,
  };
  const measurements = { schemaVersion: "tcrn.repair06-visual-modal-measurements.v1", viewport: [1440, 900], browserVersion: browser.version(), themes: {} };
  const interactions = { schemaVersion: "tcrn.repair06-visual-modal-interactions.v1", themes: {} };
  const browserStdout = [];
  const browserStderr = [];
  let seededVariable = false;
  let seededGate = false;

  const route = async (page, name) => {
    await page.evaluate((id) => { location.hash = "#/" + id; }, name);
    await page.locator(`[data-page="${name}"]`).waitFor();
  };
  const dialogLocator = (page) => page.locator(".atelier-modal-layer > .tcrn-dialog");
  const measureDialog = async (page, id, captures) => {
    const dialog = dialogLocator(page);
    await dialog.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const measurement = await dialog.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return {
        className: element.className,
        bounds: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height },
        scrollHeight: element.scrollHeight,
        clientHeight: element.clientHeight,
        visibleText: element.innerText,
      };
    });
    assert.equal(Math.round(measurement.bounds.width), widthByDialog[id], `${id} dialog width`);
    assert.ok(measurement.visibleText.trim(), `${id} visible dialog content`);
    assert.ok(measurement.scrollHeight <= measurement.clientHeight, `${id} dialog content fits without internal clipping`);
    captures.push({ id, expectedWidth: widthByDialog[id], ...measurement,
      screenshot: (await dialog.screenshot({ animations: "disabled" })).toString("base64") });
    return measurement;
  };
  const cancelDialog = async (page) => {
    const dialog = dialogLocator(page);
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await dialog.waitFor({ state: "detached" });
  };
  const saveDialogMontage = async (theme, captures) => {
    if (!artifactDirectory) return;
    const screenshotDirectory = join(artifactDirectory, "screens");
    await mkdir(screenshotDirectory, { recursive: true });
    const montage = await browser.newPage({ viewport: { width: 1120, height: 900 } });
    const tiles = captures.map(({ id, expectedWidth, bounds, screenshot }) =>
      `<figure><figcaption>${id} · expected ${expectedWidth}px · measured ${Math.round(bounds.width)}px</figcaption><img src="data:image/png;base64,${screenshot}" alt="${id} dialog"></figure>`).join("");
    await montage.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><style>
      body{margin:12px;font:13px system-ui,sans-serif;color:#171715;background:#f6f5f1}
      main{display:grid;grid-template-columns:1fr 1fr;align-items:start;gap:12px}
      figure{min-width:0;margin:0;padding:8px;border:1px solid #aaa;background:#fff}
      figcaption{margin-bottom:8px;font-weight:600}
      img{display:block;max-width:100%;height:auto;margin:auto}
    </style><main>${tiles}</main></html>`);
    await montage.evaluate(async () => Promise.all(Array.from(document.images, (image) => image.decode())));
    await montage.screenshot({ path: join(screenshotDirectory, `dialog-widths-${theme}.png`), fullPage: true });
    await montage.close();
  };

  for (const theme of ["light", "dark"]) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 }, locale: "en-US", colorScheme: theme,
    });
    await context.addInitScript((selectedTheme) => {
      localStorage.setItem("atelier.theme", selectedTheme);
      localStorage.setItem("atelier.locale", "en");
    }, theme);
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    page.on("console", (message) => {
      const row = { type: message.type(), text: message.text() };
      (message.type() === "error" ? browserStderr : browserStdout).push({ theme, ...row });
    });
    page.on("pageerror", (error) => browserStderr.push({ theme, type: "pageerror", text: error.message }));
    await openTestPage(page, portal.url + "#/variables");
    await page.locator('[data-page="variables"]').waitFor();
    const captures = [];
    const themeMeasurements = {};
    const themeInteractions = {};

    if (!seededVariable) {
      await page.getByRole("button", { name: "Add variable", exact: true }).first().click();
      const editor = page.locator(".atelier-variable-editor");
      await editor.waitFor();
      await editor.locator('[name="name"]').fill("review.modal");
      await editor.locator('[name="value"]').fill("Review modal reference");
      await editor.getByRole("button", { name: "Save", exact: true }).click();
      await page.getByRole("button", { name: "Edit", exact: true }).waitFor();
      seededVariable = true;
    }
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await page.locator(".atelier-variable-editor").getByRole("button", { name: "Remove", exact: true }).click();
    themeMeasurements["08-03"] = await measureDialog(page, "08-03", captures);
    await cancelDialog(page);

    await route(page, "gates");
    if (!seededGate) {
      await page.getByRole("button", { name: /add gate/iu }).first().click();
      const editor = page.locator(".atelier-gate-editor");
      await editor.waitFor();
      await editor.locator('[name="name"]').fill("baseline-verification");
      await editor.getByRole("button", { name: "Save", exact: true }).click();
      await page.waitForFunction(() => location.hash.includes("baseline-verification"));
      await page.locator(".atelier-gate-editor").getByRole("button", { name: "Remove", exact: true }).waitFor();
      seededGate = true;
    }
    await page.locator(".atelier-gate-editor").getByRole("button", { name: "Remove", exact: true }).click();
    themeMeasurements["10-03"] = await measureDialog(page, "10-03", captures);
    await cancelDialog(page);

    await route(page, "projects");
    const projectLayout = page.locator(".atelier-project-layout");
    await projectLayout.getByRole("button", { name: /register/iu }).first().click();
    themeMeasurements["12-04"] = await measureDialog(page, "12-04", captures);
    await cancelDialog(page);

    await projectLayout.getByRole("button", { name: /declare.*role/iu }).click();
    themeMeasurements["12-05"] = await measureDialog(page, "12-05", captures);
    await cancelDialog(page);

    const projectButtons = projectLayout.getByRole("button");
    let rootButton = null;
    for (let index = 0; index < await projectButtons.count(); index += 1) {
      const button = projectButtons.nth(index);
      if (/root/iu.test(await button.innerText())) { rootButton = button; break; }
    }
    assert.ok(rootButton, "managed project root button is available");
    await rootButton.click();
    await page.waitForFunction(() => {
      const dialog = document.querySelector(".atelier-modal-layer > .tcrn-dialog");
      return dialog && !dialog.innerText.includes("Reading from Einzbern");
    });
    themeMeasurements["12-06"] = await measureDialog(page, "12-06", captures);
    await cancelDialog(page);

    const registryBefore = await cli(["library-list"], fixture.deviceEnv);
    const unregisterRequests = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname === "/api/libraries/unregister") {
        unregisterRequests.push({ method: request.method(), body: request.postDataJSON() });
      }
    });
    const removeButtons = page.getByRole("button", { name: "Remove", exact: true });
    let removeButton = null;
    for (let index = 0; index < await removeButtons.count(); index += 1) {
      const button = removeButtons.nth(index);
      if (await button.isEnabled()) { removeButton = button; break; }
    }
    assert.ok(removeButton, "a non-current project registration can be removed");
    const triggerPath = await removeButton.getAttribute("data-atelier-unregister-trigger");
    assert.ok(triggerPath);
    const [planResponse] = await Promise.all([
      page.waitForResponse((response) => new URL(response.url()).pathname === "/api/libraries/unregister"
        && response.request().method() === "POST"),
      removeButton.click(),
    ]);
    assert.equal(planResponse.status(), 200);
    const plan = await planResponse.json();
    assert.equal(plan.confirmed, false);
    const unregisterDialog = dialogLocator(page);
    await unregisterDialog.waitFor();
    const unregisterText = await unregisterDialog.innerText();
    assert.match(unregisterText, /does not delete the project directory, library, or files/iu);
    assert.match(unregisterText, /Cancel keeps the registration/iu);
    assert.match(unregisterText, /register the same project path again/iu);
    themeMeasurements["12-03"] = await measureDialog(page, "12-03", captures);
    const focusBeforeCancel = await page.evaluate(() => ({
      tag: document.activeElement?.tagName,
      text: document.activeElement?.innerText,
      inDialog: Boolean(document.activeElement?.closest('[role="dialog"]')),
    }));
    const cancel = unregisterDialog.getByRole("button", { name: "Cancel", exact: true });
    await cancel.focus();
    await cancel.press("Enter");
    await unregisterDialog.waitFor({ state: "detached" });
    try {
      await page.waitForFunction((path) => document.activeElement?.getAttribute("data-atelier-unregister-trigger") === path,
        triggerPath, { timeout: 5_000 });
    } catch {
      const debug = await page.evaluate((path) => ({
        active: { tag: document.activeElement?.tagName, text: document.activeElement?.innerText,
          path: document.activeElement?.getAttribute("data-atelier-unregister-trigger") },
        matching: Array.from(document.querySelectorAll("[data-atelier-unregister-trigger]"))
          .map((element) => ({ path: element.getAttribute("data-atelier-unregister-trigger"), disabled: element.disabled })),
        dialogs: document.querySelectorAll(".atelier-modal-layer > .tcrn-dialog").length,
        bodyText: document.body.innerText.slice(-500), expectedPath: path,
        backgroundInert: document.getElementById("atelier")?.inert,
      }), triggerPath);
      assert.fail(`unregister trigger focus was not restored: ${JSON.stringify({ debug, unregisterRequests })}`);
    }
    const focusAfterCancel = await page.evaluate(() => ({
      tag: document.activeElement?.tagName,
      text: document.activeElement?.innerText,
      projectPath: document.activeElement?.getAttribute("data-atelier-unregister-trigger"),
    }));
    assert.equal(focusAfterCancel.projectPath, triggerPath);
    const registryAfter = await cli(["library-list"], fixture.deviceEnv);
    assert.deepEqual(registryAfter, registryBefore, "cancelling leaves the device registry unchanged");
    assert.deepEqual(unregisterRequests, [{ method: "POST", body: { projectPath: triggerPath } }],
      "cancellation does not submit the unregister confirmation");
    themeInteractions.unregister = {
      triggerPath,
      plan: { status: planResponse.status(), confirmed: plan.confirmed, remaining: plan.remaining, reasonCode: plan.reasonCode },
      dialogText: unregisterText,
      focusBeforeCancel,
      focusAfterCancel,
      cancelKey: "Enter",
      registryUnchanged: true,
      confirmRequestSent: false,
      requests: unregisterRequests,
    };
    if (theme === "light" && artifactDirectory) {
      const screenshotDirectory = join(artifactDirectory, "screens");
      await mkdir(screenshotDirectory, { recursive: true });
      await page.screenshot({ path: join(screenshotDirectory, "unregister-cancel-focus.png"), animations: "disabled" });
    }

    measurements.themes[theme] = themeMeasurements;
    interactions.themes[theme] = themeInteractions;
    await saveDialogMontage(theme, captures);
    await page.close();
    await context.close();
  }

  assert.deepEqual(browserStderr, [], "browser has no console or page errors");
  if (artifactDirectory) {
    await mkdir(artifactDirectory, { recursive: true });
    await writeEvidence("visual-measurements.json", measurements);
    await writeEvidence("interaction-results.json", interactions);
    await writeEvidence("commands.json", {
      build: ["pnpm", "run", "build"],
      test: [process.execPath, "--test", "--test-name-pattern=Repair-06 modal widths and unregister cancellation", "portal/tests/ui-shell-scope.test.mjs"],
      environment: { TCRN_PLAYWRIGHT_MODULE: process.env.TCRN_PLAYWRIGHT_MODULE ?? null,
        TCRN_SHELL_SCOPE_EVIDENCE_DIR: artifactDirectory ?? null },
      browser: { module: process.env.TCRN_PLAYWRIGHT_MODULE ?? "playwright", version: browser.version(), viewport: [1440, 900], themes: ["light", "dark"] },
    });
    await mkdir(join(artifactDirectory, "raw"), { recursive: true });
    await writeFile(join(artifactDirectory, "raw", "browser.stdout"), browserStdout.map((row) => JSON.stringify(row)).join("\n") + (browserStdout.length ? "\n" : ""));
    await writeFile(join(artifactDirectory, "raw", "browser.stderr"), browserStderr.map((row) => JSON.stringify(row)).join("\n") + (browserStderr.length ? "\n" : ""));
    await writeFile(join(artifactDirectory, "raw", "browser.exit"), "0\n");
  }
});
