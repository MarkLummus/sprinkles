// 261225-041 (TR_Drafts): the drafts kept in this browser, read in one go for This device, and the signal that says one
// changed. A draft write is no record write, so it has a signal of its own beside subscribeStoreChange.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createRepository } from './repository.js';
import { seedIfEmpty } from './seed.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { blankCreateDraft, buildDraftRecord } from '../domain/draft.js';
import { codeFromVersionId } from '../domain/sheetCode.js';
import { fittingDraft, fittingEdit } from '../../tests/kept-drafts.js';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

const group = (recipeId) => structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === recipeId));
const coconut = group('coconut');
const pineapple = group('pineapple');
const standard = group('standard-base');
const at = (record, time) => ({ ...record, updatedAt: time });
const creation = (versionId, name, time = '2026-12-22T09:00:00.000Z') =>
  buildDraftRecord({ versionId, kind: 'create', payload: blankCreateDraft({ recipeId: `r-${versionId}`, versionId, name }), now: time });

async function device() {
  const repository = createRepository();
  await seedIfEmpty(repository);
  return repository;
}

const tasting = (version, batch, time) => at({ ...fittingDraft('amend', version, batch), amendOpener: 'record-a-tasting' }, time);

describe('keptDrafts(): every draft kept in this browser', () => {
  const V2 = coconut.versions[1];
  const P1 = pineapple.versions[0];
  const B1 = pineapple.batches[0];

  it('answers one row per draft, the fitting ones newest first and then the ones that no longer fit, newest first', async () => {
    const repository = await device();
    const S2 = standard.versions[1];
    await repository.saveDraft(at(fittingDraft('plan', V2), '2026-12-23T14:05:00.000Z'));
    await repository.saveDraft(creation('v-new', 'Brown butter'));
    await repository.saveDraft(tasting(P1, B1, '2026-12-21T09:00:00.000Z'));
    // Two that no longer fit: a batch draft whose batch is gone, and a plan draft whose rows are not the version's.
    await repository.saveDraft(at({ ...fittingDraft('amend', S2, { ...B1, id: 'gone', versionId: S2.id }) }, '2026-12-20T09:00:00.000Z'));
    const other = standard.versions[0];
    const stale = at(fittingDraft('plan', other), '2026-12-24T09:00:00.000Z');
    await repository.saveDraft({ ...stale, payload: { ...stale.payload, rows: {} } });

    const rows = await repository.keptDrafts();
    expect(rows.map((row) => [row.versionId, row.kind, row.fits])).toEqual([
      [V2.id, 'plan', true],
      ['v-new', 'create', true],
      [P1.id, 'amend', true],
      [other.id, 'plan', false],
      [S2.id, 'amend', false],
    ]);
    expect(rows[0]).toEqual({
      versionId: V2.id,
      kind: 'plan',
      opener: 'correct',
      fits: true,
      typedAt: '2026-12-23T14:05:00.000Z',
      name: null,
      tbl: 'versions',
      recipeName: coconut.recipe.name,
      versionLabel: V2.versionLabel,
      ordinal: 2,
      churnDate: null,
      route: { recipeId: coconut.recipe.id, versionId: V2.id, batchId: null },
    });
    expect(rows[1]).toMatchObject({ name: 'Brown butter', tbl: 'recipes', typedAt: '2026-12-22T09:00:00.000Z', route: null });
    expect(rows[2]).toMatchObject({ opener: 'record-a-tasting', tbl: 'batches', recipeName: pineapple.recipe.name, churnDate: B1.churn.churnDate, route: { recipeId: pineapple.recipe.id, versionId: P1.id, batchId: B1.id } });
    // The batch is gone, so the correction is named by its version.
    expect(rows[4]).toMatchObject({ tbl: 'versions', churnDate: null, route: { versionId: S2.id, batchId: null } });
  });

  it('a kept Edit that fits and one that no longer does are both listed', async () => {
    const repository = await device();
    const styles = await repository.listStyles();
    const version = { ...structuredClone(standard.versions[0]), id: 'v-first', parentVersionId: null, recipeId: 'r-first', sheetCode: codeFromVersionId('v-first') };
    const recipe = { ...structuredClone(standard.recipe), id: 'r-first' };
    await repository.createRecipeWithVersion({ recipe, version });
    await repository.saveDraft(fittingEdit(version, recipe, styles, { name: 'Edited' }));
    expect(await repository.keptDrafts()).toMatchObject([{ versionId: 'v-first', kind: 'edit', fits: true, tbl: 'versions', ordinal: 1 }]);
    // A later version of it: the first one can no longer be edited.
    await repository.createVersion({ ...structuredClone(version), id: 'v-second', parentVersionId: version.id, sheetCode: codeFromVersionId('v-second') });
    expect(await repository.keptDrafts()).toMatchObject([{ versionId: 'v-first', kind: 'edit', fits: false }]);
  });

  it('leaves out a record of no known kind, a damaged creation and a draft whose version is not here', async () => {
    const repository = await device();
    await repository.saveDraft({ ...fittingDraft('plan', V2), kind: 'something' });
    const damaged = creation('v-damaged', 'Half');
    await repository.saveDraft({ ...damaged, payload: { ...damaged.payload, rows: 'x' } });
    await repository.saveDraft(fittingDraft('plan', { ...V2, id: 'not-here' }));
    expect(await repository.listDrafts()).toHaveLength(3);
    expect(await repository.keptDrafts()).toEqual([]);
  });
});

describe('subscribeDraftChange: told when a draft changes', () => {
  const V2 = coconut.versions[1];

  async function listening() {
    const repository = await device();
    const drafts = vi.fn();
    const store = vi.fn();
    const unsubscribe = repository.subscribeDraftChange(drafts);
    repository.subscribeStoreChange(store);
    return { repository, drafts, store, unsubscribe };
  }

  it('a committed save and a delete that deleted call it, and no store listener', async () => {
    const { repository, drafts, store, unsubscribe } = await listening();
    expect(await repository.saveDraft(fittingDraft('plan', V2))).toBe(true);
    expect(drafts).toHaveBeenCalledTimes(1);
    expect(await repository.deleteDraft(V2.id, 'plan')).toBe(true);
    expect(drafts).toHaveBeenCalledTimes(2);
    expect(store).not.toHaveBeenCalled();
    unsubscribe();
    await repository.saveDraft(fittingDraft('plan', V2));
    expect(drafts).toHaveBeenCalledTimes(2);
  });

  it('a refused or failed save or delete does not', async () => {
    const { repository, drafts } = await listening();
    expect(await repository.saveDraft(creation(V2.id, 'Saved elsewhere'))).toBe(false);
    await expect(repository.saveDraft({ ...fittingDraft('plan', V2), payload: () => {} })).rejects.toThrow();
    expect(await repository.deleteDraft(V2.id, 'plan')).toBe(false);
    expect(drafts).not.toHaveBeenCalled();
  });

  it("a creation's Save calls it, a failed one does not", async () => {
    const { repository, drafts, store } = await listening();
    const version = { ...structuredClone(V2), id: 'v-made', recipeId: 'r-made', sheetCode: codeFromVersionId('v-made') };
    const recipe = { ...structuredClone(coconut.recipe), id: 'r-made' };
    await repository.createRecipeWithVersion({ recipe, version });
    expect(drafts).toHaveBeenCalledTimes(1);
    expect(store).toHaveBeenCalledTimes(1);
    await expect(repository.createRecipeWithVersion({ recipe, version })).rejects.toThrow(TypeError);
    expect(drafts).toHaveBeenCalledTimes(1);
  });

  it('a Save over a first version calls it when it saved, and not when it was refused', async () => {
    const { repository, drafts } = await listening();
    const version = { ...structuredClone(V2), id: 'v-over', parentVersionId: null, recipeId: 'r-over', sheetCode: codeFromVersionId('v-over') };
    const recipe = { ...structuredClone(coconut.recipe), id: 'r-over' };
    await repository.createRecipeWithVersion({ recipe, version });
    drafts.mockClear();
    const expected = { version, recipe };
    expect(await repository.saveFirstVersionOver({ recipe, version: { ...version, sheetTitle: 'Over' }, expected })).toEqual({ saved: true });
    expect(drafts).toHaveBeenCalledTimes(1);
    expect(await repository.saveFirstVersionOver({ recipe, version, expected })).toEqual({ saved: false, reason: 'changed' });
    expect(drafts).toHaveBeenCalledTimes(1);
  });

  it('a listener that throws harms nothing', async () => {
    const { repository, drafts } = await listening();
    repository.subscribeDraftChange(() => {
      throw new Error('mine');
    });
    const after = vi.fn();
    repository.subscribeDraftChange(after);
    expect(await repository.saveDraft(fittingDraft('plan', V2))).toBe(true);
    expect(drafts).toHaveBeenCalledTimes(1);
    expect(after).toHaveBeenCalledTimes(1);
  });
});
