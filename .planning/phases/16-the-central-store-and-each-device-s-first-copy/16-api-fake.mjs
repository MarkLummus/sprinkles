// Phase 16, plan 16-18: what this phase's browser tools use to talk to a central store.
//
//   routeApi(context, options)   answers /api/state and /api/copy in Playwright from the Worker's own seed
//   joinDevice(page, url)        opens a switch-on build, waits for Ready, presses Start, waits for the load
//   node 16-api-fake.mjs --selftest     PROBE_DIST=<a scratch build, never app/dist> WRANGLER=<wrangler 4.169.0>
//
// Importing this file runs nothing and needs no environment; only --selftest does, and only then does it
// load the Phase 15 walk's server (which requires PROBE_DIST and WRANGLER). The self-test proves the dev
// entry (app/worker-dev) end to end from a scratch site: a seeded first page, a refused public host, the
// data version gate with the database moved to the same number, and a lapsed sign-in; and proves routeApi
// against the written contract and the Worker's seed, in a browser.
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEED_RECORDS } from '../../../app/worker/seed.generated.js';
import { DATA_VERSION } from '../../../app/src/domain/dataVersion.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WALK = path.join(HERE, '..', '15-sprinkles-opens-with-no-connection', '15-offline-walk.mjs');
const PLAYWRIGHT = path.join(HERE, '..', '..', '..', 'app', 'node_modules', 'playwright-core', 'index.mjs');

// ---- routeApi ---------------------------------------------------------------------------------------

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 200;

// The seed as the Worker's first write of a maker's copy numbers it: seq by position from 1, rev 1
// (plan 16-08), in SEED_RECORDS order, which is the order tests/fake-central.js numbers it in.
const STORED = SEED_RECORDS.map((record, index) => ({ tbl: record.tbl, id: record.id, rev: 1, seq: index + 1, body: record.body }));

const isApiPath = (url) => url.pathname === '/api' || url.pathname.startsWith('/api/');

// Options (all optional), the pipeline's order as the Worker checks it (plan 16-07): sign-in, data
// version header, method, central data version, route.
//   dataVersion      the number the Worker holds (default the app's DATA_VERSION)
//   offline          true: every /api request is aborted, as a lost connection does
//   offlineFromPage  N: the Nth /api/copy request and every request after it is aborted
//   signedOut        true: every request answers a 302 toward the login (a manual-redirect request reads
//                    it as an opaque redirect), as a lapsed Access session does
//   tooOld           true: the central store holds dataVersion + 1, so every request at the app's number
//                    answers 426 naming it
//   updating         true: central_meta differs from the Worker's number, so a known route answers 503
//   stopOnPage       N: the Nth /api/copy request answers 500 failed
//   split            K: a copy request with after 0 answers the first K records, next true and the cursor
//                    at the K-th seq, whatever the limit asked; the next request takes the rest. A short
//                    first page with next true is one the Worker never sends; runFirstCopy bounds pages by
//                    ceil(total / limit) + 1 and checks seqs, total and repeats, never a full page
//   holdPage         N: the Nth /api/copy request waits until release() is called
// Pages are counted in /api/copy requests from the first, per call of routeApi.
// Returns release, which also holds .requests (every request made: { path, n }) and is itself .release.
export async function routeApi(context, options = {}) {
  const {
    dataVersion = DATA_VERSION,
    offline = false,
    offlineFromPage = Infinity,
    signedOut = false,
    tooOld = false,
    updating = false,
    stopOnPage = Infinity,
    split = 0,
    holdPage = Infinity,
  } = options;
  const central = tooOld ? dataVersion + 1 : dataVersion;
  let copyRequests = 0;
  let open;
  const held = new Promise((resolve) => {
    open = resolve;
  });
  const release = () => open();
  release.release = release;
  release.requests = [];

  const answer = (route, status, body, extra = {}) =>
    route.fulfill({ status, headers: { ...JSON_HEADERS, ...extra }, body: JSON.stringify(body) });

  await context.route(
    (url) => isApiPath(url),
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const isCopy = url.pathname === '/api/copy';
      const n = isCopy ? (copyRequests += 1) : copyRequests;
      release.requests.push({ path: url.pathname + url.search, n });

      if (offline || n >= offlineFromPage) return route.abort('internetdisconnected');
      if (signedOut) return route.fulfill({ status: 302, headers: { Location: '/cdn-cgi/access/login', 'Cache-Control': 'no-store' } });
      const header = request.headers()['x-sprinkles-data-version'];
      if (header === undefined || !/^[1-9][0-9]*$/.test(header)) return answer(route, 400, { error: 'dataversion' });
      if (header !== String(central)) return answer(route, 426, { error: 'update', dataVersion: central });
      if (request.method() !== 'GET') return answer(route, 405, { error: 'method' }, { Allow: 'GET' });
      if (updating) return answer(route, 503, { error: 'updating' });

      if (url.pathname === '/api/state') return answer(route, 200, { dataVersion, seq: STORED.length, total: STORED.length });
      if (!isCopy) return answer(route, 404, { error: 'notfound' });

      const afterText = url.searchParams.get('after') ?? '0';
      const limitText = url.searchParams.get('limit') ?? String(DEFAULT_LIMIT);
      if (!/^[0-9]+$/.test(afterText) || !/^[1-9][0-9]*$/.test(limitText)) return answer(route, 400, { error: 'paging' });
      if (n === holdPage) await held;
      if (n === stopOnPage) return answer(route, 500, { error: 'failed' });

      const after = Number(afterText);
      const limit = Math.min(Number(limitText), MAX_LIMIT);
      const rest = STORED.filter((record) => record.seq > after);
      const records = rest.slice(0, split > 0 && after === 0 ? Math.min(split, limit) : limit);
      return answer(route, 200, {
        dataVersion,
        total: STORED.length,
        records,
        cursor: records.length > 0 ? records[records.length - 1].seq : after,
        next: rest.length > records.length,
      });
    },
  );
  return release;
}

// ---- joinDevice -------------------------------------------------------------------------------------

// A fresh device joins: the url is opened on a switch-on build (SPRINKLES_CENTRAL=on, plan 16-10) served
// with a central store behind it (routeApi, or the dev entry), the panel's h1 reads Ready, Start is
// pressed, and the full load Start asks for is waited out, so the page that comes back is the app on the
// replaced store.
export async function joinDevice(page, url) {
  await page.goto(url);
  await page.getByRole('heading', { level: 1, name: 'Ready', exact: true }).waitFor({ timeout: 60000 });
  await Promise.all([page.waitForEvent('load', { timeout: 60000 }), page.getByRole('button', { name: 'Start', exact: true }).click()]);
}

// ---- the dev entry's self-test ----------------------------------------------------------------------

// Node's fetch drops a Host header, so a request that names another host goes through node:http.
function getWithHost(port, urlPath, host, headers = {}) {
  return new Promise((resolve, reject) => {
    const request = http.request({ host: '127.0.0.1', port, path: urlPath, method: 'GET', headers: { ...headers, Host: host } }, (response) => {
      response.resume();
      response.on('end', () => resolve(response.statusCode));
    });
    request.once('error', reject);
    request.end();
  });
}

// routeApi against the written contract and the Worker's seed, in a browser on the default build, with
// service workers blocked (context.route is reliable only then). Every read is a fetch in page.evaluate.
async function routeSelftest({ startServer, freePort, DIST }, must) {
  const { chromium } = await import(PLAYWRIGHT);
  const { API_CONTRACT } = await import('../../../app/tests/api-contract.js');
  const port = await freePort();
  const server = await startServer('18-fake', DIST, port);
  const browser = await chromium.launch({ channel: 'chrome' });
  const base = `http://127.0.0.1:${port}`;
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  try {
    // A fresh blank context holding routeApi with these options, and a read through its page.
    const open = async (options) => {
      const context = await browser.newContext({ serviceWorkers: 'block' });
      const release = await routeApi(context, options);
      const page = await context.newPage();
      await page.goto(`${base}/privacy`);
      const read = (urlPath, { method = 'GET', version = String(DATA_VERSION) } = {}) =>
        page.evaluate(
          async ([target, verb, header]) => {
            try {
              const response = await fetch(target, { method: verb, headers: header === null ? {} : { 'X-Sprinkles-Data-Version': header }, redirect: 'manual' });
              const text = response.type === 'opaqueredirect' ? '' : await response.text();
              return {
                type: response.type,
                status: response.status,
                cache: response.headers.get('cache-control'),
                contentType: response.headers.get('content-type'),
                allow: response.headers.get('allow'),
                body: text === '' ? null : JSON.parse(text),
              };
            } catch (error) {
              return { threw: error.name };
            }
          },
          [urlPath, method, version],
      );
      return { context, page, release, read };
    };
    const asContract = (answered, name) => {
      const wanted = API_CONTRACT[name];
      const body = answered.body ?? {};
      return (
        answered.status === wanted.status &&
        answered.cache === 'no-store' &&
        answered.contentType === 'application/json' &&
        (wanted.error === null || body.error === wanted.error) &&
        (wanted.bodyKeys === null || JSON.stringify(Object.keys(body).sort()) === JSON.stringify(wanted.bodyKeys)) &&
        (wanted.headers.Allow === undefined || answered.allow === wanted.headers.Allow)
      );
    };

    // The pages join to the seed: limit 10, no gap or repeat, seq by position from 1, rev 1.
    let one = await open({});
    let cursor = 0;
    const joined = [];
    let pages = 0;
    for (;;) {
      const page = await one.read(`/api/copy?after=${cursor}&limit=10`);
      pages += 1;
      joined.push(...page.body.records);
      cursor = page.body.cursor;
      if (!page.body.next || pages > 10) break;
    }
    must(
      joined.length === SEED_RECORDS.length && joined.every((r, i) => r.seq === i + 1 && r.rev === 1 && r.tbl === SEED_RECORDS[i].tbl && r.id === SEED_RECORDS[i].id && r.body === SEED_RECORDS[i].body),
      'routeApi: pages of 10 join to the 39 seed records in order, seq by position, rev 1',
      `${joined.length} records in ${pages} pages`,
    );
    must(asContract(await one.read('/api/state'), 'state'), 'routeApi: /api/state is the contract');
    must(asContract(await one.read('/api/copy?after=0&limit=10'), 'copyFirstPage'), 'routeApi: a first page is the contract');
    must(asContract(await one.read('/api/copy?after=10&limit=10'), 'copyLaterPage'), 'routeApi: a later page is the contract');
    must(asContract(await one.read('/api/state', { version: null }), 'dataVersionMissing'), 'routeApi: no data version header is the contract 400');
    must(asContract(await one.read('/api/state', { version: '0' }), 'dataVersionNotPositive'), 'routeApi: data version 0 is the contract 400');
    must(asContract(await one.read('/api/state', { method: 'POST' }), 'wrongMethod'), 'routeApi: a POST is the contract 405 with Allow GET');
    must(asContract(await one.read('/api/nothing'), 'unknownRoute'), 'routeApi: an unknown route is the contract 404');
    must(asContract(await one.read('/api/copy?after=0&limit=0'), 'pagingRefused'), 'routeApi: limit 0 is the contract 400 paging');
    const ahead = await one.read('/api/copy?after=0&limit=10', { version: String(DATA_VERSION + 1) });
    must(asContract(ahead, 'tooOld') && ahead.body.dataVersion === DATA_VERSION, 'routeApi: a device ahead of the store is the contract 426 naming the store\'s number', JSON.stringify(ahead));
    await one.context.close();

    // Each switch gives its contract status.
    let t = await open({ tooOld: true });
    const old = await t.read('/api/copy?after=0&limit=10');
    must(asContract(old, 'tooOld') && old.body.dataVersion === DATA_VERSION + 1, 'routeApi tooOld: 426 update naming the central number', JSON.stringify(old));
    await t.context.close();
    t = await open({ updating: true });
    must(asContract(await t.read('/api/state'), 'updating'), 'routeApi updating: the contract 503');
    await t.context.close();
    t = await open({ signedOut: true });
    const lapsed = await t.read('/api/state');
    must(lapsed.type === 'opaqueredirect' && lapsed.status === 0, 'routeApi signedOut: a manual-redirect request reads an opaque redirect', JSON.stringify(lapsed));
    await t.context.close();
    t = await open({ offline: true });
    must((await t.read('/api/state')).threw === 'TypeError', 'routeApi offline: the request fails as a lost connection does');
    await t.context.close();
    t = await open({ offlineFromPage: 2 });
    must((await t.read('/api/copy?after=0&limit=10')).status === 200 && (await t.read('/api/copy?after=10&limit=10')).threw === 'TypeError', 'routeApi offlineFromPage 2: page 1 answers, page 2 fails');
    await t.context.close();
    t = await open({ stopOnPage: 2 });
    const first = await t.read('/api/copy?after=0&limit=10');
    const stopped = await t.read('/api/copy?after=10&limit=10');
    must(first.status === 200 && asContract(stopped, 'failed') && stopped.body.error === 'failed', 'routeApi stopOnPage 2: page 1 answers, page 2 is the contract 500', JSON.stringify(stopped));
    await t.context.close();

    // The split: with a limit of 200 over 39 records, page 1 holds 20 and page 2 the other 19.
    t = await open({ split: 20 });
    const p1 = await t.read('/api/copy?after=0&limit=200');
    const p2 = await t.read(`/api/copy?after=${p1.body.cursor}&limit=200`);
    must(
      p1.body.records.length === 20 && p1.body.next === true && p1.body.cursor === 20 && p1.body.total === 39 && p2.body.records.length === 19 && p2.body.next === false && p2.body.cursor === 39 && p2.body.records[0].seq === 21,
      'routeApi split 20: page 1 holds 20 records with next true, page 2 the other 19',
      `${p1.body.records.length} then ${p2.body.records.length}`,
    );
    await t.context.close();

    // A held page answers only after release().
    t = await open({ split: 20, holdPage: 2 });
    const firstPage = await t.read('/api/copy?after=0&limit=200');
    let heldAnswer = null;
    const pending = t.read(`/api/copy?after=${firstPage.body.cursor}&limit=200`).then((answered) => (heldAnswer = answered));
    await sleep(1500);
    const waited = heldAnswer === null;
    t.release();
    await pending;
    must(firstPage.status === 200 && waited && heldAnswer.status === 200 && heldAnswer.body.records.length === 19, 'routeApi holdPage 2: page 2 answers only after release()', `held ${waited}, then ${heldAnswer?.status}`);
    await t.context.close();
  } finally {
    await browser.close().catch(() => {});
    await server.stop().catch(() => {});
  }
}

async function selftest() {
  const walk = await import(WALK);
  const { startServer, freePort, DIST } = walk;
  let checks = 0;
  const must = (ok, label, detail = '') => {
    if (!ok) throw new Error(`${label} ${detail}`.trim());
    checks += 1;
    console.log(`PASS ${label}`);
  };
  const state = (port, version, headers = {}) =>
    fetch(`http://127.0.0.1:${port}/api/state`, { headers: { 'X-Sprinkles-Data-Version': String(version), ...headers }, redirect: 'manual' });

  const port = await freePort();
  let server = await startServer('18-dev', DIST, port, { dev: true });
  try {
    const first = await state(port, 1);
    const body = await first.json();
    must(first.status === 200 && body.total === 39, 'the dev entry seeds and answers /api/state with 39 records', `${first.status} ${JSON.stringify(body)}`);
    must(first.headers.get('cache-control') === 'no-store', 'the answer is no-store');
    must((await getWithHost(port, '/api/state', 'example.com', { 'X-Sprinkles-Data-Version': '1' })) === 403, 'a public Host is refused with 403');
    must((await getWithHost(port, '/recipes', 'example.com')) === 403, 'a public Host is refused for a page too');
    const other = await state(port, 1, { 'X-Dev-Identity': 'someone@example.com' });
    must(other.status === 400, 'an identity outside the two test addresses is a 400', String(other.status));
    await server.stop();

    server = await startServer('18-dev', DIST, port, { dev: true, vars: { DEV_DATA_VERSION: 2 } });
    const old = await state(port, 1);
    const oldBody = await old.json();
    must(old.status === 426 && oldBody.dataVersion === 2, 'ahead: a device at data version 1 gets 426 naming 2', `${old.status} ${JSON.stringify(oldBody)}`);
    const current = await state(port, 2);
    must(current.status === 200, 'ahead: a device at data version 2 gets 200, the database moved to 2 as well, never 503', String(current.status));
    await server.stop();

    server = await startServer('18-dev', DIST, port, { dev: true, vars: { DEV_SIGNED_OUT: 1 } });
    const lapsed = await fetch(`http://127.0.0.1:${port}/recipes`, { redirect: 'manual' });
    must(lapsed.status === 302 && lapsed.headers.get('location') === '/cdn-cgi/access/login', 'signed out: /recipes answers 302 to /cdn-cgi/access/login', `${lapsed.status} ${lapsed.headers.get('location')}`);
    const login = await fetch(`http://127.0.0.1:${port}/cdn-cgi/access/login`);
    must(login.status === 200 && (await login.text()).includes('<title>Dev sign-in</title>'), 'signed out: the login path answers 200 with the Dev sign-in page');
    await server.stop();
    server = null;
  } finally {
    if (server) await server.stop().catch(() => {});
  }
  await routeSelftest(walk, must);
  console.log(`FAKE PASS ${checks} checks`);
}

const isScript = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isScript && process.argv.includes('--selftest')) {
  try {
    await selftest();
    process.exit(0);
  } catch (error) {
    console.log(`FAKE FAIL ${error.message}`);
    process.exit(1);
  }
}
