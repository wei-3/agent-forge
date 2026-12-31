import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, mkdtempDisposableSync, readFileSync,
  readdirSync, readlinkSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';

const execute = promisify(execFile);
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const hash = value => createHash('sha256').update(value).digest('hex');
const canonical = value => JSON.stringify(value, (_, v) =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);

// Bump when the comparison rules change. The file name stays tied to the plugin.
const digestVersion = 6;
const ignoredRootFiles = new Set(['readme', 'readme.md', 'readme.rst', 'changelog.md', '.gitlab-ci.yml']);

export function digestTree(root, { source = false } = {}) {
  const digest = createHash('sha256');
  function walk(dir) {
    for (const name of readdirSync(join(root, dir)).sort()) {
      if (name === '.git' || name === '.DS_Store' || name === 'Thumbs.db') continue;
      const relative = join(dir, name);
      const path = join(root, relative);
      const file = lstatSync(path);
      if (file.isDirectory()) {
        walk(relative);
        continue;
      }
      if (!file.isFile() && !file.isSymbolicLink()) throw new Error('插件含特殊文件');
      if (!source && file.isFile()) {
        if (!dir && ignoredRootFiles.has(name.toLowerCase())) continue;
        if (dir === join('.github', 'workflows') && /\.ya?ml$/i.test(name)) continue;
      }
      const content = file.isSymbolicLink() ? readlinkSync(path)
        : relative === join('.codex-plugin', 'plugin.json') ? canonical(json(path)) : readFileSync(path);
      digest.update(JSON.stringify([relative, file.isSymbolicLink(), file.mode & 0o111, hash(content)]));
    }
  }
  walk('');
  return digest.digest('hex');
}

async function command(bin, args, env) {
  try {
    const { stdout } = await execute(bin, args, { encoding: 'utf8', timeout: 180000,
      maxBuffer: 16 * 1024 ** 2, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', ...env } });
    return stdout.trim();
  } catch (error) {
    throw new Error(bin + ' ' + args[0] + ' 执行失败，' + (error.code ?? error.status ?? '超时'));
  }
}

async function isolated(home, ...args) {
  const text = await command('codex', ['plugin', ...args], { CODEX_HOME: home });
  if (args.includes('--json')) return JSON.parse(text);
}

async function remote(url, ref) {
  if (!/^(https?:\/\/|ssh:\/\/|git@)/.test(url)) throw new Error('不支持的 Git 地址');
  const lines = (await command('git', ['ls-remote', '--exit-code', '--', url, ref, ref + '^{}'])).split('\n');
  const rows = lines.map(line => line.split('\t'));
  const hits = rows.filter(([, name]) => [ref, 'refs/heads/' + ref, 'refs/tags/' + ref].includes(name));
  if (hits.length !== 1) throw new Error('Git 引用缺失或有歧义');
  return rows.find(([, name]) => name === hits[0][1] + '^{}')?.[0] ?? hits[0][0];
}

function cachePath(home, plugin) {
  const { marketplaceName, name, version } = plugin;
  if (!version || !/^[\w+.-]+$/.test(version) || /^\.+$/.test(version)) throw new Error('插件版本无效');
  return join(home, 'plugins/cache', marketplaceName, name, version);
}

async function stage(root, plugin) {
  using scratch = mkdtempDisposableSync(join(tmpdir(), 'forge-candidate-'));
  await isolated(scratch.path, 'marketplace', 'add', root);
  await isolated(scratch.path, 'add', plugin.pluginId);
  const candidate = (await isolated(scratch.path, 'list', '--marketplace', plugin.marketplaceName, '--json')).installed.find(p => p.pluginId === plugin.pluginId);
  if (!candidate) throw new Error('临时环境没有发现候选插件');
  return digestTree(cachePath(scratch.path, candidate));
}

function concurrencyLimit(available) {
  const waiting = [];
  return async task => {
    if (available > 0) available--;
    else await new Promise(resolve => waiting.push(resolve));
    try {
      return await task();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else available++;
    }
  };
}

async function snapshot(market, scratch, lookup, download) {
  const { root, marketplaceSource: source } = market;
  if (source.sourceType === 'local') return root;
  const branch = await command('git', ['-C', root, 'rev-parse', '--abbrev-ref', 'HEAD']);
  // Detached checkouts stay on the configured revision.
  if (branch === 'HEAD') return root;
  const revision = await lookup(source.source, 'refs/heads/' + branch);
  if (revision === await command('git', ['-C', root, 'rev-parse', 'HEAD'])) return root;
  const temp = mkdtempDisposableSync(join(tmpdir(), 'forge-market-'));
  scratch.push(temp);
  await download(() => isolated(temp.path, 'marketplace', 'add', source.source, '--ref', branch));
  const current = (await isolated(temp.path, 'marketplace', 'list', '--json')).marketplaces.find(m => m.name === market.name);
  if (!current || await command('git', ['-C', current.root, 'rev-parse', 'HEAD']) !== revision) {
    throw new Error('无法确认远端市场快照');
  }
  return current.root;
}

function entryOf(root, plugin) {
  const entries = json(join(root, '.agents/plugins/marketplace.json')).plugins.filter(p => p.name === plugin.name);
  if (entries.length !== 1) throw new Error('市场条目缺失或重名');
  return entries[0];
}

function readDigest(path, key, id, warn) {
  const valid = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
  try {
    const saved = json(path);
    if (valid(saved?.key) && valid(saved.digest)) return saved.key === key ? saved.digest : null;
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    if (!(error instanceof SyntaxError)) throw error;
  }
  warn(`${id} 的摘要缓存损坏，将重新计算`);
  return null;
}

export function createProbe(home = process.env.CODEX_HOME || join(homedir(), '.codex'), deps = {}) {
  const roots = new Map();
  const expected = new Map();
  const scratch = [];
  const cache = deps.cache ?? join(home, 'cache/codex-plugin-updater');
  const query = concurrencyLimit(10);
  const download = concurrencyLimit(3);
  const lookup = (url, ref) => query(() => (deps.remote ?? remote)(url, ref));
  function fingerprint(root, entry) {
    const source = entry.source;
    if (source.source === 'local') {
      const path = resolve(root, source.path);
      if (!path.startsWith(resolve(root) + sep)) throw new Error('插件路径超出市场');
      // The marketplace may supply a manifest that the source directory lacks.
      return digestTree(path, { source: true });
    }
    if (!['git', 'url', 'git-subdir', 'github'].includes(source.source)) throw new Error('不支持的插件来源');
    const ref = source.ref ?? source.refName ?? 'HEAD';
    return source.sha ?? (/^[0-9a-f]{40}$/i.test(ref) ? ref :
      lookup(source.url ?? 'https://github.com/' + source.repo + '.git', ref));
  }

  async function currentKey(root, market, plugin) {
    const entry = entryOf(root, plugin);
    const revision = await fingerprint(root, entry);
    if (canonical(entryOf(root, plugin)) !== canonical(entry)) {
      throw new Error('读取期间市场条目有变化，请重试');
    }
    return hash(canonical([digestVersion, market.marketplaceSource, entry, revision]));
  }

  return {
    async compare(market, plugin) {
      if (!roots.has(market.name)) {
        roots.set(market.name, snapshot(market, scratch, lookup, download));
      }
      const root = await roots.get(market.name);
      const key = await currentKey(root, market, plugin);
      const path = join(cache, hash(plugin.pluginId) + '.json');
      let digest = readDigest(path, key, plugin.pluginId, deps.warn ?? console.warn);
      if (!digest) {
        digest = await download(() => (deps.stage ?? stage)(root, plugin));
        if (key !== await currentKey(root, market, plugin)) throw new Error('检查期间市场或上游有变化，请重试');
        mkdirSync(cache, { recursive: true });
        using temp = mkdtempDisposableSync(join(cache, '.write-'));
        const file = join(temp.path, 'digest.json');
        writeFileSync(file, JSON.stringify({ key, digest }), { mode: 0o600 });
        renameSync(file, path);
      }
      expected.set(plugin.pluginId, { digest, key, path });
      const installed = cachePath(home, plugin);
      // A missing installation requires separate repair, not a routine update.
      return existsSync(installed) ? digestTree(installed) !== digest : null;
    },
    invalidate(id) {
      const { path, key, digest } = expected.get(id);
      if (readDigest(path, key, id, deps.warn ?? console.warn) === digest) {
        rmSync(path, { force: true });
      }
    },
    async verify(market, plugin, installed) {
      const { key, digest } = expected.get(plugin.pluginId);
      if (installed) {
        if (digestTree(cachePath(home, plugin)) !== digest) throw new Error('安装内容与候选不一致，请重新检查');
      } else {
        if (key !== await currentKey(market.root, market, plugin)) {
          throw new Error('市场或上游已变化，请重新检查');
        }
      }
    },
    close() {
      for (const dir of scratch) dir.remove();
    },
  };
}
