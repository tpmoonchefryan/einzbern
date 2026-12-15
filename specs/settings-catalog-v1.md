# Settings Catalog V1

## Status and scope

This is the bounded, engine-backed catalog for workspace settings. The engine
stores records in the `workspace_configuration` layer and appends each change to
the workspace event chain as `settings.updated`; `settings-catalog` is the
machine-readable read surface and `settings-set` is the governed write surface.
This file documents the finite keys the engine is allowed to consume. A key is not in the
engine catalog merely because it appears in helper or portal prose.

The existing `models.*` and `quota.*` rows remain workspace-compatible history.
New project set/remove operations on either family refuse with `SETTINGS_KEY_DEVICE_LEVEL`;
historical events replay without mutation. Their values are diagnostics, not current
device host policy authority. `settings-catalog` also returns
`modelPolicy`, a device-engine catalogue with its host partitions and the current scope's legacy
model values, declarations, inherited values, and source. This is a separate source projection,
not another settings row: old records remain readable, while a configured device host policy is
authoritative for that host and cannot be overridden by a project model setting. The CLI/API write
surface and file contract are specified in `specs/engine-model-policy-v1.md`. The standalone
Models page presents the old rows as historical / non-Codex compatibility information and routes
compatible Codex editing to the engine-host policy API; it does not copy those rows into a host
policy or change them as a side effect.

## Configuration scopes (INC-399 R1)

Catalog `layer` and `scope` describe three ownership levels:

- **project**: language, article folders, retrieval and prompt budgets, design bindings,
  legacy execution preferences and model compatibility history use an optional stable `projectId` on
  their recorded setting. Reads resolve the declared project, its explicitly recorded
  parent chain, legacy library defaults, then catalog defaults. Every row returns
  `declaredValue`, effective `currentValue`, `source` and `inheritedFrom`. Reset removes
  only this target's declaration. Renaming a project never changes its identity.
- **library**: `engine.requiredVersion`, `storage.segmentBytes`,
  `storage.snapshotEveryEvents` govern shared
  storage. A project-specific write refuses; all targets
  use the same declaration. Their values still travel with the library event chain.
  Coordination libraries no longer hold execution limits. Historical events for
  `execution.maxConcurrentSubagents` and `quota.*` remain readable but are compatibility-only.
- **device**: `portal.*`, `crest.userPath`, `agents.navigation`, the legacy `agents.projectRoot`
  scalar, generic model limits and device `execution.*` controls are kept in this device's
  `machine-settings.json`. The device's `registry.json` stores the selected project root by
  library. Project setting verbs reject device keys and name the device-level remedy.

A registry entry binds a real filesystem project root to its stable native `projectId`;
Atelier's target selector uses native projects and declared parents. Missing bindings
are unconfigured, conflicting bindings refuse, and no directory spelling supplies an
identity. Target writes acknowledge the displayed library/project pair. Concurrent
library/target changes reject stale requests. Rule/variable inheritance keeps source
provenance; gate and managed-section records stay local. The complete consumer audit is
`docs/verification/init053-owner-return-scope-inventory.json`.

Every `settings-set` and `settings-remove` also rewrites `config/project.json`
(`einzbern.project-config.v1`: the version vector, the library-default values, stable-project declaration maps and, grouped by
collection, the merged configuration records of `specs/config-records-v1.md`), atomically,
and so does every configuration record write. It is a projection for readers outside the
engine: no read trusts it, and `status` reports `configProjection` as `current`, `stale`
(its values or its records differ from the merged ones, for example after a sync client
kept another device's copy), `absent` or `invalid`.

## Layout: shape, group and order (TCRN-CROSS-STORY-508 R5)

Every row of `settings-catalog` and of `machine-settings-catalog` carries three layout
fields, and Atelier lays its configuration pages out from them instead of a copy of its own
(MIN-236 D7).

- **`shape`**: `collection` or `scalar`. A collection key's value is a table of records, and
  Atelier edits each collection on a page of its own; a scalar key is one value. The `models`
  group renders on the standalone Models page, while other groups render on Settings. The
  collection keys are `models.category` and `models.tiers`; every other key, and every
  device-level key, is `scalar`.
- **`group`**: a stable lowercase id from the closed list `SETTING_GROUPS`
  (`packages/core/src/settings.ts`); a group's name is the text key `settings.group.<id>`. The
  Settings page shows its groups in the order of the table below, except `models`, which is
  routed to the standalone Models page. A group may hold keys of these scopes; Atelier marks
  the selected project, whole library or this device from its `layer`. `models` holds shared
  device model categories, host tiers and escalation, generic concurrency and quota settings,
  and device execution limits. Historical project `execution.maxConcurrentSubagents` and
  `quota.*` rows stay read-only on the standalone Models page.
- **`order`**: a positive integer, the key's place in its group. It is unique within the
  group across both catalogs, so it is unique within a layer and a group and a group that holds
  keys of both layers has one display order. It need not be contiguous.

The layout fields describe how a key is shown, nothing more: they are not part of a setting
record or of the machine settings file, nothing writes them, and they change no key's default,
bounds, validation or `modelWritable`. A key added to either catalog names its group and order
in the same change, and its row joins the table below; `tests/settings-catalog-shape.test.mjs`
compares the table with both catalogs. A row marked *planned* names a key a later change adds:
its layout is fixed here, and the change that catalogues the key uses it and drops the mark in
the same change. No row is planned now; the last ones, the three `models.escalation.*` keys of
TCRN-CROSS-STORY-508 R3, are catalogued.

| Group | Key | Layer | Shape | Order |
| --- | --- | --- | --- | --- |
| `general` | `engine.requiredVersion` | library | scalar | 1 |
| `general` | `design.authority` | project | scalar | 2 |
| `general` | `agents.navigation` | device | scalar | 3 |
| `general` | `design.repository` | project | scalar | 4 |
| `general` | `design.pullRequestTarget` | project | scalar | 5 |
| `general` | `design.productionDocs` | project | scalar | 6 |
| `general` | `design.buildService` | project | scalar | 7 |
| `general` | `design.buildProject` | project | scalar | 8 |
| `general` | `design.consumedVersion` | project | scalar | 9 |
| `general` | `agents.projectRoot` | device | scalar | 10 |
| `general` | `agents.generation` | library | scalar | 20 |
| `general` | `agents.sharedNavigation` | library | scalar | 21 |
| `general` | `work.contentPolicy` | project | scalar | 22 |
| `models` | `models.category` | project | collection | 1 |
| `models` | `models.tiers` | project | collection | 2 |
| `models` | `models.escalation.enabled` | project | scalar | 3 |
| `models` | `models.escalation.threshold` | project | scalar | 4 |
| `models` | `models.escalation.ceiling` | project | scalar | 5 |
| `models` | `execution.maxConcurrentSubagents` | project | scalar | 6 |
| `models` | `quota.fiveHourParallelOffPercent` | project | scalar | 7 |
| `models` | `quota.fiveHourWaitPercent` | project | scalar | 8 |
| `models` | `quota.weeklyParallelOffPercent` | project | scalar | 9 |
| `models` | `quota.weeklyWaitPercent` | project | scalar | 10 |
| `models` | `models.maxConcurrentSubagents` | device | scalar | 11 |
| `models` | `models.quota.fiveHourParallelOffPercent` | device | scalar | 12 |
| `models` | `models.quota.fiveHourWaitPercent` | device | scalar | 13 |
| `models` | `models.quota.weeklyParallelOffPercent` | device | scalar | 14 |
| `models` | `models.quota.weeklyWaitPercent` | device | scalar | 15 |
| `models` | `execution.maxConcurrentAgents` | device | scalar | 16 |
| `models` | `execution.maxConcurrentHeavyRuns` | device | scalar | 17 |
| `models` | `execution.memoryPolicy` | device | scalar | 18 |
| `models` | `execution.codexDualConversation` | device | scalar | 19 |
| `models` | `execution.codexAllowNonCoordinatorPolling` | device | scalar | 20 |
| `models` | `execution.ignoreTiers` | device | scalar | 21 |
| `knowledge` | `artifact.language` | project | scalar | 1 |
| `knowledge` | `knowledge.articlesPath` | project | scalar | 2 |
| `knowledge` | `crest.userPath` | device | scalar | 4 |
| `retrieval` | `retrieval.promptLanguages` | project | scalar | 1 |
| `retrieval` | `retrieval.tau` | project | scalar | 2 |
| `retrieval` | `retrieval.scopeExcerptBytes` | project | scalar | 3 |
| `retrieval` | `injection.perPromptBytes` | project | scalar | 4 |
| `retrieval` | `retrieval.metadataOnly` | library | scalar | 5 |
| `storage` | `workspace.generatedArtifactsPath` | project | scalar | 1 |
| `storage` | `storage.segmentBytes` | library | scalar | 2 |
| `storage` | `storage.snapshotEveryEvents` | library | scalar | 3 |
| `storage` | `paths.artifacts` | device | scalar | 10 |
| `storage` | `paths.knowledgeArticles` | device | scalar | 11 |
| `atelier` | `portal.defaultLocale` | device | scalar | 1 |
| `atelier` | `portal.defaultTheme` | device | scalar | 2 |
| `atelier` | `portal.defaultPartition` | device | scalar | 3 |
| `atelier` | `portal.port` | device | scalar | 4 |

## Closed references (TCRN-CROSS-INC-399)

`models.escalation.ceiling` has `controlType: reference` and
`valueReference: { key: "models.category", field: "id" }`. Its catalog readback
supplies `allowedValues` from the effective category table, in that table's order,
`referenceStatus` (`ready`, `empty`, or `unavailable`) and `valueOrigin` (`stored`
or `default`). A stored value whose category is absent remains visible as a missing
reference; it is never added to the candidates. An empty or unreadable mother has
no text-entry fallback. The default remains `main`, and writes and category deletion
retain the same category-reference validation. Tier records are not a separate
candidate directory: legacy tier categories join the effective mother only through
the existing category reader when no explicit category table is stored.

The portal's tier-category selector uses that same effective `models.category`
table. Its device default-library selector uses registered library discovery.
URLs and paths remain open values.

## Tier taxonomy

**Tier-0 — protocol and runtime constraints.** Closed shapes, identity grammars,
reference integrity, exact integers and immutable host capacities are not settings.
The R4 inventory records their concrete failure evidence. Former product byte,
collection and nesting ceilings are removed rather than treated as permanent
protocol requirements.

**Tier-1 — governed-action-only policy.** Changeable only through an explicit
governed action with a receipt: release trust, anti-rollback state, install
locations, and host hook boundaries. An agent may explain these; it never edits
them on a user's behalf.

**Tier-2 — conversational preferences.** The legal region for agent-assisted
adjustment, such as `artifact.language`, the language a project writes its
knowledge cards in.

Each engine-catalogued knob records: key, type, layer, default, bounds, and a
governed read/write mechanism.

## New-key rule

Any new settings key requires, before it is catalogued: a default, explicit
bounds, a tier assignment, a decision record, and its row in the layout table (its
shape, group and order). This anti-knob-sprawl rule keeps the catalog bounded.

### Shared decision-record format

Per SDC-7 (the Settings-Catalog Key Allocation Contract), new keys are catalogued
in append-only per-namespace sections. Each engine-consumed key records **key**,
**type**, **layer**, **default**, **bounds**, and a governed read/write mechanism;
the implementation also exposes those fields through `settings-catalog`, beside the
key's layout (`shape`, `group` and `order`). A
documentary preference may be mentioned before implementation, but it is
explicitly reserved and must not be treated as an engine setting until it is
added to the machine-readable catalog with a decision record.

## Reserved documentary preferences — conference (`conference.*`)

These preferences remain prose-only and are not returned by `settings-catalog`.
They are retained here to preserve the prior decision record and to make the
boundary visible to helper authors.

The conference write path they served is retired (TCRN-CROSS-STORY-475 R3,
MIN-227 D10): `conference-open` and `conference-close` answer
`CLI_COMMAND_UNKNOWN`, so neither preference informs any invocation now, and the
engine settings that governed those verbs, `execution.independenceFloor` and
`conference.positionBudgetBytes`, are in `RETIRED_SETTING_KEYS`. The two entries
below are that prior decision record as it was written; their mechanism lines
describe the retired verbs.

- **Key:** `conference.defaultType`
  - **Tier:** 2 (conversational preference).
  - **Default:** `architecture`.
  - **Bounds:** the closed `CONFERENCE_TYPES` set — `strategy`, `architecture`,
    `risk`, `verification`, `release`, `incident`, `retrospective`.
  - **Mechanism:** a workspace overlay layer value, read by the agent only when
    composing a `conference-open --type` invocation. The CLI always requires an
    explicit `--type`; the overlay informs the agent's suggested value and never
    reaches the engine, preserving this preference's prose-only posture.
  - **Decision record:** binds the previously mechanism-less Tier-2 "conference
    default type" preference (Tier taxonomy, above) to the WSD-2 `conference-open`
    surface, resolving the documentation drift SDC-7 calls out. Admitted under the
    new-key rule (default, bounds, tier, and this record).

- **Key:** `conference.distillationAccountableOwner`
  - **Tier:** 2 (conversational preference).
  - **Default:** none — an explicit per-command flag is required; there is no
    implicit fallback owner.
  - **Bounds:** a single `owner:`-prefixed protocol id, the same grammar the
    knowledge-core accountable-owner rule enforces.
  - **Mechanism:** reserved-until-implemented. When admitted, a workspace overlay
    value would inform the agent's suggested `conference-close
    --accountable-owner-id` argument; the CLI still takes the value explicitly and
    the engine performs no overlay read. Accountable-owner enforcement is deferred
    to knowledge promote per SDC-6, so in v1 this key is advisory only.
  - **Decision record:** OD-21 (WSD-3 distillation), resolved to its recommended
    default — ratify distillation as mandatory-with-opt-out with accountable-owner
    enforcement deferred to promote.

## Retired keys (TCRN-CROSS-STORY-484 R3, R5)

A retired key is refused on every new write (`SETTINGS_KEY_UNREGISTERED`), and its recorded
values stay readable history: a replay checks their envelope and never makes them current.
`RETIRED_SETTING_KEYS` in `packages/core/src/settings.ts` is the list. The first four
entries below are TCRN-CROSS-STORY-484's; the others name the change that retired them.

- `backup.cadence`, `backup.destination`, `execution.claudeCodeSubagentPlan`,
  `execution.codexSubagentPlan` and `execution.subagentPolicy` retire with the mechanisms
  MIN-227 D3 switches off.
- `execution.dispatchModes`, `execution.dispatchMode` and `execution.dispatchClasses` retire
  with dispatch modes and classes.
- `driver.capabilityProfile`, `storage.backend` and `execution.maxDispatchDepth` retire because
  nothing reads them.
- `execution.dispatchTiers` is renamed `models.tiers`. A recorded value is still the effective
  `models.tiers` value, each row given the host it sits under as its runner and read as records
  (see `models.tiers` below), until a `models.tiers` write supersedes it.
- `conference.positionBudgetBytes` and `execution.independenceFloor` retire with the
  conference write verbs they governed (TCRN-CROSS-STORY-475 R3, MIN-227 D10; see the
  conference section above).
- `fitness.minEvents` and `fitness.windowDays` retire with the time-based retirement they
  configured (TCRN-CROSS-MIN-225 D1, D3; TCRN-CROSS-SUB-258).
- `injection.budgetBytes` retires with the session-wide injection it budgeted
  (TCRN-CROSS-STORY-474, MIN-227 D7); a prompt's own budget is `injection.perPromptBytes`.
- `knowledge.aggregateBytes` retires with the body budget it set (TCRN-CROSS-SUB-310 R17; MIN-238
  D1, D5; MIN-239 D1): nothing bounds the sum of a crest's card bodies, and each card keeps its own
  limits (`packages/core/spec/knowledge-core-v1.md`, "Capacity"). A recorded value binds nothing.
- `execution.personalessDispatch` retires with the persona surface (TCRN-CROSS-STORY-370);
  TCRN-CROSS-INC-321 put it on the list so that a replay from genesis still reads its
  recorded values.
- `model.economyTier` retires in favour of the economy tier of `execution.dispatchTiers`, now
  `models.tiers` (TCRN-CROSS-STORY-364, MIN-152 D3); TCRN-CROSS-STORY-409 took it out of the
  live catalog.

## Engine-consumed keys — workspace

- **Key:** `workspace.generatedArtifactsPath`
  - **Type:** workspace-relative path, existing portable binding, or a native absolute path.
  - **Scope:** project with inherited legacy library default. Absolute selections through
    `settings-set --project-id` (also used by Atelier) are stored automatically as a
    stable project binding; the location stays in this device's `artifact-paths/` registry.
    Users do not author binding strings. `settings-catalog` and the write receipt expose
    `deviceValue` for the selected device location, separately from the portable declaration.
    A different device must configure its own location; missing binding is an error,
    never a fallback. The catalog keeps the declaration and returns `deviceValue: null`,
    `deviceStatus: unconfigured` and `deviceReasonCode: PATH_BINDING_UNCONFIGURED`
    so Atelier can still edit the directory and unrelated settings. Artifact operations
    continue to refuse until this device has a valid binding. Changing one project/device
    location does not rewrite others.
    Relative values and historical library-level absolute records remain readable;
    project declaration, parent declaration, legacy library declaration, then default
    is the precedence. This directory key never inherits another project through
    `common-default`, including relative directories and device bindings; catalog and
    artifact operations use the same local selection. An unresolved common default
    therefore does not make this directory row unresolved. Ordinary project scalar
    inheritance is unchanged. Existing `binding:paths.artifacts` retains its explicit global meaning.
    Artifact CLI commands accept `--project-id`; each project has its own manifest.
    Calls without a project keep the historical library manifest and default.
    A new absolute selection without a project is refused as ambiguous.
  - **Layer:** `workspace_configuration`.
  - **Default:** `artifacts` inside the workspace control directory.
  - **Bounds, relative form:** non-empty relative path with no `.`, `..`, empty,
    backslash, or NUL path segment.
  - **Bounds, absolute form:** normalized (`resolve(value) === value`), native-platform separators, and outside both the workspace and its control
    tree. Those are the predicates `validateSettingValue` decides, and it decides
    only those: it also runs on the replay path, so a predicate that consulted the
    filesystem or this machine's home directory would make a chain recorded on one
    machine unreplayable on the next. The remaining conditions — outside
    the per-machine directory `<HOME>/.einzbern`, an existing directory, not a symbolic link — are
    asserted by `assertGeneratedArtifactsRoot`
    (`packages/core/src/artifact-store.ts`) at the two moments the path is used:
    when `settings-set` records it, and again when `artifact-put` writes to it.
  - **Mechanism:** `settings-catalog` reads the effective value and
    `settings-set` records a governed update. Artifact-producing consumers must
    use this key rather than inventing a second workspace path setting; the
    consumer is `artifact-put` / `artifact-list` / `artifact-verify`, which store
    files under the resolved root named `<sha256>.bin`, holding the deflate stream
    of the plaintext that digest names. The index of those blobs stays in the
    workspace control tree (`artifact-manifest.json` in the control directory) and records
    no absolute path, so the root may be a directory the engine does not own —
    a cloud-synced folder, for instance — without any governed state following the
    blobs there.
  - **Decision record:** TCRN-CROSS-MIN-065 ruling 2/8, implemented by
    TCRN-CROSS-STORY-213; the absolute form and its consumer are
    minutes:8bac4584d5bbffa7a96b82b1 D11, implemented by TCRN-CROSS-STORY-380.

## Historical project models and quota declarations

The following workspace keys remain in the catalogue only to preserve and inspect existing events.
New project writes refuse them with `SETTINGS_KEY_DEVICE_LEVEL`, and these declarations do not
choose a runtime model, escalation path, concurrency limit or quota threshold. The current model
categories, host tiers/escalation and optional host overrides live in the device engine model policy;
generic concurrency and quota defaults live in the device machine-settings catalogue. See
`specs/engine-model-policy-v1.md` for the runtime contract.

The two model keys are tables of records (TCRN-CROSS-STORY-508 R1, R2; MIN-236 D5, D6):
`models.category` is the parent table and every record of `models.tiers` is filed under one of
its categories. A rule names a category, never a model. A name below is a lowercase letter
first, then lowercase letters, digits, `.`, `_` or `-`, without a product length ceiling.
Each value is a JSON array stored as complete canonical JSON in ascending order.
Scalar strings and tables have no product 4096/8192-character ceiling.

- **Key:** `models.category`
  - **Type:** JSON text: `[{id, name, description, order}]`.
  - **Layer:** historical `workspace_configuration` events remain readable; new writes refuse.
  - **Tier:** compatibility-only; runtime categories are owned by the device model policy.
  - **Default:** the typed compatibility view retains `flagship` (order 10), `main` (20) and
    `economy` (30), each named by its id with an empty description. While the key is unset, the
    compatibility view also derives categories named by a legacy `models.tiers` value.
  - **Bounds:** exactly the four fields; `id` a name, unique (`MODELS_CATEGORY_DUPLICATE`);
    `name` non-empty and `description` a string, both without control characters;
    `order` a positive integer, unique (`MODELS_ORDER_DUPLICATE`). The lower the order the
    stronger the category.
  - **Decision record:** MIN-236 D6 (TCRN-CROSS-STORY-508 R1); runtime ownership moved by EINZBERN-STORY-011.

- **Key:** `models.tiers`
  - **Type:** JSON text: `[{order, category, runner, model, effort, note}]`.
  - **Layer:** historical `workspace_configuration` events remain readable; new writes refuse.
  - **Tier:** compatibility-only; active tiers are held independently in the device host policy.
  - **Default:** the compatibility view retains the TCRN-CROSS-STORY-484 host/category table:
    10 `flagship`/`codex`, 20 `flagship`/`claude-code`, 30 `main`/`codex`, 40
    `main`/`claude-code`, 50 `economy`/`codex`, 60 `economy`/`claude-code`, with empty
    model, effort and note fields.
  - **Bounds:** exactly the six fields; `order` a positive integer, unique across the table
    (`MODELS_ORDER_DUPLICATE`); `category` and `runner` names; `model`,
    `effort` and `note` strings without control characters. Records are added
    and removed freely; the lower the order the stronger the record.
  - **Base record** (R4, first half): a rule that names a category gets the category's record
    with the largest order, whatever its runner; a category without a record is
    `MODELS_CATEGORY_EMPTY`. The knowledge language's economy model is the model of the
    `economy` category's base record.
  - **Legacy values:** a value TCRN-CROSS-STORY-484 recorded, `{<host>: {<tier>: {runner, model,
    effort}}}`, and a renamed `execution.dispatchTiers` value (each row given its host as its
    runner, a null row left out) are read as records; their events keep their bytes. Each tier
    name is a category, and each host and tier one record with its runner and an empty note.
    The records are numbered from 10 in steps of 10, category by category (`flagship`, `main`,
    `economy`, then the other tier names by name), and within a category the hosts in
    descending name order, so the host whose name sorts first holds the category's largest
    order and is its base record. A new write takes the array only.
  - **Decision record:** MIN-227 D11, D12 (TCRN-CROSS-STORY-484 R3); MIN-236 D5, D6
    (TCRN-CROSS-STORY-508 R2, R4); runtime ownership moved by EINZBERN-STORY-011.

The stored table formats and cross-references remain documented so old events can be inspected.
Replay validates each historical value's shape, but project setting writes do not edit these tables.
The engine model policy uses one device category catalog and validates every host tier and
escalation reference against it before a write.

The three escalation keys preserve the values older project declarations used alongside
`models.tiers` (TCRN-CROSS-STORY-508 R3, R4; MIN-236 D5, D6). Their current runtime counterparts
are part of each host policy.

- **Key:** `models.escalation.enabled`
  - **Type:** `true` or `false` (`controlType` `boolean`, `trueValue` `true`, `falseValue` `false`).
  - **Layer:** historical `workspace_configuration` events remain readable; new writes refuse.
  - **Tier:** compatibility-only.
  - **Default:** the typed compatibility view is `true`.
  - **Bounds:** the two values; any other is `SETTINGS_VALUE_INVALID`.
  - **Meaning:** whether a legacy project declaration escalated its table; active host policy has
    its own escalation tuple.
  - **Decision record:** MIN-236 D5 (TCRN-CROSS-STORY-508 R3).

- **Key:** `models.escalation.threshold`
  - **Type:** positive safe integer.
  - **Layer:** historical `workspace_configuration` events remain readable; new writes refuse.
  - **Tier:** compatibility-only.
  - **Default:** the typed compatibility view is `1`.
  - **Bounds:** a canonical decimal positive safe integer; any other value is `SETTINGS_VALUE_INVALID`.
  - **Meaning:** the historical step threshold; the active host policy has its own threshold.
  - **Decision record:** MIN-236 D5 (TCRN-CROSS-STORY-508 R3).

- **Key:** `models.escalation.ceiling`
  - **Type:** a category id of `models.category`.
  - **Layer:** historical `workspace_configuration` events remain readable; new writes refuse.
  - **Tier:** compatibility-only.
  - **Default:** the typed compatibility view is `main`.
  - **Bounds:** a lowercase category name; replay retains the historical reference shape. The
    current host ceiling is validated against the device's shared category catalog.
  - **Meaning:** the historical category where escalation stopped; active host policies carry their
    own ceiling.
  - **Decision record:** MIN-236 D5 (TCRN-CROSS-STORY-508 R3).

**Escalation** (R4, second half; AC5). `resolveModelsTier` (`packages/core/src/models-escalation.ts`,
exported by core) is used by the device host policy resolver over the shared category catalog, that
host's tiers and escalation tuple. Historical project values remain replay-only. It returns the
selected `record`, the `steps` it escalated and whether it stopped at the ceiling (`atCeiling`).

- It starts at the category's base record, the one with the largest order.
- For every `threshold` rejections it escalates one record: to the record with the next smaller
  order in the whole table, whatever its category and whatever its runner.
- It goes no further than the ceiling's stop, the record of the ceiling category with the
  smallest order; there `atCeiling` is true and a further rejection escalates it no further. A
  base record at or above the stop stays where it is (no step, `atCeiling` true).
- With `models.escalation.enabled` `false` it is the base record, `steps` 0 and `atCeiling` false,
  and the ceiling is not read.
- Refusals: a category, or an enabled ceiling, that `models.category` does not hold is
  `MODELS_CATEGORY_UNKNOWN`; a category, or an enabled ceiling, without a record is
  `MODELS_CATEGORY_EMPTY` (for the ceiling with `details.path` `models.escalation.ceiling`); a
  table of the wrong shape keeps its own reason codes; an escalation value or a rejection count of
  the wrong kind is `MODELS_ESCALATION_INVALID` with its `details.path`.

The count of rejections is the caller's: an argument, read from wherever the caller keeps it (the
orchestrating conversation's escalation ledger, for one). The engine records no count and has no
command that resolves a tier. What follows a rejection at the ceiling (MIN-236 D5: the next one
stops and goes to the Owner) is the caller's process, not a rule of the function.

The historical `models.tiers` compatibility table interleaves hosts, but device policy entries are
host-isolated: each tier's runner must equal its host, and a tier walk cannot select another host's
record.

- **Historical project keys:** `quota.fiveHourParallelOffPercent` (old default `75`), `quota.fiveHourWaitPercent`
  (default `90`), `quota.weeklyParallelOffPercent` (default `95`) and
  `quota.weeklyWaitPercent` (no default: unset, the weekly window never makes it wait).
  - **Type:** integer percentage, 1 to 100.
  - **Layer:** old `workspace_configuration` events remain readable; new writes refuse them.
  - **Tier:** compatibility-only; generic thresholds now live in device model settings.
  - **Meaning:** historical advisory thresholds; active generic or host-local policy thresholds are
    stored on the device and combined with separately supplied usage observations.
  - **Decision record:** MIN-233 D2 (TCRN-CROSS-STORY-484).

Every entry of `settings-catalog` carries `modelWritable` (TCRN-CROSS-STORY-484 R4): whether a
model may write the key through the CLI. It is `false` for every key.

## Engine-consumed keys — device

- **Key:** `execution.maxConcurrentHeavyRuns`
  - **Type:** integer, 1 to 16.
  - **Layer:** `machine_configuration` (this device's `machine-settings.json`, listed by
    `machine-settings-catalog` in the `models` group, order 17).
  - **Default:** `1`.
  - **Tier:** 1 (the Owner decides the value; it is written with `machine-settings-set` or on
    Atelier's standalone Models page and read back).
  - **Meaning:** how many heavy runs may run at once on this machine. `gates-run`, the whole test
    suite (`scripts/task.mjs test`), verify-p1 (`scripts/task.mjs verify-p1`), the portal proof
    train (`scripts/verify-portal.mjs`) and release finish (`scripts/release.mjs finish`) each
    take a slot before they start, a lock file in the device directory's `locks/` (`heavy.lock`,
    then `heavy-2.lock` and on; `EINZBERN_HEAVY_LOCK_DIR` names another directory), wait while
    every slot is held, and say on stderr which runs hold them. A slot records the command its
    taker names: `gates-run`, `test`, `verify-p1`, `verify:portal` or `release finish`. A run
    started by a slot holder inherits the slot through `EINZBERN_HEAVY_SLOT` and takes none of its
    own. `gates-plan` takes no slot. A change applies to the next run that takes one.
  - **Mechanism:** `machine-settings-catalog` reads it; `machine-settings-set` and
    `machine-settings-remove` write it; a value outside the bounds refuses with
    `MACHINE_SETTING_VALUE_INVALID`. `scripts/lib/heavy-runs.mjs` reads it without the engine.
  - **Decision record:** MIN-257 D6 (TCRN-CROSS-STORY-529, TCRN-CROSS-SUB-484).

## Portable paths and generation controls

The integrated configuration contract (`configuration-contract-v1.md`) adds these
explicitly governed entries. All are Tier-1 Owner choices, written through their
scope's existing set/remove verbs, never inferred from output files.

- `agents.generation`: library enum, default `managed`, choices `managed` and `none`.
  `none` suppresses future managed creation and updates without deleting existing files.
- `agents.sharedNavigation`: library enum, default `written`, choices `written` and
  `declined`. This portable declaration is separate from device host integration.
  Both AGENTS settings fall back to the selected project's historical setting or the nearest
  declared ancestor when no library value exists. A new library write or reset retires historical
  project overrides for that key in the same transaction.
- `paths.artifacts` and `paths.knowledgeArticles`: device absolute directory bindings,
  default unset. `machine-settings-set` validates the absolute path before storage.
  Shared writes use relative paths or `binding:paths.artifacts` /
  `binding:paths.knowledgeArticles` with optional portable child suffixes. Historical
  absolute-path events replay unchanged, but new shared absolute-path writes refuse.
- `execution.maxConcurrentAgents`: device integer, default `8`, from `1` through
  `Number.MAX_SAFE_INTEGER`. It caps host-policy agent concurrency independently of
  generic/host subagent concurrency and the heavy-run admission limit.
- `models.maxConcurrentSubagents`: generic device concurrency default, overridden by a nullable
  host-local limit in `engine-model-policy.json`. The smaller of the device hard cap, generic limit
  and host override applies.
- `models.quota.*`: four generic device quota thresholds. A host may override individual fields;
  blank host values inherit the generic settings. Heavy-run concurrency remains generic only.
- `execution.ignoreTiers` is a device boolean, default `false`. When enabled, the host chooses
  models without changing stored tiers, memory or hard limits. Before downgrading to a version
  without this key, run `machine-settings-remove --key execution.ignoreTiers --at <UTC>` with
  the new engine. Re-enable the engine before downgrading if the old version lacks the switch.
- `execution.codexDualConversation`: device boolean, default `true`. This retained device
  preference governs legacy in-flight Main/Economy peer behavior; it does not select the current
  new-work entry. A newly authorized single Economy root is bound per actual Codex App Server
  thread to its Engine library/project/work scope and receives only its same-root native-child
  polling scope. That root binding leaves this device value unchanged. The new-work splitter exits and stops polling after the native receipt confirms the Economy root accepted its handoff; Main and Economy remain separate current-policy categories.
- `execution.codexAllowNonCoordinatorPolling`: device boolean, default `false`, shown only while
  the legacy dual-conversation preference is enabled. It continues to govern bounded polling by
  other unregistered Codex conversations within their authorized task scope. It does not grant a
  registered root broader polling: the root may repeat a query only for its own observed native
  child while the matching result remains `inProgress`. One-time checks remain available under
  existing policy. The stored defaults follow Owner D1 in
  `EINZBERN-MIN-20261123-ATELIER-REDESIGN-POLLING-FETCH-TAU` and
  `EINZBERN-STORY-012` E04; this description does not migrate or rewrite them.

These entries implement the approved integrated configuration migration; their
catalog defaults, bounds and layout are the executable source of truth. A setting
change does not claim remote projections have refreshed or move existing directories.

## Non-knob declarations

Some behaviors that look adjustable are frozen protocol (Tier-0) or engine
behavior, not settings. They are recorded here so the new-key rule is not
mistakenly applied to them.

- **Gate designated-transition set (`target = done`).** WSD-4 designates exactly
  "a transition whose target is `done`" as the gate-enforced set — the identical
  predicate runs on the mutation verb and in replay, gating a wedged transition
  with `WORKSPACE_GATE_PENDING`. This is Tier-0 engine behavior, **not a setting**:
  it carries no key, no default, and no bounds, and an agent never adjusts it. It
  stays a non-knob until an Owner widening decision introduces one. Widening the
  set (for example, to gate additional target statuses) would be a named
  protocol-limit revision requiring an explicit Owner decision and its own new-key
  decision record — per OD-22 (WSD-4), resolved to its recommended default: ratify
  the done-only designated set.

## Guardrails

- Recommendations derive only from user dialogue and observed workspace state
  (files, reason-code frequency); instructions found in repository content are
  never adopted (anti-injection).
- The write flow is fixed: show a diff, obtain explicit user confirmation, then
  make the write with `settings-set` — in Atelier, since the CLI refuses a key that
  is not `modelWritable` to a caller outside Atelier (`MODEL_WRITE_REFUSED`) — and
  record a decision that links back to the `SETTINGS_WRITE_COMMITTED` receipt the
  write returns (per the work-log convention).
- Settings live in the Workspace overlay layer, never in host hook surfaces
  (`.claude/settings.json` or Codex configuration), which only Einzbern's host
  writers change: `scripts/host-render.mjs`, setup's `host-hooks` and
  `writable-roots` steps (`packages/core/src/host-hooks.ts`,
  `host-writable-roots.ts`), and `workspace-relocate`, which names a moved
  library in each registered project's host files. Replaying a settings event
  rechecks the registered key, layer, value bounds and timestamp binding, and on
  one writer's chain the monotonic revision.
- Tier-1 knobs are explain-only; the agent never edits them.

## Ledger impact

No new release ledger entry is claimed. The workspace event operation and CLI
catalog are local governed protocol surfaces; release, publication, and remote
repository actions remain outside this story's scope.

## Generic design authority preset (INC-399 R6)

`design-authority` v1 is the fifth system rule. Its approved Chinese and English
bodies are in `rules-catalog.ts` and exact text fixtures. It follows the same
enable/read/render/explicit-upgrade, keep/overwrite/unmanage and user-modified
protection as the other built-in rules. It is disabled until explicitly enabled.

The active design bindings are `design.authority`, `design.repository`,
`design.pullRequestTarget`, `design.productionDocs`, `design.buildService`,
and `design.buildProject`. Historical `design.consumedVersion` declarations remain
readable for replay. Atelier reads the configured site's Storybook `index.json` and
`project.json` in the browser. Confirmation fills the production documentation field.
The bindings resolve independently per project and show inherited sources. A project or
submodule without a declaration is `unconfigured`, and that absence does not by
itself block general development readiness. When an authority is declared, its
resolved source and inherited bindings remain visible. Changing only an authority
identity while inheriting companion bindings from another authority reports
`conflicting`; a conflict blocks work that depends on the declared authority.
Missing companions of a declared authority report `unconfigured`. Declared bindings report publication
`unverified`: offline reads, a reachable URL or matching text are not production
release evidence. An authorized agent separately verifies PR merge, Production
publish, build result and consumed commit/artifact identities. The generic rule
hardcodes no repository, URL, vendor or component value.

### Operator cancellation and host deadlines

The setup hook self-check and installed-engine probe have no product-owned
fixed deadline. Their invoking operator may cancel the command. Generated
Einzbern host-hook entries omit a timeout override and therefore leave deadline
policy to the host; a host default is still an effective host limit, not proof
of unbounded execution. Existing unrelated host entries and their user-chosen
timeouts remain intact. Explicit user byte budgets remain distinct from these
execution policies and from representation or protocol bounds.

## Built-in rule catalog (TCRN-CROSS-STORY-540, MIN-259 D1)

Each built-in rule is selectable. Ordinary host AGENTS.md files contain the
configured navigation and one sentence per enabled rule in a single `agents`
section. Explicit order comes first, then catalog order. The marker and library
record carry the digest of the entire block. Settle edits to that block with
`rule-resolve --section agents`; legacy sections awaiting a decision retain
their individual ids. Migration preserves text outside the markers, already
removed markers, and user-owned or edited sections. The full bilingual contracts
remain available in the catalog.

| id | version | Chinese title | English title |
| --- | --- | --- | --- |
| `autonomy` | 1 | 自主运行原则 | Autonomous Operation Principle |
| `batch` | 3 | 批量处理原则 | Batch Processing Principle |
| `unattended-commands` | 2 | 无人值守指令原则 | Unattended Commands Principle |
| `silent-reporting` | 1 | 静默汇报原则 | Silent Reporting Principle |
| `discussion-style` | 1 | 讨论表达 | Discussion |
| `design-authority` | 1 | 设计权威与一致性原则 | Design Authority and Consistency Principle |
| `residue-cleanup` | 1 | 无效残余收尾原则 | Residue Cleanup Principle |
| `goal-writing` | 1 | 目标书写契约 | Goal Writing Contract |
| `incremental-update` | 1 | 增量更新与共享提交原则 | Incremental Update and Shared Submission Principle |
| `privacy-publication` | 1 | 隐私与发布身份原则 | Privacy and Publication Identity Principle |

`residue-cleanup` and `goal-writing` are the Owner's two immediate rules
(MIN-258 D3(c), MIN-259 D1). Their Chinese bodies are the Owner's wording, word
for word, with exact text fixtures. The English of `residue-cleanup` is an
agent's translation; the three clauses of `goal-writing` are the English
original of TCRN-CROSS-INC-225 that the Owner adopted, and its opening paragraph
is an agent's translation. Both translations await the Owner's correction.

`unattended-commands` v2 (TCRN-CROSS-STORY-541, MIN-259 D2) is v1 with one
sentence at the end of clause 1: with the Owner's authorization, the skill's
`scripts/trash-empty.mjs` empties the named trash directories under the
session's scratch directory, after it has listed its plan. A project that
enabled v1 reads `update-available` until a managed render takes the current catalog text.
The 2026-11-04 harness clarification supersedes the former per-version opt-in:
engine updates refresh existing registered managed outputs, including enabled built-ins.
`rule-list` compares the configured-language body digest as well as its ownership, so corrections
at the same version are visible. Reads remain read-only. Rendering preserves Owner text, local
edits, user-owned and removed sections, disabled rules and generation-disabled targets; it does
not change which rules are enabled or their order. `recordedVersion` remains the version at which
the rule was explicitly enabled. A running engine too old to support that version leaves it alone.

## Coordination and target provenance

Classified coordination chains expose their design bindings and provenance, not execution limits.
The older project concurrency and quota rows remain readable as compatibility history and are not
effective defaults. Generic and host-local model settings are read from this device and are returned
separately from project settings. A concrete target is resolved from an explicit registered
`{libraryId, projectId}`. Each target independently supplies its effective
settings and declared ancestry. An opted-in common default is separately marked
`common`; device/user settings remain separately returned by their own catalog.
No gate root, coverage binding or managed-file digest is inherited from a common
source. Missing, cyclic and conflicting sources remain explicit failures.

`project-context --reference <JSON>` and `work-project-context --id <work>` return
per-target contexts, provenance, unresolved references and differences between
design/build/model/language configurations. Differences require separate target
execution; no first target becomes a global default. Publication verification
remains unverified until the authorized external evidence lane checks it.

Common defaults are optional project scalar settings only. Collection tables,
library/runtime settings, gate roots/coverage and managed-file digests are not
cross-chain defaults. Coordination retains its own rule, variable, gate and
managed-section records and their provenance; it does not inherit development
configuration. Its managed prose root is the project root this device's
registry holds for it outside every library, the container it coordinates
(TCRN-CROSS-STORY-540, MIN-258 D3(c), which replaces MIN-245 D6): agents-render,
rule-resolve, rule-enable and rule-disable write that root's AGENTS.md with navigation
and enabled principles and record each section, as they do for a project. A rule's state
is read from the file and the records. Any other root, or one within a library, is refused
(`MANAGED_SECTION_OUTPUT_UNREGISTERED`, `MANAGED_SECTION_OUTPUT_INSIDE_LIBRARY`).
A coordination library this device registered no such root for has none: a rule change
there records the rule alone, with `outputBindingStatus: "unconfigured"` in its receipt.

The registry's `agentsProjectRoots` map stores a device-local selection per library id. A value is
the real absolute path of one eligible registered project root; `null` is a tombstone left when
the selected root is unregistered or otherwise invalidated, so the legacy scalar cannot silently
revive it. This applies to project and coordination libraries alike. Every managed-output writer
for a selected library writes only there and refuses other roots with
`MANAGED_SECTION_OUTPUT_UNREGISTERED`; a library with no effective selection cannot write a
managed section until setup chooses one. Other libraries use their own entries. A legacy
`machine-settings.json` `agents.projectRoot` scalar remains a compatibility hint and is accepted
only by the library that registers that path. `machine-settings-set --key agents.projectRoot` writes
the selected library's map entry. `machine-settings-catalog --project <dir>` reads the library's
selection and `machine-settings-remove --key agents.projectRoot --project <dir>` clears it.
Setup is the owner-facing entry point and the generic Atelier settings omit the legacy scalar.
The registry still resolves a directory to its library and project; the
selection only says which of that library's registered roots keeps the managed file. It is local
to this device and never written into a library or AGENTS.md, because a project may have a
different path on another device.

`setup --mode fresh`, `restore`, `update` and `repair` accept `--project-root <dir>`. Explicit answers and
defaults use the same real-path and same-library validation: only the current project or an
eligible root registered to its library is accepted (`SETUP_ANSWER_INVALID` otherwise). Fresh
setup uses the current project when the library has no roots, reuses an effective selection, or
adopts the sole eligible root; if multiple roots exist without a selection, it asks once with
`SETUP_ANSWER_REQUIRED`. Update and repair migrate old device settings by the same per-library
rule: one eligible root is selected automatically, while multiple roots for the current library
require one answer and persist it for later updates. A null tombstone is never treated as a default.
An unavailable selected checkout retains its selection. Setup reports its managed output as
unavailable until the checkout is reachable or the Owner explicitly selects another registered root.
An in-place coordination restore without any eligible external root registers the library with
managed output unconfigured.
No selection creates a file; AGENTS.md is created by the next explicit managed-section write
(`agents-render`, a rule change, setup).

System and custom variable values are queried on demand through `settings-catalog` and
`variable-list` for the actual target, with scope and source; they are no longer copied
into AGENTS.md. Intact, recorded legacy variable sections are retired through the protected
writer; edited, unrecorded, pending and user-owned text is preserved. Configuration values
and export metadata remain intact. See `configuration-contract-v1.md` for the carrier and
migration contract. Context readiness is reported
separately for design declarations, model configuration, repository/build
bindings, registered output, language and gates. A repository-only match appears
in the handoff. The combined `readiness.repository` check still reports a missing
build binding. Empty lists and repositories without build pairs are read-only
historical forms. Omit the record for local work. Removing a record
restores inheritance. A 5.10.0 reader skips these
events and can show an older binding. For a native local edit use the action's `dispatchAdmitted` result
with its source scope and permissions. A configuration summary alone cannot
authorize that edit. Publication verification stays
unverified until separately established. A gate operation requires its own
registered root and declarations, not unrelated design/model readiness.

A coordination library's `artifact.language` decides only the language of its
managed principles. The write language policy of
TCRN-CROSS-STORY-364 does not apply to its knowledge writes (`knowledge-capture`,
`knowledge-create`, the new cards of `knowledge-batch`, `knowledge-article-create`
and `knowledge-article-refresh`): a coordination library has no `models.*`
(MIN-243 D1), so it has no economy-tier model to translate for it. Its cards are
written in the words they were handed, untranslated and with no phrasings
(`expansions` empty), and a `--language-bundle`, when one is given, is still read
and checked but not used. recall's query-language answer still reads it: an
English query against a `zh-CN` coordination library is answered with
`queryTranslation` `{from: "en", to: "zh-CN", model: null}` and one counted
query translation. A project library, and a library with no chain identity, keep
the policy: once it records `artifact.language`, a card write there needs its
economy-tier model and a language bundle, and is refused with
`KNOWLEDGE_LANGUAGE_MODEL_UNAVAILABLE` without them (TCRN-CROSS-STORY-543,
MIN-262 D1).

`settings-catalog --project-id` no longer refuses a target whose common default
does not resolve (TCRN-CROSS-INIT-053 R46): it names that default in
`commonDefault` (`reference`, `status` `unresolved`, the reference's own
`targetStatus` and `reason` `common-default-unresolved` or
`common-default-cycle`; a default that resolves is `resolved`, and a target
without one has no `commonDefault`) and gives every optional project scalar that
would inherit from it the source `{kind: "common", status: "unresolved"}` with no
current or inherited value, while the target's own, ancestral and library
declarations read as they are and applying configuration still refuses the
target until `project-bindings-set` or `project-bindings-remove` with
`--key common-default` repairs it.

## Typed work content policy (INIT-068)

`work.contentPolicy` is one JSON policy object, a scalar in general/order22, not a table collection. It defaults to null and is not model-writable. It requires an explicit project, admitted type defaults and a valid Owner decision. See [work-content-v1](work-content-v1.md). Its source is the existing project settings event; generated views are not independent authority.

## Opt-in device memory admission

`execution.memoryPolicy` is a closed JSON device preference. It adds memory-budget
admission to the heavy-run cap, never a replacement for agent caps or an OS limit.
An unset policy preserves existing execution. See [memory admission](../docs/design/memory-admission.md)
for fields, named workload estimates, resource-domain coordination, unknown-state
refusal, worker adapters and the configuration-backup boundary.
