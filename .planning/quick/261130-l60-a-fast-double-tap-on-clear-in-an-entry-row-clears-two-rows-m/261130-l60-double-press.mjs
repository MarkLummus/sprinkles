// Quick 261130-l60: does a fast double press on Clear in the live Entry list clear one row, in Playwright
// WebKit at 1366 with touch? Six cases, each on a fresh page of /components:
//   double-click, clicks-150, taps, taps-below  (the four double presses: one row goes)
//   single-taps                                 (a tap, 700 ms, a tap: two rows go)
//   keyboard                                    (Enter, Tab, Enter: one row each, at any speed)
// Usage: PROBE_DIST=<scratch build folder> node 261130-l60-double-press.mjs
// Never serves app/dist. Prints one PASS or FAIL line per case, then 'DOUBLE PASS 6' (exit 0) or
// 'DOUBLE FAIL n of 6' (exit 1). device-unverified: Playwright WebKit with a coarse pointer on a Mac, not an iPad.
import { startServers } from '../../milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs';
import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');

if (!process.env.PROBE_DIST) {
  console.log('FAIL setup: PROBE_DIST is not set; build to a scratch folder and pass it (this probe never serves app/dist)');
  process.exit(1);
}
const DIST = path.resolve(process.env.PROBE_DIST);
const APP_DIST = path.join(REPO_ROOT, 'app', 'dist');
const realOf = (p) => {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
};
if (DIST === APP_DIST || realOf(DIST) === realOf(APP_DIST)) {
  console.log(`FAIL setup: PROBE_DIST resolves to app/dist (${DIST}); build to a scratch folder instead`);
  process.exit(1);
}
if (!existsSync(path.join(DIST, 'index.html'))) {
  console.log(`FAIL setup: no index.html in PROBE_DIST ${DIST}`);
  process.exit(1);
}
const PLAYWRIGHT_CORE = process.env.PLAYWRIGHT_CORE ?? path.join(REPO_ROOT, 'app', 'node_modules', 'playwright-core', 'index.mjs');
if (!existsSync(PLAYWRIGHT_CORE)) {
  console.log(`FAIL setup: playwright-core not found at ${PLAYWRIGHT_CORE}`);
  process.exit(1);
}
const { webkit } = await import(pathToFileURL(PLAYWRIGHT_CORE).href);

console.log('NOTE device-unverified: Playwright WebKit with a coarse pointer on a Mac; no line here is an iPad result');

const FIRST = 'Pineapple, version 2';
const THIRD = 'Batch 9 Nov, Mexican Chocolate';
const CLEAR = '[data-live="entries-live"] li:nth-child(1) button';

let passed = 0;
let failed = 0;
const pass = (name, text) => {
  passed += 1;
  console.log(`PASS ${name}: ${text}`);
};
const fail = (name, text) => {
  failed += 1;
  console.log(`FAIL ${name}: ${text}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let servers = null;
let browser = null;
try {
  servers = await startServers({ appRoot: DIST });
  browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width: 1366, height: 1024 },
    hasTouch: true,
    deviceScaleFactor: 1,
    serviceWorkers: 'block',
  });
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(`${servers.appUrl}/`) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
    return route.abort();
  });

  const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

  // A fresh page, a capture-phase click recorder, and the first Clear scrolled to the middle.
  async function open() {
    const page = await context.newPage();
    await page.goto(`${servers.appUrl}/components`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('.cp-page') && !document.querySelector('.app-boot'), null, { timeout: 20000 });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await frames(page);
    await page.evaluate(() => {
      window.__presses = [];
      document.addEventListener(
        'click',
        (event) => {
          if (event.target.closest('[data-live="entries-live"] button')) window.__presses.push(event.detail);
        },
        true,
      );
    });
    return page;
  }
  async function centre(page) {
    await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), CLEAR);
    await frames(page);
    const box = await page.locator(CLEAR).boundingBox();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }
  // Rows left, the first row's words, and where focus is (which row's what, and which element).
  const read = (page) =>
    page.evaluate(() => {
      const rows = [...document.querySelectorAll('[data-live="entries-live"] li.sc-entry')];
      const el = document.activeElement;
      const row = el?.closest('li.sc-entry');
      return {
        rows: rows.length,
        first: rows[0]?.querySelector('.sc-entry__what').textContent ?? null,
        focus: row ? `${el.tagName.toLowerCase()} in "${row.querySelector('.sc-entry__what').textContent}"` : `${el?.tagName.toLowerCase()} outside the list`,
        focusRow: row ? row.querySelector('.sc-entry__what').textContent : null,
        focusTag: el?.tagName.toLowerCase() ?? null,
        details: window.__presses.slice(),
      };
    });

  // The four double presses must clear one row and leave four.
  async function doubleCase(name, press) {
    const page = await open();
    try {
      const p = await centre(page);
      await press(page, p);
      await frames(page);
      const r = await read(page);
      const text = `${r.rows} rows, first "${r.first}", focus ${r.focus}, click details [${r.details.join(', ')}]`;
      if (r.details.includes(0)) return fail(name, `${text}; pointer click reported detail 0: the hold cannot see it`);
      if (r.rows !== 4 || r.first !== FIRST) return fail(name, `${text}; expected 4 rows, first "${FIRST}"`);
      if (r.focusRow !== FIRST) return fail(name, `${text}; focus is not in the row "${FIRST}"`);
      pass(name, text);
    } finally {
      await page.close();
    }
  }

  await doubleCase('double-click', async (page, p) => {
    await page.mouse.move(p.x, p.y);
    await page.mouse.dblclick(p.x, p.y);
  });
  await doubleCase('clicks-150', async (page, p) => {
    await page.mouse.move(p.x, p.y);
    await page.mouse.click(p.x, p.y);
    await sleep(150);
    await page.mouse.click(p.x, p.y);
  });
  await doubleCase('taps', async (page, p) => {
    await page.touchscreen.tap(p.x, p.y);
    await page.touchscreen.tap(p.x, p.y);
  });
  await doubleCase('taps-below', async (page, p) => {
    await page.touchscreen.tap(p.x, p.y + 14);
    await sleep(150);
    await page.touchscreen.tap(p.x, p.y + 14);
  });

  // A tap, a pause past the window, a tap: two rows go, focus on the link of the third row.
  {
    const name = 'single-taps';
    const page = await open();
    try {
      const p = await centre(page);
      await page.touchscreen.tap(p.x, p.y);
      await frames(page);
      await sleep(700);
      await page.touchscreen.tap(p.x, p.y);
      await frames(page);
      const r = await read(page);
      const text = `${r.rows} rows, first "${r.first}", focus ${r.focus}, click details [${r.details.join(', ')}]`;
      if (r.details.includes(0)) fail(name, `${text}; pointer click reported detail 0: the hold cannot see it`);
      else if (r.rows !== 3 || r.first !== THIRD) fail(name, `${text}; expected 3 rows, first "${THIRD}"`);
      else if (r.focusRow !== THIRD || r.focusTag !== 'a') fail(name, `${text}; focus is not on the link of "${THIRD}"`);
      else pass(name, text);
    } finally {
      await page.close();
    }
  }

  // Enter, Tab, Enter with no wait: one row each, focus on the next row's link, then its Clear, then the next link.
  {
    const name = 'keyboard';
    const page = await open();
    try {
      await centre(page);
      await page.evaluate((s) => document.querySelector(s).focus(), CLEAR);
      await frames(page);
      const t0 = Date.now();
      await page.keyboard.press('Enter');
      await frames(page);
      const a = await read(page);
      await page.keyboard.press('Tab');
      await frames(page);
      const b = await read(page);
      await page.keyboard.press('Enter');
      const elapsed = Date.now() - t0;
      await frames(page);
      const c = await read(page);
      const text = `after Enter: ${a.rows} rows, focus ${a.focus}; after Tab: focus ${b.focus}; after Enter: ${c.rows} rows, focus ${c.focus}; click details [${c.details.join(', ')}]; ${elapsed} ms from first Enter to second`;
      if (c.details.length === 0 || c.details.some((d) => d !== 0)) fail(name, `${text}; keyboard click details are not all 0`);
      else if (a.rows !== 4 || a.focusRow !== FIRST || a.focusTag !== 'a') fail(name, `${text}; the first Enter did not leave 4 rows with focus on the link of "${FIRST}"`);
      else if (b.focusRow !== FIRST || b.focusTag !== 'button') fail(name, `${text}; Tab did not reach the Clear of "${FIRST}"`);
      else if (c.rows !== 3 || c.first !== THIRD || c.focusRow !== THIRD || c.focusTag !== 'a') fail(name, `${text}; expected 3 rows and focus on the link of "${THIRD}"`);
      else pass(name, text);
    } finally {
      await page.close();
    }
  }
} catch (error) {
  fail('run', error.message);
} finally {
  if (browser) await browser.close().catch(() => {});
  if (servers) await servers.close().catch(() => {});
}

if (failed > 0 || passed !== 6) {
  console.log(`DOUBLE FAIL ${failed} of 6`);
  process.exit(1);
}
console.log('DOUBLE PASS 6');
