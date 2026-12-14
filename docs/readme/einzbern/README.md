# ![Einzbern](/docs/readme/einzbern.svg)

<div align="center">

**换了对话，助手还能找回上次说好的事。**

**简体中文** · [English](docs/README.en.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md) · [Français](docs/README.fr.md)

[交接示例](#一次交接) · [怎么开口](#怎么开口) · [实测](#96-次实测) · [安装](#开始使用) · [命名故事](#名字的来历)

</div>

Einzbern 是给编程助手用的本地项目记忆引擎。它把决定、工单和经验保存在项目库里。换个助手，接入同一个库，就能查到**当初为什么这样做、后来改过什么、还有什么没验**。你可以[沿用自己的规则，随时暂停使用](#哪些由你决定)。

> **偶尔修几个 Bug？** 一份维护良好的 Markdown 文件可能就够了。写下约定和原因，提醒助手先查笔记。[看看实测结果](#96-次实测)

## 一次交接

**上次对话，你让助手记下一条约定。**

> 财务的旧报表按列号求和。以后改订单导出，金额都得留在 B 列。

**今天换了个会话，你只说了一句。**

> 给订单导出 CSV 加一列客户编号。

你没有再提 B 列。助手查到上次的决定，就知道应该**把客户编号加在末尾，改完用旧表验一遍**。

<details>
<summary>如果直接把客户编号插在金额前面，会发生什么？</summary>

![旧表始终把 B 列相加。原来的金额为 120 和 80，插入新列后，加起来的是客户编号 1301 和 1302。](/docs/readme/columns.zh.svg)

导出成功，数据一条没丢。旧表的公式 `=SUM(B2:B3)` 却把两个客户编号加成了 2,603 元。测试时，故意让客户编号之和与金额之和不同，才能发现这类错误。

</details>

### 引擎实际找到了什么

我们在独立的示例库里写了四条虚构记录，给这次交接加了一点难度。财务后来推出了按列名取数的新版报表，旧版仍在使用。

把“给订单导出 CSV 加一列客户编号。”原样交给 Einzbern 5.10.0 检索，得到两条候选。

| 返回顺序 | 找到的记录 | 读完原文才知道 |
| --- | --- | --- |
| 1 | `ORDER-02` 客户编号的显示 | 详情页用等宽字体。这条跟导出无关。 |
| 2 | `ORDER-04` 订单导出 CSV 的新旧模板 | 旧模板仍要保留 B 列，新版可以重排。 |

**最先找到的记录，未必能回答问题。** 如果助手手里只有最初的决定 `ORDER-01`，按编号回读也能看到它已被 `ORDER-04` 取代。这里的前提是，记录修订时写明了它取代哪条决定。

<details>
<summary>展开看新旧两条决定的原文</summary>

这次用 `recall` 取得候选，用 `recall-read` 读取决定。以下保留示例编号、状态和原文，省去内部标识。

**ORDER-01 · D1**　已被 ORDER-04 · D1 取代

> 财务旧表按列号求和，订单导出 CSV 的金额必须留在 B 列。新字段只能追加到末尾。

**ORDER-04 · D1**　当前有效

> 旧模板仍按列号求和，金额必须留在 B 列，新字段追加到末尾。新版按列名取数，可以重排。

这次实测覆盖了引擎的检索和修订回读。上面的对话、改法和表格是教学示例。不同客户端是否自动检索，取决于接入配置。你也可以在 [Atelier 工作台](/docs/wiki/Atelier.md) 里预览自己的问题会命中哪些记录。

</details>

## 怎么开口

在[已接入的项目](#开始使用)里，讨论完需求就可以这样说。

> 按照我们刚刚的对话为本项目落链开单。把已确认的决定记入纪要，先查有没有相关工单，有就补充，没有再新建。写清目标和验收条件，从库里读回纪要编号、工单编号和状态。先不开工。

“落链”就是把刚才谈妥的事写进项目库。也可以直接说“把这次决定记下来，给我开张工单”。如果助手只在聊天里列了计划，可以追问 **“请用 Mana Orchestrate 从 Einzbern 读回工单，给我看编号、状态和验收条件。”**

| Einzbern | 可以这样说 |
| --- | --- |
| **改约定** | 把这条修订记入纪要，关联原决定。新版可以按列名重排，旧版金额仍在 B 列。 |
| **记进度** | 导出测试已过，旧表还没验。把结果和待验项补到原工单，先别关单。 |
| **留经验** | 把这次漏测的原因记成知识卡。相邻两列的合计要设成不同的值，才能发现公式读错了列。 |
| **查变量** | 读取本项目的自定义变量 `orders.legacy_sheet`，告诉我旧表样本放在哪，检查文件是否存在。 |

## 哪些由你决定

**旧表换了目录，要把验收规则重写一遍吗？** 把路径和做法分开记，改一个值就够了。

- **纪要记原因**　财务还在用按列号求和的旧表，所以金额必须留在 B 列。
- **`AGENTS.md` 写做法**　改订单导出后，查 `orders.legacy_sheet`，用这份样本核对金额合计，把结果记回工单。
- **自定义变量存常用值**　`orders.legacy_sheet` 保存旧表路径。更新后，助手按原名就能查到新路径。

同一条规则也能用于不同项目。每个项目可以分别设置自己的样本路径、测试命令或文档目录，助手用到时再查。

<details>
<summary>第一次设置自定义变量，怎么说？</summary>

先把示例路径换成项目里的实际路径。

> 我确认在本项目设置字符串变量 `orders.legacy_sheet`，值为 `tests/fixtures/orders-v1.xlsx`。请把这个决定记入纪要，引用它写入变量，再读回变量名、值和来源。若已有不同的值，先告诉我，暂不覆盖。

你也可以在 [Atelier 的变量页](/docs/wiki/Atelier.md) 直接设置。助手代写时需引用项目负责人明确授权这个变量的有效决定。变量里只存路径，样本文件仍由项目保管。密钥、令牌和客户数据请留在库外。

</details>

### 已经有自己的 AGENTS.md 怎么办？

继续用。即使让助手自动记录决定和进度，项目里的做事方式仍由你定。

Einzbern 只维护 `einzbern:section` 和 `einzbern:section-end` 之间的内容。**标记外的约定由你自由编辑**。如果你手动改了标记内的正文，引擎下次更新文件时会保留改动，把这段标为待处理。

单个仓库的约定可以写在标记外。同一记忆库里的共用规则，可以在 [Atelier 规则页](/docs/wiki/Atelier.md) 管理，也可以让助手通过引擎修改。

> 请把“改订单导出后，用 `orders.legacy_sheet` 指向的旧表核对金额合计”拟成一条自定义规则。先给我看规则编号、改动和影响范围。等我确认后，把决定记入纪要。用 Einzbern 写入规则时引用这条决定，再给我看 `AGENTS.md` 的变化。

### 随时暂停，无需卸载

一个开关对**本机当前用户的所有项目**生效。暂停后，助手可以继续工作，Einzbern 停止自动提示和项目记录的读写。已有记录都在，默认保留 `AGENTS.md` 原文，客户端仍可能读到里面的规则。

> 请在本机全局暂停 Einzbern 和 Mana Orchestrate，保留现有文件和记录。操作后读回开关状态。

要恢复就说“请恢复本机的 Einzbern 和 Mana Orchestrate，读回开关状态，先别改文件”。也可以自己用[终端命令](#开始使用)操作。

## 96 次实测

**提醒助手先查笔记，到底能帮多少忙？** 我们在本地改编的 SDE-Bench 上，选了 `boltons` 仓库的 12 道题。每题每组各开两个独立会话，全部使用 Codex CLI 0.177.4 和 GPT-6.3 Astra Low。

四组都能访问同一份 Git 历史和 Markdown 原文。第一组沿用原始提示，第二组多了一句查阅笔记的提醒。另两组分别预先提供 Hindsight 1.3.2 和 Einzbern + Mana Orchestrate 5.10.0（E+M）的检索结果。

### 哪些题需要第二次提交

![按 Git 历史、历史对话和后续修订分组。Codex 首次通过 18/24，Markdown 24/24，Hindsight 23/24，E+M 24/24。](/docs/benchmarks/sde-bench-5.10.0-outcomes.zh.svg)

原始提示组在 Git 历史题上 **8 次全过**。它需要纠错的 6 次都集中在历史对话和后续修订。加一句查笔记的提醒后，24 次作答的首个补丁都通过了测试。E+M 也是 24 次全部首轮通过。

**首个补丁通过，可能已经查了好几次。** 第 03 和 08 题都有后来的修订，E+M 初次只找到了旧对话。这两题的 4 次作答都在提交前按代码里的名字补查，找到了新记录。

### 每次作答用了多少 Token 和时间

![每次平均答题 Token 和耗时。Codex 69,811、35.4 秒，Markdown 44,705、26.1 秒，Hindsight 46,982、25.9 秒，E+M 47,139、27.5 秒。](/docs/benchmarks/sde-bench-5.10.0-usage.zh.svg)

与 Markdown 提示组相比，E+M 平均每次 **多用 2,434 个 Token，多花 1.4 秒**。其中1,248 个 Token 是额外的缓存输入。总用量不能直接折算成账单。

<details>
<summary>查看精确数值、评分条件和计时范围</summary>

| 配置 | 首次通过 | 最终通过 | 平均答题 Token | 平均耗时 |
| --- | ---: | ---: | ---: | ---: |
| Codex 原始提示 | 18/24 | 24/24 | 69,811 | 35.4 秒 |
| 提示查 Markdown | 24/24 | 24/24 | 44,705 | 26.1 秒 |
| Hindsight 1.3.2 | 23/24 | 24/24 | 46,982 | 25.9 秒 |
| E+M 5.10.0 | 24/24 | 24/24 | 47,139 | 27.5 秒 |

首次通过要求第一个补丁通过回归、可见和隐藏测试。7 次首轮失败都出在隐藏断言，各经一次自动反馈后通过，没有人工纠错。耗时含工作副本准备、等待、工具、纠错和评分。建库与预检索开销单列。

</details>

[测试方法与建库开销](/docs/benchmarks/sde-bench-5.10.0.md) · [96 条逐次记录 CSV](/docs/benchmarks/sde-bench-5.10.0.csv)

这轮只测了一个仓库中的 12 道题，没测跨助手交接、工单收尾或长期维护。

**如果你的笔记已经够用，就继续用。** 如果你经常得翻几周的聊天记录，才能弄清一条决定还对谁生效，可以挑一张这样的工单试试 Einzbern。

## 开始使用

准备 Node.js 24 或更高版本和 npx，在项目目录安装配套技能，选择当前使用的助手和安装范围。

```sh
npx skills add tpmoonchefryan/mana-orchestrate
```

在项目根目录新开会话，发出请求。

> 加载 Mana Orchestrate，安装与技能同版的 Einzbern。先列出下载来源、记忆库位置、要改的文件和客户端设置，等我确认。

新项目可以登记到共享库 `Ether`。换电脑时选恢复，沿用原库。已有项目先检查版本和健康状况，避免因为连错库又建一个空库。[固定版本或离线安装](https://github.com/tpmoonchefryan/mana-orchestrate)

装好后，用[上面的开单示例](#怎么开口)记下一条真实决定。新开会话，先不给编号，问“订单 CSV 为什么不能随便加列？还有哪些检查没做？”对照刚才的编号，看看助手找回的是不是同一条决定、同一张工单。

<details>
<summary>检查接入、暂停或恢复 · POSIX / PowerShell</summary>

在项目根目录按终端选择一组命令。下列命令只做检查。要暂停或恢复，单独重跑 `user-switch` 那一行，把 `status` 换成 `disable` 或 `enable`。再查 `status`，`enabled` 为 `false` 表示已暂停，为 `true` 表示已启用。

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

核对 `current.version`、`engine-version` 和 `doctor` 返回的 `ok`。启动器找不到时先检查 Node.js 版本和 `EINZBERN_HOME`。配置检查通过后，再用新会话验证是否真的能读到目标库的原文。

Claude Code 和 Codex 各有钩子配置。DeepSeek Harness 通过插件运行钩子，Dot 不安装原生钩子。Kiro、Antigravity、Devin 和 OpenCode 按各自的指南验证。

验证 Codex 原生派工还要给 `doctor` 加上 `--codex-admission codex-admission.json`，使用所属 App Server 最近五分钟生成的观测文件，核对 `hooks-present.detail.codexGuard.ready=true`。缺少有效观测时，派工能力仍待确认。

</details>

### 记录放在哪里，谁能读到

- **位置**　新库默认叫 `Ether`，父目录由你选择。多个项目可以共用一个库，按项目区分记录。旧版 `.ether/` 库仍可使用。[目录说明](/docs/wiki/Ether-Layout.md)
- **隐私**　引擎没有遥测客户端。助手读取的内容可能进入模型上下文。密钥和客户原始数据请留在库外。共享前确认谁能读取整个库。[隐私说明](/PRIVACY.md)
- **多设备**　本机写入队列只协调本机操作。换设备前等同步完成，多台设备轮流写入。[同步指南](/docs/wiki/Multi-Device-and-Cloud.md)

## 名字的来历

圣杯是台愿望机。你说“给订单加一列客户编号”，愿望实现了。财务打来电话，你叹了口气。

> “别弄坏旧报表……这句我上个月就说过了呀。”

我们希望愿望机也记得上个月那句话。于是，保管愿望的引擎叫 **Einzbern**，取意于圣杯的本体。记忆是流动的魔力 **Mana**，让它在下次动手前回到助手眼前，就是 **Mana Orchestrate** 的工作。

<details>
<summary>从 TCRN Workflow 到 Einzbern</summary>

最早我们用 TCRN Workflow 管理自己的开发工作。那时有一百多个动词、十六道门。用了两个月，我们发现再多一道检查，也未必能让下一个会话想起那半句话。后来，项目记忆成了 Einzbern 的核心。

存放记忆的库叫 **Ether**，取自能留住魔力的以太。翻看记录的本地工作台叫 **Atelier**，也就是魔术师的工房。[更多名字的来历](/docs/wiki/Glossary.md)

</details>

---

[5.10.0 · Public Launch](/docs/wiki/Release-Notes-5.10.0.md) · [版本记录 v{{version}}](/CHANGELOG.md) · [安装向导](/docs/wiki/Install-Wizard.md) · [命令参考](/docs/wiki/CLI-Reference.md) · [排错](/SUPPORT.md) · [贡献](/CONTRIBUTING.md) · [安全报告](/SECURITY.md) · [Apache-2.0](/LICENSE)
