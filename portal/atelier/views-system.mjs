// SPDX-License-Identifier: Apache-2.0
import { Checkbox, Switch, ClipboardCopyButton, EmptyState, Fragment, createPortal, useEffect, useRef, useState } from "./ds/react.mjs";
import { queryPath } from "./api.mjs";
import {
  h, Button, Badge, Input, Select, Textarea, Icon, InlineAlert, Code, Dot, Facts, TextOrJson,
  ReadState, Section, Split, Detail, Grid, RowTitle, Empty, Field, Dialog,
  rowsOf, dash, displayDate, useRead,
} from "./ui.mjs";

function elapsedLabel(durationMs, locale) {
  if (typeof durationMs !== "number" || !Number.isFinite(durationMs) || durationMs < 0) return null;
  return new Intl.NumberFormat(locale, { style: "unit", unit: "second", unitDisplay: "short", maximumFractionDigits: 1 }).format(durationMs / 1000);
}

function useAdd(ctx, edit) {
  useEffect(() => {
    if (ctx.intent?.action !== "add") return;
    ctx.clearIntent();
    edit(undefined, ctx.intent.trigger);
  }, [ctx.intent]);
}

function WholeRowSelection({ children }) {
  const selectRow = (event) => {
    const row = event.target.closest?.(".tcrn-table-shell__row");
    if (!row || !event.currentTarget.contains(row) || event.target.closest("button, input, select, textarea, a, [role='button']")) return;
    row.querySelector(".atelier-record-link")?.click();
  };
  return h("div", { className: "atelier-row-selection", onClick: selectRow }, children);
}

function ProposalPreview({ entry, t, locale }) {
  const removed = entry.action === "remove";
  const ruleStatus = entry.action === "enable" ? "enabled" : "disabled";
  const after = removed ? t("removed")
    : entry.kind === "rule" ? {
      [t("stage")]: t(ruleStatus),
      ...(entry.payload?.order == null ? {} : { [t("order")]: entry.payload.order }),
    } : entry.payload;
  return h("div", { className: "atelier-system-proposal-preview" },
    h(Facts, { entries: [
      [t("scope"), entry.projectId === null ? t("library") : entry.projectName ?? entry.projectId],
      [t("proposer"), entry.proposedBy],
      [t("time"), displayDate(entry.proposedAt, locale)],
      [t("reason"), entry.reason],
    ] }),
    h("div", { className: "atelier-system-proposal-diff" },
      h("div", null, h("strong", null, t("current")), h("div", null, h(TextOrJson, { value: entry.before }))),
      h("div", null, h("strong", null, t("proposal")), h("div", null, h(TextOrJson, { value: after })))));
}

function Proposals({ proposals, ctx }) {
  const { t, ask, locale, busy } = ctx;
  const entries = rowsOf(proposals).filter((entry) => typeof entry.key === "string" && entry.proposedAt);
  const label = (entry) => entry.ruleTitle ?? entry.title ?? entry.name ?? entry.target ?? entry.key;
  const decide = (entry, action) => {
    const reject = action === "reject";
    ask({
      title: t(action),
      message: label(entry),
      confirm: t(action),
      danger: reject,
      className: "atelier-proposal-dialog",
      beforeFields: h(ProposalPreview, { entry, t, locale }),
      fields: reject ? [{ name: "reason", label: t("reject") + " · " + t("reason"),
        type: "textarea", rows: 2, maxLength: 2000, hint: t("rejectReasonHint") }] : [],
      afterFields: reject && h("p", { className: "atelier-muted" }, t("rejectConsequence")),
      submit: (form) => {
        const reason = form.get("reason")?.trim();
        return ctx.save("/api/proposals/" + encodeURIComponent(entry.key), {
          action, proposedAt: entry.proposedAt,
          ...(Object.hasOwn(entry, "projectId") ? { projectId: entry.projectId } : {}),
          ...(reason ? { reason } : {}),
        });
      },
    });
  };
  return entries.map((entry) => {
    const rejected = entry.status === "rejected";
    return h(InlineAlert, {
      key: JSON.stringify([entry.projectId ?? null, entry.key, entry.proposedAt]),
      tone: rejected ? "neutral" : "accent", className: "atelier-alert",
    }, h("div", { className: "atelier-system-proposal" },
      h("div", { className: "atelier-actions" },
        h(Badge, null, t("proposal")),
        h("strong", null, label(entry)),
        rejected && h("span", null, t("rejected"), " · ", dash(entry.rejectedBy))),
      rejected && entry.rejectionReason && h("p", { className: "atelier-prose" },
        h("strong", null, t("reject") + " · " + t("reason")), " ", entry.rejectionReason),
      h("details", null, h("summary", null, t("proposalDetails")), h(ProposalPreview, { entry, t, locale })),
      entry.status === "pending" && h("div", { className: "atelier-actions" },
        h(Button, { size: "sm", variant: "secondary", disabled: busy, onClick: () => decide(entry, "approve") }, t("approve")),
        h(Button, { size: "sm", variant: "quiet", disabled: busy, onClick: () => decide(entry, "reject") }, t("reject")))));
  });
}

function RuleSettings({ ctx }) {
  const { catalog, t, busy, save } = ctx;
  const settings = rowsOf(catalog.data?.settings);
  const switches = [
    { key: "agents.generation", label: "ruleWriteManaged", note: "ruleWriteManagedNote", on: "managed", off: "none" },
    { key: "agents.sharedNavigation", label: "ruleWriteNavigation", note: "ruleWriteNavigationNote", on: "written", off: "declined" },
  ];
  return h("div", { className: "atelier-rule-settings" }, switches.map(({ key, label, note, on, off }) => {
    const setting = settings.find((item) => item.key === key);
    if (!setting) return null;
    return h("div", { className: "atelier-rule-setting", key },
      h("div", null, h("strong", null, t(label)), h("p", { className: "atelier-muted" }, t(note))),
      h(Switch, { "aria-label": t(label), checked: (setting.currentValue ?? setting.defaultValue ?? on) === on, disabled: busy,
        onChange: (event) => save("/api/settings", { key, value: event.currentTarget.checked ? on : off }) }));
  }), h("p", { className: "atelier-field-hint" }, t("ruleLibraryScope")));
}

function AgentsFile({ ctx }) {
  const { api, version, t, busy } = ctx;
  const endpoint = "/api/agents-md?scope=managed-output";
  const file = useRead(api, endpoint, version);
  const reconciliation = useRead(api, file.data?.text ? "/api/agents-md/reconcile?scope=managed-output" : null, version);
  const [draft, setDraft] = useState(null);
  const [base, setBase] = useState(null);
  const edit = () => {
    setDraft(file.data.editorParts);
    setBase({ text: file.data?.text ?? "", path: file.data?.path });
  };
  const save = async (event) => {
    event.preventDefault();
    if (draft === null) return;
    const text = draft.map((part, index) =>
      draft[index + 1]?.section && part.text && !part.text.endsWith("\n") ? part.text + "\n" : part.text).join("");
    if (await ctx.save(endpoint, { text, expectedText: base.text, expectedPath: base.path }, "PUT")) setDraft(null);
  };
  const editAction = file.data?.editorParts && draft === null && h(Button, {
    size: "sm", variant: "secondary", onClick: edit,
  }, t(file.data.text ? "edit" : "createFile"));
  return h(Section, { title: "AGENTS.md", aside: editAction },
    h(ReadState, { result: file, t }, (data) => draft !== null
      ? h("form", { className: "atelier-form", onSubmit: save },
        draft.length > 1 && h("p", { className: "atelier-muted" }, t("managedContentNote")),
        draft.map((part, index) => part.section ? h("div", { key: part.section, "data-managed-section": part.section },
          h("strong", null, t("managed"), " ", h(Code, null, part.section)),
          h("pre", { className: "atelier-code", tabIndex: 0 }, part.text))
          : h(Textarea, { key: index, "aria-label": draft.length === 1 ? "AGENTS.md" : "AGENTS.md · " + (index / 2 + 1),
            className: "atelier-code", rows: draft.length === 1 ? 14 : 4, value: part.text,
            onChange: (event) => {
              const text = event.currentTarget.value;
              setDraft((previous) => previous.map((entry, partIndex) => partIndex === index ? { text } : entry));
            } })),
        h("div", { className: "atelier-actions" },
          h(Button, { type: "submit", variant: "primary", size: "sm", loading: busy }, t("save")),
          h(Button, { variant: "quiet", size: "sm", onClick: () => setDraft(null) }, t("cancel"))))
      : data.text ? h("pre", { className: "atelier-code", tabIndex: 0 }, data.text) : h(Empty, { t, title: "noAgentsFile", note: null })),
    rowsOf(reconciliation.data?.findings).length > 0 && h(InlineAlert, { tone: "warning", className: "atelier-alert" },
      h(Icon, { name: "alert-triangle" }), h("div", null,
        h("strong", null, t("proseMismatchSummary")), h(TextOrJson, { value: reconciliation.data.findings }))),
    h(RuleSettings, { ctx }));
}

const ruleEndpoint = (id) => "/api/rules/" + encodeURIComponent(id);
const ruleIsEnabled = (rule) => rule.enabled === true || !["disabled", "not-configured"].includes(rule.state ?? "disabled");

export function observedRuleOrders(orderedItems) {
  return new Map(orderedItems.map((item, index) => [
    item.id,
    Number.isSafeInteger(item.order) ? item.order : index + 1,
  ]));
}

export function buildRuleOrderPayload(items, observedOrderById) {
  if (!Array.isArray(items) || items.length !== observedOrderById.size) return null;
  const ids = new Set(items.map((item) => item?.id));
  if (ids.size !== items.length || items.some((item) => !observedOrderById.has(item.id)
      || !Number.isSafeInteger(observedOrderById.get(item.id)))) return null;
  return { orders: items.map((item, index) => ({
    id: item.id,
    expectedOrder: observedOrderById.get(item.id),
    order: index + 1,
  })) };
}

const ruleOrderMessages = {
  en: {
    saving: "Saving the rule order…",
    savedReading: "Rule order saved. Reading the updated list…",
    saved: "Rule order saved.",
    savedReadFailed: "Rule order was saved, but the updated list could not be read. Reload it before moving another rule.",
    conflictReading: "This move was not applied. Reading the latest rule order…",
    conflict: "This move was not applied. The list below shows the latest order. You can try again using the displayed order.",
    conflictReadFailed: "This move was not applied, but the latest order could not be read. Reload the list before trying again.",
    unknownReading: "The save response was lost. Reading the current order before deciding what to do.",
    unknown: "The server may have saved this move. The list below shows the current order; review it before deciding whether to try again.",
    unknownReadFailed: "The result is unknown and the current order could not be read. Reload the list before retrying.",
    failed: "Could not save the new rule order.",
    reload: "Reload current order",
    busy: "Wait until the current order read or save finishes.",
    locked: "Built-in rule {name} can only be moved while enabled.",
    neighborLocked: "Cannot move {name} because adjacent built-in rule {neighbor} is disabled.",
    first: "This is the first rule in the displayed order; it cannot move up.",
    last: "This is the last rule in the displayed order; it cannot move down.",
  },
  "zh-CN": {
    saving: "正在保存规则顺序…",
    savedReading: "规则顺序已保存，正在读取更新后的列表…",
    saved: "规则顺序已保存。",
    savedReadFailed: "规则顺序已保存，但无法读取更新后的列表。移动其他规则前请重新读取。",
    conflictReading: "此次移动未应用，正在读取最新的规则顺序…",
    conflict: "此次移动未应用。下方列表显示最新顺序，你可以按当前显示的顺序重试。",
    conflictReadFailed: "此次移动未应用，但无法读取最新顺序。重试前请重新读取列表。",
    unknownReading: "保存响应未收到，正在读取当前顺序，确认后再决定如何操作。",
    unknown: "服务器可能已保存此次移动。下方列表显示当前顺序，请先核对再决定是否重试。",
    unknownReadFailed: "保存结果未知，且无法读取当前顺序。重试前请重新读取列表。",
    failed: "无法保存新的规则顺序。",
    reload: "重新读取当前顺序",
    busy: "请等待当前顺序读取或保存完成。",
    locked: "内置规则 {name} 仅在启用时可移动。",
    neighborLocked: "无法移动 {name}，因为相邻内置规则 {neighbor} 已停用。",
    first: "此规则位于当前显示顺序的首位，无法上移。",
    last: "此规则位于当前显示顺序的末位，无法下移。",
  },
  ja: {
    saving: "ルールの順序を保存しています…",
    savedReading: "ルールの順序を保存しました。更新後の一覧を読み込んでいます…",
    saved: "ルールの順序を保存しました。",
    savedReadFailed: "順序は保存されましたが、更新後の一覧を読み込めませんでした。別のルールを動かす前に再読み込みしてください。",
    conflictReading: "この移動は適用されませんでした。最新のルール順を読み込んでいます…",
    conflict: "この移動は適用されませんでした。下の一覧は最新の順序です。表示された順序を使ってもう一度操作できます。",
    conflictReadFailed: "この移動は適用されませんでしたが、最新の順序を読み込めませんでした。再試行する前に一覧を再読み込みしてください。",
    unknownReading: "保存応答が届きませんでした。次の操作を決める前に現在の順序を読み込んでいます。",
    unknown: "この移動は保存された可能性があります。下の一覧は現在の順序です。再試行するか決める前に確認してください。",
    unknownReadFailed: "保存結果が不明で、現在の順序も読み込めませんでした。再試行する前に一覧を再読み込みしてください。",
    failed: "新しいルール順を保存できませんでした。",
    reload: "現在の順序を再読み込み",
    busy: "現在の順序の読み込みまたは保存が終わるまでお待ちください。",
    locked: "組み込みルール {name} は有効な場合のみ移動できます。",
    neighborLocked: "隣の組み込みルール {neighbor} が無効のため、{name} を移動できません。",
    first: "表示順の先頭にあるため、上へ移動できません。",
    last: "表示順の末尾にあるため、下へ移動できません。",
  },
  ko: {
    saving: "규칙 순서를 저장하고 있습니다…",
    savedReading: "규칙 순서를 저장했습니다. 업데이트된 목록을 읽고 있습니다…",
    saved: "규칙 순서를 저장했습니다.",
    savedReadFailed: "규칙 순서는 저장했지만 업데이트된 목록을 읽지 못했습니다. 다른 규칙을 옮기기 전에 다시 읽으세요.",
    conflictReading: "이 이동은 적용되지 않았습니다. 최신 규칙 순서를 읽고 있습니다…",
    conflict: "이 이동은 적용되지 않았습니다. 아래 목록은 최신 순서입니다. 표시된 순서를 기준으로 다시 시도할 수 있습니다.",
    conflictReadFailed: "이 이동은 적용되지 않았지만 최신 순서를 읽지 못했습니다. 다시 시도하기 전에 목록을 다시 읽으세요.",
    unknownReading: "저장 응답을 받지 못했습니다. 다음 작업을 결정하기 전에 현재 순서를 읽고 있습니다.",
    unknown: "서버가 이 이동을 저장했을 수 있습니다. 아래 목록이 현재 순서입니다. 다시 시도할지 결정하기 전에 확인하세요.",
    unknownReadFailed: "저장 결과를 알 수 없고 현재 순서도 읽지 못했습니다. 다시 시도하기 전에 목록을 다시 읽으세요.",
    failed: "새 규칙 순서를 저장하지 못했습니다.",
    reload: "현재 순서 다시 읽기",
    busy: "현재 순서를 읽거나 저장하는 작업이 끝날 때까지 기다리세요.",
    locked: "기본 규칙 {name}은 활성화된 경우에만 이동할 수 있습니다.",
    neighborLocked: "인접한 기본 규칙 {neighbor}이(가) 비활성화되어 {name}을(를) 이동할 수 없습니다.",
    first: "표시된 순서에서 첫 번째 규칙이므로 위로 이동할 수 없습니다.",
    last: "표시된 순서에서 마지막 규칙이므로 아래로 이동할 수 없습니다.",
  },
  fr: {
    saving: "Enregistrement de l’ordre des règles…",
    savedReading: "Ordre enregistré. Lecture de la liste mise à jour…",
    saved: "Ordre des règles enregistré.",
    savedReadFailed: "L’ordre est enregistré, mais la liste mise à jour n’a pas pu être lue. Rechargez-la avant de déplacer une autre règle.",
    conflictReading: "Ce déplacement n’a pas été appliqué. Lecture de l’ordre le plus récent…",
    conflict: "Ce déplacement n’a pas été appliqué. La liste ci-dessous affiche l’ordre le plus récent. Vous pouvez réessayer avec l’ordre affiché.",
    conflictReadFailed: "Ce déplacement n’a pas été appliqué, mais l’ordre le plus récent n’a pas pu être lu. Rechargez la liste avant de réessayer.",
    unknownReading: "La réponse d’enregistrement est perdue. Lecture de l’ordre actuel avant de décider quoi faire.",
    unknown: "Le serveur a peut-être enregistré ce déplacement. La liste ci-dessous affiche l’ordre actuel ; vérifiez-le avant de réessayer.",
    unknownReadFailed: "Le résultat est inconnu et l’ordre actuel n’a pas pu être lu. Rechargez la liste avant de réessayer.",
    failed: "Impossible d’enregistrer le nouvel ordre des règles.",
    reload: "Relire l’ordre actuel",
    busy: "Attendez la fin de la lecture ou de l’enregistrement de l’ordre actuel.",
    locked: "La règle intégrée {name} ne peut être déplacée que lorsqu’elle est activée.",
    neighborLocked: "Impossible de déplacer {name}, car la règle intégrée voisine {neighbor} est désactivée.",
    first: "Cette règle est la première dans l’ordre affiché ; elle ne peut pas monter.",
    last: "Cette règle est la dernière dans l’ordre affiché ; elle ne peut pas descendre.",
  },
};

export function ruleOrderText(locale, key, values = {}) {
  const copy = ruleOrderMessages[locale] ?? ruleOrderMessages.en;
  return copy[key].replace(/\{(\w+)\}/gu, (placeholder, name) => values[name] === undefined ? placeholder : String(values[name]));
}

export function saveRuleOrder(ctx, items, observedOrderById, { persist, onNoop } = {}) {
  const payload = buildRuleOrderPayload(items, observedOrderById);
  if (!payload) return null;
  const previousIds = [...observedOrderById.keys()];
  if (payload.orders.every((entry, index) => entry.id === previousIds[index])) {
    onNoop?.();
    return null;
  }
  if (typeof persist === "function") return persist(payload);
  return ctx.save("/api/rules/reorder", payload, undefined, (error) => {
    if (error?.status === 409 || error?.reasonCode === "RULE_ORDER_STALE") ctx.refresh();
  });
}

export function scheduleUnregisterFocusReturn({
  ctx, targetContext, projectPath, trigger,
  documentRef = globalThis.document,
  windowRef = globalThis.window,
}) {
  let stopped = false;
  let retryTimer = null;
  let observer = null;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (retryTimer !== null) windowRef.clearTimeout(retryTimer);
    observer?.disconnect();
    documentRef.removeEventListener("focusin", onFocusIn, true);
    windowRef.removeEventListener("hashchange", onRouteChange);
    windowRef.removeEventListener("popstate", onRouteChange);
  };
  const onFocusIn = (event) => {
    if (event.target !== documentRef.body && event.target !== trigger) stop();
  };
  const onRouteChange = () => {
    if (!ctx.isCurrentContext(targetContext)) stop();
  };
  const restore = () => {
    if (stopped) return;
    if (!ctx.isCurrentContext(targetContext)) {
      stop();
      return;
    }
    const active = documentRef.activeElement;
    if (active !== documentRef.body && active !== trigger) {
      stop();
      return;
    }
    const matchingTrigger = Array.from(documentRef.querySelectorAll("[data-atelier-unregister-trigger]"))
      .find((element) => element.getAttribute("data-atelier-unregister-trigger") === projectPath);
    if (matchingTrigger?.isConnected !== false && matchingTrigger && !matchingTrigger.disabled
        && !matchingTrigger.closest("[inert]") && !documentRef.getElementById("atelier")?.inert) {
      matchingTrigger.focus({ preventScroll: true });
      stop();
      return;
    }
    if (!observer) retryTimer = windowRef.setTimeout(restore, 32);
  };

  documentRef.addEventListener("focusin", onFocusIn, true);
  windowRef.addEventListener("hashchange", onRouteChange);
  windowRef.addEventListener("popstate", onRouteChange);
  const Observer = windowRef.MutationObserver ?? globalThis.MutationObserver;
  if (Observer) {
    observer = new Observer(restore);
    observer.observe(documentRef.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "inert"] });
  }
  restore();
  return stop;
}

function managedBody(value) {
  return String(value ?? "")
    .replace(/^<!-- einzbern:section[^>]* -->\r?\n/u, "")
    .replace(/\r?\n<!-- einzbern:section-end[^>]* -->\s*$/u, "");
}

function SystemModalLayer({ triggerRef, children }) {
  useEffect(() => {
    const background = document.getElementById("atelier");
    const wasInert = background.inert;
    const trigger = triggerRef.current;
    background.inert = true;
    return () => {
      background.inert = wasInert;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [triggerRef]);
  return createPortal(h("div", { className: "atelier-modal-layer" }, children), document.body);
}

function ManagedResolutionPreview({ ctx, section }) {
  const { api, version, t } = ctx;
  const preview = useRead(api, queryPath("/api/rules/resolve", { section }), version);
  return h(ReadState, { result: preview, t }, ({ file, before, after, digest }) => h("div", null,
    h("div", { className: "atelier-managed-diff" },
      h(Code, null, file),
      h(Section, { title: t("before") }, h("pre", { className: "atelier-code", tabIndex: 0 }, managedBody(before))),
      h(Section, { title: t("after") }, h("pre", { className: "atelier-code", tabIndex: 0 }, managedBody(after)))),
    h("input", { type: "hidden", name: "resolutionAction", value: "overwrite", readOnly: true }),
    h("input", { type: "hidden", name: "expectedPreview", value: digest ?? "", readOnly: true }),
    h("div", { className: "atelier-dialog-actions atelier-managed-resolution-actions" },
      h(Button, { type: "button", variant: "quiet", onClick: (event) => {
        const form = event.currentTarget.form;
        const action = form?.elements.namedItem("resolutionAction");
        if (action) action.value = "keep";
        form?.requestSubmit();
      } }, t("keep")))));
}

export function Rules({ ctx, primary }) {
  const { t, locale, open, recordId, busy, api, version } = ctx;
  const root = useRead(api, "/api/managed-output", version);
  const data = primary.data ?? {};
  const managedFile = useRead(api, rowsOf(data.pending).length ? "/api/agents-md?scope=managed-output" : null, version);
  const catalog = new Map(rowsOf(data.catalog).map((item) => [item.id, item]));
  const definitions = rowsOf(data.rules);
  const orderedDefinitions = definitions.map((item, index) => ({ item, index, order: Number.isSafeInteger(item.order) ? item.order : index + 1 }))
    .sort((left, right) => left.order - right.order || left.index - right.index).map(({ item }) => item);
  const observedOrderById = observedRuleOrders(orderedDefinitions);
  const projectPath = data.projectPath ?? root.data?.projectPath;
  const selected = definitions.find((entry) => entry.id === recordId);
  const [draggedRuleId, setDraggedRuleId] = useState(null);
  const [orderSaving, setOrderSaving] = useState(false);
  const orderWriteInFlight = useRef(false);
  const [orderFeedback, setOrderFeedback] = useState(null);
  const orderContextRef = useRef(null);
  orderContextRef.current = ctx.captureContext();
  const isRulesRoute = (value) => /^#\/?(?:rules|prose)(?:\/|\?|$)/u.test(value ?? "");
  useEffect(() => {
    if (!orderFeedback) return;
    if (orderFeedback.read === "failed" && primary.loading) {
      setOrderFeedback((current) => current?.read === "failed" ? { ...current, read: "reading" } : current);
      return;
    }
    if (orderFeedback.read !== "reading" || primary.loading) return;
    if (primary.error) setOrderFeedback((current) => current?.read === "reading" ? { ...current, read: "failed" } : current);
    else if (primary.data) setOrderFeedback((current) => current?.read === "reading" ? { ...current, read: "ready" } : current);
  }, [orderFeedback?.read, primary.loading, primary.error, primary.data]);
  const orderedEntries = () => definitions.map((item, index) => ({ item, index, order: Number.isSafeInteger(item.order) ? item.order : index + 1 }))
    .sort((left, right) => left.order - right.order || left.index - right.index).map(({ item }) => item);
  const persistOrder = async (payload) => {
    if (orderWriteInFlight.current || busy || primary.loading) return null;
    if (!ctx.confirmWrite("/api/rules/reorder", payload)) return null;
    orderWriteInFlight.current = true;
    setOrderSaving(true);
    setOrderFeedback({ kind: "saving" });
    const targetContext = ctx.captureContext();
    let leftRulesPage = false;
    const onHashChange = (event) => {
      const nextHash = event.newURL ? new URL(event.newURL).hash : window.location.hash;
      if (!isRulesRoute(nextHash)) leftRulesPage = true;
    };
    window.addEventListener("hashchange", onHashChange);
    const isCurrentRuleScope = () => {
      const current = orderContextRef.current;
      const liveContext = ctx.captureContext();
      const matchesTargetScope = (value) => isRulesRoute(value?.route)
        && value.epoch === targetContext.epoch
        && value.libraryId === targetContext.libraryId
        && value.libraryPath === targetContext.libraryPath
        && value.projectId === targetContext.projectId;
      return !leftRulesPage
        && isRulesRoute(window.location.hash)
        && matchesTargetScope(targetContext)
        && matchesTargetScope(current)
        && matchesTargetScope(liveContext);
    };
    try {
      const output = await api.write("/api/rules/reorder", payload);
      if (!isCurrentRuleScope()) return null;
      setOrderFeedback({ kind: "saved", read: "reading" });
      ctx.refresh();
      return output;
    } catch (error) {
      if (!isCurrentRuleScope()) return null;
      if (error?.status === 409 || error?.reasonCode === "RULE_ORDER_STALE") {
        setOrderFeedback({ kind: "conflict", read: "reading" });
        ctx.refresh();
      } else if (error?.reasonCode === "ATELIER_RESPONSE_UNKNOWN") {
        setOrderFeedback({ kind: "unknown", read: "reading" });
        ctx.refresh();
      } else {
        setOrderFeedback({ kind: "failed", reasonCode: error?.reasonCode });
      }
      return null;
    } finally {
      orderWriteInFlight.current = false;
      window.removeEventListener("hashchange", onHashChange);
      if (!isCurrentRuleScope()) setOrderFeedback(null);
      setOrderSaving(false);
    }
  };
  const saveOrder = (items) => saveRuleOrder(ctx, items, observedOrderById, {
    persist: persistOrder,
    onNoop: () => setOrderFeedback(null),
  });
  const orderBusy = busy || orderSaving || primary.loading || orderWriteInFlight.current;
  const saveRuleChange = (...args) => orderWriteInFlight.current ? null : ctx.save(...args);
  const move = (entry, direction) => {
    if (orderBusy) return;
    const items = orderedEntries();
    const index = items.findIndex((item) => item.id === entry.id);
    const neighbor = items[index + direction];
    const orderable = (item) => item?.custom || ruleIsEnabled(item);
    if (index < 0 || !neighbor || !orderable(entry) || !orderable(neighbor)) return;
    [items[index], items[index + direction]] = [items[index + direction], items[index]];
    return saveOrder(items);
  };
  const moveTo = (entry, target, afterTarget) => {
    if (orderBusy) return;
    const items = orderedEntries();
    const from = items.findIndex((item) => item.id === entry.id);
    const targetIndex = items.findIndex((item) => item.id === target.id);
    const orderable = (item) => item?.custom || ruleIsEnabled(item);
    if (from < 0 || targetIndex < 0 || from === targetIndex || !orderable(entry) || !orderable(target)) return;
    if (items.slice(Math.min(from, targetIndex), Math.max(from, targetIndex) + 1).some((item) => !orderable(item))) return;
    const [moving] = items.splice(from, 1);
    let destination = items.findIndex((item) => item.id === target.id) + Number(afterTarget);
    items.splice(destination, 0, moving);
    return saveOrder(items);
  };
  const dropHandlers = (target) => ({
    onDragOver: (event) => {
      if (orderBusy || !draggedRuleId || draggedRuleId === target.id) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    },
    onDrop: (event) => {
      if (orderBusy) return;
      const id = event.dataTransfer?.getData("text/plain") || draggedRuleId;
      const source = definitions.find((item) => item.id === id);
      if (!source || source.id === target.id) return;
      event.preventDefault();
      event.stopPropagation();
      const rect = event.currentTarget.getBoundingClientRect();
      const afterTarget = event.clientY >= rect.top + rect.height / 2;
      setDraggedRuleId(null);
      moveTo(source, target, afterTarget);
    },
  });
  const name = (entry) => entry.title ?? catalog.get(entry.id)?.title?.[locale === "zh-CN" ? "zh" : "en"] ?? entry.id;
  const moveDisabledReason = (entry, index, direction) => {
    if (orderBusy) return ruleOrderText(locale, "busy");
    const neighbor = orderedDefinitions[index + direction];
    if (!neighbor) return ruleOrderText(locale, direction < 0 ? "first" : "last");
    const orderable = (item) => item?.custom || ruleIsEnabled(item);
    if (!orderable(entry)) return ruleOrderText(locale, "locked", { name: name(entry) });
    if (!orderable(neighbor)) return ruleOrderText(locale, "neighborLocked", { name: name(entry), neighbor: name(neighbor) });
    return undefined;
  };
  const dragDisabledReason = (entry) => orderBusy ? ruleOrderText(locale, "busy")
    : entry?.custom || ruleIsEnabled(entry) ? undefined : ruleOrderText(locale, "locked", { name: name(entry) });
  const retryOrderRead = () => {
    setOrderFeedback((current) => current?.read === "failed" ? { ...current, read: "reading" } : current);
    primary.reload();
  };
  const feedbackKey = orderFeedback?.kind === "saving" ? "saving"
    : orderFeedback?.kind === "failed" ? "failed"
      : orderFeedback?.read === "reading" ? `${orderFeedback.kind}Reading`
        : orderFeedback?.read === "failed" ? `${orderFeedback.kind}ReadFailed` : orderFeedback?.kind;
  const orderFeedbackView = orderFeedback && h(InlineAlert, {
    tone: orderFeedback.kind === "saved" ? "positive" : orderFeedback.kind === "failed" ? "danger" : "warning",
    role: orderFeedback.kind === "saved" || orderFeedback.kind === "saving" ? "status" : "alert",
    className: "atelier-alert", "data-rule-order-feedback": [orderFeedback.kind, orderFeedback.read].filter(Boolean).join("-"),
  }, h("div", null,
    ruleOrderText(locale, feedbackKey),
    orderFeedback.reasonCode && h(Fragment, null, " ", h(Code, null, orderFeedback.reasonCode))),
  orderFeedback.read === "failed" && h(Button, { size: "sm", onClick: retryOrderRead }, ruleOrderText(locale, "reload")));
  const edit = (entry, trigger) => {
    const id = entry?.id ?? "custom-rule-" + crypto.getRandomValues(new Uint32Array(2)).join("-");
    const output = data.projectPath ?? (root.data?.directoryExists ? root.data.projectPath : null);
    ctx.ask({
      title: t(entry ? "editRule" : "addRule"),
      message: t(entry ? "editRuleNote" : "addRuleNote"),
      confirm: t(entry ? "save" : "addAndEnableRule"),
      className: "atelier-rule-dialog",
      fields: [
        { name: "title", label: t("name"), hint: t("ruleNameHint"), required: true, maxLength: 120, value: entry?.title },
        { name: "body", label: t("ruleBody"), hint: t("ruleBodyHint"), type: "textarea", rows: 3, required: true, maxLength: 4000, value: entry?.body },
        ...(entry ? [{ name: "order", label: t("order"), type: "number", min: 1, value: entry.order }] : []),
      ],
      afterFields: h(Facts, { entries: [
        [t("ruleWritesTo"), output ? h(Code, null, output.replace(/[/\\]$/u, "") + "/AGENTS.md") : t("noManagedRoot")],
        ...(!entry ? [[t("order"), t("ruleDefaultOrder")]] : []),
      ] }),
      submit: (form) => saveRuleChange(ruleEndpoint(id), {
        action: entry ? "update" : "create", title: form.get("title"), body: form.get("body"), order: form.get("order") ?? undefined,
      }),
    }, trigger);
  };
  useAdd(ctx, edit);
  const toggle = (entry, enabled) => saveRuleChange(ruleEndpoint(entry.id), { action: enabled ? "enable" : "disable" });
  const ruleVersion = (entry) => entry.version ?? entry.recordedVersion;
  const detail = selected && h(Detail, { title: name(selected), eyebrow: selected.id,
    actions: selected.custom && h(Button, { size: "sm", variant: "secondary", onClick: (event) => edit(selected, event.currentTarget) }, t("edit")) },
    h(Facts, { entries: [[t("version"), ruleVersion(selected)], [t("order"), selected.order], [t("stage"), t(ruleIsEnabled(selected) ? "enabled" : "disabled")]] }),
    selected.body && h(TextOrJson, { value: selected.body }));
  const agents = h("div", null,
    h(ReadState, { result: root, t }, (data) => data.directoryExists ? h(AgentsFile, { ctx })
      : h(Section, { title: "AGENTS.md" }, h("p", { className: "atelier-muted" }, t("noManagedRoot")), h(RuleSettings, { ctx }))),
    detail);
  return h(Fragment, null, orderFeedbackView, h(ReadState, { result: primary, t },
    h(Split, { aside: agents, className: "atelier-rules-layout" },
    h("div", { className: "atelier-toolbar" },
      h("strong", null, t("projectRoot")), projectPath ? h(Code, null, projectPath) : h("span", null, t("noManagedRoot")),
      h(Button, { variant: "quiet", size: "sm", onClick: () => open("projects") }, t("projects"))),
      h("p", { className: "atelier-muted atelier-rule-explanation" }, t("ruleExplanation")),
      h(Proposals, { proposals: data.proposals, ctx }),
      rowsOf(data.pending).map((item, index) => {
        const section = item.section ?? item.id;
        const actual = managedFile.data?.editorParts?.find((part) => part.section === section)?.text;
        const pendingRule = definitions.find((entry) => entry.id === (item.ruleId ?? section) || entry.section === section);
        const markerVersion = actual?.match(/<!-- einzbern:section\b[^>]*\brev="?([0-9]+)"?/u)?.[1];
        const shownVersion = ruleVersion(pendingRule) ?? markerVersion;
        return h(InlineAlert, { key: section ?? index, tone: "warning", className: "atelier-alert" },
          h(Badge, null, t("managed")), h(Code, null, section),
          h("div", { className: "atelier-managed-diff" },
            h("strong", null, t("managedSummary")),
            actual && h("details", null, h("summary", null, t("managedActual")), h("pre", { className: "atelier-code" }, actual))),
          h("div", { className: "atelier-actions" }, ["keep", "overwrite", "unmanage"].map((action) => h(Button, {
            key: action, size: "sm", variant: "quiet", onClick: (event) => {
              if (action === "overwrite") {
                ctx.ask({
                  title: t("overwrite"), message: ctx.t("managedReplaceEffect"), confirm: t("overwrite"),
                  className: "atelier-managed-replace-dialog",
                  beforeFields: h(ManagedResolutionPreview, { ctx, section }),
                  submit: (form) => {
                    const resolution = String(form.get("resolutionAction") ?? "overwrite");
                    const expectedPreview = String(form.get("expectedPreview") ?? "");
                    if (resolution === "overwrite" && !expectedPreview) return false;
                    return saveRuleChange("/api/rules/resolve", {
                      section, action: resolution,
                      ...(resolution === "overwrite" ? { expectedPreview } : {}),
                    });
                  },
                }, event.currentTarget);
                return;
              }
              ctx.ask({
                title: t(action), message: h("span", null, section), confirm: t(action), danger: action !== "keep",
                className: action === "unmanage" ? "atelier-managed-stop-dialog" : undefined,
                afterFields: action === "unmanage" ? h("div", { className: "atelier-managed-stop-confirmation" },
                  h(Facts, { entries: [
                    [ctx.t("managedFile"), h(Code, null, (projectPath ? projectPath.replace(/[/\\]$/u, "") + "/" : "") + (item.file ?? "AGENTS.md"))],
                    [t("version"), shownVersion ? "v" + shownVersion : t("unset")],
                  ] }),
                  h(Section, { title: t("managedActual") }, h("pre", { className: "atelier-code", tabIndex: 0 }, managedBody(actual))),
                  h("p", { className: "atelier-muted" }, ctx.t("managedUnmanagePreserves")),
                  h("p", { className: "atelier-field-hint" }, ctx.t("managedRecovery"))) : null,
                submit: () => saveRuleChange("/api/rules/resolve", { section, action }),
              }, event.currentTarget);
            },
          }, t(action)))));
      }),
      h(WholeRowSelection, null, h(Grid, { label: t("rules"), t,
        columns: [["order", "order", "7.5rem"], ["name", "rules", "minmax(15rem, 1fr)"], ["version", "version", "7rem"], ["enabled", "enabled", "6rem"]],
        rows: orderedDefinitions.map((entry, index) => {
          const orderable = (item) => item?.custom || ruleIsEnabled(item);
          const moveUpReason = moveDisabledReason(entry, index, -1);
          const moveDownReason = moveDisabledReason(entry, index, 1);
          const shownOrder = Number.isSafeInteger(entry.order) ? entry.order : index + 1;
          return {
          id: entry.id, order: h("div", { className: "atelier-sort-control" },
            h(Button, { type: "button", variant: "quiet", size: "sm", className: "atelier-sort-grip",
              draggable: orderable(entry) && !orderBusy, "aria-label": ctx.t("ruleDragHandle", { name: name(entry) }),
              "aria-grabbed": draggedRuleId === entry.id, disabled: !orderable(entry) || orderBusy,
              disabledReason: dragDisabledReason(entry),
              onDragStart: (event) => {
                if (orderBusy) { event.preventDefault(); return; }
                setDraggedRuleId(entry.id);
                event.dataTransfer?.setData("text/plain", entry.id);
                if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
              }, onDragEnd: () => setDraggedRuleId(null) }, "⠿"),
            h(Code, null, shownOrder),
            h(Button, { variant: "quiet", size: "sm", className: "atelier-sort-handle", "aria-label": t("ruleMoveUp", { name: name(entry) }), disabled: Boolean(moveUpReason),
              disabledReason: moveUpReason,
              onClick: (event) => { event.stopPropagation(); move(entry, -1); } }, "↑"),
            h(Button, { variant: "quiet", size: "sm", className: "atelier-sort-handle", "aria-label": t("ruleMoveDown", { name: name(entry) }), disabled: Boolean(moveDownReason),
              disabledReason: moveDownReason,
              onClick: (event) => { event.stopPropagation(); move(entry, 1); } }, "↓")),
          name: h("div", { className: "atelier-rule-drop-target", ...dropHandlers(entry) },
            h(RowTitle, { title: name(entry), selected: selected === entry, onSelect: () => open("rules", entry.id) })),
          version: h(Code, null, ruleVersion(entry) ? "v" + ruleVersion(entry) : null),
          enabled: h(Switch, { "aria-label": name(entry), checked: ruleIsEnabled(entry), disabled: orderBusy, onChange: (event) => toggle(entry, event.currentTarget.checked) }),
        }; }),
      }))),
    data.outputBindingStatus === "ambiguous" && h(InlineAlert, { tone: "warning", className: "atelier-alert" },
      h("span", null, t("bindingAmbiguous"), " ", rowsOf(data.candidates).join(" · ")),
      h(Button, { variant: "quiet", size: "sm", onClick: () => open("projects") }, t("registered")))));
}

const variableTypes = ["string", "number", "boolean", "json"];
const variableTargets = ["agents", "handoff"];
const systemVariableNames = ["design.authority", "models.engine-policy", "artifact.language", "agents.projectRoot"];
const projectUnregisterCopy = {
  en: {
    impact: "This removes the project path from this device's registration list. It does not delete the project directory, library, or files. Cancel keeps the registration.",
    recovery: "Recovery: register the same project path again.",
  },
  "zh-CN": {
    impact: "这只会从这台设备的登记清单中移除此项目路径，不会删除项目目录、库或其中的文件。取消会保留当前登记。",
    recovery: "恢复方法：重新登记同一项目目录。",
  },
  fr: {
    impact: "Cette action retire le chemin du projet de la liste des projets enregistrés sur cet appareil. Elle ne supprime ni le dossier du projet, ni la bibliothèque, ni ses fichiers. Annuler conserve l'enregistrement.",
    recovery: "Rétablissement : enregistrez de nouveau le même chemin de projet.",
  },
  ja: {
    impact: "この操作では、この端末の登録一覧からプロジェクトのパスだけを削除します。プロジェクトのフォルダー、ライブラリ、その中のファイルは削除されません。キャンセルすると登録はそのまま残ります。",
    recovery: "復元するには、同じプロジェクトパスを再度登録してください。",
  },
  ko: {
    impact: "이 작업은 이 기기의 등록 목록에서 프로젝트 경로만 제거합니다. 프로젝트 폴더, 라이브러리, 그 안의 파일은 삭제하지 않습니다. 취소하면 등록이 유지됩니다.",
    recovery: "복구하려면 같은 프로젝트 경로를 다시 등록하세요.",
  },
};
function projectUnregisterMessage(locale, projectPath) {
  const copy = projectUnregisterCopy[locale] ?? projectUnregisterCopy.en;
  return h("div", { className: "atelier-project-unregister-message" },
    h("div", { className: "atelier-project-unregister-path" }, h(Code, null, projectPath)),
    h("p", null, copy.impact), h("p", null, copy.recovery));
}
function variableValue(entry) {
  return typeof entry?.value === "string" ? entry.value : entry?.value === undefined ? "" : JSON.stringify(entry.value);
}
function variableSource(entry, t) {
  if (entry?.source?.inherited === true) return t("inherited");
  return t(entry?.source?.kind === "library" ? "library" : "projectSetting");
}

const variableRemovalEffects = {
  library: {
    en: "Removing this library value and its exports affects every project that inherits it.",
    "zh-CN": "移除此库级值及其导出会影响所有继承它的项目。",
    ja: "このライブラリ値とエクスポートを削除すると、継承しているすべてのプロジェクトに影響します。",
    ko: "이 라이브러리 값과 내보내기를 제거하면 이를 상속하는 모든 프로젝트에 영향을 줍니다.",
    fr: "La suppression de cette valeur de bibliothèque et de ses exportations affecte tous les projets qui en héritent.",
  },
  project: {
    en: "Removes only this project's value and exports; a library value with this name will show again if one exists.",
    "zh-CN": "只移除本项目的值和导出；如果库中有同名值，本项目会重新显示该值。",
    ja: "このプロジェクトの値とエクスポートだけを削除します。同名のライブラリ値があれば再び表示されます。",
    ko: "이 프로젝트의 값과 내보내기만 제거합니다. 같은 이름의 라이브러리 값이 있으면 다시 표시됩니다.",
    fr: "Supprime uniquement la valeur et les exportations de ce projet ; une valeur de bibliothèque du même nom réapparaîtra si elle existe.",
  },
};
function variableRemovalEffect(entry, locale) {
  const scope = entry?.source?.kind === "library" ? "library" : "project";
  return variableRemovalEffects[scope][locale] ?? variableRemovalEffects[scope].en;
}

function VariableEditor({ ctx, entry, names, close, remove }) {
  const { t, busy } = ctx;
  const [nameTaken, setNameTaken] = useState(false);
  const save = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = form.get("name").trim();
    if (!entry && names.has(name)) { setNameTaken(true); return; }
    if (await ctx.save("/api/variables", {
      name, type: form.get("type"), value: form.get("value"),
      description: form.get("description"), order: form.get("order"), exports: variableTargets.filter((target) => form.has(target)),
    })) close();
  };
  return h("form", { className: "atelier-form atelier-variable-editor", onSubmit: save, "aria-label": t(entry ? "editVariable" : "addVariable") },
    h("div", { className: "atelier-edit-fields" },
      h(Field, { label: t("name") }, h(Input, { name: "name", defaultValue: entry?.name, readOnly: Boolean(entry), required: true,
        "aria-invalid": nameTaken || undefined, onChange: () => setNameTaken(false) })),
      h(Field, { label: t("kind") }, h(Select, { name: "type", defaultValue: entry?.type ?? "string",
        options: variableTypes.map((type) => ({ value: type, label: t(type === "string" ? "text" : type) })) })),
      h(Field, { label: t("order") }, h(Input, { name: "order", type: "number", min: 0, defaultValue: entry?.order }))),
    h(Field, { label: t("value") }, h(Textarea, { name: "value", rows: 3, defaultValue: variableValue(entry), required: true })),
    h(Field, { label: t("description") }, h(Input, { name: "description", defaultValue: entry?.description })),
    h("fieldset", { className: "atelier-variable-exports" }, h("legend", null, t("variableExport")),
      variableTargets.map((target) => h("label", { key: target, className: "atelier-variable-export-option" },
        h(Checkbox, { id: "variable-export-" + target, name: target,
          defaultChecked: rowsOf(entry?.exports).includes(target) }),
        h("span", null, target === "agents" ? "AGENTS.md" : t("handoff"))))),
    nameTaken && h(InlineAlert, { tone: "danger", role: "alert", className: "atelier-alert" }, t("variableNameTaken")),
    h("div", { className: "atelier-actions" },
      h(Button, { variant: "primary", size: "sm", type: "submit", loading: busy }, t("save")),
      h(Button, { type: "button", variant: "quiet", size: "sm", onClick: close }, t("cancel")),
      entry && entry.source?.inherited !== true && h(Button, { type: "button", variant: "quiet", size: "sm", onClick: () => remove(entry) }, t("remove"))));
}

export function Variables({ ctx, primary }) {
  const { t, recordId, open, api, version } = ctx;
  const root = useRead(api, "/api/managed-output", version);
  const modelPolicy = useRead(api, "/api/model-policy?host=codex", version);
  const variables = rowsOf(primary.data?.variables);
  const selected = variables.find((entry) => entry.name === recordId);
  const [adding, setAdding] = useState(false);
  useAdd(ctx, () => setAdding(true));
  const close = () => { setAdding(false); if (recordId) open("variables"); };
  const remove = (entry) => ctx.ask({
    title: t("removeVariableTitle", { name: entry.name }), message: h("span", { className: "atelier-variable-remove-message" },
      h("strong", null, entry.name), " · ", variableValue(entry), " · ",
      variableSource(entry, t), " · ", variableRemovalEffect(entry, ctx.locale), " ", t("variableRecover")),
    confirm: t("remove"), danger: true,
    submit: async () => {
      const result = await ctx.save("/api/variables", { name: entry.name }, "DELETE");
      if (result) close();
      return result;
    },
  });
  const settings = rowsOf(ctx.catalog.data?.settings);
  const systemSetting = (key) => settings.filter((setting) => setting.key === key)
    .map((setting) => [key, setting.currentValue ?? setting.defaultValue, setting.source, "settings"]);
  const categories = rowsOf(modelPolicy.data?.selectedPolicy?.categories ?? modelPolicy.data?.onboarding?.categories);
  const systems = [
    ...systemSetting("design.authority"),
    ["models.engine-policy", modelPolicy.loading ? t("loading") : modelPolicy.error ? t("failed") : categories.map((item) => item.name).join(" · "), "device", "models"],
    ...systemSetting("artifact.language"),
    ...(root.data?.projectPath ? [["agents.projectRoot", root.data.projectPath, "device", "projects"]] : []),
  ];
  const select = (entry) => {
    setAdding(false);
    open("variables", entry === selected ? undefined : entry.name);
  };
  const columns = [["name", "name", "13rem"], ["value", "value", "minmax(12rem, 1fr)"], ["source", "source", "9rem"],
    ["export", "variableExport", "10rem"], ["action", "", "9rem"]];
  const rows = variables.map((entry) => ({
    id: entry.name,
    name: h(RowTitle, { title: entry.name, selected: entry === selected, onSelect: () => select(entry) }),
    value: variableValue(entry), source: variableSource(entry, t),
    export: dash(rowsOf(entry.exports).map((target) => target === "agents" ? "AGENTS.md" : t("handoff")).join(" · ")),
    action: h(Button, { variant: "quiet", size: "sm", "aria-expanded": entry === selected && !adding, onClick: () => select(entry) },
      t(entry === selected && !adding ? "collapse" : entry.source?.inherited === true ? "overrideVariable" : "edit")),
  }));
  const throughSelection = selected && !adding ? variables.indexOf(selected) + 1 : rows.length;
  return h(ReadState, { result: primary, t },
    h(Section, { title: t("customVariables") },
      rows.length ? h(WholeRowSelection, null, h(Grid, { label: t("customVariables"), t, columns, rows: rows.slice(0, throughSelection) }))
        : !adding && h(EmptyState, { className: "atelier-variable-empty", title: t("noVariables"), description: t("variablesNote"),
          action: h(Button, { size: "sm", variant: "secondary", onClick: () => setAdding(true) }, t("addVariable")) }),
      (adding || selected) && h(VariableEditor, { key: adding ? "new" : selected.name, ctx, entry: adding ? undefined : selected,
        names: new Set([...systemVariableNames, ...variables.map((entry) => entry.name)]), close, remove }),
      throughSelection < rows.length && h(WholeRowSelection, null, h(Grid, { label: t("customVariables"), t, columns, rows: rows.slice(throughSelection), continuation: true }))),
    h(Section, { className: "atelier-system-variables", title: t("systemVariables"), aside: t("systemVariablesNote") },
      h(Grid, { label: t("systemVariables"), t, columns: [["name", "name", "18rem"], ["value", "value", "minmax(12rem, 1fr)"],
        ["source", "source", "9rem"], ["action", "", "9rem"]],
        rows: systems.map(([name, value, source, route]) => ({ id: name,
          name: h(Code, null, name), value: dash(value), source: t(source === "device" ? "localOnly" : source?.inherited === true ? "inherited" : "projectSetting"),
          action: h(Button, { size: "sm", variant: "quiet", onClick: () => open(route) }, t(route)),
        })),
      })));
}

function gatePayload(entry) {
  return {
    name: entry.name, command: entry.command, root: entry.root ?? ".", covers: rowsOf(entry.covers),
    required: entry.required === true, enabled: entry.enabled === true, releaseOnly: entry.releaseOnly === true,
    order: entry.order, repository: entry.repository,
  };
}

function gateDraft(entry) {
  return {
    name: entry?.name ?? "", command: JSON.stringify(entry?.command ?? ["pnpm", "test"], null, 2),
    root: entry?.root ?? ".", covers: rowsOf(entry?.covers).join(", "), order: String(entry?.order ?? ""),
    required: entry?.required ?? true, enabled: entry?.enabled ?? true, releaseOnly: entry?.releaseOnly ?? false,
  };
}

function GateEditor({ ctx, entry, results, onRemove, onCreated }) {
  const { t, busy } = ctx;
  const [draft, setDraft] = useState(() => gateDraft(entry));
  const [invalid, setInvalid] = useState(false);
  const update = (key, value) => setDraft((current) => ({ ...current, [key]: value }));
  const reset = () => { setDraft(gateDraft(entry)); setInvalid(false); };
  const save = async (event) => {
    event.preventDefault();
    let command;
    try { command = JSON.parse(draft.command); } catch { setInvalid(true); return; }
    if (!Array.isArray(command) || command.length === 0 || !command.every((part) => typeof part === "string" && part.length > 0)) {
      setInvalid(true);
      return;
    }
    const name = draft.name.trim();
    if (!name) { setInvalid(true); return; }
    const result = await ctx.save("/api/gates", {
      name, command, root: draft.root.trim() || ".",
      covers: draft.covers.split(",").map((value) => value.trim()).filter(Boolean),
      order: draft.order || undefined, required: draft.required, enabled: draft.enabled,
      releaseOnly: draft.releaseOnly, repository: entry?.repository,
    });
    if (result) {
      setInvalid(false);
      if (!entry) onCreated(name);
    }
  };
  const result = rowsOf(results).find((item) => item.name === entry?.name);
  return h("div", { className: "atelier-gate-inspector" },
    h(Detail, { title: entry?.name ?? t("add") },
      h("form", { className: "atelier-form atelier-gate-editor", onSubmit: save },
        h(Field, { label: t("name") }, h(Input, { name: "name", value: draft.name, readOnly: Boolean(entry), required: true,
          onChange: (event) => update("name", event.currentTarget.value) })),
        h(Field, { label: t("command") }, h(Textarea, { name: "command", rows: 4, value: draft.command,
          "aria-invalid": invalid || undefined, onChange: (event) => { update("command", event.currentTarget.value); setInvalid(false); } })),
        h("div", { className: "atelier-edit-fields atelier-gate-path-fields" },
          h(Field, { label: t("projectRoot") }, h(Input, { name: "root", value: draft.root, required: true,
            onChange: (event) => update("root", event.currentTarget.value) })),
          h(Field, { label: t("gateCoverage") }, h(Input, { name: "covers", value: draft.covers,
            onChange: (event) => update("covers", event.currentTarget.value) })),
          h(Field, { label: t("order") }, h(Input, { name: "order", type: "number", min: 0, value: draft.order,
            onChange: (event) => update("order", event.currentTarget.value) }))),
        h("div", { className: "atelier-gate-toggles" }, [
          ["required", "required"], ["enabled", "enabled"], ["releaseOnly", "releaseOnly"],
        ].map(([key, label]) => h("div", { className: "atelier-rule-setting", key },
          h("strong", null, t(label)), h(Switch, { "aria-label": t(label), checked: draft[key], disabled: busy,
            onChange: (event) => update(key, event.currentTarget.checked) })))),
        invalid && h(InlineAlert, { tone: "danger", role: "alert", className: "atelier-alert" }, t("invalidForm")),
        h("div", { className: "atelier-actions" },
          h(Button, { type: "submit", variant: "primary", size: "sm", loading: busy }, t("save")),
          h(Button, { type: "button", variant: "quiet", size: "sm", onClick: reset, disabled: busy }, t("cancel")),
          entry && h(Button, { type: "button", variant: "quiet", size: "sm", onClick: () => onRemove(entry), disabled: busy }, t("remove")))),
      entry && h(Section, { title: t("lastResult") }, result ? h(TextOrJson, { value: result }) : h("p", { className: "atelier-muted" }, "—"))));
}

export function Gates({ ctx, primary }) {
  const { api, version, t, open, busy, recordId, library } = ctx;
  const data = primary.data ?? {};
  const migrated = useRead(api, "/api/migrated-gates", version);
  const run = useRead(api, "/api/gates/last-run", version);
  const workList = useRead(api, "/api/work", version);
  const gates = rowsOf(data.gates);
  const selected = gates.find((entry) => entry.name === recordId) ?? (recordId ? undefined : gates[0]);
  const [adding, setAdding] = useState(false);
  const [releaseEntry, setReleaseEntry] = useState(null);
  useAdd(ctx, () => setAdding(true));
  const remove = (entry) => ctx.ask({
    title: t("removeGateTitle", { name: entry.name }), message: h("div", { className: "atelier-gate-remove-summary" },
      h("strong", null, entry.name),
      h("div", { className: "atelier-mono" }, JSON.stringify(entry.command ?? [])),
      h(Facts, { entries: [
        [t("scope"), library?.configurationProjectId ? library.name ?? t("project") : t("library")],
        [t("lastResult"), (() => {
          const latest = results.find((item) => item.name === entry.name);
          return latest ? t(latest.ok ? "normal" : "failed") + (elapsedLabel(latest.durationMs, ctx.locale) ? " · " + elapsedLabel(latest.durationMs, ctx.locale) : "")
            : run.loading ? t("loading") : t("noResult");
        })()],
        [t("gatePolicy"), [t(entry.enabled ? "enabled" : "disabled"), t(entry.required ? "required" : "optional"), entry.releaseOnly ? t("releaseOnly") : null].filter(Boolean).join(" · ")],
      ] }),
      h("p", null, t("gateRemovalPolicy")),
      h("p", null, t("gateRemoveEffect")),
      h("p", null, t("gateRecover"))),
    confirm: t("remove"), danger: true,
    submit: () => ctx.save("/api/gates", { name: entry.name }, "DELETE"),
  });
  const release = (entry, event) => {
    const id = entry.workId ?? entry.work?.id;
    const workItem = rowsOf(workList.data?.records).find((item) => item.id === id);
    setReleaseEntry({ ...entry, triggerRef: { current: event.currentTarget },
      workTitle: workItem?.title ?? entry.work?.title ?? (workList.loading ? t("loading") : t("unset")),
      externalKey: workItem?.externalKey ?? entry.work?.externalKey ?? null });
  };
  const results = rowsOf(run.data?.run?.gates);
  const detail = selected || adding
    ? h(GateEditor, { key: adding ? "new-gate" : selected.name + JSON.stringify(gatePayload(selected)), ctx,
      entry: adding ? undefined : selected, results, onRemove: remove,
      onCreated: (name) => { setAdding(false); open("gates", name); } })
    : h(Section, { title: t("detail") }, h("p", { className: "atelier-muted" }, t("emptyDetail")),
      h(Button, { size: "sm", variant: "secondary", onClick: () => setAdding(true) }, t("add")));
  return h(ReadState, { result: primary, t },
    h(Split, { aside: detail },
      h(Proposals, { proposals: data.proposals, ctx }),
      h(ReadState, { result: migrated, t }, (value) => rowsOf(value.gates).map((entry) => h(InlineAlert, { key: entry.id, tone: "warning", className: "atelier-alert" },
        h(Badge, null, t("gates")), h("span", null, dash(entry.title)),
        h(Button, { size: "sm", variant: "secondary", onClick: (event) => release(entry, event) }, t("release"))))),
      h(Section, { title: t("gates"), aside: h(Button, { size: "sm", variant: "secondary", onClick: () => setAdding(true) }, t("add")) },
        h(WholeRowSelection, null, h(Grid, { label: t("gates"), t,
          columns: [["order", "order", "4rem"], ["name", "gates", "minmax(12rem, 1fr)"], ["covers", "gateCoverage", "10rem"], ["required", "required", "5rem"], ["result", "lastResult", "7rem"], ["enabled", "enabled", "5rem"]],
          rows: gates.map((entry) => ({
            id: entry.name, order: dash(entry.order),
            name: h(RowTitle, { title: entry.name, selected: entry === selected, onSelect: () => open("gates", entry.name) }),
            covers: h(Code, null, rowsOf(entry.covers).join(" · ")), required: entry.required ? t("required") : "—",
            result: results.some((item) => item.name === entry.name) && (() => {
              const latest = results.find((item) => item.name === entry.name);
              const duration = elapsedLabel(latest.durationMs, ctx.locale);
              return h(Dot, { tone: latest.ok ? "positive" : "danger" },
                t(latest.ok ? "normal" : "failed"), duration ? " · " + duration : "");
            })(),
            enabled: h(Switch, { "aria-label": entry.name, disabled: busy, checked: entry.enabled === true,
              onChange: (event) => ctx.save("/api/gates", { ...gatePayload(entry), enabled: event.currentTarget.checked }) }),
          })),
        }))),
      releaseEntry && h(MigratedGateReleaseDialog, { ctx, entry: releaseEntry, onClose: () => setReleaseEntry(null) })));
}

function MigratedGateReleaseDialog({ ctx, entry, onClose }) {
  const { t, busy } = ctx;
  const [ticket, setTicket] = useState("");
  const [impact, setImpact] = useState("");
  const [reason, setReason] = useState("");
  const workId = entry.workId ?? entry.work?.id ?? t("unset");
  const workTitle = entry.work?.title ?? entry.workTitle ?? t("unset");
  const submit = async (event) => {
    event.preventDefault();
    const fields = { ticket: ticket.trim(), impact: impact.trim(), reason: reason.trim() };
    if (!fields.ticket || !fields.impact || !fields.reason || busy) return;
    if (await ctx.save("/api/migrated-gates/release", { id: entry.id, ...fields })) onClose();
  };
  return h(SystemModalLayer, { triggerRef: entry.triggerRef },
    h(Dialog, { open: true, title: ctx.t("migratedReleaseTitle", { title: entry.title }),
      triggerRef: entry.triggerRef, className: "atelier-migrated-gate-release",
      onOpenChange: (open) => { if (!open && !busy) onClose(); } },
      h("form", { className: "atelier-form", onSubmit: submit },
        h("p", { className: "atelier-dialog-lead" }, entry.title),
        h(Facts, { entries: [
          [t("migratedTarget"), workId],
          [t("externalTicket"), entry.externalKey ?? t("unset")],
          [t("title"), workTitle],
          [t("migratedActor"), ctx.api.actor ?? t("thisDevice")],
        ] }),
        h(Field, { label: t("externalTicket") }, h(Input, { name: "ticket", required: true, value: ticket,
          "aria-describedby": "atelier-migrated-release-note", onChange: (event) => setTicket(event.currentTarget.value) })),
        h(Field, { label: t("workItemImpact") }, h(Textarea, { name: "impact", rows: 2, required: true, value: impact,
          "aria-describedby": "atelier-migrated-release-note", onChange: (event) => setImpact(event.currentTarget.value) })),
        h(Field, { label: t("reason") }, h(Textarea, { name: "reason", rows: 3, required: true, value: reason,
          "aria-describedby": "atelier-migrated-release-note",
          onChange: (event) => setReason(event.currentTarget.value) })),
        h("p", { id: "atelier-migrated-release-note", className: "atelier-muted" }, t("migratedReleaseFieldsStored")),
        h("div", { className: "atelier-dialog-actions" },
          h(Button, { type: "button", variant: "quiet", disabled: busy, onClick: onClose }, t("cancel")),
          h(Button, { type: "submit", variant: "danger", loading: busy,
            disabled: busy || !ticket.trim() || !impact.trim() || !reason.trim() }, t("release"))))));
}

function DeviceStream({ api, version, stream, deviceId, t, locale }) {
  const endpoint = "/api/activity?q=" + encodeURIComponent(stream.streamId) + "&offset=0";
  const read = useRead(api, endpoint, version + "/" + stream.headEventHash);
  const records = rowsOf(read.data?.records);
  const last = records.find((record) => record.streamId === stream.streamId && record.eventHash === stream.headEventHash);
  const ownStream = stream.deviceId === deviceId;
  const lastWrite = read.loading ? t("loading") : read.error ? t("failed") : displayDate(last?.occurredAt, locale);
  return h("li", { className: "atelier-device-stream" },
    h("div", null, h("strong", null, ownStream ? t("thisDevice") : stream.displayName ?? t("device-stream")), h(Code, null, stream.streamId)),
    h(Facts, { entries: [[t("engine-version"), stream.engineVersion], [t("version"), stream.sequence],
      [t("updated"), lastWrite]] }));
}

export function Health({ ctx, primary }) {
  const { t, locale, library, api, version, open } = ctx;
  const backups = useRead(api, "/api/config-backups", version);
  const checks = rowsOf(primary.data?.checks);
  const libraryStatus = primary.data?.library ?? {};
  const streams = rowsOf(libraryStatus.streams);
  const deviceId = checks.find((item) => item.check === "device-stream")?.detail?.deviceId;
  const [expanded, setExpanded] = useState(new Set());
  const failures = checks.filter((item) => !item.ok).length;
  const checkRoutes = {
    "engine-version": ["settings"], "hooks-present": ["rules"], "skill-copies": ["settings"],
    registry: ["projects"], "library-format": ["projects"], "device-stream": ["projects"],
    "managed-sections": ["rules"], "cloud-flag": ["settings"],
  };
  const checkAdvice = {
    "engine-version": ["healthAdviceEngineVersion", "healthActionEngineVersion"],
    "hooks-present": ["healthAdviceHooksPresent", "healthActionHooksPresent"],
    "skill-copies": ["healthAdviceSkillCopies", "healthActionSkillCopies"],
    registry: ["healthAdviceRegistry", "healthActionRegistry"],
    "library-format": ["healthAdviceLibraryFormat", "healthActionLibraryFormat"],
    "device-stream": ["healthAdviceDeviceStream", "healthActionDeviceStream"],
    "managed-sections": ["healthAdviceManagedSections", "healthActionManagedSections"],
    "cloud-flag": ["healthAdviceCloudFlag", "healthActionCloudFlag"],
  };
  const toggle = (id) => setExpanded((current) => {
    const next = new Set(current);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  return h(ReadState, { result: primary, t, keepPrevious: true }, h(Split, {
    aside: h("div", { className: "atelier-health-aside" },
      h(Section, { title: t("thisDevice") }, h(Facts, { entries: [
        [t("engine"), primary.data?.engineVersion], [t("projectRoot"), h(Code, null, ctx.proseRoot)],
        [t("ago"), displayDate(primary.readAt, locale)],
      ] })),
      h(Section, { title: t("devices"), aside: streams.length }, streams.length
        ? h("ul", { className: "atelier-health-streams" }, streams.map((stream) => h(DeviceStream, {
          key: stream.streamId, api, version, stream, deviceId, t, locale,
        })))
        : h(Empty, { t, title: "devices", note: null })),
      h(Section, { title: t("library") }, h(Facts, { entries: [
        [t("name"), library?.name], [t("version"), primary.data?.version],
        [t("rejected"), libraryStatus.rejectedEventCount], [t("scope"), libraryStatus.configProjection],
      ] }), h("div", { className: "atelier-actions" },
        h(Button, { size: "sm", variant: "quiet", onClick: () => open("projects") }, t("projects")),
        h(Button, { size: "sm", variant: "quiet", onClick: () => open("settings", "storage") }, t("backups")))),
      h(Section, { title: t("backups"), className: "atelier-health-backups" },
        h(ReadState, { result: backups, t }, (data) => data.scanStatus === "not-scanned"
          ? h(Empty, { t, title: "backupScanUnavailable", note: null })
          : h(Facts, { entries: [
            [t("devices"), rowsOf(data.groups).length],
            [t("backupActive"), rowsOf(data.groups).reduce((sum, group) => sum + Number(group.activeCount ?? 0), 0)],
            [t("backupRecoverable"), rowsOf(data.groups).reduce((sum, group) => sum + Number(group.recoverableCount ?? 0), 0)],
          ] })))),
  },
  h(Section, { title: t("check") + " · " + checks.length, className: "atelier-health-check-section", aside: h("div", { className: "atelier-health-heading" },
    h(Dot, { tone: failures ? "warning" : "positive" }, failures ? failures + " · " + t("attention") : t("normal")),
    h("span", null, t("healthSummary", { total: checks.length, failed: failures })),
    primary.readAt && h("span", { className: "atelier-muted" },
      ctx.t("healthLastChecked", { at: displayDate(primary.readAt, locale) }), primary.durationMs == null ? "" : " · " + ctx.t("healthCheckDuration", { duration: elapsedLabel(primary.durationMs, locale) })),
    primary.loading && h("span", { role: "status", className: "atelier-muted" }, t("refreshing")),
    h(Button, { size: "sm", variant: "quiet", loading: primary.loading, onClick: primary.reload }, t("refresh"))) },
    checks.length ? h("ul", { className: "atelier-checks" }, checks.map((check) => h("li", { key: check.check },
      h("div", { className: "atelier-check-row" },
        h(Icon, { name: check.ok ? "check" : "alert-triangle", size: "sm" }),
        h("strong", null, t(check.check)), h(Dot, { tone: check.ok ? "positive" : "warning" }, t(check.ok ? "normal" : "attention")),
        h(Button, { variant: "quiet", size: "sm", "aria-expanded": expanded.has(check.check), onClick: () => toggle(check.check) },
          t(expanded.has(check.check) ? "collapseDetails" : "expandDetails")),
        !check.ok && checkRoutes[check.check] && h(Button, { variant: "quiet", size: "sm", onClick: () => open(...checkRoutes[check.check]) },
          t(checkAdvice[check.check]?.[1] ?? "healthAction"))),
      expanded.has(check.check) && h("div", { className: "atelier-health-detail" },
        !check.ok && checkAdvice[check.check] && h("p", { className: "atelier-health-advice" }, t(checkAdvice[check.check][0])),
        h("div", { className: "atelier-actions" }, h(Code, null, check.reasonCode),
          check.reasonCode && h(ClipboardCopyButton, { text: check.reasonCode, ariaLabel: t("copy"), locale })),
        h(TextOrJson, { value: check.detail }))))) : h(Empty, { t }))));
}

function ManagedRootFields({ ctx, current, roots }) {
  const { t, api, version } = ctx;
  const [projectPath, setProjectPath] = useState(() =>
    roots.find((entry) => entry.projectPath === current?.projectPath)?.projectPath ?? roots[0]?.projectPath ?? "");
  const sameRoot = projectPath === current?.projectPath;
  const preview = useRead(api, projectPath && !sameRoot ? queryPath("/api/managed-output", { projectPath }) : null, version);
  const target = sameRoot ? current : preview.data;
  const targetStatus = preview.loading ? t("loading")
    : !target ? t("rootTargetUnknown")
      : !target.directoryExists ? t("noDirectory")
        : t(target.fileExists ? "filePresent" : "noAgentsFile");
  const offerCreate = Boolean(!sameRoot && target?.directoryExists && !target?.fileExists);
  return h("div", { className: "atelier-managed-root-fields" },
    h(Field, { label: t("registeredDirectory") }, h(Select, {
      name: "projectPath", value: projectPath, required: true, "aria-label": t("registeredDirectory"),
      options: roots.map((entry) => ({ value: entry.projectPath, label: entry.projectPath })),
      onChange: (event) => setProjectPath(event.currentTarget.value),
    })),
    h(Facts, { entries: [
      [t("projectRoot"), current?.projectPath],
      [t("rootCurrentFile"), t(current?.fileExists ? "filePresent" : "noAgentsFile")],
      [t("rootTargetFile"), h("div", null, projectPath && h(Code, null, projectPath.replace(/[/\\]$/u, "") + "/AGENTS.md"),
        h("div", { role: "status" }, targetStatus))],
    ] }),
    h("p", { className: "atelier-muted" }, t("managedRootChangeEffect")),
    offerCreate && h("label", { className: "atelier-managed-root-create" },
      h(Checkbox, { name: "createAgentsMd" }), h("span", null, ctx.t("createManagedAgentsFile"))));
}

export function Projects({ ctx, primary }) {
  const { t, library, catalog, open, api, version } = ctx;
  const root = useRead(api, "/api/managed-output", version);
  const work = useRead(api, "/api/work", version);
  const status = useRead(api, "/api/status", version, { accepts: "PORTAL_STATUS_DEGRADED" });
  const latest = primary.data ?? {};
  const entries = rowsOf(latest.libraries);
  const projects = rowsOf(catalog.data?.projects);
  const registrations = rowsOf(latest.paths);
  const selectedLibrary = latest.selected ?? library;
  const workCount = work.data?.total ?? rowsOf(work.data?.records).length;
  const roots = entries.filter((entry) => entry.libraryId === library?.libraryId
    && registrations.some((item) => item.projectPath === entry.projectPath && item.projectPathExists && item.libraryPathExists));
  const roles = [["project", t("project")], ["coordination", t("coordination")]];
  const coordinationLibraries = entries.filter((entry) => entry.chain?.role === "coordination");
  if (selectedLibrary?.libraryId && !coordinationLibraries.some((entry) => entry.libraryId === selectedLibrary.libraryId)) {
    coordinationLibraries.push({ ...selectedLibrary, name: (selectedLibrary.name ?? selectedLibrary.libraryId) + " · " + t("thisLibrary") });
  }
  const register = () => ctx.ask({
    title: t("registerProjectDirectory"), confirm: t("registerProjectDirectory"), fields: [
      { name: "projectPath", label: t("registeredDirectory"), required: true },
      { name: "projectId", label: t("project"), required: true, value: library?.configurationProjectId, options: projects.map((item) => [item.id, item.name]) },
    ],
    afterFields: h("p", { className: "atelier-muted" }, t("projectRegistrationHint")),
    submit: (form) => ctx.save("/api/libraries/register", { projectPath: form.get("projectPath"), projectId: form.get("projectId") }),
  });
  const changeRoot = () => ctx.ask({
    title: t("changeManagedRoot"),
    message: t("managedRootNote"),
    beforeFields: h(ManagedRootFields, { ctx, current: root.data, roots }),
    submit: async (form) => {
      const projectPath = String(form.get("projectPath") ?? "");
      const switched = await ctx.save("/api/managed-output", { projectPath, expectedProjectPath: root.data?.projectPath ?? null });
      if (!switched) return false;
      if (form.has("createAgentsMd") && switched.readback?.projectPath === projectPath
        && switched.readback.directoryExists && !switched.readback.fileExists) {
        const agentsPath = projectPath.replace(/[/\\]$/u, "") + (projectPath.includes("\\") ? "\\AGENTS.md" : "/AGENTS.md");
        await ctx.save("/api/agents-md?scope=managed-output", {
          file: "AGENTS.md", text: "", expectedText: "", expectedPath: agentsPath,
        }, "PUT");
      }
      return true;
    },
  });
  const remove = async (entry, trigger) => {
    const targetContext = ctx.captureContext();
    const plan = await ctx.save("/api/libraries/unregister", { projectPath: entry.projectPath });
    if (!plan || !ctx.isCurrentContext(targetContext)) return;
    ctx.ask({
      title: t("unregisterProjectTitle", { path: entry.projectPath }), message: projectUnregisterMessage(ctx.locale, entry.projectPath), confirm: t("remove"), danger: true,
      restoreFocus: () => scheduleUnregisterFocusReturn({ ctx, targetContext, projectPath: entry.projectPath, trigger }),
      submit: () => ctx.save("/api/libraries/unregister", { projectPath: entry.projectPath, confirm: true }),
    }, trigger);
  };
  const declare = () => ctx.ask({
    title: t("declareLibraryRole"),
    confirm: t("declareRoleAction"),
    beforeFields: h(Facts, { entries: [
      [t("declarationTarget"), h("span", null, selectedLibrary?.name ?? t("library"), " · ", h(Code, null, selectedLibrary?.libraryId))],
      [t("role"), selectedLibrary?.chain?.role ? t(selectedLibrary.chain.role) : t("roleUndeclared")],
      [t("coordinationLibrary"), selectedLibrary?.chain?.coordinationLibraryId ?? t("unset")],
    ] }),
    fields: [
      { name: "role", label: t("role"), hint: t("roleChoiceHint"), required: true, value: "project", options: roles },
      { name: "coordinationLibraryId", label: t("coordinationLibrary"), value: library?.chain?.coordinationLibraryId ?? "",
        hint: t("coordinationLibraryHint"),
        options: [["", "—"], ...coordinationLibraries.map((entry) => [entry.libraryId, entry.name ?? entry.libraryId])] },
    ],
    afterFields: h("p", { className: "atelier-role-declaration-note atelier-muted" },
      t("roleAuthorizationPrefix"), " ", h(Code, null, ctx.api.actor ?? t("unset"))),
    submit: (form) => ctx.save("/api/chain-identity", { role: form.get("role"), coordinationLibraryId: form.get("coordinationLibraryId") }),
  });
  const libraryPanel = h(Section, { title: t("library"), className: "atelier-project-library" },
    h(Facts, { entries: [
      [t("name"), selectedLibrary?.name], [t("source"), h(Code, null, selectedLibrary?.libraryPath)],
      [t("project"), selectedLibrary?.configurationProjectId], [t("role"), selectedLibrary?.chain?.role ? t(selectedLibrary.chain.role) : "—"],
      [t("projects"), projects.length], [t("work"), work.loading ? t("loading") : work.error ? t("failed") : workCount],
      [t("devices"), rowsOf(status.data?.library?.streams).length],
    ] }));
  const rootPanel = h(Section, { title: t("managedAgentsRoot"), aside: t("localOnly") },
    h(ReadState, { result: root, t }, (data) => h("div", null,
      h("div", { className: "atelier-toolbar" }, data.projectPath ? h(Code, null, data.projectPath) : h("span", null, t("noManagedRoot")),
        h(Button, { size: "sm", variant: "secondary", onClick: changeRoot, disabled: roots.length === 0, disabledReason: t("register") }, t("changeManagedRoot")),
        data.directoryExists && h(Button, { size: "sm", variant: "quiet", onClick: () => open("rules") }, t(data.fileExists ? "rules" : "createFile"))),
      data.projectPath && !data.directoryExists && h(InlineAlert, { tone: "warning", role: "alert", className: "atelier-alert" }, t("noDirectory")),
      h(Facts, { entries: [[t("rootCurrentFile"), data.fileExists ? t("filePresent") : t("noAgentsFile")]] }),
      h("p", { className: "atelier-help" }, t("managedRootNote")))));
  const projectsPanel = h(Section, { title: t("project"), aside: h(Button, { size: "sm", variant: "secondary", onClick: register, disabled: projects.length === 0 }, t("register")) },
    projects.length ? h(Grid, { label: t("projects"), t,
      columns: [["name", "project", "14rem"], ["role", "role", "8rem"], ["paths", "registered", "minmax(13rem, 1fr)"], ["authority", "designAuthority", "12rem"], ["work", "work", "6rem"], ["choose", "", "10rem"]],
      rows: projects.map((item) => {
        const paths = entries.filter((entry) => entry.projectId === item.id && entry.libraryId === library?.libraryId);
        return { id: item.id, name: item.name,
          role: paths[0]?.chain?.role ? t(paths[0].chain.role) : "—",
          paths: paths.length ? h(Code, null, paths.map((entry) => entry.projectPath).join(" · ")) : h("span", { className: "atelier-project-unregistered" }, t("projectUnregistered")),
          authority: item.id === library?.configurationProjectId ? h(Code, null, catalog.data?.design?.authority) : "—",
          work: item.id === library?.configurationProjectId ? (work.loading ? "…" : work.error ? "—" : workCount) : "—",
          choose: h(Button, { size: "sm", variant: "quiet", disabled: item.id === library?.configurationProjectId, onClick: () => ctx.select("/api/configuration-scope", { projectId: item.id }) }, t("switchTo")) };
      }),
    }) : h("div", { className: "atelier-project-empty" },
      h(Empty, { t, title: "project", note: null }), h("p", { className: "atelier-muted" }, t("projectNoMatches"))));
  const registeredPanel = h(Section, { title: t("registered"), aside: t("localOnly") },
    entries.length > 0 && registrations.length > 0 ? h(Grid, { label: t("registered"), t,
      columns: [["path", "registered", "minmax(0, 1fr)"], ["stage", "stage", "6rem"], ["actions", "", "9rem"]],
      rows: entries.map((entry) => {
        const path = registrations.find((item) => item.projectPath === entry.projectPath);
        const current = entry.projectPath === library?.projectPath;
        return { id: entry.projectPath, path: h("div", { className: "atelier-registered-directory" },
          h(Code, null, entry.projectPath), h("span", { className: "atelier-muted" }, [entry.name, entry.libraryId].filter(Boolean).join(" · "))),
          stage: h(Dot, { tone: path?.projectPathExists && path?.libraryPathExists ? "positive" : "warning" }, t(path?.projectPathExists && path?.libraryPathExists ? "normal" : "attention")),
          actions: h("div", { className: "atelier-actions" },
            h(Button, { size: "sm", variant: "quiet", disabled: current,
              disabledReason: current ? t("registrationAlreadySelected") : undefined,
              onClick: () => ctx.select("/api/library", { library: entry.projectPath }) }, t("switchTo")),
            h(Button, { size: "sm", variant: "quiet", disabled: current,
              disabledReason: current ? t("registrationInUse") : undefined,
              "data-atelier-unregister-trigger": entry.projectPath,
              onClick: (event) => remove(entry, event.currentTarget) }, t("remove"))) };
      }),
    }) : h("div", { className: "atelier-registered-empty" },
      h(Empty, { t, title: "registered", note: null }),
      h("p", { className: "atelier-muted" }, ctx.t("registeredEmptyNote")),
      h(Button, { size: "sm", variant: "secondary", onClick: register, disabled: projects.length === 0,
        disabledReason: projects.length === 0 ? t("project") : undefined }, t("register"))));
  return h(ReadState, { result: primary, t },
    h("div", { className: "atelier-project-layout" },
      rootPanel,
      latest.selected?.chain === null && h(InlineAlert, { tone: "warning", className: "atelier-alert" },
        h(Icon, { name: "info" }), t("declareRole"), h(Button, { size: "sm", variant: "secondary", onClick: declare }, t("declareLibraryRole"))),
      projectsPanel,
      h("div", { className: "atelier-project-summary" }, libraryPanel, registeredPanel)));
}
