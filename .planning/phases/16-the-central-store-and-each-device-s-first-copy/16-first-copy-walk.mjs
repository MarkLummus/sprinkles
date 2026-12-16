// 16-13: rung 4 of the test ladder, the first copy walked in the engine that matters (SYNC-01, SYNC-02,
// STORE-06, STORE-02). Every mode serves a switch-on build (SPRINKLES_CENTRAL=on, plan 16-10) through the
// dev entry (app/worker-dev, plan 16-18: the real Worker, the real API and a local D1, only the identity
// provider replaced) from a scratch site that startServer makes. Playwright WebKit runs first, then desktop
// Chrome through the installed Google Chrome, at 1366 by 1024. Neither is the iPad: every result here is
// device-unverified.
//
// context.setOffline is never used (research Q9: it breaks every navigation in WebKit); a server that is
// "stopped" is really stopped and the port refuses before anything is opened against it.
//
// Usage from the repo root (PROBE_DIST a scratch build made with SPRINKLES_CENTRAL=on, never app/dist; the
// Phase 15 walk's folder is os.tmpdir()/sprinkles-15, so set TMPDIR to a folder of your own):
//   PROBE_DIST=<scratch build> WRANGLER=<wrangler 4.169.0> \
//     node .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs \
//       [--old-profile | --failed-upgrade | --two-tabs | --second-identity | --signin-joined | --serve-lan [--ahead]] [--engine=webkit|chrome]
//
// Modes (each ends with its own WALK PASS <n> checks, else WALK FAIL <m> lines; exit 0 or 1 to match):
//   (none)             an empty device gets its copy, reaches Ready with the offline sentence, and with the
//                      server stopped for real reopens every path router.jsx declares (SYNC-01)
//   --old-profile      a version-10 profile written by the build of 38c7c158's own controls (a kept plan
//                      draft on a seed version, a recipe that exists only on that device) meets the new build
//                      through the old build's own Update; with the server stopped the panel says No
//                      connection and nothing moved; with the server back, Try again replaces the device's
//                      records with the copy (SYNC-02, STORE-06 tried on a copy in the old shape)
//   --failed-upgrade   the same profile, the 10 to 11 upgrade made to throw: the boot line, the profile
//                      still at 10 and unchanged, then the upgrade on a new page without the script
//   --two-tabs         two fresh tabs at once, /api/copy held until both show Getting your copy
//   --second-identity  a second maker's device gets its own seed copy; the local D1 is read after the server
//                      is stopped
//   --signin-joined    a device that has its copy, opened at an address carrying the signin parameter, stands
//                      at the address without it, by replace, through a reload; with the server stopped that
//                      address opens from the worker (audit claim 5, quick 261214-dy4)
//   --serve-lan        no walk: serves PROBE_DIST through the dev entry on the Mac's private LAN address at
//                      the one fixed port LAN_PORT (plan 16-15; the iPad rows check-first-copy-lan and
//                      check-update-needed-lan meet it), prints one line `LAN http://<address>:<port>/`, and
//                      stays up until SIGINT or SIGTERM, then stops the server for real. With --ahead the dev
//                      entry holds DEV_DATA_VERSION 2, so a device that joined at 1 is Too old. It writes
//                      nothing under app/ and reaches only the local dev entry (whose host check refuses a
//                      public address). With no private address on any non-internal interface it prints a
//                      FAIL line and exits 1 instead of serving anywhere else.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import {
  DIST,
  SCRATCH,
  check,
  fail,
  freePort,
  nudge,
  openControlled,
  pass,
  sleep,
  startServer,
  tally,
  waitForUpdate,
  within,
} from '../15-sprinkles-opens-with-no-connection/15-offline-walk.mjs';
import { joinDevice } from './16-api-fake.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const APP = path.join(REPO_ROOT, 'app');
const WRANGLER = path.resolve(process.env.WRANGLER);

const VIEWPORT = { width: 1366, height: 1024 };
const OLD_COMMIT = '38c7c158';
const MIN_PATHS = 18; // 17 at 944fa586, and /this-device from plan 16-11
const BOOT_LINE = 'Couldn’t open your recipes. Try reloading.';
const OFFLINE_SENTENCE = 'Sprinkles now works without a connection.';
const KEPT_WORDS = 'Draft kept. Cancel discards it.';
const PEN_LINE = 'walk first-copy pen line';
const SEED_COUNTS = { recipes: 8, versions: 19, batches: 12 };
const RECORD_STORES = ['recipes', 'versions', 'batches'];
const REFERENCE_STORES = ['library', 'machines', 'styles', 'scales', 'problems'];
const PROFILE_STORES = [...RECORD_STORES, 'drafts', ...REFERENCE_STORES];

const argv = process.argv.slice(2);
const MODE = ['--old-profile', '--failed-upgrade', '--two-tabs', '--second-identity', '--signin-joined', '--serve-lan'].find((flag) => argv.includes(flag)) ?? 'default';
const AHEAD = argv.includes('--ahead');
const LAN_PORT = 8391; // the one port --serve-lan serves at, so the iPad keeps its origin between the two LAN rows
const ONLY = argv.find((a) => a.startsWith('--engine='))?.slice('--engine='.length);
const ENGINES = [
  ['webkit', webkit, {}],
  ['chrome', chromium, { channel: 'chrome' }],
].filter(([name]) => !ONLY || ONLY === name);

// ---- in the page ------------------------------------------------------------------------------------

// Written into every page of the walk's contexts (the walk is not app code): each new text of the page's
// first h1 is appended to sessionStorage, which a reload does not clear, so the titles a page passed
// through (Getting your copy, then Ready) can be read afterwards.
function recordTitles() {
  try {
    const key = 'walk-h1s';
    const note = () => {
      const h = document.querySelector('h1');
      const text = h ? h.textContent.trim() : '';
      if (!text) return;
      const seen = JSON.parse(sessionStorage.getItem(key) || '[]');
      if (seen[seen.length - 1] !== text) {
        seen.push(text);
        sessionStorage.setItem(key, JSON.stringify(seen));
      }
    };
    new MutationObserver(note).observe(document, { childList: true, subtree: true, characterData: true });
  } catch {
    /* a page with no sessionStorage is not one the walk reads */
  }
}

// Added to one page: the 10 to 11 upgrade's syncMeta store fails to be created, inside the versionchange
// transaction, as a store the browser cannot make would.
function failSyncMeta() {
  const original = IDBDatabase.prototype.createObjectStore;
  IDBDatabase.prototype.createObjectStore = function (name, ...rest) {
    if (name === 'syncMeta') throw new DOMException('the walk refuses this store', 'InvalidStateError');
    return original.call(this, name, ...rest);
  };
}

const titlesSeen = (page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('walk-h1s') || '[]'));

// A raw read of the database by name, no version, so it opens what is there. Returns the database's
// version and the rows of each named store that exists.
const readDb = (page, names) =>
  page.evaluate(
    (wanted) =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('sprinkles');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const present = wanted.filter((name) => db.objectStoreNames.contains(name));
          const out = { version: db.version, stores: {} };
          if (present.length === 0) {
            db.close();
            resolve(out);
            return;
          }
          const tx = db.transaction(present, 'readonly');
          for (const name of present) {
            const all = tx.objectStore(name).getAll();
            all.onsuccess = () => {
              out.stores[name] = all.result;
            };
          }
          tx.oncomplete = () => {
            db.close();
            resolve(out);
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    names,
  );

const h1 = (page, name, timeout = 60000) => page.getByRole('heading', { level: 1, name, exact: true }).waitFor({ timeout });
const bodyText = (page) => page.evaluate(() => document.body.innerText);
const entryScriptOf = (page) => page.evaluate(() => new URL(document.querySelector('script[type="module"][src*="/assets/"]').src).pathname);
const entryScriptIn = (dist) => new URL(readFileSync(path.join(dist, 'index.html'), 'utf8').match(/<script[^>]*type="module"[^>]*src="([^"]+)"/)[1], 'http://x').pathname;

const sameRows = (a, b) => isDeepStrictEqual(a ?? null, b ?? null);
// Which of the named stores differ between two reads, as "name (n then m rows)".
const differing = (names, before, after) =>
  names.filter((name) => !sameRows(before.stores[name], after.stores[name])).map((name) => `${name} (${before.stores[name]?.length} then ${after.stores[name]?.length} rows)`);

// ---- the path list: read from router.jsx with the rule 15-offline-walk.mjs uses (path: '...') --------

const ROUTES = [...readFileSync(path.join(APP, 'src', 'router.jsx'), 'utf8').matchAll(/path: '([^']+)'/g)].map((m) => m[1]);

const snapshotOf = (page) =>
  page.evaluate(() => {
    const h = document.querySelector('h1') ?? document.querySelector('h1, h2, h3, h4, h5, h6, [role="heading"]');
    return { pathname: location.pathname, heading: h ? h.textContent.trim() : '' };
  });

// Open a path and wait until the page has settled: the shell is there and the answer is the same over two
// reads 150 ms apart (a redirect inside the app has finished by then).
async function visit(page, base, target) {
  await page.goto(base + target, { waitUntil: 'load', timeout: 10000 });
  await page.waitForSelector('.shell', { timeout: 10000 });
  let last = '';
  for (let i = 0; i < 40; i += 1) {
    await page.waitForTimeout(150);
    const now = JSON.stringify(await snapshotOf(page));
    if (now === last) break;
    last = now;
  }
  return snapshotOf(page);
}

// ---- default mode: an empty device gets its copy and opens every route with no connection -------------

async function defaultEngine(engine, launcher, launchOptions) {
  const tag = (line) => `${engine} ${line}`;
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  let server = await startServer(`${engine}-13`, DIST, port, { dev: true });
  const browser = await launcher.launch(launchOptions);
  try {
    const context = await browser.newContext({ viewport: VIEWPORT });
    await context.addInitScript(recordTitles);
    const page = await context.newPage();
    const failed = [];
    page.on('requestfailed', (request) => failed.push(`${new URL(request.url()).pathname} failed`));
    page.on('response', (response) => {
      const url = new URL(response.url());
      if (url.origin === base && response.status() >= 400) failed.push(`${url.pathname} ${response.status()}`);
    });

    // An empty device: Getting your copy, then Ready with the offline sentence once the worker is active.
    await page.goto(`${base}/notebook`, { waitUntil: 'load', timeout: 20000 });
    await h1(page, 'Ready', 60000);
    const titles = await titlesSeen(page);
    check(titles.includes('Getting your copy') && titles.indexOf('Getting your copy') < titles.lastIndexOf('Ready'), tag('an empty device shows Getting your copy, then Ready'), JSON.stringify(titles));
    check((await bodyText(page)).includes(OFFLINE_SENTENCE), tag(`Ready says "${OFFLINE_SENTENCE}"`), JSON.stringify((await bodyText(page)).slice(0, 200)));
    await Promise.all([page.waitForEvent('load', { timeout: 60000 }), page.getByRole('button', { name: 'Start', exact: true }).click()]);
    await page.waitForSelector('.shell', { timeout: 20000 });
    check(new URL(page.url()).pathname === '/notebook', tag('Start lands on /notebook'), page.url());

    const stored = await readDb(page, [...RECORD_STORES, 'syncMeta', 'syncState']);
    const counts = Object.fromEntries(RECORD_STORES.map((name) => [name, stored.stores[name]?.length]));
    check(isDeepStrictEqual(counts, SEED_COUNTS) && stored.stores.syncState?.length === 1 && stored.stores.syncMeta?.length === 39, tag('the stores hold the 39 records, their 39 bases and one syncState row'), `${JSON.stringify(counts)} syncMeta ${stored.stores.syncMeta?.length} syncState ${stored.stores.syncState?.length}`);
    // Plan 17-04 moved this pin on purpose: the new build's database is at 12 since Phase 17.
    check(stored.version === 12, tag('the database is at version 12'), String(stored.version));

    // The worker controls the page before the server stops (one reload is allowed to take control).
    if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
      await within(30000, page.evaluate(() => navigator.serviceWorker.ready.then(() => true)), 'the worker becoming ready');
      await page.reload({ waitUntil: 'load' });
    }
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 15000 });
    await page.waitForSelector('.shell', { timeout: 20000 });

    // Params come from the copy just stored, never a made-up id (the rule 15-offline-walk.mjs applies).
    const batch = stored.stores.batches[0];
    const version = stored.stores.versions.find((v) => v.id === batch.versionId);
    const params = { recipeId: version.recipeId, versionId: version.id, batchId: batch.id, id: version.id };
    // Quick 261214-rny: the catch-all '*' stands for /nothing-here, sketch 021's own address with no page.
    const fill = (route) => (route === '*' ? '/nothing-here' : route.replace(/:([A-Za-z]+)/g, (_, name) => encodeURIComponent(params[name])));
    const targets = ROUTES.map((route) => [route, fill(route)]);
    check(targets.length >= MIN_PATHS, tag(`router.jsx declares ${targets.length} paths (at least ${MIN_PATHS})`), JSON.stringify(ROUTES));
    check(ROUTES.includes('/this-device'), tag('and /this-device is among them'));

    // Online, what each path reaches with the server up.
    const recorded = new Map();
    for (const [route, target] of targets) recorded.set(route, await visit(page, base, target));

    await server.stop();
    server = null;

    // Offline: nothing is serving. Each path reaches what it reached online, and no request fails but /api's.
    for (const [route, target] of targets) {
      const want = recorded.get(route);
      failed.length = 0;
      try {
        const got = await visit(page, base, target);
        const stray = failed.filter((line) => !line.startsWith('/api/'));
        const same = got.pathname === want.pathname && got.heading === want.heading;
        check(same && stray.length === 0, tag(`offline route ${route} -> ${got.pathname} "${got.heading}"`), `wanted ${want.pathname} "${want.heading}", got ${got.pathname} "${got.heading}"; failed requests other than /api: ${JSON.stringify(stray)}`);
      } catch (error) {
        fail(tag(`offline route ${route} did not open: ${error.message.split('\n')[0]}`));
      }
    }
    await context.close();
  } catch (error) {
    fail(tag(`walk threw: ${error.stack ?? error.message}`));
  } finally {
    await browser.close().catch(() => {});
    if (server) await server.stop().catch((error) => fail(tag(error.message)));
  }
}

// ---- --signin-joined: a device that has its copy, opened at a signin address -----------------------------

async function signinJoinedEngine(engine, launcher, launchOptions) {
  const tag = (line) => `${engine} ${line}`;
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  let server = await startServer(`${engine}-signin`, DIST, port, { dev: true });
  const browser = await launcher.launch(launchOptions);
  try {
    const context = await browser.newContext({ viewport: VIEWPORT });
    // Replace keeps history.length and a push adds one, so each document's starting length shows how the
    // marker came off.
    await context.addInitScript(() => {
      window.__walkLength = history.length;
    });
    const page = await context.newPage();
    let joined = false;
    let copies = 0;
    let panelSeen = false;
    page.on('request', (request) => {
      if (joined && new URL(request.url()).pathname === '/api/copy') copies += 1;
    });

    // The join: an empty device gets its copy and presses Start.
    await page.goto(`${base}/notebook`, { waitUntil: 'load', timeout: 20000 });
    await h1(page, 'Ready', 60000);
    await Promise.all([page.waitForEvent('load', { timeout: 60000 }), page.getByRole('button', { name: 'Start', exact: true }).click()]);
    await page.waitForSelector('.shell', { timeout: 20000 });
    check(new URL(page.url()).pathname === '/notebook', tag('joined: Start lands on /notebook'), page.url());
    joined = true;

    // The worker controls the page before the server stops (one reload is allowed to take control).
    if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
      await within(30000, page.evaluate(() => navigator.serviceWorker.ready.then(() => true)), 'the worker becoming ready');
      await page.reload({ waitUntil: 'load' });
    }
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 15000 });
    await page.waitForSelector('.shell', { timeout: 20000 });

    const standsAt = async (target) => {
      await page.goto(base + target, { waitUntil: 'load', timeout: 10000 });
      await page.waitForSelector('.shell', { timeout: 10000 });
      for (let i = 0; i < 40; i += 1) {
        if (!(await page.evaluate(() => location.search.includes('signin')))) break;
        await page.waitForTimeout(150);
      }
      const result = await page.evaluate(() => ({
        address: location.pathname + location.search + location.hash,
        length: history.length,
        start: window.__walkLength,
        panel: document.querySelector('.sc-panel') !== null,
      }));
      if (result.panel) panelSeen = true;
      return result;
    };
    const addressNow = () => page.evaluate(() => location.pathname + location.search + location.hash);

    const tab = await standsAt('/notebook?tab=1&signin#top');
    check(tab.address === '/notebook?tab=1#top' && tab.length === tab.start, tag('joined device opened at /notebook?tab=1&signin#top stands at /notebook?tab=1#top, by replace'), JSON.stringify(tab));

    await page.reload({ waitUntil: 'load', timeout: 10000 });
    await page.waitForSelector('.shell', { timeout: 10000 });
    const kept = await addressNow();
    check(kept === '/notebook?tab=1#top', tag('and keeps /notebook?tab=1#top through a reload'), kept);

    const home = await standsAt('/?signin');
    check(home.address === '/' && home.length === home.start, tag('joined device opened at /?signin stands at /, by replace'), JSON.stringify(home));

    // On the build from before the fix the page still stands at /?signin, which the worker leaves to the
    // network by design, so the reload fails with the server stopped. That is what the audit saw.
    await server.stop();
    server = null;
    const offline = tag('with the server stopped, the reload opens / from the worker');
    try {
      await page.reload({ waitUntil: 'load', timeout: 10000 });
      await page.waitForSelector('.shell', { timeout: 10000 });
      const now = await page.evaluate(() => ({ pathname: location.pathname, search: location.search }));
      check(now.pathname === '/' && now.search === '', offline, JSON.stringify(now));
    } catch (error) {
      fail(`${offline}: ${error.message.split('\n')[0]}`);
    }

    check(copies === 0 && !panelSeen, tag('no first-copy panel showed and no /api/copy request was made after Start'), `copies ${copies}, panelSeen ${panelSeen}`);
    await context.close();
  } catch (error) {
    fail(tag(`walk threw: ${error.stack ?? error.message}`));
  } finally {
    await browser.close().catch(() => {});
    if (server) await server.stop().catch((error) => fail(tag(error.message)));
  }
}

// ---- a version-10 profile written by the previous build's own controls ---------------------------------

// The build of 38c7c158 (the commit before this phase's changes), made from `git archive` in the scratch
// folder with the checkout's node_modules linked, as 15-offline-walk.mjs's rebuilt pass copies the app. No
// tracked file changes. Made once and reused by every mode and engine of one run.
function makeOldBuild() {
  const root = path.join(SCRATCH, 'app-old');
  const out = path.join(SCRATCH, 'dist-old');
  const marker = path.join(SCRATCH, 'dist-old.commit');
  if (existsSync(marker) && readFileSync(marker, 'utf8') === OLD_COMMIT && existsSync(path.join(out, 'index.html'))) return out;
  rmSync(root, { recursive: true, force: true });
  rmSync(out, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });
  const archived = spawnSync('sh', ['-c', 'git -C "$1" archive "$2" app | tar -x -C "$3"', 'sh', REPO_ROOT, OLD_COMMIT, root], { encoding: 'utf8' });
  if (archived.status !== 0) throw new Error(`git archive ${OLD_COMMIT} app failed: ${archived.stderr}`);
  const copy = path.join(root, 'app');
  symlinkSync(path.join(APP, 'node_modules'), path.join(copy, 'node_modules'));
  const env = { ...process.env };
  delete env.SPRINKLES_CENTRAL;
  const built = spawnSync(process.execPath, [path.join(copy, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--outDir', out, '--emptyOutDir'], { cwd: copy, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (built.status !== 0) throw new Error(`the build of ${OLD_COMMIT} did not build: ${(built.stderr || built.stdout).split('\n').slice(-8).join(' | ')}`);
  writeFileSync(marker, OLD_COMMIT);
  return out;
}

// The old build's own controls: New recipe, a name, Start, Add ingredient, a gram figure, Save (a recipe
// that exists only on this device), then a seed version's Next version and a line typed in its Why pen, given
// 600 ms to be written (a kept plan draft). Mirrors the pens the Phase 15 walk reaches.
async function makeOldProfile(browser, port, engine, oldDist) {
  const base = `http://127.0.0.1:${port}`;
  const server = await startServer(`${engine}-old-${MODE.slice(2)}`, oldDist, port, { dev: true });
  try {
    const { context, page } = await openControlled(browser, base);
    await context.addInitScript(recordTitles);
    await page.goto(`${base}/notebook`, { waitUntil: 'load' });
    await page.waitForSelector('.shell');
    await page.getByRole('button', { name: 'New recipe', exact: true }).click();
    await page.getByLabel('Name', { exact: true }).fill('Walk device cream');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await page.waitForURL('**/notebook/new', { timeout: 10000 });
    await page.getByRole('button', { name: 'Add ingredient', exact: true }).click();
    await page.locator('button', { hasText: /^Heavy cream, 36% fat/ }).first().click();
    await page.getByLabel(/grams/).first().fill('500');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForFunction(() => !location.pathname.endsWith('/notebook/new'), null, { timeout: 15000 });

    await page.goto(`${base}/notebook/pineapple/pineapple-v1`, { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Next version', exact: true }).click();
    const field = page.locator('textarea[aria-label="Why"]');
    await field.waitFor({ state: 'visible', timeout: 10000 });
    await field.click();
    await page.keyboard.type(PEN_LINE);
    await page.waitForTimeout(600);
    const profile = await readDb(page, PROFILE_STORES);
    const plan = (profile.stores.drafts ?? []).find((d) => d.kind === 'plan' && JSON.stringify(d.payload).includes(PEN_LINE));
    const deviceOnly = (profile.stores.recipes ?? []).find((r) => r.name === 'Walk device cream');
    if (!plan) throw new Error('the plan pen\'s line was not in the drafts store after 600 ms');
    if (!deviceOnly) throw new Error('the device-only recipe was not in the recipes store');
    return { server, context, page, base, deviceOnly, profile };
  } catch (error) {
    await server.stop().catch(() => {});
    throw error;
  }
}

// The old build is still the one on screen after the new build is served and the page reloaded, and the
// old bar offers Update once the new worker has installed (review K60). Returns the snapshot of the profile.
async function meetNewBuild({ page, base, port, engine, tag, oldDist, label }) {
  let server = await startServer(`${engine}-${label}`, DIST, port, { dev: true });
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('.shell', { timeout: 20000 });
  const seen = await entryScriptOf(page);
  check(seen === entryScriptIn(oldDist) && seen !== entryScriptIn(DIST), tag('after the reload the old build is still on screen, its own entry script'), `${seen}, old ${entryScriptIn(oldDist)}, new ${entryScriptIn(DIST)}`);
  await nudge(page);
  let offered = true;
  try {
    await waitForUpdate(page, 30000);
  } catch {
    offered = false;
  }
  check(offered, tag('the old bar offers Update once the new worker has installed'));
  return server;
}

// ---- --old-profile -----------------------------------------------------------------------------------

async function oldProfileEngine(engine, launcher, launchOptions, oldDist) {
  const tag = (line) => `${engine} ${line}`;
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const browser = await launcher.launch(launchOptions);
  let server = null;
  try {
    const made = await makeOldProfile(browser, port, engine, oldDist);
    server = made.server;
    const { page, deviceOnly } = made;
    check(made.profile.version === 10, tag('the old build wrote database version 10'), String(made.profile.version));
    console.log(`INFO ${engine} database version before: ${made.profile.version}`);
    await server.stop();
    server = await meetNewBuild({ page, base, port, engine, tag, oldDist, label: 'old-new' });

    const before = await readDb(page, PROFILE_STORES);
    check(before.version === 10 && before.stores.drafts?.length === 1, tag('the profile is at 10 with one kept draft, ready to be pressed over'), `${before.version}, ${before.stores.drafts?.length} drafts`);
    check(before.stores.recipes.some((r) => r.id === deviceOnly.id) && before.stores.versions.length > 0 && before.stores.batches.length > 0, tag('and holds the recipe that exists only on this device beside the seeded versions and batches'));

    // D-12: the server is stopped for real, then the old build's own Update is pressed.
    await server.stop();
    server = null;
    await page.click('.shell__tools > button.sc-barbtn');
    await h1(page, 'No connection', 60000);
    check((await entryScriptOf(page)) === entryScriptIn(DIST), tag('Update loaded the new build from its precache, with no server'), await entryScriptOf(page));
    const after = await readDb(page, [...PROFILE_STORES, 'syncMeta', 'syncState']);
    console.log(`INFO ${engine} database version after Update: ${after.version}`);
    // Plan 17-04 moved this pin on purpose: Update brings the profile to 12 since Phase 17.
    check(after.version === 12, tag('Update upgraded the database to 12'), String(after.version));
    const moved = differing(PROFILE_STORES, before, after);
    check(moved.length === 0, tag('No connection: the recipes, versions, batches, drafts and reference tables deep-equal their snapshot from before Update'), moved.join('; '));
    check((after.stores.syncState?.length ?? 0) === 0 && (after.stores.syncMeta?.length ?? 0) === 0, tag('and the new stores are empty (nothing joined yet)'));

    // The server is back at the same port (a fresh local D1, seeded by the first request); Try again.
    server = await startServer(`${engine}-old-back`, DIST, port, { dev: true });
    await page.getByRole('button', { name: 'Try again', exact: true }).click();
    await h1(page, 'Ready', 60000);
    const titles = await titlesSeen(page);
    const tail = titles.slice(titles.lastIndexOf('No connection'));
    check(tail.includes('Getting your copy') && tail.indexOf('Getting your copy') < tail.lastIndexOf('Ready'), tag('Try again shows Getting your copy, then Ready'), JSON.stringify(titles));
    await Promise.all([page.waitForEvent('load', { timeout: 60000 }), page.getByRole('button', { name: 'Start', exact: true }).click()]);
    await page.waitForSelector('.shell', { timeout: 20000 });

    const done = await readDb(page, [...PROFILE_STORES, 'syncMeta', 'syncState']);
    const counts = Object.fromEntries(RECORD_STORES.map((name) => [name, done.stores[name]?.length]));
    // Plan 17-04 moved this pin on purpose: the new build's database is at 12 since Phase 17.
    check(done.version === 12, tag('the database is at version 12 after the copy'), String(done.version));
    check(isDeepStrictEqual(counts, SEED_COUNTS) && done.stores.syncState?.length === 1 && done.stores.syncMeta?.length === 39, tag('the copy replaced the device\'s records: 39 records, 39 bases, one syncState row'), `${JSON.stringify(counts)} syncMeta ${done.stores.syncMeta?.length}`);
    check(!done.stores.recipes.some((r) => r.id === deviceOnly.id), tag('the device-only recipe is gone'));
    const refMoved = differing(REFERENCE_STORES, before, done);
    check(refMoved.length === 0, tag('the library and the other reference tables are as before'), refMoved.join('; '));
    check(sameRows(before.stores.drafts, done.stores.drafts), tag('the kept draft is still in the drafts store, unchanged'));
    check(new URL(page.url()).pathname === '/notebook/pineapple/pineapple-v1', tag('Start loads the address the panel stood on'), page.url());
    const penField = page.locator('textarea[aria-label="Why"]');
    await penField.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
    const value = await penField.inputValue().catch(() => '');
    check(value.includes(PEN_LINE) && (await bodyText(page)).includes(KEPT_WORDS), tag('the kept plan draft reopens on its version, with its line and "Draft kept. Cancel discards it."'), JSON.stringify(value));
    console.log(`INFO ${engine} database version after the copy: ${done.version}`);
    await made.context.close();
  } catch (error) {
    fail(tag(`walk threw: ${error.stack ?? error.message}`));
  } finally {
    await browser.close().catch(() => {});
    if (server) await server.stop().catch((error) => fail(tag(error.message)));
  }
}

// ---- --failed-upgrade --------------------------------------------------------------------------------

async function failedUpgradeEngine(engine, launcher, launchOptions, oldDist) {
  const tag = (line) => `${engine} ${line}`;
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const browser = await launcher.launch(launchOptions);
  let server = null;
  try {
    const made = await makeOldProfile(browser, port, engine, oldDist);
    server = made.server;
    const { page, context } = made;
    check(made.profile.version === 10, tag('the old build wrote database version 10'), String(made.profile.version));
    await server.stop();
    server = await meetNewBuild({ page, base, port, engine, tag, oldDist, label: 'fail-new' });
    const before = await readDb(page, PROFILE_STORES);
    check(before.version === 10 && before.stores.drafts?.length === 1 && before.stores.recipes.length > 0 && before.stores.versions.length > 0 && before.stores.batches.length > 0, tag('the profile is at 10 before Update, with its records and one kept draft'), `${before.version}`);

    // The script is added to this one page before Update is pressed, so it runs on the new build's boot.
    await page.addInitScript(failSyncMeta);
    await page.click('.shell__tools > button.sc-barbtn');
    await page.waitForFunction((line) => document.querySelector('.app-boot')?.textContent === line, BOOT_LINE, { timeout: 30000 }).catch(() => {});
    const line = await page.evaluate(() => document.querySelector('.app-boot')?.textContent ?? null);
    check(line === BOOT_LINE, tag(`the page shows the boot line "${BOOT_LINE}"`), JSON.stringify(line));
    check((await entryScriptOf(page).catch(() => null)) === entryScriptIn(DIST), tag('and it is the new build that failed to open'));
    const stuck = await readDb(page, PROFILE_STORES);
    console.log(`INFO ${engine} database version after the failed upgrade: ${stuck.version}`);
    check(stuck.version === 10, tag('the database stays at 10'), String(stuck.version));
    const moved = differing(PROFILE_STORES, before, stuck);
    check(moved.length === 0, tag('and every record is deep-equal to its snapshot'), moved.join('; '));
    check(!Object.keys(stuck.stores).some((name) => name === 'syncMeta' || name === 'syncState'), tag('no new store was left behind'));

    // The script removed: a new page in the same context keeps the profile.
    await page.close();
    const fresh = await context.newPage();
    await fresh.goto(`${base}/notebook/pineapple/pineapple-v1`, { waitUntil: 'load', timeout: 30000 });
    await h1(fresh, 'Ready', 60000);
    const titles = await titlesSeen(fresh);
    check(titles.includes('Getting your copy'), tag('with the script removed the app upgrades and shows Getting your copy'), JSON.stringify(titles));
    const upgraded = await readDb(fresh, [...PROFILE_STORES, 'syncMeta', 'syncState']);
    console.log(`INFO ${engine} database version on the new page: ${upgraded.version}`);
    // Plan 17-04 moved this pin on purpose: the new build's database is at 12 since Phase 17.
    check(upgraded.version === 12, tag('the database is at 12 on the new page'), String(upgraded.version));
    await context.close();
  } catch (error) {
    fail(tag(`walk threw: ${error.stack ?? error.message}`));
  } finally {
    await browser.close().catch(() => {});
    if (server) await server.stop().catch((error) => fail(tag(error.message)));
  }
}

// ---- --two-tabs --------------------------------------------------------------------------------------

async function twoTabsEngine(engine, launcher, launchOptions) {
  const tag = (line) => `${engine} ${line}`;
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  let server = await startServer(`${engine}-tabs`, DIST, port, { dev: true });
  const browser = await launcher.launch(launchOptions);
  try {
    // Service workers blocked, so context.route sees the pages' requests.
    const context = await browser.newContext({ viewport: VIEWPORT, serviceWorkers: 'block' });
    await context.addInitScript(recordTitles);
    // Every /api/copy request is held until both pages show the panel's Getting your copy; after the
    // release a request goes straight through.
    const held = [];
    let released = false;
    await context.route(
      (url) => url.pathname === '/api/copy',
      (route) => {
        if (released) return route.continue();
        held.push(route);
      },
    );
    const one = await context.newPage();
    const two = await context.newPage();
    await Promise.all([one.goto(`${base}/notebook`, { waitUntil: 'load', timeout: 30000 }), two.goto(`${base}/notebook`, { waitUntil: 'load', timeout: 30000 })]);
    await Promise.all([h1(one, 'Getting your copy', 30000), h1(two, 'Getting your copy', 30000)]);
    // Both tabs ask for the first page; wait for both requests, and go on with what came after 5 s.
    const deadline = Date.now() + 5000;
    while (held.length < 2 && Date.now() < deadline) await sleep(100);
    check(held.length >= 1, tag('/api/copy is held while both pages show Getting your copy'), `${held.length} held`);
    console.log(`INFO ${engine} held /api/copy requests: ${held.length}`);
    released = true;
    for (const route of held.splice(0)) await route.continue();
    await Promise.all([h1(one, 'Ready', 60000), h1(two, 'Ready', 60000)]);
    pass(tag('both tabs end Ready'));
    const stored = await readDb(one, [...RECORD_STORES, 'syncMeta', 'syncState']);
    const counts = Object.fromEntries(RECORD_STORES.map((name) => [name, stored.stores[name]?.length]));
    check(isDeepStrictEqual(counts, SEED_COUNTS) && stored.stores.syncState?.length === 1 && stored.stores.syncMeta?.length === 39, tag('the store holds the 39 records once, with one syncState row'), `${JSON.stringify(counts)} syncMeta ${stored.stores.syncMeta?.length} syncState ${stored.stores.syncState?.length}`);
    const second = await readDb(two, [...RECORD_STORES, 'syncMeta', 'syncState']);
    check(differing([...RECORD_STORES, 'syncMeta', 'syncState'], stored, second).length === 0, tag('and the second tab reads the same store'));
    await context.close();
  } catch (error) {
    fail(tag(`walk threw: ${error.stack ?? error.message}`));
  } finally {
    await browser.close().catch(() => {});
    if (server) await server.stop().catch((error) => fail(tag(error.message)));
  }
}

// ---- --second-identity -------------------------------------------------------------------------------

async function secondIdentityEngine(engine, launcher, launchOptions) {
  const tag = (line) => `${engine} ${line}`;
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const label = `${engine}-2id`;
  let server = await startServer(label, DIST, port, { dev: true });
  const browser = await launcher.launch(launchOptions);
  try {
    for (const [who, headers] of [
      ['the first maker', {}],
      ['the second maker', { 'X-Dev-Identity': 'other@sprinkles.test' }],
    ]) {
      const context = await browser.newContext({ viewport: VIEWPORT, extraHTTPHeaders: headers });
      const page = await context.newPage();
      await joinDevice(page, `${base}/notebook`);
      await page.waitForSelector('.shell', { timeout: 20000 });
      const stored = await readDb(page, [...RECORD_STORES, 'syncState']);
      const counts = Object.fromEntries(RECORD_STORES.map((name) => [name, stored.stores[name]?.length]));
      check(isDeepStrictEqual(counts, SEED_COUNTS) && stored.stores.syncState?.length === 1, tag(`${who}'s device holds its own seed copy of 39 records`), JSON.stringify(counts));
      await context.close();
    }

    // Stop the server for real, then read the scratch site's local D1 (nothing holds the database now; the
    // next startServer call would remove the site).
    await server.stop();
    server = null;
    const site = path.join(SCRATCH, `walk-site-${label}`);
    const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
    for (const key of Object.keys(env)) if (key.startsWith('CLOUDFLARE_')) delete env[key];
    const ran = spawnSync(
      WRANGLER,
      ['d1', 'execute', 'DB', '--local', '--config', path.join(site, 'worker-dev', 'wrangler.jsonc'), '--json', '--command', 'SELECT maker_id, COUNT(*) AS n FROM records GROUP BY maker_id'],
      { cwd: site, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    if (ran.status !== 0) throw new Error(`wrangler d1 execute failed (exit ${ran.status}): ${ran.stdout}${ran.stderr}`.slice(0, 1500));
    const parsed = JSON.parse(ran.stdout.slice(ran.stdout.indexOf('[')));
    const rows = parsed[0]?.results ?? [];
    console.log(`INFO ${engine} records by maker: ${JSON.stringify(rows)}`);
    check(rows.length === 2 && new Set(rows.map((r) => r.maker_id)).size === 2 && rows.every((r) => r.n === 39), tag('the central D1 holds two distinct makers with 39 records each'), JSON.stringify(rows));
  } catch (error) {
    fail(tag(`walk threw: ${error.stack ?? error.message}`));
  } finally {
    await browser.close().catch(() => {});
    if (server) await server.stop().catch((error) => fail(tag(error.message)));
  }
}

// ---- --serve-lan: the dev entry on the Mac's LAN address for the iPad rows (plan 16-15) ----------------

// The first private IPv4 address (10/8, 172.16/12, 192.168/16) on any non-internal interface, read from
// os.networkInterfaces, with the interface's name and which of the three ranges it is in. Nothing else of the
// network is read or printed.
function lanAddress(interfaces = os.networkInterfaces()) {
  for (const [name, entries] of Object.entries(interfaces)) {
    for (const entry of entries ?? []) {
      if (entry.internal || (entry.family !== 'IPv4' && entry.family !== 4)) continue;
      const [a, b] = entry.address.split('.').map(Number);
      const range = a === 10 ? '10/8' : a === 172 && b >= 16 && b <= 31 ? '172.16/12' : a === 192 && b === 168 ? '192.168/16' : null;
      if (range) return { name, address: entry.address, range };
    }
  }
  return null;
}

// True when something already answers on the port: serving over it would print a LAN line for a server that
// is not this one.
const portInUse = (port) =>
  new Promise((resolve) => {
    const socket = net.connect({ host: '127.0.0.1', port });
    socket.setTimeout(2000, () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
  });

async function serveLan() {
  const found = lanAddress();
  if (!found) {
    console.log('FAIL --serve-lan: no private IPv4 address (10/8, 172.16/12 or 192.168/16) on any non-internal interface; nothing is served');
    process.exit(1);
  }
  if (await portInUse(LAN_PORT)) {
    console.log(`FAIL --serve-lan: port ${LAN_PORT} already answers; stop what holds it (by its process id) and run this again`);
    process.exit(1);
  }
  let server;
  try {
    server = await startServer(AHEAD ? 'lan-ahead' : 'lan', DIST, LAN_PORT, { ip: '0.0.0.0', dev: true, vars: AHEAD ? { DEV_DATA_VERSION: 2 } : {} });
  } catch (error) {
    console.log(`FAIL --serve-lan: ${error.message.split('\n')[0]}`);
    process.exit(1);
  }
  console.log(`LAN http://${found.address}:${LAN_PORT}/`);
  console.log(`NOTE ${AHEAD ? 'ahead (DEV_DATA_VERSION 2)' : 'data version 1'}; interface ${found.name}, range ${found.range}; stops on SIGINT or SIGTERM`);
  await new Promise((resolve) => {
    process.once('SIGINT', resolve);
    process.once('SIGTERM', resolve);
  });
  await server.stop();
  console.log('LAN stopped');
  process.exit(0);
}

// ---- run ---------------------------------------------------------------------------------------------

if (MODE === '--serve-lan') await serveLan();

try {
  const oldDist = MODE === '--old-profile' || MODE === '--failed-upgrade' ? makeOldBuild() : null;
  for (const [engine, launcher, options] of ENGINES) {
    if (MODE === '--old-profile') await oldProfileEngine(engine, launcher, options, oldDist);
    else if (MODE === '--failed-upgrade') await failedUpgradeEngine(engine, launcher, options, oldDist);
    else if (MODE === '--two-tabs') await twoTabsEngine(engine, launcher, options);
    else if (MODE === '--second-identity') await secondIdentityEngine(engine, launcher, options);
    else if (MODE === '--signin-joined') await signinJoinedEngine(engine, launcher, options);
    else await defaultEngine(engine, launcher, options);
  }
} catch (error) {
  fail(`walk threw: ${error.stack ?? error.message}`);
}
await sleep(0);

const { passes, failures } = tally();
if (failures === 0) {
  console.log(`WALK PASS ${passes} checks`);
  process.exit(0);
}
console.log(`WALK FAIL ${failures} lines`);
process.exit(1);
