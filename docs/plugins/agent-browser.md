# Agent Browser

[Agent Browser](https://github.com/vercel-labs/agent-browser) 通过 CLI 测试网页、填写表单、截图和提取数据。插件只提供技能，需另装 CLI 和浏览器。本地使用无需 API Key。

## 安装

先[添加市场](../../README.md#安装)，再按客户端选择命令。

- Codex 运行 `codex plugin add agent-browser@agent-forge`，然后新建任务。
- Claude Code 输入 `/plugin install agent-browser@agent-forge`，再执行 `/reload-plugins`。

Codex 显示 `local` 属正常情况。请勿重复安装上游技能。

两端的接入方式参考了 [agent-soulmate](https://github.com/qishaoyumu/agent-soulmate)。

## 安装 CLI 和浏览器

用 npm 安装，或在 macOS 上改用 `brew install agent-browser` 替换第一条命令。

```bash
npm install -g agent-browser
agent-browser install
agent-browser --version
agent-browser skills get core
```

`install` 会下载 Chrome for Testing。Linux 缺少系统库时，可运行 `agent-browser install --with-deps`，可能需要管理员权限。若找不到 `skills get core`，请升级 CLI。

## 验证浏览器

```bash
agent-browser --session agent-forge-check open https://example.com
agent-browser --session agent-forge-check get title
agent-browser --session agent-forge-check snapshot -i
agent-browser --session agent-forge-check screenshot /tmp/agent-forge-browser-check.png
agent-browser --session agent-forge-check close
```

标题应为 `Example Domain`。打开截图确认页面正常。`snapshot -i` 只列出可交互元素，页面变化后请重新获取元素引用。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)

用原安装方式升级 CLI，运行 `npm install -g agent-browser@latest` 或 `brew upgrade agent-browser`，再按提示运行 `agent-browser install`。
