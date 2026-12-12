// SPDX-License-Identifier: Apache-2.0
import { ignoreTiersFromValues, resolveExecutionChoice } from "../../core/src/execution-policy.js";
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
  const { host, action } = values;
  const base = { host: host!, action: action!, grantsPermission: false };
  if (action === "memory") return { ...base, next: "Recall candidates. Reuse sufficient current context. Expand changed or missing records for handoff and acceptance. Record a single decision with minutes-record. Use Initiative, Epic and Story for larger goals.", reference: "specs/work-practices-v1.md" };
  if (action === "finish") return { ...base, next: "Compare original requirements, behavior and assertions. Retain raw evidence and read back work-transition. Pending delivery remains pending.", reference: "specs/batch-execution-v1.md" };
  if (action !== "execute") fail("CLI_ARGUMENT_MALFORMED", "action");
  const choice = resolveExecutionChoice({ host: host!, ignoreTiers: ignoreTiersFromValues((await readMachineSettings()).values), economyRoot: booleanValue(values["economy-root"], "economy-root") });
  const controller = controllers.get(host!);
  if (values.permission === "denied" || !controller) return { ...base, ...choice, dispatch: false,
    next: values.permission === "denied" ? "Stop the denied action. Continue independent authorized work." : "Native capability unknown. Continue authorized local work without dispatch." };
  if (values.permission !== undefined && values.permission !== "granted") fail("CLI_ARGUMENT_MALFORMED", "permission");
  return { ...base, ...choice, reference: controller,
    next: choice.economyRoot ? "Use one explicitly chosen Economy root. Reconcile any in-flight handoff before startup."
      : choice.ignoreTiers ? "Choose the model and work locally or delegate as needed. Keep memory enabled."
      : "Work locally or delegate as needed. Resolve configured tiers with execution-policy-resolve. Scope confirmation alone never selects a root.",
    admission: "Before dispatch check actual authorization, source scope, capacity, hard limits and live handoff. Require dispatchAdmitted from work-project-context with the execution request. Keep native receipts." };
}
