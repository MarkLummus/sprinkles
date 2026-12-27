// @vitest-environment jsdom
//
// 261220-pyf (bug-sync-closed-window-pen-keeps-change-held): two windows of one device. Window 1 is a mounted
// provider; window 2 is stood for by the test, which holds the locks a window holds (its life lock and the lock of
// its empty pen) over Node's real lock manager. A change that window 2's pen holds is let in when window 2 goes,
// with no request made.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { act, useEffect } from 'react';
import { locks as nodeLocks } from 'node:worker_threads';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createRoot } from 'react-dom/client';
import { createRepository } from '../store/repository.js';
import { seedIfEmpty } from '../store/seed.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { createClient } from '../central/client.js';
import { runFirstCopy } from '../central/firstCopy.js';
import { createSync } from '../central/sync.js';
import { fakeCentral } from '../../tests/fake-central.js';
import { DeviceStateProvider } from './DeviceState.jsx';
import { useDeviceState } from './deviceStateContext.js';
import { penKey, registerOpenPen } from './openPens.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const standard = structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === 'standard-base'));
// standard-base-v2 has no batch and no child, so an edit to it is never late.
const VERSION = standard.versions[1];
const titled = (version, sheetTitle) => ({ ...structuredClone(version), sheetTitle });

let mounted = [];
let letGoList = [];

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  Object.defineProperty(globalThis.navigator, 'locks', { value: nodeLocks, configurable: true });
});

afterEach(async () => {
  for (const letGo of letGoList) letGo();
  letGoList = [];
  for (const { root, container } of mounted) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => root.unmount());
    container.remove();
  }
  mounted = [];
  delete globalThis.navigator.locks;
});

async function joinedDevice(central) {
  globalThis.indexedDB = new IDBFactory();
  const repository = createRepository();
  await seedIfEmpty(repository);
  const client = createClient({ transport: central, timeoutMs: 1000 });
  expect(await runFirstCopy({ repository, client, secureContext: false })).toEqual({ end: 'ready', offline: false });
  return { repository, client };
}

async function writingDevice(central) {
  const device = await joinedDevice(central);
  const engine = createSync({ repository: device.repository, client: device.client, sleep: async () => {}, locks: null, channel: null });
  return { ...device, engine };
}

const seen = { value: null };
function Probe() {
  const value = useDeviceState();
  useEffect(() => {
    seen.value = value;
  });
  return <p>probe</p>;
}

async function mountProvider({ repository, client }) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const entry = { root, container };
  mounted.push(entry);
  await act(async () => {
    root.render(
      <DeviceStateProvider repository={repository} client={client}>
        <Probe />
      </DeviceStateProvider>,
    );
  });
  return entry;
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

// What window 2 holds while it is open: its life lock and its empty pen's lock, both let go together when it closes.
// The pen's lock is requested first, so it is the first let go.
function windowTwo(versionId) {
  let letGo = () => {};
  const open = new Promise((resolve) => {
    letGo = resolve;
  });
  const requests = [
    nodeLocks.request(`sprinkles-pen:versions:${versionId}`, { mode: 'shared' }, () => open),
    nodeLocks.request('sprinkles-tab:window-2', { mode: 'exclusive' }, () => open),
  ];
  for (const request of requests) request.catch(() => {});
  letGoList.push(letGo);
  return async () => {
    letGo();
    await Promise.all(requests);
  };
}

const tabRequestsPending = async () => (await nodeLocks.query()).pending.filter((lock) => lock.name.startsWith('sprinkles-tab:'));
const tabLocksHeld = async () => (await nodeLocks.query()).held.filter((lock) => lock.name.startsWith('sprinkles-tab:') && lock.name !== 'sprinkles-tab:window-2');

// Window 1 and window 2 both have a pen on the record (two Rename forms), and the other device's edit is held. The
// pen of window 1 is its own, registered as a form of this window registers it.
async function heldByBoth() {
  const central = fakeCentral();
  const writer = await writingDevice(central);
  const { repository } = await joinedDevice(central);
  const requests = [];
  const client = createClient({
    transport: async (path, init) => {
      requests.push(`${init?.method ?? 'GET'} ${path}`);
      return central(path, init);
    },
    timeoutMs: 1000,
  });
  await writer.repository.saveVersion(titled(VERSION, 'From the other device'));
  expect((await writer.engine.run('writer')).end).toBe('ok');

  const closeWindowTwo = windowTwo(VERSION.id);
  const closeMyPen = registerOpenPen(penKey('versions', VERSION.id));
  letGoList.push(closeMyPen);
  await new Promise((resolve) => setTimeout(resolve, 20));
  await mountProvider({ repository, client });
  await settled(() => seen.value?.known === true);
  await act(async () => {
    await seen.value.run('test');
  });
  expect(await repository.getVersion(VERSION.id)).toEqual(VERSION);
  expect(seen.value.sync.held).toHaveLength(1);
  await pause(50);
  requests.length = 0;
  return { repository, requests, closeWindowTwo, closeMyPen };
}

const pause = (ms = 30) => act(async () => new Promise((resolve) => setTimeout(resolve, ms)));

async function stillHeld(repository) {
  await pause(60);
  expect(seen.value.sync.held).toHaveLength(1);
  expect(await repository.getVersion(VERSION.id)).toEqual(VERSION);
}

async function landed(repository, requests) {
  await settled(() => seen.value.sync.held.length === 0);
  expect(await repository.getVersion(VERSION.id)).toEqual(titled(VERSION, 'From the other device'));
  await pause();
  expect(requests).toEqual([]);
}

describe('bug-sync-both-windows-pen-keeps-change-held: two windows hold the record, and the change lands when neither does', () => {
  it('this window\'s pen closes first: still held; then window 2 goes: the change lands, with no request', async () => {
    const { repository, requests, closeWindowTwo, closeMyPen } = await heldByBoth();
    await act(async () => closeMyPen());
    await stillHeld(repository);

    await act(async () => closeWindowTwo());
    await landed(repository, requests);
  });

  it('window 2 goes first: still held; then this window\'s pen closes: the change lands', async () => {
    const { repository, requests, closeWindowTwo, closeMyPen } = await heldByBoth();
    await act(async () => closeWindowTwo());
    await stillHeld(repository);

    await act(async () => closeMyPen());
    await landed(repository, requests);
  });
});

describe('bug-sync-closed-window-pen-keeps-change-held: a window that goes lets the other window\'s held change in', () => {
  it('window 2\'s empty pen holds a change; when window 2\'s locks go, window 1 applies it with no request', async () => {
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

    const closeWindowTwo = windowTwo(VERSION.id);
    await new Promise((resolve) => setTimeout(resolve, 20));
    await mountProvider({ repository, client: watched });
    await settled(() => seen.value?.known === true);
    await act(async () => {
      await seen.value.run('test');
    });
    expect(await repository.getVersion(VERSION.id)).toEqual(VERSION);
    expect(seen.value.sync.held).toHaveLength(1);
    expect(seen.value.sync.held[0]).toMatchObject({ key: `versions:${VERSION.id}`, holder: { kind: 'pen' } });

    await act(async () => new Promise((resolve) => setTimeout(resolve, 50)));
    requests.length = 0;
    await act(async () => closeWindowTwo());
    await settled(() => seen.value.sync.held.length === 0);
    expect(seen.value.sync.held).toEqual([]);
    expect(await repository.getVersion(VERSION.id)).toEqual(titled(VERSION, 'From the other device'));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 30)));
    expect(requests).toEqual([]);
    void client;
  });

  it('unmounting window 1 while it waits leaves no sprinkles-tab: request pending and no tab lock of its own held', async () => {
    const central = fakeCentral();
    const writer = await writingDevice(central);
    const { repository, client } = await joinedDevice(central);
    await writer.repository.saveVersion(titled(VERSION, 'From the other device'));
    expect((await writer.engine.run('writer')).end).toBe('ok');

    const closeWindowTwo = windowTwo(VERSION.id);
    await new Promise((resolve) => setTimeout(resolve, 20));
    const entry = await mountProvider({ repository, client });
    await settled(() => seen.value?.known === true);
    await act(async () => {
      await seen.value.run('test');
    });
    expect(seen.value.sync.held).toHaveLength(1);
    // Window 1 waits on window 2's life lock, and holds its own.
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect((await tabRequestsPending()).length).toBeGreaterThan(0);

    await act(async () => entry.root.unmount());
    mounted = mounted.filter((item) => item !== entry);
    entry.container.remove();
    // Node's lock manager keeps an aborted request in query().pending until the lock it waited on is let go (a browser
    // drops it at once), so window 2 goes before the list is read; the aborted request never took the lock.
    await closeWindowTwo();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(await tabRequestsPending()).toEqual([]);
    expect(await tabLocksHeld()).toEqual([]);
  });
});
