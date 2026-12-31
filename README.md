# Agent Forge

**常用插件集中管理，换机一站装齐。**

Agent Forge 是一个面向 Codex 和 Claude Code 的个人插件市场，收录常用的第三方插件和自研插件。无论是换电脑还是搭建新的开发环境，只需添加一次市场，就能按需安装常用插件。

点击[插件清单](#插件清单)中的插件名，查看安装要求和用法。

## 安装

以下命令以 `humanizer` 为例。安装其他插件时，把 `humanizer` 换成对应的插件名。

每个客户端只需添加一次市场。如果当前客户端已添加 Agent Forge，请跳过第一条命令。

### Codex

在终端运行以下命令。

```bash
codex plugin marketplace add wei-3/agent-forge
codex plugin add humanizer@agent-forge
```

运行 `codex plugin list --marketplace agent-forge` 确认插件已安装，然后新建 Codex 任务以加载插件。

### Claude Code

在 Claude Code 会话中依次输入以下命令。

```text
/plugin marketplace add wei-3/agent-forge
/plugin install humanizer@agent-forge
/reload-plugins
```

## 插件清单

### 自研插件

| 插件 | 何时用 |
| --- | --- |
| [`worktree-links`](docs/plugins/worktree-links.md) | 让多个 Git 工作树共享主工作区中被 Git 忽略的文件 |
| [`codex-plugin-updater`](docs/plugins/codex-plugin-updater.md) | 检查多个市场的 Codex 插件更新，按需安装 |

### 第三方插件

| 插件 | 何时用 |
| --- | --- |
| [`codegraph`](docs/plugins/codegraph.md) | 用 CodeGraph CLI 跨仓库查找引用、追踪调用链（由 Agent Forge 提供适配） |
| [`taste-skill`](docs/plugins/taste-skill.md) | 设计或改版网站、落地页和仪表盘，用浏览器检查布局 |
| [`agent-browser`](docs/plugins/agent-browser.md) | 自动完成网页测试、表单填写、截图和数据提取 |
| [`mattpocock-skills`](docs/plugins/mattpocock-skills.md) | 规划开发任务、实践 TDD、调试代码、梳理领域模型和评审代码 |
| [`waza`](docs/plugins/waza.md) | 规划方案、评审代码、排查故障、设计界面、调研资料、润色文章和检查代理配置 |
| [`obsidian`](docs/plugins/obsidian.md) | 编辑 Obsidian Markdown、Bases 和 Canvas 文件，提取网页正文 |
| [`twg`](docs/plugins/twg.md) | 查询和修改 Jira、Confluence 等 Atlassian 产品中的数据 |
| [`context7`](docs/plugins/context7.md) | 按依赖库的版本查找文档和代码示例 |
| [`superpowers`](docs/plugins/superpowers.md) | 梳理需求、制定并执行计划，用 TDD 开发，系统地调试和评审代码 |
| [`postman`](docs/plugins/postman.md) | 查找、调用和测试 API，管理 Postman 工作流 |
| [`ponytail`](docs/plugins/ponytail.md) | 找出过度设计，简化实现 |
| [`lark`](docs/plugins/lark.md) | 处理飞书文档、消息、日历、多维表格、邮箱、任务和会议 |
| [`show-me`](docs/plugins/show-me.md) | 用图解、代码结构草图或 HTML 解释问题 |
| [`humanizer`](docs/plugins/humanizer.md) | 润色英文，减少套话，保留事实和原意 |

## 外部依赖

部分插件需要登录账号或单独安装命令行工具（CLI）。请按插件指南安装和更新 CLI。插件自带的技能和 MCP 服务无需重复安装。

不要把 API Key、Token 或其他凭据写入市场清单或仓库。

## 更新已安装插件

### Codex

**检查多个市场**

首次使用时，在终端运行 `codex plugin add codex-plugin-updater@agent-forge`。然后新建 Codex 任务，输入「检查 Codex 插件更新」。

[Codex Plugin Updater](docs/plugins/codex-plugin-updater.md) 默认检查已登记的非内置市场，列出已启用且内容有变化的插件。选好插件并确认后才会更新。要检查仅出现在全局插件列表中的市场，请在请求中加上「包括隐式市场」。

**手动更新单个插件**

刷新市场不会更新本机已安装的插件。要获取第三方插件上游默认分支的最新版本，还需要重新安装插件。下面以 Obsidian 为例。

- 如果通过 Git 添加了市场，依次运行以下两条命令。
- 如果添加的是本地目录，先更新本地仓库，再运行第二条命令。

```bash
codex plugin marketplace upgrade agent-forge
codex plugin add obsidian@agent-forge
```

重新安装后，新建 Codex 任务以加载新版插件。

### Claude Code

要单独更新 Obsidian，请在终端运行以下命令。

```bash
claude plugin update obsidian@agent-forge
```

更新后重启 Claude Code。

如果要在当前会话中刷新整个市场，请打开 `/plugin` 面板，在 Marketplaces 中更新 `agent-forge`，再执行 `/reload-plugins`。
