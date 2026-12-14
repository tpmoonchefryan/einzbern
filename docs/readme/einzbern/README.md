# Einzbern

Einzbern 是给编程助手用的项目记忆引擎。换一个会话继续开发时，你能查到上次为什么这样改、决定出自哪里、哪些测试还没跑。[Mana Orchestrate](https://github.com/tpmoonchefryan/mana-orchestrate) 是助手调用引擎的技能，负责引导安装、检索和记录。两者按同一版本发布。

**简体中文** · [English](docs/README.en.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md) · [Français](docs/README.fr.md)

![release](https://img.shields.io/badge/release-{{version}}-blue?style=flat-square)

## 第一次使用

准备 Node.js 24.0.0 或更高版本和 npx。在项目目录运行下方命令，选择正在使用的编程助手和安装范围。需要固定版本或离线安装时，请看 [Mana Orchestrate 的安装说明](https://github.com/tpmoonchefryan/mana-orchestrate)。

**POSIX / PowerShell**

```sh
npx skills add tpmoonchefryan/mana-orchestrate
```

回到项目根目录，让助手加载 Mana Orchestrate，然后发出请求。

> 请安装与技能同版的 Einzbern。先列出项目库的位置、要改的文件和宿主设置，等我确认再执行。

下载引擎前确认版本和来源。已有同版离线包时，可以直接交给向导。新项目可以新建库，换电脑接手已有项目时请恢复原库。已经在用 Einzbern 的项目，先检查当前版本和健康状况，再决定是否更新。不要用新建库的方式修复找不到记录的问题。

## 怎样知道安装成功了？

在项目根目录按终端类型选择一组命令。第一条 Node 命令验证启动器，第二条只读检查项目。

**POSIX**

```sh
EINZBERN_LAUNCHER="${EINZBERN_HOME:-$HOME/.einzbern}/engine/einzbern.mjs"
node "$EINZBERN_LAUNCHER" engine-list
node "$EINZBERN_LAUNCHER" doctor --project .
```

**PowerShell**

```powershell
$einzbernHome = if ($env:EINZBERN_HOME) { $env:EINZBERN_HOME } else { Join-Path $HOME ".einzbern" }
$launcher = Join-Path $einzbernHome "engine/einzbern.mjs"
node $launcher engine-list
node $launcher doctor --project .
```

- **引擎**　核对 `current.version` 和预期版本，再看 `engine-version` 检查是否通过。若启动器都找不到，先核对 `EINZBERN_HOME` 和 Node.js 版本。
- **宿主**　查看 `doctor` 的 `ok`、技能副本、受管段和适用的钩子检查。配置齐全后，在新会话中试一次下方的只读查询，确认助手确实能从目标库读到原文。

Claude Code 和 Codex 有各自的钩子配置。验证 Codex 原生派工还要给 `doctor` 加上 `--codex-admission codex-admission.json`，使用所属 App Server 最近五分钟生成的观测文件，并核对 `hooks-present.detail.codexGuard.ready=true`。缺少有效观测时，不能确认派工就绪。

DeepSeek Harness 通过插件运行钩子，Dot 不安装原生钩子。Kiro、Antigravity、Devin 和 OpenCode 的接入步骤和可用能力各异，请按技能中对应宿主的指引逐项验证。

## 把一次决定交给下个会话

假设你在维护订单导出功能。用户已经用表格公式读取固定列，调整列顺序会让旧表格算错。你可以先把兼容要求和验收办法记在一起。

> 把“保留 CSV 原有列顺序，新列只加在末尾”和原因写入纪要。找到已有的导出工单，关联这条决定，补上用旧表格验证的验收条件。写完把记录编号给我。

隔天开一个新会话，只提供要解决的问题，看助手能否找到同一条记录。

> 只读查询。导出列能重新排序吗？请引用决定原文和编号，检查有没有后来的修订，再告诉我工单上还缺什么证据。

检索结果只是线索。用返回的编号核对原文、适用范围和后续决定。如果查不到，先确认当前目录绑定的库，再用“CSV”或“旧表格”重查，避免把推测写成项目约定。

> 用旧表格打开新导出的文件，核对公式结果。把实际结果和复现步骤写回工单，重新读取状态。没跑的检查请单列。

只有工单回读为 `done` 才能确认状态已更新。验收时还要看结果是否满足原条件。如果旧表格不在手边，就明确记录缺少样本，保留待验项。

## 你能控制什么

项目库 `.ether/` 保存工单、纪要、知识卡和配置。可以放在项目内，也可以单独存放，由本机登记项目和库的对应关系。用 Atelier 查看记录、选择启用的项目原则。改动前检查 `AGENTS.md` 的受管段，遇到手动修改先比对差异。

引擎没有遥测客户端。助手读到的内容可能进入模型上下文，实际处理方式取决于宿主。不要把密钥或客户原始数据写进记录。共享前先确认谁能读取整个库。本机的写入队列只协调本机操作，多台设备轮流写入，交接前确认同步完成。

想临时停用时，请助手先运行 `user-switch --action status`。确认后用 `disable` 暂停当前用户的 Einzbern，用 `enable` 恢复。这个开关会影响本机该用户的所有项目，记录会保留。

## 继续使用

[安装向导](/docs/wiki/Install-Wizard.md) · [命令参考](/docs/wiki/CLI-Reference.md) · [多设备同步](/docs/wiki/Multi-Device-and-Cloud.md) · [排错](/SUPPORT.md) · [贡献](/CONTRIBUTING.md) · [安全报告](/SECURITY.md) · [隐私](/PRIVACY.md)
