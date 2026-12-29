# mattpocock-skills

[mattpocock-skills](https://github.com/mattpocock/skills) 用于开发规划、TDD、调试、领域建模和代码审查，无需配置 MCP。

## 安装

先[添加市场](../../README.md#安装)，再选择对应的安装方式。

- **Codex** 在终端运行 `codex plugin add mattpocock-skills@agent-forge`，再新建任务。
- **Claude Code** 在会话中输入 `/plugin install mattpocock-skills@agent-forge`，再执行 `/reload-plugins`。

Codex 只加载 `engineering/` 和 `productivity/` 下的技能，跳过 `misc` 和 `in-progress`。版本号可能显示为 `local`。Claude Code 按上游清单加载技能。

## 配置项目

首次在某个仓库使用时，向 Codex 发送以下请求。

> 用 `mattpocock-skills:setup-matt-pocock-skills` 配置当前仓库。

按向导选择问题跟踪工具、标签和领域文档。使用 GitHub 时安装并登录 `gh`，使用 GitLab 时安装并登录 `glab`。用本地 Markdown 记录问题则无需额外工具。

写入 `AGENTS.md`、`CLAUDE.md` 或 `docs/agents/` 前，请先审阅改动。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)

`engineering/` 或 `productivity/` 内增删技能后，重装插件即可生效。上游新增技能分组或现有目录变空时，周检会提醒维护者复核。
