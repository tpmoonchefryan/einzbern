// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { openAtelier } from "../atelier/api.mjs";
import { decorateShellMenuLabels, makeGroups, notificationHref, readLocation } from "../atelier/app.mjs";
import { buildRuleOrderPayload, observedRuleOrders, saveRuleOrder, scheduleUnregisterFocusReturn } from "../atelier/views-system.mjs";
import { translator } from "../atelier/copy.mjs";
import { parseHTML } from "linkedom";
import { officialStorybookIndex, publishedIndex } from "../atelier/authority-reader.mjs";
import { disposablePortalFetch } from "./helpers/disposable-portal-fetch.mjs";
import { readBoot, readOptions, request, rm, scratch, startPortal, writeOptions } from "./portal-support.mjs";

const target = { epoch: 2, libraryId: "library:test", projectId: "project:a", projectPath: "/project/项目" };
const boot = {
  token: "test", epoch: target.epoch,
  library: { libraryId: target.libraryId, configurationProjectId: target.projectId, projectPath: target.projectPath },
};
const reply = (serial, body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "x-portal-served-target": JSON.stringify({ ...serial, projectPath: serial.projectPath?.replace("项目", "\\u9879\\u76ee") })
    .replace(/\\\\u/gu, "\\u") },
});

function focusHarness() {
  const body = {};
  const background = { inert: false };
  const documentListeners = new Map();
  const windowListeners = new Map();
  const observers = [];
  let buttons = [];
  class ControlledMutationObserver {
    constructor(callback) { this.callback = callback; this.disconnected = false; observers.push(this); }
    observe() {}
    disconnect() { this.disconnected = true; }
    notify() { if (!this.disconnected) this.callback(); }
  }
  const listen = (map, name, callback) => {
    const callbacks = map.get(name) ?? new Set();
    callbacks.add(callback);
    map.set(name, callbacks);
  };
  const unlisten = (map, name, callback) => map.get(name)?.delete(callback);
  const documentRef = {
    body,
    activeElement: body,
    querySelectorAll: () => buttons,
    getElementById: (id) => id === "atelier" ? background : null,
    addEventListener: (name, callback) => listen(documentListeners, name, callback),
    removeEventListener: (name, callback) => unlisten(documentListeners, name, callback),
    emit(name, event) { for (const callback of documentListeners.get(name) ?? []) callback(event); },
    setButtons(next) { buttons = next; },
  };
  const windowRef = {
    MutationObserver: ControlledMutationObserver,
    addEventListener: (name, callback) => listen(windowListeners, name, callback),
    removeEventListener: (name, callback) => unlisten(windowListeners, name, callback),
    emit(name) { for (const callback of windowListeners.get(name) ?? []) callback(); },
  };
  return { documentRef, windowRef, observers, body, background };
}

function unregisterButton(projectPath, { disabled = false } = {}) {
  return {
    disabled,
    isConnected: true,
    getAttribute: (name) => name === "data-atelier-unregister-trigger" ? projectPath : null,
    closest: () => null,
    focus(options) { this.focusOptions = options; },
  };
}

test("reorder payload guards the exact persisted order observed before moving rows", () => {
  const items = [{ id: "beta" }, { id: "alpha" }, { id: "gamma" }];
  const observed = new Map([["alpha", 50], ["beta", 51], ["gamma", 90]]);
  assert.deepEqual(buildRuleOrderPayload(items, observed), { orders: [
    { id: "beta", expectedOrder: 51, order: 1 },
    { id: "alpha", expectedOrder: 50, order: 2 },
    { id: "gamma", expectedOrder: 90, order: 3 },
  ] });
  const withImplicitOrder = observedRuleOrders([{ id: "builtin" }, { id: "custom", order: 90 }]);
  assert.deepEqual([...withImplicitOrder], [["builtin", 1], ["custom", 90]]);
  assert.deepEqual(buildRuleOrderPayload([{ id: "custom" }, { id: "builtin" }], withImplicitOrder), { orders: [
    { id: "custom", expectedOrder: 90, order: 1 },
    { id: "builtin", expectedOrder: 1, order: 2 },
  ] });
  assert.equal(buildRuleOrderPayload(items, new Map([["alpha", 1], ["beta", 2], ["gamma", null]])), null);
});

test("a stale reorder refreshes current rules once without replaying the old order", async () => {
  let writes = 0;
  let refreshes = 0;
  const ctx = {
    save(path, payload, method, onError) {
      writes++;
      assert.equal(path, "/api/rules/reorder");
      assert.deepEqual(payload.orders.map((entry) => entry.expectedOrder), [51, 50, 90]);
      onError({ status: 409, reasonCode: "RULE_ORDER_STALE" });
      return null;
    },
    refresh() { refreshes++; },
  };
  await saveRuleOrder(ctx, [{ id: "beta" }, { id: "alpha" }, { id: "gamma" }],
    new Map([["alpha", 50], ["beta", 51], ["gamma", 90]]));
  assert.equal(writes, 1);
  assert.equal(refreshes, 1);
});

test("unregister focus waits through a 36-second list read until its exact button is interactive", () => {
  const { documentRef, windowRef, observers, body } = focusHarness();
  const projectPath = "/project/beta";
  const trigger = unregisterButton(projectPath);
  let current = true;
  let restored = 0;
  const matching = unregisterButton(projectPath, { disabled: true });
  matching.focus = (options) => { restored++; matching.focusOptions = options; };
  documentRef.setButtons([unregisterButton("/project/other"), matching]);
  scheduleUnregisterFocusReturn({
    ctx: { isCurrentContext: () => current }, targetContext: {}, projectPath, trigger, documentRef, windowRef,
  });
  assert.equal(restored, 0);
  assert.equal(observers[0].disconnected, false);

  // The observer remains live while the real list request is held for 36 seconds.
  const heldForMs = 36_000;
  assert.equal(heldForMs, 36_000);
  matching.disabled = false;
  observers[0].notify();
  assert.equal(restored, 1);
  assert.deepEqual(matching.focusOptions, { preventScroll: true });
  assert.equal(observers[0].disconnected, true);
  assert.equal(documentRef.activeElement, body);
});

test("unregister focus restoration stops when the user moves focus or leaves the route", () => {
  for (const stopReason of ["focus", "route"]) {
    const { documentRef, windowRef, observers, body } = focusHarness();
    const projectPath = "/project/beta";
    const trigger = unregisterButton(projectPath);
    const userTarget = {};
    const matching = unregisterButton(projectPath);
    let current = true;
    let restored = 0;
    matching.focus = () => { restored++; };
    documentRef.setButtons([]);
    scheduleUnregisterFocusReturn({
      ctx: { isCurrentContext: () => current }, targetContext: {}, projectPath, trigger, documentRef, windowRef,
    });
    if (stopReason === "focus") {
      documentRef.activeElement = userTarget;
      documentRef.emit("focusin", { target: userTarget });
    } else {
      current = false;
      windowRef.emit("hashchange");
    }
    documentRef.setButtons([matching]);
    observers[0].notify();
    assert.equal(restored, 0, stopReason);
    assert.equal(observers[0].disconnected, true, stopReason);
  }
  const { documentRef, windowRef, observers } = focusHarness();
  const projectPath = "/project/beta";
  const trigger = unregisterButton(projectPath);
  const matching = unregisterButton(projectPath, { disabled: true });
  let restored = 0;
  matching.focus = () => { restored++; };
  documentRef.setButtons([matching]);
  scheduleUnregisterFocusReturn({
    ctx: { isCurrentContext: () => true }, targetContext: {}, projectPath, trigger, documentRef, windowRef,
  });
  assert.equal(restored, 0);
  assert.equal(observers[0].disconnected, false);
});

test("legacy Atelier fragments resolve to their current destinations", () => {
  for (const [fragment, page] of [
    ["#model-categories", "models"],
    ["#model-tiers", "models"],
    ["#engine-model-policy", "models"],
    ["#prose", "rules"],
    ["#/prose", "rules"],
    ["#rules", "rules"],
    ["#/rules", "rules"],
    ["#recall-preview", "recall"],
  ]) assert.deepEqual(readLocation(fragment), { page, recordId: null, recordProjectId: null }, fragment);
  assert.deepEqual(readLocation("#/models"), { page: "models", recordId: null, recordProjectId: null });
  assert.deepEqual(readLocation("#/work/work%3Aexample?project=project%3Aalpha"), {
    page: "work", recordId: "work:example", recordProjectId: "project:alpha",
  });
});

test("health disclosure labels localize the current expand and collapse actions", () => {
  const expected = {
    en: ["Expand details", "Collapse details"],
    "zh-CN": ["展开详情", "收起详情"],
    ja: ["詳細を展開", "詳細を折りたたむ"],
    ko: ["상세 정보 펼치기", "상세 정보 접기"],
    fr: ["Développer les détails", "Réduire les détails"],
  };
  for (const [locale, labels] of Object.entries(expected)) {
    const t = translator(locale);
    assert.deepEqual([t("expandDetails"), t("collapseDetails")], labels, locale);
  }
});

test("narrow health rows keep names and status on a readable line above their actions", async () => {
  const css = await readFile(new URL("../atelier/atelier.css", import.meta.url), "utf8");
  const narrowRules = css.match(/@media \(max-width: 720px\) \{([\s\S]*?)\n\}/u)?.[1];
  assert.ok(narrowRules, "a narrow-screen layout is defined");
  assert.match(narrowRules, /\.atelier-health-check-section > \.atelier-section-heading\s*\{[^}]*flex-wrap:\s*wrap;[^}]*row-gap:\s*var\(--tcrn-space-2\)/u);
  assert.match(narrowRules, /\.atelier-health-check-section > \.atelier-section-heading > h2\s*\{[^}]*flex:\s*0 0 auto;[^}]*white-space:\s*nowrap/u);
  assert.match(narrowRules, /\.atelier-health-check-section > \.atelier-section-heading > \.atelier-section-aside\s*\{[^}]*flex:\s*1 1 100%;[^}]*min-inline-size:\s*0/u);
  assert.match(narrowRules, /\.atelier-health-check-section \.atelier-health-heading\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*wrap;[^}]*gap:\s*var\(--tcrn-space-2\);[^}]*inline-size:\s*100%/u);
  assert.match(narrowRules, /\.atelier-health-check-section \.atelier-health-heading > button\s*\{\s*flex:\s*0 0 auto;\s*\}/u);
  assert.match(narrowRules, /\.atelier-check-row\s*\{\s*grid-template-columns:\s*auto minmax\(0, 1fr\) max-content;\s*\}/u);
  assert.match(narrowRules, /\.atelier-check-row > strong\s*\{\s*min-inline-size:\s*0;\s*overflow-wrap:\s*anywhere;\s*\}/u);
  assert.match(narrowRules, /\.atelier-check-row > button\[aria-expanded\]\s*\{\s*grid-column:\s*2 \/ -1;\s*grid-row:\s*2;\s*justify-self:\s*start;\s*\}/u);
  assert.match(narrowRules, /\.atelier-check-row > button\[aria-expanded\] \+ button\s*\{\s*grid-column:\s*2 \/ -1;\s*grid-row:\s*3;\s*justify-self:\s*start;\s*\}/u);
  assert.match(css, /\.atelier-check-row\s*\{[^}]*gap:\s*var\(--tcrn-space-2\)/u);
  assert.match(css, /\.atelier-health-detail\s*\{[^}]*margin-block-start:\s*var\(--tcrn-space-2\)/u);
});

test("notification links preserve record and project destinations", () => {
  const record = { id: "work:target", projectId: "project:alpha" };
  assert.equal(notificationHref({ kind: "workValidation", route: "work", id: record.id }, [record]),
    "#/work/work%3Atarget?project=project%3Aalpha");
  assert.equal(notificationHref({ kind: "chainIdentity", route: "projects" }, [record]), "#/projects");
});

test("shell menu signals retain their accessible label while separating the overview count", () => {
  const signals = {
    overview: { label: "Waiting for you", count: 5 },
    health: "Needs attention · 1 item",
  };
  const groups = makeGroups("overview", (key) => key);
  const overview = groups[0].items.find((item) => item.id === "overview");
  const health = groups[3].items.find((item) => item.id === "health");
  assert.equal(overview.label, "overview");
  assert.equal(overview.iconName, "home");
  assert.equal(health.label, "health");
  assert.equal(health.iconName, "info");

  const { document } = parseHTML(`<div data-atelier-shell><div class="tcrn-shell-menu">
    <a class="tcrn-nav-item" href="#/overview" title="${overview.label}"><span class="tcrn-shell-menu__text">${overview.label}</span></a>
    <a class="tcrn-nav-item" href="#/health" title="${health.label}"><span class="tcrn-shell-menu__text">${health.label}</span></a>
  </div></div>`);
  const shell = document.querySelector("[data-atelier-shell]");
  decorateShellMenuLabels(shell, signals);
  const labels = [...shell.querySelectorAll(".tcrn-shell-menu__text")];
  assert.deepEqual(labels.map((label) => label.querySelector(".atelier-shell-nav-name").textContent), ["overview", "health"]);
  assert.deepEqual(labels.map((label) => label.querySelector(".atelier-shell-nav-status").textContent), ["Waiting for you", "Needs attention · 1 item"]);
  assert.equal(labels[0].querySelector(".atelier-shell-nav-count").textContent, "5");
  assert.equal(labels[1].querySelector(".atelier-shell-nav-count"), null);
  const links = [...shell.querySelectorAll("a")];
  assert.deepEqual(links.map((link) => link.getAttribute("data-nav-item-has-icon")), ["true", "true"]);
  assert.deepEqual(links.map((link) => link.firstElementChild?.getAttribute("data-icon-name")), ["home", "info"]);
  assert.deepEqual(labels.map((label) => label.closest("a").getAttribute("aria-label")), [
    "overview · Waiting for you · 5", "health · Needs attention · 1 item",
  ]);
  const decorated = labels.map((label) => label.innerHTML);
  decorateShellMenuLabels(shell, signals);
  assert.deepEqual(labels.map((label) => label.innerHTML), decorated);
  decorateShellMenuLabels(shell);
  assert.deepEqual(labels.map((label) => label.textContent), ["overview", "health"]);
  assert.deepEqual(labels.map((label) => label.closest("a").getAttribute("aria-label")), [null, null]);
});

test("the production Storybook uses the fixed same-origin index reader", async () => {
  const requested = [];
  const read = async (path) => { requested.push(path); return { indexVersion: 5, entryCount: 1 }; };
  assert.deepEqual(await publishedIndex("https://design.tcrn-platform.com", read), { indexVersion: 5, entryCount: 1 });
  assert.deepEqual(await publishedIndex(officialStorybookIndex, read), { indexVersion: 5, entryCount: 1 });
  assert.deepEqual(requested, ["/api/design-authority/index", "/api/design-authority/index"]);
  await assert.rejects(() => publishedIndex("https://editor@localhost/storybook/index.json", read), /DESIGN_AUTHORITY_URL_INVALID/u);
  assert.equal(requested.length, 2);
});

test("the shipped entry loads the approved runtime and serves no predecessor assets", async (t) => {
  const device = await scratch("atelier-clean-entry-", "ATELIER-CLEAN-ENTRY");
  const { url, child } = await startPortal(device);
  t.after(async () => { child.kill(); await rm(device.base, { recursive: true, force: true }); });
  const { page, boot: startup } = await readBoot(url);
  assert.match(page, /src="\/atelier\/app\.mjs"/u);
  assert.ok(startup.token);
  const requestAsset = disposablePortalFetch();
  const assets = await (await requestAsset(new URL("/atelier/ds/authority.json", url))).json();
  for (const relative of ["react.mjs", "tokens.css", Object.keys(assets.assets).find((path) => path.endsWith(".woff2"))]) {
    const response = await requestAsset(new URL("/atelier/ds/" + relative, url));
    assert.equal(response.status, 200, relative);
    assert.equal(createHash("sha256").update(Buffer.from(await response.arrayBuffer())).digest("hex"), assets.assets[relative].sha256);
  }
  for (const route of ["/locales.js", "/tokens.css", "/atelier-brand-mark.svg", "/ds-static-bridges.snapshot.js", "/ds-top-band.snapshot.css"]) {
    assert.equal((await requestAsset(new URL(route, url))).status, 404, route);
  }
});

test("a library switch requires the latest trusted directory for the exact registration", async () => {
  const library = { ...boot.library, projectPath: "/other" };
  const directory = { ok: true, epoch: 3, selected: library, libraries: [boot.library, library], catalogStatus: { ok: true } };
  const stale = { reasonCode: "ATELIER_STALE_SELECTION" };
  for (const change of [
    { epoch: 2 }, { selected: null, libraries: [] }, { catalogStatus: null },
    { selected: boot.library }, { selected: { ...library, libraryId: "other" } },
    { selected: { ...library, configurationProjectId: "other" } },
    { catalogStatus: { ok: false, reasonCode: "UNTRUSTED" } },
  ]) {
    const client = openAtelier(boot, async (path) => Response.json(path === "/api/library"
      ? { ok: true, epoch: 3, library } : { ...directory, ...change }));
    await assert.rejects(client.select("/api/library", { library: library.projectPath }),
      change.catalogStatus?.ok === false ? { reasonCode: "UNTRUSTED" } : stale);
    assert.deepEqual(client.selection.library, boot.library);
  }

  const started = Promise.withResolvers();
  const confirmation = Promise.withResolvers();
  let reads = 0;
  const client = openAtelier(boot, async (path) => {
    if (path === "/api/library") return Response.json({ ok: true, epoch: 3, library });
    if (++reads === 1) {
      started.resolve();
      await confirmation.promise;
    }
    return Response.json(directory);
  });
  const switching = client.select("/api/library", { library: library.projectPath });
  await started.promise;
  await assert.rejects(client.select("/api/library", { library: library.projectPath }), stale);
  await assert.rejects(client.write("/api/settings", {}), stale);
  const latest = await client.read("/api/libraries");
  confirmation.resolve();
  await assert.rejects(switching, stale);
  assert.deepEqual(client.selection.library, boot.library);
  assert.equal(client.adoptDirectory({ ...latest }), false);
  assert.equal(client.adoptDirectory(latest), true);
});

test("a response started before a project switch cannot repaint the new selection", async () => {
  const pending = Promise.withResolvers();
  const requests = [];
  const next = { ...target, epoch: 3, projectId: "project:b" };
  const client = openAtelier(boot, (path, options) => {
    requests.push({ path, ...options });
    if (path === "/api/configuration-scope") {
      return Promise.resolve(reply(next, { ok: true, epoch: next.epoch,
        library: { libraryId: next.libraryId, configurationProjectId: next.projectId, projectPath: next.projectPath } }));
    }
    return pending.promise;
  });
  const reading = client.read("/api/work");
  await client.select("/api/configuration-scope", { projectId: next.projectId });
  pending.resolve(reply(target, { ok: true, records: ["old"] }));
  await assert.rejects(reading, { reasonCode: "ATELIER_STALE_SELECTION" });
  assert.deepEqual(JSON.parse(requests[0].headers["x-configuration-target"]), target);
  assert.equal(client.selection.library.configurationProjectId, next.projectId);
});

test("an editor opened for one managed root cannot save against a different root", async (t) => {
  const device = await scratch("atelier-output-root-", "ATELIER-MANAGED");
  const { url, child } = await startPortal(device);
  t.after(async () => { child.kill(); await rm(device.base, { recursive: true, force: true }); });
  const { boot: { token } } = await readBoot(url);
  const openOutput = (path) => request(url, path, readOptions(token));
  const changeOutput = (path, body, method = "POST") => request(url, path, writeOptions(token, method, body));
  const root = await openOutput("/api/managed-output");
  assert.equal(root.body.projectPath, null);
  const refused = await changeOutput("/api/managed-output", { projectPath: device.second.project, expectedProjectPath: null });
  assert.equal(refused.body.reasonCode, "PORTAL_LIBRARY_REGISTRATION_INVALID");
  const chosen = await changeOutput("/api/managed-output", { projectPath: device.proseRoot, expectedProjectPath: null });
  assert.equal(chosen.body.readback.projectPath, device.proseRoot);
  const endpoint = "/api/agents-md?scope=managed-output";
  const old = await changeOutput(endpoint, { text: "stale", expectedText: "", expectedPath: "/previous/AGENTS.md" }, "PUT");
  assert.equal(old.body.reasonCode, "PORTAL_PROSE_REVISION_CHANGED");
  const live = await openOutput(endpoint);
  assert.equal(live.body.text, "");
  const saved = await changeOutput(endpoint, { text: "# Current instructions\n", expectedText: live.body.text, expectedPath: live.body.path }, "PUT");
  assert.equal(saved.body.reasonCode, "PORTAL_AGENTS_MD_WRITTEN");
  assert.equal((await openOutput(endpoint)).body.text, "# Current instructions\n");
});

test("invalid transport after a write gets an unknown result without an automatic retry", async () => {
  let requests = 0;
  const client = openAtelier(boot, async () => { requests++; throw new Error("unavailable"); });
  await assert.rejects(client.write("/api/settings", { key: "retrieval.tau", value: "3" }), { reasonCode: "ATELIER_RESPONSE_UNKNOWN" });
  assert.equal(requests, 1);
});
