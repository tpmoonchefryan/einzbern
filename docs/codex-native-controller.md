<!-- SPDX-License-Identifier: Apache-2.0 -->
# Codex execution choices and native coordination

## Current contract and scope

Confirming the work scope leaves the current conversation in charge. It may
complete the work itself or dispatch bounded tasks as needed. Neither a saved
model tier nor the legacy peer settings select a new conversation.

With `execution.ignoreTiers` enabled, use the host's supported selection for
native dispatch. Otherwise configured tiers remain available. For a user-pinned
model, set `selection` and `hardLimits.exactSelection` to the same value.
Honor authorization, work scope, capacity and hard limits for every
[native dispatch](../specs/host-fallback-v1.md).
Continue existing handoffs using their original bindings and receipts.

## Explicit Economy root

Use this path only when the user explicitly selects one **Codex** Economy
root for this project and work scope. It requires the Economy tier. Resolve
conflicting choices before startup. Include the project identity and exact
work ID/revision in the root's initial context and every dispatch request.
An unbound or out-of-scope request stops before the native call.

The planning conversation obtains the root's native handoff receipt. Once the
receipt confirms acceptance of the binding, the planning conversation exits
and stops polling. The Economy root owns continuation, native result handling
and independent INIT acceptance. Resolve Economy and each bounded Main child
separately from current policy. The first child cannot set the root model.

Engine identity is `{libraryId, projectId, workId, workRevision}` and is
separate from Codex App Server `projectId`. Resolve native project selection from
the raw `project/list` response for the selected cwd: use the unique registered
project whose root matches that cwd; if no registered project matches, leave
`thread/start.params.projectId` null or omitted. More than one matching project is
ambiguous and stops startup. Never copy an Engine ID into native `projectId` or
create an App Server project to stand in for an Engine project. After a successful
Engine `dispatch` preparation, register the exact returned root thread ID with
`execution-host-prepare --codex-single-root true`. The receipt retains the selected
native project ID (or null), raw startup evidence, separate Engine binding, and
normal-creation Economy policy plus actual host model readback. The Engine library
path can differ from the Codex project cwd.

### Filling slots for an explicit Economy root

On handoff, a worker return or failure, failed preparation, batch end and
stage close, reconcile the authorized implementation queue against live Pack
rows and native attempts. Do this before waiting or reporting. Include ready
work from other authorized batches only when their release conditions hold.
Preserve every earlier receipt. An empty local list calls for reviewing the
authorized initiatives, dependencies and conditions, including old work.

1. Run `execution-batch-plan --from-file queue.json` with `economyRoot: true`,
   availableCandidates, occupiedWrites, freeSlots and packages. Count only
   genuinely free slots within project, device, host and Pack limits, including
   reservations for unknown starts. Use stable package IDs, repository-qualified
   writes, explicit authorization and required inputs. Include a package's
   `prior: null` only for a first start. Otherwise supply its latest
   `prior: {attemptId, outcome, evidence}` from the retained observations.
   For preparation failures use the application attempt ID. Use running,
   unknown, returned, failed or preparation-failed as observed. Use retry-ready
   only after confirming non-execution or terminal failure and resolving the
   cause under current authority. Keep the failed attempt and assign a fresh
   attempt ID. Reconcile unknown calls by identity before retrying.
2. For prepare-and-dispatch, recheck each selected row against current sources,
   prerequisites, writable roots, category and hard limits. Freeze compatible
   rows in Pack order. Use execution-host-prepare for each worker. A prepared
   attempt grants no extra permission and occupies no native slot. Invoke the
   actual native tool for each admitted attempt and retain its arguments,
   attempt ID, native identity, time and raw result. Record a gap and replan
   immediately when preparation fails or a slot becomes free.
3. Record waiting reasons. For reconcile-attempts consume native notifications
   and reconcile unresolved identities. Stop polling between events. Do not
   infer success from a returned worker. Check results, have the merger test
   affected interfaces and dispatch independent INIT validation once every
   Epic is ready. Preserve original identities on rollback.

### Safe root creation and first turn

Reuse a prior root choice only for the same Engine project and authorized work
scope. Before startup, query the actual App Server `project/list` for the chosen
cwd. Select the exact ID when one registered project has a root equal to that
cwd. If the registry is empty or contains only projects for other roots, keep
`thread/start.params.projectId` null or omitted and bind by the actual cwd. More
than one matching project is ambiguous and stops startup. A registered project's
ID, matching cwd root, start request, and start/readback project ID must agree.
The current Code Desktop case has an empty App Server registry, so its native
project ID stays null; this is a property of that observed startup, not a general
requirement. Never copy an Engine library/project ID into native `projectId` or
create an App Server project to represent the Engine workspace.

Retain the unmodified `project/list` and exact `thread/start` request/response;
the host may omit the JSON-RPC version member, and any supplied version must be
`2.0`. The start request uses the selected cwd and the native project selection
above. If a same-thread `thread/read` is needed to recover cwd, retain its
unmodified request and response too; its project ID must agree with the selected
native project ID. Retain the normal-creation `execution-policy-resolve` result
for Economy separately from the actual model/effort/service tier returned by
`thread/start`; do not infer the root's category from its first task, which may
be a bounded Main decision. The per-root scope record binds this host evidence
to the separately authorized Engine project/work only after a successful Engine
`dispatch` preparation.

If `thread/start` may have succeeded but its response is missing, malformed or
uncertain, reconcile with supported `thread/list` and `thread/read` before any
further action. If the root identity remains unknown, stop; never send another
`thread/start` to guess or replace it. For the first `turn/start`, use one fixed,
unique `clientUserMessageId`. If its result is uncertain, reconcile the same
thread and message ID through supported native readback before considering a
retry; do not issue a second turn with a new identity while the first may have
been accepted.

That Economy root is the sole implementation coordinator and remains responsible
through acceptance. It implements the work, dispatches bounded workers, performs
supported bounded waits, reads and records native results, reconciles outstanding
attempts after interruption before continuing, integrates completed work and
directs independent INIT acceptance. A wait, notification, report or test result
does not substitute for a raw native terminal result tied to the exact attempt.
The root may dispatch one bounded Main-category child for a real technical
decision; there is no standing Main/Economy peer pair or keepalive requirement
for new work.

Resolve Economy through the current device Codex policy. A configured model,
effort or service tier is requested intent, not proof of the host's actual
selection; report actual values only when native host readback supplies them.
For a newly created root, retain the raw `thread/start` request and response.
Correlate the response ID with the active root's actual thread ID and compare
its cwd with the execution cwd. If the response omits cwd, retain a correlated
same-thread `thread/read` request and response with the actual cwd. The process
cwd must match that actual root cwd. Keep it separate from the per-assignment
worker `writableRoots`, which continue to bound only the worker preparation.
A request alone does not prove thread creation. The effective Full Access gate
below is a legacy peer-start requirement; it does not cause an App Server
project to be created.

Every worker dispatch still uses the target's current handoff and preserves the
authorization, source-scope, configured-policy and actual-capacity checks. Keep
the live Pack assignment and frozen capacity gate whenever it applies. Retain
the raw native spawn, wait, read, cancellation and terminal returns; record the
real native tool and local-attempt association instead of rebuilding success
from a plan or status label. A confirmed terminal result releases occupancy;
pending, cancelled-without-terminal and unknown results remain unresolved.

Use the owning App Server JSON-RPC `initialize` and `hooks/list` for `$PWD`;
supply a fresh project-bound `--codex-admission` from the raw result. SHA-256
hash the returned hook `sourcePath` and current user config. Require `ok=true` and `hooks-present.detail.codexGuard.ready`; reobserve within five minutes. This
admission covers the observed hook/config bytes and does not replace work
authorization, source scope, Pack binding, policy or capacity.
Claude Code, DSH, Devin and OpenCode keep their existing native paths. Dot policy and
generic collection/conference behavior are unchanged.

## Legacy peer recovery for existing in-flight work

The following peer-specific startup, wait, report and receipt procedures apply
only when continuing an already-started Main/Economy run with its own matching
native receipts. They do not establish a required startup mode for new work.

## Economy startup and effective permission gate

This gate applies only when continuing an existing in-flight Main/Economy peer
run.

Create the independent Economy conversation through the selected Codex host's
currently supported native entry point, requesting Full Access on that new
conversation. Retain the exact creation arguments and raw host response, and
bind the returned conversation ID and effective permission observation to the
same coordinator identity. A request for Full Access alone is not evidence that
the host granted it. Never change the current Main conversation's permission,
global configuration, approval policy, hooks or installation to satisfy this
gate.

For the local Codex App Server schema at version `0.171.0`, `thread/start`
accepts `sandbox: "danger-full-access"`. Its successful response contains both
`thread.id` and sibling `sandbox.type`; `dangerFullAccess` is the effective
Full Access value, while `workspaceWrite` is restricted. Accept the observation
only when the response's `thread.id` is the exact new conversation ID being
enrolled. `thread/read` at this version returns thread metadata but no sandbox
permission, so it cannot independently establish Full Access. If a supported
host wrapper returns only the ID, strips the sandbox observation, or exposes a
different schema without a verified same-ID permission readback, record the
effective permission as unknown. Do not infer it from requested arguments,
defaults, another conversation, or a prior observation.

The first worker admission uses
`execution-host-prepare --codex-peer-worker true --codex-startup-evidence <file>`.
That file retains `{conversationId, sourceRef, raw, conversationPointer}` from
the actual `thread/start` response. For this schema, the identity pointer must
be `/result/thread/id` with permission at `/result/sandbox/type`, or the direct
result pair `/thread/id` and `/sandbox/type`. Preparation compares the returned
ID with the actual native session ID resolved from `CODEX_THREAD_ID` or
`CODEX_SESSION_ID` and accepts only `dangerFullAccess`. `workspaceWrite` is
blocked as restricted; a missing, unrecognized, or mismatched field is unknown
and leaves preparation unready.
The coordinator manifest repeats this same receipt, so peer-record cannot
activate a role from a requested permission or a different conversation. A
batch-marked first report requires that active role, whose receipt is read and
validated before handoff preparation. The order is thread start, same-ID
permission readback, first worker preparation, complete worker receipt, role
enrollment, then first handoff readiness. Preparation itself invokes neither a
native handoff nor a worker dispatch.

The first handoff to Main and the first worker dispatch are ready only after the
new Economy ID is correlated with effective `dangerFullAccess`. A host refusal
remains denied with its raw response; an explicit restricted result is blocked;
missing, mismatched, or unrecognized permission evidence is unknown. In all
three cases, retain the reason and stop this candidate's initial handoff and
dispatch before either native operation. Do not retry through another
conversation or method, or modify an existing permission to manufacture a
success. Keep the host's approval policy as returned. Do not add a
`sandboxPolicy` override to the first `turn/start` handoff; it could change the
new conversation's effective permission after startup. Ordinary cross-
conversation delivery continues to send only the target, body and any
deduplication identifier supported by that entry point.

### Legacy peer batch identity, waiting and recovery

This is an orchestration contract over supported host operations, not a new RPC,
daemon or private session database. No particular transport method or exported
controller API is required by this document. Preserve these facts in ordinary
owned run evidence and reconcile them with actual native receipts:

1. Before dispatch, freeze batchId, application attempt, the two independent
   conversation identities, package/member scope and policy origin. Bind worker
   agentId/attempt to real dispatch receipts; names, markers and self-reports are
   not authorization. Native turn IDs do not replace application attempts.
2. Main groups work from the actual source paths, dependencies and ready inputs.
   Shared write paths and dependent tasks stay in one package and run in a stated
   order. Each independent ready package gets its own fresh native worker. When
   capacity permits, dispatch the ready workers before waiting for the first
   result; record missing inputs or unavailable slots with their actual cause.
   Freeze the source path set and package order in the batch evidence.
3. Enforce worker caps, device/project limits and actual available host capacity.
   There is no collector exemption or reserved collection slot. Reduce parallelism
   or split a stage when necessary; never count a missing usage observation as
   spare capacity or bypass a refusal.
4. The coordinator uses supported bounded waits, respecting wait limits, deadline,
   failure budget, no-progress boundary and user interruption. Read exact members'
   raw status/results. Preserve completed, failed, cancelled_confirmed, pending
   and unknown. Stale/future observations, query failures, identity drift and
   wrong batch/attempt cannot establish completion or cancellation.
5. Deduplicate observations and delivery within batch/attempt. Once all members
   are confirmed terminal, send one batch report containing results, evidence and
   failures through the supported independent-conversation channel. Completion of
   every worker is not success of every package. Keep delivery state separate from
   execution, acceptance and resource release.
6. On interruption/restart, reconcile existing dispatch and native state before
   any action. Reuse the same logical batch/attempt evidence; do not respawn a
   worker because a local acknowledgement is missing. Confirmed delivered reports
   are not replayed. Unknown delivery is queried, never blindly resent or treated
   as permission for the next batch. Late results stay attached to their original
   attempt and cannot advance a replacement batch. Ended workers are not revived.
7. Deadline, pause/cancel, permission/safety refusal, budget exhaustion, no progress
   and missing capability produce explicit exceptional facts and outstanding
   ownership, not fabricated success or cancellation. Stop only dependent work.
   There is no collector fallback, Stop-to-block loop or helper keepalive.

Main names the existing acceptance work item, exact candidate and start point in
the handoff. After implementation is integrated and the acceptance stage is
authorized, Economy dispatches a fresh Main-tier reviewer who did not implement
the candidate. For a small round, that reviewer runs the required checks, makes
the acceptance judgment and records lessons in one native final report. Main
decides whether to close or return the work; implementation receipts and fixtures
do not substitute for that independent result.

Main resumes for the delivered batch decision and, where authorized, hands off the
next batch. A missing or uncertain host result remains uncertain; source code and
local evidence files do not manufacture native delivery or released resources.

A final reply in the coordinator's own conversation is not a send to main. Use
the supported cross-conversation tool under the existing delivery authorization,
and retain its actual return. Do not label a report delivered merely because its
text says that it was returned. When delivery is unavailable or uncertain, retain
that fact without making main poll to keep itself alive.

The existing `execution-codex-peer-record` enrolls the validated coordinator in
`device:codex-peer-roles/`, separately from disposable per-turn observations.
Its anchor and validated receipt survive new turns, summaries, terminal batches,
engine switches and client restart. Known enrollment with missing, unreadable,
malformed or mismatched material is a visible recovery failure. PreToolUse denies
its dependent create/fork/spawn calls until recovery. Ordinary unbound chats remain
subject to their normal authorization. Total removal of engine and every anchor
cannot be distinguished from a never-enrolled installation by a standalone hook.

Before the first spawn, prepare pending native workers with
`execution-host-prepare --codex-peer-worker true --codex-admission <observation>`
in the actual coordinator session, then record the frozen manifest and pending
records. This validates the first batch before workers execute. Subsequent worker
preparation automatically resolves the enrolled native session; caller-supplied
sessionRef must match it. Use the actual tool name and returned worker ID pointer;
do not fabricate parentId or model metadata absent from the native return.

PreToolUse denies an active coordinator's independent create/fork before MCP
execution, including native inner calls in code mode. It checks tool identities,
never JavaScript or shell text. The stable launcher applies this check even outside
a registered project cwd, without loading an unrelated library. It does not spawn,
call a provider, grant permission or send messages.

Stop supplies one reminder to follow this delivery procedure when a coordinator
ends with an eligible terminal batch and no delivery attempt. Repeated Stop or an
uncertain attempt ends normally. The reminder does not send a message, create
authorization, wait for pending workers or revive the retired collector loop.

### Legacy peer reports, settings and query exit

An ordinary `send_message_to_thread` report sends only `threadId`, optional
`hostId` and `prompt`. An App Server `turn/start` report sends `threadId` and one
text entry in `input`, with the schema's optional `clientUserMessageId` for
deduplication. Preflight each entry against its bound Main, text body and supported
argument set before sending. Any `model`, `thinking`, `effort`, `serviceTier` or
`serviceTierForTurn` property is rejected by presence, even when its value matches
the recipient. Before invoking `codex-rpc.mjs turn/start`, use the existing
`execution-host-prepare` path with tool name `turn/start`, the actual coordinator
session and the exact arguments, then pass only those prepared arguments to the
RPC. Do not forward sender settings through either path. Sender task selection
remains preparation metadata and does not set recipient settings. New ordinary
delivery records reject the same five fields; historical receipt normalization
retains the original meaning of stored evidence.

An unmarked message to another conversation retains its existing recipient
semantics. A settings adjustment is a separate native attempt that follows the
existing explicit authorization flow; it does not create an exception for an
ordinary report. Worker model routing remains a separate dispatch choice.

An explicitly authorized settings adjustment is a separate native attempt, not a
final batch delivery. Machine-assemble an optional engine-only
`--codex-settings-intent <file>` for `execution-host-prepare`. Its closed object
contains `decidedIn` (one existing Owner decision), `basis` (the caller's actual
scope assessment), and, for a temporary target not named in that decision,
`targetSource: {toolName, response}` containing the matching original independent
create/fork return. The current decision must be valid and Owner-decided. A named
target uses the existing write-authorization verifier; class authorization retains
its actual native test-target source. Neither a prompt marker nor an ordinary
receipt or `covered` report grants this correlation. The caller remains
responsible for the decision's natural-language scope.

The CLI saves a private association to the actual session, complete native
arguments digest, work/revision, attempt and current decision source; it adds no MCP or v1
request/record fields. The enrolled coordinator's PreToolUse checks the exact
recipient/host/settings and rereads the work revision/status and decision validity
before execution. The
association is current for five minutes and records that native attempt as
attempted before the side effect. A successful native PostToolUse marks its
outcome; an unknown outcome cannot be overwritten by another preparation.
Reconcile unknown settings through public `thread/read` and retain
`reconciliation: {attemptId, toolName: "thread/read", response}` in a subsequent
intent. Its readback must match the previous target's requested model/effort.
This reconciles an attempt; it does not consume or exhaust the Owner's existing
authorization. Prepare any further covered adjustment from the actual current
state and record it separately. Unbound ordinary chats gain no global model ban.

#### Legacy peer conversation polling

`execution.codexDualConversation` and
`execution.codexAllowNonCoordinatorPolling` are device-local controls for
recovering already-started legacy peer runs only. They do not select or enable
the new single-root workflow. For an existing peer run, the first setting
defaults to `true`; turning it off returns to Main coordinating its own
confirmed native workers and does not enroll an Economy peer. The polling
control appears only while that legacy peer mode is on and defaults to `false`.

Without the polling setting, an enrolled coordinator may continue bounded
queries for confirmed native children whose returned latest turn is still in
progress. Other conversations may make one status check after a user request or
new event, then wait for a result. Setting
`execution.codexAllowNonCoordinatorPolling` to `true` permits other Codex
conversations to continue bounded polling within their authorized task scope.
Changing targets, cursors or tool names does not start a new loop. A wait for
change retains its one-time wait behavior; a zero-timeout wait is a one-time
status check. A new actual UserPromptSubmit or a newly observed native worker
event opens one new check.

The same gate covers structured `read_thread`, `wait_threads`, recent thread
lists and native worker roster reads. An opaque shell command does not expose its
inner RPCs to the hook; its caller must read
`execution-codex-polling-policy` and follow the returned scope before each poll.
Unreadable settings or known damaged coordinator state deny continuation. Native
spawn or SubagentStart evidence supplies child identity; model/category/title or
old cache does not. PostToolUse feedback and stopping the whole model turn are
separate host facts. See `specs/engine-hook-events-v2.md`; actual Desktop
consumption needs its own native execution counts and version evidence.

The coordinator batch entry remains available through
`execution-codex-batch-arm`, `execution-codex-batch-prepare`,
`execution-codex-batch-adopt`, `execution-codex-batch-observe` and
`execution-codex-batch-status`. These commands use retained native peer receipts
and a device-local ledger. `prepare` freezes the selected worker inputs but does
not dispatch them. A registered coordinator's observe command or hook can make
bounded native reads and, after the receipt confirms every member terminal,
deliver one report to Main under the existing authorization. An unknown delivery
is retained for reconciliation and is never blindly resent.

### Legacy peer batch receipt commands

The coordinator records native preparation/response history through the existing
`execution-host-prepare`, `execution-host-record` and `execution-host-evidence`
commands. For batch recovery, use:

`execution-codex-peer-record --workspace <library> --manifest <manifest.json> --records <native-records.json> --capacity <capacity.json> [--delivery <delivery.json>] [--prior <latest-receipt.json>] --output <new-private-file>`

The manifest is `tcrn.codex-peer-manifest.v1`, with explicit `host: "codex"`,
`batchId`, `attemptId`, current `workId`/`workRevision`, and device `policyDigest`.
Its `main` and `coordinator` each contain the actual `conversationId`, native
identity `sourceRef`, original `raw` response and `conversationPointer` into that
response. The pointed identities must match their declarations and must differ. Fixed `members` contain their actual
preparation `attemptId`, `workId`, `workRevision`, and observed `conversationId`
(or null while unknown). `records` is an array of retained
`tcrn.host-native-record.v1` worker records, not invented status summaries.
New v2 receipts require scoped native spawn preparations bound to the manifest's
coordinator. Associated worker identities require the original spawn return;
distinct wait/status tools retain their actual names and attempt association.
Legacy v1 receipts replay with their original historical semantics and remain
unguarded history. They cannot enroll roles or resume into new guarded batches.
`capacity` contains the observed nonnegative `active` count (null when unknown)
and positive `limit`; it is an observation, not an exemption or a scheduler.

The CLI reads current work revisions and device model policy itself, then captures
`observationCutoff` directly from its real clock (no input timestamp or override
flag). Every retained worker/delivery event and preparation request time must be
at or before this cutoff, compared at strict timestamp precision; preparation
evaluation and reported selection/usage observation times are checked too. Future evidence
is refused into a separate invalid artifact retaining the raw inputs and prior;
it cannot establish completion or release responsibility. Keep the last valid
receipt. Resume captures a fresh cutoff and refuses clock rollback below the prior
cutoff; reconcile the clock/input instead of discarding history. This is a local
observation bound, not provider clock synchronization or authentication. Its
`tcrn.codex-peer-batch.v2` output includes requested main/economy model intent,
readiness, outstanding occupancy, blocked reasons and report eligibility. These
are recomputed from evidence; no supplied field can declare successful execution.
The output is a new private file using the existing dispatch-artifact writer,
outside device/authoritative library roots. Resume with the retained latest
`--prior`; immutable membership, policy/work drift and native conflicts prevent
silently treating a changed batch as its predecessor.

A report attempt is retained with `--delivery`: its existing host-native `record`,
`recipientPointer` and `correlationPointer` into the actual send arguments,
`batchId` and `batchAttemptId`. The native preparation must have action
`coordination`; tool names remain host-defined. The pointed recipient must match
main. The correlation pointer addresses an ordinary text argument (for example
`/message` or `/prompt`), whose first line must be exactly:

```text
Einzbern-Codex-Peer-Manifest-SHA256: <lowercase canonical manifest SHA256>
```

Include the terminating LF, then the readable batch result. The normal
`execution-codex-peer-record` output supplies `reportPrefix` for machine assembly
before native send preparation; it is not a send permit. The equivalent core
helper is `codexPeerReportPrefix(manifest)` using `canonicalSha256(manifest)`.
Machine-assemble the text and pointers from the actual supported tool arguments;
do not ask users to hand-fill evidence JSON or add invented metadata fields to a
host tool. The digest binds the entire immutable manifest, including batch and
application attempt, peers, members, work revision and policy. It is **correlation
only**, never authority, enrollment or proof of provider authenticity. A marker
elsewhere in the body, an old batch marker or a wrapper relabel is not a match.
Keep the original prepared send arguments and native response unchanged.

For a coordinator's native `send_message_to_thread` report, optional preparation
and actual PreToolUse both resolve the current native session's validated durable
role. A line beginning the existing marker above identifies a batch report: its
exact prefix must be first and match the current role receipt's manifest. Prepare
also checks that the request work/revision and library belong to that manifest.
Use `role.receipt.manifest.main.conversationId` as `threadId`; obtain `hostId` from
the native object containing the main identity at its `conversationPointer`
(the native omitted-host default is `local`). A self-recipient, other main or wrong
host is rejected before sending, with the expected main and its source reference.
Correct the arguments explicitly; the engine never silently redirects a message.

Model category, worker instructions and `agent_id` do not change the coordinator's
role or main. Workers still return with native final. Missing or damaged known role
material blocks the dependent marked report until existing governed recovery;
new turns and cleared turn cache do not replace the durable binding. An old,
misplaced or incorrectly terminated marker cannot stand for the current batch.
Ordinary separately authorized messages without a marker keep their existing
recipient semantics, including self or another conversation. Main's handoff,
authorized settings attempts, historical receipts and other hosts retain their
existing contracts. The marker and recipient check grant no message authority.

A worker releases batch occupancy and counts toward `allTerminal` only when its
native terminal evidence has a unique, consistent identity matching its fixed
member (when known). Main/coordinator and every fixed member identity remain
reserved, including absent members. Colliding claims retain **both** workers;
unknown, drifted or conflicting evidence retains responsibility.

Final-report association uses the send preparation's retained `requestedAt` as a
conservative request boundary, not authenticated transport time, send completion
or receipt resume time. Every
member must already have uniquely associated, conflict-free terminal evidence
**strictly before** that instant. Equal timestamps do not establish ordering;
retain finer actual timestamp precision when available, never invent it. Prepare
the send only after terminal eligibility is established. A send prepared earlier
may remain unproven even if actually invoked later; there is no timestamp override
to waive this evidence gap. Later
completion or identity observations cannot turn a premature report into a final
report, including when recording directly without `--prior`. Such a receipt keeps
`delivery-before-terminal-batch` even if workers are now terminal. Transport
`deliveryStatus: confirmed` alone does not establish a valid final report.

Not attempted, unknown, confirmed and failed are distinct. Once a delivery attempt exists it is not
eligible for blind resend; query that attempt and add its actual response.
`execution-codex-peer-evidence --from-file <receipt.json>` recomputes the saved
receipt against its stored observation cutoff without consulting replay wall time
or dispatching anything. A fresh recording may have a new cutoff/digest even when
its deduplicated native history is unchanged. It does not refresh native state. These
commands do not send messages or enforce global exactly-once delivery across
independent files; the coordinator must retain and resume the latest receipt.

### Legacy peer role lifecycle and native readiness

`execution-codex-peer-record --role-change <json> --actor <actual actor>` uses the
same validated manifest/records and retains its predecessor. `operation: "retire"`
or `"activate"` requires `decidedIn` naming a live Owner decision authorizing the
exact target `codex-peer-roles.<coordinatorId>.<operation>` (or its governed wildcard).
The existing write-authorization verifier resolves the decision; `authorized:true`
and local overrides are not inputs. Method changes retire the corresponding role
through this path. `operation: "recover"` rebuilds fallible active role material
from its retained validated v2 receipt in an actual peer session; it cannot activate
a retired role. Every mutation reads back the saved role. Batch completion is not
retirement. Enrollment/persistence failures retain the receipt and return nonzero
`CODEX_PEER_GUARD_NOT_READY`, not ordinary-unbound success.

For future thread/read records, construct `sourceRef` as `thread/read` followed
by the exact archived response path for that App Server method and reply. Keep
the response path and retry filename from the actual call (for example,
`thread/read native/thread-read.economy.dispatch.retry02.stdout.json`) rather
than substituting a canonical-looking alias. Historical source recognition is
bounded to known thread/read forms; the reference is provenance and never
permission evidence.

Setup's existing `--codex-admission` and `doctor --codex-admission` accept current
native observations. The same option is used by peer-record and worker prepare.
Machine-assemble `native` as `tcrn.codex-hook-observation.v1` with `observedAt`,
actual client `version`, `cwd`, original public app-server `hooks/list` result in
`raw`, and `files` (`path`, byte `sha256`) for the returned hook `sourcePath` and
current user `.codex/config.toml`. Retain actual returned fields unchanged. This is
observation correlation, not authentication or trust enrollment. No new daemon is
installed. Legacy `subagentStop` observations remain readable but prove no guard.

Readiness requires the candidate stable PreToolUse, PostToolUse, UserPromptSubmit and SubagentStart commands registered at
the observed cwd, enabled, currentHash trusted, no load errors/warnings obscuring
applicability, unchanged observed hook/config bytes, and successful durable role
recovery. Use a current observation within the native dispatch five-minute bound;
re-observe before each new dependent batch and after installation/config changes.
Missing capability/schema, disabled/missing/untrusted entries, stale observations
or role failures are not-ready. Model-group readiness remains separate. File
reconciliation can pass while `hooks-present.detail.codexGuard.ready` is false.
Fresh/update/repair report that native status in their self-check; they preserve
roles and user settings rather than granting trust. A disabled hook cannot promise
prevention until its real native state is restored and verified.

### Legacy peer installation and compatibility

Normal setup/update/repair retires only proven engine-owned legacy collector hook
entries. Preserve user-edited and unrelated hooks and report unresolved ownership.
No SubagentStop registration, collector-wait helper or optional collector remains
an active path. User-selected models and custom categories are preserved; default
category supplementation is idempotent and cannot alter another host's policy.
Model onboarding does not silently persist model choices or fake Owner provenance.

## Evidence and PR acceptance

Use the [verification evidence workflow](verification-evidence.md) for implementation, merge checks and
independent INIT acceptance. Place each `Gate-Evidence: <runId>` on its own line in the worker's final.
The automatic report carries references verified against the member's actual work and library.

Source/fixture regressions verify category routing, explicit host isolation,
receipt reconciliation and legacy owned-hook retirement. They do not certify
native scheduling, waiting or message delivery. Record source checks, upstream
CI and Owner native acceptance separately. Follow the current Owner decision for
the native review scope; a fixture is not a reason to repeat an already accepted
capability experiment or to invent a new delivery prerequisite.

Keep a particular run's results and acceptance waivers in its work/PR record, not
in installed stable rules. PR push and Ready for Review do not authorize merge,
release or live installation.


## Continuing an existing peer batch through remaining packages

For a batch already bound to Main/Economy peer receipts, Main's existing authorization and frozen inputs remain in force. Its enrolled Economy coordinator checks actual free slots and fills them before unrelated reporting. `execution-batch-plan --from-file <queue.json>` selects the largest compatible set. For example, `{"freeSlots":2,"availableCandidates":["lib@abc"],"occupiedWrites":[],"packages":[{"id":"ui","authorized":true,"requires":["lib@abc"],"writes":["app/ui"]}]}` selects `ui`. Use the smallest remaining project, device and native capacity after accounting for active workers. Paths are repository-qualified and include directory prefixes. An empty write set denotes read-only work. Keep the native dispatch and release times, the first time authorization, input and a slot coincided, report delivery time and reasons for waiting.

An empty selection returns `nextAction=reconcile-authorized-initiatives`. Main runs `execution-queue-reconcile --workspace <library> --scope <grants.json> [--assessments <observations.json>]` on the complete authorized scope, applies supported state updates, and hands the newly ready packages to the same Economy thread. Release of a slot or receipt of a report reopens this check. Native work and undelivered results retain their original owners. The [queue reconciliation contract](../specs/work-content-v1.md#implementation-queue-reconciliation) describes the inputs and stop outcome.


For a native Codex worker, `execution-host-prepare` builds the model and effort arguments from the request selection. Existing explicit selections must agree. Feed an actual hooks capture through `--codex-admission`, including the bare `{native}` capture or a permitted admission envelope. Optionally supply `--codex-usage` with the timestamped rate-limit capture and `--codex-capacity` with the timestamped agent roster. Reuse stable bindings and refresh just the missing or stale observation. Existing permission, capacity, quota and trusted-hook checks still apply. Send Main the ordinary report text and the candidate identity.

For this legacy peer batch, the implementer who merges candidates tests the affected interface, Main uses the result to dispatch dependent work, and Economy dispatches independent INIT validators after all Epics are ready. Main makes its decision from those reports. New single-root work follows the current contract at the top of this document.
