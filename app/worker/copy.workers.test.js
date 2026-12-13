// Plan 16-08: GET /api/copy and the maker's seed in workerd against a local D1 (STORE-02, SIGN-03).
// D1 rows persist between the tests of one file, so every test uses a maker (an email) of its own.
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
  new SignJWT({ email })
    .setProtectedHeader({ alg: 'RS256', kid: KID })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(privateKey);

async function call(path, email) {
  const headers = { 'cf-access-jwt-assertion': await sign(email), 'x-sprinkles-data-version': String(DATA_VERSION) };
  return handleApi(new Request(`https://x.test${path}`, { headers }), { DB: env.DB }, OPTIONS);
}

const page = async (email, after, limit) => {
  const response = await call(`/api/copy?after=${after}&limit=${limit}`, email);
  expect(response.status).toBe(200);
  return response.json();
};

const makerId = async (email) => (await env.DB.prepare('SELECT maker_id FROM makers WHERE email = ?1').bind(email).first()).maker_id;

describe('a new maker\'s first request seeds the central copy', () => {
  it('answers the whole seed in one page: 39 records, seq 1 to 39, next false', async () => {
    const body = await page('whole@sprinkles.test', 0, 200);
    expect(SEED_RECORDS).toHaveLength(39);
    expect(body.dataVersion).toBe(DATA_VERSION);
    expect(body.total).toBe(39);
    expect(body.records).toHaveLength(39);
    expect(body.records.map((record) => record.seq)).toEqual(Array.from({ length: 39 }, (_, index) => index + 1));
    const count = (tbl) => body.records.filter((record) => record.tbl === tbl).length;
    expect([count('recipes'), count('versions'), count('batches')]).toEqual([8, 19, 12]);
    expect(body.cursor).toBe(39);
    expect(body.next).toBe(false);
  });

  it('answers the seed in the order of SEED_RECORDS, each record\'s body as stored', async () => {
    const body = await page('order@sprinkles.test', 0, 200);
    expect(body.records.map(({ tbl, id, rev, body: text }) => ({ tbl, id, rev, body: text }))).toEqual(
      SEED_RECORDS.map(({ tbl, id, body: text }) => ({ tbl, id, rev: 1, body: text })),
    );
    for (const record of body.records) expect(JSON.parse(record.body).id).toBe(record.id);
  });

  it('pages 39 records with a limit of 10 with no gap and no repeat', async () => {
    const seen = [];
    let after = 0;
    let pages = 0;
    for (;;) {
      const body = await page('paging@sprinkles.test', after, 10);
      pages += 1;
      expect(body.total).toBe(39);
      expect(body.records.length).toBeLessThanOrEqual(10);
      seen.push(...body.records.map((record) => record.seq));
      after = body.cursor;
      if (!body.next) break;
      expect(body.records).toHaveLength(10);
    }
    expect(pages).toBe(4);
    expect(seen).toEqual(Array.from({ length: 39 }, (_, index) => index + 1));
  });

  it('seeds on the first request whatever the route: /api/state first, then /api/copy', async () => {
    const state = await (await call('/api/state', 'state-first@sprinkles.test')).json();
    expect(state).toEqual({ dataVersion: DATA_VERSION, seq: 39, total: 39 });
    const body = await page('state-first@sprinkles.test', 0, 200);
    expect(body.records).toHaveLength(39);
  });

  it('answers an empty page past the end, with the cursor where it was', async () => {
    const body = await page('past@sprinkles.test', 39, 10);
    expect(body).toMatchObject({ total: 39, records: [], cursor: 39, next: false });
  });

  it('defaults after to 0 and limit to 100 when they are left out', async () => {
    const body = await (await call('/api/copy', 'defaults@sprinkles.test')).json();
    expect(body.records).toHaveLength(39);
    expect(body.cursor).toBe(39);
  });
});

describe('two makers', () => {
  it('each get their own 39 records under their own maker_id', async () => {
    await call('/api/state', 'dev@sprinkles.test');
    await call('/api/state', 'other@sprinkles.test');
    const dev = await makerId('dev@sprinkles.test');
    const other = await makerId('other@sprinkles.test');
    expect(dev).not.toBe(other);
    const rows = async (id) => (await env.DB.prepare('SELECT tbl, id, seq FROM records WHERE maker_id = ?1 ORDER BY seq').bind(id).all()).results;
    const devRows = await rows(dev);
    const otherRows = await rows(other);
    expect(devRows).toHaveLength(39);
    expect(otherRows).toEqual(devRows);
    const total = await env.DB.prepare('SELECT COUNT(*) AS n FROM records WHERE maker_id IN (?1, ?2)').bind(dev, other).first();
    expect(total.n).toBe(78);
  });

  it('a record changed in one maker\'s copy does not change the other\'s', async () => {
    const mine = await page('change-mine@sprinkles.test', 0, 200);
    await page('change-theirs@sprinkles.test', 0, 200);
    const target = mine.records[0];
    await env.DB.prepare("UPDATE records SET body = '{\"changed\":true}', rev = 2 WHERE maker_id = ?1 AND tbl = ?2 AND id = ?3")
      .bind(await makerId('change-mine@sprinkles.test'), target.tbl, target.id)
      .run();

    const after = await page('change-mine@sprinkles.test', 0, 200);
    expect(after.records[0]).toMatchObject({ id: target.id, rev: 2, body: '{"changed":true}' });
    const theirs = await page('change-theirs@sprinkles.test', 0, 200);
    expect(theirs.records[0]).toEqual(target);
  });

  it('reads the email lowercased, so Dev@Sprinkles.test reaches dev\'s copy', async () => {
    await call('/api/state', 'case-dev@sprinkles.test');
    const lower = await page('case-dev@sprinkles.test', 0, 200);
    const mixed = await page('Case-Dev@Sprinkles.Test', 0, 200);
    expect(mixed).toEqual(lower);
    const makers = await env.DB.prepare("SELECT COUNT(*) AS n FROM makers WHERE email LIKE 'case-dev@%'").first();
    expect(makers.n).toBe(1);
  });

  it('a second maker with no records gets the seed and none of the first maker\'s records', async () => {
    const first = await page('first-owner@sprinkles.test', 0, 200);
    const firstId = await makerId('first-owner@sprinkles.test');
    await env.DB.prepare("INSERT INTO records (maker_id, tbl, id, rev, seq, body, updated_at) VALUES (?1, 'recipes', 'only-first', 1, 40, '{}', '2026-12-13T00:00:00.000Z')")
      .bind(firstId)
      .run();
    const second = await page('second-owner@sprinkles.test', 0, 200);
    expect(second.records.map((record) => record.id)).toEqual(first.records.map((record) => record.id));
    expect(second.records.some((record) => record.id === 'only-first')).toBe(false);
    expect(second.total).toBe(39);
  });
});

describe('paging that is refused', () => {
  it('clamps a limit above 200 to 200', async () => {
    const maker = 'clamp@sprinkles.test';
    await call('/api/state', maker);
    const id = await makerId(maker);
    const rows = Array.from({ length: 250 }, (_, index) => index + 1000);
    await env.DB.batch([
      ...rows.map((n) =>
        env.DB.prepare("INSERT INTO records (maker_id, tbl, id, rev, seq, body, updated_at) VALUES (?1, 'recipes', ?2, 1, ?3, '{}', '2026-12-13T00:00:00.000Z')").bind(id, `bulk-${n}`, n),
      ),
    ]);
    const body = await page(maker, 0, 5000);
    expect(body.records).toHaveLength(200);
    expect(body.next).toBe(true);
    expect(body.total).toBe(39 + 250);
  });

  it.each([
    ['limit 0', 'after=0&limit=0'],
    ['a negative limit', 'after=0&limit=-5'],
    ['a decimal limit', 'after=0&limit=2.5'],
    ['a word as limit', 'after=0&limit=ten'],
    ['an empty limit', 'after=0&limit='],
    ['a negative after', 'after=-1&limit=10'],
    ['a decimal after', 'after=1.5&limit=10'],
    ['a word as after', 'after=first&limit=10'],
    ['an empty after', 'after=&limit=10'],
    ['a number too large to be exact', 'after=99999999999999999999&limit=10'],
  ])('answers 400 paging for %s and writes nothing', async (_name, query) => {
    const email = `refused-${query.replace(/\W/g, '')}@sprinkles.test`;
    const response = await call(`/api/copy?${query}`, email);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'paging' });
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM makers WHERE email = ?1').bind(email).first()).n).toBe(0);
  });
});
