// @vitest-environment jsdom
//
// 17-10 (SYNC-05, SIGN-04, CLASH-02, SYNC-08): the sync state in the bar. A joined device's Shell stands the Bar
// status item in every state plan 17-02's barLine answers, says the item's words aloud once per change through
// spokenLine, and lifts storeRevision when a pull lands. Two kinds of test live here: a real DeviceStateProvider
// over a real IndexedDB (fake-indexeddb) and the protocol-true fake central store, as Shell.behind.test.jsx has it,
// for what a device does end to end; and the DeviceStateContext handed a built `sync` state, for each of the
// engine's states, so every line barLine orders can be put on the bar at will. Nothing here is a browser: jsdom has
// no layout, so the widths and the header's height are read from shell.css by shell.test.js and conformed by plan
// 17-15.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { StrictMode, act, useContext, useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { Link, MemoryRouter, Routes, Route, useOutletContext } from 'react-router';

const box = vi.hoisted(() => ({ repo: null }));
vi.mock('../store/repository.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, repository: new Proxy({}, { get: (_, key) => box.repo[key] }) };
});

import { createRepository } from '../store/repository.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { DATA_VERSION } from '../domain/dataVersion.js';
import { fakeCentral } from '../../tests/fake-central.js';
import { createClient } from '../central/client.js';
import { runFirstCopy } from '../central/firstCopy.js';
import { startNewBuildWatch } from '../offline/newBuild.js';
import { Shell } from './Shell.jsx';
import { DeviceStateProvider } from './DeviceState.jsx';
import { DeviceStateContext } from './deviceStateContext.js';
import { ShellUpdateContext } from './shellUpdate.js';
import { CatalogFixture } from './catalog.fixtures.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let width = 1366;
let originalMatchMedia;
function installMatchMedia(initialWidth) {
  width = initialWidth;
  originalMatchMedia = window.matchMedia;
  window.matchMedia = (query) => ({
    media: query,
    get matches() {
      const max = query.match(/max-width:\s*([\d.]+)px/);
      const min = query.match(/min-width:\s*([\d.]+)px/);
      if (max) return width <= Number(max[1]);
      if (min) return width >= Number(min[1]);
      return false;
    },
    addEventListener() {},
    removeEventListener() {},
  });
}

let current = null;
let stopWatch = () => {};
let fakeSW;
let onlineSpy = null;

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  fakeSW = { calls: [], registerSW: (options) => (fakeSW.calls.push(options), vi.fn()) };
  stopWatch = startNewBuildWatch(fakeSW.registerSW, { doc: new EventTarget(), win: new EventTarget() });
});

afterEach(async () => {
  if (current) {
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
  }
  stopWatch();
  if (originalMatchMedia === undefined) delete window.matchMedia;
  else window.matchMedia = originalMatchMedia;
  originalMatchMedia = undefined;
  onlineSpy = null;
  vi.restoreAllMocks();
});

async function joinedDevice() {
  const repository = createRepository();
  for (const name of ['machines', 'styles', 'scales', 'problems']) await repository.seedTableIfEmpty(name, SEED_CATALOG[name]);
  const copy = await runFirstCopy({
    repository,
    client: createClient({ transport: fakeCentral(), timeoutMs: 1000 }),
    limit: 10,
    secureContext: false,
  });
  expect(copy.end).toBe('ready');
  return repository;
}

// Plan 17-13 moved the provider-backed tests here: the provider's open run would send what waits and clear a stored
// failed state, so a test that reads the words a device opens with takes the sync lease for another owner first.
// jsdom has no navigator.locks, so the engine takes the lease row, finds it held and ends the open run busy at once:
// no request, no flag set, no further run (a busy end sets none, plan 17-08), so the words stand for as long as the
// test takes to read them.
async function holdSyncLease(repository) {
  expect(await repository.takeSyncLease('another tab', Date.now(), 60000)).toBe(true);
}

// A central store that is not ahead of this build, and a spy on what is asked of it.
function spyTransport({ ahead = false } = {}) {
  const central = fakeCentral(ahead ? { dataVersion: DATA_VERSION + 1 } : {});
  const sent = [];
  const transport = async (path, init) => {
    sent.push({ method: init?.method ?? 'GET', path });
    return central(path, init);
  };
  return { transport, sent };
}

// What the Shell's routed pages read: the update context and the outlet's store revision, recorded for the tests.
const seen = { update: null, revisions: [] };
function Home() {
  seen.update = useContext(ShellUpdateContext);
  const revision = useOutletContext();
  useEffect(() => {
    seen.revisions.push(revision);
  }, [revision]);
  return (
    <p>
      Home page <Link to="/this-device">to the device</Link>
    </p>
  );
}

function shellTree() {
  return (
    <CatalogFixture>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<Shell />}>
            <Route path="/" element={<Home />} />
            <Route path="/this-device" element={<p>This device page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </CatalogFixture>
  );
}

// The Shell under a real DeviceStateProvider, as main.jsx mounts it.
async function mountWithProvider({ repository, transport, initialWidth = 1366, strict = false }) {
  installMatchMedia(initialWidth);
  box.repo = repository;
  seen.update = null;
  seen.revisions = [];
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  const client = createClient({ transport, timeoutMs: 1000 });
  const tree = (
    <DeviceStateProvider repository={repository} client={client}>
      {shellTree()}
    </DeviceStateProvider>
  );
  await act(async () => {
    root.render(strict ? <StrictMode>{tree}</StrictMode> : tree);
  });
  return container;
}

// The engine's whole state, as getState answers it, with the fields a test names put over the resting ones.
function engineState(over = {}) {
  return {
    running: false,
    sending: false,
    sendingCount: 0,
    waiting: 0,
    lookAt: 0,
    offline: false,
    signedOut: false,
    failed: false,
    behind: false,
    lastSentAt: null,
    lastCheckedAt: null,
    lastResult: null,
    applied: { revision: 0, recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] },
    ...over,
  };
}

// The Shell with the DeviceStateContext handed a value, so each engine state can be put on the bar. `known` is
// true unless a test says otherwise; `behind` is the context's own field (the open check's answer or the engine's).
function contextValue({ sync = engineState(), known = true, behind } = {}) {
  return { behind: behind ?? sync.behind, waiting: sync.waiting, known, sync, run: async () => {} };
}

async function mountWithContext(value, { initialWidth = 1366 } = {}) {
  installMatchMedia(initialWidth);
  box.repo = createRepository();
  seen.update = null;
  seen.revisions = [];
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root, render: (next) => root.render(<DeviceStateContext value={next}>{shellTree()}</DeviceStateContext>) };
  await act(async () => {
    current.render(value);
  });
  return container;
}

async function show(value) {
  await act(async () => {
    current.render(value);
  });
}

async function settled(until, { turns = 400 } = {}) {
  for (let turn = 0; turn < turns; turn += 1) {
    if (until()) return;
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
  }
  throw new Error('the screen did not reach the expected state');
}

const tools = (container) => container.querySelector('.shell__tools');
const item = (container) => container.querySelector('.shell__tools > a.sc-status');
const region = (container) => container.querySelector('.shell > p.visually-hidden[role="status"]');
const spansOf = (container) => [...region(container).querySelectorAll(':scope > span')].map((span) => span.textContent);
// What the eye reads in the item: the hidden lead name left out, the second phrase kept (the library hides it by CSS below 984).
const words = (link) => [...link.childNodes].filter((node) => !node.classList?.contains('sc-status__name') && node.nodeName !== 'svg').map((node) => node.textContent).join('');

// Watches the region for what a screen reader hears: a span added to it, or the words of a span that stands
// changed. Text swapped in place is heard as an addition to a polite region, as a new span is.
function watchRegion(container) {
  const heard = [];
  const collect = (records) => {
    for (const record of records) {
      if (record.type === 'characterData') {
        if (record.target.textContent !== '') heard.push(record.target.textContent);
      } else {
        for (const node of record.addedNodes) if (node.textContent !== '') heard.push(node.textContent);
      }
    }
  };
  const observer = new MutationObserver(collect);
  observer.observe(region(container), { childList: true, subtree: true, characterData: true });
  return {
    heard() {
      collect(observer.takeRecords());
      return [...heard];
    },
    stop() {
      observer.disconnect();
    },
  };
}

describe('a joined device with changes waiting (SYNC-05)', () => {
  it('two changes waiting: the item reads "2 changes waiting" first in the tools, and the region says "2 changes waiting." once', async () => {
    const repository = await joinedDevice();
    const { transport } = spyTransport();
    await holdSyncLease(repository); // plan 17-13 moved this test: the open run ends busy and sends nothing
    const container = await mountWithProvider({ repository, transport });
    await settled(() => item(container));
    expect(item(container).textContent).toBe('This device, Up to date');
    const heardFrom = watchRegion(container);

    const [version] = await repository.listVersions();
    await act(async () => {
      await repository.saveVersion({ ...version, reason: 'a Save on a joined device' });
    });
    const [batch] = await repository.getAllBatches();
    await act(async () => {
      await repository.saveBatch({ ...batch, notes: 'a second change waiting' });
    });
    await settled(() => item(container).textContent === 'This device, 2 changes waiting');
    expect(tools(container).firstElementChild).toBe(item(container));
    expect(item(container).getAttribute('data-status')).toBe('waiting');
    expect(item(container).getAttribute('href')).toBe('/this-device');
    expect(region(container).textContent).toBe('2 changes waiting.');
    // "2 changes waiting." is said exactly once; the one before it, when the engine's read caught the first save alone,
    // is a different line of words.
    const heard = heardFrom.heard();
    expect(heard.filter((line) => line === '2 changes waiting.')).toHaveLength(1);
    expect(heard.at(-1)).toBe('2 changes waiting.');
    heardFrom.stop();
  });

  it('a re-render with the same state says nothing new', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ waiting: 2 }) }));
    expect(spansOf(container)).toEqual(['2 changes waiting.']);
    const heardFrom = watchRegion(container);
    const firstSpan = region(container).querySelector('span');
    await show(contextValue({ sync: engineState({ waiting: 2 }) }));
    await show(contextValue({ sync: engineState({ waiting: 2, lastCheckedAt: 5 }) }));
    expect(heardFrom.heard()).toEqual([]);
    expect(region(container).querySelector('span')).toBe(firstSpan);
    expect(region(container).textContent).toBe('2 changes waiting.');
    heardFrom.stop();
  });

  it('with no provider the bar is as before: no item and nothing said', async () => {
    installMatchMedia(1366);
    box.repo = createRepository();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    current = { container, root };
    await act(async () => {
      root.render(shellTree());
    });
    expect(item(container)).toBeNull();
    expect(region(container).textContent).toBe('');
  });
});

describe('the Shell hands pages whether a build is offered (plan 17-11 reads it below 724)', () => {
  it('ShellUpdateContext holds offered beside shown, busy, refused and press, false until a build waits and true after', async () => {
    const container = await mountWithContext(contextValue());
    expect(container.querySelector('.shell__main').textContent).toContain('Home page');
    expect(Object.keys(seen.update).sort()).toEqual(['busy', 'offered', 'press', 'refused', 'shown']);
    expect(seen.update.offered).toBe(false);
    await act(async () => {
      fakeSW.calls[0].onNeedRefresh();
    });
    expect(seen.update.offered).toBe(true);
    expect(seen.update.shown).toBe(true);
  });
});

// The nine lines of the bar, one per state barLine answers, put on the bar through a built engine state.
describe('each of the nine lines renders with its state and phrases, as barLine orders them', () => {
  const LINES = [
    ['offline', { offline: true, waiting: 3 }, 'offline', 'Offline · 3 waiting'],
    ['signedOut', { signedOut: true, waiting: 3 }, 'attention', 'Sign in again · 3 waiting'],
    ['failed with changes waiting', { failed: true, waiting: 3 }, 'attention', "Couldn't send · 3 waiting"],
    ['failed with nothing waiting', { failed: true, waiting: 0 }, 'attention', "Couldn't check"],
    ['lookAt', { lookAt: 3, waiting: 12 }, 'attention', '3 things to look at · 12 waiting'],
    ['sending', { sending: true, waiting: 3 }, 'sending', 'Sending'],
    ['waiting', { waiting: 3 }, 'waiting', '3 changes waiting'],
    ['up to date', {}, 'up-to-date', 'Up to date'],
    ['behind', { behind: true, waiting: 1 }, 'attention', 'Update needed · 1 waiting'],
  ];

  for (const [label, over, state, text] of LINES) {
    it(`${label}: "${text}", state ${state}, first in the tools, leading to /this-device`, async () => {
      const container = await mountWithContext(contextValue({ sync: engineState(over) }));
      expect(item(container).getAttribute('data-status')).toBe(state);
      expect(item(container).textContent).toBe(`This device, ${text}`);
      expect(item(container).getAttribute('href')).toBe('/this-device');
      expect(tools(container).firstElementChild).toBe(item(container));
    });
  }

  it('the second phrase rides in the name at every width, so the name stays whole', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ behind: true, waiting: 1 }) }));
    expect(item(container).querySelector('.sc-status__second').textContent).toBe(' · 1 waiting');
    expect(item(container).textContent).toBe('This device, Update needed · 1 waiting');
  });

  it('the count is given in full, never with a cap, and no phrase barLine does not answer ever stands (T-17-31 neighbour)', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ waiting: 1234 }) }));
    expect(item(container).textContent).toBe('This device, 1234 changes waiting');
    expect(item(container).textContent).not.toMatch(/99\+/);
  });
});

describe("Couldn't check in the bar (sketch 021 decisions 15 and 17, couldnt-check.html)", () => {
  it("failed with nothing waiting reads Couldn't check, attention, no second phrase, its name 'This device, Couldn't check', and the region says \"Couldn't check.\" once; a second run that fails says nothing more", async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ failed: true }) }));
    expect(item(container).getAttribute('data-status')).toBe('attention');
    expect(item(container).querySelector('.sc-status__second')).toBeNull();
    expect(item(container).textContent).toBe("This device, Couldn't check");
    expect(spansOf(container)).toEqual(["Couldn't check."]);
    const heardFrom = watchRegion(container);
    // A run starts, runs past 500 ms, and fails again: the item and the region do not move.
    await show(contextValue({ sync: engineState({ failed: true, running: true }) }));
    await show(contextValue({ sync: engineState({ failed: true, running: true, sending: true }) }));
    expect(words(item(container))).toBe("Couldn't check");
    expect(item(container).getAttribute('data-status')).toBe('attention');
    await show(contextValue({ sync: engineState({ failed: true, running: false }) }));
    expect(heardFrom.heard()).toEqual([]);
    expect(spansOf(container)).toEqual(["Couldn't check."]);
    heardFrom.stop();
  });

  it('a device whose stored failed state is true renders no status item until the device state is known, then Couldn\'t check, and never Up to date on the way', async () => {
    const repository = await joinedDevice();
    await repository.recordSyncOutcome({ failed: true });
    await holdSyncLease(repository); // plan 17-13 moved this test: an open run that goes through would clear the stored failed state
    let answer;
    const central = fakeCentral();
    const hold = new Promise((resolve) => (answer = resolve));
    const transport = async (path, init) => {
      await hold;
      return central(path, init);
    };
    const container = await mountWithProvider({ repository, transport });
    const seenTexts = [];
    const observer = new MutationObserver(() => seenTexts.push(tools(container).textContent));
    observer.observe(tools(container), { childList: true, subtree: true, characterData: true });
    await act(async () => new Promise((resolve) => setTimeout(resolve, 30)));
    expect(item(container)).toBeNull();
    await act(async () => answer());
    await settled(() => item(container));
    expect(item(container).textContent).toBe("This device, Couldn't check");
    expect(seenTexts.some((text) => text.includes('Up to date'))).toBe(false);
    expect(spansOf(container)).toEqual(["Couldn't check."]);
    observer.disconnect();
  });

  it("sending true while failed with nothing waiting still reads Couldn't check, not Sending; with 2 things to look at as well it reads Couldn't check with no second phrase", async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ failed: true, sending: true, running: true }) }));
    expect(words(item(container))).toBe("Couldn't check");
    await show(contextValue({ sync: engineState({ failed: true, sending: true, running: true, lookAt: 2 }) }));
    expect(item(container).textContent).toBe("This device, Couldn't check");
    expect(item(container).querySelector('.sc-status__second')).toBeNull();
  });

  it("failed true with no connection reads Offline; online again with failed still true reads Couldn't check, and Up to date is never rendered between the two", async () => {
    onlineSpy = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    const container = await mountWithContext(contextValue({ sync: engineState({ failed: true }) }));
    const texts = [];
    const observer = new MutationObserver(() => texts.push(item(container)?.textContent));
    observer.observe(tools(container), { childList: true, subtree: true, characterData: true });
    expect(item(container).textContent).toBe('This device, Offline');
    onlineSpy.mockReturnValue(true);
    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    expect(item(container).textContent).toBe("This device, Couldn't check");
    expect(texts.filter(Boolean).some((text) => text.includes('Up to date'))).toBe(false);
    expect(spansOf(container)).toEqual(["Couldn't check."]);
    observer.disconnect();
  });

  it("Couldn't check and then a run that ends ok reads Up to date, and the region says 'Up to date.'", async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ failed: true }) }));
    expect(spansOf(container)).toEqual(["Couldn't check."]);
    await show(contextValue({ sync: engineState({ failed: false, lastCheckedAt: 10 }) }));
    expect(item(container).textContent).toBe('This device, Up to date');
    expect(spansOf(container)).toEqual(['Up to date.']);
  });

  it("a Save while Couldn't check stands turns the item to Couldn't send with 1 waiting", async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ failed: true }) }));
    await show(contextValue({ sync: engineState({ failed: true, waiting: 1 }) }));
    expect(words(item(container))).toBe("Couldn't send · 1 waiting");
    expect(item(container).textContent).toBe("This device, Couldn't send · 1 waiting");
    expect(spansOf(container)).toEqual(["Couldn't send · 1 waiting."]);
  });
});

describe('Offline and Sign in again (SIGN-04, T-17-31, T-17-59)', () => {
  it('offline with navigator.onLine false and no run reads Offline', async () => {
    onlineSpy = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    const container = await mountWithContext(contextValue({ sync: engineState() }));
    expect(item(container).getAttribute('data-status')).toBe('offline');
    expect(item(container).textContent).toBe('This device, Offline');
  });

  it('signedOut reads Sign in again and offline reads Offline: different words and different states', async () => {
    const signedOut = await mountWithContext(contextValue({ sync: engineState({ signedOut: true }) }));
    const signedOutWords = words(item(signedOut));
    const signedOutState = item(signedOut).getAttribute('data-status');
    await show(contextValue({ sync: engineState({ offline: true }) }));
    expect(words(item(signedOut))).not.toBe(signedOutWords);
    expect(item(signedOut).getAttribute('data-status')).not.toBe(signedOutState);
    expect(signedOutWords).toBe('Sign in again');
    expect(signedOutState).toBe('attention');
    expect(words(item(signedOut))).toBe('Offline');
  });

  it("the window's offline event with no run turns the item to Offline, and online back turns it to its state again; the event starts no run (K55)", async () => {
    const run = vi.fn(async () => {});
    onlineSpy = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);
    const container = await mountWithContext({ ...contextValue({ sync: engineState({ waiting: 2 }) }), run });
    expect(item(container).textContent).toBe('This device, 2 changes waiting');
    onlineSpy.mockReturnValue(false);
    await act(async () => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(item(container).textContent).toBe('This device, Offline · 2 waiting');
    expect(spansOf(container)).toEqual(['Offline · 2 waiting.']);
    onlineSpy.mockReturnValue(true);
    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    expect(item(container).textContent).toBe('This device, 2 changes waiting');
    expect(run).not.toHaveBeenCalled();
  });
});

describe('what is said aloud (spokenLine, K11, C46)', () => {
  it("a save that goes straight through (waiting 1, a run, waiting 0) says '1 change waiting.' and then nothing", async () => {
    const container = await mountWithContext(contextValue({ sync: engineState() }));
    const heardFrom = watchRegion(container);
    await show(contextValue({ sync: engineState({ waiting: 1 }) }));
    await show(contextValue({ sync: engineState({ waiting: 1, running: true }) }));
    await show(contextValue({ sync: engineState({ waiting: 0, running: true }) }));
    await show(contextValue({ sync: engineState({ waiting: 0, running: false, lastSentAt: 5 }) }));
    expect(item(container).textContent).toBe('This device, Up to date');
    expect(heardFrom.heard()).toEqual(['1 change waiting.']);
    expect(region(container).textContent).toBe('');
    heardFrom.stop();
  });

  it("a save whose send shows Sending (waiting 1, a run, Sending, waiting 0) says '1 change waiting.' and then nothing", async () => {
    const container = await mountWithContext(contextValue({ sync: engineState() }));
    const heardFrom = watchRegion(container);
    await show(contextValue({ sync: engineState({ waiting: 1 }) }));
    await show(contextValue({ sync: engineState({ waiting: 1, running: true }) }));
    await show(contextValue({ sync: engineState({ waiting: 1, running: true, sending: true }) }));
    expect(words(item(container))).toBe('Sending');
    await show(contextValue({ sync: engineState({ waiting: 0, running: false, lastSentAt: 5 }) }));
    expect(item(container).textContent).toBe('This device, Up to date');
    expect(heardFrom.heard()).toEqual(['1 change waiting.']);
    expect(region(container).textContent).toBe('');
    heardFrom.stop();
  });

  it("a waiting line through an offline run's end and then a sent run says 'Up to date.'", async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ waiting: 1 }) }));
    const heardFrom = watchRegion(container);
    await show(contextValue({ sync: engineState({ waiting: 1, running: true }) }));
    await show(contextValue({ sync: engineState({ waiting: 1, running: false, offline: true }) }));
    await show(contextValue({ sync: engineState({ waiting: 1, running: true, offline: true }) }));
    await show(contextValue({ sync: engineState({ waiting: 0, running: false, offline: false, lastSentAt: 7 }) }));
    expect(heardFrom.heard()).toEqual(['Offline · 1 waiting.', 'Up to date.']);
    expect(region(container).textContent).toBe('Up to date.');
    heardFrom.stop();
  });

  it("Offline with a send in flight, then online: the bar reads Sending, then Up to date, and the region says 'Up to date.' (bug-sync-up-to-date-not-said-after-slow-send)", async () => {
    onlineSpy = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    const container = await mountWithContext(contextValue({ sync: engineState({ waiting: 3, running: true, sending: true, sendingCount: 3 }) }));
    expect(item(container).textContent).toBe('This device, Offline · 3 waiting');
    expect(spansOf(container)).toEqual(['Offline · 3 waiting.']);
    const heardFrom = watchRegion(container);
    onlineSpy.mockReturnValue(true);
    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    expect(item(container).textContent).toBe('This device, Sending');
    await show(contextValue({ sync: engineState({ waiting: 0, running: false, sending: false, lastSentAt: 5, lastCheckedAt: 5 }) }));
    expect(item(container).textContent).toBe('This device, Up to date');
    expect(heardFrom.heard()).toEqual(['Up to date.']);
    expect(region(container).textContent).toBe('Up to date.');
    heardFrom.stop();
  });

  it("a wait the maker could see (the waiting line stood through the end of a run that did not send it) is answered 'Up to date.' after the run that does", async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ waiting: 2 }) }));
    const heardFrom = watchRegion(container);
    await show(contextValue({ sync: engineState({ waiting: 2, running: true }) }));
    await show(contextValue({ sync: engineState({ waiting: 2, running: false }) }));
    await show(contextValue({ sync: engineState({ waiting: 2, running: true }) }));
    await show(contextValue({ sync: engineState({ waiting: 0, running: false, lastSentAt: 9 }) }));
    expect(heardFrom.heard()).toEqual(['Up to date.']);
    // And the flag is spent: a later save that goes straight through is not answered.
    await show(contextValue({ sync: engineState({ waiting: 1, lastSentAt: 9 }) }));
    await show(contextValue({ sync: engineState({ waiting: 0, running: false, lastSentAt: 11 }) }));
    expect(heardFrom.heard()).toEqual(['Up to date.', '1 change waiting.']);
    heardFrom.stop();
  });

  it('Sending is never said, and a null answer clears the region, so the same words said again later are heard again (C46)', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ waiting: 2 }) }));
    const heardFrom = watchRegion(container);
    await show(contextValue({ sync: engineState({ waiting: 2, running: true, sending: true }) }));
    expect(words(item(container))).toBe('Sending');
    expect(region(container).textContent).toBe('');
    await show(contextValue({ sync: engineState({ waiting: 2, running: false }) }));
    expect(heardFrom.heard()).toEqual(['2 changes waiting.']);
    expect(region(container).textContent).toBe('2 changes waiting.');
    heardFrom.stop();
  });

  it('with a build waiting the region reads the status line, then Update ready., in that order', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ waiting: 2 }) }));
    await act(async () => {
      fakeSW.calls[0].onNeedRefresh();
    });
    expect(spansOf(container)).toEqual(['2 changes waiting.', 'Update ready.']);
  });
});

describe('below 724 the item stands in the header (sync-state-under-724.html, place A; K52, K53)', () => {
  it("first in .shell__tools, with its second phrase rendered so its name is 'This device, Update needed · 1 waiting', and no Update, Search, Import or Export shows there", async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ behind: true, waiting: 1 }) }), { initialWidth: 723 });
    await act(async () => {
      fakeSW.calls[0].onNeedRefresh();
    });
    expect(tools(container).firstElementChild).toBe(item(container));
    expect(item(container).querySelector('.sc-status__second').textContent).toBe(' · 1 waiting');
    expect(item(container).textContent).toBe('This device, Update needed · 1 waiting');
    // Nothing else of the tools is in the header: no Update (the bar shows none below 724), Search, Import or Export;
    // the hidden file input stays.
    expect([...tools(container).querySelectorAll('a, button')].map((node) => node.textContent)).toEqual(['This device, Update needed · 1 waiting']);
    expect(tools(container).querySelector('input.shell__file-input')).not.toBeNull();
    expect(seen.update.offered).toBe(true);
    expect(seen.update.shown).toBe(false);
  });

  it('every state stands at 723, 507 and 375 alike, and is said aloud there', async () => {
    for (const initialWidth of [723, 507, 375]) {
      // eslint-disable-next-line no-await-in-loop
      const container = await mountWithContext(contextValue({ sync: engineState({ lookAt: 3, waiting: 12 }) }), { initialWidth });
      expect(item(container).textContent).toBe('This device, 3 things to look at · 12 waiting');
      expect(spansOf(container)).toEqual(['3 things to look at · 12 waiting.']);
      // eslint-disable-next-line no-await-in-loop
      await act(async () => current.root.unmount());
      current.container.remove();
      current = null;
    }
  });

  it('the Tab order is Sprinkles, the status item, the page, then the tab row; This device is reached only by the item', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ waiting: 2 }) }), { initialWidth: 723 });
    const stops = [...container.querySelectorAll('a[href], button')];
    const at = (node) => stops.indexOf(node);
    const sprinkles = container.querySelector('.shell__brand a');
    const page = container.querySelector('.shell__main a[href="/this-device"]');
    const tabRow = container.querySelector('.shell__tabs a');
    expect(at(sprinkles)).toBeGreaterThanOrEqual(0);
    expect(at(item(container))).toBe(at(sprinkles) + 1);
    expect(at(page)).toBeGreaterThan(at(item(container)));
    expect(at(tabRow)).toBeGreaterThan(at(page));
    // The item is the one link to This device in the chrome: not in the tab row, not in More.
    expect(container.querySelectorAll('.shell__tabs a[href="/this-device"]')).toHaveLength(0);
    expect(container.querySelectorAll('header a[href="/this-device"]')).toHaveLength(1);
  });

  it('it is current on This device', async () => {
    installMatchMedia(723);
    box.repo = createRepository();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    current = { container, root };
    await act(async () => {
      root.render(
        <DeviceStateContext value={contextValue({ sync: engineState({ waiting: 2 }) })}>
          <CatalogFixture>
            <MemoryRouter initialEntries={['/this-device']}>
              <Routes>
                <Route element={<Shell />}>
                  <Route path="/this-device" element={<p>This device page</p>} />
                </Route>
              </Routes>
            </MemoryRouter>
          </CatalogFixture>
        </DeviceStateContext>,
      );
    });
    expect(item(container).getAttribute('aria-current')).toBe('page');
  });

  it('at 724 the item stands in the bar with the same words, as at 723', async () => {
    const at724 = await mountWithContext(contextValue({ sync: engineState({ waiting: 2 }) }), { initialWidth: 724 });
    expect(item(at724).textContent).toBe('This device, 2 changes waiting');
    expect(tools(at724).firstElementChild).toBe(item(at724));
  });

  it('with no provider there is no item below 724 either, and the Phase 16 rule stands: behind with no engine state shows from 724 up only', async () => {
    const behindNoSync = { behind: true, waiting: 1, known: true, sync: null, run: null };
    const narrow = await mountWithContext(behindNoSync, { initialWidth: 723 });
    expect(item(narrow)).toBeNull();
    expect(region(narrow).textContent).toBe('');
    await show(behindNoSync);
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    const wide = await mountWithContext(behindNoSync, { initialWidth: 724 });
    expect(item(wide).textContent).toBe('This device, Update needed · 1 waiting');
    // With a count the words are barLine's: the second phrase is said too.
    expect(spansOf(wide)).toEqual(['Update needed · 1 waiting.']);
  });
});

describe('a joined device waits for the device state before it shows the item', () => {
  it('known false: no item and nothing said, even with a state that would read Up to date', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState(), known: false }));
    expect(item(container)).toBeNull();
    expect(region(container).textContent).toBe('');
    await show(contextValue({ sync: engineState({ waiting: 2 }), known: true }));
    expect(item(container).textContent).toBe('This device, 2 changes waiting');
  });
});

describe('a pull that landed (K48)', () => {
  it('sync.applied.revision rising re-renders a routed page through the outlet context, with no notice', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState() }));
    expect(seen.revisions).toEqual([0]);
    const applied = { revision: 1, recipeIds: ['r1'], keptRecipeIds: [], heldRecipeIds: [] };
    await show(contextValue({ sync: engineState({ applied }) }));
    expect(seen.revisions).toEqual([0, 1]);
    expect(container.querySelector('.page-status')?.textContent ?? '').toBe('');
    await show(contextValue({ sync: engineState({ applied, lastCheckedAt: 3 }) }));
    expect(seen.revisions).toEqual([0, 1]);
    await show(contextValue({ sync: engineState({ applied: { ...applied, revision: 2 } }) }));
    expect(seen.revisions).toEqual([0, 1, 2]);
  });

  it('a revision already standing at mount raises nothing', async () => {
    await mountWithContext(contextValue({ sync: engineState({ applied: { revision: 4, recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] } }) }));
    expect(seen.revisions).toEqual([0]);
  });
});

// Quick 261218-t4l (sketch 021 decisions 19 to 22): a change a kept draft or an open pen holds back is its own line,
// in Up to date's place only, drawn with the ring.
describe('a change held behind a draft in the bar (261218-t4l)', () => {
  const entry = (id = 'standard-base-v2') => ({
    key: `versions:${id}`,
    tbl: 'versions',
    id,
    holder: { kind: 'plan', versionId: id, amendingBatchId: null },
    recipeName: 'Standard Base',
    versionLabel: 'v2',
    ordinal: 2,
    churnDate: null,
    route: { recipeId: 'standard-base', versionId: id, batchId: null },
  });
  const held = (count) => Array.from({ length: count }, (_, index) => entry(`standard-base-v${index + 2}`));

  it('one held change reads "1 change not shown" in the ring, with no second phrase and the name "This device, 1 change not shown"', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ held: held(1) }) }));
    expect(words(item(container))).toBe('1 change not shown');
    expect(item(container).dataset.status).toBe('waiting');
    expect(item(container).textContent).toBe('This device, 1 change not shown');
    expect(item(container).querySelector('.sc-status__second')).toBeNull();
  });

  it('three held changes read "3 changes not shown"', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ held: held(3) }) }));
    expect(words(item(container))).toBe('3 changes not shown');
  });

  it('is beaten by changes waiting, things to look at, Sending and Offline', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ held: held(1), waiting: 2 }) }));
    expect(words(item(container))).toBe('2 changes waiting');
    await show(contextValue({ sync: engineState({ held: held(1), lookAt: 1 }) }));
    expect(words(item(container))).toBe('1 thing to look at');
    await show(contextValue({ sync: engineState({ held: held(1), sending: true, running: true }) }));
    expect(words(item(container))).toBe('Sending');
    await show(contextValue({ sync: engineState({ held: held(1), offline: true }) }));
    expect(words(item(container))).toBe('Offline');
  });

  it('a snapshot with no held field reads Up to date', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState() }));
    expect(item(container).textContent).toBe('This device, Up to date');
  });

  it('the tracer: a device that keeps a plan draft on a version whose pulled change is held shows no item until known, then "1 change not shown", and never Up to date on the way', async () => {
    const repository = await joinedDevice();
    const [version] = await repository.listVersions();
    await repository.saveDraft({ shapeVersion: 1, versionId: version.id, kind: 'plan', payload: {}, amendingBatchId: null, updatedAt: '2026-12-16T09:00:00.000Z' });
    const pulled = { kind: 'record', tbl: 'versions', id: version.id, rev: 1000, seq: 100000, body: JSON.stringify({ ...version, sheetTitle: 'Retitled on another device' }) };
    const out = await repository.applyPulled({ items: [pulled], cursor: 100000, next: false }, { openPens: new Set() });
    expect(out.held).toHaveLength(1);
    await holdSyncLease(repository);
    let answer;
    const central = fakeCentral();
    const hold = new Promise((resolve) => (answer = resolve));
    const transport = async (path, init) => {
      await hold;
      return central(path, init);
    };
    const container = await mountWithProvider({ repository, transport });
    const seenTexts = [];
    const observer = new MutationObserver(() => seenTexts.push(tools(container).textContent));
    observer.observe(tools(container), { childList: true, subtree: true, characterData: true });
    await act(async () => new Promise((resolve) => setTimeout(resolve, 30)));
    expect(item(container)).toBeNull();
    await act(async () => answer());
    await settled(() => item(container));
    expect(item(container).textContent).toBe('This device, 1 change not shown');
    expect(item(container).dataset.status).toBe('waiting');
    expect(seenTexts.some((text) => text.includes('Up to date'))).toBe(false);
    observer.disconnect();
  });
});

describe('what is said aloud for a held change (261218-t4l)', () => {
  const entry = (id) => ({
    key: `versions:${id}`,
    tbl: 'versions',
    id,
    holder: { kind: 'plan', versionId: id, amendingBatchId: null },
    recipeName: 'Standard Base',
    versionLabel: 'v2',
    ordinal: 2,
    churnDate: null,
    route: { recipeId: 'standard-base', versionId: id, batchId: null },
  });
  const one = [entry('standard-base-v2')];

  it('a first render with a held change says nothing', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ held: one }) }));
    expect(words(item(container))).toBe('1 change not shown');
    expect(spansOf(container)).toEqual([]);
    expect(region(container).textContent).toBe('');
  });

  it('Up to date, then a held change says "1 change not shown." once, and the same state again adds nothing', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState() }));
    const heardFrom = watchRegion(container);
    await show(contextValue({ sync: engineState({ held: one }) }));
    await show(contextValue({ sync: engineState({ held: one, lastCheckedAt: 5 }) }));
    expect(heardFrom.heard()).toEqual(['1 change not shown.']);
    heardFrom.stop();
  });

  it('held, then a run that shows Sending, then held again says nothing more', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState() }));
    await show(contextValue({ sync: engineState({ held: one }) }));
    const heardFrom = watchRegion(container);
    await show(contextValue({ sync: engineState({ held: one, running: true }) }));
    await show(contextValue({ sync: engineState({ held: one, running: true, sending: true }) }));
    expect(words(item(container))).toBe('Sending');
    await show(contextValue({ sync: engineState({ held: one, running: false }) }));
    expect(words(item(container))).toBe('1 change not shown');
    expect(heardFrom.heard()).toEqual([]);
    heardFrom.stop();
  });

  it('when the hold ends "Up to date." is never said, also after a run ended while it stood', async () => {
    const container = await mountWithContext(contextValue({ sync: engineState({ held: one }) }));
    const heardFrom = watchRegion(container);
    await show(contextValue({ sync: engineState({ held: one, running: true }) }));
    await show(contextValue({ sync: engineState({ held: one, running: false }) }));
    await show(contextValue({ sync: engineState({ held: [], running: false }) }));
    expect(item(container).textContent).toBe('This device, Up to date');
    expect(heardFrom.heard()).toEqual([]);
    expect(region(container).textContent).toBe('');
    heardFrom.stop();
  });
});
