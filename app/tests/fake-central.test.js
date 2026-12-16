// Phase 16, plan 16-18: the fake central store (tests/fake-central.js) is held to the Worker's seed and to
// the written contract. The seed it serves must be the one the Worker seeds a maker with
// (worker/seed.generated.js: same records, same order, same body strings, seq by position from 1, rev 1),
// so a test that passes against the fake means the same against the Worker.
//
// Of the contract's cases the fake serves the state, both copy pages, the 426 and the 503 from its
// switches; client.test.js holds the fake to every case, and worker/contract.workers.test.js holds the
// Worker to all of them (plan 16-08).
import { describe, expect, it } from 'vitest';
import { DATA_VERSION } from '../src/domain/dataVersion.js';
import { SEED_RECORDS } from '../worker/seed.generated.js';
import { API_CONTRACT, API_SEQUENCES } from './api-contract.js';
import { fakeCentral, seedRecords } from './fake-central.js';

const HEADERS = { 'X-Sprinkles-Data-Version': String(DATA_VERSION) };

// A request as a device makes it: a POST carries its JSON text and Content-Type.
const call = async (central, path, { method = 'GET', body, contentType = 'application/json' } = {}) => {
  const init = { method, headers: { ...HEADERS } };
  if (body !== undefined) {
    init.headers['Content-Type'] = contentType;
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
  }
  const response = await central(path, init);
  return { response, body: await response.json() };
};

const getJson = async (central, path) => {
  const response = await central(path, { method: 'GET', headers: { 'X-Sprinkles-Data-Version': String(DATA_VERSION) } });
  return { response, body: await response.json() };
};

describe("the fake's seed is the Worker's seed", () => {
  it('has the same records, in the same order, with the same body strings', () => {
    const fake = seedRecords();
    expect(fake.length).toBe(SEED_RECORDS.length);
    expect(fake.map(({ tbl, id, body }) => ({ tbl, id, body }))).toEqual(SEED_RECORDS.map(({ tbl, id, body }) => ({ tbl, id, body })));
  });

  it('serves them in seq order, seq by position from 1, rev 1', async () => {
    const central = fakeCentral();
    const served = [];
    let cursor = 0;
    for (let pages = 0; pages < 10; pages += 1) {
      const { body } = await getJson(central, `/api/copy?after=${cursor}&limit=10`);
      served.push(...body.records);
      cursor = body.cursor;
      if (!body.next) break;
    }
    expect(served.length).toBe(SEED_RECORDS.length);
    served.forEach((record, index) => {
      expect(record).toEqual({ tbl: SEED_RECORDS[index].tbl, id: SEED_RECORDS[index].id, rev: 1, seq: index + 1, body: SEED_RECORDS[index].body });
    });
  });
});

describe('the fake answers the contract cases it serves', () => {
  const headerFor = { current: String(DATA_VERSION), ahead: String(DATA_VERSION + 1) };

  it.each(['state', 'copyFirstPage', 'copyLaterPage', 'tooOld', 'updating'])('%s', async (name) => {
    const { request, given, status, error, headers, bodyKeys, recordKeys, extra } = API_CONTRACT[name];
    const central = fakeCentral({ centralDataVersion: given.centralDataVersion === 'differs' ? DATA_VERSION + 1 : DATA_VERSION });
    const response = await central(request.path, { method: request.method, headers: { 'X-Sprinkles-Data-Version': headerFor[request.dataVersion] } });
    const body = await response.json();

    expect(response.status).toBe(status);
    for (const [header, value] of Object.entries(headers)) expect(response.headers.get(header), header).toBe(value);
    if (error !== null) expect(body.error).toBe(error);
    expect(Object.keys(body).sort()).toEqual(bodyKeys);
    if (recordKeys) for (const record of body.records) expect(Object.keys(record).sort()).toEqual(recordKeys);
    if (extra?.dataVersion === 'central') expect(body.dataVersion).toBe(DATA_VERSION);
  });
});

const text = (body) => JSON.stringify(body);
const SEED_VERSION_CODE = JSON.parse(SEED_RECORDS.find((record) => record.tbl === 'versions').body).sheetCode;
const recipeBody = (id) => ({ id, name: `Recipe ${id}` });
const versionBody = (id, recipeId, sheetCode, extra = {}) => ({
  id,
  recipeId,
  sheetCode,
  parentVersionId: null,
  parentVersionLabel: null,
  createdAt: '2026-12-01',
  notes: 'first',
  ...extra,
});
const batchBody = (id, versionId) => ({
  id,
  versionId,
  recordedAt: '2026-12-02',
  snapshot: { s: 1 },
  schemaVersion: 1,
  churn: { minutes: 20 },
  tasting: { note: 'fine' },
  changed: '2026-12-02',
});
const sentChange = (opKey, tbl, body, { baseRev = 0, base = null, madeFrom } = {}) => ({
  opKey,
  tbl,
  id: body.id,
  baseRev,
  base: base === null ? null : text(base),
  body: text(body),
  ...(madeFrom ? { madeFrom: { versionId: madeFrom.versionId, body: text(madeFrom.body) } } : {}),
});
const send = (central, changes, clears = []) => call(central, '/api/changes', { method: 'POST', body: { changes, clears } });
const pullAll = (central, query = 'after=0&limit=100') => call(central, `/api/changes?${query}`);

describe('the fake answers the /api/changes contract cases', () => {
  const names = Object.keys(API_CONTRACT).filter((name) => name.startsWith('changes'));

  it('has the eight cases', () => {
    expect(names).toHaveLength(8);
  });

  it.each(names)('%s', async (name) => {
    const { request, status, error, headers, bodyKeys, itemKeys, outcomes, resultKeys, results, clears } = API_CONTRACT[name];
    const central = fakeCentral();
    const { response, body } = await call(central, request.path, { method: request.method, body: request.body, contentType: request.contentType });

    expect(response.status).toBe(status);
    for (const [header, value] of Object.entries(headers)) expect(response.headers.get(header), header).toBe(value);
    if (error !== null) expect(body.error).toBe(error);
    if (bodyKeys !== null) expect(Object.keys(body).sort()).toEqual(bodyKeys);
    if (itemKeys) {
      expect(body.items.length).toBeGreaterThan(0);
      for (const item of body.items) expect(Object.keys(item).sort()).toEqual(itemKeys);
    }
    if (outcomes) expect(body.results.map((result) => result.outcome)).toEqual(outcomes);
    if (resultKeys) for (const result of body.results) expect(Object.keys(result).sort()).toEqual(resultKeys);
    if (results) expect(body.results).toEqual(results);
    if (clears) expect(body.clears).toEqual(clears);
  });
});

// The same sequence cases the Worker runs (worker/contract.workers.test.js): the fake's links, op log and
// kept rows are held to the Worker's outcomes (K39).
describe('the fake answers the written sequence cases', () => {
  it.each(API_SEQUENCES.map((one) => [one.name, one]))('%s, for one fresh fake', async (_name, sequence) => {
    const central = fakeCentral();
    for (const [index, step] of sequence.steps.entries()) {
      const { request } = step;
      const { response, body } = await call(central, request.path, { method: request.method, body: request.body, contentType: request.contentType });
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

describe('the fake decides a send as the Worker does', () => {
  const R = recipeBody('r-fake');
  const V = versionBody('v-fake', 'r-fake', 'fake-code');

  it('applies a create with the next seq, after the seed', async () => {
    const central = fakeCentral();
    const { body } = await send(central, [sentChange('op-1', 'recipes', R)]);
    expect(body.results).toEqual([{ opKey: 'op-1', outcome: 'applied', rev: 1, seq: SEED_RECORDS.length + 1 }]);
    const state = await getJson(central, '/api/state');
    expect(state.body).toEqual({ dataVersion: DATA_VERSION, seq: SEED_RECORDS.length + 1, total: SEED_RECORDS.length + 1 });
  });

  it('answers a stale edit with different content as a clash with a kept copy on its own seq that the next GET returns', async () => {
    const central = fakeCentral();
    await send(central, [sentChange('op-r', 'recipes', R), sentChange('op-v', 'versions', V)]);
    await send(central, [sentChange('op-e1', 'versions', { ...V, notes: 'second' }, { baseRev: 1, base: V })]);
    const { body } = await send(central, [sentChange('op-e2', 'versions', { ...V, notes: 'third' }, { baseRev: 1, base: V })]);
    const [result] = body.results;
    expect(result.outcome).toBe('clash');
    expect(result.keptIds).toEqual(['k-op-e2-0']);
    const kept = await pullAll(central, 'after=0&limit=100&only=kept');
    expect(kept.body.items).toHaveLength(1);
    expect(kept.body.items[0]).toMatchObject({ kind: 'kept', keptId: 'k-op-e2-0', why: 'clash', tbl: 'versions', id: 'v-fake', clearedAt: null });
    expect(JSON.parse(kept.body.items[0].body).notes).toBe('second');
    expect(kept.body.items[0].seq).toBeGreaterThan(result.seq);
  });

  it('answers an edit to a version that has a batch as late', async () => {
    const central = fakeCentral();
    await send(central, [sentChange('op-r', 'recipes', R), sentChange('op-v', 'versions', V)]);
    await send(central, [sentChange('op-b', 'batches', batchBody('b-fake', 'v-fake'))]);
    const { body } = await send(central, [sentChange('op-e', 'versions', { ...V, notes: 'late' }, { baseRev: 1, base: V })]);
    expect(body.results[0]).toMatchObject({ outcome: 'late', rev: 1 });
    const kept = await pullAll(central, 'after=0&limit=100&only=kept');
    expect(kept.body.items.map((item) => item.why)).toEqual(['late-batch']);
  });

  it('answers a repeated opKey with the stored result and writes nothing', async () => {
    const central = fakeCentral();
    const first = await send(central, [sentChange('op-1', 'recipes', R)]);
    const before = await getJson(central, '/api/state');
    const again = await send(central, [sentChange('op-1', 'recipes', R)]);
    expect(again.body.results).toEqual(first.body.results);
    expect((await getJson(central, '/api/state')).body).toEqual(before.body);
  });

  it('refuses an opKey logged for another record, and a duplicate opKey in one send, as opkey', async () => {
    const central = fakeCentral();
    await send(central, [sentChange('op-1', 'recipes', R)]);
    const { body } = await send(central, [sentChange('op-1', 'recipes', recipeBody('r-other')), sentChange('op-2', 'recipes', recipeBody('r-two')), sentChange('op-2', 'recipes', recipeBody('r-three'))]);
    expect(body.results.map((result) => [result.outcome, result.reason])).toEqual([
      ['refused', 'opkey'],
      ['applied', undefined],
      ['refused', 'opkey'],
    ]);
  });

  it('clears a kept copy: clearedAt set, a new seq, nothing deleted; a second clear and an unknown id answer false', async () => {
    const central = fakeCentral();
    await send(central, [sentChange('op-r', 'recipes', R), sentChange('op-v', 'versions', V)]);
    await send(central, [sentChange('op-e1', 'versions', { ...V, notes: 'second' }, { baseRev: 1, base: V })]);
    const clash = await send(central, [sentChange('op-e2', 'versions', { ...V, notes: 'third' }, { baseRev: 1, base: V })]);
    const [keptId] = clash.body.results[0].keptIds;
    const seqBefore = (await getJson(central, '/api/state')).body.seq;

    const first = await send(central, [], [keptId, keptId, 'k-nope']);
    expect(first.body.clears).toEqual([
      { keptId, cleared: true },
      { keptId, cleared: false },
      { keptId: 'k-nope', cleared: false },
    ]);
    const kept = await pullAll(central, 'after=0&limit=100&only=kept');
    expect(kept.body.items).toHaveLength(1);
    expect(kept.body.items[0].clearedAt).not.toBeNull();
    expect(kept.body.items[0].seq).toBe(seqBefore + 1);
    expect((await send(central, [], [keptId])).body.clears).toEqual([{ keptId, cleared: false }]);
  });

  it('serves two devices through one fake in one seq space', async () => {
    const central = fakeCentral();
    const one = await send(central, [sentChange('op-a', 'recipes', recipeBody('r-a'))]);
    const two = await send(central, [sentChange('op-b', 'recipes', recipeBody('r-b'))]);
    expect(two.body.results[0].seq).toBe(one.body.results[0].seq + 1);
    const page = await pullAll(central, `after=${SEED_RECORDS.length}&limit=100`);
    expect(page.body.items.map((item) => item.id)).toEqual(['r-a', 'r-b']);
  });

  it('refuses a send as the Worker does: 415 for the type, 400 for the body, 400 for a bad send shape', async () => {
    const central = fakeCentral();
    expect((await call(central, '/api/changes', { method: 'POST', body: { changes: [], clears: [] }, contentType: 'text/plain' })).response.status).toBe(415);
    expect((await call(central, '/api/changes', { method: 'POST', body: 'nope' })).response.status).toBe(400);
    expect((await call(central, '/api/changes', { method: 'POST', body: { changes: [] } })).body).toEqual({ error: 'body' });
    expect((await call(central, '/api/changes', { method: 'POST', body: { changes: [], clears: [1] } })).body).toEqual({ error: 'body' });
    expect((await call(central, '/api/changes', { method: 'POST', body: { changes: Array(51).fill({}), clears: [] } })).body).toEqual({ error: 'body' });
  });

  it('refuses a change with a missing opKey, a bad baseRev or a base that is not JSON text, change by change', async () => {
    const central = fakeCentral();
    const { body } = await send(central, [
      { ...sentChange('op-1', 'recipes', R), opKey: undefined },
      { ...sentChange('op-2', 'recipes', R), baseRev: -1 },
      { ...sentChange('op-3', 'recipes', R), base: 'not json' },
      sentChange('op-4', 'recipes', R),
    ]);
    expect(body.results.map((result) => [result.outcome, result.reason])).toEqual([
      ['refused', 'opkey'],
      ['refused', 'shape'],
      ['refused', 'shape'],
      ['applied', undefined],
    ]);
  });

  it('answers a new recipe whose only version is refused as noversion', async () => {
    const central = fakeCentral();
    const { body } = await send(central, [sentChange('op-r', 'recipes', R), sentChange('op-v', 'versions', { ...V, recipeId: 'r-fake', sheetCode: SEED_VERSION_CODE })]);
    expect(body.results.map((result) => [result.outcome, result.reason])).toEqual([
      ['refused', 'noversion'],
      ['refused', 'sheetcode'],
    ]);
  });

  it('keeps the Allow list of a route: GET, POST for /api/changes and GET for the rest', async () => {
    const central = fakeCentral();
    expect((await call(central, '/api/changes', { method: 'PUT' })).response.headers.get('Allow')).toBe('GET, POST');
    expect((await call(central, '/api/copy?after=0&limit=1', { method: 'POST' })).response.headers.get('Allow')).toBe('GET');
  });

  it('answers only=kept with the kept copies alone, and any other only as paging', async () => {
    const central = fakeCentral();
    expect((await pullAll(central, 'after=0&limit=100&only=kept')).body).toEqual({ dataVersion: DATA_VERSION, items: [], cursor: 0, next: false });
    expect((await pullAll(central, 'after=0&limit=100&only=records')).body).toEqual({ error: 'paging' });
  });
});

describe('a record written again moves to its new seq (X27)', () => {
  // A seed recipe: a seed version has batches, so an edit to it would be late.
  const seed = SEED_RECORDS.find((record) => record.tbl === 'recipes');

  it('is served at the new seq by /api/copy and /api/changes alike, and /api/state counts the seq and the records', async () => {
    const central = fakeCentral();
    const body = JSON.parse(seed.body);
    const sent = await send(central, [sentChange('op-seed-edit', 'recipes', { ...body, name: 'Edited' }, { baseRev: 1, base: body })]);
    const [result] = sent.body.results;
    expect(result).toMatchObject({ outcome: 'applied', rev: 2, seq: SEED_RECORDS.length + 1 });

    const copy = await getJson(central, `/api/copy?after=${SEED_RECORDS.length}&limit=100`);
    expect(copy.body.records.map((record) => [record.id, record.rev, record.seq])).toEqual([[seed.id, 2, SEED_RECORDS.length + 1]]);
    expect(copy.body.total).toBe(SEED_RECORDS.length);
    const changes = await pullAll(central, `after=${SEED_RECORDS.length}&limit=100`);
    expect(changes.body.items.map((item) => [item.id, item.rev, item.seq])).toEqual([[seed.id, 2, SEED_RECORDS.length + 1]]);
    expect((await getJson(central, '/api/state')).body).toEqual({ dataVersion: DATA_VERSION, seq: SEED_RECORDS.length + 1, total: SEED_RECORDS.length });
  });

  it('lets a first copy taken after the edit page through every record once, the edited one last', async () => {
    const central = fakeCentral();
    const body = JSON.parse(seed.body);
    await send(central, [sentChange('op-seed-edit', 'recipes', { ...body, name: 'Edited' }, { baseRev: 1, base: body })]);
    const served = [];
    let cursor = 0;
    for (let pages = 0; pages < 20; pages += 1) {
      const page = await getJson(central, `/api/copy?after=${cursor}&limit=10`);
      served.push(...page.body.records);
      cursor = page.body.cursor;
      if (!page.body.next) break;
    }
    expect(served).toHaveLength(SEED_RECORDS.length);
    expect(new Set(served.map((record) => `${record.tbl}:${record.id}`)).size).toBe(SEED_RECORDS.length);
    expect(served.at(-1).id).toBe(seed.id);
  });
});
