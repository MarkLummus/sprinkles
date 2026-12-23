// 15-08: the side-by-side check of /privacy's storage line and of the arrival at #what-stays against sketch
// 020's board R3_Privacy (policy-storage-and-advice.html) (OFFL-03, D-09, D-10, sketch 018 decisions 42
// and 43). The board, markup and CSS included, is the acceptance target; conformance is the built page and
// the board measured side by side in Playwright WebKit and then in desktop Chrome (the installed Google
// Chrome, channel 'chrome') at 1366 by 1024 with a coarse pointer, never prose or a test count. Neither
// engine is the iPad: every result here is device-unverified until plan 15-10's rows.
//
// From plan 15-08 on this is the check for the policy page; Phase 14's 14-policy-conform.mjs compared
// /privacy with sketch 019, which has no storage line. Plan 15-09 adds the Home Screen advice to this file:
// the advice on the policy page against R3_Privacy, and Home's foot line against R3_Home
// (home-advice-line.html, the second board, read here as HOME_BOARD).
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
// Plan 15-09 adds, per engine, under the iPad Safari tab's user agent:
//   4. The Home Screen advice, first bringing the board to the words Mark's answer to decision 12 recorded
//      (the json between the words-that-ship markers in 15-SPIKE.md), as 14-policy-conform.mjs brings its board
//      to D-22 and D-24: each advice element whose recorded text differs from the board's is replaced in the
//      board's DOM (NOTE board word <element> replaced by the recorded words), and the sentence on clearing
//      website data, where the board does not draw it (it does since 2026-12-22), is inserted after the closing
//      paragraph (NOTE board clearing paragraph inserted); a difference the board has no element for is a FAIL. All of that is done
//      before anything is measured, so the index walk and every later offset compare like for like. Then the
//      advice block, its Steps, its closing paragraph and the clearing paragraph are compared element by
//      element (PASS advice <element> <property>), with the 20px above the block (decision 42) and the next
//      heading's offset. The narrow-window sentence is not drawn: it is checked by its words and its place at
//      700 and at 724 and 1366 wide (PASS advice narrow ...).
//   5. Home's foot with the line (home-advice-line.html's Rest cell, and the page stage's foot rule): the
//      second link's box, words, face and colour, and the 20px between the two links' letters (PASS home line
//      <property>); a click on it arriving at /privacy#what-stays (PASS home line arrives).
//
// Output lines: PASS storage <state> <property> (<engine>); PASS arrival focused|under the bar|ring
// (<engine>); PASS arrival by hash change (<engine>); PASS selftest; FAIL ...; the last line is
// CONFORM PASS <n> elements, else CONFORM FAIL <m> lines. The self-test's own failing line is printed with a
// "selftest" prefix and is not counted. The build is read from PROBE_DIST and never written; no Vite server is
// started; the app is served on an ephemeral 127.0.0.1 port by 08-walk-server.mjs; every request to another
// origin is aborted; no service worker runs.
import { startServers } from '../../milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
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
const HOME_BOARD = path.join(REPO_ROOT, '.planning/sketches/020-offline-shell/home-advice-line.html');
const BOARD_FRAME_WIDTH = 900;

// The words that ship, read from the json between the words-that-ship markers in 15-SPIKE.md (Mark's answer to
// decision 12). Read here, never copied: the board is brought to these words before it is measured.
const SPIKE_RECORD = path.join(HERE, '15-SPIKE.md');
const between = (text, from, to) => {
  const a = text.indexOf(from);
  if (a < 0) return null;
  const b = text.indexOf(to, a + from.length);
  return b < 0 ? null : text.slice(a + from.length, b);
};
const recordedWords = () => {
  const block = between(readFileSync(SPIKE_RECORD, 'utf8'), '<!-- words-that-ship:start -->', '<!-- words-that-ship:end -->');
  const fence = String.fromCharCode(96).repeat(3);
  const json = block === null ? null : between(block, `${fence}json`, fence);
  if (json === null) throw new Error('15-SPIKE.md holds no json block between the words-that-ship markers');
  return JSON.parse(json);
};
const WORDS = recordedWords();
const IPAD_WORDS = WORDS.ipad;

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

// Bring the board's advice to the recorded words (plan 15-09). Runs in the board's page stage, before any
// measuring. Replaces only the advice elements whose text differs, inserts the clearing paragraph after the
// closing paragraph, and returns { notes } (what changed) or { fail } (a recorded difference the board has no
// element for). The board is the iPad's, so only the iPad's words are applied.
const PREPARE_BOARD = (rec) => {
  const root = document.querySelector('[data-measure="privacy"] .sc-read');
  if (!root) return { fail: 'no [data-measure="privacy"] .sc-read in the board' };
  const norm = (text) => (text ?? '').replace(/\s+/g, ' ').trim();
  const blocks = [...root.querySelectorAll(':scope > div.sc-advice')];
  if (blocks.length !== 2) return { fail: `the board's page stage holds ${blocks.length} div.sc-advice, not 2` };
  const advice = blocks[1];
  const title = advice.querySelector(':scope > h3.sc-h3');
  const sentence = advice.querySelector(':scope > p.sc-body');
  const ol = advice.nextElementSibling;
  if (!title || !sentence || !ol || !ol.matches('ol.sc-steps')) return { fail: 'the board advice is not a titled block followed by Steps' };
  const notes = [];
  if (norm(title.textContent) !== rec.title) {
    title.textContent = rec.title;
    notes.push('title');
  }
  if (norm(sentence.textContent) !== rec.sentence) {
    sentence.textContent = rec.sentence;
    notes.push('sentence');
  }
  const lis = [...ol.querySelectorAll(':scope > li.sc-step')];
  if (lis.length !== rec.steps.length) {
    return { fail: `the board has ${lis.length} steps and the record ${rec.steps.length}: no board element for the difference` };
  }
  for (let i = 0; i < lis.length; i += 1) {
    const lead = lis[i].querySelector('span.sc-step__lead');
    const words = lis[i].querySelector(':scope > p.sc-body');
    const tail = lead?.nextSibling;
    if (!lead || !words || !tail || tail.nodeType !== 3) return { fail: `board step ${i + 1} is not a lead span and its words` };
    if (norm(lead.textContent) !== rec.steps[i].lead) {
      lead.textContent = rec.steps[i].lead;
      notes.push(`step ${i + 1} lead`);
    }
    if (norm(tail.textContent) !== rec.steps[i].text) {
      tail.textContent = ` ${rec.steps[i].text}`;
      notes.push(`step ${i + 1} text`);
    }
  }
  const closing = ol.nextElementSibling;
  if (rec.closing === null) {
    // since 2026-12-22 the board draws the clearing paragraph itself, straight after the steps
    if (closing?.matches('p.sc-body') && norm(closing.textContent) === rec.clearing) return { notes };
    if (closing && closing.matches('p.sc-body')) return { fail: 'the record has no closing sentence and the board draws one: no way to bring the board to it' };
  } else {
    if (!closing || !closing.matches('p.sc-body')) return { fail: 'the record has a closing sentence and the board has no paragraph after the steps' };
    if (norm(closing.textContent) !== rec.closing) {
      closing.textContent = rec.closing;
      notes.push('closing');
    }
  }
  if (rec.clearing !== null) {
    const after = rec.closing === null ? ol : closing;
    const p = document.createElement('p');
    p.className = 'sc-body';
    p.textContent = rec.clearing;
    after.after(p);
    notes.push('clearing paragraph inserted');
  }
  return { notes };
};

// The advice block and what follows it, down to the next section heading: one record per element, so the
// board's and the app's compare index by index. The page stage's first div.sc-advice is the storage line.
const MEASURE_ADVICE = (rootSelector) => {
  const root = document.querySelector(rootSelector);
  if (!root) return { error: `no ${rootSelector}` };
  const norm = (text) => (text ?? '').replace(/\s+/g, ' ').trim();
  const blocks = [...root.querySelectorAll(':scope > div.sc-advice')];
  if (blocks.length !== 2) return { error: `expected 2 div.sc-advice (the storage line, the advice), found ${blocks.length}` };
  const advice = blocks[1];
  const rect = (el) => el.getBoundingClientRect();
  const NAMES = ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'color', 'margin-top', 'text-decoration-line'];
  const read = (el) => {
    const cs = getComputedStyle(el);
    const out = {};
    for (const name of NAMES) out[name] = cs.getPropertyValue(name);
    return out;
  };
  const items = [];
  const push = (key, el, prev, extra = {}) => {
    const r = rect(el);
    items.push({
      key,
      tag: `${el.tagName}.${[...el.classList].join('.')}`,
      text: norm(el.textContent),
      width: r.width,
      height: r.height,
      gapAbove: prev ? r.top - rect(prev).bottom : null,
      props: read(el),
      ...extra,
    });
  };
  const title = advice.querySelector(':scope > h3.sc-h3');
  const words = advice.querySelector(':scope > p.sc-body');
  if (!title || !words || advice.children.length !== 2) return { error: 'the advice is not one h3.sc-h3 over one p.sc-body' };
  push('block', advice, blocks[0]);
  push('block title', title, null);
  push('block sentence', words, title);
  let prev = advice;
  let el = advice.nextElementSibling;
  const after = ['closing', 'clearing'];
  let n = 0;
  while (el && !el.matches('h2')) {
    if (el.matches('ol.sc-steps')) {
      push('steps', el, prev, { role: el.getAttribute('role') });
      let prevLi = null;
      [...el.querySelectorAll(':scope > li.sc-step')].forEach((li, i) => {
        const num = li.querySelector(':scope > span.sc-step__n');
        const lead = li.querySelector('span.sc-step__lead');
        const p = li.querySelector(':scope > p.sc-body');
        push(`step ${i + 1}`, li, prevLi);
        push(`step ${i + 1} number`, num, null, { left: rect(num).left - rect(li).left, top: rect(num).top - rect(li).top });
        push(`step ${i + 1} lead`, lead, null, { left: rect(lead).left - rect(p).left });
        push(`step ${i + 1} words`, p, null, { left: rect(p).left - rect(li).left, top: rect(p).top - rect(li).top });
        prevLi = li;
      });
    } else if (el.matches('p.sc-body')) {
      push(after[n] ?? `paragraph ${n + 1}`, el, prev);
      n += 1;
    } else {
      return { error: `unexpected ${el.tagName}.${el.className} between the advice and the next heading` };
    }
    prev = el;
    el = el.nextElementSibling;
  }
  if (!el) return { error: 'no section heading after the advice' };
  const stays = [...root.querySelectorAll('h2.sc-h2')].find((h) => norm(h.textContent) === 'What stays on this device');
  push('next heading', el, prev, { offsetFromStays: stays ? rect(el).top - rect(stays).top : null });
  return { items };
};

// Where the narrow-window sentence stands, at the app's current width: the Body directly after the advice
// block when it is followed by the Steps, with its words.
const MEASURE_NARROW = () => {
  const root = document.querySelector('.sc-read');
  const norm = (text) => (text ?? '').replace(/\s+/g, ' ').trim();
  const blocks = root ? [...root.querySelectorAll(':scope > div.sc-advice')] : [];
  if (blocks.length < 2) return { error: 'no advice block' };
  const next = blocks[1].nextElementSibling;
  if (next && next.matches('p.sc-body') && next.nextElementSibling?.matches('ol.sc-steps')) {
    return { words: norm(next.textContent), beforeSteps: true, width: window.innerWidth };
  }
  return { words: null, beforeSteps: false, width: window.innerWidth, nextIsSteps: Boolean(next?.matches('ol.sc-steps')) };
};

// Home's foot: the paragraph's box and flex rule, and each link's box (relative to the paragraph), words,
// face, colour and ring. Run on the board's cell and on the app alike.
const MEASURE_FOOT = (selector) => {
  const p = document.querySelector(selector);
  if (!p) return { error: `no ${selector}` };
  const norm = (text) => (text ?? '').replace(/\s+/g, ' ').trim();
  const cs = getComputedStyle(p);
  const pr = p.getBoundingClientRect();
  const NAMES = [
    'display', 'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'color',
    'text-decoration-line', 'text-decoration-thickness', 'text-underline-offset',
    'outline-style', 'outline-width', 'outline-color', 'outline-offset', 'border-top-left-radius',
    'padding-left', 'padding-right', 'margin-left', 'margin-right',
  ];
  const links = [...p.querySelectorAll(':scope > a')].map((a) => {
    const r = a.getBoundingClientRect();
    const c = getComputedStyle(a);
    const props = {};
    for (const name of NAMES) props[name] = c.getPropertyValue(name);
    const after = getComputedStyle(a, '::after');
    return {
      text: norm(a.textContent),
      href: a.getAttribute('href'),
      tabindex: a.getAttribute('tabindex'),
      left: r.left - pr.left,
      right: r.right - pr.left,
      top: r.top - pr.top,
      width: r.width,
      height: r.height,
      props,
      hit: { width: parseFloat(after.width), height: parseFloat(after.height) },
    };
  });
  return {
    p: {
      height: pr.height,
      display: cs.display,
      flexWrap: cs.getPropertyValue('flex-wrap'),
      columnGap: cs.getPropertyValue('column-gap'),
      rowGap: cs.getPropertyValue('row-gap'),
      marginTop: cs.marginTop,
      marginRight: cs.marginRight,
      marginBottom: cs.marginBottom,
      marginLeft: cs.marginLeft,
    },
    links,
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

// The advice, element by element: one row per property, named `<element> <property>` (the lines after
// "PASS advice ").
function compareAdvice(board, app) {
  const rows = [];
  if (board.items.length !== app.items.length) {
    rows.push(['element count', false, `board=${board.items.map((i) => i.key).join(', ')} app=${app.items.map((i) => i.key).join(', ')}`]);
    return rows;
  }
  board.items.forEach((b, i) => {
    const a = app.items[i];
    const k = b.key;
    if (b.key !== a.key) {
      rows.push([`${k} order`, false, `board has "${b.key}" where the app has "${a.key}"`]);
      return;
    }
    rows.push([`${k} element`, b.tag === a.tag, `board=${b.tag} app=${a.tag}`]);
    rows.push([`${k} text`, b.text === a.text, `board="${b.text}" app="${a.text}"`]);
    rows.push([`${k} width`, near(b.width, a.width), `board=${b.width.toFixed(2)} app=${a.width.toFixed(2)}`]);
    rows.push([`${k} height`, near(b.height, a.height), `board=${b.height.toFixed(2)} app=${a.height.toFixed(2)}`]);
    if (b.gapAbove !== null) rows.push([`${k} gap above`, near(b.gapAbove, a.gapAbove), `board=${b.gapAbove.toFixed(2)} app=${a.gapAbove?.toFixed?.(2)}`]);
    for (const name of ['left', 'top', 'offsetFromStays']) {
      if (b[name] !== undefined && b[name] !== null) rows.push([`${k} ${name}`, near(b[name], a[name]), `board=${b[name].toFixed(2)} app=${a[name]?.toFixed?.(2)}`]);
    }
    if (b.role !== undefined) rows.push([`${k} role`, b.role === a.role, `board=${b.role} app=${a.role}`]);
    for (const name of Object.keys(b.props)) rows.push([`${k} ${name}`, sameValue(b.props[name], a.props[name]), `board=${b.props[name]} app=${a.props[name]}`]);
  });
  return rows;
}

// One Home link, board against app: its words, box (relative to the paragraph), face, colour, ring and the
// unseen hit area behind it. Rows are named `<name> <property>`.
function compareLink(name, b, a) {
  const rows = [];
  if (!b || !a) return [[`${name} present`, false, `board=${Boolean(b)} app=${Boolean(a)}`]];
  rows.push([`${name} text`, b.text === a.text, `board="${b.text}" app="${a.text}"`]);
  rows.push([`${name} href`, b.href === a.href, `board=${b.href} app=${a.href}`]);
  rows.push([`${name} tabindex`, b.tabindex === a.tabindex, `board=${b.tabindex} app=${a.tabindex}`]);
  for (const key of ['left', 'top', 'width', 'height']) rows.push([`${name} ${key}`, near(b[key], a[key]), `board=${b[key].toFixed(2)} app=${a[key].toFixed(2)}`]);
  for (const key of Object.keys(b.props)) rows.push([`${name} ${key}`, sameValue(b.props[key], a.props[key]), `board=${b.props[key]} app=${a.props[key]}`]);
  rows.push([`${name} hit area height`, near(b.hit.height, a.hit.height) && a.hit.height >= 44 - LENGTH_TOLERANCE, `board=${b.hit.height} app=${a.hit.height} (at least 44)`]);
  rows.push([`${name} hit area width`, near(b.hit.width, a.hit.width), `board=${b.hit.width} app=${a.hit.width}`]);
  return rows;
}

// The two links together: the 20px between their letters (the link's own 4px of room on each side
// included) and the hit areas not meeting, board against app.
function compareTwoLinks(board, app) {
  const rows = [];
  const letters = (foot) => {
    const [one, two] = foot.links;
    const pad = (link, side) => parseFloat(link.props[`padding-${side}`]);
    return two.left + pad(two, 'left') - (one.right - pad(one, 'right'));
  };
  const hits = (foot) => {
    const [one, two] = foot.links;
    return two.left + two.width / 2 - two.hit.width / 2 - (one.left + one.width / 2 + one.hit.width / 2);
  };
  const bl = letters(board);
  const al = letters(app);
  rows.push(['line letters gap', near(bl, al) && near(al, 20), `board=${bl.toFixed(2)} app=${al.toFixed(2)} (20 drawn)`]);
  const bh = hits(board);
  const ah = hits(app);
  rows.push(['line hit areas do not meet', near(bh, ah) && ah > 0, `board=${bh.toFixed(2)} app=${ah.toFixed(2)} (gap, above 0)`]);
  return rows;
}

// The foot paragraph's own rule: the flex row with its gaps, margin kept.
function compareFootRule(board, app) {
  const rows = [];
  for (const key of ['display', 'flexWrap', 'columnGap', 'rowGap', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft']) {
    rows.push([`line rule ${key}`, sameValue(board.p[key], app.p[key]), `board=${board.p[key]} app=${app.p[key]}`]);
  }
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
  async function barrier(page, url, { appSelector, needsAdvice, gone = null }) {
    try {
      if (appSelector) {
        await page.waitForFunction(
          ([selector, goneSelector]) =>
            document.querySelector(selector) && !document.querySelector('.app-boot') && !(goneSelector && document.querySelector(goneSelector)),
          [appSelector, gone],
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
  const standIn = ({ storage, safari, ua, touch, standalone }) => {
    const define = (name, value) => Object.defineProperty(navigator, name, { get: () => value, configurable: true });
    define('platform', 'MacIntel');
    define('maxTouchPoints', touch);
    define('standalone', standalone);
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

  // touch 5 and not standalone is the iPad; touch 0 is the Mac; standalone is a Home Screen app. `width`
  // sets the window's width before the app loads (the narrow-window sentence); `gone` is a selector that
  // must have left the page before measuring (Home's loading line).
  async function openApp(
    route,
    { storage, safari, appSelector = '.sc-read', needsAdvice = true, touch = 5, standalone = false, width = null, gone = null },
  ) {
    const url = `${servers.appUrl}${route}`;
    const page = await context.newPage();
    if (width !== null) await page.setViewportSize({ width, height: VIEWPORT.height });
    await page.addInitScript(standIn, { storage, safari, ua: safari ? IPAD_SAFARI_UA : CHROME_UA, touch, standalone });
    await page.goto(url, { waitUntil: 'load' });
    await barrier(page, url, { appSelector, needsAdvice, gone });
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
  // The advice (plan 15-09): the board is brought to the recorded words first, each change with a NOTE line, and
  // only then measured, so every element compares like for like.
  const noteLines = (notes) => {
    for (const note of notes) {
      if (note === 'clearing paragraph inserted') console.log(tag('NOTE board clearing paragraph inserted'));
      else console.log(tag(`NOTE board word ${note} replaced by the recorded words`));
    }
  };
  let boardAdvice = null;
  {
    const prepared = await boardPage.evaluate(PREPARE_BOARD, IPAD_WORDS);
    if (prepared.fail) out(tag(`FAIL board advice: ${prepared.fail}`));
    else {
      noteLines(prepared.notes);
      await frames(boardPage);
      const measured = await boardPage.evaluate(MEASURE_ADVICE, '[data-measure="privacy"] .sc-read');
      if (measured.error) out(tag(`FAIL board advice: ${measured.error}`));
      else boardAdvice = measured;
    }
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

  // ---- 4. the Home Screen advice, in a Safari tab on the iPad ----
  const report = (prefix, rows) => {
    for (const [name, ok, detail] of rows) {
      if (ok) pass(tag(`PASS ${prefix} ${name}`));
      else out(tag(`FAIL ${prefix} ${name}: ${detail}`));
    }
  };
  {
    const page = await openApp('/privacy', { storage: 'refused', safari: true });
    const app = await page.evaluate(MEASURE_ADVICE, '.sc-read');
    if (!boardAdvice) out(tag('FAIL advice: the board was not measured'));
    else if (app.error) out(tag(`FAIL advice: app ${app.error}`));
    else {
      report('advice', compareAdvice(boardAdvice, app));
      const block = app.items.find((item) => item.key === 'block');
      if (near(block.gapAbove, 20)) pass(tag('PASS advice 20px above the advice block (decision 42)'));
      else out(tag(`FAIL advice 20px above the advice block: ${block.gapAbove}`));
      const heard = app.items.filter((item) => item.key.endsWith(' lead')).map((item) => item.text);
      const wanted = IPAD_WORDS.steps.map((step) => step.lead);
      if (JSON.stringify(heard) === JSON.stringify(wanted)) pass(tag('PASS advice step leads keep their full stops'));
      else out(tag(`FAIL advice step leads: ${JSON.stringify(heard)} is not ${JSON.stringify(wanted)}`));
    }
    await page.close();
  }

  // ---- 4b. the narrow-window sentence: its words and its place, not a box (the board does not draw it) ----
  {
    const seen = {};
    for (const width of [700, 724, VIEWPORT.width]) {
      const page = await openApp('/privacy', { storage: 'refused', safari: true, width });
      seen[width] = await page.evaluate(MEASURE_NARROW);
      await page.close();
    }
    const narrow = IPAD_WORDS.narrow;
    if (narrow === null) {
      const none = Object.values(seen).every((m) => !m.error && !m.beforeSteps && m.nextIsSteps);
      if (none) pass(tag('PASS advice narrow left out at every width (narrow is null)'));
      else out(tag(`FAIL advice narrow left out: ${JSON.stringify(seen)}`));
    } else {
      const below = seen[700];
      if (below && !below.error && below.beforeSteps && below.words === narrow) pass(tag('PASS advice narrow shows below 724'));
      else out(tag(`FAIL advice narrow shows below 724: ${JSON.stringify(below)}`));
      const above = [seen[724], seen[VIEWPORT.width]];
      if (above.every((m) => m && !m.error && !m.beforeSteps && m.nextIsSteps)) pass(tag('PASS advice narrow absent at 724 and above'));
      else out(tag(`FAIL advice narrow absent at 724 and above: ${JSON.stringify(above)}`));
    }
  }

  // ---- 5. Home's foot with the line, against home-advice-line.html ----
  const homeBoardUrl = pathToFileURL(HOME_BOARD).href;
  const homeBoardPage = await context.newPage();
  await homeBoardPage.goto(homeBoardUrl, { waitUntil: 'load' });
  await barrier(homeBoardPage, homeBoardUrl, { appSelector: null, needsAdvice: false });
  const boardCell = async (label) => {
    const marked = await homeBoardPage.evaluate((wanted) => {
      for (const old of document.querySelectorAll('[data-conform-foot]')) old.removeAttribute('data-conform-foot');
      const cell = [...document.querySelectorAll('div.lb-row div.lb-cell')].find((c) => c.querySelector('.lb-tag')?.textContent.trim() === wanted);
      const foot = cell?.querySelector('p.home__foot');
      if (!foot) return false;
      foot.setAttribute('data-conform-foot', 'y');
      return true;
    }, label);
    if (!marked) return { error: `no board cell tagged "${label}"` };
    return homeBoardPage.evaluate(MEASURE_FOOT, '[data-conform-foot]');
  };
  const boardFootRest = await boardCell('Rest');
  const boardFootPressed = await boardCell('Pressed · underline 2px');
  const boardFootFocus = await boardCell('Focus · ink ring, 4px corner');
  const boardFootWithout = await boardCell('Mac, Home Screen app, any other browser · as approved');
  const boardFootStage = await homeBoardPage.evaluate(MEASURE_FOOT, '[data-measure="home"] p.home__foot');
  await homeBoardPage.close();

  {
    const page = await openApp('/', { storage: 'refused', safari: true, appSelector: '.home__foot', needsAdvice: false, gone: '.home__loading' });
    const foot = await page.evaluate(MEASURE_FOOT, '.home__foot');
    if (boardFootRest.error) out(tag(`FAIL home line: board ${boardFootRest.error}`));
    else if (boardFootStage.error) out(tag(`FAIL home line: board ${boardFootStage.error}`));
    else if (foot.error) out(tag(`FAIL home line: app ${foot.error}`));
    else if (boardFootRest.links.length !== 2 || foot.links.length !== 2) {
      out(tag(`FAIL home line: ${boardFootRest.links.length} links on the board, ${foot.links.length} in the app, wanted 2`));
    } else {
      report('home', compareLink('policy link', boardFootRest.links[0], foot.links[0]));
      report('home', compareLink('line', boardFootRest.links[1], foot.links[1]));
      report('home', compareTwoLinks(boardFootRest, foot));
      report('home', compareFootRule(boardFootStage, foot));
      if (near(boardFootRest.p.height, foot.p.height)) pass(tag('PASS home line foot height'));
      else out(tag(`FAIL home line foot height: board=${boardFootRest.p.height} app=${foot.p.height}`));
    }
    // A click on the line arrives at /privacy#what-stays with the section heading focused.
    await page.click('.home__foot a[href="/privacy#what-stays"]');
    const arrived = await page
      .waitForFunction(
        () => location.pathname === '/privacy' && location.hash === '#what-stays' && document.activeElement?.id === 'what-stays',
        null,
        { timeout: 5000 },
      )
      .then(
        () => true,
        () => false,
      );
    if (arrived) {
      const state = await page.evaluate(() => ({
        heading: document.activeElement.textContent.trim(),
        advice: [...document.querySelectorAll('.sc-read .sc-advice .sc-h3')].map((h) => h.textContent.trim()),
      }));
      if (state.heading === HEADING && state.advice.includes(IPAD_WORDS.title)) pass(tag('PASS home line arrives'));
      else out(tag(`FAIL home line arrives: heading "${state.heading}", blocks ${JSON.stringify(state.advice)}`));
    } else {
      const where = await page.evaluate(() => `${location.pathname}${location.hash} on ${document.activeElement?.tagName}#${document.activeElement?.id}`);
      out(tag(`FAIL home line arrives: ${where}`));
    }
    await page.close();
  }

  // ---- 6. the line pressed and focused, against the board's Pressed and Focus cells ----
  const homeOpts = { storage: 'refused', safari: true, appSelector: '.home__foot', needsAdvice: false, gone: '.home__loading' };
  const LINE = '.home__foot a[href="/privacy#what-stays"]';
  {
    // Pressed: the mouse held down on the line (the underline goes to 2px), then let go away from it.
    const page = await openApp('/', homeOpts);
    // Home runs past the window at 1366 by 1024, so the foot is scrolled into view before the mouse goes to it.
    await page.locator(LINE).scrollIntoViewIfNeeded();
    const box = await page.locator(LINE).boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await frames(page);
    const foot = await page.evaluate(MEASURE_FOOT, '.home__foot');
    await page.mouse.move(2, 2);
    await page.mouse.up();
    if (boardFootPressed.error) out(tag(`FAIL home line pressed: board ${boardFootPressed.error}`));
    else if (foot.error || foot.links.length !== 2) out(tag(`FAIL home line pressed: app ${foot.error ?? `${foot.links.length} links`}`));
    else report('home', compareLink('line pressed', boardFootPressed.links[1], foot.links[1]));
    await page.close();
  }

  {
    // Focus: Tab from the policy link lands on the line (the ink ring, 4px corner).
    const page = await openApp('/', homeOpts);
    await page.locator('.home__foot a[href="/privacy"]').focus();
    await page.keyboard.press('Tab');
    await frames(page);
    const reached = await page.evaluate(() => {
      const el = document.activeElement;
      return { href: el?.getAttribute?.('href') ?? null, visible: Boolean(el?.matches?.(':focus-visible')) };
    });
    if (reached.href === '/privacy#what-stays') pass(tag('PASS tab reaches the advice line'));
    else out(tag(`FAIL tab reaches the advice line: the active element is ${reached.href}`));
    const foot = await page.evaluate(MEASURE_FOOT, '.home__foot');
    if (!reached.visible) out(tag('FAIL home line focus: the line is not :focus-visible after Tab'));
    if (boardFootFocus.error) out(tag(`FAIL home line focus: board ${boardFootFocus.error}`));
    else if (foot.error || foot.links.length !== 2) out(tag(`FAIL home line focus: app ${foot.error ?? `${foot.links.length} links`}`));
    else report('home', compareLink('line focus', boardFootFocus.links[1], foot.links[1]));
    await page.close();
  }

  // ---- 7. where the line does not show: the Mac's Safari tab and the iPad's Home Screen app ----
  for (const [variant, extra] of [
    ['mac', { touch: 0 }],
    ['standalone iPad', { touch: 5, standalone: true }],
  ]) {
    const page = await openApp('/', { ...homeOpts, ...extra });
    const foot = await page.evaluate(MEASURE_FOOT, '.home__foot');
    if (boardFootWithout.error) out(tag(`FAIL home foot without the line (${variant}): board ${boardFootWithout.error}`));
    else if (foot.error) out(tag(`FAIL home foot without the line (${variant}): app ${foot.error}`));
    else if (foot.links.length !== 1 || boardFootWithout.links.length !== 1) {
      out(tag(`FAIL home foot without the line (${variant}): ${foot.links.length} links in the app, ${boardFootWithout.links.length} on the board, wanted 1`));
    } else {
      report(`home foot without the line (${variant})`, compareLink('policy link', boardFootWithout.links[0], foot.links[0]));
      if (near(boardFootWithout.p.height, foot.p.height)) pass(tag(`PASS home foot without the line (${variant}) box height`));
      else out(tag(`FAIL home foot without the line (${variant}) box height: board=${boardFootWithout.p.height} app=${foot.p.height}`));
      report(`home foot without the line (${variant})`, compareFootRule(boardFootStage, foot).filter(([name]) => name === 'line rule marginTop').map(([, ok, detail]) => ['margin above', ok, detail]));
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

  // The gap between Home's two links moved by 1px (the line's own -4px margin made -3px) must be reported.
  if (SELFTEST) {
    const page = await openApp('/', homeOpts);
    await page.evaluate((selector) => {
      document.querySelector(selector).style.marginLeft = '-3px';
    }, LINE);
    await frames(page);
    const moved = await page.evaluate(MEASURE_FOOT, '.home__foot');
    const hit = moved.links?.length === 2 ? compareTwoLinks(boardFootRest, moved).find(([name, ok]) => name === 'line letters gap' && !ok) : null;
    if (hit) {
      console.log(tag(`selftest expected FAIL home line letters gap: ${hit[2]}`));
      console.log(tag('PASS selftest home gap moved by 1px'));
    } else {
      out(tag('FAIL selftest: a gap between the two links moved by 1px was not reported'));
    }
    await page.close();
  }

  // The board's substitution, driven: a record with a changed sentence and a changed step reaches the board's
  // DOM, each with its NOTE, and a record with a step the board has no element for is refused.
  if (SELFTEST) {
    const changed = {
      ...IPAD_WORDS,
      sentence: `${IPAD_WORDS.sentence} (selftest)`,
      steps: IPAD_WORDS.steps.map((step, i) => (i === 1 ? { ...step, text: `${step.text} (selftest)` } : step)),
    };
    const page = await context.newPage();
    await page.goto(boardUrl, { waitUntil: 'load' });
    await barrier(page, boardUrl, { appSelector: null, needsAdvice: false });
    const result = await page.evaluate(PREPARE_BOARD, changed);
    await frames(page);
    const measured = await page.evaluate(MEASURE_ADVICE, '[data-measure="privacy"] .sc-read');
    const sentence = measured.items?.find((item) => item.key === 'block sentence')?.text;
    const stepWords = measured.items?.find((item) => item.key === 'step 2 words')?.text;
    const replaced = result.notes?.includes('sentence') && result.notes.includes('step 2 text') && !result.notes.includes('step 1 text');
    if (replaced && sentence === changed.sentence && stepWords === `${changed.steps[1].lead} ${changed.steps[1].text}`) {
      console.log(tag('PASS selftest board words replaced by the recorded words'));
    } else {
      out(tag(`FAIL selftest board substitution: notes ${JSON.stringify(result.notes)}, sentence "${sentence}", step 2 "${stepWords}"`));
    }
    await page.close();
    const page2 = await context.newPage();
    await page2.goto(boardUrl, { waitUntil: 'load' });
    await barrier(page2, boardUrl, { appSelector: null, needsAdvice: false });
    const refused = await page2.evaluate(PREPARE_BOARD, { ...IPAD_WORDS, steps: [...IPAD_WORDS.steps, { lead: 'Extra.', text: 'A step the board does not draw.' }] });
    if (refused.fail) {
      console.log(tag(`selftest expected FAIL board advice: ${refused.fail}`));
      console.log(tag('PASS selftest board refuses a difference it has no element for'));
    } else {
      out(tag('FAIL selftest: a recorded step the board has no element for was not refused'));
    }
    await page2.close();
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
