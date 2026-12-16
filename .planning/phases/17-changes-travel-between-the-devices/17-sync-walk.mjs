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
//                      words kept, Cancel shows the change; a second round ends with Save, which wins at the store
//                      (SYNC-06)
//   --two-tabs         two pages of one context are two tabs of one device: a Save in tab 1 shows in tab 2's bar
//                      with no request from tab 2, the runs never overlap, and a pen open in tab 2 holds a change
//                      tab 1 pulls (K76)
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
//   --import           a file imported on A reaches B and nothing is deleted; a file exported before A's last edit and
//                      imported on B is sent as a Save would be (SYNC-07, D-15)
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
            window.__walkOnline = on;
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
    async off() {
      control.mode = 'pass';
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

// Written into every page of the walk's contexts. navigator.onLine answers window.__walkOnline (true until the
// walk's offlineApi says otherwise); each new text of the bar's status item is appended to sessionStorage with a
// '#load' mark at each document, so the words an item showed from a load on can be read afterwards.
function walkInit() {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => window.__walkOnline !== false });
  try {
    const key = 'walk-bar';
    const seen = JSON.parse(sessionStorage.getItem(key) || '[]');
    seen.push('#load');
    sessionStorage.setItem(key, JSON.stringify(seen));
    const note = () => {
      const link = document.querySelector('.shell .sc-status');
      if (!link) return;
      const text = link.textContent.trim();
      const list = JSON.parse(sessionStorage.getItem(key) || '[]');
      if (list[list.length - 1] !== text) {
        list.push(text);
        sessionStorage.setItem(key, JSON.stringify(list));
      }
    };
    new MutationObserver(note).observe(document, { childList: true, subtree: true, characterData: true });
  } catch {
    /* a page with no sessionStorage is not one the walk reads */
  }
}

export const barWordsSeen = (page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('walk-bar') || '[]'));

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

// ---- run -------------------------------------------------------------------------------------------------------

const MODE_RUNNERS = {
  default: defaultEngine,
};

const isScript = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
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
