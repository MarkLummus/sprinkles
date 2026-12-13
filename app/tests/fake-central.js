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
  let copyRequests = 0;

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
    if ((init.method ?? 'GET') !== 'GET') return answer(405, { error: 'method' }, { Allow: 'GET' });
    if (centralDataVersion !== dataVersion) return answer(503, { error: 'updating' });
    if (database === 'throws') return answer(500, { error: 'failed' });
    if (nonJson) return new Response('<html><body>Sign in</body></html>', { status: 200, headers: { 'Content-Type': 'text/html' } });

    if (url.pathname === '/api/state') {
      return answer(200, { dataVersion, seq: stored.length, total: stored.length });
    }
    if (isCopy) {
      if (n === failOnPage) return answer(500, { error: 'failed' });
      const afterText = url.searchParams.get('after') ?? '0';
      const limitText = url.searchParams.get('limit') ?? '100';
      const after = Number(afterText);
      const limit = Number(limitText);
      if (!/^[0-9]+$/.test(afterText) || !/^[1-9][0-9]*$/.test(limitText)) return answer(400, { error: 'paging' });
      const rest = stored.filter((record) => record.seq > after);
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
