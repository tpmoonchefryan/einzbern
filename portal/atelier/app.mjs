// SPDX-License-Identifier: Apache-2.0
import { ProductShell, ShellLocaleMenu, ShellThemeToggle, Popover, SearchInput, Checkbox, ConfirmActionDialog, createPortal, createRoot, useEffect, useMemo, useRef, useState } from "./ds/react.mjs";
import { AtelierError, openAtelier, queryPath } from "./api.mjs";
import { localeMenu, supported, translator } from "./copy.mjs";
import {
  h, Button, Badge, Icon, Input, Textarea, Select, InlineAlert, Dialog,
  Code, Facts, Field, EditDialog, ModalLayer, Empty, ReadState, TextOrJson, rowsOf, contains, useRead, useDebounced,
} from "./ui.mjs";
import { Overview, Work, Minutes, Knowledge, Activity, Recall, inScope, inKnowledgeScope, isLibraryUnavailable, pendingRows, usePendingItems } from "./views-memory.mjs";
import { Rules, Variables, Gates, Health, Projects } from "./views-system.mjs";
import { Models, Settings, Vocabulary } from "./views-config.mjs";

const routes = {
  overview: { view: Overview, icon: "home", read: "/api/status", allProjects: true },
  work: { view: Work, icon: "layers", read: "/api/work", group: "memory" },
  minutes: { view: Minutes, icon: "book-open", group: "memory" },
  knowledge: { view: Knowledge, icon: "database", group: "memory" },
  recall: { view: Recall, icon: "search", group: "memory", description: "recallPrompt" },
  rules: { view: Rules, icon: "shield-check", read: "/api/rules", group: "practices", description: "rulesNote", action: "add", actionLabel: "addRule", allProjects: true },
  variables: { view: Variables, icon: "layout-grid", read: "/api/variables", group: "practices", description: "variablesNote", action: "add", actionLabel: "addVariable" },
  models: { view: Models, icon: "package", group: "practices", description: "modelsNote" },
  gates: { view: Gates, icon: "check", read: "/api/gates", group: "practices", description: "gatesNote", action: "add", actionLabel: "addGate" },
  health: { view: Health, icon: "info", read: "/api/status", group: "system", description: "healthNote", allProjects: true },
  projects: { view: Projects, icon: "globe-2", read: "/api/libraries", group: "system", description: "projectsNote", allProjects: true },
  settings: { view: Settings, icon: "settings", group: "system", description: "settingsNote" },
  activity: { view: Activity, icon: "history", group: "system", description: "activityNote" },
  vocabulary: { view: Vocabulary, icon: "book-open", read: "/api/vocabulary", group: "system", utility: true },
};

const legacyRoutes = {
  "model-categories": "models",
  "model-tiers": "models",
  "engine-model-policy": "models",
  prose: "rules",
  "recall-preview": "recall",
};

export function readLocation(hash = location.hash) {
  try {
    const [path, query] = hash.replace(/^#\/?/u, "").split("?", 2);
    const [name, id] = path.split("/");
    const page = legacyRoutes[name] ?? name;
    return {
      page: Object.hasOwn(routes, page) ? page : "overview",
      recordId: id ? decodeURIComponent(id) : null,
      recordProjectId: id ? new URLSearchParams(query).get("project") : null,
    };
  } catch {
    return { page: "overview", recordId: null, recordProjectId: null };
  }
}

function routeHref(page, id, projectId) {
  if (!id) return "#/" + page;
  const query = projectId ? "?" + new URLSearchParams({ project: projectId }) : "";
  return "#/" + page + "/" + encodeURIComponent(id) + query;
}

export function notificationHref(item, records = []) {
  const record = item.kind === "workValidation" && item.id
    ? rowsOf(records).find((entry) => entry.id === item.id) : null;
  return routeHref(item.route, item.id, record?.projectId);
}

function preference(name, fallback) {
  try {
    const current = localStorage.getItem("atelier." + name);
    if (current !== null) return current;
    const legacy = name === "locale" || name === "theme" ? localStorage.getItem("tcrn.workflow.portal." + name) : null;
    return legacy ?? fallback;
  }
  catch { return fallback; }
}

function remember(name, value) {
  try { localStorage.setItem("atelier." + name, value); }
  catch { /* A blocked store leaves the choice available for this session. */ }
}

function useShellSearch(api, version, scope, t, scopeReady) {
  const [query, setQuery] = useState("");
  const settled = useDebounced(query.trim());
  const active = scopeReady && Boolean(settled);
  const work = useRead(api, active ? "/api/work" : null, version);
  const minutes = useRead(api, active ? queryPath("/api/minutes", { q: settled }) : null, version);
  const knowledge = useRead(api, active ? "/api/knowledge" : null, version);
  const labels = Object.keys(routes).filter((id) => !routes[id].utility);
  const build = (page, rows, title, match = true) => rows.flatMap((row) => {
    if (!row.id || !row[title] || (match && !contains([row[title], row.externalKey, row.id].join(" "), query))) return [];
    const project = scope ?? (page === "knowledge" && row.scope !== "project" ? null : row.projectId);
    return [{ id: row.id, title: row[title], meta: t(page), href: routeHref(page, row.id, project) }];
  }).slice(0, 5);
  const provider = (value) => {
    const pages = labels.filter((id) => contains(t(id) + " " + id, value))
      .map((id) => ({ id, title: t(id), href: routeHref(id) }));
    if (value.trim() !== query.trim() || settled !== query.trim()) return pages;
    return [...pages,
      ...build("work", rowsOf(work.data?.records).filter((item) => inScope(item, scope, work.data.workspaceId)), "title"),
      ...build("minutes", rowsOf(minutes.data?.records), "title", false),
      ...build("knowledge", rowsOf(knowledge.data?.records).filter((item) => inKnowledgeScope(item, scope)), "subject")];
  };
  return [provider, setQuery];
}

function ProjectSwitch({ ctx }) {
  const { t, library, catalog, busy, scopeLoading } = ctx;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const project = library?.configurationProjectId;
  const projects = rowsOf(catalog.data?.projects);
  const name = (project && (projects.find((row) => row.id === project)?.name ?? library.name)) || t("allProjects");
  const trigger = useRef(null);
  const focusAfterSelection = useRef(false);
  const disabled = !library || busy || catalog.loading || scopeLoading;
  useEffect(() => {
    if (open || disabled || !focusAfterSelection.current) return;
    focusAfterSelection.current = false;
    if (document.activeElement === document.body) trigger.current?.focus({ preventScroll: true });
  }, [open, disabled]);
  const changeOpen = (show) => {
    if (!show) setQuery("");
    setOpen(show);
  };
  const select = async (id) => {
    await ctx.selectProject(id);
    focusAfterSelection.current = true;
    changeOpen(false);
  };
  const options = [[null, t("allProjects"), null], ...projects.map((row) => [row.id, row.name, row])]
    .filter(([, label]) => contains(label, query));
  return h("div", { className: "atelier-scope-switch" },
    h("span", { className: "atelier-muted" }, t("project")),
    h(Button, {
      ref: trigger, size: "sm", variant: "quiet", onClick: () => changeOpen(!open), disabled, disabledReason: t("loading"),
      "aria-expanded": open, "aria-haspopup": "dialog", "aria-label": t("project") + " · " + name,
    }, h("span", { className: "atelier-scope-name" }, scopeLoading ? t("loading") : name),
    h(Icon, { name: "chevron-down", size: "sm" })),
    h(Popover, { open, title: t("project"), triggerRef: trigger, placement: "bottom-end", onOpenChange: changeOpen,
      className: "atelier-shell-popover atelier-project-popover" },
      h("div", { className: "atelier-popover-list" },
        h(SearchInput, { "aria-label": t("searchProjects"), placeholder: t("searchProjects"), fill: true, value: query,
          onChange: (event) => setQuery(event.currentTarget.value) }),
        options.length ? options.map(([id, label, row]) => {
          const hasRole = Boolean(id && row);
          const role = row?.role ?? row?.chain?.role ?? (id && id === library?.projectId ? library.chain?.role : null);
          return h(Button, { key: id ?? "all", variant: "quiet", className: "atelier-project-option", onClick: () => select(id),
            "aria-current": id === project ? "true" : undefined },
          h("span", null, label),
          hasRole && h("span", { className: "atelier-project-role" }, t(role === "project" ? "developmentProject" : role || "roleUndeclared")));
        }) : h(Empty, { t, note: null }),
        h(Button, { variant: "quiet", onClick: () => { changeOpen(false); ctx.open("projects"); } }, t("manageProjects")))));
}

const initialPins = ["overview", "work", "minutes", "knowledge", "practices", "system"];

function readPins() {
  try {
    const value = JSON.parse(preference("pins", "null"));
    if (Array.isArray(value) && value.every((item) => initialPins.includes(item) || Object.hasOwn(routes, item) && !routes[item].utility)) {
      return [...new Set(value)].slice(0, 6);
    }
  } catch { /* An invalid saved display preference falls back to the approved pins. */ }
  return initialPins;
}

function ShellControls({ ctx, locale, changeLocale, theme, changeTheme }) {
  const [localeOpen, setLocaleOpen] = useState(false);
  return h("div", { className: "atelier-shell-controls" },
    h(ProjectSwitch, { ctx }),
    h(ShellLocaleMenu, { locales: localeMenu, currentLocale: locale,
      open: localeOpen, onOpenChange: setLocaleOpen, onLocaleChange: changeLocale }),
    h(ShellThemeToggle, { currentTheme: theme, locale, onThemeChange: changeTheme, variant: "quiet", size: "sm" }));
}

const notificationLabels = { workValidation: "notificationReview", migratedGates: "notificationMigratedGate", chainIdentity: "role" };

function NotificationList({ ctx, visible, setVisible, anchor, count }) {
  const { api, version, t, pending, open, libraryUnavailable } = ctx;
  const readable = visible && !libraryUnavailable;
  const counts = pending.data?.counts;
  const needsWork = counts?.workValidation || (counts?.migratedGates && pending.data?.projectId);
  const work = useRead(api, readable && needsWork ? "/api/work" : null, version);
  const { items, loading } = usePendingItems(ctx, work, readable);
  const label = (item) => item.kind === "managedSections" ? "AGENTS.md" :
    notificationLabels[item.kind] ? t(notificationLabels[item.kind]) : item.label;
  return h(Popover, { title: t("pending") + (!libraryUnavailable && pending.data ? " · " + count : ""), open: visible, onOpenChange: setVisible,
    placement: "bottom-end", triggerRef: anchor,
    className: "atelier-shell-popover atelier-notification-popover" },
  libraryUnavailable ? h(Empty, { t, title: "unavailableData", note: "unavailablePendingNote" })
    : h(ReadState, { result: { ...pending, loading: pending.loading || loading }, t },
    items.length ? h("ul", { className: "atelier-notice-items" }, items.map((item) => {
      const tag = label(item);
      const meta = item.meta ?? t("metaCount", { count: item.count });
      const href = notificationHref(item, work.data?.records);
      return h("li", { key: item.key },
        h("a", { href, className: "atelier-notice-link", onClick: () => setVisible(false) },
          h(Badge, { tone: item.tone, className: "atelier-action-label tcrn-badge--wrap" }, tag),
          h("div", null, h("strong", null, item.title ?? t(item.route)),
            meta !== tag && h("div", { className: "atelier-muted" }, meta))));
    })) :
      h(Empty, { t, title: "noActions", note: null })),
  h("div", { className: "atelier-popover-list" },
    h(Button, { variant: "quiet", className: "atelier-notice-overview", "aria-label": t("handleInOverview"),
      onClick: () => { setVisible(false); open("overview"); } },
    h("span", { "aria-hidden": true, className: "atelier-muted" }, t("notificationReadOnly")), t("handleInOverview"))));
}

function AccountDetails({ ctx, visible, setVisible }) {
  const { api, version, t, open } = ctx;
  const status = useRead(api, visible ? "/api/status" : null, version, { accepts: "PORTAL_STATUS_DEGRADED" });
  const [panel, setPanel] = useState(null);
  useEffect(() => {
    setPanel(visible ? document.querySelector("[data-atelier-shell] [data-panel='account']") : null);
  }, [visible]);
  const navigate = (page, id) => { setVisible(false); open(page, id); };
  const deviceId = rowsOf(status.data?.checks).find((item) => item.check === "device-stream")?.detail?.deviceId;
  const device = rowsOf(status.data?.library?.streams).find((stream) => stream.deviceId === deviceId);
  return visible && panel ? createPortal(h("div", { className: "atelier-account-details" },
    h("p", { className: "atelier-muted" }, t("atelierActorNote")),
    h(Facts, { entries: [[t("devices"), device?.displayName ?? t("thisDevice")], [t("engine"), status.data?.engineVersion]] }),
    h("div", { className: "atelier-popover-list" },
      h(Button, { variant: "quiet", onClick: () => navigate("activity", "mine") }, t("myActivity")),
      h(Button, { variant: "quiet", onClick: () => navigate("vocabulary") }, t("vocabulary")))), panel) : null;
}

export function makeGroups(page, t) {
  const groupIcons = { start: "home", memory: "layers", practices: "shield-check", system: "settings" };
  return ["start", "memory", "practices", "system"].map((id) => ({
    id, label: t(id), iconName: groupIcons[id],
    items: Object.entries(routes).filter(([, route]) => !route.utility && (route.group ?? "start") === id)
      .map(([name, route]) => ({ id: name, label: t(name), href: routeHref(name), iconName: route.icon, selected: name === page })),
  }));
}

const svgAttributeNames = {
  className: "class", tabIndex: "tabindex", strokeWidth: "stroke-width", strokeLinecap: "stroke-linecap",
  strokeLinejoin: "stroke-linejoin", vectorEffect: "vector-effect", fillRule: "fill-rule", clipRule: "clip-rule",
};

function materializeSvg(element, document) {
  if (Array.isArray(element)) {
    const fragment = document.createDocumentFragment();
    for (const child of element) {
      const node = materializeSvg(child, document);
      if (node) fragment.append(node);
    }
    return fragment;
  }
  if (!element || typeof element !== "object" || typeof element.type !== "string") return null;
  const node = document.createElementNS("http://www.w3.org/2000/svg", element.type);
  for (const [key, value] of Object.entries(element.props)) {
    if (key === "children" || key === "key" || key === "ref" || value === undefined || value === null) continue;
    node.setAttribute(svgAttributeNames[key] ?? key, String(value));
  }
  const children = materializeSvg(element.props.children, document);
  if (children) node.append(children);
  return node;
}

export function decorateShellMenuLabels(root, signals = {}) {
  for (const labelNode of root.querySelectorAll(".tcrn-shell-menu__text")) {
    const link = labelNode.closest("a.tcrn-nav-item");
    if (!link) continue;
    const route = link.getAttribute("href")?.replace(/^#\//u, "");
    const iconName = Object.hasOwn(routes, route) ? routes[route].icon : null;
    if (iconName) {
      const hasIcon = [...link.children].some((child) => child.getAttribute("data-icon-name") === iconName);
      if (!hasIcon) link.prepend(materializeSvg(Icon({ name: iconName, className: "atelier-shell-nav-icon" }), root.ownerDocument));
      if (link.getAttribute("data-nav-item-has-icon") !== "true") link.setAttribute("data-nav-item-has-icon", "true");
    }
    const base = link.getAttribute("title")?.trim() || labelNode.querySelector(".atelier-shell-nav-name")?.textContent || labelNode.textContent.trim();
    const signal = signals[route];
    const signalText = typeof signal === "string" ? signal : signal
      ? [signal.label, signal.count].filter(Boolean).join(" · ") : "";
    const raw = [base, signalText].filter(Boolean).join(" · ");
    const previousName = labelNode.dataset.atelierNavName;
    const previousOriginal = labelNode.dataset.atelierNavOriginal;
    if (labelNode.dataset.atelierNavDecorated === "true" &&
      labelNode.querySelector(".atelier-shell-nav-name") && labelNode.dataset.atelierNavBase === base &&
      labelNode.dataset.atelierNavSignal === signalText) continue;
    if (!signalText) {
      if (!previousName) continue;
      delete labelNode.dataset.atelierNavName;
      delete labelNode.dataset.atelierNavOriginal;
      delete labelNode.dataset.atelierNavDecorated;
      delete labelNode.dataset.atelierNavBase;
      delete labelNode.dataset.atelierNavSignal;
      if (link.getAttribute("aria-label") === previousOriginal) link.removeAttribute("aria-label");
      labelNode.replaceChildren(root.ownerDocument.createTextNode(base));
      continue;
    }
    const name = base;
    let status = signalText;
    let count = null;
    if (link.getAttribute("href") === "#/overview") {
      const countSeparator = signalText.lastIndexOf(" · ");
      if (countSeparator > 0) {
        status = signalText.slice(0, countSeparator);
        count = signalText.slice(countSeparator + 3);
      }
    }
    labelNode.dataset.atelierNavName = name;
    labelNode.dataset.atelierNavOriginal = raw;
    labelNode.dataset.atelierNavDecorated = "true";
    labelNode.dataset.atelierNavBase = base;
    labelNode.dataset.atelierNavSignal = signalText;
    labelNode.replaceChildren();
    const nameNode = root.ownerDocument.createElement("span");
    nameNode.className = "atelier-shell-nav-name";
    nameNode.textContent = name;
    const statusNode = root.ownerDocument.createElement("span");
    statusNode.className = "atelier-shell-nav-status";
    statusNode.textContent = status;
    labelNode.append(nameNode, statusNode);
    if (count) {
      const countNode = root.ownerDocument.createElement("span");
      countNode.className = "atelier-shell-nav-count";
      countNode.textContent = count;
      labelNode.append(countNode);
    }
    link.setAttribute("aria-label", raw);
  }
}

function ActionResult({ receipt, t, show }) {
  if (!receipt) return null;
  const orderConflict = receipt.reasonCode === "RULE_ORDER_STALE";
  const conflict = receipt.reasonCode === "PORTAL_CONFIGURATION_TARGET_CHANGED" || receipt.reasonCode === "ATELIER_STALE_SELECTION";
  const mutation = receipt.result?.mutation ?? receipt.result?.result?.mutation;
  const committedWithoutExport = !receipt.ok && mutation?.reasonCode === "VARIABLE_WRITE_COMMITTED" && mutation?.persistence === "committed";
  const message = receipt.ok ? t("saved") : committedWithoutExport ? t("savedButNotExported") : orderConflict ? t("ruleOrderConflict") : conflict ? t("configScopeChanged")
    : receipt.reasonCode === "ATELIER_FORM_INVALID" ? t("invalidForm") : t("saveFailed");
  return h(InlineAlert, { tone: receipt.ok ? "positive" : committedWithoutExport ? "warning" : "danger",
    role: receipt.ok || committedWithoutExport ? "status" : "alert", className: "atelier-alert" },
    h(Icon, { name: receipt.ok ? "check" : "alert-triangle" }),
    h("div", null, h("strong", null, message),
      committedWithoutExport && h("p", null, t("savedButNotExportedDetail")),
      receipt.reasonCode === "ATELIER_RESPONSE_UNKNOWN" && h("p", null, t("retryUnknown")),
      !receipt.ok && typeof receipt.result?.remedy === "string" && h("p", null, receipt.result.remedy),
      !receipt.ok && h("div", null, h(Code, null, receipt.reasonCode))),
    conflict || orderConflict ? h(Button, { size: "sm", onClick: () => location.reload() }, t(orderConflict ? "reloadRules" : "retry")) :
      h(Button, { size: "sm", variant: "quiet", onClick: show }, t("receipt")));
}

function fieldControl(field) {
  const props = { name: field.name, defaultValue: field.value ?? "", required: field.required, readOnly: field.readOnly,
    "aria-label": field.label, "aria-describedby": field.hint ? "atelier-dialog-hint-" + field.name : undefined,
    placeholder: field.placeholder, maxLength: field.maxLength };
  if (field.type === "checkbox") return h(Checkbox, { name: field.name, label: field.label, required: field.required, defaultChecked: field.checked,
    "aria-describedby": props["aria-describedby"] });
  if (field.options) return h(Select, { ...props, options: field.options.map(([value, label]) => ({ value, label })) });
  if (field.type === "textarea") return h(Textarea, { ...props, rows: field.rows ?? 4 });
  return h(Input, { ...props, type: field.type ?? "text", min: field.min, step: field.step });
}

function DialogField({ field }) {
  const control = fieldControl(field);
  return h("div", { className: "atelier-field" },
    field.type === "checkbox" ? control : h(Field, { label: field.label }, control),
    field.hint && h("span", { className: "atelier-field-hint", id: "atelier-dialog-hint-" + field.name }, field.hint));
}

function App({ api }) {
  const [locationState, setLocation] = useState(readLocation);
  const { page, recordId, recordProjectId } = locationState;
  const spec = routes[page];
  const [locale, setLocale] = useState(() => supported(preference("locale", api.defaults?.locale))
    ?? navigator.languages.map(supported).find(Boolean) ?? "en");
  const [themePreference, setThemePreference] = useState(() => preference("theme", api.defaults?.theme ?? "system"));
  const [systemTheme, setSystemTheme] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const theme = themePreference === "dark" || themePreference === "light" ? themePreference : systemTheme;
  const [pins, setPins] = useState(readPins);
  const [selection, setSelection] = useState(api.selection);
  const scopePreferences = useRef(new Map());
  const [revision, setRevision] = useState(0);
  const [layout, setLayout] = useState("hierarchy");
  const [intent, setIntent] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const routeGeneration = useRef(0);
  const currentRoute = routeHref(page, recordId, recordProjectId);
  const visibleReceipt = receipt?.route === currentRoute ? receipt : null;
  const [busy, setBusy] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [focusMenus, setFocusMenus] = useState(false);
  const menuSignals = useRef({});
  useEffect(() => {
    const shell = document.querySelector("[data-atelier-shell]");
    if (!shell) return;
    decorateShellMenuLabels(shell, menuSignals.current);
    let frame = 0;
    const observer = new MutationObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        decorateShellMenuLabels(shell, menuSignals.current);
      });
    });
    observer.observe(shell, { childList: true, characterData: true, subtree: true,
      attributes: true, attributeFilter: ["data-nav-item-has-icon"] });
    return () => { observer.disconnect(); if (frame) cancelAnimationFrame(frame); };
  }, []);
  const [accountOpen, setAccountOpen] = useState(false);
  const inFlight = useRef(false);
  const bell = useRef(null);
  const receiptTrigger = useRef(null);
  const t = useMemo(() => translator(locale), [locale]);
  const version = selection.epoch + "/" + revision;
  const library = selection.library;
  const registry = useRead(api, "/api/libraries", version + "/" + (page === "projects"), { keepPrevious: true });
  const directory = registry.data;
  const registryStatus = directory?.catalogStatus ?? api.registryStatus;
  const confirmedSelection = registryStatus?.ok === true && directory && Object.hasOwn(directory, "selected");
  const currentRegistered = rowsOf(directory?.libraries).some((entry) => entry.projectPath === library?.projectPath && entry.libraryId === library?.libraryId);
  const otherTarget = confirmedSelection && (directory.selected?.projectPath !== library?.projectPath
    || directory.selected?.libraryId !== library?.libraryId
    || directory.selected?.configurationProjectId !== library?.configurationProjectId);
  const displaced = Boolean(otherTarget && currentRegistered && directory.selected);
  const catalog = useRead(api, library && !otherTarget ? "/api/settings" : null, version);
  const availableProjects = rowsOf(catalog.data?.projects);
  const selectedProject = library?.configurationProjectId ?? null;
  const scopeKey = library?.libraryId ? "scope." + library.libraryId : null;
  const savedScope = scopeKey ? scopePreferences.current.get(scopeKey) ?? preference("scope." + library.libraryId, null) : null;
  const knownProject = (id) => id === null || !catalog.data || availableProjects.some((project) => project.id === id);
  // A registration identifies the project's boards even after a library-wide read.
  // Only an explicit choice overrides the board default on subsequent navigation.
  const boardProject = spec.utility ? selectedProject : spec.allProjects ? null : library?.projectId ?? null;
  const defaultProject = knownProject(boardProject) ? boardProject : null;
  const explicitProject = savedScope === "" ? null : savedScope;
  const preferredProject = savedScope !== null && knownProject(explicitProject) ? explicitProject : defaultProject;
  const linkedProject = recordId && spec.group === "memory" ? recordProjectId : null;
  const unknownLink = linkedProject !== null && !knownProject(linkedProject);
  const routeScopeTarget = linkedProject ?? preferredProject;
  const routeScopePending = Boolean(library && (unknownLink || routeScopeTarget !== selectedProject));
  let scopeError = null;
  if (routeScopePending) {
    if (catalog.error) scopeError = catalog.error;
    else if (unknownLink) scopeError = { reasonCode: "PORTAL_PROJECT_SCOPE_UNKNOWN" };
    else if (visibleReceipt?.ok === false) scopeError = visibleReceipt;
  }
  const scopeLoading = routeScopePending && !scopeError;
  const blocked = !library || Boolean(otherTarget) || routeScopePending;
  const pending = useRead(api, blocked ? null : "/api/pending-actions", version);
  const viewRead = useRead(api, blocked || page === "projects" ? null : spec.read, version,
    { accepts: "PORTAL_STATUS_DEGRADED", keepPrevious: page === "health" || page === "overview" });
  const primary = page === "projects" ? registry : viewRead;
  const routeScopeRead = {
    loading: scopeLoading,
    error: scopeError,
    reload: () => {
      setReceipt(null);
      catalog.reload();
    },
  };
  const sharedStatus = useRead(api, blocked || page === "overview" || page === "health" ? null : "/api/status", version,
    { accepts: "PORTAL_STATUS_DEGRADED" });
  const statusData = page === "overview" || page === "health" ? primary.data : sharedStatus.data;
  const libraryUnavailable = isLibraryUnavailable(statusData);
  const [searchProvider, onQueryChange] = useShellSearch(api, version, selectedProject, t, !blocked);

  const rememberProject = (projectId) => {
    if (!scopeKey) return;
    const value = projectId ?? "";
    scopePreferences.current.set(scopeKey, value);
    remember("scope." + library.libraryId, value);
  };

  const clearReceipt = () => { setReceipt(null); setReceiptOpen(false); };
  const followDirectory = () => {
    if (!api.adoptDirectory(directory)) return;
    setDialog(null);
    clearReceipt();
    setSelection(api.selection);
  };
  useEffect(() => {
    if (busy || !otherTarget || displaced) return;
    followDirectory();
  }, [busy, otherTarget, displaced, directory]);
  const scopeChanged = [catalog.error, viewRead.error, sharedStatus.error].some((error) => error?.reasonCode === "PORTAL_CONFIGURATION_TARGET_CHANGED");
  useEffect(() => {
    // A competing directory read would invalidate the pending library confirmation.
    if (scopeChanged && !busy) registry.reload();
  }, [scopeChanged, busy]);
  const open = (target, id) => {
    if (page !== "overview" || target !== "work" || !id || selectedProject !== null) {
      location.hash = routeHref(target, id, routes[target]?.group === "memory" ? recordProjectId : null);
      return;
    }
    // An Overview review can belong to any project in the library.
    const generation = routeGeneration.current;
    return run(() => api.read(queryPath("/api/work/content", { id })), (result) => {
      if (routeGeneration.current !== generation) return;
      const record = result.record;
      if (record?.id !== id || typeof record.projectId !== "string" || !record.projectId) {
        throw new AtelierError("ATELIER_INVALID_RESPONSE", result);
      }
      location.hash = routeHref(target, id, record.projectId);
    }, false);
  };
  useEffect(() => {
    const listener = () => {
      routeGeneration.current += 1;
      setLocation(readLocation());
      setIntent(null);
      setDialog(null);
      setMenuOpen(false);
      setFocusMenus(false);
      setReceipt(null);
      setReceiptOpen(false);
      setBellOpen(false);
      setAccountOpen(false);
    };
    const keyboard = (event) => {
      if (event.key === "Tab" || event.key === "Enter" || event.key === " " || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k")) setFocusMenus(true);
    };
    const pointer = () => setFocusMenus(false);
    addEventListener("hashchange", listener);
    addEventListener("keydown", keyboard, true);
    addEventListener("pointerdown", pointer, true);
    return () => {
      removeEventListener("hashchange", listener);
      removeEventListener("keydown", keyboard, true);
      removeEventListener("pointerdown", pointer, true);
    };
  }, []);
  useEffect(() => {
    if (!scopeLoading || otherTarget || !catalog.data || inFlight.current || busy) return;
    const generation = routeGeneration.current;
    inFlight.current = true;
    setBusy(true);
    api.select("/api/configuration-scope", { projectId: routeScopeTarget }).then(() => {
      setSelection(api.selection);
    }).catch((error) => {
      if (routeGeneration.current === generation) setReceipt({ route: currentRoute, ok: false,
        reasonCode: error.reasonCode ?? "ATELIER_RESPONSE_UNKNOWN", result: error.result });
    }).finally(() => {
      inFlight.current = false;
      setBusy(false);
    });
  }, [scopeLoading, routeScopeTarget, catalog.data, currentRoute, busy, api, otherTarget]);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dataset.tcrnTheme = theme;
    document.title = t(page) + " · Einzbern Atelier";
  }, [locale, theme, page, t]);
  useEffect(() => {
    const system = matchMedia("(prefers-color-scheme: dark)");
    const listener = (event) => setSystemTheme(event.matches ? "dark" : "light");
    system.addEventListener("change", listener);
    return () => system.removeEventListener("change", listener);
  }, []);
  useEffect(() => {
    const main = document.getElementById("atelier-paper");
    if (main) main.scrollTop = 0;
  }, [page]);
  useEffect(() => { bell.current = document.querySelector(".tcrn-shell-bell"); }, []);

  async function run(operation, onSuccess, showReceipt, onError) {
    if (inFlight.current) return null;
    inFlight.current = true;
    setBusy(true);
    clearReceipt();
    const operationRoute = currentRoute;
    const generation = routeGeneration.current;
    try {
      const output = await operation();
      onSuccess(output);
      if (showReceipt && routeGeneration.current === generation) {
        setReceipt({ route: operationRoute, ok: true, reasonCode: output.reasonCode, result: output });
      }
      return output;
    } catch (error) {
      if (routeGeneration.current === generation) {
        setReceipt({ route: operationRoute, ok: false, reasonCode: error.reasonCode ?? "ATELIER_RESPONSE_UNKNOWN", result: error.result });
        onError?.(error);
      }
      return null;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  const save = async (path, data, method, onError) => {
    if (inFlight.current || !confirmSensitiveChange(window, locale, path, data, method, api.selection)) return null;
    return run(() => api.write(path, data, method), () => setRevision((value) => value + 1), true, onError);
  };
  const select = (path, data) => {
    const generation = routeGeneration.current;
    return run(() => api.select(path, data), () => {
      const next = api.selection;
      if (path === "/api/configuration-scope") rememberProject(next.library.configurationProjectId);
      setSelection(next);
      if (routeGeneration.current !== generation) return;
      setDialog(null);
      if (recordId) {
        open(page);
        setLocation(readLocation());
      }
    }, false);
  };
  const selectProject = (projectId) => {
    if (!routeScopePending && projectId === selectedProject) {
      rememberProject(projectId);
      return;
    }
    return select("/api/configuration-scope", { projectId });
  };

  const refresh = () => setRevision((value) => value + 1);
  const captureContext = () => ({
    routeGeneration: routeGeneration.current,
    route: currentRoute,
    hash: location.hash,
    epoch: api.selection.epoch,
    libraryId: api.selection.library?.libraryId ?? null,
    libraryPath: api.selection.library?.libraryPath ?? null,
    projectId: api.selection.library?.configurationProjectId ?? null,
  });
  const isCurrentContext = (target) => Boolean(target) && routeGeneration.current === target.routeGeneration
    && currentRoute === target.route && location.hash === target.hash
    && api.selection.epoch === target.epoch
    && (api.selection.library?.libraryId ?? null) === target.libraryId
    && (api.selection.library?.libraryPath ?? null) === target.libraryPath
    && (api.selection.library?.configurationProjectId ?? null) === target.projectId;
  const ctx = {
    api, version, t, locale, page, recordId, open, layout, intent, clearIntent: () => setIntent(null),
    library: selection.library, proseRoot: selection.proseRoot, catalog, pending, libraryUnavailable,
    busy, scopeLoading, save, confirmWrite: (path, data) => confirmSensitiveChange(window, locale, path, data, "POST", api.selection), select, selectProject, refresh, captureContext, isCurrentContext, ask: (specification, trigger = document.activeElement) => {
      clearReceipt();
      setDialog({ ...specification, triggerRef: { current: trigger } });
    }, readAt: primary.readAt,
  };
  let actions = null;
  if (page === "overview" || page === "health") actions = h(Button, {
    variant: "secondary", size: "sm", onClick: page === "health" ? primary.reload : refresh, loading: primary.loading,
  }, h(Icon, { name: "history", size: "sm" }), t(page === "overview" && libraryUnavailable ? "retry" : "refresh"));
  else if (page === "work") actions = h("div", { className: "atelier-actions" }, ["hierarchy", "list"].map((id) =>
    h(Button, { key: id, variant: layout === id ? "secondary" : "quiet", size: "sm", "aria-pressed": layout === id, onClick: () => setLayout(id) }, t(id))));
  else if (spec.action) actions = h(Button, { variant: "secondary", size: "sm",
    onClick: (event) => setIntent({ action: spec.action, trigger: event.currentTarget }), disabled: busy || primary.loading },
    h(Icon, { name: "plus", size: "sm" }), t(spec.actionLabel ?? spec.action));

  const selectedName = library?.configurationProjectId ? library.name : t("allProjects");
  const overviewMeta = libraryUnavailable ? [library?.name, t("unavailableLibraryStatus")] : [library?.name,
    catalog.data && rowsOf(catalog.data.projects).length + " " + t("project"),
    primary.data && rowsOf(primary.data.library?.streams).length + " " + t("devices")];
  const meta = page === "overview" ? overviewMeta.filter(Boolean).join(" · ")
    : page === "health" ? (primary.readAt && [t("ago"), new Intl.DateTimeFormat(locale, { timeStyle: "short" }).format(new Date(primary.readAt)),
      new Intl.NumberFormat(locale, { style: "unit", unit: "second", maximumFractionDigits: 1 }).format(primary.durationMs / 1000)].join(" · "))
      : selectedName;
  const submitDialog = async (form) => {
    try {
      if (await dialog.submit(form)) setDialog((current) => current === dialog ? null : current);
    } catch (error) {
      setReceipt({ route: currentRoute, ok: false, reasonCode: error.reasonCode ?? "ATELIER_FORM_INVALID", result: null });
    }
  };
  const closeDialog = () => {
    const restoreFocus = dialog?.restoreFocus;
    setDialog(null);
    if (typeof restoreFocus === "function") requestAnimationFrame(() => requestAnimationFrame(restoreFocus));
  };
  let modal = null;
  if (dialog && dialog.danger && !dialog.fields?.length && !dialog.beforeFields && !dialog.afterFields) {
    modal = h(ConfirmActionDialog, {
      title: dialog.title, message: h("div", { className: "atelier-confirm-message" }, dialog.message,
        visibleReceipt?.ok === false && h(InlineAlert, { tone: "danger" }, t("saveFailed"))),
      confirmLabel: dialog.confirm ?? t("remove"), cancelLabel: t("cancel"),
      triggerRef: dialog.triggerRef, open: true, disabled: busy, disabledReason: t("loading"), onCancel: () => { if (!busy) closeDialog(); },
      onConfirm: () => submitDialog(new FormData()),
    });
  } else if (dialog) {
    modal = h(EditDialog, { dialog, busy, t, onClose: closeDialog, onSubmit: submitDialog },
      visibleReceipt?.ok === false && h(InlineAlert, { tone: "danger", role: "alert" },
        visibleReceipt.reasonCode === "ATELIER_FORM_INVALID" ? t("invalidForm") : t("saveFailed"), " ", h(Code, null, visibleReceipt.reasonCode),
        typeof visibleReceipt.result?.remedy === "string" && h("p", null, visibleReceipt.result.remedy)),
      dialog.beforeFields,
      rowsOf(dialog.fields).map((field) => h(DialogField, { key: field.name, field })),
      dialog.afterFields);
  } else if (receiptOpen && visibleReceipt) {
    modal = h(Dialog, { open: true, title: t("receipt"), triggerRef: receiptTrigger, onOpenChange: setReceiptOpen },
      h(TextOrJson, { value: visibleReceipt.result }),
      h(Button, { size: "sm", variant: "secondary", onClick: () => setReceiptOpen(false) }, t("close")));
  }
  const counts = libraryUnavailable ? {} : pending.data?.counts ?? {};
  const notificationCount = pendingRows(counts, t).reduce((count, item) => count + item.count, 0);
  const proposalCount = (counts.ruleProposals ?? 0) + (counts.managedSections ?? 0);
  const gateCount = counts.migratedGates ?? 0;
  const healthIssues = rowsOf(statusData?.checks).filter((check) => check.ok === false).length;
  const signals = {
    overview: notificationCount ? {
      label: t("pendingSignal", { count: "" }).replace(/\s*·\s*$/u, ""), count: notificationCount,
    } : null,
    rules: proposalCount ? t("proposalSignal", { count: proposalCount }) : null,
    gates: gateCount ? t("gateSignal", { count: gateCount }) : null,
    health: statusData && !libraryUnavailable ? healthIssues ? t("healthIssueSignal", { count: healthIssues }) : t("normal") : null,
  };
  menuSignals.current = signals;
  const menuSignalKey = JSON.stringify(signals);
  useEffect(() => {
    const shell = document.querySelector("[data-atelier-shell]");
    if (shell) decorateShellMenuLabels(shell, menuSignals.current);
  }, [menuSignalKey]);
  const path = [{ id: "atelier", label: "Atelier", ...(page === "overview" ? {} : { href: routeHref("overview") }) },
    ...(spec.group ? [{ id: spec.group, label: t(spec.group) }] : []), { id: page, label: t(page) }];
  const changeLocale = (value) => { setLocale(value); remember("locale", value); };
  const changeTheme = (value) => { setThemePreference(value); remember("theme", value); };
  const changePinned = (id, pinned) => {
    const next = pinned ? [...pins.filter((item) => item !== id), id].slice(-6) : pins.filter((item) => item !== id);
    setPins(next);
    remember("pins", JSON.stringify(next));
  };
  return h(ProductShell, {
    "data-atelier-shell": "",
    "data-atelier-page": page,
    productName: "Einzbern", moduleName: "Atelier", brandProductId: "einzbern", landmarkLabel: "Atelier",
    currentRouteLabel: t(page), navGroups: makeGroups(page, t),
    pinnedIds: pins, onPinnedChange: changePinned,
    locales: localeMenu, currentLocale: locale,
    currentTheme: theme,
    contentId: "atelier-paper", pageHeader: { title: t(page), description: spec.description && t(spec.description), breadcrumbs: path, meta, actions },
    menuOpen, menuShortcut: !modal, onMenuOpenChange: (open, reason) => {
      setMenuOpen(open);
      setFocusMenus(open && reason === "shortcut");
    },
    focusNavigationOnOpen: focusMenus,
    searchProvider, onMenuQueryChange: onQueryChange, searchPlaceholder: t("searchAll"),
    headerActions: h(ShellControls, { ctx, locale, changeLocale, theme, changeTheme }),
    account: { name: api.actor ?? t("thisDevice"), initials: api.actor?.split(":").at(-1)?.slice(0, 1).toUpperCase() },
    accountMenuOpen: accountOpen, onAccountMenuOpenChange: setAccountOpen,
    notifications: { unread: notificationCount, onOpen: () => setBellOpen((value) => !value) },
  },
  h("div", { className: "atelier-page", "data-page": page },
    (registry.error || registryStatus?.ok === false) && h(InlineAlert, { tone: "warning", role: "status", className: "atelier-alert" },
      t("registryRefreshFailed"), h(Button, { size: "sm", onClick: registry.reload }, t("retry"))),
    displaced && h(InlineAlert, { tone: "warning", role: "status", className: "atelier-alert" },
      t("selectionChangedElsewhere", { previous: library.name ?? library.projectPath, next: directory.selected.name ?? directory.selected.projectPath }),
      h("div", { className: "atelier-actions" },
        h(Button, { size: "sm", disabled: busy, onClick: () => select("/api/library", { library: library.projectPath }) }, t("switchBack")),
        h(Button, { size: "sm", disabled: busy, onClick: followDirectory }, t("followCurrentSelection")))),
    !library && (directory?.libraries?.length
      ? h("div", { className: "atelier-actions" }, directory.libraries.map((entry) => h(Button, {
        key: entry.projectPath, size: "sm", disabled: busy,
        onClick: () => select("/api/library", { library: entry.projectPath }),
      }, entry.name ?? entry.projectPath)))
      : h(Empty, { t, title: "registryEmpty", note: null })),
    library && !otherTarget && (routeScopePending ? h(ReadState, { result: routeScopeRead, t })
      : h(ActionResult, { receipt: visibleReceipt, t, show: (event) => { receiptTrigger.current = event.currentTarget; setReceiptOpen(true); } })),
    !blocked && h(spec.view, { key: [page, library.libraryId, page === "settings" ? null : library.configurationProjectId].join("/"), ctx, primary })),
  h(NotificationList, { ctx, visible: bellOpen && !blocked, setVisible: setBellOpen, anchor: bell, count: notificationCount }),
  h(AccountDetails, { ctx, visible: accountOpen && !blocked, setVisible: setAccountOpen }),
  modal && !blocked && h(ModalLayer, { triggerRef: dialog?.triggerRef ?? receiptTrigger }, modal));
}

// Confirm before scheduling any write or changing pending UI state. Do not echo secret values.
export function confirmSensitiveChange(browser, locale, path, data, method = "POST", selection = {}) {
  const route = path.split("?")[0];
  const sensitive = new Set(["/api/machine-settings", "/api/model-policy", "/api/managed-output",
    "/api/agents-md", "/api/chain-identity", "/api/migrated-gates/release", "/api/libraries/register",
    "/api/work/lease-release", "/api/gates"]);
  const rule = route.startsWith("/api/rules/") || route.startsWith("/api/proposals/");
  const settings = route === "/api/settings" && data?.key?.startsWith("agents.");
  if (method !== "DELETE" && !sensitive.has(route) && !rule && !settings) return true;
  const label = {
    "zh-CN": "\u786e\u8ba4\u6267\u884c\u4ee5\u4e0b\u66f4\u6539\uff1f",
    en: "Apply this change?", fr: "Appliquer cette modification ?",
    ja: "\u3053\u306e\u5909\u66f4\u3092\u9069\u7528\u3057\u307e\u3059\u304b\uff1f",
    ko: "\uc774 \ubcc0\uacbd \uc0ac\ud56d\uc744 \uc801\uc6a9\ud560\uae4c\uc694?",
  };
  const target = data?.projectPath ?? data?.expectedPath ?? selection.library?.projectPath;
  return browser.confirm([label[locale] ?? label.en, method + " " + route, rule ? data?.action : null, data?.key ?? data?.name, target].filter(Boolean).join("\n"));
}

// Keep the launcher key out of HTTP URLs. Reloads use the existing tab session.
export async function authorizeTab(browser) {
  const match = /^#launch=([a-f0-9]{64})(#.*)?$/u.exec(browser.location.hash);
  const storageKey = "atelier.session";
  if (match) browser.history.replaceState(null, "", browser.location.pathname + (match[2] ?? ""));
  const token = match ? null : browser.sessionStorage.getItem(storageKey);
  if (!match && !token) return null;
  const headers = match ? { "x-portal-launch": match[1] } : { "x-portal-token": token };
  const response = await browser.fetch("/", {
    headers: { ...headers, accept: "application/json" }, redirect: "error", cache: "no-store",
  });
  if (!response.ok) return null;
  const boot = await response.json();
  if (!boot.token) return null;
  browser.sessionStorage.setItem(storageKey, boot.token);
  return boot;
}

if (typeof document !== "undefined") {
  const container = document.getElementById("atelier");
  const boot = await authorizeTab(window).catch(() => null);
  if (boot) createRoot(container).render(h(App, { api: openAtelier(boot) }));
  else container.textContent = "Open the private link printed when you started Atelier. Restart Atelier for a fresh link.";
}
