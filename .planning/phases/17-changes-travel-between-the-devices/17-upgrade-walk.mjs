// 17-04: the 11 to 12 database upgrade (STORE-06, CLASH-02, SYNC-08) tried on a copy in the old shape, in the
// engine that matters. DB_VERSION 12 adds the stores kept and syncNotes and nothing else (the update pattern's
// kind 2, .planning/notes/2026-12-13-update-pattern.md). Playwright WebKit runs first, then desktop Chrome through
// the installed Google Chrome, at 1366 by 1024. Neither is the iPad: every result here is device-unverified.
//
// The old build is the build of c202c0ec (the commit 16-RECORD.md names as deployed), made from `git archive`
// with SPRINKLES_CENTRAL=on, so the profile it writes is a joined device's: a first copy taken, with syncMeta
// and syncState rows, the shape every device in use has. The walk makes the profile through that build's own
// controls, serves the new build (PROBE_DIST, also SPRINKLES_CENTRAL=on) at the same origin and port, and lets
// the old build's own Update bring it in.
//
// Usage from the repo root (PROBE_DIST a scratch build made with SPRINKLES_CENTRAL=on, never app/dist; WRANGLER
// the repo's own wrangler, app/node_modules/.bin/wrangler (4.169.0), as 16-check.sh lines 98-99 set it; the
// Phase 15 walk this file imports exits at import unless both are set):
//   PROBE_DIST=<scratch build> WRANGLER=<wrangler 4.169.0> \
//     node .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs [--failed-upgrade] [--engine=webkit|chrome]
//
// Modes (each ends with WALK PASS <n> checks, else WALK FAIL <m> lines; exit 0 or 1 to match):
//   (none)             the old profile (an edit saved through Next version and Save, which makes a new version,
//                      and a kept plan draft on that new version) meets the new build through the old build's
//                      own Update; every row is as it was and kept and syncNotes are there and empty
//   --failed-upgrade   the same profile, the 'kept' store made to fail to be created: the boot line, the profile
//                      still at 11 and unchanged, no new store; then a new page without the script upgrades
//
// While the new build is read, the device's sync lock is held from a holder page, so every run of the new build
// (the open run included) is told busy at once, sends no request and writes nothing: a run on open cannot move
// syncMeta or syncState, in either engine (review K19, T-17-47). The one request outside the lock is the open
// check (GET /api/state, DeviceState.jsx, plan 17-13), and it writes nothing on the device. The context's /api/
// requests are still aborted, but that acts only in Chrome: WebKit's routing does not see the requests of a page
// a service worker controls (plan 17-14 deviation 1). So the proof is read in the page, in both engines: a record
// of the lock requests (the open run asked and was given null) and a record of the /api/ requests (only the open
// check). The walk compares every row of the record stores, the reference tables, the drafts and syncMeta, and
// the syncState device row's Phase 16 fields (key, dataVersion, cursor, copiedAt).
//
// It writes nothing under app/: the old build and the scratch sites live in the Phase 15 walk's scratch folder
// (os.tmpdir()/sprinkles-15, so set TMPDIR to a folder of your own).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import { DIST, SCRATCH, check, fail, freePort, nudge, sleep, startServer, tally, waitForUpdate, within } from '../15-sprinkles-opens-with-no-connection/15-offline-walk.mjs';
import { joinDevice } from '../16-the-central-store-and-each-device-s-first-copy/16-api-fake.mjs';
import { holdSyncLock, holderPage, SYNC_LOCK_NAME } from './17-sync-walk.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const APP = path.join(REPO_ROOT, 'app');

const VIEWPORT = { width: 1366, height: 1024 };
const OLD_COMMIT = 'c202c0ec';
const BOOT_LINE = 'Couldn’t open your recipes. Try reloading.';
const KEPT_WORDS = 'Draft kept. Cancel discards it.';
const PEN_LINE = 'walk upgrade pen line';
const VERSION_NAME = 'walk more milk';
const MILK_GRAMS = '350';
const MILK_LABEL = 'Whole Milk 3.3%, grams';
// Every store whose rows the walk holds equal across the upgrade (syncState is compared on its Phase 16 fields).
const COMPARED = ['recipes', 'versions', 'batches', 'library', 'machines', 'styles', 'scales', 'problems', 'drafts', 'syncMeta'];
const PROFILE_STORES = [...COMPARED, 'syncState'];
const NEW_STORES = ['kept', 'syncNotes'];
const SYNC_STATE_FIELDS = ['key', 'dataVersion', 'cursor', 'copiedAt'];

const argv = process.argv.slice(2);
const MODE = argv.includes('--failed-upgrade') ? '--failed-upgrade' : 'default';
const ONLY = argv.find((a) => a.startsWith('--engine='))?.slice('--engine='.length);
const ENGINES = [
  ['webkit', webkit, {}],
  ['chrome', chromium, { channel: 'chrome' }],
].filter(([name]) => !ONLY || ONLY === name);

// ---- in the page ------------------------------------------------------------------------------------

// Added to one page: the 11 to 12 upgrade's kept store fails to be created, inside the versionchange
// transaction, as a store the browser cannot make would.
function failKept() {
  const original = IDBDatabase.prototype.createObjectStore;
  IDBDatabase.prototype.createObjectStore = function (name, ...rest) {
    if (name === 'kept') throw new DOMException('the walk refuses this store', 'InvalidStateError');
    return original.call(this, name, ...rest);
  };
}

// Added to every page of the context, with SYNC_LOCK_NAME as its argument. It keeps two records on window and passes
// every call through unchanged. The route's count is no proof here: WebKit's context routing does not see the
// requests of a page a service worker controls (plan 17-14 deviation 1), so it reads 0 in WebKit whatever the page
// sends. __walkApi gets one entry per fetch of /api or under /api/ ("GET /api/state": method, pathname, no query,
// no body, no header). __walkLocks gets one entry per request for the sync lock: whether it asked ifAvailable and
// whether its callback was given a lock (granted true) or null (granted false; null until the callback runs).
function recordSync(lockName) {
  window.__walkApi = [];
  window.__walkLocks = [];
  const realFetch = window.fetch;
  window.fetch = function (input, init) {
    try {
      const asRequest = input && typeof input === 'object' && typeof input.url === 'string' && typeof input.method === 'string';
      const url = new URL(asRequest ? input.url : String(input), location.href);
      if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
        const method = String(init?.method ?? (asRequest ? input.method : 'GET')).toUpperCase();
        window.__walkApi.push(`${method} ${url.pathname}`);
      }
    } catch {
      // A value fetch itself would refuse: the original call below says so.
    }
    return realFetch.apply(this, arguments);
  };
  if (typeof LockManager === 'undefined') return;
  const realRequest = LockManager.prototype.request;
  LockManager.prototype.request = function (name, ...rest) {
    const callback = rest[rest.length - 1];
    if (name !== lockName || typeof callback !== 'function') return realRequest.call(this, name, ...rest);
    const entry = { ifAvailable: Boolean(rest.length > 1 && rest[0]?.ifAvailable), granted: null };
    window.__walkLocks.push(entry);
    return realRequest.call(this, name, ...rest.slice(0, -1), (lock) => {
      entry.granted = lock !== null;
      return callback(lock);
    });
  };
}

// Waits up to 15 s in the page for a request for the sync lock that asked ifAvailable and was given null.
async function checkOpenRunBusy(page, tag) {
  const told = await page
    .waitForFunction(() => (window.__walkLocks ?? []).some((entry) => entry.ifAvailable && entry.granted === false), null, { timeout: 15000 })
    .then(() => true, () => false);
  check(told, tag('the new build\'s open run asked for the sync lock the walk holds and was told busy, so it ended with no request'), JSON.stringify(await page.evaluate(() => window.__walkLocks ?? null).catch(() => null)));
}

// Reads the /api/ requests the page made, prints them, and holds them to the open check alone.
async function checkNoSyncRequest(page, engine, tag) {
  const requests = await page.evaluate(() => window.__walkApi ?? null);
  const list = Array.isArray(requests) ? requests : [];
  console.log(`INFO ${engine} /api/ requests the new build made while it was read, read in the page: ${requests === null ? 'no record' : list.length}${list.length ? ` [${list.join(', ')}]` : ''}`);
  check(Array.isArray(requests) && list.every((entry) => entry === 'GET /api/state'), tag('the new build made no sync request while it was read: every /api/ request it made is the open check (GET /api/state)'), JSON.stringify(requests));
}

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

const bodyText = (page) => page.evaluate(() => document.body.innerText);
const entryScriptOf = (page) => page.evaluate(() => new URL(document.querySelector('script[type="module"][src*="/assets/"]').src).pathname);
const entryScriptIn = (dist) => new URL(readFileSync(path.join(dist, 'index.html'), 'utf8').match(/<script[^>]*type="module"[^>]*src="([^"]+)"/)[1], 'http://x').pathname;

const sameRows = (a, b) => isDeepStrictEqual(a ?? null, b ?? null);
const syncStateFields = (rows) => (rows ?? []).map((row) => Object.fromEntries(SYNC_STATE_FIELDS.map((field) => [field, row[field]])));
// Which of the compared stores differ between two reads, as "name (n then m rows)"; the syncState device row on
// its Phase 16 fields only.
function differing(before, after) {
  const moved = COMPARED.filter((name) => !sameRows(before.stores[name], after.stores[name])).map((name) => `${name} (${before.stores[name]?.length} then ${after.stores[name]?.length} rows)`);
  if (!sameRows(syncStateFields(before.stores.syncState), syncStateFields(after.stores.syncState))) moved.push('syncState (the device row\'s key, dataVersion, cursor or copiedAt moved)');
  return moved;
}

// ---- the version-11 profile written by the previous build's own controls -------------------------------

// The build of c202c0ec (the commit 16-RECORD.md names as deployed), made from `git archive` in the scratch
// folder with the checkout's node_modules linked, with SPRINKLES_CENTRAL=on so its profile is a joined device's.
// Its DB_VERSION is confirmed to be 11 first. No tracked file changes. Made once and reused by every mode and
// engine of one run.
function makeOldBuild() {
  const shown = spawnSync('git', ['-C', REPO_ROOT, 'show', `${OLD_COMMIT}:app/src/store/db.js`], { encoding: 'utf8' });
  if (shown.status !== 0) throw new Error(`git show ${OLD_COMMIT}:app/src/store/db.js failed: ${shown.stderr}`);
  const declared = shown.stdout.match(/export const DB_VERSION = (\d+);/)?.[1];
  if (declared !== '11') throw new Error(`the build of ${OLD_COMMIT} declares DB_VERSION ${declared}, not 11`);

  const root = path.join(SCRATCH, 'app-old-17');
  const out = path.join(SCRATCH, 'dist-old-17');
  const marker = path.join(SCRATCH, 'dist-old-17.commit');
  if (existsSync(marker) && readFileSync(marker, 'utf8') === OLD_COMMIT && existsSync(path.join(out, 'index.html'))) return out;
  rmSync(root, { recursive: true, force: true });
  rmSync(out, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });
  const archived = spawnSync('sh', ['-c', 'git -C "$1" archive "$2" app | tar -x -C "$3"', 'sh', REPO_ROOT, OLD_COMMIT, root], { encoding: 'utf8' });
  if (archived.status !== 0) throw new Error(`git archive ${OLD_COMMIT} app failed: ${archived.stderr}`);
  const copy = path.join(root, 'app');
  symlinkSync(path.join(APP, 'node_modules'), path.join(copy, 'node_modules'));
  const env = { ...process.env, SPRINKLES_CENTRAL: 'on' };
  const built = spawnSync(process.execPath, [path.join(copy, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--outDir', out, '--emptyOutDir'], { cwd: copy, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (built.status !== 0) throw new Error(`the build of ${OLD_COMMIT} did not build: ${(built.stderr || built.stdout).split('\n').slice(-8).join(' | ')}`);
  writeFileSync(marker, OLD_COMMIT);
  return out;
}

// The old build's own controls on a joined device: the first copy is taken (Ready, Start), then the pineapple
// version's Next version (it has a seeded batch, so Save over is not offered), a gram figure changed and a name
// given, Save as new version (a new version, the edit saved on the device), then Next version again on that new
// version and a line typed in its Why pen, given 600 ms to be written (a kept plan draft).
async function makeOldProfile(browser, port, engine, oldDist) {
  const base = `http://127.0.0.1:${port}`;
  const server = await startServer(`${engine}-17-old-${MODE.slice(2)}`, oldDist, port, { dev: true });
  try {
    const context = await browser.newContext({ viewport: VIEWPORT });
    const page = await context.newPage();
    await joinDevice(page, `${base}/notebook`);
    await page.waitForSelector('.shell', { timeout: 20000 });
    // The worker controls the page before the new build is served (one reload is allowed to take control).
    if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
      await within(30000, page.evaluate(() => navigator.serviceWorker.ready.then(() => true)), 'the worker becoming ready');
      await page.reload({ waitUntil: 'load' });
    }
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 15000 });
    await page.waitForSelector('.shell', { timeout: 20000 });

    await page.goto(`${base}/notebook/pineapple/pineapple-v1`, { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Next version', exact: true }).click();
    const grams = page.getByLabel(MILK_LABEL);
    await grams.click();
    await grams.fill(MILK_GRAMS);
    await page.getByLabel('Version name').fill(VERSION_NAME);
    await page.getByRole('button', { name: /^Save as new version/ }).click();
    await page.waitForURL((url) => url.pathname.startsWith('/notebook/pineapple/') && !url.pathname.endsWith('/pineapple-v1'), { timeout: 15000 });

    await page.getByRole('button', { name: 'Next version', exact: true }).click();
    const field = page.locator('textarea[aria-label="Why"]');
    await field.waitFor({ state: 'visible', timeout: 10000 });
    await field.click();
    await page.keyboard.type(PEN_LINE);
    await page.waitForTimeout(600);
    const profile = await readDb(page, PROFILE_STORES);
    const saved = (profile.stores.versions ?? []).find((v) => v.versionLabel === VERSION_NAME);
    const plan = (profile.stores.drafts ?? []).find((d) => d.kind === 'plan' && JSON.stringify(d.payload).includes(PEN_LINE));
    if (!saved) throw new Error(`the saved version "${VERSION_NAME}" was not in the versions store`);
    if (!plan) throw new Error('the plan pen\'s line was not in the drafts store after 600 ms');
    return { server, context, page, base, saved, plan, profile };
  } catch (error) {
    await server.stop().catch(() => {});
    throw error;
  }
}

// The old build is still the one on screen after the new build is served and the page reloaded, and the old bar
// offers Update once the new worker has installed. The device's sync lock is held from a holder page, taken once
// the new build's server is up and kept until the context closes (the lock is lost if its page reloads, so that
// page is never navigated), so every run of the new build ends busy: it sends no request and writes nothing, in
// both engines (review K19, T-17-47). The old build has no sync engine, so the held lock changes nothing before
// Update. The open check (GET /api/state) is the one request outside the lock, and it writes nothing on the
// device. Every /api/ request of the context is still aborted, which acts only in Chrome (WebKit's routing does not
// see a worker-controlled page's requests); the in-page records (recordSync) are the proof in both engines.
// Returns the new server, a count of the requests the route aborted, and the holder page and its release.
async function meetNewBuild({ context, page, base, port, engine, tag, oldDist, label }) {
  const aborted = { count: 0 };
  await context.addInitScript(recordSync, SYNC_LOCK_NAME);
  await context.route(
    (url) => url.pathname === '/api' || url.pathname.startsWith('/api/'),
    (route) => {
      aborted.count += 1;
      return route.abort();
    },
  );
  const server = await startServer(`${engine}-17-${label}`, DIST, port, { dev: true });
  const holder = await holderPage(context, base);
  const release = await holdSyncLock(holder);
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
  return { server, aborted, holder, release };
}

const UPDATE_BUTTON = '.shell__tools > button.sc-barbtn';

// ---- default mode ------------------------------------------------------------------------------------

async function upgradeEngine(engine, launcher, launchOptions, oldDist) {
  const tag = (line) => `${engine} ${line}`;
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const browser = await launcher.launch(launchOptions);
  let server = null;
  try {
    const made = await makeOldProfile(browser, port, engine, oldDist);
    server = made.server;
    const { page, context, saved, plan } = made;
    const before = made.profile;
    check(before.version === 11, tag('the old build wrote database version 11'), String(before.version));
    check(!(before.stores.kept) && !(before.stores.syncNotes), tag('and the old profile has neither kept nor syncNotes'));
    check(before.stores.syncState?.length === 1 && (before.stores.syncMeta?.length ?? 0) > 0, tag('it is a joined device: one syncState row and syncMeta rows'), `syncState ${before.stores.syncState?.length}, syncMeta ${before.stores.syncMeta?.length}`);
    check(saved.rows?.some((row) => row.ingredientName === 'Whole Milk 3.3%' && row.portions?.some((portion) => String(portion.grams) === MILK_GRAMS)), tag(`the edit is saved on the device: version "${VERSION_NAME}" holds ${MILK_GRAMS} g of the milk`), JSON.stringify(saved.rows?.[0]?.portions));
    check(before.stores.drafts?.length === 1 && plan.versionId === saved.id, tag('and one kept plan draft sits on that new version'), `${before.stores.drafts?.length} drafts`);
    console.log(`INFO ${engine} database version before: ${before.version}`);

    await server.stop();
    const met = await meetNewBuild({ context, page, base, port, engine, tag, oldDist, label: 'new' });
    server = met.server;
    // The snapshot the upgrade is held to is read here, after the old page's reload: the page's pagehide flush
    // may rewrite the kept draft's updatedAt, which is the old build's own doing and not the upgrade's. The
    // records themselves must not have moved since the first read.
    const snapshot = await readDb(page, PROFILE_STORES);
    const settled = COMPARED.filter((name) => name !== 'drafts' && !sameRows(before.stores[name], snapshot.stores[name]));
    check(snapshot.version === 11 && settled.length === 0 && snapshot.stores.drafts?.length === 1, tag('the new build is waiting and the profile is still at 11, as the old build left it'), settled.join('; '));

    await page.click(UPDATE_BUTTON);
    await page.waitForFunction((src) => document.querySelector('script[type="module"][src*="/assets/"]')?.src.endsWith(src), entryScriptIn(DIST), { timeout: 60000 });
    await page.waitForSelector('.shell', { timeout: 30000 });
    const grams = page.getByLabel(MILK_LABEL);
    await grams.waitFor({ state: 'visible', timeout: 30000 });
    check((await entryScriptOf(page)) === entryScriptIn(DIST), tag('Update loaded the new build'), await entryScriptOf(page));
    await checkOpenRunBusy(page, tag);

    const after = await readDb(page, [...PROFILE_STORES, ...NEW_STORES]);
    console.log(`INFO ${engine} database version after Update: ${after.version}`);
    check(after.version === 12, tag('Update upgraded the database to 12'), String(after.version));
    const moved = differing(snapshot, after);
    check(moved.length === 0, tag('the recipes, versions, batches, library, seed tables, drafts and syncMeta deep-equal their snapshot, and the syncState device row\'s Phase 16 fields are as they were'), moved.join('; '));
    check(NEW_STORES.every((name) => Array.isArray(after.stores[name]) && after.stores[name].length === 0), tag('kept and syncNotes are there and empty'), JSON.stringify(NEW_STORES.map((name) => after.stores[name]?.length)));
    check((await grams.inputValue()) === MILK_GRAMS && (await page.locator('textarea[aria-label="Why"]').inputValue()).includes(PEN_LINE) && (await bodyText(page)).includes(KEPT_WORDS), tag(`the page shows the new version with its saved ${MILK_GRAMS} g, its kept line and "${KEPT_WORDS}"`));
    await checkNoSyncRequest(page, engine, tag);
    console.log(`INFO ${engine} /api/ requests aborted while the new build was read: ${met.aborted.count}`);
    await context.close();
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
    const before = made.profile;
    check(before.version === 11, tag('the old build wrote database version 11'), String(before.version));
    await server.stop();
    const met = await meetNewBuild({ context, page, base, port, engine, tag, oldDist, label: 'fail-new' });
    server = met.server;
    // The snapshot is read after the old page's reload (see the default mode): its pagehide flush may rewrite
    // the kept draft's updatedAt, which is the old build's doing and not the upgrade's.
    const waiting = await readDb(page, PROFILE_STORES);
    const settled = COMPARED.filter((name) => name !== 'drafts' && !sameRows(before.stores[name], waiting.stores[name]));
    check(waiting.version === 11 && settled.length === 0 && waiting.stores.drafts?.length === 1, tag('the profile is at 11 before Update, with its records and one kept draft'), `${waiting.version} ${settled.join('; ')}`);

    // The script is added to this one page before Update is pressed, so it runs on the new build's boot.
    await page.addInitScript(failKept);
    await page.click(UPDATE_BUTTON);
    await page.waitForFunction((line) => document.querySelector('.app-boot')?.textContent === line, BOOT_LINE, { timeout: 30000 }).catch(() => {});
    const line = await page.evaluate(() => document.querySelector('.app-boot')?.textContent ?? null);
    check(line === BOOT_LINE, tag(`the page shows the boot line "${BOOT_LINE}"`), JSON.stringify(line));
    check((await entryScriptOf(page).catch(() => null)) === entryScriptIn(DIST), tag('and it is the new build that failed to open'));
    const stuck = await readDb(page, [...PROFILE_STORES, ...NEW_STORES]);
    console.log(`INFO ${engine} database version after the failed upgrade: ${stuck.version}`);
    check(stuck.version === 11, tag('the database stays at 11'), String(stuck.version));
    const moved = differing(waiting, stuck);
    check(moved.length === 0, tag('and every row is deep-equal to its snapshot'), moved.join('; '));
    check(!Object.keys(stuck.stores).some((name) => NEW_STORES.includes(name)), tag('no new store was left behind'));

    // The script removed: a new page in the same context keeps the profile and the next open upgrades it.
    await page.close();
    const fresh = await context.newPage();
    await fresh.goto(`${base}/notebook`, { waitUntil: 'load', timeout: 30000 });
    await fresh.waitForSelector('.shell', { timeout: 60000 });
    await checkOpenRunBusy(fresh, tag);
    const upgraded = await readDb(fresh, [...PROFILE_STORES, ...NEW_STORES]);
    console.log(`INFO ${engine} database version on the new page: ${upgraded.version}`);
    check(upgraded.version === 12, tag('with the script removed the next open upgrades: the database is at 12 on the new page'), String(upgraded.version));
    const movedAfter = differing(waiting, upgraded);
    check(movedAfter.length === 0 && NEW_STORES.every((name) => Array.isArray(upgraded.stores[name]) && upgraded.stores[name].length === 0), tag('with every row as it was and kept and syncNotes empty'), movedAfter.join('; '));
    await checkNoSyncRequest(fresh, engine, tag);
    await context.close();
  } catch (error) {
    fail(tag(`walk threw: ${error.stack ?? error.message}`));
  } finally {
    await browser.close().catch(() => {});
    if (server) await server.stop().catch((error) => fail(tag(error.message)));
  }
}

// ---- run ---------------------------------------------------------------------------------------------

try {
  const oldDist = makeOldBuild();
  for (const [engine, launcher, options] of ENGINES) {
    if (MODE === '--failed-upgrade') await failedUpgradeEngine(engine, launcher, options, oldDist);
    else await upgradeEngine(engine, launcher, options, oldDist);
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
