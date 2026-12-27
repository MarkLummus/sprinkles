// @vitest-environment jsdom
//
// 261224-gjd (TR_Draft, approved by Mark 2026-12-24): a kept pen draft is never deleted by the app. One that no longer
// fits is read on its version's page, refuses every form there, and ends only by Discard. Two windows of one device:
// each has its own copy of every app module (its own claims, its own drafts writer, its own store connection) over the
// one fake database. A kept Edit ends by the same rules (261224-r76), and the browser's Web Locks are Node's own, shared by both. Titles beginning "guard:" name what
// has to stay as it is.
//
// repository.js opens its connection when its module loads, so the fake must exist first.
import { fittingDraft } from '../../tests/kept-drafts.js';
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
const ELSE = 'editable-v1';
const KEPT = 'Draft kept. Cancel discards it.';
const DISCARDED = 'Draft discarded.';
const LOAD_ERROR = 'Couldn’t open your recipes. Try reloading.';
const elsewhere = (act_) => `This version is open in another tab. Save or cancel it there before ${act_}.`;
const HERE = elsewhere('opening the draft here');
const DISCARD_HERE = elsewhere('discarding the draft here');
const NOT_DISCARDED = 'Couldn’t discard the draft. Try again.';
const GONE = 'This draft is already gone.';
const SWAPPED = 'A different draft is shown now.';
const READ_IT = 'This is a different draft. Read it, then press Discard again.';
const DISCARD_FIRST = (kind, act_) => `${kind} draft kept. Discard it before ${act_}.`;
const CHANGED = 'This version has changed. Save as new version instead.';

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
    CatalogProvider: (await import('./CatalogContext.jsx')).CatalogProvider,
    DeviceStateContext: (await import('./deviceStateContext.js')).DeviceStateContext,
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
    versions: [await repository.getVersion('coconut-v2'), { ...version, id: ELSE, recipeId: 'editable', sheetCode: 'ZZZZ-2222' }],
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
  const { RecipePageForRoute, EditRoute, CatalogProvider, DeviceStateContext, catalog, repository } = modules[n - 1];
  const told = new Set();
  const device = { behind: false, waiting: 0, known: false, sync: null, run: null, subscribeOtherTabs: (listener) => { told.add(listener); return () => told.delete(listener); } };
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const win = { container, root, repository, notices: [], paths: [], path: null, state: null, go: null, tell: () => act(async () => { for (const l of [...told]) l({ recipeIds: null }); }) };
  function Where() {
    const location = useLocation();
    if (win.paths.at(-1) !== location.pathname) win.paths.push(location.pathname);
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
    <DeviceStateContext.Provider value={device}><CatalogProvider initialCatalog={catalog}>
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
    </CatalogProvider></DeviceStateContext.Provider>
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

const buttonOf = (win, words) => [...win.container.querySelectorAll('button')].find((button) => button.textContent.trim() === words) ?? null;
const field = (win, label) => win.container.querySelector(`textarea[aria-label="${label}"]`);
const block = (win) => win.container.querySelector('.notebook-kept-draft');
const said = (win) => win.container.querySelector('p.visually-hidden[role="status"]')?.textContent ?? null;
const penOpen = (win) => win.container.querySelector('.notebook-ceremony, .pen-foot, input[type="date"]') !== null || buttonOf(win, 'Add tasting') !== null;
const formOpen = (win) => ['Why', 'At the machine', 'How did it turn out?'].some((label) => field(win, label) !== null);
const draftNow = (id = 'coconut-v2') => modules[0].repository.getDraft(id);
const repo2 = () => modules[1].repository;
// Past the version's pen, as an Import's write does.
const put = (store, row) => database([store], (tx) => tx.objectStore(store).put(row));
const drop = (store, id) => database([store], (tx) => tx.objectStore(store).delete(id));
const without = (version, id = version.rows.at(-1).id) => ({ ...version, rows: version.rows.filter((row) => row.id !== id), method: version.method.map((step) => ({ ...step, uses: step.uses?.filter((u) => u !== id) })) });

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
// The next lock asked for waits until `release` is called.
function gateNextClaim() {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const real = nodeLocks.request.bind(nodeLocks);
  const spy = vi.spyOn(nodeLocks, 'request').mockImplementationOnce(async (...args) => {
    await gate;
    return real(...args);
  });
  return { release, restore: () => spy.mockRestore() };
}

// The pens of a version: the address, the button and the field typed in.
const PENS = {
  plan: { path: VERSION, words: 'Next version', label: 'Why' },
  record: { path: VERSION, words: 'Record another', label: 'At the machine' },
  correct: { path: X, words: 'Correct', label: 'At the machine' },
  planE: { path: EDITABLE, words: 'Next version', label: 'Why' },
};
// Words typed through the page in window 2, and window 2 closed.
async function keep(kind, words) {
  const { path, words: button, label } = PENS[kind];
  const win = await openWindow(2, path);
  await pressAndOpen(win, button);
  await settle(() => field(win, label) !== null);
  await type(win, label, words);
  await close(win);
  await settle(() => false, 4);
}

const WORDS = 'kept words';
// A kept draft of each kind, written as the page writes it. `older` leaves typedOn out, as the live build does.
const KINDS = {
  plan: { word: 'Next version', version: 0, path: VERSION, type: (p) => { p.reason = WORDS; } },
  record: { word: 'Batch', version: 0, path: VERSION, type: (p) => { p.atTheMachine = WORDS; } },
  correct: { word: 'Batch', version: 0, batch: 1, path: Y, type: (p) => { p.atTheMachine = WORDS; } },
  tasting: { word: 'Tasting', version: 0, batch: 1, path: Y, type: (p) => { p.tastingOpen = true; p.note = WORDS; } },
};
function keptRecord(kind, { older = false, change = () => {}, onEditable = false } = {}) {
  const { batch, type: typeInto } = KINDS[kind];
  const version = records.versions[onEditable ? 1 : 0];
  const amended = batch === undefined ? null : records.batches[batch];
  const base = fittingDraft(amended ? 'amend' : kind, version, amended);
  const out = structuredClone(base);
  typeInto(out.payload);
  if (kind === 'tasting') out.amendOpener = 'record-a-tasting';
  if (!older) out.typedOn = structuredClone(version);
  change(out);
  return out;
}

const rowId = (at = 0) => records.versions[0].rows[at].id;
const amounts = (p) => { p.asMade = { [rowId()]: ['12'] }; };
// What makes a kept draft stop fitting: the draft as it is kept, and the change made to the store afterwards.
const CAUSES = {
  plan: {
    'a row lost': { then: () => put('versions', without(records.versions[0])) },
    'a damaged payload': { change: (r) => { r.payload.versionLabel = 7; } },
  },
  record: {
    'a row lost': { change: (r) => amounts(r.payload), then: () => put('versions', without(records.versions[0], rowId())) },
    'a problem no longer known': { change: (r) => { r.payload.tastingOpen = true; r.payload.defects = ['Zing']; } },
    'a damaged payload': { change: (r) => { r.payload.marks = 'x'; } },
    'a later build\'s field': { change: (r) => { r.payload.later = 'from a later build'; } },
  },
  correct: {
    'a row lost': { change: (r) => amounts(r.payload), then: () => put('versions', without(records.versions[0], rowId())) },
    'a problem no longer known': { change: (r) => { r.payload.defects = ['Zing']; } },
    'the batch gone': { then: () => drop('batches', records.batches[1].id), path: VERSION },
    'a damaged payload': { change: (r) => { r.payload.asMade = 5; } },
    'a later build\'s field': { change: (r) => { r.payload.later = 'from a later build'; } },
  },
};
CAUSES.tasting = CAUSES.correct;

const causeCases = Object.entries(CAUSES).flatMap(([kind, causes]) => Object.keys(causes).map((cause) => [kind, cause]));

describe('a kept draft that no longer fits is read on its page and is not deleted', () => {
  it.each(causeCases)('%s, %s: kept through opening, a reload and a press', async (kind, cause) => {
    const { change = () => {}, then = async () => {}, path = KINDS[kind].path } = CAUSES[kind][cause];
    const row = keptRecord(kind, { change });
    await put('drafts', row);
    await then();
    const deleted = vi.spyOn(modules[0].repository, 'deleteDraft');
    for (const round of ['opening', 'reload']) {
      const win = await openWindow(1, path);
      expect(block(win), round).not.toBeNull();
      expect(block(win).querySelector('.sc-lead').textContent).toBe(`${KINDS[kind].word} draft no longer fits`);
      expect(block(win).querySelector('.sc-body').textContent).toBe(
        `It can’t be opened on this ${kind === 'plan' || kind === 'record' ? 'version' : 'batch'} any more. Your words stay here until you discard them.`,
      );
      expect(block(win).textContent).toContain(WORDS);
      expect(block(win).querySelector('button').textContent).toBe('Discard');
      expect(said(win)).toBe(`${KINDS[kind].word} draft no longer fits`);
      expect(formOpen(win)).toBe(false);
      expect(win.notices.filter(Boolean)).toEqual([]);
      // The block stands under the recipe's head and above the Sheet.
      expect(block(win).previousElementSibling.previousElementSibling.tagName).toBe('HEADER');
      expect(block(win).nextElementSibling.className).toBe('notebook-body');
      await press(win, 'Next version');
      await settle(() => win.notices.at(-1) === DISCARD_FIRST(KINDS[kind].word, 'opening Next version'));
      expect(win.notices.at(-1)).toBe(DISCARD_FIRST(KINDS[kind].word, 'opening Next version'));
      expect(formOpen(win)).toBe(false);
      expect(await draftNow()).toEqual(row);
      await close(win);
    }
    expect(deleted).not.toHaveBeenCalled();
  });

  it.each(Object.keys(KINDS))('%s kept without typedOn: kept and shown the same, and gets none', async (kind) => {
    const { change = () => {}, then = async () => {} } = CAUSES[kind][Object.keys(CAUSES[kind])[0]];
    const row = keptRecord(kind, { older: true, change });
    await put('drafts', row);
    await then();
    const win = await openWindow(1, KINDS[kind].path);
    expect(block(win).textContent).toContain(WORDS);
    await press(win, 'Next version');
    await settle(() => win.notices.length > 0);
    expect(await draftNow()).toEqual(row);
    expect('typedOn' in (await draftNow())).toBe(false);
  });

  it.each(Object.keys(KINDS))('guard: a fitting %s draft kept without typedOn opens, and gets none', async (kind) => {
    const row = keptRecord(kind, { older: true });
    await put('drafts', row);
    const win = await openWindow(1, KINDS[kind].path);
    await settle(() => formOpen(win));
    expect(block(win)).toBeNull();
    expect(said(win)).toBe('');
    await settle(() => false, 60);
    expect('typedOn' in (await draftNow())).toBe(false);
  });
});

const ACTS = {
  next: { words: 'Next version', phrase: 'opening Next version' },
  batch: { words: 'Record another', phrase: 'recording a batch' },
  correct: { words: 'Correct', phrase: 'correcting a batch' },
  tasting: { phrase: 'recording a tasting' },
};
const actCases = Object.keys(KINDS).flatMap((kind) => Object.keys(ACTS).map((act_) => [act_, kind]));

describe('every form on that version opens nothing and says why', () => {
  async function arrive(kind) {
    const { change = () => {}, then = async () => {} } = CAUSES[kind][Object.keys(CAUSES[kind])[0]];
    const row = keptRecord(kind, { change });
    await put('drafts', row);
    await then();
    const win = await openWindow(1, KINDS[kind].path);
    expect(block(win)).not.toBeNull();
    return { win, row };
  }

  it.each(actCases)('%s against a kept %s draft', async (act_, kind) => {
    const { win, row } = await arrive(kind);
    const wanted = DISCARD_FIRST(KINDS[kind].word, ACTS[act_].phrase);
    // Record tasting has no button from 724 up: it is asked for as Home asks, on the untasted batch's address.
    if (act_ === 'tasting') await act(async () => win.go(Y, { state: { startTasting: true }, replace: win.path === Y }));
    else await press(win, ACTS[act_].words);
    await settle(() => win.notices.at(-1) === wanted);
    expect(win.notices.at(-1)).toBe(wanted);
    expect(formOpen(win)).toBe(false);
    expect(block(win)).not.toBeNull();
    if (act_ !== 'tasting') expect(document.activeElement.textContent.trim()).toBe(ACTS[act_].words);
    await settle(() => false, 60);
    expect(await draftNow()).toEqual(row);
  });

  it.each(['plan', 'record', 'correct', 'tasting'])('Edit is drawn and refused against a kept %s draft', async (kind) => {
    const row = keptRecord(kind === 'correct' || kind === 'tasting' ? 'record' : kind, { onEditable: true, change: (r) => { if (kind === 'plan') r.payload.versionLabel = 7; else r.payload.later = 'x'; } });
    if (kind === 'correct' || kind === 'tasting') {
      // A correction whose batch is gone stands on the version's page.
      Object.assign(row, { kind: 'amend', amendingBatchId: 'gone', amendBaseline: structuredClone(row.payload), amendOpener: kind === 'tasting' ? 'record-a-tasting' : 'correct' });
    }
    await put('drafts', row);
    const win = await openWindow(1, EDITABLE);
    expect(block(win)).not.toBeNull();
    await press(win, 'Edit');
    await settle(() => win.notices.length > 0);
    expect(win.notices.at(-1)).toBe(DISCARD_FIRST(KINDS[kind].word, 'opening Edit'));
    expect(win.path).toBe(EDITABLE);
    expect(document.activeElement.textContent.trim()).toBe('Edit');
    expect(await draftNow(ELSE)).toEqual(row);
  });

  it('on the phone, Record tasting against a kept tasting', async () => {
    const row = keptRecord('tasting', { change: (r) => { r.payload.defects = ['Zing']; } });
    await put('drafts', row);
    const win = await openWindow(1, Y, { width: 393 });
    expect(block(win).textContent).toContain(WORDS);
    await press(win, 'Record tasting');
    await settle(() => win.notices.length > 0);
    expect(win.notices.at(-1)).toBe(DISCARD_FIRST('Tasting', 'recording a tasting'));
    expect(document.activeElement.textContent.trim()).toBe('Record tasting');
    expect(await draftNow()).toEqual(row);
  });

  it('a press that finds it: the page was open all along, so the block appears and the press is answered', async () => {
    const win = await openWindow(1, VERSION);
    expect(block(win)).toBeNull();
    const row = keptRecord('record', { change: (r) => { r.payload.later = 'x'; } });
    await put('drafts', row);
    await press(win, 'Next version');
    await settle(() => win.notices.at(-1) === DISCARD_FIRST('Batch', 'opening Next version'));
    expect(win.notices.at(-1)).toBe(DISCARD_FIRST('Batch', 'opening Next version'));
    expect(block(win).textContent).toContain(WORDS);
    expect(await draftNow()).toEqual(row);
  });

  it('a kept correction on another batch\'s page: the page moves to that batch, where the block stands', async () => {
    await put('drafts', keptRecord('correct', { change: (r) => { r.payload.later = 'x'; } }));
    const win = await openWindow(1, X);
    await settle(() => win.path === Y && block(win) !== null);
    expect(win.path).toBe(Y);
    expect(block(win).textContent).toContain(WORDS);
  });

  it('Home\'s Next version is not stopped by a draft on another version that no longer fits', async () => {
    const [first] = await repo2().listVersions().then((all) => all.filter((v) => v.id === 'coconut-v1'));
    const other = fittingDraft('plan', first);
    other.payload.rows = {};
    await put('drafts', other);
    const win = await openWindow(1, VERSION, { state: { startNextVersion: true } });
    await settle(() => field(win, 'Why') !== null);
    expect(field(win, 'Why')).not.toBeNull();
    expect(await draftNow('coconut-v1')).toEqual(other);
  });
});

describe('a draft that fits again is opened, never kept with nothing on the page to say so', () => {
  it.each([['plan', 1280], ['plan', 393], ['record', 1280], ['correct', 1280]])('%s at %i', async (kind, width) => {
    const editable = kind === 'plan';
    const id = editable ? ELSE : 'coconut-v2';
    const path = editable ? EDITABLE : PENS[kind].path;
    const pen = editable ? 'planE' : kind;
    await keep(pen, WORDS);
    const row = await draftNow(id);
    expect(row.typedOn.id).toBe(id);
    const version = await repo2().getVersion(id);
    const batch = await repo2().getBatch('coconut-v2-batch-01');
    if (kind === 'record') await put('drafts', { ...row, payload: { ...row.payload, asMade: { [rowId(2)]: ['1'] } } });
    if (kind === 'correct') await drop('batches', batch.id);
    else await put('versions', without(version, kind === 'record' ? rowId(2) : undefined));
    const win = await openWindow(1, kind === 'correct' ? VERSION : path, { width });
    expect(block(win)).not.toBeNull();
    expect(block(win).textContent).toContain(WORDS);
    expect(win.notices.filter(Boolean)).toEqual([]);
    // Read again and still a misfit.
    await win.tell();
    await settle(() => false, 10);
    expect(block(win)).not.toBeNull();
    // The right one comes back.
    if (kind === 'correct') await put('batches', batch);
    else await put('versions', version);
    let gap = 0;
    const seen = new MutationObserver(() => {
      if (!block(win) && field(win, PENS[pen].label) === null && !/Finish it in a wider/.test(win.container.textContent)) gap += 1;
    });
    seen.observe(win.container, { childList: true, subtree: true });
    await win.tell();
    await settle(() => !block(win));
    await settle(() => false, 10);
    seen.disconnect();
    expect(block(win)).toBeNull();
    if (width === 393) expect(win.container.querySelector('.notebook-version__draft').textContent).toMatch(/Finish it in a wider window/);
    else {
      expect(field(win, PENS[pen].label).value).toBe(WORDS);
      expect(win.notices.filter(Boolean)).toEqual([KEPT]);
    }
    if (kind === 'correct') expect(win.path).toBe(X);
    else expect(gap).toBe(0);
    const kept = (await draftNow(id)).payload;
    expect(kept.reason ?? kept.atTheMachine).toBe(WORDS);
  });

  // 17.1-02 (finding 2 of 261224-gjd): nobody pressed, so nothing is said, however often window 2's typing reads this
  // page again. The two windows are joined as two tabs are.
  it('a pen open in window 2 on the draft that fits again: the block goes, nothing is said and no form opens here, while window 2 types on', async () => {
    await keep('planE', WORDS);
    const version = await repo2().getVersion(ELSE);
    await put('versions', without(version));
    const win = await openWindow(1, EDITABLE);
    expect(block(win)).not.toBeNull();
    await put('versions', version);
    const second = await openWindow(2, EDITABLE);
    await settle(() => field(second, 'Why') !== null);
    const [one, two] = [win.repository, second.repository];
    const ends = [{ onmessage: null }, { onmessage: null }];
    ends.forEach((end, i) => {
      end.postMessage = (data) => queueMicrotask(() => ends[1 - i].onmessage?.({ data: structuredClone(data) }));
    });
    one.connectOtherTabs(ends[0]);
    two.connectOtherTabs(ends[1]);
    const looked = vi.spyOn(one, 'getDraft');
    try {
      await win.tell();
      await settle(() => false, 10);
      for (const words of ['typed on', 'typed on, after a pause']) {
        const before = looked.mock.calls.length;
        await type(second, 'Why', words);
        // 250 ms to the draft's write and 300 ms to the page hearing of it, in turns of 5 ms.
        await settle(() => false, 160);
        expect(looked.mock.calls.length, words).toBeGreaterThan(before);
      }
      expect((await draftNow(ELSE)).payload.reason).toBe('typed on, after a pause');
      expect(win.notices.filter(Boolean)).toEqual([]);
      expect(block(win)).toBeNull();
      expect(formOpen(win)).toBe(false);
    } finally {
      for (const repository of [one, two]) repository.connectOtherTabs({ postMessage() {} });
    }
  });

  it('a Correct whose batch is back while the draft still does not fit goes to the batch page, with the block there', async () => {
    await keep('correct', WORDS);
    const row = await draftNow();
    const batch = await repo2().getBatch('coconut-v2-batch-01');
    await put('drafts', { ...row, payload: { ...row.payload, asMade: { gone: ['1'] } } });
    await drop('batches', batch.id);
    const win = await openWindow(1, VERSION);
    expect(block(win)).not.toBeNull();
    await put('batches', batch);
    await win.tell();
    await settle(() => win.path === X && block(win) !== null);
    expect(win.path).toBe(X);
    expect(block(win).textContent).toContain(WORDS);
  });

  it('StrictMode: one block, and one opening when it fits again', async () => {
    const row = keptRecord('plan');
    await put('drafts', row);
    await put('versions', without(records.versions[0]));
    const win = await openWindow(1, VERSION, { strict: true });
    expect(win.container.querySelectorAll('.notebook-kept-draft')).toHaveLength(1);
    await put('versions', records.versions[0]);
    await win.tell();
    await settle(() => field(win, 'Why') !== null);
    await settle(() => false, 10);
    expect(field(win, 'Why').value).toBe(WORDS);
    expect(win.notices.filter(Boolean)).toEqual([KEPT]);
  });
});

// The final review's note 2.
describe('an opening that a re-read starts', () => {
  // A version that has lost the row the draft holds; `restore` puts it back.
  async function fitAgainSoon(kind = 'plan') {
    await put('drafts', keptRecord(kind, kind === 'record' ? { change: (r) => amounts(r.payload) } : {}));
    await put('versions', without(records.versions[0], rowId()));
    const win = await openWindow(1, VERSION);
    expect(block(win)).not.toBeNull();
    return win;
  }
  const opened = async (win, label = 'Why') => {
    await settle(() => field(win, label) !== null);
    await settle(() => false, 6);
    expect(field(win, label)).not.toBeNull();
  };
  const restore = async (win) => {
    await put('versions', records.versions[0]);
    await win.tell();
  };

  it.each([['plan', 'Why'], ['record', 'At the machine']])('%s: leaves the focus where it was when it was outside the block', async (kind, label) => {
    const win = await fitAgainSoon(kind);
    const outside = buttonOf(win, 'Rename');
    outside.focus();
    await restore(win);
    await opened(win, label);
    expect(document.activeElement).toBe(outside);
  });

  it.each([['plan', 'Why'], ['record', 'At the machine']])('%s: with the focus on the page body, it stays there', async (kind, label) => {
    const win = await fitAgainSoon(kind);
    document.activeElement.blur();
    await restore(win);
    await opened(win, label);
    expect(document.activeElement).toBe(document.body);
  });

  it('takes the focus when it was inside the block', async () => {
    const win = await fitAgainSoon();
    block(win).querySelector('button').focus();
    await restore(win);
    await opened(win);
    expect(document.activeElement).toBe(field(win, 'Version name'));
  });

  it('a press on a form, after a quiet opening was closed, takes the focus as ever', async () => {
    const win = await fitAgainSoon();
    document.activeElement.blur();
    await restore(win);
    await opened(win);
    await press(win, 'Cancel');
    await settle(() => field(win, 'Why') === null);
    await pressAndOpen(win, 'Next version');
    expect(document.activeElement).toBe(field(win, 'Version name'));
  });

  it('a Correct whose batch is back moves to the batch page and takes no focus there', async () => {
    const row = keptRecord('correct');
    await put('drafts', row);
    await drop('batches', records.batches[1].id);
    const win = await openWindow(1, VERSION);
    expect(block(win)).not.toBeNull();
    document.activeElement.blur();
    await put('batches', records.batches[1]);
    await win.tell();
    await opened(win, 'At the machine');
    expect(win.path).toBe(Y);
    expect(document.activeElement).toBe(document.body);
  });

  async function rename(win) {
    await press(win, 'Rename');
    await settle(() => field(win, 'Recipe name') !== null);
  }
  const cancelRename = async (win) => {
    await press(win, 'Cancel');
    await settle(() => field(win, 'Recipe name') === null);
  };

  it('waits while Rename is open', async () => {
    const win = await fitAgainSoon();
    await rename(win);
    await restore(win);
    await settle(() => false, 20);
    expect(field(win, 'Why')).toBeNull();
    expect(block(win)).not.toBeNull();
    await cancelRename(win);
    await opened(win);
    expect(block(win)).toBeNull();
  });

  it('waits also when Rename opens after it began', async () => {
    const win = await fitAgainSoon();
    const claim = gateNextClaim();
    await restore(win);
    await settle(() => false, 10);
    await rename(win);
    claim.release();
    await settle(() => false, 20);
    claim.restore();
    expect(field(win, 'Why')).toBeNull();
    expect(block(win)).not.toBeNull();
    expect(field(win, 'Recipe name')).not.toBeNull();
    await cancelRename(win);
    await opened(win);
    expect(win.notices.filter(Boolean)).toEqual([KEPT]);
  });
});

describe('judged on the catalog of the same read', () => {
  it.each(['arrival', 're-read', 'press'])('a window whose catalog is older than an Import elsewhere, a batch kept on an imported problem: %s', async (how) => {
    const problem = { ...(await repo2().listProblems())[0], id: 'zing', name: 'Zing', order: 99 };
    const win = how === 'arrival' ? null : await openWindow(1, VERSION);
    await keep('record', WORDS);
    const row = await draftNow();
    await put('problems', problem);
    await put('drafts', { ...row, payload: { ...row.payload, tastingOpen: true, defects: ['Zing'] } });
    try {
      let w = win;
      if (how === 'arrival') w = await openWindow(1, VERSION);
      else if (how === 'press') await press(w, 'Next version');
      else await w.tell();
      await settle(() => false, 20);
      expect(block(w)).toBeNull();
      if (how === 're-read') {
        await press(w, 'Record another');
        await settle(() => penOpen(w));
      }
      expect(field(w, 'At the machine').value).toBe(WORDS);
      expect(w.container.textContent).toContain('Zing');
      expect((await draftNow()).payload.defects).toEqual(['Zing']);
    } finally {
      await drop('problems', 'zing');
    }
  });
});

describe('what clears the block, and Discard', () => {
  async function misfitIn1(width = 1280) {
    await keep('planE', WORDS);
    const version = await repo2().getVersion(ELSE);
    await put('versions', without(version));
    const win = await openWindow(1, EDITABLE, { width });
    expect(block(win)).not.toBeNull();
    return win;
  }

  it('Discard: the record is gone, the notice says so, the heading takes the focus, and the forms are back', async () => {
    const win = await misfitIn1();
    await press(win, 'Discard');
    await settle(() => !block(win));
    expect(win.notices.at(-1)).toBe(DISCARDED);
    expect(await draftNow(ELSE)).toBeUndefined();
    expect(document.activeElement.className).toContain('notebook-version__identity');
    expect(said(win)).toBe('');
    await press(win, 'Edit');
    await settle(() => win.path === `${EDITABLE}/edit`);
    expect(win.path).toBe(`${EDITABLE}/edit`);
    await act(async () => win.go(EDITABLE));
    await settle(() => buttonOf(win, 'Next version') !== null);
    await pressAndOpen(win, 'Next version');
    expect(field(win, 'Why').value).toBe('');
  });

  it('on the phone, Discard works the same', async () => {
    const win = await misfitIn1(393);
    await press(win, 'Discard');
    await settle(() => !block(win));
    expect(await draftNow(ELSE)).toBeUndefined();
    expect(win.notices.at(-1)).toBe(DISCARDED);
  });

  it('a failed read and a refused claim leave the block', async () => {
    const win = await misfitIn1();
    vi.spyOn(modules[0].repository, 'getAllBatches').mockRejectedValueOnce(new Error('no'));
    await press(win, 'Next version');
    await settle(() => win.notices.includes(LOAD_ERROR));
    expect(block(win)).not.toBeNull();
    const lock = 'sprinkles-draft:editable-v1';
    let free;
    await new Promise((up) => {
      nodeLocks.request(lock, () => {
        up();
        return new Promise((resolve) => {
          free = resolve;
        });
      });
    });
    await press(win, 'Next version');
    await settle(() => win.notices.at(-1) === elsewhere('opening Next version'));
    expect(block(win)).not.toBeNull();
    await press(win, 'Discard');
    await settle(() => win.notices.at(-1) === DISCARD_HERE);
    // Let go first: a failure above a held lock would fail every later test in the file.
    free();
    expect(win.notices.at(-1)).toBe(DISCARD_HERE);
    expect(block(win)).not.toBeNull();
    expect(await draftNow(ELSE)).toBeDefined();
    await settle(() => false, 3);
    await press(win, 'Next version');
    await settle(() => win.notices.at(-1) === DISCARD_FIRST('Next version', 'opening Next version'));
    expect(field(win, 'Why')).toBeNull();
  });

  it('a version that has gone while Rename is open leaves the block and the record', async () => {
    const win = await misfitIn1();
    await press(win, 'Rename');
    await settle(() => field(win, 'Recipe name') !== null);
    await drop('versions', ELSE);
    await press(win, 'Next version');
    await settle(() => false, 20);
    expect(block(win)).not.toBeNull();
    expect(await draftNow(ELSE)).toBeDefined();
    await put('versions', records.versions[1]);
  });

  it('a failed delete keeps block and record, and the next press works', async () => {
    const win = await misfitIn1();
    vi.spyOn(modules[0].repository, 'deleteDraft').mockRejectedValueOnce(new Error('no'));
    await press(win, 'Discard');
    await settle(() => win.notices.at(-1) === NOT_DISCARDED);
    expect(win.notices.at(-1)).toBe(NOT_DISCARDED);
    expect(block(win)).not.toBeNull();
    expect(await draftNow(ELSE)).toBeDefined();
    await press(win, 'Discard');
    await settle(() => !block(win));
    expect(await draftNow(ELSE)).toBeUndefined();
  });

  // 261224-ov8: another window has ended the draft.
  it('Discard on a draft that is already gone: says so, the heading takes the focus, and Edit opens', async () => {
    const win = await misfitIn1();
    await drop('drafts', ELSE);
    await press(win, 'Discard');
    await settle(() => !block(win));
    await settle(() => false, 6);
    expect(win.notices.filter(Boolean)).toEqual([GONE]);
    expect(block(win)).toBeNull();
    expect(document.activeElement.className).toContain('notebook-version__identity');
    await press(win, 'Edit');
    await settle(() => win.path === `${EDITABLE}/edit`);
    expect(win.path).toBe(`${EDITABLE}/edit`);
  });

  it('a draft already gone and a read that fails: the block stays, and the next press says gone', async () => {
    const win = await misfitIn1();
    await drop('drafts', ELSE);
    vi.spyOn(modules[0].repository, 'getDraft').mockRejectedValueOnce(new Error('no'));
    await press(win, 'Discard');
    await settle(() => win.notices.at(-1) === NOT_DISCARDED);
    expect(win.notices.at(-1)).toBe(NOT_DISCARDED);
    expect(block(win)).not.toBeNull();
    await press(win, 'Discard');
    await settle(() => !block(win));
    expect(win.notices.at(-1)).toBe(GONE);
    expect(block(win)).toBeNull();
  });

  it('a Discard waiting on the claim while the draft goes and the page is read again says it is gone', async () => {
    const win = await misfitIn1();
    const claim = gateNextClaim();
    await press(win, 'Discard');
    await drop('drafts', ELSE);
    await win.tell();
    await settle(() => !block(win));
    await settle(() => false, 10);
    const waiting = { block: block(win), notices: win.notices.filter(Boolean) };
    claim.release();
    await settle(() => win.notices.filter(Boolean).length > 0);
    claim.restore();
    expect(waiting).toEqual({ block: null, notices: [] });
    expect(win.notices.filter(Boolean)).toEqual([GONE]);
    expect(document.activeElement.className).toContain('notebook-version__identity');
  });

  it('Discard in both windows at once: one delete, the other is refused and its next press says gone', async () => {
    const win = await misfitIn1();
    const second = await openWindow(2, EDITABLE);
    const spies = modules.map((m) => vi.spyOn(m.repository, 'deleteDraft'));
    await act(async () => {
      clickNow(win, 'Discard');
      clickNow(second, 'Discard');
    });
    await settle(() => false, 20);
    expect(await draftNow(ELSE)).toBeUndefined();
    const answers = await Promise.all(spies.flatMap((s) => s.mock.results.map((r) => r.value)));
    expect(answers.filter(Boolean)).toHaveLength(1);
    const [done, refused] = block(win) ? [second, win] : [win, second];
    expect(done.notices.at(-1)).toBe(DISCARDED);
    expect(refused.notices.at(-1)).toBe(DISCARD_HERE);
    expect(block(refused)).not.toBeNull();
    await press(refused, 'Discard');
    await settle(() => !block(refused));
    expect(refused.notices.at(-1)).toBe(GONE);
    expect(block(refused)).toBeNull();
    expect([...win.notices, ...second.notices]).not.toContain(NOT_DISCARDED);
  });

  it.each(['leave', 'replaced', 'reread'])('a Discard waiting on the claim: %s', async (what) => {
    const win = await misfitIn1();
    const row = await draftNow(ELSE);
    const claim = gateNextClaim();
    await act(async () => clickNow(win, 'Discard'));
    if (what === 'leave') await close(win);
    if (what === 'replaced') await put('drafts', { ...row, updatedAt: '2030-01-01T00:00:00.000Z', payload: { ...row.payload, reason: 'newer words' } });
    if (what === 'reread') {
      await win.tell();
      await settle(() => false, 10);
    }
    claim.release();
    await settle(() => false, 20);
    claim.restore();
    if (what === 'leave') expect(await draftNow(ELSE)).toEqual(row);
    if (what === 'replaced') {
      expect((await draftNow(ELSE)).payload.reason).toBe('newer words');
      expect(block(win).textContent).toContain('newer words');
      expect(win.notices).not.toContain(GONE);
    }
    if (what === 'reread') expect(await draftNow(ELSE)).toBeUndefined();
  });

  it('at 393, a draft that fits again while Discard waits is held, not deleted', async () => {
    const win = await misfitIn1(393);
    const claim = gateNextClaim();
    await act(async () => clickNow(win, 'Discard'));
    await put('versions', records.versions[1]);
    await win.tell();
    await settle(() => !block(win));
    claim.release();
    await settle(() => false, 20);
    claim.restore();
    expect((await draftNow(ELSE)).payload.reason).toBe(WORDS);
    expect(win.notices.filter(Boolean)).toEqual([]);
  });

  // 261226-tit: another draft takes the block's place. It says so, and the first Discard deletes nothing.
  const DETAIL = 'It can’t be opened on this version any more.';
  const newer = (row, reason = 'newer words', at = '2030-01-01T00:00:00.000Z') => ({ ...row, updatedAt: at, payload: { ...row.payload, reason } });
  const rest = () => settle(() => false, 10);
  // A press that must delete nothing: the sentence at the foot, the record as it stands, focus still on Discard.
  async function onlyTells(win, record, id = ELSE) {
    await press(win, 'Discard');
    await rest();
    expect(win.notices.at(-1)).toBe(READ_IT);
    expect(await draftNow(id)).toEqual(record);
    expect(block(win)).not.toBeNull();
    expect(document.activeElement).toBe(buttonOf(win, 'Discard'));
  }
  async function discards(win, id = ELSE) {
    await press(win, 'Discard');
    await settle(() => !block(win));
    expect(win.notices.at(-1)).toBe(DISCARDED);
    expect(await draftNow(id)).toBeUndefined();
    expect(document.activeElement.className).toContain('notebook-version__identity');
  }

  it('replaced and told: the block and its status say so, and the first Discard only tells', async () => {
    const win = await misfitIn1();
    const theirs = newer(await draftNow(ELSE));
    await put('drafts', theirs);
    await win.tell();
    await settle(() => block(win)?.textContent.includes('newer words'));
    expect(block(win).textContent).toContain(`${SWAPPED} ${DETAIL}`);
    expect(said(win)).toBe(`Next version draft no longer fits. ${SWAPPED}`);
    expect(win.notices.filter(Boolean)).toEqual([]);
    const deleted = vi.spyOn(modules[0].repository, 'deleteDraft');
    await onlyTells(win, theirs);
    expect(deleted).not.toHaveBeenCalled();
    await discards(win);
  });

  it('replaced and not told: the first press deletes nothing and shows the new words, the second discards', async () => {
    const win = await misfitIn1();
    const theirs = newer(await draftNow(ELSE));
    await put('drafts', theirs);
    await press(win, 'Discard');
    await settle(() => win.notices.at(-1) === READ_IT);
    expect(win.notices.at(-1)).toBe(READ_IT);
    expect(await draftNow(ELSE)).toEqual(theirs);
    expect(block(win).textContent).toContain(`${SWAPPED} ${DETAIL}`);
    expect(block(win).textContent).toContain('newer words');
    expect(document.activeElement).toBe(buttonOf(win, 'Discard'));
    await discards(win);
  });

  // 261227-1vp: the two clicks of a double-click are one gesture, which never tells and deletes.
  it.each([1, 0])('a double-click on Discard after a swap only tells; a separate press (detail %s) discards', async (detail) => {
    const win = await misfitIn1();
    const theirs = newer(await draftNow(ELSE));
    await put('drafts', theirs);
    await win.tell();
    await settle(() => block(win)?.textContent.includes('newer words'));
    const deleted = vi.spyOn(modules[0].repository, 'deleteDraft');
    const click = (count) =>
      act(async () => buttonOf(win, 'Discard').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: count })));
    buttonOf(win, 'Discard').focus();
    await click(1);
    await click(2);
    await rest();
    expect(win.notices.filter(Boolean)).toEqual([READ_IT]);
    expect(deleted).not.toHaveBeenCalled();
    expect(await draftNow(ELSE)).toEqual(theirs);
    await click(detail);
    await settle(() => !block(win));
    expect(win.notices.at(-1)).toBe(DISCARDED);
    expect(await draftNow(ELSE)).toBeUndefined();
  });

  it('gone and told, then another: it says so, as a replaced one does', async () => {
    const win = await misfitIn1();
    const theirs = newer(await draftNow(ELSE));
    buttonOf(win, 'Discard').focus();
    await drop('drafts', ELSE);
    await win.tell();
    await settle(() => !block(win));
    expect(document.activeElement.className).toContain('notebook-version__identity');
    await put('drafts', theirs);
    await win.tell();
    await settle(() => block(win));
    expect(block(win).textContent).toContain(`${SWAPPED} ${DETAIL}`);
    expect(said(win)).toContain(SWAPPED);
    await onlyTells(win, theirs);
    await discards(win);
  });

  it('the same record read again, and a block after his own Discard, say nothing of it', async () => {
    const win = await misfitIn1();
    const row = await draftNow(ELSE);
    await win.tell();
    await win.tell();
    await rest();
    expect(block(win).textContent).not.toContain(SWAPPED);
    await discards(win);
    await put('drafts', newer(row));
    await win.tell();
    await settle(() => block(win));
    expect(block(win).textContent).not.toContain(SWAPPED);
    expect(said(win)).not.toContain(SWAPPED);
    await discards(win);
  });

  it('a third draft after the sentence was given: the next press only tells again', async () => {
    const win = await misfitIn1();
    const row = await draftNow(ELSE);
    await put('drafts', newer(row));
    await win.tell();
    await settle(() => block(win)?.textContent.includes('newer words'));
    await onlyTells(win, newer(row));
    const third = newer(row, 'third words', '2031-01-01T00:00:00.000Z');
    await put('drafts', third);
    await win.tell();
    await settle(() => block(win)?.textContent.includes('third words'));
    await onlyTells(win, third);
    await discards(win);
  });

  it('Discard waiting on the claim while another draft comes in: nothing is deleted, and it says so', async () => {
    const win = await misfitIn1();
    const theirs = newer(await draftNow(ELSE));
    const deleted = vi.spyOn(modules[0].repository, 'deleteDraft');
    const claim = gateNextClaim();
    await press(win, 'Discard');
    await put('drafts', theirs);
    await win.tell();
    await settle(() => block(win)?.textContent.includes('newer words'));
    claim.release();
    await settle(() => win.notices.at(-1) === READ_IT);
    claim.restore();
    expect(win.notices.at(-1)).toBe(READ_IT);
    expect(deleted).not.toHaveBeenCalled();
    expect(await draftNow(ELSE)).toEqual(theirs);
    await discards(win);
  });

  // A Next version draft that does not fit, then a Correct of batch 2 that does not fit in its place.
  async function planThenCorrect(options) {
    const plan = keptRecord('plan', { change: (r) => { r.payload.versionLabel = 7; } });
    const correct = keptRecord('correct', { change: (r) => { r.payload.asMade = 5; } });
    await put('drafts', plan);
    const win = await openWindow(1, VERSION, options);
    expect(block(win)).not.toBeNull();
    return { win, correct };
  }
  const movedToBatch = async (win) => {
    await settle(() => win.path === Y && block(win));
    await rest();
    expect(win.path).toBe(Y);
    expect(block(win).textContent).toContain(SWAPPED);
  };

  it.each(['press', 'told'])('replaced by a draft of a batch, %s: on the batch’s page it says so, and the next press tells', async (how) => {
    const { win, correct } = await planThenCorrect();
    await put('drafts', correct);
    if (how === 'press') await press(win, 'Discard');
    else await win.tell();
    await movedToBatch(win);
    await onlyTells(win, correct, 'coconut-v2');
    await discards(win, 'coconut-v2');
  });

  it.each(['not told', 'told already'])('R2: a swapped Correct whose batch comes back, %s: it still says so there', async (how) => {
    const { win, correct } = await planThenCorrect();
    await drop('batches', records.batches[1].id);
    await put('drafts', correct);
    await win.tell();
    await settle(() => block(win)?.textContent.includes(SWAPPED));
    expect(win.path).toBe(VERSION);
    expect(block(win).textContent).toContain(SWAPPED);
    if (how === 'told already') {
      await onlyTells(win, correct, 'coconut-v2');
      document.activeElement.blur();
    }
    await put('batches', records.batches[1]);
    await win.tell();
    await movedToBatch(win);
    await onlyTells(win, correct, 'coconut-v2');
    await discards(win, 'coconut-v2');
  });

  it.each([false, true])('R3: the entry keeps quiet and drops swapped once read (StrictMode %s)', async (strict) => {
    const { win, correct } = await planThenCorrect({ strict });
    await put('drafts', correct);
    await win.tell();
    await movedToBatch(win);
    expect(win.state).toEqual({ quiet: true });
    const { path, state } = win;
    await close(win);
    const again = await openWindow(1, path, { state });
    await settle(() => block(again));
    expect(block(again).textContent).not.toContain(SWAPPED);
    await discards(again, 'coconut-v2');
  });

  // The final review's note 5: safe, and left so.
  it('Discard pressed while an opening is out does nothing', async () => {
    const win = await misfitIn1();
    const deleted = vi.spyOn(modules[0].repository, 'deleteDraft');
    const claim = gateNextClaim();
    await press(win, 'Next version');
    await press(win, 'Discard');
    claim.release();
    await settle(() => win.notices.length > 0);
    await settle(() => false, 20);
    claim.restore();
    expect(deleted).not.toHaveBeenCalled();
    expect(await draftNow(ELSE)).toBeDefined();
    expect(win.notices.filter(Boolean)).toEqual([DISCARD_FIRST('Next version', 'opening Next version')]);
  });
});

describe('a returning Next version and a version that has moved', () => {
  const sucrose = (version) => version.rows.find((r) => /sucrose/i.test(r.ingredientName)).portions[0].grams;
  const nudged = (version) => ({ ...version, rows: version.rows.map((r) => (/sucrose/i.test(r.ingredientName) ? { ...r, portions: r.portions.map((p) => ({ ...p, grams: p.grams + 9 })) } : r)) });

  it.each(['new', 'older'])('%s draft: Save over this version', async (age) => {
    await keep('planE', WORDS);
    const row = await draftNow(ELSE);
    if (age === 'older') {
      const { typedOn: _typedOn, ...rest } = row;
      await put('drafts', rest);
    }
    const version = await repo2().getVersion(ELSE);
    const moved = nudged(version);
    await put('versions', moved);
    const win = await openWindow(1, EDITABLE);
    expect(field(win, 'Why').value).toBe(WORDS);
    await type(win, 'Version name', 'Mine');
    await settle(() => false, 60);
    expect('typedOn' in (await draftNow(ELSE))).toBe(age === 'new');
    await press(win, 'Save over this version');
    await settle(() => false, 20);
    const stored = await repo2().getVersion(ELSE);
    if (age === 'new') {
      expect(stored).toEqual(moved);
      expect(win.container.textContent).toContain(CHANGED);
      expect(win.container.textContent).not.toContain('Cancel, then');
      expect(field(win, 'Why').value).toBe(WORDS);
      expect((await draftNow(ELSE)).typedOn).toEqual(version);
      await press(win, 'Save as new version');
      await settle(() => win.path !== EDITABLE);
      const child = (await repo2().listVersions()).find((v) => v.parentVersionId === ELSE);
      expect([sucrose(child) - sucrose(version), sucrose(moved) - sucrose(version)]).toEqual([0, 9]);
      expect(await repo2().getVersion(ELSE)).toEqual(moved);
      await drop('versions', child.id);
    } else expect(stored.versionLabel).toBe('Mine');
  });

  it('guard: not moved: saves over', async () => {
    await keep('planE', WORDS);
    const win = await openWindow(1, EDITABLE);
    await type(win, 'Version name', 'Mine');
    await press(win, 'Save over this version');
    await settle(() => !formOpen(win));
    expect((await repo2().getVersion(ELSE)).versionLabel).toBe('Mine');
    await settle(() => false, 10);
    expect(await draftNow(ELSE)).toBeUndefined();
  });

  it('guard: a fresh Next version after a returning one expects the version on the page', async () => {
    await keep('planE', WORDS);
    const version = await repo2().getVersion(ELSE);
    await put('versions', nudged(version));
    const win = await openWindow(1, EDITABLE);
    await press(win, 'Cancel');
    await settle(() => !formOpen(win));
    await pressAndOpen(win, 'Next version');
    await type(win, 'Version name', 'Fresh');
    await press(win, 'Save over this version');
    await settle(() => !formOpen(win));
    expect((await repo2().getVersion(ELSE)).versionLabel).toBe('Fresh');
  });
});

describe('guards: the ways a draft ends stay', () => {
  it('typed back to what the version says, the record goes', async () => {
    await keep('planE', WORDS);
    const win = await openWindow(1, EDITABLE);
    await type(win, 'Why', '');
    await settle(() => false, 60);
    expect(await draftNow(ELSE)).toBeUndefined();
  });

  it('Cancel deletes it', async () => {
    await keep('planE', WORDS);
    const win = await openWindow(1, EDITABLE);
    await press(win, 'Cancel');
    await settle(() => false, 30);
    expect(await draftNow(ELSE)).toBeUndefined();
  });
});

// 261224-r76: a kept Edit, by the same rules.
const EDIT = `${EDITABLE}/edit`;
const editable = () => records.versions[1];
const batchOn = (version) => ({ ...records.batches[1], id: 'editable-batch', versionId: version.id });
const child = (version) => ({ ...version, id: 'editable-v2', sheetCode: 'ZZZZ-3333', parentVersionId: version.id, parentVersionLabel: version.versionLabel });
const savedOver = (version) => ({ ...version, versionLabel: 'Saved elsewhere' });
async function keepEdit(typed = [['Recipe description', 'typed words']]) {
  const win = await openWindow(2, EDIT);
  await settle(() => field(win, 'Recipe name') !== null);
  for (const [label, words] of typed) await type(win, label, words);
  await close(win);
  await settle(() => false, 4);
  return draftNow(ELSE);
}
// The editor left open in window 1 with words typed and written.
async function editorOpen() {
  const win = await openWindow(1, EDIT);
  await settle(() => field(win, 'Recipe name') !== null);
  await type(win, 'Recipe description', 'typed words');
  await settle(() => false, 70);
  return win;
}
const entries = (win) => [...win.container.querySelectorAll('.sc-state__entries dt')].map((dt) => [dt.textContent, dt.nextElementSibling.textContent]);
const EDIT_CAUSES = {
  'saved over': () => put('versions', savedOver(editable())),
  'a batch': () => put('batches', batchOn(editable())),
  'a later version': () => put('versions', child(editable())),
  damaged: async () => {
    const row = await draftNow(ELSE);
    await put('drafts', { ...row, payload: { ...row.payload, rows: 'x' } });
  },
};
const EDIT_ACTS = [['Next version', 'opening Next version'], ['Edit', 'opening Edit'], ['Record batch', 'recording a batch'], ['Record another', 'recording a batch'], ['Correct', 'correcting a batch']];

describe('a kept Edit that no longer fits (261224-r76)', () => {
  afterEach(async () => {
    await drop('versions', 'editable-v2');
    await drop('batches', 'editable-batch');
  });
  for (const strict of [false, true]) {
    it.each(Object.keys(EDIT_CAUSES))(`%s: its page and its address both show the block, in one move, strict ${strict}`, async (cause) => {
      await keepEdit();
      await EDIT_CAUSES[cause]();
      const row = await draftNow(ELSE);
      const deleted = vi.spyOn(modules[0].repository, 'deleteDraft');
      for (const [path, paths] of [[EDITABLE, [EDITABLE]], [EDIT, [EDIT, EDITABLE]]]) {
        const win = await openWindow(1, path, { strict });
        await settle(() => block(win) !== null);
        expect(win.paths).toEqual(paths);
        expect(block(win).querySelector('.sc-lead').textContent).toBe('Edit draft no longer fits');
        expect(entries(win)).toEqual([['Recipe description', 'typed words'], ...(cause === 'damaged' ? [['Also kept', 'x']] : [])]);
        expect(buttonOf(win, 'Resume editing')).toBeNull();
        const drawn = EDIT_ACTS.filter(([words]) => buttonOf(win, words));
        expect(drawn.length).toBeGreaterThan(0);
        for (const [words, act_] of drawn) {
          await press(win, words);
          await settle(() => win.notices.at(-1) === DISCARD_FIRST('Edit', act_));
          expect(win.notices.at(-1)).toBe(DISCARD_FIRST('Edit', act_));
          expect(win.paths).toEqual(paths);
          expect(formOpen(win)).toBe(false);
        }
        expect(await draftNow(ELSE)).toEqual(row);
        await close(win);
      }
      expect(deleted).not.toHaveBeenCalled();
    });
  }
  it('Record tasting, asked for as Home asks, is refused too', async () => {
    await keepEdit();
    await EDIT_CAUSES['a batch']();
    const row = await draftNow(ELSE);
    const win = await openWindow(1, `${EDITABLE}/batch/editable-batch`);
    await act(async () => win.go(`${EDITABLE}/batch/editable-batch`, { state: { startTasting: true }, replace: true }));
    await settle(() => win.notices.at(-1) === DISCARD_FIRST('Edit', 'recording a tasting'));
    expect(win.notices.at(-1)).toBe(DISCARD_FIRST('Edit', 'recording a tasting'));
    expect(formOpen(win)).toBe(false);
    expect(await draftNow(ELSE)).toEqual(row);
  });
  it('Discard ends it, the entry stays, and Edit opens on the version as it is now', async () => {
    await keepEdit();
    await EDIT_CAUSES['saved over']();
    const win = await openWindow(1, EDITABLE);
    await press(win, 'Discard');
    await settle(() => block(win) === null);
    expect(win.notices.at(-1)).toBe(DISCARDED);
    expect(document.activeElement.className).toContain('notebook-version__identity');
    // The page's entry is left as it was: the Shell hears of the deleted draft from the store (261225-041).
    expect([win.paths, win.state]).toEqual([[EDITABLE], null]);
    expect(await draftNow(ELSE)).toBeUndefined();
    await press(win, 'Edit');
    await settle(() => win.path === EDIT && field(win, 'Version name') !== null);
    expect(field(win, 'Version name').value).toBe('Saved elsewhere');
  });
  it('a failed delete keeps the block and the record', async () => {
    await keepEdit();
    await EDIT_CAUSES['saved over']();
    const row = await draftNow(ELSE);
    const win = await openWindow(1, EDITABLE);
    vi.spyOn(modules[0].repository, 'deleteDraft').mockRejectedValueOnce(new Error('no'));
    await press(win, 'Discard');
    await settle(() => win.notices.at(-1) === NOT_DISCARDED);
    expect(win.notices.at(-1)).toBe(NOT_DISCARDED);
    expect(block(win)).not.toBeNull();
    expect(await draftNow(ELSE)).toEqual(row);
  });
  it('a newer edit written since the block was drawn is not deleted, and is shown', async () => {
    await keepEdit();
    await EDIT_CAUSES['saved over']();
    const win = await openWindow(1, EDITABLE);
    const row = await draftNow(ELSE);
    const newer = { ...row, payload: { ...row.payload, description: 'newer words' } };
    await repo2().saveDraft(newer);
    await press(win, 'Discard');
    await settle(() => entries(win)[0]?.[1] === 'newer words');
    expect(entries(win)).toEqual([['Recipe description', 'newer words']]);
    expect(await draftNow(ELSE)).toEqual(newer);
  });
  it('one already gone says so', async () => {
    await keepEdit();
    await EDIT_CAUSES['saved over']();
    const win = await openWindow(1, EDITABLE);
    await repo2().deleteDraft(ELSE, 'edit');
    await press(win, 'Discard');
    await settle(() => block(win) === null);
    expect(win.notices.at(-1)).toBe(GONE);
    expect(document.activeElement.className).toContain('notebook-version__identity');
  });
  it('found on a press of Resume editing', async () => {
    await keepEdit();
    const win = await openWindow(1, EDITABLE);
    expect(buttonOf(win, 'Resume editing')).not.toBeNull();
    await EDIT_CAUSES['a batch']();
    await press(win, 'Resume editing');
    await settle(() => block(win) !== null);
    expect(win.notices.at(-1)).toBe(DISCARD_FIRST('Edit', 'opening Edit'));
    expect(win.paths).toEqual([EDITABLE]);
  });
  it('read again: it appears, and goes when it fits again, with Resume editing back', async () => {
    await keepEdit();
    const win = await openWindow(1, EDITABLE);
    await EDIT_CAUSES['saved over']();
    await win.tell();
    await settle(() => block(win) !== null);
    expect(block(win)).not.toBeNull();
    await put('versions', editable());
    await win.tell();
    await settle(() => block(win) === null);
    expect(buttonOf(win, 'Resume editing')).not.toBeNull();
    expect(win.paths).toEqual([EDITABLE]);
    await press(win, 'Resume editing');
    await settle(() => win.path === EDIT && field(win, 'Recipe description') !== null);
    expect(field(win, 'Recipe description').value).toBe('typed words');
  });
  it('an editor open as its version moves: refused at Save, words kept, the block at the page', async () => {
    const win = await openWindow(1, EDIT);
    await settle(() => field(win, 'Recipe name') !== null);
    await type(win, 'Recipe description', 'typed words');
    await EDIT_CAUSES['a batch']();
    await press(win, 'Save');
    await settle(() => win.container.textContent.includes('This version has a batch now and can no longer be edited.'));
    expect(win.container.textContent).toContain('This version has a batch now and can no longer be edited.');
    await type(win, 'Recipe description', 'typed words, more');
    await act(async () => win.go(EDITABLE));
    await settle(() => block(win) !== null);
    expect(entries(win)).toEqual([['Recipe description', 'typed words, more']]);
    expect(win.notices.filter((words) => words.includes('another tab'))).toEqual([]);
  });
  it('the editor open in window 1: window 2 shows the block as it arrives, and cannot discard', async () => {
    await editorOpen();
    await EDIT_CAUSES['a batch']();
    const row = await draftNow(ELSE);
    const other = await openWindow(2, EDITABLE);
    expect(other.notices.at(-1)).toBe(HERE);
    expect(block(other)).not.toBeNull();
    expect(entries(other)).toEqual([['Recipe description', 'typed words']]);
    expect(buttonOf(other, 'Resume editing')).toBeNull();
    await press(other, 'Discard');
    await settle(() => other.notices.at(-1) === DISCARD_HERE);
    expect(other.notices.at(-1)).toBe(DISCARD_HERE);
    expect(await draftNow(ELSE)).toEqual(row);
  });
  it('the editor open in window 1: /edit in window 2 ends on the block', async () => {
    await editorOpen();
    await EDIT_CAUSES['a batch']();
    const row = await draftNow(ELSE);
    const other = await openWindow(2, EDIT);
    await settle(() => block(other) !== null);
    expect(other.paths).toEqual([EDIT, EDITABLE]);
    expect(other.notices.at(-1)).toBe(HERE);
    expect(block(other)).not.toBeNull();
    expect(await draftNow(ELSE)).toEqual(row);
  });
  it('a pen open in window 1 on a version that moved: window 2 shows its block as it arrives', async () => {
    const first = await openWindow(1, VERSION);
    await pressAndOpen(first, 'Next version');
    await type(first, 'Why', WORDS);
    await settle(() => false, 70);
    await put('versions', without(records.versions[0]));
    const other = await openWindow(2, VERSION);
    expect(other.notices.at(-1)).toBe(HERE);
    expect(block(other)).not.toBeNull();
    expect(block(other).textContent).toContain(WORDS);
  });
  it('a record of no known kind under another window’s claim draws no block', async () => {
    await editorOpen();
    const row = { ...(await draftNow(ELSE)), kind: 'zzz' };
    await put('drafts', row);
    const other = await openWindow(2, EDITABLE);
    await settle(() => false, 10);
    expect(block(other)).toBeNull();
    expect(await draftNow(ELSE)).toEqual(row);
  });
  it('the editor open in window 1, and the read for the block failing: quiet after the notice, the record untouched', async () => {
    const editor = await editorOpen();
    await EDIT_CAUSES['a batch']();
    const row = await draftNow(ELSE);
    const real = modules[1].repository.getDraft.bind(modules[1].repository);
    // The first read picks the sentence on the edit route; the second is the page's read for the block.
    const reads = vi.spyOn(modules[1].repository, 'getDraft').mockImplementationOnce(real).mockRejectedValueOnce(new Error('no read'));
    const other = await openWindow(2, EDIT);
    await settle(() => false, 20);
    expect(reads.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(other.notices.filter(Boolean)).toEqual([HERE]);
    expect(other.container.textContent).not.toContain(LOAD_ERROR);
    expect(block(other)).toBeNull();
    expect(await draftNow(ELSE)).toEqual(row);
    // The opening has ended: a later read of the store draws the block.
    await close(editor);
    await other.tell();
    await settle(() => block(other) !== null);
    expect(entries(other)).toEqual([['Recipe description', 'typed words']]);
  });
  it('Discard while the closing editor\'s last write is still out: refused, and no record comes back after the next', async () => {
    const editor = await editorOpen();
    await EDIT_CAUSES['a batch']();
    const other = await openWindow(2, EDITABLE);
    await settle(() => block(other) !== null);
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    const real = modules[0].repository.saveDraft.bind(modules[0].repository);
    vi.spyOn(modules[0].repository, 'saveDraft').mockImplementationOnce(async (...args) => {
      await gate;
      return real(...args);
    });
    await type(editor, 'Recipe description', 'the last word');
    await close(editor);
    await press(other, 'Discard');
    await settle(() => other.notices.at(-1) === DISCARD_HERE);
    expect(other.notices.at(-1)).toBe(DISCARD_HERE);
    await act(async () => release());
    await settle(() => false, 10);
    expect((await draftNow(ELSE)).payload.description).toBe('the last word');
    await other.tell();
    await settle(() => entries(other)[0]?.[1] === 'the last word');
    // The words changed under the block: the first press only says so (261226-tit).
    await press(other, 'Discard');
    await settle(() => other.notices.at(-1) === READ_IT);
    expect(other.notices.at(-1)).toBe(READ_IT);
    await press(other, 'Discard');
    await settle(() => block(other) === null);
    expect(other.notices.at(-1)).toBe(DISCARDED);
    await settle(() => false, 70);
    expect(await draftNow(ELSE)).toBeUndefined();
  });
  it('an edit of the live build, with no typedOn: all it holds, every ingredient by its name', async () => {
    const { typedOn: _typedOn, ...older } = await keepEdit();
    await put('drafts', older);
    await EDIT_CAUSES['saved over']();
    const win = await openWindow(1, EDITABLE);
    expect(entries(win)).toContainEqual(['Recipe description', 'typed words']);
    expect(entries(win)).toContainEqual(['Recipe name', older.payload.name]);
    expect(entries(win).some(([label]) => label.includes('no longer here'))).toBe(false);
    expect(await draftNow(ELSE)).toEqual(older);
  });
  it('an older edit that fits gets typedOn when it is reopened', async () => {
    const { typedOn, ...older } = await keepEdit();
    await put('drafts', older);
    const win = await openWindow(1, EDIT);
    await settle(() => field(win, 'Recipe description') !== null);
    await settle(() => false, 70);
    expect((await draftNow(ELSE)).typedOn).toEqual(typedOn);
    expect((await draftNow(ELSE)).payload).toEqual(older.payload);
  });
  it('a version that is gone: the record stays, at both addresses', async () => {
    const row = await keepEdit();
    await drop('versions', ELSE);
    const deleted = vi.spyOn(modules[0].repository, 'deleteDraft');
    for (const path of [EDITABLE, EDIT]) {
      const win = await openWindow(1, path);
      expect(block(win)).toBeNull();
      expect(field(win, 'Recipe name')).toBeNull();
      expect(await draftNow(ELSE)).toEqual(row);
      await close(win);
    }
    expect(deleted).not.toHaveBeenCalled();
  });
  it.each(['getDraft', 'getVersion'])('a failed %s at /edit: the page, and the record stays', async (name) => {
    const row = await keepEdit();
    const deleted = vi.spyOn(modules[0].repository, 'deleteDraft');
    vi.spyOn(modules[0].repository, name).mockRejectedValueOnce(new Error('no read'));
    const win = await openWindow(1, EDIT);
    await settle(() => win.path === EDITABLE);
    await settle(() => false, 10);
    expect(win.path).toBe(EDITABLE);
    expect(await draftNow(ELSE)).toEqual(row);
    expect(deleted).not.toHaveBeenCalled();
  });
});
