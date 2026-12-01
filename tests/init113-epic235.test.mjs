// SPDX-License-Identifier: Apache-2.0
import "./helpers/device-home.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

import { runCli } from "../dist/build/packages/cli/src/index.js";
import { appendEvents, createProject, createWork, deleteWork, initializeLibrary, validateWorkspace } from "../dist/build/packages/core/src/index.js";
import { deriveStableId, deterministicWorkOrder } from "../dist/build/packages/protocol/src/index.js";

const repositoryRoot = resolve(import.meta.dirname, "..");
const publicCliPath = join(repositoryRoot, "scripts/einzbern.mjs");
const instant = second => new Date(Date.UTC(2026, 11, 1, 0, 0, second)).toISOString().replace(".000Z", "Z");

async function cli(args) {
  let output = "";
  await runCli(args, { write(value) { output += value; } });
  return JSON.parse(output);
}

function publicCli(args, cwd, env) {
  const result = spawnSync(process.execPath, [publicCliPath, ...args], { cwd, env, encoding: "utf8" });
  return { ...result, value: result.status === 0 ? JSON.parse(result.stdout) : null,
    refusal: result.status === 0 ? null : JSON.parse(result.stderr.trim().split("\n").at(-1)) };
}

async function fixture(t, prefix) {
  const root = await realpath(await mkdtemp(join(tmpdir(), prefix)));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

function useDeviceHome(t, home) {
  const previous = process.env.EINZBERN_HOME;
  process.env.EINZBERN_HOME = home;
  t.after(() => {
    if (previous === undefined) delete process.env.EINZBERN_HOME;
    else process.env.EINZBERN_HOME = previous;
  });
}

test("INIT-113 STORY-734: public recall uses the registered project, allows explicit overrides, and keeps refusal semantics", async t => {
  const root = await fixture(t, "init113-recall-");
  const home = join(root, "device"), library = join(root, "library");
  useDeviceHome(t, home);
  const projectA = join(root, "project-alpha"), projectB = join(root, "project-beta");
  await mkdir(join(projectA, "src", "deep"), { recursive: true });
  await mkdir(join(projectB, "src"), { recursive: true });
  const initialized = await cli(["init", "--workspace", library, "--project", projectA, "--project-name", "Alpha", "--at", instant(0)]);
  const projectAId = initialized.registered.projectId;
  const projectBId = (await cli(["project-create", "--workspace", library, "--at", instant(1), "--external-key", "INIT113-PROJECT-BETA", "--name", "Beta"])).record.id;
  await cli(["library-register", "--project", projectB, "--library", library, "--project-id", projectBId, "--at", instant(2)]);

  for (const [suffix, projectId, minute] of [["ALPHA", projectAId, 3], ["BETA", projectBId, 6]]) {
    const initiative = await cli(["work-create", "--workspace", library, "--at", instant(minute), "--project-id", projectId,
      "--external-key", `INIT113-INITIATIVE-${suffix}`, "--kind", "Initiative", "--title", `INIT113 ${suffix} initiative`]);
    const epic = await cli(["work-create", "--workspace", library, "--at", instant(minute + 1), "--project-id", projectId,
      "--external-key", `INIT113-EPIC-${suffix}`, "--kind", "Epic", "--parent-id", initiative.record.id, "--title", `INIT113 ${suffix} epic`]);
    const story = await cli(["work-create", "--workspace", library, "--at", instant(minute + 2), "--project-id", projectId,
      "--external-key", `INIT113-STORY-${suffix}`, "--kind", "Story", "--parent-id", epic.record.id, "--title", `INIT113 recall needle ${suffix} story`,
      "--goal", `Keep the INIT113 recall needle isolated to project ${suffix}.`,
      "--acceptance", "GIVEN the registered project WHEN recall runs THEN only its own story is returned"]);
    await cli(["minutes-record", "--workspace", library, "--at", instant(minute + 2), "--project-id", projectId,
      "--external-key", `INIT113-MINUTES-${suffix}`, "--title", `INIT113 recall needle ${suffix} minutes`,
      "--summary", `The INIT113 recall needle decision belongs to ${suffix}.`, "--decisions", "Keep the recall needle project-scoped.", "--work-ids", story.record.id]);
  }
  const env = { ...process.env, EINZBERN_HOME: home };
  const recallArgs = ["recall", "--view", "candidates", "--at", instant(10), "--query", "INIT113 recall needle", "--allow-trailing", "true", "--tau", "0"];
  const implicitA = publicCli(recallArgs, join(projectA, "src", "deep"), env);
  const explicitA = publicCli([...recallArgs, "--workspace", library, "--project-id", projectAId], projectA, env);
  const implicitB = publicCli(recallArgs, join(projectB, "src"), env);
  assert.equal(implicitA.status, 0, implicitA.stderr);
  assert.equal(implicitB.status, 0, implicitB.stderr);
  assert.equal(explicitA.status, 0, explicitA.stderr);
  assert.deepEqual([...implicitA.value.context].sort(), [...explicitA.value.context].sort());
  const hasHit = (result, title) => result.context.some(line => line.includes(title));
  for (const title of ["recall needle ALPHA story", "recall needle ALPHA minutes"]) assert.ok(hasHit(implicitA.value, title), `alpha includes ${title}`);
  for (const title of ["recall needle BETA story", "recall needle BETA minutes"]) assert.ok(hasHit(implicitB.value, title), `beta includes ${title}`);
  assert.ok(!implicitA.value.context.some(line => line.includes("BETA")), "alpha does not leak beta records");
  assert.ok(!implicitB.value.context.some(line => line.includes("ALPHA")), "beta does not leak alpha records");

  const explicitWorkspace = publicCli([...recallArgs, "--workspace", library], projectA, env);
  const explicitProjectOverride = publicCli([...recallArgs, "--project-id", projectBId], projectA, env);
  assert.equal(explicitWorkspace.status, 0, explicitWorkspace.stderr);
  assert.equal(explicitProjectOverride.status, 0, explicitProjectOverride.stderr);
  for (const title of ["recall needle ALPHA story", "recall needle ALPHA minutes", "recall needle BETA story", "recall needle BETA minutes"]) {
    assert.ok(hasHit(explicitWorkspace.value, title), `explicit workspace keeps library-wide scope for ${title}`);
  }
  assert.ok(explicitProjectOverride.value.context.every(line => line.includes("BETA")), "explicit project overrides the cwd binding");

  const unregistered = join(root, "unregistered");
  await mkdir(unregistered);
  const missingBinding = publicCli(recallArgs, unregistered, env);
  assert.equal(missingBinding.status, 1);
  assert.equal(missingBinding.refusal.reasonCode, "LIBRARY_NOT_REGISTERED");
  const missingQuery = publicCli(["recall", "--at", instant(10)], unregistered, env);
  assert.equal(missingQuery.status, 1);
  assert.equal(missingQuery.refusal.reasonCode, "CLI_ARGUMENT_MISSING");
  assert.match(missingQuery.refusal.error, /workspace/u);
});

test("INIT-113 STORY-735: same-process overlapping CLI writes keep each receipt and business readback bound to its library", async t => {
  const root = await fixture(t, "init113-receipts-");
  useDeviceHome(t, join(root, "device"));
  const libraries = [];
  for (let index = 0; index < 4; index += 1) {
    const library = join(root, `library-${index}`);
    await cli(["init", "--workspace", library, "--at", instant(0), "--project-name", `Receipt ${index}`]);
    const projectId = (await cli(["project-create", "--workspace", library, "--at", instant(1), "--external-key", `INIT113-RECEIPT-PROJECT-${index}`, "--name", `Receipt ${index}`])).record.id;
    libraries.push({ library, projectId });
  }

  for (let round = 0; round < 3; round += 1) {
    const commands = libraries.map(({ library, projectId }, index) => ["work-create", "--workspace", library, "--at", instant(10 + round),
      "--project-id", projectId, "--external-key", `INIT113-RECEIPT-${round}-${index}`, "--kind", "Initiative", "--title", `Receipt ${round}-${index}`]);
    const receipts = [];
    if (round === 0) {
      for (const args of commands) receipts.push(await cli(args));
    } else {
      receipts.push(...await Promise.all(commands.map(args => cli(args))));
    }
    for (let index = 0; index < receipts.length; index += 1) {
      const receipt = receipts[index];
      const id = receipt.record.id;
      assert.deepEqual(receipt.ids, [id], `round ${round}, library ${index}: top-level ids`);
      assert.equal(receipt.verifiedReadback, true, `round ${round}, library ${index}: receipt attests its readback`);
      assert.deepEqual(receipt.readback.records.map(record => record.id), [id], `round ${round}, library ${index}: receipt reads its own record`);
      const reread = await cli(["work-show", "--workspace", libraries[index].library, "--id", id]);
      assert.equal(reread.record.id, id, `round ${round}, library ${index}: own library reads the created record`);
      assert.equal(reread.record.externalKey, `INIT113-RECEIPT-${round}-${index}`);
    }
  }
});

test("INIT-113 STORY-735: work-draft returns newest same-project/type examples, stable ties, and legacy timestamps", async t => {
  const root = await fixture(t, "init113-drafts-");
  const library = join(root, "library");
  await initializeLibrary({ root: library, createdAt: instant(0) });
  const projectAId = (await createProject(library, { occurredAt: instant(1), externalKey: "INIT113-DRAFT-PROJECT-A", name: "A" })).projects[0].id;
  const projectBId = (await createProject(library, { occurredAt: instant(2), externalKey: "INIT113-DRAFT-PROJECT-B", name: "B" })).projects[0].id;
  const initiative = (projectId, second, key) => createWork(library, {
    occurredAt: instant(second), projectId, externalKey: key, kind: "Initiative", parentId: null, title: key,
  });
  await initiative(projectAId, 2, "INIT113-DRAFT-INITIATIVE-A");
  await initiative(projectBId, 2, "INIT113-DRAFT-INITIATIVE-B");
  const epicAId = deriveStableId("work", "INIT113-DRAFT-INITIATIVE-A");
  const epicBId = deriveStableId("work", "INIT113-DRAFT-INITIATIVE-B");
  await createWork(library, { occurredAt: instant(2), projectId: projectAId, externalKey: "INIT113-DRAFT-EPIC-A",
    kind: "Epic", parentId: epicAId, title: "INIT113-DRAFT-EPIC-A" });
  await createWork(library, { occurredAt: instant(2), projectId: projectBId, externalKey: "INIT113-DRAFT-EPIC-B",
    kind: "Epic", parentId: epicBId, title: "INIT113-DRAFT-EPIC-B" });
  const epicA = { id: deriveStableId("work", "INIT113-DRAFT-EPIC-A") };
  const epicB = { id: deriveStableId("work", "INIT113-DRAFT-EPIC-B") };
  const story = (projectId, parentId, second, key, kind = "Story") => createWork(library, {
    occurredAt: instant(second), projectId, externalKey: key, kind, parentId, title: key,
    goal: `Goal for ${key}`, acceptance: `Acceptance for ${key}`,
  });
  for (let index = 0; index < 7; index += 1) await story(projectAId, epicA.id, 3 + index, `INIT113-DRAFT-${index}`);
  const draftArgs = ["work-draft", "--workspace", library, "--project-id", projectAId, "--kind", "Story"];
  assert.deepEqual((await cli(draftArgs)).examples.map(example => example.externalKey), ["INIT113-DRAFT-6", "INIT113-DRAFT-5", "INIT113-DRAFT-4"]);

  await story(projectAId, epicA.id, 20, "INIT113-DRAFT-TIE-A");
  await story(projectAId, epicA.id, 20, "INIT113-DRAFT-TIE-B");
  await story(projectBId, epicB.id, 21, "INIT113-DRAFT-OTHER-PROJECT");
  await initiative(projectAId, 22, "INIT113-DRAFT-OTHER-KIND");
  const tied = await cli(draftArgs);
  const tieIds = tied.examples.filter(example => example.externalKey.startsWith("INIT113-DRAFT-TIE-")).map(example => example.id);
  const expectedTieIds = ["INIT113-DRAFT-TIE-A", "INIT113-DRAFT-TIE-B"].map(key => deriveStableId("work", key)).sort();
  assert.deepEqual(tied.examples.map(example => example.externalKey), [
    ...expectedTieIds.map(id => tied.examples.find(example => example.id === id).externalKey), "INIT113-DRAFT-6",
  ]);
  assert.deepEqual(tieIds, [...tieIds].sort(), "equal createdAt values use deterministic protocol work order");
  assert.ok(!tied.examples.some(example => ["INIT113-DRAFT-OTHER-PROJECT", "INIT113-DRAFT-OTHER-KIND"].includes(example.externalKey)));

  const templateId = deriveStableId("work", "INIT113-DRAFT-LEGACY-TEMPLATE");
  await story(projectAId, epicA.id, 23, "INIT113-DRAFT-LEGACY-TEMPLATE");
  await deleteWork(library, { occurredAt: instant(24), id: templateId });
  const template = (await validateWorkspace(library)).work.find(record => record.id === templateId);
  const appendLegacy = async (key, updatedAt) => {
    const { createdAt: _createdAt, labels: _labels, scopeDigest: _scopeDigest, title: _title, ...fields } = template;
    const record = { ...fields, id: deriveStableId("work", key), externalKey: key, projectId: projectAId,
      updatedAt: instant(updatedAt), revision: 1, tombstone: false };
    const committed = await appendEvents(library, [state => ({ payload: { operation: "work.created", record }, projects: state.projects,
      work: deterministicWorkOrder([...state.work, record]) })], { occurredAt: record.updatedAt });
    assert.ok(committed.work.some(entry => entry.externalKey === key), `append result contains ${key}`);
  };
  await appendLegacy("INIT113-DRAFT-LEGACY-OLD", 30);
  await appendLegacy("INIT113-DRAFT-LEGACY-NEW", 31);
  const replayed = await validateWorkspace(library);
  const legacyNew = replayed.work.find(record => record.externalKey === "INIT113-DRAFT-LEGACY-NEW");
  assert.ok(legacyNew, `legacy event is present in replay: ${JSON.stringify(replayed.work.map(record => record.externalKey))}`);
  assert.equal(legacyNew.createdAt ?? null, null, "legacy record omits createdAt");
  const legacyDraft = await cli(draftArgs);
  const expectedTie = ["INIT113-DRAFT-TIE-A", "INIT113-DRAFT-TIE-B"].map(key => deriveStableId("work", key)).sort()[0];
  assert.deepEqual(legacyDraft.examples.map(example => example.externalKey), [
    "INIT113-DRAFT-LEGACY-NEW", "INIT113-DRAFT-LEGACY-OLD", replayed.work.find(record => record.id === expectedTie).externalKey,
  ]);
  assert.deepEqual((await cli(draftArgs)).examples.map(example => example.id), legacyDraft.examples.map(example => example.id), "repeated reads keep the tie order");
});
