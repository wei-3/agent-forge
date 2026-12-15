# CodeGraph 安装与使用

[CodeGraph](https://github.com/colbymchenry/codegraph) 用于建立代码索引、查找引用和追踪调用链。

Agent Forge 只维护本地适配层，提供 Skill 并注册 `codegraph serve --mcp`。你需要单独安装 CLI，并管理各项目的 `.codegraph/` 索引。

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

不要直接运行 `codegraph` 或 `codegraph install`。安装向导会重复写入全局 Codex MCP 配置和 `AGENTS.md`。

如果用安装向导注册过 MCP，请先运行 `codegraph uninstall --target codex --keep-cli`，选择原安装位置，只移除旧的 Codex 代理配置，再安装市场插件。

**不要运行 `codegraph uninit`。** 它会删除项目的 `.codegraph/` 索引。

## 初始化项目

在项目根目录执行一次：

```bash
codegraph init
codegraph status
```

`init` 会创建 `.codegraph/` 并完成首次索引，无需再运行 `codegraph index`。新建 Codex 任务后，插件会自动启动 MCP。

MCP watcher 会自动同步变更。仅在 watcher 未运行时使用 `codegraph sync`。需要完整重建时运行 `codegraph index`，只有确认索引损坏后才加 `--force`。

## 更新

```bash
codegraph upgrade --check
codegraph upgrade
codex plugin marketplace upgrade agent-forge
codex plugin add codegraph@agent-forge
```

升级 CLI 后，如果上游建议重建索引，在每个已有索引的项目根目录运行一次 `codegraph index`，再用 `codegraph status` 检查索引状态。详见 [CodeGraph 发布说明](https://github.com/colbymchenry/codegraph/releases)。

新建 Codex 任务加载插件。匿名遥测可用 `codegraph telemetry off` 关闭。
