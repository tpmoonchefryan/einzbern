import { portalFetch as fetch } from "./helpers/isolated-http.mjs";
// SPDX-License-Identifier: Apache-2.0
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { open } from "node:fs/promises";
import { CLI, TEST_ACTOR, join, portalRoot, cli, browserScratch, launchBrowser, assert, scratch, startPortal, test, rm } from "./portal-support.mjs";
import { authorizeTab, confirmSensitiveChange } from "../atelier/app.mjs";

test("the public shell has no capability and only the launch tab can bootstrap and reload", async t => {
  const fixture = await scratch("atelier-auth-", "ATELIER-AUTH");
  const { child, url } = await startPortal(fixture);
  t.after(async () => {
    if (child.exitCode === null) {
      const exited = new Promise(resolve => child.once("exit", resolve));
      child.kill();
      await exited;
    }
    await rm(fixture.base, { recursive: true, force: true });
  });
  const address = new URL(url);
  const shell = await (await fetch(address.origin)).text();
  assert.ok(shell.includes('id="atelier-bootstrap" type="application/json">{}</script>'));
  assert.ok(!shell.includes(address.hash.slice(8)));
  const storage = new Map();
  const browser = {
    location: new URL(address.origin),
    history: { replaceState(_, __, path) { browser.location = new URL(path, address.origin); } },
    sessionStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    fetch: (path, options) => fetch(new URL(path, address.origin), options),
  };
  assert.equal(await authorizeTab(browser), null);
  browser.location = new URL(url + "#/projects");
  const boot = await authorizeTab(browser);
  assert.ok(boot.token && !shell.includes(boot.token));
  assert.equal(browser.location.hash, "#/projects");
  assert.equal((await authorizeTab(browser)).epoch, boot.epoch);
  browser.location = address;
  assert.equal(await authorizeTab(browser), null);
});

test("sensitive write confirmation can be cancelled and does not disclose setting values", () => {
  const messages = [];
  const browser = { confirm: message => { messages.push(message); return false; } };
  const data = { key: "example", value: "private setting" };
  assert.equal(confirmSensitiveChange(browser, "en", "/api/machine-settings", data), false);
  assert.equal(confirmSensitiveChange(browser, "en", "/api/agents-md?scope=managed-output", {}, "PUT"), false);
  assert.equal(confirmSensitiveChange(browser, "en", "/api/variables", {}, "DELETE"), false);
  assert.equal(confirmSensitiveChange(browser, "en", "/api/recall/preview", {}), true);
  assert.equal(messages.length, 3);
  for (const [path, payload] of [
    ["/api/rules/autonomy", { action: "enable" }],
    ["/api/rules/autonomy", { action: "disable" }],
    ["/api/rules/reorder", {}],
    ["/api/rules/resolve", {}],
    ["/api/proposals/rule%3Abatch", { action: "approve" }],
    ["/api/settings", { key: "agents.sharedNavigation" }],
    ["/api/settings", { key: "agents.generation" }],
  ]) {
    assert.equal(confirmSensitiveChange(browser, "en", path, payload), false);
    assert.ok(messages.at(-1).includes(payload.action ?? payload.key ?? path));
    assert.equal(confirmSensitiveChange({ confirm: () => true }, "en", path, payload), true);
  }
  assert.ok(messages.every(message => !message.includes(data.value)));
});

test("browser opens the private link, removes the key and reloads the selected route", {
  skip: !process.env.TCRN_PLAYWRIGHT_MODULE, timeout: 45000,
}, async t => {
  const { chromium } = await import(pathToFileURL(process.env.TCRN_PLAYWRIGHT_MODULE).href);
  const fixture = await browserScratch(t, "atelier-browser-auth-", "BROWSER-AUTH");
  await cli(["machine-settings-set", "--key", "portal.port", "--value", "9014", "--at", new Date().toISOString()], fixture.deviceEnv);
  const portal = await startPortal(fixture);
  const browser = await launchBrowser(t, chromium, { headless: true });
  const page = await browser.newPage({ locale: "en" });
  page.setDefaultTimeout(12000);
  await page.goto(portal.url + "#/projects");
  await page.locator(".atelier-project-layout").waitFor();
  assert.equal(new URL(page.url()).hash, "#/projects");
  await page.reload();
  await page.locator(".atelier-project-layout").waitFor();
  await page.evaluate(() => { location.hash = "#/settings"; });
  await page.getByRole("tab", { name: "Atelier", exact: true }).click();
  const setting = page.locator('[data-setting="portal.port"]');
  await setting.waitFor();
  const writes = [];
  page.on("request", request => { if (request.method() === "POST") writes.push(request.url()); });
  const dialog = page.waitForEvent("dialog");
  const click = setting.getByRole("button", { name: "Reset", exact: true }).click();
  const prompt = await dialog;
  assert.match(prompt.message(), /portal[.]port/u);
  await prompt.dismiss();
  await click;
  await page.reload();
  await page.getByRole("tab", { name: "Atelier", exact: true }).click();
  assert.equal(await setting.locator("input").inputValue(), "9014");
  assert.deepEqual(writes, []);
  const other = await browser.newPage();
  await other.goto(new URL(portal.url).origin);
  await other.getByText(/Open the private link/u).waitFor();
});

test("918: launch refuses direct regular-file stdout before creating a listener", async t => {
  const fixture = await scratch("atelier-redirect-", "REDIRECT");
  t.after(() => rm(fixture.base, { recursive: true, force: true }));
  const log = await open(join(fixture.base, "redirect.log"), "wx+");
  try {
    const child = spawnSync(process.execPath, [join(portalRoot, "portal.mjs"), "--port", "0", "--library", fixture.workspace], {
      env: { ...process.env, ...fixture.deviceEnv, TCRN_WORKFLOW_CLI: CLI, TCRN_PORTAL_ACTOR: TEST_ACTOR },
      stdio: ["ignore", log.fd, "pipe"], encoding: "utf8", timeout: 15000,
    });
    assert.equal(child.status, 2);
    assert.equal(JSON.parse(child.stderr).reasonCode, "PORTAL_PRIVATE_OUTPUT_REQUIRED");
    assert.ok(!child.stderr.includes("#launch="));
    assert.equal((await log.stat()).size, 0);
  } finally {
    await log.close();
  }
});
