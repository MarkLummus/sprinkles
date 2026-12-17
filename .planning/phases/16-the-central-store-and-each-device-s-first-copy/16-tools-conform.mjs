// 16-12 Task 3: the side-by-side check of the bar from 724 to 1099 (Tools, option C, D-09) against sketch 021's
// tools-from-724-to-1099.html (canvas board R4_Narrow, approved by Mark 2026-12-13). The board, markup and CSS
// included, is the acceptance target: conformance is the built bar measured next to the board in the same
// engine, never prose or a test count. It runs in Playwright WebKit and then in Chrome (playwright-core's
// chromium with `channel: 'chrome'`) with a coarse pointer, resizing the one page to each width.
//
// Playwright is not the iPad and not the Mac's Safari: every result here is device-unverified.
//
// How the status item is made to show, with the real Worker and a local D1 (HARD LIMITS: nothing remote), as
// 16-behind-conform.mjs does it:
//  1. a switch-on build (SPRINKLES_CENTRAL=on) is served by the dev entry (plan 16-18, startServer's dev
//     option) at this build's own data version, and a fresh device joins it (joinDevice);
//  2. the dev entry is restarted at the same port with DEV_DATA_VERSION 2, so the device is behind: the status
//     item reads "Update needed" (phase A, no build waiting);
//  3. three real Saves (Rename on three recipes) raise the count: "Update needed · 3 waiting" (phase B);
//  4. the dev entry is restarted on build B, so a build waits and Update stands left of Tools (phase C,
//     "Update needed · 3 waiting" beside Update).
//
// The board draws the status item as "3 changes waiting" and "3 things to look at · 12 waiting", never "Update
// needed", and Update beside it; so what is HELD, per width and engine, is the fixed geometry: the bar's
// height, the wordmark group, Tools' box and the gutter (48), the Update button's box, the 20 gaps, the status
// item's top and height and its styles. The status item's width with "Update needed" and "Update needed · 3
// waiting" is printed as `MEASURED status-width <width> <engine>`, never held (review round 2 A31). The bar
// with no Update beside Tools is not drawn; its fixed geometry is held by the same rule and its status item's
// place is printed as MEASURED lines. The board's "For comparison, not a target" section is not read.
//
// Widths: 1024, 900, 760 and 724, and the cuts 1100, 1099, 984 and 983. From 983 down the status item shows its
// first phrase only (the second stays in its accessible name). The open list (125 by 146, 6 below the bar's
// foot, right edge on the gutter) at 1024 and 724; Tab closed and open; Escape and an outside tap close; the
// Places fly-out and the list never stand together; 723 has no tools.
//
// Usage from the repo root (PROBE_DIST a scratch build made with SPRINKLES_CENTRAL=on, never app/dist; the
// walk's folder is os.tmpdir()/sprinkles-15, so set TMPDIR to a folder of your own):
//   PROBE_DIST=<scratch build> WRANGLER=<wrangler 4.169.0> node .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-tools-conform.mjs [--selftest]
//
// --selftest moves Tools' padding by 1px in the built page and requires the comparison to FAIL (lines printed
// with a "selftest expected FAIL" prefix are not counted). The last line is `CONFORM PASS <n> checks`, else
// `CONFORM FAIL`.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import { check, fail, freePort, makeBuildB, nudge, pass, sleep, startServer, tally, waitForUpdate, within, DIST } from '../15-sprinkles-opens-with-no-connection/15-offline-walk.mjs';
import { joinDevice } from './16-api-fake.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const BOARD = pathToFileURL(path.join(REPO_ROOT, '.planning/sketches/021-sync-in-the-bar/tools-from-724-to-1099.html')).href;
const SELFTEST = process.argv.slice(2).includes('--selftest');

const BOX_TOLERANCE = 0.5;
const LENGTH_TOLERANCE = 0.01;
const COARSE = { viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 };

// The board's cells, by window width: [the strip with the waiting item, the strip with the attention item]; the
// cuts' strips are the longest line. Each draws the status item, Update and Tools (1100: and the three tools).
const CELLS = {
  1024: 'c10241',
  900: 'c9001',
  760: 'c7601',
  724: 'c7241',
  1100: 'k1100',
  1099: 'k1099',
  984: 'k984',
  983: 'k983',
};
const OPEN_CELLS = { 1024: 'o1024', 724: 'o724' };
const WIDTHS = [1024, 900, 760, 724, 1100, 1099, 984, 983];

// ---- in the page: one measuring function for the board and the app alike (self-contained) ----
// `rootSelector` is the board strip's [data-measure] element, or 'body' in the app. Everything is read relative to
// the bar's box, so the board's own frame is not in the numbers.
const MEASURE = (rootSelector) => {
  const root = document.querySelector(rootSelector);
  const head = root?.querySelector('.shell__head');
  const tools = head?.querySelector('.shell__tools');
  if (!tools) return null;
  const headBox = head.getBoundingClientRect();
  const rel = (el) => {
    const box = el.getBoundingClientRect();
    return { x: box.left - headBox.left, y: box.top - headBox.top, width: box.width, height: box.height, right: box.right - headBox.left };
  };
  const style = (el, props) => {
    const cs = getComputedStyle(el);
    const out = {};
    for (const prop of props) out[prop] = cs.getPropertyValue(prop);
    return out;
  };
  const BOX_STYLE = [
    'display', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top', 'margin-bottom',
    'column-gap', 'min-height', 'font-family', 'font-size', 'font-weight', 'line-height', 'color',
    'background-color', 'border-top-left-radius', 'border-top-width', 'border-top-style', 'border-top-color',
    'text-decoration-line', 'cursor',
  ];
  const wordsOf = (el, skip) => {
    const clone = el.cloneNode(true);
    for (const selector of skip) for (const node of clone.querySelectorAll(selector)) node.remove();
    return clone.textContent.trim();
  };
  // The box of the words the eye reads: every text node under `el` but those under a `skip` selector.
  const union = (el, skip) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (skip.some((selector) => node.parentElement.closest(selector))) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const box of range.getClientRects()) {
        left = Math.min(left, box.left);
        top = Math.min(top, box.top);
        right = Math.max(right, box.right);
        bottom = Math.max(bottom, box.bottom);
      }
    }
    return { left, top, right, bottom };
  };
  const status = tools.querySelector(':scope > a.sc-status');
  const update = tools.querySelector(':scope > button.sc-barbtn');
  const barlist = tools.querySelector(':scope > .sc-barlist');
  const toolsButton = barlist?.querySelector(':scope > button');
  const list = barlist?.querySelector('.sc-barlist__list');
  const search = tools.querySelector(':scope > a.shell__place');
  const [importButton, exportButton] = [...tools.querySelectorAll(':scope > button.shell__place')];
  const out = {
    head: { width: headBox.width, height: headBox.height },
    lead: rel(head.querySelector('.shell__lead')),
    menu: head.querySelector('.shell__menu') ? rel(head.querySelector('.shell__menu')) : null,
    order: [...tools.children].filter((el) => el.tagName !== 'INPUT').map((el) => wordsOf(el, ['.sc-status__name'])),
    status: null,
    update: null,
    tools: null,
    search: search ? rel(search) : null,
    import: importButton ? rel(importButton) : null,
    export: exportButton ? rel(exportButton) : null,
    list: null,
  };
  if (status) {
    const second = status.querySelector('.sc-status__second');
    const secondWidth = second ? second.getBoundingClientRect().width : 0;
    const statusBox = status.getBoundingClientRect();
    const mark = status.querySelector('svg').getBoundingClientRect();
    const words = union(status, secondWidth > 2 ? ['.sc-status__name'] : ['.sc-status__name', '.sc-status__second']);
    out.status = {
      box: rel(status),
      // Inside the item, so the words (which differ from the board's) are not in the numbers but their
      // place and height are: the mark's box, and the words' left, top and height.
      mark: { x: mark.left - statusBox.left, y: mark.top - statusBox.top, width: mark.width, height: mark.height },
      words: { x: words.left - statusBox.left, y: words.top - statusBox.top, height: words.bottom - words.top },
      style: style(status, BOX_STYLE),
      data: status.getAttribute('data-status'),
      // The words the eye reads: the hidden name is left out, and the second phrase is left out when the
      // library has clipped it (from 983 down).
      seen: wordsOf(status, secondWidth > 2 ? ['.sc-status__name'] : ['.sc-status__name', '.sc-status__second']),
      secondShown: secondWidth > 2,
      textContent: status.textContent,
      gapToNext: status.nextElementSibling ? status.nextElementSibling.getBoundingClientRect().left - status.getBoundingClientRect().right : null,
    };
  }
  if (update) {
    out.update = { box: rel(update), style: style(update, BOX_STYLE), text: update.textContent.trim(), gapToNext: update.nextElementSibling ? update.nextElementSibling.getBoundingClientRect().left - update.getBoundingClientRect().right : null };
  }
  if (toolsButton) {
    out.tools = { box: rel(toolsButton), style: style(toolsButton, [...BOX_STYLE, 'outline-style']), text: toolsButton.textContent.trim(), expanded: toolsButton.getAttribute('aria-expanded'), gutter: headBox.width - toolsButton.getBoundingClientRect().right + headBox.left };
  } else if (exportButton) {
    out.gutterOfLast = headBox.width - exportButton.getBoundingClientRect().right + headBox.left;
  }
  if (list) {
    const rows = [...list.querySelectorAll('a, button')];
    out.list = {
      box: rel(list),
      rows: rows.map((row) => ({ text: row.textContent.trim(), box: rel(row), style: style(row, BOX_STYLE.filter((p) => p !== 'color')) })),
      belowFoot: list.getBoundingClientRect().top - headBox.bottom,
      rightGutter: headBox.width - list.getBoundingClientRect().right + headBox.left,
      zIndex: getComputedStyle(list).zIndex,
    };
  }
  return out;
};

const px = (value) => (/^-?\d+(\.\d+)?px$/.test(String(value)) ? parseFloat(value) : null);
const sameLength = (a, b, tolerance) => {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= tolerance;
  const pa = px(a);
  const pb = px(b);
  return pa !== null && pb !== null && Math.abs(pa - pb) <= tolerance;
};
const fmt = (value) => (typeof value === 'number' ? Number(value.toFixed(2)) : value);

// Every property the strip is held to, as [name, board value, built value, tolerance] lines.
function lines(board, built, { hasUpdate, kind }) {
  const out = [];
  const add = (name, b, a, tolerance = LENGTH_TOLERANCE) => out.push([name, b, a, tolerance]);
  const boxes = (name, b, a, keys = ['x', 'y', 'width', 'height']) => {
    if (!b || !a) return add(`${name} present`, Boolean(b), Boolean(a));
    for (const key of keys) add(`${name} box ${key}`, b[key], a[key], BOX_TOLERANCE);
  };
  const styles = (name, b, a, skip = () => false) => {
    for (const prop of Object.keys(b)) if (!skip(prop)) add(`${name} ${prop}`, b[prop], a[prop]);
  };
  add('bar width', board.head.width, built.head.width, BOX_TOLERANCE);
  add('bar one row 57 tall', board.head.height, built.head.height, BOX_TOLERANCE);
  boxes('wordmark group', board.lead, built.lead);
  boxes('Places button', board.menu, built.menu);
  if (kind === 'tools') {
    boxes('Tools', board.tools?.box, built.tools?.box);
    if (board.tools && built.tools) {
      add('Tools words', board.tools.text, built.tools.text);
      add('Tools right edge on the gutter (48)', 48, built.tools.gutter, BOX_TOLERANCE);
      styles('Tools', board.tools.style, built.tools.style, (prop) => prop === 'outline-style');
    }
    add('no Search, Import or Export in the bar', true, built.search === null && built.import === null && built.export === null);
  } else {
    // 1100: the three tools stand and Tools is not in the markup.
    add('no Tools at 1100', true, built.tools === null);
    boxes('Search', board.search, built.search);
    boxes('Import', board.import, built.import);
    boxes('Export', board.export, built.export);
    add('Export right edge on the gutter (48)', 48, built.gutterOfLast, BOX_TOLERANCE);
  }
  if (board.status && built.status) {
    // The fixed geometry: top, height, styles; not x or width, which depend on the words.
    add('status item top', board.status.box.y, built.status.box.y, BOX_TOLERANCE);
    add('status item height', board.status.box.height, built.status.box.height, BOX_TOLERANCE);
    add('status item data-status', board.status.data, built.status.data);
    styles('status item', board.status.style, built.status.style);
    for (const key of ['x', 'y', 'width', 'height']) add(`status item mark ${key}`, board.status.mark[key], built.status.mark[key], BOX_TOLERANCE);
    for (const key of ['x', 'y', 'height']) add(`status item words ${key}`, board.status.words[key], built.status.words[key], BOX_TOLERANCE);
    add('status item gap to its neighbour (the bar\'s 20)', 20, built.status.gapToNext, BOX_TOLERANCE);
  } else {
    add('status item present', Boolean(board.status), Boolean(built.status));
  }
  if (hasUpdate) {
    boxes('Update', board.update?.box, built.update?.box);
    if (board.update && built.update) {
      add('Update words', board.update.text, built.update.text);
      styles('Update', board.update.style, built.update.style);
      add('Update gap to its neighbour (the bar\'s 20)', 20, built.update.gapToNext, BOX_TOLERANCE);
    }
  } else {
    add('no Update when no build waits', true, built.update === null);
  }
  return out;
}

// Prints PASS or FAIL for each line; with `selftest` the failing lines carry the prefix and are not counted.
function report(label, engine, board, built, options, { selftest = false } = {}) {
  let failures = 0;
  for (const [name, boardValue, builtValue, tolerance] of lines(board, built, options)) {
    const same = typeof boardValue === 'string' && typeof builtValue === 'string' && px(boardValue) === null ? boardValue === builtValue : sameLength(boardValue, builtValue, tolerance);
    if (same) {
      if (!selftest) pass(`${label} ${name} (${engine})`);
    } else if (selftest) {
      failures += 1;
      console.log(`selftest expected FAIL ${label} ${name} (${engine}) built ${fmt(builtValue)} board ${fmt(boardValue)}`);
    } else {
      fail(`${label} ${name} (${engine}) built ${fmt(builtValue)} board ${fmt(boardValue)}`);
    }
  }
  return failures;
}

// The open list against the board's o1024 or o724: its box, its rows' boxes and words, 6 below the bar's foot.
function reportList(label, engine, board, built) {
  const b = board.list;
  const a = built.list;
  if (!b || !a) return fail(`${label} the list is drawn (${engine}) board ${Boolean(b)} built ${Boolean(a)}`);
  const same = (name, bv, av, tolerance = BOX_TOLERANCE) => (sameLength(bv, av, tolerance) ? pass(`${label} ${name} (${engine})`) : fail(`${label} ${name} (${engine}) built ${fmt(av)} board ${fmt(bv)}`));
  for (const key of ['x', 'y', 'width', 'height']) same(`list box ${key}`, b.box[key], a.box[key]);
  same('list 6 below the bar\'s foot', 6, a.belowFoot);
  same('list right edge on the gutter (48)', 48, a.rightGutter);
  same('list z-index is the Import error panel\'s', b.zIndex, a.zIndex, 0);
  check(JSON.stringify(a.rows.map((row) => row.text)) === JSON.stringify(b.rows.map((row) => row.text)), `${label} list rows read Search, Import, Export (${engine})`, JSON.stringify(a.rows.map((row) => row.text)));
  for (const [index, row] of b.rows.entries()) {
    const built1 = a.rows[index];
    if (!built1) {
      fail(`${label} list row ${row.text} present (${engine})`);
      continue;
    }
    for (const key of ['x', 'y', 'width', 'height']) same(`list row ${row.text} box ${key}`, row.box[key], built1.box[key]);
    for (const prop of Object.keys(row.style)) same(`list row ${row.text} ${prop}`, row.style[prop], built1.style[prop], LENGTH_TOLERANCE);
  }
  for (const key of ['x', 'y', 'width', 'height']) same(`Tools box ${key} while open`, board.tools.box[key], built.tools.box[key]);
  same('Tools expanded', board.tools.expanded, built.tools.expanded, 0);
  same('Tools background while open (pressed)', board.tools.style['background-color'], built.tools.style['background-color'], 0);
}

const nameOfActive = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return '';
    return el.getAttribute('aria-label') || el.textContent.trim();
  });

// In-app navigation with no reload (a reload would not show a waiting build again until the next check).
const go = (page, target) =>
  page.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, target);

// The first `count` versions of distinct recipes, as their addresses.
const versionPaths = (page, count) =>
  page.evaluate(
    (n) =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('sprinkles');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const all = db.transaction(['versions']).objectStore('versions').getAll();
          all.onsuccess = () => {
            db.close();
            const seen = new Set();
            const paths = [];
            for (const version of all.result) {
              if (seen.has(version.recipeId)) continue;
              seen.add(version.recipeId);
              paths.push(`/notebook/${encodeURIComponent(version.recipeId)}/${encodeURIComponent(version.id)}`);
              if (paths.length === n) break;
            }
            resolve(paths);
          };
        };
      }),
    count,
  );

const waitForItem = (page, timeout = 20000) => page.waitForSelector('.shell__tools > a.sc-status', { timeout });
const resize = async (page, width) => {
  await page.setViewportSize({ width, height: 1024 });
  await sleep(250);
};

async function conformEngine(engine, launcher, launchOptions, distB) {
  const tag = (line) => `${line} (${engine})`;
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  let server = await startServer(`${engine}-tj`, DIST, port, { dev: true });
  const browser = await launcher.launch(launchOptions);
  try {
    const context = await browser.newContext(COARSE);
    const page = await context.newPage();
    check(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), tag('context has a coarse pointer'));

    // 1. A fresh device joins the dev entry at this build's own data version.
    await joinDevice(page, `${base}/`);
    await page.waitForSelector('.shell__tools', { timeout: 20000 });
    await within(30000, page.evaluate(() => navigator.serviceWorker.ready.then(() => true)), 'the worker becoming ready');
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 15000 });
    await page.waitForSelector('.shell__tools', { timeout: 20000 });
    await sleep(800);
    const versionPathsFound = await versionPaths(page, 3);
    check(versionPathsFound.length === 3, tag('the device holds three recipes to Save'), JSON.stringify(versionPathsFound));

    // 2. The central store moves ahead: the same device, a Worker that now answers 426.
    await server.stop();
    server = await startServer(`${engine}-tn`, DIST, port, { dev: true, vars: { DEV_DATA_VERSION: 2 } });
    await page.reload({ waitUntil: 'load' });
    await waitForItem(page);

    const boardPage = await context.newPage();
    await boardPage.goto(BOARD, { waitUntil: 'load' });
    await boardPage.evaluate(() => document.fonts.ready.then(() => true));
    const board = (cell) => boardPage.evaluate(MEASURE, `[data-measure="${cell}"]`);
    const boards = {};
    for (const cell of [...Object.values(CELLS), ...Object.values(OPEN_CELLS)]) {
      boards[cell] = await board(cell);
      if (!boards[cell]) fail(tag(`board cell ${cell} could not be measured`));
    }

    // One state of the bar at every width: held geometry against the board's strip, and the status item's width
    // printed as measured.
    const measureAt = async (phase, phrase, hasUpdate) => {
      for (const width of WIDTHS) {
        await resize(page, width);
        const built = await page.evaluate(MEASURE, 'body');
        const cell = CELLS[width];
        const b = boards[cell];
        const label = `${phase} ${width}`;
        if (!built || !b) {
          fail(tag(`${label} could not be measured (board ${Boolean(b)}, built ${Boolean(built)})`));
          continue;
        }
        report(label, engine, b, built, { hasUpdate, kind: width >= 1100 ? 'three' : 'tools' });
        // The status item's words: the first phrase only from 983 down, the second kept in its name.
        const full = phrase === 'Update needed' ? 'Update needed' : 'Update needed · 3 waiting';
        const wantSeen = width <= 983 ? 'Update needed' : full;
        check(built.status?.seen === wantSeen, tag(`${label} the status item reads "${wantSeen}"`), JSON.stringify(built.status?.seen));
        check(built.status?.textContent === `This device, ${full}`, tag(`${label} its name keeps every phrase: "This device, ${full}"`), JSON.stringify(built.status?.textContent));
        if (width === 983 && phrase !== 'Update needed') {
          const aria = await page.locator('.shell__tools > a.sc-status').ariaSnapshot();
          check(aria.includes(`This device, ${full}`), tag(`${label} the accessibility snapshot names the item with the second phrase`), aria);
        }
        console.log(`MEASURED status-width ${fmt(built.status.box.width)} ${engine} (${label} "${wantSeen}", status x ${fmt(built.status.box.x)}, the room left of it ${fmt(built.status.box.x - (built.lead.x + built.lead.width))}, update ${hasUpdate ? 'offered' : 'not offered'})`);
        if (!hasUpdate) {
          console.log(`MEASURED no-update ${label} (${engine}): status item right edge to the next button ${fmt(built.status.gapToNext)}, Tools x ${fmt(built.tools?.box.x ?? built.search.x)} width ${fmt(built.tools?.box.width ?? built.search.width)}, not drawn on the board`);
        }
      }
    };

    // Phase A: behind, no build, nothing waiting.
    await measureAt('A', 'Update needed', false);

    // 3. Three real Saves (Rename on three recipes), then the count reads "3 waiting".
    await resize(page, 1366);
    for (const [index, versionPath] of versionPathsFound.entries()) {
      await go(page, versionPath);
      await page.waitForSelector('.notebook-recipe__name', { timeout: 20000 });
      await sleep(300);
      await page.getByRole('button', { name: 'Rename', exact: true }).click();
      await page.getByLabel('Recipe name').fill(`${await page.getByLabel('Recipe name').inputValue()}s`);
      await page.getByRole('button', { name: 'Save', exact: true }).click();
      await page.waitForFunction(
        (want) => document.querySelector('.shell__tools > a.sc-status')?.textContent.includes(`${want} waiting`),
        index + 1,
        { timeout: 10000 },
      ).catch(() => {});
    }
    await go(page, '/');
    await sleep(400);
    // Phase B: three waiting, still no build.
    await measureAt('B', 'Update needed · 3 waiting', false);

    // 4. A new build waits: Update stands left of Tools.
    await resize(page, 1366);
    await server.stop();
    server = await startServer(`${engine}-tb`, distB, port, { dev: true, vars: { DEV_DATA_VERSION: 2 } });
    await nudge(page);
    await waitForUpdate(page, 20000);
    await sleep(400);
    // Phase C: three waiting, a build waits.
    await measureAt('C', 'Update needed · 3 waiting', true);

    // ---- the open list, and the walks, with Update beside Tools ----
    for (const width of [1024, 724]) {
      await resize(page, width);
      const label = `open ${width}`;
      const toolsButton = page.locator('.shell__tools .sc-barlist > button');
      await toolsButton.click();
      await sleep(250);
      const built = await page.evaluate(MEASURE, 'body');
      const b = boards[OPEN_CELLS[width]];
      if (!built || !b) fail(tag(`${label} could not be measured`));
      else {
        reportList(label, engine, b, built);
        if (SELFTEST && width === 1024) {
          // The same page, Tools' padding moved 1px: the comparison must say so.
          await page.evaluate(() => {
            const el = document.querySelector('.shell__tools .sc-barlist > button');
            el.style.paddingLeft = `${parseFloat(getComputedStyle(el).paddingLeft) + 1}px`;
          });
          const moved = await page.evaluate(MEASURE, 'body');
          const seen = report(`${label} (moved)`, engine, b, moved, { hasUpdate: true, kind: 'tools' }, { selftest: true });
          check(seen > 0, tag('selftest: a 1px move of Tools\' padding is reported'), 'the comparison did not fail');
          await page.evaluate(() => {
            document.querySelector('.shell__tools .sc-barlist > button').style.paddingLeft = '';
          });
        }
      }
      // Escape closes it and leaves focus on Tools; the second Escape is not swallowed.
      await toolsButton.focus();
      await page.keyboard.press('Escape');
      await sleep(100);
      check(await page.evaluate(() => document.querySelector('.sc-barlist__list') === null), tag(`${label} Escape closes the list`));
      check((await nameOfActive(page)) === 'Tools', tag(`${label} and focus is on Tools`), JSON.stringify(await nameOfActive(page)));
      // A tap outside closes it.
      await toolsButton.click();
      await sleep(150);
      check(await page.evaluate(() => document.querySelector('.sc-barlist__list') !== null), tag(`${label} Tools opens the list again`));
      await page.mouse.click(40, 700);
      await sleep(150);
      check(await page.evaluate(() => document.querySelector('.sc-barlist__list') === null), tag(`${label} a tap outside closes the list`));
    }

    // Tab order at 1024: Places, Sprinkles, the status item, Update, Tools, then the page; open: Tools, Search,
    // Import, Export, then the page.
    await resize(page, 1024);
    await page.evaluate(() => document.querySelector('.shell__menu').focus());
    const closedWalk = [await nameOfActive(page)];
    for (let i = 0; i < 4; i += 1) {
      await page.keyboard.press('Tab');
      closedWalk.push(await nameOfActive(page));
    }
    check(
      closedWalk[0] === 'Places' && closedWalk[1] === 'Sprinkles' && closedWalk[2].startsWith('This device') && closedWalk[3] === 'Update' && closedWalk[4] === 'Tools',
      tag('Tab closed: Places, Sprinkles, the status item, Update, Tools'),
      JSON.stringify(closedWalk),
    );
    await page.keyboard.press('Tab');
    check(await page.evaluate(() => Boolean(document.activeElement?.closest('main'))), tag('and then the page'), JSON.stringify(await nameOfActive(page)));
    await page.evaluate(() => document.querySelector('.sc-barlist > button').focus());
    await page.keyboard.press('Enter');
    await sleep(150);
    const openWalk = [await nameOfActive(page)];
    for (let i = 0; i < 3; i += 1) {
      await page.keyboard.press('Tab');
      openWalk.push(await nameOfActive(page));
    }
    check(JSON.stringify(openWalk) === JSON.stringify(['Tools', 'Search', 'Import', 'Export']), tag('Tab open: Tools, Search, Import, Export'), JSON.stringify(openWalk));
    await page.keyboard.press('Tab');
    check(
      await page.evaluate(() => document.querySelector('.sc-barlist__list') === null && Boolean(document.activeElement?.closest('main'))),
      tag('and then the page, the list closed'),
      JSON.stringify(await nameOfActive(page)),
    );

    // The Places fly-out and the list are never open together.
    await page.evaluate(() => document.querySelector('.sc-barlist > button')?.focus());
    await page.locator('.shell__tools .sc-barlist > button').click();
    await sleep(150);
    check(await page.evaluate(() => document.querySelector('.sc-barlist__list') !== null), tag('the list opens'));
    await page.locator('.shell__menu').click();
    await sleep(250);
    check(
      await page.evaluate(() => document.querySelector('.sc-barlist__list') === null && document.querySelector('.shell__menu').getAttribute('aria-expanded') === 'true'),
      tag('opening the Places fly-out closes the list'),
    );
    await page.locator('.shell__tools .sc-barlist > button').click();
    await sleep(250);
    check(
      await page.evaluate(() => document.querySelector('.sc-barlist__list') !== null && document.querySelector('.shell__menu').getAttribute('aria-expanded') === 'false'),
      tag('opening Tools closes the fly-out'),
    );
    check((await nameOfActive(page)) === 'Tools', tag('and focus is on Tools, not on Places'), JSON.stringify(await nameOfActive(page)));
    await page.keyboard.press('Escape');
    await sleep(150);
    check(
      await page.evaluate(() => document.querySelector('.sc-barlist__list') === null && document.querySelector('.shell__menu').getAttribute('aria-expanded') === 'false'),
      tag('one Escape closes the list alone'),
    );

    // 723: the bar has no tools. Moved on purpose by plan 17-10 (checked by plan 17-15): from Phase 17 the status item stands alone
    // in the header's tools under 724 (sync-state-under-724.html), with none of Tools, Search, Import, Export or Update.
    await resize(page, 723);
    check(
      await page.evaluate(() => {
        const tools = document.querySelector('.shell__tools');
        const shown = [...tools.children].filter((el) => el.tagName !== 'INPUT');
        return (
          shown.length === 1 &&
          shown[0].matches('a.sc-status') &&
          document.querySelector('.shell__head .sc-barlist') === null &&
          tools.querySelector('button, a:not(.sc-status)') === null &&
          tools.querySelector('input[type="file"]') !== null
        );
      }),
      tag('at 723 the status item stands alone in the bar: none of Tools, Search, Import or Export'),
    );

    await boardPage.close();
    await context.close();
  } catch (error) {
    fail(tag(`conform threw: ${error.stack ?? error.message}`));
  } finally {
    await browser.close().catch(() => {});
    if (server) await server.stop().catch((error) => fail(tag(error.message)));
  }
}

try {
  const distB = makeBuildB('tools');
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
