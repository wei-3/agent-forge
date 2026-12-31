# Codex Plugin Updater

Codex Plugin Updater 会检查多个市场中已启用的 Codex 插件。你可以只查看有哪些插件发生了变化，也可以选出要更新的插件，确认后再安装。

在 [Agent Forge](https://github.com/wei-3/agent-forge) 中搜索 `Codex Plugin Updater`。命令行安装时使用插件 ID `codex-plugin-updater`。如果安装过旧版 `forge-update`，请用新 ID 重新安装。

运行此插件需要 Node.js 24.2+、Git 和支持 `codex plugin list --json --available` 的 Codex CLI。先[添加市场](../../README.md#安装)，再按客户端安装。

- 使用 Codex 时，在终端运行 `codex plugin add codex-plugin-updater@agent-forge`，然后新建任务。
- 使用 Claude Code 时，在会话中输入 `/plugin install codex-plugin-updater@agent-forge`。

两个客户端都只更新本机的 Codex 插件。

## 使用

- “用 codex-plugin-updater 检查 Codex 插件，只列出变化。”
- “检查 Codex 插件，包括隐式市场，只列出变化。”
- “更新 Agent Forge 的 humanizer 和 obsidian。”
- “更新 Agent Forge 已启用的 Codex 插件，跳过 postman。”

默认只检查已登记的非内置本地和 Git 市场，跳过全局插件列表查询。只有已安装且启用的 Codex 插件会参与检查。Claude Code 插件和独立安装的 CLI 不在更新范围内。

- 只检查 Agent Forge 时，用 `--marketplace agent-forge`。
- 跳过检查范围内所有名为 `postman` 的插件时，用 `--exclude postman`。
- 多个市场有同名插件时，写出完整名称，如 `postman@agent-forge`。

## 如何判断变化

有些本地市场只出现在全局插件列表里，称为隐式市场。要查找这些市场，请加 `--include-implicit`。脚本会在检查已登记市场的同时查询全局列表。如果全局查询超过 8 秒，结果会显示 `fallback: true`。这次检查无法覆盖隐式市场，执行更新时必须使用完整的 `插件@市场` 或指定 `--marketplace`。

指定 `--marketplace` 或只列出完整插件 ID 时，脚本只查询指定市场的插件，跳过全局查询。如果某个市场查询失败，`failed` 中会列出 `@市场名`。其他市场中明确指定的插件仍会继续处理。若插件名拼写错误或插件已禁用，脚本会在安装前停止。

脚本最多同时查询 10 个上游提交。候选插件和 Git 市场快照共用 3 个下载名额，等待下载不会占用查询名额。结果按清单顺序列出。你确认更新后，脚本会逐个安装。

脚本会核对每个插件的市场清单条目。外链插件还会检查上游 Git 引用，本地插件则比较文件内容。

- Git 市场按当前分支检查远端提交。如果 `HEAD` 处于分离状态，脚本沿用当前快照。
- 本地市场直接读取工作树，脚本不会执行 `git pull`。只有 Git 市场需要下载新快照时，脚本才会为市场创建临时目录。

首次检查时，脚本会在临时 Codex 目录安装候选版本，计算文件摘要，再与本机副本比对。这一步可能较慢。之后，如果上游提交、本地插件文件或清单条目有变，脚本会重新计算候选版本的摘要。

只有比对结果不同的插件才会列入 `targets`。即使上游有新提交，只要插件内容相同，就会跳过更新。Codex 仍标记为启用、但本机安装缺失的插件会单独列在 `needsRepair` 中，不会自动重装。

判断能否复用缓存时，脚本检查本地插件的全部源文件，跳过 `.git`、`.DS_Store` 和 `Thumbs.db`。即使市场清单把技能放在 `tests/` 下，修改技能也会触发重新比对。

判断是否需要更新时，脚本按路径比较候选版本与本机副本。除上述系统文件和目录外，只跳过插件根目录的 `README`、`README.md`、`README.rst`、`CHANGELOG.md`、`.gitlab-ci.yml` 和 `.github/workflows/` 直属的 YAML 文件。

脚本不再解析正文来推断文件用途。技能、脚本、hooks、测试资料和子目录中的文档都参与比对。只改根目录的 `README.md` 不会触发更新，即使技能引用了它。

预览不会修改已安装的插件或市场配置。候选摘要保存在 `$CODEX_HOME/cache/codex-plugin-updater/`，未设置 `CODEX_HOME` 时使用 `~/.codex/cache/codex-plugin-updater/`。每个插件使用一个固定文件。摘要算法版本计入缓存键，规则变化后会重新计算，旧版目录原样保留。命中缓存时，脚本仍会核对本机文件。

缓存 JSON 或摘要格式损坏时，脚本会提示并重新计算该插件的摘要。写入前会再次核对市场条目和插件来源。如果检查期间发生变化，脚本会报告失败，保留原缓存。

## 在仓库中直接运行

在仓库根目录选择一条命令运行。三条命令都只做预览。

```bash
# 日常检查，仅查询已登记的非内置市场
node plugins/codex-plugin-updater/skills/update-codex-plugins/scripts/update.mjs --dry-run

# 额外查询全局插件列表，查找隐式市场
node plugins/codex-plugin-updater/skills/update-codex-plugins/scripts/update.mjs --dry-run --include-implicit

# 只检查 agent-forge，跳过 postman
node plugins/codex-plugin-updater/skills/update-codex-plugins/scripts/update.mjs --marketplace agent-forge --exclude postman
```

先核对 `targets`，再把确认要更新的插件列在 `--apply` 后。脚本会重新检查，跳过内容相同的插件。以下示例要求两个插件都已安装且启用。

```bash
node plugins/codex-plugin-updater/skills/update-codex-plugins/scripts/update.mjs --apply humanizer@agent-forge obsidian@agent-forge
```

如果某个 Git 市场有插件需要更新，脚本会在安装前刷新该市场一次。一个市场刷新失败，不影响其他市场。核对上游后，脚本会在安装前再次检查插件的启用状态和市场来源。已禁用、已移除或来源变化的插件会停止更新并报错。

| 输出字段 | 含义 |
| --- | --- |
| `targets` | 检查时发现需要更新的插件 |
| `needsRepair` | 已启用但本机安装缺失，需单独处理 |
| `unchanged` | 内容一致，已跳过 |
| `skipped` | 来源冲突或不受支持，未参与检查 |
| `updated` | 已安装并通过核验 |
| `failed`、`errors` | 失败的市场或插件，以及对应的错误信息 |

有失败项时，脚本返回非零退出码。安装后核验失败时，脚本会让该插件本次使用的摘要失效，下次检查时重新计算。已安装的文件不会自动回滚。更新成功后，新建 Codex 任务加载插件。
