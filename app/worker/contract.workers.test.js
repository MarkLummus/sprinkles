// Plan 16-08, Task 3: the Worker answers every case of the one written /api contract (tests/api-contract.js,
// plan 16-09) with the contract's status, error word, named headers and body keys, so the fake central
// store the device tests use and the real Worker speak one protocol. Where they disagree, the Worker is
// fixed; the contract is not edited here.
import { env } from 'cloudflare:workers';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import { API_CONTRACT, API_SEQUENCES } from '../tests/api-contract.js';
import { handleApi } from './api.js';
import { DATA_VERSION } from './dataVersion.js';

const ISSUER = 'https://team.example.test';
const AUDIENCE = 'a'.repeat(64);
const KID = 'test-key';

const { publicKey, privateKey } = await generateKeyPair('RS256');
const KEYS = createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), kid: KID, alg: 'RS256', use: 'sig' }] });

const sign = (email) =>
  new SignJWT({ email })
    .setProtectedHeader({ alg: 'RS256', kid: KID })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(privateKey);

// The data version header a case asks for, as the contract names it, given the version the Worker holds.
const versionHeader = (asked, held) => ({ current: String(held), ahead: String(held + 1), 0: '0', missing: null })[asked];

// A D1 whose every call throws, for the contract's database 'throws' case.
const THROWING_DB = {
  prepare() {
    throw new Error('database unavailable');
  },
  batch() {
    throw new Error('database unavailable');
  },
};

// What a POST case sends: a string as it is, any other value as JSON text (so the raw 'nope' is not
// stringified twice).
const bodyText = (body) => (typeof body === 'string' ? body : JSON.stringify(body));

// One request of a case as a signed request for the maker of `email`. A body is sent with its Content-Type
// (the case's contentType, else application/json).
async function ask(email, { request, given = {} }) {
  // 'differs': central_meta holds a number unlike the Worker's, so the Worker answers 503. The local D1
  // holds the real data version, so the Worker is told it is one ahead.
  const held = given.centralDataVersion === 'differs' ? DATA_VERSION + 1 : DATA_VERSION;
  const headers = {};
  if (request.signedIn) headers['cf-access-jwt-assertion'] = await sign(email);
  const version = versionHeader(request.dataVersion, held);
  if (version !== null) headers['x-sprinkles-data-version'] = version;
  const init = { method: request.method, headers };
  if (request.body !== undefined) {
    headers['content-type'] = request.contentType ?? 'application/json';
    init.body = bodyText(request.body);
  }

  const options = { keys: KEYS, issuer: ISSUER, audience: AUDIENCE, dataVersion: held };
  const db = given.database === 'throws' ? THROWING_DB : env.DB;
  return handleApi(new Request(`https://x.test${request.path}`, init), { DB: db }, options);
}

const answerCase = (name, contract) => ask(`contract-${name}@sprinkles.test`, contract);

describe('the Worker answers the written /api contract', () => {
  it('has the contract cases this test was written for', () => {
    expect(Object.keys(API_CONTRACT).length).toBeGreaterThanOrEqual(13);
  });

  describe.each(Object.entries(API_CONTRACT))('%s', (name, contract) => {
    it('answers the contract\'s status, error word, headers and body keys', async () => {
      const response = await answerCase(name, contract);
      expect(response.status).toBe(contract.status);
      for (const [header, value] of Object.entries(contract.headers)) {
        expect(response.headers.get(header), `header ${header}`).toBe(value);
      }
      const text = await response.text();
      const body = text === '' ? null : JSON.parse(text);
      if (contract.bodyKeys !== null || contract.error !== null) expect(body).not.toBeNull();
      if (contract.error !== null) expect(body.error).toBe(contract.error);
      if (contract.bodyKeys !== null) expect(Object.keys(body).sort()).toEqual(contract.bodyKeys);
      if (contract.extra?.reason !== undefined) expect(body.reason).toBe(contract.extra.reason);
      if (contract.extra?.dataVersion === 'central') expect(body.dataVersion).toBe(DATA_VERSION);
      if (contract.recordKeys !== undefined) {
        expect(body.records.length).toBeGreaterThan(0);
        for (const record of body.records) expect(Object.keys(record).sort()).toEqual(contract.recordKeys);
      }
      if (contract.itemKeys !== undefined) {
        expect(body.items.length).toBeGreaterThan(0);
        for (const item of body.items) expect(Object.keys(item).sort()).toEqual(contract.itemKeys);
      }
      if (contract.outcomes !== undefined) expect(body.results.map((result) => result.outcome)).toEqual(contract.outcomes);
      if (contract.resultKeys !== undefined) for (const result of body.results) expect(Object.keys(result).sort()).toEqual(contract.resultKeys);
      if (contract.results !== undefined) expect(body.results).toEqual(contract.results);
      if (contract.clears !== undefined) expect(body.clears).toEqual(contract.clears);
    });
  });
});

describe('the Worker answers the written sequence cases (K39)', () => {
  it('has the six sequence cases', () => {
    expect(API_SEQUENCES.map((one) => one.name)).toEqual(['changesClash', 'changesLateBatch', 'changesLateChild', 'changesRestore', 'changesRestoreByNextVersion', 'changesMerged']);
  });

  describe.each(API_SEQUENCES.map((one) => [one.name, one]))('%s', (name, sequence) => {
    it('gives every step the written outcomes, kept ids and bodies, for one fresh maker', async () => {
      const email = `contract-sequence-${name}@sprinkles.test`;
      for (const [index, step] of sequence.steps.entries()) {
        const response = await ask(email, { request: step.request });
        const body = await response.json();
        const at = `step ${index + 1}`;
        expect(response.status, at).toBe(step.status);
        if (step.results !== undefined) {
          expect(body.results.map((result) => result.outcome), at).toEqual(step.results.map((want) => want.outcome));
          step.results.forEach((want, place) => {
            const got = body.results[place];
            expect(got.keptIds?.length ?? 0, `${at} result ${place + 1} keptIds`).toBe(want.keptIds);
            if (want.body !== undefined) expect(JSON.parse(got.body), `${at} result ${place + 1} body`).toEqual(want.body);
          });
        }
        if (step.count !== undefined) expect(body.items.length, `${at} count`).toBe(step.count);
        for (const want of step.items ?? []) {
          const found = body.items.some((item) => {
            try {
              expect({ ...item, body: JSON.parse(item.body) }).toMatchObject(want);
              return true;
            } catch {
              return false;
            }
          });
          expect(found, `${at} holds ${JSON.stringify(want)}`).toBe(true);
        }
      }
    });
  });
});
