# 多设备与云文件夹

把项目库（新库默认名为 `Ether`）放进 OneDrive、iCloud Drive 等同步目录，多台设备可以共享同一个库。库本身不加密，云账户的访问控制由你选择和维护。

## 已知限制

**同一张工单，同一时间只在一台设备上处理。** 写锁只协调本机写入。多台设备并行工作时，请按工单分工。即使两边轮流操作，如果接手设备还没收到上一次修改就开始编辑，也可能产生冲突。

例如，两台设备都从第 1 版开始编辑同一张工单。一台把摘要改成“核对两行”，另一台改成“核对三行”。两边都能保存并读回第 2 版。同步合并后，工单仍可能是第 2 版，却只有一条修改生效。另一台设备上的助手可能继续按已被拒绝的修改工作。详见 GitHub 议题 #61。

### 换设备时怎样交接

1. 在原设备上停止更新这张工单，确认助手也已停写，记下工单编号、状态和最后一次修改的内容。
2. 等原设备上传完成，再等接手设备下载完成。离线期间可先处理其他独立工单。
3. 在接手设备上重新打开同一张工单，核对状态和修改内容。版本号相同也要核对内容。

### 助手怎样核实上一次写入

议题 #61 按已知限制处理。引擎不会因为旧写入被拒绝就自动阻止下一次状态变更。交接时由助手或操作者执行以下检查。

1. 保存写入回执的 `workspaceId`、`record.id`、`record.revision` 和预期改动（例如状态与摘要）。本机读回成功时只记为「本机已保存」。回执的 `ids` 指记录，`headEventHash` 表示库的头部，两者都不能当作这次写入的事件 ID。
2. 如需精确追踪，停写后在本机用核心接口 `await materializeWorkspaceFromGenesis(root)` 读取 `events`。按设备、工单、操作、修改前后内容和写入范围定位原事件，保留其 `deviceId`、`id` 和 `eventHash`。不能唯一定位时保留「待核实」，不要猜测最后一条就是本次写入。
3. 等同步完成，在接手端用同一接口确认原事件已到达且哈希一致。执行 `work-show --workspace <库目录> --id <工单内部 ID>`，核对库和记录身份。逐条比对 `rejectedEvents` 的 `deviceId`、`eventId` 与原事件的 `deviceId`、`id`。若命中，记录 `reasonCode`，暂停依赖这次写入的操作。没有该字段也要核对实际状态、摘要及所依赖的内容。
4. 原事件未到达、内容不一致或同步状态不明时继续等待或人工核对。确认原事件已到达、未被拒且内容符合预期后，才可按本次读回结果继续。补录时另存新事件身份，重复上述检查。旧拒绝记录仍会保留，无关工单可独立处理。

### 发现内容不符时

先暂停依赖这次修改的工作。请助手用 `work-show --workspace <库目录> --external-key <工单编号>` 读取当前工单，核对 `record` 中的实际内容。如果有 `rejectedEvents`，按设备、操作和原因核对哪次修改被拒绝。这里也会保留历史记录。Atelier「健康」页的「已拒绝」显示全库总数，单凭这个数字无法判断当前工单是否受影响。

确认应保留的内容。如果仍需补回修改，在一台设备上基于当前工单重新编辑。同步后在接手设备上再次读回，确认内容符合预期再继续。

## 每台设备写自己的流

每台设备在 `akasha/<device-id>/` 里只追加自己的事件。两台设备离线时也可以各自工作，不会同时改写同一个事件文件。云端把各自的目录同步完成后，引擎会读取并合并这些流。每台设备使用自己的索引、快照、写锁与派生视图。

合并时，逻辑时钟和设备身份共同确定事件的处理顺序。引擎保留被拒绝的事件和原因，当前工单只反映已生效的修改。

### 隔离运行时用哪个身份

在已有库上，先确认调用方有写入权限，并核对库和设备的 ID。显示名相同、能读到设备文件或能打开库，都不足以确认写权。不要复制设备文件。

- **本机日常写入**使用原设备目录，不设置 `EINZBERN_LIBRARY_WRITER`。新空库允许首次写入。向已有事件流续写时要能校验本机的流清单。
- **同一台设备在不同工作树中隔离运行**时，保留私有的 `EINZBERN_HOME`。仅为这一次命令设置 `EINZBERN_LIBRARY_WRITER`，值为下面的 JSON。把 `root` 和 `home` 换成解析后的物理绝对路径，分别用库根清单和独立核实的本机身份核对两个 ID。只有写入身份和本机库锁跟随绑定，配置和缓存仍留在隔离目录。换库要重新核对。
- **经批准加入的独立设备**在自己的 `EINZBERN_HOME` 用核心接口 `await readOrCreateDevice()` 初始化一次，核实新 ID。用它自己的目录和 ID 填写绑定，建议先在首次写入治理事件时加上 `"enroll": true`，读回正式流清单和事件后移除登记选项，再写知识卡。若先写知识卡，首次写卡和随后首次写治理事件都要分别加上登记选项，每次确认成功后移除。日常使用时移除整个临时绑定，隔离运行时仍按上一步逐次绑定。

```json
{"root":"<库根目录>","libraryId":"<库 ID>","home":"<获准设备目录>","deviceId":"<设备 ID>"}
```

遇到 `DEVICE_FILE_INVALID` 先查绑定和身份。遇到 `FILE_LOCK_TIMEOUT` 先等持锁操作结束。重试前按原键核对流头、事件和生效内容，只补未提交的操作。重复键或结果不明时先查清，勿改用临时身份或登记新设备来重试。

使用核心追加接口时，显式绑定的设备必须与目标流和写锁一致。首次写入治理事件时，引擎会在设备目录的锁旁保存 `.pending` 摘要。新空库的本机首写和四字段绑定首写也会保存摘要。

首写中断后先停写，保留原库、设备目录、摘要、事件段和临时清单。核对库根格式、最低引擎版本和正式流清单。若已提交，核对事件并移除曾用的登记选项，不再补写。若确认未提交且摘要可核验，使用原设备、原库路径、原请求、时间和分段配置重试。原来无绑定就保持无绑定，原来使用四字段绑定就保留四字段，只有原来明确登记时才保留 `"enroll": true`。不要改用定向纪要触发升级。缺少依据、旧流丢失清单、摘要或暂存内容不符、格式意外变化时，保留现场核查，勿自行删改文件或接管流目录。

若新端首写就是定向纪要，即使库根已是格式 4，引擎也会在写入第一段前先发布格式 4、序号 0 的正式流清单。这样，即使库根清单迟到，先收到完整流目录的旧端也会因格式不兼容而拒写。**序号 0 表示首条事件尚未提交。** 此时保留原登记选项和 `.pending`，不要转写知识卡。若序号已前进但摘要仍在，按正式清单核对事件后再决定是否需要重试。

## 同名新记录与别名

两台设备如果分别新建了同一个 `externalKey`，合并后原记录保留，另一条会改用下一个空闲键，并留下从旧键到新键的别名。该设备之后对这条记录的更新会跟随新键，因此两个记录都能保留，旧键与新键也都能追溯到这次改名。

## 云端占位文件

同步服务有时只留下事件段的占位文件，真正读取会等云端下载。设置了读取时限时，超时会返回 `AKASHA_READ_TIMEOUT` 和设备、文件信息。先取回文件再核对，不能把未读到的数据当成空库。

## 新格式前先更新每台设备

普通写入可以沿用格式 3。用 5.11.0 首次记录含 `targetProjects` 的决定时，引擎会在检查通过后把库升到格式 4。**不要在共享库试写来判断能否升级。** 先取得真实切换授权，另行确认设备变更、撤权和回退的权限。隔离副本上的结果只适用于该副本。

### 切换前逐项核对

1. **停写并等同步完成。** 停止所有设备、助手和自动任务的写入，关闭旧进程。等各端上传、下载完毕，取回占位文件，核对库 ID、文件清单和各流的序号、头哈希。确认没有冲突副本、在途修改或未受控的离线队列，再暂停同步。若发现迟到文件或流头变化，从这一步重新开始。
2. **留一份完整备份。** 确认有空间分别保留备份、升级库、恢复库和增量。把整个库复制到同步范围外的持久私有目录，包含空目录、隐藏文件、归档、所有历史流和两处退出回执。不用硬链接或符号链接。按相对路径核对复制前后的源库与备份，逐项比对类型、字节数和 SHA-256，单独保管库外台账。
3. **验证恢复。** 封存备份，在另一空目录恢复，用独立缓存执行 `chain-validate` 从头回放。对照逐流序号和头哈希、历史事件、拒绝记录、工单及有效决定，再核对退出回执和升级就绪状态。归档可能与现有流共享历史前缀，按回放结果核实，不能把事件数直接相加。
4. **查清每个写入端。** 用核心接口 `readStreamDevices(root)` 列出含已退出端的历史清单，`previewMaintenance(root)` 只读核对历史，列出清单摘要、事件数和还需核实的控制条件。按设备 ID 对照上次清单，逐项调查新增、变化和缺失。流清单只记录最后写入的引擎版本。另查每台设备实际安装及运行的版本、账户和当前写权。同名、归档、长期未写、离线或匹配到旧目录都不能证明已撤权。
5. **逐端处理。** 在用端升级到兼容版本后，只让该端按原身份做一次获准的普通写入，核实流清单已记录版本。要退出的端按下节处理。未核实的端保留在清单中，暂停切换。变更后重新停写、等同步完成、备份并独立回放。保留处理前的备份，以最后核实的格式 3 备份作为回退起点。
6. **预检目标格式。** 用拟执行升级的引擎和身份，重新打开库，核对 `status` 的 `multiDevice.devices`、`ready` 和 `hint`。用核心接口 `libraryUpgradeReadiness(library, {targetFormat: 4})` 明确检查目标。已验证退出的设备不再列入待升级端，本机按正在执行的引擎判断。其他端版本未知或低于升级引擎版本时，升级写入会被 `LIBRARY_UPGRADE_NOT_READY` 拒绝。即使显示就绪，写权、版本、备份或同步仍有疑点也要暂停，补齐证据并重做预检。

### 退出不再写入的设备

维护人员先在库外撤销对应写权，持续阻止旧安装和离线队列回写。旧引擎可能不识别退出回执。保持停写，由另一获准身份逐项调用核心接口 `retireStreamDevice`。其 `verifyRevocation` 必须对照独立撤权记录，核实库 ID、设备 ID、规范化流清单的 SHA-256、操作者、证据引用、退出时间和已撤销写权的明确结论。

每项都要比对 `akasha/<device-id>/retirement.json` 和库根的 `retired-<device-id>.json`，两份须逐字相同且与台账一致。确认流清单和事件未变再继续。只剩一份也会阻止该身份续写，并阻止升级。中断后重核库外记录，用完全相同的回执重试未完成项。回执冲突或两份都丢失时停下查账，不能仅靠流发现双份丢失。保留旧流和回执。重新接入需重新核准权限，用兼容引擎和全新身份。

### 升级、验证与恢复

1. **先在独立副本演练。** 从同一备份另建互不影响的完整副本，全程断开同步。保留原样对照，条件不足时用有效输入核实升级被拒、未增流且文件未变。缺少操作者等输入错误不能证明升级检查已生效。在另一个受控副本验证升级、读写和回退。只在副本上测试旧引擎新开库、旧句柄续写、清单迟到和中断重试，核实旧端因格式不兼容被拒且文件未变。
2. **隔离演练材料。** 从已核对校验和并解压的发行包内用 Node.js 的 ESM 导入 `scripts/isolated-maintenance.mjs`。仅检查时调用 `previewMaintenance(root)`。中断后用原副本路径和原演练设备目录调用 `openIsolatedMaintenance(root, home)`。本地退出演练接口 `createIsolatedMaintenance` 仅适用于已停写且无退出回执的备份。使用独占的本地 Linux 私有目录和全新演练设备目录，两者权限均为 `0700`。确认同一用户下没有其他写入进程。保留原目录、演练端和两处控制文件。不要把演练台账、回执或副本接入共享库。

   若退出操作中断，保持停写，使用原路径和原演练端调用 `openIsolatedMaintenance(root, home)`，重新执行 `preview()`，逐项对照两份正式回执与库外台账。`missing` 为空不能证明操作已完成。对未完成项，从本次预览中选取与原回执一致的新计划对象交给 `retire`。只有位置、命名和逐字内容均符合原会话的暂存文件才能用于恢复。两份正式回执齐全后由引擎清理该项暂存。材料不符时停下核查，不手删或移植暂存文件。

3. **获准切换时保持单端写入。** 重新确认上面的条件和回退备份仍有效。用兼容端记录计划中的首条定向决定，保留操作者、原始请求和外部键。引擎先更新库根清单，再更新写入流的格式，最后才提交事件。
4. **核实后逐端恢复。** 核对库根的 `formatVersion` 为 4、`minEngineVersion` 与升级引擎一致，写入流为格式 4。核实历史事件和有效决定的变化只来自预期操作，定向决定只提交一次，目标项目读到预期内容。确认兼容端能读写并回放，保留变更清单。先恢复同步，逐端核对库根、各流和业务内容一致，再恢复获准的写入。发现缺失、意外拒绝或分歧就停写并暂停同步。

### 升级写入中断时

保持停写并暂停同步，保留现场。用兼容端重新打开并从头回放，按原键查决定、目标和流头。以正式流清单的已提交序号、段长度和头哈希为准。让引擎处理已退出进程的锁，不要手改清单或截断事件段。

| 观察到的状态 | 下一步 |
| --- | --- |
| 库根仍是格式 3，写入流已是格式 4 | 可能是库根清单迟到。隔离旧端，核对各端清单，查明差异前禁止续写 |
| 库根已是格式 4，写入流仍是格式 3 或目标事件未提交 | 旧端保持停写。复核升级前的准入证据和当前状态，不能仅凭库根格式认定决定已提交 |
| 新端首写时流目录为空、仅有临时清单或正式清单序号为 0 | 核对首写摘要、库根及流的所有暂存文件。缺少摘要或任一文件不符就停写，不能按已登记端续写 |
| 正式清单中没有目标事件，即使临时清单或段尾已有完整内容 | 确认未提交、清单差异已查清且预检仍通过，才由原兼容端按同一请求重试，随后再次回放 |
| 已有同键记录，或重试返回 `WORKSPACE_INPUT_INVALID` | 核实事件哈希、决定正文、定向目标和生效情况。完全一致就不再重写。只有错误码无法确认成功，结果不明或冲突时暂停 |

### 需要回退时

1. 停写并隔离各副本，保留升级后的完整库，用兼容引擎独立回放。以切换前备份的逐流序号和头哈希为界，核对历史前缀。单独保存此后每个新增事件的原文及其流、序号、哈希、目标和处理结果，包含新流、迟到修改和被拒事件。按序号和前驱核对，不用时间戳划界。
2. 从封存的格式 3 备份恢复到**另一个空目录**，复核全量摘要、回执和库外撤权。用支持该格式的引擎独立回放，逐项核对历史事件和有效决定。需验证写入时再另建一份断开同步的恢复副本，写入获准的普通记录并重新读回。不要原地降级、覆盖升级库或把新事件段拼进旧库。
3. 逐条人工对账，记录已生效、需补录和仍有争议的内容。只用旧格式能表达的获准操作补录并读回。旧格式无法保真的定向决定须原样保留正文和目标，交由负责人裁定。历史分叉或未决项先保留并暂停。完成对账并确认唯一获准共享的恢复库后，隔离旧同步队列，再逐端同步核对、恢复写入。

## Stable project targets

A project reference contains library and project identities, never a device path.
Register the same restored libraries on each device. Multiple repositories may
share one product identity. Different physical locations claiming the same
identity on one device are reported as ambiguous; equal display names never
collapse distinct targets. Unavailable references stay saved on work items.

A restored project library keeps naming its coordination library. Another
device recognizes that identity and never creates a second coordination library
for it. Until the coordination library is present on that device and registered
with `library-register`, the device keeps the binding without opening the
coordination's records.

### Check a child project and a linked Git worktree before dispatch

Run `work-project-context` for the current work revision and inspect each
target separately. In an implementation request, `implementationHints` identifies
missing device registration, a registered parent of the current directory in
the same library, and missing or denied source permission. A parent is only a
lead. Confirm the target library ID, project ID and actual checkout first.

If you intend to persist a new device mapping, check `library-register --help`
and confirm the mapping before running the following command. Cancel by
leaving the registry unchanged.

```text
einzbern library-register --library <library-directory> --project <main-checkout> --project-id <project-id> --at <UTC>
```

For a linked Git worktree, use a built Einzbern source checkout to preview the
identity of its registered main checkout. The second invocation checks the
confirmed pair again and produces a proposed request fragment.

```text
node scripts/worktree-context.mjs "<linked-checkout>"
node scripts/worktree-context.mjs "<linked-checkout>" "<library-id>/<project-id>"
```

Compare both IDs with the work target. Stop on a mismatch, an ambiguous
registration or an independent clone. The script writes nothing. It returns
no writable roots. Ask the host to verify the actual checkout and each
authorized root for this attempt. Respect a denial. After a move, revocation
or scope change, discard the earlier proposal and repeat the check.
Re-run `work-project-context` with the current revision and the host's
execution request, then inspect `executionDecision` and `dispatchAdmitted`
before starting a managed attempt. A project reference alone never grants access.

### Access to a synchronized library

The owner manages access through the cloud folder's sharing policy and local
filesystem permissions. A synchronized library requires no second enrollment,
device approval list or per-update approval. To revoke access, change the
provider's sharing settings and review local copies separately. Device IDs
label streams for synchronization. They do not attest to the person or
device that produced a change. Keep the folder limited to trusted writers.
Format, integrity, conflict and local path checks continue to apply.
