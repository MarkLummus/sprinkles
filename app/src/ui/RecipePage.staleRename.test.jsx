// @vitest-environment jsdom
//
// 17-09 Task 3 (F1, D-09, T-17-80): a Rename saves with the recipe its form was filled from as `expected`, so a
// form filled before another device's change landed never writes its old description over it silently: the
// store keeps the other device's recipe as a copy (plan 17-19's checked recipe save) and the band shows the
// recipe as stored. A real repository over fake-indexeddb on a joined device (every record has a base at rev 1),
// the RecipePage mounted whole; the pulled recipe lands through repository.applyPulled with no pen registered
// and the page not read again.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { locks as nodeLocks } from 'node:worker_threads';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route, useParams } from 'react-router';

const box = vi.hoisted(() => ({ repo: null }));
vi.mock('../store/repository.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, repository: new Proxy({}, { get: (_, key) => box.repo[key] }) };
});

import { createRepository } from '../store/repository.js';
import { RecipePage } from './RecipePage.jsx';
import { RecipeBand } from './RecipeBand.jsx';
import { CatalogFixture } from './catalog.fixtures.jsx';
import { SEED_CATALOG } from '../data/seed-catalog.js';
import { seedRecipeGroups } from '../data/seed-recipes.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const group = structuredClone(seedRecipeGroups.find((entry) => entry.recipe.id === 'pineapple'));
const VERSION = group.versions[0];
const BATCH = group.batches[0];
const FIRST = { ...structuredClone(group.recipe), description: 'First description' };
const PULLED = { ...structuredClone(FIRST), name: 'Pulled name' };
const VERSION_PATH = `/notebook/${FIRST.id}/${VERSION.id}`;

async function joinedDevice() {
  let seq = 1;
  const baseRow = (tbl, record) => ({ key: `${tbl}:${record.id}`, tbl, id: record.id, rev: 1, seq: seq++, base: structuredClone(record) });
  const repository = createRepository();
  await repository.applyFirstCopy({
    recipes: [structuredClone(FIRST)],
    versions: [structuredClone(VERSION)],
    batches: [structuredClone(BATCH)],
    bases: [baseRow('recipes', FIRST), baseRow('versions', VERSION), baseRow('batches', BATCH)],
    state: { key: 'device', dataVersion: 1, cursor: 30, copiedAt: '2026-12-16T09:00:00.000Z' },
  });
  return repository;
}

// What another device's change comes as: one pulled page with the recipe at rev 2.
const pulledPage = (body) => ({ items: [{ kind: 'record', tbl: 'recipes', id: body.id, rev: 2, seq: 41, body: JSON.stringify(body) }], cursor: 41, next: false });

let current = null;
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

function Keyed() {
  const { recipeId, versionId } = useParams();
  return <RecipePage key={`${recipeId}::${versionId}`} onPageStatus={() => {}} />;
}

async function flush(until, turns = 120) {
  for (let i = 0; i < turns; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    if (until()) return;
  }
}

async function mountPage() {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  current = { container, root };
  await act(async () => {
    root.render(
      <CatalogFixture catalog={SEED_CATALOG}>
        <MemoryRouter initialEntries={[VERSION_PATH]}>
          <Routes>
            <Route path="/notebook/:recipeId/:versionId" element={<Keyed />} />
          </Routes>
        </MemoryRouter>
      </CatalogFixture>,
    );
  });
  await flush(() => current.container.querySelector('.notebook-recipe') !== null);
  return container;
}

const bandOf = () => current.container.querySelector('.notebook-recipe');
const buttonByText = (scope, text) => [...scope.querySelectorAll('button')].find((button) => button.textContent.trim() === text) ?? null;
const nameField = () => bandOf().querySelector('textarea[aria-label="Recipe name"]');
const descriptionField = () => bandOf().querySelector('textarea[aria-label="Recipe description"]');

async function click(element) {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

async function setValue(element, value) {
  const proto = element.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
  await act(async () => {
    setter.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function saveRename() {
  await click(buttonByText(bandOf(), 'Save'));
  await flush(() => nameField() === null);
  expect(nameField()).toBeNull();
}

beforeEach(async () => {
  globalThis.indexedDB = new IDBFactory();
  box.repo = await joinedDevice();
  installMatchMedia();
});

afterEach(async () => {
  if (current) {
    await act(async () => current.root.unmount());
    current.container.remove();
    current = null;
  }
  if (originalMatchMedia === undefined) delete window.matchMedia;
  else window.matchMedia = originalMatchMedia;
  originalMatchMedia = null;
  delete Element.prototype.scrollIntoView;
  vi.restoreAllMocks();
});

describe('a Rename saved over a recipe that changed under its form (F1)', () => {
  it('a Rename saved from a form opened before a pull landed: saveRecipe gets the form\'s recipe and the recipe the form was filled from, the stored recipe is the form\'s, it waits at the base rev below the pulled one, and the band shows the stored recipe', async () => {
    await mountPage();
    const save = vi.spyOn(box.repo, 'saveRecipe');

    // The form is open and filled before the pull lands: an opening after it would take the stored recipe.
    await click(buttonByText(bandOf(), 'Rename'));
    await flush(() => false, 3);
    await box.repo.applyPulled(pulledPage(PULLED));
    expect(descriptionField().value).toBe('First description');
    await setValue(nameField(), 'Renamed pineapple');
    await saveRename();

    const form = { id: FIRST.id, name: 'Renamed pineapple', description: 'First description' };
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0][0]).toEqual(form);
    expect(save.mock.calls[0][1].expected).toEqual(FIRST);
    expect(await box.repo.getRecipe(FIRST.id)).toEqual(form);
    const waiting = await box.repo.waitingChanges();
    expect(waiting).toHaveLength(1);
    expect(waiting[0]).toMatchObject({ tbl: 'recipes', id: FIRST.id, baseRev: 1, body: form });
    expect(bandOf().querySelector('h1').textContent).toBe('Renamed pineapple');
    expect(bandOf().textContent).toContain('First description');
    expect(buttonByText(bandOf(), 'Rename')).not.toBeNull();
    expect(bandOf().querySelector('.form-status')).toBeNull();
  });

  it('Rename opened over a recipe that changed under it and saved with nothing typed leaves the pulled recipe, nothing waits, and the band shows the pulled name', async () => {
    await mountPage();
    await box.repo.applyPulled(pulledPage(PULLED));

    await click(buttonByText(bandOf(), 'Rename'));
    await saveRename();

    expect(await box.repo.getRecipe(FIRST.id)).toEqual(PULLED);
    expect(await box.repo.waitingCount()).toBe(0);
    expect(bandOf().querySelector('h1').textContent).toBe('Pulled name');
  });

  it('a Rename with nothing changed under it: saveRecipe is given expected equal to the stored recipe and the stored recipe is the form\'s, as before', async () => {
    await mountPage();
    const save = vi.spyOn(box.repo, 'saveRecipe');

    await click(buttonByText(bandOf(), 'Rename'));
    await setValue(nameField(), 'Renamed pineapple');
    await saveRename();

    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0][1].expected).toEqual(FIRST);
    expect(await box.repo.getRecipe(FIRST.id)).toEqual({ id: FIRST.id, name: 'Renamed pineapple', description: 'First description' });
    expect(bandOf().querySelector('h1').textContent).toBe('Renamed pineapple');
  });
});

// Quick 261226-tio: the change arrives while the form is open, so it waits on the recipe's row until the Save.
describe('a Rename saved while another device\'s change waits behind the form', () => {
  const KEY = `recipes:${FIRST.id}`;
  const THEIRS = { ...structuredClone(FIRST), description: 'Their description' };
  const useLocks = (locks) => Object.defineProperty(globalThis.navigator, 'locks', { value: locks, configurable: true });
  afterEach(() => {
    delete globalThis.navigator.locks;
  });

  async function openRenameAndHold() {
    await mountPage();
    await click(buttonByText(bandOf(), 'Rename'));
    await flush(() => false, 3);
    const out = await box.repo.applyPulled(pulledPage(THEIRS), { openPens: new Set([KEY]) });
    expect(out.held).toHaveLength(1);
    await setValue(nameField(), 'Renamed pineapple');
  }

  it('the band shows his name and their description at once', async () => {
    useLocks(nodeLocks);
    await openRenameAndHold();
    await saveRename();

    expect(bandOf().querySelector('h1').textContent).toBe('Renamed pineapple');
    expect(bandOf().querySelector('.notebook-recipe__description').textContent).toBe('Their description');
    expect((await box.repo.waitingChanges())[0]).toMatchObject({ baseRev: 2, body: { name: 'Renamed pineapple', description: 'Their description' } });
  });

  it('with another window\'s pen on the recipe, the Save is given its key and the change stays held', async () => {
    useLocks({
      request: (...args) => nodeLocks.request(...args),
      query: async () => {
        const { held } = await nodeLocks.query();
        return { held: [...held, { name: `sprinkles-pen:${KEY}`, clientId: 'another window', mode: 'shared' }] };
      },
    });
    await openRenameAndHold();
    const save = vi.spyOn(box.repo, 'saveRecipe');
    await saveRename();

    expect(save.mock.calls[0][1].openPens).toEqual([KEY]);
    expect(bandOf().querySelector('.notebook-recipe__description').textContent).toBe('First description');
    expect((await box.repo.waitingChanges())[0]).toMatchObject({ baseRev: 1, body: { name: 'Renamed pineapple', description: 'First description' } });
  });
});

describe('RecipeBand hands over the recipe its form was filled from', () => {
  it('RecipeBand hands as expected the recipe its form was filled from, not a newer prop: rendered with one recipe, Rename opened, rendered again with another description while Rename is open, then saved', async () => {
    const onSave = vi.fn(async () => {});
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    current = { container, root };
    await act(async () => {
      root.render(<RecipeBand recipe={FIRST} onSave={onSave} />);
    });
    await click(buttonByText(container, 'Rename'));
    await act(async () => {
      root.render(<RecipeBand recipe={PULLED} onSave={onSave} />);
    });
    const name = container.querySelector('textarea[aria-label="Recipe name"]');
    expect(container.querySelector('textarea[aria-label="Recipe description"]').value).toBe('First description');
    await setValue(name, 'Renamed pineapple');
    await click(buttonByText(container, 'Save'));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][1]).toEqual(FIRST);
    expect(onSave.mock.calls[0][0]).toEqual({ id: FIRST.id, name: 'Renamed pineapple', description: 'First description' });
  });

  it('a second opening fills the form from the recipe then in hand', async () => {
    const onSave = vi.fn(async () => {});
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    current = { container, root };
    await act(async () => {
      root.render(<RecipeBand recipe={FIRST} onSave={onSave} />);
    });
    await click(buttonByText(container, 'Rename'));
    await click(buttonByText(container, 'Cancel'));
    await act(async () => {
      root.render(<RecipeBand recipe={PULLED} onSave={onSave} />);
    });
    await click(buttonByText(container, 'Rename'));
    await click(buttonByText(container, 'Save'));

    expect(onSave.mock.calls[0][1]).toEqual(PULLED);
    expect(onSave.mock.calls[0][0].name).toBe('Pulled name');
  });
});
