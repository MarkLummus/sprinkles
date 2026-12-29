// 14-03: the Worker's routing table (HOST-03, POLICY-02) over a fake ASSETS binding. Node
// environment, no DOM. Two sweeps keep the Worker and the app in step: every route in
// src/router.jsx with each param set to a dotted id, and every folder in public/.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import worker from './index.js';

const INDEX_BODY = '<div id="root"></div>';
const FILES = {
  '/': { body: INDEX_BODY, type: 'text/html' },
  '/assets/a.js': { body: 'js', type: 'text/javascript', cache: 'public, max-age=31536000, immutable' },
  '/cached.html': { body: '<p>x</p>', type: 'text/html', cache: 'public, max-age=0, must-revalidate' },
  '/sw.js': { body: 'sw', type: 'text/javascript', cache: 'public, max-age=0, must-revalidate', revalidates: true },
  '/manifest.webmanifest': { body: '{}', type: 'application/manifest+json', cache: 'public, max-age=0, must-revalidate' },
};

let assetCalls = 0;
const env = {
  ACCESS_TEAM_DOMAIN: 'team.example.test',
  ACCESS_AUD: 'a'.repeat(64),
  ASSETS: {
    async fetch(request) {
      assetCalls += 1;
      const { pathname } = new URL(request.url);
      // Cloudflare answers /index.html with a redirect to /, which carries no content type.
      if (pathname === '/index.html') return new Response(null, { status: 307, headers: { location: '/' } });
      const file = FILES[pathname];
      if (!file) return new Response(null, { status: 404 });
      if (file.revalidates && request.headers.get('if-none-match')) {
        return new Response(null, { status: 304, headers: { 'cache-control': file.cache } });
      }
      const headers = { 'content-type': file.type };
      if (file.cache) headers['cache-control'] = file.cache;
      return new Response(file.body, { headers });
    },
  },
};

const call = (path, headers = {}, method = 'GET') =>
  worker.fetch(new Request(`https://x.test${path}`, { method, headers }), env);

const PAGE = { accept: 'text/html' };
const NAV = { accept: 'text/html', 'sec-fetch-mode': 'navigate' };

describe('the app page for a page request to an app route', () => {
  it('answers GET /notebook/a/b with the app page and no-transform', async () => {
    const r = await call('/notebook/a/b', PAGE);
    expect(r.status).toBe(200);
    expect(await r.text()).toBe(INDEX_BODY);
    expect(r.headers.get('cache-control')).toContain('no-transform');
  });

  it('answers HEAD /notebook/a/b with 200', async () => {
    expect((await call('/notebook/a/b', PAGE, 'HEAD')).status).toBe(200);
  });

  it('answers /privacy/ (trailing slash) with the app page', async () => {
    const r = await call('/privacy/', PAGE);
    expect(r.status).toBe(200);
    expect(await r.text()).toBe(INDEX_BODY);
  });

  it('reloads a record id holding a dot to its route', async () => {
    const r = await call('/notebook/olive-oil-ice-cream/imported.v1', NAV);
    expect(r.status).toBe(200);
    expect(await r.text()).toBe(INDEX_BODY);
  });
});

describe('what is not a page request to an app route stays 404', () => {
  it('answers a POST to a route with 404', async () => {
    expect((await call('/notebook/a/b', PAGE, 'POST')).status).toBe(404);
  });

  it('answers a GET to a route with no Accept with 404', async () => {
    expect((await call('/notebook/a/b')).status).toBe(404);
  });

  it('answers a path whose percent escape does not decode with 404', async () => {
    expect((await call('/notebook/%E0%A4%A', PAGE)).status).toBe(404);
  });
});

describe('a missing file is 404 whatever its shape, a navigation included', () => {
  it.each(['/assets/nope.js', '/assets/gone', '/assets/nope.js/', '/assets/gone%2Ejs', '/fonts/gone', '/nope.png', '/nope.png/', '/.well-known/x'])(
    'answers %s with 404',
    async (path) => {
      expect((await call(path, NAV)).status).toBe(404);
    },
  );

  it('answers a hashed file of an earlier build with 404, with and without Accept text/html', async () => {
    expect((await call('/assets/index-OLDBUILD.js')).status).toBe(404);
    expect((await call('/assets/index-OLDBUILD.js', PAGE)).status).toBe(404);
    expect((await call('/assets/index-OLDBUILD.js', NAV)).status).toBe(404);
  });
});

// 15-01: Access answers /cdn-cgi/access/* at the edge. Should it reach the Worker with nothing to serve,
// it is a file shape, never the app page.
describe('cdn-cgi is never the app page', () => {
  it.each(['/cdn-cgi/access/authorized', '/cdn-cgi/x'])('answers a page request to %s with 404', async (path) => {
    const r = await call(path, NAV);
    expect(r.status).toBe(404);
    expect(await r.text()).not.toBe(INDEX_BODY);
  });

  it('still answers /apis (a recipe-shaped name) with the app page', async () => {
    expect((await call('/apis', NAV)).status).toBe(200);
  });
});

// 16-07: every /api path belongs to the API branch, which answers before the asset service does.
// With no sign-in the answer is a 403 JSON refusal, never the app page.
describe('api is never the app page', () => {
  it.each(['/api/x', '/api'])('answers a page request to %s with a 403 JSON refusal', async (path) => {
    const before = assetCalls;
    const r = await call(path, NAV);
    expect(r.status).toBe(403);
    expect(r.headers.get('content-type')).toBe('application/json');
    expect(await r.json()).toEqual({ error: 'signin', reason: 'missing' });
    expect(assetCalls).toBe(before);
  });
});

describe('headers', () => {
  it('passes a script through with its cache-control unchanged', async () => {
    const r = await call('/assets/a.js');
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
  });

  it('answers every HTML response with no-cache, no-transform, whatever cache-control the asset had', async () => {
    const r = await call('/cached.html', PAGE);
    expect(r.headers.get('cache-control')).toBe('no-cache, no-transform');
  });

  it('answers the app page for a route with no-cache, no-transform', async () => {
    const r = await call('/notebook/a/b', PAGE);
    expect(r.headers.get('cache-control')).toBe('no-cache, no-transform');
  });

  it.each(['/sw.js', '/manifest.webmanifest'])('answers %s with cache-control exactly no-cache', async (path) => {
    const r = await call(path);
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toBe('no-cache');
  });

  it('answers /index.html (the redirect Workbox follows during an install) with no-cache', async () => {
    const r = await call('/index.html?__WB_REVISION__=abc');
    expect(r.status).toBe(307);
    expect(r.headers.get('location')).toBe('/');
    expect(r.headers.get('cache-control')).toBe('no-cache');
  });

  it('passes a 304 for /sw.js through with its status, no body and no-cache', async () => {
    const r = await call('/sw.js', { 'if-none-match': '"abc"' });
    expect(r.status).toBe(304);
    expect(r.body).toBeNull();
    expect(r.headers.get('cache-control')).toBe('no-cache');
  });
});

describe('sweeps that keep the Worker and the app in step', () => {
  const router = readFileSync(new URL('../src/router.jsx', import.meta.url), 'utf8');
  // Quick 261214-rny: the catch-all '*' stands for /nothing-here, sketch 021's own address with no page.
  const routes = [...router.matchAll(/path: '([^']+)'/g)].map((m) => (m[1] === '*' ? '/nothing-here' : m[1]));

  it('finds the routes declared in router.jsx', () => {
    expect(routes.length).toBeGreaterThanOrEqual(16);
  });

  it.each(routes)('route %s with every param set to imported.v1 answers the app page', async (route) => {
    const path = route.replace(/:[A-Za-z]+/g, 'imported.v1');
    const r = await call(path, NAV);
    expect(r.status).toBe(200);
    expect(await r.text()).toBe(INDEX_BODY);
  });

  const publicFolders = readdirSync(new URL('../public', import.meta.url), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  const folders = ['assets', ...publicFolders];

  it('checks at least two folders', () => {
    expect(folders.length).toBeGreaterThanOrEqual(2);
  });

  it.each(folders)('a navigation to /%s/gone answers 404 (a new app/public folder joins STATIC_FOLDERS)', async (folder) => {
    expect((await call(`/${folder}/gone`, NAV)).status).toBe(404);
  });
});

// 16-07: no token, email or body can reach a log (T-16-15): no non-test file in the folder calls console, but for
// the one line api.js writes on a 500, whose words api.workers.test.js reads.
describe('the Worker logs nothing but the fault of a 500', () => {
  const workerFiles = readdirSync(new URL('./', import.meta.url)).filter(
    (name) => name.endsWith('.js') && !name.endsWith('.test.js') && name !== 'test-setup.js',
  );
  const consoleCalls = (name) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8').match(/\bconsole\s*\./g) ?? [];

  it('checks index, api, auth and the data version', () => {
    expect(workerFiles).toEqual(expect.arrayContaining(['index.js', 'api.js', 'auth.js', 'dataVersion.js']));
  });

  it.each(workerFiles.filter((name) => name !== 'api.js'))('%s makes no console call', (name) => {
    expect(consoleCalls(name)).toEqual([]);
  });

  it('api.js makes exactly one', () => {
    expect(consoleCalls('api.js')).toHaveLength(1);
  });
});
