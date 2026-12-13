// Phase 16, SIGN-02, STORE-04, SIGN-03: the data API's request pipeline. Every /api/ request runs the
// same checks in the same order, and the order is the design: a request with no verified sign-in
// learns nothing about the API's shape, a device at another data version is refused before anything
// else can happen, and nothing here writes except the signed-in maker's own first row.
//
//   1. verifyAccess (403)   2. data version header (400, 426)   3. method (405)
//   4. central data version (503)   5. the route (404, or the answer)
//
// A known route also seeds the maker (plan 16-08): once the checks have passed and the route is one
// the API has, the maker is found or made and ensureSeeded writes the maker's seed if it is not there
// yet, before the route answers. An unknown path answers 404 first and writes nothing.
//
// Every answer is JSON with Cache-Control no-store and nothing else: no cookie, no CORS header. The
// Worker logs nothing. The maker comes from the verified token and is bound into every statement.
import { verifyAccess } from './auth.js';
import { ensureSeeded } from './seed.js';

const DATA_VERSION_HEADER = 'x-sprinkles-data-version';
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 200;

function json(status, body, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  });
}

const findMaker = (db, email) => db.prepare('SELECT maker_id FROM makers WHERE email = ?1').bind(email).first();

// A write only when the maker is missing; two first requests racing leave one row (email is unique).
async function makerFor(db, email) {
  const found = await findMaker(db, email);
  if (found) return found;
  await db
    .prepare('INSERT INTO makers (maker_id, email, created_at) VALUES (?1, ?2, ?3) ON CONFLICT (email) DO NOTHING')
    .bind(crypto.randomUUID(), email, new Date().toISOString())
    .run();
  const made = await findMaker(db, email);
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
const ROUTES = {
  '/api/state': { ask: () => ({}), answer: state },
  '/api/copy': { ask: paging, answer: copy },
};

async function pipeline(request, env, options) {
  const { keys, issuer, audience, dataVersion } = options;

  const access = await verifyAccess(request, { keys, issuer, audience });
  if (access.refused) return json(403, { error: 'signin', reason: access.refused });

  const header = request.headers.get(DATA_VERSION_HEADER);
  if (header === null || !/^[1-9][0-9]*$/.test(header)) return json(400, { error: 'dataversion' });
  if (header !== String(dataVersion)) return json(426, { error: 'update', dataVersion });

  if (request.method !== 'GET') return json(405, { error: 'method' }, { Allow: 'GET' });

  const central = await env.DB.prepare("SELECT value FROM central_meta WHERE key = 'data_version'").first();
  if (!central || central.value !== String(dataVersion)) return json(503, { error: 'updating' });

  const url = new URL(request.url);
  const route = ROUTES[url.pathname];
  if (!route) return json(404, { error: 'notfound' });
  const asked = route.ask(url);
  if (!asked) return json(400, { error: 'paging' });

  const maker = await makerFor(env.DB, access.email);
  await ensureSeeded(env.DB, maker.maker_id);
  return route.answer(env.DB, maker.maker_id, asked, dataVersion);
}

export async function handleApi(request, env, options) {
  try {
    return await pipeline(request, env, options);
  } catch {
    return json(500, { error: 'failed' });
  }
}
