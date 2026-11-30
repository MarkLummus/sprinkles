// 13-01: the COMP-04 "before" for phase 13 (D-19, second proof). It shoots the existing destinations
// of a built app in Playwright WebKit at 1366 with a coarse pointer and a fixed clock, hashes each
// PNG, and later re-shoots the same states from any scratch build so the end of the phase can show
// the existing pages unchanged. Playwright WebKit is not the iPad: every result here is
// device-unverified.
//
// Usage (from the repo root), after building to a scratch directory (never app/dist):
//   S="${TMPDIR:-/tmp}/sprinkles-13"
//   npm --prefix app run build -- --outDir "$S/dist-13" --emptyOutDir
//   PROBE_DIST="$S/dist-13" node .planning/phases/13-the-component-library/13-route-shots.mjs capture <manifest> --shots <dir>
//   PROBE_DIST="$S/dist-13" node .planning/phases/13-the-component-library/13-route-shots.mjs compare <manifest> --shots <dir>
//
// capture: every state is shot twice, each in a fresh browser context; a state whose two PNGs differ
//   prints FAIL unstable and the run exits 1 (a state that is not byte-stable proves nothing).
//   Writes the PNGs into --shots and the manifest.
// compare: every state is shot once in a fresh context; prints PASS same / FAIL differs per state and
//   ends with ROUTES PASS <n> when all of them match the manifest.
//
// The build is read from PROBE_DIST (required) and never written; the script starts no Vite server.
// The app is served on an ephemeral 127.0.0.1 port through 08-walk-server.mjs, and every request to
// another origin is aborted. playwright-core is loaded from PLAYWRIGHT_CORE, else
// app/node_modules/playwright-core/index.mjs, else the npx cache path.
import { startServers } from '../../milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs';
import { existsSync, realpathSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// .planning/phases/13-the-component-library/ -> phases/ -> .planning/ -> repo root
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const START_COMMIT = 'd640fb72';

const NPX_CACHE_CORE = '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
const APP_CORE = path.join(REPO_ROOT, 'app', 'node_modules', 'playwright-core', 'index.mjs');
const PLAYWRIGHT_CORE = process.env.PLAYWRIGHT_CORE ?? (existsSync(APP_CORE) ? APP_CORE : NPX_CACHE_CORE);
if (!existsSync(PLAYWRIGHT_CORE)) {
  console.log(`FAIL playwright-core not found at ${PLAYWRIGHT_CORE}`);
  process.exit(1);
}

const USAGE =
  'Usage: PROBE_DIST=<dist> node 13-route-shots.mjs capture|compare <manifest> --shots <dir>';
const argv = process.argv.slice(2);
const MODE = argv[0];
const shotsAt = argv.indexOf('--shots');
const MANIFEST = argv[1];
const SHOTS_DIR = shotsAt >= 0 ? argv[shotsAt + 1] : undefined;
if (!['capture', 'compare'].includes(MODE) || !MANIFEST || MANIFEST.startsWith('--') || !SHOTS_DIR || SHOTS_DIR.startsWith('--')) {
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

const { webkit } = await import(pathToFileURL(PLAYWRIGHT_CORE).href);

const VIEWPORT = { width: 1366, height: 1024 };
// 2026-11-30 12:00 local time: a page that prints today's date prints the same date in every run.
const CLOCK = new Date(2026, 10, 30, 12, 0, 0);
const CLOCK_TEXT = '2026-11-30T12:00:00 local';

const RECIPE = '/notebook/olive-oil-ice-cream/olive-oil-ice-cream-v1';
const STATES = [
  { id: 'home', url: '/' },
  { id: 'notebook', url: '/notebook' },
  // /notebook/new alone replaces the address with the Notebook when no draft is kept (CreationRoute.jsx),
  // so a bare visit would repeat the notebook shot. The state is reached the way a maker reaches it:
  // New recipe, a name, Start, which keeps a draft and opens the creation editor at /notebook/new.
  { id: 'notebook-new', url: '/notebook', newRecipe: true },
  { id: 'ingredients', url: '/ingredients' },
  { id: 'search', url: '/search' },
  { id: 'recipe-book', url: '/recipe-book' },
  { id: 'idea-log', url: '/idea-log' },
  { id: 'kitchen', url: '/kitchen' },
  { id: 'recipe', url: RECIPE },
  { id: 'print', url: `${RECIPE}/print` },
  { id: 'recipe-record-pen', url: RECIPE, pen: true },
];

const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const pngSize = (buf) => ({ width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) });

function startShaFull() {
  return execFileSync('git', ['rev-parse', START_COMMIT], { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
}

let fatal = 0;
function fail(line) {
  console.log(line);
  fatal += 1;
}

// Opens the record pen the way a maker does at 1366: the batch row's head holds the underlined
// Correct control (the version band's record act renders only below 724). Correct on a batch that
// carries a tasting opens the pen with the tasting section open; when it did not, Add tasting opens it.
async function openRecordPen(page) {
  const steps = [];
  await page.waitForSelector('button.batch-row__correct', { timeout: 15000 });
  await page.click('button.batch-row__correct');
  steps.push('Correct');
  await page.waitForSelector('.save-ceremony__add-tasting, .axes-grid', { timeout: 15000 });
  if ((await page.locator('.axes-grid').count()) === 0) {
    await page.click('.save-ceremony__add-tasting');
    steps.push('Add tasting');
    await page.waitForSelector('.axes-grid', { timeout: 15000 });
  }
  const missing = [];
  if ((await page.locator('[role="radiogroup"]').count()) < 1) missing.push('Segmented (role=radiogroup)');
  if ((await page.locator('input[type="checkbox"]').count()) < 1) missing.push('Checkbox (input type=checkbox)');
  if ((await page.locator('.axes-grid input[type="radio"]').count()) < 1) missing.push('tasting axis Radio (.axes-grid input type=radio)');
  if ((await page.locator('.axes-grid').count()) < 1) missing.push('tasting axes (.axes-grid)');
  if (missing.length > 0) {
    console.log(`FAIL recipe-record-pen controls missing ${missing.join(', ')}`);
    process.exit(1);
  }
  return steps;
}

async function openNewRecipe(page) {
  await page.click('button.notebook-action');
  await page.fill('form[aria-label="New recipe"] textarea', 'Sample recipe');
  await page.click('form[aria-label="New recipe"] button[type="submit"]');
  await page.waitForURL('**/notebook/new', { timeout: 15000 });
  await page.waitForSelector('main h1, .shell h1', { timeout: 15000 });
  await page.waitForTimeout(500);
  return ['New recipe', 'Name: Sample recipe', 'Start'];
}

// One shot in a fresh context, so IndexedDB starts empty and the store seeds itself as on a first open.
async function shoot(browser, appUrl, state) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    hasTouch: true,
    deviceScaleFactor: 1,
    serviceWorkers: 'block',
  });
  try {
    await context.clock.setFixedTime(CLOCK);
    await context.route('**/*', (route) => {
      const url = route.request().url();
      if (url.startsWith(`${appUrl}/`) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
      return route.abort();
    });
    const page = await context.newPage();
    await page.goto(`${appUrl}${state.url}`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('.shell') && !document.querySelector('.app-boot'), null, {
      timeout: 20000,
    });
    let steps = [];
    if (state.pen) steps = await openRecordPen(page);
    if (state.newRecipe) steps = await openNewRecipe(page);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.waitForTimeout(300);
    const png = await page.screenshot({ fullPage: true, type: 'png' });
    return { png, steps };
  } finally {
    await context.close();
  }
}

async function writePng(dir, name, png) {
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, name);
  await writeFile(file, png);
  return file;
}

const servers = await startServers({ appRoot: DIST });
const browser = await webkit.launch();
try {
  if (MODE === 'capture') {
    const shots = [];
    for (const state of STATES) {
      const first = await shoot(browser, servers.appUrl, state);
      const second = await shoot(browser, servers.appUrl, state);
      await writePng(SHOTS_DIR, `${state.id}.png`, first.png);
      if (!first.png.equals(second.png)) {
        await writePng(SHOTS_DIR, `${state.id}.second.png`, second.png);
        fail(`FAIL unstable ${state.id}`);
        continue;
      }
      console.log(`PASS stable ${state.id}`);
      shots.push({
        id: state.id,
        url: state.url,
        steps: first.steps,
        sha256: sha(first.png),
        bytes: first.png.length,
        ...pngSize(first.png),
      });
    }
    if (fatal > 0) process.exit(1);
    const manifest = {
      startSha: startShaFull(),
      engine: 'webkit',
      viewport: VIEWPORT,
      pointer: 'coarse',
      clock: CLOCK_TEXT,
      shots,
    };
    await mkdir(path.dirname(path.resolve(MANIFEST)), { recursive: true });
    await writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`MANIFEST written ${MANIFEST} (${shots.length} states)`);
  } else {
    const manifest = JSON.parse(await readFile(MANIFEST, 'utf8'));
    let same = 0;
    for (const entry of manifest.shots) {
      const state = STATES.find((s) => s.id === entry.id);
      if (!state) {
        fail(`FAIL differs ${entry.id} not a known state`);
        continue;
      }
      const { png } = await shoot(browser, servers.appUrl, state);
      const after = sha(png);
      if (after === entry.sha256) {
        console.log(`PASS same ${entry.id}`);
        same += 1;
      } else {
        const file = await writePng(SHOTS_DIR, `${entry.id}.png`, png);
        fail(`FAIL differs ${entry.id} before ${entry.sha256} after ${after} (${file})`);
      }
    }
    if (fatal > 0) {
      console.log(
        `To shoot the before image: git worktree add "\${TMPDIR:-/tmp}/sprinkles-13/start" ${manifest.startSha} && npm --prefix "\${TMPDIR:-/tmp}/sprinkles-13/start/app" ci && npm --prefix "\${TMPDIR:-/tmp}/sprinkles-13/start/app" run build -- --outDir "\${TMPDIR:-/tmp}/sprinkles-13/dist-start" --emptyOutDir, then PROBE_DIST="\${TMPDIR:-/tmp}/sprinkles-13/dist-start" node 13-route-shots.mjs capture <manifest> --shots <dir>`,
      );
      process.exit(1);
    }
    console.log(`ROUTES PASS ${same}`);
  }
} finally {
  await browser.close();
  await servers.close();
}
