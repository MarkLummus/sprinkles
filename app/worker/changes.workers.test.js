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
