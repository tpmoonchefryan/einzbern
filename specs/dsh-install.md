# 可选的 DSH Web 配套包

通用引擎无需本包。构建者在引擎构建后运行 `node scripts/pack-dsh.mjs --out 新目录`，保留 JSON 输出中的 SHA-256。只从可信渠道取得对应引擎版本的包和摘要，核验后解到独立空目录。以下 ROOT 指解出的 einzbern-dsh-版本号 目录。按 manifest.json 核对各文件。

使用可信 Node 24.22.3。在 ROOT/node_modules 本地准备完整受信依赖树，包括 @deepseek-ai/dsh 和 @deepseek-ai/dsh-hooks-claude-code 各 0.3.0-rc.2、dsh-mana-orchestrate 0.3.0。DSH CLI 必须能解析 yaml。不要借用开发目录、链接或第三方加载器。按同包 dsh-session-work.md 准备独占 HOME、已登记设备、引擎启动器、Web profile 和插件副本。核对读取及展示权限。

仅在专用 Web 已停止时操作。组合模式显式执行以下命令，启动时位于已登记项目根。关闭会话并停止 Web 后再执行最后一行恢复备份。隔离模型试验三步使用相同 EINZBERN_DSH_LOCAL_PORT。

```sh
node "$ROOT/scripts/dsh-maintain.mjs" install
EINZBERN_DSH_WEB=combined node "$ROOT/packages/core/src/dsh-session-work.js"
node "$ROOT/scripts/dsh-maintain.mjs" remove
```

缺少文件先核对依赖和 profile。发现外部修改时保留备份，人工核对，勿强制覆盖。确认恢复后才移除独立配套目录。
