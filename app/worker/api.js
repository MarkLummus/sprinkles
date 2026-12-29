// Phase 16, SIGN-02, STORE-04, SIGN-03: the data API's request pipeline. Every /api/ request runs the
// same checks in the same order, and the order is the design: a request with no verified sign-in
// learns nothing about the API's shape, a device at another data version is refused before anything
// else can happen, and nothing here writes except the signed-in maker's own first row.
//
//   1. verifyAccess (403)   2. data version header (400, 426)   3. method (405, by the route's own methods)
//   3b. a POST's own shape (415, 413, 400), before any D1 call
//   4. central data version (503)   5. the route (404, or the answer)
//
// Steps 4 and 5 start from one D1 call: the central data version and the signed-in maker's row are read in
// one batch (phase 17, D-14), so a seeded maker's request makes one call before its route reads.
//
// A known route also seeds the maker (plan 16-08): once the checks have passed and the route is one
// the API has, the maker is found or made and ensureSeeded writes the maker's seed if it is not there
// yet, before the route answers. An unknown path answers 404 first and writes nothing.
//
// Every answer is JSON with Cache-Control no-store and nothing else: no cookie, no CORS header. A 500
// leaves one log line with the route and the fault's name, and nothing else is logged. The maker comes
// from the verified token and is bound into every statement.
import { verifyAccess } from './auth.js';
import { applyChanges, changes, changesPaging, readChanges } from './changes.js';
import { json } from './json.js';
import { ensureSeeded } from './seed.js';

const DATA_VERSION_HEADER = 'x-sprinkles-data-version';
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 200;

const makerByEmail = (db, email) => db.prepare('SELECT maker_id, seed_rev FROM makers WHERE email = ?1').bind(email);

// A write only when the maker the preamble read is missing; two first requests racing leave one row
// (email is unique).
async function makeMaker(db, email) {
  await db
    .prepare('INSERT INTO makers (maker_id, email, created_at) VALUES (?1, ?2, ?3) ON CONFLICT (email) DO NOTHING')
    .bind(crypto.randomUUID(), email, new Date().toISOString())
    .run();
  const made = await makerByEmail(db, email).first();
  if (!made) throw new Error('the maker row is missing after its insert');
  return made;
}

const countRecords = (db, makerId) => db.prepare('SELECT COUNT(*) AS total FROM records WHERE maker_id = ?1').bind(makerId);

async function state(db, makerId, _asked, dataVersion) {
  const maker = await db.prepare('SELECT seq FROM makers WHERE maker_id = ?1').bind(makerId).first();
  const counted = await countRecords(db, makerId).first();
  return json(200, { dataVersion, seq: maker.seq, total: counted.total });
}

// after is a whole number (default 0); limit a positive whole number (default 100), clamped to 200.
// Anything else is refused (null), never guessed at.
function paging(url) {
  const afterText = url.searchParams.get('after') ?? '0';
  const limitText = url.searchParams.get('limit') ?? String(DEFAULT_LIMIT);
  if (!/^[0-9]+$/.test(afterText) || !/^[1-9][0-9]*$/.test(limitText)) return null;
  const after = Number(afterText);
  const limit = Number(limitText);
  if (!Number.isSafeInteger(after) || !Number.isSafeInteger(limit)) return null;
  return { after, limit: Math.min(limit, MAX_LIMIT) };
}

// One page of the maker's records in seq order. One more row than the limit is read to know whether
// another page follows; the page and the total come from one batch, so they agree.
async function copy(db, makerId, asked, dataVersion) {
  const [page, counted] = await db.batch([
    db
      .prepare('SELECT tbl, id, rev, seq, body FROM records WHERE maker_id = ?1 AND seq > ?2 ORDER BY seq LIMIT ?3')
      .bind(makerId, asked.after, asked.limit + 1),
    countRecords(db, makerId),
  ]);
  const rows = page.results;
  const records = rows.slice(0, asked.limit);
  return json(200, {
    dataVersion,
    total: counted.results[0].total,
    records,
    cursor: records.length > 0 ? records[records.length - 1].seq : asked.after,
    next: rows.length > asked.limit,
  });
}

// A route reads what it was asked first (null refuses it as paging, before anything is written), then
// answers for the maker.
// methods are the HTTP methods the route answers; a path that is no route answers GET only. A route that
// takes a POST names its own reader and answer in post: the reader runs before any D1 call (it may answer
// a Response, a refusal of the request's own shape), the answer runs after the preamble.
const ROUTES = {
  '/api/state': { methods: ['GET'], ask: () => ({}), answer: state },
  '/api/copy': { methods: ['GET'], ask: paging, answer: copy },
  '/api/changes': {
    methods: ['GET', 'POST'],
    ask: changesPaging,
    answer: changes,
    post: { ask: readChanges, answer: applyChanges },
  },
};

async function pipeline(request, env, options) {
  const { keys, issuer, audience, dataVersion } = options;

  const access = await verifyAccess(request, { keys, issuer, audience });
  if (access.refused) return json(403, { error: 'signin', reason: access.refused });

  const header = request.headers.get(DATA_VERSION_HEADER);
  if (header === null || !/^[1-9][0-9]*$/.test(header)) return json(400, { error: 'dataversion' });
  if (header !== String(dataVersion)) return json(426, { error: 'update', dataVersion });

  const url = new URL(request.url);
  const route = ROUTES[url.pathname];
  const allowed = route ? route.methods : ['GET'];
  if (!allowed.includes(request.method)) return json(405, { error: 'method' }, { Allow: allowed.join(', ') });

  // A POST's own shape is judged before the first D1 call (type, size, JSON), so a refused send costs none.
  const posting = request.method === 'POST';
  let asked;
  if (posting) {
    asked = await route.post.ask(request);
    if (asked instanceof Response) return asked;
  }

  const [central, found] = await env.DB.batch([
    env.DB.prepare("SELECT value FROM central_meta WHERE key = 'data_version'"),
    makerByEmail(env.DB, access.email),
  ]);
  const version = central.results[0];
  if (!version || version.value !== String(dataVersion)) return json(503, { error: 'updating' });

  if (!route) return json(404, { error: 'notfound' });
  if (!posting) {
    asked = route.ask(url);
    if (!asked) return json(400, { error: 'paging' });
  }

  const maker = found.results[0] ?? (await makeMaker(env.DB, access.email));
  await ensureSeeded(env.DB, maker.maker_id, { seedRev: maker.seed_rev });
  return (posting ? route.post.answer : route.answer)(env.DB, maker.maker_id, asked, dataVersion);
}

export async function handleApi(request, env, options) {
  try {
    return await pipeline(request, env, options);
  } catch (error) {
    // A route of ours or 'other', and a name: a message or a path could carry what the maker or a caller wrote.
    const { pathname } = new URL(request.url);
    console.error('api failed', Object.hasOwn(ROUTES, pathname) ? pathname : 'other', error?.name ?? 'unknown');
    return json(500, { error: 'failed' });
  }
}
