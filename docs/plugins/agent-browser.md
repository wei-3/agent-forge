# Agent Browser

[Agent Browser](https://github.com/vercel-labs/agent-browser) 通过 CLI 测试网页、填写表单、截图和提取数据。插件只提供技能，需另装 CLI 和浏览器。本地使用无需 API Key。

## 安装

先[添加市场](../../README.md#安装)，再选择对应的安装方式。

- **Codex** 在终端运行 `codex plugin add agent-browser@agent-forge`，再新建任务。
- **Claude Code** 在会话中输入 `/plugin install agent-browser@agent-forge`，再执行 `/reload-plugins`。

Codex 中的版本号可能显示为 `local`。插件已包含所需技能，无需另装上游技能。

## 安装 CLI 和浏览器

以下命令用 npm 安装 CLI。在 macOS 上也可以把第一条命令换成 `brew install agent-browser`，后续步骤相同。

```bash
npm install -g agent-browser
agent-browser install
agent-browser --version
agent-browser skills get core
```

`agent-browser install` 会下载 Chrome for Testing。Linux 缺少系统库时，可运行 `agent-browser install --with-deps`，这一步可能需要管理员权限。若 CLI 不识别 `skills get core`，请先升级 CLI。

## 验证浏览器

```bash
agent-browser --session agent-forge-check open https://example.com
agent-browser --session agent-forge-check get title
agent-browser --session agent-forge-check snapshot -i
agent-browser --session agent-forge-check screenshot /tmp/agent-forge-browser-check.png
agent-browser --session agent-forge-check close
```

页面标题应为 `Example Domain`。打开截图，确认页面显示正常。`snapshot -i` 只列出可交互元素。页面变化后，重新运行该命令获取最新的元素引用。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)

按原安装方式运行 `npm install -g agent-browser@latest` 或 `brew upgrade agent-browser`，再按提示运行 `agent-browser install`。
