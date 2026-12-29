# Ponytail

[Ponytail](https://github.com/DietrichGebert/ponytail) 帮你识别过度设计，简化代码。要自动加载规则，代理必须能在非交互式 shell 中找到 Node.js。即使没有 Node.js，你也可以手动调用技能。

## 安装

先[添加市场](../../README.md#安装)，再选择对应的安装方式。

- **Codex** 在终端运行 `codex plugin add ponytail@agent-forge`，再新建任务。
- **Claude Code** 在会话中输入 `/plugin install ponytail@agent-forge`，再执行 `/reload-plugins`。

## 审核 hooks

如果用 nvm 或 Nix 管理 Node.js，先在代理的非交互式 shell 中运行 `node --version`，确认 `PATH` 配置正确。

在 Codex 中，按以下步骤审核 hooks。

1. 完全退出并重启 Codex Desktop 或 Codex CLI。
2. 输入 `/hooks`，逐项审核后再决定是否信任。
3. 新建任务，用 `@ponytail-help` 或 `@ponytail-review` 验证。

如果使用 Claude Code，启用插件时按提示审核 hooks。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)

更新后重新审核 hooks，再新建任务。
