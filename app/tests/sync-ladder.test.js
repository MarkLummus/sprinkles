// The two-device ladder (plan 17-08, research Pitfall 15): two devices, each its own repository over its own
// fake-indexeddb database (its own IDBFactory, K42), one fake central store, the real client and the real engine,
// with chaos where a scenario names a failure. Every scenario runs the devices until nothing waits and then
// reads both sides: the record bodies equal on both and at the store, every losing body a kept row on both, and
// nothing waiting. A pen is modelled by the set a device's engine is given as openPens, and its close by
// emptying the set and calling that engine's applyHeld(), as the provider does (plan 17-09).
//
// Every engine here has its own locks and its own channel: Node has a real navigator.locks and a process-wide
// BroadcastChannel, which would be shared by every "device" of the file otherwise (Bishop's note on lines 23,
// 143 and 209 of the plan).
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRepository } from '../src/store/repository.js';
import { seedIfEmpty } from '../src/store/seed.js';
import { DB_NAME } from '../src/store/db.js';
import { seedRecipeGroups } from '../src/data/seed-recipes.js';
import { DATA_VERSION } from '../src/domain/dataVersion.js';
import { codeFromVersionId } from '../src/domain/sheetCode.js';
import { sameRecord } from '../src/domain/canonical.js';
import { createClient } from '../src/central/client.js';
import { runFirstCopy } from '../src/central/firstCopy.js';
import { createSync } from '../src/central/sync.js';
import { fakeCentral } from './fake-central.js';
import { chaos } from './chaos.js';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});
afterEach(() => {
  vi.useRealTimers();
});

const group = (recipeId) => structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === recipeId));
// standard-base-v2 has no batch and no child, so an edit to it is never late until a batch is recorded on it.
const standard = group('standard-base');
const RECIPE = standard.recipe;
const VERSION = standard.versions[1];
// coconut-v1's batch: a batch with churn and tasting, on a version that is already locked.
const coconut = group('coconut');
const BATCH = coconut.batches[0];

const titled = (version, sheetTitle) => ({ ...structuredClone(version), sheetTitle });
const tasted = (batch, note) => ({ ...structuredClone(batch), tasting: { ...structuredClone(batch.tasting), note } });
const churned = (batch, nextTimeNote) => ({ ...structuredClone(batch), churn: { ...structuredClone(batch.churn), nextTimeNote } });
const described = (recipe, description) => ({ ...structuredClone(recipe), description });
const newBatch = (id, versionId) => ({ ...structuredClone(BATCH), id, versionId });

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

function fakeChannel() {
  const channel = {
    posted: [],
    postMessage(message) {
      channel.posted.push(message);
    },
    close() {},
  };
  return channel;
}

const HTML_STOPPED = '<!DOCTYPE html><html><body>Error 1102</body></html>';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

function failure(mode) {
  if (mode === 'offline') throw new TypeError('Failed to reach the store');
  if (mode === 'stopped') return new Response(HTML_STOPPED, { status: 503, headers: { 'Content-Type': 'text/html' } });
  if (mode === 'updating') return new Response(JSON.stringify({ error: 'updating' }), { status: 503, headers: JSON_HEADERS });
  if (mode === 'tooOld') return new Response(JSON.stringify({ error: 'update', dataVersion: 1e6 }), { status: 426, headers: JSON_HEADERS });
  return { type: 'opaqueredirect', status: 0, ok: false, headers: new Headers() };
}

// The link between a device and the fake, in front of chaos: `fail` makes the next requests fail by name,
// `downFrom` makes every request from the Nth on throw, and `holdNext` keeps a request until it is released.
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
  return gate;
}

// One device: its own database, joined by the first copy, warmed by one run (so its kept-copies pass is done and
// the engine's request count starts at its first real request), and an engine whose client goes through the gate
// and chaos(plan). `pens` is the set the engine is given as openPens and tabPens. warm: false leaves the device
// as a first copy leaves it.
async function device(central, { plan = {}, warm = true, now = () => 1_000_000, pens = new Set(), ...options } = {}) {
  const factory = new IDBFactory();
  globalThis.indexedDB = factory;
  const repository = createRepository();
  await seedIfEmpty(repository);
  const plain = createClient({ transport: central });
  expect(await runFirstCopy({ repository, client: plain, secureContext: false })).toEqual({ end: 'ready', offline: false });
  if (warm) {
    const warmer = createSync({ repository, client: plain, now, sleep: async () => {}, locks: fakeLocks(), channel: fakeChannel() });
    expect((await warmer.run('warm')).end).toBe('ok');
    warmer.dispose();
  }
  const gate = makeGate();
  const link = chaos(central, plan);
  const client = createClient({ transport: gated(link, gate) });
  const channel = fakeChannel();
  const sleeps = [];
  const engine = createSync({
    repository,
    client,
    now,
    sleep: async (ms) => void sleeps.push(ms),
    openPens: () => [...pens],
    tabPens: () => [...pens],
    locks: fakeLocks(),
    channel,
    ...options,
  });
  await engine.reread();
  return { repository, client, engine, gate, link, channel, sleeps, factory, pens };
}

function snapshot(factory) {
  const STORES = ['syncMeta', 'syncState', 'kept', 'syncNotes'];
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

function putRows(factory, store, rows) {
  return new Promise((resolve, reject) => {
    const request = factory.open(DB_NAME);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(store, 'readwrite');
      for (const row of rows) tx.objectStore(store).put(row);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    };
  });
}

// What the fake holds: every record (body parsed) and every kept copy, read through its own GET.
async function theStore(central) {
  const records = new Map();
  const kept = new Map();
  let after = 0;
  for (;;) {
    const response = await central(`/api/changes?after=${after}&limit=100`, { headers: { 'X-Sprinkles-Data-Version': String(DATA_VERSION) } });
    const page = await response.json();
    for (const item of page.items) {
      if (item.kind === 'record') records.set(`${item.tbl}:${item.id}`, { rev: item.rev, body: JSON.parse(item.body) });
      else kept.set(item.keptId, { why: item.why, tbl: item.tbl, id: item.id, body: JSON.parse(item.body), clearedAt: item.clearedAt });
    }
    if (!page.next) break;
    after = page.cursor;
  }
  return { records, kept };
}

async function theDevice(d) {
  const file = await d.repository.exportAll();
  const records = new Map();
  for (const tbl of ['recipes', 'versions', 'batches']) for (const body of file[tbl]) records.set(`${tbl}:${body.id}`, body);
  return { records, kept: new Map(file.keptCopies.map((row) => [row.keptId, row])) };
}

// Runs the devices one after the other, round on round, until a whole round changes nothing on any of them and
// nothing waits: the state read is the records, the kept copies, the waiting counts.
async function runUntilQuiet(devices, { rounds = 8 } = {}) {
  let last = null;
  for (let round = 0; round < rounds; round += 1) {
    for (const d of devices) await d.engine.run('ladder');
    const state = JSON.stringify(
      await Promise.all(
        devices.map(async (d) => {
          const read = await theDevice(d);
          return [[...read.records.entries()], [...read.kept.keys()].sort(), await d.repository.waitingCount()];
        }),
      ),
    );
    const waiting = await Promise.all(devices.map((d) => d.repository.waitingCount()));
    if (state === last && waiting.every((count) => count === 0)) return round;
    last = state;
  }
  throw new Error('the devices did not settle');
}

// Both devices' records, bases and kept rows read and compared: the bodies equal on both and at the store, every
// kept copy the store holds on both, nothing waiting, and no sent mark or held incoming left on any base.
async function expectConverged(devices, central, { keptWhy } = {}) {
  const store = await theStore(central);
  for (const d of devices) {
    const read = await theDevice(d);
    expect([...read.records.keys()].sort()).toEqual([...store.records.keys()].sort());
    for (const [key, body] of read.records) expect(sameRecord(body, store.records.get(key).body), `${key} equals the store's`).toBe(true);
    expect([...read.kept.keys()].sort()).toEqual([...store.kept.keys()].sort());
    expect(await d.repository.waitingCount()).toBe(0);
    const marks = (await snapshot(d.factory)).syncMeta;
    expect(marks.filter((row) => row.sent)).toEqual([]);
    expect(marks.filter((row) => row.incoming)).toEqual([]);
  }
  if (keptWhy) expect([...store.kept.values()].map((row) => row.why).sort()).toEqual([...keptWhy].sort());
  return store;
}

const lookAt = async (d) => (await d.repository.lookAtEntries()).length;

// ---------------------------------------------------------------------------------------------------------------
// The scenarios
// ---------------------------------------------------------------------------------------------------------------
describe('an edit on one device reaches the other', () => {
  it('an edit on A reaches B and both end equal with nothing kept', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await a.repository.saveVersion(titled(VERSION, 'From A'));

    await runUntilQuiet([a, b]);

    expect(await b.repository.getVersion(VERSION.id)).toEqual(titled(VERSION, 'From A'));
    await expectConverged([a, b], central, { keptWhy: [] });
  });
});

describe('parts of a batch (D-01, D-03, D-04, K07)', () => {
  it('D-01: a batch part on A and a tasting on B both land; the run whose pull held the batch for its own waiting change names the recipe in recipeIds and in no other list', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await a.repository.saveBatch(churned(BATCH, 'A churn'));
    await a.engine.run('a');
    await b.repository.saveBatch(tasted(BATCH, 'B tasting'));

    expect((await b.engine.run('b')).end).toBe('ok');

    expect(b.engine.getState().applied).toMatchObject({ recipeIds: [coconut.recipe.id], keptRecipeIds: [], heldRecipeIds: [] });
    await runUntilQuiet([a, b]);
    const batch = await a.repository.getBatch(BATCH.id);
    expect(batch.churn.nextTimeNote).toBe('A churn');
    expect(batch.tasting.note).toBe('B tasting');
    expect(await lookAt(a)).toBe(0);
    expect(await lookAt(b)).toBe(0);
    await expectConverged([a, b], central, { keptWhy: [] });
  });

  it('D-03: a batch recorded offline on each device for one version both stay, with no entry', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await a.repository.saveBatch(newBatch('batch-from-a', VERSION.id));
    await b.repository.saveBatch(newBatch('batch-from-b', VERSION.id));

    await runUntilQuiet([a, b]);

    for (const d of [a, b]) {
      expect(await d.repository.getBatch('batch-from-a')).toBeTruthy();
      expect(await d.repository.getBatch('batch-from-b')).toBeTruthy();
      expect(await lookAt(d)).toBe(0);
    }
    await expectConverged([a, b], central, { keptWhy: [] });
  });

  it('D-04: the same part on both keeps one copy and both devices list it', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await a.repository.saveBatch(tasted(BATCH, 'A tasting'));
    await b.repository.saveBatch(tasted(BATCH, 'B tasting'));

    await runUntilQuiet([a, b]);

    expect((await a.repository.getBatch(BATCH.id)).tasting.note).toBe('B tasting'); // the later send wins
    expect(await lookAt(a)).toBe(1);
    expect(await lookAt(b)).toBe(1);
    await expectConverged([a, b], central, { keptWhy: ['clash'] });
  });

  it('K07: a batch clash where the store also changed the other part ends with the merged body on both devices', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await b.repository.saveBatch({ ...churned(BATCH, 'B churn'), tasting: { ...structuredClone(BATCH.tasting), note: 'B tasting' } });
    await b.engine.run('b');
    await a.repository.saveBatch(tasted(BATCH, 'A tasting'));

    await runUntilQuiet([a, b]);

    for (const d of [a, b]) {
      const batch = await d.repository.getBatch(BATCH.id);
      expect(batch.churn.nextTimeNote).toBe('B churn');
      expect(batch.tasting.note).toBe('A tasting');
    }
    await expectConverged([a, b], central, { keptWhy: ['clash'] });
  });

  it('K28: a merged answer that arrives while B has an amend pen open on the batch is held, B raises the revision with the recipe in heldRecipeIds, and the answer lands after the pen closes with the other device part kept', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const pens = new Set();
    const b = await device(central, { pens });
    await a.repository.saveBatch(churned(BATCH, 'A churn'));
    await b.repository.saveBatch(tasted(BATCH, 'B tasting'));
    // The pen opens once B's pulls are made: the send's answer is what meets it.
    const original = b.client.postChanges;
    b.client.postChanges = (sent) => (pens.add(`batches:${BATCH.id}`), original(sent));
    await a.engine.run('a');

    expect((await b.engine.run('b')).end).toBe('ok');

    expect(b.engine.getState().applied).toMatchObject({ revision: 1, recipeIds: [], keptRecipeIds: [], heldRecipeIds: [coconut.recipe.id] });
    pens.clear();
    await b.engine.applyHeld();
    const landed = await b.repository.getBatch(BATCH.id);
    expect(landed.churn.nextTimeNote).toBe('A churn');
    expect(landed.tasting.note).toBe('B tasting');
    await runUntilQuiet([a, b]);
    await expectConverged([a, b], central, { keptWhy: [] });
  });
});

describe('lost answers and what follows (CLASH-01, K34, K35, K36)', () => {
  it('CLASH-01: a lost answer repeated loses nothing and keeps no second copy', async () => {
    const central = fakeCentral();
    const a = await device(central, { plan: { loseAnswer: 2 } }); // the send, after the pull
    const edited = titled(VERSION, 'Sent once');
    await a.repository.saveVersion(edited);

    expect((await a.engine.run('a')).end).toBe('ok'); // the try after the lost answer meets the stored result

    const store = await expectConverged([a], central, { keptWhy: [] });
    expect(store.records.get(`versions:${VERSION.id}`)).toMatchObject({ rev: 2, body: edited });
  });

  it('CLASH-01: a lost answer that the run does not recover, repeated by the next run, loses nothing and keeps no second copy', async () => {
    const central = fakeCentral();
    const a = await device(central, { plan: { loseAnswer: 2 } });
    const edited = titled(VERSION, 'Sent once');
    await a.repository.saveVersion(edited);
    a.gate.downFrom = 3;
    expect((await a.engine.run('lost')).end).toBe('offline');
    a.gate.downFrom = Infinity;

    await runUntilQuiet([a]);

    const store = await expectConverged([a], central, { keptWhy: [] });
    expect(store.records.get(`versions:${VERSION.id}`)).toMatchObject({ rev: 2, body: edited });
  });

  it('K34: a lost answer followed by a second save of the record ends with the second save at the store and no kept copy', async () => {
    const central = fakeCentral();
    const a = await device(central, { plan: { loseAnswer: 2 } });
    await a.repository.saveVersion(titled(VERSION, 'First'));
    a.gate.downFrom = 3;
    await a.engine.run('lost');
    a.gate.downFrom = Infinity;
    await a.repository.saveVersion(titled(VERSION, 'Second'));

    await runUntilQuiet([a]);

    const store = await expectConverged([a], central, { keptWhy: [] });
    expect(store.records.get(`versions:${VERSION.id}`).body).toEqual(titled(VERSION, 'Second'));
  });

  it('K35: a lost answer followed by a revert ends with the revert at the store', async () => {
    const central = fakeCentral();
    const a = await device(central, { plan: { loseAnswer: 2 } });
    await a.repository.saveVersion(titled(VERSION, 'First'));
    a.gate.downFrom = 3;
    await a.engine.run('lost');
    a.gate.downFrom = Infinity;
    await a.repository.saveVersion(VERSION);

    await runUntilQuiet([a]);

    const store = await expectConverged([a], central, { keptWhy: [] });
    expect(store.records.get(`versions:${VERSION.id}`).body).toEqual(VERSION);
  });

  it('K36: a second tasting save while a merged answer is on its way keeps the other device churn', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await b.repository.saveBatch(churned(BATCH, 'B churn'));
    await b.engine.run('b');
    await a.repository.saveBatch(tasted(BATCH, 'First tasting'));
    const release = a.gate.holdNext(1); // the send: the pull comes first
    const running = a.engine.run('a');
    await vi.waitFor(() => expect(a.gate.log.length).toBe(2));
    await a.repository.saveBatch(tasted(BATCH, 'Second tasting'));
    release();
    await running;

    await runUntilQuiet([a, b]);

    for (const d of [a, b]) {
      const batch = await d.repository.getBatch(BATCH.id);
      expect(batch.churn.nextTimeNote).toBe('B churn');
      expect(batch.tasting.note).toBe('Second tasting');
    }
    await expectConverged([a, b], central, { keptWhy: [] });
  });
});

describe('the same change meeting the store twice or out of order (K38)', () => {
  it('K38: a send delivered twice after the other device wrote ends with nothing lost and nothing kept twice', async () => {
    const central = fakeCentral();
    const a = await device(central, { plan: { deliverTwiceAt: 2 } });
    const b = await device(central);
    await a.repository.saveVersion(titled(VERSION, 'From A'));
    await b.repository.saveVersion(titled(VERSION, 'From B'));
    const release = a.gate.holdNext(2); // A's pull after the send: B writes before it is answered
    const running = a.engine.run('a');
    await vi.waitFor(() => expect(a.gate.log.length).toBe(3));
    await b.engine.run('b'); // meets A's rev 2 with baseRev 1: B wins, A's body kept
    release();
    await running;
    await a.link.flush();

    await runUntilQuiet([a, b]);

    expect(a.link.redeliveries).toHaveLength(1);
    await expectConverged([a, b], central, { keptWhy: ['clash'] });
    expect((await a.repository.getVersion(VERSION.id)).sheetTitle).toBe('From B');
  });

  it('K38: two sends released out of order end with nothing lost and nothing kept twice', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await a.repository.saveBatch(churned(BATCH, 'A churn'));
    await b.repository.saveBatch(tasted(BATCH, 'B tasting'));
    // A's send is released after B's whole run: the store sees B's send first.
    const release = a.gate.holdNext(1);
    const running = a.engine.run('a');
    await vi.waitFor(() => expect(a.gate.log.length).toBe(2));
    await b.engine.run('b');
    release();
    await running;

    await runUntilQuiet([a, b]);

    for (const d of [a, b]) {
      const batch = await d.repository.getBatch(BATCH.id);
      expect(batch.churn.nextTimeNote).toBe('A churn');
      expect(batch.tasting.note).toBe('B tasting');
    }
    await expectConverged([a, b], central, { keptWhy: [] });
  });
});

describe('late edits and the restore of a version (CLASH-03, D-11, D-17)', () => {
  it('CLASH-03: an edit to a version with a batch on the other device is late on both', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await b.repository.saveBatch(newBatch('batch-from-b', VERSION.id));
    await b.engine.run('b');
    await a.repository.saveVersion(titled(VERSION, 'Late edit'));

    await runUntilQuiet([a, b]);

    for (const d of [a, b]) {
      expect(await d.repository.getVersion(VERSION.id)).toEqual(VERSION);
      expect(await lookAt(d)).toBe(1);
    }
    await expectConverged([a, b], central, { keptWhy: ['late-batch'] });
  });

  it('CLASH-03: the same late edit answered while A has a pen open on that version is held, told in heldRecipeIds, and after the pen closes with no save A has the store body as B has it', async () => {
    const central = fakeCentral();
    const pens = new Set([`versions:${VERSION.id}`]);
    const a = await device(central, { pens });
    const b = await device(central);
    // B records a batch on the version: it locks the version at the store without changing its rev.
    await b.repository.saveBatch(newBatch('batch-from-b', VERSION.id));
    await b.engine.run('b');
    await a.repository.saveVersion(titled(VERSION, 'Late edit'));

    expect((await a.engine.run('a')).end).toBe('ok');

    expect(a.engine.getState().applied.heldRecipeIds).toEqual([RECIPE.id]);
    expect(a.engine.getState().applied.revision).toBeGreaterThan(0);
    expect(await a.repository.getVersion(VERSION.id)).toEqual(titled(VERSION, 'Late edit'));

    pens.clear();
    await a.engine.applyHeld();
    expect(await a.repository.getVersion(VERSION.id)).toEqual(VERSION);
    expect(await a.repository.waitingCount()).toBe(0);

    await runUntilQuiet([a, b]);
    await expectConverged([a, b], central, { keptWhy: ['late-batch'] });
    expect(await lookAt(a)).toBe(1);
    expect(await lookAt(b)).toBe(1);
  });

  it.each([
    ['A edits the version first, B records a batch from the version as it was', 'edit-first'],
    ['B records a batch from the version as it was first, A edits the version', 'batch-first'],
  ])('D-11: a batch on B made from a version as it was and an edit to that version on A end with the version as B made it (%s)', async (_name, order) => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await a.repository.saveVersion(titled(VERSION, 'Edited on A'));
    await b.repository.saveBatch(newBatch('batch-from-b', VERSION.id));
    if (order === 'edit-first') {
      await a.engine.run('a');
      await b.engine.run('b');
    } else {
      await b.engine.run('b');
      await a.engine.run('a');
    }

    await runUntilQuiet([a, b]);

    for (const d of [a, b]) {
      expect(await d.repository.getVersion(VERSION.id)).toEqual(VERSION);
      expect(await d.repository.getBatch('batch-from-b')).toBeTruthy();
    }
    const store = await expectConverged([a, b], central);
    expect([...store.kept.values()].map((row) => row.body.sheetTitle)).toEqual(['Edited on A']);
  });

  it('D-17: two batches from two edits keep the first version', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await a.repository.saveVersion(titled(VERSION, 'First edit'));
    await a.repository.saveBatch(newBatch('batch-from-a', VERSION.id));
    await b.repository.saveVersion(titled(VERSION, 'Second edit'));
    await b.repository.saveBatch(newBatch('batch-from-b', VERSION.id));
    await a.engine.run('a');

    await runUntilQuiet([b, a]);

    for (const d of [a, b]) {
      expect((await d.repository.getVersion(VERSION.id)).sheetTitle).toBe('First edit');
      expect(await d.repository.getBatch('batch-from-a')).toBeTruthy();
      expect(await d.repository.getBatch('batch-from-b')).toBeTruthy();
    }
    const store = await expectConverged([a, b], central);
    expect([...store.kept.values()].map((row) => row.body.sheetTitle)).toEqual(['Second edit']);
  });
});

describe('a next version fixes the parent it was made from (D-11, D-12, D-17)', () => {
  const next = (parent, id) => ({
    ...structuredClone(parent),
    id,
    parentVersionId: parent.id,
    parentVersionLabel: parent.versionLabel,
    versionLabel: id,
    sheetCode: codeFromVersionId(id),
  });
  const EDIT = titled(VERSION, 'Edited on A');
  // A link that carries no madeFrom for a version: a device on the live build, or a Worker that does not read it.
  const liveBuild = (transport) => (path, init = {}) => {
    if (init.method !== 'POST') return transport(path, init);
    const sent = JSON.parse(init.body);
    for (const one of sent.changes) if (one.tbl === 'versions') delete one.madeFrom;
    return transport(path, { ...init, body: JSON.stringify(sent) });
  };
  const titles = (store) => [...store.kept.values()].map((row) => [row.why, row.id, row.body.sheetTitle]);
  const parentIs = async (devices, body) => {
    for (const d of devices) expect(await d.repository.getVersion(VERSION.id)).toEqual(body);
  };

  it.each([
    ['the edit reaches the store first', ['a', 'b']],
    ['guard: the next version reaches the store first', ['b', 'a']],
  ])('D-11: A saves over a version while B, not having checked, makes a next version of it: the version ends as B saw it on both and the edit is a kept copy (%s)', async (_name, order) => {
    const central = fakeCentral();
    const devices = { a: await device(central), b: await device(central) };
    await devices.a.repository.saveVersion(EDIT);
    await devices.b.repository.createVersion(next(VERSION, 'next-b'));
    for (const name of order) await devices[name].engine.run('first');

    await runUntilQuiet([devices.a, devices.b]);

    await parentIs([devices.a, devices.b], VERSION);
    expect(titles(await expectConverged([devices.a, devices.b], central))).toEqual([['late-child', VERSION.id, 'Edited on A']]);
    for (const d of [devices.a, devices.b]) expect((await d.repository.lookAtEntries())[0]).toMatchObject({ kind: 'late', lock: 'child', id: VERSION.id });
  });

  it('while the next version waits (its send cut off), B pulls the edit and the parent does not change; the next run settles it', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await a.repository.saveVersion(EDIT);
    await a.engine.run('a');
    await b.repository.createVersion(next(VERSION, 'next-b'));
    b.gate.downFrom = b.gate.count + 2; // the pull answers and the send does not
    expect((await b.engine.run('cut')).end).toBe('offline');
    await parentIs([b], VERSION);
    expect(await b.repository.waitingCount()).toBe(1);
    expect(b.engine.getState().held).toEqual([]);
    b.gate.downFrom = Infinity;

    await runUntilQuiet([b, a]);
    await parentIs([a, b], VERSION);
    expect(titles(await expectConverged([a, b], central))).toEqual([['late-child', VERSION.id, 'Edited on A']]);
  });

  it('a send whose reply was lost, repeated, restores once and keeps one copy', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central, { plan: { loseAnswer: 2 } });
    await a.repository.saveVersion(EDIT);
    await a.engine.run('a');
    await b.repository.createVersion(next(VERSION, 'next-b'));
    b.gate.downFrom = b.gate.count + 3; // the send arrives, its answer is lost and the link stays down
    expect((await b.engine.run('lost')).end).toBe('offline');
    await parentIs([b], VERSION);
    b.gate.downFrom = Infinity;

    await runUntilQuiet([b, a]);
    await parentIs([a, b], VERSION);
    expect(titles(await expectConverged([a, b], central))).toEqual([['late-child', VERSION.id, 'Edited on A']]);
    expect((await theStore(central)).records.get(`versions:${VERSION.id}`).rev).toBe(3);
  });

  it('a chain made offline (a next version, its next version, a batch on that): only the first parent is put back', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await a.repository.saveVersion(EDIT);
    await a.engine.run('a');
    const one = next(VERSION, 'next-one');
    const two = next(one, 'next-two');
    await b.repository.createVersion(one);
    await b.repository.createVersion(two);
    await b.repository.saveBatch(newBatch('batch-on-two', 'next-two'));

    await runUntilQuiet([b, a]);
    await parentIs([a, b], VERSION);
    const store = await expectConverged([a, b], central);
    expect(titles(store)).toEqual([['late-child', VERSION.id, 'Edited on A']]);
    for (const id of ['next-one', 'next-two']) expect(store.records.get(`versions:${id}`).rev).toBe(1);
  });

  it('guard: a parent B itself saved over and then gave a next version, all unsent, ends as B saved it, and A\'s edit is a clash copy', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    const mine = titled(VERSION, 'Edited on B');
    await a.repository.saveVersion(EDIT);
    await a.engine.run('a');
    await b.repository.saveVersion(mine);
    await b.repository.createVersion(next(mine, 'next-b'));

    await runUntilQuiet([b, a]);
    await parentIs([a, b], mine);
    expect(titles(await expectConverged([a, b], central))).toEqual([['clash', VERSION.id, 'Edited on A']]);
  });

  it.each([
    ['guard: the batch first', 'a', 'late-batch', 'Edited on B'],
    ['guard: the next version first', 'b', 'late-child', 'Edited on A'],
  ])('D-17: a batch on A and a next version on B, each from its own edit: the first to arrive fixes the version, one copy (%s)', async (_name, first, why, lost) => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    const mine = titled(VERSION, 'Edited on B');
    await a.repository.saveVersion(EDIT);
    await a.repository.saveBatch(newBatch('batch-a', VERSION.id));
    await b.repository.saveVersion(mine);
    await b.repository.createVersion(next(mine, 'next-b'));

    await runUntilQuiet(first === 'a' ? [a, b] : [b, a]);
    await parentIs([a, b], first === 'a' ? EDIT : mine);
    expect(titles(await expectConverged([a, b], central))).toEqual([[why, VERSION.id, lost]]);
  });

  it('D-17: A saves over the version and records a batch; B, not having checked, makes a next version of the old one: the version stands and the old one is a copy', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await a.repository.saveVersion(EDIT);
    await a.repository.saveBatch(newBatch('batch-a', VERSION.id));
    await a.engine.run('a');
    await b.repository.createVersion(next(VERSION, 'next-b'));

    await runUntilQuiet([b, a]);
    await parentIs([a, b], EDIT);
    expect(titles(await expectConverged([a, b], central))).toEqual([['late-child', VERSION.id, VERSION.sheetTitle]]);
  });

  it('a third device that saved over the edit it had pulled, sent after the restore, is late too', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    const c = await device(central);
    await a.repository.saveVersion(EDIT);
    await a.engine.run('a');
    await c.engine.run('c');
    await c.repository.saveVersion(titled(EDIT, 'Edited on C'));
    await b.repository.createVersion(next(VERSION, 'next-b'));

    await runUntilQuiet([b, c, a]);
    await parentIs([a, b, c], VERSION);
    expect(titles(await expectConverged([a, b, c], central)).map((row) => row[2]).sort()).toEqual(['Edited on A', 'Edited on C']);
  });

  // A recipe of B's own that the store does not hold.
  const rootOf = (template) => ({ ...structuredClone(template), id: 'own-0', recipeId: 'r-own', parentVersionId: null, parentVersionLabel: null, sheetCode: codeFromVersionId('own-0') });
  const OWN = { id: 'r-own', name: 'Own', description: '' };

  it('a parent the store holds, in a recipe that still waits here: the next version carries what it was made from', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    const root = rootOf(VERSION);
    await a.repository.createRecipeWithVersion({ recipe: OWN, version: root });
    await b.repository.createRecipeWithVersion({ recipe: { ...OWN, name: 'Named on B' }, version: root });
    await a.engine.run('a');
    // B's run ends between its pull, which gives the version a base and holds the recipe, and its send.
    const real = b.repository.markSent;
    b.repository.markSent = async () => {
      throw new Error('the page went away');
    };
    expect((await b.engine.run('stopped')).end).toBe('failed');
    b.repository.markSent = real;
    await a.repository.saveVersion(titled(root, 'Edited on A'));
    await a.engine.run('a');
    await b.repository.createVersion(next(root, 'own-next'));

    await runUntilQuiet([b, a]);
    for (const d of [a, b]) expect(await d.repository.getVersion('own-0')).toEqual(root);
    const late = titles(await expectConverged([a, b], central)).filter(([why]) => why === 'late-child');
    expect(late).toEqual([['late-child', 'own-0', 'Edited on A']]);
  });

  it.each([
    ['the second piece never arrives', {}, 3, false],
    ['guard: the second piece lands and its reply is lost', { loseAnswer: 3 }, 4, true],
  ])('a new recipe sent in two pieces, A pulling and saving over a version between them (%s): A has nothing set aside and every version ends as B made it', async (_name, plan, down, whole) => {
    const largest = seedRecipeGroups.flatMap((entry) => entry.versions).reduce((x, y) => (JSON.stringify(y).length > JSON.stringify(x).length ? y : x));
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central, { plan });
    const made = [rootOf(largest)];
    for (let index = 1; index < 14; index += 1) made.push(next(made[index - 1], `own-${index}`));
    await b.repository.createRecipeWithVersion({ recipe: OWN, version: made[0] });
    for (const version of made.slice(1)) await b.repository.createVersion(version);
    b.gate.downFrom = b.gate.count + down; // the pull, the first piece, then the link goes
    expect((await b.engine.run('cut')).end).toBe('offline');
    b.gate.downFrom = Infinity;

    await a.engine.run('a');
    const got = (await a.repository.listVersions()).filter((version) => version.recipeId === 'r-own').map((version) => version.id);
    expect(got.length === made.length).toBe(whole);
    expect((await snapshot(a.factory)).syncNotes).toEqual([]);
    const last = made[got.length - (whole ? 2 : 1)];
    expect(await a.repository.getVersion(last.id)).toEqual(last);
    await a.repository.saveVersion(titled(last, 'Edited on A'));
    await a.engine.run('a');

    await runUntilQuiet([b, a]);
    for (const version of made) expect(await a.repository.getVersion(version.id)).toEqual(version);
    expect(titles(await expectConverged([a, b], central))).toEqual([['late-child', last.id, 'Edited on A']]);
  });

  it('guard: a next version the store refuses for its Sheet code lets its parent go: the edit from A lands on B and the refused version stays there', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    const child = next(VERSION, 'next-b');
    await a.repository.createVersion({ ...next(VERSION, 'taken'), parentVersionId: null, parentVersionLabel: null, sheetCode: child.sheetCode });
    await a.repository.saveVersion(EDIT);
    await a.engine.run('a');
    await b.repository.createVersion(child);

    expect((await b.engine.run('b')).end).toBe('ok');

    await parentIs([a, b], EDIT);
    expect(await b.repository.getVersion('next-b')).toEqual(child);
    const { syncMeta, syncNotes } = await snapshot(b.factory);
    expect(syncMeta.filter((row) => row.incoming)).toEqual([]);
    expect(syncNotes.find((note) => note.kind === 'unsent')).toMatchObject({ id: 'next-b', reason: 'sheetcode' });
    expect((await theStore(central)).kept.size).toBe(0);
  });

  it('guard: D-12: a next version made offline on each device from one unchanged parent, both land with no copy and no entry', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await a.repository.createVersion(next(VERSION, 'next-a'));
    await b.repository.createVersion(next(VERSION, 'next-b'));
    await runUntilQuiet([a, b]);
    const store = await expectConverged([a, b], central, { keptWhy: [] });
    expect(store.records.get(`versions:${VERSION.id}`).rev).toBe(1);
    expect(await lookAt(a)).toBe(0);
  });

  it('guard: mixed builds: where the madeFrom is not sent or not read, the next version lands, nothing is refused or left waiting, and the parent is the edit, as today', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    const old = createSync({ repository: b.repository, client: createClient({ transport: liveBuild(central) }), sleep: async () => {}, locks: fakeLocks(), channel: fakeChannel() });
    await a.repository.saveVersion(EDIT);
    await a.engine.run('a');
    await b.repository.createVersion(next(VERSION, 'next-b'));
    expect((await old.run('old')).end).toBe('ok');
    old.dispose();

    await runUntilQuiet([b, a]);
    await parentIs([a, b], EDIT);
    await expectConverged([a, b], central, { keptWhy: [] });
    for (const d of [a, b]) expect(await d.repository.getVersion('next-b')).toBeTruthy();
  });
});

describe('pens and pulls (SYNC-06)', () => {
  it('SYNC-06: a pull while A has a pen open on the version holds it and lands after the pen closes', async () => {
    const central = fakeCentral();
    const pens = new Set([`versions:${VERSION.id}`]);
    const a = await device(central, { pens });
    const b = await device(central);
    await b.repository.saveVersion(titled(VERSION, 'From B'));
    await b.engine.run('b');

    await a.engine.run('a');
    expect(await a.repository.getVersion(VERSION.id)).toEqual(VERSION);
    expect(a.engine.getState().applied.heldRecipeIds).toEqual([RECIPE.id]);

    pens.clear();
    await a.engine.applyHeld();
    expect(await a.repository.getVersion(VERSION.id)).toEqual(titled(VERSION, 'From B'));
    await runUntilQuiet([a, b]);
    await expectConverged([a, b], central, { keptWhy: [] });
  });
});

describe('an import (SYNC-07)', () => {
  it('SYNC-07: an import on A reaches B and deletes nothing', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    const before = await theDevice(b);
    const imported = { id: 'imported-recipe', name: 'Imported', description: 'From a file' };
    const importedVersion = { ...structuredClone(VERSION), id: 'imported-v1', recipeId: imported.id, parentVersionId: null, sheetCode: codeFromVersionId('imported-v1') };
    await a.repository.importAll({
      recipes: [imported],
      versions: [importedVersion],
      batches: [],
      library: [],
      machines: [],
      styles: [],
      scales: [],
      problems: [],
    });

    await runUntilQuiet([a, b]);

    const after = await theDevice(b);
    for (const key of before.records.keys()) expect(after.records.has(key)).toBe(true);
    expect(await b.repository.getRecipe(imported.id)).toEqual(imported);
    expect(await b.repository.getVersion(importedVersion.id)).toEqual(importedVersion);
    await expectConverged([a, b], central, { keptWhy: [] });
  });

  it('261225-041: the answer to the send of an added record is lost, and the next run settles it', async () => {
    const central = fakeCentral();
    const a = await device(central, { plan: { loseAnswer: 2 } }); // the send, after the pull
    const imported = { id: 'imported-recipe', name: 'Imported', description: 'From a file' };
    const importedVersion = { ...structuredClone(VERSION), id: 'imported-v1', recipeId: imported.id, parentVersionId: null, sheetCode: codeFromVersionId('imported-v1') };
    const file = await a.repository.exportAll();
    await a.repository.importAll({ ...file, recipes: [...file.recipes, imported], versions: [...file.versions, importedVersion] });
    a.gate.downFrom = 3;
    expect((await a.engine.run('lost')).end).toBe('offline');
    a.gate.downFrom = Infinity;

    await runUntilQuiet([a]);

    const store = await expectConverged([a], central, { keptWhy: [] });
    expect(store.records.get('recipes:imported-recipe')).toMatchObject({ rev: 1, body: imported });
    expect((await snapshot(a.factory)).syncMeta.filter((row) => row.added)).toEqual([]);
  });
});

describe('a record B checks refuse (SYNC-08)', () => {
  it('SYNC-08: a version B checks refuse is set aside with a note, and lands on a later run once B scales let it pass', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    // A declares its own scale under the key `hardness`, which is a core scale on B: B refuses the version.
    const scale = { key: 'hardness', name: 'Hardness', low: 'soft', high: 'hard', kind: 'goldilocks', group: 'declared' };
    const declared = { ...structuredClone(VERSION), declaredAxes: [scale] };
    await a.repository.saveVersion(declared);
    await a.engine.run('a');

    expect((await b.engine.run('b')).end).toBe('ok');
    expect(await b.repository.getVersion(VERSION.id)).toEqual(VERSION);
    expect((await snapshot(b.factory)).syncNotes.map((note) => note.kind)).toEqual(['setAside']);
    expect(await lookAt(b)).toBe(1);

    // B's core scale `hardness` becomes a declared one and another takes its place as the fourth core scale.
    const scales = (await b.repository.listScales()).map((row) => (row.key === 'hardness' ? { ...row, group: 'declared' } : row));
    scales.push({ id: 'firmness', key: 'firmness', name: 'Firmness', low: 'soft', high: 'firm', kind: 'goldilocks', group: 'core', order: 7 });
    // Written straight to B's database: Import only adds, so no file changes the group of a stored row.
    await putRows(b.factory, 'scales', scales);
    expect((await b.engine.run('b')).end).toBe('ok');

    expect(await b.repository.getVersion(VERSION.id)).toEqual(declared);
    expect((await snapshot(b.factory)).syncNotes).toEqual([]);
    expect(await lookAt(b)).toBe(0);
    await runUntilQuiet([a, b]);
    await expectConverged([a, b], central, { keptWhy: [] });
  });
});

describe('failures mid-run (SIGN-04, K38)', () => {
  it('SIGN-04: a run-out sign-in ends the run with signedOut and nothing lost', async () => {
    const central = fakeCentral();
    const a = await device(central);
    await a.repository.saveVersion(titled(VERSION, 'Waiting'));
    a.gate.fail('signedOut');

    expect((await a.engine.run('a')).end).toBe('signedOut');
    expect(a.engine.getState()).toMatchObject({ signedOut: true, waiting: 1 });
    expect(await a.repository.getVersion(VERSION.id)).toEqual(titled(VERSION, 'Waiting'));

    await runUntilQuiet([a]);
    expect(a.engine.getState().signedOut).toBe(false);
    await expectConverged([a], central, { keptWhy: [] });
    expect((await theStore(central)).records.get(`versions:${VERSION.id}`).body).toEqual(titled(VERSION, 'Waiting'));
  });

  it('a 1102 page ends with failed after three tries and nothing lost', async () => {
    const central = fakeCentral();
    const a = await device(central);
    await a.repository.saveVersion(titled(VERSION, 'Waiting'));
    a.gate.fail('stopped', 3);

    expect((await a.engine.run('a')).end).toBe('failed');
    expect(a.sleeps).toEqual([1000, 3000]);
    expect(a.engine.getState()).toMatchObject({ failed: true, waiting: 1 });

    await runUntilQuiet([a]);
    await expectConverged([a], central, { keptWhy: [] });
  });

  it('a 426 mid-run ends tooOld with nothing lost and behind true', async () => {
    const central = fakeCentral();
    const a = await device(central);
    await a.repository.saveVersion(titled(VERSION, 'Waiting'));
    a.gate.fail('tooOld');

    expect((await a.engine.run('a')).end).toBe('tooOld');

    expect(a.engine.getState()).toMatchObject({ behind: true, waiting: 1 });
    expect(await a.repository.getVersion(VERSION.id)).toEqual(titled(VERSION, 'Waiting'));
    expect((await theStore(central)).records.get(`versions:${VERSION.id}`).body).toEqual(VERSION);
  });

  it('an updating answer mid-run ends updating with nothing lost; failed is true (Couldn\'t send with changes waiting, Couldn\'t check with none) and the next run that ends ok clears it', async () => {
    const central = fakeCentral();
    const a = await device(central);
    await a.repository.saveVersion(titled(VERSION, 'Waiting'));
    a.gate.fail('updating');

    expect((await a.engine.run('a')).end).toBe('updating');
    expect(a.engine.getState()).toMatchObject({ failed: true, waiting: 1 });
    expect(await a.repository.waitingCount()).toBe(1);

    await a.engine.run('b'); // the store answers: sent
    expect(a.engine.getState()).toMatchObject({ failed: false, waiting: 0 });
    await expectConverged([a], central, { keptWhy: [] });

    // With nothing waiting the same answer reads Couldn't check.
    a.gate.fail('updating');
    await a.engine.run('c');
    expect(a.engine.getState()).toMatchObject({ failed: true, waiting: 0 });
    await a.engine.run('d');
    expect(a.engine.getState().failed).toBe(false);
  });
});

describe('a device that joins later (K14)', () => {
  it('K14: a third device C that takes its first copy after a clash lists the kept copy after its first run', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    await a.repository.saveBatch(tasted(BATCH, 'A tasting'));
    await b.repository.saveBatch(tasted(BATCH, 'B tasting'));
    await runUntilQuiet([a, b]);
    expect(await lookAt(a)).toBe(1);

    const c = await device(central, { warm: false });
    expect(await lookAt(c)).toBe(0);
    expect((await c.engine.run('c')).end).toBe('ok');

    expect(await lookAt(c)).toBe(1);
    await expectConverged([a, b, c], central, { keptWhy: ['clash'] });
  });
});

describe('a send whose reply was lost, then a revert (A2)', () => {
  it('the three-step case: A sends an edit X and the answer is lost, A saves the version back to its base, B pulls X and saves Y, and A runs until nothing waits', async () => {
    const central = fakeCentral();
    const a = await device(central, { plan: { loseAnswer: 2 } });
    const b = await device(central);
    const posted = [];
    const original = a.client.postChanges;
    a.client.postChanges = (sent) => (posted.push(structuredClone(sent)), original(sent));
    const x = titled(VERSION, 'X');
    const y = titled(VERSION, 'Y');
    await a.repository.saveVersion(x);
    a.gate.downFrom = 3; // the answer of request 2 is lost and the link stays down for the tries after it
    expect((await a.engine.run('lost')).end).toBe('offline');
    a.gate.downFrom = Infinity;
    await a.repository.saveVersion(VERSION); // saved back to its base
    await b.engine.run('b'); // B pulls X
    expect((await b.repository.getVersion(VERSION.id)).sheetTitle).toBe('X');
    await b.repository.saveVersion(y);
    await b.engine.run('b2'); // Y at the store, rev 3

    posted.length = 0;
    expect(await a.engine.run('a1')).toEqual({ end: 'ok', newWork: true }); // X again under its first opKey; Y held
    expect(await a.engine.run('a2')).toEqual({ end: 'ok', newWork: false }); // the revert
    await runUntilQuiet([a, b]);

    expect(posted.map((send) => send.changes.map((change) => change.opKey)).slice(0, 1)[0]).toHaveLength(1);
    const keys = posted.flatMap((send) => send.changes.map((change) => JSON.parse(change.body).sheetTitle));
    expect(keys.slice(0, 2)).toEqual(['X', VERSION.sheetTitle]);
    const store = await expectConverged([a, b], central);
    expect(store.records.get(`versions:${VERSION.id}`).body).toEqual(VERSION);
    expect([...store.kept.values()].map((row) => row.body.sheetTitle)).toEqual(['Y']);
    expect(await lookAt(a)).toBe(1);
    expect(await lookAt(b)).toBe(1);
  });

  it('the three-step case: the two posts of X carry one opKey', async () => {
    const central = fakeCentral();
    const a = await device(central, { plan: { loseAnswer: 2 } });
    const b = await device(central);
    const posted = [];
    const original = a.client.postChanges;
    a.client.postChanges = (sent) => (posted.push(structuredClone(sent)), original(sent));
    await a.repository.saveVersion(titled(VERSION, 'X'));
    a.gate.downFrom = 3;
    await a.engine.run('lost');
    a.gate.downFrom = Infinity;
    await a.repository.saveVersion(VERSION);
    await b.engine.run('b');
    await b.repository.saveVersion(titled(VERSION, 'Y'));
    await b.engine.run('b2');

    await runUntilQuiet([a, b]);

    const ofX = posted.flatMap((send) => send.changes).filter((change) => JSON.parse(change.body).sheetTitle === 'X');
    expect(ofX.length).toBeGreaterThanOrEqual(2);
    expect(new Set(ofX.map((change) => change.opKey)).size).toBe(1);
    await expectConverged([a, b], central);
  });

  it('the merged-answer variant: B changes a batch churn, A tasting send is merged at the store and its answer lost, A saves the first tasting back, and both devices and the store end with B churn and the first tasting, nothing kept and nothing waiting', async () => {
    const central = fakeCentral();
    const a = await device(central, { plan: { loseAnswer: 2 } });
    const b = await device(central);
    await b.repository.saveBatch(churned(BATCH, 'B churn'));
    await b.engine.run('b');
    await a.repository.saveBatch(tasted(BATCH, 'A tasting'));
    a.gate.downFrom = 3;
    expect((await a.engine.run('lost')).end).toBe('offline');
    a.gate.downFrom = Infinity;
    await a.repository.saveBatch(BATCH); // the first tasting, back

    await runUntilQuiet([a, b]);

    for (const d of [a, b]) {
      const batch = await d.repository.getBatch(BATCH.id);
      expect(batch.churn.nextTimeNote).toBe('B churn');
      expect(batch.tasting).toEqual(BATCH.tasting);
    }
    await expectConverged([a, b], central, { keptWhy: [] });
  });
});

describe('a batch that changed under an amend pen (A25)', () => {
  // A's pen read the batch as it was; B's change then landed on A's device by a pull (no pen in A's set at that
  // moment), and the pen's amend is saved with the batch the pen read as `expected`.
  async function amendOverPulled(change, amend) {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    const read = await a.repository.getBatch(BATCH.id);
    await b.repository.saveBatch(change(BATCH));
    await b.engine.run('b');
    await a.engine.run('a'); // the pull lands B's batch on A
    expect((await a.repository.getBatch(BATCH.id)).id).toBe(BATCH.id);
    await a.repository.saveBatch(amend(read), { expected: read });
    await runUntilQuiet([a, b]);
    return { central, a, b };
  }

  it('the pen changed the other part: both parts stand on both devices with no entry', async () => {
    const { central, a, b } = await amendOverPulled(
      (batch) => churned(batch, 'B churn'),
      (batch) => tasted(batch, 'Pen tasting'),
    );

    for (const d of [a, b]) {
      const batch = await d.repository.getBatch(BATCH.id);
      expect(batch.churn.nextTimeNote).toBe('B churn');
      expect(batch.tasting.note).toBe('Pen tasting');
      expect(await lookAt(d)).toBe(0);
    }
    await expectConverged([a, b], central, { keptWhy: [] });
  });

  it('the pen changed the same part: the pen part stands on both devices and the other device body is a kept copy listed on both', async () => {
    const { central, a, b } = await amendOverPulled(
      (batch) => tasted(batch, 'B tasting'),
      (batch) => tasted(batch, 'Pen tasting'),
    );

    for (const d of [a, b]) {
      expect((await d.repository.getBatch(BATCH.id)).tasting.note).toBe('Pen tasting');
      expect(await lookAt(d)).toBe(1);
    }
    const store = await expectConverged([a, b], central, { keptWhy: ['clash'] });
    expect([...store.kept.values()][0].body.tasting.note).toBe('B tasting');
  });
});

describe('the stale Rename (F1)', () => {
  it('the stale Rename: B saves a new name and runs, A pulls it, A saves a Rename built from the recipe as it was before that pull, and both devices end with A Rename, B recipe a kept copy listed on both', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    const read = await a.repository.getRecipe(RECIPE.id); // the form's read, before the pull
    await b.repository.saveRecipe({ ...structuredClone(RECIPE), name: 'B name' });
    await b.engine.run('b');
    await a.engine.run('a'); // the pull lands B's recipe: no pen in A's set
    expect((await a.repository.getRecipe(RECIPE.id)).name).toBe('B name');
    const rename = { ...structuredClone(read), name: 'A new name' };
    await a.repository.saveRecipe(rename, { expected: read });

    expect((await a.engine.run('a2')).end).toBe('ok');
    expect(a.engine.getState().applied.keptRecipeIds).toEqual([RECIPE.id]);
    await runUntilQuiet([a, b]);

    for (const d of [a, b]) {
      expect(await d.repository.getRecipe(RECIPE.id)).toEqual(rename);
      expect(await lookAt(d)).toBe(1);
    }
    const store = await expectConverged([a, b], central, { keptWhy: ['clash'] });
    expect([...store.kept.values()][0].body.name).toBe('B name');
  });

  it('B changed the description and A the name: both devices end with both, and nothing is kept as a copy (17.1)', async () => {
    const central = fakeCentral();
    const a = await device(central);
    const b = await device(central);
    const read = await a.repository.getRecipe(RECIPE.id);
    await b.repository.saveRecipe(described(RECIPE, 'B description'));
    await b.engine.run('b');
    await a.engine.run('a');
    await a.repository.saveRecipe({ ...structuredClone(read), name: 'A new name' }, { expected: read });
    await runUntilQuiet([a, b]);
    for (const d of [a, b]) {
      expect(await d.repository.getRecipe(RECIPE.id)).toEqual({ ...described(RECIPE, 'B description'), name: 'A new name' });
      expect(await lookAt(d)).toBe(0);
    }
    await expectConverged([a, b], central, { keptWhy: [] });
  });
});

// Quick 261226-tio: B's change arrives while A's Rename is open, so it waits behind the form. A's Save lands it first;
// then the form closes and applyHeld runs, as the page does.
describe('a Rename saved while another device change waits behind the form', () => {
  const KEY = `recipes:${RECIPE.id}`;
  const THEIRS = { description: 'B description' };
  const MINE = { name: 'A name' };
  const BOTH = { ...structuredClone(RECIPE), ...MINE, ...THEIRS };

  // A's way to the store: it can go down, and it can lose the reply to a send the store has written.
  function linkTo(central) {
    const net = { lose: false, down: false };
    const gone = () => new TypeError('Failed to reach the store');
    const transport = async (path, init = {}) => {
      if (net.down) throw gone();
      const response = await central(path, init);
      if (net.lose && init.method === 'POST') {
        net.lose = false;
        net.down = true;
        throw gone();
      }
      return response;
    };
    return { net, transport };
  }

  // A Save of the recipe as the device has it now.
  async function renameOn(d, change, options = {}) {
    const read = await d.repository.getRecipe(RECIPE.id);
    await d.repository.saveRecipe({ ...read, ...change }, { expected: read, ...options });
  }

  async function bSaves(b, change) {
    await renameOn(b, change);
    expect((await b.engine.run('b')).end).toBe('ok');
  }

  // A has Rename open: it has read the recipe and holds its pen. B's change is then saved, sent and pulled by A.
  async function held(theirs = THEIRS) {
    const central = fakeCentral();
    const { net, transport } = linkTo(central);
    const a = await device(transport);
    const b = await device(central);
    const read = await a.repository.getRecipe(RECIPE.id);
    a.pens.add(KEY);
    await bSaves(b, theirs);
    await a.engine.run('a');
    expect(a.engine.getState().held).toHaveLength(1);
    const save = (change, options) => a.repository.saveRecipe({ ...read, ...change }, { expected: read, ...options });
    const close = async () => {
      a.pens.delete(KEY);
      await a.engine.applyHeld();
    };
    return { central, net, a, b, read, save, close };
  }

  async function loseNextReply({ a, net }) {
    net.lose = true;
    await a.engine.run('lost');
    net.down = false;
  }

  async function endsWith({ a, b, central }, recipe, keptWhy) {
    await runUntilQuiet([a, b]);
    for (const d of [a, b]) {
      expect(await d.repository.getRecipe(RECIPE.id)).toEqual(recipe);
      expect(await lookAt(d)).toBe(keptWhy.length);
    }
    return expectConverged([a, b], central, { keptWhy });
  }

  it('the other field: both devices have both, with no copy and nothing to look at', async () => {
    const h = await held();
    await h.save(MINE);
    await h.close();
    expect(h.a.engine.getState().held).toEqual([]);
    await endsWith(h, BOTH, []);
  });

  it('the same field: his stands and the other recipe is one copy, on both', async () => {
    const h = await held({ name: 'B name' });
    await h.save(MINE);
    await h.close();
    const store = await endsWith(h, { ...structuredClone(RECIPE), ...MINE }, ['clash']);
    expect([...store.kept.values()][0].body.name).toBe('B name');
  });

  for (const n of [1, 2, 3]) {
    for (const again of [false, true]) {
      it(`the other field, A cut off at its request ${n} after the Save${again ? ', with another Rename saved before the connection is back' : ''}`, async () => {
        const h = await held();
        await h.save(MINE);
        await h.close();
        h.a.gate.downFrom = h.a.gate.count + n;
        await h.a.engine.run('cut');
        h.a.gate.downFrom = Infinity;
        if (again) await renameOn(h.a, { name: 'A second name' });
        await endsWith(h, again ? { ...BOTH, name: 'A second name' } : BOTH, []);
      });
    }
  }

  it('the other field, the reply lost after the store wrote it: no copy', async () => {
    const h = await held();
    await h.save(MINE);
    await h.close();
    await loseNextReply(h);
    expect((await theStore(h.central)).records.get(KEY).body).toEqual(BOTH);
    await endsWith(h, BOTH, []);
  });

  it('the reply lost, then B changes the description again from the merged recipe: no copy', async () => {
    const h = await held();
    await h.save(MINE);
    await h.close();
    await loseNextReply(h);
    await h.b.engine.run('b');
    await bSaves(h.b, { description: 'B second' });
    await endsWith(h, { ...BOTH, description: 'B second' }, []);
  });

  it('a second change by B before the Save: its newest words stand, with no copy', async () => {
    const h = await held();
    await bSaves(h.b, { description: 'B second' });
    await h.a.engine.run('a');
    await h.save(MINE);
    await h.close();
    await endsWith(h, { ...BOTH, description: 'B second' }, []);
  });

  it('a second change by B after the Save and before its send: one copy that holds it', async () => {
    const h = await held();
    await h.save(MINE);
    await h.close();
    await bSaves(h.b, { description: 'B second' });
    const store = await endsWith(h, BOTH, ['clash']);
    expect([...store.kept.values()][0].body.description).toBe('B second');
  });

  // Two windows of A, both forms filled before B's change; the pen stays until the second has saved. The first saves a
  // name while the second is open, so its Save is given the recipe's key; the second then saves a description.
  it.each([
    ['is not sent', async () => {}],
    ['is answered', (h) => h.a.engine.run('x')],
    ['is sent and the reply lost', loseNextReply],
    [
      'is answered, and it saves another name offline',
      async (h) => {
        await h.a.engine.run('x');
        h.net.down = true;
        await renameOn(h.a, { name: 'Window 1 again' }, { openPens: [KEY] });
      },
    ],
  ])('two windows, the first Save %s: B description is in a copy on both devices', async (_name, then) => {
    const h = await held();
    await h.save({ name: 'Window 1' }, { openPens: [KEY] });
    await h.a.engine.applyHeld();
    await then(h);
    await h.save({ description: 'Window 2 words' });
    await h.close();
    h.net.down = false;
    await runUntilQuiet([h.a, h.b]);
    const store = await expectConverged([h.a, h.b], h.central);
    for (const d of [h.a, h.b]) {
      const copies = [...(await theDevice(d)).kept.values()].map((row) => row.body.description);
      expect(copies).toContain(THEIRS.description);
    }
    expect(store.records.get(KEY).body.description).toBe('Window 2 words');
  });

  it('refused by the store, then renamed again: both fields stand, with no copy', async () => {
    const h = await held();
    await h.save(MINE);
    await h.close();
    const [waiting] = await h.a.repository.waitingChanges();
    const sent = { tbl: waiting.tbl, id: waiting.id, opKey: 'refused', body: JSON.stringify(waiting.body) };
    await h.a.repository.applySent([sent], [{ opKey: 'refused', outcome: 'refused', reason: 'shape' }]);
    await renameOn(h.a, { name: 'A better name' });
    await endsWith(h, { ...BOTH, name: 'A better name' }, []);
  });
});

// One change the server cannot handle holds back only what is made from it, and nothing is lost or doubled around it.
describe('a send the store fails (bug-one-failing-send-holds-back-the-rest)', () => {
  const carries = (words) => (changes) => changes.some((change) => change.body.includes(words));
  const description = async (central, id = RECIPE.id) => (await theStore(central)).records.get(`recipes:${id}`).body.description;
  // A stuck device and another one. The stuck one has a changed recipe the server fails, and a version beside it, so
  // the run has something to get through.
  async function stuckDevice(failFor) {
    const central = fakeCentral();
    const a = await device(central, { plan: { failFor } });
    const b = await device(central);
    await a.repository.saveRecipe(described(RECIPE, 'BAD'));
    await a.repository.saveVersion(titled(VERSION, 'Beside'));
    return { central, a, b };
  }
  // Once a send has gone, the device's pulls find no connection: the run's closing pull.
  const cutPullAfterSend = (d) => {
    const { getChanges, postChanges } = d.client;
    d.client.postChanges = (send) => {
      d.client.getChanges = async () => ({ ok: false, kind: 'offline' });
      return postChanges(send);
    };
    return () => Object.assign(d.client, { getChanges, postChanges });
  };

  it('a change the store wrote and answered failed is not listed at the end, and both devices are equal with no copy', async () => {
    const { central, a, b } = await stuckDevice({ test: carries('BAD'), landed: true });

    expect((await a.engine.run('a')).end).toBe('ok');
    expect(await lookAt(a)).toBe(0);

    await runUntilQuiet([a, b]);
    await expectConverged([a, b], central, { keptWhy: [] });
    expect(await description(central)).toBe('BAD');
    expect(await lookAt(a)).toBe(0);
  });

  it('with the closing pull cut off and a second Save before the next run, the second Save stands with no copy', async () => {
    const { central, a, b } = await stuckDevice({ test: carries('BAD'), landed: true });
    const restore = cutPullAfterSend(a);
    expect((await a.engine.run('a')).end).toBe('offline');
    restore();
    await a.repository.saveRecipe(described(RECIPE, 'second'));

    await runUntilQuiet([a, b]);
    await expectConverged([a, b], central, { keptWhy: [] });
    expect(await description(central)).toBe('second');
  });

  it('with the other device changing the recipe between the write and the next pull, the second Save stands and theirs is one copy', async () => {
    const { central, a, b } = await stuckDevice({ test: carries('BAD'), landed: true });
    const restore = cutPullAfterSend(a);
    expect((await a.engine.run('a')).end).toBe('offline');
    restore();
    await b.engine.run('b');
    await b.repository.saveRecipe(described(RECIPE, 'theirs'));
    await b.engine.run('b');
    await a.repository.saveRecipe(described(RECIPE, 'second'));

    await runUntilQuiet([a, b]);
    const store = await expectConverged([a, b], central, { keptWhy: ['clash'] });
    expect(await description(central)).toBe('second');
    expect([...store.kept.values()][0].body.description).toBe('theirs');
  });

  it('a Save of another record and one of the failing record, both during the search, are kept and reach the store', async () => {
    const failFor = { test: carries('BAD') };
    const { central, a, b } = await stuckDevice(failFor);
    const { postChanges } = a.client;
    let posted = 0;
    a.client.postChanges = async (send) => {
      posted += 1;
      if (posted === 5) {
        await a.repository.saveVersion(titled(VERSION, 'During'));
        await a.repository.saveRecipe(described(RECIPE, 'corrected during'));
      }
      return postChanges(send);
    };

    expect(await a.engine.run('a')).toEqual({ end: 'ok', newWork: true });
    expect(await a.repository.getRecipe(RECIPE.id)).toEqual(described(RECIPE, 'corrected during'));

    await runUntilQuiet([a, b]);
    await expectConverged([a, b], central, { keptWhy: [] });
    expect(await description(central)).toBe('corrected during');
    expect((await theStore(central)).records.get(`versions:${VERSION.id}`).body.sheetTitle).toBe('During');
    expect(await lookAt(a)).toBe(0);
  });

  it('the other device changes the same recipe while this one is stuck: once mended, this Save stands and theirs is one copy', async () => {
    const failFor = { test: carries('BAD') };
    const { central, a, b } = await stuckDevice(failFor);
    await a.engine.run('a');
    expect(await lookAt(a)).toBe(1);
    await b.repository.saveRecipe(described(RECIPE, 'theirs'));
    await b.engine.run('b');
    await a.engine.run('a');

    failFor.test = () => false;
    await runUntilQuiet([a, b]);
    await expectConverged([a, b], central, { keptWhy: ['clash'] });
    expect(await description(central)).toBe('BAD');
  });
});
