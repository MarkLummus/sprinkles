// Phase 17, CLASH-01: the Worker holds its own copies of the merge rule, because the deploy stages
// app/worker only and the Worker cannot import app/src (app/scripts/deploy-checks.mjs, stagedWorkerFiles).
// The two copies must be the same bytes, as dataVersion.test.js holds DATA_VERSION's two copies equal.
// A change to the rule is made in app/src/domain and then copied to app/worker; this test fails until it is.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '..', '..');
const read = (relative) => readFileSync(path.join(APP, relative), 'utf8');

describe('the Worker\'s copies of the merge rule', () => {
  it('merge.js in app/worker is app/src/domain/merge.js, byte for byte', () => {
    expect(read('worker/merge.js')).toBe(read('src/domain/merge.js'));
  });

  it('canonical.js in app/worker is app/src/domain/canonical.js, byte for byte', () => {
    expect(read('worker/canonical.js')).toBe(read('src/domain/canonical.js'));
  });

  it('merge.js imports only canonical.js, so the copy resolves in both folders', () => {
    const imports = [...read('src/domain/merge.js').matchAll(/^import .* from '([^']+)';$/gm)].map((match) => match[1]);
    expect(imports).toEqual(['./canonical.js']);
  });
});
