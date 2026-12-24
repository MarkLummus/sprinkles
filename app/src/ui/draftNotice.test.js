// 261223-rsk: the words of OD_Draft and OD_Other (approved by Mark 2026-12-23), every pair of their table, and his
// words for Edit refused with no edit kept (decide-words-edit-open-in-another-tab, the same day).
import { describe, expect, it } from 'vitest';
import { DRAFT_KEPT_STATUS, keptDraftStatus, openElsewhereStatus } from './draftNotice.js';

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
