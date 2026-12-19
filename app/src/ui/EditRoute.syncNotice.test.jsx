// @vitest-environment jsdom
//
// 17-12 Task 3 (SYNC-06, K67, E26): the edit route holds its version against a pulled change for as long as it is
// mounted, and says what it has to say in CreationPage's own page notice, so the route has exactly one .page-status
// and imports nothing from the router file. The engine's applied state is a hand-made context value; the route,
// the repository and the open-pen registry are real, over a store of its own for each case.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { act, useMemo, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router';

const box = vi.hoisted(() => ({ repo: null }));
vi.mock('../store/repository.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, repository: new Proxy({}, { get: (_, key) => box.repo[key] }) };
});

import { createRepository } from '../store/repository.js';
import { seedIfEmpty } from '../store/seed.js';
import { loadCatalog } from '../store/catalog.js';
import { EditRoute } from './EditRoute.jsx';
import source from './EditRoute.jsx?raw';
import { CatalogProvider } from './CatalogContext.jsx';
import { DeviceStateContext } from './deviceStateContext.js';
import { PageNoticeContext } from './PageNotice.jsx';
import { openPenVersionIds } from './openPens.js';
import { CLASH_NOTICE, PEN_NOTICE, UPDATED_NOTICE } from './useSyncNotice.js';
import { createRecipe } from '../domain/newRecipe.js';
import { rowFromLibraryRecord } from '../domain/versionRow.js';
import { library } from '../data/library.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const RECIPE_ID = 'r-vanilla-sync';
const VERSION_ID = 'v-vanilla-sync';
const PAGE_PATH = `/notebook/${RECIPE_ID}/${VERSION_ID}`;
const EDIT_PATH = `${PAGE_PATH}/edit`;
const NOW = '2026-10-09T12:00:00.000Z';
const NOTHING = { revision: 0, recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] };

const control = { set: null };
function FakeDevice({ children }) {
  const [applied, setApplied] = useState(NOTHING);
  control.set = setApplied;
  const value = useMemo(() => ({ behind: false, waiting: 0, known: true, sync: { applied }, run: () => {} }), [applied]);
  return <DeviceStateContext value={value}>{children}</DeviceStateContext>;
}

const rise = (lists) =>
  act(async () => {
    control.set((previous) => ({ ...NOTHING, ...lists, revision: previous.revision + 1 }));
  });

let mounted = [];
let originalMatchMedia = null;
let catalog = null;
// What the Shell's registrar is given and lets go of, as the Shell's own would be.
const shell = { announces: [], released: 0 };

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

async function settle(until = () => false, turns = 80) {
  for (let i = 0; i < turns; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    if (until()) return;
  }
}

const shellRegistrar = (announce) => {
  shell.announces.push(announce);
  return () => {
    shell.released += 1;
  };
};

async function mountRoute() {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const entry = { container, root };
  mounted.push(entry);
  await act(async () => {
    root.render(
      <FakeDevice>
        <PageNoticeContext value={shellRegistrar}>
          <CatalogProvider initialCatalog={catalog}>
            <MemoryRouter initialEntries={[EDIT_PATH]}>
              <Routes>
                <Route path="/notebook/:recipeId/:versionId/edit" element={<EditRoute />} />
                <Route path="/notebook/:recipeId/:versionId" element={<p data-landed>the page</p>} />
              </Routes>
            </MemoryRouter>
          </CatalogProvider>
        </PageNoticeContext>
      </FakeDevice>,
    );
  });
  await settle(() => entry.container.querySelector('[aria-label="Recipe name"]') !== null);
  return entry;
}

const noticeOf = (entry) => entry.container.querySelector('.page-status')?.textContent ?? null;
const buttonByText = (scope, text) => [...scope.querySelectorAll('button')].find((button) => button.textContent.trim() === text) ?? null;

async function storeVanilla() {
  const rows = [
    rowFromLibraryRecord({ id: 'wholeMilk', entry: library.wholeMilk }, { id: 'row-a', grams: 500 }),
    rowFromLibraryRecord({ id: 'sucrose', entry: library.sucrose }, { id: 'row-b', grams: 100 }),
  ];
  const { recipe, version } = createRecipe(
    { name: 'Vanilla', versionLabel: 'Version 1', rows },
    { recipeId: RECIPE_ID, versionId: VERSION_ID, now: NOW },
  );
  await box.repo.createRecipeWithVersion({ recipe, version });
}

beforeEach(async () => {
  shell.announces = [];
  shell.released = 0;
  installMatchMedia();
  globalThis.indexedDB = new IDBFactory();
  box.repo = createRepository();
  await seedIfEmpty(box.repo);
  catalog = await loadCatalog(box.repo);
  await storeVanilla();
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

describe('the edit route holds its version and its recipe (SYNC-06, 261218-ppi)', () => {
  it('registers versions:<id> and recipes:<id> while mounted, no bare id, and lets both go on unmount (261218-ppi)', async () => {
    expect(openPenVersionIds().has(`versions:${VERSION_ID}`)).toBe(false);
    const entry = await mountRoute();
    expect(openPenVersionIds().has(`versions:${VERSION_ID}`)).toBe(true);
    expect(openPenVersionIds().has(`recipes:${RECIPE_ID}`)).toBe(true);
    expect(openPenVersionIds().has(VERSION_ID)).toBe(false);
    await act(async () => entry.root.unmount());
    mounted = mounted.filter((other) => other !== entry);
    entry.container.remove();
    await settle(() => !openPenVersionIds().has(`versions:${VERSION_ID}`) && !openPenVersionIds().has(`recipes:${RECIPE_ID}`));
    expect(openPenVersionIds().has(`versions:${VERSION_ID}`)).toBe(false);
    expect(openPenVersionIds().has(`recipes:${RECIPE_ID}`)).toBe(false);
  });
});

describe('the edit route speaks through CreationPage\'s own notice (K67, E26)', () => {
  it('with its version held it says the pen notice there, and the route has exactly one .page-status', async () => {
    const entry = await mountRoute();
    expect(entry.container.querySelectorAll('.page-status')).toHaveLength(1);
    expect(noticeOf(entry)).toBe('');
    await rise({ heldRecipeIds: [RECIPE_ID] });
    expect(noticeOf(entry)).toBe(PEN_NOTICE);
    expect(entry.container.querySelectorAll('.page-status')).toHaveLength(1);
  });

  it('a change to another recipe says nothing', async () => {
    const entry = await mountRoute();
    await rise({ heldRecipeIds: ['another-recipe'], recipeIds: ['another-recipe'] });
    expect(noticeOf(entry)).toBe('');
  });

  it('a change applied under the open edit says nothing, and the form is not re-read', async () => {
    const entry = await mountRoute();
    await rise({ recipeIds: [RECIPE_ID] });
    expect(noticeOf(entry)).toBe('');
    expect(entry.container.querySelector('[aria-label="Recipe name"]')).not.toBeNull();
  });

  it('a kept copy for the recipe says the clash sentence', async () => {
    const entry = await mountRoute();
    await rise({ keptRecipeIds: [RECIPE_ID] });
    expect(noticeOf(entry)).toBe(CLASH_NOTICE);
    expect(noticeOf(entry)).not.toBe(UPDATED_NOTICE);
  });

  it('the Shell\'s registrar is still given CreationPage\'s announce, and lets go of it when the route closes', async () => {
    const entry = await mountRoute();
    expect(shell.announces.length).toBeGreaterThan(0);
    expect(typeof shell.announces[shell.announces.length - 1]).toBe('function');
    const letGoBefore = shell.released;
    await act(async () => entry.root.unmount());
    mounted = mounted.filter((other) => other !== entry);
    entry.container.remove();
    expect(shell.released).toBeGreaterThan(letGoBefore);
  });
});

describe('the edit route\'s Save is as it was', () => {
  it('a Save over the version with a held change on screen still goes through and lands on the page', async () => {
    const entry = await mountRoute();
    await rise({ heldRecipeIds: [RECIPE_ID] });
    const nameField = entry.container.querySelector('[aria-label="Recipe name"]');
    const setter = Object.getOwnPropertyDescriptor(nameField instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set;
    await act(async () => {
      setter.call(nameField, 'Vanilla bean');
      nameField.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => {
      buttonByText(entry.container, 'Save').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    await settle(() => entry.container.querySelector('[data-landed]') !== null);
    expect(entry.container.querySelector('[data-landed]')).not.toBeNull();
    expect((await box.repo.getRecipe(RECIPE_ID)).name).toBe('Vanilla bean');
  });
});

describe('the edit route\'s source', () => {
  it('imports nothing from the router file (an import cycle)', () => {
    expect(source).not.toMatch(/router\.jsx|from '\.\.\/router/);
  });

  it('draws no notice of its own: no second page-status anchor', () => {
    expect(source).not.toMatch(/PageStatus/);
    expect(source).not.toMatch(/className="page-status/);
  });
});
