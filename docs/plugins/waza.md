# Waza

[Waza](https://github.com/tw93/Waza) 是 Tw93 维护的技能集。安装一次即可使用整套技能，无需逐个添加。

## 安装

先[添加市场](../../README.md#安装)，再选择对应的安装方式。

- **Codex** 在终端运行 `codex plugin add waza@agent-forge`，再新建任务。
- **Claude Code** 在会话中输入 `/plugin install waza@agent-forge`，再执行 `/reload-plugins`。

如果已经从其他市场安装了 Waza，建议只保留一个来源，避免重复加载同名技能。

## 选择技能

| 技能 | 何时用 |
| --- | --- |
| `think` | 写代码前梳理需求、比较方案、制定计划 |
| `check` | 评审代码变更或检查发布准备情况 |
| `hunt` | 复现故障，定位根因 |
| `ui` | 设计界面，结合截图调整布局和排版 |
| `read` | 阅读网页或 PDF，提取正文或整理摘要 |
| `write` | 润色中英文文章、技术说明和产品文案 |
| `learn` | 调研陌生领域，整合多份资料 |
| `health` | 检查代理配置、项目指令、hooks 和 MCP 服务 |

例如，在 Codex 中输入「用 `waza:check` 评审当前改动，只列出能复现的问题」。在 Claude Code 中输入 `/waza:check`，后面接同样的评审要求。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)

Codex 使用上游的 `plugins/waza` 插件包，显示插件版本号。Claude Code 从仓库根目录的 `skills/` 加载技能，版本栏可能显示 Git 提交的短 SHA。
