# 多设备与云文件夹

把项目库（新库默认名为 `Ether`）放进 OneDrive、iCloud Drive 等同步目录，多台设备可以共享同一个库。库本身不加密，云账户的访问控制由你选择和维护。

## 已知限制

**同一张工单，同一时间只在一台设备上处理。** 写锁只协调本机写入。多台设备并行工作时，请按工单分工。即使两边轮流操作，如果接手设备还没收到上一次修改就开始编辑，也可能产生冲突。

例如，两台设备都从第 1 版开始编辑同一张工单。一台把摘要改成“核对两行”，另一台改成“核对三行”。两边都能保存并读回第 2 版。同步合并后，工单仍可能是第 2 版，却只有一条修改生效。另一台设备上的助手可能继续按已被拒绝的修改工作。详见 GitHub 议题 #61。

### 换设备时怎样交接

1. 在原设备上停止更新这张工单，确认助手也已停写，记下工单编号、状态和最后一次修改的内容。
2. 等原设备上传完成，再等接手设备下载完成。离线期间可先处理其他独立工单。
3. 在接手设备上重新打开同一张工单，核对状态和修改内容。版本号相同也要核对内容。

### 发现内容不符时

先暂停依赖这次修改的工作。请助手用 `work-show --workspace <库目录> --external-key <工单编号>` 读取当前工单，核对 `record` 中的实际内容。如果有 `rejectedEvents`，按设备、操作和原因核对哪次修改被拒绝。这里也会保留历史记录。Atelier「健康」页的「已拒绝」显示全库总数，单凭这个数字无法判断当前工单是否受影响。

确认应保留的内容。如果仍需补回修改，在一台设备上基于当前工单重新编辑。同步后在接手设备上再次读回，确认内容符合预期再继续。

## 每台设备写自己的流

每台设备在 `akasha/<device-id>/` 里只追加自己的事件。两台设备离线时也可以各自工作，不会同时改写同一个事件文件。云端把各自的目录同步完成后，引擎会读取并合并这些流。每台设备使用自己的索引、快照、写锁与派生视图。

合并时，逻辑时钟和设备身份共同确定事件的处理顺序。引擎保留被拒绝的事件和原因，当前工单只反映已生效的修改。

## 同名新记录与别名

两台设备如果分别新建了同一个 `externalKey`，合并后原记录保留，另一条会改用下一个空闲键，并留下从旧键到新键的别名。该设备之后对这条记录的更新会跟随新键，因此两个记录都能保留，旧键与新键也都能追溯到这次改名。

## 云端占位文件

同步服务有时只留下事件段的占位文件，真正读取会等云端下载。引擎对每个事件段使用有时限的读取；缺省最多等待 30 秒。占位仍未就绪时，命令以 `AKASHA_READ_TIMEOUT` 返回设备和文件信息，不会无限挂起，也不会把未读到的数据当成空库。

## 新格式前先更新每台设备

每条设备流记录最后写入它的引擎版本。普通写入可以继续使用当前库格式；一项操作若要提升库格式，引擎会检查库已知的所有设备。只要有设备版本未知或低于要求，就会以 `LIBRARY_UPGRADE_NOT_READY` 拒绝这次格式升级，并列出先要更新的设备。先更新所有设备，再写入新格式，才能让每台设备都能读取同一份库。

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
