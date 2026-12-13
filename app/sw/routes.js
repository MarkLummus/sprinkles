// Phase 15 (OFFL-01): the worker's rule for which navigations get the app page.
//
// This mirrors namesFile in app/worker/index.js, which decides the same thing on the server:
// files live only at the top level of the build and under /assets/ and /fonts/, and /api/ and
// /cdn-cgi/ are never the app page (the sign-in's return path is /cdn-cgi/access/authorized). Every
// other path is an app route. The Worker is one file with no import, so the two copies are held equal
// by the parity sweep in routes.test.js. A new top-level folder in app/public joins both lists.
//
// Plain ES module with nothing at module scope that touches the worker global, so a test imports it.
const NOT_APP_FIRST_PARTS = ['assets', 'fonts', 'api', 'cdn-cgi'];

export function isAppRoute(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return false;
  }
  const parts = decoded.split('/').filter(Boolean);
  if (parts.length === 0) return true;
  if (NOT_APP_FIRST_PARTS.includes(parts[0])) return false;
  if (parts[0].startsWith('.')) return false;
  return !(parts.length === 1 && /\.[A-Za-z0-9]+$/.test(parts[0]));
}

// Phase 16 (D-13): the address a device comes back to after signing in again carries a signin parameter
// (FirstCopyPanel.jsx adds it before it leaves for the sign-in, and takes it off when the app starts). A
// navigation that carries it is never answered with the precached app page: it goes to the network, where
// Access answers it, so the sign-in comes from there and not from the cache. The precache's own route
// ignores only utm_ and fbclid parameters, so it never matched such an address either. Any signin
// parameter counts; no app route uses one (T-16-40).
export function isSignInReturn(url) {
  return url.searchParams.has('signin');
}

// Success criterion 4: a sign-in page is never kept in place of the app. This is the Workbox
// fetchDidSucceed callback that sw.js adds with addPlugins, so it runs on the raw network response of
// every precache fetch; a throw fails the install, and the previous worker keeps serving (Pitfall 4).
//
// It decides whether a page was wanted from the REQUEST's pathname (exactly /index.html, the query
// ignored), never the response's: Cloudflare answers /index.html with a redirect to /, so the
// response's own url is /. Only that one file is the app page createHandlerBoundToURL serves; any other
// file answered with text/html is the wrong kind of file.
export async function precacheGuard({ request, response, origin = globalThis.location?.origin }) {
  let sameOrigin = false;
  try {
    sameOrigin = response.type === 'basic' && new URL(response.url).origin === origin;
  } catch {
    sameOrigin = false;
  }
  if (!sameOrigin) throw new Error('precache: not this origin');
  const wantsPage = new URL(request.url).pathname === '/index.html';
  const isHtml = (response.headers.get('content-type') ?? '').startsWith('text/html');
  if (wantsPage !== isHtml) throw new Error('precache: wrong kind of file');
  if (wantsPage && !(await response.clone().text()).includes('id="root"')) {
    throw new Error('precache: not the app page');
  }
  return response;
}
