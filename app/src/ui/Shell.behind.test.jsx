// @vitest-environment jsdom
//
// 16-11 (STORE-04, D-08): Update needed in the bar. A real IndexedDB (fake-indexeddb) holds the device's
// records, and a client over the protocol-true fake central store (tests/fake-central.js, its 426 switch)
// makes the device behind. The test mounts DeviceStateProvider around the Shell as main.jsx does; the Shell
// itself never mounts it, so with no provider every earlier Shell test is unchanged.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { StrictMode, act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { Link, MemoryRouter, Routes, Route } from 'react-router';

// The Shell reads the repository through its module; the test points that at the one repository over its own
// database, so Export and the count see the same records.
const box = vi.hoisted(() => ({ repo: null }));
vi.mock('../store/repository.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, repository: new Proxy({}, { get: (_, key) => box.repo[key] }) };
});

const flushControl = vi.hoisted(() => ({ impl: async () => true }));
vi.mock('./useKeptDraft.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, flushAllKeptDrafts: (...args) => flushControl.impl(...args) };
});

import { createRepository } from '../store/repository.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { DATA_VERSION } from '../domain/dataVersion.js';
import { fakeCentral } from '../../tests/fake-central.js';
import { createClient } from '../central/client.js';
import { runFirstCopy } from '../central/firstCopy.js';
import { startNewBuildWatch } from '../offline/newBuild.js';
import { Shell, UPDATE_REFUSED_STATUS } from './Shell.jsx';
import { DeviceStateProvider } from './DeviceState.jsx';
import { ThisDevicePage } from './ThisDevicePage.jsx';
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

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  fakeSW = { calls: [], registerSW: (options) => (fakeSW.calls.push(options), vi.fn()) };
  stopWatch = startNewBuildWatch(fakeSW.registerSW, { doc: new EventTarget(), win: new EventTarget() });
  flushControl.impl = async () => true;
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
  vi.restoreAllMocks();
});

// A device that joined: the reference tables seeded, then the whole first copy taken from a central store at
// this build's own data version, so its records are as the store has them and nothing waits.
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

// A transport that records every request's method and path, over a central store that is `ahead` of this
// build (the 426 switch) or not.
function spyTransport({ ahead = true, hold } = {}) {
  const central = fakeCentral(ahead ? { dataVersion: DATA_VERSION + 1 } : {});
  const sent = [];
  const transport = async (path, init) => {
    sent.push({ method: init?.method ?? 'GET', path });
    if (hold) await hold;
    return central(path, init);
  };
  return { transport, sent };
}

// The Shell, with DeviceStateProvider around it exactly when `provider` is true, at an address, with
// /this-device routed to the page itself.
async function mountShell({ repository, transport, initialWidth = 1366, entry = '/', provider = true, strict = false, sleep }) {
  installMatchMedia(initialWidth);
  box.repo = repository;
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
            <Route path="/" element={<p>Home page <Link to="/this-device">to the device</Link></p>} />
            <Route path="/notebook" element={<p>Notebook page</p>} />
            <Route path="/this-device" element={<ThisDevicePage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </CatalogFixture>
  );
  const tree = provider ? (
    <DeviceStateProvider repository={repository} client={client} sleep={sleep}>
      {shell}
    </DeviceStateProvider>
  ) : (
    shell
  );
  await act(async () => {
    root.render(strict ? <StrictMode>{tree}</StrictMode> : tree);
  });
  return container;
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

// Plan 17-13: the open run on a joined device that is not behind ends ok and records the time of its check; a test
// that saves and then reads a count waits for that first, so the run does not send what the test has just saved.
async function openRunEnded(repository) {
  for (let turn = 0; turn < 400; turn += 1) {
    // eslint-disable-next-line no-await-in-loop
    if ((await repository.deviceSyncState())?.lastCheckedAt) break;
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
  }
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
}

const tools = (container) => container.querySelector('.shell__tools');
const item = (container) => container.querySelector('.shell__tools > a.sc-status');
const region = (container) => container.querySelector('.shell > p.visually-hidden[role="status"]');
const spansOf = (container) => [...region(container).querySelectorAll(':scope > span')].map((span) => span.textContent);
const updateButton = (container) => container.querySelector('.shell__tools > button.sc-barbtn');
// What the eye reads in the item: the hidden lead name left out, the second phrase kept (from 984 up).
const seen = (link) => [...link.childNodes].filter((node) => !node.classList?.contains('sc-status__name')).map((node) => node.textContent).join('');
const buildWaits = () =>
  act(async () => {
    fakeSW.calls[0].onNeedRefresh();
  });

describe('the status item in the bar while the device is behind (STORE-04, D-08)', () => {
  it('behind with nothing waiting: the item reads "Update needed", state attention, first in the tools, leading to /this-device', async () => {
    const repository = await joinedDevice();
    const { transport } = spyTransport();
    const container = await mountShell({ repository, transport });
    await settled(() => item(container));
    const link = item(container);
    expect(seen(link)).toBe('Update needed');
    expect(link.getAttribute('data-status')).toBe('attention');
    expect(link.getAttribute('href')).toBe('/this-device');
    expect(link.textContent).toBe('This device, Update needed');
    expect(tools(container).firstElementChild).toBe(link);
  });

  it('stands left of Update when a build waits, and Update stays the bar\'s own button', async () => {
    const repository = await joinedDevice();
    const { transport } = spyTransport();
    const container = await mountShell({ repository, transport });
    await settled(() => item(container));
    await buildWaits();
    expect(item(container).nextElementSibling).toBe(updateButton(container));
    expect(updateButton(container).textContent).toBe('Update');
  });

  it('a version saved through the repository in the same tab, with no Import and no reload, makes it "Update needed · 1 waiting"', async () => {
    const repository = await joinedDevice();
    const { transport } = spyTransport();
    const container = await mountShell({ repository, transport });
    await settled(() => item(container));
    expect(seen(item(container))).toBe('Update needed');

    const [version] = await repository.listVersions();
    await act(async () => {
      await repository.saveVersion({ ...version, reason: 'a Save while Update is needed' });
    });
    await settled(() => seen(item(container)) === 'Update needed · 1 waiting');
    expect(item(container).textContent).toBe('This device, Update needed · 1 waiting');
  });

  it('a Save lands on the device and counts, and nothing is sent', async () => {
    const repository = await joinedDevice();
    const { transport, sent } = spyTransport();
    const container = await mountShell({ repository, transport });
    await settled(() => item(container));
    const [batch] = await repository.getAllBatches();
    await act(async () => {
      await repository.saveBatch({ ...batch, notes: 'saved while behind' });
    });
    await settled(() => seen(item(container)) === 'Update needed · 1 waiting');
    expect((await repository.getBatch(batch.id)).notes).toBe('saved while behind');
    // Plan 17-13 moved this line: the open run (a GET to /api/changes) goes out beside the open check, so every
    // request is a GET to /api/state or /api/changes, and nothing is posted while the device is behind.
    expect(sent.every((request) => request.method === 'GET' && (request.path === '/api/state' || request.path.startsWith('/api/changes')))).toBe(true);
    expect(sent.some((request) => request.method !== 'GET')).toBe(false);
  });

  // Plan 17-10 moved this test: at 723 nothing used to stand and nothing was said (review K55); the item now stands first
  // in the header's tools and the line is said at every width, as sync-state-under-724.html draws it.
  it('at 723 wide the item stands first in the header\'s tools and the behind line is said; at 724 the same (plan 17-10)', async () => {
    const repository = await joinedDevice();
    const { transport } = spyTransport();
    const container = await mountShell({ repository, transport, initialWidth: 723 });
    await settled(() => item(container));
    expect(tools(container).firstElementChild).toBe(item(container));
    expect(item(container).textContent).toBe('This device, Update needed');
    expect(spansOf(container)).toEqual(['Update needed.']);
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    const wider = await mountShell({ repository, transport, initialWidth: 724 });
    await settled(() => item(wider));
    expect(spansOf(wider)).toEqual(['Update needed.']);
  });

  it('asks /api/state once, even under StrictMode', async () => {
    const repository = await joinedDevice();
    const { transport, sent } = spyTransport();
    const container = await mountShell({ repository, transport, strict: true });
    await settled(() => item(container) && sent.length >= 2);
    // Plan 17-13 moved this line: one /api/state (the open check) and one /api/changes (the open run, which ends
    // tooOld at once on the 426), compared as a sorted list since the two go out side by side.
    expect(sent.map((request) => request.path).sort()).toEqual(['/api/changes?after=0&limit=25&only=kept', '/api/state']);
  });

  // Plan 17-10 moved this test: a joined device that is not behind used to have no item and exactly Search, Import
  // and Export in its tools; it now shows the Up to date item first in the tools, and nothing is said aloud for
  // an Up to date that no run has followed.
  it('a joined device that is not behind shows the Up to date item first in the tools, before Search, Import and Export, and says nothing', async () => {
    const repository = await joinedDevice();
    const { transport, sent } = spyTransport({ ahead: false });
    const container = await mountShell({ repository, transport });
    await settled(() => sent.length >= 1);
    await settled(() => item(container));
    expect(item(container).textContent).toBe('This device, Up to date');
    expect(item(container).getAttribute('data-status')).toBe('up-to-date');
    expect(tools(container).firstElementChild).toBe(item(container));
    expect([...tools(container).querySelectorAll('a, button')].map((node) => node.textContent)).toEqual([
      'This device, Up to date',
      'Search',
      'Import',
      'Export',
    ]);
    expect(region(container).textContent).toBe('');
  });

  it('with no DeviceStateProvider (the Shell as the other Shell tests render it) there is no item, no behind line and no request', async () => {
    const repository = await joinedDevice();
    const { transport, sent } = spyTransport();
    const container = await mountShell({ repository, transport, provider: false });
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(item(container)).toBeNull();
    expect(region(container).textContent).toBe('');
    expect(sent).toEqual([]);
  });

  it('DeviceStateProvider renders under renderToStaticMarkup without throwing (the server snapshot)', async () => {
    const repository = createRepository();
    expect(() =>
      renderToStaticMarkup(
        <DeviceStateProvider repository={repository}>
          <p>inside</p>
        </DeviceStateProvider>,
      ),
    ).not.toThrow();
  });
});

describe('the one polite region and the one Update while behind (review K53, K56)', () => {
  it('"Update needed." is said once when the device becomes behind, and not again on a route change', async () => {
    const repository = await joinedDevice();
    let answer;
    const { transport } = spyTransport({ hold: new Promise((resolve) => (answer = resolve)) });
    const container = await mountShell({ repository, transport });
    // The answer is held, so the device is not yet behind when the watch starts.
    expect(region(container).textContent).toBe('');
    const added = [];
    const collect = (records) => added.push(...records.flatMap((record) => [...record.addedNodes]));
    const observer = new MutationObserver(collect);
    observer.observe(region(container), { childList: true, subtree: true });
    const spansAdded = () => {
      collect(observer.takeRecords());
      return added.filter((node) => node.nodeName === 'SPAN').map((node) => node.textContent);
    };

    await act(async () => answer());
    await settled(() => item(container));
    expect(spansAdded()).toEqual(['Update needed.']);
    const firstSpan = region(container).querySelector('span');

    await act(async () => container.querySelector('a[href="/this-device"]:not(.sc-status)').click());
    await settled(() => container.querySelector('h1.sc-h1'));
    expect(region(container).querySelector('span')).toBe(firstSpan);
    expect(region(container).textContent).toBe('Update needed.');
    expect(spansAdded()).toEqual(['Update needed.']);
    observer.disconnect();
  });

  it('with a build waiting the region reads "Update needed. Update ready."', async () => {
    const repository = await joinedDevice();
    const { transport } = spyTransport();
    const container = await mountShell({ repository, transport });
    await settled(() => item(container));
    await buildWaits();
    expect(spansOf(container)).toEqual(['Update needed.', 'Update ready.']);
    expect(region(container).textContent).toBe('Update needed. Update ready.');
  });

  it("pressing this page's Update makes the bar's Update read Updating too, and both rest together", async () => {
    const repository = await joinedDevice();
    const { transport } = spyTransport();
    const container = await mountShell({ repository, transport, entry: '/this-device' });
    await settled(() => item(container));
    await buildWaits();
    const pageButton = () => container.querySelector('.sc-state button');
    expect(pageButton().textContent).toBe('Update');

    let release;
    flushControl.impl = () => new Promise((resolve) => (release = resolve));
    await act(async () => pageButton().click());
    expect(updateButton(container).textContent).toBe('Updating');
    expect(pageButton().textContent).toBe('Updating');

    await act(async () => release(false));
    expect(updateButton(container).textContent).toBe('Update');
    expect(pageButton().textContent).toBe('Update');
  });

  it("a flush-failed press from this page shows the page notice once, in the built words", async () => {
    const repository = await joinedDevice();
    const { transport } = spyTransport();
    const container = await mountShell({ repository, transport, entry: '/this-device' });
    await settled(() => item(container));
    await buildWaits();
    flushControl.impl = async () => false;
    await act(async () => container.querySelector('.sc-state button').click());
    expect([...container.querySelectorAll('.page-status')].map((node) => node.textContent)).toEqual([UPDATE_REFUSED_STATUS]);
  });
});

describe('the page the item leads to (decision 44, R4_Behind)', () => {
  it('arriving at /this-device focuses the title, and the item has aria-current page there and not elsewhere', async () => {
    const repository = await joinedDevice();
    const { transport } = spyTransport();
    const container = await mountShell({ repository, transport, entry: '/this-device' });
    await settled(() => item(container));
    expect(document.activeElement).toBe(container.querySelector('h1.sc-h1'));
    expect(item(container).getAttribute('aria-current')).toBe('page');

    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    const home = await mountShell({ repository, transport, entry: '/' });
    await settled(() => item(home));
    expect(item(home).hasAttribute('aria-current')).toBe(false);
  });

  it('with no build waiting the page says so and has no button; with one it offers Update', async () => {
    const repository = await joinedDevice();
    const { transport } = spyTransport();
    const container = await mountShell({ repository, transport, entry: '/this-device' });
    await settled(() => item(container));
    expect(container.querySelector('.sc-state .sc-body').textContent).toBe(
      'This device has an older Sprinkles. Update shows in the bar when it is ready. You can still read and export.',
    );
    expect(container.querySelector('.sc-state button')).toBeNull();
    await buildWaits();
    expect(container.querySelector('.sc-state .sc-body').textContent).toBe(
      'This device has an older Sprinkles. Changes are saved here and send after you update. You can still read and export.',
    );
    expect(container.querySelector('.sc-state button').textContent).toBe('Update');
  });
});

describe('This device on a device that is not behind (sketch 021 decision 9)', () => {
  const block = (container) => container.querySelector('.sc-state');
  const lead = (container) => container.querySelector('.sc-state .sc-lead')?.textContent;

  it('joined, central not ahead: "Up to date" over "Nothing to send." and Send now, the Up to date status item', async () => {
    const repository = await joinedDevice();
    const { transport } = spyTransport({ ahead: false });
    const container = await mountShell({ repository, transport, entry: '/this-device' });
    await settled(() => block(container));
    expect(lead(container)).toBe('Up to date');
    expect(block(container).querySelector('.sc-body').textContent).toBe('Nothing to send.');
    // Plan 17-11 moved this line: the State block holds Send now (outline, as nothing waits), the page's one button.
    expect([...block(container).querySelectorAll('button')].map((node) => node.textContent)).toEqual(['Send now']);
    // Plan 17-10 moved these two lines: a joined device that is not behind now has the Up to date item, current here,
    // first in its tools.
    expect(item(container).textContent).toBe('This device, Up to date');
    expect(item(container).getAttribute('aria-current')).toBe('page');
    expect([...tools(container).querySelectorAll('a, button')].map((node) => node.textContent)).toEqual([
      'This device, Up to date',
      'Search',
      'Import',
      'Export',
    ]);
    expect(region(container).textContent).toBe('');
    expect(document.activeElement).toBe(container.querySelector('h1.sc-h1'));
  });

  it('a Save in the same tab moves the count with no reload: 1, then 3 changes waiting', async () => {
    const repository = await joinedDevice();
    const { transport } = spyTransport({ ahead: false });
    const container = await mountShell({ repository, transport, entry: '/this-device' });
    await settled(() => lead(container) === 'Up to date');
    // Plan 17-13 moved this line: the open run ends before the first Save, so it does not send it.
    await openRunEnded(repository);

    const [version] = await repository.listVersions();
    await act(async () => {
      await repository.saveVersion({ ...version, reason: 'a Save on a device that is not behind' });
    });
    await settled(() => lead(container) === '1 change waiting');
    expect(block(container).querySelector('.sc-body').textContent).toBe('Saved on this device, not yet sent.');
    expect(block(container).querySelector('svg.sc-state__mark circle')).not.toBeNull();

    const [batch] = await repository.getAllBatches();
    await act(async () => {
      await repository.saveBatch({ ...batch, notes: 'a batch note on a device that is not behind' });
    });
    const [recipe] = await repository.listRecipes();
    await act(async () => {
      await repository.saveRecipe({ ...recipe, name: 'A recipe renamed on a device that is not behind' });
    });
    await settled(() => lead(container) === '3 changes waiting');
    // Plan 17-10 moved this line: the item stands, and reads the count in the board's words.
    await settled(() => item(container)?.textContent === 'This device, 3 changes waiting');
    // Plan 17-11 moved this line: the State block holds Send now (filled, as changes wait).
    expect([...block(container).querySelectorAll('button')].map((node) => node.textContent)).toEqual(['Send now']);
  });

  it('with the open check held, no block stands until it has answered; then "Up to date"', async () => {
    const repository = await joinedDevice();
    let answer;
    const { transport, sent } = spyTransport({ ahead: false, hold: new Promise((resolve) => (answer = resolve)) });
    const container = await mountShell({ repository, transport, entry: '/this-device' });
    await settled(() => sent.length >= 1);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 30)));
    expect(block(container)).toBeNull();
    await act(async () => answer());
    await settled(() => lead(container) === 'Up to date');
  });

  it('with the open check held on a device that is behind, no block stands before the answer; after it, "Update needed"', async () => {
    const repository = await joinedDevice();
    let answer;
    const { transport, sent } = spyTransport({ ahead: true, hold: new Promise((resolve) => (answer = resolve)) });
    const container = await mountShell({ repository, transport, entry: '/this-device' });
    await settled(() => sent.length >= 1);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 30)));
    expect(block(container)).toBeNull();
    await act(async () => answer());
    await settled(() => item(container));
    expect(lead(container)).toBe('Update needed');
  });

  it('opened with no connection it reads "Offline" once the open run has ended (plan 17-13; the board\'s drawn limit before)', async () => {
    const repository = await joinedDevice();
    const container = await mountShell({ repository, transport: fakeCentral({ offline: true }), entry: '/this-device', sleep: async () => {} });
    await settled(() => block(container));
    // Plan 17-13 moved these lines: the open run now ends offline (three tries, no wait here), so the block reads
    // Offline over the page block's offline detail, where it read Up to date over Nothing to send.
    await settled(() => lead(container) === 'Offline');
    expect(block(container).querySelector('.sc-body').textContent).toBe('Changes are kept on this device and send when the connection returns.');
  });
});

describe('a behind device can still read and Export (STORE-04)', () => {
  const readBlob = (blob) =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsText(blob);
    });

  it('pressing the bar\'s Export at 1366 hands a Blob of the device\'s records to an anchor named sprinkles-store.json, and no request but GET reaches /api', async () => {
    const repository = await joinedDevice();
    const { transport, sent } = spyTransport();
    const container = await mountShell({ repository, transport });
    await settled(() => item(container));

    const blobs = [];
    const downloads = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => (blobs.push(blob), 'blob:behind'));
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click() {
      downloads.push(this.download);
    });

    const exportButton = [...tools(container).querySelectorAll('button')].find((button) => button.textContent === 'Export');
    await act(async () => exportButton.click());
    await settled(() => blobs.length === 1);

    expect(downloads).toEqual(['sprinkles-store.json']);
    const file = JSON.parse(await readBlob(blobs[0]));
    expect(file.recipes.length).toBe((await repository.listRecipes()).length);
    expect(file.recipes.length).toBeGreaterThan(0);
    expect(file.versions.length).toBe((await repository.listVersions()).length);
    expect(file.batches.length).toBe((await repository.getAllBatches()).length);
    expect(sent.length).toBeGreaterThan(0);
    expect(sent.every((request) => request.method === 'GET' && request.path.startsWith('/api/'))).toBe(true);
  });
});
