// Quick 261130-log: the tap probe for Mark's List bug-p13-press-changes-size. On the iPad, Safari keeps
// :hover on a button after a tap, and app.css's button:hover (border-width and padding) is not inside a
// hover media query. This probe opens the built /components page in Playwright WebKit at 1366 x 1024 with
// touch (hover: none, pointer: coarse), reads the live Filled, Outline and Word Buttons at rest, taps each
// one, reads it again, and requires the box, the colours, the underline and the content below to be as
// they were. Playwright WebKit is not the iPad: every result here is device-unverified.
//
// Usage from the repo root:
//   PROBE_DIST=<scratch build> node <this file> [--selftest]
// --selftest reloads the page, strips the two holds from the loaded stylesheets, and requires every
// target to shrink or grow again, so the probe is shown able to see the defect.
//
// Output lines: PASS tap <id> held WxH; PASS selftest <id> bites; FAIL ...; the last line is
// TAPHOLD PASS 3, else TAPHOLD FAIL <n>. The build is read from PROBE_DIST and never written; no Vite
// server is started; the app is served on an ephemeral 127.0.0.1 port; every request to another origin is
// aborted.
import { startServers } from '../../milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs';
import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// .planning/quick/<task>/ -> quick/ -> .planning/ -> repo root
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const PLAYWRIGHT_CORE = process.env.PLAYWRIGHT_CORE ?? path.join(REPO_ROOT, 'app', 'node_modules', 'playwright-core', 'index.mjs');
const SELFTEST = process.argv.includes('--selftest');

if (!existsSync(PLAYWRIGHT_CORE)) {
  console.log(`FAIL playwright-core not found at ${PLAYWRIGHT_CORE}`);
  process.exit(1);
}
if (!process.env.PROBE_DIST) {
  console.log('FAIL PROBE_DIST is not set: point it at a scratch build, never app/dist');
  process.exit(1);
}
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

const TARGETS = ['btn-filled', 'btn-outline', 'word-clear'];
const TOLERANCE = 0.01;
let failCount = 0;
const out = (line) => {
  console.log(line);
  if (line.startsWith('FAIL')) failCount += 1;
};

const servers = await startServers({ appRoot: DIST });
const browser = await webkit.launch();
let closed = false;
async function finish() {
  if (closed) return;
  closed = true;
  await browser.close().catch(() => {});
  await servers.close().catch(() => {});
}

const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

async function openComponents(context) {
  const page = await context.newPage();
  const url = `${servers.appUrl}/components`;
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('.cp-page') && !document.querySelector('.app-boot'), null, { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await frames(page);
  return page;
}

// One reading of a target, taken in the page. Never matches(':hover'): WebKit answers false while the
// hover rules still apply, so only computed style tells.
function readTarget(page, id) {
  return page.evaluate((liveId) => {
    const el = document.querySelector(`[data-live="${liveId}"]`);
    const rect = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const section = el.closest('section');
    const next = section ? section.nextElementSibling : null;
    return {
      width: rect.width,
      height: rect.height,
      'padding-top': cs.paddingTop,
      'padding-right': cs.paddingRight,
      'padding-bottom': cs.paddingBottom,
      'padding-left': cs.paddingLeft,
      'border-top-width': cs.borderTopWidth,
      'border-left-width': cs.borderLeftWidth,
      'background-color': cs.backgroundColor,
      'border-top-color': cs.borderTopColor,
      color: cs.color,
      'text-decoration-thickness': cs.textDecorationThickness,
      below: next ? next.getBoundingClientRect().top + window.scrollY : null,
    };
  }, id);
}

const differs = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) > TOLERANCE : a !== b);

// Rest, tap, after; the differing fields as text.
async function tapRoutine(page, id) {
  const match = await page.locator(`[data-live="${id}"]`).count();
  if (match !== 1) return { error: `FAIL target ${id} matches ${match} elements` };
  await page.mouse.move(0, 0);
  await frames(page);
  const rest = await readTarget(page, id);
  await page.locator(`[data-live="${id}"]`).tap();
  await frames(page);
  const after = await readTarget(page, id);
  const diffs = Object.keys(rest).filter((field) => differs(rest[field], after[field])).map((field) => ({ field, rest: rest[field], after: after[field] }));
  return { rest, after, diffs };
}

async function run() {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 1024 },
    hasTouch: true,
    deviceScaleFactor: 1,
    serviceWorkers: 'block',
  });
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(`${servers.appUrl}/`) || url.startsWith('file:') || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
    return route.abort();
  });

  let page = await openComponents(context);
  const media = await page.evaluate(() => ({ none: matchMedia('(hover: none)').matches, coarse: matchMedia('(pointer: coarse)').matches }));
  if (!media.none || !media.coarse) {
    out(`FAIL context: (hover: none) ${media.none}, (pointer: coarse) ${media.coarse}`);
    return;
  }

  for (const id of TARGETS) {
    const result = await tapRoutine(page, id);
    if (result.error) {
      out(result.error);
    } else if (result.diffs.length === 0) {
      out(`PASS tap ${id} held ${result.rest.width.toFixed(2)}x${result.rest.height.toFixed(2)}`);
    } else {
      for (const d of result.diffs) out(`FAIL tap ${id} ${d.field} rest=${d.rest} after=${d.after}`);
    }
  }

  if (!SELFTEST) return;

  page = await openComponents(context);
  const counts = await page.evaluate(() => {
    const found = { btn: 0, word: 0 };
    const walk = (rules) => {
      for (const rule of rules) {
        if (rule.cssRules && !rule.style) walk(rule.cssRules);
        if (!rule.style || rule.selectorText === undefined) continue;
        const parts = rule.selectorText.split(',').map((part) => part.trim());
        if (parts.includes('.sc-btn.sc-btn')) {
          rule.style.removeProperty('padding');
          rule.style.removeProperty('border-width');
          found.btn += 1;
        }
        if (parts.includes('.sc-link.sc-link--word')) {
          rule.style.removeProperty('padding');
          found.word += 1;
        }
      }
    };
    for (const sheet of document.styleSheets) {
      try {
        walk(sheet.cssRules);
      } catch {
        // a cross-origin sheet cannot be read; none is loaded here
      }
    }
    return found;
  });
  if (counts.btn === 0 || counts.word === 0) {
    out('FAIL selftest hold not found in the build');
    return;
  }
  await frames(page);
  for (const id of TARGETS) {
    const result = await tapRoutine(page, id);
    if (result.error) out(result.error);
    else if (result.diffs.length > 0) {
      for (const d of result.diffs) console.log(`NOTE selftest ${id} ${d.field} rest=${d.rest} after=${d.after}`);
      out(`PASS selftest ${id} bites`);
    }
    else out(`FAIL selftest ${id} blind`);
  }
}

try {
  await run();
} catch (error) {
  out(`FAIL probe error: ${error.message}`);
} finally {
  await finish();
}
console.log(failCount === 0 ? 'TAPHOLD PASS 3' : `TAPHOLD FAIL ${failCount}`);
process.exit(failCount === 0 ? 0 : 1);
