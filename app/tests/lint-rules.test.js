// The project's own rules as ESLint holds them. Each case runs the real configuration over a text given
// a path, and writes nothing to disk: one that a rule refuses, and one that it passes.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const eslint = new ESLint({ cwd: APP });

async function findings(file, code) {
  const [result] = await eslint.lintText(code, { filePath: path.join(APP, file) });
  return result.messages.map(({ ruleId, message }) => `${ruleId}: ${message}`);
}

const undefinedName = (name) => `no-undef: '${name}' is not defined.`;

describe('each place sees only its own globals', () => {
  it.each([
    ['worker/api.js', 'window'],
    ['worker/api.js', 'document'],
    ['worker-dev/index.js', 'window'],
    ['src/domain/rows.js', 'window'],
    ['src/domain/rows.js', 'process'],
    ['src/domain/rows.js', 'document'],
    ['src/domain/rows.js', 'fetch'],
    ['scripts/cf.mjs', 'window'],
    ['vite.config.js', 'window'],
    ['src/ui/Shell.jsx', 'process'],
    ['src/ui/Shell.jsx', '__CENTRAL_STORE__'],
    ['sw/sw.js', 'document'],
    ['sw/sw.js', 'process'],
  ])('%s is refused %s', async (file, name) => {
    expect(await findings(file, `export default ${name};\n`)).toEqual([undefinedName(name)]);
  });

  it.each([
    ['worker/api.js', ['fetch', 'Response']],
    ['worker-dev/index.js', ['fetch', 'Response']],
    ['src/ui/Shell.jsx', ['document']],
    ['src/main.jsx', ['__CENTRAL_STORE__']],
    ['scripts/cf.mjs', ['process']],
    ['vite.config.js', ['process']],
    ['sw/sw.js', ['self', 'caches']],
    ['src/domain/rows.js', ['structuredClone', 'TextEncoder']],
    ['tests/sample.js', ['fetch', 'Response', 'document', 'process', 'self', 'caches', 'structuredClone', 'TextEncoder', 'window']],
    ['src/domain/rows.test.js', ['document', 'process', 'window']],
    ['worker/api.workers.test.js', ['process', 'caches']],
  ])('%s has %j', async (file, names) => {
    expect(await findings(file, `export default [${names.join(', ')}];\n`)).toEqual([]);
  });
});

describe('correctness', () => {
  it('a duplicate key is refused', async () => {
    expect(await findings('src/domain/rows.js', 'export default { a: 1, a: 2 };\n')).toEqual([
      "no-dupe-keys: Duplicate key 'a'.",
    ]);
  });
});

// Each message says the rule of the project that the text breaks. Two more are held by tests and not by
// ESLint: who imports idb (src/store/library.test.js) and who makes a request (tests/hosting-repo.test.js).
const DOMAIN = 'Domain modules are framework-free';
const STORE = 'Only store/repository.js imports store/db.js';
const MARKUP = 'Notes and prose render as text, never as markup';
const says = (...rules) => rules.map((rule) => expect.stringContaining(rule));
const importing = (from) => `import x from '${from}';\nexport default x;\n`;
const importingLater = (from) => `export default () => import('${from}');\n`;

describe('the domain is framework-free', () => {
  it.each([
    'react',
    'react-dom/client',
    'react-router',
    'idb',
    '../ui/Shell.jsx',
    '../store/seedTables.js',
    '../central/client.js',
  ])('src/domain may not import %s', async (from) => {
    expect(await findings('src/domain/rows.js', importing(from))).toEqual(says(DOMAIN));
    expect(await findings('src/domain/rows.js', importingLater(from))).toEqual(says(DOMAIN));
  });

  it.each([
    ['src/domain/rows.js', './batch.js'],
    ['src/domain/rows.js', '../data/olive-oil.js'],
    ['src/domain/rows.test.js', 'react'],
    ['src/domain/rows.test.js', '../store/repository.js'],
    ['src/ui/Shell.jsx', 'react'],
  ])('%s may import %s', async (file, from) => {
    expect(await findings(file, importing(from))).toEqual([]);
  });
});

describe('the database is reached through the repository', () => {
  it.each([
    ['src/ui/Shell.jsx', '../store/db.js'],
    ['src/ui/library/Button.jsx', '../../store/db.js'],
    ['src/main.jsx', './store/db.js'],
    ['src/store/catalog.js', './db.js'],
    ['src/central/sync.js', '../store/db'],
  ])('%s may not import %s', async (file, from) => {
    expect(await findings(file, importing(from))).toEqual(says(STORE));
    expect(await findings(file, importingLater(from))).toEqual(says(STORE));
    expect(await findings(file, `export * from '${from}';\n`)).toEqual(says(STORE));
  });

  it.each([
    ['src/store/repository.js', './db.js'],
    ['src/store/seed.js', '../data/library-seed-db.js'],
    ['src/store/db.test.js', './db.js'],
    ['tests/sample.js', '../src/store/db.js'],
  ])('%s may import %s', async (file, from) => {
    expect(await findings(file, importing(from))).toEqual([]);
  });

  it('a domain file that reaches for it is told both rules', async () => {
    expect(await findings('src/domain/rows.js', importing('../store/db.js'))).toEqual(says(DOMAIN, STORE));
    expect(await findings('src/domain/rows.js', importingLater('../store/db.js'))).toEqual(says(DOMAIN, STORE));
  });
});

describe('words are never put on the page as markup', () => {
  const inside = (body) => `export default (el) => { ${body} };\n`;

  it.each([
    ['src/ui/Shell.jsx', 'export default <p dangerouslySetInnerHTML={{ __html: 1 }} />;\n'],
    ['src/ui/Shell.jsx', 'export default { dangerouslySetInnerHTML: { __html: 1 } };\n'],
    ['src/ui/Shell.jsx', inside("el.innerHTML = 'x';")],
    ['src/ui/Shell.jsx', inside("el.outerHTML += 'x';")],
    ['src/ui/Shell.jsx', inside("el['innerHTML'] = 'x';")],
    ['src/ui/Shell.jsx', inside("el.insertAdjacentHTML('beforeend', 'x');")],
    ['src/ui/Shell.jsx', "export default () => { document.write('x'); };\n"],
    ['src/domain/rows.js', inside("el.innerHTML = 'x';")],
    ['src/store/repository.js', inside("el.innerHTML = 'x';")],
    ['sw/sw.js', inside("el.innerHTML = 'x';")],
  ])('%s is refused %j', async (file, code) => {
    expect(await findings(file, code)).toEqual(says(MARKUP));
  });

  it.each([
    ['src/ui/Shell.jsx', inside("el.textContent = 'x'; return el.innerHTML;")],
    ['sw/sw.js', inside("el.textContent = 'x';")],
    ['src/ui/Shell.test.jsx', inside("el.innerHTML = 'x';")],
    ['sw/routes.test.js', inside("el.innerHTML = 'x';")],
  ])('%s may have %j', async (file, code) => {
    expect(await findings(file, code)).toEqual([]);
  });
});
