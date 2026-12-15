# Superpowers 安装与使用

**来源**：[Superpowers](https://github.com/obra/superpowers)。

Superpowers 支持头脑风暴、TDD、系统化调试、计划执行、子代理协作和代码审查。无需配置 MCP、登录账号或另装 CLI。

## 安装

```bash
codex plugin add superpowers@agent-forge
```

Claude Code 用户改用 `/plugin install superpowers@agent-forge`。

Codex 用户安装后新建任务，试着提出以下请求。

> 使用 `superpowers:brainstorming` 帮我梳理这个功能。

插件无需初始化。当前 Codex manifest 未声明需要审核的 hooks。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新步骤](../../README.md#更新已安装插件)
