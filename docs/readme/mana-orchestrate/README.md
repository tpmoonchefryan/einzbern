<div align="center">

# Mana Orchestrate

圣杯实现愿望，Mana Orchestrate 让魔力在对的时刻流到对的地方。

**简体中文** · [English](README.en.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md)

![release](https://img.shields.io/badge/release-{{version}}-blue?style=flat-square) ![license](https://img.shields.io/badge/license-Apache--2.0-lightgrey?style=flat-square) ![skill](https://img.shields.io/badge/skill-Claude%20Code%20%C2%B7%20Codex%20%C2%B7%20Kiro%20%C2%B7%20Antigravity%20%C2%B7%20OpenCode%20%C2%B7%20DeepSeek%20Harness-informational?style=flat-square) ![engine](https://img.shields.io/badge/engine-Einzbern-9cf?style=flat-square)

[它做三件事](#它做三件事) · [安装](#安装) · [装好之后](#装好之后) · [我们如何节省你的用量](#我们如何节省你的用量) · [版本](#版本) · [里面有什么](#里面有什么)

</div>

> [!TIP]
> 固定版本安装见下方 `v{{version}}` 入口，或用 `npx skills add tpmoonchefryan/mana-orchestrate` 跟踪默认分支，然后在项目里对宿主说「安装 Einzbern」。

---

它是把 Einzbern 接进 Claude Code、Codex、Kiro、Antigravity、OpenCode 与 DeepSeek Harness 的 skill。Einzbern 是给这些宿主的项目记忆：工单、知识、纪要，在需要的那条 prompt 前出现在模型面前。Mana 是在其中流转的记忆，Orchestrate 是指挥它何时流向哪里。这个 skill 告诉模型什么时候该调引擎的哪个功能，并带着安装向导。

## 它做三件事

**把 Einzbern 装进来。** 你对宿主说一句「安装 Einzbern」，向导接手：一屏问题，一次确认，下载与校验引擎，接好钩子，已检测到的宿主一次装完。

**告诉模型什么时候做什么。** 一张导航表：开工先取记忆，做完把结果记回工单，有决定记纪要，有教训写卡片。表由引擎按版本生成，模型读到的动词与引擎里的一一对应。

**自己什么都不持有。** 没有数据，没有规则，没有配置。记忆保存在使用者选择父目录中的 `Ether` 共享总库，多项目按项目身份区分；已有的项目 `.ether` 库仍可使用。原则与变量在 Atelier 里，魔术师的工房，也就是本机的管理页面。它只是那张表和那个向导。

## 安装

推荐固定到当前发布 tag `v{{version}}`（经过验证的固定版本入口）：

```sh
git clone --branch v{{version}} --depth 1 https://github.com/tpmoonchefryan/mana-orchestrate
npx skills add ./mana-orchestrate
```

如果要直接跟踪默认分支，可以用 skills 命令：

```sh
npx skills add tpmoonchefryan/mana-orchestrate
```

或者对宿主说：找一个叫 Mana Orchestrate 的 skill，装上。

它会落在宿主的 skills 目录里：Claude Code 是 `~/.claude/skills`，Codex 与 DeepSeek Harness 是 `~/.agents/skills`。当设备上已有 Kiro（`${KIRO_HOME:-$HOME/.kiro}` 或项目 `.kiro/`）或 Antigravity（`${ANTIGRAVITY_CONFIG_DIR}`、`~/.gemini/...` 或项目 `.agents/hooks.json`）配置目录时，向导也会为对应表面管理独立配置和 skill 副本（不安装宿主程序本身）。DeepSeek Harness 的每条 prompt 前召回由插件 `dsh-mana-orchestrate` 接入，不写钩子文件。然后在项目目录里说：安装 Einzbern。

向导会问：全新安装还是从已有库恢复，`Ether` 放哪，是否在云同步文件夹里，用什么语言，要不要在 AGENTS.md 写导航段。`Ether` 是文件夹名称，父目录由你选择，可以在本地磁盘、外置磁盘或同步文件夹中；后续项目默认复用已选位置。最后列出将写入的文件，你确认一次。引擎从与本 skill 同版本的发布下载，校验摘要后才落地；有本地压缩包也可以离线装。

之后的事都是同一个向导的模式：更新、修复、从 TCRN Workflow 迁移、卸载、体检。对宿主说「更新 Einzbern」就行。

向导不提交、不推送、不改你的 .gitignore、不删任何东西。向导联网下载引擎，也可以使用本地归档离线安装。

在 Atelier 的设置中填写设计权威地址后，主动读取 Storybook 时，浏览器会向该地址请求 Storybook 元数据和可选的组件清单。

### 两步分开验收：安装成功 ≠ 宿主就绪

1. **安装成功（只读引擎冒烟，不需要 `jq`、已注册项目或宿主观测文件）：**

   POSIX shell：

   ```sh
   EINZBERN_LAUNCHER="${EINZBERN_HOME:-$HOME/.einzbern}/engine/einzbern.mjs"
   node "$EINZBERN_LAUNCHER" engine-list
   node "$EINZBERN_LAUNCHER" commands
   ```

   Windows PowerShell：

   ```powershell
   $einzbernHome = if ($env:EINZBERN_HOME) { $env:EINZBERN_HOME } else { Join-Path $HOME ".einzbern" }
   $launcher = Join-Path $einzbernHome "engine\einzbern.mjs"
   node $launcher engine-list
   node $launcher commands
   ```

   两条命令均退出 `0`，返回 `ENGINE_LIST_READY`（`current.version` 为 `{{version}}`）和 `CLI_CATALOG_READY`，即表示设备端引擎安装成功。

2. **宿主就绪（项目配置与宿主专项观测）：** 完成项目安装或恢复后，运行 `node "$EINZBERN_LAUNCHER" doctor --project .`（PowerShell 用 `node $launcher doctor --project .`）。Codex 原生派工还需另行提供 5 分钟内由所属 App Server 生成的 `--codex-admission codex-admission.json` 观测文件，并核对 `ok=true` 与 `hooks-present.detail.codexGuard.ready=true`；观测缺失或失效时应视为 Codex 宿主未就绪，而不是引擎安装失败。

### 各宿主支持层级

能发现宿主目录并写入配置，**不代表**原生 hook 已在实际会话中执行，也不代表生产环境可直接派工；运行期状态以 `doctor`、`log/hook.ndjson` 和对应宿主的实时观测为准。

| 宿主 | 配置与 skill 接入 | 宿主就绪边界 |
| :--- | :--- | :--- |
| **Claude Code** | `setup` 写入原生钩子配置与 `~/.claude/skills` 副本；保留单主对话原生路径。 | 写入配置后仍需在真实会话通过 `doctor` 与 `log/hook.ndjson` 核验钩子触发。 |
| **Codex** | `setup` 写入钩子配置与 `~/.agents/skills` 副本；新实施使用用户确认的单一经济根，在途旧工作仍保留 peer 回执恢复。 | 本地文件通过不代表原生准入就绪；派工前必须有同会话 App Server 的 `--codex-admission` 实时观测。 |
| **DeepSeek Harness** | `~/.agents/skills` 副本；每条 prompt 前召回由 DSH 内的 `dsh-mana-orchestrate` 插件承担，`setup` 不改写 DSH 配置。 | `doctor` 仅只读报告各 profile 插件状态与启动器路径，需在 DSH 内完成插件安装与指向。 |
| **Kiro（CLI / IDE）** | 仅在检测到已有全局或项目 Kiro 配置目录时，由 `setup` 管理独立 Hooks 文件与 Skill 副本；不安装 Kiro。 | 发现配置或 CLI 存在，不代表 IDE Hook 已运行或 CLI 会话已就绪。 |
| **Antigravity** | 仅在检测到已有 Antigravity 配置目录或项目 `.agents/hooks.json` 时，由 `setup` 管理 `"einzbern"` 钩子组与全局 Skill 副本；不安装 Antigravity。 | 写入钩子组不代表原生 hook 已执行或蜂群派工已就绪。 |
| **OpenCode** | 仅在检测到已有 `${XDG_CONFIG_HOME:-$HOME/.config}/opencode` 配置目录时，由 `setup` 管理零依赖本地桥接插件 `plugins/einzbern/index.js`（不改写 `opencode.json(c)`）与受管子代理档案 `agents/einzbern-*.md`，并复用 `~/.agents/skills` 副本；不安装 OpenCode。 | 写入本地插件与子代理档案不代表真实会话已触发插件或子代理使用了档案所列模型。 |

## 装好之后

你正常工作。每条 prompt 前，宿主把它交给引擎检索一次，有强相关的标题就进上下文，没有就什么都不发生。模型按导航表在对的时刻记录。你想看或想改，打开 Atelier。

## 我们如何节省你的用量

> **Codex 单根实施流程已提供。** 用户确认绑定项目和工单范围的新经济根后，该根负责派工、等待、中断后接续、集成、处理原生终态和独立 INIT 验收。其他宿主保留各自的原生路径。下文数据来自 2026-10-31 的历史双对话样本，不代表当前单根流程的成本预测或固定额度承诺。

长期任务的消耗不只来自写代码。派工、等待后的接续、恢复状态、读取日志和接收子代理结果，也会让模型反复处理上下文。Einzbern 与 Mana Orchestrate 从任务分工、批次边界和上下文范围三个方面控制这些开销。

- **按任务选择模型类别。** 规划、复杂判断和独立验收从主力类别开始；范围明确的执行与例行协调使用配置中的经济类别。实际模型与推理强度由宿主策略决定，不固定绑定某款模型。
- **按整批目标执行。** 拆分后按依赖分包，工作代理完成各自任务，批末统一验收和处置问题，减少逐条完成、逐条派工、逐条验收带来的重复往返。
- **只读需要的内容。** 问题与证据留在本批记录中，主对话接收决策所需的结果和证据位置；大文件、日志与计划按摘录读取。
- **把所有角色计入成本。** 主对话、经济协调对话和工作代理一并统计，保留失败、重试和回传开销。主对话用量下降，需要结合全流程用量判断。

### 针对不同宿主，采用不同的协调方式

| 宿主 | 采用的方式 | 优化重点与依据 |
| :--- | :--- | :--- |
| **Codex Desktop：经确认的单一经济实施根** | 用户确认项目与工单范围后，一个经济根实施并集成整批工作，派工、等待、中断后接续、处理原生终态，并推进独立 INIT 验收。只有真实技术决策才派有界主力子代理。 | 下方数字来自历史双对话流程，只说明该样本，不代表当前单根流程。 |
| **Claude Code：保留原生路径** | 单主对话协调工作子代理，使用宿主的后台执行与完成通知。 | 原生通知可以接回结果，继续优化模型类别、定时唤醒、回传内容和验收节奏。当前样本未证明需要普遍增加独立协调对话。 |
| **DeepSeek Harness：保留原生路径** | 单主对话使用运行时管理的子代理；Mana Orchestrate 插件负责记忆接入与桥接去重。 | 运行时负责完成通知与资源回收，历史记录也已观察到多条返回合并进入一次主对话响应。按实际模型和协调比例评估进一步优化。 |

Codex 新实施须先经用户确认创建一个绑定项目和获准工单范围的经济根；同一绑定上的明确同意可沿用。Engine library/project/work ID 与 Codex App Server `projectId` 分属两套身份。对既有 Code Desktop 项目，native `thread/start` 的 `projectId` 保持 null 或省略，不创建 App Server 项目；保留原始 thread/start 请求和响应，必要时保留同一 thread/read cwd 回读，再把实际返回的 root thread ID 与 Engine 授权范围绑定。该根负责实施、派工、有界等待、中断后接续、集成、处理原生终态并推进独立 INIT 验收。它按当前设备配置解析经济类别，只有真实技术决策才派一个有界主力子代理。新工作不需要常驻主力/经济双对话或保活；已有在途工作仍使用 peer 专属回执与恢复路径。每次派工继续检查 live Pack 分配与容量、授权、source scope、当前配置策略、实际宿主容量，并保留原始宿主返回。只有宿主读回确认后，才报告实际模型、effort 或 tier。 拆单对话在原生交接回执确认经济根已接受项目与工单绑定后立即退出并停止轮询；由经济根持续负责直至独立 INIT 验收。Main 与 Economy 分别按当前生效的类别配置解析。

这套编排由模型通过宿主支持的工具执行；引擎记录批次与回执，不会自行创建对话、派工或发送消息。

Codex 本身支持子代理、等待和结果汇总。上方费用数据描述历史双对话实验，并未测量当前单根流程；CC、DSH 保留原生路径，也不意味着它们没有上下文回调或永远不需要优化。各宿主能力参见 [Codex 子代理文档](https://learn.chatgpt.com/docs/agent-configuration/subagents)、[Claude Code 后台子代理文档](https://code.claude.com/docs/en/sub-agents#run-subagents-in-foreground-or-background)与 [DSH 原生委派文档](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/subagent/tool-subagent/README.md)。

### Codex 历史样本：29.3 小时，三种方式的同量估算

一次设计系统开发记录覆盖 **29.3 小时、81 个对话、7,763 条唯一模型响应**，包括主力决策、经济协调和全部工作代理。任务在采样截止时仍在进行，以下为时间窗口内的用量，不是最终验收通过的完整交付成本。

| 工作方式 | Standard 参考 credits | 以主力协调方案为 100% | 数据性质 |
| :--- | ---: | ---: | :--- |
| **主力决策＋经济协调＋按类别派工作代理** | **2,610.58** | **49.3%** | 观测请求及用量，按各响应实际模型费率折算 |
| 主力承担全部协调与等待，工作代理保持不变 | 约 5,300.52 | 100% | 请求、token 和缓存组成不变，将经济协调改按主力模型计价 |
| 无子代理，全部工作由主力主对话完成 | 约 5,116.83 | 96.5% | 扣除可识别的纯代理通信，再把保留工作改按主力模型计价 |

这组估算中，双对话方式相对主力承担协调约低 **50.7%**，相对主力独做约低 **49.0%**。累计参考费用中，工作代理占 **80.5%**，主力决策占 **10.8%**，经济协调占 **8.7%**。

对照中的主力模型为 GPT-6.1 Sol，实际记录还包含 GPT-6 Luna 与少量 GPT-6.1 Terra。这些名称属于案例的测量条件，不是产品的固定模型绑定。参考费率见 [OpenAI 官方 Pricing](https://learn.chatgpt.com/docs/pricing)。

**50.7% 是全部协调工作同量改价的差异。** 它覆盖派工、等待、恢复、回收和报告等职责，不能写成“批量返回单独减少了 50.7% 的 token”。两种对照方式均未实际重跑，上下文增长、缓存变化、串行耗时和交付质量的差异仍未知。

### 子代理返回后，主对话还要处理多少上下文？

只统计派工和等待工具，会漏掉接收结果后的处理。我们补计了返回事件之后的第一条唯一计量响应；多条返回合并进入一次响应时只计一次，流式内容块不重复计数。它显示返回附近的处理用量，不能证明整条响应的费用都由通知单独造成。

| 样本／角色 | 收到的返回事件 | 首次接收响应 | 每次平均输入，含缓存 | 缓存读取占比 |
| :--- | ---: | ---: | ---: | ---: |
| CC：四个主对话 | 212 条完成通知 | **207 次** | 约 63.6 万 token | 96.5% |
| DSH：官方 Pro 主对话 | 112 条完成通知＋69 条结果转送 | **120 次** | 约 39.5 万 token | 99.1% |
| Codex：主力决策对话 | 12 条批末回报 | **12 次** | 约 27.2 万 token | 98.2% |
| Codex：全部经济协调层 | 78 条最终返回＋9 条代理消息 | **87 次** | 约 16.5 万 token | 97.8% |

DSH 的 112 条完成通知单独对应 **61 次**首次接收响应，说明现有路径已经存在合并返回；另行转送的结果也会引起响应，合计为表中的 120 次。

Codex 的经济层仍接收逐个返回，主力对话接收批末报告。这两层的请求和费用全部计入。表中的任务、持续时间与模型不同，不能用次数或输入量直接相减，推算跨宿主的节省比例；输入累计也包含重复读取的缓存。

### 如何解读 Codex、CC 和 DSH 的历史比较

按各宿主的实际历史用量补计返回处理，再以经济模型费率重算，可以估计值得进一步验证的费用空间。CC 以 **Haiku 5.5** 为对照，DSH 以官方 **Flash 4.1-1017** 为对照；未启动额外模型重跑任务。

| 历史样本 | 协调检查＋首次接收响应改按经济模型计价的总费用差异 | 加入返回后整段处理的较宽估算 |
| :--- | ---: | ---: |
| CC：四个会话树，Opus 5.5 → Haiku 5.5 | **约 3.8%** | **约 6.6%** |
| DSH：官方 Pro → 官方 Flash | **不超过 6.8%** | **不超过 11.2%** |
| DSH：官方 Flash 小样本 → 同价 Flash | **0% 的模型单价差** | **0% 的模型单价差** |

较宽估算从返回事件开始，计算到首次新派工、当前回合结束或独立用户输入，其中包含读取、集成和判断。这些工作能否全部下沉到经济类别，以及新增协调层的启动、交接、缓存、质量和维护成本，都未经实测；表中差异不是已实现节省。

CC 的四个会话分别约为 **2.9%、3.0%、2.4%、11.1%**，3.8% 是加权总计。较新的两组 DSH Claude 主对话样本，按 Flash 重算的协调与首次接收处理差异分别约为 **0.7%–1.4%**、**5.3%–7.8%**。收益取决于具体模型与任务，不能为所有项目承诺同一比例。

这些样本记录的是历史 Codex 双对话实验，并未测量当前单根流程。CC 与 DSH 保留现有原生路径，并继续检查重复通知、可避免的唤醒、回传内容及缓存效果。原生完成通知是接入能力依据；任何新增协调层仍需用证据评估开销与交付质量。

### 等待本身与等待后的模型调用，分别计量

等待工具阻塞的时间本身不产生新的模型输入。超时后继续调用模型，就会再次处理上下文并产生输出。

这次 Codex 记录中，主力全程 **244 次响应、281.14 Standard 参考 credits**，经济协调层全程 **4,430 次响应、226.68 credits**，都已包含在 2,610.58 credits 的总计中。12 次只指批末返回后的首次响应，不代表主力全程只调用 12 次。

经济协调层仍有 **567 次等待超时后的计量响应**，累计处理约 **9,181 万输入 token**，其中缓存读取约 **98.9%**，折算 **26.95 参考 credits**。本次实践体现了把频繁接续移到经济模型的费用优势，也显示减少超时接续仍有改进空间，不能宣称已经消除全部空轮询。

<details>
<summary><b>查看样本范围、费率与估算边界</b></summary>
<br>

**样本范围。** Codex 采样窗口为北京时间 2026-10-29 21:28:39 至 2026-10-31 02:46:01，覆盖两个独立聊天及其全部原生工作代理；其他项目、工作流研发和本次用量审计不计入。CC 样本为 4 个主对话及 210 份子代理日志、27,767 条唯一响应。DSH 样本为 4 组会话树、115 个会话、4,672 条响应，包含不同月份与模型路线。原始私人对话日志不随公开说明发布。

**时间延长后的变化。** Codex 前 11.6 小时为 932.03 参考 credits，相对同量主力协调方案的估算降幅为 58.5%；新增 17.7 小时为 1,678.55 credits，降幅为 45.1%；累计为 50.7%。同量协调工作单独比较的模型价差约为 92.2%，不能将其作为全流程降幅。

**三种 Codex 方式的计算。** 主力协调对照保留观测到的请求频率、token 和缓存组成，只调整经济协调职责的模型费率。主力独做对照去掉 1,083 条可识别的纯代理派工、等待、状态查询和通信响应，保留治理读取、实施、集成、验证和进程等待等工作；无法可靠分离的重复启动上下文仍保留。单一长对话的缓存、串行耗时和独立验收质量差异没有实测。

**返回后的计数。** CC 的后台命令通知与子代理通知分开识别，可用父消息关系核对后继响应；其他宿主按原生事件顺序关联。完整请求正文不足以对所有宿主统一重放，因此“返回后的第一条计量响应”不等于每个 token 都由返回事件单独造成。CC 的协调候选还包含单独识别的定时／通知／后台监控检查，DSH 则包含可识别代理协调与完成通知／结果转送后的首次响应；同一请求取并集，不重复计费。

**费率日期与单位。** 费率于 2026-10-31 查阅。Codex 使用 [官方 Standard 参考 credits](https://learn.chatgpt.com/docs/pricing)，Claude 使用 [官方 Global Standard API 费率](https://platform.claude.com/docs/en/about-claude/pricing)，DeepSeek 统一使用 [当前官方非高峰费率](https://api-docs.deepseek.com/quick_start/pricing/)，没有重建历史高峰或节假日账单。不同宿主的 API 费率参考值与 Codex credits 不混作同一种货币；它们也不等于实际账单或订阅周额度。

**缓存与缺失项。** 按 [Haiku 5.5 官方定价](https://platform.claude.com/docs/en/models/haiku-5-5/overview)，每条请求的完整输入超过 10 万 token 时使用较高费率，阈值包含缓存读写。本次已逐条分档。DSH Pro 树中 7 条 Qwen 响应费率未知，没有假定为零，因此完整树比例只给上限。DSH 的部分 Claude 缓存写入时长缺失，按 5 分钟／1 小时费率保留区间；第三方实际收费未经核实。推理已包含于输出，不重复计价。

**上下界的含义。** 如果将所有主对话工作一律改价，CC 按 Haiku 的算术上界约为 15.2%，DSH Pro 按 Flash 的完整树上界约为 30.7%。这会包含规划、实施、关键判断与验收，不能视为这些工作都适合经济模型。Flash 同价场景的 0% 仅指没有模型单价差，不排除通过减少请求或改善上下文获得收益。

**质量与因果关系。** 所有费用对照都使用历史用量静态重算，没有同任务的受控重跑。减少重复上下文、调整模型或增加协调层后的因果节省率仍未知。并行和增加子代理可能改善速度，也可能增加启动、通信与返工；节省效果需要结合全部角色的用量、完成时间和交付质量判断。

</details>

## 版本

与 Einzbern 同一版本号，同一次发布。当前 {{version}}。本 README 与 SKILL.md 里的导航表都由 Einzbern 发布时生成，这个仓库里不手改文档。

## 里面有什么

- `SKILL.md`：导航表与三步用法。日常会话只加载这一份。
- `references/`：安装、恢复、更新、迁移、卸载、体检的向导文本。只在安装时加载。

## 完整文档

Einzbern 的 README 与 Wiki。

## 许可

Apache-2.0
