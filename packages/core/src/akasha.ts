import { observeEventRead, observeMetadataBytes, observeMetadataRead, observeAuthorityWork } from "./recall-observation.js";
import { readConsolidationIndex } from "./consolidation-format.js";
import type { ConsolidationIndex, ConsolidationSource } from "./consolidation-format.js";
import { RUNTIME_CAPACITY } from "../../../scripts/lib/runtime-capacity.mjs";
// SPDX-License-Identifier: Apache-2.0

// TCRN-CROSS-STORY-468 R2, R3 and STORY-469 R5 (MIN-227 D20, D21): akasha, the event truth of a
// library. Every device writes only its own directory, `akasha/<device id>/`, which holds its
// segments and one stream manifest; nothing in a library has two writers, so a sync client can
// never produce a conflicted copy of an event file.
//
// A segment is canonical NDJSON, one event per line, named by an eight-digit lowercase hex
// ordinal (`00000001.ndjson`). An imported old-layout stream may also hold `.json` segments,
// the JSON arrays its old engine wrote, byte for byte. The stream manifest names every
// committed segment with its sequence range, byte length and SHA-256, and it is replaced
// atomically after the segment bytes are durable: it is the commit point. A reader trusts only
// the manifest: it reads each named segment up to the recorded length, so bytes a crashed
// writer appended after its last manifest are never read, and the next append on that device
// cuts them off before it writes.
// Readers first discover device directories under akasha/, then validate each discovered
// stream's manifest and segment digests before replay; directory presence alone proves nothing.
//
// Appends on one machine are serialised by the device-local lock of the library
// (device-home lockPath), so two processes of one device continue one sequence. Each new event
// takes the next sequence of its stream and a clock one above the largest clock any stream
// manifest on this machine records (R3).

import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { lstat, open, readdir, readFile as readFileBytes } from "node:fs/promises";
import { dirname, join } from "node:path";

import {
  EVENT_SCHEMA_VERSION,
  assertCanonicalJson,
  canonicalJson,
  createEvent,
  deriveEventId,
  deriveLegacyEventId,
  deriveStreamId,
  eventClock,
  eventInputOf,
  eventRecordFields,
  findStreamChainBreak,
  isEventSchemaVersion,
  isDeviceId,
} from "../../protocol/src/index.js";
import type { EventRecord, JsonValue } from "../../protocol/src/index.js";
import { bindStreamWrites } from "./akasha-write-boundary.js";
import { isAtomicTemporaryName } from "./atomic-file.js";
import { ensureDeviceDirectory, lockPath } from "./device-home.js";
import { AsyncLocalStorage } from "node:async_hooks";
import { pendingPath, prepareFirstWrite } from "./first-write.js";
import { libraryWriter, requireLibraryWriter } from "./library-writer.js";
import { verifyIsolatedReceipt } from "./isolated-maintenance.js";
import type { DeviceIdentity } from "./device-identity.js";
import type { Library, LibraryManifest } from "./ether-library.js";
import { LIBRARY_FILES, LIBRARY_FORMAT_VERSION, hasLibraryManifest, openLibrary } from "./ether-library.js";
import { withFileLock } from "./file-lock.js";
import type { FileLockOptions } from "./file-lock.js";
import { assertUpgradeReady, assertLibrarySupported, upgradeReadiness } from "./format-version.js";
import type { DeviceEngine, UpgradeReadiness } from "./format-version.js";
import { DIRECTORY } from "./names.js";
import { FRAMEWORK_VERSION } from "./framework-version.js";

export const STREAM_MANIFEST_SCHEMA_VERSION = "einzbern.stream-manifest.v1" as const;
export const STREAM_MANIFEST_FILE = "manifest.json" as const;
export const AKASHA_SEGMENT_BYTES_DEFAULT = 1_048_576 as const;
// One segment is never read past this, whatever a manifest claims.
export const AKASHA_SEGMENT_BYTES_MAXIMUM = RUNTIME_CAPACITY.bufferBytes;
const SEGMENT_NAME_PATTERN = /^[0-9a-f]{8}\.(?:ndjson|json)$/u;

export const AKASHA_REASON_CODES = Object.freeze([
  "AKASHA_EVENT_CORRUPT",
  "AKASHA_INPUT_INVALID",
  "AKASHA_READ_TIMEOUT",
  "AKASHA_SEGMENT_CORRUPT",
  "AKASHA_STREAM_MANIFEST_INVALID",
  "AKASHA_WRITE_INTERRUPTED",
] as const);
export type AkashaReasonCode = typeof AKASHA_REASON_CODES[number];

export class AkashaError extends Error {
  readonly reasonCode: AkashaReasonCode;
  readonly details: Readonly<Record<string, string>>;

  constructor(reasonCode: AkashaReasonCode, message: string, details: Readonly<Record<string, string>> = {}) {
    super(message);
    this.name = "AkashaError";
    this.reasonCode = reasonCode;
    this.details = details;
  }
}

export type StreamIdentityScheme = "einzbern" | "legacy";

export interface StreamSegment {
  readonly name: string;
  readonly firstSequence: number;
  readonly lastSequence: number;
  readonly bytes: number;
  readonly sha256: string;
}

export interface StreamManifest {
  readonly schemaVersion: typeof STREAM_MANIFEST_SCHEMA_VERSION;
  readonly streamId: string;
  readonly deviceId: string;
  readonly displayName: string;
  readonly identityScheme: StreamIdentityScheme;
  readonly sequence: number;
  readonly headEventHash: string | null;
  readonly clockHighWater: number;
  readonly segments: readonly StreamSegment[];
  readonly engineVersion: string;
  readonly formatVersion: number;
}

export interface EventDraft {
  readonly occurredAt: string;
  readonly payload: JsonValue;
}

function fail(reasonCode: AkashaReasonCode, message: string, details: Readonly<Record<string, string>> = {}): never {
  throw new AkashaError(reasonCode, message, details);
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function streamDirectory(libraryRoot: string, deviceId: string): string {
  if (!isDeviceId(deviceId)) fail("AKASHA_INPUT_INVALID", `${deviceId} is not a device id`);
  return join(libraryRoot, DIRECTORY.events, deviceId);
}

/** Eight hex digits cover every ordinal representable by the manifest array. */
export function segmentName(ordinal: number, extension: "ndjson" | "json" = "ndjson"): string {
  if (!Number.isSafeInteger(ordinal) || ordinal < 1 || ordinal > RUNTIME_CAPACITY.arrayEntries) fail("AKASHA_INPUT_INVALID", `segment ordinal ${ordinal}`);
  return `${ordinal.toString(16).padStart(8, "0")}.${extension}`;
}

/** The id the event at `sequence` of this stream must carry. */
export function streamEventId(manifest: Pick<StreamManifest, "streamId" | "identityScheme">, sequence: number): string {
  return manifest.identityScheme === "legacy" ? deriveLegacyEventId(manifest.streamId, sequence) : deriveEventId(manifest.streamId, sequence);
}

const MANIFEST_FIELDS = ["clockHighWater", "deviceId", "displayName", "engineVersion", "formatVersion", "headEventHash", "identityScheme", "schemaVersion", "segments", "sequence", "streamId"];
const SEGMENT_FIELDS = ["bytes", "firstSequence", "lastSequence", "name", "sha256"];

export function validateStreamManifest(value: unknown, deviceId: string): StreamManifest {
  const where = { deviceId, file: `${DIRECTORY.events}/${deviceId}/${STREAM_MANIFEST_FILE}` };
  const invalid = (message: string): never => fail("AKASHA_STREAM_MANIFEST_INVALID", `${where.file}: ${message}`, where);
  if (value === null || typeof value !== "object" || Array.isArray(value)) invalid("not an object");
  const record = value as Readonly<Record<string, unknown>>;
  if (Object.keys(record).sort().join("\u0000") !== MANIFEST_FIELDS.join("\u0000")) invalid("fields are not exact");
  if (record.schemaVersion !== STREAM_MANIFEST_SCHEMA_VERSION) invalid(`schemaVersion must be ${STREAM_MANIFEST_SCHEMA_VERSION}`);
  if (record.deviceId !== deviceId) invalid("deviceId does not name its own directory");
  if (typeof record.streamId !== "string" || !/^stream:[a-z0-9][a-z0-9._-]*$/u.test(record.streamId)) invalid("streamId");
  if (typeof record.displayName !== "string" || record.displayName.length === 0) invalid("displayName");
  if (record.identityScheme !== "einzbern" && record.identityScheme !== "legacy") invalid("identityScheme");
  if (!Number.isSafeInteger(record.sequence) || Number(record.sequence) < 0) invalid("sequence");
  const sequence = Number(record.sequence);
  if ((sequence === 0) !== (record.headEventHash === null)) invalid("headEventHash is null exactly when the stream is empty");
  if (record.headEventHash !== null && (typeof record.headEventHash !== "string" || !/^[a-f0-9]{64}$/u.test(record.headEventHash))) invalid("headEventHash");
  if (!Number.isSafeInteger(record.clockHighWater) || Number(record.clockHighWater) < sequence) invalid("clockHighWater");
  if (typeof record.engineVersion !== "string" || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/u.test(record.engineVersion)) invalid("engineVersion");
  if (!Number.isSafeInteger(record.formatVersion) || Number(record.formatVersion) < 1) invalid("formatVersion");
  if (!Array.isArray(record.segments)) invalid("segments");
  const segments: StreamSegment[] = [];
  let next = 1;
  for (const [index, entry] of (record.segments as readonly unknown[]).entries()) {
    if (entry === null || typeof entry !== "object" || Array.isArray(entry) ||
      Object.keys(entry).sort().join("\u0000") !== SEGMENT_FIELDS.join("\u0000")) invalid(`segment ${index + 1} fields`);
    const segment = entry as Readonly<Record<string, unknown>>;
    if (typeof segment.name !== "string" || !SEGMENT_NAME_PATTERN.test(segment.name)) invalid(`segment ${index + 1} name`);
    // Rollover allocates by array position. A different ordinal could make the next
    // fresh segment overwrite a file this manifest already commits. Imported JSON
    // segments use the same ordinal sequence, retaining only their extension.
    if (segment.name !== segmentName(index + 1, String(segment.name).endsWith(".ndjson") ? "ndjson" : "json")) invalid(`segment ${index + 1} ordinal`);
    if (segment.firstSequence !== next || !Number.isSafeInteger(segment.lastSequence) || Number(segment.lastSequence) < next) invalid(`segment ${index + 1} sequence range`);
    if (!Number.isSafeInteger(segment.bytes) || Number(segment.bytes) < 1 || Number(segment.bytes) > AKASHA_SEGMENT_BYTES_MAXIMUM) invalid(`segment ${index + 1} bytes`);
    if (typeof segment.sha256 !== "string" || !/^[a-f0-9]{64}$/u.test(segment.sha256)) invalid(`segment ${index + 1} sha256`);
    segments.push(Object.freeze({
      name: String(segment.name),
      firstSequence: next,
      lastSequence: Number(segment.lastSequence),
      bytes: Number(segment.bytes),
      sha256: String(segment.sha256),
    }));
    next = Number(segment.lastSequence) + 1;
  }
  if (next - 1 !== sequence) invalid("segments do not end at the stream sequence");
  if (new Set(segments.map((segment) => segment.name)).size !== segments.length) invalid("segment names repeat");
  return Object.freeze({
    schemaVersion: STREAM_MANIFEST_SCHEMA_VERSION,
    streamId: String(record.streamId),
    deviceId,
    displayName: String(record.displayName),
    identityScheme: record.identityScheme as StreamIdentityScheme,
    sequence,
    headEventHash: record.headEventHash as string | null,
    clockHighWater: Number(record.clockHighWater),
    segments: Object.freeze(segments),
    engineVersion: String(record.engineVersion),
    formatVersion: Number(record.formatVersion),
  });
}

export type ReadBytes = (path: string) => Promise<Buffer>;

class AkashaFileShapeError extends Error {}

// TCRN-CROSS-INC-396: an internal file is a regular file that no other name leads to. No link at
// all is not a second name: the file's name went away while this reader held it, because another
// writer's atomic replacement (a finished temporary file renamed over the name, atomic-file.ts)
// or a removal landed between the reader's lookup of the name and its stat. A replaced file is
// never written in place, so what the reader holds is still one whole earlier version. A second
// hard link, a symbolic link and a file that is not regular still fail closed.
function isUnsharedRegularFile(info: Awaited<ReturnType<typeof lstat>>): boolean {
  return info.isFile() && !info.isSymbolicLink() && info.nlink <= 1;
}

// Reads through a handle opened without following a symbolic link, whose own stat decides the
// shape. When a replacement lands after the open, the handle still reads the whole file it opened,
// so the read returns the version from before the replacement.
async function readWithoutFollowingLink(path: string): Promise<Buffer> {
  let handle;
  try {
    const before = process.platform === "win32" ? await lstat(path) : null;
    if (before !== null && !isUnsharedRegularFile(before)) throw new AkashaFileShapeError();
    handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
    const info = await handle.stat();
    if (!isUnsharedRegularFile(info)) throw new AkashaFileShapeError();
    if (before !== null) {
      const after = await lstat(path);
      if (!isUnsharedRegularFile(after) ||
          !((before.dev === info.dev && before.ino === info.ino) || (after.dev === info.dev && after.ino === info.ino))) {
        throw new AkashaFileShapeError();
      }
    }
    return await handle.readFile();
  } catch (error) {
    if ((error as { code?: string }).code === "ELOOP") throw new AkashaFileShapeError();
    throw error;
  } finally {
    await handle?.close();
  }
}

// The name is checked with lstat before the read opens it. A replacement that lands between the
// two is read as the new version; one that lands inside the lstat shows the old file with no link
// left, and the read judges the file the name leads to by then.
async function readInternalFile(
  path: string,
  readFile: ReadBytes,
  rejectShape: (message: string) => never,
): Promise<Buffer> {
  const info = await lstat(path);
  if (!isUnsharedRegularFile(info)) rejectShape("must be a single-link regular file");
  try {
    return await readFile(path);
  } catch (error) {
    if (error instanceof AkashaFileShapeError || (error as { code?: string }).code === "ELOOP") {
      rejectShape("must be a single-link regular file");
    }
    throw error;
  }
}

const defaultReadBytes: ReadBytes = readWithoutFollowingLink;

export interface StreamReadOptions {
  /** A digest-bound source manifest from a consolidation index, for an immutable archive. */
  readonly archivedManifest?: LibraryManifest;
  // Test seam: how file bytes are read (a sync client's placeholder can block this).
  readonly readFile?: ReadBytes;
}

/** The device directories under akasha/, sorted. Temporary and foreign entries are skipped. */
export async function listStreamDevices(libraryRoot: string): Promise<readonly string[]> {
  let entries;
  try {
    entries = await readdir(join(libraryRoot, DIRECTORY.events), { withFileTypes: true });
  } catch (error) {
    if ((error as { code?: string }).code === "ENOENT") return [];
    throw error;
  }
  return entries
    .filter((entry) => entry.isDirectory() && !isAtomicTemporaryName(entry.name) && isDeviceId(entry.name))
    .map((entry) => entry.name)
    .sort();
}

/**
 * A device's stream manifest, or null when its directory holds none yet. A manifest is the
 * commit point, so a stream without one has no committed events; a manifest that exists but
 * does not validate fails closed.
 */
export async function readStreamManifest(libraryRoot: string, deviceId: string, options: StreamReadOptions = {}): Promise<StreamManifest | null> {
  const file = `${DIRECTORY.events}/${deviceId}/${STREAM_MANIFEST_FILE}`;
  const path = join(streamDirectory(libraryRoot, deviceId), STREAM_MANIFEST_FILE);
  const invalid = (message: string): never => fail("AKASHA_STREAM_MANIFEST_INVALID", `${file}: ${message}`, { deviceId, file });
  let bytes: Buffer;
  try {
    bytes = await observeMetadataRead(() => readInternalFile(path, options.readFile ?? defaultReadBytes, invalid));
  } catch (error) {
    if ((error as { code?: string }).code === "ENOENT") return null;
    throw error;
  }
  observeMetadataBytes(bytes.length);
  const manifest = observeAuthorityWork("metadata", () => {
    let parsed: JsonValue;
    try {
      parsed = assertCanonicalJson(bytes.toString("utf8"));
    } catch {
      return invalid("is not canonical JSON");
    }
    // TCRN-CROSS-STORY-471 R1: judge the version before the remaining shape.
    if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
      assertLibrarySupported({ formatVersion: (parsed as Readonly<Record<string, unknown>>).formatVersion }, {
        engineVersion: FRAMEWORK_VERSION,
        where: `stream ${DIRECTORY.events}/${deviceId}`,
        details: { deviceId },
      });
    }
    return validateStreamManifest(parsed, deviceId);
  });
  await assertDerivedStreamIdentity(libraryRoot, manifest, options.archivedManifest);
  return manifest;
}

async function assertDerivedStreamIdentity(libraryRoot: string, manifest: StreamManifest, archivedManifest?: LibraryManifest): Promise<LibraryManifest | undefined> {
  if (manifest.identityScheme === "legacy") return;
  const libraryManifest = archivedManifest ?? (await openLibrary(libraryRoot)).manifest;
  const expected = deriveStreamId(libraryManifest.libraryId, manifest.deviceId);
  if (manifest.streamId !== expected) {
    const file = `${DIRECTORY.events}/${manifest.deviceId}/${STREAM_MANIFEST_FILE}`;
    fail("AKASHA_STREAM_MANIFEST_INVALID", `${file}: streamId does not match its library and device identity`, {
      deviceId: manifest.deviceId,
      file,
      streamId: manifest.streamId,
    });
  }
  return libraryManifest;
}

function validateSegmentEvent(value: unknown, manifest: StreamManifest, segment: StreamSegment, index: number): EventRecord {
  const sequence = segment.firstSequence + index;
  const where = { deviceId: manifest.deviceId, streamId: manifest.streamId, segment: segment.name, sequence: String(sequence) };
  const invalid = (message: string): never => fail("AKASHA_SEGMENT_CORRUPT", `${segment.name} event ${sequence} ${message}`, where);
  if (value === null || typeof value !== "object" || Array.isArray(value)) invalid("is not a record");
  const record = value as Readonly<Record<string, unknown>>;
  const schemaVersion = record.schemaVersion;
  if (!isEventSchemaVersion(schemaVersion)) invalid("has an unknown schemaVersion");
  const eventSchemaVersion = schemaVersion as EventRecord["schemaVersion"];
  const fields = [...eventRecordFields(eventSchemaVersion)].sort().join("\u0000");
  if (Object.keys(record).sort().join("\u0000") !== fields) invalid("does not have the exact event fields");
  if (typeof record.payloadHash !== "string" || !/^[a-f0-9]{64}$/u.test(record.payloadHash) ||
    typeof record.eventHash !== "string" || !/^[a-f0-9]{64}$/u.test(record.eventHash)) invalid("has malformed hashes");
  try {
    createEvent(eventInputOf(record as unknown as EventRecord), eventSchemaVersion);
  } catch (error) {
    if ((error as { reasonCode?: string }).reasonCode !== "EVENT_CHAIN_CORRUPT") invalid("has a malformed event shape");
  }
  return value as EventRecord;
}

function parseSegment(manifest: StreamManifest, segment: StreamSegment, bytes: Buffer): EventRecord[] {
  const where = { deviceId: manifest.deviceId, streamId: manifest.streamId, segment: segment.name };
  const text = bytes.toString("utf8");
  let values: unknown[];
  if (segment.name.endsWith(".ndjson")) {
    if (!text.endsWith("\n") || text.endsWith("\n\n")) fail("AKASHA_SEGMENT_CORRUPT", `${segment.name} is not canonical NDJSON`, where);
    values = text.split("\n").slice(0, -1).map((line, index) => {
      let value: JsonValue;
      try {
        value = assertCanonicalJson(`${line}\n`);
      } catch {
        return fail("AKASHA_SEGMENT_CORRUPT", `${segment.name} line ${index + 1} is not canonical JSON`, { ...where, sequence: String(segment.firstSequence + index) });
      }
      return validateSegmentEvent(value, manifest, segment, index);
    });
  } else {
    let parsed: JsonValue;
    try {
      parsed = assertCanonicalJson(text);
    } catch {
      fail("AKASHA_SEGMENT_CORRUPT", `${segment.name} is not a canonical JSON array`, where);
    }
    if (!Array.isArray(parsed)) fail("AKASHA_SEGMENT_CORRUPT", `${segment.name} is not an event array`, where);
    values = parsed.map((value, index) => validateSegmentEvent(value, manifest, segment, index));
  }
  if (values.length !== segment.lastSequence - segment.firstSequence + 1) {
    fail("AKASHA_SEGMENT_CORRUPT", `${segment.name} holds ${values.length} events, its manifest says ${segment.lastSequence - segment.firstSequence + 1}`, where);
  }
  return values as EventRecord[];
}

/** Read one segment's committed bytes: exactly the recorded length, which must hash as recorded. */
async function readSegmentBytes(libraryRoot: string, manifest: StreamManifest, segment: StreamSegment, readFile: ReadBytes, scope: "live" | "archive", prepared?: Buffer): Promise<{ readonly bytes: Buffer; readonly digestMatches: boolean }> {
  // A replay checkpoint is derived state, not an authenticated receipt of a
  // prior source verification. A checksum or serialized generation binding in
  // that cache cannot authorize skipping these bytes (STORY-648).
  const where = { deviceId: manifest.deviceId, streamId: manifest.streamId, segment: segment.name };
  let content: Buffer;
  try {
    const file = `${DIRECTORY.events}/${manifest.deviceId}/${segment.name}`;
    content = prepared ?? await readInternalFile(
      join(streamDirectory(libraryRoot, manifest.deviceId), segment.name),
      readFile,
      (message) => fail("AKASHA_SEGMENT_CORRUPT", `${segment.name} ${message}`, { deviceId: manifest.deviceId, streamId: manifest.streamId, segment: segment.name, file }),
    );
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "ENOENT") fail("AKASHA_SEGMENT_CORRUPT", `${segment.name} is missing`, where);
    if (code === "EISDIR") fail("AKASHA_SEGMENT_CORRUPT", `${segment.name} is not a file`, where);
    throw error;
  }
  if (prepared === undefined) observeEventRead(content.length, manifest.streamId, scope);
  if (content.length < segment.bytes) fail("AKASHA_SEGMENT_CORRUPT", `${segment.name} is shorter than its manifest records`, where);
  const committed = content.subarray(0, segment.bytes);
  return { bytes: committed, digestMatches: observeAuthorityWork("segmentHash", () => sha256(committed) === segment.sha256) };
}

/**
 * Every committed event of one stream, validated link by link: identity, sequence, rising
 * clock, hashes and priorHash, ending at the manifest's head. A break fails closed with the
 * device, stream and sequence where the stream stops being provable.
 */
export async function readStreamEvents(libraryRoot: string, manifest: StreamManifest, options: StreamReadOptions = {}): Promise<readonly EventRecord[]> {
  const libraryManifest = await assertDerivedStreamIdentity(libraryRoot, manifest, options.archivedManifest);
  const readFile = options.readFile ?? defaultReadBytes;
  const events: EventRecord[] = [];
  let mismatched: StreamSegment | null = null;
  // This manifest was already read for stream identity. Ordinary streams have
  // no verification scope, so they need neither its module nor its callbacks.
  const verifier = readFile === defaultReadBytes && (process.platform === "linux" || manifest.identityScheme === "legacy" || options.archivedManifest !== undefined || libraryManifest?.consolidation !== undefined)
    ? await import("./source-verification.js") : undefined;
  const verification = verifier?.verifiedStreamSegments(libraryRoot, manifest, options.archivedManifest);
  const prepared = verification === null || verification === undefined ? null : await verification;
  let reused: Set<string> | undefined;
  for (const segment of manifest.segments) {
    const verified = prepared?.get(segment.name);
    if (verified?.events !== undefined) {
      events.push(...verified.events);
      reused ??= new Set<string>();
      reused.add(segment.name);
      continue;
    }
    const { bytes, digestMatches } = await readSegmentBytes(libraryRoot, manifest, segment, readFile, options.archivedManifest === undefined ? "live" : "archive", verified?.bytes);
    if (!digestMatches && mismatched === null) mismatched = segment;
    events.push(...observeAuthorityWork("eventValidation", () => parseSegment(manifest, segment, bytes)));
  }
  // A segment that no longer hashes as recorded is still read, so a change made in place is
  // reported where the stream stops being provable (TCRN-CROSS-STORY-467 AC3); a digest that
  // is wrong while every event checks out is reported against the segment.
  const found = observeAuthorityWork("eventValidation", () => {
    for (const segment of manifest.segments) {
      const prior = events[segment.firstSequence - 2];
      const first = events[segment.firstSequence - 1];
      const expected = {
        streamId: manifest.streamId,
        eventId: (sequence: number) => streamEventId(manifest, sequence),
        ...(manifest.identityScheme === "einzbern" ? { deviceId: manifest.deviceId } : {}),
        firstSequence: segment.firstSequence,
        priorHash: prior?.eventHash ?? null,
        priorClock: prior === undefined ? 0 : eventClock(prior),
      };
      // The local record binds every event inside a reused segment. Its link to
      // the preceding segment is still checked against this read's actual head.
      if (reused?.has(segment.name) === true && first?.priorHash === expected.priorHash
        && eventClock(first) > expected.priorClock) continue;
      const broken = findStreamChainBreak(events.slice(segment.firstSequence - 1, segment.lastSequence), expected);
      if (broken !== null) return broken;
    }
    return null;
  });
  if (found !== null) {
    const holding = manifest.segments.find((segment) => segment.firstSequence <= found.sequence && found.sequence <= segment.lastSequence);
    fail("AKASHA_EVENT_CORRUPT", `stream ${manifest.streamId} of device ${manifest.deviceId} breaks at sequence ${found.sequence} (${found.kind})`, {
      deviceId: manifest.deviceId,
      streamId: manifest.streamId,
      sequence: String(found.sequence),
      eventId: found.eventId,
      break: found.kind,
      ...(holding === undefined ? {} : { segment: holding.name }),
    });
  }
  if (mismatched !== null) {
    fail("AKASHA_SEGMENT_CORRUPT", `${mismatched.name} does not hash as its manifest records`, { deviceId: manifest.deviceId, streamId: manifest.streamId, segment: mismatched.name });
  }
  const head = events.at(-1);
  if ((head?.eventHash ?? null) !== manifest.headEventHash || (head !== undefined && eventClock(head) !== manifest.clockHighWater)) {
    fail("AKASHA_EVENT_CORRUPT", `stream ${manifest.streamId} of device ${manifest.deviceId} does not end at its manifest's head`, {
      deviceId: manifest.deviceId,
      streamId: manifest.streamId,
      sequence: String(manifest.sequence),
      break: "head",
    });
  }
  const recording = verifier?.recordVerifiedStreamEvents(libraryRoot, manifest, events);
  if (recording !== undefined) await recording;
  return events;
}

export interface DeviceRetirement {
  readonly libraryId: string;
  readonly deviceId: string;
  readonly manifestDigest: string;
  readonly actor: string;
  readonly evidenceRef: string;
  readonly retiredAt: string;
  readonly writeAccessRevoked: true;
}

function retirementPaths(root: string, deviceId: string): string[] {
  return [join(streamDirectory(root, deviceId), "retirement.json"), join(root, `retired-${deviceId}.json`)];
}

function invalidRetirement(): never {
  return fail("AKASHA_INPUT_INVALID", "invalid or incomplete device retirement evidence");
}

function validateRetirement(library: Library, deviceId: string, manifest: StreamManifest | null, proof: DeviceRetirement): void {
  if (!manifest || !proof || proof.libraryId !== library.manifest.libraryId || proof.deviceId !== deviceId ||
      proof.manifestDigest !== sha256(Buffer.from(canonicalJson(manifest))) || proof.writeAccessRevoked !== true ||
      typeof proof.actor !== "string" || !proof.actor.trim() || typeof proof.evidenceRef !== "string" ||
      !proof.evidenceRef.trim() || typeof proof.retiredAt !== "string" || !Number.isFinite(Date.parse(proof.retiredAt))) {
    invalidRetirement();
  }
}

async function retirementCopies(root: string, deviceId: string): Promise<(string | null)[]> {
  return Promise.all(retirementPaths(root, deviceId).map(async path => {
    try {
      return (await readInternalFile(path, defaultReadBytes, invalidRetirement)).toString("utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }));
}

// The operator must stop all writers and verify revocation outside this library.
// A partial commit fences the writer immediately. Retry with the identical receipt.
export async function retireStreamDevice(
  library: Library,
  receipt: DeviceRetirement,
  verifyRevocation: (receipt: DeviceRetirement) => Promise<boolean>,
  options: { readonly home?: string } = {},
): Promise<void> {
  const proof = Object.freeze({ ...receipt });
  const { deviceId } = proof;
  if (!isDeviceId(deviceId)) invalidRetirement();
  await withLibraryWriteLock(library, async () => {
    const current = await openLibrary(library.root);
    const writes = await streamWrites(current.root, streamDirectory(current.root, deviceId));
    const manifest = await readStreamManifest(current.root, deviceId);
    validateRetirement(current, deviceId, manifest, proof);
    if (!manifest || (await libraryWriter(current.root, current.manifest.libraryId, options.home)).device?.deviceId === deviceId) invalidRetirement();
    await readStreamEvents(current.root, manifest);
    const bytes = canonicalJson(proof);
    const copies = await retirementCopies(current.root, deviceId);
    if (copies.some(copy => copy !== null && copy !== bytes) || await verifyRevocation(proof) !== true) invalidRetirement();
    validateRetirement(current, deviceId, await readStreamManifest(current.root, deviceId), proof);
    if (proof.evidenceRef.startsWith("isolated-copy/") && !await verifyIsolatedReceipt(current.root, proof)) invalidRetirement();
    for (const [index, path] of retirementPaths(current.root, deviceId).entries()) {
      if (copies[index] === null) await writes.replace(path, bytes);
    }
  }, options);
}

async function activeWriters(library: Library, self: string | null): Promise<DeviceEngine[]> {
  const active: DeviceEngine[] = [];
  const devices = await readStreamDevices(library.root);
  const pending = new Set((await readdir(library.root)).filter(name => /^retired-.*[.]json$/u.test(name)));
  for (const device of devices) {
    const { deviceId } = device;
    const [marker, audit] = await retirementCopies(library.root, deviceId);
    if (marker === null && audit === null) {
      active.push(device);
      continue;
    }
    if (!marker || marker !== audit || self === deviceId) invalidRetirement();
    const proof = assertCanonicalJson(marker) as unknown as DeviceRetirement;
    const manifest = await readStreamManifest(library.root, deviceId);
    validateRetirement(library, deviceId, manifest, proof);
    if (proof.evidenceRef.startsWith("isolated-copy/") && !await verifyIsolatedReceipt(library.root, proof)) invalidRetirement();
    if (!manifest) invalidRetirement();
    await readStreamEvents(library.root, manifest);
    pending.delete(`retired-${deviceId}.json`);
  }
  if (pending.size) invalidRetirement();
  return active;
}

/**
 * Every device a library knows, from its akasha/ directories, with the engine version its stream
 * manifest records; a directory without a committed manifest is a device whose version is unknown
 * (TCRN-CROSS-STORY-471 R4). Nothing is written.
 */
export async function readStreamDevices(libraryRoot: string, options: StreamReadOptions = {}): Promise<readonly DeviceEngine[]> {
  const devices: DeviceEngine[] = [];
  for (const deviceId of await listStreamDevices(libraryRoot)) {
    const manifest = await readStreamManifest(libraryRoot, deviceId, options);
    devices.push({ deviceId, displayName: manifest?.displayName ?? null, engineVersion: manifest?.engineVersion ?? null });
  }
  return devices;
}

/**
 * Whether every device of the library runs an engine that may meet the target format, judged for
 * this engine as the writer (format-version.ts upgradeReadiness). A write that would raise the
 * library's format calls this and assertUpgradeReady before it writes (TCRN-CROSS-STORY-471 R4).
 */
export async function libraryUpgradeReadiness(library: Library, options: { readonly targetFormat?: number; readonly home?: string } = {}): Promise<UpgradeReadiness> {
  const { device: self } = await libraryWriter(library.root, library.manifest.libraryId, options.home);
  return upgradeReadiness({
    formatVersion: library.manifest.formatVersion,
    minEngineVersion: library.manifest.minEngineVersion,
    devices: await activeWriters(library, self?.deviceId ?? null),
  }, {
    engineVersion: FRAMEWORK_VERSION,
    selfDeviceId: self?.deviceId ?? null,
    ...(options.targetFormat === undefined ? {} : { targetFormat: options.targetFormat }),
  });
}

/** The largest clock any stream manifest on this machine records: the next event's clock is one above it. */
export async function clockHighWater(libraryRoot: string, options: StreamReadOptions = {}): Promise<number> {
  let highest = 0;
  for (const deviceId of await listStreamDevices(libraryRoot)) {
    const manifest = await readStreamManifest(libraryRoot, deviceId, options);
    if (manifest !== null && manifest.clockHighWater > highest) highest = manifest.clockHighWater;
  }
  return highest;
}

/**
 * Run `operation` while holding this machine's write lock of the library. TCRN-CROSS-SUB-480: the
 * options go to the lock as given, so a caller's timeoutMs bounds the wait and its command is what the
 * lock file records the holder runs.
 */
export async function withLibraryWriteLock<T>(library: Library, operation: () => Promise<T>, options: FileLockOptions & { readonly home?: string } = {}): Promise<T> {
  const { home } = await libraryWriter(library.root, library.manifest.libraryId, options.home);
  const path = lockPath(library.manifest.libraryId, home);
  await ensureDeviceDirectory(dirname(path));
  return withFileLock(path, async () => {
    const held = { path, active: true };
    try { return await heldLock.run(held, operation); }
    finally { held.active = false; }
  }, options);
}

const heldLock = new AsyncLocalStorage<{ path: string; active: boolean }>();

export interface AppendOptions {
  // Workspace writes use local identity even without an isolated binding.
  readonly workspaceWriter?: boolean;
  readonly home?: string;
  // storage.segmentBytes: a segment that would grow past this is closed and a new one begun.
  readonly segmentBytes?: number;
  // Test seam: a simulated process death after the segment bytes are durable and before the
  // stream manifest is replaced.
  readonly crashAt?: "after-segment-write";
}

export interface StreamOwner {
  readonly deviceId: string;
  readonly displayName: string;
}

/** A stream's manifest before its first event. */
export function emptyStreamManifest(library: Library, device: StreamOwner): StreamManifest {
  return Object.freeze({
    schemaVersion: STREAM_MANIFEST_SCHEMA_VERSION,
    streamId: deriveStreamId(library.manifest.libraryId, device.deviceId),
    deviceId: device.deviceId,
    displayName: device.displayName,
    identityScheme: "einzbern",
    sequence: 0,
    headEventHash: null,
    clockHighWater: 0,
    segments: Object.freeze([]),
    engineVersion: FRAMEWORK_VERSION,
    formatVersion: Math.max(3, library.manifest.formatVersion),
  });
}

/**
 * Build the next events of a stream from drafts: consecutive sequences after the stream's head,
 * and clocks rising from one above `clockBase` (the largest clock seen on this machine). Pure.
 */
export function buildStreamEvents(manifest: StreamManifest, drafts: readonly EventDraft[], clockBase: number): readonly EventRecord[] {
  const events: EventRecord[] = [];
  let clock = Math.max(clockBase, manifest.clockHighWater);
  let priorHash = manifest.headEventHash;
  for (const [index, draft] of drafts.entries()) {
    const sequence = manifest.sequence + index + 1;
    clock += 1;
    const event = createEvent({
      id: streamEventId(manifest, sequence),
      streamId: manifest.streamId,
      sequence,
      clock,
      deviceId: manifest.deviceId,
      occurredAt: draft.occurredAt,
      priorHash,
      payload: draft.payload,
    }, EVENT_SCHEMA_VERSION);
    events.push(event);
    priorHash = event.eventHash;
  }
  return events;
}

function streamWrites(root: string, directory: string): Promise<StreamWrites> {
  return bindStreamWrites(root, directory, () => fail("AKASHA_INPUT_INVALID", "stream write target is unsafe or changed"));
}

type StreamWrites = Awaited<ReturnType<typeof bindStreamWrites>>;

async function durableWrite(writes: StreamWrites, path: string, bytes: string, flags: "a" | "w" | "wx"): Promise<void> {
  const handle = await writes.segment(path, flags);
  try {
    await handle.writeFile(bytes, "utf8");
    await handle.sync();
  } finally {
    await handle.close();
  }
}

async function truncateTo(writes: StreamWrites, path: string, length: number): Promise<void> {
  const handle = await writes.segment(path, "r+");
  try {
    const size = (await handle.stat()).size;
    if (size < length) fail("AKASHA_SEGMENT_CORRUPT", `${path} is shorter than its manifest records`);
    if (size > length) {
      await handle.truncate(length);
      await handle.sync();
    }
  } finally {
    await handle.close();
  }
}

function targetsProjects(event: EventRecord): boolean {
  const payload = event.payload as { operation?: string; record?: { decisionMetadata?: readonly { targetProjects?: unknown }[] } } | null;
  const metadata = payload?.record?.decisionMetadata;
  return payload?.operation === "minutes.recorded" && Array.isArray(metadata) && metadata.some(entry => entry?.targetProjects !== undefined);
}

/**
 * Append already-built events to this device's stream and commit them by replacing the stream
 * manifest. The caller holds the library write lock and passes the manifest it read under it.
 * Bytes past the manifest's last committed length (a crashed writer's tail) are cut off first.
 */
export async function appendStreamEvents(
  library: Library,
  manifest: StreamManifest,
  events: readonly EventRecord[],
  options: AppendOptions = {},
): Promise<StreamManifest> {
  return (await appendStreamEventsWithFloor(library, manifest, events, options)).stream;
}

// A synced stream can precede its root. Report the root floor used for this write.
export async function appendStreamEventsWithFloor(
  library: Library,
  manifest: StreamManifest,
  events: readonly EventRecord[],
  options: AppendOptions = {},
): Promise<{ stream: StreamManifest; minEngineVersion: string }> {
  if (events.length === 0) fail("AKASHA_INPUT_INVALID", "an append carries at least one event");
  // Direct callers must receive the same pre-write admission as manifest readers.
  manifest = validateStreamManifest(manifest, manifest.deviceId);
  let intent: { path: string; enroll: boolean; device: DeviceIdentity } | undefined;
  if (options.workspaceWriter || process.env.EINZBERN_LIBRARY_WRITER !== undefined) {
    library = await openLibrary(library.root);
    const { root, manifest: { libraryId } } = library;
    const { home, device, enroll } = await libraryWriter(root, libraryId);
    if (!device || device.deviceId !== manifest.deviceId) fail("AKASHA_INPUT_INVALID", "bound writer differs from stream");
    const held = heldLock.getStore();
    if (!held?.active) return withLibraryWriteLock(library, () => appendStreamEventsWithFloor(library, manifest, events, options), options);
    if (held.path !== lockPath(libraryId, home)) fail("AKASHA_INPUT_INVALID", "wrong library writer lock");
    await requireLibraryWriter(root, libraryId, [], true);
    const current = await readStreamManifest(root, device.deviceId);
    if (canonicalJson(current ?? emptyStreamManifest(library, device)) !== canonicalJson(manifest)) {
      fail("AKASHA_INPUT_INVALID", "stale or foreign stream manifest");
    }
    if (!current || current.sequence === 0) {
      intent = { path: await pendingPath(root, libraryId, home, device.deviceId), enroll, device };
    }
  }
  if ((await retirementCopies(library.root, manifest.deviceId)).some(copy => copy !== null)) {
    fail("AKASHA_INPUT_INVALID", "retired device must reconnect with a new identity");
  }
  const segmentBytes = options.segmentBytes ?? AKASHA_SEGMENT_BYTES_DEFAULT;
  const directory = streamDirectory(library.root, manifest.deviceId);
  const found = findStreamChainBreak(events, {
    streamId: manifest.streamId,
    eventId: (sequence) => streamEventId(manifest, sequence),
    deviceId: manifest.deviceId,
    firstSequence: manifest.sequence + 1,
    priorHash: manifest.headEventHash,
    priorClock: manifest.clockHighWater,
  });
  if (found !== null) fail("AKASHA_INPUT_INVALID", `event at sequence ${found.sequence} does not continue the stream (${found.kind})`);
  // Refresh a potentially stale root before upgrade. Archived streams can have
  // an embedded manifest only, but a targeted write always requires a live root.
  const targeted = events.some(targetsProjects);
  if (targeted || library.manifest.formatVersion < 4) library = await openLibrary(library.root);
  // A 5.10.0 reader skips targeted decisions. Fence both a fresh open and a writer
  // holding an old Library handle before touching segment bytes. Interrupted upgrades
  // leave the old event head readable by this engine and can be retried under the lock.
  const upgrade = library.manifest.formatVersion < 4 && targeted;
  if (upgrade) {
    assertUpgradeReady(await libraryUpgradeReadiness(library, options));
    const upgraded = { ...library.manifest, formatVersion: LIBRARY_FORMAT_VERSION, minEngineVersion: FRAMEWORK_VERSION };
    library = { ...library, manifest: upgraded };
  }
  const raiseStream = library.manifest.formatVersion >= 4 && manifest.formatVersion < 4;
  if (raiseStream) {
    manifest = { ...manifest, formatVersion: library.manifest.formatVersion, engineVersion: FRAMEWORK_VERSION };
  }
  const segments = [...manifest.segments];
  const last = segments.at(-1);
  // The active segment: the last one, if it is NDJSON and has room; otherwise a new one. Bytes a
  // crashed writer left after the committed length are cut off before anything is appended.
  let active: StreamSegment | null = last !== undefined && last.name.endsWith(".ndjson") && last.bytes < segmentBytes ? last : null;
  const tail = active;
  const appended = new Map<string, string>();
  const fresh = new Set<string>();
  for (const event of events) {
    const line = canonicalJson(event);
    const lineBytes = Buffer.byteLength(line, "utf8");
    if (active === null || (active.bytes > 0 && active.bytes + lineBytes > segmentBytes)) {
      active = { name: segmentName(segments.length + 1), firstSequence: event.sequence, lastSequence: event.sequence - 1, bytes: 0, sha256: "" };
      segments.push(active);
      fresh.add(active.name);
    }
    appended.set(active.name, `${appended.get(active.name) ?? ""}${line}`);
    active = { ...active, lastSequence: event.sequence, bytes: active.bytes + lineBytes };
    segments[segments.length - 1] = active;
  }
  const head = events.at(-1) as EventRecord;
  const nextManifest = (committed: StreamSegment[]): StreamManifest => Object.freeze({
    ...manifest,
    sequence: head.sequence,
    headEventHash: head.eventHash,
    clockHighWater: eventClock(head),
    segments: Object.freeze(committed),
    engineVersion: FRAMEWORK_VERSION,
    formatVersion: Math.max(3, manifest.formatVersion, library.manifest.formatVersion),
  });
  const writes = await streamWrites(library.root, directory);
  const first = intent ? await prepareFirstWrite(intent.path, directory, intent.enroll, canonicalJson(nextManifest(
    segments.map(segment => ({ ...segment, sha256: sha256(Buffer.from(appended.get(segment.name)!)) })),
  )), appended, targeted ? {
    root: library.root,
    libraryManifest: canonicalJson(library.manifest),
    streamManifest: canonicalJson(emptyStreamManifest(library, intent.device)),
  } : undefined) : undefined;
  // Reserve the directory after checking the intent. Losing the intent after
  // the root rename must never look like a fresh enrollment.
  await writes.reserve();
  if (upgrade) await writes.replace(join(library.root, LIBRARY_FILES.manifest), canonicalJson(library.manifest));
  // Even on an already upgraded root, an empty in-memory manifest does not
  // fence a reader that has received only this stream.
  if (raiseStream || (targeted && manifest.sequence === 0 && !first?.floorPublished)) {
    await writes.replace(join(directory, STREAM_MANIFEST_FILE), canonicalJson(manifest));
  }
  if (tail !== null) await truncateTo(writes, join(directory, tail.name), tail.bytes);
  // A fresh segment is written whole (replacing any uncommitted file of that name); the
  // active one is appended to.
  for (const [name, bytes] of appended) {
    if (first?.complete.has(name)) continue;
    await durableWrite(writes, join(directory, name), bytes, first ? "wx" : fresh.has(name) ? "w" : "a");
  }
  const committed: StreamSegment[] = [];
  for (const segment of segments) {
    if (!appended.has(segment.name)) {
      committed.push(segment);
      continue;
    }
    const bytes = (await readFileBytes(join(directory, segment.name))).subarray(0, segment.bytes);
    if (bytes.length !== segment.bytes) fail("AKASHA_SEGMENT_CORRUPT", `${segment.name} readback is short`);
    committed.push(Object.freeze({ ...segment, sha256: sha256(bytes) }));
  }
  if (options.crashAt === "after-segment-write") {
    fail("AKASHA_WRITE_INTERRUPTED", "interrupted after the segment write, before the manifest", { deviceId: manifest.deviceId });
  }
  const next = nextManifest(committed);
  const bytes = canonicalJson(validateStreamManifest(next, manifest.deviceId));
  await first?.verify(bytes);
  await writes.replace(join(directory, STREAM_MANIFEST_FILE), bytes);
  await writes.check();
  await first?.finish();
  return { stream: next, minEngineVersion: library.manifest.minEngineVersion };
}

/**
 * The whole write of drafts to this device's stream, under the library write lock: read every
 * stream manifest for the clock, build the events, append and commit.
 */
export async function appendToOwnStream(
  library: Library,
  device: Pick<DeviceIdentity, "deviceId" | "displayName">,
  drafts: readonly EventDraft[],
  options: AppendOptions & FileLockOptions = {},
): Promise<{ readonly manifest: StreamManifest; readonly events: readonly EventRecord[] }> {
  return withLibraryWriteLock(library, async () => {
    library = await openLibrary(library.root);
    const manifest = await readStreamManifest(library.root, device.deviceId) ?? emptyStreamManifest(library, device);
    const events = buildStreamEvents(manifest, drafts, await clockHighWater(library.root));
    return { manifest: await appendStreamEvents(library, manifest, events, options), events };
  }, options);
}

// Reading every stream may wait for a sync client to hydrate a placeholder.
// An omitted deadline leaves cancellation to the invoking process; it does not
// silently classify a slow but valid file as corrupt or incomplete.
export interface LibraryReadOptions extends StreamReadOptions {
  readonly timeoutMs?: number;
}

export interface StreamRead {
  readonly deviceId: string;
  // null: the device directory holds no manifest yet, so the stream has no committed events.
  readonly manifest: StreamManifest | null;
  readonly events: readonly EventRecord[];
}

export interface MergedEvent {
  readonly event: EventRecord;
  readonly deviceId: string;
  readonly streamId: string;
  readonly clock: number;
}

export interface LibraryRead {
  readonly consolidation?: { readonly index: ConsolidationIndex; readonly sources: readonly { readonly source: ConsolidationSource; readonly read: LibraryRead }[] };
  readonly streams: readonly StreamRead[];
  // Every committed event of every stream, in merge order: clock, then device id, then sequence.
  readonly events: readonly MergedEvent[];
  // Each device's stream sequence: the library's version is this vector, not one number.
  readonly versionVector: Readonly<Record<string, number>>;
}

function timed(readFile: ReadBytes, timeoutMs: number, deviceId: string): ReadBytes {
  return (path) => new Promise<Buffer>((resolveRead, rejectRead) => {
    const timer = setTimeout(() => {
      rejectRead(new AkashaError("AKASHA_READ_TIMEOUT", `reading ${path} did not finish in ${timeoutMs} ms`, {
        deviceId,
        file: path.split(/[\\/]/u).slice(-2).join("/"),
        timeoutMs: String(timeoutMs),
      }));
    }, timeoutMs);
    readFile(path).then((bytes) => {
      clearTimeout(timer);
      resolveRead(bytes);
    }, (error: unknown) => {
      clearTimeout(timer);
      rejectRead(error);
    });
  });
}

/** Merge order: clock, then device id, then sequence. The same streams merge the same way on every device. */
export function compareMergedEvents(left: MergedEvent, right: MergedEvent): number {
  return left.clock - right.clock ||
    (left.deviceId < right.deviceId ? -1 : left.deviceId > right.deviceId ? 1 : 0) ||
    left.event.sequence - right.event.sequence;
}

/**
 * Read and validate every stream of a library and merge their events. A structural failure in
 * any stream (a manifest, a segment digest, an event's identity, hash, priorHash or clock) fails
 * closed, naming the device, stream and sequence; whether events apply to the merged state is
 * the reducer's question, not this one.
 */
export async function readAllStreams(libraryRoot: string, options: LibraryReadOptions = {}): Promise<LibraryRead> {
  const readFile = options.readFile ?? defaultReadBytes;
  const timeoutMs = options.timeoutMs;
  const streams: StreamRead[] = [];
  const merged: MergedEvent[] = [];
  const versionVector: Record<string, number> = {};
  for (const deviceId of await listStreamDevices(libraryRoot)) {
    const reader = timeoutMs === undefined ? readFile : timed(readFile, timeoutMs, deviceId);
    const manifest = await readStreamManifest(libraryRoot, deviceId, { readFile: reader, ...(options.archivedManifest === undefined ? {} : { archivedManifest: options.archivedManifest }) });
    const events = manifest === null ? [] : await readStreamEvents(libraryRoot, manifest, { readFile: reader, ...(options.archivedManifest === undefined ? {} : { archivedManifest: options.archivedManifest }) });
    streams.push({ deviceId, manifest, events });
    if (manifest === null) continue;
    versionVector[deviceId] = manifest.sequence;
    for (const event of events) merged.push({ event, deviceId, streamId: manifest.streamId, clock: eventClock(event) });
  }
  merged.sort(compareMergedEvents);
  let consolidation: LibraryRead["consolidation"];
  if (await hasLibraryManifest(libraryRoot)) {
    const library = await openLibrary(libraryRoot);
    const index = await readConsolidationIndex(libraryRoot, library.manifest);
    if (index !== null) {
      const sources = [];
      for (const source of index.sources) {
        const read = await readAllStreams(join(libraryRoot, source.archive), { ...options, archivedManifest: source.manifest });
        if (JSON.stringify(read.versionVector) !== JSON.stringify(source.versionVector)) throw new Error("CONSOLIDATION_SOURCE_CHANGED: archive stream vector");
        sources.push({ source, read });
      }
      consolidation = { index, sources };
    }
  }
  return { streams, events: merged, versionVector: Object.freeze(versionVector), ...(consolidation === undefined ? {} : { consolidation }) };
}
