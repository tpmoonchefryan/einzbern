# Mana Orchestrate

When you pick up a bug in a new session, ask your coding assistant which test failed last time. Mana Orchestrate is the skill that guides the assistant through setup, lookup and recording results. [Einzbern](https://github.com/tpmoonchefryan/einzbern) is the local engine that manages project work items, decisions and knowledge cards.

[简体中文](../README.md) · **English** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md)

![release](https://img.shields.io/badge/release-{{version}}-blue?style=flat-square)

## Make the skill available

You need Git, Node.js 24.0.0 or later and npx.

Run `npx skills add tpmoonchefryan/mana-orchestrate` in your project to get the current skill. Select the assistant and installation scope. For this exact release, run the following commands in an empty directory outside the project and choose global installation. For a project-only install, run the second command in your project with the path to the clone.

```sh
git clone --branch v{{version}} --depth 1 https://github.com/tpmoonchefryan/mana-orchestrate
npx skills add ./mana-orchestrate
```

Open a new session in your host and try this request.

> Load `mana-orchestrate` and tell me which installation guide you found. Hold off on downloads and file changes.

The assistant should identify `references/install.md`. If it cannot, check whether you installed the skill globally or for this project and which directories your host searches.

## Set up Einzbern for this project

> Install Einzbern {{version}} for this project. Show me the library location, hosts to connect and files to change. Wait for my confirmation.

The wizard groups the remaining questions together. Downloading the engine requires permission. You can also supply a local release archive and its `.sha256` file. Before applying the plan, check the project root, the shared `Ether` library location and host settings, especially global changes that affect other projects.

**Already using Einzbern?** Ask for the current version and an update plan. Check the engine version even after updating the skill. Choose restore to reuse your library on another device. If only the integration is broken, try a repair. If an upgrade goes wrong, ask to roll back to the previous engine.

## Verify the installation

Run one block from the registered project root in your preferred shell. For a custom installation, set `EINZBERN_HOME` to the device directory first.

**POSIX**

```sh
EINZBERN_LAUNCHER="${EINZBERN_HOME:-$HOME/.einzbern}/engine/einzbern.mjs"
node "$EINZBERN_LAUNCHER" engine-list
node "$EINZBERN_LAUNCHER" commands
node "$EINZBERN_LAUNCHER" doctor --project .
```

**PowerShell**

```powershell
$einzbernHome = if ($env:EINZBERN_HOME) { $env:EINZBERN_HOME } else { Join-Path $HOME ".einzbern" }
$launcher = Join-Path $einzbernHome "engine\einzbern.mjs"
node $launcher engine-list
node $launcher commands
node $launcher doctor --project .
```

1. **Engine**. The first two Node commands should return `ENGINE_LIST_READY` and `CLI_CATALOG_READY` respectively. Check that `current.version` is `{{version}}`. If startup fails, check the Node.js version and launcher path.
2. **Project**. `doctor` checks local registration, skill copies and integration settings. If a check fails, give the assistant the check name and reason code and ask for a repair plan.
3. **Host**. In a new session, ask the assistant to follow the host’s diagnostic guide and verify that the hooks actually ran. Integration varies across Claude Code, Codex, Kiro, Antigravity and DeepSeek Harness. Check Kiro CLI and the IDE separately. For Codex, pass an admission record to `doctor` with `--codex-admission` only when you have an actual observation from the current client. Without it, permission to dispatch agents remains unverified.

## Resume work on a failing test

> Find the issue about exporting an empty table. What did we try last time? List the tests still failing and cite the records.

> Rerun just that case. Add the command, result and remaining checks to the same issue and read the entry back to me.

In another session, name the same project and issue and ask what comes next. Remove tokens and customer data before recording results. Redact private paths before sharing diagnostics.

[Install](/skill/mana-orchestrate/references/install.md) · [Update](/skill/mana-orchestrate/references/update.md) · [Diagnostics](/skill/mana-orchestrate/references/doctor.md) · [Uninstall](/skill/mana-orchestrate/references/uninstall.md)
