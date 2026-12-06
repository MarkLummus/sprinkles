// Phase 14, HOST-03 and POLICY-02: the Worker that fronts the static build.
//
// It runs first for every request (assets.run_worker_first in wrangler.jsonc). Anything that is
// not a page request for an app route keeps the asset service's own answer, so a missing file is
// a plain 404 and never the app page.
//
// Files live only at the top level of the build and under /assets/ (Vite's hashed files) and
// /fonts/ (app/public's one folder). Every other path is an app route, so a record id holding a
// dot (/notebook/olive-oil-ice-cream/imported.v1) reloads to its route. A new top-level folder in
// app/public joins STATIC_FOLDERS below; the folder sweep in worker/index.test.js fails until it does.
//
// Every HTML response carries Cache-Control no-transform so the zone cannot inject into the page.
// The Worker reads only the method, the path and Accept; it reads no body and no cookie, and it
// logs nothing. Phase 16 adds its /api branch here.
const STATIC_FOLDERS = ['assets', 'fonts'];
// First segments that are never app routes either, so neither is ever answered with the app page.
// Access answers /cdn-cgi/access/* at the edge, and should one ever reach the Worker it must not get
// the app page (the sign-in's return path is /cdn-cgi/access/authorized). Phase 16's /api branch goes
// before the fallback below. app/sw/routes.js holds the same two lists; the parity sweep in
// sw/routes.test.js keeps them equal.
const NEVER_APP_FOLDERS = ['api', 'cdn-cgi'];

function namesFile(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return true;
  }
  const parts = decoded.split('/').filter(Boolean);
  if (parts.length === 0) return false;
  if (STATIC_FOLDERS.includes(parts[0]) || NEVER_APP_FOLDERS.includes(parts[0])) return true;
  if (parts[0].startsWith('.')) return true;
  return parts.length === 1 && /\.[A-Za-z0-9]+$/.test(parts[0]);
}

function withNoTransform(response) {
  if (!(response.headers.get('content-type') ?? '').startsWith('text/html')) return response;
  const out = new Response(response.body, response);
  const cc = out.headers.get('cache-control');
  out.headers.set('cache-control', cc ? `${cc}, no-transform` : 'no-transform');
  return out;
}

export default {
  async fetch(request, env) {
    let response = await env.ASSETS.fetch(request);
    if (response.status === 404) {
      const { pathname } = new URL(request.url);
      const wantsPage =
        (request.method === 'GET' || request.method === 'HEAD') &&
        (request.headers.get('accept') ?? '').includes('text/html') &&
        !namesFile(pathname);
      if (wantsPage) response = await env.ASSETS.fetch(new Request(new URL('/', request.url), request));
    }
    return withNoTransform(response);
  },
};
