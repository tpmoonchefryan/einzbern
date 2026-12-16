# 可选的 DSH Web 配套包

默认关闭，通用引擎无需本包。旧版 0.2.0 仅保留诊断兼容。升级先用原版撤销组合，保留旧安装和完整 HOME 备份，在独立副本部署新版，勿叠加旧入口。构建者在引擎构建后运行 `node scripts/pack-dsh.mjs --plugin 已核验的插件解包目录 --out 新目录`，保留 JSON 输出中的 SHA-256。只从可信渠道取得对应引擎版本的包和摘要，核验后解到独立空目录。以下 ROOT 指解出的 einzbern-dsh-版本号 目录。按 manifest.json 核对各文件。plugin-lock.json 固定插件根目录下 package.json、lib/index.js、lib/client.js 和 cordis.patch.yml 的 SHA-256。安装和启动都检查包内及 profile 两份副本。

使用可信 Node 24.22.3。在 ROOT/node_modules 本地准备完整受信依赖树，包括 @deepseek-ai/dsh 和 @deepseek-ai/dsh-hooks-claude-code 各 0.3.0-rc.2、dsh-mana-orchestrate 0.3.0。DSH CLI 必须能解析 yaml。不要借用开发目录、链接或第三方加载器。按同包 dsh-session-work.md 准备独占 HOME、已登记设备、引擎启动器、Web profile 和插件副本。核对读取及展示权限。

仅在专用 Web 已停止时操作。组合模式显式执行以下命令，启动时位于已登记项目根。关闭会话并停止 Web 后再执行最后一行恢复备份。隔离模型试验三步使用相同 EINZBERN_DSH_LOCAL_PORT。

```sh
node "$ROOT/scripts/dsh-maintain.mjs" install
EINZBERN_DSH_WEB=combined node "$ROOT/packages/core/src/dsh-session-work.js"
node "$ROOT/scripts/dsh-maintain.mjs" remove
```

缺少文件先核对依赖和 profile。发现外部修改时保留备份，人工核对，勿强制覆盖。首次安装输出 installed，原样重复输出 unchanged。撤销输出 removed 后核对原补丁字节及设置、备份移除，再移除独立配套目录。跨文件更新可能中断。撤销失败时保留现场，在独立副本恢复完整备份，使用原路径、依赖、导航和端口复核旧入口。

安装、重装和组合启动前，先核验可信主包及扩展摘要。专用 HOME 下的 `.einzbern/engine/current` 必须指向扩展同版目录。稳定 hook.mjs 应与该目录的 launchers/hook.mjs 一致。预检运行版本目录下的 `scripts/einzbern.mjs engine-list` 核对实际版本，再通过启动器解析并加载 `scripts/einzbern-hook.mjs`，检查 runHookEvent 导出，不触发召回。缺件或错版时拒绝写入及组合启动。停止宿主后可先按上文 remove 撤销，再从已核验备份恢复整套引擎并重试。预检不替代安装物摘要核验。
