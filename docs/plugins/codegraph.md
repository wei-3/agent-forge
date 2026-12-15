# CodeGraph

[CodeGraph](https://github.com/colbymchenry/codegraph) 用于索引代码、查找引用和追踪调用链。插件已注册 `codegraph serve --mcp`，需另装 CLI 并为每个项目建立索引。

## 安装

先[添加市场](../../README.md#安装)，再按客户端选择命令。

- Codex 运行 `codex plugin add codegraph@agent-forge`，然后新建任务。
- Claude Code 输入 `/plugin install codegraph@agent-forge`，再执行 `/reload-plugins`。

## 安装 CLI

```bash
npm install -g @colbymchenry/codegraph
codegraph --version
```

避免直接运行 `codegraph` 或 `codegraph install`，安装向导会重复写入全局 MCP 配置和 `AGENTS.md`。

若之前用向导注册过 MCP，安装插件前先运行 `codegraph uninstall --target codex --keep-cli`，选择原安装位置，只移除旧的 Codex 配置。**不要运行 `codegraph uninit`，它会删除项目索引。**

## 建立索引

在项目根目录运行一次。

```bash
codegraph init
codegraph status
```

`init` 已完成首次索引。MCP 启动后自动同步变更，监听器未运行时可用 `codegraph sync`。完整重建用 `codegraph index`，仅在确认索引损坏后加 `--force`。

可用 `codegraph telemetry off` 关闭匿名遥测。

## 更新

[更新插件](../../README.md#更新已安装插件)

单独升级 CLI。

```bash
codegraph upgrade --check
codegraph upgrade
```

若[发布说明](https://github.com/colbymchenry/codegraph/releases)建议重建索引，请在每个已索引项目中运行 `codegraph index` 和 `codegraph status`。
