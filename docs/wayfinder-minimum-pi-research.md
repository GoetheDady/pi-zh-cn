# 核实能运行核心汉化的最早 Pi 版本

> 2026-12-09 · 扩展基线：`16f47465ed2bbe022ba3bfcddfb3658667325329`（pi-zh-cn 0.2.15）

## 结论

**官方 npm 发行版 Pi `0.81.0` 是本次验证的最早版本**：使用 Pi 自己的扩展加载器，在 macOS 上不改扩展，能启动、显示中文底栏、显示斜杠命令的中文说明，并用 Tab 补全原始英文命令。在有、无已选模型两种情况下，100 列及 48 列均通过。上一档 `0.80.10` 在已选模型时加载了扩展，但渲染底栏时退出；100 列一样失败，不是窄屏问题。

这里的最低版本指**官方 `@earendil-works/pi-coding-agent` npm 包、须在已选模型时也能使用的核心汉化**。不是全功能、全平台承诺，也没有变更扩展的发布元数据（[`package.json`](../package.json) 仍声明 `>=0.84.0`）。

## 官方发布包与源码证据

1. **真正的底栏边界是 `ModelRegistry.getProvider()`。** [`extensions/footer.ts:266`](../extensions/footer.ts#L266) 只要有已选模型，就调用 `ctx.modelRegistry.getProvider()` 来获取该模型的供应商信息；有模型时，这个调用没有旧版回退。上游 [`0.80.10` 的 `model-registry.ts`](https://github.com/earendil-works/pi/blob/8dc78834cde4e329284cf505f9e3f99763df5529/packages/coding-agent/src/core/model-registry.ts#L85-L105) 有 `getProviderDisplayName()`，但没有对扩展公开 `getProvider()`；[`0.81.0` 的实现](https://github.com/earendil-works/pi/blob/9c480b6ad2c7419875a7a850fb4ad5f9232313b8/packages/coding-agent/src/core/model-registry.ts#L85-L110) 在第 95 行新增该方法。
2. **相邻是 `0.80.10` → `0.81.0`。** 从 [npm 官方版本索引](https://registry.npmjs.org/@earendil-works%2Fpi-coding-agent) 取版本和各自的 `dist.tarball`（发布压缩包下载地址），按版本号排序。索引中早于 `0.81.0` 的 33 个版本（`0.74.0` 至 `0.80.10`）的包内 `package/dist/core/model-registry.js` 均没有 `getProvider()` 方法定义。扫描匹配 `^[[:space:]]+getProvider\(`，不把内部的 `this.runtime.getProvider(...)` 调用算作公开方法。[`0.80.10` 发布包](https://registry.npmjs.org/@earendil-works/pi-coding-agent/-/pi-coding-agent-0.80.10.tgz)无匹配，[`0.81.0` 发布包](https://registry.npmjs.org/@earendil-works/pi-coding-agent/-/pi-coding-agent-0.81.0.tgz)有匹配。较早各版未逐个实跑，也不据此排除无模型时偶然可用的旧版。
3. **`createPowerShellTool` 缺失属实，但不是本次启动方式的门槛。** 官方 [`0.84.0` 发布包](https://registry.npmjs.org/@earendil-works/pi-coding-agent/-/pi-coding-agent-0.84.0.tgz)确实不导出它；`0.84.1`、[`0.84.2`](https://registry.npmjs.org/@earendil-works/pi-coding-agent/-/pi-coding-agent-0.84.2.tgz)也没有，[`0.84.3` 发布包](https://registry.npmjs.org/@earendil-works/pi-coding-agent/-/pi-coding-agent-0.84.3.tgz)和[同版变更记录](https://github.com/earendil-works/pi/blob/bfb004d4418ff05c6f909eaaab856cbe75c1fde0/packages/coding-agent/CHANGELOG.md#L5-L20)首次有此工具。用 Node.js 直接 `import("./extensions/index.ts")`，`0.81.0`、`0.84.0` 都复现 `does not provide an export named 'createPowerShellTool'`。但 `pi -e` 用 [jiti 加载扩展](https://github.com/earendil-works/pi/blob/9c480b6ad2c7419875a7a850fb4ad5f9232313b8/packages/coding-agent/src/core/extensions/loader.ts#L400-L422)（Pi 用来转换、加载 TypeScript 的工具），不是这条 Node.js 原生导入路径；[扩展只在 Pi 报告有内置 `powershell` 工具时才调用该函数](../extensions/localized-tools.ts#L321)。实际 `pi -e` 在 `0.81.0`、`0.84.0` 都通过，因此不能用直接导入的失败推断这条启动路径也失败；原先 `0.84.0` 的观察若来自其他环境，不能从本次测试断定其原因。

## 隔离终端验证

环境：macOS 26.6.2（Apple Silicon / arm64）、Node.js `24.19.0`、npm `11.6.2`、tmux `3.6a`（可开独立终端并抓取屏幕的工具）。每版分别固定 npm 的 `pi-coding-agent`、`pi-ai`、`pi-tui` 三包到同一版本，用 `npm ls` 和 `pi --version` 核对。Pi 在干净的 `HOME`、配置目录和空白项目目录运行，禁用自动发现的扩展和技能，只显式加载未修改的汉化入口。已选模型场景使用无真实凭据的本地占位模型，未发送模型请求。

| Pi 版本 / 条件 | 启动、底栏及斜杠命令补全 |
| --- | --- |
| `0.81.0`，有模型 / 无模型，100 列 | 通过。底栏有 `当前目录：`、`（自动压缩）`；`/`、`/set` 均显示 `settings` 和完整的 `打开设置菜单`；Tab 后输入栏为 `/settings`；执行 `/zh` 显示 `pi-zh-cn 状态`，确认扩展已加载。 |
| `0.81.0`，有模型 / 无模型，48 列 | 核心检查仍通过。长路径缩为 `...`，但 `打开设置菜单` 完整，Tab 仍填入 `/settings`。 |
| `0.80.10`，有模型，100 / 48 列 | `TypeError: ctx.modelRegistry.getProvider is not a function`，调用栈指向 `extensions/footer.ts:267`，进程退出码为 1，无法继续验收补全。100 列不加载扩展时能正常启动，补全显示英文 `Open settings menu`。 |
| `0.83.0`、`0.84.0`、`0.84.2`、`0.84.3`，100 列 | 补充对照：均实测出现中文底栏、中文 `settings` 说明，并用 Tab 填入 `/settings`，包括没有 `createPowerShellTool` 的版本。 |

首轮原样跑[仓库的 48 列终端测试](../test/autocomplete.terminal.ts#L67)时，`0.84.0`、`0.84.2`、`0.84.3`、`0.84.4` 在绘制界面前退出；单独捕获启动输出为 `Error: Unknown option: --agent-dir`（在 `0.84.3` 确认）。这是测试启动参数不兼容，不是窄屏截字或扩展导入错误。复测使用[旧版已实现的 `PI_CODING_AGENT_DIR`](https://github.com/earendil-works/pi/blob/9c480b6ad2c7419875a7a850fb4ad5f9232313b8/packages/coding-agent/src/config.ts#L494-L531)指定配置目录，没有改仓库测试。

### 复现相邻两版

在基线的独立 Git 检出目录运行下面的命令。分别令 `version=0.81.0` 和 `version=0.80.10`；`width=48` 可复核窄屏。以下为有模型的场景，省略 `models.json` 与 `--provider fixture --model local-test` 即为无模型场景。

```sh
export PATH="/opt/homebrew/bin:/usr/bin:/bin:$HOME/.local/bin:$PATH"
version=0.81.0
width=100
scratch=$(mktemp -d /tmp/pi-min.XXXXXX)
mkdir -p "$scratch/home" "$scratch/agent" "$scratch/work"
cp -R extensions "$scratch/"
HOME="$scratch/home" npm --prefix "$scratch" --registry=https://registry.npmjs.org \
  install --no-audit --no-fund --save-exact \
  "@earendil-works/pi-coding-agent@$version" "@earendil-works/pi-ai@$version" \
  "@earendil-works/pi-tui@$version"
npm --prefix "$scratch" ls @earendil-works/pi-coding-agent @earendil-works/pi-ai @earendil-works/pi-tui --depth=1
cat > "$scratch/agent/models.json" <<'JSON'
{"providers":{"fixture":{"baseUrl":"http://127.0.0.1:1/v1","api":"openai-completions","apiKey":"offline-placeholder","models":[{"id":"local-test","name":"Local test","contextWindow":8192,"maxTokens":1024}]}}}
JSON

# 在独立 tmux 服务上操作；参数原样传给 tmux；返回其标准输出和退出状态。
isolated_tmux() {
  env -i HOME="$scratch/home" PATH="$PATH" LANG=en_US.UTF-8 PI_OFFLINE=1 \
    PI_CODING_AGENT_DIR="$scratch/agent" tmux -u -S "$scratch/tmux.sock" -f /dev/null "$@"
}
isolated_tmux new-session -d -s pi -x "$width" -y 24 -c "$scratch/work" 'sleep 30'
isolated_tmux set-option -t pi remain-on-exit on
isolated_tmux respawn-pane -k -t pi "$(command -v node)" "$scratch/node_modules/.bin/pi" \
  --no-session --no-skills --no-extensions -e "$scratch/extensions/index.ts" \
  --provider fixture --model local-test
```

用 `isolated_tmux capture-pane -p -t pi` 等到中文底栏或报错。通过时，分别运行 `isolated_tmux send-keys -t pi -l /`、`isolated_tmux send-keys -t pi -l set`、`isolated_tmux send-keys -t pi Tab`，每步抓取屏幕。100 列的关键原文摘录（目录用占位符替代，列间空格省略）：

```text
0.81.0 启动: 当前目录：[临时目录]/work
             占比0.0%/8.2k（自动压缩）  local-test
输入 /:      → settings       打开设置菜单
输入 /set:   → settings    打开设置菜单
按 Tab:      /settings
0.80.10:     TypeError: ctx.modelRegistry.getProvider is not a function
```

用 `isolated_tmux send-keys -t pi C-u` 清空输入，再输入 `/zh` 并按 Enter 可核对加载状态。最后运行 `isolated_tmux kill-server` 关闭该临时终端。省略 `-e "$scratch/extensions/index.ts"` 是未加载扩展的对照。

## 未覆盖范围

未验证 Windows（含 PowerShell）、Linux、Bun 可执行包或其他安装渠道；未验证真实模型请求、工具执行、信任弹窗以及所有文案和所有终端宽度。`1.7.0`、`1.8.0` 的常规与终端测试通过属于已有记录，本次未重跑，也未以此推断中间各版全部兼容。
