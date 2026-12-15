# mattpocock-skills 安装与使用

**来源**：[Matt Pocock Skills](https://github.com/mattpocock/skills)。

这组技能用于开发规划、TDD、调试、领域建模和代码审查。插件本身不含 MCP，也不依赖外部 CLI。

## 安装

首次使用请先[添加市场](../../README.md#安装)。

```bash
codex plugin add mattpocock-skills@agent-forge
```

Claude Code 用户改用 `/plugin install mattpocock-skills@agent-forge`。

Codex 从上游 `skills` 目录加载 27 个正式技能，排除 `misc` 和 `in-progress`。市场清单指定网站和技能路径。Claude Code 直接使用上游 manifest。

Codex 可能显示版本为 `local`。已安装旧版的用户请重新安装以刷新 manifest 缓存，再新建任务。上游增删正式技能时，维护者需同步更新市场清单。

## 首次配置项目

首次配置每个项目时，在 Codex 中输入以下请求。

> 使用 `mattpocock-skills:setup-matt-pocock-skills` 配置当前仓库。

向导会让你选择问题跟踪工具、分类标签和领域文档。写入 `AGENTS.md`、`CLAUDE.md` 或 `docs/agents/` 前，请先审阅改动。

- GitHub 用户需安装并登录 `gh`。
- GitLab 用户需安装并登录 `glab`。
- 使用本地 Markdown 无需额外安装 CLI。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新步骤](../../README.md#更新已安装插件)
