// Browser probe for the Mark's List bug row bug-copy-end-not-said-on-policy-page (audit 2026-12-14, claim 3).
//
// Purpose: while Getting your copy runs and the maker is on /privacy, the Shell's polite region must say how
// the copy ended (Ready, Couldn't finish, Sign in again, No connection), and Back to the panel must not say it
// a second time. On the build before the fix the region keeps reading "Getting your copy." on /privacy.
//
// Usage, from the repo root, with a scratch build made with the build switch on (the default build holds no
// first copy at all):
//   SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir <scratch> --emptyOutDir
//   PROBE_DIST=<scratch> node .planning/quick/261214-dy3-bug-copy-end-not-said-on-policy-page-while-getting-your-copy/261214-dy3-copy-end-on-policy.mjs
//
// The probe serves the built files itself on 127.0.0.1 (a system-chosen port) and answers /api/copy itself,
// holding the first request until the probe releases it. It does not use vite preview (one Vite server per
// workspace), and it answers a real 302 for the Sign in again ending, which a Playwright route cannot do in
// WebKit. It never builds into app/dist and refuses to serve it.
//
// Engines: Playwright WebKit and the installed Google Chrome. Each ending gets a fresh context (a device with
// no copy), 1366 by 1024, service workers blocked, so Ready waits its 10 s and then reads the plain "Ready.".
//
// Output: per ending and engine, three cases, each as `READ <case> (<engine>) <json>` then `PASS ...` or
// `FAIL ...`: `working said` (the region reads "Getting your copy." on /privacy while the copy is held),
// `end said` (after the end, still on /privacy, the region reads the ending's line) and `said once` (after
// Back, the region saw no change and still reads the ending's line). The last line is `PROBE PASS <n> checks`
// or `PROBE FAIL <m> lines`; the exit code is 1 on any failure. 4 endings, 3 cases, 2 engines: 24 checks.
//
// No reading here is from a device (iPad or iPhone), and no screen reader was run.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { webkit, chromium } from '../../../app/node_modules/playwright-core/index.mjs';
import { SEED_RECORDS } from '../../../app/worker/seed.generated.js';
import { DATA_VERSION } from '../../../app/src/domain/dataVersion.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_DIST = path.resolve(HERE, '..', '..', '..', 'app', 'dist');

const REGION = '.shell > p.visually-hidden[role="status"]';
const WORKING_LINE = 'Getting your copy.';
const ENDINGS = [
  { name: 'ready', title: 'Ready', line: 'Ready.', budget: 15000 },
  { name: 'stopped', title: "Couldn't finish", line: "Couldn't finish.", budget: 5000 },
  { name: 'signedOut', title: 'Sign in again', line: 'Sign in again.', budget: 5000 },
  { name: 'noConnection', title: 'No connection', line: 'No connection.', budget: 5000 },
];

let failures = 0;
let passes = 0;
const out = (text) => process.stdout.write(`${text}\n`);
function report(name, engine, ok, reading, reason) {
  out(`READ ${name} (${engine}) ${JSON.stringify(reading)}`);
  if (ok) {
    passes += 1;
    out(`PASS ${name} (${engine})`);
  } else {
    failures += 1;
    out(`FAIL ${name} (${engine}) ${reason}`);
  }
}

// ---- the dist to serve --------------------------------------------------------------------------------

const distArg = process.env.PROBE_DIST;
if (!distArg || path.resolve(distArg) === APP_DIST || !fs.existsSync(path.join(path.resolve(distArg), 'index.html'))) {
  out('FAIL probe needs PROBE_DIST, a scratch build with index.html, not app/dist');
  process.exit(1);
}
const DIST = fs.realpathSync(path.resolve(distArg));

// ---- the stored copy, numbered as the Worker's first write of it numbers it ---------------------------

const STORED = SEED_RECORDS.map((record, index) => ({ tbl: record.tbl, id: record.id, rev: 1, seq: index + 1, body: record.body }));

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

// The scenario the next /api/copy request meets: an ending and a hold the probe releases.
let scenario = null;
function newScenario(ending) {
  let release = () => {};
  const hold = new Promise((resolve) => {
    release = resolve;
  });
  scenario = { ending, hold, release };
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function handle(req, res) {
  let pathname;
  let query;
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    pathname = decodeURIComponent(url.pathname);
    query = url.searchParams;
  } catch {
    res.writeHead(400);
    res.end();
    return;
  }

  if (pathname === '/api' || pathname.startsWith('/api/')) {
    if (pathname !== '/api/copy' || scenario === null) {
      sendJson(res, 404, { error: 'notfound' });
      return;
    }
    const { ending, hold } = scenario;
    await hold;
    if (ending === 'noConnection') {
      req.socket.destroy();
      return;
    }
    if (ending === 'stopped') {
      sendJson(res, 500, { error: 'failed' });
      return;
    }
    if (ending === 'signedOut') {
      res.writeHead(302, { Location: '/cdn-cgi/access/login', 'Cache-Control': 'no-store' });
      res.end();
      return;
    }
    const after = Number(query.get('after') ?? '0');
    const limit = Math.min(Number(query.get('limit') ?? '100'), 200);
    const rest = STORED.filter((record) => record.seq > after);
    const records = rest.slice(0, limit);
    sendJson(res, 200, {
      dataVersion: DATA_VERSION,
      total: STORED.length,
      records,
      cursor: records.length > 0 ? records[records.length - 1].seq : after,
      next: rest.length > records.length,
    });
    return;
  }

  const wanted = path.resolve(DIST, `.${pathname}`);
  let file = path.join(DIST, 'index.html');
  if (wanted.startsWith(`${DIST}${path.sep}`) && fs.existsSync(wanted) && fs.statSync(wanted).isFile()) file = wanted;
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}

// ---- the probe ----------------------------------------------------------------------------------------

const regionText = (page) => page.locator(REGION).textContent();
const pathOf = (page) => new URL(page.url()).pathname;

async function runEnding(browser, engine, base, ending) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 1024 }, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    newScenario(ending.name);
    await page.goto(`${base}/`);
    await page.getByRole('heading', { level: 1, name: 'Getting your copy' }).waitFor({ timeout: 15000 });
    await page.getByRole('link', { name: 'Privacy and network policy' }).click();
    await page.getByRole('link', { name: 'Back' }).waitFor({ timeout: 10000 });
    await page.waitForURL('**/privacy', { timeout: 10000 });

    const working = await regionText(page);
    report(`working said ${ending.name}`, engine, working === WORKING_LINE, { path: pathOf(page), region: working }, `region reads ${JSON.stringify(working)}`);

    scenario.release();
    const started = Date.now();
    let said = await regionText(page);
    while (said === WORKING_LINE && Date.now() - started < ending.budget) {
      // eslint-disable-next-line no-await-in-loop
      await page.waitForTimeout(50);
      // eslint-disable-next-line no-await-in-loop
      said = await regionText(page);
    }
    const stillOnPolicy = pathOf(page) === '/privacy';
    report(
      `end said ${ending.name}`,
      engine,
      stillOnPolicy && said === ending.line,
      { path: pathOf(page), region: said },
      `on ${pathOf(page)}, region reads ${JSON.stringify(said)}, wanted ${JSON.stringify(ending.line)}`,
    );

    await page.evaluate((selector) => {
      window.__regionRecords = 0;
      new MutationObserver((records) => {
        window.__regionRecords += records.length;
      }).observe(document.querySelector(selector), { childList: true, subtree: true, characterData: true });
    }, REGION);
    await page.getByRole('link', { name: 'Back' }).click();
    await page.getByRole('heading', { level: 1, name: ending.title }).waitFor({ timeout: 10000 });
    await page.waitForTimeout(300);
    const records = await page.evaluate(() => window.__regionRecords);
    const after = await regionText(page);
    report(
      `said once ${ending.name}`,
      engine,
      records === 0 && after === ending.line,
      { path: pathOf(page), region: after, records },
      `${records} change records, region reads ${JSON.stringify(after)}, wanted ${JSON.stringify(ending.line)}`,
    );
  } finally {
    scenario?.release();
    await context.close();
  }
}

const server = http.createServer((req, res) => {
  handle(req, res).catch(() => {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

try {
  const engines = [
    ['webkit', () => webkit.launch()],
    ['chrome', () => chromium.launch({ channel: 'chrome' })],
  ];
  for (const [engine, launch] of engines) {
    let browser;
    try {
      // eslint-disable-next-line no-await-in-loop
      browser = await launch();
      out(`ENGINE ${engine} ${browser.version()}`);
    } catch (error) {
      failures += 1;
      out(`FAIL launch (${engine}) ${error.message.split('\n')[0]}`);
      continue;
    }
    for (const ending of ENDINGS) {
      try {
        // eslint-disable-next-line no-await-in-loop
        await runEnding(browser, engine, base, ending);
      } catch (error) {
        failures += 1;
        out(`FAIL threw ${ending.name} (${engine}) ${error.message.split('\n')[0]}`);
      }
    }
    // eslint-disable-next-line no-await-in-loop
    await browser.close();
  }
} finally {
  server.closeAllConnections?.();
  await new Promise((resolve) => server.close(resolve));
}

out(failures === 0 ? `PROBE PASS ${passes} checks` : `PROBE FAIL ${failures} lines`);
process.exitCode = failures === 0 ? 0 : 1;
