// SPDX-License-Identifier: Apache-2.0
import { Checkbox, ClipboardCopyButton, useEffect, useState } from "./ds/react.mjs";
import { queryPath } from "./api.mjs";
import {
  h, Button, Badge, Input, Icon, InlineAlert, Tabs, Code, TextOrJson, Dot, WorkDot, Facts,
  ReadState, Section, Split, Detail, Grid, RowTitle, Search, SearchToolbar, Options, Pages, Empty,
  rowsOf, dash, contains, displayDate, useRead, useDebounced,
} from "./ui.mjs";

const pendingKinds = [
  ["workValidation", "pendingValidate", "work", "accent"],
  ["gateProposals", "proposal", "gates", "neutral"],
  ["ruleProposals", "proposal", "rules", "neutral"],
  ["managedSections", "managed", "rules", "warning"],
  ["migratedGates", "release", "gates", "warning"],
  ["chainIdentity", "declareRole", "projects", "warning"],
];

export function pendingRows(counts = {}, t) {
  return pendingKinds.flatMap(([key, label, route, tone]) => {
    const count = counts?.[key];
    return Number.isSafeInteger(count) && count > 0 ? [{ key, kind: key, label: t(label), route, tone, count }] : [];
  });
}

export function usePendingItems(ctx, work, visible = true) {
  const { api, version, t, locale, pending } = ctx;
  const counts = visible ? pending.data?.counts : null;
  const projectId = pending.data?.projectId;
  const proposedGates = useRead(api, visible && counts?.gateProposals ? "/api/gates" : null, version);
  const ruleDetails = useRead(api, visible && (counts?.ruleProposals || counts?.managedSections) ? "/api/rules" : null, version);
  const migrated = useRead(api, counts?.migratedGates ? "/api/migrated-gates" : null, version);
  const scopedWork = rowsOf(work.data?.records).filter((entry) => !projectId || entry.projectId === projectId);
  const ruleName = (id) => rowsOf(ruleDetails.data?.rules).find((rule) => rule.id === id)?.title ??
    rowsOf(ruleDetails.data?.catalog).find((rule) => rule.id === id)?.title?.[locale === "zh-CN" ? "zh" : "en"] ?? id;
  const items = pendingRows(counts, t).flatMap((item) => {
    if (item.key === "workValidation") {
      const records = scopedWork.filter((entry) => entry.status === "pending-validate");
      if (records.length) return records.map((record) => ({ ...item, key: record.id, id: record.id,
        title: record.title, meta: record.externalKey, count: 1, action: "inspectValidation" }));
      if (work.loading) return [];
    }
    if (item.key === "managedSections" && rowsOf(ruleDetails.data?.pending).length) {
      return ruleDetails.data.pending.map((entry) => ({ ...item, key: item.key + ":" + entry.id,
        title: entry.ruleId ? ruleName(entry.ruleId) : t("managedSectionReview"),
        meta: entry.file, action: "resolve", count: 1 }));
    }
    if (item.key === "migratedGates") {
      const workKeys = new Map(scopedWork.map((record) => [record.id, record.externalKey]));
      const gates = rowsOf(migrated.data?.gates).filter((gate) => !projectId || workKeys.has(gate.workId));
      if (gates.length) return gates.map((gate) => ({ ...item, key: gate.id, title: gate.title ?? gate.id,
        meta: workKeys.get(gate.workId) ?? gate.workId,
        action: "release", count: 1, activate: () => ctx.ask({
          title: t("release"), confirm: t("release"), message: gate.title ?? gate.id, danger: true,
          fields: [
            { name: "ticket", label: t("externalTicket"), required: true },
            { name: "impact", label: t("workItemImpact"), type: "textarea", rows: 2, required: true },
            { name: "reason", label: t("reason"), type: "textarea", required: true },
          ],
          afterFields: h("p", { className: "atelier-muted" }, t("migratedReleaseFieldsStored")),
          submit: (form) => ctx.save("/api/migrated-gates/release", {
            id: gate.id, ticket: form.get("ticket"), impact: form.get("impact"), reason: form.get("reason"),
          }),
        }) }));
    }
    const source = item.key === "gateProposals" ? proposedGates.data : item.key === "ruleProposals" ? ruleDetails.data : null;
    const proposals = rowsOf(source?.proposals).filter((entry) => entry.status === "pending");
    if (proposals.length) return proposals.map((proposal) => {
      return {
        ...item, key: JSON.stringify([proposal.projectId, proposal.key]),
        title: proposal.kind === "rule" ? proposal.ruleTitle ?? ruleName(proposal.target) : proposal.title ?? proposal.name ?? proposal.target,
        proposal,
        count: 1, meta: [proposal.projectName, proposal.proposedBy, displayDate(proposal.proposedAt, locale, true)].filter(Boolean).join(" · "),
      };
    });
    if (item.key === "chainIdentity") return [{ ...item, title: t("declareRole"), meta: t("library") }];
    return [item];
  });
  return { items, loading: work.loading || proposedGates.loading || ruleDetails.loading || migrated.loading };
}

function followMemoryRow(event, selector, linkSelector = ".atelier-record-link") {
  if (event.defaultPrevented || event.target?.closest?.("button, a, input, select, textarea, [role='button']")) return;
  const row = event.target?.closest?.(selector);
  if (!row || !event.currentTarget.contains(row)) return;
  row.querySelector(linkSelector)?.click();
}

function ProposalDiff({ proposal, before, t }) {
  const payload = proposal.payload && typeof proposal.payload === "object" && !Array.isArray(proposal.payload) ? proposal.payload : {};
  const fields = [];
  if (proposal.action === "remove") {
    fields.push({ key: t("declaration"), before, after: t("removed") });
  } else {
    if (proposal.kind === "rule") {
      fields.push({ key: t("stage"), before: before?.state ? t(before.state === "disabled" ? "disabled" : "enabled") : null,
        after: t(proposal.action === "enable" ? "enabled" : "disabled") });
    }
    const optionalGateFields = proposal.kind === "gate" ? ["order", "repository", "reuse"] : [];
    const keys = new Set([...Object.keys(payload), ...optionalGateFields]);
    for (const key of keys) {
      if (JSON.stringify(before?.[key]) !== JSON.stringify(payload[key])) {
        fields.push({ key, before: before?.[key], after: payload[key] });
      }
    }
  }
  return h("div", { className: "atelier-proposal-diff" }, fields.map((field) =>
    h("div", { className: "atelier-proposal-diff-row", key: field.key },
      h("strong", null, field.key),
      h("dl", { className: "atelier-proposal-values" }, ["before", "after"].map((label) =>
        h("div", { key: label }, h("dt", { className: "atelier-muted" }, t(label)),
          h("dd", null, h(TextOrJson, { value: field[label] }))))))));
}

const approvalCopy = {
  en: (actor, activity, destination) => `The change takes effect immediately. ${actor} is recorded as the approver. You can review the approval in ${activity} and change the declaration in ${destination}.`,
  "zh-CN": (actor, activity, destination) => `批准后立即生效，批准人记为 ${actor}。可以在「${activity}」查看批准记录，并在「${destination}」修改声明。`,
  ja: (actor, activity, destination) => `承認するとすぐに適用され、承認者として ${actor} が記録されます。承認記録は「${activity}」で確認でき、宣言は「${destination}」で編集できます。`,
  ko: (actor, activity, destination) => `승인 즉시 적용되며 ${actor} 계정이 승인자로 기록됩니다. 「${activity}」에서 승인 기록을 확인하고 「${destination}」에서 선언을 수정할 수 있습니다.`,
  fr: (actor, activity, destination) => `Le changement prend effet immédiatement. ${actor} est enregistré comme approbateur. Consultez l’approbation dans « ${activity} » et modifiez la déclaration dans « ${destination} ».`,
};

function ClickableGrid(props) {
  return h("div", { className: "atelier-memory-clickable-grid", onClick: (event) => followMemoryRow(event, ".tcrn-table-shell__row") },
    h(Grid, props));
}

function PendingList({ items, t, open, decide, locale }) {
  if (!items.length) return h(Empty, { t, title: "noActions", note: "noActionsNote" });
  return h("ul", { className: "atelier-pending" }, items.map((item) =>
    h("li", { key: item.key },
      h("div", null, h(Badge, { tone: item.tone, className: "atelier-action-label tcrn-badge--wrap" }, item.label)),
      h("div", null, h("strong", null, item.title ?? t(item.route)),
        h("div", { className: "atelier-muted" }, item.meta ?? t("metaCount", { count: item.count }))),
      item.proposal ? h("div", null,
        h("details", { className: "atelier-proposal-details" },
          h("summary", null, t("proposalDetails")),
          h(Facts, { entries: [
            [t("project"), item.proposal.projectName ?? t("allProjects")],
            [t("author"), item.proposal.proposedBy],
            [t("time"), displayDate(item.proposal.proposedAt, locale)],
            [t("reason"), item.proposal.reason ?? "—"],
          ] }),
          h(ProposalDiff, { proposal: item.proposal, before: item.proposal.before, t })),
        h("div", { className: "atelier-actions" },
          h(Button, { variant: "secondary", size: "sm", onClick: () => decide(item.proposal, "approve") }, t("approve")),
          h(Button, { variant: "quiet", size: "sm", onClick: () => decide(item.proposal, "reject") }, t("reject"))))
        : h(Button, { variant: "secondary", size: "sm", onClick: () => item.activate ? item.activate() : open(item.route, item.id) },
          t(item.action ?? "inspect")))));
}

function eventSummary(event, t) {
  const { operation = "", record = {} } = event.payload ?? {};
  const value = record.value ?? {};
  const decidedBy = Array.isArray(record.decidedBy) ? record.decidedBy.filter(Boolean).join(" · ") || undefined : record.decidedBy;
  const noun = { work: "work", minutes: "minutes", project: "project", rule: "rules", knowledge: "knowledge",
    setting: "settings", variable: "variables", gate: "gates", "config-backup": "storage" }[operation.split(/[.]/u)[0]];
  const title = record.title ?? record.name ?? record.subject ?? record.key ?? record.externalKey;
  return { name: [noun && t(noun), title].filter(Boolean).join(" · ") || t("action"),
    id: record.externalKey ?? record.id ?? record.key,
    actor: event.atelierReceipt?.actorId ?? event.payload?.actor ?? event.payload?.actorId ?? value.rejectedBy ??
      value.approvedBy ?? record.actorId ?? record.authorId ?? record.recordedBy ?? value.proposedBy ?? record.proposedBy ?? decidedBy,
    surface: event.atelierReceipt?.surface ?? record.surface ?? event.payload?.surface };
}

function activityTime(value, locale) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  const today = new Date().toDateString() === date.toDateString();
  return new Intl.DateTimeFormat(locale, today ? { timeStyle: "short" } : { month: "short", day: "numeric" }).format(date);
}

function OverviewDeviceStream({ api, version, stream, deviceId, t, locale }) {
  const hasHead = typeof stream.streamId === "string" && stream.streamId.trim() !== "" &&
    typeof stream.headEventHash === "string" && stream.headEventHash.trim() !== "";
  const endpoint = hasHead ? "/api/activity?q=" + encodeURIComponent(stream.streamId) + "&offset=0" : null;
  const read = useRead(api, endpoint, version + "/" + (stream.headEventHash ?? ""));
  const records = rowsOf(read.data?.records);
  const last = hasHead ? records.find((record) => record.streamId === stream.streamId && record.eventHash === stream.headEventHash) : null;
  const occurredAt = last?.occurredAt;
  const lastWrite = !hasHead ? t("unknown") : read.loading ? t("loading") : read.error ? t("failed")
    : typeof occurredAt === "string" && occurredAt.trim() && Number.isFinite(Date.parse(occurredAt))
      ? displayDate(occurredAt, locale) : t("unknown");
  const name = typeof stream.displayName === "string" && stream.displayName.trim() ? stream.displayName
    : typeof stream.deviceId === "string" && stream.deviceId.trim() ? stream.deviceId : t("unknown");
  const summary = last ? eventSummary(last, t).name : t("unknown");
  const current = stream.deviceId === deviceId && Boolean(deviceId);
  return h("li", { className: "atelier-device-stream" },
    h("div", null,
      h("strong", null, current ? t("currentDeviceNamed", { name }) : name),
      h(Code, null, stream.streamId || t("unknown"))),
    h(Facts, { entries: [[t("engine-version"), stream.engineVersion], [t("version"), stream.sequence], [t("updated"), lastWrite],
      [t("lastWriteSummary"), summary]] }));
}

export function isLibraryUnavailable(status) {
  return status?.reasonCode === "PORTAL_STATUS_DEGRADED" && !status.workspaceId && !Array.isArray(status.library?.streams);
}

export function Overview({ ctx, primary }) {
  const { api, version, t, locale, open, library, pending, refresh } = ctx;
  const scopeKey = JSON.stringify([library?.libraryId ?? library?.id ?? null, library?.configurationProjectId ?? null]);
  const [lastStatus, setLastStatus] = useState(null);
  useEffect(() => {
    if (primary.data) setLastStatus({ scopeKey, data: primary.data, readAt: primary.readAt ?? ctx.readAt });
  }, [primary.data, primary.readAt, ctx.readAt, scopeKey]);
  const retained = lastStatus?.scopeKey === scopeKey ? lastStatus : null;
  const statusData = primary.data ?? retained?.data ?? null;
  const statusReadAt = primary.data ? primary.readAt ?? ctx.readAt : retained?.readAt;
  const visiblePrimary = { ...primary, data: statusData, readAt: statusReadAt, error: primary.error && !statusData ? primary.error : null };
  const events = useRead(api, "/api/activity", version);
  const work = useRead(api, "/api/work", version, { keepPrevious: true });
  const minutes = useRead(api, "/api/minutes", version);
  const knowledge = useRead(api, "/api/knowledge", version);
  const checks = rowsOf(statusData?.checks);
  const issues = checks.filter((check) => check.ok === false);
  const streams = rowsOf(statusData?.library?.streams);
  const currentDeviceId = checks.find((check) => check.check === "device-stream")?.detail?.deviceId;
  const unavailable = isLibraryUnavailable(statusData);
  const { items: operations } = usePendingItems(ctx, work, !unavailable);
  if (primary.error && !statusData) return h("div", null,
    h(InlineAlert, { tone: "danger", role: "alert", className: "atelier-alert atelier-overview-error" },
      h(Icon, { name: "alert-triangle" }),
      h("div", null, h("strong", null, t("readLibraryFailed", { library: library?.name ?? t("library") })),
        h("p", null, t("readLibraryHint")), h(Code, null, primary.error.reasonCode)),
      h("div", { className: "atelier-actions" },
        h(Button, { size: "sm", variant: "secondary",
          onClick: () => primary.error.reasonCode === "PORTAL_CONFIGURATION_TARGET_CHANGED" ? location.reload() : refresh() }, t("retry")),
        h(Button, { size: "sm", variant: "quiet", onClick: () => open("projects") }, t("manageProjects")))));
  const statuses = rowsOf(work.data?.records).filter((item) => inScope(item, library?.configurationProjectId, work.data.workspaceId));
  const decide = (proposal, action) => ctx.ask({
    title: t(action), confirm: t(action), message: proposal.title ?? proposal.target,
    request: action, danger: action === "reject", className: "atelier-proposal-dialog",
    beforeFields: h("div", { className: "atelier-proposal-confirmation" },
      h(Facts, { entries: [[t("project"), proposal.projectName ?? t("allProjects")],
        [t("proposer"), proposal.proposedBy], [t("time"), displayDate(proposal.proposedAt, locale)],
        [t("reason"), proposal.reason ?? "—"]] }),
      h(ProposalDiff, { proposal, before: proposal.before, t }),
      h("p", { className: "atelier-muted" }, action === "reject" ? t("rejectConsequence")
        : (approvalCopy[locale] ?? approvalCopy.en)(dash(api.actor), t("activity"), t(proposal.kind === "rule" ? "rules" : "gates")))),
    fields: action === "reject" ? [{ name: "reason", label: `${t("reject")} · ${t("reason")}`, type: "textarea", rows: 2, maxLength: 2000, hint: t("rejectReasonHint") }] : [],
    submit: (form) => {
      const reason = form.get("reason")?.trim();
      return ctx.save("/api/proposals/" + encodeURIComponent(proposal.key), {
        action, proposedAt: proposal.proposedAt, projectId: proposal.projectId ?? null, ...(reason ? { reason } : {}),
      });
    },
  });
  const scores = [
    ["active", work.data ? statuses.filter((item) => item.status === "active").length : null],
    ["pendingValidate", unavailable ? null : pending.data?.counts?.workValidation],
    ["blocked", work.data ? statuses.filter((item) => item.status === "blocked").length : null],
    ["decisions", minutes.data && !minutes.data.truncated ? rowsOf(minutes.data.records).reduce((total, record) => total + rowsOf(record.decisions).length, 0) : null],
    ["knowledge", library?.configurationProjectId
      ? knowledge.data && !knowledge.data.truncated ? rowsOf(knowledge.data.records)
        .filter((record) => inKnowledgeScope(record, library.configurationProjectId)).length : null
      : knowledge.data?.total],
    ["newDecisions", minutes.data && !minutes.data.truncated ? rowsOf(minutes.data.records)
      .filter((item) => Date.parse(item.recordedAt) >= Date.now() - 7 * 86_400_000)
      .reduce((count, item) => count + rowsOf(item.decisions).length, 0) : null],
  ];
  const knowledgeRows = rowsOf(knowledge.data?.records).filter((record) => inKnowledgeScope(record, library?.configurationProjectId));
  const emptyMemory = Boolean(work.data && minutes.data && knowledge.data && pending.data) && statuses.length === 0 &&
    rowsOf(minutes.data.records).length === 0 && knowledgeRows.length === 0 &&
    Object.values(pending.data.counts ?? {}).every((count) => count === 0);
  return h("div", { className: "atelier-overview" },
    h("div", { className: "atelier-list-pane" },
      unavailable && h(InlineAlert, { tone: "danger", role: "alert", className: "atelier-alert atelier-overview-error" },
        h(Icon, { name: "alert-triangle" }),
        h("div", null, h("strong", null, t("libraryUnavailable", { library: library?.name ?? t("library") })),
          h("p", null, t("libraryUnavailableHint")), h(Code, null, statusData.doctorReasonCode ?? statusData.reasonCode)),
        h("div", { className: "atelier-actions" },
          h(Button, { size: "sm", variant: "secondary", onClick: refresh }, t("retry")),
          h(Button, { size: "sm", variant: "quiet", onClick: () => open("projects") }, t("manageProjects")))),
      h(Section, { title: t("pending") + (!unavailable && pending.data ? " · " + operations.reduce((acc, item) => acc + item.count, 0) : "") },
        unavailable ? h(Empty, { t, title: "unavailableData", note: "unavailablePendingNote" })
          : h(ReadState, { result: pending, t }, h(PendingList, { items: operations, t, open, decide, locale }))),
      h(Section, { title: t("recent"), aside: !unavailable && h(Button, { variant: "quiet", size: "sm", onClick: () => open("activity") }, t("allActivity")) },
        unavailable ? h(Empty, { t, title: "unavailableData", note: null }) : h(ReadState, { result: events, t }, (result) => {
          const latest = rowsOf(result.records).slice(0, 5);
          return latest.length ? h("ul", { className: "atelier-events", onClick: (click) => followMemoryRow(click, ".atelier-events > li") }, latest.map((event) => {
            const item = eventSummary(event, t);
            return h("li", { key: event.id ?? event.eventHash },
              h("time", { dateTime: event.occurredAt, title: displayDate(event.occurredAt, locale), className: "atelier-mono" }, activityTime(event.occurredAt, locale)),
              h("span", null, dash(item.actor)),
              h("button", { type: "button", className: "atelier-record-link", onClick: () => open("activity", event.id ?? event.eventHash) }, item.name),
              h(Code, null, item.id));
          })) : h(Empty, { t, title: "noActivity", note: "noActivityNote" });
        }))),
    h("div", { className: "atelier-overview-aside" },
      !unavailable && h(Section, { title: t("memory") },
        h("dl", { className: "atelier-metrics" }, scores.map(([label, value]) => h("div", { key: label },
          h("dt", null, t(label)), h("dd", null, dash(value)))))),
      h(Section, { title: t("health"), aside: statusData && h(Dot, { tone: issues.length || unavailable ? "warning" : "positive" },
        t(unavailable ? "unavailableLibraryStatus" : issues.length ? "attention" : "normal")) },
        primary.loading && statusData && h("p", { className: "atelier-muted atelier-refreshing", role: "status" }, t("refreshing")),
        primary.error && statusData && h(InlineAlert, { tone: "warning", role: "alert", className: "atelier-alert atelier-overview-error" },
          h(Icon, { name: "alert-triangle" }), h("span", null, t("readLibraryFailed", { library: library?.name ?? t("library") })),
          h(Button, { size: "sm", variant: "quiet", onClick: primary.reload }, t("retry"))),
        h(ReadState, { result: visiblePrimary, t, keepPrevious: true }, h(Facts, { entries: [
          ...(issues.length ? [[t(issues[0].check), h(Button, { variant: "quiet", size: "sm", onClick: () => open("health") }, t("inspect"))]] : []),
      [t("check"), checks.length ? h(Dot, { tone: issues.length || unavailable ? "warning" : "positive" }, (checks.length - issues.length) + " / " + checks.length) : null],
          [t("engine"), statusData?.engineVersion],
          ...(unavailable ? [[t("libraryLocation"), library?.libraryPath]] : []),
          [t("ago"), statusData ? displayDate(statusReadAt, locale, true) : null],
        ] }))),
      !unavailable && h(Section, { title: t("devices") },
        streams.length ? h("ul", { className: "atelier-checks" }, streams.slice(0, 5).map((stream) =>
          h(OverviewDeviceStream, { key: stream.streamId ?? stream.deviceId, api, version, stream, deviceId: currentDeviceId, t, locale })))
          : h("p", { className: "atelier-muted" }, t("noRecords"))),
      !unavailable && emptyMemory && h(Section, { title: t("startHere") },
        h("p", { className: "atelier-muted" }, t("overviewStart")),
        h(Button, { size: "sm", variant: "quiet", onClick: () => open("rules") }, t("viewRules")))));
}

function references(record) {
  const relation = record?.involvedProjects;
  return rowsOf(relation?.targets ?? relation);
}

export function inScope(record, id, libraryId) {
  return !id || record.projectId === id || references(record).some((member) => member === id
    || (member?.projectId === id && (!member.libraryId || member.libraryId === libraryId)));
}

const targetKey = (target) => JSON.stringify([target.libraryId, target.projectId ?? target]);
const referenceOf = ({ libraryId, projectId }) => ({ libraryId, projectId });

// A saved target may have disappeared from the catalog. Keep it visible until explicitly removed.
export function projectChoices(catalog, parent, selected) {
  const allowed = parent?.state === "selected" ? new Set(parent.targets.map(targetKey)) : null;
  const options = new Map();
  for (const item of rowsOf(catalog.targets)) {
    if (parent?.state !== "coordination-only" && (!allowed || allowed.has(targetKey(item)))) options.set(targetKey(item), item);
  }
  for (const item of selected) {
    const key = targetKey(item);
    if (!options.has(key)) {
      const excluded = rowsOf(catalog.excluded).find((entry) => targetKey(entry) === key);
      options.set(key, { ...excluded, ...item, unavailable: true });
    }
  }
  return [...options.values()];
}

function ProjectFields({ ctx, initial, parent }) {
  const { api, version, t } = ctx;
  const [mode, setMode] = useState(initial?.state ?? "undecided");
  const [selected, setSelected] = useState(rowsOf(initial?.targets));
  const choosing = mode === "selected";
  const catalog = useRead(api, choosing ? "/api/project-targets" : null, version);
  const valid = !choosing || (catalog.data && selected.length > 0);
  const choices = [["undecided", t("projectUndecided")], ["coordination-only", t("coordinationOnly")]];
  if (parent?.state !== "coordination-only" || initial?.state === "selected") choices.push(["selected", t("selectDevelopment")]);
  return h("div", { className: "atelier-field" },
    h(Options, { label: t("involvedProjects"), value: mode, onChange: setMode, choices }),
    h("span", { className: "atelier-field-hint" }, t("projectTargetHint")),
    !choosing && initial?.state === "selected" && h(InlineAlert, { tone: "warning" }, t("clearProjectLinks")),
    valid && h("input", { type: "hidden", name: "involvedProjects", value: JSON.stringify({ state: mode, targets: choosing ? selected : [] }), readOnly: true }),
    choosing && h(ReadState, { result: catalog, t }, (data) => {
      const options = projectChoices(data, parent, initial?.targets ?? []);
      return h("div", { className: "atelier-field" },
        options.map((item) => {
          const key = targetKey(item);
          const checked = selected.some((ref) => targetKey(ref) === key);
          const role = item.unavailable ? [t(item.role || "unavailableData"), t("savedReference")].join(" · ") : t("developmentProject");
          return h("div", { key },
            h("label", { className: "atelier-actions" },
              h(Checkbox, { checked, "aria-label": [item.name, role, item.libraryId, item.projectId].filter(Boolean).join(" · "),
                onChange: () => setSelected(checked ? selected.filter((ref) => targetKey(ref) !== key) : [...selected, referenceOf(item)]) }),
              h("span", null, item.name ?? item.projectId), h("span", { className: "atelier-muted" }, role)),
            h("details", { className: "atelier-muted" }, h("summary", null, t("detail")),
              h(Code, null, item.libraryId), h("br"), h(Code, null, item.projectId)));
        }),
        !selected.length && h(InlineAlert, { tone: "warning" }, t(options.length ? "chooseTarget" : "noDevelopmentTargets")),
        rowsOf(data.excluded).length > 0 && h("details", null, h("summary", null, t("excludedTargets")),
          h("p", null, t("checkTargetRole")),
          data.excluded.map((item) => h("div", { key: targetKey(item) },
            [item.name, t(item.role || "unavailableData"), item.libraryId, item.projectId].filter(Boolean).join(" · ")))));
    }));
}

function selectionFrom(form) {
  const selection = form.get("involvedProjects");
  return selection ? JSON.parse(selection) : null;
}

function WorkProjects({ ctx, record, records, data, projectName, disabled }) {
  const { t, ask, save } = ctx;
  const relation = data.projectContexts?.involvedProjects ?? record.involvedProjects;
  const contexts = rowsOf(data.projectContexts?.contexts);
  const parent = records.get(record.parentId)?.involvedProjects;
  const edit = (event) => ask({
    title: t("involvedProjects"), message: record.title,
    beforeFields: h(ProjectFields, { ctx, initial: relation, parent }),
    submit: (form) => {
      const involvedProjects = selectionFrom(form);
      if (!involvedProjects) return false;
      const saved = new Set(relation.targets.map(targetKey));
      if (relation.state === involvedProjects.state && saved.size === involvedProjects.targets.length
        && involvedProjects.targets.every((item) => saved.has(targetKey(item)))) return true;
      return save("/api/work/involved-projects", { id: record.id, revision: record.revision, involvedProjects });
    },
  }, event.currentTarget);
  const editable = !["done", "cancelled"].includes(record.status) && relation?.state;
  return h(Section, { title: t("involvedProjects"),
    aside: editable && h(Button, { size: "sm", variant: "quiet", onClick: edit,
      disabled: disabled || data.record?.revision !== record.revision, disabledReason: t("loading") }, t("edit")) },
  !references(record).length && h("span", { className: "atelier-muted" },
    t(relation?.state === "coordination-only" ? "coordinationOnly" : "projectUndecided")),
  references(record).map((item) => {
    const key = targetKey(item);
    const context = contexts.find((entry) => entry.reference && targetKey(entry.reference) === key);
    const roleProblem = context?.reason === "coordination-is-not-development" || context?.reason === "chain-role-unclassified";
    const problem = roleProblem ? "checkTargetRole" : context?.readiness?.gates?.ready === false ? "missingTargetGates"
      : context && !context.readiness ? "checkTargetRegistration" : null;
    const related = problem && [...records.values()].filter((other) => references(other).some((ref) => targetKey(ref) === key));
    return h("div", { key }, h("strong", null, context?.name ?? projectName(item)),
      problem && h(InlineAlert, { tone: "warning" }, h("div", null,
        context.role && t(context.role) + " · ", t(problem),
        h("details", null, h("summary", null, t("targetReferences", { count: related.length })),
          h(Code, null, [item.libraryId, item.projectId, context.readiness?.gates?.missing?.join(", ") || context.reason || context.status].join(" · ")),
          h("p", null, related.map((work) => work.externalKey ?? work.id).join(" · "))))));
  }));
}

export const differentStatus = {
  notDone: (state) => ["planned", "ready", "active", "blocked", "pending-validate", "pending-owner-acceptance", "validated"].includes(state),
  pendingValidate: (state) => ["pending-validate", "pending-owner-acceptance"].includes(state),
  blocked: (state) => state === "blocked",
  planned: (state) => state === "planned",
  complete: (state) => state === "done",
  all: () => true,
};

function arrangedWork(all, selected, flat, collapsed) {
  if (flat) return selected.map((record) => ({ record, depth: 0 }));
  const known = new Map(all.map((record) => [record.id, record]));
  const visible = new Set(selected.map((record) => record.id));
  for (const record of selected) {
    let parent = record.parentId;
    while (known.has(parent) && !visible.has(parent)) {
      visible.add(parent);
      parent = known.get(parent).parentId;
    }
  }
  const children = new Map();
  for (const record of all) {
    if (!visible.has(record.id)) continue;
    const parent = visible.has(record.parentId) ? record.parentId : null;
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(record);
  }
  const visit = (parent, depth) => (children.get(parent) ?? []).flatMap((record) => {
    const branch = children.has(record.id);
    const expanded = branch && !collapsed.has(record.id);
    return [{ record, depth, branch, expanded }, ...(expanded ? visit(record.id, depth + 1) : [])];
  });
  return visit(null, 0);
}

const draftParentKinds = { Epic: "Initiative", Story: "Epic" };

function WorkDraft({ ctx, projectId, records, close }) {
  const { api, version, t, locale } = ctx;
  const [kind, setKind] = useState("Initiative");
  const [selectedParent, setParent] = useState("");
  const [variant, setVariant] = useState("standard");
  const parentKind = draftParentKinds[kind];
  const parents = parentKind ? records.filter((record) => record.projectId === projectId && record.kind === parentKind
    && !["done", "cancelled"].includes(record.status)) : [];
  const parentId = parents.some((record) => record.id === selectedParent) ? selectedParent : "";
  const read = useRead(api, queryPath("/api/work/draft", { projectId, kind, parentId, variant }), version);

  const save = (draft, trigger) => ctx.ask({
    title: t("workDraft"),
    afterFields: h(ProjectFields, { ctx, parent: parents.find((item) => item.id === parentId)?.involvedProjects }),
    fields: [
      { name: "externalKey", label: t("workDraftExternalKey"), required: true },
      { name: "title", label: t("title"), required: true },
      { name: "content", label: t("content"), type: "textarea", rows: 10, required: true, value: JSON.stringify(draft.content, null, 2) },
    ],
    submit: async (form) => {
      const involvedProjects = selectionFrom(form);
      if (!involvedProjects) return false;
      const result = await ctx.save("/api/work/content", {
        projectId, kind, parentId, externalKey: form.get("externalKey").trim(), title: form.get("title").trim(),
        ...(involvedProjects.state === "undecided" ? {} : { involvedProjects }),
        content: JSON.parse(form.get("content")),
      });
      if (result?.record?.id) ctx.open("work", result.record.id);
      return result;
    },
  }, trigger);

  return h(Section, { title: t("workDraft"), aside: h(Button, { size: "sm", variant: "quiet", onClick: close }, t("close")) },
    h(SearchToolbar, null,
      h(Options, { label: t("kind"), value: kind, choices: ["Initiative", "Epic", "Story"].map((type) => [type, type]),
        onChange: (value) => { setKind(value); setParent(""); setVariant("standard"); } }),
      parentKind && h(Options, { label: t("workDraftParent"), value: parentId, onChange: setParent,
        choices: [["", t("workDraftParent")], ...parents.map((record) => [record.id, record.externalKey + " · " + record.title])] }),
      kind === "Story" && h(Options, { label: t("detail"), value: variant, onChange: setVariant,
        choices: [["standard", t("work")], ["defect", t("workDraftDefect")]] })),
    h(ReadState, { result: read, t }, (draft) => {
      const language = locale === "zh-CN" ? "zh" : "en";
      const guidance = draft.openingGuidance;
      const enabled = draft.contentPolicy && draft.contentTemplate && draft.contentRolloutReadiness?.ready;
      return h("div", { className: "atelier-prose" },
        guidance && h("p", { lang: language, "data-work-opening": "" },
          [guidance.reuseFirst[language], guidance.purpose[language], guidance.openWhen[language]].join(" ")),
        h("details", null, h("summary", null, t("workDraftTemplate")), h(TextOrJson, { value: {
          template: draft.contentTemplate, inherited: draft.inheritedContext, missing: draft.missing, rollout: draft.contentRolloutReadiness,
        } })),
        enabled ? h(Button, { size: "sm", variant: "primary", disabled: Boolean(parentKind && !parentId),
          disabledReason: t("workDraftParent"), onClick: (event) => save(draft, event.currentTarget) }, t("save"))
          : h(InlineAlert, { tone: "neutral" }, t("workDraftNotReady")));
    }));
}

function reviewCriteria(data) {
  const acceptance = rowsOf(data?.content?.acceptance);
  const evidence = rowsOf(data?.content?.evidence);
  const digests = rowsOf(data?.workContent?.records).find((item) => item.workId === data?.record?.id)?.acceptanceMeaningDigests;
  const codeVersion = data?.content?.completion?.codeVersion;
  if (!acceptance.length && typeof data?.fields?.acceptance === "string" && data.fields.acceptance.trim()) {
    return [{ id: "acceptance", label: data.fields.acceptance }];
  }
  return acceptance.map((entry) => {
    const matchesAcceptance = (item) => item.acceptanceId === entry.id && item.acceptanceVersion === entry.version &&
      item.requirement?.workId === entry.requirement?.workId && item.requirement?.requirementId === entry.requirement?.requirementId &&
      item.requirement?.version === entry.requirement?.version && item.codeVersion === codeVersion;
    const ownerVisualStub = evidence.findLast((item) => item.kind === "owner-visual" && item.acceptanceId === entry.id);
    const requiresOwnerVisual = Boolean(ownerVisualStub) || /owner[ -]?visual|visual review/i.test(entry.method ?? "");
    const currentEvidence = evidence.findLast((item) => matchesAcceptance(item) && item.meaningDigest && item.meaningDigest === digests?.[entry.id]
      && (!requiresOwnerVisual || item.kind === "owner-visual"));
    return { id: entry.id, label: entry.expected || entry.scenario, acceptance: entry, evidence: currentEvidence,
      ownerVisualStub, requiresOwnerVisual };
  });
}

export function Work({ ctx, primary }) {
  const { api, version, t, locale, recordId, open, library, layout, ask } = ctx;
  const scopeKey = JSON.stringify([library?.libraryId ?? library?.id ?? null, library?.configurationProjectId ?? null]);
  const [lastWork, setLastWork] = useState(null);
  const [draftScope, setDraftScope] = useState(null);
  const draftProject = library?.configurationProjectId ?? library?.projectId;
  useEffect(() => {
    if (primary.data) setLastWork({ scopeKey, data: primary.data });
  }, [primary.data, scopeKey]);
  const retained = lastWork?.scopeKey === scopeKey ? lastWork.data : null;
  const workData = primary.error ? null : primary.data ?? retained;
  const visiblePrimary = { ...primary, data: workData };
  const [tab, setTab] = useState("all");
  const [filter, setFilter] = useState("");
  const [kind, setKind] = useState("");
  const [collapsed, setCollapsed] = useState(new Set());
  const toggleBranch = (id) => setCollapsed((current) => {
    const next = new Set(current);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const all = rowsOf(workData?.records);
  const libraryId = workData?.workspaceId ?? library?.libraryId;
  const scoped = all.filter((record) => inScope(record, library?.configurationProjectId, libraryId));
  const recordsById = new Map(all.map((item) => [item.id, item]));
  const searchMatches = scoped.filter((record) => contains([record.title, record.externalKey, record.id].join(" "), filter)
    && (!kind || record.kind === kind) && differentStatus[tab](record.status));
  const rows = arrangedWork(all, searchMatches, layout === "list", filter || kind ? new Set() : collapsed);
  const emptyProject = scoped.length === 0 && !filter && !kind;
  // A route-selected record is visible only while it still belongs to the filtered result set.
  // This prevents a stale deep link from leaving actionable detail beside a different search.
  const record = searchMatches.find((item) => item.id === recordId) ?? (recordId ? undefined : rows[0]?.record);
  const read = useRead(api, record?.id ? queryPath("/api/work/content", { id: record.id }) : null, version);
  const projectNames = new Map(rowsOf(ctx.catalog.data?.projects).map((item) => [item.id, item.name]));
  const projectName = (ref) => ref.libraryId && ref.libraryId !== libraryId
    ? [ref.name ?? ref.projectId, ref.libraryId].join(" · ") : projectNames.get(ref.projectId ?? ref) ?? ref.name ?? ref.projectId ?? ref;
  const involved = (item) => references(item).map(projectName).join(" · ");
  const validation = (status, trigger) => {
    const accepting = status === "validated";
    const criteria = accepting ? reviewCriteria(read.data) : [];
    const missingVisual = criteria.filter((item) => item.requiresOwnerVisual && item.evidence?.outcome !== "satisfied");
    const fields = accepting ? [
      { name: "summary", label: t("reviewNote"), hint: t("reviewNoteOptionalHint") },
      ...missingVisual.flatMap((item, index) => [
        { name: "locator-" + index, label: t("evidenceLocator") + " · " + item.label },
        { name: "actual-" + index, label: t("observedResult") + " · " + item.label, type: "textarea", rows: 2 },
      ]),
    ] : [{ name: "summary", label: t("returnReason"), type: "textarea", rows: 3, required: true,
      placeholder: t("returnReasonPlaceholder"), hint: t("returnReasonHint") }];
    ask({
      className: "atelier-work-dialog",
      title: t(accepting ? "acceptWorkTitle" : "returnWorkTitle", { title: record.title }),
      message: t(accepting ? "acceptWorkNote" : "returnWorkNote"),
      confirm: t(accepting ? "validate" : "returnWork"),
      beforeFields: criteria.length > 0 && h("ul", { className: "atelier-review-criteria" }, criteria.map((item) => h("li", { key: item.id },
        h("span", null, item.label),
        item.evidence?.outcome === "satisfied"
          ? h(Dot, { tone: "positive" }, t(item.evidence.kind === "machine" ? "machineChecked" : "ownerVisualConfirmed"))
          : item.requiresOwnerVisual && h(Dot, { tone: "warning" }, t("ownerVisualPending"))))),
      afterFields: accepting && missingVisual.length > 0
        ? h(InlineAlert, { tone: "warning", role: "alert" }, t("noAcceptanceEvidence"))
        : !accepting && h(InlineAlert, { tone: "neutral" }, t("returnModelNote")),
      fields,
      submit: (form) => {
        const note = form.get("summary")?.trim();
        const validationReport = note || (accepting ? t("reviewNoteDefault") : undefined);
        const evidence = missingVisual.flatMap((item, index) => {
          const locator = form.get("locator-" + index).trim();
          const actual = form.get("actual-" + index).trim();
          if (!locator || !actual) return [];
          return [{
            acceptanceId: item.acceptance.id,
            acceptanceVersion: item.acceptance.version,
            requirement: item.acceptance.requirement,
            codeVersion: read.data?.content?.completion?.codeVersion,
            locator, actual, outcome: "satisfied", kind: "owner-visual",
          }];
        });
        return ctx.save("/api/work/validation", {
          id: record.id, revision: record.revision, status, ...(validationReport ? { summary: validationReport } : {}), ...(evidence.length ? { evidence } : {}),
        });
      },
    }, trigger);
  };
  const detail = record && h(Detail, { title: record.title, eyebrow: record.externalKey,
    actions: !primary.loading && record.status === "pending-validate" && [
      h(Button, { key: "validate", size: "sm", variant: "primary", disabled: read.loading || Boolean(read.error),
        disabledReason: t(read.error ? "failed" : "loading"), onClick: (event) => validation("validated", event.currentTarget) }, t("validate")),
      h(Button, { key: "return", size: "sm", variant: "secondary", onClick: (event) => validation("active", event.currentTarget) }, t("returnWork")),
    ] },
    h(Facts, { entries: [
      [t("stage"), h(WorkDot, { status: record.status, closureReady: record.closureReady, t })], [t("kind"), record.kind],
      [t("workOwner"), projectNames.get(record.projectId) ?? record.projectId], [t("updated"), displayDate(record.updatedAt ?? record.createdAt, locale)],
    ] }),
    read.data && h(WorkProjects, { ctx, record, records: recordsById, data: read.data, projectName, disabled: primary.loading }),
    record.parentId && h(Section, { title: t("hierarchy") },
      h("div", { className: "atelier-actions atelier-work-parent" },
        h(Button, { size: "sm", variant: "quiet", onClick: () => open("work", record.parentId) },
          recordsById.get(record.parentId)?.title ?? record.parentId), h(Code, null, record.parentId))),
    record.lease?.actorId && h(Section, { title: t("lease"), aside: h(Button, { size: "sm", variant: "quiet", onClick: () =>
      ask({ title: t("release"), message: record.title, danger: true, submit: () => ctx.save("/api/work/lease-release", { id: record.id }) }) }, t("release")) },
    h(Code, null, record.lease.actorId)),
    h(ReadState, { result: read, t }, (data) => {
      const content = data.content;
      const relations = data.relations?.forward ?? {};
      const relationEntries = Object.entries(relations).filter(([, targets]) => Array.isArray(targets) && targets.length > 0);
      const sourceDetails = {
        source: content?.source ?? data.fields?.source ?? "none",
        sourceStatus: rowsOf(data.workContent?.records).find((entry) => entry.workId === record.id)?.sourceStatus,
      };
      return h("div", { className: "atelier-prose" },
        (content?.goal ?? record.summary) && h(Section, { title: t("summary") }, h(TextOrJson, { value: content?.goal ?? record.summary })),
        content?.scope && h(Section, { title: t("scope") }, h(TextOrJson, { value: content.scope })),
        h(Section, { title: t("source") }, h(TextOrJson, { value: sourceDetails })),
        relationEntries.length > 0 && h(Section, { title: t("relatedRecords") },
          h("ul", { className: "atelier-memory-links" }, relationEntries.flatMap(([relation, targets]) => targets.map((target) => {
            const id = String(target).split("#")[0];
            const isDecision = id.startsWith("minutes:");
            const destination = isDecision ? "minutes" : id.startsWith("knowledge:") ? "knowledge" : "work";
            return h("li", { key: relation + ":" + target },
              h("span", null, relation + " · "),
              h(Button, { size: "sm", variant: "quiet", onClick: () => open(destination, id) }, target));
          })))),
        rowsOf(data.workContent?.records).length > 1 && h(Section, { title: t("scope") },
          h(TextOrJson, { value: data.workContent.records.map(({ workId, externalKey, relation, sourceStatus, scope }) =>
            ({ workId, externalKey, relation, sourceStatus, scope })) })),
        rowsOf(content?.acceptance).length > 0
          ? h(Section, { title: "Acceptance criteria" }, h("ol", null, content.acceptance.map((entry) => h("li", { key: entry.id }, entry.scenario ?? entry.expected))))
          : typeof data.fields?.acceptance === "string" && data.fields.acceptance.trim()
            ? h(Section, { title: "Acceptance criteria" }, h(TextOrJson, { value: data.fields.acceptance })) : null);
    }));
  return h(Tabs, {
    label: t("work"), selectedId: tab, onSelect: (id) => { setTab(id); setCollapsed(new Set()); if (recordId) open("work"); },
    items: Object.entries(differentStatus).map(([id, include]) => ({ id, label: t(id) + " " + scoped.filter((record) => include(record.status)).length })),
  }, h(Split, { aside: detail },
    h(SearchToolbar, null,
      h(Search, { value: filter, onChange: setFilter, label: t("searchTitle") }),
      h(Options, { label: t("kind"), value: kind, onChange: setKind, choices: [["", t("all")], ["Initiative", "Initiative"], ["Epic", "Epic"], ["Story", "Story"], ["Subtask", "Subtask"]] }),
      draftProject && draftScope !== scopeKey && h(Button, { size: "sm", variant: "secondary", onClick: () => setDraftScope(scopeKey) }, t("workDraft"))),
    draftProject && draftScope === scopeKey && h(WorkDraft, { key: scopeKey, ctx, projectId: draftProject, records: all, close: () => setDraftScope(null) }),
    h(ReadState, { result: visiblePrimary, t, keepPrevious: true },
    h(ClickableGrid, { label: t("work"), t, columns: [["name", "work", "minmax(16rem, 1fr)"], ["stage", "stage", "13rem"], ["scope", "project", "9rem"], ["lease", "lease", "7.5rem"], ["updated", "updated", "8rem"]],
      rows: rows.map(({ record: entry, depth, branch, expanded }) => ({
        id: entry.id,
        name: h(RowTitle, { id: entry.externalKey, title: entry.title, depth, selected: record?.id === entry.id, onSelect: () => open("work", entry.id),
          disclosure: branch && !filter && !kind ? { expanded, label: t(expanded ? "collapse" : "expand") + " " + entry.title,
            toggle: () => toggleBranch(entry.id) } : null }),
        stage: h(WorkDot, { status: entry.status, closureReady: entry.closureReady, t }), scope: dash(involved(entry) || projectNames.get(entry.projectId)),
        lease: dash(entry.lease?.actorId), updated: h(Code, null, displayDate(entry.updatedAt ?? entry.createdAt, locale, true)),
      })),
      emptyState: rows.length === 0 && (emptyProject
        ? h("div", { className: "atelier-work-empty" },
          h(Empty, { t, title: "workEmptyTitle", note: "workEmptyNote" }),
          h(Button, { size: "sm", variant: "secondary", onClick: () => open("projects") }, t("manageProjects")))
        : h(Empty, { t })),
    }))));
}

function decisionState(decision) {
  if (decision.withdrawn || decision.state === "withdrawn" || decision.obsoleteReason === "withdrawn"
    || (decision.status === "obsolete" && decision.supersededBy === null)) return "withdrawn";
  return decision.supersededBy || decision.state === "superseded" || decision.status === "obsolete" ? "superseded" : "valid";
}

export function Minutes({ ctx }) {
  const { api, version, t, locale, open, recordId, library } = ctx;
  const [tab, setTab] = useState("valid");
  const [query, setQuery] = useState("");
  const [offset, setOffset] = useState(0);
  const [author, setAuthor] = useState("");
  const search = useDebounced(query);
  const result = useRead(api, queryPath("/api/minutes", { q: search, offset, status: tab === "valid" ? "valid" : "all" }), version);
  const work = useRead(api, "/api/work", version);
  const workNames = new Map(rowsOf(work.data?.records).map((entry) => [entry.id, entry.title ?? entry.externalKey ?? entry.id]));
  const all = rowsOf(result.data?.records).filter((record) => inScope(record, library?.configurationProjectId, library?.libraryId));
  const authors = [...new Set(all.flatMap((record) => rowsOf(record.decidedBy)))];
  const records = all.map((record) => ({ ...record, decisions: rowsOf(record.decisions).filter((decision) => tab === "all" || decisionState(decision) === tab) }))
    .filter((record) => record.decisions.length > 0 && (!author || rowsOf(record.decidedBy).includes(author)));
  const pageSelected = records.find((row) => row.id === recordId);
  const directRead = useRead(api, recordId && !pageSelected
    ? queryPath("/api/minutes/detail", { id: recordId }) : null, version);
  const directRecord = directRead.data?.record;
  const directSelected = directRecord && inScope(directRecord, library?.configurationProjectId, library?.libraryId)
    && (!author || rowsOf(directRecord.decidedBy).includes(author))
    ? { ...directRecord, decisions: rowsOf(directRecord.decisions).filter((decision) => tab === "all" || decisionState(decision) === tab) }
    : null;
  const selected = pageSelected ?? directSelected ?? (recordId ? undefined : records[0]);
  const detail = selected && h(Detail, { title: selected.title, eyebrow: selected.externalKey },
    h(Facts, { entries: [[t("author"), rowsOf(selected.decidedBy).join(" · ")], [t("time"), displayDate(selected.recordedAt, locale)]] }),
    selected.summary && h(TextOrJson, { value: selected.summary }),
    h(Section, { title: t("linkedWork") }, rowsOf(selected.linkedWorkIds).length
      ? h("ul", { className: "atelier-memory-links" }, rowsOf(selected.linkedWorkIds).map((id) => h("li", { key: id },
        h(Button, { size: "sm", variant: "quiet", onClick: () => open("work", id) }, workNames.get(id) ?? id), h(Code, null, id))))
      : h("p", { className: "atelier-muted" }, t("noRecords"))),
    selected.decisions.map((decision) => {
      const citation = selected.id + "#D" + decision.number;
      return h(Section, { key: decision.number, title: "D" + decision.number + (decision.title ? " · " + decision.title : ""),
        aside: h("div", { className: "atelier-actions" },
          h(Badge, { tone: "neutral" }, t(decisionState(decision))),
          h(ClipboardCopyButton, { text: citation, ariaLabel: citation, idleLabel: t("copy"), locale, size: "sm", variant: "quiet" })) },
        rowsOf(decision.tags).length > 0 && h("p", { className: "atelier-muted" }, decision.tags.join(" · ")),
        h(TextOrJson, { value: decision.text }));
    }));
  return h(Tabs, {
    label: t("minutes"), selectedId: tab, onSelect: (value) => { setTab(value); setOffset(0); setAuthor(""); },
    items: ["valid", "superseded", "withdrawn", "all"].map((id) => ({ id, label: t(id) })),
  }, h(Split, { aside: detail },
    h(SearchToolbar, { note: t("minutesNote") }, h(Search, { value: query, onChange: (value) => { setQuery(value); setOffset(0); }, label: t("searchMinutes") }),
      h(Options, { label: t("author"), value: author, onChange: setAuthor, choices: [["", t("all")], ...authors.map((value) => [value, value])] })),
    h(ReadState, { result, t }, h(ClickableGrid, { label: t("minutes"), t,
      columns: [["name", "minutes", "minmax(16rem, 1fr)"], ["number", "decisions", "4.5rem"], ["work", "linkedWork", "9rem"], ["author", "author", "10rem"], ["time", "time", "7rem"]],
      rows: records.map((row) => ({ id: row.id,
        name: h(RowTitle, { id: row.externalKey, title: row.title, selected: selected?.id === row.id, onSelect: () => open("minutes", row.id) }),
        number: row.decisions.length, work: rowsOf(row.linkedWorkIds).length
          ? h("span", { className: "atelier-inline-links" }, rowsOf(row.linkedWorkIds).map((id) => h(Button, { key: id, size: "sm", variant: "quiet", onClick: () => open("work", id) }, workNames.get(id) ?? id)))
          : dash(null), author: dash(rowsOf(row.decidedBy).join(" · ")),
        time: h(Code, null, displayDate(row.recordedAt, locale, true)),
      })),
    })),
    h(Pages, { offset, more: result.data?.truncated, size: 24, onOffset: setOffset, t })));
}

export function inKnowledgeScope(record, projectId) {
  return !projectId || record.scope !== "project" || record.projectId === projectId;
}

export function Knowledge({ ctx }) {
  const { api, version, t, locale, open, recordId, library } = ctx;
  const [tab, setTab] = useState("valid");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const result = useRead(api, queryPath("/api/knowledge", { status: tab }), version);
  const all = rowsOf(result.data?.records).filter((row) => inKnowledgeScope(row, library?.configurationProjectId));
  const categories = [...new Set(all.map((row) => row.category).filter(Boolean))];
  const records = all.filter((entry) => (!category || category === entry.category)
    && contains([entry.subject, entry.summary, ...rowsOf(entry.sourceReferences)].join(" "), query));
  const listedSelection = recordId ? all.find((row) => row.id === recordId) : records[0];
  // Explicit detail routes and relationships can cross status tabs without adding rows to the list.
  const needsOtherStatuses = (recordId && !listedSelection) || listedSelection?.supersedes || listedSelection?.removal?.supersededBy;
  const otherStatuses = useRead(api, result.data && tab !== "all" && needsOtherStatuses
    ? queryPath("/api/knowledge", { status: "all" }) : null, version);
  const relatedRecords = tab === "all" ? all : rowsOf(otherStatuses.data?.records)
    .filter((record) => inKnowledgeScope(record, library?.configurationProjectId));
  const selected = listedSelection ?? relatedRecords.find((row) => row.id === recordId);
  const knowledgeLink = (id) => {
    const record = relatedRecords.find((row) => row.id === id);
    return record
      ? h(Button, { size: "sm", variant: "quiet", onClick: () => open("knowledge", id) }, record.subject ?? id)
      : h(Code, null, id);
  };
  const removed = selected?.status === "removed";
  const removal = selected?.removal;
  const removalSource = removal?.supersededBy ? knowledgeLink(removal.supersededBy)
    : removal?.eventHash ? h(Code, null, removal.eventHash) : t("unknown");
  const projectNames = new Map(rowsOf(ctx.catalog.data?.projects).map((entry) => [entry.id, entry.name]));
  const [readBody, setReadBody] = useState(null);
  const requestedBody = !removed && readBody?.version === version && selected?.id === readBody.id ? readBody.id : null;
  const body = useRead(api, requestedBody ? queryPath("/api/knowledge/body", { id: requestedBody }) : null, version);
  const relationships = selected ? [
    ["linkedWork", rowsOf(selected.linkedWorkIds), "work"],
    ["decisions", rowsOf(selected.linkedDecisionIds), "minutes"],
    ["evidence", rowsOf(selected.linkedEvidenceIds), null],
    ["gates", rowsOf(selected.linkedGateIds), "gates"],
    ["supersedes", typeof selected.supersedes === "string" && selected.supersedes ? [selected.supersedes] : [], "knowledge"],
  ].filter(([, ids]) => ids.length > 0) : [];
  const detail = selected && h(Detail, { title: selected.subject, eyebrow: selected.externalKey ?? selected.id,
    actions: removed && h(Button, { size: "sm", variant: "quiet", onClick: () => open("knowledge") }, t("list")) },
    removed ? h(Facts, { entries: [
      [t("stage"), h(Dot, { tone: "warning" }, t("removed"))],
      [t("source"), removalSource],
      [t("reason"), removal?.basis ?? removal?.reason],
      [t("author"), removal?.actor],
      [t("time"), displayDate(removal?.removedAt, locale)],
    ] }) : h(Facts, { entries: [[t("category"), selected.category], [t("owner"), selected.accountableOwnerId],
      [t("tags"), rowsOf(selected.tags).join(" · ") || null],
      [t("scopeKind"), selected.scope === "project" ? t("project") : selected.scope === "library" ? t("library") : dash(selected.scope)],
      [t("project"), selected.projectId ? projectNames.get(selected.projectId) ?? selected.projectId : t("allProjects")],
      [t("roleVisibility"), rowsOf(selected.roleScopes).length ? rowsOf(selected.roleScopes).join(" · ") : t("noRoleRestriction")],
      [t("source"), rowsOf(selected.sourceReferences).join(" · ")], [t("updated"), displayDate(selected.updatedAt ?? selected.lastVerified, locale)]] }),
    selected.sourceProvenance && h("p", { className: "atelier-muted" }, selected.sourceProvenance),
    selected.summary && h(TextOrJson, { value: selected.summary }),
    relationships.length > 0 && h(Section, { title: t("relatedRecords") },
      !removed && h("p", { className: "atelier-muted" }, t("knowledgeRelationsNote")),
      h("ul", { className: "atelier-memory-links" }, relationships.flatMap(([label, ids, route]) => ids.map((reference) => {
        const [id, decision] = String(reference).split("#");
        return h("li", { key: label + ":" + reference }, h("span", null, t(label) + " · "),
          route === "knowledge" ? knowledgeLink(id)
            : route ? h(Button, { size: "sm", variant: "quiet", onClick: () => open(route, id) }, reference) : h(Code, null, reference),
          decision && h(Code, null, decision));
      })))),
    !removed && h(Section, { title: t("content"), aside: h(Button, { size: "sm", variant: "quiet", onClick: () => setReadBody({ id: selected.id, version }) }, t("inspect")) },
      body.data || body.loading || body.error ? h(ReadState, { result: body, t }, (read) => h(TextOrJson, { value: read.body ?? read.content })) : h(TextOrJson, { value: selected.snippet })));
  return h(Tabs, {
    label: t("knowledge"), selectedId: tab, onSelect: (value) => { setTab(value); setCategory(""); },
    items: ["valid", "removed", "all"].map((id) => ({ id, label: t(id) })),
  }, h(Split, { aside: detail },
    h(SearchToolbar, { note: t("knowledgeNote") },
      h(Search, { value: query, onChange: setQuery, label: t("searchKnowledge") }),
      h(Options, { label: t("category"), value: category, onChange: setCategory, choices: [["", t("all")], ...categories.map((id) => [id, id])] })),
    h(ReadState, { result, t }, (data) => data.knowledgeStore === "absent"
      ? h(Empty, { t, title: "knowledgeStoreAbsent", note: null })
      : h(ClickableGrid, { label: t("knowledge"), t,
      columns: [["name", "title", "minmax(14rem, 1fr)"], ["kind", "category", "5rem"], ["tags", "tags", "minmax(8rem, 0.8fr)"], ["source", "source", "9rem"], ["fresh", "freshness", "7.5rem"], ["updated", "updated", "7rem"]],
      rows: records.map((row) => ({
        id: row.id, name: h(RowTitle, { title: row.subject, selected: selected?.id === row.id, onSelect: () => open("knowledge", row.id) }),
        kind: dash(row.category), tags: rowsOf(row.tags).join(" · ") || "—", source: h(Code, null, rowsOf(row.sourceReferences)[0]),
        fresh: h(Dot, { tone: row.freshnessState === "fresh" ? "positive" : "warning" }, t(row.status === "removed" ? "removed" : row.freshnessState === "fresh" ? "fresh" : "stale")),
        updated: h(Code, null, displayDate(row.updatedAt ?? row.lastVerified, locale, true)),
      })),
    }))));
}

export function Activity({ ctx }) {
  const { api, version, t, locale, open, recordId } = ctx;
  const status = useRead(api, "/api/status", version, { accepts: "PORTAL_STATUS_DEGRADED" });
  const mine = recordId === "mine" || (typeof recordId === "string" && recordId.startsWith("mine:"));
  const selectedId = typeof recordId === "string" && recordId.startsWith("mine:") ? recordId.slice("mine:".length)
    : mine ? null : recordId;
  const [offset, setOffset] = useState(0);
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (mine) { setQuery(""); setOffset(0); }
  }, [mine]);
  const search = useDebounced(query);
  const result = useRead(api, queryPath("/api/activity", { q: search, offset, mine: mine ? "true" : undefined }), version);
  const records = rowsOf(result.data?.records);
  const pageSelected = records.find((row) => (row.id ?? row.eventHash) === selectedId);
  const directRead = useRead(api, selectedId && !pageSelected
    ? queryPath("/api/activity", { mine: mine ? "true" : undefined, id: selectedId }) : null, version);
  const selected = pageSelected ?? directRead.data?.record ?? (!selectedId ? records[0] : undefined);
  const subject = selected && eventSummary(selected, t);
  const receiptText = selected?.atelierReceipt ? JSON.stringify(selected.atelierReceipt, null, 2) : "";
  const eventText = selected ? JSON.stringify(Object.fromEntries(Object.entries(selected).filter(([key]) => key !== "atelierReceipt")), null, 2) : "";
  return h(Split, { aside: selected && h(Detail, { title: subject.name, eyebrow: subject.id },
    h(Facts, { entries: [[t("time"), displayDate(selected.occurredAt, locale)], [t("author"), subject.actor], [t("entry"), subject.surface]] }),
    h(Section, { title: t("receipt"), aside: selected.atelierReceipt && h(ClipboardCopyButton, { text: receiptText, ariaLabel: t("copyReceipt"),
      idleLabel: t("copy"), locale, size: "sm", variant: "quiet" }) },
      selected.atelierReceipt
        ? h("pre", { className: "atelier-code", tabIndex: 0 }, receiptText)
        : h("p", { className: "atelier-muted" }, t("receiptUnavailable")),
      h(Section, { title: t("activityEvent") }, h("pre", { className: "atelier-code", tabIndex: 0 }, eventText)))) },
  h(SearchToolbar, null, h(Search, { value: query, onChange: (value) => { setQuery(value); setOffset(0); }, label: t("searchActivity") })),
  h(ReadState, { result, t }, h(ClickableGrid, { label: t("activity"), t,
    columns: [["time", "time", "7rem"], ["actor", "author", "8rem"], ["action", "action", "minmax(13rem, 1fr)"], ["object", "object", "10rem"], ["entry", "entry", "5rem"]],
    rows: records.map((event) => {
      const item = eventSummary(event, t);
      return { id: event.id ?? event.eventHash, time: h(Code, null, displayDate(event.occurredAt, locale, true)), actor: dash(item.actor),
        action: h(RowTitle, { title: item.name, selected: event === selected, onSelect: () => open("activity", mine ? "mine:" + (event.id ?? event.eventHash) : event.id ?? event.eventHash) }),
        object: h(Code, null, item.id), entry: dash(item.surface) };
    }),
  })),
  h(Pages, { offset, more: result.data?.truncated, size: 24, onOffset: setOffset, t }));
}

export function Recall({ ctx }) {
  const { api, t, locale, library, open, catalog } = ctx;
  const [query, setQuery] = useState("");
  const [result, setResult] = useState({ loading: false, data: null, durationMs: null });
  const run = async (event) => {
    event.preventDefault();
    if (!query.trim() || result.loading) return;
    const startedAt = performance.now();
    setResult((previous) => ({ ...previous, loading: true, error: null }));
    try {
      const data = await api.write("/api/recall/preview", { query: query.trim() });
      setResult({ loading: false, data, durationMs: performance.now() - startedAt });
    } catch (error) {
      setResult((previous) => ({ ...previous, loading: false, error, durationMs: performance.now() - startedAt }));
    }
  };
  const data = result.data;
  const candidates = rowsOf(data?.records ?? data?.candidates);
  const omitted = rowsOf(data?.nearMisses);
  const budgetEntry = rowsOf(catalog.data?.settings).find((entry) => entry.key === "injection.perPromptBytes");
  const budgetValue = Number(budgetEntry?.currentValue);
  const budget = Number.isSafeInteger(budgetValue) && budgetValue > 0
    ? new Intl.NumberFormat(locale).format(budgetValue) + " " + t("bytes")
    : catalog.loading ? t("loading") : catalog.error ? t("failed") : t("budgetUnavailable");
  const group = (rows) => rows.length ? h("ul", { className: "atelier-pending" }, rows.map((row, index) =>
    h("li", { key: row.id ?? index }, h("span", null, t({ card: "knowledge", minutes: "minutes", knowledge: "knowledge", work: "work" }[row.kind] ?? "object")),
      h("div", null, h("strong", null, dash(row.title ?? row.subject ?? row.externalKey)),
        h("div", { className: "atelier-muted" }, [row.decisionReference ?? row.key, ...rowsOf(row.matchedTerms)].filter(Boolean).join(" · "))),
      h(Code, null, row.score)))) : h(Empty, { t });
  return h(Split, { aside: h(Section, { title: t("recallContext") },
    h(Facts, { entries: [[t("scope"), library?.name ?? t("allProjects")], [t("threshold"), data?.threshold],
      ["τ", data?.tau], [t("relativeFloor"), data?.relativeFloor], [t("indexedItems"), data?.indexed],
      [t("candidates"), data ? candidates.length : null],
      [t("requestDuration"), result.durationMs === null ? null : new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(result.durationMs) + " ms"],
      [t("byteBudget"), data?.perPromptBytes === undefined ? budget : new Intl.NumberFormat(locale).format(data.perPromptBytes) + " " + t("bytes")],
      [t("bytesUsed"), data?.injectedBytes === undefined ? t("usageUnavailable") : new Intl.NumberFormat(locale).format(data.injectedBytes) + " " + t("bytes")],
      [t("injectionNeeded"), typeof data?.injectionNeeded === "boolean" ? t(data.injectionNeeded ? "yes" : "no") : null]] }),
    h("p", { className: "atelier-muted" }, t("recallUsageNote")),
    h(Button, { size: "sm", variant: "quiet", onClick: () => open("settings") }, t("settings"))) },
  h("form", { className: "atelier-toolbar", onSubmit: run },
    h(Input, { value: query, onChange: (event) => setQuery(event.currentTarget.value), "aria-label": t("recallPrompt"), placeholder: t("recallPrompt"), required: true }),
    h(Button, { type: "submit", variant: "primary", loading: result.loading }, t("preview"))),
  (result.loading || result.error || data) && h("div", null,
    result.loading && data && h("p", { className: "atelier-muted atelier-refreshing", role: "status" }, t("refreshing")),
    result.error && h(InlineAlert, { tone: "danger", role: "alert", className: "atelier-alert" },
      h(Icon, { name: "alert-triangle" }), h("span", null, result.error.reasonCode ?? t("failed"))),
    !data && result.loading ? h(ReadState, { result, t }, null) : h("div", null,
      data && h(Section, { title: t("candidates") + " · " + candidates.length }, group(candidates)),
      omitted.length > 0 && h(Section, { title: t("belowThreshold") + " · " + omitted.length }, group(omitted)))));
}
