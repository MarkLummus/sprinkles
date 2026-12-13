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
