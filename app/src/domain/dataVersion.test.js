// 16-06: the data version (D-03, STORE-04, STORE-06). It exists once per build, in src/domain for the
// device and in worker/ for the Worker; the two must agree. The shape pin makes a change to a record's
// shape number fail here until DATA_VERSION is raised with a written update.
// The modules are imported inside the tests so a missing file fails a test, not the whole file.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '..', '..');
const read = (relative) => readFileSync(path.join(APP, relative), 'utf8');

const loadAll = async () => ({
  domain: await import('./dataVersion.js'),
  worker: await import('../../worker/dataVersion.js'),
  transfer: await import('../store/transfer.js'),
  oliveOil: await import('../data/olive-oil.js'),
  batch: await import('./batch.js'),
});

describe('DATA_VERSION', () => {
  it('is the same number in the domain module and the worker module', async () => {
    const { domain, worker } = await loadAll();
    expect(domain.DATA_VERSION).toBe(worker.DATA_VERSION);
  });

  it('is a positive safe integer whose decimal string has no sign, space or leading zero', async () => {
    const { domain } = await loadAll();
    expect(Number.isSafeInteger(domain.DATA_VERSION)).toBe(true);
    expect(domain.DATA_VERSION).toBeGreaterThan(0);
    expect(String(domain.DATA_VERSION)).toMatch(/^[1-9][0-9]*$/);
  });

  it('is the value migration 0001 inserts as central_meta data_version', () => {
    const sql = read('worker/migrations/0001_central.sql');
    const match = sql.match(/INSERT INTO central_meta\s*\(key, value\)\s*VALUES\s*\('data_version',\s*'([^']*)'\)/);
    expect(match, '0001_central.sql must insert the data_version row').not.toBeNull();
    return loadAll().then(({ domain }) => expect(match[1]).toBe(String(domain.DATA_VERSION)));
  });
});

describe('the shape pin', () => {
  it('holds while the record shape numbers stay where they were', async () => {
    const { domain, transfer, oliveOil, batch } = await loadAll();
    const numbers = {
      DATA_VERSION: domain.DATA_VERSION,
      STORE_SCHEMA_VERSION: transfer.STORE_SCHEMA_VERSION,
      VERSION_SCHEMA_VERSION: oliveOil.VERSION_SCHEMA_VERSION,
      BATCH_SCHEMA_VERSION: batch.BATCH_SCHEMA_VERSION,
    };
    const pinned = { DATA_VERSION: 1, STORE_SCHEMA_VERSION: 9, VERSION_SCHEMA_VERSION: 6, BATCH_SCHEMA_VERSION: 4 };
    const moved = Object.keys(pinned).filter((key) => numbers[key] !== pinned[key]);
    const onlyFile = moved.length === 1 && moved[0] === 'STORE_SCHEMA_VERSION';
    const message = onlyFile
      ? 'The export file number STORE_SCHEMA_VERSION moved. That raises DATA_VERSION only if a record shape changed too; update this pin deliberately.'
      : `A record shape number moved (${moved.join(', ')}). DATA_VERSION must be raised with a written update (the note plan 16-13 writes), then this pin edited.`;
    expect(numbers, message).toEqual(pinned);
  });

  it('reads the private VERSION_SCHEMA_VERSION in newRecipe.js as the exported one in olive-oil.js', async () => {
    const { oliveOil } = await loadAll();
    const match = read('src/domain/newRecipe.js').match(/^const VERSION_SCHEMA_VERSION = (\d+);/m);
    expect(match, 'newRecipe.js must declare const VERSION_SCHEMA_VERSION').not.toBeNull();
    expect(Number(match[1])).toBe(oliveOil.VERSION_SCHEMA_VERSION);
  });
});
