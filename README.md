# Agent Forge

Agent Forge 是 Codex 和 Claude Code 的插件市场。点击[插件清单](#插件清单)中的名称查看安装要求和用法。

## 安装

市场只需添加一次。安装其他插件时，将 `humanizer` 换成对应的插件名。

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

按插件指南安装所需的 CLI 并完成授权。市场已提供的技能和 MCP 无需重复安装。

不要把 API Key、Token 或其他凭据写入市场清单或仓库。

## 更新已安装插件

### Codex

以 Obsidian 为例。Git 市场执行两条命令。本地市场先更新仓库，再执行第二条。

```bash
codex plugin marketplace upgrade agent-forge
codex plugin add obsidian@agent-forge
```

外链插件跟随上游默认分支。已安装的副本不会自动更新，重装后请新建任务。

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

### 插件目录

自研插件放在 `plugins/<plugin-name>/`，分别提供 Codex 和 Claude Code 的原生 manifest。第三方插件默认直接引用上游仓库。

```text
plugins/<plugin-name>/
├── .codex-plugin/
│   └── plugin.json
├── .claude-plugin/
│   └── plugin.json
├── .mcp.json                   # 仅 MCP 插件需要；两端都按约定自动加载
├── hooks/
│   └── hooks.json               # 可选，两端共用
│                                 # 插件根路径变量统一写 ${CLAUDE_PLUGIN_ROOT}
├── skills/
│   └── <skill-name>/
│       ├── SKILL.md
│       └── agents/openai.yaml  # 可选的 Skill UI 元数据
└── README.md                   # 可选；用户指南统一放在 docs/plugins/
```

插件目录名、两份市场清单和两份插件清单中的 `name` 必须一致。

### 第三方更新检查

[Weekly upstream check](.github/workflows/upstream-check.yml) 每周一新加坡时间 09:00 在默认分支运行。要手动检查，请在 GitHub Actions 中选择该工作流，点击 **Run workflow** 并选择默认分支。

- 普通更新只记录提交和版本。检查不会修改代码或升级本机插件。
- 插件入口缺失、Codex 或 Claude Code 显式列出的技能与上游不符、MCP 连接配置变化或 npm 包主版本变化时，工作流创建或更新一条汇总 Issue。
- 完整检查通过后自动关闭该 Issue。请求失败或文件树不完整时，工作流报错并保留原 Issue。

本地只读检查需要 Node.js 24.2+、curl 和已登录的 GitHub CLI。在仓库根目录运行以下命令。

```bash
node scripts/upstream-check.mjs
node --test
```

[检查脚本](scripts/upstream-check.mjs) 比较 Context7 和 Postman 的服务名、完整 URL、传输方式和请求头等连接配置。插件版本、`X-Plugin-Version` 和 `User-Agent` 末尾的版本号不触发提醒。URL 路径变化会改变请求地址，仍需复核。

脚本还检查 Agent Browser、CodeGraph、Lark 和 defuddle 的 npm 主版本。确认兼容后再更新 `mcpFiles` 或 `cliMajors`。同一主版本内的行为变化仍需人工核对。
