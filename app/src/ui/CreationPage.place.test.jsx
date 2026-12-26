// @vitest-environment jsdom
//
// Phase 17.1 (D-08, D-11, D-12, D-13): New recipe, Edit and the Notebook's controls beside another window. The real
// Shell, the real routes and pages over a real repository on fake-indexeddb; the other window is a second instance of
// the editing place over Node's real Web Locks and a real BroadcastChannel. A "gate" holds one lock request or one
// store call of this window, so that something can happen while the page waits for it.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { locks as nodeLocks } from 'node:worker_threads';
import { StrictMode, act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

const box = vi.hoisted(() => ({ repo: null }));
vi.mock('../store/repository.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, repository: new Proxy({}, { get: (_, key) => box.repo[key] }) };
});

import { createRepository } from '../store/repository.js';
import { seedIfEmpty } from '../store/seed.js';
import { loadCatalog } from '../store/catalog.js';
import { CHANGES_SAVED_STATUS, RECIPE_SAVED_STATUS, RecipePageForRoute } from '../router.jsx';
import { Shell } from './Shell.jsx';
import { CatalogProvider } from './CatalogContext.jsx';
import { CreationRoute } from './CreationRoute.jsx';
import { EditRoute } from './EditRoute.jsx';
import { NotebookPlace } from './NotebookPlace.jsx';
import { createEditingPlace, editingPlace } from './editingPlace.js';
import { openElsewhereStatus } from './draftNotice.js';
import { openPenVersionIds } from './openPens.js';
import { blankCreateDraft, buildDraftRecord } from '../domain/draft.js';
import { editBase, editSeed } from '../domain/creationSave.js';
import { editPath, notebookPath, NEW_RECIPE_PATH, NOTEBOOK_PLACE_PATH } from './notebookPaths.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const PLACE = 'sprinkles-edit';
const DRAFT_LOCK = 'sprinkles-draft:';
const USED = 'Sprinkles is being used in another window. What is typed there is kept.';
const LOST_DRAFT = 'Sprinkles is now being used in another window. Your draft is kept.';
const LOST_EMPTY = 'Sprinkles is now being used in another window.';
const T0 = '2026-12-25T08:00:00.000Z';
// No seeded version can be edited: a recipe of one first version, copied from a seeded one.
const SOURCE = ['underbelly-light-base', 'underbelly-light-base-v2'];
const EDITED_VERSION = 'first-v1';
const EDITED_PATH = notebookPath('first', EDITED_VERSION);
const NEW_VERSION = 'new-v1';

let repo;
let catalog;
let container = null;
let root = null;
let router = null;
let closers = [];
let gates = [];
let originalMatchMedia;
let width = 1280;

// One lock request or store call held: `reached` once the page has asked, `open()` lets it through.
function gate(name, { fail = false, skip = 0 } = {}) {
  let open;
  const promise = new Promise((resolve) => {
    open = resolve;
  });
  const made = { name, reached: false, open: () => open(), promise, fail, skip, used: false };
  gates.push(made);
  return made;
}

function through(name, go) {
  const found = gates.find((one) => !one.used && name.startsWith(one.name));
  if (!found) return go();
  if (found.skip > 0) {
    found.skip -= 1;
    return go();
  }
  found.used = true;
  found.reached = true;
  return found.promise.then(() => (found.fail ? Promise.reject(new Error('held call failed')) : go()));
}

const gated = (target) =>
  new Proxy(target, {
    get(of, key) {
      const value = of[key];
      return typeof value === 'function' ? (...args) => through(String(key), () => value.apply(of, args)) : value;
    },
  });

const pause = (ms) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

async function until(done, limit = 4000) {
  const end = Date.now() + limit;
  // eslint-disable-next-line no-await-in-loop
  while (!(await done()) && Date.now() < end) await pause(10);
  expect(await done()).toBeTruthy();
}

const click = (element) => act(async () => element.click());
const byText = (scope, text) => [...(scope?.querySelectorAll('button') ?? [])].find((one) => one.textContent.trim() === text) ?? null;
const button = (text) => byText(container, text);
const notice = () => container.querySelector('.sc-ask');
const words = () => notice()?.querySelector('.sc-ask__words').textContent ?? null;
const acts = () => [...(notice()?.querySelectorAll('button') ?? [])].map((one) => one.textContent);
const status = () => container.querySelector('p.page-status')?.textContent ?? null;
const field = (label) => container.querySelector(`textarea[aria-label="${label}"]`);
const location = () => router.state.location.pathname;
const heldLocks = async () => (await nodeLocks.query()).held;
const placeHeld = async () => (await heldLocks()).filter((lock) => lock.name === PLACE).length;
const draftLocks = async () => (await heldLocks()).filter((lock) => lock.name.startsWith(DRAFT_LOCK)).length;
const draftOf = async (versionId) => (await repo.getDraft(versionId)) ?? null;
const allDrafts = () => repo.listDrafts();

async function type(element, value) {
  const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
  await act(async () => {
    setter.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

// The page's last keystrokes are in the store.
const written = async (has, versionId) => until(async () => JSON.stringify(await draftOf(versionId)).includes(has));

async function firstVersion() {
  if (await repo.getVersion(EDITED_VERSION)) return;
  const [recipeId, versionId] = SOURCE;
  const source = await repo.getVersion(versionId);
  const recipe = await repo.getRecipe(recipeId);
  const version = { ...source, id: EDITED_VERSION, recipeId: 'first', parentVersionId: null, parentVersionLabel: null, citedBatchId: null, sheetCode: 'TEST-0001' };
  await repo.createRecipeWithVersion({ recipe: { ...recipe, id: 'first', name: 'First recipe' }, version });
}

// The kept creation Start wrote; `saveable` adds the least a Save accepts.
async function keptCreation({ name = 'Vanilla', saveable = false } = {}) {
  const payload = blankCreateDraft({ recipeId: 'new', versionId: NEW_VERSION, name });
  const more = saveable ? { versionLabel: 'first', rows: [{ id: 'row-a', libraryId: 'sucrose', portions: [{ step: 1, grams: '150' }] }] } : {};
  const record = buildDraftRecord({ versionId: NEW_VERSION, kind: 'create', payload: { ...payload, ...more }, now: T0 });
  await repo.saveDraft(record);
  return record;
}

async function keptEdit(name) {
  const version = await repo.getVersion(EDITED_VERSION);
  const recipe = await repo.getRecipe('first');
  const seed = editSeed(version, recipe, catalog.styles);
  const record = buildDraftRecord({ versionId: EDITED_VERSION, kind: 'edit', payload: { ...seed, name }, now: T0 });
  await repo.saveDraft({ ...record, ...editBase(seed, version), typedOn: seed });
}

// The two editors, each by what differs.
const EDITORS = [
  {
    title: 'New recipe',
    path: NEW_RECIPE_PATH,
    cancel: NOTEBOOK_PLACE_PATH,
    versionId: NEW_VERSION,
    // A draft as it stands before anything is typed in this window.
    ready: () => keptCreation(),
    // With words another window left in it.
    withWords: (text) => keptCreation({ name: text }),
    saveable: () => keptCreation({ saveable: true }),
    saveCall: 'createRecipeWithVersion',
    savedStatus: RECIPE_SAVED_STATUS,
    stored: async () => (await repo.listRecipes()).some((recipe) => recipe.name === 'Typed name'),
  },
  {
    title: 'Edit',
    path: editPath('first', EDITED_VERSION),
    cancel: EDITED_PATH,
    versionId: EDITED_VERSION,
    ready: () => firstVersion(),
    withWords: async (text) => {
      await firstVersion();
      await keptEdit(text);
    },
    saveable: () => firstVersion(),
    saveCall: 'saveFirstVersionOver',
    savedStatus: CHANGES_SAVED_STATUS,
    stored: async () => (await repo.getRecipe('first')).name === 'Typed name',
  },
];

// A second window: the module again, on its own channel.
function otherWindow() {
  const place = createEditingPlace({ locks: () => nodeLocks });
  const channel = new BroadcastChannel(PLACE);
  const lost = [];
  closers.push(place.connect({ channel, flush: async () => true, onLost: (left) => lost.push(...left) }));
  const own = (release) => {
    if (release) closers.push(release);
    return release;
  };
  return {
    place,
    lost,
    takes: async (of) => own(await place.takePlace(of)),
    takesOver: async (of) => own(await place.takeOver(of)),
  };
}

const form = () => ({ putAway: () => ({ kind: 'draft', done: Promise.resolve() }) });

// The other window with a form open, and this one aware of it.
async function formElsewhere() {
  const other = otherWindow();
  other.release = await other.takes(form());
  expect(other.release).not.toBeNull();
  if (container) await until(() => editingPlace.seemsElsewhere());
  return other;
}

// The other window takes the place from this one, which has a form open or opening.
async function takenOver() {
  const other = otherWindow();
  let answer;
  await act(async () => {
    answer = other.takesOver(form()).then((release) => (other.release = release));
  });
  other.answered = () => act(() => answer);
  return other;
}

// The place and the version's claim taken from this window with no question, as from one that does not answer.
async function theft(versionId) {
  let letGo;
  const held = new Promise((resolve) => {
    letGo = resolve;
  });
  await act(async () => {
    nodeLocks.request(PLACE, { steal: true }, () => held).catch(() => {});
    nodeLocks.request(DRAFT_LOCK + versionId, { steal: true }, () => {}).catch(() => {});
  });
  closers.push(letGo);
  return letGo;
}

async function mount(path, { strict = false } = {}) {
  router = createMemoryRouter(
    [
      {
        Component: Shell,
        children: [
          { path: '/notebook', Component: NotebookPlace },
          { path: '/notebook/new', Component: CreationRoute },
          { path: '/notebook/:recipeId/:versionId', Component: RecipePageForRoute },
          { path: '/notebook/:recipeId/:versionId/edit', Component: EditRoute },
          { path: '/elsewhere', element: <p>Elsewhere</p> },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  const tree = (
    <CatalogProvider initialCatalog={catalog}>
      <RouterProvider router={router} />
    </CatalogProvider>
  );
  await act(async () => root.render(strict ? <StrictMode>{tree}</StrictMode> : tree));
  await pause(30);
}

const go = (to) => act(async () => router.navigate(to));
const editorDrawn = () => field('Recipe name') !== null && field('Version name') !== null;

async function openEditor(kind, options) {
  await mount(kind.path, options);
  await until(editorDrawn);
}

beforeEach(async () => {
  globalThis.indexedDB = new IDBFactory();
  width = 1280;
  gates = [];
  Element.prototype.scrollIntoView = vi.fn();
  originalMatchMedia = window.matchMedia;
  window.matchMedia = (query) => {
    const max = query.match(/max-width:\s*([\d.]+)px/);
    const min = query.match(/min-width:\s*([\d.]+)px/);
    const matches = max ? width <= Number(max[1]) : min ? width >= Number(min[1]) : false;
    return { matches, media: query, addEventListener() {}, removeEventListener() {} };
  };
  Object.defineProperty(navigator, 'locks', {
    value: { request: (name, ...rest) => through(name, () => nodeLocks.request(name, ...rest)), query: () => through('query', () => nodeLocks.query()) },
    configurable: true,
  });
  const real = createRepository();
  await seedIfEmpty(real);
  catalog = await loadCatalog(real);
  repo = real;
  box.repo = gated(real);
});

afterEach(async () => {
  for (const one of gates) one.open();
  if (root) await act(async () => root.unmount());
  root = null;
  container?.remove();
  container = null;
  for (const close of closers.splice(0).reverse()) await close();
  await vi.waitFor(async () => expect([await placeHeld(), await draftLocks()]).toEqual([0, 0]), 4000);
  delete navigator.locks;
  window.matchMedia = originalMatchMedia;
  delete Element.prototype.scrollIntoView;
});

describe.each(EDITORS)('$title, its address while another window has a form open', (kind) => {
  it('shows the page its Cancel leads to with the notice, writes and deletes nothing, and Use it here opens the editor', async () => {
    await kind.withWords('words of the other window');
    const before = await draftOf(kind.versionId);
    const other = await formElsewhere();
    await mount(kind.path);
    await until(() => notice() && location() === kind.cancel);
    await pause(400);
    expect([words(), acts(), editorDrawn(), router.state.historyAction]).toEqual([USED, ['Close', 'Use it here'], false, 'REPLACE']);
    expect(await draftOf(kind.versionId)).toEqual(before);
    expect([await draftLocks(), other.lost.length]).toEqual([0, 0]);
    await click(button('Use it here'));
    await until(editorDrawn);
    await pause(100);
    expect([location(), field('Recipe name').value, notice(), other.lost.length, await placeHeld()]).toEqual([kind.path, 'words of the other window', null, 1, 1]);
    expect(await draftOf(kind.versionId)).toEqual(before);
  });
});

describe('an address that opens no editor', () => {
  it('New recipe with no creation kept: the Notebook, with no notice', async () => {
    await formElsewhere();
    await mount(NEW_RECIPE_PATH);
    await until(() => location() === NOTEBOOK_PLACE_PATH);
    await pause(150);
    expect([notice(), editorDrawn()]).toEqual([null, false]);
  });

  it.each([
    ['held elsewhere', true],
    ['free', false],
  ])('Edit of no version, the place %s: recipe not found, no notice, and another window’s plain press opens its form', async (_name, held) => {
    const before = held ? await formElsewhere() : null;
    await mount(editPath('coconut', 'no-such-version'));
    await until(() => container.textContent.includes('No recipe found'));
    await pause(100);
    expect(notice()).toBeNull();
    before?.release();
    await pause(50);
    const other = otherWindow();
    expect(await other.takes(form())).not.toBeNull();
    expect(container.textContent).toContain('No recipe found');
  });

  it('Edit of a version that can no longer be edited: its page, with no notice', async () => {
    await formElsewhere();
    // A seeded version with a batch.
    await mount(editPath('coconut', 'coconut-v2'));
    await until(() => location() === notebookPath('coconut', 'coconut-v2'));
    await pause(200);
    expect([notice(), editorDrawn()]).toEqual([null, false]);
  });
});

describe.each(EDITORS)('$title loses the place', (kind) => {
  it('with words: every key is stored, the draft stays, the notice; Use it here brings both back', async () => {
    await kind.ready();
    await openEditor(kind);
    await type(field('Recipe name'), 'Typed name');
    const element = field('Recipe name');
    const other = await takenOver();
    await other.answered();
    await until(() => !editorDrawn());
    await until(() => notice());
    expect([location(), router.state.historyAction, words(), acts()]).toEqual([kind.cancel, 'REPLACE', LOST_DRAFT, ['Close', 'Use it here']]);
    const kept = await draftOf(kind.versionId);
    expect(kept.payload.name).toBe('Typed name');
    // A key on the closed field writes nothing.
    await type(element, 'a key too late');
    await pause(400);
    expect([await draftOf(kind.versionId), await draftLocks()]).toEqual([kept, 0]);
    await click(button('Use it here'));
    await until(editorDrawn);
    expect([location(), field('Recipe name').value]).toEqual([kind.path, 'Typed name']);
    expect(await draftOf(kind.versionId)).toEqual(kept);
  });

  it('with nothing typed: the shorter line, and Use it here opens the editor', async () => {
    await kind.ready();
    const before = await draftOf(kind.versionId);
    await openEditor(kind);
    const other = await takenOver();
    await other.answered();
    await until(() => notice());
    expect([location(), words(), editorDrawn()]).toEqual([kind.cancel, LOST_EMPTY, false]);
    await pause(400);
    expect(await draftOf(kind.versionId)).toEqual(before);
    await click(button('Use it here'));
    await until(editorDrawn);
  });

  it('stolen: the draft is as it was written, and the shorter or the longer line by what is in the form', async () => {
    await kind.ready();
    await openEditor(kind);
    await type(field('Recipe name'), 'Typed name');
    await written('Typed name', kind.versionId);
    const kept = await draftOf(kind.versionId);
    await theft(kind.versionId);
    await until(() => notice());
    await pause(400);
    expect([location(), words(), editorDrawn()]).toEqual([kind.cancel, LOST_DRAFT, false]);
    expect(await draftOf(kind.versionId)).toEqual(kept);
  });
});

describe.each(EDITORS)('$title loses the place while a Save or a Cancel is out', (kind) => {
  async function startSave(options) {
    await kind.saveable();
    await openEditor(kind);
    await type(field('Recipe name'), 'Typed name');
    await written('Typed name', kind.versionId);
    const save = gate(kind.saveCall, options);
    await click(button('Save'));
    await until(() => save.reached);
    return save;
  }

  it('asked: the Save ends first and lands as today, with no notice', async () => {
    const save = await startSave();
    const other = await takenOver();
    await pause(200);
    expect([button('Saving…') !== null, other.release]).toEqual([true, undefined]);
    save.open();
    await other.answered();
    await until(() => status() === kind.savedStatus);
    expect([location().startsWith('/notebook/'), location().endsWith('/edit'), notice(), other.release === null]).toEqual([true, false, null, false]);
    expect(await kind.stored()).toBe(true);
  });

  it('asked: a Save that fails leaves the draft written and closes the editor with the notice', async () => {
    const save = await startSave({ fail: true });
    const other = await takenOver();
    await pause(100);
    save.open();
    await other.answered();
    await until(() => notice());
    await pause(400);
    expect([location(), words(), editorDrawn(), await kind.stored()]).toEqual([kind.cancel, LOST_DRAFT, false, false]);
    expect((await draftOf(kind.versionId)).payload.name).toBe('Typed name');
  });

  async function startCancel(options) {
    await kind.ready();
    await openEditor(kind);
    await type(field('Recipe name'), 'Typed name');
    await written('Typed name', kind.versionId);
    const cancel = gate('deleteDraft', options);
    await click(button('Cancel'));
    await until(() => cancel.reached);
    return cancel;
  }

  it('asked: the Cancel ends first, as today, with no notice', async () => {
    const cancel = await startCancel();
    const other = await takenOver();
    await pause(150);
    expect(other.release).toBeUndefined();
    cancel.open();
    await other.answered();
    await until(() => location() === kind.cancel);
    await pause(150);
    expect([notice(), await draftOf(kind.versionId), other.release === null]).toEqual([null, null, false]);
  });

  it('asked: a Cancel that fails keeps the draft and closes the editor with the notice', async () => {
    const cancel = await startCancel({ fail: true });
    const other = await takenOver();
    await pause(100);
    cancel.open();
    await other.answered();
    await until(() => notice());
    expect([location(), words(), editorDrawn()]).toEqual([kind.cancel, LOST_DRAFT, false]);
    expect((await draftOf(kind.versionId)).payload.name).toBe('Typed name');
  });

  it('stolen: the page goes at once with the shorter line, and the Save that then succeeds is there', async () => {
    const save = await startSave();
    await theft(kind.versionId);
    await until(() => notice());
    expect([location(), words(), editorDrawn()]).toEqual([kind.cancel, LOST_EMPTY, false]);
    save.open();
    await until(() => kind.stored());
    await pause(200);
    expect([location(), words()]).toEqual([kind.cancel, LOST_EMPTY]);
  });

  it('stolen: a Save that then fails writes nothing back over the other window’s newer words', async () => {
    const save = await startSave({ fail: true });
    await theft(kind.versionId);
    await until(() => notice());
    const kept = await draftOf(kind.versionId);
    const newer = { ...kept, payload: { ...kept.payload, name: 'newer words there' } };
    await repo.saveDraft(newer);
    save.open();
    await pause(500);
    expect(await draftOf(kind.versionId)).toEqual(newer);
    expect([location(), words()]).toEqual([kind.cancel, LOST_EMPTY]);
  });

  it('stolen: the page goes at once while a Cancel is out, and the delete ends as asked', async () => {
    const cancel = await startCancel();
    await theft(kind.versionId);
    await until(() => notice());
    expect([location(), words(), editorDrawn()]).toEqual([kind.cancel, LOST_EMPTY, false]);
    cancel.open();
    await until(async () => (await draftOf(kind.versionId)) === null);
    expect([location(), words()]).toEqual([kind.cancel, LOST_EMPTY]);
  });

  it('stolen: a Cancel that then fails writes nothing back and says nothing', async () => {
    const cancel = await startCancel({ fail: true });
    await theft(kind.versionId);
    await until(() => notice());
    const kept = await draftOf(kind.versionId);
    const newer = { ...kept, payload: { ...kept.payload, name: 'newer words there' } };
    await repo.saveDraft(newer);
    cancel.open();
    await pause(400);
    expect(await draftOf(kind.versionId)).toEqual(newer);
    expect([location(), words(), status()]).toEqual([kind.cancel, LOST_EMPTY, null]);
  });
});

// What each address awaits before its editor shows: the route's own, then CreationPage's, which fill the form.
const OPENING = {
  'New recipe': [
    ['the drafts', () => gate('listDrafts')],
    ['the page’s kept draft', () => gate('getDraft')],
    ['the page’s library', () => gate('listLibrary')],
  ],
  Edit: [
    ['the claim', () => gate(DRAFT_LOCK)],
    ['the records', () => gate('getVersion')],
    ['the page’s kept draft', () => gate('getDraft', { skip: 1 })],
    ['the page’s library', () => gate('listLibrary')],
  ],
};

describe.each(EDITORS)('$title still opening when the place is lost never opens', (kind) => {
  it.each(
    OPENING[kind.title].flatMap(([name, held]) => [
      ['asked for', name, held],
      ['stolen', name, held],
    ]),
  )('%s while it waits for %s', async (how, _name, held) => {
    await kind.withWords('kept words');
    const before = await draftOf(kind.versionId);
    const at = held();
    await mount(kind.path);
    await until(() => at.reached);
    await pause(30);
    let other = null;
    let letGo = null;
    if (how === 'stolen') letGo = await theft(kind.versionId);
    else other = await takenOver();
    await until(() => notice() && location() === kind.cancel);
    expect([words(), editorDrawn()]).toEqual([LOST_EMPTY, false]);
    at.open();
    if (other) await other.answered();
    await pause(400);
    expect([editorDrawn(), location(), words(), await draftLocks()]).toEqual([false, kind.cancel, LOST_EMPTY, 0]);
    expect(await draftOf(kind.versionId)).toEqual(before);
    if (other) await act(async () => other.release());
    else await act(async () => letGo());
    await click(button('Use it here'));
    await until(editorDrawn);
    expect(field('Recipe name').value).toBe('kept words');
  });
});

describe('the place of an editor', () => {
  it.each(EDITORS)('$title under StrictMode: one place, given back when the page is left, after the last write', async (kind) => {
    await kind.ready();
    await openEditor(kind, { strict: true });
    await pause(50);
    expect(await placeHeld()).toBe(1);
    const write = gate('saveDraft');
    await type(field('Recipe name'), 'Typed name');
    await go('/elsewhere');
    await until(() => write.reached);
    await pause(100);
    expect(await placeHeld()).toBe(1);
    write.open();
    await until(async () => (await placeHeld()) === 0);
    expect((await draftOf(kind.versionId)).payload.name).toBe('Typed name');
    expect([await draftLocks(), [...openPenVersionIds()]]).toEqual([0, []]);
  });

  it('the page left while the place is asked for: nothing is held', async () => {
    await firstVersion();
    const at = gate(PLACE);
    await mount(editPath('first', EDITED_VERSION));
    await until(() => at.reached);
    await go('/elsewhere');
    at.open();
    await pause(150);
    expect([await placeHeld(), await draftLocks()]).toEqual([0, 0]);
  });

  it('Edit beside a window on an older build that holds the draft: today’s sentence on the recipe page', async () => {
    await firstVersion();
    let letGo;
    const held = new Promise((resolve) => {
      letGo = resolve;
    });
    nodeLocks.request(DRAFT_LOCK + EDITED_VERSION, () => held);
    closers.push(letGo);
    await mount(editPath('first', EDITED_VERSION));
    await until(() => location() === EDITED_PATH && status() !== null);
    expect([status(), notice(), editorDrawn()]).toEqual([openElsewhereStatus({ act: 'edit' }), null, false]);
    await until(async () => (await placeHeld()) === 0);
    letGo();
  });

  it('Edit on the version’s page: the editor takes the place before the page lets go, with another window pressing all the while', async () => {
    await firstVersion();
    await mount(EDITED_PATH);
    await until(() => button('Edit'));
    const other = otherWindow();
    const got = [];
    let over = false;
    const pressing = (async () => {
      while (!over) {
        // eslint-disable-next-line no-await-in-loop
        const release = await other.place.takePlace({});
        if (release) {
          // Let in before the press or after the editor has gone would be right; between the two it is not.
          got.push(location());
          release();
        }
        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => setTimeout(resolve, 1));
      }
    })();
    await pause(30);
    got.length = 0;
    await click(button('Edit'));
    await until(() => editorDrawn() || notice());
    await pause(150);
    over = true;
    await act(() => pressing);
    // The other window either had the place before this press reached it, and the notice says so, or it never got it.
    if (notice()) expect([words(), editorDrawn()]).toEqual([USED, false]);
    else expect([editorDrawn(), location(), await placeHeld()]).toEqual([true, editPath('first', EDITED_VERSION), 1]);
  });
});
