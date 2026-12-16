// @vitest-environment jsdom
//
// 16-11 (STORE-04, D-08) and 17-11 (SYNC-05, SIGN-04, CLASH-02, CLASH-03, SYNC-08): the This device page as sketch
// 021's R4_Page draws it (this-device-page.html, couldnt-check.html, this-device-under-724.html). The behind block
// reads the two contexts the Shell fills, so those tests give it their values directly: the Shell's own behaviour
// (the status item, the region, the count) is in Shell.behind.test.jsx. The rest runs over the real provider: a
// joined device on a real IndexedDB (fake-indexeddb) and one fake central store (tests/fake-central.js), so the
// engine's own states and answers are what the page shows.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';

// The page and the provider read the repository through its module; the test points that at the one repository
// over its own database.
const box = vi.hoisted(() => ({ repo: null }));
vi.mock('../store/repository.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, repository: new Proxy({}, { get: (_, key) => box.repo[key] }) };
});

// The engine waits 1 s and 3 s between a request's tries; the tests pass them at once, and give the engine no Web
// Lock and no channel (the provider's own defaults are the browser's).
vi.mock('../central/sync.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, createSync: (config) => actual.createSync({ sleep: async () => {}, locks: null, channel: null, ...config }) };
});

import { createRepository } from '../store/repository.js';
import { seedIfEmpty } from '../store/seed.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';
import { createClient } from '../central/client.js';
import { runFirstCopy } from '../central/firstCopy.js';
import { fakeCentral } from '../../tests/fake-central.js';
import { ThisDevicePage } from './ThisDevicePage.jsx';
import { DeviceStateContext } from './deviceStateContext.js';
import { DeviceStateProvider } from './DeviceState.jsx';
import { ShellUpdateContext } from './shellUpdate.js';
import { SENDING_DELAY_MS } from '../domain/syncState.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let current = null;
beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});
afterEach(async () => {
  if (current) {
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
  }
});

async function mount({
  behind = true,
  shown = false,
  busy = false,
  press = async () => {},
  known = true,
  waiting = 0,
  provider = true,
} = {}) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  await act(async () => {
    const page = (
      <ShellUpdateContext value={{ shown, busy, refused: false, press }}>
        <ThisDevicePage />
      </ShellUpdateContext>
    );
    root.render(
      <MemoryRouter initialEntries={['/this-device']}>
        {provider ? <DeviceStateContext value={{ behind, waiting, known }}>{page}</DeviceStateContext> : page}
      </MemoryRouter>,
    );
  });
  return container;
}

const WITH_BUILD =
  'This device has an older Sprinkles. Changes are saved here and send after you update. You can still read and export.';
const WITHOUT_BUILD =
  'This device has an older Sprinkles. Update shows in the bar when it is ready. You can still read and export.';

describe('the This device page (decision 44, R4_Behind)', () => {
  it('is a Reading layout with no date line: the title, then the State block', async () => {
    const container = await mount();
    expect(container.querySelector('.sc-read').classList.contains('sc-read--undated')).toBe(true);
    expect(container.querySelector('.sc-date')).toBeNull();
    expect(container.querySelector('h1.sc-h1').textContent).toBe('This device');
    expect(container.querySelector('.sc-state')).not.toBeNull();
  });

  it('with an offered build shows the Update detail, the attention mark, the lead and the button', async () => {
    const container = await mount({ shown: true });
    expect(container.querySelector('.sc-lead').textContent).toBe('Update needed');
    expect(container.querySelector('.sc-body').textContent).toBe(WITH_BUILD);
    expect(container.querySelector('.sc-state svg')).not.toBeNull();
    const buttons = [...container.querySelectorAll('button')];
    expect(buttons.map((button) => button.textContent)).toEqual(['Update']);
  });

  it('without an offered build shows the not-here-yet detail and no button', async () => {
    const container = await mount({ shown: false });
    expect(container.querySelector('.sc-body').textContent).toBe(WITHOUT_BUILD);
    expect(container.querySelectorAll('button').length).toBe(0);
  });

  it("this page's Update is the Shell's one press, and reads Updating when the Shell is busy", async () => {
    const press = vi.fn(async () => {});
    const container = await mount({ shown: true, press });
    await act(async () => container.querySelector('button').click());
    expect(press).toHaveBeenCalledTimes(1);

    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    const busyContainer = await mount({ shown: true, busy: true, press });
    const button = busyContainer.querySelector('button');
    expect(button.textContent).toBe('Updating');
    expect(button.getAttribute('aria-busy')).toBe('true');
  });

  it('takes focus on the title on arrival', async () => {
    const container = await mount();
    expect(document.activeElement).toBe(container.querySelector('h1.sc-h1'));
  });

  it('not behind and not known yet, shows the Page title only', async () => {
    const container = await mount({ behind: false, shown: true, known: false, waiting: 3 });
    expect(container.querySelector('h1.sc-h1').textContent).toBe('This device');
    expect(container.querySelector('.sc-state')).toBeNull();
    expect(container.querySelectorAll('button').length).toBe(0);
  });

  it('with no DeviceStateContext provider (a build without the central store), shows the Page title only', async () => {
    const container = await mount({ provider: false });
    expect(container.querySelector('h1.sc-h1').textContent).toBe('This device');
    expect(container.querySelector('.sc-state')).toBeNull();
    expect(container.querySelectorAll('button').length).toBe(0);
  });

  it('behind with changes waiting still reads "Update needed", not a waiting lead', async () => {
    const container = await mount({ behind: true, waiting: 3 });
    expect(container.querySelector('.sc-lead').textContent).toBe('Update needed');
  });
});

// ---- Plan 17-11: the page over the real provider ------------------------------------------------------------

const standard = structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === 'standard-base'));
// standard-base-v2 has no batch and no child, so an edit to it is never late.
const VERSION = standard.versions[1];

// A joined device over its own database: seeded, then the whole first copy taken from the central store.
async function joinedDevice(central) {
  globalThis.indexedDB = new IDBFactory();
  const repository = createRepository();
  await seedIfEmpty(repository);
  const client = createClient({ transport: central, timeoutMs: 1000 });
  expect(await runFirstCopy({ repository, client, secureContext: false })).toEqual({ end: 'ready', offline: false });
  return repository;
}

// A transport over one fake central store that the test can hold open or make fail on a pull: every GET of
// /api/changes answers a 503 HTML page, which the client calls failed, on every try.
function controlled(central) {
  const control = { hold: null, failPull: false };
  const transport = async (path, init) => {
    if (control.hold) await control.hold;
    if (control.failPull && path.startsWith('/api/changes') && (init?.method ?? 'GET') === 'GET') {
      return new Response('<html><body>Service unavailable</body></html>', { status: 503, headers: { 'Content-Type': 'text/html' } });
    }
    return central(path, init);
  };
  return { control, transport };
}

async function mountOnDevice({ repository, transport, navigate }) {
  box.repo = repository;
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  const client = createClient({ transport, timeoutMs: 1000 });
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={['/this-device']}>
        <DeviceStateProvider repository={repository} client={client} navigate={navigate}>
          <ShellUpdateContext value={{ shown: false, offered: false, busy: false, refused: false, press: async () => {} }}>
            <ThisDevicePage />
          </ShellUpdateContext>
        </DeviceStateProvider>
      </MemoryRouter>,
    );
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
  throw new Error('the page did not reach the expected state');
}

const lead = (container) => container.querySelector('.sc-state .sc-lead');
const detail = (container) => container.querySelector('.sc-state .sc-body')?.textContent;
const resultText = (container) => container.querySelector('.sc-state .sc-result')?.textContent ?? null;
const notice = (container) => container.querySelector('.page-status')?.textContent;
const stateButton = (container) => container.querySelector('.sc-state button');

// Three changes waiting that no send can call late: two renames and an edit of a version with no batch.
async function saveThree(repository) {
  const [first, second] = await repository.listRecipes();
  await repository.saveRecipe({ ...first, name: 'A recipe renamed on this device' });
  await repository.saveRecipe({ ...second, name: 'Another recipe renamed on this device' });
  await repository.saveVersion({ ...structuredClone(VERSION), sheetTitle: 'Saved on this device' });
}

describe('Send now on a joined device that is not behind (SYNC-04, SYNC-05; sketch 021 R4_Page)', () => {
  it('nothing waiting: the tick, "Up to date", "Nothing to send." and Send now, outline', async () => {
    const repository = await joinedDevice(fakeCentral());
    const { transport } = controlled(fakeCentral());
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    const block = container.querySelector('.sc-state');
    expect(container.querySelector('h1.sc-h1').nextElementSibling).toBe(block);
    expect(block.querySelector('svg.sc-state__mark path').getAttribute('d')).toBe('M5 12.5l4.5 4.5L19 7.5');
    expect(lead(container).textContent).toBe('Up to date');
    expect(detail(container)).toBe('Nothing to send.');
    expect(block.querySelectorAll('button').length).toBe(1);
    expect(stateButton(container).textContent).toBe('Send now');
    expect(stateButton(container).className).toBe('sc-ring sc-btn sc-btn--outline');
    expect(resultText(container)).toBeNull();
  });

  it('3 changes waiting: the ring, "3 changes waiting", the saved line and Send now, filled', async () => {
    const central = fakeCentral();
    const repository = await joinedDevice(central);
    await saveThree(repository);
    const { transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    expect(lead(container).textContent).toBe('3 changes waiting');
    expect(detail(container)).toBe('Saved on this device, not yet sent.');
    expect(container.querySelector('.sc-state svg.sc-state__mark circle')).not.toBeNull();
    expect(stateButton(container).textContent).toBe('Send now');
    expect(stateButton(container).className).toBe('sc-ring sc-btn');
  });

  it('a press sends what waits: "Sent 3 changes.", the block Up to date with "Last sent HH:MM.", the Lead has focus and the notice says it once', async () => {
    const central = fakeCentral();
    const repository = await joinedDevice(central);
    await saveThree(repository);
    const { transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    expect(document.activeElement).toBe(container.querySelector('h1.sc-h1'));

    await act(async () => stateButton(container).click());
    await settled(() => resultText(container) !== null);
    expect(resultText(container)).toBe('Sent 3 changes.');
    expect(lead(container).textContent).toBe('Up to date');
    expect(detail(container)).toMatch(/^Last sent \d\d:\d\d\.$/);
    expect(stateButton(container).textContent).toBe('Send now');
    expect(stateButton(container).className).toBe('sc-ring sc-btn sc-btn--outline');
    expect(document.activeElement).toBe(lead(container));
    expect(notice(container)).toBe('Sent 3 changes.');
  });

  it('a press with 1 change waiting says "Sent 1 change." (singular)', async () => {
    const central = fakeCentral();
    const repository = await joinedDevice(central);
    const [recipe] = await repository.listRecipes();
    await repository.saveRecipe({ ...recipe, name: 'One recipe renamed on this device' });
    const { transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container)?.textContent === '1 change waiting');
    await act(async () => stateButton(container).click());
    await settled(() => resultText(container) !== null);
    expect(resultText(container)).toBe('Sent 1 change.');
  });

  it('a press with nothing waiting says "Nothing to send. Checked HH:MM." and the block keeps "Nothing to send."', async () => {
    const repository = await joinedDevice(fakeCentral());
    const { transport } = controlled(fakeCentral());
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    await act(async () => stateButton(container).click());
    await settled(() => resultText(container) !== null);
    expect(resultText(container)).toMatch(/^Nothing to send\. Checked \d\d:\d\d\.$/);
    expect(lead(container).textContent).toBe('Up to date');
    expect(detail(container)).toBe('Nothing to send.');
    expect(document.activeElement).toBe(lead(container));
    expect(notice(container)).toMatch(/^Nothing to send\. Checked \d\d:\d\d\.$/);
  });

  it('a run held open past the delay reads "Sending" over "Sending 3 changes." until it is released (sendingCount is passed)', async () => {
    const central = fakeCentral();
    const repository = await joinedDevice(central);
    await saveThree(repository);
    const { control, transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    let release;
    control.hold = new Promise((resolve) => (release = resolve));
    await act(async () => stateButton(container).click());
    await act(async () => new Promise((resolve) => setTimeout(resolve, SENDING_DELAY_MS + 100)));
    await settled(() => lead(container).textContent === 'Sending');
    expect(detail(container)).toBe('Sending 3 changes.');
    expect(stateButton(container).textContent).toBe('Sending');
    expect(stateButton(container).getAttribute('aria-busy')).toBe('true');
    control.hold = null;
    await act(async () => release());
    await settled(() => resultText(container) !== null);
    expect(resultText(container)).toBe('Sent 3 changes.');
  });

  it('a second press while one run is in hand starts nothing more', async () => {
    const central = fakeCentral();
    const repository = await joinedDevice(central);
    await saveThree(repository);
    const requests = [];
    const { control, transport: inner } = controlled(central);
    const transport = async (path, init) => {
      requests.push(`${init?.method ?? 'GET'} ${path.split('?')[0]}`);
      return inner(path, init);
    };
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    requests.length = 0;
    let release;
    control.hold = new Promise((resolve) => (release = resolve));
    await act(async () => stateButton(container).click());
    await act(async () => stateButton(container).click());
    control.hold = null;
    await act(async () => release());
    await settled(() => resultText(container) !== null);
    expect(requests.filter((request) => request.startsWith('POST'))).toHaveLength(1);
  });
});

describe("Couldn't check on This device (Mark's decision of 2026-12-16; couldnt-check.html)", () => {
  const TRIES = 'Sprinkles will try again. Changes from other devices may not be here yet.';

  async function failedDevice({ checkedAt }) {
    const central = fakeCentral();
    const repository = await joinedDevice(central);
    await repository.recordSyncOutcome({ failed: true, ...(checkedAt === undefined ? {} : { lastCheckedAt: checkedAt }) });
    return { central, repository };
  }

  it('the stored failed state, the last check earlier the same day: the lead, "Last checked HH:MM." and Check now, filled, on the first render', async () => {
    const at = new Date();
    at.setHours(12, 5, 0, 0);
    const { central, repository } = await failedDevice({ checkedAt: at.getTime() });
    const { transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    expect(lead(container).textContent).toBe("Couldn't check for changes");
    expect(detail(container)).toBe(`${TRIES} Last checked 12:05.`);
    expect(stateButton(container).textContent).toBe('Check now');
    expect(stateButton(container).className).toBe('sc-ring sc-btn');
    // The attention mark: the exclamation (one stroke and one dot).
    const mark = container.querySelector('.sc-state svg.sc-state__mark');
    expect(mark.querySelectorAll('path').length).toBe(1);
    expect(mark.querySelectorAll('circle').length).toBe(1);
    expect(resultText(container)).toBeNull();
  });

  it('with the last check on an earlier day the line ends "Last checked D Mon."', async () => {
    const at = new Date();
    at.setDate(at.getDate() - 3);
    at.setHours(13, 40, 0, 0);
    const { central, repository } = await failedDevice({ checkedAt: at.getTime() });
    const { transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][at.getMonth()];
    expect(detail(container)).toBe(`${TRIES} Last checked ${at.getDate()} ${month}.`);
  });

  it('with no check on record the line has its two sentences only', async () => {
    const { central, repository } = await failedDevice({ checkedAt: undefined });
    await repository.recordSyncOutcome({ lastCheckedAt: null });
    const { transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    expect(detail(container)).toBe(TRIES);
    expect(stateButton(container).textContent).toBe('Check now');
  });

  it('a press whose run fails again gives no Result line, leaves the block as it is and puts focus on the Lead', async () => {
    const at = new Date();
    at.setHours(13, 40, 0, 0);
    const { central, repository } = await failedDevice({ checkedAt: at.getTime() });
    const { control, transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    control.failPull = true;
    await act(async () => stateButton(container).click());
    await settled(() => document.activeElement === lead(container));
    expect(resultText(container)).toBeNull();
    expect(notice(container)).toBe('');
    expect(lead(container).textContent).toBe("Couldn't check for changes");
    expect(detail(container)).toBe(`${TRIES} Last checked 13:40.`);
    expect(stateButton(container).textContent).toBe('Check now');
    expect(stateButton(container).getAttribute('aria-busy')).toBeNull();
  });

  it('a press whose run goes through gives "Nothing to send. Checked HH:MM." and the block reads Up to date with Send now, outline', async () => {
    const { central, repository } = await failedDevice({ checkedAt: Date.now() - 3600000 });
    const { transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    await act(async () => stateButton(container).click());
    await settled(() => lead(container).textContent === 'Up to date');
    expect(resultText(container)).toMatch(/^Nothing to send\. Checked \d\d:\d\d\.$/);
    expect(detail(container)).toBe('Nothing to send.');
    expect(stateButton(container).textContent).toBe('Send now');
    expect(stateButton(container).className).toBe('sc-ring sc-btn sc-btn--outline');
    expect(document.activeElement).toBe(lead(container));
  });

  it('a Save while the check is failing turns the block to "Couldn\'t send 1 change" with Send now', async () => {
    const { central, repository } = await failedDevice({ checkedAt: Date.now() - 3600000 });
    const { transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container)?.textContent === "Couldn't check for changes");
    const [recipe] = await repository.listRecipes();
    await act(async () => {
      await repository.saveRecipe({ ...recipe, name: 'A recipe renamed while the check fails' });
    });
    await settled(() => lead(container).textContent === "Couldn't send 1 change");
    expect(detail(container)).toBe('Sprinkles will try again. Your changes are safe on this device.');
    expect(stateButton(container).textContent).toBe('Send now');
    expect(stateButton(container).className).toBe('sc-ring sc-btn');
  });
});
