// SPDX-License-Identifier: Apache-2.0
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { canonicalDocumentBytes } from "../../scripts/lib/canonical-json.mjs";
// Tests in this file run sequentially; Node isolates each file in a process.
import { LARGE_STORIES, TEST_ACTOR, appendHistoricalAttestationEnable, asDevice, assert, cli, join, largeLibrary, mkdir, pageOf, pagedWork, portalRoot, readBoot, readFile, readOptions, request, rm, scratch, startPortal, test, unordered, workPagesHarness, writeFile, writeOptions } from "./portal-support.mjs";



// TCRN-CROSS-SUB-310 R17 (MIN-238 D1, D5): no budget bounds the sum of a crest's card bodies, and
// knowledge.aggregateBytes, the setting that set one, is retired. Its label, its description and its
// concept explanation -- the copy TCRN-CROSS-SUB-412 wrote for the live-body count -- leave all five
// languages, and no text there still names the key.
test("SUB-310 R17 (MIN-238 D1): the retired knowledge total setting has no copy left, in any language", async () => {
  const { messages } = await import("../atelier/copy.mjs");
  assert.doesNotMatch(JSON.stringify(messages), /knowledge\.aggregateBytes/u);
});



// R46 I04 (U20 D5): a new library's knowledge view is an empty inventory that says so; once a store
// exists the view says present.
test("INIT-053 R46 I04: /api/knowledge answers a library without a knowledge store as an empty inventory", async t => {
  const fixture = await scratch("portal-r46-knowledge-", "R46-KNOWLEDGE");
  const { child, url } = await startPortal(fixture);
  t.after(async () => { if (child.exitCode === null) { const exited = new Promise(resolve => child.once("exit", resolve)); child.kill(); await exited; } await rm(fixture.base, { recursive: true, force: true }); });
  const { boot } = await readBoot(url);
  const empty = await request(url, "/api/knowledge", readOptions(boot.token));
  assert.equal(empty.response.status, 200);
  assert.deepEqual([empty.body.ok, empty.body.reasonCode, empty.body.knowledgeStore, empty.body.records, empty.body.total], [true, "PORTAL_KNOWLEDGE_READY", "absent", [], 0]);
  await cli(["knowledge-init", "--workspace", fixture.workspace, "--acknowledge-disposable", "true"], fixture.deviceEnv);
  const present = await request(url, "/api/knowledge", readOptions(boot.token));
  assert.deepEqual([present.body.reasonCode, present.body.knowledgeStore, present.body.total], ["PORTAL_KNOWLEDGE_READY", "present", 0]);
});



test("SUB-403 (STORY-482 R3): /api/work reads a library larger than one work-list page whole, and never mixes two versions of it", async (t) => {
  const fixture = await scratch("tcrn-portal-large-", "TCRN-PORTAL-LARGE");
  await largeLibrary(fixture);
  const completeLargePage = await cli(["work-list", "--workspace", fixture.workspace, "--limit", "100"], fixture.deviceEnv);
  assert.equal(completeLargePage.records.length, 100, "the new source preserves a complete page past the former byte ceiling");
  const expected = await pagedWork(fixture, 30);
  assert.equal(expected.total, LARGE_STORIES + 2);
  assert.equal(expected.ids.length, expected.total);

  const harness = await workPagesHarness(fixture);
  const { mode, calls } = harness;
  await mode({ mode: "pass", cap: 50 });
  const { child, url } = await startPortal({ ...fixture, env: harness.env });
  t.after(async () => { child.kill(); await rm(fixture.base, { recursive: true, force: true }); });
  const { boot } = await readBoot(url);
  const readWork = async () => (await request(url, "/api/work", readOptions(boot.token))).body;
  const idsOf = (body) => body.records.map((record) => record.id);
  await calls();

  // Read whole: every record, once, in pages of at most 100; the page of 100 the budget refused
  // was asked for again at 50, and the two pages after it were read at once (TCRN-CROSS-SUB-416).
  const whole = await readWork();
  assert.equal(whole.ok, true);
  assert.equal(whole.reasonCode, "PORTAL_WORK_READY");
  assert.deepEqual([whole.workspaceId, whole.version, whole.headEventHash, whole.total], [expected.workspaceId, expected.version, expected.headEventHash, expected.total]);
  assert.equal(new Set(idsOf(whole)).size, whole.records.length, "no record twice");
  assert.deepEqual([...idsOf(whole)].sort(), [...expected.ids].sort());
  const wholeCalls = (await calls()).map(pageOf);
  assert.deepEqual(wholeCalls.slice(0, 2), [["100", "0"], ["50", "0"]]);
  assert.deepEqual(unordered(wholeCalls.slice(2)), [["50", "50"], ["50", "100"]]);

  // The library moves between two pages: the read starts over and answers for the new version.
  await mode({ mode: "move-once", cap: 50 });
  const moved = await readWork();
  const after = await cli(["status", "--workspace", fixture.workspace], fixture.deviceEnv);
  assert.equal(moved.ok, true);
  assert.notEqual(after.version, whole.version, "the wrapper wrote to the library between two pages");
  assert.deepEqual([moved.version, moved.headEventHash, moved.total], [after.version, after.headEventHash, expected.total]);
  assert.deepEqual([...idsOf(moved)].sort(), [...expected.ids].sort());
  // Each read begins with the page of 100 at offset 0; the pages of one read all end before the next read begins.
  const reads = (await calls()).map(pageOf).reduce((runs, page) => {
    if (page[0] === "100" && page[1] === "0") runs.push([]);
    runs.at(-1).push(page);
    return runs;
  }, []);
  assert.deepEqual(reads.map((pages) => [...pages.slice(0, 2), ...unordered(pages.slice(2))]), [
    [["100", "0"], ["50", "0"], ["50", "50"], ["50", "100"]],
    [["100", "0"], ["50", "0"], ["50", "50"], ["50", "100"]],
  ], "the moved read was abandoned and read again from the start");

  // It moves on every read: nothing mixed, a refusal.
  await mode({ mode: "move-always", cap: 50 });
  const unstable = await readWork();
  assert.deepEqual([unstable.ok, unstable.reasonCode, unstable.total, unstable.records], [false, "PORTAL_WORK_READ_FAILED", 0, []]);
  assert.deepEqual([unstable.source.reasonCode, unstable.source.attempts, unstable.source.cause], ["PORTAL_WORK_READ_UNSTABLE", 3, "moved"]);
  await calls();

  // Every page is over the budget: the page shrinks to one record, and then the read is refused.
  await mode("oversized");
  const oversized = await readWork();
  assert.deepEqual([oversized.ok, oversized.reasonCode, oversized.total, oversized.records], [false, "PORTAL_WORK_READ_FAILED", 0, []]);
  assert.equal(oversized.source.reasonCode, "CLI_WORK_LIST_OVERSIZED");
  assert.deepEqual((await calls()).map(({ limit, offset }) => [limit, offset]), [["100", "0"], ["50", "0"], ["25", "0"], ["12", "0"], ["6", "0"], ["3", "0"], ["1", "0"]]);

  // The token gate is unchanged.
  const untokened = await request(url, "/api/work");
  assert.equal(untokened.response.status, 403);
  assert.equal(untokened.body.reasonCode, "PORTAL_TOKEN_REQUIRED");
});



// TCRN-CROSS-SUB-416 (TCRN-CROSS-STORY-510): the pages past the first are read a few at a time,
// and the wrapper holds each for a delay of its own, so they end out of offset order. /api/work
// still answers what the library read page by page answers: the same records in the same order,
// the same total, nothing twice. A page past the first that the budget refuses is halved within
// its own stretch, and one the budget still refuses at one record is the refusal.
test("SUB-416 (STORY-510): /api/work reads the pages past the first a few at a time and answers exactly the serial page-by-page read", async (t) => {
  const bound = Number((await readFile(join(portalRoot, "portal.mjs"), "utf8")).match(/const WORK_PAGE_CONCURRENCY = workReadBudget\("TCRN_PORTAL_WORK_PAGE_CONCURRENCY", (\d+)\);/u)?.[1]);
  assert.ok(bound > 1, "the portal names a concurrency bound above one");
  const fixture = await scratch("tcrn-portal-concurrent-", "TCRN-PORTAL-CONCURRENT");
  await largeLibrary(fixture);
  const serial = await pagedWork(fixture, 30);
  assert.equal(serial.total, LARGE_STORIES + 2);
  const harness = await workPagesHarness(fixture);
  const { mode, calls } = harness;
  const { child, url } = await startPortal({ ...fixture, env: harness.env });
  t.after(async () => { child.kill(); await rm(fixture.base, { recursive: true, force: true }); });
  const { boot } = await readBoot(url);
  const readWork = async () => (await request(url, "/api/work", readOptions(boot.token))).body;
  const assertSerial = (body) => {
    assert.deepEqual([body.ok, body.reasonCode, body.workspaceId, body.version, body.headEventHash, body.total], [true, "PORTAL_WORK_READY", serial.workspaceId, serial.version, serial.headEventHash, serial.total]);
    assert.deepEqual(body.records, serial.records, "the serial read's records, in its order");
    assert.equal(new Set(body.records.map((record) => record.id)).size, body.total, "no record twice");
  };
  await calls();

  // Pages of 12, since the cap refuses 100, 50 and 25: ten stretches past the first page, each held
  // so that the last of every four the portal sends out ends first.
  const delays = {};
  for (let offset = 12; offset < serial.total; offset += 12) delays[offset] = [900, 600, 300, 0][(offset / 12 - 1) % 4];
  await mode({ mode: "delay", cap: 12, delays });
  assertSerial(await readWork());
  const log = await calls();
  assert.deepEqual(log.slice(0, 4).map(pageOf), [["100", "0"], ["50", "0"], ["25", "0"], ["12", "0"]], "the first page is read alone, halved as before");
  const stretches = log.slice(4);
  assert.deepEqual(unordered(stretches.map(pageOf)), Object.keys(delays).map((offset) => ["12", offset]), "each page past the first once, at the size the first page was read at");
  const ended = stretches.map(({ offset }) => Number(offset));
  assert.notDeepEqual(ended, [...ended].sort((left, right) => left - right), "the pages ended out of offset order");
  const outAtOnce = Math.max(...stretches.map((call) => stretches.filter((other) => other.began <= call.began && call.began < other.ended).length));
  assert.ok(outAtOnce > 1 && outAtOnce <= bound, `more than one page and at most ${bound} out at once, not ${outAtOnce}`);

  // Pages of 25, and the page at offset 50 is over the budget until it is 12: its stretch [50, 75)
  // is read as 12, 12 and 1 records, and never reaches into the stretch after it.
  await mode({ mode: "delay", cap: 25, caps: { 50: 12 }, delays: { 25: 300, 75: 150 } });
  assertSerial(await readWork());
  const halved = (await calls()).map(pageOf);
  assert.deepEqual(halved.slice(0, 3), [["100", "0"], ["50", "0"], ["25", "0"]]);
  assert.deepEqual(unordered(halved.slice(3)), [["25", "25"], ["25", "50"], ["12", "50"], ["12", "62"], ["1", "74"], ["25", "75"], ["25", "100"]]);

  // The page at offset 50 is over the budget even at one record: that is the refusal, and nothing
  // mixed is shown.
  await mode({ mode: "delay", cap: 25, caps: { 50: 0 } });
  const refused = await readWork();
  assert.deepEqual([refused.ok, refused.reasonCode, refused.total, refused.records], [false, "PORTAL_WORK_READ_FAILED", 0, []]);
  assert.equal(refused.source.reasonCode, "CLI_WORK_LIST_OVERSIZED");
  const refusedCalls = (await calls()).map(pageOf);
  assert.deepEqual(refusedCalls.filter(([, offset]) => offset === "50"), [["25", "50"], ["12", "50"], ["6", "50"], ["3", "50"], ["1", "50"]], "the page is halved down to one record before it is the refusal");
  assert.deepEqual(refusedCalls.filter(([, offset]) => offset !== "50" && offset !== "0").filter(([limit, offset]) => limit !== "25" || !["25", "75", "100"].includes(offset)), [], "every other page is a whole page at a stretch's start");
});



// STORY-403 replaces the old STORY-366 manual-writing interaction while retaining
// the native CLI/data contract tested by this same integration case.
test("STORY-366: the article endpoint is refused while the native article stays readable through the knowledge index", async (t) => {
  const fixture = await scratch("tcrn-portal-article-", "TCRN-PORTAL-ARTICLE");
  await cli(["project-create", "--workspace", fixture.workspace, "--at", "2026-08-11T15:00:01Z", "--external-key", "PORTAL-ARTICLE-PROJECT", "--name", "Articles"], fixture.deviceEnv);
  await cli(["knowledge-init", "--workspace", fixture.workspace, "--acknowledge-disposable", "true"], fixture.deviceEnv);
  const native = await cli(["knowledge-article-create", "--workspace", fixture.workspace, "--at", "2026-08-11T15:00:01Z", "--path", "portal-article.md", "--category", "architecture", "--title", "Agent article", "--summary", "Agent article summary", "--content", "Agent article body", "--accountable-owner-id", "owner:portal", "--evidence-ids", "evidence:portal-article"], fixture.deviceEnv);
  assert.equal(native.reasonCode, "KNOWLEDGE_ARTICLE_CREATED");
  assert.equal(await readFile(native.path, "utf8").then((text) => text.includes("Agent article body")), true);
  const { child, url } = await startPortal(fixture);
  t.after(async () => { child.kill(); await rm(fixture.base, { recursive: true, force: true }); });
  const { page, boot } = await readBoot(url);
  assert.doesNotMatch(page, /data-page="articles"/u);
  assert.doesNotMatch(page, /article-form|knowledge-article-create/iu);
  const knowledge = await request(url, "/api/knowledge", readOptions(boot.token));
  const article = knowledge.body.records.find((record) => record.subject === "Agent article");
  assert.ok(article, "the native article must remain in the knowledge index");
  assert.deepEqual(article.sourceReferences, ["portal-article.md"]);
  const body = await request(url, `/api/knowledge/body?id=${encodeURIComponent(article.id)}`, readOptions(boot.token));
  assert.equal(body.response.status, 200);
  assert.match(body.body.body, /Source: portal-article\.md/u);
  const refused = await request(url, "/api/knowledge/articles", writeOptions(boot.token, "POST", { title: "Manual article", category: "architecture", content: "must not write" }));
  assert.equal(refused.response.status, 404);
  assert.equal(refused.body.reasonCode, "PORTAL_ROUTE_UNKNOWN");
  // TCRN-CROSS-SUB-425 (MIN-239 D6): the knowledge list answers valid cards by default; a removed card
  // is listed only when a status asks for it, as it is kept, and its body is refused.
  const removed = await cli(["knowledge-remove", "--workspace", fixture.workspace, "--at", "2026-08-11T15:00:02Z", "--id", article.id, "--reason", "invalid",
    "--basis", "the article moved to the design notes", "--actor", "agent:portal-test"], fixture.deviceEnv);
  assert.equal(removed.reasonCode, "KNOWLEDGE_UNIT_REMOVED");
  const valid = await request(url, "/api/knowledge", readOptions(boot.token));
  assert.deepEqual([valid.body.status, valid.body.records.some((record) => record.id === article.id)], ["valid", false]);
  const listedRemoved = await request(url, "/api/knowledge?status=removed", readOptions(boot.token));
  const kept = listedRemoved.body.records.find((record) => record.id === article.id);
  assert.deepEqual([listedRemoved.body.status, kept?.status, kept?.removal.reason, Object.hasOwn(kept ?? {}, "summary")], ["removed", "removed", "invalid", false]);
  assert.equal((await request(url, "/api/knowledge?status=all", readOptions(boot.token))).body.records.some((record) => record.id === article.id), true);
  const removedBody = await request(url, `/api/knowledge/body?id=${encodeURIComponent(article.id)}`, readOptions(boot.token));
  assert.deepEqual([removedBody.response.status, removedBody.body.reasonCode], [409, "KNOWLEDGE_CARD_REMOVED"]);
  const badStatus = await request(url, "/api/knowledge?status=obsolete", readOptions(boot.token));
  assert.deepEqual([badStatus.response.status, badStatus.body.reasonCode], [400, "PORTAL_KNOWLEDGE_STATUS_INVALID"]);
});



test("the new gate cover label describes paths and work IDs in all supported languages", async () => {
  const { languages, translator } = await import("../atelier/copy.mjs");
  const copy = languages.map(({ id }) => translator(id)("gateCoverage"));
  assert.match(copy[0], /Path glob or work ID/u);
  assert.match(copy[1], /路径 glob 或工单编号/u);
  for (const text of copy) assert.match(text, /glob/iu);
  assert.equal(new Set(copy).size, languages.length);
});



// TCRN-CROSS-STORY-528 (MIN-256; TCRN-CROSS-SUB-459), GWT5's Atelier part: the work read carries each
// item's lease, and Atelier's forced release frees another actor's running lease, written as
// TCRN_PORTAL_ACTOR; afterwards work-show shows no lease. The library signs its events, so the
// release's actor can be read off its event.
test("528 SUB-459: the work read carries each item's lease, and Atelier releases one by force as TCRN_PORTAL_ACTOR", async t => {
  const { appendHistoricalAttestationEnable } = await import("../../tests/helpers/workspace-fixture.mjs");
  const { readOwnStream } = await import("../../tests/helpers/library-forge.mjs");
  const fixture = await scratch("portal-work-lease-", "WORK-LEASE");
  const portalActor = "agent:test-portal";
  const holder = "agent:alpha";
  const previousHome = process.env.EINZBERN_HOME;
  process.env.EINZBERN_HOME = fixture.deviceEnv.EINZBERN_HOME;
  try {
    await appendHistoricalAttestationEnable(fixture.workspace, { occurredAt: "2026-08-11T15:00:02Z", actorId: holder });
  } finally {
    process.env.EINZBERN_HOME = previousHome;
  }
  let second = 2;
  const at = () => `2026-08-11T15:00:${String(second += 1).padStart(2, "0")}Z`;
  const create = async (externalKey, kind, extra) => (await cli(["work-create", "--workspace", fixture.workspace, "--project-id", fixture.projectId, "--at", at(), "--actor", holder, "--external-key", externalKey, "--kind", kind, ...extra], fixture.deviceEnv)).record;
  const initiative = await create("WORK-LEASE-INIT", "Initiative", ["--title", "Leased initiative"]);
  const epic = await create("WORK-LEASE-EPIC", "Epic", ["--parent-id", initiative.id, "--title", "Leased epic"]);
  const story = await create("WORK-LEASE-STORY", "Story", ["--parent-id", epic.id, "--title", "Leased story", "--goal", "One writer at a time.", "--acceptance", "Given a lease When another actor writes Then it is refused."]);
  // The read judges whether a lease runs by the clock, so the claim is taken at this moment.
  const claimedAt = new Date(Math.floor(Date.now() / 1000) * 1000).toISOString().replace(".000Z", "Z");
  const expiresAt = new Date(Date.parse(claimedAt) + 2 * 3_600_000).toISOString().replace(".000Z", "Z");
  await cli(["work-claim", "--workspace", fixture.workspace, "--at", claimedAt, "--id", story.id, "--actor", holder], fixture.deviceEnv);

  const { child, url } = await startPortal({ ...fixture, env: { TCRN_PORTAL_ACTOR: portalActor } });
  t.after(async () => { if (child.exitCode === null) { const exited = new Promise(resolve => child.once("exit", resolve)); child.kill(); await exited; } await rm(fixture.base, { recursive: true, force: true }); });
  const { boot } = await readBoot(url);
  const work = await request(url, "/api/work", readOptions(boot.token));
  assert.equal(work.body.ok, true);
  const leases = Object.fromEntries(work.body.records.map((record) => [record.id, record.lease]));
  assert.deepEqual(leases, { [initiative.id]: null, [epic.id]: null, [story.id]: { holder, claimedAt, expiresAt, active: true } });

  const released = await request(url, "/api/work/lease-release", writeOptions(boot.token, "POST", { id: story.id }));
  assert.equal(released.body.ok, true, JSON.stringify(released.body));
  assert.equal(released.body.lease, null);
  assert.equal((await cli(["work-show", "--workspace", fixture.workspace, "--id", story.id], fixture.deviceEnv)).lease, null, "after the forced release work-show shows no lease");
  const last = (await readOwnStream(fixture.workspace)).events.at(-1);
  assert.deepEqual([last.payload.operation, last.payload.record.collection, last.payload.record.key, last.payload.actor], ["config.record.removed", "lease", story.id, portalActor], "the release's event names TCRN_PORTAL_ACTOR");
  const reread = await request(url, "/api/work", readOptions(boot.token));
  assert.equal(reread.body.records.find((record) => record.id === story.id).lease, null);

  const nothing = await request(url, "/api/work/lease-release", writeOptions(boot.token, "POST", { id: story.id }));
  assert.equal(nothing.body.ok, false);
  assert.equal(nothing.body.reasonCode, "WORK_LEASE_NOT_FOUND", "an item without a lease has nothing to release");
});

// INIT068 SUB636: adapters return the engine's canonical draft/context, not UI-owned acceptance.
test("INIT068: typed drafts share CLI data, preserve empty completion, and reject a non-Story defect", async t => {
  const fixture = await scratch("portal-init068-draft-", "INIT068-DRAFT");
  const { child, url } = await startPortal(fixture);
  t.after(async () => { if (child.exitCode === null) { const exited = new Promise(resolve => child.once("exit", resolve)); child.kill(); await exited; } await rm(fixture.base, { recursive: true, force: true }); });
  const { boot } = await readBoot(url);
  for (const [kind, variant] of [["Initiative", "standard"], ["Epic", "standard"], ["Story", "standard"], ["Subtask", "standard"], ["Story", "defect"]]) {
    const expected = await cli(["work-draft", "--workspace", fixture.workspace, "--project-id", fixture.projectId, "--kind", kind, "--variant", variant], fixture.deviceEnv);
    const result = await request(url, `/api/work/draft?projectId=${fixture.projectId}&kind=${kind}&variant=${variant}`, readOptions(boot.token));
    assert.equal(result.body.ok, true);
    for (const field of ["content", "missing", "contentTemplate", "contentPolicy", "contentRolloutReadiness", "inheritedContext", "openingGuidance"]) assert.deepEqual(result.body[field], expected[field]);
    assert.equal(Object.hasOwn(result.body.content, "completion"), false);
    assert.ok(result.body.missing.includes("sources"));
    assert.ok(result.body.missing.includes("acceptance"));
  }
  const invalid = await request(url, `/api/work/draft?projectId=${fixture.projectId}&kind=Epic&variant=defect`, readOptions(boot.token));
  assert.equal(invalid.body.ok, false);
});

test("INIT068: long legacy context is segmented without loss; ancestry changes invalidate continuation", async t => {
  const fixture = await scratch("portal-init068-segment-", "INIT068-SEGMENT");
  const parent = (await cli(["work-create", "--workspace", fixture.workspace, "--project-id", fixture.projectId, "--at", "2026-08-11T15:01:00Z", "--external-key", "INIT068-SEGMENT-INIT", "--kind", "Initiative", "--title", "Legacy source", "--body", "Critical constraint 🧭\n".repeat(600)], fixture.deviceEnv)).record;
  const { child, url } = await startPortal(fixture);
  t.after(async () => { if (child.exitCode === null) { const exited = new Promise(resolve => child.once("exit", resolve)); child.kill(); await exited; } await rm(fixture.base, { recursive: true, force: true }); });
  const { boot } = await readBoot(url);
  const expected = await cli(["work-show", "--workspace", fixture.workspace, "--id", parent.id], fixture.deviceEnv);
  const childDraft = (await request(url, `/api/work/draft?projectId=${fixture.projectId}&kind=Epic&parentId=${parent.id}`, readOptions(boot.token))).body;
  assert.deepEqual(childDraft.inheritedContext, expected.workContent, "parent sources and constraints are read from the same context");
  let offset = 0, digest, text = "";
  do {
    const segment = (await request(url, `/api/work/content-context?id=${parent.id}&offset=${offset}&limit=1024${digest ? "&digest=" + digest : ""}`, readOptions(boot.token))).body;
    assert.equal(segment.ok, true);
    assert.equal(segment.offset, offset);
    assert.equal(segment.offsetUnit, "unicode-code-point");
    if (digest) assert.equal(segment.digest, digest);
    digest = segment.digest; text += segment.text; offset = segment.nextOffset;
  } while (offset !== null);
  assert.deepEqual(JSON.parse(text), expected.workContent);
  const shown = (await request(url, `/api/work/content?id=${parent.id}`, readOptions(boot.token))).body;
  assert.deepEqual(shown.content, expected.content);
  assert.deepEqual(shown.fields, expected.fields);
  await cli(["work-annotate", "--workspace", fixture.workspace, "--at", "2026-08-11T15:02:00Z", "--id", parent.id, "--expected-revision", String(parent.revision), "--body", "Changed source"], fixture.deviceEnv);
  const changed = (await request(url, `/api/work/content-context?id=${parent.id}&offset=1024&limit=1024&digest=${digest}`, readOptions(boot.token))).body;
  assert.equal(changed.ok, false);
  assert.equal(changed.reasonCode, "WORK_CONTENT_CONTEXT_CHANGED");
});

test("INIT068: native content saves with admitted binding, reads back canonically, and rejects stale revision without changing content", async t => {
  const fixture = await scratch("portal-init068-write-", "INIT068-WRITE");
  const draft = await cli(["work-draft", "--workspace", fixture.workspace, "--project-id", fixture.projectId, "--kind", "Initiative"], fixture.deviceEnv);
  const templatePath = join(fixture.base, "minimum-initiative.json");
  await writeFile(templatePath, canonicalDocumentBytes(draft.contentTemplate));
  const admitted = await cli(["template-admit", "--workspace", fixture.workspace, "--at", "2026-08-11T15:01:00Z", "--template", templatePath, "--owner", "owner:fixture"], fixture.deviceEnv);
  const { child, url } = await startPortal(fixture);
  t.after(async () => { if (child.exitCode === null) { const exited = new Promise(resolve => child.once("exit", resolve)); child.kill(); await exited; } await rm(fixture.base, { recursive: true, force: true }); });
  const { boot } = await readBoot(url);
  const involvedProjects = { state: "coordination-only", targets: [] };
  const create = { projectId: fixture.projectId, kind: "Initiative", externalKey: "INIT068-WRITE-INIT", title: "Canonical content", content: draft.content, involvedProjects };
  const refused = (await request(url, "/api/work/content", writeOptions(boot.token, "POST", create))).body;
  assert.equal(refused.ok, false);
  assert.equal(refused.reasonCode, "WORK_CONTENT_TEMPLATE_REQUIRED", "a suggested template is not admission or opt-in");
  const saved = (await request(url, "/api/work/content", writeOptions(boot.token, "POST", { ...create, templateReceipt: admitted.receipt }))).body;
  assert.equal(saved.ok, true);
  const shown = (await request(url, `/api/work/content?id=${saved.record.id}`, readOptions(boot.token))).body;
  assert.deepEqual(shown.content, draft.content);
  assert.deepEqual(shown.record.involvedProjects, involvedProjects);
  assert.equal(shown.content.completion, undefined);
  assert.ok(shown.workContent.records[0].missing.includes("goal"), "planned drafts keep visible missing content");
  const content = { ...draft.content, body: "自由正文 — no imposed headings" };
  const updated = (await request(url, "/api/work/content", writeOptions(boot.token, "POST", { id: saved.record.id, revision: saved.record.revision, content }))).body;
  assert.equal(updated.ok, true);
  const stale = (await request(url, "/api/work/content", writeOptions(boot.token, "POST", { id: saved.record.id, revision: saved.record.revision, content: { ...content, body: "stale replacement" } }))).body;
  assert.equal(stale.ok, false);
  assert.deepEqual((await cli(["work-show", "--workspace", fixture.workspace, "--id", saved.record.id], fixture.deviceEnv)).content, content);
});

test("INIT-004: validation requires candidate-bound typed Owner visual evidence and reads it back", async t => {
  const fixture = await scratch("init004-portal-validation-evidence-", "INIT004-VALIDATION-EVIDENCE");
  const actor = "owner:portal-fixture";
  const at = (second) => `2026-08-11T15:02:${String(second).padStart(2, "0")}Z`;
  const initiative = await cli(["work-create", "--workspace", fixture.workspace, "--at", at(1), "--project-id", fixture.projectId, "--external-key", "INIT004-EVIDENCE-INIT", "--kind", "Initiative", "--status", "active", "--title", "Evidence initiative", "--actor", actor], fixture.deviceEnv);
  const epic = await cli(["work-create", "--workspace", fixture.workspace, "--at", at(2), "--project-id", fixture.projectId, "--external-key", "INIT004-EVIDENCE-EPIC", "--kind", "Epic", "--parent-id", initiative.record.id, "--status", "active", "--title", "Evidence epic", "--actor", actor], fixture.deviceEnv);
  const draft = await cli(["work-draft", "--workspace", fixture.workspace, "--project-id", fixture.projectId, "--kind", "Story", "--parent-id", epic.record.id], fixture.deviceEnv);
  const templatePath = join(fixture.base, "minimum-story.json");
  await writeFile(templatePath, canonicalDocumentBytes(draft.contentTemplate));
  const admitted = await cli(["template-admit", "--workspace", fixture.workspace, "--at", at(3), "--template", templatePath, "--owner", actor], fixture.deviceEnv);
  const externalKey = "INIT004-EVIDENCE-STORY";
  const storyId = `work:${createHash("sha256").update(`work\0${externalKey}`, "utf8").digest("hex").slice(0, 24)}`;
  const machineRef = { workId: storyId, requirementId: "MACHINE", version: 1 };
  const visualRef = { workId: storyId, requirementId: "VISUAL", version: 1 };
  const candidate = "fixture-candidate-004";
  const content = {
    ...draft.content,
    goal: "Verify actual evidence.", scope: "An isolated API fixture.", body: "Evidence fixture.",
    sources: [{ id: "SOURCE", kind: "user-request", locator: "fixture:request", version: "1", extraction: "complete", text: "Bind all evidence to this work item's acceptance." }],
    requirements: [
      { id: "MACHINE", version: 1, text: "The current candidate is identified.", sourceIds: ["SOURCE"], shared: false, disposition: "required" },
      { id: "VISUAL", version: 1, text: "The Owner visually inspects the dialog.", sourceIds: ["SOURCE"], shared: false, disposition: "required" },
    ],
    acceptance: [
      { id: "A-MACHINE", version: 1, requirement: machineRef, scenario: "candidate identity", expected: "current candidate is explicit", method: "machine readback" },
      { id: "A-VISUAL", version: 1, requirement: visualRef, scenario: "Owner visual review", expected: "Owner confirms the actual dialog", method: "Owner visual review" },
    ],
    evidence: [
      { acceptanceId: "A-MACHINE", acceptanceVersion: 1, requirement: machineRef, codeVersion: candidate, locator: "artifact://fixture/candidate", actual: "Candidate fixture-candidate-004 was read from the work record.", outcome: "satisfied", kind: "machine" },
      { acceptanceId: "A-VISUAL", acceptanceVersion: 1, requirement: visualRef, codeVersion: candidate, locator: "fixture:owner-review-pending", actual: "Owner review is pending.", outcome: "unverified", kind: "owner-visual" },
    ],
    completion: { result: "Candidate-bound machine evidence is present; visual evidence is pending.", codeVersion: candidate },
    details: { ...draft.content.details, behavior: "Candidate-bound evidence is read back.", discretion: "The fixture chooses its own verification text.", evidenceStage: "development", decisionStage: "development" },
  };
  const created = await cli(["work-create", "--workspace", fixture.workspace, "--at", at(4), "--project-id", fixture.projectId, "--external-key", externalKey, "--kind", "Story", "--parent-id", epic.record.id, "--status", "active", "--title", "Evidence story", "--template-receipt", JSON.stringify(admitted.receipt), "--content", JSON.stringify(content), "--actor", actor], fixture.deviceEnv);
  assert.equal(created.record.id, storyId, "the evidence references the engine's deterministic work id");
  const story = created.record;
  const { child, url } = await startPortal({ ...fixture, env: { TCRN_PORTAL_ACTOR: actor } });
  t.after(async () => { if (child.exitCode === null) { const exited = new Promise(resolve => child.once("exit", resolve)); child.kill(); await exited; } await rm(fixture.base, { recursive: true, force: true }); });
  const { boot } = await readBoot(url);
  const pending = await cli(["work-transition", "--workspace", fixture.workspace, "--at", at(5), "--id", story.id, "--status", "pending-validate", "--expected-revision", String(story.revision), "--actor", actor], fixture.deviceEnv);
  await cli(["work-transition", "--workspace", fixture.workspace, "--at", at(6), "--id", epic.record.id, "--status", "pending-validate", "--expected-revision", String(epic.record.revision), "--actor", actor], fixture.deviceEnv);
  const missing = await request(url, "/api/work/validation", writeOptions(boot.token, "POST", { id: story.id, revision: pending.record.revision, status: "validated", summary: "Summary cannot stand in for Owner visual evidence." }));
  assert.deepEqual([missing.response.status, missing.body.reasonCode], [409, "WORK_CONTENT_INCOMPLETE"]);
  const work = (await request(url, `/api/work/content?id=${encodeURIComponent(story.id)}`, readOptions(boot.token))).body;
  const invalidCandidate = await request(url, "/api/work/validation", writeOptions(boot.token, "POST", { id: story.id, revision: work.record.revision, status: "validated", summary: "Explicit but wrong candidate.", evidence: [{ acceptanceId: "A-VISUAL", acceptanceVersion: 1, requirement: visualRef, codeVersion: "wrong-candidate", locator: "artifact://fixture/owner-review.png", actual: "Owner saw the expected dialog.", outcome: "satisfied", kind: "owner-visual" }] }));
  assert.deepEqual([invalidCandidate.response.status, invalidCandidate.body.reasonCode], [409, "WORK_CONTENT_INCOMPLETE"]);
  const explicitEvidence = { acceptanceId: "A-VISUAL", acceptanceVersion: 1, requirement: visualRef, codeVersion: candidate, locator: "artifact://fixture/owner-review.png", actual: "Owner visually inspected the dialog and confirmed the displayed acceptance text.", outcome: "satisfied", kind: "owner-visual" };
  const validated = await request(url, "/api/work/validation", writeOptions(boot.token, "POST", { id: story.id, revision: work.record.revision, status: "validated", summary: "Validation uses candidate-bound structured evidence.", evidence: [explicitEvidence] }));
  assert.equal(validated.response.status, 200, JSON.stringify(validated.body));
  assert.deepEqual([validated.body.evidence.persisted, validated.body.evidence.candidate, validated.body.evidence.acceptanceIds], [true, candidate, ["A-VISUAL"]]);
  assert.equal(validated.body.evidence.readback[0].meaningDigest?.length, 64, "the returned digest is the engine's readback binding");
  const receipt = validated.body.atelierReceipt;
  const latestEvents = receipt ? null : await cli(["event-list", "--workspace", fixture.workspace, "--limit", "12", "--newest-first", "true"], fixture.deviceEnv);
  assert.ok(receipt, JSON.stringify({ validation: validated.body, events: latestEvents?.records }));
  assert.deepEqual([receipt.schemaVersion, receipt.workspaceId, receipt.actorId, receipt.actorSource, receipt.surface, receipt.surfaceSource, receipt.operation], ["atelier.activity-receipt.v1", (await cli(["status", "--workspace", fixture.workspace], fixture.deviceEnv)).workspaceId, actor, "portal-invocation-context", "atelier", "portal-write-context", "work.updated"]);
  assert.equal(receipt.reasonCode, "WORKSPACE_COMMAND_COMPLETED");
  assert.match(receipt.receiptDigest, /^[a-f0-9]{64}$/u);
  assert.deepEqual([receipt.before.id, receipt.before.status, receipt.before.revision, receipt.after.id, receipt.after.status, receipt.after.revision], [story.id, work.record.status, validated.body.evidence.revision, story.id, "validated", validated.body.record.revision]);
  assert.ok(receipt.event.id && receipt.event.eventHash && receipt.event.payloadHash && receipt.event.streamId);
  const readback = await request(url, `/api/work/content?id=${encodeURIComponent(story.id)}`, readOptions(boot.token));
  const persisted = readback.body.content.evidence.find(entry => entry.acceptanceId === "A-VISUAL");
  assert.deepEqual([readback.body.record.status, persisted.codeVersion, persisted.acceptanceVersion, persisted.kind, persisted.outcome], ["validated", candidate, 1, "owner-visual", "satisfied"]);
  const activity = await request(url, `/api/activity?q=${encodeURIComponent(story.id)}`, readOptions(boot.token));
  const actual = activity.body.records.find((event) => event.id === receipt.event.id);
  assert.equal(actual?.payload.record.status, "done", "the original event retains its physical storage state");
  assert.deepEqual(actual?.atelierReceipt, receipt, "activity carries the same retained receipt for the exact event identity");
  const original = activity.body.records.find((event) => event.payload?.operation === "work.created" && event.payload?.record?.id === story.id);
  assert.ok(original && !Object.hasOwn(original, "atelierReceipt"), "older raw events remain separate when they have no retained write receipt");
});

test("INIT-004: recall preview reports hook usage from the same snapshot without exposing injected text", async t => {
  const fixture = await scratch("init004-portal-recall-preview-", "INIT004-RECALL-PREVIEW");
  await cli(["knowledge-init", "--workspace", fixture.workspace, "--acknowledge-disposable", "true"], fixture.deviceEnv);
  const oldMinute = await cli(["minutes-record", "--workspace", fixture.workspace, "--at", "2026-08-11T15:06:02Z", "--project-id", fixture.projectId,
    "--external-key", "INIT004-RECALL-OLD", "--title", "Manticore amber staging decision", "--summary", "Manticore staging stays amber in vault seven.",
    "--decisions", "Keep the manticore staging route amber in vault seven.", "--actor", "owner:recall-fixture"], fixture.deviceEnv);
  const successor = await cli(["minutes-record", "--workspace", fixture.workspace, "--at", "2026-08-11T15:06:03Z", "--project-id", fixture.projectId,
    "--external-key", "INIT004-RECALL-SUCCESSOR", "--title", "Manticore cobalt staging decision", "--summary", "Manticore staging moves to cobalt in vault nine.",
    "--decisions", "Move the manticore staging route to cobalt in vault nine.", "--supersedes", "INIT004-RECALL-OLD#D1=D1", "--actor", "owner:recall-fixture"], fixture.deviceEnv);
  await cli(["knowledge-capture", "--workspace", fixture.workspace, "--at", "2026-08-11T15:06:04Z", "--scope", "project", "--project-id", fixture.projectId,
    "--external-key", "INIT004-RECALL-CARD", "--subject", "Aurora message ledger", "--summary", "Recall budget evidence for the Atelier hook.",
    "--snippet", "A same-snapshot query should find this lesson.", "--tags", "recall,atelier", "--accountable-owner-id", "owner:recall-fixture",
    "--source-references", oldMinute.id,
    "--body", "PRIVATE_BODY_SENTINEL_004: detailed recall notes stay out of preview."], fixture.deviceEnv);
  const callsFile = join(fixture.base, "recall-calls.jsonl");
  const wrapper = join(fixture.base, "recall-wrapper.mjs");
  const wrapperText = [
    'import { appendFileSync } from "node:fs";',
    'import { spawnSync } from "node:child_process";',
    `const actual = ${JSON.stringify(join(portalRoot, "..", "scripts", "einzbern.mjs"))};`,
    'const args = process.argv.slice(2);',
    'if (args[0] === "recall") appendFileSync(process.env.TCRN_RECALL_CALLS, JSON.stringify({ at: args[args.indexOf("--at") + 1], view: args.includes("--view") ? args[args.indexOf("--view") + 1] : "full" }) + "\\n");',
    'const child = spawnSync(process.execPath, [actual, ...args], { encoding: "utf8" });',
    'if (child.stdout) process.stdout.write(child.stdout);',
    'if (child.stderr) process.stderr.write(child.stderr);',
    'process.exitCode = child.status ?? 1;',
  ].join("\n");
  await writeFile(wrapper, wrapperText, "utf8");
  const { child, url } = await startPortal({ ...fixture, env: { TCRN_WORKFLOW_CLI: wrapper, TCRN_RECALL_CALLS: callsFile } });
  t.after(async () => { if (child.exitCode === null) { const exited = new Promise(resolve => child.once("exit", resolve)); child.kill(); await exited; } await rm(fixture.base, { recursive: true, force: true }); });
  const { boot } = await readBoot(url);
  const metadataOnly = await request(url, "/api/settings", writeOptions(boot.token, "POST", {
    libraryId: boot.library.libraryId, libraryPath: fixture.workspace, key: "retrieval.metadataOnly", value: "true",
  }));
  assert.equal(metadataOnly.response.status, 200, JSON.stringify(metadataOnly.body));
  assert.ok(metadataOnly.body.atelierReceipt?.event?.eventHash, "metadata-only mode is written through the governed Atelier API");
  const query = "Aurora message ledger recall budget";
  const preview = await request(url, "/api/recall/preview", writeOptions(boot.token, "POST", { query }));
  assert.equal(preview.response.status, 200, JSON.stringify(preview.body));
  const calls = (await readFile(callsFile, "utf8")).trim().split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(calls.map((entry) => entry.view).sort(), ["full", "preview"]);
  assert.equal(calls[0].at, calls[1].at, "preview and hook rendering use one instant");
  const common = ["recall", "--workspace", fixture.workspace, "--at", calls[0].at, "--query", query, "--project-id", fixture.projectId];
  const [enginePreview, hook] = await Promise.all([
    cli([...common, "--view", "preview"], fixture.deviceEnv),
    cli(common, fixture.deviceEnv),
  ]);
  assert.deepEqual([preview.body.workspaceId, preview.body.version, preview.body.headEventHash], [hook.workspaceId, hook.version, hook.headEventHash]);
  assert.deepEqual([preview.body.workspaceId, preview.body.version, preview.body.headEventHash], [enginePreview.workspaceId, enginePreview.version, enginePreview.headEventHash]);
  assert.deepEqual([preview.body.candidates, preview.body.nearMisses, preview.body.threshold, preview.body.tau], [enginePreview.candidates, enginePreview.nearMisses, enginePreview.threshold, enginePreview.tau]);
  assert.equal(preview.body.perPromptBytes, hook.perPromptBytes);
  assert.ok(preview.body.candidates.some((candidate) => candidate.key === "INIT004-RECALL-SUCCESSOR"), "metadata preview includes the successor candidate");
  assert.ok(hook.context.some((line) => line.includes(successor.id)), "the actual hook receives that same successor candidate");
  assert.equal(preview.body.candidates.length, enginePreview.candidates.length);
  assert.equal(preview.body.injectedBytes, Buffer.byteLength(hook.context.join("\n"), "utf8"));
  assert.equal(preview.body.injectionNeeded, hook.context.length > 0);
  assert.equal(preview.body.injectionReasonCode, hook.reasonCode);
  // Match the host's process lifetime. SQLite handles must close before fixture cleanup on Windows.
  const invokePromptHook = () => JSON.parse(execFileSync(process.execPath, [
    "--input-type=module", "--eval",
    "const { runHookEvent } = await import(process.argv[1]); process.stdout.write(JSON.stringify(await runHookEvent(JSON.parse(process.argv[2]))));",
    new URL("../../scripts/einzbern-hook.mjs", import.meta.url).href,
    JSON.stringify({ event: "user-prompt-submit", libraryPath: fixture.workspace, cwd: fixture.proseRoot, payload: { prompt: query } }),
  ], { encoding: "utf8", env: { ...process.env, ...fixture.deviceEnv, EINZBERN_HOST: "codex" } }));
  const actual = JSON.parse(await invokePromptHook()).hookSpecificOutput;
  assert.equal(actual.hookEventName, "UserPromptSubmit");
  assert.equal(actual.additionalContext, hook.context.join("\n"));
  assert.equal(preview.body.injectedBytes, Buffer.byteLength(actual.additionalContext, "utf8"), "the Portal metric matches the actual prompt hook's formatted and truncated lines");
  assert.equal(Object.hasOwn(preview.body, "context"), false);
  assert.equal(JSON.stringify(preview.body).includes("PRIVATE_BODY_SENTINEL_004"), false);

  const budgetWrite = await request(url, "/api/settings", writeOptions(boot.token, "POST", {
    libraryId: boot.library.libraryId, libraryPath: fixture.workspace, key: "injection.perPromptBytes", value: "1",
  }));
  assert.equal(budgetWrite.response.status, 200, JSON.stringify(budgetWrite.body));
  await writeFile(callsFile, "", "utf8");
  const constrained = await request(url, "/api/recall/preview", writeOptions(boot.token, "POST", { query }));
  assert.equal(constrained.response.status, 200, JSON.stringify(constrained.body));
  const constrainedCalls = (await readFile(callsFile, "utf8")).trim().split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(constrainedCalls.map((entry) => entry.view).sort(), ["full", "preview"]);
  assert.equal(constrainedCalls[0].at, constrainedCalls[1].at);
  const constrainedHook = await cli(["recall", "--workspace", fixture.workspace, "--project-id", fixture.projectId, "--at", constrainedCalls[0].at, "--query", query], fixture.deviceEnv);
  assert.equal(constrained.body.perPromptBytes, 1);
  assert.equal(constrained.body.injectedBytes, Buffer.byteLength(constrainedHook.context.join("\n"), "utf8"));
  assert.equal(constrained.body.injectionNeeded, constrainedHook.context.length > 0);
  assert.deepEqual([constrained.body.workspaceId, constrained.body.version, constrained.body.headEventHash], [constrainedHook.workspaceId, constrainedHook.version, constrainedHook.headEventHash]);
  assert.equal(await invokePromptHook(), null);
  assert.equal(constrained.body.injectedBytes, 0, "the isolated one byte budget admits no hook line");
  assert.equal(Object.hasOwn(constrained.body, "context"), false);
});

test("INIT-004: work and minute APIs expose relation and title-search read models", async t => {
  const fixture = await scratch("init004-portal-relations-minutes-", "INIT004-RELATIONS-MINUTES");
  const parent = await cli(["work-create", "--workspace", fixture.workspace, "--at", "2026-08-11T15:03:00Z", "--project-id", fixture.projectId, "--external-key", "INIT004-REL-PARENT", "--kind", "Initiative", "--title", "Relations parent"], fixture.deviceEnv);
  const child = await cli(["work-create", "--workspace", fixture.workspace, "--at", "2026-08-11T15:03:01Z", "--project-id", fixture.projectId, "--external-key", "INIT004-REL-CHILD", "--kind", "Epic", "--parent-id", parent.record.id, "--title", "Relations child"], fixture.deviceEnv);
  const decisionsFile = join(fixture.base, "decision-metadata.json");
  await writeFile(decisionsFile, JSON.stringify([{ text: "Keep the underlying relation projection.", title: "Projection decision", tags: ["independentuniquetag"] }]), "utf8");
  const minute = await cli(["minutes-record", "--workspace", fixture.workspace, "--at", "2026-08-11T15:03:02Z", "--project-id", fixture.projectId, "--external-key", "INIT004-MINUTE-001", "--title", "Portal title search unique 004", "--summary", "A minutes title probe.", "--decisions-file", decisionsFile, "--actor", "owner:portal-fixture"], fixture.deviceEnv);
  const { child: portalChild, url } = await startPortal(fixture);
  t.after(async () => { if (portalChild.exitCode === null) { const exited = new Promise(resolve => portalChild.once("exit", resolve)); portalChild.kill(); await exited; } await rm(fixture.base, { recursive: true, force: true }); });
  const { boot } = await readBoot(url);
  const work = await request(url, "/api/work", readOptions(boot.token));
  const childRead = work.body.records.find(record => record.id === child.record.id);
  assert.deepEqual(childRead.relations.forward.parent, parent.record.id);
  const parentRead = work.body.records.find(record => record.id === parent.record.id);
  assert.deepEqual(parentRead.relations.reverse.blocks, []);
  const minutes = await request(url, "/api/minutes?q=Portal%20title%20search%20unique%20004", readOptions(boot.token));
  assert.equal(minutes.body.records.some(record => record.id === minute.id && record.title === "Portal title search unique 004"), true);
  const taggedMinutes = await request(url, "/api/minutes?q=independentuniquetag", readOptions(boot.token));
  assert.equal(taggedMinutes.response.status, 200, JSON.stringify(taggedMinutes.body));
  assert.deepEqual([taggedMinutes.body.total, taggedMinutes.body.records[0]?.id, taggedMinutes.body.records[0]?.decisions[0]?.tags],
    [1, minute.id, ["independentuniquetag"]], "decision tags are searchable and return the matching minute record");
  const evidenceDirectory = process.env.TCRN_MEMORY_INTEGRITY_EVIDENCE_DIR;
  if (evidenceDirectory) {
    await mkdir(evidenceDirectory, { recursive: true });
    await writeFile(`${evidenceDirectory}/minutes-search-api.json`, `${JSON.stringify({
      minute: { id: minute.id, storedDecision: minute.decisions?.[0] ?? null },
      requests: [
        { method: "GET", path: "/api/minutes?q=Portal%20title%20search%20unique%20004", status: minutes.response.status, body: minutes.body },
        { method: "GET", path: "/api/minutes?q=independentuniquetag", status: taggedMinutes.response.status, body: taggedMinutes.body },
      ],
    }, null, 2)}\n`, "utf8");
  }
});

test("STORY-030: minutes search respects the live metadata-only retrieval setting", async t => {
  const fixture = await scratch("init004-minute-retrieval-", "INIT004-MINUTE-RETRIEVAL");
  t.after(() => rm(fixture.base, { recursive: true, force: true }));
  const title = "SaffronRook";
  const externalKey = "INIT004-MINUTE-208";
  const decision = { title: "AzuriteFalcon", tags: ["HeliotropeIbis"], text: "ViridianOsprey" };
  const summary = "MoonstoneFinch";
  const decisionsFile = join(fixture.base, "decisions.json");
  await writeFile(decisionsFile, JSON.stringify([decision]), "utf8");
  const minute = await cli(["minutes-record", "--workspace", fixture.workspace, "--project-id", fixture.projectId,
    "--at", "2026-08-11T15:03:02Z", "--external-key", externalKey, "--title", title,
    "--summary", summary, "--decisions-file", decisionsFile, "--actor", TEST_ACTOR], fixture.deviceEnv);
  const { child, url } = await startPortal(fixture);
  t.after(async () => {
    const exited = new Promise(resolve => child.once("exit", resolve));
    if (child.kill()) await exited;
  });
  const { boot } = await readBoot(url);
  const assertSearch = async (query, ids) => {
    const result = await request(url, `/api/minutes?status=valid&q=${encodeURIComponent(query)}`, readOptions(boot.token));
    assert.equal(result.response.status, 200, JSON.stringify(result.body));
    assert.equal(result.body.total, ids.length, query);
    assert.deepEqual(result.body.records.map(record => record.id), ids, query);
  };

  await assertSearch(decision.text, [minute.id]);
  await assertSearch(summary, [minute.id]);
  const enabled = await request(url, "/api/settings", writeOptions(boot.token, "POST", {
    key: "retrieval.metadataOnly", value: "true",
  }));
  assert.equal(enabled.response.status, 200, JSON.stringify(enabled.body));

  for (const query of [title, externalKey, minute.id, `${minute.id}#D1`, decision.title, ...decision.tags]) {
    await assertSearch(query, [minute.id]);
  }
  for (const query of [decision.text, summary, "PewterOkapi"]) await assertSearch(query, []);
  const detail = await request(url, `/api/minutes/detail?id=${encodeURIComponent(minute.id)}`, readOptions(boot.token));
  assert.equal(detail.response.status, 200, JSON.stringify(detail.body));
  assert.equal(detail.body.record.decisions[0].text, decision.text);

  const reset = await request(url, "/api/settings", writeOptions(boot.token, "POST", {
    key: "retrieval.metadataOnly", reset: true,
  }));
  assert.equal(reset.response.status, 200, JSON.stringify(reset.body));
  await assertSearch(decision.text, [minute.id]);
  await assertSearch(summary, [minute.id]);
});

test("INIT-004 Stories044/046: filtered work and durable personal activity retain the selected records", async t => {
  const fixture = await scratch("init004-memory-integrity-", "INIT004-MEMORY-INTEGRITY");
  await asDevice(fixture, () => appendHistoricalAttestationEnable(fixture.workspace, { occurredAt: "2026-08-11T15:00:03Z", actorId: "owner:archive-admin" }));
  const decisionWords = ["albatross", "badger", "crane", "dolphin", "egret", "falcon", "gecko", "heron", "ibis", "jackal", "kingfisher", "lemur", "manatee", "newt", "ocelot", "puffin", "quokka", "raven", "salamander", "tapir", "urchin", "vulture", "walrus", "xerus", "yak", "zebra"];
  for (let index = 0; index < 26; index += 1) {
    await cli(["minutes-record", "--workspace", fixture.workspace, "--at", `2026-12-01T00:${String(index).padStart(2, "0")}:00Z`,
      "--project-id", fixture.projectId, "--external-key", `INIT004-ARCHIVE-${String(index).padStart(2, "0")}`,
      "--title", `Asterquartz archive title ${index}`, "--summary", `Decision record ${index}.`, "--decisions", `Archive ${decisionWords[index]}.`,
      "--actor", index % 2 === 0 ? TEST_ACTOR : "owner:archive-other"], fixture.deviceEnv);
  }
  const nativeActorEvents = await cli(["event-list", "--workspace", fixture.workspace, "--limit", "24", "--newest-first", "true", "--search", TEST_ACTOR], fixture.deviceEnv);
  assert.ok(nativeActorEvents.records.some(record => record.payload?.actor === TEST_ACTOR), "native search finds actor-attributed writes");
  let portal = await startPortal(fixture);
  const portals = [portal];
  t.after(async () => {
    for (const instance of portals) if (!instance.child.killed && instance.child.exitCode === null) {
      const exited = new Promise(resolve => instance.child.once("exit", resolve)); instance.child.kill(); await exited;
    }
    await rm(fixture.base, { recursive: true, force: true });
  });
  const { boot } = await readBoot(portal.url);
  const page = await request(portal.url, "/api/minutes?q=Asterquartz&offset=24&status=valid", readOptions(boot.token));
  assert.equal(page.response.status, 200, JSON.stringify(page.body));
  assert.equal(page.body.total, 26);
  assert.equal(page.body.records.length, 2, "the title-only search continues after the first 24 matches");
  const target = page.body.records[0];
  const deepLink = await request(portal.url, `/api/minutes/detail?id=${encodeURIComponent(target.id)}`, readOptions(boot.token));
  assert.equal(deepLink.response.status, 200, JSON.stringify(deepLink.body));
  assert.deepEqual([deepLink.body.record.id, deepLink.body.record.title], [target.id, target.title]);
  assert.equal(deepLink.body.record.decisions.length, 1, "the direct detail includes the actual decisions");

  const write = await request(portal.url, "/api/settings", writeOptions(boot.token, "POST", {
    libraryId: boot.library.libraryId, libraryPath: fixture.workspace, key: "injection.perPromptBytes", value: "1601",
  }));
  assert.equal(write.response.status, 200, JSON.stringify(write.body));
  const receiptHash = write.body.atelierReceipt?.event?.eventHash;
  assert.ok(receiptHash, "the in-process governed write has a process-local receipt");
  const personal = await request(portal.url, "/api/activity?mine=true&offset=0", readOptions(boot.token));
  assert.equal(personal.response.status, 200, JSON.stringify(personal.body));
  assert.ok(personal.body.records.some(record => record.eventHash === receiptHash && record.atelierReceipt), "personal history includes the in-process receipt");
  assert.ok(personal.body.records.every(record => (record.payload.actor ?? record.payload.actorId) === TEST_ACTOR), "another actor's event is excluded");

  const stopped = new Promise(resolve => portal.child.once("exit", resolve));
  portal.child.kill();
  await stopped;
  portal = await startPortal(fixture);
  portals.push(portal);
  const restartedBoot = await readBoot(portal.url);
  const durable = await request(portal.url, "/api/activity?mine=true&offset=0", readOptions(restartedBoot.boot.token));
  assert.equal(durable.response.status, 200, JSON.stringify(durable.body));
  const persisted = durable.body.records.find(record => record.eventHash === receiptHash);
  assert.ok(persisted, "the event remains in the durable personal history after restart");
  assert.equal(persisted.atelierReceipt?.actorId, TEST_ACTOR, "the local activity receipt survives a portal restart");
  const directActivity = await request(portal.url, `/api/activity?mine=true&id=${encodeURIComponent(receiptHash)}`, readOptions(restartedBoot.boot.token));
  assert.deepEqual([directActivity.response.status, directActivity.body.record?.eventHash, directActivity.body.record?.atelierReceipt?.event?.eventHash],
    [200, receiptHash, receiptHash], "a mine-scoped detail deep link survives restart with its receipt");
  const allAfterRestart = await request(portal.url, "/api/activity", readOptions(restartedBoot.boot.token));
  assert.ok(allAfterRestart.body.records.some(record => record.eventHash === receiptHash), "the original event remains visible in the whole-library stream");

  const otherActor = "owner:archive-other";
  const otherPortal = await startPortal({ ...fixture, env: { TCRN_PORTAL_ACTOR: otherActor } });
  portals.push(otherPortal);
  const otherBoot = await readBoot(otherPortal.url);
  const otherMine = await request(otherPortal.url, "/api/activity?mine=true", readOptions(otherBoot.boot.token));
  assert.equal(otherMine.response.status, 200, JSON.stringify(otherMine.body));
  assert.ok(otherMine.body.records.length > 0 && otherMine.body.records.every(record =>
    (record.payload?.actor ?? record.payload?.actorId ?? record.atelierReceipt?.actorId) === otherActor),
  "the persisted receipt cache preserves the active actor's personal scope");
  assert.equal(otherMine.body.records.some(record => record.eventHash === receiptHash), false);
  const evidenceDirectory = process.env.TCRN_MEMORY_INTEGRITY_EVIDENCE_DIR;
  if (evidenceDirectory) {
    await mkdir(evidenceDirectory, { recursive: true });
    await writeFile(`${evidenceDirectory}/activity-restart-api.json`, `${JSON.stringify({
      actor: TEST_ACTOR, eventHash: receiptHash,
      beforeRestart: { status: personal.response.status, records: personal.body.records },
      afterRestart: { status: durable.response.status, records: durable.body.records },
      directAfterRestart: { status: directActivity.response.status, body: directActivity.body },
      allAfterRestart: { status: allAfterRestart.response.status, containsEvent: allAfterRestart.body.records.some(record => record.eventHash === receiptHash) },
      otherActor: { actor: otherActor, status: otherMine.response.status, total: otherMine.body.total, containsOriginalActorEvent: otherMine.body.records.some(record => record.eventHash === receiptHash) },
    }, null, 2)}\n`, "utf8");
  }
});
