// 261220-pyf (bug-sync-clear-not-told-to-other-tab): the tabs of one device hear each other's maker writes. Two
// repositories over one database stand for two tabs; a linked channel pair, as BroadcastChannel is between tabs,
// carries what one tab posts to the other's connectOtherTabs. Only ids travel, and the engine's own writes post nothing.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, it, beforeEach, expect, vi } from 'vitest';
import { createRepository } from './repository.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { codeFromVersionId } from '../domain/sheetCode.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { fittingDraft } from '../../tests/kept-drafts.js';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

const group = (recipeId) => structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === recipeId));
const coconut = group('coconut');
const pineapple = group('pineapple');
const COPY = {
  recipes: [coconut.recipe, pineapple.recipe],
  versions: [...coconut.versions, ...pineapple.versions],
  batches: [...coconut.batches, ...pineapple.batches],
};
const [R1] = COPY.recipes;
const [V1, V2] = COPY.versions;
const [B1] = COPY.batches;

let nextSeq = 1;
function copyOf() {
  nextSeq = 1;
  const baseRow = (tbl, record) => ({ key: `${tbl}:${record.id}`, tbl, id: record.id, rev: 1, seq: nextSeq++, base: structuredClone(record) });
  return {
    recipes: structuredClone(COPY.recipes),
    versions: structuredClone(COPY.versions),
    batches: structuredClone(COPY.batches),
    bases: [
      ...COPY.recipes.map((record) => baseRow('recipes', record)),
      ...COPY.versions.map((record) => baseRow('versions', record)),
      ...COPY.batches.map((record) => baseRow('batches', record)),
    ],
    state: { key: 'device', dataVersion: 1, cursor: 30, copiedAt: '2026-12-16T09:00:00.000Z' },
  };
}

// The browser's BroadcastChannel between two tabs, reduced to its two ends: a message is a structured clone, comes
// to the other end on a microtask, and never to the end that posted it.
function linkedPair() {
  const posted = [];
  const end = (name) => ({ name, onmessage: null, postMessage: null });
  const a = end('a');
  const b = end('b');
  a.postMessage = (data) => {
    posted.push(data);
    const copy = structuredClone(data);
    queueMicrotask(() => b.onmessage?.({ data: copy }));
  };
  b.postMessage = (data) => {
    const copy = structuredClone(data);
    queueMicrotask(() => a.onmessage?.({ data: copy }));
  };
  return { a, b, posted };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

// Two tabs of one joined device, linked.
async function twoTabs() {
  const tabA = createRepository();
  await tabA.applyFirstCopy(copyOf());
  const tabB = createRepository();
  const pair = linkedPair();
  tabA.connectOtherTabs?.(pair.a);
  tabB.connectOtherTabs?.(pair.b);
  const heardA = vi.fn();
  const heardB = vi.fn();
  tabA.subscribeStoreChange(heardA);
  tabB.subscribeStoreChange(heardB);
  return { tabA, tabB, pair, heardA, heardB };
}

describe('bug-sync-clear-not-told-to-other-tab: a maker write is told to the device\'s other tabs', () => {
  it('a recipe save is heard by the other tab with the recipe id, and by its own tab as a save', async () => {
    const { tabA, heardA, heardB } = await twoTabs();
    await tabA.saveRecipe({ ...structuredClone(R1), name: 'Renamed' }, { expected: R1 });
    await flush();
    expect(heardA).toHaveBeenCalledTimes(1);
    expect(heardA).toHaveBeenCalledWith({ saved: true });
    expect(heardB).toHaveBeenCalledTimes(1);
    expect(heardB).toHaveBeenCalledWith({ otherTab: true, recipeIds: [R1.id] });
  });

  it('a version save and a new version are heard with the version\'s recipe id', async () => {
    const { tabA, heardB } = await twoTabs();
    await tabA.saveVersion({ ...structuredClone(V2), sheetTitle: 'More coconut' });
    await flush();
    expect(heardB).toHaveBeenLastCalledWith({ otherTab: true, recipeIds: [V2.recipeId] });
    const fresh = { ...structuredClone(V1), id: 'v-fresh', sheetCode: codeFromVersionId('v-fresh') };
    await tabA.createVersion(fresh);
    await flush();
    expect(heardB).toHaveBeenCalledTimes(2);
    expect(heardB).toHaveBeenLastCalledWith({ otherTab: true, recipeIds: [V1.recipeId] });
  });

  it('a batch save is heard with the recipe id of the batch\'s version', async () => {
    const { tabA, heardB } = await twoTabs();
    await tabA.saveBatch({ ...structuredClone(B1), tasting: { ...structuredClone(B1.tasting), note: 'Better' } });
    await flush();
    expect(heardB).toHaveBeenLastCalledWith({ otherTab: true, recipeIds: [V1.recipeId] });
    await tabA.saveBatch({ ...structuredClone(B1), tasting: { ...structuredClone(B1.tasting), note: 'Best' } }, { expected: B1 });
    await flush();
    expect(heardB).toHaveBeenCalledTimes(2);
    expect(heardB).toHaveBeenLastCalledWith({ otherTab: true, recipeIds: [V1.recipeId] });
  });

  it('a Clear is heard with no recipe ids, and an import with every recipe (null)', async () => {
    const { tabA, heardB } = await twoTabs();
    await tabA.applyPulled({
      items: [{ kind: 'kept', keptId: 'k-1', tbl: 'batches', id: B1.id, why: 'clash', seq: 20, body: '{}', clearedAt: null }],
      cursor: 20,
      next: false,
    });
    const [entry] = await tabA.lookAtEntries();
    heardB.mockClear();
    await tabA.clearEntry(entry);
    await flush();
    expect(heardB).toHaveBeenCalledTimes(1);
    expect(heardB).toHaveBeenCalledWith({ otherTab: true, recipeIds: [] });
    await tabA.importAll({ recipes: [structuredClone(R1)], versions: [], batches: [], library: [], ...structuredClone(SEED_CATALOG) });
    await flush();
    expect(heardB).toHaveBeenLastCalledWith({ otherTab: true, recipeIds: null });
  });

  it('the engine\'s own writes call this tab\'s listener and post nothing', async () => {
    const { tabA, pair, heardA, heardB } = await twoTabs();
    await tabA.applyPulled({
      items: [{ kind: 'record', tbl: 'recipes', id: R1.id, rev: 2, seq: 40, body: JSON.stringify({ ...R1, name: 'From the Mac' }) }],
      cursor: 40,
      next: false,
    });
    await flush();
    expect(heardA).toHaveBeenCalled();
    expect(heardB).not.toHaveBeenCalled();
    expect(pair.posted).toEqual([]);
  });

  it('the message is { type, recipeIds } and nothing else: no body and no name', async () => {
    const { tabA, pair } = await twoTabs();
    await tabA.saveRecipe({ ...structuredClone(R1), name: 'A private name' }, { expected: R1 });
    expect(pair.posted).toEqual([{ type: 'saved', recipeIds: [R1.id] }]);
    expect(Object.keys(pair.posted[0]).sort()).toEqual(['recipeIds', 'type']);
  });

  it('data that is not a saved message is ignored, and bad recipe ids read as every recipe', async () => {
    const { pair, heardB } = await twoTabs();
    pair.b.onmessage?.({ data: { type: 'something else' } });
    pair.b.onmessage?.({ data: null });
    pair.b.onmessage?.({ data: 'a string' });
    expect(heardB).not.toHaveBeenCalled();
    pair.b.onmessage?.({ data: { type: 'saved', recipeIds: 'x' } });
    expect(heardB).toHaveBeenLastCalledWith({ otherTab: true, recipeIds: null });
    pair.b.onmessage?.({ data: { type: 'saved', recipeIds: [1, 'a'] } });
    expect(heardB).toHaveBeenLastCalledWith({ otherTab: true, recipeIds: null });
    expect(heardB).toHaveBeenCalledTimes(2);
  });

  it('a repository that was never connected saves as before', async () => {
    const lone = createRepository();
    await lone.applyFirstCopy(copyOf());
    const heard = vi.fn();
    lone.subscribeStoreChange(heard);
    await lone.saveRecipe({ ...structuredClone(R1), name: 'Alone' }, { expected: R1 });
    expect(heard).toHaveBeenCalledTimes(1);
    expect(heard).toHaveBeenCalledWith({ saved: true });
  });
});

// 261225-041: a draft that changes in one tab is heard by the other's draft listeners, so This device can redraw its
// list; it is no record write, so no store listener hears it.
describe('a draft that changes is told to the other tabs', () => {
  it("a save and a delete are heard by the other tab's draft listeners and by no store listener", async () => {
    const { tabA, tabB, pair, heardA, heardB } = await twoTabs();
    const draftsA = vi.fn();
    const draftsB = vi.fn();
    tabA.subscribeDraftChange(draftsA);
    tabB.subscribeDraftChange(draftsB);
    await tabA.saveDraft(fittingDraft('plan', V2));
    await flush();
    expect(pair.posted).toEqual([{ type: 'drafts' }]);
    expect(draftsA).toHaveBeenCalledTimes(1);
    expect(draftsB).toHaveBeenCalledTimes(1);
    await tabA.deleteDraft(V2.id, 'plan');
    await flush();
    expect(draftsB).toHaveBeenCalledTimes(2);
    expect(heardA).not.toHaveBeenCalled();
    expect(heardB).not.toHaveBeenCalled();
  });

  it("a creation's Save posts both, and each tab's two listeners hear their own", async () => {
    const { tabA, tabB, pair, heardB } = await twoTabs();
    const draftsB = vi.fn();
    tabB.subscribeDraftChange(draftsB);
    const version = { ...structuredClone(V1), id: 'v-made', recipeId: 'r-made', sheetCode: codeFromVersionId('v-made') };
    await tabA.createRecipeWithVersion({ recipe: { ...structuredClone(R1), id: 'r-made' }, version });
    await flush();
    expect(pair.posted.map((message) => message.type).sort()).toEqual(['drafts', 'saved']);
    expect(heardB).toHaveBeenCalledTimes(1);
    expect(draftsB).toHaveBeenCalledTimes(1);
  });
});
