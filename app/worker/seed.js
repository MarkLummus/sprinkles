// Phase 16, STORE-02, STORE-03, D-01, D-02: the central copy's first contents. The Worker writes each
// maker's seed once, from data built into it (seed.generated.js); no device ever sends a seed record.
//
// ensureSeeded reads the maker's seed_rev first and sends nothing when it is current. Otherwise it
// looks up which seed records the maker already holds and writes only the missing ones, in one D1
// batch (one transaction): a guarded insert per record, then one update of the maker's seed_rev and
// seq. A record already in the maker's copy is never touched again, so a body the maker changed is
// never put back; a later SEED_REV adds only records with new ids, taking the next seq.
//
// The guard: every insert selects from the maker's own row with "? > m.seed_rev", so of two requests
// that both saw an unseeded maker, the second one's batch writes nothing once the first has moved
// seed_rev. The conflict target is named, ON CONFLICT (maker_id, tbl, id) DO NOTHING, never the bare
// clause: a bare clause would also swallow a clash on the UNIQUE (maker_id, seq) index (migration
// 0001), silently dropping a seed record; with the target named, that clash fails the whole batch.
//
// The lookup binds two parameters whatever the seed's size, the maker_id and one JSON array of
// 'tbl:id' keys read through json_each, so it stays under D1's 100 bound parameters as the seed grows.
//
// seq is gap-free for one seed revision at a time: the lookup runs before the batch, so a request at
// a later SEED_REV racing a first seed could leave a gap (no record is lost, and paging tolerates a
// gap). Phase 16 ships SEED_REV 1 only. The phase that ships SEED_REV 2 takes the lookup into the
// batch.
import { SEED_RECORDS, SEED_REV } from './seed.generated.js';

export async function ensureSeeded(db, makerId, { records = SEED_RECORDS, rev = SEED_REV, seedRev } = {}) {
  // The caller may already hold the maker's seed_rev (the API's one-batch preamble reads it); then it is
  // not read again. With none given it is read here.
  let current = seedRev;
  if (current === undefined) {
    const maker = await db.prepare('SELECT seed_rev FROM makers WHERE maker_id = ?1').bind(makerId).first();
    if (!maker) return;
    current = maker.seed_rev;
  }
  if (!(current < rev)) return;

  const due = records.filter((record) => record.addedIn <= rev);
  const { results } = await db
    .prepare(
      `SELECT tbl, id FROM records
       WHERE maker_id = ?1 AND tbl || ':' || id IN (SELECT value FROM json_each(?2))`,
    )
    .bind(makerId, JSON.stringify(due.map((record) => `${record.tbl}:${record.id}`)))
    .all();
  const held = new Set(results.map((row) => `${row.tbl}:${row.id}`));
  const missing = due.filter((record) => !held.has(`${record.tbl}:${record.id}`));

  const now = new Date().toISOString();
  const insert = db.prepare(
    `INSERT INTO records (maker_id, tbl, id, rev, seq, body, updated_at)
     SELECT m.maker_id, ?2, ?3, 1, m.seq + ?4, ?5, ?6 FROM makers m
     WHERE m.maker_id = ?1 AND ?7 > m.seed_rev
     ON CONFLICT (maker_id, tbl, id) DO NOTHING`,
  );
  const settle = db.prepare('UPDATE makers SET seed_rev = ?2, seq = seq + ?3 WHERE maker_id = ?1 AND seed_rev < ?2');
  await db.batch([
    ...missing.map((record, place) => insert.bind(makerId, record.tbl, record.id, place + 1, record.body, now, rev)),
    settle.bind(makerId, rev, missing.length),
  ]);
}
