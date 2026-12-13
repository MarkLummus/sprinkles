// 13-03: the side-by-side board engine for phase 13 (D-01: the sketch 018 boards, markup and CSS
// included, are the acceptance target; conformance is the built /components page and the boards
// measured side by side in Playwright WebKit at 1366, never prose or a test count). Playwright
// WebKit is not the iPad: every result here is device-unverified.
//
// Usage from the repo root:
//   PROBE_DIST=<scratch build> node .planning/phases/13-the-component-library/13-board-check.mjs \
//     <spec.mjs> [<spec.mjs> ...] [--selftest] [--complete] [--evidence <dir>] [--engine webkit|chrome]
//
// --engine (Phase 16, plan 16-04): webkit by default, so every earlier caller runs as it did; chrome launches
// playwright-core's chromium with { channel: 'chrome' }, the installed Google Chrome, as 15-offer-conform.mjs
// does. The BOARD line names the engine; a FAIL line is followed by none, so a caller greps the line it needs.
//
// The contract is the one written in 13-03-PLAN.md ("The engine contract") and staged across plan
// 13-03 (loading, the ready barrier, the two contexts, the spec reading, the stills, live rest,
// self-tests (a) and (b)) and plan 13-11 (live hover, pressed and focus, self-test (c), --complete and
// --evidence).
//
// A spec may carry `words: [{ from, to, count, reason }]` (Phase 14.1, D-10): after a board page has loaded
// and before anything on it is measured, each `from` is counted in the page's text nodes; when it is there
// exactly `count` times it is replaced by `to` in those text nodes (never textContent or innerHTML, so
// elements and classes stay), and the line NOTE words <stem>: "<from>" -> "<to>" in <count> places: <reason>
// is printed; otherwise the line FAIL spec <stem> board words moved: ... stops the run.
//
// Output lines: PASS <stem> "<title>" #<i> <tag>; PASS live <id> <state>; PASS selftest ...;
// NOTE skip ...; NOTE selftest live ...; FAIL ...; the last line is BOARD PASS <n> cells, <m> live, else
// BOARD FAIL. The build is read from PROBE_DIST and never written; no Vite server is started; the
// app is served on an ephemeral 127.0.0.1 port by 08-walk-server.mjs; every request to another
// origin is aborted.
import { startServers } from '../../milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs';
import { existsSync, mkdirSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// .planning/phases/13-the-component-library/ -> phases/ -> .planning/ -> repo root
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');

const NPX_CACHE_CORE = '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
const APP_CORE = path.join(REPO_ROOT, 'app', 'node_modules', 'playwright-core', 'index.mjs');
const PLAYWRIGHT_CORE = process.env.PLAYWRIGHT_CORE ?? (existsSync(APP_CORE) ? APP_CORE : NPX_CACHE_CORE);
if (!existsSync(PLAYWRIGHT_CORE)) {
  console.log(`FAIL playwright-core not found at ${PLAYWRIGHT_CORE}`);
  process.exit(1);
}

const USAGE =
  'Usage: PROBE_DIST=<dist> node 13-board-check.mjs <spec.mjs> [<spec.mjs> ...] [--selftest] [--complete] [--evidence <dir>] [--engine webkit|chrome]';
const argv = process.argv.slice(2);
const SELFTEST = argv.includes('--selftest');
const COMPLETE = argv.includes('--complete');
const evidenceAt = argv.indexOf('--evidence');
const EVIDENCE = evidenceAt >= 0;
const engineAt = argv.indexOf('--engine');
const ENGINE = engineAt >= 0 ? argv[engineAt + 1] : 'webkit';
if (engineAt >= 0 && !['webkit', 'chrome'].includes(ENGINE)) {
  console.error(USAGE);
  process.exit(1);
}
const SPEC_FILES = argv.filter(
  (arg, i) => !arg.startsWith('--') && !(EVIDENCE && i === evidenceAt + 1) && !(engineAt >= 0 && i === engineAt + 1),
);
if (SPEC_FILES.length === 0) {
  console.error(USAGE);
  process.exit(1);
}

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

// --evidence writes PNGs only into the directory its caller names, never into the build it reads.
let EVIDENCE_DIR = null;
if (EVIDENCE) {
  if (!argv[evidenceAt + 1] || argv[evidenceAt + 1].startsWith('--')) {
    console.log('FAIL --evidence needs a directory');
    process.exit(1);
  }
  EVIDENCE_DIR = path.resolve(argv[evidenceAt + 1]);
  const inside = (child, parent) => child === parent || child.startsWith(`${parent}${path.sep}`);
  for (const guarded of [DIST, APP_DIST, realOf(DIST), realOf(APP_DIST)]) {
    if (inside(EVIDENCE_DIR, guarded) || inside(realOf(EVIDENCE_DIR), guarded)) {
      console.log(`FAIL --evidence directory ${EVIDENCE_DIR} is inside ${guarded}: write evidence to a scratch folder`);
      process.exit(1);
    }
  }
  mkdirSync(EVIDENCE_DIR, { recursive: true });
}

const { webkit, chromium } = await import(pathToFileURL(PLAYWRIGHT_CORE).href);

const VIEWPORT = { width: 1366, height: 1024 };
const GEOMETRY_TOLERANCE = 1; // boxes, offsets, a link's or the Word's ::after
const LENGTH_TOLERANCE = 0.01; // every other computed length
const SKIP_CHECKS = ['width', 'height', 'offset'];

let failCount = 0;
const out = (line) => {
  if (line.startsWith('FAIL')) failCount += 1;
  console.log(line);
};

// The spec files.
const specs = [];
for (const file of SPEC_FILES) {
  const spec = (await import(pathToFileURL(path.resolve(file)).href)).default;
  for (const section of spec.sections) {
    for (const skip of section.skips ?? []) {
      if (!SKIP_CHECKS.includes(skip.check)) {
        out(`FAIL spec ${spec.stem} "${section.title}": skip check "${skip.check}" is not width, height or offset`);
        process.exit(1);
      }
    }
  }
  (spec.words ?? []).forEach((word, i) => {
    const valid =
      typeof word.from === 'string' && word.from !== '' && typeof word.to === 'string' &&
      Number.isInteger(word.count) && word.count >= 1 && typeof word.reason === 'string' && word.reason !== '';
    if (!valid) {
      out(`FAIL spec ${spec.stem}: words entry ${i} needs from, to, count and reason`);
      process.exit(1);
    }
  });
  specs.push(spec);
}

// ---------------------------------------------------------------------------
// In the page: the one measuring function, run on a board and on the app page alike. It is
// self-contained because Playwright serialises it.
// ---------------------------------------------------------------------------
const MEASURE = (arg) => {
  const PROPS = [
    'display', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing',
    'color', 'background-color',
    'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
    'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style',
    'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
    'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
    'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'outline-style', 'outline-width', 'outline-color', 'outline-offset',
    'text-decoration-line', 'text-decoration-thickness', 'text-underline-offset', 'white-space',
  ];
  const SVG_ATTRS = ['d', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2'];
  const libClasses = (el) => [...el.classList].filter((c) => c.startsWith('sc-'));
  // The specimen helpers the page draws with cp- classes are not library elements. .sc-amended is sketch 018's
  // scoping wrapper for the amendment's rules (snapshotted 2026-11-30), not a library element.
  const isLib = (el) => libClasses(el).length > 0 && !el.matches('.sc-words, .sc-bars, .sc-amended');
  const collapse = (s) => (s ?? '').replace(/\s+/g, ' ').trim();

  const libraryElements = (root, includeRoot) => {
    if (arg.elementsSel) {
      const found = [...root.querySelectorAll(arg.elementsSel)];
      if (includeRoot && root.matches(arg.elementsSel)) found.unshift(root);
      return found;
    }
    const found = [...root.querySelectorAll('*')].filter(isLib);
    if (includeRoot && isLib(root)) found.unshift(root);
    return found;
  };

  const describe = (el, origin) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    // sc-ring is the focus ring's class (base.css), not part of a piece's drawing. The app's controls carry
    // it and the older boards' markup does not, so the page side always left it out; the round-3 amendment's
    // markup (Phase 15) is written as the built component writes it, so the board side leaves it out too.
    const classes = libClasses(el).filter((c) => c !== 'sc-ring');
    const props = {};
    for (const name of PROPS) props[name] = cs.getPropertyValue(name);
    const d = {
      tag: el.tagName.toLowerCase(),
      classes: classes.sort(),
      text: el.textContent.trim(),
      box: { width: r.width, height: r.height, x: r.left - origin.left, y: r.top - origin.top },
      props,
      after: null,
      svg: null,
      skipHits: (arg.skipSels ?? []).map((sel) => el.matches(sel)),
    };
    if (el.classList.contains('sc-link')) {
      const a = getComputedStyle(el, '::after');
      d.after = {
        width: a.getPropertyValue('width'),
        height: a.getPropertyValue('height'),
        top: a.getPropertyValue('top'),
        left: a.getPropertyValue('left'),
      };
    }
    if (d.tag === 'svg') {
      d.svg = {
        viewBox: el.getAttribute('viewBox'),
        fill: el.getAttribute('fill'),
        stroke: el.getAttribute('stroke'),
        strokeWidth: el.getAttribute('stroke-width'),
        children: [...el.children].map((c) => ({
          tag: c.tagName.toLowerCase(),
          attrs: Object.fromEntries(SVG_ATTRS.map((a) => [a, collapse(c.getAttribute(a))])),
        })),
      };
    }
    return d;
  };

  const measureRoot = (root, includeRoot) => {
    const list = libraryElements(root, includeRoot);
    const origin = list.length ? list[0].getBoundingClientRect() : { left: 0, top: 0 };
    return list.map((el) => describe(el, origin));
  };

  if (arg.kind === 'board') {
    const sec = [...document.querySelectorAll('.lb-sec')].find(
      (s) => collapse(s.querySelector(':scope > h3')?.textContent) === arg.title,
    );
    if (!sec) return { missing: 'section' };
    const cell = [...sec.querySelectorAll('.lb-cell')][arg.index];
    if (!cell) return { missing: 'cell' };
    const tagEl = cell.querySelector('.lb-tag');
    const firstText = [...(tagEl?.childNodes ?? [])].find((n) => n.nodeType === 3);
    const stage = cell.querySelector('.lb-stage');
    return { tag: (firstText?.textContent ?? '').trim(), elems: stage ? measureRoot(stage, false) : [] };
  }
  if (arg.kind === 'page') {
    const stages = [...document.querySelectorAll('[data-board-cell]')].filter(
      (e) => e.getAttribute('data-board-cell') === arg.key,
    );
    if (stages.length !== 1) return { count: stages.length };
    const stage = stages[0];
    const tagEl = stage.closest('.cp-cell')?.querySelector('.cp-tag');
    return { count: 1, tag: (tagEl?.textContent ?? '').trim(), elems: measureRoot(stage, false) };
  }
  if (arg.kind === 'live') {
    const nodes = [...document.querySelectorAll('[data-live]')].filter((e) => e.getAttribute('data-live') === arg.id);
    if (nodes.length !== 1) return { count: nodes.length };
    return { count: 1, elems: measureRoot(nodes[0], true) };
  }
  return {};
};

// ---------------------------------------------------------------------------
// Comparing
// ---------------------------------------------------------------------------
const PX = /^-?\d+(\.\d+)?px$/;
const px = (v) => parseFloat(v);
function sameLength(a, b, tolerance) {
  if (a === b) return true;
  if (typeof a === 'string' && typeof b === 'string' && PX.test(a) && PX.test(b)) return Math.abs(px(a) - px(b)) <= tolerance;
  return false;
}
const sameNumber = (a, b) => Math.abs(a - b) <= GEOMETRY_TOLERANCE;
const fmt = (v) => (typeof v === 'number' ? Number(v.toFixed(2)) : v);

function describeElement(d, i) {
  return `${d.tag}${d.classes.map((c) => `.${c}`).join('')}[${i}]`;
}

// Returns { mismatches: [{ element, check, board, app }], notes: [...] } for one pair list.
function compareElements(boardElems, pageElems, { section, cellIndex, tagMap }) {
  const mismatches = [];
  const notes = [];
  const add = (element, check, board, app) => mismatches.push({ element, check, board: fmt(board), app: fmt(app) });
  if (boardElems.length !== pageElems.length) {
    add('library elements', 'count', boardElems.length, pageElems.length);
    return { mismatches, notes };
  }
  const skips = section.skips ?? [];
  boardElems.forEach((b, i) => {
    const p = pageElems[i];
    const name = describeElement(p, i);
    // A skip applies when the page element matches its selector list and it names this cell.
    const skipFor = (check) =>
      skips.findIndex((s, k) => s.cell === cellIndex && s.check === check && p.skipHits[k]);
    const geometry = (check, label, bv, pv) => {
      if (sameNumber(bv, pv)) return;
      const k = skipFor(check);
      if (k >= 0) {
        notes.push(`NOTE skip ${check} on ${skips[k].element}: ${skips[k].reason}`);
        return;
      }
      add(name, label, bv, pv);
    };
    const mapped = (tagMap ?? []).find((m) => m.cell === cellIndex && m.from === b.tag && m.to === p.tag);
    if (b.tag !== p.tag && !mapped) add(name, 'tag', b.tag, p.tag);
    if (b.classes.join(' ') !== p.classes.join(' ')) add(name, 'classes', b.classes.join(' '), p.classes.join(' '));
    if (b.text !== p.text) add(name, 'text', JSON.stringify(b.text), JSON.stringify(p.text));
    geometry('width', 'width', b.box.width, p.box.width);
    geometry('height', 'height', b.box.height, p.box.height);
    for (const axis of ['x', 'y']) geometry('offset', `offset-${axis}`, b.box[axis], p.box[axis]);
    if (b.after || p.after) {
      for (const [prop, check] of [['width', 'width'], ['height', 'height'], ['top', 'offset'], ['left', 'offset']]) {
        const bv = b.after?.[prop];
        const pv = p.after?.[prop];
        const same = bv === pv || (PX.test(bv ?? '') && PX.test(pv ?? '') && sameNumber(px(bv), px(pv)));
        if (same) continue;
        const k = skipFor(check);
        if (k >= 0) notes.push(`NOTE skip ${check} on ${skips[k].element}: ${skips[k].reason}`);
        else add(name, `::after ${prop}`, bv, pv);
      }
    }
    for (const prop of Object.keys(b.props)) {
      if (!sameLength(b.props[prop], p.props[prop], LENGTH_TOLERANCE)) add(name, prop, b.props[prop], p.props[prop]);
    }
    if (b.svg || p.svg) {
      if (!b.svg || !p.svg) add(name, 'svg', b.svg ? 'svg' : 'none', p.svg ? 'svg' : 'none');
      else {
        for (const attr of ['viewBox', 'fill', 'stroke', 'strokeWidth']) {
          if ((b.svg[attr] ?? '') !== (p.svg[attr] ?? '')) add(name, `svg ${attr}`, b.svg[attr], p.svg[attr]);
        }
        const bc = JSON.stringify(b.svg.children);
        const pc = JSON.stringify(p.svg.children);
        if (bc !== pc) add(name, 'svg children', bc, pc);
      }
    }
  });
  return { mismatches, notes };
}

// ---------------------------------------------------------------------------
// Browser, contexts, barrier
// ---------------------------------------------------------------------------
const servers = await startServers({ appRoot: DIST });
const browser = ENGINE === 'chrome' ? await chromium.launch({ channel: 'chrome' }) : await webkit.launch();

async function newContext(hasTouch) {
  const context = await browser.newContext({ viewport: VIEWPORT, hasTouch, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(`${servers.appUrl}/`) || url.startsWith('file:') || url.startsWith('data:') || url.startsWith('blob:')) {
      return route.continue();
    }
    return route.abort();
  });
  return context;
}

const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
async function barrier(page, url, isApp) {
  try {
    if (isApp) {
      await page.waitForFunction(() => document.querySelector('.cp-page') && !document.querySelector('.app-boot'), null, {
        timeout: 15000,
      });
    }
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await frames(page);
  } catch {
    console.log(`FAIL ready ${url}`);
    await finish(true);
  }
}

let closed = false;
async function finish(fatal) {
  if (!closed) {
    closed = true;
    await browser.close().catch(() => {});
    await servers.close().catch(() => {});
  }
  if (fatal) process.exit(1);
}

const APP_URL = `${servers.appUrl}/components`;
async function openApp(context) {
  const page = await context.newPage();
  await page.goto(APP_URL, { waitUntil: 'load' });
  await barrier(page, APP_URL, true);
  return page;
}

const stillContext = await newContext(true);
const liveContext = await newContext(false);
let appPage = await openApp(stillContext);
const livePage = await openApp(liveContext);
if (!(await appPage.evaluate(() => matchMedia('(pointer: coarse)').matches))) {
  console.log('FAIL context: the still context does not match (pointer: coarse)');
  await finish(true);
}
if (!(await livePage.evaluate(() => matchMedia('(hover: hover)').matches))) {
  console.log('FAIL context: the live context does not match (hover: hover)');
  await finish(true);
}


// The boards open by file:// URL in the still context.
const boardPages = new Map();
for (const spec of specs) {
  const url = pathToFileURL(path.resolve(REPO_ROOT, spec.board)).href;
  const page = await stillContext.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await barrier(page, url, false);
  for (const word of spec.words ?? []) {
    const found = await page.evaluate((from) => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n = 0;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) n += node.nodeValue.split(from).length - 1;
      return n;
    }, word.from);
    if (found !== word.count) {
      out(`FAIL spec ${spec.stem} board words moved: "${word.from}" found ${found}, expected ${word.count}`);
      await finish(true);
    }
    await page.evaluate(([from, to]) => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const nodes = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node);
      for (const node of nodes) if (node.nodeValue.includes(from)) node.nodeValue = node.nodeValue.replaceAll(from, to);
    }, [word.from, word.to]);
    await frames(page);
    out(`NOTE words ${spec.stem}: "${word.from}" -> "${word.to}" in ${word.count} places: ${word.reason}`);
  }
  boardPages.set(spec.stem, page);
}

const boardCache = new Map();
async function boardCell(spec, title, index) {
  const key = `${spec.stem}/${title}/${index}`;
  if (!boardCache.has(key)) {
    // A section's `elements` selector replaces the default library-element walk on the board as on the page,
    // so a piece the board draws with built classes (the Page notice's .page-status) is compared on both.
    const elementsSel = spec.sections.find((section) => section.title === title)?.elements;
    boardCache.set(key, await boardPages.get(spec.stem).evaluate(MEASURE, { kind: 'board', title, index, elementsSel }));
  }
  return boardCache.get(key);
}

// ---------------------------------------------------------------------------
// The stills
// ---------------------------------------------------------------------------
async function runStill(spec, section, index) {
  const lines = [];
  const label = `${spec.stem} "${section.title}" #${index}`;
  const bad = (text) => lines.push(`FAIL ${label}: ${text}`);
  const board = await boardCell(spec, section.title, index);
  if (board.missing) {
    bad('board cell missing');
    return { label, lines, hasSvg: false };
  }
  const key = `${spec.stem}/${section.title}/${index}`;
  const skipSels = (section.skips ?? []).map((s) => s.element);
  const page = await appPage.evaluate(MEASURE, { kind: 'page', key, elementsSel: section.elements, skipSels, isPage: true });
  if (page.count === 0) {
    bad('missing on page');
    return { label, lines, hasSvg: false };
  }
  if (page.count > 1) {
    bad('twice on page');
    return { label, lines, hasSvg: false };
  }
  const hasSvg = board.elems.some((e) => e.svg);
  if (board.tag !== page.tag) {
    lines.push(`FAIL ${label} ${board.tag}: tag board=${JSON.stringify(board.tag)} app=${JSON.stringify(page.tag)}`);
    return { label, lines, hasSvg };
  }
  const { mismatches, notes } = compareElements(board.elems, page.elems, {
    section,
    cellIndex: index,
    tagMap: section.tagMap,
  });
  for (const note of notes) lines.push(note.replace('NOTE skip ', `NOTE skip ${label}: `));
  for (const m of mismatches) lines.push(`FAIL ${label} ${board.tag}: ${m.element} ${m.check} board=${m.board} app=${m.app}`);
  if (mismatches.length === 0) lines.push(`PASS ${label} ${board.tag}`);
  return { label, lines, hasSvg };
}

function printNotTargets() {
  for (const spec of specs) {
    for (const note of spec.notTargets ?? []) out(`NOTE notTarget ${spec.stem} "${note.title}": ${note.reason}`);
    for (const section of spec.sections) {
      for (const note of section.notTargets ?? []) {
        out(`NOTE notTarget ${spec.stem} "${section.title}" #${note.cell}: ${note.reason}`);
      }
    }
  }
}

async function runAllStills() {
  const results = [];
  for (const spec of specs) {
    for (const section of spec.sections) {
      for (const index of section.cells) results.push(await runStill(spec, section, index));
    }
  }
  return results;
}

// ---------------------------------------------------------------------------
// Live
// ---------------------------------------------------------------------------
const MAX_TABS = 400;
const LIVE_STATES = ['rest', 'hover', 'pressed', 'focus'];
const liveSel = (live) => `[data-live="${live.id}"]`;
const targetSel = (live) => (live.target ? `${liveSel(live)} ${live.target}` : liveSel(live));

// Puts the live element into one state the way a person does and returns what that needs undone.
// hover: the pointer rests on the element (or its target). pressed: the mouse goes down at its
// centre, so hover and pressed hold together (port rule 3b). focus: Tab from the top of the page.
async function enterLiveState(live, state) {
  const target = livePage.locator(targetSel(live)).first();
  await livePage.mouse.move(0, 0);
  if (state === 'hover') {
    await target.hover();
  } else if (state === 'pressed') {
    // hover() puts the pointer on a point the element's own boxes cover, as a person's finger does; the
    // centre of a bounding box misses an inline link that wraps over two lines.
    await target.hover();
    await livePage.mouse.down();
  } else if (state === 'focus') {
    // A throwaway element at the top of the body, focused then removed, puts the sequential focus
    // start point at the top of the page whatever was focused before.
    await livePage.evaluate(() => {
      const start = document.createElement('span');
      start.tabIndex = -1;
      document.body.prepend(start);
      start.focus();
      start.remove();
      window.scrollTo(0, 0);
    });
    const sel = targetSel(live);
    for (let presses = 0; presses < MAX_TABS; presses += 1) {
      await livePage.keyboard.press('Tab');
      if (await livePage.evaluate((s) => document.activeElement === document.querySelector(s), sel)) {
        await frames(livePage);
        return { tabStop: true };
      }
    }
    return { tabStop: false };
  }
  await frames(livePage);
  return { tabStop: true };
}

async function leaveLiveState(state) {
  if (state === 'pressed') {
    // Leave the element first, so releasing lands no click on it.
    await livePage.mouse.move(0, 0);
    await livePage.mouse.up();
  } else if (state === 'focus') {
    await livePage.evaluate(() => document.activeElement?.blur());
  }
  await livePage.mouse.move(0, 0);
  await frames(livePage);
}

// One live element in one state against its board cell: the lines it prints.
async function compareLiveState(spec, section, live, state) {
  const label = `live ${live.id} ${state}`;
  const board = await boardCell(spec, section.title, live[state]);
  if (board.missing) return [`FAIL ${label}: board cell missing`];
  const entered = await enterLiveState(live, state);
  if (!entered.tabStop) {
    await leaveLiveState(state);
    return [`FAIL ${label}: not a Tab stop (${MAX_TABS} presses)`];
  }
  const skipSels = (section.skips ?? []).map((s) => s.element);
  const page = await livePage.evaluate(MEASURE, { kind: 'live', id: live.id, elementsSel: section.elements, skipSels, isPage: true });
  await leaveLiveState(state);
  if (page.count !== 1) return [`FAIL ${label}: expected exactly one [data-live="${live.id}"], found ${page.count}`];
  const { mismatches } = compareElements(board.elems, page.elems, { section, cellIndex: live[state], tagMap: section.tagMap });
  if (mismatches.length === 0) return [`PASS ${label}`];
  return mismatches.map((m) => `FAIL ${label}: ${m.element} ${m.check} board=${m.board} app=${m.app}`);
}

async function runLive() {
  let count = 0;
  await livePage.mouse.move(0, 0);
  for (const spec of specs) {
    for (const section of spec.sections) {
      for (const live of section.live ?? []) {
        count += 1;
        for (const state of LIVE_STATES) {
          if (live[state] === undefined) continue;
          for (const line of await compareLiveState(spec, section, live, state)) out(line);
        }
      }
    }
  }
  return count;
}

// ---------------------------------------------------------------------------
// --complete: every section and cell of a board, and every page stage, is accounted for
// ---------------------------------------------------------------------------
async function runComplete() {
  for (const spec of specs) {
    const issues = [];
    const board = await boardPages.get(spec.stem).evaluate(() => {
      const collapse = (t) => (t ?? '').replace(/\s+/g, ' ').trim();
      return [...document.querySelectorAll('.lb-sec')].map((sec) => ({
        title: collapse(sec.querySelector(':scope > h3')?.textContent),
        cells: sec.querySelectorAll('.lb-cell').length,
      }));
    });
    const pageKeys = await appPage.evaluate(() => [...document.querySelectorAll('[data-board-cell]')].map((e) => e.getAttribute('data-board-cell')));
    const mine = pageKeys.filter((key) => key.startsWith(`${spec.stem}/`));
    let accounted = 0;
    const seenTitles = new Set();
    for (const sec of board) {
      seenTitles.add(sec.title);
      const section = spec.sections.find((s) => s.title === sec.title);
      if (!section) {
        if (!(spec.notTargets ?? []).some((n) => n.title === sec.title)) {
          issues.push(`section "${sec.title}" (${sec.cells} cells) is neither a spec section nor a notTarget`);
        }
        continue;
      }
      const targets = new Set(section.cells);
      const excused = new Set((section.notTargets ?? []).map((n) => n.cell));
      for (let i = 0; i < sec.cells; i += 1) {
        if (targets.has(i) || excused.has(i)) accounted += 1;
        else issues.push(`"${sec.title}" cell #${i} is in neither cells nor notTargets`);
      }
      for (const i of [...targets, ...excused]) {
        if (i >= sec.cells) issues.push(`"${sec.title}" lists cell #${i} but the board has ${sec.cells}`);
      }
    }
    for (const section of spec.sections) {
      if (!seenTitles.has(section.title)) issues.push(`spec section "${section.title}" is not on the board`);
    }
    for (const note of spec.notTargets ?? []) {
      if (!seenTitles.has(note.title)) issues.push(`notTarget "${note.title}" is not on the board`);
    }
    const listed = new Set(spec.sections.flatMap((s) => s.cells.map((i) => `${spec.stem}/${s.title}/${i}`)));
    for (const key of mine) if (!listed.has(key)) issues.push(`page stage "${key}" is not listed by the spec`);
    for (const key of new Set(mine)) {
      if (mine.filter((k) => k === key).length > 1) issues.push(`page stage "${key}" appears more than once`);
    }
    if (issues.length === 0) out(`PASS coverage ${spec.stem} ${accounted} cells`);
    else for (const issue of issues) out(`FAIL coverage ${spec.stem} ${issue}`);
  }
}

// ---------------------------------------------------------------------------
// --evidence: a PNG of each compared board cell's stage and of its page stage
// ---------------------------------------------------------------------------
const slug = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

async function writeEvidence() {
  for (const spec of specs) {
    for (const section of spec.sections) {
      for (const index of section.cells) {
        const base = path.join(EVIDENCE_DIR, `${spec.stem}-${slug(section.title)}-${index}`);
        const handle = await boardPages.get(spec.stem).evaluateHandle(
          ({ title, i }) => {
            const collapse = (t) => (t ?? '').replace(/\s+/g, ' ').trim();
            const sec = [...document.querySelectorAll('.lb-sec')].find((x) => collapse(x.querySelector(':scope > h3')?.textContent) === title);
            return sec ? [...sec.querySelectorAll('.lb-cell')][i]?.querySelector('.lb-stage') ?? null : null;
          },
          { title: section.title, i: index },
        );
        const boardStage = handle.asElement();
        const pageStage = appPage.locator(`[data-board-cell="${spec.stem}/${section.title}/${index}"]`);
        if (!boardStage || (await pageStage.count()) !== 1) {
          out(`FAIL evidence ${spec.stem} "${section.title}" #${index}: stage not found on the board or the page`);
          continue;
        }
        await boardStage.screenshot({ path: `${base}-board.png` });
        await pageStage.screenshot({ path: `${base}-app.png` });
      }
    }
  }
}

// ---------------------------------------------------------------------------
// The run
// ---------------------------------------------------------------------------
printNotTargets();
const stills = await runAllStills();
for (const result of stills) for (const line of result.lines) out(line);
if (COMPLETE) await runComplete();
if (EVIDENCE) await writeEvidence();
const liveCount = await runLive();

if (SELFTEST) {
  // Each mutation reloads the app page past the ready barrier and re-runs with its FAIL lines
  // suppressed: a comparison that cannot fail proves nothing.
  const reload = async () => {
    await appPage.reload({ waitUntil: 'load' });
    await barrier(appPage, APP_URL, true);
  };

  // (a) every element and its ::after gets a width and a font size the board does not have.
  await reload();
  await appPage.addStyleTag({ content: '*, *::after { width: 3px !important; font-size: 1px !important; }' });
  await frames(appPage);
  for (const result of await runAllStills()) {
    const failed = result.lines.some((l) => l.startsWith('FAIL'));
    out(failed ? `PASS selftest ${result.label}` : `FAIL ${result.label} selftest-blind`);
  }

  // (b) every child element of every library svg is removed; the cells that hold a library svg must fail.
  await reload();
  await appPage.evaluate(() => {
    for (const svg of document.querySelectorAll('svg')) {
      if ([...svg.classList].some((c) => c.startsWith('sc-'))) while (svg.firstElementChild) svg.firstElementChild.remove();
    }
  });
  await frames(appPage);
  for (const result of await runAllStills()) {
    if (!result.hasSvg) continue;
    const failed = result.lines.some((l) => l.startsWith('FAIL'));
    out(failed ? `PASS selftest svg ${result.label}` : `FAIL ${result.label} selftest-blind svg`);
  }

  // (c) for each of hover, pressed and focus in turn, every rule whose selector names that state's
  // pseudo-class is deleted from the CSSOM, at top level and inside @media, and that state's live
  // comparisons must fail. A state whose board cell equals the entry's rest cell has nothing to lose
  // and is a NOTE, not a count.
  const STATE_PSEUDO = { hover: /:hover/, pressed: /:active/, focus: /:focus(-visible)?/ };
  const reloadLive = async () => {
    await livePage.reload({ waitUntil: 'load' });
    await barrier(livePage, APP_URL, true);
  };
  for (const state of ['hover', 'pressed', 'focus']) {
    const entries = [];
    for (const spec of specs) {
      for (const section of spec.sections) {
        for (const live of section.live ?? []) if (live[state] !== undefined) entries.push({ spec, section, live });
      }
    }
    if (entries.length === 0) continue;
    await reloadLive();
    const deleted = await livePage.evaluate(
      ({ source, flags }) => {
        const pattern = new RegExp(source, flags);
        let removed = 0;
        // A rule list is a stylesheet or a grouping rule; both delete by index.
        const pruneList = (holder) => {
          for (let i = holder.cssRules.length - 1; i >= 0; i -= 1) {
            const rule = holder.cssRules[i];
            if (rule.selectorText !== undefined && pattern.test(rule.selectorText)) {
              holder.deleteRule(i);
              removed += 1;
            } else if (rule.cssRules) pruneList(rule);
          }
        };
        for (const sheet of document.styleSheets) {
          try {
            pruneList(sheet);
          } catch {
            // a cross-origin sheet cannot be read; none is loaded here
          }
        }
        return removed;
      },
      { source: STATE_PSEUDO[state].source, flags: '' },
    );
    await frames(livePage);
    if (deleted === 0) out(`FAIL selftest live ${state}: no CSS rule names ${state}, nothing was deleted`);
    for (const { spec, section, live } of entries) {
      const name = `live ${live.id} ${state}`;
      const restBoard = live.rest === undefined ? null : await boardCell(spec, section.title, live.rest);
      const stateBoard = await boardCell(spec, section.title, live[state]);
      const same =
        restBoard && !restBoard.missing && !stateBoard.missing &&
        compareElements(restBoard.elems, stateBoard.elems, { section, cellIndex: live[state], tagMap: section.tagMap }).mismatches.length === 0;
      if (same) {
        out(`NOTE selftest ${name}: same as rest`);
        continue;
      }
      const lines = await compareLiveState(spec, section, live, state);
      out(lines.some((l) => l.startsWith('FAIL')) ? `PASS selftest ${name}` : `FAIL selftest ${name} blind`);
    }
  }
}

await finish(false);
if (failCount > 0) {
  console.log(`BOARD FAIL ${failCount} lines (${ENGINE})`);
  process.exit(1);
}
console.log(`BOARD PASS ${stills.length} cells, ${liveCount} live (${ENGINE})`);
