# Taste Skill 安装与使用

**来源**：[Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill)，采用 MIT 许可证。

用 `design-taste-frontend` 设计或审查界面，按桌面、平板和手机宽度检查布局。

## 前置条件

- 安装 Node.js 22 或更高版本。在代理的非交互式 shell 中运行 `node --version`，确认能找到 `node`。
- 安装 Chrome、Edge 或 Chromium，供检查脚本使用。
- 搜索和下载图片需要联网，无需 API Key。请遵守各张图片的许可条款，保留技能生成的来源和署名。

插件不依赖 agent-browser，也无需额外配置 MCP。

## 安装插件

先按 [README](../../README.md#安装) 添加 `agent-forge` 市场。

**Codex**

```bash
codex plugin add taste-skill@agent-forge
```

安装后新建 Codex 任务，以加载技能。

**Claude Code**

```text
/plugin install taste-skill@agent-forge
/reload-plugins
```

验证尚未发布的市场改动时，请按 [README：本地开发](../../README.md#本地开发) 从本地仓库安装。

## 使用与验证

说明要检查的页面、要保留的品牌规范，以及是否允许直接修改。

> 用 design-taste-frontend 审查当前仪表盘，保留现有字体和配色。请列出布局问题并附截图，先不要改代码。

默认检查 1440、768 和 390 像素三种宽度。工作文件和截图保存在项目的 `.taste-skill/` 目录。仪表盘有单独的检查规则。

缺少 Node.js 22 或支持的浏览器时，可用 Node.js 18+ 检查源码，再用其他浏览器工具截图。请在报告中注明未运行上游浏览器检查脚本（`inspect.mjs`），并列出未完成的检查。

## 使用边界

只改局部样式时，请指定组件和修改范围。完整构建需要多轮截图和修正，通常更耗时，也会消耗更多 token。[上游 README](https://github.com/Leonxlnx/taste-skill#how-v2-works) 估计一次构建需 30–45 分钟和数十万 tokens，实际用量取决于任务和模型。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新步骤](../../README.md#更新已安装插件)

更新后重新验证技能加载和浏览器检查。

市场已提供技能，无需再通过 `npx skills add` 或上游 `install.sh` 重复安装。

## 维护说明

两端均外链上游仓库，不复制源码：

- Codex 使用上游 `.codex-plugin/plugin.json` 中的技能声明。
- Claude Code 由本市场设置 `strict: false`，并通过 `skills: ["./skills/taste-skill"]` 声明技能，无需上游提供独立的 Claude Code 插件 manifest。

配置市场时请填写目录路径 `skills/taste-skill`。`design-taste-frontend` 是技能名，不能用作目录路径。
