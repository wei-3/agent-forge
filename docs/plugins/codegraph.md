# CodeGraph

[CodeGraph](https://github.com/colbymchenry/codegraph) 为代码建立索引，方便查找引用和追踪调用链。插件已注册 `codegraph serve --mcp`。你还需要安装 CLI，并为每个项目建立索引。

## 安装

先[添加市场](../../README.md#安装)，再选择对应的安装方式。

- **Codex** 在终端运行 `codex plugin add codegraph@agent-forge`，再新建任务。
- **Claude Code** 在会话中输入 `/plugin install codegraph@agent-forge`，再执行 `/reload-plugins`。

## 安装 CLI

```bash
npm install -g @colbymchenry/codegraph
codegraph --version
```

避免直接运行 `codegraph` 或 `codegraph install`。这两个命令会启动安装向导，重复写入全局 MCP 配置和 `AGENTS.md`。

如果之前用向导注册过 MCP，请在安装插件前运行 `codegraph uninstall --target codex --keep-cli`。选择原安装位置，只移除旧的 Codex 配置。**不要运行 `codegraph uninit`，它会删除项目索引。**

## 建立索引

在项目根目录运行一次。

```bash
codegraph init
codegraph status
```

`codegraph init` 会完成首次索引，无需接着运行 `codegraph index`。MCP 启动后会自动同步变更。监听器未运行时，可用 `codegraph sync` 手动同步。需要完整重建时，运行 `codegraph index`。只有确认索引损坏后才加 `--force`。

可用 `codegraph telemetry off` 关闭匿名遥测。

## 更新

[更新插件](../../README.md#更新已安装插件)

更新插件后，单独检查并升级 CLI。

```bash
codegraph upgrade --check
codegraph upgrade
```

若[发布说明](https://github.com/colbymchenry/codegraph/releases)建议重建索引，请在每个已索引项目中运行 `codegraph index` 和 `codegraph status`。
