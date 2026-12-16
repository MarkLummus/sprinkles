// Phase 17, STORE-01, SYNC-03, CLASH-01 to CLASH-03: POST /api/changes in workerd against a local D1.
// handleApi is called with a locally signed token, as changes.workers.test.js does. D1 rows persist between
// the tests of one file, so every test uses a maker (an email) of its own.
import { env } from 'cloudflare:workers';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import { handleApi } from './api.js';
import { applyChanges } from './changes.js';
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

// ---- bodies, as small as the merge rule needs ----

const recipe = (id, extra = {}) => ({ id, name: `Recipe ${id}`, ...extra });
const version = (id, recipeId, code, extra = {}) => ({
  id,
  recipeId,
  sheetCode: code,
  parentVersionId: null,
  parentVersionLabel: null,
  createdAt: '2026-12-01',
  notes: 'first',
  ...extra,
});
const batch = (id, versionId, extra = {}) => ({
  id,
  versionId,
  recordedAt: '2026-12-02',
  snapshot: { s: 1 },
  schemaVersion: 1,
  churn: { minutes: 20 },
  tasting: { note: 'fine' },
  changed: '2026-12-02',
  ...extra,
});

// ---- reading the store behind the route ----

const makerSeq = async (email) => (await env.DB.prepare('SELECT seq FROM makers WHERE email = ?1').bind(email).first()).seq;
const makerId = async (email) => (await env.DB.prepare('SELECT maker_id FROM makers WHERE email = ?1').bind(email).first()).maker_id;
const stored = async (email, tbl, id) => {
  const row = await env.DB.prepare('SELECT rev, seq, body FROM records WHERE maker_id = ?1 AND tbl = ?2 AND id = ?3').bind(await makerId(email), tbl, id).first();
  return row ? { rev: row.rev, seq: row.seq, body: JSON.parse(row.body) } : null;
};
const keptRows = async (email) =>
  (await env.DB.prepare('SELECT kept_id, tbl, id, why, body, seq, cleared_at FROM kept_copies WHERE maker_id = ?1 ORDER BY seq').bind(await makerId(email)).all()).results.map((row) => ({ ...row, body: JSON.parse(row.body) }));
const opCount = async (email) => (await env.DB.prepare('SELECT COUNT(*) AS n FROM applied_ops WHERE maker_id = ?1').bind(await makerId(email)).first()).n;
const recordCount = async (email) => (await env.DB.prepare('SELECT COUNT(*) AS n FROM records WHERE maker_id = ?1').bind(await makerId(email)).first()).n;
const counts = async (email) => ({ seq: await makerSeq(email), ops: await opCount(email), records: await recordCount(email), kept: (await keptRows(email)).length });

// A seq is held by one row of one table only, for the whole maker (research: one cursor space).
const seqsAreUnique = async (email) => {
  const id = await makerId(email);
  const both = await env.DB.prepare(
    'SELECT COUNT(*) AS n FROM records r JOIN kept_copies k ON k.maker_id = r.maker_id AND k.seq = r.seq WHERE r.maker_id = ?1',
  )
    .bind(id)
    .first();
  return both.n === 0;
};

// A maker with recipe r1 and version v1 (code V001) stored: the maker's first send.
async function start(email, { more = [] } = {}) {
  const answer = await (await send(email, [change('op-r1', 'recipes', recipe('r1')), change('op-v1', 'versions', version('v1', 'r1', 'V001')), ...more])).json();
  expect(answer.results.slice(0, 2).map((result) => result.outcome)).toEqual(['applied', 'applied']);
  return answer;
}

const only = async (email, changes, clears = []) => {
  const response = await send(email, changes, clears);
  expect(response.status).toBe(200);
  return response.json();
};

describe('one new record sent end to end', () => {
  it('answers applied with rev 1 and seq 40, and the next GET /api/changes?after=39 returns it', async () => {
    const email = 'tracer-send@sprinkles.test';
    const body = recipe('r-tracer');
    const answer = await only(email, [change('op-tracer-1', 'recipes', body)]);
    expect(answer.dataVersion).toBe(DATA_VERSION);
    expect(answer.results).toEqual([{ opKey: 'op-tracer-1', outcome: 'applied', rev: 1, seq: 40 }]);
    expect(answer.clears).toEqual([]);
    expect((await pull(email, 'after=39')).items).toEqual([{ kind: 'record', tbl: 'recipes', id: 'r-tracer', rev: 1, seq: 40, body: JSON.stringify(body) }]);
  });
});

describe('a plain save, an equal body and a repeat', () => {
  it('an edit with the current baseRev applies: rev 2, a new seq, and the GET after shows it', async () => {
    const email = 'edit-applies@sprinkles.test';
    await start(email);
    const edited = version('v1', 'r1', 'V001', { notes: 'edited' });
    const answer = await only(email, [change('op-e1', 'versions', edited, { baseRev: 1 })]);
    expect(answer.results).toEqual([{ opKey: 'op-e1', outcome: 'applied', rev: 2, seq: 42 }]);
    const pulled = await pull(email, 'after=41');
    expect(pulled.items.map((item) => [item.id, item.rev, item.seq, JSON.parse(item.body).notes])).toEqual([['v1', 2, 42, 'edited']]);
    expect(await seqsAreUnique(email)).toBe(true);
  });

  it('the same body sent again with the old baseRev is same, and nothing is written but its op row', async () => {
    const email = 'edit-same@sprinkles.test';
    await start(email);
    const edited = version('v1', 'r1', 'V001', { notes: 'edited' });
    await only(email, [change('op-e1', 'versions', edited, { baseRev: 1 })]);
    const before = await counts(email);
    const answer = await only(email, [change('op-e2', 'versions', edited, { baseRev: 1 })]);
    expect(answer.results).toEqual([{ opKey: 'op-e2', outcome: 'same', rev: 2, seq: 42 }]);
    expect(await counts(email)).toEqual({ ...before, ops: before.ops + 1 });
  });

  it('a repeat of an applied opKey answers the stored result and writes nothing', async () => {
    const email = 'repeat-applied@sprinkles.test';
    await start(email);
    const edited = version('v1', 'r1', 'V001', { notes: 'edited' });
    const first = await only(email, [change('op-e1', 'versions', edited, { baseRev: 1 })]);
    const before = await counts(email);
    const again = await only(email, [change('op-e1', 'versions', edited, { baseRev: 1 })]);
    expect(again.results).toEqual(first.results);
    expect(await counts(email)).toEqual(before);
  });

  it('a repeat of a late opKey answers the stored result and keeps one kept copy only', async () => {
    const email = 'repeat-late@sprinkles.test';
    await start(email);
    await only(email, [change('op-b1', 'batches', batch('b1', 'v1'))]);
    const late = change('op-late', 'versions', version('v1', 'r1', 'V001', { notes: 'too late' }), { baseRev: 1 });
    const first = await only(email, [late]);
    expect(first.results[0]).toMatchObject({ outcome: 'late', rev: 1, keptIds: ['k-op-late-0'] });
    const again = await only(email, [late]);
    expect(again.results).toEqual(first.results);
    expect(await keptRows(email)).toHaveLength(1);
  });

  it('a repeat of a same opKey after another device edited the record answers same as first answered, keeping nothing (K24)', async () => {
    const email = 'repeat-same@sprinkles.test';
    await start(email);
    const first = await only(email, [change('op-s1', 'versions', version('v1', 'r1', 'V001'), { baseRev: 1 })]);
    expect(first.results[0]).toMatchObject({ outcome: 'same', rev: 1 });
    await only(email, [change('op-e1', 'versions', version('v1', 'r1', 'V001', { notes: 'moved on' }), { baseRev: 1 })]);
    const before = await counts(email);
    const again = await only(email, [change('op-s1', 'versions', version('v1', 'r1', 'V001'), { baseRev: 1 })]);
    expect(again.results).toEqual(first.results);
    expect(await counts(email)).toEqual(before);
    expect(await keptRows(email)).toEqual([]);
  });
});

describe('a batch merged by part', () => {
  const original = batch('b1', 'v1');
  const base = { churn: original.churn, tasting: original.tasting };

  it('two devices\' edits to different parts are merged: the answer\'s body holds both and no copy is kept', async () => {
    const email = 'batch-merged@sprinkles.test';
    await start(email, { more: [change('op-b1', 'batches', original)] });
    await only(email, [change('op-a', 'batches', { ...original, churn: { minutes: 25 } }, { baseRev: 1, base })]);
    const answer = await only(email, [change('op-b', 'batches', { ...original, tasting: { note: 'better' } }, { baseRev: 1, base })]);
    expect(answer.results[0]).toMatchObject({ outcome: 'merged', rev: 3 });
    const held = JSON.parse(answer.results[0].body);
    expect(held.churn).toEqual({ minutes: 25 });
    expect(held.tasting).toEqual({ note: 'better' });
    expect((await stored(email, 'batches', 'b1')).body).toEqual(held);
    expect(await keptRows(email)).toEqual([]);
  });

  it('the same part edited on two devices is a clash: the incoming body is stored, the previous one kept, and the GET shows both in seq order', async () => {
    const email = 'batch-clash@sprinkles.test';
    await start(email, { more: [change('op-b1', 'batches', original)] });
    await only(email, [change('op-a', 'batches', { ...original, churn: { minutes: 25 } }, { baseRev: 1, base })]);
    const answer = await only(email, [change('op-b', 'batches', { ...original, churn: { minutes: 30 } }, { baseRev: 1, base })]);
    expect(answer.results[0]).toMatchObject({ outcome: 'clash', rev: 3, keptIds: ['k-op-b-0'] });
    expect((await stored(email, 'batches', 'b1')).body.churn).toEqual({ minutes: 30 });
    const kept = await keptRows(email);
    expect(kept).toHaveLength(1);
    expect(kept[0]).toMatchObject({ kept_id: 'k-op-b-0', tbl: 'batches', id: 'b1', why: 'clash', cleared_at: null });
    expect(kept[0].body.churn).toEqual({ minutes: 25 });
    const pulled = await pull(email, 'after=0&limit=100');
    const tail = pulled.items.slice(-2);
    expect(tail.map((item) => [item.kind, item.seq])).toEqual([['record', (await stored(email, 'batches', 'b1')).seq], ['kept', kept[0].seq]]);
    expect(await seqsAreUnique(email)).toBe(true);
  });

  it('a clash where the store also changed the churn answers the store\'s churn with the incoming tasting, and the GET returns that body (K07)', async () => {
    const email = 'batch-k07@sprinkles.test';
    await start(email, { more: [change('op-b1', 'batches', original)] });
    await only(email, [change('op-a', 'batches', { ...original, churn: { minutes: 25 }, tasting: { note: 'A' } }, { baseRev: 1, base })]);
    const answer = await only(email, [change('op-b', 'batches', { ...original, tasting: { note: 'B' } }, { baseRev: 1, base })]);
    expect(answer.results[0].outcome).toBe('clash');
    const held = JSON.parse(answer.results[0].body);
    expect(held.churn).toEqual({ minutes: 25 });
    expect(held.tasting).toEqual({ note: 'B' });
    const pulled = (await pull(email)).items.find((item) => item.id === 'b1');
    expect(JSON.parse(pulled.body)).toEqual(held);
  });
});

describe('a recipe and a version stale with different content (D-09)', () => {
  it('is a clash for each, with the incoming body stored and a copy of the previous body kept', async () => {
    const email = 'one-part-clash@sprinkles.test';
    await start(email);
    await only(email, [
      change('op-ra', 'recipes', recipe('r1', { name: 'A' }), { baseRev: 1 }),
      change('op-va', 'versions', version('v1', 'r1', 'V001', { notes: 'A' }), { baseRev: 1 }),
    ]);
    const answer = await only(email, [
      change('op-rb', 'recipes', recipe('r1', { name: 'B' }), { baseRev: 1 }),
      change('op-vb', 'versions', version('v1', 'r1', 'V001', { notes: 'B' }), { baseRev: 1 }),
    ]);
    expect(answer.results.map((result) => result.outcome)).toEqual(['clash', 'clash']);
    expect((await stored(email, 'recipes', 'r1')).body.name).toBe('B');
    expect((await stored(email, 'versions', 'v1')).body.notes).toBe('B');
    const kept = await keptRows(email);
    expect(kept.map((row) => [row.tbl, row.why, row.body.name ?? row.body.notes])).toEqual([
      ['recipes', 'clash', 'A'],
      ['versions', 'clash', 'A'],
    ]);
  });
});

describe('a locked version (CLASH-03)', () => {
  it('an edit to a version that has a batch is late: the version is unchanged and a copy is kept why late-batch', async () => {
    const email = 'late-batch@sprinkles.test';
    await start(email, { more: [change('op-b1', 'batches', batch('b1', 'v1'))] });
    const edit = version('v1', 'r1', 'V001', { notes: 'too late' });
    const answer = await only(email, [change('op-late', 'versions', edit, { baseRev: 1 })]);
    expect(answer.results[0]).toMatchObject({ outcome: 'late', rev: 1, keptIds: ['k-op-late-0'] });
    expect(JSON.parse(answer.results[0].body).notes).toBe('first');
    expect((await stored(email, 'versions', 'v1')).rev).toBe(1);
    const kept = await keptRows(email);
    expect(kept.map((row) => [row.why, row.id, row.body.notes])).toEqual([['late-batch', 'v1', 'too late']]);
  });

  it('an edit to a version that has a child is late-child', async () => {
    const email = 'late-child@sprinkles.test';
    await start(email, { more: [change('op-v2', 'versions', version('v2', 'r1', 'V002', { parentVersionId: 'v1' }))] });
    const answer = await only(email, [change('op-late', 'versions', version('v1', 'r1', 'V001', { notes: 'too late' }), { baseRev: 1 })]);
    expect(answer.results[0].outcome).toBe('late');
    expect((await keptRows(email)).map((row) => row.why)).toEqual(['late-child']);
  });

  it('a new batch made from a version body that differs, the version not locked, restores the version and keeps its previous body (D-11)', async () => {
    const email = 'restore-d11@sprinkles.test';
    await start(email);
    const original = version('v1', 'r1', 'V001');
    await only(email, [change('op-e1', 'versions', version('v1', 'r1', 'V001', { notes: 'edited elsewhere' }), { baseRev: 1 })]);
    const answer = await only(email, [change('op-b1', 'batches', batch('b1', 'v1'), { madeFrom: { versionId: 'v1', body: original } })]);
    expect(answer.results[0]).toMatchObject({ outcome: 'applied', keptIds: ['k-op-b1-0'] });
    expect(await stored(email, 'versions', 'v1')).toMatchObject({ rev: 3, body: original });
    expect(await stored(email, 'batches', 'b1')).toMatchObject({ rev: 1 });
    const kept = await keptRows(email);
    expect(kept.map((row) => [row.tbl, row.id, row.why, row.body.notes])).toEqual([['versions', 'v1', 'late-batch', 'edited elsewhere']]);
    expect(await seqsAreUnique(email)).toBe(true);
  });

  it('a repeat of a D-11 send answers the stored result with every keptId and writes nothing (C36, DS14)', async () => {
    const email = 'restore-repeat@sprinkles.test';
    await start(email);
    const original = version('v1', 'r1', 'V001');
    await only(email, [change('op-e1', 'versions', version('v1', 'r1', 'V001', { notes: 'edited elsewhere' }), { baseRev: 1 })]);
    const send1 = change('op-b1', 'batches', batch('b1', 'v1'), { madeFrom: { versionId: 'v1', body: original } });
    const first = await only(email, [send1]);
    const before = await counts(email);
    const again = await only(email, [send1]);
    expect(again.results).toEqual(first.results);
    expect(again.results[0].keptIds).toEqual(['k-op-b1-0']);
    expect(await counts(email)).toEqual(before);
  });

  it('a new batch made from a body that differs, the version locked by an earlier batch, stands and keeps the madeFrom body once (D-17)', async () => {
    const email = 'restore-d17@sprinkles.test';
    await start(email, { more: [change('op-b1', 'batches', batch('b1', 'v1'))] });
    const other = version('v1', 'r1', 'V001', { notes: 'what the other device had' });
    const second = await only(email, [change('op-b2', 'batches', batch('b2', 'v1'), { madeFrom: { versionId: 'v1', body: other } })]);
    expect(second.results[0]).toMatchObject({ outcome: 'applied', keptIds: ['k-op-b2-0'] });
    expect((await stored(email, 'versions', 'v1')).rev).toBe(1);
    expect((await keptRows(email)).map((row) => [row.tbl, row.id, row.why, row.body.notes])).toEqual([['versions', 'v1', 'late-batch', 'what the other device had']]);
    const third = await only(email, [change('op-b3', 'batches', batch('b3', 'v1'), { madeFrom: { versionId: 'v1', body: other } })]);
    expect(third.results[0]).toEqual({ opKey: 'op-b3', outcome: 'applied', rev: 1, seq: third.results[0].seq });
    expect(await keptRows(email)).toHaveLength(1);
  });
});

describe('the order and the checks of a send', () => {
  it('a new version and its batch in one send are both applied, the batch after the version, whatever order they were sent in', async () => {
    const email = 'send-order@sprinkles.test';
    await start(email);
    const answer = await only(email, [
      change('op-b2', 'batches', batch('b2', 'v2')),
      change('op-v2', 'versions', version('v2', 'r1', 'V002', { parentVersionId: 'v1' })),
    ]);
    expect(answer.results.map((result) => [result.opKey, result.outcome])).toEqual([['op-b2', 'applied'], ['op-v2', 'applied']]);
    expect((await stored(email, 'batches', 'b2')).seq).toBeGreaterThan((await stored(email, 'versions', 'v2')).seq);
  });

  it('a batch for a version the store and the send do not hold is refused version, and the rest of the send goes on', async () => {
    const email = 'refuse-version@sprinkles.test';
    await start(email);
    const answer = await only(email, [change('op-b9', 'batches', batch('b9', 'nope')), change('op-r2', 'recipes', recipe('r2'))]);
    expect(answer.results).toEqual([{ opKey: 'op-b9', outcome: 'refused', reason: 'version' }, expect.objectContaining({ opKey: 'op-r2', outcome: 'applied' })]);
    expect(await stored(email, 'batches', 'b9')).toBeNull();
  });

  it('a version whose sheetCode another version holds is refused sheetcode', async () => {
    const email = 'refuse-code@sprinkles.test';
    await start(email);
    const answer = await only(email, [change('op-v2', 'versions', version('v2', 'r1', 'V001'))]);
    expect(answer.results).toEqual([{ opKey: 'op-v2', outcome: 'refused', reason: 'sheetcode' }]);
  });

  it('the checks refuse tbl, id, shape, unsafe, fixed and opkey, each with its reason and nothing written for it', async () => {
    const email = 'refuse-checks@sprinkles.test';
    await start(email);
    const before = await counts(email);
    const answer = await only(email, [
      { ...change('op-t', 'recipes', recipe('r5')), tbl: 'nope' },
      { ...change('op-i', 'recipes', recipe('r6')), id: 'other' },
      { ...change('op-s', 'recipes', recipe('r7')), body: '5' },
      { ...change('op-u', 'recipes', recipe('r8')), body: '{"id":"r8","__proto__":{"x":1}}' },
      change('op-f', 'versions', version('v1', 'r1', 'V001', { recipeId: 'r9' }), { baseRev: 1 }),
      { ...change('', 'recipes', recipe('r10')) },
      { ...change('x'.repeat(129), 'recipes', recipe('r11')) },
      { ...change('op-nokey', 'recipes', recipe('r12')), opKey: undefined },
      { ...change('op-dup', 'recipes', recipe('r13')) },
      { ...change('op-dup', 'recipes', recipe('r14')) },
    ]);
    expect(answer.results.map((result) => [result.outcome, result.reason])).toEqual([
      ['refused', 'tbl'],
      ['refused', 'id'],
      ['refused', 'shape'],
      ['refused', 'unsafe'],
      ['refused', 'fixed'],
      ['refused', 'opkey'],
      ['refused', 'opkey'],
      ['refused', 'opkey'],
      ['applied', undefined],
      ['refused', 'opkey'],
    ]);
    expect(answer.results[7].opKey).toBeNull();
    // Only the one applied change wrote: its seq step, its record and its op row.
    expect(await counts(email)).toEqual({ ...before, seq: before.seq + 1, ops: before.ops + 1, records: before.records + 1 });
  });

  it('a body over 2,000,000 bytes is refused toolarge (called past the request cap)', async () => {
    const email = 'refuse-large@sprinkles.test';
    await start(email);
    const big = JSON.stringify(recipe('r-big', { note: 'x'.repeat(2000001) }));
    const response = await applyChanges(env.DB, await makerId(email), { changes: [{ opKey: 'op-big', tbl: 'recipes', id: 'r-big', baseRev: 0, base: null, body: big }], clears: [] }, DATA_VERSION);
    expect((await response.json()).results).toEqual([{ opKey: 'op-big', outcome: 'refused', reason: 'toolarge' }]);
  });

  it('an opKey logged for one record sent again for another record is refused opkey and nothing is written (DS10)', async () => {
    const email = 'refuse-opkey-reuse@sprinkles.test';
    await start(email);
    const before = await counts(email);
    const answer = await only(email, [change('op-v1', 'recipes', recipe('r-other'))]);
    expect(answer.results).toEqual([{ opKey: 'op-v1', outcome: 'refused', reason: 'opkey' }]);
    expect(await counts(email)).toEqual(before);
  });

  it('a new recipe whose every version in the send was refused, the store holding none, is refused noversion (X8); a recipe sent alone is applied', async () => {
    const email = 'refuse-noversion@sprinkles.test';
    await start(email);
    const answer = await only(email, [
      change('op-r2', 'recipes', recipe('r2')),
      change('op-v2', 'versions', version('v2', 'r2', 'V001')),
      change('op-r3', 'recipes', recipe('r3')),
    ]);
    expect(answer.results.map((result) => [result.opKey, result.outcome, result.reason])).toEqual([
      ['op-r2', 'refused', 'noversion'],
      ['op-v2', 'refused', 'sheetcode'],
      ['op-r3', 'applied', undefined],
    ]);
    expect(await stored(email, 'recipes', 'r2')).toBeNull();
    expect(await stored(email, 'recipes', 'r3')).not.toBeNull();
  });
});

describe('clears', () => {
  async function withKeptRow(email, tag = 'late') {
    await start(email, { more: [change('op-b1', 'batches', batch('b1', 'v1'))] });
    await only(email, [change(`op-${tag}`, 'versions', version('v1', 'r1', 'V001', { notes: 'late' }), { baseRev: 1 })]);
    return (await keptRows(email))[0];
  }

  it('an uncleared kept row cleared answers cleared true: cleared_at set, a new seq, the row still there; the same id again answers false', async () => {
    const email = 'clear-once@sprinkles.test';
    const kept = await withKeptRow(email);
    const before = await makerSeq(email);
    const answer = await only(email, [], [kept.kept_id]);
    expect(answer.clears).toEqual([{ keptId: kept.kept_id, cleared: true }]);
    const [row] = await keptRows(email);
    expect(row.cleared_at).not.toBeNull();
    expect(row.seq).toBe(before + 1);
    expect(await makerSeq(email)).toBe(before + 1);
    const again = await only(email, [], [kept.kept_id]);
    expect(again.clears).toEqual([{ keptId: kept.kept_id, cleared: false }]);
    expect(await makerSeq(email)).toBe(before + 1);
    expect(await seqsAreUnique(email)).toBe(true);
  });

  it('a clear of an unknown id, of an id twice in one send and of another maker\'s kept id answers false and moves makers.seq only for the first clear (K26)', async () => {
    const email = 'clear-edges@sprinkles.test';
    const other = 'clear-edges-other@sprinkles.test';
    const kept = await withKeptRow(email);
    const foreign = await withKeptRow(other, 'theirs');
    const before = await makerSeq(email);
    const answer = await only(email, [], ['no-such-id', foreign.kept_id, kept.kept_id, kept.kept_id]);
    expect(answer.clears).toEqual([
      { keptId: 'no-such-id', cleared: false },
      { keptId: foreign.kept_id, cleared: false },
      { keptId: kept.kept_id, cleared: true },
      { keptId: kept.kept_id, cleared: false },
    ]);
    expect(await makerSeq(email)).toBe(before + 1);
    expect((await keptRows(other))[0].cleared_at).toBeNull();
  });
});

describe('the request is refused before any D1 call', () => {
  // env.DB wrapped so a test can count D1 calls (as changes.workers.test.js does).
  function counting(db) {
    const log = { calls: 0 };
    const wrap = (statement) => ({
      real: statement,
      bind: (...values) => wrap(statement.bind(...values)),
      first: (...args) => (log.calls++, statement.first(...args)),
      all: (...args) => (log.calls++, statement.all(...args)),
      run: (...args) => (log.calls++, statement.run(...args)),
      raw: (...args) => (log.calls++, statement.raw(...args)),
    });
    return { log, prepare: (sql) => wrap(db.prepare(sql)), batch: (statements) => (log.calls++, db.batch(statements.map((statement) => statement.real))) };
  }

  it.each([
    ['a Content-Type that is not JSON is 415 type', { type: 'text/plain', body: { changes: [], clears: [] } }, 415, 'type'],
    ['no Content-Type is 415 type', { type: null, body: { changes: [], clears: [] } }, 415, 'type'],
    ['a body over 1,048,576 bytes is 413 toolarge', { body: `{"changes":[],"clears":[],"pad":"${'x'.repeat(1048577)}"}` }, 413, 'toolarge'],
    ['text that is not JSON is 400 body', { body: 'nope' }, 400, 'body'],
    ['JSON that is not an object is 400 body', { body: '[]' }, 400, 'body'],
    ['no changes array is 400 body', { body: { clears: [] } }, 400, 'body'],
    ['no clears array is 400 body', { body: { changes: [] } }, 400, 'body'],
    ['51 changes is 400 body', { body: { changes: Array.from({ length: 51 }, () => ({})), clears: [] } }, 400, 'body'],
    ['101 clears is 400 body', { body: { changes: [], clears: Array.from({ length: 101 }, (_, place) => `k${place}`) } }, 400, 'body'],
    ['a clear that is not text is 400 body', { body: { changes: [], clears: [5] } }, 400, 'body'],
  ])('%s', async (_name, options, status, error) => {
    const db = counting(env.DB);
    const response = await call('/api/changes', { email: 'refuse-request@sprinkles.test', method: 'POST', db, ...options });
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error });
    expect(db.log.calls).toBe(0);
  });

  it('a Content-Length over the cap is 413 before the body is read', async () => {
    const db = counting(env.DB);
    const response = await handleApi(
      new Request('https://x.test/api/changes', {
        method: 'POST',
        headers: {
          'cf-access-jwt-assertion': await sign('refuse-length@sprinkles.test'),
          'x-sprinkles-data-version': String(DATA_VERSION),
          'content-type': 'application/json',
          'content-length': '2000000',
        },
        body: '{}',
      }),
      { DB: db },
      OPTIONS,
    );
    expect(response.status).toBe(413);
    expect(db.log.calls).toBe(0);
  });

  it('PUT is 405 with Allow \'GET, POST\' and no D1 call', async () => {
    const db = counting(env.DB);
    const response = await call('/api/changes', { email: 'refuse-put@sprinkles.test', method: 'PUT', db, body: { changes: [], clears: [] } });
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('GET, POST');
    expect(db.log.calls).toBe(0);
  });

  it('accepts a JSON Content-Type with a charset', async () => {
    const response = await send('charset-send@sprinkles.test', [], [], { type: 'application/json; charset=utf-8' });
    expect(response.status).toBe(200);
  });
});

describe('what a send touches', () => {
  it('POST with changes [] and clears [] answers 200 with nothing, writes nothing and costs the preamble only (edge empty)', async () => {
    const email = 'empty-send@sprinkles.test';
    await pull(email);
    const before = await counts(email);
    const answer = await only(email, [], []);
    expect(answer).toEqual({ dataVersion: DATA_VERSION, results: [], clears: [] });
    expect(await counts(email)).toEqual(before);
  });

  it('one maker\'s send never reads or writes another maker\'s rows, though the record ids are the same', async () => {
    const mine = 'two-makers-mine@sprinkles.test';
    const theirs = 'two-makers-theirs@sprinkles.test';
    await start(mine);
    await start(theirs);
    const before = await counts(theirs);
    await only(mine, [change('op-e1', 'versions', version('v1', 'r1', 'V001', { notes: 'mine' }), { baseRev: 1 })]);
    expect(await counts(theirs)).toEqual(before);
    expect((await stored(theirs, 'versions', 'v1')).body.notes).toBe('first');
    expect((await stored(mine, 'versions', 'v1')).body.notes).toBe('mine');
  });

  it('a send at the caps, 50 changes and 100 clears, is answered in full', async () => {
    const email = 'caps-send@sprinkles.test';
    const changes = Array.from({ length: 50 }, (_, place) => change(`op-cap-${place}`, 'recipes', recipe(`r-cap-${place}`)));
    const clears = Array.from({ length: 100 }, (_, place) => `no-kept-${place}`);
    const answer = await only(email, changes, clears);
    expect(answer.results).toHaveLength(50);
    expect(answer.results.every((result) => result.outcome === 'applied')).toBe(true);
    expect(answer.clears).toHaveLength(100);
    expect(answer.clears.every((entry) => entry.cleared === false)).toBe(true);
  });

  it('answers the results in the order sent, though the store decides in another order', async () => {
    const email = 'answer-order@sprinkles.test';
    await start(email);
    const answer = await only(email, [
      change('op-b2', 'batches', batch('b2', 'v2')),
      change('op-v2', 'versions', version('v2', 'r1', 'V002')),
      change('op-r2', 'recipes', recipe('r2')),
    ]);
    expect(answer.results.map((result) => result.opKey)).toEqual(['op-b2', 'op-v2', 'op-r2']);
  });
});
