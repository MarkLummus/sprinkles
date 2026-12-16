// The 11-to-12 proof against a real IndexedDB (STORE-06, CLASH-02, SYNC-08): a
// stored version-11 profile opens at DB_VERSION 12 with every record, draft,
// syncMeta row and syncState row where it was and two new empty stores, kept and
// syncNotes. The database version is not the data version (D-03): nothing is
// rewritten, so a profile at 11 keeps all it holds. This is kind 2 of the update
// pattern (.planning/notes/2026-12-13-update-pattern.md). Lives outside app/src
// like db-upgrade-11.test.js, because it opens the database directly to build the
// version-11 fixture; it never imports idb.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, it, beforeEach, expect, vi } from 'vitest';
import { DB_NAME, DB_VERSION, openStore, upgradeStores } from '../src/store/db.js';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

// The eleven stores a profile at version 11 held, written out here rather than
// read from db.js, so this fixture does not move when db.js does.
const VERSION_11_STORES = [
  'versions',
  'batches',
  'recipes',
  'drafts',
  'library',
  'machines',
  'styles',
  'scales',
  'problems',
  'syncMeta',
  'syncState',
];
const NEW_STORES = ['kept', 'syncNotes'];

function keyPathOf(name) {
  if (name === 'drafts') return 'versionId';
  if (name === 'syncMeta' || name === 'syncState') return 'key';
  return 'id';
}

const keptPlanDraft = { shapeVersion: 1, versionId: 'v-made', kind: 'plan', payload: { note: 'half a plan' }, updatedAt: '2026-12-14T09:00:00.000Z' };

// A record in every one of the eleven stores, a kept plan draft among them.
const VERSION_11_RECORDS = [
  ['recipes', { id: 'r-made', name: 'Made', description: 'a recipe a maker made' }],
  ['versions', { id: 'v-made', recipeId: 'r-made', name: 'Made v1', sheetCode: 'ABCD-EFGH', rows: [{ id: 'row-1', grams: 100 }] }],
  ['batches', { id: 'b-made', versionId: 'v-made', churnDate: '2026-12-14' }],
  ['drafts', keptPlanDraft],
  ['library', { id: 'milk', entry: { name: 'Whole milk', composition: { fat: 3.3 } } }],
  ['machines', { id: 'm-1', name: 'Whynter' }],
  ['styles', { id: 's-1', name: 'Custard' }],
  ['scales', { id: 'sc-1', key: 'body', name: 'Body' }],
  ['problems', { id: 'p-1', name: 'Coarse, icy' }],
  ['syncMeta', { key: 'versions:v-made', tbl: 'versions', id: 'v-made', rev: 1, seq: 2, base: { id: 'v-made' } }],
  ['syncState', { key: 'device', dataVersion: 1, cursor: 4, copiedAt: '2026-12-14T08:00:00.000Z' }],
];

// Builds the raw version-11 database (eleven stores, the batches by-version
// index), puts each [store, record] pair and closes, so the app can upgrade it.
async function storeVersion11Profile() {
  const raw = await new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 11);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of VERSION_11_STORES) {
        const store = db.createObjectStore(name, { keyPath: keyPathOf(name) });
        if (name === 'batches') store.createIndex('by-version', 'versionId');
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  for (const [name, record] of VERSION_11_RECORDS) {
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

// A bounded wait on a condition, in awaited ticks, never a fixed sleep.
async function until(condition) {
  for (let i = 0; i < 200 && !condition(); i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  expect(condition()).toBe(true);
}

describe('a stored version-11 profile opens at 12 (STORE-06, D-03, CLASH-02, SYNC-08)', () => {
  it('keeps every record, draft, syncMeta and syncState row deep-equal, keeps the by-version index, and adds kept and syncNotes empty', async () => {
    await storeVersion11Profile();
    const before = await inspect(everything);

    const db = await openStore();
    expect(DB_VERSION).toBe(12);
    expect(db.version).toBe(DB_VERSION);
    for (const name of [...VERSION_11_STORES, ...NEW_STORES]) expect(db.objectStoreNames.contains(name), name).toBe(true);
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
    for (const name of VERSION_11_STORES) expect(after.rows[name], name).toEqual(before[name]);
    expect(after.rows.drafts).toEqual([keptPlanDraft]);
    expect(after.rows.syncMeta).toHaveLength(1);
    expect(after.rows.syncState).toEqual([{ key: 'device', dataVersion: 1, cursor: 4, copiedAt: '2026-12-14T08:00:00.000Z' }]);
    expect(after.index).toEqual([{ id: 'b-made', versionId: 'v-made', churnDate: '2026-12-14' }]);
    expect(after.rows.kept).toEqual([]);
    expect(after.rows.syncNotes).toEqual([]);
    expect(after.keyPaths).toEqual(['keptId', 'key']);
    expect(after.indexNames).toEqual([0, 0]);
  });

  it('a fresh install opens at 12 with all thirteen stores, kept and syncNotes empty', async () => {
    const db = await openStore();
    expect(db.version).toBe(12);
    expect([...db.objectStoreNames].sort()).toEqual([...VERSION_11_STORES, ...NEW_STORES].sort());
    expect(db.objectStoreNames).toHaveLength(13);
    expect(await db.getAll('kept')).toEqual([]);
    expect(await db.getAll('syncNotes')).toEqual([]);
    db.close();
  });

  it('an upgrade made to throw on kept leaves the profile at 11 with every row and no new store, and the next open upgrades it', async () => {
    await storeVersion11Profile();
    const before = await inspect(everything);

    // Opens at 12 by hand and runs upgradeStores over a database whose
    // createObjectStore throws for 'kept', the way a browser that cannot make
    // the store would. The throw inside the upgrade handler aborts the
    // versionchange transaction. (openStore itself is not used here: idb leaves
    // the aborted transaction's done promise unhandled, which the browser walk
    // covers through the real open.)
    const made = [];
    await expect(
      new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 12);
        request.onupgradeneeded = (event) => {
          const db = request.result;
          const faulty = {
            objectStoreNames: db.objectStoreNames,
            createObjectStore(name, options) {
              if (name === 'kept') throw new Error('the kept store could not be made');
              made.push(name);
              return db.createObjectStore(name, options);
            },
            deleteObjectStore(name) {
              return db.deleteObjectStore(name);
            },
          };
          upgradeStores(faulty, event.oldVersion, 12, request.transaction);
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }),
    ).rejects.toBeTruthy();
    expect(made).toEqual([]);

    const survived = await inspect(async (db) => ({ version: db.version, stores: [...db.objectStoreNames].sort(), rows: await everything(db) }));
    expect(survived.version).toBe(11);
    expect(survived.stores).toEqual([...VERSION_11_STORES].sort());
    expect(survived.rows).toEqual(before);

    const db = await openStore();
    expect(db.version).toBe(12);
    for (const name of NEW_STORES) expect(db.objectStoreNames.contains(name), name).toBe(true);
    db.close();
    const after = await inspect(everything);
    for (const name of VERSION_11_STORES) expect(after[name], name).toEqual(before[name]);
    expect(after.kept).toEqual([]);
    expect(after.syncNotes).toEqual([]);
  });

  it('reopening a profile already at 12 changes no store and no record', async () => {
    await storeVersion11Profile();
    const first = await openStore();
    first.close();
    // Writes into the new stores, so a reopen that cleared them would show.
    await inspect(async (db) => {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(['kept', 'syncNotes'], 'readwrite');
        tx.objectStore('kept').put({ keptId: 'k-1', tbl: 'versions', id: 'v-made' });
        tx.objectStore('syncNotes').put({ key: 'unsent:versions:v-made', kind: 'unsent', tbl: 'versions', id: 'v-made' });
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    });
    const before = await inspect(async (db) => ({ stores: [...db.objectStoreNames].sort(), rows: await everything(db) }));

    const second = await openStore();
    expect(second.version).toBe(12);
    second.close();

    const after = await inspect(async (db) => ({ stores: [...db.objectStoreNames].sort(), rows: await everything(db) }));
    expect(after).toEqual(before);
    expect(after.rows.kept).toHaveLength(1);
    expect(after.rows.syncNotes).toHaveLength(1);
  });

  it('a second connection held open at 11 receives versionchange with newVersion 12, and the open waits until it closes', async () => {
    await storeVersion11Profile();
    const held = await new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 11);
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
    expect(onVersionChange.mock.calls[0][0].oldVersion).toBe(11);
    expect(onVersionChange.mock.calls[0][0].newVersion).toBe(12);
    expect(opened).toBeNull();

    held.close();
    const db = await opening;
    expect(db.version).toBe(12);
    for (const name of NEW_STORES) expect(db.objectStoreNames.contains(name), name).toBe(true);
    db.close();
  });
});
