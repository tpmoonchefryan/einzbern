// SPDX-License-Identifier: Apache-2.0
import { ignoreTiersFromValues, resolveExecutionChoice } from "../../core/src/execution-policy.js";
import { WORK_OPENING_REUSE } from "../../core/src/work-content.js";
import { readMachineSettings } from "../../core/src/machine-settings.js";
import { booleanValue, fail } from "./cli-args.js";

const controllers = new Map([
  ["codex", "docs/codex-native-controller.md"],
  ["claude", "specs/host-fallback-v1.md"],
  ["dot", "specs/dot-execution-v1.md"],
  ["kiro-cli", "specs/kiro-host-v1.md"],
  ["antigravity", "docs/antigravity-swarm-controller.md"],
  ["devin", "specs/devin-host-v1.md"],
  ["opencode", "specs/opencode-host-v1.md"],
]);

export async function guide(values: Readonly<Record<string, string>>): Promise<Record<string, string | boolean>> {
  const { action } = values;
  const host = values.host === "claude-code" ? "claude" : values.host!;
  const base = { host, action: action!, grantsPermission: false };
  if (values.permission !== undefined && values.permission !== "granted" && values.permission !== "denied") fail("CLI_ARGUMENT_MALFORMED", "permission");
  if (values.permission === "denied") return { ...base, dispatch: false, next: "Stop the denied action. Continue independent authorized work." };
  if (action === "doctor" || action === "install") {
    const reference = host === "dot" ? "docs/owner-extensions.md" : controllers.get(host);
    return { ...base, reference: reference ?? "specs/installed-paths-v2.md",
      next: host === "codex" ? "Check installation separately. Use doctor --project . --codex-admission <fresh-observation> and verify hooks-present.detail.codexGuard.ready before native dispatch."
        : host === "dot" ? "Use the independent target workflow. No native hooks, lifecycle manager or sync service." : "Inspect the setup plan and doctor report. Unknown runtime evidence does not establish readiness." };
  }
  if (action === "memory") {
    const reference = host === "kiro-cli" ? "docs/kiro-specs.md" : host === "dot" ? "specs/dot-rules-v1.md" : "specs/work-practices-v1.md";
    return { ...base, reference, next: "Recall candidates. Reuse sufficient current context. Expand changed or missing records for handoff and acceptance. Record a single decision with minutes-record. Use Initiative, Epic and Story for larger goals." };
  }
  if (action === "work") return { ...base, next: WORK_OPENING_REUSE.en, reference: "specs/work-content-v1.md" };
  if (action === "handoff") return { ...base, next: "Use each target's handoff for dispatch and gates. Unresolved targets block dependent work. Require dispatchAdmitted=true and preserve the selected runner/model/effort and raw result. Evidence validation grants no execution permission.", reference: "specs/dispatch-admission-evidence-v1.md" };
  if (action === "submit") return { ...base, next: "Local queues do not exclude other devices. Refresh the full baseline and reapply before serial handoff. Verify segments before manifest, replay the destination and check release. Reconcile unknown publication before retry.", reference: "specs/shared-submit-v1.md" };
  if (action === "decision") return { ...base, next: "Record decisions as soon as identified. Verify localCommitted, verifiedReadback and delivery. Echo 已记 <minutes key> Dn or Recorded <minutes key> Dn.", reference: "specs/work-practices-v1.md" };
  if (action === "lesson") return { ...base, next: "Capture at most five new sourced lessons. Read back stable IDs and repository-relative evidence. Keep progress out of AGENTS.", reference: "specs/batch-execution-v1.md" };
  if (action === "config") return { ...base, next: "Respect scoped settings and design.authority. Changes to policy or installation require authorization.", reference: "specs/configuration-contract-v1.md" };
  if (action === "finish") return { ...base, next: "Compare original requirements, behavior and assertions. Retain raw evidence and read back work-transition. Pending delivery remains pending.", reference: "specs/batch-execution-v1.md" };
  if (action !== "execute") fail("CLI_ARGUMENT_MALFORMED", "action");
  const choice = resolveExecutionChoice({ host, ignoreTiers: ignoreTiersFromValues((await readMachineSettings()).values), economyRoot: booleanValue(values["economy-root"], "economy-root") });
  const controller = controllers.get(host);
  if (!controller) return { ...base, ...choice, dispatch: false, next: "Native capability unknown. Continue authorized local work without dispatch." };
  if (host === "dot") return { ...base, ...choice, mode: "host-managed", reference: controller,
    next: "The host controls model selection. Verify actual scope, tools and hard limits before delegation. Keep memory available." };
  return { ...base, ...choice, reference: controller, policyHost: host === "claude" ? "claude-code" : host,
    next: choice.economyRoot ? "Use one explicitly chosen Economy root. Reconcile any in-flight handoff before startup."
      : choice.ignoreTiers ? "Choose the model and work locally or delegate as needed. Keep memory enabled."
      : "Work locally or delegate as needed. Resolve configured tiers with execution-policy-resolve. Scope confirmation alone never selects a root.",
    admission: "Before dispatch check actual authorization, source scope, capacity, hard limits and live handoff. For local implementation, sourceScope names the real directory and granted writable roots. Check remote and build targets only for actions that need them. Require dispatchAdmitted from work-project-context with the execution request. Keep native receipts." };
}
