// 261225-041 (Mark, 2026-12-24): Import only adds. It adds the records of the file that this device does not have, by
// id, in all eight tables, and changes no record that exists. It is refused, with nothing written, while a draft is
// kept or a change is unsent, and the check and the write are one transaction. Real IndexedDB through fake-indexeddb.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { openDB } from 'idb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createRepository } from './repository.js';
import { seedIfEmpty } from './seed.js';
import { exportStore, importStore, IMPORT_STORAGE_ERROR } from './transfer.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { codeFromVersionId } from '../domain/sheetCode.js';
import { blankCreateDraft, buildDraftRecord } from '../domain/draft.js';
import { fittingDraft, fittingEdit } from '../../tests/kept-drafts.js';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

const TABLES = ['recipes', 'versions', 'batches', 'library', 'machines', 'styles', 'scales', 'problems'];
const group = (id) => structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === id));
const std = group('standard-base');
const V1 = std.versions[0];
const V2 = std.versions[1];
const coconut = group('coconut');
const B1 = group('pineapple').batches[0];
const BATCH = coconut.batches[0];
const RECIPE = { id: 'new-r', name: 'New', description: 'from a file' };
const ver = (id, more = {}) => ({ ...structuredClone(V2), id, recipeId: RECIPE.id, parentVersionId: null, parentVersionLabel: null, citedBatchId: null, sheetCode: codeFromVersionId(id), ...more });
const bat = (id, versionId, note = 'from the file') => ({ ...structuredClone(BATCH), id, versionId, churn: { ...structuredClone(BATCH.churn), nextTimeNote: note } });
const nothing = () => Object.fromEntries(TABLES.map((name) => [name, 0]));

async function device() {
  const repository = createRepository();
  await seedIfEmpty(repository);
  return repository;
}
// A device that has taken its first copy: the seeded records, each with the store's base.
async function joined() {
  const repository = await device();
  const all = await repository.exportAll();
  const bases = ['recipes', 'versions', 'batches'].flatMap((tbl) => all[tbl].map((body, index) => ({ key: `${tbl}:${body.id}`, tbl, id: body.id, rev: 1, seq: index + 1, base: structuredClone(body) })));
  await repository.applyFirstCopy({ recipes: all.recipes, versions: all.versions, batches: all.batches, bases, state: { key: 'device', dataVersion: 1, cursor: 100, copiedAt: '2026-12-16T09:00:00.000Z' } });
  return repository;
}
const file = async (repository) => JSON.parse(JSON.stringify(await exportStore(repository)));
// The stored records, in all eight tables, by `table:id`.
async function stored(repository) {
  const all = await repository.exportAll();
  return new Map(TABLES.flatMap((name) => all[name].map((row) => [`${name}:${row.id}`, row])));
}
const unchanged = async (repository, before) => {
  const after = await stored(repository);
  for (const [key, row] of before) expect(after.get(key), key).toEqual(row);
};
const raw = async () => openDB('sprinkles');
async function metaRows() {
  const db = await raw();
  const rows = await db.getAll('syncMeta');
  db.close();
  return rows;
}
// Every store's content, so "nothing was written" can be said of all of them.
async function everything() {
  const db = await raw();
  const names = [...db.objectStoreNames];
  const rows = await Promise.all(names.map((name) => db.getAll(name)));
  db.close();
  return Object.fromEntries(names.map((name, index) => [name, rows[index]]));
}

describe('what each case in the file does', () => {
  it('a record whose id is here, in any state, is left out and counted as already here, in all eight tables', async () => {
    const repository = await device();
    const before = await stored(repository);
    const data = await file(repository);
    data.recipes[0].name = 'From the file';
    data.versions[0].sheetTitle = 'From the file';
    data.batches[0].churn.nextTimeNote = 'From the file';
    data.library[0].entry.name = 'From the file';
    data.machines[0].name = 'From the file';
    data.styles[0].name = 'From the file';
    data.scales[0].name = 'From the file';
    data.problems[0].name = 'From the file';
    const answer = await importStore(repository, data);
    expect(answer).toEqual({ ok: true, errors: [], added: nothing(), here: Object.fromEntries(TABLES.map((name) => [name, data[name].length])) });
    expect(await stored(repository)).toEqual(before);
  });

  it('counts what is added and what is here in all eight tables, a repeated id once, and the last of a repeated id counts', async () => {
    const repository = await device();
    const data = await file(repository);
    const had = Object.fromEntries(TABLES.map((name) => [name, data[name].length]));
    data.recipes.push({ ...RECIPE, name: 'First of two' }, RECIPE);
    data.versions.push(ver('new-v1'), ver('new-v1'), structuredClone(data.versions[0]));
    data.batches.push(bat('new-b1', 'new-v1'));
    const lib = structuredClone(data.library[0]);
    data.library.push({ ...lib, id: 'new-lib' });
    data.machines.push({ ...structuredClone(data.machines[0]), id: 'new-machine' });
    data.styles.push({ ...structuredClone(data.styles[0]), id: 'new-style' });
    data.scales.push({ id: 'salt', key: 'salt', name: 'Salt', low: 'bland', high: 'salty', kind: 'goldilocks', group: 'declared', order: 90 });
    data.problems.push({ ...structuredClone(data.problems[0]), id: 'new-problem', name: 'A new problem' });
    const answer = await importStore(repository, data);
    expect(answer.added).toEqual(Object.fromEntries(TABLES.map((name) => [name, 1])));
    expect(answer.here).toEqual(had);
    expect((await repository.getRecipe(RECIPE.id)).name).toBe('New');
    const after = await stored(repository);
    for (const key of ['versions:new-v1', 'batches:new-b1', 'library:new-lib', 'machines:new-machine', 'styles:new-style', 'scales:salt', 'problems:new-problem']) expect(after.has(key), key).toBe(true);
  });

  it('a version whose recipe is here in another state is added under the recipe as it is here', async () => {
    const repository = await device();
    const data = await file(repository);
    data.recipes = data.recipes.map((recipe) => (recipe.id === 'standard-base' ? { ...recipe, name: 'Older name' } : recipe));
    data.versions.push(ver('new-v1', { recipeId: 'standard-base' }));
    const before = await stored(repository);
    expect((await importStore(repository, data)).ok).toBe(true);
    await unchanged(repository, before);
    expect((await repository.getVersion('new-v1')).recipeId).toBe('standard-base');
  });

  it('a batch whose version is here but different is added to the version as it is here, which it locks', async () => {
    const repository = await device();
    const data = await file(repository);
    data.versions = data.versions.map((version) => (version.id === V2.id ? { ...version, sheetTitle: 'Another state' } : version));
    data.batches.push(bat('late-b', V2.id));
    const before = await stored(repository);
    expect((await importStore(repository, data)).ok).toBe(true);
    await unchanged(repository, before);
    expect((await repository.getBatch('late-b')).versionId).toBe(V2.id);
    const here = await repository.getVersion(V2.id);
    await expect(repository.saveVersion({ ...here, sheetTitle: 'Over' }, { expected: here })).rejects.toThrow();
  });

  it('a version whose parent is here but different is added', async () => {
    const repository = await device();
    const data = await file(repository);
    data.versions = data.versions.map((version) => (version.id === V2.id ? { ...version, sheetTitle: 'Another state' } : version));
    data.versions.push(ver('new-v3', { recipeId: 'standard-base', parentVersionId: V2.id, parentVersionLabel: V2.versionLabel }));
    const before = await stored(repository);
    expect((await importStore(repository, data)).ok).toBe(true);
    await unchanged(repository, before);
    expect((await repository.getVersion('new-v3')).parentVersionId).toBe(V2.id);
  });

  it.each([
    ['here in another state', B1.id],
    ['nowhere', 'no-such-batch'],
  ])('a version citing a batch %s is added', async (_name, citedBatchId) => {
    const repository = await device();
    const data = await file(repository);
    data.batches = data.batches.map((batch) => (batch.id === B1.id ? bat(B1.id, B1.versionId, 'another state') : batch));
    data.recipes.push(RECIPE);
    data.versions.push(ver('new-v1', { citedBatchId }));
    const before = await stored(repository);
    expect((await importStore(repository, data)).ok).toBe(true);
    await unchanged(repository, before);
    expect((await repository.getVersion('new-v1')).citedBatchId).toBe(citedBatchId);
  });

  it.each([
    ['a version whose recipe', (data) => data.versions.push(ver('new-v1', { recipeId: 'gone' })), 'recipeId'],
    ['a version whose parent', (data) => data.versions.push(ver('new-v1', { recipeId: 'standard-base', parentVersionId: 'gone' })), 'parentVersionId'],
    ['a batch whose version', (data) => data.batches.push(bat('lost-b', 'gone')), 'versionId'],
  ])('%s is in neither the file nor here refuses the whole file, with a line naming it', async (_name, spoil, field) => {
    const repository = await device();
    const data = await file(repository);
    data.recipes.push(RECIPE);
    spoil(data);
    const before = await everything();
    const answer = await importStore(repository, data);
    expect(answer.ok).toBe(false);
    expect(answer.errors).toHaveLength(1);
    const table = field === 'versionId' ? 'batches' : 'versions';
    expect(answer.errors[0]).toBe(`$.${table}[${data[table].length - 1}].${field}: refers to a ${field === 'recipeId' ? 'recipe' : 'version'} not present in this file or the store, "gone"`);
    expect(await everything()).toEqual(before);
  });

  it('a new version whose Sheet code another version here holds refuses the whole file', async () => {
    const repository = await device();
    const data = await file(repository);
    data.recipes.push(RECIPE);
    data.versions.push(ver('new-v1', { sheetCode: V2.sheetCode }));
    data.versions = data.versions.filter((version) => version.id !== V2.id);
    const before = await everything();
    const answer = await importStore(repository, data);
    expect(answer.ok).toBe(false);
    expect(answer.errors).toEqual([`$.versions[${data.versions.length - 1}].sheetCode: "${V2.sheetCode}" is already the Sheet code of version "${V2.id}"`]);
    expect(await everything()).toEqual(before);
  });

  it('a Sheet code that differs on a version already here is left out with it', async () => {
    const repository = await device();
    const data = await file(repository);
    data.versions = data.versions.map((version) => (version.id === V2.id ? { ...version, sheetCode: codeFromVersionId('another') } : version));
    const before = await stored(repository);
    expect((await importStore(repository, data)).ok).toBe(true);
    expect(await stored(repository)).toEqual(before);
  });

  it('a new problem with a name already in use, a fifth core scale and a new version declaring a core key each refuse the whole file', async () => {
    const repository = await device();
    const before = await everything();
    const exported = await file(repository);
    const problem = { ...structuredClone(exported.problems[0]), id: 'twice' };
    const scale = { id: 'firmness', key: 'firmness', name: 'Firmness', low: 'soft', high: 'firm', kind: 'goldilocks', group: 'core', order: 9 };
    const core = exported.scales.find((row) => row.group === 'core');
    const cases = [
      { problems: [...exported.problems, problem] },
      { scales: [...exported.scales, scale] },
      { recipes: [...exported.recipes, RECIPE], versions: [...exported.versions, ver('new-v1', { declaredAxes: [{ key: core.key, name: core.name, low: core.low, high: core.high, kind: core.kind, group: 'declared' }] })], scales: exported.scales.filter((row) => row.id !== core.id) },
    ];
    for (const spoilt of cases) {
      const answer = await importStore(repository, { ...structuredClone(exported), ...spoilt });
      expect(answer.ok).toBe(false);
      expect(answer.errors).toHaveLength(1);
      expect(answer.errors[0]).toMatch(/after this import/);
      expect(await everything()).toEqual(before);
    }
  });

  it('a new ingredient, style or machine with a name already in use is added beside it', async () => {
    const repository = await device();
    const data = await file(repository);
    data.library.push({ ...structuredClone(data.library[0]), id: 'again-lib' });
    data.styles.push({ ...structuredClone(data.styles[0]), id: 'again-style' });
    data.machines.push({ ...structuredClone(data.machines[0]), id: 'again-machine' });
    const before = await stored(repository);
    const answer = await importStore(repository, data);
    expect(answer.added).toEqual({ ...nothing(), library: 1, styles: 1, machines: 1 });
    await unchanged(repository, before);
  });

  it('keptCopies are not read', async () => {
    const repository = await joined();
    const data = await file(repository);
    data.keptCopies = [{ keptId: 'k1', tbl: 'recipes', id: 'standard-base', why: 'clash', seq: 1, body: '{}' }];
    expect((await importStore(repository, data)).ok).toBe(true);
    expect((await repository.exportAll()).keptCopies).toEqual([]);
  });

  it('nothing new in the file writes nothing and raises no change signal', async () => {
    const repository = await joined();
    const posted = [];
    repository.connectOtherTabs({ onmessage: null, postMessage: (message) => posted.push(message) });
    const heard = vi.fn();
    repository.subscribeStoreChange(heard);
    const before = await everything();
    expect((await importStore(repository, await file(repository))).ok).toBe(true);
    expect(await everything()).toEqual(before);
    expect(heard).not.toHaveBeenCalled();
    expect(posted).toEqual([]);
  });

  it('something added tells this tab and the others that every recipe may have changed', async () => {
    const repository = await joined();
    const posted = [];
    repository.connectOtherTabs({ onmessage: null, postMessage: (message) => posted.push(message) });
    const heard = vi.fn();
    repository.subscribeStoreChange(heard);
    const data = await file(repository);
    data.recipes.push(RECIPE);
    expect((await importStore(repository, data)).ok).toBe(true);
    expect(heard.mock.calls).toEqual([[{ saved: true, recipeIds: null }]]);
    expect(posted).toEqual([{ type: 'saved', recipeIds: null }]);
  });
});

describe('a kept draft refuses the Import, with nothing written', () => {
  const create = () => buildDraftRecord({ versionId: 'v-new', kind: 'create', payload: blankCreateDraft({ recipeId: 'r-new', versionId: 'v-new', name: 'Typed' }), now: '2026-12-22T09:00:00.000Z' });
  const stale = (draft) => ({ ...draft, typedOn: { ...(draft.typedOn ?? {}), gone: true }, amendBaseline: draft.kind === 'amend' ? { gone: true } : draft.amendBaseline, payload: draft.payload });
  const kinds = {
    plan: () => fittingDraft('plan', V2),
    record: () => fittingDraft('record', V2),
    amend: () => fittingDraft('amend', group('pineapple').versions[0], B1),
    edit: () => fittingEdit(coconut.versions[0], coconut.recipe),
    create,
  };
  const put = async (draft) => {
    const db = await raw();
    await db.put('drafts', draft);
    db.close();
  };
  const refused = async (repository) => {
    const data = await file(repository);
    data.recipes.push(RECIPE);
    const before = await everything();
    expect(await importStore(repository, data)).toEqual({ ok: false, inTheWay: true, errors: [] });
    expect(await everything()).toEqual(before);
  };

  it.each(Object.keys(kinds))('a %s draft that fits', async (kind) => {
    const repository = await device();
    await put(kinds[kind]());
    await refused(repository);
  });

  it.each(Object.keys(kinds).filter((kind) => kind !== 'create'))('a %s draft that no longer fits', async (kind) => {
    const repository = await device();
    await put(stale(kinds[kind]()));
    await refused(repository);
  });

  it.each([
    ['unknown kind', { versionId: V2.id, kind: 'other', payload: {}, updatedAt: '2026-12-22T09:00:00.000Z' }],
    ['damaged creation', { versionId: 'v-new', kind: 'create', payload: { name: 'no rows' }, updatedAt: '2026-12-22T09:00:00.000Z' }],
    ['draft of a version not here', { ...buildDraftRecord({ versionId: 'gone', kind: 'plan', payload: {}, now: '2026-12-22T09:00:00.000Z' }) }],
  ])('a record keptDrafts() leaves out does not: %s', async (_name, draft) => {
    const repository = await device();
    await put(draft);
    expect(await repository.keptDrafts()).toEqual([]);
    const data = await file(repository);
    data.recipes.push(RECIPE);
    expect((await importStore(repository, data)).ok).toBe(true);
  });
});

describe('unsent changes refuse the Import on a joined device', () => {
  const attempt = async (repository) => {
    const data = await file(repository);
    data.recipes.push({ ...RECIPE, id: `r-${Math.random()}` });
    return importStore(repository, data);
  };
  const rename = async (repository, name = 'Renamed here') => {
    const recipe = await repository.getRecipe('standard-base');
    await repository.saveRecipe({ ...recipe, name }, { expected: recipe });
    return repository.getRecipe('standard-base');
  };

  it('a record waiting to be sent refuses', async () => {
    const repository = await joined();
    await rename(repository);
    expect(await repository.unsentForImport()).toBe(1);
    const before = await everything();
    expect(await attempt(repository)).toEqual({ ok: false, inTheWay: true, errors: [] });
    expect(await everything()).toEqual(before);
  });

  it('a send that has no answer refuses', async () => {
    const repository = await joined();
    const recipe = await repository.getRecipe('standard-base');
    await repository.markSent([{ tbl: 'recipes', id: recipe.id, opKey: 'op', body: recipe }]);
    expect(await repository.unsentForImport()).toBe(1);
    expect((await attempt(repository)).inTheWay).toBe(true);
  });

  it.each(['sheetcode', 'parent'])('a record the store has refused with that same body does not (%s), though the bar still counts a dependency refusal', async (reason) => {
    const repository = await joined();
    const recipe = await rename(repository);
    await repository.applySent([{ tbl: 'recipes', id: recipe.id, opKey: 'op', body: JSON.stringify(recipe) }], [{ opKey: 'op', outcome: 'refused', reason }]);
    expect(await repository.unsentForImport()).toBe(0);
    expect(await repository.waitingCount()).toBe(reason === 'parent' ? 1 : 0);
    expect((await attempt(repository)).ok).toBe(true);
  });

  it('a record whose send the store failed, listed with that same body, does not, and the bar still counts it (bug-one-failing-send-holds-back-the-rest)', async () => {
    const repository = await joined();
    const recipe = await rename(repository);
    const sent = { tbl: 'recipes', id: recipe.id, opKey: 'op', body: JSON.stringify(recipe) };
    await repository.markSent([sent], { failed: true });
    await repository.applySent([sent], [{ opKey: 'op', outcome: 'refused', reason: 'failed' }]);
    expect(await repository.unsentForImport()).toBe(0);
    expect(await repository.waitingCount()).toBe(1);
    expect((await attempt(repository)).ok).toBe(true);
  });

  it('a record refused and then changed refuses again', async () => {
    const repository = await joined();
    const recipe = await rename(repository);
    await repository.applySent([{ tbl: 'recipes', id: recipe.id, opKey: 'op', body: JSON.stringify(recipe) }], [{ opKey: 'op', outcome: 'refused', reason: 'sheetcode' }]);
    await rename(repository, 'Renamed again');
    expect(await repository.unsentForImport()).toBe(1);
    expect((await attempt(repository)).inTheWay).toBe(true);
  });

  it('an entry under To look at and a Clear waiting to be sent do not', async () => {
    const repository = await joined();
    await repository.applyPulled({ items: [{ kind: 'kept', keptId: 'k1', tbl: 'versions', id: V1.id, why: 'clash', seq: 101, body: '{}', clearedAt: null }], cursor: 101, next: false });
    expect(await repository.lookAtEntries()).toHaveLength(1);
    expect(await repository.unsentForImport()).toBe(0);
    expect((await attempt(repository)).ok).toBe(true);
    const cleared = await joinedAfterReset();
    await cleared.applyPulled({ items: [{ kind: 'kept', keptId: 'k1', tbl: 'versions', id: V1.id, why: 'clash', seq: 101, body: '{}', clearedAt: null }], cursor: 101, next: false });
    await cleared.clearEntry((await cleared.lookAtEntries())[0]);
    expect(await cleared.pendingClears()).toEqual(['k1']);
    expect(await cleared.unsentForImport()).toBe(0);
    expect((await attempt(cleared)).ok).toBe(true);
  });

  it('a device that never joined counts nothing as unsent', async () => {
    const repository = await device();
    await rename(repository);
    expect(await repository.unsentForImport()).toBe(0);
    expect((await attempt(repository)).ok).toBe(true);
    expect(await metaRows()).toEqual([]);
  });

  it('an added recipe, version and batch each carry the file body as `added`, and are what waits', async () => {
    const repository = await joined();
    const data = await file(repository);
    data.recipes.push(RECIPE);
    data.versions.push(ver('new-v1'));
    data.batches.push(bat('new-b1', 'new-v1'));
    expect((await importStore(repository, data)).ok).toBe(true);
    const rows = (await metaRows()).filter((row) => row.added);
    expect(rows.map((row) => [row.key, row.rev, row.base]).sort()).toEqual([
      ['batches:new-b1', 0, null],
      ['recipes:new-r', 0, null],
      ['versions:new-v1', 0, null],
    ]);
    expect(rows.find((row) => row.key === 'recipes:new-r').added).toEqual(RECIPE);
    const changes = await repository.waitingChanges();
    expect(changes.map((change) => change.tbl)).toEqual(['recipes', 'versions', 'batches']);
    for (const change of changes) expect(change.madeFrom).toBeUndefined();
    expect(await repository.unsentForImport()).toBe(3);
  });
});

function joinedAfterReset() {
  globalThis.indexedDB = new IDBFactory();
  return joined();
}

describe('beside competing writes, the check and the write are one transaction', () => {
  const draft = () => fittingDraft('plan', V2);
  const pull = (repository) => repository.applyPulled({ items: [{ kind: 'record', tbl: 'recipes', id: 'pulled-r', rev: 1, seq: 101, body: JSON.stringify({ id: 'pulled-r', name: 'Pulled', description: '' }) }], cursor: 101, next: false });

  it('a save, a draft kept, a pull and a second Import in several orders: the save stands, and the file is there if and only if an Import answered ok', { timeout: 30000 }, async () => {
    const seen = new Set();
    for (let round = 0; round < 10; round += 1) {
      globalThis.indexedDB = new IDBFactory();
      const one = await joined();
      const two = createRepository();
      await two.getAll();
      const data = await file(one);
      data.recipes.push(RECIPE);
      data.versions.push(ver('new-v1'));
      const jobs = [
        ['import', () => importStore(one, data)],
        ['import2', () => importStore(two, data)],
        ['draft', () => two.saveDraft(draft())],
        ['save', () => two.saveVersion({ ...structuredClone(V2), sheetTitle: 'Saved' })],
        ['pull', () => pull(two)],
      ];
      for (let k = 0; k < round % jobs.length; k += 1) jobs.push(jobs.shift());
      if (round >= 5) jobs.reverse();
      const got = Object.fromEntries(
        await Promise.all(
          jobs.map(async ([name, run], index) => {
            for (let t = 0; t < (round * index) % 5; t += 1) await null;
            return [name, await run()];
          }),
        ),
      );
      expect((await one.getVersion(V2.id)).sheetTitle).toBe('Saved');
      const landed = [got.import, got.import2].some((answer) => answer.ok);
      expect(Boolean(await one.getVersion('new-v1'))).toBe(landed);
      expect(Boolean(await one.getRecipe(RECIPE.id))).toBe(landed);
      seen.add(landed);
    }
    expect(seen.size).toBe(2);
  });

  it('a row that cannot be stored part way leaves every store as it was, and answers the storage sentence', async () => {
    const repository = await joined();
    const data = await file(repository);
    data.recipes.push(RECIPE);
    data.versions.push({ ...ver('new-v1'), odd: () => {} });
    const before = await everything();
    expect(await importStore(repository, data)).toEqual({ ok: false, errors: [IMPORT_STORAGE_ERROR] });
    expect(await everything()).toEqual(before);
    expect(await repository.unsentForImport()).toBe(0);
  });
});
