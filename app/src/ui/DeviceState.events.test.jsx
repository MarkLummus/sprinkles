// @vitest-environment jsdom
//
// 17-13 (SYNC-03, SYNC-04, SYNC-05; D-13, decision 7): the events that start a run on a joined device, and no
// others. Real IndexedDB (fake-indexeddb), one fake central store, the provider's own engine, no press.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { act, useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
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

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

afterEach(async () => {
  for (const { root, container } of mounted) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => root.unmount());
    container.remove();
  }
  mounted = [];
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

// A transport over the fake that keeps every request it is given, as 'GET /path' or 'POST /path'.
function watched(central) {
  const requests = [];
  const transport = async (path, init) => {
    requests.push(`${init?.method ?? 'GET'} ${path}`);
    return central(path, init);
  };
  return { requests, client: createClient({ transport, timeoutMs: 1000 }) };
}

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

async function mountProvider({ repository, client, sleep = async () => {} }) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push({ root, container });
  await act(async () => {
    root.render(
      <DeviceStateProvider repository={repository} client={client} sleep={sleep}>
        <Probe />
      </DeviceStateProvider>,
    );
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
