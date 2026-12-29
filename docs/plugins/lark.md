# Lark / 飞书安装与使用

用 [Lark CLI](https://github.com/larksuite/cli) 操作飞书或国际版 Lark。首次使用时，需要配置应用并完成授权。

## 安装

先[添加市场](../../README.md#安装)，再选择对应的安装方式。

- **Codex** 在终端运行 `codex plugin add lark@agent-forge`，再新建任务。
- **Claude Code** 在会话中输入 `/plugin install lark@agent-forge`，再执行 `/reload-plugins`。

## 安装 CLI

```bash
npm install -g @larksuite/cli@latest
lark-cli --version
```

## 配置与授权

以下命令适用于飞书。使用国际版 Lark 时，将 `feishu` 换成 `lark`。请本人在浏览器中完成配置和登录。

```bash
lark-cli config init --new --brand feishu
lark-cli auth login --recommend
lark-cli auth status --verify
```

可用 `--domain <domain>` 或 `--scope <scope>` 限定授权范围。

仅当沙箱无法访问系统 Keychain 时，才在普通终端手动运行 `lark-cli config keychain-downgrade`。不要让代理自动执行。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)

先用 `npm view @larksuite/cli@latest version` 查看最新版本，核对[变更日志](https://github.com/larksuite/cli/blob/main/CHANGELOG.md)后，再运行上面的 npm 安装命令。为避免重复安装技能，请跳过 `npx @larksuite/cli install`、`lark-cli update` 和 `npx skills add larksuite/cli -y -g`。

升级前，检查现有脚本是否受以下变化影响。

- 1.0.98 起，`base +record-list` 和 `base +record-search` 默认输出 NDJSON。需要 JSON 时加 `--format json`。
- 1.0.94 移除了日历事件的 `app_link`，请改用分享链接。
- 1.0.93 移除了旧版 Sheets 命令接口。
