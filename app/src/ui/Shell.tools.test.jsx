// @vitest-environment jsdom
//
// 16-12 (D-09, sketch 021 "Option C", sketch 018 decision 45): from 1099 down to 724 the bar holds one Tools
// button, the library's Bar list, in place of Search, Import and Export. From 1100 up Tools is not in the
// markup and the three stand as before; below 724 the bar has no tools. This file holds the closing rules,
// the Import path through the list, the Tab order and the STORE-04 proof that a behind device still Exports
// from the list. A real IndexedDB (fake-indexeddb) holds the device's records, as Shell.behind.test.jsx does,
// and the width is a mutable stand-in behind window.matchMedia that fires 'change' as a real resize does
// (Shell.flyout.test.jsx's). Nothing here is the iPad: jsdom has no layout, no tap and no Magic Keyboard.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { act, useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { Link, MemoryRouter, Routes, Route } from 'react-router';

const box = vi.hoisted(() => ({ repo: null }));
vi.mock('../store/repository.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, repository: new Proxy({}, { get: (_, key) => box.repo[key] }) };
});

import { createRepository } from '../store/repository.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { DATA_VERSION } from '../domain/dataVersion.js';
import { fakeCentral } from '../../tests/fake-central.js';
import { createClient } from '../central/client.js';
import { runFirstCopy } from '../central/firstCopy.js';
import { startNewBuildWatch } from '../offline/newBuild.js';
import { Shell, IMPORT_BLOCKED_STATUS } from './Shell.jsx';
import { useHoldUpdate } from './shellUpdate.js';
import { ThisDevicePage } from './ThisDevicePage.jsx';
import { createSync } from '../central/sync.js';
import { DeviceStateProvider } from './DeviceState.jsx';
import { FirstCopyContext } from './firstCopyContext.js';
import { CatalogFixture } from './catalog.fixtures.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let width = 1024;
let lists = [];
let originalMatchMedia;

function evaluate(query) {
  const max = query.match(/max-width:\s*([\d.]+)px/);
  const min = query.match(/min-width:\s*([\d.]+)px/);
  if (max) return width <= Number(max[1]);
  if (min) return width >= Number(min[1]);
  return false;
}

function installMatchMedia(initialWidth) {
  width = initialWidth;
  lists = [];
  originalMatchMedia = window.matchMedia;
  window.matchMedia = (query) => {
    const list = {
      media: query,
      listeners: new Set(),
      last: evaluate(query),
      get matches() {
        return evaluate(query);
      },
      addEventListener(type, fn) {
        if (type === 'change') list.listeners.add(fn);
      },
      removeEventListener(type, fn) {
        if (type === 'change') list.listeners.delete(fn);
      },
    };
    lists.push(list);
    return list;
  };
}

async function setWidth(next) {
  width = next;
  await act(async () => {
    for (const list of lists) {
      const now = evaluate(list.media);
      if (now !== list.last) {
        list.last = now;
        for (const fn of [...list.listeners]) fn({ matches: now, media: list.media });
      }
    }
  });
}

// A bubble-phase document listener counting Escape, as RecipePage's pen listener does.
let escapeCount = 0;
function EscapeProbe() {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') escapeCount += 1;
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return (
    <p>
      Home page <Link to="/notebook">to the notebook</Link>
    </p>
  );
}

// A routed page holding a typed name that no draft keeps, as a Rename and a new recipe's name do (261225-041).
function HeldName() {
  useHoldUpdate('Save or cancel your changes to Vanilla before updating.');
  return <p>A name is typed</p>;
}

let current = null;
let stopWatch = () => {};
let fakeSW;

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  fakeSW = { calls: [], registerSW: (options) => (fakeSW.calls.push(options), vi.fn()) };
  stopWatch = startNewBuildWatch(fakeSW.registerSW, { doc: new EventTarget(), win: new EventTarget() });
});

afterEach(async () => {
  if (current) {
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
  }
  stopWatch();
  if (originalMatchMedia === undefined) delete window.matchMedia;
  else window.matchMedia = originalMatchMedia;
  originalMatchMedia = undefined;
  vi.restoreAllMocks();
});

// A device that joined: the reference tables seeded, then the whole first copy taken from a central store at
// this build's own data version.
async function joinedDevice() {
  const repository = createRepository();
  for (const name of ['machines', 'styles', 'scales', 'problems']) await repository.seedTableIfEmpty(name, SEED_CATALOG[name]);
  const copy = await runFirstCopy({
    repository,
    client: createClient({ transport: fakeCentral(), timeoutMs: 1000 }),
    limit: 10,
    secureContext: false,
  });
  expect(copy.end).toBe('ready');
  return repository;
}

// A transport that records every request's method and path, over a central store `ahead` of this build (the
// 426 switch) or not.
function spyTransport({ ahead = true } = {}) {
  const central = fakeCentral(ahead ? { dataVersion: DATA_VERSION + 1 } : {});
  const sent = [];
  const transport = async (path, init) => {
    sent.push({ method: init?.method ?? 'GET', path });
    return central(path, init);
  };
  return { transport, sent };
}

async function mountAt(initialWidth, { path = '/', repository = createRepository(), transport, noCopy = false } = {}) {
  installMatchMedia(initialWidth);
  box.repo = repository;
  escapeCount = 0;
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  const shell = (
    <CatalogFixture>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<Shell />}>
            <Route path="/" element={<EscapeProbe />} />
            <Route path="/notebook" element={<p>Notebook page</p>} />
            <Route path="/search" element={<p>Search page</p>} />
            <Route path="/held" element={<HeldName />} />
            <Route path="/notebook/:recipeId/:versionId/edit" element={<p>Editing</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </CatalogFixture>
  );
  // A device with no copy yet: the first-copy context says a central store is there and the copy is not.
  const withCopyState = noCopy ? (
    <FirstCopyContext value={{ central: true, joined: false, Panel: () => <p>Getting your copy</p>, spoken: '' }}>
      {shell}
    </FirstCopyContext>
  ) : (
    shell
  );
  await act(async () => {
    root.render(
      transport ? (
        <DeviceStateProvider repository={repository} client={createClient({ transport, timeoutMs: 1000 })}>
          {withCopyState}
        </DeviceStateProvider>
      ) : (
        withCopyState
      ),
    );
  });
  // The Shell's first read of what holds an Import goes through an IndexedDB open that takes several turns; the tests
  // that press Import wait for it, as a maker's first tap does.
  await repository.listDrafts();
  await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
  return container;
}

async function settled(until, { turns = 400 } = {}) {
  for (let turn = 0; turn < turns; turn += 1) {
    if (until()) return;
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
  }
  throw new Error('the screen did not reach the expected state');
}

const header = () => current.container.querySelector('header.shell__head');
const toolsRow = () => header().querySelector('.shell__tools');
const toolsButton = () => header().querySelector('.sc-barlist > button');
const list = () => current.container.querySelector('.sc-barlist__list');
const listRows = () => [...(list()?.querySelectorAll('a, button') ?? [])].map((row) => row.textContent);
const rowNamed = (name) => [...list().querySelectorAll('a, button')].find((row) => row.textContent === name);
const menu = () => current.container.querySelector('button.shell__menu');
const panel = () => current.container.querySelector('.shell__import-errors');
const panelClose = () => panel().querySelector('button');
const fileInput = () => current.container.querySelector('input.shell__file-input');
const statusItem = () => toolsRow().querySelector(':scope > a.sc-status');
const barWords = () => [...toolsRow().querySelectorAll('a, button')].map((node) => node.textContent);

async function click(element) {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

async function press(target, init) {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  await act(async () => {
    target.dispatchEvent(event);
  });
  return event;
}

async function openList() {
  await click(toolsButton());
}

// Drives the shared hidden file input as a chosen file.
async function chooseFile(content) {
  Object.defineProperty(fileInput(), 'files', { value: [{ text: async () => content }], configurable: true });
  await act(async () => {
    fileInput().dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe('where Tools is in the bar (D-09)', () => {
  it('at 1100 there is no Tools and the three tools stand in the bar', async () => {
    await mountAt(1100);
    expect(toolsButton()).toBeNull();
    expect(header().querySelector('.sc-barlist')).toBeNull();
    expect(header().querySelector('a[href="/search"]').textContent).toBe('Search');
    expect(barWords()).toEqual(['Search', 'Import', 'Export']);
  });

  it('at 1099 the bar holds Tools and none of Search, Import and Export stand outside the list', async () => {
    await mountAt(1099);
    expect(toolsButton().textContent).toBe('Tools');
    expect(barWords()).toEqual(['Tools']);
    expect(header().querySelector('a[href="/search"]')).toBeNull();
    expect(list()).toBeNull();
  });

  // Plan 17-10 moved this test: it used to hold that no status item stands in the bar at 723. On a joined device the
  // item now stands alone in the header's tools there (sketch 021 sync-state-under-724.html); Tools, the Search link,
  // Import and Export are still not in the bar.
  it('at 723 none of Tools, the Search link, Import or Export is in the bar, and the status item stands alone in the tools (the bar below 724 has no other tools)', async () => {
    const repository = await joinedDevice();
    const { transport, sent } = spyTransport();
    await mountAt(723, { repository, transport });
    await settled(() => sent.length >= 1);
    await settled(() => statusItem());
    expect(toolsButton()).toBeNull();
    expect(header().querySelector('.sc-barlist')).toBeNull();
    expect(header().querySelector('a[href="/search"]')).toBeNull();
    expect([...header().querySelectorAll('button')].map((button) => button.textContent)).toEqual([]);
    expect(barWords()).toEqual(['This device, Update needed']);
    expect(toolsRow().firstElementChild).toBe(statusItem());
    // The hidden file input stays in the tools at every width.
    expect(fileInput()).toBeTruthy();
  });

  it('at 723 with no provider the bar has no tools and no status item', async () => {
    await mountAt(723);
    expect(toolsButton()).toBeNull();
    expect(statusItem()).toBeNull();
    expect(barWords()).toEqual([]);
    expect(fileInput()).toBeTruthy();
  });

  it('at 724 Tools stands, with the status item left of it when the device is behind (the cut is 724)', async () => {
    const repository = await joinedDevice();
    const { transport } = spyTransport();
    await mountAt(724, { repository, transport });
    await settled(() => statusItem());
    expect(barWords()).toEqual(['This device, Update needed', 'Tools']);
  });

  it('the list holds Search, Import and Export, with Search leading to /search, and the hidden file input stays outside it', async () => {
    await mountAt(1024);
    await openList();
    expect(toolsButton().getAttribute('aria-expanded')).toBe('true');
    expect(listRows()).toEqual(['Search', 'Import', 'Export']);
    expect(rowNamed('Search').getAttribute('href')).toBe('/search');
    expect(list().contains(fileInput())).toBe(false);
    expect(toolsRow().contains(fileInput())).toBe(true);
  });

  it('on /search the Search row is the current page, and elsewhere it is not', async () => {
    await mountAt(1024, { path: '/search' });
    await openList();
    expect(rowNamed('Search').getAttribute('aria-current')).toBe('page');
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    await mountAt(1024, { path: '/' });
    await openList();
    expect(rowNamed('Search').hasAttribute('aria-current')).toBe(false);
  });

  it('with no copy on the device (first-copy mode) the bar is the wordmark only at 1024: no Tools, no Search, no Import, no Export, and no Places', async () => {
    await mountAt(1024, { noCopy: true });
    expect(toolsButton()).toBeNull();
    expect(header().querySelector('.sc-barlist')).toBeNull();
    expect(header().querySelector('a[href="/search"]')).toBeNull();
    expect(menu()).toBeNull();
    expect(barWords()).toEqual([]);
    expect(header().querySelector('.shell__brand').textContent).toBe('Sprinkles');
    expect(header().querySelector('.shell__brand a')).toBeNull();
    expect(current.container.textContent).toContain('Getting your copy');
  });
});

// A whole press on a node in the measured mouse order (261214-dy6): pointerdown, mousedown, the browser's own
// focus step (nothing focusable at the node: focus goes to the body), pointerup, mouseup, click.
async function wholePressOnNothing(node) {
  const fire = (type) =>
    act(async () => {
      node.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }));
    });
  await fire('pointerdown');
  await fire('mousedown');
  await act(async () => document.activeElement?.blur());
  await fire('pointerup');
  await fire('mouseup');
  await fire('click');
}

describe('the list closes (D-09)', () => {
  it('choosing Search on the Search page closes it and leaves focus on Tools (audit probe 37)', async () => {
    await mountAt(1024, { path: '/search' });
    await openList();
    await act(async () => rowNamed('Search').focus());
    await click(rowNamed('Search'));
    expect(current.container.textContent).toContain('Search page');
    expect(list()).toBeNull();
    expect(document.activeElement).toBe(toolsButton());
  });

  it('choosing Search from the home page lands on the Search page, closes the list, and does not move focus to Tools', async () => {
    await mountAt(1024, { path: '/' });
    await openList();
    await act(async () => rowNamed('Search').focus());
    await click(rowNamed('Search'));
    expect(current.container.textContent).toContain('Search page');
    expect(list()).toBeNull();
    expect(document.activeElement).not.toBe(toolsButton());
  });

  it('a whole press on the page\'s words closes it and leaves focus on Tools (16-UI-REVIEW finding 3)', async () => {
    await mountAt(1024);
    await act(async () => toolsButton().focus());
    await openList();
    expect(list()).toBeTruthy();
    await wholePressOnNothing(current.container.querySelector('main p'));
    expect(list()).toBeNull();
    expect(document.activeElement).toBe(toolsButton());
  });

  it('on a route change', async () => {
    await mountAt(1024);
    await openList();
    expect(list()).toBeTruthy();
    await click(current.container.querySelector('main a[href="/notebook"]'));
    expect(current.container.textContent).toContain('Notebook page');
    expect(list()).toBeNull();
    expect(toolsButton().getAttribute('aria-expanded')).toBe('false');
  });

  it('on widening to 1100, and it does not come back when the window narrows again', async () => {
    await mountAt(1024);
    await openList();
    await setWidth(1100);
    expect(toolsButton()).toBeNull();
    expect(list()).toBeNull();
    await setWidth(1024);
    expect(toolsButton().getAttribute('aria-expanded')).toBe('false');
    expect(list()).toBeNull();
  });

  it('on narrowing to 723, and it does not come back when the window widens again', async () => {
    await mountAt(1024);
    await openList();
    await setWidth(723);
    expect(toolsButton()).toBeNull();
    expect(list()).toBeNull();
    await setWidth(1024);
    expect(toolsButton().getAttribute('aria-expanded')).toBe('false');
    expect(list()).toBeNull();
  });

  it('when the Places fly-out opens', async () => {
    await mountAt(1024);
    await openList();
    await click(menu());
    expect(menu().getAttribute('aria-expanded')).toBe('true');
    expect(list()).toBeNull();
    expect(toolsButton().getAttribute('aria-expanded')).toBe('false');
    // and closing the fly-out does not bring the list back
    await click(menu());
    expect(list()).toBeNull();
  });

  it('when the Import error panel opens, and it does not come back when the panel closes', async () => {
    await mountAt(1024);
    await openList();
    await chooseFile('not json');
    expect(panel()).toBeTruthy();
    expect(list()).toBeNull();
    expect(toolsButton().getAttribute('aria-expanded')).toBe('false');
    await click(panelClose());
    expect(panel()).toBeNull();
    expect(list()).toBeNull();
  });
});

describe('Tools and the Places fly-out are never open together (review round 2 Q6, T-16-56)', () => {
  it('with the fly-out open, pressing Tools closes the fly-out, opens the list and sends focus to Tools, not to Places', async () => {
    await mountAt(1024);
    await click(menu());
    expect(menu().getAttribute('aria-expanded')).toBe('true');
    await click(toolsButton());
    expect(menu().getAttribute('aria-expanded')).toBe('false');
    expect(current.container.querySelector('nav#places').classList.contains('shell__rail--open')).toBe(false);
    expect(current.container.querySelector('.shell__scrim')).toBeNull();
    expect(toolsButton().getAttribute('aria-expanded')).toBe('true');
    expect(listRows()).toEqual(['Search', 'Import', 'Export']);
    expect(document.activeElement).toBe(toolsButton());
    expect(document.activeElement).not.toBe(menu());
  });

  it('then one Escape closes the list and nothing else: the fly-out stays closed, focus is on Tools, and no page listener heard it', async () => {
    await mountAt(1024);
    await click(menu());
    await click(toolsButton());
    await press(document.activeElement, { key: 'Escape' });
    expect(list()).toBeNull();
    expect(menu().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toolsButton());
    expect(escapeCount).toBe(0);
    await press(document.activeElement, { key: 'Escape' });
    expect(escapeCount).toBe(1);
  });

  it('with the list open, opening the fly-out closes the list and the next Escape closes the fly-out alone', async () => {
    await mountAt(1024);
    await click(toolsButton());
    toolsButton().focus();
    await click(menu());
    expect(list()).toBeNull();
    expect(menu().getAttribute('aria-expanded')).toBe('true');
    await press(document.activeElement, { key: 'Escape' });
    expect(menu().getAttribute('aria-expanded')).toBe('false');
    expect(list()).toBeNull();
    expect(document.activeElement).toBe(menu());
    expect(escapeCount).toBe(0);
  });

  it('opening the list closes an open Import error panel, leaving focus on Tools, and one Escape closes the list alone', async () => {
    await mountAt(1024);
    await chooseFile('not json');
    expect(panel()).toBeTruthy();
    panelClose().focus();
    await click(toolsButton());
    expect(panel()).toBeNull();
    expect(toolsButton().getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(toolsButton());
    await press(document.activeElement, { key: 'Escape' });
    expect(list()).toBeNull();
    expect(escapeCount).toBe(0);
  });

  it('at no moment do two capture-phase Escape listeners stand on the document, whichever of the three opens over another', async () => {
    const standing = new Set();
    let peak = 0;
    const originalAdd = document.addEventListener.bind(document);
    const originalRemove = document.removeEventListener.bind(document);
    vi.spyOn(document, 'addEventListener').mockImplementation((type, fn, options) => {
      if (type === 'keydown' && options === true) {
        standing.add(fn);
        peak = Math.max(peak, standing.size);
      }
      return originalAdd(type, fn, options);
    });
    vi.spyOn(document, 'removeEventListener').mockImplementation((type, fn, options) => {
      if (type === 'keydown' && options === true) standing.delete(fn);
      return originalRemove(type, fn, options);
    });
    await mountAt(1024);
    // the fly-out, then Tools over it
    await click(menu());
    expect(standing.size).toBe(1);
    await click(toolsButton());
    expect(standing.size).toBe(1);
    // the list, then the fly-out over it
    await click(menu());
    expect(standing.size).toBe(1);
    expect(list()).toBeNull();
    await click(menu());
    // the list, then the Import error panel over it
    await click(toolsButton());
    expect(standing.size).toBe(1);
    await chooseFile('not json');
    expect(panel()).toBeTruthy();
    expect(standing.size).toBe(1);
    // the panel, then Tools over it
    await click(toolsButton());
    expect(panel()).toBeNull();
    expect(standing.size).toBe(1);
    toolsButton().focus();
    await press(toolsButton(), { key: 'Escape' });
    expect(standing.size).toBe(0);
    expect(peak).toBe(1);
  });
});

describe('Import from the list runs the bar\'s own path (review K58)', () => {
  it('closes the list, clicks the file input inside the same tap, and leaves focus on Tools', async () => {
    await mountAt(1024);
    const chooser = vi.spyOn(fileInput(), 'click').mockImplementation(() => {});
    await openList();
    let calledBeforeTheTapReturned = -1;
    await act(async () => {
      rowNamed('Import').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      // Still inside the tap: no timer, no effect, no await has run.
      calledBeforeTheTapReturned = chooser.mock.calls.length;
    });
    expect(calledBeforeTheTapReturned).toBe(1);
    expect(chooser).toHaveBeenCalledTimes(1);
    expect(list()).toBeNull();
    expect(document.activeElement).toBe(toolsButton());
  });

  it('a refused file opens the Import error panel, and its Close puts focus on Tools', async () => {
    await mountAt(1024);
    await openList();
    await click(rowNamed('Import'));
    await chooseFile('not json');
    expect(panel()).toBeTruthy();
    panelClose().focus();
    await click(panelClose());
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(toolsButton());
  });

  it('with a name typed that no draft keeps the page notice comes, and the file input is not clicked', async () => {
    await mountAt(1024, { path: '/held' });
    const chooser = vi.spyOn(fileInput(), 'click').mockImplementation(() => {});
    await openList();
    await click(rowNamed('Import'));
    expect([...current.container.querySelectorAll('.page-status')].map((node) => node.textContent)).toEqual([IMPORT_BLOCKED_STATUS]);
    expect(chooser).not.toHaveBeenCalled();
    expect(list()).toBeNull();
    expect(document.activeElement).toBe(toolsButton());
  });

  it('on an edit path with nothing typed the file input is clicked and no notice comes', async () => {
    await mountAt(1024, { path: '/notebook/r1/v1/edit' });
    const chooser = vi.spyOn(fileInput(), 'click').mockImplementation(() => {});
    await openList();
    await click(rowNamed('Import'));
    expect([...current.container.querySelectorAll('.page-status')].map((node) => node.textContent)).toEqual(['']);
    expect(chooser).toHaveBeenCalledTimes(1);
  });
});

describe('Export from the list', () => {
  const stubDownload = () => {
    const blobs = [];
    const downloads = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => (blobs.push(blob), 'blob:tools'));
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click() {
      downloads.push(this.download);
    });
    return { blobs, downloads };
  };
  const readBlob = (blob) =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsText(blob);
    });

  it('closes the list, leaves focus on Tools, and hands the file over as the bar\'s Export does', async () => {
    await mountAt(1024);
    const { blobs, downloads } = stubDownload();
    await openList();
    await click(rowNamed('Export'));
    await settled(() => blobs.length === 1);
    expect(list()).toBeNull();
    expect(document.activeElement).toBe(toolsButton());
    expect(downloads).toEqual(['sprinkles-store.json']);
  });

  it('[STORE-04] on a behind device at 1024, Export from the Tools list produces sprinkles-store.json holding the device\'s records, no request but GET reaches /api, and the status item still reads Update needed', async () => {
    const repository = await joinedDevice();
    const { transport, sent } = spyTransport();
    await mountAt(1024, { repository, transport });
    await settled(() => statusItem());
    const { blobs, downloads } = stubDownload();

    await openList();
    await click(rowNamed('Export'));
    await settled(() => blobs.length === 1);

    expect(downloads).toEqual(['sprinkles-store.json']);
    const file = JSON.parse(await readBlob(blobs[0]));
    expect(file.recipes.length).toBe((await repository.listRecipes()).length);
    expect(file.recipes.length).toBeGreaterThan(0);
    expect(file.versions.length).toBe((await repository.listVersions()).length);
    expect(file.batches.length).toBe((await repository.getAllBatches()).length);
    expect(sent.length).toBeGreaterThan(0);
    expect(sent.every((request) => request.method === 'GET' && request.path.startsWith('/api/'))).toBe(true);
    const words = [...statusItem().childNodes].filter((node) => !node.classList?.contains('sc-status__name')).map((node) => node.textContent).join('');
    expect(words).toBe('Update needed');
  });
});

describe('the Tab order (D-09)', () => {
  // The bar's stops in document order, as the browser walks them: every link and button that carries a
  // tabindex of 0 (the file input is -1 and hidden).
  const stops = () =>
    [...header().querySelectorAll('a[href], button')]
      .filter((node) => node.getAttribute('tabindex') === '0')
      .map((node) => node.getAttribute('aria-label') ?? node.textContent);

  it('closed: Places, Sprinkles, the status item, Update (when offered), Tools', async () => {
    const repository = await joinedDevice();
    const { transport } = spyTransport();
    await mountAt(1024, { repository, transport });
    await settled(() => statusItem());
    expect(stops()).toEqual(['Places', 'Sprinkles', 'This device, Update needed', 'Tools']);
    await act(async () => fakeSW.calls[0].onNeedRefresh());
    expect(stops()).toEqual(['Places', 'Sprinkles', 'This device, Update needed', 'Update', 'Tools']);
  });

  it('open: Tools, Search, Import, Export, then the page', async () => {
    await mountAt(1024);
    await openList();
    expect(stops()).toEqual(['Places', 'Sprinkles', 'Tools', 'Search', 'Import', 'Export']);
    // the page follows the list's last row in the document
    const firstOfPage = current.container.querySelector('main a[href="/notebook"]');
    expect(rowNamed('Export').compareDocumentPosition(firstOfPage) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('the list takes no arrow keys', async () => {
    await mountAt(1024);
    await openList();
    toolsButton().focus();
    const arrow = await press(toolsButton(), { key: 'ArrowDown' });
    expect(arrow.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(toolsButton());
  });
});

// The recheck's note (261225-041): another window's send raises no store or draft signal here, only the engine's count.
describe('another window sends what was in the way of an Import (261225-041)', () => {
  // A joined device with one renamed recipe, this window with no connection, and a second window that has one.
  async function twoWindows(path) {
    const central = fakeCentral();
    const repository = createRepository();
    for (const name of ['machines', 'styles', 'scales', 'problems']) await repository.seedTableIfEmpty(name, SEED_CATALOG[name]);
    expect((await runFirstCopy({ repository, client: createClient({ transport: central, timeoutMs: 1000 }), secureContext: false })).end).toBe('ready');
    const [recipe] = await repository.listRecipes();
    await repository.saveRecipe({ ...recipe, name: 'Renamed here' });
    installMatchMedia(1024);
    box.repo = repository;
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    current = { container, root };
    const offline = createClient({ transport: async () => { throw new TypeError('Failed to fetch'); }, timeoutMs: 1000 });
    await act(async () => {
      root.render(
        <CatalogFixture>
          <DeviceStateProvider repository={repository} client={offline} sleep={async () => {}}>
            <MemoryRouter initialEntries={[path]}>
              <Routes>
                <Route element={<Shell />}>
                  <Route path="/" element={<p><Link to="/this-device" state={{ importing: true }}>List</Link></p>} />
                  <Route path="/this-device" element={<ThisDevicePage />} />
                </Route>
              </Routes>
            </MemoryRouter>
          </DeviceStateProvider>
        </CatalogFixture>,
      );
    });
    await settled(() => container.textContent.includes('Offline'));
    const send = async () => {
      const second = createRepository();
      const other = createSync({ repository: second, client: createClient({ transport: central, timeoutMs: 1000 }), sleep: async () => {} });
      await act(async () => {
        expect((await other.run()).end).toBe('ok');
      });
      expect(await second.unsentForImport()).toBe(0);
      other.dispose();
    };
    return { container, send };
  }
  const chooserSpy = () => vi.spyOn(fileInput(), 'click').mockImplementation(() => {});
  const sectionText = (container) => [...container.querySelectorAll('.sc-section')].map((node) => node.textContent).join(' ');
  const sectionImport = (container) => [...container.querySelectorAll('.sc-section .sc-acts button')].find((button) => button.textContent === 'Import') ?? null;

  it('with This device open: the row leaves by itself and Import there opens the chooser', async () => {
    const { container, send } = await twoWindows('/');
    const chooser = chooserSpy();
    await settled(() => container.querySelector('.sc-barlist > button') !== null);
    await openList();
    await click(rowNamed('Import'));
    await settled(() => sectionText(container).includes('Not sent yet.'));
    expect(chooser).not.toHaveBeenCalled();
    await send();
    await settled(() => sectionImport(container) !== null);
    expect(sectionText(container)).not.toContain('Not sent yet.');
    await click(sectionImport(container));
    expect(chooser).toHaveBeenCalledTimes(1);
  });

  it('with This device opened fresh after the send: the section offers Import, and it opens the chooser', async () => {
    const { container, send } = await twoWindows('/');
    const chooser = chooserSpy();
    await send();
    await act(async () => new Promise((resolve) => setTimeout(resolve, 50)));
    await click(container.querySelector('main a[href="/this-device"]'));
    await settled(() => sectionImport(container) !== null);
    await click(sectionImport(container));
    expect(chooser).toHaveBeenCalledTimes(1);
  });
});
