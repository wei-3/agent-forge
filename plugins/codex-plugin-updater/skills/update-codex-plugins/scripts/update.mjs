import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import { createProbe } from './probe.mjs';
import { inventory, parseSelection, sameSource, select } from './selection.mjs';

const execute = promisify(execFile);

async function codex(...args) {
  try {
    const { stdout } = await execute('codex', ['plugin', ...args], {
      encoding: 'utf8', timeout: args[0] === 'list' ? 8000 : 180000,
      killSignal: 'SIGKILL', maxBuffer: 16 * 1024 ** 2,
    });
    if (args.includes('--json')) return JSON.parse(stdout);
  } catch (error) {
    if (error.killed && error.signal === 'SIGKILL') {
      throw Object.assign(new Error('Codex 查询或操作超时'), { code: 'ETIMEDOUT' });
    }
    throw error;
  }
}

async function recheck(run, entry) {
  const { entries, errors } = await inventory(run, { scopes: new Set([entry.market.name]) });
  if (errors['@' + entry.market.name]) throw new Error(errors['@' + entry.market.name]);
  const current = entries.filter(e => e.id === entry.id);
  if (current.length !== 1 || !current[0].plugin.installed ||
      !sameSource(current[0].market.marketplaceSource, entry.market.marketplaceSource)) {
    throw new Error('插件已禁用、移除或市场来源变化');
  }
  return current[0];
}

async function compareAll(chosen, probe, results) {
  const pending = [...chosen].filter(entry => !results.has(entry));
  // The probe limits Git queries and candidate downloads independently.
  await Promise.all(pending.map(async entry => {
    try {
      const changed = entry.plugin.installed ? await probe.compare(entry.market, entry.plugin) : null;
      results.set(entry, { changed });
    } catch (error) {
      results.set(entry, { error });
    }
  }));
}

export async function update(args, run = codex, probe = createProbe()) {
  const options = parseSelection(args);
  const checks = new Map();
  const upgrades = new Map();
  try {
    const previewAll = !options.positionals.length && !options.values.exclude;
    const listing = await inventory(run, {
      scopes: options.scopes,
      includeImplicit: options.values['include-implicit'],
      startChecks: previewAll ? entries => compareAll(entries, probe, checks) : undefined,
    });
    const { skipped, fallback, errors } = listing;
    const { apply, chosen } = select(options, listing);
    const result = { targets: [], needsRepair: [], unchanged: [], updated: [], skipped, fallback, failed: Object.keys(errors), errors };
    await compareAll(chosen, probe, checks);
    for (const entry of chosen) {
      const { id, market } = entry;
      try {
        const check = checks.get(entry);
        if (check.error) throw check.error;
        if (check.changed === null) {
          result.needsRepair.push(id);
          continue;
        }
        if (!check.changed) {
          result.unchanged.push(id);
          continue;
        }
        result.targets.push(id);
        if (!apply) continue;
        if (market.marketplaceSource.sourceType === 'git') {
          if (!upgrades.has(market.name)) {
            upgrades.set(market.name, false);
            await run('marketplace', 'upgrade', market.name);
            upgrades.set(market.name, true);
          }
          if (!upgrades.get(market.name)) throw new Error('市场刷新失败');
        }
        await probe.verify(market, entry.plugin, false);
        await recheck(run, entry);
        await run('add', id);
        try {
          const installed = await recheck(run, entry);
          await probe.verify(installed.market, installed.plugin, true);
        } catch (error) {
          probe.invalidate(id);
          throw error;
        }
        result.updated.push(id);
      } catch (error) {
        result.failed.push(id);
        result.errors[id] = error.message;
      }
    }
    return result;
  } finally {
    probe.close?.();
  }
}


if (import.meta.main) {
  try {
    const result = await update(process.argv.slice(2));
    console.log(JSON.stringify(result, null, 2));
    if (result.failed.length) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
