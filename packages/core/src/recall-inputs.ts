import type { RecallAuthority } from "./recall-authority.js";
import { hasInvolvedProject, involvedProjectsOf } from "./involved-projects.js";
import { RUNTIME_CAPACITY } from "../../../scripts/lib/runtime-capacity.mjs";
// SPDX-License-Identifier: Apache-2.0

// TCRN-CROSS-STORY-474 R1, R2 (MIN-227 D5, D7): what recall indexes and how a hit reads. The
// question a prompt asks is answered by intent: the Stories (and the historical Incidents that
// stood for a defect), the Initiatives and Epics above them, the minutes that decided something,
// and the knowledge cards. A Subtask is a step of a Story, not an intent of its own, and is not
// indexed; status does not matter, because a done Story is still the record of what was meant.
//
// A hit is one line a host can put in front of a prompt: kind and status, title, key, id and the
// titles above the record, so a reader knows where it sits without opening it. The lines of one
// answer are cut to the prompt's byte budget (injection.perPromptBytes) at whole lines.
//
// The CLI (TCRN-CROSS-STORY-474, recall) and the prompt hook (STORY-477) build their input here, so
// the two cannot index differently.
//
// TCRN-CROSS-STORY-476 R5 (MIN-227 D25): the cards come from two stores, the library's crest and
// this user's crest, and every card says which (scope "project" or "user") on its way to its hit,
// whose line marks a user card 「用户」. A user card is recalled in every project.

import type { JsonValue, ProjectReference, WorkRecord } from "../../protocol/src/index.js";
import { listKnowledgeMetadataFast } from "./knowledge-read.js";
import type { KnowledgeStatusFilter, KnowledgeStoreScope } from "./knowledge-core.js";
import { expansionsText } from "./knowledge-language.js";
import { decisionLedger, decisionsNamedIn, decisionsOfMinutes, minutesView, obsoleteDecisionHints } from "./minutes.js";
import type { DecisionLedger, DecisionStatusFilter, ObsoleteDecisionHint } from "./minutes.js";
import type { RecallCardRemoval, RecallHit, RecallInputs, RecallKnowledgeInput, RecallMinutesInput, RecallScope, RecallWorkInput } from "./recall.js";
import { recall, recallDocuments, RECALL_INDEXED_WORK_KINDS } from "./recall.js";
import { storyFields } from "./story-fields.js";
import { workContent } from "./work-content.js";
import { decidedInOf } from "./work-relations.js";
import type { WorkspaceState } from "./workspace.js";

/** The longest a hit line gets, in UTF-8 bytes; a longer one is cut at a code point with an ellipsis. */
export const RECALL_LINE_MAX_BYTES = RUNTIME_CAPACITY.bufferBytes;
// Declared ancestry is complete; the seen set below rejects cycles without a depth ceiling.

export interface RecallInputOptions {
  readonly projectId?: string;
  readonly scopeExcerptBytes?: number;
  readonly metadataOnly?: boolean;
  // TCRN-CROSS-SUB-426 R17 续作修订三 (C-R18-1; MIN-239 D6; STORY-514 R4): which decisions of each
  // minutes record recall indexes, as minutes-list reads them. Left out, the valid ones; "obsolete" the
  // obsolete ones alone and "all" every one, which only a recall asked for them gives (the recall verb's
  // --status obsolete or all). The prompt hook leaves it out.
  readonly decisions?: DecisionStatusFilter;
}

export function recallMetadataOnly(settings: WorkspaceState["settings"]): boolean {
  return settings.some(setting =>
    setting.key === "retrieval.metadataOnly" &&
    (setting.projectId ?? null) === null &&
    setting.value === "true");
}

function displayTitle(record: Pick<WorkRecord, "title" | "externalKey">): string {
  return typeof record.title === "string" && record.title.length > 0 ? record.title : record.externalKey;
}

/**
 * The titles above a work record, nearest first: a Story's Epic, then its Initiative; an Incident
 * walks its parentId the same way. The walk stops at the root, at a missing parent, or at a cycle.
 */
export function workParentChain(work: ReadonlyMap<string, WorkRecord>, record: WorkRecord): readonly string[] {
  const chain: string[] = [];
  const seen = new Set<string>([record.id]);
  let parentId = record.parentId;
  while (parentId !== null && !seen.has(parentId)) {
    const parent = work.get(parentId);
    if (parent === undefined) break;
    seen.add(parent.id);
    chain.push(displayTitle(parent));
    parentId = parent.parentId;
  }
  return chain;
}

/**
 * A card read from a store's knowledge-list record, labelled with the store it came from.
 * TCRN-CROSS-SUB-426 R17 续作修订三 (STORY-514 AC1): a removed card -- a record whose status is
 * "removed", which only a read asked for removed cards gives -- keeps its removal as the list gave it.
 */
export function recallCardFromRecord(record: Readonly<Record<string, unknown>>, scope: RecallScope): RecallKnowledgeInput {
  const references = Array.isArray(record["sourceReferences"])
    ? (record["sourceReferences"] as readonly unknown[]).filter((entry): entry is string => typeof entry === "string")
    : [];
  return {
    id: String(record["id"] ?? ""),
    externalKey: String(record["externalKey"] ?? ""),
    subject: String(record["subject"] ?? ""),
    summary: String(record["summary"] ?? ""),
    snippet: String(record["snippet"] ?? ""),
    tags: ((record["tags"] ?? []) as readonly unknown[]).map((tag) => String(tag)),
    // The weight-6 column: an author's own restatements of the question a card answers,
    // flattened by the one helper the CLI's recall shares (TCRN-CROSS-STORY-364).
    expansions: expansionsText(record["expansions"]),
    scope,
    // TCRN-CROSS-SUB-426: never indexed; read only for the obsolete-decision hint.
    ...(references.length === 0 ? {} : { sourceReferences: references }),
    // Never indexed either; read only for the removed card's hit.
    ...(record["status"] === "removed" ? { removal: cardRemoval(record["removal"]) } : {}),
  };
}

// A removed card's removal as knowledge-list answers it (knowledge-core.ts, removalDiagnostic), field
// by field; a field the list did not give as its type is empty, or null where the list can give null.
function cardRemoval(value: unknown): RecallCardRemoval {
  const removal: Readonly<Record<string, unknown>> = isRecord(value) ? value : {};
  const text = (field: string): string | null => {
    const entry = removal[field];
    return typeof entry === "string" ? entry : null;
  };
  const sequence = removal["sequence"];
  return {
    reason: text("reason") ?? "",
    basis: text("basis") ?? "",
    actor: text("actor"),
    removedAt: text("removedAt") ?? "",
    supersededBy: text("supersededBy"),
    deviceId: text("deviceId"),
    sequence: typeof sequence === "number" ? sequence : null,
    eventHash: text("eventHash"),
  };
}

/**
 * The library's cards and the user's, as one input: each labelled with its store, the library's
 * first. A user card whose id a library card already holds (one external key filed in both) is
 * left out -- the index keys cards by id, and the library's card is the nearer answer.
 */
export function mergeRecallCards(project: readonly RecallKnowledgeInput[], user: readonly RecallKnowledgeInput[]): readonly RecallKnowledgeInput[] {
  const projectCards = project.map((card): RecallKnowledgeInput => ({ ...card, scope: "project" }));
  const held = new Set(projectCards.map((card) => card.id));
  return [...projectCards, ...user.filter((card) => !held.has(card.id)).map((card): RecallKnowledgeInput => ({ ...card, scope: "user" }))];
}

/**
 * TCRN-CROSS-SUB-413 (STORY-476 D7): one version of a user-crest id more than one writer wrote, as
 * knowledge-list names it under `unresolvedDuplicates`: the device stream and event that hold it
 * (all three null for a version the metadata/body layout holds), when it was written, its subject
 * and its body digest.
 */
export interface RecallUserCrestDuplicateVersion {
  readonly deviceId: string | null;
  readonly sequence: number | null;
  readonly eventHash: string | null;
  readonly updatedAt: string;
  readonly subject: string;
  readonly bodySha256: string;
}

/** One such id: its external key and every version, one per writer. */
export interface RecallUserCrestDuplicate {
  readonly id: string;
  readonly externalKey: string;
  readonly versions: readonly RecallUserCrestDuplicateVersion[];
}

/**
 * TCRN-CROSS-SUB-414 (STORY-476 D7): one record of a library's crest written against chain events
 * this device has not received, as knowledge-list names it under `awaitingChain`: the card's id and
 * the device stream and event that hold the record.
 */
export interface RecallAwaitingChainEntry {
  readonly id: string;
  readonly deviceId: string;
  // Always a number in knowledge-list's answer; null only if an entry arrived without one.
  readonly sequence: number | null;
  readonly eventHash: string;
}

/**
 * TCRN-CROSS-SUB-414 (R16, C-R16-1): one live record of a library's crest whose project the chain no
 * longer holds, as knowledge-list names it under `unresolvedScopes`: the card's id, the device stream
 * and event that hold the record (all three null for a record the metadata/body layout holds, as for a
 * duplicate's version), and the project id that no longer resolves.
 */
export interface RecallUnresolvedScopeEntry {
  readonly id: string;
  readonly deviceId: string | null;
  readonly sequence: number | null;
  readonly eventHash: string | null;
  readonly projectId: string;
}

/** How one store's read went: its reason code (a refusal's, when it refused), its digest and its card count. */
export interface RecallCardStoreRead {
  readonly reasonCode: string;
  readonly digest: string;
  readonly cards: number;
  readonly evidence: Readonly<Record<string, JsonValue>> | null;
  // TCRN-CROSS-SUB-310: the pairs of cards the store holds in unresolved conflict, which its
  // default selection left out of the cards counted above; empty for a store with none.
  readonly unresolvedConflicts: readonly (readonly string[])[];
  // TCRN-CROSS-SUB-413: the ids the store holds as unresolved duplicates, every version of which its
  // default selection left out; empty for a store with none.
  readonly unresolvedDuplicates: readonly RecallUserCrestDuplicate[];
  // TCRN-CROSS-SUB-414: the library crest's records awaiting chain events this device has not
  // received, whose cards its default selection left out; always empty for the user crest.
  readonly awaitingChain: readonly RecallAwaitingChainEntry[];
  // TCRN-CROSS-SUB-414 (R16): the library crest's live records whose project the chain no longer
  // holds, whose cards its default selection left out; always empty for the user crest.
  readonly unresolvedScopes: readonly RecallUnresolvedScopeEntry[];
}

/**
 * TCRN-CROSS-SUB-310 (MIN-235 D7): why the user crest gave recall fewer cards than it holds. Either
 * its read was refused (`reasonCode` the refusal's, e.g. KNOWLEDGE_PARTIAL_STATE for a forked
 * stream: no user card is recalled; since R17 no read is refused for its bodies' size, MIN-238 D1),
 * or it withheld cards in unresolved conflict (`reasonCode` KNOWLEDGE_POSSIBLE_CONFLICT,
 * the pairs under `unresolvedConflicts` and their number of cards as `withheldCards`; every other
 * user card is recalled). TCRN-CROSS-SUB-413: or it withheld every version of an id more than one
 * writer wrote, named under `unresolvedDuplicates`; the reason code is KNOWLEDGE_DUPLICATE when no
 * pair is withheld as well, and `withheldCards` counts the pairs' cards and every version.
 */
export interface RecallUserCrestDegraded {
  readonly reasonCode: string;
  readonly unresolvedConflicts?: readonly (readonly string[])[];
  readonly unresolvedDuplicates?: readonly RecallUserCrestDuplicate[];
  readonly withheldCards?: number;
}

/**
 * TCRN-CROSS-SUB-414 (C-R15-1): the cards a library's crest withheld from recall, in the form
 * RecallUserCrestDegraded has. `reasonCode` is KNOWLEDGE_POSSIBLE_CONFLICT when an unresolved pair is
 * withheld, else KNOWLEDGE_DUPLICATE when versions of an unresolved duplicate are, else
 * KNOWLEDGE_LINK_INVALID -- the refusal validate and a checkpoint meet -- when cards whose project the
 * chain no longer holds are (R16, C-R16-1), else KNOWLEDGE_HIGH_WATER_MISMATCH -- the refusal the
 * strict surfaces meet -- for records awaiting chain events alone. Each list is present when it is
 * not empty, `awaitingChain` and `unresolvedScopes` naming those records as knowledge-list does, and
 * `withheldCards` counts every withheld card and version once. A refused read of the library's crest
 * is not one: it stays the answer's knowledgeReasonCode.
 */
export interface RecallProjectCrestDegraded extends RecallUserCrestDegraded {
  readonly awaitingChain?: readonly RecallAwaitingChainEntry[];
  readonly unresolvedScopes?: readonly RecallUnresolvedScopeEntry[];
  readonly withheldCards: number;
}

export interface RecallCardRead {
  readonly cards: readonly RecallKnowledgeInput[];
  readonly stores: Readonly<Record<KnowledgeStoreScope, RecallCardStoreRead>>;
  // Both stores' digests, so a recall checkpoint moves when either store does.
  readonly digest: string;
  // TCRN-CROSS-SUB-310: null when the user crest gave every card it holds, or holds none.
  readonly userCrestDegraded: RecallUserCrestDegraded | null;
  // TCRN-CROSS-SUB-414: null when the library's crest withheld no card, or its read was refused.
  readonly projectCrestDegraded: RecallProjectCrestDegraded | null;
  // TCRN-CROSS-SUB-425: the ids of the removed cards among `cards`, which a read asked for with status
  // "removed" or "all"; empty for the valid cards every other read gives.
  readonly removedCardIds: readonly string[];
}

function conflictPairs(value: unknown): readonly (readonly string[])[] {
  if (!Array.isArray(value)) return [];
  return value.filter((pair): pair is readonly unknown[] => Array.isArray(pair)).map((pair) => pair.map((id) => String(id)));
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function duplicateEntries(value: unknown): readonly RecallUserCrestDuplicate[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).map((entry): RecallUserCrestDuplicate => ({
    id: String(entry["id"] ?? ""),
    externalKey: String(entry["externalKey"] ?? ""),
    versions: (Array.isArray(entry["versions"]) ? entry["versions"] : []).filter(isRecord).map((version): RecallUserCrestDuplicateVersion => ({
      deviceId: typeof version["deviceId"] === "string" ? version["deviceId"] : null,
      sequence: typeof version["sequence"] === "number" ? version["sequence"] : null,
      eventHash: typeof version["eventHash"] === "string" ? version["eventHash"] : null,
      updatedAt: String(version["updatedAt"] ?? ""),
      subject: String(version["subject"] ?? ""),
      bodySha256: String(version["bodySha256"] ?? ""),
    })),
  }));
}

function awaitingChainEntries(value: unknown): readonly RecallAwaitingChainEntry[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).map((entry): RecallAwaitingChainEntry => ({
    id: String(entry["id"] ?? ""),
    deviceId: String(entry["deviceId"] ?? ""),
    sequence: typeof entry["sequence"] === "number" ? entry["sequence"] : null,
    eventHash: String(entry["eventHash"] ?? ""),
  }));
}

function unresolvedScopeEntries(value: unknown): readonly RecallUnresolvedScopeEntry[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).map((entry): RecallUnresolvedScopeEntry => ({
    id: String(entry["id"] ?? ""),
    deviceId: typeof entry["deviceId"] === "string" ? entry["deviceId"] : null,
    sequence: typeof entry["sequence"] === "number" ? entry["sequence"] : null,
    eventHash: typeof entry["eventHash"] === "string" ? entry["eventHash"] : null,
    projectId: String(entry["projectId"] ?? ""),
  }));
}

/**
 * The cards a store that read withheld from recall, named as its knowledge-list named them; null when
 * it withheld none. Every version of a duplicate counts, and a card counts once however many of the
 * lists name it: a pair's card or a duplicate's version can also be a record awaiting chain events,
 * or one whose project the chain no longer holds.
 */
function withheldCardsDiagnostic(read: RecallCardStoreRead): RecallProjectCrestDegraded | null {
  const count = Number(read.evidence?.["withheldCount"] ?? 0);
  if (count === 0) return null;
  const diagnostics = read.evidence?.["diagnostics"] as Readonly<Record<string, JsonValue>> | undefined;
  const duplicateIds = new Set(read.unresolvedDuplicates.map((duplicate) => duplicate.id));
  const cardIds = new Set([
    ...read.unresolvedConflicts.flat(),
    ...read.awaitingChain.map((entry) => entry.id),
    ...read.unresolvedScopes.map((entry) => entry.id),
  ].filter((id) => !duplicateIds.has(id)));
  return {
    // A withheld pair keeps the reason code it has always had; versions of a duplicate alone are
    // KNOWLEDGE_DUPLICATE, the refusal a write that saw the other version would have met; cards whose
    // project the chain no longer holds are KNOWLEDGE_LINK_INVALID, the refusal validate and a
    // checkpoint meet until a card supersedes them; records awaiting chain events alone are
    // KNOWLEDGE_HIGH_WATER_MISMATCH, the refusal validate, a checkpoint and a rebase meet while they wait.
    reasonCode: Number(diagnostics?.["conflictPairCount"] ?? read.unresolvedConflicts.length) > 0
      ? "KNOWLEDGE_POSSIBLE_CONFLICT"
      : Number(diagnostics?.["duplicateIdCount"] ?? read.unresolvedDuplicates.length) > 0
        ? "KNOWLEDGE_DUPLICATE"
        : Number(diagnostics?.["unresolvedScopeCount"] ?? 0) + Number(diagnostics?.["unresolvedLegacyCount"] ?? 0) > 0 ? "KNOWLEDGE_LINK_INVALID" : "KNOWLEDGE_HIGH_WATER_MISMATCH",
    ...(read.unresolvedConflicts.length === 0 ? {} : { unresolvedConflicts: read.unresolvedConflicts }),
    ...(read.unresolvedDuplicates.length === 0 ? {} : { unresolvedDuplicates: read.unresolvedDuplicates }),
    ...(read.awaitingChain.length === 0 ? {} : { awaitingChain: read.awaitingChain }),
    ...(read.unresolvedScopes.length === 0 ? {} : { unresolvedScopes: read.unresolvedScopes }),
    withheldCards: read.evidence === null ? cardIds.size + read.unresolvedDuplicates.reduce((count, duplicate) => count + duplicate.versions.length, 0) : count,
  };
}

/**
 * The user crest's degradation for recall, from how its read went; null when it is not degraded. It
 * holds no record awaiting chain events and no card naming a project, and a pair's cards are never a
 * duplicate's, so the withheld cards read exactly as TCRN-CROSS-SUB-310 and SUB-413 named them.
 */
function userCrestDegradation(read: RecallCardStoreRead): RecallUserCrestDegraded | null {
  if (read.reasonCode !== "KNOWLEDGE_LIST_READY") return { reasonCode: read.reasonCode };
  return withheldCardsDiagnostic(read);
}

/**
 * TCRN-CROSS-SUB-414: the library crest's withheld cards for recall; null when it withheld none. A
 * refused read is null here, because the answer's knowledgeReasonCode already names it.
 */
function projectCrestDegradation(read: RecallCardStoreRead): RecallProjectCrestDegraded | null {
  return read.reasonCode === "KNOWLEDGE_LIST_READY" ? withheldCardsDiagnostic(read) : null;
}

export interface RecallCardReadOptions {
  readonly projectId?: string;
  readonly at: string;
  readonly allowTrailing?: boolean;
  // TCRN-CROSS-SUB-425 (MIN-239 D6): which cards to read from each store, as knowledge-list reads them.
  // Left out, the valid ones; "removed" (the removed ones alone) or "all" only when a user asked for
  // them (the recall verb's --status). The prompt hook always reads the valid ones.
  readonly status?: KnowledgeStatusFilter;
}

/**
 * The cards recall indexes for a prompt in the library at `workspaceRoot`: that library's crest and
 * this user's crest, each read whole as an explicit search corpus (explicit-only cards admitted,
 * the complete corpus before scoring, so bm25 keeps its baseline) and merged by mergeRecallCards.
 * A store that cannot be read gives no cards and its reason code rather than failing the recall,
 * so "no cards" never reads like "no card matched"; a user crest that has never been written is an
 * empty read, not a failure. TCRN-CROSS-SUB-310: cards a user crest holds in unresolved conflict
 * are not recalled, the rest are, and `userCrestDegraded` says why the user crest gave fewer cards
 * than it holds -- a refusal or the withheld conflicts -- rather than leaving it to a nested code.
 * TCRN-CROSS-SUB-413: nor is any version of an unresolved duplicate, which it names the same way.
 * TCRN-CROSS-SUB-414: the library's crest withholds its pairs, its duplicates' versions and its cards
 * awaiting chain events the same way, and `projectCrestDegraded` names them in the same form; R16
 * adds its cards whose project the chain no longer holds, under `unresolvedScopes`.
 * TCRN-CROSS-SUB-425 (MIN-239 D6): only valid cards are read, unless `options.status` asks for another
 * status, which each store answers as knowledge-list does (R17 续作修订三, C-R18-1): "removed" the removed
 * cards alone, "all" every card. A removed card is indexed by what it keeps, its subject; it carries its
 * removal, as the list gave it, and its id is named in `removedCardIds`.
 */
export async function readRecallCards(workspaceRoot: string, options: RecallCardReadOptions, authority?: RecallAuthority | Promise<RecallAuthority>): Promise<RecallCardRead> {
  const read = async (scope: KnowledgeStoreScope): Promise<{ readonly cards: readonly RecallKnowledgeInput[]; readonly store: RecallCardStoreRead }> => {
    try {
      const answer = await listKnowledgeMetadataFast(workspaceRoot, {
        at: options.at,
        ...(options.allowTrailing === undefined ? {} : { allowTrailing: options.allowTrailing }),
        ...(options.status === undefined ? {} : { status: options.status }),
        ...(scope === "project" && options.projectId !== undefined ? { projectId: options.projectId } : {}),
        includeExplicitOnly: true,
        limit: Number.MAX_SAFE_INTEGER,
        ...(scope === "user" ? { scope } : {}),
      }, authority);
      const records = (answer["records"] ?? []) as readonly Readonly<Record<string, unknown>>[];
      const cards = records.map((record) => recallCardFromRecord(record, scope));
      return {
        cards,
        store: {
          reasonCode: String(answer["reasonCode"] ?? ""),
          digest: String(answer["resultDigest"] ?? ""),
          cards: cards.length,
          evidence: Object.fromEntries(["effectiveScope", "sourceVersion", "projectionVersion", "snapshot", "activeCount", "eligibleCount", "withheldCount", "ineligibleCount", "diagnostics"].map((key) => [key, answer[key] ?? null])),
          unresolvedConflicts: conflictPairs(answer["unresolvedConflicts"]),
          unresolvedDuplicates: duplicateEntries(answer["unresolvedDuplicates"]),
          awaitingChain: awaitingChainEntries(answer["awaitingChain"]),
          unresolvedScopes: unresolvedScopeEntries(answer["unresolvedScopes"]),
        },
      };
    } catch (error) {
      const reasonCode = (error as { readonly reasonCode?: unknown }).reasonCode;
      if (typeof reasonCode !== "string") throw error;
      return { cards: [], store: { reasonCode, digest: "absent", cards: 0, evidence: null, unresolvedConflicts: [], unresolvedDuplicates: [], awaitingChain: [], unresolvedScopes: [] } };
    }
  };
  const [project, user] = await Promise.all([read("project"), read("user")]);
  const cards = mergeRecallCards(project.cards, user.cards);
  return {
    cards,
    stores: { project: project.store, user: user.store },
    digest: `${project.store.digest}:${user.store.digest}`,
    userCrestDegraded: userCrestDegradation(user.store),
    projectCrestDegraded: projectCrestDegradation(project.store),
    // The removed cards the merge kept: a user card whose id the library's crest already gave is not one.
    removedCardIds: cards.filter((card) => card.removal !== undefined).map((card) => card.id),
  };
}

/**
 * Everything recall indexes, read from a state and the knowledge cards read beside it: the live
 * work records of the indexed kinds with their goal, body and parent titles, every minutes record
 * (new and historical, minutesView) with its title, summary and decisions, and the cards as given
 * -- a card that does not say which store it came from is the library's (TCRN-CROSS-STORY-476 R5).
 * TCRN-CROSS-SUB-426 (MIN-239 D6): a minutes record is indexed with its valid decisions alone, and
 * a record none of whose decisions is valid is not indexed; the prompt hook reads the same inputs.
 * R17 续作修订三 (C-R18-1; STORY-514 R4): `options.decisions` names another status as minutes-list
 * does, for a recall that was asked for it: "obsolete" indexes each record's obsolete decisions alone,
 * a record with none not indexed, and "all" every decision of every record.
 */
export function recallInputsFromState(
  state: Pick<WorkspaceState, "work" | "minutes" | "conferenceMinutes" | "conferences"> & Partial<Pick<WorkspaceState, "minutesSupplements">>,
  cards: readonly RecallKnowledgeInput[],
  options: RecallInputOptions = {},
): RecallInputs {
  if (options.projectId !== undefined) state = {
    work: state.work.filter(entry => entry.projectId === options.projectId),
    minutes: state.minutes.filter(entry => entry.projectId === options.projectId),
    conferenceMinutes: state.conferenceMinutes.filter(entry => entry.projectId === options.projectId),
    conferences: state.conferences.filter(entry => entry.projectId === options.projectId),
    ...(state.minutesSupplements === undefined ? {} : { minutesSupplements: state.minutesSupplements.filter(entry => entry.projectId === options.projectId) }),
  };
  const byId = new Map(state.work.map((record) => [record.id, record]));
  const ledger = decisionLedger(state);
  const work: RecallWorkInput[] = [];
  for (const record of state.work) {
    if (record.tombstone || !(RECALL_INDEXED_WORK_KINDS as readonly string[]).includes(record.kind)) continue;
    const fields = storyFields(record);
    const content = workContent(record);
    const fullText = record.kind === "Story" || record.kind === "Incident";
    const scope = record.extensions["advisory:scope"]?.value;
    const currentDecisions = options.metadataOnly ? [] : decisionsOfMinutes(ledger, decidedInOf(record))
      .map((reference) => ledger.decisions.get(reference))
      .filter((decision) => decision?.status === "valid")
      .map((decision) => decision!.text);
    const contract = content === null
      ? [currentWorkText(record.summary ?? ""), fields.goal, fields.acceptance, fullText ? currentWorkText(fields.body ?? "") : ""]
      : [content.goal, ...content.requirements.filter((requirement) => requirement.disposition === "required").map((requirement) => requirement.text),
        ...content.acceptance.map((acceptance) => acceptance.expected), ...content.constraints];
    work.push({
      id: record.id,
      externalKey: record.externalKey,
      involvedProjects: involvedProjectsOf(record),
      kind: record.kind,
      status: record.status,
      title: record.title ?? null,
      summary: record.summary == null ? null : currentWorkText(record.summary),
      scope: typeof scope === "string" ? scope : "",
      labels: record.labels ?? [],
      goal: fields.goal,
      body: fullText ? currentWorkText(fields.body ?? "") : null,
      contract: [...contract, ...currentDecisions].filter((text) => text != null && text.length > 0).join("\n"),
      parentChain: workParentChain(byId, record),
    });
  }
  const conferenceTypes = new Map(state.conferences.map((conference) => [conference.id, conference.type]));
  const outcomeClasses = new Map(state.conferenceMinutes.map((minutes) => [minutes.id, { outcomeClass: minutes.outcomeClass, conferenceId: minutes.conferenceId }]));
  const minutes: RecallMinutesInput[] = minutesView(state, options.decisions ?? "valid").map((entry) => {
    const historical = outcomeClasses.get(entry.id);
    return {
      id: entry.id,
      conferenceTitle: entry.title,
      conferenceType: entry.kind === "conference-minutes" && historical !== undefined ? conferenceTypes.get(historical.conferenceId) ?? "" : "",
      summary: entry.summary,
      decisions: entry.decisions.map((decision) => decision.text),
      ...(entry.decisions.every(decision => decision.title === undefined) ? {} : {
        decisionMetadata: entry.decisions.map(decision => decision.title === undefined ? null : { title: decision.title, tags: decision.tags ?? [] }),
      }),
      outcomeClass: entry.kind === "conference-minutes" && historical !== undefined ? historical.outcomeClass : "recorded",
      externalKey: entry.externalKey,
      projectId: entry.projectId,
      decisionStatuses: entry.decisions.map((decision) => decision.status ?? "valid"),
      decisionSuccessors: entry.decisions.map((decision) => decision.supersededBy?.decision ?? null),
      // Only when an obsolete decision left a gap, or the decisions given are not D1..Dn, so every other
      // input reads as it always did.
      ...(entry.withheldDecisions === undefined && entry.decisions.every((decision, index) => decision.number === index + 1)
        ? {}
        : { decisionNumbers: entry.decisions.map((decision) => decision.number) }),
    };
  });
  return {
    knowledge: cards.map((card): RecallKnowledgeInput => (card.scope === undefined ? { ...card, scope: "project" } : card)),
    minutes,
    work,
    ...(options.metadataOnly ? { metadataOnly: true } : {}),
    ...(options.scopeExcerptBytes === undefined ? {} : { scopeExcerptBytes: options.scopeExcerptBytes }),
  };
}

/** Legacy annotations remain readable through work-show, outside the current index. */
export function currentWorkText(text: string): string {
  const history = /^(?:#{1,6}\s+.*(?:历史|修订|流水|进度|History|Revision|Changelog|Progress)|【[^\n]*(?:历史|修订|进度|交付记录|验收记录))[^\n]*$/imu.exec(text);
  return (history === null ? text : text.slice(0, history.index)).trim();
}

type HintState = Pick<WorkspaceState, "work" | "minutes" | "conferenceMinutes" | "conferences" | "settings">;

function recallSuccessorCandidates(state: HintState, hits: readonly RecallHit[]): readonly RecallHit[] {
  const requested = hits.flatMap((hit) => (hit.obsoleteDecisions ?? []).map((hint) => hint.supersededBy));
  if (requested.length === 0) return [];
  const ledger = decisionLedger(state);
  const minutes = new Map(minutesView(state, "all").map((record) => [record.id, record]));
  const seen = new Set(hits.map(recallCandidateRef));
  const successors: RecallHit[] = [];
  for (let reference of requested) {
    while (reference !== null && !seen.has(reference)) {
      seen.add(reference);
      const entry = ledger.decisions.get(reference);
      if (entry === undefined) break;
      if (entry.status !== "valid") {
        reference = entry.supersededBy;
        continue;
      }
      const record = minutes.get(entry.minutesId);
      if (record === undefined) break;
      successors.push({
        kind: "minutes", key: record.externalKey ?? record.id, id: record.id, status: "valid",
        title: record.title, summary: "", score: 0, recordKind: "minutes", parentChain: [], lead: "",
        decision: { number: entry.number, text: "", reference, scope: record.projectId, status: "valid",
          ...(entry.metadata === undefined ? {} : { metadata: entry.metadata }) },
      });
      break;
    }
  }
  return successors;
}

function metadataCandidates(state: HintState, hits: readonly RecallHit[]): readonly RecallHit[] {
  return recallMetadataOnly(state.settings) ? [...hits, ...recallSuccessorCandidates(state, hits)] : hits;
}

// A card's decisions (TCRN-CROSS-SUB-426): every decision of the minutes its source references name
// -- by minutes id or by external key -- and the decisions its subject, summary, snippet and
// references name one by one (decisionsNamedIn).
function cardDecisions(state: HintState, ledger: DecisionLedger, card: RecallKnowledgeInput): readonly string[] {
  const references = card.sourceReferences ?? [];
  const keys = new Map(state.minutes.filter((record) => !record.tombstone).map((record) => [record.externalKey, record.id]));
  const minutesIds = references
    .map((reference) => (ledger.records.has(reference) ? reference : keys.get(reference.toUpperCase())))
    .filter((minutesId): minutesId is string => minutesId !== undefined);
  return [
    ...decisionsOfMinutes(ledger, minutesIds),
    ...decisionsNamedIn(state, ledger, [card.subject, card.summary, card.snippet, ...references].join("\n")),
  ];
}

/**
 * TCRN-CROSS-SUB-426 (MIN-239 D5): the obsolete decisions of the minutes a work record names as
 * decided-in (its advisory:decided-by list), each with the decision that superseded it; empty when
 * none is obsolete. work-show answers them as the record's obsoleteDecisions.
 */
export function workObsoleteDecisions(state: Pick<WorkspaceState, "minutes" | "conferenceMinutes">, record: Pick<WorkRecord, "extensions">): readonly ObsoleteDecisionHint[] {
  const ledger = decisionLedger(state);
  return obsoleteDecisionHints(ledger, decisionsOfMinutes(ledger, decidedInOf(record)));
}

/**
 * TCRN-CROSS-SUB-426 (MIN-239 D5): the hits of an answer, each with the obsolete decisions its record
 * points at -- a work record's decided-by minutes, a card's linked minutes and named decisions -- and
 * the decision that superseded each (null when withdrawn). A hit that points at none is returned as
 * it was, and so is every hit of a library with no obsolete decision. R17 续作修订二 (STORY-514 R4):
 * when the recall indexed the obsolete decisions (`options.decisions` "obsolete" or "all"), a minutes
 * hit carries its own obsolete decisions the same way, so an obsolete decision a recall gives comes
 * with the decision that superseded it or with null, withdrawn -- what minutes-show's explicit read
 * says of it.
 */
export const PRECOMPUTED_DECISION_HINTS = Symbol.for("einzbern.precomputedDecisionHints");

export interface PrecomputedDecisionHints {
  readonly anyObsolete: boolean;
  readonly obsoleteDecisions: readonly (readonly [string, string | null])[];
  readonly obsoleteByMinutesId: readonly (readonly [string, readonly string[]])[];
  readonly minutesKeys: readonly (readonly [string, string])[];
  readonly minutesIds: readonly string[];
}

export function buildPrecomputedDecisionHints(state: Pick<WorkspaceState, "minutes" | "conferenceMinutes">): PrecomputedDecisionHints {
  const ledger = decisionLedger(state);
  const obsoleteDecisions = [...ledger.decisions.entries()]
    .filter(([, entry]) => entry.status === "obsolete")
    .map(([address, entry]) => [address, entry.supersededBy] as const);
  const anyObsolete = obsoleteDecisions.length > 0;
  if (!anyObsolete) {
    return { anyObsolete: false, obsoleteDecisions: [], obsoleteByMinutesId: [], minutesKeys: [], minutesIds: [] };
  }
  const obsoleteSet = new Set(obsoleteDecisions.map(([address]) => address));
  const obsoleteByMinutesId = [...ledger.records.entries()]
    .map(([id, entries]) => [id, entries.filter((entry) => obsoleteSet.has(entry.decision)).map((entry) => entry.decision)] as const)
    .filter(([, list]) => list.length > 0);
  const minutesKeys = state.minutes.filter((record) => !record.tombstone).map((record) => [record.externalKey, record.id] as const);
  return { anyObsolete: true, obsoleteDecisions, obsoleteByMinutesId, minutesKeys, minutesIds: [...ledger.records.keys()] };
}

const PRECOMPUTED_NAMED_DECISION = /(minutes:[a-z0-9][a-z0-9._-]*|[A-Za-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)+)\s*#?\s*D([1-9][0-9]*)(?![0-9])/gu;

export function recallDecisionHints(
  state: HintState,
  cards: readonly RecallKnowledgeInput[],
  hits: readonly RecallHit[],
  options: Pick<RecallInputOptions, "decisions"> = {},
): readonly RecallHit[] {
  const precomputed = (state as { [PRECOMPUTED_DECISION_HINTS]?: PrecomputedDecisionHints })[PRECOMPUTED_DECISION_HINTS];
  if (precomputed !== undefined) {
    if (!precomputed.anyObsolete) return hits;
    const obsoleteMap = new Map(precomputed.obsoleteDecisions);
    const byMinutesId = new Map(precomputed.obsoleteByMinutesId);
    const minutesIdSet = new Set(precomputed.minutesIds);
    const keyMap = new Map(precomputed.minutesKeys);
    const ownDecisions = (options.decisions ?? "valid") !== "valid";
    const work = new Map(state.work.map((record) => [record.id, record]));
    const cardsById = new Map(cards.map((card) => [card.id, card]));
    const collectForMinutes = (ids: readonly string[]): string[] => ids.flatMap((id) => byMinutesId.get(id) ?? []);
    const hintsFor = (addresses: readonly string[]): ObsoleteDecisionHint[] => {
      const out: ObsoleteDecisionHint[] = [];
      const seen = new Set<string>();
      for (const address of addresses) {
        if (seen.has(address)) continue;
        const supersededBy = obsoleteMap.get(address);
        if (supersededBy === undefined) continue;
        seen.add(address);
        out.push({ decision: address, supersededBy });
      }
      return out;
    };
    return metadataCandidates(state, hits.map((hit) => {
      const record = hit.kind === "work" ? work.get(hit.id) : undefined;
      const card = hit.kind === "card" ? cardsById.get(hit.id) : undefined;
      let addresses: readonly string[];
      if (record !== undefined) {
        addresses = collectForMinutes(decidedInOf(record));
      } else if (card !== undefined) {
        const references = card.sourceReferences ?? [];
        const minutesIds = references
          .map((reference) => (minutesIdSet.has(reference) ? reference : keyMap.get(reference.toUpperCase())))
          .filter((minutesId): minutesId is string => minutesId !== undefined);
        const named: string[] = [];
        const text = [card.subject, card.summary, card.snippet, ...references].join("\n");
        for (const match of text.matchAll(PRECOMPUTED_NAMED_DECISION)) {
          const name = match[1] ?? "";
          let minutesId: string | undefined;
          if (name.startsWith("minutes:")) minutesId = name;
          else {
            const key = name.toUpperCase();
            const exact = precomputed.minutesKeys.find(([externalKey]) => externalKey === key);
            const tails = precomputed.minutesKeys.filter(([externalKey]) => externalKey.endsWith(`-${key}`));
            minutesId = exact?.[1] ?? (tails.length === 1 ? tails[0]?.[1] : undefined);
          }
          if (minutesId === undefined) continue;
          const address = `${minutesId}#D${Number(match[2])}`;
          if (obsoleteMap.has(address) && !named.includes(address)) named.push(address);
        }
        addresses = [...collectForMinutes(minutesIds), ...named];
      } else {
        addresses = ownDecisions && hit.kind === "minutes" ? collectForMinutes([hit.id]) : [];
      }
      const hints = hintsFor(addresses);
      return hints.length === 0 ? hit : { ...hit, obsoleteDecisions: hints };
    }));
  }
  const ledger = decisionLedger(state);
  if (![...ledger.decisions.values()].some((entry) => entry.status === "obsolete")) return hits;
  const ownDecisions = (options.decisions ?? "valid") !== "valid";
  const work = new Map(state.work.map((record) => [record.id, record]));
  const cardsById = new Map(cards.map((card) => [card.id, card]));
  return metadataCandidates(state, hits.map((hit) => {
    const record = hit.kind === "work" ? work.get(hit.id) : undefined;
    const card = hit.kind === "card" ? cardsById.get(hit.id) : undefined;
    const decisions = record !== undefined
      ? decisionsOfMinutes(ledger, decidedInOf(record))
      : card !== undefined
        ? cardDecisions(state, ledger, card)
        : ownDecisions && hit.kind === "minutes" ? decisionsOfMinutes(ledger, [hit.id]) : [];
    const hints = obsoleteDecisionHints(ledger, decisions);
    return hints.length === 0 ? hit : { ...hit, obsoleteDecisions: hints };
  }));
}

// The hint a hit's line carries: at most three obsolete decisions, each with its successor or 撤回.

function hintText(hints: readonly ObsoleteDecisionHint[]): string {
  const shown = hints.map((hint) => `${hint.decision}→${hint.supersededBy ?? "撤回"}`).join("；");
  return `过时决策 ${shown}`;
}

function capBytes(text: string, maximumBytes: number): string {
  const bytes = Buffer.from(text, "utf8");
  if (bytes.length <= maximumBytes) return text;
  const ellipsis = "…";
  if (maximumBytes < Buffer.byteLength(ellipsis)) return "";
  let end = maximumBytes - Buffer.byteLength(ellipsis, "utf8");
  while (end > 0 && (bytes[end]! & 0xc0) === 0x80) end -= 1;
  return `${bytes.subarray(0, end).toString("utf8")}${ellipsis}`;
}

/**
 * One hit as one line: `[Story done] title · externalKey · id · Epic title ‹ Initiative title` for a
 * work record, `[纪要 key] title · D1 first decision …` for minutes, `[卡片] subject · id` for a card,
 * and `[卡片 用户] subject · id` for a card from the user's crest (TCRN-CROSS-STORY-476 R5); a card hit
 * whose status is "removed" -- only a recall that asked for removed cards has one (TCRN-CROSS-SUB-425)
 * -- is marked `已移除`. A line is at most RECALL_LINE_MAX_BYTES and never holds a line break.
 * TCRN-CROSS-SUB-426: a work or card hit that points at obsolete decisions carries
 * `过时决策 <decision>→<successor or 撤回>` after its id, and a minutes hit of a recall asked for the
 * obsolete decisions carries its own after its lead (R17 续作修订二).
 */
export function formatRecallLine(hit: RecallHit): string {
  return formatRecallLineWithin(hit, RECALL_LINE_MAX_BYTES);
}

function formatRecallLineWithin(hit: RecallHit, maximumBytes: number): string {
  const flat = (text: string): string => text.replace(/\s+/gu, " ").trim();
  const hint = hit.obsoleteDecisions === undefined || hit.obsoleteDecisions.length === 0 ? "" : ` · ${hintText(hit.obsoleteDecisions)}`;
  const title = flat(hit.title);
  const bareTitle = title.length === 0 || title.toUpperCase() === hit.key.toUpperCase() || /^(?:(?:[A-Z0-9]+-)*[A-Z]+-)?\d+$/iu.test(title);
  const removedEvidence = hit.status === "removed" && (hit.removal?.basis.trim().length ?? 0) > 0;
  if (bareTitle || (!hit.summary.trim() && !hit.lead.trim() && !removedEvidence) || hit.kind === "minutes" && !hit.lead.trim()) return "";
  let line: string;
  if (hit.kind === "card") {
    line = `[卡片${hit.scope === "user" ? " 用户" : ""}${hit.status === "removed" ? " 已移除" : ""}] ${flat(hit.title)} · ${hit.id}${hint}`;
  } else if (hit.kind === "minutes") {
    const decision = hit.decision;
    if (decision === undefined) {
      line = `[纪要 ${hit.key}] ${title} · ${flat(hit.lead)}${hint}`;
    } else {
      const validity = decision.status === "obsolete"
        ? `历史已失效→${decision.supersededBy ?? "撤回"}`
        : hit.historical ? "历史问题；非现行行动" : "现行有效";
      const source = ` · 出处（minutes-show --id ${decision.reference}）`;
      const prefix = `[纪要 ${hit.key}] ${title} · D${decision.number} ${validity} · 范围 ${decision.scope} · `;
      // Reserve the complete locator before shortening prose. No partial source is delivered.
      const room = Math.min(maximumBytes, RECALL_LINE_MAX_BYTES) - Buffer.byteLength(prefix + source + hint, "utf8");
      const fullExcerpt = flat(decision.excerpt ?? decision.text);
      const excerpt = maximumBytes < RECALL_LINE_MAX_BYTES && Buffer.byteLength(fullExcerpt, "utf8") > room
        ? flat(decision.matchedText ?? fullExcerpt) : fullExcerpt;
      const text = capBytes(excerpt, Math.min(room, 800));
      if (text.length === 0) return "";
      return prefix + text + source + hint;
    }
  } else {
    const chain = hit.parentChain.length > 0 ? ` · ${hit.parentChain.map(flat).join(" ‹ ")}` : "";
    line = `[${hit.recordKind} ${hit.status}] ${flat(hit.title)} · ${hit.key} · ${hit.id}${hint}${chain}`;
  }
  return capBytes(line, RECALL_LINE_MAX_BYTES);
}

/**
 * The lines of an answer, in rank order, cut to `perPromptBytes` UTF-8 bytes at whole lines (one
 * newline between lines counts). An overlong candidate never blocks a later line.
 */
export function recallContextLines(hits: readonly RecallHit[], perPromptBytes: number): readonly string[] {
  return recallContextEntries(hits, perPromptBytes).map((entry) => entry.line);
}

export function recallCandidateRef(hit: RecallHit): string {
  if (hit.decision !== undefined) return hit.decision.reference;
  return hit.kind === "card" && hit.scope === "user" ? `user/${hit.id}` : hit.id;
}

export function formatRecallCandidateLine(hit: RecallHit): string {
  const title = (hit.decision?.metadata?.title ?? hit.title).replace(/\s+/gu, " ").trim();
  if (title === "") return "";
  return [hit.kind === "work" ? hit.recordKind : hit.kind, hit.key, title, recallCandidateRef(hit)].join(" · ");
}

export function recallCandidateEntries(hits: readonly RecallHit[], perPromptBytes: number, prefix = ""): readonly { hit: RecallHit; line: string }[] {
  const entries: { hit: RecallHit; line: string }[] = [];
  let used = 0;
  for (const hit of hits) {
    const candidate = formatRecallCandidateLine(hit);
    if (candidate === "") continue;
    const line = prefix + candidate;
    const bytes = Buffer.byteLength(line, "utf8") + (entries.length === 0 ? 0 : 1);
    if (used + bytes > perPromptBytes) continue;
    entries.push({ hit, line });
    used += bytes;
  }
  return entries;
}

export function recallContextEntries(hits: readonly RecallHit[], perPromptBytes: number): readonly { hit: RecallHit; line: string }[] {
  const entries: { hit: RecallHit; line: string }[] = [];
  let used = 0;
  for (const hit of hits) {
    let line = formatRecallLine(hit);
    if (line.length === 0) continue;
    const separator = entries.length === 0 ? 0 : 1;
    if (used + Buffer.byteLength(line, "utf8") + separator > perPromptBytes && hit.decision !== undefined && Buffer.byteLength(hit.decision.text, "utf8") > 480) {
      line = formatRecallLineWithin(hit, perPromptBytes - used - separator);
      if (line.length === 0) continue;
    }
    const cost = Buffer.byteLength(line, "utf8") + separator;
    if (used + cost > perPromptBytes) continue;
    entries.push({ hit, line });
    used += cost;
  }
  return entries;
}

// An explicit source is supplied by the caller. Never widen the local recall index,
// inherit a parent's targets, or follow a link from work to an entire minutes record.
export function governanceWorkInputs(
  state: Pick<WorkspaceState, "metadata" | "projects" | "work" | "library">,
  source: ProjectReference,
  target: ProjectReference,
): readonly RecallWorkInput[] {
  assertGovernanceScope(state, source, target);
  if (ambiguousProjects(state, source, target)) return [];
  return state.work.filter(record =>
    !record.tombstone && record.projectId === source.projectId &&
    (RECALL_INDEXED_WORK_KINDS as readonly string[]).includes(record.kind) &&
    involvedProjectsOf(record).state === "selected" && hasInvolvedProject(record, target)
  ).map(record => ({
    id: record.id, externalKey: record.externalKey, title: displayTitle(record),
    kind: record.kind, status: record.status, summary: null, scope: "", labels: [],
  }));
}

/** Append only within the caller's remaining budget. Each line identifies its source. */
export function governanceWorkCandidates(
  state: Pick<WorkspaceState, "metadata" | "projects" | "work" | "library">,
  source: ProjectReference,
  target: ProjectReference,
  query: string,
  limit: number,
  bytes: number,
  tau?: number,
): readonly string[] {
  if (limit <= 0 || bytes <= 0) return [];
  const work = governanceWorkInputs(state, source, target);
  if (!work.length || !Number.isSafeInteger(limit) || !Number.isSafeInteger(bytes)) return [];
  const { records } = recall({
    cacheKey: JSON.stringify(["governance-work", source.libraryId, source.projectId, target.projectId]),
    checkpoint: JSON.stringify(work), documents: () => recallDocuments({ work }), query, limit, ...(tau === undefined ? {} : { tau }),
  });
  return recallCandidateEntries(records, bytes, source.projectId + " · ").map(entry => entry.line);
}

function assertGovernanceScope(state: Pick<WorkspaceState, "metadata" | "projects">, source: ProjectReference, target: ProjectReference): void {
  if (source.projectId === target.projectId || ![source, target].every(ref =>
    ref.libraryId === state.metadata.workspaceId && state.projects.some(p => p.id === ref.projectId && !p.tombstone))) {
    throw new RangeError("Governance recall requires distinct live projects in this library");
  }
}

// Stream redirects cannot disambiguate nested project references from other streams.
function ambiguousProjects(state: Pick<WorkspaceState, "library">, source: ProjectReference, target: ProjectReference): boolean {
  const ids = [source.projectId, target.projectId];
  return state.library?.aliases.some(alias =>
    alias.kind === "project" && (ids.includes(alias.id) || ids.includes(alias.aliasId))
  ) ?? false;
}

export function governanceIncomplete(state: WorkspaceState, source: ProjectReference, target: ProjectReference): boolean {
  return ambiguousProjects(state, source, target) || !state.headEventHash || (state.library?.rejectedEvents.some(event =>
    event.operation === null || event.operation.includes("minutes") || event.recordId?.startsWith("minutes:")
  ) ?? false);
}

// Discovery is routing metadata, independent of ranking and the local hit budget.
// Never include source-authored prose. One ledger pass covers all sources.
export function governanceReview(state: WorkspaceState, targetProjectId: string): {
  targetProjectId: string; references: { sourceProjectId: string; ref: string }[];
  reasonCode: "GOVERNANCE_INCOMPLETE" | "GOVERNANCE_REVIEW_REQUIRED" | "NO_TARGETED_DECISIONS"; verify?: string;
} {
  const libraryId = state.metadata.workspaceId;
  const target = { libraryId, projectId: targetProjectId };
  const live = new Set(state.projects.filter(p => !p.tombstone).map(p => p.id));
  const references: { sourceProjectId: string; ref: string }[] = [];
  let incomplete = !live.has(targetProjectId) || governanceIncomplete(state, target, target);
  if (!incomplete) {
    for (const entry of decisionLedger(state).decisions.values()) {
      if (entry.status !== "valid" || entry.projectId === targetProjectId ||
          !entry.metadata?.targetProjects?.some(ref => ref.libraryId === libraryId && ref.projectId === targetProjectId)) continue;
      const sourceProjectId = entry.projectId;
      if (!live.has(sourceProjectId) || ambiguousProjects(state, { libraryId, projectId: sourceProjectId }, target)) {
        incomplete = true;
        continue;
      }
      if (references.length === 3) { incomplete = true; break; }
      references.push({ sourceProjectId, ref: entry.decision });
    }
  }
  return {
    targetProjectId, references,
    reasonCode: incomplete ? "GOVERNANCE_INCOMPLETE" : references.length ? "GOVERNANCE_REVIEW_REQUIRED" : "NO_TARGETED_DECISIONS",
    ...(references.length ? { verify: "recall-read --target-project-id TARGET --governance-project-id SOURCE --head-event-hash HASH --refs REF --at UTC" } : {}),
  };
}

// Resolve lifecycle declarations against the entire validated library before selecting a target.
export function governanceDecisions(state: WorkspaceState, source: ProjectReference, target: ProjectReference): readonly { ref: string; title: string; text: string; status: "valid" }[] {
  assertGovernanceScope(state, source, target);
  if (governanceIncomplete(state, source, target)) return [];
  return [...decisionLedger(state).decisions.values()].flatMap(entry =>
    entry.status === "valid" && entry.projectId === source.projectId &&
    entry.metadata?.targetProjects?.some(ref => ref.libraryId === target.libraryId && ref.projectId === target.projectId)
      ? [{ ref: entry.decision, title: entry.metadata.title, text: entry.text, status: entry.status }]
      : []);
}

export function governanceCandidates(state: WorkspaceState, sourceId: string, targetId: string, query: string,
  limit: number, bytes: number, tau: number): { governanceContext: string[]; governanceReasonCode?: "GOVERNANCE_INCOMPLETE" } {
  const libraryId = state.metadata.workspaceId;
  const source = { libraryId, projectId: sourceId }, target = { libraryId, projectId: targetId };
  const metadataOnly = recallMetadataOnly(state.settings);
  const decisions = governanceDecisions(state, source, target);
  if (governanceIncomplete(state, source, target)) return { governanceContext: [], governanceReasonCode: "GOVERNANCE_INCOMPLETE" };
  if (limit <= 0 || bytes <= 0) return decisions.length
    ? { governanceContext: [], governanceReasonCode: "GOVERNANCE_INCOMPLETE" }
    : { governanceContext: [] };
  const { records } = recall({
    cacheKey: JSON.stringify(["governance-decisions", libraryId, sourceId, targetId, metadataOnly]),
    checkpoint: state.headEventHash!, query, limit, tau,
    documents: () => decisions.map(({ ref, title, text, status }) => ({
      kind: "minutes", recordKind: "minutes", id: ref, key: ref, status, title,
      body: metadataOnly ? "" : text, summary: "", tags: "", expansions: "", parentChain: [], lead: "",
    })),
  });
  const governanceContext: string[] = [];
  const shown = new Set<string>();
  function append(ref: string, label: string): void {
    const line = [sourceId, label, ref].join(" · ");
    const size = Buffer.byteLength(line) + (governanceContext.length ? 1 : 0);
    if (size > bytes || governanceContext.length >= limit) return;
    bytes -= size;
    governanceContext.push(line);
    shown.add(ref);
  }
  for (const hit of records) append(hit.id, hit.title.replace(/\s+/gu, " ").trim());

  const separator = governanceContext.length ? 1 : 0;
  const work = governanceWorkCandidates(state, source, target, query, limit - governanceContext.length, bytes - separator, tau);
  governanceContext.push(...work);
  if (work.length) bytes -= Buffer.byteLength(work.join("\n")) + separator;
  // Scope is evidence for review only. Keep unmatched titles and bodies private.
  for (const { ref } of decisions) {
    if (governanceContext.length >= limit) break;
    if (!shown.has(ref)) append(ref, "scope-review");
  }
  return shown.size < decisions.length ? { governanceContext, governanceReasonCode: "GOVERNANCE_INCOMPLETE" } : { governanceContext };
}
