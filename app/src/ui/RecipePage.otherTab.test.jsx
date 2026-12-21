// @vitest-environment jsdom
//
// 261220-pyf: one device, two tabs. Tab 1 is a second repository over the device's database, linked to the page's
// repository (tab 2) as BroadcastChannel links two tabs. A save in tab 1 reaches tab 2's recipe page as a read again,
// with no run and no sentence (the maker's own save, in another tab), and a Rename from tab 2 then reads the name as
// it now stands. The page, the provider, the repositories and the engine are real; the central store is the fake.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';

const box = vi.hoisted(() => ({ repo: null }));
vi.mock('../store/repository.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, repository: new Proxy({}, { get: (_, key) => box.repo[key] }) };
});

import { createRepository } from '../store/repository.js';
import { seedIfEmpty } from '../store/seed.js';
import { loadCatalog } from '../store/catalog.js';
import { RecipePageForRoute } from '../router.jsx';
import { CatalogProvider } from './CatalogContext.jsx';
import { createClient } from '../central/client.js';
import { runFirstCopy } from '../central/firstCopy.js';
import { createSync } from '../central/sync.js';
import { fakeCentral } from '../../tests/fake-central.js';
import { DeviceStateProvider } from './DeviceState.jsx';
import { useDeviceState } from './deviceStateContext.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const RECIPE_ID = 'standard-base';
const VERSION_ID = 'standard-base-v2';
const PAGE_PATH = `/notebook/${RECIPE_ID}/${VERSION_ID}`;

let mounted = [];
let originalMatchMedia = null;
let catalog = null;

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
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
});

afterEach(async () => {
  for (const { root, container } of mounted) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => root.unmount());
    container.remove();
  }
  mounted = [];
  if (originalMatchMedia === undefined) delete window.matchMedia;
  else window.matchMedia = originalMatchMedia;
  originalMatchMedia = null;
  delete Element.prototype.scrollIntoView;
});

async function settle(until = () => false, turns = 80) {
  for (let i = 0; i < turns; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    if (until()) return;
  }
}

async function click(element) {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

async function type(element, value) {
  const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
  await act(async () => {
    setter.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

const buttonByText = (scope, text) => [...scope.querySelectorAll('button')].find((button) => button.textContent.trim() === text) ?? null;
const nameOf = (entry) => entry.container.querySelector('.notebook-recipe__name')?.textContent ?? null;
const noticeOf = (entry) => entry.container.querySelector('.page-status')?.textContent ?? null;
const penOf = (entry) => entry.container.querySelector('form[aria-label="Next version"]');
const bandOf = (entry) => entry.container.querySelector('.notebook-recipe');
const nameField = (entry) => bandOf(entry).querySelector('textarea[aria-label="Recipe name"]');

// The browser's BroadcastChannel between two tabs, reduced to its two ends (a message is a clone, comes on a
// microtask, and never to the end that posted it).
function linkedPair() {
  const a = { onmessage: null };
  const b = { onmessage: null };
  a.postMessage = (data) => {
    const copy = structuredClone(data);
    queueMicrotask(() => b.onmessage?.({ data: copy }));
  };
  b.postMessage = (data) => {
    const copy = structuredClone(data);
    queueMicrotask(() => a.onmessage?.({ data: copy }));
  };
  return { a, b };
}

const seen = { value: null };
function Probe() {
  seen.value = useDeviceState();
  return null;
}

// A joined device, its page open in tab 2 under a real provider, and tab 1 over the same database.
async function twoTabs() {
  const central = fakeCentral();
  const tab2 = createRepository();
  await seedIfEmpty(tab2);
  catalog = await loadCatalog(tab2);
  const client = createClient({ transport: central, timeoutMs: 1000 });
  expect(await runFirstCopy({ repository: tab2, client, secureContext: false })).toEqual({ end: 'ready', offline: false });
  const tab1 = createRepository();
  const pair = linkedPair();
  tab1.connectOtherTabs?.(pair.a);
  tab2.connectOtherTabs?.(pair.b);

  const requests = [];
  const counting = createClient({
    transport: async (path, init) => {
      requests.push(path.split('?')[0]);
      return central(path, init);
    },
    timeoutMs: 1000,
  });
  box.repo = tab2;
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const entry = { container, root };
  mounted.push(entry);
  await act(async () => {
    root.render(
      <DeviceStateProvider repository={tab2} client={counting} sleep={async () => {}}>
        <Probe />
        <CatalogProvider initialCatalog={catalog}>
          <MemoryRouter initialEntries={[PAGE_PATH]}>
            <Routes>
              <Route element={<Outlet context={0} />}>
                <Route path="/notebook/:recipeId/:versionId" element={<RecipePageForRoute />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </CatalogProvider>
      </DeviceStateProvider>,
    );
  });
  await settle(() => nameOf(entry) !== null && seen.value?.known === true);
  // The open run has to be over before a test counts requests.
  await settle(() => requests.length > 0 && seen.value.sync.running === false, 80);
  await settle(() => false, 10);
  return { central, client, tab1, tab2, entry, requests };
}

const renameInTab1 = async (tab1, name) => {
  const recipe = await tab1.getRecipe(RECIPE_ID);
  await tab1.saveRecipe({ ...recipe, name }, { expected: recipe });
};

describe('bug-sync-other-tab-page-keeps-old-name: the recipe page follows the other tab\'s save', () => {
  it('a Rename saved in tab 1 shows on tab 2\'s page at once, with no notice and no run', async () => {
    const { tab1, entry, requests } = await twoTabs();
    const before = nameOf(entry);
    const asked = requests.length;
    await renameInTab1(tab1, 'Renamed in tab 1');
    await settle(() => nameOf(entry) === 'Renamed in tab 1');
    expect(before).not.toBe('Renamed in tab 1');
    expect(nameOf(entry)).toBe('Renamed in tab 1');
    expect(noticeOf(entry)).toBe('');
    await act(async () => new Promise((resolve) => setTimeout(resolve, 1200)));
    expect(requests.length).toBe(asked);
  });

  it('a save of another recipe leaves tab 2\'s page as it is: the page is not read again', async () => {
    const { tab1, entry } = await twoTabs();
    const node = entry.container.querySelector('.notebook-recipe__name');
    const other = await tab1.getRecipe('coconut');
    await tab1.saveRecipe({ ...other, name: 'Coconut renamed in tab 1' }, { expected: other });
    await settle(() => false, 20);
    expect(entry.container.querySelector('.notebook-recipe__name')).toBe(node);
  });

  it('under an open pen the typed words and the page stay, nothing is said, and the page shows the save once the pen closes', async () => {
    const { tab1, entry } = await twoTabs();
    const before = nameOf(entry);
    await click(buttonByText(entry.container, 'Next version'));
    await settle(() => penOf(entry) !== null);
    await type(penOf(entry).querySelector('[aria-label="Version name"]'), 'less milk');

    await renameInTab1(tab1, 'Renamed in tab 1');
    await settle(() => false, 20);
    expect(nameOf(entry)).toBe(before);
    expect(penOf(entry).querySelector('[aria-label="Version name"]').value).toBe('less milk');
    expect(noticeOf(entry)).toBe('');

    await click(buttonByText(penOf(entry), 'Cancel'));
    await settle(() => nameOf(entry) === 'Renamed in tab 1');
    expect(nameOf(entry)).toBe('Renamed in tab 1');
    expect(noticeOf(entry)).toBe('');
  });
});

describe('bug-sync-own-rename-filed-as-clash: a Rename from the second tab is not a clash against the device\'s own first Rename', () => {
  it('tab 1 renames and sends, tab 2 renames from its page as it now stands: the Rename goes out at the row\'s rev and nothing is kept', async () => {
    const { client, tab1, tab2, entry } = await twoTabs();
    const engine1 = createSync({ repository: tab1, client, sleep: async () => {}, locks: null, channel: null });
    await renameInTab1(tab1, 'Renamed in tab 1');
    expect((await engine1.run('tab-1')).end).toBe('ok');
    engine1.dispose();
    await settle(() => nameOf(entry) === 'Renamed in tab 1');
    expect(nameOf(entry)).toBe('Renamed in tab 1');

    await click(buttonByText(bandOf(entry), 'Rename'));
    await settle(() => nameField(entry) !== null);
    await type(nameField(entry), 'Renamed in tab 2');
    await click(buttonByText(bandOf(entry), 'Save'));
    await settle(() => nameOf(entry) === 'Renamed in tab 2');

    const waiting = await tab2.waitingChanges();
    expect(waiting).toHaveLength(1);
    expect(waiting[0]).toMatchObject({ tbl: 'recipes', id: RECIPE_ID, baseRev: 2 });
    await act(async () => {
      await seen.value.run('test');
    });
    expect(await tab2.lookAtEntries()).toEqual([]);
    expect((await tab2.getRecipe(RECIPE_ID)).name).toBe('Renamed in tab 2');
  });
});
