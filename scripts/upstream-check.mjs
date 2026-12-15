import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path/posix';
import { isDeepStrictEqual } from 'node:util';

const postman = { type: 'http', url: 'https://mcp.postman.com/mcp' };
const mcpFiles = {
  context7: {
    'plugins/claude/context7/.mcp.json': {
      context7: { type: 'http', url: 'https://mcp.context7.com/mcp?client=claude-code-plugin' },
    },
    'plugins/codex/context7/.mcp.json': {
      context7: { type: 'http', url: 'https://mcp.context7.com/mcp' },
    },
  },
  postman: {
    'mcp.claude-code.json': {
      postman: { ...postman, headers: { 'user-agent': 'postman-claude-code-plugin' } },
    },
    'mcp.codex.json': {
      'postman-mcp': {
        ...postman,
        http_headers: { 'x-source': 'postman-codex-plugin', 'user-agent': 'postman-codex-plugin' },
      },
    },
  },
};

const connectionFields = [
  'type', 'transport', 'url', 'command', 'args', 'cwd', 'env', 'env_vars',
  'auth', 'oauth', 'bearer_token_env_var', 'env_http_headers', 'headersHelper', 'enabled',
];

function connectionSettings({ mcpServers }) {
  return Object.fromEntries(Object.entries(mcpServers).map(([name, server]) => {
    const settings = Object.fromEntries(Object.entries(server).filter(([key]) => connectionFields.includes(key)));
    for (const field of ['headers', 'http_headers']) {
      if (!(field in server)) continue;
      const headers = {};
      for (const [key, value] of Object.entries(server[field])) {
        const header = key.toLowerCase();
        if (header === 'x-plugin-version') continue;
        headers[header] = header === 'user-agent' ? value.replace(/\/\d[\w.+-]*$/, '') : value;
      }
      if (Object.keys(headers).length) settings[field] = headers;
    }
    return [name, settings];
  }));
}

const cliMajors = {
  'agent-browser': 0,
  '@colbymchenry/codegraph': 1,
  '@larksuite/cli': 1,
  defuddle: 0,
};

export function fileMap({ truncated, tree }) {
  if (truncated !== false || !tree?.length) throw new Error('上游文件树不完整');
  return new Map(tree.filter(file => file.type === 'blob').map(file => [file.path, file.sha]));
}

export function checkPlugin(codex, claude, files, readConfig) {
  const findings = [];
  const paths = [...files.keys()];
  for (const [host, plugin] of [['codex', codex], ['claude', claude]]) {
    const root = plugin.source.path ?? '.';
    if (Array.isArray(plugin.skills)) {
      for (const skill of plugin.skills) {
        const file = join(root, skill, 'SKILL.md');
        if (!files.has(file)) findings.push(`${host} 缺少 ${file}`);
      }
    } else if (plugin.skills || plugin.strict === false) {
      const prefix = join(root, plugin.skills ?? 'skills').replace(/\/$/, '') + '/';
      if (!paths.some(path => path.startsWith(prefix) && path.endsWith('/SKILL.md'))) {
        findings.push(`${host} 在 ${prefix} 下找不到技能`);
      }
    } else {
      const manifest = join(root, `.${host}-plugin/plugin.json`);
      if (!files.has(manifest)) findings.push(`${host} 缺少 ${manifest}`);
      // Context7 ships only MCP on Claude Code.
      if (host === 'claude' && codex.name === 'context7') continue;
      const prefix = join(root, 'skills/');
      if (!files.has(join(root, 'SKILL.md')) &&
          !paths.some(path => path.startsWith(prefix) && path.endsWith('/SKILL.md'))) {
        findings.push(`${host} 在 ${root} 下找不到 SKILL.md`);
      }
    }
  }

  // Explicit Codex lists track only the published skills in their subdirectory.
  if (Array.isArray(codex.skills)) {
    const root = codex.source.path;
    const known = new Set(codex.skills.map(skill => join(root, skill, 'SKILL.md')));
    const prefix = join(root, '/');
    for (const path of paths) {
      if (!path.startsWith(prefix) || known.has(path)) continue;
      const relative = path.slice(prefix.length);
      if (codex.name === 'mattpocock-skills' && /^(misc|in-progress)\//.test(relative)) continue;
      const pattern = codex.name === 'mattpocock-skills' ? /^[^/]+\/[^/]+\/SKILL\.md$/ : /^[^/]+\/SKILL\.md$/;
      if (pattern.test(relative)) findings.push(`Codex 未登记 ${path}`);
    }
  }
  for (const [path, expected] of Object.entries(mcpFiles[codex.name] ?? {})) {
    if (!files.has(path) || !isDeepStrictEqual(connectionSettings(readConfig(files.get(path))), expected)) {
      findings.push(`请复核 MCP 配置 ${path}`);
    }
  }
  return findings;
}

export function checkVersion(name, version, major) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`${name} 版本无效`);
  return Number(version.split('.')[0]) === major ? [] : [`${name} 已从 ${major}.x 变为 ${version}，请复核安装指南`];
}

const marker = '<!-- agent-forge:weekly-upstream -->';

export function issueChange(issues, findings) {
  const issue = issues.find(item => !item.pull_request && item.user?.login === 'github-actions[bot]'
    && item.body?.startsWith(marker));
  if (!findings.length) return issue ? { method: 'PATCH', number: issue.number, state: 'closed' } : null;
  const body = [marker, '请核对以下上游变化。处理后，下一次完整检查会自动关闭此 Issue。', '',
    ...findings.map(line => '- ' + line)].join('\n');
  if (!issue) return { method: 'POST', title: '第三方插件兼容性检查', body };
  return issue.body === body ? null : { method: 'PATCH', number: issue.number, body };
}

function json(command, args, input) {
  return JSON.parse(execFileSync(command, args, { input, encoding: 'utf8', timeout: 45000, maxBuffer: 64 * 1024 ** 2 }));
}

function syncIssue(findings) {
  const endpoint = `repos/${process.env.GITHUB_REPOSITORY}/issues`;
  const pages = json('gh', ['api', '--paginate', '--slurp', endpoint + '?state=open&per_page=100']);
  const change = issueChange(pages.flat(), findings);
  if (!change) return;
  const { method, number, ...payload } = change;
  json('gh', ['api', '--method', method, number ? endpoint + '/' + number : endpoint, '--input', '-'],
    JSON.stringify(payload));
}

function scan() {
  const read = file => JSON.parse(readFileSync(file, 'utf8')).plugins;
  const claude = read('.claude-plugin/marketplace.json');
  const findings = [];
  for (const plugin of read('.agents/plugins/marketplace.json')) {
    if (plugin.source.source === 'local') continue;
    const repo = plugin.repository.replace('https://github.com/', '');
    const tree = json('gh', ['api', `repos/${repo}/git/trees/HEAD?recursive=1`]);
    console.log(repo, tree.sha);
    const readConfig = sha => json('gh', ['api', '-H', 'Accept: application/vnd.github.raw+json',
      `repos/${repo}/git/blobs/${sha}`]);
    const problems = checkPlugin(plugin, claude.find(item => item.name === plugin.name), fileMap(tree), readConfig);
    for (const problem of problems) {
      const safe = problem.replace(/[^a-zA-Z0-9._/ 一-龥-]/gu, '_');
      findings.push(`[${plugin.name}](${plugin.repository}) ${safe}`);
    }
  }
  for (const [name, major] of Object.entries(cliMajors)) {
    const { version } = json('curl', ['-fsSL', '--retry', '2', `https://registry.npmjs.org/${name}/latest`]);
    findings.push(...checkVersion(name, version, major));
    console.log(name, version);
  }
  return findings;
}

if (import.meta.main) {
  const findings = scan();
  console.log(findings.length ? findings.join('\n') : '未发现需要同步的变更');
  if (process.argv.includes('--sync-issue')) syncIssue(findings);
}
