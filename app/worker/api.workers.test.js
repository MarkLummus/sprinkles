// Plan 16-07: the data API's pipeline in workerd against a local D1 (SIGN-02, STORE-04, SIGN-03).
// handleApi is called with a locally signed token and a local key set, so the production verifier
// runs unchanged and no real key is in play. D1 rows persist between the tests of one file, so every
// test that writes uses an email of its own.
import { env, exports } from 'cloudflare:workers';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleApi } from './api.js';
import { DATA_VERSION } from './dataVersion.js';
import { SEED_RECORDS } from './seed.generated.js';

// The first request of a maker seeds the maker's copy (plan 16-08), so a new maker's state is the seed's.
const SEEDED = SEED_RECORDS.length;

const ISSUER = 'https://team.example.test';
const AUDIENCE = 'a'.repeat(64);
const KID = 'test-key';

const { publicKey, privateKey } = await generateKeyPair('RS256');
const KEYS = createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), kid: KID, alg: 'RS256', use: 'sig' }] });
const OPTIONS = { keys: KEYS, issuer: ISSUER, audience: AUDIENCE, dataVersion: DATA_VERSION };

const sign = (email) =>
  new SignJWT(email === undefined ? {} : { email })
    .setProtectedHeader({ alg: 'RS256', kid: KID })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(privateKey);

// A request through handleApi. version null sends no data version header; token null sends no sign-in.
async function call(path, { email, token, version = String(DATA_VERSION), method = 'GET', options = {}, db = env.DB } = {}) {
  const headers = {};
  const jwt = token === undefined ? (email === undefined ? null : await sign(email)) : token;
  if (jwt !== null) headers['cf-access-jwt-assertion'] = jwt;
  if (version !== null) headers['x-sprinkles-data-version'] = version;
  return handleApi(new Request(`https://x.test${path}`, { method, headers }), { DB: db }, { ...OPTIONS, ...options });
}

// env.DB wrapped so a test can see every statement prepared and every batch or exec made.
function recording(db) {
  const log = { prepared: [], batches: 0, execs: 0 };
  return {
    log,
    calls: () => log.prepared.length + log.batches + log.execs,
    prepare(sql) {
      log.prepared.push(sql);
      return db.prepare(sql);
    },
    batch(statements) {
      log.batches += 1;
      return db.batch(statements);
    },
    exec(query) {
      log.execs += 1;
      return db.exec(query);
    },
  };
}

const makerRows = (email) => env.DB.prepare('SELECT maker_id, email, seq FROM makers WHERE email = ?1').bind(email).all();

function expectPlainJson(response) {
  expect(response.headers.get('content-type')).toBe('application/json');
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(response.headers.get('set-cookie')).toBeNull();
  for (const [name] of response.headers) expect(name.startsWith('access-control-')).toBe(false);
}

describe('GET /api/state for a signed-in maker', () => {
  it('answers the maker state and makes the maker row on first sight', async () => {
    const response = await call('/api/state', { email: 'first@sprinkles.test' });
    expect(response.status).toBe(200);
    expectPlainJson(response);
    expect(await response.json()).toEqual({ dataVersion: 1, seq: SEEDED, total: SEEDED });
    const { results } = await makerRows('first@sprinkles.test');
    expect(results).toHaveLength(1);
    expect(results[0].maker_id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('answers a second request from the same maker with no second row and no INSERT sent', async () => {
    await call('/api/state', { email: 'repeat@sprinkles.test' });
    const { results: before } = await makerRows('repeat@sprinkles.test');

    const db = recording(env.DB);
    const response = await call('/api/state', { email: 'repeat@sprinkles.test', db });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ dataVersion: 1, seq: SEEDED, total: SEEDED });
    expect(db.log.prepared.filter((sql) => /^\s*(INSERT|UPDATE|DELETE|REPLACE)/i.test(sql))).toEqual([]);

    const { results: after } = await makerRows('repeat@sprinkles.test');
    expect(after).toEqual(before);
  });

  it('sends exactly one INSERT for a maker it has not seen', async () => {
    const db = recording(env.DB);
    await call('/api/state', { email: 'oneinsert@sprinkles.test', db });
    expect(db.log.prepared.filter((sql) => /^\s*INSERT INTO makers/i.test(sql))).toHaveLength(1);
  });

  it('takes the maker from the token, lowercased and trimmed, never from the request', async () => {
    await call('/api/state', { email: '  Mixed.Case@Sprinkles.Test ' });
    await call('/api/state', { email: 'mixed.case@sprinkles.test' });
    const { results } = await makerRows('mixed.case@sprinkles.test');
    expect(results).toHaveLength(1);
  });

  it('counts only the signed-in maker\'s records and answers that maker\'s seq', async () => {
    await call('/api/state', { email: 'counts@sprinkles.test' });
    await call('/api/state', { email: 'other-counts@sprinkles.test' });
    const mine = (await makerRows('counts@sprinkles.test')).results[0].maker_id;
    const theirs = (await makerRows('other-counts@sprinkles.test')).results[0].maker_id;
    const insert = (maker, id, seq) =>
      env.DB.prepare("INSERT INTO records (maker_id, tbl, id, rev, seq, body, updated_at) VALUES (?1, 'recipes', ?2, 1, ?3, '{}', '2026-12-13T00:00:00.000Z')")
        .bind(maker, id, seq)
        .run();
    // Both makers hold the seed now (seq 1 to the seed's length); one more record each, after it.
    await insert(mine, 'a', SEEDED + 1);
    await insert(mine, 'b', SEEDED + 2);
    await insert(theirs, 'c', SEEDED + 1);
    await env.DB.prepare('UPDATE makers SET seq = ?2 WHERE maker_id = ?1').bind(mine, SEEDED + 2).run();

    const response = await call('/api/state', { email: 'counts@sprinkles.test' });
    expect(await response.json()).toEqual({ dataVersion: 1, seq: SEEDED + 2, total: SEEDED + 2 });
  });
});

describe('the sign-in comes first', () => {
  it.each([
    ['GET', '/api/state'],
    ['POST', '/api/state'],
    ['GET', '/api/nothing'],
    ['DELETE', '/api'],
  ])('answers %s %s with no token with 403 signin missing and runs no D1 call', async (method, path) => {
    const db = recording(env.DB);
    const response = await call(path, { method, db, version: null });
    expect(response.status).toBe(403);
    expectPlainJson(response);
    expect(await response.json()).toEqual({ error: 'signin', reason: 'missing' });
    expect(db.calls()).toBe(0);
  });

  it('answers 403 whatever the data version header says', async () => {
    for (const version of [null, '0', '2', '1']) {
      expect((await call('/api/state', { version })).status).toBe(403);
    }
  });

  it('names a bad token by reason and never echoes it', async () => {
    const token = 'not.a.token';
    const response = await call('/api/state', { token });
    expect(response.status).toBe(403);
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({ error: 'signin', reason: 'signature' });
    expect(text).not.toContain(token);
  });

  it('reads reason audience for a token made for another application', async () => {
    const response = await call('/api/state', { email: 'aud@sprinkles.test', options: { audience: 'b'.repeat(64) } });
    expect(await response.json()).toEqual({ error: 'signin', reason: 'audience' });
  });
});

describe('the data version', () => {
  it.each([
    ['no header', null],
    ['zero', '0'],
    ['a decimal', '1.0'],
    ['a leading zero', '01'],
    ['a negative', '-1'],
    ['a word', 'one'],
    ['empty', ''],
  ])('answers 400 dataversion for %s', async (_name, version) => {
    const response = await call('/api/state', { email: 'version@sprinkles.test', version });
    expect(response.status).toBe(400);
    expectPlainJson(response);
    expect(await response.json()).toEqual({ error: 'dataversion' });
  });

  it('serves a header the runtime trims, " 1" read as "1"', async () => {
    const response = await call('/api/state', { email: 'trimmed@sprinkles.test', version: ' 1' });
    expect(response.status).toBe(200);
  });

  it('answers 426 update with the current data version for a different one', async () => {
    const response = await call('/api/state', { email: 'update@sprinkles.test', version: '2' });
    expect(response.status).toBe(426);
    expectPlainJson(response);
    expect(await response.json()).toEqual({ error: 'update', dataVersion: 1 });
  });

  it('answers 426 before 405: a POST from a device behind the Worker is refused as behind', async () => {
    // No header value is behind version 1, so the Worker is told its data version is 2 while the
    // database still says 1; the 426 is answered before the database is read.
    const db = recording(env.DB);
    const response = await call('/api/state', { email: 'behind@sprinkles.test', method: 'POST', version: '1', options: { dataVersion: 2 }, db });
    expect(response.status).toBe(426);
    expect(await response.json()).toEqual({ error: 'update', dataVersion: 2 });
    expect(db.calls()).toBe(0);
  });

  it('answers 503 updating when the central data version is not the Worker\'s', async () => {
    const response = await call('/api/state', { email: 'updating@sprinkles.test', version: '2', options: { dataVersion: 2 } });
    expect(response.status).toBe(503);
    expectPlainJson(response);
    expect(await response.json()).toEqual({ error: 'updating' });
    expect((await makerRows('updating@sprinkles.test')).results).toHaveLength(0);
  });
});

describe('what the API refuses', () => {
  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('answers %s at the current version with 405 and Allow GET, and writes nothing', async (method) => {
    const db = recording(env.DB);
    const response = await call('/api/state', { email: 'method@sprinkles.test', method, db });
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('GET');
    expectPlainJson(response);
    expect(db.calls()).toBe(0);
    expect((await makerRows('method@sprinkles.test')).results).toHaveLength(0);
  });

  it.each(['/api/nothing', '/api', '/api/state/', '/api/copy/'])('answers GET %s with 404 JSON', async (path) => {
    const response = await call(path, { email: 'route@sprinkles.test' });
    expect(response.status).toBe(404);
    expectPlainJson(response);
    expect(await response.json()).toEqual({ error: 'notfound' });
  });

  it('answers a repeated refusal the same way and writes nothing', async () => {
    const cases = [
      { path: '/api/state' },
      { path: '/api/state', email: 'repeat-refused@sprinkles.test', version: null },
      { path: '/api/state', email: 'repeat-refused@sprinkles.test', version: '2' },
      { path: '/api/state', email: 'repeat-refused@sprinkles.test', method: 'POST' },
      { path: '/api/nothing', email: 'repeat-refused@sprinkles.test' },
      { path: '/api/state', email: 'repeat-refused@sprinkles.test', version: '2', options: { dataVersion: 2 } },
    ];
    for (const { path, ...rest } of cases) {
      const db = recording(env.DB);
      const first = await call(path, { ...rest, db });
      const second = await call(path, { ...rest, db });
      expect(second.status).toBe(first.status);
      expect(await second.json()).toEqual(await first.json());
      expect(db.log.prepared.every((sql) => /^\s*SELECT/i.test(sql))).toBe(true);
    }
    expect((await makerRows('repeat-refused@sprinkles.test')).results).toHaveLength(0);
  });

  it('answers 500 failed through the same helper when D1 throws', async () => {
    const throwing = {
      prepare() {
        throw new Error('database unavailable');
      },
    };
    const response = await call('/api/state', { email: 'throws@sprinkles.test', db: throwing });
    expect(response.status).toBe(500);
    expectPlainJson(response);
    expect(await response.json()).toEqual({ error: 'failed' });
  });

  it('answers 500 failed when a D1 statement rejects', async () => {
    const rejecting = {
      prepare: () => ({
        bind: () => ({
          first: () => Promise.reject(new Error('database unavailable')),
          run: () => Promise.reject(new Error('database unavailable')),
        }),
        first: () => Promise.reject(new Error('database unavailable')),
      }),
      batch: () => Promise.reject(new Error('database unavailable')),
    };
    const response = await call('/api/state', { email: 'rejects@sprinkles.test', db: rejecting });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'failed' });
  });
});

// What the log is given, argument by argument: Cloudflare keeps it for days, so nothing of the maker's may be in it.
describe('a 500 leaves one line with the route and the fault\'s name (bug-one-failing-send-holds-back-the-rest)', () => {
  const logged = () => {
    const spies = ['log', 'info', 'warn', 'error', 'debug'].map((method) => vi.spyOn(console, method).mockImplementation(() => {}));
    return () => spies.flatMap((spy) => spy.mock.calls);
  };
  afterEach(() => vi.restoreAllMocks());
  const failingWith = (thrown) => ({ prepare: (sql) => env.DB.prepare(sql), batch: () => Promise.reject(thrown) });

  it('a database that rejects: the route and the name, and the answer is as before', async () => {
    const calls = logged();
    const response = await call('/api/state', { email: 'log-rejects@sprinkles.test', db: failingWith(new Error('database unavailable')) });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'failed' });
    expect(calls()).toEqual([['api failed', '/api/state', 'Error']]);
  });

  it('a path that is no route reads other, and neither the path nor the query is in the line', async () => {
    const calls = logged();
    const response = await call('/api/typed-by-a-caller?private=words', { email: 'log-path@sprinkles.test', db: failingWith(new TypeError('private')) });
    expect(response.status).toBe(500);
    expect(calls()).toEqual([['api failed', 'other', 'TypeError']]);
  });

  it('a thrown value with no name reads unknown', async () => {
    const calls = logged();
    await call('/api/state', { email: 'log-nameless@sprinkles.test', db: failingWith('private words') });
    expect(calls()).toEqual([['api failed', '/api/state', 'unknown']]);
  });

  it('a send whose write fails: nothing of the email, the record, its words or the message', async () => {
    const email = 'log-write@sprinkles.test';
    await call('/api/state', { email });
    let batches = 0;
    const db = {
      prepare: (sql) => env.DB.prepare(sql),
      batch: (statements) => {
        batches += 1;
        return batches === 1 ? env.DB.batch(statements) : Promise.reject(new Error('the private message'));
      },
    };
    const body = JSON.stringify({ id: 'r-private-id', name: 'Private words' });
    const request = new Request('https://x.test/api/changes', {
      method: 'POST',
      headers: { 'cf-access-jwt-assertion': await sign(email), 'x-sprinkles-data-version': String(DATA_VERSION), 'Content-Type': 'application/json' },
      body: JSON.stringify({ changes: [{ opKey: 'log-op', tbl: 'recipes', id: 'r-private-id', baseRev: 0, base: null, body }], clears: [] }),
    });
    const calls = logged();
    const response = await handleApi(request, { DB: db }, OPTIONS);
    expect(response.status).toBe(500);
    expect(batches).toBeGreaterThan(1);
    expect(calls()).toEqual([['api failed', '/api/changes', 'Error']]);
  });

  it.each([
    [200, '/api/state', { email: 'log-ok@sprinkles.test' }],
    [403, '/api/state', {}],
    [405, '/api/state', { email: 'log-method@sprinkles.test', method: 'POST' }],
    [426, '/api/state', { email: 'log-behind@sprinkles.test', options: { dataVersion: 2 } }],
    [503, '/api/state', { email: 'log-updating@sprinkles.test', version: '2', options: { dataVersion: 2 } }],
  ])('an answer of %i logs nothing', async (status, path, asked) => {
    const calls = logged();
    expect((await call(path, asked)).status).toBe(status);
    expect(calls()).toEqual([]);
  });
});

describe('the Worker routes /api to the API branch', () => {
  it('answers a page request to /api/x with a 403 JSON refusal, never the app page', async () => {
    const response = await exports.default.fetch('https://x.test/api/x', { headers: { accept: 'text/html' } });
    expect(response.status).toBe(403);
    expect(response.headers.get('content-type')).toBe('application/json');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ error: 'signin', reason: 'missing' });
  });

  it('answers GET /api/state with no sign-in with 403', async () => {
    const response = await exports.default.fetch('https://x.test/api/state', { headers: { 'x-sprinkles-data-version': '1' } });
    expect(response.status).toBe(403);
  });
});
