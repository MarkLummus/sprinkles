// Plan 16-06: the central schema (migration 0001) applied to a local D1 in workerd.
import { env } from 'cloudflare:workers';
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
