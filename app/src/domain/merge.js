// Pure. No framework, no DOM, no store. The one clash rule: what the central store
// does with one sent change. The Worker, the device and the test fake all call it
// (Phase 17, CLASH-01 to CLASH-03). It imports only canonical.js, so plan 17-05 can
// copy this file byte for byte into app/worker/.
//
// Equality is sameRecord, never a fingerprint and never a clock: no decision here
// orders two saves by a time.
//
// decideChange({ change, current, links }) -> { outcome, write, body, keep, restore, reason }
//
//   change   { tbl, id, baseRev, body, size, base, madeFrom }
//              tbl      'recipes' | 'versions' | 'batches'
//              baseRev  the store rev the device started from (0 for a record it made)
//              body     the sent body, parsed
//              size     the byte length of the body's text
//              base     the body the device started from, or null
//              madeFrom on a batch or a new version: { versionId, body }, the version body it was made
//                       from (a version's own parent)
//   current  null (the store holds no such record) or { rev, seq, body }
//   links    computed by the caller over the store's rows and the earlier changes of the
//            same send; for a version:
//              locked  'batch' (the store holds a batch made from it), else 'child' (it
//                      holds a child of it), else null
//              codes   Map from sheetCode to the version id that holds it
//              recipe  true when the recipe is stored or earlier in the send
//              parent  true when parentVersionId is null or names a stored or earlier version
//            for a batch, and for a version about its parent:
//              version       null or { rev, body } of the version it was made from
//              versionLocked that version has a child or a batch other than this one
//              keptLate      the bodies already kept with why late for that version
//
// The answer:
//   outcome  'applied' | 'same' | 'merged' | 'clash' | 'late' | 'refused'
//   write    whether the record's own row is written
//   body     the body the store holds after the change, for every outcome (the stored
//            body for a refusal, null when the store holds none), so a device always
//            learns what the store holds
//   keep     null, or the copy to keep: { why: 'clash' | 'late', lock, body }; lock is
//            'batch' or 'child' on a late copy and null on a clash; the copy of the body a
//            new batch or version was made from (D-17) also names tbl and id
//   restore  null, or { id, body, expectedRev, keep }: D-11 sets the version a new batch or
//            version was made from back to the body it was made from and keeps the body it replaces
//   reason   a refusal's word: tbl, id, shape, toolarge, unsafe, madefrom, fixed, recipe,
//            parent, sheetcode or version

import { sameRecord } from './canonical.js';

// D-01: a batch has two parts, the two blocks batch.js builds.
export const BATCH_PARTS = ['churn', 'tasting'];

// The names UNSAFE_KEYS (store/seedTables.js) holds. A domain module may not import the
// store, so merge.test.js pins the two equal.
export const UNSAFE_NAMES = ['__proto__', 'constructor', 'prototype'];

const TABLES = ['recipes', 'versions', 'batches'];
const MAX_BODY_BYTES = 2000000;
const MAX_ID_LENGTH = 200;
const BATCH_FIXED = ['id', 'versionId', 'recordedAt', 'snapshot', 'schemaVersion'];
const VERSION_FIXED = ['recipeId', 'sheetCode', 'parentVersionId', 'parentVersionLabel', 'createdAt'];

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// True when any own key anywhere inside the value is an unsafe name. Own keys only, read
// with Object.keys, and nothing is ever assigned through a key. An explicit stack, so a
// deeply nested body cannot overflow the call stack.
function carriesUnsafeName(value) {
  const stack = [value];
  while (stack.length > 0) {
    const item = stack.pop();
    if (item === null || typeof item !== 'object') continue;
    if (Array.isArray(item)) {
      for (const entry of item) stack.push(entry);
      continue;
    }
    for (const key of Object.keys(item)) {
      if (UNSAFE_NAMES.includes(key)) return true;
      stack.push(item[key]);
    }
  }
  return false;
}

function refuse(current, reason) {
  return { outcome: 'refused', write: false, body: current ? current.body : null, keep: null, restore: null, reason };
}

function answer(outcome, write, body, keep = null, restore = null) {
  return { outcome, write, body, keep, restore, reason: null };
}

/**
 * mergeBatch({ base, current, incoming }) -> { body, clashed, took }: a batch merged by
 * part (D-01). A part the incoming body did not change against `base` is skipped (D-02,
 * so a Correct that touched only the churn leaves a tasting added elsewhere alone); a part
 * equal to the store's is skipped (same content is not a clash); any other is taken, and
 * it is a clash part when the store changed it against `base` too. With `base` null every
 * part that differs from `current` counts as changed on both sides. `took` and `clashed`
 * are arrays of part names. The batch's `changed` takes the incoming value when any part
 * is taken, otherwise the stored value (A12: display data, not order). The parts are taken
 * whole, never walked, and only the top level is spread.
 */
export function mergeBatch({ base, current, incoming }) {
  const body = { ...current };
  const clashed = [];
  const took = [];
  for (const part of BATCH_PARTS) {
    if (base && sameRecord(incoming[part], base[part])) continue;
    if (sameRecord(incoming[part], current[part])) continue;
    if (!base || !sameRecord(current[part], base[part])) clashed.push(part);
    body[part] = incoming[part];
    took.push(part);
  }
  if (took.length > 0) body.changed = incoming.changed;
  return { body, clashed, took };
}

// The version a record was made from: a batch's version, a version's parent.
const originOf = ({ tbl, body }) => (tbl === 'batches' ? body.versionId : body.parentVersionId);

// The first check a change fails, as a reason word, or null.
function refusalReason(change, current, links) {
  const { tbl, id, body } = change;
  if (!TABLES.includes(tbl)) return 'tbl';
  if (typeof id !== 'string' || id.length < 1 || id.length > MAX_ID_LENGTH) return 'id';
  if (!isPlainObject(body)) return 'shape';
  if (body.id !== id) return 'id';
  if (change.size > MAX_BODY_BYTES) return 'toolarge';
  if (carriesUnsafeName(body)) return 'unsafe';

  const { madeFrom } = change;
  if (tbl !== 'recipes' && madeFrom !== undefined && madeFrom !== null) {
    if (!isPlainObject(madeFrom) || madeFrom.versionId !== originOf(change)) return 'madefrom';
    if (!isPlainObject(madeFrom.body) || carriesUnsafeName(madeFrom.body)) return 'madefrom';
  }

  if (tbl === 'batches') {
    if (current && BATCH_FIXED.some((key) => !sameRecord(body[key], current.body[key]))) return 'fixed';
    if (!links?.version) return 'version';
    return null;
  }

  if (tbl === 'versions') {
    if (current && VERSION_FIXED.some((key) => !sameRecord(body[key], current.body[key]))) return 'fixed';
    if (!current && !links?.recipe) return 'recipe';
    if (!current && !links?.parent) return 'parent';
    const holder = links?.codes?.get(body.sheetCode);
    if (holder !== undefined && holder !== id) return 'sheetcode';
  }
  return null;
}

// A batch or a version sent for a record the store does not hold: the D-11 and D-17 rows, for the version it was
// made from. A version with no parent, or sent by a build that names no madeFrom for a version, is only applied.
function decideNew(change, links) {
  const { body, madeFrom } = change;
  const stored = links?.version;
  if (!madeFrom || !stored || sameRecord(madeFrom.body, stored.body)) return answer('applied', true, body);

  const id = originOf(change);
  const lock = change.tbl === 'batches' ? 'batch' : 'child';
  if (!links.versionLocked) {
    // D-11: the version goes back to the body this one was made from; the body it held is kept.
    return answer('applied', true, body, null, {
      id,
      body: madeFrom.body,
      expectedRev: stored.rev,
      keep: { why: 'late', lock, body: stored.body },
    });
  }
  // D-17: the version is already locked by an earlier batch or a child. This one stands as
  // it is, and the body it was made from is kept unless an equal copy is already kept.
  const kept = (links.keptLate ?? []).some((copy) => sameRecord(copy, madeFrom.body));
  return answer('applied', true, body, kept ? null : { why: 'late', lock, tbl: 'versions', id, body: madeFrom.body });
}

// A batch sent for a record the store holds: merged by part at any baseRev.
function decideStoredBatch(change, current) {
  const { body, baseRev } = change;
  const base = baseRev > 0 ? change.base ?? null : null;
  const merged = mergeBatch({ base, current: current.body, incoming: body });
  if (merged.clashed.length > 0) {
    return answer('clash', true, merged.body, { why: 'clash', lock: null, body: current.body });
  }
  if (merged.took.length === 0) return answer('same', false, current.body);
  if (sameRecord(merged.body, body)) return answer('applied', true, merged.body);
  return answer('merged', true, merged.body);
}

/**
 * decideChange({ change, current, links }) -> the decision for one sent change; the shapes
 * are in the header. The checks run first, then equality, then the locked check (before
 * every rev row, so an edit to a locked version is late whatever its baseRev), then the rows.
 */
export function decideChange({ change, current, links }) {
  const reason = refusalReason(change, current, links);
  if (reason) return refuse(current, reason);

  const { tbl, body, baseRev } = change;

  if (!current) return decideNew(change, links);

  if (sameRecord(body, current.body)) return answer('same', false, current.body);

  if (tbl === 'versions' && links?.locked) {
    return answer('late', false, current.body, { why: 'late', lock: links.locked, body });
  }

  if (tbl === 'batches') return decideStoredBatch(change, current);

  if (baseRev === current.rev) return answer('applied', true, body);
  // One part (D-09): the incoming body wins and the store's previous body is kept (D-04).
  return answer('clash', true, body, { why: 'clash', lock: null, body: current.body });
}

/**
 * sendOrder(changes) -> the changes in the order the store should decide them
 * (research Pitfall 5): recipes, then edits to versions the store holds (baseRev above 0),
 * then new versions with every parent before its child, then batches. The given order is
 * kept inside each group. New versions go out in stable passes: each pass emits, in given
 * order, every new version whose parent is not still waiting to be emitted, so a chain of
 * any length is ordered; a pass that emits none (a cycle, which the app cannot make) emits
 * the rest in given order instead of looping. Anything else goes last.
 */
export function sendOrder(changes) {
  const recipes = [];
  const edits = [];
  const created = [];
  const batches = [];
  const rest = [];
  for (const change of changes) {
    if (change.tbl === 'recipes') recipes.push(change);
    else if (change.tbl === 'versions') (change.baseRev > 0 ? edits : created).push(change);
    else if (change.tbl === 'batches') batches.push(change);
    else rest.push(change);
  }

  const ordered = [];
  let waiting = created;
  while (waiting.length > 0) {
    // `placed` holds the ids emitted so far in this pass. (No Set removal call here: central-scan.test.js reads
    // the word in the Worker's byte-for-byte copy of this file.)
    const pending = new Set(waiting.map((change) => change.id));
    const placed = new Set();
    const next = [];
    const emitted = [];
    for (const change of waiting) {
      const parent = change.body?.parentVersionId;
      if (parent !== undefined && parent !== null && pending.has(parent) && !placed.has(parent)) next.push(change);
      else {
        emitted.push(change);
        placed.add(change.id);
      }
    }
    if (emitted.length === 0) {
      ordered.push(...waiting);
      break;
    }
    ordered.push(...emitted);
    waiting = next;
  }

  return [...recipes, ...edits, ...ordered, ...batches, ...rest];
}
