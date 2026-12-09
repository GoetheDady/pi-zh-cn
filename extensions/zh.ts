/**
 * 汉化文案表
 *
 * 只包含通过扩展 API 能覆盖的界面文案。
 * 工具 description（发给模型的）保持英文原文，避免影响模型行为。
 */

/**
 * 汉化文案表（全部界面文案的单一来源）。
 *
 * 只包含通过扩展 API 能覆盖的界面文案；工具 description（发给模型的）
 * 保持英文原文，避免影响模型行为。各文件按需取用：
 * - `footer.*` → footer.ts　`header.*` → header.ts
 * - `tools.*` → localized-tools.ts / tool-renders.ts
 * - `trust.*` → trust.ts　`builtinCommands` → ui-copy.ts
 */
/*
 * 词条表本身可变：copy-overrides.ts 在 session_start 时把 settings.json 里
 * 的 pi-zh-cn.copy 深合并进来。所以这里不能写 `as const`——那等于声明一份
 * 只读表，与实际用法不符。
 */
export const zh = {
  // 流式加载提示（默认 "Working..."，工具执行时也会显示）
  workingMessage: "正在处理…",

  // thinking 折叠块标签（默认 "Thinking..."）
  hiddenThinkingLabel: "思考过程已折叠",

  // footer
  footer: {
    cwdPrefix: "当前目录：",
    branchPrefix: "当前分支：",
    inputLabel: "输入",
    outputLabel: "输出",
    ratioLabel: "占比",
    cacheReadLabel: "缓存读",
    cacheWriteLabel: "缓存写",
    cacheHitLabel: "缓存命中率",
    costLabel: "费用",
    noModel: "尚未选择模型",
    thinkingOff: "思考已关闭",
    thinkingLevels: {
      off: "关闭",
      minimal: "最低",
      low: "低",
      medium: "中",
      high: "高",
      xhigh: "超高",
      max: "最高",
    },
    autoCompactSuffix: "（自动压缩）",
    subSuffix: "（订阅）",
  },

  // 启动 header
  header: {
    // 折叠态提示行（与内置一致：" · " 分隔）
    compact: {
      interrupt: "中断",
      clearExit: "清空/退出",
      commands: "命令菜单",
      more: "更多",
    },
    // 展开态（ctrl+o）：内置的完整键位参考表，每行一条。键位本身由
    // keyHint/rawKeyHint 跟随用户配置，这里只译说明文字。
    expanded: {
      interrupt: "中断",
      clear: "清空",
      exit: "退出",
      twice: "两次",
      exitEmpty: "退出（输入框为空时）",
      suspend: "挂起",
      deleteToLineEnd: "删除到行尾",
      cycleThinking: "切换思考等级",
      cycleModels: "切换模型",
      selectModel: "选择模型",
      expandTools: "展开工具输出",
      expandThinking: "展开思考内容",
      externalEditor: "打开外部编辑器",
      commands: "命令菜单",
      bash: "执行 bash",
      bashNoContext: "执行 bash（不带上下文）",
      followUp: "排队追加消息",
      dequeue: "编辑全部排队消息",
      pasteImage: "粘贴文件（macOS）/ 图片 / 文本",
      dropFiles: "拖入文件",
      attach: "附加文件",
    },
    expandHelp: "按下上述按键查看完整启动帮助与已加载资源",
    onboarding:
      "Pi 能解释自身的功能、查阅自己的文档——想知道怎么用、怎么扩展，直接问它。",
  },

  // 内置工具渲染
  tools: {
    read: {
      label: "读取",
      title: "读取",
      reading: "读取中…",
      failed: "读取失败",
      imageLoaded: "图片已加载",
      noContent: "无内容",
      lines: (n: number) => `${n} 行`,
      // 截断提示按内置 read 渲染器的三种分支分开给。原先只有一句「共 N 行，
      // 仅显示部分」——首行就超字节上限时并没有「N 行」这回事，那句话是误导。
      truncatedFirstLine: (limit: string) => `（首行超过 ${limit} 上限）`,
      truncatedLines: (shown: number, total: number, limit: number) =>
        `（已显示 ${shown} / 共 ${total} 行，上限 ${limit} 行）`,
      truncatedBytes: (shown: number, limit: string) =>
        `（已显示 ${shown} 行，上限 ${limit}）`,
    },
    bash: {
      label: "执行",
      title: "$ ",
      timeout: (s: number) => `（超时：${s}s）`,
      running: "运行中…",
      elapsed: (d: string) => `已用 ${d}`,
      done: "完成",
      failed: "执行失败",
      exit: (code: number) => `退出码 ${code}`,
      lines: (n: number) => `${n} 行输出`,
      // 截断提示，对齐内置 bash 的 `[Full output: …. Truncated: …]`：给出完整
      // 输出的落盘路径与精确行数，取代原先笼统的「输出过长，已截断」。上游
      // 会把同样内容以英文追加在结果文本末尾，展示层负责剥掉（tool-renders.ts）。
      fullOutput: (path: string) => `完整输出：${path}`,
      /**
       * 生成完整输出保存失败的提示。
       * @param reason Pi 返回的原始失败原因
       * @returns 带原始原因的中文提示
       */
      fullOutputError: (reason: string) => `无法保存完整输出：${reason}`,
      truncatedLines: (shown: number, total: number) =>
        `已显示 ${shown} / 共 ${total} 行`,
      truncatedBytes: (shown: number, limit: string) =>
        `已显示 ${shown} 行（上限 ${limit}）`,
      // 内置 bash 行会显示耗时（Took 1.2s），中文行此前漏了这条。
      took: (d: string) => `耗时 ${d}`,
    },
    edit: {
      label: "编辑",
      title: "编辑 ",
      editing: "修改中…",
      applied: "已修改",
      additions: (n: number) => `+${n}`,
      removals: (n: number) => `-${n}`,
    },
    write: {
      label: "写入",
      title: "写入 ",
      writing: "写入中…",
      written: "已写入",
      lines: (n: number) => `${n} 行`,
      moreLines: (remaining: number, total: number) =>
        `…（还有 ${remaining} 行，共 ${total} 行，`,
      expand: "展开",
    },
    grep: {
      label: "搜索内容",
      title: "搜索内容 ",
      searching: "搜索中…",
      failed: "搜索失败",
      noMatches: "未找到匹配内容",
      matches: (n: number) => `${n} 行结果`,
      matchLimit: (n: number) => `（达到 ${n} 条匹配上限，可增大 limit 或缩小搜索范围）`,
      truncated: "（部分行已截断）",
      moreLines: (n: number) => `…（还有 ${n} 行，`,
      expand: "展开",
    },
    find: {
      label: "查找文件",
      title: "查找文件 ",
      searching: "查找中…",
      failed: "查找失败",
      noFiles: "未找到匹配文件",
      results: (n: number) => `${n} 个结果`,
      resultLimit: (n: number) => `（达到 ${n} 个结果上限）`,
      moreLines: (n: number) => `…（还有 ${n} 行，`,
      expand: "展开",
    },
    ls: {
      label: "列出目录",
      title: "列出目录 ",
      listing: "读取目录中…",
      failed: "列目录失败",
      empty: "目录为空",
      entries: (n: number) => `${n} 项`,
      entryLimit: (n: number) => `（达到 ${n} 项上限）`,
      moreLines: (n: number) => `…（还有 ${n} 行，`,
      expand: "展开",
    },
    powershell: {
      label: "执行 PowerShell",
      title: "PS> ",
      timeout: (s: number) => `（超时：${s}s）`,
      running: "PowerShell 运行中…",
      elapsed: (d: string) => `已用 ${d}`,
      done: "完成",
      failed: "执行失败",
      exit: (code: number) => `退出码 ${code}`,
      lines: (n: number) => `${n} 行输出`,
      fullOutput: (path: string) => `完整输出：${path}`,
      /**
       * 生成完整输出保存失败的提示。
       * @param reason Pi 返回的原始失败原因
       * @returns 带原始原因的中文提示
       */
      fullOutputError: (reason: string) => `无法保存完整输出：${reason}`,
      truncatedLines: (shown: number, total: number) =>
        `已显示 ${shown} / 共 ${total} 行`,
      truncatedBytes: (shown: number, limit: string) =>
        `已显示 ${shown} 行（上限 ${limit}）`,
      took: (d: string) => `耗时 ${d}`,
    },
  },

  // 项目信任弹窗（复刻内置全部选项；「信任父文件夹」由扩展直接写 trust.json）
  trust: {
    title: (cwd: string) =>
      `是否信任项目目录：${cwd}？\n将允许 pi 加载 .pi 配置与资源、安装项目缺失的包、执行项目扩展`,
    trustParent: (parent: string) => `信任父文件夹（${parent}）`,
    options: {
      trustAndRemember: "信任并记住此决定",
      trustSessionOnly: "仅本次会话信任",
      distrustAndRemember: "不信任并记住此决定",
      distrustSessionOnly: "本次会话不信任",
    },
  },

  // 内置斜杠命令的中文描述（key 为命令名；带参数提示的条目已按 core 的
  // `hint — description` 合成格式写好，避免运行时拼字符串）
  builtinCommands: {
    settings: "打开设置菜单",
    model: "<provider/model> — 选择模型（打开选择器界面）",
    tree: "浏览会话树（切换分支）",
    thinking: "<level> — 设置思考等级",
    "scoped-models": "启用/停用 Ctrl+P 轮换用的模型",
    export: "导出会话（默认 HTML，可指定 .html/.jsonl 路径）",
    import: "导入 JSONL 会话文件（保留原会话 ID 与工作目录）",
    share: "通过 Radius artifact 或 GitHub 私密 gist 分享会话",
    bug: "<description> — 向 Pi 开发者报告问题",
    copy: "复制最后一条助手消息到剪贴板",
    name: "设置会话显示名称",
    session: "显示会话信息与统计",
    changelog: "显示更新日志",
    hotkeys: "显示全部快捷键",
    fork: "从历史用户消息创建新分叉",
    clone: "在当前位置复制当前会话",
    trust: "保存项目信任决定以便后续会话使用",
    login: "<provider> — 配置提供商认证",
    logout: "移除提供商认证",
    new: "开始新会话",
    compact: "手动压缩会话上下文",
    resume: "恢复另一个会话",
    reload: "重新加载快捷键、扩展、技能、提示词、主题和上下文文件",
    quit: "退出 pi",
  },
};
