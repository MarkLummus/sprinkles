// Component test for the batch's own row (sketch 003 variant B, 03.3-01;
// rebuilt to the full battery, one-save model in 03.3.1-02). In the
// existing house style: renderToStaticMarkup (react-dom/server), no
// jsdom, no testing-library. Wrapped in a MemoryRouter since the batch
// list renders Link elements. The tasting pen and its ceremony retire
// with this plan (D-01/D-03) — their own coverage lived here before and
// is removed, not adapted, since no tasting section renders until plan 03.
// RecipePage.jsx loads the repository, which opens IndexedDB on import; the
// fake must be installed before it (the invariant test below imports the
// pen's own draft builders).
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import {
  BatchRow,
  AxesGrid,
  batchListMeta,
  NO_BATCH_PROSE,
  MALFORMED_NUMBER_ENTRY,
  readSignedInput,
  shownSignedValue,
} from './BatchRow.jsx';
import { oliveOilVersion } from '../data/olive-oil.js';
import { augustSecondBatch } from '../data/batch-2026-08-02.js';
import { axesForVersion } from '../domain/axes.js';
import { createBatch } from '../domain/batch.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { oliveOilRecipe } from '../data/olive-oil.js';
import { exportStore, importStore } from '../store/transfer.js';
import { stampedSeedVersions } from '../store/storeFile.fixtures.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { buildChurnFieldsFromDraft, buildTastingFieldsFromDraft } from '../domain/recordDraft.js';

const noop = () => {};

// The class string of a reading's group name in the pen's cue face (sketch 011
// README decision 58, B2).
const CUE = 'batch-row__group-label batch-row__group-label--cue';

// The olive oil version's own declared pair (Body, Oil) resolved into the
// six-axis list AxesGrid renders — axesForVersion over the seed catalog, the
// new record pen's own source in BatchRow.jsx (D-01, D-02).
const batteryAxes = axesForVersion(oliveOilVersion, SEED_CATALOG);

// Taken before any case builds its own catalog: the cases below clone
// SEED_CATALOG and must never edit it; the last case checks it against this.
const SEED_CATALOG_BEFORE = structuredClone(SEED_CATALOG);

const emptyRecordDraft = {
  churnDate: '',
  asMade: {},
  stepChanges: {},
  outOfMachineTempC: '',
  churnDurationMinutes: '',
  exitConsistency: '',
  airiness: '',
  atDraw: '',
  atTheMachine: '',
  ingredientNotes: '',
  nextTimeNote: '',
  tastingOpen: false,
  tastedDate: '',
  temperingMinutes: '',
  tastingTempC: '',
  marks: {},
  note: '',
  defects: [],
  declaredDefects: [],
  fromFreezer: '',
  meltTestG: '',
  meltStyle: '',
};

// A batch with no tasting at all — augustSecondBatch's own seed carries
// one, so the "not tasted yet" sentence needs its own untasted fixture.
const untastedBatch = { ...augustSecondBatch, tasting: null };

function renderBatchRow(props) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <BatchRow
        version={oliveOilVersion}
        catalog={SEED_CATALOG}
        batches={[]}
        openBatch={null}
        mode="reading"
        draft={null}
        onChangeRecordField={noop}
        onChangeSegment={noop}
        onChangeRecordMark={noop}
        onClearAxisMark={noop}
        onChangeDefect={noop}
        onToggleDeclaredDefect={noop}
        onRemoveTasting={noop}
        onUndoRemove={noop}
        onAddTasting={noop}
        openPen={null}
        penReason={null}
        onStartAmending={noop}
        onCancelRecording={noop}
        onSaveBatch={noop}
        onStartRecording={noop}
        {...props}
      />
    </MemoryRouter>,
  );
}

// The head's own markup: from the head's opening class to its acts group.
function headOf(markup) {
  const start = markup.indexOf('class="batch-row__head');
  const end = markup.indexOf('class="batch-row__head-acts"');
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return markup.slice(start, end);
}

describe('BatchRow — the Batch region-name head line (sketch 003 variant B, G-03.3-4)', () => {
  it('renders the section with an aria-label of Batch and a visible "Batch" region-name heading', () => {
    const markup = renderBatchRow({});
    expect(markup).toContain('aria-label="Batch"');
    expect(markup).toContain('class="region-name">Batch<');
  });

  it('prints the "Batch" heading exactly once — with a batch in view it is the fold row\'s label (sketch 011 decision 50 A)', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch] });
    expect(markup.split('<span class="fold-row__head">Batch<').length - 1).toBe(1);
    expect(markup).not.toContain('class="region-name">Batch<');
  });
});

describe("BatchRow — the Batch heading is the Go to batch row's target (quick 261002-wmy)", () => {
  it('carries id="batch" with a batch in view, exactly once — the h2 holds the fold row (sketch 011 decision 50 A)', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch] });
    expect(markup).toMatch(/<h2 id="batch" class="region-name"[^>]*><button type="button" class="fold-row"/);
    expect(markup.split('id="batch"').length - 1).toBe(1);
  });

  it('carries id="batch" in the no-batch state too, exactly once', () => {
    const markup = renderBatchRow({ batches: [], openBatch: null });
    expect(markup).toMatch(/<h2 id="batch" class="region-name"[^>]*>Batch<\/h2>/);
    expect(markup.split('id="batch"').length - 1).toBe(1);
  });
});

describe('BatchRow — the head line (sketch 003 variant B, G-03.3-4)', () => {
  it('renders "churned <date>" as the Batch fold row\'s count when a batch is in view, and no batch-row__date span (sketch 011 decision 50 A)', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch] });
    expect(markup).toContain('<span class="fold-row__count">churned 2 Aug 2026</span>');
    expect(markup).not.toContain('batch-row__date');
  });

  it('renders no churned-date span when no batch is in view', () => {
    const markup = renderBatchRow({ openBatch: null, batches: [] });
    expect(markup).not.toContain('batch-row__date');
  });

  it('renders no churned-date span and withholds the batch list while recording a new batch — that date names the batch in view, not the one being recorded (Mark, 2026-09-10 live review, G-03.3-4)', () => {
    const markup = renderBatchRow({
      openPen: 'record',
      mode: 'recording',
      draft: emptyRecordDraft,
      openBatch: augustSecondBatch,
      batches: [
        augustSecondBatch,
        { ...augustSecondBatch, id: 'other-batch', churn: { ...augustSecondBatch.churn, churnDate: '2026-08-09' } },
      ],
    });
    expect(markup).not.toContain('batch-row__date');
    expect(markup).not.toContain('fold-batches');
    expect(markup).not.toMatch(/Batches \(/);
    expect(headOf(markup)).not.toContain('fold-row');
  });

  it('keeps the churned-date span and shows the batch list while amending the batch in view (decision 19 — only the record pen withholds it)', () => {
    const markup = renderBatchRow({
      openPen: 'amend',
      mode: 'recording',
      draft: { ...emptyRecordDraft, churnDate: '2026-08-02' },
      openBatch: augustSecondBatch,
      batches: [
        augustSecondBatch,
        { ...augustSecondBatch, id: 'other-batch', churn: { ...augustSecondBatch.churn, churnDate: '2026-08-09' } },
      ],
    });
    expect(markup).toContain('class="batch-row__date">churned 2 Aug 2026<');
    expect(markup).toContain('id="fold-batches"');
    expect(headOf(markup)).not.toContain('fold-row');
  });
});

describe('BatchRow — the openers, present only with no pen open (D-05)', () => {
  it('renders no Correct when the version has no batch, but offers Record batch in the no-batch state', () => {
    const markup = renderBatchRow({ openPen: null, openBatch: null, batches: [] });
    expect(markup).not.toContain('Record another');
    expect(markup).not.toContain('>Correct<');
    expect(markup).not.toContain('Add tasting');
    expect(markup).toContain('Record batch');
  });

  it('renders Correct then Record another on the Batch head line, in that order, when a batch is in view — no Batches control any more (decision 19), no Add tasting yet', () => {
    const markup = renderBatchRow({
      openPen: null,
      openBatch: augustSecondBatch,
      batches: [
        augustSecondBatch,
        { ...augustSecondBatch, id: 'other-batch', churn: { ...augustSecondBatch.churn, churnDate: '2026-08-09' } },
      ],
    });
    expect(markup).toContain('Record another');
    expect(markup).toContain('>Correct<');
    expect(markup).not.toContain('Add tasting');
    expect(markup).not.toMatch(/Batches \(/);
    const headIndex = markup.indexOf('class="batch-row__head');
    const marginIndex = markup.indexOf('class="batch-margin');
    const correctIndex = markup.indexOf('>Correct<');
    const recordIndex = markup.indexOf('Record another');
    expect(headIndex).toBeGreaterThan(-1);
    expect(correctIndex).toBeGreaterThan(headIndex);
    expect(recordIndex).toBeGreaterThan(correctIndex);
    expect(recordIndex).toBeLessThan(marginIndex);
    const correctButton = markup.match(/<button[^>]*class="text-control batch-row__correct"[^>]*>Correct<\/button>/)[0];
    expect(correctButton).toBeTruthy();
    const recordButton = markup.match(/<button[^>]*class="text-control batch-row__record"[^>]*>Record another<\/button>/)[0];
    expect(recordButton).toBeTruthy();
  });

  it('reads Batch, the churned date (the fold row\'s count, decision 50 A), Correct, then Record another with exactly one batch — no Batches control at 0 or 1 (decision 19, the batch-head todo)', () => {
    const markup = renderBatchRow({ openPen: null, openBatch: augustSecondBatch, batches: [augustSecondBatch] });
    expect(markup).not.toContain('fold-batches');
    expect(markup).not.toMatch(/Batches \(/);
    const headingIndex = markup.indexOf('<span class="fold-row__head">Batch<');
    const dateIndex = markup.indexOf('<span class="fold-row__count">churned 2 Aug 2026</span>');
    const correctIndex = markup.indexOf('>Correct<');
    const recordIndex = markup.indexOf('Record another');
    expect(headingIndex).toBeGreaterThan(-1);
    expect(dateIndex).toBeGreaterThan(headingIndex);
    expect(correctIndex).toBeGreaterThan(dateIndex);
    expect(recordIndex).toBeGreaterThan(correctIndex);
  });

  it('renders no Correct, Record another or the batch list while the plan pen is open, though the reading content (including the churned date) still renders', () => {
    const markup = renderBatchRow({ openPen: 'plan', openBatch: augustSecondBatch, batches: [augustSecondBatch] });
    expect(markup).toContain('class="batch-row__date">churned 2 Aug 2026<');
    expect(markup).not.toMatch(/Batches \(/);
    expect(markup).not.toContain('Record another');
    expect(markup).not.toContain('>Correct<');
    expect(markup).not.toContain('Add tasting');
    expect(headOf(markup)).not.toContain('fold-row');
  });
});

// The upright batch list (sketch 011 decision 19, counts.py's vrail_/optD_;
// 03.5-17): from two batches, the version's batches stand as an upright
// list above the batch in view, latest first, filled where tasted and
// hollow where not, the batch in view ringed and rendered as text, every
// other row a link with tabindex 0. It folds like every other section
// (FoldRow/useFold, 03.5-15/16) — open by default from 1366, closed below,
// with no state stored. The retired "Batches (n)" head disclosure and its
// BatchHistoryPanel are gone outright; this list replaces both.
describe('BatchRow — the upright batch list at two or more batches (decision 19, sketch 011, 03.5-17)', () => {
  const laterBatch1 = {
    ...augustSecondBatch,
    id: 'other-batch-1',
    tasting: null,
    churn: { ...augustSecondBatch.churn, churnDate: '2026-08-09' },
  };
  const laterBatch2 = {
    ...augustSecondBatch,
    id: 'other-batch-2',
    tasting: null,
    churn: { ...augustSecondBatch.churn, churnDate: '2026-08-16' },
  };
  const threeBatches = [augustSecondBatch, laterBatch1, laterBatch2];

  function foldBatchesButton(markup) {
    return markup.match(/<button[^>]*aria-controls="fold-batches"[^>]*>[\s\S]*?<\/button>/)[0];
  }

  it('renders the fold row open by default with foldsOpen true — aria-controls fold-batches, Hide, and the count "3 batches" alone (G-03.5-R2-1)', () => {
    const markup = renderBatchRow({ batches: threeBatches, openBatch: laterBatch2, foldsOpen: true });
    const foldButton = foldBatchesButton(markup);
    expect(foldButton).toContain('aria-expanded="true"');
    expect(foldButton).toContain('>Hide<');
    expect(foldButton).toContain('>3 batches<');
    expect(foldButton).not.toContain('·');
  });

  it('runs the ol#fold-batches rows in churn-date descending order, each meta joining tastingProvenance and the out-of-machine words', () => {
    const markup = renderBatchRow({ batches: threeBatches, openBatch: laterBatch2, foldsOpen: true });
    const listIndex = markup.indexOf('id="fold-batches"');
    expect(listIndex).toBeGreaterThan(-1);
    const idx16 = markup.indexOf('churned 16 Aug 2026');
    const idx9 = markup.indexOf('churned 9 Aug 2026');
    const idx2 = markup.indexOf('churned 2 Aug 2026');
    expect(idx16).toBeGreaterThan(listIndex);
    expect(idx9).toBeGreaterThan(idx16);
    expect(idx2).toBeGreaterThan(idx9);
    expect(markup).toContain('Not yet tasted · out of machine −6 °C');
    expect(markup).toContain('Tasted date unknown · out of machine −6 °C');
  });

  it('renders exactly 2 links, each with tabindex="0", and the list before the Batch h2', () => {
    const markup = renderBatchRow({ batches: threeBatches, openBatch: laterBatch2, foldsOpen: true });
    const anchors = [...markup.matchAll(/<a\b[^>]*>/g)].map(([tag]) => tag).filter((tag) => tag.includes('notebook-upright__link'));
    expect(anchors).toHaveLength(2);
    for (const tag of anchors) expect(tag).toContain('tabindex="0"');
    const listIndex = markup.indexOf('id="fold-batches"');
    const headingIndex = markup.indexOf('<span class="fold-row__head">Batch<');
    expect(listIndex).toBeGreaterThan(-1);
    expect(headingIndex).toBeGreaterThan(listIndex);
  });

  it('reads Show and the bare count "3 batches" with foldsOpen false, and hides the list', () => {
    const markup = renderBatchRow({ batches: threeBatches, openBatch: laterBatch2, foldsOpen: false });
    const foldButton = foldBatchesButton(markup);
    expect(foldButton).toContain('aria-expanded="false"');
    expect(foldButton).toContain('>Show<');
    expect(foldButton).toContain('3 batches');
    expect(foldButton).not.toContain('latest first');
    const listTag = markup.match(/<ol id="fold-batches"[^>]*>/)[0];
    expect(listTag).toMatch(/\shidden(=""|\s|>)/);
  });

  it('renders zero links while the plan pen is open — the rows read as text (D-UAT-1/2 link suppression)', () => {
    const markup = renderBatchRow({ batches: threeBatches, openBatch: laterBatch2, openPen: 'plan' });
    expect(markup).not.toContain('<a ');
    expect(markup).toContain('id="fold-batches"');
  });

  it('withholds the batch list entirely while the record pen is open (G-03.3-4)', () => {
    const markup = renderBatchRow({
      batches: threeBatches,
      openBatch: laterBatch2,
      openPen: 'record',
      mode: 'recording',
      draft: emptyRecordDraft,
    });
    expect(markup).not.toContain('fold-batches');
  });

  it('never renders the retired "Batches (" control text at any batch count', () => {
    for (const batches of [[], [augustSecondBatch], threeBatches]) {
      const markup = renderBatchRow({ batches, openBatch: batches.length ? batches[0] : null });
      expect(markup).not.toMatch(/Batches \(/);
    }
  });
});

describe('BatchRow — the record and amend ceremony, the battery\'s churn section (D-01, contract "DOM order inventory")', () => {
  it('renders the churn section in the pen order: Churned, Out of machine, Duration, At the machine, Ingredient notes, At draw, Exit consistency, Airiness (estimated), then the shared Next time, then ceremony A (sketch 010 CONTRACT section 7)', () => {
    const markup = renderBatchRow({
      openPen: 'record',
      mode: 'recording',
      draft: { ...emptyRecordDraft, churnDate: '2026-08-09' },
    });
    expect(markup).toMatch(
      /<label class="field-row__label field-row__label--date"><span class="pen-caption">Churned<\/span><input[^>]*type="date"[^>]*class="ink-field"[^>]*value="2026-08-09"/,
    );
    const churnDateIndex = markup.indexOf('<span class="pen-caption">Churned</span>');
    const outOfMachineIndex = markup.indexOf('Out of machine');
    const churnDurationIndex = markup.indexOf('Duration');
    const atTheMachineIndex = markup.indexOf('aria-label="At the machine"');
    const ingredientNotesIndex = markup.indexOf('aria-label="Ingredient notes"');
    const atDrawIndex = markup.indexOf('data-mo="atdraw"');
    const exitConsistencyIndex = markup.indexOf('Exit consistency');
    const airinessIndex = markup.indexOf('Airiness (estimated)');
    const ceremonyIndex = markup.indexOf('class="save-ceremony"');
    const nextTimeIndex = markup.indexOf('aria-label="Next time"');
    expect(churnDateIndex).toBeGreaterThanOrEqual(0);
    expect(markup).not.toContain('Time to draw temp.');
    expect(outOfMachineIndex).toBeGreaterThan(churnDateIndex);
    expect(churnDurationIndex).toBeGreaterThan(outOfMachineIndex);
    expect(atTheMachineIndex).toBeGreaterThan(churnDurationIndex);
    expect(ingredientNotesIndex).toBeGreaterThan(atTheMachineIndex);
    expect(atDrawIndex).toBeGreaterThan(ingredientNotesIndex);
    expect(exitConsistencyIndex).toBeGreaterThan(atDrawIndex);
    expect(airinessIndex).toBeGreaterThan(exitConsistencyIndex);
    expect(nextTimeIndex).toBeGreaterThan(airinessIndex);
    expect(ceremonyIndex).toBeGreaterThan(nextTimeIndex);
  });

  it('reaches Next time before the ceremony\'s own Cancel and Save in both tasting states — DOM order is tab order here because every stop carries tabindex 0 and none carries a positive one; browser confirmation of the tab path is the quick task 261001-doi probe, not this gate', () => {
    for (const tastingOpen of [true, false]) {
      const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen } });
      expect(markup).not.toMatch(/tabindex="[1-9]/);
      const nextTimeIndex = markup.indexOf('aria-label="Next time"');
      const ceremonyIndex = markup.indexOf('class="save-ceremony"');
      const cancelIndex = markup.indexOf('Cancel', ceremonyIndex);
      const saveIndex = markup.indexOf('Save batch', ceremonyIndex);
      expect(nextTimeIndex).toBeLessThan(ceremonyIndex);
      expect(ceremonyIndex).toBeLessThan(cancelIndex);
      expect(cancelIndex).toBeLessThan(saveIndex);
    }
  });

  it('renders the unit word as a sibling after the box, never in the caption (sketch 007 lines 42-44, UAT item 2)', () => {
    const markup = renderBatchRow({
      openPen: 'record',
      mode: 'recording',
      draft: emptyRecordDraft,
    });
    expect(markup).toMatch(
      /<span class="pen-caption">Duration<\/span><span class="field-unit"><textarea[^>]*aria-label="Duration, minutes"[^>]*><\/textarea><span class="field-unit__unit">min<\/span><\/span>/,
    );
    expect(markup).not.toContain('Duration, min<');
  });

  it('renders the churn row as one field row holding the date label and the two measured labels (sketch 007 lines 210-216)', () => {
    const markup = renderBatchRow({
      openPen: 'record',
      mode: 'recording',
      draft: emptyRecordDraft,
    });
    const fieldRowIndex = markup.indexOf('<div class="field-row">');
    const churnDateCaptionIndex = markup.indexOf('<span class="pen-caption">Churned</span>');
    const atTheMachineIndex = markup.indexOf('<span class="pen-caption">At the machine</span>');
    expect(fieldRowIndex).toBeGreaterThanOrEqual(0);
    expect(fieldRowIndex).toBeLessThan(churnDateCaptionIndex);
    const churnRowSlice = markup.slice(fieldRowIndex, atTheMachineIndex);
    const labelCount = churnRowSlice.split('class="field-row__label').length - 1;
    expect(labelCount).toBe(3);
  });

  it('renders the same field-grid-then-ceremony placement while amending', () => {
    const markup = renderBatchRow({
      openPen: 'amend',
      mode: 'recording',
      draft: { ...emptyRecordDraft, churnDate: '2026-08-02' },
    });
    expect(markup).toMatch(/<span class="pen-caption">Churned<\/span><input[^>]*type="date"[^>]*value="2026-08-02"/);
    expect(markup).toContain('class="save-ceremony"');
    expect(markup).toContain('Save batch');
  });

  it('never renders a disabled Save batch button — the record pen has no completeness gate (D-02)', () => {
    const markup = renderBatchRow({ openPen: 'record', mode: 'recording', draft: emptyRecordDraft });
    expect(markup).not.toContain('disabled=""');
  });

  it('makes the saved Batch heading a named programmatic landing', () => {
    const markup = renderBatchRow({
      openPen: null,
      openBatch: augustSecondBatch,
      batches: [augustSecondBatch],
      focusBatchOnMount: true,
    });
    expect(markup).toMatch(/<h2 id="batch"[^>]*tabindex="-1"[^>]*aria-label="Batch churned 2 Aug 2026"[^>]*><button type="button" class="fold-row"/);
  });
});

describe('BatchRow — the tasting section, hidden until added (D-01, contract "Settled defaults")', () => {
  it('renders no tasting section at all on a fresh record pen', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: emptyRecordDraft });
    expect(markup).not.toContain('batch-row__head--tasting');
    expect(markup).not.toContain('<section aria-label="Tasting">');
    expect(markup).not.toContain('tasting-field-row');
    expect(markup).not.toContain('note-block');
    expect(markup).not.toContain('>Tasting<');
    expect(markup).not.toContain('Tempering');
    expect(markup).not.toContain('Temperature');
    expect(markup).not.toContain('How did it turn out?');
  });

  it('renders the head, field-row, and note block once tastingOpen is true, in variant A\'s order (contract "DOM order inventory")', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true },
    });
    const headIndex = markup.indexOf('batch-row__head--tasting');
    const tastedIndex = markup.indexOf('<span class="pen-caption">Tasted</span>');
    const temperingIndex = markup.indexOf('Tempering');
    const tastingTempIndex = markup.indexOf('Temperature');
    const noteIndex = markup.indexOf('note-block');
    const eyebrowIndex = markup.indexOf('How did it turn out?');
    const ceremonyIndex = markup.indexOf('class="save-ceremony"');
    expect(headIndex).toBeGreaterThanOrEqual(0);
    expect(tastedIndex).toBeGreaterThan(headIndex);
    expect(temperingIndex).toBeGreaterThan(tastedIndex);
    expect(tastingTempIndex).toBeGreaterThan(temperingIndex);
    expect(noteIndex).toBeGreaterThan(tastingTempIndex);
    expect(eyebrowIndex).toBeGreaterThan(noteIndex);
    expect(ceremonyIndex).toBeGreaterThan(eyebrowIndex);
  });

  it('renders Tasting as a region, a peer of Batch: one section whose first child is the Batch head\'s grammar, an h2 name then the status line, then the acts (decide-p10-tasting-gate)', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup.split('<section aria-label="Tasting">').length - 1).toBe(1);
    expect(markup).toContain(
      '<section aria-label="Tasting"><div class="batch-row__head batch-row__head--tasting"><div class="batch-row__head-lead"><h2 class="region-name">Tasting</h2><p class="tasting-status pen-helper" role="status" aria-live="polite">',
    );
    expect(markup).toMatch(/<\/p><\/div><div class="batch-row__head-acts"><button type="button" class="text-control"[^>]*>Remove tasting<\/button><\/div><\/div>/);
    expect(markup).not.toContain('tasting-head__helper');
    expect(markup).not.toContain('— leave anything you did not record blank');
  });

  it('draws no h3 Tasting and none of the retired head or seam classes in the pen', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup).not.toMatch(/<h3 class="region-name">/);
    expect(markup).not.toContain('tasting-head');
    expect(markup).not.toContain('mo-end');
  });

  it('renders the Remove tasting control, verbatim — the hidden-mode label only (Pitfall 6, contract "DOM order inventory")', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup).toContain('>Remove tasting<');
    expect(markup).not.toContain('Clear tasting');
  });

  it('renders Tempering only inside the tasting section, never the churn section (contract "Where sources disagree" § 1)', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    const headIndex = markup.indexOf('batch-row__head--tasting');
    const firstTemperingIndex = markup.indexOf('Tempering');
    expect(firstTemperingIndex).toBeGreaterThan(headIndex);
    const churnSectionMarkup = markup.slice(0, headIndex);
    expect(churnSectionMarkup).not.toContain('Tempering');
  });

  it('renders the note block\'s eyebrow at the caption role and the sketch\'s own verbatim placeholder, dir="auto" (sketch 007 line 256)', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup).toMatch(/<p class="note-block__eyebrow pen-caption">How did it turn out\?<\/p>/);
    const noteTextarea = markup.match(/<textarea[^>]*aria-label="How did it turn out\?"[^>]*>/)[0];
    expect(noteTextarea).toContain('dir="auto"');
    expect(noteTextarea).toContain('placeholder="e.g. flavor, texture, what stood out"');
  });

  // The hand is for display, not entry (DESIGN.md Hand Rule, sketch 011
  // decision 17; quick 261005-wgz): the pen's note field keeps the prose-field
  // role, blank or filled.
  it('keeps the pen\'s note textarea at the prose-field role and never the hand, blank or filled (quick 261005-wgz)', () => {
    const noteClass = (note) => {
      const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true, note } });
      const tag = markup.match(/<textarea[^>]*aria-label="How did it turn out\?"[^>]*>/)[0];
      return tag.match(/class="([^"]*)"/)[1];
    };
    expect(noteClass('')).toBe('prose-field prose-field--empty');
    expect(noteClass('Soft set')).toBe('prose-field');
    expect(noteClass('')).not.toContain('app-hand');
    expect(noteClass('Soft set')).not.toContain('app-hand');
  });

  it('renders the Tasted date input, and Tempering/Temperature as measured fields with their own units', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup).toMatch(
      /<label class="field-row__label field-row__label--date"><span class="pen-caption">Tasted<\/span><input[^>]*type="date"/,
    );
    expect(markup).toContain('aria-label="Tempering, minutes"');
    expect(markup).toContain('aria-label="Temperature, degrees Celsius"');
  });

  it('renders the tasting row as one field row: the Tasted date label first, then Tempering and Temperature, before the note (sketch 007 lines 249-253)', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    const tastedIndex = markup.indexOf('<span class="pen-caption">Tasted</span>');
    const temperingIndex = markup.indexOf('Tempering');
    const tastingTempIndex = markup.indexOf('Temperature');
    const eyebrowIndex = markup.indexOf('How did it turn out?');
    expect(tastedIndex).toBeGreaterThanOrEqual(0);
    expect(temperingIndex).toBeGreaterThan(tastedIndex);
    expect(tastingTempIndex).toBeGreaterThan(temperingIndex);
    expect(eyebrowIndex).toBeGreaterThan(tastingTempIndex);
  });

  it('keeps ceremony A after the churn section when the tasting section is absent', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, churnDate: '2026-08-09' },
    });
    const ingredientNotesIndex = markup.indexOf('aria-label="Ingredient notes"');
    const ceremonyIndex = markup.indexOf('class="save-ceremony"');
    expect(ceremonyIndex).toBeGreaterThan(ingredientNotesIndex);
  });
});

describe('BatchRow — the tasting-status channel and the Remove/undo head slot (contract "Feedback and undo lifecycle", "DOM order inventory")', () => {
  it('renders the tasting-status region as role=status/aria-live=polite, after the heading and before the undo/Remove controls', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true },
      tastingStatus: 'Tasting restored.',
    });
    expect(markup).toMatch(/<p class="tasting-status pen-helper" role="status" aria-live="polite">Tasting restored\.<\/p>/);
    const headIndex = markup.indexOf('<h3 class="region-name">Tasting');
    const statusIndex = markup.indexOf('class="tasting-status pen-helper"');
    const removeIndex = markup.indexOf('>Remove tasting<');
    expect(statusIndex).toBeGreaterThan(headIndex);
    expect(removeIndex).toBeGreaterThan(statusIndex);
  });

  it('renders the tasting-status region empty (no text node) when tastingStatus is blank', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup).toMatch(/<p class="tasting-status pen-helper" role="status" aria-live="polite"><\/p>/);
  });

  it('carries three aria-live="polite" regions total — tasting-status in the head, ceremony A\'s own record-status, form-status at the foot (Task 2\'s own addition of ceremony A\'s status region)', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    const occurrences = markup.split('aria-live="polite"').length - 1;
    expect(occurrences).toBe(3);
  });

  it('renders no undo control at all with no removal pending', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup).not.toContain('undo-control');
    expect(markup).not.toContain('Restore tasting');
  });

  it('renders the Restore tasting control in the tasting head — the contract\'s own static mount — while the section is visible and a removal is pending (a reopened section after a data removal, 007 line 245)', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true },
      pendingUndo: { tastedDate: '2026-08-03', temperingMinutes: '', tastingTempC: '', marks: {}, note: '', defects: [], declaredDefects: [], fromFreezer: '', meltTestG: '', meltStyle: '' },
    });
    expect(markup).toContain('Restore tasting');
    const undoIndex = markup.indexOf('Restore tasting');
    const removeIndex = markup.indexOf('>Remove tasting<');
    expect(removeIndex).toBeGreaterThan(undoIndex);
  });

  it('renders Remove tasting in the head\'s acts, flush right, after the status line (decide-p10-tasting-gate; the Batch head\'s acts)', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true },
      tastingStatus: 'Some status',
    });
    expect(markup).toMatch(
      /<div class="batch-row__head-acts"><button type="button" class="text-control"[^>]*>Remove tasting<\/button><\/div>/,
    );
    const statusIndex = markup.indexOf('class="tasting-status pen-helper"');
    const actsIndex = markup.indexOf('class="batch-row__head-acts"', statusIndex);
    const removeIndex = markup.indexOf('>Remove tasting<');
    expect(actsIndex).toBeGreaterThan(statusIndex);
    expect(removeIndex).toBeGreaterThan(actsIndex);
  });
});

describe('AxesGrid — the two DOM orders, one per arrangement (contract "Keyboard and tab order")', () => {
  function nameIdIndex(markup, key) {
    return markup.indexOf(`id="axis-name-${key}"`);
  }

  it('renders the desktop row-major order — Hardness, Scoopability, Body, Smoothness, Sweetness, Oil — when below is false', () => {
    const markup = renderToStaticMarkup(
      <AxesGrid axes={batteryAxes} marks={{}} below={false} onChangeMark={noop} onClearMark={noop} />,
    );
    const order = ['hardness', 'scoopability', 'body', 'smoothness', 'sweetness', 'oil'];
    let lastIndex = -1;
    for (const key of order) {
      const index = nameIdIndex(markup, key);
      expect(index).toBeGreaterThan(lastIndex);
      lastIndex = index;
    }
  });

  it('renders the stacked core-then-declared order — Hardness, Scoopability, Smoothness, Sweetness, then Body, Oil — when below is true', () => {
    const markup = renderToStaticMarkup(
      <AxesGrid axes={batteryAxes} marks={{}} below={true} onChangeMark={noop} onClearMark={noop} />,
    );
    const order = ['hardness', 'scoopability', 'smoothness', 'sweetness', 'body', 'oil'];
    let lastIndex = -1;
    for (const key of order) {
      const index = nameIdIndex(markup, key);
      expect(index).toBeGreaterThan(lastIndex);
      lastIndex = index;
    }
  });

  it('renders the vertical hairline only in the desktop arrangement', () => {
    const desktopMarkup = renderToStaticMarkup(
      <AxesGrid axes={batteryAxes} marks={{}} below={false} onChangeMark={noop} onClearMark={noop} />,
    );
    expect(desktopMarkup).toContain('class="axes-rule"');
    const stackedMarkup = renderToStaticMarkup(
      <AxesGrid axes={batteryAxes} marks={{}} below={true} onChangeMark={noop} onClearMark={noop} />,
    );
    expect(stackedMarkup).not.toContain('axes-rule');
  });

  it('renders the two cue rows before the axes on desktop — "Every recipe" then "This recipe only", then the first axis (contract "Axes spec")', () => {
    const markup = renderToStaticMarkup(
      <AxesGrid axes={batteryAxes} marks={{}} below={false} onChangeMark={noop} onClearMark={noop} />,
    );
    const coreCueIndex = markup.indexOf('>Every recipe<');
    const declaredCueIndex = markup.indexOf('>This recipe only<');
    const firstAxisIndex = markup.indexOf('class="axis-mark');
    expect(markup).toContain('class="pen-caption axes-cue axes-cue--core"');
    expect(markup).toContain('class="pen-caption axes-cue axes-cue--declared"');
    expect(coreCueIndex).toBeGreaterThanOrEqual(0);
    expect(declaredCueIndex).toBeGreaterThan(coreCueIndex);
    expect(firstAxisIndex).toBeGreaterThan(declaredCueIndex);
  });

  it('heads each stacked group with its own cue — "Every recipe" inside the core group, "This recipe only" inside the declared group', () => {
    const markup = renderToStaticMarkup(
      <AxesGrid axes={batteryAxes} marks={{}} below={true} onChangeMark={noop} onClearMark={noop} />,
    );
    const coreGroupIndex = markup.indexOf('class="axes-grid__group"');
    const declaredGroupIndex = markup.indexOf('class="axes-grid__group axes-grid__group--declared"');
    const coreCueIndex = markup.indexOf('>Every recipe<');
    const declaredCueIndex = markup.indexOf('>This recipe only<');
    const firstAxisIndex = markup.indexOf('class="axis-mark');
    expect(coreCueIndex).toBeGreaterThan(coreGroupIndex);
    expect(coreCueIndex).toBeLessThan(firstAxisIndex);
    expect(declaredCueIndex).toBeGreaterThan(declaredGroupIndex);
  });

  it('renders no "Declared for this recipe" text in either arrangement — the cue rows replaced it (ninth round)', () => {
    for (const below of [false, true]) {
      const markup = renderToStaticMarkup(
        <AxesGrid axes={batteryAxes} marks={{}} below={below} onChangeMark={noop} onClearMark={noop} />,
      );
      expect(markup).not.toContain('Declared for this recipe');
      expect(markup).not.toContain('axes-declared-caption');
    }
  });

  it('reads marks from the given map, keyed by axis key, in either arrangement (marks survive by construction)', () => {
    const markup = renderToStaticMarkup(
      <AxesGrid axes={batteryAxes} marks={{ hardness: 3, oil: 5 }} below={false} onChangeMark={noop} onClearMark={noop} />,
    );
    const hardnessIndex = nameIdIndex(markup, 'hardness');
    const scoopabilityIndex = nameIdIndex(markup, 'scoopability');
    const hardnessChunk = markup.slice(hardnessIndex, scoopabilityIndex);
    expect(hardnessChunk).toContain('(3)');
    const oilIndex = nameIdIndex(markup, 'oil');
    const oilChunk = markup.slice(oilIndex);
    expect(oilChunk).toContain('(5)');
  });

  it('renders a blank axis as its name alone, with no state span, with an empty marks map (Mark 2026-10-24, quick 261025-f8o)', () => {
    const markup = renderToStaticMarkup(
      <AxesGrid axes={batteryAxes} marks={{}} below={false} onChangeMark={noop} onClearMark={noop} />,
    );
    expect(markup.split('axis-mark__state').length - 1).toBe(0);
    expect(markup.split('axis-mark__name').length - 1).toBe(6);
  });
});

describe('AxesGrid — the core/declared split reaches each axis\'s accessible name (Impeccable critique issue 5)', () => {
  function expectPerAxisLabelling(markup) {
    expect(markup.split('id="axes-core-cue"').length - 1).toBe(1);
    expect(markup.split('id="axes-declared-cue"').length - 1).toBe(1);
    for (const key of ['hardness', 'scoopability', 'smoothness', 'sweetness']) {
      expect(markup).toContain(`aria-labelledby="axis-name-${key} axes-core-cue"`);
    }
    for (const key of ['body', 'oil']) {
      expect(markup).toContain(`aria-labelledby="axis-name-${key} axes-declared-cue"`);
    }
  }

  it('names every axis by its own name plus the matching cue, on desktop', () => {
    const markup = renderToStaticMarkup(
      <AxesGrid axes={batteryAxes} marks={{}} below={false} onChangeMark={noop} onClearMark={noop} />,
    );
    expectPerAxisLabelling(markup);
  });

  it('names every axis by its own name plus the matching cue, stacked', () => {
    const markup = renderToStaticMarkup(
      <AxesGrid axes={batteryAxes} marks={{}} below={true} onChangeMark={noop} onClearMark={noop} />,
    );
    expectPerAxisLabelling(markup);
  });

  it('gives each cue <h3> an id and nothing else — no role, same classes, both arrangements', () => {
    const desktopMarkup = renderToStaticMarkup(
      <AxesGrid axes={batteryAxes} marks={{}} below={false} onChangeMark={noop} onClearMark={noop} />,
    );
    const stackedMarkup = renderToStaticMarkup(
      <AxesGrid axes={batteryAxes} marks={{}} below={true} onChangeMark={noop} onClearMark={noop} />,
    );
    expect(desktopMarkup).toContain('<h3 class="pen-caption axes-cue axes-cue--core" id="axes-core-cue">');
    expect(desktopMarkup).toContain('<h3 class="pen-caption axes-cue axes-cue--declared" id="axes-declared-cue">');
    expect(stackedMarkup).toContain('<h3 class="pen-caption axes-cue" id="axes-core-cue">');
    expect(stackedMarkup).toContain('<h3 class="pen-caption axes-cue" id="axes-declared-cue">');
  });
});

describe('BatchRow — the axes grid does not crash under Vitest\'s node environment (no window.matchMedia, this plan\'s own critical note)', () => {
  it('renders the tasting section with no window in scope, with no error thrown', () => {
    expect(() =>
      renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } }),
    ).not.toThrow();
  });

  it('renders the desktop row-major arrangement by default under node (matchMedia unavailable → below724 is false)', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup).toContain('class="axes-rule"');
  });

  it('renders the six goldilocks axes inside the tasting section, after the note block (contract "DOM order inventory")', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    const noteIndex = markup.indexOf('note-block');
    const axesIndex = markup.indexOf('class="axes-grid"');
    expect(axesIndex).toBeGreaterThan(noteIndex);
    for (const name of ['Hardness', 'Scoopability', 'Smoothness', 'Sweetness', 'Body', 'Oil']) {
      expect(markup).toContain(`id="axis-name-`);
    }
  });

  it('wires a mark in the draft to the checked stop when the tasting section renders through BatchRow itself', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true, marks: { hardness: 2 } },
    });
    expect(markup).toContain('(2)');
  });
});

// Sketch 011 decision 28: the record pen's wide-to-stacked cut is the
// ladder's 724. BatchRow's useBelow724 reads window.matchMedia in a useState
// initializer, which renderToStaticMarkup does run, so a stub with only
// matchMedia is enough; no effect runs under the node environment.
describe("BatchRow — the record pen's cut at 724 (sketch 011 decision 28)", () => {
  function stubWindowAt(width) {
    globalThis.window = {
      matchMedia(query) {
        const max = query.match(/^\(max-width: ([\d.]+)px\)$/);
        const min = query.match(/^\(min-width: ([\d.]+)px\)$/);
        let matches = false;
        if (max) matches = width <= Number(max[1]);
        else if (min) matches = width >= Number(min[1]);
        return { matches, addEventListener() {}, removeEventListener() {} };
      },
    };
  }

  afterEach(() => {
    delete globalThis.window;
  });

  function recordingMarkup() {
    return renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
  }

  it('stacks the battery, core then declared, at 723', () => {
    stubWindowAt(723);
    const markup = recordingMarkup();
    expect(markup).toContain('class="axes-grid axes-grid--stacked"');
    expect(markup).not.toContain('class="axes-rule"');
  });

  for (const width of [724, 740, 759]) {
    it(`reads the battery in three columns at ${width}`, () => {
      stubWindowAt(width);
      const markup = recordingMarkup();
      expect(markup).toContain('class="axes-rule"');
      expect(markup).not.toContain('axes-grid--stacked');
    });
  }
});

describe("BatchRow — the record pen's outline never skips a level (decide-p10-log-ladder-r2 revised-h3-r2, decide-p10-any-problems-level-r2; quick 261025-f8n)", () => {
  it('lists h2 Batch and its h3 cue, h2 Tasting and its h3 cues, then Any problems? with an h4 caption for each of its two groups', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    const outline = [...markup.matchAll(/<h([2-6])[^>]*>(.*?)<\/h\1>/g)].map((match) => `h${match[1]} ${match[2].replace(/<[^>]*>/g, '')}`);
    expect(outline).toEqual([
      'h2 Batch',
      'h3 At draw',
      'h2 Tasting',
      'h3 From freezer',
      'h3 Every recipe',
      'h3 This recipe only',
      'h3 Any problems?',
      'h4 Every recipe',
      'h4 This recipe only',
    ]);
  });
});

describe('BatchRow — the defects, two labelled groups inside the axes grid (contract "Controls spec")', () => {
  it('carries both group\'s aria-labelledby pairs, and five aria-pressed buttons in total', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup).toContain('role="group" aria-labelledby="defects-caption defects-core-cue"');
    expect(markup).toContain('role="group" aria-labelledby="defects-caption defects-declared-cue"');
    // The labels under Any problems? are h4 captions, not cues (decide-p10-any-problems-level-r2, quick 261025-f8n).
    expect(markup).toContain('<h4 class="pen-caption" id="defects-core-cue">Every recipe</h4>');
    expect(markup).toContain('<h4 class="pen-caption" id="defects-declared-cue">This recipe only</h4>');
    const pressedButtons = markup.match(/<button[^>]*aria-pressed="[^"]*"[^>]*>/g);
    expect(pressedButtons.length).toBe(5);
  });

  it('renders the head — the caption and its lowercase helper, as siblings, never one inside the other', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup).toMatch(
      /<div class="defects-head"><h3 class="pen-caption axes-cue" id="defects-caption">Any problems\?<\/h3><p class="pen-helper defects-head__helper">select all that apply<\/p><\/div>/,
    );
  });

  it('renders the four core problem chips character-for-character, comma-worded, inside the "Every recipe" group', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    for (const label of ['Coarse, icy', 'Sandy, gritty', 'Gummy, elastic', 'Greasy film']) {
      expect(markup).toContain(`>${label}<`);
    }
  });

  it('renders Bitter as a plain defect — no helper, no aria-label of its own — inside the "This recipe only" group', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup).toMatch(/<button type="button" class="chip-toggle" aria-pressed="false" tabindex="0">Bitter<\/button>/);
  });

  it('checks no chip by default — nothing is pre-selected', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup).toMatch(/aria-pressed="false"[^>]*>Coarse, icy</);
    expect(markup).toContain('<button type="button" class="chip-toggle" aria-pressed="false" tabindex="0">Bitter</button>');
  });

  it('marks a picked defect chip aria-pressed="true"', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true, defects: ['Sandy, gritty'] },
    });
    expect(markup).toMatch(/aria-pressed="true"[^>]*>Sandy, gritty</);
    expect(markup).toMatch(/aria-pressed="false"[^>]*>Coarse, icy</);
  });

  it('marks the declared Bitter chip aria-pressed="true" when the draft ticks Bitter', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true, declaredDefects: ['Bitter'] },
    });
    expect(markup).toContain('<button type="button" class="chip-toggle" aria-pressed="true" tabindex="0">Bitter</button>');
  });

  it('places the defects head after the last axis, inside the grid, after the axes; the melt block stands before the grid since sketch 010 moved it up', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    const lastAnchorsIndex = markup.lastIndexOf('axis-mark__anchors');
    const defectsHeadIndex = markup.indexOf('defects-head');
    const meltBlockIndex = markup.indexOf('melt-block');
    expect(defectsHeadIndex).toBeGreaterThan(lastAnchorsIndex);
    expect(meltBlockIndex).toBeLessThan(markup.indexOf('class="axes-grid'));
  });
});

describe('BatchRow — the melt block (sketch 007 lines 285-297; UAT item 12; D-12)', () => {
  it('renders Melt test with its own unit, under the note and before the scales — the "(optional)" suffix is dropped', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    const noteIndex = markup.indexOf('note-block');
    const defectsIndex = markup.indexOf('defects-head');
    const meltBlockIndex = markup.indexOf('melt-block');
    expect(meltBlockIndex).toBeGreaterThan(noteIndex);
    expect(meltBlockIndex).toBeLessThan(defectsIndex);
    expect(markup).toContain('<span class="pen-caption">Melt test</span>');
    expect(markup).toContain('<span class="field-unit__unit">g lost at 20 min</span>');
  });

  it('renders Melt style as a radiogroup with the contract\'s own three options — the "(optional)" suffix is dropped', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup).toContain('role="radiogroup" aria-label="Melt style"');
    for (const option of ['Watery, weeping', 'Creamy puddle', 'Stable foam']) {
      expect(markup).toContain(option);
    }
  });

  it('renders the melt block as one top-aligned field row holding Melt test before the Melt style segmented field', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup).toContain('class="field-row field-row--start"');
    const meltTestIndex = markup.indexOf('<span class="pen-caption">Melt test</span>');
    const meltStyleIndex = markup.indexOf(
      '<span class="segmented-field__caption pen-caption" id="segment-melt-style-caption">Melt style</span>',
    );
    expect(meltTestIndex).toBeGreaterThanOrEqual(0);
    expect(meltStyleIndex).toBeGreaterThan(meltTestIndex);
  });

  it('renders the melt block before ceremony A, under the note', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    const meltBlockIndex = markup.indexOf('melt-block');
    const ceremonyIndex = markup.indexOf('class="save-ceremony"');
    expect(ceremonyIndex).toBeGreaterThan(meltBlockIndex);
  });

  it('checks no melt style option by default, and no aria-invalid on a blank melt test', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    const meltBlockMarkup = markup.slice(markup.indexOf('melt-block'));
    expect(meltBlockMarkup).not.toContain('checked=""');
    expect(meltBlockMarkup).not.toContain('aria-invalid');
  });
});

describe('BatchRow — no interface-policy hint while the pen is open', () => {
  it('does not explain that links return after the batch pen closes', () => {
    const markup = renderBatchRow({ openPen: 'record', draft: emptyRecordDraft });
    expect(markup).not.toContain('Links return after you save or cancel.');
  });
});

describe('BatchRow — the numeric battery fields (contract "Controls spec")', () => {
  it('renders the two churn measured fields; the unsigned one is a one-row textarea with inputMode="decimal", and no field is named for Time to draw temp. (03.7.1, D-01; bug-ipad-tab-lost-from-single-line-fields)', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: emptyRecordDraft });
    for (const label of ['Out of machine', 'Duration']) {
      expect(markup).toContain(label);
    }
    const churnDurationField = markup.match(/<textarea[^>]*aria-label="Duration, minutes"[^>]*>/)[0];
    expect(churnDurationField).toContain('rows="1"');
    expect(churnDurationField).not.toContain('type=');
    expect(churnDurationField).toContain('inputMode="decimal"');
    expect(churnDurationField).toContain('class="ink-field"');
    expect(markup).not.toMatch(/<(?:input|textarea)[^>]*aria-label="Time to draw temp/);
  });

  it('renders only the two °C fields as number inputs; no other input in the markup is type="number" (G-03.5-R2-2, reversing the 03.3.1 rule for these two)', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup.match(/type="number"/g)).toHaveLength(2);
  });

  it('gives the two °C fields type number with step any and no inputMode, autoCorrect or autoCapitalize, so the iPhone opens its numbers layer with a minus (G-03.5-R2-2)', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    for (const name of ['Out of machine, degrees Celsius', 'Temperature, degrees Celsius']) {
      const input = markup.match(new RegExp(`<input[^>]*aria-label="${name}"[^>]*/>`))[0];
      expect(input).toContain('type="number"');
      expect(input).toContain('step="any"');
      expect(input).not.toContain('inputMode');
      expect(input).not.toContain('autoCorrect');
      expect(input).not.toContain('autoCapitalize');
    }
  });

  it('keeps the decimal pad on every unsigned battery field, as a one-row textarea with no autocorrect attribute (G-03.5-5b; bug-ipad-tab-lost-from-single-line-fields)', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    for (const name of [
      'Duration, minutes',
      'Tempering, minutes',
      'Melt test, g lost at 20 min',
    ]) {
      const field = markup.match(new RegExp(`<textarea[^>]*aria-label="${name}"[^>]*>`))[0];
      expect(field).toContain('rows="1"');
      expect(field).not.toContain('type=');
      expect(field).toContain('inputMode="decimal"');
      expect(field).not.toContain('step=');
      expect(field).not.toContain('autoCorrect');
    }
  });

  it('spells out the unit in the accessible name for a °C field', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: emptyRecordDraft });
    expect(markup).toContain('aria-label="Out of machine, degrees Celsius"');
  });

  it('carries no aria-invalid or field-error when the draft holds no errors', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: emptyRecordDraft, fieldErrors: {} });
    expect(markup).not.toContain('aria-invalid');
    expect(markup).not.toContain('field-error');
  });

  it('marks an invalid field with aria-invalid and aria-describedby, and prints the contract\'s own error sentence verbatim (Task 2, D-05)', () => {
    const outOfMachineError = 'Enter a temperature, such as −6, or leave blank.';
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, outOfMachineTempC: '4o' },
      fieldErrors: { outOfMachineTempC: outOfMachineError },
    });
    expect(markup).toContain('aria-invalid="true"');
    expect(markup).toContain('aria-describedby="field-error-outOfMachineTempC"');
    expect(markup).toMatch(
      /<span id="field-error-outOfMachineTempC" class="field-error">Enter a temperature, such as −6, or leave blank\.<\/span>/,
    );
  });

  it('leaves an untouched field with no aria-invalid while a sibling field is invalid (Task 2)', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, outOfMachineTempC: '4o' },
      fieldErrors: { outOfMachineTempC: 'Enter a temperature, such as −6, or leave blank.' },
    });
    const churnDurationField = markup.match(/<textarea[^>]*aria-label="Duration, minutes"[^>]*>/)[0];
    expect(churnDurationField).not.toContain('aria-invalid');
  });
});

describe('BatchRow — the signed fields carry a browser-unreadable entry (G-03.5-R2-2, T-03.5-82)', () => {
  it('readSignedInput answers the constant for an entry the browser cannot read, and the value otherwise', () => {
    expect(readSignedInput({ value: '', validity: { badInput: true } })).toBe(MALFORMED_NUMBER_ENTRY);
    expect(readSignedInput({ value: '-6', validity: { badInput: false } })).toBe('-6');
    expect(readSignedInput({ value: '', validity: { badInput: false } })).toBe('');
  });

  it('shownSignedValue shows the constant as blank and any other value as itself', () => {
    expect(shownSignedValue(MALFORMED_NUMBER_ENTRY)).toBe('');
    expect(shownSignedValue('-6')).toBe('-6');
    expect(shownSignedValue('')).toBe('');
  });

  it('renders a draft holding the constant as a blank input, with the constant nowhere in the markup', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, outOfMachineTempC: MALFORMED_NUMBER_ENTRY },
    });
    const input = markup.match(/<input[^>]*aria-label="Out of machine, degrees Celsius"[^>]*\/>/)[0];
    expect(input).toContain('value=""');
    expect(markup).not.toContain(MALFORMED_NUMBER_ENTRY);
  });

  it('flags that field with aria-invalid and the temperature sentence verbatim once the gate has named it', () => {
    const sentence = 'Enter a temperature, such as −6, or leave blank.';
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, outOfMachineTempC: MALFORMED_NUMBER_ENTRY },
      fieldErrors: { outOfMachineTempC: sentence },
    });
    const input = markup.match(/<input[^>]*aria-label="Out of machine, degrees Celsius"[^>]*\/>/)[0];
    expect(input).toContain('aria-invalid="true"');
    expect(markup).toContain(`>${sentence}</span>`);
  });
});

// route-recipe-batch.md § 3: the date is the batch's name, not its
// content, so it alone carries `required`/`aria-required` and a visible
// helper before refusal. The helper gives way to the one local error.
describe('BatchRow — Churned states its requirement beneath the control and owns its refusal (§ 3)', () => {
  it('keeps the caption to the field name, shows Required below, and carries native required semantics', () => {
    const markup = renderBatchRow({ openPen: 'record', mode: 'recording', draft: emptyRecordDraft });
    expect(markup).toContain('<span class="pen-caption">Churned</span>');
    expect(markup).toContain('<span class="field-requirement" aria-hidden="true">Required</span>');
    const dateInput = markup.match(/<input[^>]*type="date"[^>]*class="ink-field"[^>]*\/>/)[0];
    expect(dateInput).toContain('required=""');
    expect(dateInput).toContain('aria-required="true"');
  });

  it('renders the refusal exactly once, inside the date\'s own label, wired for assistive tech, with no ceremony hint', () => {
    const markup = renderBatchRow({
      openPen: 'record',
      mode: 'recording',
      draft: emptyRecordDraft,
      blockedDateMessage: 'Enter the date you churned.',
    });
    const occurrences = markup.split('Enter the date you churned.').length - 1;
    expect(occurrences).toBe(1);
    expect(markup).toContain('<span id="field-error-churnDate" class="field-error">Enter the date you churned.</span>');
    expect(markup).toContain('aria-invalid="true"');
    expect(markup).toContain('aria-describedby="field-error-churnDate"');
    expect(markup).not.toContain('field-requirement');
    expect(markup).not.toContain('save-ceremony__hint');
  });

  it('renders no error wiring at all when the message is unset', () => {
    const markup = renderBatchRow({ openPen: 'record', mode: 'recording', draft: emptyRecordDraft, blockedDateMessage: null });
    expect(markup).not.toContain('field-error-churnDate');
    expect(markup).not.toContain('aria-invalid');
    expect(markup).not.toContain('save-ceremony__hint');
    expect(markup).toContain('<span class="field-requirement" aria-hidden="true">Required</span>');
  });

  // decide-churn-date-on-a-saved-batch-without-one (Mark, 2026-11-29): on a batch
  // saved with no date the field asks for nothing; churnDateRequired defaults true.
  it('draws no Required helper and no required semantics when churnDateRequired is false', () => {
    const markup = renderBatchRow({ openPen: 'record', mode: 'recording', draft: emptyRecordDraft, churnDateRequired: false });
    expect(markup).not.toContain('field-requirement');
    const dateInput = markup.match(/<input[^>]*type="date"[^>]*class="ink-field"[^>]*\/>/)[0];
    expect(dateInput).not.toContain('required');
    expect(dateInput).not.toContain('aria-required');
  });

  it('names nothing else in the record required — aria-required appears exactly once, on the churn date, with the tasted date rendered and provably not required', () => {
    const markup = renderBatchRow({
      openPen: 'record',
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true },
    });
    const occurrences = markup.split('aria-required').length - 1;
    expect(occurrences).toBe(1);
    expect(markup).toContain('Tasted');
  });
});

describe('BatchRow — ceremony A carries Add tasting and Restore tasting, the ninth round\'s own order (D-14, 007 lines 302-307, 484, 505-510)', () => {
  it('renders Add tasting after class="save-ceremony" and before Cancel when the section is absent and no restore is pending', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: false }, pendingUndo: null });
    const ceremonyIndex = markup.lastIndexOf('class="save-ceremony"');
    const addTastingIndex = markup.indexOf('Add tasting', ceremonyIndex);
    const cancelIndex = markup.indexOf('Cancel', ceremonyIndex);
    expect(ceremonyIndex).toBeGreaterThanOrEqual(0);
    expect(addTastingIndex).toBeGreaterThan(ceremonyIndex);
    expect(cancelIndex).toBeGreaterThan(addTastingIndex);
  });

  it('renders Restore tasting before Cancel and no Add tasting when a restore is pending and the section is absent', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: false },
      pendingUndo: { tastedDate: '2026-08-03', temperingMinutes: '', tastingTempC: '', marks: {}, note: '', defects: [], declaredDefects: [], fromFreezer: '', meltTestG: '', meltStyle: '' },
    });
    const ceremonyIndex = markup.lastIndexOf('class="save-ceremony"');
    const restoreIndex = markup.indexOf('Restore tasting', ceremonyIndex);
    const cancelIndex = markup.indexOf('Cancel', ceremonyIndex);
    expect(restoreIndex).toBeGreaterThan(ceremonyIndex);
    expect(cancelIndex).toBeGreaterThan(restoreIndex);
    const ceremonyMarkup = markup.slice(ceremonyIndex);
    expect(ceremonyMarkup).not.toContain('Add tasting');
  });

  it('renders neither Add tasting nor Restore tasting in ceremony A while the section is open', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true },
      pendingUndo: { tastedDate: '2026-08-03', temperingMinutes: '', tastingTempC: '', marks: {}, note: '', defects: [], declaredDefects: [], fromFreezer: '', meltTestG: '', meltStyle: '' },
    });
    const ceremonyIndex = markup.lastIndexOf('class="save-ceremony"');
    const ceremonyMarkup = markup.slice(ceremonyIndex);
    expect(ceremonyMarkup).not.toContain('Add tasting');
    expect(ceremonyMarkup).not.toContain('Restore tasting');
  });

  it('renders the removal toast in ceremony A\'s own status region, before Restore tasting (007 lines 304, 561; Task 2)', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: false },
      recordStatus: 'Tasting removed. You can restore it.',
      pendingUndo: { tastedDate: '2026-08-03', temperingMinutes: '', tastingTempC: '', marks: {}, note: '', defects: [], declaredDefects: [], fromFreezer: '', meltTestG: '', meltStyle: '' },
    });
    expect(markup).toMatch(
      /<div class="save-ceremony"><p class="save-ceremony__status pen-helper" role="status" aria-live="polite">Tasting removed\. You can restore it\.<\/p>/,
    );
    const statusIndex = markup.indexOf('save-ceremony__status');
    const restoreIndex = markup.indexOf('Restore tasting');
    expect(restoreIndex).toBeGreaterThan(statusIndex);
  });

  it('renders the empty status paragraph first, even with no toast — the live region exists before it speaks (007 line 304)', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: false },
      recordStatus: '',
    });
    expect(markup).toMatch(
      /<p class="save-ceremony__status pen-helper" role="status" aria-live="polite"><\/p>/,
    );
  });
});

describe('BatchRow — the form-status live region (contract "DOM order inventory", Task 2)', () => {
  it('renders a role="status" region as the record body\'s own last element, after the shared Next time field', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: emptyRecordDraft,
      formStatus: 'Check the marked measurements. Your entries have been kept.',
    });
    expect(markup).toContain('class="form-status"');
    expect(markup).toContain('role="status"');
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain('Check the marked measurements. Your entries have been kept.');
    const nextTimeIndex = markup.indexOf('aria-label="Next time"');
    const ceremonyIndex = markup.indexOf('class="save-ceremony"');
    const formStatusIndex = markup.indexOf('class="form-status"');
    expect(formStatusIndex).toBeGreaterThan(nextTimeIndex);
    expect(formStatusIndex).toBeGreaterThan(ceremonyIndex);
  });

  it('renders the region empty (no text node) when formStatus is blank', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: emptyRecordDraft, formStatus: '' });
    expect(markup).toMatch(/<p class="form-status" role="status" aria-live="polite"><\/p>/);
  });
});

describe('BatchRow — the two segmented controls (contract "Controls spec")', () => {
  it('renders Exit consistency and Airiness (estimated) as radiogroups with the contract\'s own option strings', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: emptyRecordDraft });
    expect(markup).toMatch(/role="radiogroup" aria-label="Exit consistency"/);
    expect(markup).toMatch(/role="radiogroup" aria-label="Airiness \(estimated\)"/);
    for (const option of ['Smooth ribbon', 'Wet, soupy', 'Chunky, separated']) {
      expect(markup).toContain(option);
    }
    for (const option of ['Low, dense', 'Medium, standard', 'High, airy']) {
      expect(markup).toContain(option);
    }
  });

  it('checks no option by default (blank stays blank)', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: emptyRecordDraft });
    expect(markup).not.toContain('checked=""');
  });

  it('checks the picked option when the draft holds one', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, exitConsistency: 'Wet, soupy' },
    });
    const checkedInput = markup.match(/<input[^>]*value="Wet, soupy"[^>]*\/>/)[0];
    expect(checkedInput).toContain('checked=""');
  });

  it('renders the caption line for all three segmented controls once the tasting is open, with no Clear until something is picked', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true },
    });
    // Five heads: the three Segmented controls and the two mark-one groups'
    // (MarkOneField, in the group-cue face, which the caption pattern below
    // does not match).
    const headOccurrences = markup.split('class="segmented-field__head"').length - 1;
    expect(headOccurrences).toBe(5);
    const captionSpans = markup.match(
      /<span class="segmented-field__caption pen-caption" id="[^"]+">([^<]*)<\/span>/g,
    ) ?? [];
    const captionTexts = captionSpans.map((span) => span.replace(/^.*">/, '').replace('</span>', ''));
    expect(captionTexts).toEqual(['Exit consistency', 'Airiness (estimated)', 'Melt style']);
    expect(markup).not.toContain('segmented-field__clear');
  });

  it('renders the Clear control for Exit consistency exactly once, with its own aria-label, once picked', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true, exitConsistency: 'Wet, soupy' },
    });
    const occurrences = markup.split('aria-label="Clear Exit consistency"').length - 1;
    expect(occurrences).toBe(1);
  });
});

describe('BatchRow — the textareas (contract "Textareas")', () => {
  it('renders At the machine and Ingredient notes with the sketch\'s own verbatim placeholders (sketch 007 lines 237-238)', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: emptyRecordDraft });
    const atTheMachine = markup.match(/<textarea[^>]*aria-label="At the machine"[^>]*>/)[0];
    expect(atTheMachine).toContain('placeholder="e.g. bowl frozen overnight"');
    expect(markup).toContain('placeholder="e.g. oil bottle opened 24 Jul"');
  });

  it('renders the shared Next time textarea with its own caption and the sketch\'s verbatim placeholder (sketch 007 line 301; UAT item 14)', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: emptyRecordDraft });
    expect(markup).toContain('placeholder="e.g. churn 2 min longer"');
    expect(markup).toMatch(/<label class="batch-margin__field batch-margin__field--next-time"><span class="pen-caption">Next time<\/span>/);
  });

  it("renders At the machine and Ingredient notes with their own visible captions (sketch 007 lines 237-238; supersedes the 03.1 Gap 2 override's label-less prose field)", () => {
    const markup = renderBatchRow({ mode: 'recording', draft: emptyRecordDraft });
    expect(markup).toMatch(
      /<label class="batch-margin__field"><span class="pen-caption">At the machine<\/span>/,
    );
    expect(markup).toMatch(
      /<label class="batch-margin__field"><span class="pen-caption">Ingredient notes<\/span>/,
    );
    expect(markup).toContain('placeholder="e.g. bowl frozen overnight"');
    expect(markup).toContain('placeholder="e.g. oil bottle opened 24 Jul"');
  });

  it('carries dir="auto" on every prose textarea (the measured figure fields are not contract Textareas)', () => {
    const markup = renderBatchRow({ mode: 'recording', draft: emptyRecordDraft });
    const textareas = markup.match(/<textarea[^>]*class="prose-field[^"]*"[^>]*>/g);
    expect(textareas.length).toBeGreaterThan(0);
    for (const textarea of textareas) {
      expect(textarea).toContain('dir="auto"');
    }
  });

  it('carries the prose-field--empty modifier when blank, and drops it once written', () => {
    const blankMarkup = renderBatchRow({ mode: 'recording', draft: emptyRecordDraft });
    expect(blankMarkup).toMatch(/<textarea[^>]*class="prose-field prose-field--empty"[^>]*aria-label="At the machine"/);
    expect(blankMarkup).toMatch(/<textarea[^>]*class="prose-field prose-field--empty"[^>]*aria-label="Ingredient notes"/);
    expect(blankMarkup).toMatch(/<textarea[^>]*class="prose-field prose-field--empty"[^>]*aria-label="Next time"/);

    const writtenMarkup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, atTheMachine: 'Soft', ingredientNotes: 'Oil open', nextTimeNote: 'Less oil' },
    });
    const atTheMachineField = writtenMarkup.match(/<textarea[^>]*aria-label="At the machine"[^>]*>/)[0];
    expect(atTheMachineField).not.toContain('prose-field--empty');
    const ingredientNotesField = writtenMarkup.match(/<textarea[^>]*aria-label="Ingredient notes"[^>]*>/)[0];
    expect(ingredientNotesField).not.toContain('prose-field--empty');
    const nextTimeField = writtenMarkup.match(/<textarea[^>]*aria-label="Next time"[^>]*>/)[0];
    expect(nextTimeField).not.toContain('prose-field--empty');
  });
});

describe("BatchRow — the record's reading state, measured values as cells (contract's own battery labels)", () => {
  it('renders the churn pair with plain-word labels and units beside the figures, opening on Out of machine with no Time to draw temp. cell and no plan line (03.7.1, D-01, D-05)', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).toContain('batch-row__cells');
    expect(markup).not.toContain('Time to draw temp.');
    expect(markup).not.toContain('plan 10–12 min');
    expect(markup).not.toContain('batch-row__plan');
    expect(markup).toMatch(/<div class="batch-row__cells"><div class="batch-row__cell"><span class="batch-row__cell-label">Out of machine/);
    expect(markup).toMatch(
      /<span class="batch-row__cell-label">Out of machine<\/span><span class="batch-row__cell-value">−6<span class="batch-row__unit"> °C<\/span><\/span><\/div>/,
    );
    expect(markup).toMatch(
      /<span class="batch-row__cell-label">Duration<\/span><span class="batch-row__cell-value">30<span class="batch-row__unit"> min<\/span><\/span>/,
    );
  });

  it('reads exit consistency and airiness as "not measured" when the batch left them blank', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).toMatch(
      /<span class="batch-row__cell-label">Exit consistency<\/span><span class="batch-row__unit batch-row__unit--absent">not measured<\/span><\/div>/,
    );
    expect(markup).toMatch(
      /<span class="batch-row__cell-label">Airiness<\/span><span class="batch-row__unit batch-row__unit--absent">not measured<\/span><\/div>/,
    );
  });

  it('renders an absent churn reading as the cell\'s own child, with no value span around it (G-03.5-6)', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).not.toMatch(/<span class="batch-row__cell-value"><span class="batch-row__unit batch-row__unit--absent">/);
  });

  it('keeps the value span when the reading is present (G-03.5-6)', () => {
    const measured = { ...augustSecondBatch, churn: { ...augustSecondBatch.churn, exitConsistency: 'Soft serve', airiness: 'Light' } };
    const markup = renderBatchRow({ openBatch: measured, batches: [measured], mode: 'reading' });
    expect(markup).toMatch(/<span class="batch-row__cell-label">Exit consistency<\/span><span class="batch-row__cell-value">Soft serve<\/span>/);
    expect(markup).toMatch(/<span class="batch-row__cell-label">Airiness<\/span><span class="batch-row__cell-value">Light<\/span>/);
  });

  it('renders no Amended cell — the changed date arrives in plan 05', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).not.toContain('>Amended<');
  });

  // D-04: churned, tasted, changed — only the latest change shows.
  describe('the record\'s dates: churned, tasted, changed (D-04)', () => {
    it('renders no Changed cell when the batch has never been changed', () => {
      const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
      expect(markup).not.toContain('>Changed<');
    });

    it('renders exactly one supporting Changed fact, via formatRecordDate, when the batch carries a changed date', () => {
      const changedBatch = { ...augustSecondBatch, changed: '2026-08-10' };
      const markup = renderBatchRow({ openBatch: changedBatch, batches: [changedBatch], mode: 'reading' });
      expect(markup).toMatch(/<dt>Changed<\/dt><dd>10 Aug 2026<\/dd>/);
      expect(markup.split('<dt>Changed</dt>').length - 1).toBe(1);
    });
  });

  it('renders the Recorded fact as supporting provenance: the record date alone, since the page already shows the version (261004-szl)', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).toMatch(/<dl class="batch-row__provenance"><div><dt>Recorded<\/dt><dd>4 Aug 2026<\/dd>/);
    const measuredEnd = markup.indexOf('</div>', markup.indexOf('class="batch-row__cells"'));
    expect(markup.indexOf('<dt>Recorded</dt>')).toBeGreaterThan(measuredEnd);
  });

  it('keeps the whole-record Next time conclusion after tasting and before provenance', () => {
    const batch = {
      ...augustSecondBatch,
      churn: { ...augustSecondBatch.churn, nextTimeNote: 'Use less oil.' },
    };
    const markup = renderBatchRow({ openBatch: batch, batches: [batch], mode: 'reading' });
    const tastingIndex = markup.indexOf('class="tasting-reading"');
    const nextTimeIndex = markup.indexOf('class="batch-row__conclusion"');
    const provenanceIndex = markup.indexOf('class="batch-row__provenance"');
    expect(tastingIndex).toBeGreaterThan(-1);
    expect(nextTimeIndex).toBeGreaterThan(tastingIndex);
    expect(provenanceIndex).toBeGreaterThan(nextTimeIndex);
  });

  it('always renders the Next time caption, reading the note in the hand when written', () => {
    const batch = {
      ...augustSecondBatch,
      churn: { ...augustSecondBatch.churn, nextTimeNote: 'Use less oil.' },
    };
    const markup = renderBatchRow({ openBatch: batch, batches: [batch], mode: 'reading' });
    expect(markup).toMatch(/<h3 class="batch-row__group-label">Next time<\/h3><span class="app-hand">Use less oil\.<\/span>/);
  });

  it('reads "nothing written yet" for Next time when the batch carries no note (decisions_recorded 3)', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).toMatch(
      /<h3 class="batch-row__group-label">Next time<\/h3><span class="batch-row__unit batch-row__unit--absent">nothing written yet<\/span>/,
    );
  });

  it('renders the two batch notes as their own paragraphs in one notes block, in the hand (260925-u3r, sketch 011)', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).toMatch(
      /<div class="batch-row__notes"><p class="batch-row__note app-hand">Soft, not greasy<\/p><p class="batch-row__note app-hand">oil bottle opened 24 Jul<\/p><\/div>/,
    );
  });

  it('renders exactly one notes block and exactly two note paragraphs', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup.split('class="batch-row__notes"').length - 1).toBe(1);
    expect(markup.split('class="batch-row__note app-hand"').length - 1).toBe(2);
  });

  it('places the notes block after the churn cells and before the Exit consistency and Airiness cells and the tasting reading (sketch 010 D12)', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    const durationIndex = markup.indexOf('Duration');
    const notesIndex = markup.indexOf('class="batch-row__notes"');
    const exitIndex = markup.indexOf('Exit consistency');
    const airinessIndex = markup.indexOf('Airiness');
    const tastingIndex = markup.indexOf('class="tasting-reading"');
    expect(durationIndex).toBeGreaterThan(-1);
    expect(notesIndex).toBeGreaterThan(durationIndex);
    expect(exitIndex).toBeGreaterThan(notesIndex);
    expect(airinessIndex).toBeGreaterThan(exitIndex);
    expect(tastingIndex).toBeGreaterThan(airinessIndex);
  });

  it('renders one note paragraph when only the at-the-machine note is present', () => {
    const oneNoteBatch = { ...augustSecondBatch, churn: { ...augustSecondBatch.churn, ingredientNotes: null } };
    const markup = renderBatchRow({ openBatch: oneNoteBatch, batches: [oneNoteBatch], mode: 'reading' });
    expect(markup.split('class="batch-row__note app-hand"').length - 1).toBe(1);
    expect(markup).toMatch(/<div class="batch-row__notes"><p class="batch-row__note app-hand">Soft, not greasy<\/p><\/div>/);
  });

  it('renders no notes block when both notes are absent', () => {
    const noNoteBatch = {
      ...augustSecondBatch,
      churn: { ...augustSecondBatch.churn, atTheMachine: null, ingredientNotes: null },
    };
    const markup = renderBatchRow({ openBatch: noNoteBatch, batches: [noNoteBatch], mode: 'reading' });
    expect(markup).not.toContain('batch-row__notes');
  });

  it('renders a note whose text looks like HTML escaped, never as markup', () => {
    const htmlNoteBatch = { ...augustSecondBatch, churn: { ...augustSecondBatch.churn, ingredientNotes: '<b>x</b>' } };
    const markup = renderBatchRow({ openBatch: htmlNoteBatch, batches: [htmlNoteBatch], mode: 'reading' });
    expect(markup).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(markup).not.toMatch(/<b>x<\/b>/);
  });

  it('reads no sibling span carrying a note\'s text — the old shared-line shape is gone', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).not.toMatch(/<span class="app-hand">Soft, not greasy<\/span>/);
    expect(markup).not.toMatch(/<span class="app-hand">oil bottle opened 24 Jul<\/span>/);
  });

  it('reads no code reference to any retired churn field name', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).not.toContain('comeUpMinutes');
    expect(markup).not.toContain('drawTempC');
    expect(markup).not.toContain('overrunPercent');
  });
});

describe('BatchRow — silence stays a value for an untasted batch', () => {
  it('reads "This batch has not been tasted yet." when the batch carries no tasting', () => {
    const markup = renderBatchRow({ openBatch: untastedBatch, batches: [untastedBatch], mode: 'reading' });
    expect(markup).toContain('This batch has not been tasted yet.');
  });

  it('reads no "not tasted" sentence for a batch that carries a tasting', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).not.toContain('This batch has not been tasted yet.');
  });
});

// TastingReading (contract "Axes spec"/"Controls spec", brief § 3): the
// read view's own rendering of the single stored tasting — the seeded
// batch marks sweetness and oil at stop 4, both high anchors, with Bitter
// declared and no defects picked (D-07).
describe('BatchRow — the tasting read view, goldilocks words (contract "Axes spec", brief § 3)', () => {
  it('renders only the marked axes as cells, each "{word} (n)" via readMarkWord — sweetness "more (4)", oil "strong (4)"', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).toMatch(
      /<span class="batch-row__cell-label">Sweetness<\/span><span class="batch-row__cell-value">more \(4\)<\/span>/,
    );
    expect(markup).toMatch(
      /<span class="batch-row__cell-label">Oil<\/span><span class="batch-row__cell-value">strong \(4\)<\/span>/,
    );
  });

  it('renders no cell at all for an unmarked axis — dropped entirely, never a blank judgment', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    for (const name of ['Hardness', 'Scoopability', 'Smoothness', 'Body']) {
      expect(markup).not.toContain(`class="batch-row__cell-label">${name}<`);
    }
  });

  it('renders the fold-row label as bare "Tasting" with no summary span, even with marked axes and a declared flaw', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).not.toContain('tasting-reading__summary');
    expect(markup).toContain('<span class="fold-row__head">Tasting<span class="fold-row__control">');
  });

  it('renders no summary line span when nothing is marked and nothing is declared', () => {
    const bareBatch = { ...augustSecondBatch, tasting: { ...augustSecondBatch.tasting, marks: {}, declaredDefects: null } };
    const markup = renderBatchRow({ openBatch: bareBatch, batches: [bareBatch], mode: 'reading' });
    expect(markup).not.toContain('tasting-reading__summary');
    expect(markup).toContain('<span class="fold-row__head">Tasting<span class="fold-row__control">');
  });

  it('reads the tasted date as "date unknown" when absent, never invented — as the fold row\'s own count', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).toContain('<span class="fold-row__count">tasted date unknown</span>');
  });

  it('reads the tasted date via formatRecordDate when present — as the fold row\'s own count', () => {
    const datedBatch = { ...augustSecondBatch, tasting: { ...augustSecondBatch.tasting, tastedDate: '2026-08-03' } };
    const markup = renderBatchRow({ openBatch: datedBatch, batches: [datedBatch], mode: 'reading' });
    expect(markup).toContain('<span class="fold-row__count">tasted 3 Aug 2026</span>');
  });

  it('reads the tasting temperature signed, and the melt test with its own unit', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).toMatch(
      /<span class="batch-row__cell-label">Temperature<\/span><span class="batch-row__cell-value">−12<span class="batch-row__unit"> °C<\/span><\/span>/,
    );
    // Sketch 011 README decision 58, Mark's answer B (2026-10-06): the melt
    // test cell follows the Temperature cell in the conditions grid.
    expect(markup).toMatch(
      /<span class="batch-row__cell-label">Temperature<\/span><span class="batch-row__cell-value">−12<span class="batch-row__unit"> °C<\/span><\/span><\/div><div class="batch-row__cell"><span class="batch-row__cell-label">Melt test<\/span><span class="batch-row__cell-value">3<span class="batch-row__unit"> g lost at 20 min<\/span><\/span><\/div>/,
    );
  });

  it('reads a blank tasting temperature, melt test and melt style as "not measured"', () => {
    const blankBatch = {
      ...augustSecondBatch,
      tasting: { ...augustSecondBatch.tasting, tastingTempC: null, meltTestG: null, meltStyle: null },
    };
    const markup = renderBatchRow({ openBatch: blankBatch, batches: [blankBatch], mode: 'reading' });
    expect(markup).toMatch(
      /<span class="batch-row__cell-label">Temperature<\/span><span class="batch-row__unit batch-row__unit--absent">not measured<\/span><\/div>/,
    );
    expect(markup).toMatch(
      /<span class="batch-row__cell-label">Melt test<\/span><span class="batch-row__unit batch-row__unit--absent">not measured<\/span><\/div>/,
    );
    expect(markup).toMatch(
      /<span class="batch-row__cell-label">Melt style<\/span><span class="batch-row__unit batch-row__unit--absent">not measured<\/span><\/div>/,
    );
    expect(markup).toMatch(
      /<span class="batch-row__cell-label">Tempering<\/span><span class="batch-row__unit batch-row__unit--absent">not measured<\/span><\/div>/,
    );
    expect(markup).not.toMatch(/<span class="batch-row__cell-value"><span class="batch-row__unit batch-row__unit--absent">/);
  });

  it('reads the melt style\'s picked words when set', () => {
    const styledBatch = { ...augustSecondBatch, tasting: { ...augustSecondBatch.tasting, meltStyle: 'Creamy puddle' } };
    const markup = renderBatchRow({ openBatch: styledBatch, batches: [styledBatch], mode: 'reading' });
    expect(markup).toMatch(
      /<span class="batch-row__cell-label">Melt style<\/span><span class="batch-row__cell-value">Creamy puddle<\/span>/,
    );
  });

  // Sketch 011 README decision 58, Mark's answers B and B2 (2026-10-06): the
  // seeded batch's Bitter stands in the This recipe only block under Any problems?.
  it('reads the recipe-specific flaw by its plain name, under "Any problems?" in the This recipe only block, in the hand — no other defects picked (the seeded case)', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).toContain(
      `<div class="tasting-reading__group"><h3 class="${CUE}">Any problems?</h3><div class="tasting-reading__subgroup"><h4 class="batch-row__group-label">This recipe only</h4><span class="tasting-reading__problems">Bitter</span></div></div>`,
    );
    expect(markup).not.toContain('>Problems</h3>');
  });

  // Decision 58 B2 (R3): picked words and the declared flaw in two blocks.
  it('puts picked defect words under Every recipe and the declared flaw under This recipe only, in two blocks, when both are present', () => {
    const flawedBatch = {
      ...augustSecondBatch,
      tasting: { ...augustSecondBatch.tasting, defects: ['Sandy, gritty', 'Greasy film'] },
    };
    const markup = renderBatchRow({ openBatch: flawedBatch, batches: [flawedBatch], mode: 'reading' });
    expect(markup).toContain(
      `<h3 class="${CUE}">Any problems?</h3><div class="tasting-reading__subgroup"><h4 class="batch-row__group-label">Every recipe</h4><span class="tasting-reading__problems">Sandy, gritty · Greasy film</span></div><div class="tasting-reading__subgroup"><h4 class="batch-row__group-label">This recipe only</h4><span class="tasting-reading__problems">Bitter</span></div></div>`,
    );
    expect(markup).not.toContain('Greasy film · Bitter');
  });

  it('renders no defects line at all with no defects picked and no flaw declared', () => {
    const cleanBatch = { ...augustSecondBatch, tasting: { ...augustSecondBatch.tasting, defects: null, declaredDefects: null } };
    const markup = renderBatchRow({ openBatch: cleanBatch, batches: [cleanBatch], mode: 'reading' });
    const readingMarkup = markup.slice(markup.indexOf('tasting-reading'));
    expect(readingMarkup).not.toContain('declared');
    // Decision 58 (R4): with nothing picked, the Any problems? group is left out.
    expect(readingMarkup).not.toContain('Any problems?');
    expect(readingMarkup).not.toContain('tasting-reading__subgroup');
    expect(readingMarkup).not.toContain('tasting-reading__problems');
  });

  // Mark 2026-10-05 (decide-tasting-note-in-the-hand; quick 261005-wgz): the
  // saved note is the maker's own words, so it reads in the hand like Why and
  // Next time (sketch 011 decision 17). The class prose-text, which the log
  // restyles to the grotesk, leaves the paragraph.
  it('renders the saved note in the hand when written, and nothing when blank (quick 261005-wgz)', () => {
    const notedBatch = { ...augustSecondBatch, tasting: { ...augustSecondBatch.tasting, note: 'Soft set, clean finish' } };
    const markup = renderBatchRow({ openBatch: notedBatch, batches: [notedBatch], mode: 'reading' });
    expect(markup).toMatch(/<p class="app-hand tasting-reading__note">Soft set, clean finish<\/p>/);
    expect(markup).not.toContain('prose-text');

    const noNoteMarkup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(noNoteMarkup).not.toContain(augustSecondBatch.tasting.note ?? '__none__');
  });

  // Decision 58 (R5): conditions with the melt cells, the note, then the marks'
  // two groups, then Any problems?; the Melt group is gone.
  it('reads the conditions, then own words, then the melt cells (sketch 010 D14), then Every recipe, This recipe only, Any problems?', () => {
    const notedBatch = { ...augustSecondBatch, tasting: { ...augustSecondBatch.tasting, note: 'Soft set, clean finish' } };
    const markup = renderBatchRow({ openBatch: notedBatch, batches: [notedBatch], mode: 'reading' });
    const order = [
      'tasting-reading__conditions',
      'tasting-reading__note',
      '>Melt test<',
      '>Every recipe</h3>',
      '>This recipe only</h3>',
      '>Any problems?</h3>',
    ].map((needle) => markup.indexOf(needle));
    for (const index of order) expect(index).toBeGreaterThan(-1);
    for (let i = 1; i < order.length; i += 1) expect(order[i]).toBeGreaterThan(order[i - 1]);
    expect(markup).not.toContain('>Melt</h3>');
  });

  it('reads no code reference to the retired plural-tasting wording (Pitfall 7): never "once", "twice", or "times"', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).not.toMatch(/tasted once|tasted twice|\btimes\b/);
  });
});

// The Tasting fold head (sketch 011 decisions 18/19, 03.5-16 Task 2): one
// full-row FoldRow control at every width now (no more "not foldable"
// state), Tasting, Show or Hide, then the tasted date at the row's end.
// The churn cells above it are never folded.
describe('BatchRow — the Tasting fold head, every width (sketch 011 decisions 18/19)', () => {
  it('closed (foldsOpen false): a section named Tasting whose h2.region-name holds a fold-row naming fold-tasting, collapsed, Show, with the tasted date as its own count; the body is hidden (G-03.5-8d)', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading', foldsOpen: false });
    expect(markup).toContain(
      '<section class="tasting-reading" aria-label="Tasting"><h2 class="region-name"><button type="button" class="fold-row" aria-expanded="false" aria-controls="fold-tasting" aria-label="Tasting, Show, tasted date unknown" tabindex="0"><span class="fold-row__head">Tasting<span class="fold-row__control">Show</span></span><span class="fold-row__count">tasted date unknown</span></button></h2>',
    );
    expect(markup).toMatch(/<div id="fold-tasting" hidden="?/);
    // The tasting cells sit inside the fold, after the id="fold-tasting" opening tag.
    const foldIndex = markup.indexOf('id="fold-tasting"');
    const conditionsIndex = markup.indexOf('tasting-reading__conditions');
    expect(conditionsIndex).toBeGreaterThan(foldIndex);
  });

  it('open (foldsOpen true, the default): the control reads Hide, and the body carries no hidden attribute', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).toContain(
      '<section class="tasting-reading" aria-label="Tasting"><h2 class="region-name"><button type="button" class="fold-row" aria-expanded="true" aria-controls="fold-tasting" aria-label="Tasting, Hide, tasted date unknown" tabindex="0"><span class="fold-row__head">Tasting<span class="fold-row__control">Hide</span></span><span class="fold-row__count">tasted date unknown</span></button></h2>',
    );
    expect(markup).toContain('<div id="fold-tasting">');
  });

  it('leaves the churn cells outside the fold', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading', foldsOpen: false });
    const churnCellsIndex = markup.indexOf('class="batch-row__cells"');
    const foldIndex = markup.indexOf('id="fold-tasting"');
    expect(churnCellsIndex).toBeGreaterThan(-1);
    expect(churnCellsIndex).toBeLessThan(foldIndex);
  });

  it('the tasting heading holds no other date element — the tasted date lives only in the fold row\'s own count', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    const headIndex = markup.indexOf('<section class="tasting-reading"');
    const headEndIndex = markup.indexOf('</h2>', headIndex);
    expect(headIndex).toBeGreaterThan(-1);
    expect(headEndIndex).toBeGreaterThan(headIndex);
    expect(markup.slice(headIndex, headEndIndex)).not.toContain('batch-row__date');
  });

  it('draws no heading wrapper: the reading holds no element of the removed head wrapper\'s class, so the heading is a block the button fills (G-03.5-4)', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).not.toContain('tasting-reading__head');
    expect(markup.split('aria-label="Tasting"').length - 1).toBe(1);
  });

  it('makes the record pen\'s Tasting head an h2 inside section[aria-label="Tasting"], as the reading\'s is (decide-p10-tasting-gate)', () => {
    const markup = renderBatchRow({
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true },
    });
    expect(markup).toMatch(/<section aria-label="Tasting"><div class="batch-row__head batch-row__head--tasting"><div class="batch-row__head-lead"><h2 class="region-name">Tasting<\/h2>/);
  });
});

describe('BatchRow — zero-batch and unknown-address states', () => {
  it('reads "no batch yet" with no batch recorded and no pen open', () => {
    const markup = renderBatchRow({ openBatch: null, batches: [], openPen: null });
    expect(markup).toContain('no batch yet');
  });

  it('says the address is not a batch of this version, not that the version has no batch', () => {
    const markup = renderBatchRow({ openBatch: null, batches: [augustSecondBatch] });
    expect(markup).not.toContain('no batch yet');
    expect(markup).toContain('No batch of this version has that address.');
  });
});

describe('BatchRow — the no-batch state offers Record batch (1600-no-batch.html)', () => {
  it('reads NO_BATCH_PROSE and one filled Record batch button, no Print sheet, with a version that has never been churned', () => {
    const markup = renderBatchRow({ openBatch: null, batches: [] });
    expect(markup).toContain(NO_BATCH_PROSE);
    expect(markup).toMatch(/<button[^>]*class="notebook-action[^"]*"[^>]*>Record batch<\/button>/);
    expect(markup).not.toContain('Print sheet');
  });

  it('withholds Record batch while any pen is open', () => {
    const markup = renderBatchRow({ openPen: 'plan', openBatch: null, batches: [] });
    expect(markup).toContain(NO_BATCH_PROSE);
    expect(markup).not.toContain('Record batch');
  });
});

describe('BatchRow — the batch list, always a list only with zero batches; the upright list from two (D-09, decision 19, 03.5-17)', () => {
  it('reads "no batch yet" with no batch recorded', () => {
    const markup = renderBatchRow({ batches: [] });
    expect(markup).toMatch(/<ul class="batch-margin__list"><li>no batch yet<\/li><\/ul>/);
  });

  it('hides the empty-list placeholder while the record pen is open on a version with no batch (critique P3, Mark 2026-10-22)', () => {
    const markup = renderBatchRow({ openPen: 'record', mode: 'recording', draft: emptyRecordDraft, openBatch: null, batches: [] });
    expect(markup).not.toContain('no batch yet');
    expect(markup).not.toContain('batch-margin__list');
    expect(markup).toContain('Save batch');
  });

  it('hides the empty-list placeholder while the Next version pen is open on a version with no batch (no pen open is the only state that shows it)', () => {
    const markup = renderBatchRow({ openPen: 'plan', openBatch: null, batches: [] });
    expect(markup).not.toContain('no batch yet');
    expect(markup).not.toContain('batch-margin__list');
    expect(markup).toContain(NO_BATCH_PROSE);
  });

  it('renders no batch list at all with exactly one batch — no Batches control at 0 or 1 (decision 19, batch-head todo)', () => {
    const markup = renderBatchRow({ batches: [augustSecondBatch], openBatch: augustSecondBatch });
    expect(markup).not.toContain('fold-batches');
    expect(markup).not.toContain('batch-margin__list');
  });

  it('renders no batch list with one batch and an address that matches no batch', () => {
    const markup = renderBatchRow({ batches: [augustSecondBatch], openBatch: null });
    expect(markup).not.toContain('fold-batches');
  });
});

// batchListMeta (decisions_recorded 3, 03.5-17): the batch list's own meta
// small print — the shared tasting provenance leads, then the out-of-machine
// reading when measured. The retired register's other parts (At-the-machine
// words, the changed date) are not on the board's rows and are not carried.
describe('batchListMeta — the batch list\'s meta small print (decisions_recorded 3, 03.5-17)', () => {
  it('gives the shared provenance and the out-of-machine reading for a tasted batch with a reading', () => {
    expect(batchListMeta(augustSecondBatch)).toEqual(['Tasted date unknown', 'out of machine −6 °C']);
  });

  it('drops the out-of-machine part when the batch carries no reading', () => {
    const bareBatch = { ...augustSecondBatch, churn: { ...augustSecondBatch.churn, outOfMachineTempC: null } };
    expect(batchListMeta(bareBatch)).toEqual(['Tasted date unknown']);
  });

  it('reads "Not yet tasted" alone for an untasted batch with no reading', () => {
    const untastedBareBatch = {
      ...augustSecondBatch,
      tasting: null,
      churn: { ...augustSecondBatch.churn, outOfMachineTempC: null },
    };
    expect(batchListMeta(untastedBareBatch)).toEqual(['Not yet tasted']);
  });

  it('never carries a "changed" or At-the-machine part — those are not on the board\'s rows (decisions_recorded 3)', () => {
    const changedBatch = { ...augustSecondBatch, changed: '2026-08-10' };
    const meta = batchListMeta(changedBatch);
    expect(meta.some((part) => part.startsWith('changed '))).toBe(false);
    expect(meta).not.toContain('Soft, not greasy');
  });
});

// Quick task 261001-doi: WebKit without Safari's tab-to-highlight preference
// Tabs only into text entry and into controls that carry an explicit
// tabindex — the same rule as every link, recorded in .claude/CLAUDE.md
// (the cause is spelled out in Segmented.test.jsx). Pinned on rendered
// markup: the attribute's whole effect is in the DOM WebKit reads. Each
// expected count is the sum of the controls that state renders, from
// BatchRow.jsx: reading is Correct, Record another and the Tasting fold row;
// the no-batch state is Record batch; the pen with the tasting closed is
// two Segmented groups (6 radios), the At draw group (2 radios, disabled or
// not) and the ceremony's Add tasting, Cancel, Save batch; the pen with the
// tasting open is Remove tasting, the four defect chips, Bitter, Cancel and
// Save batch (8 buttons), and three Segmented groups (9 radios), the two
// mark-one groups (4 radios) with six axes of five stops (30 radios).
describe('BatchRow — every button and radio carries an explicit tabindex (quick task 261001-doi)', () => {
  const buttonTags = (markup) => markup.match(/<button\b[^>]*>/g) ?? [];
  const radioTags = (markup) => (markup.match(/<input\b[^>]*>/g) ?? []).filter((tag) => /type="radio"/.test(tag));
  const expectAllTagged = (tags, count) => {
    expect(tags).toHaveLength(count);
    for (const tag of tags) {
      expect(tag).toContain('tabindex="0"');
    }
  };

  it('reading a batch: the Batch fold row, Correct, Record another and the Tasting fold row — 4 buttons, no radio (sketch 011 decision 50 A)', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch] });
    expectAllTagged(buttonTags(markup), 4);
    expect(radioTags(markup)).toHaveLength(0);
  });

  it('no batch: Record batch — 1 button', () => {
    expectAllTagged(buttonTags(renderBatchRow({})), 1);
  });

  it('recording with the tasting closed: Add tasting, Cancel, Save batch and 8 radios', () => {
    const markup = renderBatchRow({ openPen: 'record', mode: 'recording', draft: emptyRecordDraft });
    expectAllTagged(buttonTags(markup), 3);
    expectAllTagged(radioTags(markup), 8);
  });

  it('recording with the tasting open: 8 buttons and 43 radios', () => {
    const markup = renderBatchRow({ openPen: 'record', mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expectAllTagged(buttonTags(markup), 8);
    expectAllTagged(radioTags(markup), 43);
  });

  it('amending with the tasting open: the same 8 buttons and 43 radios', () => {
    const markup = renderBatchRow({
      openPen: 'amend',
      mode: 'recording',
      openBatch: augustSecondBatch,
      batches: [augustSecondBatch],
      draft: { ...emptyRecordDraft, tastingOpen: true },
    });
    expectAllTagged(buttonTags(markup), 8);
    expectAllTagged(radioTags(markup), 43);
  });
});

// The Batch fold head (sketch 011 decision 50 A, default C1; Mark 2026-10-05):
// with no pen open and a batch in view, the head is the Tasting head's fold
// row, the churned date its count, folding the whole batch body. The pen heads
// and the no-batch head stay as built.
describe('BatchRow — the Batch fold head (sketch 011 decision 50 A, C1; Mark 2026-10-05)', () => {
  const foldHead =
    '<h2 id="batch" class="region-name"><button type="button" class="fold-row" aria-expanded="true" aria-controls="fold-batch" aria-label="Batch, Hide, churned 2 Aug 2026" tabindex="0"><span class="fold-row__head">Batch<span class="fold-row__control">Hide</span></span><span class="fold-row__count">churned 2 Aug 2026</span></button></h2>';

  it.each([true, false])('is exactly the board\'s fold row, open, at foldsOpen %s (C1: the Batch fold never reads foldsOpen)', (foldsOpen) => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], foldsOpen });
    expect(markup).toContain(foldHead);
    expect(markup).toContain('<div id="fold-batch"><div class="batch-margin">');
  });

  it('folds by the batchOpen RecipePage gives it, and a pen shows the body regardless (as built)', () => {
    const closed = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], batchOpen: false });
    expect(closed).toContain('aria-expanded="false" aria-controls="fold-batch"');
    expect(closed).toContain('<div id="fold-batch" hidden=""><div class="batch-margin">');
    expect(closed).toContain('<span class="fold-row__control">Show</span>');
    const amend = renderBatchRow({
      openPen: 'amend',
      mode: 'recording',
      draft: { ...emptyRecordDraft, churnDate: '2026-08-02' },
      openBatch: augustSecondBatch,
      batches: [augustSecondBatch],
      batchOpen: false,
    });
    expect(amend).toContain('<div id="fold-batch"><div class="batch-margin');
    expect(amend).not.toContain('<div id="fold-batch" hidden');
  });

  it('still reads the Tasting row closed at foldsOpen false', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], foldsOpen: false });
    expect(markup).toContain('aria-expanded="false" aria-controls="fold-tasting"');
  });

  it('keeps the head\'s class exactly batch-row__head, and adds --after-list only from two batches', () => {
    const one = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch] });
    expect(one).toContain('<div class="batch-row__head">');
    const two = renderBatchRow({
      openBatch: augustSecondBatch,
      batches: [augustSecondBatch, { ...augustSecondBatch, id: 'other-batch', churn: { ...augustSecondBatch.churn, churnDate: '2026-08-09' } }],
    });
    expect(two).toContain('<div class="batch-row__head batch-row__head--after-list">');
  });

  it('puts Correct and Record another before the fold and the whole body after it', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch] });
    const foldIndex = markup.indexOf('id="fold-batch"');
    expect(foldIndex).toBeGreaterThan(-1);
    expect(markup.indexOf('>Correct<')).toBeLessThan(foldIndex);
    expect(markup.indexOf('Record another')).toBeLessThan(foldIndex);
    expect(markup.indexOf('batch-row__cells')).toBeGreaterThan(foldIndex);
    expect(markup.indexOf('id="fold-tasting"')).toBeGreaterThan(foldIndex);
    expect(markup.indexOf('Next time')).toBeGreaterThan(foldIndex);
    expect(markup.indexOf('Recorded')).toBeGreaterThan(foldIndex);
  });

  it('keeps the pens\' and the no-batch head as built: the heading alone, or with the date span, and no fold row', () => {
    const record = renderBatchRow({ openPen: 'record', mode: 'recording', draft: emptyRecordDraft, openBatch: augustSecondBatch, batches: [augustSecondBatch] });
    expect(record).toMatch(/<h2 id="batch" class="region-name"[^>]*>Batch<\/h2>/);
    expect(headOf(record)).not.toContain('fold-row');
    expect(record).toContain('<div id="fold-batch"><div class="batch-margin');
    expect(record).not.toContain('<div id="fold-batch" hidden');
    for (const openPen of ['amend', 'plan']) {
      const markup = renderBatchRow({
        openPen,
        mode: openPen === 'amend' ? 'recording' : 'reading',
        draft: openPen === 'amend' ? { ...emptyRecordDraft, churnDate: '2026-08-02' } : null,
        openBatch: augustSecondBatch,
        batches: [augustSecondBatch],
      });
      expect(markup).toMatch(/<h2 id="batch" class="region-name"[^>]*>Batch<\/h2>/);
      expect(markup).toContain('class="batch-row__date">churned 2 Aug 2026<');
      expect(headOf(markup)).not.toContain('fold-row');
      expect(markup).toContain('<div id="fold-batch"><div class="batch-margin');
    }
    const none = renderBatchRow({ openBatch: null, batches: [] });
    expect(none).toMatch(/<h2 id="batch" class="region-name"[^>]*>Batch<\/h2>/);
    expect(none).not.toContain('batch-row__date');
    expect(headOf(none)).not.toContain('fold-row');
  });
});

// Sketch 011 README decision 58, Mark's answers B (melt cells join the measured
// grid) and B2 (the four names in the pen's cue face), 2026-10-06; quick 261005-txg.
describe("BatchRow — the reading's tasting groups under the pen's names (sketch 011 README decision 58: Melt B, names B2)", () => {
  const withTasting = (tasting) => {
    const batch = { ...augustSecondBatch, tasting: { ...augustSecondBatch.tasting, ...tasting } };
    return renderBatchRow({ openBatch: batch, batches: [batch], mode: 'reading' });
  };
  const cellLabels = (markup) => [...markup.matchAll(/<span class="batch-row__cell-label">([^<]*)<\/span>/g)].map((m) => m[1]);
  const sectionOf = (markup) => {
    const start = markup.indexOf('<section class="tasting-reading"');
    return markup.slice(start, markup.indexOf('</section>', start));
  };
  const allSix = { hardness: 4, scoopability: 3, smoothness: 2, sweetness: 4, body: 4, oil: 5 };

  it('G1: draws the marks under Every recipe then This recipe only, each its own group, and no Observations heading', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).toContain(
      `<div class="tasting-reading__group"><h3 class="${CUE}">Every recipe</h3><div class="batch-row__cells tasting-reading__axes"><div class="batch-row__cell"><span class="batch-row__cell-label">Sweetness</span><span class="batch-row__cell-value">more (4)</span></div></div></div><div class="tasting-reading__group"><h3 class="${CUE}">This recipe only</h3><div class="batch-row__cells tasting-reading__axes"><div class="batch-row__cell"><span class="batch-row__cell-label">Oil</span><span class="batch-row__cell-value">strong (4)</span></div></div></div>`,
    );
    expect(markup).not.toContain('>Observations<');
  });

  it('G2: with all six marked, the core four stand under Every recipe and Body, Oil under This recipe only', () => {
    const section = sectionOf(withTasting({ marks: allSix, defects: null, declaredDefects: null }));
    const every = section.indexOf('>Every recipe</h3>');
    const only = section.indexOf('>This recipe only</h3>');
    expect(every).toBeGreaterThan(-1);
    expect(only).toBeGreaterThan(every);
    expect(cellLabels(section.slice(every, only))).toEqual(['Hardness', 'Scoopability', 'Smoothness', 'Sweetness']);
    expect(cellLabels(section.slice(only))).toEqual(['Body', 'Oil']);
  });

  it('G3: with core marks only, Every recipe is drawn over the marks and no This recipe only h3 follows (the problems block is an h4)', () => {
    const markup = withTasting({ marks: { hardness: 3, smoothness: 4 }, declaredDefects: ['Bitter'] });
    expect(markup).toContain(`<h3 class="${CUE}">Every recipe</h3>`);
    expect(markup).toContain('>Hardness</span>');
    expect(markup).toContain('>Smoothness</span>');
    expect(markup).not.toContain(`<h3 class="${CUE}">This recipe only</h3>`);
    expect(markup).toContain('<h4 class="batch-row__group-label">This recipe only</h4>');
  });

  it('G4: with declared marks only, This recipe only is drawn over Oil and Every recipe is not', () => {
    const markup = withTasting({ marks: { oil: 4 } });
    expect(markup).not.toContain(`<h3 class="${CUE}">Every recipe</h3>`);
    expect(markup).toMatch(
      new RegExp(`<h3 class="${CUE}">This recipe only</h3><div class="batch-row__cells tasting-reading__axes"><div class="batch-row__cell"><span class="batch-row__cell-label">Oil</span>`),
    );
  });

  it('G5: with nothing marked, neither mark name and no axes grid is drawn', () => {
    const markup = withTasting({ marks: {} });
    expect(markup).not.toContain(`<h3 class="${CUE}">Every recipe</h3>`);
    expect(markup).not.toContain(`<h3 class="${CUE}">This recipe only</h3>`);
    expect(markup).not.toContain('tasting-reading__axes');
  });

  it('G6: with only core defects picked, Any problems? holds the Every recipe block alone', () => {
    const markup = withTasting({ defects: ['Coarse, icy'], declaredDefects: null });
    expect(markup).toContain(
      `<div class="tasting-reading__group"><h3 class="${CUE}">Any problems?</h3><div class="tasting-reading__subgroup"><h4 class="batch-row__group-label">Every recipe</h4><span class="tasting-reading__problems">Coarse, icy</span></div></div>`,
    );
    expect(markup).not.toContain('<h4 class="batch-row__group-label">This recipe only</h4>');
  });

  it('G7: the conditions grid holds Tempering, Temperature, Melt test, Melt style in that order', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).toContain(
      '<div class="batch-row__cells tasting-reading__conditions"><div class="batch-row__cell"><span class="batch-row__cell-label">Tempering</span><span class="batch-row__unit batch-row__unit--absent">not measured</span></div><div class="batch-row__cell"><span class="batch-row__cell-label">Temperature</span><span class="batch-row__cell-value">−12<span class="batch-row__unit"> °C</span></span></div><div class="batch-row__cell"><span class="batch-row__cell-label">Melt test</span><span class="batch-row__cell-value">3<span class="batch-row__unit"> g lost at 20 min</span></span></div><div class="batch-row__cell"><span class="batch-row__cell-label">Melt style</span><span class="batch-row__unit batch-row__unit--absent">not measured</span></div></div>',
    );
  });

  it('G8: no Melt group or its grid class is drawn', () => {
    const markup = renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' });
    expect(markup).not.toContain('>Melt</h3>');
    expect(markup).not.toContain('tasting-reading__melt');
  });

  it('G9: a tasting with no marks and no problems draws no group, and the conditions grid still holds the four cells', () => {
    const section = sectionOf(withTasting({ marks: {}, defects: null, declaredDefects: null }));
    expect(section).not.toContain('tasting-reading__group');
    expect(cellLabels(section)).toEqual(['Tempering', 'Temperature', 'Melt test', 'Melt style']);
  });

  // The in-page detector's skipped-heading, critique P3, Mark 2026-10-22.
  it('G10: the heading outline steps one level at a time: Tasting h2, the group names and Any problems? h3, the problem names h4; the record pen keeps Batch h2 and Tasting h2, a peer region (critique P3, Mark 2026-10-22; decide-p10-tasting-gate)', () => {
    const outline = (markup) => [...markup.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    expect(outline(renderBatchRow({ openBatch: augustSecondBatch, batches: [augustSecondBatch], mode: 'reading' }))).toEqual([2, 2, 3, 3, 3, 4, 3]);
    expect(outline(withTasting({ marks: allSix, defects: ['Coarse, icy'] }))).toEqual([2, 2, 3, 3, 3, 4, 4, 3]);
    expect(outline(withTasting({ marks: {}, defects: ['Coarse, icy'] }))).toEqual([2, 2, 3, 4, 4, 3]);
    expect(
      outline(renderBatchRow({ openPen: 'record', mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } })),
    ).toEqual([2, 3, 2, 3, 3, 3, 3, 4, 4]);
  });
});

// ---------------------------------------------------------------------------
// Declared scales and problems are lists of 0 to 2 per recipe (sketch 010 D25,
// D26; CONTRACT § 2). Every expectation below is taken from the version under
// test (D25 rule 4): Body, Oil and Bitter appear as literals only in the Olive
// Oil case.
// ---------------------------------------------------------------------------
const seedVersions = seedRecipeGroups.flatMap((group) => group.versions);

// The record pen with the tasting open, for one version.
function penFor(version, draftPatch = {}) {
  return renderBatchRow({
    version,
    openPen: 'record',
    mode: 'recording',
    draft: { ...emptyRecordDraft, tastingOpen: true, ...draftPatch },
  });
}

// The scales' This recipe only cue, as the one h3 carrying its id.
const scaleCues = (markup) => markup.match(/<h3[^>]*id="axes-declared-cue"[^>]*>/g) ?? [];

// The words of the declared problems group, in order, or null when absent.
function declaredChips(markup) {
  const start = markup.indexOf('id="defects-declared-cue"');
  if (start === -1) return null;
  const group = markup.slice(start, markup.indexOf('</div></div>', start));
  return [...group.matchAll(/<button[^>]*>([^<]+)<\/button>/g)].map((match) => match[1]);
}

describe('BatchRow — the record pen draws only what each seeded version declares (D25)', () => {
  it.each(seedVersions.map((version) => [version.id, version]))('%s', (_id, version) => {
    const markup = penFor(version);
    const cues = scaleCues(markup);
    expect(cues).toHaveLength(version.declaredAxes.length > 0 ? 1 : 0);
    expect(markup.includes('axes-rule')).toBe(version.declaredAxes.length > 0);

    const chips = declaredChips(markup);
    if (version.declaredFlaws.length > 0) expect(chips).toEqual(version.declaredFlaws);
    else expect(chips).toBe(null);

    // The cue over the problems is the only other "This recipe only" in the pen.
    const expectedCueWords = (version.declaredAxes.length > 0 ? 1 : 0) + (version.declaredFlaws.length > 0 ? 1 : 0);
    expect(markup.split('>This recipe only<').length - 1).toBe(expectedCueWords);

    // A declared scale appears as a mark control exactly when declared.
    for (const axis of axesForVersion(version, SEED_CATALOG)) {
      expect(markup).toContain(`>${axis.name}</span>`);
    }
  });

  it('Olive Oil v1 declares Body and Oil and the problem Bitter, and draws all three', () => {
    const markup = penFor(oliveOilVersion);
    expect(scaleCues(markup)).toHaveLength(1);
    expect(markup).toContain('>Body</span>');
    expect(markup).toContain('>Oil</span>');
    expect(declaredChips(markup)).toEqual(['Bitter']);
  });

  it('a recipe that declares nothing draws no This recipe only cue, no hairline and no declared chip, stacked or not', () => {
    const none = { ...oliveOilVersion, declaredAxes: [], declaredFlaws: [] };
    for (const below of [false, true]) {
      const grid = renderToStaticMarkup(
        <AxesGrid
          axes={axesForVersion(none, SEED_CATALOG)}
          marks={{}}
          below={below}
          onChangeMark={noop}
          onClearMark={noop}
        />,
      );
      expect(grid).not.toContain('This recipe only');
      expect(grid).not.toContain('axes-rule');
      expect(grid).not.toContain('axes-grid__group--declared');
    }
    const markup = penFor(none);
    expect(markup).not.toContain('This recipe only');
    expect(declaredChips(markup)).toBe(null);
  });

  it('with no declared scale the row-major grid keeps the core scales in their two columns by holding the third column empty', () => {
    const grid = renderToStaticMarkup(
      <AxesGrid axes={axesForVersion({ declaredAxes: [] }, SEED_CATALOG)} marks={{}} below={false} onChangeMark={noop} onClearMark={noop} />,
    );
    // Cue slot and the first declared slot: two empty, hidden cells.
    expect(grid.match(/class="axes-grid__void" aria-hidden="true"/g)).toHaveLength(2);
    expect(grid).toContain('axes-cue--core');
  });

  it('two declared problems draw two chips in the declared order', () => {
    const two = { ...oliveOilVersion, declaredFlaws: ['Bitter', 'Salty'] };
    expect(declaredChips(penFor(two))).toEqual(['Bitter', 'Salty']);
  });

  it('a chip is pressed exactly when the draft ticks its word', () => {
    const two = { ...oliveOilVersion, declaredFlaws: ['Bitter', 'Salty'] };
    const markup = penFor(two, { declaredDefects: ['Salty'] });
    expect(markup).toContain('aria-pressed="false" tabindex="0">Bitter</button>');
    expect(markup).toContain('aria-pressed="true" tabindex="0">Salty</button>');
  });

  it('amending a batch reads the batch snapshot, not the live version', () => {
    const batch = createBatch({ ...oliveOilVersion, declaredFlaws: ['Salty'] }, { churnDate: '2026-10-01' }, null, {
      id: 'snap-1',
      catalog: SEED_CATALOG,
      now: '2026-10-01T09:00:00.000Z',
    });
    const markup = renderBatchRow({
      version: { ...oliveOilVersion, declaredFlaws: [] },
      openBatch: batch,
      batches: [batch],
      openPen: 'amend',
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true },
    });
    expect(declaredChips(markup)).toEqual(['Salty']);
  });
});

// D-03, TASTE-03: a stored batch shows the core scales and problem words it was
// recorded with. Each batch here is built through createBatch over a clone of
// the seed catalog whose words differ; the shared SEED_CATALOG is never changed.
describe('BatchRow — a batch shows the core words of its own snapshot (D-03)', () => {
  const CHURN_ONLY = { churnDate: '2026-10-01' };

  function catalogWith(change) {
    const catalog = structuredClone(SEED_CATALOG);
    change(catalog);
    return catalog;
  }

  it('a Correct shows the fifth core problem its batch was recorded with, and a new record pen on the same version does not', () => {
    const catalog = catalogWith((c) => c.problems.push({ id: 'problem-5', name: 'Salty crust', order: 5 }));
    const batch = createBatch(oliveOilVersion, CHURN_ONLY, null, { id: 'own-words', now: '2026-10-01T09:00:00.000Z', catalog });
    const correct = renderBatchRow({
      openBatch: batch,
      batches: [batch],
      openPen: 'amend',
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true },
    });
    expect(correct).toContain('>Salty crust<');
    expect(correct).toContain('>Greasy film<');

    const fresh = renderBatchRow({
      batches: [batch],
      openPen: 'record',
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true },
    });
    expect(fresh).not.toContain('Salty crust');
    expect(fresh).toContain('>Greasy film<');
  });

  it('a Correct shows the scale words its batch was recorded with, not the catalog the page holds now', () => {
    const catalog = catalogWith((c) => {
      c.scales.find((row) => row.key === 'hardness').low = 'mushy';
    });
    const batch = createBatch(oliveOilVersion, CHURN_ONLY, null, { id: 'own-scales', now: '2026-10-01T09:00:00.000Z', catalog });
    const correct = renderBatchRow({
      openBatch: batch,
      batches: [batch],
      openPen: 'amend',
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true },
    });
    expect(correct).toContain('mushy');
    const fresh = renderBatchRow({ batches: [batch], openPen: 'record', mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(fresh).not.toContain('mushy');
  });

  it('the reading shows the snapshot words, not the catalog words', () => {
    const catalog = catalogWith((c) => {
      c.scales.find((row) => row.key === 'hardness').low = 'mushy';
    });
    const batch = createBatch(oliveOilVersion, CHURN_ONLY, { marks: { hardness: 1 } }, { id: 'own-reading', now: '2026-10-01T09:00:00.000Z', catalog });
    const markup = renderBatchRow({ openBatch: batch, batches: [batch], mode: 'reading' });
    expect(markup).toContain('mushy (1)');
    expect(markup).not.toContain('soft (1)');
  });
});

describe('BatchRow — a tick made in the pen round-trips through save, the reading, export and import (0, 1 and 2 declared problems)', () => {
  function memoryRepository() {
    // The four seed tables start as copies of the seed catalog, so an export
    // taken from here carries the four core scales an import must leave.
    const state = {
      versions: [],
      batches: [],
      recipes: [],
      library: [],
      machines: structuredClone(SEED_CATALOG.machines),
      styles: structuredClone(SEED_CATALOG.styles),
      scales: structuredClone(SEED_CATALOG.scales),
      problems: structuredClone(SEED_CATALOG.problems),
    };
    const merge = (list, items) => {
      for (const item of items) {
        const at = list.findIndex((entry) => entry.id === item.id);
        if (at >= 0) list[at] = item;
        else list.push(item);
      }
    };
    return {
      state,
      getAll: async () => [...state.versions],
      listVersions: async () => [...state.versions],
      listScales: async () => [...state.scales],
      listProblems: async () => [...state.problems],
      exportAll: async () => ({
        recipes: [...state.recipes],
        versions: [...state.versions],
        batches: [...state.batches],
        library: [...state.library],
        machines: [...state.machines],
        styles: [...state.styles],
        scales: [...state.scales],
        problems: [...state.problems],
      }),
      listRecipes: async () => [...state.recipes],
      importAll: async ({ recipes, versions, batches, library, machines, styles, scales, problems }) => {
        merge(state.recipes, recipes);
        merge(state.versions, versions);
        merge(state.batches, batches);
        merge(state.library, library);
        merge(state.machines, machines);
        merge(state.styles, styles);
        merge(state.scales, scales);
        merge(state.problems, problems);
        return { ok: true, errors: [] };
      },
    };
  }

  // Olive Oil v1 with 0, 1 or 2 declared problems; the second word is test data.
  it.each([
    ['none', []],
    ['one', ['Bitter']],
    ['two', ['Bitter', 'Salty']],
  ])('%s declared: the pen ticks, the reading shows, and the store file keeps', async (_label, declaredFlaws) => {
    const [stampedOliveOil] = stampedSeedVersions();
    const version = { ...stampedOliveOil, id: `inv-${declaredFlaws.length}`, declaredFlaws };
    // Tick each declared word in turn, then the last one off, as the pen's
    // toggle does (membership in the draft's list).
    const ticked = declaredFlaws.length > 0 ? declaredFlaws.slice(0, declaredFlaws.length) : [];
    const draft = { ...emptyRecordDraft, churnDate: '2026-10-01', tastingOpen: true, note: 'x', declaredDefects: ticked };

    const pen = penFor(version, { declaredDefects: ticked });
    for (const word of declaredFlaws) {
      expect(pen).toContain(`aria-pressed="true" tabindex="0">${word}</button>`);
    }

    // Save.
    const parsed = {
      outOfMachineTempC: { ok: true, value: null },
      churnDurationMinutes: { ok: true, value: null },
      temperingMinutes: { ok: true, value: null },
      tastingTempC: { ok: true, value: null },
      meltTestG: { ok: true, value: null },
    };
    const batch = createBatch(version, buildChurnFieldsFromDraft(draft, parsed), buildTastingFieldsFromDraft(draft, parsed), {
      id: `inv-batch-${declaredFlaws.length}`,
      catalog: SEED_CATALOG,
      now: '2026-10-01T09:00:00.000Z',
    });
    expect(batch.snapshot.declaredFlaws).toEqual(declaredFlaws);
    expect(batch.tasting.declaredDefects).toEqual(declaredFlaws.length > 0 ? ticked : null);

    // The reading shows the ticked words, in the hand, under This recipe only.
    const reading = renderBatchRow({ version, openBatch: batch, batches: [batch], mode: 'reading' });
    if (declaredFlaws.length > 0) {
      expect(reading).toContain(`<span class="tasting-reading__problems">${ticked.join(' · ')}</span>`);
    } else {
      expect(reading).not.toContain('tasting-reading__problems');
    }

    // Export, then import into an empty store.
    const source = memoryRepository();
    source.state.recipes.push(oliveOilRecipe);
    source.state.versions.push(version);
    source.state.batches.push(batch);
    const file = JSON.parse(JSON.stringify(await exportStore(source)));
    const target = memoryRepository();
    expect(await importStore(target, file)).toMatchObject({ ok: true, errors: [] });
    expect(target.state.batches).toEqual([batch]);
    expect(target.state.batches[0].snapshot.declaredFlaws).toEqual(declaredFlaws);
    expect(target.state.batches[0].tasting.declaredDefects).toEqual(batch.tasting.declaredDefects);
  });
});

// At draw (sketch 010 D6 to D14; CONTRACT section 7): the pen's first
// mark-one group, and the reading's one word for it.
describe('BatchRow — At draw in the pen (sketch 010 D6, D9, D10, D11)', () => {
  const penMarkup = (draft) =>
    renderBatchRow({ openPen: 'record', mode: 'recording', draft: { ...emptyRecordDraft, ...draft } });
  const atDrawGroup = (markup) => {
    const start = markup.indexOf('data-mo="atdraw"');
    expect(start).toBeGreaterThan(-1);
    return markup.slice(start, markup.indexOf('</div></div>', start));
  };

  it('blank: the At draw group sits after Ingredient notes with both options on and no Clear, and Exit consistency and Airiness show', () => {
    const markup = penMarkup({});
    const group = atDrawGroup(markup);
    expect(group).toContain('Nothing to note');
    expect(group).toContain('Not evaluated');
    expect(group).not.toContain('disabled');
    expect(group).not.toContain('checked');
    expect(group).not.toContain('Clear');
    expect(markup).toContain('aria-label="Exit consistency"');
    expect(markup).toContain('aria-label="Airiness (estimated)"');
  });

  it('a pick: the option is checked, Clear shows, and the pen holds no Exit consistency or Airiness group', () => {
    const markup = penMarkup({ atDraw: 'Nothing to note' });
    const group = atDrawGroup(markup);
    expect(group).toMatch(/value="Nothing to note"[^>]*checked=""|checked=""[^>]*value="Nothing to note"/);
    expect(markup).toContain('aria-label="Clear At draw"');
    expect(markup).not.toContain('aria-label="Exit consistency"');
    expect(markup).not.toContain('aria-label="Airiness (estimated)"');
    expect(markup).not.toContain('Exit consistency');
    expect(markup).not.toContain('Airiness (estimated)');
  });

  it('a mark in Exit consistency: the options are disabled and dashed with the reason, nothing checked, and the field stays', () => {
    const markup = penMarkup({ exitConsistency: 'Wet, soupy' });
    const group = atDrawGroup(markup);
    expect(group.split('segmented__option is-off').length - 1).toBe(2);
    expect(group.match(/disabled=""/g)).toHaveLength(2);
    expect(group).not.toContain('checked');
    expect(group).toContain('<span class="mo-hint">Clear marks below to choose.</span>');
    expect(group).not.toContain('Clear At draw');
    expect(markup).toContain('aria-label="Exit consistency"');
  });

  it('a mark in Airiness alone also turns the options off', () => {
    const group = atDrawGroup(penMarkup({ airiness: 'High, airy' }));
    expect(group.match(/disabled=""/g)).toHaveLength(2);
    expect(group).toContain('Clear marks below to choose.');
  });

  it('a written note changes nothing: the options stay on, blank', () => {
    const group = atDrawGroup(penMarkup({ atTheMachine: 'Bowl was frozen overnight', ingredientNotes: 'New bottle' }));
    expect(group).not.toContain('disabled');
    expect(group).not.toContain('Clear marks below');
  });

  it('amending reads the same: a stored pick hides the two fields', () => {
    const markup = renderBatchRow({
      openPen: 'amend',
      mode: 'recording',
      openBatch: augustSecondBatch,
      batches: [augustSecondBatch],
      draft: { ...emptyRecordDraft, atDraw: 'Not evaluated' },
    });
    expect(markup).not.toContain('aria-label="Exit consistency"');
    expect(markup).toContain('aria-label="Clear At draw"');
  });
});

describe('BatchRow — the reading says the At draw word, or the fields, never both (sketch 010 D6a, D12; T-04-14)', () => {
  const withChurn = (patch) => {
    const batch = { ...augustSecondBatch, churn: { ...augustSecondBatch.churn, ...patch } };
    return renderBatchRow({ openBatch: batch, batches: [batch], mode: 'reading' });
  };

  it('a stored pick reads as one full-width cell and neither field', () => {
    const markup = withChurn({ atDraw: 'Nothing to note', exitConsistency: null, airiness: null });
    expect(markup).toContain('<div class="batch-row__cell mo-lead">');
    expect(markup).toMatch(/batch-row__cell-label">At draw<\/span><span class="batch-row__cell-value">Nothing to note</);
    expect(markup).not.toContain('Exit consistency');
    expect(markup).not.toContain('>Airiness<');
  });

  it('with no pick the two fields read as they always have, and no At draw cell', () => {
    const markup = withChurn({ atDraw: null, exitConsistency: 'Wet, soupy', airiness: null });
    expect(markup).not.toContain('At draw');
    expect(markup).not.toContain('mo-lead');
    expect(markup).toMatch(/Exit consistency<\/span><span class="batch-row__cell-value">Wet, soupy</);
    expect(markup).toMatch(/>Airiness<\/span><span class="batch-row__unit batch-row__unit--absent">not measured</);
  });

  it('the churn cells hold Out of machine and Duration only; the At draw or fields row follows the notes', () => {
    const markup = withChurn({ atDraw: null });
    const firstGrid = markup.slice(markup.indexOf('class="batch-row__cells"'), markup.indexOf('class="batch-row__notes"'));
    expect(firstGrid).toContain('Out of machine');
    expect(firstGrid).toContain('Duration');
    expect(firstGrid).not.toContain('Exit consistency');
    expect(markup.indexOf('mo-readgroup')).toBeGreaterThan(markup.indexOf('class="batch-row__notes"'));
  });
});

// From freezer and the Tasting section's order (sketch 010 D6, D9, D10, D11b,
// D13; CONTRACT section 7).
describe('BatchRow — the open Tasting section in the approved order, and From freezer', () => {
  const penMarkup = (draft, extra = {}) =>
    renderBatchRow({ openPen: 'record', mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true, ...draft }, ...extra });
  const fromFreezerGroup = (markup) => {
    const start = markup.indexOf('data-mo="fromfreezer"');
    expect(start).toBeGreaterThan(-1);
    return markup.slice(start, markup.indexOf('</div></div>', start));
  };

  it('runs Tasted, Tempering, Temperature, How did it turn out?, Melt test, Melt style, Next time, From freezer, the scales, Any problems?, then Cancel and Save batch', () => {
    const markup = penMarkup({});
    const at = (needle) => {
      const index = markup.indexOf(needle);
      expect(index, needle).toBeGreaterThan(-1);
      return index;
    };
    const order = [
      at('<h2 class="region-name">Tasting</h2>'),
      at('<span class="pen-caption">Tasted</span>'),
      at('aria-label="Tempering, minutes"'),
      at('aria-label="Temperature, degrees Celsius"'),
      at('aria-label="How did it turn out?"'),
      at('aria-label="Melt test, g lost at 20 min"'),
      at('aria-label="Melt style"'),
      at('aria-label="Next time"'),
      at('data-mo="fromfreezer"'),
      at('class="axes-grid'),
      at('id="defects-caption"'),
      at('class="save-ceremony"'),
    ];
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(markup.split('aria-label="Next time"').length - 1).toBe(1);
  });

  it('with the Tasting section closed, Next time keeps its place after the churn section (not drawn; flagged for Mark)', () => {
    const markup = renderBatchRow({ openPen: 'record', mode: 'recording', draft: emptyRecordDraft });
    expect(markup).not.toContain('data-mo="fromfreezer"');
    expect(markup.indexOf('aria-label="Next time"')).toBeGreaterThan(markup.indexOf('aria-label="Airiness (estimated)"'));
    expect(markup.indexOf('aria-label="Next time"')).toBeLessThan(markup.indexOf('class="save-ceremony"'));
  });

  it('blank: both options on, no Clear, and the scales and Any problems? show', () => {
    const markup = penMarkup({});
    const group = fromFreezerGroup(markup);
    expect(group).toContain('Nothing to note');
    expect(group).toContain('Not evaluated');
    expect(group).not.toContain('disabled');
    expect(group).not.toContain('checked');
    expect(group).not.toContain('Clear');
    expect(markup).toContain('axis-mark__name');
    expect(markup).toContain('Any problems?');
  });

  it('a pick hides every AxisMark and Any problems? with its chips, and shows Clear; the notes, Melt test and Melt style stay', () => {
    const markup = penMarkup({ fromFreezer: 'Not evaluated', note: 'Soft', meltTestG: '3' });
    expect(markup).toContain('aria-label="Clear From freezer"');
    expect(markup).not.toContain('axis-mark');
    expect(markup).not.toContain('axes-grid');
    expect(markup).not.toContain('Any problems?');
    expect(markup).not.toContain('chip-toggle');
    expect(markup).toContain('aria-label="How did it turn out?"');
    expect(markup).toContain('aria-label="Melt test, g lost at 20 min"');
    expect(markup).toContain('aria-label="Melt style"');
    expect(markup).toContain('aria-label="Next time"');
  });

  it.each([
    ['a scale mark', { marks: { hardness: 4 } }],
    ['a core problem', { defects: ['Greasy film'] }],
    ['a declared problem', { declaredDefects: ['Bitter'] }],
  ])('%s turns the options off with the reason, nothing checked, and the scales stay', (_label, draft) => {
    const markup = penMarkup(draft);
    const group = fromFreezerGroup(markup);
    expect(group.split('segmented__option is-off').length - 1).toBe(2);
    expect(group.match(/disabled=""/g)).toHaveLength(2);
    expect(group).not.toContain('checked');
    expect(group).toContain('<span class="mo-hint">Clear marks below to choose.</span>');
    expect(markup).toContain('axis-mark__name');
  });

  it('the two groups are independent: a mark in the scales leaves At draw on, and a mark in Exit consistency leaves From freezer on', () => {
    const scales = penMarkup({ marks: { hardness: 4 } });
    expect(scales.slice(scales.indexOf('data-mo="atdraw"'), scales.indexOf('data-mo="fromfreezer"'))).not.toContain('disabled');
    const exit = penMarkup({ exitConsistency: 'Wet, soupy' });
    expect(fromFreezerGroup(exit)).not.toContain('disabled');
  });

  it('draws neither group a hairline of its own: the note above carries the rule (D13)', () => {
    const markup = penMarkup({});
    expect(markup).toMatch(/<\/label><div class="segmented-field mo-group" data-mo="atdraw">/);
    expect(markup).toMatch(/<\/label><div class="segmented-field mo-group" data-mo="fromfreezer">/);
  });
});

describe('BatchRow — the reading follows the pen, for each of pen-reading.html\'s five cases (sketch 010 D12, D14)', () => {
  const NOTE_AT_MACHINE = 'Soft, not greasy';
  const NOTE_INGREDIENTS = 'oil bottle opened 24 Jul';
  const NOTE_TASTING = 'Soft, not greasy. The oil is strong.';

  // The board's five batches, built through createBatch from Olive Oil v1.
  function readingBatch({ churn = {}, tasting = {} }) {
    return createBatch(
      oliveOilVersion,
      {
        churnDate: '2026-08-02',
        asMade: {},
        stepChanges: {},
        outOfMachineTempC: -6,
        churnDurationMinutes: 30,
        exitConsistency: null,
        airiness: null,
        atDraw: null,
        atTheMachine: null,
        ingredientNotes: null,
        nextTimeNote: null,
        ...churn,
      },
      {
        tastedDate: null,
        temperingMinutes: null,
        tastingTempC: -12,
        marks: {},
        note: null,
        defects: null,
        declaredDefects: null,
        meltTestG: 3,
        meltStyle: null,
        fromFreezer: null,
        ...tasting,
      },
      { id: 'reading-case', now: '2026-08-04T09:00:00.000Z', catalog: SEED_CATALOG },
    );
  }

  // What the reading says, in the order it says it: the Batch and Tasting
  // fold heads, cell labels, group labels, and the hand's notes.
  function readingOrder(batch) {
    const markup = renderBatchRow({ openBatch: batch, batches: [batch], mode: 'reading' });
    const tokens = [];
    const re =
      /(fold-row__head|batch-row__cell-label|batch-row__group-label(?: batch-row__group-label--cue)?|batch-row__note app-hand|app-hand tasting-reading__note|tasting-reading__problems)">([^<]*)/g;
    for (const match of markup.matchAll(re)) tokens.push(match[2]);
    return { tokens, markup };
  }

  it('r1: Nothing to note in both groups, no notes: the churn figures, At draw, the four conditions in one row, From freezer, then Next time', () => {
    const batch = readingBatch({ churn: { atDraw: 'Nothing to note' }, tasting: { fromFreezer: 'Nothing to note' } });
    const { tokens, markup } = readingOrder(batch);
    expect(tokens).toEqual([
      'Batch', 'Out of machine', 'Duration', 'At draw', 'Tasting', 'Tempering', 'Temperature', 'Melt test', 'Melt style', 'From freezer', 'Next time',
    ]);
    // The four conditions stand in one row when no note is written.
    expect(markup.split('tasting-reading__conditions').length - 1).toBe(1);
    expect(markup).toMatch(/batch-row__cell-label">At draw<\/span><span class="batch-row__cell-value">Nothing to note</);
    expect(markup).toMatch(/batch-row__cell-label">From freezer<\/span><span class="batch-row__cell-value">Nothing to note</);
    expect(markup).not.toContain('not measured</span></div><div class="batch-row__cell"><span class="batch-row__cell-label">Exit');
  });

  it('r2: Not evaluated in both groups: the same order, the same one word each', () => {
    const batch = readingBatch({ churn: { atDraw: 'Not evaluated' }, tasting: { fromFreezer: 'Not evaluated' } });
    const { tokens, markup } = readingOrder(batch);
    expect(tokens).toEqual([
      'Batch', 'Out of machine', 'Duration', 'At draw', 'Tasting', 'Tempering', 'Temperature', 'Melt test', 'Melt style', 'From freezer', 'Next time',
    ]);
    expect(markup).toMatch(/batch-row__cell-label">At draw<\/span><span class="batch-row__cell-value">Not evaluated</);
    expect(markup).toMatch(/batch-row__cell-label">From freezer<\/span><span class="batch-row__cell-value">Not evaluated</);
  });

  it('r3: a pick in each group, notes written: the two notes before At draw; the tasting note between the conditions and the melt fields; From freezer last in the fold; Next time after it', () => {
    const batch = readingBatch({
      churn: { atDraw: 'Nothing to note', atTheMachine: NOTE_AT_MACHINE, ingredientNotes: NOTE_INGREDIENTS },
      tasting: { fromFreezer: 'Not evaluated', note: NOTE_TASTING },
    });
    const { tokens, markup } = readingOrder(batch);
    expect(tokens).toEqual([
      'Batch', 'Out of machine', 'Duration', NOTE_AT_MACHINE, NOTE_INGREDIENTS, 'At draw',
      'Tasting', 'Tempering', 'Temperature', NOTE_TASTING, 'Melt test', 'Melt style', 'From freezer', 'Next time',
    ]);
    // With a note the conditions split in two rows around it.
    expect(markup.split('tasting-reading__conditions').length - 1).toBe(2);
  });

  it('r4: notes written, no pick, marks in the tasting: Exit consistency and Airiness after the notes; the scales and problems after the melt fields; Next time outside the fold', () => {
    const batch = readingBatch({
      churn: { atTheMachine: NOTE_AT_MACHINE, ingredientNotes: NOTE_INGREDIENTS },
      tasting: { note: NOTE_TASTING, marks: { sweetness: 4, oil: 4 }, declaredDefects: ['Bitter'] },
    });
    const { tokens, markup } = readingOrder(batch);
    expect(tokens).toEqual([
      'Batch', 'Out of machine', 'Duration', NOTE_AT_MACHINE, NOTE_INGREDIENTS, 'Exit consistency', 'Airiness',
      'Tasting', 'Tempering', 'Temperature', NOTE_TASTING, 'Melt test', 'Melt style',
      'Every recipe', 'Sweetness', 'This recipe only', 'Oil', 'Any problems?', 'This recipe only', 'Bitter', 'Next time',
    ]);
    expect(markup).not.toContain('At draw');
    expect(markup).not.toContain('From freezer');
    expect(markup).not.toContain('mo-lead');
  });

  it('r5: marks only, no note written: the fields alone in the same order; Airiness, which nobody marked, still reads not measured', () => {
    const batch = readingBatch({ churn: { exitConsistency: 'Wet, soupy' }, tasting: { marks: { hardness: 4 } } });
    const { tokens, markup } = readingOrder(batch);
    expect(tokens).toEqual([
      'Batch', 'Out of machine', 'Duration', 'Exit consistency', 'Airiness',
      'Tasting', 'Tempering', 'Temperature', 'Melt test', 'Melt style', 'Every recipe', 'Hardness', 'Next time',
    ]);
    expect(markup.split('tasting-reading__conditions').length - 1).toBe(1);
    expect(markup).toMatch(/>Airiness<\/span><span class="batch-row__unit batch-row__unit--absent">not measured</);
    expect(markup).toMatch(/Exit consistency<\/span><span class="batch-row__cell-value">Wet, soupy</);
  });

  it('keeps Next time outside the Tasting fold, so it stays when Tasting is hidden (D14)', () => {
    const batch = readingBatch({ churn: { atDraw: 'Nothing to note' }, tasting: { fromFreezer: 'Nothing to note' } });
    const { markup } = readingOrder(batch);
    const foldStart = markup.indexOf('id="fold-tasting"');
    const foldEnd = markup.indexOf('</section>', foldStart);
    expect(foldStart).toBeGreaterThan(-1);
    expect(markup.indexOf('Next time')).toBeGreaterThan(foldEnd);
  });

  it('never reads a word beside the marks it stands in for: a stored word shows no fields, and the fields show no word (T-04-14)', () => {
    const word = readingOrder(readingBatch({ churn: { atDraw: 'Not evaluated' }, tasting: { fromFreezer: 'Not evaluated', marks: { hardness: 4 } } })).markup;
    // A pick stored beside a mark is dropped by the domain, so the marks read.
    expect(word).not.toContain('>From freezer<');
    expect(word).toContain('Hardness');
  });
});

describe('BatchRow — a new record pen reads its scales and Every recipe chips from the catalog it is handed (D-01, D-02)', () => {
  // A copy of the seed catalog, never the shared one: the cases below change
  // the copy only, and the last case checks SEED_CATALOG is as it was.
  function catalogWith(change) {
    const catalog = structuredClone(SEED_CATALOG);
    change(catalog);
    return catalog;
  }

  const RENAMED = [
    { name: 'Firmness', low: 'loose', high: 'firm' },
    { name: 'Scooping', low: 'flaky', high: 'sticky' },
    { name: 'Silkiness', low: 'rough', high: 'silky' },
    { name: 'Sugar', low: 'bland', high: 'sugary' },
  ];
  const renamedCatalog = catalogWith((catalog) => {
    catalog.scales.filter((row) => row.group === 'core').forEach((row, index) => Object.assign(row, RENAMED[index]));
  });
  const SEED_CORE_NAMES = ['Hardness', 'Scoopability', 'Smoothness', 'Sweetness'];
  const nameAt = (markup, name) => markup.indexOf(`>${name}</span>`);

  it('draws a problem row the catalog holds beyond the four, as a chip in Every recipe', () => {
    const catalog = catalogWith((copy) => copy.problems.push({ id: 'watery', name: 'Watery', order: 5 }));
    const markup = renderBatchRow({ catalog, mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    expect(markup).toContain('aria-pressed="false" tabindex="0">Watery</button>');
    for (const label of ['Coarse, icy', 'Sandy, gritty', 'Gummy, elastic', 'Greasy film']) {
      expect(markup).toContain(`>${label}<`);
    }
    // Four core chips, the new one, and the recipe's own Bitter.
    expect(markup.match(/<button[^>]*aria-pressed="[^"]*"[^>]*>/g)).toHaveLength(6);
  });

  it("draws the catalog's core scales in the pen, then the version's own declared two", () => {
    const markup = renderBatchRow({ catalog: renamedCatalog, mode: 'recording', draft: { ...emptyRecordDraft, tastingOpen: true } });
    for (const { name } of RENAMED) expect(markup).toContain(`>${name}</span>`);
    for (const name of SEED_CORE_NAMES) expect(markup).not.toContain(`>${name}</span>`);
    expect(markup).toContain('>Body</span>');
    expect(markup).toContain('>Oil</span>');
  });

  it.each([
    ['stacked list', true],
    ['desktop grid', false],
  ])("the %s shows all four renamed core scales and both declared scales, in the catalog's order", (_arrangement, below) => {
    const markup = renderToStaticMarkup(
      <AxesGrid axes={axesForVersion(oliveOilVersion, renamedCatalog)} marks={{}} below={below} onChangeMark={noop} onClearMark={noop} />,
    );
    const positions = RENAMED.map(({ name }) => nameAt(markup, name));
    for (const position of positions) expect(position).toBeGreaterThan(-1);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(nameAt(markup, 'Body')).toBeGreaterThan(-1);
    expect(nameAt(markup, 'Oil')).toBeGreaterThan(-1);
    for (const name of SEED_CORE_NAMES) expect(nameAt(markup, name)).toBe(-1);
  });

  it('leaves the shared SEED_CATALOG as it was', () => {
    expect(SEED_CATALOG).toEqual(SEED_CATALOG_BEFORE);
  });
});

// Phase 11 plan 12 (D-04): while an edit draft is kept on the version, either
// record act would close the edit window, so neither is drawn.
describe('BatchRow — recordingLocked (D-04)', () => {
  it('draws no Record batch in the no-batch state while locked, and draws it unlocked', () => {
    expect(renderBatchRow({ openPen: null, openBatch: null, batches: [], recordingLocked: true })).not.toContain('Record batch');
    expect(renderBatchRow({ openPen: null, openBatch: null, batches: [], recordingLocked: false })).toContain('Record batch');
  });

  it('draws no Record another while locked, keeps Correct, and draws it unlocked', () => {
    const props = { openPen: null, openBatch: augustSecondBatch, batches: [augustSecondBatch] };
    const locked = renderBatchRow({ ...props, recordingLocked: true });
    expect(locked).not.toContain('Record another');
    expect(locked).toContain('>Correct<');
    expect(renderBatchRow(props)).toContain('Record another');
  });
});

// Phase 12 (TASTE-04; D-01, D-02, D-03; sketch 015 CONTRACT sections 1 and 2): a
// recipe's own Low to high scale names only its ends on the pen and reads back in
// its kind. The kind branch lives in domain/axes.js; these pin what the pen and
// the reading draw from it.
const BODY_SCALE = { key: 'body', name: 'Body', low: 'thin', high: 'heavy', kind: 'goldilocks', group: 'declared' };
const COFFEE_SCALE = { key: 'coffee', name: 'Coffee flavour', low: 'faint', high: 'strong', kind: 'magnitude', group: 'declared' };
const ROAST_SCALE = { key: 'roast', name: 'Roast', low: 'light', high: 'dark', kind: 'magnitude', group: 'declared' };

// One drawn scale per entry, keyed by its name: the markup from its box to the next.
function scalesIn(markup) {
  const chunks = markup.split('<div class="axis-mark axis-mark--').slice(1);
  return Object.fromEntries(
    chunks.map((chunk) => [chunk.match(/class="axis-mark__name">([^<]*)</)[1], chunk]),
  );
}

const stopNames = (chunk) => [...chunk.matchAll(/<input\b[^>]*aria-label="([^"]*)"/g)].map((match) => match[1]);
const anchorsOf = (chunk) =>
  [...chunk.match(/<div class="axis-mark__anchors" aria-hidden="true">(.*?)<\/div>/)[1].matchAll(/<span>([^<]*)<\/span>/g)].map(
    (match) => match[1],
  );
const scaleOrder = (markup) => [...markup.matchAll(/class="axis-mark__name">([^<]*)</g)].map((match) => match[1]);

function gridFor(version, below) {
  return renderToStaticMarkup(
    <AxesGrid axes={axesForVersion(version, SEED_CATALOG)} marks={{}} below={below} onChangeMark={noop} onClearMark={noop} />,
  );
}

describe('BatchRow — a Low to high scale on the record pen names only its ends (TASTE-04, D-01)', () => {
  const mixed = { ...oliveOilVersion, declaredAxes: [BODY_SCALE, COFFEE_SCALE] };

  it.each([false, true])('a Right in the middle scale beside a Low to high one keeps its own words (stacked: %s)', (below) => {
    const scales = scalesIn(gridFor(mixed, below));
    expect(anchorsOf(scales.Body)).toEqual(['thin', 'right', 'heavy']);
    expect(stopNames(scales.Body)).toEqual(['1: thin', '2: leaning thin', '3: right', '4: leaning heavy', '5: heavy']);
    expect(anchorsOf(scales['Coffee flavour'])).toEqual(['faint', 'strong']);
    expect(stopNames(scales['Coffee flavour'])).toEqual(['1: faint', '2', '3', '4', '5: strong']);
  });

  it.each([false, true])('draws one This recipe only cue for the two own scales (stacked: %s)', (below) => {
    expect(gridFor(mixed, below).split('>This recipe only<').length - 1).toBe(1);
  });

  it('stacked, the four core scales come first and the own scales follow in their stored order', () => {
    expect(scaleOrder(gridFor(mixed, true))).toEqual([
      'Hardness',
      'Scoopability',
      'Smoothness',
      'Sweetness',
      'Body',
      'Coffee flavour',
    ]);
  });

  it('on the desktop pen the row-major order stays: two core scales, own scale 1, two core scales, own scale 2', () => {
    expect(scaleOrder(gridFor(mixed, false))).toEqual([
      'Hardness',
      'Scoopability',
      'Body',
      'Smoothness',
      'Sweetness',
      'Coffee flavour',
    ]);
  });

  it.each([false, true])('two Low to high scales each name stops 2, 3 and 4 by number, found inside their own group (stacked: %s)', (below) => {
    const markup = gridFor({ ...oliveOilVersion, declaredAxes: [COFFEE_SCALE, ROAST_SCALE] }, below);
    // Page-wide the bare name stands twice; inside each scale's own group, once.
    expect(markup.match(/aria-label="2"/g)).toHaveLength(2);
    const scales = scalesIn(markup);
    for (const name of ['Coffee flavour', 'Roast']) {
      expect(stopNames(scales[name]).filter((label) => label === '2')).toHaveLength(1);
      expect(stopNames(scales[name]).slice(1, 4)).toEqual(['2', '3', '4']);
    }
    expect(anchorsOf(scales.Roast)).toEqual(['light', 'dark']);
  });

  it('a recipe with no own scale draws no This recipe only cue on the pen', () => {
    const none = { ...oliveOilVersion, declaredAxes: [], declaredFlaws: [] };
    expect(penFor(none)).not.toContain('This recipe only');
  });

  it('a recipe with a Low to high scale and a problem of its own draws both cues, scales first', () => {    const markup = penFor({ ...oliveOilVersion, declaredAxes: [COFFEE_SCALE], declaredFlaws: ['Bitter'] });
    expect(markup.split('>This recipe only<').length - 1).toBe(2);
    expect(scaleCues(markup)).toHaveLength(1);
    expect(declaredChips(markup)).toEqual(['Bitter']);
  });

  it('a recorded batch draws its Low to high scale from its snapshot when the live version has changed kind', () => {
    const batch = createBatch({ ...oliveOilVersion, declaredAxes: [COFFEE_SCALE] }, { churnDate: '2026-10-01' }, null, {
      id: 'pen-kind-1',
      catalog: SEED_CATALOG,
      now: '2026-10-01T09:00:00.000Z',
    });
    const markup = renderBatchRow({
      version: { ...oliveOilVersion, declaredAxes: [{ ...COFFEE_SCALE, kind: 'goldilocks' }] },
      openBatch: batch,
      batches: [batch],
      openPen: 'amend',
      mode: 'recording',
      draft: { ...emptyRecordDraft, tastingOpen: true },
    });
    expect(stopNames(scalesIn(markup)['Coffee flavour'])).toEqual(['1: faint', '2', '3', '4', '5: strong']);
  });
});

describe('BatchRow — a marked Low to high scale reads back in its kind, from the batch snapshot (TASTE-04, D-02)', () => {
  const ownVersion = { ...oliveOilVersion, declaredAxes: [BODY_SCALE, COFFEE_SCALE], declaredFlaws: ['Bitter', 'Burnt taste'] };

  function batchMarked(marks, tastingExtra = {}) {
    return createBatch(ownVersion, { churnDate: '2026-10-01' }, { marks, ...tastingExtra }, {
      id: 'reading-kind-1',
      catalog: SEED_CATALOG,
      now: '2026-10-01T09:00:00.000Z',
    });
  }

  const readingOf = (batch, version = oliveOilVersion) => renderBatchRow({ version, openBatch: batch, batches: [batch], mode: 'reading' });
  const cellsOf = (markup) =>
    [...markup.matchAll(/<span class="batch-row__cell-label">([^<]*)<\/span><span class="batch-row__cell-value">([^<]*)<\/span>/g)].map(
      (match) => [match[1], match[2]],
    );

  it('says Body 4 as "heavy (4)" and Coffee flavour 2 as "2 of 5" under This recipe only', () => {
    const cells = cellsOf(readingOf(batchMarked({ body: 4, coffee: 2 })));
    expect(cells).toContainEqual(['Body', 'heavy (4)']);
    expect(cells).toContainEqual(['Coffee flavour', '2 of 5']);
  });

  it.each([
    [1, 'faint (1)'],
    [3, '3 of 5'],
    [4, '4 of 5'],
    [5, 'strong (5)'],
  ])('says Coffee flavour %i as "%s"', (stop, text) => {
    expect(cellsOf(readingOf(batchMarked({ coffee: stop })))).toEqual([['Coffee flavour', text]]);
  });

  it('says a Right in the middle scale as built: Body 3 "right (3)", Sweetness 4 "more (4)"', () => {
    const cells = cellsOf(readingOf(batchMarked({ body: 3, sweetness: 4 })));
    expect(cells).toContainEqual(['Body', 'right (3)']);
    expect(cells).toContainEqual(['Sweetness', 'more (4)']);
  });

  it('reads the snapshot, not the live version: a version that now calls the scale Right in the middle changes nothing', () => {
    const live = { ...ownVersion, declaredAxes: [BODY_SCALE, { ...COFFEE_SCALE, kind: 'goldilocks' }] };
    expect(cellsOf(readingOf(batchMarked({ coffee: 2 }), live))).toEqual([['Coffee flavour', '2 of 5']]);
  });

  it('lists the four core scales first and then the own scales in their stored order', () => {
    const cells = cellsOf(readingOf(batchMarked({ coffee: 2, body: 4, hardness: 1, sweetness: 5 })));
    expect(cells.map(([label]) => label)).toEqual(['Hardness', 'Sweetness', 'Body', 'Coffee flavour']);
  });

  it('shows only Every recipe when only core scales are marked', () => {
    const markup = readingOf(batchMarked({ hardness: 2 }));
    expect(markup).toContain('>Every recipe<');
    expect(markup).not.toContain('>This recipe only<');
  });

  it('shows This recipe only over the scales and over the problems only when each has something', () => {
    const scalesOnly = readingOf(batchMarked({ coffee: 2 }));
    expect(scalesOnly.split('>This recipe only<').length - 1).toBe(1);
    const both = readingOf(batchMarked({ coffee: 2 }, { declaredDefects: ['Bitter'] }));
    expect(both.split('>This recipe only<').length - 1).toBe(2);
  });

  it('reads a scale named with markup back as text', () => {
    const tricky = { ...COFFEE_SCALE, name: '<b>Coffee</b>', low: '<i>faint', high: 'strong</i>' };
    const batch = createBatch({ ...oliveOilVersion, declaredAxes: [tricky] }, { churnDate: '2026-10-01' }, { marks: { coffee: 1 } }, {
      id: 'reading-kind-2',
      catalog: SEED_CATALOG,
      now: '2026-10-01T09:00:00.000Z',
    });
    const markup = readingOf(batch);
    expect(markup).not.toMatch(/<b>Coffee|<i>faint/);
    expect(markup).toContain('&lt;i&gt;faint (1)');
  });
});
