# Humanizer 安装与使用

[Humanizer](https://github.com/blader/humanizer) 用于润色英文，减少套话和机械句式，保留原意和事实。

Codex 和 Claude Code 都直接加载上游插件。Humanizer 采用 MIT 许可证。

## 安装与验证

先按 [README](../../README.md#安装) 添加 Agent Forge 市场。无需额外安装 CLI、配置 MCP 服务、提供 API Key 或登录。

**Codex**

```bash
codex plugin add humanizer@agent-forge
```

新建 Codex 任务，选择 `humanizer:humanizer`，粘贴要润色的英文。

**Claude Code**（上游要求 2.1.142 或更高版本）

```text
/plugin install humanizer@agent-forge
/reload-plugins
/humanizer:humanizer
```

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。

Codex 用户可按以下步骤更新，包括从旧版兼容包切换到上游插件。

- 通过 Git 添加的市场，依次执行两条命令。
- 本地市场，更新仓库后只执行第二条命令。

```bash
codex plugin marketplace upgrade agent-forge
codex plugin add humanizer@agent-forge
```

安装后新建 Codex 任务。Claude Code 用户请按 [README 中的步骤更新](../../README.md#更新已安装插件)。
