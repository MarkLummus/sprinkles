// @vitest-environment jsdom
//
// 15-07 (OFFL-02, D-05 to D-08, D-14, D-16): the new-build offer in the Shell. Update stands first in the
// bar's tools from 724 up when a build waits, "Update ready." is said once through a polite region that
// is mounted at every width, pressing it holds the pressed look ("Updating", aria-busy) while the kept
// drafts are written, and below 724 there is no Update and nothing is announced (D-16, decided in the
// code, not by CSS). The store is driven through startNewBuildWatch over a fake registerSW; the writes
// are promises the test settles by hand (plan 15-13's fake repository).
import { StrictMode, act, useRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route } from 'react-router';

const repo = vi.hoisted(() => ({
  listDrafts: vi.fn(),
  getDraft: vi.fn(),
  saveDraft: vi.fn(),
  deleteDraft: vi.fn(),
}));

vi.mock('../store/repository.js', () => ({ repository: repo }));

import { startNewBuildWatch } from '../offline/newBuild.js';
import { blankCreateDraft } from '../domain/draft.js';
import { Shell, UPDATE_REFUSED_STATUS } from './Shell.jsx';
import { PageNotice, usePageNotice } from './PageNotice.jsx';
import { CatalogFixture } from './catalog.fixtures.jsx';
import { useDraftWriter, useKeptDraft } from './useKeptDraft.js';
import { useNewBuild } from './useNewBuild.js';
import { updateFreed, useShellUpdate } from './shellUpdate.js';
import { RecipeBand } from './RecipeBand.jsx';
import { NotebookList } from './NotebookPlace.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// The same window width behind matchMedia as Shell.flyout.test.jsx.
let width = 1366;
let lists = [];
let originalMatchMedia;

function evaluate(query) {
  const max = query.match(/max-width:\s*([\d.]+)px/);
  const min = query.match(/min-width:\s*([\d.]+)px/);
  if (max) return width <= Number(max[1]);
  if (min) return width >= Number(min[1]);
  return false;
}

function installMatchMedia(initialWidth) {
  width = initialWidth;
  lists = [];
  originalMatchMedia = window.matchMedia;
  window.matchMedia = (query) => {
    const list = {
      media: query,
      listeners: new Set(),
      last: evaluate(query),
      get matches() {
        return evaluate(query);
      },
      addEventListener(type, fn) {
        if (type === 'change') list.listeners.add(fn);
      },
      removeEventListener(type, fn) {
        if (type === 'change') list.listeners.delete(fn);
      },
    };
    lists.push(list);
    return list;
  };
}

async function setWidth(next) {
  width = next;
  await act(async () => {
    for (const list of lists) {
      const now = evaluate(list.media);
      if (now !== list.last) {
        list.last = now;
        for (const fn of [...list.listeners]) fn({ matches: now, media: list.media });
      }
    }
  });
}

let current = null;
let fake;
let stopWatch;

async function mountShellAt(initialWidth, page = <p>Home page</p>) {
  installMatchMedia(initialWidth);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  await act(async () => {
    root.render(
      <CatalogFixture>
        <MemoryRouter initialEntries={['/']}>
          <Routes>
            <Route element={<Shell />}>
              <Route path="/" element={page} />
            </Route>
          </Routes>
        </MemoryRouter>
      </CatalogFixture>,
    );
  });
  return container;
}

// The page's own check found a build: the waiting worker's event.
async function buildWaits() {
  await act(async () => {
    fake.calls[0].onNeedRefresh();
  });
}

const region = (container) => container.querySelector('.shell > p.visually-hidden[role="status"]');
const updateButton = (container) => container.querySelector('.shell__tools > button.sc-barbtn');

beforeEach(() => {
  repo.listDrafts.mockReset();
  repo.getDraft.mockReset();
  repo.saveDraft.mockReset();
  repo.deleteDraft.mockReset();
  repo.listDrafts.mockResolvedValue([]);
  repo.getDraft.mockResolvedValue(null);
  repo.saveDraft.mockResolvedValue(true);
  repo.deleteDraft.mockResolvedValue(true);
  const calls = [];
  const update = vi.fn();
  fake = { calls, update, registerSW: (options) => (calls.push(options), update) };
  stopWatch = startNewBuildWatch(fake.registerSW, { doc: new EventTarget(), win: new EventTarget() });
});

afterEach(async () => {
  if (current) {
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
  }
  // The unmount flush may have started a write: settle every write still out, so no module-level
  // promise of useKeptDraft outlives the test that made it (the next flush would wait on it).
  for (let pass = 0; pass < 3; pass += 1) {
    for (const write of writes) write.resolve(true);
    await settleMicrotasks();
  }
  writes = [];
  stopWatch();
  vi.useRealTimers();
  if (originalMatchMedia === undefined) delete window.matchMedia;
  else window.matchMedia = originalMatchMedia;
  originalMatchMedia = undefined;
});

describe('the Shell at 1366 (D-05, D-06, D-14)', () => {
  it('shows no Update while nothing waits, with the polite region present and empty', async () => {
    const container = await mountShellAt(1366);
    expect(updateButton(container)).toBeNull();
    expect(region(container)).not.toBeNull();
    expect(region(container).textContent).toBe('');
  });

  it('shows Update first in the tools, before Search, with "Update ready." in the polite region', async () => {
    const container = await mountShellAt(1366);
    await buildWaits();
    const tools = container.querySelector('.shell__tools');
    expect(tools.children[0]).toBe(updateButton(container));
    expect(updateButton(container).textContent).toBe('Update');
    expect(tools.children[1].textContent).toBe('Search');
    expect(region(container).textContent).toBe('Update ready.');
    expect(region(container).getAttribute('aria-live')).toBe('polite');
    expect(region(container).hasAttribute('tabindex')).toBe(false);
  });

  it('keeps the one tabindex="-1" the hidden file input carries, with Update showing', async () => {
    const container = await mountShellAt(1366);
    await buildWaits();
    expect(container.innerHTML.match(/tabindex="-1"/g)).toHaveLength(1);
    expect(container.querySelector('input[type="file"]').getAttribute('tabindex')).toBe('-1');
    expect(updateButton(container).getAttribute('tabindex')).toBe('0');
  });

  it('shows Update whether or not a pen is open: it needs nothing from the page', async () => {
    const container = await mountShellAt(1366);
    await buildWaits();
    expect(updateButton(container)).not.toBeNull();
    expect(container.querySelector('dialog')).toBeNull();
  });

  it('pressing Update shows "Updating" with aria-busy while the takeover is out', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const container = await mountShellAt(1366);
    await buildWaits();
    await act(async () => {
      updateButton(container).click();
    });
    await act(async () => {
      await Promise.resolve();
    });
    const button = updateButton(container);
    expect(button.textContent).toBe('Updating');
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(fake.update).toHaveBeenCalledTimes(1);
    // A second press while busy does nothing.
    await act(async () => {
      button.click();
    });
    expect(fake.update).toHaveBeenCalledTimes(1);
  });

  it('a build another tab took over still offers Update here, and says it', async () => {
    const container = await mountShellAt(1366);
    await act(async () => {
      fake.calls[0].onNeedReload();
    });
    expect(updateButton(container)).not.toBeNull();
    expect(region(container).textContent).toBe('Update ready.');
  });
});

describe('below 724 (D-16)', () => {
  it('shows no Update and says nothing, but the polite region is in the markup, empty', async () => {
    const container = await mountShellAt(700);
    await buildWaits();
    expect(updateButton(container)).toBeNull();
    expect(container.textContent).not.toContain('Update ready.');
    expect(container.textContent).not.toContain('Update');
    expect(region(container)).not.toBeNull();
    expect(region(container).textContent).toBe('');
  });

  it('widening from 700 to 1366 with a build waiting puts "Update ready." into the same region element', async () => {
    const container = await mountShellAt(700);
    await buildWaits();
    const before = region(container);
    expect(before.textContent).toBe('');
    await setWidth(1366);
    expect(region(container)).toBe(before);
    expect(before.textContent).toBe('Update ready.');
    expect(updateButton(container)).not.toBeNull();
  });

  it('narrowing from 1366 to 700 takes Update away and empties the same region', async () => {
    const container = await mountShellAt(1366);
    await buildWaits();
    const before = region(container);
    await setWidth(700);
    expect(region(container)).toBe(before);
    expect(before.textContent).toBe('');
    expect(updateButton(container)).toBeNull();
  });

  it('pressing Update empties the region, and a pass below 724 and back while Updating says nothing again', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const container = await mountShellAt(1366);
    await buildWaits();
    const before = region(container);
    expect(before.textContent).toBe('Update ready.');
    await act(async () => {
      updateButton(container).click();
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(updateButton(container).textContent).toBe('Updating');
    expect(region(container)).toBe(before);
    expect(before.textContent).toBe('');
    await setWidth(700);
    expect(updateButton(container)).toBeNull();
    expect(region(container)).toBe(before);
    expect(before.textContent).toBe('');
    await setWidth(1366);
    expect(updateButton(container).textContent).toBe('Updating');
    expect(region(container)).toBe(before);
    expect(before.textContent).toBe('');
  });
});

// ---- the hook over the real flush and a mounted writer (plan 15-13's fake repository) ----

let writes = [];
let controls = null;
let probe = null;

function Writer() {
  const writer = useDraftWriter('v-a', 'create');
  const [createDraft, setCreateDraft] = useState(() => blankCreateDraft({ recipeId: 'r-a', versionId: 'v-a', name: '' }));
  const penOpenedAtRef = useRef(null);
  useKeptDraft({
    writer,
    versionId: 'v-a',
    recipeId: 'r-a',
    batchId: undefined,
    version: null,
    batches: [],
    loadFailed: false,
    mode: 'reading',
    amendingBatchId: null,
    penDraft: null,
    draft: null,
    amendBaseline: null,
    amendOpener: null,
    penOpenedAtRef,
    onRestorePlan: () => {},
    onRestoreRecord: () => {},
    creating: true,
    cleanPayload: null,
    createDraft,
    onRestoreCreate: setCreateDraft,
    onPageStatus: () => {},
    navigate: () => {},
  });
  controls = { type: (name) => setCreateDraft(blankCreateDraft({ recipeId: 'r-a', versionId: 'v-a', name })) };
  return null;
}

function Probe() {
  probe = useNewBuild();
  return null;
}

async function settleMicrotasks() {
  for (let i = 0; i < 10; i += 1) {
    await act(async () => {
      await Promise.resolve();
    });
  }
}

describe('useNewBuild over the real flush (T-15-19)', () => {
  async function mountWriterAndProbe() {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    writes = [];
    repo.saveDraft.mockImplementation(
      (record) =>
        new Promise((resolve, reject) => {
          writes.push({ record, resolve, reject });
        }),
    );
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    current = { container, root };
    await act(async () => {
      root.render(
        <StrictMode>
          <Writer />
          <Probe />
        </StrictMode>,
      );
    });
    await settleMicrotasks();
    await act(async () => {
      controls.type('Olive oil, bowl frozen overnight');
    });
    await act(async () => {
      vi.advanceTimersByTime(250);
    });
    await settleMicrotasks();
    expect(writes).toHaveLength(1);
    await buildWaits();
    expect(probe.offered).toBe(true);
  }

  it('take() leaves busy set and asks for nothing while a write is out, then goes on when it lands', async () => {
    await mountWriterAndProbe();
    await act(async () => {
      probe.take();
    });
    await settleMicrotasks();
    expect(probe.busy).toBe(true);
    expect(probe.refused).toBe(false);
    expect(fake.update).not.toHaveBeenCalled();

    await act(async () => {
      writes[0].resolve(true);
    });
    await settleMicrotasks();
    expect(fake.update).toHaveBeenCalledTimes(1);
    expect(probe.busy).toBe(true);
    expect(probe.refused).toBe(false);
  });

  it('a refused write returns busy to false, keeps the offer, and takes nothing over', async () => {
    await mountWriterAndProbe();
    let taken;
    await act(async () => {
      taken = probe.take();
    });
    await settleMicrotasks();
    expect(probe.busy).toBe(true);

    await act(async () => {
      writes[0].resolve(false);
    });
    await settleMicrotasks();
    expect(probe.busy).toBe(false);
    expect(probe.refused).toBe(true);
    await expect(taken).resolves.toBe('flush-failed');
    expect(probe.offered).toBe(true);
    expect(fake.update).not.toHaveBeenCalled();
  });

  it('a failed write does the same', async () => {
    await mountWriterAndProbe();
    let taken;
    await act(async () => {
      taken = probe.take();
    });
    await settleMicrotasks();
    await act(async () => {
      writes[0].reject(new Error('store down'));
    });
    await settleMicrotasks();
    expect(probe.busy).toBe(false);
    expect(probe.refused).toBe(true);
    await expect(taken).resolves.toBe('flush-failed');
    expect(probe.offered).toBe(true);
    expect(fake.update).not.toHaveBeenCalled();
  });
});

// ---- look-update-why-line: the line a refused press says (15-REVIEW.md IN-01, IN-06) ----

const WHY_LINE = 'This version is open in another tab. Save or cancel it there before updating.';

// A routed page that owns the notice, as CreationPage does in Sid's drawn case.
function OwnNotice() {
  const [message] = usePageNotice();
  return (
    <div className="own-notice">
      <PageNotice message={message} />
    </div>
  );
}

describe('a refused Update press says why in the page notice (look-update-why-line, IN-01, IN-06)', () => {
  async function mountRefusingShell(page) {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    writes = [];
    repo.saveDraft.mockImplementation(
      (record) =>
        new Promise((resolve, reject) => {
          writes.push({ record, resolve, reject });
        }),
    );
    const container = await mountShellAt(1366, page);
    await settleMicrotasks();
    await act(async () => {
      controls.type('Olive oil, bowl frozen overnight');
    });
    await act(async () => {
      vi.advanceTimersByTime(250);
    });
    await settleMicrotasks();
    expect(writes).toHaveLength(1);
    await buildWaits();
    return container;
  }

  async function pressAndRefuse(container) {
    await act(async () => {
      updateButton(container).click();
    });
    await settleMicrotasks();
    expect(updateButton(container).textContent).toBe('Updating');
    await act(async () => {
      writes[0].resolve(false);
    });
    await settleMicrotasks();
  }

  it("a refused press shows the line in the routed page's own notice, and the region does not say \"Update ready.\" again", async () => {
    const container = await mountRefusingShell(
      <>
        <Writer />
        <OwnNotice />
      </>,
    );
    const before = region(container);
    expect(before.textContent).toBe('Update ready.');
    await pressAndRefuse(container);
    expect(container.querySelectorAll('.page-status')).toHaveLength(1);
    expect(container.querySelector('.own-notice .page-status').textContent).toBe(WHY_LINE);
    expect(updateButton(container).textContent).toBe('Update');
    expect(updateButton(container).hasAttribute('aria-busy')).toBe(false);
    expect(region(container)).toBe(before);
    expect(before.textContent).toBe('');
    expect(fake.update).not.toHaveBeenCalled();
    expect(UPDATE_REFUSED_STATUS).toBe(WHY_LINE);
  });

  it("with no page notice registered, the Shell's own notice shows the line, and it clears after 5 s as Import's refusals do", async () => {
    const container = await mountRefusingShell(
      <>
        <Writer />
        <p>Home page</p>
      </>,
    );
    await pressAndRefuse(container);
    expect(container.querySelectorAll('.page-status')).toHaveLength(1);
    expect(container.querySelector('.page-status').textContent).toBe(WHY_LINE);
    await act(async () => {
      vi.advanceTimersByTime(4999);
    });
    expect(container.querySelector('.page-status').textContent).toBe(WHY_LINE);
    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    expect(container.querySelector('.page-status').textContent).toBe('');
    expect(region(container).textContent).toBe('');
  });

  it('after a refused press, a pass below 724 and back keeps the same region empty', async () => {
    const container = await mountRefusingShell(
      <>
        <Writer />
        <OwnNotice />
      </>,
    );
    const before = region(container);
    await pressAndRefuse(container);
    expect(before.textContent).toBe('');
    await setWidth(700);
    expect(updateButton(container)).toBeNull();
    expect(region(container)).toBe(before);
    expect(before.textContent).toBe('');
    await setWidth(1366);
    expect(updateButton(container).textContent).toBe('Update');
    expect(region(container)).toBe(before);
    expect(before.textContent).toBe('');
  });

  it('a press whose takeover throws says the same line', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fake.update.mockImplementation(() => {
      throw new Error('worker gone');
    });
    const container = await mountShellAt(1366);
    await buildWaits();
    await act(async () => {
      updateButton(container).click();
    });
    await settleMicrotasks();
    expect(updateButton(container).textContent).toBe('Update');
    expect(updateButton(container).hasAttribute('aria-busy')).toBe(false);
    expect(container.querySelector('.page-status').textContent).toBe(WHY_LINE);
    expect(region(container).textContent).toBe('');
  });

  it('a takeover that times out says nothing new in the page notice', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const container = await mountShellAt(1366);
    await buildWaits();
    await act(async () => {
      updateButton(container).click();
    });
    await settleMicrotasks();
    expect(updateButton(container).textContent).toBe('Updating');
    await act(async () => {
      vi.advanceTimersByTime(10000);
    });
    await settleMicrotasks();
    expect(updateButton(container).textContent).toBe('Update');
    expect(updateButton(container).hasAttribute('aria-busy')).toBe(false);
    expect(container.querySelector('.page-status').textContent).toBe('');
    expect(container.textContent).not.toContain('another tab');
  });
});

// ---- bug-update-discards-rename-and-new-recipe-text: the two forms and the Update press ----

const RENAME_LINE = 'Save or cancel your changes to Olive oil before updating.';
const NEW_LINE = 'Start or cancel the new recipe before updating.';
const RECIPE = { id: 'r-a', name: 'Olive oil', description: 'Grassy and green.' };

// A page's own Update, as the Too old panel and This device press it.
function OwnUpdate() {
  const { press } = useShellUpdate();
  return (
    <button type="button" className="own-update" onClick={press}>
      Update here
    </button>
  );
}

let keepCreation = null;

// The Notebook, with a kept creation's draft row that the test can bring in.
function NotebookWithLateDraft() {
  const [draft, setDraft] = useState(null);
  keepCreation = setDraft;
  return <NotebookList versions={[]} draft={draft} />;
}

describe('Rename and New recipe beside a waiting build, over the real forms', () => {
  async function mountForm(page) {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const container = await mountShellAt(1366, page);
    await buildWaits();
    return container;
  }

  const rename = (onSave = () => {}) => <RecipeBand recipe={RECIPE} onSave={onSave} />;
  const notebook = <NotebookList versions={[]} />;

  const field = (container, label) => container.querySelector(`textarea[aria-label="${label}"]`);
  const notices = (container) => [...container.querySelectorAll('.page-status')].map((line) => line.textContent);

  async function click(element) {
    await act(async () => {
      element.click();
    });
    await settleMicrotasks();
  }

  const clickNamed = (container, name) =>
    click([...container.querySelectorAll('button')].find((button) => button.textContent === name));

  async function type(input, text) {
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(input, text);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  async function expectRefused(container, input, line, press = () => updateButton(container)) {
    const value = input.value;
    await act(async () => input.focus());
    await click(press());
    expect(notices(container)).toEqual([line]);
    expect(fake.update).not.toHaveBeenCalled();
    expect(input.isConnected).toBe(true);
    expect(input.value).toBe(value);
    expect(document.activeElement).toBe(input);
    expect(updateButton(container).textContent).toBe('Update');
    expect(updateButton(container).hasAttribute('aria-busy')).toBe(false);
    expect(region(container).textContent).toBe('');
  }

  async function expectTaken(container) {
    await click(updateButton(container));
    expect(fake.update).toHaveBeenCalledTimes(1);
    expect(updateButton(container).textContent).toBe('Updating');
  }

  it('Rename with the name changed refuses, naming the recipe, and Cancel lets the next press through (update-form-text)', async () => {
    const container = await mountForm(rename());
    await clickNamed(container, 'Rename');
    await type(field(container, 'Recipe name'), 'Olive oil, roasted');
    await expectRefused(container, field(container, 'Recipe name'), RENAME_LINE);
    await clickNamed(container, 'Cancel');
    await expectTaken(container);
  });

  it('Rename with the description changed refuses until the Save has landed (update-form-text)', async () => {
    let land;
    const onSave = () =>
      new Promise((resolve) => {
        land = resolve;
      });
    const container = await mountForm(rename(onSave));
    await clickNamed(container, 'Rename');
    await type(field(container, 'Recipe description'), 'Grassy, green and bitter.');
    await expectRefused(container, field(container, 'Recipe description'), RENAME_LINE);
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
    await clickNamed(container, 'Save');
    await click(updateButton(container));
    expect(notices(container)).toEqual([RENAME_LINE]);
    expect(fake.update).not.toHaveBeenCalled();
    await act(async () => {
      land();
    });
    await settleMicrotasks();
    await expectTaken(container);
  });

  it('New recipe with a name typed refuses, and Cancel lets the next press through (update-form-text)', async () => {
    const container = await mountForm(notebook);
    await clickNamed(container, 'New recipe');
    await type(field(container, 'Name'), 'Pistachio');
    await expectRefused(container, field(container, 'Name'), NEW_LINE);
    await clickNamed(container, 'Cancel');
    await expectTaken(container);
  });

  it("a page's own Update refuses the same way, once (update-form-text)", async () => {
    const container = await mountForm(
      <>
        <OwnUpdate />
        {rename()}
      </>,
    );
    await clickNamed(container, 'Rename');
    await type(field(container, 'Recipe name'), 'Olive oil, roasted');
    await expectRefused(container, field(container, 'Recipe name'), RENAME_LINE, () => container.querySelector('.own-update'));
  });

  it('a name changed while the new worker takes over keeps the page (update-form-text)', async () => {
    stopWatch();
    fake.calls.length = 0;
    stopWatch = startNewBuildWatch(fake.registerSW, {
      nav: { serviceWorker: { controller: {} } },
      doc: new EventTarget(),
      win: new EventTarget(),
    });
    const container = await mountForm(rename());
    await clickNamed(container, 'Rename');
    await expectTaken(container);
    await type(field(container, 'Recipe name'), 'Olive oil, roasted');
    await act(async () => {
      fake.calls[0].onNeedReload();
    });
    await settleMicrotasks();
    expect(notices(container)).toEqual([RENAME_LINE]);
    expect(field(container, 'Recipe name').value).toBe('Olive oil, roasted');
    expect(updateButton(container).textContent).toBe('Update');
    expect(updateButton(container).hasAttribute('aria-busy')).toBe(false);
  });

  it('Rename with the name changed and typed back does not hold Update (update-form-open)', async () => {
    const container = await mountForm(rename());
    await clickNamed(container, 'Rename');
    await type(field(container, 'Recipe name'), 'Olive oil, roasted');
    await type(field(container, 'Recipe name'), 'Olive oil');
    await expectTaken(container);
    expect(notices(container)).toEqual(['']);
  });

  it('New recipe open with an empty name does not hold Update (update-form-open)', async () => {
    const container = await mountForm(notebook);
    await clickNamed(container, 'New recipe');
    await expectTaken(container);
    expect(notices(container)).toEqual(['']);
  });

  // A typed name keeps the entry, and its hold, beside another window's new recipe (17.1-02); with no word in it the
  // row still takes its place.
  it("New recipe's entry, once a kept creation's row takes its place, does not hold Update (update-form-open)", async () => {
    const container = await mountForm(<NotebookWithLateDraft />);
    await clickNamed(container, 'New recipe');
    await type(field(container, 'Name'), '  ');
    await act(async () => {
      keepCreation({ payload: { name: 'Kept' } });
    });
    expect(field(container, 'Name')).toBeNull();
    await expectTaken(container);
    expect(notices(container)).toEqual(['']);
  });

  // What a window stepping aside for a newer database waits for: whether the end of the last hold has come.
  function watchFreed() {
    const watched = { freed: updateFreed(), settled: false };
    watched.freed?.then(() => {
      watched.settled = true;
    });
    return watched;
  }

  // A page whose Start is out until `landed`, and then leaves for the editor.
  function NotebookThatStarts({ landed }) {
    const [gone, setGone] = useState(false);
    return gone ? <p>The editor</p> : <NotebookList versions={[]} onStart={() => landed.then(() => setGone(true))} />;
  }

  it('updateFreed is null with no form, with an untouched Rename and with New recipe open and empty', async () => {
    const container = await mountForm(
      <>
        {rename()}
        {notebook}
      </>,
    );
    expect(updateFreed()).toBeNull();
    await clickNamed(container, 'Rename');
    expect(updateFreed()).toBeNull();
    await clickNamed(container, 'Cancel');
    await clickNamed(container, 'New recipe');
    expect(updateFreed()).toBeNull();
  });

  it.each([
    ['Rename', () => rename(), 'Recipe name', 'Olive oil, roasted', 'Olive oil'],
    ['New recipe', () => notebook, 'Name', 'Pistachio', ''],
  ])('updateFreed, %s with a typed name, settles on Cancel and on the text cleared', async (opener, page, label, typed, cleared) => {
    const container = await mountForm(page());
    for (const end of [() => clickNamed(container, 'Cancel'), () => type(field(container, label), cleared)]) {
      await clickNamed(container, opener);
      await type(field(container, label), typed);
      const watched = watchFreed();
      await settleMicrotasks();
      expect([watched.freed instanceof Promise, watched.settled]).toEqual([true, false]);
      await end();
      await settleMicrotasks();
      expect([watched.settled, updateFreed()]).toEqual([true, null]);
      if (field(container, label)) await clickNamed(container, 'Cancel');
    }
  });

  it.each([
    ['Rename', (landed) => rename(() => landed), 'Recipe name', 'Save'],
    ['New recipe', (landed) => <NotebookThatStarts landed={landed} />, 'Name', 'Start'],
  ])('updateFreed, %s with its Save or Start out, settles once that has landed and not before', async (opener, page, label, press) => {
    let land;
    const landed = new Promise((resolve) => {
      land = resolve;
    });
    const container = await mountForm(page(landed));
    await clickNamed(container, opener);
    await type(field(container, label), 'Pistachio');
    const watched = watchFreed();
    await clickNamed(container, press);
    expect([watched.freed instanceof Promise, watched.settled]).toEqual([true, false]);
    await act(async () => land());
    await settleMicrotasks();
    expect([watched.settled, updateFreed()]).toEqual([true, null]);
  });
});
