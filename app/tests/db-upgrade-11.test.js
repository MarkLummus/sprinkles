// The 10-to-11 proof against a real IndexedDB (STORE-06, SYNC-02): a stored
// version-10 profile opens at DB_VERSION 11 with every record where it was and
// two new empty stores, syncMeta and syncState. The database version is not the
// data version (D-03): nothing is rewritten, so a profile at 10 keeps all it
// holds. Lives outside app/src like db-upgrade-10.test.js, because it opens the
// database directly to build the version-10 fixture; it never imports idb.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, it, beforeEach, expect, vi } from 'vitest';
import { DB_NAME, DB_VERSION, openStore, upgradeStores } from '../src/store/db.js';
import { createRepository } from '../src/store/repository.js';
import { exportStore, STORE_SCHEMA_VERSION } from '../src/store/transfer.js';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

// The nine stores a profile at version 10 held, written out here rather than
// read from db.js, so this fixture does not move when db.js does.
const VERSION_10_STORES = ['versions', 'batches', 'recipes', 'drafts', 'library', 'machines', 'styles', 'scales', 'problems'];
const NEW_STORES = ['syncMeta', 'syncState'];
// Plan 17-04 moved the profile's store list on purpose: since DB_VERSION 12 a
// profile holds these two as well, empty until the repository writes them.
const STORES_AT_12 = ['kept', 'syncNotes'];
const EXPORT_STORES = ['recipes', 'versions', 'batches', 'library', 'machines', 'styles', 'scales', 'problems'];

const penDraft = { shapeVersion: 1, versionId: 'v-made', kind: 'plan', payload: { note: 'half a plan' }, updatedAt: '2026-12-01T09:00:00.000Z' };
const createDraft = {
  shapeVersion: 1,
  versionId: 'v-new',
  kind: 'create',
  payload: { recipeId: 'r-new', versionId: 'v-new', name: 'Lemon' },
  updatedAt: '2026-12-01T09:05:00.000Z',
};

// A record in every one of the nine stores, two drafts among them.
const VERSION_10_RECORDS = [
  ['recipes', { id: 'r-made', name: 'Made', description: 'a recipe a maker made' }],
  ['versions', { id: 'v-made', recipeId: 'r-made', name: 'Made v1', sheetCode: 'ABCD-EFGH', rows: [{ id: 'row-1', grams: 100 }] }],
  ['batches', { id: 'b-made', versionId: 'v-made', churnDate: '2026-12-01' }],
  ['drafts', penDraft],
  ['drafts', createDraft],
  ['library', { id: 'milk', entry: { name: 'Whole milk', composition: { fat: 3.3 } } }],
  ['machines', { id: 'm-1', name: 'Whynter' }],
  ['styles', { id: 's-1', name: 'Custard' }],
  ['scales', { id: 'sc-1', key: 'body', name: 'Body' }],
  ['problems', { id: 'p-1', name: 'Coarse, icy' }],
];

// Builds the raw version-10 database (nine stores, the batches by-version
// index), puts each [store, record] pair and closes, so the app can upgrade it.
async function storeVersion10Profile() {
  const raw = await new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 10);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of VERSION_10_STORES) {
        const store = db.createObjectStore(name, { keyPath: name === 'drafts' ? 'versionId' : 'id' });
        if (name === 'batches') store.createIndex('by-version', 'versionId');
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  for (const [name, record] of VERSION_10_RECORDS) {
    await new Promise((resolve, reject) => {
      const tx = raw.transaction(name, 'readwrite');
      tx.objectStore(name).put(record);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }
  raw.close();
}

// Opens the database as it stands (no version asked for), reads what a test
// wants through `read(db)`, and closes.
async function inspect(read) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await read(db);
  } finally {
    db.close();
  }
}

function getAll(db, name) {
  return new Promise((resolve, reject) => {
    const request = db.transaction(name).objectStore(name).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Every store's records, by store name.
async function everything(db) {
  const rows = {};
  for (const name of db.objectStoreNames) rows[name] = await getAll(db, name);
  return rows;
}

function putRaw(db, name, record) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, 'readwrite');
    tx.objectStore(name).put(record);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

// A bounded wait on a condition, in awaited ticks, never a fixed sleep.
async function until(condition) {
  for (let i = 0; i < 200 && !condition(); i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  expect(condition()).toBe(true);
}

describe('a stored version-10 profile opens at 11 (STORE-06, D-03)', () => {
  it('keeps every record deep-equal, keeps the by-version index, and adds syncMeta and syncState empty', async () => {
    await storeVersion10Profile();
    const before = await inspect(everything);

    const db = await openStore();
    // Plan 17-04 moved this pin on purpose: DB_VERSION is 12 since Phase 17.
    expect(DB_VERSION).toBe(12);
    expect(db.version).toBe(DB_VERSION);
    for (const name of [...VERSION_10_STORES, ...NEW_STORES]) expect(db.objectStoreNames.contains(name), name).toBe(true);
    db.close();

    const after = await inspect(async (opened) => ({
      rows: await everything(opened),
      index: await new Promise((resolve, reject) => {
        const request = opened.transaction('batches').objectStore('batches').index('by-version').getAll('v-made');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }),
      keyPaths: NEW_STORES.map((name) => opened.transaction(name).objectStore(name).keyPath),
      indexNames: NEW_STORES.map((name) => opened.transaction(name).objectStore(name).indexNames.length),
    }));
    for (const name of VERSION_10_STORES) expect(after.rows[name], name).toEqual(before[name]);
    expect(after.rows.drafts).toHaveLength(2);
    expect(after.rows.drafts).toEqual(expect.arrayContaining([penDraft, createDraft]));
    expect(after.index).toEqual([{ id: 'b-made', versionId: 'v-made', churnDate: '2026-12-01' }]);
    expect(after.rows.syncMeta).toEqual([]);
    expect(after.rows.syncState).toEqual([]);
    expect(after.keyPaths).toEqual(['key', 'key']);
    expect(after.indexNames).toEqual([0, 0]);
  });

  it('exports the same file after the upgrade as the version-10 records give, once exportedAt is set aside (STORE_SCHEMA_VERSION stays 9)', async () => {
    await storeVersion10Profile();
    // What an export would have carried at 10: the eight stores it reads, taken
    // from the old profile itself, in the file's own shape.
    const rowsBefore = await inspect(everything);
    const expected = {
      app: 'sprinkles',
      schemaVersion: 9,
      versions: rowsBefore.versions,
      batches: rowsBefore.batches,
      recipes: rowsBefore.recipes,
      library: rowsBefore.library,
      machines: rowsBefore.machines,
      styles: rowsBefore.styles,
      scales: rowsBefore.scales,
      problems: rowsBefore.problems,
    };
    expect(Object.keys(expected).filter((key) => EXPORT_STORES.includes(key))).toHaveLength(EXPORT_STORES.length);

    const file = await exportStore(createRepository());
    expect(STORE_SCHEMA_VERSION).toBe(9);
    const { exportedAt, keptCopies, ...rest } = file;
    expect(typeof exportedAt).toBe('string');
    // Plan 17-06 moved this pin on purpose: the export gains the kept copies (D-06), empty on a profile that was at 10.
    expect(keptCopies).toEqual([]);
    expect(rest).toEqual(expected);
  });

  it('a fresh install opens at 12 with all thirteen stores, syncMeta and syncState empty', async () => {
    const db = await openStore();
    // Plan 17-04 moved the version, the store list and the count on purpose.
    expect(db.version).toBe(12);
    expect([...db.objectStoreNames].sort()).toEqual([...VERSION_10_STORES, ...NEW_STORES, ...STORES_AT_12].sort());
    expect(db.objectStoreNames).toHaveLength(13);
    expect(await db.getAll('syncMeta')).toEqual([]);
    expect(await db.getAll('syncState')).toEqual([]);
    db.close();
  });

  it('a profile at 9 still takes the reset path and ends at 12 with the new stores', async () => {
    const raw = await new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 9);
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore('versions', { keyPath: 'id' });
        db.createObjectStore('batches', { keyPath: 'id' }).createIndex('by-version', 'versionId');
        db.createObjectStore('recipes', { keyPath: 'id' });
        db.createObjectStore('drafts', { keyPath: 'versionId' });
        db.createObjectStore('library', { keyPath: 'id' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await putRaw(raw, 'recipes', { id: 'old-recipe', name: 'Old' });
    await putRaw(raw, 'versions', { id: 'old-version', recipeId: 'old-recipe' });
    raw.close();

    const db = await openStore();
    // Plan 17-04 moved this pin on purpose: a profile opens at 12 since Phase 17.
    expect(db.version).toBe(12);
    for (const name of [...VERSION_10_STORES, ...NEW_STORES, ...STORES_AT_12]) expect(db.objectStoreNames.contains(name), name).toBe(true);
    for (const name of [...VERSION_10_STORES, ...NEW_STORES, ...STORES_AT_12]) expect(await db.getAll(name), name).toEqual([]);
    db.close();
  });

  it('an upgrade whose versionchange transaction is aborted leaves the profile at 10 with every record, and the next open upgrades it (to 12 since plan 17-04)', async () => {
    await storeVersion10Profile();
    const before = await inspect(everything);

    // Opens at 11 by hand, runs upgradeStores (which creates the two stores)
    // and aborts the versionchange transaction, the way a crash would.
    await expect(
      new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 11);
        request.onupgradeneeded = (event) => {
          upgradeStores(request.result, event.oldVersion, 11, request.transaction);
          request.transaction.abort();
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }),
    ).rejects.toBeTruthy();

    const survived = await inspect(async (db) => ({ version: db.version, stores: [...db.objectStoreNames].sort(), rows: await everything(db) }));
    expect(survived.version).toBe(10);
    expect(survived.stores).toEqual([...VERSION_10_STORES].sort());
    expect(survived.rows).toEqual(before);

    const db = await openStore();
    // Plan 17-04 moved this pin on purpose: the next open lands on 12.
    expect(db.version).toBe(12);
    for (const name of NEW_STORES) expect(db.objectStoreNames.contains(name), name).toBe(true);
    db.close();
    const after = await inspect(everything);
    for (const name of VERSION_10_STORES) expect(after[name], name).toEqual(before[name]);
  });

  it('reopening a profile already upgraded (at 12 since plan 17-04) changes no store and no record', async () => {
    await storeVersion10Profile();
    const first = await openStore();
    first.close();
    // Writes into the new stores, so a reopen that cleared them would show.
    await inspect(async (db) => {
      await putRaw(db, 'syncState', { key: 'device', dataVersion: 1, cursor: 4, copiedAt: '2026-12-13T10:00:00.000Z' });
      await putRaw(db, 'syncMeta', { key: 'versions:v-made', tbl: 'versions', id: 'v-made', rev: 1, seq: 2, base: { id: 'v-made' } });
    });
    const before = await inspect(async (db) => ({ stores: [...db.objectStoreNames].sort(), rows: await everything(db) }));

    const second = await openStore();
    // Plan 17-04 moved this pin on purpose: a profile opens at 12 since Phase 17.
    expect(second.version).toBe(12);
    second.close();

    const after = await inspect(async (db) => ({ stores: [...db.objectStoreNames].sort(), rows: await everything(db) }));
    expect(after).toEqual(before);
    expect(after.rows.syncState).toHaveLength(1);
    expect(after.rows.syncMeta).toHaveLength(1);
  });

  it('a second connection held open at 10 receives versionchange, and the open waits until it closes (the existing blocked path)', async () => {
    await storeVersion10Profile();
    const held = await new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 10);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const onVersionChange = vi.fn();
    held.onversionchange = onVersionChange;
    const onBlocked = vi.fn();

    let opened = null;
    const opening = openStore({ onBlocked }).then((db) => {
      opened = db;
      return db;
    });
    await until(() => onBlocked.mock.calls.length > 0);
    expect(onVersionChange).toHaveBeenCalledTimes(1);
    expect(onVersionChange.mock.calls[0][0].oldVersion).toBe(10);
    // Plan 17-04 moved this pin on purpose: the newer build asks for 12.
    expect(onVersionChange.mock.calls[0][0].newVersion).toBe(12);
    expect(opened).toBeNull();

    held.close();
    const db = await opening;
    expect(db.version).toBe(12);
    for (const name of NEW_STORES) expect(db.objectStoreNames.contains(name), name).toBe(true);
    db.close();
  });
});
