// Phase 17, SYNC-04: GET /api/changes, the pull. One page of what changed in the signed-in maker's copy
// since a seq, records and kept copies together in one cursor space (the maker's seq counter gives every
// write its seq, so no two items share one). Reads only; nothing is written. Every statement binds the
// maker_id the verified token named (?1).
import { json } from './json.js';

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;

// after is a whole number (default 0); limit a positive whole number (default 25), clamped to 100; only
// is absent (records and kept copies) or 'kept' (kept copies only). Anything else is refused (null).
export function changesPaging(url) {
  const afterText = url.searchParams.get('after') ?? '0';
  const limitText = url.searchParams.get('limit') ?? String(DEFAULT_LIMIT);
  const only = url.searchParams.get('only');
  if (!/^[0-9]+$/.test(afterText) || !/^[1-9][0-9]*$/.test(limitText)) return null;
  if (only !== null && only !== 'kept') return null;
  const after = Number(afterText);
  const limit = Number(limitText);
  if (!Number.isSafeInteger(after) || !Number.isSafeInteger(limit)) return null;
  return { after, limit: Math.min(limit, MAX_LIMIT), only };
}

const KEPT_ROWS = `SELECT 'kept' AS kind, tbl, id, NULL AS rev, seq, body, kept_id, why, cleared_at
   FROM kept_copies WHERE maker_id = ?1 AND seq > ?2`;
const RECORD_ROWS = `SELECT 'record' AS kind, tbl, id, rev, seq, body, NULL AS kept_id, NULL AS why, NULL AS cleared_at
   FROM records WHERE maker_id = ?1 AND seq > ?2`;

const MIXED = `${RECORD_ROWS} UNION ALL ${KEPT_ROWS} ORDER BY seq LIMIT ?3`;
const KEPT_ONLY = `${KEPT_ROWS} ORDER BY seq LIMIT ?3`;

function item(row) {
  if (row.kind === 'record') return { kind: 'record', tbl: row.tbl, id: row.id, rev: row.rev, seq: row.seq, body: row.body };
  return {
    kind: 'kept',
    keptId: row.kept_id,
    tbl: row.tbl,
    id: row.id,
    why: row.why,
    seq: row.seq,
    body: row.body,
    clearedAt: row.cleared_at,
  };
}

// One more row than the limit is read to know whether another page follows.
export async function changes(db, makerId, asked, dataVersion) {
  const sql = asked.only === 'kept' ? KEPT_ONLY : MIXED;
  const { results } = await db.prepare(sql).bind(makerId, asked.after, asked.limit + 1).all();
  const items = results.slice(0, asked.limit).map(item);
  return json(200, {
    dataVersion,
    items,
    cursor: items.length > 0 ? items[items.length - 1].seq : asked.after,
    next: results.length > asked.limit,
  });
}
