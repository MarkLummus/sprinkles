// 15-04: the local spike walk. It walks the device steps' instrument in WebKit before Mark is handed
// them; it is not the iPad and has no Access in front.
//
// A scratch spike site is staged the way `node app/scripts/deploy-spike.mjs` stages it: the spike's
// config (app/wrangler.spike.jsonc) written as wrangler.jsonc, the Worker (app/worker/index.js), and a
// copy (not a symlink) of a build with app/spike/probe.html added as assets/probe.html. It is served by
// `wrangler dev` with no CLOUDFLARE_ variable, and opened in Playwright WebKit at 1366 by 1024:
//   - the app registers the worker, and one reload gives a controller;
//   - with that worker controlling, /assets/probe.html (which the asset service redirects to the
//     canonical /assets/probe) and /assets/probe both open the probe, never the app;
//   - the probe reads a controller, Register worker settles, Ask to keep storage, Check for update,
//     Ping (twice) and Read manifest each answer, and Copy results copies or selects the results;
//   - with the server stopped, one more Ping appends an error entry and keeps the first two.
//
// The files it stages (app/wrangler.spike.jsonc, app/spike/probe.html) were removed by plan 15-11, and this
// file is kept as the record of the spike's local walk; without them it prints NOTE and exits 0.
//
// Usage from the repo root:
//   PROBE_DIST=<scratch build> WRANGLER=<path to a wrangler binary> \
//     node .planning/phases/15-sprinkles-opens-with-no-connection/15-probe-walk.mjs
//
// Output lines: PASS probe <what>; FAIL probe <what>; the last line is PROBE PASS <n> checks, else
// PROBE FAIL <m> lines. Exit 0 or 1 to match.
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const APP = path.join(REPO_ROOT, 'app');

// The spike's files are gone once plan 15-11 has run; say so before staging or importing anything.
if (!existsSync(path.join(APP, 'wrangler.spike.jsonc')) || !existsSync(path.join(APP, 'spike', 'probe.html'))) {
  console.log('NOTE spike files removed in plan 15-11');
  process.exit(0);
}

const { webkit } = await import('../../../app/node_modules/playwright-core/index.mjs');
const { SPIKE_SITE } = await import('../../../app/scripts/deploy-spike.mjs');

if (!process.env.PROBE_DIST) {
  console.log('FAIL probe PROBE_DIST is not set: point it at a scratch build, never app/dist');
  process.exit(1);
}
if (!process.env.WRANGLER) {
  console.log('FAIL probe WRANGLER is not set: point it at a wrangler binary');
  process.exit(1);
}
const DIST = path.resolve(process.env.PROBE_DIST);
const WRANGLER = path.resolve(process.env.WRANGLER);
if (DIST === path.join(APP, 'dist')) {
  console.log('FAIL probe PROBE_DIST is app/dist: build to a scratch --outDir instead');
  process.exit(1);
}
for (const file of ['index.html', 'sw.js']) {
  if (!existsSync(path.join(DIST, file))) {
    console.log(`FAIL probe ${DIST} has no ${file}`);
    process.exit(1);
  }
}
if (!existsSync(WRANGLER)) {
  console.log(`FAIL probe wrangler not found at ${WRANGLER}`);
  process.exit(1);
}

const SCRATCH = path.resolve(os.tmpdir(), 'sprinkles-15');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const within = (ms, promise, what) =>
  Promise.race([promise, sleep(ms).then(() => Promise.reject(new Error(`${what} did not finish within ${ms / 1000} s`)))]);

let passes = 0;
let failures = 0;
const pass = (line) => {
  passes += 1;
  console.log(`PASS probe ${line}`);
};
const fail = (line) => {
  failures += 1;
  console.log(`FAIL probe ${line}`);
};
const check = (ok, label, detail = '') => (ok ? pass(label) : fail(`${label} ${detail}`.trim()));

const freePort = () =>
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

// The spike site as deploy-spike stages it: the config under the name wrangler reads, the Worker,
// and a real copy of the build with each extraDist file added.
function stageSpikeSite() {
  const site = path.join(SCRATCH, 'probe-site');
  rmSync(site, { recursive: true, force: true });
  mkdirSync(path.join(site, 'worker'), { recursive: true });
  cpSync(path.join(APP, SPIKE_SITE.configFile), path.join(site, 'wrangler.jsonc'));
  cpSync(path.join(APP, 'worker', 'index.js'), path.join(site, 'worker', 'index.js'));
  cpSync(DIST, path.join(site, 'dist'), { recursive: true });
  for (const { from, to } of SPIKE_SITE.extraDist) {
    const target = path.join(site, 'dist', to);
    mkdirSync(path.dirname(target), { recursive: true });
    cpSync(path.join(REPO_ROOT, from), target);
  }
  return site;
}

const running = new Set();
async function startServer(site, port) {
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

// The probe's results as the page shows them; null while the box does not yet hold JSON.
const readResults = (page) =>
  page.evaluate(() => {
    try {
      return JSON.parse(document.getElementById('out').textContent);
    } catch {
      return null;
    }
  });

// Press a button and wait until the results satisfy `done`; returns the results.
async function press(page, id, done, what) {
  await page.click(`#${id}`);
  const deadline = Date.now() + 40000;
  let last = null;
  while (Date.now() < deadline) {
    last = await readResults(page);
    if (last && done(last)) return last;
    await page.waitForTimeout(150);
  }
  throw new Error(`${what}: the results never showed the answer (${JSON.stringify(last)?.slice(0, 200)})`);
}

const onProbe = (page) =>
  page.evaluate(() => ({
    pathname: location.pathname,
    title: document.title,
    shell: document.querySelector('.shell') !== null,
    hasOut: document.getElementById('out') !== null,
  }));

async function openProbe(page, base, target, label) {
  await page.goto(base + target, { waitUntil: 'load', timeout: 15000 });
  // Give a late app render (the failure this guards against) time to show itself.
  await page.waitForTimeout(1200);
  const seen = await onProbe(page);
  const ok = seen.pathname === '/assets/probe' && seen.title === 'Sprinkles spike probe' && !seen.shell && seen.hasOut;
  check(ok, label, `landed on ${seen.pathname} "${seen.title}" shell=${seen.shell}`);
  return ok;
}

async function walk() {
  const site = stageSpikeSite();
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  let server = await startServer(site, port);
  const browser = await webkit.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 1024 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    // The app registers the worker; one reload gives it control.
    await page.goto(`${base}/`, { waitUntil: 'load', timeout: 20000 });
    await page.waitForSelector('.shell', { timeout: 20000 });
    await within(30000, page.evaluate(() => navigator.serviceWorker.ready.then(() => true)), 'the worker becoming ready');
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 15000 });
    pass('the app registered the worker and one reload gave a controller');

    // The worker controls this page: the probe must open as the probe, never as the app. The first
    // address is the one Cloudflare redirects to the canonical /assets/probe, which is not an app route.
    const first = await openProbe(page, base, '/assets/probe.html', 'opens under the worker');
    await openProbe(page, base, '/assets/probe', 'opens under the worker at /assets/probe');
    if (!first) throw new Error('the probe did not open under the worker, so its buttons are not walked');
    const controlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
    check(controlled, 'the worker still controls the probe page', 'no controller on the probe page');

    // First read.
    const read = await within(15000, (async () => {
      for (let i = 0; i < 100; i += 1) {
        const r = await readResults(page);
        if (r && r.worker) return r;
        await sleep(150);
      }
      return null;
    })(), 'the probe first read');
    check(Boolean(read) && read.worker.present === true && read.worker.controller === true, 'reads a controller', JSON.stringify(read?.worker));
    check(Boolean(read) && Boolean(read.worker.registration) && read.worker.registration.active === 'activated', 'reads a registration with an active worker', JSON.stringify(read?.worker));

    // Register worker settles (not timeout).
    const registered = await press(page, 'register', (r) => r.register && r.register.outcome, 'Register worker');
    check(registered.register.outcome === 'registered' && registered.register.state !== 'timeout', 'Register worker settles', JSON.stringify(registered.register));

    // Ask to keep storage.
    const asked = await press(page, 'persist', (r) => r.persistAsk, 'Ask to keep storage');
    check(asked.persistAsk.answer === true || asked.persistAsk.answer === false, 'Ask to keep storage answers true or false', JSON.stringify(asked.persistAsk));

    // Check for update.
    const updated = await press(page, 'update', (r) => r.update, 'Check for update');
    check(updated.update.result === 'resolved', 'Check for update resolved', JSON.stringify(updated.update));

    // Ping twice: each appends, each basic with status 404 (the Worker never answers /api/ with the app).
    await press(page, 'ping', (r) => r.pings.length === 1, 'first Ping');
    const pinged = await press(page, 'ping', (r) => r.pings.length === 2, 'second Ping');
    check(pinged.pings.length === 2, 'Ping appends to its list', `${pinged.pings.length} entries`);
    check(pinged.pings.every((p) => p.type === 'basic' && p.status === 404), 'both pings are basic with status 404', JSON.stringify(pinged.pings));

    // Read manifest reaches the network through a query the precache cannot match.
    const manifest = await press(page, 'manifest', (r) => r.manifest && (r.manifest.status || r.manifest.error), 'Read manifest');
    check(manifest.manifest.status === 200 && manifest.manifest.controlled === true, 'the manifest read reaches the network with the worker controlling', JSON.stringify(manifest.manifest));

    // Copy results: the clipboard holds JSON, or the results block is selected.
    await page.click('#copy');
    await page.waitForFunction(() => document.getElementById('status').textContent !== '', null, { timeout: 5000 });
    const copied = await page.evaluate(async () => {
      const note = document.getElementById('status').textContent;
      let clip = null;
      try {
        clip = await navigator.clipboard.readText();
      } catch {
        clip = null;
      }
      return { note, clip, selection: String(window.getSelection()) };
    });
    const parses = (text) => {
      try {
        return typeof JSON.parse(text) === 'object';
      } catch {
        return false;
      }
    };
    check(
      (copied.note === 'Copied.' && (copied.clip === null || parses(copied.clip))) || (copied.note.startsWith('Could not copy') && parses(copied.selection)),
      'Copy results copies the results or selects them',
      JSON.stringify({ note: copied.note, clipParses: copied.clip === null ? 'unreadable' : parses(copied.clip), selectionParses: parses(copied.selection) }),
    );

    // Offline: nothing is serving; one more Ping appends an error entry and keeps the first two.
    await server.stop();
    server = null;
    const offline = await press(page, 'ping', (r) => r.pings.length === 3, 'offline Ping');
    check(
      offline.pings.length === 3 && Boolean(offline.pings[2].error && offline.pings[2].error.name) && offline.pings[0].status === 404 && offline.pings[1].status === 404,
      'an offline Ping appends an error entry and keeps the first two',
      JSON.stringify(offline.pings),
    );
    check(errors.length === 0, 'no page error', errors.join(' | '));
  } catch (error) {
    fail(`walk threw: ${error.message}`);
  } finally {
    await browser.close().catch(() => {});
    if (server) await server.stop().catch((error) => fail(error.message));
  }
}

try {
  await walk();
} catch (error) {
  fail(`walk threw: ${error.message}`);
}

if (failures === 0) {
  console.log(`PROBE PASS ${passes} checks`);
  process.exit(0);
}
console.log(`PROBE FAIL ${failures} lines`);
process.exit(1);
