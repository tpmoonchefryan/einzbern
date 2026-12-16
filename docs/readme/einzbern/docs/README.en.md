# ![Einzbern](/docs/readme/einzbern.svg)

<div align="center">

**Help your coding assistant remember the project and what’s left to do.**

[简体中文](../README.md) · **English** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md)

[Features](#what-you-can-do) · [Handoff](#a-handoff-between-sessions) · [Tickets](#from-request-to-acceptance) · [Results](#results-from-96-runs) · [Clients](#client-compatibility) · [Setup](#get-started) · [Known Limitation](#known-limitation)

</div>

Einzbern is a **local project memory engine** for coding assistants. It stores decisions, tickets and lessons learned. [Mana Orchestrate](https://github.com/tpmoonchefryan/mana-orchestrate) helps the assistant check agreements before it starts and record results when it finishes.

> **Only fixing the occasional bug?** A well-kept Markdown file may be enough. [See the results](#results-from-96-runs)

## Why a solo project still needs handoffs

I wanted to build **TCRN TMS**, a SaaS CRM for a specific industry. I’d be maintaining it for years, yet every new AI chat felt like welcoming a colleague on their first day.

At work, we tracked tasks in **Jira** and documented options and trade-offs in **Confluence**. Even when the person who made a decision was away, a new teammate could find out **why we chose that approach and what was left to do**.

> If a new teammate can pick up the work that way, why couldn’t an AI?

I turned those practices into a harness, a set of tools for coding assistants. It started as **TCRN Workflow** and grew into **Einzbern + Mana Orchestrate**.

## What you can do

**Use the parts you need.** Just ask to look up an agreement. Bring in tickets when you need to divide up work, track progress or check delivery.

| Team practice | How the assistant uses the local project library |
| --- | --- |
| Read up on the project | **[Automatic recall](#client-compatibility)** finds relevant records as you ask, once enabled. |
| Take meeting notes | **Decision records** preserve the agreed approach and the reasoning in the minutes. |
| Check what still applies | **Revision history** shows which decisions were superseded or withdrawn. Read the originals. |
| Hand off unfinished work | **Continuity** lets the next assistant find the same ticket and open tasks. |
| Break down a request | **[Task planning](#from-request-to-acceptance)** identifies dependencies, blockers and acceptance criteria. |
| Share independent tasks | **Parallel work** lets the assistant delegate and check each agent’s results. |
| Check before closing | **Acceptance** checks pending tests and open subtasks. A ticket can be ready to close and still open. |
| Review an incident | **Knowledge cards** capture the cause and troubleshooting steps. |
| Review the project log | **Local review** in [Atelier](/docs/wiki/Atelier.md) lets you inspect records, preview recall and accept or return work. |

To read or edit documents or tickets in **external systems**, configure and authorize a separate tool, such as an MCP server, in your client.

[Examples](#what-to-ask) · [Use cases](#choose-what-fits-your-project) · [Rules and variables](#what-you-control) · [Privacy](#memory-maintenance-and-privacy) · [Names](#where-the-names-come-from)

## A handoff between sessions

**In the last chat, you asked the assistant to remember one thing.**

> Finance still uses a spreadsheet that sums a column by position. Keep the order amount in column B whenever you change the export.

**Today you open a new chat and ask for one change.**

> Add a customer ID column to the orders CSV export.

You never mentioned column B this time. With the earlier decision in hand, the assistant knows to **append the customer ID and verify the result in the old spreadsheet**.

<details>
<summary>What happens if the new column goes before the amount?</summary>

![The old sheet always sums column B. After the insertion it adds 1301 and 1302 instead of 120 and 80.](/docs/readme/columns.en.svg)

The export succeeds and every row is there. But `=SUM(B2:B3)` now adds two customer IDs and reports 2,603 yuan. Use sample data with different totals in adjacent columns so the test can catch a misplaced column.

</details>

<details>
<summary>What the engine returned and why the top result didn’t help</summary>

We put four fictional records in an isolated library. Finance had added a template that reads column names and still used the old one. We ran the request above in its original Chinese. Einzbern 5.10.0 returned two candidates.

| Rank | Record | What the full text tells us |
| --- | --- | --- |
| 1 | `ORDER-02` Displaying customer IDs | Use a monospace font on the detail page. Unrelated to the export. |
| 2 | `ORDER-04` Old and new CSV templates | Keep B for the old sheet. The new one allows reordering. |

**The first hit had nothing to do with exports.** Even if you only know the old ID, `ORDER-01`, reading that decision leads to its replacement, `ORDER-04`, provided the revision recorded the link.

**Both decisions in translation**

We retrieved candidates with `recall` and read the decisions with `recall-read`. We kept the public IDs and statuses and omitted internal identifiers.

**ORDER-01 · D1** Superseded by ORDER-04 · D1

> The old finance spreadsheet sums by position. Keep the amount in column B of the orders CSV. Append new fields at the end.

**ORDER-04 · D1** Current

> The old template still sums by position. Keep the amount in B and append new fields. The new template reads column names, so you can reorder columns.

We tested retrieval and reading back revisions. The conversation, proposed change and spreadsheet illustrate the scenario. Preview results for your own questions in [Atelier](/docs/wiki/Atelier.md).

</details>

## From request to acceptance

Finance needs to **reconcile orders by customer while keeping the old spreadsheet**. Adding a customer ID to the export is one step.

```text
INIT  Reconcile by customer
├─ EPIC  Order export
│  ├─ STORY  Append customer ID
│  └─ STORY  Amount in B
└─ EPIC  Reconciliation
   ├─ STORY  Customer totals
   └─ STORY  Check total
```

| Level | Question to answer |
| --- | --- |
| **INIT** · Initiative | What should we deliver? How will we verify the whole outcome? |
| **EPIC** · Epic | What needs to ship together? How does it fit with the other parts? |
| **STORY** · Story | What specific behavior should change? How can we test it on its own? |

**Does a total of 200 yuan mean the accounts balance?** Customer 1301 owes 120 yuan and customer 1302 owes 80. Swap the amounts and the old sheet still reports 200.

Once the EPICs are ready, independently verify the INIT against its goal. Use the same orders to check both the grand total and each customer’s subtotal.

A decision alone can go in the minutes. If an existing ticket covers the change, update it.

## What to ask

After discussing a requirement in a [connected project](#get-started), try this.

> Record what we just agreed on in the project minutes. Look for a related ticket and update it or open one if needed. Include the goal and acceptance criteria. Read back the IDs of the minutes and the ticket and the ticket status from the library. Hold off on implementation.

Recording the agreement saves it in the project library. You can simply say “Save this decision and open a ticket for me.”

<details>
<summary>More prompts for revisions, progress, lessons and variables</summary>

| Einzbern | Try asking |
| --- | --- |
| **Revise** | Record this change and link it to the original decision. The new sheet reads headers, but the old one still needs amounts in B. |
| **Progress** | The export test passed. The old sheet is still untested. Add both facts to the original ticket and leave it open. |
| **Lesson** | Save a knowledge card about the missed bug. Adjacent columns need different totals to catch a formula reading the wrong one. |
| **Variable** | Look up the project variable for the old sample sheet. Tell me the path and check that the file exists. |

If the assistant only outlined a plan in chat, follow up with “Use Mana Orchestrate to read the ticket ID, status and acceptance criteria back from Einzbern.”

</details>

## Choose what fits your project

- **Occasional fixes** Keep Markdown notes. Use minutes and recall when you need to trace a decision.
- **Long-term maintenance** Have the assistant record decisions automatically as agreed and add test results to tickets.
- **Multiple projects** Share a library and look up records or set variables by project.
- **Parallel work** Split tasks by dependency and validate the combined result. Choose model tiers per task or let the client select models.

## What you control

**If the old sheet moves, do the acceptance checks change?** Keep the procedure and the path separate. Then only one value changes.

| Where to keep it | Order export example |
| --- | --- |
| `AGENTS.md` | Check every export change with the old sheet. |
| Minutes | Why does finance need the amount in column B? |
| Custom variable | Path to the old sample sheet. |
| Knowledge card | How do you spot a formula reading the wrong column? |
| Ticket | Results of this check and remaining work. |

Keep your Markdown files and the client’s native memory. Put decisions and progress another assistant will need in the shared project library.

<details>
<summary>How do I set a custom variable for the first time?</summary>

Replace the sample path with a real path in your project before asking.

> I approve setting the project string variable `orders.legacy_sheet` to `tests/fixtures/orders-v1.xlsx`. Check first and stop if a different value exists. Record this decision in the minutes, cite it when setting the variable, then read back its name, value and source.

You can also set it on [Atelier’s Variables page](/docs/wiki/Atelier.md). To write it for you, the assistant must cite a current decision by the project owner explicitly authorizing that variable. The variable stores only the path. The file stays in the project.

</details>

**Keep your own `AGENTS.md`** Edit freely outside the markers. Updates preserve hand edits inside them and flag the section for review.

<details>
<summary>Ask the assistant to edit rules shared by projects in the same library</summary>

Einzbern maintains only the section between `einzbern:section` and `einzbern:section-end`.

> Draft a custom rule to check the total with the spreadsheet at `orders.legacy_sheet` after each export change. Show me the rule ID, proposed diff and affected projects. Wait for my approval, record it and cite that decision when writing the rule through Einzbern. Show me the changes to `AGENTS.md`.

On [Atelier’s Rules page](/docs/wiki/Atelier.md) you can also edit, enable or disable rules and review sections changed by hand.

</details>

**Pause without uninstalling** One switch covers all projects for your account on this device. Existing records and files stay in place by default. The assistant can keep working.

<details>
<summary>How do I pause and resume? What changes while paused?</summary>

While paused, Einzbern stops sending automatic hints and reading or writing project records. The client may still read an existing `AGENTS.md`.

> Use `user-switch` to pause Einzbern and Mana Orchestrate for my account across this device. Keep existing files and records. Read back the switch status.

> Enable Einzbern and Mana Orchestrate again on this device. Leave the files alone and read back the switch status.

</details>

## Results from 96 runs

**How much does a reminder to check the notes help?** We compared four setups on 12 tasks from the `boltons` repository. Each setup ran each task twice.

All four groups could read the same historical material. We compared the original prompt, a reminder to check Markdown, Hindsight and Einzbern + Mana Orchestrate (E+M).

- **Tested** Solving coding tasks with historical material. We measured first-patch success, elapsed time and token use.
- **Partly tested** Finding past decisions and subsequent revisions. Follow-up searches were allowed before submission.
- **Outside this test** Automatic recording, explicit links for replacements and withdrawals, handoffs between clients, multiple agents, reminders, ticket closure and long-term maintenance costs.

### Which tasks needed a second patch?

![First patches that passed across Git history, past conversations and revisions. Codex 18/24, Markdown 24/24, Hindsight 23/24, E+M 24/24.](/docs/benchmarks/sde-bench-5.10.0-outcomes.en.svg)

- **First patch** The Markdown reminder and E+M both scored 24/24. The original prompt needed six corrections, all on tasks involving conversations or revisions.
- **First search** On two of four revision tasks, E+M initially found only the older conversation. Across all four runs of tasks 03 and 08, a follow-up search found the newer record before submission.

### Tokens and time per run

![Mean tokens and seconds per run. Codex 69,811 and 35.4 s, Markdown 44,705 and 26.1 s, Hindsight 46,982 and 25.9 s, E+M 47,139 and 27.5 s.](/docs/benchmarks/sde-bench-5.10.0-usage.en.svg)

Compared with the Markdown reminder, E+M averaged **2,434 more tokens and 1.4 more seconds** per run. Cached input accounted for 1,248 of those additional tokens. Total token counts alone don’t tell you the cost.

<details>
<summary>Exact numbers, scoring and timing</summary>

We used a local adaptation of SDE-Bench with Codex CLI 0.177.4 and GPT-6.3 Astra Low throughout. Everyone could read Git history and the Markdown files. Hindsight and E+M also received their tools’ initial search results in advance.

| Setup | First patch | Mean tokens and time |
| --- | ---: | ---: |
| Original Codex prompt | 18/24 | 69,811 tokens · 35.4 s |
| Markdown reminder | 24/24 | 44,705 tokens · 26.1 s |
| Hindsight 1.3.2 | 23/24 | 46,982 tokens · 25.9 s |
| E+M 5.10.0 | 24/24 | 47,139 tokens · 27.5 s |

All four groups finished at 24/24.

A first pass requires the first patch to pass regression, visible and hidden tests. All seven initial failures came from hidden assertions. Each passed after one round of automated feedback without human correction. Timing includes working copy setup, waiting, tool calls, corrections and grading. Indexing and retrieval before the session are reported separately.

</details>

[Method and setup costs (Chinese)](/docs/benchmarks/sde-bench-5.10.0.md) · [All 96 runs (CSV)](/docs/benchmarks/sde-bench-5.10.0.csv)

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

## Get started

With Node.js 24 or later and npx, install the companion skill from your project directory. Choose your assistant and where to install the skill.

```sh
npx skills add tpmoonchefryan/mana-orchestrate
```

Open a new chat at the project root and ask the assistant to prepare the installation.

> Load Mana Orchestrate and install the matching version of Einzbern. First list the version, download source, library location, files and client settings you would change. Wait for my approval.

1. **Choose a library.** Register a new project in the shared `Ether` library. When moving to a new computer, choose restore. For an existing project, confirm you’re connected to its original library.
2. **Save a decision.** Use the [ticket prompt](#what-to-ask) for a real decision and keep the IDs you get back.
3. **Check the handoff.** In a new chat, omit the IDs and ask “Why did we decide that? What still needs testing?” Compare the IDs and original text.

[Install a pinned version or install offline](https://github.com/tpmoonchefryan/mana-orchestrate)

<details>
<summary>Check the connection, pause or resume · POSIX / PowerShell</summary>

Choose the commands for your shell and run them at the project root. These commands only check the setup. To pause or resume, rerun just the `user-switch` line with `disable` or `enable` in place of `status`. Check `status` again. The `enabled` field reads `false` when paused and `true` when active.

**POSIX**

```sh
EINZBERN_LAUNCHER="${EINZBERN_HOME:-$HOME/.einzbern}/engine/einzbern.mjs"
node "$EINZBERN_LAUNCHER" engine-list
node "$EINZBERN_LAUNCHER" user-switch --action status
node "$EINZBERN_LAUNCHER" doctor --project .
```

**PowerShell**

```powershell
$einzbernHome = if ($env:EINZBERN_HOME) { $env:EINZBERN_HOME } else { Join-Path $HOME ".einzbern" }
$launcher = Join-Path $einzbernHome "engine/einzbern.mjs"
node $launcher engine-list
node $launcher user-switch --action status
node $launcher doctor --project .
```

Check `current.version`, `engine-version` and the `ok` result from `doctor`. If the launcher is missing, check Node.js and `EINZBERN_HOME` first. Then open a fresh session and verify that you can read the original record from the intended library.

For native Codex delegation, pass `--codex-admission codex-admission.json` to `doctor` with an observation from the corresponding App Server generated in the last five minutes. Check `hooks-present.detail.codexGuard.ready=true`. Without a valid observation, delegation remains unverified.

</details>

## Memory maintenance and privacy

- **Find or correct a record.** Preview recall in Atelier and read the source. When a decision changes, record which one it replaces or withdraws. Remove obsolete knowledge cards as needed.
- **Storage** New libraries default to `Ether`. You choose the parent directory. Older `.ether/` libraries still work. [Directory layout](/docs/wiki/Ether-Layout.md)
- **Access** The engine has no telemetry client. What an assistant reads may enter the model’s context. Check who can access the entire library before sharing. Keep secrets and raw customer data outside it. [Privacy](/PRIVACY.md)

## Known Limitation

**Work on a given ticket from only one device at a time.** When you share a library through a cloud folder, the write lock applies only to the local device. Both devices can report a successful save even if only one edit takes effect after sync. An assistant may keep working from the rejected edit.

- To work in parallel, assign different tickets to each device.
- Before switching devices, stop updates to the ticket on the first device. Wait for both devices to finish syncing, then reopen the ticket on the second device and check its status and latest changes.
- If the contents differ from what you expected, pause work that depends on the edit. Follow the [sync guide](/docs/wiki/Multi-Device-and-Cloud.md) to resolve the conflict before continuing.

## Where the names come from

The Holy Grail grants wishes. You ask for a customer ID column in the orders export. Wish granted. Then Finance calls, and you sigh.

> “Don’t break the old spreadsheet… I said that last month.”

We wanted the Grail to remember that part too. We named the engine that holds your wishes **Einzbern**, after the vessel of the Grail. We call the magic that carries memories **Mana**. Bringing the right memory back to the assistant before work begins is the job of **Mana Orchestrate**.

<details>
<summary>Why did project memory come first? What are Ether and Atelier?</summary>

We started with TCRN Workflow to manage our own development. It had more than a hundred commands and sixteen gates. After two months we realized that adding another check could still leave the next session unaware of that one sentence. Project memory became the heart of Einzbern.

We named the library **Ether** after the substance that holds magic, and the local workspace for browsing records **Atelier**, a magician’s workshop. [More about the names](/docs/wiki/Glossary.md)

</details>

---

[5.11.0 · Upgrade and recovery](/docs/wiki/Release-Notes-5.11.0.md) · [5.10.0 · Public Launch](/docs/wiki/Release-Notes-5.10.0.md) · [Changelog v{{version}}](/CHANGELOG.md) · [Setup wizard](/docs/wiki/Install-Wizard.md) · [CLI reference](/docs/wiki/CLI-Reference.md) · [Troubleshooting](/SUPPORT.md) · [Contributing](/CONTRIBUTING.md) · [Security reports](/SECURITY.md) · [Apache-2.0](/LICENSE)
