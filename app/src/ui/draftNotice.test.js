// 261223-rsk: the words of OD_Draft and OD_Other (approved by Mark 2026-12-23), every pair of their table, and his
// words for Edit refused with no edit kept (decide-words-edit-open-in-another-tab, the same day).
import { describe, expect, it } from 'vitest';
import { DRAFT_DISCARDED_STATUS, DRAFT_GONE_STATUS, DRAFT_KEPT_STATUS, DRAFT_NOT_DISCARDED_STATUS, draftKindWord, keptDraftStatus, misfitStatus, openElsewhereStatus } from './draftNotice.js';

const plan = { kind: 'plan', amendOpener: 'correct' };
// A new batch's record can carry the opener of a correction made before it: its kind decides.
const record = { kind: 'record', amendOpener: 'record-a-tasting' };
const correct = { kind: 'amend', amendingBatchId: 'x', amendOpener: 'correct' };
const tasting = { kind: 'amend', amendingBatchId: 'x', amendOpener: 'record-a-tasting' };
const edit = { kind: 'edit' };

describe('the pen is open in another tab', () => {
  it.each([
    ['next', 'opening Next version'],
    ['batch', 'recording a batch'],
    ['correct', 'correcting a batch'],
    ['tasting', 'recording a tasting'],
    ['draft', 'opening the draft here'],
    ['edit', 'opening Edit'],
    ['discard', 'discarding the draft here'],
  ])('%s: "... before %s."', (act, words) => {
    expect(openElsewhereStatus({ act })).toBe(`This version is open in another tab. Save or cancel it there before ${words}.`);
  });
});

describe('the kept draft that opened', () => {
  it.each([
    [plan, { act: 'next' }],
    [record, { act: 'batch' }],
    [correct, { act: 'correct', batchId: 'x' }],
    [correct, { act: 'tasting', batchId: 'x' }],
    [tasting, { act: 'tasting', batchId: 'x' }],
    [tasting, { act: 'correct', batchId: 'x' }],
    [plan, { act: 'draft' }],
    [tasting, { act: 'draft' }],
    [edit, { act: 'draft' }],
    // A refused Edit that finds the other tab gone opens kept words as the page itself does: Edit is not named.
    [plan, { act: 'edit' }],
    [record, { act: 'edit' }],
    [correct, { act: 'edit' }],
  ])('its own button, and the page itself, get the plain sentence (%#)', (kept, ask) => {
    expect(DRAFT_KEPT_STATUS).toBe('Draft kept. Cancel discards it.');
    expect(keptDraftStatus(kept, ask)).toBe(DRAFT_KEPT_STATUS);
  });

  it.each([
    [plan, { act: 'batch' }, 'Next version draft kept. Save or cancel it before recording a batch.'],
    [plan, { act: 'correct', batchId: 'y' }, 'Next version draft kept. Save or cancel it before correcting a batch.'],
    [plan, { act: 'tasting', batchId: 'y' }, 'Next version draft kept. Save or cancel it before recording a tasting.'],
    [record, { act: 'next' }, 'Batch draft kept. Save or cancel it before opening Next version.'],
    [record, { act: 'correct', batchId: 'y' }, 'Batch draft kept. Save or cancel it before correcting a batch.'],
    [record, { act: 'tasting', batchId: 'y' }, 'Batch draft kept. Save or cancel it before recording a tasting.'],
    [correct, { act: 'next' }, 'Batch draft kept. Save or cancel it before opening Next version.'],
    [correct, { act: 'batch' }, 'Batch draft kept. Save or cancel it before recording a batch.'],
    [correct, { act: 'correct', batchId: 'y' }, 'Batch draft kept. Save or cancel it before correcting another batch.'],
    [correct, { act: 'tasting', batchId: 'y' }, 'Batch draft kept. Save or cancel it before recording a tasting.'],
    [tasting, { act: 'next' }, 'Tasting draft kept. Save or cancel it before opening Next version.'],
    [tasting, { act: 'batch' }, 'Tasting draft kept. Save or cancel it before recording a batch.'],
    [tasting, { act: 'correct', batchId: 'y' }, 'Tasting draft kept. Save or cancel it before correcting another batch.'],
    [tasting, { act: 'tasting', batchId: 'y' }, 'Tasting draft kept. Save or cancel it before recording another tasting.'],
    [edit, { act: 'next' }, 'Edit draft kept. Save or cancel it before opening Next version.'],
    [edit, { act: 'batch' }, 'Edit draft kept. Save or cancel it before recording a batch.'],
  ])('another button gets both named (%#): %s', (kept, ask, words) => {
    expect(keptDraftStatus(kept, ask)).toBe(words);
  });
});

// 261224-gjd (TR_Draft part 3): the kept draft no longer fits, so the form pressed is refused.
describe('a kept draft that no longer fits', () => {
  it.each([
    [plan, 'Next version'],
    [record, 'Batch'],
    [correct, 'Batch'],
    [tasting, 'Tasting'],
  ])('%#: its kind word', (kept, word) => {
    expect(draftKindWord(kept)).toBe(word);
  });

  it.each([
    ['next', 'opening Next version'],
    ['batch', 'recording a batch'],
    ['correct', 'correcting a batch'],
    ['tasting', 'recording a tasting'],
    ['edit', 'opening Edit'],
  ])('%s: "... Discard it before %s."', (act, words) => {
    expect(misfitStatus(plan, { act })).toBe(`Next version draft kept. Discard it before ${words}.`);
    // The board's five endings only: never "another", whatever batch the kept correction names.
    expect(misfitStatus(correct, { act, batchId: 'y' })).toBe(`Batch draft kept. Discard it before ${words}.`);
    expect(misfitStatus(tasting, { act, batchId: 'y' })).toBe(`Tasting draft kept. Discard it before ${words}.`);
  });

  it('a discarded draft says so', () => {
    expect(DRAFT_DISCARDED_STATUS).toBe('Draft discarded.');
  });

  // 261224-ov8: Mark's words of 2026-12-24 for a Discard that deleted nothing.
  it('a Discard that failed, or found no draft, says so', () => {
    expect(DRAFT_NOT_DISCARDED_STATUS).toBe('Couldn’t discard the draft. Try again.');
    expect(DRAFT_GONE_STATUS).toBe('This draft is already gone.');
  });
});
