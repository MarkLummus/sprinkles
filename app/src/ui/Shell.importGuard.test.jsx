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
//
// Phase 17.1 (D-08): Import beside another window. That window is a second
// instance of the editing place, over Node's real Web Locks and a real
// BroadcastChannel.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { locks as nodeLocks } from 'node:worker_threads';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route, createBrowserRouter, useLocation, useOutletContext } from 'react-router';
import { RouterProvider } from 'react-router/dom';

const store = vi.hoisted(() => ({
  drafts: new Map(),
  batches: [],
  // What holds an Import back, one row per kept draft, and the unsent changes.
  kept: [],
  unsent: 0,
}));
// Update, offered only where a case says so.
const build = vi.hoisted(() => ({ offered: false, take: async () => 'taken' }));
vi.mock('./useNewBuild.js', () => ({ useNewBuild: () => ({ offered: build.offered, busy: false, refused: false, take: build.take }) }));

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
      keptDrafts: async () => structuredClone(store.kept),
      unsentForImport: async () => store.unsent,
    },
  };
});
// importStore is a stand-in that accepts; restoreAllMocks does not reset a
// factory vi.fn, so mount() clears it.
vi.mock('../store/transfer.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, exportStore: vi.fn(async () => ({})), importStore: vi.fn(async () => ({ ok: true, errors: [], added: { recipes: 1 }, here: {} })) };
});

import { exportStore, importStore } from '../store/transfer.js';
import { repository } from '../store/repository.js';
import { Shell, IMPORT_BLOCKED_STATUS } from './Shell.jsx';
import { RecipePageForRoute } from '../router.jsx';
import { oliveOilVersion } from '../data/olive-oil.js';
import { augustSecondBatch } from '../data/batch-2026-08-02.js';
import { CatalogFixture } from './catalog.fixtures.jsx';
import { ThisDevicePage } from './ThisDevicePage.jsx';
import { createEditingPlace, editingPlace } from './editingPlace.js';
import { DeviceStateContext } from './deviceStateContext.js';
import { FirstCopyContext } from './firstCopyContext.js';
import { FirstCopyPanel } from './FirstCopyPanel.jsx';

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
let width = 1280;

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
    if (max) matches = width <= Number(max[1]);
    else if (min) matches = width >= Number(min[1]);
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
  // The Shell reads the browser's own address after an import; the history cases below leave theirs there.
  window.history.replaceState(null, '', '/');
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

async function unmount() {
  if (!current) return;
  await act(async () => current.root.unmount());
  current.container.remove();
  current = null;
}

afterEach(async () => {
  vi.restoreAllMocks();
  await unmount();
  if (originalMatchMedia === undefined) delete window.matchMedia;
  else window.matchMedia = originalMatchMedia;
  originalMatchMedia = null;
  delete Element.prototype.scrollIntoView;
  store.drafts.clear();
  store.batches = [];
  store.kept = [];
  store.unsent = 0;
  landed = null;
  width = 1280;
  build.offered = false;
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

// The browser's own history, through the data router the app uses: a press adds one step at most, and an Import that
// ends after the maker has left does not take him back.
const KEPT_ROW = { versionId: VERSION, kind: 'plan', fits: true, typedAt: '2026-12-22T09:00:00.000Z', tbl: 'versions', recipeName: 'Olive Oil', versionLabel: 'v1', ordinal: 1, churnDate: null, route: { recipeId: RECIPE, versionId: VERSION, batchId: null } };

async function wait(until = () => false, turns = 40) {
  for (let i = 0; i < turns; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    if (until()) return;
  }
}

async function mountInBrowser(path) {
  installMatchMedia();
  importStore.mockClear();
  window.history.pushState(null, '', path);
  const router = createBrowserRouter([
    {
      element: <Shell />,
      children: [
        { path: '/notebook', element: <p>Notebook stand-in</p> },
        { path: '/notebook/:recipeId/:versionId', element: <Routed /> },
        { path: '/this-device', element: <ThisDevicePage /> },
      ],
    },
  ]);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  await act(async () => {
    root.render(
      <CatalogFixture>
        <RouterProvider router={router} />
      </CatalogFixture>,
    );
  });
  await wait();
  return router;
}

const heading = () => [...current.container.querySelectorAll('.sc-h2')].find((one) => one.textContent === 'Before importing') ?? null;
const at = () => window.location.pathname;
async function back() {
  await act(async () => window.history.back());
  await wait();
}

describe('Import and the Back step (261225-041)', () => {
  it('a second press on the list adds no step, the focus goes to the heading again and Back leaves the list', async () => {
    store.kept = [KEPT_ROW];
    await mountInBrowser(VERSION_PATH);
    const before = window.history.length;
    await click(headerImport());
    await wait(() => heading() !== null);
    expect(window.history.length).toBe(before + 1);
    expect(document.activeElement).toBe(heading());

    await act(async () => current.container.querySelector('h1.sc-h1').focus());
    await click(headerImport());
    await wait(() => document.activeElement === heading());
    expect(document.activeElement).toBe(heading());
    expect(window.history.length).toBe(before + 1);
    await back();
    expect(at()).toBe(VERSION_PATH);
  });

  it('a quick double press on a version page adds one step, and Back returns to the version', async () => {
    store.kept = [KEPT_ROW];
    await mountInBrowser(VERSION_PATH);
    const before = window.history.length;
    await act(async () => {
      headerImport().click();
      headerImport().click();
    });
    await wait(() => heading() !== null);
    await wait();
    expect(at()).toBe('/this-device');
    expect(window.history.length).toBe(before + 1);
    expect(document.activeElement).toBe(heading());
    await back();
    expect(at()).toBe(VERSION_PATH);
  });

  // The press on This device itself, with nothing in the way: the file's read is held open.
  async function chooseHeld() {
    const router = await mountInBrowser('/this-device');
    let finish;
    const input = current.container.querySelector('input.shell__file-input');
    Object.defineProperty(input, 'files', { value: [{ text: () => new Promise((resolve) => { finish = resolve; }) }], configurable: true });
    await act(async () => {
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const end = async () => {
      await act(async () => finish('{}'));
      await wait(() => current.container.querySelector('.shell__import-errors') !== null);
      await wait();
    };
    return { router, end };
  }

  it('an Import that ends after the maker has gone to the Notebook leaves him there, with its panel', async () => {
    const { router, end } = await chooseHeld();
    await act(async () => {
      await router.navigate('/notebook');
    });
    const before = window.history.length;
    await end();
    expect(at()).toBe('/notebook');
    expect(window.history.length).toBe(before);
    expect(current.container.querySelector('.shell__import-errors-title').textContent).toBe('File imported');
  });

  it('one that ends while he is still on This device ends "Before importing"', async () => {
    const { router, end } = await chooseHeld();
    await act(async () => {
      await router.navigate('/this-device', { replace: true, state: { importing: true } });
    });
    await end();
    expect(at()).toBe('/this-device');
    expect(router.state.location.state).toBeNull();
    expect(heading()).toBeNull();
  });
});

// ---- Phase 17.1 (D-08): Import beside another window --------------------------------------------------------------------

const USED = 'Sprinkles is being used in another window. What is typed there is kept.';
const PLACE = 'sprinkles-edit';
let closers = [];

const ask = () => current.container.querySelector('.sc-ask');
const askWords = () => ask()?.querySelector('.sc-ask__words').textContent ?? null;
const askActs = () => [...(ask()?.querySelectorAll('button') ?? [])].map((one) => one.textContent);
const answer = (words) => click(buttonByText(words, ask()));
const placeHeld = async () => (await nodeLocks.query()).held.filter((lock) => lock.name === PLACE).length;
const fileInput = () => current.container.querySelector('input.shell__file-input');

async function eventually(done) {
  await wait(done, 600);
  expect(done()).toBeTruthy();
}

// A second window. `drop(message)` true loses what it says.
function otherWindow({ drop = () => false } = {}) {
  const place = createEditingPlace({ locks: () => nodeLocks });
  const channel = new BroadcastChannel(PLACE);
  const end = { onmessage: null, postMessage: (data) => drop(data) || channel.postMessage(data), close: () => channel.close() };
  channel.onmessage = (event) => end.onmessage?.(event);
  const lost = [];
  closers.push(place.connect({ channel: end, flush: async () => true, onLost: (left) => lost.push(...left) }));
  const own = (release) => {
    if (release) closers.push(release);
    return release;
  };
  return {
    place,
    lost,
    takes: async () => own(await place.takePlace({ putAway: () => ({ kind: 'draft', done: Promise.resolve() }) })),
    takesOver: async () => own(await place.takeOver({})),
  };
}

// The other window with a form open, and this one aware of it.
async function formElsewhere() {
  const other = otherWindow();
  expect(await other.takes()).not.toBeNull();
  await eventually(() => editingPlace.seemsElsewhere());
  return other;
}

// The chooser's two calls on the hidden input. showPicker is not in jsdom.
function chooser() {
  const input = fileInput();
  const picker = vi.fn();
  input.showPicker = picker;
  chooserClick = vi.spyOn(input, 'click').mockImplementation(() => {});
  return picker;
}

// The three places Import is pressed from: how to get there, what shows the row, the Import button, and where its press
// leaves focus.
const FROM = [
  [
    'the bar',
    async () => mountAt(VERSION_PATH),
    async () => {},
    () => headerImport(),
    () => headerImport(),
  ],
  [
    'the Tools list',
    async () => {
      width = 1000;
      await mountAt(VERSION_PATH);
    },
    async () => click(buttonByText('Tools')),
    () => buttonByText('Import'),
    () => buttonByText('Tools'),
  ],
  [
    'This device',
    async () => {
      const router = await mountInBrowser('/this-device');
      await act(async () => {
        await router.navigate('/this-device', { replace: true, state: { importing: true } });
      });
      await eventually(() => buttonByText('Import', current.container.querySelector('main')) !== null);
    },
    async () => {},
    () => buttonByText('Import', current.container.querySelector('main')),
    () => buttonByText('Import', current.container.querySelector('main')),
  ],
];
const pressFrom = async (open, button) => {
  await open();
  await click(button());
};

describe('Import and the editing place (17.1, D-08)', () => {
  beforeEach(() => {
    Object.defineProperty(navigator, 'locks', { value: nodeLocks, configurable: true });
  });
  afterEach(async () => {
    await unmount();
    for (const close of closers.splice(0).reverse()) close();
    await vi.waitFor(async () => expect((await nodeLocks.query()).held).toEqual([]));
    delete navigator.locks;
  });

  // With one window nothing may be awaited before the chooser, or the iPad opens none.
  it.each(FROM)('one window, from %s: the input is clicked before the press’s own click returns', async (_name, mount, open, button) => {
    await mount();
    const picker = chooser();
    await eventually(() => !editingPlace.seemsElsewhere());
    await open();
    let byReturn = null;
    await act(async () => {
      button().click();
      byReturn = chooserClick.mock.calls.length;
    });
    expect([byReturn, picker.mock.calls.length, ask()]).toEqual([1, 0, null]);
  });

  it.each(FROM)('from %s while another window has a form: no chooser, the notice, and Cancel puts focus back', async (_name, mount, open, button, opener) => {
    await mount();
    const picker = chooser();
    const other = await formElsewhere();
    await pressFrom(open, button);
    await eventually(() => ask() !== null);
    expect([askWords(), askActs(), chooserClick.mock.calls.length, picker.mock.calls.length]).toEqual([USED, ['Cancel', 'Use it here'], 0, 0]);
    await answer('Cancel');
    expect([ask(), document.activeElement]).toEqual([null, opener()]);
    expect(other.lost).toEqual([]);
  });

  it.each(FROM)('from %s, Use it here: the chooser opens by showPicker, focus is where the press leaves it and the place is free', async (_name, mount, open, button, opener) => {
    await mount();
    const picker = chooser();
    const other = await formElsewhere();
    await pressFrom(open, button);
    await eventually(() => ask() !== null);
    await answer('Use it here');
    await eventually(() => picker.mock.calls.length === 1);
    await wait();
    expect([chooserClick.mock.calls.length, ask(), document.activeElement, other.lost.length, await placeHeld()]).toEqual([0, null, opener(), 1, 0]);
  });

  it.each([
    ['is missing', (input) => delete input.showPicker],
    ['throws', (input) => input.showPicker.mockImplementation(() => {
      throw new DOMException('too late', 'NotAllowedError');
    })],
  ])('Use it here where showPicker %s: the input is clicked', async (_name, spoil) => {
    await mountAt(VERSION_PATH);
    chooser();
    await formElsewhere();
    await click(headerImport());
    await eventually(() => ask() !== null);
    spoil(fileInput());
    await answer('Use it here');
    await eventually(() => chooserClick.mock.calls.length === 1);
  });

  // The holds are read again after the swap: the other window's draft was written by it, and no signal is heard here.
  it.each([
    ['a kept draft', () => (store.kept = [KEPT_ROW])],
    ['an unsent change', () => (store.unsent = 2)],
  ])('Use it here with %s that was not there before: This device, and no chooser', async (_name, hold) => {
    await mountAt(VERSION_PATH);
    const picker = chooser();
    await formElsewhere();
    await click(headerImport());
    await eventually(() => ask() !== null);
    hold();
    await answer('Use it here');
    await eventually(() => landed !== null);
    expect(landed).toEqual(LIST);
    expect([chooserClick.mock.calls.length, picker.mock.calls.length]).toEqual([0, 0]);
  });

  it('this window’s own Rename with words: the built line first, whatever the other window does', async () => {
    await mountAt(VERSION_PATH);
    const picker = chooser();
    await click(buttonByText('Rename'));
    await eventually(() => current.container.querySelector('textarea[aria-label="Recipe name"]') !== null);
    await type(current.container.querySelector('textarea[aria-label="Recipe name"]'), 'A name typed here');
    const other = otherWindow();
    await act(async () => void (await other.takesOver()));
    await eventually(() => ask() !== null);
    await click(headerImport());
    await eventually(() => notice() === IMPORT_BLOCKED_STATUS);
    expect(notice()).toBe(IMPORT_BLOCKED_STATUS);
    expect(askWords()).not.toBe(USED);
    expect([chooserClick.mock.calls.length, picker.mock.calls.length, landed]).toEqual([0, 0, null]);
  });

  it('the hint says held and nobody holds it: no notice, and the chooser opens by showPicker', async () => {
    await mountAt(VERSION_PATH);
    const picker = chooser();
    const crashed = new BroadcastChannel(PLACE);
    crashed.postMessage({ type: 'held' });
    await eventually(() => editingPlace.seemsElsewhere());
    crashed.close();
    await click(headerImport());
    await eventually(() => picker.mock.calls.length === 1);
    await wait();
    expect([chooserClick.mock.calls.length, ask(), await placeHeld()]).toEqual([0, null, 0]);
  });

  it('with one window a chosen file is written while the place is held, and no longer', async () => {
    await mountAt(VERSION_PATH);
    let during = null;
    importStore.mockImplementationOnce(async () => {
      during = await placeHeld();
      return { ok: true, errors: [], added: { recipes: 1 }, here: {} };
    });
    await click(headerImport());
    await chooseFile('{}');
    await eventually(() => revisionNow === 1);
    await wait();
    expect([during, await placeHeld(), ask()]).toEqual([1, 0, null]);
  });

  it.each([
    ['heard of it', () => false],
    ['heard nothing of it', (message) => message.type === 'held'],
  ])('a file chosen while another window has opened a form, and this one %s: nothing is imported; Use it here imports that file', async (_name, drop) => {
    await mountAt(VERSION_PATH);
    chooser();
    await click(headerImport());
    expect(chooserClick).toHaveBeenCalledTimes(1);
    const other = otherWindow({ drop });
    await other.takes();
    await chooseFile('{"mine":1}');
    await eventually(() => ask() !== null);
    expect([askWords(), askActs(), importStore.mock.calls.length]).toEqual([USED, ['Cancel', 'Use it here'], 0]);
    await answer('Use it here');
    await eventually(() => current.container.querySelector('.shell__import-errors') !== null);
    expect(importStore.mock.calls.map(([, parsed]) => parsed)).toEqual([{ mine: 1 }]);
    expect([document.activeElement, other.lost.length, await placeHeld()]).toEqual([headerImport(), 1, 0]);
  });

  it('a file chosen, then Cancel: nothing is imported and focus is on Import', async () => {
    await mountAt(VERSION_PATH);
    chooser();
    await click(headerImport());
    await formElsewhere();
    await chooseFile('{}');
    await eventually(() => ask() !== null);
    await answer('Cancel');
    expect([ask(), importStore.mock.calls.length, document.activeElement]).toEqual([null, 0, headerImport()]);
  });

  it('Use it here on a chosen file with a draft in the way: This device', async () => {
    await mountAt(VERSION_PATH);
    chooser();
    await click(headerImport());
    await formElsewhere();
    await chooseFile('{}');
    await eventually(() => ask() !== null);
    importStore.mockImplementationOnce(async () => ({ ok: false, inTheWay: true, errors: [] }));
    await answer('Use it here');
    await eventually(() => landed !== null);
    expect(landed).toEqual(LIST);
  });

  // ---- TR_Controls part 1, "Allowed", the bar and Getting your copy ----

  async function mountShell({ sync, firstCopy } = {}) {
    installMatchMedia();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    current = { container, root };
    let at = null;
    function Where() {
      at = useLocation().pathname;
      return <p>Page</p>;
    }
    const shell = (
      <MemoryRouter initialEntries={[VERSION_PATH]}>
        <Routes>
          <Route element={<Shell />}>
            <Route path="*" element={<Where />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    const device = { behind: false, waiting: 0, known: true, sync };
    await act(async () => {
      root.render(
        <CatalogFixture>
          {firstCopy ? <FirstCopyContext value={firstCopy}>{shell}</FirstCopyContext> : <DeviceStateContext value={device}>{shell}</DeviceStateContext>}
        </CatalogFixture>,
      );
    });
    await wait();
    return () => at;
  }

  it('the bar’s other controls are free beside another window’s form: Export, Update, Search, Sprinkles, the places and the sync state', async () => {
    build.offered = true;
    build.take = vi.fn(async () => 'taken');
    const sync = { signedOut: false, failed: false, lookAt: 0, offline: false, sending: false, running: false, held: [], applied: { revision: 0 }, lastResult: null };
    const at = await mountShell({ sync });
    const other = await formElsewhere();
    const head = () => current.container.querySelector('.shell__tools');
    const link = (words) => [...current.container.querySelectorAll('a')].find((one) => one.textContent.trim() === words);
    const quiet = () => expect([ask(), other.lost.length]).toEqual([null, 0]);

    URL.createObjectURL = vi.fn(() => 'blob:export');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    exportStore.mockClear();
    await click(buttonByText('Export', head()));
    await eventually(() => URL.createObjectURL.mock.calls.length === 1);
    quiet();
    await click(buttonByText('Update', head()));
    await eventually(() => build.take.mock.calls.length === 1);
    quiet();

    for (const [words, path] of [['Search', '/search'], ['Sprinkles', '/'], ['Notebook', '/notebook'], ['Recipe book', '/recipe-book'], ['Idea log', '/idea-log'], ['Ingredients', '/ingredients'], ['Kitchen', '/kitchen'], ['Home', '/']]) {
      // eslint-disable-next-line no-await-in-loop
      await click(link(words));
      expect([words, at()]).toEqual([words, path]);
      quiet();
    }
    await click(head().querySelector('a[href="/this-device"]'));
    expect(at()).toBe('/this-device');
    quiet();
    delete URL.createObjectURL;
    delete URL.revokeObjectURL;
  });

  it.each([
    ['Try again', 'stopped', 'retry'],
    ['Start', 'ready', 'reload'],
  ])('Getting your copy is free: %s beside another window’s form', async (words, end, called) => {
    const firstCopy = {
      central: true, joined: false, openedAt: '/', panelAddress: null, spoken: '', run: { phase: 'ended', received: null, total: null, end: { end } },
      start: vi.fn(), retry: vi.fn(), setPanelAddress: vi.fn(), markJoined: vi.fn(), reload: vi.fn(), Panel: FirstCopyPanel, SigninOff: null,
    };
    await mountShell({ firstCopy });
    await formElsewhere();
    await click(buttonByText(words, current.container.querySelector('main')));
    expect([firstCopy[called].mock.calls.length, ask()]).toEqual([1, null]);
  });
});
