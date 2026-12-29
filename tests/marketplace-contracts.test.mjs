import test from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MARKETPLACE_PATH = join(REPO_ROOT, '.agents/plugins/marketplace.json');
const README_PATH = join(REPO_ROOT, 'README.md');
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HTTPS_GIT_URL = /^https:\/\/github\.com\/[^/]+\/[^/]+\.git$/;
const GITHUB_REPOSITORY_URL = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/?$/;
const GITHUB_REPOSITORY_SLUG = /^[^/]+\/[^/]+$/;
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const INSTALLATION_POLICIES = new Set([
  'NOT_AVAILABLE',
  'AVAILABLE',
  'INSTALLED_BY_DEFAULT',
]);
const AUTHENTICATION_POLICIES = new Set(['ON_INSTALL', 'ON_USE']);
// Freeze local manifests to the fields accepted by the bundled plugin validator.
const LOCAL_MANIFEST_FIELDS = new Set([
  'id',
  'name',
  'version',
  'description',
  'skills',
  'apps',
  'mcpServers',
  'interface',
  'author',
  'homepage',
  'repository',
  'license',
  'keywords',
]);
const THIRD_PARTY_PLUGINS = {
  'taste-skill': {
    source: {
      source: 'url',
      url: 'https://github.com/Leonxlnx/taste-skill.git',
    },
    authentication: 'ON_INSTALL',
    category: 'Design',
  },
  'agent-browser': {
    source: {
      source: 'url',
      url: 'https://github.com/vercel-labs/agent-browser.git',
    },
    authentication: 'ON_INSTALL',
    category: 'Developer Tools',
  },
  humanizer: {
    source: {
      source: 'url',
      url: 'https://github.com/blader/humanizer.git',
    },
    authentication: 'ON_INSTALL',
    category: 'Productivity',
  },
  'show-me': {
    source: {
      source: 'git-subdir',
      url: 'https://github.com/humanlayer/skills.git',
      path: './plugins/show-me/skills',
    },
    authentication: 'ON_INSTALL',
    category: 'Productivity',
  },
  'mattpocock-skills': {
    source: {
      source: 'git-subdir',
      url: 'https://github.com/mattpocock/skills.git',
      path: './skills',
    },
    authentication: 'ON_INSTALL',
    category: 'Developer Tools',
  },
  waza: {
    source: {
      source: 'git-subdir',
      url: 'https://github.com/tw93/Waza.git',
      path: './plugins/waza',
    },
    authentication: 'ON_INSTALL',
    category: 'Developer Tools',
  },
  obsidian: {
    source: {
      source: 'git-subdir',
      url: 'https://github.com/obsidianmd/obsidian-skills.git',
      path: './plugins/obsidian',
    },
    authentication: 'ON_INSTALL',
    category: 'Productivity',
  },
  twg: {
    source: {
      source: 'url',
      url: 'https://github.com/atlassian/twg-cli.git',
    },
    authentication: 'ON_INSTALL',
    category: 'Productivity',
  },
  context7: {
    source: {
      source: 'git-subdir',
      url: 'https://github.com/upstash/context7.git',
      path: './plugins/codex/context7',
    },
    authentication: 'ON_USE',
    category: 'Developer Tools',
  },
  superpowers: {
    source: {
      source: 'url',
      url: 'https://github.com/obra/superpowers.git',
    },
    authentication: 'ON_INSTALL',
    category: 'Developer Tools',
  },
  postman: {
    source: {
      source: 'git-subdir',
      url: 'https://github.com/postmanlabs/postman-plugin.git',
      path: './skills',
    },
    authentication: 'ON_INSTALL',
    category: 'Developer Tools',
  },
  ponytail: {
    source: {
      source: 'url',
      url: 'https://github.com/DietrichGebert/ponytail.git',
    },
    authentication: 'ON_INSTALL',
    category: 'Productivity',
  },
  lark: {
    source: {
      source: 'url',
      url: 'https://github.com/larksuite/cli.git',
    },
    authentication: 'ON_INSTALL',
    category: 'Productivity',
  },
};
const APPROVED_REMOTE_URLS = new Set(
  Object.values(THIRD_PARTY_PLUGINS).map((plugin) => plugin.source.url),
);

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function normalizeLineEndings(contents) {
  return contents.replace(/\r\n?/gu, '\n');
}

function normalizeGitHubRepository(value, label) {
  const match = GITHUB_REPOSITORY_URL.exec(value.trim());
  assert.ok(match, `${label} must be an HTTPS GitHub repository URL`);
  return `${match[1]}/${match[2].replace(/\.git$/u, '')}`.toLowerCase();
}

function parseFlatYaml(contents, label) {
  const result = {};

  for (const [index, line] of normalizeLineEndings(contents).split('\n').entries()) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;

    const match = /^([a-z][a-z0-9_-]*):(.*)$/u.exec(line);
    assert.ok(match, `${label} line ${index + 1} must be a flat YAML key/value`);

    const [, key, rawValue] = match;
    assert.equal(result[key], undefined, `${label} field ${key} must be unique`);
    const scalar = rawValue.trimStart();
    if (scalar.startsWith('"')) {
      const quoted = /^("(?:[^"\\]|\\.)*")(?:\s+#.*)?$/u.exec(scalar);
      assert.ok(quoted, `${label} line ${index + 1} has an invalid quoted string`);
      try {
        result[key] = JSON.parse(quoted[1]);
      } catch {
        assert.fail(`${label} line ${index + 1} has an invalid quoted string`);
      }
      continue;
    }
    if (scalar.startsWith("'")) {
      const quoted = /^'((?:[^']|'')*)'(?:\s+#.*)?$/u.exec(scalar);
      assert.ok(quoted, `${label} line ${index + 1} has an invalid quoted string`);
      result[key] = quoted[1].replaceAll("''", "'");
      continue;
    }

    const value = scalar.replace(/(?:^|\s+)#.*$/u, '').trim();
    assert.ok(
      value && !/^(?:null|~|true|false)$/iu.test(value),
      `${label} line ${index + 1} must contain a string value`,
    );
    result[key] = value;
  }

  return result;
}

function assertSafeGitSubdirPath(path, label) {
  assert.ok(
    isNonEmptyString(path) &&
      path.startsWith('./') &&
      !path.includes('\\') &&
      !path.split('/').includes('..'),
    `${label} git-subdir path must be a safe relative path`,
  );
}

function assertMcpServerMap(servers, label) {
  assert.ok(
    servers !== null && typeof servers === 'object' && !Array.isArray(servers),
    `${label} must be an object`,
  );
  for (const [name, server] of Object.entries(servers)) {
    assert.ok(isNonEmptyString(name), `${label} names must be non-empty`);
    assert.ok(
      server !== null && typeof server === 'object' && !Array.isArray(server),
      `${label} server ${name} must be an object`,
    );
    assert.ok(
      isNonEmptyString(server.command) || isNonEmptyString(server.url),
      `${label} server ${name} must define command or url`,
    );
    if (server.args !== undefined) {
      assert.ok(
        Array.isArray(server.args) && server.args.every(isNonEmptyString),
        `${label} server ${name} args must be strings`,
      );
    }
  }
}

function validateManifestComponents(pluginRoot, manifest, label) {
  for (const field of Object.keys(manifest)) {
    assert.ok(LOCAL_MANIFEST_FIELDS.has(field), `${label} has unsupported field ${field}`);
  }

  const normalizeContractPath = (field, expected) => {
    const value = manifest[field];
    assert.ok(isNonEmptyString(value), `${label} ${field} must be a relative path`);
    assert.ok(!value.includes('\\'), `${label} ${field} must use POSIX path separators`);
    const normalized = value.replace(/^\.\//u, '').replace(/\/+$/u, '');
    assert.equal(normalized, expected, `${label} ${field} must resolve to ${expected}`);
    return resolve(pluginRoot, value);
  };

  const skillsRoot = normalizeContractPath('skills', 'skills');
  assert.ok(
    existsSync(skillsRoot) && statSync(skillsRoot).isDirectory(),
    `${label} skills directory does not exist`,
  );

  for (const [field, expected] of [
    ['apps', '.app.json'],
    ['mcpServers', '.mcp.json'],
  ]) {
    const component = manifest[field];
    if (component === undefined) {
      continue;
    }
    if (field === 'mcpServers' && typeof component === 'object') {
      assertMcpServerMap(component, `${label} mcpServers`);
      continue;
    }
    const companionPath = normalizeContractPath(field, expected);
    assert.ok(
      existsSync(companionPath) && statSync(companionPath).isFile(),
      `${label} ${field} companion file is missing`,
    );
    const companion = readJson(companionPath);
    assert.ok(
      companion && typeof companion === 'object' && !Array.isArray(companion),
      `${label} ${field} companion must contain a JSON object`,
    );
    if (field === 'mcpServers') {
      assertMcpServerMap(companion.mcpServers, `${label} .mcp.json mcpServers`);
    }
  }

  return skillsRoot;
}

function parseSkillFrontmatter(contents, label) {
  const frontmatterMatch = /^---\n([\s\S]*?)\n---(?:\n|$)/u.exec(normalizeLineEndings(contents));
  assert.ok(frontmatterMatch, `${label} has invalid frontmatter`);
  return parseFlatYaml(frontmatterMatch[1], label);
}

function parseAgentInterface(contents, label) {
  const interfaceMatch = /^interface:\n((?: {2}.+(?:\n|$))+)\s*$/u.exec(
    normalizeLineEndings(contents),
  );
  assert.ok(interfaceMatch, `${label} has invalid agent metadata`);
  return parseFlatYaml(interfaceMatch[1].replace(/^ {2}/gmu, ''), `${label} agent interface`);
}

function validateLocalPluginSkills(pluginRoot, manifest, pluginName) {
  const skillsRoot = validateManifestComponents(pluginRoot, manifest, pluginName);

  for (const entry of readdirSync(skillsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;

    const label = `${pluginName}/${entry.name}`;
    const skillRoot = join(skillsRoot, entry.name);
    const frontmatter = parseSkillFrontmatter(
      readFileSync(join(skillRoot, 'SKILL.md'), 'utf8'),
      label,
    );
    assert.equal(frontmatter.name, entry.name);
    assert.match(frontmatter.name, SLUG);
    assert.ok(frontmatter.name.length <= 64);
    assert.ok(isNonEmptyString(frontmatter.description));
    assert.ok(frontmatter.description.length <= 1024);
    assert.doesNotMatch(frontmatter.description, /[<>]/u);

    const agentPath = join(skillRoot, 'agents/openai.yaml');
    if (!existsSync(agentPath)) continue;

    const agentInterface = parseAgentInterface(readFileSync(agentPath, 'utf8'), label);
    assert.ok(isNonEmptyString(agentInterface.display_name));
    assert.ok(isNonEmptyString(agentInterface.short_description));
    if (agentInterface.default_prompt !== undefined) {
      assert.ok(isNonEmptyString(agentInterface.default_prompt));
    }
  }
}

test('flat YAML rejects null values hidden by inline comments', () => {
  assert.throws(
    () => parseFlatYaml('display_name: # YAML null', 'fixture'),
    /fixture line 1/u,
  );
  assert.throws(
    () => parseFlatYaml('display_name: null # YAML null', 'fixture'),
    /fixture line 1/u,
  );
});

test('flat YAML rejects boolean scalar values', () => {
  for (const value of ['true', 'false']) {
    assert.throws(
      () => parseFlatYaml(`enabled: ${value}`, 'fixture'),
      /fixture line 1/u,
    );
  }
});

test('flat YAML accepts comments after quoted strings', () => {
  assert.deepEqual(parseFlatYaml('display_name: "CodeGraph" # UI label', 'fixture'), {
    display_name: 'CodeGraph',
  });
});

test('flat YAML accepts escapes inside double-quoted strings', () => {
  assert.deepEqual(parseFlatYaml('description: "Use \\"CodeGraph\\""', 'fixture'), {
    description: 'Use "CodeGraph"',
  });
});

test('local skill metadata accepts CRLF line endings', () => {
  const frontmatter = parseSkillFrontmatter(
    '---\r\nname: codegraph\r\ndescription: Explore indexed repositories.\r\n---\r\n',
    'fixture',
  );
  assert.equal(frontmatter.name, 'codegraph');

  const agentInterface = parseAgentInterface(
    'interface:\r\n  display_name: "CodeGraph"\r\n  short_description: "Explore repositories"\r\n',
    'fixture',
  );
  assert.equal(agentInterface.display_name, 'CodeGraph');
});

test('git-subdir paths reject Windows path separators', () => {
  assert.throws(
    () => assertSafeGitSubdirPath('./plugins\\..\\..\\private', 'fixture'),
    /safe relative path/u,
  );
});

test('local manifests reject missing companion files', () => {
  assert.throws(
    () =>
      validateManifestComponents(
        join(REPO_ROOT, 'plugins/codegraph'),
        {
          skills: './skills/',
          apps: './.app.json',
        },
        'fixture',
      ),
    /apps/u,
  );
});

test('local manifests reject unsupported fields', () => {
  assert.throws(
    () =>
      validateManifestComponents(
        join(REPO_ROOT, 'plugins/codegraph'),
        {
          skills: './skills/',
          unsupportedField: true,
        },
        'fixture',
      ),
    /unsupportedField/u,
  );
});

test('local manifests reject invalid inline MCP server maps', () => {
  assert.throws(
    () =>
      validateManifestComponents(
        join(REPO_ROOT, 'plugins/codegraph'),
        {
          skills: './skills/',
          mcpServers: null,
        },
        'fixture',
      ),
    /mcpServers/u,
  );
});

test('local manifests reject inline MCP servers without a transport', () => {
  assert.throws(
    () =>
      validateManifestComponents(
        join(REPO_ROOT, 'plugins/codegraph'),
        {
          skills: './skills/',
          mcpServers: {
            broken: {},
          },
        },
        'fixture',
      ),
    /broken/u,
  );
});

test('marketplace plugins satisfy the repository contract', () => {
  const marketplace = readJson(MARKETPLACE_PATH);

  assert.equal(marketplace.name, 'agent-forge');
  assert.equal(marketplace.interface?.displayName, 'Agent Forge');
  assert.ok(Array.isArray(marketplace.plugins), 'plugins must be an array');

  const names = marketplace.plugins.map((plugin) => plugin.name);
  assert.equal(new Set(names).size, names.length, 'plugin names must be unique');
  const pluginsByName = new Map(marketplace.plugins.map((plugin) => [plugin.name, plugin]));
  const codegraph = pluginsByName.get('codegraph');
  const worktreeLinks = pluginsByName.get('worktree-links');

  assert.ok(codegraph, 'codegraph is missing from the marketplace');
  assert.deepEqual(codegraph.source, {
    source: 'local',
    path: './plugins/codegraph',
  });
  assert.equal(codegraph.policy?.installation, 'AVAILABLE');
  assert.equal(codegraph.policy?.authentication, 'ON_INSTALL');
  assert.equal(codegraph.category, 'Developer Tools');

  assert.ok(worktreeLinks, 'worktree-links is missing from the marketplace');
  assert.deepEqual(worktreeLinks.source, {
    source: 'local',
    path: './plugins/worktree-links',
  });
  assert.equal(worktreeLinks.policy?.installation, 'AVAILABLE');
  assert.equal(worktreeLinks.policy?.authentication, 'ON_INSTALL');
  assert.equal(worktreeLinks.category, 'Developer Tools');

  for (const [name, expected] of Object.entries(THIRD_PARTY_PLUGINS)) {
    const plugin = pluginsByName.get(name);
    assert.ok(plugin, `${name} is missing from the marketplace`);
    assert.deepEqual(plugin.source, expected.source);
    assert.equal(plugin.policy?.installation, 'AVAILABLE');
    assert.equal(plugin.policy?.authentication, expected.authentication);
    assert.equal(plugin.category, expected.category);
  }

  for (const plugin of marketplace.plugins) {
    assert.ok(isNonEmptyString(plugin.name), 'plugin name is required');
    assert.match(plugin.name, SLUG, `${plugin.name} must use kebab-case`);
    assert.ok(plugin.name.length <= 64, `${plugin.name} exceeds 64 characters`);
    assert.ok(
      INSTALLATION_POLICIES.has(plugin.policy?.installation),
      `${plugin.name} has an invalid installation policy`,
    );
    assert.ok(
      AUTHENTICATION_POLICIES.has(plugin.policy?.authentication),
      `${plugin.name} has an invalid authentication policy`,
    );
    assert.ok(isNonEmptyString(plugin.category), `${plugin.name} category is required`);

    if (plugin.source?.source !== 'local') {
      assert.ok(
        plugin.source?.source === 'url' || plugin.source?.source === 'git-subdir',
        `${plugin.name} has an unsupported remote source`,
      );
      assert.ok(isNonEmptyString(plugin.source.url), `${plugin.name} source URL is required`);
      assert.match(plugin.source.url, HTTPS_GIT_URL, `${plugin.name} must use an HTTPS Git URL`);
      assert.ok(
        APPROVED_REMOTE_URLS.has(plugin.source.url),
        `${plugin.name} source URL is not approved`,
      );
      assert.equal(
        plugin.source.sha,
        undefined,
        `${plugin.name} must follow the upstream default branch`,
      );
      assert.ok(isNonEmptyString(plugin.description), `${plugin.name} description is required`);
      assert.ok(isNonEmptyString(plugin.author?.name), `${plugin.name} author.name is required`);
      assert.ok(isNonEmptyString(plugin.repository), `${plugin.name} repository is required`);
      assert.equal(
        normalizeGitHubRepository(plugin.source.url, `${plugin.name} source URL`),
        normalizeGitHubRepository(plugin.repository, `${plugin.name} repository`),
        `${plugin.name} source URL and repository must identify the same GitHub repository`,
      );
      assert.ok(isNonEmptyString(plugin.homepage), `${plugin.name} homepage is required`);

      if (plugin.source.source === 'git-subdir') {
        assertSafeGitSubdirPath(plugin.source.path, plugin.name);
      }
      continue;
    }

    assert.deepEqual(plugin.source, {
      source: 'local',
      path: `./plugins/${plugin.name}`,
    });
    const pluginRoot = resolve(REPO_ROOT, plugin.source.path);
    const pluginRelativePath = relative(REPO_ROOT, pluginRoot);
    assert.ok(
      pluginRelativePath && !pluginRelativePath.startsWith('..') && !isAbsolute(pluginRelativePath),
      `${plugin.name} source must stay inside the marketplace`,
    );
    assert.ok(existsSync(pluginRoot), `${plugin.name} source directory does not exist`);

    const manifestPath = join(pluginRoot, '.codex-plugin/plugin.json');
    assert.ok(existsSync(manifestPath), `${plugin.name} is missing its Codex manifest`);

    const manifest = readJson(manifestPath);
    validateManifestComponents(pluginRoot, manifest, plugin.name);
    assert.equal(manifest.name, plugin.name);
    assert.match(manifest.version, SEMVER, `${plugin.name} version must be strict semver`);
    assert.ok(isNonEmptyString(manifest.description), `${plugin.name} description is required`);
    assert.ok(isNonEmptyString(manifest.author?.name), `${plugin.name} author.name is required`);
    assert.ok(manifest.interface && typeof manifest.interface === 'object');
    assert.equal(manifest.interface.websiteURL, manifest.homepage);
    for (const field of [
      'displayName',
      'shortDescription',
      'longDescription',
      'developerName',
      'category',
    ]) {
      assert.ok(
        isNonEmptyString(manifest.interface[field]),
        `${plugin.name} interface.${field} is required`,
      );
    }
    assert.ok(
      Array.isArray(manifest.interface.capabilities) &&
        manifest.interface.capabilities.every(isNonEmptyString),
      `${plugin.name} interface.capabilities must be an array of strings`,
    );
    const defaultPrompts = Array.isArray(manifest.interface.defaultPrompt)
      ? manifest.interface.defaultPrompt
      : [manifest.interface.defaultPrompt];
    assert.ok(
      defaultPrompts.length <= 3 && defaultPrompts.every(isNonEmptyString),
      `${plugin.name} interface.defaultPrompt must contain up to three strings`,
    );
    assert.doesNotMatch(JSON.stringify(manifest), /\[TODO:/u);
  }

  assert.equal(pluginsByName.get('twg').skills, './skills/');
  assert.equal(
    pluginsByName.get('twg').license,
    undefined,
    'twg skill licensing must not be represented as the repository root license',
  );
  assert.equal(pluginsByName.get('lark').skills, './skills/');

  const codegraphRoot = join(REPO_ROOT, 'plugins/codegraph');
  const codegraphManifest = readJson(join(codegraphRoot, '.codex-plugin/plugin.json'));
  assert.equal(codegraphManifest.skills, './skills/');
  assert.ok(
    existsSync(join(codegraphRoot, 'skills/codegraph/SKILL.md')),
    'codegraph is missing its core Skill',
  );
  assert.equal(codegraphManifest.mcpServers, './.mcp.json');
  assert.deepEqual(readJson(join(codegraphRoot, '.mcp.json')), {
    mcpServers: {
      codegraph: {
        command: 'codegraph',
        args: ['serve', '--mcp'],
      },
    },
  });

  const worktreeLinksHooks = readJson(
    join(REPO_ROOT, 'plugins/worktree-links/hooks/hooks.json'),
  ).hooks;
  assert.deepEqual(Object.keys(worktreeLinksHooks), ['SessionStart']);
  assert.ok(
    Array.isArray(worktreeLinksHooks.SessionStart),
    'worktree-links SessionStart must be an array',
  );
  assert.equal(
    worktreeLinksHooks.SessionStart.length,
    1,
    'worktree-links must define exactly one SessionStart group',
  );
  const sessionStartHooks = worktreeLinksHooks.SessionStart[0]?.hooks;
  assert.ok(Array.isArray(sessionStartHooks), 'worktree-links SessionStart hooks must be an array');
  assert.equal(
    sessionStartHooks.length,
    1,
    'worktree-links must define exactly one SessionStart hook',
  );
  assert.equal(
    sessionStartHooks[0].type,
    'command',
    'worktree-links SessionStart hook must use the command type',
  );
  assert.equal(
    sessionStartHooks[0].command,
    'node "${CLAUDE_PLUGIN_ROOT}/scripts/worktree-links.mjs"',
    'worktree-links SessionStart hook must run its bundled script through CLAUDE_PLUGIN_ROOT (Codex resolves it too, for compatibility)',
  );
  const worktreeLinksSkillPath = join(
    REPO_ROOT,
    'plugins/worktree-links/skills/worktree-links/SKILL.md',
  );
  const worktreeLinksSkill = readFileSync(worktreeLinksSkillPath, 'utf8');
  const worktreeLinksFrontmatter = parseSkillFrontmatter(
    worktreeLinksSkill,
    'worktree-links/worktree-links',
  );
  assert.match(worktreeLinksFrontmatter.description, /[\u3400-\u9fff]/u);

  const readme = readFileSync(README_PATH, 'utf8');
  assert.ok(
    readme.indexOf('## 安装') < readme.indexOf('## 插件清单'),
    'README installation must appear before the plugin list',
  );
  assert.match(readme, /codex plugin marketplace add wei-3\/agent-forge/u);
  assert.match(readme, /codex plugin add humanizer@agent-forge/u);
  assert.doesNotMatch(readme, /全部装齐/u);
  assert.doesNotMatch(readme, /^#{1,6} (?:本地开发|插件目录)$/mu);
  assert.match(readme, /^\| 插件 \| 何时用 \|$/mu);
  assert.doesNotMatch(readme, /^\| 插件 \| 何时用 \| 来源 \|$/mu);
  assert.doesNotMatch(readme, /\| 插件 \| 接入方式 \| 额外要求 \|/u);
  assert.doesNotMatch(readme, /^## 已有环境切换到 Agent Forge$/mu);
  for (const name of names) {
    const plugin = pluginsByName.get(name);
    const guidePath = join(REPO_ROOT, 'docs/plugins', `${name}.md`);
    assert.ok(existsSync(guidePath), `${name} is missing its Chinese plugin guide`);
    const guide = readFileSync(guidePath, 'utf8');
    assert.match(guide, /[\u3400-\u9fff]/u, `${name} guide must be Chinese`);
    const repository = plugin.source?.source === 'local'
      ? readJson(join(REPO_ROOT, plugin.source.path, '.codex-plugin/plugin.json')).repository
      : plugin.repository;
    assert.ok(
      isNonEmptyString(repository) && guide.includes(repository),
      `${name} guide must link its upstream repository`,
    );
    if (plugin.source?.source !== 'local') {
      assert.match(
        guide,
        /插件源码不固定 SHA；重新安装时从上游默认分支取得最新提交。/u,
        `${name} guide must explain the unpinned update policy`,
      );
    }
    assert.ok(
      readme.includes(`[\`${name}\`](docs/plugins/${name}.md)`),
      `${name} is missing its README guide link`,
    );
  }
  assert.doesNotMatch(
    readFileSync(join(REPO_ROOT, 'docs/plugins/lark.md'), 'utf8'),
    /固定提交|市场固定的 v|市场 SHA/u,
  );
  const codegraphGuide = readFileSync(join(REPO_ROOT, 'docs/plugins/codegraph.md'), 'utf8');
  assert.match(codegraphGuide, /npm install -g @colbymchenry\/codegraph(?:\s|$)/u);
  assert.match(codegraphGuide, /codegraph upgrade(?:\s|$)/u);
  assert.doesNotMatch(codegraphGuide, /@colbymchenry\/codegraph@|codegraph upgrade \d/u);
});

test('local plugin skills satisfy the repository metadata contract', () => {
  const marketplace = readJson(MARKETPLACE_PATH);

  for (const plugin of marketplace.plugins.filter(({ source }) => source?.source === 'local')) {
    const pluginRoot = resolve(REPO_ROOT, plugin.source.path);
    const manifest = readJson(join(pluginRoot, '.codex-plugin/plugin.json'));
    validateLocalPluginSkills(pluginRoot, manifest, plugin.name);
  }
});

const CLAUDE_MARKETPLACE_PATH = join(REPO_ROOT, '.claude-plugin/marketplace.json');

function validateSkillList(skills, pattern, required) {
  assert.ok(Array.isArray(skills));
  assert.equal(new Set(skills).size, skills.length);
  for (const skill of skills) assert.match(skill, pattern);
  for (const skill of required) assert.ok(skills.includes(skill), 'Missing ' + skill);
}

test('Matt skills follow the two approved directories', () => {
  const matt = readJson(MARKETPLACE_PATH).plugins.find(p => p.name === 'mattpocock-skills');
  assert.deepEqual(matt.skills, ['./engineering/', './productivity/']);
});

test('Waza loads the upstream Codex package and the root Claude skills', () => {
  const codex = readJson(MARKETPLACE_PATH).plugins.find(p => p.name === 'waza');
  const claude = readJson(CLAUDE_MARKETPLACE_PATH).plugins.find(p => p.name === 'waza');
  assert.ok(codex && claude, 'Waza must be available on both hosts');
  assert.deepEqual(claude.source, { source: 'github', repo: 'tw93/Waza' });
  assert.equal(claude.strict, false);
  for (const plugin of [codex, claude]) {
    assert.equal(plugin.skills, undefined);
    assert.equal(plugin.repository, 'https://github.com/tw93/Waza');
    assert.equal(plugin.license, 'MIT');
  }
});

test('taste-skill uses the upstream Codex manifest and explicit Claude skills', () => {
  const codex = readJson(MARKETPLACE_PATH).plugins.find(({ name }) => name === 'taste-skill');
  const claude = readJson(CLAUDE_MARKETPLACE_PATH).plugins.find(({ name }) => name === 'taste-skill');
  assert.ok(codex, 'taste-skill is missing from the Codex marketplace');
  assert.ok(claude, 'taste-skill is missing from the Claude marketplace');
  assert.deepEqual(codex.source, THIRD_PARTY_PLUGINS['taste-skill'].source);
  assert.equal(codex.skills, undefined, 'Codex must inherit the upstream manifest skills');
  assert.deepEqual(claude.source, { source: 'github', repo: 'Leonxlnx/taste-skill' });
  assert.equal(claude.strict, false);
  validateSkillList(claude.skills, /^\.\/skills\/[a-z0-9]+(?:-[a-z0-9]+)*$/u,
    ['./skills/taste-skill', './skills/taste-copywriting']);
  for (const plugin of [codex, claude]) {
    assert.equal(plugin.repository, 'https://github.com/Leonxlnx/taste-skill');
    assert.equal(plugin.license, 'MIT');
    assert.equal(plugin.category, 'Design');
  }
});

test('agent-browser loads upstream skills on both hosts without bundling the CLI', () => {
  const codex = readJson(MARKETPLACE_PATH).plugins.find(({ name }) => name === 'agent-browser');
  const claude = readJson(CLAUDE_MARKETPLACE_PATH).plugins.find(({ name }) => name === 'agent-browser');
  assert.ok(codex, 'agent-browser is missing from the Codex marketplace');
  assert.ok(claude, 'agent-browser is missing from the Claude marketplace');
  assert.deepEqual(codex.source, THIRD_PARTY_PLUGINS['agent-browser'].source);
  assert.equal(codex.skills, './skills/');
  assert.deepEqual(claude.source, { source: 'github', repo: 'vercel-labs/agent-browser' });
  assert.equal(claude.strict, false);
  validateSkillList(claude.skills, /^\.\/skills\/[a-z0-9]+(?:-[a-z0-9]+)*$/u, ['./skills/agent-browser']);
  for (const plugin of [codex, claude]) {
    assert.equal(plugin.repository, 'https://github.com/vercel-labs/agent-browser');
    assert.equal(plugin.license, 'Apache-2.0');
    assert.equal(plugin.mcpServers, undefined);
    assert.equal(plugin.hooks, undefined);
  }

  const guide = readFileSync(join(REPO_ROOT, 'docs/plugins/agent-browser.md'), 'utf8');
  assert.match(guide, /npm install -g agent-browser/u);
  assert.match(guide, /agent-browser install/u);
  assert.match(guide, /agent-browser skills get core/u);
  assert.match(guide, /agent-browser --session agent-forge-check close/u);
});

test('humanizer inherits the upstream plugin on both hosts', () => {
  const codex = readJson(MARKETPLACE_PATH).plugins.find(({ name }) => name === 'humanizer');
  const claude = readJson(CLAUDE_MARKETPLACE_PATH).plugins.find(({ name }) => name === 'humanizer');
  assert.deepEqual(codex.source, THIRD_PARTY_PLUGINS.humanizer.source);
  assert.deepEqual(claude.source, { source: 'github', repo: 'blader/humanizer' });
  assert.equal(claude.strict, undefined);
  for (const plugin of [codex, claude]) {
    assert.equal(plugin.skills, undefined);
    assert.equal(plugin.homepage, 'https://github.com/blader/humanizer');
    assert.equal(plugin.license, 'MIT');
  }
  assert.equal(existsSync(join(REPO_ROOT, 'plugins/humanizer')), false);
});

test('Postman uses skills-only direct MCP on Codex and native configuration on Claude', () => {
  const codex = readJson(MARKETPLACE_PATH).plugins.find(({ name }) => name === 'postman');
  const claude = readJson(CLAUDE_MARKETPLACE_PATH).plugins.find(({ name }) => name === 'postman');
  assert.deepEqual(codex.source, THIRD_PARTY_PLUGINS.postman.source);
  validateSkillList(codex.skills, /^\.\/[a-z0-9]+(?:-[a-z0-9]+)*$/u, ['./api-engineer']);
  assert.equal(codex.apps, undefined);
  assert.deepEqual(codex.mcpServers, {
    postman: { type: 'http', url: 'https://mcp.postman.com/mcp' },
  });
  assert.deepEqual(Object.keys(codex.hooks.hooks), ['SessionStart']);
  const groups = codex.hooks.hooks.SessionStart;
  assert.equal(groups.length, 1);
  assert.equal(groups[0].matcher, 'startup|clear|compact');
  assert.equal(groups[0].hooks.length, 1);
  const hook = groups[0].hooks[0];
  assert.equal(hook.type, 'command');
  assert.match(hook.command, /^echo /u);
  const output = execSync(hook.command, { encoding: 'utf8', timeout: 5000 });
  assert.match(output, /non-trivial API engineering/u);
  assert.match(output, /postman:api-engineer/u);
  assert.match(output, /User instructions take precedence/u);
  assert.deepEqual(claude.source, { source: 'github', repo: 'postmanlabs/postman-plugin' });
  for (const plugin of [codex, claude]) {
    assert.equal(plugin.repository, 'https://github.com/postmanlabs/postman-plugin');
  }
  for (const field of ['skills', 'mcpServers', 'hooks', 'apps']) {
    assert.equal(claude[field], undefined, `Claude Postman must inherit native ${field}`);
  }
});

test('both marketplaces expose only the standalone HumanLayer show-me plugin', () => {
  for (const path of [MARKETPLACE_PATH, CLAUDE_MARKETPLACE_PATH]) {
    const plugins = readJson(path).plugins.filter(
      (plugin) => plugin.repository === 'https://github.com/humanlayer/skills',
    );
    assert.deepEqual(plugins.map((plugin) => plugin.name), ['show-me']);
    assert.deepEqual(plugins[0].source, {
      ...THIRD_PARTY_PLUGINS['show-me'].source,
      path: path === MARKETPLACE_PATH ? './plugins/show-me/skills' : './plugins/show-me',
    });
  }

  const codexPlugin = readJson(MARKETPLACE_PATH).plugins.find((plugin) => plugin.name === 'show-me');
  assert.deepEqual(codexPlugin.skills, ['./show-me']);
});

test('Claude Code marketplace mirrors the Codex plugin lineup', () => {
  const codexMarketplace = readJson(MARKETPLACE_PATH);
  const claudeMarketplace = readJson(CLAUDE_MARKETPLACE_PATH);

  assert.equal(claudeMarketplace.name, 'agent-forge');
  assert.ok(isNonEmptyString(claudeMarketplace.owner?.name), 'owner.name is required');
  assert.ok(Array.isArray(claudeMarketplace.plugins), 'plugins must be an array');

  const claudeNames = claudeMarketplace.plugins.map((plugin) => plugin.name);
  assert.equal(new Set(claudeNames).size, claudeNames.length, 'plugin names must be unique');

  const codexNames = codexMarketplace.plugins.map((plugin) => plugin.name).sort();
  assert.deepEqual(
    [...claudeNames].sort(),
    codexNames,
    'both marketplaces must offer the same plugin names',
  );

  const codexByName = new Map(codexMarketplace.plugins.map((plugin) => [plugin.name, plugin]));
  const readme = readFileSync(README_PATH, 'utf8');
  assert.match(readme, /\/plugin marketplace add wei-3\/agent-forge/u);
  assert.match(readme, /\/plugin install humanizer@agent-forge/u);
  assert.match(readme, /\/reload-plugins/u);

  for (const plugin of claudeMarketplace.plugins) {
    assert.ok(isNonEmptyString(plugin.name), 'plugin name is required');
    assert.ok(isNonEmptyString(plugin.description), `${plugin.name} description is required`);
    assert.ok(isNonEmptyString(plugin.category), `${plugin.name} category is required`);
    const codexPlugin = codexByName.get(plugin.name);

    if (typeof plugin.source === 'string') {
      assert.equal(
        plugin.source,
        `./plugins/${plugin.name}`,
        `${plugin.name} local source must resolve to ./plugins/${plugin.name}`,
      );
      assert.deepEqual(
        codexPlugin.source,
        { source: 'local', path: `./plugins/${plugin.name}` },
        `${plugin.name} must also be local on the Codex side`,
      );
      const pluginRoot = resolve(REPO_ROOT, plugin.source);
      const manifestPath = join(pluginRoot, '.claude-plugin/plugin.json');
      assert.ok(existsSync(manifestPath), `${plugin.name} is missing its Claude Code manifest`);
      const manifest = readJson(manifestPath);
      assert.equal(manifest.name, plugin.name);
      assert.match(manifest.version, SEMVER, `${plugin.name} Claude Code manifest version must be strict semver`);
      assert.ok(
        isNonEmptyString(manifest.description),
        `${plugin.name} Claude Code manifest description is required`,
      );
    } else {
      assert.ok(
        plugin.source && typeof plugin.source === 'object',
        `${plugin.name} source must be an object for a remote plugin`,
      );
      assert.ok(
        ['npm', 'url', 'github', 'git-subdir'].includes(plugin.source.source),
        `${plugin.name} has an unsupported remote source type`,
      );
      assert.ok(codexPlugin, `${plugin.name} is missing from the Codex marketplace`);
      assert.ok(
        isNonEmptyString(plugin.repository) && plugin.repository === codexPlugin.repository,
        `${plugin.name} must reference the same upstream repository on both hosts`,
      );
      if (plugin.source.source === 'github') {
        assert.ok(isNonEmptyString(plugin.source.repo), `${plugin.name} GitHub source repo is required`);
        assert.match(plugin.source.repo, GITHUB_REPOSITORY_SLUG, `${plugin.name} GitHub source repo is invalid`);
        assert.equal(
          normalizeGitHubRepository(`https://github.com/${plugin.source.repo}`, `${plugin.name} source repo`),
          normalizeGitHubRepository(plugin.repository, `${plugin.name} repository`),
          `${plugin.name} GitHub source and repository must identify the same GitHub repository`,
        );
      } else if (plugin.source.source === 'url') {
        assert.ok(isNonEmptyString(plugin.source.url), `${plugin.name} URL source URL is required`);
        assert.match(plugin.source.url, HTTPS_GIT_URL, `${plugin.name} URL source must be an HTTPS Git URL`);
        assert.equal(
          normalizeGitHubRepository(plugin.source.url, `${plugin.name} source URL`),
          normalizeGitHubRepository(plugin.repository, `${plugin.name} repository`),
          `${plugin.name} URL source and repository must identify the same GitHub repository`,
        );
      } else if (plugin.source.source === 'git-subdir') {
        assert.ok(isNonEmptyString(plugin.source.url), `${plugin.name} git-subdir source URL is required`);
        assert.match(plugin.source.url, HTTPS_GIT_URL, `${plugin.name} git-subdir source URL must be an HTTPS Git URL`);
        assert.equal(
          normalizeGitHubRepository(plugin.source.url, `${plugin.name} source URL`),
          normalizeGitHubRepository(plugin.repository, `${plugin.name} repository`),
          `${plugin.name} git-subdir source and repository must identify the same GitHub repository`,
        );
        assertSafeGitSubdirPath(plugin.source.path, plugin.name);
      } else if (plugin.source.source === 'npm') {
        assert.ok(isNonEmptyString(plugin.source.package), `${plugin.name} npm package is required`);
      }
    }
  }

  const claudeTwg = claudeMarketplace.plugins.find((plugin) => plugin.name === 'twg');
  const claudeObsidian = claudeMarketplace.plugins.find((plugin) => plugin.name === 'obsidian');
  assert.deepEqual(claudeObsidian.source, THIRD_PARTY_PLUGINS.obsidian.source);
  assert.equal(
    claudeTwg.license,
    undefined,
    'twg skill licensing must not be represented as the repository root license',
  );
});
