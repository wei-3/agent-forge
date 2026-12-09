# CodeGraph 安装与使用

**来源**：[CodeGraph](https://github.com/colbymchenry/codegraph)，第三方能力；Agent Forge 仅维护本地适配层。

市场提供 Skill 并注册 `codegraph serve --mcp`；用户自行管理 CodeGraph CLI 和各项目的 `.codegraph/` 索引。

## 安装插件

```bash
codex plugin add codegraph@agent-forge
```

Claude Code 用户改用 `/plugin install codegraph@agent-forge`。

## 安装 CLI

```bash
npm install -g @colbymchenry/codegraph
codegraph --version
```

不要直接运行 `codegraph` 或 `codegraph install` 进入 agent installer；它会另行写入全局 Codex MCP 配置和 `AGENTS.md`，与市场插件重复。

如果旧版本曾通过 agent installer 注册过 MCP，先执行
`codegraph uninstall --target codex --keep-cli`，在交互中选择原来的安装位置，只移除旧 Codex agent 配置，再安装市场插件；不要执行
`codegraph uninit`，它会删除项目的 `.codegraph/` 索引。

## 每个项目首次初始化

在项目根目录执行一次：

```bash
codegraph init
codegraph status
```

`init` 已创建 `.codegraph/` 并完成首次完整索引，不需要紧接着执行
`codegraph index`。随后新建 Codex 任务，插件会自动启动 MCP。

日常由 MCP watcher 同步；仅在 watcher 未运行时使用 `codegraph sync`。确认需要完整重建时才执行 `codegraph index`，`--force` 应留给已确认损坏的索引。

## 更新

```bash
codegraph upgrade --check
codegraph upgrade
codex plugin marketplace upgrade agent-forge
codex plugin add codegraph@agent-forge
```

升级 CLI 后，如果上游建议重建索引，在每个已有索引的项目根目录运行一次 `codegraph index`，再用 `codegraph status` 检查索引状态。详见 [CodeGraph 发布说明](https://github.com/colbymchenry/codegraph/releases)。

新建 Codex 任务加载插件。匿名遥测可用 `codegraph telemetry off` 关闭。
