# ![Mana Orchestrate](docs/mana-orchestrate.svg)

<div align="center">

**让下一位助手知道，昨天的工单还差哪一步。**

**简体中文** · [English](docs/README.en.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md) · [Français](docs/README.fr.md)

[功能](#助手可以为你做什么) · [示例](#怎么开口) · [交接](#试一次交接) · [协作](#单助手与多代理) · [兼容性](#客户端兼容性) · [安装](#安装)

</div>

Mana Orchestrate 是编程助手使用 [Einzbern](https://github.com/tpmoonchefryan/einzbern) 的技能。你用日常语言提出要求，助手从本地项目库查原文，把决定、进度和测试结果写回去。

## 助手可以为你做什么

| Mana | 直接这样说 |
| --- | --- |
| **查证** | 订单导出时，金额为什么要留在 B 列？查原文和修订。 |
| **记录** | 把刚确认的决定记入纪要。给我编号，先不开单。 |
| **接手** | 查昨天的工单，列出已测、待测和卡住的部分。 |
| **拆分** | 先列依赖关系，标出哪些任务可以并行。 |
| **收尾** | 查未关工单，分成可结案、缺验证、等我决定三组。 |
| **复盘** | 把漏测原因和复现步骤记成知识卡。 |
| **变量** | 查 `orders.legacy_sheet` 的值和来源，别猜路径。 |

[拆单](#怎么拆单) · [规则与变量](#哪些由你决定) · [排查](#接入检查) · [隐私](#数据与隐私) · [命名](#名字的来历)

## 怎么开口

[安装](#安装)并接入项目后，直接说要查什么、写到哪里。想明确指定工具，就加一句“请加载 Mana Orchestrate，用 Einzbern 处理”。

> 按照我们刚刚的对话为本项目落链开单。把确认的决定记入纪要，优先补充已有工单。写完读回编号、状态和验收条件。先不开工。

**已开单，尚未开工。** 5.10.0 隔离库的读回结果如下。

- 工单 `ORDER-INIT-01` 关联了纪要 `ORDER-MIN-01`。
- 工单状态为 `planned`，已列出验收条件。

## 怎么拆单

**只补一项验证**

> 找到负责旧表兼容的工单，把“金额仍在 B 列”补进验收条件。找不到先告诉我，不另开单。

**交付一整套对账功能**

> 财务要按客户对账，旧报表还得能用。先查已有工单，再按 INIT、EPIC、STORY 给我一份拆分草案。标出能复用的工单和可并行的任务。先不写入，也不开工。

| 层级 | 草案示例 |
| --- | --- |
| **INIT** | **整体目标**　财务能按客户对账，旧报表仍可使用。 |
| **EPIC** | **分工**　订单导出提供客户编号和金额，对账汇总按客户分组求和。 |
| **STORY** | **可验证的改动**　新增客户编号后，旧表仍能从 B 列读到金额。 |

<details>
<summary>草案确认后，怎么派工、交接和验收？</summary>

**派工**

> 按确认的草案补充工单。先约定导出列和样本，再把互不依赖的任务分给子代理。把实际分工、结果和未验项写回对应工单。

**换个会话接手**

> 从按客户对账的 INIT 查起。列出每个 EPIC 下已完成和待验证的 STORY，附上工单编号和测试结果。只查询。

**整体验收**

> 两个 EPIC 都就绪后，请独立验收整个 INIT。用两笔样本订单，核对客户 1301 的小计为 120 元、客户 1302 的小计为 80 元，订单总额和旧表合计均为 200 元。报告实测值和剩余事项，先别关单。

</details>

## 试一次交接

**昨天说“修好了”，订单导出这张工单到底关了吗？** 导出测试已过，财务旧表按列号求和，还要核对新增客户编号后金额是否算对。

![同一工单的示例。导出测试通过时还缺旧表验证，核对合计且满足结案条件时可以结案，执行结案并读回 done 后才确认已关闭。](docs/handoff.zh.svg)

<details>
<summary>用自己的工单试一次 · 查决定、补验证、换会话</summary>

**① 先查旧约定**

> 只读查询。找到给订单导出加客户编号的工单。为什么旧表的金额要留在 B 列？请引用当前有效的决定，列出还没有结果的验收项。

**② 补上缺的那次验证**

> 从 `orders.legacy_sheet` 找到旧表，用副本导入 120 元和 80 元这两笔示例订单，核对合计是不是 200 元。把样本路径、操作和实测值写回原工单。如果找不到旧表，就留下待验项。

**③ 换个会话，看看能不能接上**

> 订单导出那张工单现在是什么状态？请读回工单编号、最后一次测试的结果和剩余事项。只查询，不改状态。

对照两次会话里的编号，确认查的是同一张工单。换客户端时也要接入同一项目库。

</details>

验收通过且 `closureReady` 为 `true`，表示**具备结案条件**。在授权范围内执行结案，重新读取同一张工单，状态为 `done` 才能说**已经结案**。

## 单助手与多代理

当前助手就能查记录、写纪要、跟踪工单。是否派子代理、是否按档位选模型，可以分别决定。

- **独立完成**　请在当前会话修改和测试，写回结果，不派子代理。
- **并行协作**　请让两个子代理分别检查导出逻辑和旧表公式，收齐结果后汇总到原工单。
- **经济协调（可选）**　请在 Codex 另开经济协调对话，按配置的档位派工。完成后把工单编号、验收结果和实际状态发回本对话。

<details>
<summary>什么情况下可以并行？</summary>

1. **先看依赖**　互不依赖、不会同时改同一处的任务可以并行。依赖前一步结果的任务按顺序做。
2. **再看客户端**　需要实际可用的派工工具、授权和空闲名额。无法派出时，要求助手说明原因和仍待处理的任务。
3. **最后看回执**　核对派给了谁、交回了什么、哪些验证还没做。列出分工只说明已经有计划。

Codex 默认由当前对话负责。独立经济协调需要明确选择，并在设备上配置主力和经济档位。普通协作也可以让客户端自行选择模型。

</details>

## 哪些由你决定

助手可按项目约定自动记录已确认的决定。你可以继续用自己的笔记和客户端原生记忆。

**继续用自己的 `AGENTS.md`**　标记外可以自由编辑。标记内的手改内容会保留，更新时标为待处理。

<details>
<summary>自己写验收规则，或让助手修改共用规则</summary>

Einzbern 只维护 `einzbern:section` 和 `einzbern:section-end` 之间的内容。

**只在这个仓库执行**　把这条约定写在 `AGENTS.md` 的标记外。

> 每次改订单导出后，读取项目变量 `orders.legacy_sheet`，用它指向的旧表核对金额合计，把结果记回工单。

**同一记忆库里的项目共用**　可以在 Atelier 的规则页管理，也可以这样说。

> 请查一下“旧表验收”这条自定义规则，给我看加上“把验算结果记回工单”后的全文，以及会影响哪些项目。等我确认后，把决定记入纪要。用 Einzbern 修改规则时引用这条决定，再给我看 `AGENTS.md` 的变化。

</details>

**自定义变量**　把样本路径、测试命令或文档目录存成项目变量。旧表换了位置，更新 `orders.legacy_sheet` 即可。

<details>
<summary>把常用的测试样本路径设成自定义变量</summary>

把示例路径换成项目里实际存在的文件，再对助手说。

> 我确认把本项目的自定义变量 `orders.legacy_sheet` 设为字符串 `tests/fixtures/orders-v1.xlsx`。先查现有值，有冲突就停下来。请记录这个决定，引用它写入变量，再从库里读回结果。

- **自己设置**　在 Atelier 的变量页填入实际路径。
- **助手代写**　引用项目负责人对该变量的有效决定。新会话可用 `variable-list` 核对值和来源，再检查文件。
- **保存范围**　只记录路径。样本留在原处，不会创建同名环境变量。

</details>

**随时暂停，无需卸载**　对本机当前用户的所有项目生效。已有记录和文件默认保留，助手可以继续工作。

<details>
<summary>怎么暂停和恢复？暂停后还有哪些影响？</summary>

暂停期间，Einzbern 停止自动提示和项目记录的读写。客户端仍可能读取保留的 `AGENTS.md`。

> 请用 `user-switch` 在本机全局暂停 Einzbern 和 Mana Orchestrate，保留现有文件和记录，读回开关状态。

> 请重新启用本机的 Einzbern 和 Mana Orchestrate，先别改文件，读回开关状态。

</details>

## 客户端兼容性

换客户端时，接入同一项目库就能继续查记录。下表按 5.10.0 的接入配置整理。

| 客户端 | 自动召回 | 协作方式 |
| --- | --- | --- |
| Codex | 提交提示 | 子代理，可选独立经济协调对话 |
| Claude Code | 提交提示 | 原生子代理 |
| DeepSeek Harness | 插件在每步前触发 | 自动派工未验证 |
| OpenCode | V2 插件接收提示 | 后台子代理 |
| Kiro | CLI V3 提交提示 | CLI 可接任务，IDE 需单独验证 |
| Antigravity | 每轮首次调用模型前 | 交互模式可用子代理或 Swarm |
| Devin | 提交提示 | 后台子代理 |

自动召回需要启用钩子或插件。派工还要看当前会话的工具和权限。

- **未结提醒**　需客户端在进入项目或交接时查询。提醒不会启动旧任务。
- **工单侧栏**　需客户端另行接入，安装技能不会自动添加。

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

5.11.0 之后的官方发行包还需同名的 `.tar.gz.sig.json` 证明文件。离线验签失败时请停止安装。

</details>

新开会话，让助手先确认它读到了技能。

> 加载 `mana-orchestrate`。说说你找到了哪个安装指南，暂时不要下载或写入文件。

它应能指出 `references/install.md`。然后回到项目根目录，请它准备安装计划。

> 安装与技能同版的 Einzbern。先列出版本、下载来源、记忆库位置、要改的文件和会影响其他项目的设置，等我确认。

如果项目已有记录，先检查本机登记的库。换电脑时选[恢复原库](/skill/mana-orchestrate/references/restore.md)，不要用新建空库来处理“找不到记录”。

## 接入检查

新开会话，用编号查一张旧工单。核对原文后，再试一次不提供编号的提问。

<details>
<summary>找不到技能、工单或自动提示时，先查哪里？</summary>

| 你看到了什么 | 下一步查什么 |
| --- | --- |
| 助手找不到技能 | 确认安装范围和客户端实际读取的技能目录。 |
| 技能加载了，引擎起不来 | 检查 Node.js、`EINZBERN_HOME` 和启动器路径。 |
| 引擎能跑，查不到昨天的工单 | 用工单编号直接查询，核对项目和记忆库的对应关系。 |
| 手动查得到，新会话没有自动提示 | 查当前客户端的钩子或插件是否运行。自动提醒和侧栏显示还需要客户端支持。 |

</details>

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

## 数据与隐私

- **写入前**　删去密钥、令牌和客户原始数据。助手读到的内容可能进入模型上下文。
- **共享前**　确认谁能读取整个记忆库。分享诊断结果时遮盖私人路径。

## 名字的来历

圣杯能替人实现愿望。可昨天许愿时补的那句“别弄坏旧报表”，今天换个助手，谁来提醒它？

我们把项目记忆比作魔力，叫 **Mana**。动手前，让那句约定从项目库来到助手眼前。验收后，再把旧表里算出的 200 元送回工单。安排魔力何时流向哪里，就是 **Orchestrate** 的意思。

---

**偶尔修几个 Bug，维护良好的 Markdown 可能就够了。**

- **首个补丁**　单仓 12 题，四组共 96 次作答。Markdown 提示组与 Einzbern + Mana Orchestrate 5.10.0 组各答 24 次，首个补丁全部通过。
- **答题开销**　后者平均每次多用 2,434 个 Token，多花 1.4 秒。
- **测试范围**　这轮没有测跨端交接、派工和结案。[查看实测与图表](https://github.com/tpmoonchefryan/einzbern)

[安装](/skill/mana-orchestrate/references/install.md) · [更新](/skill/mana-orchestrate/references/update.md) · [诊断](/skill/mana-orchestrate/references/doctor.md) · [卸载](/skill/mana-orchestrate/references/uninstall.md) · [Apache-2.0](/LICENSE)
