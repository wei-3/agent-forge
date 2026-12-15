# Agent Browser 安装与使用

**来源**：[Vercel Agent Browser](https://github.com/vercel-labs/agent-browser) · [官方文档](https://agent-browser.dev)。

Agent Browser 通过 CLI 操作浏览器，可测试网页、填写表单、截图和提取数据。插件只提供 Skills，需另装 CLI 和浏览器。

## 安装插件

先按 [README](../../README.md#安装) 添加 `agent-forge` 市场。

**Codex**

```bash
codex plugin add agent-browser@agent-forge
```

安装后新建 Codex 任务，让插件生效。

**Claude Code**

```text
/plugin install agent-browser@agent-forge
/reload-plugins
```

上游未提供独立的插件 manifest，因此 Codex 显示的版本为 `local`。这不影响技能加载。

## 安装 CLI 与浏览器

已安装 Node.js 和 npm 的用户可运行以下命令。

```bash
npm install -g agent-browser
agent-browser install
agent-browser --version
```

`agent-browser install` 需要联网下载 Chrome for Testing。Linux 缺少系统库时，可运行 `agent-browser install --with-deps`。该命令会调用系统包管理器，可能需要管理员权限。

macOS 也可以使用 Homebrew：

```bash
brew install agent-browser
agent-browser install
```

本地使用无需 API Key。使用云浏览器等服务时，按服务商文档配置。插件不含 MCP 或 hooks。

## 使用与验证

上游 `SKILL.md` 会引导代理读取 CLI 自带的操作说明。先检查能否读取。

```bash
agent-browser skills get core
```

如果找不到子命令，先更新 CLI。然后用独立会话测试浏览器。

```bash
agent-browser --session agent-forge-check open https://example.com
agent-browser --session agent-forge-check get title
agent-browser --session agent-forge-check snapshot -i
agent-browser --session agent-forge-check screenshot /tmp/agent-forge-browser-check.png
agent-browser --session agent-forge-check close
```

确认标题为 `Example Domain`，并打开截图检查。`snapshot -i` 只列出可交互元素，因此示例页的输出很短。操作网页前，从快照中获取元素引用。页面变化后，重新获取快照。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新步骤](../../README.md#更新已安装插件)

CLI 需单独更新。用 npm 安装的，运行 `npm install -g agent-browser@latest`。用 Homebrew 安装的，运行 `brew upgrade agent-browser`。更新后按上游提示运行 `agent-browser install`。

市场已提供 Skills，无需再运行 `npx skills add vercel-labs/agent-browser`，以免重复安装。两端的外链接入参考 [agent-soulmate](https://github.com/qishaoyumu/agent-soulmate)。
