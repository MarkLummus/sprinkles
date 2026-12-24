// @vitest-environment jsdom
//
// 15-13 (T-15-43): CreationPage hands its save's own promise to the writer, so a
// flush that lands while Save is out waits for the save instead of reporting the
// held record written. Real store, real page; only the save is held by hand.
import 'fake-indexeddb/auto';
import { StrictMode, act } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Outlet, Route, Routes, useLocation } from 'react-router';

import { repository } from '../store/repository.js';
import { seedIfEmpty } from '../store/seed.js';
import { loadCatalog } from '../store/catalog.js';
import { RecipePageForRoute } from '../router.jsx';
import { CreationRoute } from './CreationRoute.jsx';
import { CatalogProvider } from './CatalogContext.jsx';
import { flushAllKeptDrafts } from './useKeptDraft.js';
import { blankCreateDraft, buildDraftRecord } from '../domain/draft.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const RECIPE_ID = 'r-flush-1';
const VERSION_ID = 'v-flush-1';
const NOW = '2026-11-15T10:00:00.000Z';

let tab = null;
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

// The store is real, so a wait is real time: each turn lets fake-indexeddb run.
async function settle(until = () => false, turns = 80) {
  for (let i = 0; i < turns; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    if (until()) return;
  }
}

async function openEditor(catalog) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  tab = { container, root, location: null };
  function Where() {
    tab.location = useLocation();
    return null;
  }
  await act(async () => {
    root.render(
      <StrictMode>
        <CatalogProvider initialCatalog={catalog}>
          <MemoryRouter initialEntries={['/notebook/new']}>
            <Where />
            <Routes>
              <Route element={<Outlet context={0} />}>
                <Route path="/notebook/new" element={<CreationRoute />} />
                <Route path="/notebook/:recipeId/:versionId" element={<RecipePageForRoute />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </CatalogProvider>
      </StrictMode>,
    );
  });
  await settle(() => tab.container.querySelector('[aria-label="Recipe name"]') !== null);
}

const buttonByText = (text) => [...tab.container.querySelectorAll('button')].find((button) => button.textContent.trim() === text) ?? null;

beforeEach(async () => {
  installMatchMedia();
  await seedIfEmpty(repository);
  for (const record of await repository.listDrafts()) {
    // eslint-disable-next-line no-await-in-loop
    await repository.deleteDraft(record.versionId, record.kind);
  }
  // The smallest creation Save accepts: one unplaced Sucrose row at 150 g.
  const payload = {
    ...blankCreateDraft({ recipeId: RECIPE_ID, versionId: VERSION_ID, name: 'Vanilla' }),
    rows: [{ id: 'row-a', libraryId: 'sucrose', portions: [{ step: 1, grams: '150' }] }],
  };
  await repository.saveDraft(buildDraftRecord({ versionId: VERSION_ID, kind: 'create', payload, now: NOW }));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await act(async () => tab.root.unmount());
  tab.container.remove();
  tab = null;
  window.matchMedia = originalMatchMedia;
  delete Element.prototype.scrollIntoView;
});

describe('a creation Save in progress is waited for by a flush (T-15-43)', () => {
  it('flushAllKeptDrafts stays unresolved while the save is out, then resolves true once it succeeded', async () => {
    const catalog = await loadCatalog(repository);
    const realCreate = repository.createRecipeWithVersion.bind(repository);
    let release = null;
    vi.spyOn(repository, 'createRecipeWithVersion').mockImplementation(
      (args) =>
        new Promise((resolve, reject) => {
          release = () => realCreate(args).then(resolve, reject);
        }),
    );
    await openEditor(catalog);

    await act(async () => {
      buttonByText('Save').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    await settle(() => release !== null);
    expect(release).not.toBeNull();

    let flushed;
    flushAllKeptDrafts().then((value) => {
      flushed = value;
    });
    await settle(() => flushed !== undefined, 10);
    expect(flushed).toBeUndefined();

    await act(async () => {
      release();
    });
    await settle(() => flushed !== undefined);
    expect(flushed).toBe(true);
    await settle(() => tab.location.pathname !== '/notebook/new');
    expect(tab.location.pathname).toBe(`/notebook/${RECIPE_ID}/${VERSION_ID}`);
  });
});
