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
import { RecipePageForRoute } from '../router.jsx';
import { Shell } from './Shell.jsx';
import { CatalogProvider } from './CatalogContext.jsx';
import { createEditingPlace, editingPlace } from './editingPlace.js';
import { usePlace } from './placeContext.js';
import { DRAFT_KEPT_STATUS } from './useKeptDraft.js';
import { openElsewhereStatus } from './draftNotice.js';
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
  }, []);
  return <p data-edit="">edit page</p>;
}

async function mount(path = PATH, { strict = false, ready = true } = {}) {
  router = createMemoryRouter(
    [
      {
        Component: Shell,
        children: [
          { path: '/notebook/:recipeId/:versionId', Component: RecipePageForRoute },
          { path: '/notebook/:recipeId/:versionId/batch/:batchId', Component: RecipePageForRoute },
          { path: '/notebook/:recipeId/:versionId/edit', Component: EditStandIn },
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
    value: { request: (name, ...rest) => through(name, () => nodeLocks.request(name, ...rest)), query: () => nodeLocks.query() },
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
          // eslint-disable-next-line no-await-in-loop
          await nodeLocks.request(PLACE, { ifAvailable: true }, (lock) => void (got += lock ? 1 : 0));
        }
        // eslint-disable-next-line no-await-in-loop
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
