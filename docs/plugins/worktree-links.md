# worktree-links

`worktree-links` 通过软链接，让关联工作树共享主工作区中被 Git 忽略的本地文件。只需 Node.js 和 Git，无需安装 npm 包。[插件源码](https://github.com/wei-3/agent-forge)

## 安装

**Codex**

```bash
codex plugin add worktree-links@agent-forge
```

**Claude Code**

```text
/plugin install worktree-links@agent-forge
```

## 使用

安装后新建任务，让 `$worktree-links` 在主工作区运行以下命令。请将示例文件名换成要共享的文件。

```bash
node <插件目录>/scripts/worktree-links.mjs init notes.local private/settings.local
```

需要补建或检查链接时，按需运行以下命令。

```bash
node <插件目录>/scripts/worktree-links.mjs fix [target]
node <插件目录>/scripts/worktree-links.mjs fixall [target]
node <插件目录>/scripts/worktree-links.mjs check [--verbose] [target]
```

配置只写入当前仓库的本地 Git 配置项 `agentforge-worktree-links.file` 和 `agentforge-worktree-links.main`。

`init` 只接受逐个指定的普通文件。文件必须已存在于主工作区，未被 Git 跟踪，且符合 gitignore 忽略规则。脚本只在目标路径不存在时创建链接，不覆盖已有内容。

## 何时自动创建链接

插件只注册 `SessionStart` hook。在已有的关联工作树中启动或恢复会话时，插件会自动补齐缺失的链接。会话中途新建工作树后，请运行 `fix` 或 `fixall`。

Codex 和 Claude Code 都会在 hook 运行前读取指令文件。需要在首次会话中生效的 `AGENTS.md` 等文件，请提前准备好。

两端共用 `hooks/hooks.json`。插件根路径统一使用 `${CLAUDE_PLUGIN_ROOT}`，Codex 也支持这个变量。

## 检查与排错

`check` 只读，默认只报告问题。可能的状态有 `MISSING`、`SOURCE_MISSING`、`DANGLING`、`MISTARGET` 和 `DIVERGED`。加上 `--verbose` 可同时查看正常链接及其绝对目标路径。

软链接使用绝对路径。移动主工作区后，请重新运行 `init`。

如果 `init` 报 `INIT_BUSY`，先确认没有其他初始化进程在运行，再删除当前仓库的 `.git/agentforge-worktree-links.lock` 并重试。脚本不会自动删除已有文件、错误链接或悬空链接。
