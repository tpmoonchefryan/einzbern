// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync,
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
  const { device } = await current.readOrCreateDevice({ home });
  const { deviceId } = device;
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
  return { old, binding, dir, root, home, device, stream: join(root, "akasha", deviceId), manifest, events, target };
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
  const { root, home, stream, device, events, manifest } = fixture;
  const child = spawnSync(process.execPath, ["--input-type=module", "--eval", `
    import fs from "node:fs/promises";
    import { syncBuiltinESMExports } from "node:module";
    import { join } from "node:path";
    const [core, root, manifest, point, operation, input] = process.argv.slice(1);
    const rename = fs.rename;
    fs.rename = async (from, to) => {
      let stage;
      if (to.endsWith(".pending")) stage = "intent";
      if (to === join(root, "manifest.json")) stage = "root";
      if (to === manifest) stage = ["floor", "commit"][JSON.parse(await fs.readFile(from, "utf8")).sequence];
      if (point === "before " + stage) process.exit(73);
      await rename(from, to);
      if (point === "after " + stage) process.exit(73);
    };
    syncBuiltinESMExports();
    await (await import(core))[operation](root, JSON.parse(input));
  `, core, root, join(stream, "manifest.json"), point, operation, JSON.stringify(input)], { encoding: "utf8" });
  assert.equal(child.status, 73, point + " " + child.stderr);
  assert.equal(Object.keys(pending(home)).length, 1);
  const targeted = operation === "recordMinutes";
  const published = targeted && !["after intent", "before root"].includes(point);
  const library = await current.openLibrary(root);
  assert.deepEqual(library.manifest, published ? upgraded(manifest) : manifest);
  if (point === "after intent") assert.equal(existsSync(stream), false);
  if (point === "before root" || point === "after root") assert.deepEqual(readdirSync(stream), []);

  const segment = join(stream, "00000001.ndjson");
  const staged = point === "before commit" || point === "after commit";
  assert.equal(existsSync(segment), staged);
  const event = staged && JSON.parse(readFileSync(segment));
  if (staged) {
    assert.equal(event.sequence, 1);
    assert.equal(event.deviceId, device.deviceId);
    if (targeted) assert.deepEqual(event.payload.record.decisionMetadata, input.decisionMetadata);
  }
  // Sequence zero publishes the required format while leaving the event uncommitted.
  const committed = point === "after commit";
  if (committed) {
    const head = await current.readStreamManifest(root, device.deviceId);
    assert.equal(head.sequence, 1);
    assert.equal(head.headEventHash, event.eventHash);
    assert.equal(head.formatVersion, 4);
  } else if (targeted && (point === "after floor" || staged)) {
    assert.deepEqual(await current.readStreamManifest(root, device.deviceId), current.emptyStreamManifest(library, device));
  } else {
    assert.equal(existsSync(join(stream, "manifest.json")), false);
  }
  const visible = committed ? [...events, event] : events;
  assert.deepEqual((await current.materializeWorkspace(root)).events, visible);
  assert.deepEqual((await current.materializeWorkspaceFromGenesis(root)).events, visible);
}

async function checkUpgrade(fixture, expectedKeys, expectedIntent = {}) {
  const { old, binding, root, home, events, manifest, target } = fixture;
  assert.deepEqual(pending(home), expectedIntent);
  assert.deepEqual((await current.openLibrary(root)).manifest, upgraded(manifest));
  const state = await current.materializeWorkspace(root);
  assert.deepEqual((await current.materializeWorkspaceFromGenesis(root)).events, state.events);
  assert.deepEqual(state.library.rejectedEvents, []);
  assert.deepEqual(state.events.slice(0, events.length), events);
  const added = state.events.slice(events.length);
  assert.deepEqual(added.map(event => event.payload.record.externalKey), expectedKeys);
  assert.ok(added.every((event, i) => event.deviceId === binding.deviceId && event.sequence === i + 1));
  assert.deepEqual(current.minutesView(state)[0].decisions[0].targetProjects, target.decisionMetadata[0].targetProjects);
  await refused(fixture, () => current.recordMinutes(root, target), "WORKSPACE_INPUT_INVALID");
  await refused(fixture, () => old.createProject(root, { ...project, externalKey: "LATE" }), "LIBRARY_FORMAT_UNSUPPORTED");
}

async function checkEvidence(fixture, point) {
  const { dir, root, stream, home, binding, target } = fixture;
  const reject = () => refused(fixture, () => current.recordMinutes(root, target), "DEVICE_FILE_INVALID");
  const intent = join(home, Object.keys(pending(home))[0]);
  const bytes = readFileSync(intent);
  writeFileSync(intent, "invalid");
  await reject();
  writeFileSync(intent, bytes);
  if (point === "after intent") return;

  // The directory survives even when the root was published before the stream.
  const saved = join(dir, "saved-intent");
  renameSync(intent, saved);
  await reject();
  renameSync(saved, intent);
  process.env.EINZBERN_LIBRARY_WRITER = JSON.stringify(binding);
  await reject();
  process.env.EINZBERN_LIBRARY_WRITER = JSON.stringify({ ...binding, enroll: true });
  for (const path of [join(root, "retired-" + binding.deviceId + ".json"), join(stream, "retirement.json"), join(stream, "unknown")]) {
    writeFileSync(path, "unexpected", { flag: "wx" });
    await reject();
    rmSync(path);
  }

  // Alter one piece of evidence at a time. Even well-formed but different
  // manifests must not allow a retry to adopt another stream or overwrite bytes.
  const temporary = readdirSync(root).filter(name => name.startsWith(".tmp-manifest.json-"));
  const paths = [...temporary.map(name => join(root, name)), ...readdirSync(stream).map(name => join(stream, name))];
  for (const path of paths) {
    const original = readFileSync(path);
    if (path === join(stream, "manifest.json")) {
      writeFileSync(path, JSON.stringify({ ...JSON.parse(original), displayName: "Changed" }) + "\n");
    } else {
      writeFileSync(path, Buffer.concat([original, Buffer.from(" ")]));
    }
    await reject();
    writeFileSync(path, original);
  }
}

async function checkDelayedRoot(fixture, backup) {
  const { dir, old, root, binding, stream, manifest } = fixture;
  const expected = await current.materializeWorkspaceFromGenesis(root);
  const work = mkdtempSync(join(dir, "late-"));
  const previous = process.env;
  process.env = { ...previous, EINZBERN_HOME: join(work, "legacy") };
  delete process.env.EINZBERN_LIBRARY_WRITER;
  try {
    // Generate a valid draft on an independent copy using the same old device.
    const input = { ...project, externalKey: "LATE" };
    const witness = join(work, "witness");
    cpSync(backup, witness, { recursive: true });
    const state = await old.createProject(witness, input);
    const device = await old.readDevice();
    const event = state.events.at(-1);
    assert.equal(event.deviceId, device.deviceId);
    assert.equal(event.payload.record.externalKey, input.externalKey);
    const draft = { occurredAt: event.occurredAt, payload: event.payload };
    await refused(fixture, () => old.createProject(root, input), "LIBRARY_FORMAT_UNSUPPORTED");

    for (const mode of ["fresh", "held"]) {
      const replica = join(work, mode);
      cpSync(backup, replica, { recursive: true });
      assert.deepEqual(snapshot(replica), snapshot(backup));
      const handle = await old.openLibrary(replica);
      assert.deepEqual(handle.manifest, manifest);
      // Only the joining device's entire directory arrives. The root is still format 3.
      cpSync(stream, join(replica, "akasha", binding.deviceId), { recursive: true });
      const before = snapshot(replica);
      const write = mode === "fresh" ? () => old.createProject(replica, input)
        : () => old.appendToOwnStream(handle, device, [draft]);
      await assert.rejects(write, { reasonCode: "LIBRARY_FORMAT_UNSUPPORTED" }, mode);
      assert.deepEqual(snapshot(replica), before);
      const replay = await current.materializeWorkspaceFromGenesis(replica);
      assert.deepEqual(replay.library.rejectedEvents, []);
      assert.deepEqual(replay.events, expected.events);
    }
  } finally {
    process.env = previous;
  }
}

for (const point of ["after intent", "before commit"]) {
  test(`a targeted request cannot upgrade over a pending ordinary enrollment ${point}`, options, async t => {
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
}

for (const point of ["after intent", "before root", "after root", "before floor", "after floor", "before commit"]) {
  test(`targeted enrollment resumes the same request exactly once ${point}`, options, async t => {
    const fixture = await setup(t);
    const { root, target } = fixture;
    await interrupt(fixture, point, "recordMinutes", target);
    await refused(fixture, () => current.recordMinutes(root, { ...target, summary: "Changed" }), "DEVICE_FILE_INVALID");
    await refused(fixture, () => current.createProject(root, project), "DEVICE_FILE_INVALID");
    await checkEvidence(fixture, point);
    await current.recordMinutes(root, target);
    await checkUpgrade(fixture, ["TARGET"]);
  });
}

test("repeated enrollment interruptions preserve the format barrier even when the root arrives late", options, async t => {
  const fixture = await setup(t);
  const { dir, root, home, stream, target } = fixture;
  const backup = join(dir, "backup");
  cpSync(root, backup, { recursive: true });
  const original = snapshot(root);
  assert.deepEqual(snapshot(backup), original);
  await interrupt(fixture, "after intent", "recordMinutes", target);
  const intent = pending(home);
  for (const point of ["before root", "after root", "before floor", "before floor", "after floor", "before commit"]) {
    await interrupt(fixture, point, "recordMinutes", target);
    assert.deepEqual(pending(home), intent);
    if (point === "after floor" || point === "before commit") await checkDelayedRoot(fixture, backup);
  }
  const segment = join(stream, "00000001.ndjson");
  const staged = readFileSync(segment);
  await interrupt(fixture, "before commit", "recordMinutes", target);
  assert.deepEqual(pending(home), intent);
  assert.deepEqual(readFileSync(segment), staged);
  await current.recordMinutes(root, target);
  await checkUpgrade(fixture, ["TARGET"]);
  assert.deepEqual(readFileSync(segment), staged);
  await checkDelayedRoot(fixture, backup);
  assert.deepEqual(snapshot(backup), original);
});

test("death after the sequence-one rename leaves exactly one committed decision", options, async t => {
  const fixture = await setup(t);
  await interrupt(fixture, "after intent", "recordMinutes", fixture.target);
  const intent = pending(fixture.home);
  await interrupt(fixture, "after commit", "recordMinutes", fixture.target);
  await checkUpgrade(fixture, ["TARGET"], intent);
});

test("a blocked upgrade leaves no first-write intent", options, async t => {
  const fixture = await setup(t, true);
  const { root, home, target } = fixture;
  await refused(fixture, () => current.recordMinutes(root, target), "LIBRARY_UPGRADE_NOT_READY");
  assert.deepEqual(pending(home), {});
});

test("targeted enrollment checks staged files and retirement before upgrading", options, async t => {
  const fixture = await setup(t);
  const { root, stream, target } = fixture;
  await interrupt(fixture, "after intent", "recordMinutes", target);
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
