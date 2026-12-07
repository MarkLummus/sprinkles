// 15-08: the side-by-side check of /privacy's storage line and of the arrival at #what-stays against sketch
// 020's board R3_Privacy (policy-storage-and-advice.html) (OFFL-03, D-09, D-10, sketch 018 decisions 42
// and 43). The board, markup and CSS included, is the acceptance target; conformance is the built page and
// the board measured side by side in Playwright WebKit and then in desktop Chrome (the installed Google
// Chrome, channel 'chrome') at 1366 by 1024 with a coarse pointer, never prose or a test count. Neither
// engine is the iPad: every result here is device-unverified until plan 15-10's rows.
//
// From plan 15-08 on this is the check for the policy page; Phase 14's 14-policy-conform.mjs compared
// /privacy with sketch 019, which has no storage line. Plan 15-09 adds the Home Screen advice to this file.
//
// Usage from the repo root:
//   PROBE_DIST=<scratch build> node .planning/phases/15-sprinkles-opens-with-no-connection/15-policy-conform.mjs [--selftest]
//
// What is compared, per engine:
//   1. The storage line in each of its four states. The app page is opened at /privacy with the browser's
//      storage stood in for by an init script (granted; not granted; the methods missing), and with the
//      user agent of the iPad's Safari tab (the spike's own, 15-SPIKE.md), or, for the two states that
//      are not a Safari tab, a Chrome user agent and Google's vendor. The four states are the board's four
//      small frames (each holds the section heading, the approved paragraph and the block). The board's
//      frames are 560px wide; they are widened to 900px in the board's own page so the block stands at
//      its 65ch measure as it does in the app. The block's box, its title's and its sentence's words,
//      face, size, weight, colour and line height, and the 20px above it (decision 42) are compared.
//   2. The arrival at /privacy#what-stays on first load, and by a hash change in the same page: the active
//      element is the "What stays on this device" heading, its top is at the bar's bottom (scrollIntoView
//      with block start honours shell.css's scroll-padding-top), and its focus ring is the one the board
//      draws on the focused heading (its stage's h2[data-state="focus"]).
//   3. Arrival at /privacy without the hash focuses the Page title (decision 30).
// The storage line is measured only once it has rendered: the ready barrier waits for the block's title, so
// an answer that settles a frame late is never measured as absent.
//
// Output lines: PASS storage <state> <property> (<engine>); PASS arrival focused|under the bar|ring
// (<engine>); PASS arrival by hash change (<engine>); PASS selftest; FAIL ...; the last line is
// CONFORM PASS <n> elements, else CONFORM FAIL <m> lines. The self-test's own failing line is printed with a
// "selftest" prefix and is not counted. The build is read from PROBE_DIST and never written; no Vite server is
// started; the app is served on an ephemeral 127.0.0.1 port by 08-walk-server.mjs; every request to another
// origin is aborted; no service worker runs.
import { startServers } from '../../milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs';
import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// .planning/phases/15-sprinkles-opens-with-no-connection/ -> phases/ -> .planning/ -> repo root
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');

const APP_CORE = path.join(REPO_ROOT, 'app', 'node_modules', 'playwright-core', 'index.mjs');
const NPX_CACHE_CORE = '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
const PLAYWRIGHT_CORE = process.env.PLAYWRIGHT_CORE ?? (existsSync(APP_CORE) ? APP_CORE : NPX_CACHE_CORE);
if (!existsSync(PLAYWRIGHT_CORE)) {
  console.log(`FAIL playwright-core not found at ${PLAYWRIGHT_CORE}`);
  process.exit(1);
}

const SELFTEST = process.argv.slice(2).includes('--selftest');

if (!process.env.PROBE_DIST) {
  console.log('FAIL PROBE_DIST is not set: point it at a scratch build, never app/dist');
  process.exit(1);
}
// path.resolve drops the doubled slash a TMPDIR with a trailing slash leaves in the build path;
// 08-walk-server.mjs compares an unnormalised root with startsWith and answers 404 otherwise.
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
  console.log('FAIL PROBE_DIST resolves to app/dist: build to a scratch --outDir (Mark deploys app/dist by hand)');
  process.exit(1);
}
if (!existsSync(path.join(DIST, 'index.html'))) {
  console.log(`FAIL index.html missing in PROBE_DIST ${DIST}`);
  process.exit(1);
}

const { webkit, chromium } = await import(pathToFileURL(PLAYWRIGHT_CORE).href);

const VIEWPORT = { width: 1366, height: 1024 };
const BOX_TOLERANCE = 0.5;
const LENGTH_TOLERANCE = 0.01;
// The bar's bottom and the heading's top meet when scrollIntoView honours scroll-padding-top; a sub-pixel
// below is the same place, anything further is not "just below".
const UNDER_BAR_MIN = -0.5;
const UNDER_BAR_MAX = 2;

const BOARD = path.join(REPO_ROOT, '.planning/sketches/020-offline-shell/policy-storage-and-advice.html');
const BOARD_FRAME_WIDTH = 900;

// The spike's own user agent for the iPad's Safari tab (15-SPIKE.md, check-spike-ipad-tab): a Mac's words,
// five touch points, Apple's vendor.
const IPAD_SAFARI_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15';
const CHROME_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

const TITLE = 'Kept on this device?';
const HEADING = 'What stays on this device';

// The four states: the board's tag, the browser's storage stood in for, and whether the page is a Safari tab.
const STATES = [
  { state: 'yes', tag: 'Yes', storage: 'granted', safari: false, words: "Yes. This browser has agreed to keep Sprinkles' copy, so it will not clear it to make room." },
  {
    state: 'not-promised',
    tag: 'Not promised',
    storage: 'refused',
    safari: false,
    words: "Not promised. This browser may clear Sprinkles' copy if this device runs short of space. Sprinkles asks it again each time it opens.",
  },
  {
    state: 'safari',
    tag: 'Not promised, Safari tab',
    storage: 'refused',
    safari: true,
    words: "Not promised. Safari may clear Sprinkles' copy after about a week without use. If it does, Sprinkles needs a connection to open again.",
  },
  { state: 'no-answer', tag: 'No answer', storage: 'missing', safari: true, words: "No answer. This browser does not say whether it will keep Sprinkles' copy." },
];

let failCount = 0;
let passElements = 0;
const out = (line) => {
  if (line.startsWith('FAIL')) failCount += 1;
  console.log(line);
};
const pass = (line) => {
  passElements += 1;
  console.log(line);
};

// ---------------------------------------------------------------------------
// In the page: the measuring functions, run on the board and on the app alike. Self-contained because
// Playwright serialises them.
// ---------------------------------------------------------------------------

// The storage line's block and what stands above it: the section heading, the approved paragraph, and the
// block right after it. Returns { error } when the structure is not that.
const MEASURE_STORAGE = (rootSelector) => {
  const root = document.querySelector(rootSelector);
  if (!root) return { error: `no ${rootSelector}` };
  const norm = (text) => (text ?? '').replace(/\s+/g, ' ').trim();
  const h2 = [...root.querySelectorAll('h2.sc-h2')].find((h) => norm(h.textContent) === 'What stays on this device');
  if (!h2) return { error: 'no "What stays on this device" heading' };
  const body = h2.nextElementSibling;
  if (!body || !body.matches('p.sc-body')) return { error: 'no approved paragraph right after the heading' };
  const advice = body.nextElementSibling;
  if (!advice || !advice.matches('div.sc-advice')) return { error: 'no div.sc-advice right after the approved paragraph' };
  const title = advice.querySelector(':scope > h3.sc-h3');
  const words = advice.querySelector(':scope > p.sc-body');
  if (!title || !words || advice.children.length !== 2) return { error: 'the block is not one h3.sc-h3 over one p.sc-body' };
  const rect = (el) => el.getBoundingClientRect();
  const props = (el) => {
    const cs = getComputedStyle(el);
    const read = {};
    for (const name of ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'color', 'margin-top', 'margin-bottom', 'text-decoration-line']) {
      read[name] = cs.getPropertyValue(name);
    }
    return read;
  };
  return {
    paragraph: norm(body.textContent),
    advice: { width: rect(advice).width, height: rect(advice).height, marginTop: getComputedStyle(advice).marginTop },
    gapAbove: rect(advice).top - rect(body).bottom,
    titleToWords: rect(words).top - rect(title).bottom,
    title: { text: norm(title.textContent), props: props(title), height: rect(title).height },
    words: { text: norm(words.textContent), props: props(words), height: rect(words).height },
  };
};

// The "What stays on this device" heading: its box and the ring, wherever focus is.
const MEASURE_HEADING = (rootSelector) => {
  const root = document.querySelector(rootSelector);
  const norm = (text) => (text ?? '').replace(/\s+/g, ' ').trim();
  const h2 = root && [...root.querySelectorAll('h2.sc-h2')].find((h) => norm(h.textContent) === 'What stays on this device');
  if (!h2) return null;
  const cs = getComputedStyle(h2);
  const read = {};
  for (const name of [
    'outline-style', 'outline-width', 'outline-color', 'outline-offset',
    'margin-left', 'margin-right', 'padding-left', 'padding-right', 'border-top-left-radius',
    'font-family', 'font-size', 'font-weight', 'line-height', 'color',
  ]) {
    read[name] = cs.getPropertyValue(name);
  }
  const box = h2.getBoundingClientRect();
  const head = document.querySelector('header.shell__head');
  return {
    props: read,
    box: { width: box.width, height: box.height, top: box.top },
    barBottom: head ? head.getBoundingClientRect().bottom : null,
    tabindex: h2.getAttribute('tabindex'),
    id: h2.id,
  };
};

// ---------------------------------------------------------------------------
// Comparison (Node side)
// ---------------------------------------------------------------------------
const px = (value) => (/^-?\d+(\.\d+)?px$/.test(value) ? parseFloat(value) : null);
const sameValue = (a, b) => {
  if (a === b) return true;
  const pa = px(a);
  const pb = px(b);
  return pa !== null && pb !== null && Math.abs(pa - pb) <= LENGTH_TOLERANCE;
};
const near = (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= BOX_TOLERANCE;

// One row per property: [name, ok, detail]. The names are the lines after "PASS storage <state> ".
function compareStorage(board, app) {
  const rows = [];
  const text = (name, b, a) => rows.push([name, b === a, `board="${b}" app="${a}"`]);
  const val = (name, b, a) => rows.push([name, sameValue(b, a), `board=${b} app=${a}`]);
  const len = (name, b, a) => rows.push([name, near(b, a), `board=${b?.toFixed?.(2)} app=${a?.toFixed?.(2)}`]);
  text('approved paragraph text', board.paragraph, app.paragraph);
  len('top margin: paragraph to block', board.gapAbove, app.gapAbove);
  val('block margin-top', board.advice.marginTop, app.advice.marginTop);
  len('block width', board.advice.width, app.advice.width);
  len('block height', board.advice.height, app.advice.height);
  len('title to words', board.titleToWords, app.titleToWords);
  text('block title text', board.title.text, app.title.text);
  for (const name of ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'color', 'margin-top']) {
    val(`block title ${name}`, board.title.props[name], app.title.props[name]);
  }
  len('block title height', board.title.height, app.title.height);
  text('sentence text', board.words.text, app.words.text);
  for (const name of ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'color', 'margin-top']) {
    val(`sentence ${name}`, board.words.props[name], app.words.props[name]);
  }
  len('sentence height', board.words.height, app.words.height);
  return rows;
}

function compareRing(board, app) {
  const rows = [];
  for (const name of ['outline-style', 'outline-width', 'outline-color', 'outline-offset', 'margin-left', 'margin-right', 'padding-left', 'padding-right', 'border-top-left-radius']) {
    rows.push([name, sameValue(board.props[name], app.props[name]), `board=${board.props[name]} app=${app.props[name]}`]);
  }
  rows.push(['box width', near(board.box.width, app.box.width), `board=${board.box.width.toFixed(2)} app=${app.box.width.toFixed(2)}`]);
  rows.push(['box height', near(board.box.height, app.box.height), `board=${board.box.height.toFixed(2)} app=${app.box.height.toFixed(2)}`]);
  rows.push(['tabindex -1', app.tabindex === '-1', `app tabindex=${app.tabindex}`]);
  return rows;
}

// ---------------------------------------------------------------------------
// One engine: the whole check
// ---------------------------------------------------------------------------
async function checkEngine(engineName, launcher, launchOptions, servers) {
  const browser = await launcher.launch(launchOptions);
  const context = await browser.newContext({
    viewport: VIEWPORT,
    hasTouch: true,
    deviceScaleFactor: 1,
    serviceWorkers: 'block',
    userAgent: IPAD_SAFARI_UA,
  });
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(`${servers.appUrl}/`) || url.startsWith('file:') || url.startsWith('data:') || url.startsWith('blob:')) {
      return route.continue();
    }
    return route.abort();
  });
  const tag = (line) => `${line} (${engineName})`;

  const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

  // 14-policy-conform.mjs's condition (the page's root present, the boot line gone, fonts ready, two frames),
  // and then, for a page that shows the storage line, the block's own title: a storage answer that settles a
  // frame late is never measured as absent.
  async function barrier(page, url, { appSelector, needsAdvice }) {
    try {
      if (appSelector) {
        await page.waitForFunction(
          (selector) => document.querySelector(selector) && !document.querySelector('.app-boot'),
          appSelector,
          { timeout: 15000 },
        );
      }
      if (needsAdvice) {
        await page.waitForFunction(
          (title) => [...document.querySelectorAll('.sc-read .sc-advice .sc-h3')].some((h) => h.textContent.trim() === title),
          TITLE,
          { timeout: 15000 },
        );
      }
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await frames(page);
    } catch {
      throw new Error(`ready barrier failed for ${url}`);
    }
  }

  // The init script that stands in for the browser. It runs before any of the app's scripts. `persisted`
  // answers a frame or two late on purpose, so the barrier above is what holds the measuring back.
  const standIn = ({ storage, safari, ua }) => {
    const define = (name, value) => Object.defineProperty(navigator, name, { get: () => value, configurable: true });
    define('platform', 'MacIntel');
    define('maxTouchPoints', 5);
    define('vendor', safari ? 'Apple Computer, Inc.' : 'Google Inc.');
    define('userAgent', ua);
    let stood;
    if (storage === 'granted') stood = { persisted: async () => true, persist: async () => true };
    else if (storage === 'refused') {
      stood = {
        persisted: () => new Promise((resolve) => setTimeout(() => resolve(false), 40)),
        persist: async () => false,
      };
    } else stood = {};
    define('storage', stood);
  };

  async function openApp(route, { storage, safari, appSelector = '.sc-read', needsAdvice = true }) {
    const url = `${servers.appUrl}${route}`;
    const page = await context.newPage();
    await page.addInitScript(standIn, { storage, safari, ua: safari ? IPAD_SAFARI_UA : CHROME_UA });
    await page.goto(url, { waitUntil: 'load' });
    await barrier(page, url, { appSelector, needsAdvice });
    return page;
  }

  const first = await openApp('/privacy', { storage: 'granted', safari: false });
  if (!(await first.evaluate(() => matchMedia('(pointer: coarse)').matches))) {
    throw new Error(`the ${engineName} context does not match (pointer: coarse)`);
  }
  await first.close();

  // ---- the board ----
  const boardUrl = pathToFileURL(BOARD).href;
  const boardPage = await context.newPage();
  await boardPage.goto(boardUrl, { waitUntil: 'load' });
  await barrier(boardPage, boardUrl, { appSelector: null, needsAdvice: false });
  // The board's small frames are 560px wide; widened here so the block stands at its 65ch measure, as it
  // does in the app (the board's own page stage, the first section, is at the page's width).
  await boardPage.evaluate((width) => {
    for (const frame of document.querySelectorAll('div.lb-row div.lb-cell .lb-stage--frame')) frame.style.width = `${width}px`;
  }, BOARD_FRAME_WIDTH);
  await frames(boardPage);
  const boardStates = {};
  for (const s of STATES) {
    const marked = await boardPage.evaluate((wanted) => {
      const cell = [...document.querySelectorAll('div.lb-row div.lb-cell')].find(
        (c) => c.querySelector('.lb-tag')?.textContent.trim() === wanted,
      );
      if (!cell) return false;
      cell.setAttribute('data-conform-root', 'y');
      return true;
    }, s.tag);
    if (!marked) {
      boardStates[s.state] = { error: `no frame tagged "${s.tag}"` };
      continue;
    }
    boardStates[s.state] = await boardPage.evaluate(MEASURE_STORAGE, '[data-conform-root] .sc-read');
    await boardPage.evaluate(() => document.querySelector('[data-conform-root]').removeAttribute('data-conform-root'));
  }
  // The board's focused section heading, in its page stage: the ring the arrival has to draw.
  const boardFocused = await boardPage.evaluate(MEASURE_HEADING, '[data-measure="privacy"] .sc-read');
  if (boardFocused && boardFocused.props['outline-style'] === 'none') {
    out(tag('FAIL board: the stage heading carries no focus ring, so there is no ring to compare'));
  }
  await boardPage.close();

  // ---- 1. the storage line, each state ----
  let selftestApp = null;
  for (const s of STATES) {
    const page = await openApp('/privacy', { storage: s.storage, safari: s.safari });
    const app = await page.evaluate(MEASURE_STORAGE, '.sc-read');
    const board = boardStates[s.state];
    if (!board || board.error) {
      out(tag(`FAIL storage ${s.state}: board ${board?.error ?? 'not measured'}`));
      await page.close();
      continue;
    }
    if (app.error) {
      out(tag(`FAIL storage ${s.state}: app ${app.error}`));
      await page.close();
      continue;
    }
    if (board.words.text !== s.words) out(tag(`FAIL storage ${s.state}: the board's words are not the approved ones: "${board.words.text}"`));
    for (const [name, ok, detail] of compareStorage(board, app)) {
      if (ok) pass(tag(`PASS storage ${s.state} ${name}`));
      else out(tag(`FAIL storage ${s.state} ${name}: ${detail}`));
    }
    if (SELFTEST && s.state === 'yes') selftestApp = { page, board };
    else await page.close();
  }

  // ---- 3. arrival without the hash ----
  {
    const page = await openApp('/privacy', { storage: 'granted', safari: false });
    const onTitle = await page.evaluate(() => {
      const h1 = document.querySelector('.sc-read .sc-h1');
      return Boolean(h1) && document.activeElement === h1;
    });
    if (onTitle) pass(tag('PASS arrival without the hash focuses the Page title'));
    else out(tag('FAIL arrival without the hash: the active element is not .sc-read .sc-h1'));
    await page.close();
  }

  // ---- 2. arrival at #what-stays, on first load and by a hash change ----
  async function checkArrival(page, label) {
    const focused = await page.waitForFunction(() => document.activeElement?.id === 'what-stays', null, { timeout: 5000 }).then(
      () => true,
      () => false,
    );
    await frames(page);
    const measured = await page.evaluate(MEASURE_HEADING, '.sc-read');
    if (focused) pass(tag(`PASS arrival focused${label}`));
    else out(tag(`FAIL arrival focused${label}: the active element is not the "${HEADING}" heading`));
    if (!measured) {
      out(tag(`FAIL arrival${label}: no "${HEADING}" heading in the app`));
      return;
    }
    const below = measured.barBottom === null ? null : measured.box.top - measured.barBottom;
    if (below !== null && below >= UNDER_BAR_MIN && below <= UNDER_BAR_MAX) pass(tag(`PASS arrival under the bar${label}`));
    else out(tag(`FAIL arrival under the bar${label}: heading top ${measured.box.top.toFixed(2)}, bar bottom ${measured.barBottom?.toFixed(2)}`));
    if (!boardFocused) {
      out(tag('FAIL arrival ring: the board has no focused section heading'));
      return;
    }
    const ringRows = compareRing(boardFocused, measured);
    const bad = ringRows.filter(([, ok]) => !ok);
    if (bad.length === 0) pass(tag(`PASS arrival ring${label}`));
    else for (const [name, , detail] of bad) out(tag(`FAIL arrival ring${label} ${name}: ${detail}`));
  }

  {
    const page = await openApp('/privacy#what-stays', { storage: 'granted', safari: false });
    await checkArrival(page, '');
    await page.close();
  }

  {
    // The same page, opened without the hash, scrolled to the top, then the hash changed with a history push
    // the app's router hears (a popstate, as it hears one from a link). Nothing scrolls the page natively
    // here: the page's own effect has to.
    const page = await openApp('/privacy', { storage: 'granted', safari: false });
    await page.evaluate(() => window.scrollTo(0, 0));
    await frames(page);
    const before = await page.evaluate(() => ({ y: window.scrollY, onHeading: document.activeElement?.id === 'what-stays' }));
    if (before.y !== 0 || before.onHeading) out(tag(`FAIL arrival by hash change: not at the top beforehand (scrollY ${before.y})`));
    await page.evaluate(() => {
      const idx = (history.state?.idx ?? 0) + 1;
      history.pushState({ usr: null, key: `hash${idx}`, idx }, '', '/privacy#what-stays');
      window.dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
    });
    const ok = await page.waitForFunction(() => document.activeElement?.id === 'what-stays', null, { timeout: 5000 }).then(
      () => true,
      () => false,
    );
    await frames(page);
    const after = await page.evaluate(MEASURE_HEADING, '.sc-read');
    const below = after && after.barBottom !== null ? after.box.top - after.barBottom : null;
    const ringRows = after && boardFocused ? compareRing(boardFocused, after) : [['no heading', false, 'missing']];
    const ringOk = ringRows.every(([, good]) => good);
    if (ok && below !== null && below >= UNDER_BAR_MIN && below <= UNDER_BAR_MAX && ringOk) pass(tag('PASS arrival by hash change'));
    else {
      out(tag(`FAIL arrival by hash change: focused ${ok}, heading top below the bar ${below}, ring ${ringOk ? 'ok' : 'differs'}`));
      for (const [name, good, detail] of ringRows) if (!good) out(tag(`FAIL arrival by hash change ring ${name}: ${detail}`));
    }
    await page.close();
  }

  // ---- the self-test ----
  if (SELFTEST && selftestApp) {
    const { page, board } = selftestApp;
    await page.evaluate(() => {
      const words = document.querySelector('.sc-read .sc-advice > p.sc-body');
      words.style.color = 'rgb(200, 0, 0)';
    });
    await frames(page);
    const mutated = await page.evaluate(MEASURE_STORAGE, '.sc-read');
    const hit = compareStorage(board, mutated).find(([name, ok]) => name === 'sentence color' && !ok);
    if (hit) {
      console.log(tag(`selftest expected FAIL storage yes sentence color: ${hit[2]}`));
      console.log(tag('PASS selftest'));
    } else {
      out(tag("FAIL selftest: a changed sentence colour was not reported"));
    }
    await page.close();
  }

  await browser.close();
}

// ---------------------------------------------------------------------------
// Run: WebKit, then desktop Chrome
// ---------------------------------------------------------------------------
const servers = await startServers({ appRoot: DIST });
let fatal = false;
for (const [name, launcher, options] of [
  ['webkit', webkit, {}],
  ['chrome', chromium, { channel: 'chrome' }],
]) {
  try {
    await checkEngine(name, launcher, options, servers);
  } catch (err) {
    out(`FAIL ${name}: ${err.message}`);
    fatal = true;
  }
}
await servers.close().catch(() => {});
if (fatal || failCount > 0) {
  console.log(`CONFORM FAIL ${Math.max(failCount, 1)} lines`);
  process.exit(1);
}
console.log(`CONFORM PASS ${passElements} elements`);
process.exit(0);
