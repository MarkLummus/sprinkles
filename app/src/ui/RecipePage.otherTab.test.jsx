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
function RouteProbe() {
  seen.path = useLocation().pathname;
  seen.go = useNavigate();
  return <Outlet context={0} />;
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
    const { tab1, entry } = await twoTabs();
    const node = entry.container.querySelector('.notebook-recipe__name');
    const other = await tab1.getRecipe('coconut');
    await tab1.saveRecipe({ ...other, name: 'Coconut renamed in tab 1' }, { expected: other });
    await settle(() => false, 20);
    expect(entry.container.querySelector('.notebook-recipe__name')).toBe(node);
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
    change: async ({ tab1 }, name) => renameInTab1(tab1, name, COCONUT),
  }],
  ["another device's change", {
    withOther: true,
    notice: UPDATED_NOTICE,
    change: async ({ other }, name) => {
      const engine = createSync({ repository: other.repository, client: other.client, sleep: async () => {}, locks: null, channel: null });
      const recipe = await other.repository.getRecipe(COCONUT);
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

  it('two re-reads, the second before the first page has read its version: still no pen', async () => {
    const { tab1, tab2, entry } = await twoTabs({ path: COCONUT_PATH });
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
    await settle(() => nameOf(entry) === null);
    await settle(() => false, 5);
    expect(nameOf(entry)).toBeNull();
    await renameInTab1(tab1, 'Coconut, twice', COCONUT);
    await settle(() => false, 5);
    open();
    await settle(() => nameOf(entry) === 'Coconut, twice');
    await settle(() => false, 40);
    expect(nameOf(entry)).toBe('Coconut, twice');
    expect(cancelOf(entry)).toBeNull();
    expect(await tab1.getDraft(COCONUT_V2)).toEqual(kept);
  });

  // The first getDraft of the page waits on a gate; every later one goes through.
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

  it('guard: a page still reading its own kept draft when a change lands opens it on the page read again', async () => {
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
    await settle(() => cancelOf(entry) !== null);
    expect(nameOf(entry)).toBe('Coconut, read again');
    expect(cancelOf(entry)).not.toBeNull();
    expect(penOf(entry).querySelector('[aria-label="Version name"]').value).toBe('its own words');
    release();
    await settle(() => false, 10);
    expect(cancelOf(entry)).not.toBeNull();
  });

  it('guard: a page reached from a settled one and still reading its own kept draft opens it on the page read again', async () => {
    const { tab1, tab2, entry } = await twoTabs({ path: `/notebook/${COCONUT}/coconut-v1` });
    await tab1.saveDraft(await keptIn(tab1, 'plan', 'its own words'));
    const release = gateFirstGetDraft(tab2);
    await act(async () => seen.go(COCONUT_PATH));
    await settle(() => false, 10);
    expect(cancelOf(entry)).toBeNull();
    await renameInTab1(tab1, 'Coconut, read again', COCONUT);
    await settle(() => cancelOf(entry) !== null);
    expect(cancelOf(entry)).not.toBeNull();
    release();
    await settle(() => false, 10);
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
