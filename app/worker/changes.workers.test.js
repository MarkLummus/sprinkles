// Phase 17, SYNC-04, STORE-01: GET /api/changes in workerd against a local D1 with migration 0002 applied.
// handleApi is called with a locally signed token, as copy.workers.test.js does. D1 rows persist between
// the tests of one file, so every test uses a maker (an email) of its own.
import { env } from 'cloudflare:workers';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import { handleApi } from './api.js';
import { DATA_VERSION } from './dataVersion.js';
import { SEED_RECORDS } from './seed.generated.js';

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

async function call(path, { email, method = 'GET', db = env.DB, version = String(DATA_VERSION), token } = {}) {
  const headers = {};
  const jwt = token === undefined ? (email === undefined ? null : await sign(email)) : token;
  if (jwt !== null) headers['cf-access-jwt-assertion'] = jwt;
  if (version !== null) headers['x-sprinkles-data-version'] = version;
  return handleApi(new Request(`https://x.test${path}`, { method, headers }), { DB: db }, OPTIONS);
}

const pull = async (email, query = 'after=0&limit=100') => {
  const response = await call(`/api/changes?${query}`, { email });
  expect(response.status).toBe(200);
  return response.json();
};

const makerId = async (email) => (await env.DB.prepare('SELECT maker_id FROM makers WHERE email = ?1').bind(email).first()).maker_id;

const addKept = (id, keptId, seq, { why = 'clash', body = '{"kept":true}', clearedAt = null } = {}) =>
  env.DB.prepare(
    "INSERT INTO kept_copies (maker_id, kept_id, tbl, id, why, body, seq, kept_at, cleared_at) VALUES (?1, ?2, 'recipes', 'r-1', ?3, ?4, ?5, '2026-12-16T00:00:00.000Z', ?6)",
  )
    .bind(id, keptId, why, body, seq, clearedAt)
    .run();

describe('a signed-in maker pulls its records', () => {
  it('answers the 39 seeded records as record items, seq 1 to 39 in order, next false, cursor 39', async () => {
    const body = await pull('first-pull@sprinkles.test');
    expect(SEED_RECORDS).toHaveLength(39);
    expect(body.dataVersion).toBe(DATA_VERSION);
    expect(body.items).toHaveLength(39);
    expect(body.items.map((entry) => entry.seq)).toEqual(Array.from({ length: 39 }, (_, index) => index + 1));
    expect(body.items.every((entry) => entry.kind === 'record')).toBe(true);
    expect(body.items.map(({ tbl, id, rev, body: text }) => ({ tbl, id, rev, body: text }))).toEqual(
      SEED_RECORDS.map(({ tbl, id, body: text }) => ({ tbl, id, rev: 1, body: text })),
    );
    expect(body.next).toBe(false);
    expect(body.cursor).toBe(39);
  });

  it('answers JSON with no-store and nothing else', async () => {
    const response = await call('/api/changes', { email: 'plain-pull@sprinkles.test' });
    expect(response.headers.get('content-type')).toBe('application/json');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('set-cookie')).toBeNull();
  });
});

describe('kept copies share the cursor with records', () => {
  it('answers a kept copy after record 39 with the kept shape and clearedAt null', async () => {
    const email = 'kept-after@sprinkles.test';
    await pull(email);
    await addKept(await makerId(email), 'k-1', 40, { why: 'late-batch', body: '{"x":1}' });
    const body = await pull(email);
    expect(body.items).toHaveLength(40);
    expect(body.items[39]).toEqual({ kind: 'kept', keptId: 'k-1', tbl: 'recipes', id: 'r-1', why: 'late-batch', seq: 40, body: '{"x":1}', clearedAt: null });
    expect(body.cursor).toBe(40);
  });

  it('answers clearedAt as stored for a cleared kept copy', async () => {
    const email = 'kept-cleared@sprinkles.test';
    await pull(email);
    await addKept(await makerId(email), 'k-1', 40, { clearedAt: '2026-12-16T01:00:00.000Z' });
    const body = await pull(email, 'after=39&limit=10');
    expect(body.items).toEqual([expect.objectContaining({ kind: 'kept', keptId: 'k-1', clearedAt: '2026-12-16T01:00:00.000Z' })]);
  });

  it('after 39 answers the kept row only, and after 40 answers nothing and writes nothing', async () => {
    const email = 'kept-edges@sprinkles.test';
    await pull(email);
    const id = await makerId(email);
    await addKept(id, 'k-1', 40);
    await env.DB.prepare('UPDATE makers SET seq = 40 WHERE maker_id = ?1').bind(id).run();
    const tail = await pull(email, 'after=39&limit=10');
    expect(tail.items.map((entry) => [entry.kind, entry.seq])).toEqual([['kept', 40]]);
    const counts = async () => ({
      makers: (await env.DB.prepare('SELECT seq FROM makers WHERE maker_id = ?1').bind(id).first()).seq,
      records: (await env.DB.prepare('SELECT COUNT(*) AS n FROM records WHERE maker_id = ?1').bind(id).first()).n,
      kept: (await env.DB.prepare('SELECT COUNT(*) AS n FROM kept_copies WHERE maker_id = ?1').bind(id).first()).n,
    });
    const before = await counts();
    const end = await pull(email, 'after=40&limit=10');
    expect(end).toEqual({ dataVersion: DATA_VERSION, items: [], cursor: 40, next: false });
    expect(await counts()).toEqual(before);
  });
});

describe('paging', () => {
  it('pages 39 records with a limit of 10 in four pages, cursors 10, 20, 30, 39', async () => {
    const email = 'paging-pull@sprinkles.test';
    const seen = [];
    const cursors = [];
    const nexts = [];
    let after = 0;
    for (;;) {
      const body = await pull(email, `after=${after}&limit=10`);
      seen.push(...body.items.map((entry) => entry.seq));
      cursors.push(body.cursor);
      nexts.push(body.next);
      after = body.cursor;
      if (!body.next) break;
    }
    expect(cursors).toEqual([10, 20, 30, 39]);
    expect(nexts).toEqual([true, true, true, false]);
    expect(seen).toEqual(Array.from({ length: 39 }, (_, index) => index + 1));
  });

  it('defaults the limit to 25', async () => {
    const body = await pull('default-limit@sprinkles.test', 'after=0');
    expect(body.items).toHaveLength(25);
    expect(body.next).toBe(true);
    expect(body.cursor).toBe(25);
  });

  it('clamps a limit of 500 to 100', async () => {
    const email = 'clamp-pull@sprinkles.test';
    await pull(email);
    const id = await makerId(email);
    await env.DB.batch(
      Array.from({ length: 150 }, (_, index) =>
        env.DB.prepare("INSERT INTO records (maker_id, tbl, id, rev, seq, body, updated_at) VALUES (?1, 'recipes', ?2, 1, ?3, '{}', '2026-12-16T00:00:00.000Z')").bind(id, `bulk-${index}`, 100 + index),
      ),
    );
    const body = await pull(email, 'after=0&limit=500');
    expect(body.items).toHaveLength(100);
    expect(body.next).toBe(true);
  });

  it.each([
    ['a negative after', 'after=-1'],
    ['a decimal after', 'after=1.5'],
    ['limit 0', 'limit=0'],
    ['a word as limit', 'limit=abc'],
    ['only=records', 'only=records'],
    ['an empty only', 'only='],
  ])('answers 400 paging for %s and writes nothing', async (_name, query) => {
    const email = `refused-${query.replace(/\W/g, '')}@sprinkles.test`;
    const response = await call(`/api/changes?${query}`, { email });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'paging' });
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM makers WHERE email = ?1').bind(email).first()).n).toBe(0);
  });
});

describe('two makers', () => {
  it('each see only their own records and kept copies', async () => {
    await pull('mine-pull@sprinkles.test');
    await pull('theirs-pull@sprinkles.test');
    await addKept(await makerId('mine-pull@sprinkles.test'), 'mine-k', 40, { body: '{"mine":1}' });
    await addKept(await makerId('theirs-pull@sprinkles.test'), 'theirs-k', 40, { body: '{"theirs":1}' });
    const mine = await pull('mine-pull@sprinkles.test');
    const theirs = await pull('theirs-pull@sprinkles.test');
    expect(mine.items.filter((entry) => entry.kind === 'kept').map((entry) => entry.keptId)).toEqual(['mine-k']);
    expect(theirs.items.filter((entry) => entry.kind === 'kept').map((entry) => entry.keptId)).toEqual(['theirs-k']);
  });

  it('each see only their own kept copies on the kept-only page', async () => {
    await pull('mine-only@sprinkles.test');
    await pull('theirs-only@sprinkles.test');
    await addKept(await makerId('mine-only@sprinkles.test'), 'mine-k', 40);
    await addKept(await makerId('theirs-only@sprinkles.test'), 'theirs-k', 41);
    expect((await pull('mine-only@sprinkles.test', 'after=0&only=kept')).items.map((entry) => entry.keptId)).toEqual(['mine-k']);
    expect((await pull('theirs-only@sprinkles.test', 'after=0&only=kept')).items.map((entry) => entry.keptId)).toEqual(['theirs-k']);
  });
});

describe('only=kept', () => {
  it('answers the kept copies only, in seq order, with the cursor at the last', async () => {
    const email = 'only-kept@sprinkles.test';
    await pull(email);
    const id = await makerId(email);
    await addKept(id, 'late', 40);
    await addKept(id, 'early', 12);
    const body = await pull(email, 'after=0&limit=100&only=kept');
    expect(body.items.map((entry) => [entry.kind, entry.keptId, entry.seq])).toEqual([
      ['kept', 'early', 12],
      ['kept', 'late', 40],
    ]);
    expect(body.cursor).toBe(40);
    expect(body.next).toBe(false);
  });

  it('pages with a limit of 1 in two pages', async () => {
    const email = 'only-kept-paged@sprinkles.test';
    await pull(email);
    const id = await makerId(email);
    await addKept(id, 'a', 12);
    await addKept(id, 'b', 40);
    const first = await pull(email, 'after=0&limit=1&only=kept');
    expect(first.items.map((entry) => entry.keptId)).toEqual(['a']);
    expect(first).toMatchObject({ cursor: 12, next: true });
    const second = await pull(email, `after=${first.cursor}&limit=1&only=kept`);
    expect(second.items.map((entry) => entry.keptId)).toEqual(['b']);
    expect(second).toMatchObject({ cursor: 40, next: false });
  });
});

describe('the method of a route', () => {
  // Plan 17-05 moved Allow from 'GET' to 'GET, POST' on purpose: /api/changes takes a send now.
  it("answers PUT /api/changes with 405 and Allow 'GET, POST'", async () => {
    const response = await call('/api/changes', { email: 'put-changes@sprinkles.test', method: 'PUT' });
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('GET, POST');
  });

  it('still answers POST /api/state with 405 and Allow GET', async () => {
    const response = await call('/api/state', { email: 'post-state@sprinkles.test', method: 'POST' });
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('GET');
  });
});

// env.DB wrapped so a test can count D1 calls: one per db.batch and one per statement run on its own
// (first, all, run or raw). A statement that is only prepared or bound is not a call; the statements of a
// batch are not counted apart from the batch.
function counting(db) {
  const log = { calls: 0, sql: [] };
  const wrap = (statement, sql) => ({
    real: statement,
    bind: (...values) => wrap(statement.bind(...values), sql),
    first: (...args) => (log.calls++, log.sql.push(sql), statement.first(...args)),
    all: (...args) => (log.calls++, log.sql.push(sql), statement.all(...args)),
    run: (...args) => (log.calls++, log.sql.push(sql), statement.run(...args)),
    raw: (...args) => (log.calls++, log.sql.push(sql), statement.raw(...args)),
  });
  return {
    log,
    prepare: (sql) => wrap(db.prepare(sql), sql),
    batch: (statements) => (log.calls++, log.sql.push('batch'), db.batch(statements.map((statement) => statement.real))),
  };
}

describe('the preamble is one D1 call', () => {
  it('makes exactly 2 calls for a seeded maker\'s GET /api/changes: the preamble batch and the page', async () => {
    await pull('warm-changes@sprinkles.test');
    const db = counting(env.DB);
    const response = await call('/api/changes?after=0&limit=10', { email: 'warm-changes@sprinkles.test', db });
    expect(response.status).toBe(200);
    expect((await response.json()).items).toHaveLength(10);
    expect(db.log.calls).toBe(2);
    expect(db.log.sql[0]).toBe('batch');
  });

  it('makes exactly 3 calls for a seeded maker\'s GET /api/state: the preamble batch and its two reads', async () => {
    await pull('warm-state@sprinkles.test');
    const db = counting(env.DB);
    const response = await call('/api/state', { email: 'warm-state@sprinkles.test', db });
    expect(await response.json()).toEqual({ dataVersion: DATA_VERSION, seq: 39, total: 39 });
    expect(db.log.calls).toBe(3);
  });

  it('still makes the maker row and writes the seed once for a new maker', async () => {
    const email = 'new-maker-pull@sprinkles.test';
    const db = counting(env.DB);
    const response = await call('/api/changes?after=0&limit=100', { email, db });
    expect((await response.json()).items).toHaveLength(39);
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM makers WHERE email = ?1').bind(email).first()).n).toBe(1);
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM records WHERE maker_id = ?1').bind(await makerId(email)).first()).n).toBe(39);
    expect(db.log.sql.filter((sql) => /^\s*INSERT INTO makers/i.test(sql))).toHaveLength(1);
    // The second request is a warm one: two calls, no write.
    const warm = counting(env.DB);
    await call('/api/changes?after=0&limit=100', { email, db: warm });
    expect(warm.log.calls).toBe(2);
  });
});

describe('every refusal keeps its status and its place in the order', () => {
  const cases = [
    ['no sign-in is 403 with no D1 call', '/api/changes', { version: null }, 403, 0],
    ['a missing data version header is 400 with no D1 call', '/api/changes', { email: 'order-a@sprinkles.test', version: null }, 400, 0],
    ['a data version behind is 426 with no D1 call', '/api/changes', { email: 'order-b@sprinkles.test', version: '2' }, 426, 0],
    // Plan 17-05: POST is the route's own now, so the wrong method here is PUT.
    ['a wrong method is 405 with no D1 call', '/api/changes', { email: 'order-c@sprinkles.test', method: 'PUT' }, 405, 0],
    ['a wrong method on a path that is no route is 405 with no D1 call', '/api/nothing', { email: 'order-d@sprinkles.test', method: 'DELETE' }, 405, 0],
    ['an unknown path is 404 after the one preamble batch', '/api/nothing', { email: 'order-e@sprinkles.test' }, 404, 1],
    ['bad paging is 400 after the one preamble batch', '/api/changes?after=-1', { email: 'order-f@sprinkles.test' }, 400, 1],
  ];
  it.each(cases)('%s', async (_name, path, options, status, calls) => {
    const db = counting(env.DB);
    const response = await call(path, { ...options, db });
    expect(response.status).toBe(status);
    expect(db.log.calls).toBe(calls);
  });

  it('answers 503 updating from the preamble when the central version differs, before the route', async () => {
    const db = counting(env.DB);
    const response = await handleApi(
      new Request('https://x.test/api/nothing', { headers: { 'cf-access-jwt-assertion': await sign('order-g@sprinkles.test'), 'x-sprinkles-data-version': '2' } }),
      { DB: db },
      { ...OPTIONS, dataVersion: 2 },
    );
    expect(response.status).toBe(503);
    expect(db.log.calls).toBe(1);
  });
});
