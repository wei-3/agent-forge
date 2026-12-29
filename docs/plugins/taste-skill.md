# Taste Skill

[Taste Skill](https://github.com/Leonxlnx/taste-skill) 通过 `design-taste-frontend` 设计或审查界面。要在浏览器中检查布局，需要 Node.js 22+，以及 Chrome、Edge 或 Chromium 中的任意一种。无需安装 agent-browser 或配置 MCP。

## 安装

先[添加市场](../../README.md#安装)，再选择对应的安装方式。

- **Codex** 在终端运行 `codex plugin add taste-skill@agent-forge`，再新建任务。
- **Claude Code** 在会话中输入 `/plugin install taste-skill@agent-forge`，再执行 `/reload-plugins`。

在代理的非交互式 shell 中运行 `node --version`，确认能找到 Node.js。图片搜索和下载需要联网，无需 API Key。请遵守许可条款，保留来源和署名。

## 检查布局

提出请求时，说明要检查哪个页面、沿用哪些品牌规范，以及允许修改哪些部分。

> 用 design-taste-frontend 审查当前仪表盘，保留字体和配色。列出布局问题并附截图，先不要改代码。

默认按 1440、768 和 390 像素三种页面宽度检查布局。截图和工作文件保存在 `.taste-skill/`。如果只改局部样式，请指明组件，避免触发耗时的[完整构建](https://github.com/Leonxlnx/taste-skill#how-v2-works)。

缺少 Node.js 22 或支持的浏览器时，可用 Node.js 18+ 检查源码，另用浏览器工具截图。请在报告中注明未运行 `inspect.mjs`，并列出未完成的检查。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)

更新后，确认技能能加载，浏览器检查能运行。为避免重复安装，请跳过上游的 `npx skills add` 和 `install.sh`。

Codex 读取上游清单。Claude Code 使用 `strict: false`，显式加载界面设计目录 `./skills/taste-skill` 和网页文案目录 `./skills/taste-copywriting`。[周检](../../README.md#第三方更新检查)会为可同步的技能变更生成补丁。
