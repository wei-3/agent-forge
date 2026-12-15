# Postman

[Postman](https://github.com/postmanlabs/postman-plugin) 用于管理和测试 API。Codex 加载 20 个技能，直接连接 HTTP MCP，无需 ChatGPT Postman App。Claude Code 使用上游插件自带的技能、MCP 和 hooks。

## 安装

先[添加市场](../../README.md#安装)，再按客户端选择命令。

- Codex 运行 `codex plugin add postman@agent-forge`，然后新建任务。
- Claude Code 输入 `/plugin install postman@agent-forge`，再执行 `/reload-plugins`。

## 连接 MCP

Codex 从技能子目录安装，版本可能显示为 `local`。运行以下命令完成授权并检查连接。

```bash
codex mcp login postman
codex mcp list
```

Claude Code 按提示授权。新建会话后，输入“列出我的 Postman workspaces”验证连接。

默认端点为 `https://mcp.postman.com/mcp`。服务名带命名空间时，请用完整名称。其他区域的端点和认证方式见上游说明。

## 选择技能

- 综合 API 任务用 `postman:api-engineer`。
- 测试本地或远程 MCP 服务用 `mcp-testing`。
- 用 `application-testing` 运行已有的 Playwright 测试，捕获流量并对照 Collection 检查请求和响应。

Codex 的 SessionStart hook 只执行 `echo`，在会话启动、清空或压缩时提示如何选技能。首次使用或 hook 变更后，在 Codex CLI 的 `/hooks` 中审核，再新建会话。未受信任的 hook 会被跳过。[官方说明](https://developers.openai.com/plugins/build/plugins#bundled-hooks)

Claude Code 使用上游 Bash hook。

## 可选的 Postman CLI

只用 MCP 无需 CLI。运行本地命令时，按 `cli-install` 或[官方指南](https://learning.postman.com/docs/postman-cli/postman-cli-installation/)安装，用 `postman --version` 和 `postman --help` 验证。[API simulation](https://github.com/postmanlabs/postman-plugin/blob/main/skills/api-simulation/SKILL.md) 需要 CLI 1.70.0 或更高版本。

用 `postman login` 登录 CLI，MCP 需单独授权。不要把 API Key 写入仓库。用 `postman init` 初始化或绑定工作区前，先看 [workspaces 指南](https://github.com/postmanlabs/postman-plugin/blob/main/skills/workspaces/SKILL.md)。

绑定后，部分 CLI 命令会向 Postman 上报产物或活动。支持 `--report-events=false` 的命令可用它关闭本次上报。该参数不影响 MCP 请求。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)

上游增删技能时，维护者需同步 Codex 市场清单。
