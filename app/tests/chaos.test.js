// Plan 17-07, Task 3: every failure a sync run must survive can be made on demand against the fake (K38).
// Each test wraps the fake central store in chaos(...), builds a client over it and checks what the caller
// saw and what the store holds.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createClient } from '../src/central/client.js';
import { DATA_VERSION } from '../src/domain/dataVersion.js';
import { chaos } from './chaos.js';
import { fakeCentral } from './fake-central.js';

const recipe = (id) => ({ id, name: `Recipe ${id}` });
const create = (opKey, id) => ({ opKey, tbl: 'recipes', id, baseRev: 0, base: null, body: JSON.stringify(recipe(id)) });
const edit = (opKey, id, name, baseRev) => ({ opKey, tbl: 'recipes', id, baseRev, base: JSON.stringify(recipe(id)), body: JSON.stringify({ ...recipe(id), name }) });
const sendOf = (...changes) => ({ changes, clears: [] });

// The fake, the wrapped transport and a client over it.
function setup(plan) {
  const central = fakeCentral();
  const wrapped = chaos(central, plan);
  return { central, wrapped, client: createClient({ transport: wrapped }) };
}

// What the store holds for a recipe, read straight from the fake (not through the wrapper).
async function stored(central, id) {
  const response = await central('/api/changes?after=0&limit=100', { method: 'GET', headers: { 'X-Sprinkles-Data-Version': String(DATA_VERSION) } });
  return (await response.json()).items.find((item) => item.kind === 'record' && item.id === id);
}

afterEach(() => vi.useRealTimers());

describe('chaos wraps a transport and counts requests from 1', () => {
  it('passes every request through when the plan is empty, and logs each as passed', async () => {
    const { wrapped, client } = setup({});
    expect((await client.getState()).ok).toBe(true);
    expect((await client.postChanges(sendOf(create('op-1', 'r-1')))).ok).toBe(true);
    expect(wrapped.requests).toEqual([
      { n: 1, path: '/api/state', method: 'GET', did: 'passed' },
      { n: 2, path: '/api/changes', method: 'POST', did: 'passed' },
    ]);
  });
});

describe('loseAnswer N', () => {
  it('lets the store apply the Nth request and gives the caller a TypeError, which the client names offline', async () => {
    const { central, wrapped, client } = setup({ loseAnswer: 1 });
    expect(await client.postChanges(sendOf(create('op-1', 'r-1')))).toEqual({ ok: false, kind: 'offline' });
    expect(wrapped.requests[0].did).toBe('lost answer');
    expect(await stored(central, 'r-1')).toMatchObject({ rev: 1 });
  });

  it('makes a repeat of the same send answer the stored result, as a retry after a lost answer does', async () => {
    const { client } = setup({ loseAnswer: 1 });
    const sent = sendOf(create('op-1', 'r-1'));
    await client.postChanges(sent);
    const again = await client.postChanges(sent);
    expect(again.ok).toBe(true);
    expect(again.data.results).toEqual([{ opKey: 'op-1', outcome: 'applied', rev: 1, seq: 40 }]);
  });
});

describe('offlineAt N', () => {
  it('throws a TypeError for the Nth request before the store sees it', async () => {
    const { central, wrapped, client } = setup({ offlineAt: 2 });
    expect((await client.getState()).ok).toBe(true);
    expect(await client.postChanges(sendOf(create('op-1', 'r-1')))).toEqual({ ok: false, kind: 'offline' });
    expect(wrapped.requests.map((request) => request.did)).toEqual(['passed', 'offline']);
    expect(await stored(central, 'r-1')).toBeUndefined();
    expect((await client.postChanges(sendOf(create('op-1', 'r-1')))).ok).toBe(true);
  });
});

describe('signedOutAt N', () => {
  it('answers the Nth and every later request an opaque redirect, which the client names signedOut', async () => {
    const { central, wrapped, client } = setup({ signedOutAt: 2 });
    expect((await client.getState()).ok).toBe(true);
    expect(await client.postChanges(sendOf(create('op-1', 'r-1')))).toEqual({ ok: false, kind: 'signedOut' });
    expect(await client.getChanges({ after: 0, limit: 5 })).toEqual({ ok: false, kind: 'signedOut' });
    expect(wrapped.requests.map((request) => request.did)).toEqual(['passed', 'signed out', 'signed out']);
    expect(await stored(central, 'r-1')).toBeUndefined();
  });
});

describe('stoppedAt N', () => {
  it("answers the Nth 503 with an HTML body, as Cloudflare's page for a request stopped for CPU", async () => {
    const { central, wrapped } = setup({ stoppedAt: 1 });
    const response = await wrapped('/api/changes', { method: 'POST', headers: {} });
    expect(response.status).toBe(503);
    expect(response.headers.get('Content-Type')).toBe('text/html');
    expect(await response.text()).toContain('Error 1102');
    expect(central.requests).toHaveLength(0);
  });

  it('is a failed send to the client, and the store never sees the request', async () => {
    const { central, wrapped, client } = setup({ stoppedAt: 1 });
    expect(await client.postChanges(sendOf(create('op-1', 'r-1')))).toEqual({ ok: false, kind: 'failed' });
    expect(wrapped.requests[0].did).toBe('stopped');
    expect(await stored(central, 'r-1')).toBeUndefined();
  });
});

describe('slow ms', () => {
  it('makes every answer wait ms first, so a send stays Sending', async () => {
    vi.useFakeTimers();
    const { client } = setup({ slow: 500 });
    let done = false;
    const sending = client.postChanges(sendOf(create('op-1', 'r-1'))).then((answer) => {
      done = true;
      return answer;
    });
    await vi.advanceTimersByTimeAsync(499);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect((await sending).ok).toBe(true);
    expect(done).toBe(true);
  });
});

describe('tooOldAt N and updatingAt N', () => {
  it('tooOldAt answers the Nth 426, which the client names tooOld, and the store does not see it', async () => {
    const { central, wrapped, client } = setup({ tooOldAt: 2 });
    expect((await client.getState()).ok).toBe(true);
    expect((await client.postChanges(sendOf(create('op-1', 'r-1')))).kind).toBe('tooOld');
    expect(wrapped.requests.map((request) => request.did)).toEqual(['passed', 'too old']);
    expect(await stored(central, 'r-1')).toBeUndefined();
  });

  it('updatingAt answers the Nth 503 { error: updating }, which the client names updating', async () => {
    const { central, wrapped, client } = setup({ updatingAt: 2 });
    expect((await client.getChanges({ after: 0, limit: 5 })).ok).toBe(true);
    expect(await client.postChanges(sendOf(create('op-1', 'r-1')))).toEqual({ ok: false, kind: 'updating' });
    expect(wrapped.requests.map((request) => request.did)).toEqual(['passed', 'updating']);
    expect(await stored(central, 'r-1')).toBeUndefined();
  });
});

describe('deliverTwiceAt N', () => {
  it('delivers the Nth again after the next request is answered, and the second delivery answers the stored result', async () => {
    const { central, wrapped, client } = setup({ deliverTwiceAt: 1 });
    const first = await client.postChanges(sendOf(create('op-1', 'r-1')));
    expect(first.data.results[0]).toMatchObject({ outcome: 'applied', rev: 1 });
    expect(wrapped.redeliveries).toHaveLength(0);

    // Another write, answered; the first send then arrives a second time.
    const second = await client.postChanges(sendOf(edit('op-2', 'r-1', 'Renamed', 1)));
    expect(second.data.results[0]).toMatchObject({ outcome: 'applied', rev: 2 });
    await wrapped.flush();

    expect(wrapped.requests[0].did).toBe('delivered twice');
    expect(wrapped.redeliveries).toHaveLength(1);
    const repeated = await wrapped.redeliveries[0].response.json();
    expect(repeated.results).toEqual([{ opKey: 'op-1', outcome: 'applied', rev: 1, seq: first.data.results[0].seq }]);
    // The record keeps the later edit: the repeat wrote nothing.
    expect(await stored(central, 'r-1')).toMatchObject({ rev: 2, seq: second.data.results[0].seq });
    expect(JSON.parse((await stored(central, 'r-1')).body).name).toBe('Renamed');
  });

  it('delivers nothing a second time while no later request has been answered', async () => {
    const { wrapped, client } = setup({ deliverTwiceAt: 1 });
    await client.postChanges(sendOf(create('op-1', 'r-1')));
    expect(wrapped.redeliveries).toHaveLength(0);
    await wrapped.flush();
    expect(wrapped.redeliveries).toHaveLength(1);
  });
});

describe('holdAt N', () => {
  it('holds the Nth request until the next has been answered, so two sends reach the store out of order', async () => {
    const { wrapped, client, central } = setup({ holdAt: 1 });
    const first = client.postChanges(sendOf(create('op-1', 'r-1')));
    const second = await client.postChanges(sendOf(create('op-2', 'r-2')));
    const firstAnswer = await first;

    expect(wrapped.requests.map((request) => request.did)).toEqual(['held', 'passed']);
    expect(second.data.results[0]).toMatchObject({ outcome: 'applied', seq: 40 });
    expect(firstAnswer.data.results[0]).toMatchObject({ outcome: 'applied', seq: 41 });
    expect((await stored(central, 'r-2')).seq).toBeLessThan((await stored(central, 'r-1')).seq);
  });

  it('keeps a held request from the store until the next is answered, and flush delivers it without waiting', async () => {
    const { central, wrapped, client } = setup({ holdAt: 1 });
    const first = client.postChanges(sendOf(create('op-1', 'r-1')));
    await Promise.resolve();
    expect(await stored(central, 'r-1')).toBeUndefined();
    await wrapped.flush();
    expect((await first).ok).toBe(true);
    expect(await stored(central, 'r-1')).toMatchObject({ rev: 1 });
  });
});

describe('failFor', () => {
  it('answers 500 to each POST its test answers true for, and the store gets it only with landed true', async () => {
    const failFor = { test: (changes) => changes.some((change) => change.id === 'r-1') };
    const { central, wrapped, client } = setup({ failFor });
    expect(await client.postChanges(sendOf(create('op-1', 'r-1')))).toEqual({ ok: false, kind: 'failed' });
    expect(await stored(central, 'r-1')).toBeUndefined();
    expect((await client.postChanges(sendOf(create('op-2', 'r-2')))).ok).toBe(true);

    failFor.landed = true;
    expect(await client.postChanges(sendOf(create('op-1', 'r-1')))).toEqual({ ok: false, kind: 'failed' });
    expect(await stored(central, 'r-1')).toMatchObject({ rev: 1 });
    expect(wrapped.requests.map((request) => request.did)).toEqual(['failed', 'passed', 'failed']);
  });
});
