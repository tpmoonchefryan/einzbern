# ![Einzbern](/docs/readme/einzbern.svg)

<div align="center">

**让编程助手记住项目，也记住那些还没做完的事。**

**简体中文** · [English](docs/README.en.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md) · [Français](docs/README.fr.md)

[功能](#你能用它做什么) · [交接](#一次交接) · [工单](#从需求到验收) · [实测](#96-次实测) · [兼容性](#客户端兼容性) · [安装](#开始使用)

</div>

Einzbern 是编程助手的**本地项目记忆引擎**，保存决定、工单和经验。[Mana Orchestrate](https://github.com/tpmoonchefryan/mana-orchestrate) 让助手动手前查约定，做完后写回结果。

> **偶尔修几个 Bug？** 一份维护良好的 Markdown 文件可能就够了。[看实测](#96-次实测)

## 为什么一个人的项目也需要交接

我当时想做一款面向垂直行业的 SaaS CRM，叫 **TCRN TMS**。项目要维护好几年，可每次新开一个 AI 对话，都像迎来一位刚入职的同事。

在公司，我们用 **Jira** 跟踪工作，用 **Confluence** 记下方案和取舍。即使当初做决定的人不在场，新同事也能查清**为什么这么定，还有哪一步没做完**。

> 既然新同事能这样接手，为什么不能让 AI 也这样做？

于是我开始为编程助手搭建一套支持长期协作的工具（Harness）。它最初叫 **TCRN Workflow**，后来演变成今天的 **Einzbern + Mana Orchestrate**。

## 你能用它做什么

| 团队怎么做 | 助手如何用本地项目库接手 |
| --- | --- |
| 查阅 Confluence | **[自动召回](#客户端兼容性)**　启用后，提问时查找相关记录。 |
| 写会议纪要 | **记录决定**　按约定保存确认的方案和理由。 |
| 查修订记录 | **追溯修订**　读原文，查哪些决定已被替代或撤回。 |
| 交接待办 | **接续工作**　换个助手也能找回工单和待办。 |
| 在 Jira 拆单 | **[拆分任务](#从需求到验收)**　列出依赖、阻塞原因和验收条件。 |
| 分头开发 | **并行协作**　分派任务，核对各代理的结果。 |
| 核对交付 | **验收结案**　查待验项和未结子任务，分清可结案与已结案。 |
| 复盘故障 | **积累经验**　把原因和排查步骤存为知识卡。 |
| 审阅结果 | **本地管理**　在 [Atelier](/docs/wiki/Atelier.md) 查记录、预览召回、通过或退回验收。 |

[示例](#怎么开口) · [用法](#按需使用) · [规则与变量](#哪些由你决定) · [隐私](#记忆维护与隐私) · [命名](#名字的来历)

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

<details>
<summary>实测检索结果 · 排在第一的记录为什么用不上？</summary>

我们在隔离库里放了四条虚构记录。财务新增了按列名取数的模板，旧版也还在用。把上面的请求原样交给 Einzbern 5.10.0，返回两条候选。

| 返回顺序 | 找到的记录 | 读完原文才知道 |
| --- | --- | --- |
| 1 | `ORDER-02` 客户编号的显示 | 详情页用等宽字体。这条跟导出无关。 |
| 2 | `ORDER-04` 订单导出 CSV 的新旧模板 | 旧模板仍要保留 B 列，新版可以重排。 |

**第一条结果和导出无关。** 如果手里只有旧决定 `ORDER-01` 的编号，回读也能找到替代它的 `ORDER-04`。前提是修订时记录了这层关系。

**新旧决定原文**

这次用 `recall` 取得候选，用 `recall-read` 读取决定。以下保留示例编号、状态和原文，省去内部标识。

**ORDER-01 · D1**　已被 ORDER-04 · D1 取代

> 财务旧表按列号求和，订单导出 CSV 的金额必须留在 B 列。新字段只能追加到末尾。

**ORDER-04 · D1**　当前有效

> 旧模板仍按列号求和，金额必须留在 B 列，新字段追加到末尾。新版按列名取数，可以重排。

本例实测了检索和修订回读。对话、改法与表格用于说明场景。你也可以在 [Atelier](/docs/wiki/Atelier.md) 里预览自己的问题会找到什么。

</details>

## 从需求到验收

财务想**按客户对账，同时继续用旧报表**。给订单加一列客户编号，只是其中一步。

```text
INIT  财务能按客户对账
├─ EPIC  订单导出
│  ├─ STORY  追加客户编号
│  └─ STORY  金额保留在 B 列
└─ EPIC  对账汇总
   ├─ STORY  按客户汇总金额
   └─ STORY  核对订单总额
```

| 层级 | 要回答的问题 |
| --- | --- |
| **INIT** · Initiative | 最终交付什么？怎样验收整个需求？ |
| **EPIC** · Epic | 哪些工作要一起交付？如何与其他部分衔接？ |
| **STORY** · Story | 具体要实现什么行为？怎样单独验证？ |

**合计是 200 元，账就对了吗？** 客户 1301 应付 120 元，客户 1302 应付 80 元。即使把两人的金额记反，旧表合计仍然是 200 元。

所以各个 EPIC 就绪后，还要按 INIT 的目标独立验收。用同一批订单，既核对总额，也逐个核对客户小计。

只想留下一条决定，写入纪要就够了。已有工单能覆盖的修改，直接补到原单。

## 怎么开口

在[已接入的项目](#开始使用)里，讨论完需求就可以这样说。

> 按照我们刚刚的对话为本项目落链开单。把确认的决定记入纪要。先查相关工单，有就补充，没有再新建。写清目标和验收条件，读回纪要编号、工单编号和状态。先不开工。

“落链”就是把谈妥的事写进项目库。也可以直接说“把这次决定记下来，给我开张工单”。

<details>
<summary>更多例句 · 改约定、记进度、留经验、查变量</summary>

| Einzbern | 可以这样说 |
| --- | --- |
| **改约定** | 把这条修订记入纪要，关联原决定。新版可以按列名重排，旧版金额仍在 B 列。 |
| **记进度** | 导出测试已过，旧表还没验。把结果和待验项补到原工单，先别关单。 |
| **留经验** | 把这次漏测的原因记成知识卡。相邻两列的合计要设成不同的值，才能发现公式读错了列。 |
| **查变量** | 查旧表样本的项目变量，告诉我路径，并检查文件是否存在。 |

如果助手只在聊天里列了计划，可以追问“请用 Mana Orchestrate 从 Einzbern 读回工单编号、状态和验收条件。”

</details>

## 按需使用

- **偶尔修复问题**　保留 Markdown 笔记，需要追溯时用纪要和召回。
- **长期维护产品**　让助手按约定自动记录决定，把测试结果写回工单。
- **维护多个项目**　共用记忆库，按项目查记录、设变量。
- **并行开发**　按依赖分工，汇总结果后验收。可按任务配置模型档位，也可由客户端自行选模型。

## 哪些由你决定

**旧表换了目录，验收规则也要改吗？** 把做法与路径分开记，改一个值就够了。

| 保存位置 | 订单导出的例子 |
| --- | --- |
| `AGENTS.md` | 每次更改导出，都用旧表验算。 |
| 纪要 | 财务为什么要求金额留在 B 列？ |
| 自定义变量 | 旧表样本的文件路径。 |
| 知识卡 | 如何发现公式读错了列？ |
| 工单 | 本次验算的结果和剩余事项。 |

Markdown 文档和客户端原生记忆都能继续用。需要另一位助手接手的决定和进度，放进共享的项目库。

<details>
<summary>第一次设置自定义变量，怎么说？</summary>

先把示例路径换成项目里的实际路径。

> 我确认在本项目设置字符串变量 `orders.legacy_sheet`，值为 `tests/fixtures/orders-v1.xlsx`。请把这个决定记入纪要，引用它写入变量，再读回变量名、值和来源。若已有不同的值，先告诉我，暂不覆盖。

也可以在 [Atelier 的变量页](/docs/wiki/Atelier.md) 直接设置。助手代写时需引用项目负责人明确授权这个变量的有效决定。变量只保存路径，文件仍由项目保管。

</details>

**继续用自己的 `AGENTS.md`**　标记外可以自由编辑。标记内的手改内容会保留，更新时标为待处理。

<details>
<summary>让助手修改同一记忆库的共用规则</summary>

Einzbern 只维护 `einzbern:section` 和 `einzbern:section-end` 之间的内容。

> 请把“改订单导出后，用 `orders.legacy_sheet` 指向的旧表核对金额合计”拟成一条自定义规则。先给我看规则编号、改动和影响范围。等我确认后，把决定记入纪要。用 Einzbern 写入规则时引用这条决定，再给我看 `AGENTS.md` 的变化。

也可以在 [Atelier 规则页](/docs/wiki/Atelier.md) 编辑、启停规则或处理手动修改过的段落。

</details>

**随时暂停，无需卸载**　对本机当前用户的所有项目生效。已有记录和文件默认保留，助手可以继续工作。

<details>
<summary>怎么暂停和恢复？暂停后还有哪些影响？</summary>

暂停期间，Einzbern 停止自动提示和项目记录的读写。客户端仍可能读取保留的 `AGENTS.md`。

> 请用 `user-switch` 在本机全局暂停 Einzbern 和 Mana Orchestrate，保留现有文件和记录，读回开关状态。

> 请重新启用本机的 Einzbern 和 Mana Orchestrate，先别改文件，读回开关状态。

</details>

## 96 次实测

**提醒助手先查笔记，能帮多少忙？** 我们用 `boltons` 仓库的 12 道题对比四组配置，每组每题跑 2 次。

原始提示、提示查 Markdown、Hindsight 和 Einzbern + Mana Orchestrate（E+M）都能读到相同的历史资料。

- **已测**　利用历史资料解决代码问题。看首个补丁是否通过、耗时和 Token 用量。
- **部分覆盖**　检索历史决定、查找后续修订。允许提交前补查。
- **未纳入**　自动记录、明确的替代与撤回关系、跨端交接、多代理、提醒与结案、长期维护成本。

### 哪些题需要第二次提交

![按 Git 历史、历史对话和后续修订分组。Codex 首次通过 18/24，Markdown 24/24，Hindsight 23/24，E+M 24/24。](/docs/benchmarks/sde-bench-5.10.0-outcomes.zh.svg)

- **首个补丁**　Markdown 提示组和 E+M 都是 24/24。原始提示组的 6 次纠错都出在对话和修订题。
- **首次检索**　4 道修订题中，E+M 有 2 道只找到旧对话。第 03、08 题共 4 次作答，都在提交前补查到了新记录。

### 每次作答用了多少 Token 和时间

![每次平均答题 Token 和耗时。Codex 69,811、35.4 秒，Markdown 44,705、26.1 秒，Hindsight 46,982、25.9 秒，E+M 47,139、27.5 秒。](/docs/benchmarks/sde-bench-5.10.0-usage.zh.svg)

与 Markdown 提示组相比，E+M 平均每次 **多用 2,434 个 Token，多花 1.4 秒**。其中 1,248 个 Token 是额外的缓存输入。总用量不能直接折算成账单。

<details>
<summary>查看精确数值、评分条件和计时范围</summary>

本轮采用本地改编的 SDE-Bench，统一使用 Codex CLI 0.177.4 和 GPT-6.3 Astra Low。四组都能查看 Git 历史和 Markdown 原文。Hindsight 和 E+M 组还预先拿到各自工具的检索结果。

| 配置 | 首次通过 | 平均用量与耗时 |
| --- | ---: | ---: |
| Codex 原始提示 | 18/24 | 69,811 Token · 35.4 秒 |
| 提示查 Markdown | 24/24 | 44,705 Token · 26.1 秒 |
| Hindsight 1.3.2 | 23/24 | 46,982 Token · 25.9 秒 |
| E+M 5.10.0 | 24/24 | 47,139 Token · 27.5 秒 |

四组最终均通过 24/24。

首次通过要求第一个补丁通过回归、可见和隐藏测试。7 次首轮失败都出在隐藏断言，各经一次自动反馈后通过，没有人工纠错。耗时含工作副本准备、等待、工具、纠错和评分。建库与预检索开销单列。

</details>

[测试方法与建库开销](/docs/benchmarks/sde-bench-5.10.0.md) · [96 条逐次记录 CSV](/docs/benchmarks/sde-bench-5.10.0.csv)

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

## 开始使用

准备 Node.js 24 或更高版本和 npx，在项目目录安装配套技能，选择当前使用的助手和安装范围。

```sh
npx skills add tpmoonchefryan/mana-orchestrate
```

在项目根目录新开会话，发出请求。

> 加载 Mana Orchestrate，安装与技能同版的 Einzbern。先列出下载来源、记忆库位置、要改的文件和客户端设置，等我确认。

1. **选库**　新项目可登记到共享库 `Ether`。换电脑时选恢复。已有项目先确认连的是原库。
2. **写入**　用[开单示例](#怎么开口)记下一条真实决定，保存返回的编号。
3. **核对**　新开会话，不给编号，问“上次为什么这么定？还有什么没验？”再比对编号和原文。

[固定版本或离线安装](https://github.com/tpmoonchefryan/mana-orchestrate)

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

验证 Codex 原生派工还要给 `doctor` 加上 `--codex-admission codex-admission.json`，使用所属 App Server 最近五分钟生成的观测文件，核对 `hooks-present.detail.codexGuard.ready=true`。缺少有效观测时，派工能力仍待确认。

</details>

## 记忆维护与隐私

- **找回或更正**　在 Atelier 预览召回，核对原文。决定改变时，写明替代或撤回了哪一条。过时的知识卡可以移除。
- **存放位置**　新库默认叫 `Ether`，父目录由你选。旧版 `.ether/` 仍可使用。[目录说明](/docs/wiki/Ether-Layout.md)
- **谁能读到**　引擎没有遥测客户端。助手读到的内容可能进入模型上下文。共享前确认整库访问权限，密钥和客户原始数据留在库外。[隐私说明](/PRIVACY.md)
- **切换设备**　本机队列只协调本机写入。等同步完成后再换设备，轮流写入。[同步指南](/docs/wiki/Multi-Device-and-Cloud.md)

## 名字的来历

圣杯是台愿望机。你说“给订单加一列客户编号”，愿望实现了。财务打来电话，你叹了口气。

> “别弄坏旧报表……这句我上个月就说过了呀。”

我们希望愿望机也记得上个月那句话。于是，保管愿望的引擎叫 **Einzbern**，取意于圣杯的本体。记忆是流动的魔力 **Mana**，让它在下次动手前回到助手眼前，就是 **Mana Orchestrate** 的工作。

<details>
<summary>为什么把项目记忆放在第一位？Ether 和 Atelier 又是什么？</summary>

早期的 TCRN Workflow 有一百多个动词、十六道门。用了两个月，我们发现再多一道检查，也未必能让下一个会话想起那半句话。后来，项目记忆成了 Einzbern 的核心。

存放记忆的库叫 **Ether**，取自能留住魔力的以太。翻看记录的本地工作台叫 **Atelier**，也就是魔术师的工房。[更多名字的来历](/docs/wiki/Glossary.md)

</details>

---

[5.10.0 · Public Launch](/docs/wiki/Release-Notes-5.10.0.md) · [版本记录 v{{version}}](/CHANGELOG.md) · [安装向导](/docs/wiki/Install-Wizard.md) · [命令参考](/docs/wiki/CLI-Reference.md) · [排错](/SUPPORT.md) · [贡献](/CONTRIBUTING.md) · [安全报告](/SECURITY.md) · [Apache-2.0](/LICENSE)
