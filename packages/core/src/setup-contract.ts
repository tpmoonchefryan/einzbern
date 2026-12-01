// SPDX-License-Identifier: Apache-2.0
// Runtime values shared by the setup coordinator and its mode implementations. Keeping this module
// independent lets setup-fresh/setup-restore/setup-maintain import these values without importing
// the coordinator that imports those implementations.

export const SETUP_APPLIED_SCHEMA_VERSION = "einzbern.setup-applied.v1" as const;

// The actor the wizard names on each event it writes into a library (TCRN-CROSS-SUB-366): a library
// a migration imported carries its old chain, and a chain that enabled attestation refuses a write
// that names no actor. Like Atelier's agent:portal, it says which surface wrote the event; it proves
// nothing about who ran it.
export const SETUP_ACTOR = "agent:setup" as const;

export const SETUP_REASON_CODES = Object.freeze([
  "SETUP_ANSWER_INVALID",
  "SETUP_ANSWER_REQUIRED",
  "SETUP_BLOCKED",
  "SETUP_DEVICE_HOME_MISMATCH",
  "SETUP_ENGINE_INCOMPLETE",
  "SETUP_ENGINE_NOT_INSTALLED",
  "SETUP_INPUT_INVALID",
  "SETUP_SKILL_ENGINE_MISMATCH",
  "SETUP_SKILL_USER_EDITED",
  "SETUP_LIBRARY_CONFLICT",
  "SETUP_LIBRARY_EXISTS",
  "SETUP_MIGRATE_NOTHING",
  "SETUP_MODE_INVALID",
  "SETUP_OPTION_NOT_APPLICABLE",
  "SETUP_RECALL_SMOKE_MISSED",
  "SETUP_TARGET_UNSUPPORTED",
] as const);
export type SetupReasonCode = typeof SETUP_REASON_CODES[number];

export class SetupError extends Error {
  readonly reasonCode: SetupReasonCode;
  readonly details: Readonly<Record<string, string>>;

  constructor(reasonCode: SetupReasonCode, message: string, details: Readonly<Record<string, string>> = {}) {
    super(message);
    this.name = "SetupError";
    this.reasonCode = reasonCode;
    this.details = details;
  }
}

export function setupFail(reasonCode: SetupReasonCode, message: string, details: Readonly<Record<string, string>> = {}): never {
  throw new SetupError(reasonCode, message, details);
}

/** The five questions of a first installation, on one screen (R5). */
export const SETUP_QUESTIONS = Object.freeze(["artifacts", "cloud", "language", "navigation", "projectRoot"] as const);
export type SetupQuestionId = typeof SETUP_QUESTIONS[number];

/** Guidance only: no model choice or audited policy write is implicit in installation. */
export const SETUP_MODEL_POLICY_ONBOARDING = Object.freeze({
  hostSelection: "explicit" as const,
  defaultCategories: Object.freeze(["flagship", "main", "economy"]),
  codexPeerRequiredCategories: Object.freeze(["main", "economy"]),
  optionalModelCategories: Object.freeze(["flagship"]),
  catalogCommand: "engine-model-policy-catalog --host <host>",
  saveCommand: "engine-model-policy-set",
  persistence: "explicit-actor-and-owner-decision" as const,
});

export type SetupStep =
  | "engine"
  | "device"
  | "library"
  | "registry"
  | "skill-copies"
  | "launchers"
  | "host-hooks"
  | "writable-roots"
  | "machine-settings"
  | "managed-sections"
  | "dot-agents";

// The standard fresh wiring order. Migration writes its mapped registry entries itself, including
// migratedFrom; its later fresh-wiring pass therefore owns every step except registry.
export const WIRING_STEPS: readonly SetupStep[] = Object.freeze([
  "registry",
  "skill-copies",
  "launchers",
  "host-hooks",
  "writable-roots",
  "machine-settings",
  "managed-sections",
]);
export const MIGRATION_WIRING_STEPS: readonly SetupStep[] = Object.freeze(WIRING_STEPS.filter((step) => step !== "registry"));
