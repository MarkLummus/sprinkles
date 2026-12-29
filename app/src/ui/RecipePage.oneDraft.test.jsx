// @vitest-environment jsdom
//
// 261223-rsk: one draft per version, in one window (OD_Draft, OD_Other; Mark, 2026-12-23). Two windows of one device:
// each has its own copy of every app module (its own claims, its own drafts writer, its own store connection) over the
// one fake database, and the browser's Web Locks are Node's own, shared by both. Window 1 presses; window 2 kept the
// words or has the pen open. Everything is done through the page's own controls. Titles beginning "guard:" name what has
// to stay as it is.
//
// repository.js opens its connection when its module loads, so the fake must exist first.
import 'fake-indexeddb/auto';
import { locks as nodeLocks } from 'node:worker_threads';
import { StrictMode, act } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const VERSION = '/notebook/coconut/coconut-v2';
const X = `${VERSION}/batch/coconut-v2-batch-01`;
const Y = `${VERSION}/batch/coconut-v2-batch-02`;
const EDITABLE = '/notebook/editable/editable-v1';
const KEPT = 'Draft kept. Cancel discards it.';
const LOAD_ERROR = 'Couldn’t open your recipes. Try reloading.';
const elsewhere = (act_) => `This version is open in another tab. Save or cancel it there before ${act_}.`;
const other = (kind, act_) => `${kind} draft kept. Save or cancel it before ${act_}.`;
const HERE = elsewhere('opening the draft here');
// Mark's words for Edit refused with no edit kept (2026-12-23).
const NO_EDIT = elsewhere('opening Edit');

let modules = [];
let records = null;
let open = [];
let viewportWidth = 1280;
let mounting = null;
let widthListeners = new Set();
let originalMatchMedia = null;

async function loadWindow() {
  vi.resetModules();
  const { repository } = await import('../store/repository.js');
  const { seedIfEmpty } = await import('../store/seed.js');
  await seedIfEmpty(repository);
  return {
    repository,
    RecipePageForRoute: (await import('../router.jsx')).RecipePageForRoute,
    EditRoute: (await import('./EditRoute.jsx')).EditRoute,
    updateHeldLine: (await import('./shellUpdate.js')).updateHeldLine,
    CatalogProvider: (await import('./CatalogContext.jsx')).CatalogProvider,
    catalog: await (await import('../store/catalog.js')).loadCatalog(repository),
  };
}

const database = (stores, work) =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open('sprinkles');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(stores, 'readwrite');
      work(tx);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    };
  });

beforeAll(async () => {
  modules = [await loadWindow(), await loadWindow()];
  const { repository } = modules[0];
  const batch = await repository.getBatch('coconut-v2-batch-01');
  const recipe = await repository.getRecipe('olive-oil-ice-cream');
  const version = await repository.getVersion('olive-oil-ice-cream-v1');
  records = {
    batches: [batch, { ...batch, id: 'coconut-v2-batch-02', churn: { ...batch.churn, churnDate: '2026-12-20', atTheMachine: 'the second batch' }, tasting: null }],
    versions: [await repository.getVersion('coconut-v2'), { ...version, id: 'editable-v1', recipeId: 'editable', sheetCode: 'ZZZZ-2222' }],
    recipes: [{ ...recipe, id: 'editable', name: 'Editable' }],
  };
}, 60000);

beforeEach(async () => {
  await database(['drafts', 'batches', 'versions', 'recipes'], (tx) => {
    tx.objectStore('drafts').clear();
    // A batch another test saved goes, and what stood at the start is put back.
    const ours = records.versions.map((version) => version.id);
    tx.objectStore('batches').getAll().onsuccess = (event) => {
      for (const batch of event.target.result) if (ours.includes(batch.versionId)) tx.objectStore('batches').delete(batch.id);
      for (const [name, rows] of Object.entries(records)) for (const row of rows) tx.objectStore(name).put(row);
    };
  });
  Object.defineProperty(globalThis.navigator, 'locks', { value: nodeLocks, configurable: true });
  Element.prototype.scrollIntoView = vi.fn();
  viewportWidth = 1280;
  widthListeners = new Set();
  originalMatchMedia = window.matchMedia;
  window.matchMedia = (query) => {
    const max = query.match(/max-width:\s*([\d.]+)px/);
    const min = query.match(/min-width:\s*([\d.]+)px/);
    const matches = max ? viewportWidth <= Number(max[1]) : min ? viewportWidth >= Number(min[1]) : false;
    return {
      matches,
      media: query,
      addEventListener: (_type, listener) => widthListeners.add({ owner: mounting, query, listener }),
      removeEventListener: (_type, listener) => {
        for (const entry of widthListeners) if (entry.listener === listener) widthListeners.delete(entry);
      },
    };
  };
});

afterEach(async () => {
  vi.restoreAllMocks();
  for (const win of [...open]) await close(win);
  window.matchMedia = originalMatchMedia;
  delete Element.prototype.scrollIntoView;
  await settle(() => false, 2);
  expect((await nodeLocks.query()).held.filter((lock) => lock.name.startsWith('sprinkles-draft:'))).toEqual([]);
  delete globalThis.navigator.locks;
});

async function settle(until = () => false, turns = 100) {
  for (let i = 0; i < turns; i += 1) {
    await act(async () => new Promise((resolve) => setTimeout(resolve, 5)));
    if (until()) return true;
  }
  return false;
}

// Window n (1 or 2) at an address. `notices` is every sentence its page has said, in order.
async function openWindow(n, path, { width = 1280, strict = false, state = null } = {}) {
  const { RecipePageForRoute, EditRoute, CatalogProvider, catalog, repository } = modules[n - 1];
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const win = { container, root, repository, notices: [], path: null, state: null, go: null };
  function Where() {
    const location = useLocation();
    win.path = location.pathname;
    win.state = location.state;
    win.go = useNavigate();
    return null;
  }
  const watch = new MutationObserver(() => {
    const words = container.querySelector('.page-status')?.textContent ?? '';
    if (words !== (win.notices.at(-1) ?? '')) win.notices.push(words);
  });
  watch.observe(container, { childList: true, subtree: true, characterData: true });
  open.push(win);
  viewportWidth = width;
  mounting = win;
  const tree = (
    <CatalogProvider initialCatalog={catalog}>
      <MemoryRouter initialEntries={[{ pathname: path, state }]}>
        <Where />
        <Routes>
          <Route element={<Outlet context={0} />}>
            <Route path="/notebook/:recipeId/:versionId" element={<RecipePageForRoute />} />
            <Route path="/notebook/:recipeId/:versionId/batch/:batchId" element={<RecipePageForRoute />} />
            <Route path="/notebook/:recipeId/:versionId/edit" element={<EditRoute />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </CatalogProvider>
  );
  await act(async () => root.render(strict ? <StrictMode>{tree}</StrictMode> : tree));
  await settle(() => container.querySelector('.notebook') !== null);
  await settle(() => false, 6);
  return win;
}
async function close(win) {
  await act(async () => win.root.unmount());
  win.container.remove();
  open = open.filter((entry) => entry !== win);
  await settle(() => false, 3);
}
async function setWidth(win, width) {
  viewportWidth = width;
  mounting = win;
  await act(async () => {
    for (const { owner, query, listener } of [...widthListeners]) if (owner === win) listener({ matches: window.matchMedia(query).matches });
  });
}

const buttonOf = (win, words) => [...win.container.querySelectorAll('button')].find((button) => button.textContent.trim() === words) ?? null;
const field = (win, label) => win.container.querySelector(`textarea[aria-label="${label}"]`);
const noticeOf = (win) => win.container.querySelector('.page-status')?.textContent ?? null;
const penOpen = (win) => buttonOf(win, 'Cancel') !== null;
const draftNow = (id = 'coconut-v2') => modules[0].repository.getDraft(id);
const heldNow = async () => (await nodeLocks.query()).held.map((lock) => lock.name).filter((name) => name.startsWith('sprinkles-draft:'));

function clickNow(win, words) {
  buttonOf(win, words).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
}
async function press(win, words) {
  buttonOf(win, words).focus();
  await act(async () => clickNow(win, words));
}
async function pressAndOpen(win, words) {
  await press(win, words);
  await settle(() => penOpen(win));
  await settle(() => false, 3);
}
async function type(win, label, value) {
  const element = field(win, label);
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
  await act(async () => {
    setter.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

// A new batch is refused with no churn date.
async function dateIt(win) {
  const element = win.container.querySelector('input[type="date"]');
  if (element === null || element.value !== '') return;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  await act(async () => {
    setter.call(element, '2026-12-22');
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

// The four pens of a version: the address, the button and the field typed in. Record tasting is the band's, below 724,
// and acts on the newest batch, so a tasting of batch 1 is asked for the way the band asks on another address.
const PENS = {
  plan: { path: VERSION, words: 'Next version', label: 'Why' },
  record: { path: VERSION, words: 'Record another', label: 'At the machine' },
  correct: { path: X, words: 'Correct', label: 'At the machine' },
  tasting: { path: X, state: { startTasting: true }, label: 'How did it turn out?' },
  edit: { path: EDITABLE, words: 'Edit', label: 'Version name' },
  planE: { path: EDITABLE, words: 'Next version', label: 'Why' },
};
async function penIn2(kind, words = null) {
  const { path, state, words: button, label } = PENS[kind];
  const win = await openWindow(2, path, { state });
  if (button) await pressAndOpen(win, button);
  await settle(() => field(win, label) !== null);
  if (words !== null) await type(win, label, words);
  return win;
}
// Words typed in window 2, and window 2 closed.
async function keep(kind, words) {
  await close(await penIn2(kind, words));
  await settle(() => false, 4);
}

describe('one draft per version: an opener brings kept words back (bug-pen-opened-over-kept-draft-loses-words)', () => {
  // [kept, the button's address, the button, the notice]
  const PAIRS = [
    ['plan', VERSION, 'Next version', KEPT],
    ['plan', VERSION, 'Record another', other('Next version', 'recording a batch')],
    ['plan', X, 'Correct', other('Next version', 'correcting a batch')],
    ['record', VERSION, 'Record another', KEPT],
    ['record', VERSION, 'Next version', other('Batch', 'opening Next version')],
    ['record', X, 'Correct', other('Batch', 'correcting a batch')],
    ['correct', X, 'Correct', KEPT],
    ['correct', X, 'Next version', other('Batch', 'opening Next version')],
    ['correct', Y, 'Record another', other('Batch', 'recording a batch')],
    ['correct', Y, 'Correct', other('Batch', 'correcting another batch')],
    ['tasting', X, 'Correct', KEPT],
    ['tasting', Y, 'Next version', other('Tasting', 'opening Next version')],
    ['tasting', X, 'Record another', other('Tasting', 'recording a batch')],
    ['tasting', Y, 'Correct', other('Tasting', 'correcting another batch')],
  ];
  it.each(PAIRS)('%s kept, on %s, %s pressed: "%s"', async (kind, path, words, notice) => {
    const win = await openWindow(1, path);
    await keep(kind, 'kept words');
    const row = await draftNow();
    expect(row).toBeDefined();
    await pressAndOpen(win, words);
    expect(field(win, PENS[kind].label).value).toBe('kept words');
    expect(win.notices.filter(Boolean)).toEqual([notice]);
    expect(win.path).toBe(kind === 'correct' || kind === 'tasting' ? X : path);
    expect(win.state?.asked).toBeUndefined();
    // Past the 250 ms debounce: the row is the same words of the same kind.
    await settle(() => false, 60);
    const after = await draftNow();
    expect([after.kind, after.payload, after.amendingBatchId]).toEqual([row.kind, row.payload, row.amendingBatchId]);
    // Cancel discards what was shown, and the button then opens its own pen, empty.
    await press(win, 'Cancel');
    await settle(() => !penOpen(win));
    await settle(() => false, 5);
    expect(await draftNow()).toBeUndefined();
    await pressAndOpen(win, words);
    expect(penOpen(win)).toBe(true);
    expect(noticeOf(win)).toBe('');
  });

  it.each([
    ['plan', other('Next version', 'recording a tasting')],
    ['record', other('Batch', 'recording a tasting')],
    ['correct', other('Batch', 'recording a tasting')],
    ['tasting', other('Tasting', 'recording another tasting')],
  ])('%s kept, and Home\'s Record tasting of the other batch arrives: one notice, "%s"', async (kind, notice) => {
    await keep(kind, 'kept words');
    const win = await openWindow(1, Y, { state: { startTasting: true } });
    await settle(() => penOpen(win));
    expect(field(win, PENS[kind].label).value).toBe('kept words');
    expect(win.notices.filter(Boolean)).toEqual([notice]);
  });

  it('a batch kept, and Home\'s Next version arrives: one notice, both buttons named', async () => {
    await keep('record', 'kept words');
    const win = await openWindow(1, VERSION, { state: { startNextVersion: true } });
    await settle(() => penOpen(win));
    expect(field(win, 'At the machine').value).toBe('kept words');
    expect(win.notices.filter(Boolean)).toEqual([other('Batch', 'opening Next version')]);
  });

  it('below 724 a kept tasting comes back on Record tasting, at the Tasted date, and Cancel gives focus back to it', async () => {
    const win = await openWindow(1, VERSION, { width: 393 });
    const second = await openWindow(2, VERSION, { width: 393 });
    await pressAndOpen(second, 'Record tasting');
    await type(second, 'How did it turn out?', 'kept words');
    await close(second);
    await pressAndOpen(win, 'Record tasting');
    expect(field(win, 'How did it turn out?').value).toBe('kept words');
    expect(win.notices.filter(Boolean)).toEqual([KEPT]);
    expect(document.activeElement.closest('label').textContent).toContain('Tasted');
    await press(win, 'Cancel');
    await settle(() => !penOpen(win));
    expect(document.activeElement === buttonOf(win, 'Record tasting')).toBe(true);
  });

  it('below 724 a Next version kept since the page opened: the press opens nothing and says nothing, the held line shows, the button is gone and the heading has focus', async () => {
    const win = await openWindow(1, VERSION, { width: 393 });
    await keep('plan', 'kept words');
    const row = await draftNow();
    await press(win, 'Record tasting');
    await settle(() => win.container.querySelector('.notebook-version__draft') !== null);
    await settle(() => false, 60);
    expect(win.container.querySelector('.notebook-version__draft').textContent).toContain('Finish it in a wider window.');
    expect(penOpen(win)).toBe(false);
    expect(buttonOf(win, 'Record tasting')).toBeNull();
    expect(win.notices.filter(Boolean)).toEqual([]);
    expect(document.activeElement === win.container.querySelector('.notebook-version__identity')).toBe(true);
    expect(await draftNow()).toEqual(row);
    expect(await heldNow()).toEqual([]);
    // The press is spent: widening is the page's own opening.
    await setWidth(win, 1280);
    await settle(() => penOpen(win));
    expect(field(win, 'Why').value).toBe('kept words');
    expect(win.notices.filter(Boolean)).toEqual([KEPT]);
  });

  it('below 724 a kept batch comes back on the band\'s Record another, and Cancel gives focus back to the band', async () => {
    const win = await openWindow(1, '/notebook/pineapple/pineapple-v1', { width: 393 });
    const second = await openWindow(2, '/notebook/pineapple/pineapple-v1');
    await pressAndOpen(second, 'Record another');
    await type(second, 'At the machine', 'kept words');
    await close(second);
    const band = () => win.container.querySelector('.notebook-version__acts .notebook-action');
    expect(band().textContent.trim()).toBe('Record another');
    await act(async () => band().click());
    await settle(() => penOpen(win));
    expect(field(win, 'At the machine').value).toBe('kept words');
    await press(win, 'Cancel');
    await settle(() => !penOpen(win));
    expect(document.activeElement === band()).toBe(true);
  });

  it('pressed while the page\'s own draft read is still out: the kept words open, not a fresh pen', async () => {
    await keep('plan', 'kept words');
    const real = modules[0].repository.getDraft;
    let letRead;
    const gate = new Promise((resolve) => {
      letRead = resolve;
    });
    const reads = vi.spyOn(modules[0].repository, 'getDraft').mockImplementationOnce(async (id) => {
      await gate;
      return real(id);
    });
    const win = await openWindow(1, VERSION);
    expect(reads).toHaveBeenCalledTimes(1);
    await press(win, 'Record another');
    await settle(() => false, 10);
    expect(penOpen(win)).toBe(false);
    letRead();
    await settle(() => penOpen(win));
    expect(field(win, 'Why').value).toBe('kept words');
    expect(win.notices.filter(Boolean)).toEqual([other('Next version', 'recording a batch')]);
  });

  it('a draft that no longer fits is kept on the press: no pen opens, and the press is refused', async () => {
    const win = await openWindow(1, VERSION);
    await keep('plan', 'kept words');
    const row = await draftNow();
    const misfit = { ...row, payload: { ...row.payload, rows: {} } };
    await database(['drafts'], (tx) => tx.objectStore('drafts').put(misfit));
    await press(win, 'Next version');
    await settle(() => noticeOf(win) !== '');
    expect(noticeOf(win)).toBe('Next version draft kept. Discard it before opening Next version.');
    expect(penOpen(win)).toBe(false);
    expect(await draftNow()).toEqual(misfit);
  });

  it('the claim is let go once a draft that no longer fits is shown, and nothing is deleted', async () => {
    await keep('plan', 'kept words');
    await database(['drafts'], (tx) => {
      tx.objectStore('drafts').get('coconut-v2').onsuccess = (event) => tx.objectStore('drafts').put({ ...event.target.result, payload: {} });
    });
    const deleted = vi.spyOn(modules[0].repository, 'deleteDraft');
    const win = await openWindow(1, VERSION);
    expect(penOpen(win)).toBe(false);
    await settle(() => false, 5);
    expect(await heldNow()).toEqual([]);
    expect(deleted).not.toHaveBeenCalled();
    expect((await draftNow()).payload).toEqual({});
  });

  it('a draft that cannot be read: nothing opens, and the page says so in the store\'s own sentence', async () => {
    const win = await openWindow(1, VERSION);
    vi.spyOn(modules[0].repository, 'getDraft').mockRejectedValueOnce(new Error('made to fail'));
    await press(win, 'Next version');
    await settle(() => noticeOf(win) !== '');
    expect(noticeOf(win)).toBe(LOAD_ERROR);
    expect(penOpen(win)).toBe(false);
    await settle(() => false, 3);
    expect(await heldNow()).toEqual([]);
    await pressAndOpen(win, 'Next version');
    expect(penOpen(win)).toBe(true);
  });

  it('two presses while one opening is out: one pen opens, the last one pressed', async () => {
    const win = await openWindow(1, VERSION);
    const reads = vi.spyOn(modules[0].repository, 'getDraft');
    await act(async () => {
      clickNow(win, 'Next version');
      clickNow(win, 'Record another');
    });
    await settle(() => penOpen(win));
    expect(field(win, 'At the machine')).not.toBeNull();
    expect(field(win, 'Why')).toBeNull();
    expect(await heldNow()).toHaveLength(1);
    // A second opening would wait unseen behind the first one's claim and read the draft once the pen closed.
    await press(win, 'Cancel');
    await settle(() => !penOpen(win));
    await settle(() => false, 10);
    expect(reads).toHaveBeenCalledTimes(1);
    expect(await heldNow()).toEqual([]);
  });

  it('a kept batch opened after a tasting was saved on the same page starts clean: focus on Churned', async () => {
    const win = await openWindow(1, Y, { width: 393 });
    await pressAndOpen(win, 'Record tasting');
    await type(win, 'How did it turn out?', 'a tasting');
    await press(win, 'Save batch');
    await settle(() => !penOpen(win));
    await keep('record', 'kept words');
    await pressAndOpen(win, 'Record another');
    expect(field(win, 'At the machine').value).toBe('kept words');
    expect(document.activeElement.closest('label').textContent).toContain('Churned');
  });
});

describe('one window at a time has the pen of a version', () => {
  const HELD = [
    ['plan', null, VERSION, 'Next version', 'opening Next version'],
    ['plan', 'typed', VERSION, 'Record another', 'recording a batch'],
    ['plan', null, X, 'Correct', 'correcting a batch'],
    ['record', null, VERSION, 'Next version', 'opening Next version'],
    ['record', 'typed', VERSION, 'Record another', 'recording a batch'],
    ['correct', null, VERSION, 'Next version', 'opening Next version'],
    ['correct', 'typed', X, 'Correct', 'correcting a batch'],
    ['correct', 'typed', Y, 'Correct', 'correcting a batch'],
    ['tasting', 'typed', VERSION, 'Record another', 'recording a batch'],
  ];
  it.each(HELD)('%s open in window 2 (%s), on %s, %s pressed: nothing opens and it says "... before %s."', async (kind, typed, path, words, act_) => {
    const win = await openWindow(1, path);
    const second = await penIn2(kind, typed);
    await settle(() => false, 60);
    const row = await draftNow();
    const button = buttonOf(win, words);
    await press(win, words);
    await settle(() => noticeOf(win) !== '');
    expect(noticeOf(win)).toBe(elsewhere(act_));
    expect(penOpen(win)).toBe(false);
    expect(document.activeElement === button).toBe(true);
    expect(buttonOf(win, words) === button).toBe(true);
    expect(win.path).toBe(path);
    await settle(() => false, 60);
    expect(await draftNow()).toEqual(row);
    // Window 2 cancels: the next press here opens an empty pen, and nothing was said meanwhile.
    await press(second, 'Cancel');
    await settle(() => !penOpen(second));
    await settle(() => false, 5);
    expect(win.notices.filter(Boolean)).toEqual([elsewhere(act_)]);
    await pressAndOpen(win, words);
    expect(penOpen(win)).toBe(true);
    expect(noticeOf(win)).toBe('');
  });

  it('window 2 closes with words: the next press here brings them back', async () => {
    const win = await openWindow(1, VERSION);
    const second = await penIn2('plan', 'window 2 words');
    await press(win, 'Next version');
    await settle(() => noticeOf(win) !== '');
    await close(second);
    await pressAndOpen(win, 'Next version');
    expect(field(win, 'Why').value).toBe('window 2 words');
    expect(noticeOf(win)).toBe(KEPT);
  });

  it('pressed in both windows at the same moment, 10 times: one pen opens, and the other window gives the notice', async () => {
    const win = await openWindow(1, VERSION);
    const second = await openWindow(2, VERSION);
    for (let i = 0; i < 10; i += 1) {
      const [first, last] = i % 2 === 0 ? [win, second] : [second, win];
      await act(async () => {
        clickNow(first, 'Next version');
        clickNow(last, 'Record another');
      });
      await settle(() => penOpen(first) || penOpen(last));
      await settle(() => false, 5);
      expect([penOpen(first), penOpen(last)].filter(Boolean)).toHaveLength(1);
      const [winner, loser, act_] = penOpen(first) ? [first, last, 'recording a batch'] : [last, first, 'opening Next version'];
      expect(noticeOf(loser)).toBe(elsewhere(act_));
      await press(winner, 'Cancel');
      await settle(() => !penOpen(winner));
      await settle(() => false, 3);
    }
  });

  it.each([
    ['plan', VERSION],
    ['correct', VERSION],
    ['correct', X],
  ])('the page opened on %s kept and open in window 2, at %s: it opens for reading, says why, and moves nowhere', async (kind, path) => {
    const second = await penIn2(kind, 'window 2 words');
    await settle(() => false, 60);
    const row = await draftNow();
    const win = await openWindow(1, path);
    await settle(() => noticeOf(win) !== '');
    expect(win.notices.filter(Boolean)).toEqual([HERE]);
    expect(penOpen(win)).toBe(false);
    expect(win.path).toBe(path);
    await close(win);
    await settle(() => false, 60);
    expect(await draftNow()).toEqual(row);
    expect(field(second, PENS[kind].label).value).toBe('window 2 words');
  });

  it('a draft that no longer fits is not deleted by a page that opens while window 2 has the pen', async () => {
    await penIn2('plan', 'window 2 words');
    await settle(() => false, 60);
    const misfit = { ...(await draftNow()), payload: {} };
    await database(['drafts'], (tx) => tx.objectStore('drafts').put(misfit));
    await openWindow(1, VERSION);
    await settle(() => false, 10);
    expect(await draftNow()).toEqual(misfit);
  });

  it('guard: the page opened with an untouched pen in window 2 says nothing, and asks for nobody\'s pen', async () => {
    await penIn2('plan');
    const win = await openWindow(1, VERSION);
    await settle(() => false, 10);
    expect(win.notices.filter(Boolean)).toEqual([]);
    expect(penOpen(win)).toBe(false);
  });

  it('Home\'s Record tasting and Next version arriving while window 2 has the pen say their own act, once', async () => {
    const second = await penIn2('record', 'window 2 words');
    await settle(() => false, 60);
    let win = await openWindow(1, Y, { state: { startTasting: true } });
    await settle(() => noticeOf(win) !== '');
    expect(win.notices.filter(Boolean)).toEqual([elsewhere('recording a tasting')]);
    expect(penOpen(win)).toBe(false);
    await close(win);
    win = await openWindow(1, VERSION, { state: { startNextVersion: true } });
    await settle(() => noticeOf(win) !== '');
    expect(win.notices.filter(Boolean)).toEqual([elsewhere('opening Next version')]);
    expect(field(second, 'At the machine').value).toBe('window 2 words');
  });

  it('below 724 a plan open in window 2 is held shut with nothing said, and widening opens nothing and says why', async () => {
    const second = await penIn2('plan', 'window 2 words');
    await settle(() => false, 60);
    const win = await openWindow(1, VERSION, { width: 393 });
    expect(win.container.querySelector('.notebook-version__draft')).not.toBeNull();
    expect(win.notices.filter(Boolean)).toEqual([]);
    await setWidth(win, 1280);
    await settle(() => noticeOf(win) !== '');
    expect(win.notices.filter(Boolean)).toEqual([HERE]);
    expect(penOpen(win)).toBe(false);
    expect(buttonOf(win, 'Next version')).not.toBeNull();
    expect(field(second, 'Why').value).toBe('window 2 words');
  });

  it('guard: below 724 a Next version request opens nothing and says nothing, with the pen open in window 2 or not', async () => {
    const second = await penIn2('plan');
    let win = await openWindow(1, VERSION, { width: 393, state: { startNextVersion: true } });
    await settle(() => false, 10);
    expect([penOpen(win), win.notices.filter(Boolean)]).toEqual([false, []]);
    await close(win);
    await close(second);
    win = await openWindow(1, VERSION, { width: 393, state: { startNextVersion: true } });
    await settle(() => false, 10);
    expect([penOpen(win), win.notices.filter(Boolean)]).toEqual([false, []]);
  });

  it('guard: another version of the recipe is free', async () => {
    await penIn2('plan', 'window 2 words');
    const win = await openWindow(1, '/notebook/coconut/coconut-v1');
    await pressAndOpen(win, 'Record another');
    expect(penOpen(win)).toBe(true);
    expect(noticeOf(win)).toBe('');
  });
});

describe('the claim is always let go, and never refuses its own window', () => {
  it('Cancel and a press at once: the press waits for the discard to land, and opens an empty pen', async () => {
    const win = await openWindow(1, VERSION);
    await pressAndOpen(win, 'Next version');
    await type(win, 'Why', 'thrown away');
    await settle(() => false, 60);
    const real = modules[0].repository.deleteDraft;
    let letDelete;
    const gate = new Promise((resolve) => {
      letDelete = resolve;
    });
    vi.spyOn(modules[0].repository, 'deleteDraft').mockImplementationOnce(async (...args) => {
      await gate;
      return real(...args);
    });
    await press(win, 'Cancel');
    await press(win, 'Next version');
    await settle(() => false, 10);
    expect(penOpen(win)).toBe(false);
    expect(await heldNow()).toHaveLength(1);
    letDelete();
    await settle(() => penOpen(win));
    expect(field(win, 'Why').value).toBe('');
    expect(noticeOf(win)).toBe('');
  });

  it('guard: leaving the page with words and coming back at once opens the draft', async () => {
    const win = await openWindow(1, VERSION);
    await pressAndOpen(win, 'Record another');
    await type(win, 'At the machine', 'its own words');
    await act(async () => win.go('/notebook/coconut/coconut-v1'));
    await act(async () => win.go(VERSION));
    await settle(() => penOpen(win));
    expect(field(win, 'At the machine').value).toBe('its own words');
    expect(win.notices.filter(Boolean)).toEqual([KEPT]);
  });

  it.each(['while the claim is asked for', 'while the draft is read'])('guard: leaving the page %s: nothing is held, and nothing opens or moves', async (when) => {
    const win = await openWindow(1, VERSION);
    await keep('correct', 'kept words');
    if (when === 'while the draft is read') {
      const real = modules[0].repository.getDraft;
      vi.spyOn(modules[0].repository, 'getDraft').mockImplementationOnce(async (id) => {
        await new Promise((resolve) => setTimeout(resolve, 60));
        return real(id);
      });
    }
    await act(async () => {
      clickNow(win, 'Next version');
      if (when === 'while the draft is read') await new Promise((resolve) => setTimeout(resolve, 20));
      win.go('/notebook/coconut/coconut-v1');
    });
    await settle(() => false, 30);
    expect(win.path).toBe('/notebook/coconut/coconut-v1');
    expect(penOpen(win)).toBe(false);
    expect(await heldNow()).toEqual([]);
  });

  it('guard: a saved Correct leaves nothing held', async () => {
    const win = await openWindow(1, X);
    await pressAndOpen(win, 'Correct');
    await press(win, 'Save batch');
    await settle(() => !penOpen(win));
    await settle(() => false, 5);
    expect(await heldNow()).toEqual([]);
  });

  it.each([false, true])('the pen is held for as long as it is open, in StrictMode: %s', async (strict) => {
    await keep('plan', 'kept words');
    const win = await openWindow(1, VERSION, { strict });
    await settle(() => penOpen(win));
    expect(await heldNow()).toEqual(['sprinkles-draft:coconut-v2']);
    await press(win, 'Cancel');
    await settle(() => !penOpen(win));
    await settle(() => false, 5);
    expect(await heldNow()).toEqual([]);
    await pressAndOpen(win, 'Next version');
    expect(await heldNow()).toEqual(['sprinkles-draft:coconut-v2']);
    expect(noticeOf(win)).toBe('');
  });

  it('with no Web Locks the kept words come back, and a pen open in window 2 is not known', async () => {
    delete globalThis.navigator.locks;
    const win = await openWindow(1, VERSION);
    await keep('record', 'kept words');
    await pressAndOpen(win, 'Next version');
    expect(field(win, 'At the machine').value).toBe('kept words');
    expect(noticeOf(win)).toBe(other('Batch', 'opening Next version'));
    await press(win, 'Cancel');
    await settle(() => !penOpen(win));
    await penIn2('plan');
    await pressAndOpen(win, 'Next version');
    expect(penOpen(win)).toBe(true);
    expect(noticeOf(win)).toBe('');
  });
});

// These windows have no central store, so neither is ever told of the other's save (the LAN preview's build), and with the
// Rename form open a page that is told does not read either.
describe.each([[false], [true]])('window 2 has saved since window 1 read its page; Rename open in window 1: %s', (renaming) => {
  async function window1(path, options) {
    const win = await openWindow(1, path, options);
    if (renaming) {
      await press(win, 'Rename');
      await type(win, 'Recipe name', 'typed in Rename');
    }
    return win;
  }
  const renameStands = (win) => {
    if (renaming) expect(field(win, 'Recipe name').value).toBe('typed in Rename');
  };
  const sucroseIn = (win) => win.container.querySelector('textarea[aria-label^="Sucrose"]');
  const sucroseTo = async (id, grams) => {
    const { repository } = modules[1];
    const version = await repository.getVersion(id);
    const rows = version.rows.map((row) => (/sucrose/i.test(row.ingredientName) ? { ...row, portions: [{ ...row.portions[0], grams }, ...row.portions.slice(1)] } : row));
    await repository.saveVersion({ ...version, rows }, { expected: version });
  };

  it('a kept Correct of a batch window 1 has not read comes back on that batch, and is not deleted', async () => {
    const win = await window1(VERSION);
    const second = await openWindow(2, VERSION);
    await pressAndOpen(second, 'Record another');
    await type(second, 'At the machine', 'a new batch');
    await dateIt(second);
    await press(second, 'Save batch');
    await settle(() => second.path !== VERSION && buttonOf(second, 'Correct') !== null);
    const batchPath = second.path;
    await pressAndOpen(second, 'Correct');
    await type(second, 'At the machine', 'kept words');
    await close(second);
    const row = await draftNow();
    expect(row.kind).toBe('amend');

    await press(win, 'Next version');
    await settle(() => field(win, 'At the machine') !== null);
    await settle(() => false, 5);
    expect(await draftNow()).toEqual(row);
    expect(field(win, 'At the machine')?.value).toBe('kept words');
    expect(win.path).toBe(batchPath);
    expect(win.notices.filter(Boolean)).toEqual([other('Batch', 'opening Next version')]);
    renameStands(win);
  });

  it('a kept Next version of a version whose rows changed comes back over the version as it is now', async () => {
    const win = await window1(EDITABLE);
    const { repository } = modules[1];
    const version = await repository.getVersion('editable-v1');
    const gone = version.rows.at(-1).id;
    const without = (step) => ({ ...step, uses: step.uses?.filter((id) => id !== gone) });
    await repository.saveVersion({ ...version, rows: version.rows.slice(0, -1), method: version.method.map(without) }, { expected: version });
    await keep('planE', 'kept words');
    const row = await draftNow('editable-v1');
    await press(win, 'Next version');
    await settle(() => field(win, 'Why') !== null);
    await settle(() => false, 60);
    expect(field(win, 'Why').value).toBe('kept words');
    expect((await draftNow('editable-v1')).payload).toEqual(row.payload);
    expect(win.notices.filter(Boolean)).toEqual([KEPT]);
    renameStands(win);
  });

  it('nothing kept: Next version opens on the grams as they are now', async () => {
    const win = await window1(EDITABLE);
    await sucroseTo('editable-v1', 91);
    await press(win, 'Next version');
    await settle(() => field(win, 'Why') !== null);
    expect(sucroseIn(win).value).toBe('91');
    renameStands(win);
  });

  it('nothing kept: Correct opens on the batch as it is now', async () => {
    const win = await window1(X);
    const { repository } = modules[1];
    const batch = await repository.getBatch('coconut-v2-batch-01');
    await repository.saveBatch({ ...batch, churn: { ...batch.churn, atTheMachine: 'window 2 words' } }, { expected: batch });
    await press(win, 'Correct');
    await settle(() => field(win, 'At the machine') !== null);
    expect(field(win, 'At the machine').value).toBe('window 2 words');
    renameStands(win);
  });

  it('nothing kept, and window 2 has corrected the batch and tasted it: the phone\'s Record tasting opens nothing and the page shows the tasting', async () => {
    const win = await window1(Y, { width: 393 });
    const { repository } = modules[1];
    const batch = await repository.getBatch('coconut-v2-batch-02');
    await repository.saveBatch({ ...batch, tasting: (await repository.getBatch('coconut-v1-batch-01')).tasting }, { expected: batch });
    await press(win, 'Record tasting');
    await settle(() => buttonOf(win, 'Record tasting') === null);
    expect(buttonOf(win, 'Record tasting')).toBeNull();
    expect(field(win, 'How did it turn out?')).toBeNull();
    expect(await heldNow()).toEqual([]);
    renameStands(win);
  });

  // The change comes past the version's one pen, as an Import's does.
  it.each([
    ['correct', 'Correct'],
    ['correct', 'Next version'],
    ['tasting', 'Correct'],
  ])('a kept %s of a batch that has changed since, %s pressed: the typed part stands and the other is the newest, in the pen and in what is saved', async (kind, words) => {
    const win = await window1(X);
    await keep(kind, 'kept words');
    const { repository } = modules[1];
    const batch = await repository.getBatch('coconut-v2-batch-01');
    const tasting = { tastedDate: null, temperingMinutes: null, tastingTempC: null, marks: {}, note: 'newest tasting', defects: null, declaredDefects: null, meltTestG: null, meltStyle: null, fromFreezer: null };
    await repository.saveBatch(kind === 'correct' ? { ...batch, tasting } : { ...batch, churn: { ...batch.churn, atTheMachine: 'newest machine' } });
    await pressAndOpen(win, words);
    const due = kind === 'correct' ? ['kept words', 'newest tasting'] : ['newest machine', 'kept words'];
    expect([field(win, 'At the machine').value, field(win, 'How did it turn out?').value]).toEqual(due);
    renameStands(win);
    await dateIt(win);
    await press(win, 'Save batch');
    await settle(() => !penOpen(win) || (renaming && buttonOf(win, 'Save batch') === null));
    const stored = await repository.getBatch(batch.id);
    expect([stored.churn.atTheMachine, stored.tasting.note]).toEqual(due);
  });

  it('the store has lost the version: nothing opens, and the kept draft is not deleted', async () => {
    const win = await window1(EDITABLE);
    await keep('planE', 'kept words');
    const row = await draftNow('editable-v1');
    await database(['versions'], (tx) => tx.objectStore('versions').delete('editable-v1'));
    await press(win, 'Next version');
    await settle(() => false, 20);
    expect(field(win, 'Why')).toBeNull();
    expect(await draftNow('editable-v1')).toEqual(row);
    expect(await heldNow()).toEqual([]);
    renameStands(win);
  });

  if (renaming) it('the recipe under the form is not redrawn by a press, and is read once the form has closed', async () => {
    const win = await window1(VERSION);
    const { repository } = modules[1];
    const recipe = await repository.getRecipe('coconut');
    const title = document.title;
    await repository.saveRecipe({ ...recipe, name: 'Renamed in window 2' }, { expected: recipe });
    await press(win, 'Next version');
    await settle(() => field(win, 'Why') !== null);
    expect(document.title).toBe(title);
    renameStands(win);
    await act(async () => win.container.querySelector('form[aria-label="Next version"]').querySelector('button').click());
    await press(win, 'Cancel');
    await settle(() => win.container.querySelector('.notebook-recipe__name')?.textContent === 'Renamed in window 2');
    expect(win.container.querySelector('.notebook-recipe__name').textContent).toBe('Renamed in window 2');
    await repository.saveRecipe(recipe, { expected: { ...recipe, name: 'Renamed in window 2' } });
  });
});

describe('a Rename form open when a pen\'s kept draft is another batch\'s', () => {
  async function carried() {
    await keep('correct', 'kept words');
    const row = await draftNow();
    await database(['drafts'], (tx) => tx.objectStore('drafts').clear());
    const win = await openWindow(1, Y);
    await database(['drafts'], (tx) => tx.objectStore('drafts').put(row));
    await press(win, 'Rename');
    await type(win, 'Recipe name', 'typed in Rename');
    await press(win, 'Next version');
    await settle(() => win.path === X && field(win, 'At the machine') !== null);
    await settle(() => false, 5);
    return win;
  }

  it.each([
    ['Record tasting, for a newer batch than the one on screen', { width: 393 }, X, 'Record tasting', null, Y],
    ['Save batch', {}, VERSION, 'Record another', 'Save batch', null],
  ])('%s moves to another address, and the form goes along', async (_name, options, path, words, save, to) => {
    const win = await openWindow(1, path, options);
    await press(win, 'Rename');
    await type(win, 'Recipe name', 'typed in Rename');
    await press(win, words);
    if (save) {
      await settle(() => field(win, 'At the machine') !== null);
      await dateIt(win);
      await press(win, save);
    }
    await settle(() => win.path !== path);
    await settle(() => false, 10);
    expect(win.path).not.toBe(path);
    if (to) expect(win.path).toBe(to);
    expect(field(win, 'Recipe name').value).toBe('typed in Rename');
  });

  it('the page after the next has the form with its words too; after Cancel, the page after that has it closed', async () => {
    const win = await carried();
    expect(field(win, 'Recipe name').value).toBe('typed in Rename');
    const onward = async () => {
      await act(async () => win.go(Y));
      await settle(() => win.path === X && field(win, 'At the machine') !== null);
      await settle(() => false, 5);
      expect(field(win, 'At the machine').value).toBe('kept words');
    };
    await onward();
    expect(field(win, 'Recipe name')?.value).toBe('typed in Rename');
    await act(async () => [...win.container.querySelectorAll('.notebook-recipe__form button')].find((entry) => entry.textContent.trim() === 'Cancel').click());
    await onward();
    expect(field(win, 'Recipe name')).toBeNull();
  });

  it('the form saves against the recipe it was filled from', async () => {
    await keep('correct', 'kept words');
    const row = await draftNow();
    await database(['drafts'], (tx) => tx.objectStore('drafts').clear());
    const win = await openWindow(1, Y);
    await database(['drafts'], (tx) => tx.objectStore('drafts').put(row));
    const recipe = await modules[1].repository.getRecipe('coconut');
    await press(win, 'Rename');
    await type(win, 'Recipe name', 'typed in Rename');
    await modules[1].repository.saveRecipe({ ...recipe, description: 'from window 2' }, { expected: recipe });
    await press(win, 'Next version');
    await settle(() => win.path === X && field(win, 'At the machine') !== null);
    const saves = vi.spyOn(modules[0].repository, 'saveRecipe').mockResolvedValue(undefined);
    await act(async () => [...win.container.querySelectorAll('.notebook-recipe__form button')].find((entry) => entry.textContent.trim() === 'Save').click());
    expect(saves.mock.calls[0][1].expected).toEqual(recipe);
    await modules[1].repository.saveRecipe(recipe, { expected: { ...recipe, description: 'from window 2' } });
  });
});

// A page that reads again after a move draws no form until it has its version, and the form's words must still hold a
// newer build back (261229-cel's trial lost them there).
describe('a typed Rename that goes along holds while its page reads', () => {
  async function movedWithReadHeld(answer) {
    const win = await openWindow(1, VERSION);
    await press(win, 'Rename');
    await type(win, 'Recipe name', 'typed in Rename');
    const real = modules[0].repository.getVersion;
    let go;
    const gate = new Promise((resolve) => {
      go = resolve;
    });
    vi.spyOn(modules[0].repository, 'getVersion').mockImplementationOnce(async (...args) => {
      await gate;
      return answer ? answer() : real(...args);
    });
    await act(async () => win.go('/notebook/coconut/coconut-v1'));
    expect(field(win, 'Recipe name')).toBeNull();
    return { win, go };
  }

  it('the page holds at every turn until the form is drawn, and lets go on Cancel there', async () => {
    const { win, go } = await movedWithReadHeld();
    const { updateHeldLine } = modules[0];
    const seen = [updateHeldLine()];
    await act(async () => go());
    await settle(() => {
      seen.push(updateHeldLine());
      return field(win, 'Recipe name') !== null;
    });
    await settle(() => false, 5);
    seen.push(updateHeldLine());
    expect(seen).not.toContain(null);
    expect(field(win, 'Recipe name').value).toBe('typed in Rename');
    await act(async () => [...win.container.querySelectorAll('.notebook-recipe__form button')].find((entry) => entry.textContent.trim() === 'Cancel').click());
    expect(updateHeldLine()).toBeNull();
  });

  it('guard: a read that fails leaves no form and holds nothing', async () => {
    const { win, go } = await movedWithReadHeld(() => {
      throw new Error('store down');
    });
    await act(async () => go());
    await settle(() => win.container.textContent.includes(LOAD_ERROR));
    expect(win.container.textContent).toContain(LOAD_ERROR);
    expect(modules[0].updateHeldLine()).toBeNull();
  });
});

describe('a page left while a Save is out', () => {
  const heldCall = (method) => {
    const real = modules[0].repository[method];
    let go;
    const gate = new Promise((resolve) => {
      go = resolve;
    });
    vi.spyOn(modules[0].repository, method).mockImplementationOnce(async (...args) => {
      await gate;
      return real(...args);
    });
    return () => go();
  };
  it.each([
    ['Record another', 'At the machine', 'Save batch', 'saveBatch', VERSION],
    ['Correct', 'At the machine', 'Save batch', 'saveBatch', X],
    ['Next version', 'Version name', 'Save as new version', 'createVersion', VERSION],
    ['Next version', 'Version name', 'Save over this version', 'saveVersion', EDITABLE],
  ])('%s, %s typed, %s: the version is not free until the save and its delete have ended, so window 2 loses nothing', async (words, label, save, method, path) => {
    const win = await openWindow(1, path);
    await pressAndOpen(win, words);
    await type(win, label, 'saved slowly');
    await dateIt(win);
    await settle(() => false, 60);
    const end = heldCall(method);
    await press(win, save);
    await act(async () => win.go('/notebook/coconut/coconut-v1'));
    const second = await openWindow(2, path);
    await press(second, 'Next version');
    await settle(() => noticeOf(second) !== '');
    expect(noticeOf(second)).toBe(elsewhere('opening Next version'));
    const real = modules[0].repository.deleteDraft;
    vi.spyOn(modules[0].repository, 'deleteDraft').mockImplementationOnce(async (...args) => {
      await new Promise((resolve) => setTimeout(resolve, 80));
      return real(...args);
    });
    end();
    await settle(() => false, 6);
    expect(await heldNow()).toHaveLength(1);
    await settle(() => false, 20);
    expect(await heldNow()).toEqual([]);
    await pressAndOpen(second, 'Next version');
    await type(second, 'Why', 'window 2 words');
    await settle(() => false, 60);
    expect((await draftNow(path === EDITABLE ? 'editable-v1' : 'coconut-v2')).payload.reason).toBe('window 2 words');
    if (method === 'createVersion') await database(['versions'], (tx) => {
      tx.objectStore('versions').getAll().onsuccess = (event) => {
        for (const version of event.target.result) if (version.versionLabel === 'saved slowly') tx.objectStore('versions').delete(version.id);
      };
    });
  });
});

describe('Edit pressed on the version\'s page is refused in place', () => {
  it.each([
    ['Edit', 'planE', null, NO_EDIT],
    ['Edit', 'edit', null, NO_EDIT],
    ['Resume editing', 'edit', 'window 2 words', HERE],
  ])('%s, with %s open in window 2 (%s): focus stays on the button, no address is entered, and it says "%s"', async (words, kind, typed, notice) => {
    if (typed) await keep('edit', 'kept before');
    const win = await openWindow(1, EDITABLE);
    const second = typed ? await openWindow(2, `${EDITABLE}/edit`) : await penIn2(kind);
    await settle(() => penOpen(second));
    const button = buttonOf(win, words);
    const paths = [];
    const watch = setInterval(() => paths.push(win.path), 1);
    await press(win, words);
    await settle(() => noticeOf(win) !== '');
    clearInterval(watch);
    expect(noticeOf(win)).toBe(notice);
    expect([...new Set(paths)]).toEqual([EDITABLE]);
    expect(document.activeElement === button).toBe(true);
    expect(button.isConnected).toBe(true);
    await act(async () => win.go(-1));
    expect(win.path).toBe(EDITABLE);
  });

  it('guard: a version that can no longer be edited stays on its page, and Edit goes', async () => {
    const win = await openWindow(1, EDITABLE);
    const { repository } = modules[1];
    const batch = await repository.getBatch('coconut-v2-batch-01');
    await repository.saveBatch({ ...batch, id: 'late', versionId: 'editable-v1' });
    await press(win, 'Edit');
    await settle(() => buttonOf(win, 'Edit') === null);
    expect(buttonOf(win, 'Edit')).toBeNull();
    expect(win.path).toBe(EDITABLE);
    expect(await heldNow()).toEqual([]);
  });
});

describe('Edit keeps the same one draft and is held by the same rule', () => {
  it.each([
    ['Next version', other('Edit', 'opening Next version')],
    ['Record batch', other('Edit', 'recording a batch')],
  ])('an edit kept, %s pressed: the Edit page opens with its words and says "%s"', async (words, notice) => {
    const win = await openWindow(1, EDITABLE);
    await keep('edit', 'kept words');
    await press(win, words);
    await settle(() => win.path === `${EDITABLE}/edit` && field(win, 'Version name') !== null);
    await settle(() => noticeOf(win) !== '');
    expect(win.path).toBe(`${EDITABLE}/edit`);
    expect(field(win, 'Version name').value).toBe('kept words');
    expect(win.notices.filter(Boolean)).toEqual([notice]);
    expect(win.state).toBeNull();
    expect((await draftNow('editable-v1')).kind).toBe('edit');
  });

  it.each([null, 'window 2 words'])('an Edit open in window 2 (%s): a press here gives the notice, and a second Edit goes to the page for reading', async (typed) => {
    const win = await openWindow(1, EDITABLE);
    const second = await penIn2('edit', typed);
    await settle(() => false, 60);
    const row = await draftNow('editable-v1');
    await press(win, 'Next version');
    await settle(() => noticeOf(win) !== '');
    expect(noticeOf(win)).toBe(elsewhere('opening Next version'));
    expect(penOpen(win)).toBe(false);
    await close(win);
    const again = await openWindow(1, `${EDITABLE}/edit`);
    await settle(() => noticeOf(again));
    expect(again.path).toBe(EDITABLE);
    expect(penOpen(again)).toBe(false);
    expect(again.notices.filter(Boolean)).toEqual([typed ? HERE : NO_EDIT]);
    expect(await draftNow('editable-v1')).toEqual(row);
    await press(second, 'Cancel');
    await settle(() => second.path === EDITABLE);
    await press(again, typed ? 'Resume editing' : 'Edit');
    await settle(() => again.path === `${EDITABLE}/edit` && field(again, 'Version name') !== null);
    expect(penOpen(again)).toBe(true);
  });

  it.each([null, 'window 2 words'])('a pen open in window 2 (%s), Edit pressed here: no editor opens, and it says "... before opening Edit."', async (typed) => {
    // Window 1 stands on the version before window 2 types, so it still draws Edit: a page does not follow the store.
    const win = await openWindow(1, EDITABLE);
    const second = await openWindow(2, EDITABLE);
    await pressAndOpen(second, 'Next version');
    if (typed) await type(second, 'Why', typed);
    await settle(() => false, 60);
    const row = await draftNow('editable-v1');
    await press(win, 'Edit');
    await settle(() => noticeOf(win) !== '' && noticeOf(win) !== null);
    await settle(() => false, 10);
    expect(win.path).toBe(EDITABLE);
    expect(penOpen(win)).toBe(false);
    expect(win.notices.filter(Boolean)).toEqual([NO_EDIT]);
    expect(win.state).toBeNull();
    expect(await draftNow('editable-v1')).toEqual(row);
  });

  it('guard: an edit kept and open in window 2, Resume editing pressed here: the board\'s sentence stays', async () => {
    await penIn2('edit', 'window 2 words');
    await settle(() => false, 60);
    const row = await draftNow('editable-v1');
    const win = await openWindow(1, EDITABLE);
    await press(win, 'Resume editing');
    await settle(() => noticeOf(win) !== '' && noticeOf(win) !== null);
    await settle(() => false, 10);
    expect(win.path).toBe(EDITABLE);
    expect(win.notices.filter(Boolean)).toEqual([HERE]);
    expect(await draftNow('editable-v1')).toEqual(row);
  });

  it('a refused Edit whose look at the draft fails says "... before opening Edit.", and writes and deletes nothing', async () => {
    await penIn2('edit', 'window 2 words');
    await settle(() => false, 60);
    const row = await draftNow('editable-v1');
    const win = await openWindow(1, EDITABLE);
    const saves = vi.spyOn(modules[0].repository, 'saveDraft');
    const deletes = vi.spyOn(modules[0].repository, 'deleteDraft');
    vi.spyOn(modules[0].repository, 'getDraft').mockRejectedValueOnce(new Error('made to fail'));
    await press(win, 'Resume editing');
    await settle(() => noticeOf(win) !== '' && noticeOf(win) !== null);
    await settle(() => false, 10);
    expect(win.path).toBe(EDITABLE);
    expect(win.notices.filter(Boolean)).toEqual([NO_EDIT]);
    expect([saves.mock.calls.length, deletes.mock.calls.length]).toEqual([0, 0]);
    expect(await draftNow('editable-v1')).toEqual(row);
  });

  it('the other tab lets go while the refused Edit page is looking: nothing opens, nothing is said and nothing is held', async () => {
    const second = await penIn2('edit');
    const real = modules[0].repository.getDraft;
    let go;
    const gate = new Promise((resolve) => {
      go = resolve;
    });
    const looks = vi.spyOn(modules[0].repository, 'getDraft').mockImplementationOnce(async (id) => {
      const found = await real(id);
      await gate;
      return found;
    });
    // The address itself: on the version's page the button is refused in place.
    const win = await openWindow(1, `${EDITABLE}/edit`);
    await settle(() => looks.mock.calls.length > 0);
    expect(win.path).toBe(`${EDITABLE}/edit`);
    await press(second, 'Cancel');
    await settle(() => !penOpen(second));
    await settle(() => false, 5);
    go();
    await settle(() => win.path === EDITABLE);
    await settle(() => false, 30);
    expect(win.path).toBe(EDITABLE);
    expect(penOpen(win)).toBe(false);
    expect(win.state).toBeNull();
    expect(win.notices.filter(Boolean)).toEqual([]);
    expect(await heldNow()).toEqual([]);
  });

  // What the version's page is handed once the other tab has let go: the ask a refused Edit carries.
  const ASKED = { state: { asked: { act: 'edit' } } };

  it('guard: the page arrives from a refused Edit with the other tab gone and nothing kept: no pen, no words, nothing held', async () => {
    const win = await openWindow(1, EDITABLE, ASKED);
    await settle(() => false, 30);
    expect(win.path).toBe(EDITABLE);
    expect(penOpen(win)).toBe(false);
    expect(win.state).toBeNull();
    expect(win.notices.filter(Boolean)).toEqual([]);
    expect(await heldNow()).toEqual([]);
  });

  it('the page arrives from a refused Edit with the other tab gone and a pen\'s words kept: they open with "Draft kept. Cancel discards it."', async () => {
    await keep('planE', 'window 2 words');
    const win = await openWindow(1, EDITABLE, ASKED);
    await settle(() => penOpen(win));
    expect(field(win, 'Why').value).toBe('window 2 words');
    expect(win.notices.filter(Boolean)).toEqual([KEPT]);
  });

  it('the page arrives from a refused Edit with the other tab gone and an edit kept: it does not send the maker back to Edit', async () => {
    await keep('edit', 'window 2 words');
    const row = await draftNow('editable-v1');
    const win = await openWindow(1, EDITABLE, ASKED);
    await settle(() => false, 30);
    expect(win.path).toBe(EDITABLE);
    expect(penOpen(win)).toBe(false);
    expect(win.notices.filter(Boolean)).toEqual([]);
    expect(await heldNow()).toEqual([]);
    expect(await draftNow('editable-v1')).toEqual(row);
  });

  it('guard: Edit pressed on an old page over a kept Next version, no tab open: the words open as the page itself opens them', async () => {
    const win = await openWindow(1, EDITABLE);
    await keep('planE', 'kept words');
    await press(win, 'Edit');
    await settle(() => win.path === EDITABLE && field(win, 'Why') !== null);
    await settle(() => false, 10);
    expect(field(win, 'Why').value).toBe('kept words');
    expect(win.notices.filter(Boolean)).toEqual([KEPT]);
  });
});

// Quick 261226-tio (bug-edit-drops-typed-rename): the Edit page draws no Rename form, so a press that would go there
// with words typed in Rename stays, and says so.
describe('words typed in Rename keep the page from the Edit page', () => {
  const held = (act_) => `Save or cancel your changes to Editable before ${act_}.`;
  async function typeName(win) {
    await press(win, 'Rename');
    await type(win, 'Recipe name', 'typed in Rename');
    await settle(() => false, 10);
  }
  async function refused(win, notice) {
    await settle(() => Boolean(noticeOf(win)));
    await settle(() => false, 10);
    expect(win.path).toBe(EDITABLE);
    expect(win.notices.filter(Boolean).at(-1)).toBe(notice);
    expect(field(win, 'Recipe name')?.value).toBe('typed in Rename');
    expect(document.activeElement).not.toBe(document.body);
    expect(await heldNow()).toEqual([]);
  }

  it('Edit pressed: the address and the typed name stay, the sentence is the only notice; after Cancel, Edit opens', async () => {
    const win = await openWindow(1, EDITABLE);
    await typeName(win);
    await press(win, 'Edit');
    await refused(win, held('opening Edit'));
    expect(win.notices.filter(Boolean)).toEqual([held('opening Edit')]);
    await press(win, 'Cancel');
    await press(win, 'Edit');
    await settle(() => win.path === `${EDITABLE}/edit`);
    expect(win.path).toBe(`${EDITABLE}/edit`);
  });

  it('the same with an edit kept and Resume editing', async () => {
    await keep('edit', 'kept words');
    const win = await openWindow(1, EDITABLE);
    await typeName(win);
    await press(win, 'Resume editing');
    await refused(win, held('opening Edit'));
    expect((await draftNow('editable-v1')).kind).toBe('edit');
    await press(win, 'Cancel');
    await press(win, 'Resume editing');
    await settle(() => win.path === `${EDITABLE}/edit` && field(win, 'Version name') !== null);
    expect(field(win, 'Version name').value).toBe('kept words');
  });

  it.each([
    ['Next version', 'opening Next version'],
    ['Record batch', 'recording a batch'],
  ])('an edit kept by another window after the typing: %s stays, with its own sentence', async (words, act_) => {
    const win = await openWindow(1, EDITABLE);
    await typeName(win);
    await keep('edit', 'kept words');
    await press(win, words);
    await refused(win, held(act_));
    expect((await draftNow('editable-v1')).payload.versionLabel).toBe('kept words');
  });

  // 261227-1vp: a refusal can find the focus on nothing, as after Use it here; the form that holds the page takes it.
  const EDITS = [
    ['Edit', null],
    ['Resume editing', 'edit'],
  ];
  it.each(EDITS)('%s refused with the focus on nothing: the name field takes it', async (words, kept) => {
    if (kept) await keep(kept, 'kept words');
    const win = await openWindow(1, EDITABLE);
    await typeName(win);
    buttonOf(win, words).focus();
    await act(async () => {
      clickNow(win, words);
      document.activeElement.blur();
    });
    await refused(win, held('opening Edit'));
    expect(document.activeElement).toBe(field(win, 'Recipe name'));
  });

  it.each(EDITS)('guard: %s refused with the focus on the pressed button: it stays there', async (words, kept) => {
    if (kept) await keep(kept, 'kept words');
    const win = await openWindow(1, EDITABLE);
    await typeName(win);
    await press(win, words);
    await refused(win, held('opening Edit'));
    expect(document.activeElement).toBe(buttonOf(win, words));
  });

  it('guard: Rename open with nothing changed, Edit goes to its page', async () => {
    const win = await openWindow(1, EDITABLE);
    await press(win, 'Rename');
    await press(win, 'Edit');
    await settle(() => win.path === `${EDITABLE}/edit`);
    expect(win.path).toBe(`${EDITABLE}/edit`);
  });
});

describe('a Rename form that was closed stays closed', () => {
  it('after a form that went along is cancelled, a page read that fails and one that works bring no Rename form back', async () => {
    const ends = [{ onmessage: null }, { onmessage: null }];
    ends.forEach((end, i) => {
      end.postMessage = (data) => queueMicrotask(() => ends[1 - i].onmessage?.({ data: structuredClone(data) }));
    });
    const [one, two] = [modules[0].repository, modules[1].repository];
    one.connectOtherTabs(ends[0]);
    two.connectOtherTabs(ends[1]);
    try {
      const win = await openWindow(1, VERSION);
      await press(win, 'Rename');
      await type(win, 'Recipe name', 'typed in Rename');
      await press(win, 'Record another');
      await settle(() => field(win, 'At the machine') !== null);
      await dateIt(win);
      await press(win, 'Save batch');
      await settle(() => win.path !== VERSION);
      await settle(() => false, 10);
      expect(field(win, 'Recipe name').value).toBe('typed in Rename');
      await press(win, 'Cancel');
      expect(field(win, 'Recipe name')).toBeNull();
      await settle(() => false, 10);

      vi.spyOn(one, 'getAllBatches').mockRejectedValueOnce(new Error('the read failed'));
      await keep('planE', 'kept words');
      await settle(() => win.container.textContent.includes(LOAD_ERROR));
      expect(win.container.textContent).toContain(LOAD_ERROR);
      await two.saveDraft(await two.getDraft('editable-v1'));
      await settle(() => win.container.querySelector('.notebook-recipe__name') !== null || field(win, 'Recipe name') !== null);
      await settle(() => false, 10);
      expect(win.container.querySelector('.notebook-recipe')).not.toBeNull();
      expect(field(win, 'Recipe name')).toBeNull();
    } finally {
      for (const repository of [one, two]) repository.connectOtherTabs({ postMessage() {} });
    }
  });
});
