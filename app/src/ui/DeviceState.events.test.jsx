// @vitest-environment jsdom
//
// 17-13 (SYNC-03, SYNC-04, SYNC-05; D-13, decision 7): the events that start a run on a joined device, and no
// others. Real IndexedDB (fake-indexeddb), one fake central store, the provider's own engine, no press.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { act, useEffect } from 'react';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { createRepository } from '../store/repository.js';
import { seedIfEmpty } from '../store/seed.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { DATA_VERSION } from '../domain/dataVersion.js';
import { createClient } from '../central/client.js';
import { runFirstCopy } from '../central/firstCopy.js';
import { fakeCentral } from '../../tests/fake-central.js';
import { DeviceStateProvider } from './DeviceState.jsx';
import { useDeviceState } from './deviceStateContext.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const standard = structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === 'standard-base'));
// standard-base-v2 has no batch and no child, so an edit to it is never late.
const VERSION = standard.versions[1];
const titled = (version, sheetTitle) => ({ ...structuredClone(version), sheetTitle });

let mounted = [];

// The browser's BroadcastChannel as a small fake, so the provider's engine and a test's own "other tab" hear each
// other (a channel never hears itself); the registry is cleared for each test.
const channels = new Map();
class FakeBroadcastChannel {
  constructor(name) {
    this.name = name;
    this.onmessage = null;
    if (!channels.has(name)) channels.set(name, new Set());
    channels.get(name).add(this);
  }

  postMessage(data) {
    for (const peer of channels.get(this.name)) {
      if (peer !== this) queueMicrotask(() => peer.onmessage?.({ data: structuredClone(data) }));
    }
  }

  close() {
    channels.get(this.name).delete(this);
  }
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  channels.clear();
  vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel);
});

afterEach(async () => {
  vi.useRealTimers();
  delete document.visibilityState;
  for (const { root, container } of mounted) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => root.unmount());
    container.remove();
  }
  mounted = [];
  vi.unstubAllGlobals();
});

// A joined device over its own database: seeded, then the whole first copy taken from the central store.
async function joinedDevice(central) {
  globalThis.indexedDB = new IDBFactory();
  const repository = createRepository();
  await seedIfEmpty(repository);
  const client = createClient({ transport: central, timeoutMs: 1000 });
  expect(await runFirstCopy({ repository, client, secureContext: false })).toEqual({ end: 'ready', offline: false });
  return { repository };
}

// A transport over the fake that keeps every request it is given, as 'GET /path' or 'POST /path'. `control.holdGet`
// and `control.holdPost` keep the next request of that method until the test lets it go; `control.offline` makes every
// request throw as a lost connection does. The client's own timeout is long, since the debounce tests move a fake clock.
function watched(central) {
  const requests = [];
  const control = { holdGet: null, holdPost: null, offline: false, inFlight: 0, mostInFlight: 0 };
  const transport = async (path, init) => {
    const method = init?.method ?? 'GET';
    requests.push(`${method} ${path}`);
    control.inFlight += 1;
    control.mostInFlight = Math.max(control.mostInFlight, control.inFlight);
    try {
      const hold = method === 'GET' ? control.holdGet : control.holdPost;
      if (hold) await hold;
      if (control.offline) throw new TypeError('Failed to fetch');
      return await central(path, init);
    } finally {
      control.inFlight -= 1;
    }
  };
  return { requests, control, client: createClient({ transport, timeoutMs: 600000 }) };
}

const gets = (requests) => requests.filter((request) => request.startsWith('GET /api/changes'));
const posts = (requests) => requests.filter((request) => request.startsWith('POST /api/changes'));

// What the fake holds for one record id.
async function storeRecord(central, id) {
  const response = await central('/api/changes?after=0&limit=100', { method: 'GET', headers: { 'X-Sprinkles-Data-Version': String(DATA_VERSION) } });
  const page = JSON.parse(await response.text());
  return page.items.find((item) => item.kind === 'record' && item.id === id);
}

const seen = { value: null };
function Probe() {
  const value = useDeviceState();
  useEffect(() => {
    seen.value = value;
  });
  return <p>probe</p>;
}

async function mountProvider({ repository, client, sleep = async () => {}, strict = false }) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push({ root, container });
  const tree = (
    <DeviceStateProvider repository={repository} client={client} sleep={sleep}>
      <Probe />
    </DeviceStateProvider>
  );
  await act(async () => {
    root.render(strict ? <StrictMode>{tree}</StrictMode> : tree);
  });
  return { root, container };
}

async function settled(until, { turns = 400 } = {}) {
  for (let turn = 0; turn < turns; turn += 1) {
    if (until()) return;
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
  }
  throw new Error('the state did not reach the expected value');
}

// Real macrotask turns, for a test that has faked setTimeout: the fake IndexedDB and the engine's promises move on them.
const pump = (turns = 25) =>
  act(async () => {
    for (let turn = 0; turn < turns; turn += 1) {
      // eslint-disable-next-line no-await-in-loop
      await new Promise((resolve) => setImmediate(resolve));
    }
  });

async function pumpUntil(until, { turns = 400 } = {}) {
  for (let turn = 0; turn < turns; turn += 1) {
    if (until()) return;
    // eslint-disable-next-line no-await-in-loop
    await pump(2);
  }
  throw new Error('the state did not reach the expected value');
}

const advance = (ms) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

// A joined device whose provider has mounted and whose open run has ended: nothing waits and the request list is empty.
async function openedDevice({ strict = false, held = false } = {}) {
  const central = fakeCentral();
  const { repository } = await joinedDevice(central);
  const watch = watched(central);
  if (held) expect(await repository.takeSyncLease('another tab', Date.now(), 60000)).toBe(true);
  await mountProvider({ repository, client: watch.client, strict });
  await settled(() => seen.value?.known === true && seen.value.sync.running === false && (held || seen.value.sync.lastCheckedAt !== null));
  await act(async () => new Promise((resolve) => setTimeout(resolve, 10)));
  watch.requests.length = 0;
  return { central, repository, ...watch };
}

const quiet = (ms = 40) => act(async () => new Promise((resolve) => setTimeout(resolve, ms)));
const pageshow = (persisted) => window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted }));
const showAs = (state) => Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });

describe('the app opening is an event that starts a run', () => {
  it('a joined device with one change waiting sends it when the provider mounts, with no press', async () => {
    const central = fakeCentral();
    const { repository } = await joinedDevice(central);
    await repository.saveVersion(titled(VERSION, 'Saved before the app opened'));
    expect(await repository.waitingCount()).toBe(1);
    const { requests, client } = watched(central);

    await mountProvider({ repository, client });
    await settled(() => seen.value?.known === true && seen.value.sync.running === false && seen.value.waiting === 0);

    const held = await storeRecord(central, VERSION.id);
    expect(JSON.parse(held.body).sheetTitle).toBe('Saved before the app opened');
    expect(requests.filter((request) => request.startsWith('POST /api/changes'))).toHaveLength(1);
    expect(seen.value.sync.lastSentAt).not.toBeNull();
  });
});

describe('the browser events that start a run, and the one that does not (SYNC-03, D-13, K55)', () => {
  it('an online event runs once: one pull and nothing else when nothing waits', async () => {
    const { requests } = await openedDevice();
    await act(async () => window.dispatchEvent(new Event('online')));
    await settled(() => gets(requests).length === 1);
    await quiet();
    expect(gets(requests)).toHaveLength(1);
    expect(posts(requests)).toHaveLength(0);
  });

  it('visibilitychange to visible runs; to hidden does not', async () => {
    const { requests } = await openedDevice();
    showAs('hidden');
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    await quiet();
    expect(requests).toEqual([]);

    showAs('visible');
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    await settled(() => gets(requests).length === 1);
  });

  it('pageshow with persisted true runs (the back-forward cache); with persisted false it does not', async () => {
    const { requests } = await openedDevice();
    await act(async () => pageshow(false));
    await quiet();
    expect(requests).toEqual([]);

    await act(async () => pageshow(true));
    await settled(() => gets(requests).length === 1);
  });

  it('an offline event starts no run', async () => {
    const { requests } = await openedDevice();
    await act(async () => window.dispatchEvent(new Event('offline')));
    await quiet();
    expect(requests).toEqual([]);
  });

  it('an event while the device is behind starts a run that makes no request (N39)', async () => {
    const central = fakeCentral({ dataVersion: DATA_VERSION + 1 });
    const { repository } = await joinedDevice(fakeCentral());
    const watch = watched(central);
    await mountProvider({ repository, client: watch.client });
    await settled(() => seen.value?.known === true && seen.value.sync.behind === true);
    watch.requests.length = 0;

    await act(async () => window.dispatchEvent(new Event('online')));
    await quiet();
    expect(watch.requests).toEqual([]);
  });

  it('nothing polls: no setInterval in DeviceState.jsx or anywhere under app/src/central outside tests', () => {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const files = [path.join(here, 'DeviceState.jsx')];
    const central = path.join(here, '..', 'central');
    for (const name of readdirSync(central)) if (name.endsWith('.js') && !name.includes('.test.')) files.push(path.join(central, name));
    for (const file of files) expect(readFileSync(file, 'utf8'), file).not.toContain('setInterval');
  });
});

describe('a second after a change (the debounce) and the rules around it', () => {
  async function withFakeClock(work) {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      return await work();
    } finally {
      vi.useRealTimers();
    }
  }
  const saveRecipeName = async (repository, name) => {
    const [recipe] = await repository.listRecipes();
    await act(async () => {
      await repository.saveRecipe({ ...recipe, name });
    });
  };

  it('a store change runs once one second later, and not before', async () => {
    const { repository, requests } = await openedDevice();
    await withFakeClock(async () => {
      await saveRecipeName(repository, 'Renamed once');
      await advance(999);
      await pump();
      expect(requests).toEqual([]);

      await advance(1);
      await pumpUntil(() => posts(requests).length === 1);
      expect(posts(requests)).toHaveLength(1);
      await pumpUntil(() => seen.value.waiting === 0);
    });
  });

  it('three changes within the second make one run', async () => {
    const { repository, requests } = await openedDevice();
    await withFakeClock(async () => {
      await saveRecipeName(repository, 'First');
      await advance(600);
      await saveRecipeName(repository, 'Second');
      await advance(600);
      await saveRecipeName(repository, 'Third');
      await advance(999);
      await pump();
      expect(requests).toEqual([]);

      await advance(1);
      await pumpUntil(() => posts(requests).length === 1);
      await pumpUntil(() => seen.value.sync.running === false && seen.value.waiting === 0);
      await advance(5000);
      await pump();
      expect(posts(requests)).toHaveLength(1);
    });
  });

  it("a store change during a run starts no debounce; the run's own end follows it with one debounced run when it left something unsent", async () => {
    const { repository, requests, control } = await openedDevice();
    await withFakeClock(async () => {
      await saveRecipeName(repository, 'Sent by the first run');
      // The first run is started by an event (which clears the Save's debounce); its POST is held while a second
      // change is saved.
      // The debounce is the only timer of one second: the client's are 600 s and the engine's display timer 500 ms.
      const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');
      const debounces = () => setTimeoutSpy.mock.calls.filter(([, ms]) => ms === 1000).length;
      const debouncesBefore = debounces();
      let release;
      control.holdPost = new Promise((resolve) => (release = resolve));
      await act(async () => window.dispatchEvent(new Event('online')));
      await pumpUntil(() => posts(requests).length === 1);
      const [, second] = await repository.listRecipes();
      await act(async () => {
        await repository.saveRecipe({ ...second, name: 'Saved during the run' });
      });
      await pump();
      // The run's own writes and the Save made during it start no debounce.
      expect(debounces()).toBe(debouncesBefore);

      control.holdPost = null;
      await act(async () => release());
      await pumpUntil(() => seen.value.sync.running === false);
      // The run ended ok with a change it had not sent: one debounced run follows, a second later.
      expect(posts(requests)).toHaveLength(1);
      expect(seen.value.waiting).toBe(1);
      expect(debounces()).toBe(debouncesBefore + 1);
      await advance(999);
      await pump();
      expect(posts(requests)).toHaveLength(1);
      await advance(1);
      await pumpUntil(() => posts(requests).length === 2);
      await pumpUntil(() => seen.value.waiting === 0);
      await advance(5000);
      await pump();
      expect(posts(requests)).toHaveLength(2);
    });
  });

  it('a run that ends offline with a record waiting is followed by none, until the next event (K41)', async () => {
    const { repository, requests, control } = await openedDevice();
    await withFakeClock(async () => {
      control.offline = true;
      await saveRecipeName(repository, 'Saved with no connection');
      await advance(1000);
      await pumpUntil(() => seen.value.sync.offline === true && seen.value.sync.running === false);
      const made = requests.length;
      expect(made).toBeGreaterThan(0);
      await advance(10000);
      await pump();
      expect(requests).toHaveLength(made);
      expect(seen.value.waiting).toBe(1);
    });
  });

  it('a Save followed at once by Send now makes one run, and its Result line is that run\'s; nothing follows a second later', async () => {
    const { repository, requests } = await openedDevice();
    await withFakeClock(async () => {
      await saveRecipeName(repository, 'Saved then sent');
      await act(async () => {
        await seen.value.run('send-now');
      });
      expect(posts(requests)).toHaveLength(1);
      expect(seen.value.sync.lastResult).toEqual({ kind: 'sent', count: 1 });
      await advance(5000);
      await pump();
      expect(posts(requests)).toHaveLength(1);
      expect(gets(requests)).toHaveLength(2); // the one run: its pull, and its pull after the send
    });
  });

  it('a Save followed at once by an online event, or by a return to the page, makes one run', async () => {
    for (const event of ['online', 'visible']) {
      // eslint-disable-next-line no-await-in-loop
      const { repository, requests } = await openedDevice();
      // eslint-disable-next-line no-await-in-loop
      await withFakeClock(async () => {
        await saveRecipeName(repository, `Saved before ${event}`);
        if (event === 'online') await act(async () => window.dispatchEvent(new Event('online')));
        else {
          showAs('visible');
          await act(async () => document.dispatchEvent(new Event('visibilitychange')));
        }
        await pumpUntil(() => posts(requests).length === 1 && seen.value.sync.running === false);
        await advance(5000);
        await pump();
        expect(posts(requests)).toHaveLength(1);
      });
      // eslint-disable-next-line no-await-in-loop
      await act(async () => mounted.pop().root.unmount());
    }
  });

  it('two events during one run make one coalesced run after it, never two at once', async () => {
    const { requests, control } = await openedDevice();
    let release;
    control.holdGet = new Promise((resolve) => (release = resolve));
    await act(async () => window.dispatchEvent(new Event('online')));
    await settled(() => gets(requests).length === 1);
    await act(async () => window.dispatchEvent(new Event('online')));
    showAs('visible');
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    await quiet();
    expect(gets(requests)).toHaveLength(1);

    control.holdGet = null;
    await act(async () => release());
    await settled(() => gets(requests).length === 2 && seen.value.sync.running === false);
    await quiet();
    expect(gets(requests)).toHaveLength(2);
    expect(control.mostInFlight).toBe(1);
  });

  it("another tab's run: a tab whose last run ended busy, with a change waiting, runs once more, a second later, when the ran message comes, and not before (E28, X51)", async () => {
    const { repository, requests } = await openedDevice({ held: true });
    const otherTab = new FakeBroadcastChannel('sprinkles-sync');
    await withFakeClock(async () => {
      await saveRecipeName(repository, 'Saved in the tab that lost the lock');
      await pumpUntil(() => seen.value.waiting === 1);
      // The Save's own run ends busy: the other tab holds the lock, so nothing goes out and nothing follows.
      await advance(1000);
      await pump();
      expect(requests).toEqual([]);
      expect(seen.value.waiting).toBe(1);

      // The other tab lets go of the lock, runs, and says so. No timer polls for it before the message comes.
      await repository.releaseSyncLease('another tab');
      await advance(30000);
      await pump();
      expect(requests).toEqual([]);

      await act(async () => otherTab.postMessage({ type: 'ran' }));
      await pump();
      expect(requests).toEqual([]); // the message makes no request of its own
      await advance(999);
      await pump();
      expect(requests).toEqual([]);
      await advance(1);
      await pumpUntil(() => posts(requests).length === 1);
      await pumpUntil(() => seen.value.waiting === 0);
    });
  });

  it("another tab's run with nothing waiting here starts no run", async () => {
    const { repository, requests } = await openedDevice({ held: true });
    await repository.releaseSyncLease('another tab');
    const otherTab = new FakeBroadcastChannel('sprinkles-sync');
    await withFakeClock(async () => {
      await act(async () => otherTab.postMessage({ type: 'ran' }));
      await pump();
      await advance(5000);
      await pump();
      expect(requests).toEqual([]);
    });
  });

  it("a tab whose last run went through does not run again on another tab's ran message: only the Save's own debounce sends", async () => {
    const { repository, requests } = await openedDevice();
    const otherTab = new FakeBroadcastChannel('sprinkles-sync');
    await withFakeClock(async () => {
      await saveRecipeName(repository, 'Saved after a run that went through');
      await pumpUntil(() => seen.value.waiting === 1);
      await act(async () => otherTab.postMessage({ type: 'ran' }));
      await pump();
      await advance(999);
      await pump();
      expect(requests).toEqual([]);
      await advance(1);
      await pumpUntil(() => posts(requests).length === 1);
      await pumpUntil(() => seen.value.waiting === 0);
      await advance(5000);
      await pump();
      expect(posts(requests)).toHaveLength(1);
      expect(gets(requests)).toHaveLength(2);
    });
  });

  it("a tab whose last run ended offline does not run on another tab's ran message either: only a busy end is followed", async () => {
    const { repository, requests, control } = await openedDevice();
    const otherTab = new FakeBroadcastChannel('sprinkles-sync');
    await withFakeClock(async () => {
      control.offline = true;
      await saveRecipeName(repository, 'Saved with no connection');
      await advance(1000);
      await pumpUntil(() => seen.value.sync.offline === true && seen.value.sync.running === false);
      const made = requests.length;
      await act(async () => otherTab.postMessage({ type: 'ran' }));
      await pump();
      await advance(10000);
      await pump();
      expect(requests).toHaveLength(made);
    });
  });

  it("a ran message from another tab raises applied with its lists and re-reads the counts, with no request", async () => {
    const { repository, requests } = await openedDevice();
    const before = seen.value.sync.applied.revision;
    const otherTab = new FakeBroadcastChannel('sprinkles-sync');
    await act(async () => otherTab.postMessage({ type: 'ran', applied: { recipeIds: ['standard-base'], keptRecipeIds: [], heldRecipeIds: [] } }));
    await settled(() => seen.value.sync.applied.revision === before + 1);
    expect(seen.value.sync.applied.recipeIds).toEqual(['standard-base']);
    expect(requests).toEqual([]);
    void repository;
  });
});

describe('the provider gives its listeners and its timer back', () => {
  it('unmounting removes every listener it added and clears the timer: no run follows an event or a Save after it', async () => {
    const windowAdd = vi.spyOn(window, 'addEventListener');
    const windowRemove = vi.spyOn(window, 'removeEventListener');
    const documentAdd = vi.spyOn(document, 'addEventListener');
    const documentRemove = vi.spyOn(document, 'removeEventListener');
    const { repository, requests } = await openedDevice();
    const added = [...windowAdd.mock.calls, ...documentAdd.mock.calls].filter(([type]) => ['online', 'pageshow', 'visibilitychange'].includes(type));
    expect(added.map(([type]) => type).sort()).toEqual(['online', 'pageshow', 'visibilitychange']);

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const [recipe] = await repository.listRecipes();
    await act(async () => {
      await repository.saveRecipe({ ...recipe, name: 'Saved just before the unmount' });
    });
    const { root } = mounted.at(-1);
    await act(async () => root.unmount());
    mounted.pop();
    const removed = [...windowRemove.mock.calls, ...documentRemove.mock.calls].filter(([type]) => ['online', 'pageshow', 'visibilitychange'].includes(type));
    for (const [type, listener] of added) expect(removed.some(([removedType, removedListener]) => removedType === type && removedListener === listener)).toBe(true);

    expect(vi.getTimerCount()).toBe(0); // the Save's debounce is cleared with the provider
    await advance(5000);
    await pump();
    window.dispatchEvent(new Event('online'));
    await pump();
    expect(requests).toEqual([]);
    vi.useRealTimers();
    await repository.waitingCount();
  });

  it('under StrictMode the open run happens once, and the listeners stand once', async () => {
    const central = fakeCentral();
    const { repository } = await joinedDevice(central);
    const watch = watched(central);
    await mountProvider({ repository, client: watch.client, strict: true });
    await settled(() => seen.value?.known === true && seen.value.sync.lastCheckedAt !== null);
    await quiet();
    // The first run's kept pass and its pull, and no second run.
    expect(gets(watch.requests)).toHaveLength(2);
    watch.requests.length = 0;
    await act(async () => window.dispatchEvent(new Event('online')));
    await settled(() => gets(watch.requests).length === 1);
    await quiet();
    expect(gets(watch.requests)).toHaveLength(1);
  });
});
