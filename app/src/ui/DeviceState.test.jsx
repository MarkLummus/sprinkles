// @vitest-environment jsdom
//
// 17-09 (SYNC-05, SYNC-06, K48, K50, A25, X38, C44, N24): the device state's provider makes one sync engine per
// mount and carries its state and a run; a pen that closes lets its held change in. Real IndexedDB (fake-indexeddb),
// one fake central store, two devices (the provider's and a second one that writes), no network call.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { StrictMode, act, useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';

const engines = vi.hoisted(() => ({ made: [] }));
vi.mock('../central/sync.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    createSync: (...args) => {
      const engine = actual.createSync(...args);
      engine.dispose = vi.fn(engine.dispose);
      engines.made.push(engine);
      return engine;
    },
  };
});

import { createRepository } from '../store/repository.js';
import { seedIfEmpty } from '../store/seed.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { createClient } from '../central/client.js';
import { runFirstCopy } from '../central/firstCopy.js';
import { createSync } from '../central/sync.js';
import { fakeCentral } from '../../tests/fake-central.js';
import { DeviceStateProvider } from './DeviceState.jsx';
import { useDeviceState } from './deviceStateContext.js';
import { registerOpenPen } from './openPens.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const standard = structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === 'standard-base'));
// standard-base-v2 has no batch and no child, so an edit to it is never late.
const VERSION = standard.versions[1];
const RECIPE = standard.recipe;
const titled = (version, sheetTitle) => ({ ...structuredClone(version), sheetTitle });

let mounted = [];
let closers = [];

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  engines.made.length = 0;
});

afterEach(async () => {
  for (const close of closers) close();
  closers = [];
  for (const { root, container } of mounted) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => root.unmount());
    container.remove();
  }
  mounted = [];
});

const pen = (versionId) => {
  const close = registerOpenPen(`versions:${versionId}`);
  closers.push(close);
  return close;
};

// A joined device over its own database: seeded, then the whole first copy taken from the central store.
async function joinedDevice(central) {
  globalThis.indexedDB = new IDBFactory();
  const repository = createRepository();
  await seedIfEmpty(repository);
  const client = createClient({ transport: central, timeoutMs: 1000 });
  expect(await runFirstCopy({ repository, client, secureContext: false })).toEqual({ end: 'ready', offline: false });
  return { repository, client };
}

// A second device that writes: it saves, runs its own engine, and the central store holds the change.
async function writingDevice(central) {
  const device = await joinedDevice(central);
  const engine = createSync({
    repository: device.repository,
    client: device.client,
    sleep: async () => {},
    locks: null,
    channel: null,
  });
  return { ...device, engine };
}

// Renders the device state's value as the test reads it.
const seen = { value: null };
function Probe() {
  const value = useDeviceState();
  useEffect(() => {
    seen.value = value;
  });
  return <p>probe</p>;
}

async function mountProvider({ repository, client, strict = false }) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push({ root, container });
  const tree = (
    <DeviceStateProvider repository={repository} client={client}>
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

// Plan 17-13 moved the tests below that read what waits at open: the provider's open run sends what waits, so such a
// test takes the sync lease for another owner first. jsdom has no navigator.locks, so the engine takes the lease
// row, finds it held and ends the open run busy at once (no request, no flag set, no further run). A test that then
// wants a run of its own releases the lease first.
const OTHER_TAB = 'another tab';
const holdSyncLease = async (repository) => expect(await repository.takeSyncLease(OTHER_TAB, Date.now(), 60000)).toBe(true);

describe('a joined device\'s provider runs one sync through the engine and the hook reads its state', () => {
  it('a run asked through the device state sends the one saved edit: waiting goes 1 to 0 and lastSentAt is set', async () => {
    const central = fakeCentral();
    const { repository, client } = await joinedDevice(central);
    await repository.saveVersion(titled(VERSION, 'Saved while joined'));
    await holdSyncLease(repository); // plan 17-13 moved this test: the open run ends busy, so the change still waits
    await mountProvider({ repository, client });
    await settled(() => seen.value?.known === true);
    expect(seen.value.waiting).toBe(1);
    expect(seen.value.sync.lastSentAt).toBeNull();
    expect(typeof seen.value.run).toBe('function');

    await repository.releaseSyncLease(OTHER_TAB); // plan 17-13 moved this test: the run asked for below is meant to go through
    await act(async () => {
      await seen.value.run('test');
    });
    await settled(() => seen.value.sync.waiting === 0 && seen.value.sync.lastSentAt !== null);
    expect(seen.value.waiting).toBe(0);
    expect(seen.value.behind).toBe(false);
  });

  it('with no provider the value answers sync null and run null beside behind false, waiting 0 and known false', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted.push({ root, container });
    await act(async () => {
      root.render(<Probe />);
    });
    expect(seen.value).toEqual({ behind: false, waiting: 0, known: false, sync: null, run: null });
  });

  it('known turns true once the engine has read the device, and the waiting count is the engine\'s', async () => {
    const central = fakeCentral();
    const { repository, client } = await joinedDevice(central);
    await holdSyncLease(repository); // plan 17-13 moved this test: the open run would send the Save made below
    await mountProvider({ repository, client });
    await settled(() => seen.value?.known === true);
    expect(seen.value.waiting).toBe(seen.value.sync.waiting);

    await act(async () => {
      await repository.saveVersion(titled(VERSION, 'A later Save'));
    });
    await settled(() => seen.value.waiting === 1);
    expect(seen.value.sync.waiting).toBe(1);
  });

  it('a newer data version at the store makes the device behind, as the open-time check says', async () => {
    const central = fakeCentral();
    const { repository } = await joinedDevice(central);
    const ahead = fakeCentral({ dataVersion: 1e6 });
    await mountProvider({ repository, client: createClient({ transport: ahead, timeoutMs: 1000 }) });
    await settled(() => seen.value?.known === true);
    expect(seen.value.behind).toBe(true);
  });
});

describe('the engine of a mount', () => {
  it('one engine is made for a mount, also under StrictMode, and it is not disposed', async () => {
    const central = fakeCentral();
    const { repository, client } = await joinedDevice(central);
    await mountProvider({ repository, client, strict: true });
    await settled(() => seen.value?.known === true);
    expect(engines.made.length).toBe(1);
    expect(engines.made[0].dispose).not.toHaveBeenCalled();
  });

  it('unmounting the provider calls engine.dispose once (X38)', async () => {
    const central = fakeCentral();
    const { repository, client } = await joinedDevice(central);
    const { root } = await mountProvider({ repository, client });
    await settled(() => seen.value?.known === true);
    const [engine] = engines.made;
    expect(engine.dispose).not.toHaveBeenCalled();
    await act(async () => root.unmount());
    mounted = mounted.filter((entry) => entry.root !== root);
    await act(async () => {
      await Promise.resolve();
    });
    expect(engine.dispose).toHaveBeenCalledTimes(1);
  });

  it('under StrictMode the simulated unmount does not dispose the engine the mount keeps', async () => {
    const central = fakeCentral();
    const { repository, client } = await joinedDevice(central);
    await mountProvider({ repository, client, strict: true });
    await settled(() => seen.value?.known === true);
    await act(async () => {
      await Promise.resolve();
    });
    const live = engines.made.filter((engine) => engine.dispose.mock.calls.length === 0);
    expect(live.length).toBe(1);
  });
});

describe('a held change shown once its pen closes (SYNC-06, K48)', () => {
  it('a run while version v is registered holds the newer v; unregistering v applies it with no request and the applied revision rises', async () => {
    const central = fakeCentral();
    const writer = await writingDevice(central);
    const { repository, client } = await joinedDevice(central);
    const requests = [];
    const watched = createClient({
      transport: async (path, init) => {
        requests.push(`${init?.method ?? 'GET'} ${path}`);
        return central(path, init);
      },
      timeoutMs: 1000,
    });
    await writer.repository.saveVersion(titled(VERSION, 'From the other device'));
    expect((await writer.engine.run('writer')).end).toBe('ok');

    // Plan 17-13 moved this test: the pen is registered before the provider mounts, so the open run holds the newer
    // version too; the run the test asks for after it pulls nothing more.
    const close = pen(VERSION.id);
    await mountProvider({ repository, client: watched });
    await settled(() => seen.value?.known === true);
    await act(async () => {
      await seen.value.run('test');
    });
    expect(await repository.getVersion(VERSION.id)).toEqual(VERSION);
    expect(seen.value.sync.applied.heldRecipeIds).toEqual([RECIPE.id]);
    const revisionBefore = seen.value.sync.applied.revision;
    const changeSignals = [];
    const stop = repository.subscribeStoreChange(() => changeSignals.push('change'));

    requests.length = 0; // plan 17-13 moved this line: the list is read after the test's own run, not the open run's
    await act(async () => close());
    await settled(() => seen.value.sync.applied.revision > revisionBefore);
    stop();
    expect(await repository.getVersion(VERSION.id)).toEqual(titled(VERSION, 'From the other device'));
    expect(requests).toEqual([]);
    expect(changeSignals.length).toBeGreaterThan(0);
    void client;
  });

  it("a pen opened after the guard's read: a pen registered as applyPulled begins holds the pulled version, which lands when the pen closes (A25)", async () => {
    const central = fakeCentral();
    const writer = await writingDevice(central);
    const { repository, client } = await joinedDevice(central);
    await writer.repository.saveVersion(titled(VERSION, 'From the other device'));
    expect((await writer.engine.run('writer')).end).toBe('ok');

    // The engine has read every tab's pens by the time it calls applyPulled; a pen registered as the call begins is
    // seen only by the repository's own read of this tab's pens, at the record's decision.
    const applyPulled = repository.applyPulled;
    let close = null;
    repository.applyPulled = (...args) => {
      // The first call may carry an empty page; the pen opens as the call that carries the version begins.
      if (args[0]?.items?.length > 0) close ??= pen(VERSION.id);
      return applyPulled(...args);
    };
    await mountProvider({ repository, client });
    await settled(() => seen.value?.known === true);
    await act(async () => {
      await seen.value.run('test');
    });
    expect(close).not.toBeNull();
    expect(await repository.getVersion(VERSION.id)).toEqual(VERSION);
    expect(seen.value.sync.applied.heldRecipeIds).toEqual([RECIPE.id]);

    const revisionBefore = seen.value.sync.applied.revision;
    repository.applyPulled = applyPulled;
    await act(async () => close());
    await settled(() => seen.value.sync.applied.revision > revisionBefore);
    expect(await repository.getVersion(VERSION.id)).toEqual(titled(VERSION, 'From the other device'));
  });
});
