// The one written contract of the /api wire protocol (Phase 16). Plain data, no import, no record. It
// is written from plans 16-07 and 16-08 and 16-RECORD.md. The fake central store the device tests use
// (tests/fake-central.js) is tested against it in src/central/client.test.js; the Worker is tested
// against it in worker/contract.workers.test.js (plan 16-08). Where the two disagree with it, the
// side that departs from the contract is the one fixed; a case that contradicts a plan is reported,
// not edited here by whoever notices it.
//
// A case holds:
//   request   method, path (with its query), signedIn (a verified sign-in rides the request), and
//             dataVersion: the X-Sprinkles-Data-Version header sent, one of
//               'current'  the data version the Worker holds
//               'ahead'    one more than the Worker holds
//               '0'        the string 0 (not a positive integer)
//               'missing'  no header at all
//   given     what the server is in when it is asked: centralDataVersion 'differs' (central_meta
//             holds a number unlike the Worker's, so the Worker answers 503), database 'throws' (a
//             D1 call throws). Absent keys mean the ordinary state.
//   status    the HTTP status
//   error     the error word in the body, or null for a 200 and for the 404, which the plans give
//             no word for (it is answered with a status and no word the contract holds)
//   headers   the headers named, each with its exact value; every answer also carries Cache-Control
//             no-store (here once in COMMON_HEADERS and spread into each case)
//   bodyKeys  the body's own keys, sorted; null where the plans name none (the 404)
//   recordKeys  for a copy page: the keys of each record, sorted
//   extra     values the body must hold besides the error word: a 403's reason, and for a 426 the
//             word 'central', meaning the body's dataVersion is the number the central store holds
//
// Plan 17-07 adds, for /api/changes:
//   request.body         what a POST sends: a string is sent as it is (so 'nope' is not stringified twice),
//                        any other value as JSON text
//   request.contentType  the Content-Type a POST sends (default application/json when it has a body)
//   itemKeys             for a pull page: the keys of each item, sorted (the items are all records)
//   outcomes             for a send: the outcome word of each result, in the order sent
//   resultKeys           for a send: the keys of each result, sorted
//   results, clears      for a send: the answer's results and clears, compared whole
// and API_SEQUENCES below: cases that need the store to hold what an earlier request left, each a list of
// steps run in order against one fresh maker (the Worker) or one fresh fake. A step holds
//   request   as above, for a POST with a body { changes, clears }
//   status    the HTTP status
//   results   for a send, one { outcome, keptIds, body?, reason? } per change sent, in order: keptIds the
//             number of kept ids the result holds, body (an object) compared with the result's body parsed,
//             and left out of the comparison when absent here
//   clears    for a send, the answer's clears, compared whole
//   items     for a pull, partial objects { kind, tbl, id, why?, body? } each of which some returned item
//             must match (body an object, compared with the item's body parsed)
//   count     for a pull, the exact number of items returned
// A Sequence is where the fake's links, op log and kept rows are held to the Worker's outcomes (K39).
//
// The header and error word names are in 16-RECORD.md "Data version protocol". SIGNIN_REASONS is the
// set of words a 403's reason may take (plan 16-07).

const COMMON_HEADERS = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' };

export const SIGNIN_REASONS = ['missing', 'config', 'keys', 'signature', 'issuer', 'audience', 'expired', 'claims', 'email'];

// Bodies as small as the merge rule needs, and one sent change as the device sends it: body and base as JSON
// text. The file stays import-free, so these are written here.
const recipe = (id) => ({ id, name: `Recipe ${id}` });
const version = (id, recipeId, sheetCode, extra = {}) => ({
  id,
  recipeId,
  sheetCode,
  parentVersionId: null,
  parentVersionLabel: null,
  createdAt: '2026-12-01',
  notes: 'first',
  ...extra,
});
const batch = (id, versionId) => ({
  id,
  versionId,
  recordedAt: '2026-12-02',
  snapshot: { s: 1 },
  schemaVersion: 1,
  churn: { minutes: 20 },
  tasting: { note: 'fine' },
  changed: '2026-12-02',
});
const change = (opKey, tbl, body, { baseRev = 0, base = null, madeFrom } = {}) => ({
  opKey,
  tbl,
  id: body.id,
  baseRev,
  base: base === null ? null : JSON.stringify(base),
  body: JSON.stringify(body),
  ...(madeFrom ? { madeFrom: { versionId: madeFrom.versionId, body: JSON.stringify(madeFrom.body) } } : {}),
});

export const API_CONTRACT = {
  state: {
    request: { method: 'GET', path: '/api/state', signedIn: true, dataVersion: 'current' },
    given: {},
    status: 200,
    error: null,
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['dataVersion', 'seq', 'total'],
  },
  copyFirstPage: {
    request: { method: 'GET', path: '/api/copy?after=0&limit=10', signedIn: true, dataVersion: 'current' },
    given: {},
    status: 200,
    error: null,
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['cursor', 'dataVersion', 'next', 'records', 'total'],
    recordKeys: ['body', 'id', 'rev', 'seq', 'tbl'],
  },
  copyLaterPage: {
    request: { method: 'GET', path: '/api/copy?after=10&limit=10', signedIn: true, dataVersion: 'current' },
    given: {},
    status: 200,
    error: null,
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['cursor', 'dataVersion', 'next', 'records', 'total'],
    recordKeys: ['body', 'id', 'rev', 'seq', 'tbl'],
  },
  noSignin: {
    request: { method: 'GET', path: '/api/state', signedIn: false, dataVersion: 'current' },
    given: {},
    status: 403,
    error: 'signin',
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['error', 'reason'],
    extra: { reason: 'missing' },
  },
  noSigninWhateverTheRest: {
    request: { method: 'POST', path: '/api/nothing', signedIn: false, dataVersion: 'missing' },
    given: {},
    status: 403,
    error: 'signin',
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['error', 'reason'],
    extra: { reason: 'missing' },
  },
  dataVersionMissing: {
    request: { method: 'GET', path: '/api/state', signedIn: true, dataVersion: 'missing' },
    given: {},
    status: 400,
    error: 'dataversion',
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['error'],
  },
  dataVersionNotPositive: {
    request: { method: 'GET', path: '/api/state', signedIn: true, dataVersion: '0' },
    given: {},
    status: 400,
    error: 'dataversion',
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['error'],
  },
  tooOld: {
    request: { method: 'GET', path: '/api/copy?after=0&limit=10', signedIn: true, dataVersion: 'ahead' },
    given: {},
    status: 426,
    error: 'update',
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['dataVersion', 'error'],
    extra: { dataVersion: 'central' },
  },
  wrongMethod: {
    request: { method: 'POST', path: '/api/state', signedIn: true, dataVersion: 'current' },
    given: {},
    status: 405,
    error: null,
    headers: { ...COMMON_HEADERS, Allow: 'GET' },
    bodyKeys: null,
  },
  updating: {
    request: { method: 'GET', path: '/api/state', signedIn: true, dataVersion: 'current' },
    given: { centralDataVersion: 'differs' },
    status: 503,
    error: 'updating',
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['error'],
  },
  unknownRoute: {
    request: { method: 'GET', path: '/api/nothing', signedIn: true, dataVersion: 'current' },
    given: {},
    status: 404,
    error: null,
    headers: { ...COMMON_HEADERS },
    bodyKeys: null,
  },
  pagingRefused: {
    request: { method: 'GET', path: '/api/copy?after=0&limit=0', signedIn: true, dataVersion: 'current' },
    given: {},
    status: 400,
    error: 'paging',
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['error'],
  },
  failed: {
    request: { method: 'GET', path: '/api/state', signedIn: true, dataVersion: 'current' },
    given: { database: 'throws' },
    status: 500,
    error: 'failed',
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['error'],
  },
  // ---- /api/changes (phase 17) ----
  changesFirstPage: {
    request: { method: 'GET', path: '/api/changes?after=0&limit=25', signedIn: true, dataVersion: 'current' },
    given: {},
    status: 200,
    error: null,
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['cursor', 'dataVersion', 'items', 'next'],
    itemKeys: ['body', 'id', 'kind', 'rev', 'seq', 'tbl'],
  },
  changesLaterPage: {
    request: { method: 'GET', path: '/api/changes?after=25&limit=25', signedIn: true, dataVersion: 'current' },
    given: {},
    status: 200,
    error: null,
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['cursor', 'dataVersion', 'items', 'next'],
    itemKeys: ['body', 'id', 'kind', 'rev', 'seq', 'tbl'],
  },
  changesBadPaging: {
    request: { method: 'GET', path: '/api/changes?after=-1&limit=25', signedIn: true, dataVersion: 'current' },
    given: {},
    status: 400,
    error: 'paging',
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['error'],
  },
  changesWrongMethod: {
    request: { method: 'PUT', path: '/api/changes', signedIn: true, dataVersion: 'current' },
    given: {},
    status: 405,
    error: null,
    headers: { ...COMMON_HEADERS, Allow: 'GET, POST' },
    bodyKeys: null,
  },
  changesEmptySend: {
    request: { method: 'POST', path: '/api/changes', signedIn: true, dataVersion: 'current', body: { changes: [], clears: [] } },
    given: {},
    status: 200,
    error: null,
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['clears', 'dataVersion', 'results'],
    results: [],
    clears: [],
  },
  changesOneCreate: {
    request: {
      method: 'POST',
      path: '/api/changes',
      signedIn: true,
      dataVersion: 'current',
      body: { changes: [change('op-create-1', 'recipes', recipe('r-contract-create'))], clears: [] },
    },
    given: {},
    status: 200,
    error: null,
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['clears', 'dataVersion', 'results'],
    outcomes: ['applied'],
    resultKeys: ['opKey', 'outcome', 'rev', 'seq'],
    clears: [],
  },
  changesWrongType: {
    request: {
      method: 'POST',
      path: '/api/changes',
      signedIn: true,
      dataVersion: 'current',
      contentType: 'text/plain',
      body: { changes: [], clears: [] },
    },
    given: {},
    status: 415,
    error: 'type',
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['error'],
  },
  changesNotJson: {
    request: { method: 'POST', path: '/api/changes', signedIn: true, dataVersion: 'current', body: 'nope' },
    given: {},
    status: 400,
    error: 'body',
    headers: { ...COMMON_HEADERS },
    bodyKeys: ['error'],
  },
};

// ---- sequence cases (K39): what an earlier request left decides the answer to a later one ----

const post = (changes, clears = []) => ({ method: 'POST', path: '/api/changes', signedIn: true, dataVersion: 'current', body: { changes, clears } });
const pull = (query) => ({ method: 'GET', path: `/api/changes?${query}`, signedIn: true, dataVersion: 'current' });
const KEPT_ONLY = 'after=0&limit=100&only=kept';
const ALL = 'after=0&limit=100';

const R = recipe('r-seq');
const V1 = version('v-seq-1', 'r-seq', 'seq-code-1');
const sentOk = (outcomes) => ({ status: 200, results: outcomes.map((outcome) => ({ outcome, keptIds: 0 })) });

export const API_SEQUENCES = [
  {
    name: 'changesClash',
    // Two edits of one record from one base: the second finds the record moved and keeps the body it wrote over.
    steps: [
      { request: post([change('op-clash-r', 'recipes', R), change('op-clash-v', 'versions', V1)]), ...sentOk(['applied', 'applied']) },
      { request: post([change('op-clash-e1', 'versions', { ...V1, notes: 'second' }, { baseRev: 1, base: V1 })]), ...sentOk(['applied']) },
      {
        request: post([change('op-clash-e2', 'versions', { ...V1, notes: 'third' }, { baseRev: 1, base: V1 })]),
        status: 200,
        results: [{ outcome: 'clash', keptIds: 1 }],
      },
      {
        request: pull(KEPT_ONLY),
        status: 200,
        count: 1,
        items: [{ kind: 'kept', tbl: 'versions', id: 'v-seq-1', why: 'clash', body: { ...V1, notes: 'second' } }],
      },
    ],
  },
  {
    name: 'changesLateBatch',
    // An edit to a version that has a batch is late: the store keeps the version, and the edit is kept.
    steps: [
      { request: post([change('op-lb-r', 'recipes', R), change('op-lb-v', 'versions', V1)]), ...sentOk(['applied', 'applied']) },
      { request: post([change('op-lb-b', 'batches', batch('b-seq-1', 'v-seq-1'), { madeFrom: { versionId: 'v-seq-1', body: V1 } })]), ...sentOk(['applied']) },
      {
        request: post([change('op-lb-e', 'versions', { ...V1, notes: 'late edit' }, { baseRev: 1, base: V1 })]),
        status: 200,
        results: [{ outcome: 'late', keptIds: 1, body: V1 }],
      },
      {
        request: pull(KEPT_ONLY),
        status: 200,
        count: 1,
        items: [{ kind: 'kept', tbl: 'versions', id: 'v-seq-1', why: 'late-batch', body: { ...V1, notes: 'late edit' } }],
      },
    ],
  },
  {
    name: 'changesLateChild',
    // An edit to a version that has a child is late for the same reason.
    steps: [
      { request: post([change('op-lc-r', 'recipes', R), change('op-lc-v', 'versions', V1)]), ...sentOk(['applied', 'applied']) },
      {
        request: post([change('op-lc-c', 'versions', version('v-seq-2', 'r-seq', 'seq-code-2', { parentVersionId: 'v-seq-1', parentVersionLabel: 'v1' }))]),
        ...sentOk(['applied']),
      },
      {
        request: post([change('op-lc-e', 'versions', { ...V1, notes: 'late edit' }, { baseRev: 1, base: V1 })]),
        status: 200,
        results: [{ outcome: 'late', keptIds: 1, body: V1 }],
      },
      {
        request: pull(KEPT_ONLY),
        status: 200,
        count: 1,
        items: [{ kind: 'kept', tbl: 'versions', id: 'v-seq-1', why: 'late-child', body: { ...V1, notes: 'late edit' } }],
      },
    ],
  },
  {
    name: 'changesRestore',
    // A new batch made from an older body of a version nothing has locked (D-11): the batch stands, the
    // version goes back to the body the batch was made from, and the body it held is kept.
    steps: [
      { request: post([change('op-rs-r', 'recipes', R), change('op-rs-v', 'versions', V1)]), ...sentOk(['applied', 'applied']) },
      { request: post([change('op-rs-e', 'versions', { ...V1, notes: 'second' }, { baseRev: 1, base: V1 })]), ...sentOk(['applied']) },
      {
        request: post([change('op-rs-b', 'batches', batch('b-seq-1', 'v-seq-1'), { madeFrom: { versionId: 'v-seq-1', body: V1 } })]),
        status: 200,
        results: [{ outcome: 'applied', keptIds: 1 }],
      },
      {
        request: pull(ALL),
        status: 200,
        items: [
          { kind: 'record', tbl: 'versions', id: 'v-seq-1', rev: 3, body: V1 },
          { kind: 'record', tbl: 'batches', id: 'b-seq-1', rev: 1 },
          { kind: 'kept', tbl: 'versions', id: 'v-seq-1', why: 'late-batch', body: { ...V1, notes: 'second' } },
        ],
      },
    ],
  },
  {
    name: 'changesRestoreByNextVersion',
    // A new version made from an older body of a parent nothing has locked (D-11): the new version stands, the parent
    // goes back to the body it was made from, and the body it held is kept.
    steps: [
      { request: post([change('op-rn-r', 'recipes', R), change('op-rn-v', 'versions', V1)]), ...sentOk(['applied', 'applied']) },
      { request: post([change('op-rn-e', 'versions', { ...V1, notes: 'second' }, { baseRev: 1, base: V1 })]), ...sentOk(['applied']) },
      {
        request: post([change('op-rn-c', 'versions', { ...V1, id: 'v-seq-next', sheetCode: 'SEQ-NEXT', parentVersionId: 'v-seq-1' }, { madeFrom: { versionId: 'v-seq-1', body: V1 } })]),
        status: 200,
        results: [{ outcome: 'applied', keptIds: 1 }],
      },
      {
        request: pull(ALL),
        status: 200,
        items: [
          { kind: 'record', tbl: 'versions', id: 'v-seq-1', rev: 3, body: V1 },
          { kind: 'record', tbl: 'versions', id: 'v-seq-next', rev: 1 },
          { kind: 'kept', tbl: 'versions', id: 'v-seq-1', why: 'late-child', body: { ...V1, notes: 'second' } },
        ],
      },
    ],
  },
  {
    name: 'changesMerged',
    // Two edits of different parts of one batch, both from the first body: the second is merged, and the
    // answer's body holds both.
    steps: [
      { request: post([change('op-mg-r', 'recipes', R), change('op-mg-v', 'versions', V1)]), ...sentOk(['applied', 'applied']) },
      { request: post([change('op-mg-b', 'batches', batch('b-seq-1', 'v-seq-1'))]), ...sentOk(['applied']) },
      {
        request: post([change('op-mg-e1', 'batches', { ...batch('b-seq-1', 'v-seq-1'), churn: { minutes: 30 }, changed: '2026-12-03' }, { baseRev: 1, base: batch('b-seq-1', 'v-seq-1') })]),
        ...sentOk(['applied']),
      },
      {
        request: post([change('op-mg-e2', 'batches', { ...batch('b-seq-1', 'v-seq-1'), tasting: { note: 'sweet' }, changed: '2026-12-04' }, { baseRev: 1, base: batch('b-seq-1', 'v-seq-1') })]),
        status: 200,
        results: [
          {
            outcome: 'merged',
            keptIds: 0,
            body: { ...batch('b-seq-1', 'v-seq-1'), churn: { minutes: 30 }, tasting: { note: 'sweet' }, changed: '2026-12-04' },
          },
        ],
      },
    ],
  },
];
