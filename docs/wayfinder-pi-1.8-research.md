# Pi 1.8.0 兼容性调研（#19）

基线：`pi-zh-cn` 提交 `16f47465ed2bbe022ba3bfcddfb3658667325329`，依赖锁定为 Pi 1.7.0。本次对照 [Pi 1.8.0 官方发布记录][release]（2026-12-03）、[1.7.0 发行包][npm17]和 [1.8.0 coding-agent][npm18]、[pi-ai][ai18]、[pi-tui][tui18] 的 npm 发行包，下载后按 npm 登记的 `dist.integrity` 校验 SHA-512（文件内容指纹）。下文 `dist/` 指发行包中用户实际运行的编译产物，源代码链接固定到本次核对的 `v1.8.0` 标签。

**结论：中文底栏已计入 `pi.appendUsage()`；Windows 不需要为这次 Bash 传参变化改写执行层，但仍待实机验证；新增提示只有落在公开展示接口上的才适合补译。** 已知 Pi 1.8.0 在 macOS 通过 71 项常规测试和 1 项真实终端测试；本次另做定向离线验证，不用那 72 项替代以下判断。离线样例在 macOS 26.6.2（arm64）、Node.js 24.19.0 下运行，验证进程禁止联网。未调用在线模型，未复现漏洞。

## 1. 中文底栏：离线验证通过

[公开接口文档][usage-api]把 `pi.appendUsage(record)` 定义为记录独立模型用量的方法，例如子代理有自己的会话，父会话只需登记其用量。发行包中 `dist/core/extensions/loader.js` 将调用交给 `AgentSession`，再由 [`SessionManager.appendUsage`][session-manager] 写入 `{ type: "usage", kind, provider, model, usage, note? }`，不是一条聊天消息。`AgentSession` 发送 `entry_appended`；[交互模式][repaint]遇到 `usage` 会请求重绘，不依赖 `kind` 为 `cache_warm`（缓存预热，即预先填充缓存）。只有缓存预热条目走它自己的聊天提示分支，普通 `subagent` 记录不会新增可见消息。

中文底栏原已支持这种条目：[本扩展 `entryUsage`](../extensions/footer.ts#L91)按 `type` 读取 `usage`，不筛选 `kind`，累加输入、输出、缓存读写和 `cost.total`。追加会改变会话记录的末尾条目及数量，下次渲染会更新统计。与[内置底栏][footer]一样，缓存命中率来自助理消息，不把独立用量当作一次新的助理回复；「占比」单独读取当前上下文（模型实际看到的会话内容）用量。[会话统计][stats]也计入该条目；[`/session` 的按模型明细][breakdown]按记录的 `provider/model` 归类，而不是给中文底栏新增一行。

**离线样例。** 使用发行包的 `DefaultResourceLoader` 和 `createAgentSession`、内存会话与临时配置目录。注册两个内联扩展：第一个通过真实扩展接口调用 `pi.appendUsage()`，第二个在 `session_start` 调用基线的 `setupChineseFooter(ctx)`。以 `mode: "tui"` 绑定扩展，用最小 UI 替身接收 `setFooter` 并以 200 列实际调用中文底栏的 `render`，不发起模型请求。每次提交固定的 `{kind: "subagent", provider: "anthropic", model: "claude-opus-4-5"}`，`usage` 输入 120、输出 35、缓存读 40、写 5、`totalTokens: 200`、`cost.total: 0.125`（美元；样例金额，不是账单）。

| 时点 | 中文底栏统计（省略模型名和对齐空格） | 会话统计 |
| --- | --- | --- |
| 空会话 | `占比0.0%/200k（自动压缩）`，无用量或费用 | 无消息 |
| 第一次追加 | `输入↑120/输出↓35 缓存读40 缓存写5 费用$0.125 占比0.0%/200k` | 总量 200，费用 $0.125 |
| 第二次追加 | `输入↑240/输出↓70 缓存读80 缓存写10 费用$0.250 占比0.0%/200k` | 总量 400，费用 $0.250 |

观察到两次 `entry_appended` 均为 `usage`；上下文仍为 0 token（模型处理文本的计量单位），上下文消息不变。真实交互模式触发重绘是发行包源码判断，本样例验证的是每次追加后渲染的值，不是另一次真实终端测试。**维护建议：**不修统计；若要补自动回归，用这个真实 `pi.appendUsage` 路径补足[已有的缓存预热用量测试](../test/render-footer.test.ts#L253)，避免只模拟一条 `usage` 数据。

## 2. Windows 工具：发行包推断与实测分开

| 场景 | 发行包证据与结论（非 Windows 实测） |
| --- | --- |
| 模型发起 `bash` 工具调用、选中 Git Bash | [发布记录][release]及 `dist/utils/shell.js` 的 [`getShellConfig`][shell]：1.8.0 在 Windows 为 Git Bash 等原生 `bash.exe` 返回 `commandTransport: "env"`，通过环境变量 `PI_BASH_COMMAND` 交付整条命令，不再把命令作为进程参数拼到末尾。传统 WSL（Windows 上的 Linux 子系统）启动器仍走标准输入，`WindowsApps` 启动别名不走新环境变量路径。这是对自行启动 shell 的扩展的接口变化；`dist/core/tools/bash.js` 的[上游本地执行器][bash-transport]已经处理各传输方式。 |
| 模型发起 `powershell` 工具调用 | `dist/core/tools/powershell.js` 从 1.7.0 到 1.8.0 字节相同。[上游工厂][powershell]使用 `getPowerShellConfig()`，优先找 PowerShell 7 并可回退到 Windows PowerShell；返回的是 PowerShell 启动参数，未设置 `commandTransport: "env"`。虽然共用本地执行器，本分支仍通过 `-Command` 参数执行，不受 Git Bash 的新传参分支影响。 |
| 扩展委托和结果展示 | [本扩展同名注册](../extensions/localized-tools.ts#L98)从 `createBashTool(cwd)`、`createPowerShellTool(cwd)` 取得执行方法，只覆盖工具标签与调用/结果展示，不调用 `getShellConfig()` 或自行启动子进程。只有工具表中存在内置 `powershell` 才为它注册中文展示，最后恢复原启用名单，**不等于启用 PowerShell 或保证机器装有 PowerShell**。[中文展示](../extensions/tool-renders.ts#L272)接收内容、截断信息及 `isError`（失败标记），与上游如何传递命令无关；展开保留原始命令输出，状态、退出码和截断说明由中文展示生成。上游执行结果从 [工具组件][tool-component] 交给公开的 `renderCall` 和 `renderResult`（分别决定调用行和结果如何显示）。 |
| 用户自己在编辑器输入 `!` / `!!` | [公开 `user_bash` 事件][user-bash]和 [交互实现][interactive-bash]表明这是独立入口，默认 `AgentSession.executeBash()` 也用上游本地 Bash 执行器，按 Pi 设置取 `shellPath`、`shellCommandPrefix`。它绘制的是 `BashExecutionComponent`，并非同名 `bash` 工具的展示。本扩展没有接管该事件；`!!` 只表示不把结果放入模型上下文，不是 PowerShell 入口，也不会自动套上中文工具行。 |

**已实测（仅 macOS）。** 经本扩展注册的 `bash` 委托执行普通 `printf`，退出码 0，中文展示为「完成」并保留输出；另一个普通样例明确 `exit 7`，返回 `isError: true`、结构化退出码 7，中文展示「退出码 7」，展开仍保留上游英文退出行。用手填的成功结果验证了 `powershell` 的中文展示「完成」及原文保留，**没有执行 PowerShell**。

**待 Windows 实机。** 用已安装的 Git Bash、PowerShell 7 与可用的 Windows PowerShell 分别跑普通短命令，检查输出和成功/非零退出的中文状态，并单独确认 `!` 的内置展示。此次不验证 Windows 上的路径查找、编码及进程退出差异，不把 macOS 或替身结果说成 Windows 兼容认证。另一个本来就存在的边界：上游构建内置 `bash` 时传入 [`shellPath` 和 `shellCommandPrefix`][builtin-settings]，本扩展同名重建只传 `cwd`；报告对默认配置的委托判断不等于承诺自定义设置完全一致。

## 3. 新增英文提示：按文本来源决定能否补译

判断标准：公开接口必须能替换**原显示位置**，且无需改动工具返回给模型的内容。能自己弹一条中文通知，不等于能替换 Pi 内置英文；也不把私有组件改写、拦截整条命令或修改模型输出算作补译。

| 1.8.0 的候选 | 可达性与维护判断 |
| --- | --- |
| Windows `find` 使用路径通配模式时可能出现的匹配展开上限错误 | **工具展示可达，源错误不改。** [发布记录][release]确认 `minimatch`（路径通配匹配库）升级后超出模式展开上限会报错；`dist/core/tools/find.js` 的 [Windows 路径分支][find] 使用此库并将异常作为工具失败返回。可在同名 `find` 的 `renderResult` 或公开的 [`pi.registerToolRenderer`][renderer-api] 用失败标记和已确认的错误类型/文本做仅展示的中文摘要。本扩展当前的[计数渲染](../extensions/tool-renders.ts#L347)未读取 `isError`，不宜把错误文本当作匹配条目数。这里没有运行触发上限的输入，也不承诺完整翻译第三方错误。`/model` 的过滤错误、包过滤报错不走这个工具展示位置，不能用同一渲染器覆盖。 |
| Git Bash 新传参缺失的诊断（提及 `PI_BASH_COMMAND`） | **只有作为工具结果时才可达，正常使用不应出现。** [上游传输实现][shell]的诊断面向仍按旧方式自行启动 shell 的调用者，本扩展走新版内置执行器，不应常规触发。若其他调用方把错误呈为 shell 工具结果，可用结果渲染器加中文摘要；直接写到调用者终端或 `!` 专用组件的文案不经本扩展的工具渲染。不为该诊断新增默认词条。 |
| 登录 llama.cpp 后 `No llama.cpp models are available. Use /llama to download or load a model, then /model to select it.`、`Use /model to select a llama.cpp model.` | **不可达。** `dist/modes/interactive/interactive-mode.js` 的 [登录引导][llama-copy]、[登录完成流程][login]在模型目录刷新后由 Pi 直接显示错误或状态；扩展可用 `ctx.ui.notify()` 发自己的消息，不能替换这一条。`/model` 补全描述可翻译，不等于能翻译其选择器或登录结果。 |
| 终端断开后下次启动的 `pi exited on … because its terminal went away (…). Use /resume to continue that session.` | **不可达。** [交互模式][crash-copy]消费上次退出记录并直接调用 `showWarning`，不是可替换启动 `header`、扩展状态或工具结果；`session_shutdown` 用于清理，不提供下一次启动提示的文字替换入口。新版恢复命令在部分情况下改用会话文件路径，这是生成参数的变化，也不新增可替换文案。 |
| `pi.appendUsage()`、`/session` 与斜杠命令说明 | **底栏及补全可达，内置统计页面不可达。** `ctx.ui.setFooter` 已替换底栏，[`ctx.ui.addAutocompleteProvider`][autocomplete]可改补全项 `description`，但 1.7.0 与 1.8.0 的 `dist/core/slash-commands.js` 相同，无需新增内置命令说明词条。普通独立用量不新增英文聊天行；`/session` 页面仍由 [内置 `handleSessionCommand`][session-copy]拼装。 |

发布记录里的快捷键、输入框光标、路径补全、HTML 费用和 WSL 分支轮询修正不是新的待译词条。例如，WSL 分支轮询属于 [Pi 的 `FooterDataProvider`][wsl-footer]；中文底栏从它读取分支、注册分支变更重绘，不自行检测 WSL。模型、MCP（模型上下文协议，用来接入外部工具）和命令行诊断也不应因为新增发布条目就整体送入扩展词条表。[公开 UI 文档][ui]列明扩展能提供或替换的组件，并没有通用的内置通知翻译接口。

**供维护决策：**不因 `appendUsage` 修底栏，不为 Git Bash 改写执行器；保留 Windows 普通命令实测项。若要补译，优先处理确认进入工具结果的 `find` 错误摘要；登录、断开提示和内置统计页只记录为扩展局限。这份调研不修改业务代码、依赖、议题或路线图。

[release]: https://github.com/earendil-works/pi/releases/tag/v1.8.0
[npm17]: https://registry.npmjs.org/@earendil-works/pi-coding-agent/1.7.0
[npm18]: https://registry.npmjs.org/@earendil-works/pi-coding-agent/1.8.0
[ai18]: https://registry.npmjs.org/@earendil-works/pi-ai/1.8.0
[tui18]: https://registry.npmjs.org/@earendil-works/pi-tui/1.8.0
[usage-api]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/docs/extensions.md#piappendusagerecord
[session-manager]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/core/session-manager.ts#L1282-L1297
[repaint]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/modes/interactive/interactive-mode.ts#L3686-L3701
[footer]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/modes/interactive/components/footer.ts#L122-L147
[stats]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/core/agent-session.ts#L4400-L4454
[breakdown]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/core/usage-totals.ts#L66-L102
[shell]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/utils/shell.ts#L13-L56
[bash-transport]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/core/tools/bash.ts#L118-L150
[powershell]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/core/tools/powershell.ts#L41-L87
[tool-component]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/modes/interactive/components/tool-execution.ts#L314-L339
[builtin-settings]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/core/agent-session.ts#L3834-L3847
[user-bash]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/docs/extensions.md#user_bash
[interactive-bash]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/modes/interactive/interactive-mode.ts#L7327-L7400
[find]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/core/tools/find.ts#L220-L238
[renderer-api]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/docs/extensions.md#piregistertoolrendererresolver
[llama-copy]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/modes/interactive/interactive-mode.ts#L415-L432
[login]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/modes/interactive/interactive-mode.ts#L6410-L6498
[crash-copy]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/modes/interactive/interactive-mode.ts#L1372-L1381
[autocomplete]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/docs/extensions.md#autocomplete-providers
[session-copy]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/modes/interactive/interactive-mode.ts#L7031-L7078
[wsl-footer]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/src/core/footer-data-provider.ts#L78-L90
[ui]: https://github.com/earendil-works/pi/blob/v1.8.0/packages/coding-agent/docs/extensions.md#ctxui
