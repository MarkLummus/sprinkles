// The repository seam against a real IndexedDB (fake-indexeddb): drafts
// (D-16) are stored and read only through it, and survive a reopen of the
// store. fake-indexeddb/auto installs indexedDB and every IDB constructor
// on the global before repository.js loads (its module-level singleton
// opens the store on import), so it must be the first import.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, it, beforeEach, afterEach, expect, vi } from 'vitest';
import { createRepository } from './repository.js';
import { DB_NAME, DB_VERSION } from './db.js';
import { library } from '../data/library.js';
import { codeFromVersionId, SheetCodeError } from '../domain/sheetCode.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { createRecipe } from '../domain/newRecipe.js';
import { rowFromLibraryRecord } from '../domain/versionRow.js';
import { VersionChangedError } from '../domain/firstVersion.js';
import { saveOverVersion } from '../domain/lineage.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { importStore } from './transfer.js';
import { storeFileOf } from './storeFile.fixtures.js';
import { entryWords } from '../domain/syncState.js';

beforeEach(() => {
  // A fresh database per test — the repository opens its connection when
  // createRepository() runs, after this reset.
  globalThis.indexedDB = new IDBFactory();
});

function makeDraft(versionId, overrides = {}) {
  return { versionId, pen: 'amend', fields: { churnDate: '2026-10-11', note: `note for ${versionId}` }, ...overrides };
}

describe('the draft listeners (17.1-02)', () => {
  it('are told of another window\'s draft with { otherTab: true }, and of this window\'s with no mark', async () => {
    const repository = createRepository();
    const channel = { onmessage: null, postMessage() {} };
    repository.connectOtherTabs(channel);
    const heard = [];
    repository.subscribeDraftChange((event) => heard.push(event));
    await repository.saveDraft(makeDraft('v1'));
    channel.onmessage({ data: { type: 'drafts' } });
    expect(heard).toEqual([undefined, { otherTab: true }]);
  });
});

describe('drafts, through the repository seam', () => {
  it('saveDraft then getDraft returns a structurally equal record after the store is reopened', async () => {
    const draft = makeDraft('olive-oil-ice-cream-v1');
    const first = createRepository();
    await first.saveDraft(draft);

    // A second createRepository() opens the same database anew — what a
    // closed tab and a next-day visit do.
    const second = createRepository();
    expect(await second.getDraft('olive-oil-ice-cream-v1')).toEqual(draft);
  });

  it('getDraft reads undefined for a version with no draft', async () => {
    expect(await createRepository().getDraft('nothing-here')).toBeUndefined();
  });

  it('saveDraft keeps one draft per version: a second save replaces the first', async () => {
    const repository = createRepository();
    await repository.saveDraft(makeDraft('v1', { pen: 'first' }));
    await repository.saveDraft(makeDraft('v1', { pen: 'second' }));
    expect(await repository.listDrafts()).toEqual([makeDraft('v1', { pen: 'second' })]);
  });

  it('listDrafts returns every stored draft', async () => {
    const repository = createRepository();
    await repository.saveDraft(makeDraft('v1'));
    await repository.saveDraft(makeDraft('v2'));
    const drafts = await repository.listDrafts();
    expect(drafts).toHaveLength(2);
    expect(drafts).toEqual(expect.arrayContaining([makeDraft('v1'), makeDraft('v2')]));
  });

  it('deleteDraft removes the draft and leaves the others', async () => {
    const repository = createRepository();
    await repository.saveDraft(makeDraft('v1', { kind: 'plan' }));
    await repository.saveDraft(makeDraft('v2'));
    await repository.deleteDraft('v1', 'pen');
    expect(await repository.getDraft('v1')).toBeUndefined();
    expect(await repository.listDrafts()).toEqual([makeDraft('v2')]);
  });
});

describe('importAll, through the repository seam', () => {
  const recipe = { id: 'r1', name: 'Recipe', description: '' };
  const version = { id: 'v1', recipeId: 'r1', parentVersionId: null, sheetCode: codeFromVersionId('v1') };
  const batch = { id: 'b1', versionId: 'v1' };
  const libraryRecord = { id: 'l1', entry: { name: 'Entry', composition: { fat: 1 } } };
  // The four seed tables an import carries: the seed catalog, which holds the
  // four core scales every import must leave (plan 09-10).
  const tables = () => structuredClone(SEED_CATALOG);

  async function everything(repository) {
    return {
      recipes: await repository.listRecipes(),
      versions: await repository.listVersions(),
      batches: await repository.getAllBatches(),
      library: await repository.listLibrary(),
      machines: await repository.listMachines(),
      styles: await repository.listStyles(),
      scales: await repository.listScales(),
      problems: await repository.listProblems(),
    };
  }

  it('writes recipes, versions, batches, library, machines, styles, scales and problems together', async () => {
    const repository = createRepository();
    const catalog = tables();
    await repository.importAll({ recipes: [recipe], versions: [version], batches: [batch], library: [libraryRecord], ...catalog });
    const held = await everything(repository);
    const byId = (rows) => [...rows].sort((a, b) => (a.id < b.id ? -1 : 1));
    expect(held.recipes).toEqual([recipe]);
    expect(held.versions).toEqual([version]);
    expect(held.batches).toEqual([batch]);
    expect(held.library).toEqual([libraryRecord]);
    expect(byId(held.machines)).toEqual(byId(catalog.machines));
    expect(byId(held.styles)).toEqual(byId(catalog.styles));
    expect(byId(held.scales)).toEqual(byId(catalog.scales));
    expect(byId(held.problems)).toEqual(byId(catalog.problems));
    expect(await repository.listBatchesForVersion('v1')).toEqual([batch]);
  });

  it('adds by id and leaves what is stored', async () => {
    const repository = createRepository();
    await repository.importAll({ recipes: [recipe], versions: [version], batches: [batch], library: [libraryRecord], ...tables() });
    const changed = { id: 'l1', entry: { name: 'Entry, changed', composition: { fat: 2 } } };
    const added = { id: 'l2', entry: { name: 'Second', composition: { fat: 3 } } };
    const catalog = tables();
    const renamedMachine = { ...catalog.machines[0], name: 'Renamed machine' };
    const extraMachine = { ...catalog.machines[0], id: 'extra-machine', name: 'Extra machine' };
    await repository.importAll({
      recipes: [{ ...recipe, name: 'Renamed' }],
      versions: [],
      batches: [{ id: 'b2', versionId: 'v1' }],
      library: [changed, added],
      machines: [renamedMachine, extraMachine],
      styles: [],
      scales: [],
      problems: [],
    });
    const held = await everything(repository);
    expect(held.recipes).toEqual([recipe]);
    expect(held.versions).toEqual([version]);
    expect(held.batches.map((entry) => entry.id).sort()).toEqual(['b1', 'b2']);
    expect(held.library.map((entry) => entry.id).sort()).toEqual(['l1', 'l2']);
    expect(await repository.getLibraryEntry('l1')).toEqual(libraryRecord);
    // The stored row stays on a shared id, a new id is added beside the local rows,
    // and a table the file leaves empty keeps every local row: Import only adds (261225-041).
    expect(held.machines.find((row) => row.id === renamedMachine.id)).toEqual(catalog.machines[0]);
    expect(held.machines.map((row) => row.id)).toContain('extra-machine');
    expect(held.machines).toHaveLength(catalog.machines.length + 1);
    expect(held.styles).toHaveLength(catalog.styles.length);
    expect(held.scales).toHaveLength(catalog.scales.length);
    expect(held.problems).toHaveLength(catalog.problems.length);
  });

  it('rejects when a batch cannot be cloned, and all eight stores hold exactly what they held before', async () => {
    const repository = createRepository();
    await repository.importAll({ recipes: [recipe], versions: [version], batches: [batch], library: [libraryRecord], ...tables() });
    const before = await everything(repository);

    // A function value cannot be structured-cloned: the batch put throws a
    // DataCloneError after the recipe and version puts were already queued.
    await expect(
      repository.importAll({
        recipes: [{ id: 'r2', name: 'New', description: '' }],
        versions: [{ id: 'v2', recipeId: 'r2', parentVersionId: null }],
        batches: [{ id: 'b2', versionId: 'v2', notClonable: () => {} }],
        library: [{ id: 'l2', entry: { name: 'Second', composition: { fat: 3 } } }],
        ...tables(),
      }),
    ).rejects.toThrow();

    expect(await everything(repository)).toEqual(before);
  });

  it('rejects when a library record cannot be cloned, and all eight stores hold exactly what they held before (D-07)', async () => {
    const repository = createRepository();
    await repository.importAll({ recipes: [recipe], versions: [version], batches: [batch], library: [libraryRecord], ...tables() });
    const before = await everything(repository);

    // The recipe, version and batch puts are all good and already queued when
    // the library put throws a DataCloneError.
    await expect(
      repository.importAll({
        recipes: [{ id: 'r2', name: 'New', description: '' }],
        versions: [{ id: 'v2', recipeId: 'r2', parentVersionId: null }],
        batches: [{ id: 'b2', versionId: 'v2' }],
        library: [{ id: 'l2', entry: { name: 'Second', composition: { fat: 3 }, notClonable: () => {} } }],
        ...tables(),
      }),
    ).rejects.toThrow();

    expect(await everything(repository)).toEqual(before);
  });

  it('rejects when a table row cannot be cloned, and all eight stores hold exactly what they held before', async () => {
    const repository = createRepository();
    await repository.importAll({ recipes: [recipe], versions: [version], batches: [batch], library: [libraryRecord], ...tables() });
    const before = await everything(repository);

    // Every put before the problems put is good and already queued when it throws.
    await expect(
      repository.importAll({
        recipes: [{ id: 'r2', name: 'New', description: '' }],
        versions: [{ id: 'v2', recipeId: 'r2', parentVersionId: null }],
        batches: [{ id: 'b2', versionId: 'v2' }],
        library: [{ id: 'l2', entry: { name: 'Second', composition: { fat: 3 } } }],
        ...tables(),
        problems: [{ id: 'new-problem', name: 'New problem', order: 9, notClonable: () => {} }],
      }),
    ).rejects.toThrow();

    expect(await everything(repository)).toEqual(before);
  });
});

describe('exportAll, through the repository seam (D-07a)', () => {
  it('reads the eight stores a file carries in one readonly transaction, and never the drafts', async () => {
    const repository = createRepository();
    const recipe = { id: 'r1', name: 'Recipe', description: '' };
    const version = { id: 'v1', recipeId: 'r1', parentVersionId: null, sheetCode: codeFromVersionId('v1') };
    const batch = { id: 'b1', versionId: 'v1' };
    const libraryRecord = { id: 'l1', entry: { name: 'Entry', composition: { fat: 1 } } };
    const catalog = structuredClone(SEED_CATALOG);
    await repository.importAll({ recipes: [recipe], versions: [version], batches: [batch], library: [libraryRecord], ...catalog });
    await repository.saveDraft(makeDraft('v1'));
    // Read once so the connection is open before the spy goes on.
    await repository.listRecipes();

    const spy = vi.spyOn(globalThis.IDBDatabase.prototype, 'transaction');
    try {
      const exported = await repository.exportAll();
      expect(spy).toHaveBeenCalledTimes(1);
      // Plan 17-06 moved this pin on purpose: the same transaction also reads the kept copies (D-06).
      expect(spy).toHaveBeenCalledWith(['recipes', 'versions', 'batches', 'library', 'machines', 'styles', 'scales', 'problems', 'kept'], 'readonly');
      const byId = (rows) => [...rows].sort((a, b) => (a.id < b.id ? -1 : 1));
      expect(exported.recipes).toEqual([recipe]);
      expect(exported.versions).toEqual([version]);
      expect(exported.batches).toEqual([batch]);
      expect(exported.library).toEqual([libraryRecord]);
      expect(byId(exported.machines)).toEqual(byId(catalog.machines));
      expect(byId(exported.styles)).toEqual(byId(catalog.styles));
      expect(byId(exported.scales)).toEqual(byId(catalog.scales));
      expect(byId(exported.problems)).toEqual(byId(catalog.problems));
      expect(exported.keptCopies).toEqual([]);
      expect(Object.keys(exported).sort()).toEqual(['batches', 'keptCopies', 'library', 'machines', 'problems', 'recipes', 'scales', 'styles', 'versions']);
    } finally {
      spy.mockRestore();
    }
  });

  it('when a read fails it aborts the transaction, rethrows, and leaves no unhandled rejection', async () => {
    const repository = createRepository();
    await repository.listRecipes();

    const unhandled = [];
    const onUnhandled = (reason) => unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);
    // Fails the fourth of the eight reads, after the first three were queued.
    const original = globalThis.IDBObjectStore.prototype.getAll;
    const getAllSpy = vi.spyOn(globalThis.IDBObjectStore.prototype, 'getAll').mockImplementation(function (...args) {
      if (this.name === 'library') throw new Error('read failed');
      return original.apply(this, args);
    });
    const abortSpy = vi.spyOn(globalThis.IDBTransaction.prototype, 'abort');
    try {
      await expect(repository.exportAll()).rejects.toThrow('read failed');
      // Let the abort's rejection of tx.done reach the event loop.
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(abortSpy).toHaveBeenCalledTimes(1);
      expect(unhandled).toEqual([]);
    } finally {
      getAllSpy.mockRestore();
      abortSpy.mockRestore();
      process.off('unhandledRejection', onUnhandled);
    }
  });
});

describe('the ingredient library, through the repository seam', () => {
  const byId = (a, b) => (a.id < b.id ? -1 : 1);
  const wholeMilk = () => ({ id: 'wholeMilk', entry: structuredClone(library.wholeMilk) });
  const sucrose = () => ({ id: 'sucrose', entry: structuredClone(library.sucrose) });

  it('putAllLibrary then listLibrary returns both records, entries unchanged, after the store is reopened', async () => {
    await createRepository().putAllLibrary([wholeMilk(), sucrose()]);

    const held = await createRepository().listLibrary();
    expect([...held].sort(byId)).toEqual([sucrose(), wholeMilk()]);
    expect(held.find((record) => record.id === 'wholeMilk').entry).toEqual(library.wholeMilk);
    expect(held.find((record) => record.id === 'sucrose').entry).toEqual(library.sucrose);
  });

  it('getLibraryEntry returns the stored record, or undefined for an id it does not hold', async () => {
    const repository = createRepository();
    await repository.putAllLibrary([wholeMilk(), sucrose()]);
    expect(await repository.getLibraryEntry('sucrose')).toEqual({ id: 'sucrose', entry: library.sucrose });
    expect(await repository.getLibraryEntry('nothing-here')).toBeUndefined();
  });

  it('a second putAllLibrary upserts by id and leaves the records it does not name', async () => {
    const repository = createRepository();
    await repository.putAllLibrary([wholeMilk(), sucrose()]);

    const changed = sucrose();
    changed.entry.composition.pac *= 2;
    await repository.putAllLibrary([changed]);

    expect(await repository.getLibraryEntry('sucrose')).toEqual(changed);
    expect(await repository.getLibraryEntry('wholeMilk')).toEqual(wholeMilk());
    expect(await repository.listLibrary()).toHaveLength(2);
  });

  it('putAllLibrary rejects when a record cannot be cloned, and none of that call\'s records is written (review item 3)', async () => {
    const repository = createRepository();
    await repository.putAllLibrary([wholeMilk()]);

    // The function value cannot be structured-cloned: the second put throws
    // a DataCloneError after the sucrose put was already queued.
    await expect(
      repository.putAllLibrary([sucrose(), { id: 'bad', entry: { name: 'Bad', composition: {}, notClonable: () => {} } }]),
    ).rejects.toThrow();

    expect(await createRepository().listLibrary()).toEqual([wholeMilk()]);
  });
});

describe('seedLibraryIfEmpty, one transaction for the check and the write (D-04)', () => {
  const records = Object.entries(library).map(([id, entry]) => ({ id, entry }));

  it('on an empty library it writes every record and resolves true', async () => {
    expect(await createRepository().seedLibraryIfEmpty(records)).toBe(true);

    const held = await createRepository().listLibrary();
    expect(held).toHaveLength(Object.keys(library).length);
    for (const record of held) expect(record.entry).toEqual(library[record.id]);
  });

  it('on a library holding a record it writes nothing and resolves false', async () => {
    const existing = { id: 'existing-entry', entry: { name: 'Existing', composition: {} } };
    await createRepository().putAllLibrary([existing]);

    expect(await createRepository().seedLibraryIfEmpty(records)).toBe(false);
    expect(await createRepository().listLibrary()).toEqual([existing]);
  });

  it('two connections calling it at once on one empty database: exactly one writes', async () => {
    const results = await Promise.all([
      createRepository().seedLibraryIfEmpty(records),
      createRepository().seedLibraryIfEmpty(records),
    ]);
    expect(results.filter((result) => result === true)).toHaveLength(1);

    const held = await createRepository().listLibrary();
    expect(held).toHaveLength(Object.keys(library).length);
    expect(new Set(held.map((record) => record.id)).size).toBe(held.length);
  });

  it('a record the store cannot clone rejects the call and leaves the library empty, and the next call seeds it', async () => {
    const bad = { id: 'bad', entry: { name: 'Bad', composition: {}, notClonable: () => {} } };
    await expect(createRepository().seedLibraryIfEmpty([...records, bad])).rejects.toThrow();
    expect(await createRepository().listLibrary()).toEqual([]);

    expect(await createRepository().seedLibraryIfEmpty(records)).toBe(true);
    expect(await createRepository().listLibrary()).toHaveLength(records.length);
  });
});

// Two version ids whose id-derived codes are equal: the pair domain/sheetCode.test.js
// pins (a test file cannot be imported here, so the ids are repeated and the first
// case below proves they still collide).
const COLLIDING_ID_A = 'collide-1avm4ex8s';
const COLLIDING_ID_B = 'collide-1p5a0rvy0';

// A version as createChildVersion and createRecipe give it: its code derived from its id.
function makeVersion(id, overrides = {}) {
  return { id, recipeId: 'r1', versionLabel: id, sheetCode: codeFromVersionId(id), rows: [], method: [], ...overrides };
}

describe('createVersion, through the repository seam (CODE-01, D-04, D-04a)', () => {
  it('stands on a colliding pair of ids', () => {
    expect(COLLIDING_ID_A).not.toBe(COLLIDING_ID_B);
    expect(codeFromVersionId(COLLIDING_ID_A)).toBe(codeFromVersionId(COLLIDING_ID_B));
  });

  it('stores a version', async () => {
    const repository = createRepository();
    const version = makeVersion('v-new');
    await repository.createVersion(version);
    expect(await repository.getVersion('v-new')).toEqual(version);
  });

  it('refuses a second version whose code is the first one\'s, with a SheetCodeError, and keeps only the first', async () => {
    const repository = createRepository();
    const first = makeVersion(COLLIDING_ID_A);
    await repository.createVersion(first);

    const error = await repository.createVersion(makeVersion(COLLIDING_ID_B)).catch((e) => e);
    expect(error).toBeInstanceOf(SheetCodeError);
    expect(error.problems).toEqual([
      { kind: 'clash', code: first.sheetCode, versionId: COLLIDING_ID_A, otherVersionId: COLLIDING_ID_B },
    ]);
    expect(await repository.listVersions()).toEqual([first]);
  });

  it('refuses a version with no sheetCode with a TypeError and stores nothing', async () => {
    const repository = createRepository();
    const { sheetCode: _dropped, ...codeless } = makeVersion('v-codeless');
    await expect(repository.createVersion(codeless)).rejects.toThrow(TypeError);
    expect(await repository.listVersions()).toEqual([]);
  });

  it('refuses a version whose sheetCode is the lower-case form of a canonical code with a TypeError and stores nothing', async () => {
    const repository = createRepository();
    const version = makeVersion('v-lower');
    await expect(repository.createVersion({ ...version, sheetCode: version.sheetCode.toLowerCase() })).rejects.toThrow(TypeError);
    expect(await repository.listVersions()).toEqual([]);
  });
});

describe('saveVersion, through the repository seam (CODE-01, D-04b)', () => {
  it('stores a version whose stored record has the same code: its own code is not a clash', async () => {
    const repository = createRepository();
    const version = makeVersion('v-own');
    await repository.createVersion(version);
    const edited = { ...version, versionLabel: 'edited' };
    await repository.saveVersion(edited);
    expect(await repository.getVersion('v-own')).toEqual(edited);
  });

  it('refuses a version whose stored record has a different code, and leaves the stored record as it was', async () => {
    const repository = createRepository();
    const version = makeVersion('v-fixed');
    await repository.createVersion(version);

    const error = await repository.saveVersion({ ...version, sheetCode: 'ZZZZ-0000' }).catch((e) => e);
    expect(error).toBeInstanceOf(SheetCodeError);
    expect(error.problems).toEqual([
      { kind: 'changed', versionId: 'v-fixed', storedCode: version.sheetCode, incomingCode: 'ZZZZ-0000' },
    ]);
    expect(await repository.getVersion('v-fixed')).toEqual(version);
  });

  it('refuses a version whose code is another stored version\'s code', async () => {
    const repository = createRepository();
    const first = makeVersion(COLLIDING_ID_A);
    await repository.createVersion(first);
    // A different id with no stored record, carrying the first one's code.
    const error = await repository.saveVersion(makeVersion(COLLIDING_ID_B)).catch((e) => e);
    expect(error).toBeInstanceOf(SheetCodeError);
    expect(error.problems.map((p) => p.kind)).toEqual(['clash']);
    expect(await repository.listVersions()).toEqual([first]);
  });

  it('stores a version whose id has no stored record yet, with no changed problem', async () => {
    const repository = createRepository();
    const version = makeVersion('v-unseen');
    await repository.saveVersion(version);
    expect(await repository.getVersion('v-unseen')).toEqual(version);
  });
});

describe('two tabs creating at once (D-04a)', () => {
  it('stores exactly one of two versions whose ids derive the same code', async () => {
    const tabOne = createRepository();
    const tabTwo = createRepository();
    const results = await Promise.allSettled([
      tabOne.createVersion(makeVersion(COLLIDING_ID_A)),
      tabTwo.createVersion(makeVersion(COLLIDING_ID_B)),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(SheetCodeError);
    const stored = await tabOne.listVersions();
    expect(stored).toHaveLength(1);
    expect([COLLIDING_ID_A, COLLIDING_ID_B]).toContain(stored[0].id);
  });
});

describe('onBlocked, through the repository seam (WR-08)', () => {
  function holdOpen(version) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('sprinkles', version);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('versions', { keyPath: 'id' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function until(condition) {
    for (let i = 0; i < 200 && !condition(); i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    expect(condition()).toBe(true);
  }

  it('tells the listener while an older connection is held, calls a late listener at once, and opens when it closes', async () => {
    const held = await holdOpen(7);
    const repository = createRepository();

    const early = vi.fn();
    repository.onBlocked(early);
    await until(() => early.mock.calls.length > 0);
    expect(early).toHaveBeenCalledTimes(1);

    // Registration is sticky: the event already fired.
    const late = vi.fn();
    repository.onBlocked(late);
    expect(late).toHaveBeenCalledTimes(1);

    held.close();
    expect(await repository.listVersions()).toEqual([]);
  });
});

// A recipe and its root as the creation editor saves them (Phase 11, MAKE-10).
const CREATED_AT = '2026-10-26T12:00:00.000Z';
function createdPair({ recipeId = 'recipe-new', versionId = 'version-new-1', name = 'Plain base', fields = {} } = {}) {
  const rows = [
    rowFromLibraryRecord({ id: 'wholeMilk', entry: library.wholeMilk }, { id: 'row-a', grams: 500 }),
    rowFromLibraryRecord({ id: 'sucrose', entry: library.sucrose }, { id: 'row-b', grams: 100 }),
  ];
  return createRecipe({ name, versionLabel: 'first try', rows, ...fields }, { recipeId, versionId, now: CREATED_AT });
}

async function stores(repository) {
  return {
    recipes: await repository.listRecipes(),
    versions: await repository.listVersions(),
    batches: await repository.getAllBatches(),
    drafts: await repository.listDrafts(),
  };
}

describe('createRecipeWithVersion, through the repository seam (MAKE-10, T-11-07)', () => {
  it('stores the recipe and the version, and the create draft under the version id is gone', async () => {
    const repository = createRepository();
    const { recipe, version } = createdPair();
    await repository.saveDraft(makeDraft(version.id, { kind: 'create' }));
    await repository.saveDraft(makeDraft('other-version', { kind: 'create' }));

    await repository.createRecipeWithVersion({ recipe, version });

    expect(await repository.getRecipe(recipe.id)).toEqual(recipe);
    expect(await repository.getVersion(version.id)).toEqual(version);
    expect(await repository.getDraft(version.id)).toBeUndefined();
    // A draft under another id is another creation's, and stays.
    expect(await repository.getDraft('other-version')).toEqual(makeDraft('other-version', { kind: 'create' }));
  });

  it('writes neither the recipe nor the version when the version cannot be cloned, and the create draft stays', async () => {
    const repository = createRepository();
    const { recipe, version } = createdPair();
    const draft = makeDraft(version.id, { kind: 'create' });
    await repository.saveDraft(draft);
    const before = await stores(repository);

    // A function value cannot be structured-cloned: the version put throws a
    // DataCloneError after the recipe put was already queued.
    await expect(
      repository.createRecipeWithVersion({ recipe, version: { ...version, notClonable: () => {} } }),
    ).rejects.toThrow();

    expect(await stores(repository)).toEqual(before);
    expect(await repository.listRecipes()).toEqual([]);
    expect(await repository.listVersions()).toEqual([]);
    expect(await repository.getDraft(version.id)).toEqual(draft);
  });

  it('refuses a version whose Sheet code is a stored one, with a SheetCodeError, and stores nothing', async () => {
    const repository = createRepository();
    const first = createdPair({ recipeId: 'r-a', versionId: COLLIDING_ID_A });
    await repository.createRecipeWithVersion(first);
    const second = createdPair({ recipeId: 'r-b', versionId: COLLIDING_ID_B });
    const draft = makeDraft(COLLIDING_ID_B, { kind: 'create' });
    await repository.saveDraft(draft);
    const before = await stores(repository);

    const error = await repository.createRecipeWithVersion(second).catch((e) => e);
    expect(error).toBeInstanceOf(SheetCodeError);
    expect(await stores(repository)).toEqual(before);
    expect(await repository.getRecipe('r-b')).toBeUndefined();
  });

  it('refuses a version id that is already stored with a TypeError, and stores nothing', async () => {
    const repository = createRepository();
    const first = createdPair();
    await repository.createRecipeWithVersion(first);
    const again = createdPair({ recipeId: 'recipe-other', name: 'Another name' });
    const before = await stores(repository);

    await expect(repository.createRecipeWithVersion(again)).rejects.toThrow(TypeError);
    expect(await stores(repository)).toEqual(before);
    expect(await repository.getRecipe('recipe-other')).toBeUndefined();
  });
});

// Runs `action` and reports every unhandled rejection Node saw while it ran and a
// moment after: a hand-aborted transaction whose done promise nobody quieted
// would surface here (addresses review concern L672@d52488be).
async function unhandledDuring(action) {
  const seen = [];
  const listener = (reason) => seen.push(reason);
  process.on('unhandledRejection', listener);
  try {
    const result = await action();
    await new Promise((resolve) => setTimeout(resolve, 25));
    return { result, seen };
  } finally {
    process.off('unhandledRejection', listener);
  }
}

// A stored root, and the edited records an edit route would hand to
// saveFirstVersionOver: the same id, Sheet code and createdAt, new content.
async function storedRoot(repository) {
  const pair = createdPair();
  await repository.createRecipeWithVersion(pair);
  const expected = { version: await repository.getVersion(pair.version.id), recipe: await repository.getRecipe(pair.recipe.id) };
  return { pair, expected };
}

function editedFrom(expected, { name = 'Renamed base', label = 'second thoughts' } = {}) {
  const rows = structuredClone(expected.version.rows);
  rows[0].portions = [{ step: 1, grams: 450 }];
  return {
    recipe: { ...expected.recipe, name, description: 'Now with a description.' },
    version: {
      ...expected.version,
      versionLabel: label,
      sheetTitle: name,
      sheetDescription: 'Now with a description.',
      rows,
      method: [{ n: 1, leadIn: 'Warm', instruction: 'Warm the milk.', uses: ['row-a'], targets: [], removed: false }],
    },
  };
}

describe('saveFirstVersionOver, through the repository seam (STRUCT-04, D-03, D-06)', () => {
  it('writes over the same version with its id, Sheet code and createdAt, updates the recipe and deletes the kept edit draft', async () => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    await repository.saveDraft(makeDraft(expected.version.id, { kind: 'edit' }));
    const edited = editedFrom(expected);

    expect(await repository.saveFirstVersionOver({ ...edited, expected, draft: makeDraft(expected.version.id, { kind: 'edit' }) })).toEqual({ saved: true });

    const stored = await repository.getVersion(expected.version.id);
    expect(stored).toEqual(edited.version);
    expect(stored.sheetCode).toBe(expected.version.sheetCode);
    expect(stored.createdAt).toBe(expected.version.createdAt);
    expect(stored.rows[0].portions).toEqual([{ step: 1, grams: 450 }]);
    expect(await repository.getRecipe(expected.recipe.id)).toEqual(edited.recipe);
    expect(await repository.getDraft(expected.version.id)).toBeUndefined();
    expect(await repository.listVersions()).toHaveLength(1);
  });

  it("refuses 'has-batch' when a batch is stored for the version, writes nothing and keeps the edit draft", async () => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    const draft = makeDraft(expected.version.id, { kind: 'edit' });
    await repository.saveDraft(draft);
    await repository.saveBatch({ id: 'b1', versionId: expected.version.id });
    const before = await stores(repository);

    const { result, seen } = await unhandledDuring(() => repository.saveFirstVersionOver({ ...editedFrom(expected), expected }));

    expect(result).toEqual({ saved: false, reason: 'has-batch' });
    expect(seen).toEqual([]);
    expect(await stores(repository)).toEqual(before);
    expect(await repository.getDraft(expected.version.id)).toEqual(draft);
  });

  it("refuses 'has-child' when a version names it as parent", async () => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    await repository.createVersion(makeVersion('v-child', { parentVersionId: expected.version.id }));
    const before = await stores(repository);

    const { result, seen } = await unhandledDuring(() => repository.saveFirstVersionOver({ ...editedFrom(expected), expected }));

    expect(result).toEqual({ saved: false, reason: 'has-child' });
    expect(seen).toEqual([]);
    expect(await stores(repository)).toEqual(before);
  });

  it("refuses 'gone' when the version is no longer stored, and 'not-first' for a version with a parent", async () => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    const absent = editedFrom({ version: { ...expected.version, id: 'v-absent' }, recipe: expected.recipe });
    expect(await repository.saveFirstVersionOver({ ...absent, expected: { version: absent.version, recipe: expected.recipe } })).toEqual({
      saved: false,
      reason: 'gone',
    });

    const child = makeVersion('v-child2', { parentVersionId: expected.version.id });
    await repository.createVersion(child);
    expect(
      await repository.saveFirstVersionOver({
        recipe: expected.recipe,
        version: { ...child, versionLabel: 'edited' },
        expected: { version: child, recipe: expected.recipe },
      }),
    ).toEqual({ saved: false, reason: 'not-first' });
    expect(await repository.getVersion('v-child2')).toEqual(child);
  });

  it("refuses 'unlinked-row' when an active row has no library link", async () => {
    const repository = createRepository();
    const pair = createdPair();
    pair.version.rows[1].libraryId = null;
    await repository.createRecipeWithVersion(pair);
    const expected = { version: await repository.getVersion(pair.version.id), recipe: await repository.getRecipe(pair.recipe.id) };

    expect(await repository.saveFirstVersionOver({ ...editedFrom(expected), expected })).toEqual({ saved: false, reason: 'unlinked-row' });
    expect(await repository.getVersion(pair.version.id)).toEqual(expected.version);
  });

  it.each(['plan', 'record', 'amend', 'create'])(
    "refuses 'draft-held' when a %s draft holds the version's key, and leaves that draft untouched (T-11-47)",
    async (kind) => {
      const repository = createRepository();
      let expected;
      let foreign;
      if (kind === 'create') {
        // saveDraft refuses a create draft on a stored version (WR-01), so the
        // ghost this row pins is seeded the way an older build left it: the
        // draft first, then the root, with createRecipeWithVersion's delete skipped.
        const pair = createdPair();
        foreign = makeDraft(pair.version.id, { kind });
        await repository.saveDraft(foreign);
        await repository.saveRecipe(pair.recipe);
        await repository.createVersion(pair.version);
        expected = { version: await repository.getVersion(pair.version.id), recipe: await repository.getRecipe(pair.recipe.id) };
      } else {
        ({ expected } = await storedRoot(repository));
        // Another tab opened a pen on the version after the edit opened.
        foreign = makeDraft(expected.version.id, { kind });
        await repository.saveDraft(foreign);
      }
      const before = await stores(repository);

      const { result, seen } = await unhandledDuring(() => repository.saveFirstVersionOver({ ...editedFrom(expected), expected }));

      expect(result).toEqual({ saved: false, reason: 'draft-held' });
      expect(seen).toEqual([]);
      expect(await stores(repository)).toEqual(before);
      expect(await repository.getDraft(expected.version.id)).toEqual(foreign);
    },
  );

  it("refuses 'changed' when another tab saved over the version since expected was read (T-11-48)", async () => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    // Another edit tab saved first.
    const other = editedFrom(expected, { label: 'the other tab' });
    expect(await repository.saveFirstVersionOver({ ...other, expected })).toEqual({ saved: true });
    const before = await stores(repository);

    const { result, seen } = await unhandledDuring(() => repository.saveFirstVersionOver({ ...editedFrom(expected), expected }));

    expect(result).toEqual({ saved: false, reason: 'changed' });
    expect(seen).toEqual([]);
    expect(await stores(repository)).toEqual(before);
    expect((await repository.getVersion(expected.version.id)).versionLabel).toBe('the other tab');
  });

  it("refuses 'changed' when the recipe was renamed since expected was read", async () => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    await repository.saveRecipe({ ...expected.recipe, name: 'Renamed elsewhere' });
    const before = await stores(repository);

    expect(await repository.saveFirstVersionOver({ ...editedFrom(expected), expected })).toEqual({ saved: false, reason: 'changed' });
    expect(await stores(repository)).toEqual(before);
  });

  it('rejects with a TypeError, writing nothing, when the incoming Sheet code or createdAt differs from the stored one (T-11-09)', async () => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    const edited = editedFrom(expected);
    const before = await stores(repository);

    await expect(
      repository.saveFirstVersionOver({ recipe: edited.recipe, version: { ...edited.version, sheetCode: 'ZZZZ-0000' }, expected }),
    ).rejects.toThrow(TypeError);
    await expect(
      repository.saveFirstVersionOver({ recipe: edited.recipe, version: { ...edited.version, createdAt: '2020-01-01T00:00:00.000Z' }, expected }),
    ).rejects.toThrow(TypeError);
    expect(await stores(repository)).toEqual(before);
  });

  it('rejects with a TypeError when no expected records are given', async () => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    const edited = editedFrom(expected);
    await expect(repository.saveFirstVersionOver(edited)).rejects.toThrow(TypeError);
    await expect(repository.saveFirstVersionOver({ ...edited, expected: { version: expected.version } })).rejects.toThrow(TypeError);
    expect(await repository.getVersion(expected.version.id)).toEqual(expected.version);
  });

  it('rejects, writing nothing, when the incoming version cannot be cloned, and the edit draft stays', async () => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    const draft = makeDraft(expected.version.id, { kind: 'edit' });
    await repository.saveDraft(draft);
    const edited = editedFrom(expected);
    const before = await stores(repository);

    await expect(
      repository.saveFirstVersionOver({ recipe: edited.recipe, version: { ...edited.version, notClonable: () => {} }, expected }),
    ).rejects.toThrow();

    expect(await stores(repository)).toEqual(before);
    expect(await repository.getDraft(expected.version.id)).toEqual(draft);
  });
});

describe('saveVersion with expected, through the repository seam (T-11-63)', () => {
  function penFieldsOf(version, versionLabel) {
    return {
      versionLabel,
      reason: null,
      citedBatchId: null,
      rows: structuredClone(version.rows),
      method: structuredClone(version.method),
      sheetTitle: version.sheetTitle,
      sheetDescription: version.sheetDescription,
      authored: structuredClone(version.authored),
    };
  }

  it('writes the version when the stored one is still the record the writer read and has no batch', async () => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    const updated = saveOverVersion(expected.version, penFieldsOf(expected.version, 'pen label'));

    await repository.saveVersion(updated, { expected: expected.version });

    expect(await repository.getVersion(updated.id)).toEqual(updated);
  });

  it('writes as it always did when called without expected', async () => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    const edited = { ...expected.version, versionLabel: 'no guard' };
    await repository.saveVersion(edited);
    expect(await repository.getVersion(edited.id)).toEqual(edited);
  });

  it("throws a VersionChangedError 'changed' for a stale pen after the editor saved first, and the stored version stays the editor's", async () => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    // The pen's page read V0; another tab's edit route then saved V1 over it.
    const edited = editedFrom(expected);
    expect(await repository.saveFirstVersionOver({ ...edited, expected })).toEqual({ saved: true });
    const stale = saveOverVersion(expected.version, penFieldsOf(expected.version, 'stale pen'));

    const { result, seen } = await unhandledDuring(() => repository.saveVersion(stale, { expected: expected.version }).catch((e) => e));

    expect(result).toBeInstanceOf(VersionChangedError);
    expect(result.name).toBe('VersionChangedError');
    expect(result.reason).toBe('changed');
    expect(result.versionId).toBe(expected.version.id);
    expect(seen).toEqual([]);
    expect(await repository.getVersion(expected.version.id)).toEqual(edited.version);
  });

  it("throws 'has-batch' when a batch was stored for the version after expected was read, writing nothing", async () => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    await repository.saveBatch({ id: 'b1', versionId: expected.version.id });
    const updated = saveOverVersion(expected.version, penFieldsOf(expected.version, 'churned'));

    const { result, seen } = await unhandledDuring(() => repository.saveVersion(updated, { expected: expected.version }).catch((e) => e));

    expect(result).toBeInstanceOf(VersionChangedError);
    expect(result.reason).toBe('has-batch');
    expect(seen).toEqual([]);
    expect(await repository.getVersion(expected.version.id)).toEqual(expected.version);
  });

  it("throws 'has-child' when a stored version names the version as its parent, writing nothing", async () => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    await repository.createVersion(makeVersion('v-child', { parentVersionId: expected.version.id }));
    const before = await stores(repository);
    const updated = saveOverVersion(expected.version, penFieldsOf(expected.version, 'over a parent'));

    const { result, seen } = await unhandledDuring(() => repository.saveVersion(updated, { expected: expected.version }).catch((e) => e));

    expect(result).toBeInstanceOf(VersionChangedError);
    expect(result.reason).toBe('has-child');
    expect(result.versionId).toBe(expected.version.id);
    expect(seen).toEqual([]);
    expect(await stores(repository)).toEqual(before);
    expect(await repository.getVersion(expected.version.id)).toEqual(expected.version);
  });

  it("answers 'has-child' before the Sheet code rule is read", async () => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    await repository.createVersion(makeVersion('v-child', { parentVersionId: expected.version.id }));
    const updated = { ...saveOverVersion(expected.version, penFieldsOf(expected.version, 'over a parent')), sheetCode: 'ZZZZ-0000' };

    const error = await repository.saveVersion(updated, { expected: expected.version }).catch((e) => e);

    expect(error).toBeInstanceOf(VersionChangedError);
    expect(error.reason).toBe('has-child');
  });

  it("throws 'gone' when no version is stored under the id", async () => {
    const repository = createRepository();
    const version = makeVersion('v-never-stored');
    const error = await repository.saveVersion(version, { expected: version }).catch((e) => e);
    expect(error).toBeInstanceOf(VersionChangedError);
    expect(error.reason).toBe('gone');
    expect(await repository.listVersions()).toEqual([]);
  });
});

describe('a version’s one draft key is guarded by family (T-11-46, D-06)', () => {
  const edit = (id = 'v-guard') => makeDraft(id, { kind: 'edit' });
  const plan = (id = 'v-guard') => makeDraft(id, { kind: 'plan' });
  const record = (id = 'v-guard') => makeDraft(id, { kind: 'record' });
  // An edit draft is written only over a stored version (261115-htp).
  async function storeGuardVersions(repository) {
    await repository.createVersion(makeVersion('v-guard'));
    await repository.createVersion(makeVersion('v-other'));
  }

  it('saveDraft of a record draft over a stored edit draft writes nothing and resolves false', async () => {
    const repository = createRepository();
    await storeGuardVersions(repository);
    await repository.saveDraft(edit());
    expect(await repository.saveDraft(record())).toBe(false);
    expect(await repository.getDraft('v-guard')).toEqual(edit());
  });

  it('saveDraft of an edit draft over a stored plan draft writes nothing and resolves false', async () => {
    const repository = createRepository();
    await storeGuardVersions(repository);
    await repository.saveDraft(plan());
    expect(await repository.saveDraft(edit())).toBe(false);
    expect(await repository.getDraft('v-guard')).toEqual(plan());
  });

  it('saveDraft within one family writes and resolves true, as does saveDraft on an empty key', async () => {
    const repository = createRepository();
    await storeGuardVersions(repository);
    expect(await repository.saveDraft(plan())).toBe(true);
    expect(await repository.saveDraft(record())).toBe(true);
    expect(await repository.getDraft('v-guard')).toEqual(record());
    expect(await repository.saveDraft(makeDraft('v-amend', { kind: 'amend' }))).toBe(true);
    expect(await repository.saveDraft(edit('v-other'))).toBe(true);
    expect(await repository.saveDraft(edit('v-other'))).toBe(true);
  });

  it('deleteDraft names a kind and deletes only a stored draft of that kind’s family', async () => {
    const repository = createRepository();
    await storeGuardVersions(repository);
    await repository.saveDraft(edit());
    // Another tab’s batch save discards its pen’s draft: the kept edit stays.
    expect(await repository.deleteDraft('v-guard', 'record')).toBe(false);
    expect(await repository.getDraft('v-guard')).toEqual(edit());
    expect(await repository.deleteDraft('v-guard', 'edit')).toBe(true);
    expect(await repository.getDraft('v-guard')).toBeUndefined();

    await repository.saveDraft(plan());
    expect(await repository.deleteDraft('v-guard', 'edit')).toBe(false);
    expect(await repository.getDraft('v-guard')).toEqual(plan());
    expect(await repository.deleteDraft('v-guard', 'amend')).toBe(true);
    expect(await repository.getDraft('v-guard')).toBeUndefined();
  });

  it('saveDraft of an edit draft for a version id no version has writes nothing and resolves false (261115-htp)', async () => {
    const repository = createRepository();
    expect(await repository.saveDraft(edit('v-no-version'))).toBe(false);
    expect(await repository.getDraft('v-no-version')).toBeUndefined();
  });

  it('deleteDraft on an empty key resolves false', async () => {
    expect(await createRepository().deleteDraft('v-nothing', 'plan')).toBe(false);
  });

  // 261224-gjd: Discard deletes exactly the record whose words are on the page.
  it('deleteDraft with a shown record deletes only an equal one, in its one transaction', async () => {
    const repository = createRepository();
    await storeGuardVersions(repository);
    const shown = plan();
    await repository.saveDraft({ ...shown, updatedAt: '2030-01-01T00:00:00.000Z' });
    expect(await repository.deleteDraft('v-guard', 'plan', shown)).toBe(false);
    expect(await repository.getDraft('v-guard')).toEqual({ ...shown, updatedAt: '2030-01-01T00:00:00.000Z' });
    await repository.saveDraft(shown);
    expect(await repository.deleteDraft('v-guard', 'edit', shown)).toBe(false);
    expect(await repository.getDraft('v-guard')).toEqual(shown);
    expect(await repository.deleteDraft('v-guard', 'plan', structuredClone(shown))).toBe(true);
    expect(await repository.getDraft('v-guard')).toBeUndefined();
    expect(await repository.deleteDraft('v-guard', 'plan', shown)).toBe(false);
  });

  it('a delete of a shown draft whose transaction aborts leaves it stored', async () => {
    const repository = createRepository();
    await storeGuardVersions(repository);
    await repository.saveDraft(plan());
    const real = IDBObjectStore.prototype.delete;
    const spy = vi.spyOn(IDBObjectStore.prototype, 'delete').mockImplementation(function cut(key) {
      const request = real.call(this, key);
      this.transaction.abort();
      return request;
    });
    await expect(repository.deleteDraft('v-guard', 'plan', plan())).rejects.toBeDefined();
    spy.mockRestore();
    expect(await repository.getDraft('v-guard')).toEqual(plan());
  });

});

// A create draft written after another tab saved the creation would be a ghost no
// Save can clear, which hides Edit and refuses Import, so saveDraft refuses it in
// the same transaction that reads the versions.
describe('a create draft is refused once its version is stored (WR-01)', () => {
  it('saveDraft of a create draft after another tab saved the creation writes nothing and resolves false', async () => {
    const tabA = createRepository();
    const tabB = createRepository();
    const pair = createdPair();
    await tabB.saveDraft(makeDraft(pair.version.id, { kind: 'create' }));
    await tabA.createRecipeWithVersion(pair);

    const { result, seen } = await unhandledDuring(() =>
      tabB.saveDraft(makeDraft(pair.version.id, { kind: 'create', fields: { note: 'typed in B after A saved' } })),
    );

    expect(result).toBe(false);
    expect(seen).toEqual([]);
    expect(await tabB.getDraft(pair.version.id)).toBeUndefined();
    expect(await tabB.listDrafts()).toEqual([]);
  });

  it('saveDraft of a create draft on an id no version holds still writes', async () => {
    const repository = createRepository();
    const draft = makeDraft('v-free', { kind: 'create' });
    expect(await repository.saveDraft(draft)).toBe(true);
    expect(await repository.getDraft('v-free')).toEqual(draft);
  });

  it.each(['plan', 'edit'])('saveDraft of a %s draft on a stored version still writes', async (kind) => {
    const repository = createRepository();
    const pair = createdPair();
    await repository.createRecipeWithVersion(pair);
    const draft = makeDraft(pair.version.id, { kind });
    expect(await repository.saveDraft(draft)).toBe(true);
    expect(await repository.getDraft(pair.version.id)).toEqual(draft);
  });
});

// A raw read of one drafts record on a raw connection.
function readDraft(connection, versionId) {
  return new Promise((resolve, reject) => {
    const request = connection.transaction('drafts').objectStore('drafts').get(versionId);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

describe('a Save ends its draft in the same write', () => {
  const batch = { id: 'b1', versionId: 'v1', note: 'first' };
  const draftFor = (versionId, kind) => makeDraft(versionId, { kind });

  // Each Save with what it needs stored first, the draft of the form that made it, and the record it writes.
  const SAVES = [
    {
      name: 'saveBatch, a new batch',
      draft: draftFor('v1', 'record'),
      prepare: async () => {},
      save: (repository, options) => repository.saveBatch(batch, options),
      wrote: async (repository) => (await repository.getBatch('b1'))?.note === 'first',
    },
    {
      name: 'saveBatch with expected, a correction',
      draft: draftFor('v1', 'amend'),
      prepare: (repository) => repository.saveBatch(batch),
      save: (repository, options) => repository.saveBatch({ ...batch, note: 'corrected' }, { ...options, expected: batch }),
      wrote: async (repository) => (await repository.getBatch('b1'))?.note === 'corrected',
    },
    {
      name: 'createVersion',
      draft: draftFor('v-parent', 'plan'),
      prepare: async () => {},
      save: (repository, options) => repository.createVersion(makeVersion('v-new'), options),
      wrote: async (repository) => Boolean(await repository.getVersion('v-new')),
    },
    {
      name: 'saveVersion',
      draft: draftFor('v-over', 'plan'),
      prepare: (repository) => repository.createVersion(makeVersion('v-over')),
      save: (repository, options) => repository.saveVersion(makeVersion('v-over', { versionLabel: 'over' }), options),
      wrote: async (repository) => (await repository.getVersion('v-over'))?.versionLabel === 'over',
    },
    {
      name: 'saveVersion with expected',
      draft: draftFor('v-over', 'plan'),
      prepare: (repository) => repository.createVersion(makeVersion('v-over')),
      save: (repository, options) => repository.saveVersion(makeVersion('v-over', { versionLabel: 'over' }), { ...options, expected: makeVersion('v-over') }),
      wrote: async (repository) => (await repository.getVersion('v-over'))?.versionLabel === 'over',
    },
  ];

  // The repository with what a Save needs, and a count of the draft listeners' calls from here on.
  async function prepared({ prepare, draft }, stored = draft) {
    const repository = createRepository();
    await prepare(repository);
    await repository.saveDraft(stored);
    const told = vi.fn();
    repository.subscribeDraftChange(told);
    return { repository, told };
  }

  it.each(SAVES)('$name removes the draft it is given, with the record, and tells the draft listeners once', async (one) => {
    const { repository, told } = await prepared(one);
    await one.save(repository, { draft: one.draft });
    expect([await one.wrote(repository), await repository.getDraft(one.draft.versionId), told.mock.calls.length]).toEqual([true, undefined, 1]);
  });

  it.each(SAVES)('$name leaves a stored draft that differs in one leaf', async (one) => {
    const changed = { ...one.draft, fields: { ...one.draft.fields, note: 'typed in another window' } };
    const { repository, told } = await prepared(one, changed);
    await one.save(repository, { draft: one.draft });
    expect([await one.wrote(repository), await repository.getDraft(one.draft.versionId), told.mock.calls.length]).toEqual([true, changed, 0]);
  });

  it.each(SAVES)('$name leaves the stored draft when none is named', async (one) => {
    const { repository, told } = await prepared(one);
    await one.save(repository, {});
    expect([await one.wrote(repository), await repository.getDraft(one.draft.versionId), told.mock.calls.length]).toEqual([true, one.draft, 0]);
  });

  it('a save over a version that has changed leaves the draft and the version as they were', async () => {
    const repository = createRepository();
    const stored = makeVersion('v-over', { versionLabel: 'saved since' });
    await repository.createVersion(stored);
    const draft = draftFor('v-over', 'plan');
    await repository.saveDraft(draft);
    const error = await repository
      .saveVersion(makeVersion('v-over', { versionLabel: 'stale' }), { expected: makeVersion('v-over'), draft })
      .catch((e) => e);
    expect(error).toBeInstanceOf(VersionChangedError);
    expect([await repository.getVersion('v-over'), await repository.getDraft('v-over')]).toEqual([stored, draft]);
  });

  it('a Sheet code clash leaves the draft and stores no version', async () => {
    const repository = createRepository();
    await repository.createVersion(makeVersion(COLLIDING_ID_A));
    const draft = draftFor('v-parent', 'plan');
    await repository.saveDraft(draft);
    const error = await repository.createVersion(makeVersion(COLLIDING_ID_B), { draft }).catch((e) => e);
    expect(error).toBeInstanceOf(SheetCodeError);
    expect([await repository.getVersion(COLLIDING_ID_B), await repository.getDraft('v-parent')]).toEqual([undefined, draft]);
  });

  it.each([
    ['a new batch', undefined],
    ['a correction', batch],
  ])('%s the store cannot clone leaves the draft and the batch as they were', async (_name, expected) => {
    const repository = createRepository();
    if (expected) await repository.saveBatch(expected);
    const draft = draftFor('v1', 'record');
    await repository.saveDraft(draft);
    const { result, seen } = await unhandledDuring(() =>
      repository.saveBatch({ ...batch, note: 'unstorable', notClonable: () => {} }, { expected, draft }).catch((e) => e),
    );
    expect([result.name, seen]).toEqual(['DataCloneError', []]);
    expect([await repository.getBatch('b1'), await repository.getDraft('v1')]).toEqual([expected, draft]);
  });

  it('a correction whose merge takes nothing writes no batch and tells no store listener, and the draft goes', async () => {
    const repository = createRepository();
    const since = { ...batch, note: 'changed on another device' };
    await repository.saveBatch(since);
    const draft = draftFor('v1', 'amend');
    await repository.saveDraft(draft);
    const put = vi.fn();
    const told = vi.fn();
    repository.subscribeStoreChange(put);
    repository.subscribeDraftChange(told);
    expect(await repository.saveBatch(batch, { expected: batch, draft })).toBe('b1');
    expect([await repository.getBatch('b1'), await repository.getDraft('v1')]).toEqual([since, undefined]);
    expect([put.mock.calls.length, told.mock.calls.length]).toEqual([0, 1]);
  });

  it('two Saves naming one draft, started together, both write, and the draft goes', async () => {
    const repository = createRepository();
    const draft = draftFor('v1', 'record');
    await repository.saveDraft(draft);
    const { result, seen } = await unhandledDuring(() =>
      Promise.all([repository.saveBatch(batch, { draft }), repository.saveBatch({ ...batch, id: 'b2' }, { draft })]),
    );
    expect([result, seen]).toEqual([['b1', 'b2'], []]);
    expect([(await repository.getAllBatches()).map((one) => one.id), await repository.getDraft('v1')]).toEqual([['b1', 'b2'], undefined]);
  });

  it.each([
    ['removes the edit draft it is given', false],
    ['leaves an edit draft changed since', true],
  ])('saveFirstVersionOver %s', async (_name, changedSince) => {
    const repository = createRepository();
    const { expected } = await storedRoot(repository);
    const draft = makeDraft(expected.version.id, { kind: 'edit' });
    const changed = { ...draft, fields: { ...draft.fields, note: 'typed in another window' } };
    await repository.saveDraft(changedSince ? changed : draft);
    expect(await repository.saveFirstVersionOver({ ...editedFrom(expected), expected, draft })).toEqual({ saved: true });
    expect(await repository.getDraft(expected.version.id)).toEqual(changedSince ? changed : undefined);
  });
});

describe('stepping aside for a newer database version, through the repository seam', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('a hook registered through the seam writes a draft before the store steps aside', async () => {
    const repository = createRepository();
    // main.jsx registers after the import has started the open: the same order here.
    repository.beforeStepAside(() => repository.saveDraft(makeDraft('stepping-aside')));
    await repository.getDraft('nothing-here');
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });

    const newer = await new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION + 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    expect(await readDraft(newer, 'stepping-aside')).toEqual(makeDraft('stepping-aside'));
    expect(reload).toHaveBeenCalledTimes(1);
    newer.close();
  });

  it('the second hook is asked what holds after the first has answered', async () => {
    const repository = createRepository();
    const order = [];
    let answer;
    repository.beforeStepAside(
      () =>
        new Promise((resolve) => {
          order.push('flush asked');
          answer = () => {
            order.push('flush answered');
            resolve();
          };
        }),
      () => {
        order.push('held asked');
        return null;
      },
    );
    await repository.getDraft('nothing-here');
    vi.stubGlobal('location', { reload: vi.fn() });

    const opening = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION + 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await vi.waitFor(() => expect(order).toEqual(['flush asked']));
    answer();
    (await opening).close();
    expect(order).toEqual(['flush asked', 'flush answered', 'held asked']);
  });
});

// ------------------------------------------------------------------------------------------------------------
// Phase 17, plan 17-06 task 3: To look at, Clear, and an import sent on as changes
// ------------------------------------------------------------------------------------------------------------
describe('To look at, Clear and an import as waiting changes (plan 17-06)', () => {
  const coconut = () => structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === 'coconut'));
  const baseRow = (tbl, record, seq) => ({ key: `${tbl}:${record.id}`, tbl, id: record.id, rev: 1, seq, base: structuredClone(record) });

  async function joinedCoconut() {
    const { recipe, versions, batches } = coconut();
    const repository = createRepository();
    await repository.applyFirstCopy({
      recipes: [recipe],
      versions,
      batches,
      bases: [baseRow('recipes', recipe, 1), ...versions.map((v, i) => baseRow('versions', v, 2 + i)), ...batches.map((b, i) => baseRow('batches', b, 4 + i))],
      state: { key: 'device', dataVersion: 1, cursor: 10, copiedAt: '2026-12-16T09:00:00.000Z' },
    });
    return { repository, recipe, versions, batches };
  }
  const keptItem = (keptId, tbl, id, why, seq, clearedAt = null) => ({ kind: 'kept', keptId, tbl, id, why, seq, body: '{}', clearedAt });
  const withClock = async (ms, work) => {
    const spy = vi.spyOn(Date, 'now').mockReturnValue(ms);
    try {
      return await work();
    } finally {
      spy.mockRestore();
    }
  };

  it('lists a clash kept row, a late-batch kept row, an unsent note and a set-aside note with their words fields, newest first by keptAt and createdAt (K47)', async () => {
    const { repository, recipe, versions, batches } = await joinedCoconut();
    await withClock(1000, () => repository.applyPulled({ items: [keptItem('k-clash', 'batches', batches[0].id, 'clash', 20)], cursor: 20, next: false }));
    await withClock(3000, () => repository.applyPulled({ items: [keptItem('k-late', 'versions', versions[0].id, 'late-batch', 21)], cursor: 21, next: false }));
    const edited = { ...versions[1], sheetTitle: 'Refused words' };
    await repository.saveVersion(edited);
    await withClock(4000, () =>
      repository.applySent([{ tbl: 'versions', id: edited.id, opKey: 'op', body: JSON.stringify(edited) }], [{ opKey: 'op', outcome: 'refused', reason: 'sheetcode' }]),
    );
    await withClock(2000, () =>
      repository.applyPulled({ items: [{ kind: 'record', tbl: 'recipes', id: 'r-bad', rev: 1, seq: 22, body: JSON.stringify({ id: 'r-bad', name: 'Bad one' }) }], cursor: 22, next: false }),
    );

    const entries = await repository.lookAtEntries();
    expect(entries.map((entry) => entry.kind)).toEqual(['unsent', 'late', 'setAside', 'clash']);
    const [unsent, late, setAside, clash] = entries;
    expect(unsent).toMatchObject({ tbl: 'versions', id: edited.id, recipeName: recipe.name, versionLabel: versions[1].versionLabel, ordinal: 2, lock: null });
    expect(unsent.route).toEqual({ recipeId: recipe.id, versionId: edited.id, batchId: null });
    expect(late).toMatchObject({ tbl: 'versions', id: versions[0].id, lock: 'batch', ordinal: 1 });
    expect(setAside).toMatchObject({ tbl: 'recipes', id: 'r-bad', recipeName: 'Bad one', route: null });
    expect(clash).toMatchObject({ tbl: 'batches', id: batches[0].id, recipeName: recipe.name, churnDate: batches[0].churn.churnDate, route: { recipeId: recipe.id, versionId: versions[0].id, batchId: batches[0].id } });
  });

  it('a cleared kept row, a clearPending row and a cleared note are not listed', async () => {
    const { repository, versions } = await joinedCoconut();
    await repository.applyPulled({
      items: [
        keptItem('k-cleared', 'versions', versions[0].id, 'clash', 20, '2026-12-16T10:00:00.000Z'),
        keptItem('k-pending', 'versions', versions[0].id, 'clash', 21),
        keptItem('k-listed', 'versions', versions[0].id, 'late-child', 22),
      ],
      cursor: 22,
      next: false,
    });
    const pending = (await repository.lookAtEntries()).find((entry) => entry.key === 'k-pending');
    await repository.clearEntry(pending);
    expect((await repository.lookAtEntries()).map((entry) => entry.key)).toEqual(['k-listed']);
    expect((await repository.lookAtEntries())[0]).toMatchObject({ kind: 'late', lock: 'child' });
  });

  it('gives ordinal null for a version whose recipe is not on the device, and a set-aside body with a numeric name lists with recipeName null and no throw (K13, C38)', async () => {
    const { repository, recipe, versions } = await joinedCoconut();
    await repository.applyPulled({ items: [keptItem('k-gone', 'versions', 'v-elsewhere', 'clash', 20)], cursor: 20, next: false });
    await repository.applyPulled({
      items: [{ kind: 'record', tbl: 'recipes', id: 'r-num', rev: 1, seq: 21, body: JSON.stringify({ id: 'r-num', name: 12, description: '' }) }],
      cursor: 21,
      next: false,
    });
    const entries = await repository.lookAtEntries();
    expect(entries.find((entry) => entry.key === 'k-gone')).toMatchObject({ ordinal: null, recipeName: null, versionLabel: null });
    expect(entries.find((entry) => entry.key === 'setAside:recipes:r-num')).toMatchObject({ kind: 'setAside', recipeName: null });
    expect(recipe && versions).toBeTruthy();
  });

  // 261226-tis (bug-sync-set-aside-version-has-no-name): a kept copy of a record that is not on this device is named
  // from its own body.
  const keptCopy = (keptId, id, why, seq, fields) => ({ ...keptItem(keptId, 'versions', id, why, seq), body: JSON.stringify({ id, ...fields }) });

  it('names a late edit of a version that is not on this device by its recipe and the label of the kept copy', async () => {
    const { repository, recipe } = await joinedCoconut();
    const copy = keptCopy('k-late', 'v-elsewhere', 'late-child', 20, { recipeId: recipe.id, versionLabel: 'less sugar' });
    await repository.applyPulled({ items: [copy], cursor: 20, next: false });
    const [entry] = await repository.lookAtEntries();
    expect(entry).toMatchObject({ kind: 'late', recipeName: recipe.name, versionLabel: 'less sugar', ordinal: null, route: null });
    expect(entryWords(entry).what).toBe(`${recipe.name}, less sugar`);
  });

  it('keeps the label of a kept copy whose recipe is not on this device either', async () => {
    const { repository } = await joinedCoconut();
    const copy = keptCopy('k-late', 'v-elsewhere', 'late-child', 20, { recipeId: 'r-elsewhere', versionLabel: 'less sugar' });
    await repository.applyPulled({ items: [copy], cursor: 20, next: false });
    const [entry] = await repository.lookAtEntries();
    expect(entry).toMatchObject({ recipeName: null, versionLabel: 'less sugar', ordinal: null });
  });

  it("names a version that is on this device from its record, not from the kept copy's body", async () => {
    const { repository, recipe, versions } = await joinedCoconut();
    const copy = keptCopy('k-late', versions[0].id, 'late-batch', 20, { recipeId: recipe.id, versionLabel: 'another label' });
    await repository.applyPulled({ items: [copy], cursor: 20, next: false });
    const [entry] = await repository.lookAtEntries();
    expect(entry).toMatchObject({ recipeName: recipe.name, versionLabel: versions[0].versionLabel, ordinal: 1 });
    expect(entry.route).toEqual({ recipeId: recipe.id, versionId: versions[0].id, batchId: null });
  });

  it('a set-aside note whose incoming body is not an object still lists', async () => {
    const { repository } = await joinedCoconut();
    await repository.applyPulled({ items: [{ kind: 'record', tbl: 'versions', id: 'v-text', rev: 1, seq: 20, body: '"just text"' }], cursor: 20, next: false });
    const [entry] = await repository.lookAtEntries();
    expect(entry).toMatchObject({ kind: 'setAside', tbl: 'versions', id: 'v-text', recipeName: null, versionLabel: null, churnDate: null });
  });

  it('clearEntry sets clearPending on a kept row and pendingClears lists its id; on a note it sets cleared; neither is counted as waiting', async () => {
    const { repository, versions } = await joinedCoconut();
    await repository.applyPulled({ items: [keptItem('k1', 'versions', versions[0].id, 'clash', 20)], cursor: 20, next: false });
    const edited = { ...versions[1], sheetTitle: 'Refused words' };
    await repository.saveVersion(edited);
    await repository.applySent([{ tbl: 'versions', id: edited.id, opKey: 'op', body: JSON.stringify(edited) }], [{ opKey: 'op', outcome: 'refused', reason: 'sheetcode' }]);
    const entries = await repository.lookAtEntries();
    const kept = entries.find((entry) => entry.source === 'kept');
    const note = entries.find((entry) => entry.source === 'note');
    await repository.clearEntry(kept);
    await repository.clearEntry(note);
    expect(await repository.pendingClears()).toEqual(['k1']);
    expect(await repository.lookAtEntries()).toEqual([]);
    expect(await repository.waitingChanges()).toEqual([]);
    expect(await repository.waitingCount()).toBe(0);
    // Nothing was deleted: the kept row and the note are still stored, and the record is still on the device.
    expect(await repository.getVersion(edited.id)).toEqual(edited);
  });

  it('an import of a file whose version differs from this device base is no change at all, and a new record is one (261225-041)', async () => {
    const { repository, recipe, versions, batches } = await joinedCoconut();
    const changedVersion = { ...structuredClone(versions[1]), sheetTitle: 'From a file' };
    const file = storeFileOf({ recipes: [recipe], versions: [structuredClone(versions[0]), changedVersion], batches: structuredClone(batches) });
    expect((await importStore(repository, file)).ok).toBe(true);
    expect(await repository.waitingChanges()).toEqual([]);
    expect(await repository.getVersion(changedVersion.id)).toEqual(versions[1]);

    const added = { ...structuredClone(recipe), id: 'added-recipe' };
    file.recipes.push(added);
    expect((await importStore(repository, file)).ok).toBe(true);
    expect(await repository.waitingChanges()).toEqual([{ tbl: 'recipes', id: added.id, baseRev: 0, body: added }]);
    // The import deleted nothing.
    expect(await repository.getAllBatches()).toHaveLength(batches.length);
  });
});
