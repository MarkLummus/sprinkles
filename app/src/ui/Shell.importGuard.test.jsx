// @vitest-environment jsdom
//
// 261225-041 (TR_Import; it replaces 261011-dz2's refusal of every open pen): a
// recipe pen open with nothing typed (Next version, the record pen, Correct) is
// not in the way of Import, which opens the file chooser. With words typed, the
// press writes them and goes to This device at "Before importing", with no
// chooser; when they can't be written it stays on the page and the notice says
// IMPORT_BLOCKED_STATUS. Shell, the routed wrapper (router.jsx's
// RecipePageForRoute) and RecipePage are mounted whole over the in-memory
// repository stand-in the draft tests use.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route, useLocation, useOutletContext } from 'react-router';

const store = vi.hoisted(() => ({
  drafts: new Map(),
  batches: [],
}));

vi.mock('../store/repository.js', async () => {
  const { oliveOilRecipe, oliveOilVersion } = await import('../data/olive-oil.js');
  return {
    repository: {
      getVersion: async (id) => (id === oliveOilVersion.id ? structuredClone(oliveOilVersion) : undefined),
      listVersions: async () => [structuredClone(oliveOilVersion)],
      listBatchesForVersion: async () => store.batches.map((batch) => structuredClone(batch)),
      getAllBatches: async () => store.batches.map((batch) => structuredClone(batch)),
      getBatch: async (id) => {
        const found = store.batches.find((batch) => batch.id === id);
        return found ? structuredClone(found) : undefined;
      },
      getRecipe: async () => oliveOilRecipe,
      saveBatch: vi.fn(async () => {}),
      saveVersion: vi.fn(async () => {}),
      saveRecipe: vi.fn(async () => {}),
      getDraft: async (versionId) => {
        const found = store.drafts.get(versionId);
        return found ? structuredClone(found) : undefined;
      },
      saveDraft: vi.fn(async (record) => {
        store.drafts.set(record.versionId, structuredClone(record));
      }),
      deleteDraft: vi.fn(async (versionId) => {
        store.drafts.delete(versionId);
      }),
      listDrafts: async () => [...store.drafts.values()].map((record) => structuredClone(record)),
    },
  };
});
// importStore is a stand-in that accepts; restoreAllMocks does not reset a
// factory vi.fn, so mount() clears it.
vi.mock('../store/transfer.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, importStore: vi.fn(async () => ({ ok: true, errors: [], added: { recipes: 1 }, here: {} })) };
});

import { importStore } from '../store/transfer.js';
import { repository } from '../store/repository.js';
import { Shell, IMPORT_BLOCKED_STATUS } from './Shell.jsx';
import { RecipePageForRoute } from '../router.jsx';
import { oliveOilVersion } from '../data/olive-oil.js';
import { augustSecondBatch } from '../data/batch-2026-08-02.js';
import { CatalogFixture } from './catalog.fixtures.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const RECIPE = oliveOilVersion.recipeId;
const VERSION = oliveOilVersion.id;
const VERSION_PATH = `/notebook/${RECIPE}/${VERSION}`;
const BATCH_PATH = `${VERSION_PATH}/batch/${augustSecondBatch.id}`;

let current = null;
let revisionNow = null;
let originalMatchMedia = null;
let chooserClick = null;
let landed = null;

function Device() {
  const location = useLocation();
  landed = { pathname: location.pathname, state: location.state };
  return <p>This device stand-in</p>;
}

function Routed() {
  revisionNow = useOutletContext();
  return <RecipePageForRoute />;
}

function installMatchMedia() {
  Element.prototype.scrollIntoView = vi.fn();
  originalMatchMedia = window.matchMedia;
  window.matchMedia = (query) => {
    const max = query.match(/max-width:\s*([\d.]+)px/);
    const min = query.match(/min-width:\s*([\d.]+)px/);
    let matches = false;
    if (max) matches = 1280 <= Number(max[1]);
    else if (min) matches = 1280 >= Number(min[1]);
    return { matches, media: query, addEventListener() {}, removeEventListener() {} };
  };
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

async function mountAt(path) {
  installMatchMedia();
  importStore.mockClear();
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  await act(async () => {
    root.render(
      <CatalogFixture>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route element={<Shell />}>
              <Route path="/notebook/:recipeId/:versionId" element={<Routed />} />
              <Route path="/notebook/:recipeId/:versionId/batch/:batchId" element={<Routed />} />
              <Route path="/this-device" element={<Device />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </CatalogFixture>,
    );
  });
  await flush(() => buttonByText('Next version') !== null);
  await flush(() => false);
  // Count only the Shell's own chooser call.
  chooserClick = vi.spyOn(current.container.querySelector('input.shell__file-input'), 'click').mockImplementation(() => {});
  return current.container;
}

afterEach(async () => {
  vi.restoreAllMocks();
  if (current) {
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
  }
  if (originalMatchMedia === undefined) delete window.matchMedia;
  else window.matchMedia = originalMatchMedia;
  originalMatchMedia = null;
  delete Element.prototype.scrollIntoView;
  store.drafts.clear();
  store.batches = [];
  landed = null;
});

function buttonByText(text, scope) {
  const root = scope ?? current.container;
  return [...root.querySelectorAll('button')].find((button) => button.textContent.trim() === text) ?? null;
}

async function click(element) {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

async function chooseFile(content) {
  const input = current.container.querySelector('input.shell__file-input');
  Object.defineProperty(input, 'files', { value: [{ text: async () => content }], configurable: true });
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

const headerImport = () => buttonByText('Import', current.container.querySelector('.shell__tools'));
const notice = () => current.container.querySelector('.page-status').textContent;

const LIST = { pathname: '/this-device', state: { importing: true } };

async function type(element, value) {
  const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
  await act(async () => {
    setter.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

const PENS = [
  ['Next version pen', VERSION_PATH, 'Next version', () => current.container.querySelector('form[aria-label="Next version"]') !== null, () => current.container.querySelector('form[aria-label="Next version"] input[type="text"], form[aria-label="Next version"] textarea')],
  ['record pen', VERSION_PATH, 'Record batch', () => buttonByText('Save batch') !== null, () => current.container.querySelector('textarea')],
  ['Correct pen', BATCH_PATH, 'Correct', () => buttonByText('Save batch') !== null, () => current.container.querySelector('textarea')],
];

async function openPen([, path, words, opened]) {
  if (path === BATCH_PATH) store.batches = [structuredClone(augustSecondBatch)];
  await mountAt(path);
  await click(buttonByText(words));
  await flush(opened);
}

describe('Import with a pen open (261225-041)', () => {
  it.each(PENS)('%s with nothing typed: the header Import opens the chooser and the form stays', async (...pen) => {
    await openPen(pen);
    await click(headerImport());
    expect(chooserClick).toHaveBeenCalledTimes(1);
    expect(notice()).toBe('');
    expect(pen[3]()).toBe(true);
  });

  it.each(PENS)('%s with words just typed: they are written and This device opens, with no chooser', async (...pen) => {
    await openPen(pen);
    await type(pen[4](), 'typed before Import');
    expect(store.drafts.size).toBe(0);
    await click(headerImport());
    await flush(() => landed !== null);
    expect(chooserClick).not.toHaveBeenCalled();
    expect(importStore).not.toHaveBeenCalled();
    expect(landed).toEqual(LIST);
    expect([...store.drafts.values()].map((record) => JSON.stringify(record).includes('typed before Import'))).toEqual([true]);
  });

  it('words that can’t be written: the page stays, with the line, and the words are still in the field', async () => {
    const pen = PENS[0];
    await openPen(pen);
    repository.saveDraft.mockImplementationOnce(async () => false);
    await type(pen[4](), 'typed and not written');
    await click(headerImport());
    await flush(() => notice() === IMPORT_BLOCKED_STATUS);
    expect(notice()).toBe(IMPORT_BLOCKED_STATUS);
    expect(landed).toBeNull();
    expect(chooserClick).not.toHaveBeenCalled();
    expect(pen[4]().value).toBe('typed and not written');
  });

  it('after Cancel closes the pen, Import opens the chooser and a chosen file reaches importStore', async () => {
    await mountAt(VERSION_PATH);
    await click(buttonByText('Next version'));
    await flush(() => current.container.querySelector('form[aria-label="Next version"]') !== null);
    await click(buttonByText('Cancel'));
    await flush(() => current.container.querySelector('form[aria-label="Next version"]') === null);

    await click(headerImport());
    expect(chooserClick).toHaveBeenCalledTimes(1);
    await chooseFile('{}');
    expect(importStore).toHaveBeenCalledTimes(1);
    expect(revisionNow).toBe(1);
  });

  it('with no pen ever opened, Import works as before', async () => {
    await mountAt(VERSION_PATH);
    await click(headerImport());
    expect(chooserClick).toHaveBeenCalledTimes(1);
    expect(notice()).toBe('');
    await chooseFile('{}');
    expect(importStore).toHaveBeenCalledTimes(1);
    expect(revisionNow).toBe(1);
  });
});
