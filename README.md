# Agent Forge

Agent Forge 是 Codex 和 Claude Code 的插件市场。点击清单中的插件名，查看中文使用指南。

## 安装

首次使用时先添加市场。下方以 `humanizer` 为例，安装其他插件时，把 `humanizer` 换成清单中的插件名。

### Codex

```bash
codex plugin marketplace add wei-3/agent-forge
codex plugin add humanizer@agent-forge
```

运行 `codex plugin list --marketplace agent-forge` 确认安装结果，再新建 Codex 任务加载插件。

### Claude Code

```text
/plugin marketplace add wei-3/agent-forge
/plugin install humanizer@agent-forge
/reload-plugins
```

## 插件清单

| 插件 | 何时用 |
| --- | --- |
| [`taste-skill`](docs/plugins/taste-skill.md) | 设计或改版网站、落地页和仪表盘，用浏览器检查布局 |
| [`agent-browser`](docs/plugins/agent-browser.md) | 自动操作浏览器，测试网页、填写表单、截图或提取数据 |
| [`mattpocock-skills`](docs/plugins/mattpocock-skills.md) | 做开发规划、TDD、调试、领域建模和代码评审 |
| [`obsidian`](docs/plugins/obsidian.md) | 编辑 Obsidian Markdown、Bases 和 Canvas 文件，提取网页正文 |
| [`twg`](docs/plugins/twg.md) | 查询或操作 Jira、Confluence 等 Atlassian 产品中的数据 |
| [`context7`](docs/plugins/context7.md) | 按库版本查文档和代码示例 |
| [`superpowers`](docs/plugins/superpowers.md) | 梳理需求、制定和执行计划、做 TDD、系统化调试和代码评审 |
| [`postman`](docs/plugins/postman.md) | 查找、调用和测试 API，管理 Postman 工作流 |
| [`ponytail`](docs/plugins/ponytail.md) | 找出过度设计，简化实现 |
| [`codegraph`](docs/plugins/codegraph.md) | 建立代码索引，跨仓库追踪引用和调用链 |
| [`worktree-links`](docs/plugins/worktree-links.md) | 在多个 Git 工作树间共享主工作区中被 Git 忽略的本地文件 |
| [`lark`](docs/plugins/lark.md) | 处理飞书文档、消息、日历、多维表格、邮箱、任务和会议 |
| [`show-me`](docs/plugins/show-me.md) | 用图解、代码结构草图或 HTML 解释问题 |
| [`humanizer`](docs/plugins/humanizer.md) | 润色英文，减少套话，保留事实和原意 |

## 外部依赖

如需系统级 CLI，请单独安装。各插件的中文指南列出了依赖、认证、首次配置、验证和更新步骤。

市场已注册 Skills 和 MCP。按上游指南安装时，跳过复制 Skills 和注册 MCP 的步骤。

不要把 API Key、Token 或其他凭据写入市场清单或仓库。

## 更新已安装插件

### Codex

以更新 Obsidian 为例。通过 Git 添加的市场需先刷新，再安装插件。本地市场只需执行第二条命令。

```bash
codex plugin marketplace upgrade agent-forge
codex plugin add obsidian@agent-forge
```

外链插件跟随上游默认分支。已安装的插件不会自动更新，重新安装后要新建 Codex 任务才能加载。

### Claude Code

若只更新 Obsidian，在终端运行以下命令。

```bash
claude plugin update obsidian@agent-forge
```

更新后重启 Claude Code。要在会话内刷新整个市场，可在 `/plugin` 面板的 Marketplaces 中更新 `agent-forge`，再执行 `/reload-plugins`。

## 本地开发

在仓库根目录运行对应命令。

**Codex**

```bash
codex plugin marketplace add .
codex plugin add humanizer@agent-forge
```

**Claude Code**

```bash
claude plugin marketplace add ./
claude plugin install humanizer@agent-forge
```

## 正式插件结构

自研插件放在 `plugins/<plugin-name>/`，分别提供 Codex 和 Claude Code 的原生 manifest。第三方插件默认直接引用上游仓库。

```text
plugins/<plugin-name>/
├── .codex-plugin/
│   └── plugin.json
├── .claude-plugin/
│   └── plugin.json
├── .mcp.json                   # 仅 MCP 插件需要；两端都按约定自动加载
├── hooks/
│   └── hooks.json               # 仅需要 hooks 的插件才有；两端共用一份，
│                                 # 插件根路径变量统一写 ${CLAUDE_PLUGIN_ROOT}
│                                 # （Codex 为兼容同时接受这个变量名）
├── skills/
│   └── <skill-name>/
│       ├── SKILL.md
│       └── agents/openai.yaml  # 可选的 Skill UI 元数据
└── README.md                   # 可选；用户指南统一放在 docs/plugins/
```

插件目录名必须与两份市场清单中的 `name` 和两份插件 manifest 中的 `name` 一致。
