// Phase 16, plan 16-18: what this phase's browser tools use to talk to a central store.
//
//   node 16-api-fake.mjs --selftest     PROBE_DIST=<a scratch build, never app/dist> WRANGLER=<wrangler 4.169.0>
//
// Importing this file runs nothing and needs no environment; only --selftest does, and only then does it
// load the Phase 15 walk's server (which requires PROBE_DIST and WRANGLER). The self-test proves the dev
// entry (app/worker-dev) end to end from a scratch site: a seeded first page, a refused public host, the
// data version gate with the database moved to the same number, and a lapsed sign-in.
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WALK = path.join(HERE, '..', '15-sprinkles-opens-with-no-connection', '15-offline-walk.mjs');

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

async function selftest() {
  const { startServer, freePort, DIST } = await import(WALK);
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
