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
// Caching (Phase 15): every HTML response carries Cache-Control no-cache, no-transform, so the zone
// cannot inject into the page and no cache in between keeps a stale page. /sw.js, /manifest.webmanifest
// and /index.html carry no-cache whatever their status, so a browser revalidates the worker's script
// and a build's files are never kept stale (/index.html is the URL the worker's install fetches, and
// Cloudflare answers it with a 307 to /, which has no content type). A 304 from the asset service for
// a revalidation passes through with its status and no body. Anything else keeps the asset service's own
// cache headers.
//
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

const NO_CACHE_PATHS = ['/sw.js', '/manifest.webmanifest', '/index.html'];

function withCacheRules(pathname, response) {
  const isHtml = (response.headers.get('content-type') ?? '').startsWith('text/html');
  if (!isHtml && !NO_CACHE_PATHS.includes(pathname)) return response;
  // response.body is null for a 304 or a 307, so those are copied as null bodies.
  const out = new Response(response.body, response);
  out.headers.set('cache-control', isHtml ? 'no-cache, no-transform' : 'no-cache');
  return out;
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    let response = await env.ASSETS.fetch(request);
    if (response.status === 404) {
      const wantsPage =
        (request.method === 'GET' || request.method === 'HEAD') &&
        (request.headers.get('accept') ?? '').includes('text/html') &&
        !namesFile(pathname);
      if (wantsPage) response = await env.ASSETS.fetch(new Request(new URL('/', request.url), request));
    }
    return withCacheRules(pathname, response);
  },
};
