# Show Me

[Show Me](https://github.com/humanlayer/skills) 用调用树、目录树、伪代码、Mermaid 图或独立的 HTML 页面解释代码。Agent Forge 只收录了 HumanLayer 的 `show-me` 技能。

## 安装

先[添加市场](../../README.md#安装)，再选择对应的安装方式。

- **Codex** 在终端运行 `codex plugin add show-me@agent-forge`，再新建任务。
- **Claude Code** 在会话中输入 `/plugin install show-me@agent-forge`，再执行 `/reload-plugins`。

无需 CLI、MCP、hooks 或账号。Codex 从技能子目录加载，版本显示为 `local` 属正常情况。

## 手动调用

Codex 和 Claude Code 都需要手动调用此技能。

**Codex**

```text
$show-me 用调用树解释这个请求的处理流程。
```

**Claude Code**

```text
/show-me:show-me 用调用树解释这个请求的处理流程。
```

生成 HTML 时，先确认目标目录可写。生成后可用浏览器预览。直接查看 Mermaid 图需要客户端支持 Mermaid 渲染。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)
