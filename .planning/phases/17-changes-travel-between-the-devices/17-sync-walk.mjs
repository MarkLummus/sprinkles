// 17-14: the two-device walk (STORE-01, SYNC-03 to SYNC-08, CLASH-01 to CLASH-03, SIGN-04). Every mode serves a
// switch-on build (SPRINKLES_CENTRAL=on) through the dev entry (app/worker-dev: the real Worker, the real /api and
// a local D1, only the identity provider replaced) from a scratch site this file makes, and opens two browser
// contexts, A and B, as two devices of one maker (the dev entry gives every request the same identity). Playwright
// WebKit runs first, then desktop Chrome through the installed Google Chrome, at 1366 by 1024. Neither is the iPad
// or the Mac's Safari: every result here is device-unverified until the end-of-phase rows.
//
// context.setOffline is never used (research Q9: it breaks every navigation in WebKit; 15-offline-walk.mjs lines
// 10-11). A device is offline when the walk aborts its context's /api/ requests with page.route and dispatches the
// window's offline event, and online again when it removes the route and dispatches online (K79). Because a real
// offline also makes navigator.onLine false, every walk page carries an init script that answers
// window.__walkOnline for navigator.onLine, so the app reads the walk's offline as the browser's own word, as it
// does on the iPad in airplane mode. The airplane-mode row checks the real network.
//
// Usage from the repo root. PROBE_DIST is a scratch build made with SPRINKLES_CENTRAL=on, never app/dist. WRANGLER
// is the repo's own app/node_modules/.bin/wrangler (4.169.0), as 16-check.sh lines 98-99 set it; the Phase 15 walk
// this file imports exits at import unless both are set. The walk's scratch folder is os.tmpdir()/sprinkles-17
// (plan 17-15's conform runs use sprinkles-17-conform, so neither empties the other's; K82).
//   PROBE_DIST=<scratch build> WRANGLER=<wrangler 4.169.0> \
//     node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs \
//       [--clash | --late | --pens | --two-tabs | --signin | --offline | --couldnt-check | --set-aside | --import |
//        --print | --narrow | --recount | --serve-lan] [--engine=webkit|chrome]
//
// Modes (each ends with its own WALK PASS <n> checks, else WALK FAIL <m> lines; exit 0 or 1 to match):
//   (none)             an edit saved on A shows on B when B returns to the page, with the page notice and Up to date
//                      on both bars; A's bar reads 1 change waiting while A's sync lock is held, Sending while a
//                      request is held past 500 ms, and Up to date once it is let go; a second edit made offline
//                      reads Offline, and Send now ends "Sent 1 change." and then "Nothing to send." (SYNC-03 to 05)
//   --clash            both offline, the same batch's tasting changed on both, then online one after the other: one
//                      body stands on both and the other is a kept copy; Clear on A, a run on B, gone from both;
//                      a churn change on A with a tasting change on B both land with no entry (CLASH-01, CLASH-02)
//   --late             B records a batch from a seed version offline, A saves over that version offline, both come
//                      online: the version is as B made it on both and A's edit is an Edit arrived late entry (CLASH-03)
//   --pens             a Next version pen open on B with typed words when A's change arrives: the pen notice, the
//                      words kept, B's bar reads "1 change not shown" (said once) until Cancel shows the change and
//                      the bar reads "Up to date" without saying it; a kept-draft round walks a draft left on Home
//                      through the bar, This device (the block, Send now, Not shown yet) and Go to draft; a last
//                      round ends with Save, which wins at the store (SYNC-06)
//   --two-tabs         two pages of one context are two tabs of one device: a Save in tab 1 shows in tab 2's bar
//                      with no request from tab 2, the runs never overlap, and a pen open in tab 2 holds a change
//                      tab 1 pulls, both tabs' bars reading "1 change not shown" until Cancel in tab 2 (K76). Then
//                      the try again: a Save whose tab is closed, or whose sync finds a tab that is closed mid sync or a
//                      failing store, is sent by a tab in sight with no nudge, the runs never overlapping, and a healthy
//                      Save makes no request from the other tab (261226-tip). Then, with Rename open in two tabs, a held
//                      change lands when the last of them lets go, and a focus event dispatched in the page checks once,
//                      moving neither the scroll place nor the focus, and costs no second check beside a return (261226-tiq).
//                      A real press on an empty part of the page checks once and keeps the scroll place; a first press
//                      on Rename keeps the form and the typed word, the change held until Cancel; and a return that
//                      raises focus twice before its own event checks once (261227-c2n)
//   --signin           the entry restarted with DEV_SIGNED_OUT: a run ends Sign in again; its button writes the
//                      kept drafts and leaves for the sign-in address; restarted signed in, the return sends what
//                      waited (SIGN-04)
//   --offline          three changes waiting offline: Offline · 3 waiting, said once; online again it sends and says
//                      Up to date. (SYNC-05)
//   --couldnt-check    a check answered 503 with an HTML page ends Couldn't check, on the bar, in the region and on
//                      This device; a reload with the route still on never shows Up to date or Sending; Offline wins;
//                      a Save turns it to Couldn't send; a check that goes through ends Up to date (decisions 15 to 17)
//   --set-aside        a record written to the local D1 with a body this build refuses is set aside on B with its
//                      entry; once the record is fixed in D1 a later run lands it and the entry goes (SYNC-08)
//   --import           Import only adds (261225-041): a file with one new recipe and version, imported on A, reaches B,
//                      nothing deleted and exactly those two more; a file exported before A's last edit, imported on B,
//                      sends nothing and A's edit stands on both (SYNC-07)
//   --print / --narrow the status item under the print medium, at 678, 600 and 393, and the To look at list at 393
//                      and 375, read from layout boxes (K62, K75)
//   --recount          500 records on one device, the waiting recount after a store change timed in each engine
//                      (INFO recount-ms; RECOUNT OVER 25 when WebKit's figure is over 25 ms; A4, K77)
//   --serve-lan        no walk: serves PROBE_DIST through the dev entry on the Mac's private address at port 8392
//                      until a signal, and prints LAN http://<address>:8392/
//
// What it writes: scratch sites and a scratch download folder under os.tmpdir()/sprinkles-17, nothing under app/.
// What it reaches: the local dev entry and the site's local D1 through wrangler d1 execute --local only; every
// CLOUDFLARE_ variable is removed from the environment of what it starts. It runs nothing against a hosted store.
//
// Exported for plan 17-15's conform: startEntry, restartEntry, holdApi, offlineApi, failedApi, holdSyncLock,
// joinPair, writeD1 (and the helpers beside them). Importing this file runs nothing; the modes run only when it is
// the script node was given (K83).
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import { stagedWorkerFiles } from '../../../app/scripts/deploy-checks.mjs';
import { SYNC_LOCK_NAME } from '../../../app/src/central/sync.js';
import { SEED_RECORDS } from '../../../app/worker/seed.generated.js';
import { codeFromVersionId } from '../../../app/src/domain/sheetCode.js';
import { DIST, check, fail, freePort, nudge, pass, sleep, tally, within } from '../15-sprinkles-opens-with-no-connection/15-offline-walk.mjs';
import { joinDevice } from '../16-the-central-store-and-each-device-s-first-copy/16-api-fake.mjs';

export { DIST, SYNC_LOCK_NAME, check, fail, freePort, nudge, pass, sleep, tally, within };

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const APP = path.join(REPO_ROOT, 'app');
const WRANGLER = process.env.WRANGLER ? path.resolve(process.env.WRANGLER) : null;

export const SCRATCH17 = path.resolve(os.tmpdir(), 'sprinkles-17');
export const VIEWPORT = { width: 1366, height: 1024 };
const LAN_PORT = 8392; // the neighbour of the Phase 16 walk's 8391, so a Phase 16 origin is not reused

// ---- the entry: the scratch site and the dev entry's process ---------------------------------------------

const running = new Set();
const accepts = (port, host = '127.0.0.1') =>
  new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const done = (answered) => {
      socket.destroy();
      resolve(answered);
    };
    socket.setTimeout(2000, () => done(false));
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
  });

// The environment of everything the walk starts: no CLOUDFLARE_ variable reaches it (T-17-63).
function cleanEnv() {
  const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
  for (const key of Object.keys(env)) if (key.startsWith('CLOUDFLARE_')) delete env[key];
  return env;
}

function workerFiles() {
  const listed = spawnSync('git', ['-C', REPO_ROOT, 'ls-files', '--cached', '--others', '--exclude-standard', '--', 'app/worker'], { encoding: 'utf8' });
  const files = listed.status === 0 ? stagedWorkerFiles(listed.stdout.split('\n').filter(Boolean)) : [];
  if (!files.includes('worker/index.js')) throw new Error(`git ls-files -- app/worker did not list app/worker/index.js (exit ${listed.status}): ${listed.stderr}`);
  return files;
}

// Starts wrangler dev for an entry that has a site, and waits until the Worker answers a page. The entry's
// process is the entry's own: stop() ends it, by its own process group.
async function spawnEntry(entry) {
  const varArgs = Object.entries(entry.vars).flatMap(([key, value]) => ['--var', `${key}:${value}`]);
  const probeHost = entry.ip === '0.0.0.0' ? '127.0.0.1' : entry.ip;
  const child = spawn(WRANGLER, ['dev', '--config', entry.config, '--ip', entry.ip, '--port', String(entry.port), ...varArgs], {
    cwd: entry.site,
    env: cleanEnv(),
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: true,
  });
  let log = '';
  child.stdout.on('data', (d) => (log += d));
  child.stderr.on('data', (d) => (log += d));
  let exited = false;
  const exitPromise = new Promise((resolve) =>
    child.once('exit', () => {
      exited = true;
      resolve();
    }),
  );
  const signal = (sig) => {
    try {
      process.kill(-child.pid, sig);
    } catch {
      try {
        child.kill(sig);
      } catch {
        /* already gone */
      }
    }
  };
  const server = {
    pid: child.pid,
    async stop() {
      running.delete(server);
      signal('SIGTERM');
      if (!(await Promise.race([exitPromise.then(() => true), sleep(5000).then(() => false)]))) {
        signal('SIGKILL');
        await Promise.race([exitPromise, sleep(5000)]);
      }
      const deadline = Date.now() + 15000;
      while (Date.now() < deadline && (await accepts(entry.port, probeHost))) await sleep(300);
      if (await accepts(entry.port, probeHost)) throw new Error(`wrangler dev still answers on port ${entry.port} after stop`);
    },
    kill: () => signal('SIGKILL'),
  };
  running.add(server);
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline && !exited) {
    if (await accepts(entry.port, probeHost)) {
      try {
        const res = await fetch(`http://${probeHost}:${entry.port}/`, { headers: { accept: 'text/html' } });
        if (res.status === 200) return server;
      } catch {
        /* not yet */
      }
    }
    await sleep(500);
  }
  await server.stop().catch(() => {});
  throw new Error(`wrangler dev did not answer on port ${entry.port} within 60 s\n${log.split('\n').slice(-15).join('\n')}`);
}
process.on('exit', () => {
  for (const server of running) server.kill();
});

// The mode's scratch site, made once (as 15-offline-walk.mjs's startServer makes it), and the entry started on it.
// The site is the Worker's files, the dev entry beside them, the migrations applied to its local D1 and a symlink
// to the build; vars (DEV_SIGNED_OUT, DEV_DATA_VERSION) go to wrangler as --var. Returns the entry: { label, site,
// config, port, ip, vars, base, dist, server }.
export async function startEntry(label, dist, port, { ip = '127.0.0.1', vars = {} } = {}) {
  if (!WRANGLER || !existsSync(WRANGLER)) throw new Error('WRANGLER is not set to a wrangler 4.169.0 binary');
  const site = path.join(SCRATCH17, `walk-site-${label}`);
  rmSync(site, { recursive: true, force: true });
  mkdirSync(path.join(site, 'worker'), { recursive: true });
  cpSync(path.join(APP, 'wrangler.jsonc'), path.join(site, 'wrangler.jsonc'));
  for (const file of workerFiles()) {
    mkdirSync(path.dirname(path.join(site, file)), { recursive: true });
    cpSync(path.join(APP, file), path.join(site, file));
  }
  symlinkSync(path.join(APP, 'node_modules'), path.join(site, 'node_modules'));
  symlinkSync(dist, path.join(site, 'dist'));
  const config = path.join(site, 'worker-dev', 'wrangler.jsonc');
  mkdirSync(path.join(site, 'worker-dev'), { recursive: true });
  for (const file of ['index.js', 'wrangler.jsonc']) cpSync(path.join(APP, 'worker-dev', file), path.join(site, 'worker-dev', file));
  cpSync(path.join(APP, 'worker', 'migrations'), path.join(site, 'worker', 'migrations'), { recursive: true });
  const entry = { label, site, config, port, ip, vars: { ...vars }, dist, base: `http://${ip === '0.0.0.0' ? '127.0.0.1' : ip}:${port}`, server: null };
  runD1(entry, ['d1', 'migrations', 'apply', 'DB']);
  if (entry.vars.DEV_DATA_VERSION !== undefined) {
    const version = String(entry.vars.DEV_DATA_VERSION);
    if (!/^[1-9][0-9]*$/.test(version)) throw new Error(`DEV_DATA_VERSION must be a positive whole number, got ${version}`);
    runD1(entry, ['d1', 'execute', 'DB', '--command', `UPDATE central_meta SET value = '${version}' WHERE key = 'data_version'`]);
  }
  entry.server = await spawnEntry(entry);
  return entry;
}

// Stops the entry and starts it again on the same site and port, with these vars, and does not remove the site, so
// the local D1 keeps its central rows across the restart (startServer removes the site on every call; K72).
export async function restartEntry(entry, vars = entry.vars) {
  if (entry.server) await entry.server.stop();
  entry.server = null;
  entry.vars = { ...vars };
  entry.server = await spawnEntry(entry);
  return entry;
}

export async function stopEntry(entry) {
  if (entry?.server) {
    const server = entry.server;
    entry.server = null;
    await server.stop();
  }
}

// wrangler d1 ... --local on the site's own dev config, cwd the site, no CLOUDFLARE_ variable (T-17-63).
function runD1(entry, args) {
  const ran = spawnSync(WRANGLER, [...args, '--local', '--config', entry.config], { cwd: entry.site, env: cleanEnv(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  if (ran.status !== 0) throw new Error(`wrangler ${args.slice(0, 2).join(' ')} failed (exit ${ran.status}): ${ran.stdout}${ran.stderr}`.slice(0, 1500));
  return ran.stdout;
}

// A statement run against the site's local D1, with the entry stopped (the Worker and wrangler d1 would otherwise
// both hold the same SQLite file). Returns wrangler's output. Text in sql is the caller's own: the walk writes
// nothing it does not make itself.
export function writeD1(entry, sql) {
  if (entry.server) throw new Error('writeD1: stop the entry first (restartEntry starts it again on the same site)');
  return runD1(entry, ['d1', 'execute', 'DB', '--command', sql]);
}

// The rows of a query against the local D1 (entry stopped), as wrangler's JSON gives them.
export function readD1(entry, sql) {
  if (entry.server) throw new Error('readD1: stop the entry first');
  const out = runD1(entry, ['d1', 'execute', 'DB', '--json', '--command', sql]);
  const start = out.indexOf('[');
  return JSON.parse(out.slice(start))[0]?.results ?? [];
}

// ---- the API of one context: abort, hold, fail ----------------------------------------------------------

const isApiUrl = (url) => url.pathname === '/api' || url.pathname.startsWith('/api/');
const controls = new WeakMap();

// One route handler per context, installed once, answering by a mode the walk sets: pass, abort (a lost
// connection), hold (every request waits at a gate) or failChanges (GET /api/changes answers a 503 HTML page, which
// the client reads as failed). Several makers share it so they compose. `seen` lists every request made, with the
// page it came from (its walk tag), a start and an end.
async function controlOf(context) {
  if (controls.has(context)) return controls.get(context);
  const control = { mode: 'pass', gate: null, seen: [], aborted: 0 };
  controls.set(context, control);
  await context.route(isApiUrl, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const note = { method: request.method(), path: url.pathname + url.search, tab: null, start: Date.now(), end: null, how: 'passed' };
    try {
      note.tab = request.frame()?.page()?.__walkTag ?? null;
    } catch {
      /* a request with no frame */
    }
    control.seen.push(note);
    if (control.mode === 'abort') {
      note.how = 'aborted';
      control.aborted += 1;
      note.end = Date.now();
      return route.abort('internetdisconnected');
    }
    if (control.mode === 'failChanges' && request.method() === 'GET' && url.pathname === '/api/changes') {
      note.how = 'failed 503';
      note.end = Date.now();
      return route.fulfill({ status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }, body: '<!doctype html><html><head><title>Service unavailable</title></head><body><h1>503 Service Unavailable</h1></body></html>' });
    }
    if (control.mode === 'hold') {
      note.how = 'held';
      await control.gate;
    }
    try {
      await route.continue();
    } finally {
      note.end = Date.now();
    }
  });
  return control;
}

// Every /api/ request of the context waits behind a gate (a page.route handler awaiting a promise) until release()
// is called; release also puts the context back to passing. Requests that arrived while held then go on.
export async function holdApi(context) {
  const control = await controlOf(context);
  let open;
  control.gate = new Promise((resolve) => {
    open = resolve;
  });
  control.mode = 'hold';
  return {
    control,
    async release() {
      if (control.mode === 'hold') control.mode = 'pass';
      open();
    },
  };
}

// The context's /api/ requests abort, and each page of the context hears the window's offline event and answers
// navigator.onLine false; off() removes the abort and says online. Neither calls context.setOffline (K79).
export async function offlineApi(context) {
  const control = await controlOf(context);
  const say = (online) =>
    Promise.all(
      context.pages().map((page) =>
        page
          .evaluate((on) => {
            sessionStorage.setItem('walk-online', on ? 'true' : 'false');
            window.dispatchEvent(new Event(on ? 'online' : 'offline'));
          }, online)
          .catch(() => {}),
      ),
    );
  return {
    control,
    async on() {
      control.mode = 'abort';
      await say(false);
    },
    // after is the mode the context's requests go to as the connection returns ('failChanges' to come back to a failing
    // store with no moment of passing between).
    async off(after = 'pass') {
      control.mode = after;
      await say(true);
    },
    // The route's own end without the online event: for a walk that must send by a press of its own.
    async passRequests() {
      control.mode = 'pass';
    },
  };
}

// GET /api/changes is answered with a 503 and an HTML page (the client reads it as failed). The rest goes through.
export async function failedApi(context) {
  const control = await controlOf(context);
  return {
    control,
    async on() {
      control.mode = 'failChanges';
    },
    async off() {
      control.mode = 'pass';
    },
  };
}

// ---- the sync lock ----------------------------------------------------------------------------------------

// Takes the device's sync lock, the Web Lock the engine asks for (SYNC_LOCK_NAME, plan 17-08), in this page through
// navigator.locks.request. Resolves, once the lock is granted (after any run in progress ends), a function that
// releases it. While it is held every run of this context's device ends busy at once, with no request and no
// flag, so the words a state shows stand with no run in flight (an updating answer would set the stored failed
// state, Mark's decision of 2026-12-16). The lock is lost when the page that holds it reloads or is navigated, so
// the page given must be one that stays where it is (a page of the same context at a plain file, see holderPage).
export async function holdSyncLock(page) {
  await page.evaluate(
    (name) =>
      new Promise((granted, refused) => {
        if (!navigator.locks) {
          refused(new Error('navigator.locks is not there'));
          return;
        }
        const finished = new Promise((resolve) => {
          window.__walkReleaseLock = resolve;
        });
        navigator.locks.request(name, () => {
          granted(true);
          return finished;
        });
      }),
    SYNC_LOCK_NAME,
  );
  return async function release() {
    await page.evaluate(() => {
      const resolve = window.__walkReleaseLock;
      window.__walkReleaseLock = null;
      if (resolve) resolve();
    });
  };
}

// A second page of the context, standing at a plain file of the build (no app, so no engine of its own), kept for
// holdSyncLock. It stays put for the whole measured step.
export async function holderPage(context, base) {
  const page = await context.newPage();
  page.__walkTag = 'holder';
  await page.goto(`${base}/sw.js`, { waitUntil: 'load', timeout: 20000 });
  return page;
}

// ---- a pair of devices ------------------------------------------------------------------------------------

// Written into every page of the walk's contexts. navigator.onLine answers the walk's own flag (true until the
// walk's offlineApi says otherwise, kept in sessionStorage so a reload keeps it). Each new text of the bar's status item (walk-bar) and of the polite region
// (walk-region) is appended to sessionStorage, which a reload does not clear, with a '#load' mark at each document, so
// the words the item showed and the region said from a load on can be read afterwards.
function walkInit() {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => sessionStorage.getItem('walk-online') !== 'false' });
  try {
    const watch = (key, read) => {
      const seen = JSON.parse(sessionStorage.getItem(key) || '[]');
      seen.push('#load');
      sessionStorage.setItem(key, JSON.stringify(seen));
      const note = () => {
        const text = read();
        if (text === null || text === '') return;
        const list = JSON.parse(sessionStorage.getItem(key) || '[]');
        if (list[list.length - 1] !== text) {
          list.push(text);
          sessionStorage.setItem(key, JSON.stringify(list));
        }
      };
      new MutationObserver(note).observe(document, { childList: true, subtree: true, characterData: true });
    };
    watch('walk-bar', () => document.querySelector('.shell .sc-status')?.textContent.trim() ?? null);
    watch('walk-region', () => document.querySelector('.shell > p.visually-hidden[role="status"]')?.textContent.trim() ?? null);
  } catch {
    /* a page with no sessionStorage is not one the walk reads */
  }
}

// The words each recorded since the page's last load (after its '#load' mark), or since the whole walk of the page
// when since is false; a mark is also written by markSeen, to say "from here on".
export const barWordsSeen = (page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('walk-bar') || '[]'));
export const regionWordsSeen = (page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('walk-region') || '[]'));
// A mark in both records: what is read after it was shown or said after the mark.
export const markSeen = (page, mark) =>
  page.evaluate((text) => {
    for (const key of ['walk-bar', 'walk-region']) {
      const list = JSON.parse(sessionStorage.getItem(key) || '[]');
      list.push(`#${text}`);
      sessionStorage.setItem(key, JSON.stringify(list));
    }
  }, mark);
export const afterMark = (list, mark) => list.slice(list.lastIndexOf(`#${mark}`) + 1).filter((entry) => !entry.startsWith('#'));

// Opens a context at 1366 by 1024 with the walk's init script and the context's API control; the first page is
// tagged. extra is merged into the context options (acceptDownloads, a viewport...).
// Playwright's WebKit does not hand a page's requests to context.route once a service worker controls the page (found
// by this walk: after the first reload only the requests made before the worker took control were seen), so a WebKit
// context blocks service workers, as 16-api-fake.mjs's own self-test does. Chrome keeps the app's worker and its
// requests are seen. The app's /api/ requests are not the worker's (sw/routes.js), so the sync under test is the same.
export async function openDevice(browser, tagName, extra = {}) {
  const blocked = browser.browserType().name() === 'webkit';
  const context = await browser.newContext({ viewport: VIEWPORT, ...(blocked ? { serviceWorkers: 'block' } : {}), ...extra });
  await context.addInitScript(walkInit);
  const control = await controlOf(context);
  const page = await context.newPage();
  page.__walkTag = `${tagName}-1`;
  return { context, page, control, name: tagName };
}

// Two devices of one maker: A joins first (Ready, Start, the full load), then B. Each is then on /notebook with its
// open run ended. Returns { a, b, base } where each device is { context, page, control, name }.
export async function joinPair(browser, base, { first = '/notebook' } = {}) {
  const a = await openDevice(browser, 'A');
  const b = await openDevice(browser, 'B');
  for (const device of [a, b]) {
    await joinDevice(device.page, `${base}${first}`);
    await device.page.waitForSelector('.shell', { timeout: 30000 });
    await settled(device.page);
  }
  return { a, b, base };
}

// ---- reading the page ---------------------------------------------------------------------------------------

// A raw read of the database by name, no version: its version and the rows of each named store that exists.
export const readDb = (page, names) =>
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

// The status item of the bar: its state, its accessible name (the hidden "This device, " lead and the words), the
// words as the link says them, and the words the eye reads (the second phrase can be hidden by the stylesheet).
export const readBar = (page) =>
  page.evaluate(() => {
    const link = document.querySelector('.shell .sc-status');
    if (!link) return null;
    const lead = link.querySelector('.sc-status__name')?.textContent ?? '';
    const words = link.textContent.slice(lead.length).trim();
    let seen = '';
    for (const node of link.childNodes) {
      if (node.nodeType === Node.ELEMENT_NODE && (node.classList.contains('sc-status__name') || node.tagName.toLowerCase() === 'svg')) continue;
      if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains('sc-status__words')) {
        for (const inner of node.childNodes) {
          if (inner.nodeType === Node.ELEMENT_NODE && getComputedStyle(inner).display === 'none') continue;
          seen += inner.textContent;
        }
        continue;
      }
      seen += node.textContent;
    }
    return { state: link.dataset.status, name: link.textContent.trim(), words, seen: seen.trim() };
  });

export const readRegion = (page) => page.evaluate(() => document.querySelector('.shell > p.visually-hidden[role="status"]')?.textContent ?? null);
export const readNotice = (page) => page.evaluate(() => document.querySelector('.page-status')?.textContent ?? '');
export const bodyText = (page) => page.evaluate(() => document.body.innerText);

// The State block of This device: the lead, the detail, the Result line and the button's words, as they read.
export const readBlock = (page) =>
  page.evaluate(() => {
    const block = document.querySelector('.sc-state');
    if (!block) return null;
    const text = (selector) => block.querySelector(selector)?.textContent ?? null;
    const button = block.querySelector('button');
    return {
      lead: text('.sc-lead'),
      detail: text('.sc-body'),
      result: text('.sc-result'),
      button: button ? button.textContent.trim() : null,
      variant: button ? button.className : null,
      mark: block.querySelector('svg')?.parentElement ? null : null,
    };
  });

// Polls read() until ok(value) holds or the time is up; returns the last value read and whether it held.
export async function poll(read, ok, timeout = 15000, interval = 150) {
  const deadline = Date.now() + timeout;
  let value;
  for (;;) {
    try {
      value = await read();
      if (ok(value)) return { ok: true, value };
    } catch (error) {
      value = { threw: String(error.message ?? error).split('\n')[0] };
    }
    if (Date.now() > deadline) return { ok: false, value };
    await sleep(interval);
  }
}

// The bar's words, awaited. Returns { ok, value } where value is what the bar last read.
export const waitBar = (page, words, timeout = 15000) => poll(() => readBar(page), (bar) => bar !== null && bar.words === words, timeout);

// The device is at rest: its bar stands, and the device row says a check went through (the open run ended ok).
export async function settled(page, timeout = 30000) {
  const done = await poll(
    async () => (await readDb(page, ['syncState'])).stores.syncState?.[0]?.lastCheckedAt ?? null,
    (value) => typeof value === 'number',
    timeout,
  );
  if (!done.ok) throw new Error('the open run did not end ok within the wait');
  await poll(() => readBar(page), (bar) => bar !== null, 10000);
}

// What the page's own controls do: open a recipe's page by address and wait for its name.
export async function openRecipe(page, base, recipeId, versionId) {
  await page.goto(`${base}/notebook/${recipeId}/${versionId}`, { waitUntil: 'load', timeout: 20000 });
  await page.waitForSelector('.notebook-recipe__name', { timeout: 20000 });
}

export const recipeName = (page) => page.evaluate(() => document.querySelector('.notebook-recipe__name')?.textContent ?? null);

// Rename through the page's own controls: Rename, the name field, Save. Waits for the form to close.
export async function renameRecipe(page, name) {
  await page.getByRole('button', { name: 'Rename', exact: true }).click();
  const field = page.getByLabel('Recipe name', { exact: true });
  await field.waitFor({ state: 'visible', timeout: 10000 });
  await field.fill(name);
  await page.locator('.notebook-recipe__form').getByRole('button', { name: 'Save', exact: true }).click();
  await page.waitForFunction((want) => document.querySelector('.notebook-recipe__name')?.textContent === want, name, { timeout: 15000 });
}

// The app's own link to This device in the bar, so the page is reached by navigation and not by a load.
export async function goThisDevice(page) {
  await page.locator('.shell .sc-status').click();
  await page.getByRole('heading', { level: 1, name: 'This device', exact: true }).waitFor({ timeout: 15000 });
}

// A picture of a failing step, kept when WALK_SHOTS names a folder (evidence for a report; the walk never needs it).
export async function shot(page, name) {
  const dir = process.env.WALK_SHOTS;
  if (!dir) return;
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: path.join(dir, `${name}.png`) }).catch(() => {});
}

// ---- running a mode in an engine -----------------------------------------------------------------------------

const argv = process.argv.slice(2);
const MODES = ['--clash', '--late', '--pens', '--two-tabs', '--signin', '--offline', '--couldnt-check', '--set-aside', '--import', '--print', '--narrow', '--recount', '--serve-lan'];
const MODE = MODES.find((flag) => argv.includes(flag)) ?? 'default';
const ONLY = argv.find((a) => a.startsWith('--engine='))?.slice('--engine='.length);
const ENGINES = [
  ['webkit', webkit, {}],
  ['chrome', chromium, { channel: 'chrome' }],
].filter(([name]) => !ONLY || ONLY === name);

// One engine of one mode: a free port, an entry, a browser; body gets { engine, tag, entry, browser, base } and the
// entry and the browser are given back whatever happens.
async function inEngine(engine, launcher, launchOptions, label, body) {
  const tag = (line) => `${engine} ${line}`;
  const port = await freePort();
  let entry = null;
  let browser = null;
  try {
    entry = await startEntry(`${engine}-${label}`, DIST, port);
    browser = await launcher.launch(launchOptions);
    await body({ engine, tag, entry, browser, base: entry.base });
  } catch (error) {
    fail(tag(`walk threw: ${error.stack ?? error.message}`));
  } finally {
    await browser?.close().catch(() => {});
    if (entry) await stopEntry(entry).catch((error) => fail(tag(error.message)));
  }
}

// ---- default mode ----------------------------------------------------------------------------------------------

const RECIPE = 'pineapple';
const VERSION = 'pineapple-v1';
const NAME_ONE = 'Pineapple, walk one';
const NAME_TWO = 'Pineapple, walk two';

// The lock name the walk holds is the engine's: read from the source module (SYNC_LOCK_NAME) and found as a literal
// in the build under walk.
function lockNameInBuild() {
  const assets = path.join(DIST, 'assets');
  return existsSync(assets) && readdirSync(assets).some((file) => file.endsWith('.js') && new RegExp(`["'\`]${SYNC_LOCK_NAME}["'\`]`).test(readFileSync(path.join(assets, file), 'utf8')));
}

async function defaultEngine(engine, launcher, launchOptions) {
  await inEngine(engine, launcher, launchOptions, 'default', async ({ tag, entry, browser, base }) => {
    check(SYNC_LOCK_NAME === 'sprinkles-sync' && lockNameInBuild(), tag('the sync lock the walk holds, "sprinkles-sync", is the one the build asks for'), SYNC_LOCK_NAME);
    const { a, b } = await joinPair(browser, base);
    await openRecipe(a.page, base, RECIPE, VERSION);
    await openRecipe(b.page, base, RECIPE, VERSION);
    check((await waitBar(a.page, 'Up to date', 20000)).ok && (await waitBar(b.page, 'Up to date', 20000)).ok, tag('both devices open on Up to date'));

    // A holds its sync lock from a second page that stays at a plain file; A's edit is saved with no run in flight.
    const holder = await holderPage(a.context, base);
    const release = await holdSyncLock(holder);
    const before = a.control.seen.length;
    await renameRecipe(a.page, NAME_ONE);
    await sleep(1500);
    const waiting = await readBar(a.page);
    check(waiting?.words === '1 change waiting', tag('A, with its sync lock held, reads "1 change waiting" 1.5 s after a Save'), JSON.stringify(waiting));
    check(a.control.seen.length === before, tag('and no request went out while the lock was held'), `${a.control.seen.length - before} requests`);

    // The lock goes; A's requests wait behind a gate; a nudge starts a run, and past 500 ms the bar reads Sending.
    await release();
    const gate = await holdApi(a.context);
    await nudge(a.page);
    await sleep(1100);
    const sending = await readBar(a.page);
    check(sending?.words === 'Sending', tag('a held run past 500 ms reads "Sending"'), JSON.stringify(sending));
    await gate.release();
    check((await waitBar(a.page, 'Up to date', 20000)).ok, tag('A reads "Up to date" once the gate opens'), JSON.stringify(await readBar(a.page)));

    // B returns to the page: the new name and the notice.
    await nudge(b.page);
    const arrived = await poll(() => recipeName(b.page), (name) => name === NAME_ONE, 20000);
    check(arrived.ok, tag(`B shows the new name "${NAME_ONE}" when it returns to the page`), JSON.stringify(arrived.value));
    const noticed = await poll(() => readNotice(b.page), (text) => text === 'Updated from another device.', 6000, 100);
    check(noticed.ok, tag('B\'s recipe page says "Updated from another device."'), JSON.stringify(noticed.value));
    check((await waitBar(b.page, 'Up to date', 15000)).ok && (await waitBar(a.page, 'Up to date', 15000)).ok, tag('both bars read "Up to date"'), JSON.stringify([await readBar(a.page), await readBar(b.page)]));

    // A edits offline: Offline · 1 waiting. The run its Save starts ends offline after its tries.
    const offline = await offlineApi(a.context);
    await offline.on();
    await renameRecipe(a.page, NAME_TWO);
    const off = await waitBar(a.page, 'Offline · 1 waiting', 15000);
    check(off.ok, tag('A, offline, reads "Offline · 1 waiting"'), JSON.stringify(off.value));
    // The run the Save started ends offline after three tries (1 s and 3 s between); let it end. The online event then
    // starts a run of its own, which would send the change before the press: A's lock is held across the event so
    // that run ends busy, and let go before the press, which is the run that sends.
    await sleep(5500);
    const again = await holdSyncLock(holder);
    await offline.off();
    await sleep(500);
    await again();
    await goThisDevice(a.page);
    const block = await poll(() => readBlock(a.page), (value) => value?.button === 'Send now' && value?.lead !== 'Up to date', 15000);
    check(block.ok, tag('This device stands with Send now and its change still waiting (the online run ended busy, the last run ended offline, so the block reads Offline)'), JSON.stringify(block.value));
    await a.page.getByRole('button', { name: 'Send now', exact: true }).click();
    const sent = await poll(() => readBlock(a.page), (value) => value?.result === 'Sent 1 change.', 20000);
    check(sent.ok, tag('Send now ends "Sent 1 change."'), JSON.stringify(sent.value));
    check((await waitBar(a.page, 'Up to date', 10000)).ok, tag('and A\'s bar reads "Up to date"'), JSON.stringify(await readBar(a.page)));
    const upBlock = await poll(() => readBlock(a.page), (value) => value?.lead === 'Up to date' && /^Last sent \d\d:\d\d\.$/.test(value.detail ?? ''), 8000);
    check(upBlock.ok, tag('the block reads Up to date with "Last sent HH:MM."'), JSON.stringify(upBlock.value));
    await a.page.getByRole('button', { name: 'Send now', exact: true }).click();
    const nothing = await poll(() => readBlock(a.page), (value) => /^Nothing to send\. Checked \d\d:\d\d\.$/.test(value?.result ?? ''), 20000);
    check(nothing.ok, tag('a second press says "Nothing to send. Checked HH:MM."'), JSON.stringify(nothing.value));
    await a.context.close();
    await b.context.close();
    void entry;
  });
}

// ---- --offline -------------------------------------------------------------------------------------------------

async function offlineEngine(engine, launcher, launchOptions) {
  await inEngine(engine, launcher, launchOptions, 'offline', async ({ tag, browser, base }) => {
    const { a, b } = await joinPair(browser, base);
    const edits = [
      ['pineapple', 'pineapple-v1', 'Pineapple, offline one'],
      ['coconut', 'coconut-v1', 'Coconut, offline two'],
      ['mocha', 'mocha-v1', 'Mocha, offline three'],
    ];
    const offline = await offlineApi(a.context);
    await offline.on();
    for (const [recipe, version, name] of edits) {
      await openRecipe(a.page, base, recipe, version);
      await renameRecipe(a.page, name);
    }
    const off = await waitBar(a.page, 'Offline · 3 waiting', 15000);
    check(off.ok, tag('three changes waiting offline read "Offline · 3 waiting"'), JSON.stringify(off.value));
    check(off.value?.state === 'offline' && off.value?.name === 'This device, Offline · 3 waiting', tag('the item is the offline kind and its name is "This device, Offline · 3 waiting"'), JSON.stringify(off.value));
    await sleep(500);
    const said = (await regionWordsSeen(a.page)).slice((await regionWordsSeen(a.page)).lastIndexOf('#load') + 1);
    check(said.filter((line) => line === 'Offline · 3 waiting.').length === 1, tag('the region says "Offline · 3 waiting." once'), JSON.stringify(said));

    // Online: the event runs the engine, which sends the three changes and reads Up to date.
    await markSeen(a.page, 'online');
    await offline.off();
    const up = await waitBar(a.page, 'Up to date', 30000);
    check(up.ok, tag('online again, A sends and its bar reads "Up to date"'), JSON.stringify(up.value));
    await sleep(500);
    const after = afterMark(await regionWordsSeen(a.page), 'online');
    if (!after.includes('Up to date.')) await shot(a.page, `${engine}-offline-region`);
    check(after.includes('Up to date.'), tag('and the region says "Up to date."'), `region after the online event ${JSON.stringify(after)}; the bar showed ${JSON.stringify(afterMark(await barWordsSeen(a.page), 'online'))}`);
    const arrived = async () => {
      await nudge(b.page);
      const got = await readDb(b.page, ['recipes']);
      const names = new Set((got.stores.recipes ?? []).map((recipe) => recipe.name));
      return edits.every(([, , name]) => names.has(name));
    };
    check((await poll(arrived, (ok) => ok === true, 30000, 1000)).ok, tag('B, returning to the page, holds the three renamed recipes'));
    await a.context.close();
    await b.context.close();
  });
}

// ---- --couldnt-check (Mark's decision of 2026-12-16; sketch 021 decisions 15 to 17, couldnt-check.html) -----------

const CHECK_TRIES_MS = 6500; // three tries, 1 s and 3 s between, then the end

async function couldntCheckEngine(engine, launcher, launchOptions) {
  await inEngine(engine, launcher, launchOptions, 'couldntcheck', async ({ tag, browser, base }) => {
    const { a } = await joinPair(browser, base);
    await openRecipe(a.page, base, RECIPE, VERSION);
    check((await waitBar(a.page, 'Up to date', 20000)).ok, tag('A is joined with nothing waiting and its last check went through'));
    const failing = await failedApi(a.context);
    const tries = Date.now();
    await failing.on();
    await markSeen(a.page, 'failing');
    await nudge(a.page);
    const bar = await waitBar(a.page, "Couldn't check", 20000);
    check(bar.ok, tag('after the run\'s three tries the bar reads "Couldn\'t check"'), JSON.stringify(bar.value));
    check(bar.value?.state === 'attention' && bar.value?.name === "This device, Couldn't check" && !/·/.test(bar.value?.words ?? ''), tag('the attention mark, no second phrase, and the item\'s name is "This device, Couldn\'t check"'), JSON.stringify(bar.value));
    check(Date.now() - tries > 3500, tag('and it took the run\'s tries to get there'), `${Date.now() - tries} ms`);
    await sleep(CHECK_TRIES_MS);
    // The first failing run starts from Up to date, so its tries past half a second may read Sending on the way (a
    // check that lasts reads Sending); what must not appear is Up to date. Once Couldn't check stands, a further run
    // stands through its tries with no Sending (couldnt-check.html: "It stands through the tries in between").
    const barSeen = afterMark(await barWordsSeen(a.page), 'failing');
    check(!barSeen.some((words) => /Up to date/.test(words)), tag('through the tries the bar never read Up to date'), JSON.stringify(barSeen));
    await markSeen(a.page, 'standing');
    await nudge(a.page);
    await sleep(CHECK_TRIES_MS);
    const standing = afterMark(await barWordsSeen(a.page), 'standing');
    check(standing.every((words) => words === "This device, Couldn't check"), tag('a further run while Couldn\'t check stands keeps it through its tries, with no Sending'), JSON.stringify(standing));
    const spoken = afterMark(await regionWordsSeen(a.page), 'failing');
    check(spoken.filter((line) => line === "Couldn't check.").length === 1, tag('the region said "Couldn\'t check." once'), JSON.stringify(spoken));

    // This device, from the link in the bar.
    await goThisDevice(a.page);
    const block = await poll(() => readBlock(a.page), (value) => value?.lead === "Couldn't check for changes", 10000);
    check(block.ok, tag('This device leads with "Couldn\'t check for changes"'), JSON.stringify(block.value));
    check(/^Sprinkles will try again\. Changes from other devices may not be here yet\. Last checked \d\d:\d\d\.$/.test(block.value?.detail ?? ''), tag('and says "Sprinkles will try again. Changes from other devices may not be here yet. Last checked HH:MM."'), JSON.stringify(block.value?.detail));
    check(block.value?.button === 'Check now' && !/outline/.test(block.value?.variant ?? ''), tag('with the button Check now, filled'), JSON.stringify([block.value?.button, block.value?.variant]));

    // A reload with the route still on: from the load on the item shows Couldn't check and never Up to date or Sending.
    await a.page.reload({ waitUntil: 'load' });
    await a.page.waitForSelector('.shell', { timeout: 20000 });
    await sleep(CHECK_TRIES_MS + 1500);
    const fromLoad = afterMark(await barWordsSeen(a.page), 'load');
    check(fromLoad.length > 0 && fromLoad.every((words) => words.includes("Couldn't check")), tag('a reload with the route still on shows Couldn\'t check from the load on'), JSON.stringify(fromLoad));
    check(!fromLoad.some((words) => /Up to date|Sending/.test(words)), tag('and the words the item showed since the load never hold Up to date or Sending'), JSON.stringify(fromLoad));

    // A press of Check now with the route on: the block stays, no Result line, focus on the Lead.
    const stillBlock = await poll(() => readBlock(a.page), (value) => value?.lead === "Couldn't check for changes", 10000);
    await a.page.getByRole('button', { name: 'Check now', exact: true }).click();
    await sleep(CHECK_TRIES_MS);
    const pressed = await readBlock(a.page);
    const focused = await a.page.evaluate(() => document.activeElement?.className ?? '');
    check(stillBlock.ok && pressed?.lead === "Couldn't check for changes" && pressed?.result === null, tag('a press of Check now with the route on leaves the block and shows no Result line'), JSON.stringify(pressed));
    check(/sc-lead/.test(focused), tag('and puts focus on the Lead'), focused);

    // Offline wins: the abort and the offline event.
    const offline = await offlineApi(a.context);
    await offline.on();
    const off = await waitBar(a.page, 'Offline', 10000);
    check(off.ok && off.value?.state === 'offline', tag('with A\'s /api/ aborted and the offline event the bar reads Offline'), JSON.stringify(off.value));
    await markSeen(a.page, 'back');
    await offline.off('failChanges');
    const again = await waitBar(a.page, "Couldn't check", 20000);
    await sleep(500);
    const between = afterMark(await barWordsSeen(a.page), 'back');
    check(again.ok && !between.some((words) => /Up to date|Sending/.test(words)), tag('with the abort removed, the 503 route still on and the online event it reads Couldn\'t check again, with no Up to date in between'), JSON.stringify(between));

    // A save with the route on: Couldn't send · 1 waiting and Send now.
    await openRecipe(a.page, base, RECIPE, VERSION);
    await renameRecipe(a.page, NAME_ONE);
    const failed = await waitBar(a.page, "Couldn't send · 1 waiting", 20000);
    check(failed.ok, tag('a rename saved with the route on turns the bar to "Couldn\'t send · 1 waiting"'), JSON.stringify(failed.value));
    await sleep(CHECK_TRIES_MS);
    await goThisDevice(a.page);
    const sendBlock = await poll(() => readBlock(a.page), (value) => value?.lead === "Couldn't send 1 change" && value?.button === 'Send now', 10000);
    check(sendBlock.ok, tag('and This device\'s button turns to Send now'), JSON.stringify(sendBlock.value));
    await failing.off();
    await a.page.getByRole('button', { name: 'Send now', exact: true }).click();
    const sent = await poll(() => readBlock(a.page), (value) => value?.result === 'Sent 1 change.' && value?.lead === 'Up to date', 20000);
    check(sent.ok, tag('with the route removed Send now ends "Sent 1 change." and the block reads Up to date'), JSON.stringify(sent.value));
    check((await waitBar(a.page, 'Up to date', 10000)).ok, tag('and the bar reads "Up to date"'), JSON.stringify(await readBar(a.page)));

    // A second round with nothing waiting: the route on, then removed, and Check now goes through.
    await failing.on();
    await nudge(a.page);
    const second = await waitBar(a.page, "Couldn't check", 20000);
    check(second.ok, tag('a second round: with the route on again the bar reads "Couldn\'t check"'), JSON.stringify(second.value));
    await sleep(500);
    await failing.off();
    await markSeen(a.page, 'second');
    await a.page.getByRole('button', { name: 'Check now', exact: true }).click();
    const through = await poll(() => readBlock(a.page), (value) => /^Nothing to send\. Checked \d\d:\d\d\.$/.test(value?.result ?? '') && value?.lead === 'Up to date' && value?.button === 'Send now', 20000);
    check(through.ok, tag('Check now ends "Nothing to send. Checked HH:MM.", the block reads Up to date with Send now'), JSON.stringify(through.value));
    await sleep(500);
    check(afterMark(await regionWordsSeen(a.page), 'second').includes('Up to date.'), tag('and the region says "Up to date."'), JSON.stringify(afterMark(await regionWordsSeen(a.page), 'second')));
    await a.context.close();
  });
}

// ---- the notices' words (sketch 021 notices.html, Notes: "The words (they ship with Mark's approval)") --------------

const UPDATED_NOTICE = 'Updated from another device.';
const PEN_NOTICE = 'Changed on another device. What you typed is kept; the change shows once you save or cancel.';
const CLASH_NOTICE = 'Changed on two devices. The last change was kept; the other is saved as a copy.';

// ---- the version pen's own controls ------------------------------------------------------------------------------

const PEN_RECIPE = 'standard-base';
const PEN_VERSION = 'standard-base-v2';
const GRAMS_LABEL = 'Sucrose, grams';
const WHY = 'textarea[aria-label="Why"]';

export async function openPen(page, base, recipeId = PEN_RECIPE, versionId = PEN_VERSION) {
  await openRecipe(page, base, recipeId, versionId);
  await page.getByRole('button', { name: 'Next version', exact: true }).click();
  await page.locator(WHY).waitFor({ state: 'visible', timeout: 10000 });
}

// The sorted-key text of a record, so that two copies compare whatever order their keys came in.
const canon = (value) =>
  JSON.stringify(value, (key, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v));

// A version on the device, beside what the device last had from the central store for it.
async function versionAndBase(page, versionId) {
  const { stores } = await readDb(page, ['versions', 'syncMeta']);
  const meta = stores.syncMeta?.find((row) => row.key === `versions:${versionId}`);
  return { record: stores.versions?.find((row) => row.id === versionId), base: meta?.base, sending: Boolean(meta?.sent) };
}
const versionWaits = ({ record, base, sending }) => sending || canon(record) !== canon(base);

// The central store has answered for the version as the device holds it: nothing of it waits and no send is out.
export const versionAtStore = (page, versionId, timeout = 20000) =>
  poll(() => versionAndBase(page, versionId), (now) => now.record !== undefined && !versionWaits(now), timeout, 50);

// Save over this version, through the pen's own controls, with the sucrose figure changed to grams. It throws unless the
// store has answered for this Save within `within`; `sent: false` is for a Save made with the store out of reach, which
// only has to be written on the device and waiting.
export async function saveOverWithGrams(page, base, grams, { recipeId = PEN_RECIPE, versionId = PEN_VERSION, sent = true, within = 20000 } = {}) {
  await openPen(page, base, recipeId, versionId);
  const field = page.getByLabel(GRAMS_LABEL, { exact: true });
  await field.click();
  await field.fill(String(grams));
  // The pen refuses a blank version name; the version keeps the name it had.
  await page.getByLabel('Version name', { exact: true }).fill(await page.evaluate(() => document.querySelector('.notebook-helper')?.textContent.replace(/^was /, '') ?? 'v2'));
  await page.getByRole('button', { name: 'Save over this version', exact: true }).click();
  await page.getByRole('button', { name: 'Next version', exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  // The pen closes a few ms before the bar counts the Save, so the bar's "Up to date" can be the word from before it.
  // The device's own rows are read instead: first that this version waits, then that the store has answered for it.
  const written = await poll(() => versionAndBase(page, versionId), versionWaits, 5000, 20);
  if (!written.ok) throw new Error(`the Save over ${versionId} was not written on the device`);
  if (sent && !(await versionAtStore(page, versionId, within)).ok) throw new Error(`the Save over ${versionId} did not reach the central store within ${within} ms`);
}

const gramsShown = (page) => page.evaluate((label) => document.querySelector(`textarea[aria-label="${label}"]`)?.value ?? null, GRAMS_LABEL);
// The sucrose figure of the version as the page shows it, in its own (read) form: the row's figure on the page.
const sucroseOnPage = (page) =>
  page.evaluate(() => {
    const rows = [...document.querySelectorAll('tr, li')].filter((row) => /Sucrose/.test(row.textContent));
    return rows.map((row) => row.textContent.replace(/\s+/g, ' ').trim()).slice(0, 2);
  });

// ---- --two-tabs ----------------------------------------------------------------------------------------------------

// Every /api/ request of a page with its walk tag and the times it started and ended (Playwright's own events).
function traceRequests(page, log) {
  const started = new Map();
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (!isApiUrl(url)) return;
    const note = { tab: page.__walkTag, method: request.method(), path: url.pathname, start: Date.now(), end: null };
    started.set(request, note);
    log.push(note);
  });
  const finish = (request) => {
    const note = started.get(request);
    if (note && note.end === null) note.end = Date.now();
  };
  page.on('requestfinished', finish);
  page.on('requestfailed', finish);
}

async function twoTabsEngine(engine, launcher, launchOptions) {
  await inEngine(engine, launcher, launchOptions, 'twotabs', async ({ tag, browser, base }) => {
    const { a, b } = await joinPair(browser, base);
    const tab1 = a.page;
    const log = [];
    traceRequests(tab1, log);
    await openRecipe(tab1, base, RECIPE, VERSION);
    const tab2 = await a.context.newPage();
    tab2.__walkTag = 'A-2';
    traceRequests(tab2, log);
    await tab2.goto(`${base}/notebook`, { waitUntil: 'load', timeout: 20000 });
    await tab2.waitForSelector('.shell', { timeout: 20000 });
    check((await waitBar(tab1, 'Up to date', 20000)).ok && (await waitBar(tab2, 'Up to date', 20000)).ok, tag('two tabs of one device both read "Up to date"'));
    await sleep(1500);

    // A change B made, pulled by tab 1, shows in tab 2's list with no request from tab 2: the ran message carries it.
    await openRecipe(b.page, base, RECIPE, VERSION);
    await renameRecipe(b.page, NAME_ONE);
    check((await waitBar(b.page, 'Up to date', 20000)).ok, tag('B renames a recipe and its change is sent'), JSON.stringify(await readBar(b.page)));
    const before = log.length;
    await markSeen(tab2, 'pull');
    await nudge(tab1);
    check((await poll(() => readDb(tab1, ['recipes']), (got) => (got.stores.recipes ?? []).some((recipe) => recipe.name === NAME_ONE), 20000)).ok, tag('tab 1 pulls B\'s change'));
    const listed = await poll(() => bodyText(tab2), (text) => text.includes(NAME_ONE), 15000);
    check(listed.ok, tag(`tab 2's list shows the new name "${NAME_ONE}" with no reload`), listed.ok ? '' : 'the list in tab 2 still shows the old name');
    const fromTab2 = log.slice(before).filter((note) => note.tab === 'A-2');
    check(fromTab2.length === 0, tag('with no request from tab 2'), JSON.stringify(fromTab2.map((note) => `${note.method} ${note.path}`)));

    // The plan's own reading, a Save in tab 1: does tab 2's bar and list show it? A tab hears of another tab's Save only
    // through the ran message of the run that sent it (the store's change signal is each tab's own).
    await markSeen(tab2, 'save');
    await renameRecipe(tab1, NAME_TWO);
    check((await waitBar(tab1, 'Up to date', 20000)).ok, tag('a Save in tab 1 is sent and tab 1 reads "Up to date"'), JSON.stringify(await readBar(tab1)));
    await sleep(1500);
    const saved = await poll(() => bodyText(tab2), (text) => text.includes(NAME_TWO), 5000);
    if (!saved.ok) await shot(tab2, `${engine}-two-tabs-list`);
    check(saved.ok, tag(`tab 2's list shows the name saved in tab 1, "${NAME_TWO}"`), `tab 2's list kept the old name; tab 2's bar showed ${JSON.stringify(afterMark(await barWordsSeen(tab2), 'save'))}`);

    // Two tabs asked to run at once: the first holds the lock behind a held request; the second ends busy with no request;
    // when the request goes on, the runs' requests never overlap in time.
    await renameRecipe(tab1, NAME_ONE);
    const gate = await holdApi(a.context);
    const mark = log.length;
    await nudge(tab1);
    await sleep(500);
    await nudge(tab2);
    await sleep(1500);
    const whileHeld = log.slice(mark).filter((note) => note.tab === 'A-2');
    check(whileHeld.length === 0, tag('while tab 1\'s run is held at a request, tab 2\'s run ends busy and makes no request'), JSON.stringify(whileHeld.map((note) => `${note.method} ${note.path}`)));
    await gate.release();
    for (let round = 0; round < 3; round += 1) {
      await Promise.all([nudge(tab1), nudge(tab2)]);
      await sleep(250);
    }
    check((await waitBar(tab1, 'Up to date', 30000)).ok && (await waitBar(tab2, 'Up to date', 30000)).ok, tag('after both tabs asked to run, both read "Up to date"'), JSON.stringify([await readBar(tab1), await readBar(tab2)]));
    await sleep(1500);
    const mine = log.slice(mark).filter((note) => note.end !== null);
    let overlaps = 0;
    for (const x of mine) for (const y of mine) if (x.tab < y.tab && x.start < y.end && y.start < x.end) overlaps += 1;
    const tabsSeen = new Set(mine.map((note) => note.tab));
    check(mine.length > 0 && overlaps === 0, tag('the two tabs\' runs never overlap: no request of one tab was in flight with a request of the other'), `${mine.length} requests from ${[...tabsSeen].join(' and ')}, ${overlaps} overlaps`);
    console.log(`INFO ${engine} two-tabs requests ${mine.map((note) => `${note.tab}:${note.method} ${note.path}`).join(' | ')}`);

    // Tab 2 opens a pen with typed words on a version; B changes that version; tab 1 pulls the change; the pen holds it.
    // The pen is open before B's change is sent, since a tab opening a page runs once and would pull it first.
    await openPen(tab2, base);
    const why = tab2.locator(WHY);
    await why.click();
    await tab2.keyboard.type('walk two tabs words');
    await sleep(600);
    check((await gramsShown(tab2)) === '70', tag('tab 2\'s pen opens on the version with sucrose 70'), String(await gramsShown(tab2)));
    await saveOverWithGrams(b.page, base, 71);
    check((await waitBar(b.page, 'Up to date', 20000)).ok, tag('B\'s Save over is sent'), JSON.stringify(await readBar(b.page)));
    const tab2Before = log.length;
    await nudge(tab1);
    const heldNotice = await poll(() => readNotice(tab2), (text) => text === PEN_NOTICE, 20000, 150);
    check(heldNotice.ok, tag('tab 1 pulls the change; tab 2\'s pen notice says "Changed on another device. What you typed is kept; the change shows once you save or cancel."'), JSON.stringify(heldNotice.value));
    check((await why.inputValue()) === 'walk two tabs words', tag('the words typed in tab 2 are kept'), await why.inputValue());
    check((await gramsShown(tab2)) === '70', tag('and the pen\'s own figure is not moved by the pulled change'), String(await gramsShown(tab2)));
    check(log.slice(tab2Before).filter((note) => note.tab === 'A-2').length === 0, tag('tab 2 made no request to hold it'));
    const heldTabs = await Promise.all([tab1, tab2].map((tab) => waitBar(tab, '1 change not shown', 15000)));
    check(heldTabs.every((got) => got.ok), tag('both tabs\' bars read "1 change not shown"'), JSON.stringify(heldTabs.map((got) => got.value)));
    await tab2.getByRole('button', { name: 'Cancel', exact: true }).first().click();
    const shown = await poll(() => sucroseOnPage(tab2), (rows) => rows.some((row) => /71/.test(row)), 20000);
    if (!shown.ok) await shot(tab2, `${engine}-two-tabs-cancel`);
    check(shown.ok, tag('after Cancel in tab 2 the page shows B\'s change (sucrose 71 g)'), JSON.stringify(shown.value));
    const after = await poll(() => readNotice(tab2), (text) => text === UPDATED_NOTICE, 10000, 100);
    check(after.ok, tag('and says "Updated from another device."'), JSON.stringify(after.value));
    const endedTabs = await Promise.all([tab1, tab2].map((tab) => waitBar(tab, 'Up to date', 15000)));
    check(endedTabs.every((got) => got.ok), tag('and both tabs\' bars read "Up to date" (tab 1 hears the end from tab 2\'s ran message)'), JSON.stringify(endedTabs.map((got) => got.value)));

    // A Save is sent while a window is in sight, with no nudge (261226-tip).
    const atRest = async (...tabs) => {
      const bars = await Promise.all(tabs.map((tab) => waitBar(tab, 'Up to date', 20000)));
      await sleep(1500);
      return bars.every((bar) => bar.ok);
    };
    const posts = (from, name) => log.slice(from).filter((note) => note.tab === name && note.method === 'POST' && note.path === '/api/changes');
    const sends = (from, timeout) => poll(async () => posts(from, 'A-1'), (notes) => notes.some((note) => note.end !== null), timeout);
    const openTab = async (name) => {
      const page = await a.context.newPage();
      page.__walkTag = name;
      traceRequests(page, log);
      await page.goto(`${base}/notebook`, { waitUntil: 'load', timeout: 20000 });
      await page.waitForSelector('.shell', { timeout: 20000 });
      return page;
    };

    // Tab 2 saves and is closed before its own run starts.
    const restedOne = await atRest(tab1, tab2);
    const closedMark = log.length;
    await renameRecipe(tab2, 'Pineapple, walk three');
    const savedAt = Date.now();
    await tab2.close();
    const fromTab1 = await sends(closedMark, 15000);
    const sentAfter = Date.now() - savedAt;
    const upOne = await waitBar(tab1, 'Up to date', 15000);
    await sleep(1500);
    check(
      restedOne && fromTab1.ok && upOne.ok && posts(closedMark, 'A-1').length === 1 && posts(closedMark, 'A-2').length === 0,
      tag('a Save in a tab closed at once is sent by tab 1, one POST, with no nudge, and tab 1 reads "Up to date"'),
      JSON.stringify({ restedOne, bar: upOne.value, a1: posts(closedMark, 'A-1').length, a2: posts(closedMark, 'A-2').length }),
    );
    console.log(`INFO ${engine} two-tabs closed tab's Save sent by tab 1 after ${sentAfter} ms`);

    // A healthy Save: the tab that saved sends it, and the other makes no request.
    const tab3 = await openTab('A-3');
    const restedTwo = await atRest(tab1, tab3);
    const healthyMark = log.length;
    await renameRecipe(tab1, 'Pineapple, walk four');
    await sleep(8000);
    const fromTab3 = log.slice(healthyMark).filter((note) => note.tab === 'A-3');
    check(
      restedTwo && posts(healthyMark, 'A-1').length === 1 && fromTab3.length === 0,
      tag('a healthy Save in tab 1 with a second tab open makes no request from that tab in 8 s'),
      JSON.stringify({ restedTwo, a1: posts(healthyMark, 'A-1').length, a3: fromTab3.map((note) => `${note.method} ${note.path}`) }),
    );

    // Tab 3 is closed in the middle of its sync, after tab 1's run found it syncing.
    const restedThree = await atRest(tab1, tab3);
    const stuck = await holdApi(a.context);
    const stuckMark = log.length;
    await nudge(tab3);
    await sleep(500);
    await renameRecipe(tab1, 'Pineapple, walk five');
    await sleep(2500);
    const heldByTab3 = log.slice(stuckMark).filter((note) => note.tab === 'A-3').length;
    const beforeClose = posts(stuckMark, 'A-1').length;
    await tab3.close();
    await stuck.release();
    const afterClose = await sends(stuckMark, 15000);
    const upThree = await waitBar(tab1, 'Up to date', 15000);
    check(
      restedThree && heldByTab3 > 0 && beforeClose === 0 && afterClose.ok && upThree.ok,
      tag('a Save made while another tab is syncing, that tab then closed, is sent by tab 1 by itself within 15 s'),
      JSON.stringify({ restedThree, heldByTab3, beforeClose, a1: posts(stuckMark, 'A-1').length, bar: upThree.value }),
    );

    // A failing store: both tabs try, never at once, and both end Up to date once it answers.
    const tab4 = await openTab('A-4');
    const restedFour = await atRest(tab1, tab4);
    const failing = await failedApi(a.context);
    await failing.on();
    const failMark = log.length;
    await renameRecipe(tab1, 'Pineapple, walk six');
    await sleep(25000);
    await failing.off();
    const upFour = await Promise.all([tab1, tab4].map((tab) => waitBar(tab, 'Up to date', 65000)));
    await sleep(1500);
    const tried = log.slice(failMark).filter((note) => note.end !== null);
    let together = 0;
    for (const x of tried) for (const y of tried) if (x.tab < y.tab && x.start < y.end && y.start < x.end) together += 1;
    check(
      restedFour && upFour.every((got) => got.ok) && tried.length > 0 && together === 0,
      tag('after a failing store both tabs read "Up to date" within 65 s with no nudge, and their requests never overlapped'),
      JSON.stringify({ restedFour, bars: upFour.map((got) => got.value), requests: tried.length, overlaps: together }),
    );
    console.log(`INFO ${engine} two-tabs failing store ${tried.map((note) => `${note.tab}:${note.method}@${note.start - tried[0].start}`).join(' ')}`);

    // A held change and a click into a window (261226-tiq), in fresh tabs of device A on Standard Base, version 2, which
    // is long enough to scroll.
    await tab1.close();
    await tab4.close();
    const openOnBase = async (name) => {
      const page = await a.context.newPage();
      page.__walkTag = name;
      traceRequests(page, log);
      await openRecipe(page, base, PEN_RECIPE, PEN_VERSION);
      await waitBar(page, 'Up to date', 20000);
      return page;
    };
    // B renames once it shows the name device A holds, so that no clash is made.
    const renameOnB = async (name) => {
      const current = (await readDb(w1, ['recipes'])).stores.recipes.find((recipe) => recipe.id === PEN_RECIPE).name;
      await openRecipe(b.page, base, PEN_RECIPE, PEN_VERSION);
      await nudge(b.page);
      await poll(() => recipeName(b.page), (shown) => shown === current, 20000, 100);
      await renameRecipe(b.page, name);
      await sleep(700);
      await waitBar(b.page, 'Up to date', 20000);
    };
    const form = (page) => page.locator('.notebook-recipe__form');
    const press = (page, name) => page.getByRole('button', { name, exact: true }).first().click();
    const gets = (from, name) => log.slice(from).filter((note) => note.tab === name && note.method === 'GET' && note.path === '/api/changes').length;
    const [HELD_NAME, FOCUS_NAME] = ['Standard Base, held', 'Standard Base, clicked into'];

    const w1 = await openOnBase('A-w1');
    const w2 = await openOnBase('A-w2');
    await press(w1, 'Rename');
    const typed = w1.getByLabel('Recipe description', { exact: true });
    await typed.fill('walk');
    await press(w2, 'Rename');
    await press(w2, 'Use it here');
    await form(w2).waitFor({ state: 'visible', timeout: 10000 });
    await sleep(500);
    await renameOnB(HELD_NAME);
    await nudge(w2);
    const bothHeld = await Promise.all([w1, w2].map((page) => waitBar(page, '1 change not shown', 20000)));
    check(bothHeld.every((got) => got.ok) && (await typed.inputValue()) === 'walk', tag('with Rename open in two tabs, B\'s rename is held: both bars read "1 change not shown"'), JSON.stringify(bothHeld.map((got) => got.value)));

    await form(w1).getByRole('button', { name: 'Cancel', exact: true }).click();
    await sleep(1500);
    const stillHeld = await readBar(w1);
    await w2.close();
    const landed = await waitBar(w1, 'Up to date', 8000);
    const landedName = await poll(() => recipeName(w1), (shown) => shown === HELD_NAME, 8000);
    check(stillHeld?.words === '1 change not shown' && landed.ok && landedName.ok, tag('after Cancel in tab 1 the change is still held, and with tab 2 closed tab 1 reads "Up to date" within 8 s and shows B\'s name, with no nudge'), JSON.stringify([stillHeld?.words, landed.value?.words, landedName.value]));

    // A click or a touch into the window asks for a check 1 s later, or 10 s after the last run's start if that is
    // longer (261227-c2n). Each one below waits until 10.5 s after tab 1's last request, so that it takes the 1 s.
    const rested = async () => {
      for (;;) {
        const last = log.findLast((note) => note.tab === 'A-w1');
        const left = (last?.end ?? last?.start ?? 0) + 10500 - Date.now();
        if (left <= 0) return;
        await sleep(left);
      }
    };

    // One focus event, dispatched by script: a browser raises it when the window is clicked into.
    await renameOnB(FOCUS_NAME);
    const place = () =>
      w1.evaluate(() => ({
        y: Math.round(Math.max(window.scrollY, ...[...document.querySelectorAll('*')].map((el) => el.scrollTop))),
        search: document.activeElement === document.querySelector('a[href="/search"]'),
      }));
    const scrollDown = () =>
      w1.evaluate((top) => {
        document.querySelector('a[href="/search"]').focus({ preventScroll: true });
        const scroller = [...document.querySelectorAll('*')].find((el) => el.scrollHeight > el.clientHeight + 200 && getComputedStyle(el).overflowY !== 'visible' && el !== document.documentElement && el !== document.body);
        if (scroller) scroller.scrollTop = top;
        window.scrollTo(0, top);
      }, 500);
    await scrollDown();
    await sleep(1300);
    const placeBefore = await place();
    await rested();
    const focusMark = log.length;
    await w1.evaluate(() => window.dispatchEvent(new Event('focus')));
    const clicked = await poll(() => recipeName(w1), (shown) => shown === FOCUS_NAME, 8000);
    await sleep(1500);
    check(clicked.ok && gets(focusMark, 'A-w1') === 1, tag('a focus event shows B\'s new name, with one GET of /api/changes from tab 1'), JSON.stringify([clicked.value, gets(focusMark, 'A-w1')]));
    const placeAfter = await place();
    check(placeBefore.y > 100 && placeBefore.search && Math.abs(placeAfter.y - placeBefore.y) <= 2 && placeAfter.search, tag('and the scroll place is within 2 px and Search still has the focus'), JSON.stringify([placeBefore, placeAfter]));

    // A return raises focus before its own event or after it: one check each way. The focus alone now asks a second
    // later, and the return that follows takes its place.
    const hiddenMark = log.length;
    await w1.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      window.dispatchEvent(new Event('focus'));
    });
    await sleep(1500);
    const whileHidden = gets(hiddenMark, 'A-w1');
    await w1.evaluate(() => {
      delete document.visibilityState;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await sleep(2500);
    const focusFirst = gets(hiddenMark, 'A-w1');
    const returnMark = log.length;
    await w1.evaluate(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('focus'));
    });
    await sleep(2500);
    const returnFirst = gets(returnMark, 'A-w1');
    check(whileHidden === 0 && focusFirst === 1 && returnFirst === 1, tag('one GET each: a focus while the page reads hidden and then the return, and the return and then a focus'), JSON.stringify({ whileHidden, focusFirst, returnFirst }));

    // A real press on an empty part of the page (261227-c2n).
    const [PRESS_NAME, FORM_NAME] = ['Standard Base, pressed', 'Standard Base, under a form'];
    await renameOnB(PRESS_NAME);
    await scrollDown();
    await sleep(500);
    await rested();
    const spot = await w1.evaluate(() => {
      for (let y = window.innerHeight - 40; y > 100; y -= 20) {
        for (let x = 20; x < window.innerWidth; x += 40) {
          const hit = document.elementFromPoint(x, y);
          if (hit && !hit.closest('a, button, input, select, textarea, label, summary, [role="button"]')) return { x, y };
        }
      }
      return null;
    });
    const beforePress = await place();
    const pressMark = log.length;
    const pressedAt = Date.now();
    await w1.mouse.click(spot.x, spot.y);
    const pressed = await poll(() => recipeName(w1), (shown) => shown === PRESS_NAME, 8000);
    await sleep(Math.max(0, pressedAt + 12000 - Date.now()));
    const afterPress = await place();
    check(
      pressed.ok && gets(pressMark, 'A-w1') === 1 && beforePress.y > 100 && Math.abs(afterPress.y - beforePress.y) <= 2,
      tag('a press on an empty part of the page shows B\'s new name, with one GET of /api/changes from tab 1 in 12 s, the scroll place within 2 px'),
      JSON.stringify({ spot, name: pressed.value, gets: gets(pressMark, 'A-w1'), before: beforePress.y, after: afterPress.y }),
    );

    // The first press is on Rename: the form it opens holds the change that arrives a second later.
    await renameOnB(FORM_NAME);
    await rested();
    const nameBefore = await recipeName(w1);
    const renamePressedAt = Date.now();
    await press(w1, 'Rename');
    await typed.fill('walk pressed');
    const typedAfter = Date.now() - renamePressedAt;
    const formHeld = await waitBar(w1, '1 change not shown', 20000);
    const kept = {
      word: await typed.inputValue(),
      name: await w1.getByLabel('Recipe name', { exact: true }).inputValue(),
      focused: await typed.evaluate((el) => el === document.activeElement),
    };
    await form(w1).getByRole('button', { name: 'Cancel', exact: true }).click();
    const letIn = await poll(() => recipeName(w1), (shown) => shown === FORM_NAME, 8000);
    check(
      typedAfter < 1000 && formHeld.ok && kept.word === 'walk pressed' && kept.name === nameBefore && kept.focused && letIn.ok,
      tag('a first press on Rename opens the form with the old name; "1 change not shown", the typed word, the name and the focus stand; Cancel shows B\'s name'),
      JSON.stringify({ typedAfter, bar: formHeld.value?.words, ...kept, nameBefore, after: letIn.value }),
    );

    // The iPad's order of a return from the Home Screen, with no change waiting.
    await rested();
    const orderMark = log.length;
    await w1.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await sleep(500);
    await w1.evaluate(() => {
      delete document.visibilityState;
      window.dispatchEvent(new Event('focus'));
      window.dispatchEvent(new Event('focus'));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await sleep(12000);
    check(gets(orderMark, 'A-w1') === 1, tag('a return that raises focus twice before its own event makes one GET of /api/changes from tab 1 in 12 s'), JSON.stringify(gets(orderMark, 'A-w1')));
    await a.context.close();
    await b.context.close();
  });
}

// ---- --signin ------------------------------------------------------------------------------------------------------

const SIGNIN_WORDS = 'walk sign in words';

async function signinEngine(engine, launcher, launchOptions) {
  await inEngine(engine, launcher, launchOptions, 'signin', async ({ tag, entry, browser, base }) => {
    const { a, b } = await joinPair(browser, base);
    await openRecipe(a.page, base, RECIPE, VERSION);
    check((await waitBar(a.page, 'Up to date', 20000)).ok, tag('A is joined and reads "Up to date"'));
    // A pen with typed words is a kept draft on the device (the page is left by the link to This device, and the
    // draft stays). The pen is opened before the entry restarts, since a signed-out entry answers every page load with
    // the sign-in address.
    await a.page.getByRole('button', { name: 'Next version', exact: true }).click();
    await a.page.locator(WHY).waitFor({ state: 'visible', timeout: 10000 });
    await a.page.locator(WHY).click();
    await a.page.keyboard.type(SIGNIN_WORDS);
    await sleep(700);
    // The entry restarts with the sign-in out; its site and its local D1 are kept (restartEntry, K72).
    await restartEntry(entry, { DEV_SIGNED_OUT: 1 });
    await renameRecipe(a.page, NAME_ONE);
    const signin = await waitBar(a.page, 'Sign in again · 1 waiting', 30000);
    check(signin.ok, tag('with the sign-in out a run ends "Sign in again · 1 waiting", not Offline'), JSON.stringify(signin.value));
    check(signin.value?.state === 'attention', tag('and the item is the attention kind'), JSON.stringify(signin.value));
    await goThisDevice(a.page);
    const block = await poll(() => readBlock(a.page), (value) => value?.lead === 'Sign in again' && value?.button === 'Sign in again', 15000);
    check(block.ok, tag('This device leads with "Sign in again" and its button reads Sign in again'), JSON.stringify(block.value));
    check(/^Your sign-in ran out\. Your changes are safe on this device and send once you sign in\.$/.test(block.value?.detail ?? ''), tag('and says "Your sign-in ran out. Your changes are safe on this device and send once you sign in."'), JSON.stringify(block.value?.detail));
    const waitingBefore = (await readDb(a.page, ['syncMeta', 'recipes'])).stores;
    await a.page.getByRole('button', { name: 'Sign in again', exact: true }).click();
    const left = await poll(() => a.page.url(), (url) => url.includes('/cdn-cgi/access/login'), 20000);
    check(left.ok, tag('the press leaves for the sign-in address'), left.value);
    const draft = await readDb(a.page, ['drafts', 'recipes', 'syncMeta']);
    const kept = (draft.stores.drafts ?? []).some((row) => JSON.stringify(row).includes(SIGNIN_WORDS));
    check(kept, tag('the kept draft with the typed words is in the drafts store after the press'), `${(draft.stores.drafts ?? []).length} drafts`);
    const renamed = (draft.stores.recipes ?? []).some((recipe) => recipe.name === NAME_ONE);
    check(renamed && (draft.stores.syncMeta ?? []).length === (waitingBefore.syncMeta ?? []).length, tag('and the change that waited is still on the device'));

    // Signed in again: the entry restarts without the variable and the return to This device sends what waited.
    await restartEntry(entry, {});
    await a.page.goto(`${base}/this-device?signin`, { waitUntil: 'load', timeout: 30000 });
    await a.page.waitForSelector('.shell', { timeout: 30000 });
    const up = await waitBar(a.page, 'Up to date', 40000);
    check(up.ok, tag('after signing in the return to /this-device sends what waited and the bar reads "Up to date"'), JSON.stringify(up.value));
    await nudge(b.page);
    const reached = await poll(() => readDb(b.page, ['recipes']), (got) => (got.stores.recipes ?? []).some((recipe) => recipe.name === NAME_ONE), 30000, 1000);
    check(reached.ok, tag('B holds the renamed recipe: nothing was lost'));
    const kept2 = (await readDb(a.page, ['drafts'])).stores.drafts ?? [];
    check(kept2.some((row) => JSON.stringify(row).includes(SIGNIN_WORDS)), tag('and the kept draft is still there'));
    await a.context.close();
    await b.context.close();
  });
}

// ---- --pens ----------------------------------------------------------------------------------------------------------

const PEN_WORDS_ONE = 'walk pen words one';
const PEN_WORDS_TWO = 'walk pen words two';
const PEN_WORDS_KEPT = 'walk pen words kept';

// What the pen's Cancel is meant to do for a held change (plan 17-09: "a pen that closes applies what it held"): the
// page shows the change at once. If it does not within a few seconds the walk reports it, then asks for a run (the
// next event the app has) so that the rest of the walk goes on from a page that shows the change.
async function cancelShowsChange(page, tag, base, gramsText) {
  await page.getByRole('button', { name: 'Cancel', exact: true }).first().click();
  const shown = await poll(() => sucroseOnPage(page), (rows) => rows.some((row) => new RegExp(`${gramsText}\\s*g`).test(row)), 6000);
  const noticed = await poll(() => readNotice(page), (text) => text === UPDATED_NOTICE, 2000, 100);
  if (!shown.ok) await shot(page, `${tag('pens-cancel').split(' ')[0]}-pens-cancel`);
  check(shown.ok && noticed.ok, tag(`Cancel shows the other device's change (sucrose ${gramsText} g) with "Updated from another device."`), `the page showed ${JSON.stringify(shown.value)} and the notice ${JSON.stringify(noticed.value)}; the held change was still held when the pen closed`);
  if (!shown.ok) {
    await nudge(page);
    const later = await poll(() => sucroseOnPage(page), (rows) => rows.some((row) => new RegExp(`${gramsText}\\s*g`).test(row)), 20000);
    check(later.ok, tag('the held change lands at the next run, once the pen is closed'), JSON.stringify(later.value));
  }
  void base;
}

async function pensEngine(engine, launcher, launchOptions) {
  await inEngine(engine, launcher, launchOptions, 'pens', async ({ tag, browser, base }) => {
    const { a, b } = await joinPair(browser, base);
    // Round 1: a pen open on B with typed words; A's change arrives.
    await openPen(b.page, base);
    const why = b.page.locator(WHY);
    await why.click();
    await b.page.keyboard.type(PEN_WORDS_ONE);
    await sleep(700);
    await saveOverWithGrams(a.page, base, 71);
    check((await waitBar(a.page, 'Up to date', 20000)).ok, tag('A saves over the version and its change is sent'), JSON.stringify(await readBar(a.page)));
    await markSeen(b.page, 'pen-held');
    await nudge(b.page);
    const held = await poll(() => readNotice(b.page), (text) => text === PEN_NOTICE, 20000, 100);
    check(held.ok, tag('B\'s notice says "Changed on another device. What you typed is kept; the change shows once you save or cancel."'), JSON.stringify(held.value));
    const heldBar = await waitBar(b.page, '1 change not shown', 15000);
    check(heldBar.ok && heldBar.value.state === 'waiting' && heldBar.value.name === 'This device, 1 change not shown', tag('and B\'s bar reads "1 change not shown", the waiting kind, named "This device, 1 change not shown"'), JSON.stringify(heldBar.value));
    await sleep(1000);
    const saidHeld = afterMark(await regionWordsSeen(b.page), 'pen-held').filter((words) => words.includes('1 change not shown.'));
    check(saidHeld.length === 1, tag('and the region says "1 change not shown." once'), JSON.stringify(afterMark(await regionWordsSeen(b.page), 'pen-held')));
    check((await why.inputValue()) === PEN_WORDS_ONE, tag('and the words typed in the pen stay'), await why.inputValue());
    check((await gramsShown(b.page)) === '70', tag('the pen\'s own figure is as it was (70)'), String(await gramsShown(b.page)));
    await markSeen(b.page, 'pen-end');
    await cancelShowsChange(b.page, tag, base, '71');
    check((await waitBar(b.page, 'Up to date', 20000)).ok, tag('with the pen closed B\'s bar reads "Up to date"'), JSON.stringify(await readBar(b.page)));
    await sleep(2000);
    check(!afterMark(await regionWordsSeen(b.page), 'pen-end').some((words) => words.includes('Up to date.')), tag('and the region does not say "Up to date." when the hold ends'), JSON.stringify(afterMark(await regionWordsSeen(b.page), 'pen-end')));

    // A kept draft left on Home: B's pen with typed words is left by the wordmark, A saves over again (75), B pulls it.
    await openPen(b.page, base);
    await b.page.locator(WHY).click();
    await b.page.keyboard.type(PEN_WORDS_KEPT);
    await sleep(700);
    await b.page.locator('.shell__brand a').click();
    await poll(() => b.page.evaluate(() => location.pathname), (where) => where === '/', 10000, 100);
    await markSeen(b.page, 'kept-held');
    await saveOverWithGrams(a.page, base, 75);
    check((await waitBar(a.page, 'Up to date', 20000)).ok, tag('kept draft: A saves over again (75) and its change is sent'), JSON.stringify(await readBar(a.page)));
    await nudge(b.page);
    const keptBar = await waitBar(b.page, '1 change not shown', 20000);
    check(keptBar.ok && keptBar.value.state === 'waiting' && (await b.page.evaluate(() => location.pathname)) === '/', tag('kept draft: B\'s bar reads "1 change not shown" on Home'), JSON.stringify(keptBar.value));
    await sleep(1000);
    const saidKept = afterMark(await regionWordsSeen(b.page), 'kept-held').filter((words) => words.includes('1 change not shown.'));
    check(saidKept.length === 1, tag('kept draft: the region says "1 change not shown." once'), JSON.stringify(afterMark(await regionWordsSeen(b.page), 'kept-held')));
    await goThisDevice(b.page);
    const keptBlock = await poll(() => readBlock(b.page), (block) => block !== null && block.lead === '1 change not shown', 10000);
    check(keptBlock.ok && keptBlock.value.detail === 'Nothing is lost. It waits until you save or cancel your draft.' && keptBlock.value.button === 'Send now' && /sc-btn--outline/.test(keptBlock.value.variant ?? ''), tag('kept draft: This device reads "1 change not shown" over "Nothing is lost. It waits until you save or cancel your draft." with the outline button "Send now"'), JSON.stringify(keptBlock.value));
    // The rows are read from the store after the page draws.
    const { value: draftRows } = await poll(() => b.page.evaluate(() => {
      const section = [...document.querySelectorAll('.sc-section')].find((el) => el.querySelector(':scope > .sc-h2')?.textContent.trim() === 'Drafts in this browser');
      if (!section) return null;
      return [...section.querySelectorAll('li.sc-entry')].map((li) => ({
        what: li.querySelector('.sc-entry__what')?.textContent ?? null,
        line: li.querySelector('.sc-body--quiet')?.textContent ?? null,
        links: [...li.querySelectorAll('a')].map((a) => ({ text: a.textContent.trim(), href: a.getAttribute('href') })),
        buttons: li.querySelectorAll('button').length,
      }));
    }), (rows) => rows?.length === 1, 10000, 100);
    const rowLine = /^Next version draft kept\. Last typed \d\d:\d\d\. A change from another device waits for it\.$/;
    check(draftRows?.length === 1 && draftRows[0].what === 'Standard Base, version 2' && rowLine.test(draftRows[0].line) && JSON.stringify(draftRows[0].links) === JSON.stringify([{ text: 'Go to draft', href: '/notebook/standard-base/standard-base-v2' }]) && draftRows[0].buttons === 0, tag('kept draft: under "Drafts in this browser" one row names the version, says "Next version draft kept. Last typed HH:MM. A change from another device waits for it." and has the link "Go to draft" and no button'), JSON.stringify(draftRows));
    await b.page.getByRole('button', { name: 'Send now', exact: true }).click();
    const pressed = await poll(() => readBlock(b.page), (block) => block !== null && /^Nothing to send\. Checked \d{1,2}:\d{2}\.$/.test(block.result ?? ''), 15000);
    check(pressed.ok && pressed.value.lead === '1 change not shown', tag('kept draft: Send now answers "Nothing to send. Checked HH:MM." and the hold stands'), JSON.stringify(pressed.value));
    await b.page.getByRole('link', { name: 'Go to draft', exact: true }).click();
    const landed = await poll(() => b.page.evaluate(() => location.pathname), (where) => where === '/notebook/standard-base/standard-base-v2', 10000, 100);
    check(landed.ok, tag('kept draft: Go to draft opens the version\'s page'), JSON.stringify(landed.value));
    const wordsBack = await poll(() => b.page.locator(WHY).inputValue(), (value) => value === PEN_WORDS_KEPT, 10000, 100);
    check(wordsBack.ok, tag('kept draft: the typed words are back in Why'), JSON.stringify(wordsBack.value));
    const stillHeld = await waitBar(b.page, '1 change not shown', 5000);
    check(stillHeld.ok, tag('kept draft: the bar still reads "1 change not shown"'), JSON.stringify(stillHeld.value));
    await markSeen(b.page, 'kept-end');
    await cancelShowsChange(b.page, tag, base, '75');
    check((await waitBar(b.page, 'Up to date', 20000)).ok, tag('kept draft: after Cancel B\'s bar reads "Up to date"'), JSON.stringify(await readBar(b.page)));
    await sleep(2000);
    check(!afterMark(await regionWordsSeen(b.page), 'kept-end').some((words) => words.includes('Up to date.')), tag('kept draft: the region does not say "Up to date." when the hold ends'), JSON.stringify(afterMark(await regionWordsSeen(b.page), 'kept-end')));

    // Rename (261226-tio): B's description arrives while A's form holds a typed name, and A's Save lands it first.
    const [named, described] = ['Pineapple, renamed on A', 'Described on B while A was renaming.'];
    const form = (page) => page.locator('.notebook-recipe__form');
    const press = (page, name) => page.getByRole('button', { name, exact: true }).click();
    const bandOn = (page) => page.evaluate(() => [document.querySelector('.notebook-recipe__name')?.textContent ?? null, document.querySelector('.notebook-recipe__description')?.textContent ?? null]);
    const keptRows = (page) => page.evaluate(() => new Promise((resolve, reject) => {
      const open = indexedDB.open('sprinkles');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const store = open.result;
        const request = store.transaction('kept', 'readonly').objectStore('kept').count();
        request.onsuccess = () => {
          store.close();
          resolve(request.result);
        };
        request.onerror = () => reject(request.error);
      };
    }));
    for (const device of [a, b]) {
      await openRecipe(device.page, base, 'pineapple', 'pineapple-v1');
      await waitBar(device.page, 'Up to date', 20000);
    }
    await press(a.page, 'Rename');
    const nameOnA = a.page.getByLabel('Recipe name', { exact: true });
    await nameOnA.fill(named);
    await press(b.page, 'Rename');
    await b.page.getByLabel('Recipe description', { exact: true }).fill(described);
    await form(b.page).getByRole('button', { name: 'Save', exact: true }).click();
    await form(b.page).waitFor({ state: 'detached', timeout: 10000 });
    await sleep(700);
    await waitBar(b.page, 'Up to date', 20000);
    await nudge(a.page);
    const behind = await waitBar(a.page, '1 change not shown', 20000);
    check(behind.ok && (await nameOnA.inputValue()) === named, tag('Rename: B\'s description waits behind A\'s form, A\'s bar reads "1 change not shown" and the typed name stays'), JSON.stringify([behind.value, await nameOnA.inputValue()]));
    await form(a.page).getByRole('button', { name: 'Save', exact: true }).click();
    await form(a.page).waitFor({ state: 'detached', timeout: 10000 });
    await sleep(700);
    const sentBar = await waitBar(a.page, 'Up to date', 20000);
    const onA = await poll(() => bandOn(a.page), (seen) => seen[0] === named && seen[1] === described, 10000);
    check(sentBar.ok && onA.ok, tag('Rename: after A\'s Save its bar reads "Up to date" and its page shows the name and the description'), JSON.stringify([sentBar.value, onA.value]));
    await nudge(b.page);
    const onB = await poll(() => bandOn(b.page), (seen) => seen[0] === named && seen[1] === described, 20000);
    const copies = [await keptRows(a.page), await keptRows(b.page)];
    check(onB.ok && copies[0] === 0 && copies[1] === 0, tag('Rename: B holds both, and neither device has a kept copy'), JSON.stringify([onB.value, copies]));

    // Round 2: the pen ends with Save, which goes through and wins at the store.
    await openPen(b.page, base);
    await b.page.locator(WHY).click();
    await b.page.keyboard.type(PEN_WORDS_TWO);
    await sleep(700);
    await saveOverWithGrams(a.page, base, 72);
    check((await waitBar(a.page, 'Up to date', 20000)).ok, tag('round 2: A saves over again and its change is sent'), JSON.stringify(await readBar(a.page)));
    await nudge(b.page);
    const held2 = await poll(() => readNotice(b.page), (text) => text === PEN_NOTICE, 20000, 100);
    check(held2.ok, tag('round 2: B\'s pen notice says the same words'), JSON.stringify(held2.value));
    const field = b.page.getByLabel(GRAMS_LABEL, { exact: true });
    await field.click();
    await field.fill('73');
    await b.page.getByLabel('Version name', { exact: true }).fill(await b.page.evaluate(() => document.querySelector('.notebook-helper')?.textContent.replace(/^was /, '') ?? 'v2'));
    await b.page.getByRole('button', { name: 'Save over this version', exact: true }).click();
    const clash = await poll(() => readNotice(b.page), (text) => text === CLASH_NOTICE, 25000, 100);
    check(clash.ok, tag('B\'s Save goes through and B\'s page says "Changed on two devices. The last change was kept; the other is saved as a copy."'), JSON.stringify(clash.value));
    check((await waitBar(b.page, '1 thing to look at', 25000)).ok, tag('B\'s bar says "1 thing to look at"'), JSON.stringify(await readBar(b.page)));
    await nudge(a.page);
    check((await waitBar(a.page, '1 thing to look at', 25000)).ok, tag('A, returning to the page, says "1 thing to look at" too'), JSON.stringify(await readBar(a.page)));
    for (const [name, device] of [['B', b], ['A', a]]) {
      await goThisDevice(device.page);
      const listed = await poll(() => bodyText(device.page), (text) => text.includes('Changed on two devices. The last change was kept; the other is saved as a copy.'), 10000);
      check(listed.ok, tag(`${name}'s This device lists "Changed on two devices. The last change was kept; the other is saved as a copy."`), '');
    }
    // B's Save won at the store: the version reads 73 on A.
    await openRecipe(a.page, base, PEN_RECIPE, PEN_VERSION);
    const winner = await poll(() => sucroseOnPage(a.page), (rows) => rows.some((row) => /73\s*g/.test(row)), 20000);
    check(winner.ok, tag('the version stands as B saved it on A too (sucrose 73 g)'), JSON.stringify(winner.value));
    // The walk's own Save helper: with the store out of reach it must fail, never report a Save as sent.
    const cut = await offlineApi(a.context);
    await cut.on();
    const refused = await saveOverWithGrams(a.page, base, 74, { within: 3000 }).then(() => null, (error) => String(error.message));
    check(refused !== null && refused.includes('did not reach the central store'), tag('the walk\'s Save helper fails for a Save that does not reach the store'), String(refused));
    await cut.off();
    const after = await versionAtStore(a.page, PEN_VERSION, 30000);
    check(after.ok, tag('and reports the same Save once the connection is back'), JSON.stringify({ sending: after.value?.sending }));
    await a.context.close();
    await b.context.close();
  });
}

// ---- batches: amend and record through the page's own controls -------------------------------------------------------

const BATCH_ID = 'pineapple-v1-batch-01';

// Correct (the amend pen), one field of it, Save batch. The pen's Save batch stands twice (top and foot): the last.
export async function amendBatch(page, base, label, value, target = { recipe: RECIPE, version: VERSION, batch: BATCH_ID }) {
  await page.goto(`${base}/notebook/${target.recipe}/${target.version}/batch/${target.batch}`, { waitUntil: 'load', timeout: 20000 });
  await page.getByRole('button', { name: 'Correct', exact: true }).waitFor({ state: 'visible', timeout: 20000 });
  await page.getByRole('button', { name: 'Correct', exact: true }).click();
  const field = page.getByLabel(label, { exact: true });
  await field.waitFor({ state: 'visible', timeout: 10000 });
  await field.click();
  await field.fill(value);
  await page.getByRole('button', { name: 'Save batch', exact: true }).last().click();
  await page.getByRole('button', { name: 'Correct', exact: true }).waitFor({ state: 'visible', timeout: 15000 });
}

const TASTING = 'How did it turn out?';
const MACHINE = 'At the machine';

// Record batch on a version that has none: the churn date, a line at the machine, Save batch.
export async function recordBatch(page, base, recipeId, versionId, date, machine) {
  await openRecipe(page, base, recipeId, versionId);
  await page.getByRole('button', { name: 'Record batch', exact: true }).click();
  await page.locator('input[type=date]').fill(date);
  const field = page.getByLabel(MACHINE, { exact: true });
  await field.click();
  await field.fill(machine);
  await page.getByRole('button', { name: 'Save batch', exact: true }).last().click();
  await poll(() => readNotice(page), (text) => text === 'Batch saved.', 15000, 100);
}

const batchRows = async (page) => (await readDb(page, ['batches'])).stores.batches ?? [];
const batchOf = async (page, id = BATCH_ID) => (await batchRows(page)).find((row) => row.id === id) ?? null;
const keptRows = async (page) => (await readDb(page, ['kept'])).stores.kept ?? [];
const sameJson = (x, y) => JSON.stringify(x) === JSON.stringify(y);

// Both devices go offline and their in-flight runs end offline, before the walk's edits are brought back one at a time.
const RUN_ENDS_MS = 5500;

// ---- --clash ----------------------------------------------------------------------------------------------------------

async function clashEngine(engine, launcher, launchOptions) {
  await inEngine(engine, launcher, launchOptions, 'clash', async ({ tag, browser, base }) => {
    const { a, b } = await joinPair(browser, base);
    const offA = await offlineApi(a.context);
    const offB = await offlineApi(b.context);
    const A_NOTE = 'Soft, tart, walk device A.';
    const B_NOTE = 'Soft, sweet, walk device B.';

    // Both offline; the same batch's tasting changed on both; then online one after the other.
    await offA.on();
    await offB.on();
    await amendBatch(a.page, base, TASTING, A_NOTE);
    await amendBatch(b.page, base, TASTING, B_NOTE);
    await sleep(RUN_ENDS_MS);
    check((await waitBar(a.page, 'Offline · 1 waiting', 10000)).ok && (await waitBar(b.page, 'Offline · 1 waiting', 10000)).ok, tag('both devices offline with the tasting changed read "Offline · 1 waiting"'), JSON.stringify([await readBar(a.page), await readBar(b.page)]));
    await offA.off();
    check((await waitBar(a.page, 'Up to date', 30000)).ok, tag('A online sends its change first and reads "Up to date"'), JSON.stringify(await readBar(a.page)));
    await offB.off();
    check((await waitBar(b.page, '1 thing to look at', 30000)).ok, tag('B online next: its bar says "1 thing to look at"'), JSON.stringify(await readBar(b.page)));
    await nudge(a.page);
    check((await waitBar(a.page, '1 thing to look at', 30000)).ok, tag('A, returning to the page, says "1 thing to look at" too'), JSON.stringify(await readBar(a.page)));
    await sleep(500);

    const onA = await batchOf(a.page);
    const onB = await batchOf(b.page);
    check(onA && onB && sameJson(onA, onB), tag('one body stands on both devices'), `A ${onA?.tasting?.note} / B ${onB?.tasting?.note}`);
    const stands = onA?.tasting?.note;
    check(stands === A_NOTE || stands === B_NOTE, tag('and it is one of the two edits'), String(stands));
    const keptA = await keptRows(a.page);
    const keptB = await keptRows(b.page);
    const copy = (rows) => rows.map((row) => row.body?.tasting?.note ?? JSON.parse(row.body ?? '{}')?.tasting?.note);
    const other = stands === A_NOTE ? B_NOTE : A_NOTE;
    check(keptA.length === 1 && keptB.length === 1 && copy(keptA)[0] === other && copy(keptB)[0] === other, tag('and the other edit is a kept copy on both'), JSON.stringify([copy(keptA), copy(keptB)]));
    for (const [name, device] of [['A', a], ['B', b]]) {
      await goThisDevice(device.page);
      const text = await poll(() => bodyText(device.page), (body) => body.includes('Changed on two devices. The last change was kept; the other is saved as a copy.'), 10000);
      check(text.ok && /Open batch/.test(text.value) && /\bClear\b/.test(text.value), tag(`${name}'s This device lists "Changed on two devices. The last change was kept; the other is saved as a copy." with Open batch and Clear`));
    }

    // Clear on A, a run on B: the entry is gone from both.
    await a.page.getByRole('button', { name: 'Clear', exact: true }).click();
    check((await waitBar(a.page, 'Up to date', 20000)).ok, tag('Clear on A: the entry goes at once and A reads "Up to date"'), JSON.stringify(await readBar(a.page)));
    await nudge(a.page);
    await sleep(3000);
    await nudge(b.page);
    check((await waitBar(b.page, 'Up to date', 30000)).ok, tag('a run on B and B reads "Up to date"'), JSON.stringify(await readBar(b.page)));
    await goThisDevice(b.page);
    check(!(await bodyText(b.page)).includes('Changed on two devices'), tag('the entry is gone from B\'s This device too'));
    check(!(await bodyText(a.page)).includes('Changed on two devices'), tag('and from A\'s'));

    // A churn change on A with a tasting change on B both land with no entry (D-01).
    await offA.on();
    await offB.on();
    const MACHINE_NOTE = 'walk machine note A';
    const TASTE_AGAIN = 'Soft, again, walk device B.';
    await amendBatch(a.page, base, MACHINE, MACHINE_NOTE);
    await amendBatch(b.page, base, TASTING, TASTE_AGAIN);
    await sleep(RUN_ENDS_MS);
    await offA.off();
    check((await waitBar(a.page, 'Up to date', 30000)).ok, tag('a churn change on A and a tasting change on B, online one after the other: A sends and reads "Up to date"'), JSON.stringify(await readBar(a.page)));
    await offB.off();
    check((await waitBar(b.page, 'Up to date', 30000)).ok, tag('B reads "Up to date" with no entry'), JSON.stringify(await readBar(b.page)));
    await nudge(a.page);
    await sleep(2500);
    check((await waitBar(a.page, 'Up to date', 20000)).ok, tag('and A still reads "Up to date"'), JSON.stringify(await readBar(a.page)));
    const mergedA = await batchOf(a.page);
    const mergedB = await batchOf(b.page);
    check(sameJson(mergedA, mergedB) && mergedA?.churn?.atTheMachine === MACHINE_NOTE && mergedA?.tasting?.note === TASTE_AGAIN, tag('both changes stand on both devices'), JSON.stringify([mergedA?.churn?.atTheMachine, mergedA?.tasting?.note, mergedB?.churn?.atTheMachine, mergedB?.tasting?.note]));
    check((await keptRows(a.page)).filter((row) => !row.clearedAt).length === 0 && (await keptRows(b.page)).filter((row) => !row.clearedAt).length === 0, tag('and neither device holds an uncleared kept copy'));
    await a.context.close();
    await b.context.close();
  });
}

// ---- --late -----------------------------------------------------------------------------------------------------------

const LATE_SENTENCE = 'Edit arrived late. Version 2 has a batch, so it stays as it was. The edit is saved as a copy.';

async function lateEngine(engine, launcher, launchOptions) {
  await inEngine(engine, launcher, launchOptions, 'late', async ({ tag, browser, base }) => {
    const { a, b } = await joinPair(browser, base);
    const offA = await offlineApi(a.context);
    const offB = await offlineApi(b.context);
    const rounds = [
      { recipe: 'standard-base', version: 'standard-base-v2', first: 'B', label: 'B online first' },
      { recipe: 'underbelly-light-base', version: 'underbelly-light-base-v2', first: 'A', label: 'A online first' },
    ];
    for (const round of rounds) {
      const say = (line) => tag(`${round.label}: ${line}`);
      await offA.on();
      await offB.on();
      await recordBatch(b.page, base, round.recipe, round.version, '2026-12-01', 'walk late machine');
      await saveOverWithGrams(a.page, base, 71, { recipeId: round.recipe, versionId: round.version, sent: false });
      await sleep(RUN_ENDS_MS);
      const order = round.first === 'B' ? [[offB, b], [offA, a]] : [[offA, a], [offB, b]];
      for (const [off] of order) {
        await off.off();
        await sleep(6000);
      }
      await nudge(a.page);
      await nudge(b.page);
      check((await waitBar(a.page, '1 thing to look at', 40000)).ok, say('A\'s bar says "1 thing to look at"'), JSON.stringify(await readBar(a.page)));
      check((await waitBar(b.page, '1 thing to look at', 40000)).ok, say('B\'s bar says "1 thing to look at"'), JSON.stringify(await readBar(b.page)));
      const versionOf = async (page) => ((await readDb(page, ['versions'])).stores.versions ?? []).find((row) => row.id === round.version);
      const onA = await versionOf(a.page);
      const onB = await versionOf(b.page);
      const sucrose = (row) => row?.rows?.find((r) => r.ingredientName === 'Sucrose')?.portions?.[0]?.grams;
      check(sameJson(onA, onB) && sucrose(onA) === 70, say('the version is as B made it on both (sucrose still 70 g, A\'s 71 g is not in it)'), JSON.stringify([sucrose(onA), sucrose(onB)]));
      const batches = (page) => batchRows(page).then((rows) => rows.filter((row) => row.versionId === round.version).length);
      check((await batches(a.page)) === 1 && (await batches(b.page)) === 1, say('and the batch B recorded is on both'));
      await goThisDevice(a.page);
      const entry = await poll(() => bodyText(a.page), (text) => text.includes(LATE_SENTENCE), 10000);
      check(entry.ok && /Open version/.test(entry.value), say('A\'s This device lists "Edit arrived late. Version 2 has a batch, so it stays as it was. The edit is saved as a copy." with Open version'), JSON.stringify((entry.value ?? '').slice(-300)));
      await a.page.getByRole('button', { name: 'Clear', exact: true }).first().click();
      await nudge(a.page);
      await sleep(2500);
      await nudge(b.page);
      await waitBar(b.page, 'Up to date', 30000);
    }
    await a.context.close();
    await b.context.close();
  });
}

// ---- --set-aside -------------------------------------------------------------------------------------------------------

const sqlText = (value) => `'${String(value).replaceAll("'", "''")}'`;
const seedBody = (tbl, id) => JSON.parse(SEED_RECORDS.find((record) => record.tbl === tbl && record.id === id).body);
const SET_ASIDE_ID = 'walk-set-aside';
const SET_ASIDE_LABEL = 'walk aside';
const SET_ASIDE_SENTENCE = 'Came from another device but could not be added here. Everything else came.';

// The version this build refuses: pineapple's own version under a new id, declaring a scale under the key hardness,
// which is a core scale of every version (the engine's own SYNC-08 case, tests/sync-ladder.test.js).
const refusedBody = (declared) => ({
  ...seedBody('versions', 'pineapple-v1'),
  id: SET_ASIDE_ID,
  versionLabel: SET_ASIDE_LABEL,
  // No two versions share a Sheet code, so this copy takes one of its own (Crockford symbols, XXXX-XXXX).
  sheetCode: 'WA2K-A5DE',
  declaredAxes: declared ? [{ key: 'hardness', name: 'Hardness', low: 'soft', high: 'hard', kind: 'goldilocks', group: 'declared' }] : [],
});

// A record of this maker written to the local D1 as the Worker's own writes number it: the maker's seq is raised by one
// and the record takes it (app/worker/changes.js: UPDATE makers SET seq = seq + 1, then the row's seq is the maker's).
const newRecordSql = (tbl, id, body) =>
  `UPDATE makers SET seq = seq + 1; INSERT INTO records (maker_id, tbl, id, rev, seq, body, updated_at) SELECT maker_id, ${sqlText(tbl)}, ${sqlText(id)}, 1, seq, ${sqlText(JSON.stringify(body))}, '2026-12-16T00:00:00.000Z' FROM makers;`;
// A record changed in place: rev up by one, the maker's next seq, which is past every cursor.
const changedRecordSql = (tbl, id, body) =>
  `UPDATE makers SET seq = seq + 1; UPDATE records SET rev = rev + 1, seq = (SELECT seq FROM makers WHERE makers.maker_id = records.maker_id), body = ${sqlText(JSON.stringify(body))}, updated_at = '2026-12-16T00:00:01.000Z' WHERE tbl = ${sqlText(tbl)} AND id = ${sqlText(id)};`;

async function setAsideEngine(engine, launcher, launchOptions) {
  await inEngine(engine, launcher, launchOptions, 'setaside', async ({ tag, entry, browser, base }) => {
    const { a, b } = await joinPair(browser, base);
    // The entry stops for the writes (wrangler d1 execute --local on the site's dev config) and starts again on the same site.
    await stopEntry(entry);
    const renamed = { ...seedBody('recipes', 'pineapple'), name: 'Pineapple, walk page' };
    writeD1(entry, newRecordSql('versions', SET_ASIDE_ID, refusedBody(true)));
    writeD1(entry, changedRecordSql('recipes', 'pineapple', renamed));
    await restartEntry(entry);

    await nudge(b.page);
    const look = await waitBar(b.page, '1 thing to look at', 30000);
    check(look.ok, tag('the page of records reaches B and its bar says "1 thing to look at"'), JSON.stringify(look.value));
    const got = await poll(() => readDb(b.page, ['recipes', 'versions', 'syncNotes']), (rows) => (rows.stores.recipes ?? []).some((recipe) => recipe.name === 'Pineapple, walk page'), 20000);
    check(got.ok, tag('the rest of the page landed: the renamed recipe is on B'), '');
    check(!(got.value?.stores?.versions ?? []).some((version) => version.id === SET_ASIDE_ID), tag('the refused record is not on B as a version'));
    const notes = (got.value?.stores?.syncNotes ?? []).filter((note) => note.kind === 'setAside');
    check(notes.length === 1 && notes[0].id === SET_ASIDE_ID, tag('B holds one set-aside note for it'), JSON.stringify(notes.map((note) => note.id)));
    await goThisDevice(b.page);
    const listed = await poll(() => bodyText(b.page), (text) => text.includes(SET_ASIDE_SENTENCE) && text.includes(SET_ASIDE_LABEL), 10000);
    check(listed.ok, tag('B\'s This device lists the entry: its name and "Came from another device but could not be added here. Everything else came."'), JSON.stringify((listed.value ?? '').slice(-300)));
    const links = await b.page.evaluate(() => [...document.querySelectorAll('.sc-entry')].map((row) => [...row.querySelectorAll('a')].map((link) => link.textContent.trim())));
    check(links.length === 1 && links[0].length === 0, tag('the entry has no link'), JSON.stringify(links));

    // The record is fixed in D1 (rev up by one, the maker's next seq): a later run lands it and the entry goes by itself.
    await stopEntry(entry);
    writeD1(entry, changedRecordSql('versions', SET_ASIDE_ID, refusedBody(false)));
    console.log(`INFO ${engine} the local D1 after the fix: ${JSON.stringify(readD1(entry, "SELECT tbl, id, rev, seq FROM records ORDER BY seq DESC LIMIT 3"))}`);
    await restartEntry(entry);
    const askedFrom = b.control.seen.length;
    await nudge(b.page);
    const landed = await poll(() => readDb(b.page, ['versions', 'syncNotes']), (rows) => (rows.stores.versions ?? []).some((version) => version.id === SET_ASIDE_ID), 30000);
    check(landed.ok, tag('once the record is fixed, a later run lands the version on B'), `B asked ${JSON.stringify(b.control.seen.slice(askedFrom).map((note) => `${note.method} ${note.path} ${note.how}`))}; the device row ${JSON.stringify((await readDb(b.page, ['syncState'])).stores.syncState?.[0])}; its note ${JSON.stringify(((await readDb(b.page, ['syncNotes'])).stores.syncNotes ?? []).map((note) => ({ kind: note.kind, problems: note.problems, rev: note.incoming?.rev })))}`);
    check((landed.value?.stores?.syncNotes ?? []).filter((note) => note.kind === 'setAside').length === 0, tag('and the set-aside note went by itself'));
    check((await waitBar(b.page, 'Up to date', 20000)).ok, tag('B reads "Up to date"'), JSON.stringify(await readBar(b.page)));
    const gone = await poll(() => bodyText(b.page), (text) => !text.includes(SET_ASIDE_SENTENCE), 10000);
    check(gone.ok, tag('and the entry is gone from This device'));
    await a.context.close();
    await b.context.close();
  });
}

// ---- --import -----------------------------------------------------------------------------------------------------------

const FROM_FILE = 'Pineapple, from file';
const NEW_RECIPE = 'walk-new';
const NEW_VERSION = 'walk-new-v1';
const DOWNLOADS = path.join(SCRATCH17, 'downloads');

// Export through the bar's own button, the file saved under the walk's scratch folder with a name of the walk's own.
export async function exportFile(page, name) {
  mkdirSync(DOWNLOADS, { recursive: true });
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.getByRole('button', { name: 'Export', exact: true }).click()]);
  const file = path.join(DOWNLOADS, name);
  await download.saveAs(file);
  return file;
}

// Import through the bar's own file input.
export async function importFile(page, file) {
  await page.locator('input[type=file].shell__file-input').setInputFiles(file);
}

const recordIds = async (page) => {
  const got = await readDb(page, ['recipes', 'versions', 'batches']);
  return Object.fromEntries(['recipes', 'versions', 'batches'].map((store) => [store, (got.stores[store] ?? []).map((row) => row.id).sort()]));
};

async function importEngine(engine, launcher, launchOptions) {
  await inEngine(engine, launcher, launchOptions, 'import', async ({ tag, browser, base }) => {
    const { a, b } = await joinPair(browser, base);
    await openRecipe(a.page, base, RECIPE, VERSION);
    await openRecipe(b.page, base, RECIPE, VERSION);
    const before = await recordIds(a.page);
    check(before.recipes.length === 8 && before.versions.length === 19 && before.batches.length === 12, tag('each device holds the seed: 8 recipes, 19 versions, 12 batches'), JSON.stringify(Object.values(before).map((ids) => ids.length)));

    // A file exported on A before A's last edit.
    const oldFile = await exportFile(a.page, `walk-${engine}-old.json`);
    await renameRecipe(a.page, NAME_ONE);
    check((await waitBar(a.page, 'Up to date', 20000)).ok, tag('A\'s last edit is sent'), JSON.stringify(await readBar(a.page)));
    await nudge(b.page);
    check((await poll(() => recipeName(b.page), (name) => name === NAME_ONE, 20000)).ok, tag('and B has it'));

    // SYNC-07: a file with one new recipe and version, imported on A, reaches B. Import only adds: the file is the one
    // exported before A's last edit, and the edit stands.
    const content = JSON.parse(readFileSync(oldFile, 'utf8'));
    const model = content.versions.find((version) => version.id === VERSION);
    content.recipes.push({ id: NEW_RECIPE, name: FROM_FILE, description: '' });
    content.versions.push({ ...model, id: NEW_VERSION, recipeId: NEW_RECIPE, parentVersionId: null, parentVersionLabel: null, citedBatchId: null, sheetCode: codeFromVersionId(NEW_VERSION) });
    const newFile = path.join(DOWNLOADS, `walk-${engine}-new.json`);
    writeFileSync(newFile, JSON.stringify(content));
    await importFile(a.page, newFile);
    const nameOn = async (page, id = RECIPE) => ((await readDb(page, ['recipes'])).stores.recipes ?? []).find((recipe) => recipe.id === id)?.name;
    const onA = await poll(() => nameOn(a.page, NEW_RECIPE), (name) => name === FROM_FILE, 15000);
    check(onA.ok && (await nameOn(a.page)) === NAME_ONE, tag('A holds the imported recipe, and its own edit stands'), JSON.stringify([onA.value, await nameOn(a.page)]));
    check((await waitBar(a.page, 'Up to date', 40000)).ok, tag('A sends what was added and reads "Up to date"'), JSON.stringify(await readBar(a.page)));
    await nudge(b.page);
    const onB = await poll(() => recordIds(b.page), (ids) => ids.recipes.includes(NEW_RECIPE) && ids.versions.includes(NEW_VERSION), 30000);
    check(onB.ok, tag('the imported recipe and version reach B'));
    const two = { recipes: [...before.recipes, NEW_RECIPE].sort(), versions: [...before.versions, NEW_VERSION].sort(), batches: before.batches };
    const afterNew = [await recordIds(a.page), await recordIds(b.page)];
    check(afterNew.every((ids) => sameJson(ids, two)), tag('and nothing is deleted on either device: exactly that recipe and that version more'), JSON.stringify(afterNew.map((ids) => Object.values(ids).map((list) => list.length))));

    // The file exported before A's last edit, imported on B: everything in it is there, so nothing is written or sent.
    const sends = () => b.control.seen.filter((request) => request.method === 'POST').length;
    const sent = sends();
    await importFile(b.page, oldFile);
    await b.page.getByText('Nothing to add', { exact: true }).waitFor({ timeout: 15000 }).catch(() => {});
    await sleep(2500);
    check((await b.page.getByText('Nothing to add', { exact: true }).count()) === 1 && sends() === sent, tag('B says "Nothing to add" and sends nothing'), JSON.stringify([sent, sends()]));
    await nudge(a.page);
    check((await nameOn(a.page)) === NAME_ONE && (await nameOn(b.page)) === NAME_ONE, tag(`A's edit stands on both devices ("${NAME_ONE}")`), JSON.stringify([await nameOn(a.page), await nameOn(b.page)]));
    check((await waitBar(a.page, 'Up to date', 20000)).ok && (await waitBar(b.page, 'Up to date', 20000)).ok, tag('both bars read "Up to date"'), JSON.stringify([await readBar(a.page), await readBar(b.page)]));
    const afterOld = [await recordIds(a.page), await recordIds(b.page)];
    check(afterOld.every((ids) => sameJson(ids, two)), tag('and nothing is deleted on either device'), JSON.stringify(afterOld.map((ids) => Object.values(ids).map((list) => list.length))));
    await a.context.close();
    await b.context.close();
  });
}

// ---- --print and --narrow ------------------------------------------------------------------------------------------------

// The item and its header read from layout boxes (the rendered page), never from the markup (K75).
async function headerBoxes(page) {
  return page.evaluate(() => {
    const box = (element) => {
      if (!element) return null;
      const r = element.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height), right: Math.round(r.right) };
    };
    const head = document.querySelector('.shell__head');
    const tools = document.querySelector('.shell__tools');
    const item = document.querySelector('.shell .sc-status');
    // The first phrase is the item's own text after its name: the last text node, read from the box of its range.
    let wordsNode = null;
    for (const node of item?.childNodes ?? []) if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) wordsNode = node;
    const range = document.createRange();
    if (wordsNode) range.selectNodeContents(wordsNode);
    const wordsRect = wordsNode ? range.getBoundingClientRect() : null;
    const itemRect = item?.getBoundingClientRect();
    const tabs = document.querySelector('.shell__tabs');
    return {
      head: box(head),
      headDisplay: head ? getComputedStyle(head).display : null,
      item: box(item),
      itemDisplay: item ? getComputedStyle(item).display : null,
      firstInTools: !!tools && tools.firstElementChild === item,
      wordsShown: !!wordsRect && wordsRect.width > 0 && wordsRect.height > 0 && wordsRect.left >= itemRect.left - 1 && wordsRect.right <= itemRect.right + 1,
      wordsText: wordsNode?.textContent.trim() ?? null,
      wordsClipped: !!item && item.scrollWidth > item.clientWidth,
      name: item?.getAttribute('aria-label') ?? item?.textContent.trim() ?? null,
      tabsBox: box(tabs),
    };
  });
}

// Tab from the top of the page: which region each stop stands in, in order, first sight of each.
async function tabRegions(page) {
  // A reload puts the sequential focus start back at the top (Chrome keeps it where the last walk ended).
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('.shell', { timeout: 20000 });
  await sleep(300);
  const seen = [];
  for (let step = 0; step < 60; step++) {
    await page.keyboard.press('Tab');
    const region = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return 'none';
      if (el.closest('.shell__brand') || (el.tagName === 'A' && el.textContent.trim() === 'Sprinkles')) return 'Sprinkles';
      if (el.closest('.sc-status')) return 'item';
      if (el.closest('.shell__tabs')) return 'tab row';
      if (el.closest('main')) return 'page';
      if (el.closest('.shell__head')) return 'head other';
      return 'other';
    });
    if (seen[seen.length - 1] !== region) seen.push(region);
    if (region === 'tab row') break;
  }
  return seen;
}

async function printEngine(engine, launcher, launchOptions) {
  await inEngine(engine, launcher, launchOptions, 'print', async ({ tag, browser, base }) => {
    const { a } = await joinPair(browser, base);
    // The shell's chrome goes under the print medium on the print route only (print.css), so that is the page printed.
    await a.page.goto(`${base}/notebook/${RECIPE}/${VERSION}/print`, { waitUntil: 'load', timeout: 20000 });
    await a.page.waitForSelector('.print-route', { timeout: 20000 });
    const screen = await headerBoxes(a.page);
    check(screen.item && screen.item.width > 0 && screen.item.height > 0 && screen.headDisplay !== 'none', tag('on screen the item has a box and the header shows (the check below has something to differ from)'), JSON.stringify(screen));
    await a.page.emulateMedia({ media: 'print' });
    await sleep(300);
    const printed = await headerBoxes(a.page);
    check(printed.headDisplay === 'none', tag('under the print medium the header is not displayed'), JSON.stringify(printed));
    check(!printed.item || (printed.item.width === 0 && printed.item.height === 0), tag('and the status item has no box'), JSON.stringify(printed.item));
    await a.context.close();
  });
}

const NARROW_WIDTHS = [678, 600, 393];
const NARROW_FIRST_PHRASE = 'Up to date';

async function narrowEngine(engine, launcher, launchOptions) {
  await inEngine(engine, launcher, launchOptions, 'narrow', async ({ tag, entry, browser, base }) => {
    const { a, b } = await joinPair(browser, base);
    await openRecipe(a.page, base, RECIPE, VERSION);
    for (const width of NARROW_WIDTHS) {
      const say = (line) => tag(`at ${width}: ${line}`);
      await a.page.setViewportSize({ width, height: 900 });
      await sleep(500);
      const got = await headerBoxes(a.page);
      check(got.firstInTools, say('the item stands first in the header\'s tools'), JSON.stringify(got));
      check(got.wordsShown && got.wordsText === NARROW_FIRST_PHRASE && !got.wordsClipped, say(`its first phrase "${NARROW_FIRST_PHRASE}" is shown whole`), JSON.stringify([got.wordsShown, got.wordsText, got.wordsClipped]));
      check(got.name === 'This device, Up to date', say('and its whole name is "This device, Up to date"'), JSON.stringify(got.name));
      check(got.head?.height === 68, say('the header is 68 tall'), JSON.stringify(got.head));
      check(got.item && got.item.right <= width && got.item.x >= 0, say('the item ends inside the window'), JSON.stringify(got.item));
      const order = await tabRegions(a.page);
      check(sameJson(order, ['Sprinkles', 'item', 'page', 'tab row']), say('the Tab order is Sprinkles, the item, the page, the tab row'), JSON.stringify(order));
    }

    // To look at: a clash entry on the batch of the recipe with the longest name, and a set-aside entry.
    const target = { recipe: 'olive-oil-ice-cream', version: 'olive-oil-ice-cream-v1', batch: 'b8cc3566-48a4-4b23-b6e5-749a332afe89' };
    const offA = await offlineApi(a.context);
    const offB = await offlineApi(b.context);
    await a.page.setViewportSize({ width: VIEWPORT.width, height: VIEWPORT.height });
    await offA.on();
    await offB.on();
    await amendBatch(a.page, base, TASTING, 'Soft, tart, walk narrow A.', target);
    await amendBatch(b.page, base, TASTING, 'Soft, sweet, walk narrow B.', target);
    await sleep(RUN_ENDS_MS);
    await offA.off();
    await waitBar(a.page, 'Up to date', 30000);
    await offB.off();
    check((await waitBar(b.page, '1 thing to look at', 30000)).ok, tag('the clash entry stands on B before the set-aside is added'), JSON.stringify(await readBar(b.page)));
    await stopEntry(entry);
    writeD1(entry, newRecordSql('versions', SET_ASIDE_ID, refusedBody(true)));
    await restartEntry(entry);
    await nudge(b.page);
    check((await waitBar(b.page, '2 things to look at', 40000)).ok, tag('and the set-aside entry makes it "2 things to look at"'), JSON.stringify(await readBar(b.page)));
    await goThisDevice(b.page);
    for (const width of [393, 375]) {
      await b.page.setViewportSize({ width, height: 900 });
      await sleep(600);
      const rows = await b.page.evaluate(() => {
        const column = document.querySelector('.sc-entries')?.parentElement;
        const columnBox = column?.getBoundingClientRect();
        return {
          pageScrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          columnRight: columnBox ? Math.round(columnBox.right) : null,
          rows: [...document.querySelectorAll('.sc-entry')].map((row) => {
            const r = row.getBoundingClientRect();
            return { what: row.querySelector('.sc-entry__what')?.textContent.trim().slice(0, 60) ?? row.textContent.trim().slice(0, 60), right: Math.round(r.right), scrollWidth: row.scrollWidth, clientWidth: row.clientWidth, wordsPast: [...row.querySelectorAll('.sc-entry__what, .sc-body')].filter((part) => part.scrollWidth > part.clientWidth || part.getBoundingClientRect().right > r.right + 0.5).length, controls: [...row.querySelectorAll('button, a')].map((control) => { const c = control.getBoundingClientRect(); return { text: control.textContent.trim(), right: Math.round(c.right), past: Math.round(c.right - r.right) }; }), linkReach: Math.max(0, ...[...row.querySelectorAll('.sc-link')].map((link) => Math.round((link.getBoundingClientRect().right - r.right) * 100) / 100)), wordsOut: (() => {
              const out = [];
              const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
              for (let node = walker.nextNode(); node; node = walker.nextNode()) { if (!node.textContent.trim()) continue; const range = document.createRange(); range.selectNodeContents(node); const w = range.getBoundingClientRect(); const past = Math.max(r.left - w.left, w.right - r.right); if (past > 0.5) out.push({ text: node.textContent.trim().slice(0, 30), past: Math.round(past * 100) / 100 }); }
              return out;
            })(), othersOut: [...row.querySelectorAll('*')].filter((el) => !el.closest('.sc-link')).map((el) => ({ el, c: el.getBoundingClientRect() })).filter(({ c }) => c.width > 0 && c.height > 0 && Math.max(r.left - c.left, c.right - r.right) > 0.5).map(({ el, c }) => ({ el: `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}`, past: Math.round(Math.max(r.left - c.left, c.right - r.right) * 100) / 100 })) };
          }),
        };
      });
      const say = (line) => tag(`at ${width}: ${line}`);
      check(rows.pageScrollWidth <= rows.innerWidth, say('the page has no sideways scroll'), `scrollWidth ${rows.pageScrollWidth} over innerWidth ${rows.innerWidth}`);
      check(rows.rows.length === 2, say('the list holds the clash entry and the set-aside entry'), JSON.stringify(rows.rows.map((row) => row.what)));
      await shot(b.page, `${engine}-narrow-${width}`);
      for (const row of rows.rows) {
        check(row.right <= rows.innerWidth && row.right <= rows.columnRight, say(`the entry "${row.what}" ends inside the window and the page column`), `row right ${row.right}, window ${rows.innerWidth}, column ${rows.columnRight}`);
        check(row.wordsPast === 0, say(`its words stay inside it ("${row.what}")`), `${row.wordsPast} of its paragraphs run past the row`);
        check(row.controls.every((control) => control.right <= rows.innerWidth), say(`and its controls end inside the window ("${row.what}")`), JSON.stringify(row.controls));
        // Mark's answer to bug-sync-clear-tap-area-past-row-narrow: a link's tap area may reach past its row's end.
        // The board this-device-page.html draws the Clear Word 4 px past its row at 1366 (plan 17-15). A link's words may not
        // reach past the row, and nothing else in the row may. The row may overflow by no more than its links reach. The page's own sideways scroll is the line before.
        check(row.wordsOut.length === 0 && row.othersOut.length === 0 && row.scrollWidth - row.clientWidth <= row.linkReach + 1, say(`nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("${row.what}")`), `scrollWidth ${row.scrollWidth} over clientWidth ${row.clientWidth}; a link's box reaches ${row.linkReach} past the row; words past the row ${JSON.stringify(row.wordsOut)}; other elements past the row ${JSON.stringify(row.othersOut)}`);
      }
    }
    await a.context.close();
    await b.context.close();
  });
}

// ---- --recount -------------------------------------------------------------------------------------------------------------

const RECOUNT_RECORDS = 500;
const RECOUNT_LIMIT_MS = 25;
const RECOUNT_RECIPES = [['pineapple', 'pineapple-v1'], ['coconut', 'coconut-v1'], ['olive-oil-ice-cream', 'olive-oil-ice-cream-v1']];

// Time from a click that saves to the bar's words moving, read in the page with its own clock (performance.now), so the
// figure holds the store write, the recount and the draw and nothing of the walk's polling.
async function timedRename(page, name) {
  await page.evaluate(() => {
    window.__recount = { t0: null, t1: null };
    document.addEventListener('click', () => { window.__recount.t0 = performance.now(); }, { capture: true, once: true });
    const words = document.querySelector('.shell .sc-status__words');
    const observer = new MutationObserver(() => {
      if (window.__recount.t0 !== null && window.__recount.t1 === null) window.__recount.t1 = performance.now();
    });
    observer.observe(document.querySelector('.shell .sc-status'), { childList: true, subtree: true, characterData: true });
    window.__recountObserver = observer;
    void words;
  });
  await page.getByRole('button', { name: 'Rename', exact: true }).click();
  const field = page.getByLabel('Recipe name', { exact: true });
  await field.click();
  await field.fill(name);
  await page.evaluate(() => {
    window.__recount.t0 = null;
    document.addEventListener('click', () => { window.__recount.t0 = performance.now(); }, { capture: true, once: true });
  });
  await page.locator('.notebook-recipe__form').getByRole('button', { name: 'Save', exact: true }).click();
  const done = await poll(() => page.evaluate(() => window.__recount.t1 !== null ? window.__recount.t1 - window.__recount.t0 : null), (value) => value !== null, 15000, 20);
  await page.evaluate(() => window.__recountObserver?.disconnect());
  return done.ok ? done.value : null;
}

async function recountEngine(engine, launcher, launchOptions) {
  await inEngine(engine, launcher, launchOptions, 'recount', async ({ tag, browser, base }) => {
    const a = await openDevice(browser, 'A', { acceptDownloads: true });
    await joinDevice(a.page, `${base}/notebook`);
    await openRecipe(a.page, base, RECIPE, VERSION);
    await waitBar(a.page, 'Up to date', 20000);
    const holder = await holderPage(a.context, base);
    const release = await holdSyncLock(holder);
    const median = (values) => [...values].sort((x, y) => x - y)[Math.floor(values.length / 2)];
    const baseline = [];
    // Three different recipes, so each rename moves the waiting count (1, 2, 3) and the bar's words change each time.
    for (const [i, [recipeId, versionId]] of RECOUNT_RECIPES.entries()) {
      await openRecipe(a.page, base, recipeId, versionId);
      baseline.push(await timedRename(a.page, `Recount base ${i}`));
    }
    check(baseline.every((value) => value !== null), tag('the waiting count moves after a store change with the seed alone'), JSON.stringify(baseline));
    await release();
    await waitBar(a.page, 'Up to date', 30000);

    // 500 records by the app's own Import, sent to the central store, so each has a base to compare with.
    const file = await exportFile(a.page, `walk-${engine}-recount.json`);
    const content = JSON.parse(readFileSync(file, 'utf8'));
    const model = content.batches.find((batch) => batch.id === BATCH_ID);
    for (let i = 0; i < RECOUNT_RECORDS; i++) content.batches.push({ ...model, id: `walk-recount-${String(i).padStart(3, '0')}` });
    const big = path.join(DOWNLOADS, `walk-${engine}-recount-big.json`);
    writeFileSync(big, JSON.stringify(content));
    await importFile(a.page, big);
    await sleep(1500);
    await a.page.reload({ waitUntil: 'load' });
    await a.page.waitForSelector('.shell', { timeout: 20000 });
    const stored = await poll(() => batchRows(a.page), (rows) => rows.length >= 12 + RECOUNT_RECORDS, 20000);
    check(stored.ok, tag(`the import put ${RECOUNT_RECORDS} more batches on the device`), String(stored.value?.length));
    const sent = await waitBar(a.page, 'Up to date', 180000);
    check(sent.ok, tag('and they are sent, so each has a base to compare with'), JSON.stringify(await readBar(a.page)));
    await openRecipe(a.page, base, RECIPE, VERSION);
    const holder2 = await holderPage(a.context, base);
    const release2 = await holdSyncLock(holder2);
    const big500 = [];
    for (const [i, [recipeId, versionId]] of RECOUNT_RECIPES.entries()) {
      await openRecipe(a.page, base, recipeId, versionId);
      big500.push(await timedRename(a.page, `Recount big ${i}`));
    }
    check(big500.every((value) => value !== null), tag('the waiting count moves after a store change with 500 more records'), JSON.stringify(big500));
    await release2();
    if (big500.some((value) => value === null) || baseline.some((value) => value === null)) return;
    const raw = median(big500);
    const seedMs = median(baseline);
    const figure = Math.max(0, raw - seedMs);
    console.log(`INFO recount-ms ${engine} ${figure.toFixed(1)} (store change to the bar's count at ${12 + 8 + 19 + RECOUNT_RECORDS} records: ${raw.toFixed(1)} ms median of ${big500.map((v) => v.toFixed(1)).join(', ')}; at the seed's 39: ${seedMs.toFixed(1)} ms median of ${baseline.map((v) => v.toFixed(1)).join(', ')}; the figure is the difference)`);
    if (engine === 'webkit' && figure > RECOUNT_LIMIT_MS) console.log(`RECOUNT OVER ${RECOUNT_LIMIT_MS}: webkit ${figure.toFixed(1)} ms for ${RECOUNT_RECORDS} records`);
    await a.context.close();
  });
}

// ---- --serve-lan ---------------------------------------------------------------------------------------------------------------

function lanAddress(interfaces = os.networkInterfaces()) {
  for (const [name, entries] of Object.entries(interfaces)) {
    for (const entry of entries ?? []) {
      if (entry.internal || (entry.family !== 'IPv4' && entry.family !== 4)) continue;
      const [x, y] = entry.address.split('.').map(Number);
      const range = x === 10 ? '10/8' : x === 172 && y >= 16 && y <= 31 ? '172.16/12' : x === 192 && y === 168 ? '192.168/16' : null;
      if (range) return { name, address: entry.address, range };
    }
  }
  return null;
}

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

// No walk: the build served through the dev entry on the Mac's private LAN address at one fixed port, for the iPad rows,
// until a signal. It reaches only the local dev entry and writes nothing under app/.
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
  let entry;
  try {
    entry = await startEntry('lan', DIST, LAN_PORT, { ip: '0.0.0.0' });
  } catch (error) {
    console.log(`FAIL --serve-lan: ${error.message.split('\n')[0]}`);
    process.exit(1);
  }
  console.log(`LAN http://${found.address}:${LAN_PORT}/`);
  console.log(`NOTE interface ${found.name}, range ${found.range}; stops on SIGINT or SIGTERM`);
  await new Promise((resolve) => {
    process.once('SIGINT', resolve);
    process.once('SIGTERM', resolve);
  });
  await stopEntry(entry);
  console.log('LAN stopped');
  process.exit(0);
}

// ---- run -------------------------------------------------------------------------------------------------------

const MODE_RUNNERS = {
  default: defaultEngine,
  '--offline': offlineEngine,
  '--couldnt-check': couldntCheckEngine,
  '--two-tabs': twoTabsEngine,
  '--signin': signinEngine,
  '--pens': pensEngine,
  '--clash': clashEngine,
  '--late': lateEngine,
  '--set-aside': setAsideEngine,
  '--import': importEngine,
  '--print': printEngine,
  '--narrow': narrowEngine,
  '--recount': recountEngine,
};

const isScript = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isScript && MODE === '--serve-lan') await serveLan();
if (isScript) {
  try {
    for (const [engine, launcher, options] of ENGINES) {
      const runner = MODE_RUNNERS[MODE];
      if (!runner) throw new Error(`mode ${MODE} is not built`);
      await runner(engine, launcher, options);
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
}

void [readFileSync, writeFileSync, SEED_RECORDS, LAN_PORT];
