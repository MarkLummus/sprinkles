// Phase 17, SYNC-04, SYNC-03: /api/changes. GET is the pull; POST (applyChanges) is the send.
// SYNC-04: GET /api/changes, the pull. One page of what changed in the signed-in maker's copy
// since a seq, records and kept copies together in one cursor space (the maker's seq counter gives every
// write its seq, so no two items share one). Reads only; nothing is written. Every statement binds the
// maker_id the verified token named (?1).
import { decideChange, sendOrder } from './merge.js';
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

const MAX_REQUEST_BYTES = 1048576;
const MAX_CHANGES = 50;
const MAX_CLEARS = 100;

// The shape of the request itself, judged before any D1 call: the type (415), the size (413) and the
// JSON (400). Answers a Response for a refusal, otherwise { changes, clears }.
export async function readChanges(request) {
  if (!/^application\/json\s*(;|$)/i.test(request.headers.get('content-type') ?? '')) return json(415, { error: 'type' });
  const length = request.headers.get('content-length');
  if (length !== null && Number(length) > MAX_REQUEST_BYTES) return json(413, { error: 'toolarge' });
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > MAX_REQUEST_BYTES) return json(413, { error: 'toolarge' });
  let sent;
  try {
    sent = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return json(400, { error: 'body' });
  }
  const object = sent !== null && typeof sent === 'object' && !Array.isArray(sent);
  if (!object || !Array.isArray(sent.changes) || sent.changes.length > MAX_CHANGES) return json(400, { error: 'body' });
  if (!Array.isArray(sent.clears) || sent.clears.length > MAX_CLEARS || sent.clears.some((id) => typeof id !== 'string')) {
    return json(400, { error: 'body' });
  }
  return { changes: sent.changes, clears: sent.clears };
}

// The tracer slice: a new record sent, decided by decideChange, written in one batch with its op row.
export async function applyChanges(db, makerId, sent, dataVersion) {
  const now = new Date().toISOString();
  const results = [];
  const statements = [];
  for (const change of sendOrder(sent.changes.map((raw) => ({ ...raw, body: JSON.parse(raw.body), size: raw.body.length })))) {
    const decision = decideChange({ change, current: null, links: { recipe: true, parent: true, codes: new Map() } });
    if (decision.outcome !== 'applied') {
      results.push({ opKey: change.opKey, outcome: decision.outcome, reason: decision.reason });
      continue;
    }
    statements.push(
      db.prepare('UPDATE makers SET seq = seq + 1 WHERE maker_id = ?1').bind(makerId),
      db
        .prepare(
          `INSERT INTO records (maker_id, tbl, id, rev, seq, body, updated_at)
           SELECT m.maker_id, ?2, ?3, 1, m.seq, ?4, ?5 FROM makers m WHERE m.maker_id = ?1
           ON CONFLICT (maker_id, tbl, id) DO NOTHING`,
        )
        .bind(makerId, change.tbl, change.id, JSON.stringify(change.body), now),
      db
        .prepare(
          `INSERT INTO applied_ops (maker_id, op_key, tbl, id, outcome, rev, seq, body, kept_ids, created_at)
           VALUES (?1, ?2, ?3, ?4, 'applied',
             (SELECT rev FROM records WHERE maker_id = ?1 AND tbl = ?3 AND id = ?4 AND seq = (SELECT seq FROM makers WHERE maker_id = ?1)),
             (SELECT seq FROM makers WHERE maker_id = ?1), NULL, NULL, ?5)`,
        )
        .bind(makerId, change.opKey, change.tbl, change.id, now),
      db.prepare('SELECT rev, seq FROM applied_ops WHERE maker_id = ?1 AND op_key = ?2').bind(makerId, change.opKey),
    );
    results.push({ opKey: change.opKey, outcome: 'applied', rev: 0, seq: 0 });
  }
  const written = await db.batch(statements);
  const settled = written.filter((_, place) => place % 4 === 3).map((entry) => entry.results[0]);
  let next = 0;
  for (const result of results) {
    if (result.outcome === 'applied') Object.assign(result, settled[next++]);
  }
  return json(200, { dataVersion, results, clears: [] });
}
