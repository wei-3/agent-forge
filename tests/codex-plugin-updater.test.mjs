import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempDisposableSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createProbe } from '../plugins/codex-plugin-updater/skills/update-codex-plugins/scripts/probe.mjs';
import { update } from '../plugins/codex-plugin-updater/skills/update-codex-plugins/scripts/update.mjs';

const probe = { compare: () => true, verify: () => {} };

function fixture(type = 'git') {
  const calls = [];
  const source = { sourceType: type, source: 'test' };
  const installed = ['a', 'b', 'disabled'].map(name => ({
    name, pluginId: name + '@agent-forge', marketplaceName: 'agent-forge',
    installed: true, enabled: name !== 'disabled', marketplaceSource: source,
  }));
  function run(...args) {
    calls.push(args.join(' '));
    if (args[0] === 'list') return { installed };
    if (args[1] === 'list') return { marketplaces: [{ name: 'agent-forge', marketplaceSource: source }] };
  }
  return { calls, installed, run };
}

test('preview is read-only and ignores disabled entries', async () => {
  const { calls, run } = fixture();
  assert.deepEqual((await update([], run, probe)).targets, ['a@agent-forge', 'b@agent-forge']);
  assert.ok(calls.every(call => call.includes('list')));
  assert.ok(!calls.some(c => c.startsWith('list --json')));
});

test('enabled but missing installations are reported separately and never auto-installed', async () => {
  const { installed, run, calls } = fixture('local');
  const missing = { ...installed.shift(), installed: false };
  const cli = (...args) => {
    const response = run(...args);
    if (args.includes('--available')) response.available = [missing, { ...missing, name: 'other',
      pluginId: 'other@agent-forge', enabled: false }];
    return response;
  };
  const preview = await update(['--dry-run'], cli, probe);
  assert.deepEqual(preview.needsRepair, ['a@agent-forge']);
  assert.deepEqual(preview.targets, ['b@agent-forge']);
  assert.deepEqual((await update(['--exclude', 'a'], cli, probe)).needsRepair, []);
  const apply = await update(['--apply', 'a@agent-forge'], cli, probe);
  assert.deepEqual(apply.needsRepair, ['a@agent-forge']);
  assert.ok(calls.every(c => c.includes('list')));
});

test('ordinary checks and updates do not request the global catalog', async () => {
  for (const args of [['--dry-run'], ['a'], ['--exclude', 'b'], ['--apply', 'a']]) {
    const { cli, calls } = disconnected();
    const result = await update(args, cli, probe);
    assert.equal(result.fallback, false);
    assert.ok(!calls.some(c => c.startsWith('list --json')));
    assert.ok(result.targets.includes('a@agent-forge'));
  }
});

test('implicit discovery respects explicit scope and rejects ambiguous short names', async () => {
  const { run, installed, calls } = fixture('local');
  const implicit = { ...installed[0], marketplaceName: 'extra', pluginId: 'a@extra',
    marketplaceSource: { sourceType: 'local', source: '/extra' } };
  installed.push(implicit);
  const scoped = await update(['--include-implicit', '--marketplace', 'agent-forge'], run, probe);
  assert.deepEqual(scoped.targets, ['a@agent-forge', 'b@agent-forge']);
  assert.ok(!calls.some(c => c.startsWith('list --json')));
  await assert.rejects(update(['--include-implicit', '--apply', 'a'], run, probe), /同名/);
  assert.equal(calls.filter(c => c === 'list --json --available').length, 1);
  assert.ok(!calls.some(c => c.startsWith('add')));
});

test('invalid selections fail before upgrade', async () => {
  for (const args of [[], ['a', 'disabled'], ['missing'], ['--oops']]) {
    const { calls, run } = fixture();
    await assert.rejects(() => update(['--apply', ...args], run, probe));
    assert.ok(calls.every(call => call.includes('list')));
  }
});

test('git upgrades once, local never upgrades, only selected plugins refresh', async () => {
  for (const type of ['git', 'local']) {
    const { calls, run } = fixture(type);
    await update(['--apply', 'b', 'b'], run, probe);
    assert.deepEqual(calls.filter(call => !call.includes('list')),
      [...(type === 'git' ? ['marketplace upgrade agent-forge'] : []), 'add b@agent-forge']);
  }
});

test('recheck after upgrade prevents enabling a disabled plugin', async () => {
  const { calls, installed, run } = fixture();
  const result = await update(['--apply', 'a'], (...args) => {
    if (args[1] === 'upgrade') installed[0].enabled = false;
    return run(...args);
  }, probe);
  assert.deepEqual(result.failed, ['a@agent-forge']);
  assert.ok(!calls.some(call => call.startsWith('add')));
});

test('disabling during upstream verification prevents the subsequent add', async () => {
  const { calls, installed, run } = fixture('local');
  const result = await update(['--apply', 'a'], run, {
    ...probe, async verify() { installed[0].enabled = false; },
  });
  assert.deepEqual(result.failed, ['a@agent-forge']);
  assert.ok(!calls.includes('add a@agent-forge'));
});

test('partial failures preserve successful results', async () => {
  const { run } = fixture();
  const result = await update(['--apply', 'a', 'b'], (...args) => {
    if (args[1] === 'a@agent-forge') throw new Error('offline');
    return run(...args);
  }, probe);
  assert.deepEqual(result.failed, ['a@agent-forge']);
  assert.deepEqual(result.updated, ['b@agent-forge']);
});

test('discovers user markets, skips managed and disabled plugins, handles duplicate names', async () => {
  const { run, installed } = fixture('local');
  const { marketplaces } = run('marketplace', 'list');
  for (const name of ['team', 'openai-curated', 'openai-primary-runtime', 'openai-bundled']) {
    const source = { sourceType: 'local', source: name === 'openai-primary-runtime'
      ? '/x/codex-runtimes/codex-primary-runtime/plugins/openai-primary-runtime' : '/x/' + name };
    marketplaces.push({ name, marketplaceSource: source });
    installed.push({ ...installed[0], marketplaceName: name, marketplaceSource: source, pluginId: 'a@' + name });
  }
  const cli = (...args) => args[0] === 'marketplace' ? { marketplaces } : run(...args);
  assert.deepEqual((await update([], cli, probe)).targets,
    ['a@agent-forge', 'b@agent-forge', 'a@team', 'a@openai-bundled']);
  await assert.rejects(() => update(['a'], cli, probe), /同名/);
  assert.deepEqual((await update(['--marketplace', 'team', 'a'], cli, probe)).targets, ['a@team']);
  assert.deepEqual((await update(['--exclude', 'a'], cli, probe)).targets, ['b@agent-forge']);
  await assert.rejects(() => update(['--exclude', 'typo'], cli, probe));
});

test('unchanged and failed checks never install, including on explicit apply', async () => {
  const { run, calls } = fixture();
  const check = { ...probe, compare(m, p) {
    if (p.name === 'a') throw new Error('offline');
    return false;
  }};
  const result = await update(['--apply', 'a', 'b'], run, check);
  assert.deepEqual(result.failed, ['a@agent-forge']);
  assert.deepEqual(result.unchanged, ['b@agent-forge']);
  assert.ok(calls.every(call => call.includes('list')));
});

test('untrusted source mismatch and duplicate market names fail closed', async () => {
  const { run, installed } = fixture();
  installed[0].marketplaceSource = { sourceType: 'git', source: 'other' };
  await assert.rejects(() => update(['--apply', 'a'], run, probe));
  await assert.rejects(() => update(['--apply', 'b'], (...args) => {
    const result = run(...args);
    if (result.marketplaces) result.marketplaces.push(result.marketplaces[0]);
    return result;
  }, probe));
});

test('global timeout falls back to user markets and reports failed markets', async () => {
  const { run, installed } = fixture();
  const { marketplaces } = run('marketplace', 'list');
  for (const name of ['offline', 'openai-curated']) marketplaces.push({ ...marketplaces[0], name });
  const scoped = [];
  const result = await update(['--dry-run', '--include-implicit'], (...args) => {
    if (args[0] === 'marketplace') return { marketplaces };
    if (args[1] === '--json') throw Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' });
    scoped.push(args[2]);
    if (args[2] === 'offline') throw new Error('offline');
    return { installed };
  }, probe);
  assert.deepEqual(scoped, ['agent-forge', 'offline']);
  assert.deepEqual(result.targets, ['a@agent-forge', 'b@agent-forge']);
  assert.equal(result.fallback, true);
  assert.deepEqual(result.failed, ['@offline']);
});

test('concurrent comparisons preserve order and isolate failures', async () => {
  const { run, installed } = fixture();
  for (const name of ['c', 'd', 'e', 'f']) {
    installed.push({ ...installed[0], name, pluginId: name + '@agent-forge' });
  }
  let active = 0;
  let peak = 0;
  const result = await update([], run, {
    async compare(market, plugin) {
      peak = Math.max(peak, ++active);
      await new Promise(resolve => setTimeout(resolve, plugin.name === 'a' ? 30 : 5));
      active--;
      if (plugin.name === 'c') throw new Error('offline');
      return true;
    },
  });
  assert.ok(peak > 1);
  assert.equal(active, 0);
  assert.deepEqual(result.targets, ['a', 'b', 'd', 'e', 'f'].map(name => name + '@agent-forge'));
  assert.deepEqual(result.failed, ['c@agent-forge']);
});

test('upstream checks and downloads have independent limits and release slots on failure', async () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'forge-limits-'));
  const { installed } = fixture('local');
  const market = { name: 'agent-forge', root: temp.path, marketplaceSource: installed[0].marketplaceSource };
  const plugins = Array.from({ length: 24 }, (_, i) => ({
    ...installed[0], name: 'p' + i, pluginId: 'p' + i + '@agent-forge', version: 'local',
    source: { source: 'url', url: 'https://example.org/p' + i + '.git' },
  }));
  mkdirSync(join(temp.path, '.agents/plugins'), { recursive: true });
  writeFileSync(join(temp.path, '.agents/plugins/marketplace.json'), JSON.stringify({ plugins }));
  const run = command => command === 'list' ? { installed: plugins } : { marketplaces: [market] };
  for (const plugin of plugins) {
    mkdirSync(join(temp.path, 'plugins/cache/agent-forge', plugin.name, 'local'), { recursive: true });
  }
  const active = { remote: 0, stage: 0 };
  const peak = { ...active };
  const started = new Set();
  let startedBeforeFirstDownload;
  async function track(kind) {
    peak[kind] = Math.max(peak[kind], ++active[kind]);
    await new Promise(resolve => setImmediate(resolve));
    active[kind]--;
  }
  const check = createProbe(temp.path, {
    async remote(url) {
      started.add(url);
      await track('remote');
      if (url.endsWith('/p0.git')) throw new Error('offline');
      return 'stable';
    },
    async stage(root, plugin) {
      await track('stage');
      startedBeforeFirstDownload ??= started.size;
      if (plugin.name === 'p1') throw new Error('download failed');
      return 'digest';
    },
  });
  const result = await update(['--dry-run'], run, check);
  assert.deepEqual(peak, { remote: 10, stage: 3 });
  assert.ok(startedBeforeFirstDownload > 10);
  assert.deepEqual(active, { remote: 0, stage: 0 });
  assert.deepEqual(result.failed, ['p0@agent-forge', 'p1@agent-forge']);
  assert.deepEqual(result.targets, plugins.slice(2).map(p => p.pluginId));
});

function disconnected(offline = false) {
  const { run, calls } = fixture('local');
  const { marketplaces } = run('marketplace', 'list');
  if (offline) marketplaces.push({ ...marketplaces[0], name: 'down' });
  return { calls, cli(...args) {
    const response = run(...args);
    if (args[0] === 'marketplace') return { marketplaces };
    if (args[1] === '--json') throw Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' });
    if (args[2] === 'down') throw new Error('offline');
    return response;
  } };
}

test('incomplete discovery never authorizes a bare name', async () => {
  const { cli, calls } = disconnected();
  await assert.rejects(update(['--include-implicit', '--apply', 'a'], cli, probe), /完整/);
  assert.ok(!calls.some(c => c.startsWith('add')));
  assert.deepEqual((await update(['--apply', '--marketplace', 'agent-forge', 'a'], cli, probe)).updated,
    ['a@agent-forge']);
});

test('explicit scope skips global and unrelated markets, offline scope reports its failure', async () => {
  const { cli, calls } = disconnected(true);
  const result = await update(['--marketplace', 'agent-forge'], cli, probe);
  assert.deepEqual(calls.filter(c => c.startsWith('list')), ['list --marketplace agent-forge --json --available']);
  assert.deepEqual(result.failed, []);
  const down = await update(['--marketplace', 'down'], cli, probe);
  assert.equal(down.errors['@down'], 'offline');
});

test('qualified targets survive another market outage, typos still stop writes', async () => {
  const { cli, calls } = disconnected(true);
  const result = await update(['--apply', 'a@agent-forge', 'a@down'], cli, probe);
  assert.deepEqual(result.updated, ['a@agent-forge']);
  assert.deepEqual(result.failed, ['@down']);
  assert.ok(!calls.some(c => c.startsWith('list --json')));
  await assert.rejects(update(['--apply', 'b@agent-forge', 'typo@agent-forge'], cli, probe));
  assert.ok(!calls.includes('add b@agent-forge'));
});

test('registered checks run while global discovery finds implicit markets', async () => {
  const { run, installed } = fixture('local');
  const implicit = { ...installed[0], marketplaceName: 'extra', pluginId: 'a@extra',
    marketplaceSource: { sourceType: 'local', source: '/extra' } };
  const pending = Promise.withResolvers();
  let overlap = false;
  const task = update(['--include-implicit'], (...args) => args[1] === '--json' ? pending.promise : run(...args), {
    compare() { overlap = true; return true; },
  });
  await new Promise(resolve => setImmediate(resolve));
  pending.resolve({ installed: [...installed, implicit] });
  const result = await task;
  assert.equal(overlap, true);
  assert.deepEqual(result.targets, ['a@agent-forge', 'b@agent-forge', 'a@extra']);
});
