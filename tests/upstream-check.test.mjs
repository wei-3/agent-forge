import assert from 'node:assert/strict';
import test from 'node:test';
import { checkPlugin, issueChange, checkVersion, fileMap } from '../scripts/upstream-check.mjs';

const codex = { name: 'demo', source: { path: './skills' }, skills: ['./old'] };
const claude = { source: {}, strict: false };
const files = new Map([['skills/old/SKILL.md', 'a']]);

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
