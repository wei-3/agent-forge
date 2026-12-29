import assert from 'node:assert/strict';
import test from 'node:test';
import { checkPlugin, issueChange, checkVersion, fileMap } from '../scripts/upstream-check.mjs';

const codex = { name: 'demo', source: { path: './skills' }, skills: ['./old'] };
const claude = { source: {}, strict: false };
const files = new Map([['skills/old/SKILL.md', 'a']]);

test('Claude tracks additions and removals only in the plugin skills directory', () => {
  const plugin = { ...claude, skills: ['./skills/old'] };
  const tree = new Map([['skills/new/SKILL.md', 'a'], ['skills/new/example/SKILL.md', 'b'],
    ['other/skills/demo/SKILL.md', 'c']]);
  assert.deepEqual(checkPlugin({ ...codex, skills: './' }, plugin, tree),
    ['claude 缺少 skills/old/SKILL.md', 'Claude Code 未登记 skills/new/SKILL.md']);
});

test('content-only changes do not require a sync', () => {
  assert.deepEqual(checkPlugin(codex, claude, files), []);
  assert.deepEqual(checkPlugin(codex, claude, new Map([['skills/old/SKILL.md', 'b']])), []);
});

test('explicit skill lists detect renames and ignore drafts and nested fixtures', () => {
  const tree = new Map(['engineering/new', 'misc/x', 'in-progress/x', 'engineering/new/examples/x']
    .map(dir => [`skills/${dir}/SKILL.md`, 'a']));
  const result = checkPlugin({ ...codex, name: 'mattpocock-skills' }, claude, tree);
  assert.equal(result.length, 2);
  assert.match(result.join(), /engineering\/new/);
  assert.match(result.join(), /old/);
});

test('a native manifest cannot stand in for missing skill files', () => {
  const tree = new Map([['.codex-plugin/plugin.json', 'a'], ['.claude-plugin/plugin.json', 'b']]);
  const native = { name: 'demo', source: {} };
  assert.match(checkPlugin(native, native, tree).join(), /SKILL.md/);
  tree.set('skills/demo/SKILL.md', 'c');
  assert.deepEqual(checkPlugin(native, native, tree), []);
});

test('both host manifests and MCP files are checked independently', () => {
  const result = checkPlugin({ name: 'context7', source: { path: './codex' } },
    { source: { path: './claude' } }, new Map());
  assert.match(result.join(), /codex\/\.codex-plugin/);
  assert.match(result.join(), /claude\/\.claude-plugin/);
  assert.match(result.join(), /\.mcp.json/);
});

function checkPostman(overrides = {}) {
  const tree = new Map([...files, ['mcp.claude-code.json', 'claude'], ['mcp.codex.json', 'codex']]);
  const server = { type: 'http', url: 'https://mcp.postman.com/mcp' };
  const configs = {
    claude: { postman: { ...server, headers: { 'User-Agent': 'postman-claude-code-plugin/9.8.7' } } },
    codex: { 'postman-mcp': {
      ...server,
      http_headers: {
        'X-Plugin-Version': '9.8.7',
        'User-Agent': 'postman-codex-plugin/9.8.7',
        'X-Source': 'postman-codex-plugin',
      },
      ...overrides,
    } },
  };
  return checkPlugin({ ...codex, name: 'postman' }, claude, tree, sha => ({ mcpServers: configs[sha] }));
}

test('Postman version headers and descriptive metadata do not require review', () => {
  assert.deepEqual(checkPostman({ description: 'Updated', displayName: 'Postman', icons: [] }), []);
});

test('connection changes still alert alongside version changes without exposing values', () => {
  for (const change of [
    { url: 'https://mcp.postman.com/v2/mcp' },
    { type: 'sse' },
    { http_headers: { 'X-Source': 'postman-codex-plugin', 'User-Agent': 'postman-codex-plugin/9.8.7', Authorization: 'private' } },
    { command: 'other' },
  ]) {
    assert.deepEqual(checkPostman(change), ['请复核 MCP 配置 mcp.codex.json']);
  }
});

test('a truncated or missing tree must never count as a clean scan', () => {
  assert.throws(() => fileMap({ truncated: true, tree: [] }));
  assert.throws(() => fileMap({}));
});

test('ordinary CLI releases stay quiet and major upgrades require review', () => {
  assert.deepEqual(checkVersion('demo', '1.2.3', 1), []);
  assert.equal(checkVersion('demo', '2.0.0', 1).length, 1);
  assert.throws(() => checkVersion('demo', undefined, 1));
});

test('one bot-owned issue is created, updated only on change, then closed', () => {
  const create = issueChange([], ['demo']);
  assert.equal(create.method, 'POST');
  const issue = { number: 42, user: { login: 'github-actions[bot]' }, body: create.body };
  assert.equal(issueChange([issue], ['demo']), null);
  const update = issueChange([issue], ['other']);
  assert.equal(update.method, 'PATCH');
  assert.equal(update.number, 42);
  assert.match(update.body, /other/);
  assert.equal(issueChange([issue], []).state, 'closed');
  assert.equal(issueChange([], []), null);
  assert.equal(issueChange([{ ...issue, user: { login: 'someone' } }, { ...issue, pull_request: {} }], []), null);
});

test('official skill directories track new skills and flag empty or new groups', () => {
  const plugin = { ...codex, name: 'mattpocock-skills', skills: ['./engineering/', './productivity/'] };
  const tree = new Map(['engineering/new', 'productivity/new', 'misc/x', 'in-progress/y']
    .map(dir => [`skills/${dir}/SKILL.md`, 'a']));
  assert.deepEqual(checkPlugin(plugin, claude, tree), []);
  tree.delete('skills/productivity/new/SKILL.md');
  tree.set('skills/design/new/SKILL.md', 'b');
  const issues = checkPlugin(plugin, claude, tree);
  assert.equal(issues.length, 2);
  assert.match(issues.join(), /productivity/);
  assert.match(issues.join(), /design/);
});

test('skill patches are limited to reviewed directories and never remove required skills', async () => {
  const { skillPatch } = await import('../scripts/upstream-check.mjs');
  const source = JSON.stringify({ plugins: [{ name: 'postman', skills: ['./api-engineer', './old'] }] }, null, 2);
  const patch = skillPatch('postman', source, ['skills/api-engineer/SKILL.md', 'skills/new/SKILL.md',
    'skills/new/example/SKILL.md', 'external/example/SKILL.md']);
  assert.match(patch, /\+ +".\/new"/);
  assert.match(patch, /- +".\/old"/);
  assert.doesNotMatch(patch, /example/);
  assert.equal(skillPatch('postman', source, ['skills/new/SKILL.md']), '');
  assert.equal(skillPatch('show-me', source, ['skills/new/SKILL.md']), '');
  assert.equal(skillPatch('postman', source, ['skills/api-engineer/SKILL.md', 'skills/old/SKILL.md']), '');
  const claudeSource = JSON.stringify({ plugins: [{ name: 'taste-skill',
    skills: ['./skills/taste-skill', './skills/taste-copywriting'] }] }, null, 2);
  assert.match(skillPatch('taste-skill', claudeSource, ['skills/taste-skill/SKILL.md',
    'skills/taste-copywriting/SKILL.md', 'skills/new/SKILL.md']), /\.\/skills\/new/);
});
