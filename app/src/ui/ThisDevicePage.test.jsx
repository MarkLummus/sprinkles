// @vitest-environment jsdom
//
// 16-11 (STORE-04, D-08) and 17-11 (SYNC-05, SIGN-04, CLASH-02, CLASH-03, SYNC-08): the This device page as sketch
// 021's R4_Page draws it (this-device-page.html, couldnt-check.html, this-device-under-724.html). The behind block
// reads the two contexts the Shell fills, so those tests give it their values directly: the Shell's own behaviour
// (the status item, the region, the count) is in Shell.behind.test.jsx. The rest runs over the real provider: a
// joined device on a real IndexedDB (fake-indexeddb) and one fake central store (tests/fake-central.js), so the
// engine's own states and answers are what the page shows.
import { fittingDraft, fittingEdit } from '../../tests/kept-drafts.js';
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router';

// The page and the provider read the repository through its module; the test points that at the one repository
// over its own database.
const box = vi.hoisted(() => ({ repo: null }));
vi.mock('../store/repository.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, repository: new Proxy({}, { get: (_, key) => box.repo[key] }) };
});

// Sign in again writes every kept draft before it leaves: the flush answers as the test says.
const flushControl = vi.hoisted(() => ({ impl: async () => true }));
vi.mock('./useKeptDraft.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, flushAllKeptDrafts: (...args) => flushControl.impl(...args) };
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
import { locks as nodeLocks } from 'node:worker_threads';
import { ThisDevicePage } from './ThisDevicePage.jsx';
import { Shell } from './Shell.jsx';
import { createEditingPlace, editingPlace } from './editingPlace.js';
import { CatalogFixture } from './catalog.fixtures.jsx';
import { DeviceStateContext } from './deviceStateContext.js';
import { DeviceStateProvider } from './DeviceState.jsx';
import { ShellImportContext, ShellUpdateContext } from './shellUpdate.js';
import { FirstCopyContext } from './firstCopyContext.js';
import { FirstCopyPanel } from './FirstCopyPanel.jsx';
import { SENDING_DELAY_MS, unsentRowWords } from '../domain/syncState.js';
import { dayMonthWords } from '../domain/batch.js';
import { blankCreateDraft, buildDraftRecord } from '../domain/draft.js';
import { codeFromVersionId } from '../domain/sheetCode.js';
import { readAllRules } from '../styles/css-source.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let current = null;
beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  // The page reads the kept drafts in every state (261225-041), so even a test with no records has a repository.
  box.repo = createRepository();
  flushControl.impl = async () => true;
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
  offered = shown,
  busy = false,
  press = async () => {},
  known = true,
  waiting = 0,
  provider = true,
  sync,
  run,
} = {}) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  await act(async () => {
    const page = (
      <ShellUpdateContext value={{ shown, offered, busy, refused: false, press }}>
        <ThisDevicePage />
      </ShellUpdateContext>
    );
    root.render(
      <MemoryRouter initialEntries={['/this-device']}>
        {provider ? <DeviceStateContext value={{ behind, waiting, known, sync, run }}>{page}</DeviceStateContext> : page}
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
  const control = { hold: null, failPull: false, redirect: false, offline: false, requests: [] };
  const transport = async (path, init) => {
    control.requests.push(path.split('?')[0]);
    if (control.hold) await control.hold;
    // A lost connection throws, as fetch does; a sign-in that ran out answers an opaque redirect.
    if (control.offline) throw new TypeError('Failed to fetch');
    if (control.redirect) return { type: 'opaqueredirect', status: 0, ok: false, headers: new Headers() };
    if (control.failPull && path.startsWith('/api/changes') && (init?.method ?? 'GET') === 'GET') {
      return new Response('<html><body>Service unavailable</body></html>', { status: 503, headers: { 'Content-Type': 'text/html' } });
    }
    return central(path, init);
  };
  return { control, transport };
}

// Plan 17-13 moved the provider-backed tests below. The provider's open run sends what waits and clears a stored
// failed state, so a test that reads the words a device opens with mounts with the sync lease held for another owner
// (`held`): jsdom has no navigator.locks, so the engine takes the lease row, finds it held and ends the open run busy
// at once, with no request, no flag set and no further run. A test that then wants a run of its own calls
// releaseSyncLease first. A test that makes its own states through a run waits for the open run's end instead
// (openRunEnded), and only then saves and presses.
const OTHER_TAB = 'another tab';

async function mountOnDevice({ repository, transport, navigate, held = false }) {
  box.repo = repository;
  if (held) expect(await repository.takeSyncLease(OTHER_TAB, Date.now(), 60000)).toBe(true);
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

// The open run on a device that is not held ends ok and records the time of its check; its GET /api/changes has been
// answered by then and the engine's run is at its end.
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

const lead = (container) => container.querySelector('.sc-state .sc-lead');
const detail = (container) => container.querySelector('.sc-state .sc-body')?.textContent;
const resultText = (container) => container.querySelector('.sc-state .sc-result')?.textContent ?? null;
const notice = (container) => container.querySelector('.page-status')?.textContent;
const stateButton = (container) => container.querySelector('.sc-state button');
// What a maker sees: the text with every visually hidden element taken out.
const seenText = (container) => {
  const copy = container.cloneNode(true);
  copy.querySelectorAll('.visually-hidden').forEach((element) => element.remove());
  return copy.textContent;
};
const politeWith = (container, words) => [...container.querySelectorAll('[aria-live="polite"]')].filter((element) => element.textContent.includes(words));
const NOTHING_WORDS = /Nothing to send\./g;
const timesSeen = (container) => (seenText(container).match(NOTHING_WORDS) ?? []).length;
// A press's answer: seen once, in the Result line, and heard once from the page's unseen notice, with no card.
const expectAnswerOnce = (container) => {
  const words = resultText(container);
  expect(seenText(container).split(words)).toHaveLength(2);
  expect(container.querySelector('.page-status')).toBeNull();
  const heard = politeWith(container, words);
  expect(heard).toHaveLength(1);
  expect(heard[0].matches('.page-status-anchor > p.visually-hidden[role="status"]')).toBe(true);
};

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
    const container = await mountOnDevice({ repository, transport, held: true }); // plan 17-13 moved this test: the words a device opens with
    await settled(() => lead(container));
    expect(lead(container).textContent).toBe('3 changes waiting');
    expect(detail(container)).toBe('Saved on this device, not yet sent.');
    expect(container.querySelector('.sc-state svg.sc-state__mark circle')).not.toBeNull();
    expect(stateButton(container).textContent).toBe('Send now');
    expect(stateButton(container).className).toBe('sc-ring sc-btn');
  });

  it('a press sends what waits: "Sent 3 changes.", the block Up to date with "Last sent HH:MM.", the Lead has focus and the hidden line says it once, with no card (press-answer-once)', async () => {
    const central = fakeCentral();
    const repository = await joinedDevice(central);
    const { transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    expect(document.activeElement).toBe(container.querySelector('h1.sc-h1'));
    // Plan 17-13 moved this test: the open run ends with nothing waiting, then the changes are saved and Send now is
    // pressed with no wait between, so "Sent 3 changes." is the press's own run.
    await openRunEnded(repository);
    await saveThree(repository);

    await act(async () => stateButton(container).click());
    await settled(() => resultText(container) !== null);
    expect(resultText(container)).toBe('Sent 3 changes.');
    expect(lead(container).textContent).toBe('Up to date');
    expect(detail(container)).toMatch(/^Last sent \d\d:\d\d\.$/);
    expect(stateButton(container).textContent).toBe('Send now');
    expect(stateButton(container).className).toBe('sc-ring sc-btn sc-btn--outline');
    expect(document.activeElement).toBe(lead(container));
    expectAnswerOnce(container);
  });

  it('a press with 1 change waiting says "Sent 1 change." (singular)', async () => {
    const central = fakeCentral();
    const repository = await joinedDevice(central);
    const { transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    // Plan 17-13 moved this test: the open run ends first, then the one change is saved and sent by the press.
    await openRunEnded(repository);
    const [recipe] = await repository.listRecipes();
    await repository.saveRecipe({ ...recipe, name: 'One recipe renamed on this device' });
    await act(async () => stateButton(container).click());
    await settled(() => resultText(container) !== null);
    expect(resultText(container)).toBe('Sent 1 change.');
  });

  it('a never-sent device, Send now with nothing waiting: the Result line says it once, no line and no card (nothing-to-send-once)', async () => {
    const repository = await joinedDevice(fakeCentral());
    const { transport } = controlled(fakeCentral());
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    await openRunEnded(repository); // plan 17-13 moved this test: the press comes after the open run's end
    await act(async () => stateButton(container).click());
    await settled(() => resultText(container) !== null);
    expect(resultText(container)).toMatch(/^Nothing to send\. Checked \d\d:\d\d\.$/);
    expect(lead(container).textContent).toBe('Up to date');
    expect(document.activeElement).toBe(lead(container));
    expect(detail(container) ?? '').toBe('');
    expect(timesSeen(container)).toBe(1);
    expect(container.querySelector('.page-status')).toBeNull();
    const heard = politeWith(container, resultText(container));
    expect(heard.length).toBe(1);
    expect(heard[0].matches('.page-status-anchor > p.visually-hidden[role="status"]')).toBe(true);
  });

  it('a run held open past the delay reads "Sending" over "Sending 3 changes." until it is released (sendingCount is passed)', async () => {
    const central = fakeCentral();
    const repository = await joinedDevice(central);
    const { control, transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    await openRunEnded(repository); // plan 17-13 moved this test: the changes are saved after the open run's end
    await saveThree(repository);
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
    const requests = [];
    const { control, transport: inner } = controlled(central);
    const transport = async (path, init) => {
      requests.push(`${init?.method ?? 'GET'} ${path.split('?')[0]}`);
      return inner(path, init);
    };
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    await openRunEnded(repository); // plan 17-13 moved this test: the open run ends before the changes are saved and the count starts
    await saveThree(repository);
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
    const container = await mountOnDevice({ repository, transport, held: true }); // plan 17-13 moved this test: a stored failed state read at open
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
    const container = await mountOnDevice({ repository, transport, held: true }); // plan 17-13 moved this test: a stored failed state read at open
    await settled(() => lead(container));
    const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][at.getMonth()];
    expect(detail(container)).toBe(`${TRIES} Last checked ${at.getDate()} ${month}.`);
  });

  it('with no check on record the line has its two sentences only', async () => {
    const { central, repository } = await failedDevice({ checkedAt: undefined });
    await repository.recordSyncOutcome({ lastCheckedAt: null });
    const { transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport, held: true }); // plan 17-13 moved this test: a stored failed state read at open
    await settled(() => lead(container));
    expect(detail(container)).toBe(TRIES);
    expect(stateButton(container).textContent).toBe('Check now');
  });

  it('a press whose run fails again gives no Result line, leaves the block as it is and puts focus on the Lead', async () => {
    const at = new Date();
    at.setHours(13, 40, 0, 0);
    const { central, repository } = await failedDevice({ checkedAt: at.getTime() });
    const { control, transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport, held: true }); // plan 17-13 moved this test: a stored failed state read at open
    await settled(() => lead(container));
    control.failPull = true;
    await repository.releaseSyncLease(OTHER_TAB); // plan 17-13 moved this test: the press is meant to run
    await act(async () => stateButton(container).click());
    await settled(() => document.activeElement === lead(container));
    expect(resultText(container)).toBeNull();
    expect(notice(container)).toBe('');
    expect(lead(container).textContent).toBe("Couldn't check for changes");
    expect(detail(container)).toBe(`${TRIES} Last checked 13:40.`);
    expect(stateButton(container).textContent).toBe('Check now');
    expect(stateButton(container).getAttribute('aria-busy')).toBeNull();
  });

  it('a press whose run goes through gives "Nothing to send. Checked HH:MM." and the block reads Up to date with Send now, outline, the words once (nothing-to-send-once)', async () => {
    const { central, repository } = await failedDevice({ checkedAt: Date.now() - 3600000 });
    const { transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport, held: true }); // plan 17-13 moved this test: a stored failed state read at open
    await settled(() => lead(container));
    await repository.releaseSyncLease(OTHER_TAB); // plan 17-13 moved this test: the press is meant to run
    await act(async () => stateButton(container).click());
    await settled(() => lead(container).textContent === 'Up to date');
    expect(resultText(container)).toMatch(/^Nothing to send\. Checked \d\d:\d\d\.$/);
    expect(detail(container) ?? '').toBe('');
    expect(timesSeen(container)).toBe(1);
    expect(container.querySelector('.page-status')).toBeNull();
    expect(stateButton(container).textContent).toBe('Send now');
    expect(stateButton(container).className).toBe('sc-ring sc-btn sc-btn--outline');
    expect(document.activeElement).toBe(lead(container));
  });

  it('a Save while the check is failing turns the block to "Couldn\'t send 1 change" with Send now', async () => {
    const { central, repository } = await failedDevice({ checkedAt: Date.now() - 3600000 });
    const { transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport, held: true }); // plan 17-13 moved this test: a stored failed state read at open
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

describe('the Result line follows the State block (bug-sync-result-line-outlives-its-state)', () => {
  const NO_CONNECTION = 'No connection. Changes stay on this device.';

  // A joined device whose open run has ended, so a press is its own run.
  async function readyDevice() {
    const central = fakeCentral();
    const repository = await joinedDevice(central);
    const { control, transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport });
    await settled(() => lead(container));
    await openRunEnded(repository);
    return { repository, control, container };
  }

  it('offline, Send now: Offline over the no-connection line; once a run goes through the block reads Up to date with no Result line and no card (press-answer-once)', async () => {
    const { control, container } = await readyDevice();
    control.offline = true;
    await act(async () => stateButton(container).click());
    await settled(() => lead(container).textContent === 'Offline');
    await settled(() => resultText(container) !== null);
    expect(resultText(container)).toBe(NO_CONNECTION);
    expectAnswerOnce(container);

    control.offline = false;
    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    await settled(() => lead(container).textContent === 'Up to date');
    expect(resultText(container)).toBeNull();
    expect(container.querySelector('.sc-state .sc-result')).toBeNull();
    expect(seenText(container)).not.toContain(NO_CONNECTION);
  });

  it('a press that went through, then a run that ends Couldn\'t check for changes: no Result line', async () => {
    const { control, container } = await readyDevice();
    await act(async () => stateButton(container).click());
    await settled(() => resultText(container) !== null);
    expect(resultText(container)).toMatch(/^Nothing to send\. Checked \d\d:\d\d\.$/);

    control.failPull = true;
    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    await settled(() => lead(container).textContent === "Couldn't check for changes");
    expect(resultText(container)).toBeNull();

    // Once gone it does not come back when the Lead returns.
    control.failPull = false;
    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    await settled(() => lead(container).textContent === 'Up to date');
    expect(resultText(container)).toBeNull();
  });

  it('a device that has sent: the nothing answer stands under Last sent HH:MM., with no card (press-answer-once)', async () => {
    const { repository, container } = await readyDevice();
    const [recipe] = await repository.listRecipes();
    await repository.saveRecipe({ ...recipe, name: 'One recipe renamed on this device' });
    await act(async () => stateButton(container).click());
    await settled(() => resultText(container) === 'Sent 1 change.');
    await act(async () => stateButton(container).click());
    await settled(() => /^Nothing to send\./.test(resultText(container) ?? ''));
    expect(detail(container)).toMatch(/^Last sent \d\d:\d\d\.$/);
    expectAnswerOnce(container);
  });

  it('a press that goes through, then a press whose run fails within five seconds: no Result line and the first answer does not come back as a card (press-answer-once)', async () => {
    const { control, container } = await readyDevice();
    await act(async () => stateButton(container).click());
    await settled(() => /^Nothing to send\./.test(resultText(container) ?? ''));

    control.failPull = true;
    await act(async () => stateButton(container).click());
    await settled(() => lead(container).textContent === "Couldn't check for changes" && document.activeElement === lead(container));
    expect(resultText(container)).toBeNull();
    expect(seenText(container)).not.toContain('Nothing to send.');
  });

  it('a never-sent device: the Result line leaves within the notice\'s five seconds and no card shows; back at Up to date the line says it once (nothing-to-send-once)', async () => {
    const { control, container } = await readyDevice();
    await act(async () => stateButton(container).click());
    await settled(() => /^Nothing to send\./.test(resultText(container) ?? ''));

    control.failPull = true;
    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    await settled(() => lead(container).textContent === "Couldn't check for changes");
    expect(resultText(container)).toBeNull();
    expect(seenText(container)).not.toContain('Nothing to send.');

    control.failPull = false;
    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    await settled(() => lead(container).textContent === 'Up to date');
    expect(detail(container)).toBe('Nothing to send.');
    expect(timesSeen(container)).toBe(1);
  });

  it('a press that went through keeps its Result line while the Lead has not changed', async () => {
    const { container } = await readyDevice();
    await act(async () => stateButton(container).click());
    await settled(() => resultText(container) !== null);
    const line = resultText(container);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 60)));
    expect(lead(container).textContent).toBe('Up to date');
    expect(resultText(container)).toBe(line);
  });
});

// ---- Plan 17-11 task 2: To look at, the policy link, the words and Update below 724 ----------------------------

const coconut = structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === 'coconut'));
const keptItem = (keptId, tbl, id, why, seq) => ({ kind: 'kept', keptId, tbl, id, why, seq, body: '{}', clearedAt: null });
const withClock = async (ms, work) => {
  const spy = vi.spyOn(Date, 'now').mockReturnValue(ms);
  try {
    return await work();
  } finally {
    spy.mockRestore();
  }
};

// The To look at entries a pull and a refused send leave, each at a time of its own, so the list's order is the
// store's: unsent 4000, late 3000, setAside 2000, clash 1000 (newest first). `kinds` picks which are made.
async function makeEntries(repository, kinds) {
  const { versions, batches } = coconut;
  box.repo = repository;
  if (kinds.includes('clash')) {
    await withClock(1000, () => repository.applyPulled({ items: [keptItem('k-clash', 'batches', batches[0].id, 'clash', 20)], cursor: 20, next: false }));
  }
  if (kinds.includes('late')) {
    await withClock(3000, () => repository.applyPulled({ items: [keptItem('k-late', 'versions', versions[0].id, 'late-batch', 21)], cursor: 21, next: false }));
  }
  if (kinds.includes('unsent')) {
    const edited = { ...structuredClone(versions[1]), sheetTitle: 'Refused words' };
    await repository.saveVersion(edited);
    await withClock(4000, () =>
      repository.applySent([{ tbl: 'versions', id: edited.id, opKey: 'op', body: JSON.stringify(edited) }], [{ opKey: 'op', outcome: 'refused', reason: 'sheetcode' }]),
    );
  }
  if (kinds.includes('setAside')) {
    await withClock(2000, () =>
      repository.applyPulled({ items: [{ kind: 'record', tbl: 'recipes', id: 'r-bad', rev: 1, seq: 22, body: JSON.stringify({ id: 'r-bad', name: 'Bad one' }) }], cursor: 22, next: false }),
    );
  }
}

async function deviceWithEntries(kinds) {
  const central = fakeCentral();
  const repository = await joinedDevice(central);
  await makeEntries(repository, kinds);
  const { transport } = controlled(central);
  // Plan 17-13 moved these tests: an open run would resend the refused edit and clear its note, so the sync lease is held.
  return mountOnDevice({ repository, transport, held: true });
}

const rows = (container) => [...container.querySelectorAll('.sc-entries > li.sc-entry')];
const whatOf = (row) => row.querySelector('.sc-entry__what').textContent;
const linkOf = (row) => row.querySelector('a');
const clearOf = (row) => [...row.querySelectorAll('button')].find((button) => button.textContent === 'Clear');

const CLASH_LINE = 'Changed on two devices. The last change was kept; the other is saved as a copy.';
const LATE_LINE = 'Edit arrived late. Version 1 has a batch, so it stays as it was. The edit is saved as a copy.';
const UNSENT_LINE = 'Could not be sent. Everything else went. It is still on this device.';
const SET_ASIDE_LINE = 'Came from another device but could not be added here. Everything else came.';

describe('To look at on This device (CLASH-02, CLASH-03, SYNC-08; this-device-page.html)', () => {
  it("a clash, a late-batch, an unsent and a set-aside entry each render the board's two lines; the first three have Open to the record's route, the set-aside none; every entry has Clear", async () => {
    const container = await deviceWithEntries(['clash', 'late', 'unsent', 'setAside']);
    await settled(() => rows(container).length === 4);
    const [unsent, late, setAside, clash] = rows(container);
    const route = `/notebook/${coconut.recipe.id}`;

    expect(whatOf(clash)).toBe(`Batch ${dayMonthWords(coconut.batches[0].churn.churnDate)}, ${coconut.recipe.name}`);
    expect(clash.querySelector('.sc-body').textContent).toBe(CLASH_LINE);
    expect(linkOf(clash).textContent).toBe('Open batch');
    expect(linkOf(clash).getAttribute('href')).toBe(`${route}/${coconut.versions[0].id}/batch/${coconut.batches[0].id}`);

    expect(whatOf(late)).toBe(`${coconut.recipe.name}, version 1`);
    expect(late.querySelector('.sc-body').textContent).toBe(LATE_LINE);
    expect(linkOf(late).textContent).toBe('Open version');
    expect(linkOf(late).getAttribute('href')).toBe(`${route}/${coconut.versions[0].id}`);

    expect(whatOf(unsent)).toBe(`${coconut.recipe.name}, version 2`);
    expect(unsent.querySelector('.sc-body').textContent).toBe(UNSENT_LINE);
    expect(linkOf(unsent).textContent).toBe('Open version');
    expect(linkOf(unsent).getAttribute('href')).toBe(`${route}/${coconut.versions[1].id}`);

    expect(whatOf(setAside)).toBe('Bad one');
    expect(setAside.querySelector('.sc-body').textContent).toBe(SET_ASIDE_LINE);
    expect(linkOf(setAside)).toBeNull();

    for (const row of rows(container)) expect(clearOf(row)).toBeDefined();
    expect(container.querySelector('.sc-section > .sc-h2').textContent).toBe('To look at');
    expect(container.querySelector('.sc-state .sc-lead').textContent).toBe('4 things to look at');
    expect(container.querySelector('.sc-state .sc-body').textContent).toBe('Nothing is lost. Each is listed below.');
  });

  it('every link carries tabindex 0 and the entries render as text, never markup (T-17-33)', async () => {
    const container = await deviceWithEntries(['clash', 'setAside']);
    await settled(() => rows(container).length === 2);
    for (const link of container.querySelectorAll('.sc-entries a')) expect(link.getAttribute('tabindex')).toBe('0');
    for (const row of rows(container)) expect(row.querySelector('script, img, b, i')).toBeNull();
  });

  it('entries are listed newest first, as the store answers them', async () => {
    const container = await deviceWithEntries(['clash', 'late', 'unsent', 'setAside']);
    await settled(() => rows(container).length === 4);
    expect(rows(container).map((row) => row.querySelector('.sc-body').textContent)).toEqual([UNSENT_LINE, LATE_LINE, SET_ASIDE_LINE, CLASH_LINE]);
  });

  it('with nothing to look at the section is left out of the markup', async () => {
    const container = await deviceWithEntries([]);
    await settled(() => lead(container));
    expect(container.querySelector('.sc-section')).toBeNull();
    expect(container.querySelector('.sc-entries')).toBeNull();
  });

  it("Clear removes the entry at once and the bar's count drops", async () => {
    const container = await deviceWithEntries(['clash', 'late', 'unsent']);
    await settled(() => rows(container).length === 3 && lead(container).textContent === '3 things to look at');
    const before = rows(container).map(whatOf);
    await act(async () => clearOf(rows(container)[1]).click());
    expect(rows(container).map(whatOf)).toEqual([before[0], before[2]]);
    await settled(() => lead(container).textContent === '2 things to look at');
    // Nothing is deleted: a cleared entry is a note put away, and it does not come back on a read.
    box.repo = box.repo;
    expect((await box.repo.lookAtEntries()).length).toBe(2);
  });

  it("Clear on the first of three moves focus to the next row's first link", async () => {
    const container = await deviceWithEntries(['clash', 'late', 'unsent']);
    await settled(() => rows(container).length === 3);
    const [first, second, third] = rows(container);
    await act(async () => clearOf(first).click());
    await settled(() => rows(container).length === 2);
    expect(document.activeElement).toBe(linkOf(second));
    expect(rows(container)[1]).toBe(third);
  });

  it("Clear on the middle of three moves focus to the next row's first link, not the previous row's", async () => {
    const container = await deviceWithEntries(['clash', 'late', 'unsent']);
    await settled(() => rows(container).length === 3);
    const [, second, third] = rows(container);
    await act(async () => clearOf(second).click());
    await settled(() => rows(container).length === 2);
    expect(document.activeElement).toBe(linkOf(third));
  });

  it("Clear on the last of three moves focus to the previous row's first link", async () => {
    const container = await deviceWithEntries(['clash', 'late', 'unsent']);
    await settled(() => rows(container).length === 3);
    const [, second, third] = rows(container);
    await act(async () => clearOf(third).click());
    await settled(() => rows(container).length === 2);
    expect(document.activeElement).toBe(linkOf(second));
  });

  it("a next row with no link (a set-aside record) takes focus on its Clear", async () => {
    const container = await deviceWithEntries(['late', 'setAside', 'clash']);
    await settled(() => rows(container).length === 3);
    const [first, second] = rows(container);
    expect(linkOf(second)).toBeNull();
    await act(async () => clearOf(first).click());
    await settled(() => rows(container).length === 2);
    expect(document.activeElement).toBe(clearOf(second));
  });

  it("Clear on the last entry left removes the section and moves focus to the State block's Lead", async () => {
    const container = await deviceWithEntries(['setAside']);
    await settled(() => rows(container).length === 1);
    await act(async () => clearOf(rows(container)[0]).click());
    await settled(() => container.querySelector('.sc-section') === null);
    expect(document.activeElement).toBe(lead(container));
    await settled(() => lead(container).textContent === 'Up to date');
  });

  // 261226-tis (bug-sync-cleared-row-drops-focus): a row cleared in another window, or taken by a sync, passes its
  // focus on. The clear goes to the store, as such a row leaves, and not through the row's own press.
  const clearElsewhere = async (container, index) => {
    const count = rows(container).length;
    const entry = (await box.repo.lookAtEntries())[index];
    await act(async () => box.repo.clearEntry(entry));
    await settled(() => rows(container).length === count - 1);
  };

  it('a row cleared elsewhere with the focus on its Clear hands it to the next row', async () => {
    const container = await deviceWithEntries(['clash', 'late', 'unsent']);
    await settled(() => rows(container).length === 3);
    const [, second, third] = rows(container);
    await act(async () => clearOf(second).focus());
    await clearElsewhere(container, 1);
    expect(document.activeElement).toBe(linkOf(third));
  });

  it('the last row, cleared elsewhere with the focus on its link, hands it to the previous row', async () => {
    const container = await deviceWithEntries(['clash', 'late', 'unsent']);
    await settled(() => rows(container).length === 3);
    const [, second, third] = rows(container);
    await act(async () => linkOf(third).focus());
    await clearElsewhere(container, 2);
    expect(document.activeElement).toBe(linkOf(second));
  });

  it("the only row, cleared elsewhere with the focus on it, hands it to the State block's Lead", async () => {
    const container = await deviceWithEntries(['setAside']);
    await settled(() => rows(container).length === 1);
    await act(async () => clearOf(rows(container)[0]).focus());
    await clearElsewhere(container, 0);
    expect(document.activeElement).toBe(lead(container));
  });

  it('a next row with no link takes the focus of a row cleared elsewhere on its Clear', async () => {
    const container = await deviceWithEntries(['late', 'setAside', 'clash']);
    await settled(() => rows(container).length === 3);
    const [first, second] = rows(container);
    await act(async () => linkOf(first).focus());
    await clearElsewhere(container, 0);
    expect(document.activeElement).toBe(clearOf(second));
  });

  it('a row cleared elsewhere moves no focus from another row', async () => {
    const container = await deviceWithEntries(['clash', 'late', 'unsent']);
    await settled(() => rows(container).length === 3);
    const link = linkOf(rows(container)[0]);
    await act(async () => link.focus());
    await clearElsewhere(container, 1);
    expect(document.activeElement).toBe(link);
  });

  it('a row cleared elsewhere moves no focus from the page title', async () => {
    const container = await deviceWithEntries(['clash', 'late']);
    await settled(() => rows(container).length === 2);
    await act(async () => linkOf(rows(container)[0]).focus());
    await act(async () => container.querySelector('h1').focus());
    await clearElsewhere(container, 0);
    expect(document.activeElement).toBe(container.querySelector('h1'));
  });

  it('a row that had the focus once, cleared elsewhere with nothing focused now, moves no focus', async () => {
    const container = await deviceWithEntries(['clash', 'late']);
    await settled(() => rows(container).length === 2);
    const link = linkOf(rows(container)[0]);
    await act(async () => link.focus());
    await act(async () => link.blur());
    expect(document.activeElement).toBe(document.body);
    await clearElsewhere(container, 0);
    expect(document.activeElement).toBe(document.body);
  });

  it('the foot holds the link "Privacy and network policy" to /privacy, a library link', async () => {
    const container = await deviceWithEntries(['setAside']);
    await settled(() => rows(container).length === 1);
    const link = container.querySelector('.sc-read > p.sc-body > a.sc-link');
    expect(link.textContent).toBe('Privacy and network policy');
    expect(link.getAttribute('href')).toBe('/privacy');
    expect(link.getAttribute('tabindex')).toBe('0');
    expect(link.getAttribute('data-look')).toBe('app');
    expect(link.parentElement.previousElementSibling.classList.contains('sc-section')).toBe(true);
  });

  it('with nothing to look at the foot link follows the State block', async () => {
    const container = await deviceWithEntries([]);
    await settled(() => lead(container));
    const link = container.querySelector('.sc-read > p.sc-body > a.sc-link');
    expect(link.getAttribute('href')).toBe('/privacy');
    expect(link.parentElement.previousElementSibling.classList.contains('sc-state')).toBe(true);
  });

  it('a device that is behind has no policy link (Phase 16 keeps its block and Update)', async () => {
    const container = await mount({ behind: true, shown: true });
    expect(container.querySelector('a')).toBeNull();
  });

  // 261220-pyf: two tabs of one device. Tab 1 is a second repository over the same database, linked to tab 2's as
  // BroadcastChannel links two tabs.
  it('bug-sync-clear-not-told-to-other-tab: a Clear in another tab drops the entry and the count here, and starts no run here', async () => {
    const central = fakeCentral();
    const tab2 = await joinedDevice(central);
    const tab1 = createRepository();
    const link = (to) => (data) => {
      const copy = structuredClone(data);
      queueMicrotask(() => to.onmessage?.({ data: copy }));
    };
    const end1 = { onmessage: null };
    const end2 = { onmessage: null };
    end1.postMessage = link(end2);
    end2.postMessage = link(end1);
    tab1.connectOtherTabs?.(end1);
    tab2.connectOtherTabs?.(end2);
    await makeEntries(tab2, ['clash', 'late']);
    const { control, transport } = controlled(central);
    const container = await mountOnDevice({ repository: tab2, transport, held: true });
    await settled(() => rows(container).length === 2);
    expect(lead(container).textContent).toBe('2 things to look at');
    await tab2.releaseSyncLease(OTHER_TAB);
    const requests = control.requests.length;

    await tab1.clearEntry((await tab1.lookAtEntries())[0]);
    await settled(() => rows(container).length === 1);
    await settled(() => lead(container).textContent === '1 thing to look at');

    await act(async () => new Promise((resolve) => setTimeout(resolve, 1300)));
    expect(control.requests.length).toBe(requests);
  });
});

describe('the library rules this page needs (K60, K62, sketch 018 decision 47)', () => {
  const LIBRARY = path.join(path.dirname(fileURLToPath(import.meta.url)), 'library');
  const rulesOf = (file) => readAllRules(readFileSync(path.join(LIBRARY, file), 'utf8'));
  const declarations = (rule) =>
    Object.fromEntries(
      rule.declarations
        .split(';')
        .map((entry) => entry.trim())
        .filter(Boolean)
        .map((entry) => [entry.slice(0, entry.indexOf(':')).trim(), entry.slice(entry.indexOf(':') + 1).trim()]),
    );

  it('ReadingLayout.css: a Body after a State block or a section stands var(--gap-l) below it (the board\'s 32)', () => {
    const rule = rulesOf('ReadingLayout.css').find(
      (candidate) => !candidate.media && candidate.selector.includes('.sc-read .sc-state + .sc-body') && candidate.selector.includes('.sc-read .sc-section + .sc-body'),
    );
    expect(rule, 'no foot rule').toBeDefined();
    expect(declarations(rule)).toEqual({ 'margin-top': 'var(--gap-l)' });
  });

  it('EntryRow.css: under 723.98px the list is no wider than the page column', () => {
    const rule = rulesOf('EntryRow.css').find((candidate) => candidate.media?.includes('723.98px') && candidate.selector === '.sc-entries');
    expect(rule, 'no narrow rule').toBeDefined();
    expect(declarations(rule)).toEqual({ 'max-width': '100%' });
  });

  it("EntryRow.css: a word too long for its row breaks in the row's text, at every width", () => {
    const rule = rulesOf('EntryRow.css').find((candidate) => !candidate.media && candidate.selector === '.sc-entry > div');
    expect(rule, 'no rule for the text').toBeDefined();
    expect(declarations(rule)).toEqual({ 'overflow-wrap': 'anywhere' });
  });

  it('StateBlock.css: under 723.98px the block is as wide as its column, never wider than --app-col-page, with the action under the words (decision 47)', () => {
    const narrow = rulesOf('StateBlock.css').filter((candidate) => candidate.media?.includes('723.98px'));
    const block = narrow.find((candidate) => candidate.selector === '.sc-state');
    const action = narrow.find((candidate) => candidate.selector === '.sc-state > .sc-btn');
    expect(declarations(block)).toEqual({
      width: 'auto',
      'max-width': 'var(--app-col-page)',
      display: 'grid',
      'grid-template-columns': 'auto minmax(0, 1fr)',
      'row-gap': 'var(--gap-s)',
    });
    expect(declarations(action)).toEqual({ 'grid-column': '2', 'justify-self': 'start' });
  });
});

describe('This device below 724 (D-16; this-device-under-724.html)', () => {
  let originalMatchMedia;
  function installMatchMedia(width) {
    originalMatchMedia = window.matchMedia;
    window.matchMedia = (query) => ({
      media: query,
      get matches() {
        const max = query.match(/max-width:\s*([\d.]+)px/);
        return max ? width <= Number(max[1]) : false;
      },
      addEventListener() {},
      removeEventListener() {},
    });
  }
  afterEach(() => {
    if (originalMatchMedia === undefined) delete window.matchMedia;
    else window.matchMedia = originalMatchMedia;
    originalMatchMedia = undefined;
  });

  const BEFORE_BUILD = 'This device has an older Sprinkles. Update shows here when it is ready. You can still read.';
  const WITH_BUILD_NARROW = 'This device has an older Sprinkles. Changes are saved here and send after you update. You can still read.';

  it('behind with no build: the first under-724 sentence and no button', async () => {
    installMatchMedia(600);
    const container = await mount({ shown: false, offered: false });
    expect(container.querySelector('.sc-body').textContent).toBe(BEFORE_BUILD);
    expect(container.querySelectorAll('button').length).toBe(0);
  });

  it('behind with a build waiting (offered, though the bar shows no Update): the second sentence and the page\'s own Update, which calls the Shell\'s press', async () => {
    installMatchMedia(600);
    const press = vi.fn(async () => {});
    const container = await mount({ shown: false, offered: true, press });
    expect(container.querySelector('.sc-body').textContent).toBe(WITH_BUILD_NARROW);
    const buttons = [...container.querySelectorAll('button')];
    expect(buttons.map((button) => button.textContent)).toEqual(['Update']);
    await act(async () => buttons[0].click());
    expect(press).toHaveBeenCalledTimes(1);
  });

  it('at 723.98 the cut is the same; at 724 the approved sentences with "and export" stand', async () => {
    installMatchMedia(724);
    const container = await mount({ shown: false, offered: false });
    expect(container.querySelector('.sc-body').textContent).toBe(WITHOUT_BUILD);
  });
});

// ---- Plan 17-11 task 3: Sign in again, and the Too old panel below 724 -----------------------------------------

describe('Sign in again on This device (SIGN-04; this-device-page.html, K57, N29)', () => {
  const SIGNED_OUT_LINE = 'Your sign-in ran out. Your changes are safe on this device and send once you sign in.';
  const REFUSED = 'This version is open in another tab. Save or cancel it there before signing in.';

  // A device with 3 changes waiting whose sign-in has run out: a press of Send now met the redirect.
  async function signedOutDevice() {
    const central = fakeCentral();
    const repository = await joinedDevice(central);
    await saveThree(repository);
    const { control, transport } = controlled(central);
    const navigate = vi.fn();
    // Plan 17-13 moved these tests: the open run is held off (the sync lease is held for another owner) so the device
    // opens with its 3 changes waiting, and the lease is let go before the press that is meant to run.
    const container = await mountOnDevice({ repository, transport, navigate, held: true });
    await settled(() => lead(container));
    control.redirect = true;
    await repository.releaseSyncLease(OTHER_TAB);
    await act(async () => stateButton(container).click());
    await settled(() => lead(container).textContent === 'Sign in again');
    return { central, repository, control, container, navigate };
  }

  it('signed out: the block says Sign in again with the board\'s line and the button Sign in again, filled', async () => {
    const { container } = await signedOutDevice();
    expect(detail(container)).toBe(SIGNED_OUT_LINE);
    expect(stateButton(container).textContent).toBe('Sign in again');
    expect(stateButton(container).className).toBe('sc-ring sc-btn');
    // Nothing waiting is lost by it, and the page does not call it Offline.
    expect(resultText(container)).toBeNull();
  });

  it('the press, with the sign-in out, writes every kept draft and then leaves for the sign-in page with the signin parameter; nothing waiting is lost', async () => {
    const { repository, control, container, navigate } = await signedOutDevice();
    const order = [];
    flushControl.impl = async () => {
      order.push('flush');
      return true;
    };
    navigate.mockImplementation(() => order.push('navigate'));
    const waitingBefore = await repository.waitingCount();
    await act(async () => stateButton(container).click());
    await settled(() => navigate.mock.calls.length === 1);
    expect(navigate).toHaveBeenCalledWith('/this-device?signin');
    expect(order).toEqual(['flush', 'navigate']);
    expect(await repository.waitingCount()).toBe(waitingBefore);
    expect(waitingBefore).toBe(3);
    expect(control.requests.at(-1)).toBe('/api/state');
  });

  it('the press with a kept draft that cannot be written does not leave: the refusal is said through the notice and nothing is lost (K57)', async () => {
    const { repository, container, navigate } = await signedOutDevice();
    flushControl.impl = async () => false;
    await act(async () => stateButton(container).click());
    await settled(() => notice(container) === REFUSED);
    expect(navigate).not.toHaveBeenCalled();
    expect(lead(container).textContent).toBe('Sign in again');
    expect(await repository.waitingCount()).toBe(3);
  });

  it('a flush that throws is the same refusal', async () => {
    const { container, navigate } = await signedOutDevice();
    flushControl.impl = async () => {
      throw new Error('the store refused');
    };
    await act(async () => stateButton(container).click());
    await settled(() => notice(container) === REFUSED);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('a second press while the first is in hand asks nothing more', async () => {
    const { control, container, navigate } = await signedOutDevice();
    let release;
    control.hold = new Promise((resolve) => (release = resolve));
    control.requests.length = 0;
    await act(async () => stateButton(container).click());
    await act(async () => stateButton(container).click());
    control.hold = null;
    await act(async () => release());
    await settled(() => navigate.mock.calls.length === 1);
    expect(control.requests.filter((request) => request === '/api/state')).toHaveLength(1);
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('the press offline leaves the page where it is, runs once, and the block reads Offline (N29)', async () => {
    const { repository, control, container, navigate } = await signedOutDevice();
    control.redirect = false;
    control.offline = true;
    control.requests.length = 0;
    await act(async () => stateButton(container).click());
    await settled(() => lead(container).textContent === 'Offline');
    expect(navigate).not.toHaveBeenCalled();
    expect(await repository.waitingCount()).toBe(3);
    // The first answer was a lost connection, so the run was the one try of its own: GET /api/state, then the run's
    // pull with its three tries (the waits are passed).
    expect(control.requests.filter((request) => request === '/api/state')).toHaveLength(1);
    expect(control.requests.filter((request) => request === '/api/changes')).toHaveLength(3);
    expect(resultText(container)).toBe('No connection. Changes stay on this device.');
  });

  it('the press with the sign-in back runs and sends what waits: the answer in the Result line only (press-answer-once)', async () => {
    const { repository, control, container, navigate } = await signedOutDevice();
    control.redirect = false;
    await act(async () => stateButton(container).click());
    await settled(() => lead(container).textContent === 'Up to date');
    expect(navigate).not.toHaveBeenCalled();
    expect(await repository.waitingCount()).toBe(0);
    expect(resultText(container)).toBe('Sent 3 changes.');
    expectAnswerOnce(container);
    expect(stateButton(container).textContent).toBe('Send now');
  });

  it('Sign in again never discards a waiting change or a kept draft: no repository write of its own runs before the flush', async () => {
    const { repository, container } = await signedOutDevice();
    const writes = ['saveRecipe', 'saveVersion', 'saveBatch', 'deleteDraft', 'clearEntry'].map((name) => vi.spyOn(repository, name));
    flushControl.impl = async () => false;
    await act(async () => stateButton(container).click());
    await settled(() => notice(container) !== '');
    for (const write of writes) expect(write).not.toHaveBeenCalled();
  });
});

describe('the Too old panel below 724 (D-16; this-device-under-724.html)', () => {
  let originalMatchMedia;
  function installMatchMedia(width) {
    originalMatchMedia = window.matchMedia;
    window.matchMedia = (query) => ({
      media: query,
      get matches() {
        const max = query.match(/max-width:\s*([\d.]+)px/);
        return max ? width <= Number(max[1]) : false;
      },
      addEventListener() {},
      removeEventListener() {},
    });
  }
  afterEach(() => {
    if (originalMatchMedia === undefined) delete window.matchMedia;
    else window.matchMedia = originalMatchMedia;
    originalMatchMedia = undefined;
  });

  async function mountPanel({ width, shown = false, offered = shown, press = async () => {} }) {
    installMatchMedia(width);
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    current = { container, root };
    const context = {
      run: { phase: 'ended', received: null, total: null, end: { end: 'tooOld' } },
      start: () => {},
      retry: () => {},
      signIn: () => {},
      signingIn: false,
      openedAt: '/',
      markJoined: () => {},
      reload: () => {},
      setPanelAddress: () => {},
    };
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/']}>
          <FirstCopyContext value={context}>
            <ShellUpdateContext value={{ shown, offered, busy: false, refused: false, press }}>
              <FirstCopyPanel />
            </ShellUpdateContext>
          </FirstCopyContext>
        </MemoryRouter>,
      );
    });
    return container;
  }

  it('below 724 with no build: "Update shows here when it is ready, then your copy comes." and no button', async () => {
    const container = await mountPanel({ width: 600 });
    expect(container.querySelector('.sc-body').textContent).toBe(
      'This device has an older Sprinkles. Update shows here when it is ready, then your copy comes.',
    );
    expect(container.querySelectorAll('button').length).toBe(0);
  });

  it('below 724 with a build waiting (offered): "Update it, then your copy comes." and its own Update, which calls the Shell\'s press', async () => {
    const press = vi.fn(async () => {});
    const container = await mountPanel({ width: 600, offered: true, press });
    expect(container.querySelector('.sc-body').textContent).toBe('This device has an older Sprinkles. Update it, then your copy comes.');
    const buttons = [...container.querySelectorAll('button')];
    expect(buttons.map((button) => button.textContent)).toEqual(['Update']);
    await act(async () => buttons[0].click());
    expect(press).toHaveBeenCalledTimes(1);
  });

  it('from 724 up the Phase 16 sentence stands, and with a build the same Update and sentence', async () => {
    const container = await mountPanel({ width: 1024 });
    expect(container.querySelector('.sc-body').textContent).toBe(
      'This device has an older Sprinkles. Update shows in the bar when it is ready, then your copy comes.',
    );
    expect(container.querySelectorAll('button').length).toBe(0);
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    const withBuild = await mountPanel({ width: 1024, shown: true });
    expect(withBuild.querySelector('.sc-body').textContent).toBe('This device has an older Sprinkles. Update it, then your copy comes.');
    expect([...withBuild.querySelectorAll('button')].map((button) => button.textContent)).toEqual(['Update']);
  });
});

describe('the signin address helpers moved out of the first copy panel (K58)', () => {
  it('FirstCopyPanel.jsx holds neither function and imports them from signinAddress.js', () => {
    const source = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'FirstCopyPanel.jsx'), 'utf8');
    expect(source).not.toContain('function withSignin');
    expect(source).not.toContain('function partsOf');
    expect(source).toContain("from './signinAddress.js'");
  });
});

// ---- Quick 261218-t4l: Not shown yet, the records a draft or an open pen holds back (sketch 021 decisions 19 to 22) ----
describe('Not shown yet on This device (261218-t4l; change-held-behind-draft.html)', () => {
  const syncState = (over = {}) => ({
    running: false,
    sending: false,
    sendingCount: 0,
    waiting: 0,
    lookAt: 0,
    held: [],
    offline: false,
    signedOut: false,
    failed: false,
    behind: false,
    lastSentAt: null,
    lastCheckedAt: null,
    lastResult: null,
    applied: { revision: 0, recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] },
    ...over,
  });
  const heldEntry = (tbl, id, holder, facts = {}) => ({
    key: `${tbl}:${id}`,
    tbl,
    id,
    holder,
    recipeName: 'Standard Base',
    versionLabel: 'v2',
    ordinal: 2,
    churnDate: null,
    route: { recipeId: 'standard-base', versionId: 'standard-base-v2', batchId: null },
    ...facts,
  });
  const planHeld = () => heldEntry('versions', 'standard-base-v2', { kind: 'plan', versionId: 'standard-base-v2', amendingBatchId: null });
  const amendHeld = () =>
    heldEntry('batches', 'pineapple-batch', { kind: 'amend', versionId: 'pineapple-v1', amendingBatchId: 'pineapple-batch' }, {
      recipeName: 'Pineapple',
      churnDate: '2025-11-12',
      route: { recipeId: 'pineapple', versionId: 'pineapple-v1', batchId: 'pineapple-batch' },
    });
  const editVersionHeld = () =>
    heldEntry('versions', 'olive-v1', { kind: 'edit', versionId: 'olive-v1', amendingBatchId: null }, {
      recipeName: 'Olive Oil',
      ordinal: 1,
      route: { recipeId: 'olive', versionId: 'olive-v1', batchId: null },
    });
  const editRecipeHeld = () =>
    heldEntry('recipes', 'olive', { kind: 'edit', versionId: 'olive-v1', amendingBatchId: null }, {
      recipeName: 'Olive Oil',
      ordinal: null,
      versionLabel: null,
      route: { recipeId: 'olive', versionId: null, batchId: null },
    });

  async function show(sync) {
    box.repo = createRepository();
    return mount({ behind: false, known: true, waiting: sync.waiting, sync, run: async () => {} });
  }
  const rerender = async (sync) => {
    await act(async () => {
      current.root.render(
        <MemoryRouter initialEntries={['/this-device']}>
          <DeviceStateContext value={{ behind: false, waiting: sync.waiting, known: true, sync, run: async () => {} }}>
            <ShellUpdateContext value={{ shown: false, offered: false, busy: false, refused: false, press: async () => {} }}>
              <ThisDevicePage />
            </ShellUpdateContext>
          </DeviceStateContext>
        </MemoryRouter>,
      );
    });
  };
  const headings = (container) => [...container.querySelectorAll('.sc-h2')].map((heading) => heading.textContent);
  const section = (container, title) => [...container.querySelectorAll('.sc-section')].find((one) => one.querySelector('.sc-h2')?.textContent === title);
  const heldRows = (container) => [...section(container, 'Not shown yet').querySelectorAll('li.sc-entry')];
  const penHeld = (key = 'recipes:standard-base') => ({
    ...heldEntry('recipes', 'standard-base', { kind: 'pen', versionId: null, amendingBatchId: null }, { route: { recipeId: 'standard-base', versionId: null, batchId: null } }),
    key,
  });

  it('a hold with a pen and no draft: the ring, the lead, the one-line detail, Send now outline, and one row with Go to draft', async () => {
    const container = await show(syncState({ held: [heldEntry('versions', 'standard-base-v2', { kind: 'pen', versionId: null, amendingBatchId: null })] }));
    const mark = container.querySelector('.sc-state .sc-state__mark');
    expect(mark.querySelectorAll('circle')).toHaveLength(1);
    expect(mark.querySelector('path')).toBeNull();
    expect(lead(container).textContent).toBe('1 change not shown');
    expect(detail(container)).toBe('Nothing is lost. It waits until you save or cancel your draft.');
    expect(stateButton(container).textContent).toBe('Send now');
    expect(stateButton(container).classList.contains('sc-btn--outline')).toBe(true);
    await settled(() => section(container, 'Not shown yet'));
    expect(headings(container)).toEqual(['Not shown yet']);
    const [row] = heldRows(container);
    expect(whatOf(row)).toBe('Standard Base, version 2');
    expect(row.querySelector('.sc-body--quiet').textContent).toBe('Changed on another device.');
    expect(row.querySelectorAll('a')).toHaveLength(1);
    expect(linkOf(row).textContent).toBe('Go to draft');
    expect(linkOf(row).getAttribute('href')).toBe('/notebook/standard-base');
    expect(linkOf(row).getAttribute('tabindex')).toBe('0');
    expect(row.querySelector('button')).toBeNull();
  });

  it('the policy link follows the section', async () => {
    const container = await show(syncState({ held: [penHeld()] }));
    const link = container.querySelector('.sc-read > p.sc-body > a.sc-link');
    expect(link.getAttribute('href')).toBe('/privacy');
    expect(link.parentElement.previousElementSibling).toBe(section(container, 'Not shown yet'));
  });

  it('with nothing held, or no held field, there is no Not shown yet', async () => {
    expect(headings(await show(syncState({ held: [] })))).toEqual([]);
    const missing = syncState();
    delete missing.held;
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    const container = await show(missing);
    expect(container.textContent).not.toContain('Not shown yet');
    expect(lead(container).textContent).toBe('Up to date');
  });

  it('another state keeps the block when something is held as well', async () => {
    const container = await show(syncState({ held: [penHeld()], lookAt: 2 }));
    expect(lead(container).textContent).toBe('2 things to look at');
    expect(headings(container)).toEqual(['Not shown yet']);
  });

  it('a name holding markup characters shows as text', async () => {
    const container = await show(syncState({ held: [penHeld()].map((entry) => ({ ...entry, recipeName: '<b>Bold</b> & <i>x</i>' })) }));
    const what = heldRows(container)[0].querySelector('.sc-entry__what');
    expect(what.children).toHaveLength(0);
    expect(what.textContent).toBe('<b>Bold</b> & <i>x</i>');
  });

  it('a held row that leaves while its link has focus hands focus to the Lead; one that leaves while focus is elsewhere moves none', async () => {
    const container = await show(syncState({ held: [penHeld('recipes:one'), penHeld('recipes:two')] }));
    const first = linkOf(heldRows(container)[0]);
    await act(async () => first.focus());
    expect(document.activeElement).toBe(first);
    await rerender(syncState({ held: [penHeld('recipes:two')] }));
    expect(document.activeElement).toBe(lead(container));

    const second = linkOf(heldRows(container)[0]);
    await act(async () => second.focus());
    await act(async () => container.querySelector('h1').focus());
    await rerender(syncState({ held: [] }));
    expect(document.activeElement).toBe(container.querySelector('h1'));
  });

  it('over a real provider: the drafts, then To look at, then the policy link, and the held change is in its draft\'s row', async () => {
    const central = fakeCentral();
    const repository = await joinedDevice(central);
    await makeEntries(repository, ['clash']);
    const version = coconut.versions[1];
    await repository.saveDraft(fittingDraft('plan', version));
    const pulled = { kind: 'record', tbl: 'versions', id: version.id, rev: 1000, seq: 100000, body: JSON.stringify({ ...version, sheetTitle: 'Retitled on another device' }) };
    expect((await repository.applyPulled({ items: [pulled], cursor: 100000, next: false }, { openPens: new Set() })).held).toHaveLength(1);
    const { transport } = controlled(central);
    const container = await mountOnDevice({ repository, transport, held: true });
    await settled(() => section(container, 'Drafts in this browser') && section(container, 'To look at') && container.textContent.includes('waits for it'));
    expect(lead(container).textContent).toBe('1 thing to look at');
    expect(headings(container)).toEqual(['Drafts in this browser', 'To look at']);
    const [row] = section(container, 'Drafts in this browser').querySelectorAll('li.sc-entry');
    expect(row.querySelector('.sc-body--quiet').textContent).toBe('Next version draft kept. Last typed 16 Dec. A change from another device waits for it.');
    const link = container.querySelector('.sc-read > p.sc-body > a.sc-link');
    expect(link.parentElement.previousElementSibling).toBe(section(container, 'To look at'));
  });
});

// 261225-041 (TR_Drafts parts 1, 3 and 4): This device always lists the drafts kept in this browser.
describe('Drafts in this browser on This device (261225-041)', () => {
  const TITLE = 'Drafts in this browser';
  const pineapple = structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === 'pineapple'));
  const S2 = standard.versions[1];
  const C2 = coconut.versions[1];
  const P1 = pineapple.versions[0];
  const B1 = pineapple.batches[0];

  const at = (record, day) => ({ ...record, updatedAt: `2026-12-${day}T09:00:00.000Z` });
  const planDraft = (day = 23, version = C2) => at(fittingDraft('plan', version), day);
  const creation = (day = 22, name = 'Brown butter', versionId = 'v-new') =>
    at(buildDraftRecord({ versionId, kind: 'create', payload: blankCreateDraft({ recipeId: `r-${versionId}`, versionId, name }), now: '' }), day);
  const tasting = (day = 21) => at({ ...fittingDraft('amend', P1, B1), amendOpener: 'record-a-tasting' }, day);
  const misfit = (day = 20) => at(fittingDraft('amend', S2, { ...B1, id: 'gone', versionId: S2.id }), day);

  async function device(drafts) {
    const repository = createRepository();
    await seedIfEmpty(repository);
    for (const draft of drafts) expect(await repository.saveDraft(draft)).toBe(true);
    box.repo = repository;
    return repository;
  }
  // A first version with a kept Edit of it.
  async function withEdit(repository, id = 'v-first', day = 19) {
    const version = { ...structuredClone(standard.versions[0]), id, parentVersionId: null, recipeId: `r-${id}`, sheetCode: codeFromVersionId(id) };
    const recipe = { ...structuredClone(standard.recipe), id: `r-${id}` };
    await repository.createRecipeWithVersion({ recipe, version });
    await repository.saveDraft(at(fittingEdit(version, recipe, await repository.listStyles(), { name: 'Edited' }), day));
    return { version, recipe };
  }

  const section = (container, title = TITLE) => [...container.querySelectorAll('.sc-section')].find((one) => one.querySelector('.sc-h2')?.textContent === title);
  const headings = (container) => [...container.querySelectorAll('.sc-h2')].map((heading) => heading.textContent);
  const draftRows = (container) => [...(section(container)?.querySelectorAll('li.sc-entry') ?? [])];
  const lineOf = (row) => row.querySelector('.sc-body--quiet').textContent;
  const drawn = (container, count) => settled(() => draftRows(container).length === count);
  const hrefs = (container) => draftRows(container).map((row) => linkOf(row)?.getAttribute('href') ?? null);

  const state = (over = {}) => ({
    running: false, sending: false, sendingCount: 0, waiting: 0, lookAt: 0, held: [], offline: false, signedOut: false,
    failed: false, behind: false, lastSentAt: null, lastCheckedAt: null, lastResult: null,
    applied: { revision: 0, recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] }, ...over,
  });
  const joined = (over = {}) => ({ behind: false, known: true, waiting: 0, sync: state(over), run: async () => {} });
  const holds = (versionId, kind = 'plan', key = `versions:${versionId}`) => ({
    key, tbl: 'versions', id: versionId, holder: { kind, versionId, amendingBatchId: null }, recipeName: 'Coconut', versionLabel: 'v2', ordinal: 2,
    churnDate: null, route: { recipeId: 'coconut', versionId, batchId: null },
  });
  const rerender = async (sync) => {
    await act(async () => {
      current.root.render(
        <MemoryRouter initialEntries={['/this-device']}>
          <DeviceStateContext value={{ behind: false, waiting: 0, known: true, sync, run: async () => {} }}>
            <ShellUpdateContext value={{ shown: false, offered: false, busy: false, refused: false, press: async () => {} }}>
              <ThisDevicePage />
            </ShellUpdateContext>
          </DeviceStateContext>
        </MemoryRouter>,
      );
    });
  };

  it('stands under the State block and above To look at, one row per draft in the store\'s order, with the board\'s words', async () => {
    await device([planDraft(), creation(), tasting(), misfit()]);
    const container = await mount(joined());
    await drawn(container, 4);
    expect(headings(container)).toEqual([TITLE]);
    expect(section(container).previousElementSibling.classList.contains('sc-state')).toBe(true);
    expect(draftRows(container).map(whatOf)).toEqual(['Coconut, version 2', 'Brown butter', `Batch ${dayMonthWords(B1.churn.churnDate)}, Pineapple`, 'Standard Base, version 2']);
    expect(draftRows(container).map(lineOf)).toEqual([
      'Next version draft kept. Last typed 23 Dec.',
      'New recipe draft kept. Last typed 22 Dec.',
      'Tasting draft kept. Last typed 21 Dec.',
      'Batch draft no longer fits. Last typed 20 Dec.',
    ]);
    for (const row of draftRows(container)) {
      expect(linkOf(row).textContent).toBe('Go to draft');
      expect(linkOf(row).getAttribute('tabindex')).toBe('0');
      expect(row.querySelector('button')).toBeNull();
    }
  });

  it('with no draft kept it is not there', async () => {
    await device([]);
    const container = await mount(joined());
    await act(async () => new Promise((resolve) => setTimeout(resolve, 30)));
    expect(section(container)).toBeUndefined();
    expect(headings(container)).toEqual([]);
  });

  it.each([
    ['no provider (the plain build)', { provider: false }],
    ['before the device state is known', { behind: false, known: false }],
    ['behind (Update needed)', { behind: true }],
    ['signed out', { behind: false, known: true, signedOut: true }],
    ['offline', { behind: false, known: true, offline: true }],
  ])('it stands with %s', async (_name, props) => {
    await device([planDraft()]);
    const { signedOut = false, offline = false, ...rest } = props;
    const container = await mount({ ...rest, sync: state({ signedOut, offline }), run: async () => {} });
    await drawn(container, 1);
    expect(headings(container)).toEqual([TITLE]);
  });

  it('Go to draft leads to the page each draft has', async () => {
    const S1 = standard.versions[0];
    const repository = await device([planDraft(28), creation(27), at(fittingDraft('record', S2), 25), at(fittingDraft('amend', S1, { ...B1, id: 'gone', versionId: S1.id }), 24)]);
    await withEdit(repository, 'v-first', 23);
    const gone = await withEdit(repository, 'v-old', 22);
    // A later version of it: that Edit no longer fits.
    await repository.createVersion({ ...structuredClone(gone.version), id: 'v-child', parentVersionId: 'v-old', sheetCode: codeFromVersionId('v-child') });
    const container = await mount(joined());
    await drawn(container, 6);
    expect(hrefs(container)).toEqual([
      `/notebook/coconut/${C2.id}`,
      '/notebook/new',
      `/notebook/standard-base/${S2.id}`,
      '/notebook/r-v-first/v-first/edit',
      `/notebook/standard-base/${S1.id}`,
      '/notebook/r-v-old/v-old',
    ]);
  });

  it('a tasting or a correction of a stored batch leads to the batch\'s page', async () => {
    await device([tasting()]);
    const container = await mount(joined());
    await drawn(container, 1);
    expect(hrefs(container)).toEqual([`/notebook/pineapple/${P1.id}/batch/${B1.id}`]);
  });

  it('a held change whose holder is a kept draft is counted in its row, and a pen\'s stays under Not shown yet', async () => {
    await device([planDraft(), tasting()]);
    const held = [
      holds(C2.id),
      holds(P1.id, 'amend', 'batches:b'),
      holds(P1.id, 'amend', 'versions:p'),
      { ...holds(C2.id, 'pen', 'recipes:coconut'), tbl: 'recipes', holder: { kind: 'pen', versionId: null, amendingBatchId: null } },
    ];
    const container = await mount(joined({ held }));
    await drawn(container, 2);
    expect(lead(container).textContent).toBe('4 changes not shown');
    expect(draftRows(container).map(lineOf)).toEqual([
      'Next version draft kept. Last typed 23 Dec. A change from another device waits for it.',
      'Tasting draft kept. Last typed 21 Dec. 2 changes from other devices wait for it.',
    ]);
    expect(headings(container)).toEqual([TITLE, 'Not shown yet']);
    expect(section(container, 'Not shown yet').querySelectorAll('li.sc-entry')).toHaveLength(1);
  });

  it('a held change whose draft the read did not find still shows under Not shown yet', async () => {
    await device([]);
    const container = await mount(joined({ held: [holds('v-unknown')] }));
    await settled(() => section(container, 'Not shown yet'));
    expect(headings(container)).toEqual(['Not shown yet']);
  });

  it('until the drafts have been read, a change held by a draft is in neither place', async () => {
    const repository = await device([planDraft()]);
    let answer;
    box.repo = { ...repository, keptDrafts: () => new Promise((resolve) => (answer = resolve)) };
    const container = await mount(joined({ held: [holds(C2.id)] }));
    await act(async () => {});
    expect(headings(container)).toEqual([]);
    await act(async () => answer(await repository.keptDrafts()));
    await drawn(container, 1);
    expect(headings(container)).toEqual([TITLE]);
  });

  it('a read that fails leaves a held change under Not shown yet', async () => {
    const repository = await device([]);
    box.repo = { ...repository, keptDrafts: async () => Promise.reject(new Error('no store')) };
    const container = await mount(joined({ held: [holds(C2.id)] }));
    await settled(() => section(container, 'Not shown yet'));
    expect(headings(container)).toEqual(['Not shown yet']);
  });

  it('two reads out at once: the older answer never lands over the newer one', async () => {
    const repository = await device([planDraft()]);
    const all = await repository.keptDrafts();
    const answers = [];
    let tell = null;
    box.repo = {
      ...repository,
      keptDrafts: () => new Promise((resolve) => answers.push(resolve)),
      subscribeDraftChange: (listener) => {
        tell = listener;
        return () => {};
      },
    };
    const container = await mount(joined());
    await act(async () => {});
    await act(async () => tell());
    expect(answers).toHaveLength(2);
    await act(async () => answers[1]([]));
    await act(async () => answers[0](all));
    expect(section(container)).toBeUndefined();
  });

  it('a draft deleted in this window takes its row away with no reload', async () => {
    const repository = await device([planDraft(), creation()]);
    const container = await mount(joined());
    await drawn(container, 2);
    await act(async () => repository.deleteDraft(C2.id, 'plan'));
    await drawn(container, 1);
    await act(async () => repository.saveDraft(planDraft()));
    await drawn(container, 2);
  });

  it('a draft ended in another window takes its row away through the channel', async () => {
    const repository = await device([planDraft()]);
    const other = createRepository();
    const link = (to) => (data) => {
      const copy = structuredClone(data);
      queueMicrotask(() => to.onmessage?.({ data: copy }));
    };
    const end1 = { onmessage: null };
    const end2 = { onmessage: null };
    end1.postMessage = link(end2);
    end2.postMessage = link(end1);
    other.connectOtherTabs(end1);
    repository.connectOtherTabs(end2);
    const container = await mount(joined());
    await drawn(container, 1);
    await act(async () => other.deleteDraft(C2.id, 'plan'));
    await drawn(container, 0);
  });

  it('with no channel between windows, the row leaves when the page becomes visible', async () => {
    await device([planDraft()]);
    const container = await mount(joined());
    await drawn(container, 1);
    await act(async () => createRepository().deleteDraft(C2.id, 'plan'));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 30)));
    expect(draftRows(container)).toHaveLength(1);
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    await drawn(container, 0);
  });

  it('a focused row that leaves hands focus to the section\'s heading, and the last one to the Lead', async () => {
    const repository = await device([planDraft(), creation()]);
    const container = await mount(joined());
    await drawn(container, 2);
    await act(async () => linkOf(draftRows(container)[0]).focus());
    await act(async () => repository.deleteDraft(C2.id, 'plan'));
    await drawn(container, 1);
    expect(document.activeElement).toBe(section(container).querySelector('.sc-h2'));
    await act(async () => linkOf(draftRows(container)[0]).focus());
    await act(async () => repository.deleteDraft('v-new', 'create'));
    await drawn(container, 0);
    expect(document.activeElement).toBe(lead(container));
  });

  it('with no State block the last row\'s focus goes to the page title; focus elsewhere is not moved', async () => {
    const repository = await device([planDraft(), creation()]);
    const container = await mount({ provider: false });
    await drawn(container, 2);
    await act(async () => linkOf(draftRows(container)[0]).focus());
    await act(async () => container.querySelector('h1').blur());
    const other = linkOf(draftRows(container)[1]);
    await act(async () => other.focus());
    await act(async () => repository.deleteDraft(C2.id, 'plan'));
    await drawn(container, 1);
    expect(document.activeElement).toBe(other);
    await act(async () => repository.deleteDraft('v-new', 'create'));
    await drawn(container, 0);
    expect(document.activeElement).toBe(container.querySelector('h1'));
  });

  it('a row that leaves while the focus is on the title moves nothing', async () => {
    const repository = await device([planDraft(), creation()]);
    const container = await mount(joined());
    await drawn(container, 2);
    await act(async () => linkOf(draftRows(container)[0]).focus());
    await act(async () => container.querySelector('h1').focus());
    await act(async () => repository.deleteDraft(C2.id, 'plan'));
    await drawn(container, 1);
    expect(document.activeElement).toBe(container.querySelector('h1'));
  });

  it('a row that had the focus once, leaving with nothing focused now, moves no focus', async () => {
    const repository = await device([planDraft(), creation()]);
    const container = await mount(joined());
    await drawn(container, 2);
    const link = linkOf(draftRows(container)[0]);
    await act(async () => link.focus());
    await act(async () => link.blur());
    expect(document.activeElement).toBe(document.body);
    await act(async () => repository.deleteDraft(C2.id, 'plan'));
    await drawn(container, 1);
    expect(document.activeElement).toBe(document.body);
  });

  describe('below 724', () => {
    let originalMatchMedia;
    beforeEach(() => {
      originalMatchMedia = window.matchMedia;
      window.matchMedia = (query) => ({
        media: query,
        get matches() {
          const max = query.match(/max-width:\s*([\d.]+)px/);
          return max ? 393 <= Number(max[1]) : false;
        },
        addEventListener() {},
        removeEventListener() {},
      });
    });
    afterEach(() => {
      if (originalMatchMedia === undefined) delete window.matchMedia;
      else window.matchMedia = originalMatchMedia;
    });

    it('the narrow words, no link on what the phone cannot open, and a link on the rest', async () => {
      await device([planDraft(), creation(), tasting(), misfit()]);
      const container = await mount(joined());
      await drawn(container, 4);
      expect(draftRows(container).map(lineOf)).toEqual([
        'Next version draft kept. Last typed 23 Dec. Finish it in a wider window.',
        'New recipe draft kept. Last typed 22 Dec. Finish it in a wider window.',
        'Tasting draft kept. Last typed 21 Dec.',
        'Batch draft no longer fits. Last typed 20 Dec.',
      ]);
      expect(hrefs(container)).toEqual([null, null, `/notebook/pineapple/${P1.id}/batch/${B1.id}`, `/notebook/standard-base/${S2.id}`]);
    });
  });

  it('a recipe name holding markup shows as text', async () => {
    await device([creation(22, '<b>Bold</b> & <i>x</i>')]);
    const container = await mount(joined());
    await drawn(container, 1);
    const what = draftRows(container)[0].querySelector('.sc-entry__what');
    expect(what.children).toHaveLength(0);
    expect(what.textContent).toBe('<b>Bold</b> & <i>x</i>');
  });

  // 261225-041 (TR_Import): a refused Import arrives with { importing: true } and the same section is "Before importing".
  describe('Before importing', () => {
    const BEFORE = 'Before importing';
    const CLEAR = 'Nothing is in the way now.';
    const IMPORTING = { pathname: '/this-device', state: { importing: true } };
    let go = null;
    function Go() {
      go = useNavigate();
      return null;
    }
    const pressImport = vi.fn();
    beforeEach(() => pressImport.mockClear());

    const tree = (value, entry) => (
      <MemoryRouter initialEntries={[entry]}>
        <Go />
        <DeviceStateContext value={value}>
          <ShellImportContext value={pressImport}>
            <ShellUpdateContext value={{ shown: false, offered: false, busy: false, refused: false, press: async () => {} }}>
              <ThisDevicePage />
            </ShellUpdateContext>
          </ShellImportContext>
        </DeviceStateContext>
      </MemoryRouter>
    );
    async function open(value, entry = IMPORTING) {
      const container = document.createElement('div');
      document.body.appendChild(container);
      const root = createRoot(container);
      current = { container, root };
      await act(async () => root.render(tree(value, entry)));
      return container;
    }
    const redraw = (value) => act(async () => current.root.render(tree(value, IMPORTING)));
    const rows = (container) => [...(section(container, BEFORE)?.querySelectorAll('li.sc-entry') ?? [])];
    const rowsDrawn = (container, count) => settled(() => rows(container).length === count);
    const heading = (container) => section(container, BEFORE)?.querySelector('.sc-h2');
    const rowButton = (container) => rows(container).at(-1)?.querySelector('button') ?? null;
    const importButton = (container) => [...(section(container, BEFORE)?.querySelectorAll('.sc-acts button') ?? [])].find((button) => button.textContent === 'Import') ?? null;
    // A device with a first copy and `count` renamed recipes, none of them sent.
    async function unsentDevice(count, drafts = []) {
      const repository = await joinedDevice(fakeCentral());
      const recipes = await repository.listRecipes();
      for (let i = 0; i < count; i += 1) await repository.saveRecipe({ ...recipes[i], name: `Renamed ${i}` });
      for (const draft of drafts) expect(await repository.saveDraft(draft)).toBe(true);
      box.repo = repository;
      return repository;
    }
    // What another window's send leaves in the database, with no signal to this window.
    async function sendElsewhere() {
      const other = createRepository();
      const changes = await other.waitingChanges();
      await other.applySent(
        changes.map((change, index) => ({ ...change, opKey: `op-${index}` })),
        changes.map((change, index) => ({ opKey: `op-${index}`, outcome: 'applied', rev: change.baseRev + 1, seq: 500 + index })),
      );
      expect(await other.unsentForImport()).toBe(0);
    }

    it('the heading takes focus, each row says what to do, and the changes not sent come last', async () => {
      await unsentDevice(3, [planDraft(), creation(), misfit()]);
      const container = await open({ ...joined({ held: [holds(C2.id)] }), waiting: 3 });
      await rowsDrawn(container, 4);
      expect(headings(container)).toEqual([BEFORE]);
      expect(document.activeElement).toBe(heading(container));
      expect(rows(container).map(lineOf)).toEqual([
        'Next version draft kept. Last typed 23 Dec. Save or cancel it. A change from another device waits for it.',
        'New recipe draft kept. Last typed 22 Dec. Save or cancel it.',
        'Batch draft no longer fits. Last typed 20 Dec. Discard it.',
        'Not sent yet. Send them.',
      ]);
      expect(whatOf(rows(container)[3])).toBe('3 changes');
      expect(rowButton(container).textContent).toBe('Send now');
      expect(rowButton(container).getAttribute('tabindex')).toBe('0');
      expect(importButton(container)).toBeNull();
    });

    it('the row’s words and what it offers, for one change and for more, in each state', () => {
      const words = (count, over) => unsentRowWords({ count, behind: false, signedOut: false, offline: false, ...over });
      expect(words(1)).toEqual({ what: '1 change', happened: 'Not sent yet. Send it.', press: 'send', label: 'Send now' });
      expect(words(2)).toEqual({ what: '2 changes', happened: 'Not sent yet. Send them.', press: 'send', label: 'Send now' });
      expect(words(1, { behind: true, signedOut: true, offline: true })).toMatchObject({ happened: 'Not sent yet. It sends after you update.', press: null });
      expect(words(2, { behind: true })).toMatchObject({ happened: 'Not sent yet. They send after you update.', press: null });
      expect(words(1, { signedOut: true })).toMatchObject({ happened: 'Not sent yet. It sends once you sign in.', press: 'sign-in', label: 'Sign in again' });
      expect(words(2, { signedOut: true })).toMatchObject({ happened: 'Not sent yet. They send once you sign in.', press: 'sign-in' });
      expect(words(1, { signedOut: true, offline: true })).toMatchObject({ happened: 'Not sent yet. It sends when the connection returns.', press: null });
      expect(words(2, { offline: true })).toMatchObject({ happened: 'Not sent yet. They send when the connection returns.', press: null });
    });

    it('with the browser itself saying there is no connection the row says so before a run has ended, as the bar does', async () => {
      await unsentDevice(1);
      const online = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);
      try {
        const container = await open({ ...joined(), waiting: 1 });
        await rowsDrawn(container, 1);
        expect(lineOf(rows(container)[0])).toBe('Not sent yet. Send it.');
        online.mockReturnValue(false);
        await act(async () => window.dispatchEvent(new Event('offline')));
        expect(lineOf(rows(container)[0])).toBe('Not sent yet. It sends when the connection returns.');
        expect(rowButton(container)).toBeNull();
        online.mockReturnValue(true);
        await act(async () => window.dispatchEvent(new Event('online')));
        expect(rowButton(container).textContent).toBe('Send now');
      } finally {
        online.mockRestore();
      }
    });

    it('a record the store has refused is no row', async () => {
      const repository = await unsentDevice(1);
      const [change] = await repository.waitingChanges();
      await repository.applySent([{ ...change, opKey: 'op' }], [{ opKey: 'op', outcome: 'refused', reason: 'parent' }]);
      expect(await repository.waitingCount()).toBe(1);
      const container = await open({ ...joined(), waiting: 1 });
      await settled(() => section(container, BEFORE)?.textContent.includes(CLEAR));
      expect(rows(container)).toEqual([]);
    });

    it('when another window has sent them, the engine’s count moving takes the row away and Import is offered, said once', async () => {
      await unsentDevice(1);
      const container = await open({ ...joined(), waiting: 1 });
      await rowsDrawn(container, 1);
      await sendElsewhere();
      await redraw(joined());
      await settled(() => importButton(container) !== null);
      expect(section(container, BEFORE).querySelector('.sc-body').textContent).toBe(CLEAR);
      expect(rows(container)).toEqual([]);
      const heard = politeWith(container, CLEAR);
      expect(heard).toHaveLength(1);
      expect(heard[0].matches('.page-status-anchor > p.visually-hidden[role="status"]')).toBe(true);
      expect(importButton(container).getAttribute('data-busy')).toBeNull();
      expect(importButton(container).classList.contains('sc-btn')).toBe(true);
      await act(async () => importButton(container).click());
      expect(pressImport).toHaveBeenCalledTimes(1);
    });

    it('Send now is the State block’s press; the focus goes to the row’s heading once the row has gone', async () => {
      await unsentDevice(1);
      const run = vi.fn(async () => sendElsewhere());
      const container = await open({ ...joined(), waiting: 1, run });
      await rowsDrawn(container, 1);
      await act(async () => rowButton(container).focus());
      await act(async () => rowButton(container).click());
      expect(run).toHaveBeenCalledWith('send-now');
      await act(async () => run.mock.results[0].value);
      await redraw({ ...joined(), run });
      await settled(() => importButton(container) !== null);
      expect(document.activeElement).toBe(heading(container));
    });

    it('with the row still there after the press, the focus stays on it', async () => {
      await unsentDevice(2);
      const run = vi.fn(async () => {});
      const container = await open({ ...joined(), waiting: 2, run });
      await rowsDrawn(container, 1);
      await act(async () => rowButton(container).click());
      await settled(() => document.activeElement === rowButton(container));
    });

    it('a kept draft discarded in another window leaves, and the last one leaves Import', async () => {
      const repository = await unsentDevice(0, [planDraft()]);
      const container = await open(joined());
      await rowsDrawn(container, 1);
      await act(async () => linkOf(rows(container)[0]).focus());
      await act(async () => repository.deleteDraft(C2.id, 'plan'));
      await settled(() => importButton(container) !== null);
      expect(document.activeElement).toBe(heading(container));
    });

    it('arriving while This device is already open focuses the heading, and leaving ends it', async () => {
      await unsentDevice(0, [planDraft()]);
      const container = await open(joined(), '/this-device');
      await settled(() => section(container, TITLE) !== undefined);
      expect(document.activeElement).toBe(container.querySelector('h1'));
      await act(async () => go('/this-device', { state: { importing: true } }));
      await settled(() => heading(container) !== undefined);
      expect(document.activeElement).toBe(heading(container));
      await act(async () => go('/this-device'));
      await settled(() => section(container, TITLE) !== undefined);
      expect(section(container, BEFORE)).toBeUndefined();
      await act(async () => go(-1));
      await settled(() => section(container, BEFORE) !== undefined);
    });

    it('below 724 the section is the everyday one', async () => {
      const originalMatchMedia = window.matchMedia;
      window.matchMedia = (query) => {
        const max = query.match(/max-width:\s*([\d.]+)px/);
        return { media: query, matches: max ? 393 <= Number(max[1]) : false, addEventListener() {}, removeEventListener() {} };
      };
      try {
        await unsentDevice(1, [planDraft()]);
        const container = await open({ ...joined(), waiting: 1 });
        await settled(() => section(container, TITLE) !== undefined);
        expect(section(container, BEFORE)).toBeUndefined();
        expect(draftRows(container).map(lineOf)).toEqual(['Next version draft kept. Last typed 23 Dec. Finish it in a wider window.']);
      } finally {
        if (originalMatchMedia === undefined) delete window.matchMedia;
        else window.matchMedia = originalMatchMedia;
      }
    });
  });
});

// ---- Phase 17.1 (D-08): Clear behind the editing place; the sync presses stay free --------------------------------------
// The page inside the real Shell. The other window is a second instance of the editing place, over Node's real Web Locks
// and a real BroadcastChannel.
describe('This device beside another window (17.1, D-08)', () => {
  const USED = 'Sprinkles is being used in another window. What is typed there is kept.';
  const PLACE = 'sprinkles-edit';
  let closers = [];
  let originalMatchMedia;

  beforeEach(() => {
    Object.defineProperty(navigator, 'locks', { value: nodeLocks, configurable: true });
    originalMatchMedia = window.matchMedia;
    window.matchMedia = (media) => ({ media, matches: !media.includes('max-width'), addEventListener() {}, removeEventListener() {} });
  });
  afterEach(async () => {
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
    for (const close of closers.splice(0).reverse()) close();
    await vi.waitFor(async () => expect(await placeHeld()).toBe(0));
    window.matchMedia = originalMatchMedia;
    delete navigator.locks;
  });

  const placeHeld = async () => (await nodeLocks.query()).held.filter((lock) => lock.name === PLACE).length;
  const ask = (container) => container.querySelector('.sc-ask');
  const askWords = (container) => ask(container)?.querySelector('.sc-ask__words').textContent ?? null;
  const askActs = (container) => [...(ask(container)?.querySelectorAll('button') ?? [])].map((one) => one.textContent);
  const answer = (container, words) => act(async () => [...ask(container).querySelectorAll('button')].find((one) => one.textContent === words).click());
  const press = (element) => act(async () => element.click());

  async function mountInShell({ repository, transport, navigate, held = false }) {
    box.repo = repository;
    if (held) expect(await repository.takeSyncLease(OTHER_TAB, Date.now(), 60000)).toBe(true);
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    current = { container, root };
    const client = createClient({ transport, timeoutMs: 1000 });
    await act(async () => {
      root.render(
        <CatalogFixture>
          <DeviceStateProvider repository={repository} client={client} navigate={navigate}>
            <MemoryRouter initialEntries={['/this-device']}>
              <Routes>
                <Route element={<Shell />}>
                  <Route path="/this-device" element={<ThisDevicePage />} />
                </Route>
              </Routes>
            </MemoryRouter>
          </DeviceStateProvider>
        </CatalogFixture>,
      );
    });
    await settled(() => !editingPlace.seemsElsewhere());
    return container;
  }

  // The other window with a form open, and this one aware of it. `takes()` is one more press there.
  async function formElsewhere() {
    const place = createEditingPlace({ locks: () => nodeLocks });
    const channel = new BroadcastChannel(PLACE);
    closers.push(place.connect({ channel, flush: async () => true, onLost: () => {} }));
    const takes = async () => {
      const release = await place.takePlace({ putAway: () => ({ kind: 'draft', done: Promise.resolve() }) });
      if (release) closers.push(release);
      return release;
    };
    const release = await takes();
    expect(release).not.toBeNull();
    await settled(() => editingPlace.seemsElsewhere());
    return { takes, release };
  }

  async function listed(kinds) {
    const central = fakeCentral();
    const repository = await joinedDevice(central);
    await makeEntries(repository, kinds);
    const { transport } = controlled(central);
    const container = await mountInShell({ repository, transport, held: true });
    await settled(() => rows(container).length === kinds.length);
    return { repository, container, clear: vi.spyOn(repository, 'clearEntry') };
  }

  it('Clear while another window has a form: the row stays, nothing is cleared, and Cancel gives focus back to Clear', async () => {
    const { repository, container, clear } = await listed(['clash', 'late']);
    await formElsewhere();
    const before = rows(container).map(whatOf);
    const pressed = clearOf(rows(container)[0]);
    await press(pressed);
    await settled(() => ask(container) !== null);
    expect([askWords(container), askActs(container)]).toEqual([USED, ['Cancel', 'Use it here']]);
    expect([rows(container).map(whatOf), clear.mock.calls.length, (await repository.lookAtEntries()).length]).toEqual([before, 0, 2]);
    await answer(container, 'Cancel');
    expect([ask(container), document.activeElement]).toEqual([null, pressed]);
  });

  it('Use it here clears the row, with focus where Clear puts it; the other window’s press works once it has gone', async () => {
    const { repository, container, clear } = await listed(['clash', 'late', 'unsent']);
    const other = await formElsewhere();
    const [first, second] = rows(container).map(whatOf);
    await press(clearOf(rows(container)[0]));
    await settled(() => ask(container) !== null);
    await answer(container, 'Use it here');
    await settled(() => rows(container).length === 2);
    await settled(() => document.activeElement === linkOf(rows(container)[0]));
    expect([whatOf(rows(container)[0]), rows(container).map(whatOf).includes(first), ask(container)]).toEqual([second, false, null]);
    await settled(() => !editingPlace.seemsElsewhere() && clear.mock.calls.length === 1);
    await vi.waitFor(async () => expect(await placeHeld()).toBe(0));
    expect((await repository.lookAtEntries()).length).toBe(2);
    expect(await other.takes()).not.toBeNull();
  });

  it('Use it here on the last row: focus goes to the State block’s Lead', async () => {
    const { container } = await listed(['setAside']);
    await formElsewhere();
    await press(clearOf(rows(container)[0]));
    await settled(() => ask(container) !== null);
    await answer(container, 'Use it here');
    await settled(() => container.querySelector('.sc-entries') === null);
    await settled(() => document.activeElement === lead(container));
    expect(document.activeElement).toBe(lead(container));
  });

  it('the list read again between the press and Use it here: the pressed row is cleared, and no other', async () => {
    const { repository, container } = await listed(['clash', 'late']);
    await formElsewhere();
    const [, pressed] = rows(container).map(whatOf);
    await press(clearOf(rows(container)[1]));
    await settled(() => ask(container) !== null);
    // A newer entry arrives above, so the pressed row is no longer where it was.
    await act(async () => makeEntries(repository, ['unsent']));
    await settled(() => rows(container).length === 3);
    const others = rows(container).map(whatOf).filter((what) => what !== pressed);
    await answer(container, 'Use it here');
    await settled(() => rows(container).length === 2);
    await vi.waitFor(async () => expect((await repository.lookAtEntries()).length).toBe(2));
    expect(rows(container).map(whatOf)).toEqual(others);
  });

  it('the pressed row gone by then: nothing else is cleared, and focus is on the row in its place', async () => {
    const { repository, container, clear } = await listed(['clash', 'late', 'unsent']);
    await formElsewhere();
    const entry = (await repository.lookAtEntries())[0];
    await press(clearOf(rows(container)[0]));
    await settled(() => ask(container) !== null);
    // Cleared in the other window, which has the place.
    await act(async () => repository.clearEntry(entry));
    await settled(() => rows(container).length === 2);
    const left = rows(container).map(whatOf);
    await answer(container, 'Use it here');
    await settled(() => document.activeElement === linkOf(rows(container)[0]));
    expect([rows(container).map(whatOf), clear.mock.calls.length, (await repository.lookAtEntries()).length]).toEqual([left, 1, 2]);
  });

  it('one window: Clear holds the place while the row is written, and no longer', async () => {
    const { repository, container, clear } = await listed(['clash', 'late']);
    clear.mockRestore();
    const write = repository.clearEntry;
    let during = null;
    vi.spyOn(repository, 'clearEntry').mockImplementation(async (entry) => {
      during = await placeHeld();
      return write.call(repository, entry);
    });
    await press(clearOf(rows(container)[0]));
    await settled(() => rows(container).length === 1 && during !== null);
    await vi.waitFor(async () => expect(await placeHeld()).toBe(0));
    expect([during, ask(container)]).toEqual([1, null]);
  });

  async function synced() {
    const central = fakeCentral();
    const repository = await joinedDevice(central);
    const { control, transport } = controlled(central);
    const navigate = vi.fn();
    const container = await mountInShell({ repository, transport, navigate });
    await settled(() => lead(container));
    await openRunEnded(repository);
    return { repository, control, container, navigate };
  }

  it('Send now works with another window’s form open, and shows no notice', async () => {
    const { container } = await synced();
    await formElsewhere();
    expect(stateButton(container).textContent).toBe('Send now');
    await press(stateButton(container));
    await settled(() => resultText(container) !== null);
    expect([resultText(container).startsWith('Nothing to send.'), ask(container)]).toEqual([true, null]);
  });

  it('Check now works with another window’s form open, and shows no notice', async () => {
    const { control, container } = await synced();
    control.failPull = true;
    await act(async () => void window.dispatchEvent(new Event('online')));
    await settled(() => stateButton(container).textContent === 'Check now');
    await formElsewhere();
    control.failPull = false;
    await press(stateButton(container));
    await settled(() => lead(container).textContent === 'Up to date');
    expect(ask(container)).toBeNull();
  });

  it('Sign in again works with another window’s form open, and shows no notice', async () => {
    const { control, container, navigate } = await synced();
    control.redirect = true;
    await act(async () => void window.dispatchEvent(new Event('online')));
    await settled(() => stateButton(container).textContent === 'Sign in again');
    await formElsewhere();
    await press(stateButton(container));
    await settled(() => navigate.mock.calls.length === 1);
    expect(ask(container)).toBeNull();
  });
});
