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
// closing every tab starts B with no press at all. Only --update runs when asked; the offline walk runs
// otherwise. Its lines, each followed by the engine in brackets:
//   PASS update offered, PASS update ready announced, PASS update reloads into build B,
//   PASS offer gone after the reload, PASS other tab not reloaded,
//   PASS other tab takes the build on its own press, PASS closing every tab starts build B.
//
// This file also exports what plan 15-12's --pens mode and 15-offer-conform.mjs share: the scratch
// site and its wrangler server (startServer, freePort), build B (makeBuildB), a page on build A under
// its worker (openControlled), the visibility check (nudge) and the wait for Update (waitForUpdate).
// Importing it runs nothing; only running it as the script does.
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from '../../../app/node_modules/playwright-core/index.mjs';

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

const accepts = (port) =>
  new Promise((resolve) => {
    const socket = net.connect({ host: '127.0.0.1', port });
    const done = (answered) => {
      socket.destroy();
      resolve(answered);
    };
    socket.setTimeout(2000, () => done(false));
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
  });

// A scratch site: copies of the committed config and Worker beside a symlink to the build, so the
// config's relative paths resolve and nothing is written into app/.
const running = new Set();
export async function startServer(label, dist, port) {
  const site = path.join(SCRATCH, `walk-site-${label}`);
  rmSync(site, { recursive: true, force: true });
  mkdirSync(path.join(site, 'worker'), { recursive: true });
  cpSync(path.join(APP, 'wrangler.jsonc'), path.join(site, 'wrangler.jsonc'));
  cpSync(path.join(APP, 'worker', 'index.js'), path.join(site, 'worker', 'index.js'));
  symlinkSync(dist, path.join(site, 'dist'));

  const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
  for (const key of Object.keys(env)) if (key.startsWith('CLOUDFLARE_')) delete env[key];
  const child = spawn(WRANGLER, ['dev', '--config', path.join(site, 'wrangler.jsonc'), '--ip', '127.0.0.1', '--port', String(port)], {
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
      while (Date.now() < deadline && (await accepts(port))) await sleep(300);
      if (await accepts(port)) throw new Error(`wrangler dev still answers on port ${port} after stop`);
    },
    kill: () => signal('SIGKILL'),
  };
  running.add(server);
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline && !exited) {
    if (await accepts(port)) {
      // Give the worker a moment to answer, not only the socket to open.
      try {
        const res = await fetch(`http://127.0.0.1:${port}/`, { headers: { accept: 'text/html' } });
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
    const fill = (route) => route.replace(/:([A-Za-z]+)/g, (_, name) => encodeURIComponent(params[name]));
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

const UPDATE_MODE = process.argv.includes('--update');
const isScript = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isScript) {
  try {
    if (UPDATE_MODE) {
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
