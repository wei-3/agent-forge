# worktree-links

[worktree-links](https://github.com/wei-3/agent-forge) 用软链接让关联工作树共享主工作区中被 Git 忽略的本地文件。只需 Node.js 和 Git。

## 安装

先[添加市场](../../README.md#安装)，再按客户端选择命令。

- Codex 运行 `codex plugin add worktree-links@agent-forge`，然后新建任务。
- Claude Code 输入 `/plugin install worktree-links@agent-forge`，再执行 `/reload-plugins`。

## 配置共享文件

在主工作区让 `$worktree-links` 执行 `init`。将 `<插件目录>` 和示例文件名换成实际路径。

```bash
node <插件目录>/scripts/worktree-links.mjs init notes.local private/settings.local
```

需要补建或检查链接时，按需运行以下命令。

```bash
node <插件目录>/scripts/worktree-links.mjs fix [target]
node <插件目录>/scripts/worktree-links.mjs fixall [target]
node <插件目录>/scripts/worktree-links.mjs check [--verbose] [target]
```

`init` 会替换仓库本地配置 `agentforge-worktree-links.file`，并将主工作区绝对路径写入 `agentforge-worktree-links.main`。请逐个列出已存在、未跟踪且被 Git 忽略的普通文件。

## 自动补建链接

在已有工作树中启动或恢复会话时，`SessionStart` 自动补齐缺失链接，保留已有文件和链接。会话中途新建工作树时，用 `fix` 处理一个工作树，或用 `fixall` 处理全部。

两端均在 hook 运行前读取指令文件，首次会话需要的 `AGENTS.md` 请提前准备。

## 排错

- `check` 只读，默认只报告 `MISSING`、`SOURCE_MISSING`、`DANGLING`、`MISTARGET` 和 `DIVERGED`。加 `--verbose` 可查看正常链接和目标路径。
- 移动主工作区后，重新运行 `init` 并检查绝对路径。脚本不会替换错误或悬空链接。
- 遇到 `INIT_BUSY`，先确认没有其他初始化进程，再删除残留的 `.git/agentforge-worktree-links.lock` 并重试。

## 更新

[更新插件](../../README.md#更新已安装插件)
