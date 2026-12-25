// @vitest-environment jsdom
//
// 261220-pyf: one device, two tabs. Tab 1 is a second repository over the device's database, linked to the page's
// repository (tab 2) as BroadcastChannel links two tabs. A save in tab 1 reaches tab 2's recipe page as a read again,
// with no run and no sentence (the maker's own save, in another tab), and a Rename from tab 2 then reads the name as
// it now stands. The page, the provider, the repositories and the engine are real; the central store is the fake.
//
// 261223-8u6: the page read again must not open a draft it did not have open. In those tests the page (tab 2) is the
// bug's window 1 and tab 1 is the bug's window 2, the one the maker types in. Titles beginning "guard:" name what has
// to stay as it is.
//
// 261223-mow: the page reads again in place, with no remount. The last describe holds what that has to keep, and what
// a read may not do when it lands while something is open.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router';

const box = vi.hoisted(() => ({ repo: null }));
vi.mock('../store/repository.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, repository: new Proxy({}, { get: (_, key) => box.repo[key] }) };
});

import { createRepository } from '../store/repository.js';
import { seedIfEmpty } from '../store/seed.js';
import { loadCatalog } from '../store/catalog.js';
import { RecipePageForRoute } from '../router.jsx';
import { CatalogProvider } from './CatalogContext.jsx';
import { createClient } from '../central/client.js';
import { runFirstCopy } from '../central/firstCopy.js';
import { createSync } from '../central/sync.js';
import { fakeCentral } from '../../tests/fake-central.js';
import { DeviceStateProvider } from './DeviceState.jsx';
import { useDeviceState } from './deviceStateContext.js';
import { DRAFT_KEPT_STATUS } from './useKeptDraft.js';
import { UPDATED_NOTICE } from './useSyncNotice.js';
import { PAGE_LOAD_ERROR } from './RecipePage.jsx';
import { useRecipeData } from './useRecipeData.js';
import { createBatch } from '../domain/batch.js';
import { buildDraftRecord } from '../domain/draft.js';
import { penDraftFromVersion } from '../domain/penDraft.js';
import { amendDraftFromBatch, blankRecordDraft } from '../domain/recordDraft.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const RECIPE_ID = 'standard-base';
const VERSION_ID = 'standard-base-v2';
const PAGE_PATH = `/notebook/${RECIPE_ID}/${VERSION_ID}`;

let mounted = [];
let originalMatchMedia = null;
let catalog = null;
let viewportWidth = 1280;
let widthListeners = new Set();
// The window crossing a width: every media query on the page hears its new answer.
let setWidth = async () => {};

beforeEach(() => {
  viewportWidth = 1280;
  widthListeners = new Set();
  globalThis.indexedDB = new IDBFactory();
  Element.prototype.scrollIntoView = vi.fn();
  originalMatchMedia = window.matchMedia;
  const matchesNow = (query) => {
    const max = query.match(/max-width:\s*([\d.]+)px/);
    const min = query.match(/min-width:\s*([\d.]+)px/);
    if (max) return viewportWidth <= Number(max[1]);
    return min ? viewportWidth >= Number(min[1]) : false;
  };
  window.matchMedia = (query) => ({
    matches: matchesNow(query),
    media: query,
    addEventListener(_type, listener) {
      widthListeners.add([query, listener]);
    },
    removeEventListener(_type, listener) {
      for (const entry of widthListeners) if (entry[1] === listener) widthListeners.delete(entry);
    },
  });
  setWidth = async (width) => {
    viewportWidth = width;
    await act(async () => {
      for (const [query, listener] of [...widthListeners]) listener({ matches: matchesNow(query) });
    });
  };
});

afterEach(async () => {
  for (const { root, container } of mounted) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => root.unmount());
    container.remove();
  }
  mounted = [];
  if (originalMatchMedia === undefined) delete window.matchMedia;
  else window.matchMedia = originalMatchMedia;
  originalMatchMedia = null;
  delete Element.prototype.scrollIntoView;
});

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

async function type(element, value) {
  const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
  await act(async () => {
    setter.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

const buttonByText = (scope, text) => [...scope.querySelectorAll('button')].find((button) => button.textContent.trim() === text) ?? null;
const nameOf = (entry) => entry.container.querySelector('.notebook-recipe__name')?.textContent ?? null;
const noticeOf = (entry) => entry.container.querySelector('.page-status')?.textContent ?? null;
const penOf = (entry) => entry.container.querySelector('form[aria-label="Next version"]');
const bandOf = (entry) => entry.container.querySelector('.notebook-recipe');
const nameField = (entry) => bandOf(entry).querySelector('textarea[aria-label="Recipe name"]');

// The browser's BroadcastChannel between two tabs, reduced to its two ends (a message is a clone, comes on a
// microtask, and never to the end that posted it).
function linkedPair() {
  const a = { onmessage: null };
  const b = { onmessage: null };
  a.postMessage = (data) => {
    const copy = structuredClone(data);
    queueMicrotask(() => b.onmessage?.({ data: copy }));
  };
  b.postMessage = (data) => {
    const copy = structuredClone(data);
    queueMicrotask(() => a.onmessage?.({ data: copy }));
  };
  return { a, b };
}

const seen = { value: null, path: null, go: null };
function Probe() {
  seen.value = useDeviceState();
  return null;
}
// The route's frame, with one control outside the page standing in for the bar.
function RouteProbe() {
  seen.path = useLocation().pathname;
  seen.go = useNavigate();
  return (
    <>
      <button type="button" data-bar>
        Bar
      </button>
      <Outlet context={0} />
    </>
  );
}

// Another device of the same maker, over a database of its own.
async function otherDevice(central) {
  globalThis.indexedDB = new IDBFactory();
  const repository = createRepository();
  await seedIfEmpty(repository);
  const client = createClient({ transport: central, timeoutMs: 1000 });
  expect(await runFirstCopy({ repository, client, secureContext: false })).toEqual({ end: 'ready', offline: false });
  globalThis.indexedDB = new IDBFactory();
  return { repository, client };
}

// A joined device, its page open in tab 2 under a real provider, and tab 1 over the same database.
async function twoTabs({ path = PAGE_PATH, withOther = false, beforeOpen = async () => {} } = {}) {
  const central = fakeCentral();
  const other = withOther ? await otherDevice(central) : null;
  const tab2 = createRepository();
  await seedIfEmpty(tab2);
  catalog = await loadCatalog(tab2);
  const client = createClient({ transport: central, timeoutMs: 1000 });
  expect(await runFirstCopy({ repository: tab2, client, secureContext: false })).toEqual({ end: 'ready', offline: false });
  const tab1 = createRepository();
  const pair = linkedPair();
  tab1.connectOtherTabs?.(pair.a);
  tab2.connectOtherTabs?.(pair.b);

  await beforeOpen({ tab1, tab2 });

  const requests = [];
  const counting = createClient({
    transport: async (path, init) => {
      requests.push(path.split('?')[0]);
      return central(path, init);
    },
    timeoutMs: 1000,
  });
  box.repo = tab2;
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const entry = { container, root };
  mounted.push(entry);
  await act(async () => {
    root.render(
      <DeviceStateProvider repository={tab2} client={counting} sleep={async () => {}}>
        <Probe />
        <CatalogProvider initialCatalog={catalog}>
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route element={<RouteProbe />}>
                <Route path="/notebook/:recipeId/:versionId" element={<RecipePageForRoute />} />
                <Route path="/notebook/:recipeId/:versionId/batch/:batchId" element={<RecipePageForRoute />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </CatalogProvider>
      </DeviceStateProvider>,
    );
  });
  await settle(() => nameOf(entry) !== null && seen.value?.known === true);
  // The open run has to be over before a test counts requests.
  await settle(() => requests.length > 0 && seen.value.sync.running === false, 80);
  await settle(() => false, 10);
  return { central, client, tab1, tab2, entry, requests, other };
}

const renameInTab1 = async (tab1, name, recipeId = RECIPE_ID) => {
  const recipe = await tab1.getRecipe(recipeId);
  await tab1.saveRecipe({ ...recipe, name }, { expected: recipe });
};

describe('bug-sync-other-tab-page-keeps-old-name: the recipe page follows the other tab\'s save', () => {
  it('a Rename saved in tab 1 shows on tab 2\'s page at once, with no notice and no run', async () => {
    const { tab1, entry, requests } = await twoTabs();
    const before = nameOf(entry);
    const asked = requests.length;
    await renameInTab1(tab1, 'Renamed in tab 1');
    await settle(() => nameOf(entry) === 'Renamed in tab 1');
    expect(before).not.toBe('Renamed in tab 1');
    expect(nameOf(entry)).toBe('Renamed in tab 1');
    expect(noticeOf(entry)).toBe('');
    await act(async () => new Promise((resolve) => setTimeout(resolve, 1200)));
    expect(requests.length).toBe(asked);
  });

  it('a save of another recipe leaves tab 2\'s page as it is: the page is not read again', async () => {
    const { tab1, tab2 } = await twoTabs();
    const reads = vi.spyOn(tab2, 'getVersion');
    const other = await tab1.getRecipe('coconut');
    await tab1.saveRecipe({ ...other, name: 'Coconut renamed in tab 1' }, { expected: other });
    // Past the 300 ms useOtherWindow gathers for.
    await settle(() => false, 70);
    expect(reads).not.toHaveBeenCalled();
  });

  it('guard: a Rename saved in tab 1 of the recipe on screen reads tab 2\'s page once', async () => {
    const { tab1, tab2 } = await twoTabs();
    const reads = vi.spyOn(tab2, 'getVersion');
    await renameInTab1(tab1, 'Renamed in tab 1');
    await settle(() => false, 70);
    expect(reads).toHaveBeenCalledTimes(1);
  });

  it('under an open pen the typed words and the page stay, nothing is said, and the page shows the save once the pen closes', async () => {
    const { tab1, entry } = await twoTabs();
    const before = nameOf(entry);
    await click(buttonByText(entry.container, 'Next version'));
    await settle(() => penOf(entry) !== null);
    await type(penOf(entry).querySelector('[aria-label="Version name"]'), 'less milk');

    await renameInTab1(tab1, 'Renamed in tab 1');
    await settle(() => false, 20);
    expect(nameOf(entry)).toBe(before);
    expect(penOf(entry).querySelector('[aria-label="Version name"]').value).toBe('less milk');
    expect(noticeOf(entry)).toBe('');

    await click(buttonByText(penOf(entry), 'Cancel'));
    await settle(() => nameOf(entry) === 'Renamed in tab 1');
    expect(nameOf(entry)).toBe('Renamed in tab 1');
    expect(noticeOf(entry)).toBe('');
  });
});

describe('bug-sync-own-rename-filed-as-clash: a Rename from the second tab is not a clash against the device\'s own first Rename', () => {
  it('tab 1 renames and sends, tab 2 renames from its page as it now stands: the Rename goes out at the row\'s rev and nothing is kept', async () => {
    const { client, tab1, tab2, entry } = await twoTabs();
    const engine1 = createSync({ repository: tab1, client, sleep: async () => {}, locks: null, channel: null });
    await renameInTab1(tab1, 'Renamed in tab 1');
    expect((await engine1.run('tab-1')).end).toBe('ok');
    engine1.dispose();
    await settle(() => nameOf(entry) === 'Renamed in tab 1');
    expect(nameOf(entry)).toBe('Renamed in tab 1');

    await click(buttonByText(bandOf(entry), 'Rename'));
    await settle(() => nameField(entry) !== null);
    await type(nameField(entry), 'Renamed in tab 2');
    await click(buttonByText(bandOf(entry), 'Save'));
    await settle(() => nameOf(entry) === 'Renamed in tab 2');

    const waiting = await tab2.waitingChanges();
    expect(waiting).toHaveLength(1);
    expect(waiting[0]).toMatchObject({ tbl: 'recipes', id: RECIPE_ID, baseRev: 2 });
    await act(async () => {
      await seen.value.run('test');
    });
    expect(await tab2.lookAtEntries()).toEqual([]);
    expect((await tab2.getRecipe(RECIPE_ID)).name).toBe('Renamed in tab 2');
  });
});

const COCONUT = 'coconut';
const COCONUT_V2 = 'coconut-v2';
const COCONUT_BATCH = 'coconut-v2-batch-01';
const COCONUT_PATH = `/notebook/${COCONUT}/${COCONUT_V2}`;
const BATCH_PATH = `${COCONUT_PATH}/batch/${COCONUT_BATCH}`;
const T0 = '2026-12-23T08:00:00.000Z';
const T1 = '2026-12-23T08:00:01.000Z';

// What window 2 keeps for its open pen, in the form its own writer builds it.
async function keptIn(tab, kind, words, now = T0) {
  const version = await tab.getVersion(COCONUT_V2);
  if (kind === 'plan') {
    return buildDraftRecord({ versionId: COCONUT_V2, kind: 'plan', payload: { ...penDraftFromVersion(version), versionLabel: words }, penOpenedAt: T0, now });
  }
  if (kind === 'record') {
    return buildDraftRecord({ versionId: COCONUT_V2, kind: 'record', payload: { ...blankRecordDraft(), churnDate: '2026-12-20', atTheMachine: words }, now });
  }
  const batch = await tab.getBatch(COCONUT_BATCH);
  const amendOpener = kind === 'tasting' ? 'record-a-tasting' : 'correct';
  const amendBaseline = amendDraftFromBatch(batch, amendOpener);
  const payload = kind === 'tasting' ? { ...amendBaseline, note: words } : { ...amendBaseline, atTheMachine: words };
  return buildDraftRecord({ versionId: COCONUT_V2, kind: 'amend', payload, amendingBatchId: COCONUT_BATCH, amendBaseline, amendOpener, now });
}

// An open pen is recognised by its Cancel: no Rename is open in these tests.
const cancelOf = (entry) => buttonByText(entry.container, 'Cancel');

// The two changes that make the page read itself again, and what its notice says after each.
const TRIGGERS = [
  ["another window's Save", {
    withOther: false,
    notice: '',
    change: async ({ tab1 }, name, recipeId = COCONUT) => renameInTab1(tab1, name, recipeId),
  }],
  ["another device's change", {
    withOther: true,
    notice: UPDATED_NOTICE,
    change: async ({ other }, name, recipeId = COCONUT) => {
      const engine = createSync({ repository: other.repository, client: other.client, sleep: async () => {}, locks: null, channel: null });
      const recipe = await other.repository.getRecipe(recipeId);
      await other.repository.saveRecipe({ ...recipe, name }, { expected: recipe });
      expect((await engine.run('other')).end).toBe('ok');
      engine.dispose();
      await act(async () => {
        await seen.value.run('test');
      });
    },
  }],
];
const KINDS = ['plan', 'record', 'tasting', 'amend'];

describe('bug-sync-pen-opens-by-itself-other-window: a page read again opens no pen this window did not have open', () => {
  it.each(KINDS)('guard: a page opened afresh with a kept %s draft opens its pen with the notice (D-15)', async (kind) => {
    const { entry } = await twoTabs({ path: COCONUT_PATH, beforeOpen: async ({ tab1 }) => tab1.saveDraft(await keptIn(tab1, kind, 'kept words')) });
    await settle(() => cancelOf(entry) !== null);
    expect(cancelOf(entry)).not.toBeNull();
    expect(noticeOf(entry)).toBe(DRAFT_KEPT_STATUS);
    expect(seen.path).toBe(kind === 'plan' || kind === 'record' ? COCONUT_PATH : BATCH_PATH);
  });

  describe.each(TRIGGERS)('read again by %s', (_name, trigger) => {
    it.each(KINDS)('a kept %s draft of window 2 opens no pen here, moves no address, and stays as window 2 wrote it', async (kind) => {
      const windows = await twoTabs({ path: COCONUT_PATH, withOther: trigger.withOther });
      const { tab1, entry } = windows;
      const kept = await keptIn(tab1, kind, 'typed in window 2');
      await tab1.saveDraft(kept);
      await trigger.change(windows, 'Coconut, read again');
      await settle(() => nameOf(entry) === 'Coconut, read again');
      // Past the 250 ms debounce, so a write or a delete of this page's own would show.
      await settle(() => false, 40);
      expect(nameOf(entry)).toBe('Coconut, read again');
      expect(cancelOf(entry)).toBeNull();
      expect(seen.path).toBe(COCONUT_PATH);
      expect(noticeOf(entry)).toBe(trigger.notice);
      expect(await tab1.getDraft(COCONUT_V2)).toEqual(kept);
    });

    it('loss 1: no Cancel here can delete the words window 2 is typing', async () => {
      const windows = await twoTabs({ path: COCONUT_PATH, withOther: trigger.withOther });
      const { tab1, entry } = windows;
      const kept = await keptIn(tab1, 'plan', 'typed in window 2');
      await tab1.saveDraft(kept);
      await trigger.change(windows, 'Coconut, read again');
      await settle(() => nameOf(entry) === 'Coconut, read again');
      await settle(() => cancelOf(entry) !== null, 20);
      if (cancelOf(entry)) await click(cancelOf(entry));
      await settle(() => false, 20);
      expect(await tab1.getDraft(COCONUT_V2)).toEqual(kept);
    });

    it('loss 2: words window 2 types just after the page is read again are not written over', async () => {
      const windows = await twoTabs({ path: COCONUT_PATH, withOther: trigger.withOther });
      const { tab1, entry } = windows;
      await tab1.saveDraft(await keptIn(tab1, 'plan', 'older words'));
      await trigger.change(windows, 'Coconut, read again');
      await settle(() => nameOf(entry) === 'Coconut, read again');
      await settle(() => cancelOf(entry) !== null, 10);
      const newer = await keptIn(tab1, 'plan', 'older words and newer', T1);
      await tab1.saveDraft(newer);
      await settle(() => false, 40);
      expect(await tab1.getDraft(COCONUT_V2)).toEqual(newer);
    });
  });

  it('two re-reads, the second before the first has read the version: the page keeps standing, shows the second, and opens no pen', async () => {
    const { tab1, tab2, entry } = await twoTabs({ path: COCONUT_PATH });
    const before = nameOf(entry);
    const kept = await keptIn(tab1, 'plan', 'typed in window 2');
    await tab1.saveDraft(kept);
    let open;
    const gate = new Promise((resolve) => {
      open = resolve;
    });
    const real = tab2.getVersion.bind(tab2);
    tab2.getVersion = async (...args) => {
      await gate;
      return real(...args);
    };
    await renameInTab1(tab1, 'Coconut, once', COCONUT);
    await settle(() => false, 5);
    expect(nameOf(entry)).toBe(before);
    await renameInTab1(tab1, 'Coconut, twice', COCONUT);
    await settle(() => false, 5);
    open();
    await settle(() => nameOf(entry) === 'Coconut, twice');
    await settle(() => false, 40);
    expect(nameOf(entry)).toBe('Coconut, twice');
    expect(cancelOf(entry)).toBeNull();
    expect(await tab1.getDraft(COCONUT_V2)).toEqual(kept);
  });

  // The page's one getDraft waits on a gate.
  function gateFirstGetDraft(tab2) {
    let open;
    const gate = new Promise((resolve) => {
      open = resolve;
    });
    const real = tab2.getDraft.bind(tab2);
    let first = true;
    tab2.getDraft = async (...args) => {
      if (first) {
        first = false;
        await gate;
      }
      return real(...args);
    };
    return () => open();
  }

  it('a page still reading its own kept draft when a change lands shows the change, and opens the draft once it is read', async () => {
    let release;
    let kept;
    const { tab1, entry } = await twoTabs({
      path: COCONUT_PATH,
      beforeOpen: async ({ tab1: other, tab2 }) => {
        kept = await keptIn(other, 'plan', 'its own words');
        await other.saveDraft(kept);
        release = gateFirstGetDraft(tab2);
      },
    });
    expect(cancelOf(entry)).toBeNull();
    await renameInTab1(tab1, 'Coconut, read again', COCONUT);
    await settle(() => nameOf(entry) === 'Coconut, read again');
    expect(nameOf(entry)).toBe('Coconut, read again');
    expect(cancelOf(entry)).toBeNull();
    release();
    await settle(() => cancelOf(entry) !== null);
    expect(penOf(entry).querySelector('[aria-label="Version name"]').value).toBe('its own words');
  });

  it('a page reached from another version and still reading its own kept draft opens it once it is read, after a change has landed', async () => {
    const { tab1, tab2, entry } = await twoTabs({ path: `/notebook/${COCONUT}/coconut-v1` });
    await tab1.saveDraft(await keptIn(tab1, 'plan', 'its own words'));
    const release = gateFirstGetDraft(tab2);
    await act(async () => seen.go(COCONUT_PATH));
    await settle(() => false, 10);
    expect(cancelOf(entry)).toBeNull();
    await renameInTab1(tab1, 'Coconut, read again', COCONUT);
    await settle(() => nameOf(entry) === 'Coconut, read again');
    expect(cancelOf(entry)).toBeNull();
    release();
    await settle(() => cancelOf(entry) !== null);
    expect(cancelOf(entry)).not.toBeNull();
  });

  it('guard: after a re-read that opened nothing, leaving for another version and coming back opens the draft', async () => {
    const { tab1, entry } = await twoTabs({ path: COCONUT_PATH });
    await tab1.saveDraft(await keptIn(tab1, 'plan', 'kept words'));
    await renameInTab1(tab1, 'Coconut, read again', COCONUT);
    await settle(() => nameOf(entry) === 'Coconut, read again');
    await settle(() => false, 5);
    await act(async () => seen.go(`/notebook/${COCONUT}/coconut-v1`));
    await settle(() => false, 10);
    await act(async () => seen.go(COCONUT_PATH));
    await settle(() => cancelOf(entry) !== null);
    expect(cancelOf(entry)).not.toBeNull();
    expect(noticeOf(entry)).toBe(DRAFT_KEPT_STATUS);
  });

  const draftLines = (entry) => [...entry.container.querySelectorAll('.notebook-version__draft')].map((node) => node.textContent);
  const recordAct = (entry) => entry.container.querySelector('.notebook-version__acts .notebook-action');

  // A window at 393 over a plan draft kept before it opened: the plan is held shut there.
  async function heldAt393() {
    viewportWidth = 393;
    let kept;
    const windows = await twoTabs({
      path: COCONUT_PATH,
      beforeOpen: async ({ tab1 }) => {
        kept = await keptIn(tab1, 'plan', 'held shut');
        await tab1.saveDraft(kept);
      },
    });
    expect(draftLines(windows.entry)).toHaveLength(1);
    expect(recordAct(windows.entry)).toBeNull();
    return { ...windows, kept };
  }

  it.each(['record', 'amend'])('below 724 a held plan that window 2 has replaced by a %s draft: the page read again opens nothing, moves no address and leaves the draft', async (kind) => {
    const { tab1, entry } = await heldAt393();
    await tab1.deleteDraft(COCONUT_V2, 'plan');
    const kept = await keptIn(tab1, kind, 'typed in window 2');
    await tab1.saveDraft(kept);
    await renameInTab1(tab1, 'Coconut, read again', COCONUT);
    await settle(() => nameOf(entry) === 'Coconut, read again');
    await settle(() => false, 40);
    expect(nameOf(entry)).toBe('Coconut, read again');
    expect(cancelOf(entry)).toBeNull();
    expect(seen.path).toBe(COCONUT_PATH);
    expect(noticeOf(entry)).toBe('');
    expect(await tab1.getDraft(COCONUT_V2)).toEqual(kept);
  });

  it('guard: below 724 a held plan is held again on the page read again (T-12-53), and opens once the window widens', async () => {
    const { tab1, entry, kept } = await heldAt393();
    const before = draftLines(entry);
    expect(before[0]).toContain('held shut');
    await renameInTab1(tab1, 'Coconut, read again', COCONUT);
    await settle(() => nameOf(entry) === 'Coconut, read again');
    await settle(() => false, 40);
    expect(draftLines(entry)).toEqual(before);
    expect(buttonByText(entry.container, 'Correct')).toBeNull();
    expect(recordAct(entry)).toBeNull();
    expect(cancelOf(entry)).toBeNull();
    expect(await tab1.getDraft(COCONUT_V2)).toEqual(kept);

    await setWidth(1280);
    await settle(() => cancelOf(entry) !== null);
    expect(penOf(entry).querySelector('[aria-label="Version name"]').value).toBe('held shut');
    expect(noticeOf(entry)).toBe(DRAFT_KEPT_STATUS);
  });

  it('guard: below 724 a plan draft window 2 keeps after this page opened is held once the page is read again', async () => {
    viewportWidth = 393;
    const { tab1, entry } = await twoTabs({ path: COCONUT_PATH });
    expect(recordAct(entry)).not.toBeNull();
    const kept = await keptIn(tab1, 'plan', 'typed in window 2');
    await tab1.saveDraft(kept);
    await renameInTab1(tab1, 'Coconut, read again', COCONUT);
    await settle(() => nameOf(entry) === 'Coconut, read again');
    await settle(() => false, 40);
    expect(draftLines(entry)).toHaveLength(1);
    expect(recordAct(entry)).toBeNull();
    expect(cancelOf(entry)).toBeNull();
    expect(await tab1.getDraft(COCONUT_V2)).toEqual(kept);
  });
});

describe('the recipe page reads again in place (bug-sync-arriving-change-scrolls-page-to-top, bug-sync-reread-takes-focus-from-bar)', () => {
  const pageOf = (entry) => entry.container.querySelector('.notebook');
  const barOf = (entry) => entry.container.querySelector('[data-bar]');
  const headingOf = (entry) => entry.container.querySelector('h2.notebook-version__identity');
  const errorOf = (entry) => entry.container.querySelector('.not-found')?.textContent ?? null;
  const foldsOf = (entry) => [...entry.container.querySelectorAll('.notebook [aria-expanded]')].map((fold) => `${fold.textContent}=${fold.getAttribute('aria-expanded')}`);
  const versionName = (entry) => penOf(entry)?.querySelector('[aria-label="Version name"]') ?? null;

  // The next call of `method` reads the store at once, as it stands then, and hands its answer over when `open` is
  // called, or fails when `fail` is. Later calls go through.
  function holdNext(tab, method) {
    const real = tab[method].bind(tab);
    const gate = {};
    const answer = new Promise((resolve, reject) => {
      gate.open = resolve;
      gate.fail = () => reject(new Error('read failed'));
    });
    answer.catch(() => {});
    tab[method] = async (...args) => {
      tab[method] = real;
      gate.called = true;
      const value = await real(...args);
      await answer;
      return value;
    };
    return gate;
  }
  // A slow store: every call of `method` from now on, the page's own read and a pen's, reads at once and hands its
  // answer over when `open` is called, or fails when `fail` is. Calls made after that go through.
  function holdAll(tab, method) {
    const real = tab[method].bind(tab);
    const gate = {};
    const answer = new Promise((resolve, reject) => {
      gate.open = () => {
        gate.done = true;
        resolve();
      };
      gate.fail = () => {
        gate.done = true;
        reject(new Error('read failed'));
      };
    });
    answer.catch(() => {});
    tab[method] = async (...args) => {
      if (gate.done) return real(...args);
      gate.called = true;
      const value = await real(...args);
      await answer;
      return value;
    };
    return gate;
  }
  // Lets the gates' answers go all the way through: microtasks only, so React has had no task of its own to draw in.
  const answersThrough = async () => {
    for (let i = 0; i < 20; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      await Promise.resolve();
    }
  };
  const failNext = (tab, method) => {
    const real = tab[method].bind(tab);
    tab[method] = async () => {
      tab[method] = real;
      throw new Error('read failed');
    };
  };

  describe.each(TRIGGERS)('after %s', (_name, trigger) => {
    it('the page is the same page: it is never blank, its folds stay as the maker left them, focus stays on the same node, and the draft is not read again', async () => {
      const windows = await twoTabs({ path: COCONUT_PATH, withOther: trigger.withOther });
      const { tab2, entry } = windows;
      const folds = [...entry.container.querySelectorAll('.notebook [aria-expanded="true"]')].slice(0, 2);
      expect(folds).toHaveLength(2);
      for (const fold of folds) {
        // eslint-disable-next-line no-await-in-loop
        await click(fold);
      }
      const page = pageOf(entry);
      const before = foldsOf(entry);
      const next = buttonByText(entry.container, 'Next version');
      next.focus();
      const draftReads = vi.spyOn(tab2, 'getDraft');
      const removed = [];
      const watcher = new MutationObserver((records) => {
        for (const record of records) removed.push(...record.removedNodes);
      });
      watcher.observe(page.parentNode, { childList: true });

      await trigger.change(windows, 'Coconut, in place');
      await settle(() => nameOf(entry) === 'Coconut, in place');
      await settle(() => false, 10);
      watcher.disconnect();

      expect(nameOf(entry)).toBe('Coconut, in place');
      expect(noticeOf(entry)).toBe(trigger.notice);
      expect(pageOf(entry)).toBe(page);
      expect(removed).toEqual([]);
      expect(foldsOf(entry)).toEqual(before);
      expect(document.activeElement).toBe(next);
      expect(draftReads).not.toHaveBeenCalled();
    });

    it('a page reached by a History link leaves focus in the bar', async () => {
      const windows = await twoTabs({ path: `/notebook/${COCONUT}/coconut-v1`, withOther: trigger.withOther });
      const { entry } = windows;
      await act(async () => seen.go(COCONUT_PATH, { state: { focusVersion: true } }));
      await settle(() => document.activeElement === headingOf(entry));
      expect(document.activeElement).toBe(headingOf(entry));
      barOf(entry).focus();
      await trigger.change(windows, 'Coconut, in place');
      await settle(() => nameOf(entry) === 'Coconut, in place');
      await settle(() => false, 10);
      expect(nameOf(entry)).toBe('Coconut, in place');
      expect(document.activeElement).toBe(barOf(entry));
    });
  });

  describe('a read that lands while something is open is not taken, and the page reads once more when it closes', () => {
    // The rename lands in the store and the page's read of it is out.
    async function readOut(method = 'getVersion') {
      const windows = await twoTabs();
      const before = nameOf(windows.entry);
      const gate = holdAll(windows.tab2, method);
      await renameInTab1(windows.tab1, 'Renamed in tab 1');
      await settle(() => gate.called === true);
      // The page stands as it was while the read is out.
      expect(nameOf(windows.entry)).toBe(before);
      return { ...windows, before, gate };
    }

    it.each(['lands', 'fails'])('a pen asked for while the read is out is not opened on the page as it was: the read %s', async (how) => {
      const { entry, gate } = await readOut();
      await click(buttonByText(entry.container, 'Next version'));
      await settle(() => false, 10);
      expect(penOf(entry)).toBeNull();
      if (how === 'lands') {
        gate.open();
        await settle(() => penOf(entry) !== null);
        expect(nameOf(entry)).toBe('Renamed in tab 1');
        await click(buttonByText(penOf(entry), 'Cancel'));
        expect(document.activeElement).toBe(buttonByText(entry.container, 'Next version'));
      } else {
        gate.fail();
        await settle(() => errorOf(entry) !== null);
        expect(errorOf(entry)).toBe(PAGE_LOAD_ERROR);
      }
    });

    it.each(['lands', 'fails'])('a Rename opened while the read is out: the read %s, and the typed name stands', async (how) => {
      const { entry, gate } = await readOut();
      await click(buttonByText(bandOf(entry), 'Rename'));
      await type(nameField(entry), 'Half typed na');
      if (how === 'lands') gate.open();
      else gate.fail();
      await settle(() => false, 20);
      expect(errorOf(entry)).toBeNull();
      expect(nameField(entry).value).toBe('Half typed na');

      await click(buttonByText(bandOf(entry), 'Cancel'));
      await settle(() => nameOf(entry) === 'Renamed in tab 1');
      expect(nameOf(entry)).toBe('Renamed in tab 1');
    });

    it('a press in the moment the read lands opens the pen on what the read brought', async () => {
      const windows = await twoTabs();
      const { tab1, tab2, entry } = windows;
      const gate = holdNext(tab2, 'getVersion');
      const version = await tab1.getVersion(VERSION_ID);
      await tab1.saveVersion({ ...version, sheetTitle: 'Retitled in tab 1' }, { expected: version });
      await settle(() => gate.called === true);
      const recipeRead = vi.spyOn(tab2, 'getRecipe');
      await act(async () => {
        gate.open();
        for (let i = 0; i < 50 && recipeRead.mock.results.length === 0; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
        await recipeRead.mock.results[0]?.value;
        await answersThrough();
        buttonByText(entry.container, 'Next version')?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      });
      await settle(() => penOf(entry) !== null, 20);
      expect(entry.container.querySelector('[aria-label="Sheet title"]')?.value).toBe('Retitled in tab 1');
    });

    it.each(['the draft first', 'the page first'])("the page's own draft and the read arrive in one moment, %s: the pen opens with its words over the page the read brought", async (order) => {
      let draftGate;
      const { tab1, tab2, entry } = await twoTabs({
        path: COCONUT_PATH,
        beforeOpen: async ({ tab1: other, tab2: page }) => {
          await other.saveDraft(await keptIn(other, 'plan', 'its own words'));
          draftGate = holdNext(page, 'getDraft');
        },
      });
      // The recipe is the read's last answer.
      const gate = holdNext(tab2, 'getRecipe');
      await renameInTab1(tab1, 'Coconut, read again', COCONUT);
      await settle(() => gate.called === true);
      await act(async () => {
        const [first, second] = order === 'the draft first' ? [draftGate, gate] : [gate, draftGate];
        first.open();
        await answersThrough();
        second.open();
        await answersThrough();
      });
      await settle(() => penOf(entry) !== null);
      expect(versionName(entry).value).toBe('its own words');
      expect(noticeOf(entry)).toBe(DRAFT_KEPT_STATUS);
      expect(nameOf(entry)).toBe('Coconut, read again');
      await click(buttonByText(penOf(entry), 'Cancel'));
      await settle(() => nameOf(entry) === 'Coconut, read again');
      expect(nameOf(entry)).toBe('Coconut, read again');
      expect(penOf(entry)).toBeNull();
    });

    it('the page reads its own draft and the re-read fails in one moment: the pen is shown, not the error line', async () => {
      let draftGate;
      const { tab1, tab2, entry } = await twoTabs({
        path: COCONUT_PATH,
        beforeOpen: async ({ tab1: other, tab2: page }) => {
          await other.saveDraft(await keptIn(other, 'plan', 'its own words'));
          draftGate = holdNext(page, 'getDraft');
        },
      });
      const gate = holdNext(tab2, 'getRecipe');
      await renameInTab1(tab1, 'Coconut, read again', COCONUT);
      await settle(() => gate.called === true);
      await act(async () => {
        draftGate.open();
        await answersThrough();
        gate.fail();
        await answersThrough();
      });
      await settle(() => penOf(entry) !== null);
      expect(entry.container.querySelector('.not-found')).toBeNull();
      expect(versionName(entry).value).toBe('its own words');
    });

    it("the page's own draft read just after a re-read has failed opens over the page, not under the error line", async () => {
      let draftGate;
      const { tab1, tab2, entry } = await twoTabs({
        path: COCONUT_PATH,
        beforeOpen: async ({ tab1: other, tab2: page }) => {
          await other.saveDraft(await keptIn(other, 'plan', 'its own words'));
          draftGate = holdNext(page, 'getDraft');
        },
      });
      failNext(tab2, 'getVersion');
      await renameInTab1(tab1, 'Coconut, read again', COCONUT);
      await settle(() => errorOf(entry) !== null);
      expect(errorOf(entry)).toBe(PAGE_LOAD_ERROR);
      draftGate.open();
      await settle(() => penOf(entry) !== null);
      expect(errorOf(entry)).toBeNull();
      expect(versionName(entry).value).toBe('its own words');
      await click(buttonByText(penOf(entry), 'Cancel'));
      await settle(() => nameOf(entry) === 'Coconut, read again');
      expect(nameOf(entry)).toBe('Coconut, read again');
    });

    it('guard: a batch that arrives while the page reads its own Correct draft is there for the draft: it opens, and is not deleted as one that no longer fits', async () => {
      let draftGate;
      const { tab1, tab2, entry } = await twoTabs({
        path: BATCH_PATH,
        beforeOpen: async ({ tab1: other, tab2: page }) => {
          await other.saveDraft(await keptIn(other, 'amend', 'its own words'));
          draftGate = holdNext(page, 'getDraft');
          // The first read of the page comes before the batch is on this device.
          const batches = page.listBatchesForVersion.bind(page);
          page.listBatchesForVersion = async () => {
            page.listBatchesForVersion = batches;
            return [];
          };
        },
      });
      await renameInTab1(tab1, 'Coconut, read again', COCONUT);
      await settle(() => nameOf(entry) === 'Coconut, read again');
      draftGate.open();
      await settle(() => cancelOf(entry) !== null);
      expect(cancelOf(entry)).not.toBeNull();
      expect(await tab2.getDraft(COCONUT_V2)).not.toBeNull();
      expect(entry.container.querySelector('[aria-label="At the machine"]').value).toBe('its own words');
    });
  });

  it('guard: a read that lands while the page says something is open, before React has drawn it, is not taken', async () => {
    const repo = createRepository();
    await seedIfEmpty(repo);
    box.repo = repo;
    const open = { now: true };
    const drawn = { version: undefined, landed: 0 };
    function Harness() {
      const { version } = useRecipeData(VERSION_ID, {
        revision: 0,
        held: false,
        isOpen: () => open.now,
        onLanding: () => {
          drawn.landed += 1;
        },
        draftsSettled: () => null,
      });
      drawn.version = version;
      return null;
    }
    const container = document.createElement('div');
    const root = createRoot(container);
    mounted.push({ root, container });
    await act(async () => root.render(<Harness />));
    await settle(() => false, 10);
    expect(drawn.landed).toBe(0);
    expect(drawn.version).toBeUndefined();
  });

  it('guard: two reads that come back in the wrong order: the page shows the later one', async () => {
    const { tab1, tab2, entry } = await twoTabs();
    const first = holdNext(tab2, 'getRecipe');
    await renameInTab1(tab1, 'Renamed once');
    await settle(() => first.called === true);
    await renameInTab1(tab1, 'Renamed twice');
    await settle(() => nameOf(entry) === 'Renamed twice');
    first.open();
    await settle(() => false, 20);
    expect(nameOf(entry)).toBe('Renamed twice');
  });

  it('a read that fails with nothing open says so, and the next one that succeeds brings the page back, with focus left in the bar', async () => {
    const { tab1, tab2, entry } = await twoTabs({ path: `/notebook/${COCONUT}/coconut-v1` });
    await act(async () => seen.go(COCONUT_PATH, { state: { focusVersion: true } }));
    await settle(() => document.activeElement === headingOf(entry));
    barOf(entry).focus();
    failNext(tab2, 'getAllBatches');
    await renameInTab1(tab1, 'Coconut, once', COCONUT);
    await settle(() => errorOf(entry) !== null);
    expect(errorOf(entry)).toBe(PAGE_LOAD_ERROR);
    await renameInTab1(tab1, 'Coconut, twice', COCONUT);
    await settle(() => nameOf(entry) === 'Coconut, twice');
    expect(nameOf(entry)).toBe('Coconut, twice');
    expect(errorOf(entry)).toBeNull();
    expect(document.activeElement).toBe(barOf(entry));
  });

  it.each([
    ['version', 'getVersion', undefined, (entry) => errorOf(entry)?.includes('No recipe found') === true],
    ['recipe', 'getRecipe', undefined, (entry) => errorOf(entry)?.includes('No recipe found') === true],
    ['batch', 'listBatchesForVersion', [], (entry) => entry.container.querySelector('.notebook-log')?.textContent.includes('Not yet churned') === true],
  ])('guard: a change that takes away the %s on screen: the page says so, as a fresh load does', async (_what, method, answer, says) => {
    const { tab1, tab2, entry } = await twoTabs({ path: BATCH_PATH });
    expect(says(entry)).toBe(false);
    tab2[method] = async () => answer;
    await renameInTab1(tab1, 'Coconut, read again', COCONUT);
    await settle(() => says(entry));
    expect(says(entry)).toBe(true);
  });

  it('a Record tasting link to a batch already tasted is spent on arrival: a change that takes the tasting away opens no pen', async () => {
    const { tab1, entry } = await twoTabs({
      beforeOpen: async ({ tab1: other }) => {
        const batch = await other.getBatch(COCONUT_BATCH);
        await other.saveBatch({ ...batch, tasting: (await other.getBatch('coconut-v1-batch-01')).tasting }, { expected: batch });
      },
    });
    await act(async () => seen.go(BATCH_PATH, { state: { startTasting: true } }));
    await settle(() => nameOf(entry) !== null);
    await settle(() => false, 10);
    expect(cancelOf(entry)).toBeNull();
    const batch = await tab1.getBatch(COCONUT_BATCH);
    expect(batch.tasting).not.toBeNull();
    await tab1.saveBatch({ ...batch, tasting: null }, { expected: batch });
    await settle(() => false, 30);
    expect(cancelOf(entry)).toBeNull();
  });

  describe('focus on a control the change takes away goes to the version heading, and the page is not scrolled', () => {
    it('Record batch, when window 2 has recorded one', async () => {
      const { tab1, entry } = await twoTabs();
      const record = buttonByText(entry.container, 'Record batch');
      record.focus();
      const focus = vi.spyOn(HTMLElement.prototype, 'focus');
      const version = await tab1.getVersion(VERSION_ID);
      await tab1.saveBatch(createBatch(version, { churnDate: '2026-12-20' }, null, { id: 'b-new', now: T0, catalog }));
      await settle(() => buttonByText(entry.container, 'Record batch') === null);
      expect(record.isConnected).toBe(false);
      expect(document.activeElement).toBe(headingOf(entry));
      expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
      focus.mockRestore();
    });

    it('guard: below 724, the record act, when the page read again holds a plan', async () => {
      viewportWidth = 393;
      const { tab1, entry } = await twoTabs({ path: COCONUT_PATH });
      const act724 = entry.container.querySelector('.notebook-version__acts .notebook-action');
      act724.focus();
      await tab1.saveDraft(await keptIn(tab1, 'plan', 'typed in window 2'));
      await renameInTab1(tab1, 'Coconut, read again', COCONUT);
      await settle(() => nameOf(entry) === 'Coconut, read again');
      await settle(() => false, 5);
      expect(act724.isConnected).toBe(false);
      expect(document.activeElement).toBe(headingOf(entry));
    });
  });

  describe('below 724 a page read again knows the plan that stands now', () => {
    const draftLine = (entry) => entry.container.querySelector('.notebook-version__draft')?.textContent ?? null;
    const recordAct = (entry) => entry.container.querySelector('.notebook-version__acts .notebook-action');
    async function heldPlan() {
      viewportWidth = 393;
      const windows = await twoTabs({
        path: COCONUT_PATH,
        beforeOpen: async ({ tab1 }) => tab1.saveDraft(await keptIn(tab1, 'plan', 'held first')),
      });
      expect(draftLine(windows.entry)).toContain('held first');
      expect(recordAct(windows.entry)).toBeNull();
      return windows;
    }

    it('guard: a held plan window 2 has deleted is held no more, and widening opens nothing', async () => {
      const { tab1, entry } = await heldPlan();
      await tab1.deleteDraft(COCONUT_V2, 'plan');
      await renameInTab1(tab1, 'Coconut, read again', COCONUT);
      await settle(() => nameOf(entry) === 'Coconut, read again');
      await settle(() => false, 5);
      expect(draftLine(entry)).toBeNull();
      expect(recordAct(entry)).not.toBeNull();
      await setWidth(1280);
      await settle(() => false, 20);
      expect(cancelOf(entry)).toBeNull();
    });

    it('guard: a held plan window 2 has typed more in is held with its new name, and widening opens the new words', async () => {
      const { tab1, entry } = await heldPlan();
      await tab1.saveDraft(await keptIn(tab1, 'plan', 'held second', T1));
      await renameInTab1(tab1, 'Coconut, read again', COCONUT);
      await settle(() => nameOf(entry) === 'Coconut, read again');
      await settle(() => false, 5);
      expect(draftLine(entry)).toContain('held second');
      expect(recordAct(entry)).toBeNull();
      await setWidth(1280);
      await settle(() => penOf(entry) !== null);
      expect(versionName(entry).value).toBe('held second');
    });
  });

  // The record a pen is filled from changes while the page is open, by window 2's save or by another device's.
  async function changeRecords({ tab1, other }, write) {
    if (!other) {
      await write(tab1);
      return;
    }
    const engine = createSync({ repository: other.repository, client: other.client, sleep: async () => {}, locks: null, channel: null });
    await write(other.repository);
    expect((await engine.run('other')).end).toBe('ok');
    engine.dispose();
    await act(async () => {
      await seen.value.run('test');
    });
  }
  const sucrose = (record) => record.rows.find((row) => row.ingredientName === 'Sucrose').portions[0].grams;
  const sucroseTo = (grams) => async (repository) => {
    const version = await repository.getVersion(VERSION_ID);
    const rows = version.rows.map((row) => (row.ingredientName === 'Sucrose' ? { ...row, portions: [{ ...row.portions[0], grams }] } : row));
    await repository.saveVersion({ ...version, rows }, { expected: version });
  };
  const atTheMachine = (words) => async (repository) => {
    const batch = await repository.getBatch(COCONUT_BATCH);
    await repository.saveBatch({ ...batch, churn: { ...batch.churn, atTheMachine: words } }, { expected: batch });
  };
  const sucroseField = (entry) => entry.container.querySelector('[aria-label="Sucrose, grams"]');
  const machineField = (entry) => entry.container.querySelector('[aria-label="At the machine"]');
  const nameIn = (entry) => penOf(entry)?.querySelector('[aria-label="Version name"]') ?? null;
  const pageError = (entry) => entry.container.querySelector('.not-found')?.textContent ?? null;
  // The change is in the store and the page's read of it is out, its last answer held back.
  async function readHeld(windows, write) {
    const gate = holdAll(windows.tab2, 'getRecipe');
    await changeRecords(windows, write);
    await settle(() => gate.called === true);
    return gate;
  }
  // Presses a pen's opener while the read is out: no pen opens yet.
  async function pressAndWait(entry, words) {
    await click(buttonByText(entry.container, words));
    await settle(() => false, 10);
    expect(cancelOf(entry)).toBeNull();
  }
  async function arrive(gate, entry) {
    gate.open();
    await settle(() => cancelOf(entry) !== null);
    await settle(() => false, 5);
  }

  describe.each(TRIGGERS)('a pen asked for while a read is out waits for it and opens on what it brought, after %s', (_name, trigger) => {
    const open = (options = {}) => twoTabs({ withOther: trigger.withOther, ...options });

    it('Next version shows the new gram figure, and Save as new version stores it', async () => {
      const windows = await open();
      const { tab2, entry } = windows;
      const gate = await readHeld(windows, sucroseTo(91));
      await pressAndWait(entry, 'Next version');
      await arrive(gate, entry);
      expect(sucroseField(entry).value).toBe('91');
      await type(nameIn(entry), 'a fork');
      await click(buttonByText(entry.container, 'Save as new version'));
      await settle(() => seen.path !== PAGE_PATH);
      const child = (await tab2.listVersions()).find((version) => version.versionLabel === 'a fork');
      expect(sucrose(child)).toBe(91);
    });

    it('Save over this version keeps the new gram figure', async () => {
      const windows = await open();
      const { tab2, entry } = windows;
      const gate = await readHeld(windows, sucroseTo(91));
      await pressAndWait(entry, 'Next version');
      await arrive(gate, entry);
      await type(nameIn(entry), 'saved over');
      await click(buttonByText(entry.container, 'Save over this version'));
      await settle(() => penOf(entry) === null);
      const stored = await tab2.getVersion(VERSION_ID);
      expect(stored.versionLabel).toBe('saved over');
      expect(sucrose(stored)).toBe(91);
    });

    it('Correct holds the words just saved to the same field, is saved onto that batch, and Cancel goes back to Correct', async () => {
      const windows = await open({ path: BATCH_PATH });
      const { tab2, entry } = windows;
      const gate = await readHeld(windows, atTheMachine('window 2 words'));
      await pressAndWait(entry, 'Correct');
      await arrive(gate, entry);
      expect(machineField(entry).value).toBe('window 2 words');
      await click(cancelOf(entry));
      expect(document.activeElement).toBe(buttonByText(entry.container, 'Correct'));
      await click(buttonByText(entry.container, 'Correct'));
      await settle(() => cancelOf(entry) !== null);
      const stored = await tab2.getBatch(COCONUT_BATCH);
      const saves = vi.spyOn(tab2, 'saveBatch');
      await click(buttonByText(entry.container, 'Save batch'));
      await settle(() => cancelOf(entry) === null);
      expect(saves.mock.calls[0][1].expected).toEqual(stored);
    });

    it('Record tasting, below 724, opens on the batch as the read brought it', async () => {
      viewportWidth = 393;
      const windows = await open({ path: BATCH_PATH });
      const { entry } = windows;
      const gate = await readHeld(windows, atTheMachine('window 2 words'));
      await pressAndWait(entry, 'Record tasting');
      await arrive(gate, entry);
      expect(machineField(entry).value).toBe('window 2 words');
    });

    it('Record batch takes its snapshot from the version as the read brought it', async () => {
      const windows = await open();
      const { tab2, entry } = windows;
      const gate = await readHeld(windows, sucroseTo(91));
      await pressAndWait(entry, 'Record batch');
      await arrive(gate, entry);
      await type(entry.container.querySelector('input[type="date"]'), '2026-12-20');
      await click(buttonByText(entry.container, 'Save batch'));
      await settle(() => seen.path !== PAGE_PATH);
      const [batch] = await tab2.listBatchesForVersion(VERSION_ID);
      expect(sucrose(batch.snapshot)).toBe(91);
    });
  });

  describe.each(TRIGGERS)('bug-pen-opens-on-old-figures-while-rename-open, after %s', (_name, trigger) => {
    it.each([
      ['Next version', PAGE_PATH, sucroseTo(91), (entry) => sucroseField(entry), '91'],
      ['Correct', BATCH_PATH, atTheMachine('window 2 words'), (entry) => machineField(entry), 'window 2 words'],
    ])('%s pressed with Rename open: the pen has the new value, the typed name stands, and the page reads the change once both have closed', async (words, path, write, fieldOf, value) => {
      const windows = await twoTabs({ path, withOther: trigger.withOther });
      const { entry } = windows;
      const old = nameOf(entry);
      await click(buttonByText(bandOf(entry), 'Rename'));
      await type(nameField(entry), 'typed here');
      await changeRecords(windows, write);
      await settle(() => false, 10);
      // The page itself does not follow while the form is open.
      expect(bandOf(entry).querySelector('.notebook-recipe__form')).not.toBeNull();
      await click(buttonByText(entry.container, words));
      await settle(() => fieldOf(entry) !== null);
      expect(fieldOf(entry).value).toBe(value);
      expect(nameField(entry).value).toBe('typed here');
      const pen = penOf(entry) ?? entry.container.querySelector('.batch-margin--pen');
      await click(buttonByText(pen, 'Cancel'));
      expect(nameField(entry).value).toBe('typed here');
      await click(buttonByText(bandOf(entry), 'Cancel'));
      await settle(() => nameOf(entry) !== null);
      await settle(() => false, 10);
      expect(nameOf(entry)).toBe(old);
      expect(noticeOf(entry)).toBe(trigger.notice);
      expect(cancelOf(entry)).toBeNull();
    });
  });

  describe('the press that waits', () => {
    it('two presses: the last one opens, once, and Cancel goes back to its button', async () => {
      const windows = await twoTabs();
      const { entry } = windows;
      const gate = await readHeld(windows, sucroseTo(91));
      await pressAndWait(entry, 'Record batch');
      await pressAndWait(entry, 'Next version');
      await arrive(gate, entry);
      expect(penOf(entry)).not.toBeNull();
      expect(entry.container.querySelector('input[type="date"]')).toBeNull();
      await click(cancelOf(entry));
      expect(document.activeElement).toBe(buttonByText(entry.container, 'Next version'));
      // Nothing is left waiting: the next read opens no pen.
      await renameInTab1(windows.tab1, 'Renamed in tab 1');
      await settle(() => nameOf(entry) === 'Renamed in tab 1');
      await settle(() => false, 10);
      expect(cancelOf(entry)).toBeNull();
    });

    it('Rename opened meanwhile: the pen opens on what the store has, the words typed in Rename stay, and the page reads the recipe once both have closed', async () => {
      const windows = await twoTabs();
      const { tab1, entry } = windows;
      const old = nameOf(entry);
      const gate = await readHeld(windows, sucroseTo(91));
      await pressAndWait(entry, 'Next version');
      await renameInTab1(tab1, 'Renamed in tab 1');
      await click(buttonByText(bandOf(entry), 'Rename'));
      await type(nameField(entry), 'typed here');
      gate.open();
      await settle(() => penOf(entry) !== null);
      expect(sucroseField(entry).value).toBe('91');
      expect(nameField(entry).value).toBe('typed here');
      expect(document.title).toContain(old);
      await click(buttonByText(penOf(entry), 'Cancel'));
      await click(buttonByText(bandOf(entry), 'Cancel'));
      await settle(() => nameOf(entry) === 'Renamed in tab 1');
      expect(nameOf(entry)).toBe('Renamed in tab 1');
      expect(cancelOf(entry)).toBeNull();
    });

    it('with Rename open over a read that was dropped, a press opens the pen on what the store has', async () => {
      const windows = await twoTabs();
      const { entry } = windows;
      const gate = await readHeld(windows, sucroseTo(91));
      await click(buttonByText(bandOf(entry), 'Rename'));
      await type(nameField(entry), 'typed here');
      await click(buttonByText(entry.container, 'Next version'));
      await settle(() => false, 10);
      expect(penOf(entry)).toBeNull();
      gate.open();
      await settle(() => penOf(entry) !== null);
      expect(sucroseField(entry).value).toBe('91');
      expect(nameField(entry).value).toBe('typed here');
    });

    it.each([
      ['Next version', PAGE_PATH, 1280],
      ['Record batch', PAGE_PATH, 1280],
      ['Correct', BATCH_PATH, 1280],
      ['Record tasting', BATCH_PATH, 393],
    ])('%s: focus lands where the same press puts it with nothing to wait for', async (words, path, width) => {
      viewportWidth = width;
      const windows = await twoTabs({ path });
      const { tab1, entry } = windows;
      const focused = () => {
        const element = document.activeElement;
        return [element.tagName, element.getAttribute('type'), element.getAttribute('aria-label'), element.closest('label')?.textContent ?? null];
      };
      await click(buttonByText(entry.container, words));
      await settle(() => false, 5);
      const atOnce = focused();
      expect(atOnce[0]).not.toBe('BODY');
      await click(cancelOf(entry));
      const gate = holdAll(windows.tab2, 'getRecipe');
      await renameInTab1(tab1, 'Read again', path === PAGE_PATH ? RECIPE_ID : COCONUT);
      await settle(() => gate.called === true);
      await pressAndWait(entry, words);
      await arrive(gate, entry);
      expect(focused()).toEqual(atOnce);
    });

    it('a read that fails drops it: the error line shows, and the next read opens no pen', async () => {
      const windows = await twoTabs();
      const { tab1, entry } = windows;
      const gate = await readHeld(windows, sucroseTo(91));
      await pressAndWait(entry, 'Next version');
      gate.fail();
      await settle(() => pageError(entry) !== null);
      expect(pageError(entry)).toBe(PAGE_LOAD_ERROR);
      await renameInTab1(tab1, 'Renamed in tab 1');
      await settle(() => nameOf(entry) === 'Renamed in tab 1');
      await settle(() => false, 10);
      expect(cancelOf(entry)).toBeNull();
    });

    it('a second change before the read lands: it waits for the newer read', async () => {
      const windows = await twoTabs();
      const { tab1, entry } = windows;
      const gate = await readHeld(windows, sucroseTo(91));
      await pressAndWait(entry, 'Next version');
      const second = holdAll(windows.tab2, 'getRecipe');
      await renameInTab1(tab1, 'Renamed in tab 1');
      await settle(() => second.called === true);
      gate.open();
      await settle(() => false, 10);
      expect(cancelOf(entry)).toBeNull();
      await arrive(second, entry);
      expect(nameOf(entry)).toBe('Renamed in tab 1');
      expect(sucroseField(entry).value).toBe('91');
    });

    it('Correct on a batch the read no longer has opens nothing', async () => {
      const windows = await twoTabs({ path: BATCH_PATH });
      const { tab2, entry } = windows;
      const gate = holdAll(tab2, 'getRecipe');
      const batches = tab2.listBatchesForVersion.bind(tab2);
      tab2.listBatchesForVersion = async () => [];
      await changeRecords(windows, atTheMachine('window 2 words'));
      await settle(() => gate.called === true);
      await pressAndWait(entry, 'Correct');
      gate.open();
      await settle(() => false, 20);
      expect(entry.container.querySelector('.notebook-log').textContent).toContain('Not yet churned');
      expect(cancelOf(entry)).toBeNull();
      // The press is spent: the next read, which has the batch again, opens nothing.
      tab2.listBatchesForVersion = batches;
      await renameInTab1(windows.tab1, 'Coconut, read again', COCONUT);
      await settle(() => nameOf(entry) === 'Coconut, read again');
      await settle(() => false, 10);
      expect(buttonByText(entry.container, 'Correct')).not.toBeNull();
      expect(cancelOf(entry)).toBeNull();
    });

    it('Record tasting on a batch tasted meanwhile opens nothing', async () => {
      viewportWidth = 393;
      const windows = await twoTabs({ path: BATCH_PATH });
      const { entry } = windows;
      const gate = await readHeld(windows, async (repository) => {
        const batch = await repository.getBatch(COCONUT_BATCH);
        await repository.saveBatch({ ...batch, tasting: (await repository.getBatch('coconut-v1-batch-01')).tasting }, { expected: batch });
      });
      await pressAndWait(entry, 'Record tasting');
      gate.open();
      await settle(() => false, 20);
      expect(buttonByText(entry.container, 'Record another')).not.toBeNull();
      expect(cancelOf(entry)).toBeNull();
    });

    it('a read of the page\'s own that is older than a press\'s does not land over it', async () => {
      viewportWidth = 393;
      const windows = await twoTabs({ path: BATCH_PATH });
      const { tab1, tab2, entry } = windows;
      const gate = holdNext(tab2, 'getRecipe');
      await renameInTab1(tab1, 'Coconut, read again', COCONUT);
      await settle(() => gate.called === true);
      // A save the page is never told of, after its read had the batches.
      const untold = createRepository();
      const batch = await untold.getBatch(COCONUT_BATCH);
      await untold.saveBatch({ ...batch, tasting: (await untold.getBatch('coconut-v1-batch-01')).tasting }, { expected: batch });
      await click(buttonByText(entry.container, 'Record tasting'));
      await settle(() => buttonByText(entry.container, 'Record tasting') === null);
      gate.open();
      await settle(() => false, 10);
      expect(buttonByText(entry.container, 'Record tasting')).toBeNull();
      expect(buttonByText(entry.container, 'Record another')).not.toBeNull();
    });

    it('below 724, a plan window 2 kept meanwhile holds it: the read brings the plan, and no pen opens', async () => {
      viewportWidth = 393;
      const windows = await twoTabs();
      const { tab1, entry } = windows;
      const version = await tab1.getVersion(VERSION_ID);
      await tab1.saveDraft(buildDraftRecord({ versionId: VERSION_ID, kind: 'plan', payload: penDraftFromVersion(version), penOpenedAt: T0, now: T0 }));
      const gate = await readHeld(windows, sucroseTo(91));
      await pressAndWait(entry, 'Record batch');
      gate.open();
      await settle(() => false, 20);
      expect(entry.container.querySelector('.notebook-version__draft')).not.toBeNull();
      expect(cancelOf(entry)).toBeNull();
    });

    it('leaving the page drops it', async () => {
      const windows = await twoTabs();
      const { entry } = windows;
      const gate = await readHeld(windows, sucroseTo(91));
      await pressAndWait(entry, 'Next version');
      await act(async () => seen.go(`/notebook/${RECIPE_ID}/standard-base-v1`));
      await settle(() => entry.container.querySelector('.notebook') !== null);
      gate.open();
      await settle(() => false, 20);
      expect(cancelOf(entry)).toBeNull();
      await act(async () => seen.go(PAGE_PATH));
      await settle(() => false, 20);
      expect(cancelOf(entry)).toBeNull();
    });
  });

  describe("the kept draft's pen waits for the read too", () => {
    // The page's own draft is being read and so is a change.
    async function bothOut(kind, path, beforePage = () => {}) {
      let draftGate;
      const windows = await twoTabs({
        path,
        beforeOpen: async ({ tab1, tab2 }) => {
          await tab1.saveDraft(await keptIn(tab1, kind, 'its own words'));
          draftGate = holdNext(tab2, 'getDraft');
          beforePage(tab2);
        },
      });
      const gate = holdAll(windows.tab2, 'getRecipe');
      await renameInTab1(windows.tab1, 'Coconut, read again', COCONUT);
      await settle(() => gate.called === true);
      // The draft is read while the change is still out: no pen yet.
      draftGate.open();
      await settle(() => false, 10);
      expect(cancelOf(windows.entry)).toBeNull();
      return { ...windows, gate };
    }

    it('a Correct draft of a batch the read brings is judged against that batch: it opens, and is not deleted', async () => {
      // The page's first read comes before the batch is on this device.
      const { tab2, entry, gate } = await bothOut('amend', BATCH_PATH, (page) => {
        const batches = page.listBatchesForVersion.bind(page);
        page.listBatchesForVersion = async () => {
          page.listBatchesForVersion = batches;
          return [];
        };
      });
      expect(await tab2.getDraft(COCONUT_V2)).toBeDefined();
      await arrive(gate, entry);
      expect(machineField(entry).value).toBe('its own words');
      expect(await tab2.getDraft(COCONUT_V2)).toBeDefined();
    });

    it('the read fails: no pen opens on records nobody could read, the error line shows, and the kept words stay until a press brings them back', async () => {
      const { tab1, entry, gate } = await bothOut('plan', COCONUT_PATH);
      gate.fail();
      await settle(() => pageError(entry) !== null);
      await settle(() => false, 10);
      expect(pageError(entry)).toBe(PAGE_LOAD_ERROR);
      expect(cancelOf(entry)).toBeNull();
      expect((await tab1.getDraft(COCONUT_V2)).payload.versionLabel).toBe('its own words');
      await renameInTab1(tab1, 'Coconut, once more', COCONUT);
      await settle(() => nameOf(entry) === 'Coconut, once more');
      await click(buttonByText(entry.container, 'Next version'));
      await settle(() => penOf(entry) !== null);
      expect(nameIn(entry).value).toBe('its own words');
    });

    it('a Correct draft is saved over the batch as its typing found it, so what the read brought in the same part is a change made twice', async () => {
      let draftGate;
      let found;
      const { tab1, tab2, entry } = await twoTabs({
        path: BATCH_PATH,
        beforeOpen: async ({ tab1: other, tab2: page }) => {
          found = await other.getBatch(COCONUT_BATCH);
          await other.saveDraft(await keptIn(other, 'amend', 'its own words'));
          draftGate = holdNext(page, 'getDraft');
        },
      });
      const gate = await readHeld({ tab1, tab2 }, atTheMachine('window 2 words'));
      draftGate.open();
      await settle(() => false, 10);
      expect(cancelOf(entry)).toBeNull();
      await arrive(gate, entry);
      const stored = await tab2.getBatch(COCONUT_BATCH);
      const saves = vi.spyOn(tab2, 'saveBatch');
      await click(buttonByText(entry.container, 'Save batch'));
      await settle(() => cancelOf(entry) === null);
      expect(stored.churn.atTheMachine).toBe('window 2 words');
      expect(saves.mock.calls[0][1].expected).toEqual({ ...stored, churn: found.churn });
    });

    it('Rename opened meanwhile: the pen opens with its words beside the form', async () => {
      const { entry, gate } = await bothOut('plan', COCONUT_PATH);
      await click(buttonByText(bandOf(entry), 'Rename'));
      gate.open();
      await settle(() => penOf(entry) !== null);
      expect(nameIn(entry).value).toBe('its own words');
    });

    it('Next version pressed while the draft waits: the kept words open, not a fresh pen', async () => {
      const { entry, gate } = await bothOut('plan', COCONUT_PATH);
      await pressAndWait(entry, 'Next version');
      await arrive(gate, entry);
      expect(nameIn(entry).value).toBe('its own words');
      expect(noticeOf(entry)).toBe(DRAFT_KEPT_STATUS);
    });
  });

  // Cancel deletes the kept draft, and the read of the change that waited under the pen starts in the same press. A
  // list of drafts read before that delete would put the cancelled draft back: Edit would stay away, and below 724 a
  // plan would read as held. The page asks for the delete first, so the store answers in that order by itself; the
  // other two tests of each trigger hold the delete back, to force the other order.
  describe.each(TRIGGERS)('Cancel over a change that waited under the pen, from %s', (_name, trigger) => {
    async function changeUnderPen() {
      // A first version with no batch, so that Edit is offered; the seed has none.
      const windows = await twoTabs({
        path: '/notebook/editable/editable-v1',
        withOther: trigger.withOther,
        beforeOpen: async ({ tab1 }) => {
          const version = await tab1.getVersion('olive-oil-ice-cream-v1');
          const recipe = await tab1.getRecipe('olive-oil-ice-cream');
          await tab1.createRecipeWithVersion({
            recipe: { ...recipe, id: 'editable', name: 'Editable' },
            version: { ...version, id: 'editable-v1', recipeId: 'editable', sheetCode: 'ZZZZ-2222' },
          });
        },
      });
      const { tab2, entry, other } = windows;
      // The other device takes the new recipe before it renames it.
      if (other) {
        const engine = createSync({ repository: other.repository, client: other.client, sleep: async () => {}, locks: null, channel: null });
        expect((await engine.run('other')).end).toBe('ok');
        engine.dispose();
      }
      expect(buttonByText(entry.container, 'Edit')).not.toBeNull();
      const before = nameOf(entry);
      await click(buttonByText(entry.container, 'Next version'));
      await settle(() => penOf(entry) !== null);
      await type(versionName(entry), 'less milk');
      // Past the 250 ms debounce, so the draft is stored.
      await settle(() => false, 40);
      expect(await tab2.getDraft('editable-v1')).toBeDefined();
      await trigger.change(windows, 'Renamed under the pen', 'editable');
      await settle(() => false, 10);
      expect(nameOf(entry)).toBe(before);
      return windows;
    }
    // Presses Cancel with the delete held back until the read has had the store's answer for the drafts, or has waited
    // for the delete. The read's last answer is held until the delete is done with.
    async function cancelBeforeTheDelete({ tab2, entry }) {
      let release;
      const held = new Promise((resolve) => {
        release = resolve;
      });
      const real = tab2.deleteDraft.bind(tab2);
      tab2.deleteDraft = async (...args) => {
        await held;
        return real(...args);
      };
      const last = holdAll(tab2, 'getRecipe');
      await click(buttonByText(penOf(entry), 'Cancel'));
      await settle(() => false, 10);
      release();
      await settle(() => false, 10);
      last.open();
    }
    const shown = async (entry) => {
      await settle(() => nameOf(entry) === 'Renamed under the pen');
      await settle(() => false, 10);
      expect(nameOf(entry)).toBe('Renamed under the pen');
      expect(penOf(entry)).toBeNull();
    };

    it('guard: the new name shows, Edit is back and the store holds no draft', async () => {
      const { tab2, entry } = await changeUnderPen();
      await click(buttonByText(penOf(entry), 'Cancel'));
      await shown(entry);
      expect(buttonByText(entry.container, 'Edit')).not.toBeNull();
      expect(await tab2.getDraft('editable-v1')).toBeUndefined();
    });

    it('the delete made after the read has started: Edit is back and the store holds no draft', async () => {
      const windows = await changeUnderPen();
      const { tab2, entry } = windows;
      await cancelBeforeTheDelete(windows);
      await shown(entry);
      expect(buttonByText(entry.container, 'Edit')).not.toBeNull();
      expect(await tab2.getDraft('editable-v1')).toBeUndefined();
    });

    it('the same below 724: the cancelled plan is not held', async () => {
      const windows = await changeUnderPen();
      const { tab2, entry } = windows;
      await setWidth(393);
      await cancelBeforeTheDelete(windows);
      await shown(entry);
      expect(entry.container.querySelector('.notebook-version__draft')).toBeNull();
      expect(entry.container.querySelector('.notebook-version__acts .notebook-action')).not.toBeNull();
      expect(await tab2.getDraft('editable-v1')).toBeUndefined();
    });
  });
});


describe('261225-041: a good Import made in this window', () => {
  const withBatch = async (repository) => {
    const file = JSON.parse(JSON.stringify(await repository.exportAll()));
    const model = file.batches[0];
    file.batches.push({ ...structuredClone(model), id: 'from-file', versionId: VERSION_ID });
    return file;
  };
  it('the version page on screen shows the batch it added, and says nothing itself', async () => {
    const { tab2, entry } = await twoTabs();
    expect(buttonByText(entry.container, 'Correct')).toBe(null);
    expect((await tab2.importAll(await withBatch(tab2))).ok).toBe(true);
    await settle(() => buttonByText(entry.container, 'Correct') !== null);
    expect(buttonByText(entry.container, 'Correct')).not.toBe(null);
    expect(noticeOf(entry)).toBe('');
  });
  it('an untouched form stays open, and the page shows the batch once it closes', async () => {
    const { tab2, entry } = await twoTabs();
    await click(buttonByText(entry.container, 'Next version'));
    await settle(() => penOf(entry) !== null);
    const form = penOf(entry);
    expect((await tab2.importAll(await withBatch(tab2))).ok).toBe(true);
    await settle(() => false, 30);
    expect(penOf(entry)).toBe(form);
    expect(buttonByText(entry.container, 'Correct')).toBe(null);
    await click(buttonByText(form, 'Cancel'));
    await settle(() => buttonByText(entry.container, 'Correct') !== null);
    expect(buttonByText(entry.container, 'Correct')).not.toBe(null);
  });
});

describe('17.1-02: the recipe page follows what another window imported or kept', () => {
  // An Import only adds, and the four core scales are all there, so what it can bring a new batch is a tasting problem.
  const PROBLEM = 'Freezer burn';
  const importInTab1 = async (tab1) => {
    const file = JSON.parse(JSON.stringify(await tab1.exportAll()));
    file.problems.push({ id: 'freezer-burn', name: PROBLEM, order: 5 });
    expect((await tab1.importAll(file)).added.problems).toBe(1);
  };
  // 70 turns of 10 ms is past the 300 ms the page waits before it listens to another window.
  it.each([['pressed once the page has had time to hear', 70], ['pressed at once', 0]])(
    'bug-batch-misses-scale-imported-elsewhere: a batch started after tab 1\'s Import has what it brought, %s',
    async (_name, turns) => {
      const { tab1, tab2, entry } = await twoTabs();
      const before = (await tab2.listBatchesForVersion(VERSION_ID)).map((batch) => batch.id);
      await importInTab1(tab1);
      await settle(() => false, turns);
      await click(buttonByText(entry.container, 'Record batch'));
      await settle(() => buttonByText(entry.container, 'Save batch') !== null);
      await click(buttonByText(entry.container, 'Add tasting'));
      await settle(() => false, 10);
      expect(buttonByText(entry.container, PROBLEM)).not.toBeNull();
      await type(entry.container.querySelector('input[type="date"]'), '2026-12-20');
      await click(buttonByText(entry.container, 'Save batch'));
      await settle(() => buttonByText(entry.container, 'Save batch') === null);
      const saved = (await tab2.listBatchesForVersion(VERSION_ID)).filter((batch) => !before.includes(batch.id));
      expect(saved).toHaveLength(1);
      expect(saved[0].snapshot.coreProblems).toContain(PROBLEM);
    },
  );

  // The read every opening now makes of the seed tables is no new way to be shut out: a form opened without them
  // before, and opens on what the window holds. A kept batch or edit, judged on them, fails as it did.
  it('the seed tables cannot be read: Record batch opens all the same', async () => {
    const { tab2, entry } = await twoTabs();
    vi.spyOn(tab2, 'listScales').mockRejectedValue(new Error('read failed'));
    await click(buttonByText(entry.container, 'Record batch'));
    await settle(() => buttonByText(entry.container, 'Save batch') !== null);
    expect(buttonByText(entry.container, 'Save batch')).not.toBeNull();
    expect(noticeOf(entry)).toBe('');
  });

  // Edit is offered on a first version with no batch, which the seed has none of: one is added before the page opens.
  const EDITABLE = 'editable-v1';
  const addEditable = async ({ tab1 }) => {
    const file = JSON.parse(JSON.stringify(await tab1.exportAll()));
    const recipe = await tab1.getRecipe('olive-oil-ice-cream');
    const version = await tab1.getVersion('olive-oil-ice-cream-v1');
    file.recipes.push({ ...recipe, id: 'editable', name: 'Editable' });
    file.versions.push({ ...version, id: EDITABLE, recipeId: 'editable', sheetCode: 'ZZZZ-2222' });
    expect((await tab1.importAll(file)).added.versions).toBe(1);
  };
  const editable = () => twoTabs({ path: `/notebook/editable/${EDITABLE}`, beforeOpen: addEditable });
  const planFor = async (tab) =>
    buildDraftRecord({ versionId: EDITABLE, kind: 'plan', payload: { ...penDraftFromVersion(await tab.getVersion(EDITABLE)), versionLabel: 'kept in tab 1' }, penOpenedAt: T0, now: T0 });

  it('tab 1 keeps a draft of the version on screen: the page is read again, opens no form, and Edit goes', async () => {
    const { tab1, entry } = await editable();
    expect(buttonByText(entry.container, 'Edit')).not.toBeNull();
    await tab1.saveDraft(await planFor(tab1));
    await settle(() => buttonByText(entry.container, 'Edit') === null);
    await settle(() => false, 10);
    expect(buttonByText(entry.container, 'Edit')).toBeNull();
    expect(cancelOf(entry)).toBeNull();
    expect(noticeOf(entry)).toBe('');
  });

  it('with a form open here nothing moves until it closes', async () => {
    const { tab1, tab2, entry } = await editable();
    await click(buttonByText(bandOf(entry), 'Rename'));
    await settle(() => nameField(entry) !== null);
    await type(nameField(entry), 'typed here');
    const edit = buttonByText(entry.container, 'Edit');
    const reads = vi.spyOn(tab2, 'getVersion');
    await tab1.saveDraft(await planFor(tab1));
    await settle(() => false, 70);
    expect(reads).not.toHaveBeenCalled();
    expect(nameField(entry).value).toBe('typed here');
    expect(buttonByText(entry.container, 'Edit')).toBe(edit);
    await click(buttonByText(bandOf(entry), 'Cancel'));
    await settle(() => buttonByText(entry.container, 'Edit') === null);
    await settle(() => false, 10);
    expect(buttonByText(entry.container, 'Edit')).toBeNull();
    expect(cancelOf(entry)).toBeNull();
  });
});
