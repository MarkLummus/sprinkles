// Quick 261214-rny: the side-by-side check of the not-found page against sketch 021's address-not-found.html,
// frames nf1 (1366 wide, a device that is not behind), nf2 (1366, a device that is behind: the bar holds the
// status item "This device, Update needed") and nf3 (678 wide: the header, the panel and the tab row). nf0 is
// the router's error as built and is not a target. The board, markup and CSS included, is the authority:
// conformance is the built page measured next to the board in the same engine, never prose or a test count.
//
// How a device is made: the scratch build in PROBE_DIST is the switch-on build (SPRINKLES_CENTRAL on) served
// by this script's own `vite preview`. /api is answered inside the browser context by tests/fake-central.js,
// held behind a gate. A fresh device is opened at /nothing-here: with no copy it shows Getting your copy (the
// Shell's first-copy panel stands in the page's place at every address), the gate is let go, Ready shows,
// and for nf2 the fake central store is swapped for one a data version ahead, so the device is behind when
// Start loads /nothing-here afresh onto the not-found page. Service workers are blocked (context.route sees
// every request only then) and an init script deletes navigator.serviceWorker so the copy does not wait on
// a worker that cannot come.
//
// Held, in WebKit and then in Chrome (`channel: 'chrome'`), each frame to its board frame, the board opened
// at 1366 by 1024 with a coarse pointer and the app at the frame's own size:
//  - the bar: its height, the wordmark's box, and every visible control in the tools row;
//  - the panel's box under the bar; the title (box and type, the outline of its arrival focus); the line;
//    the link Home (box, gap under the line, offset from the title, type, underline, href); the children of
//    the button row and the counts of count lines and buttons;
//  - nf3 only: the tab row's size, and that nothing runs past the window;
//  - the stops: the visible Tab stops in order, none inside [inert].
//  And in the app only: the pointer is coarse, the title holds focus, the tab reads "Page not found ·
//  Sprinkles", no element carries aria-current, the address is not written, the region reads "" (nf2:
//  "Update needed."), and the router's own error does not show.
//
// In the nf1 context only: --selftest nudges the button row by 1px in the built page and requires the
// comparison to FAIL (lines printed with "selftest expected FAIL" are not counted); then a notebook-form
// address that names no recipe is opened and must keep "No recipe found for this version.".
//
// Usage from the repo root (PROBE_DIST a scratch build made with SPRINKLES_CENTRAL=on, never app/dist):
//   PROBE_DIST=<scratch build> node .planning/quick/261214-rny-.../261214-rny-conform.mjs [--selftest] [--evidence <dir>]
// A PROBE_DIST that is app/dist (or resolves to it) is refused, and so is an evidence folder inside
// PROBE_DIST or app/. The script serves with its own `vite preview` on a free 127.0.0.1 port (--strictPort)
// and stops that child, the only process it signals, when it ends.
//
// Output: `READ <engine> <frame> board|app <json>`, then `PASS ...` or `FAIL ...` per item. With
// --evidence, `<frame>-<engine>-board.png` and `<frame>-<engine>-app.png` are saved. The last line is
// `CONFORM PASS <n> checks`, else `CONFORM FAIL <m> lines`; exit 0 or 1 to match.
//
// Playwright WebKit and Chrome are not the iPad: every result here is device-unverified.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, realpathSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import { fakeCentral } from '../../../app/tests/fake-central.js';
import { DATA_VERSION } from '../../../app/src/domain/dataVersion.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const APP = path.join(REPO_ROOT, 'app');
const VITE = path.join(APP, 'node_modules/vite/bin/vite.js');
const BOARD = pathToFileURL(path.join(REPO_ROOT, '.planning/sketches/021-sync-in-the-bar/address-not-found.html')).href;
const ARGS = process.argv.slice(2);
const SELFTEST = ARGS.includes('--selftest');
const EVIDENCE = ARGS.includes('--evidence') ? ARGS[ARGS.indexOf('--evidence') + 1] : null;

const BOX_TOLERANCE = 0.5;
const BOARD_VIEWPORT = { width: 1366, height: 1024 };
const FRAMES = [
  { name: 'nf1', width: 1366, height: 420, behind: false },
  { name: 'nf2', width: 1366, height: 420, behind: true },
  { name: 'nf3', width: 678, height: 460, behind: false },
];
const REGION = '.shell > p.visually-hidden[role="status"]';

let passes = 0;
let failures = 0;
const pass = (line) => {
  passes += 1;
  console.log(`PASS ${line}`);
};
const fail = (line) => {
  failures += 1;
  console.log(`FAIL ${line}`);
};
const check = (ok, line, detail = '') => (ok ? pass(line) : fail(`${line}${detail ? ` ${detail}` : ''}`));

// ---- inputs ----------------------------------------------------------------------------------------------
const PROBE_DIST = process.env.PROBE_DIST;
if (!PROBE_DIST) {
  console.log('CONFORM FAIL PROBE_DIST is required (a scratch build made with SPRINKLES_CENTRAL=on)');
  process.exit(1);
}
const distReal = realpathSync(path.resolve(PROBE_DIST));
// app/dist may not exist in a worktree; resolve it as far as it does.
const appDist = path.join(APP, 'dist');
const appDistReal = existsSync(appDist) ? realpathSync(appDist) : appDist;
if (distReal === appDistReal || path.resolve(PROBE_DIST) === appDist) {
  console.log('CONFORM FAIL PROBE_DIST is app/dist, which is never served or written by this script');
  process.exit(1);
}
const inside = (child, parent) => child === parent || child.startsWith(parent + path.sep);
if (EVIDENCE) {
  mkdirSync(EVIDENCE, { recursive: true });
  const evidenceReal = realpathSync(path.resolve(EVIDENCE));
  if (inside(evidenceReal, distReal) || inside(evidenceReal, realpathSync(APP))) {
    console.log('CONFORM FAIL the evidence folder is inside PROBE_DIST or app/');
    process.exit(1);
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitFor(url) {
  const until = Date.now() + 15000;
  while (Date.now() < until) {
    try {
      const res = await fetch(url);
      if (res.status === 200) return;
    } catch {
      // not up yet
    }
    await sleep(200);
  }
  throw new Error(`preview did not answer 200 at ${url} within 15 s`);
}

// ---- in the page: one measuring function for the board and the app alike (self-contained) -------------------
// `rootSelector` is the board frame's [data-measure] element, or 'body' in the app. Everything is read
// relative to the bar (the bar's box) or the panel's, so the board's own frame is not in the numbers.
const MEASURE = (rootSelector) => {
  const isApp = rootSelector === 'body';
  const root = document.querySelector(rootSelector);
  const head = root?.querySelector('.shell__head');
  const panel = root?.querySelector('main .sc-panel');
  if (!head || !panel) return null;
  const cs = (el, props) => {
    const style = getComputedStyle(el);
    const out = {};
    for (const prop of props) out[prop] = style.getPropertyValue(prop);
    return out;
  };
  const visible = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const text = (el) => el.textContent.replace(/\s+/g, ' ').trim();
  const headBox = head.getBoundingClientRect();
  const panelBox = panel.getBoundingClientRect();
  const rel = (origin) => (el) => {
    const box = el.getBoundingClientRect();
    return { x: box.left - origin.left, y: box.top - origin.top, width: box.width, height: box.height };
  };
  const relHead = rel(headBox);
  const relPanel = rel(panelBox);
  const brand = head.querySelector('.shell__brand');
  const tools = head.querySelector('.shell__tools');
  const title = panel.querySelector(':scope > .sc-h1');
  const line = panel.querySelector(':scope > .sc-body');
  const acts = panel.querySelector(':scope > .sc-acts');
  const link = panel.querySelector('.sc-acts a');
  const titleBox = title.getBoundingClientRect();
  const lineBox = line.getBoundingClientRect();
  const linkBox = link.getBoundingClientRect();
  const out = {
    bar: { height: headBox.height },
    wordmark: (({ x, y, width }) => ({ x, y, width }))(relHead(brand)),
    tools: [...tools.children]
      .filter((el) => !el.matches('input.shell__file-input') && visible(el))
      .map((el) => ({ tag: el.tagName, classes: el.className, text: text(el), x: relHead(el).x, width: relHead(el).width, height: relHead(el).height })),
    panel: { top: panelBox.top - headBox.bottom, width: panelBox.width, height: panelBox.height },
    title: { ...relPanel(title), ...cs(title, ['font-size', 'font-weight', 'line-height', 'color', 'outline-style', 'outline-width']), text: text(title) },
    line: { ...relPanel(line), ...cs(line, ['font-size', 'font-weight', 'color']), text: text(line) },
    link: {
      ...relPanel(link),
      gapUnderLine: linkBox.top - lineBox.bottom,
      leftOfTitle: linkBox.left - titleBox.left,
      ...cs(link, ['font-size', 'font-weight', 'color', 'text-decoration-line', 'text-decoration-thickness']),
      href: link.getAttribute('href'),
      text: text(link),
    },
    counts: { actsChildren: acts.children.length, countLines: panel.querySelectorAll('.sc-count').length, buttons: panel.querySelectorAll('button').length },
  };
  const tabs = root.querySelector('.shell__tabs');
  // The app keeps the tab row in the markup at every width and hides it from 724 up; the board's wide frames leave it out.
  if (tabs && visible(tabs)) {
    const tabsBox = tabs.getBoundingClientRect();
    out.tabs = {
      height: tabsBox.height,
      width: tabsBox.width,
      overflow: isApp ? document.documentElement.scrollWidth - window.innerWidth : root.scrollWidth - root.clientWidth,
    };
  }
  const stops = [];
  for (const el of root.querySelectorAll('a, button, summary, input, select, textarea, [tabindex]')) {
    if (el.tabIndex < 0 || !visible(el) || el.closest('[inert]')) continue;
    stops.push(el.getAttribute('aria-label') || text(el));
  }
  out.stops = stops;
  return out;
};

const fmt = (value) => (typeof value === 'number' ? Number(value.toFixed(2)) : value);

// Every property the frame is held to, as [name, board value, built value] lines.
function lines(board, built) {
  const out = [];
  const add = (name, b, a) => out.push([name, b, a]);
  const flat = (name, b, a) => {
    for (const key of Object.keys(b)) add(`${name} ${key}`, b[key], a?.[key]);
  };
  add('bar height', board.bar.height, built.bar.height);
  flat('wordmark', board.wordmark, built.wordmark);
  add('bar tools', board.tools.map((t) => `${t.tag}.${t.classes} ${t.text}`).join(' | '), built.tools.map((t) => `${t.tag}.${t.classes} ${t.text}`).join(' | '));
  board.tools.forEach((t, i) => {
    for (const key of ['x', 'width', 'height']) add(`bar tool ${i} (${t.text}) ${key}`, t[key], built.tools[i]?.[key]);
  });
  flat('panel', board.panel, built.panel);
  flat('title', board.title, built.title);
  flat('line', board.line, built.line);
  flat('link', board.link, built.link);
  flat('panel counts', board.counts, built.counts);
  if (board.tabs || built.tabs) {
    add('tab row present', Boolean(board.tabs), Boolean(built.tabs));
    if (board.tabs && built.tabs) {
      add('tab row height', board.tabs.height, built.tabs.height);
      add('tab row width', board.tabs.width, built.tabs.width);
    }
  }
  add('Tab stops', board.stops.join(' | '), built.stops.join(' | '));
  return out;
}

const same = (b, a) => {
  if (typeof b === 'number' && typeof a === 'number') return Math.abs(b - a) <= BOX_TOLERANCE;
  return b === a;
};

// Prints PASS or FAIL for each line. With `selftest`, the failing lines carry the prefix and are not counted.
function report(tagLine, board, built, { selftest = false } = {}) {
  let mismatches = 0;
  for (const [name, boardValue, builtValue] of lines(board, built)) {
    if (same(boardValue, builtValue)) {
      if (!selftest) pass(`${tagLine} ${name}`);
    } else if (selftest) {
      mismatches += 1;
      console.log(`selftest expected FAIL ${tagLine} ${name} board ${fmt(boardValue)} app ${fmt(builtValue)}`);
    } else {
      mismatches += 1;
      fail(`${tagLine} ${name} board ${fmt(boardValue)} app ${fmt(builtValue)}`);
    }
  }
  return mismatches;
}

const settle = (page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });

// ---- one engine ------------------------------------------------------------------------------------------------
async function conformEngine(engine, launcher, launchOptions, base) {
  const E = engine;
  const browser = await launcher.launch(launchOptions);
  try {
    // The board, once per engine, at 1366 by 1024 with a coarse pointer.
    const boardContext = await browser.newContext({ viewport: BOARD_VIEWPORT, hasTouch: true, deviceScaleFactor: 1 });
    const boardPage = await boardContext.newPage();
    await boardPage.goto(BOARD);
    await settle(boardPage);
    const boards = {};
    for (const frame of FRAMES) {
      boards[frame.name] = await boardPage.evaluate(MEASURE, `[data-measure="${frame.name}"]`);
      check(boards[frame.name] !== null, `${E} ${frame.name} the board frame is measurable`);
      console.log(`READ ${E} ${frame.name} board ${JSON.stringify(boards[frame.name])}`);
      if (EVIDENCE) {
        await boardPage.locator(`[data-measure="${frame.name}"]`).screenshot({ path: path.join(EVIDENCE, `${frame.name}-${E.toLowerCase()}-board.png`) });
      }
    }
    await boardContext.close();

    for (const frame of FRAMES) {
      const F = frame.name;
      const tagLine = `${E} ${F}`;
      const context = await browser.newContext({
        viewport: { width: frame.width, height: frame.height },
        hasTouch: true,
        deviceScaleFactor: 1,
        serviceWorkers: 'block',
      });
      try {
        await context.addInitScript(() => {
          delete Navigator.prototype.serviceWorker;
        });
        let central = fakeCentral();
        let release;
        const gate = new Promise((resolve) => {
          release = resolve;
        });
        await context.route(
          (url) => url.pathname.startsWith('/api/'),
          async (route) => {
            await gate;
            const request = route.request();
            const url = new URL(request.url());
            const response = await central(url.pathname + url.search, { method: request.method(), headers: request.headers() });
            await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
          },
        );
        const page = await context.newPage();
        await page.goto(`${base}/nothing-here`);
        await page.getByRole('heading', { level: 1, name: 'Getting your copy', exact: true }).waitFor({ timeout: 20000 });
        pass(`${tagLine} no copy at /nothing-here shows Getting your copy`);
        release();
        await page.getByRole('heading', { level: 1, name: 'Ready', exact: true }).waitFor({ timeout: 20000 });
        if (frame.behind) central = fakeCentral({ dataVersion: DATA_VERSION + 1 });
        const loaded = page.waitForEvent('load', { timeout: 10000 }).then(
          () => true,
          () => false,
        );
        await page.getByRole('button', { name: 'Start', exact: true }).click();
        if (!(await loaded)) {
          fail(`${tagLine} Start did not load a new document`);
          continue;
        }
        await page.getByRole('heading', { level: 1, name: 'Page not found', exact: true }).waitFor({ timeout: 10000 });
        if (frame.behind) await page.waitForSelector('.shell__tools > a.sc-status', { timeout: 10000 });
        check(page.url() === `${base}/nothing-here`, `${tagLine} Start lands on Page not found at /nothing-here`, `url ${page.url()}`);
        await settle(page);

        // App-only checks.
        const facts = await page.evaluate((regionSelector) => ({
          coarse: matchMedia('(pointer: coarse)').matches,
          active: document.activeElement ? `${document.activeElement.tagName} ${document.activeElement.textContent.trim()}` : '',
          title: document.title,
          current: document.querySelectorAll('[aria-current]').length,
          written: document.body.textContent.includes('nothing-here'),
          region: document.querySelector(regionSelector)?.textContent ?? null,
          routerError: document.body.textContent.includes('Unexpected Application Error'),
        }), REGION);
        check(facts.coarse, `${tagLine} the pointer is coarse (the board is drawn coarse)`);
        check(facts.active === 'H1 Page not found', `${tagLine} the active element is the h1 Page not found`, `got ${facts.active}`);
        check(facts.title === 'Page not found · Sprinkles', `${tagLine} the tab reads Page not found · Sprinkles`, `got ${facts.title}`);
        check(facts.current === 0, `${tagLine} no element carries aria-current`, `got ${facts.current}`);
        check(!facts.written, `${tagLine} the address is not written on the page`);
        const wantRegion = frame.behind ? 'Update needed.' : '';
        check(facts.region === wantRegion, `${tagLine} the region reads "${wantRegion}"`, `got ${JSON.stringify(facts.region)}`);
        check(!facts.routerError, `${tagLine} no Unexpected Application Error`);

        // Measure while the title still holds its arrival focus (the board draws it focused).
        const built = await page.evaluate(MEASURE, 'body');
        console.log(`READ ${tagLine} app ${JSON.stringify(built)}`);
        if (!built) {
          fail(`${tagLine} the built page is not measurable`);
          continue;
        }
        report(tagLine, boards[F], built);
        if (frame.name === 'nf3') {
          check(boards[F].tabs.overflow <= 0, `${tagLine} nothing runs past the window on the board`, `overflow ${boards[F].tabs.overflow}`);
          check(built.tabs.overflow <= 0, `${tagLine} nothing runs past the window in the app`, `overflow ${built.tabs.overflow}`);
        }
        if (EVIDENCE) await page.screenshot({ path: path.join(EVIDENCE, `${F}-${E.toLowerCase()}-app.png`) });

        // The selftest: nudge the button row by 1px in the built page; the comparison must see it.
        if (SELFTEST && F === 'nf1') {
          await page.evaluate(() => {
            const acts = document.querySelector('.sc-panel .sc-acts');
            const margin = parseFloat(getComputedStyle(acts).marginTop);
            const style = document.createElement('style');
            style.id = 'rny-selftest';
            style.textContent = `.sc-panel .sc-acts { margin-top: ${margin + 1}px !important; }`;
            document.head.appendChild(style);
          });
          await settle(page);
          const nudged = await page.evaluate(MEASURE, 'body');
          const mismatches = report(tagLine, boards[F], nudged, { selftest: true });
          if (mismatches > 0) pass(`${E} selftest nudge caught`);
          else fail(`${E} selftest blind`);
          await page.evaluate(() => document.getElementById('rny-selftest')?.remove());
          await settle(page);
        }

        // One Tab press from the title lands on Home.
        await page.keyboard.press('Tab');
        const afterTab = await page.evaluate(() => {
          const el = document.activeElement;
          return el ? { tag: el.tagName, text: el.textContent.trim(), inActs: Boolean(el.closest('.sc-panel .sc-acts')), href: el.getAttribute('href') } : null;
        });
        check(afterTab && afterTab.tag === 'A' && afterTab.text === 'Home' && afterTab.inActs && afterTab.href === '/', `${tagLine} Tab from the title lands on Home`, `got ${JSON.stringify(afterTab)}`);

        // A notebook-form address that names no recipe keeps its own page.
        if (F === 'nf1') {
          for (const address of ['/notebook/no-such-recipe/no-such-version', '/notebook/no-such-recipe']) {
            await page.goto(`${base}${address}`);
            let shown = false;
            try {
              await page.getByText('No recipe found for this version.', { exact: true }).waitFor({ timeout: 10000 });
              shown = (await page.getByRole('link', { name: 'Back to the recipe list' }).count()) > 0;
            } catch {
              shown = false;
            }
            const notFound = await page.getByText('Page not found', { exact: true }).count();
            check(shown && notFound === 0, `${E} recipe ${address} keeps No recipe found for this version.`, `link ${shown}, Page not found count ${notFound}`);
          }
        }
      } finally {
        await context.close().catch(() => {});
      }
    }
  } finally {
    await browser.close().catch(() => {});
  }
}

// ---- main --------------------------------------------------------------------------------------------------------
const port = await freePort();
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, [VITE, 'preview', '--outDir', distReal, '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  cwd: APP,
  stdio: ['ignore', 'ignore', 'inherit'],
});
try {
  await waitFor(`${base}/`);
  await conformEngine('WebKit', webkit, {}, base);
  await conformEngine('Chrome', chromium, { channel: 'chrome' }, base);
} catch (error) {
  fail(`conform threw: ${error.stack ?? error.message}`);
} finally {
  server.kill();
}
console.log(failures === 0 ? `CONFORM PASS ${passes} checks` : `CONFORM FAIL ${failures} lines`);
process.exit(failures === 0 ? 0 : 1);
