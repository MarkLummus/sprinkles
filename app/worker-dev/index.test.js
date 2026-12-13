// Phase 16, plan 16-18: the dev entry. Node environment, no D1: a fake ASSETS records what reaches the
// production export, and a fake DB that throws shows a request got past the sign-in and the data
// version (the answer is then the pipeline's 500, never its 403 or 426).
import { describe, expect, it } from 'vitest';
import dev from './index.js';

const assetCalls = [];
const ASSETS = {
  async fetch(request) {
    assetCalls.push(new URL(request.url).pathname);
    return new Response('<div id="root"></div>', { headers: { 'content-type': 'text/html' } });
  },
};
const THROWING_DB = {
  prepare() {
    throw new Error('no database in this test');
  },
};
const baseEnv = () => ({ ASSETS, DB: THROWING_DB });
const VERSION = { 'X-Sprinkles-Data-Version': '1' };
const call = (host, path, { headers = {}, env = baseEnv(), method = 'GET' } = {}) =>
  dev.fetch(new Request(`http://${host}${path}`, { method, headers }), env);

describe('a public host', () => {
  it.each(['/', '/api/state', '/recipes'])('answers 403 for %s on example.com', async (path) => {
    const before = assetCalls.length;
    const response = await call('example.com', path, { headers: VERSION });
    expect(response.status).toBe(403);
    expect(assetCalls.length).toBe(before);
  });

  it('refuses names that only look private', async () => {
    for (const host of ['10.0.0.1.example.com', '172.32.0.1', '192.169.0.1', '8.8.8.8', 'localhost.example.com', 'sprinkl.es']) {
      expect((await call(host, '/')).status, host).toBe(403);
    }
  });

  it('refuses a request whose Host header is public even when the address is local', async () => {
    const response = await call('127.0.0.1', '/', { headers: { host: 'example.com' } });
    expect(response.status).toBe(403);
  });

  it('refuses a public host while signed out as well', async () => {
    const env = { ...baseEnv(), DEV_SIGNED_OUT: '1' };
    expect((await call('example.com', '/recipes', { env })).status).toBe(403);
    expect((await call('example.com', '/cdn-cgi/access/login', { env })).status).toBe(403);
  });
});

describe('local and private hosts', () => {
  it.each(['localhost', '127.0.0.1', '10.1.2.3', '172.16.0.9', '172.31.255.1', '192.168.1.20'])('answers %s', async (host) => {
    const before = assetCalls.length;
    const response = await call(host, '/recipes', { headers: { accept: 'text/html' } });
    expect(response.status).toBe(200);
    expect(assetCalls.length).toBeGreaterThan(before);
  });

  it('sends a page request on a LAN address to the production export', async () => {
    assetCalls.length = 0;
    const response = await call('192.168.1.20:8787', '/recipes', { headers: { accept: 'text/html' } });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('<div id="root"></div>');
    expect(assetCalls).toContain('/recipes');
  });
});

describe('the identity', () => {
  it('answers 400 for any identity but the two test addresses', async () => {
    for (const identity of ['someone@example.com', '', 'DEV@sprinkles.test']) {
      const response = await call('127.0.0.1', '/api/state', { headers: { ...VERSION, 'X-Dev-Identity': identity } });
      expect(response.status, identity).toBe(400);
    }
  });

  it('reads the identity header only for /api/ paths', async () => {
    const response = await call('127.0.0.1', '/recipes', { headers: { accept: 'text/html', 'X-Dev-Identity': 'someone@example.com' } });
    expect(response.status).toBe(200);
  });

  it.each([undefined, 'dev@sprinkles.test', 'other@sprinkles.test'])('signs in %s: the request gets past the sign-in check', async (identity) => {
    const headers = identity ? { ...VERSION, 'X-Dev-Identity': identity } : VERSION;
    const response = await call('127.0.0.1', '/api/state', { headers });
    // 403 would mean the minted token was refused; the throwing database is the pipeline's 500.
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'failed' });
  });
});

describe('the data version', () => {
  it('holds the production data version by default and DEV_DATA_VERSION when set', async () => {
    const env = { ...baseEnv(), DEV_DATA_VERSION: '2' };
    const ahead = await call('127.0.0.1', '/api/state', { headers: VERSION, env });
    expect(ahead.status).toBe(426);
    expect(await ahead.json()).toEqual({ error: 'update', dataVersion: 2 });
    const same = await call('127.0.0.1', '/api/state', { headers: { 'X-Sprinkles-Data-Version': '2' }, env });
    expect(same.status).toBe(500);
    const plain = await call('127.0.0.1', '/api/state', { headers: { 'X-Sprinkles-Data-Version': '2' } });
    expect(plain.status).toBe(426);
  });
});

describe('DEV_SIGNED_OUT', () => {
  const env = () => ({ ...baseEnv(), DEV_SIGNED_OUT: '1' });

  it.each(['/recipes', '/api/state', '/'])('answers %s with a 302 to the login path', async (path) => {
    const response = await call('127.0.0.1', path, { env: env(), headers: VERSION });
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('/cdn-cgi/access/login');
  });

  it('answers the login path 200 with a small page titled Dev sign-in', async () => {
    const response = await call('127.0.0.1', '/cdn-cgi/access/login', { env: env() });
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toMatch(/^text\/html/);
    expect(await response.text()).toContain('<title>Dev sign-in</title>');
  });

  it('never reaches the production export or the database while signed out', async () => {
    const before = assetCalls.length;
    await call('127.0.0.1', '/recipes', { env: env() });
    expect(assetCalls.length).toBe(before);
  });
});
