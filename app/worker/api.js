// Phase 16, SIGN-02, STORE-04, SIGN-03: the data API's request pipeline. Every /api/ request runs the
// same checks in the same order, and the order is the design: a request with no verified sign-in
// learns nothing about the API's shape, a device at another data version is refused before anything
// else can happen, and nothing here writes except the signed-in maker's own first row.
//
//   1. verifyAccess (403)   2. data version header (400, 426)   3. method (405)
//   4. central data version (503)   5. the route (404, or the answer)
//
// Every answer is JSON with Cache-Control no-store and nothing else: no cookie, no CORS header. The
// Worker logs nothing. The maker comes from the verified token and is bound into every statement.
import { verifyAccess } from './auth.js';

const DATA_VERSION_HEADER = 'x-sprinkles-data-version';

function json(status, body, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  });
}

const findMaker = (db, email) => db.prepare('SELECT maker_id, seq FROM makers WHERE email = ?1').bind(email).first();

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

async function state(db, email, dataVersion) {
  const maker = await makerFor(db, email);
  const counted = await db.prepare('SELECT COUNT(*) AS total FROM records WHERE maker_id = ?1').bind(maker.maker_id).first();
  return json(200, { dataVersion, seq: maker.seq, total: counted.total });
}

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

  const { pathname } = new URL(request.url);
  if (pathname === '/api/state') return state(env.DB, access.email, dataVersion);
  return json(404, { error: 'notfound' });
}

export async function handleApi(request, env, options) {
  try {
    return await pipeline(request, env, options);
  } catch {
    return json(500, { error: 'failed' });
  }
}
