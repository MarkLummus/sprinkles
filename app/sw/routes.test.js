// 15-01: the worker's two pure pieces (OFFL-01, success criterion 4), in the node environment:
// isAppRoute, the rule for which navigations get the app page, held equal to the Worker's own rule by
// a parity sweep; precacheGuard, the check that keeps a sign-in page out of the precache; and the
// shape of sw.js read as text.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import worker from '../worker/index.js';
import { isAppRoute, isSignInReturn, precacheGuard } from './routes.js';

const ORIGIN = 'https://sprinkl.test';
const INDEX_BODY = '<div id="root"></div>';

describe('isAppRoute', () => {
  it.each(['/api', '/api/x', '/cdn-cgi/access/authorized', '/x.js', '/fonts/gone', '/assets/gone.js', '/.well-known/x', '/%E0%A4%A'])(
    '%s is not an app route',
    (pathname) => {
      expect(isAppRoute(pathname)).toBe(false);
    },
  );

  it.each(['/', '', '/apis', '/notebook/a/imported.v1', '/notebook/x.js', '/privacy/', '/notebook'])('%j is an app route', (pathname) => {
    expect(isAppRoute(pathname)).toBe(true);
  });
});

describe('isSignInReturn (D-13)', () => {
  it.each(['https://sprinkl.es/?signin', 'https://sprinkl.es/notebook?signin=1', 'https://sprinkl.es/notebook?tab=1&signin', 'https://sprinkl.es/privacy?signin#top'])(
    '%s is a sign-in return',
    (address) => {
      expect(isSignInReturn(new URL(address))).toBe(true);
    },
  );

  it.each(['https://sprinkl.es/', 'https://sprinkl.es/?q=signin', 'https://sprinkl.es/signin', 'https://sprinkl.es/notebook?tab=1#signin'])(
    '%s is not',
    (address) => {
      expect(isSignInReturn(new URL(address))).toBe(false);
    },
  );
});

const response = ({ type = 'basic', url, contentType, text = '' }) => ({
  type,
  url,
  headers: new Headers(contentType ? { 'content-type': contentType } : {}),
  clone() {
    return { async text() { return text; } };
  },
});
const asked = (path) => ({ url: `${ORIGIN}${path}` });
const run = (path, answer) => precacheGuard({ request: asked(path), response: answer, origin: ORIGIN });

describe('precacheGuard', () => {
  it('passes a basic same-origin script through unchanged', async () => {
    const answer = response({ url: `${ORIGIN}/assets/a.js`, contentType: 'text/javascript' });
    expect(await run('/assets/a.js', answer)).toBe(answer);
  });

  it.each(['/index.html', '/index.html?__WB_REVISION__=abc'])('passes the app page asked for as %s', async (path) => {
    const answer = response({ url: `${ORIGIN}/`, contentType: 'text/html; charset=utf-8', text: `<body>${INDEX_BODY}</body>` });
    expect(await run(path, answer)).toBe(answer);
  });

  it.each(['opaque', 'cors', 'default'])('refuses a response of type %s', async (type) => {
    await expect(run('/assets/a.js', response({ type, url: `${ORIGIN}/assets/a.js`, contentType: 'text/javascript' }))).rejects.toThrow('not this origin');
  });

  it('refuses a basic response whose url is on another origin', async () => {
    await expect(run('/assets/a.js', response({ url: 'https://login.example/assets/a.js', contentType: 'text/javascript' }))).rejects.toThrow('not this origin');
  });

  it('refuses /index.html answered with a sign-in page that has no id="root"', async () => {
    const login = response({ url: `${ORIGIN}/`, contentType: 'text/html', text: '<form>Sign in</form>' });
    await expect(run('/index.html', login)).rejects.toThrow('not the app page');
  });

  it('refuses /index.html answered with a non-HTML type', async () => {
    await expect(run('/index.html', response({ url: `${ORIGIN}/index.html`, contentType: 'application/json', text: INDEX_BODY }))).rejects.toThrow('wrong kind of file');
  });

  it('refuses a script answered with text/html', async () => {
    await expect(run('/assets/a.js', response({ url: `${ORIGIN}/assets/a.js`, contentType: 'text/html', text: INDEX_BODY }))).rejects.toThrow('wrong kind of file');
  });

  it('refuses /sub/index.html answered with text/html: only the root /index.html is the app page', async () => {
    await expect(run('/sub/index.html', response({ url: `${ORIGIN}/sub/index.html`, contentType: 'text/html', text: INDEX_BODY }))).rejects.toThrow('wrong kind of file');
  });
});

// Parity: the Worker is one file with no import, so the rule is written twice (worker/index.js
// namesFile, here isAppRoute) and this sweep holds the two equal. The Worker answers the app page to
// a page request exactly when isAppRoute is true.
describe('parity of isAppRoute with the Worker', () => {
  const env = {
    ASSETS: {
      async fetch(request) {
        if (new URL(request.url).pathname === '/') return new Response(INDEX_BODY, { headers: { 'content-type': 'text/html' } });
        return new Response(null, { status: 404 });
      },
    },
  };
  const answersAppPage = async (path) => {
    const r = await worker.fetch(new Request(`https://x.test${path}`, { headers: { accept: 'text/html', 'sec-fetch-mode': 'navigate' } }), env);
    return r.status === 200 && (await r.text()) === INDEX_BODY;
  };

  const router = readFileSync(new URL('../src/router.jsx', import.meta.url), 'utf8');
  // Quick 261214-rny: the catch-all '*' stands for /nothing-here, sketch 021's own address with no page.
  const routes = [...router.matchAll(/path: '([^']+)'/g)].map((m) => (m[1] === '*' ? '/nothing-here' : m[1]).replace(/:[A-Za-z]+/g, 'imported.v1'));
  const publicFolders = readdirSync(new URL('../public', import.meta.url), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `/${entry.name}/gone`);
  const shapes = [
    '/',
    '/privacy/',
    '/assets/nope.js',
    '/assets/gone',
    '/assets/nope.js/',
    '/assets/gone%2Ejs',
    '/fonts/gone',
    '/nope.png',
    '/nope.png/',
    '/.well-known/x',
    '/api',
    '/api/x',
    '/apis',
    '/cdn-cgi/access/authorized',
    '/sw.js',
    '/manifest.webmanifest',
    '/x.js',
    '/notebook/a/imported.v1',
    '/notebook/x.js',
    '/%E0%A4%A',
    '/notebook/%E0%A4%A',
  ];

  it('finds the routes declared in router.jsx', () => {
    expect(routes.length).toBeGreaterThanOrEqual(16);
  });

  it.each([...new Set([...routes, ...publicFolders, ...shapes])])('%s: the Worker answers the app page exactly when isAppRoute is true', async (path) => {
    expect(await answersAppPage(path)).toBe(isAppRoute(path));
  });

  it.each(publicFolders)('%s is not an app route (a new app/public folder joins both lists)', (path) => {
    expect(isAppRoute(path)).toBe(false);
  });
});

describe('the shape of sw.js', () => {
  const text = readFileSync(new URL('./sw.js', import.meta.url), 'utf8')
    .split('\n')
    .filter((line) => !/^\s*\/\//.test(line))
    .join('\n');
  const count = (pattern) => (text.match(pattern) ?? []).length;

  it('adds the guard before it precaches', () => {
    expect(text).toContain('fetchDidSucceed: precacheGuard');
    expect(text.indexOf('addPlugins(')).toBeGreaterThanOrEqual(0);
    expect(text.indexOf('addPlugins(')).toBeLessThan(text.indexOf('precacheAndRoute('));
  });

  it('precaches before it registers the navigation route, so one navigation has one answer', () => {
    expect(text.indexOf('precacheAndRoute(')).toBeLessThan(text.indexOf('registerRoute('));
  });

  it('registers exactly one route and no runtime route', () => {
    expect(count(/registerRoute\(/g)).toBe(1);
    expect(text).not.toContain('NavigationRoute');
  });

  it('calls skipWaiting once, inside the SKIP_WAITING branch', () => {
    expect(count(/skipWaiting\(/g)).toBe(1);
    const line = text.split('\n').find((l) => l.includes('skipWaiting('));
    expect(line).toContain('SKIP_WAITING');
  });

  it('never claims pages that are already open', () => {
    expect(text).not.toMatch(/clientsClaim|clients\.claim/);
  });

  it('exports nothing and names no address', () => {
    expect(text).not.toMatch(/^\s*export\b/m);
    expect(text).not.toMatch(/https?:\/\//);
  });

  it("the one route's predicate leaves a sign-in return to the network (D-13)", () => {
    const route = text.slice(text.indexOf('registerRoute('), text.indexOf("createHandlerBoundToURL('/index.html')"));
    expect(route).toContain('isAppRoute(url.pathname)');
    expect(route).toContain('!isSignInReturn(url)');
    expect(text).toMatch(/import \{[^}]*isSignInReturn[^}]*\} from '\.\/routes\.js'/);
  });

  it('binds the navigation route to /index.html', () => {
    expect(text).toContain("createHandlerBoundToURL('/index.html')");
  });
});
