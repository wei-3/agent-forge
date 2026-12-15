# mattpocock-skills

[mattpocock-skills](https://github.com/mattpocock/skills) 用于开发规划、TDD、调试、领域建模和代码审查，无需配置 MCP。

## 安装

先[添加市场](../../README.md#安装)，再按客户端选择命令。

- Codex 运行 `codex plugin add mattpocock-skills@agent-forge`，然后新建任务。
- Claude Code 输入 `/plugin install mattpocock-skills@agent-forge`，再执行 `/reload-plugins`。

Codex 加载 27 个正式技能，排除 `misc` 和 `in-progress`。版本可能显示为 `local`。Claude Code 使用上游清单。

## 配置项目

每个仓库首次使用时，在 Codex 中输入以下请求。

> 用 `mattpocock-skills:setup-matt-pocock-skills` 配置当前仓库。

按向导选择问题跟踪工具、标签和领域文档。使用 GitHub 或 GitLab 时，分别安装并登录 `gh` 或 `glab`。使用本地 Markdown 无需额外工具。

写入 `AGENTS.md`、`CLAUDE.md` 或 `docs/agents/` 前，请先审阅改动。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)

上游增删正式技能时，维护者需同步更新 Codex 市场清单。
