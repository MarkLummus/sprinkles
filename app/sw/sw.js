// Phase 15 (OFFL-01): the service worker. Hand-written; vite-plugin-pwa injects the build's file
// list in place of self.__WB_MANIFEST. It keeps the build's own files and nothing else (OFFL-02: no
// data is cached; the maker's records stay in IndexedDB and nowhere else), and it makes no request
// that the policy page does not name.
//
// What it does not do, and why:
// - No skipWaiting at install and no claim of pages already open: a new build waits until every
//   Sprinkles tab is closed (D-08), and the first visit is controlled from its next load. The page
//   asks for the takeover by posting SKIP_WAITING (the message handler below, the only skip).
// - No runtime route: a data request or any other request is never cached or answered here.
// - No address: the worker names no host, so there is nothing for a network call to name.
//
// The navigation route sends an app route to the precached app page, and only an app route
// (routes.js): a missing file stays missing, and the sign-in's return path reaches the Worker.
import { addPlugins, cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { isAppRoute, isSignInReturn, precacheGuard } from './routes.js';

// The guard runs on the raw network response of every precache fetch (routes.js): a login page, a
// cross-origin answer or a file of the wrong kind fails the install, and the old worker keeps serving.
addPlugins([{ fetchDidSucceed: precacheGuard }]);

cleanupOutdatedCaches();

precacheAndRoute(self.__WB_MANIFEST);

// D-13: a navigation that carries the signin parameter is left to the network, so the sign-in that a
// lapsed session needs comes from Access and never from the precached page.
registerRoute(
  ({ request, url }) =>
    request.mode === 'navigate' && url.origin === self.location.origin && isAppRoute(url.pathname) && !isSignInReturn(url),
  createHandlerBoundToURL('/index.html'),
);

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
