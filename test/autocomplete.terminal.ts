import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
/** 终端列数：默认 48 的窄终端检查换行，最低支持版用 PI_ZH_WIDTH=100 的普通宽度。 */
const width = Number(process.env.PI_ZH_WIDTH || 48);

/**
 * 等待真实终端出现预期内容；超时附上最后一屏，方便定位是加载还是渲染失败。
 * @param capture 读取当前终端屏幕的函数。
 * @param expected 当前步骤预期出现的内容。
 * @returns 首次符合预期的终端屏幕内容。
 */
async function waitForScreen(capture: () => string, expected: RegExp): Promise<string> {
  const deadline = Date.now() + 10_000;
  let screen: string;
  do {
    screen = capture();
    if (expected.test(screen)) return screen;
    await delay(50);
  } while (Date.now() < deadline);
  assert.fail(`终端未显示 ${expected}，最后一屏：\n${screen}`);
}

test("真实终端显示中文命令说明，Tab 补全原始英文命令", async (context) => {
  const scratch = mkdtempSync("/tmp/pi-zh-tui-");
  const socket = join(scratch, "tmux.sock");
  const home = join(scratch, "home");
  const work = join(scratch, "work");
  const agentDir = join(scratch, "agent");

  /**
   * 在独立的 tmux 服务上运行命令，不读取用户配置或连接用户已有会话。
   * @param args tmux 子命令及参数。
   * @returns 命令的标准输出（UTF-8 文本）。
   */
  function tmux(...args: string[]): string {
    return execFileSync("tmux", ["-u", "-S", socket, "-f", "/dev/null", ...args], {
      encoding: "utf8",
      // 0.84.0 没有 --agent-dir 参数，只认 PI_CODING_AGENT_DIR；新版把两者视为同一设置。
      env: {
        HOME: home,
        PATH: process.env.PATH,
        LANG: "en_US.UTF-8",
        PI_OFFLINE: "1",
        PI_CODING_AGENT_DIR: agentDir,
      },
      timeout: 5_000,
    });
  }

  /**
   * 读取当前终端屏幕，不含滚动历史或颜色控制字符。
   * @returns 当前屏幕的纯文本。
   */
  const capture = () => tmux("capture-pane", "-p", "-t", "pi");

  let started = false;
  context.after(() => {
    try {
      if (started) tmux("kill-server");
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  });
  for (const dir of [home, work, agentDir]) mkdirSync(dir);
  tmux("new-session", "-d", "-s", "pi", "-x", String(width), "-y", "24", "-c", work);
  started = true;
  tmux("set-option", "-t", "pi", "remain-on-exit", "on");
  tmux(
    "respawn-pane", "-k", "-t", "pi", process.execPath, join(root, "node_modules/.bin/pi"),
    "--no-session", "--no-skills", "--no-extensions", "-e", join(root, "extensions/index.ts"),
  );

  await waitForScreen(capture, /当前目录：/);
  tmux("send-keys", "-t", "pi", "-l", "/");
  await waitForScreen(capture, /settings +打开设置菜单/);
  tmux("send-keys", "-t", "pi", "-l", "set");
  await waitForScreen(capture, /^\/set *$[\s\S]*settings +打开设置菜单/m);

  tmux("send-keys", "-t", "pi", "Tab");
  await waitForScreen(capture, /^\/settings *$/m);
});
