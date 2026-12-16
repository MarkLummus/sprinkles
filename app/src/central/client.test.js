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

// ---- plan 17-07: getChanges and postChanges ----

const sentChange = (opKey, tbl, body, extra = {}) => ({ opKey, tbl, id: body.id, baseRev: 0, base: null, body: JSON.stringify(body), ...extra });
const recipe = (id) => ({ id, name: `Recipe ${id}` });

// A transport that gives the fake's answer to the client after `edit` has changed the JSON it holds.
const altered = (central, edit) => async (path, init) => {
  const response = await central(path, init);
  if (response.status !== 200) return response;
  return new Response(JSON.stringify(edit(await response.json(), path)), { status: 200, headers: { 'Content-Type': 'application/json' } });
};

const answering = (status, text, type = 'application/json') => async () => new Response(text, { status, headers: { 'Content-Type': type } });

describe('getChanges pulls a page of changes through the one network module', () => {
  it('returns a first page of records from the fake', async () => {
    const answer = await clientOver().getChanges({ after: 0, limit: 25 });
    expect(answer.ok).toBe(true);
    expect(answer.data.items).toHaveLength(25);
    expect(answer.data.next).toBe(true);
    expect(answer.data.cursor).toBe(25);
    expect(answer.data.items.every((item) => item.kind === 'record')).toBe(true);
  });

  it('asks only=kept for kept copies alone and gets an empty page when the store holds none', async () => {
    const seen = [];
    const spy = async (path, init) => {
      seen.push(path);
      return fakeCentral()(path, init);
    };
    const answer = await createClient({ transport: spy }).getChanges({ after: 0, limit: 100, only: 'kept' });
    expect(seen).toEqual(['/api/changes?after=0&limit=100&only=kept']);
    expect(answer).toEqual({ ok: true, data: { dataVersion: DATA_VERSION, items: [], cursor: 0, next: false } });
  });

  it('refuses an after or limit that is not a whole number, or an only other than kept, a caller bug, before any request', () => {
    const transport = vi.fn();
    const client = createClient({ transport });
    for (const query of [{ after: -1, limit: 10 }, { after: 0, limit: 1.5 }, { after: '0', limit: 10 }, { after: 0, limit: 10, only: 'records' }]) {
      expect(() => client.getChanges(query)).toThrow(TypeError);
    }
    expect(transport).not.toHaveBeenCalled();
  });

  it('names the same failures as getState: offline, signedOut, tooOld, updating, failed', async () => {
    const query = { after: 0, limit: 25 };
    expect(await clientOver({ offline: true }).getChanges(query)).toEqual({ ok: false, kind: 'offline' });
    expect(await clientOver({ redirect: true }).getChanges(query)).toEqual({ ok: false, kind: 'signedOut' });
    expect(await clientOver({ dataVersion: DATA_VERSION + 1 }).getChanges(query)).toEqual({ ok: false, kind: 'tooOld', dataVersion: DATA_VERSION + 1 });
    expect(await clientOver({ centralDataVersion: DATA_VERSION + 1 }).getChanges(query)).toEqual({ ok: false, kind: 'updating' });
    expect(await clientOver({ signedIn: false }).getChanges(query)).toEqual({ ok: false, kind: 'failed' });
  });

  it('answers failed for a page whose envelope is wrong: a string rev, a missing cursor, a non-boolean next, an item of no kind (K40)', async () => {
    const query = { after: 0, limit: 5 };
    const bad = [
      (page) => ({ ...page, items: [{ ...page.items[0], rev: '2' }] }),
      (page) => ({ ...page, cursor: undefined }),
      (page) => ({ ...page, dataVersion: '1' }),
      (page) => ({ ...page, next: 'yes' }),
      (page) => ({ ...page, items: 'none' }),
      (page) => ({ ...page, items: [{ ...page.items[0], kind: 'other' }] }),
      (page) => ({ ...page, items: [{ ...page.items[0], body: { not: 'text' } }] }),
      (page) => ({ ...page, items: [{ kind: 'kept', keptId: 'k', tbl: 'versions', id: 'v', why: 'clash', seq: 3, body: '{}' }] }),
    ];
    for (const edit of bad) {
      const client = createClient({ transport: altered(fakeCentral(), edit) });
      expect(await client.getChanges(query)).toEqual({ ok: false, kind: 'failed' });
    }
    const good = createClient({ transport: altered(fakeCentral(), (page) => ({ ...page, items: [{ kind: 'kept', keptId: 'k', tbl: 'versions', id: 'v', why: 'clash', seq: 3, body: '{}', clearedAt: null }] })) });
    expect((await good.getChanges(query)).ok).toBe(true);
  });
});

describe('postChanges sends through the one network module', () => {
  it('sends a POST with Content-Type application/json and the JSON text, and answers ok with the data', async () => {
    const seen = [];
    const spy = async (path, init) => {
      seen.push({ path, init });
      return central(path, init);
    };
    const central = fakeCentral();
    const changes = [sentChange('op-1', 'recipes', recipe('r-1'))];
    const answer = await createClient({ transport: spy }).postChanges({ changes, clears: [] });

    expect(answer.ok).toBe(true);
    expect(answer.data.results).toEqual([{ opKey: 'op-1', outcome: 'applied', rev: 1, seq: 40 }]);
    expect(seen).toHaveLength(1);
    expect(seen[0].path).toBe('/api/changes');
    expect(seen[0].init).toMatchObject({
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Sprinkles-Data-Version': String(DATA_VERSION) },
      body: JSON.stringify({ changes, clears: [] }),
      redirect: 'manual',
      credentials: 'same-origin',
      cache: 'no-store',
    });
  });

  it('refuses changes or clears that are not arrays, a caller bug, before any request', () => {
    const transport = vi.fn();
    const client = createClient({ transport });
    for (const sent of [{ changes: 'x', clears: [] }, { changes: [], clears: undefined }, {}]) {
      expect(() => client.postChanges(sent)).toThrow(TypeError);
    }
    expect(transport).not.toHaveBeenCalled();
  });

  it('answers updating for a 503 whose body is JSON with error updating', async () => {
    expect(await clientOver({ centralDataVersion: DATA_VERSION + 1 }).postChanges({ changes: [], clears: [] })).toEqual({ ok: false, kind: 'updating' });
    expect(await createClient({ transport: answering(503, JSON.stringify({ error: 'updating' })) }).postChanges({ changes: [], clears: [] })).toEqual({ ok: false, kind: 'updating' });
  });

  it("answers failed for a 503 with Cloudflare's HTML page (Error 1102) and for the Worker's busy", async () => {
    const html = answering(503, '<html><body>Error 1102 Worker exceeded resource limits</body></html>', 'text/html');
    expect(await createClient({ transport: html }).postChanges({ changes: [], clears: [] })).toEqual({ ok: false, kind: 'failed' });
    expect(await createClient({ transport: answering(503, JSON.stringify({ error: 'busy' })) }).postChanges({ changes: [], clears: [] })).toEqual({ ok: false, kind: 'failed' });
    expect(await createClient({ transport: answering(503, '') }).getState()).toEqual({ ok: false, kind: 'failed' });
  });

  it('keeps the other kinds: an opaque redirect is signedOut, a lost connection offline, a 403 signin failed', async () => {
    const sent = { changes: [], clears: [] };
    expect(await clientOver({ redirect: true }).postChanges(sent)).toEqual({ ok: false, kind: 'signedOut' });
    expect(await clientOver({ offline: true }).postChanges(sent)).toEqual({ ok: false, kind: 'offline' });
    expect(await clientOver({ signedIn: false }).postChanges(sent)).toEqual({ ok: false, kind: 'failed' });
    expect(await clientOver({ dataVersion: DATA_VERSION + 1 }).postChanges(sent)).toEqual({ ok: false, kind: 'tooOld', dataVersion: DATA_VERSION + 1 });
  });

  it('answers failed for an answer with one result fewer than the changes sent (K40)', async () => {
    const changes = [sentChange('op-1', 'recipes', recipe('r-1')), sentChange('op-2', 'recipes', recipe('r-2'))];
    const client = createClient({ transport: altered(fakeCentral(), (answer) => ({ ...answer, results: answer.results.slice(0, 1) })) });
    expect(await client.postChanges({ changes, clears: [] })).toEqual({ ok: false, kind: 'failed' });
  });

  it('answers failed for results out of order, an unknown outcome, a result with no rev, or clears that do not match (K40)', async () => {
    const changes = [sentChange('op-1', 'recipes', recipe('r-1')), sentChange('op-2', 'recipes', recipe('r-2'))];
    const edits = [
      (answer) => ({ ...answer, results: [...answer.results].reverse() }),
      (answer) => ({ ...answer, results: answer.results.map((result) => ({ ...result, outcome: 'done' })) }),
      (answer) => ({ ...answer, results: answer.results.map(({ rev, ...rest }) => rest) }),
      (answer) => ({ ...answer, results: answer.results.map((result) => ({ ...result, seq: '9' })) }),
      (answer) => ({ ...answer, results: answer.results.map((result) => ({ ...result, keptIds: [1] })) }),
      (answer) => ({ ...answer, clears: [] }),
      (answer) => ({ ...answer, clears: [{ keptId: 'other', cleared: true }] }),
      (answer) => ({ ...answer, clears: [{ keptId: 'k-x', cleared: 'yes' }] }),
    ];
    for (const edit of edits) {
      const client = createClient({ transport: altered(fakeCentral(), edit) });
      expect(await client.postChanges({ changes, clears: ['k-x'] }), edit.toString()).toEqual({ ok: false, kind: 'failed' });
    }
    expect((await clientOver().postChanges({ changes, clears: ['k-x'] })).ok).toBe(true);
  });

  it('answers failed for a refused result without a reason, and ok for one with it', async () => {
    const changes = [sentChange('op-1', 'recipes', { ...recipe('r-1'), id: 'other' }, { id: 'r-1' })];
    const answer = await clientOver().postChanges({ changes, clears: [] });
    expect(answer.ok).toBe(true);
    expect(answer.data.results[0]).toMatchObject({ outcome: 'refused', reason: 'id' });
    const bad = createClient({ transport: altered(fakeCentral(), (data) => ({ ...data, results: data.results.map(({ reason, ...rest }) => rest) })) });
    expect(await bad.postChanges({ changes, clears: [] })).toEqual({ ok: false, kind: 'failed' });
  });
});

describe("the app's own sync client takes 10 seconds a request, the others 20", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  const stalled = (path, init) =>
    new Promise((_resolve, reject) => {
      init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
    });

  it('getChanges and postChanges give up at 10,000 ms; getState and getCopyPage keep 20,000 ms', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn(stalled));
    vi.resetModules();
    const own = await import('./client.js');

    const settled = (promise) => {
      const state = { done: false, value: undefined };
      promise.then((value) => Object.assign(state, { done: true, value }));
      return state;
    };
    const pull = settled(own.getChanges({ after: 0, limit: 25 }));
    const post = settled(own.postChanges({ changes: [], clears: [] }));
    const state = settled(own.getState());
    const copy = settled(own.getCopyPage({ after: 0, limit: 5 }));

    await vi.advanceTimersByTimeAsync(9999);
    expect([pull.done, post.done, state.done, copy.done]).toEqual([false, false, false, false]);
    await vi.advanceTimersByTimeAsync(1);
    expect([pull.done, post.done, state.done, copy.done]).toEqual([true, true, false, false]);
    expect(pull.value).toEqual({ ok: false, kind: 'offline' });
    await vi.advanceTimersByTimeAsync(10000);
    expect([state.done, copy.done]).toEqual([true, true]);
  });

  it('uses the global request function with a same-origin /api/changes path', async () => {
    const globalFetch = vi.fn(async (path, init) => fakeCentral()(path, init));
    vi.stubGlobal('fetch', globalFetch);
    vi.resetModules();
    const own = await import('./client.js');
    expect((await own.getChanges({ after: 0, limit: 5 })).ok).toBe(true);
    expect((await own.postChanges({ changes: [], clears: [] })).ok).toBe(true);
    expect(globalFetch.mock.calls.map((call) => call[0])).toEqual(['/api/changes?after=0&limit=5', '/api/changes']);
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
    // A body goes as it is when it is text (the raw 'nope'), else as JSON text, with the case's Content-Type.
    if (request.body !== undefined) {
      sent.headers['Content-Type'] = request.contentType ?? 'application/json';
      sent.body = typeof request.body === 'string' ? request.body : JSON.stringify(request.body);
    }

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
    if (contract.itemKeys) {
      expect(body.items.length).toBeGreaterThan(0);
      for (const item of body.items) expect(Object.keys(item).sort()).toEqual(contract.itemKeys);
    }
    if (contract.outcomes) expect(body.results.map((result) => result.outcome)).toEqual(contract.outcomes);
    if (contract.resultKeys) for (const result of body.results) expect(Object.keys(result).sort()).toEqual(contract.resultKeys);
    if (contract.results) expect(body.results).toEqual(contract.results);
    if (contract.clears) expect(body.clears).toEqual(contract.clears);
  });
});
