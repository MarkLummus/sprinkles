// The sync engine (plan 17-08): one run on one device against the fake central store, in fake-indexeddb. Every
// engine here gets its own injected locks and its own channel, because Node has a real navigator.locks and a
// process-wide BroadcastChannel that would otherwise be shared by every "device" of a test (Bishop's note on
// lines 23, 143 and 209); a `locks: null` passed in is never defaulted back.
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
const [B1, B2] = coconut.batches;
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

// Every store of the database, read raw.
function snapshot() {
  const STORES = ['recipes', 'versions', 'batches', 'syncMeta', 'syncState', 'kept', 'syncNotes', 'drafts'];
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME);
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

// One device: its own database, joined to the fake by the first copy, a client over the fake wrapped in chaos, and
// an engine with its own lock and channel. `options` reaches createSync as given (locks: null is the lease path).
async function device(central, { plan = {}, now = () => 1_000_000, sleep, ...options } = {}) {
  globalThis.indexedDB = new IDBFactory();
  const repository = createRepository();
  await seedIfEmpty(repository);
  const transport = chaos(central, plan);
  const client = createClient({ transport });
  const joined = await runFirstCopy({ repository, client, secureContext: false });
  expect(joined).toEqual({ end: 'ready', offline: false });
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
  await vi.waitFor(() => expect(engine.getState().waiting).toBeGreaterThanOrEqual(0));
  return { repository, client, engine, transport, channel, sleeps };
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
