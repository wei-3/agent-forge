# Ponytail 安装与使用

**来源**：[Ponytail](https://github.com/DietrichGebert/ponytail)。

Ponytail 遵循 YAGNI 原则，只实现当前需要的功能，在保证正确性的前提下简化代码和设计。Codex 通过生命周期 hooks 自动加载这些规则。

## 前置检查与安装

hooks 依赖 Node.js。先确认 Codex 的非交互式 shell 能在 `PATH` 中找到 `node`。

```bash
node --version
codex plugin add ponytail@agent-forge
```

Claude Code 用户改用 `/plugin install ponytail@agent-forge`，启用插件时按提示审核 hooks。

**Codex 安装后**

1. 完全退出并重启 Codex Desktop。使用 CLI 时，重新启动 `codex`。
2. 输入 `/hooks`，逐项审核插件的 hooks，确认后再信任。
3. 新建任务，用 `@ponytail-help` 或 `@ponytail-review` 验证。

没有 Node.js 时仍可手动调用技能。使用 nvm 或 Nix 时，请确认非交互式 shell 也能找到 `node`。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新步骤](../../README.md#更新已安装插件)

更新后重新审核 hooks，并新建任务。
