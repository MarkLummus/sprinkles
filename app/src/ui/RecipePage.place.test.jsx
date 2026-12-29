// @vitest-environment jsdom
//
// Phase 17.1 (D-01, D-02, D-04, D-09, D-11, D-13, D-14, D-17): the recipe page beside another window. The real Shell,
// the real route and its page over a real repository on fake-indexeddb; the other window is a second instance of the
// editing place over Node's real Web Locks and a real BroadcastChannel. A "gate" holds one lock request or one store
// call of this window, so that something can happen while the page waits for it.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { locks as nodeLocks } from 'node:worker_threads';
import { StrictMode, act, useEffect } from 'react';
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
import { RecipeRoute } from '../router.jsx';
import { RecipeList } from './RecipeList.jsx';
import { Shell } from './Shell.jsx';
import { CatalogProvider } from './CatalogContext.jsx';
import { createEditingPlace, editingPlace } from './editingPlace.js';
import { usePlace } from './placeContext.js';
import { DRAFT_KEPT_STATUS } from './useKeptDraft.js';
import { DRAFT_DISCARDED_STATUS, DRAFT_NOT_DISCARDED_STATUS, DRAFT_SWAPPED_STATUS, openElsewhereStatus } from './draftNotice.js';
import { openPenVersionIds } from './openPens.js';
import { buildDraftRecord } from '../domain/draft.js';
import { penDraftFromVersion } from '../domain/penDraft.js';
import { amendDraftFromBatch, blankRecordDraft } from '../domain/recordDraft.js';
import { editBase, editSeed } from '../domain/creationSave.js';
import { notebookPath } from './notebookPaths.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const PLACE = 'sprinkles-edit';
const DRAFT_LOCK = 'sprinkles-draft:';
const USED = 'Sprinkles is being used in another window. What is typed there is kept.';
const LOST_DRAFT = 'Sprinkles is now being used in another window. Your draft is kept.';
const LOST_EMPTY = 'Sprinkles is now being used in another window.';
const LOST_WORDS = 'Sprinkles is now being used in another window. What you typed is still here.';
const RENAME_ELSEWHERE = 'This recipe is open in another tab. Save or cancel it there before renaming it.';

const RECIPE = 'coconut';
const VERSION = 'coconut-v2';
const BATCH = 'coconut-v2-batch-01';
const PATH = notebookPath(RECIPE, VERSION);
const BATCH_PATH = notebookPath(RECIPE, VERSION, BATCH);
// A version with no batch: Save over and Edit are offered.
const FREE_RECIPE = 'underbelly-light-base';
const FREE_VERSION = 'underbelly-light-base-v2';
const FREE_PATH = notebookPath(FREE_RECIPE, FREE_VERSION);
const T0 = '2026-12-25T08:00:00.000Z';

let repo;
let tab1;
let catalog;
let container = null;
let root = null;
let router = null;
let closers = [];
let gates = [];
let originalMatchMedia;
let width = 1280;
// Lock entries of a window this one cannot be: Node's locks give every taker in a test the same client.
let foreign = [];

// One lock request or store call held: `reached` once the page has asked, `open()` lets it through.
function gate(name, { fail = false } = {}) {
  let open;
  const promise = new Promise((resolve) => {
    open = resolve;
  });
  const made = { name, reached: false, open: () => open(), promise, fail, used: false };
  gates.push(made);
  return made;
}

function through(name, go) {
  const found = gates.find((one) => !one.used && name.startsWith(one.name));
  if (!found) return go();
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
const nextForm = () => container.querySelector('form[aria-label="Next version"]');
const field = (label) => container.querySelector(`textarea[aria-label="${label}"]`);
const batchField = () => field('At the machine');
const location = () => router.state.location.pathname;
const heldLocks = async () => (await nodeLocks.query()).held;
const placeHeld = async () => (await heldLocks()).filter((lock) => lock.name === PLACE).length;
const draftLocks = async () => (await heldLocks()).filter((lock) => lock.name.startsWith(DRAFT_LOCK)).length;
const draftOf = async (versionId = VERSION) => (await repo.getDraft(versionId)) ?? null;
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
const written = async (has, versionId = VERSION) => until(async () => JSON.stringify(await draftOf(versionId)).includes(has));

// A draft as another window keeps it.
async function keptRecord(kind, text, versionId = VERSION) {
  const version = await repo.getVersion(versionId);
  if (kind === 'plan') {
    return buildDraftRecord({ versionId, kind: 'plan', payload: { ...penDraftFromVersion(version), versionLabel: text }, penOpenedAt: T0, now: T0 });
  }
  if (kind === 'record') {
    return buildDraftRecord({ versionId, kind: 'record', payload: { ...blankRecordDraft(), churnDate: '2026-12-20', atTheMachine: text }, now: T0 });
  }
  if (kind === 'edit') {
    const recipe = await repo.getRecipe(version.recipeId);
    const seed = editSeed(version, recipe, catalog.styles);
    const record = buildDraftRecord({ versionId, kind: 'edit', payload: { ...seed, name: text }, now: T0 });
    return { ...record, ...editBase(seed, version), typedOn: seed };
  }
  const batch = await repo.getBatch(BATCH);
  const amendBaseline = amendDraftFromBatch(batch, 'correct');
  return buildDraftRecord({ versionId, kind: 'amend', payload: { ...amendBaseline, atTheMachine: text }, amendingBatchId: BATCH, amendBaseline, amendOpener: 'correct', now: T0 });
}
const keep = async (kind, text, versionId = VERSION) => repo.saveDraft(await keptRecord(kind, text, versionId));

// A second window: the module again, on its own channel. `drop(message)` true loses what it says.
function otherWindow({ flush = async () => true, drop = () => false } = {}) {
  const place = createEditingPlace({ locks: () => nodeLocks });
  const channel = new BroadcastChannel(PLACE);
  const end = { onmessage: null, postMessage: (data) => drop(data) || channel.postMessage(data), close: () => channel.close() };
  channel.onmessage = (event) => end.onmessage?.(event);
  const lost = [];
  closers.push(place.connect({ channel: end, flush, onLost: (left) => lost.push(...left) }));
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
async function formElsewhere(options) {
  const other = otherWindow(options);
  other.release = await other.takes(form());
  expect(other.release).not.toBeNull();
  // A page not yet drawn listens to nobody: it looks when it mounts.
  if (container) await until(() => editingPlace.seemsElsewhere());
  return other;
}

// The other window takes the place from this one, which has a form open or opening.
async function takenOver(options) {
  const other = otherWindow(options);
  let answer;
  await act(async () => {
    answer = other.takesOver(form()).then((release) => (other.release = release));
  });
  other.answered = () => act(() => answer);
  return other;
}

// The place and the version's claim taken from this window with no question, as from one that does not answer. Returns
// the call that lets go of the place.
async function theft({ versionId = VERSION, keepPlace = true } = {}) {
  let letGo;
  const held = new Promise((resolve) => {
    letGo = resolve;
  });
  if (!keepPlace) letGo();
  await act(async () => {
    nodeLocks.request(PLACE, { steal: true }, () => held).catch(() => {});
    nodeLocks.request(DRAFT_LOCK + versionId, { steal: true }, () => {}).catch(() => {});
  });
  closers.push(letGo);
  return letGo;
}

// No seeded version can be edited: a recipe of one first version, copied from a seeded one.
async function firstVersion() {
  const source = await repo.getVersion(FREE_VERSION);
  const recipe = await repo.getRecipe(FREE_RECIPE);
  const version = { ...source, id: 'first-v1', recipeId: 'first', parentVersionId: null, parentVersionLabel: null, citedBatchId: null, sheetCode: 'TEST-0001' };
  await repo.createRecipeWithVersion({ recipe: { ...recipe, id: 'first' }, version });
  return { versionId: 'first-v1', path: notebookPath('first', 'first-v1') };
}

// Stands for the Edit page as plan 06 builds it: it takes the place as it is drawn.
function EditStandIn() {
  const place = usePlace();
  useEffect(() => {
    const taken = place.take({});
    return () => void taken.then((release) => release?.());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <p data-edit="">edit page</p>;
}

async function mount(path = PATH, { strict = false, ready = true } = {}) {
  router = createMemoryRouter(
    [
      {
        Component: Shell,
        children: [
          { path: '/notebook/:recipeId/:versionId', Component: RecipeRoute },
          { path: '/notebook/:recipeId/:versionId/batch/:batchId', Component: RecipeRoute },
          { path: '/notebook/:recipeId/:versionId/edit', Component: EditStandIn },
          { path: '/elsewhere', element: <p>Elsewhere</p> },
          { path: '/', Component: RecipeList },
          { path: '/notebook/:recipeId/:versionId/print', element: <p data-print="">print page</p> },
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
  if (ready) await until(() => container.querySelector('.notebook-recipe__name'));
  await pause(30);
}

const go = (to) => act(async () => router.navigate(to));

async function openNext(text) {
  await click(button('Next version'));
  await until(() => nextForm());
  if (text === undefined) return;
  await type(field('Version name'), text);
  await written(text);
}

beforeEach(async () => {
  globalThis.indexedDB = new IDBFactory();
  width = 1280;
  foreign = [];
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
    value: { request: (name, ...rest) => through(name, () => nodeLocks.request(name, ...rest)), query: () => through('query', async () => {
      const { held, pending } = await nodeLocks.query();
      return { held: [...held, ...foreign], pending };
    }) },
    configurable: true,
  });
  const real = createRepository();
  await seedIfEmpty(real);
  catalog = await loadCatalog(real);
  tab1 = createRepository();
  const link = new MessageChannel();
  tab1.connectOtherTabs(link.port1);
  real.connectOtherTabs(link.port2);
  closers.push(() => {
    link.port1.close();
    link.port2.close();
  });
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

describe('Next version while another window has a form open', () => {
  it('opens nothing and asks; Use it here opens the empty form', async () => {
    await mount();
    const other = await formElsewhere();
    await click(button('Next version'));
    await until(() => notice());
    expect([words(), acts(), nextForm(), await draftOf()]).toEqual([USED, ['Cancel', 'Use it here'], null, null]);
    expect(await draftLocks()).toBe(0);
    await click(button('Use it here'));
    await until(() => nextForm());
    await pause(100);
    expect([notice(), other.lost.length, await placeHeld()]).toEqual([null, 1, 1]);
    expect(await other.takes()).toBeNull();
  });

  it('Use it here brings the kept words back and says so', async () => {
    await mount();
    await formElsewhere();
    await keep('plan', 'from window one');
    await click(button('Next version'));
    await until(() => notice());
    await click(button('Use it here'));
    await until(() => nextForm());
    expect([field('Version name').value, status()]).toEqual(['from window one', DRAFT_KEPT_STATUS]);
  });

  it('a kept draft of another kind opens with today’s words, and no second draft is stored (D-04)', async () => {
    await mount();
    await formElsewhere();
    await keep('record', 'churned there');
    await click(button('Next version'));
    await until(() => notice());
    await click(button('Use it here'));
    await until(() => batchField());
    expect([batchField().value, status(), nextForm()]).toEqual(['churned there', 'Batch draft kept. Save or cancel it before opening Next version.', null]);
    await pause(400);
    expect((await allDrafts()).map((one) => [one.versionId, one.kind])).toEqual([[VERSION, 'record']]);
  });

  it('Cancel leaves the page as it was, with focus on Next version', async () => {
    await mount();
    await formElsewhere();
    await click(button('Next version'));
    await until(() => notice());
    await click(byText(notice(), 'Cancel'));
    expect([notice(), nextForm(), document.activeElement]).toEqual([null, null, button('Next version')]);
  });

  it('two controls while Use it here waits for its answer: one form, the one pressed last, and nothing is lost', async () => {
    const answer = {};
    const held = new Promise((resolve) => {
      answer.give = resolve;
    });
    await mount();
    await formElsewhere({ flush: () => held });
    await keep('record', 'churned there');
    await click(button('Next version'));
    await until(() => notice());
    await click(button('Use it here'));
    await click(button('Next version'));
    await click(button('Record another'));
    await act(async () => answer.give(true));
    await until(() => batchField());
    await pause(150);
    expect([nextForm(), batchField().value, notice(), status(), await placeHeld()]).toEqual([null, 'churned there', null, DRAFT_KEPT_STATUS, 1]);
    expect((await allDrafts()).map((one) => one.payload.atTheMachine)).toEqual(['churned there']);
  });
});

describe('the window that loses the place', () => {
  it('with words: the form closes, the stored draft is as it was, and Use it here brings both back', async () => {
    await mount();
    await openNext('softer');
    const before = await draftOf();
    const other = await takenOver();
    await other.answered();
    await until(() => !nextForm());
    expect([words(), acts()]).toEqual([LOST_DRAFT, ['Close', 'Use it here']]);
    // The button that opens the form again.
    expect(document.activeElement).toBe(button('Next version'));
    await pause(400);
    expect(await draftOf()).toEqual(before);
    expect(await draftLocks()).toBe(0);
    await click(button('Use it here'));
    await until(() => nextForm());
    expect([field('Version name').value, other.lost.length]).toEqual(['softer', 1]);
    expect(await draftOf()).toEqual(before);
  });

  it('Close leaves focus on the button that opens the form again', async () => {
    await mount();
    await openNext('softer');
    await act(async () => field('Version name').focus());
    const other = await takenOver();
    await other.answered();
    await until(() => notice());
    await click(button('Close'));
    expect([notice(), document.activeElement]).toEqual([null, button('Next version')]);
  });

  it('with nothing typed: the shorter line, and Use it here opens the same form', async () => {
    await mount();
    await openNext();
    const other = await takenOver();
    await other.answered();
    await until(() => !nextForm());
    expect([words(), await draftOf()]).toEqual([LOST_EMPTY, null]);
    await click(button('Use it here'));
    await until(() => nextForm());
  });

  it.each([
    ['Record another', () => button('Record another'), () => batchField(), 'At the machine'],
    ['Correct', () => button('Correct'), () => batchField(), 'At the machine'],
  ])('%s: its words come back the same way', async (_name, opener, at, label) => {
    await mount();
    await click(opener());
    await until(() => at());
    await type(field(label), 'firm at the draw');
    await written('firm at the draw');
    const before = await draftOf();
    const other = await takenOver();
    await other.answered();
    await until(() => !at());
    expect(words()).toBe(LOST_DRAFT);
    await pause(400);
    expect(await draftOf()).toEqual(before);
    await click(button('Use it here'));
    await until(() => at());
    expect([field(label).value, await draftOf()]).toEqual(['firm at the draw', before]);
  });

  it('a form the page opened by itself, typed back to nothing, is what Use it here opens', async () => {
    await keep('plan', 'from before');
    await mount();
    await until(() => nextForm());
    await type(field('Version name'), penDraftFromVersion(await repo.getVersion(VERSION)).versionLabel);
    await until(async () => (await draftOf()) === null);
    const other = await takenOver();
    await other.answered();
    await until(() => !nextForm());
    expect(words()).toBe(LOST_EMPTY);
    await click(button('Use it here'));
    await until(() => nextForm());
  });
});

describe('a form still opening when the place is lost never opens', () => {
  const AWAITS = [
    ['the claim', () => gate(DRAFT_LOCK)],
    ['the kept draft', () => gate('getDraft')],
    ['the page’s records', () => gate('getVersion')],
  ];

  async function dropped(held) {
    await until(() => !nextForm() && words() === LOST_EMPTY);
    held.open();
    await pause(200);
    expect([nextForm(), await draftOf(), await draftLocks()]).toEqual([null, null, 0]);
  }

  it.each(AWAITS)('asked for while the page waits for %s', async (_name, held) => {
    await mount();
    const at = held();
    await click(button('Next version'));
    await until(() => at.reached);
    const other = await takenOver();
    await dropped(at);
    await other.answered();
    expect([other.release === null, await placeHeld()]).toEqual([false, 1]);
    await act(async () => other.release());
    await click(button('Next version'));
    await until(() => nextForm());
  });

  it.each(AWAITS)('stolen while the page waits for %s', async (_name, held) => {
    await mount();
    const at = held();
    await click(button('Next version'));
    await until(() => at.reached);
    const letGo = await theft();
    await dropped(at);
    await act(async () => letGo());
    await click(button('Next version'));
    await until(() => nextForm());
    expect(await placeHeld()).toBe(1);
  });

  it('taken and given back before the page hears of it: still no form, and nothing is said', async () => {
    await mount();
    const at = gate(DRAFT_LOCK);
    await click(button('Next version'));
    await until(() => at.reached);
    await theft({ keepPlace: false });
    await pause(100);
    at.open();
    await pause(200);
    expect([nextForm(), notice(), await placeHeld(), await draftLocks()]).toEqual([null, null, 0, 0]);
    await click(button('Next version'));
    await until(() => nextForm());
  });

  it('the place is refused when it is asked for: the notice, and no form', async () => {
    await mount();
    const at = gate(PLACE);
    await click(button('Next version'));
    await until(() => at.reached);
    const other = otherWindow();
    await other.takes(form());
    at.open();
    await until(() => notice());
    expect([words(), nextForm(), await draftLocks()]).toEqual([USED, null, 0]);
  });

  it('Use it here opens what the dropped opening was asked for', async () => {
    await mount();
    await keep('record', 'churned before');
    const at = gate('getVersion');
    await click(button('Record another'));
    await until(() => at.reached);
    const other = await takenOver();
    await until(() => notice());
    at.open();
    await other.answered();
    expect(batchField()).toBeNull();
    await click(button('Use it here'));
    await until(() => batchField());
    expect(batchField().value).toBe('churned before');
  });
});

describe('a window on the build from before the place (D-17)', () => {
  it('the place is free and the claim refused: today’s sentence, no notice, and the place given back', async () => {
    let letGo;
    const held = new Promise((resolve) => {
      letGo = resolve;
    });
    await mount();
    nodeLocks.request(DRAFT_LOCK + VERSION, () => held);
    closers.push(() => letGo());
    await click(button('Next version'));
    await until(() => status() === openElsewhereStatus({ act: 'next' }));
    await pause(100);
    expect([notice(), nextForm(), await placeHeld()]).toEqual([null, null, 0]);
  });
});

describe('arriving (D-13)', () => {
  it.each([
    ['plan', () => nextForm()],
    ['record', () => batchField()],
  ])('on a kept %s draft while another window has a form: the page for reading, the notice with Close', async (kind, at) => {
    await keep(kind, 'kept words');
    const other = await formElsewhere();
    await mount();
    await until(() => notice());
    expect([words(), acts(), at(), document.activeElement]).toEqual([USED, ['Close', 'Use it here'], null, document.body]);
    expect(await draftLocks()).toBe(0);
    await click(button('Use it here'));
    await until(() => at());
    await pause(100);
    expect([notice(), other.lost.length, await placeHeld(), status()]).toEqual([null, 1, 1, DRAFT_KEPT_STATUS]);
  });

  it('where the draft no longer fits: the block and no notice, and the place is not asked for', async () => {
    const record = await keptRecord('plan', 'old words');
    delete record.payload.rows['row-03'];
    await repo.saveDraft(record);
    const at = gate(DRAFT_LOCK);
    await mount();
    await until(() => at.reached);
    expect(await placeHeld()).toBe(0);
    // A window that arrives on another version at this moment opens its own draft.
    const other = otherWindow();
    const release = await other.takes(form());
    expect(release).not.toBeNull();
    at.open();
    await until(() => container.querySelector('.notebook-kept-draft'));
    await pause(100);
    expect([notice(), status()]).toEqual([null, '']);
  });

  it('where the draft belongs on its batch’s address: the move and no notice', async () => {
    await keep('amend', 'corrected words');
    const at = gate(DRAFT_LOCK);
    await mount();
    await until(() => at.reached);
    expect(await placeHeld()).toBe(0);
    at.open();
    await until(() => location() === BATCH_PATH && batchField());
    await pause(100);
    expect([batchField().value, notice(), await placeHeld()]).toEqual(['corrected words', null, 1]);
  });

  it('where the draft belongs on its batch’s address and that form is open in another window: the notice there too', async () => {
    await keep('amend', 'corrected words');
    let letGo;
    const held = new Promise((resolve) => {
      letGo = resolve;
    });
    const other = await formElsewhere();
    nodeLocks.request(DRAFT_LOCK + VERSION, () => held);
    closers.push(() => letGo());
    await mount();
    await until(() => notice());
    expect([words(), acts(), status(), location()]).toEqual([USED, ['Close', 'Use it here'], '', PATH]);
    letGo();
    await click(button('Use it here'));
    await until(() => location() === BATCH_PATH && batchField());
    await pause(100);
    expect([batchField().value, notice(), other.lost.length, await placeHeld()]).toEqual(['corrected words', null, 1, 1]);
  });

  // Window 1 has the Edit page open, and so the version's claim; a batch has been recorded on the version since.
  async function editOutgrown() {
    const { versionId, path } = await firstVersion();
    await keep('edit', 'edited name', versionId);
    await repo.saveBatch({ ...(await repo.getBatch(BATCH)), id: 'first-v1-batch-01', versionId });
    let letGo;
    const held = new Promise((resolve) => {
      letGo = resolve;
    });
    nodeLocks.request(DRAFT_LOCK + versionId, () => held);
    closers.push(() => letGo());
    return { path, versionId };
  }

  it('on a kept draft that no longer fits, while another window has that form open: the block, and nothing said (D-17)', async () => {
    const { path, versionId } = await editOutgrown();
    const row = await draftOf(versionId);
    await formElsewhere();
    await mount(path);
    await until(() => container.querySelector('.notebook-kept-draft'));
    await pause(200);
    expect([notice(), status()]).toEqual([null, '']);
    await click(byText(container.querySelector('.notebook-kept-draft'), 'Discard'));
    await until(() => notice());
    expect([words(), await draftOf(versionId)]).toEqual([USED, row]);
  });

  it('the same beside a window on the build from before the place: today’s sentence', async () => {
    const { path } = await editOutgrown();
    await mount(path);
    await until(() => status() === openElsewhereStatus({ act: 'draft' }));
    expect([container.querySelector('.notebook-kept-draft') !== null, notice()]).toEqual([true, null]);
  });

  it('a re-read whose own opening is refused says nothing, and the block stays', async () => {
    const record = await keptRecord('plan', 'old words');
    const broken = structuredClone(record);
    delete broken.payload.rows['row-03'];
    await repo.saveDraft(broken);
    await mount();
    await until(() => container.querySelector('.notebook-kept-draft'));
    await formElsewhere();
    await act(async () => tab1.saveDraft(record));
    await pause(700);
    expect([container.querySelector('.notebook-kept-draft') !== null, notice(), status(), nextForm()]).toEqual([true, null, '', null]);
  });
});

describe('a Save under way', () => {
  async function savingNext(options) {
    await mount();
    await openNext('softer');
    const save = gate('createVersion', options);
    await click(button('Save as new version'));
    await until(() => save.reached);
    const other = await takenOver();
    await pause(150);
    expect([other.release, nextForm() !== null]).toEqual([undefined, true]);
    return { other, save };
  }

  it('ends first, and one that succeeded closes the form as today with nothing false said', async () => {
    const { other, save } = await savingNext();
    save.open();
    await other.answered();
    await pause(100);
    expect([status(), notice(), nextForm(), await draftOf()]).toEqual(['Version saved.', null, null, null]);
    expect((await repo.listVersions()).filter((one) => one.versionLabel === 'softer')).toHaveLength(1);
    expect(location()).not.toBe(PATH);
  });

  it('one that failed hands over with its words kept', async () => {
    const { other, save } = await savingNext({ fail: true });
    save.open();
    await other.answered();
    await until(() => !nextForm());
    expect([words(), (await draftOf()).payload.versionLabel, location()]).toEqual([LOST_DRAFT, 'softer', PATH]);
  });
});

describe('woken after another window took the place, saved and closed', () => {
  it('the form closes, nothing is said, and the page shows what is stored', async () => {
    await mount(FREE_PATH);
    await openNext();
    await type(field('Version name'), 'softer');
    await written('softer', FREE_VERSION);
    const version = await repo.getVersion(FREE_VERSION);
    await repo.saveVersion({ ...version, versionLabel: 'saved there' }, { expected: version });
    await repo.deleteDraft(FREE_VERSION, 'pen');
    await theft({ versionId: FREE_VERSION, keepPlace: false });
    await until(() => !nextForm());
    await until(() => container.textContent.includes('saved there'));
    expect([notice(), await draftOf(FREE_VERSION), await placeHeld()]).toEqual([null, null, 0]);
  });

  it('with a Save of its own still out: the other window’s draft stands', async () => {
    await mount();
    await openNext('softer');
    const save = gate('createVersion');
    await click(button('Save as new version'));
    await until(() => save.reached);
    const theirs = await keptRecord('plan', 'their words');
    const letGo = await theft();
    await repo.saveDraft(theirs);
    await until(() => !nextForm());
    save.open();
    await pause(400);
    expect([await draftOf(), location()]).toEqual([theirs, PATH]);
    await act(async () => letGo());
  });
});

describe('a Save that ends after its form was put away, with the form open again', () => {
  async function putAwayAndReopen({ versionId = VERSION, reopen }) {
    const letGo = await theft({ versionId });
    await until(() => notice());
    await act(async () => letGo());
    await click(byText(notice(), 'Close'));
    await click(reopen());
  }

  async function standsStill(save, path, read) {
    await written('typed since', path === FREE_PATH ? FREE_VERSION : VERSION);
    const before = [await draftOf(path === FREE_PATH ? FREE_VERSION : VERSION), read(), status()];
    save.open();
    await pause(400);
    expect([await draftOf(path === FREE_PATH ? FREE_VERSION : VERSION), read(), status()]).toEqual(before);
    expect([location(), notice(), await placeHeld()]).toEqual([path, null, 1]);
  }

  it('Save as new version', async () => {
    await mount();
    await openNext('first words');
    const save = gate('createVersion');
    await click(button('Save as new version'));
    await until(() => save.reached);
    await putAwayAndReopen({ reopen: () => button('Next version') });
    await until(() => nextForm());
    await type(field('Version name'), 'typed since');
    await standsStill(save, PATH, () => field('Version name')?.value);
    expect((await repo.listVersions()).filter((one) => one.versionLabel === 'first words')).toHaveLength(1);
    expect(container.textContent).toContain('first words');
  });

  it('Save over this version', async () => {
    await mount(FREE_PATH);
    await click(button('Next version'));
    await until(() => nextForm());
    await type(field('Version name'), 'saved over');
    await written('saved over', FREE_VERSION);
    const save = gate('saveVersion');
    await click(button('Save over this version'));
    await until(() => save.reached);
    await putAwayAndReopen({ versionId: FREE_VERSION, reopen: () => button('Next version') });
    await until(() => nextForm());
    await type(field('Version name'), 'typed since');
    await standsStill(save, FREE_PATH, () => field('Version name')?.value);
    expect((await repo.getVersion(FREE_VERSION)).versionLabel).toBe('saved over');
    await click(byText(nextForm() ?? container, 'Cancel'));
    await until(() => container.textContent.includes('saved over'));
  });

  it('a new batch', async () => {
    const before = (await repo.listBatchesForVersion(VERSION)).length;
    await mount();
    await click(button('Record another'));
    await until(() => batchField());
    await type(container.querySelector('input[type="date"]'), '2026-12-24');
    await type(batchField(), 'first batch words');
    await written('first batch words');
    const save = gate('saveBatch');
    await click(button('Save batch'));
    await until(() => save.reached);
    await putAwayAndReopen({ reopen: () => button('Record another') });
    await until(() => batchField());
    await type(batchField(), 'typed since');
    await standsStill(save, PATH, () => batchField()?.value);
    expect(await repo.listBatchesForVersion(VERSION)).toHaveLength(before + 1);
  });

  it('a Correct', async () => {
    await mount(BATCH_PATH);
    await click(button('Correct'));
    await until(() => batchField());
    await type(batchField(), 'first correction');
    await written('first correction');
    const save = gate('saveBatch');
    await click(button('Save batch'));
    await until(() => save.reached);
    await putAwayAndReopen({ reopen: () => button('Correct') });
    await until(() => batchField());
    await type(batchField(), 'typed since');
    await standsStill(save, BATCH_PATH, () => batchField()?.value);
    expect((await repo.getBatch(BATCH)).churn.atTheMachine).toBe('first correction');
  });
});

describe('a Save ends its draft, and keeps what is typed around it', () => {
  const realPut = IDBObjectStore.prototype.put;
  afterEach(() => {
    IDBObjectStore.prototype.put = realPut;
  });

  const day = () => container.querySelector('input[type="date"]');
  const batches = async (versionId = VERSION) => (await repo.listBatchesForVersion(versionId)).length;
  const line = async () => (await draftOf())?.payload.atTheMachine ?? null;

  async function openBatch(text) {
    await click(button('Record another'));
    await until(() => batchField());
    await type(day(), '2026-12-24');
    await type(batchField(), text);
  }

  const SAVES = [
    {
      name: 'a new batch',
      path: PATH,
      versionId: VERSION,
      open: () => openBatch('typed words'),
      press: 'Save batch',
      stored: async () => (await repo.listBatchesForVersion(VERSION)).filter((one) => one.churn.atTheMachine === 'typed words').length,
    },
    {
      name: 'a Correct',
      path: BATCH_PATH,
      versionId: VERSION,
      open: async () => {
        await click(button('Correct'));
        await until(() => batchField());
        await type(batchField(), 'typed words');
      },
      press: 'Save batch',
      stored: async () => ((await repo.getBatch(BATCH)).churn.atTheMachine === 'typed words' ? 1 : 0),
    },
    {
      name: 'Save as new version',
      path: PATH,
      versionId: VERSION,
      open: () => openNext('typed words'),
      press: 'Save as new version',
      stored: async () => (await repo.listVersions()).filter((one) => one.versionLabel === 'typed words').length,
    },
    {
      name: 'Save over this version',
      path: FREE_PATH,
      versionId: FREE_VERSION,
      open: async () => {
        await click(button('Next version'));
        await until(() => nextForm());
        await type(field('Version name'), 'typed words');
      },
      press: 'Save over this version',
      stored: async () => ((await repo.getVersion(FREE_VERSION)).versionLabel === 'typed words' ? 1 : 0),
    },
  ];

  it.each(SAVES)('$name stores the record once and leaves no draft, with the delete that follows failing', async (one) => {
    await mount(one.path);
    await one.open();
    await written('typed words', one.versionId);
    const remove = gate('deleteDraft', { fail: true });
    remove.open();
    await click(button(one.press));
    await until(async () => (await one.stored()) === 1);
    await pause(300);
    expect([await one.stored(), await draftOf(one.versionId)]).toEqual([1, null]);
  });

  it('Save as new version held, the form put away for another window, the Save let through: no draft is left', async () => {
    await mount();
    await openNext('typed words');
    const save = gate('createVersion');
    await click(button('Save as new version'));
    await until(() => save.reached);
    await theft();
    await until(() => !nextForm());
    save.open();
    await pause(400);
    expect((await repo.listVersions()).filter((one) => one.versionLabel === 'typed words')).toHaveLength(1);
    expect(await draftOf()).toBeNull();
  });

  // The Save's own transaction waits, as behind a busy store, so a draft write made meanwhile queues after it. The
  // hold is answered inside an object, so that awaiting the call does not await the hold.
  async function busy(ms) {
    const { openDB } = await import('idb');
    const db = await openDB('sprinkles');
    const tx = db.transaction(['batches'], 'readwrite');
    const end = Date.now() + ms;
    const done = (async () => {
      while (Date.now() < end) await tx.store.count();
      await tx.done;
      db.close();
    })();
    closers.push(() => done);
    return { done };
  }

  // The Save batch that is out, and how it is let go: it lands, fails, or the store aborts its write.
  async function savingBatch(how) {
    let held = null;
    let save = null;
    if (how === 'lands') held = await busy(1200);
    else save = gate('saveBatch', { fail: how === 'fails' });
    if (how === 'is aborted') {
      IDBObjectStore.prototype.put = function put(...args) {
        const request = realPut.apply(this, args);
        if (this.name === 'batches') {
          IDBObjectStore.prototype.put = realPut;
          this.transaction.abort();
        }
        return request;
      };
    }
    await click(button('Save batch'));
    await pause(30);
    return async () => {
      if (save) save.open();
      else await act(() => held.done);
      await pause(500);
    };
  }

  // A hung window wakes with its key and its Save already queued, and has not yet heard that it lost the place.
  it('a window that hung wakes to a key and a Save: the other window’s words stay', async () => {
    await mount(BATCH_PATH);
    await click(button('Correct'));
    await until(() => batchField());
    await type(batchField(), 'first correction');
    await written('first correction');
    const theirs = await keptRecord('plan', 'their words');
    await repo.saveDraft(theirs);
    await type(batchField(), 'typed on waking');
    let letGo;
    const held = new Promise((resolve) => (letGo = resolve));
    closers.push(letGo);
    await act(async () => {
      nodeLocks.request(PLACE, { steal: true }, () => held).catch(() => {});
      nodeLocks.request(DRAFT_LOCK + VERSION, { steal: true }, () => {}).catch(() => {});
      button('Save batch').click();
    });
    await pause(600);
    expect(await draftOf()).toEqual(theirs);
  });

  it('words typed while the lock list is out, the form then put away and the Save landing: they are the draft', async () => {
    await mount();
    await openBatch('first');
    await written('first');
    const list = gate('query');
    const save = gate('saveBatch');
    await click(button('Save batch'));
    await type(batchField(), 'first and since');
    list.open();
    await until(() => save.reached);
    await pause(320);
    await theft();
    await until(() => notice());
    save.open();
    await pause(500);
    expect(await line()).toBe('first and since');
  });

  // Guards: what the live build does with words typed around a Save.
  it.each(['lands', 'fails', 'is aborted'])('guard: typed after the press, the form put away, the Save %s: the words are the draft', async (how) => {
    await mount();
    await openBatch('first');
    await written('first');
    const before = await batches();
    const finish = await savingBatch(how);
    await type(batchField(), 'first and since');
    await pause(320);
    await theft();
    await until(() => notice());
    await finish();
    expect([await line(), (await batches()) - before]).toEqual(['first and since', how === 'lands' ? 1 : 0]);
  });

  it.each(['fails', 'is aborted'])('guard: typed after the press, the form left standing, the Save %s: the words are the draft', async (how) => {
    await mount();
    await openBatch('first');
    await written('first');
    const before = await batches();
    const finish = await savingBatch(how);
    await type(batchField(), 'first and since');
    await finish();
    expect([await line(), batchField()?.value, (await batches()) - before]).toEqual(['first and since', 'first and since', 0]);
  });

  it('guard: pressed within 250 ms of typing, the words are in the store with the Save out, and stay when it fails', async () => {
    await mount();
    await openBatch('typed just now');
    const save = gate('saveBatch', { fail: true });
    await click(button('Save batch'));
    await until(() => save.reached);
    await written('typed just now');
    await act(async () => window.dispatchEvent(new Event('pagehide')));
    expect(await line()).toBe('typed just now');
    // Shown again: a page that is away hears of no place taken.
    await act(async () => window.dispatchEvent(new Event('pageshow')));
    await theft();
    await until(() => notice());
    save.open();
    await pause(400);
    expect(await line()).toBe('typed just now');
  });

  it('guard: typed after the press, the Save lands with the form still there: one batch, no draft, the form closed', async () => {
    await mount();
    await openBatch('first');
    await written('first');
    const before = await batches();
    const save = gate('saveBatch');
    await click(button('Save batch'));
    await until(() => save.reached);
    await type(batchField(), 'first and since');
    await pause(320);
    save.open();
    await pause(600);
    expect([await draftOf(), (await batches()) - before, batchField()]).toEqual([null, 1, null]);
  });
});

describe('back from the back/forward cache with a form nobody typed in', () => {
  it.each([
    ['the version', FREE_VERSION, FREE_PATH, async () => {
      const version = await repo.getVersion(FREE_VERSION);
      await repo.saveVersion({ ...version, versionLabel: 'saved there' }, { expected: version });
    }, () => button('Next version'), () => nextForm()],
    ['its batch', VERSION, PATH, async () => {
      const batch = await repo.getBatch(BATCH);
      await repo.saveBatch({ ...batch, churn: { ...batch.churn, atTheMachine: 'saved there' } }, { expected: batch });
    }, () => button('Correct'), () => batchField()],
  ])('after another window saved %s: the form closes, nothing is said, the page shows what is stored', async (_name, versionId, path, save, opener, at) => {
    await mount(path);
    await click(opener());
    await until(() => at());
    await pause(50);
    await save();
    await theft({ versionId, keepPlace: false });
    await until(() => !at());
    await until(() => container.textContent.includes('saved there'));
    expect([notice(), await placeHeld()]).toEqual([null, 0]);
  });

  it('with nothing changed it goes on', async () => {
    await mount();
    await click(button('Correct'));
    await until(() => batchField());
    await pause(50);
    await theft({ keepPlace: false });
    await pause(200);
    expect([batchField() !== null, notice(), await placeHeld()]).toEqual([true, null, 1]);
  });
});

describe('Use it here on a button whose kept draft leads elsewhere', () => {
  // The other window presses again and again from the moment its form is put away.
  async function neverBetween(versionId, path, arrived) {
    const other = await formElsewhere();
    await click(button('Next version'));
    await until(() => notice());
    let stop = false;
    let got = 0;
    let tries = 0;
    const presses = (async () => {
      while (!stop) {
        if (other.lost.length > 0) {
          tries += 1;
          await nodeLocks.request(PLACE, { ifAvailable: true }, (lock) => void (got += lock ? 1 : 0));
        }
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    })();
    await click(button('Use it here'));
    await until(() => location() === path && arrived());
    await pause(200);
    stop = true;
    await act(() => presses);
    expect(tries).toBeGreaterThan(20);
    expect([got, await placeHeld()]).toEqual([0, 1]);
  }

  it('to another batch’s address', async () => {
    await mount();
    await keep('amend', 'corrected words');
    await neverBetween(VERSION, BATCH_PATH, () => batchField());
    expect(batchField().value).toBe('corrected words');
  });

  it('to the Edit page', async () => {
    const { versionId, path } = await firstVersion();
    await mount(path);
    await keep('edit', 'renamed in the editor', versionId);
    await neverBetween(versionId, `${path}/edit`, () => container.querySelector('[data-edit]'));
  });
});

describe('the page is left while the place or the claim is asked for', () => {
  it.each([
    ['the place', () => gate(PLACE)],
    ['the claim', () => gate(DRAFT_LOCK)],
  ])('%s is given back at once when it comes', async (_name, held) => {
    await mount();
    const at = held();
    await click(button('Next version'));
    await until(() => at.reached);
    await go('/elsewhere');
    at.open();
    await pause(100);
    expect([await placeHeld(), await draftLocks()]).toEqual([0, 0]);
    expect(await otherWindow().takes()).not.toBeNull();
  });
});

describe('one window', () => {
  it('opens its form with no notice and only held and free said, and holds nothing after Cancel', async () => {
    const heard = [];
    const listener = new BroadcastChannel(PLACE);
    listener.onmessage = ({ data }) => heard.push(data.type);
    closers.push(() => listener.close());
    await mount();
    await openNext();
    expect([notice(), await placeHeld()]).toEqual([null, 1]);
    await click(byText(nextForm(), 'Cancel'));
    await until(async () => (await placeHeld()) === 0 && (await draftLocks()) === 0);
    await pause(30);
    expect(heard.filter((one) => one !== 'held' && one !== 'free')).toEqual([]);
  });

  it('under StrictMode holds one place, and none after Cancel', async () => {
    await mount(PATH, { strict: true });
    await openNext();
    await pause(50);
    expect([await placeHeld(), await draftLocks(), notice()]).toEqual([1, 1, null]);
    await click(byText(nextForm(), 'Cancel'));
    await until(async () => (await placeHeld()) === 0 && (await draftLocks()) === 0);
  });
});

const nameField = () => field('Recipe name');
const wordsField = () => field('Recipe description');
const bandName = () => container.querySelector('.notebook-recipe__name')?.textContent ?? null;
const storedRecipe = () => repo.getRecipe(RECIPE);
const renameButton = () => button('Rename');
const renameCancel = () => byText(container.querySelector('.notebook-recipe__form'), 'Cancel');
const misfitBlock = () => container.querySelector('.notebook-kept-draft');
const heading = () => container.querySelector('.notebook-version__identity');

async function openRename({ name, description } = {}) {
  await click(renameButton());
  await until(() => nameField());
  await until(async () => (await placeHeld()) === 1);
  if (name !== undefined) await type(nameField(), name);
  if (description !== undefined) await type(wordsField(), description);
}

// What the other window saves of this recipe, in the fields given, built as its own Rename builds it.
async function savedThere(change) {
  const read = await storedRecipe();
  await act(async () => tab1.saveRecipe({ ...read, ...change }, { expected: read }));
}

// A recipe written past the page, which therefore has not read it again.
const storedPast = (change) =>
  act(async () => {
    const recipe = await repo.getRecipe(RECIPE);
    await new Promise((resolve, reject) => {
      const request = indexedDB.open('sprinkles');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction('recipes', 'readwrite');
        tx.objectStore('recipes').put({ ...recipe, ...change });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
    });
  });

describe('Rename, which keeps no draft', () => {
  it('Cancel puts focus on Rename', async () => {
    await mount();
    await openRename();
    await click(renameCancel());
    expect([nameField(), document.activeElement]).toEqual([null, renameButton()]);
  });

  it('opened over a recipe the page has not read again, it takes the stored one, and a name saved leaves its description', async () => {
    await mount();
    await storedPast({ description: 'words the page has not read' });
    await openRename();
    await until(() => wordsField().value === 'words the page has not read');
    await type(nameField(), 'Typed here');
    await click(button('Save'));
    await until(() => !nameField());
    expect(await storedRecipe()).toMatchObject({ name: 'Typed here', description: 'words the page has not read' });
  });

  it('a name typed before that read answers stays, and nothing in the form changes', async () => {
    await mount();
    const before = (await storedRecipe()).description;
    await storedPast({ description: 'words the page has not read' });
    const read = gate('getRecipe');
    await click(renameButton());
    await until(() => nameField() && read.reached);
    await type(nameField(), 'Typed here');
    read.open();
    await pause(100);
    expect([nameField().value, wordsField().value]).toEqual(['Typed here', before]);
  });

  it('closed and opened again before the first read answers: the late answer changes nothing', async () => {
    await mount();
    const read = gate('getRecipe');
    await click(renameButton());
    await until(() => nameField() && read.reached);
    await click(renameCancel());
    await click(renameButton());
    await until(() => nameField());
    await pause(50);
    const shown = wordsField().value;
    await storedPast({ description: 'written after the second opening' });
    read.open();
    await pause(100);
    expect(wordsField().value).toBe(shown);
  });

  it('free: the field is there in the task of the click, and the place is taken behind it', async () => {
    await mount();
    let atOnce = null;
    act(() => {
      renameButton().click();
      atOnce = nameField();
    });
    expect(atOnce).not.toBeNull();
    await until(async () => (await placeHeld()) === 1);
    expect([notice(), status()]).toEqual([null, '']);
  });

  it('while another window has a form: nothing opens, and Use it here opens it', async () => {
    await mount();
    const other = await formElsewhere();
    await click(renameButton());
    await until(() => notice());
    expect([words(), acts(), nameField()]).toEqual([USED, ['Cancel', 'Use it here'], null]);
    await click(button('Use it here'));
    await until(() => nameField());
    await pause(100);
    expect([notice(), other.lost.length, await placeHeld()]).toEqual([null, 1, 1]);
  });

  it('where nothing said the place was held: the form closes again with the notice, and Cancel gives focus to Rename', async () => {
    await mount();
    const other = otherWindow({ drop: () => true });
    await other.takes(form());
    await click(renameButton());
    await until(() => notice() && !nameField());
    expect([words(), acts()]).toEqual([USED, ['Cancel', 'Use it here']]);
    await click(byText(notice(), 'Cancel'));
    expect([notice(), document.activeElement]).toEqual([null, renameButton()]);
  });

  it('where the hint is stale: it opens with no notice', async () => {
    await mount();
    const other = otherWindow({ drop: (message) => message.type === 'free' });
    const release = await other.takes(form());
    await until(() => editingPlace.seemsElsewhere());
    await act(async () => release());
    await pause(50);
    await click(renameButton());
    await until(() => nameField());
    await pause(100);
    expect([notice(), await placeHeld()]).toEqual([null, 1]);
  });

  it('fault 7: window 2 saves a name, then window 1 saves its description, and both stand', async () => {
    await mount();
    await openRename({ description: 'words of window one' });
    const other = await takenOver();
    await other.answered();
    await until(() => notice());
    expect([words(), acts(), wordsField().value]).toEqual([LOST_WORDS, ['Close', 'Use it here'], 'words of window one']);
    await savedThere({ name: 'Name from window two' });
    await act(async () => other.release());
    await click(byText(container, 'Save'));
    await until(() => !nameField());
    const stored = await storedRecipe();
    expect([stored.name, stored.description]).toEqual(['Name from window two', 'words of window one']);
    expect(bandName()).toBe('Name from window two');
    expect(container.querySelector('.notebook-recipe__description').textContent).toBe('words of window one');
  });

  it('both changed the name: window 1’s, saved last, stands', async () => {
    await mount();
    await openRename({ name: 'Name from window one' });
    const other = await takenOver();
    await other.answered();
    await savedThere({ name: 'Name from window two' });
    await act(async () => other.release());
    await click(button('Save'));
    await until(() => !nameField());
    expect((await storedRecipe()).name).toBe('Name from window one');
  });

  it('lost with a changed name: it stays with its words, holds nothing, and still holds a change from another device back', async () => {
    await mount();
    await openRename({ name: 'Typed here' });
    const other = await takenOver();
    await other.answered();
    await until(() => notice());
    await pause(100);
    expect([words(), nameField().value]).toEqual([LOST_WORDS, 'Typed here']);
    expect(openPenVersionIds().has(`recipes:${RECIPE}`)).toBe(true);
    await click(button('Use it here'));
    await until(() => !notice());
    await pause(100);
    expect([nameField().value, other.lost.length, await placeHeld(), document.activeElement]).toEqual(['Typed here', 1, 1, nameField()]);
    expect(await other.takes()).toBeNull();
  });

  it('lost with nothing changed: it closes with the shorter line, and Use it here opens it', async () => {
    await mount();
    await openRename();
    await act(async () => nameField().focus());
    const other = await takenOver();
    await other.answered();
    await until(() => !nameField());
    expect([words(), document.activeElement]).toEqual([LOST_EMPTY, renameButton()]);
    await click(button('Use it here'));
    await until(() => nameField());
  });

  it('Save while the other window has a form saves nothing; Use it here saves what is typed by then', async () => {
    await mount();
    await openRename({ description: 'first words' });
    const other = await takenOver();
    await other.answered();
    const saves = vi.spyOn(repo, 'saveRecipe');
    await click(button('Save'));
    await until(() => words() === USED);
    expect([acts(), saves.mock.calls.length]).toEqual([['Cancel', 'Use it here'], 0]);
    await type(wordsField(), 'typed behind the notice');
    await click(button('Use it here'));
    await until(() => !nameField());
    await pause(100);
    expect([(await storedRecipe()).description, saves.mock.calls.length]).toEqual(['typed behind the notice', 1]);
    expect([document.activeElement, await placeHeld()]).toEqual([renameButton(), 0]);
  });

  it('after the form’s Cancel, Use it here saves nothing, also over a form opened again', async () => {
    await mount();
    await openRename({ description: 'first words' });
    const other = await takenOver();
    await other.answered();
    const before = await storedRecipe();
    const saves = vi.spyOn(repo, 'saveRecipe');
    await click(button('Save'));
    await until(() => words() === USED);
    await click(renameCancel());
    expect(nameField()).toBeNull();
    await click(button('Use it here'));
    await until(() => !notice());
    await pause(200);
    expect([saves.mock.calls.length, await storedRecipe(), nameField()]).toEqual([0, before, null]);
  });

  it('Save once the other window has finished saves; pressed twice it saves once', async () => {
    await mount();
    await openRename({ description: 'first words' });
    const other = await takenOver();
    await other.answered();
    await act(async () => other.release());
    const saves = vi.spyOn(repo, 'saveRecipe');
    const save = button('Save');
    await act(async () => {
      save.click();
      save.click();
    });
    await until(() => !nameField());
    await pause(100);
    expect([saves.mock.calls.length, (await storedRecipe()).description]).toEqual([1, 'first words']);
  });

  it('a window that asks during a Save waits for it, and is told nothing of words', async () => {
    await mount();
    await openRename({ description: 'saved on the way' });
    const save = gate('saveRecipe');
    await click(button('Save'));
    await until(() => save.reached);
    const other = await takenOver();
    await pause(150);
    expect(other.release).toBeUndefined();
    save.open();
    await other.answered();
    await pause(100);
    expect([nameField(), notice(), (await storedRecipe()).description]).toEqual([null, null, 'saved on the way']);
  });

  it('Cancel after the loss closes it and asks nobody', async () => {
    await mount();
    await openRename({ name: 'Typed here' });
    const other = await takenOver();
    await other.answered();
    await click(renameCancel());
    await pause(100);
    expect([nameField(), bandName(), other.lost.length]).toEqual([null, (await storedRecipe()).name, 0]);
    expect(await other.takes()).not.toBeNull();
  });

  it('beside an open pen: one place, kept when one of the two closes', async () => {
    await mount();
    await openNext();
    await openRename();
    expect(await placeHeld()).toBe(1);
    await click(byText(nextForm(), 'Cancel'));
    await pause(100);
    expect([nameField() !== null, await placeHeld()]).toEqual([true, 1]);
    await click(renameCancel());
    await until(async () => (await placeHeld()) === 0);
  });

  it('beside an open pen, both lost: the pen closes with its draft kept, the Rename stays', async () => {
    await mount();
    await openNext('softer');
    await openRename({ name: 'Typed here' });
    const other = await takenOver();
    await other.answered();
    await until(() => !nextForm());
    expect([words(), nameField().value, (await draftOf()).payload.versionLabel]).toEqual([LOST_WORDS, 'Typed here', 'softer']);
  });

  it('carried to a batch’s address by a pen’s own move, it keeps its words', async () => {
    await mount();
    await keep('amend', 'corrected words');
    await openRename({ name: 'Typed here' });
    await click(button('Correct'));
    await until(() => location() === BATCH_PATH && batchField() && nameField());
    await pause(150);
    expect([nameField().value, batchField().value, notice(), await placeHeld()]).toEqual(['Typed here', 'corrected words', null, 1]);
  });
});

describe('Rename, and leaving', () => {
  const SENTENCE = 'Save or cancel your changes to Coconut before leaving this page.';
  const V1_PATH = notebookPath(RECIPE, 'coconut-v1');
  const anchor = (selector) => container.querySelector(selector);
  const wordmark = () => anchor('.shell__brand a');
  const printLink = () => anchor('main a[href$="/print"]');
  const versionLink = () => anchor(`main a[href="${V1_PATH}"]`);
  const back = () => act(async () => router.navigate(-1));

  // From another page, so that Back has somewhere to go.
  async function arrive(...more) {
    await mount('/elsewhere', { ready: false });
    for (const to of [...more, PATH]) {
      await go(to);
      await until(() => container.querySelector('.notebook-recipe__name'));
      await pause(30);
    }
  }
  const press = async (link) => {
    await act(async () => link.focus());
    await click(link);
  };
  async function stays() {
    await pause(30);
    expect([location(), status(), nameField()?.value]).toEqual([PATH, SENTENCE, 'Typed here']);
  }

  it.each([
    ['the Print sheet link', printLink],
    ['the wordmark link', wordmark],
  ])('%s is held, and keeps the focus', async (_name, find) => {
    await arrive();
    await openRename({ name: 'Typed here' });
    const link = find();
    await press(link);
    await stays();
    expect(document.activeElement).toBe(link);
  });

  it.each(['Cancel', 'Save'])('Back is held, and held again; after %s it goes', async (end) => {
    await arrive();
    const saved = (await storedRecipe()).name;
    await openRename({ name: 'Typed here' });
    await back();
    await stays();
    await back();
    await stays();
    await click(byText(container.querySelector('.notebook-recipe__form'), end));
    await until(() => !nameField());
    await back();
    await until(() => location() === '/elsewhere');
    expect((await storedRecipe()).name).toBe(end === 'Save' ? 'Typed here' : saved);
  });

  it('only the description changed: held too', async () => {
    await arrive();
    await openRename({ description: 'only these words' });
    await back();
    await pause(30);
    expect([location(), status(), wordsField()?.value]).toEqual([PATH, SENTENCE, 'only these words']);
  });

  it.each([
    ['the link', () => press(wordmark()), '/'],
    ['Back', back, '/elsewhere'],
  ])('nothing changed: %s goes', async (_name, leave, to) => {
    await arrive();
    await openRename();
    await leave();
    await until(() => location() === to);
    expect(nameField()).toBeNull();
  });

  it.each([
    ['a History link to another version', () => press(versionLink()), V1_PATH, []],
    ['Back to another version', back, V1_PATH, [V1_PATH]],
    ['a batch’s address', () => go(BATCH_PATH), BATCH_PATH, []],
  ])('%s: the form goes along with its words, and nothing is said', async (_name, move, to, more) => {
    await arrive(...more);
    await openRename({ name: 'Typed here' });
    await move();
    await until(() => location() === to && nameField());
    await pause(100);
    expect([nameField().value, status(), await placeHeld()]).toEqual(['Typed here', '', 1]);
    await click(button('Save'));
    await until(() => !nameField());
    expect((await storedRecipe()).name).toBe('Typed here');
  });

  it('nothing changed: an address of another recipe shows no form', async () => {
    await arrive();
    await openRename();
    await go(FREE_PATH);
    const other = (await repo.getRecipe(FREE_RECIPE)).name;
    await until(() => bandName() === other || nameField());
    await pause(50);
    expect([location(), nameField()]).toEqual([FREE_PATH, null]);
  });

  it.each([
    ['a state-only move', PATH, { state: { focusVersion: true } }],
    ['?changes added', `${PATH}?changes`, undefined],
  ])('%s is not leaving', async (_name, to, options) => {
    await arrive();
    await openRename({ name: 'Typed here' });
    const before = router.state.location.key;
    await act(async () => router.navigate(to, options));
    await pause(50);
    expect([router.state.location.key === before, status(), nameField().value]).toEqual([false, '', 'Typed here']);
  });

  it('Save as new version is never held', async () => {
    await arrive();
    await openRename({ name: 'Typed here' });
    await openNext('a child');
    const said = [];
    const watch = new MutationObserver(() => said.push(status()));
    watch.observe(container, { childList: true, subtree: true, characterData: true });
    await click(byText(nextForm(), 'Save as new version'));
    await until(() => location() !== PATH && nameField());
    await pause(100);
    watch.disconnect();
    expect(nameField().value).toBe('Typed here');
    expect(said).not.toContain(SENTENCE);
  });

  it('while the next version is still being read, leaving is held', async () => {
    await arrive();
    await openRename({ name: 'Typed here' });
    const read = gate('getVersion');
    await go(V1_PATH);
    await until(() => read.reached && !nameField());
    await go('/elsewhere');
    expect([location(), status()]).toEqual([V1_PATH, SENTENCE]);
    read.open();
    await until(() => nameField()?.value === 'Typed here');
  });

  it('a page whose read failed holds nothing', async () => {
    await arrive();
    await openRename({ name: 'Typed here' });
    const read = gate('getVersion', { fail: true });
    await go(V1_PATH);
    await until(() => read.reached);
    read.open();
    await until(() => anchor('.not-found'));
    await go('/elsewhere');
    expect(location()).toBe('/elsewhere');
  });

  it.each([
    ['a version that is not stored', notebookPath(RECIPE, 'no-such-version')],
    ['another recipe’s version', notebookPath(RECIPE, FREE_VERSION)],
  ])('%s: the page found nothing, and holds nothing', async (_name, to) => {
    await arrive();
    await openRename({ name: 'Typed here' });
    await go(to);
    await until(() => anchor('.not-found'));
    await go('/elsewhere');
    expect(location()).toBe('/elsewhere');
  });

  it('with the notice’s buttons standing, a refused link gives the name field the focus', async () => {
    await arrive();
    await openRename({ name: 'Typed here' });
    const other = await takenOver();
    await other.answered();
    await until(() => notice());
    await press(wordmark());
    await pause(30);
    expect([location(), nameField()?.value, document.activeElement]).toEqual([PATH, 'Typed here', nameField()]);
  });
});

describe('Rename beside a window on an older build (D-19)', () => {
  const penOf = (clientId, id = RECIPE) => ({ name: `sprinkles-pen:recipes:${id}`, clientId, mode: 'shared' });

  it('closes again with the sentence, and focus is on Rename', async () => {
    await mount();
    foreign = [penOf('older')];
    await click(renameButton());
    await until(() => status() === RENAME_ELSEWHERE);
    expect([nameField(), notice(), document.activeElement, await placeHeld()]).toEqual([null, null, renameButton(), 0]);
  });

  it('a form with words in it by then stays, with the sentence', async () => {
    await mount();
    foreign = [penOf('older')];
    const list = gate('query');
    await click(renameButton());
    await until(() => list.reached);
    await type(nameField(), 'Typed before the answer');
    list.open();
    await until(() => status() === RENAME_ELSEWHERE);
    expect(nameField().value).toBe('Typed before the answer');
  });

  it.each([
    ['a window on this build that lost the place', () => [penOf('newer'), { name: 'sprinkles-new-window', clientId: 'newer', mode: 'shared' }]],
    ['an older window on another recipe', () => [penOf('older', 'another')]],
  ])('%s: Rename stays open and nothing is said', async (_name, held) => {
    await mount();
    foreign = held();
    await openRename();
    await pause(150);
    expect([nameField() !== null, status()]).toEqual([true, '']);
  });

  it('a list that fails: Rename stays open and nothing is said', async () => {
    await mount();
    foreign = [penOf('older')];
    const list = gate('query', { fail: true });
    await click(renameButton());
    await until(() => list.reached);
    list.open();
    await pause(150);
    expect([nameField() !== null, status()]).toEqual([true, '']);
  });
});

// A draft the page cannot open any more: the block and its Discard.
async function misfitRecord(text) {
  const record = await keptRecord('plan', text);
  delete record.payload.rows['row-03'];
  return record;
}
const discard = () => byText(misfitBlock(), 'Discard');

async function mountMisfit(text = 'old words') {
  await repo.saveDraft(await misfitRecord(text));
  await mount();
  await until(() => discard());
}

describe('Discard on a kept draft', () => {
  it('free: it discards as before and gives the place back at once', async () => {
    await mountMisfit();
    await click(discard());
    await until(() => status() === DRAFT_DISCARDED_STATUS);
    await pause(50);
    expect([await draftOf(), misfitBlock(), document.activeElement, await placeHeld(), notice()]).toEqual([null, null, heading(), 0, null]);
  });

  it('while another window has a form: nothing is deleted; Use it here discards, with focus on the version’s heading', async () => {
    await mountMisfit();
    const other = await formElsewhere();
    await click(discard());
    await until(() => notice());
    expect([words(), acts(), (await draftOf()) !== null]).toEqual([USED, ['Cancel', 'Use it here'], true]);
    await click(button('Use it here'));
    await until(() => status() === DRAFT_DISCARDED_STATUS);
    await pause(100);
    expect([await draftOf(), notice(), document.activeElement, other.lost.length, await placeHeld()]).toEqual([null, null, heading(), 1, 0]);
  });

  it('another draft has come into the block meanwhile: Use it here deletes nothing, and focus is on Discard', async () => {
    await mountMisfit();
    await formElsewhere();
    await click(discard());
    await until(() => notice());
    const theirs = await misfitRecord('their newer words');
    await act(async () => tab1.saveDraft(theirs));
    await until(() => container.textContent.includes('their newer words'));
    await click(button('Use it here'));
    await until(() => !notice());
    await pause(200);
    expect([await draftOf(), status(), document.activeElement]).toEqual([theirs, DRAFT_SWAPPED_STATUS, discard()]);
  });

  it('a delete that fails after Use it here leaves focus on Discard', async () => {
    await mountMisfit();
    await formElsewhere();
    await click(discard());
    await until(() => notice());
    const del = gate('deleteDraft', { fail: true });
    await click(button('Use it here'));
    await until(() => del.reached);
    del.open();
    await until(() => status() === DRAFT_NOT_DISCARDED_STATUS);
    await pause(100);
    expect([(await draftOf()) !== null, document.activeElement]).toEqual([true, discard()]);
  });

  it('a change under the block says nothing while another window has a form on this version (261224-gjd, finding 2)', async () => {
    await mountMisfit();
    const other = await formElsewhere();
    let letGo;
    const held = new Promise((resolve) => {
      letGo = resolve;
    });
    nodeLocks.request(DRAFT_LOCK + VERSION, () => held);
    closers.push(() => letGo());
    for (const text of ['typed there', 'typed there, and more']) {
      const record = await keptRecord('plan', text);
      await act(async () => tab1.saveDraft(record));
      await pause(300);
    }
    expect([status(), notice(), misfitBlock(), other.lost.length]).toEqual(['', null, null, 0]);
  });

  // 261226-tit (261224-gjd finding 2): the block goes for a draft that fits, and the page does not forget it.
  async function fitsWhileAFormIsOpenElsewhere() {
    await mountMisfit();
    const other = await formElsewhere();
    const fits = await keptRecord('plan', 'fits now');
    await act(async () => tab1.saveDraft(fits));
    await until(() => !misfitBlock());
    await pause(200);
    return other;
  }

  it('R1: it fits again while another window has a form: the block goes, and the draft opens here once the place is free', async () => {
    const other = await fitsWhileAFormIsOpenElsewhere();
    expect([status(), notice(), nextForm(), misfitBlock()]).toEqual(['', null, null, null]);
    await act(async () => other.release());
    await pause(100);
    const longer = await keptRecord('plan', 'fits, longer');
    await act(async () => tab1.saveDraft(longer));
    await until(() => nextForm());
    await pause(100);
    expect([status(), misfitBlock(), (await draftOf()).payload.versionLabel]).toEqual([DRAFT_KEPT_STATUS, null, 'fits, longer']);
  });

  it('but once that draft is gone, a later one opens no form', async () => {
    const other = await fitsWhileAFormIsOpenElsewhere();
    await act(async () => tab1.deleteDraft(VERSION, 'plan'));
    await pause(600);
    await act(async () => other.release());
    await pause(100);
    const later = await keptRecord('plan', 'a later one');
    await act(async () => tab1.saveDraft(later));
    await pause(800);
    expect([status(), nextForm()]).toEqual(['', null]);
  });
});

const BATCH_2 = 'coconut-v2-batch-02';
const BATCH_2_PATH = notebookPath(RECIPE, VERSION, BATCH_2);
async function secondBatch() {
  const first = await repo.getBatch(BATCH);
  await repo.saveBatch({ ...first, id: BATCH_2, churn: { ...first.churn, churnDate: '2026-12-01' } });
}
async function untaste() {
  const { tasting, ...batch } = await repo.getBatch(BATCH);
  await repo.saveBatch(batch);
}

// Every other opener of the page (TR_Controls, part 1): nothing at first, then what it opens today.
describe('each opener while another window has a form open', () => {
  async function held(path, press, arrived, { said, prepare } = {}) {
    if (prepare) await prepare();
    const other = await formElsewhere();
    await mount(path);
    if (press) {
      await until(() => press());
      await click(press());
    }
    // The press's own notice, not the one the page's arrival put up.
    await until(() => (press ? acts()[0] === 'Cancel' : notice()));
    expect([words(), arrived(), container.querySelector('[data-edit]')]).toEqual([USED, null, null]);
    await click(button('Use it here'));
    await until(() => arrived());
    await pause(100);
    expect([notice(), other.lost.length, await placeHeld()]).toEqual([null, 1, 1]);
    if (said !== undefined) expect(status()).toBe(said);
  }

  it('Record batch', async () => {
    await held(FREE_PATH, () => button('Record batch'), () => batchField());
  });

  it('Record another', async () => {
    await held(PATH, () => button('Record another'), () => batchField());
  });

  it('Record another with a Next version draft kept opens that, in the words of today', async () => {
    await held(PATH, () => button('Record another'), () => nextForm(), {
      prepare: () => keep('plan', 'softer'),
      said: 'Next version draft kept. Save or cancel it before recording a batch.',
    });
  });

  // The band draws a record act below 724 only; from 724 up Record tasting arrives by route state (below).
  it('Record tasting, below 724', async () => {
    width = 390;
    await held(PATH, () => button('Record tasting'), () => container.querySelector('.notebook-log textarea'), { prepare: untaste });
  });

  it('Correct', async () => {
    await held(PATH, () => button('Correct'), () => batchField());
  });

  it('Edit', async () => {
    const { path } = await firstVersion();
    await held(path, () => button('Edit'), () => container.querySelector('[data-edit]'));
  });

  it('Resume editing', async () => {
    const { versionId, path } = await firstVersion();
    await held(path, () => button('Resume editing'), () => container.querySelector('[data-edit]'), {
      prepare: () => keep('edit', 'renamed in the editor', versionId),
    });
  });

  it.each([
    ['Home’s Next version', { pathname: PATH, state: { startNextVersion: true } }, () => nextForm(), undefined],
    ['the band’s Record tasting', { pathname: BATCH_PATH, state: { startTasting: true } }, () => container.querySelector('.notebook-log textarea'), untaste],
    ['a press sent here', { pathname: PATH, state: { asked: { act: 'batch' } } }, () => batchField(), () => keep('record', 'churned before')],
  ])('arriving by %s', async (_name, to, arrived, prepare) => {
    await held(to, null, arrived, { prepare });
  });

  it('a form lost on one batch’s address, a Correct draft of another: Use it here ends on the draft’s own address', async () => {
    await secondBatch();
    await mount(BATCH_PATH);
    await click(button('Correct'));
    await until(() => batchField());
    const other = await takenOver();
    await other.answered();
    await until(() => !batchField());
    const batch = await repo.getBatch(BATCH_2);
    const amendBaseline = amendDraftFromBatch(batch, 'correct');
    await repo.saveDraft(
      buildDraftRecord({ versionId: VERSION, kind: 'amend', payload: { ...amendBaseline, atTheMachine: 'on the second batch' }, amendingBatchId: BATCH_2, amendBaseline, amendOpener: 'correct', now: T0 }),
    );
    await act(async () => other.release());
    await click(button('Use it here'));
    await until(() => location() === BATCH_2_PATH && batchField());
    expect(batchField().value).toBe('on the second batch');
  });
});

// TR_Controls part 1, "Allowed": what changes nothing asks nobody.
describe('reading beside another window’s form', () => {
  const link = (words) => [...container.querySelectorAll('a')].find((one) => one.textContent.trim().startsWith(words)) ?? null;
  const main = () => container.querySelector('main');

  it('the recipe page: Show changes, History and the folds, Print sheet and the links work, with no notice', async () => {
    await mount();
    const other = await formElsewhere();
    await click(button('Show changes'));
    expect(button('Hide changes')).not.toBeNull();
    // The folds, History's among them.
    const folds = [...main().querySelectorAll('button[aria-expanded]')];
    expect(folds.map((fold) => fold.getAttribute('aria-controls'))).toContain('fold-history');
    for (const fold of folds) {
      const before = fold.getAttribute('aria-expanded');
      await click(fold);
      expect([fold.getAttribute('aria-expanded') === before, notice()]).toEqual([false, null]);
    }
    const print = [...main().querySelectorAll('a')].find((one) => one.getAttribute('href').endsWith('/print'));
    await click(print);
    await until(() => container.querySelector('[data-print]'));
    expect([notice(), other.lost.length]).toEqual([null, 0]);
    await go(PATH);
    await until(() => container.querySelector('.notebook-recipe__name'));
    const version = [...main().querySelectorAll('a')].find((one) => one.getAttribute('href') === notebookPath(RECIPE, 'coconut-v1'));
    await click(version);
    await pause(100);
    expect([location(), notice(), other.lost.length]).toEqual([notebookPath(RECIPE, 'coconut-v1'), null, 0]);
  });

  it('Home: its ways in are links, and the notice waits for the page that would open a form', async () => {
    await keep('plan', 'kept words', FREE_VERSION);
    await mount('/', { ready: false });
    await until(() => link('Go to draft'));
    const other = await formElsewhere();
    expect(main().querySelectorAll('button').length).toBe(0);
    const offered = ['Record batch', 'Record tasting', 'Next version', 'Keep developing', 'Adapt', 'Go to draft'].filter((words) => link(words));
    expect(offered).toEqual(['Record batch', 'Record tasting', 'Next version', 'Keep developing', 'Adapt', 'Go to draft']);
    expect(notice()).toBeNull();
    await click(link('Next version'));
    await until(() => notice());
    expect([words(), nextForm(), other.lost.length]).toEqual([USED, null, 0]);
  });
});
