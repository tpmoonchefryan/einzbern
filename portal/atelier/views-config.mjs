// SPDX-License-Identifier: Apache-2.0
import { ButtonGroup, ClipboardCopyButton, LinkButton, Popover, Switch, useRef, useState } from "./ds/react.mjs";
import { queryPath } from "./api.mjs";
import { publishedIndex } from "./authority-reader.mjs";
import { languages, messages } from "./copy.mjs";
import {
  h, Button, Input, Textarea, InlineAlert, IconButton, Code, Dot, Facts, Tabs,
  ReadState, Section, Split, Detail, Grid, RowTitle, Empty, Options,
  rowsOf, dash, displayDate, useRead,
} from "./ui.mjs";

const HOST_NAMES = new Map([
  ["claude-code", "Claude Code"], ["codex", "Codex"], ["kiro", "Kiro"],
  ["antigravity", "Antigravity"], ["devin", "Devin"], ["opencode", "OpenCode"], ["dsh", "DeepSeek Harness"],
]);
const LEGACY_MODEL_POLICY_HOSTS = Object.freeze([...HOST_NAMES.keys()]);
const MODEL_POLICY_HOST_ID = /^[a-z][a-z0-9._-]*$/u;
const hostLabel = (host) => HOST_NAMES.get(host) ?? humanizeVocabularyValue(host);

// App navigation unmounts configuration views. Keep edits in the current
// Atelier client, keyed by the device or library that can save them.
const configurationValues = new WeakMap();

function useConfigurationValue(api, ...target) {
  const [, rerender] = useState(0);
  const key = JSON.stringify(target);
  const setValue = (value) => {
    let values = configurationValues.get(api);
    if (value === null) {
      values?.delete(key);
    } else {
      if (!values) {
        values = new Map();
        configurationValues.set(api, values);
      }
      values.set(key, value);
    }
    rerender((revision) => revision + 1);
  };
  return [configurationValues.get(api)?.get(key) ?? null, setValue];
}

function settingTarget(library, setting, device) {
  if (device) return ["device-setting", setting?.key];
  return ["setting", library?.libraryId, library?.libraryPath,
    setting?.layer === "project" ? library?.configurationProjectId : null, setting?.key];
}

const SETTING_PLACEHOLDERS = {
  "design.authority": "designAuthorityPlaceholder",
  "design.repository": "designRepositoryPlaceholder",
  "design.pullRequestTarget": "pullRequestTargetPlaceholder",
  "design.productionDocs": "productionDocsPlaceholder",
  "design.buildService": "buildServicePlaceholder",
  "design.buildProject": "buildProjectPlaceholder",
  "knowledge.articlesPath": "knowledgeArticlesPathPlaceholder",
  "crest.userPath": "userKnowledgePathPlaceholder",
  "retrieval.tau": "recallThresholdPlaceholder",
  "injection.perPromptBytes": "recallPromptBudgetPlaceholder",
  "retrieval.scopeExcerptBytes": "recallExcerptBudgetPlaceholder",
  "workspace.generatedArtifactsPath": "artifactsPathPlaceholder",
  "storage.segmentBytes": "segmentBytesPlaceholder",
  "storage.snapshotEveryEvents": "snapshotIntervalPlaceholder",
  "portal.defaultPartition": "defaultLibraryPlaceholder",
  "portal.port": "portalPortPlaceholder",
};

function settingPlaceholder(setting, t) {
  if (setting.key === "retrieval.promptLanguages") {
    return t("inherited") + " · " + t("setting.artifact.language");
  }
  const key = SETTING_PLACEHOLDERS[setting.key];
  return t(key ?? "unset");
}

function labelFor(key, t) {
  if (key === "design.authority") return t("designAuthority");
  const id = "setting." + key.replace(/^models\.quota\./u, "quota.").replace(/^models\.maxConcurrentSubagents$/u, "execution.maxConcurrentSubagents");
  if (Object.hasOwn(messages, id)) return t(id);
  const label = key.split(".").at(-1).replace(/([a-z0-9])([A-Z])/gu, "$1 $2");
  return label[0]?.toUpperCase() + label.slice(1);
}

function modelCategoryLabel(id, categories, t) {
  const normalizedId = typeof id === "string" ? id : "";
  const configured = categories.find((entry) => entry.id === normalizedId)?.name;
  const name = typeof configured === "string" && configured.trim() ? configured.trim() : normalizedId;
  if (name.toLocaleLowerCase() !== normalizedId.toLocaleLowerCase()) return name;
  const messageKey = "modelCategory." + normalizedId.toLocaleLowerCase();
  return Object.hasOwn(messages, messageKey) ? t(messageKey) : humanizeVocabularyValue(name);
}

function sealFor(setting, t, device) {
  const clauses = device ? [t("localOnly")] : [setting.layer === "project" ? t("projectSetting") : t("library"), t("librarySetting")];
  if (setting.source?.inherited === true || setting.source?.kind === "default") {
    clauses.unshift([t("inherited"), setting.source?.projectName].filter(Boolean).join(" "));
  }
  return clauses.join(" · ");
}

export function settingValue(setting) {
  if (setting.deviceStatus === "unconfigured") return "";
  const value = setting.deviceValue ?? setting.currentValue ?? setting.defaultValue ?? "";
  if (setting.key === "work.contentPolicy" && typeof value === "string" && value.trim()) {
    try { return JSON.stringify(JSON.parse(value), null, 2); } catch { return value; }
  }
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

function effectiveSettingValue(setting) {
  return setting.deviceStatus === "unconfigured"
    ? String(setting.defaultValue ?? setting.currentValue ?? "")
    : settingValue(setting);
}

function settingInput(setting, value, label, setValue, placeholder, t, busy) {
  if (setting.type === "boolean" || setting.controlType === "boolean") return h(Switch, {
    "aria-label": label, checked: value === "true", disabled: busy,
    onChange: (event) => setValue(String(event.currentTarget.checked)),
  });
  const options = rowsOf(setting.allowedValues).map((item) => typeof item === "string" ? item : item.value).filter(Boolean);
  if (setting.key === "portal.defaultTheme") {
    const themeOptions = options.length ? options : ["light", "dark", "system"];
    const themeLabels = { light: "themeLight", dark: "themeDark", system: "system" };
    return h(ButtonGroup, { ariaLabel: label, className: "atelier-theme-options" }, themeOptions.map((option) => h(Button, {
      key: option, type: "button", "aria-pressed": value === option, disabled: busy,
      className: value === option ? "is-selected" : undefined, onClick: () => setValue(option),
    }, themeLabels[option] ? t(themeLabels[option]) : option)));
  }
  if (options.length) {
    const language = setting.key === "artifact.language" || setting.key === "portal.defaultLocale";
    const choices = options.map((item) => [item, language ? languages.find(({ id }) => id === item)?.label ?? item : item]);
    if (value === "") choices.unshift(["", placeholder]);
    return h(Options, { label, value, onChange: setValue, choices, disabled: busy });
  }
  if (setting.key === "work.contentPolicy") return h(Textarea, {
    "aria-label": label, className: "atelier-json-editor", value, placeholder: placeholder ?? t("unset"), rows: 7, disabled: busy,
    onChange: (event) => setValue(event.currentTarget.value),
  });
  return h(Input, {
    "aria-label": label, value, placeholder, type: setting.type === "url" ? "url" : "text", disabled: busy,
    onChange: (event) => setValue(event.currentTarget.value),
  });
}

function RecallWeights({ data, t }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const labels = { title: "recallTitle", tags: "recallTags", body: "recallBody", expansions: "recallExpansions" };
  return h("span", null,
    h(IconButton, { ref: trigger, iconName: "info", ariaLabel: t("threshold"), variant: "quiet", size: "sm",
      "aria-haspopup": "dialog", "aria-expanded": open, onClick: () => setOpen(!open) }),
    h(Popover, { open, onOpenChange: setOpen, triggerRef: trigger, title: t("recallScoring"), className: "atelier-recall-weights" },
      h("div", { className: "atelier-recall-weight-content" },
        h("table", { className: "atelier-recall-weight-table" },
          h("thead", null, h("tr", null,
            h("th", { scope: "col" }, t("recallField")), h("th", { scope: "col" }, t("recallWeight")),
            h("th", { scope: "col" }, t("work")), h("th", { scope: "col" }, t("minutes")),
            h("th", { scope: "col" }, t("recallKnowledgeCard")))),
          h("tbody", null, [
            ["title", "recallWorkTitle", "recallMinutesTitle", "recallKnowledgeTitle"],
            ["expansions", "recallWorkExpansions", "recallMinutesExpansions", "recallKnowledgeExpansions"],
            ["tags", "recallWorkTags", "recallMinutesTags", "recallKnowledgeTags"],
            ["body", "recallWorkBody", "recallMinutesBody", "recallKnowledgeBody"],
          ].map(([key, workKey, minutesKey, knowledgeKey]) => h("tr", { key },
            h("th", { scope: "row" }, t(labels[key])), h("td", null, dash(data?.[key])),
            h("td", null, t(workKey)), h("td", null, t(minutesKey)), h("td", null, t(knowledgeKey)))))),
        h("div", { className: "atelier-recall-weight-notes" },
          h("p", null, t("recallRareWords")), h("p", null, t("recallDirectIds")),
          h("p", null, t("recallThresholdDirection"), " ", t("recallTokenization"))),
        h(LinkButton, { size: "sm", variant: "quiet", href: "#/recall" }, t("recallPreviewCta")))));
}

function SettingRow({ ctx, setting, device, details, suggestion, showKey }) {
  const { t, busy, save, locale } = ctx;
  const [draft, setDraft] = useConfigurationValue(ctx.api, ...settingTarget(ctx.library, setting, device));
  const [invalidJson, setInvalidJson] = useState(false);
  const [retryReady, setRetryReady] = useState(false);
  const value = draft ?? suggestion?.docsUrl ?? effectiveSettingValue(setting);
  const unconfigured = setting.deviceStatus === "unconfigured";
  const label = labelFor(setting.key, t);
  const target = device ? "/api/machine-settings" : "/api/settings";
  const libraryRestricted = !device && setting.layer === "project" && ctx.library?.configurationProjectId == null;
  const actionDisabled = busy || libraryRestricted;
  const commit = async (event) => {
    event.preventDefault();
    if (actionDisabled || (draft === null && !suggestion)) return;
    let submittedValue = value;
    if (setting.key === "work.contentPolicy") {
      try { submittedValue = JSON.stringify(JSON.parse(value)); }
      catch { setInvalidJson(true); return; }
    }
    const result = await save(target, { key: setting.key, value: submittedValue }, undefined,
      (error) => setRetryReady(error.reasonCode === "WORKSPACE_LOCKED"));
    if (result) {
      setDraft(null);
      setInvalidJson(false);
      setRetryReady(false);
      suggestion?.settle();
    }
  };
  const reset = async () => {
    const result = await save(target, { key: setting.key, reset: true }, "POST");
    if (result) setDraft(null);
  };
  const note = details?.description?.[locale === "zh-CN" ? "zh" : "en"];
  const thresholdHelp = setting.key === "retrieval.tau" ? h(RecallWeights, { data: ctx.catalog.data?.recallScoring, t }) : null;
  const canReset = device
    ? !unconfigured && (setting.deviceValue ?? setting.currentValue) != null
    : setting.declaredValue != null;
  const changeDraft = (next) => { setDraft(next); setInvalidJson(false); setRetryReady(false); };
  return h("div", { className: "atelier-setting-row", "data-setting": setting.key },
    h("div", null, h("div", { className: "atelier-setting-name" }, h("strong", null, label),
      showKey && h(Code, null, setting.key), thresholdHelp),
      typeof note === "string" && h("p", { className: "atelier-muted" }, note)),
    h("form", { className: "atelier-setting-control", onSubmit: commit },
      h("div", { className: "atelier-setting-value" }, settingInput(setting, value, label, changeDraft, settingPlaceholder(setting, t), t, busy)),
      (draft !== null || suggestion || canReset) && h("div", { className: "atelier-setting-actions" },
        (draft !== null || suggestion) && h(Button, {
          type: "submit", size: "sm", variant: "secondary", disabled: actionDisabled,
          disabledReason: libraryRestricted ? t("projectSetting") : t("loading"),
        }, retryReady ? t("saveRetry") : t(suggestion ? "saveAuthorityBinding" : "save")),
        draft !== null ? h(Button, { type: "button", variant: "quiet", size: "sm", disabled: busy, onClick: () => changeDraft(null) }, t("undo"))
          : !suggestion && canReset && h(Button, { type: "button", variant: "quiet", size: "sm", onClick: reset,
            disabled: actionDisabled, disabledReason: libraryRestricted ? t("projectSetting") : t("loading") }, t("reset"))),
      invalidJson && h(InlineAlert, { tone: "danger", role: "alert", className: "atelier-alert" }, t("invalidJson")),
      retryReady && h(InlineAlert, { tone: "warning", role: "status", className: "atelier-alert" },
        h("span", null, t("saveRetryNote"), " ", t("value"), ": ", h(Code, null, value)), h(Code, null, "WORKSPACE_LOCKED"))),
    h("span", { className: "atelier-scope-seal", "data-device": device, "data-device-path-status": setting.deviceStatus },
      unconfigured ? t("unset") + " · " + sealFor(setting, t, device) : sealFor(setting, t, device)));
}

const DEDICATED_SETTINGS = new Set(["agents.projectRoot", "agents.navigation", "agents.generation", "agents.sharedNavigation"]);
const RECALL_SETTING_ORDER = ["retrieval.promptLanguages", "retrieval.tau", "injection.perPromptBytes", "retrieval.scopeExcerptBytes"];

function settingsIn(group, catalog, machine) {
  const order = (setting) => {
    if (setting.key === "artifact.language") return 0;
    if (group === "retrieval") {
      const position = RECALL_SETTING_ORDER.indexOf(setting.key);
      return position === -1 ? RECALL_SETTING_ORDER.length : position;
    }
    return setting.order ?? Number.MAX_SAFE_INTEGER;
  };
  return [catalog, machine].flatMap((result, index) => rowsOf(result?.settings)
    .filter((setting) => (setting.key === "artifact.language" ? "general" : setting.group) === group
      && setting.shape !== "collection" && !DEDICATED_SETTINGS.has(setting.key))
    .sort((left, right) => order(left) - order(right))
    .map((setting) => ({ setting, device: index === 1 })));
}

function SettingList({ ctx, entries, suggestion }) {
  const definitions = new Map(rowsOf(ctx.catalog.data?.configurationContract?.settings).map((setting) => [setting.key, setting]));
  if (!entries.length) return h(Empty, { t: ctx.t });
  return entries.map(({ setting, device }) => h(SettingRow, {
    key: JSON.stringify(settingTarget(ctx.library, setting, device)), ctx, setting, device, details: definitions.get(setting.key),
    showKey: ctx.page === "settings",
    suggestion: setting.key === "design.productionDocs" ? suggestion : undefined,
  }));
}

function ModelCategories({ ctx, result }) {
  const { t, busy, library } = ctx;
  const [draft, setDraft] = useConfigurationValue(ctx.api, "model-categories", library?.libraryId, library?.libraryPath);

  return h(ReadState, { result, t }, (data) => {
    const categories = draft?.categories ?? rowsOf(data.selectedPolicy?.categories ?? data.onboarding?.categories);
    const draftRevision = draft?.revision;
    const stale = draft !== null && draftRevision !== data.storeRevision;
    const updateCategories = (next) => {
      setDraft({ categories: next, revision: draft === null ? data.storeRevision : draftRevision });
    };
    const edit = (entry) => ctx.ask({
      title: t(entry ? "edit" : "addCategoryToDraft") + " · " + t("category"),
      message: t("modelCategoryDraftNote"),
      confirm: t(entry ? "save" : "addCategoryToDraft"),
      fields: [
        { name: "id", label: "ID", required: true, value: entry?.id, readOnly: !!entry },
        { name: "name", label: t("name"), required: true, value: entry?.name },
        { name: "order", label: t("order"), type: "number", required: true, value: entry?.order, min: 1 },
        { name: "description", label: t("description"), type: "textarea", value: entry?.description },
      ],
      submit: (form) => {
        const next = {
          id: form.get("id").trim(),
          name: form.get("name").trim(),
          order: Number(form.get("order")),
          description: form.get("description").trim(),
        };
        updateCategories(entry
          ? categories.map((category) => category.id === entry.id ? next : category)
          : [...categories, next]);
        return true;
      },
    });
    const save = () => ctx.ask({
      title: t("save") + " · " + t("models"),
      fields: [{ name: "decidedIn", label: t("authorization"), required: true }],
      submit: async (form) => {
        const policy = policyDraft(data);
        const saved = await ctx.save("/api/model-policy", {
          host: "codex",
          policy: { ...policy, categories },
          expectedStoreRevision: draftRevision,
          decidedIn: form.get("decidedIn").trim(),
          libraryId: library?.libraryId,
          libraryPath: library?.libraryPath,
        });
        if (saved) setDraft(null);
        return saved;
      },
    });
    return h(Section, {
      title: t("category"), className: "atelier-model-categories",
      aside: h("div", { className: "atelier-actions" },
        h(Button, { size: "sm", variant: "quiet", disabled: draft === null || busy, onClick: () => setDraft(null) }, t("undo")),
        h(Button, { size: "sm", variant: "primary", disabled: draft === null || busy || stale,
          disabledReason: stale ? t("staleRevision") : busy ? t("loading") : t("noChanges"), onClick: save }, t("save")),
        h(Button, { size: "sm", variant: "secondary", disabled: busy, onClick: () => edit(null) }, t("addCategoryToDraft"))),
    },
    stale && h(InlineAlert, { tone: "warning", role: "alert" }, t("staleRevision")),
    h(Grid, { t, label: t("category"), columns: [
      ["order", "order", "5rem"], ["name", "category", "12rem"],
      ["description", "description", "minmax(12rem, 1fr)"], ["edit", "", "5rem"],
    ], rows: categories.map((entry) => ({
      id: entry.id, order: entry.order, name: modelCategoryLabel(entry.id, categories, t), description: dash(entry.description),
      edit: h(Button, { size: "sm", variant: "quiet", onClick: () => edit(entry) }, t("edit")),
    })) }));
  });
}

function ModelGeneral({ ctx, machine, shared }) {
  const entries = settingsIn("models", null, machine.data);
  const memory = entries.filter(({ setting }) => setting.key === "execution.memoryPolicy");
  const concurrency = entries.filter(({ setting }) => [
    "execution.maxConcurrentSubagents", "execution.maxConcurrentAgents", "models.maxConcurrentSubagents", "execution.maxConcurrentHeavyRuns",
  ].includes(setting.key));
  const quotas = entries.filter(({ setting }) => setting.key.startsWith("models.quota."));

  return h("div", { className: "atelier-config-layout" },
    h("div", { className: "atelier-config-main" },
      h(ModelCategories, { ctx, result: shared }),
      h(Section, { title: ctx.t("memory"), className: "atelier-model-memory" },
        h(ReadState, { result: machine, t: ctx.t }, h(SettingList, { ctx, entries: memory })))),
    h("aside", { className: "atelier-config-rail" },
      h(Section, { title: ctx.t("general"), className: "atelier-model-concurrency" },
        h(ReadState, { result: ctx.catalog, t: ctx.t }, h(ReadState, { result: machine, t: ctx.t },
          h(SettingList, { ctx, entries: concurrency })))),
      h(Section, { title: ctx.t("threshold"), className: "atelier-model-quotas" },
        h(ReadState, { result: machine, t: ctx.t }, h(SettingList, { ctx, entries: quotas })))));
}

function HostOverrideRow({ ctx, setting, value, onChange, nullable = false }) {
  const { t } = ctx;
  const label = labelFor(setting.key, t);
  const inherited = t("general") + ": " + dash(effectiveSettingValue(setting));
  return h("div", { className: "atelier-setting-row atelier-host-override", "data-setting": setting.key },
    h("div", null,
      h("div", { className: "atelier-setting-name" }, h("strong", null, label)),
      h("span", { className: "atelier-host-setting-source" }, value === null && nullable ? t("unset")
        : value === undefined || value === null ? t("inherited") + " · " + inherited : inherited)),
    h("div", { className: "atelier-setting-control" },
      h("div", { className: "atelier-setting-value" }, h(Input, {
        "aria-label": label, type: "number", min: setting.min, max: setting.max,
        value: value === null || value === undefined ? "" : String(value),
        placeholder: value === null && nullable ? t("unset") : inherited,
        onChange: (event) => onChange(event.currentTarget.value === "" ? undefined : Number(event.currentTarget.value)),
      })),
      nullable && h(Button, { size: "sm", variant: "quiet", onClick: () => onChange(null) }, t("unset"))));
}

function HostOverrides({ ctx, policy, machine, onChange }) {
  const settings = new Map(rowsOf(machine.data?.settings).map((setting) => [setting.key, setting]));
  const concurrency = settings.get("models.maxConcurrentSubagents");
  const quotaFields = [
    "fiveHourParallelOffPercent", "fiveHourWaitPercent", "weeklyParallelOffPercent", "weeklyWaitPercent",
  ];
  const quota = policy.quota ?? {};
  return h(Section, { title: ctx.t("general"), className: "atelier-host-overrides" },
    concurrency && h(HostOverrideRow, { ctx, setting: concurrency, value: policy.maxConcurrentSubagents,
      onChange: (value) => onChange({ ...policy, maxConcurrentSubagents: value ?? null }) }),
    h(Section, { title: ctx.t("threshold"), className: "atelier-host-quotas" },
      quotaFields.map((field) => {
        const key = "models.quota." + field;
        const setting = settings.get(key);
        if (!setting) return null;
        return h(HostOverrideRow, { key, ctx, setting, value: quota[field], nullable: field === "weeklyWaitPercent",
          onChange: (value) => {
            const nextQuota = { ...quota };
            if (value === undefined) delete nextQuota[field];
            else nextQuota[field] = value;
            onChange({ ...policy, quota: nextQuota });
          } });
      })));
}

function storybookIndexUrl(value) {
  const url = new URL(value.trim());
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) {
    throw new Error("DESIGN_AUTHORITY_URL_INVALID");
  }
  const path = url.pathname.replace(/\/+$/u, "");
  url.pathname = path.endsWith("/index.json") ? path
    : path.endsWith("/storybook") ? path + "/index.json" : path + "/storybook/index.json";
  return url;
}

function AuthoritySettings({ ctx, entries }) {
  const { t, busy, locale } = ctx;
  const setting = entries.find(({ setting }) => setting.key === "design.authority")?.setting;
  const [draft, setDraft] = useConfigurationValue(ctx.api, ...settingTarget(ctx.library, setting, false));
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);
  const [retryReady, setRetryReady] = useState(false);
  if (!setting) return null;
  const current = setting.currentValue ?? setting.defaultValue ?? "";
  const value = draft ?? current;
  const restricted = setting.layer === "project" && ctx.library?.configurationProjectId == null;
  const check = async (event) => {
    event.preventDefault();
    if (!value || checking || busy || restricted) return;
    setChecking(true);
    setResult(null);
    try { setResult(await publishedIndex(storybookIndexUrl(value), (path) => ctx.api.read(path))); }
    catch { setResult({ error: true }); }
    finally { setChecking(false); }
  };
  const saveAddress = async () => {
    const saved = await ctx.save("/api/settings", { key: setting.key, value: value.trim() }, undefined,
      (error) => setRetryReady(error.reasonCode === "WORKSPACE_LOCKED"));
    if (saved) { setDraft(null); setRetryReady(false); }
  };
  const binding = entries.filter(({ setting }) => setting.key !== "design.authority");
  return h("div", null,
    h("div", { className: "atelier-setting-row", "data-setting": setting.key },
      h("div", null, h("div", { className: "atelier-setting-name" }, h("strong", null, t("designAuthority")), h(Code, null, setting.key)),
        h("p", { className: "atelier-muted" }, t("authorityCheckNote"))),
      h("form", { className: "atelier-setting-control", onSubmit: check },
        h("div", { className: "atelier-setting-value" }, h(Input, { type: "url", "aria-label": t("designAuthority"), value, placeholder: settingPlaceholder(setting, t), disabled: busy || checking,
          onChange: (event) => { setDraft(event.currentTarget.value); setResult(null); setRetryReady(false); } })),
        h("div", { className: "atelier-setting-actions" },
        h(Button, { type: "submit", size: "sm", variant: "secondary", loading: checking,
          disabled: !value || busy || restricted, disabledReason: restricted ? t("projectSetting") : busy ? t("loading") : t("authorityCheckNote") }, t("retrieve")),
        draft !== null && h(Button, { type: "button", size: "sm", variant: "quiet", onClick: saveAddress, disabled: busy || checking || restricted,
          disabledReason: restricted ? t("projectSetting") : t("loading") }, retryReady ? t("saveRetry") : t("saveAuthorityAddress")),
        draft !== null && h(Button, { type: "button", size: "sm", variant: "quiet", disabled: busy || checking,
          onClick: () => { setDraft(null); setResult(null); setRetryReady(false); } }, t("undo"))),
        retryReady && h(InlineAlert, { tone: "warning", role: "status", className: "atelier-alert atelier-authority-retry" },
          h("span", null, t("saveRetryNote"), " ", t("value"), ": ", h(Code, null, value)), h(Code, null, "WORKSPACE_LOCKED"))),
      h("span", { className: "atelier-scope-seal" }, sealFor(setting, t, false))),
    result && h(InlineAlert, { tone: result.error ? "warning" : "positive", role: result.error ? "alert" : "status", className: "atelier-alert atelier-authority-result" },
      h("div", null, h("strong", null, t(result.error ? "readAuthorityFailed" : "authorityFound")),
        !result.error && h("p", null, t("authorityEntryCount", { count: result.entryCount, version: result.indexVersion }), " · ",
          t(Array.isArray(result.components) && result.components.length ? "authorityComponentListPresent" : "authorityComponentList"))),
      h("div", { className: "atelier-actions" },
        h(ClipboardCopyButton, { text: t("authorityHandoff", { url: value }), ariaLabel: t("copyAuthorityHandoff"), idleLabel: t("copyAuthorityHandoff"), locale, size: "sm", variant: "quiet" }),
        h(Button, { size: "sm", variant: "quiet", onClick: () => setResult(null) }, t("cancel")))),
    (current || result) && binding.length > 0 && h(Section, { title: t("authorityBinding") },
      h(SettingList, { ctx, entries: binding, suggestion: result?.docsUrl ? { docsUrl: result.docsUrl, settle: () => setResult(null) } : null })));
}

function BackupInventory({ result, t, locale }) {
  return h(Section, { title: t("backups") }, h(ReadState, { result, t }, (data) => {
    if (data.scanStatus === "not-scanned") return h(Empty, { t, title: "backupScanUnavailable", note: null });
    const rows = rowsOf(data.groups).map((group) => {
      const verified = group.integrity === "verified";
      return { id: group.hostname + "/" + group.backupGroupId, device: group.hostname,
        active: dash(group.activeCount), recovery: dash(group.recoverableCount), updated: displayDate(group.completedAt, locale),
        status: h(Dot, { tone: verified ? "positive" : "warning" }, t(verified ? "normal" : "attention")) };
    });
    const warning = (data.error || data.scanStatus === "partial" || data.scanStatus === "unreadable")
      && h(InlineAlert, { tone: "warning", role: "alert", className: "atelier-alert" }, t("failed"), data.error && h(Code, null, data.error));
    return h("div", null, warning, (rows.length > 0 || !warning) && h(Grid, { t, label: t("backups"),
      columns: [["device", "devices", "minmax(11rem, 1fr)"], ["active", "backupActive", "10rem"],
        ["recovery", "backupRecoverable", "11rem"], ["updated", "updated", "12rem"], ["status", "stage", "8rem"]], rows }));
  }));
}

const SETTING_GROUPS = ["general", "knowledge", "retrieval", "storage", "atelier"];

export function Settings({ ctx }) {
  const { api, version, t, catalog, recordId } = ctx;
  const group = SETTING_GROUPS.includes(recordId) ? recordId : "general";
  const selectGroup = (id) => ctx.open("settings", id === "general" ? null : id);
  const machine = useRead(api, "/api/machine-settings", version);
  const inventory = useRead(api, group === "storage" ? "/api/config-backups" : null, version);
  const entries = settingsIn(group, catalog.data, machine.data);
  const authority = entries.filter(({ setting }) => setting.key.startsWith("design."));
  const other = entries.filter(({ setting }) => !setting.key.startsWith("design."));
  return h("div", { className: "atelier-settings" }, h(Tabs, { label: t("settings"), selectedId: group, onSelect: selectGroup,
    items: SETTING_GROUPS.map((id) => ({ id, label: id === "atelier" ? "Atelier" : t(id) })) },
    group === "general" && h(AuthoritySettings, { key: ctx.library?.configurationProjectId ?? "all", ctx, entries: authority }),
    h(ReadState, { result: catalog, t }, h(ReadState, { result: machine, t }, h(SettingList, { ctx, entries: other }))),
    group === "storage" && h(BackupInventory, { result: inventory, t, locale: ctx.locale }),
    group === "general" && h("footer", { className: "atelier-settings-help" },
      h("p", { className: "atelier-muted" }, t("settingsRuleLocation")),
      h("div", { className: "atelier-actions" },
        h(LinkButton, { size: "sm", variant: "quiet", href: "#/vocabulary" }, t("vocabulary")),
        h(LinkButton, { size: "sm", variant: "quiet", href: "#/knowledge" }, t("relatedKnowledge")),
        h(LinkButton, { size: "sm", variant: "quiet", href: "#/recall" }, t("relatedRecall")),
        h(LinkButton, { size: "sm", variant: "quiet", href: "#/settings/storage" }, t("configurationBackups")))),
    group === "retrieval" && h("footer", { className: "atelier-settings-help atelier-recall-preview-link" },
      h("p", { className: "atelier-muted" }, t("recallPreviewNote")),
      h(LinkButton, { size: "sm", variant: "quiet", href: "#/recall" }, t("recallPreviewCta")))));
}

function policyDraft(data, unconfiguredKiro) {
  const source = data?.selectedPolicy ?? data?.onboarding ?? {};
  return {
    categories: structuredClone(rowsOf(source.categories)),
    tiers: unconfiguredKiro ? [] : structuredClone(rowsOf(source.tiers)),
    escalation: structuredClone(source.escalation ?? { enabled: false, threshold: 2, ceiling: "" }),
    ...(source.quota === undefined ? {} : { quota: structuredClone(source.quota) }),
    ...(source.maxConcurrentSubagents === undefined ? {} : { maxConcurrentSubagents: source.maxConcurrentSubagents }),
  };
}

function PolicyHost({ ctx, host, machine }) {
  const { api, version, t, library, busy } = ctx;
  const result = useRead(api, queryPath("/api/model-policy", { host }), version);
  const [draft, setDraft] = useConfigurationValue(api, "model-policy", library?.libraryId, library?.libraryPath, host);
  const [selectedTier, setSelectedTier] = useState(null);
  const initial = result.data;
  const unconfiguredKiro = host === "kiro" && initial?.selectedStatus === "unconfigured";
  const policy = draft?.policy ?? policyDraft(initial, unconfiguredKiro);
  const draftRevision = draft?.revision;
  const tiers = rowsOf(policy.tiers);
  const needsKiroTier = host === "kiro" && !tiers.length;
  const categories = rowsOf(policy.categories);
  const ready = initial?.peerReadiness?.applicable ? initial.peerReadiness.ready : undefined;
  const setPolicy = (next) => setDraft({ policy: next, revision: draft === null ? initial?.storeRevision : draftRevision });
  const updateField = (kind, next, entry, identify) => {
    const list = entry ? policy[kind].map((item) => identify(item) === identify(entry) ? next : item) : [...policy[kind], next];
    setPolicy({ ...policy, [kind]: list });
    return true;
  };
  const editTier = (entry) => ctx.ask({
    title: t(entry ? "edit" : "add") + " · " + t("tier"),
    fields: [
      { name: "order", label: t("order"), type: "number", required: true, value: entry?.order, min: 1 },
      { name: "category", label: t("category"), required: true, value: entry?.category, options: categories.map((item) => [item.id, modelCategoryLabel(item.id, categories, t)]) },
      { name: "model", label: t("models"), required: true, value: entry?.model },
      { name: "effort", label: t("effort"), value: entry?.effort },
      { name: "note", label: t("description"), value: entry?.note },
    ],
    submit: (form) => updateField("tiers", {
      order: Number(form.get("order")), category: form.get("category"), runner: host,
      model: form.get("model"), effort: form.get("effort"), note: form.get("note"),
    }, entry, (item) => item.order),
  });
  const commit = () => ctx.ask({
    title: t("save") + " · " + hostLabel(host),
    fields: [{ name: "decidedIn", label: t("authorization"), required: true }],
    submit: async (form) => {
      const saved = await ctx.save("/api/model-policy", { host, policy, expectedStoreRevision: draftRevision,
        decidedIn: form.get("decidedIn").trim(), libraryId: library?.libraryId, libraryPath: library?.libraryPath });
      if (saved) setDraft(null);
      return saved;
    },
  });
  const escalation = policy.escalation;
  const changeEscalation = (change) => setPolicy({ ...policy, escalation: { ...escalation, ...change } });
  const tier = tiers.find((row) => row.order === selectedTier);
  const hostSettings = host === "codex" ? rowsOf(machine.data?.settings)
    .filter((setting) => setting.key === "execution.codexDualConversation"
      || (setting.key === "execution.codexAllowNonCoordinatorPolling"
        && effectiveSettingValue(rowsOf(machine.data?.settings).find((item) => item.key === "execution.codexDualConversation") ?? {}) === "true"))
    .map((setting) => ({ setting, device: true })) : [];
  const hasAside = tier || hostSettings.length > 0 || policy.maxConcurrentSubagents !== undefined || policy.quota !== undefined || machine.data;
  const tierColumns = [
    ["order", "order", "5rem"], ["category", "category", "8rem"], ["model", "models", "minmax(13rem, 1fr)"],
    ["effort", "effort", "9rem"], ["notes", "description", "12rem"], ["edit", "", "5rem"],
  ];
  const tierRows = tiers.map((entry) => ({
    id: String(entry.order), order: entry.order, category: modelCategoryLabel(entry.category, categories, t),
    model: h(RowTitle, { title: entry.model, selected: entry === tier, onSelect: () => setSelectedTier(entry.order) }),
    effort: dash(entry.effort), notes: dash(entry.note), edit: h(Button, { size: "sm", variant: "quiet", onClick: () => editTier(entry) }, t("edit")),
  }));
  const emptyState = needsKiroTier
    ? h("div", { className: "atelier-tier-empty-state", role: "group", "aria-label": t("kiroNoConfiguredTiers") },
      h("strong", { className: "atelier-tier-empty-title" }, t("kiroNoConfiguredTiers")),
      h("p", { className: "atelier-tier-empty-description" }, t("kiroNoConfiguredTiersDescription")),
      h(Button, { size: "sm", variant: "secondary", disabled: !categories.length,
        disabledReason: t("category"), onClick: () => editTier() }, t("kiroAddTier")))
    : undefined;
  return h(ReadState, { result, t },
    draft && result.data && draftRevision !== result.data.storeRevision && h(InlineAlert, { tone: "warning", role: "alert" }, t("staleRevision")),
    h(Split, { aside: hasAside && h("div", { className: "atelier-model-inspector" }, tier && h(Detail, { title: tier.model, eyebrow: hostLabel(host),
      actions: h(Button, { size: "sm", variant: "secondary", onClick: () => editTier(tier) }, t("edit")) },
    h(Facts, { entries: [[t("effort"), tier.effort], [t("category"), modelCategoryLabel(tier.category, categories, t)], [t("description"), tier.note]] })),
    h(HostOverrides, { ctx, policy, machine, onChange: setPolicy }),
    hostSettings.length > 0 && h(Section, { title: hostLabel(host), className: "atelier-codex-conversation" }, h(SettingList, { ctx, entries: hostSettings }))) },
    h(Section, { title: t("tier"), aside: needsKiroTier && !draft ? null : h("div", { className: "atelier-actions" },
      h(Button, { size: "sm", variant: "quiet", disabled: !draft || busy, disabledReason: busy ? t("loading") : t("noChanges"), onClick: () => setDraft(null) }, t("cancel")),
      h(Button, { size: "sm", variant: "primary", disabled: !draft || !result.data || draftRevision !== result.data.storeRevision || busy,
        disabledReason: !draft ? t("noChanges") : busy ? t("loading") : t("staleRevision"), onClick: commit }, t("save")),
      !needsKiroTier && h(Button, { size: "sm", variant: "secondary", disabled: !categories.length, disabledReason: t("category"), onClick: () => editTier() }, t("add"))) },
      h(Grid, { t, label: t("tier"), columns: tierColumns, rows: tierRows, emptyState })),
    h(Section, { title: t("escalation"), aside: ready !== undefined && h(Dot, { tone: ready ? "positive" : "warning" }, t(ready ? "ready" : "attention")) },
      h("div", { className: "atelier-toolbar" },
        h("label", null, t("enabled"), " ", h(Switch, { checked: escalation.enabled === true, onChange: (event) => changeEscalation({ enabled: event.target.checked }) })),
        h("label", null, t("threshold"), " ", h(Input, { type: "number", min: 1, value: escalation.threshold, onChange: (event) => changeEscalation({ threshold: Number(event.target.value) }) })),
        h("label", null, t("ceiling"), " ", h(Options, { label: t("ceiling"), value: escalation.ceiling ?? "", onChange: (value) => changeEscalation({ ceiling: value }),
          choices: [["", "—"], ...categories.map((item) => [item.id, modelCategoryLabel(item.id, categories, t)])] }))))));
}

export function Models({ ctx }) {
  const { api, version, t, library } = ctx;
  const machine = useRead(api, "/api/machine-settings", version);
  const vocabulary = useRead(api, "/api/vocabulary", version);
  const policies = useRead(api, "/api/model-policy", version);
  const [activeTab, setActiveTab] = useConfigurationValue(api, "model-tab", library?.libraryId, library?.libraryPath);
  const vocabularyHosts = rowsOf(vocabulary.data?.modelPolicyHosts)
    .filter((id) => typeof id === "string" && MODEL_POLICY_HOST_ID.test(id))
    .map((id) => id === "deepseek-harness" ? "dsh" : id);
  const baseHosts = vocabularyHosts.length ? vocabularyHosts : LEGACY_MODEL_POLICY_HOSTS;
  const storedHosts = Object.keys(policies.data?.hosts ?? {}).filter((id) => MODEL_POLICY_HOST_ID.test(id));
  const modelHosts = [...new Set([...baseHosts, ...storedHosts])];
  const host = activeTab === "general" ? null : activeTab?.slice("host:".length) ?? "codex";
  // Give a stored host its own tab even when its id matches the general tab or an old display alias.
  const tabs = [{ id: "general", label: t("general") }, ...modelHosts.map((id) => ({
    id: "host:" + id, label: id === "general" || id === "deepseek-harness" ? id : hostLabel(id),
  }))];
  const shared = useRead(api, queryPath("/api/model-policy", { host: "codex" }), version);
  const selectedHost = modelHosts.includes(host) ? host : null;
  return h(Tabs, { label: t("models"), selectedId: selectedHost ? "host:" + selectedHost : "general", onSelect: setActiveTab, items: tabs },
    selectedHost
      ? h(PolicyHost, { key: selectedHost, ctx, host: selectedHost, machine })
      : h(ReadState, { result: machine, t }, h(ReadState, { result: shared, t }, h(ModelGeneral, { ctx, machine, shared }))));
}

const VOCABULARY_SECTIONS = {
  conferenceTypes: "vocabularyConferenceTypes",
  executionForms: "vocabularyExecutionForms",
  modelPolicyHosts: "vocabularyModelHosts",
  hosts: "vocabularyExecutionHosts",
  settingsEnums: "vocabularySettingChoices",
};

function humanizeVocabularyValue(value) {
  return String(value)
    .replace(/([a-z0-9])([A-Z])/gu, "$1 $2")
    .replace(/[-_]+/gu, " ")
    .replace(/\s+/gu, " ")
    .trim()
    .replace(/^\p{L}/u, (letter) => letter.toLocaleUpperCase());
}

function vocabularyValueLabel(value, t) {
  const key = "vocabularyValue." + value;
  if (Object.hasOwn(messages, key)) return t(key);
  return humanizeVocabularyValue(value);
}

function VocabularyTerm({ value, description, detail, t }) {
  const valueKey = "vocabularyValue." + value;
  const descriptionKey = "vocabularyDescription." + value;
  const title = Object.hasOwn(messages, valueKey) ? t(valueKey) : humanizeVocabularyValue(value);
  const copy = Object.hasOwn(messages, descriptionKey) ? t(descriptionKey) : description;
  return h("article", { className: "atelier-vocabulary-item" },
    h("div", { className: "atelier-vocabulary-item-heading" }, h("strong", null, title)),
    typeof copy === "string" && copy && h("p", { className: "atelier-muted" }, copy),
    detail && h("p", { className: "atelier-vocabulary-detail" }, detail));
}

function vocabularyItems(name, values, t) {
  if (name === "conferenceTypes") return values.map((item, index) => {
    const floors = Array.isArray(item?.coveredByIndependenceFloors) ? item.coveredByIndependenceFloors : [];
    const detail = floors.length
      ? t("vocabularyCoveredBy", { floors: floors.map((floor) => vocabularyValueLabel(floor, t)).join(" · ") })
      : null;
    return h(VocabularyTerm, { key: item?.value ?? index, value: item?.value ?? "", description: item?.description, detail, t });
  });
  if (name === "executionForms") return values.map((item, index) => h(VocabularyTerm, {
    key: item?.value ?? index, value: item?.value ?? "", description: item?.description, t,
  }));
  if (name === "settingsEnums") return values.map((item, index) => {
    const allowed = Array.isArray(item?.allowedValues) ? item.allowedValues : [];
    const defaultValue = item?.defaultValue == null ? t("unset") : vocabularyValueLabel(item.defaultValue, t);
    return h("article", { key: item?.key ?? index, className: "atelier-vocabulary-item" },
      h("strong", null, labelFor(item?.key ?? "", t)),
      h("div", { className: "atelier-vocabulary-values" }, allowed.map((value) => h("span", { key: value, className: "atelier-vocabulary-value" },
        h("span", null, vocabularyValueLabel(value, t))))),
      h("p", { className: "atelier-muted" }, t("vocabularyDefault", { value: defaultValue })));
  });
  return values.map((value, index) => {
    const raw = typeof value === "string" ? value : value?.value;
    if (typeof raw !== "string") return null;
    const key = "vocabularyValue." + raw;
    const label = Object.hasOwn(messages, key) ? t(key) : humanizeVocabularyValue(raw);
    return h("article", { key: raw + ":" + index, className: "atelier-vocabulary-item" },
      h("div", { className: "atelier-vocabulary-item-heading" }, h("strong", null, label)));
  });
}

export function Vocabulary({ ctx, primary }) {
  const { t } = ctx;
  return h(ReadState, { result: primary, t }, (data) => {
    const sectionOrder = Object.keys(VOCABULARY_SECTIONS);
    const entries = Object.entries(data).filter(([, value]) => Array.isArray(value)).sort(([left], [right]) => {
      const leftOrder = sectionOrder.indexOf(left);
      const rightOrder = sectionOrder.indexOf(right);
      return (leftOrder < 0 ? Number.MAX_SAFE_INTEGER : leftOrder) - (rightOrder < 0 ? Number.MAX_SAFE_INTEGER : rightOrder);
    });
    const version = typeof data.schemaVersion === "string" ? data.schemaVersion.replace(/^tcrn\.vocabulary\./u, "") : "—";
    return h("div", { className: "atelier-vocabulary" },
      h("p", { className: "atelier-muted atelier-vocabulary-current" }, t("vocabularyCurrent", { version })),
      entries.map(([name, values]) => h(Section, {
        key: name, title: t(VOCABULARY_SECTIONS[name] ?? "vocabularyOther"), className: "atelier-vocabulary-section",
      }, h("div", { className: "atelier-vocabulary-grid" }, vocabularyItems(name, values, t)))));
  });
}
