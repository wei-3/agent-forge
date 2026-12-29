# TWG

[TWG](https://github.com/atlassian/twg-cli) 通过 Atlassian Teamwork Graph 查询 Jira 和 Confluence。需另装 TWG CLI 并通过 OAuth 登录。

## 安装

先[添加市场](../../README.md#安装)，再选择对应的安装方式。

- **Codex** 在终端运行 `codex plugin add twg@agent-forge`，再新建任务。
- **Claude Code** 在会话中输入 `/plugin install twg@agent-forge`，再执行 `/reload-plugins`。

## 安装 CLI 并登录

[官方安装器](https://atlassian.github.io/twg-cli/getting-started/installation/)会校验稳定版。下面的命令只安装 CLI，跳过技能安装和登录。

```bash
(
  set -eu
  installer="$(mktemp "${TMPDIR:-/tmp}/twg-install.XXXXXX")"
  trap 'rm -f "$installer"' EXIT
  curl -fsSLo "$installer" https://teamwork-graph.atlassian.com/cli/install
  bash "$installer" --skip-skills --skip-login
)
```

按安装器提示重新打开终端，再依次检查版本、登录并验证连接。

```bash
twg --version
twg login
twg doctor
```

如果要指定站点，请把上面的 `twg login` 换成 `twg login --site <site>`。最后用 `twg doctor` 检查版本、认证和连接。

## 更新

插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。[更新插件](../../README.md#更新已安装插件)

核对[变更日志](https://atlassian.github.io/twg-cli/changelog/)后重跑安装器，再运行 `twg doctor`。跳过 `twg setup`、`twg skills install` 和 `twg update`，避免重复安装技能。
