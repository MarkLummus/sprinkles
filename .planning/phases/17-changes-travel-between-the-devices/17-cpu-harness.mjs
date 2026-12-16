// 17-05, D-14: the isolate CPU of a warm GET /api/changes page of 25 and a warm POST of 10 changes, read
// locally. It is a reading, not a gate: Cloudflare's 10 ms is not tested here, and local numbers are not
// Cloudflare's (the closed debug session .planning/debug/resolved/worker-cpu-over-10ms.md measured Cloudflare at
// about 2.1 to 2.3 times this kind of reading).
//
// It bundles the Worker as the deploy's BUNDLE step does (wrangler deploy --dry-run into a scratch folder, the
// parent's environment without any Cloudflare key, so no account and no token), starts Miniflare from
// app/node_modules with that bundle and a local D1 holding every migration, and answers the Access certificate
// address with a key made here, so the production sign-in path runs with no network. It signs a token, serves
// one GET /api/state to seed the maker and warm the isolate, and then reads the isolate's CPU request by
// request through the V8 inspector's profiler at 25 microseconds: the sum of the time deltas of every sample
// that is not idle.
//
// Usage from the repo root: node .planning/phases/17-changes-travel-between-the-devices/17-cpu-harness.mjs
// Output: detail lines, then CPU changes-get <ms>, CPU changes-post <ms> (each the median of RUNS runs) and CPU DONE.
// It writes nothing under app/ and reaches no network. Scratch: ${TMPDIR}/sprinkles-17/cpu.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const APP = path.join(ROOT, 'app');
const SCRATCH = path.join(process.env.TMPDIR ?? os.tmpdir(), 'sprinkles-17', 'cpu');
const RUNS = 5;
const TEAM = 'team.example.test';
const AUDIENCE = 'cpu-harness-audience';

const { bundleArgs, bundleEnv, stagedWorkerFiles } = await import(pathToFileURL(path.join(APP, 'scripts', 'deploy-checks.mjs')).href);
const { DATA_VERSION } = await import(pathToFileURL(path.join(APP, 'worker', 'dataVersion.js')).href);
const jose = await import(pathToFileURL(path.join(APP, 'node_modules', 'jose', 'dist', 'webapi', 'index.js')).href);
const { Miniflare, convertV4MiniflareOptions } = createRequire(path.join(APP, 'package.json'))('miniflare');

// ---- the bundle, as the deploy makes it ----

function bundleWorker() {
  fs.rmSync(SCRATCH, { recursive: true, force: true });
  const stage = path.join(SCRATCH, 'stage');
  const put = (relative, text) => {
    fs.mkdirSync(path.dirname(path.join(stage, relative)), { recursive: true });
    fs.writeFileSync(path.join(stage, relative), text);
  };
  const listed = spawnSync('git', ['-C', ROOT, 'ls-files', '--cached', '--others', '--exclude-standard', '--', 'app/worker'], { encoding: 'utf8' });
  if (listed.status !== 0) throw new Error(`git ls-files failed: ${listed.stderr}`);
  put('wrangler.jsonc', fs.readFileSync(path.join(APP, 'wrangler.jsonc'), 'utf8'));
  for (const file of stagedWorkerFiles(listed.stdout.split('\n').filter(Boolean).filter((name) => fs.existsSync(path.join(ROOT, name))))) {
    put(file, fs.readFileSync(path.join(APP, file), 'utf8'));
  }
  put('dist/index.html', '<!doctype html><title>Nothing here</title>\n');
  fs.symlinkSync(path.join(APP, 'node_modules'), path.join(stage, 'node_modules'));
  const wrangler = path.join(APP, 'node_modules', '.bin', 'wrangler');
  const made = spawnSync(wrangler, bundleArgs(stage), { cwd: stage, env: bundleEnv(process.env), encoding: 'utf8', input: '', timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
  if (made.status !== 0) throw new Error(`the dry-run bundle failed (exit ${made.status}): ${made.stdout}\n${made.stderr}`);
  return path.join(stage, 'bundle', 'index.js');
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
    server.on('error', reject);
  });
}

// ---- the sign-in the Worker checks, made locally ----

const { publicKey, privateKey } = await jose.generateKeyPair('RS256', { extractable: true });
const jwk = { ...(await jose.exportJWK(publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
const token = await new jose.SignJWT({ email: 'cpu@sprinkles.test' })
  .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
  .setIssuer(`https://${TEAM}`)
  .setAudience(AUDIENCE)
  .setIssuedAt()
  .setExpirationTime('1h')
  .sign(privateKey);
const HEADERS = { 'x-sprinkles-data-version': String(DATA_VERSION), 'cf-access-jwt-assertion': token };

// ---- the profile of one request ----

function busyMs(profile) {
  const byId = new Map(profile.nodes.map((node) => [node.id, node]));
  let busy = 0;
  profile.samples.forEach((nodeId, place) => {
    if (byId.get(nodeId).callFrame.functionName === '(idle)') return;
    busy += (profile.timeDeltas[place] ?? 0) / 1000;
  });
  return busy;
}

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

async function main() {
  const bundle = bundleWorker();
  const persist = path.join(SCRATCH, 'd1');
  fs.mkdirSync(persist, { recursive: true });
  const inspectorPort = await freePort();
  const miniflare = new Miniflare({
    ...convertV4MiniflareOptions({
      name: 'sprinkles',
      modules: true,
      scriptPath: bundle,
      // Module names are taken relative to this folder. Left to default to the working directory, a script outside it
      // (or one reached through a symlinked temporary folder) gets a name with .. in it and workerd fails to start.
      modulesRoot: path.dirname(bundle),
      compatibilityDate: '2026-11-30',
      d1Databases: { DB: 'local-db' },
      bindings: { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUDIENCE },
      outboundService: async (request) => {
        const url = new URL(request.url);
        if (url.hostname === TEAM && url.pathname === '/cdn-cgi/access/certs') {
          return new Response(JSON.stringify({ keys: [jwk] }), { headers: { 'content-type': 'application/json' } });
        }
        return new Response('blocked', { status: 599 });
      },
      inspectorPort,
    }),
    resourcePersistencePath: persist,
  });
  try {
    await miniflare.ready;
    const db = await miniflare.getD1Database('DB');
    const migrations = fs.readdirSync(path.join(APP, 'worker', 'migrations')).filter((name) => name.endsWith('.sql')).sort();
    for (const name of migrations) {
      const sql = fs.readFileSync(path.join(APP, 'worker', 'migrations', name), 'utf8').split('\n').filter((line) => !line.startsWith('--')).join('\n');
      for (const statement of sql.split(';').map((text) => text.trim()).filter(Boolean)) await db.prepare(statement).run();
    }

    const targets = await (await fetch(`http://127.0.0.1:${inspectorPort}/json/list`)).json();
    const target = targets.find((entry) => (entry.webSocketDebuggerUrl ?? '').includes('core:user:sprinkles')) ?? targets[0];
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });
    let nextId = 1;
    const pending = new Map();
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        pending.get(message.id)(message);
        pending.delete(message.id);
      }
    };
    const command = (method, params = {}) =>
      new Promise((resolve) => {
        const id = nextId++;
        pending.set(id, resolve);
        ws.send(JSON.stringify({ id, method, params }));
      });
    await command('Profiler.enable');
    await command('Profiler.setSamplingInterval', { interval: 25 });

    const request = (pathname, init = {}) => miniflare.dispatchFetch(`https://sprinkl.es${pathname}`, { ...init, headers: { ...HEADERS, ...init.headers } });
    const measure = async (pathname, init, expected) => {
      await command('Profiler.start');
      const response = await request(pathname, init);
      const text = await response.text();
      const { result } = await command('Profiler.stop');
      if (response.status !== expected) throw new Error(`${pathname}: ${response.status} ${text}`);
      return { ms: busyMs(result.profile), text };
    };
    const post = (changes) => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ changes, clears: [] }) });

    // One request warms the isolate and seeds the maker (39 records).
    const warmed = await request('/api/state');
    if (warmed.status !== 200) throw new Error(`warm-up: ${warmed.status}`);
    await warmed.text();

    // Ten versions of one recipe, made in one send, and then edited by every profiled POST.
    const recipe = { id: 'cpu-r', name: 'CPU recipe' };
    const version = (place, notes) => ({
      id: `cpu-v${place}`,
      recipeId: 'cpu-r',
      sheetCode: `C${String(place).padStart(3, '0')}`,
      parentVersionId: null,
      parentVersionLabel: null,
      createdAt: '2026-12-01',
      notes,
    });
    const created = [
      { opKey: 'cpu-create-r', tbl: 'recipes', id: recipe.id, baseRev: 0, base: null, body: JSON.stringify(recipe) },
      ...Array.from({ length: 10 }, (_, place) => ({ opKey: `cpu-create-v${place}`, tbl: 'versions', id: `cpu-v${place}`, baseRev: 0, base: null, body: JSON.stringify(version(place, 'first')) })),
    ];
    const setup = await request('/api/changes', post(created));
    if (setup.status !== 200) throw new Error(`setup send: ${setup.status} ${await setup.text()}`);
    await setup.text();

    // Warm each route once more so the statements are prepared, then read RUNS requests of each.
    await measure('/api/changes?after=0&limit=25', {}, 200);
    const gets = [];
    for (let run = 0; run < RUNS; run += 1) gets.push((await measure('/api/changes?after=0&limit=25', {}, 200)).ms);

    const posts = [];
    for (let run = 0; run < RUNS + 1; run += 1) {
      const edits = Array.from({ length: 10 }, (_, place) => ({
        opKey: `cpu-edit-${run}-${place}`,
        tbl: 'versions',
        id: `cpu-v${place}`,
        baseRev: run + 1,
        base: null,
        body: JSON.stringify(version(place, `edit ${run}`)),
      }));
      const reading = await measure('/api/changes', post(edits), 200);
      const outcomes = JSON.parse(reading.text).results.map((result) => result.outcome);
      if (outcomes.some((outcome) => outcome !== 'applied')) throw new Error(`POST run ${run}: ${outcomes.join(',')}`);
      if (run > 0) posts.push(reading.ms);
    }

    ws.close();
    console.log(`runs changes-get ${gets.map((ms) => ms.toFixed(2)).join(' ')}`);
    console.log(`runs changes-post ${posts.map((ms) => ms.toFixed(2)).join(' ')}`);
    console.log(`CPU changes-get ${median(gets).toFixed(2)} ms (median of ${RUNS}, page of 25, local isolate CPU)`);
    console.log(`CPU changes-post ${median(posts).toFixed(2)} ms (median of ${RUNS}, 10 version edits, local isolate CPU)`);
    console.log('CPU DONE');
  } finally {
    await miniflare.dispose();
  }
}

await main();
