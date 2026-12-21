// @vitest-environment jsdom
//
// 17-12 (SYNC-06, CLASH-02; D-05, D-09, D-10; notices.html): what a recipe's page says when the sync engine applied
// a change that concerns it, and when the page is read again. The engine's applied state is a hand-made context
// value here (the engine itself is plan 17-08's); the page, the repository and the open-pen registry are real.
//
// The page reads the app's repository, which here is a proxy to a fresh one over its own database for each case, so
// a case can also hand the same repository to a real engine (the last describe).
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { act, useMemo, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';

const box = vi.hoisted(() => ({ repo: null }));
vi.mock('../store/repository.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, repository: new Proxy({}, { get: (_, key) => box.repo[key] }) };
});
const flushControl = vi.hoisted(() => ({ impl: null, real: null }));
vi.mock('./useKeptDraft.js', async (importOriginal) => {
  const actual = await importOriginal();
  flushControl.real = actual.flushAllKeptDrafts;
  return { ...actual, flushAllKeptDrafts: (...args) => flushControl.impl(...args) };
});

import { createRepository } from '../store/repository.js';
import { createRecipe } from '../domain/newRecipe.js';
import { rowFromLibraryRecord } from '../domain/versionRow.js';
import { createBatch } from '../domain/batch.js';
import { library } from '../data/library.js';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { seedIfEmpty } from '../store/seed.js';
import { loadCatalog } from '../store/catalog.js';
import { RecipePageForRoute } from '../router.jsx';
import { CatalogProvider } from './CatalogContext.jsx';
import { VERSION_SAVED_STATUS } from './RecipePage.jsx';
import { DeviceStateContext } from './deviceStateContext.js';
import { openPenVersionIds } from './openPens.js';
import { createClient } from '../central/client.js';
import { runFirstCopy } from '../central/firstCopy.js';
import { createSync } from '../central/sync.js';
import { fakeCentral } from '../../tests/fake-central.js';
import { DeviceStateProvider } from './DeviceState.jsx';
import { useDeviceState } from './deviceStateContext.js';
import { CLASH_NOTICE, PEN_NOTICE, UPDATED_NOTICE, useSyncNotice } from './useSyncNotice.js';
import * as syncNotice from './useSyncNotice.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const RECIPE_ID = 'standard-base';
const VERSION_ID = 'standard-base-v2';
const PAGE_PATH = `/notebook/${RECIPE_ID}/${VERSION_ID}`;

const NOTHING = { revision: 0, recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] };

// The device state's value with an applied state the test moves: `rise({ recipeIds: [...] })` raises the revision
// by one and names the recipes in the lists given.
const control = { set: null, applied: NOTHING, setHeld: null };
function FakeDevice({ start = NOTHING, held: startHeld = [], children }) {
  const [applied, setApplied] = useState(start);
  const [held, setHeld] = useState(startHeld);
  control.set = setApplied;
  control.setHeld = setHeld;
  const value = useMemo(() => ({ behind: false, waiting: 0, known: true, sync: { applied, held }, run: () => {} }), [applied, held]);
  return <DeviceStateContext value={value}>{children}</DeviceStateContext>;
}

async function rise(lists) {
  await act(async () => {
    control.set((previous) => ({ ...NOTHING, ...lists, revision: previous.revision + 1 }));
  });
}

let mounted = [];
async function mountInto(tree) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const entry = { container, root };
  mounted.push(entry);
  await act(async () => root.render(tree));
  return entry;
}

async function settle(until = () => false, turns = 80) {
  for (let i = 0; i < turns; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    if (until()) return;
  }
}

async function click(element) {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

let originalMatchMedia = null;
function installMatchMedia() {
  Element.prototype.scrollIntoView = vi.fn();
  originalMatchMedia = window.matchMedia;
  window.matchMedia = (query) => {
    const max = query.match(/max-width:\s*([\d.]+)px/);
    const min = query.match(/min-width:\s*([\d.]+)px/);
    let matches = false;
    if (max) matches = 1280 <= Number(max[1]);
    else if (min) matches = 1280 >= Number(min[1]);
    return { matches, media: query, addEventListener() {}, removeEventListener() {} };
  };
}

let catalog = null;
beforeEach(async () => {
  flushControl.impl = flushControl.real;
  installMatchMedia();
  // Every case has a store of its own: the seeded recipes and no kept draft.
  globalThis.indexedDB = new IDBFactory();
  box.repo = createRepository();
  await seedIfEmpty(box.repo);
  catalog = await loadCatalog(box.repo);
});

afterEach(async () => {
  for (const { root, container } of mounted) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => root.unmount());
    container.remove();
  }
  mounted = [];
  control.set = null;
  control.setHeld = null;
  if (originalMatchMedia === undefined) delete window.matchMedia;
  else window.matchMedia = originalMatchMedia;
  originalMatchMedia = null;
  delete Element.prototype.scrollIntoView;
});

// ---- the hook alone -------------------------------------------------------------------------------------------

const said = [];
const penControl = { set: null };
function Harness({ recipeId = RECIPE_ID, startOpen = false }) {
  const [penOpen, setPenOpen] = useState(startOpen);
  penControl.set = setPenOpen;
  const revision = useSyncNotice({ recipeId, penOpen, announce: (message) => said.push(message) });
  return <p data-revision>{revision}</p>;
}

const revisionOf = (entry) => Number(entry.container.querySelector('[data-revision]').textContent);
const setPen = (open) => act(async () => penControl.set(open));

async function mountHarness(props = {}, start = NOTHING) {
  said.length = 0;
  return mountInto(
    <FakeDevice start={start}>
      <Harness {...props} />
    </FakeDevice>,
  );
}

describe('the words are the board\'s', () => {
  it('the three sentences', () => {
    expect(UPDATED_NOTICE).toBe('Updated from another device.');
    expect(PEN_NOTICE).toBe('Changed on another device. What you typed is kept; the change shows once you save or cancel.');
    expect(CLASH_NOTICE).toBe('Changed on two devices. The last change was kept; the other is saved as a copy.');
  });
});

describe('useSyncNotice, nothing open', () => {
  it('the recipe in recipeIds: "Updated from another device." once and the page revision raised once', async () => {
    const entry = await mountHarness();
    await rise({ recipeIds: [RECIPE_ID] });
    expect(said).toEqual([UPDATED_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('a re-render with the same revision announces nothing (CLASH-02 idempotency)', async () => {
    const entry = await mountHarness();
    await rise({ recipeIds: [RECIPE_ID] });
    await setPen(false);
    await act(async () => control.set((previous) => ({ ...previous })));
    expect(said).toEqual([UPDATED_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('the revision standing at mount raises nothing', async () => {
    const entry = await mountHarness({}, { ...NOTHING, revision: 4, recipeIds: [RECIPE_ID] });
    expect(said).toEqual([]);
    expect(revisionOf(entry)).toBe(0);
  });

  it('another recipe in every list: nothing said, no re-mount', async () => {
    const entry = await mountHarness();
    await rise({ recipeIds: ['other'], keptRecipeIds: ['other'], heldRecipeIds: ['other'] });
    expect(said).toEqual([]);
    expect(revisionOf(entry)).toBe(0);
  });
});

describe('useSyncNotice, a pen or a kept draft open', () => {
  it('a pen open and the recipe in heldRecipeIds: the pen sentence once and the page is not re-mounted', async () => {
    const entry = await mountHarness({ startOpen: true });
    await rise({ heldRecipeIds: [RECIPE_ID] });
    expect(said).toEqual([PEN_NOTICE]);
    expect(revisionOf(entry)).toBe(0);
  });

  it('an amend pen open and a store answer held under it: the pen sentence once, no re-mount; when the pen closes and the held answer lands, "Updated from another device." once (K28)', async () => {
    const entry = await mountHarness({ startOpen: true });
    await rise({ heldRecipeIds: [RECIPE_ID] });
    expect(said).toEqual([PEN_NOTICE]);
    await setPen(false);
    expect(revisionOf(entry)).toBe(0);
    expect(said).toEqual([PEN_NOTICE]);
    await rise({ recipeIds: [RECIPE_ID] });
    expect(said).toEqual([PEN_NOTICE, UPDATED_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('the pen closed by Cancel and a revision with the recipe in recipeIds: the page re-mounts and says "Updated from another device."', async () => {
    const entry = await mountHarness({ startOpen: true });
    await setPen(false);
    await rise({ recipeIds: [RECIPE_ID] });
    expect(said).toEqual([UPDATED_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('Rename open and the recipe in recipeIds: nothing said and no re-mount; Rename closed: one re-mount and one sentence (K64)', async () => {
    const entry = await mountHarness({ startOpen: true });
    await rise({ recipeIds: [RECIPE_ID] });
    expect(said).toEqual([]);
    expect(revisionOf(entry)).toBe(0);
    await setPen(false);
    expect(said).toEqual([UPDATED_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
    await setPen(true);
    await setPen(false);
    expect(said).toEqual([UPDATED_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('a sibling version applied under the pen (the recipe in recipeIds): nothing said; the pen closed: one re-mount and "Updated from another device." once (K65)', async () => {
    const entry = await mountHarness({ startOpen: true });
    await rise({ recipeIds: [RECIPE_ID] });
    await rise({ recipeIds: [RECIPE_ID] });
    expect(said).toEqual([]);
    await setPen(false);
    expect(said).toEqual([UPDATED_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('the recipe in heldRecipeIds with a kept draft and no pen open: the pen sentence (K68)', async () => {
    const entry = await mountHarness();
    await rise({ heldRecipeIds: [RECIPE_ID] });
    expect(said).toEqual([PEN_NOTICE]);
    expect(revisionOf(entry)).toBe(0);
  });

  it('a mark made for one recipe is not spent on another when the page moves on', async () => {
    const entry = await mountHarness({ startOpen: true });
    await rise({ recipeIds: [RECIPE_ID] });
    await act(async () => {
      entry.root.render(
        <FakeDevice>
          <Harness recipeId="another-recipe" startOpen />
        </FakeDevice>,
      );
    });
    await setPen(false);
    expect(said).toEqual([]);
  });
});

describe('useSyncNotice, the clash and the lists together', () => {
  it('the recipe in keptRecipeIds with no pen open: the clash sentence once and a re-mount showing the store\'s body (C19)', async () => {
    const entry = await mountHarness();
    await rise({ keptRecipeIds: [RECIPE_ID] });
    expect(said).toEqual([CLASH_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('the recipe in keptRecipeIds with a pen open: the clash sentence, and the pen is not rewritten', async () => {
    const entry = await mountHarness({ startOpen: true });
    await rise({ keptRecipeIds: [RECIPE_ID] });
    expect(said).toEqual([CLASH_NOTICE]);
    expect(revisionOf(entry)).toBe(0);
    await setPen(false);
    expect(revisionOf(entry)).toBe(0);
    expect(said).toEqual([CLASH_NOTICE]);
  });

  it('the recipe in recipeIds only, no pen and no kept draft (a merged batch): "Updated from another device." once, one re-mount, and the pen sentence is not said', async () => {
    const entry = await mountHarness();
    await rise({ recipeIds: [RECIPE_ID] });
    expect(said).toEqual([UPDATED_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('heldRecipeIds and recipeIds with a pen open: the pen sentence once and no re-mount, then one re-mount and "Updated from another device." when the pen closes', async () => {
    const entry = await mountHarness({ startOpen: true });
    await rise({ heldRecipeIds: [RECIPE_ID], recipeIds: [RECIPE_ID] });
    expect(said).toEqual([PEN_NOTICE]);
    expect(revisionOf(entry)).toBe(0);
    await setPen(false);
    expect(said).toEqual([PEN_NOTICE, UPDATED_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('heldRecipeIds and recipeIds with a kept draft and no pen open: the pen sentence once and one re-mount', async () => {
    const entry = await mountHarness();
    await rise({ heldRecipeIds: [RECIPE_ID], recipeIds: [RECIPE_ID] });
    expect(said).toEqual([PEN_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('keptRecipeIds and recipeIds with no pen open: the clash sentence once and one re-mount', async () => {
    const entry = await mountHarness();
    await rise({ keptRecipeIds: [RECIPE_ID], recipeIds: [RECIPE_ID] });
    expect(said).toEqual([CLASH_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('keptRecipeIds and heldRecipeIds: the clash sentence only, and no re-mount', async () => {
    const entry = await mountHarness({ startOpen: true });
    await rise({ keptRecipeIds: [RECIPE_ID], heldRecipeIds: [RECIPE_ID] });
    expect(said).toEqual([CLASH_NOTICE]);
    expect(revisionOf(entry)).toBe(0);
  });

  it('with no device state (a default build) nothing is said and nothing is raised', async () => {
    said.length = 0;
    const entry = await mountInto(<Harness />);
    expect(said).toEqual([]);
    expect(revisionOf(entry)).toBe(0);
  });
});

// ---- a hold that ends with the page on another version --------------------------------------------------------------

describe('useSyncNotice, a pen that held a change is left for another version (bug-sync-version-saved-replaced-by-updated)', () => {
  const V = 'version-v';
  const W = 'version-w';
  const holdControl = { set: null };
  function HoldHarness() {
    const [place, setPlace] = useState({ versionId: V, holdKey: `versions:${V}` });
    holdControl.set = setPlace;
    const revision = useSyncNotice({
      recipeId: RECIPE_ID,
      versionId: place.versionId,
      holdKey: place.holdKey,
      penOpen: place.holdKey !== null,
      announce: (message) => said.push(message),
    });
    return <p data-revision>{revision}</p>;
  }
  const move = (place) => act(async () => holdControl.set(place));
  const heldOnV = [{ key: `versions:${V}` }];

  async function mountHold({ held = heldOnV } = {}) {
    said.length = 0;
    return mountInto(
      <FakeDevice held={held}>
        <HoldHarness />
      </FakeDevice>,
    );
  }

  it('the pen leaves for another version with the change held, then the change lands: the page is read again and nothing is said', async () => {
    const entry = await mountHold();
    await move({ versionId: W, holdKey: null });
    await act(async () => control.setHeld([]));
    await rise({ recipeIds: [RECIPE_ID] });
    expect(said).toEqual([]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('the pen closes on the same version (Cancel): the change lands with "Updated from another device." once (K28)', async () => {
    const entry = await mountHold();
    await move({ versionId: V, holdKey: null });
    await act(async () => control.setHeld([]));
    await rise({ recipeIds: [RECIPE_ID] });
    expect(said).toEqual([UPDATED_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('the pen leaves for another version with nothing held: the next change says "Updated from another device." once', async () => {
    const entry = await mountHold({ held: [] });
    await move({ versionId: W, holdKey: null });
    await rise({ recipeIds: [RECIPE_ID] });
    expect(said).toEqual([UPDATED_NOTICE]);
    expect(revisionOf(entry)).toBe(1);
  });

  it('the mark is spent by the landing: a later change from another device is said as before', async () => {
    const entry = await mountHold();
    await move({ versionId: W, holdKey: null });
    await act(async () => control.setHeld([]));
    await rise({ recipeIds: [RECIPE_ID] });
    expect(said).toEqual([]);
    await rise({ recipeIds: [RECIPE_ID] });
    expect(said).toEqual([UPDATED_NOTICE]);
    expect(revisionOf(entry)).toBe(2);
  });

  it('the route holds the new version for one render before the pen closes: the mark is the version that held the change', async () => {
    const entry = await mountHold();
    await move({ versionId: W, holdKey: `versions:${W}` });
    await move({ versionId: W, holdKey: null });
    await rise({ recipeIds: [RECIPE_ID] });
    expect(said).toEqual([]);
    expect(revisionOf(entry)).toBe(1);
  });
});

// ---- the recipe page --------------------------------------------------------------------------------------------

async function mountPage(path = PAGE_PATH) {
  const entry = await mountInto(
    <FakeDevice>
      <CatalogProvider initialCatalog={catalog}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route element={<Outlet context={0} />}>
              <Route path="/notebook/:recipeId/:versionId" element={<RecipePageForRoute />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </CatalogProvider>
    </FakeDevice>,
  );
  await settle(() => entry.container.querySelector('.notebook-recipe__name') !== null);
  return entry;
}

const nameOf = (entry) => entry.container.querySelector('.notebook-recipe__name')?.textContent ?? null;
const noticeOf = (entry) => entry.container.querySelector('.page-status')?.textContent ?? null;

// What another device's change comes as in the store: the recipe renamed.
async function renamedElsewhere(name) {
  const recipe = await box.repo.getRecipe(RECIPE_ID);
  await box.repo.saveRecipe({ ...recipe, name });
}

describe('the recipe page, nothing open (tracer)', () => {
  it('a change to the recipe on screen re-mounts the page on the store\'s newer record and says "Updated from another device."', async () => {
    const entry = await mountPage();
    const before = nameOf(entry);
    expect(entry.container.querySelectorAll('.page-status')).toHaveLength(1);
    expect(noticeOf(entry)).toBe('');

    await renamedElsewhere('Standard base, changed elsewhere');
    expect(nameOf(entry)).toBe(before);
    await rise({ recipeIds: [RECIPE_ID] });
    await settle(() => nameOf(entry) === 'Standard base, changed elsewhere');

    expect(nameOf(entry)).toBe('Standard base, changed elsewhere');
    expect(noticeOf(entry)).toBe(UPDATED_NOTICE);
    expect(entry.container.querySelectorAll('.page-status')).toHaveLength(1);
  });

  it('a change to another recipe leaves the page and its notice alone', async () => {
    const entry = await mountPage();
    await rise({ recipeIds: ['some-other-recipe'] });
    expect(noticeOf(entry)).toBe('');
  });
});

const buttonByText = (scope, text) => [...scope.querySelectorAll('button')].find((button) => button.textContent.trim() === text) ?? null;
const penOf = (entry) => entry.container.querySelector('form[aria-label="Next version"]');
const field = (scope, label) => scope.querySelector(`[aria-label="${label}"]`);

async function type(element, value) {
  const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
  await act(async () => {
    setter.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function openPen(entry) {
  await settle(() => buttonByText(entry.container, 'Next version') !== null);
  await click(buttonByText(entry.container, 'Next version'));
  await settle(() => penOf(entry) !== null);
  expect(penOf(entry)).not.toBeNull();
}

describe('the recipe page, a pen open', () => {
  it('registers the key of its version (261218-ppi: versions:<id>, no bare id, no recipe) while the pen is open; a change to the recipe leaves what was typed, says nothing, and shows after Cancel', async () => {
    const entry = await mountPage();
    expect(openPenVersionIds().has(`versions:${VERSION_ID}`)).toBe(false);
    await openPen(entry);
    expect(openPenVersionIds().has(`versions:${VERSION_ID}`)).toBe(true);
    expect(openPenVersionIds().has(VERSION_ID)).toBe(false);
    expect(openPenVersionIds().has(`recipes:${RECIPE_ID}`)).toBe(false);
    await type(field(entry.container, 'Version name'), 'less milk');

    const before = nameOf(entry);
    await renamedElsewhere('Standard base, changed under the pen');
    await rise({ recipeIds: [RECIPE_ID] });
    await settle();
    expect(penOf(entry)).not.toBeNull();
    expect(field(entry.container, 'Version name').value).toBe('less milk');
    expect(nameOf(entry)).toBe(before);
    expect(noticeOf(entry)).toBe('');

    await click(buttonByText(penOf(entry), 'Cancel'));
    await settle(() => nameOf(entry) === 'Standard base, changed under the pen');
    expect(penOf(entry)).toBeNull();
    expect(nameOf(entry)).toBe('Standard base, changed under the pen');
    expect(noticeOf(entry)).toBe(UPDATED_NOTICE);
    await settle(() => !openPenVersionIds().has(`versions:${VERSION_ID}`));
    expect(openPenVersionIds().has(`versions:${VERSION_ID}`)).toBe(false);
  });

  it('an amend pen (Correct) registers the key of its batch and no version key, and lets it go after Cancel (261218-ppi)', async () => {
    const entry = await mountPage('/notebook/coconut/coconut-v1');
    await settle(() => entry.container.querySelector('.batch-row__correct') !== null);
    expect(openPenVersionIds().size).toBe(0);
    await click(entry.container.querySelector('.batch-row__correct'));
    await settle(() => openPenVersionIds().size > 0);
    expect(openPenVersionIds().has('batches:coconut-v1-batch-01')).toBe(true);
    expect(openPenVersionIds().has('versions:coconut-v1')).toBe(false);
    expect(openPenVersionIds().has('coconut-v1')).toBe(false);
    expect(openPenVersionIds().has('coconut-v1-batch-01')).toBe(false);

    await click(buttonByText(entry.container.querySelector('.batch-margin--pen'), 'Cancel'));
    await settle(() => openPenVersionIds().size === 0);
    expect(openPenVersionIds().has('batches:coconut-v1-batch-01')).toBe(false);
  });

  it('a change held for the pen says the pen sentence in the page\'s one notice and the page is not re-mounted', async () => {
    const entry = await mountPage();
    await openPen(entry);
    await type(field(entry.container, 'Version name'), 'less milk');
    await rise({ heldRecipeIds: [RECIPE_ID] });
    expect(noticeOf(entry)).toBe(PEN_NOTICE);
    expect(entry.container.querySelectorAll('.page-status')).toHaveLength(1);
    expect(field(entry.container, 'Version name').value).toBe('less milk');
  });

  it('the pen closed by Cancel while its close is still writing: the registration is released after the write settles, not before (Q5)', async () => {
    const entry = await mountPage();
    await openPen(entry);
    expect(openPenVersionIds().has(`versions:${VERSION_ID}`)).toBe(true);

    let finish = null;
    flushControl.impl = () =>
      new Promise((resolve) => {
        finish = () => resolve(true);
      });
    await click(buttonByText(penOf(entry), 'Cancel'));
    await settle(() => penOf(entry) === null);
    expect(penOf(entry)).toBeNull();
    // The close has not settled: the version is still held.
    await settle(() => false, 5);
    expect(finish).not.toBeNull();
    expect(openPenVersionIds().has(`versions:${VERSION_ID}`)).toBe(true);

    await act(async () => finish());
    await settle(() => !openPenVersionIds().has(`versions:${VERSION_ID}`));
    expect(openPenVersionIds().has(`versions:${VERSION_ID}`)).toBe(false);
  });
});

describe('the recipe page, Rename open', () => {
  const renameOf = (entry) => entry.container.querySelector('.notebook-recipe');
  const nameField = (entry) => renameOf(entry).querySelector('textarea[aria-label="Recipe name"]');

  it('a change to the recipe leaves the half-typed name, registers the recipe and not the version (261218-ppi: recipes:<id>), and shows once Rename closes (K64, T-17-61)', async () => {
    const entry = await mountPage();
    await click(buttonByText(renameOf(entry), 'Rename'));
    await settle(() => nameField(entry) !== null);
    expect(openPenVersionIds().has(`recipes:${RECIPE_ID}`)).toBe(true);
    expect(openPenVersionIds().has(`versions:${VERSION_ID}`)).toBe(false);
    expect(openPenVersionIds().has(VERSION_ID)).toBe(false);
    await type(nameField(entry), 'Half typed na');

    await renamedElsewhere('Standard base, changed under Rename');
    await rise({ recipeIds: [RECIPE_ID] });
    await settle();
    expect(nameField(entry).value).toBe('Half typed na');
    expect(noticeOf(entry)).toBe('');

    await click(buttonByText(renameOf(entry), 'Cancel'));
    await settle(() => nameOf(entry) === 'Standard base, changed under Rename');
    expect(nameField(entry)).toBeNull();
    expect(nameOf(entry)).toBe('Standard base, changed under Rename');
    expect(noticeOf(entry)).toBe(UPDATED_NOTICE);
    await settle(() => !openPenVersionIds().has(`recipes:${RECIPE_ID}`));
    expect(openPenVersionIds().has(`recipes:${RECIPE_ID}`)).toBe(false);
  });

  it('Rename closed with nothing pulled: the page is not re-mounted and nothing is said', async () => {
    const entry = await mountPage();
    await click(buttonByText(renameOf(entry), 'Rename'));
    await settle(() => nameField(entry) !== null);
    await click(buttonByText(renameOf(entry), 'Cancel'));
    await settle(() => nameField(entry) === null);
    expect(noticeOf(entry)).toBe('');
  });
});

// ---- focus across a re-read -------------------------------------------------------------------------------------

describe('focus across a re-read (bug-sync-update-from-other-device-drops-focus)', () => {
  const nextVersion = (entry) => buttonByText(entry.container, 'Next version');

  it('with nothing open, focus on Next version stays on Next version when a change from another device reads the page again', async () => {
    const entry = await mountPage();
    await settle(() => nextVersion(entry) !== null);
    const before = nextVersion(entry);
    before.focus();
    expect(document.activeElement).toBe(before);

    await renamedElsewhere('Standard base, changed while focused');
    await rise({ recipeIds: [RECIPE_ID] });
    await settle(() => nameOf(entry) === 'Standard base, changed while focused');
    await settle(() => false, 10);

    expect(nameOf(entry)).toBe('Standard base, changed while focused');
    expect(nextVersion(entry)).not.toBe(before);
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(nextVersion(entry));
  });

  it('a pen closed by Cancel onto a marked page: focus is on Next version after the page is read again', async () => {
    const entry = await mountPage();
    await openPen(entry);
    await type(field(entry.container, 'Version name'), 'less milk');
    await renamedElsewhere('Standard base, changed under the pen');
    await rise({ recipeIds: [RECIPE_ID] });
    await settle();

    await click(buttonByText(penOf(entry), 'Cancel'));
    await settle(() => nameOf(entry) === 'Standard base, changed under the pen');
    await settle(() => false, 10);

    expect(penOf(entry)).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(nextVersion(entry));
  });

  it('a change from another device that takes away the control focus was on: focus is on the version heading after the page is read again (decide-sync-focus-when-control-gone)', async () => {
    const now = '2026-12-21T09:00:00.000Z';
    const rows = [
      rowFromLibraryRecord({ id: 'wholeMilk', entry: library.wholeMilk }, { id: 'row-a', grams: 500 }),
      rowFromLibraryRecord({ id: 'sucrose', entry: library.sucrose }, { id: 'row-b', grams: 100 }),
    ];
    const { recipe, version } = createRecipe(
      { name: 'Focus recipe', versionLabel: 'Version 1', rows },
      { recipeId: 'r-focus', versionId: 'v-focus', now },
    );
    await box.repo.createRecipeWithVersion({ recipe, version });

    const entry = await mountPage('/notebook/r-focus/v-focus');
    await settle(() => buttonByText(entry.container, 'Edit') !== null);
    const edit = buttonByText(entry.container, 'Edit');
    expect(edit).not.toBeNull();
    edit.focus();
    expect(document.activeElement).toBe(edit);

    // Another device records a batch for this version, which takes Edit off the page.
    await box.repo.saveBatch(createBatch(version, { churnDate: '2026-12-20' }, null, { id: 'b-focus', now, catalog: SEED_CATALOG }));
    await rise({ recipeIds: ['r-focus'] });
    await settle(() => buttonByText(entry.container, 'Edit') === null);
    await settle(() => false, 10);

    expect(buttonByText(entry.container, 'Edit')).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(entry.container.querySelector('h2.notebook-version__identity'));
  });

  it('focus on the body when a change from another device reads the page again: no control had focus, so focus is not moved to the version heading', async () => {
    const entry = await mountPage();
    await settle(() => nextVersion(entry) !== null);
    if (document.activeElement !== document.body) document.activeElement.blur();
    expect(document.activeElement).toBe(document.body);

    await renamedElsewhere('Standard base, changed with focus on the body');
    await rise({ recipeIds: [RECIPE_ID] });
    await settle(() => nameOf(entry) === 'Standard base, changed with focus on the body');
    await settle(() => false, 10);

    expect(nameOf(entry)).toBe('Standard base, changed with focus on the body');
    expect(document.activeElement).toBe(document.body);
  });

  describe('the helpers', () => {
    const build = (labels) => {
      const root = document.createElement('div');
      for (const label of labels) {
        const button = document.createElement('button');
        button.textContent = label;
        root.appendChild(button);
      }
      document.body.appendChild(root);
      return root;
    };
    let roots = [];
    const make = (labels) => {
      const root = build(labels);
      roots.push(root);
      return root;
    };
    afterEach(() => {
      for (const root of roots) root.remove();
      roots = [];
    });

    it('the second of three buttons with the same words is found again, with the DOM rebuilt the same and with another control before them', () => {
      const first = make(['Edit', 'Edit', 'Edit']);
      first.querySelectorAll('button')[1].focus();
      const place = syncNotice.focusPlace(first);
      expect(place).not.toBeNull();
      first.remove();

      const same = make(['Edit', 'Edit', 'Edit']);
      expect(syncNotice.returnFocus(same, place)).toBe(true);
      expect(document.activeElement).toBe(same.querySelectorAll('button')[1]);

      const inserted = make(['Other', 'Edit', 'Edit', 'Edit']);
      expect(syncNotice.returnFocus(inserted, place)).toBe(true);
      expect(document.activeElement).toBe(inserted.querySelectorAll('button')[2]);
    });

    it('a control whose words changed with the same number of controls is found by its position', () => {
      const before = make(['One', 'Two', 'Three']);
      before.querySelectorAll('button')[1].focus();
      const place = syncNotice.focusPlace(before);
      before.remove();

      const after = make(['One', 'Two, changed', 'Three']);
      expect(syncNotice.returnFocus(after, place)).toBe(true);
      expect(document.activeElement).toBe(after.querySelectorAll('button')[1]);
    });

    it('a control that is gone with the count changed is not replaced and focus is not moved', () => {
      const before = make(['One', 'Two', 'Three']);
      before.querySelectorAll('button')[1].focus();
      const place = syncNotice.focusPlace(before);
      before.remove();

      const after = make(['One', 'Three']);
      expect(syncNotice.returnFocus(after, place)).toBe(false);
      expect(document.activeElement).toBe(document.body);
    });

    it('focus outside the root, on the body, or no root: no place', () => {
      const root = make(['One', 'Two']);
      const outside = make(['Elsewhere']);
      outside.querySelector('button').focus();
      expect(syncNotice.focusPlace(root)).toBeNull();
      outside.querySelector('button').blur();
      expect(document.activeElement).toBe(document.body);
      expect(syncNotice.focusPlace(root)).toBeNull();
      expect(syncNotice.focusPlace(null)).toBeNull();
    });
  });
});

// ---- the real engine --------------------------------------------------------------------------------------------

describe('the recipe page over a real engine and a second device', () => {
  const seen = { value: null };
  function Probe() {
    const value = useDeviceState();
    seen.value = value;
    return null;
  }

  async function joinedDevice(central) {
    globalThis.indexedDB = new IDBFactory();
    const device = createRepository();
    await seedIfEmpty(device);
    const client = createClient({ transport: central, timeoutMs: 1000 });
    expect(await runFirstCopy({ repository: device, client, secureContext: false })).toEqual({ end: 'ready', offline: false });
    return { repository: device, client };
  }

  // A second device (joined after the page's, before anything changes) that renames the recipe and sends it.
  async function otherDeviceRenames(other, name) {
    const engine = createSync({ repository: other.repository, client: other.client, sleep: async () => {}, locks: null, channel: null });
    const recipe = await other.repository.getRecipe(RECIPE_ID);
    await other.repository.saveRecipe({ ...recipe, name }, { expected: recipe });
    expect((await engine.run('other')).end).toBe('ok');
    engine.dispose();
  }

  // The same, for the version: its sheet title changes and goes out as a checked save (the seeded v2 has no batch and
  // no child, so the store takes it).
  async function otherDeviceRetitles(other, sheetTitle) {
    const engine = createSync({ repository: other.repository, client: other.client, sleep: async () => {}, locks: null, channel: null });
    const version = await other.repository.getVersion(VERSION_ID);
    await other.repository.saveVersion({ ...version, sheetTitle }, { expected: version });
    expect((await engine.run('other')).end).toBe('ok');
    engine.dispose();
  }

  async function mountJoinedPage(device) {
    box.repo = device.repository;
    const entry = await mountInto(
      <DeviceStateProvider repository={device.repository} client={device.client}>
        <Probe />
        <CatalogProvider initialCatalog={catalog}>
          <MemoryRouter initialEntries={[PAGE_PATH]}>
            <Routes>
              <Route element={<Outlet context={0} />}>
                <Route path="/notebook/:recipeId/:versionId" element={<RecipePageForRoute />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </CatalogProvider>
      </DeviceStateProvider>,
    );
    await settle(() => entry.container.querySelector('.notebook-recipe__name') !== null && seen.value?.known === true);
    return entry;
  }

  it('nothing open: a pulled rename shows on the page and says "Updated from another device."', async () => {
    const central = fakeCentral();
    const device = await joinedDevice(central);
    const other = await joinedDevice(central);
    const entry = await mountJoinedPage(device);
    await otherDeviceRenames(other, 'Renamed on the other device');
    expect(nameOf(entry)).not.toBe('Renamed on the other device');
    await act(async () => {
      await seen.value.run('test');
    });
    await settle(() => nameOf(entry) === 'Renamed on the other device');
    expect(nameOf(entry)).toBe('Renamed on the other device');
    expect(noticeOf(entry)).toBe(UPDATED_NOTICE);
  });

  it('Rename open: the pulled rename is held, the typed name stays and the pen sentence is said; once Rename closes the page shows it (K64, T-17-61)', async () => {
    const central = fakeCentral();
    const device = await joinedDevice(central);
    const other = await joinedDevice(central);
    const entry = await mountJoinedPage(device);
    await otherDeviceRenames(other, 'Renamed on the other device');
    const band = () => entry.container.querySelector('.notebook-recipe');
    const nameField = () => band().querySelector('textarea[aria-label="Recipe name"]');
    const before = nameOf(entry);
    await click(buttonByText(band(), 'Rename'));
    await settle(() => nameField() !== null);
    await type(nameField(), 'Half typed na');

    await act(async () => {
      await seen.value.run('test');
    });
    await settle(() => noticeOf(entry) === PEN_NOTICE);
    expect(noticeOf(entry)).toBe(PEN_NOTICE);
    expect(nameField().value).toBe('Half typed na');
    expect((await box.repo.getRecipe(RECIPE_ID)).name).toBe(before);

    await click(buttonByText(band(), 'Cancel'));
    await settle(() => nameOf(entry) === 'Renamed on the other device');
    expect(nameOf(entry)).toBe('Renamed on the other device');
    expect(noticeOf(entry)).toBe(UPDATED_NOTICE);
  });

  it('a Next version pen open: the pulled rename is applied to the store at once, the typed words stay, no pen sentence is said, and Cancel shows the new name (261218-ppi)', async () => {
    const central = fakeCentral();
    const device = await joinedDevice(central);
    const other = await joinedDevice(central);
    const entry = await mountJoinedPage(device);
    await otherDeviceRenames(other, 'Renamed on the other device');
    const before = nameOf(entry);
    await openPen(entry);
    await type(field(entry.container, 'Version name'), 'less milk');

    await act(async () => {
      await seen.value.run('test');
    });
    await settle(() => false, 20);
    expect((await box.repo.getRecipe(RECIPE_ID)).name).toBe('Renamed on the other device');
    expect(field(entry.container, 'Version name').value).toBe('less milk');
    expect(noticeOf(entry)).toBe('');
    expect(nameOf(entry)).toBe(before);

    await click(buttonByText(penOf(entry), 'Cancel'));
    await settle(() => nameOf(entry) === 'Renamed on the other device');
    expect(nameOf(entry)).toBe('Renamed on the other device');
    expect(noticeOf(entry)).toBe(UPDATED_NOTICE);
  });

  it('a pen closed by Cancel while its draft delete is still out: the held change to the version lands only after the delete has landed (Q5, 261218-ppi)', async () => {
    const central = fakeCentral();
    const device = await joinedDevice(central);
    const other = await joinedDevice(central);
    const entry = await mountJoinedPage(device);
    await otherDeviceRetitles(other, 'Retitled on the other device');
    await openPen(entry);
    await type(field(entry.container, 'Version name'), 'less milk');
    // The pen's draft is written after its debounce.
    await settle(() => false, 40);
    expect(await box.repo.getDraft(VERSION_ID)).not.toBeNull();

    await act(async () => {
      await seen.value.run('test');
    });
    await settle(() => noticeOf(entry) === PEN_NOTICE);
    expect(noticeOf(entry)).toBe(PEN_NOTICE);

    // The draft delete takes a while; the held change must not be applied before it has landed.
    const order = [];
    const realDelete = box.repo.deleteDraft.bind(box.repo);
    const realApplyHeld = box.repo.applyHeld.bind(box.repo);
    box.repo.deleteDraft = async (...args) => {
      await new Promise((resolve) => setTimeout(resolve, 150));
      const result = await realDelete(...args);
      order.push('draft deleted');
      return result;
    };
    box.repo.applyHeld = async (...args) => {
      order.push('held applied');
      return realApplyHeld(...args);
    };
    await click(buttonByText(penOf(entry), 'Cancel'));
    await settle(() => order.includes('held applied'), 120);
    await settle(() => noticeOf(entry) === UPDATED_NOTICE, 120);
    expect((await box.repo.getVersion(VERSION_ID)).sheetTitle).toBe('Retitled on the other device');
    expect(order.filter((step) => step === 'draft deleted')).toHaveLength(1);
    expect(order.indexOf('draft deleted')).toBeLessThan(order.indexOf('held applied'));
    expect(noticeOf(entry)).toBe(UPDATED_NOTICE);
  });
});

describe('Save as new version from a pen holding a change (bug-sync-version-saved-replaced-by-updated)', () => {
  const seen = { value: null };
  function Probe() {
    seen.value = useDeviceState();
    return null;
  }

  async function joinedDevice(central) {
    globalThis.indexedDB = new IDBFactory();
    const device = createRepository();
    await seedIfEmpty(device);
    const client = createClient({ transport: central, timeoutMs: 1000 });
    expect(await runFirstCopy({ repository: device, client, secureContext: false })).toEqual({ end: 'ready', offline: false });
    return { repository: device, client };
  }

  it('the page lands on the new version with "Version saved.", the held change lands on the old version, the new page is read again and the notice stays', async () => {
    const central = fakeCentral();
    const device = await joinedDevice(central);
    const other = await joinedDevice(central);
    box.repo = device.repository;
    const entry = await mountInto(
      <DeviceStateProvider repository={device.repository} client={device.client}>
        <Probe />
        <CatalogProvider initialCatalog={catalog}>
          <MemoryRouter initialEntries={[PAGE_PATH]}>
            <Routes>
              <Route element={<Outlet context={0} />}>
                <Route path="/notebook/:recipeId/:versionId" element={<RecipePageForRoute />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </CatalogProvider>
      </DeviceStateProvider>,
    );
    await settle(() => entry.container.querySelector('.notebook-recipe__name') !== null && seen.value?.known === true);
    // The other device retitles the version and sends it.
    const engine = createSync({ repository: other.repository, client: other.client, sleep: async () => {}, locks: null, channel: null });
    const version = await other.repository.getVersion(VERSION_ID);
    await other.repository.saveVersion({ ...version, sheetTitle: 'Retitled on the other device' }, { expected: version });
    expect((await engine.run('other')).end).toBe('ok');
    engine.dispose();

    await openPen(entry);
    await type(field(entry.container, 'Version name'), 'less milk');
    await settle(() => false, 40);
    expect(await box.repo.getDraft(VERSION_ID)).not.toBeNull();
    await act(async () => {
      await seen.value.run('test');
    });
    await settle(() => noticeOf(entry) === PEN_NOTICE);
    expect(noticeOf(entry)).toBe(PEN_NOTICE);

    // The held change waits on a gate, so the landing comes after the page has moved to the new version.
    let openGate;
    const gate = new Promise((resolve) => {
      openGate = resolve;
    });
    const realApplyHeld = box.repo.applyHeld.bind(box.repo);
    box.repo.applyHeld = async (...args) => {
      await gate;
      return realApplyHeld(...args);
    };
    await click(buttonByText(penOf(entry), 'Save as new version'));
    await settle(() => noticeOf(entry) === VERSION_SAVED_STATUS && entry.container.querySelector('.notebook-version__identity') !== null);
    expect(noticeOf(entry)).toBe(VERSION_SAVED_STATUS);
    expect(penOf(entry)).toBeNull();
    const heading = entry.container.querySelector('.notebook-version__identity');
    expect(heading).not.toBeNull();
    const revisionBefore = seen.value.sync.applied.revision;

    openGate();
    await settle(() => seen.value.sync.applied.revision > revisionBefore);
    await settle(() => false, 20);

    expect((await box.repo.getVersion(VERSION_ID)).sheetTitle).toBe('Retitled on the other device');
    expect(seen.value.sync.applied.revision).toBeGreaterThan(revisionBefore);
    expect(noticeOf(entry)).toBe(VERSION_SAVED_STATUS);
    const headingAfter = entry.container.querySelector('.notebook-version__identity');
    expect(headingAfter).not.toBeNull();
    expect(headingAfter).not.toBe(heading);
    expect(document.activeElement).not.toBe(document.body);
  });
});
