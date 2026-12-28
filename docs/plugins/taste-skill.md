# Taste Skill

[Taste Skill](https://github.com/Leonxlnx/taste-skill) 用 `design-taste-frontend` 设计或审查界面。浏览器检查需要 Node.js 22+ 和 Chrome、Edge 或 Chromium，无需 agent-browser 或 MCP。

## 安装

先[添加市场](../../README.md#安装)，再按客户端选择命令。

- Codex 运行 `codex plugin add taste-skill@agent-forge`，然后新建任务。
- Claude Code 输入 `/plugin install taste-skill@agent-forge`，再执行 `/reload-plugins`。

在代理的非交互式 shell 中运行 `node --version`，确认能找到 Node.js。图片搜索和下载需要联网，无需 API Key。请遵守许可条款，保留来源和署名。

## 检查布局

说明目标页面、品牌规范和允许修改的范围。

> 用 design-taste-frontend 审查当前仪表盘，保留字体和配色。列出布局问题并附截图，先不要改代码。

默认检查 1440、768 和 390 像素三种宽度。截图和工作文件保存在 `.taste-skill/`。只改局部样式时，请指定组件，避免触发耗时的[完整构建](https://github.com/Leonxlnx/taste-skill#how-v2-works)。

缺少 Node.js 22 或支持的浏览器时，可用 Node.js 18+ 检查源码，另用浏览器工具截图。请在报告中注明未运行 `inspect.mjs`，并列出未完成的检查。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)

更新后验证技能加载和浏览器检查。跳过上游 `npx skills add` 和 `install.sh`，避免重复安装。

Codex 读取上游清单。Claude Code 使用 `strict: false`，显式加载界面设计目录 `./skills/taste-skill` 和网页文案目录 `./skills/taste-copywriting`。上游增删技能时，需同步 Claude Code 市场清单。
