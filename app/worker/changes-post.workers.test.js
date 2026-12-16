// Phase 17, STORE-01, SYNC-03, CLASH-01 to CLASH-03: POST /api/changes in workerd against a local D1.
// handleApi is called with a locally signed token, as changes.workers.test.js does. D1 rows persist between
// the tests of one file, so every test uses a maker (an email) of its own.
import { env } from 'cloudflare:workers';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import { handleApi } from './api.js';
import { DATA_VERSION } from './dataVersion.js';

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

async function call(path, { email, method = 'GET', db = env.DB, body, type = 'application/json' } = {}) {
  const headers = { 'cf-access-jwt-assertion': await sign(email), 'x-sprinkles-data-version': String(DATA_VERSION) };
  if (type !== null) headers['content-type'] = type;
  const init = { method, headers };
  if (body !== undefined) init.body = typeof body === 'string' ? body : JSON.stringify(body);
  return handleApi(new Request(`https://x.test${path}`, init), { DB: db }, OPTIONS);
}

// One change as the device sends it: body and base as JSON text.
const change = (opKey, tbl, body, { baseRev = 0, base = null, madeFrom } = {}) => ({
  opKey,
  tbl,
  id: body.id,
  baseRev,
  base: base === null ? null : JSON.stringify(base),
  body: JSON.stringify(body),
  ...(madeFrom ? { madeFrom: { versionId: madeFrom.versionId, body: JSON.stringify(madeFrom.body) } } : {}),
});

const send = async (email, changes, clears = [], options = {}) => call('/api/changes', { email, method: 'POST', body: { changes, clears }, ...options });
const pull = async (email, query = 'after=0&limit=100') => (await call(`/api/changes?${query}`, { email })).json();

describe('the tracer: one new recipe sent end to end', () => {
  it('answers applied with rev 1 and seq 40, and the next GET /api/changes?after=39 returns it', async () => {
    const email = 'tracer-send@sprinkles.test';
    const recipe = { id: 'r-tracer', name: 'Tracer ice cream' };
    const response = await send(email, [change('op-tracer-1', 'recipes', recipe)]);
    expect(response.status).toBe(200);
    const answer = await response.json();
    expect(answer.dataVersion).toBe(DATA_VERSION);
    expect(answer.results).toEqual([{ opKey: 'op-tracer-1', outcome: 'applied', rev: 1, seq: 40 }]);
    expect(answer.clears).toEqual([]);

    const pulled = await pull(email, 'after=39');
    expect(pulled.items).toEqual([{ kind: 'record', tbl: 'recipes', id: 'r-tracer', rev: 1, seq: 40, body: JSON.stringify(recipe) }]);
  });
});
