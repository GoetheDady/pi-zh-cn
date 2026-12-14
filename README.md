# pi-zh-cn

[![npm version](https://img.shields.io/npm/v/pi-zh-cn.svg)](https://www.npmjs.com/package/pi-zh-cn)
[![CI](https://github.com/GoetheDady/pi-zh-cn/actions/workflows/ci.yml/badge.svg)](https://github.com/GoetheDady/pi-zh-cn/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

pi-zh-cn 是 [pi](https://github.com/earendil-works/pi) 编码助手的简体中文扩展，可汉化终端里的启动提示、状态栏和工具执行结果。

## 安装

请先[安装 pi](https://github.com/earendil-works/pi)，再运行：

```bash
pi install npm:pi-zh-cn
```

退出并重新启动 pi，看到中文启动提示或底部状态栏，就说明汉化已生效。运行 `pi list` 可查看已安装的包。

![Pi 终端中的简体中文界面：顶部显示快捷键和启动帮助，底部状态栏显示“当前目录”和“占比”。](https://raw.githubusercontent.com/GoetheDady/pi-zh-cn/main/docs/images/preview.png)

## 目录

- [安装](#安装)
- [特性](#特性)
- [汉化范围](#汉化范围)
- [卸载与状态检查](#卸载与状态检查)
- [兼容性](#兼容性)
- [改词](#改词)
- [已知局限](#已知局限)
- [开发](#开发)
- [反馈](#反馈)

## 特性

- **零侵入**：只是普通扩展，调用官方扩展 API 替换文案，不打补丁、不改安装目录里的任何文件，pi 正常升级后一般也能直接用
- **不改模型输入**：发给模型的内容保持不变，工具 description 保留英文原文，避免影响模型行为
- **按需开启**：`grep`、`find`、`ls` 或 `powershell` 没开就不会被偷偷打开
- **键位跟随**：快捷键提示跟随你自己的键位配置
- **改词不改源码**：settings.json 里写 `pi-zh-cn.copy` 就能覆盖任意字符串词条，`/zh` 查看生效情况，见[改词](#改词)

## 汉化范围

- 启动画面：标题、快捷键提示、引导语；按 `ctrl+o`（跟随你的键位）展开内置那张完整键位参考表。设了 `quietStartup: true` 时不显示，尊重该设置
- 底部状态栏：当前目录 / 分支 / 会话名、token 与缓存用量、费用、上下文占比、模型和思考等级
- 加载提示：「正在处理…」；thinking 折叠块的标签
- 八个内置工具的执行结果：读取、执行（bash）、编辑、写入、搜索内容、查找文件、列出目录、PowerShell——状态行都是中文，比如「完成」「退出码 N」「耗时 1.2s」，长命令执行中显示「运行中… 已用 1.2s」（命令有输出时每秒刷新），输出被截断时给出「完整输出：<路径>」与「已显示 N / 共 M 行」
- 搜索内容 / 查找文件 / 列出目录：折叠态就显示结果行（grep 15 行、find/ls 20 行，与内置渲染器一致），超出时提示「还有 N 行」
- 搜索内容达到匹配上限时显示中文提示，结果行数包含匹配及其上下文，排除工具附注
- 工具失败时给中文摘要（「读取失败」「搜索失败」「查找失败」「列目录失败」「执行失败」/「退出码 N」），错误原文照常显示，不计入结果行数
- 工具行里的文件路径：家目录缩成 `~/…`；支持 OSC 8 的终端里可点击直接打开文件（终端不支持时自动退化为纯文本）
- 编辑、写入与读取的内容展示沿用 pi 内置渲染器（只有标题和展开提示是中文）：`edit` 显示行号 + 红绿 diff，`write` 预览文件内容（折叠 10 行，`ctrl+o` 展开全量），`read` 展开态保留内置的语法高亮
- 项目信任弹窗：信任/不信任选择，含「信任父文件夹」变体。`defaultProjectTrust` 设成 `always`/`never` 时不弹窗，尊重该设置
- 内置斜杠命令描述：core 全部 24 个命令

## 卸载与状态检查

### 卸载

```bash
pi remove npm:pi-zh-cn
```

### 临时切回英文

觉得中文状态栏不如原生好读，可以在会话里执行：

```text
/footer
```

### 看看汉化状态

```text
/zh
```

列出词条覆盖各层读到了什么、哪些条目生效、终端支持哪些能力。改了设置没反应时先跑它——最常见的两种原因是项目没受信任（整层被跳过）和键名拼错（只在启动时提示一次，容易被刷走）。

## 兼容性

`peerDependencies` 只设下限（`>=0.84.0`）、不设上限，pi 出新版也不会被拦住。兼容性由三项检查保证，规则在这里说明：

1. **push/PR**：按 `package-lock.json` 安装依赖（基线版本见该文件），在 Node.js 22 与 24 上各跑一遍 73 项测试；Node.js 24 上再用 tmux 跑真实终端检查，默认 48 列。这趟证明锁定的基线与当前代码可用，也是日常回归的主检查。
2. **上游金丝雀**（每两天 03:00 UTC）：显式安装三个 pi 包在 npm 上的 `latest`，`--no-save --no-package-lock` 让它忽略 lockfile，也不改写 `package.json` 和 lockfile；先打印 npm 的 `latest` 与实际装上的版本，再跑同一套测试。它证明用户现在装得到的最新版可用，所以基线落后也会在上游发版后两天内暴露问题，并且从不自行抬高基线。
3. **最低支持版**（`minimum-pi` 任务）：先 `npm ci`，再把三个 pi 包装成 0.84.0（`--no-save --no-package-lock`）并断言装到的就是 0.84.0，然后用 `PI_ZH_WIDTH=100` 跑同一个终端检查，检查本身不联网、不调用模型。这是 `>=0.84.0` 下限唯一的实测，证明汉化没有偷偷依赖新版 API。

三者的分工：**金丝雀是真正的安全网**——基线落后也照样用最新版 pi 验证，所以上游发版后两天内就会暴露问题；基线只决定 push/PR 那趟测的是哪一版；最低支持版守住声明的地板。

基线升级仍然是手工的：上游发版后跑 `npm run upstream` 看变更，确认无碍再抬 `devDependencies`、重新生成 lockfile。Dependabot 保留，但它的 PR 只算多一次验证，不是跟进机制——2026-10-12 上游发 1.2.0 之后，它连着两趟（10-14）都判成「No update needed」，日志里已经探到了 1.2.0 的 tarball，仍认为最新版是 1.1.0；基线最后是 10-15 手工抬到 `^1.2.0` 的。它真开出 PR 就顺带跑一遍同样的测试，没开也不会漏，金丝雀兜底。

Node 版本要求跟随 pi，由 pi 自己声明和检查。

平台：macOS 与 Windows 11 都实测过（`#29`，Windows 11 build 26300 / pi 1.8.0 / `powershell.exe` 5.1）。Windows 上两点差异：`powershell` 工具默认不启用，实际走 `bash`；`grep` / `find` / `ls` 也不在默认工具集里，要 `--tools` 带上才能用——在 Windows PowerShell 里这个参数必须加引号（`--tools 'read,bash,grep,find,ls'`），否则逗号会被 shell 拆成多个参数，内置工具反而全消失。

## 改词

某处译法不合口味，不用改源码、也不用 fork——在 pi 的 `settings.json` 里写 `pi-zh-cn.copy`，结构与 [`extensions/zh.ts`](extensions/zh.ts) 一致，叶子写字符串：

```json
{
  "pi-zh-cn": {
    "copy": {
      "footer": { "cwdPrefix": "目录：" },
      "tools": { "bash": { "done": "跑完了" } }
    }
  }
}
```

不知道某个词对应哪个键？在会话里跑 `/zh keys`，按父级分组列出全部可覆盖的词条；`/zh keys bash` 可按子串过滤。分组名就是上面要写的嵌套结构。

- 全局设置在 `~/.pi/agent/settings.json`；项目本地那份（`.pi/settings.json`）在该项目受信任时优先生效，与内置设置同一套信任边界
- 只覆盖字符串条目。`zh.ts` 里有一部分是函数（要拼数字，例如「N 行输出」），JSON 表达不了，那些保持原样（`/zh keys` 会告诉你有多少条属于这种）
- 键名拼错不会有反应——一条都没对上时会提示一次，免得你以为改完了其实没生效
- 删掉某一项后，新开会话或 `/reload` 即恢复默认译法，无需重启 pi

## 已知局限

- 内置菜单和其他硬编码在 pi 源码里的英文保持原样——扩展 API 够不到，除非 fork 上游重编译，不值得。例如 `/settings` 的 `Session share destination`、设备码登录流程的提示、启动时的 `Extension Updates`、外部编辑器失败提示 `External editor exited with code N; prompt unchanged`
- 1.10.0 新增的几处英文同样够不到：`Radius login failed`、`Logged in to <provider>`、`/model` 里的 `preset` / `hf cache` 标签、keybindings.json 无效时的启动警告
- `/settings` 中的 `Notices`（会话提示开关）及其子菜单由 Pi 直接显示，仍为英文。
- 会话内容区由 pi 的 chat 组件直接渲染的提示同样够不到（扩展只能改工具行/header/footer 等，够不到 chat 里的文本组件）。1.6.0 相关的几处：压缩后丢弃推理项的 `OpenAI dropped N reasoning items …`/`Anthropic dropped N thinking blocks … (details in session)`；Esc 打断时的 `Operation aborted`/`Aborted after N retry attempts`；`Response was truncated before completion.`；TUI 起来前写 stderr 的 `Installing <source>...`；退出时单列一行的 `To resume this session:`
- 全屏模式（pi 1.0 起为默认，`tuiMode: "fullscreen"`）文案写死在 pi-tui 里，同样够不到，例如 `↓ Jump to latest message · <键位>`，以及搜索框的 `Find in transcript` / `No matches`
- `read` 折叠态对 `SKILL.md`、`AGENTS.md`/`CLAUDE.md` 以及 pi 自带文档的紧凑显示没有复刻（上游显示 `read skill <名字>`，不显示完整路径）：上游那套路径分类依赖包内未导出的助手，复刻要把 pi 自身的安装路径写死，而只在读这几类文件时才看得出差别，不值得
- 全程没有输出的长命令不显示「运行中…」：pi 只在这条命令产生输出时才重绘工具行，扩展拿不到每秒重绘的机会，只能等执行结束直接给「耗时 N」
- `edit` 在结果返回前不显示行内 diff 预览（上游会在参数到齐后就先算出来展示）：预览依赖未导出的 `computeEditsDiff`，够不到；结果返回后的 diff 显示不受影响

## 开发

```bash
npm install
./node_modules/.bin/tsc -p .   # 类型检查

# 本地试跑（进 TUI 才看得到汉化）
pi --no-session -e ./extensions/index.ts
```

汉化只在 TUI 模式生效。`-p`（print）和 `--json` 是无 UI 模式——pi 给扩展绑定的 `ctx.hasUI` 为 false，扩展第一行就返回了，什么都不替换。拿 `-p` 试跑只能验证「能加载」，看不到中文，别误以为插件没生效。

所有文案都集中在 [`extensions/zh.ts`](extensions/zh.ts)，想改词只动这一个文件就够了。
只是不满意某几处译法、并不想接手维护的话，用[改词](#改词)那节的覆盖机制更省事——
升级插件不会冲掉你的改动。

### 上游兼容性测试（契约测试）

汉化依赖 pi 内部结构（footer 统计行、工具 details 字段、trust.json 语义、
斜杠命令清单等），上游一变就可能静默失效。`test/` 下的契约测试把这些
依赖点逐条断言：实际执行内置工具、实例化 `ProjectTrustStore`、探查内置
footer 的 dist 源码，任一结构变化都会失败并指明该核对哪个文案。

```bash
npm test                # 类型检查 + 常规测试
npm run test:terminal   # 需要 tmux；启动真实 Pi 验证中文命令补全
```

真实终端测试用 tmux 模拟按键并读取屏幕，在隔离的 Pi 会话中验证：48 列终端里，
输入 `/` 能看到完整的中文设置命令说明，按 `Tab` 仍补全英文命令。这项检查也跑在
持续集成里，具体场次与各自证明什么，见[兼容性](#兼容性)。

### 上游跟进报告

契约测试只能回答「本地化有没有被上游改坏」，回答不了「上游新增了什么值得汉化的东西」。后者用这个脚本一次列出来：

```bash
npm run upstream          # 本地基线 → 上游最新
npm run upstream 1.1.0    # 与指定版本比（回溯某次跟进）
```

它直接问 registry 取 tarball（不装依赖、不改仓库任何文件，解压在临时目录），给出比基线新的 CHANGELOG 条目，以及 dist 的变更文件清单——已排除 `bundle/` 与 sourcemap，那些文件名带内容哈希、每次发版全变，不排掉会淹没真正的变更。

这是脚本而不是测试，是有意的：变更清单里必然混着大量与界面无关的重构，要靠人判断；这种噪音混进断言会让金丝雀变得爱报警，而一个爱报警的金丝雀很快就会被忽略。

### 发布

推 tag 即发布：流水线会核对版本号、跑测试、发到 npm 并生成 provenance，认证走
npm Trusted Publishing（OIDC），仓库里没有 `NPM_TOKEN`。完整流程、发完怎么核对、
报 `ENEEDAUTH` 怎么查，见 **[RELEASING.md](RELEASING.md)**。

## 反馈

pi 大版本升级后如果出现错位或残留英文，欢迎[提 issue](https://github.com/GoetheDady/pi-zh-cn/issues)。

改动记录见 [GitHub Releases](https://github.com/GoetheDady/pi-zh-cn/releases)。

## License

[MIT](LICENSE)
