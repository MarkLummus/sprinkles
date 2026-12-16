// The first copy against a real IndexedDB (fake-indexeddb): a profile left at
// database version 10 opens at 11 and takes the central copy by replace, in one
// transaction, and a second apply writes nothing (SYNC-02, STORE-03). Raw
// IndexedDB builds the version-10 fixture, so this file imports no idb.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, it, beforeEach, expect, vi } from 'vitest';
import { createRepository } from './repository.js';
import { DB_NAME, DB_VERSION } from './db.js';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

const VERSION_10_STORES = ['versions', 'batches', 'recipes', 'drafts', 'library', 'machines', 'styles', 'scales', 'problems'];

const oldRecipe = { id: 'old-recipe', name: 'Old' };
const oldVersion = { id: 'old-version', recipeId: 'old-recipe', name: 'Old v1' };
const oldBatch = { id: 'old-batch', versionId: 'old-version' };
const reference = {
  library: { id: 'lib-1', entry: { name: 'Whole milk' } },
  machines: { id: 'machine-1', name: 'Whynter' },
  styles: { id: 'style-1', name: 'Custard' },
  scales: { id: 'scale-1', key: 'body' },
  problems: { id: 'problem-1', name: 'Icy' },
};

// Builds a profile at database version 10 (the nine stores, the by-version
// index) through raw IndexedDB and puts each [store, record] pair.
async function storeVersion10Profile(records) {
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
  for (const [name, record] of records) {
    await new Promise((resolve, reject) => {
      const tx = raw.transaction(name, 'readwrite');
      tx.objectStore(name).put(record);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }
  raw.close();
}

const oldProfile = () => [
  ['recipes', oldRecipe],
  ['versions', oldVersion],
  ['batches', oldBatch],
  ...Object.entries(reference),
];

function rawRead(name) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME);
    request.onsuccess = () => {
      const db = request.result;
      const read = db.transaction(name).objectStore(name).getAll();
      read.onsuccess = () => {
        db.close();
        resolve(read.result);
      };
      read.onerror = () => reject(read.error);
    };
    request.onerror = () => reject(request.error);
  });
}

const copy = {
  recipes: [
    { id: 'r1', name: 'One' },
    { id: 'r2', name: 'Two' },
  ],
  versions: [
    { id: 'v1', recipeId: 'r1', name: 'One v1' },
    { id: 'v2', recipeId: 'r2', name: 'Two v1' },
  ],
  batches: [{ id: 'b1', versionId: 'v1' }],
};
const baseRow = (tbl, record, seq) => ({ key: `${tbl}:${record.id}`, tbl, id: record.id, rev: 1, seq, base: record });
const bases = [
  ...copy.recipes.map((r, i) => baseRow('recipes', r, i + 1)),
  ...copy.versions.map((r, i) => baseRow('versions', r, i + 3)),
  ...copy.batches.map((r, i) => baseRow('batches', r, i + 5)),
];
const state = { key: 'device', dataVersion: 1, cursor: 5, copiedAt: '2026-12-13T10:00:00.000Z' };
const theCopy = () => ({ ...structuredClone(copy), bases: structuredClone(bases), state: structuredClone(state) });

async function snapshot(repository) {
  return {
    recipes: await repository.listRecipes(),
    versions: await repository.listVersions(),
    batches: await repository.getAllBatches(),
    drafts: await repository.listDrafts(),
    library: await repository.listLibrary(),
    machines: await repository.listMachines(),
    styles: await repository.listStyles(),
    scales: await repository.listScales(),
    problems: await repository.listProblems(),
    syncMeta: await rawRead('syncMeta'),
    syncState: await repository.deviceSyncState(),
  };
}

describe('a version-10 profile takes a first copy (SYNC-02, STORE-03)', () => {
  it('opens at 12, replaces the three record stores with the copy and leaves the reference tables alone', async () => {
    await storeVersion10Profile(oldProfile());
    const repository = createRepository();
    expect(await repository.deviceSyncState()).toBeNull();

    expect(await repository.applyFirstCopy(theCopy())).toEqual({ applied: true });

    // Plan 17-04 moved this pin on purpose: DB_VERSION is 12 since Phase 17.
    expect(DB_VERSION).toBe(12);
    expect(await repository.listRecipes()).toEqual(copy.recipes);
    expect(await repository.listVersions()).toEqual(copy.versions);
    expect(await repository.getAllBatches()).toEqual(copy.batches);
    expect(await repository.getRecipe('old-recipe')).toBeUndefined();
    expect(await repository.getVersion('old-version')).toBeUndefined();
    expect(await repository.getBatch('old-batch')).toBeUndefined();
    expect(await repository.listLibrary()).toEqual([reference.library]);
    expect(await repository.listMachines()).toEqual([reference.machines]);
    expect(await repository.listStyles()).toEqual([reference.styles]);
    expect(await repository.listScales()).toEqual([reference.scales]);
    expect(await repository.listProblems()).toEqual([reference.problems]);
    expect(await repository.deviceSyncState()).toEqual(state);
    const meta = await rawRead('syncMeta');
    expect(meta.map((row) => row.key).sort()).toEqual(bases.map((row) => row.key).sort());
    expect(meta.find((row) => row.key === 'versions:v1').base).toEqual(copy.versions[0]);
  });

  it('a second apply on a joined device returns applied false and writes nothing', async () => {
    await storeVersion10Profile(oldProfile());
    const repository = createRepository();
    await repository.applyFirstCopy(theCopy());
    const before = await snapshot(repository);

    const other = { ...theCopy(), recipes: [{ id: 'r9', name: 'Nine' }], bases: [], state: { ...state, cursor: 99 } };
    expect(await repository.applyFirstCopy(other)).toEqual({ applied: false });

    expect(await snapshot(repository)).toEqual(before);
  });

  it('a copy with a record that cannot be stored rejects and leaves every store as before (all or nothing)', async () => {
    await storeVersion10Profile(oldProfile());
    const repository = createRepository();
    const before = await snapshot(repository);

    const bad = { ...theCopy(), versions: [{ recipeId: 'r1', name: 'no id' }] };
    await expect(repository.applyFirstCopy(bad)).rejects.toBeTruthy();

    expect(await snapshot(repository)).toEqual(before);
    expect(await repository.deviceSyncState()).toBeNull();
    expect(await repository.getVersion('old-version')).toEqual(oldVersion);
  });

  it('[STORE-03 concurrency] two repositories over one database applying at once give one applied true, one applied false and one copy of every record', async () => {
    await storeVersion10Profile(oldProfile());
    const first = createRepository();
    const second = createRepository();

    const results = await Promise.all([first.applyFirstCopy(theCopy()), second.applyFirstCopy(theCopy())]);

    expect(results.map((result) => result.applied).sort()).toEqual([false, true]);
    expect(await rawRead('recipes')).toEqual(copy.recipes);
    expect(await rawRead('versions')).toEqual(copy.versions);
    expect(await rawRead('batches')).toEqual(copy.batches);
    expect((await rawRead('syncMeta')).length).toBe(bases.length);
    expect(await rawRead('syncState')).toEqual([state]);
  });
});

// A draft as the drafts store keeps it: keyed by versionId, carrying a kind.
const draftOf = (kind, versionId, payload = {}) => ({
  shapeVersion: 1,
  versionId,
  kind,
  payload,
  amendingBatchId: null,
  amendBaseline: null,
  amendOpener: 'correct',
  penOpenedAt: null,
  updatedAt: '2026-12-13T09:00:00.000Z',
});

describe('the first copy keeps the drafts that fit it (D-04, D-07)', () => {
  it('keeps a plan draft on a version in the copy and a create draft that fits; removes a record draft and an edit draft on versions the copy lacks', async () => {
    await storeVersion10Profile([
      ...oldProfile(),
      ['drafts', draftOf('plan', 'v1')],
      ['drafts', draftOf('record', 'old-version')],
      ['drafts', draftOf('create', 'v-new', { recipeId: 'r-new', versionId: 'v-new', name: 'Lemon' })],
      ['drafts', draftOf('edit', 'old-edit')],
    ]);
    const repository = createRepository();
    await repository.applyFirstCopy(theCopy());

    const kept = (await repository.listDrafts()).map((draft) => `${draft.kind}:${draft.versionId}`).sort();
    expect(kept).toEqual(['create:v-new', 'plan:v1']);
  });

  it('removes a record draft on a version the copy lacks', async () => {
    await storeVersion10Profile([...oldProfile(), ['drafts', draftOf('record', 'old-version')]]);
    const repository = createRepository();
    await repository.applyFirstCopy(theCopy());
    expect(await repository.listDrafts()).toEqual([]);
  });

  it('removes a create draft that does not fit', async () => {
    await storeVersion10Profile([...oldProfile(), ['drafts', { ...draftOf('create', 'v-new', { recipeId: 'r-new', versionId: 'v-new', name: 'Lemon' }), shapeVersion: -1 }]]);
    const repository = createRepository();
    await repository.applyFirstCopy(theCopy());
    expect(await repository.listDrafts()).toEqual([]);
  });
});

describe('the waiting count (D-08)', () => {
  it('is 0 right after the copy and 1 after one version is changed through the repository', async () => {
    await storeVersion10Profile(oldProfile());
    const repository = createRepository();
    await repository.applyFirstCopy(theCopy());
    expect(await repository.waitingCount()).toBe(0);

    await repository.saveVersion({ ...copy.versions[0], name: 'One, changed' });
    expect(await repository.waitingCount()).toBe(1);
  });

  it('counts a record the device made after the copy, and is 0 on a device with no copy and no records', async () => {
    await storeVersion10Profile([]);
    const repository = createRepository();
    expect(await repository.waitingCount()).toBe(0);
    await repository.applyFirstCopy(theCopy());
    await repository.saveBatch({ id: 'b-new', versionId: 'v1' });
    expect(await repository.waitingCount()).toBe(1);
  });
});

describe('the store change signal (D-08)', () => {
  async function joined() {
    await storeVersion10Profile(oldProfile());
    const repository = createRepository();
    await repository.applyFirstCopy(theCopy());
    const listener = vi.fn();
    const unsubscribe = repository.subscribeStoreChange(listener);
    return { repository, listener, unsubscribe };
  }

  it('a saveVersion calls the listener once and raises the revision by one; a saveDraft calls it not at all', async () => {
    const { repository, listener } = await joined();
    const before = repository.storeChangeRevision();
    expect(typeof before).toBe('number');

    await repository.saveVersion({ ...copy.versions[0], name: 'changed' });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(repository.storeChangeRevision()).toBe(before + 1);

    await repository.saveDraft(draftOf('plan', 'v1'));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(repository.storeChangeRevision()).toBe(before + 1);
  });

  it('a saveBatch and a saveRecipe each call the listener once', async () => {
    const { repository, listener } = await joined();
    await repository.saveBatch({ id: 'b2', versionId: 'v1' });
    expect(listener).toHaveBeenCalledTimes(1);
    await repository.saveRecipe({ id: 'r1', name: 'Renamed' });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('an applied applyFirstCopy calls the listener once; one that returns applied false calls it not at all', async () => {
    await storeVersion10Profile(oldProfile());
    const repository = createRepository();
    const listener = vi.fn();
    repository.subscribeStoreChange(listener);
    const before = repository.storeChangeRevision();

    expect(await repository.applyFirstCopy(theCopy())).toEqual({ applied: true });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(repository.storeChangeRevision()).toBe(before + 1);

    expect(await repository.applyFirstCopy(theCopy())).toEqual({ applied: false });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(repository.storeChangeRevision()).toBe(before + 1);
  });

  it('a library write calls the listener not at all', async () => {
    const { repository, listener } = await joined();
    await repository.putAllLibrary([{ id: 'lib-2', entry: { name: 'Cream' } }]);
    expect(listener).not.toHaveBeenCalled();
  });

  it('a saveFirstVersionOver that resolves saved false calls the listener not at all', async () => {
    const { repository, listener } = await joined();
    const before = repository.storeChangeRevision();
    const result = await repository.saveFirstVersionOver({
      recipe: { id: 'r-none', name: 'None' },
      version: { id: 'v-none' },
      expected: { version: { id: 'v-none' }, recipe: { id: 'r-none' } },
    });
    expect(result.saved).toBe(false);
    expect(listener).not.toHaveBeenCalled();
    expect(repository.storeChangeRevision()).toBe(before);
  });

  it('a write that rejects calls the listener not at all', async () => {
    const { repository, listener } = await joined();
    const before = repository.storeChangeRevision();
    await expect(repository.putAll([{ name: 'no id' }])).rejects.toBeTruthy();
    expect(listener).not.toHaveBeenCalled();
    expect(repository.storeChangeRevision()).toBe(before);
  });

  it('after unsubscribe the listener is not called', async () => {
    const { repository, listener, unsubscribe } = await joined();
    unsubscribe();
    await repository.saveVersion({ ...copy.versions[0], name: 'changed again' });
    expect(listener).not.toHaveBeenCalled();
  });
});
