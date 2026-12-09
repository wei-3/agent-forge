# Taste Skill 安装与使用

**来源**：[Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill)，采用 MIT 许可证。

用 `design-taste-frontend` 设计或审查界面，按桌面、平板和手机宽度检查布局。

## 前置条件

- Node.js 22 或更新版本，且代理的非交互 shell 能找到 `node`。可运行 `node --version` 检查。
- 已安装 Chrome、Edge 或 Chromium，供浏览器检查脚本使用。
- 搜索和下载图片需要联网，无须 API Key。外部图片有各自的许可证，使用时保留技能生成的来源及署名。

Node.js 和浏览器需自行安装。该插件不依赖 agent-browser，也不需要额外配置 MCP。

## 安装插件

先按根目录 [README](../../README.md#安装) 添加 `agent-forge` 市场。

Codex：

```bash
codex plugin add taste-skill@agent-forge
```

安装后新建 Codex 任务，以加载技能。

Claude Code：

```text
/plugin install taste-skill@agent-forge
/reload-plugins
```

验证尚未发布的市场改动时，请按 [README：本地开发](../../README.md#本地开发) 从本地仓库安装。

## 使用与验证

在新任务中说明要改的页面、需要保留的品牌规范，以及只做审查还是直接修改。例如：

> 用 design-taste-frontend 审查当前仪表盘，保留现有字体和配色。请列出布局问题并附截图，先不要改代码。

默认检查宽度为 1440、768 和 390 像素。工作文件和截图保存在项目的 `.taste-skill/` 目录。仪表盘使用单独的检查规则。

若缺少 Node.js 22 或支持的浏览器，可按上游降级流程使用 Node.js 18+ 运行源码检查，再用其他可用浏览器工具截图。报告中应明确说明上游浏览器检查脚本（`inspect.mjs`）未运行，以及哪些检查未完成。

## 使用边界

完整构建包含多轮截图与修正，耗时和 token 消耗通常高于普通样式修改。[上游 README](https://github.com/Leonxlnx/taste-skill#how-v2-works) 估计一次构建约需 30–45 分钟及数十万 tokens；这是上游估计，实际消耗取决于任务和模型。只需局部调整时，应明确指定组件和修改范围。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。 [更新步骤](../../README.md#更新已安装插件)。更新后重新验证技能加载和浏览器检查。

市场已提供技能，无需再通过 `npx skills add` 或上游 `install.sh` 重复安装。

## 维护说明

两端均外链上游仓库，不复制源码：

- Codex 使用上游 `.codex-plugin/plugin.json` 中的技能声明。
- Claude Code 由本市场设置 `strict: false`，并通过 `skills: ["./skills/taste-skill"]` 声明技能，无需上游提供独立的 Claude Code 插件 manifest。

上游技能目录为 `skills/taste-skill`，其中声明的技能名为 `design-taste-frontend`。维护市场配置时，应使用目录路径，不能按技能名替换路径。
