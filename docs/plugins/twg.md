# TWG 安装与使用

**来源**：[Atlassian TWG CLI](https://github.com/atlassian/twg-cli)。

使用 Atlassian Teamwork Graph 技能查询 Jira 和 Confluence 等工作数据。首次使用需安装 TWG CLI 并通过 OAuth 登录。

## 安装插件

```bash
codex plugin add twg@agent-forge
```

Claude Code 用户改用 `/plugin install twg@agent-forge`。

## 安装 CLI 并登录

[官方安装器](https://atlassian.github.io/twg-cli/getting-started/installation/)会下载并校验稳定版 CLI。`--skip-skills` 避免重复安装市场已有的技能，`--skip-login` 将登录推迟到安装完成后。

```bash
(
  set -eu
  installer="$(mktemp "${TMPDIR:-/tmp}/twg-install.XXXXXX")"
  trap 'rm -f "$installer"' EXIT
  curl -fsSLo "$installer" https://teamwork-graph.atlassian.com/cli/install
  bash "$installer" --skip-skills --skip-login
)
```

按安装器提示重新打开终端，检查版本、登录并验证连接。

```bash
twg --version
twg login
twg doctor
```

如需指定 Atlassian 站点，请用 `twg login --site <site>` 登录。`twg doctor` 会检查本地版本、认证配置和 API 连通性。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新步骤](../../README.md#更新已安装插件)

升级 CLI 时先查看 [官方变更日志](https://atlassian.github.io/twg-cli/changelog/)，再重跑上一节的安装命令，完成后运行 `twg doctor`。

不要运行 `twg setup` 或 `twg skills install`，以免重复安装技能。`twg update` 也可能刷新技能，建议用上面的安装器更新 CLI。
