// A protocol-true fake of the central store's /api, for node and jsdom tests (Phase 16). It answers as
// tests/api-contract.js writes, in the same order the Worker checks (plan 16-07): sign-in, then the data
// version header, then the method, then the central data version, then the route. It is a function of
// the shape fetch has, so a client is built with createClient({ transport: fakeCentral(...) }) and no
// test makes a real network call.
//
// Records are { tbl, id, body } with body a JSON string. They get seq by position from 1 and rev 1
// (review round 2 A53), as the Worker numbers the seed. seedRecords() builds the seed in the same order
// and form as app/worker/seed.generated.js (recipes, then versions, then batches, each in seedRecipeGroups
// order); plan 16-18 adds the test that the two are equal.
//
// Phase 17 (plan 17-07): it also answers GET and POST /api/changes as the Worker does. It keeps one seq
// counter across records and kept copies, so a record written again moves to its new seq for /api/changes,
// /api/state and /api/copy alike. A POST decides every change with decideChange and sendOrder from
// src/domain/merge.js (never a rule of its own), computing the links decideChange takes from its own
// rows as worker/changes.js does, applies clears, and logs opKeys so a repeat answers the stored result.
// Where plan 17-05's Worker settled a point the plan left open, the fake follows the built Worker: a
// duplicate opKey inside one send, a bad baseRev or base text, madeFrom.body as text or an object, kept ids
// k-<opKey>-<n>, a clear answered true only when it cleared a row. One fake serves any number of clients.
//
// Switches (all optional):
//   dataVersion          the number the Worker holds (default DATA_VERSION)
//   centralDataVersion   the number central_meta holds (default dataVersion); unlike it, answers 503
//   signedIn             false answers 403 signin missing
//   database             'throws' answers 500 failed
//   offline              true: every request throws a TypeError, as a lost connection does
//   offlineFromPage      N: the Nth /api/copy request and every request after it throws
//   redirect             true: every request answers an opaque redirect (a sign-in that ran out)
//   redirectFromPage     N: the Nth /api/copy request and every request after it
//   nonJson              true: every 200 is an HTML body
//   failOnPage           N: the Nth /api/copy request answers 500 failed
//   stall                true: every request waits until its signal aborts
//   stallOnPage          N: the Nth /api/copy request waits until its signal aborts
//   tamper               (page, { n, after, limit }) => page, edits a copy page's body object before it
//                        is sent (for the whole-copy and paging tests)
// `requests` on the returned function lists every request made: { path, n } with n the /api/copy count.
import { seedRecipeGroups } from '../src/data/seed-recipes.js';
import { DATA_VERSION } from '../src/domain/dataVersion.js';
import { sameRecord } from '../src/domain/canonical.js';
import { decideChange, sendOrder } from '../src/domain/merge.js';

export function seedRecords() {
  const records = [];
  for (const [tbl, pick] of [
    ['recipes', (group) => [group.recipe]],
    ['versions', (group) => group.versions],
    ['batches', (group) => group.batches],
  ]) {
    for (const group of seedRecipeGroups) {
      for (const record of pick(group)) records.push({ tbl, id: record.id, body: JSON.stringify(record) });
    }
  }
  return records;
}

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };

function answer(status, body, extra = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });
}

// What a browser hands back for a redirect it was told not to follow.
function opaqueRedirect() {
  return { type: 'opaqueredirect', status: 0, ok: false, headers: new Headers() };
}

function stalled(signal) {
  return new Promise((resolve, reject) => {
    const abort = () => reject(new DOMException('The operation was aborted.', 'AbortError'));
    if (signal?.aborted) abort();
    else signal?.addEventListener('abort', abort, { once: true });
  });
}

// ---- /api/changes ----

const ROUTE_METHODS = { '/api/state': ['GET'], '/api/copy': ['GET'], '/api/changes': ['GET', 'POST'] };
const MAX_REQUEST_BYTES = 1048576;
const MAX_CHANGES = 50;
const MAX_CLEARS = 100;
const MAX_OP_KEY = 128;
const BODY_TABLES = ['recipes', 'versions', 'batches'];

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string';

function parseText(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// One sent change made ready to decide, as the Worker's prepareChange does.
function prepare(raw, seenKeys) {
  const item = isObject(raw) ? raw : {};
  const opKey = isText(item.opKey) ? item.opKey : null;
  const entry = { opKey, tbl: item.tbl, id: item.id };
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
    size: bodyText === null ? 0 : new TextEncoder().encode(bodyText).length,
    madeFrom,
  };
}

const addTo = (map, key, value) => {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(value);
};

const keptWhy = (keep) => (keep.why === 'clash' ? 'clash' : keep.lock === 'child' ? 'late-child' : 'late-batch');

// body goes in the answer whenever the body the store holds after the change differs from the one sent.
function answerBody(entry) {
  const { change, decision } = entry;
  if (!decision || decision.body === null || decision.body === undefined || decision.body === change.body) return null;
  if (isObject(change.body) && sameRecord(decision.body, change.body)) return null;
  return entry.text ?? JSON.stringify(decision.body);
}

export function fakeCentral({
  records = seedRecords(),
  dataVersion = DATA_VERSION,
  centralDataVersion = dataVersion,
  signedIn = true,
  database = 'works',
  offline = false,
  offlineFromPage = Infinity,
  redirect = false,
  redirectFromPage = Infinity,
  nonJson = false,
  failOnPage = Infinity,
  stall = false,
  stallOnPage = Infinity,
  tamper = (page) => page,
} = {}) {
  const stored = records.map((record, index) => ({
    tbl: record.tbl,
    id: record.id,
    rev: 1,
    seq: index + 1,
    body: typeof record.body === 'string' ? record.body : JSON.stringify(record.body),
  }));
  // One seq counter across records and kept copies; a record written again takes the next seq.
  let seq = stored.length;
  const kept = [];
  const ops = new Map();
  let copyRequests = 0;

  const bySeq = (list) => [...list].sort((a, b) => a.seq - b.seq);

  // The rows of the store as decideChange's links want them (the same lookups worker/changes.js makes).
  function buildView() {
    const view = {
      records: new Map(),
      batchesOf: new Map(),
      childrenOf: new Map(),
      codes: new Map(),
      recipesWithVersions: new Set(),
      lateCopies: new Map(),
    };
    for (const row of stored) {
      const body = parseText(row.body);
      view.records.set(`${row.tbl}:${row.id}`, { rev: row.rev, seq: row.seq, body });
      if (row.tbl === 'batches') addTo(view.batchesOf, body.versionId, row.id);
      if (row.tbl === 'versions') {
        if (body.parentVersionId !== null && body.parentVersionId !== undefined) addTo(view.childrenOf, body.parentVersionId, row.id);
        view.codes.set(body.sheetCode, row.id);
        view.recipesWithVersions.add(body.recipeId);
      }
    }
    for (const copy of kept) {
      if (copy.tbl !== 'versions' || copy.clearedAt !== null || !['late-batch', 'late-child'].includes(copy.why)) continue;
      if (!view.lateCopies.has(copy.id)) view.lateCopies.set(copy.id, []);
      view.lateCopies.get(copy.id).push(parseText(copy.body));
    }
    return view;
  }

  const lockOf = (view, versionId, exceptId = null) => {
    for (const id of view.batchesOf.get(versionId) ?? []) if (id !== exceptId) return 'batch';
    return (view.childrenOf.get(versionId)?.size ?? 0) > 0 ? 'child' : null;
  };

  function linksFor(change, view) {
    const body = isObject(change.body) ? change.body : {};
    const madeFrom = (versionId) => {
      const version = view.records.get(`versions:${versionId}`);
      return {
        version: version ? { rev: version.rev, body: version.body } : null,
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

  // Decide every live change of the send, in sendOrder, against a view that earlier changes of the send move
  // forward. Pure: nothing is stored here. Answers an entry per change, in the order sent.
  function decideAll(prepared) {
    const view = buildView();
    const entries = prepared.map((change) => ({ change }));
    const live = [];
    for (const entry of entries) {
      const { change } = entry;
      if (change.refused) {
        entry.outcome = 'refused';
        entry.reason = change.refused;
        continue;
      }
      const logged = ops.get(change.opKey);
      if (logged) {
        // A repeat is honoured only for the record it was logged for, and answered from the log.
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
    const decidedInOrder = [];

    for (const change of sendOrder(live.map((entry) => entry.change))) {
      const entry = byChange.get(change);
      decidedInOrder.push(entry);
      const key = `${change.tbl}:${change.id}`;
      const current = view.records.get(key) ?? null;
      const decision = decideChange({ change, current: current ? { rev: current.rev, seq: current.seq, body: current.body } : null, links: linksFor(change, view) });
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
        entry.write = { create: !current };
        entry.text = decision.body === change.body ? change.bodyText : JSON.stringify(decision.body);
        view.records.set(key, { rev: current ? current.rev + 1 : 1, seq: null, body: decision.body });
        if (change.tbl === 'versions' && !current) {
          view.codes.set(change.body.sheetCode, change.id);
          if (isText(change.body.parentVersionId)) addTo(view.childrenOf, change.body.parentVersionId, change.id);
        }
        if (change.tbl === 'batches') addTo(view.batchesOf, change.body.versionId, change.id);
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

    // A new recipe whose every version in this send was refused, and of which the store holds no version, is
    // refused too, so the store never holds a recipe with no version.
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
    return { entries, decidedInOrder };
  }

  const nextSeq = () => {
    seq += 1;
    return seq;
  };

  function writeRecord(tbl, id, text) {
    const row = stored.find((one) => one.tbl === tbl && one.id === id);
    if (row) {
      row.rev += 1;
      row.seq = nextSeq();
      row.body = text;
      return row;
    }
    const made = { tbl, id, rev: 1, seq: nextSeq(), body: text };
    stored.push(made);
    return made;
  }

  // Store what was decided, in the order it was decided, as the Worker's write batch does: a restore, then
  // the record, then the op row, then each kept copy, each written thing on a seq of its own.
  function storeDecided(decidedInOrder, now) {
    for (const entry of decidedInOrder) {
      if (entry.outcome === 'refused') continue;
      const { change, decision } = entry;
      let landed;
      if (entry.write) {
        if (decision.restore) writeRecord('versions', decision.restore.id, JSON.stringify(decision.restore.body));
        landed = writeRecord(change.tbl, change.id, entry.text);
      } else {
        landed = stored.find((one) => one.tbl === change.tbl && one.id === change.id);
      }
      ops.set(change.opKey, {
        tbl: change.tbl,
        id: change.id,
        outcome: entry.outcome,
        rev: landed.rev,
        seq: landed.seq,
        body: entry.answerBody ?? null,
        keptIds: entry.keeps.map((keep) => keep.keptId),
      });
      for (const keep of entry.keeps) {
        kept.push({ keptId: keep.keptId, tbl: keep.tbl, id: keep.id, why: keep.why, body: keep.text, seq: nextSeq(), keptAt: now, clearedAt: null });
      }
    }
  }

  function resultOf(entry) {
    const { change } = entry;
    const result = { opKey: change.opKey, outcome: entry.outcome };
    if (entry.repeat) {
      const logged = entry.repeat;
      result.outcome = logged.outcome;
      result.rev = logged.rev;
      result.seq = logged.seq;
      if (logged.body !== null) result.body = logged.body;
      if (logged.keptIds.length > 0) result.keptIds = logged.keptIds;
      return result;
    }
    if (entry.outcome === 'refused') {
      result.reason = entry.reason;
      const body = answerBody(entry);
      if (body !== null) result.body = body;
      return result;
    }
    const logged = ops.get(change.opKey);
    result.rev = logged.rev;
    result.seq = logged.seq;
    if (logged.body !== null) result.body = logged.body;
    if (entry.keeps.length > 0) result.keptIds = entry.keeps.map((keep) => keep.keptId);
    return result;
  }

  // One send, as the Worker answers it: decide every change, store it, then the clears (each on a seq of its
  // own, and only for a kept copy not yet cleared).
  function applySend(sent) {
    const now = new Date().toISOString();
    const seen = new Set();
    const prepared = sent.changes.map((raw) => prepare(raw, seen));
    const { entries, decidedInOrder } = decideAll(prepared);
    for (const entry of entries) entry.answerBody = entry.repeat || entry.outcome === 'refused' ? null : answerBody(entry);
    storeDecided(decidedInOrder, now);
    const results = entries.map(resultOf);
    const askedBefore = new Set();
    const clears = sent.clears.map((keptId) => {
      const first = !askedBefore.has(keptId);
      askedBefore.add(keptId);
      const row = first ? kept.find((one) => one.keptId === keptId && one.clearedAt === null) : undefined;
      if (row) {
        row.seq = nextSeq();
        row.clearedAt = now;
      }
      return { keptId, cleared: row !== undefined };
    });
    return { results, clears };
  }

  // The pull: records and kept copies in one seq order (plan 17-03).
  function pullPage({ after, limit, only }) {
    const items = [];
    if (only !== 'kept') items.push(...stored.map((row) => ({ kind: 'record', tbl: row.tbl, id: row.id, rev: row.rev, seq: row.seq, body: row.body })));
    items.push(
      ...kept.map((row) => ({ kind: 'kept', keptId: row.keptId, tbl: row.tbl, id: row.id, why: row.why, seq: row.seq, body: row.body, clearedAt: row.clearedAt })),
    );
    const rest = bySeq(items.filter((item) => item.seq > after));
    const page = rest.slice(0, limit);
    return { items: page, cursor: page.length > 0 ? page[page.length - 1].seq : after, next: rest.length > page.length };
  }

  async function central(path, init = {}) {
    const url = new URL(path, 'https://sprinkl.es');
    const isCopy = url.pathname === '/api/copy';
    const n = isCopy ? (copyRequests += 1) : copyRequests;
    central.requests.push({ path, n });

    if (offline || n >= offlineFromPage) throw new TypeError('Failed to fetch');
    if (stall || n >= stallOnPage) return stalled(init.signal);
    if (redirect || n >= redirectFromPage) return opaqueRedirect();

    if (!signedIn) return answer(403, { error: 'signin', reason: 'missing' });
    const header = new Headers(init.headers).get('X-Sprinkles-Data-Version');
    if (header === null || !/^[1-9][0-9]*$/.test(header)) return answer(400, { error: 'dataversion' });
    if (Number(header) !== dataVersion) return answer(426, { error: 'update', dataVersion });
    const method = init.method ?? 'GET';
    const allowed = ROUTE_METHODS[url.pathname] ?? ['GET'];
    if (!allowed.includes(method)) return answer(405, { error: 'method' }, { Allow: allowed.join(', ') });
    // A POST's own shape is judged before the central data version, as the Worker does: type, size, JSON.
    let sent;
    if (method === 'POST') {
      if (!/^application\/json\s*(;|$)/i.test(new Headers(init.headers).get('Content-Type') ?? '')) return answer(415, { error: 'type' });
      const text = typeof init.body === 'string' ? init.body : '';
      if (new TextEncoder().encode(text).length > MAX_REQUEST_BYTES) return answer(413, { error: 'toolarge' });
      const parsed = parseText(text);
      const shaped =
        isObject(parsed) &&
        Array.isArray(parsed.changes) &&
        parsed.changes.length <= MAX_CHANGES &&
        Array.isArray(parsed.clears) &&
        parsed.clears.length <= MAX_CLEARS &&
        parsed.clears.every(isText);
      if (!shaped) return answer(400, { error: 'body' });
      sent = parsed;
    }
    if (centralDataVersion !== dataVersion) return answer(503, { error: 'updating' });
    if (database === 'throws') return answer(500, { error: 'failed' });
    if (nonJson) return new Response('<html><body>Sign in</body></html>', { status: 200, headers: { 'Content-Type': 'text/html' } });

    if (url.pathname === '/api/state') {
      return answer(200, { dataVersion, seq, total: stored.length });
    }
    if (url.pathname === '/api/changes') {
      if (method === 'POST') return answer(200, { dataVersion, ...applySend(sent) });
      const afterText = url.searchParams.get('after') ?? '0';
      const limitText = url.searchParams.get('limit') ?? '25';
      const only = url.searchParams.get('only');
      if (!/^[0-9]+$/.test(afterText) || !/^[1-9][0-9]*$/.test(limitText) || (only !== null && only !== 'kept')) return answer(400, { error: 'paging' });
      return answer(200, { dataVersion, ...pullPage({ after: Number(afterText), limit: Math.min(Number(limitText), 100), only }) });
    }
    if (isCopy) {
      if (n === failOnPage) return answer(500, { error: 'failed' });
      const afterText = url.searchParams.get('after') ?? '0';
      const limitText = url.searchParams.get('limit') ?? '100';
      const after = Number(afterText);
      const limit = Number(limitText);
      if (!/^[0-9]+$/.test(afterText) || !/^[1-9][0-9]*$/.test(limitText)) return answer(400, { error: 'paging' });
      const rest = bySeq(stored.filter((record) => record.seq > after));
      const records_ = rest.slice(0, Math.min(limit, 200));
      const page = {
        dataVersion,
        total: stored.length,
        records: records_,
        cursor: records_.length > 0 ? records_[records_.length - 1].seq : after,
        next: rest.length > records_.length,
      };
      return answer(200, tamper(page, { n, after, limit }));
    }
    return answer(404, { error: 'notfound' });
  }

  central.requests = [];
  return central;
}
