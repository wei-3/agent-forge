# Postman

[Postman](https://github.com/postmanlabs/postman-plugin) 用于管理和测试 API。Codex 加载市场清单中指定的技能，通过 HTTP 直连 Postman MCP 服务，无需安装 ChatGPT Postman App。Claude Code 使用上游插件自带的技能、MCP 服务和 hooks。

## 安装

先[添加市场](../../README.md#安装)，再选择对应的安装方式。

- **Codex** 在终端运行 `codex plugin add postman@agent-forge`，再新建任务。
- **Claude Code** 在会话中输入 `/plugin install postman@agent-forge`，再执行 `/reload-plugins`。

## 连接 MCP

Codex 从技能子目录安装，版本可能显示为 `local`。运行以下命令完成授权并检查连接。

```bash
codex mcp login postman
codex mcp list
```

在 Claude Code 中，按提示完成授权。授权后，新建会话并输入「列出我的 Postman workspaces」，验证连接是否正常。

默认端点为 `https://mcp.postman.com/mcp`。服务名带命名空间时，请用完整名称。其他区域的端点和认证方式见上游说明。

## 选择技能

- 综合 API 任务用 `postman:api-engineer`。
- 测试本地或远程 MCP 服务用 `mcp-testing`。
- 用 `application-testing` 运行已有的 Playwright 测试，捕获流量并对照 Collection 检查请求和响应。

Codex 的 `SessionStart` hook 只运行 `echo`，在会话启动、清空或压缩时提示如何选择技能。首次使用或 hook 有变更时，先在 Codex CLI 中输入 `/hooks` 进行审核，再新建会话。Codex 会跳过未受信任的 hook。[官方说明](https://developers.openai.com/plugins/build/plugins#bundled-hooks)

Claude Code 使用上游 Bash hook。

## 可选的 Postman CLI

只用 MCP 无需 CLI。运行本地命令时，按 `cli-install` 或[官方指南](https://learning.postman.com/docs/postman-cli/postman-cli-installation/)安装，用 `postman --version` 和 `postman --help` 验证。[API simulation](https://github.com/postmanlabs/postman-plugin/blob/main/skills/api-simulation/SKILL.md) 需要 CLI 1.70.0 或更高版本。

用 `postman login` 登录 CLI，MCP 需单独授权。不要把 API Key 写入仓库。用 `postman init` 初始化或绑定工作区前，先看 [workspaces 指南](https://github.com/postmanlabs/postman-plugin/blob/main/skills/workspaces/SKILL.md)。

绑定工作区后，部分 CLI 命令会向 Postman 上报产物或活动。如果命令支持 `--report-events=false`，加上该参数即可关闭本次上报。它不影响 MCP 请求。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)

上游增删技能时，[周检](../../README.md#第三方更新检查)会为可同步的变更生成补丁。维护者应用补丁前，请先核对路径和技能内容。
