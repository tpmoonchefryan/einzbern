# ![Mana Orchestrate](mana-orchestrate.svg)

<div align="center">

**Let the next assistant pick up where yesterday’s ticket left off.**

[简体中文](../README.md) · **English** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md)

[Prompts](#what-to-ask) · [Handoff](#try-a-handoff) · [Setup](#install) · [Checks](#check-the-connection) · [Our name](#where-the-names-come-from)

</div>

Mana Orchestrate is the skill that helps coding assistants use [Einzbern](https://github.com/tpmoonchefryan/einzbern). It guides them on when to check project records, where to find the original decision and which ticket to update with test results. Another assistant can pick up the work from the same local library. You can [set your own rules and variables or pause at any time](#what-you-control).

## What to ask

After [installation](#install) and project setup, say what you want to look up and where to save it. To specify the tools, start with **“Load Mana Orchestrate and use Einzbern for this.”**

**Turn the discussion you just finished into a ticket**

> Record our decisions in the project minutes. Update an existing ticket for this work or open one if needed. Read back the ticket ID, status and acceptance criteria from the library. Don’t start work yet.

We checked these operations in an isolated 5.10.0 library. The new example ticket `ORDER-INIT-01` came back as `planned`, linked to `ORDER-MIN-01`. That means **“Ticket opened. Work hasn’t started.”**

| Einzbern | Try asking |
| --- | --- |
| **Verify** | Find the latest decision about order exports. Quote the source and its ID. Leave files and tickets unchanged. |
| **Resume** | List open tickets for this project. Separate those ready to close, those missing checks and those awaiting my decision. |
| **Learn** | Capture the cause of the missed test and the reproduction steps in a knowledge card. Show me any similar card first. |
| **Variable** | Check the value and source of `orders.legacy_sheet`. If unset, say so and leave the path unknown. |

## What you control

**What should happen every time?** Alongside automatic updates to decisions and progress, you can specify your own acceptance checks in `AGENTS.md`.

> After every change to the orders export, read the project variable `orders.legacy_sheet`. Verify the total in the spreadsheet it points to and record the result on the ticket.

Einzbern maintains only the text between `einzbern:section` and `einzbern:section-end`. **Edit everything outside those markers freely.** If you edit the text inside them, the next update preserves your changes and flags that section for review.

If your team already shares a rule through the library, ask the assistant to edit it through the engine.

> Find the custom rule for legacy spreadsheet checks. Show the full text with “record the total on the ticket” added, along with the projects affected. Wait for my approval. Record and cite my decision when updating the rule through Einzbern, then show the changes to `AGENTS.md`.

**Which values do you keep repeating?** Store sample paths, test commands and documentation folders as project variables. Look them up by name in a new session. When the old sheet moves, update `orders.legacy_sheet` and the rule still works.

<details>
<summary>Save a test file path as a custom variable</summary>

Replace the sample path with a real path in your project before asking.

> I approve setting the project string variable `orders.legacy_sheet` to `tests/fixtures/orders-v1.xlsx`. Check first and stop if a different value exists. Record this decision in the minutes, cite it when setting the variable, then read back its name, value and source.

The assistant must cite a valid decision by the project owner for this variable. You can also set it directly in Atelier. In a new session ask for `variable-list` to check the value and source, then check the file. Saving the path neither copies the file nor creates an environment variable.

</details>

**Need a break?** One switch pauses all projects for your account on this device. Your installation and records stay in place.

> Use `user-switch` to pause Einzbern and Mana Orchestrate for my account on this device. Keep `AGENTS.md` and all records. Read back the switch status.

While paused, Einzbern stops automatic hints and project record reads and writes. The assistant can keep working and the client may still read `AGENTS.md`. Say “Enable Einzbern and Mana Orchestrate again on this device, check their status and leave my files alone” or use [the terminal](#check-the-connection).

## Try a handoff

**Yesterday the assistant said “Fixed.” Today, in a new chat, you want to know whether anyone actually closed the ticket.**

The orders export now includes customer IDs and the export test passes. Finance still reads the amount by column position. Someone needs to check that the new column didn’t change the total.

![One ticket at three stages. Export tested, spreadsheet check pending. Correct total and closure criteria met. After authorized closure, the ticket reads done.](handoff.en.svg)

In a connected project, try these three prompts with one of your tickets.

**① Look up the agreement**

> Read only. Find the ticket for adding customer IDs to the orders export. Why must the old sheet keep amounts in column B? Cite the current decision and list acceptance checks still missing results.

**② Run the missing check**

> Find the old spreadsheet via `orders.legacy_sheet`. Import two sample orders for 120 and 80 yuan into a copy. Check that the total is 200 yuan. Record the path, steps and measured result on the original ticket. If the file is missing, leave the check open.

**③ Switch sessions and check the handoff**

> What’s the status of the orders export ticket? Read back its ID, the last test result and any remaining work. Leave the status unchanged.

Compare ticket IDs across sessions. `closureReady` tells you whether the ticket meets the criteria for closure. Once authorized, close it and read it back. Say “closed” only when the stored status is `done`.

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

</details>

In a new chat, check that the assistant can read the skill.

> Load `mana-orchestrate`. Tell me which installation guide you found. Don’t download or write anything yet.

It should identify `references/install.md`. Then ask from the project root for the installation plan.

> Load Mana Orchestrate and install the matching version of Einzbern. First list the version, download source, library location, files and client settings you would change. Wait for my approval.

For an existing project, check which library is registered locally. On a new machine, [restore the original library](/skill/mana-orchestrate/references/restore.md). If records are missing, check the connection before creating an empty library.

## Check the connection

| Symptom | What to check |
| --- | --- |
| The assistant can’t find the skill. | Check the installation scope and the directory your client actually reads. |
| The skill loads but the engine won’t start. | Check Node.js, `EINZBERN_HOME` and the launcher path. |
| The engine runs but yesterday’s ticket is missing. | Look it up by ID and verify which library the project uses. |
| Manual lookup works but a new chat has no hints. | Check the client’s hooks or plugin. Automatic hints and sidebar display require client support. |

Claude Code and Codex use separate hooks. DeepSeek Harness connects through a plugin. Check Kiro CLI and IDE separately. Antigravity, Devin, OpenCode and Dot have different capabilities. Follow each client’s guide.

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

Anything the assistant reads may enter the model’s context. Remove secrets and raw customer data before saving records. Redact private paths when sharing diagnostics.

## Where the names come from

The Holy Grail grants wishes. But who reminds a new assistant of the last part of yesterday’s wish, “Please don’t break the old spreadsheet”?

We call the magic of project memory **Mana**. Before the work begins, it brings that promise back from the library. After the check, it carries the total of 200 yuan back to the ticket. Deciding when and where that magic flows is what **Orchestrate** means to us.

---

**For an occasional bug fix, a well-kept Markdown file may be enough.** We ran 96 trials on 12 tasks from one repository. The Markdown reminder and Einzbern + Mana Orchestrate 5.10.0 each passed 24/24 on the first patch. The latter averaged 2,434 more tokens and 1.4 more seconds per run. [See all four groups and the limits of the test](https://github.com/tpmoonchefryan/einzbern)

[Install](/skill/mana-orchestrate/references/install.md) · [Update](/skill/mana-orchestrate/references/update.md) · [Diagnostics](/skill/mana-orchestrate/references/doctor.md) · [Uninstall](/skill/mana-orchestrate/references/uninstall.md) · [Apache-2.0](/LICENSE)
