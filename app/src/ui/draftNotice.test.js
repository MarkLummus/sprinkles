// 261223-rsk: the words of OD_Draft and OD_Other (approved by Mark 2026-12-23), every pair of their table, and his
// words for Edit refused with no edit kept (decide-words-edit-open-in-another-tab, the same day).
import { describe, expect, it } from 'vitest';
import { DRAFT_DISCARDED_STATUS, DRAFT_GONE_STATUS, DRAFT_KEPT_STATUS, DRAFT_NOT_DISCARDED_STATUS, DRAFT_SWAPPED, DRAFT_SWAPPED_STATUS, draftKindWord, keptDraftStatus, keptRowWords, misfitStatus, openElsewhereStatus, renameHeldStatus } from './draftNotice.js';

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

describe('Rename holds typed words, and the press would leave the form', () => {
  it.each([
    ['edit', 'Save or cancel your changes to Coconut before opening Edit.'],
    ['next', 'Save or cancel your changes to Coconut before opening Next version.'],
    ['batch', 'Save or cancel your changes to Coconut before recording a batch.'],
    ['leave', 'Save or cancel your changes to Coconut before leaving this page.'],
  ])('%s', (act, words) => {
    expect(renameHeldStatus('Coconut', { act })).toBe(words);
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

  // 261226-tit: another draft has taken the block, and the first Discard only says so.
  it('a swapped draft says so, in the block and at Discard', () => {
    expect(DRAFT_SWAPPED).toBe('A different draft is shown now.');
    expect(DRAFT_SWAPPED_STATUS).toBe('This is a different draft. Read it, then press Discard again.');
  });
});

// 261225-041 (TR_Drafts parts 1, 3 and 4): one row of "Drafts in this browser" on This device.
describe('a kept draft in the list', () => {
  const NOW = new Date(2026, 11, 25, 18, 0).getTime();
  const today = new Date(2026, 11, 25, 14, 5).toISOString();
  const earlier = new Date(2026, 11, 22, 9, 0).toISOString();
  const row = (over = {}) => ({
    versionId: 'coconut-v2', kind: 'plan', opener: 'correct', fits: true, typedAt: today, name: null, tbl: 'versions',
    recipeName: 'Coconut', versionLabel: 'v2', ordinal: 2, churnDate: null, route: { recipeId: 'coconut', versionId: 'coconut-v2', batchId: null },
    ...over,
  });
  const words = (over, how = {}) => keptRowWords(row(over), { held: 0, narrow: false, now: NOW, ...how });

  it('names the version, the kind and the time of today, with one link', () => {
    expect(words()).toEqual({ what: 'Coconut, version 2', happened: 'Next version draft kept. Last typed 14:05.', open: 'Go to draft' });
  });

  it.each([
    [{ kind: 'edit' }, 'Edit draft kept. Last typed 14:05.'],
    [{ kind: 'record' }, 'Batch draft kept. Last typed 14:05.'],
    [{ kind: 'amend' }, 'Batch draft kept. Last typed 14:05.'],
    [{ kind: 'amend', opener: 'record-a-tasting' }, 'Tasting draft kept. Last typed 14:05.'],
    [{ kind: 'record', opener: 'record-a-tasting' }, 'Batch draft kept. Last typed 14:05.'],
    [{ typedAt: earlier }, 'Next version draft kept. Last typed 22 Dec.'],
  ])('%#: %s', (over, happened) => {
    expect(words(over).happened).toBe(happened);
  });

  it('a batch is named by its day and recipe, a creation by its name or Untitled', () => {
    expect(words({ kind: 'amend', tbl: 'batches', recipeName: 'Olive Oil Ice Cream', churnDate: '2026-05-03' }).what).toBe('Batch 3 May, Olive Oil Ice Cream');
    const made = { kind: 'create', tbl: 'recipes', recipeName: null, versionLabel: null, ordinal: null, route: null };
    expect(words({ ...made, name: 'Brown butter', typedAt: earlier })).toEqual({ what: 'Brown butter', happened: 'New recipe draft kept. Last typed 22 Dec.', open: 'Go to draft' });
    expect(words({ ...made, name: '  ' }).what).toBe('Untitled');
  });

  it('one that no longer fits says so', () => {
    expect(words({ kind: 'record', fits: false, typedAt: earlier }).happened).toBe('Batch draft no longer fits. Last typed 22 Dec.');
  });

  it('a change held by the draft is said in the row', () => {
    expect(words({}, { held: 1 }).happened).toBe('Next version draft kept. Last typed 14:05. A change from another device waits for it.');
    expect(words({}, { held: 2 }).happened).toBe('Next version draft kept. Last typed 14:05. 2 changes from other devices wait for it.');
  });

  it.each(['plan', 'edit', 'create'])('below 724 a fitting %s draft is finished in a wider window and has no link words', (kind) => {
    const narrow = words({ kind, name: 'Brown butter' }, { narrow: true });
    expect(narrow.open).toBeNull();
    expect(narrow.happened.endsWith(' Finish it in a wider window.')).toBe(true);
  });

  it('below 724 a held change comes before the wider window', () => {
    expect(words({}, { narrow: true, held: 1 }).happened).toBe(
      'Next version draft kept. Last typed 14:05. A change from another device waits for it. Finish it in a wider window.',
    );
  });

  it.each([{ kind: 'record' }, { kind: 'amend' }, { kind: 'amend', opener: 'record-a-tasting' }, { fits: false }, { kind: 'edit', fits: false }])(
    'below 724 the link stands on a batch, a tasting and any draft that no longer fits (%#)',
    (over) => {
      const narrow = words(over, { narrow: true });
      expect(narrow.open).toBe('Go to draft');
      expect(narrow.happened).not.toContain('wider window');
    },
  );

  it('a record with no time says the date is unknown, never a broken one', () => {
    expect(words({ fits: false, typedAt: undefined }).happened).toBe('Next version draft no longer fits. Last typed date unknown.');
  });

  it('New recipe is the creation\'s kind word', () => {
    expect(draftKindWord({ kind: 'create' })).toBe('New recipe');
  });
});

