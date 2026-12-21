# ![Mana Orchestrate](mana-orchestrate.svg)

<div align="center">

**Let the next assistant pick up where yesterday’s ticket left off.**

[简体中文](../README.md) · **English** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md)

[Features](#what-your-assistant-can-do) · [Prompts](#what-to-ask) · [Handoff](#try-a-handoff) · [Teamwork](#one-assistant-or-several-agents) · [Clients](#client-compatibility) · [Setup](#install)

</div>

Mana Orchestrate is the skill that lets a coding assistant use [Einzbern](https://github.com/tpmoonchefryan/einzbern). Ask in everyday language. The assistant reads original records in the local project library and writes back decisions, progress and test results.

## What your assistant can do

| Mana | Try asking |
| --- | --- |
| **Verify** | Why must the amount stay in column B in the orders export? Check the original decision and any revisions. |
| **Record** | Add the decision we just confirmed to the minutes. Give me the ID. Leave ticket creation for later. |
| **Resume** | Check yesterday’s ticket. What was tested, what still needs testing and what’s blocked? |
| **Plan** | List dependencies first and flag tasks that can run in parallel. |
| **Review** | Group open tickets into three lists. Which can close, which need checks and which need my decision? |
| **Learn** | Save a knowledge card with the reason we missed this in testing and the steps to reproduce it. |
| **Variable** | Look up the value and source of `orders.legacy_sheet`. Don’t guess the path. |

[Split work](#how-to-split-the-work) · [Rules and variables](#what-you-control) · [Troubleshooting](#check-the-connection) · [Privacy](#data-and-privacy) · [Names](#where-the-names-come-from)

## What to ask

After [installation](#install) and project setup, say what to look up and where to save the result. To name the tools explicitly, add “Load Mana Orchestrate and use Einzbern for this.”

> Use our discussion to file a ticket for this project. Record the confirmed decisions in the minutes. Update a relevant ticket if one exists. Read back the IDs, status and acceptance criteria. Don’t start work yet.

**Ticket filed, work not started.** We read these details back from an isolated 5.10.0 library.

- Ticket `ORDER-INIT-01` links to minutes `ORDER-MIN-01`.
- Its status is `planned` and its acceptance criteria are on file.

## How to split the work

**Add a single check**

> Find the ticket for compatibility with the old sheet. Add “Amounts stay in column B” to the acceptance criteria. If it’s missing, tell me without filing a new ticket.

**Deliver the full reconciliation feature**

> Finance needs to reconcile orders by customer and keep the old sheet working. Look for existing tickets first. Draft a breakdown into INIT, EPIC and STORY. Flag reusable tickets and tasks that can run in parallel. Don’t save anything or start work yet.

| Level | Sample proposal |
| --- | --- |
| **INIT** | **Overall goal** Finance can reconcile orders by customer and keep using the old sheet. |
| **EPIC** | **Responsibilities** The export supplies customer IDs and amounts. The reconciliation report totals them by customer. |
| **STORY** | **Testable change** After adding customer IDs, the old sheet still reads amounts from column B. |

<details>
<summary>How to delegate, hand off and validate an approved plan</summary>

**Delegate**

> Update the tickets according to the approved plan. Agree on the export columns and sample data first. Then delegate independent tasks to subagents. Record the actual assignments, results and outstanding checks on the corresponding tickets.

**Resume in a new chat**

> Start with the INIT for reconciliation by customer. For each EPIC, list the STORY tickets already done and those awaiting verification. Include ticket IDs and test results. Read only.

**Validate the full outcome**

> Once both EPICs are ready, arrange an independent check of the whole INIT. Use two sample orders. Verify subtotals of 120 yuan for customer 1301 and 80 for customer 1302. Both the order total and the old sheet should show 200 yuan. Report actual values and remaining work. Leave the ticket open.

</details>

## Try a handoff

**Yesterday the assistant said “fixed.” Is the order export ticket closed?** The export test passed. Finance’s old sheet sums by column position, so we still need to check the total after adding customer IDs.

![One ticket at three stages. Export tested, spreadsheet check pending. Correct total and closure criteria met. After authorized closure, the ticket reads done.](handoff.en.svg)

<details>
<summary>Try with your own ticket. Check the decision, run the missing test and change sessions.</summary>

**① Look up the agreement**

> Read only. Find the ticket for adding customer IDs to the orders export. Why must the old sheet keep amounts in column B? Cite the current decision and list acceptance checks still missing results.

**② Run the missing check**

> Find the old spreadsheet via `orders.legacy_sheet`. Import two sample orders for 120 and 80 yuan into a copy. Check that the total is 200 yuan. Record the path, steps and measured result on the original ticket. If the file is missing, leave the check open.

**③ Switch sessions and check the handoff**

> What’s the status of the orders export ticket? Read back its ID, the last test result and any remaining work. Leave the status unchanged.

Compare IDs across sessions to make sure it’s the same ticket. If you switch clients, connect to the same project library.

</details>

After acceptance passes, `closureReady` set to `true` means the ticket is **ready to close**. Close it within the scope of your authorization and read the same ticket again. Only a status of `done` confirms it **is closed**.

## One assistant or several agents

The current assistant can look up records, take minutes and track tickets on its own. You decide separately whether to delegate and whether to choose models by tier.

- **Work alone** Make and test the change in this chat. Record the result without delegating to subagents.
- **Work in parallel** Have one subagent check the export logic and another check the old sheet’s formulas. Collect both results and summarize them on the original ticket.
- **Economy coordination (optional)** Open a separate Codex chat for economy coordination. Delegate using the configured model tiers. When finished, send the ticket ID, acceptance result and actual status back to this chat.

<details>
<summary>When can tasks run in parallel?</summary>

1. **Check dependencies.** Independent tasks can run together if they don’t edit the same place. Sequence tasks that need earlier results.
2. **Check the client.** Delegation requires a working tool, permission and an available slot. If it fails, ask what prevented it and what remains open.
3. **Check the reports.** A plan only describes intended assignments. Verify who received each task, what came back and which checks remain.

In Codex the current chat coordinates by default. A separate economy coordinator requires an explicit choice and primary and economy model tiers configured on the device. For ordinary delegation, you can let the client choose the models.

</details>

## What you control

The assistant can record confirmed decisions automatically according to project rules. Keep using your own notes and your client’s native memory.

**Keep your own `AGENTS.md`** Edit freely outside the markers. Updates preserve hand edits inside them and flag the section for review.

<details>
<summary>Write your own acceptance rule or ask the assistant to edit a shared one</summary>

Einzbern maintains only the section between `einzbern:section` and `einzbern:section-end`.

**For this repository only** Write the following outside the markers in `AGENTS.md`.

> After every change to the orders export, read the project variable `orders.legacy_sheet`. Verify the total in the spreadsheet it points to and record the result on the ticket.

**For projects sharing a library** Manage the rule on Atelier’s Rules page or ask the assistant.

> Find the custom rule for legacy spreadsheet checks. Show the full text with “record the total on the ticket” added, along with the projects affected. Wait for my approval. Record and cite my decision when updating the rule through Einzbern, then show the changes to `AGENTS.md`.

</details>

**Custom variables** Save file paths, test commands or documentation directories as project variables. If the old sheet moves, just update `orders.legacy_sheet`.

<details>
<summary>Save a test file path as a custom variable</summary>

Replace the sample path with a real path in your project before asking.

> I approve setting the project string variable `orders.legacy_sheet` to `tests/fixtures/orders-v1.xlsx`. Check first and stop if a different value exists. Record this decision in the minutes, cite it when setting the variable, then read back its name, value and source.

- **Set it yourself** Enter the actual path on Atelier’s Variables page.
- **Ask the assistant** It must cite the project owner’s current decision authorizing that variable. In a fresh chat, use `variable-list` to confirm the value and source, then check the file.
- **What’s stored** Only the path. The sample stays where it is. No environment variable is created.

</details>

**Pause without uninstalling** One switch covers all projects for your account on this device. Existing records and files stay in place by default. The assistant can keep working.

<details>
<summary>How do I pause and resume? What changes while paused?</summary>

While paused, Einzbern stops sending automatic hints and reading or writing project records. The client may still read an existing `AGENTS.md`.

> Use `user-switch` to pause Einzbern and Mana Orchestrate for my account across this device. Keep existing files and records. Read back the switch status.

> Enable Einzbern and Mana Orchestrate again on this device. Leave the files alone and read back the switch status.

</details>

## Client compatibility

Switch clients by connecting to the same project library. The table shows when automatic recall runs and how you can delegate in 5.10.0.

| Client | Recall | Agents |
| --- | --- | --- |
| Codex | On send | Subagents with an optional separate chat led by an economy model |
| Claude Code | On send | Native subagents |
| DeepSeek Harness | Plugin before each step | Auto-dispatch unverified |
| OpenCode | V2 plugin on input | Async subagents |
| Kiro | On send in CLI V3 | CLI takes tasks. Check the IDE on its own. |
| Antigravity | Before the first model call per turn | Subagents or Swarm in live chat |
| Devin | On send | Async subagents |

Enable the hook or plugin for automatic recall. Delegation also depends on the tools and permissions in the current session.

- **Open ticket reminders** The client has to check for open work when you enter the project or hand it off. A reminder won’t start old tasks.
- **Ticket sidebar** This requires a separate client integration. Installing the skill alone won’t add it.

## Install

You’ll need Git, Node.js 24 or later and npx. Run this command in your project and select the assistant and installation scope.

```sh
npx skills add tpmoonchefryan/mana-orchestrate
```

<details>
<summary>Pin v{{version}} or use a local engine package</summary>

The command above follows the default branch. To pin a version, run the following in an empty directory outside the project and choose global installation. For one project only, run the second command from that project and substitute the path to your clone.

```sh
git clone --branch v{{version}} --depth 1 https://github.com/tpmoonchefryan/mana-orchestrate
npx skills add ./mana-orchestrate
```

If you have the matching Einzbern release, give the wizard the local archive and its `.sha256` file. After updating the skill, check the engine version as well.

For official releases after 5.11.0, include the matching `.tar.gz.sig.json` file. Stop if offline verification fails.

</details>

In a new chat, check that the assistant can read the skill.

> Load `mana-orchestrate`. Tell me which installation guide you found. Don’t download or write anything yet.

It should identify `references/install.md`. Then ask from the project root for the installation plan.

> Load Mana Orchestrate and install the matching version of Einzbern. First list the version, download source, library location, files and client settings you would change. Wait for my approval.

For an existing project, check which library is registered locally. On a new machine, [restore the original library](/skill/mana-orchestrate/references/restore.md). If records are missing, check the connection before creating an empty library.

## Check the connection

Start a new chat and look up an old ticket by ID. Check its original text, then try asking without the ID.

<details>
<summary>Where to look if the skill, a ticket or automatic hints are missing</summary>

| Symptom | What to check |
| --- | --- |
| The assistant can’t find the skill. | Check the installation scope and the directory your client actually reads. |
| The skill loads but the engine won’t start. | Check Node.js, `EINZBERN_HOME` and the launcher path. |
| The engine runs but yesterday’s ticket is missing. | Look it up by ID and verify which library the project uses. |
| Manual lookup works but a new chat has no hints. | Check the client’s hooks or plugin. Automatic hints and sidebar display require client support. |

</details>

<details>
<summary>Check the connection, pause or resume · POSIX / PowerShell</summary>

Choose the commands for your shell at the registered project root. Set `EINZBERN_HOME` first if you use a custom device directory.

`user-switch --action status` only reads the state. Replace `status` with `disable` to pause or `enable` to resume. Check `status` again. The `enabled` field reads `false` when paused and `true` when active.

**POSIX**

```sh
EINZBERN_LAUNCHER="${EINZBERN_HOME:-$HOME/.einzbern}/engine/einzbern.mjs"
node "$EINZBERN_LAUNCHER" engine-list
node "$EINZBERN_LAUNCHER" commands
node "$EINZBERN_LAUNCHER" user-switch --action status
node "$EINZBERN_LAUNCHER" doctor --project .
```

**PowerShell**

```powershell
$einzbernHome = if ($env:EINZBERN_HOME) { $env:EINZBERN_HOME } else { Join-Path $HOME ".einzbern" }
$launcher = Join-Path $einzbernHome "engine\einzbern.mjs"
node $launcher engine-list
node $launcher commands
node $launcher user-switch --action status
node $launcher doctor --project .
```

The first two Node commands should return `ENGINE_LIST_READY` and `CLI_CATALOG_READY`. For a pinned install, check that `current.version` is `{{version}}`. `doctor` checks local registration, skill copies and client configuration. If a check fails, give the assistant its name and reason code.

To verify native Codex delegation, pass `--codex-admission` to `doctor` only with a real admission record from the current client. Without one, delegation remains unverified.

</details>

## Data and privacy

- **Before saving** Remove secrets, tokens and raw customer data. Anything the assistant reads may enter the model’s context.
- **Before sharing** Check who can read the entire library. Mask private paths in diagnostic output.

## Where the names come from

The Holy Grail grants wishes. But who reminds a new assistant of the last part of yesterday’s wish, “Please don’t break the old spreadsheet”?

We call the magic of project memory **Mana**. Before the work begins, it brings that promise back from the library. After the check, it carries the total of 200 yuan back to the ticket. Deciding when and where that magic flows is what **Orchestrate** means to us.

---

**If you only fix the occasional bug, a well-kept Markdown file may be enough.**

- **First patch** Four setups ran 12 tasks from one repository, for 96 runs. The Markdown reminder and Einzbern + Mana Orchestrate 5.10.0 each passed on the first patch in all 24 runs.
- **Time and tokens** Einzbern + Mana Orchestrate averaged 2,434 more tokens and 1.4 more seconds per run.
- **Scope** This test didn’t cover handoffs between clients, delegation or ticket closure. [Results and charts](https://github.com/tpmoonchefryan/einzbern)

[Install](/skill/mana-orchestrate/references/install.md) · [Update](/skill/mana-orchestrate/references/update.md) · [Diagnostics](/skill/mana-orchestrate/references/doctor.md) · [Uninstall](/skill/mana-orchestrate/references/uninstall.md) · [Apache-2.0](/LICENSE)
