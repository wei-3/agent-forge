# Obsidian

[Obsidian](https://github.com/obsidianmd/obsidian-skills) 可直接编辑 Markdown、Bases 和 JSON Canvas，无需 CLI。两端都从上游 `plugins/obsidian` 加载技能。

## 安装

先[添加市场](../../README.md#安装)，再按客户端选择命令。

- Codex 运行 `codex plugin add obsidian@agent-forge`，然后新建任务。
- Claude Code 输入 `/plugin install obsidian@agent-forge`，再执行 `/reload-plugins`。

## 按需安装工具

- 操作桌面应用时使用 Obsidian CLI。
- 提取网页正文时使用 defuddle。
- 同步或发布笔记库可用 Obsidian Headless。转换数据为 Markdown 可用 Knap。

### Obsidian CLI

安装 Obsidian 桌面版 1.12.7 或更高版本。在 **Settings → General** 开启 **Command line interface**，按提示注册命令，再运行 `obsidian version`。应用未运行时，首条命令会启动它。

### defuddle

需要 Node.js。先运行 `npm view defuddle@latest version`。**只安装 0.19.6 或更高版本**，该版本修复了输出中可能残留不安全链接和事件处理器的问题。[修复说明](https://github.com/kepano/defuddle/releases/tag/0.19.6)

若版本过低，请等待镜像同步或更换 npm 源。确认版本后再安装。

```bash
npm install -g defuddle@latest
npm ls -g defuddle --depth=0
```

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)

Obsidian 桌面版通过官方渠道更新。
