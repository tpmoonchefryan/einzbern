// SPDX-License-Identifier: Apache-2.0
import {
  createElement as h, createPortal, Fragment, useEffect, useState,
  Button, IconButton, Icon, Input, SearchInput, Select, Textarea, Badge,
  EmptyState, InlineAlert, TableShell, Dialog, Tabs, StatusDot,
} from "./ds/react.mjs";

export { h, Button, IconButton, Icon, Input, Select, Textarea, Badge, InlineAlert, Dialog, Tabs };
export const rowsOf = (value) => Array.isArray(value) ? value : [];
export const dash = (value) => value === undefined || value === null || value === "" ? "—" : value;
export const contains = (value, query) => String(value ?? "").toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());

export function useDebounced(value, milliseconds = 220) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), milliseconds);
    return () => clearTimeout(timer);
  }, [value, milliseconds]);
  return settled;
}

export function useRead(api, path, version, { accepts = null, keepPrevious = false } = {}) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(null);
  const scopeKey = JSON.stringify([path, version]);
  const key = [scopeKey, attempt].join("|");
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    const startedAt = performance.now();
    const failed = (error) => {
      if (controller.signal.aborted) return;
      setState((previous) => ({
        ...(keepPrevious && previous?.scopeKey === scopeKey ? previous : {}),
        key, scopeKey, error,
      }));
    };
    api.read(path, controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      if (data.ok === false && data.reasonCode !== accepts) {
        failed({ reasonCode: data.reasonCode, result: data });
      } else setState({ key, scopeKey, data, readAt: new Date().toISOString(), durationMs: performance.now() - startedAt });
    }, failed);
    return () => controller.abort();
  }, [api, path, key, scopeKey, accepts, keepPrevious]);
  const settled = state?.key === key;
  const visible = settled || (keepPrevious && state?.scopeKey === scopeKey);
  return {
    data: visible ? state.data : null,
    error: settled ? state.error : null,
    loading: Boolean(path && !settled),
    readAt: visible ? state.readAt : null,
    durationMs: visible ? state.durationMs : null,
    reload: () => setAttempt((value) => value + 1),
  };
}

export function Waiting({ t }) {
  return h("div", { className: "atelier-waiting", role: "status" },
    h("span", { className: "atelier-visually-hidden" }, t("loading")),
    h("div", { "aria-hidden": true, className: "atelier-skeleton" }, h("i"), h("i"), h("i")));
}

export function ReadState({ result, t, children, keepPrevious = false }) {
  const showPrevious = keepPrevious && result.data != null;
  if (result.loading && !showPrevious) return h(Waiting, { t });
  const content = () => typeof children === "function" ? children(result.data ?? {}) : children;
  if (result.error) {
    const alert = h(InlineAlert, { tone: "danger", role: "alert", className: "atelier-alert" },
      h(Icon, { name: "alert-triangle" }),
      h("div", null, h("strong", null, t("failed")), h("div", { className: "atelier-mono" }, result.error.reasonCode)),
      result.error.reasonCode === "PORTAL_CONFIGURATION_TARGET_CHANGED"
        ? h(Button, { onClick: () => location.reload(), size: "sm" }, t("retry"))
        : h(Button, { onClick: result.reload, size: "sm" }, t("retry")));
    return showPrevious ? h(Fragment, null, alert, content()) : alert;
  }
  return content();
}

export function Empty({ t, title = "noResults", note = "noRecords" }) {
  return h("div", { className: "atelier-empty" },
    h(EmptyState, { title: t(title), description: note ? t(note) : undefined, iconName: "search" }));
}

export function Section({ title, aside, children, className = "" }) {
  return h("section", { className: "atelier-section " + className },
    h("div", { className: "atelier-section-heading" },
      h("h2", null, title), aside && h("div", { className: "atelier-section-aside" }, aside)),
    children);
}

export function Split({ children, aside, className = "" }) {
  return h("div", { className: "atelier-split " + className, "data-inspector": Boolean(aside) },
    h("div", { className: "atelier-list-pane" }, children),
    aside && h("aside", { className: "atelier-inspector" }, aside));
}

export function Detail({ title, eyebrow, actions, children }) {
  return h("section", { className: "atelier-detail" },
    eyebrow && h("p", { className: "atelier-mono atelier-muted" }, eyebrow),
    h("h2", null, title),
    actions && h("div", { className: "atelier-actions" }, actions),
    children);
}

export function Facts({ entries }) {
  return h("dl", { className: "atelier-facts" },
    entries.map(([label, value]) => h("div", { key: label }, h("dt", null, label), h("dd", null, dash(value)))));
}

export function Dot({ tone = "neutral", children }) {
  return h(StatusDot, { tone, label: children });
}

export function Code({ children }) {
  return h("code", { className: "atelier-mono" }, dash(children));
}

export function TextOrJson({ value }) {
  if (value === undefined || value === null) return "—";
  if (typeof value === "string") return h("p", { className: "atelier-prose" }, value);
  return h("pre", { className: "atelier-code", tabIndex: 0 }, JSON.stringify(value, null, 2));
}

export function Grid({ columns, rows, t, label, continuation = false, emptyState }) {
  if (!rows.length && !emptyState) return h(Empty, { t });
  const mapped = columns.map(([key, title, width, align]) => ({ key, label: title ? t(title) : "", width, align }));
  return h("div", { className: "atelier-table", "data-continuation": continuation || undefined }, h(TableShell, { label, columns: mapped, rows, emptyState }));
}

export function RowTitle({ title, id, selected, onSelect, depth = 0, disclosure }) {
  return h("div", { className: "atelier-row-title", "data-depth": Math.min(3, depth) },
    disclosure && h(IconButton, { size: "sm", variant: "quiet", iconName: disclosure.expanded ? "chevron-down" : "chevron-right",
      ariaLabel: disclosure.label, "aria-expanded": disclosure.expanded, onClick: disclosure.toggle }),
    h(Button, { size: "sm", variant: "quiet", className: "atelier-record-link", "aria-current": selected ? "true" : undefined, onClick: onSelect },
      id && h(Code, null, id), h("span", null, dash(title))));
}

export function Search({ value, onChange, label, submit }) {
  return h("form", { className: "atelier-search", role: "search", onSubmit: (event) => { event.preventDefault(); submit?.(); } },
    h(SearchInput, { label, placeholder: label, value, onChange: (event) => onChange(event.currentTarget.value) }));
}

export function SearchToolbar({ children, note }) {
  return h("div", { className: "atelier-toolbar" }, children, note && h("p", { className: "atelier-muted atelier-toolbar-note" }, note));
}

export function Options({ label, value, onChange, choices, disabled }) {
  return h(Select, {
    "aria-label": label, value, onChange: (event) => onChange(event.currentTarget.value), disabled,
    options: choices.map(([value, label]) => ({ value, label })),
  });
}

export function Pages({ offset, more, size, onOffset, t }) {
  if (!offset && !more) return null;
  return h("div", { className: "atelier-actions atelier-paging" },
    h(Button, { size: "sm", disabled: offset === 0, onClick: () => onOffset(Math.max(0, offset - size)) }, t("previous")),
    h(Button, { size: "sm", disabled: !more, onClick: () => onOffset(offset + size) }, t("next")));
}

export function Field({ label, children }) {
  return h("label", { className: "atelier-field" }, h("span", null, label), children);
}

export function ModalLayer({ triggerRef, children }) {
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

export function EditDialog({ dialog, onClose, onSubmit, busy, t, children }) {
  return h(Dialog, { open: true, title: dialog.title, className: dialog.className,
    onOpenChange: (open) => { if (!open && !busy) onClose(); }, triggerRef: dialog.triggerRef },
    h("form", { className: "atelier-form", onSubmit: (event) => {
      event.preventDefault();
      if (!busy && !dialog.disabledReason) onSubmit(new FormData(event.currentTarget));
    } },
    dialog.message && h("p", { className: "atelier-dialog-lead" }, dialog.message),
    children,
    h("div", { className: "atelier-dialog-actions" },
      h(Button, { variant: "quiet", onClick: onClose, disabled: busy }, t("cancel")),
      h(Button, { variant: dialog.danger ? "danger" : "primary", type: "submit", loading: busy,
        disabled: Boolean(dialog.disabledReason), disabledReason: dialog.disabledReason }, dialog.confirm ?? t("save")))));
}

export function displayDate(value, locale, short = false) {
  if (typeof value !== "string") return "—";
  const time = new Date(value);
  if (Number.isNaN(time.valueOf())) return "—";
  return new Intl.DateTimeFormat(locale, short ? { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }
    : { dateStyle: "medium", timeStyle: "short" }).format(time);
}

const WORK_STATES = {
  planned: ["planned", "neutral"], ready: ["ready", "neutral"], active: ["active", "accent"],
  blocked: ["blocked", "danger"], "pending-validate": ["pendingValidate", "warning"],
  "pending-owner-acceptance": ["pendingValidate", "warning"],
  validated: ["validated", "warning"], done: ["closed", "positive"],
  cancelled: ["cancelled", "neutral"],
};

export function WorkDot({ status, closureReady, t }) {
  if (status === "validated" && closureReady === true) return h(Dot, { tone: "accent" }, t("readyToClose"));
  const [message, tone] = Object.hasOwn(WORK_STATES, status) ? WORK_STATES[status] : ["unknown", "neutral"];
  return h(Dot, { tone }, t(message));
}
