#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import {
  closeSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  symlinkSync,
  unlinkSync,
} from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

const FILE_KEY = 'agentforge-worktree-links.file';
const MAIN_KEY = 'agentforge-worktree-links.main';
const ROUTING_ENV = new Set([
  'GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE', 'GIT_NAMESPACE',
  'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_CEILING_DIRECTORIES',
]);

class AppError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const gitEnv = () => Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !ROUTING_ENV.has(name)),
);

function git(cwd, args, input) {
  const result = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: gitEnv(),
    input,
    stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'],
  });
  if (result.error) throw new AppError('GIT_FAILED', result.error.code ?? result.error.message);
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

function gitValue(cwd, args, code = 'GIT_FAILED') {
  const result = git(cwd, args);
  if (result.status !== 0) {
    throw new AppError(code, result.stderr.trim() || `git exited ${result.status}`);
  }
  return result.stdout.replace(/\n$/u, '');
}

function real(path, code) {
  try {
    return realpathSync(path);
  } catch (error) {
    throw new AppError(code, `${path}: ${error.code ?? error.message}`);
  }
}

function stat(path) {
  try {
    return lstatSync(path);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function within(root, path) {
  const rel = relative(root, path);
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

function repo(target) {
  const requested = real(resolve(target), 'NOT_REPO');
  const root = real(gitValue(requested, ['rev-parse', '--show-toplevel'], 'NOT_REPO'), 'NOT_REPO');
  const gitDir = real(resolve(root, gitValue(root, ['rev-parse', '--git-dir'], 'NOT_REPO')), 'NOT_REPO');
  const commonDir = real(
    resolve(root, gitValue(root, ['rev-parse', '--git-common-dir'], 'NOT_REPO')),
    'NOT_REPO',
  );
  return { root, commonDir, isMain: gitDir === commonDir };
}

function validPath(entry) {
  if (
    !entry || entry.includes('\0') || /[\r\n\\*?[\]]/u.test(entry) || isAbsolute(entry) ||
    /^[A-Za-z]:[\\/]/u.test(entry)
  ) return false;
  return entry.split('/').every((part) => part && part !== '.' && part !== '..');
}

function inspectSource(main, entry) {
  if (!validPath(entry)) return { code: 'INVALID_PATH' };
  const source = join(main.root, entry);
  const sourceStat = stat(source);
  if (sourceStat === null) return { code: 'SOURCE_MISSING' };
  if (sourceStat.isSymbolicLink()) return { code: 'SOURCE_SYMLINK' };
  if (!sourceStat.isFile()) return { code: 'SOURCE_NOT_FILE' };
  const sourceReal = real(source, 'SOURCE_MISSING');
  if (!within(main.root, sourceReal)) return { code: 'PATH_ESCAPE' };

  return { code: 'OK', source: sourceReal };
}

function pathPrefixes(entry) {
  const paths = [entry];
  for (let i = entry.indexOf('/'); i !== -1; i = entry.indexOf('/', i + 1)) {
    paths.push(entry.slice(0, i));
  }
  return paths;
}

function trackedFiles(root, entries, { includeDeleted = false } = {}) {
  if (!entries.length) return new Set();
  const ignoreCase = gitValue(root, ['config', '--bool', '--default=false', '--get', 'core.ignorecase']) === 'true';
  const normalize = name => ignoreCase ? name.toLowerCase() : name;
  const magic = ignoreCase ? ':(literal,icase)' : ':(literal)';
  const paths = [...new Set(entries.flatMap(pathPrefixes))].map(name => magic + name);
  let output = gitValue(root, ['ls-files', '-z', '--', ...paths]);
  // Staged deletions are absent from the index. Preserve the user's deletion.
  if (includeDeleted) {
    output += gitValue(root, ['diff', '--cached', '--no-renames',
      '--diff-filter=D', '--name-only', '-z', '--', ...paths]);
  }
  const tracked = new Set(output.split('\0').filter(Boolean).map(normalize));
  // A link cannot replace a tracked directory or sit below a tracked file.
  const occupied = new Set([...tracked].flatMap(pathPrefixes));
  return new Set(entries.filter(entry => {
    const path = normalize(entry);
    return occupied.has(path) || pathPrefixes(path).some(prefix => tracked.has(prefix));
  }));
}

function ignoredFiles(root, entries) {
  if (!entries.length) return new Set();
  // Prefix literal names so Git does not interpret a leading colon as pathspec magic.
  const input = entries.map(entry => `./${entry}\0`).join('');
  const ignored = git(root, ['check-ignore', '--no-index', '--stdin', '-z'], input);
  if (ignored.status !== 0 && ignored.status !== 1) {
    throw new AppError('GIT_FAILED', ignored.stderr.trim() || 'gitignore query failed');
  }
  return new Set(ignored.stdout.split('\0').filter(Boolean).map(path => path.replace(/^\.\//u, '')));
}

function inspectSources(main, entries) {
  const items = entries.map(entry => ({ entry, ...inspectSource(main, entry) }));
  const files = items.filter(item => item.code === 'OK').map(item => item.entry);
  const tracked = trackedFiles(main.root, files);
  const ignored = ignoredFiles(main.root, files);
  for (const item of items) {
    if (item.code !== 'OK') continue;
    if (tracked.has(item.entry)) item.code = 'TRACKED';
    else if (!ignored.has(item.entry)) item.code = 'NOT_IGNORED';
  }
  return items;
}

function readManifest(context, missingIsEmpty = false) {
  const files = git(context.root, ['config', '--local', '-z', '--get-all', FILE_KEY]);
  if (files.status === 1) {
    if (missingIsEmpty) {
      const main = git(context.root, ['config', '--local', '--get', MAIN_KEY]);
      if (main.status === 1) return null;
      if (main.status === 0) {
        throw new AppError('INVALID_MANIFEST', `${MAIN_KEY} exists without ${FILE_KEY}`);
      }
      throw new AppError('GIT_FAILED', main.stderr.trim() || `git exited ${main.status}`);
    }
    throw new AppError('NOT_CONFIGURED', `${FILE_KEY} is not configured`);
  }
  if (files.status !== 0) {
    throw new AppError('GIT_FAILED', files.stderr.trim() || `git exited ${files.status}`);
  }
  const entries = files.stdout.split('\0').filter(Boolean);
  if (entries.length === 0) throw new AppError('INVALID_MANIFEST', `${FILE_KEY} is empty`);
  const mainPath = gitValue(context.root, ['config', '--local', '--get', MAIN_KEY], 'INVALID_MAIN');
  if (!isAbsolute(mainPath)) throw new AppError('INVALID_MAIN', `${MAIN_KEY} must be absolute`);
  let main;
  try {
    main = repo(mainPath);
  } catch (error) {
    throw new AppError('INVALID_MAIN', `${mainPath}: ${error.message}`);
  }
  if (!main.isMain || main.commonDir !== context.commonDir) {
    throw new AppError('INVALID_MAIN', `${mainPath} is not this repository's main worktree`);
  }
  return { entries, main };
}

function writeManifest(context, entries) {
  const lockPath = join(context.commonDir, 'agentforge-worktree-links.lock');
  let lock;
  // ponytail: SIGKILL can leave this lock behind; add PID/stale-lock recovery if it occurs in practice.
  try {
    lock = openSync(lockPath, 'wx');
  } catch (error) {
    if (error.code === 'EEXIST') throw new AppError('INIT_BUSY', 'another init is running');
    throw new AppError('LOCK_FAILED', error.code ?? error.message);
  }

  try {
    for (const [index, entry] of entries.entries()) {
      gitValue(context.root, ['config', '--local', index === 0 ? '--replace-all' : '--add', FILE_KEY, entry]);
    }
    gitValue(context.root, ['config', '--local', '--replace-all', MAIN_KEY, context.root]);
  } finally {
    try {
      closeSync(lock);
    } finally {
      unlinkSync(lockPath);
    }
  }
}

function classifyDestination(destination, source) {
  const destinationStat = stat(destination);
  if (destinationStat === null) return 'MISSING';
  if (!destinationStat.isSymbolicLink()) return 'DIVERGED';
  const link = readlinkSync(destination);
  if (link === source) return 'OK';
  return stat(resolve(dirname(destination), link)) === null ? 'DANGLING' : 'MISTARGET';
}

function ensureParent(root, entry, create = false) {
  let current = root;
  for (const part of dirname(entry).split('/').filter((value) => value !== '.')) {
    current = join(current, part);
    let currentStat = stat(current);
    if (currentStat === null) {
      if (!create) return;
      try {
        mkdirSync(current);
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
      }
      currentStat = stat(current);
    }
    if (!currentStat?.isDirectory() || currentStat.isSymbolicLink()) {
      throw new AppError('PATH_ESCAPE', `${current} is not a real directory`);
    }
  }
  if (!within(root, real(current, 'PATH_ESCAPE'))) {
    throw new AppError('PATH_ESCAPE', `${current} escapes ${root}`);
  }
}

function safeDestinationState(root, entry, source) {
  ensureParent(root, entry);
  return classifyDestination(join(root, entry), source);
}

const report = (code, entry, detail = '') => process.stderr.write(
  `worktree-links: ${code}${entry ? ` ${entry}` : ''}${detail ? ` ${detail}` : ''}\n`,
);

function inspectLinks(context, { main, entries }) {
  const tracked = trackedFiles(context.root, entries.filter(validPath), { includeDeleted: true });
  const items = inspectSources(main, entries.filter(entry => !tracked.has(entry)));
  const destinations = [];
  for (const item of items) {
    if (item.code !== 'OK') continue;
    try {
      item.state = safeDestinationState(context.root, item.entry, item.source);
      if (item.state !== 'DIVERGED') destinations.push(item);
    } catch (error) {
      item.code = error.code === 'PATH_ESCAPE' ? 'PATH_ESCAPE' : 'CHECK_FAILED';
      item.detail = error.message;
    }
  }
  const ignored = ignoredFiles(context.root, destinations.map(item => item.entry));
  for (const item of destinations) {
    item.unignored = !ignored.has(item.entry);
  }
  return items;
}

function fixOne(context, { hook = false } = {}) {
  if (context.isMain) return 0;
  const configured = readManifest(context, hook);
  if (configured === null) return 0;
  let issues = 0;

  for (const { entry, source, code, state, detail, unignored } of inspectLinks(context, configured)) {
    if (code !== 'OK') {
      report(code, entry, detail);
      issues += 1;
      continue;
    }
    if (unignored) {
      report('UNIGNORED', entry);
      issues += 1;
      if (state === 'MISSING') continue;
    }
    const destination = join(context.root, entry);
    if (state === 'OK') continue;
    if (state !== 'MISSING') {
      report(state, entry);
      issues += 1;
      continue;
    }
    try {
      ensureParent(context.root, entry, true);
      const previousCwd = process.cwd();
      try {
        process.chdir(dirname(destination));
        const parent = real('.', 'PATH_ESCAPE');
        if (!within(context.root, parent)) {
          throw new AppError('PATH_ESCAPE', `${parent} escapes ${context.root}`);
        }
        const name = basename(destination);
        symlinkSync(source, name);
        const linkedParent = real('.', 'PATH_ESCAPE');
        if (!within(context.root, linkedParent)) {
          unlinkSync(name);
          throw new AppError('PATH_ESCAPE', `${linkedParent} escapes ${context.root}`);
        }
      } finally {
        process.chdir(previousCwd);
      }
    } catch (error) {
      if (
        error.code === 'EEXIST' &&
        safeDestinationState(context.root, entry, source) === 'OK'
      ) continue;
      report(error.code === 'PATH_ESCAPE' ? 'PATH_ESCAPE' : 'LINK_FAILED', entry, error.message);
      issues += 1;
    }
  }
  return issues === 0 ? 0 : 1;
}

function check(target, { verbose = false } = {}) {
  const context = repo(target);
  if (context.isMain) {
    process.stdout.write('当前是主工作区。请指定关联工作树路径，或在关联工作树中运行 check。\n');
    return 0;
  }
  const configured = readManifest(context);
  let findings = 0;
  for (const { entry, source, code, state, detail, unignored } of inspectLinks(context, configured)) {
    if (code === 'SOURCE_MISSING') {
      process.stdout.write(`SOURCE_MISSING ${entry}\n`);
      findings += 1;
      continue;
    }
    if (code !== 'OK') {
      report(code, entry, detail);
      findings += 1;
      continue;
    }
    if (unignored) {
      process.stdout.write(`UNIGNORED ${entry}\n`);
      findings += 1;
      if (state === 'OK' || state === 'MISSING') continue;
    }
    if (state === 'OK' && verbose) {
      process.stdout.write(`OK ${entry} -> ${source}\n`);
    } else if (state !== 'OK') {
      process.stdout.write(`${state} ${entry}\n`);
      findings += 1;
    }
  }
  return findings === 0 ? 0 : 1;
}

function init(target, entries) {
  const context = repo(target);
  if (!context.isMain) throw new AppError('MAIN_ONLY', 'init must run in the main worktree');
  if (!entries.length) {
    const files = readdirSync(context.root, { withFileTypes: true })
      .filter(file => file.isFile()).map(file => file.name).sort();
    const candidates = inspectSources(context, files).filter(item => item.code === 'OK');
    for (const { entry } of candidates) process.stdout.write(entry + '\n');
    if (!candidates.length) process.stdout.write('主工作区根目录没有可共享的文件。\n');
    return 0;
  }
  const failures = inspectSources(context, entries).filter(item => item.code !== 'OK');
  if (failures.length > 0) {
    for (const { code, entry } of failures) report(code, entry);
    return 1;
  }
  writeManifest(context, entries);
  return 0;
}

function worktreePaths(context) {
  return gitValue(context.root, ['worktree', 'list', '--porcelain', '-z'])
    .split('\0\0')
    .map((record) => record.split('\0')[0])
    .filter((line) => line.startsWith('worktree '))
    .map((line) => line.slice('worktree '.length));
}

function fixAll(target) {
  const context = repo(target);
  let issues = 0;
  for (const path of worktreePaths(context)) {
    let candidate;
    try {
      candidate = repo(path);
    } catch {
      continue;
    }
    if (candidate.commonDir !== context.commonDir) {
      report('FOREIGN_WORKTREE', path);
      issues = 1;
      continue;
    }
    if (!candidate.isMain && fixOne(candidate) !== 0) issues = 1;
  }
  return issues === 0 ? 0 : 1;
}

function payloadTarget() {
  let payload = {};
  try {
    if (!process.stdin.isTTY) payload = JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    payload = {};
  }
  return typeof payload?.cwd === 'string' && payload.cwd ? payload.cwd : null;
}

function usage() {
  process.stderr.write(
    'worktree-links: USAGE worktree-links.mjs init [file...] | fix [target] | fixall [target] | check [--verbose] [target]\n',
  );
  return 2;
}

const [command, ...args] = process.argv.slice(2);
const hookTarget = command === undefined ? payloadTarget() : null;

try {
  if (hookTarget) {
    try {
      process.exitCode = fixOne(repo(hookTarget), { hook: true });
    } catch (error) {
      if (error.code === 'NOT_REPO' || error.code === 'NOT_CONFIGURED') process.exitCode = 0;
      else throw error;
    }
  } else if (command === undefined) {
    process.exitCode = check(process.cwd());
  } else if (command === 'init') {
    process.exitCode = init(process.cwd(), args);
  } else if (command === 'fix' && args.length <= 1) {
    process.exitCode = fixOne(repo(args[0] ?? process.cwd()));
  } else if (command === 'fixall' && args.length <= 1) {
    process.exitCode = fixAll(args[0] ?? process.cwd());
  } else if (command === 'check') {
    const verbose = args[0] === '--verbose';
    const checkArgs = verbose ? args.slice(1) : args;
    process.exitCode = checkArgs.length <= 1
      ? check(checkArgs[0] ?? process.cwd(), { verbose })
      : usage();
  } else {
    process.exitCode = usage();
  }
} catch (error) {
  report(error.code ?? 'UNEXPECTED', '', error.message);
  process.exitCode = 1;
}
