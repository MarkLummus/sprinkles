import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { augustSecondBatch } from '../data/batch-2026-08-02.js';
import { mexicanChocolateV3Batch } from '../data/mexican-chocolate.js';
import { oliveOilVersion } from '../data/olive-oil.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { asMadeForPortion, completeRecord, createBatch } from './batch.js';
import { mergeBatch } from './merge.js';
import { BATTERY_FIELDS } from './battery.js';
import {
  CHURN_DATE_BLOCKED_MESSAGE,
  amendDraftFromBatch,
  batchSavedStatus,
  blankRecordDraft,
  buildChurnFieldsFromDraft,
  buildTastingFieldsFromDraft,
  draftFromBatch,
  isChurnDateRequired,
  isDraftDirty,
  isTastingBodyField,
  keptAmendOver,
  parseAllMeasuredFields,
  recordFieldsFromDraft,
  removeTastingSection,
  restoreDraftFromUndo,
  openTastingSection,
  setAsMadePortion,
  setRecordField,
  setRecordMark,
  setStepChange,
  tastingHasInk,
  tastingPayloadFromDraft,
  toggleDeclaredDefect,
  toggleDefect,
  validateRecordDraft,
} from './recordDraft.js';

// The names the import key scan refuses as keys (WR-01 of the Phase 5 review).
const RESERVED_ROW_IDS = ['__proto__', 'constructor', 'prototype'];

// A draft holding only what the save gate reads: the churn date and the
// battery's measured fields, all blank.
function gateDraft(overrides = {}) {
  const draft = { churnDate: '' };
  for (const field of BATTERY_FIELDS) draft[field.key] = '';
  return { ...draft, ...overrides };
}

describe('validateRecordDraft — the record pen\'s save gate', () => {
  it('blocks a blank churn date once every measurement is clean', () => {
    const result = validateRecordDraft(gateDraft());
    expect(result.blockedDateMessage).toBe(CHURN_DATE_BLOCKED_MESSAGE);
    expect(result.invalidFieldKey).toBe(null);
    expect(result.fieldErrors).toEqual({});
  });

  it('reports the measurements first: two malformed fields block, the date does not', () => {
    const result = validateRecordDraft(gateDraft({ churnDurationMinutes: '-3', temperingMinutes: '-2' }));
    expect(result.invalidFieldKey).toBe('churnDurationMinutes');
    expect(Object.keys(result.fieldErrors)).toEqual(['churnDurationMinutes', 'temperingMinutes']);
    expect(result.blockedDateMessage).toBe(null);
  });

  it('lets a churn date with clean fields through', () => {
    const result = validateRecordDraft(gateDraft({ churnDate: '2026-08-09' }));
    expect(result.blockedDateMessage).toBe(null);
    expect(result.invalidFieldKey).toBe(null);
    expect(result.fieldErrors).toEqual({});
  });

  it('leaves its argument unchanged, and answers the same twice', () => {
    for (const draft of [
      gateDraft(),
      gateDraft({ churnDurationMinutes: '-3', temperingMinutes: '-2' }),
      gateDraft({ churnDate: '2026-08-09' }),
    ]) {
      const before = structuredClone(draft);
      const first = validateRecordDraft(draft);
      expect(draft).toEqual(before);
      expect(validateRecordDraft(draft)).toEqual(first);
    }
  });
});

// decide-churn-date-on-a-saved-batch-without-one (Mark, 2026-11-29; bug-tasting-
// refused-when-churn-date-unknown): the date is asked for on a new record and on
// a batch that had one, never on a batch saved without one. The rule reads the
// amend baseline (what the batch held when the pen opened), not the draft.
describe('isChurnDateRequired and the save gate\'s second argument', () => {
  it('requires the date for a new record and for a baseline that holds one, not for a baseline that holds none', () => {
    expect(isChurnDateRequired(null)).toBe(true);
    expect(isChurnDateRequired({ churnDate: '' })).toBe(false);
    expect(isChurnDateRequired({ churnDate: '2026-08-02' })).toBe(true);
  });

  it('keeps the one-argument gate blocking a blank date', () => {
    expect(validateRecordDraft(gateDraft()).blockedDateMessage).toBe(CHURN_DATE_BLOCKED_MESSAGE);
  });

  it('lets a blank date through when the baseline held none', () => {
    expect(validateRecordDraft(gateDraft(), { churnDate: '' }).blockedDateMessage).toBe(null);
  });

  it('still blocks a blank date when the baseline held one (a saved date cannot be cleared)', () => {
    expect(validateRecordDraft(gateDraft(), { churnDate: '2026-08-02' }).blockedDateMessage).toBe(CHURN_DATE_BLOCKED_MESSAGE);
  });

  it('reports a malformed measurement first even on an undated baseline', () => {
    const result = validateRecordDraft(gateDraft({ churnDurationMinutes: '-3' }), { churnDate: '' });
    expect(result.invalidFieldKey).toBe('churnDurationMinutes');
    expect(result.blockedDateMessage).toBe(null);
  });

  it('takes a tasting on the seeded undated Mexican Chocolate batch and keeps its date null', () => {
    const baseline = amendDraftFromBatch(mexicanChocolateV3Batch, 'record-a-tasting');
    const draft = setRecordField(baseline, 'note', 'Smooth.');
    const result = validateRecordDraft(draft, baseline);
    expect(result.blockedDateMessage).toBe(null);
    expect(recordFieldsFromDraft(draft, result.parsed).churnFields.churnDate).toBe(null);
  });
});

const TASTING_BODY_FIELDS = ['tastedDate', 'temperingMinutes', 'tastingTempC', 'note', 'meltTestG', 'meltStyle', 'fromFreezer'];

function inkedDraft() {
  return {
    ...blankRecordDraft(),
    churnDate: '2026-08-09',
    tastingOpen: true,
    tastedDate: '2026-08-10',
    note: 'Firm, clean finish',
    marks: { hardness: 2 },
    defects: ['icy'],
    declaredDefects: ['grainy'],
  };
}

function pendingUndoOf(draft) {
  return tastingPayloadFromDraft(draft);
}

describe('isDraftDirty', () => {
  it('reads a blank draft as clean and a typed one as dirty, with no baseline', () => {
    expect(isDraftDirty('recording', blankRecordDraft())).toBe(false);
    expect(isDraftDirty('recording', { ...blankRecordDraft(), churnDate: '2026-08-09' })).toBe(true);
    expect(isDraftDirty('reading', inkedDraft())).toBe(false);
  });

  it('compares against the baseline when one is given', () => {
    const baseline = draftFromBatch(structuredClone(augustSecondBatch));
    expect(isDraftDirty('recording', structuredClone(baseline), baseline)).toBe(false);
    expect(isDraftDirty('recording', { ...structuredClone(baseline), note: `${baseline.note}!` }, baseline)).toBe(true);
  });

  it('leaves its arguments unchanged, and answers the same twice', () => {
    const baseline = draftFromBatch(structuredClone(augustSecondBatch));
    const draft = inkedDraft();
    for (const args of [
      ['recording', draft, null],
      ['recording', draft, baseline],
    ]) {
      const before = structuredClone(args);
      const first = isDraftDirty(...args);
      expect(args).toEqual(before);
      expect(isDraftDirty(...args)).toBe(first);
    }
  });
});

describe('draftFromBatch', () => {
  it('leaves the batch unchanged, and answers the same twice', () => {
    const batch = structuredClone(augustSecondBatch);
    const first = draftFromBatch(batch);
    expect(batch).toEqual(augustSecondBatch);
    expect(draftFromBatch(batch)).toEqual(first);
  });

  it('does not share its asMade, stepChanges or marks with the batch', () => {
    const batch = structuredClone(augustSecondBatch);
    const draft = draftFromBatch(batch);
    for (const key of Object.keys(draft.asMade)) expect(draft.asMade[key]).not.toBe(batch.churn.asMade[key]);
    expect(draft.stepChanges).not.toBe(batch.churn.stepChanges);
    if (batch.tasting) expect(draft.marks).not.toBe(batch.tasting.marks);
  });

  it('reads a batch with no tasting as a closed, blank tasting side', () => {
    const batch = structuredClone(augustSecondBatch);
    batch.tasting = null;
    const draft = draftFromBatch(batch);
    expect(draft.tastingOpen).toBe(false);
    expect(draft.marks).toEqual({});
    expect(tastingHasInk(draft)).toBe(false);
  });

  it.each(RESERVED_ROW_IDS)('reads a stored as-made row id %s back as an own key (WR-01)', (name) => {
    const batch = structuredClone(augustSecondBatch);
    batch.churn.asMade = Object.fromEntries([[name, [null, 12]]]);
    const draft = draftFromBatch(batch);
    expect(Object.prototype.hasOwnProperty.call(draft.asMade, name)).toBe(true);
    expect(draft.asMade[name]).toEqual(['', '12']);
    expect(Object.getPrototypeOf(draft.asMade)).toBe(Object.prototype);
  });

  it('keeps the key order of the stored as-made map', () => {
    const draft = draftFromBatch(structuredClone(augustSecondBatch));
    expect(Object.keys(draft.asMade)).toEqual(Object.keys(augustSecondBatch.churn.asMade));
    expect(Object.keys(draft.asMade)).toEqual(['row-01', 'row-02', 'row-03', 'row-09']);
  });
});

describe('tastingHasInk and tastingPayloadFromDraft', () => {
  it('sees no ink in a blank draft and ink in an inked one', () => {
    expect(tastingHasInk(blankRecordDraft())).toBe(false);
    expect(tastingHasInk(inkedDraft())).toBe(true);
  });

  it('leave the draft unchanged and answer the same twice', () => {
    const draft = inkedDraft();
    const before = structuredClone(draft);
    const hasInk = tastingHasInk(draft);
    const payload = tastingPayloadFromDraft(draft);
    expect(draft).toEqual(before);
    expect(tastingHasInk(draft)).toBe(hasInk);
    expect(tastingPayloadFromDraft(draft)).toEqual(payload);
  });

  it('give a payload that shares no marks or lists with the draft', () => {
    const draft = inkedDraft();
    const payload = tastingPayloadFromDraft(draft);
    expect(payload.marks).not.toBe(draft.marks);
    expect(payload.defects).not.toBe(draft.defects);
    expect(payload.declaredDefects).not.toBe(draft.declaredDefects);
  });
});

describe('restoreDraftFromUndo', () => {
  it('writes the tasting side back and reopens the section', () => {
    const inked = inkedDraft();
    const undo = pendingUndoOf(inked);
    const restored = restoreDraftFromUndo(removeTastingSection(inked), undo);
    expect(restored).toEqual(inked);
  });

  it('leaves both arguments unchanged, answers the same twice, and shares nothing with the undo', () => {
    const draft = removeTastingSection(inkedDraft());
    const undo = pendingUndoOf(inkedDraft());
    const draftBefore = structuredClone(draft);
    const undoBefore = structuredClone(undo);
    const first = restoreDraftFromUndo(draft, undo);
    expect(draft).toEqual(draftBefore);
    expect(undo).toEqual(undoBefore);
    expect(restoreDraftFromUndo(draft, undo)).toEqual(first);
    expect(first.marks).not.toBe(undo.marks);
    expect(first.defects).not.toBe(undo.defects);
    expect(first.declaredDefects).not.toBe(undo.declaredDefects);
  });
});

describe('removeTastingSection', () => {
  it('closes the section and blanks every tasting-body field, leaving the churn fields', () => {
    const inked = { ...inkedDraft(), churnDurationMinutes: '24', temperingMinutes: '5', fromFreezer: 'yes' };
    const removed = removeTastingSection(inked);
    const blank = blankRecordDraft();
    expect(removed.tastingOpen).toBe(false);
    for (const key of [...TASTING_BODY_FIELDS, 'marks', 'defects', 'declaredDefects']) {
      expect(removed[key]).toEqual(blank[key]);
    }
    expect(removed.churnDate).toBe('2026-08-09');
    expect(removed.churnDurationMinutes).toBe('24');
  });

  it('leaves its argument unchanged and answers the same twice', () => {
    const draft = inkedDraft();
    const before = structuredClone(draft);
    const first = removeTastingSection(draft);
    expect(draft).toEqual(before);
    expect(removeTastingSection(draft)).toEqual(first);
  });
});

describe('buildChurnFieldsFromDraft and buildTastingFieldsFromDraft', () => {
  function builtInputs() {
    const draft = draftFromBatch(structuredClone(augustSecondBatch));
    const { parsed } = parseAllMeasuredFields(draft);
    return { draft, parsed };
  }

  it('leave the draft and parsed unchanged, and answer the same twice', () => {
    const { draft, parsed } = builtInputs();
    const draftBefore = structuredClone(draft);
    const parsedBefore = structuredClone(parsed);
    const churn = buildChurnFieldsFromDraft(draft, parsed);
    const tasting = buildTastingFieldsFromDraft(draft, parsed);
    expect(draft).toEqual(draftBefore);
    expect(parsed).toEqual(parsedBefore);
    expect(buildChurnFieldsFromDraft(draft, parsed)).toEqual(churn);
    expect(buildTastingFieldsFromDraft(draft, parsed)).toEqual(tasting);
  });

  it('turn blank strings into null and parsed measurements into numbers', () => {
    const { draft, parsed } = builtInputs();
    const blank = { ...blankRecordDraft(), churnDate: '2026-08-09' };
    const { parsed: blankParsed } = parseAllMeasuredFields(blank);
    const churn = buildChurnFieldsFromDraft(blank, blankParsed);
    expect(churn.churnDate).toBe('2026-08-09');
    expect(churn.atDraw).toBe(null);
    expect(churn.ingredientNotes).toBe(null);
    expect(churn.outOfMachineTempC).toBe(null);
    const tasting = buildTastingFieldsFromDraft(blank, blankParsed);
    expect(tasting.note).toBe(null);
    expect(tasting.defects).toBe(null);
    expect(tasting.tastingTempC).toBe(null);
    expect(buildTastingFieldsFromDraft(draft, parsed).tastingTempC).toBe(parsed.tastingTempC.value);
  });

  it('drops an as-made row whose every portion is blank, and keeps one with a number', () => {
    const draft = { ...blankRecordDraft(), churnDate: '2026-08-09', asMade: { empty: ['', ''], some: ['12', ''] } };
    const { parsed } = parseAllMeasuredFields(draft);
    const churn = buildChurnFieldsFromDraft(draft, parsed);
    expect(Object.keys(churn.asMade)).toEqual(['some']);
    expect(churn.asMade.some).toEqual([12, null]);
  });

  it.each(RESERVED_ROW_IDS)('builds churn.asMade with an own key for the row id %s (WR-01)', (name) => {
    const draft = {
      ...blankRecordDraft(),
      churnDate: '2026-08-09',
      asMade: Object.fromEntries([[name, ['', '12']], ['empty', ['', '']]]),
    };
    const { parsed } = parseAllMeasuredFields(draft);
    const churn = buildChurnFieldsFromDraft(draft, parsed);
    expect(Object.prototype.hasOwnProperty.call(churn.asMade, name)).toBe(true);
    expect(churn.asMade[name]).toEqual([null, 12]);
    expect(Object.prototype.hasOwnProperty.call(churn.asMade, 'empty')).toBe(false);
    expect(Object.getPrototypeOf(churn.asMade)).toBe(Object.prototype);
  });

  it('keeps the key order of the as-made map', () => {
    const { draft, parsed } = builtInputs();
    expect(Object.keys(buildChurnFieldsFromDraft(draft, parsed).asMade)).toEqual([
      'row-01',
      'row-02',
      'row-03',
      'row-09',
    ]);
  });
});

describe('a reserved row id through type, save, reload and reopen (WR-01)', () => {
  const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  it.each(RESERVED_ROW_IDS)('keeps the grams typed against the row id %s', (name) => {
    const version = structuredClone(oliveOilVersion);
    version.rows[0] = { ...version.rows[0], id: name };
    const draft = setAsMadePortion({ ...blankRecordDraft(), churnDate: '2026-08-09' }, version, name, 1, '12');

    const { churnFields } = recordFieldsFromDraft(draft, parseAllMeasuredFields(draft).parsed);
    expect(hasOwn(churnFields.asMade, name)).toBe(true);
    expect(churnFields.asMade[name]).toEqual([null, 12]);

    const batch = createBatch(version, churnFields, null, {
      id: 'b-reserved',
      now: '2026-08-09T09:00:00.000Z',
      catalog: SEED_CATALOG,
    });
    expect(hasOwn(batch.churn.asMade, name)).toBe(true);
    expect(asMadeForPortion(batch, name, 1)).toBe(12);

    const stored = structuredClone(batch);
    const reopened = draftFromBatch(stored);
    expect(hasOwn(reopened.asMade, name)).toBe(true);
    expect(reopened.asMade[name]).toEqual(['', '12']);
    expect(isDraftDirty('recording', reopened, draftFromBatch(stored))).toBe(false);

    const edited = setAsMadePortion(reopened, version, name, 1, '13');
    expect(isDraftDirty('recording', edited, draftFromBatch(stored))).toBe(true);

    const corrected = completeRecord(
      stored,
      recordFieldsFromDraft(edited, parseAllMeasuredFields(edited).parsed).churnFields,
      null,
      { now: '2026-08-10T09:00:00.000Z' },
    );
    expect(asMadeForPortion(corrected, name, 1)).toBe(13);
  });
});

describe('batchSavedStatus', () => {
  it('says "Batch saved." for a record that carries a changed date (decide-notice-copy)', () => {
    const record = { ...structuredClone(augustSecondBatch), changed: '2026-08-12T00:00:00.000Z' };
    const before = structuredClone(record);
    const first = batchSavedStatus(record);
    expect(first).toBe('Batch saved.');
    expect(record).toEqual(before);
    expect(batchSavedStatus(record)).toBe(first);
  });

  it('says "Batch saved." for a record with no changed date (decide-notice-copy)', () => {
    const record = { ...structuredClone(augustSecondBatch), changed: null };
    const first = batchSavedStatus(record);
    expect(first).toBe('Batch saved.');
    expect(batchSavedStatus(record)).toBe(first);
  });
});

describe('setRecordField', () => {
  it('writes the raw string under the field and leaves the other fields', () => {
    const draft = blankRecordDraft();
    const next = setRecordField(draft, 'churnDate', '2026-10-09');
    expect(next.churnDate).toBe('2026-10-09');
    expect(next.note).toBe('');
    expect(next).not.toBe(draft);
  });

  it('leaves its input unchanged and answers the same twice', () => {
    const draft = blankRecordDraft();
    const before = structuredClone(draft);
    const first = setRecordField(draft, 'note', 'smooth');
    expect(draft).toEqual(before);
    expect(setRecordField(draft, 'note', 'smooth')).toEqual(first);
  });
});

describe('setRecordMark', () => {
  it('sets an axis stop, then clears it with null', () => {
    const draft = blankRecordDraft();
    const marked = setRecordMark(draft, 'hardness', 2);
    expect(marked.marks).toEqual({ hardness: 2 });
    expect(setRecordMark(marked, 'hardness', null).marks).toEqual({});
  });

  it('leaves its input unchanged and answers the same twice', () => {
    const draft = setRecordMark(blankRecordDraft(), 'sweetness', 3);
    const before = structuredClone(draft);
    const first = setRecordMark(draft, 'hardness', 1);
    expect(draft).toEqual(before);
    expect(setRecordMark(draft, 'hardness', 1)).toEqual(first);
  });
});

describe('toggleDefect and toggleDeclaredDefect', () => {
  it('toggleDefect adds a defect, then removes it on a second press', () => {
    const added = toggleDefect(blankRecordDraft(), 'icy');
    expect(added.defects).toEqual(['icy']);
    expect(toggleDefect(added, 'icy').defects).toEqual([]);
  });

  it('toggleDeclaredDefect adds a word, then removes it on a second press', () => {
    const added = toggleDeclaredDefect(blankRecordDraft(), 'greasy');
    expect(added.declaredDefects).toEqual(['greasy']);
    expect(toggleDeclaredDefect(added, 'greasy').declaredDefects).toEqual([]);
  });

  it('leave their input unchanged and answer the same twice', () => {
    const draft = { ...blankRecordDraft(), defects: ['icy'], declaredDefects: ['greasy'] };
    const before = structuredClone(draft);
    const defect = toggleDefect(draft, 'sandy');
    const declared = toggleDeclaredDefect(draft, 'oily');
    expect(draft).toEqual(before);
    expect(toggleDefect(draft, 'sandy')).toEqual(defect);
    expect(toggleDeclaredDefect(draft, 'oily')).toEqual(declared);
  });
});

describe('setStepChange', () => {
  it('writes the step under its string key', () => {
    const next = setStepChange(blankRecordDraft(), 2, { struck: true, line: null });
    expect(next.stepChanges).toEqual({ 2: { struck: true, line: null } });
  });

  it('deletes the key when both struck and line are empty (BATCH1-01)', () => {
    const written = setStepChange(blankRecordDraft(), 2, { struck: false, line: 'colder' });
    expect(Object.keys(written.stepChanges)).toEqual(['2']);
    const cleared = setStepChange(written, 2, { struck: false, line: '' });
    expect(cleared.stepChanges).toEqual({});
  });

  it('leaves its input unchanged and answers the same twice', () => {
    const draft = setStepChange(blankRecordDraft(), 1, { struck: true, line: null });
    const before = structuredClone(draft);
    const first = setStepChange(draft, 1, { struck: false, line: null });
    expect(draft).toEqual(before);
    expect(setStepChange(draft, 1, { struck: false, line: null })).toEqual(first);
  });
});

describe('setAsMadePortion', () => {
  const version = { rows: [{ id: 'cream', portions: [1, 2] }, { id: 'sugar', portions: [1] }] };

  it('seeds a row with blanks the length of its portions and writes one index', () => {
    const next = setAsMadePortion(blankRecordDraft(), version, 'cream', 1, '12');
    expect(next.asMade).toEqual({ cream: ['', '12'] });
  });

  it('writes into an existing row and keeps its other values', () => {
    const first = setAsMadePortion(blankRecordDraft(), version, 'cream', 0, '5');
    const second = setAsMadePortion(first, version, 'cream', 1, '12');
    expect(second.asMade).toEqual({ cream: ['5', '12'] });
  });

  it('drops the row\'s key when every value is blank again', () => {
    const written = setAsMadePortion(blankRecordDraft(), version, 'sugar', 0, '3');
    expect(Object.keys(written.asMade)).toEqual(['sugar']);
    expect(setAsMadePortion(written, version, 'sugar', 0, '').asMade).toEqual({});
  });

  it('leaves its input unchanged and answers the same twice', () => {
    const draft = setAsMadePortion(blankRecordDraft(), version, 'cream', 0, '5');
    const before = structuredClone(draft);
    const first = setAsMadePortion(draft, version, 'cream', 1, '7');
    expect(draft).toEqual(before);
    expect(setAsMadePortion(draft, version, 'cream', 1, '7')).toEqual(first);
  });

  const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const reservedVersion = (name) => ({ rows: [{ id: name, portions: [1, 2] }] });

  it.each(RESERVED_ROW_IDS)('keeps a typed value as an own key for the row id %s (WR-01)', (name) => {
    const next = setAsMadePortion(blankRecordDraft(), reservedVersion(name), name, 1, '12');
    expect(hasOwn(next.asMade, name)).toBe(true);
    expect(next.asMade[name]).toEqual(['', '12']);
    expect(Object.getPrototypeOf(next.asMade)).toBe(Object.prototype);
  });

  it.each(RESERVED_ROW_IDS)('keeps and then clears the row id %s as an own key (WR-01)', (name) => {
    const version = reservedVersion(name);
    const first = setAsMadePortion(blankRecordDraft(), version, name, 1, '12');
    const second = setAsMadePortion(first, version, name, 0, '5');
    expect(second.asMade[name]).toEqual(['5', '12']);
    const half = setAsMadePortion(second, version, name, 0, '');
    const cleared = setAsMadePortion(half, version, name, 1, '');
    expect(Object.keys(cleared.asMade)).toEqual([]);
    expect(hasOwn(cleared.asMade, name)).toBe(false);
    expect(Object.getPrototypeOf(cleared.asMade)).toBe(Object.prototype);
  });

  it.each(RESERVED_ROW_IDS)('reads the pen as dirty after a value typed against the row id %s (WR-01)', (name) => {
    const next = setAsMadePortion(blankRecordDraft(), reservedVersion(name), name, 1, '12');
    expect(isDraftDirty('recording', next)).toBe(true);
  });

  it('keeps key order: a rewritten row keeps its place, a new row goes last, a cleared row leaves', () => {
    const one = setAsMadePortion(blankRecordDraft(), version, 'cream', 0, '5');
    const two = setAsMadePortion(one, version, 'sugar', 0, '3');
    const three = setAsMadePortion(two, version, 'cream', 1, '12');
    expect(Object.keys(three.asMade)).toEqual(['cream', 'sugar']);
    expect(Object.keys(setAsMadePortion(three, version, 'sugar', 0, '').asMade)).toEqual(['cream']);
  });
});

describe('openTastingSection', () => {
  it('sets tastingOpen and leaves the rest', () => {
    const draft = { ...blankRecordDraft(), churnDate: '2026-10-09' };
    const before = structuredClone(draft);
    const next = openTastingSection(draft);
    expect(next.tastingOpen).toBe(true);
    expect(next.churnDate).toBe('2026-10-09');
    expect(draft).toEqual(before);
    expect(openTastingSection(draft)).toEqual(next);
  });
});

describe('amendDraftFromBatch', () => {
  it('is draftFromBatch for the log\'s Correct', () => {
    const batch = structuredClone(augustSecondBatch);
    const before = structuredClone(batch);
    expect(amendDraftFromBatch(batch, 'correct')).toEqual(draftFromBatch(structuredClone(augustSecondBatch)));
    expect(batch).toEqual(before);
  });

  it('differs from it only by tastingOpen true for the band\'s Record tasting', () => {
    const plain = draftFromBatch(structuredClone(augustSecondBatch));
    const opened = amendDraftFromBatch(structuredClone(augustSecondBatch), 'record-a-tasting');
    expect(opened).toEqual({ ...plain, tastingOpen: true });
    expect(amendDraftFromBatch(structuredClone(augustSecondBatch), 'record-a-tasting')).toEqual(opened);
  });
});

describe('recordFieldsFromDraft', () => {
  function inputs(draft) {
    return { draft, parsed: parseAllMeasuredFields(draft).parsed };
  }

  it('gives a null tasting when the section is closed, even with ink', () => {
    const { draft, parsed } = inputs({ ...inkedDraft(), tastingOpen: false });
    expect(recordFieldsFromDraft(draft, parsed).tasting).toBe(null);
  });

  it('gives a null tasting when the section is open but holds no ink', () => {
    const { draft, parsed } = inputs({ ...blankRecordDraft(), churnDate: '2026-08-09', tastingOpen: true });
    expect(recordFieldsFromDraft(draft, parsed).tasting).toBe(null);
  });

  it('gives a built tasting when the section is open with ink, beside the churn fields', () => {
    const { draft, parsed } = inputs({ ...inkedDraft(), tastingOpen: true });
    const built = recordFieldsFromDraft(draft, parsed);
    expect(built.tasting).toEqual(buildTastingFieldsFromDraft(draft, parsed));
    expect(built.churnFields).toEqual(buildChurnFieldsFromDraft(draft, parsed));
  });

  it('leaves its inputs unchanged and answers the same twice', () => {
    const { draft, parsed } = inputs({ ...inkedDraft(), tastingOpen: true });
    const draftBefore = structuredClone(draft);
    const parsedBefore = structuredClone(parsed);
    const first = recordFieldsFromDraft(draft, parsed);
    expect(draft).toEqual(draftBefore);
    expect(parsed).toEqual(parsedBefore);
    expect(recordFieldsFromDraft(draft, parsed)).toEqual(first);
  });
});

// The olive oil batch: a tasting, and a scale and a problem of the recipe's own.
describe('keptAmendOver: a kept Correct draft over a batch that has changed since (bug-kept-correct-draft-overwrites-newer-batch)', () => {
  const NOW = '2026-12-24T10:00:00.000Z';
  const BEFORE = structuredClone(augustSecondBatch);
  const OWN_SCALE = BEFORE.snapshot.declaredAxes[0].key;
  const OWN_PROBLEM = BEFORE.snapshot.declaredFlaws[0];
  const ROW = BEFORE.snapshot.rows[0];
  const CHURN = {
    churnDate: '2026-10-09',
    asMade: { [ROW.id]: ROW.portions.map((_, i) => 12.5 + i) },
    stepChanges: { 2: { struck: true, line: 'their step' } },
    outOfMachineTempC: -7.5,
    churnDurationMinutes: 0,
    exitConsistency: null,
    airiness: null,
    atDraw: 'Nothing to note',
    atTheMachine: 'their machine',
    ingredientNotes: 'their ingredients',
    nextTimeNote: 'their next time',
  };
  const TASTING = {
    tastedDate: '2026-10-10',
    temperingMinutes: 7,
    tastingTempC: -12,
    marks: { [OWN_SCALE]: 3 },
    note: 'their tasting',
    defects: [BEFORE.snapshot.coreProblems[0]],
    declaredDefects: [OWN_PROBLEM],
    meltTestG: 4.5,
    meltStyle: null,
    fromFreezer: null,
  };
  const theirs = (batch, parts) => ({
    ...structuredClone(batch),
    ...(parts.includes('churn') ? { churn: structuredClone(CHURN) } : {}),
    ...(parts.includes('tasting') ? { tasting: structuredClone(TASTING) } : {}),
    changed: '2026-12-23T09:00:00.000Z',
  });
  const kept = (batch, edit = (draft) => draft, amendOpener = 'correct') => {
    const amendBaseline = amendDraftFromBatch(batch, amendOpener);
    return { payload: edit(structuredClone(amendBaseline)), amendBaseline, amendOpener };
  };
  const typed = (parts) => (draft) => ({
    ...draft,
    ...(parts.includes('churn') ? { atTheMachine: 'my machine' } : {}),
    ...(parts.includes('tasting') ? { note: 'my tasting' } : {}),
  });
  const saved = (from, draft) => {
    const { churnFields, tasting } = recordFieldsFromDraft(draft, parseAllMeasuredFields(draft).parsed);
    return completeRecord(from, churnFields, tasting, { now: NOW });
  };
  const NAMES = { nothing: [], churn: ['churn'], tasting: ['tasting'], both: ['churn', 'tasting'] };
  const PAIRS = ['churn', 'tasting', 'both'].flatMap((mine) => Object.keys(NAMES).map((other) => [mine, other]));

  it.each(PAIRS)('typed in %s, changed since in %s: the draft shows my part and the newest of every other', (mine, other) => {
    const newest = theirs(BEFORE, NAMES[other]);
    const over = keptAmendOver(kept(BEFORE, typed(NAMES[mine])), newest);
    const [then, now] = [draftFromBatch(BEFORE), draftFromBatch(newest)];
    const churnFrom = NAMES[mine].includes('churn') ? then : now;
    const tastingFrom = NAMES[mine].includes('tasting') ? then : now;
    expect(over.payload).toEqual({ ...churnFrom, ...tastingPayloadFromDraft(tastingFrom), ...typed(NAMES[mine])({}) });
    // Dirty by what was typed alone, so an untouched part never asks to be saved.
    expect(isDraftDirty('recording', over.payload, over.amendBaseline)).toBe(true);
    if (!NAMES[mine].includes('tasting')) expect(over.amendBaseline).toMatchObject(tastingPayloadFromDraft(now));
    if (!NAMES[mine].includes('churn')) expect(over.amendBaseline.churnDate).toBe(now.churnDate);
  });

  it.each(PAIRS)('typed in %s, changed since in %s: Save ends as it does for a pen that stayed open, clash for clash', (mine, other) => {
    const newest = theirs(BEFORE, NAMES[other]);
    const over = keptAmendOver(kept(BEFORE, typed(NAMES[mine])), newest);
    const back = mergeBatch({ base: over.amendedFrom, current: newest, incoming: saved(over.amendedFrom, over.payload) });
    const open = mergeBatch({ base: BEFORE, current: newest, incoming: saved(BEFORE, typed(NAMES[mine])(draftFromBatch(BEFORE))) });
    expect(back).toEqual(open);
    expect(back.clashed).toEqual(NAMES[mine].filter((part) => NAMES[other].includes(part)));
    // A part changed on both sides is known by what the typing found, or there is no clash to see.
    for (const part of back.clashed) expect(over.amendedFrom[part]).toEqual(BEFORE[part]);
  });

  it('a batch that has not changed gives the draft back as it was, over the batch itself', () => {
    const record = kept(BEFORE, typed(['churn']));
    const over = keptAmendOver(record, BEFORE);
    expect(over.payload).toEqual(record.payload);
    expect(over.amendBaseline).toEqual(record.amendBaseline);
    expect(over.amendedFrom).toBe(BEFORE);
  });

  it('a part that already says what I typed is no change of mine: the draft is clean', () => {
    const newest = theirs(BEFORE, ['tasting']);
    newest.churn = { ...newest.churn, atTheMachine: 'my machine' };
    const over = keptAmendOver(kept(BEFORE, typed(['churn'])), newest);
    expect(isDraftDirty('recording', over.payload, over.amendBaseline)).toBe(false);
    expect(over.payload).toEqual(draftFromBatch(newest));
    expect(over.amendedFrom).toBe(newest);
  });

  it.each([
    ['a value Save would refuse', { outOfMachineTempC: 'cold' }],
    ['a step', { stepChanges: { 1: { struck: false, line: 'my step' } } }],
    ['an as-made weight', { asMade: { [ROW.id]: ROW.portions.map(() => '3') } }],
    ['a blanked note', { atTheMachine: '' }],
    ['the churn date', { churnDate: '2026-09-01' }],
  ])('%s typed in the churn stays, whatever the churn became', (_name, words) => {
    const record = kept({ ...BEFORE, churn: { ...BEFORE.churn, atTheMachine: 'first' } }, (draft) => ({ ...draft, ...words }));
    const over = keptAmendOver(record, theirs(BEFORE, ['churn', 'tasting']));
    expect(over.payload).toMatchObject(words);
    expect(over.payload).toMatchObject(tastingPayloadFromDraft(draftFromBatch(theirs(BEFORE, ['tasting']))));
  });

  it.each([
    ['a scale of the recipe\'s own', (draft) => setRecordMark(draft, OWN_SCALE, 1)],
    ['a problem of the recipe\'s own', (draft) => toggleDeclaredDefect(draft, OWN_PROBLEM)],
    ['a problem', (draft) => toggleDefect(draft, BEFORE.snapshot.coreProblems.at(-1))],
  ])('%s marked in the tasting stays, whatever the tasting became', (_name, edit) => {
    const record = kept(BEFORE, edit);
    expect(isDraftDirty('recording', record.payload, record.amendBaseline)).toBe(true);
    const over = keptAmendOver(record, theirs(BEFORE, ['churn', 'tasting']));
    expect(tastingPayloadFromDraft(over.payload)).toEqual(tastingPayloadFromDraft(record.payload));
    expect(over.payload.nextTimeNote).toBe('their next time');
  });

  describe('a tasting added or removed', () => {
    const UNTASTED = { ...BEFORE, tasting: null };

    it('added since, none of mine: it shows, also when Add tasting had only been pressed', () => {
      for (const edit of [typed(['churn']), (draft) => openTastingSection(typed(['churn'])(draft))]) {
        const over = keptAmendOver(kept(UNTASTED, edit), theirs(UNTASTED, ['tasting']));
        expect(over.payload).toMatchObject({ tastingOpen: true, note: 'their tasting', atTheMachine: 'my machine' });
        expect(over.amendBaseline).toMatchObject({ tastingOpen: true, note: 'their tasting' });
      }
    });

    it('removed since, none of mine: the section closes; Record tasting keeps its own section open and blank', () => {
      const over = keptAmendOver(kept(BEFORE, typed(['churn'])), UNTASTED);
      expect(over.payload).toEqual({ ...removeTastingSection(draftFromBatch(BEFORE)), atTheMachine: 'my machine' });
      const tasting = keptAmendOver(kept(BEFORE, typed(['churn']), 'record-a-tasting'), UNTASTED);
      expect(tasting.payload).toEqual({ ...over.payload, tastingOpen: true });
      expect(tasting.amendBaseline.tastingOpen).toBe(true);
    });

    it('removed since, mine typed: mine stays, and the removal is a clash', () => {
      const over = keptAmendOver(kept(BEFORE, typed(['tasting'])), UNTASTED);
      expect(over.payload.note).toBe('my tasting');
      expect(over.amendedFrom.tasting).toEqual(BEFORE.tasting);
    });

    it('added since, mine typed in Record tasting: mine stays, and none is what the typing found', () => {
      const over = keptAmendOver(kept(UNTASTED, typed(['tasting']), 'record-a-tasting'), theirs(UNTASTED, ['tasting']));
      expect(over.payload.note).toBe('my tasting');
      expect(over.payload.temperingMinutes).toBe('');
      expect(over.amendedFrom.tasting).toBeNull();
    });

    it('removed by me, the churn changed since: it stays removed, beside the newest churn', () => {
      const over = keptAmendOver(kept(BEFORE, removeTastingSection), theirs(BEFORE, ['churn']));
      expect(over.payload.tastingOpen).toBe(false);
      expect(over.payload.nextTimeNote).toBe('their next time');
      expect(saved(over.amendedFrom, over.payload).tasting).toBeNull();
    });

    it('Add tasting pressed and nothing else changed there: the section stays open', () => {
      const over = keptAmendOver(kept(UNTASTED, openTastingSection), theirs(UNTASTED, ['churn']));
      expect(over.payload.tastingOpen).toBe(true);
      expect(over.payload.nextTimeNote).toBe('their next time');
    });
  });

  it('writes to nothing it is given', () => {
    const record = kept(BEFORE, typed(['churn']));
    const newest = theirs(BEFORE, ['churn', 'tasting']);
    const copies = structuredClone([record, newest]);
    keptAmendOver(record, newest);
    expect([record, newest]).toEqual(copies);
  });
});

describe('shared state', () => {
  it('blankRecordDraft returns a fresh draft on each call, sharing no object', () => {
    const a = blankRecordDraft();
    const b = blankRecordDraft();
    expect(a).not.toBe(b);
    for (const key of ['asMade', 'stepChanges', 'marks', 'defects', 'declaredDefects']) {
      expect(a[key]).not.toBe(b[key]);
    }
    a.asMade.row = ['1'];
    a.marks.hardness = 3;
    a.defects.push('icy');
    expect(blankRecordDraft()).toEqual(b);
    expect(blankRecordDraft().marks).toEqual({});
  });

  it('a removeTastingSection result does not share its lists with the next one', () => {
    const first = removeTastingSection(blankRecordDraft());
    first.defects.push('icy');
    first.marks.hardness = 3;
    expect(removeTastingSection(blankRecordDraft()).defects).toEqual([]);
    expect(removeTastingSection(blankRecordDraft()).marks).toEqual({});
  });

  it('isTastingBodyField answers the same after many calls', () => {
    const probe = [...TASTING_BODY_FIELDS, 'churnDate', 'marks', 'defects', 'nextTimeNote', 'toString'];
    const before = probe.map((field) => isTastingBodyField(field));
    for (let i = 0; i < 100; i += 1) probe.forEach((field) => isTastingBodyField(field));
    expect(probe.map((field) => isTastingBodyField(field))).toEqual(before);
    expect(before).toEqual([...TASTING_BODY_FIELDS.map(() => true), false, false, false, false, false]);
  });

  it('the module holds no module-level let or var, and never changes the tasting field set', () => {
    const source = readFileSync(new URL('./recordDraft.js', import.meta.url), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    expect(source).not.toMatch(/^(let|var)\s/m);
    expect(source).not.toMatch(/TASTING_BODY_FIELD_KEYS\.(add|delete|clear)/);
  });
});
