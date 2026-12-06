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
