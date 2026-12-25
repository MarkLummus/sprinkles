// Pins Mark's List bug bug-pen-saves-step-backup-refuses across a real
// IndexedDB round trip: a version saved through the pen (Save as new version
// and Save over this version) is exported, checked by validateStoreFile and
// imported into a fresh store. The pen must never store a step that check
// refuses. It also pins the second bug, bug-pen-huge-grams-on-removed-line-backup-refuses:
// a whole number of 309 digits typed into a removed line's amount. fake-indexeddb/auto installs indexedDB and every IDB constructor on
// the global before repository.js loads (its module-level singleton opens the
// store on import), so it must be the first import.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, it, beforeEach, expect } from 'vitest';
import { createRepository } from './repository.js';
import { buildDraftRecord, draftMatchesVersion } from '../domain/draft.js';
import { moveStep } from '../domain/creationSteps.js';
import { seedIfEmpty } from './seed.js';
import { exportStore, validateStoreFile, importStore } from './transfer.js';
import { oliveOilVersion } from '../data/olive-oil.js';
import { createChildVersion, saveOverVersion, versionsForRecipe } from '../domain/lineage.js';
import {
  isPenDraftDirty,
  penDraftFromVersion,
  penFieldsFromDraft,
  penSaveBlock,
  setPenField,
  setPenGrams,
  setPenStepField,
  setPenStepTarget,
  togglePenLine,
  togglePenStepRemoved,
  togglePenStepUses,
} from '../domain/penDraft.js';

beforeEach(() => {
  // A fresh database per test — the repository opens its connection when
  // createRepository() runs, after this reset.
  globalThis.indexedDB = new IDBFactory();
});

const NOW = '2026-11-23T12:00:00.000Z';
const CLEAN_CHILD_ID = 'olive-oil-ice-cream-v1-bdk-clean';
const SAVED_ID = 'olive-oil-ice-cream-v1-bdk-saved';

// The pen's own save path, in the order usePenDraft.checkSave and
// useVersionPen use it: the draft is seeded from the opened version, the
// Version name is typed, the edit is made, the gate must pass, then the
// fields go through penFieldsFromDraft into the constructor and the store.
async function savedThroughPen(repository, opened, kind, edit) {
  let draft = penDraftFromVersion(opened);
  draft = setPenField(draft, 'versionLabel', kind === 'over' ? opened.versionLabel : 'Round trip');
  draft = edit(draft);
  const versions = versionsForRecipe(await repository.listVersions(), opened.recipeId).filter(
    (v) => kind !== 'over' || v.id !== opened.id,
  );
  expect(penSaveBlock(draft, opened, versions)).toBeNull();
  const fields = penFieldsFromDraft(draft, opened);
  if (kind === 'over') {
    await repository.saveVersion(saveOverVersion(opened, fields, { now: NOW }), { expected: opened });
    return opened.id;
  }
  await repository.createVersion(createChildVersion(opened, fields, { id: SAVED_ID, now: NOW }));
  return SAVED_ID;
}

// Export, JSON, check, import into a fresh store: the backup round trip.
async function roundTrip(repository) {
  const exported = JSON.parse(JSON.stringify(await exportStore(repository)));
  expect(validateStoreFile(exported)).toEqual({ ok: true, errors: [] });
  globalThis.indexedDB = new IDBFactory();
  const second = createRepository();
  expect(await importStore(second, exported)).toMatchObject({ ok: true, errors: [] });
  return second;
}

// The version the pen opens on for each save: the stored Olive Oil v1 for a new
// version, a stored clean child of it for save over.
async function setUp(kind) {
  const repository = createRepository();
  await seedIfEmpty(repository);
  const v1 = await repository.getVersion(oliveOilVersion.id);
  if (kind === 'new') return { repository, opened: v1 };
  const field = penFieldsFromDraft(setPenField(penDraftFromVersion(v1), 'versionLabel', 'Clean child'), v1);
  await repository.createVersion(createChildVersion(v1, field, { id: CLEAN_CHILD_ID, now: NOW }));
  return { repository, opened: await repository.getVersion(CLEAN_CHILD_ID) };
}

const SAVES = [['new'], ['over']];

// Number() reads this many 9s as Infinity; JSON writes Infinity as null.
const HUGE_AMOUNT = '9'.repeat(309);

function blankTarget0(draft) {
  return setPenStepTarget(setPenStepTarget(draft, 1, 0, 'label', ''), 1, 0, 'value', '');
}

describe('a live step with a target of both sides blank, saved through the pen', () => {
  it.each(SAVES)('exports, passes the store file check and imports (%s)', async (kind) => {
    const { repository, opened } = await setUp(kind);
    const id = await savedThroughPen(repository, opened, kind, blankTarget0);

    const second = await roundTrip(repository);
    const imported = await second.getVersion(id);
    expect(imported.method.find((step) => step.n === 1).targets).toEqual([]);
  });
});

describe('a removed step with a blank field, saved through the pen', () => {
  const removedStep1 = (edit) => (draft) => togglePenStepRemoved(edit(draft), 1);

  it.each(SAVES)('a blank lead-in saves as the opened step holds it (%s)', async (kind) => {
    const { repository, opened } = await setUp(kind);
    const id = await savedThroughPen(repository, opened, kind, removedStep1((d) => setPenStepField(d, 1, 'leadIn', '')));

    const second = await roundTrip(repository);
    const step = (await second.getVersion(id)).method.find((s) => s.n === 1);
    expect(step.removed).toBe(true);
    expect(step.leadIn).toBe(opened.method.find((s) => s.n === 1).leadIn);
  });

  it.each(SAVES)('a blank instruction saves as the opened step holds it (%s)', async (kind) => {
    const { repository, opened } = await setUp(kind);
    const id = await savedThroughPen(repository, opened, kind, removedStep1((d) => setPenStepField(d, 1, 'instruction', '')));

    const second = await roundTrip(repository);
    const step = (await second.getVersion(id)).method.find((s) => s.n === 1);
    expect(step.removed).toBe(true);
    expect(step.instruction).toBe(opened.method.find((s) => s.n === 1).instruction);
  });

  it.each(SAVES)('a target with one side blank saves as the opened step holds it (%s)', async (kind) => {
    const { repository, opened } = await setUp(kind);
    const id = await savedThroughPen(repository, opened, kind, removedStep1((d) => setPenStepTarget(d, 1, 0, 'value', '')));

    const second = await roundTrip(repository);
    const step = (await second.getVersion(id)).method.find((s) => s.n === 1);
    expect(step.removed).toBe(true);
    expect(step.targets[0]).toEqual(opened.method.find((s) => s.n === 1).targets[0]);
  });

  it.each(SAVES)('an edit that holds words is saved as typed (%s)', async (kind) => {
    const { repository, opened } = await setUp(kind);
    const rowId = opened.rows[0].id;
    const id = await savedThroughPen(
      repository,
      opened,
      kind,
      removedStep1((d) => togglePenStepUses(setPenStepField(d, 1, 'instruction', 'Warm the milk first'), 1, rowId)),
    );

    const second = await roundTrip(repository);
    const saved = (await second.getVersion(id)).method.find((s) => s.n === 1);
    const was = opened.method.find((s) => s.n === 1);
    expect(saved.removed).toBe(true);
    expect(saved.instruction).toBe('Warm the milk first');
    expect(saved.uses).toEqual(was.uses.includes(rowId) ? was.uses.filter((u) => u !== rowId) : was.uses.concat(rowId));
  });
});

// Sketch 017 CONTRACT sections 4 and 7: the pen saves the order it shows, a
// backup holding that order passes validateStoreFile and imports, and a kept
// draft with the order restores. These are pins: the domain already holds, so a
// failure here is a finding.
describe('a step order changed through the pen', () => {
  it.each(SAVES)('exports, passes the store file check and imports in the order saved (%s)', async (kind) => {
    const { repository, opened } = await setUp(kind);
    let savedFields = null;
    const id = await savedThroughPen(repository, opened, kind, (draft) => {
      const moved = moveStep(draft, 3, 'up');
      savedFields = penFieldsFromDraft(moved, opened);
      return moved;
    });

    const second = await roundTrip(repository);
    const imported = await second.getVersion(id);
    expect(imported.method.map((step) => step.n)).toEqual(savedFields.method.map((step) => step.n));
    for (const step of imported.method) {
      expect(step).toEqual(savedFields.method.find((candidate) => candidate.n === step.n));
    }
  });

  it.each(SAVES)('a step removed and another moved past it imports in the draft order (%s)', async (kind) => {
    const { repository, opened } = await setUp(kind);
    let draftOrder = null;
    const id = await savedThroughPen(repository, opened, kind, (draft) => {
      const moved = moveStep(togglePenStepRemoved(draft, 2), 3, 'up');
      draftOrder = moved.method.map((step) => step.n);
      return moved;
    });

    const second = await roundTrip(repository);
    const imported = await second.getVersion(id);
    expect(imported.method.map((step) => step.n)).toEqual(draftOrder);
    expect(imported.method.find((step) => step.n === 2).removed).toBe(true);
  });

  it('a kept pen draft with the moved order passes draftMatchesVersion and reads as unsaved work', async () => {
    const { repository, opened } = await setUp('new');
    const payload = moveStep(penDraftFromVersion(opened), 3, 'up');
    const record = buildDraftRecord({ versionId: opened.id, kind: 'plan', payload, penOpenedAt: NOW, now: NOW });
    await repository.saveDraft(record);
    const read = await repository.getDraft(opened.id);
    expect(draftMatchesVersion(read, opened, [], null)).toBe(true);
    expect(isPenDraftDirty('developing', read.payload, opened)).toBe(true);
  });
});

describe('a 309-digit amount on a line that is out, saved through the pen', () => {
  it.each(SAVES)('a removed line saves the amount the opened version holds (%s)', async (kind) => {
    const { repository, opened } = await setUp(kind);
    const id = await savedThroughPen(repository, opened, kind, (draft) =>
      togglePenLine(setPenGrams(draft, 'row-02', 0, HUGE_AMOUNT), 'row-02', 0),
    );

    const second = await roundTrip(repository);
    const line = (await second.getVersion(id)).rows.find((row) => row.id === 'row-02').portions[0];
    expect(line.removed).toBe(true);
    expect(line.grams).toBe(opened.rows.find((row) => row.id === 'row-02').portions[0].grams);
  });

  it.each(SAVES)('a line in a removed step saves the amount the opened version holds (%s)', async (kind) => {
    const { repository, opened } = await setUp(kind);
    const id = await savedThroughPen(repository, opened, kind, (draft) =>
      togglePenStepRemoved(setPenGrams(draft, 'row-03', 0, HUGE_AMOUNT), 8),
    );

    const second = await roundTrip(repository);
    const imported = await second.getVersion(id);
    expect(imported.method.find((step) => step.n === 8).removed).toBe(true);
    expect(imported.rows.find((row) => row.id === 'row-03').portions[0].grams).toBe(
      opened.rows.find((row) => row.id === 'row-03').portions[0].grams,
    );
  });
});
