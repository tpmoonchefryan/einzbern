# ![Einzbern](/docs/readme/einzbern.svg)

<div align="center">

**Start a new chat without losing what you agreed on.**

[简体中文](../README.md) · **English** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md)

[Handoff](#a-handoff-between-sessions) · [Prompts](#what-to-ask) · [Results](#results-from-96-runs) · [Setup](#get-started) · [Our name](#where-the-names-come-from)

</div>

Einzbern is a local memory engine for coding assistants. It keeps decisions, tickets and lessons in a project library. Connect another assistant to the same library to see **why a change was made, what changed later and which checks are still open**. You can [keep your own rules and pause at any time](#what-you-control).

> **Only fixing the occasional bug?** A well-kept Markdown file may be enough. Write down the decision and why it matters, then remind the assistant to check your notes. [See the results](#results-from-96-runs)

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

### What the engine actually found

We put four fictional records in an isolated library and added a wrinkle. Finance now has a new spreadsheet that uses column names, while the old one is still in use.

We sent the CSV request above to Einzbern 5.10.0 verbatim in the original Chinese. It returned two candidates. The examples below are translated.

| Rank | Record | What the full text tells us |
| --- | --- | --- |
| 1 | `ORDER-02` Displaying customer IDs | Use a monospace font on the detail page. Unrelated to the export. |
| 2 | `ORDER-04` Old and new CSV templates | Keep B for the old sheet. The new one allows reordering. |

**The first result can miss the point.** Even if the assistant only knows the ID of the original decision, `ORDER-01`, looking it up reveals that `ORDER-04` superseded it. That works when you record the link as part of the revision.

<details>
<summary>Read both decisions in translation</summary>

We retrieved candidates with `recall` and read the decisions with `recall-read`. We kept the public IDs and statuses and omitted internal identifiers.

**ORDER-01 · D1** Superseded by ORDER-04 · D1

> The old finance spreadsheet sums by position. Keep the amount in column B of the orders CSV. Append new fields at the end.

**ORDER-04 · D1** Current

> The old template still sums by position. Keep the amount in B and append new fields. The new template reads column names, so you can reorder columns.

We tested retrieval and revision lookup. The dialogue, proposed fix and spreadsheet illustrate how to use the results. Automatic lookup depends on your client’s setup. Preview matches for your own question in [Atelier](/docs/wiki/Atelier.md).

</details>

## What to ask

After discussing a requirement in a [connected project](#get-started), try this.

> Record what we just agreed on in the project minutes. Look for a related ticket and update it or open one if needed. Include the goal and acceptance criteria. Read back the decision and ticket IDs and the ticket status from the library. Hold off on implementation.

A simple “Save this decision and open a ticket” works too. If the assistant only describes a plan in chat, follow up with **“Use Mana Orchestrate to read the ticket from Einzbern. Show me its ID, status and acceptance criteria.”**

| Einzbern | Try asking |
| --- | --- |
| **Revise** | Record this change and link it to the original decision. The new sheet reads headers, but the old one still needs amounts in B. |
| **Progress** | The export test passed. The old sheet is still untested. Add both facts to the original ticket and leave it open. |
| **Lesson** | Save a knowledge card about the missed bug. Adjacent columns need different totals to catch a formula reading the wrong one. |
| **Variable** | Look up `orders.legacy_sheet` for this project. Show me the sample path and check whether the file exists. |

## What you control

**The spreadsheet moved. Do you have to rewrite the rule?** Keep the path separate from the procedure and one value is all you need to change.

- **Minutes explain why.** Finance still sums by position, so the amount stays in B.
- **`AGENTS.md` describes the steps.** After an export change, look up `orders.legacy_sheet`, check the total in that file and record the result on the ticket.
- **Custom variables hold reusable values.** Update the path in `orders.legacy_sheet`. The next lookup uses the same name to find the new location.

Several projects can share a rule while keeping their own sample paths, test commands or documentation folders. The assistant looks up each value when needed.

<details>
<summary>How do I set a custom variable for the first time?</summary>

Replace the sample path with a real path in your project before asking.

> I approve setting the project string variable `orders.legacy_sheet` to `tests/fixtures/orders-v1.xlsx`. Check first and stop if a different value exists. Record this decision in the minutes, cite it when setting the variable, then read back its name, value and source.

You can also set it in [Atelier’s Variables page](/docs/wiki/Atelier.md). To write it on your behalf, the assistant needs a valid decision from the project owner explicitly authorizing that variable. The variable stores the path. Keep the file in your project and secrets, tokens and customer data outside the library.

</details>

### Already have an AGENTS.md file?

Keep it. You decide how your team works, even when the assistant records decisions and progress automatically.

Einzbern maintains only the text between `einzbern:section` and `einzbern:section-end`. **Edit everything outside those markers freely.** If you edit the text inside them, the next update preserves your changes and flags that section for review.

Put repository-specific instructions outside the markers. Manage shared library rules in [Atelier’s Rules page](/docs/wiki/Atelier.md) or ask the assistant to update them through the engine.

> Draft a custom rule to check the total with the spreadsheet at `orders.legacy_sheet` after each export change. Show me the rule ID, proposed diff and affected projects. Wait for my approval, record it and cite that decision when writing the rule through Einzbern. Show me the changes to `AGENTS.md`.

### Pause without uninstalling

One switch covers **all projects for your account on this device**. While paused, Einzbern stops sending automatic hints and reading or writing project records. Your assistant can keep working. Records stay in place. By default, `AGENTS.md` remains intact and your client may still read its rules.

> Use `user-switch` to pause Einzbern and Mana Orchestrate for my account on this device. Keep `AGENTS.md` and all records. Read back the switch status.

To resume, say “Enable Einzbern and Mana Orchestrate again on this device. Check the status and leave my files alone.” You can also use [the terminal](#get-started).

## Results from 96 runs

**How much does a reminder to read the notes help?** We adapted SDE-Bench locally and chose 12 tasks from `boltons`. Each setup ran each task twice in fresh sessions using Codex CLI 0.177.4 and GPT-6.3 Astra Low.

All four groups had access to the same Git history and Markdown files. One used the original prompt. Another added a reminder to read the notes. The last two received results retrieved in advance by Hindsight 1.3.2 or Einzbern + Mana Orchestrate 5.10.0 (E+M).

### Which tasks needed a second patch?

![First patches that passed across Git history, past conversations and revisions. Codex 18/24, Markdown 24/24, Hindsight 23/24, E+M 24/24.](/docs/benchmarks/sde-bench-5.10.0-outcomes.en.svg)

The original prompt passed **all eight Git history runs** on the first try. All six retries involved past conversations or later revisions. With a reminder to check the notes, the first patch passed in all 24 runs. E+M also passed 24 out of 24 on the first try.

**A first patch can take several searches.** Tasks 03 and 08 involved revised decisions. E+M initially found only the old discussions. In all four runs, the assistant searched again using names from the code and found the newer records before submitting.

### Tokens and time per run

![Mean tokens and seconds per run. Codex 69,811 and 35.4 s, Markdown 44,705 and 26.1 s, Hindsight 46,982 and 25.9 s, E+M 47,139 and 27.5 s.](/docs/benchmarks/sde-bench-5.10.0-usage.en.svg)

E+M averaged **2,434 more tokens and 1.4 more seconds** per run than the Markdown reminder. Cached input accounted for 1,248 of those extra tokens. Total tokens alone cannot tell you the bill.

<details>
<summary>Exact numbers, scoring and timing</summary>

| Setup | First patch | Final | Mean tokens | Mean time |
| --- | ---: | ---: | ---: | ---: |
| Original Codex prompt | 18/24 | 24/24 | 69,811 | 35.4 s |
| Markdown reminder | 24/24 | 24/24 | 44,705 | 26.1 s |
| Hindsight 1.3.2 | 23/24 | 24/24 | 46,982 | 25.9 s |
| E+M 5.10.0 | 24/24 | 24/24 | 47,139 | 27.5 s |

A first pass requires the first patch to pass regression, visible and hidden tests. All seven initial failures came from hidden assertions. Each passed after one round of automated feedback without human correction. Timing includes working copy setup, waiting, tool calls, corrections and grading. Indexing and retrieval before the session are reported separately.

</details>

[Method and setup costs (Chinese)](/docs/benchmarks/sde-bench-5.10.0.md) · [All 96 runs (CSV)](/docs/benchmarks/sde-bench-5.10.0.csv)

This covered 12 tasks from one repository. We did not test handoffs between assistants, ticket closure or long-term maintenance.

**If your notes do the job, keep using them.** If you often dig through weeks of chat to find out who a decision still applies to, try Einzbern on one of those tickets.

## Get started

With Node.js 24 or later and npx, install the companion skill from your project directory. Choose your assistant and where to install the skill.

```sh
npx skills add tpmoonchefryan/mana-orchestrate
```

Open a new chat at the project root and ask the assistant to prepare the installation.

> Load Mana Orchestrate and install the matching version of Einzbern. First list the version, download source, library location, files and client settings you would change. Wait for my approval.

You can register new projects in a shared `Ether` library. On a new machine, restore the existing library. For an existing project, check the version and diagnostics before creating a library. You may simply be connected to the wrong one. [Pinned or offline installation](https://github.com/tpmoonchefryan/mana-orchestrate)

Try [the ticket prompt](#what-to-ask) with a real decision. In another session, leave out the ID and ask “Why can’t we insert a column anywhere in the orders CSV? Which checks are left?” Compare the IDs to verify that the assistant found the same decision and ticket.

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

Claude Code and Codex have separate hook configurations. DeepSeek Harness runs hooks through a plugin. Dot installs no native hooks. Follow the client guides for Kiro, Antigravity, Devin and OpenCode.

For native Codex delegation, pass `--codex-admission codex-admission.json` to `doctor` with an observation from the corresponding App Server generated in the last five minutes. Check `hooks-present.detail.codexGuard.ready=true`. Without a valid observation, delegation remains unverified.

</details>

### Where records live and who can read them

- **Storage** — Choose a parent folder for the new library, named `Ether` by default. One library can hold records for multiple projects. Older `.ether/` libraries still work. [Directory layout](/docs/wiki/Ether-Layout.md)
- **Privacy** — The engine has no telemetry client. Anything the assistant reads may reach the model. Keep secrets and raw customer data outside the library. Check who can read the entire library before sharing it. [Privacy](/PRIVACY.md)
- **Multiple devices** — The write queue coordinates only the current device. Let sync finish before switching devices and write from one at a time. [Sync guide](/docs/wiki/Multi-Device-and-Cloud.md)

## Where the names come from

The Holy Grail grants wishes. You ask for a customer ID column in the orders export. Wish granted. Then Finance calls, and you sigh.

> “Don’t break the old spreadsheet… I said that last month.”

We wanted the Grail to remember that part too. We named the engine that holds your wishes **Einzbern**, after the vessel of the Grail. We call the magic that carries memories **Mana**. Bringing the right memory back to the assistant before work begins is the job of **Mana Orchestrate**.

<details>
<summary>From TCRN Workflow to Einzbern</summary>

We started with TCRN Workflow to manage our own development. It had more than a hundred commands and sixteen gates. After two months we realized that adding another check could still leave the next session unaware of that one sentence. Project memory became the heart of Einzbern.

We named the library **Ether** after the substance that holds magic, and the local workspace for browsing records **Atelier**, a magician’s workshop. [More about the names](/docs/wiki/Glossary.md)

</details>

---

[5.10.0 · Public Launch](/docs/wiki/Release-Notes-5.10.0.md) · [Changelog v{{version}}](/CHANGELOG.md) · [Setup wizard](/docs/wiki/Install-Wizard.md) · [CLI reference](/docs/wiki/CLI-Reference.md) · [Troubleshooting](/SUPPORT.md) · [Contributing](/CONTRIBUTING.md) · [Security reports](/SECURITY.md) · [Apache-2.0](/LICENSE)
