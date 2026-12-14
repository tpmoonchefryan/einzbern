# ![Mana Orchestrate](docs/mana-orchestrate.svg)

<div align="center">

**让下一位助手知道，昨天的工单还差哪一步。**

**简体中文** · [English](docs/README.en.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md) · [Français](docs/README.fr.md)

[怎么开口](#怎么开口) · [交接示例](#试一次交接) · [安装](#安装) · [排查](#接入检查) · [命名故事](#名字的来历)

</div>

Mana Orchestrate 是编程助手使用 [Einzbern](https://github.com/tpmoonchefryan/einzbern) 的技能。它告诉助手什么时候查项目记录、到哪里找决定原文、测试结果该写回哪张工单。换一个接入同一本地项目库的助手，也能接着查。你可以[自己定规则、设变量或暂停使用](#哪些由你决定)。

## 怎么开口

[安装](#安装)并接入项目后，直接说你想查什么、要写到哪里。如果希望明确指定工具，可以在请求前加一句 **“请加载 Mana Orchestrate，用 Einzbern 处理。”**

**讨论刚结束，想把需求落到工单上**

> 按照我们刚刚的对话为本项目落链开单。把已确认的决定记入纪要，优先补充已有工单。写完请从库里读回编号、状态和验收条件，先不开工。

我们在隔离库里用 5.10.0 验证了这组操作。新建的示例工单 `ORDER-INIT-01` 读回为 `planned`，关联纪要 `ORDER-MIN-01`。这时可以明确地说 **“已开单，尚未开工。”**

| Einzbern | 可以这样说 |
| --- | --- |
| **查证** | 找出订单导出最近一次决定，附上原文和编号。先别改文件或工单。 |
| **接手** | 查本项目还有哪些工单没关。把能结案的、还缺验证的和需要我决定的分开列。 |
| **复盘** | 把刚才确认的漏测原因和复现步骤记成知识卡，已有同类卡片就先给我看。 |
| **变量** | 查 `orders.legacy_sheet` 的值和来源。没有设置就告诉我，别猜文件路径。 |

## 哪些由你决定

**哪些事让助手每次都做？** 除了自动记录决定和进度，你还可以直接在自己的 `AGENTS.md` 里写下验收规则。

> 每次改订单导出后，读取项目变量 `orders.legacy_sheet`，用它指向的旧表核对金额合计，把结果记回工单。

Einzbern 只维护 `einzbern:section` 和 `einzbern:section-end` 标记之间的部分。标记外可以自由编辑。如果你手动改了标记内的正文，引擎下次更新文件时会保留改动，把这段标为待处理。

如果团队在同一记忆库里已经有一条共用规则，也可以让助手通过引擎修改。

> 请查一下“旧表验收”这条自定义规则，给我看加上“把验算结果记回工单”后的全文，以及会影响哪些项目。等我确认后，把决定记入纪要。用 Einzbern 修改规则时引用这条决定，再给我看 `AGENTS.md` 的变化。

**哪些值不用每次都告诉助手？** 比如样本路径、测试命令、文档目录。把它们存成项目的自定义变量，换个会话也能按名字查。以后旧表挪了位置，只需更新 `orders.legacy_sheet`，验收规则照旧。

<details>
<summary>把常用的测试样本路径设成自定义变量</summary>

把示例路径换成项目里实际存在的文件，再对助手说。

> 我确认把本项目的自定义变量 `orders.legacy_sheet` 设为字符串 `tests/fixtures/orders-v1.xlsx`。先查现有值，有冲突就停下来。请记录这个决定，引用它写入变量，再从库里读回结果。

助手写入配置需要引用项目负责人对该变量的有效决定。你也可以在 Atelier 的变量页直接设置。新会话里让助手用 `variable-list` 核对值和来源，再检查文件。写入路径不会复制样本，也不会创建同名的环境变量。

</details>

**想暂时停用？** 本机当前用户的所有项目共用一个开关。无需卸载，记录照常保留。

> 请用 `user-switch` 在本机全局暂停 Einzbern 和 Mana Orchestrate，保留 `AGENTS.md`，然后读回状态。

暂停后，Einzbern 停止自动提示和项目记录的读写。助手仍能工作，客户端也可能照常读取保留的 `AGENTS.md`。恢复时说“请重新启用本机的 Einzbern 和 Mana Orchestrate，核对状态，先别改文件”，或用[终端命令](#接入检查)。

## 试一次交接

**昨天的助手说“修好了”。今天换个会话，你想知道这张工单到底关了没有。**

拿一张订单导出工单举例。客户编号已经加上，导出测试也通过了。但财务旧表按列号取金额，还得确认新增的列没让它算错。

![同一工单的示例。导出测试通过时还缺旧表验证，核对合计且满足结案条件时可以结案，执行结案并读回 done 后才确认已关闭。](docs/handoff.zh.svg)

在已经接入的项目里，换成你自己的工单，试试下面三句话。

**① 先查旧约定**

> 只读查询。找到给订单导出加客户编号的工单。为什么旧表的金额要留在 B 列？请引用当前有效的决定，列出还没有结果的验收项。

**② 补上缺的那次验证**

> 从 `orders.legacy_sheet` 找到旧表，用副本导入 120 元和 80 元这两笔示例订单，核对合计是不是 200 元。把样本路径、操作和实测值写回原工单。如果找不到旧表，就留下待验项。

**③ 换个会话，看看能不能接上**

> 订单导出那张工单现在是什么状态？请读回工单编号、最后一次测试的结果和剩余事项。只查询，不改状态。

对照两次会话里的工单编号。`closureReady` 表示工单是否具备结案条件。确认授权并执行结案后，重新读取工单，状态为 `done` 才能回答“已经关了”。

## 安装

准备 Git、Node.js 24 或更高版本和 npx。在项目目录运行下面的命令，选择助手和安装范围。

```sh
npx skills add tpmoonchefryan/mana-orchestrate
```

<details>
<summary>固定安装 v{{version}}，或使用本地引擎包</summary>

上面的命令跟踪默认分支。要固定版本，在项目外的空目录运行下列命令并选择全局安装。若只给一个项目用，在项目目录执行第二条命令，把路径换成实际克隆位置。

```sh
git clone --branch v{{version}} --depth 1 https://github.com/tpmoonchefryan/mana-orchestrate
npx skills add ./mana-orchestrate
```

如果已有同版 Einzbern 发行包，可以把本地压缩包及配套的 `.sha256` 文件交给向导。更新技能后仍要核对引擎版本。

</details>

新开会话，让助手先确认它读到了技能。

> 加载 `mana-orchestrate`。说说你找到了哪个安装指南，暂时不要下载或写入文件。

它应能指出 `references/install.md`。然后回到项目根目录，请它准备安装计划。

> 安装与技能同版的 Einzbern。先列出版本、下载来源、记忆库位置、要改的文件和会影响其他项目的设置，等我确认。

如果项目已有记录，先检查本机登记的库。换电脑时选[恢复原库](/skill/mana-orchestrate/references/restore.md)，不要用新建空库来处理“找不到记录”。

## 接入检查

| 你看到了什么 | 下一步查什么 |
| --- | --- |
| 助手找不到技能 | 确认安装范围和客户端实际读取的技能目录。 |
| 技能加载了，引擎起不来 | 检查 Node.js、`EINZBERN_HOME` 和启动器路径。 |
| 引擎能跑，查不到昨天的工单 | 用工单编号直接查询，核对项目和记忆库的对应关系。 |
| 手动查得到，新会话没有自动提示 | 查当前客户端的钩子或插件是否运行。自动提醒和侧栏显示还需要客户端支持。 |

Claude Code 与 Codex 分别配置钩子，DeepSeek Harness 通过插件接入。Kiro 的 CLI 和 IDE 要分开检查。Antigravity、Devin、OpenCode 和 Dot 的能力各异，请按对应客户端的指引验证。

<details>
<summary>用命令检查接入、暂停或恢复 · POSIX / PowerShell</summary>

在已登记的项目根目录选择一组命令。若使用自定义设备目录，先设置 `EINZBERN_HOME`。

`user-switch --action status` 只查状态。要暂停，把这一行的 `status` 换成 `disable`，恢复时换成 `enable`。再查 `status`，`enabled` 为 `false` 表示已暂停，为 `true` 表示已启用。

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

前两条 Node 命令应分别返回 `ENGINE_LIST_READY` 和 `CLI_CATALOG_READY`。固定安装本页版本时，核对 `current.version` 为 `{{version}}`。`doctor` 检查本机登记、技能副本和接入配置。如果失败，把检查名和原因码交给助手排查。

验证 Codex 原生派工时，只有拿到当前客户端的实际准入记录，才用 `--codex-admission` 交给 `doctor`。缺少记录时，派工权限仍待确认。

</details>

助手读到的内容可能进入模型上下文。记录前删去密钥和客户原始数据。分享诊断结果时也请遮盖私人路径。

## 名字的来历

圣杯能替人实现愿望。可昨天许愿时补的那句“别弄坏旧报表”，今天换个助手，谁来提醒它？

我们把项目记忆比作魔力，叫 **Mana**。动手前，让那句约定从项目库来到助手眼前。验收后，再把旧表里算出的 200 元送回工单。安排魔力何时流向哪里，就是 **Orchestrate** 的意思。

---

**偶尔修几个 Bug，一份维护良好的 Markdown 文件可能就够了。** 我们从一个仓库挑了 12 道题，做了 96 次对照。提示查 Markdown 和使用 Einzbern + Mana Orchestrate 5.10.0 的两组，首次通过数都是 24/24。后者平均每次多用 2,434 个答题 Token、多花 1.4 秒。[查看四组实测和测试范围](https://github.com/tpmoonchefryan/einzbern)

[安装](/skill/mana-orchestrate/references/install.md) · [更新](/skill/mana-orchestrate/references/update.md) · [诊断](/skill/mana-orchestrate/references/doctor.md) · [卸载](/skill/mana-orchestrate/references/uninstall.md) · [Apache-2.0](/LICENSE)
