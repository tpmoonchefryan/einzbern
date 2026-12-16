// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const build = process.env.EINZBERN_TEST_5100_BUILD;
const options = { skip: !build && "Set EINZBERN_TEST_5100_BUILD to the 5.10.0 dist/build directory" };
const core = new URL("../dist/build/packages/core/src/index.js", import.meta.url).href;
const current = await import(core);
const occurredAt = "2026-12-16T00:00:00.000Z";
const project = { externalKey: "JOIN", name: "Join", occurredAt };
const upgraded = manifest => ({ ...manifest, formatVersion: 4, minEngineVersion: current.FRAMEWORK_VERSION });

async function setup(t, legacyWriter = false) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "enrollment-upgrade-")));
  const previous = process.env;
  t.after(() => {
    process.env = previous;
    rmSync(dir, { recursive: true, force: true });
  });
  process.env = { ...previous, HOME: dir, EINZBERN_HOME: join(dir, "first") };
  delete process.env.EINZBERN_LIBRARY_WRITER;
  const old = await import(pathToFileURL(resolve(build, "packages/core/src/index.js")));
  assert.equal(old.FRAMEWORK_VERSION, "5.10.0");
  const root = join(dir, ".ether");
  await old.initializeLibrary({ root, createdAt: occurredAt });
  const writer = legacyWriter ? old : current;
  await writer.createProject(root, { externalKey: "SOURCE", name: "Source", occurredAt });
  const { projects, events } = await writer.createProject(root, { externalKey: "DEST", name: "Dest", occurredAt });
  const { manifest } = await old.openLibrary(root);
  assert.equal(manifest.formatVersion, 3);
  assert.equal(manifest.minEngineVersion, "5.10.0");

  const home = join(dir, "joining");
  process.env.EINZBERN_HOME = home;
  const { device: { deviceId } } = await current.readOrCreateDevice({ home });
  const binding = { root, home, deviceId, libraryId: manifest.libraryId };
  process.env.EINZBERN_LIBRARY_WRITER = JSON.stringify({ ...binding, enroll: true });
  const target = {
    actorId: "agent:test", title: "Target", summary: "Target", externalKey: "TARGET", occurredAt,
    projectId: projects.find(p => p.externalKey === "SOURCE").id, decisions: ["Target"],
    linkedWorkIds: [], decidedBy: ["agent:test"],
    decisionMetadata: [{ title: "Target", tags: [], targetProjects: [
      { libraryId: manifest.libraryId, projectId: projects.find(p => p.externalKey === "DEST").id },
    ] }],
  };
  return { old, binding, root, home, stream: join(root, "akasha", deviceId), manifest, events, target };
}

function snapshot(base, include = () => true) {
  return Object.fromEntries(readdirSync(base, { recursive: true }).filter(include).map(name => {
    const path = join(base, name);
    return [name, statSync(path).isDirectory() ? null : createHash("sha256").update(readFileSync(path)).digest("hex")];
  }));
}

// The dead child's lock may be reclaimed. Its intent and the library must survive a refusal intact.
const pending = home => snapshot(home, name => name.endsWith(".pending"));
async function refused({ root, home }, operation, reasonCode) {
  const before = snapshot(root);
  const intent = pending(home);
  await assert.rejects(operation, { reasonCode });
  assert.deepEqual(pending(home), intent);
  assert.deepEqual(snapshot(root), before);
}

async function interrupt(fixture, point, operation, input) {
  const { root, home, stream, events, manifest } = fixture;
  const child = spawnSync(process.execPath, ["--input-type=module", "--eval", `
    import fs from "node:fs/promises";
    import { syncBuiltinESMExports } from "node:module";
    const [core, root, manifest, point, operation, input] = process.argv.slice(1);
    const rename = fs.rename;
    fs.rename = async (from, to) => {
      if (point === "manifest" && to === manifest) process.exit(73);
      await rename(from, to);
      if (point === "intent" && to.endsWith(".pending")) process.exit(74);
    };
    syncBuiltinESMExports();
    await (await import(core))[operation](root, JSON.parse(input));
  `, core, root, join(stream, "manifest.json"), point, operation, JSON.stringify(input)], { encoding: "utf8" });
  assert.equal(child.status, point === "manifest" ? 73 : 74, child.stderr);
  assert.equal(Object.keys(pending(home)).length, 1);
  assert.equal(existsSync(join(stream, "manifest.json")), false);
  if (point === "intent") assert.equal(existsSync(stream), false);
  else assert.equal(JSON.parse(readFileSync(join(stream, "00000001.ndjson"))).sequence, 1);
  const published = operation === "recordMinutes" && point === "manifest";
  assert.deepEqual((await current.openLibrary(root)).manifest, published ? upgraded(manifest) : manifest);
  assert.deepEqual((await current.materializeWorkspace(root)).events, events);
}

async function checkUpgrade(fixture, expectedKeys) {
  const { old, binding, root, home, events, manifest, target } = fixture;
  assert.deepEqual(pending(home), {});
  assert.deepEqual((await current.openLibrary(root)).manifest, upgraded(manifest));
  const state = await current.materializeWorkspace(root);
  assert.deepEqual(state.library.rejectedEvents, []);
  assert.deepEqual(state.events.slice(0, events.length), events);
  const added = state.events.slice(events.length);
  assert.deepEqual(added.map(event => event.payload.record.externalKey), expectedKeys);
  assert.ok(added.every((event, i) => event.deviceId === binding.deviceId && event.sequence === i + 1));
  assert.deepEqual(current.minutesView(state)[0].decisions[0].targetProjects, target.decisionMetadata[0].targetProjects);
  await refused(fixture, () => current.recordMinutes(root, target), "WORKSPACE_INPUT_INVALID");
  await refused(fixture, () => old.createProject(root, { ...project, externalKey: "LATE" }), "LIBRARY_FORMAT_UNSUPPORTED");
}

for (const point of ["intent", "manifest"]) {
  test(`a targeted request cannot upgrade over a pending ordinary enrollment at ${point}`, options, async t => {
    const fixture = await setup(t);
    const { old, binding, root, home, manifest, target } = fixture;
    await interrupt(fixture, point, "createProject", project);
    await refused(fixture, () => current.recordMinutes(root, target), "DEVICE_FILE_INVALID");
    assert.deepEqual((await old.openLibrary(root)).manifest, manifest);
    await current.createProject(root, project);
    assert.deepEqual(pending(home), {});
    assert.deepEqual((await old.openLibrary(root)).manifest, manifest);
    await refused(fixture, () => current.createProject(root, project), "WORKSPACE_INPUT_INVALID");
    process.env.EINZBERN_LIBRARY_WRITER = JSON.stringify(binding);
    await current.recordMinutes(root, target);
    await checkUpgrade(fixture, ["JOIN", "TARGET"]);
  });

  test(`targeted enrollment resumes the same request exactly once at ${point}`, options, async t => {
    const fixture = await setup(t);
    const { root, target } = fixture;
    await interrupt(fixture, point, "recordMinutes", target);
    await refused(fixture, () => current.recordMinutes(root, { ...target, summary: "Changed" }), "DEVICE_FILE_INVALID");
    await current.recordMinutes(root, target);
    await checkUpgrade(fixture, ["TARGET"]);
  });
}

test("a blocked upgrade leaves no first-write intent", options, async t => {
  const fixture = await setup(t, true);
  const { root, home, target } = fixture;
  await refused(fixture, () => current.recordMinutes(root, target), "LIBRARY_UPGRADE_NOT_READY");
  assert.deepEqual(pending(home), {});
});

test("targeted enrollment checks staged files and retirement before upgrading", options, async t => {
  const fixture = await setup(t);
  const { root, stream, target } = fixture;
  await interrupt(fixture, "intent", "recordMinutes", target);
  mkdirSync(stream);
  for (const name of ["unknown", "00000001.ndjson", "retirement.json"]) {
    const file = join(stream, name);
    writeFileSync(file, "unexpected bytes", { flag: "wx" });
    await refused(fixture, () => current.recordMinutes(root, target), "DEVICE_FILE_INVALID");
    rmSync(file);
  }
  await current.recordMinutes(root, target);
  await checkUpgrade(fixture, ["TARGET"]);
});
