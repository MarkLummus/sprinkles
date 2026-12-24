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

describe('a next version fixes the parent it was made from (D-11, D-12, D-17)', () => {
  const V0 = version('v1', 'r1', 'V001');
  const EDITED = version('v1', 'r1', 'V001', { notes: 'edited elsewhere' });
  const child = (id = 'v2', { from = V0, parent = 'v1' } = {}) =>
    change(`op-${id}`, 'versions', version(id, 'r1', `C-${id}`, { parentVersionId: parent }), from === null ? {} : { madeFrom: { versionId: parent, body: from } });
  // The parent stands as EDITED at rev 2.
  async function editedParent(email, more) {
    await start(email, { more });
    await only(email, [change('op-edit', 'versions', EDITED, { baseRev: 1 })]);
  }
  const keptOf = async (email) => (await keptRows(email)).map((row) => [row.tbl, row.id, row.why, row.body.notes]);

  it('the parent, not locked, goes back to the body it was made from and the body it held is kept late-child; a repeat writes nothing', async () => {
    const email = 'next-restore@sprinkles.test';
    await editedParent(email);
    const first = await only(email, [child()]);
    expect(first.results[0]).toMatchObject({ outcome: 'applied', rev: 1, keptIds: ['k-op-v2-0'] });
    expect(await stored(email, 'versions', 'v1')).toMatchObject({ rev: 3, body: V0 });
    expect(await keptOf(email)).toEqual([['versions', 'v1', 'late-child', 'edited elsewhere']]);
    expect(await seqsAreUnique(email)).toBe(true);
    const before = await counts(email);
    expect((await only(email, [child()])).results).toEqual(first.results);
    expect(await counts(email)).toEqual(before);
  });

  it('a third device\'s edit that arrives after the restore is late-child and the parent stays', async () => {
    const email = 'next-third@sprinkles.test';
    await editedParent(email);
    await only(email, [child()]);
    const late = await only(email, [change('op-third', 'versions', version('v1', 'r1', 'V001', { notes: 'third' }), { baseRev: 2 })]);
    expect(late.results[0].outcome).toBe('late');
    expect(await stored(email, 'versions', 'v1')).toMatchObject({ rev: 3, body: V0 });
    expect((await keptOf(email)).map((row) => row[3])).toEqual(['edited elsewhere', 'third']);
  });

  it.each([
    ['a batch', 'batches', () => batch('b1', 'v1')],
    ['another version', 'versions', () => version('v9', 'r1', 'C-v9', { parentVersionId: 'v1' })],
  ])('the parent already locked by %s stands, the new version lands, and the body it was made from is kept once (D-17)', async (_name, tbl, body) => {
    const email = `next-locked-${tbl}@sprinkles.test`;
    await editedParent(email);
    await only(email, [change('op-lock', tbl, body())]);
    expect((await only(email, [child()])).results[0]).toMatchObject({ outcome: 'applied', keptIds: ['k-op-v2-0'] });
    expect((await only(email, [child('v3')])).results[0].keptIds).toBeUndefined();
    expect(await stored(email, 'versions', 'v1')).toMatchObject({ rev: 2, body: EDITED });
    expect(await keptOf(email)).toEqual([['versions', 'v1', 'late-child', 'first']]);
  });

  it('a chain sent in one request (a next version, its next version and a batch on that) moves only the first parent', async () => {
    const email = 'next-chain@sprinkles.test';
    await editedParent(email);
    const two = JSON.parse(child().body);
    const three = version('v3', 'r1', 'C-v3', { parentVersionId: 'v2' });
    const answer = await only(email, [
      change('op-b3', 'batches', batch('b3', 'v3'), { madeFrom: { versionId: 'v3', body: three } }),
      change('op-v3', 'versions', three, { madeFrom: { versionId: 'v2', body: two } }),
      child(),
      child('v4'),
    ]);
    expect(answer.results.map((result) => result.outcome)).toEqual(['applied', 'applied', 'applied', 'applied']);
    expect((await stored(email, 'versions', 'v1')).body).toEqual(V0);
    expect((await stored(email, 'versions', 'v2')).rev).toBe(1);
    expect((await stored(email, 'versions', 'v3')).rev).toBe(1);
    expect(await keptOf(email)).toEqual([['versions', 'v1', 'late-child', 'edited elsewhere']]);
  });

  it('guard: a parent as it was made from costs one row and no copy, and two next versions of it land as siblings (D-12)', async () => {
    const email = 'next-siblings@sprinkles.test';
    await start(email);
    const before = await counts(email);
    await only(email, [child()]);
    await only(email, [child('v3')]);
    expect(await counts(email)).toEqual({ seq: before.seq + 2, ops: before.ops + 2, records: before.records + 2, kept: 0 });
    expect((await stored(email, 'versions', 'v1')).rev).toBe(1);
  });

  it('guard: a next version from a build that names no madeFrom is applied and leaves the parent, whatever it holds', async () => {
    const email = 'next-old-build@sprinkles.test';
    await editedParent(email);
    expect((await only(email, [child('v2', { from: null })])).results[0].outcome).toBe('applied');
    expect(await stored(email, 'versions', 'v1')).toMatchObject({ rev: 2, body: EDITED });
    expect(await keptOf(email)).toEqual([]);
  });

  it('guard: a next version that names its madeFrom is taken, never refused (run on the unchanged code, this is the live Worker)', async () => {
    const email = 'next-old-worker@sprinkles.test';
    await editedParent(email);
    expect((await only(email, [child()])).results[0].outcome).toBe('applied');
    expect(await stored(email, 'versions', 'v2')).not.toBeNull();
  });

  it.each([
    ['edit then next version', true],
    ['next version then edit', false],
  ])('Promise.all of an edit of the parent and the next version (%s) ends with the parent as it was made from and the edit kept', async (_name, editFirst) => {
    const email = `next-race-${editFirst ? 'en' : 'ne'}@sprinkles.test`;
    await start(email);
    const edit = change('op-edit', 'versions', EDITED, { baseRev: 1 });
    const sends = editFirst ? [[edit], [child()]] : [[child()], [edit]];
    await Promise.all(sends.map((changes) => send(email, changes)));
    expect(await stored(email, 'versions', 'v2')).not.toBeNull();
    expect((await stored(email, 'versions', 'v1')).body).toEqual(V0);
    expect(await keptOf(email)).toEqual([['versions', 'v1', 'late-child', 'edited elsewhere']]);
    expect(await seqsAreUnique(email)).toBe(true);
  });

  it('an edit of the parent stored between the read and the write is seen: the send is decided again and restores', async () => {
    const email = 'next-hook-edit@sprinkles.test';
    await start(email);
    const db = interfering(env.DB, [{ before: () => rewrite(email, 'versions', 'v1', EDITED) }]);
    expect((await (await send(email, [child()], [], { db })).json()).results[0].outcome).toBe('applied');
    expect(db.state.writes).toBe(2);
    expect((await stored(email, 'versions', 'v1')).body).toEqual(V0);
    expect(await keptOf(email)).toEqual([['versions', 'v1', 'late-child', 'edited elsewhere']]);
  });

  it.each([
    ['a batch', 'batches', () => batch('b-other', 'v1')],
    ['another version', 'versions', () => version('v-other', 'r1', 'V009', { parentVersionId: 'v1' })],
  ])('%s stored for the parent between the restore\'s read and write rolls the restore back, and the parent stands (A8)', async (_name, tbl, body) => {
    const email = `next-hook-lock-${tbl}@sprinkles.test`;
    await editedParent(email);
    const db = interfering(env.DB, [{ before: () => insertRecord(email, tbl, body()) }]);
    expect((await (await send(email, [child()], [], { db })).json()).results[0].outcome).toBe('applied');
    expect(db.state.writes).toBe(2);
    expect((await stored(email, 'versions', 'v1')).body).toEqual(EDITED);
    expect(await keptOf(email)).toEqual([['versions', 'v1', 'late-child', 'first']]);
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

// ---- two sends at once, and a write that did not land ----

// Another device's write made straight into D1, with the seq step the Worker's own writes take.
async function rewrite(email, tbl, id, body) {
  const maker = await makerId(email);
  await env.DB.batch([
    env.DB.prepare('UPDATE makers SET seq = seq + 1 WHERE maker_id = ?1').bind(maker),
    env.DB.prepare("UPDATE records SET rev = rev + 1, seq = (SELECT seq FROM makers WHERE maker_id = ?1), body = ?4, updated_at = 'other' WHERE maker_id = ?1 AND tbl = ?2 AND id = ?3").bind(maker, tbl, id, JSON.stringify(body)),
  ]);
}
async function insertRecord(email, tbl, body) {
  const maker = await makerId(email);
  await env.DB.batch([
    env.DB.prepare('UPDATE makers SET seq = seq + 1 WHERE maker_id = ?1').bind(maker),
    env.DB.prepare("INSERT INTO records (maker_id, tbl, id, rev, seq, body, updated_at) VALUES (?1, ?2, ?3, 1, (SELECT seq FROM makers WHERE maker_id = ?1), ?4, 'other')").bind(maker, tbl, body.id, JSON.stringify(body)),
  ]);
}

// env.DB wrapped so a test can act between the read batch and the write batch of a send: hooks[n] runs just
// before the n-th write batch (the one holding an op row insert) and may throw instead of letting it run.
// onFailure is called when a write batch fails, after D1 has rolled it back.
function interfering(db, hooks, onFailure) {
  const state = { writes: 0, failures: [], seen: [] };
  const wrap = (statement, sql) => ({
    real: statement,
    sql,
    bind: (...values) => wrap(statement.bind(...values), sql),
    first: (...args) => statement.first(...args),
    all: (...args) => statement.all(...args),
    run: (...args) => statement.run(...args),
    raw: (...args) => statement.raw(...args),
  });
  return {
    state,
    prepare: (sql) => wrap(db.prepare(sql), sql),
    batch: async (statements) => {
      const writing = statements.some((statement) => /INSERT INTO applied_ops/.test(statement.sql));
      try {
        if (writing) {
          const hook = hooks[state.writes];
          state.writes += 1;
          if (hook?.before) await hook.before();
          if (hook?.throws) throw hook.throws;
        }
        return await db.batch(statements.map((statement) => statement.real));
      } catch (error) {
        if (writing) {
          state.failures.push(error);
          if (onFailure) state.seen.push(await onFailure());
        }
        throw error;
      }
    },
  };
}

const notesOf = (body) => body.notes ?? body.name;
// Every body the send sees must be the record's body or a kept copy of it: nothing is lost.
async function visibleNotes(email, tbl, id) {
  const kept = (await keptRows(email)).filter((row) => row.tbl === tbl && row.id === id).map((row) => notesOf(row.body));
  return new Set([notesOf((await stored(email, tbl, id)).body), ...kept]);
}

describe('two sends at once for one record', () => {
  const E1 = version('v1', 'r1', 'V001', { notes: 'from A' });
  const E2 = version('v1', 'r1', 'V001', { notes: 'from B' });

  it.each([
    ['A then B', [E1, E2]],
    ['B then A', [E2, E1]],
  ])('two edits from one base (%s) end applied and clash, never a lost body', async (_name, [first, second]) => {
    const email = `race-edits-${first.notes === 'from A' ? 'ab' : 'ba'}@sprinkles.test`;
    await start(email);
    const [one, two] = await Promise.all([
      send(email, [change('op-1', 'versions', first, { baseRev: 1 })]).then((response) => response.json()),
      send(email, [change('op-2', 'versions', second, { baseRev: 1 })]).then((response) => response.json()),
    ]);
    expect([one.results[0].outcome, two.results[0].outcome].sort()).toEqual(['applied', 'clash']);
    expect(await visibleNotes(email, 'versions', 'v1')).toEqual(new Set(['from A', 'from B']));
    expect(await seqsAreUnique(email)).toBe(true);
  });

  it('two creates of one id with different bodies end applied and clash, with a kept copy', async () => {
    const email = 'race-creates@sprinkles.test';
    await pull(email);
    const [one, two] = await Promise.all([
      send(email, [change('op-1', 'recipes', recipe('r-same', { name: 'A' }))]).then((response) => response.json()),
      send(email, [change('op-2', 'recipes', recipe('r-same', { name: 'B' }))]).then((response) => response.json()),
    ]);
    expect([one.results[0].outcome, two.results[0].outcome].sort()).toEqual(['applied', 'clash']);
    expect(await visibleNotes(email, 'recipes', 'r-same')).toEqual(new Set(['A', 'B']));
    expect(await keptRows(email)).toHaveLength(1);
    expect(await seqsAreUnique(email)).toBe(true);
  });

  it('two sends of one opKey answer the same result, leave one op row and answer no 500 (N10)', async () => {
    const email = 'race-opkey@sprinkles.test';
    await start(email);
    const same = change('op-twin', 'versions', E1, { baseRev: 1 });
    const [one, two] = await Promise.all([send(email, [same]), send(email, [same])]);
    expect([one.status, two.status]).toEqual([200, 200]);
    const [first, second] = [await one.json(), await two.json()];
    expect(first.results).toEqual(second.results);
    expect(first.results[0]).toMatchObject({ outcome: 'applied', rev: 2 });
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM applied_ops WHERE maker_id = ?1 AND op_key = 'op-twin'").bind(await makerId(email)).first()).n).toBe(1);
    expect((await stored(email, 'versions', 'v1')).rev).toBe(2);
  });

  it('a GET page read at the same time as a send is a seq prefix of what the store holds afterwards', async () => {
    const email = 'race-pull@sprinkles.test';
    await start(email);
    const changes = Array.from({ length: 10 }, (_, place) => change(`op-p${place}`, 'recipes', recipe(`r-p${place}`)));
    const [page] = await Promise.all([pull(email, 'after=0&limit=100'), send(email, changes)]);
    const all = await pull(email, 'after=0&limit=100');
    expect(page.items.map((item) => item.seq)).toEqual(all.items.slice(0, page.items.length).map((item) => item.seq));
  });
});

describe('a write batch that did not land', () => {
  const edit = (notes) => change('op-e', 'versions', version('v1', 'r1', 'V001', { notes }), { baseRev: 1 });

  it('rolls back whole when the record moved between the read and the write, and the second try decides again', async () => {
    const email = 'retry-once@sprinkles.test';
    await start(email);
    const snapshots = [];
    let seqAfterOther;
    const db = interfering(
      env.DB,
      [{ before: async () => { await rewrite(email, 'versions', 'v1', version('v1', 'r1', 'V001', { notes: 'moved' })); seqAfterOther = await makerSeq(email); } }],
      async () => ({ seq: await makerSeq(email), ops: await opCount(email), kept: (await keptRows(email)).length }),
    );
    const response = await send(email, [edit('mine')], [], { db });
    expect(response.status).toBe(200);
    snapshots.push(...db.state.seen);
    // The first batch left nothing: no seq step, no op row, no kept copy.
    expect(snapshots).toEqual([{ seq: seqAfterOther, ops: 2, kept: 0 }]);
    const answer = await response.json();
    expect(answer.results[0]).toMatchObject({ opKey: 'op-e', outcome: 'clash', rev: 3, keptIds: ['k-op-e-0'] });
    expect(await visibleNotes(email, 'versions', 'v1')).toEqual(new Set(['mine', 'moved']));
    expect(await seqsAreUnique(email)).toBe(true);
  });

  it('answers 503 busy after three tries that each rolled back, with nothing written', async () => {
    const email = 'retry-busy@sprinkles.test';
    await start(email);
    const move = (notes) => ({ before: () => rewrite(email, 'versions', 'v1', version('v1', 'r1', 'V001', { notes })) });
    const db = interfering(env.DB, [move('m1'), move('m2'), move('m3')]);
    const response = await send(email, [edit('mine')], [], { db });
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'busy' });
    expect(db.state.writes).toBe(3);
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM applied_ops WHERE maker_id = ?1 AND op_key = 'op-e'").bind(await makerId(email)).first()).n).toBe(0);
    expect(await keptRows(email)).toEqual([]);
    expect((await stored(email, 'versions', 'v1')).body.notes).toBe('m3');
  });

  it('decides again when the error names no constraint but the record moved (K25)', async () => {
    const email = 'retry-by-state@sprinkles.test';
    await start(email);
    const db = interfering(env.DB, [
      { before: () => rewrite(email, 'versions', 'v1', version('v1', 'r1', 'V001', { notes: 'moved' })), throws: new Error('storage hiccup') },
    ]);
    const response = await send(email, [edit('mine')], [], { db });
    expect(response.status).toBe(200);
    expect((await response.json()).results[0].outcome).toBe('clash');
    expect(db.state.writes).toBe(2);
  });

  it('answers 500 failed, and does not try again, when the write failed with nothing moved', async () => {
    const email = 'retry-nothing-moved@sprinkles.test';
    await start(email);
    const db = interfering(env.DB, [{ throws: new Error('storage hiccup') }]);
    const response = await send(email, [edit('mine')], [], { db });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'failed' });
    expect(db.state.writes).toBe(1);
  });
});

describe('a version edit and what locks the version, at once (CLASH-03, K22)', () => {
  const V0 = version('v1', 'r1', 'V001');
  const edit = change('op-edit', 'versions', version('v1', 'r1', 'V001', { notes: 'the edit' }), { baseRev: 1 });
  const newBatch = change('op-batch', 'batches', batch('b1', 'v1'), { madeFrom: { versionId: 'v1', body: V0 } });

  it.each([
    ['edit then batch', true],
    ['batch then edit', false],
  ])('Promise.all of a version edit and a new batch made from it (%s) ends with the batch stored and the version never standing edited over a batch', async (_name, editFirst) => {
    const email = `race-edit-batch-${editFirst ? 'eb' : 'be'}@sprinkles.test`;
    await start(email);
    const sends = editFirst ? [[edit], [newBatch]] : [[newBatch], [edit]];
    await Promise.all(sends.map((changes) => send(email, changes)));
    expect(await stored(email, 'batches', 'b1')).not.toBeNull();
    // The version is what the batch was made from, and the edit is kept, late.
    expect((await stored(email, 'versions', 'v1')).body.notes).toBe('first');
    expect((await keptRows(email)).map((row) => [row.why, row.body.notes])).toEqual([['late-batch', 'the edit']]);
    expect(await seqsAreUnique(email)).toBe(true);
  });

  it('a batch stored between the edit\'s read and write rolls the edit back, and it is decided again as late-batch', async () => {
    const email = 'hook-edit-batch@sprinkles.test';
    await start(email);
    const db = interfering(env.DB, [{ before: () => insertRecord(email, 'batches', batch('b-other', 'v1')) }]);
    const answer = await (await send(email, [edit], [], { db })).json();
    expect(answer.results[0]).toMatchObject({ outcome: 'late', rev: 1 });
    expect((await stored(email, 'versions', 'v1')).rev).toBe(1);
    expect((await keptRows(email)).map((row) => row.why)).toEqual(['late-batch']);
  });

  it.each([
    ['edit then child', true],
    ['child then edit', false],
  ])('Promise.all of a version edit and a new child of the version (%s) ends with the child stored and the edit kept late or applied first', async (_name, editFirst) => {
    const email = `race-edit-child-${editFirst ? 'ec' : 'ce'}@sprinkles.test`;
    await start(email);
    const child = change('op-child', 'versions', version('v2', 'r1', 'V002', { parentVersionId: 'v1' }));
    const sends = editFirst ? [[edit], [child]] : [[child], [edit]];
    await Promise.all(sends.map((changes) => send(email, changes)));
    expect(await stored(email, 'versions', 'v2')).not.toBeNull();
    const v1 = await stored(email, 'versions', 'v1');
    const kept = await keptRows(email);
    const lateKept = kept.length === 1 && kept[0].why === 'late-child' && v1.rev === 1 && v1.body.notes === 'first';
    const appliedFirst = kept.length === 0 && v1.rev === 2 && v1.body.notes === 'the edit';
    expect(lateKept || appliedFirst).toBe(true);
    expect(await seqsAreUnique(email)).toBe(true);
  });

  it('a child stored between the edit\'s read and write rolls the edit back, and it is decided again as late-child', async () => {
    const email = 'hook-edit-child@sprinkles.test';
    await start(email);
    const db = interfering(env.DB, [{ before: () => insertRecord(email, 'versions', version('v-child', 'r1', 'V009', { parentVersionId: 'v1' })) }]);
    const answer = await (await send(email, [edit], [], { db })).json();
    expect(answer.results[0].outcome).toBe('late');
    expect((await keptRows(email)).map((row) => row.why)).toEqual(['late-child']);
  });
});

describe('two new versions with one Sheet code (K22, N12, DS11)', () => {
  it('Promise.all of two creates under different ids ends with one applied and one refused sheetcode', async () => {
    const email = 'race-code@sprinkles.test';
    await start(email);
    const [one, two] = await Promise.all([
      send(email, [change('op-a', 'versions', version('v-a', 'r1', 'V777'))]).then((response) => response.json()),
      send(email, [change('op-b', 'versions', version('v-b', 'r1', 'V777'))]).then((response) => response.json()),
    ]);
    const outcomes = [one.results[0], two.results[0]].map((result) => [result.outcome, result.reason]).sort();
    expect(outcomes).toEqual([['applied', undefined], ['refused', 'sheetcode']]);
    const held = (await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE maker_id = ?1 AND tbl = 'versions' AND json_extract(body, '$.sheetCode') = 'V777'").bind(await makerId(email)).first()).n;
    expect(held).toBe(1);
  });

  it('a version stored with the code between the read and the write rolls the create back, and it is refused sheetcode', async () => {
    const email = 'hook-code@sprinkles.test';
    await start(email);
    const db = interfering(env.DB, [{ before: () => insertRecord(email, 'versions', version('v-other', 'r1', 'V888')) }]);
    const answer = await (await send(email, [change('op-a', 'versions', version('v-a', 'r1', 'V888'))], [], { db })).json();
    expect(answer.results).toEqual([{ opKey: 'op-a', outcome: 'refused', reason: 'sheetcode' }]);
    expect(await stored(email, 'versions', 'v-a')).toBeNull();
  });
});

describe('a D-11 restore and what races it (K23, A8)', () => {
  const V0 = version('v1', 'r1', 'V001');
  const V1 = version('v1', 'r1', 'V001', { notes: 'edited elsewhere' });
  // The version stands as V1 at rev 2; a device that made its batch from V0 sends the restore.
  async function restoreSetup(email) {
    await start(email);
    await only(email, [change('op-v1-edit', 'versions', V1, { baseRev: 1 })]);
  }
  const restoreBatch = (id = 'b-restore') => change(`op-${id}`, 'batches', batch(id, 'v1'), { madeFrom: { versionId: 'v1', body: V0 } });
  // A batch made from the body the store holds: it takes no restore, and it locks the version.
  const plainBatch = (id = 'b-plain') => change(`op-${id}`, 'batches', batch(id, 'v1'), { madeFrom: { versionId: 'v1', body: V1 } });

  it.each([
    ['restore then edit', true],
    ['edit then restore', false],
  ])('Promise.all of a restore and an edit of the version (%s) never misses silently and loses no body', async (_name, restoreFirst) => {
    const email = `race-restore-edit-${restoreFirst ? 're' : 'er'}@sprinkles.test`;
    await restoreSetup(email);
    const editTwo = change('op-edit2', 'versions', version('v1', 'r1', 'V001', { notes: 'E2' }), { baseRev: 2 });
    const sends = restoreFirst ? [[restoreBatch()], [editTwo]] : [[editTwo], [restoreBatch()]];
    await Promise.all(sends.map((changes) => send(email, changes)));
    expect(await stored(email, 'batches', 'b-restore')).not.toBeNull();
    expect((await stored(email, 'versions', 'v1')).body.notes).toBe('first');
    expect(await visibleNotes(email, 'versions', 'v1')).toContain('E2');
    expect(await seqsAreUnique(email)).toBe(true);
  });

  it.each([
    ['restore then plain batch', true],
    ['plain batch then restore', false],
  ])('Promise.all of a restore and a second new batch made from the stored body (%s) never changes the version while another batch names it, and loses no body', async (_name, restoreFirst) => {
    const email = `race-restore-batch-${restoreFirst ? 'rb' : 'br'}@sprinkles.test`;
    await restoreSetup(email);
    const sends = restoreFirst ? [[restoreBatch()], [plainBatch()]] : [[plainBatch()], [restoreBatch()]];
    await Promise.all(sends.map((changes) => send(email, changes)));
    expect(await stored(email, 'batches', 'b-restore')).not.toBeNull();
    expect(await stored(email, 'batches', 'b-plain')).not.toBeNull();
    const seen = await visibleNotes(email, 'versions', 'v1');
    expect(seen.has('first')).toBe(true);
    expect(seen.has('edited elsewhere')).toBe(true);
    expect(await seqsAreUnique(email)).toBe(true);
  });

  it.each([
    ['restore then child', true],
    ['child then restore', false],
  ])('Promise.all of a restore and a new child of the version (%s) never changes the version while the child names it, and loses no body', async (_name, restoreFirst) => {
    const email = `race-restore-child-${restoreFirst ? 'rc' : 'cr'}@sprinkles.test`;
    await restoreSetup(email);
    const child = change('op-child', 'versions', version('v2', 'r1', 'V002', { parentVersionId: 'v1' }));
    const sends = restoreFirst ? [[restoreBatch()], [child]] : [[child], [restoreBatch()]];
    await Promise.all(sends.map((changes) => send(email, changes)));
    expect(await stored(email, 'batches', 'b-restore')).not.toBeNull();
    expect(await stored(email, 'versions', 'v2')).not.toBeNull();
    const seen = await visibleNotes(email, 'versions', 'v1');
    expect(seen.has('first')).toBe(true);
    expect(seen.has('edited elsewhere')).toBe(true);
    expect(await seqsAreUnique(email)).toBe(true);
  });

  it('a batch stored for the version between the restore\'s read and write rolls the restore back: the version keeps the stored body and the madeFrom body is kept (A8)', async () => {
    const email = 'hook-restore-batch@sprinkles.test';
    await restoreSetup(email);
    const db = interfering(env.DB, [{ before: () => insertRecord(email, 'batches', batch('b-other', 'v1')) }]);
    const answer = await (await send(email, [restoreBatch()], [], { db })).json();
    expect(answer.results[0]).toMatchObject({ outcome: 'applied', keptIds: ['k-op-b-restore-0'] });
    expect(db.state.writes).toBe(2);
    const v1 = await stored(email, 'versions', 'v1');
    expect(v1.rev).toBe(2);
    expect(v1.body.notes).toBe('edited elsewhere');
    expect((await keptRows(email)).map((row) => [row.tbl, row.id, row.why, row.body.notes])).toEqual([['versions', 'v1', 'late-batch', 'first']]);
    expect(await stored(email, 'batches', 'b-restore')).not.toBeNull();
  });

  it('a child stored for the version between the restore\'s read and write rolls the restore back the same way (A8)', async () => {
    const email = 'hook-restore-child@sprinkles.test';
    await restoreSetup(email);
    const db = interfering(env.DB, [{ before: () => insertRecord(email, 'versions', version('v-child', 'r1', 'V009', { parentVersionId: 'v1' })) }]);
    const answer = await (await send(email, [restoreBatch()], [], { db })).json();
    expect(answer.results[0].outcome).toBe('applied');
    expect(db.state.writes).toBe(2);
    expect((await stored(email, 'versions', 'v1')).body.notes).toBe('edited elsewhere');
    expect((await keptRows(email)).map((row) => row.body.notes)).toEqual(['first']);
  });

  it('an edit of the version made between the restore\'s read and write rolls the restore back, and it is decided again (K23)', async () => {
    const email = 'hook-restore-edit@sprinkles.test';
    await restoreSetup(email);
    const db = interfering(env.DB, [{ before: () => rewrite(email, 'versions', 'v1', version('v1', 'r1', 'V001', { notes: 'E3' })) }]);
    const answer = await (await send(email, [restoreBatch()], [], { db })).json();
    expect(answer.results[0].outcome).toBe('applied');
    expect(db.state.writes).toBe(2);
    expect((await stored(email, 'versions', 'v1')).body.notes).toBe('first');
    expect((await keptRows(email)).map((row) => row.body.notes)).toEqual(['E3']);
  });
});
