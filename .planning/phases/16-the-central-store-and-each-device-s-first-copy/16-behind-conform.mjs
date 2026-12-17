// 16-11 Task 3: the side-by-side check of Update needed against sketch 021's update-needed.html (round 4
// Part A, the board Mark looked at; 16-CONTEXT D-08). The board, markup and CSS included, is the acceptance
// target: conformance is the built bar and page measured next to the board in the same engine, never prose
// or a test count. It runs in Playwright WebKit and then in Chrome (playwright-core's chromium with
// `channel: 'chrome'`) at 1366 by 1024 with a coarse pointer.
//
// Playwright is not the iPad and not the Mac's Safari: every result here is device-unverified.
//
// How a behind device is made, with the real Worker and a local D1 (HARD LIMITS: nothing remote):
//  1. a switch-on build (SPRINKLES_CENTRAL=on) is served by the dev entry (plan 16-18, startServer's dev
//     option) at this build's own data version, and a fresh device joins it (joinDevice: Ready, Start);
//  2. the dev entry is restarted at the same port with DEV_DATA_VERSION 2, so the Worker now holds a newer
//     data version than this build and answers /api/state 426; the device keeps its origin and its copy;
//  3. reopened, the device is behind, with no new build waiting (the board's "before the new build has
//     arrived", behind3);
//  4. the dev entry is restarted once more on build B (the walk's makeBuildB), so a new build waits and
//     Update shows (behind1, behind2).
//
// Held, per engine, each to the board's cell:
//  - behind1: the bar on a recipe page with Update: the status item's box, mark, words and place, Update's
//    box, the gap between them (the bar's 20), and Search, Import and Export;
//  - behind2: the This device page with a build waiting: the title, the State block, its mark, lead, detail
//    and Update, and the bar on that page (the item current);
//  - behind3: the page and the bar with no build waiting: no Update, the other detail, no button;
//  - saveA1 and saveA2: the bar before and after one real Save (Rename on the recipe page), "Update needed"
//    and "Update needed · 1 waiting".
//  And in the app only: the Tab order from the wordmark (the status item, then Update, then Search), the
//  title taking focus on arrival, the item's aria-current, the region's one line.
//
// The board's purple `lb-new` frame is a note, not the app: it is taken off before anything is measured.
//
// Usage from the repo root (PROBE_DIST a scratch build made with SPRINKLES_CENTRAL=on, never app/dist; the
// walk's folder is os.tmpdir()/sprinkles-15, so set TMPDIR to a folder of your own):
//   PROBE_DIST=<scratch build> WRANGLER=<wrangler 4.169.0> node .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-behind-conform.mjs [--selftest]
//
// --selftest moves the status item's padding by 1px in the built page and requires the comparison to FAIL
// (lines printed with a "selftest expected FAIL" prefix are not counted). The last line is
// `CONFORM PASS <n> checks`, else `CONFORM FAIL`.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import { check, fail, freePort, makeBuildB, nudge, pass, sleep, startServer, tally, waitForUpdate, within, DIST } from '../15-sprinkles-opens-with-no-connection/15-offline-walk.mjs';
import { joinDevice } from './16-api-fake.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const BOARD = pathToFileURL(path.join(REPO_ROOT, '.planning/sketches/021-sync-in-the-bar/update-needed.html')).href;
const SELFTEST = process.argv.slice(2).includes('--selftest');

const BOX_TOLERANCE = 0.5;
const LENGTH_TOLERANCE = 0.01;
const COARSE = { viewport: { width: 1366, height: 1024 }, hasTouch: true, deviceScaleFactor: 1 };

const DETAIL_WITH_BUILD = 'This device has an older Sprinkles. Changes are saved here and send after you update. You can still read and export.';
const DETAIL_WITHOUT_BUILD = 'This device has an older Sprinkles. Update shows in the bar when it is ready. You can still read and export.';

// ---- in the page: one measuring function for the board and the app alike (self-contained) ----
// `rootSelector` is the board window's [data-measure] element, or 'body' in the app. Everything is read
// relative to the bar's box (the bar) or the main element's (the page), so the board's own frame is not in
// the numbers.
const MEASURE = (rootSelector) => {
  const root = document.querySelector(rootSelector);
  const head = root?.querySelector('.shell__head');
  const tools = head?.querySelector('.shell__tools');
  if (!tools) return null;
  const style = (el, props) => {
    const cs = getComputedStyle(el);
    const out = {};
    for (const prop of props) out[prop] = cs.getPropertyValue(prop);
    return out;
  };
  const headBox = head.getBoundingClientRect();
  const relTo = (origin) => (el) => {
    const box = el.getBoundingClientRect();
    return { x: box.left - origin.left, y: box.top - origin.top, width: box.width, height: box.height };
  };
  const relHead = relTo(headBox);
  const UNION = (el, skip) => {
    // The box of the words the eye reads: every text node under `el` but the hidden name's.
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (skip && node.parentElement.closest(skip)) continue;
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
  const BOX_STYLE = [
    'display', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top', 'margin-bottom',
    'column-gap', 'min-height', 'font-family', 'font-size', 'font-weight', 'line-height', 'color',
    'background-color', 'border-top-left-radius', 'border-top-width', 'border-top-style', 'border-top-color',
    'text-decoration-line', 'cursor',
  ];
  const item = tools.querySelector(':scope > a.sc-status');
  const update = tools.querySelector(':scope > button.sc-barbtn');
  const search = tools.querySelector(':scope > a.shell__place');
  const [importButton, exportButton] = [...tools.querySelectorAll(':scope > button.shell__place')];
  const out = {
    // The words the eye reads: the item's hidden name ("This device, ") is left out of the order's text.
    order: [...tools.children]
      .filter((el) => el.tagName !== 'INPUT')
      .map((el) => {
        const clone = el.cloneNode(true);
        clone.querySelector('.sc-status__name')?.remove();
        return clone.textContent.trim();
      }),
    head: { width: headBox.width, height: headBox.height },
    search: search ? { box: relHead(search) } : null,
    import: importButton ? { box: relHead(importButton) } : null,
    export: exportButton ? { box: relHead(exportButton) } : null,
    update: null,
    item: null,
    page: null,
  };
  if (update) {
    const box = update.getBoundingClientRect();
    out.update = { box: relHead(update), style: style(update, BOX_STYLE), text: update.textContent.trim() };
    out.update.gapToNext = (search ? search.getBoundingClientRect().left : box.right) - box.right;
  }
  if (item) {
    const box = item.getBoundingClientRect();
    const svg = item.querySelector('svg');
    const sbox = svg.getBoundingClientRect();
    const words = UNION(item, '.sc-status__name');
    out.item = {
      // The words the eye reads: the hidden name is left out, the second phrase (drawn from 984 up) stays.
      text: (() => {
        const clone = item.cloneNode(true);
        clone.querySelector('.sc-status__name')?.remove();
        return clone.textContent.trim();
      })(),
      box: relHead(item),
      style: style(item, [...BOX_STYLE, 'outline-style', 'outline-width']),
      current: item.getAttribute('aria-current'),
      status: item.getAttribute('data-status'),
      mark: { x: sbox.left - box.left, y: sbox.top - box.top, width: sbox.width, height: sbox.height, stroke: style(svg, ['color', 'stroke-width']) },
      words: { x: words.left - box.left, y: words.top - box.top, width: words.right - words.left, height: words.bottom - words.top },
      gapToUpdate: update ? update.getBoundingClientRect().left - box.right : null,
    };
  }
  const main = root.querySelector('main.shell__main');
  const read = main?.querySelector('.sc-read');
  if (read) {
    const mainBox = main.getBoundingClientRect();
    const relMain = relTo(mainBox);
    const page = { main: { width: mainBox.width }, read: { box: relMain(read), undated: read.classList.contains('sc-read--undated') } };
    const title = read.querySelector('.sc-h1');
    page.title = { text: title.textContent, box: relMain(title), style: style(title, [...BOX_STYLE, 'outline-style', 'outline-width', 'outline-offset', 'letter-spacing']) };
    const state = read.querySelector('.sc-state');
    if (state) {
      const mark = state.querySelector(':scope > svg');
      const words = state.querySelector('.sc-state__words');
      const lead = state.querySelector('.sc-lead');
      const body = state.querySelector('.sc-body');
      const button = state.querySelector(':scope > button');
      page.state = { box: relMain(state), style: style(state, ['display', 'column-gap', 'padding-top', 'padding-left', 'margin-top', 'border-top-width', 'align-items']) };
      page.mark = { box: relMain(mark), stroke: style(mark, ['color', 'stroke-width']) };
      page.words = { box: relMain(words) };
      page.lead = { text: lead.textContent, box: relMain(lead), style: style(lead, BOX_STYLE) };
      page.body = { text: body.textContent, box: relMain(body), style: style(body, BOX_STYLE) };
      page.button = button ? { text: button.textContent.trim(), box: relMain(button), style: style(button, BOX_STYLE) } : null;
    }
    out.page = page;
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

// Every property the cell is held to, as [name, board value, built value, tolerance] lines.
function lines(board, built) {
  const out = [];
  const add = (name, b, a, tolerance = LENGTH_TOLERANCE) => out.push([name, b, a, tolerance]);
  const boxes = (name, b, a) => {
    if (!b || !a) return add(`${name} present`, Boolean(b), Boolean(a));
    for (const key of ['x', 'y', 'width', 'height']) add(`${name} box ${key}`, b[key], a[key], BOX_TOLERANCE);
  };
  const styles = (name, b, a, skip = () => false) => {
    for (const prop of Object.keys(b)) if (!skip(prop)) add(`${name} ${prop}`, b[prop], a[prop]);
  };
  add('bar tools in order', board.order.join(' | '), built.order.join(' | '));
  add('bar height', board.head.height, built.head.height, BOX_TOLERANCE);
  for (const element of ['search', 'import', 'export']) boxes(element, board[element]?.box, built[element]?.box);
  if (board.update || built.update) {
    boxes('update', board.update?.box, built.update?.box);
    if (board.update && built.update) {
      add('update words', board.update.text, built.update.text);
      styles('update', board.update.style, built.update.style);
      add('update gap to Search', board.update.gapToNext, built.update.gapToNext, BOX_TOLERANCE);
    }
  }
  if (board.item || built.item) {
    if (!board.item || !built.item) add('status item present', Boolean(board.item), Boolean(built.item));
    else {
      add('status item words', board.item.text, built.item.text);
      add('status item data-status', board.item.status, built.item.status);
      add('status item aria-current', board.item.current, built.item.current);
      boxes('status item', board.item.box, built.item.box);
      styles('status item', board.item.style, built.item.style);
      for (const key of ['x', 'y', 'width', 'height']) add(`status item mark ${key}`, board.item.mark[key], built.item.mark[key], BOX_TOLERANCE);
      add('status item mark colour', board.item.mark.stroke.color, built.item.mark.stroke.color);
      add('status item mark stroke width', board.item.mark.stroke['stroke-width'], built.item.mark.stroke['stroke-width']);
      for (const key of ['x', 'y', 'width', 'height']) add(`status item words ${key}`, board.item.words[key], built.item.words[key], BOX_TOLERANCE);
      if (board.item.gapToUpdate !== null || built.item.gapToUpdate !== null) add('status item gap to Update (the bar\'s 20)', board.item.gapToUpdate, built.item.gapToUpdate, BOX_TOLERANCE);
    }
  }
  if (board.page || built.page) {
    if (!board.page || !built.page) add('page present', Boolean(board.page), Boolean(built.page));
    else {
      const b = board.page;
      const a = built.page;
      add('page width', b.main.width, a.main.width, BOX_TOLERANCE);
      add('page has no date line', b.read.undated, a.read.undated);
      boxes('page column', b.read.box, a.read.box);
      add('page title words', b.title.text, a.title.text);
      boxes('page title', b.title.box, a.title.box);
      styles('page title', b.title.style, a.title.style);
      add('state block present', Boolean(b.state), Boolean(a.state));
      if (b.state && a.state) {
        boxes('state block', b.state.box, a.state.box);
        styles('state block', b.state.style, a.state.style);
        boxes('state mark', b.mark.box, a.mark.box);
        add('state mark colour', b.mark.stroke.color, a.mark.stroke.color);
        add('state mark stroke width', b.mark.stroke['stroke-width'], a.mark.stroke['stroke-width']);
        boxes('state words', b.words.box, a.words.box);
        add('state lead words', b.lead.text, a.lead.text);
        boxes('state lead', b.lead.box, a.lead.box);
        styles('state lead', b.lead.style, a.lead.style);
        add('state detail words', b.body.text, a.body.text);
        boxes('state detail', b.body.box, a.body.box);
        styles('state detail', b.body.style, a.body.style);
        add('state button present', Boolean(b.button), Boolean(a.button));
        if (b.button && a.button) {
          add('state button words', b.button.text, a.button.text);
          boxes('state button', b.button.box, a.button.box);
          styles('state button', b.button.style, a.button.style);
        }
      }
    }
  }
  return out;
}

// Prints PASS or FAIL for each line; with `selftest` the failing lines carry the prefix and are not counted.
function report(label, engine, board, built, { selftest = false } = {}) {
  let failures = 0;
  for (const [name, boardValue, builtValue, tolerance] of lines(board, built)) {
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

const firstVersionPath = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('sprinkles');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const all = db.transaction(['versions']).objectStore('versions').getAll();
          all.onsuccess = () => {
            db.close();
            const version = all.result[0];
            resolve(`/notebook/${encodeURIComponent(version.recipeId)}/${encodeURIComponent(version.id)}`);
          };
        };
      }),
  );

const region = (page) => page.evaluate(() => document.querySelector('.shell > p.visually-hidden[role="status"]')?.textContent ?? null);
const waitForItem = (page, timeout = 20000) => page.waitForSelector('.shell__tools > a.sc-status', { timeout });

async function conformEngine(engine, launcher, launchOptions, distB) {
  const tag = (line) => `${line} (${engine})`;
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  let server = await startServer(`${engine}-bj`, DIST, port, { dev: true });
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
    // Moved on purpose by plan 17-10 (checked by plan 17-15): from Phase 17 a joined device at the central version shows
    // the status item first in the tools, reading "Up to date", where Phase 16 showed none.
    check(
      await page.evaluate(() => {
        const first = document.querySelector('.shell__tools')?.firstElementChild;
        if (!first || !first.matches('a.sc-status')) return false;
        const clone = first.cloneNode(true);
        clone.querySelector('.sc-status__name')?.remove();
        return clone.textContent.trim() === 'Up to date';
      }),
      tag('a joined device at the central version shows the status item first in the tools, reading "Up to date"'),
    );
    check((await region(page)) === '', tag('and its polite region is empty'));
    const versionPath = await firstVersionPath(page);

    // 2. The central store moves ahead: the same device, the same origin, a Worker that now answers 426.
    await server.stop();
    server = await startServer(`${engine}-bn`, DIST, port, { dev: true, vars: { DEV_DATA_VERSION: 2 } });
    await page.reload({ waitUntil: 'load' });
    await waitForItem(page);
    check(await page.evaluate(() => document.querySelector('.shell__tools > button.sc-barbtn') === null), tag('behind with no build waiting: no Update in the bar'));

    const boardPage = await context.newPage();
    await boardPage.goto(BOARD, { waitUntil: 'load' });
    await boardPage.evaluate(() => document.fonts.ready.then(() => true));
    await boardPage.evaluate(() => {
      for (const el of document.querySelectorAll('.lb-new')) el.classList.remove('lb-new');
    });
    const board = (cell) => boardPage.evaluate(MEASURE, `[data-measure="${cell}"]`);

    // 3. This device, no build waiting (behind3).
    await go(page, '/this-device');
    await page.waitForSelector('.sc-state', { timeout: 10000 });
    await sleep(400);
    check((await nameOfActive(page)) === 'This device', tag('arriving at /this-device focuses the title'), `got ${JSON.stringify(await nameOfActive(page))}`);
    check((await page.evaluate(() => document.querySelector('.shell__tools > a.sc-status').getAttribute('aria-current'))) === 'page', tag('the item is current on its own page'));
    check((await region(page)) === 'Update needed.', tag('the polite region holds the one line, "Update needed."'), `got ${JSON.stringify(await region(page))}`);
    const detail3 = await page.evaluate(() => document.querySelector('.sc-state .sc-body').textContent);
    check(detail3 === DETAIL_WITHOUT_BUILD, tag('the detail with no build waiting is the board\'s'), detail3);
    check(await page.evaluate(() => document.querySelector('.sc-state button') === null), tag('and there is no button'));
    // The board's behind3 draws the title at rest (its focus is behind2's), so focus is taken off before it is read.
    await page.evaluate(() => document.activeElement?.blur?.());
    const built3 = await page.evaluate(MEASURE, 'body');
    const board3 = await board('behind3');
    if (!board3 || !built3) fail(tag(`behind3 could not be measured (board ${Boolean(board3)}, built ${Boolean(built3)})`));
    else report('behind3', engine, board3, built3);

    // Tab from the wordmark: the status item, then Search (no Update is waiting).
    await page.evaluate(() => document.querySelector('.shell__brand a').focus());
    const walk3 = [];
    for (let i = 0; i < 2; i += 1) {
      await page.keyboard.press('Tab');
      walk3.push(await nameOfActive(page));
    }
    check(walk3[0].startsWith('This device') && walk3[0].includes('Update needed') && walk3[1] === 'Search', tag('Tab from the wordmark: the status item, then Search'), JSON.stringify(walk3));

    // 4. A new build waits (behind1, behind2).
    await server.stop();
    server = await startServer(`${engine}-bb`, distB, port, { dev: true, vars: { DEV_DATA_VERSION: 2 } });
    await nudge(page);
    await waitForUpdate(page, 20000);
    await sleep(400);
    check((await region(page)) === 'Update needed. Update ready.', tag('with a build waiting the region reads "Update needed. Update ready."'), `got ${JSON.stringify(await region(page))}`);
    const detail2 = await page.evaluate(() => document.querySelector('.sc-state .sc-body').textContent);
    check(detail2 === DETAIL_WITH_BUILD, tag('the detail with a build waiting is the board\'s'), detail2);
    // The board's behind2 draws the title with focus ("the title has focus on arrival"): the Tab walk above
    // moved it, so it is given back before the page is read.
    await page.evaluate(() => document.querySelector('h1.sc-h1').focus());
    const built2 = await page.evaluate(MEASURE, 'body');
    const board2 = await board('behind2');
    if (!board2 || !built2) fail(tag(`behind2 could not be measured (board ${Boolean(board2)}, built ${Boolean(built2)})`));
    else {
      report('behind2', engine, board2, built2);
      if (SELFTEST) {
        // The same page, the item's padding moved 1px: the comparison must say so.
        await page.evaluate(() => {
          const item = document.querySelector('.shell__tools > a.sc-status');
          item.style.paddingLeft = `${parseFloat(getComputedStyle(item).paddingLeft) + 1}px`;
        });
        const moved = await page.evaluate(MEASURE, 'body');
        const seen = report('behind2', engine, board2, moved, { selftest: true });
        check(seen > 0, tag('selftest: a 1px move of the item\'s padding is reported'), 'the comparison did not fail');
        await page.evaluate(() => {
          document.querySelector('.shell__tools > a.sc-status').style.paddingLeft = '';
        });
      }
    }

    // Tab from the wordmark: the status item, then Update, then Search.
    await page.evaluate(() => document.querySelector('.shell__brand a').focus());
    const walk = [];
    for (let i = 0; i < 3; i += 1) {
      await page.keyboard.press('Tab');
      walk.push(await nameOfActive(page));
    }
    check(walk[0].startsWith('This device') && walk[1] === 'Update' && walk[2] === 'Search', tag('Tab from the wordmark: the status item, then Update, then Search'), JSON.stringify(walk));

    // The recipe page's bar, before and after one Save (behind1, saveA1, saveA2).
    await go(page, versionPath);
    await page.waitForSelector('.notebook-recipe__name', { timeout: 20000 });
    await sleep(400);
    check(await page.evaluate(() => !document.querySelector('.shell__tools > a.sc-status').hasAttribute('aria-current')), tag('the item is not current on a recipe page'));
    const built1 = await page.evaluate(MEASURE, 'body');
    for (const cell of ['behind1', 'saveA1']) {
      const b = await board(cell);
      if (!b || !built1) fail(tag(`${cell} could not be measured (board ${Boolean(b)}, built ${Boolean(built1)})`));
      else report(cell, engine, b, built1);
    }
    const itemText = (p) => p.evaluate(() => {
      const clone = document.querySelector('.shell__tools > a.sc-status').cloneNode(true);
      clone.querySelector('.sc-status__name')?.remove();
      return clone.textContent.trim();
    });
    check((await itemText(page)) === 'Update needed', tag('before a Save the item reads "Update needed"'));
    // One real Save: Rename, a letter on the name, Save.
    await page.getByRole('button', { name: 'Rename', exact: true }).click();
    await page.getByLabel('Recipe name').fill(`${await page.getByLabel('Recipe name').inputValue()}s`);
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForFunction(
      () => document.querySelector('.shell__tools > a.sc-status')?.textContent.includes('1 waiting'),
      null,
      { timeout: 10000 },
    ).catch(() => {});
    check((await itemText(page)) === 'Update needed · 1 waiting', tag('after one Save the item reads "Update needed · 1 waiting"'), JSON.stringify(await itemText(page)));
    check((await page.evaluate(() => document.querySelector('.shell__tools > a.sc-status').textContent)) === 'This device, Update needed · 1 waiting', tag('and its name begins "This device, "'));
    await sleep(300);
    const builtSave = await page.evaluate(MEASURE, 'body');
    const boardSave = await board('saveA2');
    if (!boardSave || !builtSave) fail(tag(`saveA2 could not be measured (board ${Boolean(boardSave)}, built ${Boolean(builtSave)})`));
    else report('saveA2', engine, boardSave, builtSave);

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
  const distB = makeBuildB('behind');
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
