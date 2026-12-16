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

// Watches the region for the spans added to it, as a screen reader hears them.
function watchRegion(container) {
  const added = [];
  const collect = (records) => added.push(...records.flatMap((record) => [...record.addedNodes]));
  const observer = new MutationObserver(collect);
  observer.observe(region(container), { childList: true, subtree: true });
  return {
    heard() {
      collect(observer.takeRecords());
      return added.filter((node) => node.nodeName === 'SPAN').map((node) => node.textContent);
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
