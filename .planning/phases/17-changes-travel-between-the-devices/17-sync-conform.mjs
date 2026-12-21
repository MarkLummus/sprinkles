// 17-15: the side-by-side check of what Phase 17 built against sketch 021's boards (Mark approved the boards
// 2026-12-13 and, for couldnt-check.html, 2026-12-16). The boards, markup and CSS included, are the acceptance
// target: conformance is the built bar, page and notices measured next to the board in the same engine, never prose
// or a test count. It runs in Playwright WebKit and then in Chrome (playwright-core's chromium with
// `channel: 'chrome'`) at the boards' own widths with a coarse pointer.
//
// Playwright is not the iPad and not the Mac's Safari: every result here is device-unverified (plan 17-14's rows
// are Mark's).
//
// Every state is made with the walk's own exported helpers (17-sync-walk.mjs: startEntry, restartEntry, holdApi,
// offlineApi, failedApi, holdSyncLock, holderPage, joinPair, writeD1), never rebuilt here (K83). The conform's
// scratch build is os.tmpdir()/sprinkles-17-conform (the walk's folder is sprinkles-17; K82); the entries' sites
// are the walk's helper's own, under labels of their own.
//
// How a cell is compared: one in-page function (SNAP) reads the board's [data-measure] window and the built
// page alike. For every element of the library's markup under the shell (classes shell__*, sc-*, page-status) it
// records the tag and classes, the words it holds itself, the box of those words, its own box relative to the
// shell's corner and the computed values that draw it. The two lists are aligned by tag and classes; an element
// on one side only, a different word, a box off by more than BOX_TOLERANCE (0.5 px, as 16-behind-conform.mjs)
// or a computed value that differs is a FAIL line naming the cell, the element and the engine. A cell with no
// FAIL line is one PASS line. Differences below the tolerance are INFO lines.
//
// The board's purple `lb-new` frames are notes, not the app: the class is taken off before anything is measured.
// The board's Sign-in section (this-device-page.html; Phase 18's per CONTEXT line 18) is taken out of its markup
// before measuring and named in an INFO line (K86). The board's clock digits and sample labels are compared as
// words by pattern (HH:MM, a date, the seed's own label); where the words differ only there the box of those words
// is compared by place and height, not by width (C51).
//
// Usage from the repo root (PROBE_DIST a scratch build made with SPRINKLES_CENTRAL=on, never app/dist; WRANGLER the
// repo's own app/node_modules/.bin/wrangler, 4.169.0, as 16-check.sh lines 98-99 set it; both are needed because
// the Phase 15 walk this file's helpers import exits at import without them; set TMPDIR to a folder of your own):
//   PROBE_DIST=<scratch build> WRANGLER=<wrangler 4.169.0> node .planning/phases/17-changes-travel-between-the-devices/17-sync-conform.mjs
//     [--selftest] [--engine=webkit|chrome] [--only=<cell id>[,<cell id>...]]
//
// --selftest also shifts the waiting item (five-states st1) by 2 px in the built page and requires the comparison
// to FAIL (lines printed with a "selftest expected FAIL" prefix are not counted). The last line is
// `CONFORM PASS <n> checks`, else `CONFORM FAIL <m> lines`, with the matching exit code.
import { symlinkSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import { DIST, makeBuildB, hasUpdate, waitForUpdate } from '../15-sprinkles-opens-with-no-connection/15-offline-walk.mjs';
import { joinDevice } from '../16-the-central-store-and-each-device-s-first-copy/16-api-fake.mjs';
import { SEED_RECORDS } from '../../../app/worker/seed.generated.js';
import { VIEWPORT, amendBatch, bodyText, check, fail, failedApi, freePort, goThisDevice, holdApi, holdSyncLock, holderPage, nudge, offlineApi, openDevice, openPen, openRecipe, pass, poll, readBar, readBlock, readDb, readNotice, readRegion, renameRecipe, restartEntry, saveOverWithGrams, settled, sleep, startEntry, stopEntry, tally, waitBar, within, writeD1 } from './17-sync-walk.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const BOARDS = path.join(REPO_ROOT, '.planning/sketches/021-sync-in-the-bar');
const argv = process.argv.slice(2);
const SELFTEST = argv.includes('--selftest');
const ONLY_ENGINE = argv.find((a) => a.startsWith('--engine='))?.slice('--engine='.length);
const ONLY_CELLS = argv.find((a) => a.startsWith('--only='))?.slice('--only='.length).split(',');

const BOX_TOLERANCE = 0.5;
const LENGTH_TOLERANCE = 0.01;
const COARSE = { hasTouch: true, deviceScaleFactor: 1 };

// ---- in the page: one reading function for the board and the app alike (self-contained) ----------------------
// `rootSelector` is the board window's [data-measure] element, or 'body' in the app. `scope` names what is read:
// 'head' the header only, 'all' the header and the page, 'head+notice' the header and the page notice.
const SNAP = ({ rootSelector, scope, dropFoot }) => {
  const root = document.querySelector(rootSelector);
  const shell = scope === 'block' ? (root?.querySelector('.sc-state') ?? null) : (root?.querySelector('.shell') ?? null);
  if (!shell) return null;
  const origin = shell.getBoundingClientRect();
  const rel = (box) => ({ x: box.left - origin.left, y: box.top - origin.top, width: box.width, height: box.height });
  const STYLE = [
    'display', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top', 'margin-right',
    'margin-bottom', 'margin-left', 'column-gap', 'row-gap', 'min-height', 'min-width', 'font-family', 'font-size',
    'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'color', 'background-color',
    'border-top-left-radius', 'border-top-width', 'border-top-style', 'border-top-color', 'border-bottom-width',
    'border-bottom-color', 'text-decoration-line', 'cursor', 'opacity', 'outline-style', 'outline-width',
    'outline-offset', 'outline-color', 'flex-direction', 'justify-content', 'align-items', 'white-space',
    'stroke-width', 'visibility',
  ];
  const interesting = (el) => {
    if (el.closest('.shell__sprinkles') || el.closest('.shell__tabs') || el.closest('.shell__rail') || el.closest('.visually-hidden') || el.tagName === 'INPUT') return false;
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') return false;
    if (el.classList.contains('visually-hidden') || el.classList.contains('sc-status__name')) return false;
    // The item's two spans (words, second phrase) are the app's one markup for what the older boards draw as a bare text node;
    // the item is read whole (its words and their box), so the spans are not records of their own.
    if (el.classList.contains('sc-status__words') || el.classList.contains('sc-status__second')) return false;
    // A board that draws the State block only leaves out the page's foot (the policy link under it); the app's foot is not read.
    const foot = el.closest('.sc-read > p.sc-body');
    if (dropFoot && foot && foot.querySelector('a.sc-link')) return false;
    if (el.classList.contains('shell__body') || el.classList.contains('page-status-anchor')) return false;
    if (el.classList.contains('page-status') && !el.textContent.trim()) return false;
    if (el.tagName.toLowerCase() === 'svg') return el.closest('.shell__head, .sc-state') !== null;
    return [...el.classList].some((c) => /^(shell__|sc-|page-status)/.test(c)) || (scope !== 'head' && ['H1', 'H2'].includes(el.tagName));
  };
  const inScope = (el) => {
    if (scope === 'block') return true;
    if (scope === 'head') return el.closest('.shell__head') !== null;
    if (scope === 'head+notice') return el.closest('.shell__head') !== null || el.closest('.page-status') !== null;
    return true;
  };
  const records = [];
  for (const el of shell.querySelectorAll('*')) {
    if (!interesting(el) || !inScope(el)) continue;
    const cs = getComputedStyle(el);
    const style = {};
    for (const prop of STYLE) style[prop] = cs.getPropertyValue(prop);
    const classes = [...el.classList].filter((c) => !c.startsWith('lb-')).sort();
    const isItem = el.classList.contains('sc-status');
    // The item's words: every text node under it but the hidden name's and a clipped (one pixel) second phrase's.
    const textNodes = [];
    if (isItem) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent.trim() || node.parentElement.closest('.sc-status__name')) continue;
        const second = node.parentElement.closest('.sc-status__second');
        if (second && second.getBoundingClientRect().width <= 1.5) continue;
        textNodes.push(node);
      }
    } else textNodes.push(...[...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE));
    let words = null;
    let wordsBox = null;
    const text = textNodes.map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim();
    if (text) {
      words = text;
      let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
      for (const node of textNodes) {
        if (!node.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const b of range.getClientRects()) {
          left = Math.min(left, b.left);
          top = Math.min(top, b.top);
          right = Math.max(right, b.right);
          bottom = Math.max(bottom, b.bottom);
        }
      }
      if (Number.isFinite(left)) wordsBox = rel({ left, top, width: right - left, height: bottom - top });
    }
    records.push({
      key: `${el.tagName.toLowerCase()}${classes.map((c) => `.${c}`).join('')}`,
      status: el.getAttribute('data-status'),
      current: el.getAttribute('aria-current'),
      look: el.getAttribute('data-look'),
      words,
      wordsBox,
      box: rel(el.getBoundingClientRect()),
      style,
      accessibleName: el.classList.contains('sc-status') ? el.textContent.replace(/\s+/g, ' ').trim() : null,
    });
  }
  return { width: origin.width, records };
};

// ---- on the node side: aligning and comparing two readings ------------------------------------------------------

const px = (value) => (/^-?\d+(\.\d+)?px$/.test(String(value)) ? parseFloat(value) : null);
const fmt = (value) => (typeof value === 'number' ? Number(value.toFixed(2)) : value);
const sameLength = (a, b, tolerance) => {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= tolerance;
  const pa = px(a);
  const pb = px(b);
  return pa !== null && pb !== null && Math.abs(pa - pb) <= tolerance;
};
const SAMPLE = [/\b\d{1,2}:\d{2}\b/g, /\b\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, /\b\d+ things? to look at\b/g];
// Elements whose words are the maker's own labels (the board shows sample ones), compared by place and height only (C51).
const SAMPLE_KEYS = new Set(['p.sc-entry__what']);
const toPattern = (words) => SAMPLE.reduce((out, re) => out.replace(re, '#'), words ?? '');

// The two lists of records, aligned by key (longest common run), as [boardRecord|null, builtRecord|null] pairs.
function align(board, built) {
  const n = board.length;
  const m = built.length;
  const table = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      table[i][j] = board[i].key === built[j].key ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const pairs = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && board[i].key === built[j].key) pairs.push([board[i++], built[j++]]);
    else if (j < m && (i >= n || table[i][j + 1] >= table[i + 1][j])) pairs.push([null, built[j++]]);
    else pairs.push([board[i++], null]);
  }
  return pairs;
}

// Every property one cell is held to, as [name, board value, built value, tolerance, kind] lines. A line is held
// to the boards' words by pattern where `sample` is set on its element (C51).
function lines(board, built, opts = {}) {
  const out = [];
  const add = (name, b, a, tolerance = LENGTH_TOLERANCE) => out.push([name, b, a, tolerance]);
  add('shell width', board.width, built.width, BOX_TOLERANCE);
  const seen = new Map();
  for (const [b, a] of align(board.records, built.records)) {
    const key = (b ?? a).key;
    const nth = (seen.get(key) ?? 0) + 1;
    seen.set(key, nth);
    const name = `${key}${nth > 1 ? `#${nth}` : ''}`;
    if (!b || !a) {
      add(`${name} present`, Boolean(b), Boolean(a));
      continue;
    }
    const patternOnly = b.words !== a.words && (toPattern(b.words) === toPattern(a.words) || SAMPLE_KEYS.has(key));
    add(`${name} words`, SAMPLE_KEYS.has(key) ? '#' : patternOnly ? toPattern(b.words) : b.words, SAMPLE_KEYS.has(key) ? '#' : patternOnly ? toPattern(a.words) : a.words);
    add(`${name} data-status`, b.status, a.status);
    add(`${name} aria-current`, b.current, a.current);
    add(`${name} data-look`, b.look, a.look);
    if (b.accessibleName !== null || a.accessibleName !== null) {
      // The link's name is whole ("This device, 3 things to look at · 12 waiting") where a board draws the first phrase only; the name begins with the board's words.
      const bn = toPattern(b.accessibleName).replace(/^This device, /, '');
      const an = toPattern(a.accessibleName).replace(/^This device, /, '');
      add(`${name} accessible name begins with the board's words`, true, an.startsWith(bn));
    }
    for (const k of ['x', 'y', 'width', 'height']) {
      // main's height and min-height are the window's (a board's main is as tall as its content, the app's fills the window).
      if (k === 'height' && (key === 'main.shell__main' || (opts.dropFoot && key.startsWith('div.sc-read')))) continue;
      add(`${name} box ${k}`, b.box[k], a.box[k], BOX_TOLERANCE);
    }
    if (b.wordsBox && a.wordsBox) {
      for (const k of ['x', 'y', 'width', 'height']) {
        if (patternOnly && k === 'width') continue;
        add(`${name} words box ${k}`, b.wordsBox[k], a.wordsBox[k], BOX_TOLERANCE);
      }
    } else add(`${name} words box present`, Boolean(b.wordsBox), Boolean(a.wordsBox));
    for (const prop of Object.keys(b.style)) {
      if (prop === 'min-height' && key === 'main.shell__main') continue;
      add(`${name} ${prop}`, b.style[prop], a.style[prop]);
    }
  }
  return out;
}

const same = ([, boardValue, builtValue, tolerance]) =>
  typeof boardValue === 'string' && typeof builtValue === 'string' && px(boardValue) === null ? boardValue === builtValue : sameLength(boardValue, builtValue, tolerance);

// Prints PASS (one line per cell) or FAIL lines (one per property) for a cell. With `selftest` the failing lines
// carry the prefix and are not counted. Returns the number of lines that failed.
function report(label, engine, board, built, { selftest = false, dropFoot = false } = {}) {
  let failures = 0;
  const near = [];
  const all = lines(board, built, { dropFoot });
  for (const line of all) {
    const [name, b, a] = line;
    if (same(line)) {
      if (typeof b === 'number' && typeof a === 'number' && b !== a) near.push([Math.abs(b - a), name, b, a]);
      continue;
    }
    failures += 1;
    if (selftest) console.log(`selftest expected FAIL ${label} ${name} (${engine}) built ${fmt(a)} board ${fmt(b)}`);
    else fail(`${label} ${name} (${engine}) built ${fmt(a)} board ${fmt(b)}`);
  }
  if (!selftest) {
    if (failures === 0) pass(`${label} (${engine}) ${all.length} readings`);
    near.sort((x, y) => y[0] - x[0]);
    if (near.length) console.log(`INFO ${label} (${engine}) within ${BOX_TOLERANCE}: ${near.slice(0, 3).map(([d, n, b, a]) => `${n} board ${fmt(b)} built ${fmt(a)}`).join('; ')}${near.length > 3 ? ` (+${near.length - 3} more)` : ''}`);
  }
  return failures;
}

// ---- the boards --------------------------------------------------------------------------------------------------

async function openBoard(context, file) {
  const page = await context.newPage();
  await page.goto(pathToFileURL(path.join(BOARDS, `${file}.html`)).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('.lb-new')) el.classList.remove('lb-new');
  });
  if (file === 'this-device-page' || file === 'couldnt-check') {
    // The board's Sign-in section is Phase 18's (CONTEXT line 18): left out of the markup before measuring (K86).
    const left = await page.evaluate(() => {
      let count = 0;
      for (const section of document.querySelectorAll('.sc-section')) {
        if (section.querySelector(':scope > .sc-h2')?.textContent.trim() === 'Sign-in') {
          section.remove();
          count += 1;
        }
      }
      return count;
    });
    console.log(`INFO board-section-left-out Sign-in (${file}: ${left} sections taken out before measuring)`);
  }
  return page;
}


// ---- the cells -----------------------------------------------------------------------------------------------------
// board: the file; id: the board's [data-measure]; state: the state of the app the cell is measured in (a key the
// engine's stages call cellsFor with); scope: what is read ('head', 'head+notice', 'all', 'block'); nav: 'device'
// when the app must be on This device. The app's viewport is the board's shell, width and height.
const C = (board, id, state, scope = 'head', nav = null, dropFoot = false, open = false) => ({ board, id, state, scope, nav, dropFoot, open });
const CELLS = [
  // five-states.html: the item in place A, state by state (the twelve strips; Update where a state goes with it)
  C('five-states', 'st0', 'upToDate0'), C('five-states', 'st1', 'waiting1'), C('five-states', 'st2', 'waiting3'),
  C('five-states', 'st3', 'sending'), C('five-states', 'st4', 'offline0'), C('five-states', 'st5', 'offline3'),
  C('five-states', 'st6', 'signedOut0'), C('five-states', 'st7', 'signedOut3'), C('five-states', 'st8', 'behindU'),
  C('five-states', 'st9', 'couldntSend3'), C('five-states', 'st10', 'look1'), C('five-states', 'st11', 'look3'),
  // this-device-page.html
  C('this-device-page', 'page1', 'sent', 'all', 'device'), C('this-device-page', 'page2', 'look4', 'all', 'device'),
  C('this-device-page', 'page3', 'signedOut3', 'all', 'device'), C('this-device-page', 'page4', 'sending', 'all', 'device'),
  // notices.html
  C('notices', 'not1', 'notice1', 'head+notice'), C('notices', 'not2', 'notice2', 'head+notice'),
  C('notices', 'not3', 'notice3', 'head+notice'), C('notices', 'not4', 'look1'),
  // sync-state-under-724.html
  C('sync-state-under-724', 'uA678', 'behindA'), C('sync-state-under-724', 'uA600', 'behindA'),
  C('sync-state-under-724', 'uS0', 'signedOut3'), C('sync-state-under-724', 'uS1', 'behindU1'),
  C('sync-state-under-724', 'uS2', 'couldntSend3'), C('sync-state-under-724', 'uS3', 'look3'),
  C('sync-state-under-724', 'uS4', 'offline3'), C('sync-state-under-724', 'uS5', 'sending'),
  C('sync-state-under-724', 'uS6', 'waiting3'), C('sync-state-under-724', 'uS7', 'upToDate0'),
  C('sync-state-under-724', 'uF723', 'look3'), C('sync-state-under-724', 'uF507', 'look3'),
  C('sync-state-under-724', 'uF375', 'look3'), C('sync-state-under-724', 'uF320', 'look3'),
  // this-device-under-724.html
  C('this-device-under-724', 'p1a', 'behindA', 'all', 'device', true), C('this-device-under-724', 'p1b', 'behindU1', 'all', 'device', true),
  C('this-device-under-724', 'p1c', 'behindU1', 'all', 'device', true), C('this-device-under-724', 'pp1', 'tooOld', 'all'),
  C('this-device-under-724', 'pp2', 'tooOldBuild', 'all'), C('this-device-under-724', 'p3a', 'waiting3', 'all', 'device', true),
  C('this-device-under-724', 'p3b', 'sent', 'all', 'device', true),
  // tools-from-724-to-1099.html: the item beside Update and Tools, the cuts, the list open
  ...['10240', '9000', '7600', '7240'].map((id) => C('tools-from-724-to-1099', `c${id}`, 'waitingU3')),
  ...['10241', '9001', '7601', '7241'].map((id) => C('tools-from-724-to-1099', `c${id}`, 'lookU')),
  ...['1100', '1099', '984', '983'].map((id) => C('tools-from-724-to-1099', `k${id}`, 'lookU')),
  C('tools-from-724-to-1099', 'o1024', 'waitingU3', 'head', null, false, 'tools'), C('tools-from-724-to-1099', 'o724', 'waitingU3', 'head', null, false, 'search'),
  // couldnt-check.html
  C('couldnt-check', 'fc1', 'couldntCheck'), C('couldnt-check', 'fc2', 'couldntSend3'),
  C('couldnt-check', 'fp1', 'couldntCheck', 'all', 'device'), C('couldnt-check', 'fp2', 'look2Failed', 'all', 'device'),
  C('couldnt-check', 'fb0', 'couldntSend3', 'block', 'device'), C('couldnt-check', 'fb1', 'couldntCheck', 'block', 'device'),
  C('couldnt-check', 'fb2', 'checkedEarlier', 'block', 'device'), C('couldnt-check', 'fb3', 'checkedNever', 'block', 'device'),
  C('couldnt-check', 'fb4', 'pressedFailed', 'block', 'device'), C('couldnt-check', 'fb5', 'pressedThrough', 'block', 'device'),
  C('couldnt-check', 'fbb', 'couldntCheck', 'block', 'device'),
  // change-held-behind-draft.html (quick 261218-t4l; sketch 021 decisions 19 to 22): the bar and This device with a change held behind a draft or a pen.
  // hl2 is the page notice with the pen open and the item held, measured in the notices stage beside not2; every frame draws the policy foot.
  C('change-held-behind-draft', 'hb1', 'held1'), C('change-held-behind-draft', 'hp1', 'held1', 'all', 'device'),
  C('change-held-behind-draft', 'hn600', 'held1', 'all', 'device'), C('change-held-behind-draft', 'hl1', 'heldLanding', 'head+notice'),
  C('change-held-behind-draft', 'hl2', 'notice2', 'head+notice'), C('change-held-behind-draft', 'hp2', 'held4look', 'all', 'device'),
  C('change-held-behind-draft', 'hk4', 'held4', 'block', 'device'), C('change-held-behind-draft', 'hb3', 'held3'),
  C('change-held-behind-draft', 'hn678', 'held3'), C('change-held-behind-draft', 'hn375', 'held3'),
];
// The boards' cells this check does not hold, and why (named in INFO lines): u0, p0 and a1024/a724 draw the bar as
// built before Phase 17 or with no change (not targets); b* draw the bar with Search, Import and Export where
// "for comparison, not a target" (README, Option C); fc2's sibling fb0 is held.
console.log('INFO cells-not-held u0, p0, a1024, a724 (the bar as built before Phase 17 or with no change) and b10240 to b7241 ("for comparison, not a target", README Option C), ht0 (change-held-behind-draft: the bar before this is built, not a target), hw724l (change-held-behind-draft: for comparison, not a target) and hw724 (change-held-behind-draft, OWED: Update offered at 724 is made only in the update stage, on another entry, and is not measured here): named here, not measured');
const cellsFor = (state) => CELLS.filter((cell) => cell.state === state && (!ONLY_CELLS || ONLY_CELLS.includes(cell.id))).sort((x, y) => Number(Boolean(x.nav)) - Number(Boolean(y.nav)));

const ensureThisDevice = async (app) => {
  if ((await app.evaluate(() => location.pathname)) !== '/this-device') await goThisDevice(app);
  await app.waitForSelector('.sc-state', { timeout: 15000 });
};

async function measureCell(ctx, cell) {
  const { engine, app, boardPages } = ctx;
  const label = `${cell.board} ${cell.id}`;
  try {
    const boardPage = (boardPages[cell.board] ??= await openBoard(ctx.boardContext, cell.board));
    const board = await boardPage.evaluate(SNAP, { rootSelector: `[data-measure="${cell.id}"]`, scope: cell.scope, dropFoot: cell.dropFoot });
    if (!board) {
      fail(`${label} could not be read on the board (${engine})`);
      return;
    }
    const size = await boardPage.evaluate((sel) => {
      const root = document.querySelector(sel);
      const shell = root.querySelector('.shell') ?? root.querySelector('.sc-state');
      const box = shell.getBoundingClientRect();
      // A frame that sets a tall shell in a shorter clipped window (the held-change board's hl1 and hl2: 2098 in 500) draws the page
      // notice at the window's foot, where the app's fixed notice stands in a viewport of the window's height; the notices board's
      // own frames have a window as tall as the shell, so they read the same height as before.
      const win = shell.closest('.lb-win')?.getBoundingClientRect();
      return { width: Math.round(box.width), height: Math.round(box.height), windowHeight: win ? Math.round(win.height) : null };
    }, `[data-measure="${cell.id}"]`);
    // A standalone block is read in the page at 1366, where the block is 640 wide as the board draws it.
    if (cell.scope === 'block') await app.setViewportSize({ width: 1366, height: 1024 });
    else await app.setViewportSize({ width: size.width, height: cell.scope === 'head' ? 1024 : Math.max(cell.scope === 'head+notice' ? (size.windowHeight ?? size.height) : size.height, 300) });
    if (cell.nav === 'device') await ensureThisDevice(app);
    else if ((await app.evaluate(() => location.pathname)) === '/this-device') await go(app, '/notebook');
    // The title takes focus on arrival. A board that draws the title with its ring gets focus on the title in the app;
    // one that draws it at rest gets focus taken off, as 16-behind-conform does.
    const ringed = board.records.find((r) => (r.key === 'h1.sc-h1' || r.key === 'h2.sc-lead') && r.style['outline-style'] !== 'none')?.key ?? null;
    await app.evaluate((ring) => (ring ? document.querySelector(ring)?.focus() : document.activeElement?.blur?.()), ringed);
    if (cell.open) {
      // The Tools list, opened from the keyboard on the button (the board draws the ring).
      await app.locator('.sc-barlist > button.sc-barbtn').focus();
      await app.keyboard.press('Enter');
      // o724 draws the focus on Search, the list's first item.
      if (cell.open === 'search') await app.keyboard.press('Tab');
    }
    await sleep(300);
    const built = await app.evaluate(SNAP, { rootSelector: 'body', scope: cell.scope, dropFoot: cell.dropFoot });
    if (cell.open) await app.keyboard.press('Escape');
    if (!built) {
      fail(`${label} could not be read in the app (${engine})`);
      return;
    }
    report(label, engine, board, built, { dropFoot: cell.dropFoot });
    if (SELFTEST && cell.id === 'st1') {
      // The same page, the item moved 2 px right: the comparison must say so.
      await app.evaluate(() => {
        const item = document.querySelector('.shell__tools > a.sc-status');
        item.style.position = 'relative';
        item.style.left = '2px';
      });
      const moved = await app.evaluate(SNAP, { rootSelector: 'body', scope: cell.scope, dropFoot: cell.dropFoot });
      const seen = report(label, engine, board, moved, { selftest: true });
      check(seen > 0, `selftest: a 2 px shift of the item is reported (${engine})`, 'the comparison did not fail');
      await app.evaluate(() => {
        const item = document.querySelector('.shell__tools > a.sc-status');
        item.style.position = '';
        item.style.left = '';
      });
    }
  } catch (error) {
    fail(`${label} threw (${engine}): ${String(error.message ?? error).split('\n')[0]}`);
  } finally {
    await app.setViewportSize({ width: 1366, height: 1024 }).catch(() => {});
    await sleep(300);
  }
}
const measureState = async (ctx, state) => {
  for (const cell of cellsFor(state)) await measureCell(ctx, cell);
};

// ---- making the states -----------------------------------------------------------------------------------------------

const RECIPES = [
  ['pineapple', 'pineapple-v1'], ['coconut', 'coconut-v1'], ['mocha', 'mocha-v1'], ['strawberry', 'strawberry-v1'],
  ['mexican-chocolate', 'mexican-chocolate-v1'], ['olive-oil-ice-cream', 'olive-oil-ice-cream-v1'], ['standard-base', 'standard-base-v1'], ['underbelly-light-base', 'underbelly-light-base-v1'],
];
const BATCHES = [
  { recipe: 'mexican-chocolate', version: 'mexican-chocolate-v1', batch: 'mexican-chocolate-v1-batch-01' },
  { recipe: 'coconut', version: 'coconut-v1', batch: 'coconut-v1-batch-01' },
  { recipe: 'strawberry', version: 'strawberry-v1', batch: 'strawberry-v1-batch-01' },
  { recipe: 'pineapple', version: 'pineapple-v1', batch: 'pineapple-v1-batch-01' },
];
let renameCounter = 0;
// In-app navigation with no reload (a reload would lose the page's place, and a signed-out entry answers a load with the sign-in address).
const go = (page, target) =>
  page.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, target);
// One change: the recipe renamed through the page's own controls.
async function change(app, n) {
  const [recipe, version] = RECIPES[n % RECIPES.length];
  await go(app, `/notebook/${recipe}/${version}`);
  await app.waitForSelector('.notebook-recipe__name', { timeout: 20000 });
  renameCounter += 1;
  await renameRecipe(app, `${recipe}, conform ${renameCounter}`);
}
const changes = async (app, from, to) => {
  for (let n = from; n < to; n += 1) await change(app, n);
};
const sqlText = (value) => `'${String(value).replace(/'/g, "''")}'`;
const seedBody = (tbl, id) => JSON.parse(SEED_RECORDS.find((record) => record.tbl === tbl && record.id === id).body);
// A version this build refuses: pineapple's own under a new id, declaring a scale under the key hardness (as the walk's --set-aside does).
const refusedBody = (id, code) => ({
  ...seedBody('versions', 'pineapple-v1'),
  id,
  versionLabel: `conform aside ${id.slice(-1)}`,
  sheetCode: code,
  declaredAxes: [{ key: 'hardness', name: 'Hardness', low: 'soft', high: 'hard', kind: 'goldilocks', group: 'declared' }],
});
const newRecordSql = (tbl, id, body) =>
  `UPDATE makers SET seq = seq + 1; INSERT INTO records (maker_id, tbl, id, rev, seq, body, updated_at) SELECT maker_id, ${sqlText(tbl)}, ${sqlText(id)}, 1, seq, ${sqlText(JSON.stringify(body))}, '2026-12-16T00:00:00.000Z' FROM makers;`;
// The entry stops, records the device will refuse are written, the entry starts again on the same site, a run pulls them.
async function setAside(entry, app, count) {
  await stopEntry(entry);
  for (let n = 0; n < count; n += 1) {
    entry.asides = (entry.asides ?? 0) + 1;
    const code = ['WA2K-A5DE', 'WA2K-A5DG', 'WA2K-A5DH', 'WA2K-A5DJ', 'WA2K-A5DK'][entry.asides - 1];
    writeD1(entry, newRecordSql('versions', `conform-aside-${entry.asides}`, refusedBody(`conform-aside-${entry.asides}`, code)));
  }
  await restartEntry(entry, entry.vars);
  await nudge(app);
}
const idb = (page, work, args) =>
  page.evaluate(
    ([source, a]) =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('sprinkles');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          // eslint-disable-next-line no-new-func
          new Function('db', 'args', `return (${source})(db, args)`)(db, a).then(
            (value) => {
              db.close();
              resolve(value);
            },
            (error) => {
              db.close();
              reject(error);
            },
          );
        };
      }),
    [work.toString(), args],
  );
const idbPutAll = (page, store, rows) =>
  idb(page, (db, { store: name, rows: list }) => new Promise((resolve, reject) => {
    const tx = db.transaction([name], 'readwrite');
    for (const row of list) tx.objectStore(name).put(row);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  }), { store, rows });
const idbDelete = (page, store, key) =>
  idb(page, (db, { store: name, key: k }) => new Promise((resolve, reject) => {
    const tx = db.transaction([name], 'readwrite');
    tx.objectStore(name).delete(k);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  }), { store, key });
const idbPatchDevice = (page, patch) =>
  idb(page, (db, { patch: p }) => new Promise((resolve, reject) => {
    const tx = db.transaction(['syncState'], 'readwrite');
    const store = tx.objectStore('syncState');
    const got = store.get('device');
    got.onsuccess = () => {
      const row = { ...got.result, ...p };
      for (const key of Object.keys(p)) if (p[key] === undefined) delete row[key];
      store.put(row);
    };
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  }), { patch });

// The bar returns to a state after the route that failed is let go: the run is asked for again, up to four times, since a check
// already under way answers from the old route (the engine tries again by itself, 1 s and 3 s after).
async function recover(ctx, tag, words) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await nudge(ctx.app);
    if ((await waitBar(ctx.app, words, 15000)).ok) return expectBar(ctx, words, tag, 2000);
  }
  return expectBar(ctx, words, tag, 2000);
}
const expectBar = async (ctx, words, tag, timeout = 20000) => {
  const got = await waitBar(ctx.app, words, timeout);
  check(got.ok, tag(`the bar reads "${words}"`), JSON.stringify(got.value));
  return got.ok;
};

// Two devices of one maker as the walk's joinPair makes them, with a coarse pointer (the boards were drawn with one).
async function joinCoarsePair(browser, base) {
  const a = await openDevice(browser, 'A', COARSE);
  const b = await openDevice(browser, 'B', COARSE);
  for (const device of [a, b]) {
    await joinDevice(device.page, `${base}/notebook`);
    await device.page.waitForSelector('.shell', { timeout: 30000 });
    await settled(device.page);
  }
  return { a, b };
}

// A stage runs once; a throw is one FAIL line and the next stage still runs.
async function stage(ctx, name, body) {
  if (STAGES && !STAGES.includes(name)) return;
  console.log(`INFO stage ${name} (${ctx.engine})`);
  try {
    await body();
  } catch (error) {
    fail(`stage ${name} threw (${ctx.engine}): ${error.stack ?? error.message}`);
  }
}
const STAGES = argv.find((a) => a.startsWith('--stages='))?.slice('--stages='.length).split(',');


// ---- in the app only: what a board cannot show ---------------------------------------------------------------------------------

// The polite region holds one line for a state (the bar's first phrase and its count, said once; K53's sibling).
const regionCheck = async (ctx, tag, words) => {
  const first = words.split(' · ')[0];
  const got = await poll(() => readRegion(ctx.app), (text) => text !== null && text.startsWith(first), 6000, 200);
  check(got.ok && !String(got.value).includes('\n') && String(got.value).endsWith('.'), tag(`the polite region holds one line for "${words}"`), JSON.stringify(got.value));
};

// Tab from the wordmark, n presses: what takes focus (its name and the landmark it stands in).
async function tabWalk(app, n) {
  await app.evaluate(() => {
    document.activeElement?.blur?.();
    document.querySelector('.shell__brand a').focus();
  });
  const seen = [];
  for (let i = 0; i < n; i += 1) {
    await app.keyboard.press('Tab');
    seen.push(
      await app.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return { name: '', landmark: '' };
        return { name: (el.getAttribute('aria-label') || el.textContent).replace(/\s+/g, ' ').trim(), landmark: el.closest('.shell__head, main.shell__main, nav.shell__tabs')?.tagName.toLowerCase() ?? '' };
      }),
    );
  }
  return seen;
}

// K53, K84: the item's name whole at every width, with its second phrase drawn from 984 up and hidden from 983 down.
async function nameAtWidths(ctx, tag, name) {
  for (const width of [1366, 1100, 1099, 984, 983, 723, 678, 600, 507, 375, 320]) {
    await ctx.app.setViewportSize({ width, height: 1024 });
    await sleep(250);
    const links = await ctx.app.getByRole('link', { name, exact: true }).count();
    const shown = await ctx.app.evaluate(() => {
      const second = document.querySelector('.sc-status__second');
      return second ? second.getBoundingClientRect().width > 1.5 : false;
    });
    check(links === 1, tag(`at ${width} the item's name is whole: "${name}"`), `${links} links by that name`);
    check(shown === (width >= 984), tag(`at ${width} the second phrase is ${width >= 984 ? 'drawn' : 'hidden'} (drawn from 984 up)`), `drawn ${shown}`);
  }
  await ctx.app.setViewportSize({ width: 1366, height: 1024 });
}

// ---- device A: the bar, step by step --------------------------------------------------------------------------------

async function stageBar(ctx) {
  const { engine, entry, a } = ctx;
  const tag = (line) => `${line} (${engine})`;
  const app = ctx.app;
  await go(app, '/notebook');
  await expectBar(ctx, 'Up to date', tag);
  await measureState(ctx, 'upToDate0');

  // One change waiting, then three: the device's sync lock held from a page that stays put, so each run ends busy
  // with no request and no flag and the words stand until they are read (K74, K91; Mark's decisions of 2026-12-16).
  const holder = await holderPage(a.context, entry.base);
  const release = await holdSyncLock(holder);
  await change(app, 0);
  if (await expectBar(ctx, '1 change waiting', tag)) {
    await regionCheck(ctx, tag, '1 change waiting');
    await measureState(ctx, 'waiting1');
  }
  await changes(app, 1, 3);
  if (await expectBar(ctx, '3 changes waiting', tag)) await measureState(ctx, 'waiting3');

  // Sending: a run held past 500 ms. The lock is let go with the requests held, so the run starts and waits.
  const held = await holdApi(a.context);
  await release();
  await nudge(app);
  if (await expectBar(ctx, 'Sending', tag, 15000)) {
    await measureState(ctx, 'sending');
  }
  await held.release();
  if (await expectBar(ctx, 'Up to date', tag, 30000)) {
    await measureState(ctx, 'sent');
    await go(app, '/notebook');
  }

  // Offline: the context's /api/ requests abort and the page hears the offline event.
  const off = await offlineApi(a.context);
  await off.on();
  if (await expectBar(ctx, 'Offline', tag)) await measureState(ctx, 'offline0');
  await changes(app, 3, 6);
  if (await expectBar(ctx, 'Offline · 3 waiting', tag)) {
    await regionCheck(ctx, tag, 'Offline · 3 waiting');
    await measureState(ctx, 'offline3');
  }
  await off.off();
  await expectBar(ctx, 'Up to date', tag, 40000);

  // Send now (K59): two changes made offline, the connection back with the lock held across the online event, then the press.
  // Focus goes to the Lead, the page's hidden polite line says the Result line, and no card shows (Mark 2026-12-21).
  const holder2 = await holderPage(a.context, entry.base);
  const release2 = await holdSyncLock(holder2);
  await off.on();
  await changes(app, 0, 2);
  await off.off();
  await release2();
  await holder2.close();
  await ensureThisDevice(app);
  await press(app, 'Send now');
  const result = await poll(() => readBlock(app), (block) => Boolean(block?.result), 20000, 150);
  const focused = await app.evaluate(() => ({ lead: document.activeElement?.classList.contains('sc-lead') ?? false, tag: document.activeElement?.tagName }));
  const card = await readNotice(app);
  const heard = await app.evaluate(() => document.querySelector('.page-status-anchor > .visually-hidden[role="status"]')?.textContent ?? '');
  check(result.ok && focused.lead, tag('after Send now focus goes to the Lead'), JSON.stringify({ focused, result: result.value }));
  check(result.ok && card === '' && heard === result.value.result, tag('and the hidden polite line says the Result line, with no notice card'), JSON.stringify({ card, heard, result: result.value?.result }));
  await go(app, '/notebook');
  await expectBar(ctx, 'Up to date', tag, 40000);

  // Signed out: the entry answers every request with the sign-in address. The recipes are reached by the app's own
  // navigation, with no reload.
  await restartEntry(entry, { DEV_SIGNED_OUT: 1 });
  await nudge(app);
  if (await expectBar(ctx, 'Sign in again', tag, 30000)) await measureState(ctx, 'signedOut0');
  await changes(app, 6, 9);
  if (await expectBar(ctx, 'Sign in again · 3 waiting', tag, 30000)) {
    await regionCheck(ctx, tag, 'Sign in again · 3 waiting');
    await measureState(ctx, 'signedOut3');
  }
  await restartEntry(entry, {});
  await nudge(app);
  await expectBar(ctx, 'Up to date', tag, 40000);
  await go(app, '/notebook');
}


// ---- device A: Couldn't check and Couldn't send (decisions 15 to 17) -----------------------------------------------------

const press = async (app, name) => {
  await app.getByRole('button', { name, exact: true }).click();
  await sleep(600);
};

async function stageChecks(ctx) {
  const { engine, a } = ctx;
  const tag = (line) => `${line} (${engine})`;
  const app = ctx.app;
  const failing = await failedApi(a.context);
  await failing.on();
  await nudge(app);
  if (await expectBar(ctx, "Couldn't check", tag, 40000)) {
    await regionCheck(ctx, tag, "Couldn't check");
    await measureState(ctx, 'couldntCheck');
    // The last good check on an earlier day, then none on record (fb2, fb3): the device row is written and the page loaded again.
    await idbPatchDevice(app, { lastCheckedAt: Date.now() - 12 * 86400000 });
    await app.reload({ waitUntil: 'load' });
    await expectBar(ctx, "Couldn't check", tag, 40000);
    await measureState(ctx, 'checkedEarlier');
    await idbPatchDevice(app, { lastCheckedAt: undefined });
    await app.reload({ waitUntil: 'load' });
    await expectBar(ctx, "Couldn't check", tag, 40000);
    await measureState(ctx, 'checkedNever');
    await idbPatchDevice(app, { lastCheckedAt: Date.now() - 20 * 60000 });
    await app.reload({ waitUntil: 'load' });
    await expectBar(ctx, "Couldn't check", tag, 40000);
    // After a press: failed again (fb4), then a press that goes through (fb5).
    await ensureThisDevice(app);
    await press(app, 'Check now');
    await expectBar(ctx, "Couldn't check", tag, 40000);
    await measureState(ctx, 'pressedFailed');
    await failing.off();
    await ensureThisDevice(app);
    await press(app, 'Check now');
    if (await recover(ctx, tag, 'Up to date')) await measureState(ctx, 'pressedThrough');
  }
  // A Save while the check is failing turns it to Couldn't send (fc2, st9, uS2, fb0).
  await failing.on();
  await go(app, '/notebook');
  await changes(app, 0, 3);
  if (await expectBar(ctx, "Couldn't send · 3 waiting", tag, 60000)) {
    await regionCheck(ctx, tag, "Couldn't send · 3 waiting");
    await measureState(ctx, 'couldntSend3');
  }
  await failing.off();
  await recover(ctx, tag, 'Up to date');
  await go(app, '/notebook');
}

// ---- devices A and B: the notices on the recipe page ----------------------------------------------------------------------

// The version pen's Save over, tried again once or twice when the page was still settling (the pen's field not yet there).
async function saveOver(page, base, grams) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await saveOverWithGrams(page, base, grams);
      return;
    } catch (error) {
      if (attempt >= 3) throw error;
      await sleep(3000);
    }
  }
}
const noticeText = (page) => poll(() => readNotice(page), (text) => text !== '', 20000, 150);
const TASTING = 'How did it turn out?';

async function stageNotices(ctx) {
  const { engine, entry, a, b } = ctx;
  const tag = (line) => `${line} (${engine})`;
  const base = entry.base;
  // Updated from another device: B saves over a version, A stands on its page with no pen open and returns to it.
  await openRecipe(a.page, base, 'standard-base', 'standard-base-v2');
  await saveOver(b.page, base, 71);
  await waitBar(b.page, 'Up to date', 20000);
  await nudge(a.page);
  const got1 = await noticeText(a.page);
  check(got1.ok && got1.value === 'Updated from another device.', tag('the notice says "Updated from another device."'), JSON.stringify(got1.value));
  await measureState(ctx, 'notice1');
  // The held-change board is a 531 KB file and the page notice lasts about five seconds: it is opened before the notice is raised (hl2).
  if (cellsFor('notice2').some((cell) => cell.board === 'change-held-behind-draft')) ctx.boardPages['change-held-behind-draft'] ??= await openBoard(ctx.boardContext, 'change-held-behind-draft');
  // A pen open on A when B's change arrives: "Changed on another device..." (the pen's typed words are kept).
  await openPen(a.page, base);
  await saveOver(b.page, base, 72);
  await waitBar(b.page, 'Up to date', 20000);
  await nudge(a.page);
  const got2 = await poll(() => readNotice(a.page), (text) => text.startsWith('Changed on another device.'), 20000, 150);
  check(got2.ok, tag('with a pen open the notice says "Changed on another device. What you typed is kept; the change shows once you save or cancel."'), JSON.stringify(got2.value));
  await measureState(ctx, 'notice2');
  await a.page.getByRole('button', { name: 'Cancel', exact: true }).first().click().catch(() => {});
  await sleep(500);
  // Changed on two devices: both offline, the same batch's tasting changed on both, then online one after the other.
  const offA = await offlineApi(a.context);
  const offB = await offlineApi(b.context);
  await offA.on();
  await offB.on();
  await amendBatch(a.page, base, TASTING, 'Soft, tart, conform A.');
  await amendBatch(b.page, base, TASTING, 'Soft, sweet, conform B.');
  await sleep(5500);
  await offA.off();
  await waitBar(a.page, 'Up to date', 30000);
  await offB.off();
  const clash = await poll(() => readNotice(b.page), (text) => text.startsWith('Changed on two devices.'), 40000, 150);
  check(clash.ok, tag('B, online after A, says "Changed on two devices. The last change was kept; the other is saved as a copy."'), JSON.stringify(clash.value));
  const onB = { ...ctx, app: b.page };
  await measureState(onB, 'notice3');
  await nudge(a.page);
  await go(a.page, '/notebook');
  await expectBar(ctx, '1 thing to look at', tag, 40000);
  await measureState(ctx, 'look1');
}

// ---- device A: the entries to look at ----------------------------------------------------------------------------------------

async function stageLook(ctx) {
  const { engine, entry, a } = ctx;
  const tag = (line) => `${line} (${engine})`;
  const app = ctx.app;
  const base = entry.base;
  // The clash's kept copy is on the device (stageNotices). Beside it a late edit is written as the engine writes one, so the page
  // lists the two lines fp2 draws; then a record the device refuses is set aside and a change the Worker refused is written, so it
  // lists the four kinds page2 draws. Each entry's time is set so the order is the board's, newest first.
  const rows = await readDbRows(app);
  const now = Date.now();
  const clash = rows.kept.find((row) => !row.clearedAt);
  if (!clash) {
    fail(tag('the clash left no kept copy on the device'));
    return;
  }
  await idbPutAll(app, 'kept', [
    { ...clash, keptAt: now + 30000 },
    { keptId: 'conform-late', tbl: 'versions', id: 'standard-base-v2', why: 'late-batch', seq: 1, body: {}, clearedAt: null, keptAt: now + 20000 },
  ]);
  await app.reload({ waitUntil: 'load' });
  if (await expectBar(ctx, '2 things to look at', tag, 40000)) {
    // Couldn't check with two things to look at (fp2): the check fails with the entries standing.
    const failing = await failedApi(a.context);
    await failing.on();
    await nudge(app);
    if (await expectBar(ctx, "Couldn't check", tag, 40000)) await measureState(ctx, 'look2Failed');
    await failing.off();
    await nudge(app);
    await expectBar(ctx, '2 things to look at', tag, 40000);
  }
  await setAside(entry, app, 1);
  await expectBar(ctx, '3 things to look at', tag, 40000);
  const aside = (await readDbRows(app)).syncNotes.find((note) => note.kind === 'setAside');
  if (aside) {
    await idbPutAll(app, 'syncNotes', [
      { key: 'unsent:conform', kind: 'unsent', tbl: 'batches', id: 'mexican-chocolate-v3-batch-01', reason: 'refused', body: {}, cleared: false, createdAt: now + 10000 },
      { ...aside, createdAt: 1 },
    ]);
    await app.reload({ waitUntil: 'load' });
    if (await expectBar(ctx, '4 things to look at', tag, 40000)) await measureState(ctx, 'look4');
  } else fail(tag('the set-aside note could not be found'));
  await idbDelete(app, 'kept', 'conform-late');
  await idbDelete(app, 'syncNotes', 'unsent:conform');
  await app.reload({ waitUntil: 'load' });
  await expectBar(ctx, '2 things to look at', tag, 40000);
  // The longest line: three things to look at and twelve changes waiting (the lock held).
  await setAside(entry, app, 1);
  await expectBar(ctx, '3 things to look at', tag, 40000);
  const holder = await holderPage(a.context, base);
  const release = await holdSyncLock(holder);
  await changes(app, 0, 8);
  for (const target of BATCHES) await amendBatch(app, base, TASTING, `conform ${target.batch}`, target.recipe ? target : undefined);
  if (await expectBar(ctx, '3 things to look at · 12 waiting', tag, 30000)) await measureState(ctx, 'look3');
  await release();
  await holder.close();
  await nudge(app);
  await expectBar(ctx, '3 things to look at', tag, 60000);
  await ensureThisDevice(app);
  await clearReading(ctx);
  await clearChecks(ctx, tag);
}

// The Clear link's box against its row's: the board's own page2 entries at 1366 (the board draws no row at 393 or 375, and its
// frame is not made of rules that move with a window, so the board's reading is the one it draws) and the app's at 393 and 375.
const CLEAR_BOXES = (rootSelector) => {
  const root = document.querySelector(rootSelector);
  return [...root.querySelectorAll('li.sc-entry')].map((li) => {
    const row = li.getBoundingClientRect();
    const clear = [...li.querySelectorAll('.sc-entry__acts button')].find((b) => b.textContent.trim() === 'Clear')?.getBoundingClientRect();
    return clear ? { row: [row.left, row.right], clear: [clear.left, clear.right, clear.width], overhang: clear.right - row.right, scroll: [li.scrollWidth, li.clientWidth] } : null;
  });
};
async function clearReading(ctx) {
  const { app, engine } = ctx;
  const board = await openBoard(ctx.boardContext, 'this-device-page');
  const note = (name, rows) => console.log(`INFO clear-reading ${engine} ${name}: ${JSON.stringify((rows ?? []).filter(Boolean).map((r) => ({ clearRight: Number(r.clear[1].toFixed(1)), rowRight: Number(r.row[1].toFixed(1)), clearWidth: Number(r.clear[2].toFixed(1)), overhang: Number(r.overhang.toFixed(1)), scrollOverClient: r.scroll })))}`);
  note('the board, page2 at 1366 (the only width it draws entries at)', await board.evaluate(CLEAR_BOXES, '[data-measure="page2"]'));
  for (const width of [1366, 393, 375]) {
    await app.setViewportSize({ width, height: 800 });
    await sleep(300);
    note(`the app at ${width}`, await app.evaluate(CLEAR_BOXES, 'body'));
  }
  await app.setViewportSize({ width: 1366, height: 1024 });
  await board.close();
}
// Clear (K59): focus goes to the next row's link after a Clear that is not the last, and to the Lead after the last.
async function clearChecks(ctx, tag) {
  const app = ctx.app;
  await ensureThisDevice(app);
  const rows = () => app.evaluate(() => [...document.querySelectorAll('li.sc-entry')].map((li) => li.querySelector('.sc-entry__what')?.textContent ?? ''));
  const count = (await rows()).length;
  for (let i = 0; i < count; i += 1) {
    await app.locator('li.sc-entry').first().getByRole('button', { name: 'Clear', exact: true }).click();
    await sleep(600);
    const after = await rows();
    const where = await app.evaluate(() => {
      const el = document.activeElement;
      return { row: el?.closest('li.sc-entry')?.querySelector('.sc-entry__what')?.textContent ?? null, lead: el?.classList.contains('sc-lead') ?? false, tag: el?.tagName };
    });
    if (i < count - 1) check(where.row === after[0] && ['A', 'BUTTON'].includes(where.tag), tag(`Clear ${i + 1} of ${count}: focus goes to the next row's link`), JSON.stringify({ where, after }));
    else check(where.lead, tag(`Clear ${i + 1} of ${count}, the last: focus goes to the Lead`), JSON.stringify(where));
  }
}
const readDbRows = async (page) => {
  const got = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('sprinkles');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction(['kept', 'syncNotes'], 'readonly');
          const out = {};
          for (const name of ['kept', 'syncNotes']) {
            const all = tx.objectStore(name).getAll();
            all.onsuccess = () => {
              out[name] = all.result;
            };
          }
          tx.oncomplete = () => {
            db.close();
            resolve(out);
          };
        };
      }),
  );
  return got;
};

// ---- device A: a change held behind a draft or an open pen (sketch 021, change-held-behind-draft.html) --------------------------------

async function stageHeld(ctx) {
  const { engine, entry, b } = ctx;
  const tag = (line) => `${line} (${engine})`;
  const app = ctx.app;
  const base = entry.base;
  const WHY = 'textarea[aria-label="Why"]';
  ctx.boardPages['change-held-behind-draft'] ??= await openBoard(ctx.boardContext, 'change-held-behind-draft');
  // stageLook leaves every entry cleared.
  if (!(await expectBar(ctx, 'Up to date', tag, 40000))) return;
  // A real kept draft: the version's pen opened, words typed in Why, left for Home.
  await openPen(app, base);
  await app.locator(WHY).click();
  await app.keyboard.type('Held words for the conform.');
  await sleep(700);
  await go(app, '/');
  const drafted = await poll(() => readDb(app, ['drafts']), (got) => (got.stores.drafts ?? []).some((row) => row.versionId === 'standard-base-v2'), 15000, 200);
  check(drafted.ok, tag('the pen left a kept draft for standard-base-v2'), JSON.stringify(drafted.value));
  if (!drafted.ok) return;
  // B saves over that version; its bar settles (it may still list the clash from the notices stage).
  await saveOver(b.page, base, 76);
  await poll(() => readBar(b.page), (bar) => bar !== null && !/waiting|^Sending/.test(bar.words), 30000);
  await nudge(app);
  if (!(await expectBar(ctx, '1 change not shown', tag, 40000))) {
    if (!(await recover(ctx, tag, '1 change not shown'))) return;
  } else await regionCheck(ctx, tag, '1 change not shown');
  await measureState(ctx, 'held1');

  // Three more held records and three To look at rows, written as stageLook writes its rows.
  const rows = (await readDb(app, ['syncMeta', 'drafts', 'recipes', 'versions', 'batches'])).stores;
  const meta = (key) => (rows.syncMeta ?? []).find((row) => row.key === key);
  const real = meta('versions:standard-base-v2');
  const draft = (rows.drafts ?? []).find((row) => row.versionId === 'standard-base-v2');
  if (!real?.incoming || !draft) {
    fail(tag(`the held record and its draft could not be read: meta ${JSON.stringify(real)}, draft ${JSON.stringify(draft)}`));
    return;
  }
  const own = (tbl, id) => rows[tbl].find((record) => record.id === id);
  const BATCH = 'pineapple-v1-batch-01';
  const keys = { batch: `batches:${BATCH}`, version: 'versions:olive-oil-ice-cream-v1', recipe: 'recipes:olive-oil-ice-cream' };
  const before = Object.fromEntries(Object.entries(keys).map(([name, key]) => [name, meta(key)]));
  if (Object.values(before).some((row) => !row) || !own('batches', BATCH) || !own('versions', 'olive-oil-ice-cream-v1') || !own('recipes', 'olive-oil-ice-cream')) {
    fail(tag(`the batch, the olive version or the olive recipe is not on the device: ${JSON.stringify(Object.fromEntries(Object.entries(before).map(([name, row]) => [name, Boolean(row)])))}`));
    return;
  }
  const incoming = (row, offset, body) => ({ ...row, incoming: { rev: row.rev + 1, seq: real.incoming.seq + offset, body } });
  const bodies = {
    batch: { ...own('batches', BATCH), recordedAt: '2025-01-12T14:38:00.000Z' },
    version: { ...own('versions', 'olive-oil-ice-cream-v1'), versionLabel: `${own('versions', 'olive-oil-ice-cream-v1').versionLabel} held` },
    recipe: { ...own('recipes', 'olive-oil-ice-cream'), name: `${own('recipes', 'olive-oil-ice-cream').name} held` },
  };
  const now = Date.now();
  await idbPutAll(app, 'drafts', [
    { ...draft, versionId: 'pineapple-v1', kind: 'amend', amendingBatchId: BATCH },
    { ...Object.fromEntries(Object.entries(draft).filter(([name]) => name !== 'amendingBatchId')), versionId: 'olive-oil-ice-cream-v1', kind: 'edit' },
  ]);
  await idbPutAll(app, 'syncMeta', [incoming(before.batch, 1, bodies.batch), incoming(before.version, 2, bodies.version), incoming(before.recipe, 3, bodies.recipe)]);
  await idbPutAll(app, 'kept', [
    { keptId: 'conform-held-clash', tbl: 'batches', id: BATCH, why: 'clash', seq: 1, body: {}, clearedAt: null, keptAt: now + 30000 },
    { keptId: 'conform-held-late', tbl: 'versions', id: 'standard-base-v2', why: 'late-batch', seq: 1, body: {}, clearedAt: null, keptAt: now + 20000 },
  ]);
  await idbPutAll(app, 'syncNotes', [{ key: 'unsent:conform-held', kind: 'unsent', tbl: 'batches', id: 'mexican-chocolate-v3-batch-01', reason: 'refused', body: {}, cleared: false, createdAt: now + 10000 }]);
  await app.reload({ waitUntil: 'load' });
  if (await expectBar(ctx, '3 things to look at', tag, 40000)) await measureState(ctx, 'held4look');
  await idbDelete(app, 'kept', 'conform-held-clash');
  await idbDelete(app, 'kept', 'conform-held-late');
  await idbDelete(app, 'syncNotes', 'unsent:conform-held');
  await app.reload({ waitUntil: 'load' });
  if (await expectBar(ctx, '4 changes not shown', tag, 40000)) {
    await go(app, '/notebook');
    await measureState(ctx, 'held4');
  }
  // The amend draft goes and its batch's hold with it: three held records.
  await idbPutAll(app, 'syncMeta', [before.batch]);
  await idbDelete(app, 'drafts', 'pineapple-v1');
  await app.reload({ waitUntil: 'load' });
  if (await expectBar(ctx, '3 changes not shown', tag, 40000)) {
    await go(app, '/notebook');
    await measureState(ctx, 'held3');
  }
  // The edit draft goes and the olive pair with it: one held record again.
  await idbPutAll(app, 'syncMeta', [before.version, before.recipe]);
  await idbDelete(app, 'drafts', 'olive-oil-ice-cream-v1');
  await app.reload({ waitUntil: 'load' });
  if (!(await expectBar(ctx, '1 change not shown', tag, 40000))) return;
  // Go to draft: the version's page with the draft kept (hl1), at once, since the notice lasts about five seconds.
  await goThisDevice(app);
  await app.getByRole('link', { name: 'Go to draft', exact: true }).click();
  const landed = await poll(() => readNotice(app), (text) => text === 'Draft kept. Cancel discards it.', 15000, 100);
  check(landed.ok, tag('Go to draft opens the draft with the notice "Draft kept. Cancel discards it."'), JSON.stringify(landed.value));
  if (landed.ok) await measureState(ctx, 'heldLanding');
  // Cancel in the pen ends the hold: the page says what arrived and the bar is Up to date.
  await app.getByRole('button', { name: 'Cancel', exact: true }).first().click();
  const arrived = await poll(() => readNotice(app), (text) => text === 'Updated from another device.', 15000, 100);
  check(arrived.ok, tag('Cancel in the pen: the notice says "Updated from another device."'), JSON.stringify(arrived.value));
  await expectBar(ctx, 'Up to date', tag, 40000);
  const left = await readDb(app, ['drafts', 'syncMeta', 'kept', 'syncNotes']);
  const open = [...(left.stores.drafts ?? []), ...(left.stores.syncMeta ?? []).filter((row) => row.incoming), ...(left.stores.kept ?? []).filter((row) => !row.clearedAt), ...(left.stores.syncNotes ?? []).filter((row) => !row.cleared)];
  check(open.length === 0, tag('the stage leaves the device with no drafts, no held change and nothing to look at'), JSON.stringify(open.map((row) => row.versionId ?? row.key ?? row.keptId)));
}

// ---- device A: behind, with no new build waiting -------------------------------------------------------------------------------

async function setDataVersion(entry, version) {
  await stopEntry(entry);
  writeD1(entry, `UPDATE central_meta SET value = '${version}' WHERE key = 'data_version'`);
  await restartEntry(entry, version === 1 ? {} : { DEV_DATA_VERSION: version });
}

async function stageBehind(ctx) {
  const { engine, entry } = ctx;
  const tag = (line) => `${line} (${engine})`;
  const app = ctx.app;
  await setDataVersion(entry, 2);
  await nudge(app);
  if (await expectBar(ctx, 'Update needed', tag, 40000)) {
    check(await app.evaluate(() => document.querySelector('.shell__tools > button.sc-barbtn') === null), tag('no new build waits: no Update in the bar'));
    await measureState(ctx, 'behindA');
  }
  await setDataVersion(entry, 1);
  await nudge(app);
}


// ---- device U: a service worker that finds a new build, so Update stands in the bar -------------------------------------------

const useBuild = async (entry, dist) => {
  await stopEntry(entry);
  unlinkSync(path.join(entry.site, 'dist'));
  symlinkSync(dist, path.join(entry.site, 'dist'));
  await restartEntry(entry, entry.vars);
};

async function stageUpdate(ctx) {
  const { engine, browser } = ctx;
  const tag = (line) => `${line} (${engine})`;
  // A second entry of its own (a fresh local D1, so the things to look at are the ones made here) and a device whose service
  // worker stays: WebKit contexts of the walk block it, and without it Update never shows (plan 17-14, deviation 1).
  const uEntry = await startEntry(`conform-${engine}-u`, process.env.PROBE_DIST, await freePort());
  const contexts = [];
  try {
    const distB = makeBuildB(`conform-${engine}`);
    const context = await browser.newContext({ viewport: VIEWPORT, ...COARSE });
    contexts.push(context);
    const page = await context.newPage();
    await joinDevice(page, `${uEntry.base}/notebook`);
    await page.waitForSelector('.shell', { timeout: 30000 });
    await settled(page);
    await within(30000, page.evaluate(() => navigator.serviceWorker.ready.then(() => true)), 'the worker becoming ready');
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 15000 });
    await page.waitForSelector('.shell__tools', { timeout: 20000 });
    await useBuild(uEntry, distB);
    await nudge(page);
    await waitForUpdate(page, 30000);
    const u = { ...ctx, entry: uEntry, app: page, a: { context, page } };
    check(await hasUpdate(page), tag('a new build waits: Update stands in the bar'));

    // Three changes waiting beside Update and Tools (c*0, o*): the sync lock held from a page that stays put.
    const holder = await holderPage(context, uEntry.base);
    let release = await holdSyncLock(holder);
    await changes(page, 0, 3);
    if (await expectBar(u, '3 changes waiting', tag)) {
      await measureState(u, 'waitingU3');
      // Tab from the wordmark: the item, then Update, then the tools (Search at 1366, Tools at 1024); under 724 the item, the page, then the tab row.
      const wide = await tabWalk(page, 3);
      check(wide[0].name.startsWith('This device') && wide[1].name === 'Update' && wide[2].name === 'Search', tag('Tab from the wordmark at 1366: the item, Update, Search'), JSON.stringify(wide));
      await page.setViewportSize({ width: 1024, height: 1024 });
      await sleep(250);
      const mid = await tabWalk(page, 3);
      check(mid[0].name.startsWith('This device') && mid[1].name === 'Update' && mid[2].name === 'Tools', tag('Tab from the wordmark at 1024: the item, Update, Tools'), JSON.stringify(mid));
      await page.setViewportSize({ width: 600, height: 700 });
      await sleep(250);
      const narrow = await tabWalk(page, 80);
      const marks = narrow.map((step) => step.landmark).join(' ');
      check(narrow[0].name.startsWith('This device') && /^header( main)+ nav/.test(marks), tag('Tab from the wordmark at 600: the item, the page, then the tab row'), JSON.stringify(narrow.map((step) => `${step.landmark}:${step.name}`)));
      await page.setViewportSize({ width: 1366, height: 1024 });
    }
    await release();
    await nudge(page);
    await expectBar(u, 'Up to date', tag, 40000);

    // Three things to look at and twelve changes waiting (c*1, k*).
    await setAside(uEntry, page, 3);
    await expectBar(u, '3 things to look at', tag, 40000);
    release = await holdSyncLock(holder);
    await changes(page, 0, 8);
    for (const target of BATCHES) await amendBatch(page, uEntry.base, TASTING, `conform ${target.batch}`, target);
    await waitForUpdate(page, 20000).catch(() => {});
    if (await expectBar(u, '3 things to look at · 12 waiting', tag, 30000)) {
      await measureState(u, 'lookU');
      await nameAtWidths(u, tag, 'This device, 3 things to look at · 12 waiting');
    }
    await release();
    await nudge(page);
    await expectBar(u, '3 things to look at', tag, 60000);

    // Behind the central store with the new build waiting: Update needed beside Update (st8), then one change (uS1, p1b, p1c).
    await setDataVersion(uEntry, 2);
    await nudge(page);
    if (await expectBar(u, 'Update needed', tag, 40000)) {
      await measureState(u, 'behindU');
      await changes(page, 0, 1);
      if (await expectBar(u, 'Update needed · 1 waiting', tag, 30000)) await measureState(u, 'behindU1');
    }

    // A device with no copy opened at a store that is ahead: the Update needed panel, before and after the new build arrives (pp1, pp2).
    await useBuild(uEntry, DIST);
    const tContext = await browser.newContext({ viewport: VIEWPORT, ...COARSE });
    contexts.push(tContext);
    const tPage = await tContext.newPage();
    await tPage.goto(`${uEntry.base}/`, { waitUntil: 'load', timeout: 30000 });
    await tPage.getByRole('heading', { level: 1, name: 'Update needed', exact: true }).waitFor({ timeout: 30000 });
    await within(30000, tPage.evaluate(() => navigator.serviceWorker.ready.then(() => true)), 'the worker becoming ready');
    await tPage.reload({ waitUntil: 'load' });
    await tPage.getByRole('heading', { level: 1, name: 'Update needed', exact: true }).waitFor({ timeout: 30000 });
    const t = { ...u, app: tPage };
    await measureState(t, 'tooOld');
    await useBuild(uEntry, distB);
    await nudge(tPage);
    await waitForUpdate(tPage, 30000);
    await measureState(t, 'tooOldBuild');
  } finally {
    for (const context of contexts) await context.close().catch(() => {});
    await stopEntry(uEntry).catch((error) => fail(tag(error.message)));
  }
}

// ---- one engine -------------------------------------------------------------------------------------------------------

async function conformEngine(engine, launcher, launchOptions) {
  const tag = (line) => `${line} (${engine})`;
  const port = await freePort();
  let entry = null;
  let browser = null;
  try {
    entry = await startEntry(`conform-${engine}`, process.env.PROBE_DIST, port);
    browser = await launcher.launch(launchOptions);
    const boardContext = await browser.newContext({ viewport: { width: 1366, height: 1024 }, ...COARSE });
    const { a, b } = await joinCoarsePair(browser, entry.base);
    check(await a.page.evaluate(() => matchMedia('(pointer: coarse)').matches), tag('the app has a coarse pointer'));
    const ctx = { engine, entry, browser, boardContext, boardPages: {}, app: a.page, a, b };
    await stage(ctx, 'bar', () => stageBar(ctx));
    await stage(ctx, 'checks', () => stageChecks(ctx));
    await stage(ctx, 'notices', () => stageNotices(ctx));
    await stage(ctx, 'look', () => stageLook(ctx));
    await stage(ctx, 'held', () => stageHeld(ctx));
    await stage(ctx, 'behind', () => stageBehind(ctx));
    await stage(ctx, 'update', () => stageUpdate(ctx));
    void [bodyText, amendBatch, failedApi, hasUpdate, makeBuildB, openPen, poll, readBar, readBlock, readNotice, readRegion, saveOverWithGrams, waitForUpdate, idbDelete, idbPatchDevice, idbPutAll, setAside, openRecipe];
    await boardContext.close();
    await a.context.close();
    await b.context.close();
  } catch (error) {
    fail(tag(`conform threw: ${error.stack ?? error.message}`));
  } finally {
    await browser?.close().catch(() => {});
    if (entry) await stopEntry(entry).catch((error) => fail(tag(error.message)));
  }
}

const ENGINES = [
  ['webkit', webkit, {}],
  ['chrome', chromium, { channel: 'chrome' }],
].filter(([name]) => !ONLY_ENGINE || ONLY_ENGINE === name);

try {
  for (const [engine, launcher, options] of ENGINES) await conformEngine(engine, launcher, options);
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
