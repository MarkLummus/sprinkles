// 14.1-02: the side-by-side check of /privacy and Home's foot line against sketch 019's two boards
// (POLICY-01, D-09 of phase 14.1). This script supersedes Phase 14's 14-policy-conform.mjs for every
// build from plan 14.1-02 on: Phase 14's stays as that phase's record and, against a build of this plan,
// correctly reports the date and the host as changed. The boards, markup and CSS included, are the acceptance target; conformance is the
// built page and the board measured side by side in Playwright WebKit at 1366 with a coarse pointer,
// never prose or a test count. Playwright WebKit is not the iPad: every result here is device-unverified.
//
// Usage from the repo root:
//   PROBE_DIST=<scratch build> node .planning/phases/14.1-move-to-sprinkl-es/14.1-policy-conform.mjs [--selftest]
//
// The boards are read as they were approved, with three substitutions made in the board's own page before
// anything is measured: D-22's cookie sentence in place of the board's last two "Signing in leaves"
// sentences, the date line "Changed 3 Dec 2026" (D-08) in place of the board's "Changed 30 Nov 2026", and
// sprinkl.es in place of the board's two mentions of the old host in Step 3 (D-07, D-09). The script stops
// with "FAIL board words moved" if any of the board's own words has moved, the old host included (it must
// be there exactly twice). Sketch 019 itself is not edited. The board's purple aside.lb-margin notes are
// not in the app: they are taken out of the compared text, and boxes are measured on the board as drawn.
//
// Output lines: PASS policy <element>; PASS home foot ...; PASS title focused on arrival; PASS tab reaches
// the policy link; PASS enter opens /privacy with the title focused; PASS selftest; FAIL ...; the last
// line is CONFORM PASS <n> elements, else CONFORM FAIL <m> lines. The self-test's own failing lines are
// printed with a "selftest" prefix and are not counted. The build is read from PROBE_DIST and never
// written; no Vite server is started; the app is served on an ephemeral 127.0.0.1 port by
// 08-walk-server.mjs; every request to another origin is aborted.
import { startServers } from '../../milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs';
import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// .planning/phases/14.1-move-to-sprinkl-es/ -> phases/ -> .planning/ -> repo root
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

const { webkit } = await import(pathToFileURL(PLAYWRIGHT_CORE).href);

const VIEWPORT = { width: 1366, height: 1024 };
const BOX_TOLERANCE = 0.5;
const LENGTH_TOLERANCE = 0.01;

const BOARD_POLICY = path.join(REPO_ROOT, '.planning/sketches/019-policy-page/policy-page.html');
const BOARD_HOME = path.join(REPO_ROOT, '.planning/sketches/019-policy-page/home-link.html');

// The board's words that D-22, D-08 and D-07 replace, and what they are replaced with.
const BOARD_COOKIE =
  'Signing in leaves a cookie in the browser that keeps you signed in for a month. It holds your email and when it runs out.';
const D22_COOKIE =
  'Signing in leaves cookies in the browser that keep you signed in for a month. They hold your email and when they run out.';
const BOARD_DATE = 'Changed 30 Nov 2026';
// D-08: the policy's date line is the day Mark approved the move.
const D24_DATE = 'Changed 3 Dec 2026';
// D-07, D-09: the board's host, twice in Step 3, and the host the app names.
const BOARD_HOST = 'sprinkles.marklummus.com';
const POLICY_HOST = 'sprinkl.es';

let failCount = 0;
let passElements = 0;
const out = (line) => {
  if (line.startsWith('FAIL')) failCount += 1;
  console.log(line);
};

// ---------------------------------------------------------------------------
// In the page: the one measuring function, run on the board and on the app alike. Self-contained
// because Playwright serialises it. It takes the root and every descendant whose class list holds a
// token starting "sc-"; the aside.lb-margin notes carry none, so they are never measured elements. The
// text of an element is read from a clone with every aside.lb-margin taken out; boxes and computed
// properties are read on the original elements, as drawn.
// ---------------------------------------------------------------------------
const MEASURE_POLICY = (rootSelector) => {
  const PROPS = [
    'font-family', 'font-size', 'font-weight', 'line-height', 'color',
    'margin-top', 'margin-bottom', 'margin-left', 'margin-right',
    'padding-left', 'padding-right', 'max-width', 'list-style-type',
    'outline-style', 'outline-width', 'outline-color', 'outline-offset', 'text-decoration-line',
  ];
  const root = document.querySelector(rootSelector);
  if (!root) return null;
  const rootBox = root.getBoundingClientRect();
  const scTokens = (el) => (el.getAttribute('class') ?? '').split(/\s+/).filter((t) => t.startsWith('sc-'));
  const textOf = (el) => {
    const clone = el.cloneNode(true);
    for (const aside of clone.querySelectorAll('aside.lb-margin')) aside.remove();
    return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
  };
  const all = [root, ...root.querySelectorAll('*')].filter((el) => scTokens(el).length > 0);
  return all.map((el) => {
    const box = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const props = {};
    for (const prop of PROPS) props[prop] = cs.getPropertyValue(prop);
    return {
      tag: el.tagName.toLowerCase(),
      classes: scTokens(el).join(' '),
      text: textOf(el),
      box: { x: box.left - rootBox.left, y: box.top - rootBox.top, width: box.width, height: box.height },
      props,
    };
  });
};

const MEASURE_HOME_FOOT = (stageSelector) => {
  const stage = stageSelector ? document.querySelector(stageSelector) : document;
  const foot = stage?.querySelector('p.home__foot');
  if (!foot) return null;
  const link = foot.querySelector('a');
  let prev = foot.previousElementSibling;
  while (prev && prev.matches('aside.lb-margin')) prev = prev.previousElementSibling;
  const page = foot.closest('.list-page');
  const footBox = foot.getBoundingClientRect();
  const linkBox = link.getBoundingClientRect();
  const cs = getComputedStyle(link);
  return {
    gapAbove: prev ? footBox.top - prev.getBoundingClientRect().bottom : null,
    linkWidth: linkBox.width,
    linkHeight: linkBox.height,
    gutterBelow: page ? page.getBoundingClientRect().bottom - linkBox.bottom : null,
    color: cs.color,
    fontSize: cs.fontSize,
    fontWeight: cs.fontWeight,
    lineHeight: cs.lineHeight,
    textDecorationLine: cs.textDecorationLine,
    text: (link.textContent ?? '').trim(),
    href: link.getAttribute('href'),
    tabindex: link.getAttribute('tabindex'),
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
const clip = (text) => (text.length > 40 ? `${text.slice(0, 40)}…` : text);
const nameOf = (el, index) => `#${index} ${el.tag}.${el.classes.split(' ').join('.')} "${clip(el.text)}"`;

// Returns one record per element: its name and the list of differences ([] when it matches); and the
// differences that are not about one element (the walks have different lengths).
function comparePolicy(board, app) {
  const results = [];
  const general = [];
  if (board.length !== app.length) general.push(`element count: board ${board.length}, app ${app.length}`);
  const n = Math.min(board.length, app.length);
  for (let i = 0; i < n; i += 1) {
    const b = board[i];
    const a = app[i];
    const diffs = [];
    if (b.tag !== a.tag) diffs.push(`tag board=${b.tag} app=${a.tag}`);
    if (b.classes !== a.classes) diffs.push(`classes board="${b.classes}" app="${a.classes}"`);
    if (b.text !== a.text) diffs.push(`text board="${clip(b.text)}" app="${clip(a.text)}"`);
    for (const key of ['x', 'y', 'width', 'height']) {
      if (Math.abs(b.box[key] - a.box[key]) > BOX_TOLERANCE) {
        diffs.push(`box ${key} board=${b.box[key].toFixed(2)} app=${a.box[key].toFixed(2)}`);
      }
    }
    for (const prop of Object.keys(b.props)) {
      if (!sameValue(b.props[prop], a.props[prop])) diffs.push(`${prop} board=${b.props[prop]} app=${a.props[prop]}`);
    }
    results.push({ name: nameOf(b, i), index: i, diffs });
  }
  return { results, general };
}

// ---------------------------------------------------------------------------
// Browser, context, barrier
// ---------------------------------------------------------------------------
const servers = await startServers({ appRoot: DIST });
const browser = await webkit.launch();

let closed = false;
async function finish(fatal) {
  if (!closed) {
    closed = true;
    await browser.close().catch(() => {});
    await servers.close().catch(() => {});
  }
  if (fatal) process.exit(1);
}

const context = await browser.newContext({ viewport: VIEWPORT, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
await context.route('**/*', (route) => {
  const url = route.request().url();
  if (url.startsWith(`${servers.appUrl}/`) || url.startsWith('file:') || url.startsWith('data:') || url.startsWith('blob:')) {
    return route.continue();
  }
  return route.abort();
});

const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
async function barrier(page, url, appSelector) {
  try {
    if (appSelector) {
      await page.waitForFunction(
        (selector) => document.querySelector(selector) && !document.querySelector('.app-boot'),
        appSelector,
        { timeout: 15000 },
      );
    }
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await frames(page);
  } catch {
    console.log(`FAIL ready ${url}`);
    await finish(true);
  }
}

async function openApp(route, selector) {
  const url = `${servers.appUrl}${route}`;
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await barrier(page, url, selector);
  return page;
}

async function openBoard(file) {
  const url = pathToFileURL(file).href;
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await barrier(page, url, null);
  return page;
}

const appPage = await openApp('/privacy', '.sc-read');
if (!(await appPage.evaluate(() => matchMedia('(pointer: coarse)').matches))) {
  console.log('FAIL context: the context does not match (pointer: coarse)');
  await finish(true);
}

// ---------------------------------------------------------------------------
// 1. The policy page
// ---------------------------------------------------------------------------
const BOARD_ROOT = '[data-measure="page"] .sc-read';
const boardPage = await openBoard(BOARD_POLICY);

// The board's own words must be where they were approved, once each (the host twice), before the
// substitutions are applied.
const found = await boardPage.evaluate(
  ([rootSel, cookie, date, host]) => {
    const root = document.querySelector(rootSel);
    const rootCount = document.querySelectorAll(rootSel).length;
    if (!root) return { rootCount, cookieParas: 0, cookieHits: 0, dates: 0, dateText: null, hostHits: 0 };
    const clone = root.cloneNode(true);
    for (const aside of clone.querySelectorAll('aside.lb-margin')) aside.remove();
    const paras = [...root.querySelectorAll('p.sc-body')].filter((p) => !p.closest('aside.lb-margin'));
    const dates = root.querySelectorAll('.sc-date');
    return {
      rootCount,
      cookieParas: paras.filter((p) => (p.textContent ?? '').includes(cookie)).length,
      cookieHits: (clone.textContent ?? '').split(cookie).length - 1,
      dates: dates.length,
      dateText: dates.length === 1 ? dates[0].textContent : null,
      hostHits: (clone.textContent ?? '').split(host).length - 1,
    };
  },
  [BOARD_ROOT, BOARD_COOKIE, BOARD_DATE, BOARD_HOST],
);
if (
  found.rootCount !== 1 || found.cookieParas !== 1 || found.cookieHits !== 1 || found.dates !== 1 ||
  found.dateText !== BOARD_DATE || found.hostHits !== 2
) {
  out(`FAIL board words moved: ${JSON.stringify(found)}`);
  out('CONFORM FAIL 1 lines');
  await finish(true);
}

// D-22, D-08 and D-07, applied in the board's own page before anything is measured. The host is
// rewritten text node by text node: it sits in a p.sc-body that also holds span.sc-step__lead, and
// assigning the paragraph's textContent would drop the span and change the measured boxes.
await boardPage.evaluate(
  ([rootSel, oldCookie, newCookie, newDate, oldHost, newHost]) => {
    const root = document.querySelector(rootSel);
    for (const p of root.querySelectorAll('p.sc-body')) {
      if ((p.textContent ?? '').includes(oldCookie)) p.textContent = (p.textContent ?? '').replace(oldCookie, newCookie);
    }
    root.querySelector('.sc-date').textContent = newDate;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
    for (const node of nodes) {
      if (node.parentElement?.closest('aside.lb-margin')) continue;
      if (node.nodeValue.includes(oldHost)) node.nodeValue = node.nodeValue.replaceAll(oldHost, newHost);
    }
  },
  [BOARD_ROOT, BOARD_COOKIE, D22_COOKIE, D24_DATE, BOARD_HOST, POLICY_HOST],
);
await frames(boardPage);

const boardElements = await boardPage.evaluate(MEASURE_POLICY, BOARD_ROOT);
if (!boardElements) {
  out('FAIL board root not found');
  await finish(true);
}

const titleFocused = await appPage.evaluate(() => {
  const h1 = document.querySelector('.sc-read .sc-h1');
  return Boolean(h1) && document.activeElement === h1;
});
if (titleFocused) console.log('PASS title focused on arrival');
else out('FAIL title focused on arrival: document.activeElement is not .sc-read .sc-h1');

const appElements = await appPage.evaluate(MEASURE_POLICY, '.sc-read');
if (!appElements) {
  out('FAIL app root .sc-read not found');
  await finish(true);
}

const real = comparePolicy(boardElements, appElements);
for (const line of real.general) out(`FAIL policy ${line}`);
for (const r of real.results) {
  if (r.diffs.length === 0) {
    passElements += 1;
    console.log(`PASS policy ${r.name}`);
  } else {
    for (const d of r.diffs) out(`FAIL policy ${r.name}: ${d}`);
  }
}

// ---------------------------------------------------------------------------
// 2. Home's foot line
// ---------------------------------------------------------------------------
const homeBoardPage = await openBoard(BOARD_HOME);
const boardFoot = await homeBoardPage.evaluate(MEASURE_HOME_FOOT, '.lb-stage--bleed');
const homePage = await openApp('/', 'p.home__foot');
await homePage.waitForSelector('.home__row', { timeout: 15000 }).catch(() => {});
await frames(homePage);
const appFoot = await homePage.evaluate(MEASURE_HOME_FOOT, null);
if (!boardFoot) out('FAIL home board: no p.home__foot in the first .lb-stage--bleed');
else if (!appFoot) out('FAIL home app: no p.home__foot on /');
else {
  const footChecks = [
    ['link text', boardFoot.text === 'Privacy and network policy' && appFoot.text === boardFoot.text, `${boardFoot.text} / ${appFoot.text}`],
    ['link href', Boolean(appFoot.href?.endsWith('/privacy')) && Boolean(boardFoot.href?.endsWith('/privacy')), `${boardFoot.href} / ${appFoot.href}`],
    ['link tabindex', appFoot.tabindex === '0' && boardFoot.tabindex === '0', `${boardFoot.tabindex} / ${appFoot.tabindex}`],
    ['gap above the line', boardFoot.gapAbove !== null && appFoot.gapAbove !== null && Math.abs(boardFoot.gapAbove - appFoot.gapAbove) <= BOX_TOLERANCE, `${boardFoot.gapAbove} / ${appFoot.gapAbove}`],
    ['link width', Math.abs(boardFoot.linkWidth - appFoot.linkWidth) <= BOX_TOLERANCE, `${boardFoot.linkWidth} / ${appFoot.linkWidth}`],
    ['link height', Math.abs(boardFoot.linkHeight - appFoot.linkHeight) <= BOX_TOLERANCE, `${boardFoot.linkHeight} / ${appFoot.linkHeight}`],
    ['gutter under the line (div.list-page)', boardFoot.gutterBelow !== null && appFoot.gutterBelow !== null && Math.abs(boardFoot.gutterBelow - appFoot.gutterBelow) <= BOX_TOLERANCE, `${boardFoot.gutterBelow} / ${appFoot.gutterBelow}`],
    ['link color', sameValue(boardFoot.color, appFoot.color), `${boardFoot.color} / ${appFoot.color}`],
    ['link font-size', sameValue(boardFoot.fontSize, appFoot.fontSize), `${boardFoot.fontSize} / ${appFoot.fontSize}`],
    ['link font-weight', boardFoot.fontWeight === appFoot.fontWeight, `${boardFoot.fontWeight} / ${appFoot.fontWeight}`],
    ['link line-height', sameValue(boardFoot.lineHeight, appFoot.lineHeight), `${boardFoot.lineHeight} / ${appFoot.lineHeight}`],
    ['link text-decoration-line', boardFoot.textDecorationLine === appFoot.textDecorationLine, `${boardFoot.textDecorationLine} / ${appFoot.textDecorationLine}`],
  ];
  for (const [label, ok, detail] of footChecks) {
    if (ok) {
      passElements += 1;
      console.log(`PASS home foot ${label} (board / app: ${detail})`);
    } else {
      out(`FAIL home foot ${label} (board / app: ${detail})`);
    }
  }
}

// ---------------------------------------------------------------------------
// 3. The Tab walk, on the app only
// ---------------------------------------------------------------------------
const tabPage = await openApp('/', 'p.home__foot');
await tabPage.waitForSelector('li.home__row', { timeout: 15000 }).catch(() => {});
await frames(tabPage);
const focusedLast = await tabPage.evaluate(() => {
  const rows = document.querySelectorAll('li.home__row');
  const links = rows.length ? rows[rows.length - 1].querySelectorAll('a') : [];
  if (!links.length) return false;
  links[links.length - 1].focus();
  return document.activeElement === links[links.length - 1];
});
if (!focusedLast) out('FAIL tab walk: could not focus the last link in the last li.home__row');
await tabPage.keyboard.press('Tab');
const onPolicyLink = await tabPage.evaluate(() => {
  const a = document.querySelector('p.home__foot a');
  return Boolean(a) && document.activeElement === a;
});
if (onPolicyLink) console.log('PASS tab reaches the policy link');
else out('FAIL tab reaches the policy link: Tab from the last row did not land on p.home__foot a');
await tabPage.keyboard.press('Enter');
try {
  await tabPage.waitForFunction(() => location.pathname === '/privacy', null, { timeout: 15000 });
  await tabPage.waitForSelector('.sc-read .sc-h1', { timeout: 15000 });
  await frames(tabPage);
} catch {
  /* the check below reports it */
}
const arrived = await tabPage.evaluate(() => {
  const h1 = document.querySelector('.sc-read .sc-h1');
  return location.pathname === '/privacy' && Boolean(h1) && document.activeElement === h1;
});
if (arrived) console.log('PASS enter opens /privacy with the title focused');
else out('FAIL enter opens /privacy with the title focused');

// ---------------------------------------------------------------------------
// 4. --selftest: the comparison is shown to fail on a 1px margin, a changed date, a changed word and a
//    leftover old host
// ---------------------------------------------------------------------------
if (SELFTEST) {
  // The real comparison passing with the board's four notes in place is the proof that the notes are
  // ignored. Here the app page is changed, and the same comparison is run again.
  await appPage.evaluate(([newHost, oldHost]) => {
    const bodies = document.querySelectorAll('.sc-read p.sc-body');
    const third = bodies[2];
    third.style.marginTop = `${parseFloat(getComputedStyle(third).marginTop) + 1}px`;
    document.querySelector('.sc-read .sc-date').textContent = 'Changed 1 Jan 2000';
    const fifth = bodies[4];
    fifth.textContent = fifth.textContent.replace(/^\S+/, 'Never');
    // The step led "Clear each device.": its first text node holding the new host holds the old one.
    const step = [...document.querySelectorAll('.sc-read li.sc-step')].find(
      (li) => li.querySelector('span.sc-step__lead')?.textContent.trim() === 'Clear each device.',
    );
    const walker = document.createTreeWalker(step, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.nodeValue.includes(newHost)) {
        n.nodeValue = n.nodeValue.replace(newHost, oldHost);
        break;
      }
    }
  }, [POLICY_HOST, BOARD_HOST]);
  await frames(appPage);
  const mutated = await appPage.evaluate(MEASURE_POLICY, '.sc-read');
  const second = comparePolicy(boardElements, mutated);
  const indexOfNth = (list, selectorClass, n) => {
    let seen = -1;
    for (let i = 0; i < list.length; i += 1) {
      if (list[i].classes === selectorClass) seen += 1;
      if (seen === n) return i;
    }
    return -1;
  };
  const wanted = [
    ['the third paragraph\'s 1px margin', indexOfNth(boardElements, 'sc-body', 2), /margin-top/],
    ['the changed date line', indexOfNth(boardElements, 'sc-date', 0), /text board=/],
    ['the fifth paragraph\'s changed word', indexOfNth(boardElements, 'sc-body', 4), /text board=/],
    [
      'the step\'s leftover old host',
      boardElements.findIndex((el) => el.classes === 'sc-step' && el.text.includes('Clear each device.')),
      /text board=/,
    ],
  ];
  let seenAll = true;
  for (const [label, index, pattern] of wanted) {
    const hit = second.results[index]?.diffs.some((d) => pattern.test(d));
    if (!hit) {
      seenAll = false;
      out(`FAIL selftest: ${label} was not reported`);
    } else {
      console.log(`selftest expected FAIL policy ${second.results[index].name}: ${second.results[index].diffs.find((d) => pattern.test(d))}`);
    }
  }
  // The real comparison above must itself have reported nothing, so a FAIL here can only come from the change.
  const cleanBefore = real.general.length === 0 && real.results.every((r) => r.diffs.length === 0);
  if (seenAll && cleanBefore) console.log('PASS selftest');
  else if (seenAll && !cleanBefore) console.log('NOTE selftest: the real comparison already had FAIL lines, so the self-test proves less than it should');
}

await finish(false);
if (failCount === 0) {
  console.log(`CONFORM PASS ${passElements} elements`);
  process.exit(0);
}
console.log(`CONFORM FAIL ${failCount} lines`);
process.exit(1);
