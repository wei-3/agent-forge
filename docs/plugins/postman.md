# Postman 安装与使用

**来源**：[Postman Plugin](https://github.com/postmanlabs/postman-plugin)。

- Codex 从上游 `skills` 子目录加载市场声明的 20 个技能。市场单独注册 HTTP MCP 和简短的内联 hook，无需连接 ChatGPT Postman App。
- Claude Code 仍从仓库根目录加载官方原生插件，使用其技能、MCP 和 hooks。

`mcp-testing` 用于检查、调试本地或远程 MCP 服务，并为其编写测试。

`application-testing` 用于运行已有 Playwright 测试、捕获网络流量并对照 Postman Collection 契约检查；需要项目已配置 Playwright 端到端测试。

## 安装与认证

先按 [README：安装](../../README.md#安装) 注册 `agent-forge` 市场，再安装：

```bash
codex plugin add postman@agent-forge
codex mcp login postman
codex mcp list
```

Claude Code 用户执行：

```text
/plugin install postman@agent-forge
```

按宿主提示完成 MCP 授权，再在新会话中查询“列出我的 Postman workspaces”。服务键为 `postman`，端点为 `https://mcp.postman.com/mcp`；若宿主显示带命名空间的服务名，以显示名称为准。其他区域请核对上游端点和认证说明。

## 启动 hook

Codex 的 SessionStart hook 在会话启动、清空或压缩时输出技能提示。API 工程任务用 `postman:api-engineer`，具体任务可直接选对应技能。该 hook 只执行 `echo`，由市场维护。Claude Code 使用上游 Bash hook。

首次使用或 hook 定义变更后，在 Codex CLI 的 `/hooks` 中审阅并信任，再新建会话。未经信任的 hook 会被跳过。[官方说明](https://developers.openai.com/plugins/build/plugins#bundled-hooks)

Codex 从技能子目录安装，版本可能显示为 `local`。

## 按需使用 Postman CLI

MCP 工作流不要求先安装 CLI。需要本地 CLI 命令时，按官方 `cli-install` 技能或 [Postman CLI 安装说明](https://learning.postman.com/docs/postman-cli/postman-cli-installation/) 安装，再检查实际版本与所用命令。

```bash
postman --version
postman --help
```

CLI 最低版本取决于所用技能。例如，[API simulation](https://github.com/postmanlabs/postman-plugin/blob/main/skills/api-simulation/SKILL.md) 要求 CLI 至少为 `1.70.0`。

`postman init` 可以在临时会话中初始化仓库。初始化或绑定工作区时参考官方 [`workspaces` 技能](https://github.com/postmanlabs/postman-plugin/blob/main/skills/workspaces/SKILL.md)。需要登录 CLI 时执行 `postman login`，并将 API Key 保留在仓库和市场清单之外。MCP 需要单独授权。

绑定工作区后的部分 CLI 操作会向 Postman 上报产物或活动；支持时可用 `--report-events=false` 控制单次 CLI 上报，但它不控制 MCP 请求。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。 [更新步骤](../../README.md#更新已安装插件)。

Codex 的技能路径清单和内联 hook 由本市场维护。上游增删技能目录时，市场需要同步清单。Claude Code 的技能和 hooks 随官方整包更新。
