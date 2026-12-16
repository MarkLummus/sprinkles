// Plan 16-06: the central schema (migration 0001) applied to a local D1 in workerd.
import { env } from 'cloudflare:workers';
import { applyD1Migrations } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';

const insertRecord = (makerId, tbl, id, seq) =>
  env.DB.prepare(
    "INSERT INTO records (maker_id, tbl, id, rev, seq, body, updated_at) VALUES (?, ?, ?, 1, ?, '{}', '2026-12-13T00:00:00.000Z')",
  )
    .bind(makerId, tbl, id, seq)
    .run();

// D1 rows persist between the tests of one file, so each test uses a maker of its own.
describe('the central schema', () => {
  it('has the three tables and the records_by_seq index', async () => {
    const { results } = await env.DB.prepare("SELECT type, name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name NOT LIKE 'd1_%'").all();
    const names = results.map((r) => `${r.type}:${r.name}`).sort();
    expect(names).toEqual(expect.arrayContaining(['index:records_by_seq', 'table:central_meta', 'table:makers', 'table:records']));
  });

  it('holds the data version in central_meta', async () => {
    const row = await env.DB.prepare("SELECT value FROM central_meta WHERE key = 'data_version'").first();
    expect(row.value).toBe('1');
  });

  it('refuses a tbl outside recipes, versions and batches', async () => {
    await expect(insertRecord('m-kind', 'notes', 'a', 1)).rejects.toThrow();
  });

  it('accepts each of the three kinds', async () => {
    await insertRecord('m-kinds', 'recipes', 'a', 1);
    await insertRecord('m-kinds', 'versions', 'a', 2);
    await insertRecord('m-kinds', 'batches', 'a', 3);
  });

  it('refuses a second record with the same maker, kind and id', async () => {
    await insertRecord('m-id', 'recipes', 'a', 1);
    await expect(insertRecord('m-id', 'recipes', 'a', 2)).rejects.toThrow();
  });

  it('refuses a second record of one maker with the same seq', async () => {
    await insertRecord('m-seq', 'recipes', 'a', 1);
    await expect(insertRecord('m-seq', 'recipes', 'b', 1)).rejects.toThrow();
  });

  it('lets two makers use the same seq and id', async () => {
    await insertRecord('m-one', 'recipes', 'a', 1);
    await insertRecord('m-two', 'recipes', 'a', 1);
  });
});

// Phase 17, update pattern kind 3 (a D1 trial on a copy in the old shape): UPGRADE_DB is a second local D1
// that gets migration 0001 only, with a maker and one record of each kind, and then every migration.
describe('migration 0002 on a database in the old shape', () => {
  const OLD_ROWS = [
    ['recipes', 'r-1', 1],
    ['versions', 'v-1', 2],
    ['batches', 'b-1', 3],
  ];
  const upgradeNames = async () =>
    (await env.UPGRADE_DB.prepare("SELECT type, name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name NOT LIKE 'd1_%'").all()).results.map((row) => `${row.type}:${row.name}`);

  it('leaves every old row equal and adds the two tables, empty, and their indexes', async () => {
    const [first, ...rest] = env.TEST_MIGRATIONS;
    expect(first.name).toMatch(/^0001_/);
    expect(rest.length).toBeGreaterThan(0);

    await applyD1Migrations(env.UPGRADE_DB, [first]);
    expect(await upgradeNames()).not.toContain('table:applied_ops');
    await env.UPGRADE_DB.prepare("INSERT INTO makers (maker_id, email, seed_rev, seq, created_at) VALUES ('m-old', 'old@sprinkles.test', 1, 3, '2026-12-13T00:00:00.000Z')").run();
    for (const [tbl, id, seq] of OLD_ROWS) {
      await env.UPGRADE_DB.prepare("INSERT INTO records (maker_id, tbl, id, rev, seq, body, updated_at) VALUES ('m-old', ?1, ?2, 1, ?3, ?4, '2026-12-13T00:00:00.000Z')")
        .bind(tbl, id, seq, JSON.stringify({ id, tbl }))
        .run();
    }
    const read = async () => ({
      makers: (await env.UPGRADE_DB.prepare('SELECT * FROM makers ORDER BY maker_id').all()).results,
      records: (await env.UPGRADE_DB.prepare('SELECT * FROM records ORDER BY maker_id, tbl, id').all()).results,
      meta: (await env.UPGRADE_DB.prepare('SELECT * FROM central_meta ORDER BY key').all()).results,
    });
    const before = await read();
    expect(before.records).toHaveLength(3);

    await applyD1Migrations(env.UPGRADE_DB, env.TEST_MIGRATIONS);

    expect(await read()).toEqual(before);
    const names = await upgradeNames();
    expect(names).toEqual(expect.arrayContaining(['table:applied_ops', 'table:kept_copies', 'index:kept_by_seq', 'index:kept_by_record']));
    for (const table of ['applied_ops', 'kept_copies']) {
      expect((await env.UPGRADE_DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first()).n).toBe(0);
    }
  });
});
