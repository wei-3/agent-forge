import { resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

const reserved = new Set([
  'openai-curated', 'openai-api-curated', 'openai-curated-remote', 'created-by-me-remote',
  'workspace-directory', 'workspace-shared-with-me', 'workspace-shared-with-me-private',
  'workspace-shared-with-me-unlisted',
]);

function managed(name, source) {
  if (reserved.has(name)) return true;
  if (source?.sourceType !== 'local' || !source.source) return false;
  const path = resolve(source.source).split(sep).join('/');
  if (name === 'openai-primary-runtime') {
    return path.endsWith('/codex-runtimes/codex-primary-runtime/plugins/openai-primary-runtime');
  }
  return ['openai-bundled', 'openai-bundled-alpha'].includes(name)
    && path.endsWith('/.tmp/bundled-marketplaces/' + name);
}

export function sameSource(a, b) {
  return a.sourceType === b.sourceType && a.source === b.source;
}

const safe = /^[a-zA-Z0-9_][a-zA-Z0-9._-]*$/;

function supported(name, source) {
  return safe.test(name) && source?.source && ['git', 'local'].includes(source.sourceType);
}

function classify(marketplaces, installed) {
  const entries = [];
  const skipped = [];
  for (const plugin of installed) {
    const { marketplaceName: name, marketplaceSource: source, pluginId: id } = plugin;
    if (!plugin.enabled || managed(name, source)) continue;
    if (!supported(name, source) || !safe.test(plugin.name) || id !== plugin.name + '@' + name) {
      skipped.push(id);
      continue;
    }
    const matches = marketplaces.filter(m => m.name === name);
    if (!matches.length && source.sourceType === 'local') {
      matches.push({ name, root: source.source, marketplaceSource: source });
    }
    if (matches.length !== 1 || !matches[0].marketplaceSource ||
        !sameSource(matches[0].marketplaceSource, source) || plugin.installPolicy === 'NOT_AVAILABLE') {
      skipped.push(id);
      continue;
    }
    entries.push({ market: matches[0], plugin, id });
  }
  return { entries, skipped };
}

async function listPlugins(run, ...scope) {
  const { installed, available = [] } = await run('list', ...scope, '--json', '--available');
  return installed.concat(available.filter(p => p.installed === false));
}

async function globalList(run) {
  try {
    return { installed: await listPlugins(run) };
  } catch (error) {
    return { error };
  }
}

export async function inventory(run, { scopes, includeImplicit = false, startChecks }) {
  const { marketplaces } = await run('marketplace', 'list', '--json');
  const global = includeImplicit && !scopes ? globalList(run) : null;
  const names = scopes ?? new Set(marketplaces.filter(({ name, marketplaceSource: source }) =>
    supported(name, source) && !managed(name, source)).map(m => m.name));
  const errors = {};
  const installed = [];
  for (const name of names) {
    try {
      const list = await listPlugins(run, '--marketplace', name);
      installed.push(...list.filter(p => p.marketplaceName === name));
    } catch (error) {
      errors['@' + name] = error.message;
    }
  }
  const result = { ...classify(marketplaces, installed), errors, fallback: false };
  if (!global) return result;

  // Only unfiltered previews can start before name disambiguation is complete.
  const [discovery] = await Promise.all([global, startChecks?.(result.entries)]);
  if (discovery.error) {
    if (discovery.error.code !== 'ETIMEDOUT') throw discovery.error;
    result.fallback = true;
  } else {
    const implicit = classify(marketplaces, discovery.installed.filter(p => !names.has(p.marketplaceName)));
    result.entries.push(...implicit.entries);
    result.skipped.push(...implicit.skipped);
  }
  return result;
}

export function parseSelection(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: {
    apply: { type: 'boolean' }, 'dry-run': { type: 'boolean' },
    'include-implicit': { type: 'boolean' },
    marketplace: { type: 'string' }, exclude: { type: 'string', multiple: true },
  } });
  if (values.apply && (!positionals.length || values['dry-run'])) {
    throw new Error('--apply 需要明确指定插件，不能与 --dry-run 同用');
  }
  const qualified = positionals.length > 0 && positionals.every(name => name.includes('@'));
  const scopes = values.marketplace !== undefined ? new Set([values.marketplace])
    : qualified ? new Set(positionals.map(name => name.split('@')[1])) : null;
  for (const name of scopes ?? []) {
    if (!safe.test(name) || reserved.has(name)) throw new Error('无法检查该市场');
  }
  return { values, positionals, scopes };
}

export function select({ values, positionals, scopes }, { entries, fallback, errors }) {
  if (values.apply && !scopes && (fallback || Object.keys(errors).length)) {
    throw new Error('市场列表不完整，请使用完整的 插件@市场 标识或 --marketplace');
  }
  if (values.marketplace !== undefined && !entries.length) {
    if (errors['@' + values.marketplace]) return { apply: values.apply, chosen: new Set() };
    throw new Error('该市场没有可检查的插件');
  }
  function match(name, unique) {
    const hits = entries.filter(e => e.id === name || e.plugin.name === name);
    if (!hits.length && name.includes('@') && errors[name.slice(name.indexOf('@'))]) return [];
    if (!hits.length) throw new Error('找不到已启用且来源明确的插件 ' + name);
    if (unique && hits.length > 1) throw new Error('同名插件，请指定 ' + hits.map(e => e.id).join(', '));
    return hits;
  }
  const chosen = new Set(positionals.length ? positionals.flatMap(s => match(s, true)) : entries);
  for (const excluded of values.exclude ?? []) {
    for (const entry of match(excluded, false)) chosen.delete(entry);
  }
  return { apply: values.apply, chosen };
}
