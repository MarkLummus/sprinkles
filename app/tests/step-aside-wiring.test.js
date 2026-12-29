// @vitest-environment jsdom
//
// What main.jsx hands the store for the step aside a newer database version asks for. Vitest cannot import main.jsx,
// whose virtual:pwa-register only the build knows, so a Vite server of its own loads it, with stand-ins around it.
import path from 'node:path';
import { createServer } from 'vite';
import { afterAll, describe, expect, it, vi } from 'vitest';

// The store records what it is handed, and the seeding never answers, so no page is drawn.
const STAND_INS = {
  'virtual:pwa-register': 'export const registerSW = () => () => {};',
  '/store/repository.js': 'export const repository = globalThis.__wiring;',
  '/store/seed.js': 'export const seedIfEmpty = () => new Promise(() => {});',
  '/router.jsx': 'export const App = () => null;',
  '/offline/newBuild.js': 'export const startNewBuildWatch = () => () => {};',
  '/offline/persistence.js': 'export const askToKeepStorage = () => {};',
};

const standIns = {
  name: 'stand-ins',
  enforce: 'pre',
  resolveId: (source) => {
    const found = Object.keys(STAND_INS).find((end) => source === end || (end.startsWith('/') && source.endsWith(end)));
    return found ? `\0stand-in:${found}` : null;
  },
  load: (id) => (id.startsWith('\0stand-in:') ? STAND_INS[id.slice('\0stand-in:'.length)] : null),
};

let server = null;
afterAll(async () => {
  await server?.close();
  vi.unstubAllGlobals();
  delete globalThis.__wiring;
});

describe('main.jsx', () => {
  it('hands the step aside the flush of every kept draft, and the question whether a form still holds', async () => {
    const repository = { onBlocked: vi.fn(), beforeStepAside: vi.fn(), connectOtherTabs: vi.fn() };
    globalThis.__wiring = repository;
    document.body.innerHTML = '<div id="root"></div>';
    server = await createServer({
      root: path.resolve(import.meta.dirname, '..'),
      configFile: false,
      logLevel: 'silent',
      define: { __CENTRAL_STORE__: 'false' },
      server: { middlewareMode: true, hmr: false, watch: null },
      optimizeDeps: { noDiscovery: true },
      plugins: [standIns],
    });
    const { flushAllKeptDrafts } = await server.ssrLoadModule('/src/ui/useKeptDraft.js');
    const { updateFreed } = await server.ssrLoadModule('/src/ui/shellUpdate.js');
    // Its top-level wait for the seeding never ends.
    server.ssrLoadModule('/src/main.jsx').catch(() => {});
    await vi.waitFor(() => expect(repository.beforeStepAside).toHaveBeenCalled(), 30000);
    expect(repository.beforeStepAside.mock.calls).toEqual([[flushAllKeptDrafts, updateFreed]]);
  }, 60000);
});
