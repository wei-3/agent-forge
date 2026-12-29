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
      const known = new Set();
      for (const skill of plugin.skills) {
        const dir = join(root, skill).replace(/\/$/, '');
        if (skill.endsWith('/')) {
          const entries = paths.filter(path => path.startsWith(dir + '/') &&
            /^[^/]+\/SKILL\.md$/.test(path.slice(dir.length + 1)));
          if (!entries.length) findings.push(`${host} 在 ${dir} 下找不到技能`);
          for (const entry of entries) known.add(entry);
        } else {
          const file = join(dir, 'SKILL.md');
          known.add(file);
          if (!files.has(file)) findings.push(`${host} 缺少 ${file}`);
        }
      }
      // Claude paths start at the plugin root. Codex lists start inside its skills subdirectory.
      const prefix = join(root, host === 'claude' ? 'skills/' : '/');
      const grouped = plugin.name === 'mattpocock-skills';
      const pattern = grouped ? /^[^/]+\/[^/]+\/SKILL\.md$/ : /^[^/]+\/SKILL\.md$/;
      for (const path of paths) {
        if (!path.startsWith(prefix) || known.has(path)) continue;
        const relative = path.slice(prefix.length);
        if (grouped && /^(misc|in-progress)\//.test(relative)) continue;
        if (pattern.test(relative)) findings.push(`${host === 'claude' ? 'Claude Code' : 'Codex'} 未登记 ${path}`);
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

const skillLists = {
  postman: ['.agents/plugins/marketplace.json', './', ['api-engineer']],
  'taste-skill': ['.claude-plugin/marketplace.json', './skills/', ['taste-skill', 'taste-copywriting']],
  'agent-browser': ['.claude-plugin/marketplace.json', './skills/', ['agent-browser']],
};

// Produce a reviewable diff without granting the scheduled job repository write access.
export function skillPatch(name, text, paths) {
  if (!Object.hasOwn(skillLists, name)) return '';
  const [file, prefix, required] = skillLists[name];
  const skills = paths.flatMap(path => /^skills\/([^/]+)\/SKILL\.md$/.exec(path)?.slice(1) ?? []);
  if (skills.some(s => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) ||
      required.some(s => !skills.includes(s))) return '';
  const next = skills.sort().map(s => prefix + s);
  const old = JSON.parse(text).plugins.find(p => p.name === name).skills;
  if (isDeepStrictEqual([...old].sort(), next)) return '';
  const lines = text.split('\n');
  const start = lines.findIndex(line => line.trim() === '"name": "' + name + '",');
  const index = lines.findIndex((line, i) => i > start && line.trim().startsWith('"skills": ['));
  if (start < 0 || index < 1) throw new Error('无法定位 ' + name + ' 技能清单');
  const end = lines[index].trimEnd().endsWith('[')
    ? lines.findIndex((line, i) => i > index && /^\s*\],?$/.test(line)) : index;
  if (end < index || !isDeepStrictEqual(JSON.parse('{' +
      lines.slice(index, end + 1).join('\n').trim().replace(/,$/, '') + '}').skills, old)) {
    throw new Error('技能列表格式异常');
  }
  const indent = lines[index].match(/^\s*/)[0];
  const replacement = ('"skills": ' + JSON.stringify(next, null, 2) +
    (lines[end].endsWith(',') ? ',' : '')).split('\n').map(line => '+' + indent + line);
  return ['--- a/' + file, '+++ b/' + file,
    `@@ -${index},${end - index + 3} +${index},${replacement.length + 2} @@`,
    ' ' + lines[index - 1], ...lines.slice(index, end + 1).map(line => '-' + line),
    ...replacement, ' ' + lines[end + 1], ''].join('\n');
}

export function issueChange(issues, findings, patch = '') {
  const issue = issues.find(item => !item.pull_request && item.user?.login === 'github-actions[bot]'
    && item.body?.startsWith(marker));
  if (!findings.length) return issue ? { method: 'PATCH', number: issue.number, state: 'closed' } : null;
  const body = [marker, '请核对以下上游变化。处理后，下一次完整检查会自动关闭此 Issue。', '',
    ...findings.map(line => '- ' + line),
    ...(patch ? ['', '以下补丁仅调整技能路径。请先复核新增技能和移除项。', '```diff', patch, '```'] : [])].join('\n');
  if (!issue) return { method: 'POST', title: '第三方插件兼容性检查', body };
  return issue.body === body ? null : { method: 'PATCH', number: issue.number, body };
}

function json(command, args, input) {
  return JSON.parse(execFileSync(command, args, { input, encoding: 'utf8', timeout: 45000, maxBuffer: 64 * 1024 ** 2 }));
}

function syncIssue(findings, patch) {
  const endpoint = `repos/${process.env.GITHUB_REPOSITORY}/issues`;
  const pages = json('gh', ['api', '--paginate', '--slurp', endpoint + '?state=open&per_page=100']);
  const change = issueChange(pages.flat(), findings, patch);
  if (!change) return;
  const { method, number, ...payload } = change;
  json('gh', ['api', '--method', method, number ? endpoint + '/' + number : endpoint, '--input', '-'],
    JSON.stringify(payload));
}

function scan(patchOnly) {
  const read = file => JSON.parse(readFileSync(file, 'utf8')).plugins;
  const claude = read('.claude-plugin/marketplace.json');
  const findings = [];
  let patch = '';
  for (const plugin of read('.agents/plugins/marketplace.json')) {
    if (plugin.source.source === 'local') continue;
    const list = skillLists[plugin.name];
    if (patchOnly && !list) continue;
    const repo = plugin.repository.replace('https://github.com/', '');
    const tree = json('gh', ['api', `repos/${repo}/git/trees/HEAD?recursive=1`]);
    const files = fileMap(tree);
    if (list) patch += skillPatch(plugin.name, readFileSync(list[0], 'utf8'), [...files.keys()]);
    if (patchOnly) continue;
    console.log(repo, tree.sha);
    const readConfig = sha => json('gh', ['api', '-H', 'Accept: application/vnd.github.raw+json',
      `repos/${repo}/git/blobs/${sha}`]);
    const problems = checkPlugin(plugin, claude.find(item => item.name === plugin.name), files, readConfig);
    for (const problem of problems) {
      const safe = problem.replace(/[^a-zA-Z0-9._/ 一-龥-]/gu, '_');
      findings.push(`[${plugin.name}](${plugin.repository}) ${safe}`);
    }
  }
  if (patchOnly) return { patch };
  for (const [name, major] of Object.entries(cliMajors)) {
    const { version } = json('curl', ['-fsSL', '--retry', '2', `https://registry.npmjs.org/${name}/latest`]);
    findings.push(...checkVersion(name, version, major));
    console.log(name, version);
  }
  return { findings, patch };
}

if (import.meta.main) {
  const patchOnly = process.argv.includes('--skills-patch');
  const { findings, patch } = scan(patchOnly);
  if (patchOnly) process.stdout.write(patch);
  else {
    console.log(findings.length ? findings.join('\n') : '未发现需要同步的变更');
    if (process.argv.includes('--sync-issue')) syncIssue(findings, patch);
  }
}
