// @vitest-environment jsdom
//
// 16-10 (SYNC-01, SYNC-02, STORE-04; D-10, D-11, D-14): Getting your copy, from a fresh device to Start,
// under the wordmark-only bar. A real IndexedDB (fake-indexeddb) and a client over the protocol-true fake
// central store (tests/fake-central.js), so no test makes a network call. Task 2's tests, the shell's one
// polite region and the one Update, follow the first describe.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { StrictMode, act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { Link, MemoryRouter, Routes, Route } from 'react-router';

vi.mock('../store/repository.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, repository: { listDrafts: () => Promise.resolve([]) } };
});

import { createRepository } from '../store/repository.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { fakeCentral } from '../../tests/fake-central.js';
import { createClient } from '../central/client.js';
import { startNewBuildWatch } from '../offline/newBuild.js';
import { Shell } from './Shell.jsx';
import { FirstCopyProvider } from './FirstCopyPanel.jsx';
import { CatalogFixture } from './catalog.fixtures.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// A mutable window width behind window.matchMedia, as Shell.update.test.jsx does it.
let width = 1024;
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

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  const calls = [];
  fakeSW = { calls, registerSW: (options) => (calls.push(options), vi.fn()) };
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
});

// A device whose reference tables are seeded and whose record stores are empty, as main.jsx leaves it in a
// build with the central store (seedIfEmpty with records false).
async function emptyDevice() {
  const repository = createRepository();
  for (const name of ['machines', 'styles', 'scales', 'problems']) await repository.seedTableIfEmpty(name, SEED_CATALOG[name]);
  return repository;
}

// The fake central store behind a transport that holds the Nth page until `gate.release()`, so a test can
// look at the screen between two pages. `pages` counts every /api/copy request the run made.
function gatedCentral(holdPage = Infinity) {
  const central = fakeCentral();
  let release;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  const gate = {
    pages: 0,
    release: () => release(),
    transport: async (requestPath, init) => {
      if (new URL(requestPath, 'https://sprinkl.es').pathname === '/api/copy') {
        gate.pages += 1;
        if (gate.pages === holdPage) await held;
      }
      return central(requestPath, init);
    },
  };
  return gate;
}

const RUN_OPTIONS = { limit: 10, secureContext: false };

// Mounts the Shell with a provider, at an initial address, with /privacy and a way back as routed pages.
async function mountShell({
  initialWidth = 1024,
  entry = '/',
  repository,
  transport,
  joined = false,
  reload = vi.fn(),
  openedAt = '/notebook?tab=1#top',
  withProvider = true,
}) {
  installMatchMedia(initialWidth);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  const client = transport ? createClient({ transport, timeoutMs: 1000 }) : undefined;
  const shell = (
    <CatalogFixture>
      <MemoryRouter initialEntries={[entry]}>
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
  );
  await act(async () => {
    root.render(
      <StrictMode>
        {withProvider ? (
          <FirstCopyProvider repository={repository} joined={joined} openedAt={openedAt} client={client} reload={reload} runOptions={RUN_OPTIONS}>
            {shell}
          </FirstCopyProvider>
        ) : (
          shell
        )}
      </StrictMode>,
    );
  });
  return { container, reload };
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
const count = (container) => container.querySelector('.sc-count')?.textContent ?? null;
const startButton = (container) => [...container.querySelectorAll('button')].find((button) => button.textContent === 'Start');
const lead = (container) => container.querySelector('.shell__lead');
const region = (container) => container.querySelector('.shell > p.visually-hidden[role="status"]');

describe('a device with no copy, in a build with the central store (SYNC-01, D-11, D-14)', () => {
  it('shows Getting your copy with the replace line, then the count as pages arrive, then Ready', async () => {
    const repository = await emptyDevice();
    const gate = gatedCentral(2);
    const { container } = await mountShell({ repository, transport: gate.transport });

    await settled(() => gate.pages >= 2);
    expect(title(container)).toBe('Getting your copy');
    expect(container.querySelector('.sc-body').textContent).toBe(
      'Copying your recipes, versions and batches to this device. They take the place of what it held before.',
    );
    expect(count(container)).toBe('10 of 39');
    expect(container.querySelector('a[href="/privacy"]').textContent).toBe('Privacy and network policy');
    expect(container.querySelector('.shell__main > .sc-panel')).not.toBeNull();

    await act(async () => gate.release());
    await settled(() => title(container) === 'Ready');
    expect(container.querySelector('.sc-body').textContent).toBe('Your copy is on this device. Sprinkles now works without a connection.');
    expect(startButton(container)).toBeDefined();
    expect(count(container)).toBeNull();
    expect((await repository.listRecipes()).length).toBe(8);
  });

  it('leaves the count out of the markup before the first page', async () => {
    const repository = await emptyDevice();
    const gate = gatedCentral(1);
    const { container } = await mountShell({ repository, transport: gate.transport });
    await settled(() => gate.pages >= 1);
    expect(title(container)).toBe('Getting your copy');
    expect(container.querySelector('.sc-count')).toBeNull();
    await act(async () => gate.release());
    await settled(() => title(container) === 'Ready');
  });

  it('Start loads the address the app was opened at afresh and marks the device joined', async () => {
    const repository = await emptyDevice();
    const gate = gatedCentral();
    const { container, reload } = await mountShell({ repository, transport: gate.transport, openedAt: '/notebook?tab=1#top' });
    await settled(() => title(container) === 'Ready');

    await act(async () => startButton(container).click());
    expect(reload).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledWith('/notebook?tab=1#top');
    // Joined: the full bar is back, and the panel is gone.
    expect(container.querySelector('.sc-panel')).toBeNull();
    expect(container.textContent).toContain('Home page');
    expect(container.querySelector('.shell__brand a')).not.toBeNull();
    expect(container.querySelector('nav[aria-label="Places"]')).not.toBeNull();
  });

  it('leaving for /privacy while Working and coming back shows Working with the count reached, and the copy ran once', async () => {
    const repository = await emptyDevice();
    const gate = gatedCentral(2);
    const { container } = await mountShell({ repository, transport: gate.transport });
    await settled(() => gate.pages >= 2);
    expect(count(container)).toBe('10 of 39');

    await act(async () => container.querySelector('a[href="/privacy"]').click());
    expect(container.textContent).toContain('Privacy page');
    expect(container.querySelector('.sc-panel')).toBeNull();

    await act(async () => [...container.querySelectorAll('a')].find((link) => link.textContent === 'Back').click());
    expect(title(container)).toBe('Getting your copy');
    expect(count(container)).toBe('10 of 39');
    expect(gate.pages).toBe(2);

    await act(async () => gate.release());
    await settled(() => title(container) === 'Ready');
    // Four pages of at most 10 for 39 records: a second run would have asked for more.
    expect(gate.pages).toBe(4);
  });

  it('/privacy with no copy shows the routed page under the same bar, not the panel', async () => {
    const repository = await emptyDevice();
    const gate = gatedCentral(1);
    const { container } = await mountShell({ repository, transport: gate.transport, entry: '/privacy' });
    expect(container.textContent).toContain('Privacy page');
    expect(container.querySelector('.sc-panel')).toBeNull();
    expect(container.querySelector('.shell__head')).not.toBeNull();
    expect(container.querySelector('.shell__brand a')).toBeNull();
    await act(async () => gate.release());
  });

  it('every address but /privacy shows the panel in the page place', async () => {
    const repository = await emptyDevice();
    const gate = gatedCentral(1);
    const { container } = await mountShell({ repository, transport: gate.transport, entry: '/notebook' });
    expect(title(container)).toBe('Getting your copy');
    expect(container.textContent).not.toContain('Notebook page');
    await act(async () => gate.release());
    await settled(() => title(container) === 'Ready');
  });

  it('a joined device opens as before: no panel, the full bar', async () => {
    const repository = await emptyDevice();
    const gate = gatedCentral();
    const { container } = await mountShell({ repository, transport: gate.transport, joined: true });
    expect(container.textContent).toContain('Home page');
    expect(container.querySelector('.sc-panel')).toBeNull();
    expect(container.querySelector('.shell__brand a')).not.toBeNull();
    expect(gate.pages).toBe(0);
  });

  it('with no provider the Shell is as before Phase 16', async () => {
    const { container } = await mountShell({ withProvider: false });
    expect(container.textContent).toContain('Home page');
    expect(container.querySelector('.sc-panel')).toBeNull();
    expect(container.querySelector('button[aria-label="Places"]')).not.toBeNull();
    expect(container.querySelector('nav[aria-label="Places"]')).not.toBeNull();
    expect(container.querySelector('.shell__brand a')).not.toBeNull();
    expect(lead(container).classList.contains('shell__lead--no-places')).toBe(false);
  });
});

describe('the bar while the panel stands (D-14, review K45)', () => {
  it('at a fly-out width has no Places button and no nav, a plain-text wordmark, and the seat rule on the lead', async () => {
    const repository = await emptyDevice();
    const gate = gatedCentral(1);
    const { container } = await mountShell({ repository, transport: gate.transport, initialWidth: 1024 });
    expect(container.querySelector('[aria-label="Places"]')).toBeNull();
    expect(container.querySelector('nav')).toBeNull();
    expect(container.querySelector('.shell__menu')).toBeNull();
    expect(container.querySelector('.shell__brand').textContent).toBe('Sprinkles');
    expect(container.querySelector('.shell__brand a')).toBeNull();
    expect(lead(container).classList.contains('shell__lead--no-places')).toBe(true);
    // Nothing else in the tools: no Search, Import or Export.
    expect(container.querySelector('.shell__tools').textContent).toBe('');
    await act(async () => gate.release());
  });

  it('a Tab press anywhere throws nothing and no Places handler runs', async () => {
    const repository = await emptyDevice();
    const gate = gatedCentral(1);
    await mountShell({ repository, transport: gate.transport });
    const press = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    await act(async () => {
      expect(press).not.toThrow();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
    });
    await act(async () => gate.release());
  });

  it('at 393 wide the panel stands in the page place and no bottom tabs render', async () => {
    const repository = await emptyDevice();
    const gate = gatedCentral(1);
    const { container } = await mountShell({ repository, transport: gate.transport, initialWidth: 393 });
    expect(title(container)).toBe('Getting your copy');
    expect(container.querySelector('.shell__tabs')).toBeNull();
    expect(container.querySelector('nav')).toBeNull();
    expect(lead(container).classList.contains('shell__lead--no-places')).toBe(false);
    await act(async () => gate.release());
  });

  it('with a new build waiting the header holds one focusable element, Update', async () => {
    const repository = await emptyDevice();
    const gate = gatedCentral(1);
    const { container } = await mountShell({ repository, transport: gate.transport, initialWidth: 1366 });
    await act(async () => {
      fakeSW.calls[0].onNeedRefresh();
    });
    const stops = [...container.querySelectorAll('.shell__head a[href], .shell__head button, .shell__head [tabindex]:not([tabindex="-1"])')];
    expect(stops).toHaveLength(1);
    expect(stops[0].textContent).toBe('Update');
    await act(async () => gate.release());
  });

  it('at 1366 the Places button is also left out, and its seat stays', async () => {
    const repository = await emptyDevice();
    const gate = gatedCentral(1);
    const { container } = await mountShell({ repository, transport: gate.transport, initialWidth: 1366 });
    expect(container.querySelector('button[aria-label="Places"]')).toBeNull();
    expect(lead(container).classList.contains('shell__lead--no-places')).toBe(true);
    await act(async () => gate.release());
  });
});

describe('the build switch and the boot (review K47, round 2 A4, A25)', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const main = readFileSync(path.join(root, 'main.jsx'), 'utf8');

  it('main.jsx reads deviceSyncState and passes records false to the seed inside the boot try block', () => {
    const tryAt = main.indexOf('try {');
    const catchAt = main.indexOf('} catch', tryAt);
    expect(tryAt).toBeGreaterThan(-1);
    expect(catchAt).toBeGreaterThan(tryAt);
    const block = main.slice(tryAt, catchAt);
    expect(block).toContain('repository.deviceSyncState()');
    expect(block).toContain('records: !__CENTRAL_STORE__');
  });

  it('main.jsx mounts the provider only in the branch the switch makes live, after the damaged-table check', () => {
    const damagedAt = main.indexOf('if (damaged)');
    const switchedAt = main.indexOf('else if (__CENTRAL_STORE__)');
    const mountAt = main.indexOf('<FirstCopyProvider');
    expect(damagedAt).toBeGreaterThan(-1);
    expect(switchedAt).toBeGreaterThan(damagedAt);
    expect(mountAt).toBeGreaterThan(switchedAt);
    expect(main.slice(0, switchedAt)).not.toContain('<FirstCopyProvider');
  });
});
