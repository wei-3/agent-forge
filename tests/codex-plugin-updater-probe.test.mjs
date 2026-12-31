import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdirSync, mkdtempSync, mkdtempDisposableSync, readFileSync, readdirSync, renameSync, writeFileSync, chmodSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { digestTree, createProbe } from '../plugins/codex-plugin-updater/skills/update-codex-plugins/scripts/probe.mjs';
import { update } from '../plugins/codex-plugin-updater/skills/update-codex-plugins/scripts/update.mjs';

test('content comparison covers paths, executable mode and stable JSON manifests', () => {
  const root = mkdtempSync(join(tmpdir(), 'forge-hash-'));
  mkdirSync(join(root, '.codex-plugin'));
  const manifest = join(root, '.codex-plugin/plugin.json');
  writeFileSync(manifest, '{"a":1,"b":2}');
  const first = digestTree(root);
  writeFileSync(manifest, '{ "b": 2, "a": 1 }');
  assert.equal(digestTree(root), first);
  writeFileSync(join(root, 'tool'), 'test');
  const next = digestTree(root);
  assert.notEqual(next, first);
  chmodSync(join(root, 'tool'), 0o755);
  assert.notEqual(digestTree(root), next);
});

test('first check compares actual payload, then caches by commit and marketplace entry', async () => {
  const home = mkdtempSync(join(tmpdir(), 'forge-check-'));
  const market = { name: 'team', root: home, marketplaceSource: { sourceType: 'local', source: home } };
  const plugin = { name: 'demo', pluginId: 'demo@team', version: 'local', marketplaceName: 'team' };
  const dir = join(home, 'plugins/cache/team/demo/local');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'data'), 'v1');
  const marketDir = join(home, '.agents/plugins');
  mkdirSync(marketDir, { recursive: true });
  const entry = { name: 'demo', source: { source: 'git-subdir', url: 'https://example.org/demo.git', path: './plugin' } };
  const save = () => writeFileSync(join(marketDir, 'marketplace.json'), JSON.stringify({ plugins: [entry] }));
  save();
  let sha = 'a'.repeat(40);
  let staged = 0;
  let candidate = digestTree(dir);
  const check = () => createProbe(home, {
    remote: () => sha, stage: () => { staged++; return candidate; },
  }).compare(market, plugin);
  assert.equal(await check(), false);
  assert.equal(await check(), false);
  assert.equal(staged, 1);
  sha = 'b'.repeat(40);
  assert.equal(await check(), false);
  assert.equal(staged, 2);
  entry.skills = ['./new'];
  candidate = 'c'.repeat(64);
  save();
  assert.equal(await check(), true);
  assert.equal(staged, 3);
  writeFileSync(join(dir, 'data'), 'v2');
  assert.equal(await check(), true);
});

test('warm and cold checks agree when the marketplace loads skills from tests/', async () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'forge-local-'));
  const root = temp.path;
  const market = { name: 'team', root, marketplaceSource: { sourceType: 'local', source: root } };
  const plugin = { name: 'demo', marketplaceName: 'team', pluginId: 'demo@team', version: 'local' };
  const source = join(root, 'demo');
  const installed = join(root, 'plugins/cache/team/demo/local');
  const candidate = join(root, 'candidate');
  const skill = 'tests/tool/SKILL.md';
  const entry = { name: 'demo', source: { source: 'local', path: './demo' }, skills: ['./tests/tool'] };
  mkdirSync(join(root, '.agents/plugins'), { recursive: true });
  writeFileSync(join(root, '.agents/plugins/marketplace.json'), JSON.stringify({ plugins: [entry] }));
  for (const dir of [source, installed, candidate]) {
    mkdirSync(join(dir, 'tests/tool'), { recursive: true });
    writeFileSync(join(dir, skill), 'v1');
    if (dir !== source) {
      mkdirSync(join(dir, '.codex-plugin'));
      writeFileSync(join(dir, '.codex-plugin/plugin.json'), JSON.stringify({ skills: entry.skills }));
    }
  }
  let runs = 0;
  async function check(cache) {
    const probe = createProbe(root, { cache, stage() {
      runs++;
      writeFileSync(join(candidate, skill), readFileSync(join(source, skill)));
      return digestTree(candidate);
    } });
    try { return await probe.compare(market, plugin); } finally { probe.close(); }
  }
  assert.equal(await check(), false);
  assert.equal(await check(), false);
  assert.equal(runs, 1);
  writeFileSync(join(source, skill), 'v2');
  assert.equal(await check(join(root, 'cold')), true);
  assert.equal(await check(), true);
});

test('ignore system files, root README and changelog, and CI configuration only', () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'forge-filter-'));
  const root = temp.path;
  const put = (file, text) => {
    mkdirSync(join(root, file, '..'), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  const first = digestTree(root);
  for (const file of ['.DS_Store', 'engineering/.DS_Store', 'Thumbs.db', 'README.md',
    'CHANGELOG.md', '.github/workflows/ci.yml', '.gitlab-ci.yml']) put(file, 'development');
  assert.equal(digestTree(root), first);
  assert.notEqual(digestTree(root, { source: true }), first);
  for (const file of ['skills/demo/SKILL.md', 'skills/demo/README.md', 'scripts/run.py',
    'AGENTS.md', 'CONTRIBUTING.md', 'tests/edits.md', 'scripts/validate-package.py',
    '.github/actions/tool/run.js', '.github/workflows/helper.py', 'scripts/CHANGELOG.md',
    '.mcp.json', 'hooks/hooks.json', 'skills/demo/tests/input.md', 'test-runner.js']) {
    const before = digestTree(root);
    put(file, 'runtime');
    assert.notEqual(digestTree(root), before);
  }
});

test('script and test changes count regardless of how the plugin refers to them', () => {
  using tmp = mkdtempDisposableSync(join(tmpdir(), 'forge-path-'));
  const root = tmp.path;
  mkdirSync(join(root, 'tests'));
  mkdirSync(join(root, 'scripts'));
  mkdirSync(join(root, 'hooks'));
  const command = 'python3 "${CLAUDE_PLUGIN_ROOT}/scripts/validate-package.py"';
  writeFileSync(join(root, 'hooks/hooks.json'), JSON.stringify({ command }));
  for (const text of ['pytest "tests"', 'pytest -q tests', 'No direct references']) {
    writeFileSync(join(root, 'SKILL.md'), text);
    const before = digestTree(root);
    writeFileSync(join(root, 'scripts/validate-package.py'), text);
    const after = digestTree(root);
    assert.notEqual(after, before);
    writeFileSync(join(root, 'tests/case.md'), text);
    assert.notEqual(digestTree(root), after);
  }
});

test('corrupt cache entries are rebuilt once and stale PID files are left alone', async () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'forge-recover-'));
  const root = temp.path;
  const cache = join(root, 'cache');
  const market = { name: 'team', root, marketplaceSource: { sourceType: 'local', source: root } };
  const plugin = { name: 'demo', marketplaceName: 'team', pluginId: 'demo@team', version: 'local' };
  const dir = join(root, 'plugins/cache/team/demo/local');
  mkdirSync(dir, { recursive: true });
  mkdirSync(join(root, '.agents/plugins'), { recursive: true });
  writeFileSync(join(root, '.agents/plugins/marketplace.json'), JSON.stringify({
    plugins: [{ name: 'demo', source: { source: 'url', url: 'https://example.org/demo.git' } }],
  }));
  let downloads = 0;
  let revision = 'first';
  const warnings = [];
  const probe = createProbe(root, { cache, remote: () => revision,
    warn: message => warnings.push(message),
    stage() { downloads++; return digestTree(dir); },
  });
  const check = () => probe.compare(market, plugin);
  try {
    assert.equal(await check(), false);
    const file = join(cache, readdirSync(cache)[0]);
    const original = JSON.parse(readFileSync(file, 'utf8'));
    for (const bad of ['{', 'null', JSON.stringify({ ...original, digest: 'invalid' }),
      JSON.stringify({ ...original, key: 1 })]) {
      writeFileSync(file, bad);
      const count = downloads;
      assert.equal(await check(), false);
      assert.equal(await check(), false);
      assert.equal(downloads, count + 1);
      assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), original);
    }
    assert.equal(warnings.length, 4);
    const stale = file + '.' + process.pid;
    writeFileSync(stale, 'untouched');
    revision = 'next';
    assert.equal(await check(), false);
    assert.equal(readFileSync(stale, 'utf8'), 'untouched');
    assert.equal(readdirSync(cache).length, 2);
    renameSync(dir, join(root, 'moved'));
    assert.equal(await check(), null, 'the installation disappeared after inventory');
  } finally { probe.close(); }
});

test('failed post-install verification expires just that candidate in the fixed cache', async () => {
  using tmp = mkdtempDisposableSync(join(tmpdir(), 'forge-verify-'));
  const root = tmp.path;
  const market = { name: 'team', root, marketplaceSource: { sourceType: 'local', source: root } };
  const installed = ['demo', 'other'].map(name => ({
    name, pluginId: name + '@team', marketplaceName: 'team', marketplaceSource: market.marketplaceSource,
    enabled: true, installed: true, version: 'local', source: { source: 'url', url: 'https://example.org/' + name },
  }));
  const dir = join(root, 'plugins/cache/team');
  for (const p of installed) mkdirSync(join(dir, p.name, 'local'), { recursive: true });
  mkdirSync(join(root, '.agents/plugins'), { recursive: true });
  writeFileSync(join(root, '.agents/plugins/marketplace.json'), JSON.stringify({ plugins: installed }));
  const cache = join(root, 'cache/codex-plugin-updater');
  mkdirSync(join(cache, 'v5'), { recursive: true });
  writeFileSync(join(cache, 'v5/old.json'), 'old');
  const downloads = [];
  const run = command => command === 'list' ? { installed } : { marketplaces: [market] };
  const check = args => update(args, run, createProbe(root, {
    remote: () => 'stable', stage(_, p) {
      downloads.push(p.name);
      return digestTree(join(dir, p.name, 'local'));
    },
  }));
  await check([]);
  const files = readdirSync(cache).filter(f => f.endsWith('.json'));
  assert.equal(files.length, 2);
  const record = join(cache, files[0]);
  const saved = JSON.parse(readFileSync(record));
  writeFileSync(record, JSON.stringify({ ...saved, digest: '0'.repeat(64) }));
  const { targets } = await check([]);
  assert.equal(targets.length, 1);
  const result = await check(['--apply', ...targets]);
  assert.deepEqual(result.failed, targets);
  assert.equal(downloads.length, 2);
  assert.deepEqual((await check([])).targets, []);
  assert.deepEqual(downloads.slice(2), [targets[0].split('@')[0]]);
  assert.equal(readFileSync(join(cache, 'v5/old.json'), 'utf8'), 'old');
});

test('a changed manifest during staging cannot populate the original key', async () => {
  using tmp = mkdtempDisposableSync(join(tmpdir(), 'forge-race-'));
  const root = tmp.path;
  const market = { name: 'team', root, marketplaceSource: { sourceType: 'local', source: root } };
  const plugin = { name: 'demo', pluginId: 'demo@team', version: 'local', marketplaceName: 'team' };
  mkdirSync(join(root, '.agents/plugins'), { recursive: true });
  const save = skill => writeFileSync(join(root, '.agents/plugins/marketplace.json'),
    JSON.stringify({ plugins: [{ name: 'demo', source: { source: 'url', url: 'https://example.org/a' }, skills: [skill] }] }));
  save('a');
  let runs = 0;
  const probe = createProbe(root, { remote: () => 'fixed', stage() {
    if (++runs === 1) save('b');
    return 'some-digest';
  } });
  try {
    await assert.rejects(probe.compare(market, plugin), /变化/);
    save('a');
    await probe.compare(market, plugin);
    assert.equal(runs, 2);
  } finally { probe.close(); }
});
