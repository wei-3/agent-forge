# Context7

[Context7](https://github.com/upstash/context7) 通过远程 MCP 查询指定版本的库文档和示例，无需 Node.js 或 Context7 CLI。

## 安装

先[添加市场](../../README.md#安装)，再选择对应的安装方式。

- **Codex** 在终端运行 `codex plugin add context7@agent-forge`，再新建任务。
- **Claude Code** 在会话中输入 `/plugin install context7@agent-forge`，再执行 `/reload-plugins`。

## 授权与验证

首次连接时，按浏览器提示完成 OAuth 授权。如果 Codex 没有打开授权页，或你需要重新登录，请运行 `codex mcp login context7`。授权后，用 `codex mcp list` 检查连接。

市场已注册 Context7 的 MCP 服务，无需运行 `npx ctx7 setup --codex` 或 `codex mcp add context7`。

新建会话后试试以下请求。

> 用 Context7 查询 React 的 `useEffect` 文档，给出清理订阅的示例。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)
