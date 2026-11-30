// @vitest-environment jsdom
//
// Quick task 261002-wn0 (sketch 011 decision 30, Mark's answer 1,
// 2026-10-02): below 724, the recipe band's Record tasting opens the log's
// amend pen with the Tasting section already open, as if Add tasting had
// just been pressed, and never through Correct.
//
// A sibling jsdom file, for the same reason as BatchRow.signed.test.jsx:
// the behaviour is click, focus and the page's own state, which
// renderToStaticMarkup cannot show, and RecipePage.test.jsx must keep
// running with no window in scope. RecipePage is mounted whole, over an
// in-memory stand-in for the repository seam (the only path to the store),
// inside a MemoryRouter that carries the two Notebook paths.
//
// The last block pins that Time to draw temp. is gone from the stored churn
// object through every real save (sketch 010 D17; 04-03): the pen never drew
// it, and now the record holds no key for it either.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, Component } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route, useParams, useLocation } from 'react-router';

const store = vi.hoisted(() => ({ batches: [], saveBatch: null }));

vi.mock('../store/repository.js', async () => {
  const { oliveOilRecipe, oliveOilVersion } = await import('../data/olive-oil.js');
  store.saveBatch = vi.fn(async (record) => {
    const at = store.batches.findIndex((batch) => batch.id === record.id);
    if (at >= 0) store.batches[at] = record;
    else store.batches.push(record);
  });
  return {
    repository: {
      getVersion: async (id) => (id === oliveOilVersion.id ? oliveOilVersion : undefined),
      listVersions: async () => [oliveOilVersion],
      listBatchesForVersion: async () => store.batches.map((batch) => structuredClone(batch)),
      getAllBatches: async () => store.batches.map((batch) => structuredClone(batch)),
      getBatch: async (id) => store.batches.find((batch) => batch.id === id),
      getRecipe: async () => oliveOilRecipe,
      saveBatch: store.saveBatch,
      saveVersion: vi.fn(async () => {}),
      saveRecipe: vi.fn(async () => {}),
      getDraft: async () => undefined,
      saveDraft: vi.fn(async () => {}),
      deleteDraft: vi.fn(async () => {}),
      listDrafts: async () => [],
    },
  };
});

import { RecipePage } from './RecipePage.jsx';
import { CatalogFixture } from './catalog.fixtures.jsx';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { oliveOilVersion } from '../data/olive-oil.js';
import { augustSecondBatch } from '../data/batch-2026-08-02.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const RECIPE = oliveOilVersion.recipeId;
const VERSION = oliveOilVersion.id;
const VERSION_PATH = `/notebook/${RECIPE}/${VERSION}`;

// The seeded 2 Aug batch with its tasting taken off: it awaits tasting.
const awaiting = { ...structuredClone(augustSecondBatch), tasting: null };

let current = null;
let originalMatchMedia = null;
let pageStatus = null;
let locationNow = null;
let scrollIntoView = null;

// router.jsx keys RecipePage by its three route parameters, so a different
// batch address is a new page instance; this wrapper does the same.
function Keyed({ onPageStatus }) {
  const { recipeId, versionId, batchId } = useParams();
  return <RecipePage key={`${recipeId}::${versionId}::${batchId ?? ''}`} onPageStatus={onPageStatus} />;
}

function Where() {
  locationNow = useLocation();
  return null;
}

// A fixed coarse window, 393 wide unless a test names another width: below
// 724, a coarse pointer. jsdom has no
// Element.scrollIntoView, which the band's focus return calls (Playwright
// WebKit's focus() alone left the band 2.7 screens off; see VersionRow.jsx),
// so this file stubs it and reads the calls.
//
// The window can be resized while a pen is open (bug-p12-focus-lost-across-724):
// resizeTo fires the change listeners the width hooks registered, and each
// returned object's matches reads the current width.
let viewportWidth = 393;
let mediaListeners = [];

function matchesAt(query, width) {
  const max = query.match(/max-width:\s*([\d.]+)px/);
  const min = query.match(/min-width:\s*([\d.]+)px/);
  if (max) return width <= Number(max[1]);
  if (min) return width >= Number(min[1]);
  return query.includes('pointer: coarse');
}

function installMatchMedia(width = 393) {
  scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  originalMatchMedia = window.matchMedia;
  viewportWidth = width;
  mediaListeners = [];
  window.matchMedia = (query) => ({
    get matches() {
      return matchesAt(query, viewportWidth);
    },
    media: query,
    addEventListener(type, listener) {
      mediaListeners.push({ query, listener });
    },
    removeEventListener(type, listener) {
      mediaListeners = mediaListeners.filter((entry) => entry.listener !== listener);
    },
  });
}

async function resizeTo(width) {
  viewportWidth = width;
  await act(async () => {
    for (const { query, listener } of [...mediaListeners]) listener({ matches: matchesAt(query, width) });
  });
  await flush(() => false);
}

async function flush(until) {
  for (let i = 0; i < 40; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await Promise.resolve();
    });
    if (until()) return;
  }
}

async function mountAt(path, batches, catalog = SEED_CATALOG) {
  store.batches = batches.map((batch) => structuredClone(batch));
  store.saveBatch.mockClear();
  pageStatus = vi.fn();
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  await act(async () => {
    root.render(
      <CatalogFixture catalog={catalog}>
        <MemoryRouter initialEntries={[path]}>
          <Where />
          <Routes>
            <Route path="/notebook/:recipeId/:versionId" element={<Keyed onPageStatus={pageStatus} />} />
            <Route path="/notebook/:recipeId/:versionId/batch/:batchId" element={<Keyed onPageStatus={pageStatus} />} />
          </Routes>
        </MemoryRouter>
      </CatalogFixture>,
    );
  });
  await flush(() => band() !== null);
  return container;
}

function band() {
  return current.container.querySelector('.notebook-version__acts .notebook-action');
}

function buttonByText(scope, text) {
  return [...scope.querySelectorAll('button')].find((button) => button.textContent.trim() === text) ?? null;
}

function pen() {
  return current.container.querySelector('.batch-margin--pen');
}

function tastedInput() {
  const label = [...pen().querySelectorAll('label')].find(
    (candidate) => candidate.querySelector('.pen-caption')?.textContent === 'Tasted',
  );
  return label?.querySelector('input') ?? null;
}

// 261129-ttm: the first focusable control of the first scale the pen's
// Tasting section renders.
function firstScaleControl() {
  return pen()
    ?.querySelector('section[aria-label="Tasting"] .axis-mark')
    ?.querySelector('button, input') ?? null;
}

// Focus landed on the first scale's first stop, and the Tasted date was
// neither focused nor filled.
function expectLandedOnFirstScale() {
  const first = firstScaleControl();
  expect(first).not.toBeNull();
  expect(document.activeElement).toBe(first);
  expect(first.name).toBe('axis-hardness');
  expect(first.value).toBe('1');
  expect(tastedInput().value).toBe('');
  expect(document.activeElement).not.toBe(tastedInput());
}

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

async function pressEscape() {
  await act(async () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  });
}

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
});

describe('Record tasting opens the amend pen on Add tasting (261002-wn0)', () => {
  it('T1: opens the pen on the batch awaiting tasting, Tasting open, focus on the first scale, no Correct anywhere', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [awaiting]);
    expect(band().textContent).toBe('Record tasting');

    await click(band());

    expect(pen()).not.toBeNull();
    expect([...pen().querySelectorAll('h2')].some((h2) => h2.textContent === 'Tasting')).toBe(true);
    expect(tastedInput()).not.toBeNull();
    expectLandedOnFirstScale();
    expect(current.container.querySelector('.batch-row__correct')).toBeNull();
    expect(current.container.querySelector('.save-ceremony__add-tasting')).toBeNull();
    const batchRow = current.container.querySelector('.batch-row');
    const ownTexts = [...batchRow.querySelectorAll('*')].map((el) =>
      [...el.childNodes].filter((node) => node.nodeType === 3).map((node) => node.textContent).join('').trim(),
    );
    expect(ownTexts).not.toContain('Correct');
    expect(current.container.querySelector('.batch-row__date').textContent).toBe('churned 2 Aug 2026');
    expect(pen().querySelector('[aria-label^="Time to draw temp"]')).toBeNull();
    expect(pen().textContent).not.toContain('Time to draw temp.');
  });

  it('T2: Cancel closes the pen, writes nothing and returns focus to the band', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [awaiting]);
    await click(band());

    await click(buttonByText(pen(), 'Cancel'));

    expect(pen()).toBeNull();
    expect(store.saveBatch).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(band());
    expect(scrollIntoView.mock.contexts).toContain(band());
    expect(band().textContent).toBe('Record tasting');
  });

  it('T3: Escape closes an untouched pen onto the band, and does nothing once the maker has typed', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [awaiting]);
    await click(band());

    await pressEscape();
    expect(pen()).toBeNull();
    expect(document.activeElement).toBe(band());

    await click(band());
    await setValue(pen().querySelector('textarea[aria-label="How did it turn out?"]'), 'Soft');
    await pressEscape();
    expect(pen()).not.toBeNull();
  });

  it('T4: Save writes the tasting to that batch through the amend save and lands on the Batch heading', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [awaiting]);
    await click(band());
    await setValue(pen().querySelector('textarea[aria-label="How did it turn out?"]'), 'Soft, not greasy.');
    await setValue(pen().querySelector('textarea[aria-label^="Tempering"]'), '10');

    await click(buttonByText(pen(), 'Save batch'));
    await flush(() => pen() === null);

    expect(store.saveBatch).toHaveBeenCalledTimes(1);
    const saved = store.saveBatch.mock.calls[0][0];
    expect(saved.id).toBe(awaiting.id);
    expect(saved.tasting.note).toBe('Soft, not greasy.');
    expect(saved.tasting.temperingMinutes).toBe(10);
    expect(saved.tasting.tastedDate).toBeNull();
    expect(saved.churn.churnDate).toBe('2026-08-02');
    expect(saved.churn).not.toHaveProperty('timeToDrawTempMinutes');
    expect(pageStatus).toHaveBeenCalled();
    expect(pageStatus.mock.calls.some(([message]) => typeof message === 'string' && message === 'Batch saved.')).toBe(true);
    expect(pen()).toBeNull();
    expect(document.activeElement).toBe(current.container.querySelector('h2#batch'));
    expect(band().textContent).toBe('Record another');
  });

  // A guard, not a RED: Correct's own path is unchanged by this task, so
  // this passes before and after.
  it('T5: Correct still opens the pen with Tasting closed and Add tasting offered, and Cancel returns to Correct', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [awaiting]);

    const correct = current.container.querySelector('.batch-row__correct');
    await click(correct);

    expect([...pen().querySelectorAll('h2')].some((h2) => h2.textContent === 'Tasting')).toBe(false);
    expect(pen().querySelector('.save-ceremony__add-tasting')).not.toBeNull();
    expect(document.activeElement).toBe(pen().querySelector('input[type="date"]'));

    await click(buttonByText(pen(), 'Cancel'));
    expect(pen()).toBeNull();
    expect(document.activeElement).toBe(current.container.querySelector('.batch-row__correct'));
  });

  it('T7: the pen\'s Add tasting lands focus on the first scale, not the Tasted date', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [awaiting]);
    await click(current.container.querySelector('.batch-row__correct'));
    await click(pen().querySelector('.save-ceremony__add-tasting'));

    expect(tastedInput()).not.toBeNull();
    expectLandedOnFirstScale();
  });

  // The band names the version's latest batch; a batch list row links to an
  // older batch's own address, where the log shows that older batch. Opening
  // in place there would show one batch's head and save onto another
  // (T-wn0-01), so the band moves to the awaiting batch's own address.
  it('T6: on an older batch\'s address, Record tasting moves to the awaiting batch and opens the pen there', async () => {
    installMatchMedia();
    const newer = {
      ...structuredClone(augustSecondBatch),
      id: 'newer-batch',
      recordedAt: '2026-08-09T10:00:00.000Z',
      churn: { ...augustSecondBatch.churn, churnDate: '2026-08-09' },
      tasting: null,
    };
    const olderPath = `${VERSION_PATH}/batch/${augustSecondBatch.id}`;
    await mountAt(olderPath, [augustSecondBatch, newer]);
    expect(current.container.querySelector('.batch-row__head .fold-row__count').textContent).toBe('churned 2 Aug 2026');
    expect(band().textContent).toBe('Record tasting');

    await click(band());
    await flush(() => pen() !== null);

    expect(locationNow.pathname).toBe(`${VERSION_PATH}/batch/newer-batch`);
    expect(pen()).not.toBeNull();
    expect(current.container.querySelector('.batch-row__date').textContent).toBe('churned 9 Aug 2026');
    expect(tastedInput()).not.toBeNull();
    expectLandedOnFirstScale();
    expect(locationNow.state).toBeNull();

    await click(buttonByText(pen(), 'Cancel'));
    expect(pen()).toBeNull();
    expect(document.activeElement).toBe(band());

    // Back or a reload lands on the same history entry: it carries no state,
    // so no pen opens.
    const entry = { pathname: locationNow.pathname, state: locationNow.state };
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    await mountAt(entry, [augustSecondBatch, newer]);
    expect(pen()).toBeNull();
  });
});

// bug-tasting-refused-when-churn-date-unknown, Mark's answer 2026-11-29 on
// decide-churn-date-on-a-saved-batch-without-one ("Do not ask on a saved batch
// that has no date"): a batch saved with no churn date takes a correction or a
// tasting without one. A new batch, and a batch that has a date, still need it.
describe('decide-churn-date-on-a-saved-batch-without-one', () => {
  const undated = {
    ...structuredClone(augustSecondBatch),
    tasting: null,
    churn: { ...structuredClone(augustSecondBatch.churn), churnDate: null },
  };
  const dateInput = () => pen().querySelector('input[type="date"]');

  it('U1: Record tasting on a batch with no date saves the tasting and keeps the date null', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [undated]);
    expect(band().textContent).toBe('Record tasting');
    expect(current.container.querySelector('.batch-row__head .fold-row__count').textContent).toBe('churned date unknown');

    await click(band());
    await setValue(pen().querySelector('textarea[aria-label="How did it turn out?"]'), 'Soft, not greasy.');
    await setValue(pen().querySelector('textarea[aria-label^="Tempering"]'), '10');
    await click(buttonByText(pen(), 'Save batch'));
    await flush(() => pen() === null);

    expect(store.saveBatch).toHaveBeenCalledTimes(1);
    const saved = store.saveBatch.mock.calls[0][0];
    expect(saved.id).toBe(undated.id);
    expect(saved.churn.churnDate).toBe(null);
    expect(saved.tasting.note).toBe('Soft, not greasy.');
    expect(pageStatus.mock.calls.some(([message]) => message === 'Batch saved.')).toBe(true);
    expect(current.container.querySelector('#field-error-churnDate')).toBeNull();
    expect(current.container.querySelector('.batch-row__head .fold-row__count').textContent).toBe('churned date unknown');
  });

  it('U2: Correct on a batch with no date saves a changed measurement and keeps the date null', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [undated]);
    await click(current.container.querySelector('.batch-row__correct'));
    await setValue(pen().querySelector('input[aria-label="Out of machine, degrees Celsius"]'), '-6');
    await click(buttonByText(pen(), 'Save batch'));
    await flush(() => pen() === null);

    expect(store.saveBatch).toHaveBeenCalledTimes(1);
    const saved = store.saveBatch.mock.calls[0][0];
    expect(saved.churn.churnDate).toBe(null);
    expect(saved.churn.outOfMachineTempC).toBe(-6);
  });

  it('U5: the Churned field asks for nothing on a batch with no date, and still says Required on a dated batch and a new one', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [undated]);
    await click(band());
    expect(dateInput().required).toBe(false);
    expect(dateInput().hasAttribute('aria-required')).toBe(false);
    expect(pen().querySelector('.field-requirement')).toBeNull();

    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    await mountAt(VERSION_PATH, [awaiting]);
    await click(current.container.querySelector('.batch-row__correct'));
    expect(dateInput().required).toBe(true);
    expect(dateInput().getAttribute('aria-required')).toBe('true');
    expect(pen().querySelector('.field-requirement').textContent).toBe('Required');

    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    await mountAt(VERSION_PATH, [augustSecondBatch]);
    await click(band());
    expect(pen().querySelector('.field-requirement').textContent).toBe('Required');
  });

  // Guard: a batch that has a date cannot have it cleared.
  it('U3: Correct on a dated batch, with its date emptied, writes nothing and asks for the date', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [awaiting]);
    await click(current.container.querySelector('.batch-row__correct'));
    await setValue(dateInput(), '');
    await click(buttonByText(pen(), 'Save batch'));
    await flush(() => false);

    expect(store.saveBatch).not.toHaveBeenCalled();
    expect(pen()).not.toBeNull();
    expect(current.container.querySelector('#field-error-churnDate').textContent).toBe('Enter the date you churned.');
  });

  // Guard: a new batch still needs its date (03.3.1 D-05).
  it('U4: Record another with the date empty writes nothing and asks for the date', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [augustSecondBatch]);
    expect(band().textContent).toBe('Record another');
    await click(band());
    await click(buttonByText(pen(), 'Save batch'));
    await flush(() => false);

    expect(store.saveBatch).not.toHaveBeenCalled();
    expect(current.container.querySelector('#field-error-churnDate').textContent).toBe('Enter the date you churned.');
  });
});

// bug-phone-record-cancel-focus-wrong-opener (Mark's answer: Cancel returns
// focus to the button that opened the pen). Below 724 the band's Record
// another and Record batch open the same new-record pen as the log's own
// button; closing it returns focus to whichever of the two was pressed. On an
// address naming no batch of the version the log draws no record button, so
// the band's is the only opener there.
describe('Cancel on a new record returns focus to the button that opened it', () => {
  function logRecordButton() {
    return buttonByText(current.container.querySelector('.notebook-log'), 'Record another')
      ?? buttonByText(current.container.querySelector('.notebook-log'), 'Record batch');
  }

  it('O1: the band\'s Record another, then Cancel or Escape, returns to the band', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [augustSecondBatch]);
    expect(band().textContent).toBe('Record another');
    expect(logRecordButton()).not.toBeNull();

    await click(band());
    expect(pen()).not.toBeNull();
    await click(buttonByText(pen(), 'Cancel'));

    expect(pen()).toBeNull();
    expect(document.activeElement).toBe(band());
    expect(scrollIntoView.mock.contexts).toContain(band());

    await click(band());
    await pressEscape();
    expect(pen()).toBeNull();
    expect(document.activeElement).toBe(band());
  });

  it('O2: the band\'s Record batch, on a version with no batch, returns to the band', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, []);
    expect(band().textContent).toBe('Record batch');
    expect(logRecordButton()).not.toBeNull();

    await click(band());
    await click(buttonByText(pen(), 'Cancel'));

    expect(document.activeElement).toBe(band());
  });

  it('O3: on an address naming no batch of the version, the band\'s Record another returns to the band', async () => {
    installMatchMedia();
    await mountAt(`${VERSION_PATH}/batch/no-such-batch`, [augustSecondBatch]);
    expect(current.container.querySelector('.notebook-log').textContent).toContain('No batch of this version has that address.');
    expect(logRecordButton()).toBeNull();
    expect(band().textContent).toBe('Record another');

    await click(band());
    await click(buttonByText(pen(), 'Cancel'));

    expect(document.activeElement).toBe(band());
  });

  // Guards: the log's own openers already return to themselves.
  it('O4: below 724, the log\'s Record another and Record batch return to the log\'s button', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [augustSecondBatch]);
    await click(logRecordButton());
    await click(buttonByText(pen(), 'Cancel'));
    expect(document.activeElement).toBe(logRecordButton());
    expect(document.activeElement.textContent).toBe('Record another');

    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    await mountAt(VERSION_PATH, []);
    await click(logRecordButton());
    await click(buttonByText(pen(), 'Cancel'));
    expect(document.activeElement).toBe(logRecordButton());
    expect(document.activeElement.textContent).toBe('Record batch');
  });

  it('O5: at 1366 the band draws no record act, and the log\'s Record another returns to itself', async () => {
    installMatchMedia(1366);
    await mountAt(VERSION_PATH, [augustSecondBatch]);
    const bandWords = [...current.container.querySelectorAll('.notebook-version__acts button')].map((button) => button.textContent.trim());
    expect(bandWords).not.toContain('Record another');

    await click(logRecordButton());
    await click(buttonByText(pen(), 'Cancel'));
    expect(document.activeElement).toBe(logRecordButton());
  });
});

// bug-p12-focus-lost-across-724 (state machine audit 2026-11-22, items 2 and
// 17). Below 724 the band's record act opens the pen and takes focus back at
// Cancel. From 724 up the band draws no record act, so a pen the band opened
// and a window then widened (or Home's Record tasting at a desk width) left
// focus on the page body. The log's own opener for the same pen takes it then.
describe('Cancel after the window crosses 724 returns focus to a control drawn at that width (bug-p12-focus-lost-across-724)', () => {
  const log = () => current.container.querySelector('.notebook-log');
  const awaitingPath = { pathname: `${VERSION_PATH}/batch/${awaiting.id}`, state: { startTasting: true } };

  it('W1: the band\'s Record batch below 724, the window widened, Cancel returns to the log\'s Record batch', async () => {
    installMatchMedia(393);
    await mountAt(VERSION_PATH, []);
    expect(band().textContent).toBe('Record batch');
    await click(band());
    expect(pen()).not.toBeNull();

    await resizeTo(1366);
    expect(pen()).not.toBeNull();
    await click(buttonByText(pen(), 'Cancel'));

    expect(pen()).toBeNull();
    expect(document.activeElement).toBe(buttonByText(log(), 'Record batch'));
    expect(document.activeElement).not.toBe(document.body);
  });

  it('W2: the band\'s Record another below 724, the window widened, Escape on the untouched pen returns to the log\'s Record another', async () => {
    installMatchMedia(393);
    await mountAt(VERSION_PATH, [augustSecondBatch]);
    expect(band().textContent).toBe('Record another');
    await click(band());
    await resizeTo(1366);

    await pressEscape();

    expect(pen()).toBeNull();
    expect(document.activeElement).toBe(buttonByText(log(), 'Record another'));
  });

  it('W3: the band\'s Record tasting below 724, the window widened, Cancel returns to Correct', async () => {
    installMatchMedia(393);
    await mountAt(VERSION_PATH, [awaiting]);
    expect(band().textContent).toBe('Record tasting');
    await click(band());
    expectLandedOnFirstScale();

    await resizeTo(1366);
    await click(buttonByText(pen(), 'Cancel'));

    expect(pen()).toBeNull();
    expect(document.activeElement).toBe(current.container.querySelector('.batch-row__correct'));
  });

  it('W4: Home\'s Record tasting at a desk width opens the tasting pen, and Cancel returns to Correct', async () => {
    installMatchMedia(1366);
    await mountAt(awaitingPath, [awaiting]);
    await flush(() => pen() !== null);
    expect(pen()).not.toBeNull();
    expectLandedOnFirstScale();

    await click(buttonByText(pen(), 'Cancel'));

    expect(pen()).toBeNull();
    expect(document.activeElement).toBe(current.container.querySelector('.batch-row__correct'));
  });

  // Guards: as built, passing before and after the fix.
  it('G1: widened and narrowed again before Cancel, focus still returns to the band and scrolls it into view', async () => {
    installMatchMedia(393);
    await mountAt(VERSION_PATH, [awaiting]);
    await click(band());

    await resizeTo(1366);
    await resizeTo(393);
    await click(buttonByText(pen(), 'Cancel'));

    expect(pen()).toBeNull();
    expect(document.activeElement).toBe(band());
    expect(scrollIntoView.mock.contexts).toContain(band());
  });

  it('G2: Home\'s Record tasting at a desk width, then Save, still lands on the Batch heading', async () => {
    installMatchMedia(1366);
    await mountAt(awaitingPath, [awaiting]);
    await flush(() => pen() !== null);
    await setValue(pen().querySelector('textarea[aria-label="How did it turn out?"]'), 'Soft, not greasy.');
    await setValue(pen().querySelector('textarea[aria-label^="Tempering"]'), '10');

    await click(buttonByText(pen(), 'Save batch'));
    await flush(() => pen() === null);

    expect(store.saveBatch).toHaveBeenCalledTimes(1);
    expect(pen()).toBeNull();
    expect(document.activeElement).toBe(current.container.querySelector('h2#batch'));
  });
});

describe('no Time to draw temp. in any churn object the real save writes (sketch 010 D17; 04-03)', () => {
  const FIELD_INPUT = '[aria-label^="Time to draw temp"]';

  it('Correct of the seeded 2 Aug batch saves a Next time note and a churn object with no draw-temperature key; the pen never drew the field', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [augustSecondBatch]);
    await click(current.container.querySelector('.batch-row__correct'));
    expect(pen().querySelector(FIELD_INPUT)).toBeNull();

    await setValue(pen().querySelector('textarea[aria-label="Next time"]'), 'Less oil');
    await click(buttonByText(pen(), 'Save batch'));
    await flush(() => pen() === null);

    expect(store.saveBatch).toHaveBeenCalledTimes(1);
    const saved = store.saveBatch.mock.calls[0][0];
    expect(saved.id).toBe(augustSecondBatch.id);
    expect(saved.churn).not.toHaveProperty('timeToDrawTempMinutes');
    expect(saved.churn.nextTimeNote).toBe('Less oil');
    expect(pen()).toBeNull();
  });

  it('Correct on a record still holding an old draw-temperature value saves with no field error and drops the key', async () => {
    installMatchMedia();
    const stored = structuredClone(augustSecondBatch);
    stored.churn.timeToDrawTempMinutes = -5;
    await mountAt(VERSION_PATH, [stored]);
    await click(current.container.querySelector('.batch-row__correct'));

    await click(buttonByText(pen(), 'Save batch'));
    await flush(() => pen() === null);

    expect(pen()).toBeNull();
    expect(current.container.querySelector('.field-error')).toBeNull();
    expect(store.saveBatch).toHaveBeenCalledTimes(1);
    expect(store.saveBatch.mock.calls[0][0].churn).not.toHaveProperty('timeToDrawTempMinutes');
    expect(pageStatus.mock.calls.some(([message]) => message === 'Batch saved.')).toBe(true);
  });

  it('Record another writes a new batch with no draw-temperature key', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [augustSecondBatch]);
    await click(current.container.querySelector('.batch-row__record'));
    expect(pen().querySelector(FIELD_INPUT)).toBeNull();

    await setValue(pen().querySelector('input[type="date"]'), '2026-10-10');
    await click(buttonByText(pen(), 'Save batch'));
    await flush(() => store.saveBatch.mock.calls.length > 0);

    expect(store.saveBatch).toHaveBeenCalledTimes(1);
    const saved = store.saveBatch.mock.calls[0][0];
    expect(saved.id).not.toBe(augustSecondBatch.id);
    expect(saved.churn.churnDate).toBe('2026-10-10');
    expect(saved.churn).not.toHaveProperty('timeToDrawTempMinutes');
    expect(saved.churn).toHaveProperty('atDraw', null);
  });
});

describe('At draw through the real pen and the real save (sketch 010 D6 to D10; 04-05)', () => {
  const atDraw = () => pen().querySelector('[data-mo="atdraw"]');
  const radioFor = (group, word) => [...group.querySelectorAll('input[type="radio"]')].find((input) => input.value === word);
  const groupLabelled = (label) => pen().querySelector(`[role="radiogroup"][aria-label="${label}"]`);

  async function openRecordAnother() {
    installMatchMedia();
    await mountAt(VERSION_PATH, [augustSecondBatch]);
    await click(current.container.querySelector('.batch-row__record'));
    await setValue(pen().querySelector('input[type="date"]'), '2026-10-10');
  }

  it('a tap on Nothing to note hides Exit consistency and Airiness and shows Clear; Clear brings them back blank', async () => {
    await openRecordAnother();
    expect(groupLabelled('Exit consistency')).not.toBeNull();

    await click(radioFor(atDraw(), 'Nothing to note'));
    expect(radioFor(atDraw(), 'Nothing to note').checked).toBe(true);
    expect(groupLabelled('Exit consistency')).toBeNull();
    expect(groupLabelled('Airiness (estimated)')).toBeNull();
    const clear = buttonByText(atDraw(), 'Clear');
    expect(clear).not.toBeNull();

    await click(clear);
    expect(radioFor(atDraw(), 'Nothing to note').checked).toBe(false);
    expect(buttonByText(atDraw(), 'Clear')).toBeNull();
    const exit = groupLabelled('Exit consistency');
    expect(exit).not.toBeNull();
    expect([...exit.querySelectorAll('input[type="radio"]')].some((input) => input.checked)).toBe(false);
  });

  it('the other option moves the pick, and tapping the picked option again changes nothing', async () => {
    await openRecordAnother();
    await click(radioFor(atDraw(), 'Nothing to note'));
    await click(radioFor(atDraw(), 'Not evaluated'));
    expect(radioFor(atDraw(), 'Not evaluated').checked).toBe(true);
    expect(radioFor(atDraw(), 'Nothing to note').checked).toBe(false);
    await click(radioFor(atDraw(), 'Not evaluated'));
    expect(radioFor(atDraw(), 'Not evaluated').checked).toBe(true);
  });

  it('a mark in Exit consistency turns both options off with the reason; clearing it turns them back on, blank', async () => {
    await openRecordAnother();
    const exit = groupLabelled('Exit consistency');
    await click([...exit.querySelectorAll('input[type="radio"]')].find((input) => input.value === 'Wet, soupy'));
    for (const input of atDraw().querySelectorAll('input[type="radio"]')) {
      expect(input.disabled).toBe(true);
      expect(input.checked).toBe(false);
    }
    expect(atDraw().querySelector('.mo-hint').textContent).toBe('Clear marks below to choose.');

    await click(buttonByText(pen().querySelector('[role="radiogroup"][aria-label="Exit consistency"]').closest('.segmented-field'), 'Clear'));
    for (const input of atDraw().querySelectorAll('input[type="radio"]')) {
      expect(input.disabled).toBe(false);
      expect(input.checked).toBe(false);
    }
    expect(atDraw().querySelector('.mo-hint')).toBeNull();
  });

  it('a pick saved through the real save is stored as the word beside no mark, and the reading says the one word', async () => {
    await openRecordAnother();
    await click(radioFor(atDraw(), 'Not evaluated'));
    await click(buttonByText(pen(), 'Save batch'));
    await flush(() => store.saveBatch.mock.calls.length > 0);

    expect(store.saveBatch).toHaveBeenCalledTimes(1);
    const saved = store.saveBatch.mock.calls[0][0];
    expect(saved.churn.atDraw).toBe('Not evaluated');
    expect(saved.churn.exitConsistency).toBeNull();
    expect(saved.churn.airiness).toBeNull();

    await flush(() => pen() === null && current.container.querySelector('.mo-lead') !== null);
    const lead = current.container.querySelector('.mo-lead');
    expect(lead).not.toBeNull();
    expect(lead.textContent).toBe('At drawNot evaluated');
    const reading = current.container.querySelector('#fold-batch');
    expect(reading.textContent).not.toContain('Exit consistency');
  });

  it('a mark saved with no pick stores no word', async () => {
    await openRecordAnother();
    const exit = groupLabelled('Exit consistency');
    await click([...exit.querySelectorAll('input[type="radio"]')].find((input) => input.value === 'Wet, soupy'));
    await click(buttonByText(pen(), 'Save batch'));
    await flush(() => store.saveBatch.mock.calls.length > 0);
    const saved = store.saveBatch.mock.calls[0][0];
    expect(saved.churn.atDraw).toBeNull();
    expect(saved.churn.exitConsistency).toBe('Wet, soupy');
  });
});

describe('From freezer through the real pen and the real save (sketch 010 D6 to D10; 04-05)', () => {
  const fromFreezer = () => pen().querySelector('[data-mo="fromfreezer"]');
  const radioFor = (group, word) => [...group.querySelectorAll('input[type="radio"]')].find((input) => input.value === word);

  it('Record tasting still opens the amend pen with focus on the first scale, and the group stands under Next time', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [awaiting]);
    await click(band());
    expectLandedOnFirstScale();
    const labels = [...pen().querySelectorAll('.pen-caption, .segmented-field__caption')].map((el) => el.textContent);
    expect(labels.indexOf('From freezer')).toBeGreaterThan(labels.indexOf('Next time'));
    expect(labels.indexOf('Next time')).toBeGreaterThan(labels.indexOf('Melt style'));
  });

  it('a tap hides the scales and Any problems?; Clear brings them back blank; a scale mark turns the options off with the reason', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [awaiting]);
    await click(band());
    expect(pen().querySelector('.axis-mark')).not.toBeNull();

    await click(radioFor(fromFreezer(), 'Nothing to note'));
    expect(pen().querySelector('.axis-mark')).toBeNull();
    expect(pen().querySelector('.defects-head')).toBeNull();
    await click(buttonByText(fromFreezer(), 'Clear'));
    expect(pen().querySelector('.axis-mark')).not.toBeNull();
    expect(radioFor(fromFreezer(), 'Nothing to note').checked).toBe(false);

    const stop = pen().querySelector('.axis-mark__stop input[type="radio"][value="4"]');
    await click(stop);
    for (const input of fromFreezer().querySelectorAll('input[type="radio"]')) {
      expect(input.disabled).toBe(true);
      expect(input.checked).toBe(false);
    }
    expect(fromFreezer().querySelector('.mo-hint').textContent).toBe('Clear marks below to choose.');
  });

  it('a pick saved through the real save is stored as the word, beside no mark, and the reading says the one word', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH, [awaiting]);
    await click(band());
    await click(radioFor(fromFreezer(), 'Not evaluated'));
    await setValue(pen().querySelector('textarea[aria-label="How did it turn out?"]'), 'Soft, not greasy.');

    await click(buttonByText(pen(), 'Save batch'));
    await flush(() => pen() === null);

    expect(store.saveBatch).toHaveBeenCalledTimes(1);
    const saved = store.saveBatch.mock.calls[0][0];
    expect(saved.tasting.fromFreezer).toBe('Not evaluated');
    expect(saved.tasting.marks).toEqual({});
    expect(saved.tasting.note).toBe('Soft, not greasy.');

    const lead = [...current.container.querySelectorAll('.mo-lead')].find((el) => el.textContent.startsWith('From freezer'));
    expect(lead).toBeDefined();
    expect(lead.textContent).toBe('From freezerNot evaluated');
    expect(current.container.querySelector('.tasting-reading__axes')).toBeNull();
  });
});

describe('the recipe page reads the catalog and hands it to the record pen (D-01, D-02)', () => {
  it('Record another opens a pen whose Every recipe chips include a fifth problem the catalog holds', async () => {
    installMatchMedia();
    const catalog = structuredClone(SEED_CATALOG);
    catalog.problems.push({ id: 'watery', name: 'Watery', order: 5 });
    await mountAt(VERSION_PATH, [augustSecondBatch], catalog);
    await click(current.container.querySelector('.batch-row__record'));
    // The problem chips sit in the Tasting section, which a new pen opens on Add tasting.
    await click(pen().querySelector('.save-ceremony__add-tasting'));

    expect(buttonByText(pen(), 'Watery')).not.toBeNull();
    for (const word of ['Coarse, icy', 'Sandy, gritty', 'Gummy, elastic', 'Greasy film']) {
      expect(buttonByText(pen(), word)).not.toBeNull();
    }
    expect(SEED_CATALOG.problems).toHaveLength(4);
  });

  it('mounted with no CatalogProvider above it, the page fails with the error that names CatalogProvider', async () => {
    class CatchRenderError extends Component {
      state = { error: null };

      static getDerivedStateFromError(error) {
        return { error };
      }

      render() {
        return this.state.error ? <p data-caught>{this.state.error.message}</p> : this.props.children;
      }
    }
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    current = { container, root };
    await act(async () => {
      root.render(
        <CatchRenderError>
          <MemoryRouter initialEntries={[VERSION_PATH]}>
            <Routes>
              <Route path="/notebook/:recipeId/:versionId" element={<RecipePage />} />
            </Routes>
          </MemoryRouter>
        </CatchRenderError>,
      );
    });
    quiet.mockRestore();
    expect(container.querySelector('[data-caught]').textContent).toMatch(/CatalogProvider/);
  });
});
