// Plan 16-08, Task 2: the seed is written once, in any order, and never over a maker's record
// (D-01, D-02, STORE-02, STORE-03) in workerd against a local D1. D1 rows persist between the tests of
// one file, so every test makes a maker of its own.
import { env } from 'cloudflare:workers';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import { handleApi } from './api.js';
import { DATA_VERSION } from './dataVersion.js';
import { ensureSeeded } from './seed.js';
import { SEED_RECORDS, SEED_REV } from './seed.generated.js';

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

async function call(path, email, db = env.DB) {
  const headers = { 'cf-access-jwt-assertion': await sign(email), 'x-sprinkles-data-version': String(DATA_VERSION) };
  return handleApi(new Request(`https://x.test${path}`, { headers }), { DB: db }, OPTIONS);
}

// env.DB wrapped so a test can see every statement prepared and every batch made.
function recording(db) {
  const log = { prepared: [], batches: 0 };
  return {
    log,
    prepare(sql) {
      log.prepared.push(sql);
      return db.prepare(sql);
    },
    batch(statements) {
      log.batches += 1;
      return db.batch(statements);
    },
  };
}

// A maker row with nothing seeded, for the tests that call ensureSeeded directly.
async function bareMaker(name) {
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO makers (maker_id, email, created_at) VALUES (?1, ?2, ?3)')
    .bind(id, `${name}@sprinkles.test`, '2026-12-13T00:00:00.000Z')
    .run();
  return id;
}

const copyOf = async (id) =>
  (await env.DB.prepare('SELECT tbl, id, rev, seq, body FROM records WHERE maker_id = ?1 ORDER BY seq').bind(id).all()).results;
const makerRow = (id) => env.DB.prepare('SELECT seed_rev, seq FROM makers WHERE maker_id = ?1').bind(id).first();
const makerIdOf = async (email) => (await env.DB.prepare('SELECT maker_id FROM makers WHERE email = ?1').bind(email).first()).maker_id;
const SEEDED = SEED_RECORDS.map(({ tbl, id, body }, index) => ({ tbl, id, rev: 1, seq: index + 1, body }));
const seqs = (rows) => rows.map((row) => row.seq);
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
const extra = (id, addedIn = 2, tbl = 'recipes') => ({ tbl, id, addedIn, body: JSON.stringify({ id }) });

describe('the first seed', () => {
  it('three concurrent first requests for one maker end with 39 records, seed_rev 1 and seq 1 to 39 each once', async () => {
    const email = 'concurrent@sprinkles.test';
    const answers = await Promise.all([call('/api/state', email), call('/api/copy?limit=200', email), call('/api/state', email)]);
    for (const answer of answers) expect(answer.status).toBe(200);
    const id = await makerIdOf(email);
    const rows = await copyOf(id);
    expect(rows).toEqual(SEEDED);
    expect(seqs(rows)).toEqual(range(1, 39));
    expect(await makerRow(id)).toEqual({ seed_rev: SEED_REV, seq: 39 });
  });

  it.each([
    ['a', 'b', 'c'],
    ['a', 'c', 'b'],
    ['b', 'a', 'c'],
    ['b', 'c', 'a'],
    ['c', 'a', 'b'],
    ['c', 'b', 'a'],
  ])('three empty devices %s, %s, %s in turn end with one copy of every seeded record', async (...order) => {
    const email = `order-${order.join('')}@sprinkles.test`;
    // The Worker cannot tell the devices apart, and none of them sends a seed record; each only asks.
    for (const device of order) {
      const path = device === 'a' ? '/api/state' : '/api/copy?after=0&limit=200';
      expect((await call(path, email)).status).toBe(200);
    }
    const id = await makerIdOf(email);
    expect(await copyOf(id)).toEqual(SEEDED);
    expect(await makerRow(id)).toEqual({ seed_rev: SEED_REV, seq: 39 });
  });

  it('a repeat request at the seed revision sends no write statement', async () => {
    const email = 'repeat-no-write@sprinkles.test';
    await call('/api/state', email);
    const db = recording(env.DB);
    expect((await call('/api/copy?after=0&limit=200', email, db)).status).toBe(200);
    expect(db.log.prepared.some((sql) => /json_each/i.test(sql))).toBe(false); // not even the lookup
    const writes = db.log.prepared.filter((sql) => /^\s*(INSERT|UPDATE|DELETE|REPLACE)/i.test(sql));
    expect(writes).toEqual([]);
  });

  it('running the seed again with the same seed revision leaves every record and its rev unchanged', async () => {
    const id = await bareMaker('twice');
    await ensureSeeded(env.DB, id);
    const before = await copyOf(id);
    const makerBefore = await makerRow(id);
    await ensureSeeded(env.DB, id);
    expect(await copyOf(id)).toEqual(before);
    expect(await makerRow(id)).toEqual(makerBefore);
    expect(before).toEqual(SEEDED);
  });

  it('keeps a version and a batch that share an id string, and adjacent ids, as separate records', async () => {
    const id = await bareMaker('adjacent');
    const records = [extra('x1', 1, 'versions'), extra('x1', 1, 'batches'), extra('x2', 1, 'versions'), extra('x1', 1, 'recipes')];
    await ensureSeeded(env.DB, id, { records, rev: 1 });
    const rows = await copyOf(id);
    expect(rows.map(({ tbl, id: rid, seq }) => [tbl, rid, seq])).toEqual([
      ['versions', 'x1', 1],
      ['batches', 'x1', 2],
      ['versions', 'x2', 3],
      ['recipes', 'x1', 4],
    ]);
  });
});

describe('a later seed revision', () => {
  it('adds exactly the new record to a maker already at revision 1, with the next seq, and touches no other row', async () => {
    const id = await bareMaker('rev2');
    await ensureSeeded(env.DB, id);
    const before = await copyOf(id);
    await ensureSeeded(env.DB, id, { records: [...SEED_RECORDS, extra('new-recipe')], rev: 2 });
    const after = await copyOf(id);
    expect(after.slice(0, 39)).toEqual(before);
    expect(after).toHaveLength(40);
    expect(after[39]).toMatchObject({ tbl: 'recipes', id: 'new-recipe', rev: 1, seq: 40 });
    expect(await makerRow(id)).toEqual({ seed_rev: 2, seq: 40 });
  });

  it('keeps a record whose body was changed in D1 when a later run carries a different body for the same id', async () => {
    const id = await bareMaker('edited');
    await ensureSeeded(env.DB, id);
    const target = SEED_RECORDS[0];
    await env.DB.prepare("UPDATE records SET body = '{\"mine\":true}', rev = 3 WHERE maker_id = ?1 AND tbl = ?2 AND id = ?3")
      .bind(id, target.tbl, target.id)
      .run();
    const changed = SEED_RECORDS.map((record) => ({ ...record, body: '{"theirs":true}' }));
    await ensureSeeded(env.DB, id, { records: [...changed, extra('another')], rev: 2 });
    const rows = await copyOf(id);
    expect(rows[0]).toMatchObject({ id: target.id, rev: 3, seq: 1, body: '{"mine":true}' });
    expect(rows.slice(1, 39).every((row, index) => row.body === SEED_RECORDS[index + 1].body)).toBe(true);
    expect(rows).toHaveLength(40);
  });

  it('a revision with no new record only raises seed_rev', async () => {
    const id = await bareMaker('nonew');
    await ensureSeeded(env.DB, id);
    await ensureSeeded(env.DB, id, { records: SEED_RECORDS, rev: 2 });
    expect(await copyOf(id)).toEqual(SEEDED);
    expect(await makerRow(id)).toEqual({ seed_rev: 2, seq: 39 });
  });

  it('ignores a record that ships in a revision above the one asked for', async () => {
    const id = await bareMaker('toonew');
    await ensureSeeded(env.DB, id, { records: [extra('now', 1), extra('later', 2)], rev: 1 });
    expect((await copyOf(id)).map((row) => row.id)).toEqual(['now']);
  });
});

describe('the seed lookup and the conflict target', () => {
  it('seeds 120 records given through the records option: the lookup binds two parameters, not one per record', async () => {
    const id = await bareMaker('big');
    const records = Array.from({ length: 120 }, (_, index) => extra(`bulk-${index}`, 1));
    await ensureSeeded(env.DB, id, { records, rev: 1 });
    const rows = await copyOf(id);
    expect(rows).toHaveLength(120);
    expect(seqs(rows)).toEqual(range(1, 120));
    // Held already, with the seed revision wound back: the lookup finds all 120 and writes none.
    await env.DB.prepare('UPDATE makers SET seed_rev = 0 WHERE maker_id = ?1').bind(id).run();
    await ensureSeeded(env.DB, id, { records, rev: 1 });
    expect(await copyOf(id)).toEqual(rows);
    expect(await makerRow(id)).toEqual({ seed_rev: 1, seq: 120 });
  });

  it('binds the maker_id and one array to the lookup', async () => {
    const id = await bareMaker('twobinds');
    const lookups = [];
    const spy = {
      prepare(sql) {
        const statement = env.DB.prepare(sql);
        if (!/json_each/i.test(sql)) return statement;
        return {
          bind(...values) {
            lookups.push(values);
            return statement.bind(...values);
          },
        };
      },
      batch: (statements) => env.DB.batch(statements),
    };
    await ensureSeeded(spy, id, { records: Array.from({ length: 120 }, (_, index) => extra(`b-${index}`, 1)), rev: 1 });
    expect(lookups).toHaveLength(1);
    expect(lookups[0]).toHaveLength(2);
    expect(lookups[0][0]).toBe(id);
    expect(JSON.parse(lookups[0][1])).toHaveLength(120);
  });

  it('fails the batch when a seed record\'s seq clashes with a record already at that seq, and leaves the maker\'s records as before', async () => {
    const id = await bareMaker('clash');
    // A record already at seq 1 while the maker's seq says 0: the first seed record would take seq 1.
    await env.DB.prepare("INSERT INTO records (maker_id, tbl, id, rev, seq, body, updated_at) VALUES (?1, 'recipes', 'squatter', 1, 1, '{}', '2026-12-13T00:00:00.000Z')")
      .bind(id)
      .run();
    await expect(ensureSeeded(env.DB, id)).rejects.toThrow();
    const rows = await copyOf(id);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: 'squatter', seq: 1 });
    expect(await makerRow(id)).toEqual({ seed_rev: 0, seq: 0 });
  });
});
