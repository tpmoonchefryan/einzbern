# Native minimum work content v1

Native structured work content, template binding and acceptance contracts.

`advisory:work-content` is the single native structured source. Its shape is
`schemas/work-content-v1.schema.json`; existing work records, template registry,
admission receipts and required template bindings are reused. `tcrn.template.v2`
selects this content contract. It is not another dispatch receipt. V1 templates,
legacy scope and goal/acceptance/body are read unchanged. Typed records project
those fields on read; independent writes to the mirrors are rejected. Free body
has no heading count, order, four-anchor floor or ten-section requirement.

## Choosing and opening work

Read the live Initiative, its work tree and their acceptance criteria before
opening a record. Use `work-list` to find candidates and `work-show` to check
their actual scope, responsibility and current state.

| Type | Purpose | When to open |
| --- | --- | --- |
| INIT (`Initiative`) | One goal per Initiative. It owns the outcome, scope and overall acceptance. | The outcome needs independent acceptance and no existing Initiative can own it. Record the authorization, scope and observable completion criteria. |
| EPIC (`Epic`) | One group of related tasks that advances the Initiative's goal. | The group has distinct deliverables, interfaces and dependencies that no existing Epic covers. |
| STORY (`Story`) | One small, independently verifiable task within an Epic. | Identify a concrete result, a bounded change or investigation and a way to verify it. Extend a matching live Story when it can deliver that result. |

Split work when one result can pass while another still needs a separate
fix or decision. Keep checks of the same behavior together. Story counts,
worker counts and dispatch rounds need not match.

### Planning parallel work

When splitting work, record four things in the existing work items.

| Planning question | What to record |
| --- | --- |
| What must be available first? | Link genuine predecessors with `blockedBy`. Name the specific output and the evidence that makes it usable. |
| What can proceed together? | Suggest independent tasks, including tasks in other Epics. Treat groups and order as scheduling advice. |
| What could conflict? | Identify shared files, generated outputs, test environments or scarce resources. Indicate which operations need isolation or serialization. |
| When can results be combined? | Identify the inputs and checks required to integrate the work, who merges it and what the merger must retest. |

At [dispatch](batch-execution-v1.md#batch-processing-principle-v3), form Packs
across Epic boundaries as the work permits. Recheck authorization, current
revisions, inputs, actual write scope and capacity. Dispatch independent work
as slots open. Start dependent work as soon as its required outputs are
verified and usable. Neither a suggested group nor an Epic creates a waiting
point. A predecessor may supply a usable candidate before reaching `done`.
The merger tests the combined result. Independent acceptance stays with the
Initiative once all its Epics are implementation-ready.

Complete development repairs in the originating Initiative, including defects
found during integration or acceptance. Record the finding, affected behavior,
reproduction or evidence, and regression criterion on the existing work item
that owns the behavior. Reuse its existing acceptance and revise only the parts
the repair affects. If the repair needs its own implementation and acceptance
boundary, open a defect Story under the appropriate Epic in the same Initiative.
Use an existing Epic for related repairs whenever its delivery boundary fits.
Apply existing authorization and versioning to approved scope
changes, and link terminal history to the live work that carries the repair.

## Minimum content and phases

All four kinds carry goal, sources, scope/constraints, requirements/acceptance and
completion result. Completion is required only for done. `workContentDraft`
returns empty fields, not invented answers. Planned is the draft state; ready is
formal structure, active is execution, done needs actual evidence. Drafts may be
incomplete; missing information remains visible via `workContentMissing` and the
context. Information collection and lease coordination are not implementation.
No new readiness ceremony or universal gate is introduced.

Type details: Initiative has boundary, approvalBasis, allocationPlan; Epic has
deliverables, interfaces, dependencies, childResponsibilities; Story has behavior
and discretion; Subtask has assignedRequirements, deliverables, dependencies,
verificationOwner. Constraints are inherited, not editable suggestions. A defect
is a Story variant adding expected, actual, reproduction, affectedVersion,
fixBoundary and regression. Empty or unknown prose is not proof of sufficiency.

## Requirements, sources and responsibility

Requirements have stable ids and positive content versions. Sources name their
kind, exact locator, content version, extraction state and accurately transcribed
text. Partial/unavailable is allowed to be saved, never silently called complete.
Each formal requirement refers to its sources. Parent allocations name the exact
requirement version, a direct child and implementation or verification role.
Parents with children, Initiatives and Epics report both missing responsibility
allocations as unresolved. Shared requirements and constraints flow to descendants;
local requirements flow only along allocated child branches. Effective references
keep the originating work id. Child notes cannot overwrite the inherited object.

Acceptance has its own stable id/version, requirement reference, scenario, expected
result and method. Evidence names acceptance id/version, requirement id/version,
codeVersion, actual result and locator; kind distinguishes machine,
source-behavior-review and owner-visual. Done requires evidence on the completion
candidate and no unresolved result for that candidate. A bare passed/ok label is
insufficient. Evidence of older versions remains stored history, not proof of a
new meaning. Machine linkage is **not semantic verification**; existing independent
review compares original source, actual behavior and assertions. Source extraction
claims and decision meaning still require that review; the engine cannot certify
their truth merely from a boolean, hash, summary or matching identifier.

## Evidence availability and the decision it gates

For each criterion identify the earliest stage that supplies evidence and the
decision it informs. Use `development`, `release` or `post-release` in
chronological order in `details.evidenceStage` and `details.decisionStage`.
Place checks with different deadlines on existing work that can meet those
deadlines. A lifecycle Initiative can finish after release and retain related
observations in its acceptance. Initiative drafts default to a development
decision. An explicitly staged descendant of an unstaged Initiative shares that
default deadline.

A child and an explicit hard predecessor must supply evidence by the decision
they gate. Complete the candidate checks needed for the release decision, then
record actual downloads, adoption or business events when they occur. For
post-release evidence record `details.observationTrigger`,
`details.verificationOwner` and `details.evidenceRecord`. Keep the source and
acceptance wording. When a later check cannot fit an existing decision
deadline, link the work that owns the later decision to the original record.
Apply the same opening conditions to that work.

Main records independent acceptance before finalizing validated delivery items
to `done` bottom-up. Existing gates, applicable observations and open
descendants still apply. Record an untriggered observation with its actual
condition.

## Initiative acceptance

New Initiative drafts set `details.acceptanceScope` to `initiative`. Each child retains its criteria and implementation allocation. The independent verifier works from the INIT checklist after all Epic implementations are ready. Earlier drafts keep their recorded allocation contract.

Use `work-transition --status pending-validate` for an implemented item, including an Epic with its implementation children ready. Mark the INIT pending when its Epics are ready. The coordinator requests a fresh independent worker with the native action `validation`. Record the independent result and candidate evidence before Main uses `--status validated`. A failed item returns to `active` for repair. Older clients can replay the existing active, blocked and done events with workflow labels. Current show, list and transition commands expose the distinct validation statuses. A historical done stays done.

When a failed hard predecessor prevents every criterion of a pending item, set its existing `blockedBy` relation (dependent → predecessor) and transition to `blocked` in one work batch. Include the concrete cause in `summary` and list every typed criterion ID in `blockedCriteria` (single command: `--blocked-criteria AC1,AC2`). Keep a partially executable item pending and save its available results. When the hard predecessor passes, return the dependent item to pending. If the hard link itself stops applying, record that change and its evidence before unblocking.

## Changes and history

`workContentChangeImpact` derives affected live work and acceptance ids. Changed
requirement text, disposition, sources or constraints require fresh versions;
acceptance method/scenario/expected changes require its new version. Preserve a
removed requirement with disposition/decision rather than erasing its identity.
An approved content change needs `changeDecision`, an existing Owner-decided
`minutes:<id>#Dn` locator. Decision-source locators are resolved in the same project;
a reference proves linkage, not authorization semantics. Title/progress changes
never modify evidence. Terminal content is immutable; create a linked defect or
follow-up instead. Replay does not reapply today's live completeness policy.

## Scoped rollout

`work.contentPolicy` is an explicit project setting using existing settings-set
and readback. JSON shape: `schemaVersion: tcrn.work-content-policy.v1`, `enabledAt`,
`decision`, `scopeWorkIds`, `inFlightWorkIds`, `defaults` (all four kinds, each
`{templateId, templateVersion}`). Defaults must already be admitted v2 templates.
Empty scopeWorkIds selects all new work in that project; otherwise selected roots
and descendants only. New work after enabledAt receives the default binding even
when the caller omits it. Typed content is required, so old-style creation cannot
bypass policy. Explicit in-flight ids adopt content only on a related annotation
or continuation; unrelated metadata updates do not backfill old records. Terminal
history is never migrated. Unenabled projects keep their old writes and reads.
No production setting is changed by this implementation.

Actual old pre-INIT068 3.2.0 was independently observed accepting an enabled-project
new write when it omitted content/binding (CORE-01); explicit v2 refusal did not
protect that path. Therefore old-writer scoped compatibility is **failed**, not
established by this setting or template extension. No global minimum-version lift,
unrelated-project disablement or claim that all devices upgraded is made. The
upgrade-prerequisite amendment/architecture decision remains outside this repair.
Production rollout stays unverified. Existing old 3.1.0 behavior is not verified.

Core lifecycle checks are shared by create, annotate, work-batch and ready/active/
done transitions. Native implementation dispatch consumes the same start check;
legacy dispatch contracts lacking action retain explicit status-based semantics.


## Structural content versions and native change readback

Evidence has an optional `meaningDigest` while drafted or read as old history;
completion requires the exact per-acceptance structural content-version digest.
It covers the acceptance, its effective requirement/source and direct/inherited
binding goal, scope, constraints and type details. Unrelated requirements, title,
summary, progress and free body are excluded. This is a deterministic version link,
not a semantic verification hash. Digest generation retains its existing format and
allocation-derived responsibility order. Completion also accepts the uniquely
reversed role order only when the current acceptance has exactly one effective
requirement reference with precisely implementation and verification responsibilities.
Both digests are recomputed from the same current payload with every other field
unchanged; zero or one responsibility has no alternate digest. The same matching
rule applies to satisfied, failed and unverified evidence, so unresolved results
still block completion. Requirement/acceptance versions and the code candidate
must still match; this equivalence never rewrites stored evidence.
The engine computes an absent digest for newly submitted observations. An explicitly
supplied digest is never overwritten, including when stale or attached to changed
reference/candidate labels. Retained observations without a supplied digest retain
their stored binding; changing meaning does not automatically rebind evidence.
An actual new observation remains subject to independent source/behavior review.

Scope/constraint/type-detail changes list affected live descendants and evidence.
Identity comparisons include additions. Prior approval flags and source rows must
remain as provenance; append a superseding decision rather than erasing approval
to bypass later change protection. Terminal content remains immutable.

Native content annotations persist `advisory:work-content-impact` in the same work
event: prior/current content-write revisions, prior/current structural digests and
the authoritative impact list. It is read-only derived metadata, not another
requirements or acceptance source. Subsequent title/progress changes retain that
last content-change record; its currentRevision denotes the content-write revision.

New current-engine writes evaluate enabledAt against admission-time runtime clock,
not the caller's event timestamp. Existing historical records retain their recorded
timestamps and exemption; a future scheduled policy is inactive until its time.
This current-engine correction does not repair the observed actual old-writer gap.

## Library floor and project content opt-in

The prior actual old-3.2 omitted-binding failure remains a failed v1 requirement;
this amendment does not relabel it passed. `work.contentPolicy` v2 adds `rollout`
with the `tcrn.work-content-rollout-observation.v1` shape exported by
`work-content-templates.ts`. New setter writes of v1 refuse; v1 history reads
unchanged and is not asserted rollout-ready. Production rollout remains unauthorized
by this source change. No capable release V has been assigned here; current candidate
and observed old binary both report 3.2.0, so readiness cannot distinguish them by a
version floor. The factual unsupported 3.2.0 baseline cannot be omitted by a caller's
inventory. A higher number is not itself evidence of capability.

The existing library `engine.requiredVersion` setter is the only floor transport
used here. Its replay check runs after event materialization and before returning
an effective state, including fresh append preparation. The existing library
manifest `minEngineVersion` check runs in openLibrary before cache/append handling.
Readiness observes both, reports their maximum as effectiveFloor, and does not
require their values to be equal or rewrite the manifest. A synthetic future floor
also excludes the current candidate: that mechanism test is not actual V acceptance.
Unenabled projects keep legacy content rules but share the library access floor.

Rollout observations contain actual delivery/version/build evidence, an explicitly
complete writer/entry inventory, upgrade evidence and separate old-entry restriction
evidence, old-writer refusal plus no-effective-state-change evidence, and manifest
inspection evidence. Unknown writers, unresolved offline copies/direct sync, missing
observations or stale accepted boundaries keep enablement not ready. These are
structural evidence links, not authentication or proof that unseen writers do not
exist. Actual observation validity and inventory completeness still need independent
review; no platform control is fabricated.

The native setter refreshes the current library, checks the proposal against the
actual running FRAMEWORK_VERSION, manifest observation and current pre-enable
head/vector under its append planning/revalidation path. That exact accepted boundary
is stored in the native policy event, not inferred from caller-created timestamps.
V2 future activation requires a fresh boundary at the activation instant; a preview
is not a future permit. Existing v1 future-policy history remains unchanged.

Final native library reads additionally audit post-boundary stream sequences. An
unknown/below-capable post-boundary writer, or scoped post-boundary creation lacking
canonical content, refuses the effective candidate with WORK_CONTENT_BOUNDARY_CONFLICT.
Timestamps never grandfather such increments. The raw events are retained: diagnostics
require preserving the increment/conflict evidence, refreshing and semantically
reapplying on a clean accepted baseline through supported engine paths before shared
submission. No event is silently rewritten/discarded and this is not a cross-device
lock. A stream's recorded version is evidence, not authenticated execution provenance.

Removing a project policy does not alter the library floor. Historical v2 policy
boundaries retain the writer-version audit even after opt-out; scoped content checks
apply to enabled projects. Removing/lowering engine.requiredVersion below a historical
v2 capable requirement refuses with WORK_CONTENT_FLOOR_DOWNGRADE_UNVERIFIED; actual
new-data downgrade compatibility needs separate verification and authorization.
Actual capable-release, full host/writer/offline-copy and late-delta production
acceptance remain pending until suitable genuine artifacts and observations exist.

CORE07 correction: an explicitly supplied evidence.meaningDigest is preserved,
including reintroduced evidence or changed candidate/reference labels; it is never
automatically replaced with the current binding. An absent digest on a genuinely
new observation may be derived. Reusing a stable locator/result is not forbidden.

## Implementation queue reconciliation

An empty `execution-batch-plan` result directs Main to `execution-queue-reconcile --workspace <library> --scope <grants.json> [--assessments <observations.json>]`. Keep the scope with the original authorization. Supply every implementation grant still owned by Main. A numbered decision expands to all directly linked Initiatives. An explicit user or host grant can bind an Initiative by stable ID and source reference. Run once per authorized library and combine the results before ending. An active Initiative outside those grants confers no permission.

```json
{"decisions":["minutes:0123456789abcdef01234567#D1"]}
```

Alternatively supply `{"initiatives":[{"id":"work:0123456789abcdef01234567","authority":"<original Owner message reference>"}]}`. The command reads complete work trees from the live library. Its first read can omit assessments. Inspect each outstanding scope, candidate and actual prior result. Existing typed verification allocations go to INIT acceptance. An older summary containing “Pending Validate” is a reason to inspect the implementation evidence. Only full coverage of the applicable work justifies an `implemented` finding. Identify the uncovered scope separately after a partial delivery. Existing independent results may be reused on equivalent inputs.

```json
{
  "items": [
    {"workId":"work:111111111111111111111111","revision":3,"finding":"implemented","reason":"Both applicable interfaces exercised on candidate abc123","evidence":"report.md#interfaces"},
    {"workId":"work:222222222222222222222222","revision":2,"finding":"condition-not-triggered","basis":"AC01 applies after public release","reason":"Release has not occurred","evidence":"release-observation.json","resumeWhen":"An authorized release is published"},
    {"workId":"work:333333333333333333333333","revision":4,"finding":"blocked","reason":"The required receiver is offline and local work is complete","evidence":"receiver-readback.json","resumeWhen":"The named receiver is reachable"}
  ],
  "execution":{"scopeDigest":"<inventory scopeDigest>","observedAt":"<UTC receipt time>","evidence":"current-native-roster-and-inbox.json","inFlight":[],"unreceived":[]}
}
```

A `ready` finding identifies an actionable implementation remainder. An `in-flight` finding identifies its existing attempt. Every finding names the current work revision, reviewed scope and actual evidence. Reconcile stale rows individually. Check all applicable work in a parent and its children. When a source condition covers only part of a work item, carry out the applicable remainder. For a wholly dormant Story or Subtask the proposed batch records its criterion, observation and trigger. Its original workflow state and evidence remain accessible. Each implementation child must be accounted for before the parent can be marked dormant. A new revision invalidates the observation. When a trigger occurs the next review removes the marker and returns the work to scheduling. An implementation blocker is a scheduling finding. Formal validation `blocked` retains the failed-hard-predecessor contract.

Apply nonempty `batch` output through the existing `work-batch` command with the actual actor, then read back and run reconciliation on the new revisions. The batch uses optimistic revision checks and writes atomically. The audit itself makes no changes. Main dispatches ready packages through the existing coordinator and resumes the same audit after new receipts. `canStop` requires the current scope digest and a host observation taken after its latest work update, accounting for attempts and undelivered results, a complete authorized inventory, and either terminal Initiatives or evidence that every remaining applicable route is blocked. Pending implementation roll-ups and available INIT validation are work to do. Record genuine release conditions for the Owner and resume when they occur.

### Reading and closing accepted work

Use work-show or work-list for a read-only status and revision. The queue
projects the same status and closureReady flag. A validated item stays open,
even when an older event stores done with a validation marker. A true flag
means the library's business checks passed at that revision. It grants no
authority and makes no claim about device checks or a successful write.

When the existing grant covers closure, take ready-to-close rows bottom-up.
Verify the candidate, required evidence, gates and lease. Use work-transition
to done with the observed expected revision (or equivalent work-batch members).
Read back the same IDs and revisions with work-show after each level. Continue
with each newly eligible parent without seeking the same approval again.
On conflict or uncertain delivery, reconcile the receipt and current record
before retrying. Report only observed results, remaining work, who owns it
and any specific decision needed. Reserve “closed” for confirmed done.
Keep ordinary answers free of work reports.

### Project reminders

At project entry or a related handoff, an enabled controller can reuse the
current authorized queue and roster. Skip the call entirely when disabled.
Pass the following additional field in assessments to execution-queue-reconcile
for a read-only reminder result. Reconciliation does not register a hook.

```json
{"reminder":{"enabled":true,"event":"project-entry","projectId":"<current project>","seen":[],"ownerDecisions":[]}}
```

Use only grants for this project. Supply the fresh execution observation above,
including unreceived results. A handoff uses event "handoff". Only include
work IDs in ownerDecisions for evidenced blocked findings requiring an Owner
decision, with the specific question in resumeWhen. Keep model actions internal. Each action group gives a count and one work ID. Consult the queue for the complete group.
Retain delivered keys per project in the controller and pass them back in seen
at the next event. Never infer permission to resume from a reminder. Reassess
changed conditions before issuing a fresh finding. A disabled reminder returns
before loading the scope or library.

For an already registered Codex single root, the responsible controller runs
`execution-codex-reminder-arm --workspace <library> --scope <grants.json> --assessments <observations.json>`
in that thread. Use the same current `items` and `execution` as reconciliation
and add this field instead of `reminder`.

```json
{"codexReminder":{"enabled":true,"projectId":"<Engine project ID>","nativeProjectId":null,"ownerDecisions":[]}}
```

Supply the exact native project ID from registration, or null when registration
used cwd. The device retains only an actionable observation for the work bound
to this thread. No worker, grant, closure or Owner decision is inferred from a
hook. An empty `next` means no delivery is pending. Unknown bindings fail closed.
To remove the observation, pass only `--assessments` with
`{"codexReminder":{"enabled":false}}`.

SessionStart, UserPromptSubmit and a matching successful thread send or completed
native wait can consume the observation. The registry must match the library
and Engine project. The hook rechecks live session identity, authorization,
work revisions, leases and queue eligibility before adding internal context.
A new worker attempt invalidates the saved roster. Refresh observations after
execution or state changes. Delivery keys survive process restarts and are
reserved before stdout to avoid repeating an uncertain delivery. A reservation
alone does not prove receipt. Only the original responsible workflow may close
a validated item after checking its authorization and current closureReady.
Read back the final status with work-show. Cancelled, pending validation and
unavailable states never count as done.
