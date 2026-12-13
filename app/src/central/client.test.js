// The app's one network module, tested with no network: a client is built over the fake central store
// (tests/fake-central.js), which is itself held to the written contract (tests/api-contract.js).
import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { DATA_VERSION } from '../domain/dataVersion.js';
import { API_CONTRACT } from '../../tests/api-contract.js';
import { fakeCentral } from '../../tests/fake-central.js';
import { createClient } from './client.js';

const clientOver = (options = {}, timeoutMs = 50) => createClient({ transport: fakeCentral(options), timeoutMs });

describe('the client names every way a request can end', () => {
  it('returns the JSON of a 200', async () => {
    const answer = await clientOver().getState();
    expect(answer).toEqual({ ok: true, data: { dataVersion: DATA_VERSION, seq: 39, total: 39 } });
  });

  it('a TypeError from the transport is offline', async () => {
    expect(await clientOver({ offline: true }).getState()).toEqual({ ok: false, kind: 'offline' });
  });

  it('a stalled answer past the injected timeout is offline', async () => {
    expect(await clientOver({ stall: true }, 20).getState()).toEqual({ ok: false, kind: 'offline' });
  });

  it('an opaque redirect is signedOut and its body is never read as data', async () => {
    expect(await clientOver({ redirect: true }).getState()).toEqual({ ok: false, kind: 'signedOut' });
  });

  it('426 is tooOld and carries the central data version', async () => {
    expect(await clientOver({ dataVersion: DATA_VERSION + 1 }).getState()).toEqual({ ok: false, kind: 'tooOld', dataVersion: DATA_VERSION + 1 });
  });

  it('503 is updating', async () => {
    expect(await clientOver({ centralDataVersion: DATA_VERSION + 1 }).getState()).toEqual({ ok: false, kind: 'updating' });
  });

  it('a 200 with an HTML body is failed', async () => {
    expect(await clientOver({ nonJson: true }).getState()).toEqual({ ok: false, kind: 'failed' });
  });

  it("the Worker's 403 signin is failed, never offline (a wrong sign-in setup is not a connection problem)", async () => {
    expect(await clientOver({ signedIn: false }).getState()).toEqual({ ok: false, kind: 'failed' });
  });

  it('a 500 is failed', async () => {
    expect(await clientOver({ database: 'throws' }).getState()).toEqual({ ok: false, kind: 'failed' });
  });
});

describe('what a request carries', () => {
  it('is a same-origin GET with the data version, manual redirect, no cache and an abort signal', async () => {
    const seen = [];
    const spy = async (path, init) => {
      seen.push({ path, init });
      return fakeCentral()(path, init);
    };
    const client = createClient({ transport: spy });
    await client.getState();
    await client.getCopyPage({ after: 10, limit: 20 });

    expect(seen.map((call) => call.path)).toEqual(['/api/state', '/api/copy?after=10&limit=20']);
    for (const { init } of seen) {
      expect(init).toMatchObject({
        method: 'GET',
        headers: { 'X-Sprinkles-Data-Version': String(DATA_VERSION) },
        redirect: 'manual',
        credentials: 'same-origin',
        cache: 'no-store',
      });
      expect(init.signal).toBeInstanceOf(AbortSignal);
    }
  });

  it('refuses an after or limit that is not a whole number, a caller bug, before any request', () => {
    const transport = vi.fn();
    const client = createClient({ transport });
    for (const query of [{ after: -1, limit: 10 }, { after: 0, limit: 1.5 }, { after: '0', limit: 10 }, { after: 0, limit: undefined }]) {
      expect(() => client.getCopyPage(query)).toThrow(TypeError);
    }
    expect(transport).not.toHaveBeenCalled();
  });
});

describe("the app's own client is made on the first call, never at import", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('importing the module makes no request; the first getState uses the global request function with a same-origin /api/ path', async () => {
    const globalFetch = vi.fn(async (path, init) => fakeCentral()(path, init));
    vi.stubGlobal('fetch', globalFetch);
    vi.resetModules();
    const own = await import('./client.js');
    expect(globalFetch).not.toHaveBeenCalled();

    const answer = await own.getState();

    expect(answer.ok).toBe(true);
    expect(globalFetch).toHaveBeenCalledTimes(1);
    expect(globalFetch.mock.calls[0][0]).toBe('/api/state');
    await own.getCopyPage({ after: 0, limit: 5 });
    expect(globalFetch.mock.calls[1][0]).toBe('/api/copy?after=0&limit=5');
  });
});

// The fake central store answers each case it serves as the written contract says, so the device tests
// and the Worker (plan 16-08) speak one protocol.
describe('the fake central store keeps the contract in tests/api-contract.js', () => {
  const headerFor = { current: String(DATA_VERSION), ahead: String(DATA_VERSION + 1), 0: '0' };

  it('holds the contract as plain data with no import', () => {
    expect(Object.keys(API_CONTRACT).length).toBeGreaterThanOrEqual(10);
    const text = readFileSync(new URL('../../tests/api-contract.js', import.meta.url), 'utf8');
    expect(text).not.toMatch(/^\s*import\b/m);
  });

  it.each(Object.entries(API_CONTRACT))('answers the case %s', async (_name, contract) => {
    const { request, given, status, error, headers, bodyKeys, recordKeys, extra } = contract;
    const central = fakeCentral({
      signedIn: request.signedIn,
      centralDataVersion: given.centralDataVersion === 'differs' ? DATA_VERSION + 1 : DATA_VERSION,
      database: given.database ?? 'works',
    });
    const sent = { method: request.method, headers: {} };
    if (request.dataVersion !== 'missing') sent.headers['X-Sprinkles-Data-Version'] = headerFor[request.dataVersion];

    const response = await central(request.path, sent);
    const body = await response.json();

    expect(response.status).toBe(status);
    for (const [name, value] of Object.entries(headers)) expect(response.headers.get(name), name).toBe(value);
    if (error !== null) expect(body.error).toBe(error);
    if (bodyKeys !== null) expect(Object.keys(body).sort()).toEqual(bodyKeys);
    if (recordKeys) {
      expect(body.records.length).toBeGreaterThan(0);
      for (const record of body.records) expect(Object.keys(record).sort()).toEqual(recordKeys);
    }
    if (extra?.reason) expect(body.reason).toBe(extra.reason);
    if (extra?.dataVersion === 'central') expect(body.dataVersion).toBe(DATA_VERSION);
  });
});
