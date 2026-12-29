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
import { barLine } from '../domain/syncState.js';
import { createClient } from '../central/client.js';
import { runFirstCopy } from '../central/firstCopy.js';
import { createSync } from '../central/sync.js';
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

// Another window of this browser: a second repository over the same database, told of this one's saves and telling it
// of its own, with no engine. The database is whichever globalThis.indexedDB holds.
function otherWindow(repository) {
  const other = createRepository();
  repository.connectOtherTabs(new FakeBroadcastChannel('sprinkles-store'));
  other.connectOtherTabs(new FakeBroadcastChannel('sprinkles-store'));
  return other;
}

// That window's own run, straight to the store.
async function sendsFromThere(other, central) {
  const engine = createSync({ repository: other, client: createClient({ transport: central }), sleep: async () => {}, channel: null });
  await act(async () => {
    expect((await engine.run('other window')).end).toBe('ok');
  });
  engine.dispose();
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
      await new Promise((resolve) => setImmediate(resolve));
    }
  });

async function pumpUntil(until, { turns = 400 } = {}) {
  for (let turn = 0; turn < turns; turn += 1) {
    if (until()) return;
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

  it('a run that ends offline with a record waiting is followed by no debounced run, and nothing before the first try again 5 s later (K41)', async () => {
    const { repository, requests, control } = await openedDevice();
    await withFakeClock(async () => {
      control.offline = true;
      await saveRecipeName(repository, 'Saved with no connection');
      await advance(1000);
      await pumpUntil(() => seen.value.sync.offline === true && seen.value.sync.running === false);
      const made = requests.length;
      expect(made).toBeGreaterThan(0);
      await advance(4999);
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
      const { repository, requests } = await openedDevice();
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

  it('a run that finds another window syncing is tried again while something is unsent, and a ran message starts nothing (bug-sync-save-waits-when-other-tab-run-ends-quiet)', async () => {
    showAs('visible');
    const { repository, requests } = await openedDevice();
    const otherTab = new FakeBroadcastChannel('sprinkles-sync');
    expect(await repository.takeSyncLease('another tab', Date.now(), 60000)).toBe(true);
    const tries = vi.spyOn(repository, 'takeSyncLease');
    const ended = async (count) => {
      await pumpUntil(() => tries.mock.calls.length === count && seen.value.sync.running === false);
      await pump(4);
    };
    await withFakeClock(async () => {
      await saveRecipeName(repository, 'Saved while the other window was syncing');
      await pumpUntil(() => seen.value.waiting === 1);
      // The Save's own run ends busy: the other window holds the lock, so nothing goes out.
      await advance(1000);
      await ended(1);
      await advance(4999);
      await pump();
      expect(tries).toHaveBeenCalledTimes(1);

      // Still held at the first try: no request, and the next one comes 10 s later.
      await advance(1);
      await ended(2);
      expect(requests).toEqual([]);

      // The other window lets go and says so. The message starts nothing; the next try sends.
      await repository.releaseSyncLease('another tab');
      await act(async () => otherTab.postMessage({ type: 'ran' }));
      await pump();
      await advance(9999);
      await pump();
      expect(tries).toHaveBeenCalledTimes(2);
      expect(requests).toEqual([]);
      await advance(1);
      await pumpUntil(() => posts(requests).length === 1);
      await pumpUntil(() => seen.value.waiting === 0 && seen.value.sync.running === false);
      await advance(200000);
      await pump();
      expect(posts(requests)).toHaveLength(1);
    });
  });

  it('a busy end with nothing unsent makes no request and leaves no timer', async () => {
    showAs('visible');
    const central = fakeCentral();
    const { repository } = await joinedDevice(central);
    const { requests, client } = watched(central);
    expect(await repository.takeSyncLease('another tab', Date.now(), 60000)).toBe(true);
    const tries = vi.spyOn(repository, 'takeSyncLease');
    await withFakeClock(async () => {
      await mountProvider({ repository, client });
      await pumpUntil(() => tries.mock.calls.length === 1 && seen.value?.known === true && seen.value.sync.running === false);
      await pump(10);
      await advance(200000);
      await pump();
      expect(gets(requests)).toEqual([]);
      expect(posts(requests)).toEqual([]);
      expect(tries).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(0);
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

  it("a tab whose last run ended offline does not run on another tab's ran message either", async () => {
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
      await advance(4999);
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

describe('the try again after an Offline end (bug-sync-airplane-off-does-not-send)', () => {
  const WAITS = [5000, 10000, 20000, 40000, 60000, 60000];
  const recorded = [];
  function Recorder() {
    const value = useDeviceState();
    useEffect(() => {
      recorded.push(value);
    });
    return <p>recorder</p>;
  }

  async function withFakeClock(work) {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      return await work();
    } finally {
      vi.useRealTimers();
    }
  }

  // The fake central, with a mode of the test's own in front of it: 'signedOut' answers a sign-in that ran out, 'tooOld'
  // the update answer, anything else passes.
  const answering = (central, mode) => async (path, init) => {
    if (mode.value === 'signedOut') return { type: 'opaqueredirect', status: 0, ok: false, headers: new Headers() };
    if (mode.value === 'tooOld') {
      return new Response(JSON.stringify({ error: 'update', dataVersion: 1e6 }), { status: 426, headers: { 'Content-Type': 'application/json' } });
    }
    const json = { 'Content-Type': 'application/json' };
    if (mode.value === 'failed') return new Response('{}', { status: 500, headers: json });
    if (mode.value === 'updating') return new Response(JSON.stringify({ error: 'updating' }), { status: 503, headers: json });
    // The POST is answered with every change refused, for the reason after the colon.
    if (mode.value.startsWith('refused:') && init?.method === 'POST') {
      const results = JSON.parse(init.body).changes.map(({ opKey }) => ({ opKey, outcome: 'refused', reason: mode.value.slice('refused:'.length) }));
      return new Response(JSON.stringify({ dataVersion: DATA_VERSION, results, clears: [] }), { status: 200, headers: json });
    }
    return central(path, init);
  };

  // A joined device whose provider has mounted with a recording child and whose open run has ended; the request list is empty.
  async function openedRecorded() {
    const central = fakeCentral();
    const { repository } = await joinedDevice(central);
    const mode = { value: 'passes' };
    const watch = watched(answering(central, mode));
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted.push({ root, container });
    await act(async () => {
      root.render(
        <DeviceStateProvider repository={repository} client={watch.client} sleep={async () => {}}>
          <Recorder />
        </DeviceStateProvider>,
      );
    });
    await settled(() => recorded.at(-1)?.known === true && recorded.at(-1).sync.running === false && recorded.at(-1).sync.lastCheckedAt !== null);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 10)));
    watch.requests.length = 0;
    recorded.length = 0;
    return { central, repository, mode, ...watch };
  }

  const latest = () => recorded.at(-1);
  const saveName = async (repository, name) => {
    const [recipe] = await repository.listRecipes();
    await act(async () => {
      await repository.saveRecipe({ ...recipe, name });
    });
  };
  // The Save with no connection: its debounced run, one second later, ends Offline with one change waiting.
  async function endsOffline(repository, control) {
    control.offline = true;
    await saveName(repository, 'Saved with no connection');
    await advance(1000);
    await pumpUntil(() => latest().sync.offline === true && latest().sync.running === false);
    await pump(4);
  }
  const barOf = (value) =>
    barLine({
      behind: value.behind,
      signedOut: value.sync.signedOut,
      failed: value.sync.failed,
      lookAt: value.sync.lookAt,
      offline: value.sync.offline,
      sending: value.sync.sending,
      waiting: value.waiting,
      held: Array.isArray(value.sync.held) ? value.sync.held.length : 0,
    });
  const hide = () => {
    showAs('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  };
  const show = () => {
    showAs('visible');
    document.dispatchEvent(new Event('visibilitychange'));
  };

  beforeEach(() => {
    recorded.length = 0;
  });

  it('R1: an Offline end with one change waiting is followed by a try 5, 10, 20, 40, 60 and 60 s later; every value in between reads Offline, 1 waiting', async () => {
    showAs('visible');
    const { repository, requests, control } = await openedRecorded();
    await withFakeClock(async () => {
      await endsOffline(repository, control);
      expect(requests).toHaveLength(3);
      const from = recorded.length - 1;
      for (const wait of WAITS) {
        const before = requests.length;
        await advance(wait - 1);
        await pump();
        expect(requests, `no request ${wait - 1} ms after the end`).toHaveLength(before);
        await advance(1);
        await pumpUntil(() => requests.length === before + 3);
        await pumpUntil(() => latest().sync.running === false);
        await pump(4);
        expect(requests, `one run at ${wait} ms`).toHaveLength(before + 3);
      }
      for (const value of recorded.slice(from)) {
        expect(value.sync.offline).toBe(true);
        expect(value.waiting).toBe(1);
        expect(value.sync.lastResult).toEqual({ kind: 'offline' });
        const bar = barOf(value);
        expect([bar.first, bar.second]).toEqual(['Offline', '1 waiting']);
      }
    });
  });

  it('R2: with the connection back before the first wait ends, the try at 5 s sends, the bar reads Up to date, and no timer is left', async () => {
    showAs('visible');
    const { repository, requests, control } = await openedRecorded();
    await withFakeClock(async () => {
      await endsOffline(repository, control);
      control.offline = false;
      await advance(4999);
      await pump();
      expect(posts(requests)).toHaveLength(0);
      await advance(1);
      await pumpUntil(() => posts(requests).length === 1);
      await pumpUntil(() => latest().waiting === 0 && latest().sync.running === false);
      expect(latest().sync.offline).toBe(false);
      expect(latest().sync.lastResult).toEqual({ kind: 'sent', count: 1 });
      const made = requests.length;
      await advance(200000);
      await pump();
      expect(requests).toHaveLength(made);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it('R3: a hidden page leaves no timer and makes no request; the return runs at once and the next try comes 5 s after that run ends', async () => {
    showAs('visible');
    const { repository, requests, control } = await openedRecorded();
    await withFakeClock(async () => {
      await endsOffline(repository, control);
      expect(vi.getTimerCount()).toBe(1);
      await act(async () => hide());
      expect(vi.getTimerCount()).toBe(0);
      const made = requests.length;
      await advance(200000);
      await pump();
      expect(requests).toHaveLength(made);

      await act(async () => show());
      await pumpUntil(() => requests.length === made + 3);
      await pumpUntil(() => latest().sync.running === false);
      await pump(4);
      await advance(4999);
      await pump();
      expect(requests).toHaveLength(made + 3);
      await advance(1);
      await pumpUntil(() => requests.length === made + 6);
    });
  });

  it('R4: with nothing waiting, an Offline end is tried again at 5 s, and with the connection back the bar reads Up to date', async () => {
    showAs('visible');
    const { requests, control } = await openedRecorded();
    await withFakeClock(async () => {
      control.offline = true;
      await act(async () => window.dispatchEvent(new Event('online')));
      await pumpUntil(() => latest().sync.offline === true && latest().sync.running === false);
      await pump(4);
      const made = requests.length;
      expect(made).toBeGreaterThan(0);
      control.offline = false;
      await advance(4999);
      await pump();
      expect(requests).toHaveLength(made);
      await advance(1);
      await pumpUntil(() => latest().sync.offline === false && latest().sync.running === false);
      await pump(4);
      expect(barOf(latest()).first).toBe('Up to date');
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it('R5: a try that ends signed out, and one that ends too old, end the series: one request, no timer, nothing in the next 200 s', async () => {
    showAs('visible');
    for (const [end, flag] of [
      ['signedOut', 'signedOut'],
      ['tooOld', 'behind'],
    ]) {
      const { repository, requests, control, mode } = await openedRecorded();
      await withFakeClock(async () => {
        await endsOffline(repository, control);
        control.offline = false;
        mode.value = end;
        const before = requests.length;
        await advance(5000);
        await pump(20);
        expect(requests, `the try at 5 s, ending ${end}`).toHaveLength(before + 1);
        await pumpUntil(() => latest().sync[flag] === true && latest().sync.running === false);
        await pump(4);
        expect(vi.getTimerCount()).toBe(0);
        await advance(200000);
        await pump();
        expect(requests).toHaveLength(before + 1);
      });
      const gone = mounted.pop();
      await act(async () => gone.root.unmount());
      gone.container.remove();
    }
  });

  // A server that answers 500 to every send carrying a change whose body holds `words`.
  const failingSends = (central, words) => async (path, init) => {
    if (init?.method === 'POST' && JSON.parse(init.body).changes.some((change) => change.body.includes(words))) {
      return new Response(JSON.stringify({ error: 'failed' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
    return central(path, init);
  };
  // A recorded device on that server, with the recipe 'stuck' and, when asked, a second change that goes.
  async function savedStuck({ beside }) {
    const central = fakeCentral();
    const { repository } = await joinedDevice(central);
    const watch = watched(failingSends(central, 'CANNOT'));
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted.push({ root, container });
    await act(async () => {
      root.render(
        <DeviceStateProvider repository={repository} client={watch.client} sleep={async () => {}}>
          <Recorder />
        </DeviceStateProvider>,
      );
    });
    await settled(() => recorded.at(-1)?.known === true && recorded.at(-1).sync.running === false && recorded.at(-1).sync.lastCheckedAt !== null);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 10)));
    watch.requests.length = 0;
    const [first, second] = await repository.listRecipes();
    const save = () =>
      act(async () => {
        await repository.saveRecipe({ ...first, name: 'CANNOT' });
        if (beside) await repository.saveRecipe({ ...second, name: 'Goes' });
      });
    return { save, ...watch };
  }

  it('a run that ends with one change listed leaves no timer, and a click into the window makes one run (bug-one-failing-send-holds-back-the-rest)', async () => {
    showAs('visible');
    const { save, requests } = await savedStuck({ beside: true });
    await withFakeClock(async () => {
      await save();
      await advance(1000);
      await pumpUntil(() => latest().sync.lookAt === 1 && latest().sync.running === false);
      await pump(4);
      expect(barOf(latest())).toMatchObject({ first: '1 thing to look at', second: '1 waiting' });
      expect(vi.getTimerCount()).toBe(0);
      const before = requests.length;
      await advance(200000);
      await pump();
      expect(requests).toHaveLength(before);

      // The runner measures a click from the last run's start on a clock the fake timers do not hold.
      const now = performance.now.bind(performance);
      const clock = vi.spyOn(performance, 'now').mockImplementation(() => now() + 200000);
      await act(async () => window.dispatchEvent(new Event('pointerdown')));
      await advance(1000);
      await pumpUntil(() => requests.length > before && latest().sync.running === false);
      await pump(4);
      clock.mockRestore();
      expect(requests.slice(before)).toEqual([expect.stringMatching(/^GET \/api\/changes/), 'POST /api/changes']);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it("a run with one failing change that is not listed is tried again at 5 s (bug-one-failing-send-holds-back-the-rest)", async () => {
    showAs('visible');
    const { save, requests } = await savedStuck({ beside: false });
    await withFakeClock(async () => {
      await save();
      await advance(1000);
      await pumpUntil(() => latest().sync.failed === true && latest().sync.running === false);
      await pump(4);
      expect(barOf(latest())).toMatchObject({ first: "Couldn't send", second: '1 waiting' });
      expect(vi.getTimerCount()).toBe(1);
      const before = requests.length;
      await advance(4999);
      await pump(10);
      expect(requests).toHaveLength(before);
      await advance(1);
      await pumpUntil(() => requests.length > before);
    });
  });

  it('R6: never two timers: an event during the wait runs and moves the try to 5 s after that run, and the old due time runs nothing', async () => {
    showAs('visible');
    const { repository, requests, control } = await openedRecorded();
    await withFakeClock(async () => {
      await endsOffline(repository, control);
      expect(vi.getTimerCount()).toBe(1);
      await advance(3000);
      await act(async () => window.dispatchEvent(new Event('online')));
      await pumpUntil(() => requests.length === 6);
      await pumpUntil(() => latest().sync.running === false);
      await pump(4);
      expect(vi.getTimerCount()).toBe(1);
      await advance(2000); // the old due time
      await pump();
      expect(requests).toHaveLength(6);
      await advance(2999);
      await pump();
      expect(requests).toHaveLength(6);
      await advance(1);
      await pumpUntil(() => requests.length === 9);
    });
  });

  // What makes a run end so, and the flag of the value that then stands.
  const setEnd = ({ control, mode }, end) => {
    if (end === 'offline') control.offline = true;
    else mode.value = end;
  };
  const lift = ({ control, mode }) => {
    control.offline = false;
    mode.value = 'passes';
  };
  const FLAG = { offline: 'offline', failed: 'failed', updating: 'failed' };
  const endedSo = async (end) => {
    await pumpUntil(() => latest().sync[FLAG[end]] === true && latest().sync.running === false);
    await pump(4);
  };
  // The try at the next due time goes through and ends the series.
  const goesThroughAfter = async (wait, { requests }, end) => {
    const before = requests.length;
    await advance(wait - 1);
    await pump();
    expect(requests).toHaveLength(before);
    await advance(1);
    await pumpUntil(() => latest().sync[FLAG[end]] === false && latest().sync.running === false);
    await pump(4);
    expect(latest().waiting).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  };

  it.each(['offline', 'failed', 'updating'])('a try that finds another window syncing does not end the series after a run that ended %s', async (end) => {
    showAs('visible');
    const d = await openedRecorded();
    await withFakeClock(async () => {
      setEnd(d, end);
      await act(async () => window.dispatchEvent(new Event('online')));
      await endedSo(end);
      expect(await d.repository.takeSyncLease('another tab', Date.now(), 60000)).toBe(true);
      const tries = vi.spyOn(d.repository, 'takeSyncLease');
      const made = d.requests.length;
      await advance(5000);
      await pumpUntil(() => tries.mock.calls.length === 1 && latest().sync.running === false);
      await pump(4);
      expect(d.requests).toHaveLength(made);
      await d.repository.releaseSyncLease('another tab');
      lift(d);
      await goesThroughAfter(10000, d, end);
    });
  });

  it.each(['offline', 'failed', 'updating'])("another window's Save during a run that ends %s does not end the series", async (end) => {
    showAs('visible');
    const d = await openedRecorded();
    const other = otherWindow(d.repository);
    await withFakeClock(async () => {
      setEnd(d, end);
      let release;
      d.control.holdGet = new Promise((resolve) => (release = resolve));
      await act(async () => window.dispatchEvent(new Event('online')));
      await pumpUntil(() => gets(d.requests).length === 1);
      const [recipe] = await other.listRecipes();
      await act(async () => {
        await other.saveRecipe({ ...recipe, name: 'Saved in the other window' });
      });
      await pump(10);
      d.control.holdGet = null;
      await act(async () => release());
      await endedSo(end);
      await sendsFromThere(other, d.central);
      lift(d);
      await goesThroughAfter(5000, d, end);
    });
  });

  describe.each([
    ['failed', 3],
    ['updating', 1],
  ])('a run that ends %s is tried again (bug-failed-sync-says-will-try-again)', (end, perRun) => {
    it.each([
      ['with one change waiting', 1],
      ['with nothing waiting', 0],
    ])('%s: 5, 10, 20, 40, 60 and 60 s after each end, until a try goes through', async (_, waiting) => {
      showAs('visible');
      const d = await openedRecorded();
      const { requests } = d;
      await withFakeClock(async () => {
        setEnd(d, end);
        if (waiting) {
          await saveName(d.repository, 'Saved while the store was in trouble');
          await advance(1000);
        } else await act(async () => window.dispatchEvent(new Event('online')));
        await endedSo(end);
        expect(requests).toHaveLength(perRun);
        const from = recorded.length - 1;
        for (const wait of WAITS) {
          const before = requests.length;
          await advance(wait - 1);
          await pump();
          expect(requests, `no request ${wait - 1} ms after the end`).toHaveLength(before);
          await advance(1);
          await pumpUntil(() => requests.length === before + perRun);
          await pumpUntil(() => latest().sync.running === false);
          await pump(4);
          expect(requests, `one run at ${wait} ms`).toHaveLength(before + perRun);
        }
        for (const value of recorded.slice(from)) {
          expect(value.sync.failed).toBe(true);
          expect(value.waiting).toBe(waiting);
          expect(['Up to date', 'Sending']).not.toContain(barOf(value).first);
        }
        lift(d);
        await goesThroughAfter(60000, d, end);
      });
    });
  });

  it.each([
    ['recipe', 1],
    ['toolarge', 0],
  ])('a change the store refuses (%s) starts no try again', async (reason, stillWaiting) => {
    showAs('visible');
    const { repository, requests, mode } = await openedRecorded();
    await withFakeClock(async () => {
      mode.value = `refused:${reason}`;
      await saveName(repository, 'Refused by the store');
      await advance(1000);
      await pumpUntil(() => posts(requests).length === 1 && latest().sync.running === false);
      await pump(4);
      expect(await repository.waitingCount()).toBe(stillWaiting);
      const made = requests.length;
      await advance(200000);
      await pump();
      expect(requests).toHaveLength(made);
      expect(vi.getTimerCount()).toBe(0);
    });
  });
});

describe('the sign-in state at the opening read (bug-sync-signed-out-reload-flashes-up-to-date)', () => {
  const recorded = [];
  function Recorder() {
    const value = useDeviceState();
    useEffect(() => {
      recorded.push(value);
    });
    return <p>recorder</p>;
  }

  const signedOutAnswer = () => ({ type: 'opaqueredirect', status: 0, ok: false, headers: new Headers() });
  // The fake central with a mode in front of it ('signedOut' answers a sign-in that ran out), and a gate that keeps
  // every /api/changes request until the test lets it go (the open check on /api/state is not held).
  const inFront = (central, mode, gate) => async (path, init) => {
    if (gate.promise && path.startsWith('/api/changes')) await gate.promise;
    if (mode.value === 'signedOut') return signedOutAnswer();
    return central(path, init);
  };
  const barOf = (value) =>
    barLine({
      behind: value.behind,
      signedOut: value.sync.signedOut,
      failed: value.sync.failed,
      lookAt: value.sync.lookAt,
      offline: value.sync.offline,
      sending: value.sync.sending,
      waiting: value.waiting,
      held: Array.isArray(value.sync.held) ? value.sync.held.length : 0,
    });

  // A device whose last run ended signed out, then a provider mounted over it with the mode and the gate.
  async function reloadedWhileSignedOut(mode) {
    const central = fakeCentral();
    const { repository } = await joinedDevice(central);
    const earlier = createSync({
      repository,
      client: createClient({ transport: async () => signedOutAnswer(), timeoutMs: 1000 }),
      sleep: async () => {},
      locks: null,
      channel: null,
    });
    await earlier.reread();
    expect((await earlier.run('earlier')).end).toBe('signedOut');
    earlier.dispose();

    let release;
    const gate = { promise: new Promise((resolve) => (release = resolve)) };
    const watch = watched(inFront(central, mode, gate));
    recorded.length = 0;
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted.push({ root, container });
    await act(async () => {
      root.render(
        <DeviceStateProvider repository={repository} client={watch.client} sleep={async () => {}}>
          <Recorder />
        </DeviceStateProvider>,
      );
    });
    await settled(() => recorded.at(-1)?.known === true);
    return { repository, release: () => release(), ...watch };
  }
  const known = () => recorded.filter((value) => value.known === true);

  it('P1: a reload while signed out reads Sign in again from the first known value, never Up to date or a waiting line', async () => {
    const mode = { value: 'signedOut' };
    const { release, requests } = await reloadedWhileSignedOut(mode);
    expect(known().length).toBeGreaterThan(0);
    for (const value of known()) {
      expect(value.sync.signedOut).toBe(true);
      expect(barOf(value).first).toBe('Sign in again');
    }
    release();
    await settled(() => requests.some((request) => request.startsWith('GET /api/changes')) && recorded.at(-1).sync.running === false);
    for (const value of known()) expect(barOf(value).first).toBe('Sign in again');
    expect(recorded.at(-1).sync.signedOut).toBe(true);
  });

  it('P2: on the return from the sign-in page (?signin) the opening read does not take the stored state, and the open run ending ok clears it', async () => {
    window.history.replaceState({}, '', '/this-device?signin');
    try {
      const mode = { value: 'passes' };
      const { repository, release, requests } = await reloadedWhileSignedOut(mode);
      expect(known().length).toBeGreaterThan(0);
      for (const value of known()) {
        expect(value.sync.signedOut).toBe(false);
        expect(barOf(value).first).not.toBe('Sign in again');
      }
      release();
      await settled(() => requests.some((request) => request.startsWith('GET /api/changes')) && recorded.at(-1).sync.running === false && recorded.at(-1).sync.lastCheckedAt !== null);
      expect(recorded.at(-1).sync.signedOut).toBe(false);
      expect((await repository.deviceSyncState()).signedOut).toBeFalsy();
    } finally {
      window.history.replaceState({}, '', '/');
    }
  });
});

describe('a click or a touch into the window checks for changes (decide-sync-check-on-window-focus, bug-click-into-window-does-not-check)', { timeout: 60000 }, () => {
  // The rule reads performance.now(); the fake timers hold only the timers, so `go` moves both by the same step.
  let at = 0;
  let clock = null;
  beforeEach(() => {
    at = 10000;
    clock = vi.spyOn(performance, 'now').mockImplementation(() => at);
    showAs('visible');
  });
  afterEach(() => clock.mockRestore());

  async function go(ms, step = 100) {
    for (let left = ms; left > 0; left -= step) {
      const by = Math.min(step, left);
      at += by;
      await advance(by);
      await pump(2);
    }
    await pump(6);
  }
  async function faked(work) {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      return await work();
    } finally {
      vi.useRealTimers();
    }
  }
  // A press lands on an element inside the page and bubbles, as a finger, the Pencil or a mouse does.
  const press = () => act(async () => void mounted.at(-1).container.firstChild.dispatchEvent(new Event('pointerdown', { bubbles: true })));
  const focus = () => act(async () => void window.dispatchEvent(new Event('focus')));
  const becomes = (state) =>
    act(async () => {
      showAs(state);
      document.dispatchEvent(new Event('visibilitychange'));
    });
  const ENTRIES = [
    ['a press', press],
    ['a focus', focus],
  ];
  const checked = async (requests, count) => {
    await pumpUntil(() => gets(requests).length === count);
    await pumpUntil(() => seen.value.sync.running === false);
    await pump(4);
  };
  const rename = async (repository, name) => {
    const [recipe] = await repository.listRecipes();
    await act(async () => {
      await repository.saveRecipe({ ...recipe, name });
    });
  };

  it.each(ENTRIES)('P1: %s more than 10 s after the last run started checks 1 s later, and leaves no timer', async (_, enter) => {
    const { requests } = await openedDevice();
    await faked(async () => {
      await go(10001, 1000);
      await enter();
      await go(999);
      expect(requests).toEqual([]);
      await go(1);
      await checked(requests, 1);
      expect(gets(requests)).toHaveLength(1);
      expect(posts(requests)).toHaveLength(0);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it.each(ENTRIES)('P2: %s 3 s after the last run started is answered 10 s after that start; one 999 ms after it, never', async (_, enter) => {
    const { requests } = await openedDevice();
    await faked(async () => {
      await go(3000);
      await enter();
      await go(6999);
      expect(requests).toEqual([]);
      await go(1);
      await checked(requests, 1);

      await go(999);
      await enter();
      await go(30000, 500);
      expect(gets(requests)).toHaveLength(1);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it('P3: a press every 400 ms for 60 s makes 6 checks, 10 s apart', async () => {
    const { requests } = await openedDevice();
    const when = [];
    await faked(async () => {
      await go(20000, 1000);
      for (let turn = 0; turn < 150; turn += 1) {
        await press();
        await go(400);
        if (gets(requests).length > when.length) when.push(at);
      }
    });
    expect(when).toHaveLength(6);
    expect(when.slice(1).map((time, index) => time - when[index])).toEqual([10000, 10000, 10000, 10000, 10000]);
  });

  const RETURNS = [
    [
      'a focus while the page is hidden, then visible',
      async () => {
        showAs('hidden');
        await focus();
        await becomes('visible');
      },
    ],
    [
      'visible, then a focus at once',
      async () => {
        await becomes('visible');
        await focus();
      },
    ],
    [
      'visible, then a focus 200 ms later',
      async () => {
        await becomes('visible');
        await go(200);
        await focus();
      },
    ],
    [
      'a persisted pageshow, then a focus',
      async () => {
        await act(async () => pageshow(true));
        await focus();
      },
    ],
  ];

  describe.each(RETURNS)('P4: %s', (_, comesBack) => {
    it.each([
      ['with the first pull answered at once', false],
      ['with the first pull held', true],
    ])('one check in all, %s', async (__, held) => {
      const { requests, control } = await openedDevice();
      await faked(async () => {
        await go(20000, 1000);
        let release = () => {};
        if (held) control.holdGet = new Promise((resolve) => (release = resolve));
        await comesBack();
        await pumpUntil(() => gets(requests).length === 1);
        await go(15000, 500);
        expect(gets(requests)).toHaveLength(1);

        control.holdGet = null;
        await act(async () => release());
        await checked(requests, 1);
        await go(15000, 500);
        expect(gets(requests)).toHaveLength(1);
      });
    });
  });

  it.each([
    [
      "the iPad's own order: focus, focus, visibilitychange, all with the page visible after a hidden spell",
      async () => {
        await becomes('hidden');
        await go(5000, 500);
        showAs('visible');
        await focus();
        await focus();
        await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
      },
    ],
    [
      'a focus, then a press',
      async () => {
        await focus();
        await press();
      },
    ],
    [
      'visible, then a press 300 ms later',
      async () => {
        await becomes('visible');
        await go(300);
        await press();
      },
    ],
  ])('P4: %s: one check in all', async (_, comesBack) => {
    const { requests } = await openedDevice();
    await faked(async () => {
      await go(20000, 1000);
      await comesBack();
      await go(15000, 500);
      expect(gets(requests)).toHaveLength(1);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it('P5a: another window saves, a press here, and that window sends within the second: one check here, nothing sent', async () => {
    const { central, repository, requests } = await openedDevice();
    const other = otherWindow(repository);
    await faked(async () => {
      await go(20000, 1000);
      await rename(other, 'Saved there');
      await pumpUntil(() => seen.value.waiting === 1);
      await go(300);
      await press();
      await go(600);
      await sendsFromThere(other, central);
      await go(399);
      expect(requests).toEqual([]);
      await go(1);
      await checked(requests, 1);
      await go(30000, 500);
      expect(gets(requests)).toHaveLength(1);
      expect(posts(requests)).toHaveLength(0);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  // A spell of `kind` 100 s long: the try again now waits 60 s. `store.failing` and `control.offline` are the two kinds.
  async function longSpell(kind, work) {
    const central = fakeCentral();
    const { repository } = await joinedDevice(central);
    const store = { failing: false };
    const { requests, control, client } = watched(async (path, init) =>
      store.failing ? new Response('{}', { status: 500, headers: { 'Content-Type': 'application/json' } }) : central(path, init),
    );
    await mountProvider({ repository, client });
    await settled(() => seen.value?.known === true && seen.value.sync.running === false && seen.value.sync.lastCheckedAt !== null);
    await quiet(10);
    if (kind === 'offline') control.offline = true;
    else store.failing = true;
    await faked(async () => {
      await go(20000, 1000);
      await act(async () => window.dispatchEvent(new Event('online')));
      await go(100000, 500);
      expect(seen.value.sync[kind]).toBe(true);
      requests.length = 0;
      await work({
        requests,
        answersAgain: () => {
          control.offline = false;
          store.failing = false;
        },
      });
    });
  }

  it.each(['offline', 'failed'])('P5b: a long %s spell and the store answers again: a press checks 1 s later and the flag clears', async (kind) => {
    await longSpell(kind, async ({ requests, answersAgain }) => {
      answersAgain();
      await press();
      await go(900);
      expect(requests).toEqual([]);
      await go(100);
      await pumpUntil(() => gets(requests).length > 0);
      await pumpUntil(() => seen.value.sync[kind] === false && seen.value.sync.running === false);
    });
  });

  it('P5c: while the store still fails, a press takes the place of the try again, and the next try comes 5 s after its run', async () => {
    await longSpell('failed', async ({ requests }) => {
      expect(vi.getTimerCount()).toBe(1);
      await press();
      expect(vi.getTimerCount()).toBe(1);
      await go(1000);
      await pumpUntil(() => requests.length === 3 && seen.value.sync.running === false);
      await pump(4);
      expect(vi.getTimerCount()).toBe(1);
      await go(4999);
      expect(requests).toHaveLength(3);
      await go(1);
      await pumpUntil(() => requests.length === 6 && seen.value.sync.running === false);
    });
  });

  it('P6: a Save while the check of a press waits goes 1 s after the Save, in one run; a press after a Save does not move it', async () => {
    const { repository, requests } = await openedDevice();
    await faked(async () => {
      await go(20000, 1000);
      await press();
      await go(500);
      await rename(repository, 'Saved after the press');
      await go(999);
      expect(requests).toEqual([]);
      await go(1);
      await pumpUntil(() => posts(requests).length === 1);
      await pumpUntil(() => seen.value.sync.running === false && seen.value.waiting === 0);
      await go(15000, 500);
      expect(posts(requests)).toHaveLength(1);
      expect(gets(requests)).toHaveLength(2); // the one run: its pull, and its pull after the send

      await go(5000, 500);
      requests.length = 0;
      await rename(repository, 'Saved before the press');
      await go(500);
      await press();
      await go(499);
      expect(requests).toEqual([]);
      await go(1);
      await pumpUntil(() => posts(requests).length === 1);
      await pumpUntil(() => seen.value.sync.running === false && seen.value.waiting === 0);
      await go(15000, 500);
      expect(posts(requests)).toHaveLength(1);
      expect(gets(requests)).toHaveLength(2);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it('P7: a page hidden while the check of a press waits asks nothing; visible again, it checks at once', async () => {
    const { requests } = await openedDevice();
    await faked(async () => {
      await go(20000, 1000);
      await press();
      await go(500);
      await becomes('hidden');
      expect(vi.getTimerCount()).toBe(0);
      await go(15000, 500);
      expect(requests).toEqual([]);

      await becomes('visible');
      await checked(requests, 1);
      await go(15000, 500);
      expect(gets(requests)).toHaveLength(1);
    });
  });

  it.each(ENTRIES)('P8: %s while a run is out is followed by no run', async (_, enter) => {
    const { requests, control } = await openedDevice();
    await faked(async () => {
      await go(20000, 1000);
      let release;
      control.holdGet = new Promise((resolve) => (release = resolve));
      await act(async () => window.dispatchEvent(new Event('online')));
      await pumpUntil(() => gets(requests).length === 1);
      await go(2000);
      await enter();
      control.holdGet = null;
      await act(async () => release());
      await checked(requests, 1);
      await go(15000, 500);
      expect(gets(requests)).toHaveLength(1);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it('P9: a press or a focus before the open run has started, or just after it, adds no request to the open run\'s', async () => {
    const central = fakeCentral();
    const { repository } = await joinedDevice(central);
    const { requests, control, client } = watched(central);
    // The provider's first read of the device is held, so the open run has not started.
    let read;
    const firstRead = new Promise((resolve) => (read = resolve));
    const deviceSyncState = repository.deviceSyncState.bind(repository);
    vi.spyOn(repository, 'deviceSyncState').mockImplementation(async () => {
      await firstRead;
      return deviceSyncState();
    });
    let release;
    control.holdGet = new Promise((resolve) => (release = resolve));
    await faked(async () => {
      await mountProvider({ repository, client });
      await go(5000, 500);
      await press();
      await focus();
      await go(15000, 500);
      // Only the open-time check of /api/state has asked anything.
      expect([...gets(requests), ...posts(requests)]).toEqual([]);

      await act(async () => read());
      await pumpUntil(() => gets(requests).length === 1);
      await press();
      await focus();
      control.holdGet = null;
      await act(async () => release());
      await pumpUntil(() => seen.value?.known === true && seen.value.sync.running === false && seen.value.sync.lastCheckedAt !== null);
      await go(15000, 500);
      // The open run's kept pass and its pull, and nothing more.
      expect(gets(requests)).toHaveLength(2);
      expect(posts(requests)).toHaveLength(0);
    });
  });

  it('P10: a press on an element that stops its propagation is still heard, and is not prevented', async () => {
    const { requests } = await openedDevice();
    const element = mounted.at(-1).container.firstChild;
    element.addEventListener('pointerdown', (event) => event.stopPropagation());
    await faked(async () => {
      await go(20000, 1000);
      const event = new Event('pointerdown', { bubbles: true, cancelable: true });
      await act(async () => void element.dispatchEvent(event));
      expect(event.defaultPrevented).toBe(false);
      await go(1000);
      await checked(requests, 1);
      expect(gets(requests)).toHaveLength(1);
    });
  });

  it('P11: a press and then Check now make one check', async () => {
    const { requests } = await openedDevice();
    await faked(async () => {
      await go(20000, 1000);
      await press();
      await go(300);
      await act(async () => {
        await seen.value.run('press');
      });
      await go(15000, 500);
      expect(gets(requests)).toHaveLength(1);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it.each(ENTRIES)('F6: %s whose run found another window syncing does not stop the return that follows from sending', async (_, enter) => {
    const { repository, requests } = await openedDevice();
    const other = otherWindow(repository);
    expect(await repository.takeSyncLease('another tab', Date.now(), 60000)).toBe(true);
    // The other window saves and is closed: nothing sends it from there.
    await rename(other, 'Saved in the other window');
    await settled(() => seen.value.waiting === 1);
    const tries = vi.spyOn(repository, 'takeSyncLease');

    await faked(async () => {
      await go(20000, 1000);
      // The try again for the other window's Save has had its turns by now; count from here.
      tries.mockClear();
      await enter();
      await go(1000);
      await pumpUntil(() => tries.mock.calls.length === 1 && seen.value.sync.running === false);
      await pump(4);
      expect(requests).toEqual([]);

      await go(300);
      await becomes('hidden');
      await repository.releaseSyncLease('another tab');
      await go(300);
      await becomes('visible');
      await pumpUntil(() => posts(requests).length === 1);
      await pumpUntil(() => seen.value.waiting === 0 && seen.value.sync.running === false);
    });
  });

  it.each(ENTRIES)('F7: with the clock standing still after %s, a return checks again', async (_, enter) => {
    const { requests } = await openedDevice();
    await faked(async () => {
      await go(20000, 1000);
      await enter();
      await go(1000);
      await checked(requests, 1);

      await becomes('hidden');
      await becomes('visible');
      await checked(requests, 2);
      expect(gets(requests)).toHaveLength(2);
    });
  });

  it('after the unmount neither a press nor a focus starts anything, and both listeners are gone', async () => {
    const added = vi.spyOn(window, 'addEventListener');
    const removed = vi.spyOn(window, 'removeEventListener');
    const { requests } = await openedDevice();
    const of = (type) => added.mock.calls.filter(([name]) => name === type);
    expect(of('focus')).toHaveLength(1);
    expect(of('pointerdown')).toHaveLength(1);
    expect(of('pointerdown')[0][2]).toBe(true);
    const element = mounted.at(-1).container.firstChild;
    await act(async () => mounted.pop().root.unmount());
    for (const type of ['focus', 'pointerdown']) {
      const [, listener, capture] = of(type)[0];
      expect(removed.mock.calls.some(([name, gone, flag]) => name === type && gone === listener && flag === capture)).toBe(true);
    }
    await faked(async () => {
      await go(20000, 1000);
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      element.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      window.dispatchEvent(new Event('focus'));
      await go(15000, 500);
      expect(vi.getTimerCount()).toBe(0);
    });
    expect(requests).toEqual([]);
    added.mockRestore();
    removed.mockRestore();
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

// A save made as a check ends (bug-save-as-check-ends-waits). The sweep places one act at every answer the repository
// gives during a run, before the engine goes on, so that no moment of a run is left out.
describe('a save made at any moment of a run is sent (bug-save-as-check-ends-waits)', { timeout: 180000 }, () => {
  async function withFakeClock(work) {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      return await work();
    } finally {
      vi.useRealTimers();
    }
  }

  // The repository with a step between each of its answers and whoever asked. `runs` counts the runs that asked for
  // the lease, one each (there is no Web Lock here).
  function answered(repository) {
    const hook = { onAnswer: null, runs: 0 };
    const wrapped = new Proxy(repository, {
      get(target, name) {
        const value = target[name];
        if (typeof value !== 'function') return value;
        return (...args) => {
          const out = value.apply(target, args);
          if (typeof out?.then !== 'function') return out;
          return out.then(async (result) => {
            if (name === 'takeSyncLease') hook.runs += 1;
            await hook.onAnswer?.();
            return result;
          });
        };
      },
    });
    return { hook, wrapped };
  }

  // A mounted, joined device whose open run has ended. `raw` is the repository the test acts on, uncounted; `mode`
  // makes the next requests end a run by name.
  async function swept({ clashes = 0 } = {}) {
    const central = fakeCentral();
    const mode = { value: 'passes' };
    let other = null;
    const otherDevice = async () => {
      if (other) return other;
      const { repository } = await joinedDevice(central);
      const engine = createSync({ repository, client: createClient({ transport: central }), sleep: async () => {}, channel: null });
      other = { repository, engine };
      return other;
    };
    const { repository: raw } = await joinedDevice(central);
    const factory = globalThis.indexedDB;
    // Each round keeps one copy on this device, so there is one more thing to Clear.
    if (clashes > 0) {
      const b = await otherDevice();
      const a = createSync({ repository: raw, client: createClient({ transport: central }), sleep: async () => {}, channel: null });
      for (let round = 0; round < clashes; round += 1) {
        for (const [device, engine, from] of [[b.repository, b.engine, 'B'], [raw, a, 'A']]) {
          if (from === 'B') await engine.run('before');
          const [recipe] = await device.listRecipes();
          await device.saveRecipe({ ...recipe, description: `From ${from} ${round}` });
          await engine.run('clash');
        }
      }
      a.dispose();
      expect(await raw.lookAtEntries()).toHaveLength(clashes);
    }
    const watch = watched(async (path, init) => {
      if (mode.value === 'signedOut') return { type: 'opaqueredirect', status: 0, ok: false, headers: new Headers() };
      if (mode.value === 'failed') return new Response('{}', { status: 500, headers: { 'Content-Type': 'application/json' } });
      if (mode.value === 'updating') return new Response(JSON.stringify({ error: 'updating' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
      return central(path, init);
    });
    const { hook, wrapped } = answered(raw);
    await mountProvider({ repository: wrapped, client: watch.client });
    await settled(() => seen.value?.known === true && seen.value.sync.running === false && seen.value.sync.lastCheckedAt !== null);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 10)));
    watch.requests.length = 0;
    return { central, factory, raw, hook, mode, otherDevice, ...watch };
  }

  // The causes of each end, and how each is lifted.
  const CAUSES = {
    ok: { set: async () => {}, lift: async () => {} },
    offline: { set: async (d) => void (d.control.offline = true), lift: async (d) => void (d.control.offline = false) },
    failed: { set: async (d) => void (d.mode.value = 'failed'), lift: async (d) => void (d.mode.value = 'passes') },
    signedOut: { set: async (d) => void (d.mode.value = 'signedOut'), lift: async (d) => void (d.mode.value = 'passes') },
    updating: { set: async (d) => void (d.mode.value = 'updating'), lift: async (d) => void (d.mode.value = 'passes') },
    busy: {
      set: async (d) => void (await d.raw.takeSyncLease('another tab', Date.now(), 60000)),
      lift: async (d) => void (await d.raw.releaseSyncLease('another tab')),
    },
  };

  let serial = 0;
  async function rename(raw, index = 0) {
    const recipe = (await raw.listRecipes())[index];
    serial += 1;
    await raw.saveRecipe({ ...recipe, name: `Renamed ${serial}` });
  }

  const unsent = async (raw) => (await raw.waitingCount()) + (await raw.pendingClears()).length;
  const running = () => seen.value.sync.running;
  async function atRest() {
    await pump(4);
    await pumpUntil(() => running() === false);
    await pump(4);
  }
  const press = () =>
    act(async () => {
      await seen.value.run('press');
    });

  // One run with `deed` done when its answer number k arrives. Answers false when the run has no k answers.
  async function runWithDeedAt(d, k, deed) {
    let count = 0;
    let done = null;
    d.hook.onAnswer = async () => {
      count += 1;
      if (count !== k) return;
      d.hook.onAnswer = null;
      done = deed();
      await done.awaited;
    };
    await press();
    d.hook.onAnswer = null;
    if (done === null) return false;
    await act(async () => {
      await done.whole;
    });
    return true;
  }
  const awaited = (work) => () => {
    const whole = work();
    return { whole, awaited: whole };
  };
  const notAwaited = (work) => () => ({ whole: work(), awaited: undefined });

  // The sweep: k goes up until the run has no more answers. `lost` are the answers after which something still waited
  // a second and a run after the cause was lifted; `extra` those followed by a request in the next 4 s.
  async function sweep(d, { cause, before = async () => {}, deed }) {
    const lost = [];
    const extra = [];
    let k = 1;
    for (; k < 100; k += 1) {
      await atRest();
      await cause.set(d);
      // No rest after it: the run starts with this Save's recount still out, as a press just after a Save does.
      await before(d);
      const fired = await runWithDeedAt(d, k, deed);
      await atRest();
      await cause.lift(d);
      if (!fired) break;
      await advance(1000);
      await atRest();
      if ((await unsent(d.raw)) > 0) {
        lost.push(k);
        await press();
        await atRest();
        expect(await unsent(d.raw)).toBe(0);
      }
      const made = d.requests.length;
      await advance(4000);
      await atRest();
      if (d.requests.length !== made) extra.push(k);
    }
    return { answers: k - 1, lost, extra };
  }

  // The fewest answers a run of each kind has, so that a sweep of nothing cannot pass.
  const SAVES = [
    ['ok, nothing to send', 'ok', 16, false],
    ['ok, something sent', 'ok', 28, true],
    ['offline', 'offline', 8, false],
    ['failed', 'failed', 9, false],
    ['signedOut', 'signedOut', 9, false],
    ['updating', 'updating', 9, false],
    ['busy', 'busy', 4, false],
  ];

  it.each(SAVES)('a Save at each answer of a run that ends %s', async (_, end, atLeast, sends) => {
    const d = await swept();
    await withFakeClock(async () => {
      const swept_ = await sweep(d, {
        cause: CAUSES[end],
        before: sends ? () => rename(d.raw) : undefined,
        deed: awaited(() => rename(d.raw, 1)),
      });
      expect(swept_.answers).toBeGreaterThanOrEqual(atLeast);
      expect({ lost: swept_.lost, extra: swept_.extra }).toEqual({ lost: [], extra: [] });
    });
  });

  it.each(SAVES.filter(([, end]) => end === 'ok'))('a Save started and not awaited at each answer of a run that ends %s', async (_, end, atLeast, sends) => {
    const d = await swept();
    await withFakeClock(async () => {
      const swept_ = await sweep(d, {
        cause: CAUSES[end],
        before: sends ? () => rename(d.raw) : undefined,
        deed: notAwaited(() => rename(d.raw, 1)),
      });
      expect(swept_.answers).toBeGreaterThanOrEqual(atLeast);
      expect({ lost: swept_.lost, extra: swept_.extra }).toEqual({ lost: [], extra: [] });
    });
  });

  it.each(SAVES.filter(([, end]) => end === 'ok'))('a Clear at each answer of a run that ends %s', async (_, end, atLeast, sends) => {
    const d = await swept({ clashes: atLeast + 8 });
    await withFakeClock(async () => {
      const swept_ = await sweep(d, {
        cause: CAUSES[end],
        before: sends ? () => rename(d.raw) : undefined,
        deed: awaited(async () => d.raw.clearEntry((await d.raw.lookAtEntries())[0])),
      });
      expect(swept_.answers).toBeGreaterThanOrEqual(atLeast);
      expect({ lost: swept_.lost, extra: swept_.extra }).toEqual({ lost: [], extra: [] });
    });
  });

  // With the cause not lifted: the one follow-up run, then the try again. `later` are the runs in the 8 s after it: the
  // first try, at 5 s, for every end but signed out, which a try cannot mend.
  it.each([
    ['offline', 1],
    ['failed', 1],
    ['signedOut', 0],
    ['updating', 1],
    ['busy', 1],
  ])('a Save during a run that keeps ending %s is followed by one run', async (end, later) => {
    const d = await swept();
    await withFakeClock(async () => {
      await CAUSES[end].set(d);
      const from = d.hook.runs;
      expect(await runWithDeedAt(d, 3, awaited(() => rename(d.raw)))).toBe(true);
      await atRest();
      expect(d.hook.runs - from).toBe(1);
      await advance(1000);
      await atRest();
      expect(d.hook.runs - from).toBe(2);
      for (let second = 0; second < 8; second += 1) {
        await advance(1000);
        await atRest();
      }
      expect(d.hook.runs - from).toBe(2 + later);
      expect(await d.raw.waitingCount()).toBe(1);
    });
  });

  it("a run that lands another device's change, with no save here, is followed by no run", async () => {
    const d = await swept();
    const b = await d.otherDevice();
    await rename(b.repository);
    expect((await b.engine.run('b')).end).toBe('ok');
    await withFakeClock(async () => {
      const revision = seen.value.sync.applied.revision;
      const from = d.hook.runs;
      await press();
      await atRest();
      expect(seen.value.sync.applied.revision).toBe(revision + 1);
      await advance(8000);
      await atRest();
      expect(d.hook.runs - from).toBe(1);
    });
  });

  const hiddenOrShown = (state) =>
    act(async () => {
      showAs(state);
      document.dispatchEvent(new Event('visibilitychange'));
    });

  it("another window's Save that is not sent from there goes from here 5 s later (bug-sync-save-then-close-window-waits)", async () => {
    showAs('visible');
    const { repository, requests } = await openedDevice();
    const other = otherWindow(repository);
    await withFakeClock(async () => {
      await rename(other);
      await pump(10);
      await advance(4999);
      await pump();
      expect(requests).toEqual([]);
      await advance(1);
      await pumpUntil(() => posts(requests).length === 1);
      await pumpUntil(() => seen.value.waiting === 0 && running() === false);
      await pump(4);
      expect(await repository.waitingCount()).toBe(0);
      expect(posts(requests)).toHaveLength(1);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it("another window's Save that reaches the store before 5 s makes no request here", async () => {
    showAs('visible');
    const { central, repository, requests } = await openedDevice();
    const other = otherWindow(repository);
    await withFakeClock(async () => {
      await rename(other);
      await pump(10);
      await advance(2000);
      await sendsFromThere(other, central);
      await advance(200000);
      await pump(20);
      expect(requests).toEqual([]);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it("another window's Clear that is not sent from there goes from here 5 s later", async () => {
    showAs('visible');
    const d = await swept({ clashes: 1 });
    globalThis.indexedDB = d.factory;
    const other = otherWindow(d.raw);
    await withFakeClock(async () => {
      await other.clearEntry((await other.lookAtEntries())[0]);
      await pump(10);
      await advance(4999);
      await pump();
      expect(d.requests).toEqual([]);
      await advance(1);
      await pumpUntil(() => posts(d.requests).length === 1);
      await atRest();
      expect(await d.raw.pendingClears()).toEqual([]);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it("a hidden page arms no timer for another window's Save, and the return sends it at once", async () => {
    showAs('visible');
    const { repository, requests } = await openedDevice();
    const other = otherWindow(repository);
    await withFakeClock(async () => {
      await hiddenOrShown('hidden');
      await rename(other);
      await pump(10);
      expect(vi.getTimerCount()).toBe(0);
      await advance(200000);
      await pump();
      expect(requests).toEqual([]);
      await hiddenOrShown('visible');
      await pumpUntil(() => posts(requests).length === 1);
      await pumpUntil(() => seen.value.waiting === 0 && running() === false);
    });
  });

  it('a Clear pressed with no connection, nothing else waiting, is sent by the next try (bug-sync-offline-clear-not-tried-again)', async () => {
    showAs('visible');
    const d = await swept({ clashes: 1 });
    await withFakeClock(async () => {
      d.control.offline = true;
      await act(async () => {
        await d.raw.clearEntry((await d.raw.lookAtEntries())[0]);
      });
      await advance(1000);
      await pumpUntil(() => seen.value.sync.offline === true && running() === false);
      await pump(4);
      expect(await d.raw.waitingCount()).toBe(0);
      expect(posts(d.requests)).toEqual([]);
      d.control.offline = false;
      await advance(5000);
      await pumpUntil(() => posts(d.requests).length === 1);
      await atRest();
      expect(await d.raw.pendingClears()).toEqual([]);
      expect(seen.value.sync.offline).toBe(false);
      expect(vi.getTimerCount()).toBe(0);
    });
  });
});
