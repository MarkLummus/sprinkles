// 261214-dy5 (16-REVIEW.md WR-02, audit 2026-12-14 claim 6): Start on a device with no copy must load the
// page afresh at the address first opened, hash or not. jsdom carries out no page load, and the jsdom tests
// hand in a reload spy, so they cannot tell a load from a jump within the page; that is why this file runs
// a real engine.
//
// It builds the app with the central store compiled in (SPRINKLES_CENTRAL on) into a fresh temporary
// folder (never app/dist, which Mark's own preview serves and Mark deploys) and serves it with Vite's
// preview(), which is not a dev server (components-ring.test.js explains why that matters). /api is
// answered by tests/fake-central.js through context.route. Service workers are blocked, since
// context.route sees every request only then, and an init script deletes navigator.serviceWorker so the
// copy does not wait 10 s for a worker that cannot come (Ready then leaves out the offline sentence; the
// reload path is untouched).
//
// Playwright WebKit and Chrome are not the iPad: every result here is device-unverified.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { preview } from 'vite';
import { chromium, webkit } from 'playwright-core';
import { fakeCentral } from './fake-central.js';
import { DATA_VERSION } from '../src/domain/dataVersion.js';

const run = promisify(execFile);
const APP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VIEWPORT = { width: 1366, height: 1024 };
const REGION = '.shell > p.visually-hidden[role="status"]';

// [opened, landing]. The pair with no hash passes before the fix, so it shows the harness reaches a load.
const ADDRESSES = [
  ['/notebook#x', '/notebook#x'],
  ['/notebook?tab=1&signin#top', '/notebook?tab=1#top'],
  ['/notebook', '/notebook'],
];

let outDir;
let server;
let baseUrl;
const browsers = {};

beforeAll(async () => {
  outDir = mkdtempSync(path.join(tmpdir(), 'sprinkles-start-'));
  await run('npx', ['vite', 'build', '--outDir', outDir, '--emptyOutDir', '--logLevel', 'warn'], {
    cwd: APP_DIR,
    env: { ...process.env, NODE_ENV: 'production', SPRINKLES_CENTRAL: 'on' },
    maxBuffer: 16 * 1024 * 1024,
  });
  server = await preview({
    root: APP_DIR,
    logLevel: 'silent',
    build: { outDir },
    preview: { host: '127.0.0.1', port: 4418, strictPort: false, open: false },
  });
  baseUrl = server.resolvedUrls.local[0].replace(/\/$/, '');
  browsers.WebKit = await webkit.launch();
  browsers.Chrome = await chromium.launch({ channel: 'chrome' });
}, 180_000);

afterAll(async () => {
  for (const browser of Object.values(browsers)) await browser.close().catch(() => {});
  await new Promise((resolve) => (server ? server.httpServer.close(resolve) : resolve()));
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

describe.each(['WebKit', 'Chrome'])('%s', (engine) => {
  it.each(ADDRESSES)(`${engine}: Start at %s loads a new document at %s and runs the open check`, async (opened, landing) => {
    const context = await browsers[engine].newContext({ viewport: VIEWPORT, deviceScaleFactor: 1, serviceWorkers: 'block' });
    try {
      await context.addInitScript(() => {
        delete Navigator.prototype.serviceWorker;
      });
      let central = fakeCentral();
      const asked = [];
      await context.route(
        (url) => url.pathname.startsWith('/api/'),
        async (route) => {
          const request = route.request();
          const url = new URL(request.url());
          asked.push(url.pathname);
          const response = await central(url.pathname + url.search, { method: request.method(), headers: request.headers() });
          await route.fulfill({
            status: response.status,
            headers: Object.fromEntries(response.headers),
            body: await response.text(),
          });
        },
      );
      const page = await context.newPage();
      await page.goto(baseUrl + opened);
      await page.getByRole('heading', { level: 1, name: 'Ready', exact: true }).waitFor({ timeout: 20_000 });
      expect(await page.locator(REGION).textContent()).toBe('Ready.');

      await page.evaluate(() => {
        window.__beforeStart = true;
      });
      // The central store moves ahead, so a joined device's open check answers 426.
      central = fakeCentral({ dataVersion: DATA_VERSION + 1 });
      const mark = asked.length;

      const loaded = page.waitForEvent('load', { timeout: 10_000 }).then(
        () => true,
        () => false,
      );
      await page.getByRole('button', { name: 'Start', exact: true }).click();
      expect(await loaded, 'Start loads a new document').toBe(true);

      await page.locator('a[href="/this-device"]').waitFor({ timeout: 10_000 });
      expect(await page.evaluate(() => window.__beforeStart)).toBeUndefined();
      expect(page.url()).toBe(baseUrl + landing);
      expect(asked.slice(mark).filter((p) => p === '/api/state')).toHaveLength(1);
      expect(await page.locator('a[href="/this-device"]').textContent()).toContain('Update needed');
      const line = await page.locator(REGION).textContent();
      expect(line).toBe('Update needed.');
      expect(line).not.toContain('Ready');
    } finally {
      await context.close();
    }
  }, 40_000);
});
