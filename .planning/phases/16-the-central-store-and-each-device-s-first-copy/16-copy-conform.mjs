// 16-19: the side-by-side check of Getting your copy and its bar against sketch 021's two boards,
// getting-your-copy.html (round 4 Part A, `R4_Copy`, approved) and getting-your-copy-additions.html
// (`R4_CopyMore`, drawn 2026-12-13 for D-11, D-12, D-13, D-14; 16-CONTEXT). The boards, markup and CSS
// included, are the acceptance target: conformance is the built page and the board measured next to each
// other in the same engine, never prose or a test count. It runs in Playwright WebKit and then in Chrome
// (playwright-core's chromium with `channel: 'chrome'`) at 1366 by 1024 with a coarse pointer, on a build
// made with SPRINKLES_CENTRAL=on.
//
// Playwright is not the iPad and not the Mac's Safari: every result here is device-unverified.
//
// Where each state comes from (HARD LIMITS: nothing remote, no token, no deploy):
//  - Statically served, service workers blocked, /api answered by routeApi (16-api-fake.mjs), the way
//    context.route is reliable: Working with a count (split 20, page 2 held, so the panel shows
//    "20 of 39"), Couldn't finish (split 20, page 2 answers 500), No connection (offline from the first
//    request), Too old without Update (tooOld), and Ready as D-10 words it (no worker, so no offline sentence).
//  - On the dev entry (app/worker-dev, plan 16-18: the real Worker and a local D1, only the identity
//    provider replaced), service workers allowed: Ready as drawn with a real active worker; Sign in again
//    and its hop (DEV_SIGNED_OUT, with the app page already in the worker's precache, so a real 302 answers
//    the first request in either engine); Too old with Update (DEV_DATA_VERSION 2, then build B at the
//    same port).
//
// Every hold of page 2 is released within 15000 ms of the panel first showing "20 of 39": plan 16-09's client
// aborts a request 20000 ms after sending it, which would turn the held panel to Couldn't finish. The Working
// boxes, the Working Tab walk and the policy page are three groups, each in a fresh context with its own
// hold, and each prints `PASS <group> hold <ms> ms` (or FAIL).
//
// The count's width is a declared skip (`SKIP working count-width ...`): the board draws "120 of 340", the
// fixture holds 39 records. Its face, size, weight, colour, top and left edge are held.
//
// Not measured, by design: the Too old panel with the page notice of a refused Update (the board's why1).
// The notice comes only from a kept draft that cannot be written, and no pen is mounted while the panel
// stands, so the app cannot show it; the one-notice rule is plan 16-17's jsdom test.
//
// The boards' purple `lb-new` frame is a note, not the app: it is taken off before anything is measured.
//
// Usage from the repo root (PROBE_DIST a scratch build made with SPRINKLES_CENTRAL=on, never app/dist; the
// walk's folder is os.tmpdir()/sprinkles-15, so set TMPDIR to a folder of your own):
//   PROBE_DIST=<scratch build> WRANGLER=<wrangler 4.169.0> node .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-copy-conform.mjs [--selftest]
//
// --selftest runs the Working group only, moves the wordmark by 1px in the built page and requires the
// comparison to FAIL (lines printed with a "selftest expected FAIL" prefix are not counted). The last line is
// `CONFORM PASS <n> checks`, else `CONFORM FAIL <m> lines`.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import { check, fail, freePort, makeBuildB, nudge, openControlled, pass, sleep, startServer, tally, waitForUpdate, within, DIST } from '../15-sprinkles-opens-with-no-connection/15-offline-walk.mjs';
import { routeApi } from './16-api-fake.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const BOARD_COPY = pathToFileURL(path.join(REPO_ROOT, '.planning/sketches/021-sync-in-the-bar/getting-your-copy.html')).href;
const BOARD_MORE = pathToFileURL(path.join(REPO_ROOT, '.planning/sketches/021-sync-in-the-bar/getting-your-copy-additions.html')).href;
const SELFTEST = process.argv.slice(2).includes('--selftest');

const BOX_TOLERANCE = 0.5;
const LENGTH_TOLERANCE = 0.01;
const HOLD_BOUND_MS = 15000;
const COARSE = { viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 };
const POLICY = 'Privacy and network policy';

// ---- in the page: one measuring function for the board and the app alike (self-contained) ----
// `rootSelector` is the board window's [data-measure] element, or 'body' in the app. The bar is read
// relative to the bar's box and the page relative to the main element's, so the board's own frame is not in
// the numbers. Keys are named for what a reader would say ("wordmark box", "count style font-size").
const MEASURE = (rootSelector) => {
  const root = document.querySelector(rootSelector);
  const head = root?.querySelector('.shell__head');
  const main = root?.querySelector('main.shell__main');
  if (!head || !main) return null;
  const headBox = head.getBoundingClientRect();
  const mainBox = main.getBoundingClientRect();
  const rel = (origin) => (box) => ({ x: box.left - origin.left, y: box.top - origin.top, width: box.right - box.left, height: box.bottom - box.top });
  const relHead = rel(headBox);
  const relMain = rel(mainBox);
  const STYLE = [
    'display', 'position', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top', 'margin-right',
    'margin-bottom', 'margin-left', 'column-gap', 'row-gap', 'min-height', 'font-family', 'font-size', 'font-weight',
    'line-height', 'letter-spacing', 'text-align', 'color', 'background-color', 'border-top-left-radius', 'border-top-width',
    'border-top-style', 'border-top-color', 'text-decoration-line', 'cursor', 'outline-style', 'outline-width',
    'outline-offset', 'outline-color',
  ];
  const style = (el) => {
    const cs = getComputedStyle(el);
    const out = {};
    for (const prop of STYLE) out[prop] = cs.getPropertyValue(prop);
    return out;
  };
  const clean = (text) => text.replace(/\s+/g, ' ').trim();
  // The box of the words the eye reads: every non-blank text node under `el`.
  const wordsOf = (el, relative) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.textContent.trim() === '') continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const box of range.getClientRects()) {
        left = Math.min(left, box.left);
        top = Math.min(top, box.top);
        right = Math.max(right, box.right);
        bottom = Math.max(bottom, box.bottom);
      }
    }
    return left === Infinity ? null : relative({ left, top, right, bottom });
  };
  const part = (el, relative, origin) => ({
    tag: el.tagName,
    text: clean(el.textContent),
    element: relative(el.getBoundingClientRect()),
    box: wordsOf(el, relative) ?? undefined,
    style: style(el),
  });

  const brand = head.querySelector('.shell__brand');
  const lead = head.querySelector('.shell__lead');
  const tools = head.querySelector('.shell__tools');
  const named = (el) => (el.getAttribute('aria-label') || '').trim();
  const places = [...root.querySelectorAll('*')].filter(
    (el) => named(el) === 'Places' || ((el.tagName === 'A' || el.tagName === 'BUTTON' || el.hasAttribute('role')) && clean(el.textContent) === 'Places'),
  );
  const toolItems = [...(tools?.children ?? [])].filter((el) => el.tagName !== 'INPUT');
  const update = tools?.querySelector(':scope > button.sc-barbtn');
  const out = {
    'bar height': headBox.height,
    'bar width': headBox.width,
    'no Places': places.length,
    wordmark: brand ? { ...part(brand, relHead), link: brand.tagName === 'A' || brand.closest('a') !== null || brand.querySelector('a') !== null } : null,
    lead: lead ? relHead(lead.getBoundingClientRect()) : null,
    'bar tools': toolItems.map((el) => clean(el.textContent)).join(' | '),
    update: update ? part(update, relHead) : undefined,
    'page width': mainBox.width,
  };
  const panel = main.querySelector('.sc-panel');
  if (panel) {
    const one = (selector) => {
      const el = panel.querySelector(selector);
      return el ? part(el, relMain) : undefined;
    };
    out.panel = {
      element: relMain(panel.getBoundingClientRect()),
      title: one('.sc-h1'),
      line: one('.sc-body'),
      count: one('.sc-count'),
      actions: [...panel.querySelectorAll('.sc-acts > *')].map((el) => part(el, relMain)),
    };
  }
  const read = main.querySelector('.sc-read');
  if (read) {
    const one = (selector) => {
      const el = read.querySelector(selector);
      return el ? part(el, relMain) : undefined;
    };
    out.policy = {
      column: relMain(read.getBoundingClientRect()),
      back: one('.sc-link--back'),
      backWords: (() => {
        const span = read.querySelector('.sc-link--back span');
        return span ? wordsOf(span, relMain) : undefined;
      })(),
      title: one('.sc-h1'),
      date: one('.sc-date'),
      lead: one('.sc-h1 ~ .sc-body'),
      'advice blocks': [...read.querySelectorAll('.sc-advice')].map((el) => clean(el.querySelector('.sc-h3')?.textContent ?? '')).join(' | '),
      'home screen words': /Home Screen/i.test(read.textContent),
    };
  }
  return out;
};

// ---- comparing two measurements ----
const px = (value) => (/^-?\d+(\.\d+)?px$/.test(String(value)) ? parseFloat(value) : null);
const sameValue = (a, b, tolerance) => {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= tolerance;
  const pa = px(a);
  const pb = px(b);
  return pa !== null && pb !== null && Math.abs(pa - pb) <= tolerance;
};
const fmt = (value) => (typeof value === 'number' ? Number(value.toFixed(2)) : value === undefined ? 'missing' : JSON.stringify(value));

function flatten(value, trail = [], out = new Map()) {
  if (value !== null && value !== undefined && typeof value === 'object') {
    for (const [key, inner] of Object.entries(value)) flatten(inner, [...trail, key], out);
  } else if (value !== undefined) {
    out.set(trail.join(' '), value);
  }
  return out;
}

const toleranceOf = (key) => (/(^| )(x|y|width|height)$/.test(key) ? BOX_TOLERANCE : LENGTH_TOLERANCE);

// The count's width is the one declared skip: the board draws "120 of 340", the fixture holds 39 records.
const COUNT_SKIPS = new Set(['panel count text', 'panel count box width', 'panel count element width']);

// [name, board value, built value, tolerance] for every key either side holds.
function compare(board, built) {
  const b = flatten(board);
  const a = flatten(built);
  const out = [];
  for (const key of new Set([...b.keys(), ...a.keys()])) out.push([key, b.get(key), a.get(key), toleranceOf(key)]);
  return out;
}

// Prints PASS or FAIL for each line; with `selftest` the failing lines carry the prefix and are not counted.
function report(label, engine, board, built, { selftest = false, skipLabel = null } = {}) {
  let failures = 0;
  const hasCount = Boolean(board?.panel?.count && built?.panel?.count);
  if (hasCount && !selftest && skipLabel !== null) {
    console.log(`SKIP ${skipLabel} count-width board ${board.panel.count.text} built ${built.panel.count.text} (${engine})`);
  }
  for (const [key, boardValue, builtValue, tolerance] of compare(board, built)) {
    if (hasCount && COUNT_SKIPS.has(key)) continue;
    const same = typeof boardValue === 'string' && typeof builtValue === 'string' && px(boardValue) === null ? boardValue === builtValue : boardValue !== undefined && builtValue !== undefined && sameValue(boardValue, builtValue, tolerance);
    if (same) {
      if (!selftest) pass(`${label} ${key} (${engine}) built ${fmt(builtValue)} board ${fmt(boardValue)}`);
    } else if (selftest) {
      failures += 1;
      console.log(`selftest expected FAIL ${label} ${key} (${engine}) built ${fmt(builtValue)} board ${fmt(boardValue)}`);
    } else {
      fail(`${label} ${key} (${engine}) built ${fmt(builtValue)} board ${fmt(boardValue)}`);
    }
  }
  return failures;
}

// ---- reading the app ----
const nameOf = (el) => el.getAttribute('aria-label') || el.textContent.trim();

// The Tab stops of the page, in the order the document gives them (the file input and anything with a
// negative tabindex are not stops), and the stops Tab really visits from the page's start. The start is a
// throwaway span put first in the body, so the walk begins before the bar, not at the title.
async function tabOrder(page) {
  const stops = await page.evaluate(() =>
    [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')]
      .filter((el) => !el.disabled && el.tabIndex >= 0 && el.getAttribute('aria-hidden') !== 'true' && el.getClientRects().length > 0)
      .map((el) => el.getAttribute('aria-label') || el.textContent.trim()),
  );
  const titleHasFocus = await page.evaluate(() => document.activeElement?.matches('h1') ?? false);
  await page.evaluate(() => {
    const start = document.createElement('span');
    start.id = '__tab_start';
    start.tabIndex = -1;
    document.body.insertBefore(start, document.body.firstChild);
    start.focus();
  });
  const walked = [];
  for (let i = 0; i < stops.length; i += 1) {
    await page.keyboard.press('Tab');
    walked.push(await page.evaluate(() => {
      const el = document.activeElement;
      return !el || el === document.body ? '' : el.getAttribute('aria-label') || el.textContent.trim();
    }));
  }
  await page.evaluate(() => document.getElementById('__tab_start')?.remove());
  return { stops, walked, titleHasFocus };
}

const sameList = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function checkTabOrder(page, label, engine, expected, { titleKeepsFocus = false } = {}) {
  const { stops, walked, titleHasFocus } = await tabOrder(page);
  check(sameList(stops, expected), `${label} Tab stops are ${JSON.stringify(expected)} (${engine})`, `got ${JSON.stringify(stops)}`);
  check(sameList(walked, expected), `${label} Tab walks ${JSON.stringify(expected)} from the page's start (${engine})`, `got ${JSON.stringify(walked)}`);
  if (titleKeepsFocus) check(titleHasFocus, `${label} no stop, the title holds focus (${engine})`, 'the title did not hold focus');
}

const h1 = (page, name, timeout = 30000) => page.getByRole('heading', { level: 1, name, exact: true }).waitFor({ timeout });
const fontsReady = (page) => page.evaluate(() => document.fonts.ready.then(() => true));

// Holds the built page to a board cell, with D-14's explicit lines: no Places, no link in the wordmark.
async function holdTo(page, engine, label, boardMeasure, cells, { selftest = false } = {}) {
  await fontsReady(page);
  const built = await page.evaluate(MEASURE, 'body');
  if (!built) {
    fail(`${label} could not be measured, built page has no bar or no page (${engine})`);
    return null;
  }
  for (const [index, cell] of cells.entries()) {
    const board = await boardMeasure(cell);
    if (!board) fail(`${label} could not be measured against ${cell}, the board cell is missing (${engine})`);
    else report(`${label}${cells.length > 1 ? ` [${cell}]` : ''}`, engine, board, built, { selftest, skipLabel: index === 0 ? label : null });
  }
  check(built['no Places'] === 0, `${label} no element named Places (${engine})`);
  check(built.wordmark?.link === false, `${label} the wordmark is not a link (${engine})`);
  return built;
}

async function hasTitleFocus(page, label, engine) {
  const focused = await page.evaluate(() => document.activeElement?.matches('h1') ?? false);
  check(focused, `${label} the title has focus (${engine})`);
}

// ---- one engine ----
async function conformEngine(engine, launcher, launchOptions, distB) {
  const tag = (line) => `${line} (${engine})`;
  const browser = await launcher.launch(launchOptions);
  const closers = [];
  let statics = null;
  const devServers = [];
  try {
    // The boards, opened as plain pages in the same engine, the purple notes off.
    const boardContext = await browser.newContext(COARSE);
    closers.push(() => boardContext.close());
    const openBoard = async (url) => {
      const page = await boardContext.newPage();
      await page.goto(url, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.evaluate(() => {
        for (const el of document.querySelectorAll('.lb-new')) el.classList.remove('lb-new');
      });
      return page;
    };
    const boardCopy = await openBoard(BOARD_COPY);
    const boardMore = await openBoard(BOARD_MORE);
    const cellOf = (page) => (cell) => page.evaluate(MEASURE, `[data-measure="${cell}"]`);
    const copyCell = cellOf(boardCopy);
    const moreCell = cellOf(boardMore);
    // R4_Copy holds copy1..copy5; R4_CopyMore holds copyA, pol1, pol2, nc, si, why1, why2.
    const boardCell = async (cell) => (/^copy[1-5]$/.test(cell) ? copyCell(cell) : moreCell(cell));

    {
      const probe = await boardContext.newPage();
      check(await probe.evaluate(() => matchMedia('(pointer: coarse)').matches), tag('context has a coarse pointer'));
      await probe.close();
    }

    // Statically served: a scratch site on the production config; service workers are blocked in each context
    // so routeApi's route is reliable.
    const staticPort = await freePort();
    const staticBase = `http://127.0.0.1:${staticPort}`;
    statics = await startServer(`19-static-${engine}`, DIST, staticPort);

    const openStatic = async (options, address = '/notebook') => {
      const context = await browser.newContext({ ...COARSE, serviceWorkers: 'block' });
      const release = await routeApi(context, options);
      const page = await context.newPage();
      await page.goto(staticBase + address, { waitUntil: 'load' });
      return { context, page, release };
    };
    const group = async (name, run) => {
      try {
        await run();
      } catch (error) {
        fail(tag(`${name} threw: ${error.stack ?? error.message}`));
      }
    };
    // The panel shows its count: the clock for the hold starts here, and page 2 has then been asked for.
    const waitForCount = async (page) => {
      await page.waitForFunction(() => document.querySelector('.sc-count')?.textContent === '20 of 39', null, { timeout: 30000, polling: 50 });
      return Date.now();
    };
    const releaseWithin = (groupName, startedAt, release) => {
      const held = Date.now() - startedAt;
      release();
      check(held < HOLD_BOUND_MS, tag(`${groupName} hold ${held} ms`), `not released within ${HOLD_BOUND_MS} ms`);
    };

    // ---- Working: its boxes, then its Tab order, each in a fresh context with its own hold ----
    await group('working', async () => {
      const { context, page, release } = await openStatic({ split: 20, holdPage: 2 });
      closers.push(() => context.close());
      const startedAt = await waitForCount(page);
      await hasTitleFocus(page, 'working', engine);
      const built = await holdTo(page, engine, 'working', boardCell, ['copy1', 'copyA']);
      if (SELFTEST && built) {
        // The same page, the wordmark moved 1px: the comparison must say so.
        await page.evaluate(() => {
          const brand = document.querySelector('.shell__brand');
          brand.style.position = 'relative';
          brand.style.left = '1px';
        });
        const moved = await page.evaluate(MEASURE, 'body');
        const seen = report('working', engine, await boardCell('copy1'), moved, { selftest: true });
        check(seen > 0, tag('selftest: a 1px move of the wordmark is reported'), 'the comparison did not fail');
      }
      releaseWithin('working', startedAt, release);
      await h1(page, 'Ready');
      await context.close();
    });
    if (SELFTEST) return;

    await group('working-tab', async () => {
      const { context, page, release } = await openStatic({ split: 20, holdPage: 2 });
      const startedAt = await waitForCount(page);
      await checkTabOrder(page, 'working', engine, [POLICY]);
      releaseWithin('working-tab', startedAt, release);
      await h1(page, 'Ready');
      await context.close();
    });

    // ---- The policy page under the panel's bar (D-11), then Back to the panel ----
    await group('policy', async () => {
      const { context, page, release } = await openStatic({ split: 20, holdPage: 2 });
      const startedAt = await waitForCount(page);
      // Keyboard, so the focus the page takes shows its ring as a keyboard arrival does.
      await page.getByRole('link', { name: POLICY, exact: true }).focus();
      await page.keyboard.press('Enter');
      await h1(page, POLICY);
      await page.waitForFunction(() => document.activeElement?.matches('h1'), null, { timeout: 5000 });
      await sleep(300);
      await hasTitleFocus(page, 'policy', engine);
      await holdTo(page, engine, 'policy', boardCell, ['pol1']);
      const advice = await page.evaluate(() => [...document.querySelectorAll('.sc-advice')].map((el) => el.querySelector('.sc-h3')?.textContent ?? ''));
      check(advice.length === 1 && advice[0] === 'Kept on this device?', tag('policy one titled block, "Kept on this device?"'), JSON.stringify(advice));
      // The advice shows only in an iPad or iPhone Safari tab (PrivacyPage.jsx), so on the Mac this holds that
      // none of its words stand here; plan 16-17's jsdom test holds the rule for the tab it is meant for. The
      // page's own step "If Sprinkles is on a Home Screen, delete it there too." is as the board has it.
      check(await page.evaluate(() => !/Add Sprinkles to Home Screen|Add to Home Screen|tap Export in the bar/i.test(document.querySelector('main').textContent)), tag('policy no Home Screen advice'));
      await checkTabOrder(page, 'policy', engine, ['Back']);
      // Back reads Back and returns to the panel, which still shows Working's title.
      await page.getByRole('link', { name: 'Back', exact: true }).focus();
      await page.keyboard.press('Enter');
      await h1(page, 'Getting your copy', 10000);
      check(await page.evaluate(() => location.pathname === '/notebook'), tag('policy Back returns to the panel\'s address'), await page.evaluate(() => location.pathname));
      check(await page.evaluate(() => document.querySelector('.sc-count')?.textContent === '20 of 39'), tag('policy Back shows Working, still at 20 of 39'));
      releaseWithin('policy', startedAt, release);
      await h1(page, 'Ready');
      await context.close();
    });

    // ---- The other states, statically served ----
    await group('stopped', async () => {
      const { context, page } = await openStatic({ split: 20, stopOnPage: 2 });
      await h1(page, "Couldn't finish");
      await sleep(300);
      await hasTitleFocus(page, 'stopped', engine);
      await holdTo(page, engine, 'stopped', boardCell, ['copy3']);
      await checkTabOrder(page, 'stopped', engine, ['Try again', POLICY]);
      await context.close();
    });
    await group('no-connection', async () => {
      const { context, page } = await openStatic({ offline: true });
      await h1(page, 'No connection');
      await sleep(300);
      await hasTitleFocus(page, 'no-connection', engine);
      await holdTo(page, engine, 'no-connection', boardCell, ['nc']);
      await checkTabOrder(page, 'no-connection', engine, ['Try again', POLICY]);
      await context.close();
    });
    await group('too-old-waiting', async () => {
      const { context, page } = await openStatic({ tooOld: true });
      await h1(page, 'Update needed');
      await sleep(300);
      await hasTitleFocus(page, 'too-old-waiting', engine);
      await holdTo(page, engine, 'too-old-waiting', boardCell, ['copy5']);
      await checkTabOrder(page, 'too-old-waiting', engine, [], { titleKeepsFocus: true });
      await context.close();
    });
    await group('d10-ready', async () => {
      const { context, page } = await openStatic({});
      await h1(page, 'Ready');
      const line = await page.evaluate(() => document.querySelector('.sc-panel .sc-body')?.textContent ?? null);
      check(line === 'Your copy is on this device.', tag('D-10 Ready with no worker says only "Your copy is on this device."'), JSON.stringify(line));
      await context.close();
    });
    await statics.stop();
    statics = null;

    // ---- Ready as drawn: the dev entry, a real active worker ----
    await group('ready', async () => {
      const port = await freePort();
      const base = `http://127.0.0.1:${port}`;
      const server = await startServer(`19-ready-${engine}`, DIST, port, { dev: true });
      devServers.push(server);
      try {
        const context = await browser.newContext(COARSE);
        const page = await context.newPage();
        await page.goto(`${base}/`, { waitUntil: 'load' });
        await h1(page, 'Ready', 60000);
        await sleep(300);
        await hasTitleFocus(page, 'ready', engine);
        await holdTo(page, engine, 'ready', boardCell, ['copy2']);
        await checkTabOrder(page, 'ready', engine, ['Start']);
        await context.close();
      } finally {
        await server.stop().catch((error) => fail(tag(error.message)));
        devServers.splice(devServers.indexOf(server), 1);
      }
    });

    // ---- Sign in again (D-13), through the real service worker and the dev entry's lapsed sign-in ----
    await group('sign-in-again', async () => {
      const port = await freePort();
      const base = `http://127.0.0.1:${port}`;
      let server = await startServer(`19-signin-a-${engine}`, DIST, port, { dev: true });
      devServers.push(server);
      try {
        const context = await browser.newContext(COARSE);
        closers.push(() => context.close());
        const page = await context.newPage();
        // The precache is filled from /privacy, where no panel mounts (D-11), so this first open never runs
        // the copy and the device stays one that has not joined.
        await page.goto(`${base}/privacy`, { waitUntil: 'load' });
        await h1(page, POLICY);
        await within(30000, page.evaluate(() => navigator.serviceWorker.ready.then(() => true)), 'the worker becoming ready');
        let cached = false;
        for (let i = 0; i < 60 && !cached; i += 1) {
          cached = await page.evaluate(async () => {
            for (const name of await caches.keys()) {
              const keys = await (await caches.open(name)).keys();
              if (keys.some((request) => request.url.includes('index.html'))) return true;
            }
            return false;
          });
          if (!cached) await sleep(500);
        }
        check(cached, tag('sign-in-again the service worker\'s precache holds the app page'));
        const rows = await page.evaluate(
          () =>
            new Promise((resolve, reject) => {
              const open = indexedDB.open('sprinkles');
              open.onerror = () => reject(open.error);
              open.onsuccess = () => {
                const db = open.result;
                if (!db.objectStoreNames.contains('syncState')) {
                  db.close();
                  resolve(-1);
                  return;
                }
                const all = db.transaction(['syncState']).objectStore('syncState').getAll();
                all.onsuccess = () => {
                  db.close();
                  resolve(all.result.length);
                };
              };
            }),
        );
        check(rows === 0, tag('sign-in-again no-syncstate: the device holds no syncState row'), `${rows} rows (-1: no such store)`);

        // The dev entry is restarted as a lapsed sign-in; the device keeps its origin, its worker and its store.
        await server.stop();
        devServers.splice(devServers.indexOf(server), 1);
        server = await startServer(`19-signin-b-${engine}`, DIST, port, { dev: true, vars: { DEV_SIGNED_OUT: 1 } });
        devServers.push(server);
        await page.goto(`${base}/notebook`, { waitUntil: 'load' });
        await h1(page, 'Sign in again');
        await sleep(300);
        await hasTitleFocus(page, 'sign-in-again', engine);
        await holdTo(page, engine, 'sign-in-again', boardCell, ['si']);
        await checkTabOrder(page, 'sign-in-again', engine, ['Sign in', POLICY]);

        // Sign in leaves the page for the network's login (the worker lets ?signin through).
        await page.getByRole('button', { name: 'Sign in', exact: true }).focus();
        await page.keyboard.press('Enter');
        await page.waitForURL(/\/cdn-cgi\/access\/login/, { timeout: 20000 });
        const hopPath = await page.evaluate(() => location.pathname);
        check(hopPath === '/cdn-cgi/access/login', tag('sign-in-again hop ends at the address /cdn-cgi/access/login'), hopPath);
        const hopTitle = await page.title();
        check(hopTitle === 'Dev sign-in', tag('sign-in-again hop ends on the page titled Dev sign-in'), JSON.stringify(hopTitle));

        // With the dev entry stopped, Sign in turns the panel to No connection and the address does not change.
        await page.goto(`${base}/notebook`, { waitUntil: 'load' });
        await h1(page, 'Sign in again');
        await server.stop();
        devServers.splice(devServers.indexOf(server), 1);
        const before = await page.evaluate(() => location.pathname + location.search);
        await page.getByRole('button', { name: 'Sign in', exact: true }).focus();
        await page.keyboard.press('Enter');
        await h1(page, 'No connection', 20000);
        const after = await page.evaluate(() => location.pathname + location.search);
        check(after === before, tag('sign-in-again offline: Sign in turns the panel to No connection and the address does not change'), `${before} then ${after}`);
        server = null;
      } finally {
        if (server) {
          await server.stop().catch((error) => fail(tag(error.message)));
          devServers.splice(devServers.indexOf(server), 1);
        }
      }
    });

    // ---- Too old with Update: the dev entry ahead (426), then build B at the same port ----
    await group('too-old-update', async () => {
      const port = await freePort();
      const base = `http://127.0.0.1:${port}`;
      let server = await startServer(`19-old-a-${engine}`, DIST, port, { dev: true, vars: { DEV_DATA_VERSION: 2 } });
      devServers.push(server);
      try {
        const { context, page } = await openControlled(browser, base, { hasTouch: true, deviceScaleFactor: 1 });
        closers.push(() => context.close());
        await h1(page, 'Update needed');
        await server.stop();
        devServers.splice(devServers.indexOf(server), 1);
        server = await startServer(`19-old-b-${engine}`, distB, port, { dev: true, vars: { DEV_DATA_VERSION: 2 } });
        devServers.push(server);
        await nudge(page);
        await waitForUpdate(page, 30000);
        await sleep(500);
        await hasTitleFocus(page, 'too-old-update', engine);
        await holdTo(page, engine, 'too-old-update', boardCell, ['copy4']);
        await checkTabOrder(page, 'too-old-update', engine, ['Update', 'Update']);
        await context.close();
      } finally {
        if (server) {
          await server.stop().catch((error) => fail(tag(error.message)));
          devServers.splice(devServers.indexOf(server), 1);
        }
      }
    });
  } catch (error) {
    fail(tag(`conform threw: ${error.stack ?? error.message}`));
  } finally {
    for (const close of closers) await close().catch(() => {});
    await browser.close().catch(() => {});
    if (statics) await statics.stop().catch((error) => fail(tag(error.message)));
    for (const server of devServers) await server.stop().catch((error) => fail(tag(error.message)));
  }
}

try {
  const distB = SELFTEST ? null : makeBuildB('copy');
  await conformEngine('webkit', webkit, {}, distB);
  await conformEngine('chrome', chromium, { channel: 'chrome' }, distB);
} catch (error) {
  fail(`conform threw: ${error.stack ?? error.message}`);
}
await sleep(0);

const { passes, failures } = tally();
if (failures === 0) {
  console.log(`CONFORM PASS ${passes} checks`);
  process.exit(0);
}
console.log(`CONFORM FAIL ${failures} lines`);
process.exit(1);
