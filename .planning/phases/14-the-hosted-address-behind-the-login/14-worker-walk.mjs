// 14-03: replays the Worker's routing table against `wrangler dev` serving a scratch build (HOST-03,
// POLICY-02). The committed app/wrangler.jsonc and app/worker/index.js are copied into a scratch site
// folder beside a symlink to the build, so the config's relative paths resolve and nothing is written
// into app/. No Cloudflare credential is used: every CLOUDFLARE_ variable is removed from the child.
//
// Usage from the repo root:
//   PROBE_DIST=<scratch build> WRANGLER=<path to a wrangler 4.169.0 binary> \
//     node .planning/phases/14-the-hosted-address-behind-the-login/14-worker-walk.mjs
//
// Output lines: PASS <label> <status>; FAIL <label> expected ... got ...; the last line is
// WALK PASS <n> requests, else WALK FAIL <m> lines. Exit 0 or 1 to match.
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// .planning/phases/14-.../ -> phases/ -> .planning/ -> repo root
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
// path.resolve drops the doubled slash a TMPDIR with a trailing slash leaves in the build path.
const DIST = path.resolve(process.env.PROBE_DIST);
const WRANGLER = path.resolve(process.env.WRANGLER);
if (DIST === path.join(APP, 'dist')) {
  console.log('FAIL PROBE_DIST is app/dist: build to a scratch --outDir instead');
  process.exit(1);
}
if (!existsSync(path.join(DIST, 'index.html'))) {
  console.log(`FAIL ${DIST} has no index.html`);
  process.exit(1);
}
if (!existsSync(WRANGLER)) {
  console.log(`FAIL wrangler not found at ${WRANGLER}`);
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const freePort = () =>
  new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

const request = (port, { method = 'GET', target, headers = {} }) =>
  new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method, path: target, headers }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.setTimeout(10000, () => req.destroy(new Error(`timeout on ${method} ${target}`)));
    req.on('error', reject);
    req.end();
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

// The real hashed script the build's index.html names.
const indexHtml = readFileSync(path.join(DIST, 'index.html'), 'utf8');
const scriptMatch = indexHtml.match(/src="(\/assets\/[^"]+\.js)"/);
if (!scriptMatch) {
  console.log('FAIL no hashed script found in the build\'s index.html');
  process.exit(1);
}
const SCRIPT = scriptMatch[1];

const PAGE = { accept: 'text/html' };
const NAV = { accept: 'text/html', 'sec-fetch-mode': 'navigate' };
const isHtml = (r) => (r.headers['content-type'] ?? '').startsWith('text/html');
const hasRoot = (r) => r.body.includes('id="root"');

// [label, request, (response) => problem string or ''], with the expected status in each check.
const status = (want) => (r) => (r.status === want ? '' : `expected ${want} got ${r.status}`);
const TABLE = [
  ['GET / page', { target: '/', headers: PAGE }, (r) => {
    if (r.status !== 200) return `expected 200 got ${r.status}`;
    if (!isHtml(r)) return `expected text/html got ${r.headers['content-type']}`;
    if (!(r.headers['cache-control'] ?? '').includes('no-transform')) return `no no-transform in ${r.headers['cache-control']}`;
    return hasRoot(r) ? '' : 'body has no id="root"';
  }],
  ['GET /notebook/a/b page', { target: '/notebook/a/b', headers: PAGE }, (r) => (r.status === 200 && isHtml(r) ? '' : `expected 200 html got ${r.status} ${r.headers['content-type']}`)],
  ['GET /privacy page', { target: '/privacy', headers: PAGE }, (r) => (r.status === 200 && isHtml(r) ? '' : `expected 200 html got ${r.status} ${r.headers['content-type']}`)],
  ['HEAD /notebook/a/b page', { method: 'HEAD', target: '/notebook/a/b', headers: PAGE }, status(200)],
  ['GET /notebook/a/b plain', { target: '/notebook/a/b' }, status(404)],
  ['POST /notebook/a/b page', { method: 'POST', target: '/notebook/a/b', headers: PAGE }, status(404)],
  ['GET /assets/index-NOPE.js plain', { target: '/assets/index-NOPE.js' }, status(404)],
  ['GET /assets/index-NOPE.js navigation', { target: '/assets/index-NOPE.js', headers: NAV }, (r) => (r.status !== 404 ? `expected 404 got ${r.status}` : hasRoot(r) ? 'body is the app page' : '')],
  ['GET /nope.png page', { target: '/nope.png', headers: PAGE }, status(404)],
  ['GET /fonts/nope.woff2', { target: '/fonts/nope.woff2' }, status(404)],
  [`GET ${SCRIPT}`, { target: SCRIPT }, (r) => {
    if (r.status !== 200) return `expected 200 got ${r.status}`;
    if (!(r.headers['content-type'] ?? '').includes('javascript')) return `expected javascript got ${r.headers['content-type']}`;
    return (r.headers['cache-control'] ?? '').includes('no-transform') ? 'script carries no-transform' : '';
  }],
  ['GET /notebook/olive-oil-ice-cream/imported.v1 navigation', { target: '/notebook/olive-oil-ice-cream/imported.v1', headers: NAV }, (r) => {
    if (r.status !== 200) return `expected 200 got ${r.status}`;
    if (!isHtml(r)) return `expected text/html got ${r.headers['content-type']}`;
    return hasRoot(r) ? '' : 'body has no id="root"';
  }],
  ['GET /privacy/ page', { target: '/privacy/', headers: PAGE }, (r) => (r.status === 200 && isHtml(r) ? '' : `expected 200 html got ${r.status} ${r.headers['content-type']}`)],
  ['GET /assets/gone navigation', { target: '/assets/gone', headers: NAV }, (r) => (r.status !== 404 ? `expected 404 got ${r.status}` : hasRoot(r) ? 'body is the app page' : '')],
  ['GET /assets/index-NOPE.js/ navigation', { target: '/assets/index-NOPE.js/', headers: NAV }, (r) => (r.status !== 404 ? `expected 404 got ${r.status}` : hasRoot(r) ? 'body is the app page' : '')],
  ['GET /assets/gone%2Ejs navigation', { target: '/assets/gone%2Ejs', headers: NAV }, (r) => (r.status !== 404 ? `expected 404 got ${r.status}` : hasRoot(r) ? 'body is the app page' : '')],
  ['GET /fonts/gone navigation', { target: '/fonts/gone', headers: NAV }, status(404)],
  ['GET /nope.png/ page', { target: '/nope.png/', headers: PAGE }, status(404)],
];

// The scratch site: copies of the committed config and Worker, and a link to the build.
const SITE = path.resolve(os.tmpdir(), 'sprinkles-14', 'walk-site');
rmSync(SITE, { recursive: true, force: true });
mkdirSync(path.join(SITE, 'worker'), { recursive: true });
cpSync(path.join(APP, 'wrangler.jsonc'), path.join(SITE, 'wrangler.jsonc'));
cpSync(path.join(APP, 'worker', 'index.js'), path.join(SITE, 'worker', 'index.js'));
symlinkSync(DIST, path.join(SITE, 'dist'));

const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
for (const key of Object.keys(env)) if (key.startsWith('CLOUDFLARE_')) delete env[key];

let failures = 0;
const fail = (line) => {
  failures += 1;
  console.log(line);
};

const port = await freePort();
const child = spawn(WRANGLER, ['dev', '--config', path.join(SITE, 'wrangler.jsonc'), '--ip', '127.0.0.1', '--port', String(port)], {
  cwd: SITE,
  env,
  stdio: ['ignore', 'pipe', 'pipe'],
  detached: true,
});
let childLog = '';
child.stdout.on('data', (d) => (childLog += d));
child.stderr.on('data', (d) => (childLog += d));
let exited = false;
const exitPromise = new Promise((resolve) => {
  child.once('exit', () => {
    exited = true;
    resolve();
  });
});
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

try {
  let up = false;
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline && !exited) {
    try {
      await request(port, { target: '/', headers: PAGE });
      up = true;
      break;
    } catch {
      await sleep(500);
    }
  }
  if (!up) {
    fail(`FAIL wrangler dev did not answer on port ${port} within 60 s`);
    console.log(childLog.split('\n').slice(-15).join('\n'));
  } else {
    for (const [label, req, check] of TABLE) {
      try {
        const res = await request(port, req);
        const problem = check(res);
        if (problem) fail(`FAIL ${label} ${problem}`);
        else console.log(`PASS ${label} ${res.status}`);
      } catch (error) {
        fail(`FAIL ${label} request threw: ${error.message}`);
      }
    }
  }
} catch (error) {
  fail(`FAIL walk threw: ${error.message}`);
} finally {
  signal('SIGTERM');
  const first = await Promise.race([exitPromise.then(() => true), sleep(5000).then(() => false)]);
  if (!first) {
    signal('SIGKILL');
    await Promise.race([exitPromise, sleep(5000)]);
  }
  // Give workerd a moment to release the port, then check that nothing still answers.
  await sleep(500);
  if (await accepts(port)) fail(`FAIL wrangler dev still answers on port ${port} after stop`);
}

if (failures === 0) {
  console.log(`WALK PASS ${TABLE.length} requests`);
  process.exit(0);
}
console.log(`WALK FAIL ${failures} lines`);
process.exit(1);
