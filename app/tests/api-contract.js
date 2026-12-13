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
// The header and error word names are in 16-RECORD.md "Data version protocol". SIGNIN_REASONS is the
// set of words a 403's reason may take (plan 16-07).

const COMMON_HEADERS = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' };

export const SIGNIN_REASONS = ['missing', 'config', 'keys', 'signature', 'issuer', 'audience', 'expired', 'claims', 'email'];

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
};
