// @vitest-environment jsdom
//
// Quick 261214-rny: the page for an address the router has no page for, as sketch 021's address-not-found.html
// draws it (R4_NotFound, decision 10) and as sketch 018 decision 46 gives the State panel its fifth variant.
// The page stands inside the Shell as the Shell route's catch-all, so these tests mount the Shell with three
// routed children and the catch-all, in a Shell with no first-copy provider (a default build). The first-copy
// path, in a real engine, is tests/first-copy-start.test.js.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { StrictMode, act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route } from 'react-router';

vi.mock('../store/repository.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, repository: { listDrafts: () => Promise.resolve([]) } };
});

const flushControl = vi.hoisted(() => ({ impl: async () => true }));
vi.mock('./useKeptDraft.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, flushAllKeptDrafts: (...args) => flushControl.impl(...args) };
});

import { startNewBuildWatch } from '../offline/newBuild.js';
import { Shell } from './Shell.jsx';
import { NotFoundPage } from './NotFoundPage.jsx';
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

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  const fakeSW = { registerSW: () => vi.fn() };
  stopWatch = startNewBuildWatch(fakeSW.registerSW, { doc: new EventTarget(), win: new EventTarget() });
  flushControl.impl = async () => true;
  document.title = 'Sprinkles';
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
  document.title = 'Sprinkles';
});

async function mount({ entry = '/nothing-here', initialWidth = 1366 } = {}) {
  installMatchMedia(initialWidth);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push({ container, root });
  await act(async () => {
    root.render(
      <StrictMode>
        <CatalogFixture>
          <MemoryRouter initialEntries={[entry]}>
            <Routes>
              <Route element={<Shell />}>
                <Route path="/" element={<p>Home page</p>} />
                <Route path="/notebook" element={<p>Notebook page</p>} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </CatalogFixture>
      </StrictMode>,
    );
  });
  return container;
}

describe('the not-found page (sketch 021 decision 10, sketch 018 decision 46)', () => {
  it('shows the bar and, in the page place, the State panel with the title, the line and one Home link', async () => {
    const container = await mount();
    expect(container.querySelector('.shell__head')).not.toBeNull();
    expect(container.querySelector('.shell__tools a[href="/search"]')).not.toBeNull();
    const main = container.querySelector('main.shell__main');
    const panels = main.querySelectorAll('div.sc-panel');
    expect(panels).toHaveLength(1);
    const panel = panels[0];
    expect([...panel.children].map((child) => child.tagName)).toEqual(['H1', 'P', 'DIV']);
    const [title, line, acts] = panel.children;
    expect(title.className).toBe('sc-h1');
    expect(title.getAttribute('tabindex')).toBe('-1');
    expect(title.textContent).toBe('Page not found');
    expect(line.className).toBe('sc-body');
    expect(line.textContent).toBe('Sprinkles has no page at this address.');
    expect(acts.className).toBe('sc-acts');
    expect(acts.children).toHaveLength(1);
    const link = acts.children[0];
    expect(link.tagName).toBe('A');
    expect(link.className).toBe('sc-ring sc-link');
    expect(link.getAttribute('data-look')).toBe('app');
    expect(link.getAttribute('tabindex')).toBe('0');
    expect(link.getAttribute('href')).toBe('/');
    expect(link.textContent).toBe('Home');
    expect(panel.querySelector('.sc-count')).toBeNull();
    expect(panel.querySelector('button')).toBeNull();
  });

  it('takes focus on the title on arrival', async () => {
    const container = await mount();
    expect(document.activeElement).toBe(container.querySelector('main h1.sc-h1'));
  });

  it('sets the tab title while it stands and puts Sprinkles back after Home', async () => {
    const container = await mount();
    expect(document.title).toBe('Page not found · Sprinkles');
    await act(async () => container.querySelector('.sc-acts a').click());
    expect(container.textContent).toContain('Home page');
    expect(document.title).toBe('Sprinkles');
  });

  it('never writes the address on the page', async () => {
    const container = await mount({ entry: '/no-such-place-zq7/deeper' });
    expect(container.querySelector('main .sc-panel')).not.toBeNull();
    expect(container.textContent).not.toContain('no-such-place-zq7');
    expect(container.textContent).not.toContain('deeper');
  });

  it.each([1366, 678])('has no current place anywhere at %i wide', async (initialWidth) => {
    const container = await mount({ initialWidth });
    if (initialWidth === 678) expect(container.querySelector('.shell__tabs')).not.toBeNull();
    expect(document.querySelectorAll('[aria-current]')).toHaveLength(0);
  });

  it('adds nothing to the polite region', async () => {
    const container = await mount();
    const region = container.querySelector('.shell > p.visually-hidden[role="status"]');
    expect(region).not.toBeNull();
    expect(region.textContent).toBe('');
  });
});

describe('router.jsx gives the Shell route the not-found page as its last child', () => {
  const raw = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../router.jsx'), 'utf8');
  const source = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

  it('imports NotFoundPage and ends the Shell route children with the catch-all', () => {
    expect(source).toContain("import { NotFoundPage } from './ui/NotFoundPage.jsx';");
    expect(source).toMatch(
      /Component:\s*Shell,\s*children:\s*\[[\s\S]*\{\s*path:\s*'\*',\s*Component:\s*NotFoundPage\s*\},?\s*\]/,
    );
  });

  it("holds path: '*' exactly once on the raw text", () => {
    // The Worker and service-worker sweeps and the Phase 15 and 16 walks read router.jsx's raw text.
    expect(raw.split("path: '*'")).toHaveLength(2);
  });
});
