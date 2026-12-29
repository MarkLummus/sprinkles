// The sync engine (plan 17-08): one run on one device against the fake central store, in fake-indexeddb. Every
// engine here gets its own injected locks and its own channel, because Node has a real navigator.locks and a
// process-wide BroadcastChannel that would otherwise be shared by every "device" of a test (Bishop's note on
// lines 23, 143 and 209); a `locks: null` passed in is never defaulted back.
import { fittingDraft } from '../../tests/kept-drafts.js';
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRepository } from '../store/repository.js';
import { seedIfEmpty } from '../store/seed.js';
import { DB_NAME } from '../store/db.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { fakeCentral } from '../../tests/fake-central.js';
import { chaos } from '../../tests/chaos.js';
import { DATA_VERSION } from '../domain/dataVersion.js';
import { codeFromVersionId } from '../domain/sheetCode.js';
import { barLine, pageBlock } from '../domain/syncState.js';
import { createClient } from './client.js';
import { runFirstCopy } from './firstCopy.js';
import { createSync } from './sync.js';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});
afterEach(() => {
  vi.useRealTimers();
});

const group = (recipeId) => structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === recipeId));
const coconut = group('coconut');
// standard-base-v2 has no batch and no child, so an edit to it is never late; coconut's two versions each hold a batch.
const standard = group('standard-base');
const [, V1] = standard.versions;
const [B1] = coconut.batches;
const titled = (version, sheetTitle) => ({ ...structuredClone(version), sheetTitle });
const tasted = (batch, note) => ({ ...structuredClone(batch), tasting: { ...structuredClone(batch.tasting), note } });

// A lock of the Web Locks shape, one per engine; two engines given the same one are two tabs of one device.
function fakeLocks() {
  const held = new Set();
  return {
    async request(name, options, callback) {
      if (options?.ifAvailable && held.has(name)) return callback(null);
      held.add(name);
      try {
        return await callback({ name });
      } finally {
        held.delete(name);
      }
    },
  };
}

// Two channels as the browser links them: what one posts, the other's onmessage gets, as another tab's would (a channel
// never hears itself). `posted` keeps what each one posted.
function linkedChannels() {
  const make = () => ({
    posted: [],
    closed: false,
    onmessage: null,
    peer: null,
    postMessage(message) {
      this.posted.push(message);
      const peer = this.peer;
      queueMicrotask(() => peer?.onmessage?.({ data: structuredClone(message) }));
    },
    close() {
      this.closed = true;
    },
  });
  const first = make();
  const second = make();
  first.peer = second;
  second.peer = first;
  return [first, second];
}

function fakeChannel() {
  const channel = {
    posted: [],
    closed: false,
    postMessage(message) {
      channel.posted.push(message);
    },
    close() {
      channel.closed = true;
    },
  };
  return channel;
}

// Every store of the database, read raw, from the database factory a device was made with.
function snapshot(factory) {
  const STORES = ['recipes', 'versions', 'batches', 'syncMeta', 'syncState', 'kept', 'syncNotes', 'drafts'];
  return new Promise((resolve, reject) => {
    const request = factory.open(DB_NAME);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(STORES, 'readonly');
      const reads = STORES.map((name) => tx.objectStore(name).getAll());
      tx.oncomplete = () => {
        db.close();
        resolve(Object.fromEntries(STORES.map((name, index) => [name, reads[index].result])));
      };
      tx.onerror = () => reject(tx.error);
    };
  });
}

const HTML_STOPPED = '<!DOCTYPE html><html><body>Error 1102</body></html>';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// What a failure of the link looks like to the client, by name.
function failure(mode) {
  if (mode === 'offline') throw new TypeError('Failed to reach the store');
  if (mode === 'stopped') return new Response(HTML_STOPPED, { status: 503, headers: { 'Content-Type': 'text/html' } });
  if (mode === 'updating') return new Response(JSON.stringify({ error: 'updating' }), { status: 503, headers: JSON_HEADERS });
  if (mode === 'tooOld') return new Response(JSON.stringify({ error: 'update', dataVersion: 1e6 }), { status: 426, headers: JSON_HEADERS });
  return { type: 'opaqueredirect', status: 0, ok: false, headers: new Headers() }; // signedOut
}

// The link between a device and the fake, in front of chaos: requests are counted from the engine's first,
// `fail` makes the next requests fail by name, `downFrom` makes every request from the Nth on throw, and
// `holdNext` keeps the next request until the release function is called.
function gated(inner, gate) {
  return async (path, init = {}) => {
    gate.count += 1;
    const n = gate.count;
    gate.log.push({ n, path, method: init.method ?? 'GET' });
    const hold = gate.holds.get(n);
    if (hold) await hold;
    if (n >= gate.downFrom) throw new TypeError('Failed to reach the store');
    const mode = gate.queue.shift();
    if (mode) return failure(mode);
    return inner(path, init);
  };
}

function makeGate() {
  const gate = { count: 0, log: [], queue: [], holds: new Map(), downFrom: Infinity };
  gate.fail = (mode, times = 1) => gate.queue.push(...Array(times).fill(mode));
  gate.holdNext = (skip = 0) => {
    let release;
    gate.holds.set(gate.count + skip + 1, new Promise((resolve) => (release = resolve)));
    return release;
  };
  gate.since = (mark = 0) => gate.log.slice(mark);
  return gate;
}

// One device: its own database, joined to the fake by the first copy through a plain client, and an engine whose
// client goes through the gate and chaos(plan). `options` reaches createSync as given (locks: null is the lease
// path), so a test can give it any of the engine's arguments.
async function device(central, { plan = {}, now = () => 1_000_000, sleep, ...options } = {}) {
  const factory = new IDBFactory();
  globalThis.indexedDB = factory;
  const repository = createRepository();
  await seedIfEmpty(repository);
  const joined = await runFirstCopy({ repository, client: createClient({ transport: central }), secureContext: false });
  expect(joined).toEqual({ end: 'ready', offline: false });
  const gate = makeGate();
  const link = chaos(central, plan);
  const client = createClient({ transport: gated(link, gate) });
  const sleeps = [];
  const channel = fakeChannel();
  const engine = createSync({
    repository,
    client,
    now,
    sleep: sleep ?? (async (ms) => void sleeps.push(ms)),
    locks: fakeLocks(),
    channel,
    ...options,
  });
  await engine.reread();
  return { repository, client, engine, link, gate, channel, sleeps, factory, central };
}

// What the fake holds, read straight from it.
async function storeRecord(central, id) {
  const response = await central('/api/changes?after=0&limit=100', { method: 'GET', headers: { 'X-Sprinkles-Data-Version': String(DATA_VERSION) } });
  const text = await response.text();
  const page = JSON.parse(text);
  return page.items.find((item) => item.kind === 'record' && item.id === id);
}

// ---------------------------------------------------------------------------------------------------------------
// Task 1 (the tracer): one device sends an edit and pulls another's
// ---------------------------------------------------------------------------------------------------------------
describe('one run: an edit is sent and another device edit is pulled', () => {
  it('sends a saved edit: the fake holds it, nothing waits, lastSentAt is the given now', async () => {
    const central = fakeCentral();
    const a = await device(central, { now: () => 1_700_000_000_000 });
    const edited = titled(V1, 'More coconut');
    await a.repository.saveVersion(edited);
    expect(await a.repository.waitingCount()).toBe(1);

    const result = await a.engine.run('test');

    expect(result).toEqual({ end: 'ok', newWork: false });
    expect(JSON.parse((await storeRecord(central, V1.id)).body)).toEqual(edited);
    expect(await a.repository.waitingCount()).toBe(0);
    expect(a.engine.getState()).toMatchObject({ waiting: 0, lastSentAt: 1_700_000_000_000, lastCheckedAt: 1_700_000_000_000, running: false });
    expect(a.engine.getState().lastResult).toEqual({ kind: 'sent', count: 1 });
  });

  it('pulls a second device edit on its next run', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    const edited = titled(V1, 'More coconut');
    await b.repository.saveVersion(edited);
    await b.engine.run('test');

    expect(await a.engine.run('test')).toEqual({ end: 'ok', newWork: false });

    expect(await a.repository.getVersion(V1.id)).toEqual(edited);
    expect((await a.repository.deviceSyncState()).cursor).toBe((await b.repository.deviceSyncState()).cursor);
    expect(a.engine.getState().applied).toMatchObject({ revision: 1, recipeIds: [standard.recipe.id] });
  });

  it('reaches the store only through client.js and the repository: the module names no request function', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync(new URL('./sync.js', import.meta.url), 'utf8');
    expect(source.match(/fetch/g)).toBeNull();
    expect(source).not.toMatch(/from 'idb'/);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Task 2: the lock, the coalesced re-run, the tries, the chunks, the second pull and the state
// ---------------------------------------------------------------------------------------------------------------
const changesGets = (gate, mark = 0) => gate.since(mark).filter((request) => request.method === 'GET' && request.path.startsWith('/api/changes'));
const posts = (gate, mark = 0) => gate.since(mark).filter((request) => request.method === 'POST');

describe('two runs at once, and the lock', () => {
  it('two run calls at once make one run and one coalesced re-run after it', async () => {
    const central = fakeCentral();
    const a = await device(central);
    await a.repository.saveVersion(titled(V1, 'Edited'));

    const first = a.engine.run('one');
    const second = a.engine.run('two');

    expect(second).toBe(first);
    await first;
    // The first run: the kept pass, the pull, one send, the pull after it (one GET kept + 3 GETs + 1 POST for the
    // run) and the re-run: one GET. No send twice.
    expect(posts(a.gate)).toHaveLength(1);
    expect(changesGets(a.gate).map((request) => request.path.includes('only=kept'))).toEqual([true, false, false, false]);
    expect(a.engine.getState().running).toBe(false);
  });

  it('a run asked for while one is sending answers for both: the joined press reads Sent 1 change, not Nothing to send (bug-sync-send-now-says-nothing-to-send)', async () => {
    const central = fakeCentral();
    const a = await device(central, { now: () => 4242 });
    await a.repository.saveVersion(titled(V1, 'Edited'));
    const release = a.gate.holdNext(2); // the kept pass, the pull, then the POST

    const first = a.engine.run('return');
    await vi.waitFor(() => expect(a.gate.log).toHaveLength(3));
    const second = a.engine.run('send-now');
    expect(second).toBe(first);
    release();

    expect(await second).toEqual({ end: 'ok', newWork: false });
    expect(a.engine.getState().lastResult).toEqual({ kind: 'sent', count: 1 });
    expect(posts(a.gate)).toHaveLength(1);

    // A later lone run starts a new chain at 0.
    await a.engine.run('alone');
    expect(a.engine.getState().lastResult).toEqual({ kind: 'nothing', at: 4242 });
  });

  it('a lock already held makes run return busy with no request', async () => {
    const central = fakeCentral();
    const held = { request: async (name, options, callback) => callback(null) };
    const a = await device(central, { locks: held });
    await a.repository.saveVersion(titled(V1, 'Edited'));

    expect(await a.engine.run('test')).toEqual({ end: 'busy', newWork: false });

    expect(a.gate.log).toHaveLength(0);
    expect(a.engine.getState()).toMatchObject({ running: false, failed: false, offline: false, signedOut: false, waiting: 1 });
    expect(a.channel.posted).toEqual([]);
  });

  // Plan 17-13: the provider's open run can end busy while the engine's first read of the device is still in flight;
  // the run's end re-counts what waits and must not drop that read's answer about the stored failed state.
  it('a run that ends busy while the first re-read is in flight does not drop the stored failed state that read found (plan 17-13)', async () => {
    const central = fakeCentral();
    const first = await device(central);
    await first.repository.recordSyncOutcome({ failed: true, lastCheckedAt: 77 });
    const held = { request: async (name, options, callback) => callback(null) };
    const engine = createSync({ repository: first.repository, client: first.client, now: () => 1_000_000, sleep: async () => {}, locks: held, channel: fakeChannel() });

    expect(await engine.run('open')).toEqual({ end: 'busy', newWork: false });
    await vi.waitFor(() => expect(engine.getState().failed).toBe(true));
    expect(engine.getState().lastCheckedAt).toBe(77);
  });

  it('asks the lock for the name sprinkles-sync with ifAvailable', async () => {
    const central = fakeCentral();
    const asked = [];
    const locks = { request: async (name, options, callback) => (asked.push({ name, options }), callback({ name })) };
    const a = await device(central, { locks });
    await a.engine.run('test');
    expect(asked).toEqual([{ name: 'sprinkles-sync', options: { ifAvailable: true } }]);
  });

  it('with no locks object a lease row is taken and released; locks: null is never defaulted back to navigator.locks', async () => {
    const central = fakeCentral();
    const a = await device(central, { locks: null });
    const taken = [];
    const original = a.repository.takeSyncLease;
    a.repository.takeSyncLease = async (...args) => (taken.push(args), original(...args));

    expect(await a.engine.run('test')).toEqual({ end: 'ok', newWork: false });

    expect(taken).toHaveLength(1);
    expect(taken[0][1]).toBe(1_000_000);
    expect(taken[0][2]).toBe(60000);
    expect((await snapshot(a.factory)).syncState.map((row) => row.key)).toEqual(['device']);
  });

  it('a lease another owner holds that has not expired ends the run busy: no request, nothing written to the device row, failed stays false', async () => {
    const central = fakeCentral();
    const a = await device(central, { locks: null });
    await a.repository.takeSyncLease('another tab', 1_000_000, 60000);
    const before = (await snapshot(a.factory)).syncState.find((row) => row.key === 'device');

    expect(await a.engine.run('test')).toEqual({ end: 'busy', newWork: false });

    expect(a.gate.log).toHaveLength(0);
    expect((await snapshot(a.factory)).syncState.find((row) => row.key === 'device')).toEqual(before);
    expect(a.engine.getState().failed).toBe(false);
    expect(a.engine.getState().lastResult).toBeNull();
  });

  it('a lease that has expired is taken over', async () => {
    const central = fakeCentral();
    const a = await device(central, { locks: null });
    await a.repository.takeSyncLease('another tab', 0, 60000);
    expect((await a.engine.run('test')).end).toBe('ok');
  });

  it('where the lease cannot be had either the run goes ahead', async () => {
    const central = fakeCentral();
    const a = await device(central, { locks: null });
    a.repository.takeSyncLease = async () => {
      throw new Error('storage');
    };
    expect((await a.engine.run('test')).end).toBe('ok');
    expect(changesGets(a.gate).length).toBeGreaterThan(0);
  });
});

describe('the tries and the ends', () => {
  it('offline on the first two tries and ok on the third sends, with sleeps of about 1000 and 3000 ms', async () => {
    const central = fakeCentral();
    const a = await device(central);
    await a.repository.saveVersion(titled(V1, 'Edited'));
    a.gate.fail('offline', 2);

    expect(await a.engine.run('test')).toEqual({ end: 'ok', newWork: false });

    expect(a.sleeps).toEqual([1000, 3000]);
    expect(await a.repository.waitingCount()).toBe(0);
  });

  it('offline on all three tries ends offline, with no further request and nothing lost', async () => {
    const central = fakeCentral();
    const a = await device(central);
    await a.repository.saveVersion(titled(V1, 'Edited'));
    a.gate.fail('offline', 3);

    expect(await a.engine.run('test')).toEqual({ end: 'offline', newWork: false });

    expect(a.gate.log).toHaveLength(3);
    expect(a.sleeps).toEqual([1000, 3000]);
    expect(a.engine.getState()).toMatchObject({ offline: true, waiting: 1, lastResult: { kind: 'offline' } });
    expect(await a.repository.waitingCount()).toBe(1);
  });

  it('signedOut ends the run at once: one request, no sleep, nothing written but the sign-in state on the device row', async () => {
    const central = fakeCentral();
    const a = await device(central);
    await a.repository.saveVersion(titled(V1, 'Edited'));
    const before = await snapshot(a.factory);
    a.gate.fail('signedOut');

    expect(await a.engine.run('test')).toEqual({ end: 'signedOut', newWork: false });

    expect(a.gate.log).toHaveLength(1);
    expect(a.sleeps).toEqual([]);
    expect(await snapshot(a.factory)).toEqual({ ...before, syncState: before.syncState.map((row) => (row.key === 'device' ? { ...row, signedOut: true } : row)) });
    expect(a.engine.getState()).toMatchObject({ signedOut: true, offline: false, failed: false, waiting: 1, lastResult: null });
    expect(a.channel.posted).toEqual([]);
  });

  it('a 503 HTML page three times ends failed', async () => {
    const central = fakeCentral();
    const a = await device(central);
    a.gate.fail('stopped', 3);

    expect(await a.engine.run('test')).toEqual({ end: 'failed', newWork: false });

    expect(a.gate.log).toHaveLength(3);
    expect(a.sleeps).toEqual([1000, 3000]);
    expect(a.engine.getState().failed).toBe(true);
  });

  it('a run while behind makes no request and ends tooOld (N39); a 426 sets behind', async () => {
    const central = fakeCentral();
    const a = await device(central);
    a.gate.fail('tooOld');

    expect(await a.engine.run('test')).toEqual({ end: 'tooOld', newWork: false });
    expect(a.gate.log).toHaveLength(1);
    expect(a.engine.getState().behind).toBe(true);

    expect(await a.engine.run('again')).toEqual({ end: 'tooOld', newWork: false });
    expect(a.gate.log).toHaveLength(1);
    expect(a.engine.getState().lastResult).toBeNull();
  });
});

// A link that answers every GET /api/changes with the page the real answer would be, one item's rev made a string:
// the one defect the client's envelope check refuses (K40).
function stuckPage(transport) {
  return async (path, init) => {
    const response = await transport(path, init);
    if (!path.startsWith('/api/changes') || (init?.method ?? 'GET') !== 'GET' || path.includes('only=kept')) return response;
    const page = await response.json();
    if (page.items.length > 0) page.items[0].rev = String(page.items[0].rev);
    return new Response(JSON.stringify(page), { status: 200, headers: JSON_HEADERS });
  };
}

// Another device's change in the store: one saved recipe name, sent.
async function otherDeviceChanges(central, edit) {
  const b = await device(central);
  await edit(b.repository);
  expect((await b.engine.run('b')).end).toBe('ok');
  return b;
}

describe('the failed state, the stuck page and the updating answer', () => {
  it('a signedOut end is kept on the device row for the opening read; an ok end clears it; offline and busy ends leave it; a plain re-read never takes it (bug-sync-signed-out-reload-flashes-up-to-date)', async () => {
    const central = fakeCentral();
    const a = await device(central);
    await a.repository.saveVersion(titled(V1, 'Edited'));
    const another = async (options = {}) => {
      const engine = createSync({ repository: a.repository, client: a.client, now: () => 1_000_000, sleep: async () => {}, locks: fakeLocks(), channel: fakeChannel(), ...options });
      await engine.reread();
      return engine;
    };
    a.gate.fail('signedOut');
    expect((await a.engine.run('out')).end).toBe('signedOut');
    expect((await a.repository.deviceSyncState()).signedOut).toBe(true);

    const second = await another();
    await second.reread({ opening: true });
    expect(second.getState().signedOut).toBe(true);
    const third = await another();
    expect(third.getState().signedOut).toBe(false);

    a.gate.fail('offline', 3);
    expect((await a.engine.run('offline')).end).toBe('offline');
    expect((await a.repository.deviceSyncState()).signedOut).toBe(true);
    const busy = await another({ locks: { request: async (name, options, callback) => callback(null) } });
    expect((await busy.run('busy')).end).toBe('busy');
    expect((await a.repository.deviceSyncState()).signedOut).toBe(true);

    expect((await a.engine.run('ok')).end).toBe('ok');
    expect((await a.repository.deviceSyncState()).signedOut).toBe(false);
    const fresh = await another();
    await fresh.reread({ opening: true });
    expect(fresh.getState().signedOut).toBe(false);
  });

  it('the real client over a page with one item whose rev is a string and one sound item: three tries, failed, no POST, nothing written, the change still waits, the next run asks after the same cursor', async () => {
    const central = fakeCentral();
    const a = await device(central);
    expect((await a.engine.run('first')).end).toBe('ok'); // the kept pass is done, so the stores below are the whole story
    await otherDeviceChanges(central, async (repository) => {
      await repository.saveVersion(titled(V1, 'From B'));
      await repository.saveRecipe({ ...structuredClone(standard.recipe), description: 'From B' });
    });
    const ownEdit = tasted(B1, 'A tasting');
    await a.repository.saveBatch(ownEdit);
    const before = await snapshot(a.factory);
    const mark = a.gate.count;
    const stuck = createSync({
      repository: a.repository,
      client: createClient({ transport: stuckPage(gated(a.link, a.gate)) }),
      now: () => 1_000_000,
      sleep: async () => {},
      locks: fakeLocks(),
      channel: fakeChannel(),
    });

    expect(await stuck.run('test')).toEqual({ end: 'failed', newWork: false });

    expect(posts(a.gate, mark)).toHaveLength(0);
    expect(changesGets(a.gate, mark)).toHaveLength(3);
    const after = await snapshot(a.factory);
    const device_ = (snap) => snap.syncState.find((row) => row.key === 'device');
    expect({ ...after, syncState: undefined }).toEqual({ ...before, syncState: undefined });
    expect(device_(after)).toEqual({ ...device_(before), failed: true });
    expect(await a.repository.waitingCount()).toBe(1);
    expect(stuck.getState()).toMatchObject({ failed: true, waiting: 1 });

    const cursor = device_(before).cursor;
    a.gate.log.length = 0;
    await stuck.run('again');
    expect(a.gate.log[0].path).toBe(`/api/changes?after=${cursor}&limit=25`);
  });

  it('the same stuck page with nothing waiting: failed true with waiting 0, lastResult null, lastCheckedAt still the last ok run time', async () => {
    const central = fakeCentral();
    let clock = 5000;
    const a = await device(central, { now: () => clock });
    expect((await a.engine.run('first')).end).toBe('ok');
    expect(a.engine.getState().lastCheckedAt).toBe(5000);
    await otherDeviceChanges(central, (repository) => repository.saveVersion(titled(V1, 'From B')));
    clock = 9000;
    const stuck = createSync({
      repository: a.repository,
      client: createClient({ transport: stuckPage(gated(a.link, a.gate)) }),
      now: () => clock,
      sleep: async () => {},
      locks: fakeLocks(),
      channel: fakeChannel(),
    });
    await stuck.reread();

    expect((await stuck.run('test')).end).toBe('failed');

    expect(stuck.getState()).toMatchObject({ failed: true, waiting: 0, lastResult: null, lastCheckedAt: 5000 });
  });

  it('a failed end writes failed true to the device row; a new engine over the same repository reads it before any run; offline and busy leave it, updating keeps it, ok clears it and sets lastCheckedAt', async () => {
    const central = fakeCentral();
    let clock = 5000;
    const a = await device(central, { now: () => clock });
    a.gate.fail('stopped', 3);
    expect((await a.engine.run('one')).end).toBe('failed');
    expect((await a.repository.deviceSyncState()).failed).toBe(true);

    const reopened = createSync({ repository: a.repository, client: a.client, now: () => clock, sleep: async () => {}, locks: fakeLocks(), channel: fakeChannel() });
    await reopened.reread();
    expect(reopened.getState()).toMatchObject({ failed: true, lastCheckedAt: null });

    a.gate.fail('offline', 3);
    expect((await reopened.run('offline')).end).toBe('offline');
    expect(reopened.getState().failed).toBe(true);
    expect((await a.repository.deviceSyncState()).failed).toBe(true);

    const busy = createSync({ repository: a.repository, client: a.client, now: () => clock, sleep: async () => {}, locks: { request: async (n, o, cb) => cb(null) }, channel: fakeChannel() });
    await busy.reread();
    expect((await busy.run('busy')).end).toBe('busy');
    expect(busy.getState().failed).toBe(true);

    a.gate.fail('updating');
    expect((await reopened.run('updating')).end).toBe('updating');
    expect(reopened.getState().failed).toBe(true);
    expect(reopened.getState().lastCheckedAt).toBeNull();

    clock = 7000;
    expect(await reopened.run('ok')).toEqual({ end: 'ok', newWork: false });
    expect(reopened.getState()).toMatchObject({ failed: false, lastCheckedAt: 7000 });
    expect(await a.repository.deviceSyncState()).toMatchObject({ failed: false, lastCheckedAt: 7000 });
  });

  it('lastCheckedAt is null on a device whose runs have never ended ok, and no run that does not end ok moves it', async () => {
    const central = fakeCentral();
    let clock = 5000;
    const a = await device(central, { now: () => clock });
    a.gate.fail('offline', 3);
    await a.engine.run('offline');
    expect(a.engine.getState().lastCheckedAt).toBeNull();
    await a.engine.run('ok');
    expect(a.engine.getState().lastCheckedAt).toBe(5000);
    clock = 8000;
    a.gate.fail('stopped', 3);
    await a.engine.run('failed');
    a.gate.fail('signedOut');
    await a.engine.run('signedOut');
    a.gate.fail('tooOld');
    await a.engine.run('tooOld');
    expect(a.engine.getState().lastCheckedAt).toBe(5000);
    expect((await a.repository.deviceSyncState()).lastCheckedAt).toBe(5000);
  });

  it('failed true with nothing waiting, then a Save: with no run, waiting is 1 and failed is still true', async () => {
    const central = fakeCentral();
    const a = await device(central);
    a.gate.fail('stopped', 3);
    await a.engine.run('one');
    expect(a.engine.getState()).toMatchObject({ failed: true, waiting: 0 });
    const mark = a.gate.count;

    await a.repository.saveVersion(titled(V1, 'Edited'));

    await vi.waitFor(() => expect(a.engine.getState().waiting).toBe(1));
    expect(a.engine.getState().failed).toBe(true);
    expect(a.gate.count).toBe(mark);
  });

  it('an updating answer with nothing waiting and no earlier failed check: one request, no sleep, ends updating, failed true, ran posted, lastResult null, lastCheckedAt unchanged; the next ok run clears it', async () => {
    const central = fakeCentral();
    const a = await device(central);
    a.gate.fail('updating');

    expect(await a.engine.run('test')).toEqual({ end: 'updating', newWork: false });

    expect(a.gate.log).toHaveLength(1);
    expect(a.sleeps).toEqual([]);
    expect(a.engine.getState()).toMatchObject({ failed: true, waiting: 0, lastResult: null, lastCheckedAt: null });
    expect((await a.repository.deviceSyncState()).failed).toBe(true);
    expect(a.channel.posted).toEqual([{ type: 'ran' }]);

    expect((await a.engine.run('next')).end).toBe('ok');
    expect(a.engine.getState().failed).toBe(false);
  });

  it('the same updating answer with 2 changes waiting: failed true with waiting 2, both still wait, newWork false', async () => {
    const central = fakeCentral();
    const a = await device(central);
    await a.repository.saveVersion(titled(V1, 'Edited'));
    await a.repository.saveBatch(tasted(B1, 'Noted'));
    a.gate.fail('updating');

    expect(await a.engine.run('test')).toEqual({ end: 'updating', newWork: false });

    expect(posts(a.gate)).toHaveLength(0);
    expect(a.engine.getState()).toMatchObject({ failed: true, waiting: 2 });
    expect(await a.repository.waitingCount()).toBe(2);
  });

  it('a run that changes the stored failed state posts ran with no record written; the engine re-read answers what another engine has written', async () => {
    const central = fakeCentral();
    let clock = 5000;
    const a = await device(central, { now: () => clock });
    const other = createSync({ repository: a.repository, client: a.client, now: () => clock, sleep: async () => {}, locks: fakeLocks(), channel: fakeChannel() });
    await other.reread();

    a.gate.fail('stopped', 3);
    await a.engine.run('fail');
    expect(a.channel.posted).toEqual([{ type: 'ran' }]);
    expect(other.getState().failed).toBe(false);
    await other.reread();
    expect(other.getState().failed).toBe(true);

    await a.engine.run('ok');
    await other.reread();
    expect(other.getState()).toMatchObject({ failed: false, lastCheckedAt: 5000 });
  });

  it('the channel posts ran after a run that applied anything, and not after a run that applied nothing and left the failed state as it was', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await b.repository.saveVersion(titled(V1, 'From B'));
    await b.engine.run('b');
    await a.engine.run('quiet-first'); // pulls B's edit: applied
    // Plan 17-13 moved this line: the message carries the applied lists (never a record body).
    expect(a.channel.posted).toEqual([{ type: 'ran', applied: { recipeIds: [standard.recipe.id], keptRecipeIds: [], heldRecipeIds: [] } }]);
    a.channel.posted.length = 0;
    await a.engine.run('quiet');
    expect(a.channel.posted).toEqual([]);
  });

  it('recordSyncOutcome and the lease raise no store-change signal (R16)', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const before = a.repository.storeChangeRevision();
    await a.repository.recordSyncOutcome({ lastCheckedAt: 1, failed: true });
    await a.repository.takeSyncLease('x', 1, 1000);
    await a.repository.releaseSyncLease('x');
    expect(a.repository.storeChangeRevision()).toBe(before);
    expect(await a.repository.deviceSyncState()).toMatchObject({ lastCheckedAt: 1, failed: true });
  });

  it('recordSyncOutcome on a device that has not joined writes nothing and answers null', async () => {
    globalThis.indexedDB = new IDBFactory();
    const repository = createRepository();
    expect(await repository.recordSyncOutcome({ failed: true })).toBeNull();
    expect(await repository.deviceSyncState()).toBeNull();
  });
});

// Every call a repository method gets, recorded, the original still run.
function spyOn(repository, name, calls) {
  const original = repository[name].bind(repository);
  repository[name] = async (...args) => {
    calls.push(args);
    return original(...args);
  };
}

describe('an unanswered send, the pens at the write, the chunks', () => {
  it('a record with an unanswered send: the next run posts the first send body under the same opKey, holds a pulled body that is not its echo without raising applied.revision for it, ends ok with newWork true, and the run after posts the revert (A2)', async () => {
    const central = fakeCentral();
    const a = await device(central, { plan: { loseAnswer: 3 } });
    const posted = [];
    const original = a.client.postChanges;
    a.client.postChanges = (sent) => (posted.push(structuredClone(sent)), original(sent));
    const edited = titled(V1, 'X');
    await a.repository.saveVersion(edited);
    a.gate.downFrom = 4; // the answer of request 3 is lost and the link stays down for the tries after it
    expect((await a.engine.run('lost')).end).toBe('offline');
    a.gate.downFrom = Infinity;
    expect(posted).toHaveLength(3);
    const firstKey = posted[0].changes[0].opKey;
    expect(JSON.parse(posted[0].changes[0].body)).toEqual(edited);

    await a.repository.saveVersion(V1); // saved back to its base
    const b = await device(central);
    await b.repository.saveVersion(titled(V1, 'Y'));
    // B joined after X: its copy holds X at rev 2, so Y is a plain edit of it.
    expect((await b.engine.run('b')).end).toBe('ok');

    posted.length = 0;
    const revisionBefore = a.engine.getState().applied.revision;
    expect(await a.engine.run('replay')).toEqual({ end: 'ok', newWork: true });
    expect(posted).toHaveLength(1);
    expect(posted[0].changes).toHaveLength(1);
    expect(posted[0].changes[0].opKey).toBe(firstKey);
    expect(JSON.parse(posted[0].changes[0].body)).toEqual(edited);
    expect(a.engine.getState().applied.revision).toBe(revisionBefore);

    posted.length = 0;
    expect((await a.engine.run('revert')).end).toBe('ok');
    expect(JSON.parse(posted[0].changes[0].body)).toEqual(V1);
  });

  it('a pen opened after the engine read of the pens: the pulled version is held with its recipe in heldRecipeIds and not written; every guarded call is given a function (A25)', async () => {
    const central = fakeCentral();
    const pens = new Set();
    const a = await device(central, {
      openPens: () => {
        const answer = [];
        pens.add(`versions:${V1.id}`); // a pen opens just after the read answered an empty list
        return answer;
      },
      tabPens: () => [...pens],
    });
    const b = await device(central);
    await b.repository.saveVersion(titled(V1, 'From B'));
    await b.engine.run('b');
    const calls = { applyPulled: [], applySent: [], applyHeld: [], retrySetAside: [] };
    for (const name of Object.keys(calls)) spyOn(a.repository, name, calls[name]);
    await a.repository.saveBatch(tasted(B1, 'A tasting'));

    expect((await a.engine.run('test')).end).toBe('ok');

    expect(await a.repository.getVersion(V1.id)).toEqual(V1);
    expect(a.engine.getState().applied.heldRecipeIds).toEqual([standard.recipe.id]);
    for (const name of Object.keys(calls)) {
      expect(calls[name].length).toBeGreaterThan(0);
      for (const args of calls[name]) expect(typeof args[args.length - 1].openPens).toBe('function');
    }
  });

  it('23 waiting changes go in three sends of at most 10, cut after sendOrder; one change over 256 KB goes alone', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const sent = [];
    const original = a.client.postChanges;
    a.client.postChanges = (send) => (sent.push(send.changes.map((change) => change.id)), original(send));
    for (let index = 0; index < 23; index += 1) await a.repository.saveRecipe({ id: `r-${String(index).padStart(2, '0')}`, name: `Recipe ${index}`, description: '' });

    expect((await a.engine.run('test')).end).toBe('ok');
    expect(sent.map((ids) => ids.length)).toEqual([10, 10, 3]);
    expect(sent.flat()).toEqual(Array.from({ length: 23 }, (_, index) => `r-${String(index).padStart(2, '0')}`));

    sent.length = 0;
    await a.repository.saveRecipe({ id: 'r-a', name: 'A', description: '' });
    await a.repository.saveRecipe({ id: 'r-b', name: 'B', description: 'x'.repeat(300 * 1024) });
    await a.repository.saveRecipe({ id: 'r-c', name: 'C', description: '' });
    expect((await a.engine.run('big')).end).toBe('ok');
    expect(sent).toEqual([['r-a'], ['r-b'], ['r-c']]);
  });

  it('a new recipe with three new versions and 9 other changes: the recipe and its versions in one send; a version with 12 waiting batches: the batches split across sends after the version (K45)', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const sent = [];
    const original = a.client.postChanges;
    a.client.postChanges = (send) => (sent.push(send.changes.map((change) => `${change.tbl}:${change.id}`)), original(send));
    const template = standard.versions[1];
    await a.repository.saveRecipe({ id: 'r-zz', name: 'New', description: '' });
    for (const id of ['r-zz-v1', 'r-zz-v2', 'r-zz-v3']) {
      await a.repository.saveVersion({ ...structuredClone(template), id, recipeId: 'r-zz', parentVersionId: null, sheetCode: codeFromVersionId(id) });
    }
    for (let index = 0; index < 9; index += 1) await a.repository.saveRecipe({ id: `r-a${index}`, name: `Other ${index}`, description: '' });

    expect((await a.engine.run('test')).end).toBe('ok');

    // The nine recipes fill a send to nine; the new recipe and its three versions do not fit the tenth place
    // and stay together in the next send, never split.
    expect(sent.map((ids) => ids.length)).toEqual([9, 4]);
    const together = sent.find((ids) => ids.includes('recipes:r-zz'));
    expect(together).toEqual(expect.arrayContaining(['versions:r-zz-v1', 'versions:r-zz-v2', 'versions:r-zz-v3']));

    sent.length = 0;
    const lonely = standard.versions[1];
    for (let index = 0; index < 12; index += 1) {
      await a.repository.saveBatch({ ...structuredClone(B1), id: `many-${String(index).padStart(2, '0')}`, versionId: lonely.id });
    }
    await a.repository.saveVersion(titled(lonely, 'Titled'));
    expect((await a.engine.run('batches')).end).toBe('ok');
    expect(sent.map((ids) => ids.length)).toEqual([10, 3]);
    expect(sent[0][0]).toBe(`versions:${lonely.id}`);
    expect(sent[1].every((id) => id.startsWith('batches:'))).toBe(true);
  });

  // A recipe the store does not hold, with `count` versions, each made from the one before it.
  async function newRecipeChain(repository, template, count) {
    let version = { ...structuredClone(template), id: 'chain-0', recipeId: 'r-chain', parentVersionId: null, parentVersionLabel: null, sheetCode: codeFromVersionId('chain-0') };
    await repository.createRecipeWithVersion({ recipe: { id: 'r-chain', name: 'Chain', description: '' }, version });
    for (let index = 1; index < count; index += 1) {
      const id = `chain-${index}`;
      version = { ...structuredClone(template), id, recipeId: 'r-chain', parentVersionId: version.id, parentVersionLabel: version.versionLabel, versionLabel: id, sheetCode: codeFromVersionId(id) };
      await repository.createVersion(version);
    }
  }
  const spySends = (d) => {
    const sent = [];
    const original = d.client.postChanges;
    d.client.postChanges = (send) => (sent.push({ ids: send.changes.map((one) => one.id), bytes: JSON.stringify(send).length }), original(send));
    return sent;
  };

  it('guard: a new recipe with 45 large versions whose first send is cut off is sent whole by the next run, and no request passes 1 MiB', async () => {
    const largest = seedRecipeGroups.flatMap((entry) => entry.versions).reduce((a, b) => (JSON.stringify(b).length > JSON.stringify(a).length ? b : a));
    const central = fakeCentral();
    const a = await device(central);
    const sent = spySends(a);
    await newRecipeChain(a.repository, largest, 45);
    a.gate.fail('offline', 3);
    a.gate.queue.unshift(null, null); // the kept pass and the pull answer; the send's three tries do not
    expect((await a.engine.run('cut')).end).toBe('offline');
    expect(sent.length).toBeGreaterThan(0);

    expect((await a.engine.run('again')).end).toBe('ok');

    expect(await a.repository.waitingCount()).toBe(0);
    for (const one of sent) expect(one.bytes).toBeLessThanOrEqual(1048576);
    expect(await storeRecord(central, 'chain-44')).toBeTruthy();
  });

  it('a new recipe over 256 KB is cut in order: the recipe with its first version first, whatever their size, and every parent before its next version', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const sent = spySends(a);
    await newRecipeChain(a.repository, { ...structuredClone(V1), sheetDescription: 'x'.repeat(100 * 1024) }, 4);

    expect((await a.engine.run('test')).end).toBe('ok');
    expect(sent.map((one) => one.ids)).toEqual([['r-chain', 'chain-0'], ['chain-1'], ['chain-2'], ['chain-3']]);

    sent.length = 0;
    const root = { ...structuredClone(V1), id: 'huge-0', recipeId: 'r-huge', parentVersionId: null, parentVersionLabel: null, sheetCode: codeFromVersionId('huge-0'), sheetDescription: 'x'.repeat(300 * 1024) };
    await a.repository.createRecipeWithVersion({ recipe: { id: 'r-huge', name: 'Huge', description: '' }, version: root });
    await a.repository.createVersion({ ...structuredClone(V1), id: 'huge-1', recipeId: 'r-huge', parentVersionId: 'huge-0', parentVersionLabel: root.versionLabel, versionLabel: 'huge-1', sheetCode: codeFromVersionId('huge-1') });
    expect((await a.engine.run('huge')).end).toBe('ok');
    expect(sent.map((one) => one.ids)).toEqual([['r-huge', 'huge-0'], ['huge-1']]);
    expect(await a.repository.waitingCount()).toBe(0);
  });

  it('a change whose JSON text is 1,000,001 bytes is never posted and gets an unsent note toolarge (R10)', async () => {
    const central = fakeCentral();
    const a = await device(central);
    await a.repository.saveRecipe({ id: 'r-huge', name: 'Huge', description: 'y'.repeat(1_000_001) });

    expect((await a.engine.run('test')).end).toBe('ok');

    expect(posts(a.gate)).toHaveLength(0);
    const notes = (await snapshot(a.factory)).syncNotes;
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({ key: 'unsent:recipes:r-huge', kind: 'unsent', reason: 'toolarge' });
    expect(a.engine.getState().lookAt).toBe(1);
    expect(a.engine.getState().lastResult).toBeNull();
    expect(await a.repository.waitingCount()).toBe(0);
  });
});

describe('the second pull, the kept pass and the lists', () => {
  it('a send that kept a copy is followed by a second pull in the same run, so lookAt counts it at the end; the clash is in keptRecipeIds', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await b.repository.saveRecipe({ ...structuredClone(standard.recipe), description: 'From B' });
    await b.engine.run('b');
    await a.repository.saveRecipe({ ...structuredClone(standard.recipe), description: 'From A' });

    expect((await a.engine.run('a')).end).toBe('ok');

    expect(a.engine.getState().lookAt).toBe(1);
    expect(a.engine.getState().applied.keptRecipeIds).toEqual([standard.recipe.id]);
    expect(await a.repository.getRecipe(standard.recipe.id)).toMatchObject({ description: 'From A' });
    // The kept copy came with this run: the last request is a pull, after the send.
    const kinds = a.gate.log.map((request) => request.method);
    expect(kinds[kinds.length - 1]).toBe('GET');
    expect(kinds).toContain('POST');
  });

  it('a device state with no keptPulled makes the first run ask GET only=kept from after 0 and then write keptPulled; the second run does not ask it (K14)', async () => {
    const central = fakeCentral();
    const a = await device(central);
    expect((await a.repository.deviceSyncState()).keptPulled).toBeUndefined();
    await a.engine.run('one');
    expect(a.gate.log[0].path).toBe('/api/changes?after=0&limit=25&only=kept');
    expect((await a.repository.deviceSyncState()).keptPulled).toBe(true);
    a.gate.log.length = 0;
    await a.engine.run('two');
    expect(a.gate.log.map((request) => request.path)).toEqual([expect.not.stringContaining('only=kept')]);
  });

  it('a device at cursor 39 over a store with records after it and a kept row after those: the kept-only pull leaves the cursor, the ordinary pull lands the records and the kept row once, the cursor ends at the last seq (K14)', async () => {
    const central = fakeCentral();
    const a = await device(central); // joined at the seed cursor and never run
    const b = await device(central);
    await b.repository.saveVersion(titled(V1, 'From B'));
    await b.engine.run('b');
    // D joined after B's first edit, so D's own edit is saved over rev 2; B then writes again and D's send meets rev 3,
    // which makes a clash that keeps B's second body: the kept row is the last seq in the store, after the record.
    const clashing = await device(central);
    await clashing.repository.saveVersion(titled(V1, 'From D'));
    await b.repository.saveVersion(titled(V1, 'From B again'));
    await b.engine.run('b2');
    await clashing.engine.run('d');
    const cursorAtStart = (await a.repository.deviceSyncState()).cursor;

    const cursors = [];
    const original = a.repository.applyPulled.bind(a.repository);
    a.repository.applyPulled = async (page, options) => {
      const out = await original(page, options);
      cursors.push({ moveCursor: options.moveCursor, cursor: (await a.repository.deviceSyncState()).cursor, items: page.items.map((item) => item.kind) });
      return out;
    };

    expect((await a.engine.run('a')).end).toBe('ok');

    expect(cursors[0]).toMatchObject({ moveCursor: false, cursor: cursorAtStart });
    expect(cursors[0].items).toEqual(['kept']);
    const last = cursors[cursors.length - 1];
    expect(last.cursor).toBeGreaterThan(cursorAtStart);
    expect(await a.repository.getVersion(V1.id)).toEqual(titled(V1, 'From D'));
    expect((await snapshot(a.factory)).kept).toHaveLength(1);
    const state = await a.repository.deviceSyncState();
    const end = JSON.parse(await (await central('/api/state', { headers: { 'X-Sprinkles-Data-Version': String(DATA_VERSION) } })).text());
    expect(state.cursor).toBe(end.seq);
  });

  it('a late answer with keptIds puts no recipe in keptRecipeIds, and its late kept row, pulled in the same run, puts the recipe in recipeIds (K69)', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    // B records a batch on the version, which locks it at the store; A edits the version without having pulled it.
    await b.repository.saveBatch({ ...structuredClone(B1), id: 'lock-batch', versionId: V1.id });
    await b.engine.run('b');
    await a.repository.saveVersion(titled(V1, 'Late edit'));

    expect((await a.engine.run('a')).end).toBe('ok');

    const { applied } = a.engine.getState();
    expect(applied.keptRecipeIds).toEqual([]);
    expect(applied.recipeIds).toContain(standard.recipe.id);
    expect((await snapshot(a.factory)).kept.map((row) => row.why)).toEqual(['late-batch']);
  });

  it('a pulled kept row that arrives already cleared puts its recipe in no list and only leaves To look at (K66)', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await b.repository.saveRecipe({ ...structuredClone(standard.recipe), description: 'From B' });
    await b.engine.run('b');
    await a.repository.saveRecipe({ ...structuredClone(standard.recipe), description: 'From A' });
    await a.engine.run('a');
    const [entry] = await a.repository.lookAtEntries();
    await a.repository.clearEntry(entry);
    await a.engine.run('clear'); // sends the clear
    const c = await device(central);

    expect((await c.engine.run('c')).end).toBe('ok');

    expect(c.engine.getState().applied).toMatchObject({ recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] });
    expect(c.engine.getState().lookAt).toBe(0);
    expect((await snapshot(c.factory)).kept).toHaveLength(1);
  });

  it('a Clear between runs moves lookAt on the store-change signal with no run (N19)', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await b.repository.saveRecipe({ ...structuredClone(standard.recipe), description: 'From B' });
    await b.engine.run('b');
    await a.repository.saveRecipe({ ...structuredClone(standard.recipe), description: 'From A' });
    await a.engine.run('a');
    expect(a.engine.getState().lookAt).toBe(1);
    const mark = a.gate.count;

    await a.repository.clearEntry((await a.repository.lookAtEntries())[0]);

    await vi.waitFor(() => expect(a.engine.getState().lookAt).toBe(0));
    expect(a.gate.count).toBe(mark);
  });
});

describe('Sending, the counts and the snapshot', () => {
  // Fake timers for setTimeout only: fake-indexeddb runs on setImmediate and Date stays real.
  const fakeTimers = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  // The database answers on real event-loop turns, which the fake clock does not run.
  const turns = async () => {
    for (let turn = 0; turn < 20; turn += 1) await new Promise((resolve) => setImmediate(resolve));
  };

  it('Sending is false before 500 ms of a run and true after, for a send of 3 changes and for a check with nothing to send, and sendingCount reads 3 through the whole send run (K91)', async () => {
    const central = fakeCentral();
    const a = await device(central);
    await a.repository.saveVersion(titled(V1, 'One'));
    await a.repository.saveBatch(tasted(B1, 'Two'));
    await a.repository.saveRecipe({ ...structuredClone(standard.recipe), description: 'Three' });
    const releases = [a.gate.holdNext(), a.gate.holdNext(1), a.gate.holdNext(2), a.gate.holdNext(3)];
    const seen = [];
    a.engine.subscribe(() => seen.push(a.engine.getState().sending));
    fakeTimers();

    const running = a.engine.run('test');
    await vi.advanceTimersByTimeAsync(499);
    await turns();
    expect(a.engine.getState()).toMatchObject({ running: true, sending: false, sendingCount: 3 });
    await vi.advanceTimersByTimeAsync(1);
    expect(a.engine.getState()).toMatchObject({ sending: true, sendingCount: 3 });
    expect(seen).toContain(true);
    releases[0](); // the kept pass
    releases[1](); // the pull
    await vi.advanceTimersByTimeAsync(0);
    await vi.waitFor(() => expect(a.gate.log.length).toBeGreaterThanOrEqual(3));
    releases[2](); // the send
    await vi.waitFor(() => expect(a.gate.log.length).toBeGreaterThanOrEqual(4));
    expect(a.engine.getState()).toMatchObject({ sending: true, sendingCount: 3 }); // its pull after the answer, held
    releases[3]();
    await running;
    expect(a.engine.getState()).toMatchObject({ running: false, sending: false, sendingCount: 0 });

    // A check: nothing waits, the pull is held past 500 ms.
    const release = a.gate.holdNext();
    const check = a.engine.run('check');
    await vi.advanceTimersByTimeAsync(499);
    await turns();
    expect(a.engine.getState()).toMatchObject({ sending: false, sendingCount: 0 });
    await vi.advanceTimersByTimeAsync(1);
    expect(a.engine.getState()).toMatchObject({ sending: true, sendingCount: 0 });
    release();
    await check;
    expect(a.engine.getState()).toMatchObject({ sending: false, sendingCount: 0 });
  });

  it('a run that ends at 400 ms never sets sending, and its display timer is cleared when the run ends first (K43)', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const notes = [];
    a.engine.subscribe(() => notes.push(a.engine.getState().sending));
    const release = a.gate.holdNext();
    fakeTimers();
    const running = a.engine.run('short');
    await vi.advanceTimersByTimeAsync(400);
    release();
    await running;
    const countAtEnd = notes.length;
    await vi.advanceTimersByTimeAsync(2000);
    expect(notes.every((sending) => sending === false)).toBe(true);
    expect(notes).toHaveLength(countAtEnd);
    expect(a.engine.getState().sending).toBe(false);
  });

  it('a subscriber is notified when a run passes 500 ms with no other change', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const release = a.gate.holdNext();
    fakeTimers();
    const running = a.engine.run('held');
    await vi.advanceTimersByTimeAsync(10);
    let notified = 0;
    a.engine.subscribe(() => {
      notified += 1;
    });
    await vi.advanceTimersByTimeAsync(500);
    expect(notified).toBe(1);
    release();
    await running;
  });

  it('getState returns the same object twice in a row with nothing changed, and a new one after a change (K44)', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const first = a.engine.getState();
    expect(a.engine.getState()).toBe(first);
    await a.engine.run('test');
    expect(a.engine.getState()).not.toBe(first);
    const second = a.engine.getState();
    expect(a.engine.getState()).toBe(second);
  });

  it('lastResult is sent with the count after a send, nothing with the time when nothing waited, offline after an offline end, and null after busy, updating, failed, tooOld and signedOut (K46, C42, DS28)', async () => {
    const central = fakeCentral();
    const a = await device(central, { now: () => 4242 });
    await a.repository.saveVersion(titled(V1, 'One'));
    await a.engine.run('send');
    expect(a.engine.getState().lastResult).toEqual({ kind: 'sent', count: 1 });
    await a.engine.run('nothing');
    expect(a.engine.getState().lastResult).toEqual({ kind: 'nothing', at: 4242 });
    a.gate.fail('offline', 3);
    await a.engine.run('offline');
    expect(a.engine.getState().lastResult).toEqual({ kind: 'offline' });
    for (const mode of ['updating', 'signedOut', 'tooOld']) {
      await a.engine.run('ok');
      expect(a.engine.getState().lastResult).not.toBeNull();
      a.gate.fail(mode);
      await a.engine.run(mode);
      expect(a.engine.getState().lastResult).toBeNull();
      if (mode === 'tooOld') break;
    }
  });

  it('lastResult after 3 changes of which 1 is refused is sent with count 2; after all refused it is null (K46)', async () => {
    const central = fakeCentral();
    const a = await device(central);
    await a.repository.saveVersion(titled(V1, 'One'));
    await a.repository.saveRecipe({ ...structuredClone(standard.recipe), description: 'Two' });
    const orphan = { ...structuredClone(V1), id: 'v-orphan', recipeId: 'r-missing', parentVersionId: null, sheetCode: codeFromVersionId('v-orphan') };
    await a.repository.saveVersion(orphan);

    const result = await a.engine.run('test');

    expect(a.engine.getState().lastResult).toEqual({ kind: 'sent', count: 2 });
    // A dependency refusal is listed again at each run, but its body was sent and refused in this one: not new work.
    expect(result).toEqual({ end: 'ok', newWork: false });
    expect(await a.repository.waitingCount()).toBe(1);

    await a.engine.run('again');
    expect(a.engine.getState().lastResult).toBeNull();
  });
});

// Send now's answer goes by what was sent, not by how the run ended (bug-sync-send-now-says-no-connection-after-sending).
// A first run's requests are the kept pass, the pull, the send and the second pull.
describe('lastResult after a run that sent and did not go through', () => {
  it('a send that is answered, with the connection lost right after, answers sent', async () => {
    const a = await device(fakeCentral());
    await a.repository.saveVersion(titled(V1, 'Sent, then cut off'));
    a.gate.downFrom = 4;

    expect((await a.engine.run('press')).end).toBe('offline');

    expect(a.engine.getState()).toMatchObject({ waiting: 0, offline: true, lastResult: { kind: 'sent', count: 1 } });
  });

  it('a send that is answered, with the store failing right after, answers sent', async () => {
    const a = await device(fakeCentral());
    await a.repository.saveVersion(titled(V1, 'Sent, then a store in trouble'));
    const release = a.gate.holdNext(3);
    const running = a.engine.run('press');
    await vi.waitFor(() => expect(a.gate.log).toHaveLength(4));
    a.gate.fail('stopped', 3);
    release();

    expect((await running).end).toBe('failed');

    expect(a.engine.getState()).toMatchObject({ waiting: 0, failed: true, lastResult: { kind: 'sent', count: 1 } });
  });

  it('of eleven changes, with the second send lost, answers what the first sent', async () => {
    const a = await device(fakeCentral());
    const recipes = await a.repository.listRecipes();
    for (const recipe of recipes) await a.repository.saveRecipe({ ...recipe, description: 'Changed' });
    const versions = (await a.repository.listVersions()).slice(0, 11 - recipes.length);
    for (const version of versions) await a.repository.saveVersion(titled(version, 'Changed'));
    expect(await a.repository.waitingCount()).toBe(11);
    a.gate.downFrom = 4;

    expect((await a.engine.run('press')).end).toBe('offline');

    expect(a.gate.log.filter((request) => request.method === 'POST')).toHaveLength(4);
    expect(a.engine.getState()).toMatchObject({ waiting: 1, lastResult: { kind: 'sent', count: 10 } });
  });

  it('with nothing sent, answers offline with no connection, and nothing for a change the store refused', async () => {
    const a = await device(fakeCentral());
    const orphan = { ...structuredClone(V1), id: 'v-orphan', recipeId: 'r-missing', parentVersionId: null, sheetCode: codeFromVersionId('v-orphan') };
    await a.repository.saveVersion(orphan);
    expect((await a.engine.run('press')).end).toBe('ok');
    expect(a.engine.getState().lastResult).toBeNull();

    await a.repository.saveVersion(titled(V1, 'Never leaves'));
    a.gate.fail('offline', 3);
    expect((await a.engine.run('press')).end).toBe('offline');
    expect(a.engine.getState().lastResult).toEqual({ kind: 'offline' });
  });
});

describe('newWork', () => {
  it('is false after an offline, failed, signedOut, tooOld, updating or busy end with a record waiting, and true after an ok end with a Save made during the run (K41)', async () => {
    const central = fakeCentral();
    const a = await device(central);
    await a.repository.saveVersion(titled(V1, 'One'));
    const ends = [];
    for (const [mode, times] of [['offline', 3], ['stopped', 3], ['signedOut', 1], ['updating', 1], ['tooOld', 1]]) {
      a.gate.fail(mode, times);
      ends.push(await a.engine.run(mode));
    }
    expect(ends.map((result) => result.end)).toEqual(['offline', 'failed', 'signedOut', 'updating', 'tooOld']);
    expect(ends.every((result) => result.newWork === false)).toBe(true);
    const busy = await device(central, { locks: { request: async (n, o, cb) => cb(null) } });
    await busy.repository.saveVersion(titled(V1, 'One'));
    expect(await busy.engine.run('busy')).toEqual({ end: 'busy', newWork: false });

    const c = await device(central);
    await c.repository.saveVersion(titled(V1, 'Two'));
    const release = c.gate.holdNext(2); // the send (kept pass, pull, then the POST)
    const running = c.engine.run('save-during');
    await vi.waitFor(() => expect(c.gate.log).toHaveLength(3));
    await c.repository.saveVersion(titled(V1, 'Three'));
    release();
    expect(await running).toEqual({ end: 'ok', newWork: true });
    expect(await c.repository.waitingCount()).toBe(1);
  });

  it("a Save after the first run's last read, with a second run joined that fails before it reads, ends with newWork true (bug-save-as-check-ends-waits)", async () => {
    const a = await device(fakeCentral());
    const lastRead = a.repository.heldBehindDrafts;
    let second = null;
    const spy = vi.spyOn(a.repository, 'heldBehindDrafts').mockImplementation(async (...args) => {
      const held = await lastRead(...args);
      spy.mockRestore();
      second = a.engine.run('joined');
      a.gate.fail('stopped', 3);
      await a.repository.saveVersion(titled(V1, 'Saved as the check ended'));
      return held;
    });

    const result = await a.engine.run('first');

    expect(second).not.toBeNull();
    expect(result).toEqual({ end: 'failed', newWork: true });
    expect(await a.repository.waitingCount()).toBe(1);
  });

  it('a Save at rest, after a run, does not make the next failed run end with newWork true (K41)', async () => {
    const a = await device(fakeCentral());
    await a.engine.run('before');
    await a.repository.saveVersion(titled(V1, 'Saved at rest'));
    a.gate.fail('stopped', 3);
    expect(await a.engine.run('after')).toEqual({ end: 'failed', newWork: false });
  });

  it("a Clear made while the run's send is out makes the run end with newWork true, and the next run sends it (bug-sync-clear-during-sync-waits)", async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    // Two clashes on a: two things to look at.
    for (const recipe of [standard.recipe, coconut.recipe]) await b.repository.saveRecipe({ ...structuredClone(recipe), description: 'From B' });
    await b.engine.run('b');
    for (const recipe of [standard.recipe, coconut.recipe]) await a.repository.saveRecipe({ ...structuredClone(recipe), description: 'From A' });
    expect((await a.engine.run('a')).end).toBe('ok');
    expect(a.engine.getState().lookAt).toBe(2);
    const [first, second] = await a.repository.lookAtEntries();
    await a.repository.clearEntry(first);

    // The run reads its pending clears before the send; the second Clear comes while the POST is held.
    const mark = a.gate.count;
    const release = a.gate.holdNext(1); // the pull, then the POST
    const running = a.engine.run('clear-first');
    await vi.waitFor(() => expect(posts(a.gate, mark)).toHaveLength(1));
    await a.repository.clearEntry(second);
    release();

    expect(await running).toMatchObject({ end: 'ok', newWork: true });
    expect(await a.repository.pendingClears()).toEqual([second.key]);
    expect((await b.engine.run('b2')).end).toBe('ok');
    expect(b.engine.getState().lookAt).toBe(1);

    // The follow-up run the provider starts sends the second Clear and asks for nothing more.
    expect(await a.engine.run('follow-up')).toMatchObject({ end: 'ok', newWork: false });
    expect(await a.repository.pendingClears()).toEqual([]);
    expect((await b.engine.run('b3')).end).toBe('ok');
    expect(b.engine.getState().lookAt).toBe(0);
  });
});

describe('held records, the revision and the lists', () => {
  const churned = (batch, nextTimeNote) => ({ ...structuredClone(batch), churn: { ...structuredClone(batch.churn), nextTimeNote } });

  it('a run that only holds a record under an open pen raises applied.revision with heldRecipeIds (K49); applyHeld() after the pen closes raises it again with the recipe it applied, and with nothing held raises nothing (K48)', async () => {
    const central = fakeCentral();
    const pens = new Set([`versions:${V1.id}`]);
    const a = await device(central, { openPens: () => [...pens] });
    const b = await device(central);
    await b.repository.saveVersion(titled(V1, 'From B'));
    await b.engine.run('b');

    expect((await a.engine.run('test')).end).toBe('ok');

    expect(a.engine.getState().applied).toMatchObject({ revision: 1, recipeIds: [], keptRecipeIds: [], heldRecipeIds: [standard.recipe.id] });
    expect(await a.repository.getVersion(V1.id)).toEqual(V1);

    await a.engine.applyHeld(); // the pen is still open: nothing lands
    expect(a.engine.getState().applied.revision).toBe(1);

    pens.clear();
    await a.engine.applyHeld();
    expect(a.engine.getState().applied).toMatchObject({ revision: 2, recipeIds: [standard.recipe.id] });
    expect(await a.repository.getVersion(V1.id)).toEqual(titled(V1, 'From B'));

    await a.engine.applyHeld();
    expect(a.engine.getState().applied.revision).toBe(2);
  });

  it('a run whose pull holds a batch for this device own waiting tasting, no pen open, names it in no list; when the send is answered merged the revision rises once with the recipe in recipeIds and heldRecipeIds empty', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await b.repository.saveBatch(churned(B1, 'B churn'));
    await b.engine.run('b');
    await a.repository.saveBatch(tasted(B1, 'A tasting'));

    expect((await a.engine.run('test')).end).toBe('ok');

    const { applied } = a.engine.getState();
    expect(applied).toMatchObject({ revision: 1, recipeIds: [coconut.recipe.id], keptRecipeIds: [], heldRecipeIds: [] });
    const stored = await a.repository.getBatch(B1.id);
    expect(stored.tasting.note).toBe('A tasting');
    expect(stored.churn.nextTimeNote).toBe('B churn');
    expect(await a.repository.waitingCount()).toBe(0);
  });

  it('the same hold when the send fails three times: no revision, every list empty, failed true with 1 waiting', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await b.repository.saveBatch(churned(B1, 'B churn'));
    await b.engine.run('b');
    await a.repository.saveBatch(tasted(B1, 'A tasting'));
    // The kept pass and the pull go through; the send's three tries meet the stopped page.
    const original = a.client.postChanges;
    a.client.postChanges = (send) => (a.gate.fail('stopped', 3), original(send));

    expect((await a.engine.run('test')).end).toBe('failed');

    expect(a.engine.getState().applied).toEqual({ revision: 0, recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] });
    expect(a.engine.getState()).toMatchObject({ failed: true, waiting: 1 });
  });

  it('a version held for a waiting batch with no pen open leaves heldRecipeIds empty', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    const lonely = standard.versions[1];
    await b.repository.saveVersion(titled(lonely, 'From B'));
    await b.engine.run('b');
    await a.repository.saveBatch({ ...structuredClone(B1), id: 'waiting-batch', versionId: lonely.id });
    const original = a.client.postChanges;
    a.client.postChanges = (send) => (a.gate.fail('stopped', 3), original(send));

    expect((await a.engine.run('test')).end).toBe('failed');

    expect(await a.repository.getVersion(lonely.id)).toEqual(lonely);
    expect(a.engine.getState().applied).toEqual({ revision: 0, recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] });
  });

  it('a merged answer that arrives while openPens holds the batch itself (an amend pen): the record is not written, the revision rises once with the recipe in heldRecipeIds and no other list names it (K28)', async () => {
    const central = fakeCentral();
    const pens = new Set();
    const a = await device(central, { openPens: () => [...pens] });
    const b = await device(central);
    await b.repository.saveBatch(churned(B1, 'B churn'));
    await b.engine.run('b');
    await a.repository.saveBatch(tasted(B1, 'A tasting'));
    // The pen opens once A's run has made its pulls: the send is the call that meets it.
    const original = a.client.postChanges;
    a.client.postChanges = (send) => (pens.add(`batches:${B1.id}`), original(send));

    expect((await a.engine.run('test')).end).toBe('ok');

    expect(a.engine.getState().applied).toMatchObject({ revision: 1, recipeIds: [], keptRecipeIds: [], heldRecipeIds: [coconut.recipe.id] });
    expect((await a.repository.getBatch(B1.id)).churn.nextTimeNote).toBe(B1.churn.nextTimeNote);
    pens.clear();
    await a.engine.applyHeld();
    expect((await a.repository.getBatch(B1.id)).churn.nextTimeNote).toBe('B churn');
    expect((await a.repository.getBatch(B1.id)).tasting.note).toBe('A tasting');
  });
});

describe('the engine as a module', () => {
  it('has no setInterval, and its setTimeout calls are the tries sleep and the one Sending display timer', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync(new URL('./sync.js', import.meta.url), 'utf8');
    expect(source).not.toMatch(/setInterval/);
    const calls = source.split('\n').filter((line) => /setTimeout\(/.test(line) && !line.trim().startsWith('//'));
    expect(calls).toHaveLength(2);
    expect(calls[0]).toMatch(/defaultSleep/);
    expect(source).toMatch(/displayTimer = setTimeout\(/);
  });

  it('imports nothing from app/src/ui and does nothing at import: the channel and the subscription are made by createSync', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync(new URL('./sync.js', import.meta.url), 'utf8');
    expect(source).not.toMatch(/from '\.\.\/ui\//);
    expect(source).not.toMatch(/^new BroadcastChannel/m);
  });

  it('dispose closes the channel and the store-change subscription: a later Save does not move the state', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const notes = [];
    a.engine.subscribe(() => notes.push(1));
    a.engine.dispose();
    expect(a.channel.closed).toBe(true);
    await a.repository.saveVersion(titled(V1, 'After'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(a.engine.getState().waiting).toBe(0);
    expect(notes).toEqual([]);
  });

  it('a tab whose run ended busy keeps the offline and signedOut flags of its own last run: another tab signedOut or offline end does not reach it (Bishop note, second pass)', async () => {
    const central = fakeCentral();
    const locks = fakeLocks(); // one lock: two tabs of one device
    const first = await device(central, { locks });
    const second = createSync({ repository: first.repository, client: first.client, now: () => 1_000_000, sleep: async () => {}, locks, channel: fakeChannel() });
    await second.reread();
    const release = first.gate.holdNext();
    const running = first.engine.run('tab one');
    await vi.waitFor(() => expect(first.gate.log).toHaveLength(1));
    first.gate.fail('signedOut');

    expect(await second.run('tab two')).toEqual({ end: 'busy', newWork: false });

    release();
    expect((await running).end).toBe('signedOut');
    expect(first.engine.getState().signedOut).toBe(true);
    expect(first.channel.posted).toEqual([]); // nothing applied and the failed state is as it was: no ran
    await second.reread();
    expect(second.getState().signedOut).toBe(false);
    expect(second.getState().offline).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Plan 17-13: another tab's run is taken in (E27, E28, F3)
// ---------------------------------------------------------------------------------------------------------------
describe("another tab's run: the ran message and its receipt (plan 17-13)", () => {
  // Two tabs of one device: one database, a repository each (the store's change signal reaches its own tab only), and
  // a channel each linked to the other. The second tab's client answers every request as failed and keeps a list, so a
  // request it made shows.
  async function twoTabs(options = {}) {
    const central = fakeCentral();
    const [channelA, channelB] = linkedChannels();
    const a = await device(central, { channel: channelA, locks: fakeLocks(), ...options });
    const requests = [];
    const client = {
      getChanges: async (...args) => (requests.push(['getChanges', args]), { ok: false, kind: 'failed' }),
      postChanges: async (...args) => (requests.push(['postChanges', args]), { ok: false, kind: 'failed' }),
    };
    globalThis.indexedDB = a.factory;
    const repositoryB = createRepository();
    const tabB = createSync({ repository: repositoryB, client, now: () => 1_000_000, sleep: async () => {}, locks: fakeLocks(), channel: channelB });
    await tabB.reread();
    return { a, tabB, requests, channelA, channelB };
  }

  it("a run that only sent posts ran with the three lists, all empty; the other tab re-reads, raises applied with them and makes no request; this tab's own applied stays (E27, bug-sync-save-missing-from-other-tab)", async () => {
    const { a, tabB, requests, channelA } = await twoTabs();
    await a.repository.saveVersion(titled(V1, 'Sent from tab A'));
    await tabB.reread();
    expect(tabB.getState().waiting).toBe(1);

    expect(await a.engine.run('test')).toEqual({ end: 'ok', newWork: false });

    expect(channelA.posted).toEqual([{ type: 'ran', applied: { recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] } }]);
    await vi.waitFor(() => expect(tabB.getState().waiting).toBe(0));
    await vi.waitFor(() => expect(tabB.getState().applied.revision).toBe(1));
    expect(tabB.getState().applied).toEqual({ revision: 1, recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] });
    expect(a.engine.getState().applied.revision).toBe(0);
    expect(tabB.getState().lastSentAt).toBe(1_000_000);
    expect(requests).toEqual([]);
  });

  it('a pull posts ran with the applied lists; the other tab raises applied with them and re-reads the counts, with no request', async () => {
    const { a, tabB, requests, channelA } = await twoTabs();
    const writer = await device(a.central);
    await writer.repository.saveVersion(titled(V1, 'From another device'));
    await writer.engine.run('writer');
    globalThis.indexedDB = a.factory;

    await a.engine.run('test');

    expect(channelA.posted).toEqual([{ type: 'ran', applied: { recipeIds: [standard.recipe.id], keptRecipeIds: [], heldRecipeIds: [] } }]);
    await vi.waitFor(() => expect(tabB.getState().applied.revision).toBe(1));
    expect(tabB.getState().applied).toEqual({ revision: 1, recipeIds: [standard.recipe.id], keptRecipeIds: [], heldRecipeIds: [] });
    expect(requests).toEqual([]);
  });

  it('a ran message with no lists re-reads and raises no applied revision', async () => {
    const { tabB, channelA, a } = await twoTabs();
    const before = tabB.getState().applied;
    await a.repository.saveVersion(titled(V1, 'Saved in tab A'));
    expect(tabB.getState().waiting).toBe(0); // tab B's own repository was not told
    channelA.postMessage({ type: 'ran' });

    await vi.waitFor(() => expect(tabB.getState().waiting).toBe(1));
    expect(tabB.getState().applied).toBe(before);
  });

  it("a ran message turns a second engine's failed true, and a later one turns it false (F3)", async () => {
    const { a, tabB, channelA } = await twoTabs();
    a.gate.fail('stopped', 3);
    expect((await a.engine.run('fail')).end).toBe('failed');
    expect(channelA.posted).toEqual([{ type: 'ran' }]);
    await vi.waitFor(() => expect(tabB.getState().failed).toBe(true));

    expect((await a.engine.run('ok')).end).toBe('ok');
    await vi.waitFor(() => expect(tabB.getState().failed).toBe(false));
    expect(tabB.getState().lastCheckedAt).toBe(1_000_000);
  });

  it('a message that is not ran, or no message at all, is ignored; a disposed engine ignores ran', async () => {
    const { a, tabB, channelB } = await twoTabs();
    const before = tabB.getState();
    await a.repository.saveVersion(titled(V1, 'Not read'));
    channelB.onmessage({ data: { type: 'other' } });
    channelB.onmessage({ data: null });
    channelB.onmessage({});
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(tabB.getState()).toBe(before);

    tabB.dispose();
    expect(channelB.onmessage).toBeNull();
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Quick 261218-t4l: the records a draft or pen holds back, in the snapshot (sketch 021 decisions 19 to 22)
// ---------------------------------------------------------------------------------------------------------------
describe('the held list in the snapshot (261218-t4l)', () => {
  const planDraft = (versionId) => fittingDraft('plan', versionId === V1.id ? V1 : null);
  const heldKeys = (engine) => engine.getState().held.map((entry) => entry.key);

  it('a run that holds a version behind a kept plan draft puts it in held; an engine opened over the same store reads it at its first re-read', async () => {
    const central = fakeCentral();
    const a = await device(central);
    expect(a.engine.getState().held).toEqual([]);
    const b = await device(central);
    await a.repository.saveDraft(planDraft(V1.id));
    await b.repository.saveVersion(titled(V1, 'From B'));
    await b.engine.run('b');

    expect((await a.engine.run('test')).end).toBe('ok');
    expect(heldKeys(a.engine)).toEqual([`versions:${V1.id}`]);

    const second = createSync({ repository: a.repository, client: a.client, now: () => 1_000_000, sleep: async () => {}, locks: fakeLocks(), channel: fakeChannel() });
    expect(second.getState().held).toEqual([]);
    await second.reread();
    expect(heldKeys(second)).toEqual([`versions:${V1.id}`]);
    second.dispose();
  });

  it('applyHeld after the pen closes empties held and posts ran with the recipe it applied', async () => {
    const central = fakeCentral();
    const pens = new Set([`versions:${V1.id}`]);
    const a = await device(central, { openPens: () => [...pens] });
    const b = await device(central);
    await b.repository.saveVersion(titled(V1, 'From B'));
    await b.engine.run('b');
    await a.engine.run('test');
    expect(heldKeys(a.engine)).toEqual([`versions:${V1.id}`]);

    pens.clear();
    await a.engine.applyHeld();

    expect(a.engine.getState().held).toEqual([]);
    expect(a.channel.posted.at(-1)).toEqual({ type: 'ran', applied: { recipeIds: [standard.recipe.id], keptRecipeIds: [], heldRecipeIds: [] } });
  });

  it('applyHeld when the hold ends with nothing landing still empties held, and posts ran with no lists', async () => {
    const central = fakeCentral();
    const pens = new Set([`versions:${V1.id}`]);
    const a = await device(central, { openPens: () => [...pens] });
    const b = await device(central);
    await b.repository.saveVersion(titled(V1, 'From B'));
    await b.engine.run('b');
    await a.engine.run('test');
    expect(heldKeys(a.engine)).toEqual([`versions:${V1.id}`]);

    await a.repository.saveVersion(titled(V1, 'Saved from the pen')); // the record now waits: the hold is the device's own
    pens.clear();
    await a.engine.applyHeld();

    expect(a.engine.getState().held).toEqual([]);
    expect(a.engine.getState().waiting).toBe(1);
    expect(a.channel.posted.at(-1)).toEqual({ type: 'ran' });
  });

  it('applyHeld with nothing held and nothing landing posts nothing', async () => {
    const a = await device(fakeCentral());
    const before = a.channel.posted.length;
    await a.engine.applyHeld();
    expect(a.channel.posted).toHaveLength(before);
  });

  it("another tab's pen close empties held in this tab once the ran message is taken in", async () => {
    const central = fakeCentral();
    const pens = new Set([`versions:${V1.id}`]);
    const [channelA, channelB] = linkedChannels();
    const a = await device(central, { channel: channelA, locks: fakeLocks(), openPens: () => [...pens] });
    const tabB = createSync({
      repository: createRepository(),
      client: { getChanges: async () => ({ ok: false, kind: 'failed' }), postChanges: async () => ({ ok: false, kind: 'failed' }) },
      now: () => 1_000_000,
      sleep: async () => {},
      locks: fakeLocks(),
      channel: channelB,
      openPens: () => [...pens],
    });
    await tabB.reread();
    const writer = await device(central);
    await writer.repository.saveVersion(titled(V1, 'From another device'));
    await writer.engine.run('writer');
    globalThis.indexedDB = a.factory;

    await a.engine.run('test');
    await vi.waitFor(() => expect(heldKeys(tabB)).toEqual([`versions:${V1.id}`]));

    pens.clear();
    await a.engine.applyHeld();
    await vi.waitFor(() => expect(tabB.getState().held).toEqual([]));
    tabB.dispose();
  });

  it.each([
    ['a pen close', (engine) => engine.applyHeld()],
    ["a run's end", (engine) => engine.run('ends the hold')],
    ["another tab's ran message", (engine) => engine.reread()],
  ])('a held read that is out while this tab saves still lands its list: %s (bug-sync-held-line-stale-after-save-during-read)', async (_name, startRead) => {
    const central = fakeCentral();
    const pens = new Set([`versions:${V1.id}`]);
    const a = await device(central, { openPens: () => [...pens] });
    const b = await device(central);
    await b.repository.saveVersion(titled(V1, 'From B'));
    await b.engine.run('b');
    await a.engine.run('test');
    expect(heldKeys(a.engine)).toEqual([`versions:${V1.id}`]);

    pens.clear();
    // The first held read after this point waits until the test lets it go.
    let calls = 0;
    let open;
    const gate = new Promise((resolve) => (open = resolve));
    const original = a.repository.heldBehindDrafts.bind(a.repository);
    a.repository.heldBehindDrafts = async (...args) => {
      calls += 1;
      if (calls === 1) await gate;
      return original(...args);
    };
    const reading = startRead(a.engine);
    await vi.waitFor(() => expect(calls).toBe(1));

    await a.repository.saveBatch(tasted(B1, 'Saved in the same moment'));
    await vi.waitFor(() => expect(a.engine.getState().waiting).toBe(1));
    open();
    await reading;

    expect(a.engine.getState().held).toEqual([]);
    expect(a.engine.getState().waiting).toBe(1);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Quick 261227-1vp: a count of what waits gives way only to a newer one that has landed
// ---------------------------------------------------------------------------------------------------------------
describe('two counts of what waits out at once (261227-1vp)', () => {
  const turns = async () => {
    for (let turn = 0; turn < 20; turn += 1) await new Promise((resolve) => setImmediate(resolve));
  };
  // Each count is begun by one of these, and answers what the test says, when it says.
  const starts = [
    ["this tab's Saves", [(a) => a.repository.saveVersion(titled(V1, 'One')), (a) => a.repository.saveBatch(tasted(B1, 'Two'))]],
    ['re-reads', [(a) => a.engine.reread(), (a) => a.engine.reread()]],
  ];
  async function twoCountsOut([begin, beginAgain]) {
    const a = await device(fakeCentral());
    const answers = [];
    a.repository.waitingCount = () => new Promise((resolve) => answers.push(resolve));
    const first = begin(a);
    await vi.waitFor(() => expect(answers).toHaveLength(1));
    const second = beginAgain(a);
    await vi.waitFor(() => expect(answers).toHaveLength(2));
    return { a, answers, done: Promise.all([first, second]) };
  }

  it.each(starts)('the first begun lands at once while the second is still out, and the second lands after it: %s', async (_name, start) => {
    const { a, answers, done } = await twoCountsOut(start);
    answers[0](1);
    await turns();
    expect(a.engine.getState().waiting).toBe(1);
    answers[1](2);
    await done;
    await turns();
    expect(a.engine.getState().waiting).toBe(2);
  });

  it.each(starts)('the first begun is dropped once the second has landed: %s', async (_name, start) => {
    const { a, answers, done } = await twoCountsOut(start);
    answers[1](2);
    await turns();
    expect(a.engine.getState().waiting).toBe(2);
    answers[0](1);
    await done;
    await turns();
    expect(a.engine.getState().waiting).toBe(2);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// One change the server cannot handle holds back only what is made from it
// ---------------------------------------------------------------------------------------------------------------
// A device on a server that answers 500 to every send carrying a change `bad` answers true for. `sends` holds the
// ids of each send; a test changes the server's mind through failFor.
async function failing(bad, { central = fakeCentral(), ...options } = {}) {
  const failFor = { test: (changes) => changes.some(bad) };
  const a = await device(central, { plan: { failFor }, ...options });
  const sends = [];
  const post = a.client.postChanges;
  a.client.postChanges = (send) => (sends.push(send.changes.map((change) => change.id)), post(send));
  return { ...a, sends, failFor };
}
const says = (words) => (change) => change.body.includes(words);
const isId = (...ids) => (change) => ids.includes(change.id);
const described = (seeded, description) => ({ ...structuredClone(seeded.recipe), description });
const atStore = async (central, id) => JSON.parse((await storeRecord(central, id)).body);
const listedIds = async (repository) => (await repository.lookAtEntries()).map((entry) => entry.id).sort();

describe('a change the server cannot handle (bug-one-failing-send-holds-back-the-rest)', () => {
  // Two changed recipes, the server failing any send that carries the first.
  async function oneRun() {
    const a = await failing(isId('coconut'));
    await a.repository.saveRecipe(described(coconut, 'stuck'));
    await a.repository.saveRecipe(described(standard, 'innocent'));
    return { a, result: await a.engine.run('test') };
  }

  it('sends the other change in the same run, and lists the failing one, which still waits', async () => {
    const { a, result } = await oneRun();
    expect(result).toEqual({ end: 'ok', newWork: false });
    expect((await atStore(a.central, 'standard-base')).description).toBe('innocent');
    expect(await a.repository.waitingCount()).toBe(1);
    expect(await a.repository.lookAtEntries()).toEqual([expect.objectContaining({ kind: 'unsent', tbl: 'recipes', id: 'coconut' })]);
    expect(a.engine.getState()).toMatchObject({ failed: false, lookAt: 1, waiting: 1, lastResult: { kind: 'sent', count: 1 } });
    expect(a.sleeps).toEqual([1000, 3000]);
  });

  it('ends the search with one repeat of the last send the store took', async () => {
    const { a } = await oneRun();
    const both = ['coconut', 'standard-base'];
    expect(a.sends).toEqual([both, both, both, ['coconut'], ['standard-base'], ['coconut'], ['standard-base']]);
  });

  it.each([
    ['another change went beside it', true],
    ['it was the only one waiting, and was never listed', false],
  ])('a record the maker corrects goes in the next run, in one send: %s', async (_name, beside) => {
    const a = await failing(says('BAD'));
    await a.repository.saveRecipe(described(coconut, 'BAD'));
    if (beside) await a.repository.saveRecipe(described(standard, 'innocent'));
    await a.engine.run('test');
    expect(await listedIds(a.repository)).toEqual(beside ? ['coconut'] : []);
    await a.repository.saveRecipe(described(coconut, 'corrected'));
    a.sends.length = 0;

    expect((await a.engine.run('corrected')).end).toBe('ok');
    expect(a.sends).toEqual([['coconut']]);
    expect((await atStore(a.central, 'coconut')).description).toBe('corrected');
    expect(await a.repository.waitingCount()).toBe(0);
    expect(await a.repository.lookAtEntries()).toEqual([]);
  });

  it('the next run, with nothing edited, sends the listed change alone, once, and leaves its entry as it was', async () => {
    const { a } = await oneRun();
    const [before] = (await snapshot(a.factory)).syncNotes;
    a.sends.length = 0;
    a.sleeps.length = 0;

    expect(await a.engine.run('next')).toEqual({ end: 'ok', newWork: false });
    expect(a.sends).toEqual([['coconut']]);
    expect(a.sleeps).toEqual([]);
    expect((await snapshot(a.factory)).syncNotes).toEqual([before]);
    expect(a.engine.getState().lastResult).toBeNull();
  });

  it('a mended server takes it in the next run, and the entry goes', async () => {
    const { a } = await oneRun();
    a.failFor.test = () => false;

    expect((await a.engine.run('mended')).end).toBe('ok');
    expect((await atStore(a.central, 'coconut')).description).toBe('stuck');
    expect(await a.repository.waitingCount()).toBe(0);
    expect(await a.repository.lookAtEntries()).toEqual([]);
  });
});

const plain = (id, description = '') => ({ id, name: id, description });
const numbered = (count) => Array.from({ length: count }, (_, index) => `r-${String(index).padStart(2, '0')}`);
async function saveRecipes(repository, ids, description = '') {
  for (const id of ids) await repository.saveRecipe(plain(id, description));
}
const newVersion = (id, recipeId, parentVersionId = null, over = {}) => ({ ...structuredClone(V1), id, recipeId, parentVersionId, versionLabel: id, sheetCode: codeFromVersionId(id), ...over });
const newBatch = (id, versionId) => ({ ...structuredClone(B1), id, versionId });
// The ids the store holds, of those asked for.
async function held(central, ids) {
  const found = [];
  for (const id of ids) if (await storeRecord(central, id)) found.push(id);
  return found;
}

describe('which change is listed (bug-one-failing-send-holds-back-the-rest)', () => {
  it('two failing changes among twelve, in different sends: ten arrive and only those two are listed', async () => {
    const ids = numbered(12);
    const a = await failing(isId('r-02', 'r-11'));
    await saveRecipes(a.repository, ids);

    expect((await a.engine.run('test')).end).toBe('ok');
    expect(await held(a.central, ids)).toEqual(ids.filter((id) => id !== 'r-02' && id !== 'r-11'));
    expect(await listedIds(a.repository)).toEqual(['r-02', 'r-11']);
    expect(await a.repository.waitingCount()).toBe(2);
  });

  it('a failing new recipe holds its versions and its batch, and only the recipe is listed', async () => {
    const a = await failing(isId('r-new'));
    await a.repository.saveRecipe(plain('r-new'));
    await a.repository.saveVersion(newVersion('new-v1', 'r-new'));
    await a.repository.saveVersion(newVersion('new-v2', 'r-new', 'new-v1'));
    await a.repository.saveBatch(newBatch('new-b', 'new-v2'));
    await a.repository.saveRecipe(plain('r-other'));
    const all = ['r-new', 'new-v1', 'new-v2', 'new-b'];
    const beforeItsRecipe = () => a.sends.filter((ids) => ids.some((id) => all.slice(1).includes(id)) && ids.indexOf('r-new') !== 0);

    expect((await a.engine.run('test')).end).toBe('ok');
    expect(beforeItsRecipe()).toEqual([]);
    expect(await held(a.central, [...all, 'r-other'])).toEqual(['r-other']);
    expect(await listedIds(a.repository)).toEqual(['r-new']);
    expect(await a.repository.waitingCount()).toBe(4);

    a.failFor.test = () => false;
    expect((await a.engine.run('mended')).end).toBe('ok');
    expect(await held(a.central, all)).toEqual(all);
    expect(await a.repository.lookAtEntries()).toEqual([]);
    expect(await a.repository.waitingCount()).toBe(0);
  });

  it('a failing next version holds the batch on it, unlisted; its recipe and first version arrive', async () => {
    const a = await failing(isId('new-v2'));
    await a.repository.saveRecipe(plain('r-new'));
    await a.repository.saveVersion(newVersion('new-v1', 'r-new'));
    await a.repository.saveVersion(newVersion('new-v2', 'r-new', 'new-v1'));
    await a.repository.saveBatch(newBatch('new-b', 'new-v2'));

    expect((await a.engine.run('test')).end).toBe('ok');
    expect(await held(a.central, ['r-new', 'new-v1', 'new-v2', 'new-b'])).toEqual(['r-new', 'new-v1']);
    expect(await listedIds(a.repository)).toEqual(['new-v2']);
    expect(await a.repository.waitingCount()).toBe(2);
  });

  it('a version made from a failing next version waits, unsent and unlisted', async () => {
    const a = await failing(isId('new-v2'));
    await a.repository.saveRecipe(plain('r-new'));
    await a.repository.saveVersion(newVersion('new-v1', 'r-new'));
    await a.repository.saveVersion(newVersion('new-v2', 'r-new', 'new-v1'));
    await a.repository.saveVersion(newVersion('new-v3', 'r-new', 'new-v2'));

    expect((await a.engine.run('test')).end).toBe('ok');
    expect(await held(a.central, ['r-new', 'new-v1', 'new-v2', 'new-v3'])).toEqual(['r-new', 'new-v1']);
    expect(await listedIds(a.repository)).toEqual(['new-v2']);
    expect(await a.repository.waitingCount()).toBe(2);
  });

  it('a new version of a stored recipe goes although the edit to the recipe itself fails', async () => {
    const a = await failing(isId('coconut'));
    await a.repository.saveRecipe(described(coconut, 'stuck'));
    await a.repository.saveVersion(newVersion('co-next', 'coconut', coconut.versions[1].id));

    expect((await a.engine.run('test')).end).toBe('ok');
    expect(await held(a.central, ['co-next'])).toEqual(['co-next']);
    expect(await listedIds(a.repository)).toEqual(['coconut']);
    expect(await a.repository.waitingCount()).toBe(1);
  });

  it('a failing edit to a version the store holds keeps a new batch of it back, and mended both arrive with no copy', async () => {
    const a = await failing(isId(V1.id));
    await a.repository.saveVersion(titled(V1, 'Edited'));
    await a.repository.saveBatch(newBatch('edit-b', V1.id));
    await a.repository.saveRecipe(described(coconut, 'beside'));

    await a.engine.run('test');
    expect(await listedIds(a.repository)).toEqual([V1.id]);
    a.sends.length = 0;
    await a.engine.run('again');
    expect(a.sends).toEqual([[V1.id]]);
    expect(await held(a.central, ['edit-b'])).toEqual([]);

    a.failFor.test = () => false;
    expect((await a.engine.run('mended')).end).toBe('ok');
    expect((await atStore(a.central, V1.id)).sheetTitle).toBe('Edited');
    expect(await held(a.central, ['edit-b'])).toEqual(['edit-b']);
    expect(await a.repository.lookAtEntries()).toEqual([]);
    expect((await snapshot(a.factory)).kept).toEqual([]);
  });

  it('a Save beside a listed change goes at its first try, in a send without it, with no sleep', async () => {
    const a = await failing(isId('coconut'));
    await a.repository.saveRecipe(described(coconut, 'stuck'));
    await a.repository.saveRecipe(described(standard, 'innocent'));
    await a.engine.run('test');
    await a.repository.saveRecipe(described(standard, 'saved beside'));
    a.sends.length = 0;
    a.sleeps.length = 0;

    expect((await a.engine.run('beside')).end).toBe('ok');
    expect(a.sends).toEqual([['coconut'], ['standard-base'], ['coconut']]);
    expect(a.sleeps).toEqual([]);
    expect((await atStore(a.central, 'standard-base')).description).toBe('saved beside');
  });
});

describe('an edit to a change that failed (bug-one-failing-send-holds-back-the-rest)', () => {
  const nothingLeft = async (a) => {
    expect(await a.repository.lookAtEntries()).toEqual([]);
    expect(await a.repository.waitingCount()).toBe(0);
  };

  it('put back as it was, it goes in the next run', async () => {
    const a = await failing(says('BAD'));
    await a.repository.saveRecipe(described(coconut, 'BAD'));
    await a.repository.saveRecipe(described(standard, 'innocent'));
    await a.engine.run('test');
    await a.repository.saveRecipe(structuredClone(coconut.recipe));

    expect((await a.engine.run('put back')).end).toBe('ok');
    expect((await atStore(a.central, 'coconut')).description).toBe(coconut.recipe.description);
    await nothingLeft(a);
  });

  it('corrected after a further run with nothing edited, it still goes', async () => {
    const a = await failing(says('BAD'));
    await a.repository.saveRecipe(described(coconut, 'BAD'));
    await a.repository.saveRecipe(described(standard, 'innocent'));
    await a.engine.run('test');
    await a.engine.run('nothing edited');
    await a.repository.saveRecipe(described(coconut, 'corrected'));

    expect((await a.engine.run('corrected')).end).toBe('ok');
    expect((await atStore(a.central, 'coconut')).description).toBe('corrected');
    await nothingLeft(a);
  });

  it('a bad first version of a new recipe, saved over, goes in the next run', async () => {
    const a = await failing(says('BAD'));
    await a.repository.saveRecipe(plain('r-new'));
    await a.repository.saveVersion(newVersion('new-v1', 'r-new', null, { sheetTitle: 'BAD' }));
    await a.repository.saveRecipe(described(standard, 'innocent'));
    await a.engine.run('test');
    expect(await listedIds(a.repository)).toEqual(['r-new']);
    await a.repository.saveVersion(newVersion('new-v1', 'r-new', null, { sheetTitle: 'fine' }));

    expect((await a.engine.run('saved over')).end).toBe('ok');
    expect((await atStore(a.central, 'new-v1')).sheetTitle).toBe('fine');
    await nothingLeft(a);
  });

  it('edited to other words the server cannot take, it stays listed and counts nothing against an Import', async () => {
    const a = await failing(says('BAD'));
    await a.repository.saveRecipe(described(coconut, 'BAD'));
    await a.repository.saveRecipe(described(standard, 'innocent'));
    await a.engine.run('test');
    await a.repository.saveRecipe(described(coconut, 'BAD again'));

    expect((await a.engine.run('still bad')).end).toBe('ok');
    expect(await listedIds(a.repository)).toEqual(['coconut']);
    expect(await a.repository.waitingCount()).toBe(1);
    expect(await a.repository.unsentForImport()).toBe(0);
  });

  it('eleven bad changes and nothing else end the run failed; the first of them corrected goes in the next', async () => {
    const ids = numbered(11);
    const a = await failing(says('BAD'));
    await saveRecipes(a.repository, ids, 'BAD');
    expect((await a.engine.run('test')).end).toBe('failed');
    expect(await a.repository.lookAtEntries()).toEqual([]);
    await a.repository.saveRecipe(plain('r-00', 'corrected'));

    await a.engine.run('corrected');
    expect((await atStore(a.central, 'r-00')).description).toBe('corrected');
  });

  // The server wrote the send and answered failed, and only this change waits, so no pull follows in that run.
  it.each([
    ['another device had changed the other part of the batch', false],
    ['a form on the record was open at the pull', true],
  ])('a written send answered failed, then an edit to the same part, keeps the edit and one copy: %s', async (_name, formOpen) => {
    const pens = new Set();
    const a = await failing(says('mine first'), { openPens: () => [...pens], tabPens: () => [...pens] });
    const churned = (note) => ({ ...structuredClone(B1), churn: { ...structuredClone(B1.churn), nextTimeNote: note } });
    a.failFor.landed = true;
    await a.repository.saveBatch(tasted(await a.repository.getBatch(B1.id), 'mine first'));
    if (!formOpen) {
      const b = await device(a.central);
      await b.repository.saveBatch(churned('theirs'));
      expect((await b.engine.run('b')).end).toBe('ok');
      globalThis.indexedDB = a.factory;
    }
    expect((await a.engine.run('written')).end).toBe('failed');
    a.failFor.test = () => false;
    await a.repository.saveBatch(tasted(await a.repository.getBatch(B1.id), 'mine second'));
    if (formOpen) pens.add(`batches:${B1.id}`);

    await a.engine.run('next');
    pens.clear();
    await a.engine.applyHeld();
    expect((await a.engine.run('after')).end).toBe('ok');
    const stored = await atStore(a.central, B1.id);
    expect(stored.tasting.note).toBe('mine second');
    expect(stored.churn.nextTimeNote).toBe(formOpen ? B1.churn.nextTimeNote : 'theirs');
    expect((await a.repository.getBatch(B1.id)).tasting.note).toBe('mine second');
    expect((await snapshot(a.factory)).kept).toHaveLength(1);
    expect(await a.repository.waitingCount()).toBe(0);
  });

  it('an edit made during the search ends the run with newWork true and goes in the next', async () => {
    const a = await failing(isId('coconut'));
    await a.repository.saveRecipe(described(coconut, 'stuck'));
    await a.repository.saveRecipe(described(standard, 'innocent'));
    const post = a.client.postChanges;
    a.client.postChanges = async (send) => {
      if (a.sends.length === 5) await a.repository.saveRecipe(described(standard, 'during'));
      return post(send);
    };

    expect(await a.engine.run('test')).toEqual({ end: 'ok', newWork: true });
    expect(await a.engine.run('next')).toEqual({ end: 'ok', newWork: false });
    expect((await atStore(a.central, 'standard-base')).description).toBe('during');
  });

  it('a send that ended offline and was then edited is still repeated as it was sent', async () => {
    const a = await failing(() => false);
    const bodies = [];
    const post = a.client.postChanges;
    a.client.postChanges = (send) => (bodies.push(...send.changes.map((change) => JSON.parse(change.body).description)), post(send));
    await a.engine.run('warm');
    await a.repository.saveRecipe(described(coconut, 'first'));
    a.gate.downFrom = a.gate.count + 2; // the opening pull answers, then the link goes down
    expect((await a.engine.run('cut')).end).toBe('offline');
    a.gate.downFrom = Infinity;
    await a.repository.saveRecipe(described(coconut, 'second'));
    bodies.length = 0;

    await a.engine.run('back');
    expect(bodies).toEqual(['first']);
  });
});

describe('who is not blamed (bug-one-failing-send-holds-back-the-rest)', () => {
  // The server fails every send but those whose number is named.
  async function takingOnly(...taken) {
    let count = 0;
    const a = await failing(() => false);
    a.failFor.test = () => !taken.includes((count += 1));
    return a;
  }
  const newWaiting = async (a, count) => {
    await saveRecipes(a.repository, numbered(count));
    return a.engine.run('test');
  };

  it('a server that takes nothing: the run ends failed after 13 sends, with nothing listed', async () => {
    const a = await takingOnly();
    expect((await newWaiting(a, 25)).end).toBe('failed');
    expect(a.sends).toHaveLength(13);
    expect(a.sleeps).toEqual([1000, 3000]);
    expect(await a.repository.lookAtEntries()).toEqual([]);
    expect(await a.repository.waitingCount()).toBe(25);
  });

  it('a server that takes the first send and none after: nothing listed, what went is not waiting, and the pull still runs', async () => {
    const a = await takingOnly(1);
    expect((await newWaiting(a, 25)).end).toBe('failed');
    expect(await a.repository.lookAtEntries()).toEqual([]);
    expect(await a.repository.waitingCount()).toBe(15);
    expect(a.gate.log.at(-1).method).toBe('GET');
  });

  it('a server that fails the first send, takes the second and then nothing: nothing listed, and the rest goes when it is back', async () => {
    const a = await takingOnly(4);
    expect((await newWaiting(a, 25)).end).toBe('failed');
    expect(await a.repository.lookAtEntries()).toEqual([]);
    expect(await a.repository.waitingCount()).toBe(15);

    a.failFor.test = () => false;
    expect((await a.engine.run('back')).end).toBe('ok');
    expect(await a.repository.waitingCount()).toBe(0);
  });

  it('one change waiting, never listed: three sends, ends failed, nothing listed', async () => {
    const a = await takingOnly();
    expect((await newWaiting(a, 1)).end).toBe('failed');
    expect(a.sends).toHaveLength(3);
    expect(await a.repository.lookAtEntries()).toEqual([]);
  });

  it('a failure that ends while the run looks for it: everything arrives and nothing is listed', async () => {
    let count = 0;
    const a = await failing(() => false);
    a.failFor.test = () => (count += 1) <= 3;
    expect((await newWaiting(a, 3)).end).toBe('ok');
    expect(await a.repository.lookAtEntries()).toEqual([]);
    expect(await a.repository.waitingCount()).toBe(0);
  });

  it('one listed and one new change, the server taking neither: ends failed, only the first listed', async () => {
    const a = await failing(isId('coconut'));
    await a.repository.saveRecipe(described(coconut, 'stuck'));
    await a.repository.saveRecipe(described(standard, 'innocent'));
    await a.engine.run('test');
    a.failFor.test = () => true;
    await a.repository.saveRecipe(described(standard, 'new'));

    expect((await a.engine.run('down')).end).toBe('failed');
    expect(await listedIds(a.repository)).toEqual(['coconut']);
    expect(await a.repository.waitingCount()).toBe(2);
  });

  // The server takes the recipes of a later send only, after the one listed earlier has failed first.
  it('a send taken after a listed change failed counts as taken after the first failure', async () => {
    const ids = numbered(11);
    const a = await failing(isId('coconut', 'r-10'));
    await a.repository.saveRecipe(described(coconut, 'stuck'));
    await a.repository.saveRecipe(described(standard, 'innocent'));
    await a.engine.run('test');
    await saveRecipes(a.repository, ids);

    expect((await a.engine.run('more')).end).toBe('ok');
    expect(await listedIds(a.repository)).toEqual(['coconut', 'r-10']);
    expect(await a.repository.waitingCount()).toBe(2);
  });
});

describe('a connection cut while the run looks for the failing change (bug-one-failing-send-holds-back-the-rest)', () => {
  // The first three posts are the tries of the send of both changes, the fifth is in the search, the seventh is the
  // repeat before listing.
  async function cutAt(number, kind, times) {
    const a = await failing(isId('coconut'));
    await a.repository.saveRecipe(described(coconut, 'stuck'));
    await a.repository.saveRecipe(described(standard, 'innocent'));
    const post = a.client.postChanges;
    let posted = 0;
    a.client.postChanges = (send) => {
      posted += 1;
      if (posted === number) a.gate.fail(kind, times);
      return post(send);
    };
    return a;
  }

  it.each([
    ['offline', 5, 3],
    ['signedOut', 5, 1],
    ['tooOld', 5, 1],
    ['updating', 5, 1],
    ['offline', 7, 3],
  ])('%s at post %i ends the run its own way and lists nothing, and a later run sends the rest', async (kind, number, times) => {
    const a = await cutAt(number, kind, times);
    expect((await a.engine.run('cut')).end).toBe(kind);
    expect((await snapshot(a.factory)).syncNotes).toEqual([]);

    // A window that is behind makes no request again, so a new one goes on.
    a.failFor.test = () => false;
    const engine = kind === 'tooOld' ? createSync({ repository: a.repository, client: a.client, sleep: async () => {}, locks: fakeLocks(), channel: null }) : a.engine;
    expect((await engine.run('next')).end).toBe('ok');
    expect((await atStore(a.central, 'coconut')).description).toBe('stuck');
    expect((await atStore(a.central, 'standard-base')).description).toBe('innocent');
    expect(await a.repository.lookAtEntries()).toEqual([]);
    expect(await a.repository.waitingCount()).toBe(0);
  });
});

describe('clears beside a failing change (bug-one-failing-send-holds-back-the-rest)', () => {
  // A device with one kept copy whose Clear waits to be sent.
  async function withClear() {
    const central = fakeCentral();
    const b = await device(central);
    const a = await failing(isId('coconut'), { central });
    await b.repository.saveRecipe(described(standard, 'From B'));
    await b.engine.run('b');
    globalThis.indexedDB = a.factory;
    await a.repository.saveRecipe(described(standard, 'From A'));
    await a.engine.run('a');
    await a.repository.clearEntry((await a.repository.lookAtEntries())[0]);
    expect(await a.repository.pendingClears()).toHaveLength(1);
    return a;
  }

  it('the clear is sent', async () => {
    const a = await withClear();
    await a.repository.saveRecipe(described(coconut, 'stuck'));
    await a.repository.saveRecipe(described(standard, 'beside'));

    expect((await a.engine.run('test')).end).toBe('ok');
    expect(await a.repository.pendingClears()).toEqual([]);
    expect(await listedIds(a.repository)).toEqual(['coconut']);
  });

  it('a clear whose own send fails ends the run failed after the changes have gone', async () => {
    const a = await withClear();
    await a.repository.saveRecipe(described(standard, 'beside'));
    a.failFor.test = (changes) => changes.length === 0;

    expect((await a.engine.run('test')).end).toBe('failed');
    expect((await atStore(a.central, 'standard-base')).description).toBe('beside');
    expect(await a.repository.waitingCount()).toBe(0);
    expect(await a.repository.pendingClears()).toHaveLength(1);
    expect(a.gate.log.at(-1).method).toBe('GET');
  });
});

describe('what the maker reads (bug-one-failing-send-holds-back-the-rest)', () => {
  const words = (engine) => {
    const state = engine.getState();
    const input = { ...state, held: state.held.length, now: 1_000_000 };
    const bar = barLine(input);
    const page = pageBlock(input);
    return { bar: [bar.first, bar.second].filter(Boolean).join(' · '), lead: page.lead };
  };
  async function stuckBeside() {
    const a = await failing(isId('coconut'));
    await a.repository.saveRecipe(described(coconut, 'stuck'));
    await a.repository.saveRecipe(described(standard, 'innocent'));
    await a.engine.run('test');
    return a;
  }
  const listed = { bar: '1 thing to look at · 1 waiting', lead: '1 thing to look at' };

  it('one bad change with the others sent, and the next run with only it waiting, read the same', async () => {
    const a = await stuckBeside();
    expect(words(a.engine)).toEqual(listed);
    await a.engine.run('next');
    expect(words(a.engine)).toEqual(listed);
  });

  it('corrected, the next run reads Up to date', async () => {
    const a = await stuckBeside();
    a.failFor.test = () => false;
    await a.repository.saveRecipe(described(coconut, 'corrected'));
    await a.engine.run('corrected');
    expect(words(a.engine)).toEqual({ bar: 'Up to date', lead: 'Up to date' });
  });

  it("a bad change that is the only one waiting and was never listed reads Couldn't send", async () => {
    const a = await failing(isId('coconut'));
    await a.repository.saveRecipe(described(coconut, 'stuck'));
    await a.engine.run('test');
    expect(words(a.engine)).toEqual({ bar: "Couldn't send · 1 waiting", lead: "Couldn't send 1 change" });
  });

  it("a server that takes no send reads Couldn't send, with the entry of one listed earlier still there", async () => {
    const a = await stuckBeside();
    a.failFor.test = () => true;
    await a.repository.saveRecipe(described(standard, 'new'));
    await a.engine.run('down');
    expect(words(a.engine)).toEqual({ bar: "Couldn't send · 2 waiting", lead: "Couldn't send 2 changes" });
    expect(await listedIds(a.repository)).toEqual(['coconut']);
  });
});
