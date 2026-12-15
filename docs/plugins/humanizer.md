# Humanizer

[Humanizer](https://github.com/blader/humanizer) 润色英文，删去套话和机械句式，保留原意和事实。两端直接加载上游插件，无需登录、API Key、CLI 或 MCP。

## 安装

先[添加市场](../../README.md#安装)，再按客户端选择命令。

- Codex 运行 `codex plugin add humanizer@agent-forge`，然后新建任务。
- Claude Code 输入 `/plugin install humanizer@agent-forge`，再执行 `/reload-plugins`。

Claude Code 需要 2.1.142 或更高版本。

## 使用

在 Codex 中选择 `humanizer:humanizer`，或在 Claude Code 中输入 `/humanizer:humanizer`，然后粘贴英文原文。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)

旧版 Codex 兼容包也可按上述步骤切换到上游插件。
