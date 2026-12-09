# Obsidian 安装与使用

**来源**：[Obsidian Skills](https://github.com/obsidianmd/obsidian-skills)。Codex 和 Claude Code 都从上游的 `plugins/obsidian` 子目录加载插件。

这个插件提供 Obsidian Markdown、Bases、JSON Canvas、Obsidian CLI 和网页正文提取 Skills，也支持通过 Obsidian Headless 同步和发布笔记库，以及用 Knap 从数据生成 Markdown。直接处理 Markdown、Base 和 Canvas 文件时不需要外部 CLI。

## 安装

```bash
codex plugin add obsidian@agent-forge
```

Claude Code 用户改用 `/plugin install obsidian@agent-forge`。

安装后新建一个 Codex 任务。

## 可选外部工具

使用 `obsidian-cli` Skill 时：

1. 安装 Obsidian 桌面版 1.12.7 或更高版本。
2. 在 Obsidian 的 `Settings → General` 打开 `Command line interface`，按提示注册命令。
3. 验证：

```bash
obsidian version
```

CLI 会连接正在运行的 Obsidian；若未运行，首条命令会启动应用。

使用 `defuddle` 提取网页正文需要 Node.js。安装或升级前，先查询当前 npm 源的 `latest` 版本：

```bash
npm view defuddle@latest version
```

**defuddle 至少需要 0.19.6。** 该版本修复了 Markdown 输出保留的 HTML 可能包含不安全链接或事件处理器的问题。如果查询结果低于下限，先等待镜像同步或切换到已同步的 npm 源，再重新查询。确认版本达到下限后，安装并核对实际版本。[修复说明](https://github.com/kepano/defuddle/releases/tag/0.19.6)

```bash
npm install -g defuddle@latest
npm ls -g defuddle --depth=0
```

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。 [更新步骤](../../README.md#更新已安装插件)。Obsidian 桌面版通过其官方渠道更新。
