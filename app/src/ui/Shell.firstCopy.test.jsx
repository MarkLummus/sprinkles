// @vitest-environment jsdom
//
// 16-17 (SYNC-01, SYNC-02, STORE-04; D-10, D-11, D-12, D-13): every way Getting your copy can end, in the
// Shell under FirstCopyProvider. A real IndexedDB (fake-indexeddb) and a client over the protocol-true fake
// central store (tests/fake-central.js), so no test makes a network call. The words are the boards':
// getting-your-copy.html (approved) and getting-your-copy-additions.html (approved as drawn, record
// "Copy additions look").
// 261214-dy4: a device that has its copy takes the signin marker off its address too (audit claim 5).
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { StrictMode, act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { Link, MemoryRouter, Routes, Route, useLocation, useNavigationType } from 'react-router';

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
import { DATA_VERSION } from '../domain/dataVersion.js';
import { Shell, UPDATE_REFUSED_STATUS } from './Shell.jsx';
import { FirstCopyProvider } from './FirstCopyPanel.jsx';
import { PrivacyPage } from './PrivacyPage.jsx';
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
  realPolicy = false,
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
    where.type = useNavigationType();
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
                      realPolicy ? (
                        <PrivacyPage />
                      ) : (
                        <p>
                          Privacy page <Link to="/">Back</Link>
                        </p>
                      )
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
// The panel's own button: the bar's Update comes first in the document, so a name alone would find it.
const pressPanel = (container) => act(async () => container.querySelector('.sc-panel button').click());
const reached = (container, name) => settled(() => title(container) === name);
// Waits until the copy has ended, whichever way. The region's working line goes when the provider's run
// ends, and that run is what the panel's title reads when Back mounts the panel again. A copy that does
// not end fails at the test's own checks, not at a timeout, as markerGone does.
const copyEnded = (container) => settled(() => !spokenOf(container).includes('Getting your copy.')).catch(() => {});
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
    await copyEnded(container);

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

describe('the region says how the copy ended while the policy page is open (bug-copy-end-not-said-on-policy-page, audit claim 3)', () => {
  const copyRequests = (central) => central.requests.filter((request) => request.path.startsWith('/api/copy')).length;

  // Every request waits until the gate opens, as the 'after Ready, Back shows Ready' test holds them.
  function heldTransport(central) {
    const gate = { held: true };
    const transport = async (requestPath, init) => {
      while (gate.held) {
        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => setTimeout(resolve, 2));
      }
      return central(requestPath, init);
    };
    return { gate, transport };
  }

  // Working, then the policy page, then the gate opens and the copy runs to its end there.
  async function endOnPolicyPage(central, requests) {
    const repository = await emptyDevice();
    const { gate, transport } = heldTransport(central);
    const { container } = await mountShell({ repository, transport });
    expect(spokenOf(container)).toEqual(['Getting your copy.']);
    await act(async () => policyLink(container).click());
    expect(container.textContent).toContain('Privacy page');
    expect(container.querySelector('.sc-panel')).toBeNull();
    expect(spokenOf(container)).toEqual(['Getting your copy.']);
    const spanBefore = region(container).querySelector(':scope > span');

    gate.held = false;
    await settled(() => copyRequests(central) === requests);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 60)));
    return { container, spanBefore };
  }

  it.each([
    { title: 'Ready', central: () => fakeCentral(), requests: 4, said: 'Ready.' },
    { title: "Couldn't finish", central: () => fakeCentral({ failOnPage: 2 }), requests: 2, said: "Couldn't finish." },
    { title: 'Sign in again', central: () => fakeCentral({ redirect: true }), requests: 1, said: 'Sign in again.' },
    { title: 'No connection', central: () => fakeCentral({ offline: true }), requests: 1, said: 'No connection.' },
  ])('$title: said on the policy page when the copy ends there, and Back says nothing again', async ({ title: name, central, requests, said }) => {
    const { container, spanBefore } = await endOnPolicyPage(central(), requests);

    expect(container.textContent).toContain('Privacy page');
    expect(spokenOf(container)).toEqual([said]);
    expect(region(container).querySelector(':scope > span')).toBe(spanBefore);

    const observer = new MutationObserver(() => {});
    observer.observe(region(container), { childList: true, subtree: true, characterData: true });
    await act(async () => [...container.querySelectorAll('a')].find((link) => link.textContent === 'Back').click());
    expect(title(container)).toBe(name);
    expect(observer.takeRecords()).toHaveLength(0);
    expect(spokenOf(container)).toEqual([said]);
    observer.disconnect();
  });

  it('Update needed takes the working line away on the policy page, and Back shows Update needed', async () => {
    const { container } = await endOnPolicyPage(fakeCentral({ dataVersion: DATA_VERSION + 1 }), 1);

    expect(container.textContent).toContain('Privacy page');
    expect(spokenOf(container)).toEqual([]);
    expect(region(container).textContent).toBe('');

    await act(async () => [...container.querySelectorAll('a')].find((link) => link.textContent === 'Back').click());
    expect(title(container)).toBe('Update needed');
  });
});

// ---- Task 2: Sign in again (D-13), Too old through the one Update, and two tabs ----

const SIGN_IN_AGAIN = 'Your sign-in ran out. Nothing was changed on this device. Sign in, then your copy comes.';
const TOO_OLD = 'This device has an older Sprinkles. Update it, then your copy comes.';
const TOO_OLD_NOT_YET = 'This device has an older Sprinkles. Update shows in the bar when it is ready, then your copy comes.';
const buildWaits = () =>
  act(async () => {
    fakeSW.calls[0].onNeedRefresh();
  });
const barUpdate = (container) => container.querySelector('.shell__tools > button.sc-barbtn');

describe('Sign in again: the sign-in ran out before the first copy finished (D-13)', () => {
  it('an opaque redirect on the first request shows Sign in again with Sign in and the policy link, every store as before', async () => {
    const repository = await emptyDevice();
    const before = await snapshot(repository);
    const { container } = await mountShell({ repository, transport: fakeCentral({ redirect: true }) });
    await reached(container, 'Sign in again');

    expect(line(container)).toBe(SIGN_IN_AGAIN);
    expect(actionsOf(container)).toEqual(['Sign in', 'Privacy and network policy']);
    expect(spokenOf(container)).toEqual(['Sign in again.']);
    expect(document.activeElement).toBe(container.querySelector('h1.sc-h1'));
    expect(await snapshot(repository)).toEqual(before);
  });

  it('Sign in with the central store unreachable turns the panel to No connection and the page does not leave', async () => {
    const repository = await emptyDevice();
    const live = switchable(fakeCentral({ redirect: true }));
    const { container, navigate } = await mountShell({ repository, transport: live.transport, entry: '/notebook' });
    await reached(container, 'Sign in again');

    live.central = fakeCentral({ offline: true });
    await press(container, 'Sign in');
    await reached(container, 'No connection');
    expect(navigate).not.toHaveBeenCalled();
    expect(line(container)).toBe(NO_CONNECTION);
  });

  it('Sign in still signed out, on a panel standing at /notebook, loads /notebook?signin from the network, once', async () => {
    const repository = await emptyDevice();
    const live = switchable(fakeCentral({ redirect: true }));
    const { container, navigate } = await mountShell({ repository, transport: live.transport, entry: '/notebook' });
    await reached(container, 'Sign in again');

    await press(container, 'Sign in');
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/notebook?signin');
  });

  it('at Home it loads /?signin, and a search and hash are kept ahead of the parameter', async () => {
    const repository = await emptyDevice();
    const home = await mountShell({ repository, transport: fakeCentral({ redirect: true }), entry: '/' });
    await reached(home.container, 'Sign in again');
    await press(home.container, 'Sign in');
    expect(home.navigate).toHaveBeenCalledWith('/?signin');

    const deep = await mountShell({ repository, transport: fakeCentral({ redirect: true }), entry: '/notebook?tab=1#top' });
    await reached(deep.container, 'Sign in again');
    await press(deep.container, 'Sign in');
    expect(deep.navigate).toHaveBeenCalledWith('/notebook?tab=1&signin#top');
  });

  it('Sign in with the sign-in back elsewhere starts the copy: Working, then Ready', async () => {
    const repository = await emptyDevice();
    const live = switchable(fakeCentral({ redirect: true }));
    const { container, navigate } = await mountShell({ repository, transport: live.transport });
    await reached(container, 'Sign in again');

    live.central = fakeCentral();
    await press(container, 'Sign in');
    await reached(container, 'Ready');
    expect(navigate).not.toHaveBeenCalled();
    expect((await repository.listRecipes()).length).toBe(8);
  });

  it('opened at /notebook?signin: the router goes to /notebook (replace), and Start loads /notebook', async () => {
    const repository = await emptyDevice();
    const { container, reload, where } = await mountShell({
      repository,
      transport: fakeCentral(),
      entry: '/notebook?signin',
      openedAt: '/notebook?signin',
    });
    await settled(() => where.current.search === '');
    expect(where.current.pathname).toBe('/notebook');
    await reached(container, 'Ready');
    await press(container, 'Start');
    expect(reload).toHaveBeenCalledWith('/notebook');
  });

  it('opened at /notebook?tab=1&signin#top: only the parameter comes off', async () => {
    const repository = await emptyDevice();
    const { container, reload, where } = await mountShell({
      repository,
      transport: fakeCentral(),
      entry: '/notebook?tab=1&signin#top',
      openedAt: '/notebook?tab=1&signin#top',
    });
    await settled(() => !where.current.search.includes('signin'));
    expect(where.current.pathname + where.current.search + where.current.hash).toBe('/notebook?tab=1#top');
    await reached(container, 'Ready');
    await press(container, 'Start');
    expect(reload).toHaveBeenCalledWith('/notebook?tab=1#top');
  });

  it('the whole journey: opened at /notebook, signed out, Sign in goes to /notebook?signin, back with the session ends Ready and Start loads /notebook', async () => {
    const repository = await emptyDevice();
    const out = await mountShell({ repository, transport: fakeCentral({ redirect: true }), entry: '/notebook', openedAt: '/notebook' });
    await reached(out.container, 'Sign in again');
    await press(out.container, 'Sign in');
    expect(out.navigate).toHaveBeenCalledWith('/notebook?signin');

    // The browser loads that address afresh: a new mount, the session back.
    const back = await mountShell({ repository, transport: fakeCentral(), entry: '/notebook?signin', openedAt: '/notebook?signin' });
    await reached(back.container, 'Ready');
    await press(back.container, 'Start');
    expect(back.reload).toHaveBeenCalledWith('/notebook');
  });
});

describe('a device that has its copy, opened at an address carrying the signin marker (bug-signin-marker-stays-when-joined, audit claim 5)', () => {
  const addressOf = (where) => where.current.pathname + where.current.search + where.current.hash;
  // Waits for the marker to go, and lets a device that keeps it fail at the address check, not at a timeout.
  const markerGone = (where) => settled(() => !where.current.search.includes('signin'), { turns: 40 }).catch(() => {});

  it('opened at /?signin: the router goes to / (replace), no panel stands and no request is made', async () => {
    const repository = await emptyDevice();
    const central = fakeCentral();
    const { container, where } = await mountShell({
      repository,
      transport: central,
      joined: true,
      entry: '/?signin',
      openedAt: '/?signin',
    });
    await markerGone(where);
    expect(addressOf(where)).toBe('/');
    expect(where.type).toBe('REPLACE');
    expect(container.textContent).toContain('Home page');
    expect(container.querySelector('.sc-panel')).toBeNull();
    expect(central.requests).toEqual([]);
  });

  it('opened at /notebook?tab=1&signin#top: only the parameter comes off', async () => {
    const repository = await emptyDevice();
    const central = fakeCentral();
    const { container, where } = await mountShell({
      repository,
      transport: central,
      joined: true,
      entry: '/notebook?tab=1&signin#top',
      openedAt: '/notebook?tab=1&signin#top',
    });
    await markerGone(where);
    expect(addressOf(where)).toBe('/notebook?tab=1#top');
    expect(where.type).toBe('REPLACE');
    expect(container.textContent).toContain('Notebook page');
    expect(central.requests).toEqual([]);
  });

  it('opened at /notebook?signin=1&tab=1: a marker with a value counts too', async () => {
    const repository = await emptyDevice();
    const central = fakeCentral();
    const { where } = await mountShell({
      repository,
      transport: central,
      joined: true,
      entry: '/notebook?signin=1&tab=1',
      openedAt: '/notebook?signin=1&tab=1',
    });
    await markerGone(where);
    expect(addressOf(where)).toBe('/notebook?tab=1');
    expect(where.type).toBe('REPLACE');
    expect(central.requests).toEqual([]);
  });

  it('opened at /notebook?tab=1#top with no marker: the address is left alone', async () => {
    const repository = await emptyDevice();
    const central = fakeCentral();
    const { where } = await mountShell({
      repository,
      transport: central,
      joined: true,
      entry: '/notebook?tab=1#top',
      openedAt: '/notebook?tab=1#top',
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(addressOf(where)).toBe('/notebook?tab=1#top');
    expect(where.type).toBe('POP');
    expect(central.requests).toEqual([]);
  });
});

describe('Too old: the central store holds a newer data version, through the one Update (STORE-04, K53, D-14)', () => {
  const tooOldCentral = () => fakeCentral({ dataVersion: DATA_VERSION + 1 });

  it('with no new build waiting: "Update needed", the not-here-yet line, no button, and the title keeps focus', async () => {
    const repository = await emptyDevice();
    const before = await snapshot(repository);
    const { container } = await mountShell({ repository, transport: tooOldCentral() });
    await reached(container, 'Update needed');

    expect(line(container)).toBe(TOO_OLD_NOT_YET);
    expect(container.querySelectorAll('.sc-panel button')).toHaveLength(0);
    expect(container.querySelectorAll('.sc-panel a')).toHaveLength(0);
    expect(document.activeElement).toBe(container.querySelector('h1.sc-h1'));
    expect(await snapshot(repository)).toEqual(before);
  });

  it('with a new build offered: "Update needed" with Update; the title keeps focus when it appears', async () => {
    const repository = await emptyDevice();
    const { container } = await mountShell({ repository, transport: tooOldCentral() });
    await reached(container, 'Update needed');
    await buildWaits();

    expect(line(container)).toBe(TOO_OLD);
    expect(actionsOf(container)).toEqual(['Update']);
    expect(barUpdate(container).textContent).toBe('Update');
    expect(document.activeElement).toBe(container.querySelector('h1.sc-h1'));
  });

  it("pressing the panel's Update presses the bar's: both read Updating, then both read Update again", async () => {
    const repository = await emptyDevice();
    const { container } = await mountShell({ repository, transport: tooOldCentral() });
    await reached(container, 'Update needed');
    await buildWaits();

    let release;
    flushControl.impl = () => new Promise((resolve) => (release = resolve));
    await pressPanel(container);
    expect(barUpdate(container).textContent).toBe('Updating');
    expect(container.querySelector('.sc-panel button').textContent).toBe('Updating');

    await act(async () => release(false));
    expect(barUpdate(container).textContent).toBe('Update');
    expect(container.querySelector('.sc-panel button').textContent).toBe('Update');
  });

  it('a refusal says the page notice once, in the built words', async () => {
    const repository = await emptyDevice();
    const { container } = await mountShell({ repository, transport: tooOldCentral() });
    await reached(container, 'Update needed');
    await buildWaits();

    flushControl.impl = async () => false;
    await pressPanel(container);
    expect([...container.querySelectorAll('.page-status')].map((node) => node.textContent)).toEqual([UPDATE_REFUSED_STATUS]);
  });
});

describe('two tabs opened on an empty device (SYNC-01 concurrency)', () => {
  it('both end Ready, one copy is stored, and exactly one apply returned applied true', async () => {
    await emptyDevice();
    const applied = [];
    const tab = () => {
      const repository = createRepository();
      return {
        ...repository,
        applyFirstCopy: async (copy) => {
          const result = await repository.applyFirstCopy(copy);
          applied.push(result.applied);
          return result;
        },
      };
    };
    const first = await mountShell({ repository: tab(), transport: fakeCentral() });
    const second = await mountShell({ repository: tab(), transport: fakeCentral() });
    expect(title(first.container)).toBe('Getting your copy');
    expect(title(second.container)).toBe('Getting your copy');

    await reached(first.container, 'Ready');
    await reached(second.container, 'Ready');
    expect([...applied].sort()).toEqual([false, true]);
    const stored = await createRepository().exportAll();
    expect([stored.recipes.length, stored.versions.length, stored.batches.length]).toEqual([8, 19, 12]);
  });
});

// ---- Task 3: the policy before the copy (D-11) ----

describe('the policy page under the panel\'s bar (D-11, review K44)', () => {
  // What the keyboard can reach, in document order: links and buttons with tabindex 0, outside anything hidden.
  const tabStops = (container) =>
    [...container.querySelectorAll('a[href], button, [tabindex="0"]')].filter(
      (node) => node.getAttribute('tabindex') !== '-1' && node.closest('[aria-hidden="true"]') === null,
    );
  const backLink = (container) => container.querySelector('div.sc-read > a.sc-link--back');

  it("the panel's link shows the policy page under the bar: no Places, the wordmark as text, the title in focus, Back reading Back", async () => {
    const repository = await emptyDevice();
    const central = fakeCentral({ failOnPage: 2 });
    const { container, where } = await mountShell({ repository, transport: central, entry: '/notebook', realPolicy: true });
    await reached(container, "Couldn't finish");

    await act(async () => policyLink(container).click());
    expect(where.current.pathname).toBe('/privacy');
    expect(container.querySelector('div.sc-read h1.sc-h1').textContent).toBe('Privacy and network policy');
    expect(container.querySelector('.sc-panel')).toBeNull();
    expect(container.querySelector('[aria-label="Places"]')).toBeNull();
    expect(container.querySelector('.shell__brand').textContent).toBe('Sprinkles');
    expect(container.querySelector('.shell__brand a')).toBeNull();
    expect(document.activeElement).toBe(container.querySelector('div.sc-read h1.sc-h1'));
    expect(backLink(container).textContent).toBe('Back');
    expect(backLink(container).getAttribute('href')).toBe('/notebook');
  });

  it('Tab goes to Update when it is offered, then Back', async () => {
    const repository = await emptyDevice();
    const { container } = await mountShell({ repository, transport: fakeCentral({ failOnPage: 2 }), entry: '/notebook', realPolicy: true });
    await reached(container, "Couldn't finish");
    await buildWaits();
    await act(async () => policyLink(container).click());

    const stops = tabStops(container);
    expect(stops[0]).toBe(barUpdate(container));
    expect(stops[1]).toBe(backLink(container));
  });

  it("Back shows the panel in the state reached, Working with its count or Couldn't finish, and the copy is not run again", async () => {
    const repository = await emptyDevice();
    const central = fakeCentral({ failOnPage: 2 });
    const { container, where } = await mountShell({ repository, transport: central, entry: '/notebook', realPolicy: true });
    await reached(container, "Couldn't finish");
    const asked = central.requests.length;

    await act(async () => policyLink(container).click());
    await act(async () => backLink(container).click());
    expect(where.current.pathname).toBe('/notebook');
    expect(title(container)).toBe("Couldn't finish");
    expect(document.activeElement).toBe(container.querySelector('h1.sc-h1'));
    expect(central.requests).toHaveLength(asked);
  });

  it('opened straight at /privacy: Back goes to Home\'s address, where the panel stands', async () => {
    const repository = await emptyDevice();
    const { container, where } = await mountShell({ repository, transport: fakeCentral(), entry: '/privacy', realPolicy: true });
    expect(backLink(container).textContent).toBe('Back');
    expect(backLink(container).getAttribute('href')).toBe('/');
    await act(async () => backLink(container).click());
    expect(where.current.pathname).toBe('/');
    await reached(container, 'Ready');
  });

  it('once the copy is here the page is as before: Back reads Home', async () => {
    const repository = await emptyDevice();
    const { container } = await mountShell({ repository, transport: fakeCentral(), joined: true, entry: '/privacy', realPolicy: true });
    expect(backLink(container).textContent).toBe('Home');
    expect(backLink(container).getAttribute('href')).toBe('/');
  });
});
