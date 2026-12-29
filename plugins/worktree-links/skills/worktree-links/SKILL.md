---
name: worktree-links
description: 当需要把 Git 主工作区中选定的本地忽略文件共享到关联工作树，或需要修复、检查这些软链接时使用。
---

# Worktree 软链接

从插件根目录找到 `scripts/worktree-links.mjs`，用 Node.js 运行。脚本只依赖 Node.js 标准库和 Git。

用户只调用技能、未指定操作时，默认只读检查。先用 `git config --local --get-all agentforge-worktree-links.file` 查看共享清单。未配置时说明如何预览候选文件。已配置时，在关联工作树运行 `check --verbose`。如果当前是主工作区，用 `git worktree list --porcelain` 列出工作树，逐个检查已有的关联工作树并汇总结果。不要写配置或补建链接。

## 命令

| 需求 | 命令 |
| --- | --- |
| 只读预览主工作区根目录的候选文件 | `node <脚本> init` |
| 在主工作区初始化配置 | `node <脚本> init <文件...>` |
| 修复一个关联工作树 | `node <脚本> fix [目标]` |
| 修复全部关联工作树 | `node <脚本> fixall [目标]` |
| 只读检查链接状态 | `node <脚本> check [--verbose] [目标]` |

不带文件名的 `init` 只列出候选文件，不递归扫描子目录。带文件名的 `init` 会替换当前仓库 Git 本地配置中的 `agentforge-worktree-links.file` 列表，并将主工作区的绝对路径写入 `agentforge-worktree-links.main`。写入前请确认完整的共享清单。

逐个提供相对于主工作区的路径。源文件必须是已存在、未被 Git 跟踪且被 Git 忽略的普通文件。脚本会拒绝目录、软链接源、通配模式、绝对路径和路径穿越。

`fix`、`fixall` 和 `SessionStart` hook 只补建缺失的软链接，不替换已有文件或链接。插件遵循仓库的 `core.ignoreCase` 设置，跳过目标分支已跟踪的文件及与之冲突的父子路径。删除文件或暂存删除操作后，这些路径仍会跳过。目标工作树未忽略的路径不会建链。

在关联工作树中运行 `check`，或将目标指向关联工作树。在主工作区直接运行时，`check` 会退出，不检查其他工作树。它默认只报告问题，如 `MISSING`、`SOURCE_MISSING`、`DANGLING`、`MISTARGET` 和 `DIVERGED`。发现问题时，退出码为 1。加上 `--verbose` 还会列出正常链接的相对路径和目标的绝对路径。

## 自动覆盖范围

Codex 只在已有的关联工作树中启动或恢复会话时运行该 hook。若在会话中途新建工作树，用 `fix` 为该工作树补建链接，或用 `fixall` 处理仓库中的全部关联工作树。

Codex 在 `SessionStart` hook 运行前读取指令文件。若首次会话就需要 `AGENTS.md` 等指令文件，请提前准备好。这个技能适合共享首次会话开始后才需要的本地文件。

## 常见错误

- 遇到 `UNIGNORED` 时，检查目标工作树的忽略规则。已有链接可能被误提交。不要自动修改忽略规则或移除链接。
- 遇到 `INIT_BUSY` 时，等待正在写入清单的 `init` 结束后重试。只有确认没有 `init` 进程在运行，才可删除残留的 `.git/agentforge-worktree-links.lock` 并重试。
- 遇到 `INVALID_MAIN` 时，检查仓库是否移动、缓存的主工作区路径是否仍然有效。回到主工作区重新执行 `init`。
- 遇到 `DIVERGED`、`MISTARGET` 或 `DANGLING` 时，检查目标位置已有的文件或链接。脚本不会自动删除或替换它。
