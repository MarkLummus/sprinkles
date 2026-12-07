// 15-07 Task 3: the side-by-side check of the bar with Update against sketch 020's board (update-offer.html,
// approved by Mark 2026-12-05; 15-CONTEXT D-15). The board, markup and CSS included, is the acceptance
// target; conformance is the built bar and the board measured side by side in the same engine, never prose
// or a test count. It runs in Playwright WebKit and then in Chrome (playwright-core's chromium with
// `channel: 'chrome'`, the installed Google Chrome, as .planning/canvas-generators/empty-probe.mjs does,
// because the Playwright cache holds WebKit only) at 1366 by 1024.
//
// Playwright is not the iPad and not the Mac's Safari: every result here is device-unverified. The device
// rows are plan 15-10's.
//
// What it checks, per engine:
//  - With a coarse pointer: Update in the built bar against the Update drawn on the board's Home bar (box
//    width and height, padding, the gap between icon and words, the icon box, font family, size, weight and
//    colour, the background at rest, the corner radius, the gap to Search), and the boxes of Search, Import
//    and Export. `PASS offer <property>` or `FAIL offer <property> built <v> board <v>`.
//  - The Tab order from the page's first Tab stop: Places, Sprinkles, Update, Search, Import, Export.
//  - With a fine pointer: hover on Search, Import and Export gives --app-surface-subtle; pressed gives
//    --app-surface-pressed (the mouse is moved away before it is released, so nothing is activated).
//  - Print: on a seeded version's print route under print media no Update is displayed.
//  - Below 724 (700 wide): no Update, and the polite region is still in the page, empty; widened to 1366 the
//    same element holds "Update ready.".
//
// The board's purple `lb-new` frame is a note, not the app: it is taken off the board's Update before it is
// measured (it also changes the board's corner radius).
//
// Usage from the repo root (PROBE_DIST a scratch build, never app/dist):
//   PROBE_DIST=<scratch build> WRANGLER=<wrangler 4.169.0> node .planning/phases/15-sprinkles-opens-with-no-connection/15-offer-conform.mjs [--selftest]
//
// --selftest moves Update's padding by 1px in the built page and requires the comparison to FAIL; those
// lines print with a "selftest expected FAIL" prefix and are not counted. The last line is
// `CONFORM PASS <n> elements`, else `CONFORM FAIL <m> lines`.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import { announcement, check, fail, freePort, hasUpdate, makeBuildB, nudge, openControlled, pass, sleep, startServer, tally, waitForUpdate, DIST } from './15-offline-walk.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const BOARD = pathToFileURL(path.join(REPO_ROOT, '.planning/sketches/020-offline-shell/update-offer.html')).href;
const SELFTEST = process.argv.slice(2).includes('--selftest');

const BOX_TOLERANCE = 0.5;
const LENGTH_TOLERANCE = 0.01;
const COARSE = { hasTouch: true, deviceScaleFactor: 1 };


// ---- in the page: one measuring function for the board and the app alike (self-contained) ----
const MEASURE_BAR = (rootSelector) => {
  const root = document.querySelector(rootSelector);
  const head = root?.querySelector('.shell__head');
  const tools = head?.querySelector('.shell__tools');
  if (!tools) return null;
  const headBox = head.getBoundingClientRect();
  const rel = (el) => {
    const box = el.getBoundingClientRect();
    return { x: box.left - headBox.left, y: box.top - headBox.top, width: box.width, height: box.height };
  };
  const style = (el, props) => {
    const cs = getComputedStyle(el);
    const out = {};
    for (const prop of props) out[prop] = cs.getPropertyValue(prop);
    return out;
  };
  const update = tools.querySelector('.sc-barbtn');
  const search = tools.querySelector('a.shell__place');
  const [importButton, exportButton] = [...tools.querySelectorAll('button.shell__place')];
  if (!update || !search || !importButton || !exportButton) return null;
  const icon = update.querySelector('svg');
  const textNode = [...update.childNodes].find((n) => n.nodeType === 3);
  const range = document.createRange();
  range.selectNodeContents(textNode);
  const textBox = range.getBoundingClientRect();
  const iconBox = icon.getBoundingClientRect();
  const updateBox = update.getBoundingClientRect();
  const searchBox = search.getBoundingClientRect();
  return {
    update: {
      text: update.textContent.trim(),
      box: rel(update),
      style: style(update, [
        'display', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top', 'margin-right',
        'margin-bottom', 'margin-left', 'column-gap', 'min-height', 'font-family', 'font-size', 'font-weight',
        'line-height', 'color', 'background-color', 'border-top-left-radius', 'border-top-width', 'cursor',
      ]),
      icon: { width: iconBox.width, height: iconBox.height, x: iconBox.left - updateBox.left, y: iconBox.top - updateBox.top, stroke: style(icon, ['color', 'stroke-width']) },
      gapIconToWords: textBox.left - iconBox.right,
      gapToSearch: searchBox.left - updateBox.right,
    },
    search: { box: rel(search) },
    import: { box: rel(importButton) },
    export: { box: rel(exportButton) },
  };
};

const px = (value) => (/^-?\d+(\.\d+)?px$/.test(String(value)) ? parseFloat(value) : null);
const sameLength = (a, b, tolerance) => {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= tolerance;
  const pa = px(a);
  const pb = px(b);
  return pa !== null && pb !== null && Math.abs(pa - pb) <= tolerance;
};

// Every property the bar is held to, as [name, board value, built value, tolerance] lines.
function barLines(board, built) {
  const lines = [];
  const add = (name, boardValue, builtValue, tolerance = LENGTH_TOLERANCE) => lines.push([name, boardValue, builtValue, tolerance]);
  add('update words', board.update.text, built.update.text);
  for (const key of ['x', 'y', 'width', 'height']) add(`update box ${key}`, board.update.box[key], built.update.box[key], BOX_TOLERANCE);
  for (const prop of Object.keys(board.update.style)) add(`update ${prop}`, board.update.style[prop], built.update.style[prop]);
  add('update icon width', board.update.icon.width, built.update.icon.width, BOX_TOLERANCE);
  add('update icon height', board.update.icon.height, built.update.icon.height, BOX_TOLERANCE);
  add('update icon x in the button', board.update.icon.x, built.update.icon.x, BOX_TOLERANCE);
  add('update icon y in the button', board.update.icon.y, built.update.icon.y, BOX_TOLERANCE);
  add('update icon colour', board.update.icon.stroke.color, built.update.icon.stroke.color);
  add('update icon stroke width', board.update.icon.stroke['stroke-width'], built.update.icon.stroke['stroke-width']);
  add('update gap between icon and words', board.update.gapIconToWords, built.update.gapIconToWords, BOX_TOLERANCE);
  add('update gap to Search', board.update.gapToSearch, built.update.gapToSearch, BOX_TOLERANCE);
  for (const element of ['search', 'import', 'export']) {
    for (const key of ['x', 'y', 'width', 'height']) add(`${element} box ${key}`, board[element].box[key], built[element].box[key], BOX_TOLERANCE);
  }
  return lines;
}

const fmt = (value) => (typeof value === 'number' ? Number(value.toFixed(2)) : value);

// Prints PASS or FAIL for each line; with `selftest` the failing lines carry the prefix and are not counted.
function report(engine, board, built, { selftest = false } = {}) {
  let failures = 0;
  for (const [name, boardValue, builtValue, tolerance] of barLines(board, built)) {
    const same = typeof boardValue === 'string' && typeof builtValue === 'string' && px(boardValue) === null ? boardValue === builtValue : sameLength(boardValue, builtValue, tolerance);
    if (same) {
      if (!selftest) pass(`offer ${name} (${engine})`);
    } else if (selftest) {
      failures += 1;
      console.log(`selftest expected FAIL offer ${name} (${engine}) built ${fmt(builtValue)} board ${fmt(boardValue)}`);
    } else {
      fail(`offer ${name} (${engine}) built ${fmt(builtValue)} board ${fmt(boardValue)}`);
    }
  }
  return failures;
}

// A design token read the way a rule reads it: through an element's background, so it comes back in the
// same form (rgb) as a computed background-color.
const resolveToken = (page, token) =>
  page.evaluate((name) => {
    const probe = document.createElement('div');
    probe.style.background = `var(${name})`;
    document.body.appendChild(probe);
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
  }, token);

const nameOfActive = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return '';
    return el.getAttribute('aria-label') || el.textContent.trim();
  });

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
            resolve(`/notebook/${encodeURIComponent(version.recipeId)}/${encodeURIComponent(version.id)}/print`);
          };
        };
      }),
  );

async function conformEngine(engine, launcher, launchOptions, distB) {
  const tag = (line) => `${line} (${engine})`;
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  let server = await startServer(`${engine}-ca`, DIST, port);
  const browser = await launcher.launch(launchOptions);
  try {
    // Two contexts on build A: a coarse pointer (the board's, and the Tab order, print and the width),
    // and a fine one (hover and pressed). Then the server is swapped to build B and both find it.
    const coarse = await openControlled(browser, base, COARSE);
    const fine = await openControlled(browser, base, { hasTouch: false });
    await server.stop();
    server = await startServer(`${engine}-cb`, distB, port);
    for (const { page } of [coarse, fine]) {
      await nudge(page);
      await waitForUpdate(page);
    }
    await coarse.page.waitForTimeout(400);

    check(await coarse.page.evaluate(() => matchMedia('(pointer: coarse)').matches), tag('context has a coarse pointer'));
    check(await fine.page.evaluate(() => matchMedia('(hover: hover)').matches && matchMedia('(pointer: fine)').matches), tag('context has a fine pointer that hovers'));

    // ---- the bar, side by side with the board ----
    const boardPage = await coarse.context.newPage();
    await boardPage.goto(BOARD, { waitUntil: 'load' });
    await boardPage.evaluate(() => document.fonts.ready.then(() => true));
    await boardPage.evaluate(() => {
      for (const el of document.querySelectorAll('.lb-new')) el.classList.remove('lb-new');
    });
    const board = await boardPage.evaluate(MEASURE_BAR, '[data-measure="home"]');
    const built = await coarse.page.evaluate(MEASURE_BAR, 'body');
    if (!board || !built) {
      fail(tag(`offer: the bar could not be measured (board ${Boolean(board)}, built ${Boolean(built)})`));
    } else {
      report(engine, board, built);

      // ---- the Tab order ----
      await coarse.page.evaluate(() => {
        document.activeElement?.blur?.();
        window.scrollTo(0, 0);
      });
      const names = [];
      for (let i = 0; i < 8 && names[names.length - 1] !== 'Export'; i += 1) {
        await coarse.page.keyboard.press('Tab');
        names.push(await nameOfActive(coarse.page));
      }
      const want = ['Places', 'Sprinkles', 'Update', 'Search', 'Import', 'Export'];
      check(JSON.stringify(names.slice(0, 6)) === JSON.stringify(want), tag('tab order is Places, Sprinkles, Update, Search, Import, Export'), `got ${JSON.stringify(names)}`);

      if (SELFTEST) {
        // The same page, Update's padding moved 1px: the comparison must say so.
        await coarse.page.evaluate(() => {
          const update = document.querySelector('.shell__tools > .sc-barbtn');
          update.style.paddingLeft = `${parseFloat(getComputedStyle(update).paddingLeft) + 1}px`;
        });
        const moved = await coarse.page.evaluate(MEASURE_BAR, 'body');
        const seen = report(engine, board, moved, { selftest: true });
        check(seen > 0, tag('selftest: a 1px move of Update\'s padding is reported'), 'the comparison did not fail');
        await coarse.page.evaluate(() => {
          document.querySelector('.shell__tools > .sc-barbtn').style.paddingLeft = '';
        });
      }
    }
    await boardPage.close();

    // ---- hover and pressed on Search, Import and Export (decision 15), fine pointer ----
    const subtle = await resolveToken(fine.page, '--app-surface-subtle');
    const pressed = await resolveToken(fine.page, '--app-surface-pressed');
    const background = (selector) => fine.page.evaluate((s) => getComputedStyle(document.querySelector(s)).backgroundColor, selector);
    const tools = [
      ['Search', '.shell__tools > a.shell__place'],
      ['Import', '.shell__tools > button.shell__place:nth-of-type(2)'],
      ['Export', '.shell__tools > button.shell__place:nth-of-type(3)'],
    ];
    for (const [name, selector] of tools) {
      await fine.page.mouse.move(5, 500);
      await fine.page.hover(selector);
      await fine.page.waitForTimeout(250);
      const hovered = await background(selector);
      check(hovered === subtle, tag(`hover ${name} is --app-surface-subtle`), `got ${hovered}, want ${subtle}`);
      await fine.page.mouse.down();
      await fine.page.waitForTimeout(250);
      const held = await background(selector);
      check(held === pressed, tag(`pressed ${name} is --app-surface-pressed`), `got ${held}, want ${pressed}`);
      // Away from the control before the button comes up, so nothing is activated.
      await fine.page.mouse.move(5, 500);
      await fine.page.mouse.up();
      await fine.page.waitForTimeout(150);
    }

    // ---- below 724: no Update, the region still in the page; wide again, the same element says it ----
    const page = coarse.page;
    await page.evaluate(() => {
      document.querySelector('.shell > p.visually-hidden[role="status"]').dataset.walkMark = 'same';
    });
    await page.setViewportSize({ width: 700, height: 1024 });
    await page.waitForTimeout(500);
    check(!(await hasUpdate(page)), tag('below 724: no Update'));
    check(await page.evaluate(() => !document.body.textContent.includes('Update')), tag('below 724: the word Update is nowhere on the page'));
    check((await announcement(page)) === '', tag('below 724: the polite region is in the page and empty'), `got ${JSON.stringify(await announcement(page))}`);
    await page.setViewportSize({ width: 1366, height: 1024 });
    await page.waitForTimeout(500);
    const sameRegion = await page.evaluate(() => {
      const el = document.querySelector('.shell > p.visually-hidden[role="status"]');
      return { same: el?.dataset.walkMark === 'same', text: el?.textContent };
    });
    check(sameRegion.same && sameRegion.text === 'Update ready.', tag('widened to 1366: the same region says "Update ready."'), JSON.stringify(sameRegion));
    check(await hasUpdate(page), tag('widened to 1366: Update is back'));

    // ---- print: Update never prints ----
    const printPath = await firstVersionPath(page);
    await page.goto(base + printPath, { waitUntil: 'load', timeout: 20000 });
    await page.waitForSelector('.print-route', { state: 'attached', timeout: 20000 });
    await page.waitForSelector('.shell__tools', { timeout: 10000 });
    try {
      await waitForUpdate(page, 5000);
    } catch {
      await nudge(page);
      await waitForUpdate(page, 10000);
    }
    check(await page.evaluate(() => document.querySelector('.shell__tools > .sc-barbtn').getClientRects().length > 0), tag('print route on screen: Update is displayed (the check is not vacuous)'));
    await page.emulateMedia({ media: 'print' });
    await page.waitForTimeout(200);
    check(await page.evaluate(() => document.querySelector('.shell__tools > .sc-barbtn').getClientRects().length === 0), tag('print route under print media: Update is not displayed'));
    await page.emulateMedia({ media: 'screen' });

    await coarse.context.close();
    await fine.context.close();
  } catch (error) {
    fail(tag(`conform threw: ${error.message}`));
  } finally {
    await browser.close().catch(() => {});
    if (server) await server.stop().catch((error) => fail(tag(error.message)));
  }
}

try {
  const distB = makeBuildB('conform');
  await conformEngine('webkit', webkit, {}, distB);
  await conformEngine('chrome', chromium, { channel: 'chrome' }, distB);
} catch (error) {
  fail(`conform threw: ${error.message}`);
}
await sleep(0);

const { passes, failures } = tally();
if (failures === 0) {
  console.log(`CONFORM PASS ${passes} elements`);
  process.exit(0);
}
console.log(`CONFORM FAIL ${failures} lines`);
process.exit(1);
