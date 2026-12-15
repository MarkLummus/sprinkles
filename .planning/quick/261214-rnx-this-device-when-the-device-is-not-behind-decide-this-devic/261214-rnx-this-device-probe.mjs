// Browser probe for quick 261214-rnx (Mark's List row decide-this-device-now-line): the State block on /this-device
// while the device is not behind, measured side by side with the board's frames now1, now2, nowA and nowW in
// .planning/sketches/021-sync-in-the-bar/update-needed.html.
//
// Purpose: the built page and the snapshot's frames agree in markup, words, mark and boxes within 0.5 px, in
// Playwright WebKit and the installed Google Chrome, 1366 by 1024 with a coarse pointer (hasTouch). The block is
// 640 by 98.7 and stands 20 under the Page title in both cases; the bar has no status item; a device that is
// behind still shows the page as built (640 by 121.2).
//
// Usage, from the repo root, with a scratch build made with the build switch on (the default build holds no
// central store, so the page keeps its title only):
//   S=$(mktemp -d) && SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist" --emptyOutDir
//   PROBE_DIST="$S/dist" PROBE_OUT="$S/shots" node <this file>
//
// The probe serves the built files itself on 127.0.0.1 (a system-chosen port) and answers /api inside the
// browser context with tests/fake-central.js. It starts no Vite server, never builds into app/dist and refuses
// to serve it. Screenshots go to PROBE_OUT, which is never inside the repo.
//
// Output: `READ <case> (<engine>) <json>` then `PASS ...` or `FAIL ...` per check; the last line is
// `PROBE PASS <n> checks` or `PROBE FAIL <m> lines`; the exit code is 1 on any failure.
//
// No reading here is from a device (iPad or iPhone), and no screen reader was run.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { webkit, chromium } from '../../../app/node_modules/playwright-core/index.mjs';
import { fakeCentral } from '../../../app/tests/fake-central.js';
import { DATA_VERSION } from '../../../app/src/domain/dataVersion.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..');
const APP_DIST = path.join(REPO, 'app', 'dist');
const BOARD = path.join(REPO, '.planning', 'sketches', '021-sync-in-the-bar', 'update-needed.html');
const VIEWPORT = { width: 1366, height: 1024 };
const NOTE = 'Changed by the 261214-rnx probe.';
const BEHIND_LINE = 'This device has an older Sprinkles. Update shows in the bar when it is ready. You can still read and export.';
const STOPS = 'Places, Sprinkles, Search, Import, Export';

let failures = 0;
let passes = 0;
const out = (text) => process.stdout.write(`${text}\n`);
function report(name, engine, ok, reading, reason) {
  out(`READ ${name} (${engine}) ${JSON.stringify(reading)}`);
  if (ok) {
    passes += 1;
    out(`PASS ${name} (${engine})`);
  } else {
    failures += 1;
    out(`FAIL ${name} (${engine}) ${reason}`);
  }
}
const near = (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 0.5;
const nearBox = (a, b) => a && b && ['x', 'y', 'w', 'h'].every((key) => near(a[key], b[key]));

// ---- the dist to serve --------------------------------------------------------------------------------

const distArg = process.env.PROBE_DIST;
if (!distArg || path.resolve(distArg) === APP_DIST || !fs.existsSync(path.join(path.resolve(distArg), 'index.html'))) {
  out('FAIL probe needs PROBE_DIST, a scratch build with index.html, not app/dist');
  process.exit(1);
}
const DIST = fs.realpathSync(path.resolve(distArg));
const shotsArg = process.env.PROBE_OUT;
if (!shotsArg) {
  out('FAIL probe needs PROBE_OUT, a folder for screenshots outside the repo');
  process.exit(1);
}
const SHOTS = path.resolve(shotsArg);
if (SHOTS === REPO || SHOTS.startsWith(`${REPO}${path.sep}`)) {
  out('FAIL PROBE_OUT must not be inside the repo');
  process.exit(1);
}
fs.mkdirSync(SHOTS, { recursive: true });

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  } catch {
    res.writeHead(400);
    res.end();
    return;
  }
  const wanted = path.resolve(DIST, `.${pathname}`);
  let file = path.join(DIST, 'index.html');
  if (wanted.startsWith(`${DIST}${path.sep}`) && fs.existsSync(wanted) && fs.statSync(wanted).isFile()) file = wanted;
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

// ---- readings, taken the same way on a board frame and on the built page ----------------------------------

// Run in the page. `rootSelector` is a board frame ([data-measure=...]) or null for the built document.
function takeReading(rootSelector) {
  const r1 = (n) => Math.round(n * 10) / 10;
  const root = rootSelector ? document.querySelector(rootSelector) : document;
  const block = root.querySelector('.sc-state');
  const shell = root.querySelector('.shell');
  const origin = (shell ?? block).getBoundingClientRect();
  const rect = (el, from) => {
    const b = el.getBoundingClientRect();
    return { x: r1(b.x - from.x), y: r1(b.y - from.y), w: r1(b.width), h: r1(b.height) };
  };
  const blockRect = block.getBoundingClientRect();
  const font = (el) => {
    const s = getComputedStyle(el);
    return { size: s.fontSize, weight: s.fontWeight, line: s.lineHeight, family: s.fontFamily };
  };
  const mark = block.querySelector('.sc-state__mark');
  const lead = block.querySelector('.sc-lead');
  const line = block.querySelector('.sc-body');
  const title = root.querySelector('h1.sc-h1');
  const markup = [];
  const walk = (el) => {
    const attrs = [...el.attributes].map((a) => [a.name, a.value]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
    markup.push(`${el.tagName.toLowerCase()} ${JSON.stringify(attrs)} ${JSON.stringify(own)}`);
    [...el.children].forEach(walk);
  };
  walk(block);
  const tools = root.querySelector('.shell__tools');
  const places = tools ? [...tools.querySelectorAll(':scope > .shell__place')].filter((e) => getComputedStyle(e).display !== 'none') : [];
  const head = root.querySelector('.shell__head');
  const stops = head
    ? [...head.querySelectorAll('a[href], button')]
        .filter((e) => e.tabIndex >= 0 && getComputedStyle(e).display !== 'none')
        .map((e) => e.getAttribute('aria-label') || e.textContent.trim())
        .join(', ')
    : null;
  return {
    block: { w: r1(blockRect.width), h: r1(blockRect.height) },
    titleGap: title ? r1(blockRect.top - title.getBoundingClientRect().bottom) : null,
    blockAt: rect(block, origin),
    titleAt: title ? rect(title, origin) : null,
    markBox: rect(mark, blockRect),
    leadBox: rect(lead, blockRect),
    lineBox: rect(line, blockRect),
    leadFont: font(lead),
    lineFont: font(line),
    leadText: lead.textContent,
    lineText: line.textContent,
    markup,
    markPaths: mark.querySelectorAll('path').length,
    markCircles: mark.querySelectorAll('circle').length,
    statusItem: tools ? !!tools.querySelector('.sc-status') : false,
    toolsX: places.map((e) => r1(e.getBoundingClientRect().x - origin.x)),
    stops,
    buttonsInPage: (root.querySelector('main') ?? root).querySelectorAll('button').length,
    coarse: matchMedia('(pointer: coarse)').matches,
  };
}

// The frames nowA and nowW hold the block alone, with no bar: the bar's readings (tools x, stops, status item)
// are compared against now1 and now2 only.
const SAME_KEYS = ['leadText', 'lineText', 'markPaths', 'markCircles', 'coarse'];
const BAR_KEYS = ['statusItem', 'stops'];
function compare(board, built) {
  const hasBar = board.stops !== null;
  const bad = [];
  if (!near(board.block.w, built.block.w) || !near(board.block.h, built.block.h)) bad.push(`block ${JSON.stringify(board.block)} vs ${JSON.stringify(built.block)}`);
  if (board.titleGap !== null && !near(board.titleGap, built.titleGap)) bad.push(`titleGap ${board.titleGap} vs ${built.titleGap}`);
  for (const key of ['markBox', 'leadBox', 'lineBox']) if (!nearBox(board[key], built[key])) bad.push(`${key} ${JSON.stringify(board[key])} vs ${JSON.stringify(built[key])}`);
  if (board.titleAt && !nearBox(board.titleAt, built.titleAt)) bad.push(`titleAt ${JSON.stringify(board.titleAt)} vs ${JSON.stringify(built.titleAt)}`);
  if (board.titleAt && !nearBox({ ...board.blockAt, w: 0, h: 0 }, { ...built.blockAt, w: 0, h: 0 })) bad.push(`blockAt ${JSON.stringify(board.blockAt)} vs ${JSON.stringify(built.blockAt)}`);
  for (const key of ['leadFont', 'lineFont']) if (JSON.stringify(board[key]) !== JSON.stringify(built[key])) bad.push(`${key} ${JSON.stringify(board[key])} vs ${JSON.stringify(built[key])}`);
  if (JSON.stringify(board.markup) !== JSON.stringify(built.markup)) bad.push(`markup\n  board ${board.markup.join('\n        ')}\n  built ${built.markup.join('\n        ')}`);
  if (hasBar && (board.toolsX.length !== built.toolsX.length || !board.toolsX.every((x, i) => near(x, built.toolsX[i])))) bad.push(`toolsX ${board.toolsX} vs ${built.toolsX}`);
  if (hasBar) for (const key of BAR_KEYS) if (board[key] !== built[key]) bad.push(`${key} ${JSON.stringify(board[key])} vs ${JSON.stringify(built[key])}`);
  for (const key of SAME_KEYS) if (board[key] !== built[key]) bad.push(`${key} ${JSON.stringify(board[key])} vs ${JSON.stringify(built[key])}`);
  return bad;
}

// ---- the built page in a device that joined ----------------------------------------------------------------

async function newJoinedContext(browser, setCentral) {
  const context = await browser.newContext({ viewport: VIEWPORT, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await context.addInitScript(() => {
    delete Navigator.prototype.serviceWorker;
  });
  await context.route(
    (url) => url.pathname.startsWith('/api/'),
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const response = await setCentral.current(url.pathname + url.search, { method: request.method(), headers: request.headers() });
      await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
    },
  );
  return context;
}

// Open IndexedDB 'sprinkles' as it stands, run `work(db)`, close.
const withDb = (page, fn, arg) =>
  page.evaluate(
    async ({ source, argument }) => {
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open('sprinkles');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        // eslint-disable-next-line no-new-func
        return await new Function('db', 'argument', `return (${source})(db, argument);`)(db, argument);
      } finally {
        db.close();
      }
    },
    { source: fn.toString(), argument: arg },
  );

async function runEngine(browser, engine) {
  const errors = [];
  const watch = (page, label) => {
    page.on('pageerror', (error) => errors.push(`${label} pageerror ${error.message}`));
    page.on('requestfailed', (request) => errors.push(`${label} requestfailed ${request.url()}`));
  };

  // The board's frames.
  const boardContext = await browser.newContext({ viewport: VIEWPORT, hasTouch: true, deviceScaleFactor: 1 });
  const boardPage = await boardContext.newPage();
  watch(boardPage, 'board');
  await boardPage.goto(pathToFileURL(BOARD).href);
  await boardPage.evaluate(() => document.fonts.ready);
  await boardPage.waitForTimeout(200);
  const board = {};
  for (const frame of ['now1', 'now2', 'nowA', 'nowW']) board[frame] = await boardPage.evaluate(takeReading, `[data-measure="${frame}"]`);
  report('board frames read', engine, ['now1', 'now2', 'nowA', 'nowW'].every((f) => board[f].block.w > 0), Object.fromEntries(Object.entries(board).map(([k, v]) => [k, { block: v.block, titleGap: v.titleGap, toolsX: v.toolsX, stops: v.stops }])), 'a frame has no block');
  const frameShot = async (frame, file) => boardPage.locator(`[data-measure="${frame}"]`).screenshot({ path: path.join(SHOTS, file) });
  await frameShot('now1', `${engine}-board-now1.png`);
  await frameShot('now2', `${engine}-board-now2.png`);
  await frameShot('nowA', `${engine}-board-nowA.png`);
  await frameShot('nowW', `${engine}-board-nowW.png`);

  // The built page.
  const central = { current: fakeCentral() };
  const context = await newJoinedContext(browser, central);
  const page = await context.newPage();
  watch(page, 'built');
  await page.goto(`${base}/`);
  await page.getByRole('heading', { level: 1, name: 'Ready', exact: true }).waitFor({ timeout: 20000 });
  const loaded = page.waitForEvent('load', { timeout: 10000 }).then(() => true, () => false);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await loaded;
  await page.getByRole('heading', { level: 1 }).first().waitFor({ timeout: 15000 });

  const open = async (lead) => {
    await page.goto(`${base}/this-device`);
    await page.locator('.sc-state .sc-lead', { hasText: lead }).waitFor({ timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
  };
  const clipShot = (file) => page.screenshot({ path: path.join(SHOTS, file), clip: { x: 0, y: 0, width: 1366, height: 380 } });
  const blockShot = (file) => page.locator('.sc-state').screenshot({ path: path.join(SHOTS, file) });

  // Case 1: nothing waiting.
  await open('Up to date');
  let built = await page.evaluate(takeReading, null);
  for (const frame of ['now1', 'nowA']) {
    const bad = compare(board[frame], built);
    const fine = bad.length === 0 && built.block.w === 640 && built.block.h === 98.7 && built.titleGap === 20 && built.buttonsInPage === 0 && built.stops === STOPS && built.coarse;
    report(`nothing waiting against ${frame}`, engine, fine, { block: built.block, titleGap: built.titleGap, lead: built.leadText, line: built.lineText, toolsX: built.toolsX, stops: built.stops, buttons: built.buttonsInPage, coarse: built.coarse }, `${bad.join('; ')}${fine ? '' : ' (or block not 640 by 98.7, gap not 20, a button, stops, or pointer)'}`);
  }
  await clipShot(`${engine}-built-now1.png`);
  await blockShot(`${engine}-built-nowA.png`);

  // Case 3 waiting: set a note on the first three batches, remembering their bodies.
  const originals = await withDb(
    page,
    async (db, note) => {
      const tx = db.transaction('batches', 'readwrite');
      const store = tx.objectStore('batches');
      const all = await new Promise((resolve) => {
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result);
      });
      const first = all.slice(0, 3);
      for (const body of first) store.put({ ...body, notes: note });
      await new Promise((resolve) => {
        tx.oncomplete = resolve;
      });
      return first;
    },
    NOTE,
  );
  await open('3 changes waiting');
  built = await page.evaluate(takeReading, null);
  for (const frame of ['now2', 'nowW']) {
    const bad = compare(board[frame], built);
    const fine = bad.length === 0 && built.block.w === 640 && built.block.h === 98.7 && built.titleGap === 20 && built.buttonsInPage === 0 && built.stops === STOPS && built.coarse && built.lineText === 'Saved on this device, not yet sent.';
    report(`3 changes waiting against ${frame}`, engine, fine, { block: built.block, titleGap: built.titleGap, lead: built.leadText, line: built.lineText, toolsX: built.toolsX, stops: built.stops, buttons: built.buttonsInPage, coarse: built.coarse }, `${bad.join('; ')}${fine ? '' : ' (or block not 640 by 98.7, gap not 20, a button, stops, or pointer)'}`);
  }
  await clipShot(`${engine}-built-now2.png`);
  await blockShot(`${engine}-built-nowW.png`);

  // Case 1 waiting: put two of the three back as they were (a record equal to its base counts none).
  await withDb(
    page,
    async (db, bodies) => {
      const tx = db.transaction('batches', 'readwrite');
      for (const body of bodies) tx.objectStore('batches').put(body);
      await new Promise((resolve) => {
        tx.oncomplete = resolve;
      });
    },
    originals.slice(0, 2),
  );
  await open('1 change waiting');
  built = await page.evaluate(takeReading, null);
  {
    const one = built.markCircles === 1 && built.markPaths === 0 && built.block.w === 640 && built.block.h === 98.7 && built.titleGap === 20 && built.buttonsInPage === 0 && built.leadText === '1 change waiting' && built.lineText === 'Saved on this device, not yet sent.';
    report('1 change waiting (not drawn)', engine, one, { block: built.block, titleGap: built.titleGap, lead: built.leadText, ring: built.markCircles, buttons: built.buttonsInPage }, 'not the ring, 640 by 98.7, 20 under the title, no button, "1 change waiting"');
  }
  await clipShot(`${engine}-built-one.png`);

  // Behind, as built.
  central.current = fakeCentral({ dataVersion: DATA_VERSION + 1 });
  await open('Update needed');
  built = await page.evaluate(takeReading, null);
  {
    const fine = built.leadText === 'Update needed' && built.lineText === BEHIND_LINE && built.block.w === 640 && built.block.h === 121.2 && built.titleGap === 20 && built.statusItem;
    report('behind, as built', engine, fine, { block: built.block, titleGap: built.titleGap, lead: built.leadText, line: built.lineText, statusItem: built.statusItem }, 'not "Update needed" with its line, 640 by 121.2, 20 under the title, the status item in the bar');
  }
  await clipShot(`${engine}-built-behind.png`);

  report('no page error and no failed request', engine, errors.length === 0, errors, errors.join('; '));
  await context.close();
  await boardContext.close();
}

try {
  const engines = [
    ['webkit', () => webkit.launch()],
    ['chrome', () => chromium.launch({ channel: 'chrome' })],
  ];
  for (const [engine, launch] of engines) {
    let browser;
    try {
      // eslint-disable-next-line no-await-in-loop
      browser = await launch();
      out(`ENGINE ${engine} ${browser.version()}`);
    } catch (error) {
      failures += 1;
      out(`FAIL launch (${engine}) ${error.message.split('\n')[0]}`);
      continue;
    }
    try {
      // eslint-disable-next-line no-await-in-loop
      await runEngine(browser, engine);
    } catch (error) {
      failures += 1;
      out(`FAIL threw (${engine}) ${error.message.split('\n')[0]}`);
    }
    // eslint-disable-next-line no-await-in-loop
    await browser.close();
  }
} finally {
  server.closeAllConnections?.();
  await new Promise((resolve) => server.close(resolve));
}

out(`SHOTS ${SHOTS} (os temp: ${os.tmpdir()})`);
out(failures === 0 ? `PROBE PASS ${passes} checks` : `PROBE FAIL ${failures} lines`);
process.exitCode = failures === 0 ? 0 : 1;
