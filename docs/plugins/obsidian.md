# Obsidian 安装与使用

**来源**：[Obsidian Skills](https://github.com/obsidianmd/obsidian-skills)。Codex 和 Claude Code 都从上游的 `plugins/obsidian` 子目录加载插件。

直接编辑 Obsidian Markdown、Bases 和 JSON Canvas 文件无需安装 CLI。

插件也支持通过 Obsidian CLI 操作笔记、提取网页正文、用 Obsidian Headless 同步和发布笔记库，以及用 Knap 将数据转成 Markdown。

## 安装

```bash
codex plugin add obsidian@agent-forge
```

Codex 用户安装后新建任务。Claude Code 用户改用 `/plugin install obsidian@agent-forge`。

## 可选外部工具

### 使用 `obsidian-cli`

1. 安装 Obsidian 桌面版 1.12.7 或更高版本。
2. 在 `Settings → General` 中开启 `Command line interface`，按提示注册命令。
3. 运行以下命令检查版本。

```bash
obsidian version
```

CLI 会连接正在运行的 Obsidian。如果应用尚未启动，首条命令会启动它。

### 用 `defuddle` 提取网页正文

需要 Node.js。安装或升级前，先检查当前 npm 源的 `latest` 版本。

```bash
npm view defuddle@latest version
```

**请使用 defuddle 0.19.6 或更高版本。** 0.19.6 修复了 Markdown 输出中的 HTML 可能保留不安全链接或事件处理器的问题。[修复说明](https://github.com/kepano/defuddle/releases/tag/0.19.6)

如果版本低于 0.19.6，等待镜像同步或更换 npm 源后再查。确认版本符合要求后，安装并核对实际版本。

```bash
npm install -g defuddle@latest
npm ls -g defuddle --depth=0
```

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新步骤](../../README.md#更新已安装插件)

Obsidian 桌面版通过其官方渠道更新。
