// @vitest-environment jsdom
//
// 17-09 Task 3 (A25, T-17-75): an amend pen saves with the batch it opened from as `expected`, so a batch another
// device changed under the pen is merged by part (a part the pen did not change keeps the other device's change)
// or, where both changed the same part, left to the store as a clash with a kept copy. The page then shows the
// batch as stored. A real repository over fake-indexeddb on a joined device (applyFirstCopy, so every record has a
// base), the RecipePage mounted whole; the pulled change lands through repository.applyPulled with no pen
// registered, as a pull does while the pen is clean.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route, useParams } from 'react-router';

const box = vi.hoisted(() => ({ repo: null }));
vi.mock('../store/repository.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, repository: new Proxy({}, { get: (_, key) => box.repo[key] }) };
});

import { createRepository } from '../store/repository.js';
import { RecipePage } from './RecipePage.jsx';
import { CatalogFixture } from './catalog.fixtures.jsx';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { RECORD_DRAFT_KEYS, buildDraftRecord } from '../domain/draft.js';
import { amendDraftFromBatch, draftFromBatch } from '../domain/recordDraft.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const group = structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === 'pineapple'));
const RECIPE = group.recipe;
const VERSION = group.versions[0];
const BATCH = group.batches[0];
const VERSION_PATH = `/notebook/${RECIPE.id}/${VERSION.id}`;
const BATCH_PATH = `${VERSION_PATH}/batch/${BATCH.id}`;

const tasted = (batch, note) => ({ ...structuredClone(batch), tasting: { ...structuredClone(batch.tasting), note } });
const churned = (batch, nextTimeNote) => ({ ...structuredClone(batch), churn: { ...structuredClone(batch.churn), nextTimeNote } });

// A device that joined: the one recipe's records as a first copy leaves them, each with a base at rev 1.
async function joinedDevice() {
  const records = { recipes: [RECIPE], versions: [VERSION], batches: [BATCH] };
  let seq = 1;
  const baseRow = (tbl, record) => ({ key: `${tbl}:${record.id}`, tbl, id: record.id, rev: 1, seq: seq++, base: structuredClone(record) });
  const repository = createRepository();
  await repository.applyFirstCopy({
    recipes: structuredClone(records.recipes),
    versions: structuredClone(records.versions),
    batches: structuredClone(records.batches),
    bases: [...records.recipes.map((r) => baseRow('recipes', r)), ...records.versions.map((r) => baseRow('versions', r)), ...records.batches.map((r) => baseRow('batches', r))],
    state: { key: 'device', dataVersion: 1, cursor: 30, copiedAt: '2026-12-16T09:00:00.000Z' },
  });
  return repository;
}

// What another device's change comes as: one pulled page with the batch at rev 2.
const pulledPage = (body) => ({ items: [{ kind: 'record', tbl: 'batches', id: body.id, rev: 2, seq: 41, body: JSON.stringify(body) }], cursor: 41, next: false });

let current = null;
let pageStatus = null;
let originalMatchMedia = null;

function installMatchMedia() {
  Element.prototype.scrollIntoView = vi.fn();
  originalMatchMedia = window.matchMedia;
  window.matchMedia = (query) => {
    const max = query.match(/max-width:\s*([\d.]+)px/);
    const min = query.match(/min-width:\s*([\d.]+)px/);
    let matches = query.includes('pointer: coarse');
    if (max) matches = 1280 <= Number(max[1]);
    else if (min) matches = 1280 >= Number(min[1]);
    return { matches, media: query, addEventListener() {}, removeEventListener() {} };
  };
}

function Keyed({ onPageStatus }) {
  const { recipeId, versionId, batchId } = useParams();
  return <RecipePage key={`${recipeId}::${versionId}::${batchId ?? ''}`} onPageStatus={onPageStatus} />;
}

async function flush(until, turns = 120) {
  for (let i = 0; i < turns; i += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    if (until()) return;
  }
}

async function mountAt(path) {
  pageStatus = vi.fn();
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  await act(async () => {
    root.render(
      <CatalogFixture catalog={SEED_CATALOG}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/notebook/:recipeId/:versionId" element={<Keyed onPageStatus={pageStatus} />} />
            <Route path="/notebook/:recipeId/:versionId/batch/:batchId" element={<Keyed onPageStatus={pageStatus} />} />
          </Routes>
        </MemoryRouter>
      </CatalogFixture>,
    );
  });
  await flush(() => current.container.querySelector('.batch-row') !== null);
  return container;
}

const pen = () => current.container.querySelector('.batch-margin--pen');
const buttonByText = (scope, text) => [...scope.querySelectorAll('button')].find((button) => button.textContent.trim() === text) ?? null;

async function click(element) {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

async function setValue(element, value) {
  const proto = element.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
  await act(async () => {
    setter.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

const tastingField = () => pen().querySelector('textarea[aria-label="How did it turn out?"]');
const nextTimeField = () => pen().querySelector('textarea[aria-label="Next time"]');

async function correct() {
  await click(current.container.querySelector('.batch-row__correct'));
  await flush(() => pen() !== null);
  expect(pen()).not.toBeNull();
}

async function saveBatch() {
  await click(buttonByText(pen(), 'Save batch'));
  await flush(() => pen() === null);
  expect(pen()).toBeNull();
}

beforeEach(async () => {
  globalThis.indexedDB = new IDBFactory();
  box.repo = await joinedDevice();
  installMatchMedia();
});

afterEach(async () => {
  if (current) {
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
  }
  if (originalMatchMedia === undefined) delete window.matchMedia;
  else window.matchMedia = originalMatchMedia;
  originalMatchMedia = null;
  delete Element.prototype.scrollIntoView;
  vi.restoreAllMocks();
});

describe('an amend saved over a batch that changed under its pen (A25)', () => {
  it('the pulled change is in the other part: the stored batch holds the pulled churn and the typed tasting, the page shows both, and the status line is the ordinary one', async () => {
    await mountAt(VERSION_PATH);
    await correct();
    await box.repo.applyPulled(pulledPage(churned(BATCH, 'Pulled next time')));

    await setValue(tastingField(), 'Typed tasting');
    await saveBatch();

    const stored = await box.repo.getBatch(BATCH.id);
    expect(stored.churn.nextTimeNote).toBe('Pulled next time');
    expect(stored.tasting.note).toBe('Typed tasting');
    expect(current.container.textContent).toContain('Pulled next time');
    expect(current.container.textContent).toContain('Typed tasting');
    expect(pageStatus.mock.calls.some(([message]) => message === 'Batch saved.')).toBe(true);
  });

  it('the pulled change is in the part the pen also changes: the stored batch holds the pen\'s tasting and the batch the pen opened from is the waiting change\'s base', async () => {
    await mountAt(VERSION_PATH);
    await correct();
    await box.repo.applyPulled(pulledPage(tasted(BATCH, 'Pulled tasting')));

    await setValue(tastingField(), 'Typed tasting');
    await saveBatch();

    expect((await box.repo.getBatch(BATCH.id)).tasting.note).toBe('Typed tasting');
    const waiting = await box.repo.waitingChanges();
    expect(waiting).toHaveLength(1);
    expect(waiting[0]).toMatchObject({ tbl: 'batches', id: BATCH.id });
    expect(waiting[0].base).toEqual(BATCH);
    expect(current.container.textContent).toContain('Typed tasting');
  });

  it('an amend with nothing changed under it calls saveBatch with the record and expected equal to the stored batch, and the stored batch is the record', async () => {
    await mountAt(VERSION_PATH);
    const save = vi.spyOn(box.repo, 'saveBatch');
    await correct();
    await setValue(nextTimeField(), 'A new next time');
    await saveBatch();

    expect(save).toHaveBeenCalledTimes(1);
    const [record, options] = save.mock.calls[0];
    expect(options).toEqual({ expected: BATCH, draft: expect.objectContaining({ versionId: VERSION.id, kind: 'amend' }) });
    expect(await box.repo.getBatch(BATCH.id)).toEqual(record);
    expect(record.churn.nextTimeNote).toBe('A new next time');
  });

  it('a new batch is saved with no expected', async () => {
    await mountAt(VERSION_PATH);
    const save = vi.spyOn(box.repo, 'saveBatch');
    await click(buttonByText(current.container, 'Record another') ?? buttonByText(current.container, 'Record batch'));
    await flush(() => pen() !== null);
    expect(pen()).not.toBeNull();
    await setValue(pen().querySelector('input[type="date"]'), '2026-12-01');
    await saveBatch();

    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0][1]).toEqual({ draft: expect.objectContaining({ versionId: VERSION.id, kind: 'record' }) });
    expect(save.mock.calls[0][0].id).not.toBe(BATCH.id);
  });

  it('a pen restored from a kept draft that amends a batch saves with the batch the page\'s list held at the restore as expected', async () => {
    const baseline = draftFromBatch(BATCH);
    await box.repo.saveDraft(
      buildDraftRecord({
        versionId: VERSION.id,
        kind: 'amend',
        payload: { ...structuredClone(baseline), nextTimeNote: 'From the kept draft' },
        amendingBatchId: BATCH.id,
        amendBaseline: baseline,
        amendOpener: 'correct',
        now: '2026-12-16T08:00:00.000Z',
      }),
    );
    expect(RECORD_DRAFT_KEYS).toBeDefined();
    const save = vi.spyOn(box.repo, 'saveBatch');
    await mountAt(BATCH_PATH);
    await flush(() => pen() !== null);
    expect(pen()).not.toBeNull();
    await saveBatch();

    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0][1]).toEqual({ expected: BATCH, draft: expect.objectContaining({ versionId: VERSION.id, kind: 'amend' }) });
    expect((await box.repo.getBatch(BATCH.id)).churn.nextTimeNote).toBe('From the kept draft');
  });

  it('the pen\'s Cancel and a later new recording leave no batch kept from the earlier amend: a new batch after an amend is saved with no expected', async () => {
    await mountAt(VERSION_PATH);
    const save = vi.spyOn(box.repo, 'saveBatch');
    await correct();
    await click(buttonByText(pen(), 'Cancel'));
    expect(pen()).toBeNull();
    expect(save).not.toHaveBeenCalled();

    await click(buttonByText(current.container, 'Record another') ?? buttonByText(current.container, 'Record batch'));
    await flush(() => pen() !== null);
    await setValue(pen().querySelector('input[type="date"]'), '2026-12-02');
    await saveBatch();

    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0][1]).toEqual({ draft: expect.objectContaining({ versionId: VERSION.id, kind: 'record' }) });
  });
});

describe('a kept Correct draft over a batch that has changed since (bug-kept-correct-draft-overwrites-newer-batch)', () => {
  // The change is already on the device when the draft is stored: a file imported beside it, another window's Save where
  // a browser has no Web Locks, or a pull that came before the first words were written.
  async function reopened(newest, words, amendOpener = 'correct') {
    const baseline = amendDraftFromBatch(BATCH, amendOpener);
    await box.repo.applyPulled(pulledPage(newest));
    await box.repo.saveDraft(
      buildDraftRecord({ versionId: VERSION.id, kind: 'amend', payload: { ...baseline, ...words }, amendingBatchId: BATCH.id, amendBaseline: baseline, amendOpener, now: '2026-12-16T08:00:00.000Z' }),
    );
    await mountAt(BATCH_PATH);
    await flush(() => pen() !== null);
    expect(pen()).not.toBeNull();
  }
  const draftNow = () => box.repo.getDraft(VERSION.id);

  it.each(['correct', 'record-a-tasting'])('the change is in the other part (%s): the pen shows it, Save keeps it and nothing clashes', async (opener) => {
    const newest = tasted(BATCH, 'Their tasting');
    await reopened(newest, { nextTimeNote: 'My next time' }, opener);
    expect(tastingField().value).toBe('Their tasting');
    expect(nextTimeField().value).toBe('My next time');
    await saveBatch();
    const stored = await box.repo.getBatch(BATCH.id);
    expect(stored.tasting).toEqual(newest.tasting);
    expect(stored.churn.nextTimeNote).toBe('My next time');
    expect((await box.repo.waitingChanges())[0].base).toEqual(newest);
    expect(await draftNow()).toBeUndefined();
  });

  it('the change is in the same part: my words show and are saved, and the batch the typing found is the waiting change\'s base, so the store keeps the other copy', async () => {
    await reopened(tasted(BATCH, 'Their tasting'), { note: 'My tasting' });
    expect(tastingField().value).toBe('My tasting');
    await saveBatch();
    expect((await box.repo.getBatch(BATCH.id)).tasting.note).toBe('My tasting');
    const waiting = await box.repo.waitingChanges();
    expect(waiting).toHaveLength(1);
    expect(waiting[0].base.tasting).toEqual(BATCH.tasting);
    expect(waiting[0].baseRev).toBe(2);
  });

  it('both parts changed, one of them typed in: the same part is mine with a clash, the other is theirs', async () => {
    const newest = { ...tasted(BATCH, 'Their tasting'), churn: churned(BATCH, 'Their next time').churn };
    await reopened(newest, { note: 'My tasting' });
    expect([tastingField().value, nextTimeField().value]).toEqual(['My tasting', 'Their next time']);
    await saveBatch();
    const stored = await box.repo.getBatch(BATCH.id);
    expect([stored.tasting.note, stored.churn.nextTimeNote]).toEqual(['My tasting', 'Their next time']);
    const [{ base }] = await box.repo.waitingChanges();
    expect([base.tasting, base.churn]).toEqual([BATCH.tasting, newest.churn]);
  });

  it('the stored draft takes the newest part too, so a second return finds nothing to take over', async () => {
    const newest = tasted(BATCH, 'Their tasting');
    await reopened(newest, { nextTimeNote: 'My next time' });
    await flush(() => false, 60);
    const row = await draftNow();
    expect([row.payload.note, row.amendBaseline.note]).toEqual(['Their tasting', 'Their tasting']);
    expect([row.payload.nextTimeNote, row.amendBaseline.nextTimeNote]).toEqual(['My next time', BATCH.churn.nextTimeNote ?? '']);
  });

  it('the batch already says what was typed: the pen is clean, no draft is left and Escape closes it', async () => {
    await reopened({ ...tasted(BATCH, 'Their tasting'), churn: churned(BATCH, 'My next time').churn }, { nextTimeNote: 'My next time' });
    expect(tastingField().value).toBe('Their tasting');
    await flush(() => false, 10);
    expect(await draftNow()).toBeUndefined();
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    await flush(() => pen() === null);
    expect(pen()).toBeNull();
  });

  it('guard: Cancel discards the draft alone and shows the newest batch', async () => {
    const newest = tasted(BATCH, 'Their tasting');
    await reopened(newest, { nextTimeNote: 'My next time' });
    await click(buttonByText(pen(), 'Cancel'));
    await flush(() => pen() === null);
    await flush(() => false, 5);
    expect(await box.repo.getBatch(BATCH.id)).toEqual(newest);
    expect(await draftNow()).toBeUndefined();
    expect(await box.repo.waitingChanges()).toEqual([]);
    expect(current.container.textContent).toContain('Their tasting');
  });
});
