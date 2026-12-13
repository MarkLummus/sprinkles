// @vitest-environment jsdom
//
// 16-17 (SYNC-01, SYNC-02, STORE-04; D-10, D-11, D-12, D-13): every way Getting your copy can end, in the
// Shell under FirstCopyProvider. A real IndexedDB (fake-indexeddb) and a client over the protocol-true fake
// central store (tests/fake-central.js), so no test makes a network call. The words are the boards':
// getting-your-copy.html (approved) and getting-your-copy-additions.html (approved as drawn, record
// "Copy additions look").
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { StrictMode, act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { Link, MemoryRouter, Routes, Route, useLocation } from 'react-router';

vi.mock('../store/repository.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, repository: { listDrafts: () => Promise.resolve([]) } };
});

// The kept-draft flush every Update press writes first answers as the test says.
const flushControl = vi.hoisted(() => ({ impl: async () => true }));
vi.mock('./useKeptDraft.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, flushAllKeptDrafts: (...args) => flushControl.impl(...args) };
});

import { createRepository } from '../store/repository.js';
import { seedIfEmpty } from '../store/seed.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { fakeCentral } from '../../tests/fake-central.js';
import { createClient } from '../central/client.js';
import { startNewBuildWatch } from '../offline/newBuild.js';
import { Shell } from './Shell.jsx';
import { FirstCopyProvider } from './FirstCopyPanel.jsx';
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

let mounted = [];
let stopWatch = () => {};
let fakeSW;

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  const calls = [];
  fakeSW = { calls, registerSW: (options) => (calls.push(options), vi.fn()) };
  stopWatch = startNewBuildWatch(fakeSW.registerSW, { doc: new EventTarget(), win: new EventTarget() });
  flushControl.impl = async () => true;
});

afterEach(async () => {
  for (const { root, container } of mounted) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => root.unmount());
    container.remove();
  }
  mounted = [];
  stopWatch();
  if (originalMatchMedia === undefined) delete window.matchMedia;
  else window.matchMedia = originalMatchMedia;
  originalMatchMedia = undefined;
});

// A device whose reference tables are seeded and whose record stores are empty, as main.jsx leaves it in a
// build with the central store (seedIfEmpty with records false).
async function emptyDevice() {
  const repository = createRepository();
  for (const name of ['machines', 'styles', 'scales', 'problems']) await repository.seedTableIfEmpty(name, SEED_CATALOG[name]);
  return repository;
}

// A device that holds recipes from before Phase 16: seeded as the old build seeded it, no sync state.
async function deviceWithRecipes() {
  const repository = createRepository();
  await seedIfEmpty(repository);
  return repository;
}

// A central store the test can swap: the connection going and coming back between two presses.
function switchable(initial) {
  const state = { central: initial };
  state.transport = (requestPath, init) => state.central(requestPath, init);
  return state;
}

const RUN_OPTIONS = { secureContext: false };

// Mounts the Shell with a provider, at an initial address, with /privacy and a way back as routed pages.
async function mountShell({
  initialWidth = 1366,
  entry = '/',
  repository,
  transport,
  joined = false,
  reload = vi.fn(),
  navigate = vi.fn(),
  openedAt = '/notebook?tab=1#top',
  runOptions = RUN_OPTIONS,
  limit = 10,
}) {
  installMatchMedia(initialWidth);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push({ container, root });
  const client = createClient({ transport, timeoutMs: 1000 });
  const where = { current: null };
  function Where() {
    where.current = useLocation();
    return null;
  }
  await act(async () => {
    root.render(
      <StrictMode>
        <FirstCopyProvider
          repository={repository}
          joined={joined}
          openedAt={openedAt}
          client={client}
          reload={reload}
          navigate={navigate}
          limit={limit}
          runOptions={runOptions}
        >
          <CatalogFixture>
            <MemoryRouter initialEntries={[entry]}>
              <Where />
              <Routes>
                <Route element={<Shell />}>
                  <Route path="/" element={<p>Home page</p>} />
                  <Route path="/notebook" element={<p>Notebook page</p>} />
                  <Route
                    path="/privacy"
                    element={
                      <p>
                        Privacy page <Link to="/">Back</Link>
                      </p>
                    }
                  />
                </Route>
              </Routes>
            </MemoryRouter>
          </CatalogFixture>
        </FirstCopyProvider>
      </StrictMode>,
    );
  });
  return { container, reload, navigate, where };
}

// Lets the run's promises and the store's transactions settle, until `until` holds.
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

const title = (container) => container.querySelector('h1.sc-h1')?.textContent;
const line = (container) => container.querySelector('.sc-body')?.textContent;
const count = (container) => container.querySelector('.sc-count')?.textContent ?? null;
const region = (container) => container.querySelector('.shell > p.visually-hidden[role="status"]');
const spokenOf = (container) => [...region(container).querySelectorAll(':scope > span')].map((span) => span.textContent);
const actionsOf = (container) => [...container.querySelectorAll('.sc-panel .sc-acts > *')].map((node) => node.textContent);
const buttonNamed = (container, name) => [...container.querySelectorAll('button')].find((button) => button.textContent === name);
const policyLink = (container) => container.querySelector('.sc-panel a[href="/privacy"]');
const press = (container, name) => act(async () => buttonNamed(container, name).click());
const reached = (container, name) => settled(() => title(container) === name);
const snapshot = async (repository) => ({ all: await repository.exportAll(), sync: await repository.deviceSyncState() });

const COULDNT_FINISH = 'Nothing was changed on this device. Check the connection, then try again.';
const NO_CONNECTION = 'Sprinkles needs a connection once, to get your copy. Nothing was changed on this device.';

describe('No connection: a device whose first request does not get through (D-12)', () => {
  it('a fresh device with the connection down shows No connection with its line, Try again and the policy link, every store as before', async () => {
    const repository = await emptyDevice();
    const before = await snapshot(repository);
    const central = fakeCentral({ offline: true });
    const { container } = await mountShell({ repository, transport: central });
    await reached(container, 'No connection');

    expect(line(container)).toBe(NO_CONNECTION);
    expect(actionsOf(container)).toEqual(['Try again', 'Privacy and network policy']);
    expect(policyLink(container).getAttribute('href')).toBe('/privacy');
    expect(count(container)).toBeNull();
    expect(await snapshot(repository)).toEqual(before);
    expect(before.sync).toBeNull();
  });

  it('a device that already holds recipes from before Phase 16 shows No connection and its stores deep-equal before and after', async () => {
    const repository = await deviceWithRecipes();
    const before = await snapshot(repository);
    expect(before.all.recipes.length).toBeGreaterThan(0);
    const { container } = await mountShell({ repository, transport: fakeCentral({ offline: true }) });
    await reached(container, 'No connection');

    expect(line(container)).toBe(NO_CONNECTION);
    expect(await snapshot(repository)).toEqual(before);
  });

  it('Try again with the connection back shows Working, then Ready, and the copy is stored once', async () => {
    const repository = await emptyDevice();
    const live = switchable(fakeCentral({ offline: true }));
    const { container } = await mountShell({ repository, transport: live.transport });
    await reached(container, 'No connection');

    live.central = fakeCentral();
    await press(container, 'Try again');
    await reached(container, 'Ready');
    expect((await repository.listRecipes()).length).toBe(8);
    expect((await repository.exportAll()).versions.length).toBe(19);
    expect(live.central.requests.filter((request) => request.path.startsWith('/api/copy'))).toHaveLength(4);
  });
});

describe("Couldn't finish: a copy that began and stopped (D-12, T-16-35)", () => {
  it('a failure on page 2 (four pages of 10 for 39 records) shows Couldn\'t finish with every store as before', async () => {
    const repository = await emptyDevice();
    const before = await snapshot(repository);
    const central = fakeCentral({ failOnPage: 2 });
    const { container } = await mountShell({ repository, transport: central });
    await reached(container, "Couldn't finish");

    expect(central.requests.filter((request) => request.path.startsWith('/api/copy'))).toHaveLength(2);
    expect(line(container)).toBe(COULDNT_FINISH);
    expect(actionsOf(container)).toEqual(['Try again', 'Privacy and network policy']);
    expect(await snapshot(repository)).toEqual(before);
  });

  it('Try again with the connection now down shows No connection, and with it back shows Ready', async () => {
    const repository = await emptyDevice();
    const before = await snapshot(repository);
    const live = switchable(fakeCentral({ failOnPage: 2 }));
    const { container } = await mountShell({ repository, transport: live.transport });
    await reached(container, "Couldn't finish");

    live.central = fakeCentral({ offline: true });
    await press(container, 'Try again');
    await reached(container, 'No connection');
    expect(await snapshot(repository)).toEqual(before);

    live.central = fakeCentral();
    await press(container, 'Try again');
    await reached(container, 'Ready');
    expect((await repository.listRecipes()).length).toBe(8);
  });

  it('a server that answers and cannot serve (a 500 on the first request) is Couldn\'t finish, not No connection', async () => {
    const repository = await emptyDevice();
    const { container } = await mountShell({ repository, transport: fakeCentral({ database: 'throws' }) });
    await reached(container, "Couldn't finish");
    expect(line(container)).toBe(COULDNT_FINISH);
  });
});

describe('Back from the policy page never starts a copy (review round 2 A49, T-16-49)', () => {
  const copyRequests = (central) => central.requests.filter((request) => request.path.startsWith('/api/copy')).length;

  it("after Couldn't finish, Back shows Couldn't finish and the copy was asked for once", async () => {
    const repository = await emptyDevice();
    const central = fakeCentral({ failOnPage: 2 });
    const { container } = await mountShell({ repository, transport: central });
    await reached(container, "Couldn't finish");
    const asked = copyRequests(central);

    await act(async () => policyLink(container).click());
    expect(container.textContent).toContain('Privacy page');
    await act(async () => [...container.querySelectorAll('a')].find((link) => link.textContent === 'Back').click());
    expect(title(container)).toBe("Couldn't finish");
    expect(copyRequests(central)).toBe(asked);
  });

  it('after Ready, Back shows Ready and the copy was asked for once', async () => {
    const repository = await emptyDevice();
    const central = fakeCentral();
    const gate = { held: true };
    const held = async (requestPath, init) => {
      while (gate.held) {
        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => setTimeout(resolve, 2));
      }
      return central(requestPath, init);
    };
    const { container } = await mountShell({ repository, transport: held });
    // Working has the policy link; the copy ends while the policy page is open.
    await act(async () => policyLink(container).click());
    expect(container.textContent).toContain('Privacy page');
    gate.held = false;
    await settled(() => copyRequests(central) === 4);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 60)));

    await act(async () => [...container.querySelectorAll('a')].find((link) => link.textContent === 'Back').click());
    expect(title(container)).toBe('Ready');
    expect(copyRequests(central)).toBe(4);
  });

  it('after No connection, Back shows No connection and the copy was asked for once', async () => {
    const repository = await emptyDevice();
    const central = fakeCentral({ offline: true });
    const { container } = await mountShell({ repository, transport: central });
    await reached(container, 'No connection');
    const asked = copyRequests(central);

    await act(async () => policyLink(container).click());
    await act(async () => [...container.querySelectorAll('a')].find((link) => link.textContent === 'Back').click());
    expect(title(container)).toBe('No connection');
    expect(copyRequests(central)).toBe(asked);
  });
});

describe('Ready says what is true about the connection (D-10)', () => {
  it("with no worker kept for use without a connection, Ready is \"Ready\", \"Your copy is on this device.\" and Start, and the offline sentence is nowhere", async () => {
    const repository = await emptyDevice();
    const { container } = await mountShell({ repository, transport: fakeCentral(), runOptions: { secureContext: false } });
    await reached(container, 'Ready');

    expect(line(container)).toBe('Your copy is on this device.');
    expect(actionsOf(container)).toEqual(['Start']);
    expect(container.textContent).not.toContain('now works without a connection');
    expect(spokenOf(container)).toEqual(['Ready.']);
  });

  it('with an active worker and a secure context, Ready is as drawn and says so aloud', async () => {
    const repository = await emptyDevice();
    const { container } = await mountShell({
      repository,
      transport: fakeCentral(),
      runOptions: { secureContext: true, serviceWorkerReady: () => Promise.resolve({ active: {} }) },
    });
    await reached(container, 'Ready');

    expect(line(container)).toBe('Your copy is on this device. Sprinkles now works without a connection.');
    expect(spokenOf(container)).toEqual(['Ready. Sprinkles now works without a connection.']);
  });

  it('with a worker that never becomes active the wait ends and Ready leaves the sentence out', async () => {
    const repository = await emptyDevice();
    const { container } = await mountShell({
      repository,
      transport: fakeCentral(),
      runOptions: { secureContext: true, serviceWorkerReady: () => new Promise(() => {}), serviceWorkerWaitMs: 20 },
    });
    await reached(container, 'Ready');
    expect(container.textContent).not.toContain('now works without a connection');
  });
});

describe('the title takes focus and the region says each state once (decision 30, review K56)', () => {
  it('the title has focus on arrival and on each change of state', async () => {
    const repository = await emptyDevice();
    const live = switchable(fakeCentral({ offline: true }));
    const { container } = await mountShell({ repository, transport: live.transport });
    await reached(container, 'No connection');
    expect(document.activeElement).toBe(container.querySelector('h1.sc-h1'));

    live.central = fakeCentral();
    // Move focus off the title, as pressing a button would leave it on the button.
    buttonNamed(container, 'Try again').focus();
    await press(container, 'Try again');
    await reached(container, 'Ready');
    expect(document.activeElement).toBe(container.querySelector('h1.sc-h1'));
  });

  it('the title has focus on arrival while Working', async () => {
    const repository = await emptyDevice();
    const stall = fakeCentral({ stall: true });
    const { container } = await mountShell({ repository, transport: stall });
    expect(title(container)).toBe('Getting your copy');
    expect(document.activeElement).toBe(container.querySelector('h1.sc-h1'));
  });

  it('the region reads "Getting your copy.", then "Couldn\'t finish.", then "No connection." one at a time', async () => {
    const repository = await emptyDevice();
    const live = switchable(fakeCentral({ failOnPage: 2 }));
    const gate = { held: true };
    const wrapped = async (requestPath, init) => {
      while (gate.held) {
        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => setTimeout(resolve, 2));
      }
      return live.transport(requestPath, init);
    };
    const { container } = await mountShell({ repository, transport: wrapped });
    expect(spokenOf(container)).toEqual(['Getting your copy.']);

    gate.held = false;
    await reached(container, "Couldn't finish");
    expect(spokenOf(container)).toEqual(["Couldn't finish."]);

    live.central = fakeCentral({ offline: true });
    await press(container, 'Try again');
    await reached(container, 'No connection');
    expect(spokenOf(container)).toEqual(['No connection.']);
  });
});
