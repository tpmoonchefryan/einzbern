// SPDX-License-Identifier: Apache-2.0
import { hostCount, hostObject, hostText } from "./host-capabilities.js";

function strings(value: unknown, name: string): string[] {
  if (!Array.isArray(value)) throw new Error(name + " must be a list");
  for (const entry of value) hostText(entry, name);
  return value as string[];
}

function writeSet(value: unknown): string[] {
  const paths = strings(value, "write set");
  for (const path of paths) {
    if (path.includes("\\") || path.split("/").some(part => !part || part === "." || part === "..")) throw new Error("use canonical repository-qualified write paths");
  }
  return paths;
}

const conflicts = (a: string[], b: string[]) => a.some(x => b.some(y => x === y || x.startsWith(y + "/") || y.startsWith(x + "/")));

/** Select a maximum set of compatible authorized packages, preserving queue order for ties. */
export function planImplementationBatch(value: unknown): { selected: string[]; waiting: Record<string, string>; nextAction?: "reconcile-authorized-initiatives" | "prepare-and-dispatch" | "reconcile-attempts" } {
  const input = hostObject(value, "batch plan", ["freeSlots", "availableCandidates", "occupiedWrites", "packages", "economyRoot"]);
  const coordinated = input.economyRoot === true;
  if (input.economyRoot !== undefined && !coordinated) throw new Error("economyRoot requires explicit selection");
  const free = input.freeSlots;
  hostCount(free, "observed available slots");
  const available = new Set(strings(input.availableCandidates, "available candidate references"));
  const occupied = [...writeSet(input.occupiedWrites)];
  let unresolved = false;
  const attempts = new Set<string>();
  if (!Array.isArray(input.packages)) throw new Error("packages must be a list");
  const wait: Record<string, string> = Object.create(null);
  const eligible: { id: string; writes: string[] }[] = [];
  const ids = new Set<string>();
  for (const raw of input.packages) {
    const p = hostObject(raw, "package", ["id", "authorized", "requires", "writes", ...(coordinated ? ["prior"] : [])]);
    hostText(p.id, "package id");
    if (ids.has(p.id) || typeof p.authorized !== "boolean") throw new Error("packages require unique ids and explicit authorization state");
    ids.add(p.id);
    const writes = writeSet(p.writes);
    const missing = strings(p.requires, "required candidate references").filter(ref => !available.has(ref));
    // A prior attempt is an observation, never authorization for another start.
    if (coordinated && p.prior !== null) {
      const prior = hostObject(p.prior, "latest attempt", ["attemptId", "outcome", "evidence"]);
      hostText(prior.attemptId, "attempt ID");
      if (attempts.has(prior.attemptId)) throw new Error("duplicate worker attempt observation");
      attempts.add(prior.attemptId);
      hostText(prior.evidence, "receipt reference");
      hostText(prior.outcome, "attempt outcome");
      if (!["unknown", "running", "returned", "failed", "preparation-failed", "retry-ready"].includes(prior.outcome)) throw new Error("unknown attempt outcome");
      if (prior.outcome === "running" || prior.outcome === "unknown") {
        unresolved = true;
        occupied.push(...writes);
      }
      if (prior.outcome !== "retry-ready") {
        wait[p.id] = prior.outcome + ": " + prior.attemptId;
        continue;
      }
    }
    if (!p.authorized) wait[p.id] = "authorization";
    else if (missing.length) wait[p.id] = "missing input: " + missing.join(", ");
    else eligible.push({ id: p.id, writes });
  }
  // Occupied attempts can occur after their conflicting candidates in plan order.
  const candidates = eligible.filter(p => {
    if (!conflicts(p.writes, occupied)) return true;
    wait[p.id] = "active write conflict";
    return false;
  });
  let best: typeof eligible = [];
  const selected: typeof eligible = [];
  function choose(start: number): void {
    if (selected.length > best.length) best = [...selected];
    for (let i = start; i < candidates.length; i++) {
      if (best.length === free || selected.length + candidates.length - i <= best.length) return;
      const current = candidates[i]!;
      if (selected.some(other => conflicts(current.writes, other.writes))) continue;
      selected.push(current);
      choose(i + 1);
      selected.pop();
    }
  }
  choose(0);
  const chosen = new Set(best.map(p => p.id));
  for (const p of candidates) {
    if (!chosen.has(p.id)) wait[p.id] = best.some(other => conflicts(p.writes, other.writes)) ? "selected write conflict" : "capacity";
  }
  if (!chosen.size) return { selected: [], waiting: wait, nextAction: unresolved ? "reconcile-attempts" : "reconcile-authorized-initiatives" };
  return { selected: [...chosen], waiting: wait, ...(coordinated ? { nextAction: "prepare-and-dispatch" } : {}) };
}
