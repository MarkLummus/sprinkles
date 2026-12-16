// @vitest-environment jsdom
//
// 17-12 (SYNC-06, CLASH-02; D-05, D-09, D-10; notices.html): what a recipe's page says when the sync engine applied
// a change that concerns it, and when the page is read again. The engine's applied state is a hand-made context
// value here (the engine itself is plan 17-08's); the page, the repository and the open-pen registry are real.
//
// repository.js opens its connection when its module loads, so the fake must exist before any module that imports
// the repository: this import stays first.
import 'fake-indexeddb/auto';
import { act, useMemo, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';

import { repository } from '../store/repository.js';
import { seedIfEmpty } from '../store/seed.js';
import { loadCatalog } from '../store/catalog.js';
import { RecipePageForRoute } from '../router.jsx';
import { CatalogProvider } from './CatalogContext.jsx';
import { DeviceStateContext } from './deviceStateContext.js';
import { openPenVersionIds } from './openPens.js';
import { CLASH_NOTICE, PEN_NOTICE, UPDATED_NOTICE, useSyncNotice } from './useSyncNotice.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const RECIPE_ID = 'standard-base';
const VERSION_ID = 'standard-base-v2';
const PAGE_PATH = `/notebook/${RECIPE_ID}/${VERSION_ID}`;

const NOTHING = { revision: 0, recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] };

// The device state's value with an applied state the test moves: `rise({ recipeIds: [...] })` raises the revision
// by one and names the recipes in the lists given.
const control = { set: null, applied: NOTHING };
function FakeDevice({ start = NOTHING, children }) {
  const [applied, setApplied] = useState(start);
  control.set = setApplied;
  const value = useMemo(() => ({ behind: false, waiting: 0, known: true, sync: { applied }, run: () => {} }), [applied]);
  return <DeviceStateContext value={value}>{children}</DeviceStateContext>;
}

async function rise(lists) {
  await act(async () => {
    control.set((previous) => ({ ...NOTHING, ...lists, revision: previous.revision + 1 }));
  });
}

let mounted = [];
async function mountInto(tree) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const entry = { container, root };
  mounted.push(entry);
  await act(async () => root.render(tree));
  return entry;
}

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

let originalMatchMedia = null;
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

let catalog = null;
beforeEach(async () => {
  installMatchMedia();
  await seedIfEmpty(repository);
  catalog = await loadCatalog(repository);
});

afterEach(async () => {
  for (const { root, container } of mounted) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => root.unmount());
    container.remove();
  }
  mounted = [];
  control.set = null;
  if (originalMatchMedia === undefined) delete window.matchMedia;
  else window.matchMedia = originalMatchMedia;
  originalMatchMedia = null;
  delete Element.prototype.scrollIntoView;
});

// ---- the hook alone -------------------------------------------------------------------------------------------

const said = [];
const penControl = { set: null };
function Harness({ recipeId = RECIPE_ID, startOpen = false }) {
  const [penOpen, setPenOpen] = useState(startOpen);
  penControl.set = setPenOpen;
  const revision = useSyncNotice({ recipeId, penOpen, announce: (message) => said.push(message) });
  return <p data-revision>{revision}</p>;
}

const revisionOf = (entry) => Number(entry.container.querySelector('[data-revision]').textContent);
const setPen = (open) => act(async () => penControl.set(open));

async function mountHarness(props = {}, start = NOTHING) {
  said.length = 0;
  return mountInto(
    <FakeDevice start={start}>
      <Harness {...props} />
    </FakeDevice>,
  );
}

describe('the words are the board\'s', () => {
  it('the three sentences', () => {
    expect(UPDATED_NOTICE).toBe('Updated from another device.');
    expect(PEN_NOTICE).toBe('Changed on another device. What you typed is kept; the change shows once you save or cancel.');
    expect(CLASH_NOTICE).toBe('Changed on two devices. The last change was kept; the other is saved as a copy.');
  });
});

describe('useSyncNotice, nothing open', () => {
  it('the recipe in recipeIds: "Updated from another device." once and the page revision raised once', async () => {
    const entry = await mountHarness();
    await rise({ recipeIds: [RECIPE_ID] });
    expect(said).toEqual([UPDATED_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('a re-render with the same revision announces nothing (CLASH-02 idempotency)', async () => {
    const entry = await mountHarness();
    await rise({ recipeIds: [RECIPE_ID] });
    await setPen(false);
    await act(async () => control.set((previous) => ({ ...previous })));
    expect(said).toEqual([UPDATED_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('the revision standing at mount raises nothing', async () => {
    const entry = await mountHarness({}, { ...NOTHING, revision: 4, recipeIds: [RECIPE_ID] });
    expect(said).toEqual([]);
    expect(revisionOf(entry)).toBe(0);
  });

  it('another recipe in every list: nothing said, no re-mount', async () => {
    const entry = await mountHarness();
    await rise({ recipeIds: ['other'], keptRecipeIds: ['other'], heldRecipeIds: ['other'] });
    expect(said).toEqual([]);
    expect(revisionOf(entry)).toBe(0);
  });
});

// ---- the recipe page --------------------------------------------------------------------------------------------

async function mountPage() {
  const entry = await mountInto(
    <FakeDevice>
      <CatalogProvider initialCatalog={catalog}>
        <MemoryRouter initialEntries={[PAGE_PATH]}>
          <Routes>
            <Route element={<Outlet context={0} />}>
              <Route path="/notebook/:recipeId/:versionId" element={<RecipePageForRoute />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </CatalogProvider>
    </FakeDevice>,
  );
  await settle(() => entry.container.querySelector('.notebook-recipe__name') !== null);
  return entry;
}

const nameOf = (entry) => entry.container.querySelector('.notebook-recipe__name')?.textContent ?? null;
const noticeOf = (entry) => entry.container.querySelector('.page-status')?.textContent ?? null;

// What another device's change comes as in the store: the recipe renamed.
async function renamedElsewhere(name) {
  const recipe = await repository.getRecipe(RECIPE_ID);
  await repository.saveRecipe({ ...recipe, name });
}

describe('the recipe page, nothing open (tracer)', () => {
  it('a change to the recipe on screen re-mounts the page on the store\'s newer record and says "Updated from another device."', async () => {
    const entry = await mountPage();
    const before = nameOf(entry);
    expect(entry.container.querySelectorAll('.page-status')).toHaveLength(1);
    expect(noticeOf(entry)).toBe('');

    await renamedElsewhere('Standard base, changed elsewhere');
    expect(nameOf(entry)).toBe(before);
    await rise({ recipeIds: [RECIPE_ID] });
    await settle(() => nameOf(entry) === 'Standard base, changed elsewhere');

    expect(nameOf(entry)).toBe('Standard base, changed elsewhere');
    expect(noticeOf(entry)).toBe(UPDATED_NOTICE);
    expect(entry.container.querySelectorAll('.page-status')).toHaveLength(1);
  });

  it('a change to another recipe leaves the page and its notice alone', async () => {
    const entry = await mountPage();
    await rise({ recipeIds: ['some-other-recipe'] });
    expect(noticeOf(entry)).toBe('');
  });
});
