# Postman 安装与使用

**来源**：[Postman Plugin](https://github.com/postmanlabs/postman-plugin)。

Codex 从上游 `skills` 目录加载市场清单中的 20 个技能。市场直接注册 HTTP MCP 和内联 hook，无需连接 ChatGPT Postman App。

Claude Code 从上游仓库根目录加载官方插件，使用自带的技能、MCP 和 hooks。

- `mcp-testing` 可检查、调试本地或远程 MCP 服务，并为其编写测试。
- `application-testing` 运行项目已有的 Playwright 端到端测试，捕获网络流量，并对照 Postman Collection 检查请求和响应。

## 安装与认证

先按 [README](../../README.md#安装) 添加 `agent-forge` 市场。

```bash
codex plugin add postman@agent-forge
codex mcp login postman
codex mcp list
```

**Claude Code**

```text
/plugin install postman@agent-forge
```

按提示完成 MCP 授权。新建会话，输入“列出我的 Postman workspaces”验证连接。

服务名为 `postman`，端点为 `https://mcp.postman.com/mcp`。如果客户端显示的服务名带命名空间，请使用完整名称。其他区域的端点和认证方式请查阅上游说明。

## 启动 hook

Codex 的 SessionStart hook 会在会话启动、清空或压缩时提示如何选择技能。处理综合性 API 工程任务时用 `postman:api-engineer`，具体任务可直接选择对应技能。市场维护的 hook 只执行 `echo`。Claude Code 使用上游 Bash hook。

首次使用或 hook 变更后，在 Codex CLI 的 `/hooks` 中审核并确认信任，再新建会话。Codex 会跳过未受信任的 hook。[官方说明](https://developers.openai.com/plugins/build/plugins#bundled-hooks)

Codex 从技能子目录安装，版本可能显示为 `local`。

## 按需使用 Postman CLI

使用 MCP 无需安装 CLI。需要在本地运行命令时，按 `cli-install` 技能或 [Postman CLI 安装说明](https://learning.postman.com/docs/postman-cli/postman-cli-installation/)安装，再检查版本和可用命令。

```bash
postman --version
postman --help
```

CLI 最低版本取决于所用技能。例如，[API simulation](https://github.com/postmanlabs/postman-plugin/blob/main/skills/api-simulation/SKILL.md) 要求 CLI 至少为 `1.70.0`。

在临时会话中可用 `postman init` 初始化仓库。初始化或绑定工作区时，参考官方 [`workspaces` 技能](https://github.com/postmanlabs/postman-plugin/blob/main/skills/workspaces/SKILL.md)。

需要登录 CLI 时运行 `postman login`。不要把 API Key 写入仓库或市场清单。MCP 需单独授权。

绑定工作区后，部分 CLI 操作会向 Postman 上报产物或活动。支持 `--report-events=false` 的命令可用它关闭本次上报。该参数不影响 MCP 请求。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新步骤](../../README.md#更新已安装插件)

上游增删技能目录时，维护者需更新 Codex 市场清单。Claude Code 的技能和 hooks 随官方插件一起更新。
