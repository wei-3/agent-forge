# worktree-links

[worktree-links](https://github.com/wei-3/agent-forge) 用软链接让关联工作树共享主工作区中被 Git 忽略的本地文件。只需 Node.js 和 Git。

## 安装

先[添加市场](../../README.md#安装)，再选择对应的安装方式。

- **Codex** 在终端运行 `codex plugin add worktree-links@agent-forge`，再新建任务。
- **Claude Code** 在会话中输入 `/plugin install worktree-links@agent-forge`，再执行 `/reload-plugins`。

## 配置共享文件

在主工作区中请 `$worktree-links` 执行 `init`。如果手动运行以下命令，请将 `<插件目录>` 换成插件的实际路径，并把示例文件名换成要共享的文件名。

```bash
node <插件目录>/scripts/worktree-links.mjs init notes.local private/settings.local
```

要补建或检查链接，选择下面对应的命令。`[target]` 表示可选的目标路径，省略时使用当前目录。

```bash
node <插件目录>/scripts/worktree-links.mjs fix [target]
node <插件目录>/scripts/worktree-links.mjs fixall [target]
node <插件目录>/scripts/worktree-links.mjs check [--verbose] [target]
```

`init` 会替换仓库本地配置 `agentforge-worktree-links.file` 中的整个文件列表，并将主工作区的绝对路径写入 `agentforge-worktree-links.main`。每次运行都要列出所有想共享的文件。请使用相对路径，逐个指定已存在、未被 Git 跟踪且被 Git 忽略的普通文件。

## 自动补建链接

在已有的关联工作树中启动或恢复会话时，`SessionStart` 会自动补齐缺失的链接，保留已有文件和链接。如果在会话中途新建了工作树，用 `fix` 为单个工作树补建链接，或用 `fixall` 处理全部关联工作树。

Codex 和 Claude Code 都会在 hook 运行前读取指令文件。如果首次会话就要用到 `AGENTS.md`，请提前准备好该文件。

## 排错

- 请在关联工作树中运行 `check`，或用 `[target]` 指定关联工作树。在主工作区直接运行时，命令会退出，不检查其他工作树。
- `check` 只读，默认只报告问题，如 `MISSING`、`SOURCE_MISSING`、`DANGLING`、`MISTARGET` 和 `DIVERGED`。加 `--verbose` 可查看正常链接和目标路径。
- 移动主工作区后，重新运行 `init` 并检查绝对路径。脚本不会替换错误或悬空链接。
- 遇到 `INIT_BUSY`，先确认没有其他初始化进程，再删除残留的 `.git/agentforge-worktree-links.lock` 并重试。

## 更新

[更新插件](../../README.md#更新已安装插件)
