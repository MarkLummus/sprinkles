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
