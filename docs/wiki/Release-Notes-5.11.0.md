# Einzbern 5.11.0

Einzbern and Mana Orchestrate ship in lockstep at 5.11.0.

| Module | Release notes |
| --- | --- |
| Decisions | [Governance](Release-Notes-5.11.0-Governance.md) |
| Work items | [Closing work across projects](Release-Notes-5.11.0-Closing-work-across-projects.md) |
| Library upgrades | [Before enabling project targets](Release-Notes-5.11.0-Before-enabling-project-targets.md) |
| Integrations | [Optional DeepSeek Harness integration](Release-Notes-5.11.0-Optional-DeepSeek-Harness-integration.md) |
| Backup and restore | [Recovery](Release-Notes-5.11.0-Recovery.md) |

The complete notes are retained in `docs/releases/5.11.0.md` at tag `v5.11.0`.

[All releases](Release-Notes.md)

## 升级前须知

两者应使用同一版本。升级客户端前请备份整个工作库，确认能从备份重放事件，并为所有读写端安排升级。安装新版和允许共享库切换格式需要分别确认。

## 工单与决定

工单列表区分已完成和满足结案条件的工作。选择涉及项目时核对库、项目和角色。同名项目可能属于不同的库。归属和涉及项目有各自的[检查要求](Gates.md)。重复的执行前拒绝会按项目和原因汇总，逐单结果仍保留。未检查的项目不会显示为通过。

普通纪要继续使用 v1。含定向决定的纪要使用 v2。先让消费纪要的程序能识别新版本，再启用定向写入。撤回限制不会自动授予发布权限。

## 跨项目核对冻结决定

在已登记且能确定项目的代码仓开工时，运行 `recall --view candidates --query "当前任务" --at <UTC>`。即使本地结果为空或已满，也要检查 `governanceReview`。它最多列出三条同库明确指向本项目的有效决定引用和来源编号，不带标题或正文。引用只表示需要核对。先查证原文及例外，再判断当前任务是否受限，其他获准工作继续。此前的召回若缺少同一库头和目标的核对结果，不能替代这一步。

即使升级了客户端，没有逐条指定目标的旧决定仍由有权的来源方核实。不要在真实库试写或猜测目标。

已知来源时也可以单独核对。在 `recall --view candidates` 中用 `--project-id` 指定目标，用 `--governance-project-id` 指定来源。查看 `governanceContext` 中的命中和 `scope-review` 引用。治理候选最多三条，增加 `--limit` 也不能解除这个上限。

若出现 `GOVERNANCE_INCOMPLETE`、库头过期、来源未知或同步未确认，只暂停相关受限动作。由有权限的来源方按同一库头核对全部有效决定，仅交付适用于目标的单条引用。用 `recall-read` 指明 `--target-project-id`、`--governance-project-id`、`--head-event-hash` 和单个 `--refs` 逐条精读。不要转交整份纪要。查询为空、首屏列出三条或撤回限制均不能作为放行依据。

## 升级与恢复

新建和合并库使用格式 4。格式 3 库的普通写入保留原格式。首次写入定向决定时先检查写入端，再升到格式 4，随后追加事件。旧端将无法打开升级后的库。中断后请先用新版核对库清单、各写入端和具体决定是否已落盘，再判断是否需要续写。

按[多设备与云同步](Multi-Device-and-Cloud.md)在隔离环境预演。回退时停止写入和同步，完整留存升级后的库，在另一目录用旧版核实升级前备份。用支持新格式的引擎逐项核对新增事件，完成对账之前保持隔离。不要手改格式号或用旧备份覆盖新库。演练回执只能用于该演练副本。

[上一版发行说明](Release-Notes-5.10.0.md)

## 可选的 DeepSeek Harness 接入

默认安装可以独立运行。受信 Linux x86-64 Web 环境如需只读工单侧栏和官方命令桥，请使用与引擎同版的独立配套包、运行锁和[插件 0.3.0](https://www.npmjs.com/package/dsh-mana-orchestrate/v/0.3.0)。按插件安装说明获取全部归档，依照配套包的校验清单逐一核对。只在获准读取和展示工单的项目上启用。缺少当前版本指针、引擎文件或版本不符时，先恢复整套同版安装。

从旧版本迁移时先停用旧组合，保留原程序、配置和专用目录备份。在新目录和独立配置中验证新会话。折叠侧栏停止新增读取，停桥不会清空已交付的上下文。回退时先退出 Web，再按配套说明撤销新组合并核对备份，最后恢复旧入口。程序回退不会恢复旧库格式。
