import { openStore } from './db.js';
import { normaliseCode, sheetCodeProblems, SheetCodeError } from '../domain/sheetCode.js';
import { catalogFrom } from './catalog.js';
import { firstVersionRefusal, keptDraftFits, sameRecord, VersionChangedError } from '../domain/firstVersion.js';
import { draftFamily, draftMatchesCreate, isPenDraft } from '../domain/draft.js';
import { draftsKeptAtFirstCopy } from '../domain/firstCopyDrafts.js';
import { countWaiting } from '../domain/waiting.js';
import { decidePulled } from '../domain/mergeApply.js';
import { mergeBatch } from '../domain/merge.js';
import { withNewestWords } from '../domain/creationSave.js';
import { sortedVersions, versionsForRecipe } from '../domain/lineage.js';
import { planImport, recordProblems } from './transfer.js';

// The one write both createVersion and saveVersion make: the read of every stored
// version, the pure check and the put share one readwrite transaction. A problem
// throws a SheetCodeError and aborts it by hand, as importAll does, so nothing is
// written.
//
// With `expected` (the record the writer read) the same transaction also spans the
// batches store, and the checks run before the Sheet code rule: no stored version
// under the id is a VersionChangedError 'gone', a batch stored for it is
// 'has-batch', a stored version that names it as its parent is 'has-child'
// (CLASH-03), and a stored version that is not sameRecord-equal to expected is
// 'changed'. Each goes down the same catch, so nothing is written and no
// AbortError goes unhandled. A `draft` adds the drafts store, so the version and
// the end of its draft are written together.
async function putVersionChecked(db, version, { expected = null, draft = null }) {
  const tx = db.transaction(['versions', ...(expected === null ? [] : ['batches']), ...(draft === null ? [] : ['drafts'])], 'readwrite');
  const done = tx.done;
  const queued = [];
  try {
    const stored = await tx.objectStore('versions').getAll();
    if (expected !== null) {
      const batches = await tx.objectStore('batches').index('by-version').getAll(version.id);
      const current = stored.find((existing) => existing.id === version.id);
      if (!current) throw new VersionChangedError(version.id, 'gone');
      if (batches.length > 0) throw new VersionChangedError(version.id, 'has-batch');
      if (stored.some((other) => other.parentVersionId === version.id)) throw new VersionChangedError(version.id, 'has-child');
      if (!sameRecord(current, expected)) throw new VersionChangedError(version.id, 'changed');
    }
    const problems = sheetCodeProblems(stored, [version]);
    if (problems.length > 0) throw new SheetCodeError(problems);
    queued.push(tx.objectStore('versions').put(version));
    const ended = await endOwnDraft(tx, draft);
    await Promise.all([...queued, done]);
    return ended;
  } catch (error) {
    try {
      tx.abort();
    } catch {
      // The transaction already finished or aborted itself.
    }
    for (const request of [...queued, done]) request.catch(() => {});
    throw error;
  }
}

// Removes the draft that a Save ends, in the Save's own transaction, so neither outlives the other. `draft` is the
// record the form left in the store, null for none; words that another window has written there since stay.
async function endOwnDraft(tx, draft) {
  if (draft === null) return false;
  const drafts = tx.objectStore('drafts');
  if (!sameRecord(await drafts.get(draft.versionId), draft)) return false;
  await drafts.delete(draft.versionId);
  return true;
}

// The family a stored or incoming draft belongs to, or null for a record whose
// kind is not a draft kind (draftFamily throws for those).
function familyOrNull(kind) {
  try {
    return draftFamily(kind);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Phase 17: the device side of sync. Every write below is ONE readwrite
// transaction over the stores it reads, so a failure part-way leaves the device
// as it was, and none of it goes through importAll (D-15).
// ---------------------------------------------------------------------------

const SYNC_TABLES = ['recipes', 'versions', 'batches'];
const SYNC_STORES = [...SYNC_TABLES, 'drafts', 'syncMeta', 'kept', 'syncNotes', 'syncState', 'scales', 'problems', 'styles'];
// A refusal for one of these is not settled by the record's own body: it depends on a record the store may not
// hold yet, or the store failed (`failed`) and may take it later. Such a record is sent again at each run.
const SENT_AGAIN_REASONS = new Set(['version', 'recipe', 'parent', 'noversion', 'failed']);

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isString = (value) => typeof value === 'string';
const metaKey = (tbl, id) => `${tbl}:${id}`;

// A body arrives as the store's JSON text or as an object; ok false means text that is not JSON.
function parseBody(body) {
  if (typeof body !== 'string') return { ok: true, value: body };
  try {
    return { ok: true, value: JSON.parse(body) };
  } catch {
    return { ok: false, value: body };
  }
}

// One transaction, the abort-by-hand pattern of applyFirstCopy: a put the store
// cannot clone throws before it queues and leaves the transaction open, so the
// catch aborts it or the puts already queued would commit.
async function inTransaction(db, storeNames, work) {
  const tx = db.transaction(storeNames, 'readwrite');
  const done = tx.done;
  const queued = [];
  try {
    const result = await work(tx, queued);
    await Promise.all([...queued, done]);
    return { result, wrote: queued.length > 0 };
  } catch (error) {
    try {
      tx.abort();
    } catch {
      // The transaction already finished or aborted itself.
    }
    for (const request of [...queued, done]) request.catch(() => {});
    throw error;
  }
}

// Whether a kept draft has a page to go to: a creation the editor can open, or a pen's or an edit's whose version is
// on this device. `versions` maps id to version. A record of no known kind, a damaged creation and a draft of a version
// that is not here have none.
function draftHasAPlace(draft, versions) {
  if (draft.kind === 'create') return draftMatchesCreate(draft);
  return familyOrNull(draft.kind) !== null && versions.has(draft.versionId);
}

// The records a kept draft edits, as syncMeta keys (`tbl:id`): an amend its batch; an edit its version and its recipe,
// the two its Save writes; every other row, an unknown kind included, its version. A create row names a version that is
// not stored and cannot arrive, so it guards nothing (SYNC-06, WR-02). A pen's or an edit's draft that no longer fits
// its stored version can only be read, so it guards nothing either; `catalog` is the store's { scales, problems, styles },
// read in the same transaction (261224-gjd, 261224-r76).
function draftGuardKeys(draft, { recipes, versions, batches, catalog }) {
  if (isPenDraft(draft) || draft.kind === 'edit') {
    const version = versions.find((candidate) => candidate.id === draft.versionId);
    const recipe = recipes.find((candidate) => candidate.id === version?.recipeId);
    if (!keptDraftFits(draft, { version, recipe, versions, batches: batches.filter((batch) => batch.versionId === draft.versionId), catalog })) return [];
  }
  if (draft.kind === 'amend' && isString(draft.amendingBatchId)) return [metaKey('batches', draft.amendingBatchId)];
  const keys = [metaKey('versions', draft.versionId)];
  if (draft.kind === 'edit') {
    const recipeId = versions.find((version) => version.id === draft.versionId)?.recipeId;
    if (isString(recipeId)) keys.push(metaKey('recipes', recipeId));
  }
  return keys;
}

// What one sync transaction reads: the three record stores, the bases, the notes, the kept copies and the
// drafts, held in maps that the writes below keep current, so a later record of the same call sees an earlier one.
async function readSyncContext(tx, queued, openPens) {
  const [recipes, versions, batches, meta, drafts, notes, kept, scales, problems, styles] = await Promise.all(
    ['recipes', 'versions', 'batches', 'syncMeta', 'drafts', 'syncNotes', 'kept', 'scales', 'problems', 'styles'].map((name) => tx.objectStore(name).getAll()),
  );
  // The pens that guard a record are read where the record is decided, not here: openPens may be a function (A25), and
  // the repository calls it in the same step as the write that decision queues, so a pen registered after the
  // caller's own read of the pens, and before the write, holds the record. A list or a Set is taken as it is. Pens and
  // drafts both carry record keys (`tbl:id`); a kept draft guards the records its kind edits, not its whole version.
  // Sorted as the app holds it: a style is found by its name, and two rows may share one.
  const catalog = catalogFrom({ machines: [], styles, scales, problems });
  const draftGuards = new Map(drafts.map((draft) => [draft, draftGuardKeys(draft, { recipes, versions, batches, catalog })]));
  const draftKeys = new Set([...draftGuards.values()].flat());
  const penSource = openPens ?? [];
  const staticGuard = typeof penSource === 'function' ? null : new Set([...penSource, ...draftKeys]);
  return {
    tx,
    queued,
    guardNow: () => staticGuard ?? new Set([...(penSource() ?? []), ...draftKeys]),
    records: {
      recipes: new Map(recipes.map((record) => [record.id, record])),
      versions: new Map(versions.map((record) => [record.id, record])),
      batches: new Map(batches.map((record) => [record.id, record])),
    },
    meta: new Map(meta.map((row) => [row.key, row])),
    notes: new Map(notes.map((note) => [note.key, note])),
    kept: new Map(kept.map((row) => [row.keptId, row])),
    scales,
    draftGuards,
  };
}

function writeRecord(ctx, tbl, body) {
  ctx.records[tbl].set(body.id, body);
  ctx.queued.push(ctx.tx.objectStore(tbl).put(body));
}
function writeMeta(ctx, row) {
  ctx.meta.set(row.key, row);
  ctx.queued.push(ctx.tx.objectStore('syncMeta').put(row));
}
function writeNote(ctx, note) {
  ctx.notes.set(note.key, note);
  ctx.queued.push(ctx.tx.objectStore('syncNotes').put(note));
}
function deleteNote(ctx, key) {
  if (!ctx.notes.has(key)) return;
  ctx.notes.delete(key);
  ctx.queued.push(ctx.tx.objectStore('syncNotes').delete(key));
}
function writeKept(ctx, row) {
  ctx.kept.set(row.keptId, row);
  ctx.queued.push(ctx.tx.objectStore('kept').put(row));
}

const blankMeta = (tbl, id) => ({ key: metaKey(tbl, id), tbl, id, rev: 0, seq: 0, base: null });
const hasBase = (row) => Boolean(row) && row.base !== null && row.base !== undefined;
function withoutField(row, field) {
  const { [field]: _dropped, ...rest } = row;
  return rest;
}

// A record is guarded when an open pen or a kept draft edits that very record, by its `tbl:id` key: a plan or record
// draft its version, an amend its batch, an edit its version and its recipe, a Rename its recipe. Nothing else is held
// behind them: a new batch and a rename of another record land at once (SYNC-06, WR-02; Mark, 2026-12-18).
function isGuarded(ctx, tbl, body) {
  if (!isObject(body)) return false;
  const guard = ctx.guardNow();
  return guard.has(metaKey(tbl, body.id));
}

// The refused record's body is the body its unsent note holds (refusedAsItIs), and the refusal depends on the body
// alone (refusedForItsBody, K37).
function refusedAsItIs(ctx, tbl, body) {
  const note = ctx.notes.get(`unsent:${tbl}:${body.id}`);
  return Boolean(note) && sameRecord(note.body, body);
}
function refusedForItsBody(ctx, tbl, body) {
  return refusedAsItIs(ctx, tbl, body) && !SENT_AGAIN_REASONS.has(ctx.notes.get(`unsent:${tbl}:${body.id}`).reason);
}
// A copy an Import added here (`added` on its syncMeta row is the body from the file), unchanged, for which the store
// is known to hold the record in a state this device has not taken (261225-041). The file's copy is not sent over it.
function heldAtStore(ctx, tbl, body) {
  const key = metaKey(tbl, body.id);
  const row = ctx.meta.get(key);
  if (!row?.added || hasBase(row) || !sameRecord(row.added, body)) return false;
  return Boolean(row.incoming) || ctx.notes.has(`setAside:${key}`);
}
// A record waits when it differs from its base, has none, or has a send whose outcome is unknown (a sent mark, A2).
function isWaiting(ctx, tbl, body) {
  if (heldAtStore(ctx, tbl, body)) return false;
  const row = ctx.meta.get(metaKey(tbl, body.id));
  return (!hasBase(row) || !sameRecord(body, row.base) || Boolean(row.sent)) && !refusedForItsBody(ctx, tbl, body);
}
// How many of the stored records wait to be sent, the one count under waitingCount and under Import. `refused` false,
// Import's, also leaves out every record the store has refused with this same body, whatever the reason: To look at
// lists it, and it never holds an Import. A row with a sent mark is left out of the bases, so its record counts even
// when its body equals its base (A2).
function waitingAmong(stored, meta, notes, { refused = true } = {}) {
  const ctx = { meta: new Map(meta.map((row) => [row.key, row])), notes: new Map(notes.map((note) => [note.key, note])) };
  const records = SYNC_TABLES.flatMap((tbl) => stored[tbl].map((body) => ({ tbl, id: body.id, body }))).filter(
    ({ tbl, body }) => !refusedForItsBody(ctx, tbl, body) && !heldAtStore(ctx, tbl, body) && (refused || !refusedAsItIs(ctx, tbl, body)),
  );
  return countWaiting(records, new Map(meta.filter((row) => !row.sent).map((row) => [row.key, row.base])));
}
// A batch or a next version made from this version waits to be sent, so the version must stay the body it was made
// from (D-11). A next version the store holds locks its parent there, so an edit to one holds nothing. One an Import
// added was made nowhere on this device, so it holds nothing either (261225-041).
function waitingOnVersion(ctx, versionId) {
  const fromFile = (tbl, id) => Boolean(ctx.meta.get(metaKey(tbl, id))?.added);
  for (const batch of ctx.records.batches.values()) {
    if (batch.versionId === versionId && !fromFile('batches', batch.id) && isWaiting(ctx, 'batches', batch)) return true;
  }
  for (const child of ctx.records.versions.values()) {
    if (child.parentVersionId === versionId && !fromFile('versions', child.id) && !hasBase(ctx.meta.get(metaKey('versions', child.id))) && isWaiting(ctx, 'versions', child)) return true;
  }
  return false;
}

// The recipe a record belongs to when that recipe is on this device, else null.
function recipeIdOf(ctx, tbl, id, body) {
  let recipeId = null;
  if (tbl === 'recipes') recipeId = id;
  else if (tbl === 'versions') recipeId = ctx.records.versions.get(id)?.recipeId ?? (isObject(body) ? body.recipeId : null);
  else if (tbl === 'batches') {
    const versionId = ctx.records.batches.get(id)?.versionId ?? (isObject(body) ? body.versionId : null);
    recipeId = ctx.records.versions.get(versionId)?.recipeId ?? null;
  }
  return ctx.records.recipes.has(recipeId) ? recipeId : null;
}
const reference = (ctx, tbl, id, body) => ({ tbl, id, recipeId: recipeIdOf(ctx, tbl, id, body) });

// Every problem each incoming record has on this device, by item: the import's own validators and the shape-number
// bound (recordProblems), the Sheet code rules over the stored versions, and the import's reference gates over the
// stored records and the other items not set aside. A record set aside because what it names was set aside is found
// by running the gates until nothing moves (K32, K02, D-08).
function checkItems(ctx, items) {
  const problems = new Map(items.map((item) => [item, []]));
  for (const item of items) {
    const list = problems.get(item);
    if (!SYNC_TABLES.includes(item.tbl)) {
      list.push(`$: ${JSON.stringify(item.tbl)} is not a table that sync carries`);
    } else if (item.parseFailed) {
      list.push('$: the body is not JSON');
    } else {
      list.push(...recordProblems(item.tbl, item.body, ctx.scales));
      if (isObject(item.body) && item.body.id !== item.id) list.push('$.id: the body holds another id than the record it came as');
    }
  }

  const versionItems = items.filter((item) => item.tbl === 'versions' && problems.get(item).length === 0);
  const versionItemById = new Map(versionItems.map((item) => [item.body.id, item]));
  for (const problem of sheetCodeProblems([...ctx.records.versions.values()], versionItems.map((item) => item.body))) {
    const message =
      problem.kind === 'changed'
        ? `$.sheetCode: ${JSON.stringify(problem.incomingCode)} would replace the Sheet code ${JSON.stringify(problem.storedCode)} of the stored version, and a Sheet code never changes`
        : `$.sheetCode: ${JSON.stringify(problem.code)} is the Sheet code of both ${JSON.stringify(problem.versionId)} and ${JSON.stringify(problem.otherVersionId)}`;
    for (const id of [problem.versionId, problem.otherVersionId]) {
      const item = versionItemById.get(id);
      if (item) problems.get(item).push(message);
    }
  }

  const aside = new Set(items.filter((item) => problems.get(item).length > 0));
  const inPage = (tbl, id) => items.some((item) => item.tbl === tbl && item.id === id && !aside.has(item));
  const missing = (item) => {
    const body = item.body;
    if (item.tbl === 'versions') {
      const found = [];
      if (!ctx.records.recipes.has(body.recipeId) && !inPage('recipes', body.recipeId)) {
        found.push(`$.recipeId: refers to a recipe not on this device or in this page, ${JSON.stringify(body.recipeId)}`);
      }
      if (body.parentVersionId != null && !ctx.records.versions.has(body.parentVersionId) && !inPage('versions', body.parentVersionId)) {
        found.push(`$.parentVersionId: refers to a version not on this device or in this page, ${JSON.stringify(body.parentVersionId)}`);
      }
      return found;
    }
    if (item.tbl === 'batches' && !ctx.records.versions.has(body.versionId) && !inPage('versions', body.versionId)) {
      return [`$.versionId: refers to a version not on this device or in this page, ${JSON.stringify(body.versionId)}`];
    }
    return [];
  };
  for (let moved = true; moved; ) {
    moved = false;
    for (const item of items) {
      if (aside.has(item)) continue;
      const found = missing(item);
      if (found.length > 0) {
        problems.get(item).push(...found);
        aside.add(item);
        moved = true;
      }
    }
  }
  return problems;
}

// What decidePulled answers for one incoming record on this device: landItems writes by it, and heldBehindDrafts reads
// by it, so the list of what is held back can never differ from what the writer holds.
function decideItem(ctx, item, problems) {
  const { tbl, id } = item;
  const row = ctx.meta.get(metaKey(tbl, id));
  const local = ctx.records[tbl]?.get(id) ?? null;
  return decidePulled({
    local,
    base: hasBase(row) ? row.base : null,
    baseRev: hasBase(row) ? row.rev : 0,
    incoming: { rev: item.rev, seq: item.seq, body: item.body },
    guarded: isGuarded(ctx, tbl, local ?? item.body),
    waitingOnVersion: tbl === 'versions' && waitingOnVersion(ctx, id),
    problems,
    sent: row?.sent?.body ?? null,
    answer: item.answer === true,
    added: row?.added ?? null,
  });
}

// What one incoming record does on this device, by decidePulled (plan 17-01), and the writes of that action.
// `source` is 'pull' (a page), 'retry' (a set-aside note's incoming) or 'held' (a syncMeta incoming):
//   apply   write the record and its base; adopt writes the base only; both drop a held incoming at or below the new
//           base rev (K29), the sent mark, and the record's set-aside and unsent notes
//   hold    write the incoming to the syncMeta row (a newer one replaces an older one)
//   setAside write the note with the incoming; skip writes nothing (a retry or a held one clears what it came from)
function landItems(ctx, items, { source, now }) {
  const problemsByItem = checkItems(ctx, items);
  const out = { applied: [], held: [], setAside: [] };
  for (const item of items) {
    const { tbl, id } = item;
    const key = metaKey(tbl, id);
    const row = ctx.meta.get(key);
    const local = ctx.records[tbl]?.get(id) ?? null;
    const problems = problemsByItem.get(item);
    const { action, heldFor } = decideItem(ctx, item, problems);
    const noteKey = `setAside:${key}`;

    if (action === 'apply' || action === 'adopt') {
      const next = { key, tbl, id, rev: item.rev, seq: item.seq, base: item.body };
      if (row?.incoming && row.incoming.rev > item.rev) next.incoming = row.incoming;
      // A recipe's base that came from a pull, not from this device's own save or a store answer to it (saveRecipe's
      // stale-form rule reads this; only a recipe row carries it).
      if (action === 'apply' && tbl === 'recipes' && item.answer !== true) next.pulled = true;
      if (action === 'apply') {
        writeRecord(ctx, tbl, item.body);
        out.applied.push(reference(ctx, tbl, id, item.body));
      }
      writeMeta(ctx, next);
      deleteNote(ctx, noteKey);
      deleteNote(ctx, `unsent:${key}`);
    } else if (action === 'hold') {
      if (source !== 'held') {
        const existing = row?.incoming;
        if (!existing || existing.seq <= item.seq) {
          // A record an Import added was made from the file's body, which the store is past. That body becomes its base,
          // so what the maker changed since is merged by part (a batch) and what he did not is not sent over the
          // store's. It stands one rev below the incoming, unless the two bodies are equal (261225-041).
          const fromFile = row?.added && !hasBase(row) && !row.sent ? { base: row.added, rev: sameRecord(item.body, row.added) ? item.rev : Math.max(0, item.rev - 1) } : {};
          writeMeta(ctx, { ...(row ?? blankMeta(tbl, id)), ...fromFile, incoming: { rev: item.rev, seq: item.seq, body: item.body } });
        }
        deleteNote(ctx, noteKey);
      }
      if (heldFor === 'guard') out.held.push(reference(ctx, tbl, id, local ?? item.body));
    } else if (action === 'setAside') {
      const prior = ctx.notes.get(noteKey);
      writeNote(ctx, {
        key: noteKey,
        kind: 'setAside',
        tbl,
        id,
        problems,
        incoming: { rev: item.rev, seq: item.seq, body: item.body },
        cleared: prior?.cleared ?? false,
        createdAt: prior?.createdAt ?? now,
      });
      if (source === 'pull') out.setAside.push({ tbl, id, recipeId: recipeIdOf(ctx, tbl, id, item.body) });
      if (source === 'held' && row) writeMeta(ctx, withoutField(row, 'incoming'));
    } else if (source === 'retry') {
      deleteNote(ctx, noteKey);
    } else if (source === 'held' && row) {
      writeMeta(ctx, withoutField(row, 'incoming'));
    }
  }
  return out;
}

// A row's held change as landItems takes it.
const heldItem = (row) => ({ tbl: row.tbl, id: row.id, rev: row.incoming.rev, seq: row.incoming.seq, body: row.incoming.body, answer: row.incoming.answer === true, parseFailed: false });

// The items of a page, a note list or the held rows, in the order the tables depend on one another.
const TABLE_ORDER = { recipes: 0, versions: 1, batches: 2 };
const byTable = (a, b) => (TABLE_ORDER[a.tbl] ?? 3) - (TABLE_ORDER[b.tbl] ?? 3);

function pulledItem(raw) {
  const parsed = parseBody(raw.body);
  return { tbl: raw.tbl, id: raw.id, rev: raw.rev, seq: raw.seq, body: parsed.value, parseFailed: !parsed.ok };
}

// The words a To look at entry needs about the record it names, read from this device's records (K13, C38).
function entryFacts(records, tbl, id) {
  const version = tbl === 'versions' ? records.versions.get(id) : tbl === 'batches' ? records.versions.get(records.batches.get(id)?.versionId) : undefined;
  const batch = tbl === 'batches' ? records.batches.get(id) : undefined;
  const recipeId = tbl === 'recipes' ? id : (version?.recipeId ?? null);
  const recipe = records.recipes.get(recipeId);
  let ordinal = null;
  if (recipe && version) {
    const ordered = sortedVersions(versionsForRecipe([...records.versions.values()], recipeId));
    const index = ordered.findIndex((candidate) => candidate.id === version.id);
    if (index >= 0) ordinal = ordered.length - index;
  }
  const churnDate = batch?.churn?.churnDate;
  return {
    recipeName: isString(recipe?.name) ? recipe.name : null,
    versionLabel: isString(version?.versionLabel) ? version.versionLabel : null,
    ordinal,
    churnDate: isString(churnDate) ? churnDate : null,
    route: { recipeId: recipe ? recipeId : null, versionId: version?.id ?? null, batchId: batch?.id ?? null },
  };
}

// The same words for a record that is not on this device (a set-aside note's, or a kept copy's whose record is not
// here): read from the body kept of it, a field that is not a string reading as null, so a malformed body still lists.
function setAsideFacts(records, tbl, body) {
  const fields = isObject(body) ? body : {};
  const text = (value) => (isString(value) ? value : null);
  const recipeId = tbl === 'recipes' ? null : tbl === 'versions' ? text(fields.recipeId) : (records.versions.get(text(fields.versionId))?.recipeId ?? null);
  const recipeName = tbl === 'recipes' ? text(fields.name) : text(records.recipes.get(recipeId)?.name);
  return {
    recipeName,
    versionLabel: tbl === 'versions' ? text(fields.versionLabel) : null,
    ordinal: null,
    churnDate: tbl === 'batches' && isObject(fields.churn) ? text(fields.churn.churnDate) : null,
    route: null,
  };
}

// The five tables the app seeds when they are empty (D-17, LIB-09).
const SEED_TABLE_NAMES = ['library', 'machines', 'styles', 'scales', 'problems'];

// The eight stores a store file carries and an import writes (LIB-09, decision
// 20). The drafts store is not among them: drafts stay on the device.
const FILE_STORES = ['recipes', 'versions', 'batches', 'library', 'machines', 'styles', 'scales', 'problems'];

// The repository seam D-06 and D-16 depend on — the only path to the store:
// versions, batches, recipes, the ingredient library, the four seed tables
// (machines, styles, scales, problems), the drafts of unsaved pens, and the
// sync stores (syncMeta, syncState, kept, syncNotes).
// No component, no domain module, and no seed check may reach past it.
export function createRepository() {
  // Boot waits on the open, and an older tab can hold the open up (WR-08):
  // the flag and the single listener slot let main.jsx say so, whichever of
  // the event and the registration comes first.
  let blocked = false;
  let blockedListener = null;
  // A newer tab wants the database, so this tab writes what the page holds
  // before it lets go (WR-08), and what it then asks whether a form still holds.
  // main.jsx fills both slots; the store cannot import the UI (D-06).
  let stepAsideHook = null;
  let heldHook = null;
  const dbPromise = openStore({
    onBlocked() {
      blocked = true;
      if (blockedListener) blockedListener();
    },
    beforeStepAside() {
      if (stepAsideHook) return stepAsideHook();
    },
    held: () => heldHook?.() ?? null,
  });

  // The store's change signal (D-08): a revision number and the listeners of
  // this repository, so a screen can recount what waits after a Save. Raised
  // after a transaction over recipes, versions or batches has completed, never
  // on a failed one, a draft write or a reference-table write. A maker write
  // (a Save, a Clear, an import) is also told to the device's other tabs
  // through connectOtherTabs: their listeners are called with { otherTab: true,
  // recipeIds } where this tab's are called with { saved: true }. The engine's
  // own writes call this tab's with no argument. recipeIds names
  // the recipes the write concerns: null means every recipe, [] means none (a
  // Clear). The engine's own writes are not told to the other tabs this way
  // (their news reaches them by the engine's own message). A listener that throws must
  // not turn a committed write into a rejected one, so each is called on its
  // own.
  let revision = 0;
  const listeners = new Set();
  function changed(event) {
    revision += 1;
    for (const listener of [...listeners]) {
      try {
        if (event === undefined) listener();
        else listener(event);
      } catch {
        // The write is committed; a failing listener is the listener's own.
      }
    }
  }
  // A draft write is no record write, so it has listeners of its own (261225-041): told after a draft is written or
  // deleted, here and in the other tabs. Another tab's is told with { otherTab: true } (17.1-02).
  const draftListeners = new Set();
  function draftsChanged(event) {
    for (const listener of [...draftListeners]) {
      try {
        listener(event);
      } catch {
        // The write is committed; a failing listener is the listener's own.
      }
    }
  }
  // The channel to the device's other tabs (main.jsx makes it), or null. Only ids go over it.
  let otherTabs = null;
  function postToOtherTabs(message) {
    if (otherTabs === null) return;
    try {
      otherTabs.postMessage(message);
    } catch {
      // A closed channel never turns a committed write into a rejected one.
    }
  }
  function tellOtherTabs(recipeIds) {
    postToOtherTabs({ type: 'saved', recipeIds });
  }
  function draftSavedHere() {
    draftsChanged();
    postToOtherTabs({ type: 'drafts' });
  }
  // A maker write: this tab's listeners, then the other tabs.
  function savedHere(recipeIds) {
    changed({ saved: true });
    tellOtherTabs(recipeIds);
  }
  // A batch is told by the recipe of its version, read after the write and only with a channel to tell.
  async function batchSavedHere(db, batch) {
    changed({ saved: true });
    if (otherTabs === null) return;
    let recipeIds = [];
    try {
      const version = await db.get('versions', batch.versionId);
      if (version) recipeIds = [version.recipeId];
    } catch {
      // No version read: the other tabs are told that no recipe is named.
    }
    tellOtherTabs(recipeIds);
  }

  async function seedTable(storeName, records) {
    if (!SEED_TABLE_NAMES.includes(storeName)) {
      throw new TypeError(`${storeName} is not a seed table`);
    }
    const db = await dbPromise;
    const tx = db.transaction(storeName, 'readwrite');
    const done = tx.done;
    const queued = [];
    try {
      if ((await tx.store.count()) > 0) {
        await done;
        return false;
      }
      for (const record of records) queued.push(tx.store.put(record));
      await Promise.all([...queued, done]);
      return true;
    } catch (error) {
      try {
        tx.abort();
      } catch {
        // The transaction already finished or aborted itself.
      }
      for (const request of [...queued, done]) request.catch(() => {});
      throw error;
    }
  }

  return {
    onBlocked(listener) {
      blockedListener = listener;
      if (blocked) listener();
    },
    beforeStepAside(hook, held = null) {
      stepAsideHook = hook;
      heldHook = held;
    },
    // The channel to the other tabs of this device (261220-pyf). A maker write here is posted on it as
    // { type: 'saved', recipeIds }, and a message from another tab calls this repository's listeners with
    // { otherTab: true, recipeIds }, so a page re-reads the store; nothing is written for it. A draft written or
    // deleted is posted as { type: 'drafts' } and calls the draft listeners only, with { otherTab: true }. A second
    // call lets go of the first channel.
    connectOtherTabs(channel) {
      if (otherTabs !== null) otherTabs.onmessage = null;
      otherTabs = channel;
      channel.onmessage = (message) => {
        const data = message?.data;
        if (data === null || typeof data !== 'object') return;
        if (data.type === 'drafts') draftsChanged({ otherTab: true });
        if (data.type !== 'saved') return;
        const ids = data.recipeIds;
        const recipeIds = Array.isArray(ids) && ids.every((id) => typeof id === 'string') ? [...ids] : null;
        changed({ otherTab: true, recipeIds });
      };
    },
    async listVersions() {
      const db = await dbPromise;
      return db.getAll('versions');
    },
    async getVersion(id) {
      const db = await dbPromise;
      return db.get('versions', id);
    },
    // A save over a version, like a new one below, reads every stored version,
    // runs the pure check and puts in ONE readwrite transaction (CODE-01,
    // D-04b): a stored version's code is written once, so a save carrying a
    // different code for the same id is refused, and a version's own code is
    // never a clash with itself.
    //
    // With `{ expected }`, the record the writer read, the same transaction
    // also checks that the version is still that record and has no batch, and
    // throws a VersionChangedError ('gone', 'has-batch' or 'changed') writing
    // nothing: another tab's edit route or record pen can save between the
    // pen's read and its Save over, and a page already open is not read again for
    // it, so the transaction is the guard (T-11-63). It throws where
    // saveFirstVersionOver resolves its refusals on purpose: saveVersion
    // already throws a SheetCodeError for a refused code, and every caller and
    // page-test stub reads its resolve as saved, so a resolved refusal would
    // read as a successful save in each of them. Called without `expected`
    // (the store's tests and fixtures) it writes as it always did.
    async saveVersion(version, { expected, draft } = {}) {
      const ended = await putVersionChecked(await dbPromise, version, { expected, draft });
      savedHere([version.recipeId]);
      if (ended) draftSavedHere();
    },
    // A new version is stored the same way. IndexedDB serialises the
    // transaction against any other versions transaction, so two tabs creating
    // at once cannot both store a code the other holds (CODE-01, D-04, D-04a).
    // A clash is refused with a SheetCodeError and nothing is written: the code
    // is never re-drawn. A version without a canonical code is a caller bug,
    // refused before the transaction opens.
    async createVersion(version, { draft } = {}) {
      if (typeof version?.sheetCode !== 'string' || version.sheetCode !== normaliseCode(version.sheetCode)) {
        throw new TypeError(`version ${version?.id} needs a sheetCode in the form XXXX-XXXX`);
      }
      const ended = await putVersionChecked(await dbPromise, version, { draft });
      savedHere([version.recipeId]);
      if (ended) draftSavedHere();
    },
    // A creation's Save (MAKE-10): the recipe, its root version and the removal
    // of the version's create draft are ONE readwrite transaction over recipes,
    // versions and drafts, so a failed save leaves neither a recipe without its
    // version nor a version without its recipe, and the maker's draft is still
    // there to try again. A version id that is already stored is a caller bug
    // (a root is only ever created, never written over here), thrown as a
    // TypeError; a Sheet code that clashes with a stored one throws a
    // SheetCodeError, as createVersion does. A put the store cannot clone throws
    // before it queues and leaves the transaction open, so the catch aborts it
    // by hand, as importAll does, or the puts already queued would commit.
    async createRecipeWithVersion({ recipe, version }) {
      const db = await dbPromise;
      const tx = db.transaction(['recipes', 'versions', 'drafts'], 'readwrite');
      const done = tx.done;
      const queued = [];
      try {
        const storedVersions = await tx.objectStore('versions').getAll();
        if (storedVersions.some((stored) => stored.id === version.id)) {
          throw new TypeError(`version ${version.id} already exists`);
        }
        const problems = sheetCodeProblems(storedVersions, [version]);
        if (problems.length > 0) throw new SheetCodeError(problems);
        queued.push(tx.objectStore('recipes').put(recipe));
        queued.push(tx.objectStore('versions').put(version));
        queued.push(tx.objectStore('drafts').delete(version.id));
        await Promise.all([...queued, done]);
      } catch (error) {
        try {
          tx.abort();
        } catch {
          // The transaction already finished or aborted itself.
        }
        for (const request of [...queued, done]) request.catch(() => {});
        throw error;
      }
      savedHere([recipe.id]);
      draftSavedHere();
    },
    // Save over a first version (STRUCT-04, D-03, D-06): the recipe, the version
    // and the removal of the caller's own `draft` are ONE readwrite transaction, and
    // the checks run inside it, over what it reads, because another tab can
    // record a batch, save a child, open a pen or save over the version between
    // the edit route's read and this write. `expected` is { version, recipe }
    // as the edit route read them when it opened; without it the call is a
    // caller bug (TypeError). A business refusal is RESOLVED, never thrown, as
    // { saved: false, reason }: 'gone', 'not-first', 'has-batch', 'has-child',
    // 'unlinked-row' (firstVersionRefusal), then 'draft-held' (a draft of
    // another kind holds the version's key: restructuring the version beneath a
    // pen's draft would leave it unable to open again), then 'changed' (the
    // stored version or recipe is no longer expected). A refusal writes nothing
    // and leaves every draft where it is. Nothing has been queued when a
    // refusal aborts the transaction, and an aborted transaction rejects its
    // done promise, so done is quieted first. Save-over keeps identity: a
    // different Sheet code or createdAt is a caller bug (TypeError), and the
    // Sheet code rule is run over the stored versions as every write does.
    async saveFirstVersionOver({ recipe, version, expected, draft: own = null }) {
      if (!expected?.version || !expected?.recipe) {
        throw new TypeError('saveFirstVersionOver needs the records the edit read, as expected');
      }
      const db = await dbPromise;
      const tx = db.transaction(['recipes', 'versions', 'batches', 'drafts'], 'readwrite');
      const done = tx.done;
      const queued = [];
      try {
        const storedVersions = await tx.objectStore('versions').getAll();
        const batches = await tx.objectStore('batches').index('by-version').getAll(version.id);
        const storedRecipe = await tx.objectStore('recipes').get(recipe.id);
        const draft = await tx.objectStore('drafts').get(version.id);
        const stored = storedVersions.find((existing) => existing.id === version.id);
        let reason = firstVersionRefusal({ version: stored, versions: storedVersions, batches });
        if (reason === null && draft && draft.kind !== 'edit') reason = 'draft-held';
        if (reason === null && (!sameRecord(stored, expected.version) || !sameRecord(storedRecipe, expected.recipe))) {
          reason = 'changed';
        }
        if (reason !== null) {
          done.catch(() => {});
          tx.abort();
          return { saved: false, reason };
        }
        if (stored.sheetCode !== version.sheetCode || stored.createdAt !== version.createdAt) {
          throw new TypeError(`version ${version.id} keeps its Sheet code and its date when it is saved over`);
        }
        const problems = sheetCodeProblems(storedVersions, [version]);
        if (problems.length > 0) throw new SheetCodeError(problems);
        queued.push(tx.objectStore('recipes').put(recipe));
        queued.push(tx.objectStore('versions').put(version));
        await endOwnDraft(tx, own);
        await Promise.all([...queued, done]);
        savedHere([recipe.id]);
        draftSavedHere();
        return { saved: true };
      } catch (error) {
        try {
          tx.abort();
        } catch {
          // The transaction already finished or aborted itself.
        }
        for (const request of [...queued, done]) request.catch(() => {});
        throw error;
      }
    },
    async getAll() {
      const db = await dbPromise;
      return db.getAll('versions');
    },
    async putAll(versions) {
      const db = await dbPromise;
      const tx = db.transaction('versions', 'readwrite');
      await Promise.all(versions.map((version) => tx.store.put(version)));
      await tx.done;
      savedHere(null);
    },
    async listBatchesForVersion(versionId) {
      const db = await dbPromise;
      return db.getAllFromIndex('batches', 'by-version', versionId);
    },
    async getBatch(id) {
      const db = await dbPromise;
      return db.get('batches', id);
    },
    // One readwrite transaction over batches, syncMeta and drafts: `{ draft }` goes with the Save that ends it. With
    // `{ expected }`, the batch the pen read, the save is checked against what is stored (A25). With no expected, with
    // none stored, or with the stored batch equal to expected, the batch is put as it always was. When the stored batch
    // differs the save still goes through (D-10: a Save is never held): it writes mergeBatch's body, the pen's parts
    // where the pen changed them against expected and the stored parts elsewhere, and writes nothing when no part is
    // taken. When the stored batch equalled its syncMeta base and the row holds no sent mark, the row's base body
    // becomes expected with its rev and seq left (K36's precedent), so the next send is merged by part at the store
    // against what the pen started from; a row with a sent mark keeps its base whatever the save does.
    async saveBatch(batch, { expected, draft = null } = {}) {
      const db = await dbPromise;
      const { result: ended, wrote } = await inTransaction(db, ['batches', 'syncMeta', 'drafts'], async (tx, queued) => {
        const ending = await endOwnDraft(tx, draft);
        const stored = await tx.objectStore('batches').get(batch.id);
        const row = await tx.objectStore('syncMeta').get(metaKey('batches', batch.id));
        if (!expected || stored === undefined || sameRecord(stored, expected)) {
          queued.push(tx.objectStore('batches').put(batch));
          return ending;
        }
        const merged = mergeBatch({ base: expected, current: stored, incoming: batch });
        if (merged.took.length === 0) return ending;
        queued.push(tx.objectStore('batches').put(merged.body));
        if (hasBase(row) && !row.sent && sameRecord(stored, row.base)) {
          queued.push(tx.objectStore('syncMeta').put({ ...row, base: expected }));
        }
        return ending;
      });
      if (wrote) await batchSavedHere(db, batch);
      if (ended) draftSavedHere();
      return batch.id;
    },
    async getAllBatches() {
      const db = await dbPromise;
      return db.getAll('batches');
    },
    async putAllBatches(batches) {
      const db = await dbPromise;
      const tx = db.transaction('batches', 'readwrite');
      await Promise.all(batches.map((batch) => tx.store.put(batch)));
      await tx.done;
      savedHere(null);
    },
    async listRecipes() {
      const db = await dbPromise;
      return db.getAll('recipes');
    },
    async getRecipe(id) {
      const db = await dbPromise;
      return db.get('recipes', id);
    },
    // With `{ expected }`, the recipe the form read, the save is checked against what is stored, in one readwrite
    // transaction over recipes and syncMeta (F1, D-09). With no expected, with none stored, or with the stored recipe
    // equal to expected, the recipe is put as it always was. When the stored recipe differs the save still goes
    // through (D-10) and writes only what the maker changed in the form (17.1, D-18): a field he left as expected had it
    // keeps what is stored, and nothing is written when that is the stored recipe. A field changed on both sides is a
    // clash: the form's stands. When the stored recipe equalled its syncMeta base and the row holds no sent mark, the
    // row's base then becomes expected and its rev one below (never below 0), its seq and any held incoming left: the
    // store decides a recipe by its baseRev alone, so the next send is a clash at the store, the Rename stands and the
    // other device's recipe is kept as a copy. With no held incoming, the recipe the row's base holds (the one being
    // written over) is held at the row's old rev and seq, so a Rename taken back before any send lets applyHeld bring the
    // other device's recipe in when that had changed one field; had it changed both, this device's old name stands with
    // the other's description, and the copy is kept. The rule also fires when the stored recipe differs from its base,
    // but only when the base came from a pull (the row's `pulled` mark, written where a pull applies a recipe) and the
    // form did not read that base: the stored recipe is then this device's own unsent save, made from another tab over
    // the pulled recipe, and the form was filled before the pull, so without the rule the Rename would reach the store
    // as an ordinary change and erase the other device's recipe with no copy. A base that is this device's own (its own
    // send, or its first copy) never fires it, or two saves of this device would clash with each other (plan 17-19's
    // known gap). A row with a sent mark, or a form that read the row's base, leaves the row alone.
    // A change held on the row's incoming while the form was open is landed first, in the same transaction and by the
    // rule applyHeld uses, so the field the maker left alone takes it. The open form is what held it back and it closes
    // with this Save, so D-10 of phase 17 gives way to 17.1's D-18; a form that changed nothing lands nothing, and
    // applyHeld does it as the form closes. `openPens` is other windows' pens only. Their form was filled without the
    // held words, and landing under it can lose them with no copy, so their pen still holds it; so does a kept Edit,
    // whose own Save is checked against the recipe it was made from, and a save of this device not yet settled.
    async saveRecipe(recipe, { expected, openPens } = {}) {
      const db = await dbPromise;
      if (!expected) {
        const key = await db.put('recipes', recipe);
        savedHere([recipe.id]);
        return key;
      }
      const { result: key, wrote } = await inTransaction(db, SYNC_STORES, async (tx, queued) => {
        let stored = await tx.objectStore('recipes').get(recipe.id);
        let row = await tx.objectStore('syncMeta').get(metaKey('recipes', recipe.id));
        if (isObject(row?.incoming) && !sameRecord(recipe, expected)) {
          const ctx = await readSyncContext(tx, queued, openPens);
          landItems(ctx, [heldItem(row)], { source: 'held', now: Date.now() });
          stored = ctx.records.recipes.get(recipe.id);
          row = ctx.meta.get(row.key);
        }
        if (stored === undefined || sameRecord(stored, expected)) {
          queued.push(tx.objectStore('recipes').put(recipe));
          return recipe.id;
        }
        const next = withNewestWords(recipe, expected, stored);
        if (sameRecord(next, stored)) return recipe.id;
        queued.push(tx.objectStore('recipes').put(next));
        const over = ['name', 'description'].some((field) => stored[field] !== expected[field] && stored[field] !== next[field]);
        if (over && hasBase(row) && !row.sent && (sameRecord(stored, row.base) || (row.pulled === true && !sameRecord(expected, row.base)))) {
          const clash = { ...withoutField(row, 'pulled'), base: expected, rev: Math.max(0, row.rev - 1) };
          if (!row.incoming) clash.incoming = { rev: row.rev, seq: row.seq, body: row.base };
          queued.push(tx.objectStore('syncMeta').put(clash));
        }
        return recipe.id;
      });
      if (wrote) savedHere([recipe.id]);
      return key;
    },
    async putAllRecipes(recipes) {
      const db = await dbPromise;
      const tx = db.transaction('recipes', 'readwrite');
      await Promise.all(recipes.map((recipe) => tx.store.put(recipe)));
      await tx.done;
      savedHere(null);
    },
    // A library record is `{ id, entry }`, `id` being the data/library.js key
    // and `entry` that entry unchanged (Phase 6 D-02). getLibraryEntry returns
    // the stored record, not the bare entry, as getRecipe returns the stored
    // recipe. putAllLibrary aborts by hand for the reason importAll gives: a
    // put the store cannot clone throws before it queues and leaves the
    // transaction open, so without the abort the puts already queued would
    // commit. It serves the tests that change an entry (this file's upsert
    // test, Plan 02's LIB-02 proof and its held-seed test); the seed gets its
    // own one-transaction method in Plan 02 (06-CONTEXT.md D-04 as amended),
    // and import writes through importAll (no other write method).
    async listLibrary() {
      const db = await dbPromise;
      return db.getAll('library');
    },
    async getLibraryEntry(id) {
      const db = await dbPromise;
      return db.get('library', id);
    },
    async putAllLibrary(records) {
      const db = await dbPromise;
      const tx = db.transaction('library', 'readwrite');
      const done = tx.done;
      const queued = [];
      try {
        for (const record of records) queued.push(tx.store.put(record));
        await Promise.all([...queued, done]);
      } catch (error) {
        try {
          tx.abort();
        } catch {
          // The transaction already finished or aborted itself.
        }
        for (const request of [...queued, done]) request.catch(() => {});
        throw error;
      }
    },
    // The seed's emptiness check and its write are one readwrite transaction,
    // so a second tab booting at the same moment cannot find an empty library
    // and then write the seed over records another tab seeded and an import
    // changed (06-CONTEXT.md D-04, amended after the Codex review of the
    // Phase 6 plans). It resolves true when it wrote and false when the
    // library already held a record. A put the store cannot clone aborts the
    // transaction, as in importAll, so a failed seed leaves the library empty
    // and the next boot seeds it again.
    async seedLibraryIfEmpty(records) {
      return seedTable('library', records);
    },
    // The same one-transaction seed for each of the five tables the app
    // seeds: the library and the four seed tables (LIB-09, D-17). Any other
    // store name is a caller bug, refused before a transaction opens. Two tabs
    // booting at once seed a table once, because the count and the puts are
    // one transaction; a failed seed leaves the table empty for the next boot.
    async seedTableIfEmpty(storeName, records) {
      return seedTable(storeName, records);
    },
    async listMachines() {
      const db = await dbPromise;
      return db.getAll('machines');
    },
    async listStyles() {
      const db = await dbPromise;
      return db.getAll('styles');
    },
    async listScales() {
      const db = await dbPromise;
      return db.getAll('scales');
    },
    async listProblems() {
      const db = await dbPromise;
      return db.getAll('problems');
    },
    // Import only adds (261225-041; Mark, 2026-12-24): one readwrite transaction over the eight stores it writes, the
    // drafts and the sync stores, so what another window, a sync or a second Import writes between the press and here
    // changes nothing of the rule. It is refused, with { inTheWay: true } and nothing written, while a draft with a
    // place to go is kept or, on a joined device, while a change is unsent; planImport's errors refuse the whole file.
    // Each added row goes in with `add`, never `put`, so no stored record is ever replaced, and on a joined device each
    // added recipe, version and batch gets a syncMeta row with `added`, the body from the file. A put the store cannot
    // clone throws before it queues, and inTransaction aborts by hand.
    //
    // The mark is why a device that is behind cannot send its old copy over newer work: a pulled record replaces an
    // added one that is unchanged, and a held or set-aside one stops the send. The gap that is left is a record first
    // made on another device in the moment between this device's last pull and its send: then the copy sent last stands
    // and the other is kept under To look at, as for any record made twice.
    async importAll(file) {
      const db = await dbPromise;
      const { result, wrote } = await inTransaction(db, [...FILE_STORES, 'drafts', 'syncMeta', 'syncNotes', 'syncState'], async (tx, queued) => {
        const all = (name) => tx.objectStore(name).getAll();
        const [rows, drafts, meta, notes, device] = await Promise.all([Promise.all(FILE_STORES.map(all)), all('drafts'), all('syncMeta'), all('syncNotes'), tx.objectStore('syncState').get('device')]);
        const stored = Object.fromEntries(FILE_STORES.map((name, index) => [name, rows[index]]));
        const versions = new Map(stored.versions.map((version) => [version.id, version]));
        if (drafts.some((draft) => draftHasAPlace(draft, versions)) || (device && waitingAmong(stored, meta, notes, { refused: false }) > 0)) {
          return { ok: false, inTheWay: true, errors: [] };
        }
        const { add, added, here, errors } = planImport(stored, file);
        if (errors.length > 0) return { ok: false, errors };
        for (const name of FILE_STORES) for (const row of add[name]) queued.push(tx.objectStore(name).add(row));
        if (device) {
          const metaRows = new Map(meta.map((row) => [row.key, row]));
          for (const tbl of SYNC_TABLES) {
            for (const body of add[tbl]) queued.push(tx.objectStore('syncMeta').put({ ...(metaRows.get(metaKey(tbl, body.id)) ?? blankMeta(tbl, body.id)), added: body }));
          }
        }
        return { ok: true, errors: [], added, here };
      });
      // The page on screen is told as another tab's page is (useSyncNotice): every recipe may have changed.
      if (wrote) {
        changed({ saved: true, recipeIds: null });
        tellOtherTabs(null);
      }
      return result;
    },
    // D-07a: an export reads the eight stores it carries, and the kept copies,
    // in one readonly transaction, so a second tab writing mid-export cannot
    // give a backup built from two moments. The drafts store is not read:
    // drafts stay on the device.
    async exportAll() {
      const db = await dbPromise;
      const names = [...FILE_STORES, 'kept'];
      const tx = db.transaction(names, 'readonly');
      const done = tx.done;
      // Every queued read is kept so a failure can quiet the ones the abort
      // rejects behind it.
      const queued = [];
      try {
        for (const name of names) queued.push(tx.objectStore(name).getAll());
        const rows = await Promise.all(queued);
        await done;
        // The store's kept copies ride along as keptCopies (D-06); an import never reads them.
        return { ...Object.fromEntries(FILE_STORES.map((name, index) => [name, rows[index]])), keptCopies: rows[FILE_STORES.length] };
      } catch (error) {
        try {
          tx.abort();
        } catch {
          // The transaction already finished or aborted itself.
        }
        for (const request of [...queued, done]) request.catch(() => {});
        throw error;
      }
    },
    // D-16: a draft is one unsaved pen, keyed by its version id.
    async getDraft(versionId) {
      const db = await dbPromise;
      return db.get('drafts', versionId);
    },
    // A version's one draft key is shared by the pens (plan, record, amend) and
    // the edit, and UI exclusivity is not storage exclusivity: a second tab's
    // pen writes and discards the same key. So the store guards ownership
    // (T-11-46, D-06). saveDraft reads the stored record and the put in ONE
    // readwrite transaction: when the key holds a record of another family
    // (draftFamily) it writes nothing and resolves false, else it writes and
    // resolves true. A stored record whose kind is not a draft kind belongs to
    // no family and is written over, as it always was. A create draft is
    // refused the same way, writing nothing, once a version is stored under its
    // id: another tab saved the creation. The read sits in the same
    // transaction, so it is ordered against createRecipeWithVersion, and no
    // keystroke, flush or resume in a second tab can write a ghost back (WR-01).
    // An edit draft is written only over a stored version, so the key never
    // holds an edit for a version that is not there (WR-02). The edit route
    // reaches no such write, because it mounts the editor only over a stored
    // version and no code deletes one; the guard holds the store to what an
    // edit means.
    async saveDraft(record) {
      const db = await dbPromise;
      const creating = record.kind === 'create';
      const editing = record.kind === 'edit';
      const tx = creating || editing ? db.transaction(['drafts', 'versions'], 'readwrite') : db.transaction('drafts', 'readwrite');
      const done = tx.done;
      const queued = [];
      try {
        const drafts = tx.objectStore('drafts');
        const stored = await drafts.get(record.versionId);
        const storedFamily = stored ? familyOrNull(stored.kind) : null;
        const savedElsewhere = creating && (await tx.objectStore('versions').get(record.versionId)) !== undefined;
        const noVersion = editing && (await tx.objectStore('versions').get(record.versionId)) === undefined;
        if (savedElsewhere || noVersion || (storedFamily !== null && storedFamily !== familyOrNull(record.kind))) {
          done.catch(() => {});
          tx.abort();
          return false;
        }
        queued.push(drafts.put(record));
        await Promise.all([...queued, done]);
        draftSavedHere();
        return true;
      } catch (error) {
        try {
          tx.abort();
        } catch {
          // The transaction already finished or aborted itself.
        }
        for (const request of [...queued, done]) request.catch(() => {});
        throw error;
      }
    },
    // deleteDraft(versionId, kind, shown): it deletes only when the stored
    // record's family is that kind's family, and resolves whether it deleted: a
    // pen's discard after a batch save in another tab cannot delete a kept edit
    // draft, and an edit's Cancel cannot delete a pen's (T-11-46). With `shown`,
    // the record a page has on it, it deletes only a stored record equal to that
    // one, so Discard never takes words another window has written since
    // (261224-gjd).
    async deleteDraft(versionId, kind, shown = null) {
      const db = await dbPromise;
      const wanted = draftFamily(kind);
      const tx = db.transaction('drafts', 'readwrite');
      const done = tx.done;
      const queued = [];
      try {
        const stored = await tx.store.get(versionId);
        if (!stored || familyOrNull(stored.kind) !== wanted || (shown !== null && !sameRecord(stored, shown))) {
          done.catch(() => {});
          tx.abort();
          return false;
        }
        queued.push(tx.store.delete(versionId));
        await Promise.all([...queued, done]);
        draftSavedHere();
        return true;
      } catch (error) {
        try {
          tx.abort();
        } catch {
          // The transaction already finished or aborted itself.
        }
        for (const request of [...queued, done]) request.catch(() => {});
        throw error;
      }
    },
    async listDrafts() {
      const db = await dbPromise;
      return db.getAll('drafts');
    },
    // The drafts kept in this browser, for This device (261225-041, TR_Drafts): the ones that fit newest first, then
    // the ones that no longer do, newest first, each named as lookAtEntries names a record. A creation carries its own
    // name. Read in one transaction, with the one judge of fit (keptDraftFits).
    async keptDrafts() {
      const db = await dbPromise;
      const tx = db.transaction(['recipes', 'versions', 'batches', 'drafts', 'scales', 'problems', 'styles'], 'readonly');
      const [recipes, versions, batches, drafts, scales, problems, styles] = await Promise.all([
        ...['recipes', 'versions', 'batches', 'drafts', 'scales', 'problems', 'styles'].map((name) => tx.objectStore(name).getAll()),
        tx.done,
      ]);
      const records = {
        recipes: new Map(recipes.map((record) => [record.id, record])),
        versions: new Map(versions.map((record) => [record.id, record])),
        batches: new Map(batches.map((record) => [record.id, record])),
      };
      const catalog = catalogFrom({ machines: [], styles, scales, problems });
      const rows = drafts.filter((draft) => draftHasAPlace(draft, records.versions)).map((draft) => {
        const creating = draft.kind === 'create';
        const version = records.versions.get(draft.versionId);
        const fits =
          creating ||
          keptDraftFits(draft, {
            version,
            recipe: records.recipes.get(version.recipeId),
            versions,
            batches: batches.filter((batch) => batch.versionId === draft.versionId),
            catalog,
          });
        const byBatch = draft.kind === 'amend' && records.batches.has(draft.amendingBatchId);
        const tbl = creating ? 'recipes' : byBatch ? 'batches' : 'versions';
        const { route, ...facts } = entryFacts(records, tbl, byBatch ? draft.amendingBatchId : draft.versionId);
        return {
          versionId: draft.versionId,
          kind: draft.kind,
          opener: draft.amendOpener,
          fits,
          typedAt: draft.updatedAt,
          name: creating ? draft.payload.name : null,
          tbl,
          ...facts,
          route: creating ? null : route,
        };
      });
      const typed = (row) => (typeof row.typedAt === 'string' ? row.typedAt : '');
      return rows.sort((a, b) => Number(b.fits) - Number(a.fits) || typed(b).localeCompare(typed(a)));
    },
    // The device's one sync row (key 'device'), or null before a first copy
    // has been taken (SYNC-02).
    async deviceSyncState() {
      const db = await dbPromise;
      return (await db.get('syncState', 'device')) ?? null;
    },
    // The first copy (SYNC-02, decision 4): the central copy REPLACES the
    // device's recipes, versions and batches, never merges with them. One
    // readwrite transaction over the three record stores, the drafts, syncMeta
    // and syncState, so a failure part-way leaves the device as it was. It runs
    // after openStore has resolved, never inside the upgrade callback (D-04).
    // The reference tables are not in the transaction and are not touched
    // (decision 6). The 'device' row is read first inside the transaction: a
    // device that already holds one has joined, and a second apply resolves
    // { applied: false } and writes nothing. IndexedDB runs two readwrite
    // transactions over the same stores one after the other, so two tabs
    // applying at once see the second read the row the first wrote.
    // `bases` is one syncMeta row per copied record; `state` is the 'device'
    // row. Every request is queued and a failure aborts by hand, as importAll
    // does: a put the store cannot clone throws before it queues and leaves the
    // transaction open, so the clears already queued would otherwise commit.
    async applyFirstCopy({ recipes, versions, batches, bases, state }) {
      const db = await dbPromise;
      const tx = db.transaction(['recipes', 'versions', 'batches', 'drafts', 'syncMeta', 'syncState'], 'readwrite');
      const done = tx.done;
      const queued = [];
      try {
        if (await tx.objectStore('syncState').get('device')) {
          await done;
          return { applied: false };
        }
        // The drafts that do not fit the copy go with the device's own records
        // (D-04, D-07); the rule is the pure draftsKeptAtFirstCopy.
        const { remove } = draftsKeptAtFirstCopy(
          await tx.objectStore('drafts').getAll(),
          new Set(versions.map((version) => version.id)),
        );
        for (const name of ['recipes', 'versions', 'batches', 'syncMeta']) queued.push(tx.objectStore(name).clear());
        const copy = { recipes, versions, batches };
        for (const name of Object.keys(copy)) {
          for (const row of copy[name]) queued.push(tx.objectStore(name).put(row));
        }
        for (const base of bases) queued.push(tx.objectStore('syncMeta').put(base));
        for (const versionId of remove) queued.push(tx.objectStore('drafts').delete(versionId));
        queued.push(tx.objectStore('syncState').put(state));
        await Promise.all([...queued, done]);
        changed();
        return { applied: true };
      } catch (error) {
        try {
          tx.abort();
        } catch {
          // The transaction already finished or aborted itself.
        }
        for (const request of [...queued, done]) request.catch(() => {});
        throw error;
      }
    },
    // Phase 17 (plan 17-08): what the sync engine keeps on the device's one sync row (key 'device'): when the last
    // send and the last successful check were, whether the last check failed, whether the last run found the sign-in
    // run out, and whether the kept-copies pass has been made. The fields given are merged into the row and the row as
    // it stands is returned (null on a device that has not joined, which writes nothing). It writes syncState only and never calls changed(), which is for
    // the record stores, so an outcome write cannot start the next debounced run (R16).
    async recordSyncOutcome({ lastSentAt, lastCheckedAt, keptPulled, failed, signedOut } = {}) {
      const db = await dbPromise;
      const { result } = await inTransaction(db, ['syncState'], async (tx, queued) => {
        const row = await tx.objectStore('syncState').get('device');
        if (!row) return null;
        const next = { ...row };
        if (lastSentAt !== undefined) next.lastSentAt = lastSentAt;
        if (lastCheckedAt !== undefined) next.lastCheckedAt = lastCheckedAt;
        if (keptPulled !== undefined) next.keptPulled = keptPulled;
        if (failed !== undefined) next.failed = failed;
        if (signedOut !== undefined) next.signedOut = signedOut;
        queued.push(tx.objectStore('syncState').put(next));
        return next;
      });
      return result;
    },
    // The sync lease, for a device with no Web Locks (plan 17-08): one row (key 'lease') in syncState, taken in one
    // readwrite transaction. It is taken when no row is held, the row is this owner's or the row has expired; it
    // resolves true when taken and false when another owner holds it. Neither call touches the record stores or
    // calls changed().
    async takeSyncLease(owner, nowMs, ms) {
      const db = await dbPromise;
      const { result } = await inTransaction(db, ['syncState'], async (tx, queued) => {
        const row = await tx.objectStore('syncState').get('lease');
        if (row && row.owner !== owner && row.expires > nowMs) return false;
        queued.push(tx.objectStore('syncState').put({ key: 'lease', owner, expires: nowMs + ms }));
        return true;
      });
      return result;
    },
    // Gives the lease back; only the owner's own row is removed.
    async releaseSyncLease(owner) {
      const db = await dbPromise;
      await inTransaction(db, ['syncState'], async (tx, queued) => {
        const row = await tx.objectStore('syncState').get('lease');
        if (row && row.owner === owner) queued.push(tx.objectStore('syncState').delete('lease'));
      });
    },
    // D-08: how many of the device's recipes, versions and batches differ from
    // the base the device last had from the central store (a record with no
    // base counts). The four stores are read in one readonly transaction, so
    // the count is of one moment.
    async waitingCount() {
      const db = await dbPromise;
      const tx = db.transaction(['recipes', 'versions', 'batches', 'syncMeta', 'syncNotes'], 'readonly');
      const [recipes, versions, batches, meta, notes] = await Promise.all([
        tx.objectStore('recipes').getAll(),
        tx.objectStore('versions').getAll(),
        tx.objectStore('batches').getAll(),
        tx.objectStore('syncMeta').getAll(),
        tx.objectStore('syncNotes').getAll(),
        tx.done,
      ]);
      return waitingAmong({ recipes, versions, batches }, meta, notes);
    },
    // How many changes hold an Import back: waitingCount without what the store has refused, and none on a device that
    // never joined. importAll counts the same inside its own transaction; the Shell and This device read this.
    async unsentForImport() {
      const db = await dbPromise;
      const tx = db.transaction(['recipes', 'versions', 'batches', 'syncMeta', 'syncNotes', 'syncState'], 'readonly');
      const [recipes, versions, batches, meta, notes, device] = await Promise.all([
        ...['recipes', 'versions', 'batches', 'syncMeta', 'syncNotes'].map((name) => tx.objectStore(name).getAll()),
        tx.objectStore('syncState').get('device'),
        tx.done,
      ]);
      return device ? waitingAmong({ recipes, versions, batches }, meta, notes, { refused: false }) : 0;
    },
    // Phase 17 (SYNC-03): what waits to be sent, in one readonly transaction. Every recipe, version and batch whose
    // body differs from its syncMeta base, or has none, as { tbl, id, baseRev, base, body, madeFrom }: baseRev 0 with
    // no base; base only for a batch (D-02, its merge is by part); madeFrom for a batch and for a version the store does
    // not hold, { versionId, body }, the device's stored body of its version or parent, which is the body it was made
    // from because a version under a waiting batch or next version does not change (Save over is refused with a batch or
    // a child, a pulled version is held while one waits). Drafts are never listed. A record refused for a reason that depends on its body alone is left
    // out while its body equals its unsent note's body (K37). The bodies are objects; the caller turns them to text.
    async waitingChanges() {
      const db = await dbPromise;
      const tx = db.transaction(['recipes', 'versions', 'batches', 'syncMeta', 'syncNotes'], 'readonly');
      const [recipes, versions, batches, meta, notes] = await Promise.all([
        tx.objectStore('recipes').getAll(),
        tx.objectStore('versions').getAll(),
        tx.objectStore('batches').getAll(),
        tx.objectStore('syncMeta').getAll(),
        tx.objectStore('syncNotes').getAll(),
        tx.done,
      ]);
      const ctx = {
        meta: new Map(meta.map((row) => [row.key, row])),
        notes: new Map(notes.map((note) => [note.key, note])),
      };
      const versionById = new Map(versions.map((version) => [version.id, version]));
      const changes = [];
      for (const [tbl, rows] of [['recipes', recipes], ['versions', versions], ['batches', batches]]) {
        for (const body of rows) {
          if (!isWaiting(ctx, tbl, body)) continue;
          const row = ctx.meta.get(metaKey(tbl, body.id));
          // With an unanswered send the change is listed as it was sent: the sent body, and the row's rev and base,
          // which are as markSent found them while the mark is on (A2). The record's newer body goes out after the
          // answer. One answered failed offers the present body, or a corrected record would be held back.
          const listed = row?.sent && !row.sent.failed && isObject(row.sent.body) ? row.sent.body : body;
          const change = { tbl, id: body.id, baseRev: hasBase(row) ? row.rev : 0 };
          if (ctx.notes.get(`unsent:${metaKey(tbl, body.id)}`)?.reason === 'failed') change.failed = true;
          if (tbl === 'batches') {
            change.base = hasBase(row) ? row.base : null;
            // The store reads a batch's base only from rev 1 up, and an added one may stand at 0 (landItems).
            if (hasBase(row)) change.baseRev = Math.max(1, row.rev);
            change.body = listed;
            // One an Import added says nothing of what it was made from, so it sets no version back (261225-041).
            if (!row?.added) change.madeFrom = { versionId: listed.versionId, body: versionById.get(listed.versionId) ?? null };
          } else {
            change.body = listed;
            if (tbl === 'versions' && change.baseRev === 0 && !row?.added && isString(listed.parentVersionId)) {
              change.madeFrom = { versionId: listed.parentVersionId, body: versionById.get(listed.parentVersionId) ?? null };
            }
          }
          changes.push(change);
        }
      }
      return changes;
    },
    // Before a run posts them, each change's opKey and body go on its syncMeta row's sent field, so the device's own
    // body landing after a lost reply is adopted as the base and never read as another device's change (K34, K35).
    // `changes` are { tbl, id, opKey, body } with body an object or its JSON text. `failed` flags a send the store
    // answered failed: the mark still says what was sent, and no longer decides what is sent next.
    async markSent(changes, { failed = false } = {}) {
      const db = await dbPromise;
      const { wrote } = await inTransaction(db, ['syncMeta'], async (tx, queued) => {
        for (const change of changes) {
          const key = metaKey(change.tbl, change.id);
          const row = (await tx.objectStore('syncMeta').get(key)) ?? blankMeta(change.tbl, change.id);
          const sent = { opKey: change.opKey, body: parseBody(change.body).value, ...(failed ? { failed } : {}) };
          queued.push(tx.objectStore('syncMeta').put({ ...row, sent }));
        }
      });
      if (wrote) changed();
    },
    // The answer to a send (SYNC-03), per result and in one transaction. `sent` is the changes that were posted
    // ({ tbl, id, opKey, body, ... }), `answer` the results or { results } as the store answered them, matched by
    // opKey. When the record still equals the sent body and is not guarded, the record and the base take the answer's
    // body when it carries one (merged, late, a clash in which the store kept its own other part) and the base takes
    // the sent body otherwise, at the answer's rev and seq. When the record changed since the send, the base takes the
    // sent body at the answer's rev and seq and the record is left, so the next send is merged by part against what was
    // sent (K36). When the record is guarded (an open pen or a kept draft), an answer body that differs from the record
    // is held on the syncMeta row's incoming, marked as an answer, with the base body the sent body and the base rev
    // left (K28); an answer with nothing to hold moves the base as in the unguarded case and holds nothing. A late
    // answer carries the store's current rev, in the usual case the base rev, so the mark lets applyHeld land it when
    // the guard is released and not skip it as stale. refused writes an unsent note and leaves the record; any other
    // outcome removes the record's unsent note (K31); a refused replay of a body the record no longer holds, while the
    // record equals its base, only clears the sent mark; a held incoming whose seq is at or below the answer's seq is
    // dropped (D-10). For the reason `failed` nobody knows what the store did, so the sent mark stays in every case. Resolves { applied, held }, each { tbl, id, recipeId }: the records written, and the records
    // whose answer was held under a guard.
    async applySent(sent, answer, { openPens } = {}) {
      const db = await dbPromise;
      const changes = Array.isArray(sent) ? sent : [sent];
      const results = Array.isArray(answer) ? answer : (answer?.results ?? [answer]);
      const { result, wrote } = await inTransaction(db, SYNC_STORES, async (tx, queued) => {
        const ctx = await readSyncContext(tx, queued, openPens);
        const now = Date.now();
        const out = { applied: [], held: [] };
        const byOpKey = new Map(changes.map((change) => [change.opKey, change]));
        for (const [index, r] of results.entries()) {
          const change = (r?.opKey !== undefined ? byOpKey.get(r.opKey) : undefined) ?? changes[index];
          if (!change || !r) continue;
          const { tbl, id } = change;
          const key = metaKey(tbl, id);
          const row = ctx.meta.get(key);
          const sentBody = parseBody(change.body).value;

          if (r.outcome === 'refused') {
            // A refused replay of a body the record no longer holds, while the record equals its base: nothing on this
            // device is unsent, so the mark goes and no note is written (A2).
            const heldNow = ctx.records[tbl]?.get(id);
            const unanswered = r.reason === 'failed';
            if (!unanswered && heldNow !== undefined && hasBase(row) && !sameRecord(heldNow, sentBody) && sameRecord(heldNow, row.base)) {
              if (row.sent) writeMeta(ctx, withoutField(row, 'sent'));
              continue;
            }
            const noteKey = `unsent:${key}`;
            const prior = ctx.notes.get(noteKey);
            const same = prior && prior.reason === r.reason && sameRecord(prior.body, sentBody);
            writeNote(ctx, {
              key: noteKey,
              kind: 'unsent',
              tbl,
              id,
              reason: r.reason ?? 'unknown',
              body: sentBody,
              cleared: same ? prior.cleared : false,
              createdAt: same ? prior.createdAt : now,
            });
            if (row?.sent && !unanswered) writeMeta(ctx, withoutField(row, 'sent'));
            continue;
          }
          deleteNote(ctx, `unsent:${key}`);

          const parsedAnswer = r.body === undefined || r.body === null ? { ok: false } : parseBody(r.body);
          const answerBody = parsedAnswer.ok ? parsedAnswer.value : null;
          // The same answer met twice: the base already holds it, so only the sent mark goes. A late answer at the base
          // rev looks the same, but counts as met twice only when the stored record is no longer the sent body, or
          // already equals the answer. While the record is still the sent body the answer goes on to the rows below,
          // or the edit would wait for ever.
          const heldRecord = ctx.records[tbl]?.get(id);
          const stillSent = heldRecord !== undefined && sameRecord(heldRecord, sentBody) && !sameRecord(heldRecord, answerBody);
          if (!stillSent && hasBase(row) && answerBody !== null && row.rev === r.rev && row.seq === r.seq && sameRecord(row.base, answerBody)) {
            if (row.sent) writeMeta(ctx, withoutField(row, 'sent'));
            continue;
          }

          const local = ctx.records[tbl]?.get(id);
          const setBase = (body) => {
            const next = { key, tbl, id, rev: r.rev, seq: r.seq, base: body };
            if (row?.incoming && row.incoming.seq > r.seq) next.incoming = row.incoming;
            writeMeta(ctx, next);
          };
          if (local === undefined) {
            setBase(answerBody ?? sentBody);
          } else if (!sameRecord(local, sentBody)) {
            setBase(sentBody);
          } else if (answerBody !== null && !sameRecord(answerBody, local)) {
            if (isGuarded(ctx, tbl, local)) {
              const existing = row?.incoming;
              const incoming = existing && existing.seq > r.seq ? existing : { rev: r.rev, seq: r.seq, body: answerBody, answer: true };
              writeMeta(ctx, { ...withoutField(withoutField(row ?? blankMeta(tbl, id), 'sent'), 'pulled'), base: sentBody, incoming });
              out.held.push(reference(ctx, tbl, id, local));
            } else {
              writeRecord(ctx, tbl, answerBody);
              setBase(answerBody);
              out.applied.push(reference(ctx, tbl, id, answerBody));
            }
          } else {
            setBase(sentBody);
          }
        }
        return out;
      });
      if (wrote) changed();
      return result;
    },
    // One page of the store's changes (SYNC-06, SYNC-08), decided per record by decidePulled, in seq order, in one
    // transaction over the record stores, syncMeta, kept, syncNotes and syncState; never through importAll (D-15). A
    // record that fails this device's checks (recordProblems, the reference gates, the Sheet code rules) is set aside
    // with a note and the rest of the page applies. The cursor is set to the page's in the same transaction, except
    // with moveCursor false, which an only=kept page needs: its cursor is a kept row's seq and may lie past records
    // this device has not pulled yet (K14). A kept item lands once, as new to this device, with keptAt from this
    // device's clock; a kept row met again only takes the store's clearedAt. Resolves { applied, held, kept, setAside },
    // each a list of { tbl, id, recipeId }: openPens may be a function (this call, applySent, applyHeld and retrySetAside
    // read it at each record's decision, A25); held names guard holds only (a hold for the device's own waiting change or
    // for a version a waiting batch or next version names writes its incoming all the same and is in no list), and a kept entry also
    // carries keptId, why and clearedAt.
    async applyPulled(page, { openPens, moveCursor = true } = {}) {
      const db = await dbPromise;
      const { result, wrote } = await inTransaction(db, SYNC_STORES, async (tx, queued) => {
        const ctx = await readSyncContext(tx, queued, openPens);
        const now = Date.now();
        const bySeq = [...page.items].sort((a, b) => a.seq - b.seq);
        const items = bySeq.filter((item) => item.kind !== 'kept').map(pulledItem);
        const out = landItems(ctx, items, { source: 'pull', now });
        out.kept = [];
        for (const item of bySeq.filter((entry) => entry.kind === 'kept')) {
          if (!isString(item.keptId)) continue;
          const existing = ctx.kept.get(item.keptId);
          if (existing) {
            if (item.clearedAt && existing.clearedAt !== item.clearedAt) {
              writeKept(ctx, { ...withoutField(existing, 'clearPending'), clearedAt: item.clearedAt });
            }
            continue;
          }
          const body = parseBody(item.body).value;
          writeKept(ctx, {
            keptId: item.keptId,
            tbl: item.tbl,
            id: item.id,
            why: item.why,
            seq: item.seq,
            body,
            clearedAt: item.clearedAt ?? null,
            keptAt: now,
          });
          out.kept.push({ ...reference(ctx, item.tbl, item.id, body), keptId: item.keptId, why: item.why, clearedAt: item.clearedAt ?? null });
        }
        if (moveCursor && Number.isSafeInteger(page.cursor)) {
          const state = await tx.objectStore('syncState').get('device');
          if (state && state.cursor !== page.cursor) queued.push(tx.objectStore('syncState').put({ ...state, cursor: page.cursor }));
        }
        return out;
      });
      if (wrote) changed();
      return result;
    },
    // D-08: each set-aside note's incoming is checked again and, for each that now passes, goes through the full
    // decidePulled (guard, waiting change, waiting batch or next version, sent) and its answer is acted on; the note goes in every
    // case but a record that still fails. Clear on an entry hides it only; the record is still tried here.
    async retrySetAside({ openPens } = {}) {
      const db = await dbPromise;
      const { result, wrote } = await inTransaction(db, SYNC_STORES, async (tx, queued) => {
        const ctx = await readSyncContext(tx, queued, openPens);
        const items = [...ctx.notes.values()]
          .filter((note) => note.kind === 'setAside' && isObject(note.incoming))
          .map((note) => ({ tbl: note.tbl, id: note.id, rev: note.incoming.rev, seq: note.incoming.seq, body: note.incoming.body, parseFailed: false }))
          .sort(byTable);
        const out = landItems(ctx, items, { source: 'retry', now: Date.now() });
        return { applied: out.applied, held: out.held };
      });
      if (wrote) changed();
      return result;
    },
    // The records a kept draft or an open pen holds back, for the bar and This device (quick 261218-t4l, sketch 021
    // decisions 19 to 22): a row holds when its incoming is decided as a guard hold by the writer's own rule and its body
    // is not what the device shows; a hold for the device's own waiting change, batch or next version is in no list. Each entry
    // names the record as a To look at entry does and what holds it (a kept draft, else a pen); entries run by the held
    // change's seq, an edit's version and recipe together at the earlier of their seqs, the version first.
    async heldBehindDrafts({ openPens } = {}) {
      const db = await dbPromise;
      // Most of the time nothing is held: one small read of the bases' rows says so, and no other store is touched.
      const probe = db.transaction('syncMeta', 'readonly');
      const [metaRows] = await Promise.all([probe.objectStore('syncMeta').getAll(), probe.done]);
      if (!metaRows.some((row) => isObject(row.incoming))) return [];
      const tx = db.transaction(['recipes', 'versions', 'batches', 'syncMeta', 'drafts', 'syncNotes', 'kept', 'scales', 'problems', 'styles'], 'readonly');
      const ctx = await readSyncContext(tx, [], openPens);
      await tx.done;
      const holderOf = (key) => {
        for (const [draft, keys] of ctx.draftGuards) {
          if (!keys.includes(key)) continue;
          const amendingBatchId = draft.kind === 'amend' && isString(draft.amendingBatchId) ? draft.amendingBatchId : null;
          return { kind: draft.kind, versionId: draft.versionId, amendingBatchId };
        }
        return { kind: 'pen', versionId: null, amendingBatchId: null };
      };
      const rows = [];
      for (const row of ctx.meta.values()) {
        if (!isObject(row.incoming) || !SYNC_TABLES.includes(row.tbl)) continue;
        const item = { tbl: row.tbl, id: row.id, rev: row.incoming.rev, seq: row.incoming.seq, body: row.incoming.body, answer: row.incoming.answer === true };
        if (decideItem(ctx, item, []).heldFor !== 'guard') continue;
        if (sameRecord(item.body, ctx.records[row.tbl].get(row.id))) continue;
        const key = metaKey(row.tbl, row.id);
        const holder = holderOf(key);
        rows.push({ key, tbl: row.tbl, id: row.id, holder, seq: row.incoming.seq, ...entryFacts(ctx.records, row.tbl, row.id) });
      }
      // One edit draft holds a version and its recipe: they stand together, at the earlier seq of the two.
      const isEdit = (row) => row.holder.kind === 'edit';
      const place = (row) => (isEdit(row) ? Math.min(...rows.filter((other) => isEdit(other) && other.holder.versionId === row.holder.versionId).map((other) => other.seq)) : row.seq);
      const order = (row) => [place(row), isEdit(row) && row.tbl === 'recipes' ? 1 : 0, row.seq];
      return rows
        .sort((a, b) => {
          const [left, right] = [order(a), order(b)];
          return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
        })
        .map(({ seq: _seq, ...entry }) => entry);
    },
    // A held incoming is decided again with every input applyPulled gives decidePulled, and answer true for a store
    // answer applySent held: apply writes the record and base and clears incoming, adopt writes the base and clears
    // incoming, skip (the store has moved past it, a restore included) clears incoming, hold leaves it held. So a held
    // version edit never lands under a batch or next version still waiting to be sent, and a restore is never undone (K29).
    async applyHeld({ openPens } = {}) {
      const db = await dbPromise;
      const { result, wrote } = await inTransaction(db, SYNC_STORES, async (tx, queued) => {
        const ctx = await readSyncContext(tx, queued, openPens);
        const items = [...ctx.meta.values()]
          .filter((row) => isObject(row.incoming))
          .map(heldItem)
          .sort(byTable);
        const out = landItems(ctx, items, { source: 'held', now: Date.now() });
        return { applied: out.applied };
      });
      if (wrote) changed();
      return result;
    },
    // The To look at entries, newest first as the board lists them (a kept row by its keptAt, a note by its createdAt,
    // both from this device's clock; two kept rows with one time put the higher seq first): uncleared kept rows
    // without clearPending and uncleared notes, each with what entryWords (plan 17-02) needs: kind (clash, late,
    // unsent, setAside), tbl, id, lock (batch or child, for a late edit), recipeName, versionLabel, ordinal (null when
    // the version cannot be counted here), churnDate, and route ({ recipeId, versionId, batchId }). A set-aside record,
    // and a kept copy whose record is not on this device, are named from the body kept of them and have a null route.
    // `source` and `key` name the row for clearEntry (K47, K13, C38).
    async lookAtEntries() {
      const db = await dbPromise;
      const tx = db.transaction(['recipes', 'versions', 'batches', 'kept', 'syncNotes'], 'readonly');
      const [recipes, versions, batches, kept, notes] = await Promise.all([
        tx.objectStore('recipes').getAll(),
        tx.objectStore('versions').getAll(),
        tx.objectStore('batches').getAll(),
        tx.objectStore('kept').getAll(),
        tx.objectStore('syncNotes').getAll(),
        tx.done,
      ]);
      const records = {
        recipes: new Map(recipes.map((record) => [record.id, record])),
        versions: new Map(versions.map((record) => [record.id, record])),
        batches: new Map(batches.map((record) => [record.id, record])),
      };
      const entries = [];
      for (const row of kept) {
        if (row.clearedAt || row.clearPending) continue;
        const late = row.why === 'late-batch' || row.why === 'late-child';
        entries.push({
          source: 'kept',
          key: row.keptId,
          kind: late ? 'late' : 'clash',
          lock: late ? (row.why === 'late-child' ? 'child' : 'batch') : null,
          tbl: row.tbl,
          id: row.id,
          at: row.keptAt ?? 0,
          seq: row.seq ?? 0,
          ...(records[row.tbl]?.has(row.id) ? entryFacts(records, row.tbl, row.id) : setAsideFacts(records, row.tbl, row.body)),
        });
      }
      for (const note of notes) {
        if (note.cleared) continue;
        const facts =
          note.kind === 'setAside' ? setAsideFacts(records, note.tbl, note.incoming?.body) : entryFacts(records, note.tbl, note.id);
        entries.push({
          source: 'note',
          key: note.key,
          kind: note.kind,
          lock: null,
          tbl: note.tbl,
          id: note.id,
          at: note.createdAt ?? 0,
          seq: 0,
          ...facts,
        });
      }
      return entries.sort((a, b) => b.at - a.at || b.seq - a.seq).map(({ seq: _seq, ...entry }) => entry);
    },
    // Clear (D-07, D-08): a kept row gets clearPending, which the next run sends as a clear; a note gets cleared, on
    // this device only. Nothing is deleted. A pending clear is not counted as waiting, and the entry leaves the list at
    // once (Open Question 2). `entry` is one lookAtEntries answered.
    async clearEntry(entry) {
      const db = await dbPromise;
      const store = entry.source === 'kept' ? 'kept' : 'syncNotes';
      const { wrote } = await inTransaction(db, [store], async (tx, queued) => {
        const row = await tx.objectStore(store).get(entry.key);
        if (!row) return;
        if (entry.source === 'kept') {
          if (!row.clearedAt) queued.push(tx.objectStore(store).put({ ...row, clearPending: true }));
        } else {
          queued.push(tx.objectStore(store).put({ ...row, cleared: true }));
        }
      });
      if (wrote) savedHere([]);
    },
    // The kept ids whose Clear waits to be sent (D-07).
    async pendingClears() {
      const db = await dbPromise;
      const kept = await db.getAll('kept');
      return kept.filter((row) => row.clearPending && !row.clearedAt).map((row) => row.keptId);
    },
    // The change signal in the shape React's useSyncExternalStore takes: the
    // subscription returns its own unsubscribe, and the revision is the
    // snapshot.
    subscribeStoreChange(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    // Told when a draft is written or deleted, in this tab or another (261225-041).
    subscribeDraftChange(listener) {
      draftListeners.add(listener);
      return () => {
        draftListeners.delete(listener);
      };
    },
    storeChangeRevision() {
      return revision;
    },
  };
}

// One instance for the whole app (main.jsx seeds it, the routed components
// read through it) — created once, at module load.
export const repository = createRepository();
