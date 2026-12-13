// The first copy end to end: a device takes the whole copy from a protocol-true fake central store
// (tests/fake-central.js) into a real IndexedDB (fake-indexeddb). No real network call is made.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, it, beforeEach, expect } from 'vitest';
import { createRepository } from '../store/repository.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { DATA_VERSION } from '../domain/dataVersion.js';
import { fakeCentral, seedRecords } from '../../tests/fake-central.js';
import { createClient } from './client.js';
import { runFirstCopy } from './firstCopy.js';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

// A device whose reference tables are seeded, as main.jsx leaves them before any screen, and whose
// record stores are empty.
async function emptyDevice() {
  const repository = createRepository();
  for (const name of ['machines', 'styles', 'scales', 'problems']) await repository.seedTableIfEmpty(name, SEED_CATALOG[name]);
  return repository;
}

describe('the first copy, end to end (SYNC-01, SYNC-02)', () => {
  it('an empty device takes the 39 seed records from the fake central store and ends ready', async () => {
    const repository = await emptyDevice();
    const client = createClient({ transport: fakeCentral({ records: seedRecords() }) });
    const progress = [];

    const end = await runFirstCopy({
      repository,
      client,
      limit: 10,
      secureContext: false,
      now: () => '2026-12-13T10:00:00.000Z',
      onProgress: (state) => progress.push(state),
    });

    expect(end).toEqual({ end: 'ready', offline: false });
    expect((await repository.listRecipes()).length).toBe(8);
    expect((await repository.listVersions()).length).toBe(19);
    expect((await repository.getAllBatches()).length).toBe(12);
    expect(await repository.deviceSyncState()).toEqual({
      key: 'device',
      dataVersion: DATA_VERSION,
      cursor: 39,
      copiedAt: '2026-12-13T10:00:00.000Z',
    });
    expect(await repository.waitingCount()).toBe(0);
    expect(progress.at(-1)).toEqual({ received: 39, total: 39 });
  });
});
