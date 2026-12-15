// 15-01: the offline walk (OFFL-01, success criterion 4). One scratch build, served by `wrangler dev`
// with no Cloudflare credential, is visited once per engine (Playwright WebKit, then desktop Chrome
// through the installed Google Chrome) at 1366 by 1024. The worker installs on the first visit and
// takes control on one reload. Every path in app/src/router.jsx is then opened online and its final
// address and destination text recorded; the server is stopped; every path is opened again and must
// reach the same final address and the same text from the worker's precache and this browser's own
// IndexedDB. A missing file, /api/ and the sign-in's /cdn-cgi/ path must not be answered by the worker.
//
// Neither Playwright WebKit nor desktop Chrome is the iPad or the Mac's Safari, so every result here
// is device-unverified until the end-of-phase rows. context.setOffline is never used (research Q9: it
// breaks every navigation in WebKit); the server is really stopped.
//
// Usage from the repo root:
//   PROBE_DIST=<scratch build> WRANGLER=<path to a wrangler 4.169.0 binary> \
//     node .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs [--update]
//
// Output lines: PASS <engine> ...; FAIL <engine> ...; the last line is WALK PASS <n> checks, else
// WALK FAIL <m> lines. Exit 0 or 1 to match.
//
// 15-07 adds --update (OFFL-02, D-05 to D-08): build A is installed and controlling, the server is
// swapped to a build B (the same build with a marker in index.html and a new precache revision for it),
// and the page's own visibility check finds B. Update shows in the bar before Search with "Update ready."
// said once in the polite region; pressing it writes the kept drafts, the new worker takes over and the
// page reloads into B. A second tab that did not press keeps its offer and its page until its own press;
// closing every tab starts B with no press at all. A first-visit tab the worker does not control, beside
// a controlled tab, presses Update too (WR-01, quick 261207-dos). Only --update runs when asked; the
// offline walk runs otherwise. Its lines, each followed by the engine in brackets:
//   PASS update offered, PASS update ready announced, PASS update reloads into build B,
//   PASS offer gone after the reload, PASS other tab not reloaded,
//   PASS other tab takes the build on its own press, PASS closing every tab starts build B,
//   PASS uncontrolled tab offered, PASS uncontrolled tab update reloads into build B,
//   PASS controlled tab kept its page while the uncontrolled tab updated.
//
// 15-12 adds --pens (OFFL-02, D-05; WebKit only): every draft kind kept across Update in a real reload
// of a production build. For each of six pens (plan, record, amend correct, amend record-a-tasting,
// create, edit) a pen is opened through the app's own controls, a line is typed and given 600 ms to be
// written, build B is served, one more word is typed and Update is pressed inside the 250 ms debounce
// (the gap from the last keystroke to the press is measured in the page and printed; 250 ms or more
// fails the entry). After the real reload the walk requires the line and the word in the field, "Draft
// kept. Cancel discards it." shown, no Update, and the kept draft in the drafts store carrying the
// entry's kind (and amendOpener). Two more passes use the record pen: the drafts store's writes made to
// fail in the page (Update reloads nothing and stays; with writes restored a second press reloads with
// the typing kept), and a genuine rebuild (a scratch copy of app/ with one changed module, so the entry
// script's hashed name changes; the old entry script must be gone from every cache). Lines:
//   PASS pen <label> keeps typing across Update, TIME pen <label> <n> ms from the last keystroke to Update,
//   PASS pen record refused write keeps the page and retries,
//   PASS pen record keeps typing across a rebuilt Update, PASS rebuilt build removes the old entry script.
// Playwright WebKit is not the iPad: these results are device-unverified; the device run is plan 15-10's
// spike rows.
//
// This file also exports what plan 15-12's --pens mode and 15-offer-conform.mjs share: the scratch
// site and its wrangler server (startServer, freePort), build B (makeBuildB), a page on build A under
// its worker (openControlled), the visibility check (nudge) and the wait for Update (waitForUpdate).
// Importing it runs nothing; only running it as the script does.
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';
import { stagedWorkerFiles } from '../../../app/scripts/deploy-checks.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// .planning/phases/15-.../ -> phases/ -> .planning/ -> repo root
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const APP = path.join(REPO_ROOT, 'app');

if (!process.env.PROBE_DIST) {
  console.log('FAIL PROBE_DIST is not set: point it at a scratch build, never app/dist');
  process.exit(1);
}
if (!process.env.WRANGLER) {
  console.log('FAIL WRANGLER is not set: point it at a wrangler 4.169.0 binary');
  process.exit(1);
}
export const DIST = path.resolve(process.env.PROBE_DIST);
const WRANGLER = path.resolve(process.env.WRANGLER);
if (DIST === path.join(APP, 'dist')) {
  console.log('FAIL PROBE_DIST is app/dist: build to a scratch --outDir instead');
  process.exit(1);
}
for (const file of ['index.html', 'sw.js']) {
  if (!existsSync(path.join(DIST, file))) {
    console.log(`FAIL ${DIST} has no ${file}`);
    process.exit(1);
  }
}
if (!existsSync(WRANGLER)) {
  console.log(`FAIL wrangler not found at ${WRANGLER}`);
  process.exit(1);
}

export const SCRATCH = path.resolve(os.tmpdir(), 'sprinkles-15');
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const within = (ms, promise, what) =>
  Promise.race([promise, sleep(ms).then(() => Promise.reject(new Error(`${what} did not finish within ${ms / 1000} s`)))]);

let passes = 0;
let failures = 0;
export const tally = () => ({ passes, failures });
export const pass = (line) => {
  passes += 1;
  console.log(`PASS ${line}`);
};
export const fail = (line) => {
  failures += 1;
  console.log(`FAIL ${line}`);
};
export const check = (ok, label, detail = '') => (ok ? pass(label) : fail(`${label} ${detail}`.trim()));

export const freePort = () =>
  new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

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

// The Worker is a folder since Phase 16, so the scratch site holds every file the deploy would stage
// (tracked or new, tests and their setup left out), listed by the deploy's own rule.
function workerFiles() {
  const listed = spawnSync('git', ['-C', REPO_ROOT, 'ls-files', '--cached', '--others', '--exclude-standard', '--', 'app/worker'], { encoding: 'utf8' });
  const files = listed.status === 0 ? stagedWorkerFiles(listed.stdout.split('\n').filter(Boolean)) : [];
  if (!files.includes('worker/index.js')) throw new Error(`git ls-files -- app/worker did not list app/worker/index.js (exit ${listed.status}): ${listed.stderr}`);
  return files;
}

// A scratch site: copies of the committed config and Worker beside a symlink to the build, so the
// config's relative paths resolve and nothing is written into app/. node_modules is a symlink to
// app's, so wrangler dev resolves the Worker's package imports (jose) from the scratch site.
//
// The fourth argument is { ip, vars, dev } (Phase 16). With none, the production config is served
// exactly as before. With dev true, app/worker-dev (the local Access stand-in, never deployed) is staged
// beside the Worker files, the migrations are applied to the site's local D1, and wrangler dev runs the
// dev config. ip is the address wrangler listens on (default 127.0.0.1); each vars entry is passed as
// --var KEY:VALUE (DEV_DATA_VERSION, DEV_SIGNED_OUT). With DEV_DATA_VERSION set, the local central data
// version row is moved to the same value before wrangler dev starts, so the server is a fully migrated
// central store at that version, never a Worker and a database that disagree.
// Every call makes a FRESH scratch site (it is removed and recreated above), so its local D1 starts
// empty and the first /api request seeds it again. A walk that restarts keeps the browser's origin and
// the device's store, never the central rows.
const running = new Set();
export async function startServer(label, dist, port, { ip = '127.0.0.1', vars = {}, dev = false } = {}) {
  const site = path.join(SCRATCH, `walk-site-${label}`);
  rmSync(site, { recursive: true, force: true });
  mkdirSync(path.join(site, 'worker'), { recursive: true });
  cpSync(path.join(APP, 'wrangler.jsonc'), path.join(site, 'wrangler.jsonc'));
  for (const file of workerFiles()) {
    mkdirSync(path.dirname(path.join(site, file)), { recursive: true });
    cpSync(path.join(APP, file), path.join(site, file));
  }
  symlinkSync(path.join(APP, 'node_modules'), path.join(site, 'node_modules'));
  symlinkSync(dist, path.join(site, 'dist'));

  const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
  for (const key of Object.keys(env)) if (key.startsWith('CLOUDFLARE_')) delete env[key];
  let config = path.join(site, 'wrangler.jsonc');
  if (dev) {
    config = path.join(site, 'worker-dev', 'wrangler.jsonc');
    mkdirSync(path.join(site, 'worker-dev'), { recursive: true });
    for (const file of ['index.js', 'wrangler.jsonc']) cpSync(path.join(APP, 'worker-dev', file), path.join(site, 'worker-dev', file));
    cpSync(path.join(APP, 'worker', 'migrations'), path.join(site, 'worker', 'migrations'), { recursive: true });
    const local = (args) => {
      const ran = spawnSync(WRANGLER, [...args, '--local', '--config', config], { cwd: site, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      if (ran.status !== 0) throw new Error(`wrangler ${args.slice(0, 2).join(' ')} failed (exit ${ran.status}): ${ran.stdout}${ran.stderr}`.slice(0, 1500));
    };
    local(['d1', 'migrations', 'apply', 'DB']);
    if (vars.DEV_DATA_VERSION !== undefined) {
      const version = String(vars.DEV_DATA_VERSION);
      if (!/^[1-9][0-9]*$/.test(version)) throw new Error(`DEV_DATA_VERSION must be a positive whole number, got ${version}`);
      local(['d1', 'execute', 'DB', '--command', `UPDATE central_meta SET value = '${version}' WHERE key = 'data_version'`]);
    }
  }
  const varArgs = Object.entries(vars).flatMap(([key, value]) => ['--var', `${key}:${value}`]);
  const probeHost = ip === '0.0.0.0' ? '127.0.0.1' : ip;
  const child = spawn(WRANGLER, ['dev', '--config', config, '--ip', ip, '--port', String(port), ...varArgs], {
    cwd: site,
    env,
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
  // A kill aimed at the process group takes workerd with wrangler.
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
    async stop() {
      running.delete(server);
      signal('SIGTERM');
      if (!(await Promise.race([exitPromise.then(() => true), sleep(5000).then(() => false)]))) {
        signal('SIGKILL');
        await Promise.race([exitPromise, sleep(5000)]);
      }
      // Wait until the port refuses, so "nothing is serving" is a fact and not a hope.
      const deadline = Date.now() + 15000;
      while (Date.now() < deadline && (await accepts(port, probeHost))) await sleep(300);
      if (await accepts(port, probeHost)) throw new Error(`wrangler dev still answers on port ${port} after stop`);
    },
    kill: () => signal('SIGKILL'),
  };
  running.add(server);
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline && !exited) {
    if (await accepts(port, probeHost)) {
      // Give the worker a moment to answer, not only the socket to open.
      try {
        const res = await fetch(`http://${probeHost}:${port}/`, { headers: { accept: 'text/html' } });
        if (res.status === 200) return server;
      } catch {
        /* not yet */
      }
    }
    await sleep(500);
  }
  await server.stop().catch(() => {});
  throw new Error(`wrangler dev did not answer on port ${port} within 60 s\n${log.split('\n').slice(-15).join('\n')}`);
}
process.on('exit', () => {
  for (const server of running) server.kill();
});

const ROUTES = [...readFileSync(path.join(APP, 'src', 'router.jsx'), 'utf8').matchAll(/path: '([^']+)'/g)].map((m) => m[1]);
// A missing file, /api/, the sign-in's return path, and the worker's own script: never the app page.
const NOT_ANSWERED = ['/nope.js', '/assets/gone.js', '/api/x', '/cdn-cgi/access/authorized', '/sw.js'];

// Where a page ended up and what it says: the final address, and the first h1 (or the first heading-role
// element) or, for Home, the recipe names it lists.
const snapshotOf = (page) =>
  page.evaluate(() => {
    const h = document.querySelector('h1') ?? document.querySelector('h1, h2, h3, h4, h5, h6, [role="heading"]');
    const names = [...document.querySelectorAll('.home__lead-name, .home__name')].map((el) => el.textContent.trim());
    return { pathname: location.pathname, heading: h ? h.textContent.trim() : '', names };
  });

// Open a path and wait until the page has settled: the shell is there and the answer is the same
// over two reads 150 ms apart (a redirect inside the app has finished by then).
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

const readStores = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('sprinkles');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction(['recipes', 'versions', 'batches']);
          const out = {};
          let count = 0;
          for (const store of ['recipes', 'versions', 'batches']) {
            const all = tx.objectStore(store).getAll();
            all.onsuccess = () => {
              out[store] = all.result;
              count += 1;
              if (count === 3) {
                db.close();
                resolve(out);
              }
            };
          }
        };
      }),
  );

// A copy of the build whose index.html is a login-like page (no id="root") and whose sw.js differs in the
// index.html entry's revision, so the browser sees a new worker that must refetch /index.html. PROBE_DIST
// itself is never written.
function failedInstallCopy(engine) {
  const copy = path.join(SCRATCH, `dist-failed-${engine}`);
  rmSync(copy, { recursive: true, force: true });
  cpSync(DIST, copy, { recursive: true });
  writeFileSync(path.join(copy, 'index.html'), '<!doctype html><html><head><title>Sign in</title></head><body><form>Sign in</form></body></html>\n');
  const swPath = path.join(copy, 'sw.js');
  const sw = readFileSync(swPath, 'utf8');
  const entry = sw.match(/\{[^{}]*"url":"index\.html"[^{}]*\}/);
  if (!entry) throw new Error('no index.html entry found in the built sw.js to change');
  writeFileSync(swPath, sw.replace(entry[0], entry[0].replace(/"revision":"[^"]*"/, '"revision":"failed-install-0000"')));
  return copy;
}

// ---- helpers shared with 15-offer-conform.mjs and plan 15-12's --pens mode (15-07) ----

// Build B, made from A in the scratch folder: index.html gains a marker meta tag, and in sw.js the
// index.html precache entry gets a new revision, so the browser sees a new worker that fetches the new
// index.html. PROBE_DIST itself is never written.
export const BUILD_B_MARK = 'sprinkles-walk-build';
export function makeBuildB(label = 'b') {
  const copy = path.join(SCRATCH, `dist-build-${label}`);
  rmSync(copy, { recursive: true, force: true });
  cpSync(DIST, copy, { recursive: true });
  const indexPath = path.join(copy, 'index.html');
  const html = readFileSync(indexPath, 'utf8');
  if (!html.includes('</head>')) throw new Error('index.html has no </head> to put the build marker before');
  writeFileSync(indexPath, html.replace('</head>', `<meta name="${BUILD_B_MARK}" content="B"></head>`));
  const swPath = path.join(copy, 'sw.js');
  const sw = readFileSync(swPath, 'utf8');
  const entry = sw.match(/\{[^{}]*"url":"index\.html"[^{}]*\}/);
  if (!entry) throw new Error('no index.html entry found in the built sw.js to change');
  writeFileSync(swPath, sw.replace(entry[0], entry[0].replace(/"revision":"[^"]*"/, `"revision":"build-b-${label}-0000"`)));
  return copy;
}

// A page on build A, controlled by its worker (one visit, one reload), in a context of its own at 1366.
export async function openControlled(browser, base, contextOptions = {}) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 1024 }, ...contextOptions });
  const page = await context.newPage();
  await page.goto(`${base}/`, { waitUntil: 'load', timeout: 20000 });
  await page.waitForSelector('.shell', { timeout: 20000 });
  await within(30000, page.evaluate(() => navigator.serviceWorker.ready.then(() => true)), 'the worker becoming ready');
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 15000 });
  await page.waitForSelector('.shell', { timeout: 20000 });
  return { context, page };
}

// The app's own check for a new build runs when the tab becomes visible: say so, as the browser would.
export const nudge = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

// Waits for Update in the bar's tools and reports where it stands: first, before Search.
export async function waitForUpdate(page, timeout = 10000) {
  await page.waitForSelector('.shell__tools > button.sc-barbtn', { timeout });
  return page.evaluate(() => {
    const tools = document.querySelector('.shell__tools');
    const names = [...tools.children].map((el) => el.textContent.trim());
    return { first: tools.children[0].matches('button.sc-barbtn'), names };
  });
}

export const announcement = (page) => page.evaluate(() => document.querySelector('.shell > p.visually-hidden[role="status"]')?.textContent ?? null);
export const hasUpdate = (page) => page.evaluate(() => document.querySelector('.shell__tools > button.sc-barbtn') !== null);
export const onBuildB = (page) => page.evaluate((name) => document.querySelector(`meta[name="${name}"]`)?.content === 'B', BUILD_B_MARK);

// Wait until a page that carried window.__walkOld has reloaded into build B (the marker is gone and
// index.html B's meta tag is there), then until the app has drawn.
async function reloadedIntoB(page, timeout = 20000) {
  await page.waitForFunction((name) => !window.__walkOld && document.querySelector(`meta[name="${name}"]`)?.content === 'B', BUILD_B_MARK, { timeout });
  await page.waitForSelector('.shell', { timeout: 20000 });
}

// ---- the update walk (15-07) ----

async function updateEngine(engine, launcher, launchOptions, distB) {
  // Update lines read `PASS <what> (<engine>)`, the names the plan fixes.
  const tag = (line) => `${line} (${engine})`;
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  let server = await startServer(`${engine}-ua`, DIST, port);
  const browser = await launcher.launch(launchOptions);
  try {
    // Three contexts, each its own storage and worker registration, all on build A: one tab; two tabs
    // of one context (they share the worker); one tab to be closed.
    const one = await openControlled(browser, base);
    const two = await openControlled(browser, base);
    const twoSecond = await two.context.newPage();
    await twoSecond.goto(`${base}/`, { waitUntil: 'load', timeout: 20000 });
    await twoSecond.waitForSelector('.shell', { timeout: 20000 });
    await twoSecond.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 15000 });
    const three = await openControlled(browser, base);
    // A fourth context for the uncontrolled-tab pass (WR-01): `u` is a first visit that is never
    // reloaded, so the worker does not control it; `kept` is a controlled tab beside it.
    const four = await browser.newContext({ viewport: { width: 1366, height: 1024 } });
    const u = await four.newPage();
    await u.goto(`${base}/`, { waitUntil: 'load', timeout: 20000 });
    await u.waitForSelector('.shell', { timeout: 20000 });
    await within(30000, u.evaluate(() => navigator.serviceWorker.ready.then(() => true)), 'the worker becoming ready');
    const kept = await four.newPage();
    await kept.goto(`${base}/`, { waitUntil: 'load', timeout: 20000 });
    await kept.waitForSelector('.shell', { timeout: 20000 });
    await kept.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 15000 });
    await server.stop();
    server = await startServer(`${engine}-ub`, distB, port);

    // One tab: find build B through the visibility check, offer, press, reload into B.
    const p1 = one.page;
    check(!(await hasUpdate(p1)), tag('no Update while no new build waits'));
    await p1.evaluate(() => {
      window.__walkOld = true;
    });
    await nudge(p1);
    const where = await waitForUpdate(p1);
    check(where.first && where.names[1]?.startsWith('Search'), tag('update offered'), JSON.stringify(where));
    await p1.waitForFunction(() => document.querySelector('.shell > p.visually-hidden[role="status"]')?.textContent === 'Update ready.', null, { timeout: 5000 }).catch(() => {});
    check((await announcement(p1)) === 'Update ready.', tag('update ready announced'), `got ${JSON.stringify(await announcement(p1))}`);
    check(await p1.evaluate(() => window.__walkOld === true), tag('nothing reloaded while the offer stood'));

    await p1.click('.shell__tools > button.sc-barbtn');
    await reloadedIntoB(p1);
    check(await onBuildB(p1), tag('update reloads into build B'));
    await p1.waitForTimeout(500);
    check(!(await hasUpdate(p1)) && (await announcement(p1)) === '', tag('offer gone after the reload'), `update ${await hasUpdate(p1)} region ${JSON.stringify(await announcement(p1))}`);
    await one.context.close();

    // Two tabs: both find build B and both offer it. Pressing in the first reloads the first alone;
    // the second keeps its page (a value set on its window survives) and its offer, and takes the
    // build only on its own press (D-05, D-08, T-15-20).
    const a = two.page;
    const b = twoSecond;
    for (const page of [a, b]) {
      await page.evaluate(() => {
        window.__walkOld = true;
      });
    }
    await nudge(a);
    await waitForUpdate(a);
    // The second tab was not nudged: the shared registration's own events reach it.
    let bOffered = true;
    try {
      await waitForUpdate(b, 10000);
    } catch {
      bOffered = false;
    }
    check(bOffered, tag('other tab offered the same build'));
    await a.click('.shell__tools > button.sc-barbtn');
    await reloadedIntoB(a);
    await b.waitForTimeout(2500);
    const stayed = await b.evaluate(() => window.__walkOld === true);
    const stillOffered = await hasUpdate(b);
    check(stayed && stillOffered, tag('other tab not reloaded'), `kept its page ${stayed}, kept Update ${stillOffered}`);
    await b.click('.shell__tools > button.sc-barbtn');
    await reloadedIntoB(b);
    check(await onBuildB(b), tag('other tab takes the build on its own press'));
    await two.context.close();

    // Closing every tab: build B waits next to A in the third context; every page is closed, a new one
    // is opened, and it is B with no press. The browser may take a moment to count the closed tabs
    // out, so a few openings are allowed; each one is a fresh visit with nothing pressed.
    const c = three.page;
    await nudge(c);
    await waitForUpdate(c);
    await c.close();
    let started = false;
    let opened = 0;
    for (let attempt = 0; attempt < 4 && !started; attempt += 1) {
      await sleep(1500);
      const fresh = await three.context.newPage();
      opened += 1;
      await fresh.goto(`${base}/`, { waitUntil: 'load', timeout: 20000 });
      await fresh.waitForSelector('.shell', { timeout: 20000 });
      started = await onBuildB(fresh);
      await fresh.close();
    }
    check(started, tag('closing every tab starts build B'), `build A was still served after ${opened} openings`);
    await three.context.close();

    // A tab the worker does not control (WR-01, quick 261207-dos). A first visit stands for a Shift-reload
    // tab: the page sees the same thing (no controller when the worker registered), and Playwright has no
    // Shift-reload. The press waits for kept's own offer first: it comes from kept's waiting event about
    // 200 ms after the install, and vite-plugin-pwa adds kept's controlling listener only in that prompt.
    // A press before it would leave kept with no offer to keep. That lifecycle order predates this item,
    // and no person presses within 200 ms.
    for (const page of [u, kept]) {
      await page.evaluate(() => {
        window.__walkOld = true;
      });
    }
    await nudge(u);
    const uOffered = await waitForUpdate(u);
    const uControlled = await u.evaluate(() => navigator.serviceWorker.controller !== null);
    check(uOffered.first && !uControlled, tag('uncontrolled tab offered'), `offered first ${uOffered.first}, controlled ${uControlled}`);
    let keptOffered = true;
    try {
      await waitForUpdate(kept, 10000);
    } catch {
      keptOffered = false;
    }
    await u.click('.shell__tools > button.sc-barbtn');
    try {
      await reloadedIntoB(u);
      const nowControlled = await u.evaluate(() => navigator.serviceWorker.controller !== null);
      check((await onBuildB(u)) && nowControlled, tag('uncontrolled tab update reloads into build B'), `controlled after reload ${nowControlled}`);
    } catch (error) {
      fail(tag(`uncontrolled tab update reloads into build B: ${String(error.message).split('\n')[0]}`));
    }
    await kept.waitForTimeout(2500);
    const keptStayed = await kept.evaluate(() => window.__walkOld === true);
    const keptStill = await hasUpdate(kept);
    check(keptStayed && keptOffered && keptStill, tag('controlled tab kept its page while the uncontrolled tab updated'), `kept its page ${keptStayed}, offered before the press ${keptOffered}, kept Update ${keptStill}`);
    await four.close();
  } catch (error) {
    fail(tag(`update walk threw: ${error.message}`));
  } finally {
    await browser.close().catch(() => {});
    if (server) await server.stop().catch((error) => fail(tag(error.message)));
  }
}

async function walkEngine(engine, launcher, launchOptions) {
  const tag = (line) => `${engine} ${line}`;
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  let server = await startServer(`${engine}-a`, DIST, port);
  const browser = await launcher.launch(launchOptions);
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 1024 } });
    const page = await context.newPage();

    // One visit with a connection, then one reload: the first visit is controlled from its next load.
    await page.goto(`${base}/`, { waitUntil: 'load', timeout: 20000 });
    await page.waitForSelector('.shell', { timeout: 20000 });
    await within(30000, page.evaluate(() => navigator.serviceWorker.ready.then(() => true)), 'the worker becoming ready');
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 15000 });
    pass(tag('worker installed and controlling after one reload'));

    // Params come from this browser's own seeded records, never a made-up id.
    await page.waitForSelector('.home__name, .home__lead-name', { timeout: 20000 });
    const stores = await readStores(page);
    const batch = stores.batches[0];
    const version = stores.versions.find((v) => v.id === batch.versionId);
    const params = { recipeId: version.recipeId, versionId: version.id, batchId: batch.id, id: version.id };
    // Quick 261214-rny: the catch-all '*' stands for /nothing-here, sketch 021's own address with no page.
    const fill = (route) => (route === '*' ? '/nothing-here' : route.replace(/:([A-Za-z]+)/g, (_, name) => encodeURIComponent(params[name])));
    const targets = ROUTES.map((route) => [route, fill(route)]);

    // The online pass: what each route reaches with the server up.
    const recorded = new Map();
    for (const [route, target] of targets) recorded.set(route, await visit(page, base, target));
    const homeOnline = recorded.get('/');
    check(homeOnline.names.length > 0, tag('home lists seeded recipes online'), 'no recipe names on Home');

    // What the Worker sends for the worker's own files, against the real asset service: sw.js and the
    // manifest revalidate, /index.html's redirect is no-cache, and a 304 comes back as a 304 with no body.
    const sw = await fetch(`${base}/sw.js`);
    check(sw.headers.get('cache-control') === 'no-cache', tag('/sw.js carries Cache-Control no-cache'), `got ${sw.headers.get('cache-control')}`);
    const manifest = await fetch(`${base}/manifest.webmanifest`);
    check(manifest.headers.get('cache-control') === 'no-cache', tag('/manifest.webmanifest carries Cache-Control no-cache'), `got ${manifest.headers.get('cache-control')}`);
    const index = await fetch(`${base}/index.html`, { redirect: 'manual' });
    check(index.headers.get('cache-control')?.startsWith('no-cache'), tag(`/index.html (${index.status}) carries Cache-Control no-cache`), `got ${index.headers.get('cache-control')}`);
    const etag = sw.headers.get('etag');
    if (etag) {
      const again = await fetch(`${base}/sw.js`, { headers: { 'if-none-match': etag } });
      check(again.status === 304 && again.headers.get('cache-control') === 'no-cache', tag('a revalidated /sw.js is a 304 with no-cache'), `got ${again.status} ${again.headers.get('cache-control')}`);
    }
    const appPage = await fetch(`${base}/notebook/a/b`, { headers: { accept: 'text/html' } });
    check(appPage.headers.get('cache-control') === 'no-cache, no-transform', tag('an app route carries no-cache, no-transform'), `got ${appPage.headers.get('cache-control')}`);

    await server.stop();
    server = null;

    // The offline pass: nothing is serving. Returns how many lines failed.
    const offlinePass = async (prefix = '') => {
      let bad = 0;
      for (const [route, target] of targets) {
        const want = recorded.get(route);
        try {
          const got = await visit(page, base, target);
          const same = got.pathname === want.pathname && got.heading === want.heading;
          if (!same) bad += 1;
          check(same, tag(`${prefix}route ${route} -> ${got.pathname}`), `wanted ${want.pathname} "${want.heading}", got ${got.pathname} "${got.heading}"`);
        } catch (error) {
          bad += 1;
          fail(tag(`${prefix}route ${route} did not open offline: ${error.message.split('\n')[0]}`));
        }
      }
      return bad;
    };
    await offlinePass();

    try {
      const home = await visit(page, base, '/');
      const same = home.names.length > 0 && JSON.stringify(home.names) === JSON.stringify(homeOnline.names);
      check(same, tag('home lists the seeded recipes offline'), `online ${JSON.stringify(homeOnline.names)} offline ${JSON.stringify(home.names)}`);
    } catch (error) {
      fail(tag(`home did not open offline: ${error.message.split('\n')[0]}`));
    }

    for (const target of NOT_ANSWERED) {
      let answeredWithShell = false;
      try {
        await page.goto(base + target, { waitUntil: 'load', timeout: 10000 });
        answeredWithShell = (await page.$('.shell')) !== null;
      } catch {
        answeredWithShell = false;
      }
      check(!answeredWithShell, tag(`not answered ${target}`), 'the app page came back');
    }

    // The failed install: build A is installed and controlling. The same address then serves a copy of A
    // whose sw.js differs and whose index.html is a login-like page without id="root". The new install
    // must end redundant, nothing may be waiting, the old worker must still control, and every route must
    // still reach what it reached for A. Workbox writes entries one by one during an install, so this
    // checks what the old worker serves, not the cache's bytes.
    const copy = failedInstallCopy(engine);
    server = await startServer(`${engine}-b`, copy, port);
    let broken = 0;
    await page.goto(`${base}/`, { waitUntil: 'load', timeout: 20000 });
    await page.waitForSelector('.shell', { timeout: 20000 });
    const outcome = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      const activeBefore = reg.active;
      const controllerBefore = navigator.serviceWorker.controller;
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      let found = reg.installing ?? null;
      reg.addEventListener('updatefound', () => {
        found = reg.installing ?? found;
      });
      for (let attempt = 0; attempt < 3 && !(found && found.state === 'redundant'); attempt += 1) {
        await reg.update().catch(() => {});
        for (let i = 0; i < 100 && !found; i += 1) await wait(100);
        for (let i = 0; i < 150 && found && found.state !== 'redundant'; i += 1) await wait(100);
      }
      // Another attempt (the page's own registration check) may still be running: let every one end.
      for (let i = 0; i < 150 && reg.installing; i += 1) await wait(100);
      return {
        sawNewWorker: Boolean(found),
        newState: found ? found.state : 'none',
        waiting: Boolean(reg.waiting),
        installing: Boolean(reg.installing),
        sameActive: reg.active === activeBefore,
        sameController: navigator.serviceWorker.controller === controllerBefore && controllerBefore !== null,
      };
    });
    const sub = (ok, what) => {
      if (!ok) {
        broken += 1;
        fail(tag(`failed install: ${what}`));
      }
    };
    sub(outcome.sawNewWorker, 'no new worker was tried (the changed sw.js was not picked up)');
    sub(outcome.newState === 'redundant', `the new install ended ${outcome.newState}, not redundant`);
    sub(!outcome.waiting && !outcome.installing, 'a worker is waiting or installing');
    sub(outcome.sameActive && outcome.sameController, 'the active worker or the controller changed');
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.shell', { timeout: 20000 });
    const names = (await visit(page, base, '/')).names;
    sub(JSON.stringify(names) === JSON.stringify(homeOnline.names), `Home showed ${JSON.stringify(names)}, not the seeded recipes`);
    await server.stop();
    server = null;
    broken += await offlinePass('after the failed install: ');
    if (broken === 0) pass(tag('failed install keeps the old worker serving'));
  } catch (error) {
    fail(tag(`walk threw: ${error.message}`));
  } finally {
    await browser.close().catch(() => {});
    if (server) await server.stop().catch((error) => fail(tag(error.message)));
  }
}

// ---- the pens walk (15-12): every draft kind across Update (OFFL-02, D-05) ----

const PEN_LINE = 'walk pen line';
const PEN_WORD = ' zebra';
const DEBOUNCE_MS = 250;
const KEPT_WORDS = 'Draft kept. Cancel discards it.';
const pen = (aria) => `textarea[aria-label="${aria}"]`;

// Written into every page of the walk's contexts (the walk is not app code): the time of the last input
// event and of the press on Update, both read in the capture phase and kept in sessionStorage, which a
// reload does not clear, so the gap can be read from the page that came back.
function installTiming() {
  const now = () => String(performance.timeOrigin + performance.now());
  window.addEventListener('input', () => sessionStorage.setItem('walk-input', now()), true);
  window.addEventListener(
    'click',
    (event) => {
      if (event.target instanceof Element && event.target.closest('.shell__tools > button.sc-barbtn')) sessionStorage.setItem('walk-click', now());
    },
    true,
  );
}

const readDrafts = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('sprinkles');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const all = db.transaction('drafts').objectStore('drafts').getAll();
          all.onsuccess = () => {
            db.close();
            resolve(all.result.map((r) => ({ kind: r.kind, amendOpener: r.amendOpener, payload: JSON.stringify(r.payload) })));
          };
          all.onerror = () => reject(all.error);
        };
      }),
  );

async function startCreation(page, base, name) {
  await page.goto(`${base}/notebook`, { waitUntil: 'load' });
  await page.waitForSelector('.shell');
  await page.getByRole('button', { name: 'New recipe', exact: true }).click();
  await page.getByLabel('Name', { exact: true }).fill(name);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.waitForURL('**/notebook/new', { timeout: 10000 });
}

// How each pen is reached through the app's own controls at 1366 (RESEARCH Q2's six). The pens that share
// a version's page use the seeded Pineapple, which offers Next version, Record another and Correct.
const PENS = [
  {
    label: 'plan',
    kind: 'plan',
    field: pen('Why'),
    reach: async (page, base) => {
      await page.goto(`${base}/notebook/pineapple/pineapple-v1`, { waitUntil: 'load' });
      await page.getByRole('button', { name: 'Next version', exact: true }).click();
    },
  },
  {
    label: 'record',
    kind: 'record',
    field: pen('At the machine'),
    reach: async (page, base) => {
      await page.goto(`${base}/notebook/pineapple/pineapple-v1`, { waitUntil: 'load' });
      await page.getByRole('button', { name: 'Record another', exact: true }).click();
    },
  },
  {
    label: 'amend correct',
    kind: 'amend',
    opener: 'correct',
    field: pen('At the machine'),
    reach: async (page, base) => {
      await page.goto(`${base}/notebook/pineapple/pineapple-v1`, { waitUntil: 'load' });
      await page.getByRole('button', { name: 'Correct', exact: true }).click();
    },
  },
  {
    label: 'amend record-a-tasting',
    kind: 'amend',
    opener: 'record-a-tasting',
    field: pen('How did it turn out?'),
    // At this width BatchRow offers only Correct; the one control that opens the tasting pen is Home's
    // Record tasting, on a recipe whose newest batch awaits its tasting (Mexican Chocolate, Coconut, Mocha).
    reach: async (page, base) => {
      await page.goto(`${base}/`, { waitUntil: 'load' });
      await page.waitForSelector('.home__name, .home__lead-name');
      await page.getByRole('link', { name: 'Record tasting' }).first().click();
      await page.waitForURL('**/batch/**', { timeout: 10000 });
    },
  },
  {
    label: 'create',
    kind: 'create',
    field: pen('Recipe description'),
    // /notebook/new alone redirects to the Notebook with no creation draft: the real entry is New recipe,
    // a name, Start, which writes the draft first.
    reach: async (page, base) => startCreation(page, base, 'Walk create cream'),
  },
  {
    label: 'edit',
    kind: 'edit',
    field: pen('Recipe description'),
    // No seeded version is an editable first version (each has a saved batch or a child version), so the
    // walk creates a recipe through the Notebook, adds one library ingredient with grams, saves it and
    // opens its Edit control.
    reach: async (page, base) => {
      await startCreation(page, base, 'Walk edit cream');
      await page.getByRole('button', { name: 'Add ingredient', exact: true }).click();
      await page.locator('button', { hasText: /^Heavy cream, 36% fat/ }).first().click();
      await page.getByLabel(/grams/).first().fill('500');
      await page.getByRole('button', { name: 'Save', exact: true }).click();
      await page.waitForFunction(() => !location.pathname.endsWith('/notebook/new'), null, { timeout: 15000 });
      await page.getByRole('button', { name: 'Edit', exact: true }).click();
      await page.waitForURL('**/edit', { timeout: 10000 });
    },
  },
];

// A page on build A, the pen open and a line typed in its first text field and given time to be written.
async function setupPen(browser, base, entry) {
  const { context, page } = await openControlled(browser, base);
  await context.addInitScript(installTiming);
  await page.evaluate(installTiming);
  await entry.reach(page, base);
  const field = page.locator(entry.field);
  await field.waitFor({ state: 'visible', timeout: 10000 });
  await field.click();
  await page.keyboard.type(PEN_LINE);
  await page.waitForTimeout(600);
  const stored = (await readDrafts(page)).filter((r) => r.kind === entry.kind);
  if (!stored.some((r) => r.payload.includes(PEN_LINE))) throw new Error(`the ${entry.label} pen's line was not in the drafts store after 600 ms`);
  return { context, page, entry };
}

// Waits for Update, types one more word and presses Update straight after (a box measured beforehand,
// one mouse click). Sets a marker a reload clears.
async function typeAndPress(page, entry) {
  await nudge(page);
  await waitForUpdate(page, 15000);
  const box = await page.locator('.shell__tools > button.sc-barbtn').boundingBox();
  await page.evaluate(() => {
    window.__walkOld = true;
  });
  const field = page.locator(entry.field);
  if (!(await field.evaluate((el) => el === document.activeElement))) await field.focus();
  await page.keyboard.type(PEN_WORD);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

// After a reload into the target build: the pen's typing, the kept words and the kept draft's kind.
// Returns the failing details, an empty list when every check held.
async function afterReload(page, entry) {
  const bad = [];
  try {
    await page.waitForFunction(({ sel, line }) => (document.querySelector(sel)?.value ?? '').includes(line), { sel: entry.field, line: PEN_LINE }, { timeout: 10000 });
  } catch {
    bad.push('the pen did not come back holding the line');
  }
  const value = await page.evaluate((sel) => document.querySelector(sel)?.value ?? '', entry.field);
  if (!value.includes(PEN_LINE) || !value.endsWith(PEN_WORD.trim())) bad.push(`the field ended ${JSON.stringify(value.slice(-30))}, not with the line and the word`);
  const kept = await page
    .waitForFunction((words) => document.body.innerText.includes(words), KEPT_WORDS, { timeout: 8000 })
    .then(() => true)
    .catch(() => false);
  if (!kept) bad.push(`"${KEPT_WORDS}" was not shown`);
  if (await hasUpdate(page)) bad.push('Update was still in the bar');
  const records = await readDrafts(page);
  const record = records.filter((r) => r.kind === entry.kind).find((r) => r.payload.includes(PEN_WORD.trim()));
  if (!record) bad.push(`no ${entry.kind} draft in the store held the word (kinds there: ${JSON.stringify(records.map((r) => r.kind))})`);
  else if (entry.opener && record.amendOpener !== entry.opener) bad.push(`amendOpener was ${record.amendOpener}, not ${entry.opener}`);
  return bad;
}

// Waits until a page that carried window.__walkOld has reloaded and `predicate(arg)` holds in the new one.
const reloadedWhere = async (page, predicate, arg, timeout = 20000) => {
  await page.waitForFunction(({ fn, value }) => !window.__walkOld && new Function('v', `return (${fn})(v)`)(value), { fn: predicate.toString(), value: arg }, { timeout });
  await page.waitForSelector('.shell', { timeout: 20000 });
};
const isBuildB = (name) => document.querySelector(`meta[name="${name}"]`)?.content === 'B';

const gapMs = async (page) => {
  const times = await page.evaluate(() => [sessionStorage.getItem('walk-input'), sessionStorage.getItem('walk-click')]);
  return times[0] && times[1] ? Math.round(Number(times[1]) - Number(times[0])) : null;
};

// WebKit, two builds on one port: A is installed in every context first, then the server serves the
// target and each context finds it.
async function twoBuilds(label, distTarget, body) {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  let server = await startServer(`${label}-pa`, DIST, port);
  const browser = await webkit.launch();
  try {
    await body({
      browser,
      base,
      swap: async () => {
        await server.stop();
        server = await startServer(`${label}-pb`, distTarget, port);
      },
    });
  } catch (error) {
    fail(`pens pass ${label} threw: ${error.message}`);
  } finally {
    await browser.close().catch(() => {});
    if (server) await server.stop().catch((error) => fail(error.message));
  }
}

async function pensWalk(distB) {
  await twoBuilds('pens', distB, async ({ browser, base, swap }) => {
    const ready = [];
    for (const entry of PENS) {
      try {
        ready.push(await setupPen(browser, base, entry));
      } catch (error) {
        fail(`pen ${entry.label} could not be set up: ${error.message}`);
      }
    }
    await swap();
    for (const { context, page, entry } of ready) {
      try {
        await typeAndPress(page, entry);
        await reloadedWhere(page, isBuildB, BUILD_B_MARK);
        const ms = await gapMs(page);
        console.log(`TIME pen ${entry.label} ${ms} ms from the last keystroke to Update`);
        const bad = await afterReload(page, entry);
        if (ms === null) bad.push('the gap from the last keystroke to Update could not be read');
        else if (ms >= DEBOUNCE_MS) bad.push(`Update was pressed ${ms} ms after the last keystroke, 250 or more: the debounce would already have written the word`);
        if (bad.length === 0) pass(`pen ${entry.label} keeps typing across Update`);
        else for (const what of bad) fail(`pen ${entry.label} ${what}`);
      } catch (error) {
        fail(`pen ${entry.label} threw: ${error.message}`);
      } finally {
        await context.close().catch(() => {});
      }
    }
  });
}

// The record pen with the drafts store's writes made to fail in the page: the press reloads nothing and
// changes nothing, and with writes restored the second press reloads into build B with the typing kept.
async function refusedWalk(distB) {
  const entry = PENS.find((p) => p.label === 'record');
  await twoBuilds('refused', distB, async ({ browser, base, swap }) => {
    const { context, page } = await setupPen(browser, base, entry);
    await swap();
    await nudge(page);
    await waitForUpdate(page, 15000);
    await page.evaluate(() => {
      const original = IDBObjectStore.prototype.put;
      window.__walkPut = original;
      IDBObjectStore.prototype.put = function (...args) {
        if (this.name === 'drafts') throw new DOMException('the walk refuses this write', 'DataError');
        return original.apply(this, args);
      };
    });
    await typeAndPress(page, entry);
    await page.waitForTimeout(3000);
    const state = await page.evaluate((sel) => {
      const update = document.querySelector('.shell__tools > button.sc-barbtn');
      return { kept: window.__walkOld === true, value: document.querySelector(sel)?.value ?? null, update: Boolean(update), busy: update?.getAttribute('aria-busy') === 'true' };
    }, entry.field);
    const stored = (await readDrafts(page)).filter((r) => r.kind === entry.kind);
    const word = PEN_WORD.trim();
    const held = state.kept && (state.value ?? '').includes(PEN_LINE) && (state.value ?? '').endsWith(word) && state.update && !state.busy;
    const refused = stored.length > 0 && stored.every((r) => !r.payload.includes(word));
    check(held && refused, 'pen record refused write keeps the page', `${JSON.stringify(state)}, store holds the word: ${!refused}`);
    await page.evaluate(() => {
      IDBObjectStore.prototype.put = window.__walkPut;
    });
    await page.click('.shell__tools > button.sc-barbtn');
    await reloadedWhere(page, isBuildB, BUILD_B_MARK);
    const bad = await afterReload(page, entry);
    if (bad.length === 0) pass('pen record refused write keeps the page and retries');
    else for (const what of bad) fail(`pen record refused write retry ${what}`);
    await context.close().catch(() => {});
  });
}

// A genuine rebuild: a copy of app/ (no node_modules) with one line added to src/main.jsx, so the entry
// script's hashed name changes, built to its own folder. The checkout's app/ is never edited.
function buildRebuilt() {
  const copy = path.join(SCRATCH, 'app-12g');
  const out = path.join(SCRATCH, 'dist-12g');
  rmSync(copy, { recursive: true, force: true });
  rmSync(out, { recursive: true, force: true });
  cpSync(APP, copy, { recursive: true, filter: (src) => !['node_modules', 'dist', '.vite'].includes(path.basename(src)) });
  symlinkSync(path.join(APP, 'node_modules'), path.join(copy, 'node_modules'));
  const mainPath = path.join(copy, 'src', 'main.jsx');
  writeFileSync(mainPath, `${readFileSync(mainPath, 'utf8')}\nglobalThis.__walkRebuilt = 'pens-12g';\n`);
  const built = spawnSync(process.execPath, [path.join(copy, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--outDir', out, '--emptyOutDir'], { cwd: copy, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (built.status !== 0) throw new Error(`the rebuilt copy did not build: ${(built.stderr || built.stdout).split('\n').slice(-8).join(' | ')}`);
  return out;
}

const entryScriptOf = (page) => page.evaluate(() => new URL(document.querySelector('script[type="module"][src*="/assets/"]').src).pathname);

async function rebuiltWalk() {
  const distG = buildRebuilt();
  const wanted = readFileSync(path.join(distG, 'index.html'), 'utf8').match(/<script[^>]*type="module"[^>]*src="([^"]+)"/)?.[1];
  const entry = PENS.find((p) => p.label === 'record');
  await twoBuilds('rebuilt', distG, async ({ browser, base, swap }) => {
    const { context, page } = await setupPen(browser, base, entry);
    const oldEntry = await entryScriptOf(page);
    await swap();
    await typeAndPress(page, entry);
    await reloadedWhere(page, (name) => document.querySelector('script[type="module"][src*="/assets/"]')?.getAttribute('src') === name, wanted);
    const now = await entryScriptOf(page);
    const bad = await afterReload(page, entry);
    check(bad.length === 0 && now === wanted && now !== oldEntry, 'pen record keeps typing across a rebuilt Update', `${bad.join('; ')} entry script now ${now}, wanted ${wanted}, was ${oldEntry}`);
    const cached = await page.evaluate(async () => {
      const urls = [];
      for (const name of await caches.keys()) for (const request of await (await caches.open(name)).keys()) urls.push(new URL(request.url).pathname);
      return urls;
    });
    check(cached.length > 0 && !cached.includes(oldEntry) && cached.includes(now), 'rebuilt build removes the old entry script', `old ${oldEntry} still cached: ${cached.includes(oldEntry)}, ${cached.length} cached files`);
    await context.close().catch(() => {});
  });
}

const UPDATE_MODE = process.argv.includes('--update');
const PENS_MODE = process.argv.some((a) => a === '--pens' || a.startsWith('--pens='));
const isScript = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isScript) {
  try {
    if (PENS_MODE) {
      const distB = makeBuildB('pens');
      // --pens=<name> runs one of the three passes while a gap is being closed; --pens runs all three.
      const only = process.argv.find((a) => a.startsWith('--pens='))?.slice('--pens='.length);
      if (!only || only === 'pens') await pensWalk(distB);
      if (!only || only === 'refused') await refusedWalk(distB);
      if (!only || only === 'rebuilt') await rebuiltWalk();
    } else if (UPDATE_MODE) {
      const distB = makeBuildB('walk');
      await updateEngine('webkit', webkit, {}, distB);
      await updateEngine('chrome', chromium, { channel: 'chrome' }, distB);
    } else {
      await walkEngine('webkit', webkit, {});
      await walkEngine('chrome', chromium, { channel: 'chrome' });
    }
  } catch (error) {
    fail(`walk threw: ${error.message}`);
  }

  if (failures === 0) {
    console.log(`WALK PASS ${passes} checks`);
    process.exit(0);
  }
  console.log(`WALK FAIL ${failures} lines`);
  process.exit(1);
}
