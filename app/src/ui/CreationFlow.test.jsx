// @vitest-environment jsdom
//
// The creation flow end to end (Phase 10 plan 02, MAKE-04, MAKE-05, MAKE-11):
// the Notebook's New recipe, a name and Start open the creation editor at
// /notebook/new, the draft is kept as typed until Cancel, and Cancel discards
// it. The Notebook and the editor are mounted whole, under StrictMode, over an
// in-memory stand-in for the repository; every write that is not a drafts
// write is a spy the cases prove is never called.
import { StrictMode, act } from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MemoryRouter, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router';

const store = vi.hoisted(() => ({ drafts: new Map(), recipes: [], versions: [] }));

vi.mock('../store/repository.js', async () => {
  const { seedRecipeGroups } = await import('../data/seed-recipes.js');
  const { library } = await import('../data/library.js');
  const groups = seedRecipeGroups;
  return {
    repository: {
      getAll: vi.fn(async () => structuredClone([...groups.flatMap((group) => group.versions), ...store.versions])),
      getAllBatches: vi.fn(async () => structuredClone(groups.flatMap((group) => group.batches))),
      listRecipes: vi.fn(async () => structuredClone([...groups.map((group) => group.recipe), ...store.recipes])),
      listLibrary: vi.fn(async () => Object.entries(library).map(([id, entry]) => ({ id, entry: structuredClone(entry) }))),
      listDrafts: vi.fn(async () => [...store.drafts.values()].map((record) => structuredClone(record))),
      getDraft: vi.fn(async (versionId) => {
        const found = store.drafts.get(versionId);
        return found ? structuredClone(found) : undefined;
      }),
      saveDraft: vi.fn(async (record) => {
        store.drafts.set(record.versionId, structuredClone(record));
      }),
      deleteDraft: vi.fn(async (versionId) => {
        store.drafts.delete(versionId);
      }),
      // The recipe page's reads, so the landing after Save mounts the real page.
      getVersion: vi.fn(async (id) => {
        const found = [...groups.flatMap((group) => group.versions), ...store.versions].find((version) => version.id === id);
        return found ? structuredClone(found) : undefined;
      }),
      listBatchesForVersion: vi.fn(async () => []),
      listVersions: vi.fn(async () => structuredClone([...groups.flatMap((group) => group.versions), ...store.versions])),
      getRecipe: vi.fn(async (id) => {
        const found = [...groups.map((group) => group.recipe), ...store.recipes].find((recipe) => recipe.id === id);
        return found ? structuredClone(found) : undefined;
      }),
      getBatch: vi.fn(async () => undefined),
      // Save's one transaction (MAKE-10): the recipe, the version and the draft's removal.
      createRecipeWithVersion: vi.fn(async ({ recipe, version }) => {
        store.recipes.push(structuredClone(recipe));
        store.versions.push(structuredClone(version));
        store.drafts.delete(version.id);
      }),
      saveVersion: vi.fn(),
      createVersion: vi.fn(),
      putAll: vi.fn(),
      saveRecipe: vi.fn(),
      putAllRecipes: vi.fn(),
      saveBatch: vi.fn(),
      putAllBatches: vi.fn(),
      putAllLibrary: vi.fn(),
      importAll: vi.fn(),
    },
  };
});

import { repository } from '../store/repository.js';
import { PAGE_LOAD_ERROR } from './RecipePage.jsx';
import { NotebookPlace } from './NotebookPlace.jsx';
import { CreationRoute } from './CreationRoute.jsx';
import { EditRoute } from './EditRoute.jsx';
import { DeskOnly } from './DeskOnly.jsx';
import { RecipePageForRoute } from '../router.jsx';
import { CatalogFixture } from './catalog.fixtures.jsx';
import { blankCreateDraft, buildDraftRecord } from '../domain/draft.js';
import { editBase, editSeed } from '../domain/creationSave.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const WRITE_SPIES = [
  'saveVersion',
  'createVersion',
  'putAll',
  'saveRecipe',
  'putAllRecipes',
  'saveBatch',
  'putAllBatches',
  'putAllLibrary',
  'importAll',
];

let current = null;
let location = null;
let navigateTo = null;
let originalMatchMedia = null;
// Every route state the page has been at, in order: the flags are read once and
// replaced with null, so the final state alone no longer shows them.
let stateTrail = [];

function Probe() {
  location = useLocation();
  stateTrail.push(location.state);
  navigateTo = useNavigate();
  return null;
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

async function flush(until = () => false) {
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
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  await act(async () => {
    root.render(
      <StrictMode>
        <CatalogFixture>
          <MemoryRouter initialEntries={[path]}>
            <Probe />
            <Routes>
              <Route element={<Outlet context={0} />}>
                <Route path="/notebook" element={<NotebookPlace />} />
                <Route path="/notebook/new" element={<CreationRoute />} />
                <Route path="/notebook/:recipeId/:versionId" element={<RecipePageForRoute />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </CatalogFixture>
      </StrictMode>,
    );
  });
  await flush();
  return container;
}

afterEach(async () => {
  vi.useRealTimers();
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
  store.recipes.length = 0;
  store.versions.length = 0;
  stateTrail = [];
  vi.clearAllMocks();
});

const root = () => current.container;

function buttonByText(text) {
  return [...root().querySelectorAll('button')].find((button) => button.textContent.trim() === text) ?? null;
}

function field(label) {
  return root().querySelector(`[aria-label="${label}"]`);
}

async function click(element) {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
  await flush();
}

async function type(element, value) {
  const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
  await act(async () => {
    setter.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

function createDraftRecord(name, ids = { recipeId: 'r-kept', versionId: 'v-kept' }) {
  return buildDraftRecord({
    versionId: ids.versionId,
    kind: 'create',
    payload: blankCreateDraft({ recipeId: ids.recipeId, versionId: ids.versionId, name }),
    now: '2026-10-20T08:00:00.000Z',
  });
}

async function startVanilla() {
  await mountAt('/notebook');
  await click(buttonByText('New recipe'));
  await type(field('Name'), 'Vanilla');
  await click(buttonByText('Start'));
  await flush(() => location.pathname === '/notebook/new' && field('Recipe name') !== null);
}

function expectNoRecordWrites() {
  for (const name of WRITE_SPIES) expect(repository[name]).not.toHaveBeenCalled();
}

describe('New recipe, a name and Start open the creation editor (MAKE-04)', () => {
  it('opens the entry with Name focused, and offers no New recipe while it is open', async () => {
    await mountAt('/notebook');
    expect(buttonByText('New recipe')).not.toBeNull();
    await click(buttonByText('New recipe'));
    const form = root().querySelector('form[aria-label="New recipe"]');
    expect(form).not.toBeNull();
    expect(document.activeElement).toBe(field('Name'));
    expect(buttonByText('New recipe')).toBeNull();
    expect([...form.querySelectorAll('button')].map((button) => button.textContent)).toEqual(['Cancel', 'Start']);
    expect(form.querySelector('button[type="submit"]').textContent).toBe('Start');
  });

  it('Cancel closes the entry and returns focus to New recipe', async () => {
    await mountAt('/notebook');
    await click(buttonByText('New recipe'));
    await type(field('Name'), 'Vanilla');
    await click(buttonByText('Cancel'));
    expect(root().querySelector('form[aria-label="New recipe"]')).toBeNull();
    expect(document.activeElement).toBe(buttonByText('New recipe'));
    await click(buttonByText('New recipe'));
    expect(field('Name').value).toBe('');
  });

  it('Start with a blank name does nothing', async () => {
    await mountAt('/notebook');
    await click(buttonByText('New recipe'));
    await type(field('Name'), '   ');
    await click(buttonByText('Start'));
    expect(repository.saveDraft).not.toHaveBeenCalled();
    expect(location.pathname).toBe('/notebook');
  });

  it('Start writes one name-only create draft, then opens the editor with the name and Version 1', async () => {
    await startVanilla();

    expect(repository.saveDraft).toHaveBeenCalledTimes(1);
    const record = repository.saveDraft.mock.calls[0][0];
    expect(record.kind).toBe('create');
    expect(record.payload.name).toBe('Vanilla');
    expect(record.payload.versionLabel).toBe('Version 1');
    expect(record.payload.recipeId).not.toBe('');
    expect(record.payload.versionId).not.toBe('');
    expect(record.payload.recipeId).not.toBe(record.payload.versionId);
    expect(record.versionId).toBe(record.payload.versionId);

    expect(location.pathname).toBe('/notebook/new');
    expect(location.pathname).not.toContain(record.versionId);
    expect(stateTrail).toContainEqual({ started: true });
    expect(location.state).toBeNull();
    expect(field('Recipe name').value).toBe('Vanilla');
    expect(field('Version name').value).toBe('Version 1');
    expect(root().textContent).toContain('New recipe · draft');
    expect(buttonByText('Save')).not.toBeNull();
    expect(root().textContent).not.toContain('Sheet code');
    expect(buttonByText('Cancel')).not.toBeNull();
    expectNoRecordWrites();
  });

  it('Cancel deletes the draft and returns to the Notebook, which offers New recipe again', async () => {
    await startVanilla();
    const { versionId } = repository.saveDraft.mock.calls[0][0];

    await click(buttonByText('Cancel'));
    await flush(() => location.pathname === '/notebook' && buttonByText('New recipe') !== null);

    expect(repository.deleteDraft).toHaveBeenCalledTimes(1);
    expect(repository.deleteDraft).toHaveBeenCalledWith(versionId, 'create');
    expect(store.drafts.size).toBe(0);
    expect(location.pathname).toBe('/notebook');
    expect(buttonByText('New recipe')).not.toBeNull();
    expectNoRecordWrites();
  });
});

describe('a creation is already kept (D-04b)', () => {
  it('Start writes nothing and draws the kept draft with Resume in place of the entry', async () => {
    await mountAt('/notebook');
    await click(buttonByText('New recipe'));
    // Another tab's Start, written after this tab's reads.
    store.drafts.set('v-kept', createDraftRecord('Lemon'));
    await type(field('Name'), 'Vanilla');
    await click(buttonByText('Start'));

    expect(repository.saveDraft).not.toHaveBeenCalled();
    expect(location.pathname).toBe('/notebook');
    expect(root().querySelector('form[aria-label="New recipe"]')).toBeNull();
    expect(buttonByText('New recipe')).toBeNull();
    const row = root().querySelector('ul.nb__drafts > li.nb__draft');
    expect(row.textContent).toContain('Lemon');

    await click(buttonByText('Resume'));
    await flush(() => field('Recipe name') !== null);
    expect(location.pathname).toBe('/notebook/new');
    expect(field('Recipe name').value).toBe('Lemon');
    expectNoRecordWrites();
  });
});

describe('/notebook/new with nothing kept', () => {
  it('replaces itself with the Notebook, silently', async () => {
    await mountAt('/notebook/new');
    await flush(() => location.pathname === '/notebook');
    expect(location.pathname).toBe('/notebook');
    expect(root().querySelector('h1.place__title').textContent).toBe('Notebook');
    expect(repository.saveDraft).not.toHaveBeenCalled();
    expectNoRecordWrites();
  });
});

async function advance(ms = 250) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
  await flush();
}

function deferred() {
  const handle = {};
  handle.promise = new Promise((resolve, reject) => {
    handle.resolve = resolve;
    handle.reject = reject;
  });
  return handle;
}

const heading = () => root().querySelector('.headnote h1');
const lastSaved = () => repository.saveDraft.mock.calls.at(-1)[0];

describe('the Sheet reads the creation (MAKE-05, D-08c)', () => {
  it('shows the recipe name as the Sheet heading and the one description as its prose', async () => {
    await startVanilla();
    expect(heading().textContent).toBe('Vanilla');
    await type(field('Recipe description'), 'Plain and cold.');
    expect(root().querySelector('.headnote__prose').textContent).toBe('Plain and cold.');
  });

  it('reads Untitled in the heading and the tab title while the name is blank', async () => {
    await startVanilla();
    expect(document.title).toBe('Vanilla · Sprinkles');
    await type(field('Recipe name'), '');
    expect(heading().textContent).toBe('Untitled');
    expect(document.title).toBe('Untitled · Sprinkles');
  });

  it('renders a name holding angle brackets as text, never markup', async () => {
    await mountAt('/notebook');
    await click(buttonByText('New recipe'));
    await type(field('Name'), '<b>Bold</b>');
    await click(buttonByText('Start'));
    await flush(() => field('Recipe name') !== null);
    expect(heading().textContent).toBe('<b>Bold</b>');
    expect(heading().querySelector('b')).toBeNull();
    expect(field('Recipe name').value).toBe('<b>Bold</b>');
  });

  it('keeps the name exactly as typed after Start, spaces included', async () => {
    await startVanilla();
    await type(field('Recipe name'), '  Vanilla  ');
    expect(field('Recipe name').value).toBe('  Vanilla  ');
    expect(heading().textContent).toBe('  Vanilla  ');
  });
});

describe('a creation stays kept until Cancel (D-04a, D-09, D-09a)', () => {
  it('writes the cleared name over the stored draft 250 ms after the change, and never deletes it', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    repository.saveDraft.mockClear();
    await type(field('Recipe name'), '');
    expect(repository.saveDraft).not.toHaveBeenCalled();
    await advance();

    expect(repository.saveDraft).toHaveBeenCalledTimes(1);
    expect(lastSaved().payload.name).toBe('');
    expect(repository.deleteDraft).not.toHaveBeenCalled();
    expect(store.drafts.size).toBe(1);
  });

  it('keeps an emptied Version name in the draft with Required under the field', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await type(field('Version name'), '');
    expect(root().querySelector('.field-requirement').textContent).toBe('Required');
    await advance();
    expect(lastSaved().payload.versionLabel).toBe('');
  });

  it('writes the waiting edit when the maker leaves by a link or Back', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    repository.saveDraft.mockClear();
    await type(field('Recipe description'), 'Plain');
    expect(repository.saveDraft).not.toHaveBeenCalled();
    await act(async () => {
      navigateTo('/notebook');
    });
    await flush();

    expect(repository.saveDraft).toHaveBeenCalledTimes(1);
    expect(lastSaved().payload.description).toBe('Plain');
    expect(store.drafts.get(lastSaved().versionId).payload.description).toBe('Plain');
  });

  it('registers no page-unload warning, asks nothing and offers no Undo', async () => {
    const added = vi.spyOn(window, 'addEventListener');
    const confirmSpy = vi.fn(() => true);
    vi.stubGlobal('confirm', confirmSpy);
    try {
      await startVanilla();
      await click(buttonByText('Cancel'));
      await flush(() => location.pathname === '/notebook');
      expect(added.mock.calls.map(([name]) => name)).not.toContain('beforeunload');
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(root().querySelector('[role="dialog"], dialog')).toBeNull();
      expect(root().textContent).not.toContain('Undo');
    } finally {
      added.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});

describe('Cancel waits for the delete (Pitfall 6, D-03)', () => {
  it('does not navigate before the delete resolves, then lands on the Notebook with { discarded: true }', async () => {
    await startVanilla();
    const gate = deferred();
    repository.deleteDraft.mockImplementationOnce(async (versionId) => {
      await gate.promise;
      store.drafts.delete(versionId);
    });
    await click(buttonByText('Cancel'));
    expect(location.pathname).toBe('/notebook/new');

    await act(async () => {
      gate.resolve();
    });
    await flush(() => location.pathname === '/notebook');
    expect(location.pathname).toBe('/notebook');
    expect(stateTrail).toContainEqual({ discarded: true, createKept: false });
    expect(store.drafts.size).toBe(0);
  });

  it('stays on /notebook/new with the draft still kept and no discarded state when the delete fails', async () => {
    await startVanilla();
    repository.deleteDraft.mockRejectedValueOnce(new Error('store gone'));
    await click(buttonByText('Cancel'));
    await flush();

    expect(location.pathname).toBe('/notebook/new');
    expect(stateTrail.some((state) => state?.discarded)).toBe(false);
    expect(store.drafts.size).toBe(1);
    expect(field('Recipe name').value).toBe('Vanilla');
  });

  it('failed Cancel, edit, debounce, leave, Resume: the edit is kept', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    repository.deleteDraft.mockRejectedValueOnce(new Error('store gone'));
    await click(buttonByText('Cancel'));
    await flush();
    expect(location.pathname).toBe('/notebook/new');

    await type(field('Recipe description'), ' Still kept.');
    await advance();
    expect(lastSaved().payload.description).toBe(' Still kept.');

    await act(async () => {
      navigateTo('/notebook');
    });
    await flush(() => buttonByText('Resume') !== null);
    expect(root().querySelector('li.nb__draft').textContent).toContain('Vanilla');
    await click(buttonByText('Resume'));
    await flush(() => field('Recipe description') !== null);
    expect(field('Recipe description').value).toBe(' Still kept.');
  });

  it('writes the ink waiting at Cancel at once when the delete fails', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    repository.saveDraft.mockClear();
    await type(field('Recipe name'), 'Lemon');
    expect(repository.saveDraft).not.toHaveBeenCalled();
    repository.deleteDraft.mockRejectedValueOnce(new Error('store gone'));
    await click(buttonByText('Cancel'));
    await flush();

    expect(location.pathname).toBe('/notebook/new');
    expect([...store.drafts.values()][0].payload.name).toBe('Lemon');
  });
});

describe('what the editor opens over (T-10-09)', () => {
  it('opens a stored draft holding only recipeId, versionId and name, every other field blank', async () => {
    store.drafts.set(
      'v-min',
      buildDraftRecord({
        versionId: 'v-min',
        kind: 'create',
        payload: { recipeId: 'r-min', versionId: 'v-min', name: 'Minimal' },
        now: '2026-10-20T08:00:00.000Z',
      }),
    );
    await mountAt('/notebook/new');
    await flush(() => field('Recipe name') !== null);

    expect(location.pathname).toBe('/notebook/new');
    expect(field('Recipe name').value).toBe('Minimal');
    expect(field('Version name').value).toBe('Version 1');
    expect(field('Recipe description').value).toBe('');
    expect(heading().textContent).toBe('Minimal');
  });

  it('draws no field until the draft restore read has settled, then draws it', async () => {
    store.drafts.set('v-slow', createDraftRecord('Slow', { recipeId: 'r-slow', versionId: 'v-slow' }));
    const gate = deferred();
    repository.getDraft.mockImplementationOnce(async (versionId) => {
      await gate.promise;
      return structuredClone(store.drafts.get(versionId));
    });
    await mountAt('/notebook/new');
    await flush();
    expect(repository.getDraft).toHaveBeenCalledTimes(1);
    expect(field('Recipe name')).toBeNull();

    await act(async () => {
      gate.resolve();
    });
    await flush(() => field('Recipe name') !== null);
    expect(field('Recipe name').value).toBe('Slow');
  });
});

// Two create drafts: Vanilla older, Lemon newer.
function twoDrafts() {
  const make = (versionId, name, now) =>
    buildDraftRecord({
      versionId,
      kind: 'create',
      payload: blankCreateDraft({ recipeId: 'r-' + versionId, versionId, name }),
      now,
    });
  return {
    old: make('v-old', 'Vanilla', '2026-10-20T08:00:00.000Z'),
    newer: make('v-new', 'Lemon', '2026-10-20T09:00:00.000Z'),
  };
}

// Leave the page the way a maker does, then open the Notebook fresh.
async function closeAndOpen(path) {
  await act(async () => current.root.unmount());
  current.container.remove();
  current = null;
  return mountAt(path);
}

async function expectResumeKeepsDescription(description) {
  await closeAndOpen('/notebook');
  const row = root().querySelector('ul.nb__drafts > li.nb__draft');
  expect(row.textContent).toContain('Vanilla');
  expect([...row.querySelectorAll('button')].map((button) => button.textContent)).toEqual(['Resume']);
  await click(buttonByText('Resume'));
  await flush(() => field('Recipe description') !== null);
  expect(location.pathname).toBe('/notebook/new');
  expect(field('Recipe description').value).toBe(description);
}

describe('a creation survives a closed tab (MAKE-11, D-18)', () => {
  // jsdom proves the flush attempt: saveDraft is called at once. Whether
  // IndexedDB finishes during a real browser shutdown is best effort
  // (useKeptDraft.js, the pagehide effect).
  it('pagehide inside the debounce starts the waiting write at once', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    repository.saveDraft.mockClear();
    await type(field('Recipe description'), 'Plain and cold.');
    expect(repository.saveDraft).not.toHaveBeenCalled();
    await act(async () => {
      window.dispatchEvent(new Event('pagehide'));
    });
    expect(repository.saveDraft).toHaveBeenCalledTimes(1);
    expect(lastSaved().payload.description).toBe('Plain and cold.');
    await flush();
    await expectResumeKeepsDescription('Plain and cold.');
    expect(repository.deleteDraft).not.toHaveBeenCalled();
    expectNoRecordWrites();
  });

  it('a tab turning hidden starts the waiting write at once', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    repository.saveDraft.mockClear();
    await type(field('Recipe description'), 'Plain and cold.');
    expect(repository.saveDraft).not.toHaveBeenCalled();
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    try {
      await act(async () => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(repository.saveDraft).toHaveBeenCalledTimes(1);
      expect(lastSaved().payload.description).toBe('Plain and cold.');
    } finally {
      delete document.visibilityState;
    }
    await flush();
    await expectResumeKeepsDescription('Plain and cold.');
    expectNoRecordWrites();
  });

  it('unmounting inside the debounce starts the waiting write at once', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    repository.saveDraft.mockClear();
    await type(field('Recipe description'), 'Plain and cold.');
    expect(repository.saveDraft).not.toHaveBeenCalled();
    await act(async () => current.root.unmount());
    expect(repository.saveDraft).toHaveBeenCalledTimes(1);
    expect(lastSaved().payload.description).toBe('Plain and cold.');
    current.container.remove();
    current = null;
    await mountAt('/notebook');
    await expectResumeKeepsDescription('Plain and cold.');
    expectNoRecordWrites();
  });

  it('leaving while the restore read is out writes and deletes nothing, and the stored draft is unchanged', async () => {
    store.drafts.set('v-kept', createDraftRecord('Vanilla'));
    const before = structuredClone(store.drafts.get('v-kept'));
    const gate = deferred();
    repository.getDraft.mockImplementationOnce(async (versionId) => {
      await gate.promise;
      return structuredClone(store.drafts.get(versionId));
    });
    await mountAt('/notebook/new');
    await flush();
    expect(field('Recipe name')).toBeNull();

    await act(async () => {
      navigateTo('/notebook');
    });
    await flush();
    expect(location.pathname).toBe('/notebook');
    await act(async () => {
      gate.resolve();
    });
    await flush();

    expect(repository.saveDraft).not.toHaveBeenCalled();
    expect(repository.deleteDraft).not.toHaveBeenCalled();
    expect(store.drafts.get('v-kept')).toEqual(before);
  });
});

describe('a kept creation shows on the Notebook at load (MAKE-11, D-04b)', () => {
  it('draws the kept draft with Resume and no New recipe, so no entry can be opened', async () => {
    store.drafts.set('v-kept', createDraftRecord('Lemon'));
    await mountAt('/notebook');
    const row = root().querySelector('ul.nb__drafts > li.nb__draft');
    expect(row.textContent).toContain('Lemon');
    expect(buttonByText('New recipe')).toBeNull();
    expect(root().querySelector('p.nb__count').textContent).toBe('8 recipes');
    await click(buttonByText('Resume'));
    await flush(() => field('Recipe name') !== null);
    expect(location.pathname).toBe('/notebook/new');
    expect(field('Recipe name').value).toBe('Lemon');
    expectNoRecordWrites();
  });

  // Defensive: the store can hold two create drafts when two Starts' writes
  // overlap (plan 10-04's accepted residual). The newest is on screen.
  it('with two create drafts stored the Notebook and /notebook/new take the newest; Cancel deletes only it', async () => {
    store.drafts.set('v-old', twoDrafts().old);
    store.drafts.set('v-new', twoDrafts().newer);
    await mountAt('/notebook');
    const rows = root().querySelectorAll('li.nb__draft');
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain('Lemon');

    await click(buttonByText('Resume'));
    await flush(() => field('Recipe name') !== null);
    expect(field('Recipe name').value).toBe('Lemon');

    await click(buttonByText('Cancel'));
    await flush(() => location.pathname === '/notebook' && root().querySelector('li.nb__draft') !== null);
    expect(repository.deleteDraft).toHaveBeenCalledTimes(1);
    expect(repository.deleteDraft).toHaveBeenCalledWith('v-new', 'create');
    expect([...store.drafts.keys()]).toEqual(['v-old']);
    const resurfaced = root().querySelectorAll('li.nb__draft');
    expect(resurfaced).toHaveLength(1);
    expect(resurfaced[0].textContent).toContain('Vanilla');
    expect(buttonByText('Resume')).not.toBeNull();
    expect(buttonByText('New recipe')).toBeNull();
  });
});

const statusTexts = () => [...root().querySelectorAll('.page-status')].map((node) => node.textContent);

describe('the page notices (D-10a, MAKE-11)', () => {
  it('Resume announces "Draft kept. Cancel discards it." once, in the one notice before the editor', async () => {
    store.drafts.set('v-kept', createDraftRecord('Vanilla'));
    await mountAt('/notebook');
    await click(buttonByText('Resume'));
    await flush(() => field('Recipe name') !== null);

    expect(location.pathname).toBe('/notebook/new');
    expect(repository.getDraft).toHaveBeenCalledTimes(1);
    expect(statusTexts()).toEqual(['Draft kept. Cancel discards it.']);
    const status = root().querySelector('.page-status');
    expect(status.getAttribute('role')).toBe('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    const anchor = status.parentElement;
    expect(anchor.className).toBe('page-status-anchor');
    expect(anchor.nextElementSibling.className).toBe('notebook mk-page');
  });

  it('a direct visit or reload at /notebook/new with a kept draft announces it too', async () => {
    store.drafts.set('v-kept', createDraftRecord('Vanilla'));
    await mountAt('/notebook/new');
    await flush(() => field('Recipe name') !== null);
    expect(statusTexts()).toEqual(['Draft kept. Cancel discards it.']);
  });

  it('right after Start the editor announces nothing, and the started flag is replaced with null', async () => {
    await startVanilla();
    expect(statusTexts()).toEqual(['']);
    expect(stateTrail).toContainEqual({ started: true });
    expect(location.state).toBeNull();
  });

  it('keeps the one notice in every branch of the Notebook', async () => {
    await mountAt('/notebook');
    expect(statusTexts()).toEqual(['']);
    const anchor = root().querySelector('.page-status-anchor');
    expect(anchor.nextElementSibling.className).toBe('list-page place nb');
  });

  it('Cancel lands on the Notebook, which announces "Draft discarded." once and offers New recipe', async () => {
    await startVanilla();
    await click(buttonByText('Cancel'));
    await flush(() => location.pathname === '/notebook' && buttonByText('New recipe') !== null);

    expect(statusTexts()).toEqual(['Draft discarded.']);
    expect(root().querySelector('li.nb__draft')).toBeNull();
    expect(buttonByText('New recipe')).not.toBeNull();
    expect(stateTrail).toContainEqual({ discarded: true, createKept: false });
    // The flag is read once: the entry's state is replaced, so Back or a reload
    // never repeats the notice.
    expect(location.state).toBeNull();
    await closeAndOpen('/notebook');
    expect(statusTexts()).toEqual(['']);
  });

  it('clears "Draft discarded." after 5 s', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await click(buttonByText('Cancel'));
    await flush(() => location.pathname === '/notebook');
    expect(statusTexts()).toEqual(['Draft discarded.']);
    await advance(5000);
    expect(statusTexts()).toEqual(['']);
  });

  it('with two create drafts stored, Cancel lands with createKept true and the Notebook announces over the older row', async () => {
    store.drafts.set('v-old', twoDrafts().old);
    store.drafts.set('v-new', twoDrafts().newer);
    await mountAt('/notebook/new');
    await flush(() => field('Recipe name') !== null);
    expect(field('Recipe name').value).toBe('Lemon');
    await click(buttonByText('Cancel'));
    await flush(() => location.pathname === '/notebook' && root().querySelector('li.nb__draft') !== null);

    expect(stateTrail).toContainEqual({ discarded: true, createKept: true });
    expect(statusTexts()).toEqual(['Draft discarded.']);
    expect(root().querySelector('li.nb__draft').textContent).toContain('Vanilla');
  });

  it('leaves createKept out when the drafts read after the delete fails, and still announces', async () => {
    await startVanilla();
    repository.listDrafts.mockRejectedValueOnce(new Error('store gone'));
    await click(buttonByText('Cancel'));
    await flush(() => location.pathname === '/notebook' && buttonByText('New recipe') !== null);

    expect(stateTrail).toContainEqual({ discarded: true });
    expect(stateTrail.some((state) => state && 'createKept' in state)).toBe(false);
    expect(statusTexts()).toEqual(['Draft discarded.']);
  });

  it('a delete that fails says so in the editor and never announces "Draft discarded."', async () => {
    await startVanilla();
    repository.deleteDraft.mockRejectedValueOnce(new Error('store gone'));
    await click(buttonByText('Cancel'));
    await flush();

    expect(location.pathname).toBe('/notebook/new');
    expect(statusTexts()).toEqual([PAGE_LOAD_ERROR]);
    expect(store.drafts.size).toBe(1);
  });

  it('carries no text from route state onto either notice', async () => {
    store.drafts.set('v-kept', createDraftRecord('Vanilla'));
    await mountAt('/notebook');
    await act(async () => {
      navigateTo('/notebook', { replace: true, state: { discarded: 'Attacker words', started: 'Attacker words' } });
    });
    await flush();
    expect(statusTexts()).toEqual(['']);
    await act(async () => {
      navigateTo('/notebook', { replace: true, state: { discarded: true, text: 'Attacker words' } });
    });
    await flush();
    expect(statusTexts()).toEqual(['Draft discarded.']);
    expect(root().textContent).not.toContain('Attacker words');
  });
});

describe('Before you start while creating (MAKE-08, decision 19, T-01)', () => {
  const noteField = (n) => field(`beforeYouStart note ${n}`);
  const noteTexts = () => [...root().querySelectorAll('.authored__notes textarea')].map((area) => area.value);
  const removeButtons = () => [...root().querySelectorAll('.authored__note-field button')];

  it('draws the heading and Add note alone on arrival, with no list', async () => {
    await startVanilla();
    const region = root().querySelector('section.before-region');
    expect(region.querySelector('h2.region-name').textContent).toBe('Before you start');
    expect(region.querySelector('.authored__notes')).toBeNull();
    const add = region.querySelector('div.mk-head-row > button.text-control.mk-head-act');
    expect(add.textContent).toBe('Add note');
    expect(add.getAttribute('tabindex')).toBe('0');
    expect(region.querySelector('div.mk-head-row > h2.region-name')).not.toBeNull();
  });

  it('Add note puts focus in the new note; two notes keep their order; editing the second changes only the second', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await click(buttonByText('Add note'));
    expect(noteTexts()).toEqual(['']);
    expect(document.activeElement).toBe(noteField(1));

    await type(noteField(1), 'Chill the mix overnight before churning.');
    await click(buttonByText('Add note'));
    expect(noteTexts()).toEqual(['Chill the mix overnight before churning.', '']);
    expect(document.activeElement).toBe(noteField(2));

    repository.saveDraft.mockClear();
    await type(noteField(2), 'Keep the cream cold until it goes in.');
    expect(noteTexts()).toEqual(['Chill the mix overnight before churning.', 'Keep the cream cold until it goes in.']);
    await advance();
    expect(lastSaved().payload.beforeYouStart).toEqual([
      { text: 'Chill the mix overnight before churning.' },
      { text: 'Keep the cream cold until it goes in.' },
    ]);
    expectNoRecordWrites();
  });

  it('remove on note 1 deletes it outright, the second note becomes note 1, and focus goes to Add note', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await click(buttonByText('Add note'));
    await type(noteField(1), 'First.');
    await click(buttonByText('Add note'));
    await type(noteField(2), 'Second.');

    expect(removeButtons().map((button) => button.textContent)).toEqual(['Remove', 'Remove']);
    await click(removeButtons()[0]);
    expect(noteTexts()).toEqual(['Second.']);
    expect(noteField(2)).toBeNull();
    expect(document.activeElement).toBe(buttonByText('Add note'));

    await advance();
    expect(lastSaved().payload.beforeYouStart).toEqual([{ text: 'Second.' }]);

    await click(removeButtons()[0]);
    expect(root().querySelector('.authored__notes')).toBeNull();
    expect(document.activeElement).toBe(buttonByText('Add note'));
  });

  it('keeps an empty note in the draft', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await click(buttonByText('Add note'));
    await advance();
    expect(lastSaved().payload.beforeYouStart).toEqual([{ text: '' }]);
  });

  it('closing the tab inside the debounce, then Resume, brings the notes back', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await click(buttonByText('Add note'));
    await type(noteField(1), 'Chill the mix overnight before churning.');
    repository.saveDraft.mockClear();
    await click(buttonByText('Add note'));
    await type(noteField(2), 'Keep the cream cold until it goes in.');
    expect(repository.saveDraft).not.toHaveBeenCalled();
    await act(async () => {
      window.dispatchEvent(new Event('pagehide'));
    });
    await flush();
    await closeAndOpen('/notebook');
    await click(buttonByText('Resume'));
    await flush(() => noteField(2) !== null);
    expect(noteTexts()).toEqual(['Chill the mix overnight before churning.', 'Keep the cream cold until it goes in.']);
  });

  it('shows a note holding angle brackets as text in its field, never as markup', async () => {
    await startVanilla();
    await click(buttonByText('Add note'));
    await type(noteField(1), '<b>Bold</b>');
    expect(noteField(1).value).toBe('<b>Bold</b>');
    expect(root().querySelector('.authored__notes b')).toBeNull();
    expect(root().querySelector('.before-region b')).toBeNull();
  });
});

describe('Instructions while creating: the heading row and Add step (MAKE-07, sketch 013 decisions 31 and 33)', () => {
  const region = () => root().querySelector('section.method-region');
  const stepsOf = () => [...root().querySelectorAll('.method-region li.mk-step')];

  it('draws the Instructions heading row with Add step and no step on arrival', async () => {
    await startVanilla();
    const row = region().querySelector('div.mk-head-row');
    expect(row.querySelector('h2.region-name').textContent).toBe('Instructions');
    const add = row.querySelector('button.text-control.mk-head-act');
    expect(add.textContent).toBe('Add step');
    expect(add.getAttribute('tabindex')).toBe('0');
    expect(region().querySelector('ol.method-steps')).toBeNull();
  });

  it('Add step draws Step 1 with Required under its two fields and focus in its lead-in', async () => {
    await startVanilla();
    await click(buttonByText('Add step'));
    expect(stepsOf()).toHaveLength(1);
    expect(document.activeElement).toBe(field('Step 1, lead-in'));
    expect(field('Step 1, instruction')).not.toBeNull();
    expect(stepsOf()[0].querySelectorAll('.field-requirement')).toHaveLength(2);
  });

  it('a lead-in and an instruction typed are in the kept draft after the debounce, and the Sheet keeps them', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await click(buttonByText('Add step'));
    await type(field('Step 1, lead-in'), 'Warm the milk');
    await type(field('Step 1, instruction'), 'Heat, stirring, then take it off.');
    expect(stepsOf()[0].querySelectorAll('.field-requirement')).toHaveLength(0);
    repository.saveDraft.mockClear();
    await advance();
    expect(lastSaved().payload.method[0]).toMatchObject({ leadIn: 'Warm the milk', instruction: 'Heat, stirring, then take it off.' });
    expectNoRecordWrites();
  });

  it('Add step on the heading adds the new step at the beginning', async () => {
    await startVanilla();
    await click(buttonByText('Add step'));
    await type(field('Step 1, lead-in'), 'Second in the end');
    await click(buttonByText('Add step'));
    expect(field('Step 1, lead-in').value).toBe('');
    expect(field('Step 2, lead-in').value).toBe('Second in the end');
    expect(document.activeElement).toBe(field('Step 1, lead-in'));
  });

  it('a kept step comes back on Resume', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await click(buttonByText('Add step'));
    await type(field('Step 1, lead-in'), 'Warm the milk');
    await advance();
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    await mountAt('/notebook/new');
    await flush(() => field('Recipe name') !== null);
    expect(field('Step 1, lead-in').value).toBe('Warm the milk');
  });

  it('Add target puts focus in the new target\'s label field; a remove puts it in the next target\'s label, else the previous one\'s, else Add target (D-22)', async () => {
    await startVanilla();
    await click(buttonByText('Add step'));
    await click(field('Step 1, Add target'));
    expect(document.activeElement).toBe(field('Step 1, target label'));
    await type(field('Step 1, target label'), 'temp');
    await type(field('Step 1, target value'), '85 °C');
    await click(field('Step 1, Add target'));
    expect(document.activeElement).toBe(field('Step 1, target 2 label'));
    await type(field('Step 1, target 2 label'), 'hold');
    await type(field('Step 1, target 2 value'), '5 min');
    await click(field('Step 1, Add target'));
    expect(document.activeElement).toBe(field('Step 1, target 3 label'));

    // The middle target goes: focus lands on the one that took its place.
    await click(field('Step 1, remove target 2'));
    expect(field('Step 1, target 2 label').value).toBe('');
    expect(document.activeElement).toBe(field('Step 1, target 2 label'));
    // The last goes: focus goes back to the previous one.
    await click(field('Step 1, remove target 2'));
    // One target is left, so its fields take the board's names again.
    expect(field('Step 1, target 1 label')).toBeNull();
    expect(field('Step 1, target label').value).toBe('temp');
    expect(document.activeElement).toBe(field('Step 1, target label'));
  });

  it('removing the only target puts focus on Add target, and the draft holds no target', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await click(buttonByText('Add step'));
    await click(field('Step 1, Add target'));
    await type(field('Step 1, target label'), 'temp');
    await click(field('Step 1, remove target 1'));
    expect(document.activeElement).toBe(field('Step 1, Add target'));
    await advance();
    expect(lastSaved().payload.method[0].targets).toEqual([]);
  });

  it('keeps a step\'s targets, purpose and aside in the draft, and Preview step draws them as the Sheet does', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await click(buttonByText('Add step'));
    await type(field('Step 1, lead-in'), 'Warm the milk');
    await type(field('Step 1, instruction'), 'Heat it.');
    await click(field('Step 1, Add target'));
    await type(field('Step 1, target label'), 'temp');
    await type(field('Step 1, target value'), '85 °C');
    await click(field('Step 1, add purpose'));
    await type(field('Step 1, purpose'), 'Dissolves.');
    await click(field('Step 1, Preview step'));
    const preview = root().querySelector('.mk-preview');
    expect(preview.querySelector('.target-chip__value').textContent).toBe('85 °C');
    expect(preview.querySelector('.method-step__purpose').textContent).toBe('why — Dissolves.');
    await advance();
    expect(lastSaved().payload.method[0]).toMatchObject({
      leadIn: 'Warm the milk',
      instruction: 'Heat it.',
      targets: [{ label: 'temp', value: '85 °C' }],
      purpose: 'Dissolves.',
    });
    expectNoRecordWrites();
  });

  it('shows Add note and Add ingredient on their heading rows, and Add ingredient is absent while the picker is open', async () => {
    await startVanilla();
    expect(root().querySelector('.before-region .mk-head-row .mk-head-act').textContent).toBe('Add note');
    const ingredientsRow = () => root().querySelector('.ingredient-table-region .mk-head-row');
    expect(ingredientsRow().querySelector('.mk-head-act').textContent).toBe('Add ingredient');
    await click(ingredientsRow().querySelector('.mk-head-act'));
    expect(root().querySelector('.pick')).not.toBeNull();
    expect(root().querySelector('.ingredient-table-region .mk-head-act')).toBeNull();
    expect([...root().querySelectorAll('.mk-head-act')].find((button) => button.textContent === 'Add ingredient')).toBeUndefined();
  });
});

describe('Add ingredient, pick, type grams (MAKE-06, D-07, D-08)', () => {
  const MILK = 'Whole milk, 3.5% fat';
  const CREAM = 'Heavy cream, 36% fat';
  const addButton = () => root().querySelector('.ingredient-table-region .mk-head-act');
  const pickerCancel = () => root().querySelector('.ingredient-table-region .pick__head button');
  const gramsField = (name) => field(`${name}, grams`);
  const tableNames = () =>
    [...root().querySelectorAll('.ingredient-table tbody td.ingredient-table__col-name')].map((cell) => cell.firstChild.textContent);
  const milkSolids = () => {
    const rule = [...root().querySelectorAll('.graduated-rule')].find(
      (node) => node.querySelector('.graduated-rule__label-word').textContent === 'Milk solids',
    );
    return rule ? rule.querySelector('.graduated-rule__value').textContent : null;
  };

  async function pick(name) {
    await click(addButton());
    const row = [...root().querySelectorAll('.pick__row')].find((node) => node.querySelector('.pick__name').textContent === name);
    await click(row);
  }

  it('Add ingredient opens the picker in its place, and a pick appends one row, closes the picker and focuses its empty grams field', async () => {
    await startVanilla();
    expect(addButton().textContent).toBe('Add ingredient');
    await click(addButton());
    const picker = root().querySelector('div.pick');
    expect(picker.getAttribute('role')).toBe('group');
    expect(picker.getAttribute('aria-label')).toBe('Add ingredient');
    expect(addButton()).toBeNull();
    const names = [...picker.querySelectorAll('.pick__name')].map((node) => node.textContent);
    expect(names).toContain('Sucrose');
    expect(names).toEqual([...names].sort((a, b) => (a.toLowerCase() < b.toLowerCase() ? -1 : 1)));

    await click([...picker.querySelectorAll('.pick__row')].find((node) => node.querySelector('.pick__name').textContent === 'Sucrose'));
    expect(root().querySelector('div.pick')).toBeNull();
    expect(tableNames()).toEqual(['Sucrose']);
    expect(gramsField('Sucrose').value).toBe('');
    expect(document.activeElement).toBe(gramsField('Sucrose'));
    expect(gramsField('Sucrose').classList.contains('mk-focus')).toBe(true);
    expect(addButton().textContent).toBe('Add ingredient');
  });

  it('typing grams draws the side-region with figures, and more rows move the Milk solids figure', async () => {
    await startVanilla();
    await pick('Sucrose');
    expect(root().querySelector('.side-region')).toBeNull();
    await type(gramsField('Sucrose'), '150');
    expect(root().querySelector('.side-region')).not.toBeNull();

    await pick(MILK);
    await type(gramsField(MILK), '600');
    const withMilk = milkSolids();
    expect(withMilk).not.toBeNull();
    await pick(CREAM);
    await type(gramsField(CREAM), '250');
    expect(tableNames()).toEqual(['Sucrose', MILK, CREAM]);
    expect(milkSolids()).not.toBeNull();
    expect(milkSolids()).not.toBe(withMilk);
    expect(root().querySelectorAll('.ingredient-table tbody').length).toBe(1);
    expect(root().querySelector('.ingredient-table__step-head')).toBeNull();
    expect(root().querySelector('.struck-value')).toBeNull();
    expect(root().querySelector('.method-region ol.method-steps')).toBeNull();
    expect(root().querySelector('.ingredient-table').classList.contains('is-developing')).toBe(true);
  });

  it('keeps only the link and the typed grams on each saved row', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await pick('Sucrose');
    await type(gramsField('Sucrose'), '150');
    await advance();
    const rows = lastSaved().payload.rows;
    expect(rows).toHaveLength(1);
    expect(Object.keys(rows[0]).sort()).toEqual(['id', 'libraryId', 'portions']);
    expect(rows[0].libraryId).toBe('sucrose');
    expect(rows[0].portions).toEqual([{ step: 1, grams: '150' }]);
    expectNoRecordWrites();
  });

  it('Cancel on the picker closes it and puts focus on Add ingredient', async () => {
    await startVanilla();
    await click(addButton());
    await click(pickerCancel());
    expect(root().querySelector('div.pick')).toBeNull();
    expect(document.activeElement).toBe(addButton());
    expect(tableNames()).toEqual([]);
  });

  it('an entry already on the recipe reads Added in the picker, and pressing it adds nothing', async () => {
    await startVanilla();
    await pick('Sucrose');
    await click(addButton());
    const added = [...root().querySelectorAll('.pick__row')].find((node) => node.querySelector('.pick__name').textContent === 'Sucrose');
    expect(added.querySelector('.pick__act').textContent).toBe('Added');
    expect(added.getAttribute('aria-disabled')).toBe('true');
    await click(added);
    expect(tableNames()).toEqual(['Sucrose']);
    expect(root().querySelector('div.pick')).not.toBeNull();
    const other = [...root().querySelectorAll('.pick__row')].find((node) => node.querySelector('.pick__name').textContent === MILK);
    expect(other.querySelector('.pick__act').textContent).toBe('Add');
  });

  it('a 309-digit amount leaves the row on the table at 0 g and throws nothing', async () => {
    await startVanilla();
    await pick(MILK);
    await type(gramsField(MILK), '600');
    await pick('Sucrose');
    const before = root().querySelector('.side-region').textContent;
    await type(gramsField('Sucrose'), `1${'0'.repeat(309)}`);
    expect(tableNames()).toEqual([MILK, 'Sucrose']);
    expect(root().querySelector('.side-region').textContent).toBe(before);
    expect(root().querySelector('tr[aria-label^="Sucrose"]').getAttribute('aria-label')).toBe('Sucrose, 0 g');
    await type(gramsField('Sucrose'), '150');
    expect(root().querySelector('tr[aria-label^="Sucrose"]').getAttribute('aria-label')).toBe('Sucrose, 150 g');
  });

  it('opens a stored row with an empty portions array on the table with an empty grams field', async () => {
    const record = createDraftRecord('Vanilla');
    record.payload.rows = [{ id: 'row-x', libraryId: 'sucrose', portions: [] }];
    store.drafts.set(record.versionId, record);
    await mountAt('/notebook/new');
    await flush(() => field('Recipe name') !== null);
    expect(gramsField('Sucrose').value).toBe('');
  });

  it('with the library unreadable it shows PAGE_LOAD_ERROR with the band and a Cancel that discards', async () => {
    const original = repository.listLibrary.getMockImplementation();
    repository.listLibrary.mockRejectedValue(new Error('store gone'));
    try {
      await startVanilla();
      expect(field('Recipe name').value).toBe('Vanilla');
      expect(root().querySelector('.not-found p').textContent).toBe(PAGE_LOAD_ERROR);
      expect(root().querySelector('.ingredient-table-region')).toBeNull();
      expect(root().querySelector('aside.notebook-log')).toBeNull();
      await click(buttonByText('Cancel'));
      await flush(() => location.pathname === '/notebook');
      expect(repository.deleteDraft).toHaveBeenCalled();
      expect(location.pathname).toBe('/notebook');
    } finally {
      repository.listLibrary.mockImplementation(original);
    }
  });

  it('with the library unreadable and the delete failing once, the kept draft is live again and a second Cancel lands on /notebook', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const original = repository.listLibrary.getMockImplementation();
    repository.listLibrary.mockRejectedValue(new Error('store gone'));
    try {
      await startVanilla();
      repository.deleteDraft.mockRejectedValueOnce(new Error('store gone'));
      await click(buttonByText('Cancel'));
      await flush();
      expect(location.pathname).toBe('/notebook/new');
      expect(field('Recipe name')).not.toBeNull();

      await type(field('Recipe name'), 'Vanilla Two');
      await advance();
      expect(lastSaved().payload.name).toBe('Vanilla Two');

      await click(buttonByText('Cancel'));
      await flush(() => location.pathname === '/notebook');
      expect(location.pathname).toBe('/notebook');
    } finally {
      repository.listLibrary.mockImplementation(original);
    }
  });
});

describe('remove deletes a creation row outright (MAKE-06, decision 5, T-01)', () => {
  const MILK = 'Whole milk, 3.5% fat';
  const CREAM = 'Heavy cream, 36% fat';
  const addButton = () => root().querySelector('.ingredient-table-region .mk-head-act');
  const pickerCancel = () => root().querySelector('.ingredient-table-region .pick__head button');
  const gramsField = (name) => field(`${name}, grams`);
  const tableNames = () =>
    [...root().querySelectorAll('.ingredient-table tbody td.ingredient-table__col-name')].map((cell) => cell.firstChild.textContent);
  const removeOf = (name) => root().querySelector(`tr[aria-label^="${name},"] button[data-act="remove"]`);
  const noStruckOrStepHeads = () => {
    expect(root().querySelectorAll('.ingredient-table tbody').length).toBeLessThanOrEqual(1);
    expect(root().querySelector('.ingredient-table__step-head')).toBeNull();
    expect(root().querySelector('.struck-value')).toBeNull();
  };

  async function pickAt(name, grams) {
    await click(addButton());
    const row = [...root().querySelectorAll('.pick__row')].find((node) => node.querySelector('.pick__name').textContent === name);
    await click(row);
    await type(gramsField(name), grams);
  }

  it("removes Heavy cream from the table and the saved draft, the figures follow, and focus goes to the previous row's remove (D-15)", async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await pickAt(MILK, '600');
    await pickAt(CREAM, '250');
    const withCream = root().querySelector('.side-region').textContent;
    noStruckOrStepHeads();

    expect(removeOf(CREAM).textContent).toBe('Remove');
    await click(removeOf(CREAM));
    expect(tableNames()).toEqual([MILK]);
    expect(root().querySelector('.side-region').textContent).not.toBe(withCream);
    // No next row in the group, so the previous row's remove (D-15).
    expect(document.activeElement).toBe(removeOf(MILK));
    noStruckOrStepHeads();

    await advance();
    const rows = lastSaved().payload.rows;
    expect(rows).toHaveLength(1);
    expect(rows[0].libraryId).toBe('wholeMilk');
    for (const row of rows) {
      expect(Object.keys(row).sort()).toEqual(['id', 'libraryId', 'portions']);
      for (const portion of row.portions) expect(Object.keys(portion).sort()).toEqual(['grams', 'step']);
    }
    expectNoRecordWrites();
  });

  it('with the picker open, remove deletes the row, leaves the picker open and focuses its Cancel', async () => {
    await startVanilla();
    await pickAt(MILK, '600');
    await click(addButton());
    expect(root().querySelector('div.pick')).not.toBeNull();
    await click(removeOf(MILK));
    expect(tableNames()).toEqual([]);
    expect(root().querySelector('div.pick')).not.toBeNull();
    expect(document.activeElement).toBe(pickerCancel());
  });

  it('removing the last row with grams hides the side-region again', async () => {
    await startVanilla();
    await pickAt(MILK, '600');
    expect(root().querySelector('.side-region')).not.toBeNull();
    await click(removeOf(MILK));
    expect(root().querySelector('.side-region')).toBeNull();
    expect(root().querySelector('.ingredient-table-region p').textContent).toBe('This version has no ingredient rows.');
  });

  it('removes the row whose field has focus, and its control goes with it', async () => {
    await startVanilla();
    await click(addButton());
    await click([...root().querySelectorAll('.pick__row')].find((node) => node.querySelector('.pick__name').textContent === 'Sucrose'));
    expect(document.activeElement).toBe(gramsField('Sucrose'));
    await click(removeOf('Sucrose'));
    expect(tableNames()).toEqual([]);
    expect(removeOf('Sucrose')).toBeNull();
    expect(document.activeElement).toBe(addButton());
  });
});

describe('the Style region fills the bands and the temperature (MAKE-09, decisions 6, 9, 14, 17)', () => {
  const MILK = 'Whole milk, 3.5% fat';
  const addButton = () => root().querySelector('.ingredient-table-region .mk-head-act');
  const gramsField = (name) => field(`${name}, grams`);
  const menu = () => root().querySelector('select.mk-menu');
  const clearButton = () => root().querySelector('.mk-region .batch-row__head-acts button');
  const temperature = () => field('Serving temperature, degrees Celsius');
  const BANDS = ['Freezing · PAC', 'Sweetness · POD', 'Fat', 'Milk solids · MSNF', 'Sugar', 'Solids'];
  const ends = (label) => [field(`${label}, target low`).value, field(`${label}, target high`).value];
  const rule = (word) => root().querySelector(`.graduated-rule[aria-label^="${word},"]`);

  async function pickAt(name, grams) {
    await click(addButton());
    const row = [...root().querySelectorAll('.pick__row')].find((node) => node.querySelector('.pick__name').textContent === name);
    await click(row);
    await type(gramsField(name), grams);
  }

  async function chooseStyle(value) {
    await act(async () => {
      menu().value = value;
      menu().dispatchEvent(new Event('change', { bubbles: true }));
    });
    await flush();
  }

  it('opens with No style, an empty temperature, twelve blank band fields and no Clear', async () => {
    await startVanilla();
    expect(root().querySelectorAll('aside.notebook-log .mk-region')).toHaveLength(3);
    expect([...root().querySelectorAll('aside.notebook-log .mk-region')].map((node) => node.getAttribute('aria-label'))).toEqual(['Style', 'Scales', 'Problems']);
    expect(menu().value).toBe('');
    expect(menu().options[menu().selectedIndex].textContent).toBe('No style');
    expect(temperature().value).toBe('');
    for (const label of BANDS) expect(ends(label)).toEqual(['', '']);
    expect(clearButton()).toBeNull();
  });

  it('choosing Philadelphia fills the bands and -14, shows Clear, and the Balance reads a target on Sweetness only', async () => {
    await startVanilla();
    await pickAt(MILK, '600');
    await pickAt('Sucrose', '150');
    expect(rule('Sweetness · POD').getAttribute('aria-label')).toContain('no target set');
    await chooseStyle('philadelphia');
    expect(menu().value).toBe('philadelphia');
    expect(temperature().value).toBe('-14');
    expect(ends('Sweetness · POD')).toEqual(['14', '18']);
    expect(ends('Fat')).toEqual(['10', '18']);
    expect(ends('Milk solids · MSNF')).toEqual(['8', '12']);
    expect(ends('Solids')).toEqual(['36', '42']);
    expect(ends('Freezing · PAC')).toEqual(['', '']);
    expect(ends('Sugar')).toEqual(['', '']);
    expect(clearButton().textContent).toBe('Clear');
    expect(rule('Sweetness · POD').getAttribute('aria-label')).toContain('target 14–18');
    expect(rule('Freezing · PAC').getAttribute('aria-label')).toContain('no target set');
  });

  it('editing Fat keeps Philadelphia and -14; Clear keeps the bands and empties the temperature; Gelato then fills -12.5', async () => {
    await startVanilla();
    await chooseStyle('philadelphia');
    await type(field('Fat, target high'), '16');
    expect(menu().value).toBe('philadelphia');
    expect(temperature().value).toBe('-14');
    expect(ends('Fat')).toEqual(['10', '16']);
    await click(clearButton());
    expect(menu().value).toBe('');
    expect(temperature().value).toBe('');
    expect(ends('Fat')).toEqual(['10', '16']);
    expect(ends('Sweetness · POD')).toEqual(['14', '18']);
    expect(clearButton()).toBeNull();
    await chooseStyle('gelato');
    expect(temperature().value).toBe('-12.5');
    expect(ends('Fat')).toEqual(['4', '9']);
  });

  it('choosing No style leaves the bands and empties the temperature', async () => {
    await startVanilla();
    await chooseStyle('french');
    await chooseStyle('');
    expect(menu().value).toBe('');
    expect(temperature().value).toBe('');
    expect(ends('Fat')).toEqual(['10', '14']);
  });

  it('a band that does not read shows no error, and its figure reads no target set', async () => {
    await startVanilla();
    await pickAt(MILK, '600');
    await pickAt('Sucrose', '150');
    await type(field('Sweetness · POD, target low'), '20');
    await type(field('Sweetness · POD, target high'), '10');
    expect(rule('Sweetness · POD').getAttribute('aria-label')).toContain('no target set');
    expect(root().querySelector('aside.notebook-log [aria-invalid]')).toBeNull();
    expect(root().querySelector('aside.notebook-log .field-error')).toBeNull();
  });

  it('keeps the style, the bands and the temperature in the saved draft, and Resume brings them back', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await chooseStyle('gelato');
    await type(field('Sugar, target low'), '1.5');
    await advance();
    const saved = lastSaved().payload;
    expect(saved.style).toBe('gelato');
    expect(saved.serveTempC).toBe('-12.5');
    expect(saved.targets.fat).toEqual(['4', '9']);
    expect(saved.targets.sugar).toEqual(['1.5', '']);
    expectNoRecordWrites();

    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    await mountAt('/notebook/new');
    await flush(() => field('Recipe name') !== null);
    expect(menu().value).toBe('gelato');
    expect(temperature().value).toBe('-12.5');
    expect(ends('Fat')).toEqual(['4', '9']);
    expect(ends('Sugar')).toEqual(['1.5', '']);
  });

  it('offers no field for equipment or process', async () => {
    await startVanilla();
    const text = root().querySelector('aside.notebook-log').textContent;
    expect(text).not.toMatch(/machine|equipment|pasteur|hold/i);
    expect(root().querySelectorAll('aside.notebook-log .mk-region')).toHaveLength(3);
  });

  it('two band edits in one React batch both land', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await chooseStyle('philadelphia');
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    await act(async () => {
      const fatHigh = field('Fat, target high');
      setter.call(fatHigh, '16');
      fatHigh.dispatchEvent(new Event('input', { bubbles: true }));
      const msnfLow = field('Milk solids · MSNF, target low');
      setter.call(msnfLow, '9');
      msnfLow.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(field('Fat, target high').value).toBe('16');
    expect(field('Milk solids · MSNF, target low').value).toBe('9');
    await advance();
    const { targets } = lastSaved().payload;
    expect(targets.fat).toEqual(['10', '16']);
    expect(targets.msnf).toEqual(['9', '12']);
  });

  it('Clear and a temperature edit in one React batch both land', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await chooseStyle('philadelphia');
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    await act(async () => {
      clearButton().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      setter.call(temperature(), '-16');
      temperature().dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(menu().value).toBe('');
    expect(temperature().value).toBe('-16');
    await advance();
    expect(lastSaved().payload.style).toBeNull();
    expect(lastSaved().payload.serveTempC).toBe('-16');
  });
});

describe('the recipe\'s own scales (TASTE-01, decision 12, T-04)', () => {
  const scalesRegion = () => root().querySelector('section[aria-label="Scales"]');
  const inScales = (label) => scalesRegion().querySelector(`[aria-label="${label}"]`);
  const addScaleButton = () => scalesRegion().querySelector('.mk-add');
  const kindRadio = (word) =>
    [...scalesRegion().querySelectorAll('.segmented__option')].find((option) => option.textContent === word).querySelector('input');
  const cueTexts = () => [...scalesRegion().querySelectorAll('.mk-cue')].map((node) => node.textContent);

  it('opens with Every recipe over the four core scales and only Add scale', async () => {
    await startVanilla();
    expect(cueTexts()).toEqual(['Every recipe']);
    expect(scalesRegion().querySelector('.mk-core').textContent).toBe('Hardness, Scoopability, Smoothness, Sweetness');
    expect(scalesRegion().querySelector('.mk-card')).toBeNull();
    expect(addScaleButton().textContent).toBe('Add scale');
  });

  it('Add scale draws This recipe only and Scale 1 with focus in its Name; typed words and a kind show the stops line', async () => {
    await startVanilla();
    await click(addScaleButton());
    expect(cueTexts()).toEqual(['Every recipe', 'This recipe only']);
    expect(scalesRegion().querySelector('.mk-card__head')).toBeNull();
    expect(scalesRegion().querySelector('.mk-card').getAttribute('aria-label')).toBe('Scale 1');
    expect(scalesRegion().querySelector('.mk-card').firstElementChild.className).toBe('mk-caprow');
    expect([...scalesRegion().querySelectorAll('.mk-cue')].map((node) => node.tagName)).toEqual(['H3', 'H3']);
    expect(document.activeElement).toBe(inScales('Name'));
    expect(scalesRegion().querySelector('.mk-stops')).toBeNull();
    await type(inScales('Name'), 'Creaminess');
    await type(inScales('Low end'), 'thin');
    await type(inScales('High end'), 'rich');
    expect(scalesRegion().querySelector('.mk-stops')).toBeNull();
    await click(kindRadio('Right in the middle'));
    expect(scalesRegion().querySelector('.mk-stops').textContent).toBe('thin · leaning thin · right · leaning rich · rich');
    expect(kindRadio('Right in the middle').checked).toBe(true);
  });

  it('keeps the scale in the saved draft, and closing the tab and Resume bring it back with the same key', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await click(addScaleButton());
    await type(inScales('Name'), 'Creaminess');
    await type(inScales('Low end'), 'thin');
    await type(inScales('High end'), 'rich');
    await click(kindRadio('Right in the middle'));
    await advance();
    const [saved] = lastSaved().payload.scales;
    expect(saved).toEqual({ key: saved.key, name: 'Creaminess', low: 'thin', high: 'rich', kind: 'goldilocks', group: 'declared' });
    expect(saved.key.startsWith('scale-')).toBe(true);
    expectNoRecordWrites();

    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    await mountAt('/notebook');
    await click(buttonByText('Resume'));
    await flush(() => field('Recipe name') !== null);
    expect(inScales('Name').value).toBe('Creaminess');
    expect(inScales('Low end').value).toBe('thin');
    expect(kindRadio('Right in the middle').checked).toBe(true);
    await advance();
    await click(addScaleButton());
    await advance();
    expect(lastSaved().payload.scales[0].key).toBe(saved.key);
  });
});

describe('the Uses checklist and the table under step heads (MAKE-07, plan 11-07)', () => {
  const MILK = 'Whole milk, 3.5% fat';
  const addButton = () => root().querySelector('.ingredient-table-region .mk-head-act');
  const gramsField = (name) => field(`${name}, grams`);
  const heads = () => [...root().querySelectorAll('tr.ingredient-table__step-head')].map((node) => node.textContent);
  const tbodyOf = (name) => gramsField(name).closest('tbody');
  const headOf = (name) => tbodyOf(name).querySelector('tr.ingredient-table__step-head')?.textContent ?? null;

  async function pick(name) {
    await click(addButton());
    const row = [...root().querySelectorAll('.pick__row')].find((node) => node.querySelector('.pick__name').textContent === name);
    await click(row);
  }

  const usesBox = (stepNumber, name) =>
    [...root().querySelectorAll(`fieldset[aria-label="Step ${stepNumber}, uses"] label.method-step__uses-item`)]
      .find((label) => label.textContent === name)
      ?.querySelector('input');

  it('with two rows and one step the table reads Not in a step yet over both; ticking Whole milk draws Step 1 over it', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startVanilla();
    await pick('Sucrose');
    await type(gramsField('Sucrose'), '150');
    await pick(MILK);
    await type(gramsField(MILK), '600');
    // No step: the table is flat.
    expect(heads()).toEqual([]);
    await click(buttonByText('Add step'));
    expect(heads()).toEqual(['Not in a step yet']);
    expect(headOf('Sucrose')).toBe('Not in a step yet');
    expect(headOf(MILK)).toBe('Not in a step yet');

    await click(field('Step 1, change ingredients'));
    expect([...root().querySelectorAll('fieldset[aria-label="Step 1, uses"] label')].map((label) => label.textContent)).toEqual([
      'Sucrose',
      MILK,
    ]);
    await click(usesBox(1, MILK));
    expect(heads()).toEqual(['Step 1', 'Not in a step yet']);
    expect(headOf(MILK)).toBe('Step 1');
    expect(headOf('Sucrose')).toBe('Not in a step yet');
    expect(root().querySelector('p.method-step__uses-line').textContent.startsWith(`uses ${MILK} `)).toBe(true);
    expect(gramsField(MILK).value).toBe('600');

    repository.saveDraft.mockClear();
    await advance();
    const saved = lastSaved().payload;
    const milkRow = saved.rows.find((row) => row.libraryId === 'wholeMilk');
    expect(saved.method[0].uses).toEqual([milkRow.id]);
    expect(milkRow.portions).toEqual([{ step: saved.method[0].n, grams: '600' }]);
    expect(saved.rows.find((row) => row.libraryId === 'sucrose').portions).toEqual([{ step: 1, grams: '150' }]);
    expectNoRecordWrites();
  });

  it('a row ticked into two steps reads a line per step, the Balance follows their sum, and unticking one folds the grams back', async () => {
    await startVanilla();
    await pick(MILK);
    await type(gramsField(MILK), '600');
    await click(buttonByText('Add step'));
    await click(buttonByText('Add step'));
    await click(field('Step 1, change ingredients'));
    await click(usesBox(1, MILK));
    await click(field('Step 2, change ingredients'));
    await click(usesBox(2, MILK));
    // The second tick adds a blank line; the first keeps the 600.
    expect(heads()).toEqual(['Step 1', 'Step 2']);
    const first = field(`${MILK}, grams, portion 1`);
    expect(first.value).toBe('600');
    const second = field(`${MILK}, grams, portion 2`);
    expect(second.value).toBe('');
    await type(first, '400');
    await type(second, '200');
    const total = () => root().querySelector('.ingredient-table tfoot .ingredient-table__plan-grams').textContent;
    expect(total()).toBe('600.0 g');
    expect([...root().querySelectorAll('.ingredient-table__portion-note')].map((node) => node.textContent)).toEqual([
      '400 g of 600.0 g · 100.0% in all',
      '200 g of 600.0 g · 100.0% in all',
    ]);
    await type(second, '250');
    expect(total()).toBe('650.0 g');

    await click(usesBox(2, MILK));
    expect(heads()).toEqual(['Step 1']);
    expect(gramsField(MILK).value).toBe('650');
    expect(root().querySelector('.ingredient-table__portion-note')).toBeNull();
    expect(total()).toBe('650.0 g');
  });

  it('a restored kept draft whose uses and portions disagree opens with the amounts folded, and the kept draft is rewritten consistent', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const record = createDraftRecord('Vanilla');
    record.payload.rows = [
      { id: 'row-milk', libraryId: 'wholeMilk', portions: [{ step: 1, grams: '400' }, { step: 2, grams: '200' }] },
    ];
    record.payload.method = [
      { n: 1, leadIn: 'Warm', instruction: 'Heat it.', uses: ['row-milk'], targets: [] },
      { n: 2, leadIn: 'Chill', instruction: 'Chill it.', uses: [], targets: [] },
    ];
    store.drafts.set(record.versionId, record);
    await mountAt('/notebook/new');
    await flush(() => field('Recipe name') !== null);
    expect(root().querySelectorAll(`textarea[aria-label^="${MILK}, grams"]`)).toHaveLength(1);
    expect(gramsField(MILK).value).toBe('600');
    expect(heads()).toEqual(['Step 1Warm']);
    repository.saveDraft.mockClear();
    await advance();
    expect(lastSaved().payload.rows[0].portions).toEqual([{ step: 1, grams: '600' }]);
  });
});

describe('Save creates the recipe and its first version (MAKE-10, T-11-24, T-11-25, T-11-52)', () => {
  const SUGAR = 'Sucrose';
  const addButton = () => root().querySelector('.ingredient-table-region .mk-head-act');
  const gramsField = (name) => field(`${name}, grams`);
  const saveButton = () => buttonByText('Save') ?? buttonByText('Saving…');
  const line = () => root().querySelector('.notebook-ceremony p.field-error');

  async function pick(name) {
    await click(addButton());
    const row = [...root().querySelectorAll('.pick__row')].find((node) => node.querySelector('.pick__name').textContent === name);
    await click(row);
  }

  // Start, a row with grams: the smallest creation Save accepts.
  async function startWithSugar() {
    await startVanilla();
    await pick(SUGAR);
    await type(gramsField(SUGAR), '150');
  }

  const saved = () => repository.createRecipeWithVersion.mock.calls[0][0];

  it('writes the recipe and its version in one call, with the Sheet code, and lands on the new page', async () => {
    await startWithSugar();
    await click(saveButton());
    await flush(() => location.pathname !== '/notebook/new');

    expect(repository.createRecipeWithVersion).toHaveBeenCalledTimes(1);
    const { recipe, version } = saved();
    expect(recipe.name).toBe('Vanilla');
    expect(version.recipeId).toBe(recipe.id);
    expect(version.versionLabel).toBe('Version 1');
    expect(version.rows).toHaveLength(1);
    expect(version.rows[0].ingredientName).toBe(SUGAR);
    expect(version.rows[0].portions).toEqual([{ step: 0, grams: 150 }]);
    expect(version.method).toEqual([]);
    expect(version.sheetCode).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(version.parentVersionId).toBeNull();
    for (const name of WRITE_SPIES) expect(repository[name]).not.toHaveBeenCalled();

    expect(location.pathname).toBe(`/notebook/${recipe.id}/${version.id}`);
  });

  it('the landing carries the enum word only, then the page says Recipe saved. and clears it after 5 s', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startWithSugar();
    await click(saveButton());
    await flush(() => location.pathname !== '/notebook/new');
    await flush(() => root().querySelector('.page-status')?.textContent === 'Recipe saved.');

    expect(stateTrail).toContainEqual({ focusVersion: true, saved: 'created' });
    expect(root().querySelector('.page-status').textContent).toBe('Recipe saved.');
    // The word is spent once: the entry keeps focusVersion and no longer says 'created'.
    expect(location.state).toEqual({ focusVersion: true });
    await act(async () => {
      vi.advanceTimersByTime(4900);
    });
    expect(root().querySelector('.page-status').textContent).toBe('Recipe saved.');
    await act(async () => {
      vi.advanceTimersByTime(200);
    });
    expect(root().querySelector('.page-status').textContent).toBe('');
  });

  it('the new page reads as a seeded root, and the Notebook lists the recipe with no draft row and no Resume', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startWithSugar();
    // Typed just before Save, inside the debounce window: a pending write the save must end.
    await type(field('Recipe description'), 'Plain and cold.');
    repository.saveDraft.mockClear();
    await click(saveButton());
    await flush(() => location.pathname !== '/notebook/new');
    await flush(() => root().querySelector('.notebook-version__identity') !== null);

    expect(root().querySelector('.notebook-version__identity').textContent).toContain('Version 1');
    expect(root().textContent).toContain('no reason recorded');
    expect(store.drafts.size).toBe(0);

    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    await flush();
    expect(repository.saveDraft).not.toHaveBeenCalled();
    expect(store.drafts.size).toBe(0);

    await act(async () => {
      navigateTo('/notebook');
    });
    await flush(() => buttonByText('New recipe') !== null);
    expect(root().textContent).toContain('Vanilla');
    expect(root().querySelector('.nb__draft')).toBeNull();
    expect(buttonByText('Resume')).toBeNull();
    expect(buttonByText('New recipe')).not.toBeNull();
  });

  it('two quick presses write once', async () => {
    await startWithSugar();
    const gate = deferred();
    repository.createRecipeWithVersion.mockImplementationOnce(async () => {
      await gate.promise;
    });
    await act(async () => {
      saveButton().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      saveButton().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    await flush();
    await act(async () => {
      gate.resolve();
    });
    await flush();
    expect(repository.createRecipeWithVersion).toHaveBeenCalledTimes(1);
  });

  it('a rejected save keeps the draft, gives the writer back, says so under Save and focuses Save', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await startWithSugar();
    await type(field('Recipe description'), 'Plain and cold.');
    repository.saveDraft.mockClear();
    repository.createRecipeWithVersion.mockRejectedValueOnce(new Error('store gone'));
    await click(saveButton());
    await flush();

    expect(location.pathname).toBe('/notebook/new');
    expect(line().textContent).toBe('Couldn’t save the recipe. Try again.');
    expect(line().getAttribute('role')).toBe('status');
    expect(store.drafts.size).toBe(1);
    // The writer is back: the text that was waiting to be written at Save is written now.
    expect(repository.saveDraft).toHaveBeenCalled();
    expect(lastSaved().payload.description).toBe('Plain and cold.');
    expect(store.recipes).toHaveLength(0);
    expect(saveButton().disabled).toBe(false);
    expect(saveButton().textContent).toBe('Save');
    expect(buttonByText('Cancel').disabled).toBe(false);
    expect(field('Recipe name').disabled).toBe(false);
    expect(document.activeElement).toBe(saveButton());

    // A later edit is debounced and written as before, and a second press saves.
    repository.saveDraft.mockClear();
    await type(field('Recipe description'), 'Plain, cold and creamy.');
    await act(async () => {
      vi.advanceTimersByTime(250);
    });
    await flush();
    expect(lastSaved().payload.description).toBe('Plain, cold and creamy.');
    await click(saveButton());
    await flush(() => location.pathname !== '/notebook/new');
    expect(repository.createRecipeWithVersion).toHaveBeenCalledTimes(2);
    expect(store.recipes).toHaveLength(1);
  });

  describe('while the transaction is out', () => {
    async function startHeld() {
      await startVanilla();
      await pick(SUGAR);
      await type(gramsField(SUGAR), '150');
      await click(buttonByText('Add step'));
      await type(field('Step 1, lead-in'), 'Warm');
      await type(field('Step 1, instruction'), 'Warm the sugar.');
      const gate = deferred();
      repository.createRecipeWithVersion.mockImplementationOnce(async (records) => {
        await gate.promise;
        store.recipes.push(structuredClone(records.recipe));
        store.versions.push(structuredClone(records.version));
        store.drafts.delete(records.version.id);
      });
      return gate;
    }

    it('reads Saving…, disables Save, Cancel and the band and ceremony fields, and freezes every other field', async () => {
      await startHeld();
      await click(saveButton());

      expect(saveButton().textContent).toBe('Saving…');
      expect(saveButton().disabled).toBe(true);
      expect(buttonByText('Cancel').disabled).toBe(true);
      expect(field('Recipe name').disabled).toBe(true);
      expect(field('Recipe description').disabled).toBe(true);
      expect(field('Version name').disabled).toBe(true);

      await type(field('Recipe name'), 'Chocolate');
      await type(field('Step 1, lead-in'), 'Warmer');
      await type(gramsField(SUGAR), '999');
      expect(field('Recipe name').value).toBe('Vanilla');
      expect(field('Step 1, lead-in').value).toBe('Warm');
      expect(gramsField(SUGAR).value).toBe('150');
      expect(root().textContent).not.toContain('Chocolate');
    });

    it('Cancel is disabled and pressing it navigates nowhere and deletes nothing', async () => {
      await startHeld();
      await click(saveButton());
      repository.deleteDraft.mockClear();
      await click(buttonByText('Cancel'));
      await flush();
      expect(location.pathname).toBe('/notebook/new');
      expect(repository.deleteDraft).not.toHaveBeenCalled();
    });

    it('a link pressed during the save leaves the page, and the resolve afterwards navigates nowhere', async () => {
      const gate = await startHeld();
      await click(saveButton());
      await act(async () => {
        navigateTo('/notebook');
      });
      await flush(() => location.pathname === '/notebook');
      expect(location.pathname).toBe('/notebook');
      await act(async () => {
        gate.resolve();
      });
      await flush();
      await flush();
      expect(location.pathname).toBe('/notebook');
      expect(stateTrail.some((state) => state?.saved === 'created')).toBe(false);
    });

    it('a rejected save brings every control back with the draft as it was, and the line under Save', async () => {
      await startHeld();
      repository.createRecipeWithVersion.mockReset();
      const gate = deferred();
      repository.createRecipeWithVersion.mockImplementationOnce(async () => {
        await gate.promise;
      });
      await click(saveButton());
      await type(field('Recipe name'), 'Chocolate');
      await act(async () => {
        gate.reject(new Error('store gone'));
      });
      await flush();

      expect(location.pathname).toBe('/notebook/new');
      expect(line().textContent).toBe('Couldn’t save the recipe. Try again.');
      expect(saveButton().disabled).toBe(false);
      expect(buttonByText('Cancel').disabled).toBe(false);
      expect(field('Recipe name').disabled).toBe(false);
      expect(field('Recipe name').value).toBe('Vanilla');
      expect(field('Step 1, lead-in').value).toBe('Warm');
      expect(gramsField(SUGAR).value).toBe('150');
      // And an edit is accepted again.
      await type(field('Recipe name'), 'Chocolate');
      expect(field('Recipe name').value).toBe('Chocolate');
    });
  });

  describe("while Cancel's delete is out (bug-creation-cancel-save-race)", () => {
    it('a Save pressed during the delete, or during the read of the other drafts after it, writes nothing', async () => {
      await startWithSugar();
      const id = [...store.drafts.keys()][0];
      const deleteGate = deferred();
      const listGate = deferred();
      repository.deleteDraft.mockClear();
      repository.listDrafts.mockClear();
      repository.deleteDraft.mockImplementationOnce(async (versionId) => {
        await deleteGate.promise;
        store.drafts.delete(versionId);
      });
      repository.listDrafts.mockImplementationOnce(async () => {
        await listGate.promise;
        return [...store.drafts.values()].map((record) => structuredClone(record));
      });

      await click(buttonByText('Cancel'));
      expect(location.pathname).toBe('/notebook/new');
      expect(repository.deleteDraft).toHaveBeenCalledWith(id, 'create');
      // The screen is as it is today: no busy state, nothing disabled.
      expect(saveButton().textContent).toBe('Save');
      expect(saveButton().disabled).toBe(false);
      expect(buttonByText('Cancel').disabled).toBe(false);
      expect(field('Recipe name').disabled).toBe(false);

      await click(saveButton());
      expect(repository.createRecipeWithVersion).not.toHaveBeenCalled();
      expect(store.recipes).toHaveLength(0);
      expect(location.pathname).toBe('/notebook/new');
      expect(saveButton().textContent).toBe('Save');

      await act(async () => {
        deleteGate.resolve();
      });
      await flush();
      // The read of the other drafts is held, so the page has not left yet.
      expect(location.pathname).toBe('/notebook/new');
      expect(repository.listDrafts).toHaveBeenCalled();
      await click(saveButton());
      expect(repository.createRecipeWithVersion).not.toHaveBeenCalled();

      await act(async () => {
        listGate.resolve();
      });
      await flush(() => location.pathname === '/notebook');
      expect(location.pathname).toBe('/notebook');
      expect(stateTrail).toContainEqual({ discarded: true, createKept: false });
      expect(store.recipes).toHaveLength(0);
      expect(store.versions).toHaveLength(0);
      expect(store.drafts.size).toBe(0);
      expect(repository.createRecipeWithVersion).not.toHaveBeenCalled();
      expectNoRecordWrites();
    });

    it('a Cancel whose delete fails gives the lock back, and Save then writes the recipe once', async () => {
      await startWithSugar();
      repository.deleteDraft.mockRejectedValueOnce(new Error('store gone'));
      await click(buttonByText('Cancel'));
      await flush();
      expect(location.pathname).toBe('/notebook/new');
      expect(saveButton().textContent).toBe('Save');
      expect(saveButton().disabled).toBe(false);

      await click(saveButton());
      await flush(() => location.pathname !== '/notebook/new');
      expect(repository.createRecipeWithVersion).toHaveBeenCalledTimes(1);
      expect(store.recipes).toHaveLength(1);
      const { recipe, version } = saved();
      expect(location.pathname).toBe(`/notebook/${recipe.id}/${version.id}`);
    });

    it('a Cancel whose delete fails gives the lock back, and a second Cancel discards', async () => {
      await startWithSugar();
      repository.deleteDraft.mockRejectedValueOnce(new Error('store gone'));
      await click(buttonByText('Cancel'));
      await flush();
      expect(location.pathname).toBe('/notebook/new');

      await click(buttonByText('Cancel'));
      await flush(() => location.pathname === '/notebook');
      expect(location.pathname).toBe('/notebook');
      expect(stateTrail).toContainEqual({ discarded: true, createKept: false });
      expect(store.drafts.size).toBe(0);
      expect(repository.deleteDraft).toHaveBeenCalledTimes(2);
      expect(repository.createRecipeWithVersion).not.toHaveBeenCalled();
    });
  });
});

describe('Save refuses everything the store file would refuse, all at once, writing nothing (MAKE-10, D-08 to D-11, T-11-27, T-11-53)', () => {
  const MILK = 'Whole milk, 3.5% fat';
  const SUGAR = 'Sucrose';
  const addButton = () => root().querySelector('.ingredient-table-region .mk-head-act');
  const gramsField = (name) => field(`${name}, grams`);
  const saveButton = () => buttonByText('Save');
  const scalesRegion = () => root().querySelector('section[aria-label="Scales"]');
  const inCard = (card, label) => scalesRegion().querySelector(`.mk-card[aria-label="${card}"] [aria-label="${label}"]`);
  const kindRadio = (card, word) =>
    [...scalesRegion().querySelectorAll(`.mk-card[aria-label="${card}"] .segmented__option`)]
      .find((option) => option.textContent === word)
      .querySelector('input');

  async function pick(name) {
    await click(addButton());
    const row = [...root().querySelectorAll('.pick__row')].find((node) => node.querySelector('.pick__name').textContent === name);
    await click(row);
  }

  // A creation that can be saved, then one thing broken per case.
  async function startReady() {
    await startVanilla();
    await pick(SUGAR);
    await type(gramsField(SUGAR), '150');
  }

  // Focus is somewhere else when Save is pressed, so a focus that lands is a move.
  async function pressSave() {
    field('Recipe description').focus();
    await click(saveButton());
    await flush();
  }

  const expectRefused = () => {
    expect(repository.createRecipeWithVersion).not.toHaveBeenCalled();
    expect(location.pathname).toBe('/notebook/new');
    expect(store.drafts.size).toBe(1);
  };

  it('a blank draft writes nothing, shows Enter a recipe name. under the name and focuses it; fixing the name clears the message', async () => {
    await startVanilla();
    await type(field('Recipe name'), '');
    await pressSave();

    expectRefused();
    const nameField = field('Recipe name');
    const message = root().querySelector('#creation-name-error');
    expect(message.textContent).toBe('Enter a recipe name.');
    expect(nameField.getAttribute('aria-invalid')).toBe('true');
    expect(nameField.getAttribute('aria-describedby')).toBe('creation-name-error');
    expect(document.activeElement).toBe(nameField);
    expect(root().querySelector('.notebook-ceremony p.field-error')).toBeNull();

    await type(nameField, 'Vanilla');
    expect(root().querySelector('#creation-name-error')).toBeNull();
    expect(nameField.getAttribute('aria-invalid')).toBeNull();
  });

  it('a blank Version name shows Required as an error under it and takes focus', async () => {
    await startReady();
    await type(field('Version name'), '   ');
    await pressSave();

    expectRefused();
    const versionField = field('Version name');
    const message = root().querySelector('#creation-version-error');
    expect(message.textContent).toBe('Required');
    expect(message.classList.contains('field-error')).toBe(true);
    expect(versionField.getAttribute('aria-invalid')).toBe('true');
    expect(versionField.getAttribute('aria-describedby')).toBe('creation-version-error');
    expect(document.activeElement).toBe(versionField);
  });

  it('no rows focuses Add ingredient, or the picker\'s Name field while the picker is open in its place', async () => {
    await startVanilla();
    await pressSave();
    expectRefused();
    expect(document.activeElement).toBe(addButton());

    await click(addButton());
    expect(addButton()).toBeNull();
    await pressSave();
    expectRefused();
    expect(document.activeElement).toBe(root().querySelector('.ingredient-table-region .pick .ing__filters textarea'));
  });

  it('a draft whose only problem is a blank step lead-in focuses "Step 1, lead-in"', async () => {
    await startReady();
    await click(buttonByText('Add step'));
    await type(field('Step 1, instruction'), 'Heat the sugar.');
    await pressSave();

    expectRefused();
    expect(document.activeElement).toBe(field('Step 1, lead-in'));
  });

  it('a blank instruction, and a target with one side blank, focus their own fields', async () => {
    await startReady();
    await click(buttonByText('Add step'));
    await type(field('Step 1, lead-in'), 'Warm');
    await pressSave();
    expect(document.activeElement).toBe(field('Step 1, instruction'));

    await type(field('Step 1, instruction'), 'Heat the sugar.');
    await click(field('Step 1, Add target'));
    await type(field('Step 1, target label'), 'Heat to');
    await pressSave();
    expectRefused();
    expect(document.activeElement).toBe(field('Step 1, target value'));
  });

  it('a draft whose only problem is a scale\'s blank High end focuses that card\'s High end field', async () => {
    await startReady();
    await click(scalesRegion().querySelector('.mk-add'));
    await type(inCard('Scale 1', 'Name'), 'Chew');
    await type(inCard('Scale 1', 'Low end'), 'soft');
    await click(kindRadio('Scale 1', 'Right in the middle'));
    await pressSave();

    expectRefused();
    expect(document.activeElement).toBe(inCard('Scale 1', 'High end'));
  });

  it('a draft whose only problem is an unpicked kind focuses the card\'s first Kind radio', async () => {
    await startReady();
    await click(scalesRegion().querySelector('.mk-add'));
    await type(inCard('Scale 1', 'Name'), 'Chew');
    await type(inCard('Scale 1', 'Low end'), 'soft');
    await type(inCard('Scale 1', 'High end'), 'firm');
    await pressSave();

    expectRefused();
    expect(document.activeElement).toBe(scalesRegion().querySelector('.mk-card[aria-label="Scale 1"] input[type="radio"]'));
  });

  it('a blank problem focuses its card\'s Name, and a repeated one refuses too', async () => {
    await startReady();
    const problemsRegion = () => root().querySelector('section[aria-label="Problems"]');
    await click(problemsRegion().querySelector('.mk-add'));
    await click(problemsRegion().querySelector('.mk-add'));
    await type(problemsRegion().querySelector('.mk-card[aria-label="Problem 2"] textarea[aria-label="Name"]'), 'Icy');
    await pressSave();
    expectRefused();
    expect(document.activeElement).toBe(problemsRegion().querySelector('.mk-card[aria-label="Problem 1"] textarea[aria-label="Name"]'));

    await type(problemsRegion().querySelector('.mk-card[aria-label="Problem 1"] textarea[aria-label="Name"]'), ' Icy ');
    await pressSave();
    expectRefused();
    expect(document.activeElement).toBe(problemsRegion().querySelector('.mk-card[aria-label="Problem 2"] textarea[aria-label="Name"]'));
  });

  it('a draft whose only problem is a 309-digit grams line writes nothing and focuses that line', async () => {
    await startReady();
    await type(gramsField(SUGAR), '9'.repeat(309));
    await pressSave();

    expectRefused();
    expect(document.activeElement).toBe(gramsField(SUGAR));
  });

  it('Whole milk split across steps 1 and 2 with 308 nines in each line (each finite, their sum not) writes nothing and focuses the step 2 line', async () => {
    await startVanilla();
    await pick(MILK);
    await click(buttonByText('Add step'));
    await click(buttonByText('Add step'));
    for (const n of [1, 2]) {
      await type(field(`Step ${n}, lead-in`), `Step ${n}`);
      await type(field(`Step ${n}, instruction`), 'Do it.');
      await click(field(`Step ${n}, change ingredients`));
      await click(
        [...root().querySelectorAll(`fieldset[aria-label="Step ${n}, uses"] label.method-step__uses-item`)]
          .find((label) => label.textContent === MILK)
          .querySelector('input'),
      );
    }
    await type(field(`${MILK}, grams, portion 1`), '9'.repeat(308));
    await type(field(`${MILK}, grams, portion 2`), '9'.repeat(308));
    await pressSave();

    expectRefused();
    expect(document.activeElement).toBe(field(`${MILK}, grams, portion 2`));
  });

  // The split row both overflow cases use: Whole milk in steps 1 and 2, two lines.
  async function splitMilkAcrossTwoSteps() {
    await startVanilla();
    await pick(MILK);
    await click(buttonByText('Add step'));
    await click(buttonByText('Add step'));
    for (const n of [1, 2]) {
      await type(field(`Step ${n}, lead-in`), `Step ${n}`);
      await type(field(`Step ${n}, instruction`), 'Do it.');
      await click(field(`Step ${n}, change ingredients`));
      await click(
        [...root().querySelectorAll(`fieldset[aria-label="Step ${n}, uses"] label.method-step__uses-item`)]
          .find((label) => label.textContent === MILK)
          .querySelector('input'),
      );
    }
  }

  it('a blank grams line and a blank lead-in show both messages at once, focus the first in page order, and each clears on its own fix (D-08, D-10, D-11, T-11-32)', async () => {
    await startReady();
    await click(buttonByText('Add step'));
    await type(field('Step 1, instruction'), 'Heat the sugar.');
    await type(gramsField(SUGAR), '');
    await pressSave();

    expectRefused();
    const line = root().querySelector(`tr[data-line="${gramsField(SUGAR).closest('tr').getAttribute('data-line')}"]`);
    expect(line.querySelector('.field-error').textContent).toBe(`${SUGAR} needs an amount, or remove it`);
    expect(gramsField(SUGAR).getAttribute('aria-invalid')).toBe('true');
    expect(gramsField(SUGAR).getAttribute('aria-describedby')).toBe(line.querySelector('.field-error').id);
    const leadMessage = root().querySelector('#create-step-1-lead-error');
    expect(leadMessage.textContent).toBe('Required');
    expect(field('Step 1, lead-in').getAttribute('aria-invalid')).toBe('true');
    expect(field('Step 1, lead-in').getAttribute('aria-describedby')).toBe('create-step-1-lead-error');
    // The grams table is above the steps, so the line is first in page order.
    expect(document.activeElement).toBe(gramsField(SUGAR));

    await type(field('Step 1, lead-in'), 'Warm');
    expect(root().querySelector('#create-step-1-lead-error')).toBeNull();
    expect(field('Step 1, lead-in').getAttribute('aria-invalid')).toBeNull();
    expect(line.querySelector('.field-error')).not.toBeNull();
  });

  it('a second refused press with focus elsewhere puts focus back on the first refused field (D-11)', async () => {
    await startReady();
    await click(buttonByText('Add step'));
    await type(field('Step 1, instruction'), 'Heat the sugar.');
    await pressSave();
    expectRefused();
    expect(document.activeElement).toBe(field('Step 1, lead-in'));

    await pressSave();
    expectRefused();
    expect(document.activeElement).toBe(field('Step 1, lead-in'));
  });

  it('Whole milk split across steps 1 and 2 with 308 nines in each line shows the not-a-number sentence under the step 2 line only, and typing 400 into step 1 clears it (T-11-65)', async () => {
    await splitMilkAcrossTwoSteps();
    await type(field(`${MILK}, grams, portion 1`), '9'.repeat(308));
    await type(field(`${MILK}, grams, portion 2`), '9'.repeat(308));
    await pressSave();

    expectRefused();
    const last = field(`${MILK}, grams, portion 2`);
    const row = last.closest('tr');
    const message = row.querySelector('.field-error');
    expect(message.textContent).toBe(`${MILK}'s amount is not a number`);
    expect(row.classList.contains('is-marked')).toBe(true);
    expect(last.getAttribute('aria-invalid')).toBe('true');
    expect(last.getAttribute('aria-describedby')).toBe(message.id);
    expect(document.activeElement).toBe(last);
    const first = field(`${MILK}, grams, portion 1`);
    expect(first.closest('tr').querySelector('.field-error')).toBeNull();
    expect(first.getAttribute('aria-invalid')).toBeNull();

    await type(first, '400');
    expect(row.querySelector('.field-error')).toBeNull();
    expect(last.getAttribute('aria-invalid')).toBeNull();
  });

  it('no rows shows Add at least one ingredient. under the Ingredients heading, describes and focuses Add ingredient, and picking a row clears it (D-11)', async () => {
    await startVanilla();
    await pressSave();

    expectRefused();
    const message = root().querySelector('#create-no-rows-error');
    expect(message.textContent).toBe('Add at least one ingredient.');
    expect(message.className).toBe('field-error');
    expect(message.previousElementSibling.classList.contains('mk-head-row')).toBe(true);
    expect(addButton().getAttribute('aria-describedby')).toBe('create-no-rows-error');
    expect(document.activeElement).toBe(addButton());

    await pressSave();
    expectRefused();
    expect(document.activeElement).toBe(addButton());

    await pick(SUGAR);
    expect(root().querySelector('#create-no-rows-error')).toBeNull();
  });

  it("no rows with the picker open shows the message, describes the picker's Name field by it and focuses that field (T-11-51)", async () => {
    await startVanilla();
    await click(addButton());
    await pressSave();

    expectRefused();
    const pickerName = root().querySelector('.ingredient-table-region .pick .ing__filters textarea');
    expect(root().querySelector('#create-no-rows-error').textContent).toBe('Add at least one ingredient.');
    expect(pickerName.getAttribute('aria-describedby')).toBe('create-no-rows-error');
    expect(document.activeElement).toBe(pickerName);
  });

  it('a draft with two problems Bitter shows the sentence under the second only and writes nothing (D-25, T-11-33)', async () => {
    await startReady();
    const problemsRegion = () => root().querySelector('section[aria-label="Problems"]');
    const problemName = (n) => problemsRegion().querySelector(`.mk-card[aria-label="Problem ${n}"] textarea[aria-label="Name"]`);
    await click(problemsRegion().querySelector('.mk-add'));
    await click(problemsRegion().querySelector('.mk-add'));
    await type(problemName(1), 'Bitter');
    await type(problemName(2), 'Bitter');
    await pressSave();

    expectRefused();
    expect(root().querySelector('#create-problem-1-error').textContent).toBe('This problem is already listed.');
    expect(problemName(2).getAttribute('aria-invalid')).toBe('true');
    expect(problemName(2).getAttribute('aria-describedby')).toBe('create-problem-1-error');
    expect(root().querySelector('#create-problem-0-error')).toBeNull();
    expect(problemName(1).getAttribute('aria-invalid')).toBeNull();
    expect(document.activeElement).toBe(problemName(2));

    await type(problemName(2), 'Icy');
    expect(root().querySelector('#create-problem-1-error')).toBeNull();
  });

  it('an unpicked kind and a blank Low end show Required under their fields at once, the radiogroup described', async () => {
    await startReady();
    await click(scalesRegion().querySelector('.mk-add'));
    await type(inCard('Scale 1', 'Name'), 'Chew');
    await type(inCard('Scale 1', 'High end'), 'firm');
    await pressSave();

    expectRefused();
    expect(scalesRegion().querySelectorAll('.field-error')).toHaveLength(2);
    const lowMessage = scalesRegion().querySelector('.mk-card[aria-label="Scale 1"] .mk-pair label:first-child .field-error');
    expect(lowMessage.textContent).toBe('Required');
    expect(inCard('Scale 1', 'Low end').getAttribute('aria-describedby')).toBe(lowMessage.id);
    const group = scalesRegion().querySelector('.mk-card[aria-label="Scale 1"] [role="radiogroup"]');
    expect(group.getAttribute('aria-invalid')).toBe('true');
    const kindMessage = root().querySelector(`#${group.getAttribute('aria-describedby')}`);
    expect(kindMessage.textContent).toBe('Required');
    expect(group.parentElement.contains(kindMessage)).toBe(true);
    expect(document.activeElement).toBe(inCard('Scale 1', 'Low end'));

    await click(kindRadio('Scale 1', 'Low to high'));
    expect(group.getAttribute('aria-invalid')).toBeNull();
  });

  it('an own scale name and end word and a problem over their word limits show their sentence under the field, write nothing and focus the first (Mark 2026-11-16)', async () => {
    await startReady();
    const problemsRegion = () => root().querySelector('section[aria-label="Problems"]');
    const problemName = () => problemsRegion().querySelector('.mk-card[aria-label="Problem 1"] textarea[aria-label="Name"]');
    const sentenceOf = (node) => root().querySelector(`#${node.getAttribute('aria-describedby')}`);
    await click(scalesRegion().querySelector('.mk-add'));
    await type(inCard('Scale 1', 'Name'), 'Dark chocolate flecks');
    await type(inCard('Scale 1', 'Low end'), 'barely a few');
    await type(inCard('Scale 1', 'High end'), 'far, far too many');
    await click(kindRadio('Scale 1', 'Right in the middle'));
    await click(problemsRegion().querySelector('.mk-add'));
    await type(problemName(), 'Crunchy ice crystals all along the edges of the tub');
    await pressSave();

    expectRefused();
    const nameMessage = sentenceOf(inCard('Scale 1', 'Name'));
    expect(nameMessage.textContent).toBe('Use 16 characters or fewer.');
    expect(nameMessage.classList.contains('field-error')).toBe(true);
    expect(inCard('Scale 1', 'Name').getAttribute('aria-invalid')).toBe('true');
    const highMessage = sentenceOf(inCard('Scale 1', 'High end'));
    expect(highMessage.textContent).toBe('Use 12 characters or fewer.');
    expect(highMessage.classList.contains('field-error')).toBe(true);
    expect(inCard('Scale 1', 'High end').getAttribute('aria-invalid')).toBe('true');
    expect(inCard('Scale 1', 'Low end').getAttribute('aria-invalid')).toBeNull();
    expect(inCard('Scale 1', 'Low end').getAttribute('aria-describedby')).toBeNull();
    const problemMessage = sentenceOf(problemName());
    expect(problemMessage.textContent).toBe('Use 40 characters or fewer.');
    expect(problemMessage.classList.contains('field-error')).toBe(true);
    expect(problemName().getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(inCard('Scale 1', 'Name'));

    await type(inCard('Scale 1', 'Name'), 'Chocolate flecks');
    expect(inCard('Scale 1', 'Name').getAttribute('aria-invalid')).toBeNull();
    expect(scalesRegion().querySelectorAll('.field-error')).toHaveLength(1);
  });

  it('own scale words and a problem exactly at their limits, with spaces around them, save trimmed (Mark 2026-11-16)', async () => {
    await startReady();
    const problemsRegion = () => root().querySelector('section[aria-label="Problems"]');
    await click(scalesRegion().querySelector('.mk-add'));
    await type(inCard('Scale 1', 'Name'), 'Burnt sugar note');
    await type(inCard('Scale 1', 'Low end'), ' barely there ');
    await type(inCard('Scale 1', 'High end'), 'overwhelming');
    await click(kindRadio('Scale 1', 'Low to high'));
    await click(problemsRegion().querySelector('.mk-add'));
    await type(
      problemsRegion().querySelector('.mk-card[aria-label="Problem 1"] textarea[aria-label="Name"]'),
      ' Crunchy ice crystals all along the edges ',
    );
    await click(saveButton());
    await flush(() => location.pathname !== '/notebook/new');

    expect(repository.createRecipeWithVersion).toHaveBeenCalledTimes(1);
    const { version } = repository.createRecipeWithVersion.mock.calls[0][0];
    expect(version.declaredAxes[0]).toMatchObject({ name: 'Burnt sugar note', low: 'barely there', high: 'overwhelming' });
    expect(version.declaredFlaws).toEqual(['Crunchy ice crystals all along the edges']);
  });

  it('with the draft fixed, the same press saves', async () => {
    await startReady();
    await click(buttonByText('Add step'));
    await pressSave();
    expectRefused();
    await type(field('Step 1, lead-in'), 'Warm');
    await type(field('Step 1, instruction'), 'Heat the sugar.');
    await click(saveButton());
    await flush(() => location.pathname !== '/notebook/new');
    expect(repository.createRecipeWithVersion).toHaveBeenCalledTimes(1);
    expect(repository.createRecipeWithVersion.mock.calls[0][0].version.method.map((step) => step.leadIn)).toEqual(['Warm']);
  });
});

describe('the band fields are one-row textareas that stay one line (bug-ipad-tab-lost-from-single-line-fields)', () => {
  // iPadOS 27 Safari drops a hardware Tab from every input element; a textarea takes it.
  async function keydown(element, init) {
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter', ...init });
    let notPrevented;
    await act(async () => {
      notPrevented = element.dispatchEvent(event);
    });
    return notPrevented;
  }

  it('draws Recipe name and Version name as one-row ink-field textareas, Version name still required', async () => {
    await startVanilla();
    for (const label of ['Recipe name', 'Version name']) {
      const element = field(label);
      expect(element.tagName).toBe('TEXTAREA');
      expect(element.getAttribute('rows')).toBe('1');
      expect(element.hasAttribute('type')).toBe(false);
      expect(element.className).toBe('ink-field');
    }
    expect(field('Version name').required).toBe(true);
  });

  it('prevents Return on each, with or without Shift, and leaves the value alone', async () => {
    await startVanilla();
    for (const label of ['Recipe name', 'Version name']) {
      const before = field(label).value;
      expect(await keydown(field(label), {})).toBe(false);
      expect(await keydown(field(label), { shiftKey: true })).toBe(false);
      expect(field(label).value).toBe(before);
    }
  });

  it('removes every line break that arrives by paste or any other edit', async () => {
    await startVanilla();
    for (const label of ['Recipe name', 'Version name']) {
      await type(field(label), 'Fresh\nmint\r\n');
      expect(field(label).value).toBe('Freshmint');
    }
  });
});

// PHONE-01, CONTRACT section 4 and section 11 number 5c: below 724 the two
// editor addresses show the desk page and mount no editor. The routes wrap the
// editor in DeskOnly exactly as router.jsx does, over a mutable window width
// that fires its 'change' listeners (Shell.flyout.test.jsx's model). The routes
// under test hold no Shell, so no other caller of the drafts store exists.
describe("Below 724 the editor's addresses show the desk page (PHONE-01, CONTRACT section 4)", () => {
  let width = 1024;
  let lists = [];

  function evaluate(query) {
    const max = query.match(/max-width:\s*([\d.]+)px/);
    const min = query.match(/min-width:\s*([\d.]+)px/);
    if (max) return width <= Number(max[1]);
    if (min) return width >= Number(min[1]);
    return false;
  }

  function installWidth(initialWidth) {
    width = initialWidth;
    lists = [];
    Element.prototype.scrollIntoView = vi.fn();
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
    await flush();
  }

  async function mountDesk(path, initialWidth) {
    installWidth(initialWidth);
    const container = document.createElement('div');
    document.body.appendChild(container);
    const mounted = createRoot(container);
    current = { container, root: mounted };
    await act(async () => {
      mounted.render(
        <StrictMode>
          <CatalogFixture>
            <MemoryRouter initialEntries={[path]}>
              <Probe />
              <Routes>
                <Route element={<Outlet context={0} />}>
                  <Route path="/notebook" element={<p>Notebook page</p>} />
                  <Route path="/notebook/new" element={<DeskOnly title="New recipe"><CreationRoute /></DeskOnly>} />
                  <Route path="/notebook/:recipeId/:versionId/edit" element={<DeskOnly title="Edit"><EditRoute /></DeskOnly>} />
                <Route path="/notebook/:recipeId/:versionId" element={<p>Version page</p>} />
                </Route>
              </Routes>
            </MemoryRouter>
          </CatalogFixture>
        </StrictMode>,
      );
    });
    await flush();
    return container;
  }

  function editDraftRecord() {
    return buildDraftRecord({
      versionId: 'v-edit',
      kind: 'edit',
      payload: blankCreateDraft({ recipeId: 'r-edit', versionId: 'v-edit', name: 'Kept edit' }),
      now: '2026-10-20T09:00:00.000Z',
    });
  }

  // The page, element by element: the title, then (Edit only) the one link line,
  // then the note; no control, no field. The one a, when there is one, is the
  // link line's own (CONTRACT section 12).
  function expectDeskPage(title, note, forLine = null) {
    const page = root().querySelector('.list-page.place');
    expect(page).not.toBeNull();
    const kids = [...page.children];
    expect(kids[0].matches('h1.place__title')).toBe(true);
    expect(kids[0].textContent).toBe(title);
    if (forLine === null) {
      expect(kids.map((kid) => kid.tagName)).toEqual(['H1', 'P']);
      expect(page.querySelector('p.place__for')).toBeNull();
      expect(page.querySelector('a')).toBeNull();
    } else {
      expect(kids.map((kid) => kid.tagName)).toEqual(['H1', 'P', 'P']);
      expect(kids[1].matches('p.place__for')).toBe(true);
      const links = kids[1].querySelectorAll('a');
      expect(links).toHaveLength(1);
      expect(kids[1].children).toHaveLength(1);
      expect(links[0].textContent).toBe(forLine.text);
      expect(links[0].getAttribute('href')).toBe(forLine.href);
      expect(links[0].getAttribute('tabindex')).toBe('0');
      expect(page.querySelectorAll('a')).toHaveLength(1);
    }
    expect(kids[kids.length - 1].matches('p.place__note')).toBe(true);
    expect(kids[kids.length - 1].textContent).toBe(note);
    expect(page.querySelector('button, textarea, input')).toBeNull();
    expect(root().querySelector('[aria-label="Recipe name"]')).toBeNull();
  }

  // The page reads and never writes: neither write was called and the drafts
  // are deep-equal to the copy taken before the mount.
  function expectDraftsNotWritten(before) {
    expect(repository.saveDraft).not.toHaveBeenCalled();
    expect(repository.deleteDraft).not.toHaveBeenCalled();
    expect([...store.drafts.entries()]).toEqual(before);
  }

  const EDIT_LINK = { text: 'Coffee · Version 1', href: '/notebook/r-edit/v-edit' };

  function storeCoffee() {
    store.recipes.push({ id: 'r-edit', name: 'Coffee' });
    store.versions.push({
      id: 'v-edit',
      recipeId: 'r-edit',
      versionLabel: 'Version 1',
      createdAt: '2026-10-20T08:00:00.000Z',
    });
  }

  it('D1: New recipe with nothing kept reads Done in a wider window and holds no link line', async () => {
    await mountDesk('/notebook/new', 393);
    expectDeskPage('New recipe', 'Done in a wider window.');
    expectDraftsNotWritten([]);
  });

  it('D2: a cold visit at 393 to /notebook/new names a kept create draft in plain text and leaves it alone', async () => {
    store.drafts.set('v-kept', createDraftRecord('Vanilla'));
    const before = structuredClone([...store.drafts.entries()]);
    await mountDesk('/notebook/new', 393);

    expectDeskPage('New recipe', 'Draft: Vanilla. Finish it in a wider window.');
    expect(location.pathname).toBe('/notebook/new');
    expect(repository.listDrafts).toHaveBeenCalled();
    expectDraftsNotWritten(before);
  });

  it('D3: a blank name reads Untitled and a name with markup stays text', async () => {
    store.drafts.set('v-kept', createDraftRecord(''));
    await mountDesk('/notebook/new', 393);
    expectDeskPage('New recipe', 'Draft: Untitled. Finish it in a wider window.');
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;

    store.drafts.set('v-kept', createDraftRecord('<b>x</b>'));
    await mountDesk('/notebook/new', 393);
    expectDeskPage('New recipe', 'Draft: <b>x</b>. Finish it in a wider window.');
    expect(root().querySelector('.list-page.place b')).toBeNull();
  });

  it('D4: only a kept edit on the New recipe address names nothing', async () => {
    store.drafts.set('v-edit', editDraftRecord());
    await mountDesk('/notebook/new', 393);
    expectDeskPage('New recipe', 'Done in a wider window.');
  });

  it('D5: the Edit address with nothing kept holds the one link line to its version and writes nothing', async () => {
    storeCoffee();
    await mountDesk('/notebook/r-edit/v-edit/edit', 393);
    expectDeskPage('Edit', 'Done in a wider window.', EDIT_LINK);
    expect(location.pathname).toBe('/notebook/r-edit/v-edit/edit');
    expectDraftsNotWritten([]);
  });

  // An edit that fits its version: the record carries the base of the version as it is stored (261224-r76).
  function fittingEditRecord() {
    Object.assign(store.versions[0], { rows: [], method: [] });
    const version = store.versions[0];
    return { ...editDraftRecord(), ...editBase(editSeed(version, store.recipes[0], []), version) };
  }

  it('D6: a cold visit at 393 to the edit address says the edit is kept, keeps the link line and leaves the draft alone', async () => {
    storeCoffee();
    store.drafts.set('v-edit', fittingEditRecord());
    const before = structuredClone([...store.drafts.entries()]);
    await mountDesk('/notebook/r-edit/v-edit/edit', 393);

    expectDeskPage('Edit', 'Edit kept. Finish it in a wider window.', EDIT_LINK);
    expect(location.pathname).toBe('/notebook/r-edit/v-edit/edit');
    expect(repository.getDraft).toHaveBeenCalledWith('v-edit');
    expectDraftsNotWritten(before);
  });

  it('D6b: at 393 an edit that no longer fits goes to its version\'s page, the draft left alone', async () => {
    storeCoffee();
    store.drafts.set('v-edit', { ...fittingEditRecord(), baseVersion: 'moved', baseFingerprint: 'moved' });
    const before = structuredClone([...store.drafts.entries()]);
    await mountDesk('/notebook/r-edit/v-edit/edit', 393);
    await flush(() => location.pathname === '/notebook/r-edit/v-edit');
    expect(location.pathname).toBe('/notebook/r-edit/v-edit');
    expect(root().textContent).toContain('Version page');
    expectDraftsNotWritten(before);
  });

  it('D7: an Edit address naming no stored version reads Done in a wider window with no link line', async () => {
    store.drafts.set('v-edit', editDraftRecord());
    const before = structuredClone([...store.drafts.entries()]);
    await mountDesk('/notebook/r-edit/v-edit/edit', 393);
    expectDeskPage('Edit', 'Done in a wider window.');
    expectDraftsNotWritten(before);
  });

  it('D8: the cut is 724: 723 names the kept draft and 724 shows the editor', async () => {
    store.drafts.set('v-kept', createDraftRecord('Vanilla'));
    await mountDesk('/notebook/new', 723);
    expectDeskPage('New recipe', 'Draft: Vanilla. Finish it in a wider window.');
    await setWidth(724);
    expect(field('Recipe name')).not.toBeNull();
    expect(root().querySelector('.list-page.place')).toBeNull();
  });

  it('D9: narrowing an open editor writes what was typed inside the 250 ms window, the page names it, and widening restores it', async () => {
    store.drafts.set('v-kept', createDraftRecord('Vanilla'));
    await mountDesk('/notebook/new', 1024);
    await flush(() => field('Recipe name') !== null);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    repository.saveDraft.mockClear();
    await type(field('Recipe name'), 'Fresh mint');
    expect(repository.saveDraft).not.toHaveBeenCalled();

    await setWidth(393);
    // The unmount flush started the write; await it, not just the page showing.
    await flush(() => repository.saveDraft.mock.calls.length > 0);
    await expect(repository.saveDraft.mock.results[0].value).resolves.toBeUndefined();
    expect(repository.saveDraft).toHaveBeenCalledTimes(1);
    expect(store.drafts.get('v-kept').payload.name).toBe('Fresh mint');
    expect(repository.deleteDraft).not.toHaveBeenCalled();
    // The page reads after that write, so it names what was typed.
    await flush(() => root().querySelector('p.place__note')?.textContent.startsWith('Draft: Fresh mint'));
    expectDeskPage('New recipe', 'Draft: Fresh mint. Finish it in a wider window.');

    await setWidth(1024);
    await flush(() => field('Recipe name') !== null);
    expect(field('Recipe name').value).toBe('Fresh mint');
  });

  it('router.jsx holds each DeskOnly wrapper once and declares neither editor route through Component', () => {
    const source = readFileSync(resolve(import.meta.dirname, '../router.jsx'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    expect(source.split('<DeskOnly title="New recipe">').length - 1).toBe(1);
    expect(source.split('<DeskOnly title="Edit">').length - 1).toBe(1);
    expect(source).not.toMatch(/Component:\s*CreationRoute/);
    expect(source).not.toMatch(/Component:\s*EditRoute/);
  });
});

describe('Add ingredient on a row lands the pick right after it (STRUCT-05, D-09, CONTRACT section 5 and 11 number 9)', () => {
  const SUGAR = 'Sucrose';
  const MILK = 'Whole milk, 3.5% fat';
  const CREAM = 'Heavy cream, 36% fat';
  const SALT = 'Fine sea salt';
  const DEXTROSE = 'Dextrose';
  const headingAdd = () => root().querySelector('.ingredient-table-region .mk-head-act');
  const rowAdd = (name) => root().querySelector(`tr[aria-label^="${name},"] button[data-act="add-ingredient"]`);
  const pickerCancel = () => root().querySelector('.ingredient-table-region .pick__head button');
  const pickerName = () => root().querySelector('.ingredient-table-region .pick .ing__filters textarea');
  const gramsField = (name) => field(`${name}, grams`);
  const usesBox = (stepNumber, name) =>
    [...root().querySelectorAll(`fieldset[aria-label="Step ${stepNumber}, uses"] label.method-step__uses-item`)]
      .find((label) => label.textContent === name)
      ?.querySelector('input');
  // Each tbody of the table: its step head (null for a flat table) and its rows' names in order.
  const groups = () =>
    [...root().querySelectorAll('.ingredient-table tbody')].map((tbody) => ({
      head: tbody.querySelector('tr.ingredient-table__step-head')?.textContent ?? null,
      names: [...tbody.querySelectorAll('td.ingredient-table__col-name')].map((cell) => cell.firstChild.textContent),
    }));

  // A row of the table by its accessible name, and the one row the picker stands in (CONTRACT section 13).
  const rowOf = (name) => [...root().querySelectorAll('.ingredient-table tbody tr')].find((tr) => (tr.getAttribute('aria-label') ?? '').startsWith(`${name},`));
  const pickRow = () => root().querySelector('tr.ingredient-table__pick');
  const pickLabel = () => root().querySelector('div.pick').getAttribute('aria-label');

  async function pickFromPicker(name) {
    const row = [...root().querySelectorAll('.pick__row')].find((node) => node.querySelector('.pick__name').textContent === name);
    await click(row);
  }

  async function pickFromHeading(name) {
    await click(headingAdd());
    await pickFromPicker(name);
  }

  // Four rows: Sucrose and Whole milk in Step 1; Heavy cream and Fine sea salt in no step.
  async function seed() {
    await startVanilla();
    for (const name of [SUGAR, MILK, CREAM, SALT]) {
      await pickFromHeading(name);
      await type(gramsField(name), '100');
    }
    await click(buttonByText('Add step'));
    await click(field('Step 1, change ingredients'));
    await click(usesBox(1, SUGAR));
    await click(usesBox(1, MILK));
    await click(field('Step 1, done'));
    expect(groups()).toEqual([
      { head: 'Step 1', names: [SUGAR, MILK] },
      { head: 'Not in a step yet', names: [CREAM, SALT] },
    ]);
  }

  it("a step row's Add ingredient opens the picker in its place, and the pick lands right after that row, in its step, ticked, holding focus in its grams", async () => {
    await seed();
    await click(rowAdd(SUGAR));
    expect(root().querySelector('.ingredient-table-region .pick')).not.toBeNull();
    expect(headingAdd()).toBeNull();
    expect(document.activeElement).toBe(pickerName());
    // The picker is the next row of the table, inside the opener's step body (CONTRACT section 13).
    expect(rowOf(SUGAR).nextElementSibling).toBe(pickRow());
    expect(pickRow().closest('tbody').querySelector('tr.ingredient-table__step-head').textContent).toBe('Step 1');
    expect(pickRow().children).toHaveLength(1);
    expect(pickRow().firstElementChild.tagName).toBe('TD');
    expect(pickRow().firstElementChild.colSpan).toBe(3);
    expect(pickRow().firstElementChild.children).toHaveLength(1);
    expect(pickRow().firstElementChild.firstElementChild).toBe(root().querySelector('div.pick'));
    expect(pickRow().nextElementSibling).toBe(rowOf(MILK));
    expect(root().querySelectorAll('.pick')).toHaveLength(1);
    expect(root().querySelector('.ingredient-table-region > .pick')).toBeNull();
    expect(pickLabel()).toBe('Add ingredient after Sucrose, in step 1');
    expect([...root().querySelector('div.pick').children].map((node) => `${node.tagName.toLowerCase()}.${node.className}`)).toEqual([
      'div.pick__head',
      'form.ing__filters',
      'div.ing__status',
      'ul.pick__list',
    ]);
    await pickFromPicker(DEXTROSE);
    expect(root().querySelector('.pick')).toBeNull();
    expect(groups()).toEqual([
      { head: 'Step 1', names: [SUGAR, DEXTROSE, MILK] },
      { head: 'Not in a step yet', names: [CREAM, SALT] },
    ]);
    expect(root().querySelector('p.method-step__uses-line').textContent.startsWith(`uses ${SUGAR}, ${DEXTROSE}, ${MILK} `)).toBe(true);
    await click(field('Step 1, change ingredients'));
    expect(usesBox(1, DEXTROSE).checked).toBe(true);
    expect(document.activeElement).toBe(gramsField(DEXTROSE));
    expect(gramsField(DEXTROSE).value).toBe('');
  });

  it("a step group's last row: the pick becomes the group's new last row", async () => {
    await seed();
    await click(rowAdd(MILK));
    await pickFromPicker(DEXTROSE);
    expect(groups()[0]).toEqual({ head: 'Step 1', names: [SUGAR, MILK, DEXTROSE] });
  });

  it("an unplaced row's Add ingredient lands the pick right after it, in no step", async () => {
    await seed();
    await click(rowAdd(CREAM));
    expect(rowOf(CREAM).nextElementSibling).toBe(pickRow());
    expect(pickRow().nextElementSibling).toBe(rowOf(SALT));
    expect(pickRow().closest('tbody').querySelector('tr.ingredient-table__step-head').textContent).toBe('Not in a step yet');
    expect(pickLabel()).toBe('Add ingredient after Heavy cream, 36% fat, not in a step yet');
    await pickFromPicker(DEXTROSE);
    expect(groups()).toEqual([
      { head: 'Step 1', names: [SUGAR, MILK] },
      { head: 'Not in a step yet', names: [CREAM, DEXTROSE, SALT] },
    ]);
    expect(document.activeElement).toBe(gramsField(DEXTROSE));
  });

  it("a split row's line: the picker follows that line inside its own step, and the pick lands right after it", async () => {
    await seed();
    await click(field('Step 1, Add step after it'));
    await click(field('Step 2, change ingredients'));
    await click(usesBox(2, SUGAR));
    await click(field('Step 2, done'));
    await click(root().querySelector('button[aria-label="Add ingredient after Sucrose in step 2"]'));
    const step2 = [...root().querySelectorAll('.ingredient-table tbody')].find(
      (tbody) => tbody.querySelector('tr.ingredient-table__step-head')?.textContent.startsWith('Step 2'),
    );
    expect(pickRow().closest('tbody')).toBe(step2);
    expect(pickRow().previousElementSibling.getAttribute('data-line').endsWith(':2')).toBe(true);
    expect(pickLabel()).toBe('Add ingredient after Sucrose, in step 2');
    await pickFromPicker(DEXTROSE);
    expect(groups()[1].names).toEqual([SUGAR, DEXTROSE]);
  });

  it('a recipe with no step: the picker follows the row in the one body, named without step words', async () => {
    await startVanilla();
    await pickFromHeading(SUGAR);
    await pickFromHeading(MILK);
    await click(rowAdd(SUGAR));
    expect(root().querySelectorAll('.ingredient-table tbody')).toHaveLength(1);
    expect(pickRow().closest('tbody').querySelector('tr.ingredient-table__step-head')).toBeNull();
    expect(rowOf(SUGAR).nextElementSibling).toBe(pickRow());
    expect(pickRow().nextElementSibling).toBe(rowOf(MILK));
    expect(pickLabel()).toBe('Add ingredient after Sucrose');
    await pickFromPicker(DEXTROSE);
    expect(groups()).toEqual([{ head: null, names: [SUGAR, DEXTROSE, MILK] }]);
  });

  it("the heading's Add ingredient still adds a row in no step, at the end", async () => {
    await seed();
    await pickFromHeading(DEXTROSE);
    expect(groups()).toEqual([
      { head: 'Step 1', names: [SUGAR, MILK] },
      { head: 'Not in a step yet', names: [CREAM, SALT, DEXTROSE] },
    ]);
    expect(document.activeElement).toBe(gramsField(DEXTROSE));
  });

  it("while the picker is open another row's Add ingredient moves the picker after that row, keeps it open and puts focus in Name", async () => {
    await seed();
    await click(rowAdd(SUGAR));
    expect(rowAdd(MILK)).not.toBeNull();
    gramsField(SUGAR).focus();
    expect(document.activeElement).toBe(gramsField(SUGAR));
    await click(rowAdd(CREAM));
    // The picker moves to stand after the other row: one picker, drawn anew there (CONTRACT section 13).
    expect(root().querySelectorAll('.pick')).toHaveLength(1);
    expect(rowOf(CREAM).nextElementSibling).toBe(pickRow());
    expect(rowOf(SUGAR).nextElementSibling).toBe(rowOf(MILK));
    expect(pickLabel()).toBe('Add ingredient after Heavy cream, 36% fat, not in a step yet');
    expect(document.activeElement).toBe(pickerName());
    await pickFromPicker(DEXTROSE);
    expect(groups()).toEqual([
      { head: 'Step 1', names: [SUGAR, MILK] },
      { head: 'Not in a step yet', names: [CREAM, DEXTROSE, SALT] },
    ]);
  });

  it("Cancel returns focus to the row's Add ingredient that opened the picker, and to the heading's when the heading opened it", async () => {
    await seed();
    await click(rowAdd(MILK));
    await click(pickerCancel());
    expect(root().querySelector('.pick')).toBeNull();
    expect(pickRow()).toBeNull();
    expect(groups()).toEqual([
      { head: 'Step 1', names: [SUGAR, MILK] },
      { head: 'Not in a step yet', names: [CREAM, SALT] },
    ]);
    expect(document.activeElement).toBe(rowAdd(MILK));
    await click(headingAdd());
    await click(pickerCancel());
    expect(document.activeElement).toBe(headingAdd());
  });

  it("Cancel with the opener row's Add to step chooser open puts focus on that chooser's Cancel (review item 10)", async () => {
    await seed();
    await click(rowAdd(CREAM));
    await click(root().querySelector('tr[aria-label^="Heavy cream,"] [data-act="add-to-step"]'));
    expect(root().querySelector('tr[aria-label^="Heavy cream,"] .mk-row-acts--choosing')).not.toBeNull();
    await click(pickerCancel());
    expect(root().querySelector('.pick')).toBeNull();
    expect(document.activeElement).toBe(root().querySelector('tr[aria-label^="Heavy cream,"] [data-act="cancel"]'));
  });

  describe("the picker from the heading, its kept filters and its scroll (CONTRACT section 13, README decisions 36, 38 and 41)", () => {
    const lastBody = () => [...root().querySelectorAll('.ingredient-table tbody')].at(-1);
    const placeIntoStepOne = async (name) => {
      await click(root().querySelector(`tr[aria-label^="${name},"] [data-act="add-to-step"]`));
      await click(root().querySelector(`tr[aria-label^="${name},"] [data-act="choose-1"]`));
    };
    async function choose(select, value) {
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(select, value);
        select.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }

    it("E1: from the heading, with rows under Not in a step yet, the picker is the last row of the last body, before the Total", async () => {
      await seed();
      await click(headingAdd());
      expect(pickRow().closest('tbody')).toBe(lastBody());
      expect(lastBody().lastElementChild).toBe(pickRow());
      expect(lastBody().nextElementSibling.tagName).toBe('TFOOT');
      expect(lastBody().querySelector('tr.ingredient-table__step-head').textContent).toBe('Not in a step yet');
      expect(pickLabel()).toBe('Add ingredient at the end, not in a step yet');
      expect(document.activeElement).toBe(pickerName());
      await pickFromPicker(DEXTROSE);
      expect(groups()[1].names).toEqual([CREAM, SALT, DEXTROSE]);
      expect(document.activeElement).toBe(gramsField(DEXTROSE));
    });

    it('E2: from the heading, with every row in a step, the picker stands in a body of its own under a Not in a step yet head, there only while it is open', async () => {
      await seed();
      await placeIntoStepOne(CREAM);
      await placeIntoStepOne(SALT);
      expect(groups()).toEqual([{ head: 'Step 1', names: [SUGAR, MILK, CREAM, SALT] }]);
      await click(headingAdd());
      expect(root().querySelectorAll('.ingredient-table tbody')).toHaveLength(2);
      expect(lastBody().children).toHaveLength(2);
      expect(lastBody().firstElementChild.className).toBe('ingredient-table__step-head');
      expect(lastBody().firstElementChild.textContent).toBe('Not in a step yet');
      expect(lastBody().lastElementChild).toBe(pickRow());
      expect(lastBody().nextElementSibling.tagName).toBe('TFOOT');
      expect(pickLabel()).toBe('Add ingredient at the end, not in a step yet');
      await click(pickerCancel());
      expect(root().querySelectorAll('.ingredient-table tbody')).toHaveLength(1);
      expect(groups().some((group) => group.head === 'Not in a step yet')).toBe(false);
      await pickFromHeading(DEXTROSE);
      expect(groups()).toEqual([
        { head: 'Step 1', names: [SUGAR, MILK, CREAM, SALT] },
        { head: 'Not in a step yet', names: [DEXTROSE] },
      ]);
      expect(document.activeElement).toBe(gramsField(DEXTROSE));
    });

    it('E3: from the heading, with no step, the picker is the last row of the one body, named at the end', async () => {
      await startVanilla();
      await pickFromHeading(SUGAR);
      await pickFromHeading(MILK);
      await click(headingAdd());
      expect(root().querySelectorAll('.ingredient-table tbody')).toHaveLength(1);
      expect(lastBody().querySelector('tr.ingredient-table__step-head')).toBeNull();
      expect(lastBody().lastElementChild).toBe(pickRow());
      expect(pickLabel()).toBe('Add ingredient at the end');
    });

    it('E4: with no row at all the picker stands where it is built, named Add ingredient', async () => {
      await startVanilla();
      await click(headingAdd());
      expect(root().querySelector('.ingredient-table-region > .pick')).not.toBeNull();
      expect(pickRow()).toBeNull();
      expect(pickLabel()).toBe('Add ingredient');
    });

    it("E5: another row's Add ingredient keeps Name and Category, and Cancel then a fresh open starts clear", async () => {
      await seed();
      await click(rowAdd(SUGAR));
      await type(pickerName(), 'dex');
      await choose(root().querySelector('.pick select'), 'sugar');
      await click(rowAdd(CREAM));
      expect(rowOf(CREAM).nextElementSibling).toBe(pickRow());
      expect(pickerName().value).toBe('dex');
      expect(root().querySelector('.pick select').value).toBe('sugar');
      expect([...root().querySelectorAll('.pick__name')].map((node) => node.textContent)).toContain(DEXTROSE);
      expect(document.activeElement).toBe(pickerName());
      await click(pickerCancel());
      await click(rowAdd(CREAM));
      expect(pickerName().value).toBe('');
      expect(root().querySelector('.pick select').value).toBe('All');
    });

    it("E6: the picker takes no focus when it moves because its row left the group", async () => {
      await seed();
      await click(rowAdd(SUGAR));
      await click(field('Step 1, change ingredients'));
      const box = usesBox(1, SUGAR);
      await act(async () => {
        box.focus();
      });
      await click(box);
      expect(lastBody().lastElementChild).toBe(pickRow());
      expect(lastBody().querySelector('tr.ingredient-table__step-head').textContent).toBe('Not in a step yet');
      expect(pickLabel()).toBe('Add ingredient at the end, not in a step yet');
      expect(document.activeElement).toBe(usesBox(1, SUGAR));
    });

    describe('E7: the page scrolls only as far as the picker needs and never moves the row above it under the header', () => {
      let scrollBy;
      let rects;
      let originalRect;
      let originalHeight;
      let originalScrollBy;
      beforeEach(() => {
        scrollBy = vi.fn();
        rects = { aboveTop: 0, pickBottom: 0 };
        originalRect = Element.prototype.getBoundingClientRect;
        originalHeight = window.innerHeight;
        originalScrollBy = window.scrollBy;
        const zero = { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0 };
        Element.prototype.getBoundingClientRect = function rect() {
          if (this.matches?.('tr.ingredient-table__pick')) return { ...zero, bottom: rects.pickBottom };
          if (this.nextElementSibling?.matches?.('tr.ingredient-table__pick')) return { ...zero, top: rects.aboveTop };
          return zero;
        };
        window.innerHeight = 1024;
        window.scrollBy = scrollBy;
      });
      afterEach(() => {
        Element.prototype.getBoundingClientRect = originalRect;
        window.innerHeight = originalHeight;
        window.scrollBy = originalScrollBy;
      });

      async function openFromSugar(aboveTop, pickBottom) {
        rects = { aboveTop, pickBottom };
        scrollBy.mockClear();
        await click(rowAdd(SUGAR));
        const calls = scrollBy.mock.calls.map((call) => [...call]);
        await click(pickerCancel());
        return calls;
      }

      it('(a) scrolls the picker into the window: the part of it below the window', async () => {
        await seed();
        expect(await openFromSugar(811, 1427)).toEqual([[0, 403]]);
      });
      it('(b) stops with the row at the top when the picker is taller than the room', async () => {
        await seed();
        expect(await openFromSugar(200, 1500)).toEqual([[0, 200]]);
      });
      it('(c) does not scroll when the picker already fits', async () => {
        await seed();
        expect(await openFromSugar(200, 1000)).toEqual([]);
      });
      it('(d) brings a row above the top back down to it', async () => {
        await seed();
        expect(await openFromSugar(-20, 600)).toEqual([[0, -20]]);
      });
      it('(e) moving the picker to another row follows the same rule', async () => {
        await seed();
        rects = { aboveTop: 811, pickBottom: 1427 };
        await click(rowAdd(SUGAR));
        scrollBy.mockClear();
        await click(rowAdd(CREAM));
        expect(scrollBy.mock.calls.map((call) => [...call])).toEqual([[0, 403]]);
      });
    });
  });

  describe('an anchor that left its group while the picker was open: the pick lands as the heading would, in no step at the end, and nothing throws', () => {
    let consoleError;
    afterEach(() => consoleError?.mockRestore());
    const noRangeError = () => {
      for (const call of consoleError.mock.calls) expect(String(call[0])).not.toMatch(/RangeError|no step|is not in group/);
    };

    it('the anchor row removed', async () => {
      await seed();
      consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      await click(rowAdd(CREAM));
      await click(root().querySelector('tr[aria-label^="Heavy cream,"] button[data-act="remove"]'));
      await pickFromPicker(DEXTROSE);
      expect(groups()).toEqual([
        { head: 'Step 1', names: [SUGAR, MILK] },
        { head: 'Not in a step yet', names: [SALT, DEXTROSE] },
      ]);
      expect(document.activeElement).toBe(gramsField(DEXTROSE));
      noRangeError();
    });

    it("the anchor's step removed", async () => {
      await seed();
      consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      await click(rowAdd(SUGAR));
      await click(field('Step 1, remove'));
      await pickFromPicker(DEXTROSE);
      expect(groups()).toEqual([{ head: null, names: [SUGAR, MILK, CREAM, SALT, DEXTROSE] }]);
      expect(document.activeElement).toBe(gramsField(DEXTROSE));
      noRangeError();
    });

    it('an unplaced anchor placed into a step with Add to step', async () => {
      await seed();
      consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      await click(rowAdd(CREAM));
      await click(root().querySelector('tr[aria-label^="Heavy cream,"] [data-act="add-to-step"]'));
      await click(root().querySelector('tr[aria-label^="Heavy cream,"] [data-act="choose-1"]'));
      await pickFromPicker(DEXTROSE);
      expect(groups()).toEqual([
        { head: 'Step 1', names: [SUGAR, MILK, CREAM] },
        { head: 'Not in a step yet', names: [SALT, DEXTROSE] },
      ]);
      expect(document.activeElement).toBe(gramsField(DEXTROSE));
      noRangeError();
    });
  });

  describe("the picker's Cancel finds the opener row where it stands now (bug-p12-picker-cancel-focus-heading)", () => {
    async function keydown(element, init) {
      const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter', ...init });
      await act(async () => {
        element.dispatchEvent(event);
      });
      await flush();
    }
    const lineKey = (element) => element.closest('tr').getAttribute('data-line');

    it("a row placed into a step with Add to step while the picker is open: Cancel goes to that row's Add ingredient in the step", async () => {
      await seed();
      await click(rowAdd(CREAM));
      await click(root().querySelector('tr[aria-label^="Heavy cream,"] [data-act="add-to-step"]'));
      await click(root().querySelector('tr[aria-label^="Heavy cream,"] [data-act="choose-1"]'));
      expect(root().querySelector('.pick')).not.toBeNull();
      expect(groups()[0].names).toEqual([SUGAR, MILK, CREAM]);
      await click(pickerCancel());
      expect(root().querySelector('.pick')).toBeNull();
      expect(document.activeElement).toBe(rowAdd(CREAM));
      expect(document.activeElement).not.toBe(headingAdd());
      expect(lineKey(document.activeElement).endsWith(':1')).toBe(true);
    });

    it("a row unticked through Change ingredients while the picker is open: Cancel goes to that row's Add ingredient under Not in a step yet", async () => {
      await seed();
      await click(rowAdd(SUGAR));
      await click(field('Step 1, change ingredients'));
      await click(usesBox(1, SUGAR));
      expect(groups()[0].names).toEqual([MILK]);
      expect(groups()[1].names).toContain(SUGAR);
      await click(pickerCancel());
      expect(document.activeElement).toBe(rowAdd(SUGAR));
      expect(document.activeElement).not.toBe(headingAdd());
      expect(lineKey(document.activeElement).endsWith(':0')).toBe(true);
    });

    it("Cmd+Return in a row's grams, then the row is placed into a step: Cancel goes to that row's grams in the step", async () => {
      await seed();
      await act(async () => {
        gramsField(CREAM).focus();
      });
      await keydown(gramsField(CREAM), { metaKey: true });
      expect(root().querySelector('.pick')).not.toBeNull();
      expect(rowOf(CREAM).nextElementSibling).toBe(pickRow());
      expect(document.activeElement).toBe(pickerName());
      await click(root().querySelector('tr[aria-label^="Heavy cream,"] [data-act="add-to-step"]'));
      await click(root().querySelector('tr[aria-label^="Heavy cream,"] [data-act="choose-1"]'));
      await click(pickerCancel());
      expect(document.activeElement).toBe(gramsField(CREAM));
      expect(document.activeElement).not.toBe(headingAdd());
      expect(lineKey(document.activeElement).endsWith(':1')).toBe(true);
    });

    it("the opener row's step removed while the picker is open: Cancel goes to that row's Add ingredient where it now stands", async () => {
      await seed();
      await click(rowAdd(SUGAR));
      await click(field('Step 1, remove'));
      expect(groups()).toEqual([{ head: null, names: [SUGAR, MILK, CREAM, SALT] }]);
      await click(pickerCancel());
      expect(document.activeElement).toBe(rowAdd(SUGAR));
      expect(document.activeElement).not.toBe(headingAdd());
    });

    it("the opener row removed while the picker is open: Cancel falls to the heading's Add ingredient", async () => {
      await seed();
      await click(rowAdd(CREAM));
      await click(root().querySelector('tr[aria-label^="Heavy cream,"] [data-act="remove"]'));
      await click(pickerCancel());
      expect(root().querySelector('.pick')).toBeNull();
      expect(document.activeElement).toBe(headingAdd());
    });

    it('the line the picker was opened from still stands although the row gained another line before it: Cancel goes back to that line', async () => {
      await seed();
      await click(rowAdd(SUGAR));
      await click(root().querySelector('.method-region .mk-head-act'));
      await click(field('Step 1, change ingredients'));
      await click(usesBox(1, SUGAR));
      expect(groups()).toEqual([
        { head: 'Step 1', names: [SUGAR] },
        { head: 'Step 2', names: [SUGAR, MILK] },
        { head: 'Not in a step yet', names: [CREAM, SALT] },
      ]);
      await click(pickerCancel());
      const sugarAdds = [...document.querySelectorAll('tr[aria-label^="Sucrose,"] button[data-act="add-ingredient"]')];
      expect(document.activeElement).toBe(sugarAdds[1]);
      expect(lineKey(document.activeElement).endsWith(':1')).toBe(true);
    });
  });
});
