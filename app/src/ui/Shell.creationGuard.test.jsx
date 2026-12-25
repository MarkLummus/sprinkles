// @vitest-environment jsdom
//
// 261225-041 (TR_Import; it replaces the refusals of Phase 10 D-10 and Phase 11 D-04): a kept draft, a new recipe's or
// an edit's included, is in the way of Import. The press opens no file chooser and goes to This device at "Before
// importing", which lists it. The Shell knows at the click, without awaiting, from its own last read of what is in the
// way (keptDrafts and unsentForImport), so the chooser opens inside the tap when nothing is. Shell is mounted whole over
// an in-memory repository stand-in; a case may take over those two reads.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route, useLocation, useOutletContext } from 'react-router';

const store = vi.hoisted(() => ({
  drafts: new Map(),
  batches: [],
  unsent: 0,
  // When set, the read of the kept drafts goes through this instead of the map.
  keptReads: null,
  listeners: new Set(),
}));

vi.mock('../store/repository.js', async () => {
  const { oliveOilRecipe, oliveOilVersion } = await import('../data/olive-oil.js');
  const { seedRecipeGroups } = await import('../data/seed-recipes.js');
  const { library } = await import('../data/library.js');
  const groups = seedRecipeGroups;
  return {
    repository: {
      // The Notebook's and the editor's reads.
      getAll: vi.fn(async () => structuredClone(groups.flatMap((group) => group.versions))),
      getAllBatches: vi.fn(async () => structuredClone(groups.flatMap((group) => group.batches))),
      listRecipes: vi.fn(async () => structuredClone(groups.map((group) => group.recipe))),
      listLibrary: vi.fn(async () => Object.entries(library).map(([id, entry]) => ({ id, entry: structuredClone(entry) }))),
      saveDraft: vi.fn(async (record) => {
        store.drafts.set(record.versionId, structuredClone(record));
        for (const listener of [...store.listeners]) listener();
      }),
      deleteDraft: vi.fn(async (versionId) => {
        store.drafts.delete(versionId);
        for (const listener of [...store.listeners]) listener();
      }),
      // What holds an Import back, one row per kept draft.
      keptDrafts: vi.fn(() => (store.keptReads ? store.keptReads() : Promise.resolve([...store.drafts.keys()].map((versionId) => ({ versionId }))))),
      unsentForImport: vi.fn(async () => store.unsent),
      subscribeDraftChange: (listener) => {
        store.listeners.add(listener);
        return () => store.listeners.delete(listener);
      },
      getDraft: async (versionId) => {
        const found = store.drafts.get(versionId);
        return found ? structuredClone(found) : undefined;
      },
      // The version route's reads, as Shell.importGuard.test.jsx has them.
      getVersion: async (id) => (id === oliveOilVersion.id ? structuredClone(oliveOilVersion) : undefined),
      listVersions: async () => [structuredClone(oliveOilVersion)],
      listBatchesForVersion: async () => store.batches.map((batch) => structuredClone(batch)),
      getBatch: async (id) => {
        const found = store.batches.find((batch) => batch.id === id);
        return found ? structuredClone(found) : undefined;
      },
      getRecipe: async () => oliveOilRecipe,
      saveBatch: vi.fn(async () => {}),
      saveVersion: vi.fn(async () => {}),
      saveRecipe: vi.fn(async () => {}),
      listDrafts: vi.fn(async () => [...store.drafts.values()].map((record) => structuredClone(record))),
    },
  };
});
// importStore is a stand-in that accepts; restoreAllMocks does not reset a
// factory vi.fn, so mount() clears it.
vi.mock('../store/transfer.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, importStore: vi.fn(async () => ({ ok: true, errors: [], added: { recipes: 1 }, here: {} })) };
});

import { repository } from '../store/repository.js';
import { importStore } from '../store/transfer.js';
import { Shell, IMPORT_BLOCKED_STATUS } from './Shell.jsx';
import { CatalogFixture } from './catalog.fixtures.jsx';
import { blankCreateDraft, buildDraftRecord } from '../domain/draft.js';
import { NotebookPlace } from './NotebookPlace.jsx';
import { CreationRoute } from './CreationRoute.jsx';
import { RecipePageForRoute } from '../router.jsx';
import { oliveOilVersion } from '../data/olive-oil.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const signal = () => {
  for (const listener of [...store.listeners]) listener();
};

let current = null;
let revisionNow = null;
let originalMatchMedia = null;
let chooserClick = null;

// Every routed page is wrapped so the Outlet's revision (storeRevision) is read.
function Revision({ children }) {
  revisionNow = useOutletContext();
  return children;
}

function Home() {
  return <p>Home stand-in</p>;
}

// A stand-in for the edit route.
function EditStandIn() {
  return <p>Edit stand-in</p>;
}

let landed = null;
function Device() {
  const location = useLocation();
  landed = { pathname: location.pathname, state: location.state };
  return <p>This device stand-in</p>;
}

const VERSION_PATH = `/notebook/${oliveOilVersion.recipeId}/${oliveOilVersion.id}`;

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

async function flush(until = () => false) {
  for (let i = 0; i < 40; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await Promise.resolve();
    });
    if (until()) return;
  }
}

async function mountAt(path = '/', until = () => false) {
  installMatchMedia();
  importStore.mockClear();
  repository.keptDrafts.mockClear();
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
              <Route path="/" element={<Revision><Home /></Revision>} />
              <Route path="/notebook" element={<Revision><NotebookPlace /></Revision>} />
              <Route path="/notebook/new" element={<Revision><CreationRoute /></Revision>} />
              <Route path="/notebook/:recipeId/:versionId" element={<Revision><RecipePageForRoute /></Revision>} />
              <Route path="/notebook/:recipeId/:versionId/edit" element={<Revision><EditStandIn /></Revision>} />
              <Route path="/this-device" element={<Revision><Device /></Revision>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </CatalogFixture>,
    );
  });
  await flush(until);
  await flush();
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
  store.unsent = 0;
  store.keptReads = null;
  store.listeners.clear();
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

function deferred() {
  const handle = {};
  handle.promise = new Promise((resolve, reject) => {
    handle.resolve = resolve;
    handle.reject = reject;
  });
  return handle;
}

// A file whose text() the case resolves later; the change event is dispatched as
// Shell.flyout.test.jsx's chooseFile does, without waiting for the read.
async function chooseDeferredFile() {
  const text = deferred();
  const input = current.container.querySelector('input.shell__file-input');
  Object.defineProperty(input, 'files', { value: [{ text: () => text.promise }], configurable: true });
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  return text;
}

async function settleImport(text, content) {
  await act(async () => {
    text.resolve(content);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  await flush();
}

const headerImport = () => buttonByText('Import', current.container.querySelector('.shell__tools'));
const notices = () => [...current.container.querySelectorAll('.page-status')];
const notice = () => notices()[0].textContent;

function createDraftRecord(name = 'Lemon', ids = { recipeId: 'r-kept', versionId: 'v-kept' }, now = '2026-10-20T08:00:00.000Z') {
  return buildDraftRecord({
    versionId: ids.versionId,
    kind: 'create',
    payload: blankCreateDraft({ recipeId: ids.recipeId, versionId: ids.versionId, name }),
    now,
  });
}

const LIST = { pathname: '/this-device', state: { importing: true } };

async function pressImport() {
  await click(headerImport());
  await flush();
}

// The press went to the list: no chooser, nothing imported, no line.
function expectList() {
  expect(chooserClick).not.toHaveBeenCalled();
  expect(importStore).not.toHaveBeenCalled();
  expect(revisionNow).toBe(0);
  expect(landed).toEqual(LIST);
  expect(notice()).toBe('');
}

function expectChooser() {
  expect(chooserClick).toHaveBeenCalledTimes(1);
  expect(landed).toBeNull();
}

async function type(element, value) {
  const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
  await act(async () => {
    setter.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

const field = (label) => current.container.querySelector(`[aria-label="${label}"]`);

function editDraftRecord(name = 'Vanilla', ids = { recipeId: 'r-vanilla', versionId: 'v-vanilla' }) {
  return buildDraftRecord({
    versionId: ids.versionId,
    kind: 'edit',
    payload: blankCreateDraft({ recipeId: ids.recipeId, versionId: ids.versionId, name }),
    now: '2026-10-21T08:00:00.000Z',
  });
}

const ROUTES = [
  ['Home', '/', () => true],
  ['the Notebook', '/notebook', () => current.container.querySelector('.nb__count') !== null],
  ['the new recipe’s editor', '/notebook/new', () => field('Recipe name') !== null],
  ['a recipe page', VERSION_PATH, () => buttonByText('Next version') !== null],
];

describe('a kept draft is in the way of Import, on every route', () => {
  it.each(ROUTES)('a kept new recipe, pressed on %s: This device opens, with no chooser', async (_name, path, ready) => {
    store.drafts.set('v-kept', createDraftRecord());
    await mountAt(path, ready);
    await pressImport();
    expectList();
  });

  it.each(ROUTES)('a kept edit, pressed on %s: the same', async (_name, path, ready) => {
    store.drafts.set('v-vanilla', editDraftRecord());
    await mountAt(path === '/notebook/new' ? '/' : path, path === '/notebook/new' ? () => true : ready);
    await pressImport();
    expectList();
  });

  it('a kept edit, pressed on its own edit address: the same', async () => {
    store.drafts.set('v-vanilla', editDraftRecord());
    await mountAt('/notebook/r-vanilla/v-vanilla/edit', () => current.container.textContent.includes('Edit stand-in'));
    await pressImport();
    expectList();
  });

  it('a kept Next version draft of a stored version is in the way too', async () => {
    store.drafts.set('v-stored', buildDraftRecord({ versionId: 'v-stored', kind: 'plan', payload: {}, now: '2026-10-20T08:00:00.000Z' }));
    await mountAt('/');
    await pressImport();
    expectList();
  });

  it('unsent changes alone are in the way', async () => {
    store.unsent = 3;
    await mountAt('/');
    await pressImport();
    expectList();
  });

  it('with nothing kept and nothing unsent the chooser opens, on the edit address with nothing typed as well', async () => {
    await mountAt('/notebook/r-vanilla/v-vanilla/edit', () => current.container.textContent.includes('Edit stand-in'));
    await pressImport();
    expectChooser();
    expect(notice()).toBe('');
  });

  it('a first press before that read has settled opens the chooser; the store refuses after the file is chosen', async () => {
    store.drafts.set('v-kept', createDraftRecord());
    store.keptReads = () => new Promise(() => {});
    await mountAt('/');
    await pressImport();
    expectChooser();
  });
});

describe('the Shell reads again what is in the way (261225-041)', () => {
  it('a draft kept after the mount is seen at once, and one that ends lets the chooser open', async () => {
    await mountAt('/');
    await act(async () => {
      await repository.saveDraft(createDraftRecord());
    });
    await flush();
    await act(async () => {
      await repository.deleteDraft('v-kept');
    });
    await flush();
    await pressImport();
    expectChooser();
    chooserClick.mockClear();
    await act(async () => {
      await repository.saveDraft(createDraftRecord());
    });
    await flush();
    await pressImport();
    expectList();
  });

  it('when the page becomes visible it reads again', async () => {
    await mountAt('/');
    store.unsent = 1;
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await flush();
    await pressImport();
    expectList();
  });

  it('only the newest read counts: an older read settling late cannot overwrite a newer one', async () => {
    const pending = [];
    store.keptReads = () => {
      const handle = deferred();
      pending.push(handle);
      return handle.promise;
    };
    await mountAt('/');
    await act(async () => signal());
    await flush();
    expect(pending).toHaveLength(2);
    await act(async () => {
      pending[1].resolve([]);
    });
    await flush();
    await act(async () => {
      pending[0].resolve([{ versionId: 'v-kept' }]);
    });
    await flush();
    await pressImport();
    expectChooser();
  });
});

describe('a typed name that no draft keeps stays on the page (261225-041)', () => {
  it('a name typed for a new recipe: the line, no chooser, no list, the name as typed', async () => {
    await mountAt('/notebook', () => buttonByText('New recipe') !== null);
    await click(buttonByText('New recipe'));
    await type(field('Name'), 'Vanilla');
    await pressImport();
    expect(chooserClick).not.toHaveBeenCalled();
    expect(landed).toBeNull();
    expect(notices()).toHaveLength(1);
    expect(notice()).toBe(IMPORT_BLOCKED_STATUS);
    expect(field('Name').value).toBe('Vanilla');
  });
});

describe('the store decides after the chooser (T-10-12, T-10-32)', () => {
  const REFUSED = { ok: false, inTheWay: true, errors: [] };

  it.each([
    ['a creation started while the file was read', () => createDraftRecord()],
    ['a kept edit appeared after the Shell’s last read', () => editDraftRecord()],
  ])('%s: the store refuses, nothing is imported and This device opens', async (_name, record) => {
    await mountAt('/');
    await pressImport();
    expectChooser();

    const text = await chooseDeferredFile();
    const draft = record();
    store.drafts.set(draft.versionId, draft);
    importStore.mockResolvedValueOnce(REFUSED);
    await settleImport(text, '{}');

    expect(revisionNow).toBe(0);
    expect(current.container.querySelector('.shell__import-errors')).toBeNull();
    expect(landed).toEqual(LIST);
  });

  it('with nothing kept the import goes through', async () => {
    await mountAt('/');
    await pressImport();
    const text = await chooseDeferredFile();
    await settleImport(text, '{}');
    expect(importStore).toHaveBeenCalledTimes(1);
    expect(revisionNow).toBe(1);
    expect(landed).toBeNull();
  });
});
