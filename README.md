# Agent Forge

Agent Forge 是面向 Codex 和 Claude Code 的插件市场。在[插件清单](#插件清单)中选择插件，查看安装要求和用法。

## 安装

以下命令以 `humanizer` 为例。每个客户端只需添加一次市场。之后安装其他插件时，跳过添加市场的命令，把 `humanizer` 换成插件名即可。

### Codex

在终端运行以下命令。

```bash
codex plugin marketplace add wei-3/agent-forge
codex plugin add humanizer@agent-forge
```

运行 `codex plugin list --marketplace agent-forge` 确认安装结果，再新建 Codex 任务加载插件。

### Claude Code

在 Claude Code 会话中依次输入以下命令。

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
| [`mattpocock-skills`](docs/plugins/mattpocock-skills.md) | 规划开发任务、实践 TDD、调试代码、梳理领域模型和评审代码 |
| [`waza`](docs/plugins/waza.md) | 规划方案、评审代码、排查故障、设计界面、调研资料、润色文章和检查代理配置 |
| [`obsidian`](docs/plugins/obsidian.md) | 编辑 Obsidian Markdown、Bases 和 Canvas 文件，提取网页正文 |
| [`twg`](docs/plugins/twg.md) | 查询或操作 Jira、Confluence 等 Atlassian 产品中的数据 |
| [`context7`](docs/plugins/context7.md) | 按库版本查文档和代码示例 |
| [`superpowers`](docs/plugins/superpowers.md) | 梳理需求、制定并执行计划，用 TDD 开发，系统地调试和评审代码 |
| [`postman`](docs/plugins/postman.md) | 查找、调用和测试 API，管理 Postman 工作流 |
| [`ponytail`](docs/plugins/ponytail.md) | 找出过度设计，简化实现 |
| [`codegraph`](docs/plugins/codegraph.md) | 建立代码索引，跨仓库追踪引用和调用链 |
| [`worktree-links`](docs/plugins/worktree-links.md) | 让多个 Git 工作树共享主工作区里被 Git 忽略的文件 |
| [`forge-update`](docs/plugins/forge-update.md) | 检查已登记的非内置市场，按需查找隐式市场，只更新有变化的 Codex 插件 |
| [`lark`](docs/plugins/lark.md) | 处理飞书文档、消息、日历、多维表格、邮箱、任务和会议 |
| [`show-me`](docs/plugins/show-me.md) | 用图解、代码结构草图或 HTML 解释问题 |
| [`humanizer`](docs/plugins/humanizer.md) | 润色英文，减少套话，保留事实和原意 |

## 外部依赖

有些插件需要另装 CLI 或登录账号，具体步骤见各插件指南。市场已提供的技能和 MCP 服务无需重复安装。

不要把 API Key、Token 或其他凭据写入市场清单或仓库。

## 更新已安装插件

### Codex

要一次检查多个市场，先运行 `codex plugin add forge-update@agent-forge`。新建任务后，输入「用 forge-update 检查并更新 Codex 插件」。默认只检查已登记的非内置市场。若还要查询全局插件列表，请在请求中注明「包括隐式市场」。确认后，只更新你选中且内容有变化的插件。[查看筛选和检查方式](docs/plugins/forge-update.md)

也可以手动更新单个插件。以 Obsidian 为例，如果通过 Git 添加了市场，依次执行下面两条命令。如果添加的是本地目录，先更新本地仓库，再执行第二条命令。

```bash
codex plugin marketplace upgrade agent-forge
codex plugin add obsidian@agent-forge
```

外链插件跟随上游默认分支。刷新市场后，还要重新安装插件才能更新本机副本。重装后新建 Codex 任务。

### Claude Code

若只更新 Obsidian，在终端运行以下命令。

```bash
claude plugin update obsidian@agent-forge
```

更新后重启 Claude Code。要在当前会话中刷新整个市场，打开 `/plugin` 面板，在 Marketplaces 中更新 `agent-forge`，再执行 `/reload-plugins`。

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

自研插件放在 `plugins/<plugin-name>/`，为 Codex 和 Claude Code 各提供一份插件清单。第三方插件默认直接引用上游仓库。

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

插件目录名必须与两份市场清单中的插件名、两份 `plugin.json` 中的 `name` 一致。

### 接入第三方插件

在 [Codex 清单](.agents/plugins/marketplace.json) 和 [Claude Code 清单](.claude-plugin/marketplace.json) 中直接引用上游默认分支。这样无需复制源码，也不用每次发版都改版本号。按以下顺序选择接入方式。

1. 上游有兼容的插件清单时，直接引用仓库或插件子目录，例如 Humanizer 和 Context7。
2. 只需要部分技能时，优先引用目录。例如 `mattpocock-skills` 只加载 `engineering/` 和 `productivity/`。这两个目录内增删技能后，重新安装插件即可生效。
3. 只想加载指定技能，或客户端无法从目录发现技能时，逐项列出路径。例如 Codex 版 Postman 单独配置了技能路径、MCP 服务和启动提示。

接入新插件时，在 `tests/marketplace-contracts.test.mjs` 登记上游地址，补充插件指南，再分别用 Codex 和 Claude Code 核对加载的技能、MCP 服务和 hooks。独立安装的 CLI 按插件指南更新。

### 第三方更新检查

[Weekly upstream check](.github/workflows/upstream-check.yml) 每周一新加坡时间 09:00 在默认分支运行。要手动检查，请在 GitHub Actions 中选择该工作流，点击 **Run workflow** 并选择默认分支。

- 普通更新只记录提交和版本。检查不会修改代码或升级本机插件。
- 如果插件入口缺失、清单列出的技能与上游不符、MCP 连接配置有变，或 npm 包的主版本号变化，工作流会将问题汇总到同一条 Issue。
- 完整检查通过后自动关闭该 Issue。请求失败或文件树不完整时，工作流报错并保留原 Issue。

周检会为 Codex 的 Postman、Claude Code 的 Taste Skill 和 Agent Browser 生成技能路径补丁，并附在 Issue 中。补丁只收录 `skills/<名称>/SKILL.md`。如果核心技能缺失或目录名异常，周检只提醒维护者复核。Show Me 仍只加载一个技能。工作流不会提交代码。

在本地检查上游需要 Node.js 24.2+、curl 和已登录的 GitHub CLI。请在仓库根目录运行以下命令。

要生成补丁，先确认可以覆盖 `skills.patch`。命令成功后，空文件表示没有可自动同步的路径。若有变更，先核对新增和移除的技能，再用 `git apply skills.patch` 应用补丁。

```bash
node scripts/upstream-check.mjs --skills-patch > skills.patch
```

以下两条命令分别用于只读检查上游和运行仓库测试。

```bash
node scripts/upstream-check.mjs
node --test
```

[检查脚本](scripts/upstream-check.mjs) 比较 Context7 和 Postman 的服务名、完整 URL、传输方式和请求头等连接配置。插件版本、`X-Plugin-Version` 和 `User-Agent` 末尾的版本号不触发提醒。URL 路径变化会改变请求地址，仍需复核。

脚本还检查 Agent Browser、CodeGraph、Lark 和 defuddle 的 npm 主版本。确认兼容后再更新 `mcpFiles` 或 `cliMajors`。同一主版本内的行为变化仍需人工核对。
