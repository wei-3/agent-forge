# Show Me 安装与使用

**来源**：[HumanLayer Skills](https://github.com/humanlayer/skills)。

Show Me 用伪代码、调用树、目录树、Mermaid 图、结构 diff 或独立 HTML 解释当前问题。

市场只提供 HumanLayer 的 Show Me 技能。Claude Code 加载上游 `plugins/show-me`，Codex 加载其中的 `skills` 子目录。市场清单指定 Codex 的技能和网站信息。

## 安装

先按 [README](../../README.md#安装) 添加 `agent-forge` 市场。

**Codex**

```bash
codex plugin add show-me@agent-forge
```

如果已安装旧版，请重新安装以刷新 manifest 缓存，再新建任务。技能子目录没有独立的插件 manifest，因此 Codex 可能显示版本为 `local`。

**Claude Code**

```text
/plugin install show-me@agent-forge
/reload-plugins
```

## 使用与验证

两端都需要手动调用。上游在 Claude Code 的技能 frontmatter 和 Codex 的 `agents/openai.yaml` 中禁用了隐式调用。

在 Codex 中输入 `$show-me`，从列表中选择技能。

```text
$show-me 用调用树解释当前讨论的请求处理流程。
```

在 Claude Code 中使用带命名空间的命令。

```text
/show-me:show-me 用调用树解释当前讨论的请求处理流程。
```

## 外部依赖与兼容性

插件不含 MCP 或 hooks，无需额外安装 CLI、提供 API Key 或登录。

生成 HTML 需要可写目录，预览时可用浏览器或客户端的预览功能。Mermaid 图需要客户端支持渲染。

上游示例用 macOS 的 `open` 打开 HTML。其他系统请用客户端预览或系统自带的打开方式。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新步骤](../../README.md#更新已安装插件)

市场已经提供该技能，不需要再运行上游的 `npx skills add`，以免重复安装。
