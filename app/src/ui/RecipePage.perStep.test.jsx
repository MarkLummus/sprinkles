// @vitest-environment jsdom
//
// Phase 03.6 (sketch 011 decision 51, Mark's answers 1 and 3, 2026-10-05): in a
// split ingredient each remove link removes its own line, and the pen's portion
// line follows the lines still in. This is the end-to-end path over Olive Oil v1:
// the whole RecipePage, mounted over an in-memory stand-in for the repository
// seam (the only path to the store), with no batches.
//
// A sibling jsdom file, for the same reason as RecipePage.recordTasting.test.jsx:
// the behaviour is click and the page's own state, which renderToStaticMarkup
// cannot show, and RecipePage.test.jsx must keep running with no window in scope.
// The version list is kept in a mutable array that saveVersion appends to and
// getVersion and listVersions read, so later plans of the phase can extend this
// file to save and reopen.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route, useParams } from 'react-router';

const store = vi.hoisted(() => ({ versions: [], batches: [], saveVersion: null, createVersion: null, saveBatch: null }));

vi.mock('../store/repository.js', async () => {
  const { oliveOilRecipe } = await import('../data/olive-oil.js');
  const appendOrReplace = async (record) => {
    const at = store.versions.findIndex((version) => version.id === record.id);
    if (at >= 0) store.versions[at] = structuredClone(record);
    else store.versions.push(structuredClone(record));
  };
  store.saveVersion = vi.fn(appendOrReplace);
  store.createVersion = vi.fn(appendOrReplace);
  store.saveBatch = vi.fn(async (record) => {
    const at = store.batches.findIndex((batch) => batch.id === record.id);
    if (at >= 0) store.batches[at] = structuredClone(record);
    else store.batches.push(structuredClone(record));
  });
  return {
    repository: {
      getVersion: async (id) => {
        const found = store.versions.find((version) => version.id === id);
        return found ? structuredClone(found) : undefined;
      },
      listVersions: async () => store.versions.map((version) => structuredClone(version)),
      listBatchesForVersion: async (versionId) =>
        store.batches.filter((batch) => batch.versionId === versionId).map((batch) => structuredClone(batch)),
      getAllBatches: async () => store.batches.map((batch) => structuredClone(batch)),
      getBatch: async (id) => {
        const found = store.batches.find((batch) => batch.id === id);
        return found ? structuredClone(found) : undefined;
      },
      getRecipe: async () => oliveOilRecipe,
      saveBatch: store.saveBatch,
      saveVersion: store.saveVersion,
      createVersion: store.createVersion,
      saveRecipe: vi.fn(async () => {}),
      getDraft: async () => undefined,
      saveDraft: vi.fn(async () => {}),
      deleteDraft: vi.fn(async () => {}),
      listDrafts: async () => [],
    },
  };
});

import { RecipePage, VERSION_BLOCKED_STATUS, VERSION_SAVE_ERROR } from './RecipePage.jsx';
import { CatalogFixture } from './catalog.fixtures.jsx';
import { oliveOilVersion } from '../data/olive-oil.js';
import { SheetCodeError } from '../domain/sheetCode.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const RECIPE = oliveOilVersion.recipeId;
const VERSION = oliveOilVersion.id;
const VERSION_PATH = `/notebook/${RECIPE}/${VERSION}`;

let current = null;
let originalMatchMedia = null;

// router.jsx keys RecipePage by its route parameters; this wrapper does the same.
function Keyed() {
  const { recipeId, versionId, batchId } = useParams();
  return <RecipePage key={`${recipeId}::${versionId}::${batchId ?? ''}`} onPageStatus={() => {}} />;
}

// A coarse window of the given width, 800 unless a case says otherwise: 724 up (the band draws Next version) and below 984 (a one-column Sheet), PHONE-01.
function installMatchMedia(width = 800) {
  Element.prototype.scrollIntoView = vi.fn();
  originalMatchMedia = window.matchMedia;
  window.matchMedia = (query) => {
    const max = query.match(/max-width:\s*([\d.]+)px/);
    const min = query.match(/min-width:\s*([\d.]+)px/);
    let matches = false;
    if (max) matches = width <= Number(max[1]);
    else if (min) matches = width >= Number(min[1]);
    else if (query.includes('pointer: coarse')) matches = true;
    return { matches, media: query, addEventListener() {}, removeEventListener() {} };
  };
}

async function flush(until) {
  for (let i = 0; i < 40; i += 1) {
    await act(async () => {
      await Promise.resolve();
    });
    if (until()) return;
  }
}

async function mountAt(path) {
  store.versions = [structuredClone(oliveOilVersion)];
  store.batches = [];
  store.saveVersion.mockClear();
  store.createVersion.mockClear();
  store.saveBatch.mockClear();
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  await act(async () => {
    root.render(
      <CatalogFixture>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/notebook/:recipeId/:versionId" element={<Keyed />} />
            <Route path="/notebook/:recipeId/:versionId/batch/:batchId" element={<Keyed />} />
          </Routes>
        </MemoryRouter>
      </CatalogFixture>,
    );
  });
  await flush(() => buttonByText(container, 'Next version') !== null);
  return container;
}

function buttonByText(scope, text) {
  return [...scope.querySelectorAll('button')].find((button) => button.textContent.trim() === text) ?? null;
}

function buttonByLabel(label) {
  return [...current.container.querySelectorAll('button')].find((button) => button.getAttribute('aria-label') === label) ?? null;
}

// A table row is found by the button inside it, never by position.
function rowOf(label) {
  return buttonByLabel(label).closest('tr');
}

function nameCell(tr) {
  return tr.querySelector('.ingredient-table__col-name');
}

function totalCell() {
  return current.container.querySelector('tfoot .ingredient-table__col-grams');
}

function noteOf(label) {
  return nameCell(rowOf(label)).querySelector('.ingredient-table__portion-note').textContent;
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

describe('one press on a split ingredient removes its own line (decision 51, Olive Oil v1)', () => {
  it("strikes Whole milk's Step 2 line alone, moves the total, follows the lines still in, and restores", async () => {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));

    expect(totalCell().textContent.endsWith('799.7 g')).toBe(true);
    expect(buttonByLabel('remove Whole milk, Step 2')).not.toBeNull();
    expect(buttonByLabel('remove Whole milk, Step 3')).not.toBeNull();

    await click(buttonByLabel('remove Whole milk, Step 2'));

    expect(nameCell(rowOf('restore Whole milk, Step 2')).querySelector('.struck-value')).not.toBeNull();
    expect(buttonByLabel('restore Whole milk, Step 2')).not.toBeNull();
    const stepThree = rowOf('remove Whole milk, Step 3');
    expect(nameCell(stepThree).querySelector('.struck-value')).toBeNull();
    expect(buttonByLabel('remove Whole milk, Step 3')).not.toBeNull();
    expect(totalCell().textContent.endsWith('679.7 g')).toBe(true);
    expect(totalCell().querySelector('.struck-value').textContent).toBe('799.7');
    expect(noteOf('remove Whole milk, Step 3')).toBe('250.4 g of 250.4 g · 36.8% in all');
    expect(noteOf('restore Whole milk, Step 2')).toBe('120 g of 370.4 g · 46.3% in all');

    await click(buttonByLabel('restore Whole milk, Step 2'));

    expect(totalCell().textContent.endsWith('799.7 g')).toBe(true);
    expect(totalCell().querySelector('.struck-value')).toBeNull();
    expect(noteOf('remove Whole milk, Step 2')).toBe('120 g of 370.4 g · 46.3% in all');
  });
});

describe('a press survives Save as a boolean on the line alone (decision 51, plan 02)', () => {
  it("hands the repository a child whose Whole milk Step 2 line is out and Step 3 line is in, and leaves the parent alone", async () => {
    installMatchMedia();
    const parentBefore = structuredClone(oliveOilVersion);
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await click(buttonByLabel('remove Whole milk, Step 2'));
    await setValue(container.querySelector('textarea[aria-label="Version name"]'), 'less milk');
    await click(buttonByText(container, 'Save as new version'));
    await flush(() => store.createVersion.mock.calls.length > 0);

    expect(store.createVersion).toHaveBeenCalledTimes(1);
    const saved = store.createVersion.mock.calls[0][0];
    const milk = saved.rows.find((row) => row.id === 'row-01');
    expect(milk.portions[0].removed).toBe(true);
    expect(milk.portions[1].removed).toBe(false);
    expect(milk.removed).toBe(false);
    for (const row of saved.rows) {
      expect(row.removed).toBe(false);
      row.portions.forEach((portion, i) => {
        expect(typeof portion.removed).toBe('boolean');
        expect(portion.grams).toBe(parentBefore.rows.find((r) => r.id === row.id).portions[i].grams);
        expect(portion.step).toBe(parentBefore.rows.find((r) => r.id === row.id).portions[i].step);
        if (!(row.id === 'row-01' && i === 0)) expect(portion.removed).toBe(false);
      });
    }
    expect(store.versions.find((version) => version.id === VERSION)).toEqual(parentBefore);
  });
});

describe('a saved version with a line out reads without it (decision 51, plan 03)', () => {
  it('opens the saved child in the reading state at the figures the board measured', async () => {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await click(buttonByLabel('remove Whole milk, Step 2'));
    await setValue(container.querySelector('textarea[aria-label="Version name"]'), 'less milk');
    await click(buttonByText(container, 'Save as new version'));
    await flush(() => store.createVersion.mock.calls.length > 0);
    const savedId = store.createVersion.mock.calls[0][0].id;
    // The MemoryRouter lands on the saved child's route; wait for the reading state.
    await flush(() => current.container.querySelector('.ingredient-table') !== null && buttonByLabel('remove Whole milk, Step 2') === null);

    expect(savedId).not.toBe(VERSION);
    const table = current.container.querySelector('.ingredient-table');
    expect(totalCell().textContent.endsWith('679.7 g')).toBe(true);
    expect(totalCell().querySelector('.struck-value')).toBeNull();
    const milkRows = [...table.querySelectorAll('tbody tr[aria-label]')].filter((tr) => tr.getAttribute('aria-label').startsWith('Whole milk'));
    expect(milkRows).toHaveLength(1);
    // Mark's List row per-step-one-line-left, Mark's answer drop (2026-10-05); sketch 011 README
    // decision 51's "Not drawn" paragraph; 03.6-CONFORMANCE.md "Open for Mark" item 1.
    expect(milkRows[0].querySelector('.ingredient-table__portion-note')).toBeNull();
    expect(milkRows[0].getAttribute('aria-label')).toBe('Whole milk, 250.4 g, estimated');
    const cells = milkRows[0].querySelectorAll('td');
    expect(cells[cells.length - 1].textContent).toBe('36.8%');
    const sucroseRows = [...table.querySelectorAll('tbody tr[aria-label]')].filter((tr) => tr.getAttribute('aria-label').startsWith('Sucrose'));
    expect(sucroseRows.map((tr) => tr.querySelector('.ingredient-table__portion-note').textContent)).toEqual([
      '12 g of 76.0 g · 11.2% in all',
      '64 g of 76.0 g · 11.2% in all',
    ]);
    const controls = [...table.querySelectorAll('button')].filter((button) => /^(remove|restore)/.test(button.getAttribute('aria-label') ?? ''));
    expect(controls).toHaveLength(0);
    const heads = [...table.querySelectorAll('.ingredient-table__step-head')].map((tr) => tr.textContent);
    expect(heads.some((text) => text.startsWith('Step 2'))).toBe(true);
  });
});

describe('a saved version with every line in keeps its portion lines (per-step-one-line-left guard)', () => {
  it('reads both Whole milk portion lines on v1 at rest', async () => {
    installMatchMedia();
    await mountAt(VERSION_PATH);
    await flush(() => current.container.querySelector('.ingredient-table') !== null);

    const lines = linesOf('Whole milk');
    expect(lines).toHaveLength(2);
    expect(lines.map((tr) => tr.querySelector('.ingredient-table__portion-note').textContent)).toEqual([
      '120 g of 370.4 g · 46.3% in all',
      '250.4 g of 370.4 g · 46.3% in all',
    ]);
  });
});

// Rows of the table by ingredient name, in table order; one entry per line.
function linesOf(name) {
  const table = current.container.querySelector('.ingredient-table');
  return [...table.querySelectorAll('tbody tr[aria-label]')].filter((tr) => tr.getAttribute('aria-label').startsWith(name));
}

function gramsCellOf(tr) {
  return tr.querySelector('.ingredient-table__col-grams');
}

function shareCellOf(tr) {
  const cells = tr.querySelectorAll('td');
  return cells[cells.length - 1];
}

function struck(cell) {
  return [...cell.querySelectorAll('.struck-value')].map((node) => node.textContent);
}

async function saveChildAndShowChanges(container) {
  await setValue(container.querySelector('textarea[aria-label="Version name"]'), 'less milk');
  await click(buttonByText(container, 'Save as new version'));
  await flush(() => store.createVersion.mock.calls.length > 0);
  await flush(() => current.container.querySelector('.ingredient-table') !== null && buttonByText(current.container, 'Show changes') !== null);
  await click(buttonByText(current.container, 'Show changes'));
}

describe('Show changes compares a split ingredient line by line (decision 51, plan 04)', () => {
  it("strikes Whole milk's Step 2 amount and share, and the shares that moved, and nothing that did not", async () => {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await setValue(container.querySelector('textarea[aria-label="Whole milk, grams, portion 1"]'), '100');
    await saveChildAndShowChanges(container);

    const [stepTwo, stepThree] = linesOf('Whole milk');
    expect(struck(gramsCellOf(stepTwo))).toEqual(['120 g']);
    expect(gramsCellOf(stepTwo).textContent).toBe('120 g100 g');
    expect(struck(shareCellOf(stepTwo))).toEqual(['15.0%']);
    expect(shareCellOf(stepTwo).textContent).toBe('15.0%12.8%');
    expect(struck(gramsCellOf(stepThree))).toEqual([]);
    expect(gramsCellOf(stepThree).textContent).toBe('250.4 g');
    expect(struck(shareCellOf(stepThree))).toEqual(['31.3%']);
    expect(shareCellOf(stepThree).textContent).toBe('31.3%32.1%');
    // Each note reads its own line's grams over the row's lines still in, as the
    // board's measured p_show_edit_1366 does.
    expect(stepTwo.querySelector('.ingredient-table__portion-note').textContent).toBe('100 g of 350.4 g · 44.9% in all');
    expect(stepThree.querySelector('.ingredient-table__portion-note').textContent).toBe('250.4 g of 350.4 g · 44.9% in all');

    const [sucroseTwo, sucroseThree] = linesOf('Sucrose');
    expect(struck(shareCellOf(sucroseTwo))).toEqual([]);
    expect(struck(shareCellOf(sucroseThree))).toEqual(['8.0%']);
    expect(shareCellOf(sucroseThree).textContent).toBe('8.0%8.2%');

    expect(struck(totalCell())).toEqual(['799.7']);
    expect(totalCell().textContent).toBe('799.7779.7 g');
  });
});

describe('Show changes reads a line that is out against the parent (decision 51, plan 04)', () => {
  it("strikes the removed Step 2 milk line, reads it against the parent, and moves the line left to the new batch", async () => {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await click(buttonByLabel('remove Whole milk, Step 2'));
    await saveChildAndShowChanges(container);

    const [stepTwo, stepThree] = linesOf('Whole milk');
    expect(nameCell(stepTwo).querySelector('.struck-value')).not.toBeNull();
    expect(nameCell(stepThree).querySelector('.struck-value')).toBeNull();
    expect(stepTwo.querySelector('.ingredient-table__portion-note').textContent).toBe('120 g of 370.4 g · 46.3% in all');
    expect(stepThree.querySelector('.ingredient-table__portion-note').textContent).toBe('250.4 g of 250.4 g · 36.8% in all');
    expect(struck(gramsCellOf(stepTwo))).toEqual(['120 g']);
    expect(gramsCellOf(stepTwo).textContent).toBe('120 g');
    expect(shareCellOf(stepTwo).textContent).toBe('15.0%');
    expect(shareCellOf(stepThree).textContent).toBe('31.3%36.8%');
    expect(struck(totalCell())).toEqual(['799.7']);
    expect(totalCell().textContent).toBe('799.7679.7 g');
    expect(current.container.querySelector('.ingredient-table').textContent).not.toContain('86.3%');
  });
});

// The table's body in order: a head row's text, or a line's row.
function bodyEntries() {
  const table = current.container.querySelector('.ingredient-table');
  return [...table.querySelectorAll('tbody tr')].map((tr) =>
    tr.classList.contains('ingredient-table__step-head') ? { head: tr.textContent } : { line: tr },
  );
}

function headTexts() {
  return bodyEntries().filter((entry) => entry.head !== undefined).map((entry) => entry.head);
}

// The lines between a head that starts with `headStart` and the next head.
function linesUnder(headStart) {
  const entries = bodyEntries();
  const at = entries.findIndex((entry) => entry.head !== undefined && entry.head.startsWith(headStart));
  const lines = [];
  for (let i = at + 1; i < entries.length && entries[i].head === undefined; i += 1) lines.push(entries[i].line);
  return lines;
}

describe('a removed step takes its lines with it, struck in its own place (decision 51, plan 05)', () => {
  it("strikes the five lines of 'Gum slurry' under Removed, reads 666.0 g, and restores them with the step", async () => {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await click(
      [...container.querySelectorAll('button')].find((button) => button.getAttribute('aria-label') === 'Step 2, remove'),
    );

    expect(headTexts()).toEqual([
      'RemovedGum slurry — the only high-heat step',
      'Step 2Build the base',
      'Step 5Allulose in, then crash-cool',
      'Step 7Emulsify the oil, cold',
    ]);
    const removed = linesUnder('Removed');
    // The removed step's lines read in its uses order (Mark, 2026-10-26,
    // decide-p11-row-order-across-steps), not in the order of the table's rows.
    expect(removed.map((tr) => nameCell(tr).textContent.replace(/estimated|unreviewed|\d.*$/g, '').trim())).toEqual([
      'Locust bean gum',
      'Guar gum',
      'Lambda carrageenan',
      'Sucrose',
      'Whole milk',
    ]);
    const removedLine = (name) => removed.find((tr) => tr.getAttribute('aria-label').startsWith(name));
    for (const tr of removed) {
      expect(nameCell(tr).querySelector('.struck-value')).not.toBeNull();
      expect(nameCell(tr).querySelector('button')).toBeNull();
    }
    expect(totalCell().textContent.endsWith('666.0 g')).toBe(true);
    expect(struck(totalCell())).toEqual(['799.7']);

    const noteIn = (tr) => nameCell(tr).querySelector('.ingredient-table__portion-note').textContent;
    expect(noteIn(removedLine('Whole milk'))).toBe('120 g of 370.4 g · 46.3% in all');
    expect(noteIn(removedLine('Sucrose'))).toBe('12 g of 76.0 g · 9.5% in all');
    const stepTwo = linesUnder('Step 2');
    const milk = stepTwo.find((tr) => tr.getAttribute('aria-label').startsWith('Whole milk'));
    const sucrose = stepTwo.find((tr) => tr.getAttribute('aria-label').startsWith('Sucrose'));
    expect(noteIn(milk)).toBe('250.4 g of 250.4 g · 37.6% in all');
    expect(struck(shareCellOf(milk))).toEqual(['31.3%']);
    expect(shareCellOf(milk).textContent).toBe('31.3%37.6%');
    expect(noteIn(sucrose)).toBe('64 g of 64.0 g · 9.6% in all');
    expect(shareCellOf(sucrose).textContent).toBe('8.0%9.6%');
    expect(shareCellOf(removedLine('Whole milk')).textContent).toBe('15.0%');
    expect(struck(shareCellOf(removedLine('Whole milk')))).toEqual(['15.0%']);
    expect(shareCellOf(removedLine('Sucrose')).textContent).toBe('1.5%');

    // The gums' orphan flags are gone, because each gum row is out with its only
    // line; the removed step's cue names Whole milk and Sucrose as still used.
    expect(current.container.querySelector('.ingredient-table').textContent).not.toContain('used by');
    const cue = current.container.querySelector('.method-step__flag');
    expect(cue).not.toBeNull();
    expect(cue.textContent).toContain('Whole milk');
    expect(cue.textContent).toContain('Sucrose');
    expect(cue.textContent).toContain('still used by step 2');
    expect(cue.textContent).not.toContain('Locust bean gum');

    await click(
      [...container.querySelectorAll('button')].find((button) => button.getAttribute('aria-label') === 'Removed step 2, restore'),
    );

    expect(headTexts().map((text) => text.slice(0, 6))).toEqual(['Step 2', 'Step 3', 'Step 6', 'Step 8']);
    expect(headTexts()[0]).toBe('Step 2Gum slurry — the only high-heat step');
    expect(totalCell().textContent.endsWith('799.7 g')).toBe(true);
    expect(totalCell().querySelector('.struck-value')).toBeNull();
    expect(noteOf('remove Whole milk, Step 2')).toBe('120 g of 370.4 g · 46.3% in all');
    expect(noteOf('remove Whole milk, Step 3')).toBe('250.4 g of 370.4 g · 46.3% in all');
  });

  it("restores exactly the lines the step took: a line the maker removed on its own stays out", async () => {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await click(buttonByLabel('remove Whole milk, Step 2'));
    await click(
      [...container.querySelectorAll('button')].find((button) => button.getAttribute('aria-label') === 'Step 2, remove'),
    );
    expect(totalCell().textContent.endsWith('666.0 g')).toBe(true);
    await click(
      [...container.querySelectorAll('button')].find((button) => button.getAttribute('aria-label') === 'Removed step 2, restore'),
    );

    expect(totalCell().textContent.endsWith('679.7 g')).toBe(true);
    expect(nameCell(rowOf('restore Whole milk, Step 2')).querySelector('.struck-value')).not.toBeNull();
    expect(buttonByLabel('remove Whole milk, Step 3')).not.toBeNull();
  });
});

describe('Show changes strikes a removed step with its lines (decision 51, plan 06)', () => {
  it("removes 'Gum slurry', saves, and draws its five lines struck under Removed, with the total 799.7 then 666.0 g", async () => {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await click(
      [...container.querySelectorAll('button')].find((button) => button.getAttribute('aria-label') === 'Step 2, remove'),
    );
    await setValue(container.querySelector('textarea[aria-label="Version name"]'), 'no slurry');
    await click(buttonByText(container, 'Save as new version'));
    await flush(() => store.createVersion.mock.calls.length > 0);
    await flush(() => current.container.querySelector('.ingredient-table') !== null && buttonByText(current.container, 'Show changes') !== null);
    await click(buttonByText(current.container, 'Show changes'));

    expect(headTexts()[0]).toBe('RemovedGum slurry — the only high-heat step');
    const removed = linesUnder('Removed');
    const nameOf = (tr) => tr.getAttribute('aria-label');
    expect(removed.map((tr) => ['Whole milk', 'Sucrose', 'Locust bean gum', 'Guar gum', 'Lambda carrageenan'].find((name) => nameOf(tr).startsWith(name)))).toEqual([
      'Locust bean gum',
      'Guar gum',
      'Lambda carrageenan',
      'Sucrose',
      'Whole milk',
    ]);
    for (const tr of removed) expect(nameCell(tr).querySelector('.struck-value')).not.toBeNull();

    for (const name of ['Whole milk', 'Sucrose']) {
      const [, later] = linesOf(name);
      expect(nameCell(later).querySelector('.struck-value')).toBeNull();
    }
    expect(struck(totalCell())).toEqual(['799.7']);
    expect(totalCell().textContent.endsWith('666.0 g')).toBe(true);
  });
});

// Mark's List row per-step-open-pen-with-line-out, Mark's answer fix (2026-10-05);
// 03.6-REVIEW.md WR-02 and WR-03; 03.6-VERIFICATION.md advisory. Next version on a saved
// version that already has a line out: the struck line reads the parent's figures (the
// version the pen opened on has no share for it), and the untouched sibling line announces
// no change that did not happen.
//
// Mounts v1, takes Whole milk's Step 2 line out, saves 'less milk', waits for the saved
// child's Show changes button (proof that the parent read landed), then presses Next
// version on the child.
async function openPenOnChildWithStepTwoMilkOut() {
  installMatchMedia();
  const container = await mountAt(VERSION_PATH);
  await click(buttonByText(container, 'Next version'));
  await click(buttonByLabel('remove Whole milk, Step 2'));
  await setValue(container.querySelector('textarea[aria-label="Version name"]'), 'less milk');
  await click(buttonByText(container, 'Save as new version'));
  await flush(() => store.createVersion.mock.calls.length > 0);
  await flush(() => current.container.querySelector('.ingredient-table') !== null && buttonByText(current.container, 'Show changes') !== null);
  await click(buttonByText(current.container, 'Next version'));
  await flush(() => buttonByLabel('restore Whole milk, Step 2') !== null);
  return container;
}

describe('Next version on a saved version with a line out (Mark\'s List per-step-open-pen-with-line-out: fix)', () => {
  it('reads the struck Step 2 line against the parent, and names the untouched Step 3 line without a false change', async () => {
    await openPenOnChildWithStepTwoMilkOut();

    expect(totalCell().textContent.endsWith('679.7 g')).toBe(true);
    expect(totalCell().querySelector('.struck-value')).toBeNull();
    expect(noteOf('restore Whole milk, Step 2')).toBe('120 g of 370.4 g · 46.3% in all');
    expect(struck(shareCellOf(rowOf('restore Whole milk, Step 2')))).toEqual(['15.0%']);
    expect(noteOf('remove Whole milk, Step 3')).toBe('250.4 g of 250.4 g · 36.8% in all');
    expect(shareCellOf(rowOf('remove Whole milk, Step 3')).textContent).toBe('36.8%');
    expect(struck(shareCellOf(rowOf('remove Whole milk, Step 3')))).toEqual([]);
    expect(rowOf('remove Whole milk, Step 3').getAttribute('aria-label')).toBe('Whole milk, 250.4 g, estimated');
    expect(rowOf('restore Whole milk, Step 2').getAttribute('aria-label')).toBe('Whole milk, 250.4 g, estimated, removed');
    const markup = current.container.querySelector('.ingredient-table').outerHTML;
    expect(markup).not.toContain('120 g of 250.4 g');
    expect(markup).not.toContain('17.7%');
    expect(markup).not.toContain('54.5%');
  });

  it('restoring the line that was out moves the total, and the restored line has no share to strike', async () => {
    await openPenOnChildWithStepTwoMilkOut();
    await click(buttonByLabel('restore Whole milk, Step 2'));

    expect(struck(totalCell())).toEqual(['679.7']);
    expect(totalCell().textContent.endsWith('799.7 g')).toBe(true);
    const stepTwoShare = shareCellOf(rowOf('remove Whole milk, Step 2'));
    expect(stepTwoShare.textContent).toBe('15.0%');
    expect(struck(stepTwoShare)).toEqual([]);
    expect(noteOf('remove Whole milk, Step 2')).toBe('120 g of 370.4 g · 46.3% in all');
    const stepThreeShare = shareCellOf(rowOf('remove Whole milk, Step 3'));
    expect(struck(stepThreeShare)).toEqual(['36.8%']);
    expect(stepThreeShare.textContent).toBe('36.8%31.3%');
    expect(noteOf('remove Whole milk, Step 3')).toBe('250.4 g of 370.4 g · 46.3% in all');
    expect(rowOf('remove Whole milk, Step 3').getAttribute('aria-label')).toBe('Whole milk, 250.4 g, was 36.8%, now 46.3%, estimated');
  });
});

// CODE-01, D-04, T-09-35: a creation the store refuses over a Sheet code is a failed
// save, not a re-draw. The pen stays open with the maker's ink, nothing is stored, the
// page does not move, and a second press stores what was typed.
describe('a refused save keeps the pen and everything typed in it (CODE-01, D-04)', () => {
  const statusText = () => [...current.container.querySelectorAll('.form-status')].map((el) => el.textContent).join('');
  const field = (label) => current.container.querySelector(`textarea[aria-label="${label}"]`);

  it('announces the save error, keeps the typed Version name and amount, stores nothing, and stores them on the next press', async () => {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await setValue(field('Version name'), 'less milk');
    await setValue(field('Whole milk, grams, portion 1'), '100');
    store.createVersion.mockRejectedValueOnce(
      new SheetCodeError([{ kind: 'clash', code: 'ZZZZ-0000', versionId: 'x', otherVersionId: 'y' }]),
    );

    await click(buttonByText(container, 'Save as new version'));
    await flush(() => statusText().includes(VERSION_SAVE_ERROR));

    expect(statusText()).toContain(VERSION_SAVE_ERROR);
    expect(store.createVersion).toHaveBeenCalledTimes(1);
    expect(field('Version name').value).toBe('less milk');
    expect(field('Whole milk, grams, portion 1').value).toBe('100');
    expect(buttonByText(current.container, 'Save as new version')).not.toBeNull();
    expect(store.versions.map((version) => version.id)).toEqual([VERSION]);
    expect(store.saveVersion).not.toHaveBeenCalled();

    await click(buttonByText(current.container, 'Save as new version'));
    await flush(() => store.createVersion.mock.calls.length > 1);

    expect(store.createVersion).toHaveBeenCalledTimes(2);
    const retried = store.createVersion.mock.calls[1][0];
    expect(retried.versionLabel).toBe('less milk');
    expect(retried.rows.find((row) => row.id === 'row-01').portions[0].grams).toBe(100);
    expect(store.versions).toHaveLength(2);
  });
});

// A blocked save names the first blocked line that is in: focus lands on its field and only
// that line is marked (Mark's List row per-step-open-pen-with-line-out; 03.6-REVIEW.md WR-04).
describe('A blocked save focuses and marks the blocked line (Mark\'s List per-step-open-pen-with-line-out: fix)', () => {
  it('on the saved child, a blank Step 3 amount focuses the Step 3 field and marks the Step 3 line alone', async () => {
    const container = await openPenOnChildWithStepTwoMilkOut();
    store.saveVersion.mockClear();
    store.createVersion.mockClear();
    await setValue(container.querySelector('textarea[aria-label="Version name"]'), 'less milk again');
    await setValue(container.querySelector('textarea[aria-label="Whole milk, grams, portion 2"]'), '');
    await click(buttonByText(container, 'Save as new version'));

    expect(document.activeElement.getAttribute('aria-label')).toBe('Whole milk, grams, portion 2');
    expect(rowOf('remove Whole milk, Step 3').classList.contains('is-marked')).toBe(true);
    expect(rowOf('restore Whole milk, Step 2').classList.contains('is-marked')).toBe(false);
    expect(store.saveVersion).not.toHaveBeenCalled();
    expect(store.createVersion).not.toHaveBeenCalled();
  });

  it('on v1, a blank Step 2 amount focuses the Step 2 field and marks the Step 2 line alone', async () => {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await setValue(container.querySelector('textarea[aria-label="Version name"]'), 'less milk');
    await setValue(container.querySelector('textarea[aria-label="Whole milk, grams, portion 1"]'), '');
    await click(buttonByText(container, 'Save as new version'));

    expect(document.activeElement.getAttribute('aria-label')).toBe('Whole milk, grams, portion 1');
    expect(rowOf('remove Whole milk, Step 2').classList.contains('is-marked')).toBe(true);
    expect(rowOf('remove Whole milk, Step 3').classList.contains('is-marked')).toBe(false);
  });
});

// Sketch 011 README decision 57, Mark's answer "A recommended" (2026-10-05): when Save is
// blocked on an ingredient line, the sentence prints last in that line's own name cell, the
// field is invalid and described by it, and typing clears it with the outline.
describe('A blocked save prints its sentence in the blocked line (sketch 011 decision 57: A recommended)', () => {
  const field = (label) => current.container.querySelector(`textarea[aria-label="${label}"]`);
  const sentences = () => [...current.container.querySelectorAll('.field-error')];
  const statusText = () =>
    [...current.container.querySelectorAll('.form-status, .save-ceremony__status')].map((el) => el.textContent).join('');

  async function blockOn(label, value) {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await setValue(container.querySelector('textarea[aria-label="Version name"]'), 'v2');
    await setValue(field(label), value);
    await click(buttonByText(container, 'Save as new version'));
    return container;
  }

  it('on a split line, prints under the Step 3 portion line and nowhere else', async () => {
    const container = await blockOn('Whole milk, grams, portion 2', '');

    const found = sentences();
    expect(found).toHaveLength(1);
    expect(found[0].textContent).toBe('Whole milk needs an amount, or remove it');
    const cell = nameCell(rowOf('remove Whole milk, Step 3'));
    expect(found[0].closest('td')).toBe(cell);
    expect(cell.lastElementChild).toBe(found[0]);
    expect(found[0].previousElementSibling.classList.contains('ingredient-table__portion-note')).toBe(true);
    expect(found[0].id).not.toBe('');
    expect(field('Whole milk, grams, portion 2').getAttribute('aria-invalid')).toBe('true');
    expect(field('Whole milk, grams, portion 2').getAttribute('aria-describedby')).toBe(found[0].id);
    expect(field('Whole milk, grams, portion 1').hasAttribute('aria-invalid')).toBe(false);
    expect(field('Whole milk, grams, portion 1').hasAttribute('aria-describedby')).toBe(false);
    expect(statusText()).toBe('');
    expect(container.querySelector('#version-field-error')).toBeNull();
    expect(store.saveVersion).not.toHaveBeenCalled();
    expect(store.createVersion).not.toHaveBeenCalled();
  });

  it('on a one-line row, prints last in that row\'s name cell', async () => {
    await blockOn('Heavy cream, grams', '');

    const found = sentences();
    expect(found).toHaveLength(1);
    expect(found[0].textContent).toBe('Heavy cream needs an amount, or remove it');
    const cell = nameCell(field('Heavy cream, grams').closest('tr'));
    expect(cell.lastElementChild).toBe(found[0]);
    expect(field('Heavy cream, grams').getAttribute('aria-invalid')).toBe('true');
    expect(field('Heavy cream, grams').getAttribute('aria-describedby')).toBe(found[0].id);
  });

  it('for a value that is not a number, says so in the same line', async () => {
    await blockOn('Whole milk, grams, portion 2', '4o');

    const found = sentences();
    expect(found).toHaveLength(1);
    expect(found[0].textContent).toBe("Whole milk's amount is not a number");
    expect(found[0].closest('td')).toBe(nameCell(rowOf('remove Whole milk, Step 3')));
    expect(field('Whole milk, grams, portion 2').getAttribute('aria-invalid')).toBe('true');
  });

  it('typing one character in the blocked field removes the sentence, the attributes and the outline', async () => {
    await blockOn('Whole milk, grams, portion 2', '');
    expect(sentences()).toHaveLength(1);

    await setValue(field('Whole milk, grams, portion 2'), '2');

    expect(sentences()).toHaveLength(0);
    expect(field('Whole milk, grams, portion 2').hasAttribute('aria-invalid')).toBe(false);
    expect(field('Whole milk, grams, portion 2').hasAttribute('aria-describedby')).toBe(false);
    expect(rowOf('remove Whole milk, Step 3').classList.contains('is-marked')).toBe(false);
  });

  it('leaves the version line as built: first blocked wins, nothing in the table', async () => {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await setValue(field('Heavy cream, grams'), '');
    await click(buttonByText(container, 'Save as new version'));

    expect(container.querySelector('#version-field-error').textContent).toBe('Enter a version.');
    expect(field('Version name').getAttribute('aria-invalid')).toBe('true');
    expect(field('Version name').getAttribute('aria-describedby')).toBe('version-field-error');
    expect(statusText()).toContain(VERSION_BLOCKED_STATUS);
    expect(sentences()).toHaveLength(1);
    expect(container.querySelector('.ingredient-table .field-error')).toBeNull();
    expect(container.querySelector('.ingredient-table textarea[aria-invalid]')).toBeNull();
  });
});

// Sketch 011 README decision 56, Mark's answer "A recommended" (2026-10-05): recording, and
// Correct, read a split ingredient with one line left like the Sheet; each value stays at
// its stored index, so nothing stored changes.
describe('Recording reads like the Sheet when one line is left (sketch 011 decision 56: A recommended)', () => {
  const band = () => buttonByText(current.container.querySelector('.notebook-log'), 'Record batch'); // the log's own act: the band draws none at 800
  // One tbody per step group (sketch 011 decision 45): every group's rows, in table order.
  const bodyRows = (selector) => [...current.container.querySelectorAll('.ingredient-table tbody')].flatMap((body) => [...body.querySelectorAll(selector)]);
  const field = (label) => current.container.querySelector(`textarea[aria-label="${label}"]`);
  const rowsNamed = (name) => bodyRows('tr[aria-label]').filter((tr) => tr.getAttribute('aria-label').startsWith(name));
  const asMadeFieldsOf = (name) =>
    bodyRows('textarea').map((field) => field.getAttribute('aria-label')).filter((label) => label.startsWith(`${name}, as made`));
  const totalRowLabel = () => current.container.querySelector('tfoot tr').getAttribute('aria-label');

  async function reachV2() {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await click(buttonByLabel('remove Whole milk, Step 2'));
    await setValue(container.querySelector('textarea[aria-label="Version name"]'), 'less milk');
    await click(buttonByText(container, 'Save as new version'));
    await flush(() => store.createVersion.mock.calls.length > 0);
    const savedId = store.createVersion.mock.calls[0][0].id;
    await flush(() => current.container.querySelector('.ingredient-table') !== null && buttonByLabel('remove Whole milk, Step 2') === null);
    return savedId;
  }

  it('records, saves and corrects Whole milk as one line with its one field at stored index 1', async () => {
    const childId = await reachV2();
    expect(band().textContent).toBe('Record batch');
    await click(band());
    await flush(() => current.container.querySelector('input[type="date"]') !== null);

    const milk = rowsNamed('Whole milk');
    expect(milk).toHaveLength(1);
    expect(milk[0].querySelector('.ingredient-table__portion-note')).toBeNull();
    expect(asMadeFieldsOf('Whole milk')).toEqual(['Whole milk, as made, grams']);
    expect(rowsNamed('Sucrose').map((tr) => tr.querySelector('.ingredient-table__portion-note').textContent)).toEqual([
      '12 g of 76.0 g · 11.2% in all',
      '64 g of 76.0 g · 11.2% in all',
    ]);
    expect(asMadeFieldsOf('Sucrose')).toEqual(['Sucrose, as made, grams, portion 1', 'Sucrose, as made, grams, portion 2']);

    await setValue(field('Whole milk, as made, grams'), '245');
    await setValue(field('Sucrose, as made, grams, portion 1'), '12.5');
    await setValue(field('Sucrose, as made, grams, portion 2'), '63');
    expect(totalRowLabel()).toBe('Total, plan 679.7 grams, as made 673.8 grams');

    await setValue(current.container.querySelector('input[type="date"]'), '2026-10-01');
    await click(buttonByText(current.container, 'Save batch'));
    await flush(() => store.saveBatch.mock.calls.length > 0);
    expect(store.saveBatch).toHaveBeenCalledTimes(1);
    const record = store.saveBatch.mock.calls[0][0];
    expect(record.versionId).toBe(childId);
    expect(record.churn.asMade['row-01']).toEqual([null, 245]);
    expect(record.churn.asMade['row-05']).toEqual([12.5, 63]);

    await flush(() => current.container.querySelector('.batch-row__correct') !== null);
    expect(rowsNamed('Whole milk')[0].getAttribute('aria-label')).toBe('Whole milk, 250.4 g, estimated, as made 245 g');

    await click(current.container.querySelector('.batch-row__correct'));
    await flush(() => field('Whole milk, as made, grams') !== null);
    expect(field('Whole milk, as made, grams').value).toBe('245');
    expect(field('Sucrose, as made, grams, portion 1').value).toBe('12.5');
    expect(field('Sucrose, as made, grams, portion 2').value).toBe('63');
    expect(asMadeFieldsOf('Whole milk')).toEqual(['Whole milk, as made, grams']);
    expect(totalRowLabel()).toBe('Total, plan 679.7 grams, as made 673.8 grams');
  });
});

// These imports sit here, hoisted as every import is, so that no line above moves: plan 11-07
// cites line numbers in this file.
import { VersionChangedError } from '../domain/firstVersion.js';
import { VERSION_CHANGED_STATUS, VERSION_HAS_BATCH_STATUS } from './useVersionPen.js';

// Review round 2 (L82@45089779, L275@45089779): the pen's Save over this version hands the
// store the version its page read, and the store's refusal is named under the pen, which
// stays open with everything typed. The editor-first flow over the real store is plan 11-12's.
describe('Save over this version is guarded by the store (T-11-63)', () => {
  const statusText = () => [...current.container.querySelectorAll('.form-status')].map((el) => el.textContent).join('');
  const field = (label) => current.container.querySelector(`textarea[aria-label="${label}"]`);

  async function typeIntoThePen() {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await setValue(field('Version name'), 'less milk');
    await setValue(field('Whole milk, grams, portion 1'), '100');
    return container;
  }

  it('calls saveVersion once with the updated version and the version the page read as expected', async () => {
    const container = await typeIntoThePen();

    await click(buttonByText(container, 'Save over this version'));
    await flush(() => store.saveVersion.mock.calls.length > 0);

    expect(store.saveVersion).toHaveBeenCalledTimes(1);
    const [updated, options] = store.saveVersion.mock.calls[0];
    expect(updated.id).toBe(VERSION);
    expect(updated.versionLabel).toBe('less milk');
    expect(options).toEqual({ expected: oliveOilVersion, draft: expect.objectContaining({ versionId: VERSION, kind: 'plan' }) });
  });

  it('shows VERSION_CHANGED_STATUS under the pen when the store says the version changed, keeping the open pen and what was typed', async () => {
    const container = await typeIntoThePen();
    store.saveVersion.mockRejectedValueOnce(new VersionChangedError(VERSION, 'changed'));

    await click(buttonByText(container, 'Save over this version'));
    await flush(() => statusText().includes(VERSION_CHANGED_STATUS));

    expect(statusText()).toContain(VERSION_CHANGED_STATUS);
    expect(statusText()).not.toContain(VERSION_SAVE_ERROR);
    expect(store.saveVersion).toHaveBeenCalledTimes(1);
    expect(field('Version name').value).toBe('less milk');
    expect(field('Whole milk, grams, portion 1').value).toBe('100');
    expect(buttonByText(current.container, 'Save as new version')).not.toBeNull();
    expect(buttonByText(current.container, 'Save over this version')).not.toBeNull();
    expect(store.versions.map((version) => version.versionLabel)).toEqual([oliveOilVersion.versionLabel]);
  });

  it('shows VERSION_HAS_BATCH_STATUS when the store says the version has a batch now', async () => {
    const container = await typeIntoThePen();
    store.saveVersion.mockRejectedValueOnce(new VersionChangedError(VERSION, 'has-batch'));

    await click(buttonByText(container, 'Save over this version'));
    await flush(() => statusText().includes(VERSION_HAS_BATCH_STATUS));

    expect(statusText()).toContain(VERSION_HAS_BATCH_STATUS);
    expect(field('Version name').value).toBe('less milk');
    expect(buttonByText(current.container, 'Save as new version')).not.toBeNull();
  });

  it('still shows VERSION_SAVE_ERROR for any other rejection', async () => {
    const container = await typeIntoThePen();
    store.saveVersion.mockRejectedValueOnce(new Error('disk full'));

    await click(buttonByText(container, 'Save over this version'));
    await flush(() => statusText().includes(VERSION_SAVE_ERROR));

    expect(statusText()).toContain(VERSION_SAVE_ERROR);
    expect(statusText()).not.toContain(VERSION_CHANGED_STATUS);
  });
});

// Mark, 2026-10-26 (decide-p11-row-order-across-steps): each step orders its own
// rows, so the pen's uses line names a step's rows in the order its uses lists
// them, the same order the table reads under that step's head.
describe("the version pen's uses line follows the step's own order (decide-p11-row-order-across-steps)", () => {
  it('opening step 2 on Olive Oil v1 reads the three gums, Sucrose, then Whole milk, as its table does', async () => {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await click(buttonByLabel('Step 2, edit this step'));

    const line = current.container.querySelector('p.method-step__uses-line');
    expect(line.textContent.startsWith('uses Locust bean gum, Guar gum, Lambda carrageenan, Sucrose, Whole milk')).toBe(true);
    expect(
      linesUnder('Step 2').map((tr) => tr.getAttribute('aria-label').split(',')[0]),
    ).toEqual(['Locust bean gum', 'Guar gum', 'Lambda carrageenan', 'Sucrose', 'Whole milk']);
  });
});

// iPadOS 27 Safari drops a hardware Tab from every input element and a one-row textarea takes it
// (bug-ipad-tab-lost-from-single-line-fields): the recipe page's Rename and version-pen one-line fields are
// one-row textareas that hold Return and strip pasted line breaks.
describe('the recipe page one-line fields are one-row textareas (bug-ipad-tab-lost-from-single-line-fields)', () => {
  function keydown(element, init) {
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter', ...init });
    let notPrevented;
    act(() => {
      notPrevented = element.dispatchEvent(event);
    });
    return notPrevented;
  }

  async function renameOpen() {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    const section = container.querySelector('section[aria-label="Recipe"]');
    await click(buttonByText(section, 'Rename'));
    return { container, section, field: section.querySelector('[aria-label="Recipe name"]') };
  }

  it("draws Rename's Recipe name as a focused one-row textarea that keeps its class", async () => {
    const { field } = await renameOpen();
    expect(field.tagName).toBe('TEXTAREA');
    expect(field.getAttribute('rows')).toBe('1');
    expect(field.hasAttribute('type')).toBe(false);
    expect(field.className).toBe('ink-field');
    expect(document.activeElement).toBe(field);
  });

  it("prevents Return in Recipe name, with or without Shift, and leaves the value alone", async () => {
    const { field } = await renameOpen();
    const before = field.value;
    expect(keydown(field, {})).toBe(false);
    expect(keydown(field, { shiftKey: true })).toBe(false);
    expect(field.value).toBe(before);
  });

  it("removes every line break from Recipe name", async () => {
    const { field } = await renameOpen();
    await setValue(field, 'Olive\nOil\r\n');
    expect(field.value).toBe('OliveOil');
  });

  it('a blank Recipe name refused on Save focuses the textarea and marks it invalid', async () => {
    const { section, field } = await renameOpen();
    await setValue(field, '');
    await click(buttonByText(section, 'Save'));
    await flush(() => field.getAttribute('aria-invalid') === 'true');
    expect(document.activeElement).toBe(field);
    expect(field.getAttribute('aria-invalid')).toBe('true');
  });

  async function penOpen() {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    return container;
  }

  it('draws Version name as a focused one-row textarea that keeps required and its placeholder', async () => {
    const container = await penOpen();
    const field = container.querySelector('[aria-label="Version name"]');
    expect(field.tagName).toBe('TEXTAREA');
    expect(field.getAttribute('rows')).toBe('1');
    expect(field.hasAttribute('type')).toBe(false);
    expect(field.className).toBe('ink-field');
    expect(field.required).toBe(true);
    expect(field.getAttribute('placeholder')).toBe('e.g. less oil');
    expect(document.activeElement).toBe(field);
  });

  it('draws a developing grams field as a one-row decimal textarea', async () => {
    const container = await penOpen();
    const field = container.querySelector('[aria-label="Whole milk, grams, portion 1"]');
    expect(field.tagName).toBe('TEXTAREA');
    expect(field.getAttribute('rows')).toBe('1');
    expect(field.getAttribute('inputmode')).toBe('decimal');
    expect(field.hasAttribute('type')).toBe(false);
    expect(field.className).toBe('ink-field');
  });

  it('prevents Return in Version name and in a grams field, with or without Shift, and leaves the values alone', async () => {
    const container = await penOpen();
    for (const label of ['Version name', 'Whole milk, grams, portion 1']) {
      const field = container.querySelector(`[aria-label="${label}"]`);
      const before = field.value;
      expect(keydown(field, {})).toBe(false);
      expect(keydown(field, { shiftKey: true })).toBe(false);
      expect(field.value).toBe(before);
    }
  });

  it('removes every line break from Version name and from a grams field', async () => {
    const container = await penOpen();
    await setValue(container.querySelector('[aria-label="Version name"]'), 'less\nmilk\r\n');
    await setValue(container.querySelector('[aria-label="Whole milk, grams, portion 1"]'), '1\n00');
    expect(container.querySelector('[aria-label="Version name"]').value).toBe('lessmilk');
    expect(container.querySelector('[aria-label="Whole milk, grams, portion 1"]').value).toBe('100');
  });

  async function stepOpen() {
    const container = await penOpen();
    await click(buttonByLabel('Step 1, edit this step'));
    return container;
  }

  it("draws a step's lead-in as a one-row textarea that keeps its classes", async () => {
    const container = await stepOpen();
    const field = container.querySelector('[aria-label="Step 1, lead-in"]');
    expect(field.tagName).toBe('TEXTAREA');
    expect(field.getAttribute('rows')).toBe('1');
    expect(field.hasAttribute('type')).toBe(false);
    expect(field.className).toBe('prose-field prose-field--lead-in');
  });

  it("draws a step's target label and value as one-row textareas of 20 columns that keep their classes", async () => {
    const container = await stepOpen();
    const label = container.querySelector('[aria-label="Step 1, target 1, label"]');
    const value = container.querySelector('[aria-label="Step 1, target 1, value"]');
    for (const [field, className] of [
      [label, 'ink-field target-chip__label-field'],
      [value, 'ink-field target-chip__value-field'],
    ]) {
      expect(field.tagName).toBe('TEXTAREA');
      expect(field.getAttribute('rows')).toBe('1');
      expect(field.getAttribute('cols')).toBe('20');
      expect(field.hasAttribute('type')).toBe(false);
      expect(field.className).toBe(className);
    }
  });

  it('prevents Return in the lead-in and both target fields, with or without Shift, and leaves the values alone', async () => {
    const container = await stepOpen();
    for (const label of ['Step 1, lead-in', 'Step 1, target 1, label', 'Step 1, target 1, value']) {
      const field = container.querySelector(`[aria-label="${label}"]`);
      const before = field.value;
      expect(keydown(field, {})).toBe(false);
      expect(keydown(field, { shiftKey: true })).toBe(false);
      expect(field.value).toBe(before);
    }
  });

  it('removes every line break from the lead-in and from a target label', async () => {
    const container = await stepOpen();
    await setValue(container.querySelector('[aria-label="Step 1, lead-in"]'), 'Lecithin\ninto the oil');
    await setValue(container.querySelector('[aria-label="Step 1, target 1, label"]'), 'te\nmp');
    expect(container.querySelector('[aria-label="Step 1, lead-in"]').value).toBe('Lecithininto the oil');
    expect(container.querySelector('[aria-label="Step 1, target 1, label"]').value).toBe('temp');
  });
});

// bug-record-pen-no-skipped-with-show-changes: Show changes is the reading's own state, so the
// record pen draws its own steps and table while the address still holds the changes key.
describe('the record pen draws its own steps whether or not Show changes was on (bug-record-pen-no-skipped-with-show-changes)', () => {
  const band = () => buttonByText(current.container.querySelector('.notebook-log'), 'Record batch'); // the log's own act: the band draws none at 800
  const sheet = () => current.container.querySelector('article.recipe-page');
  const asMadeLabels = () =>
    [...current.container.querySelectorAll('.ingredient-table .ingredient-table__as-made-field')].map((field) => field.getAttribute('aria-label'));
  const removedHead = 'RemovedGum slurry — the only high-heat step';

  it('draws Skipped and Done differently on every step and no change marks, and Cancel brings the changes back', async () => {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await click(buttonByLabel('Step 2, remove'));
    await setValue(container.querySelector('textarea[aria-label="Version name"]'), 'no slurry');
    await click(buttonByText(container, 'Save as new version'));
    await flush(() => store.createVersion.mock.calls.length > 0);
    await flush(() => current.container.querySelector('.ingredient-table') !== null && buttonByText(current.container, 'Show changes') !== null);
    await click(buttonByText(current.container, 'Show changes'));
    await flush(() => buttonByText(current.container, 'Hide changes') !== null);
    expect(headTexts()[0]).toBe(removedHead);

    expect(band().textContent).toBe('Record batch');
    await click(band());
    await flush(() => current.container.querySelector('input[type="date"]') !== null);

    expect(sheet().querySelector('input[type="checkbox"][aria-label="Step 1, skipped"]')).not.toBeNull();
    const steps = [...sheet().querySelectorAll('.method-steps > .method-step')];
    expect(steps).toHaveLength(9);
    steps.forEach((step, i) => {
      expect(step.querySelector(`input[type="checkbox"][aria-label="Step ${i + 1}, skipped"]`)).not.toBeNull();
      expect(step.querySelector(`[aria-label="Step ${i + 1}, done differently"]`)).not.toBeNull();
    });
    expect(current.container.querySelector('.method-region').textContent).not.toContain('Gum slurry — the only high-heat step');
    expect(sheet().querySelector('.struck-value, .prose-struck-beneath, .method-step__n--struck')).toBeNull();
    expect(headTexts().some((text) => text.startsWith('Removed'))).toBe(false);
    const labels = asMadeLabels();
    expect(labels.length).toBeGreaterThan(0);
    expect(labels.some((label) => label.startsWith('Locust bean gum'))).toBe(false);
    expect(current.container.querySelector('[aria-label*="Step null"]')).toBeNull();

    await click([...current.container.querySelectorAll('button')].find((button) => button.textContent.trim() === 'Cancel'));
    await flush(() => buttonByText(current.container, 'Hide changes') !== null);
    expect(current.container.querySelector('input[type="date"]')).toBeNull();
    expect(headTexts()[0]).toBe(removedHead);
  });
});

// bug-pen-step-aside-hidden-after-cancel: a version-pen step stays mounted for the whole pen session, so
// its on-demand purpose and aside state outlives a Cancel that puts the stored words back into the draft.
// A step has to read whether the draft holds text again each time it opens.
describe("a step's purpose or aside that holds text shows when the step opens again (bug-pen-step-aside-hidden-after-cancel)", () => {
  const textareaByLabel = (label) => current.container.querySelector(`textarea[aria-label="${label}"]`);
  // jsdom does not move focus on a Tab key, so leaving the field is a focus then a blur.
  const leaveField = async (element) => {
    await act(async () => element.focus());
    await act(async () => element.blur());
  };
  const storedStep = (n) => oliveOilVersion.method.find((step) => step.n === n);

  async function openPen() {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    return container;
  }

  // Clear the field and leave it so it closes, press the step's Cancel, then open the step again.
  async function clearLeaveCancelReopen(n, fieldName) {
    await click(buttonByLabel(`Step ${n}, edit this step`));
    const field = textareaByLabel(`Step ${n}, ${fieldName}`);
    expect(field).not.toBeNull();
    const li = field.closest('li');
    await setValue(field, '');
    await leaveField(field);
    expect(textareaByLabel(`Step ${n}, ${fieldName}`)).toBeNull();
    expect(buttonByLabel(`Step ${n}, add ${fieldName}`)).not.toBeNull();
    await click(buttonByText(li, 'Cancel'));
    await click(buttonByLabel(`Step ${n}, edit this step`));
  }

  it('reopens Step 2 with its stored aside word for word', async () => {
    await openPen();
    await clearLeaveCancelReopen(2, 'aside');
    const field = textareaByLabel('Step 2, aside');
    expect(field).not.toBeNull();
    expect(field.value).toBe(storedStep(2).aside);
    expect(buttonByLabel('Step 2, add aside')).toBeNull();
    expect(document.activeElement).not.toBe(field);
  });

  it('reopens Step 1 with its stored purpose word for word', async () => {
    await openPen();
    await clearLeaveCancelReopen(1, 'purpose');
    const field = textareaByLabel('Step 1, purpose');
    expect(field).not.toBeNull();
    expect(field.value).toBe(storedStep(1).purpose);
    expect(buttonByLabel('Step 1, add purpose')).toBeNull();
    expect(document.activeElement).not.toBe(field);
  });

  it('reopens Step 3, which has no aside, behind Add aside after text typed there is cancelled', async () => {
    await openPen();
    await click(buttonByLabel('Step 3, edit this step'));
    await click(buttonByLabel('Step 3, add aside'));
    const field = textareaByLabel('Step 3, aside');
    const li = field.closest('li');
    await setValue(field, 'Keep whisking');
    await leaveField(field);
    expect(textareaByLabel('Step 3, aside')).not.toBeNull();
    await click(buttonByText(li, 'Cancel'));
    await click(buttonByLabel('Step 3, edit this step'));
    expect(textareaByLabel('Step 3, aside')).toBeNull();
    expect(buttonByLabel('Step 3, add aside')).not.toBeNull();
  });
});

// bug-edit-this-step-focus-on-cancel: React reuses the closed step's Edit this step button node as the open
// step's Cancel (both sit at the same place, unkeyed), so focus stayed on a button that now read Cancel.
describe("Edit this step puts focus in the step's lead-in (bug-edit-this-step-focus-on-cancel)", () => {
  async function penOpen() {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    return container;
  }
  const leadIn = (n) => current.container.querySelector(`textarea[aria-label="Step ${n}, lead-in"]`);

  it("lands focus in the lead-in when Edit this step is pressed with the keyboard on the focused button", async () => {
    await penOpen();
    const edit = buttonByLabel('Step 1, edit this step');
    await act(async () => edit.focus());
    await click(edit);
    expect(leadIn(1)).not.toBeNull();
    expect(document.activeElement).toBe(leadIn(1));
  });

  it("lands focus in the lead-in when Edit this step is pressed with a pointer and nothing is focused on the button", async () => {
    await penOpen();
    await click(buttonByLabel('Step 2, edit this step'));
    expect(leadIn(2)).not.toBeNull();
    expect(document.activeElement).toBe(leadIn(2));
  });

  it("still lands focus on Edit this step after Cancel on that step", async () => {
    await penOpen();
    const edit = buttonByLabel('Step 1, edit this step');
    await act(async () => edit.focus());
    await click(edit);
    const li = leadIn(1).closest('li');
    const cancel = buttonByText(li, 'Cancel');
    await act(async () => cancel.focus());
    await click(cancel);
    expect(leadIn(1)).toBeNull();
    expect(document.activeElement).toBe(buttonByLabel('Step 1, edit this step'));
  });
});

// Mark's List row bug-pen-saves-blank-lead-in: the pen stored a step whose lead-in or
// instruction was blank, which the creation editor refuses with Required (Phase 11 D-10).
// A refused Save opens the step it names, marks the field, stands Required after it and
// moves focus into it, exactly as a blank amount does on a row.
describe('bug-pen-saves-blank-lead-in: a step field the pen refuses', () => {
  const field = (label) => current.container.querySelector(`textarea[aria-label="${label}"]`);
  const errors = () => [...current.container.querySelectorAll('.field-error')];
  const statusText = () => [...current.container.querySelectorAll('.form-status')].map((el) => el.textContent).join('');

  async function penWithVersionName() {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await setValue(field('Version name'), 'v2');
    return container;
  }

  // Required stands directly after the field, inside the field's own label, wired to it.
  function expectRequiredAfter(label) {
    const input = field(label);
    expect(input).not.toBeNull();
    expect(document.activeElement).toBe(input);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const found = errors();
    expect(found).toHaveLength(1);
    expect(found[0].textContent).toBe('Required');
    expect(found[0].id).not.toBe('');
    expect(input.getAttribute('aria-describedby')).toBe(found[0].id);
    expect(input.nextElementSibling).toBe(found[0]);
    expect(found[0].parentElement).toBe(input.closest('label'));
  }

  function expectNothingStored() {
    expect(store.createVersion).not.toHaveBeenCalled();
    expect(store.saveVersion).not.toHaveBeenCalled();
  }

  it('U1: a blank lead-in on a closed step opens the step, marks the field and stands Required after it', async () => {
    const container = await penWithVersionName();
    await click(buttonByLabel('Step 1, edit this step'));
    const li = field('Step 1, lead-in').closest('li');
    await setValue(field('Step 1, lead-in'), '');
    await click(buttonByText(li, 'Done'));
    expect(field('Step 1, lead-in')).toBeNull();

    await click(buttonByText(container, 'Save as new version'));

    expectNothingStored();
    expectRequiredAfter('Step 1, lead-in');
    expect(statusText()).toBe('');
    expect(container.querySelector('#version-field-error')).toBeNull();
  });

  it('U2: Save over this version refuses a lead-in of spaces the same way', async () => {
    const container = await penWithVersionName();
    await click(buttonByLabel('Step 1, edit this step'));
    await setValue(field('Step 1, lead-in'), '   ');

    await click(buttonByText(container, 'Save over this version'));

    expectNothingStored();
    expectRequiredAfter('Step 1, lead-in');
  });

  it('U3: a blank instruction is refused, with Required after the instruction', async () => {
    const container = await penWithVersionName();
    await click(buttonByLabel('Step 1, edit this step'));
    await setValue(field('Step 1, instruction'), '');

    await click(buttonByText(container, 'Save as new version'));

    expectNothingStored();
    expectRequiredAfter('Step 1, instruction');
  });

  it('U4: a refused Save opens the step it names and closes the step that was open', async () => {
    const container = await penWithVersionName();
    await click(buttonByLabel('Step 1, edit this step'));
    await setValue(field('Step 1, lead-in'), '');
    await click(buttonByLabel('Step 3, edit this step'));
    expect(field('Step 1, lead-in')).toBeNull();
    expect(field('Step 3, lead-in')).not.toBeNull();

    await click(buttonByText(container, 'Save as new version'));

    expect(field('Step 3, lead-in')).toBeNull();
    expectNothingStored();
    expectRequiredAfter('Step 1, lead-in');
  });

  it('U5: typing one character removes Required, and the next Save stores what was typed', async () => {
    const container = await penWithVersionName();
    await click(buttonByLabel('Step 1, edit this step'));
    await setValue(field('Step 1, lead-in'), '');
    await click(buttonByText(container, 'Save as new version'));
    expectRequiredAfter('Step 1, lead-in');

    await setValue(field('Step 1, lead-in'), 'L');

    expect(errors()).toHaveLength(0);
    expect(field('Step 1, lead-in').hasAttribute('aria-invalid')).toBe(false);
    expect(field('Step 1, lead-in').hasAttribute('aria-describedby')).toBe(false);

    await click(buttonByText(current.container, 'Save as new version'));
    await flush(() => store.createVersion.mock.calls.length > 0);

    expect(store.createVersion).toHaveBeenCalledTimes(1);
    const child = store.createVersion.mock.calls[0][0];
    expect(child.method.find((step) => step.n === 1).leadIn).toBe('L');
  });

  it('U6: the pen still tells one thing at a time, the version name, then an amount, then a step', async () => {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await click(buttonByLabel('Step 1, edit this step'));
    await setValue(field('Step 1, lead-in'), '');

    await click(buttonByText(container, 'Save as new version'));
    expect(errors()).toHaveLength(1);
    expect(container.querySelector('#version-field-error').textContent).toBe('Enter a version.');
    expect(field('Step 1, lead-in').hasAttribute('aria-invalid')).toBe(false);

    await setValue(field('Version name'), 'v2');
    await setValue(field('Heavy cream, grams'), '');
    await click(buttonByText(container, 'Save as new version'));
    expect(errors()).toHaveLength(1);
    expect(errors()[0].textContent).toBe('Heavy cream needs an amount, or remove it');
    expect(field('Step 1, lead-in').hasAttribute('aria-invalid')).toBe(false);

    expectNothingStored();
  });
});

// The same row, for a target with one side blank. The part that was held is now drawn and
// approved (pen-target-required.html, look-p12-pen-target-required), and these tests assert it:
// Required stands directly after the blank side, inside the chip, wired to the field, and the
// next edit anywhere in the pen takes it away.
describe('bug-pen-saves-blank-lead-in: a target with one side blank', () => {
  const field = (label) => current.container.querySelector(`textarea[aria-label="${label}"]`);
  const errors = () => [...current.container.querySelectorAll('.field-error')];

  function expectNothingStored() {
    expect(store.createVersion).not.toHaveBeenCalled();
    expect(store.saveVersion).not.toHaveBeenCalled();
  }

  async function refuseTargetSide(side) {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await setValue(field('Version name'), 'v2');
    await click(buttonByLabel('Step 1, edit this step'));
    await setValue(field(`Step 1, target 1, ${side}`), '');
    await click(buttonByText(container, 'Save as new version'));
  }

  it('U7: a blank value is refused, nothing is stored, focus is in the value field, and Required stands after it', async () => {
    await refuseTargetSide('value');

    expectNothingStored();
    const value = field('Step 1, target 1, value');
    const label = field('Step 1, target 1, label');
    expect(document.activeElement).toBe(value);
    const found = errors();
    expect(found).toHaveLength(1);
    expect(found[0].textContent).toBe('Required');
    expect(found[0].id).toBe('step-field-error');
    expect(value.getAttribute('aria-invalid')).toBe('true');
    expect(value.getAttribute('aria-describedby')).toBe('step-field-error');
    expect(value.nextElementSibling).toBe(found[0]);
    const chip = value.closest('.target-chip');
    expect(found[0].parentElement).toBe(chip);
    const struck = chip.querySelector('.struck-value');
    expect(struck.textContent).toBe('temp room');
    expect([...chip.children]).toEqual([struck, label, value, found[0]]);
    expect(label.hasAttribute('aria-invalid')).toBe(false);
    expect(label.hasAttribute('aria-describedby')).toBe(false);
  });

  it('U8: a blank label is refused, nothing is stored, focus is in the label field, and Required stands after it', async () => {
    await refuseTargetSide('label');

    expectNothingStored();
    const value = field('Step 1, target 1, value');
    const label = field('Step 1, target 1, label');
    expect(document.activeElement).toBe(label);
    const found = errors();
    expect(found).toHaveLength(1);
    expect(found[0].textContent).toBe('Required');
    expect(found[0].id).toBe('step-field-error');
    expect(label.getAttribute('aria-invalid')).toBe('true');
    expect(label.getAttribute('aria-describedby')).toBe('step-field-error');
    expect(label.nextElementSibling).toBe(found[0]);
    const chip = label.closest('.target-chip');
    expect(found[0].parentElement).toBe(chip);
    expect([...chip.children]).toEqual([label, found[0], value]);
    expect(value.hasAttribute('aria-invalid')).toBe(false);
    expect(value.hasAttribute('aria-describedby')).toBe(false);
  });

  it('U9: typing in the blank side removes Required, and the next Save stores what was typed', async () => {
    await refuseTargetSide('value');
    expect(errors()).toHaveLength(1);

    await setValue(field('Step 1, target 1, value'), 'warm');

    expect(errors()).toHaveLength(0);
    expect(field('Step 1, target 1, value').hasAttribute('aria-invalid')).toBe(false);
    expect(field('Step 1, target 1, value').hasAttribute('aria-describedby')).toBe(false);

    await click(buttonByText(current.container, 'Save as new version'));
    await flush(() => store.createVersion.mock.calls.length > 0);

    expect(store.createVersion).toHaveBeenCalledTimes(1);
    const child = store.createVersion.mock.calls[0][0];
    expect(child.method.find((step) => step.n === 1).targets).toEqual([{ label: 'temp', value: 'warm' }]);
  });

  it('U10: an edit anywhere in the pen removes Required, Version name included', async () => {
    await refuseTargetSide('value');
    expect(errors()).toHaveLength(1);

    await setValue(field('Version name'), 'v3');

    expect(errors()).toHaveLength(0);
    expect(field('Step 1, target 1, value').hasAttribute('aria-invalid')).toBe(false);
  });

  it('U11: a target with both sides blank is never refused, no Required is drawn, and Save drops it', async () => {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await setValue(field('Version name'), 'v2');
    await click(buttonByLabel('Step 1, edit this step'));
    await setValue(field('Step 1, target 1, label'), '');
    await setValue(field('Step 1, target 1, value'), '');

    await click(buttonByText(container, 'Save as new version'));

    expect(errors()).toHaveLength(0);
    await flush(() => store.createVersion.mock.calls.length > 0);
    expect(store.createVersion).toHaveBeenCalledTimes(1);
    const child = store.createVersion.mock.calls[0][0];
    expect(child.method.find((step) => step.n === 1).targets).toEqual([]);
  });

  it('U12: two targets on one step with the second refused, Required stands in the second chip only', async () => {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    await setValue(field('Version name'), 'v2');
    await click(buttonByLabel('Step 2, edit this step'));
    await setValue(field('Step 2, target 2, value'), '');

    await click(buttonByText(container, 'Save as new version'));

    expectNothingStored();
    const value = field('Step 2, target 2, value');
    expect(document.activeElement).toBe(value);
    const found = errors();
    expect(found).toHaveLength(1);
    const chips = [...value.closest('.method-step__open-fields').querySelectorAll('.target-chip')];
    expect(chips).toHaveLength(2);
    expect(found[0].parentElement).toBe(chips[1]);
    expect(value.nextElementSibling).toBe(found[0]);
    expect(chips[0].querySelector('.field-error')).toBeNull();
    for (const textarea of chips[0].querySelectorAll('textarea')) {
      expect(textarea.hasAttribute('aria-invalid')).toBe(false);
    }
  });
});

// bug-pen-step-done-drops-focus: Done's button has no partner in the closed step (a span stands in its
// place), so React removes it, and Remove this step is drawn only while the step is live, so the press
// removes the focused button. Either way focus fell to the page body.
describe('Done and Remove this step keep focus on a drawn control (bug-pen-step-done-drops-focus)', () => {
  async function penOpen() {
    installMatchMedia();
    const container = await mountAt(VERSION_PATH);
    await click(buttonByText(container, 'Next version'));
    return container;
  }
  const leadIn = (label) => current.container.querySelector(`textarea[aria-label="${label}"]`);
  const doneOf = (li) => buttonByText(li.querySelector('.method-step__done-cancel'), 'Done');

  it('A: Done pressed from the keyboard lands focus on that step\'s Edit this step', async () => {
    await penOpen();
    const edit = buttonByLabel('Step 1, edit this step');
    await act(async () => edit.focus());
    await click(edit);
    const li = leadIn('Step 1, lead-in').closest('li');
    const done = doneOf(li);
    await act(async () => done.focus());
    await click(done);
    expect(leadIn('Step 1, lead-in')).toBeNull();
    expect(document.activeElement).toBe(buttonByLabel('Step 1, edit this step'));
  });

  it('B: Done pressed by a pointer, with focus left in the lead-in, lands focus on Edit this step', async () => {
    await penOpen();
    await click(buttonByLabel('Step 2, edit this step'));
    expect(document.activeElement).toBe(leadIn('Step 2, lead-in'));
    await click(doneOf(leadIn('Step 2, lead-in').closest('li')));
    expect(leadIn('Step 2, lead-in')).toBeNull();
    expect(document.activeElement).toBe(buttonByLabel('Step 2, edit this step'));
  });

  it("C: Remove this step keeps the step open and lands focus on its Done, and Done then lands on the step's Edit this step", async () => {
    const container = await penOpen();
    const allulose = [...container.querySelectorAll('.ingredient-table tr')].find((tr) =>
      (tr.getAttribute('aria-label') ?? '').startsWith('Allulose'),
    );
    await click(buttonByText(allulose, 'Remove'));
    await click(buttonByLabel('Step 6, edit this step'));
    const li = leadIn('Step 6, lead-in').closest('li');
    expect(li.querySelector('.method-step__flag').textContent).toContain('uses Allulose, which is removed');
    const remove = buttonByText(li, 'Remove this step');
    await act(async () => remove.focus());
    await click(remove);
    expect(leadIn('Removed step 6, lead-in')).not.toBeNull();
    expect(buttonByText(li, 'Remove this step')).toBeNull();
    expect(document.activeElement).toBe(doneOf(li));
    await click(doneOf(li));
    expect(document.activeElement).toBe(buttonByLabel('Removed step 6, edit this step'));
  });

  // 261122-tqn put its refusal at Save, not at a step's Done, so Done is never refused and a request
  // written by Done cannot be left behind by a refusal. What can go wrong is a request that outlives
  // the Done: a refused Save afterwards must still put focus in the refused field.
  it('D: a refused Save after Done leaves focus in the refused field, not on Edit this step', async () => {
    await penOpen();
    await setValue(leadIn('Version name'), 'v2');
    await click(buttonByLabel('Step 3, edit this step'));
    await setValue(leadIn('Step 3, lead-in'), '');
    await click(doneOf(leadIn('Step 3, lead-in').closest('li')));
    expect(leadIn('Step 3, lead-in')).toBeNull();
    await click(buttonByText(current.container, 'Save as new version'));
    expect(store.createVersion).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(leadIn('Step 3, lead-in'));
  });
});
