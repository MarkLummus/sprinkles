// Phase 17, SYNC-04, SYNC-03: /api/changes. GET is the pull; POST (applyChanges) is the send.
// SYNC-04: GET /api/changes, the pull. One page of what changed in the signed-in maker's copy
// since a seq, records and kept copies together in one cursor space (the maker's seq counter gives every
// write its seq, so no two items share one). Reads only; nothing is written. Every statement binds the
// maker_id the verified token named (?1).
import { sameRecord } from './canonical.js';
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


const BODY_TABLES = ['recipes', 'versions', 'batches'];
const MAX_OP_KEY = 128;
const BIG_TEXT = 500000;
const MAX_BODY_BYTES = 2000000;

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string';

function parseText(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// The byte length of a body's text, cheap while the text is far under the cap (a character is at most
// three bytes of UTF-8).
function byteSize(text) {
  return text.length > BIG_TEXT ? new TextEncoder().encode(text).length : text.length;
}

// One sent change made ready to decide: its texts parsed, its size taken. `refused` is a reason when the
// change cannot be decided at all (its key, its rev or its base text); everything else is decideChange's.
function prepareChange(raw, place, seenKeys) {
  const item = isObject(raw) ? raw : {};
  const opKey = isText(item.opKey) ? item.opKey : null;
  const entry = { place, opKey, tbl: item.tbl, id: item.id };
  if (opKey === null || opKey.length < 1 || opKey.length > MAX_OP_KEY || seenKeys.has(opKey)) return { ...entry, refused: 'opkey' };
  seenKeys.add(opKey);
  if (!Number.isSafeInteger(item.baseRev) || item.baseRev < 0) return { ...entry, refused: 'shape' };
  let base = null;
  if (item.base !== undefined && item.base !== null) {
    base = isText(item.base) ? parseText(item.base) : undefined;
    if (base === undefined) return { ...entry, refused: 'shape' };
  }
  const bodyText = isText(item.body) ? item.body : null;
  let madeFrom = item.madeFrom ?? null;
  if (isObject(madeFrom)) madeFrom = { versionId: madeFrom.versionId, body: isText(madeFrom.body) ? parseText(madeFrom.body) : madeFrom.body };
  return {
    ...entry,
    baseRev: item.baseRev,
    base,
    bodyText,
    body: bodyText === null ? undefined : parseText(bodyText),
    size: bodyText === null ? 0 : byteSize(bodyText),
    madeFrom,
  };
}

// The facts the decision needs, named once so one read batch can fetch them: the keys of the records the
// send names, the version ids it touches, the Sheet codes and recipes it carries, and its op keys.
function collectLists(prepared) {
  const keys = new Set();
  const versionIds = new Set();
  const codes = new Set();
  const recipeIds = new Set();
  const opKeys = [];
  for (const change of prepared) {
    if (isText(change.opKey)) opKeys.push(change.opKey);
    if (change.refused || !BODY_TABLES.includes(change.tbl) || !isText(change.id)) continue;
    keys.add(`${change.tbl}:${change.id}`);
    const body = isObject(change.body) ? change.body : {};
    if (change.tbl === 'recipes') recipeIds.add(change.id);
    if (change.tbl === 'versions') {
      versionIds.add(change.id);
      if (isText(body.parentVersionId)) versionIds.add(body.parentVersionId);
      if (isText(body.recipeId)) keys.add(`recipes:${body.recipeId}`);
      if (isText(body.sheetCode)) codes.add(body.sheetCode);
    }
    if (change.tbl === 'batches' && isText(body.versionId)) versionIds.add(body.versionId);
  }
  for (const id of versionIds) keys.add(`versions:${id}`);
  return { keys: [...keys], versionIds: [...versionIds], codes: [...codes], recipeIds: [...recipeIds], opKeys };
}

const IN_LIST = '(SELECT value FROM json_each(?2))';
const READ_RECORDS = `SELECT tbl, id, rev, seq, body FROM records WHERE maker_id = ?1 AND tbl || ':' || id IN ${IN_LIST} ORDER BY tbl, id`;
const READ_BATCHES = `SELECT json_extract(body, '$.versionId') AS version_id, id FROM records
  WHERE maker_id = ?1 AND tbl = 'batches' AND json_extract(body, '$.versionId') IN ${IN_LIST} ORDER BY id`;
const READ_CHILDREN = `SELECT json_extract(body, '$.parentVersionId') AS version_id, id FROM records
  WHERE maker_id = ?1 AND tbl = 'versions' AND json_extract(body, '$.parentVersionId') IN ${IN_LIST} ORDER BY id`;
const READ_CODES = `SELECT json_extract(body, '$.sheetCode') AS code, id FROM records
  WHERE maker_id = ?1 AND tbl = 'versions' AND json_extract(body, '$.sheetCode') IN ${IN_LIST} ORDER BY id`;
const READ_RECIPES_WITH_VERSIONS = `SELECT DISTINCT json_extract(body, '$.recipeId') AS recipe_id FROM records
  WHERE maker_id = ?1 AND tbl = 'versions' AND json_extract(body, '$.recipeId') IN ${IN_LIST} ORDER BY 1`;
const READ_LATE_COPIES = `SELECT id, body FROM kept_copies
  WHERE maker_id = ?1 AND tbl = 'versions' AND why IN ('late-batch', 'late-child') AND cleared_at IS NULL AND id IN ${IN_LIST} ORDER BY kept_id`;
const READ_OPS = `SELECT op_key, tbl, id, outcome, rev, seq, body, kept_ids FROM applied_ops
  WHERE maker_id = ?1 AND op_key IN ${IN_LIST} ORDER BY op_key`;

// Every list is bound once as JSON text and read through json_each, so a send at the caps stays inside
// D1's 100 bound parameters (K27). One batch: one call, one snapshot.
async function readState(db, makerId, lists) {
  const bind = (sql, list) => db.prepare(sql).bind(makerId, JSON.stringify(list));
  const [records, batches, children, codes, recipes, copies, ops] = await db.batch([
    bind(READ_RECORDS, lists.keys),
    bind(READ_BATCHES, lists.versionIds),
    bind(READ_CHILDREN, lists.versionIds),
    bind(READ_CODES, lists.codes),
    bind(READ_RECIPES_WITH_VERSIONS, lists.recipeIds),
    bind(READ_LATE_COPIES, lists.versionIds),
    bind(READ_OPS, lists.opKeys),
  ]);
  return {
    records: records.results,
    batches: batches.results,
    children: children.results,
    codes: codes.results,
    recipes: recipes.results,
    copies: copies.results,
    ops: ops.results,
  };
}

const addTo = (map, key, value) => {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(value);
};

// The store as the send will see it: the rows read, parsed once, and then moved forward by each change
// decided in the send, so a later change meets what an earlier one wrote (a version applied earlier is
// stored for a batch, a batch applied earlier locks its version).
function buildView(rows) {
  const view = {
    records: new Map(),
    batchesOf: new Map(),
    childrenOf: new Map(),
    codes: new Map(),
    recipesWithVersions: new Set(rows.recipes.map((row) => row.recipe_id)),
    lateCopies: new Map(),
    ops: new Map(rows.ops.map((row) => [row.op_key, row])),
  };
  for (const row of rows.records) view.records.set(`${row.tbl}:${row.id}`, { rev: row.rev, seq: row.seq, body: parseText(row.body) });
  for (const row of rows.batches) addTo(view.batchesOf, row.version_id, row.id);
  for (const row of rows.children) addTo(view.childrenOf, row.version_id, row.id);
  for (const row of rows.codes) view.codes.set(row.code, row.id);
  for (const row of rows.copies) {
    if (!view.lateCopies.has(row.id)) view.lateCopies.set(row.id, []);
    view.lateCopies.get(row.id).push(parseText(row.body));
  }
  return view;
}

// What locks a version at the store: a batch made from it (other than `exceptId`), else a child.
function lockOf(view, versionId, exceptId = null) {
  for (const id of view.batchesOf.get(versionId) ?? []) if (id !== exceptId) return 'batch';
  return (view.childrenOf.get(versionId)?.size ?? 0) > 0 ? 'child' : null;
}

// The links decideChange's header names, from the view.
function linksFor(change, view) {
  const body = isObject(change.body) ? change.body : {};
  const madeFrom = (versionId) => {
    const stored = view.records.get(`versions:${versionId}`);
    return {
      version: stored ? { rev: stored.rev, body: stored.body } : null,
      versionLocked: lockOf(view, versionId, change.id) !== null,
      keptLate: view.lateCopies.get(versionId) ?? [],
    };
  };
  if (change.tbl === 'versions') {
    const parent = body.parentVersionId;
    return {
      ...madeFrom(parent),
      locked: lockOf(view, change.id),
      codes: view.codes,
      recipe: view.records.has(`recipes:${body.recipeId}`),
      parent: parent === null || parent === undefined || view.records.has(`versions:${parent}`),
    };
  }
  return change.tbl === 'batches' ? madeFrom(body.versionId) : {};
}

// The cross-record facts a write rested on, which its op row's read-back holds again at commit time (T-17-48):
//   lock    a version written over must still have no batch and no child (other than own)
//   code    a new version's Sheet code must still be held by no other version
//   stands  the version a new batch, or a new version that names its madeFrom, was made from must still
//           stand at the rev decided on (for a D-11 restore, at the restore's rev and seq, and then it must
//           still have no other batch and no other child, so a restore never changes a version that
//           something else locked in between)
// A lock never lifts and a record's rev only rises, so the later of two racing batches always finds one of
// these false, rolls back, and is decided again from what is then stored.
function guardsFor(change, stored, decision, links) {
  if (change.tbl === 'recipes') return {};
  if (stored) return change.tbl === 'versions' ? { lock: change.id } : {};
  const code = change.tbl === 'versions' ? { code: change.body.sheetCode } : {};
  if (decision.restore) {
    const { id: versionId, expectedRev } = decision.restore;
    return { ...code, stands: { versionId, rev: expectedRev + 1, restored: true }, lock: versionId, own: change.id };
  }
  // A new version from a build that names no madeFrom is decided without its parent's body, so it rests on none.
  if (change.tbl === 'versions' && (!change.madeFrom || !links.version)) return code;
  const versionId = change.tbl === 'versions' ? change.body.parentVersionId : change.body.versionId;
  return { ...code, stands: { versionId, rev: links.version.rev, restored: false } };
}

const keptWhy = (keep) => (keep.why === 'clash' ? 'clash' : keep.lock === 'child' ? 'late-child' : 'late-batch');

// Decide every live change of the send, in sendOrder, against the view. Pure: no D1 call. Answers an entry
// per change, in the order sent.
function decideAll(prepared, rows) {
  const view = buildView(rows);
  const entries = prepared.map((change) => ({ change, place: change.place }));
  const live = [];
  for (const entry of entries) {
    const { change } = entry;
    if (change.refused) {
      entry.outcome = 'refused';
      entry.reason = change.refused;
      continue;
    }
    const logged = view.ops.get(change.opKey);
    if (logged) {
      // A repeat: honoured only for the record it was logged for (T-17-49), and answered from the log.
      if (logged.tbl === change.tbl && logged.id === change.id) entry.repeat = logged;
      else {
        entry.outcome = 'refused';
        entry.reason = 'opkey';
      }
      continue;
    }
    live.push(entry);
  }
  const byChange = new Map(live.map((entry) => [entry.change, entry]));
  const versionsOfRecipe = new Map();
  let turn = 0;

  for (const change of sendOrder(live.map((entry) => entry.change))) {
    const entry = byChange.get(change);
    entry.turn = turn++;
    const key = `${change.tbl}:${change.id}`;
    const stored = view.records.get(key) ?? null;
    const links = linksFor(change, view);
    const decision = decideChange({ change, current: stored ? { rev: stored.rev, seq: stored.seq, body: stored.body } : null, links });
    entry.decision = decision;
    entry.outcome = decision.outcome;
    entry.reason = decision.reason;
    entry.keeps = [];
    if (change.tbl === 'versions' && isObject(change.body) && isText(change.body.recipeId)) {
      if (!versionsOfRecipe.has(change.body.recipeId)) versionsOfRecipe.set(change.body.recipeId, []);
      versionsOfRecipe.get(change.body.recipeId).push(entry);
    }
    if (decision.outcome === 'refused') continue;

    if (decision.write) {
      entry.write = { create: !stored, expectedRev: stored ? stored.rev : null, newRev: stored ? stored.rev + 1 : 1 };
      entry.text = decision.body === change.body ? change.bodyText : JSON.stringify(decision.body);
      entry.guards = guardsFor(change, stored, decision, links);
      view.records.set(key, { rev: entry.write.newRev, seq: null, body: decision.body });
      if (change.tbl === 'versions' && !stored) {
        view.codes.set(change.body.sheetCode, change.id);
        if (isText(change.body.parentVersionId)) addTo(view.childrenOf, change.body.parentVersionId, change.id);
      }
      if (change.tbl === 'batches') addTo(view.batchesOf, change.body.versionId, change.id);
    } else {
      entry.unwritten = { rev: stored.rev };
    }
    const keeps = [];
    if (decision.keep) keeps.push({ ...decision.keep, tbl: decision.keep.tbl ?? change.tbl, id: decision.keep.id ?? change.id });
    if (decision.restore) {
      const { restore } = decision;
      view.records.set(`versions:${restore.id}`, { rev: restore.expectedRev + 1, seq: null, body: restore.body });
      if (restore.keep) keeps.push({ ...restore.keep, tbl: 'versions', id: restore.id });
    }
    keeps.forEach((keep, place) => {
      entry.keeps.push({ keptId: `k-${change.opKey}-${place}`, tbl: keep.tbl, id: keep.id, why: keptWhy(keep), text: JSON.stringify(keep.body) });
      if (keep.why === 'late' && keep.tbl === 'versions') {
        if (!view.lateCopies.has(keep.id)) view.lateCopies.set(keep.id, []);
        view.lateCopies.get(keep.id).push(keep.body);
      }
    });
  }

  // X8: a new recipe whose every version in this send was refused, and of which the store holds no version,
  // is refused too, so the store never holds a recipe with no version.
  for (const entry of live) {
    const { change } = entry;
    if (change.tbl !== 'recipes' || entry.outcome === 'refused' || !entry.write?.create) continue;
    const versions = versionsOfRecipe.get(change.id) ?? [];
    if (versions.length === 0 || versions.some((one) => one.outcome !== 'refused') || view.recipesWithVersions.has(change.id)) continue;
    entry.outcome = 'refused';
    entry.reason = 'noversion';
    entry.write = null;
    entry.keeps = [];
    entry.decision = { ...entry.decision, body: null };
  }
  return entries;
}

// ---- the statements ----

// A statement bound for the maker: `at(value)` adds a value and answers its ?N; ?1 is the maker.
function statement(db, makerId, build) {
  const values = [makerId];
  const at = (value) => {
    values.push(value);
    return `?${values.length}`;
  };
  return db.prepare(build(at)).bind(...values);
}

const STEP = (db, makerId) => statement(db, makerId, () => 'UPDATE makers SET seq = seq + 1 WHERE maker_id = ?1');

// The op row of one change. Its rev is read back from the record, and the column is NOT NULL, so a write
// that did not land makes this insert fail and the whole batch rolls back (a VALUES subquery, never an
// INSERT ... SELECT, which inserts nothing on a miss and never trips NOT NULL).
function opRow(db, makerId, entry, now) {
  const { change } = entry;
  const keptIds = entry.keeps.map((keep) => keep.keptId);
  return statement(db, makerId, (at) => {
    const tbl = at(change.tbl);
    const id = at(change.id);
    const outcome = at(entry.outcome);
    const body = at(entry.answerBody ?? null);
    const kept = at(keptIds.length > 0 ? JSON.stringify(keptIds) : null);
    const created = at(now);
    let rev;
    let seq;
    if (entry.write) {
      const guards = entry.guards ?? {};
      let held = '';
      if (guards.code !== undefined) {
        held += ` AND NOT EXISTS (SELECT 1 FROM records o WHERE o.maker_id = ?1 AND o.tbl = 'versions' AND o.id != ${id} AND json_extract(o.body, '$.sheetCode') = ${at(guards.code)})`;
      }
      if (guards.stands) {
        const restored = guards.stands.restored ? ' AND v.seq = (SELECT seq FROM makers WHERE maker_id = ?1) - 1' : '';
        held += ` AND EXISTS (SELECT 1 FROM records v WHERE v.maker_id = ?1 AND v.tbl = 'versions' AND v.id = ${at(guards.stands.versionId)} AND v.rev = ${at(guards.stands.rev)}${restored})`;
      }
      if (guards.lock !== undefined) {
        const locked = at(guards.lock);
        const own = guards.own === undefined ? null : at(guards.own);
        const other = (row) => (own === null ? '' : ` AND ${row}.id != ${own}`);
        held += ` AND NOT EXISTS (SELECT 1 FROM records b WHERE b.maker_id = ?1 AND b.tbl = 'batches' AND json_extract(b.body, '$.versionId') = ${locked}${other('b')})`;
        held += ` AND NOT EXISTS (SELECT 1 FROM records c WHERE c.maker_id = ?1 AND c.tbl = 'versions' AND json_extract(c.body, '$.parentVersionId') = ${locked}${other('c')})`;
      }
      rev = `(SELECT r.rev FROM records r WHERE r.maker_id = ?1 AND r.tbl = ${tbl} AND r.id = ${id} AND r.seq = (SELECT seq FROM makers WHERE maker_id = ?1)${held})`;
      seq = '(SELECT seq FROM makers WHERE maker_id = ?1)';
    } else {
      const expected = at(entry.unwritten.rev);
      rev = `(SELECT r.rev FROM records r WHERE r.maker_id = ?1 AND r.tbl = ${tbl} AND r.id = ${id} AND r.rev = ${expected})`;
      seq = `(SELECT r.seq FROM records r WHERE r.maker_id = ?1 AND r.tbl = ${tbl} AND r.id = ${id} AND r.rev = ${expected})`;
    }
    return `INSERT INTO applied_ops (maker_id, op_key, tbl, id, outcome, rev, seq, body, kept_ids, created_at)
      VALUES (?1, ${at(change.opKey)}, ${tbl}, ${id}, ${outcome}, ${rev}, ${seq}, ${body}, ${kept}, ${created})`;
  });
}

function recordWrite(db, makerId, entry, now) {
  const { change } = entry;
  const { write } = entry;
  if (write.create) {
    return statement(
      db,
      makerId,
      (at) => `INSERT INTO records (maker_id, tbl, id, rev, seq, body, updated_at)
        SELECT m.maker_id, ${at(change.tbl)}, ${at(change.id)}, 1, m.seq, ${at(entry.text)}, ${at(now)} FROM makers m WHERE m.maker_id = ?1
        ON CONFLICT (maker_id, tbl, id) DO NOTHING`,
    );
  }
  return statement(
    db,
    makerId,
    (at) => `UPDATE records SET rev = rev + 1, seq = (SELECT seq FROM makers WHERE maker_id = ?1), body = ${at(entry.text)}, updated_at = ${at(now)}
      WHERE maker_id = ?1 AND tbl = ${at(change.tbl)} AND id = ${at(change.id)} AND rev = ${at(write.expectedRev)}`,
  );
}

function restoreWrite(db, makerId, restore, now) {
  return statement(
    db,
    makerId,
    (at) => `UPDATE records SET rev = rev + 1, seq = (SELECT seq FROM makers WHERE maker_id = ?1), body = ${at(JSON.stringify(restore.body))}, updated_at = ${at(now)}
      WHERE maker_id = ?1 AND tbl = 'versions' AND id = ${at(restore.id)} AND rev = ${at(restore.expectedRev)}`,
  );
}

function keptWrite(db, makerId, keep, now) {
  return statement(
    db,
    makerId,
    (at) => `INSERT INTO kept_copies (maker_id, kept_id, tbl, id, why, body, seq, kept_at, cleared_at)
      VALUES (?1, ${at(keep.keptId)}, ${at(keep.tbl)}, ${at(keep.id)}, ${at(keep.why)}, ${at(keep.text)}, (SELECT seq FROM makers WHERE maker_id = ?1), ${at(now)}, NULL)`,
  );
}

// A clear sets cleared_at and a new seq on an uncleared kept row of this maker. The seq step runs only
// when such a row exists, so clearing an unknown or cleared id moves nothing.
function clearWrites(db, makerId, keptId, now) {
  return [
    statement(
      db,
      makerId,
      (at) => `UPDATE makers SET seq = seq + 1 WHERE maker_id = ?1
        AND EXISTS (SELECT 1 FROM kept_copies WHERE maker_id = ?1 AND kept_id = ${at(keptId)} AND cleared_at IS NULL)`,
    ),
    statement(
      db,
      makerId,
      (at) => `UPDATE kept_copies SET cleared_at = ${at(now)}, seq = (SELECT seq FROM makers WHERE maker_id = ?1)
        WHERE maker_id = ?1 AND kept_id = ${at(keptId)} AND cleared_at IS NULL`,
    ),
  ];
}

// The whole send as one list of statements, and where to read what came back.
function buildWrites(db, makerId, entries, clears, now) {
  const statements = [];
  const written = [];
  // The statements go in the order the changes were decided: a later change was decided against what an
  // earlier one wrote, so its seq and its rev guard only hold in that order.
  const decided = entries.filter((entry) => entry.turn !== undefined).sort((a, b) => a.turn - b.turn);
  for (const entry of decided) {
    if (entry.repeat || entry.outcome === 'refused') continue;
    const { decision } = entry;
    if (entry.write) {
      if (decision.restore) statements.push(STEP(db, makerId), restoreWrite(db, makerId, decision.restore, now));
      statements.push(STEP(db, makerId), recordWrite(db, makerId, entry, now));
    }
    statements.push(opRow(db, makerId, entry, now));
    for (const keep of entry.keeps) statements.push(STEP(db, makerId), keptWrite(db, makerId, keep, now));
    written.push(entry.change.opKey);
  }
  let settled = -1;
  if (written.length > 0) {
    settled = statements.length;
    statements.push(
      statement(db, makerId, (at) => `SELECT op_key, rev, seq FROM applied_ops WHERE maker_id = ?1 AND op_key IN (SELECT value FROM json_each(${at(JSON.stringify(written))}))`),
    );
  }
  const cleared = new Map();
  for (const keptId of new Set(clears)) {
    const [step, update] = clearWrites(db, makerId, keptId, now);
    statements.push(step, update);
    cleared.set(keptId, statements.length - 1);
  }
  return { statements, settled, cleared };
}

// ---- the answer ----

// body goes in the answer whenever the body the store holds after the change differs from the one sent.
function answerBody(entry) {
  const { change, decision } = entry;
  if (!decision || decision.body === null || decision.body === undefined || decision.body === change.body) return null;
  if (isObject(change.body) && sameRecord(decision.body, change.body)) return null;
  return entry.text ?? JSON.stringify(decision.body);
}

function resultOf(entry, settledBy) {
  const { change } = entry;
  const result = { opKey: change.opKey, outcome: entry.outcome };
  if (entry.repeat) {
    const logged = entry.repeat;
    result.outcome = logged.outcome;
    result.rev = logged.rev;
    result.seq = logged.seq;
    if (logged.body !== null) result.body = logged.body;
    const keptIds = logged.kept_ids === null ? [] : JSON.parse(logged.kept_ids);
    if (keptIds.length > 0) result.keptIds = keptIds;
    return result;
  }
  if (entry.outcome === 'refused') {
    result.reason = entry.reason;
    const body = answerBody(entry);
    if (body !== null) result.body = body;
    return result;
  }
  const landed = settledBy.get(change.opKey);
  result.rev = landed.rev;
  result.seq = landed.seq;
  if (entry.answerBody) result.body = entry.answerBody;
  if (entry.keeps.length > 0) result.keptIds = entry.keeps.map((keep) => keep.keptId);
  return result;
}

const TRIES = 3;
const NO_ROWS = { records: [], batches: [], children: [], codes: [], recipes: [], copies: [], ops: [] };

// What the decision rested on, as text, so a failed write can be told apart by state and not by D1's
// message: a record's rev and seq, the batches and children of its versions, the Sheet code holders, the
// recipes with a version, the late copies and the op rows of the sent opKeys.
const signature = (rows) =>
  JSON.stringify([rows.records.map((row) => [row.tbl, row.id, row.rev, row.seq]), rows.batches, rows.children, rows.codes, rows.recipes, rows.copies, rows.ops]);

function answerOf(dataVersion, entries, sent, done, settled, cleared) {
  const settledBy = new Map(settled < 0 ? [] : done[settled].results.map((row) => [row.op_key, row]));
  const results = entries.map((entry) => resultOf(entry, settledBy));
  // A clear is answered true when its update changed a row; a second ask for one id in the same send is false.
  const askedBefore = new Set();
  const clears = sent.clears.map((keptId) => {
    const first = !askedBefore.has(keptId);
    askedBefore.add(keptId);
    return { keptId, cleared: first && done[cleared.get(keptId)].meta.changes === 1 };
  });
  return json(200, { dataVersion, results, clears });
}

// One send: read once, decide every change by decideChange, write once. A write batch that did not land
// (a record moved, a version was locked, a Sheet code taken between the read and the write) is rolled back
// whole by its op row's NOT NULL read-back; the send is then read again and decided again from what is now
// stored, up to three tries, then 503 busy. A failure with nothing moved is not retried (500 failed).
export async function applyChanges(db, makerId, sent, dataVersion) {
  const now = new Date().toISOString();
  const seen = new Set();
  const prepared = sent.changes.map((raw, place) => prepareChange(raw, place, seen));
  const lists = collectLists(prepared);
  const reading = prepared.some((change) => !change.refused);
  let rows = reading ? await readState(db, makerId, lists) : NO_ROWS;

  for (let attempt = 1; attempt <= TRIES; attempt += 1) {
    const entries = decideAll(prepared, rows);
    for (const entry of entries) entry.answerBody = entry.repeat || entry.outcome === 'refused' ? null : answerBody(entry);
    const { statements, settled, cleared } = buildWrites(db, makerId, entries, sent.clears, now);
    if (statements.length === 0) return answerOf(dataVersion, entries, sent, [], settled, cleared);
    try {
      return answerOf(dataVersion, entries, sent, await db.batch(statements), settled, cleared);
    } catch (error) {
      const again = reading ? await readState(db, makerId, lists) : rows;
      if (signature(again) === signature(rows)) throw error;
      rows = again;
    }
  }
  return json(503, { error: 'busy' });
}
