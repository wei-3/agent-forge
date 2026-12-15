# Lark / 飞书安装与使用

**来源**：[Lark CLI](https://github.com/larksuite/cli)。

市场从上游加载飞书 Skills。你需要单独安装 `lark-cli`，配置应用并授权。

## 安装插件与 CLI

```bash
codex plugin add lark@agent-forge
npm install -g @larksuite/cli@latest
lark-cli --version
```

Claude Code 用户改用 `/plugin install lark@agent-forge`，CLI 安装步骤相同。

跳过 `npx @larksuite/cli install`，以免在全局重复安装 Skills。

## 首次配置与认证

飞书使用默认品牌 `feishu`。

```bash
lark-cli config init --new --brand feishu
lark-cli auth login --recommend
lark-cli auth status --verify
```

国际版 Lark 用户请把第一条命令中的品牌参数改为 `--brand lark`。配置和登录需本人在浏览器中完成。只需部分权限时，用 `--domain <domain>` 或 `--scope <scope>` 限定授权范围。

仅当沙箱无法使用系统 Keychain 时，才在普通终端中手动运行 `lark-cli config keychain-downgrade`。不要让代理自动执行。

## 更新与注意事项

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新步骤](../../README.md#更新已安装插件)

升级 CLI 前，运行 `npm view @larksuite/cli@latest version` 查看当前 npm 源的版本。核对[上游变更日志](https://github.com/larksuite/cli/blob/main/CHANGELOG.md)后，重新执行上面的 npm 安装命令。

不要运行 `lark-cli update` 或 `npx skills add larksuite/cli -y -g`，以免重复安装 Skills。

- 从 1.0.97 或更早版本升级时，检查依赖内联 JSON 的脚本。从 1.0.98 起，`base +record-list` 和 `base +record-search` 默认输出 NDJSON。如需 JSON，请显式传入 `--format json`。
- 从 1.0.91 升级时，留意两处变更。1.0.93 移除了旧版 Sheets 命令接口。1.0.94 移除了日历事件输出中的 `app_link`，请改用分享链接。
