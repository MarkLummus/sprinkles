// The first copy end to end: a device takes the whole copy from a protocol-true fake central store
// (tests/fake-central.js) into a real IndexedDB (fake-indexeddb). No real network call is made. Every
// way the run can end is named, and in each one that is not ready the device is as it was (SYNC-02,
// STORE-04; review K38 to K42, round 2 A18 to A21, F15, D-10, D-12, D-13).
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, it, beforeEach, expect } from 'vitest';
import { createRepository } from '../store/repository.js';
import { seedIfEmpty } from '../store/seed.js';
import { DB_NAME } from '../store/db.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { DATA_VERSION } from '../domain/dataVersion.js';
import { fakeCentral, seedRecords } from '../../tests/fake-central.js';
import { createClient } from './client.js';
import { runFirstCopy, wholeCopyProblems } from './firstCopy.js';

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

// The device as a maker who has used it holds it: every seed record its own, in the reference tables too.
async function seededDevice() {
  const repository = createRepository();
  await seedIfEmpty(repository);
  return repository;
}

const STORES = ['recipes', 'versions', 'batches', 'drafts', 'library', 'machines', 'styles', 'scales', 'problems', 'syncMeta', 'syncState'];

// Every store of the database, read raw, so a snapshot sees what the repository does not expose.
function snapshot() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(STORES, 'readonly');
      const reads = STORES.map((name) => tx.objectStore(name).getAll());
      tx.oncomplete = () => {
        db.close();
        resolve(Object.fromEntries(STORES.map((name, index) => [name, reads[index].result])));
      };
      tx.onerror = () => reject(tx.error);
    };
  });
}

// The seed records, edited. `edit` gets the array of { tbl, id, body } with each body parsed, and returns
// the array to serve; bodies go back to strings after.
function served(edit) {
  const parsed = seedRecords().map((record) => ({ ...record, body: JSON.parse(record.body) }));
  return edit(parsed).map((record) => ({ ...record, body: JSON.stringify(record.body) }));
}
const withBody = (records, tbl, id, change) =>
  records.map((record) => (record.tbl === tbl && record.id === id ? { ...record, body: { ...record.body, ...change } } : record));
const without = (records, tbl, id) => records.filter((record) => !(record.tbl === tbl && record.id === id));

const OLIVE_RECIPE = 'olive-oil-ice-cream';
const OLIVE_VERSION = 'olive-oil-ice-cream-v1';
const COCONUT_BATCH = 'coconut-v1-batch-01';

// One run of the first copy against the fake, four pages of at most 10 unless limit says otherwise.
function run(repository, central, options = {}) {
  const client = createClient({ transport: central, timeoutMs: 100 });
  return runFirstCopy({ repository, client, limit: 10, secureContext: false, ...options });
}

describe('the first copy, end to end (SYNC-01, SYNC-02)', () => {
  it('an empty device takes the 39 seed records from the fake central store and ends ready', async () => {
    const repository = await emptyDevice();
    const progress = [];

    const end = await run(repository, fakeCentral(), { now: () => '2026-12-13T10:00:00.000Z', onProgress: (state) => progress.push(state) });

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

  it('keeps one base per record with its table, id, rev, seq and the record as received', async () => {
    const repository = await emptyDevice();
    await run(repository, fakeCentral());
    const { syncMeta } = await snapshot();
    expect(syncMeta).toHaveLength(39);
    const olive = syncMeta.find((row) => row.key === `versions:${OLIVE_VERSION}`);
    expect(olive).toMatchObject({ tbl: 'versions', id: OLIVE_VERSION, rev: 1 });
    expect(olive.seq).toBeGreaterThan(8);
    expect(olive.base).toEqual(await repository.getVersion(OLIVE_VERSION));
  });
});

describe('progress (D-12)', () => {
  it('reports no count before the first page and received rising to total after each page', async () => {
    const repository = await emptyDevice();
    const progress = [];
    await run(repository, fakeCentral(), { onProgress: (state) => progress.push(state) });
    expect(progress).toEqual([
      { received: 10, total: 39 },
      { received: 20, total: 39 },
      { received: 30, total: 39 },
      { received: 39, total: 39 },
    ]);
  });

  it('reports nothing when the first request never gets an answer', async () => {
    const repository = await emptyDevice();
    const progress = [];
    await run(repository, fakeCentral({ offline: true }), { onProgress: (state) => progress.push(state) });
    expect(progress).toEqual([]);
  });
});

describe('every way the run ends leaves the device as it was unless it is ready', () => {
  async function stoppedWith(central, expected, options = {}) {
    const repository = await seededDevice();
    const before = await snapshot();
    const end = await run(repository, central, options);
    expect(end).toEqual(expected);
    expect(await snapshot()).toEqual(before);
    expect(await repository.deviceSyncState()).toBeNull();
    return end;
  }

  it('offline on the first request ends noConnection (D-12)', async () => {
    await stoppedWith(fakeCentral({ offline: true }), { end: 'noConnection' });
  });

  it('a stalled first request ends noConnection after the timeout (K42)', async () => {
    await stoppedWith(fakeCentral({ stall: true }), { end: 'noConnection' });
  });

  it('offline on page 2 ends stopped, not noConnection', async () => {
    await stoppedWith(fakeCentral({ offlineFromPage: 2 }), { end: 'stopped', kind: 'offline' });
  });

  it('an opaque redirect on the first request ends signedOut (D-13)', async () => {
    await stoppedWith(fakeCentral({ redirect: true }), { end: 'signedOut' });
  });

  it('an opaque redirect on page 2 ends signedOut (D-13)', async () => {
    await stoppedWith(fakeCentral({ redirectFromPage: 2 }), { end: 'signedOut' });
  });

  it('426 ends tooOld', async () => {
    await stoppedWith(fakeCentral({ dataVersion: DATA_VERSION + 1 }), { end: 'tooOld' });
  });

  it('503 ends stopped updating', async () => {
    await stoppedWith(fakeCentral({ centralDataVersion: DATA_VERSION + 1 }), { end: 'stopped', kind: 'updating' });
  });

  it('a failure on page 2 ends stopped failed (four pages exist, K40)', async () => {
    const central = fakeCentral({ failOnPage: 2 });
    await stoppedWith(central, { end: 'stopped', kind: 'failed' });
    expect(central.requests.filter((request) => request.path.startsWith('/api/copy'))).toHaveLength(2);
  });

  it('a page that is not JSON ends stopped failed', async () => {
    await stoppedWith(fakeCentral({ nonJson: true }), { end: 'stopped', kind: 'failed' });
  });

  it("the Worker's 403 signin ends stopped failed, never noConnection", async () => {
    await stoppedWith(fakeCentral({ signedIn: false }), { end: 'stopped', kind: 'failed' });
  });

  it('a record that fails validateStoreFile ends stopped invalid', async () => {
    const records = served((all) => withBody(all, 'recipes', OLIVE_RECIPE, { name: 42 }));
    await stoppedWith(fakeCentral({ records }), { end: 'stopped', kind: 'invalid' });
  });

  it('a page whose dataVersion differs from the device ends stopped invalid', async () => {
    const central = fakeCentral({ tamper: (page, { n }) => (n === 2 ? { ...page, dataVersion: DATA_VERSION + 1 } : page) });
    await stoppedWith(central, { end: 'stopped', kind: 'invalid' });
  });

  it('a storage failure at the apply ends stopped storage and nothing changed', async () => {
    const repository = await seededDevice();
    const before = await snapshot();
    const broken = { ...repository, applyFirstCopy: async () => { throw new Error('quota'); } };
    expect(await run(broken, fakeCentral())).toEqual({ end: 'stopped', kind: 'storage' });
    expect(await snapshot()).toEqual(before);
  });
});

describe('the whole copy is proved before anything changes (K38, A18 to A21, F15)', () => {
  const invalid = { end: 'stopped', kind: 'invalid' };

  async function refused(records) {
    const repository = await seededDevice();
    const before = await snapshot();
    expect(await run(repository, fakeCentral({ records }))).toEqual(invalid);
    expect(await snapshot()).toEqual(before);
  }

  it.each([
    ['an empty copy (total 0)', () => []],
    ['a consistently short copy (total 1, one seed recipe)', () => served((all) => all.slice(0, 1))],
    ['a copy with no recipes', () => served((all) => all.filter((record) => record.tbl !== 'recipes'))],
    ['a recipe with no version', () => served((all) => all.filter((record) => !(record.tbl === 'versions' && record.body.recipeId === 'pineapple')))],
    ['a version whose recipeId is not in the copy', () => served((all) => withBody(all, 'versions', OLIVE_VERSION, { recipeId: 'nowhere' }))],
    ['a seed record missing though total and received agree', () => served((all) => without(all, 'batches', COCONUT_BATCH))],
    ['a record whose envelope id differs from its body id', () => served((all) => all.map((record) => (record.id === OLIVE_VERSION ? { ...record, id: 'olive-other' } : record)))],
    ['a version whose parentVersionId is not in the copy', () => served((all) => withBody(all, 'versions', OLIVE_VERSION, { parentVersionId: 'nowhere' }))],
    ['a version whose citedBatchId is not in the copy', () => served((all) => without(all, 'batches', COCONUT_BATCH))],
    ['a batch whose versionId is not in the copy', () => served((all) => withBody(all, 'batches', COCONUT_BATCH, { versionId: 'nowhere' }))],
    ['a version at schemaVersion 999', () => served((all) => withBody(all, 'versions', OLIVE_VERSION, { schemaVersion: 999 }))],
    ['a batch at schemaVersion 999', () => served((all) => withBody(all, 'batches', COCONUT_BATCH, { schemaVersion: 999 }))],
    [
      'two versions sharing a Sheet code',
      () => {
        const code = JSON.parse(seedRecords().find((record) => record.id === OLIVE_VERSION).body).sheetCode;
        return served((all) => withBody(all, 'versions', 'coconut-v1', { sheetCode: code }));
      },
    ],
    [
      "a version that clashes with the device's own scales (a declared scale named as a core one)",
      () => served((all) => withBody(all, 'versions', OLIVE_VERSION, { declaredAxes: [{ key: 'hardness', name: 'Hardness', low: 'a', high: 'b', kind: 'goldilocks', group: 'declared' }] })),
    ],
  ])('%s ends stopped invalid with every store as before', async (_name, build) => {
    await refused(build());
  });

  it('a copy cut short by its last page (received 30 of 39) ends stopped invalid with every store as before', async () => {
    const central = fakeCentral({ tamper: (page, { n }) => (n === 3 ? { ...page, next: false } : page) });
    const repository = await seededDevice();
    const before = await snapshot();
    expect(await run(repository, central)).toEqual(invalid);
    expect(await snapshot()).toEqual(before);
  });
});

describe('wholeCopyProblems names each fault (K38, A18 to A21, F15)', () => {
  const parts = (records = seedRecords()) => {
    const bodies = (tbl) => records.filter((record) => record.tbl === tbl).map((record) => JSON.parse(record.body));
    return { recipes: bodies('recipes'), versions: bodies('versions'), batches: bodies('batches'), total: records.length, received: records.length };
  };
  const scales = SEED_CATALOG.scales;
  const problemRows = SEED_CATALOG.problems;
  const edited = (change) => {
    const base = parts();
    return { ...base, ...change(base) };
  };

  it('finds nothing in the whole seed copy', () => {
    expect(wholeCopyProblems({ ...parts(), scales, problems: problemRows })).toEqual([]);
  });

  it.each([
    ['received fewer than total', { ...parts(), received: 30 }, /30 records of 39/],
    ['an empty copy', { recipes: [], versions: [], batches: [], total: 0, received: 0 }, /empty/],
    ['no recipes', edited((p) => ({ recipes: [] })), /no recipe/],
    ['a seeded record missing', edited((p) => ({ batches: p.batches.slice(1), total: 38, received: 38 })), /lacks the seeded record batches:/],
    ['a recipe with no version', edited((p) => ({ versions: p.versions.filter((v) => v.recipeId !== 'pineapple') })), /recipe pineapple has no version/],
    ['a version whose recipeId is not in the copy', edited((p) => ({ versions: p.versions.map((v, i) => (i === 0 ? { ...v, recipeId: 'x' } : v)) })), /names the recipe x/],
    ['a duplicate version id', edited((p) => ({ versions: [...p.versions, p.versions[0]] })), /version .* twice/],
    ['a duplicate recipe id', edited((p) => ({ recipes: [...p.recipes, p.recipes[0]] })), /recipe .* twice/],
    ['a duplicate batch id', edited((p) => ({ batches: [...p.batches, p.batches[0]] })), /batch .* twice/],
    ['a batch whose versionId is not in the copy', edited((p) => ({ batches: p.batches.map((b, i) => (i === 0 ? { ...b, versionId: 'x' } : b)) })), /names the version x/],
    ['a version whose parentVersionId is not in the copy', edited((p) => ({ versions: p.versions.map((v, i) => (i === 0 ? { ...v, parentVersionId: 'x' } : v)) })), /names the parent x/],
    ['a version citing a batch not in the copy', edited((p) => ({ batches: p.batches.filter((b) => b.id !== COCONUT_BATCH) })), /cites the batch coconut-v1-batch-01/],
    ['a version above the shape this app reads', edited((p) => ({ versions: p.versions.map((v, i) => (i === 0 ? { ...v, schemaVersion: 999 } : v)) })), /at shape 999/],
    ['a batch above the shape this app reads', edited((p) => ({ batches: p.batches.map((b, i) => (i === 0 ? { ...b, schemaVersion: 999 } : b)) })), /at shape 999/],
    ['two versions sharing a Sheet code', edited((p) => ({ versions: p.versions.map((v, i) => (i === 1 ? { ...v, sheetCode: p.versions[0].sheetCode } : v)) })), /share the Sheet code/],
  ])('%s', (_name, input, pattern) => {
    expect(wholeCopyProblems({ ...input, scales, problems: problemRows }).join('\n')).toMatch(pattern);
  });

  it("names a clash with the device's own scales and problems when they are given (F15)", () => {
    const core = parts();
    const clashing = core.versions.map((v, i) => (i === 0 ? { ...v, declaredAxes: [{ key: 'hardness' }] } : v));
    expect(wholeCopyProblems({ ...core, versions: clashing, scales, problems: problemRows }).join('\n')).toMatch(/scales or problems \(declared-core-key\)/);
    expect(wholeCopyProblems({ ...core, scales: [], problems: problemRows }).join('\n')).toMatch(/\(core-count\)/);
  });
});

describe('the paging loop trusts no page on its word (K39, A21)', () => {
  const invalid = { end: 'stopped', kind: 'invalid' };
  async function refusedWith(tamper, expectedPages) {
    const central = fakeCentral({ tamper });
    const repository = await seededDevice();
    const before = await snapshot();
    expect(await run(repository, central)).toEqual(invalid);
    expect(await snapshot()).toEqual(before);
    const asked = central.requests.filter((request) => request.path.startsWith('/api/copy')).length;
    expect(asked).toBeLessThanOrEqual(Math.ceil(39 / 10) + 1);
    if (expectedPages) expect(asked).toBe(expectedPages);
  }
  const onPage2 = (change) => (page, { n }) => (n === 2 ? change(page) : page);

  it('a later page whose total differs', async () => {
    await refusedWith(onPage2((page) => ({ ...page, total: 40 })), 2);
  });

  it('a page whose seqs are not above the last cursor', async () => {
    await refusedWith(
      onPage2((page) => {
        const records = page.records.map((record, index) => ({ ...record, seq: index + 1 }));
        return { ...page, records, cursor: records.at(-1).seq };
      }),
      2,
    );
  });

  it('a page whose first seq falls on the last cursor', async () => {
    await refusedWith(
      onPage2((page) => {
        const records = page.records.map((record, index) => ({ ...record, seq: 10 + index }));
        return { ...page, records, cursor: records.at(-1).seq };
      }),
      2,
    );
  });

  it('a page whose seqs do not rise within it', async () => {
    await refusedWith(
      onPage2((page) => {
        const records = [...page.records];
        [records[2], records[3]] = [records[3], records[2]];
        return { ...page, records };
      }),
      2,
    );
  });

  it("a page whose cursor is not its last record's seq", async () => {
    await refusedWith(onPage2((page) => ({ ...page, cursor: page.cursor + 1 })), 2);
  });

  it('a record sent twice', async () => {
    const first = seedRecords()[0];
    await refusedWith(
      onPage2((page) => ({ ...page, records: [{ ...page.records[0], tbl: first.tbl, id: first.id, body: first.body }, ...page.records.slice(1)] })),
      2,
    );
  });

  it('a page with next true and no records', async () => {
    await refusedWith(onPage2((page) => ({ ...page, records: [], next: true })), 2);
  });

  it('asks for no more than ceil(total / limit) + 1 pages when every page says next', async () => {
    const central = fakeCentral({
      tamper: (page) => {
        const records = page.records.slice(0, 1);
        return { ...page, records, cursor: records[0].seq, next: true };
      },
    });
    const repository = await seededDevice();
    expect(await run(repository, central)).toEqual(invalid);
    expect(central.requests.filter((request) => request.path.startsWith('/api/copy')).length).toBeLessThanOrEqual(5);
  });

  it('a first page cut to 20 of 39 with next true, then a page with the other 19, ends ready', async () => {
    const central = fakeCentral({
      tamper: (page, { n }) => (n === 1 ? { ...page, records: page.records.slice(0, 20), cursor: page.records[19].seq, next: true } : page),
    });
    const repository = await emptyDevice();
    const end = await runFirstCopy({ repository, client: createClient({ transport: central }), limit: 200, secureContext: false });
    expect(end).toEqual({ end: 'ready', offline: false });
    expect((await snapshot()).syncMeta).toHaveLength(39);
  });
});

describe('the first copy replaces what the device held (SYNC-02, D-04, D-07)', () => {
  const draftOf = (kind, versionId) => ({
    shapeVersion: 1,
    versionId,
    kind,
    payload: {},
    amendingBatchId: null,
    amendBaseline: null,
    amendOpener: 'correct',
    penOpenedAt: null,
    updatedAt: '2026-12-13T09:00:00.000Z',
  });

  it("a device holding its own seeded records and a plan draft: the records become the central ones, the plan draft stays, a draft on a version the copy lacks goes", async () => {
    const repository = await seededDevice();
    await repository.saveDraft(draftOf('plan', OLIVE_VERSION));
    await repository.saveDraft(draftOf('record', 'ghost-version'));
    const records = served((all) => withBody(all, 'recipes', OLIVE_RECIPE, { name: 'Central olive oil' }));

    expect(await run(repository, fakeCentral({ records }))).toEqual({ end: 'ready', offline: false });

    expect((await repository.getRecipe(OLIVE_RECIPE)).name).toBe('Central olive oil');
    expect((await repository.listDrafts()).map((draft) => `${draft.kind}:${draft.versionId}`)).toEqual([`plan:${OLIVE_VERSION}`]);
  });

  it('two repositories over one database run at once: both end ready, the store holds the copy once, exactly one apply returned applied true', async () => {
    await emptyDevice();
    const applied = [];
    const tab = () => {
      const repository = createRepository();
      return {
        ...repository,
        applyFirstCopy: async (copy) => {
          const result = await repository.applyFirstCopy(copy);
          applied.push(result.applied);
          return result;
        },
      };
    };
    const ends = await Promise.all([run(tab(), fakeCentral()), run(tab(), fakeCentral())]);

    expect(ends).toEqual([{ end: 'ready', offline: false }, { end: 'ready', offline: false }]);
    expect(applied.sort()).toEqual([false, true]);
    const { recipes, versions, batches, syncMeta } = await snapshot();
    expect([recipes.length, versions.length, batches.length, syncMeta.length]).toEqual([8, 19, 12, 39]);
  });

  it("a second tab's run, after the first, ends ready and leaves the device's copy untouched", async () => {
    const repository = await emptyDevice();
    await run(repository, fakeCentral());
    const before = await snapshot();
    const changed = served((all) => withBody(all, 'recipes', OLIVE_RECIPE, { name: 'Changed centrally' }));

    expect(await run(repository, fakeCentral({ records: changed }))).toEqual({ end: 'ready', offline: false });

    expect(await snapshot()).toEqual(before);
  });
});

describe('ready says whether the app works with no connection (D-10)', () => {
  async function readyWith(options) {
    const repository = await emptyDevice();
    return run(repository, fakeCentral(), options);
  }

  it('offline true only with a secure context and an active service worker', async () => {
    expect(await readyWith({ secureContext: true, serviceWorkerReady: async () => ({ active: {} }) })).toEqual({ end: 'ready', offline: true });
  });

  it('a secure context false gives offline false', async () => {
    expect(await readyWith({ secureContext: false, serviceWorkerReady: async () => ({ active: {} }) })).toEqual({ end: 'ready', offline: false });
  });

  it('no service worker support gives offline false', async () => {
    expect(await readyWith({ secureContext: true, serviceWorkerReady: undefined })).toEqual({ end: 'ready', offline: false });
  });

  it('a registration with no active worker gives offline false', async () => {
    expect(await readyWith({ secureContext: true, serviceWorkerReady: async () => ({ active: null }) })).toEqual({ end: 'ready', offline: false });
  });

  it('a service worker that never answers gives offline false after the bounded wait, with the copy stored', async () => {
    const end = await readyWith({ secureContext: true, serviceWorkerReady: () => new Promise(() => {}), serviceWorkerWaitMs: 30 });
    expect(end).toEqual({ end: 'ready', offline: false });
  });

  it('a service worker that rejects gives offline false', async () => {
    expect(await readyWith({ secureContext: true, serviceWorkerReady: async () => { throw new Error('no'); } })).toEqual({ end: 'ready', offline: false });
  });
});
