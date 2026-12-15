# Context7 安装与使用

**来源**：[Context7](https://github.com/upstash/context7)。

Context7 通过远程 MCP 查询指定版本的库文档，无需安装 Node.js 或 Context7 CLI。

## 安装与认证

Codex 首次连接通常会自动打开 OAuth 授权页。只有授权页未打开或需要重新登录时，才执行第二条命令 `codex mcp login context7`。

```bash
codex plugin add context7@agent-forge
codex mcp login context7
codex mcp list
```

Claude Code 用户改用 `/plugin install context7@agent-forge`，随后按插件提示完成 MCP 授权。

安装后新建任务，试着提出以下请求。

> 使用 Context7 查询 React `useEffect` 的最新文档。

## 更新与注意事项

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新步骤](../../README.md#更新已安装插件)

市场已注册 Context7 MCP。请勿重复执行 `npx ctx7 setup --codex` 或 `codex mcp add context7 ...`。
