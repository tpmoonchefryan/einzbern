# Mana Orchestrate

在新会话里接着修昨天的缺陷时，可以让助手先查上次失败的测试。Mana Orchestrate 是给编程助手用的技能，负责引导安装、查询和记录。[Einzbern](https://github.com/tpmoonchefryan/einzbern) 是在本机运行的引擎，管理项目的工单、决策和知识卡。

**简体中文** · [English](docs/README.en.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md) · [Français](docs/README.fr.md)

![release](https://img.shields.io/badge/release-{{version}}-blue?style=flat-square)

## 让助手找到技能

先准备 Git、Node.js 24.0.0 或更高版本和 npx。

在项目目录用 `npx skills add tpmoonchefryan/mana-orchestrate` 安装当前技能，按提示选择助手和安装范围。要复现本页版本，请在项目外的空目录运行下面两条命令并选择全局安装。如果只想对单个项目启用，请在该项目中执行第二条命令，把路径换成克隆目录的实际位置。

```sh
git clone --branch v{{version}} --depth 1 https://github.com/tpmoonchefryan/mana-orchestrate
npx skills add ./mana-orchestrate
```

在宿主里新开会话，先确认它能找到技能。可以这样说。

> 加载 `mana-orchestrate`，告诉我你找到了哪个安装指南。暂时不要下载或写入文件。

助手应能指出 `references/install.md`。如果它找不到，检查安装时选的是当前项目还是全局目录，以及宿主实际读取的技能路径。

## 在当前项目启用 Einzbern

> 为当前项目安装 Einzbern {{version}}。先列出记忆库的位置、要接入的宿主和将改动的文件，等我确认。

向导会集中询问尚未确定的选项。下载引擎前要征得同意。也可以提供本地发行包和配套的 `.sha256` 文件。执行前核对项目根目录、共享记忆库 `Ether` 的位置和宿主配置，尤其留意会影响其他项目的全局设置。

**已有用户**可以直接要求助手检查当前版本并给出更新计划。更新技能后仍要核对引擎版本。换设备沿用原库时选择恢复。只有接入配置损坏时可先尝试修复，升级异常时可请求回退到上一版引擎。

## 核对安装结果

在已登记的项目根目录，按所用终端选一组命令。若引擎装在自定义位置，先将 `EINZBERN_HOME` 设为实际设备目录。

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

1. **引擎**。前两条 Node 命令应分别返回 `ENGINE_LIST_READY` 和 `CLI_CATALOG_READY`，且 `current.version` 应为 `{{version}}`。启动失败时先检查 Node.js 版本和启动文件位置。
2. **项目**。`doctor` 检查本机登记、技能副本和接入配置。若检查失败，保留失败项的名称和原因码，请助手据此提出修复方案。
3. **宿主**。新开会话，请助手按当前宿主的诊断指南核实钩子是否实际运行。Claude Code、Codex、Kiro、Antigravity 和 DeepSeek Harness 的接入方式各异。Kiro CLI 与 IDE 需分开验证。对 Codex，只有拿到当前客户端的实际准入记录后，才用 `--codex-admission` 将其交给 `doctor`。缺少记录时，派发权限仍待确认。

## 从一次失败的测试接着做

> 找到导出空表失败的工单。上次试过什么？先列出仍然失败的测试，附上记录来源。

> 只重跑这个用例。把命令、结果和还没验证的部分写回原工单，读回给我看。

换一个会话，指定同一项目和工单，请助手说出下一步。写入前删去令牌和客户数据，分享诊断结果时也要遮盖私人路径。

[安装](/skill/mana-orchestrate/references/install.md) · [更新](/skill/mana-orchestrate/references/update.md) · [诊断](/skill/mana-orchestrate/references/doctor.md) · [卸载](/skill/mana-orchestrate/references/uninstall.md)
