# Phase 15: Sprinkles opens with no connection - Research

**Researched:** 2026-12-05
**Domain:** service worker offline shell on Vite 8 / React 19, behind Cloudflare Access, on Safari (Mac, iPad, iPhone)
**Confidence:** HIGH on the build toolchain, the worker design and the draft/flush findings (all run in this session); MEDIUM on Safari's storage behaviour (documented, not run on a device); LOW on everything the device spike (D-01) exists to settle (real Access, the iPad, Home Screen apps)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Carried forward (locked before this discussion; not reopened)**
- Research shape (ROADMAP Phase 15 Notes): `vite-plugin-pwa` 2.0.0 with a hand-written service worker (`injectManifest`). Updates are prompted, never automatic. The build is precached. The navigation fallback to the app page refuses `/api/` and `/cdn-cgi/`. Data requests are never cached. `sw.js` and `index.html` are served without caching.
- Taking an update never touches the device's copy or its kept drafts (the screens-only half of STORE-06; Phase 16 writes the pattern down).
- Phase 14 and 14.1 decisions all stand: one deploy command run by Mark (HOST-02, D-09, D-21), the outside check on every deploy (D-10), a 1-month Access session (D-06), workers.dev and preview addresses off (D-08), no `index.html` for a missing file, and the sign-in a typed one-time code.
- Every control on the offer, the storage line and the advice comes from `app/src/ui/library/` (COMP-01, held by `tabindex-scan.test.js`), and every visual value reads a token. A gap in the library goes back to the library first: Sid draws an amendment to sketch 018 and it is built before the screen that needs it (the Phase 14 D-19 pattern).
- Boards are drawn at 1366. Below 724 the desk's jobs stay left out, as they are today.
- Device checks of the shell run on the hosted address after a deploy, because a service worker registers only over HTTPS. Screen-only checks can still use the production build over the LAN.
- Clearing a site's data removes the service worker and the device's copy together. The advice says so where it matters.

**Decision 12 and the spikes**
- **D-01:** Evidence first. **Plan 1 is the device spike.** Decision 12 (Home Screen install advised or required) goes to Mark as a decide row carrying the spike's result, and the Home Screen advice is built only after he answers. The roadmap's full spike list stands: the login inside a Home Screen app on the iPad and the iPhone, and whether it returns to the app; a worker update after the session has run out (it must keep the old worker and fail cleanly); the login's return path never answered with the app page; the manifest loading behind the login; what a script request receives after the session has run out on iPad Safari, and whether that can be told apart from offline (an input to SIGN-04 in Phase 17); whether asking to keep storage lifts Safari's seven-day removal; and `vite-plugin-pwa` 2.0.0's option names with Vite 8.
- **D-02:** The spikes run on a **temporary spike host** under `sprinkl.es` (for example `try.sprinkl.es`), never on `sprinkl.es` itself, so a broken worker or a cached login page cannot stick on the address Mark uses, and his copy there is untouched. The host is removed once the spikes are done. While it exists, the deploy's outside check covers it. — **Reversibility:** reversible — one hostname, one Access application and one Worker route, removed after.
- **D-03:** The spike host has **its own Access application**: Mark's email only, One-time PIN, and a **short session (about 15 minutes)** so a run-out session can be produced on demand. `sprinkl.es` keeps its month. There is also **one run where Mark revokes his session by hand** in Zero Trust (the SIGN-06 path), to see whether a revoked session answers differently from an expired one. Both findings are recorded for SIGN-04.
- **D-04:** **If the login does not complete inside a Home Screen app:** the phase still ships the offline shell (OFFL-01), the new-build offer (OFFL-02) and the storage line. The Home Screen advice is held back. In a Safari tab the storage line says plainly that Safari may clear a site that has not been used for about a week. Decision 12 is reopened with the evidence, and the change to OFFL-03's wording goes back to Mark for approval.

**The new-build offer**
- **D-05:** The offer shows **as soon as a new build is waiting**, whatever page is open and whether or not a pen is open. Taking it first flushes any kept-draft write still waiting out its debounce (`useDraftWriter`'s flush in `app/src/ui/useKeptDraft.js`), then activates the new worker and reloads. An open pen comes back as it was through the existing restore ("Draft kept. Cancel discards it."). This is how success criterion 2 is met. Research must confirm that every pen kind restores after a reload (a version's pens, creation, edit, recording a batch and a tasting). Any that does not is a gap this phase closes before the offer ships.
- **D-06:** The offer sits **in the shell bar** (`app/src/ui/Shell.jsx`) on every route, beside the place where Phase 17 will put the Bar status item, so Sid draws them together. It has **one control, Update**, and it never appears on the printed Sheet.
- **D-07:** **No dismiss.** The offer stays until it is taken or the app is closed.
- **D-08:** An offer that is not taken leaves the **standard worker lifecycle** in place: once every Sprinkles tab or Home Screen app is closed, the next open starts on the new build. No code holds a waiting worker back across cold opens.

**The storage line and the Home Screen advice**
- **D-09:** The line that says whether the browser keeps Sprinkles' storage is a **live line on the policy page** (`/privacy`, `app/src/ui/PrivacyPage.jsx`), in the "What stays on this device" section. It shows this device's answer, for example that the browser has agreed to keep the copy, or that it may clear it. The approved policy sentences do not change; the line is added beside them. The policy is written as limits with no "now" (Phase 14 D-16), so the line must read as this device's state, not as policy. Sid draws how.
- **D-10:** The app **asks the browser to keep its storage silently on every open until it is granted**, and after that only reads the answer. Safari's answer can change once Sprinkles is on the Home Screen, and asking again catches that.
- **D-11:** The Home Screen advice shows **only in a Safari tab on the iPad or iPhone** (OFFL-03): never in a Home Screen app, never on the Mac, never inside a pen and never on the Sheet. It is a **short line at the foot of Home** (`app/src/ui/RecipeList.jsx`, next to the policy link from Phase 14 D-12) that leads to the full steps and the reason on the **policy page, beside the storage line**. Home is an existing destination, so this line is the second change to it.
- **D-12:** The advice says that a Home Screen app **starts with its own copy, from the seed**, and tells the maker to **Export in the Safari tab and Import in the Home Screen app** to bring records across (`app/src/store/transfer.js`, which is built). Until Phase 16 there is no central copy to fetch.

**Design round 3 and planning order**
- **D-13:** **The gate stays as written.** Sid draws round 3 at 1366, composed from round 1's components: the offer in the bar, the storage line on the policy page, and the advice on Home's foot and on the policy page. Mark approves the board, and then `/gsd-plan-phase 15` runs. In execution the spike (D-01) still comes first, and the advice board may be redrawn after it and after decision 12.
- **D-14:** **Sid drafts the words on the board**, using only checked facts: the offer, the storage line in each of its states, and the advice. Mark's approval of the board approves the words that ship, as with the policy in Phase 14 (D-14). The advice's words are marked provisional until decision 12 is answered.
- **D-15:** **Round 3 is approved.** Mark approved the four boards on 2026-12-05 (`look-p15-round3-offline-shell`, "looks good"): `R3_Offer`, `R3_Library`, `R3_Privacy` and `R3_Home` on the canvas page "v2.1 round 3: offline shell". The approval covers the words on the boards (D-14; the advice's words stay provisional until decision 12), sketch 018 decisions 41 to 43 (the Bar button, a titled block in a Reading layout, arriving at a section), and bringing decision 15 (library hover and pressed on Search, Import and Export) forward from Phase 17 to Phase 15. The library amendment is built before the screens that need it. The approved boards are not yet snapshotted into `.planning/sketches/`; planning takes that snapshot first.
- **D-16:** **Below 724 there is no Update** (Mark, 2026-12-05, `decide-p15-below-724-offer-and-advice`, option `upright-left-out`). A new build starts on the next open (D-08). On the iPhone the advice keeps the Add to Home Screen steps and leaves out Export and Import. It says the Home Screen app starts with the recipes Sprinkles comes with, and this tab keeps its own. No 393 board is drawn (phone work is deferred).

### Claude's Discretion
- The spike host's name, and how its build is deployed (for example a separate Worker or environment). Whether the D-09 main-only gate applies to spike builds is for the plan to propose and Mark to confirm, since spike builds may not be `main`. The D-10 outside check applies to the spike host either way.
- When the app checks for a new build: on events only (opening, returning to the app, coming back online), with no interval timer, in line with the milestone's "no timed polling" rule.
- How the reload waits for the draft flush (the order of flush, skip-waiting and reload).

### Deferred Ideas (OUT OF SCOPE)
- Advice for a Safari tab on the Mac ("Add to Dock"): OFFL-03 names only the iPad and the iPhone. The storage line covers the Mac. Raise it with Mark only if the spike shows the seven-day removal bites on the Mac.

*Note on D-15's last sentence: the snapshot now exists as `.planning/sketches/020-offline-shell/` (README.md, `update-offer.html`, `policy-storage-and-advice.html`, `home-advice-line.html`) and `.planning/sketches/018-control-library/round-3-amendment.html`, snapshotted 2026-12-05 (checked: the folder lists those files). Cite those, not `p15.py`, as the acceptance target.*
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| OFFL-01 | After one visit with a connection, every route opens from a cold start with no connection, on the Mac, the iPad and the iPhone. | Precache of the whole build plus one navigation handler bound to `/index.html`, refusing what the Worker calls a file (Q1, Pattern 1). Run in this session: with the server killed, 14 route samples (every shape in `router.jsx`) opened in WebKit, a missing file did not get the app page. |
| OFFL-02 | When a new build is ready the app offers it and waits; it never reloads while the maker is working. | `registerType: 'prompt'` plus 2.0.0's `onNeedReload` hook so nothing reloads until the maker presses Update; awaited draft flush; reload on `controlling` (Q3, Pattern 3). Run in this session: waiting worker, page untouched, reload only on call. |
| OFFL-03 | The app asks the browser to keep its storage and shows whether that was granted. On the iPad and iPhone it tells a maker using a Safari tab to add Sprinkles to the Home Screen, and says why. | `persisted()`/`persist()` on every open until granted; the four states of sketch 020; Safari-tab detection (Q6). The Home Screen advice waits on decision 12 (D-01). |
</phase_requirements>

## Summary

The toolchain question is settled by running it. `vite-plugin-pwa` 2.0.0 builds with Vite 8.2.2 in `injectManifest` mode, emits a classic `sw.js` plus `manifest.webmanifest`, injects `<link rel="manifest" ... crossorigin="use-credentials">` when `useCredentials: true`, writes into the `--outDir` the deploy command passes, and ships a React register hook with a new `onNeedReload` option that makes "never reload under the maker" a few lines. The hand-written worker is about 25 lines on top of `workbox-precaching` and `workbox-routing` (16.7 KB, 5.7 KB gzip, built). Build it with Workbox, not dependency-free: revisioned precache keys, atomic install, redirected-response copying and outdated-cache cleanup are the deceptively complex part.

Four findings change the plan. (1) A reload inside the 250 ms debounce loses the newest typing: 12 of 12 runs in WebKit kept only the older text, so the awaited flush in D-05 is required, not belt and braces, and `useDraftWriter`'s flush returns nothing and is private to each page instance, so the Shell cannot call it today. (2) A default Workbox `NavigationRoute` would answer `/nope.js` and `/cdn-cgi/access/...` with the app page; the worker must use a matcher that mirrors `worker/index.js`'s `namesFile`, and a login page must never reach the cache (a guard plugin, run and proven here, covers a same-origin login page and a cross-origin redirect). (3) Every pen kind restores after a reload (code and tests, plus a production-build run for the batch pen), but a pen that is open and clean is not kept and comes back closed: that is the one gap, and it is a choice for Mark, not a defect (Q2). (4) The spike host needs a second Worker, and the current deploy token cannot create one; `deploy.mjs` and `hosting-repo.test.js` both pin one hostname, so the spike needs its own config file and its own small deploy script.

**Primary recommendation:** Add `vite-plugin-pwa@2.0.0` with `strategies: 'injectManifest'`, `registerType: 'prompt'`, `useCredentials: true`; write `app/sw/sw.js` (Workbox precache, a navigation matcher that mirrors the Worker, a fetch guard plugin, a `SKIP_WAITING` message handler, no `skipWaiting`/`clientsClaim` at install); register through `useRegisterSW` with `onNeedReload` supplied; make Update run `flush (awaited) -> updateServiceWorker() -> on controlling: flush again -> reload`; build the spike host as a separate Worker with its own config and deploy script, and run the device spike as plan 1.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Precache and offline navigation | Browser (service worker) | CDN / Static (serves the files) | The worker answers navigations from its own cache; the Worker only serves files when online. |
| "What is an app route" rule | API / Backend (`worker/index.js` `namesFile`) | Browser (service worker matcher) | Two copies of one rule; a parity test keeps them equal (Q4). |
| Refusing `/api/` and `/cdn-cgi/` | Browser (worker does not answer them) | API / Backend (Worker 404 for a file shape) | Access answers `/cdn-cgi/access/*` at the edge; the worker must let the browser reach it. |
| Login (Access) | CDN / Static (Cloudflare edge) | — | Phase 14. The worker must stay out of its way. |
| New-build offer state | Browser (React: Shell) | Browser (service worker lifecycle) | `waiting` is worker state; the offer is UI state derived from it. |
| Kept-draft flush before reload | Browser (React hooks) | Database / Storage (IndexedDB `drafts`) | The writer holds the pending record; the store holds the committed one. |
| Asking the browser to keep storage | Browser (`navigator.storage`) | — | Browser decision; the app asks and reads. |
| Home Screen advice visibility | Browser (client detection) | — | Depends on `navigator.standalone`, platform and width only. |
| Spike host | CDN / Static (second Worker, route, Access app) | Mark (dashboard) | Separate Worker so nothing sticks on `sprinkl.es`. |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| vite-plugin-pwa | 2.0.0 | Builds `sw.js` from a hand-written source, injects the precache manifest, emits the web manifest, provides `virtual:pwa-register/react` | Locked by the roadmap. Run here with Vite 8.2.2 (peer range `^8.0.0`): builds, writes into `--outDir`. `[VERIFIED: npm registry; built in this session]` |
| workbox-build | 7.4.1 | Used by the plugin's `injectManifest` step (peer dependency) | Required by the plugin. `[VERIFIED: npm registry; peerDependencies of vite-plugin-pwa@2.0.0]` |
| workbox-window | 7.4.1 | `Workbox` class behind the register module (peer dependency); shipped in the app bundle as its own 5.6 kB chunk | Required by the plugin. `[VERIFIED: npm registry; build output]` |
| workbox-precaching | 7.4.1 | `precacheAndRoute`, `cleanupOutdatedCaches`, `createHandlerBoundToURL`, `addPlugins` | The precache logic not to hand-roll. `[VERIFIED: npm registry; source read]` |
| workbox-routing | 7.4.1 | `registerRoute` | Matches navigations with a function. `[VERIFIED: npm registry]` |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| (none) | — | No icon generator: `@vite-pwa/assets-generator` is an optional peer; icons must be supplied as static files (Open Question 1). | — |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Workbox precaching in the worker | A dependency-free worker (about 80 lines over the Cache API) | Saves about 14 kB of `sw.js` (still needs `workbox-build` at build time for the manifest). Reimplements revision keys, atomic install, redirect copying and old-cache cleanup. Not recommended. |
| `registerType: 'prompt'` with `onNeedReload` | `autoUpdate` | Reloads under the maker. Forbidden by OFFL-02. |
| A separate spike Worker with its own config | A wrangler `env` block in `wrangler.jsonc` | `hosting-repo.test.js` pins the committed config to exactly the approved keys (`configProblems` reports "unexpected key"); an `env` block fails it. |

**Installation:**
```bash
cd app && npm install --save-exact vite-plugin-pwa@2.0.0 workbox-build@7.4.1 workbox-window@7.4.1 workbox-precaching@7.4.1 workbox-routing@7.4.1
```
Pin exactly, as `package.json` does for every dependency. `workbox-window` ships inside the app bundle, so `dependencies` fits (as `react` does); the rest are build-time. `npm install` added 308 packages (workbox-build's tree) and a build-time-only `glob@11.1.0` deprecation and `npm audit` moderate finding that comes from `workbox-build`. `[VERIFIED: npm install and npm audit in a scratch copy]`

**Version verification:** `npm view vite-plugin-pwa version` returned `2.0.0`, published 2026-10-03; `workbox-*` 7.4.1 published 2026-05-04. `[VERIFIED: npm registry]`

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| vite-plugin-pwa | npm | 2.0.0 published 2026-10-03 (project long-established) | 7.9M/wk | github.com/vite-pwa/vite-plugin-pwa | OK | Approved |
| workbox-build | npm | 7.4.1 published 2026-05-04 | 12.9M/wk | github.com/googlechrome/workbox | OK | Approved |
| workbox-window | npm | 7.4.1 published 2026-05-04 | 13.0M/wk | github.com/googlechrome/workbox | OK | Approved |
| workbox-precaching | npm | 7.4.1 published 2026-05-04 | 13.2M/wk | github.com/googlechrome/workbox | OK | Approved |
| workbox-routing | npm | 7.4.1 published 2026-05-04 | 13.4M/wk | github.com/googlechrome/workbox | OK | Approved |
| workbox-core | npm | 7.4.1 published 2026-05-04 | 14.1M/wk | github.com/googlechrome/workbox | OK | Approved (transitive) |

`gsd-tools query package-legitimacy check --ecosystem npm ...` returned `OK` for all six; no `postinstall` script on any of the five direct packages (`npm view <pkg> scripts.postinstall` printed nothing). The names come from the project's own STACK.md research and from `vite-plugin-pwa@2.0.0`'s own `peerDependencies`, read from the tarball. `[VERIFIED: npm registry + package-legitimacy seam]`

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

## Architecture Patterns

### System Architecture Diagram

```
FIRST VISIT (connected)                         LATER OPENS (any connection)
------------------------                        -----------------------------
browser -> sprinkl.es (Access edge)             browser navigation, any app route
   |  no cookie -> 302 -> team login (PIN)         |
   |  cookie ok -> Worker (run_worker_first)       v
   v                                             SERVICE WORKER (fetch event)
index.html + /assets/*.js,css + /fonts/*           |- navigate + isAppRoute(path)?  -> precached /index.html  (no network)
   |                                               |- precached URL (js/css/font/manifest)? -> precache hit
   +-- main.jsx --> registerSW (prompt)            |- /cdn-cgi/*, /api/*, a file shape, any other request
        |                                          |        -> NOT answered: browser goes to the network
        v                                          |           (Access edge page, Worker 404, or offline error)
   sw.js installs: fetch every manifest entry      v
   (cookie sent; guard: same origin, right kind)  React app boots from IndexedDB (the device's own records)
        |  any entry fails -> install fails -> old worker stays
        v
   offlineReady

NEW BUILD
---------
page load / visibilitychange(visible) / online  --> registration.update()  (sw.js, cookie sent, revalidated)
        |  session run out: update() rejects (redirect to login is refused for a worker script) -> old worker stays, no offer
        v
   new worker installs, WAITS  --> onNeedRefresh --> Shell shows Update (width >= 724 only)
        v  maker presses Update
   1 busy "Updating"  2 await flushAllKeptDrafts()  3 updateServiceWorker() (SKIP_WAITING)
   4 'controlling' -> onNeedReload -> await flush again -> location.reload()
        v
   new build; pen comes back through useKeptDraft restore ("Draft kept. Cancel discards it.")
```

### Recommended Project Structure
```
app/
├── sw/
│   ├── sw.js            # the worker entry: no exports (a classic script)
│   ├── routes.js        # isAppRoute(pathname), precacheGuard(), pure, testable under node
│   └── routes.test.js   # parity with worker/index.js, guard cases
├── src/
│   ├── offline/
│   │   ├── persistence.js    # askToKeepStorage(), readKeptAnswer(): framework-free
│   │   ├── safariTab.js      # isSafariTab(), isIosHomeScreenCandidate(): pure over passed-in values
│   │   └── registerSw.js     # the one importer of virtual:pwa-register/react (mocked in tests)
│   └── ui/
│       ├── useNewBuild.js    # offer state + the Update sequence
│       └── library/BarButton.jsx, BarButton.css   # decision 41
├── scripts/deploy-spike.mjs, deploy-spike.test.mjs  # spike host only
├── wrangler.spike.jsonc     # spike host only
├── spike/probe.html         # staged into the spike build by deploy-spike only, never in app/dist
└── tests/stubs/pwa-register-react.js   # vitest alias target
```
`srcDir: 'sw'` is required: the plugin's default is `public` (`srcDir = "public"` in `resolveOptions`, read from the package), so the default would look for `app/public/sw.js`. `[VERIFIED: vite-plugin-pwa@2.0.0 dist/index.js]`

### Q1. vite-plugin-pwa 2.0.0 with Vite 8.2.2, injectManifest (verified against the package and a build)

Real option names, read from `dist/index.js` and `types` in the 2.0.0 tarball and exercised by a build in a scratch copy of `app/` (nothing under `app/` was touched):

| Option | Value to use | Evidence |
|--------|--------------|----------|
| `strategies` | `'injectManifest'` | `useInjectManifest = strategies === "injectManifest"` |
| `srcDir` / `filename` | `'sw'` / `'sw.js'` | `swSrc = resolve(root, srcDir, filename)`; `srcDir` default is `"public"` |
| `registerType` | `'prompt'` (also the default) | `registerType = "prompt"` in the destructuring defaults |
| `injectRegister` | `false` | A `virtual:pwa-register` import makes `auto` resolve to no injected script anyway; `false` is explicit |
| `useCredentials` | `true` | Emits `crossorigin="use-credentials"` on the manifest link; observed in built `index.html` |
| `manifest` | the web manifest object | Emitted as `manifest.webmanifest`; the plugin adds it to the precache itself |
| `injectManifest.globPatterns` | `['**/*.{js,css,html,woff2}']` | Default workbox glob is js, css, html only, so the font would be missed; do not add `webmanifest` (the plugin adds it; adding it duplicates the entry harmlessly) |
| `injectManifest.injectionPoint` | default `self.__WB_MANIFEST` | Plugin default |
| `devOptions` | leave off | In `vite` dev the register module is a no-op (`dev/register.js` returns an empty function), so `npm run dev` never registers a worker |

How `sw.js` is emitted: the plugin runs a second Vite build of `sw/sw.js` (format `es`, `inlineDynamicImports`), renames `sw.mjs` to `sw.js`, then runs workbox-build's `injectManifest`. The result is one classic script with Workbox inlined and the manifest array where `self.__WB_MANIFEST` stood. Because the output is a classic script, the entry must not `export` anything (keep helpers in `sw/routes.js` and import them). The build prints `WARN inlineDynamicImports option is deprecated, please use codeSplitting: false`: noise from the plugin under Vite 8, not a failure. `[VERIFIED: build run, 7 precache entries, 918.9 KiB with the register chunk]`

`--outDir` works: `vite build --outDir <stage>/dist --emptyOutDir` (what `deploy.mjs` runs) wrote `sw.js` and `manifest.webmanifest` into that folder. `[VERIFIED: build run]`

Register module (React): `virtual:pwa-register/react` exports `useRegisterSW(options)` returning `{ needRefresh: [bool, set], offlineReady: [bool, set], updateServiceWorker }`; the options include the 2.0.0 addition `onNeedReload` ("Called when the service worker has taken control and the page would normally reload"). `updateServiceWorker()` posts `{type: 'SKIP_WAITING'}` to the waiting worker and resolves when the message is sent, not when the worker has taken over; the `controlling` event is what ends in `onNeedReload` (or, if none is passed, `window.location.reload()`). `registerSW` runs inside a `useState` initializer with `immediate: true` as the default. `[VERIFIED: dist/client/build/react.js, register.js, types/index.d.ts]`

The register call imports `workbox-window` dynamically, so the build gains `assets/workbox-window.prod.es5-*.js` (5.65 kB). The glob picks it up; no other chunk is lazy. `[VERIFIED: build output]`

Workbox modules the worker needs: `workbox-precaching` and `workbox-routing` (core and strategies come in transitively). Not dependency-free (see Alternatives).

### Q3. The flush, skip-waiting and reload order (Claude's Discretion)

What `useDraftWriter` exposes today (`app/src/ui/useKeptDraft.js`): `return { draftStoredRef, pendingDraftRef, draftTimerRef, endedRef, flushPendingDraft, discardDraft, endDraft, resumeDraft };` (line 121). `flushPendingDraft` (lines 45-54) returns nothing: it clears the timer, takes `pendingDraftRef.current`, and starts `Promise.resolve().then(() => repository.saveDraft(record)).catch(() => {})` without handing the promise back. It does nothing when `endedRef.current` is set (a final discard or an ending save is in flight). The writer lives in each page instance (RecipePage line 114 `const draftWriter = useDraftWriter(versionId);`, CreationPage line 199 `const writer = useDraftWriter(record.versionId, creationKind);`), while Update lives in Shell, which cannot reach those refs. The existing page-away flush is `pagehide` plus `visibilitychange` plus unmount (lines 421-432), commented "best effort at pagehide; IndexedDB may not finish before the page is gone".

Measured: with the batch pen open, `fill('first')`, wait 600 ms, `fill('second')`, then reload at once, the pen came back holding `first` in 12 of 12 runs (WebKit, Playwright, production build). So the `pagehide` flush does not save typing inside the debounce, and the awaited flush of D-05 is required. When reload came 1.5 s after the last typing, the latest text was restored with "Draft kept. Cancel discards it." `[VERIFIED: walk6/walk7 in this session; not the iPad]`

The change the phase must make: `flushPendingDraft` returns the `saveDraft` promise (or a resolved promise when nothing is pending), and each writer registers itself in a module-level set while mounted; export `flushAllKeptDrafts()` from `useKeptDraft.js` that awaits every registered flush (`Promise.allSettled`) and returns whether all succeeded. `saveDraft` is one readwrite transaction resolved after `tx.done`, so awaiting it means committed (repository.js, `saveDraft`).

Safe sequence (each piece below was exercised in the scratch build except the in-app flush, which does not exist yet):
1. Update pressed: set busy (label "Updating", `aria-busy`); ignore further presses (the library button drops `onClick` while busy).
2. `await flushAllKeptDrafts()`. If it reports a failed write, do not continue: leave the page as it is and return the button to rest (a failed write while the screen still holds the text is the safe side). Say nothing new unless Mark approves a line (Open Question 3).
3. `await updateServiceWorker()` (posts `SKIP_WAITING`). No `skipWaiting()` at install, no `clientsClaim`.
4. `onNeedReload` fires on `controlling`: `await flushAllKeptDrafts()` once more (covers typing during the hand-over), then `window.location.reload()`. Supply `onNeedReload` always; without it every other Sprinkles tab reloads itself the moment any tab takes the update.
5. If `controlling` does not arrive within a few seconds, return the button to rest and keep the offer (the worker may have been replaced again).

Other tabs: `controlling` fires in every open Sprinkles tab. With `onNeedReload` supplied, a tab that did not press Update stays as it is (no reload under its maker); its offer should then read as "take the new build now" (flush, reload; no `SKIP_WAITING` needed because the new worker already controls). Keep a `controlledByNew` flag in the hook for this. The 2.0.0 `onNeedReload` option exists for this case. `[VERIFIED: register.js source; single-tab sequence run]`

When the app checks for a new build (no timer): the browser already checks `sw.js` on each navigation to a page in scope. Add `registration.update()` on `visibilitychange` to visible and on `online`, with `.catch(() => {})` (it rejects when offline and when the session has run out), capturing `registration` from `onRegisteredSW(url, registration)`. This keeps within the policy page's own sentence ("opens Sprinkles, come back to it, come back online") and the milestone's no-timed-polling rule. A request for `sw.js` is the app fetched from its host, which the policy already covers. `[CITED: PrivacyPage.jsx; ASSUMED: that an iPad Home Screen app resuming from the background fires visibilitychange, to confirm in the spike]`

### Q2. D-05: does every pen kind restore after a full reload?

The store keeps one draft per version id, with a `kind` of `plan`, `record`, `amend` (a tasting is a section of the record draft or an `amend` opened with `amendOpener: 'record-a-tasting'`), `create` or `edit`. `[VERIFIED: draft.js header comment "Tasting is a section of the record draft, not a pen of its own"; draft.js `const KINDS = ['plan', 'record', 'amend', 'create', 'edit'];` and `const AMEND_OPENERS = ['correct', 'record-a-tasting'];`]`

| Pen | `kind` | Written (useKeptDraft.js) | Restored (useKeptDraft.js, then the pen's own) | Test proving a remount restore | Gap |
|-----|--------|---------------------------|-----------------------------------------------|-------------------------------|-----|
| A version's pen (Next version) | `plan` | 376-383, only when `isPenDraftDirty` | 321-322 `onRestorePlan(record.payload, record.penOpenedAt)` -> `useVersionPen.js` `restorePlan` (line 282-288) sets `mode` to `developing` | `RecipePage.drafts.test.jsx:320-349` | A clean open pen is not kept. Below 724 a plan draft is left shut (313-317); D-16 has no Update there. |
| Recording a batch | `record` | 384-394, only when `isDraftDirty` | 324-327 `onRestoreRecord(record)` -> `useBatchRecording.js:527-530` `restoreRecord` -> `useRecordDraft.js:188` | `RecipePage.drafts.test.jsx:537-556`; production build: restored in this session and by Sid's capture | A clean open pen is not kept. |
| Correct, and recording a tasting on a saved batch | `amend` | 384-394 with `amendBaseline` and `amendOpener` | 306-309 replaces the address with the batch's own, then 324-327 | `RecipePage.drafts.test.jsx:619-648`, `709-720` | An open tasting section with nothing typed is not ink (`recordDraft.js` comment above `isDraftDirty`). |
| Creation of a new recipe | `create` | 359-366: kept "until Cancel, even when every field is blank" | 319-320 `onRestoreCreate` (`CreationPage.jsx:272`) | `CreationFlow.test.jsx:740` "a direct visit or reload at /notebook/new with a kept draft announces it too" | None. Picker state (open, typed Name and Category) is page state and is not kept. |
| Edit of a saved first version | `edit` | 366: written only when different from `cleanPayload` | same path, `creationKind === 'edit'` | `EditFlow.test.jsx:433` "a reload with an edit kept restores its payload and announces Draft kept." | An untouched edit leaves no draft; the edit page is route-addressed (`/notebook/:recipeId/:versionId/edit`), so a reload reopens the same editor over the saved version. |

`DRAFT_KEPT_STATUS` is `export const DRAFT_KEPT_STATUS = 'Draft kept. Cancel discards it.';` (useKeptDraft.js:12). The tests above remount in jsdom over an in-memory IndexedDB; they are not a browser reload. The only pen run through a real reload on a production build is the batch pen (this session, and Sid's capture in `p15-capture.mjs`). `[VERIFIED: files read this session]`

Gaps this phase must close or accept, in order of weight:
1. **The flush is not reachable or awaitable** (Q3): required before the offer ships.
2. **A pen open with no ink does not come back.** The pen closes after Update; nothing is lost (there is no typed state), but "an open pen is still there" (success criterion 2) is not literally true for it. Recommendation: accept, and word the check as "a pen holding ink". Raise it with Mark as a one-line note on the plan, not a decision (Open Question 2).
3. **Not restored anywhere, by design:** scroll position, focus, expanded folds, the ingredient picker, the Search field's text, the Import error panel. None is a pen.
4. **Read-only reference:** `db.js` `blocking()` closes the connection and reloads old tabs on a database version bump ("up to the last 250 ms of typing can be lost", db.js:94-103). This phase bumps no version; Phase 16's STORE-06 pattern must not forget that this reload path has no flush.

### Q4. Fitting the worker to the Worker, the cache headers and the deploy

What the Worker answers (`app/worker/index.js`, read): `const STATIC_FOLDERS = ['assets', 'fonts'];` A request is "a file" when its first segment is `assets` or `fonts`, starts with `.`, or is a single segment ending in `.<ext>`; only when `ASSETS.fetch` returns 404 for a GET or HEAD with `Accept` containing `text/html` and a path that is not a file does the Worker answer the app page. Files live at the top level and under those two folders, so `sw.js`, `manifest.webmanifest` and `/assets/*` are files, and a new top-level folder in `app/public` must join `STATIC_FOLDERS`.

The service worker must hold the same rule. Run in this session against the local Worker (`wrangler dev`, no Access): with the matcher
```js
registerRoute(({ request, url }) => request.mode === 'navigate' && url.origin === self.location.origin && isAppRoute(url.pathname), createHandlerBoundToURL('/index.html'));
```
and `isAppRoute` returning false for `assets`, `fonts`, `api`, `cdn-cgi`, a dot-leading first segment, and a single segment with an extension:
- 14 route samples opened with the server down, each rendering the shell: `/`, `/notebook`, `/privacy`, `/components`, `/ingredients`, `/search`, `/kitchen`, `/recipe-book`, `/idea-log`, `/notebook/new`, `/notebook/olive-oil-ice-cream`, `.../print`, `.../edit`, `/recipe/foo`.
- `/nope.js`, `/assets/gone.js`, `/cdn-cgi/access/authorized`, `/api/x` and `/sw.js` were not answered by the worker (the browser tried the network and failed offline; online they reach the Worker and Access).
A default `NavigationRoute` has an allowlist of `/./` and no extension rule, so it would have answered all of those with the app page. `[VERIFIED: walk2/walk3 in this session]`

The 17 routes in `router.jsx` (read in full): `/`, `/notebook/new`, `/notebook/:recipeId`, `/notebook/:recipeId/:versionId`, `/notebook/:recipeId/:versionId/batch/:batchId`, `/notebook/:recipeId/:versionId/print`, `/notebook/:recipeId/:versionId/edit`, `/recipe/:id`, `/recipe/:id/batch/:batchId`, `/notebook`, `/recipe-book`, `/idea-log`, `/ingredients`, `/kitchen`, `/search`, `/components`, `/privacy`. One precached `index.html` plus the client router covers all of them; no per-route precache entries are needed. Every one, the print route and `/components` included, is a navigation to a non-file path, so the matcher answers it. `worker/index.test.js` already sweeps every route in `router.jsx` through the Worker with params set to `imported.v1`; add the same sweep through `isAppRoute`.

Headers. Cloudflare's asset service sends `Cache-Control: public, max-age=0, must-revalidate` and an `ETag` by default; `_headers` rules are not applied to Worker-built responses and with `run_worker_first` custom headers belong in the Worker `[CITED: developers.cloudflare.com/workers/static-assets/headers/]`. Observed locally: `sw.js`, `index.html` (after the redirect), `manifest.webmanifest` and `/assets/*` all carry `public, max-age=0, must-revalidate`; the Worker adds `no-transform` to HTML. So "served without caching" already holds. Recommendation: make it explicit and tested in the Worker (`/sw.js`, `/manifest.webmanifest` and HTML set to `no-cache` with the existing `no-transform`) so a later `_headers` file or dashboard rule cannot make `sw.js` cacheable; `worker/index.test.js` already has a fake `ASSETS` with a `cache` field to extend. Do not add `_headers`. Browsers also fetch the worker script bypassing the HTTP cache by default `[ASSUMED]`.

`/index.html` is a redirect: Workers assets default `html_handling` is `auto-trailing-slash` `[CITED: developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/]`, and locally `GET /index.html` answered `307` with `Location: /`. The precache entry `index.html` therefore follows a same-origin redirect on install; Workbox copies a redirected response before caching it (`copyRedirectedCacheableResponsesPlugin`, in `PrecacheStrategy`), which is what keeps the cached page usable for a navigation. A guard must therefore decide by the request's URL, not the response's (the response's URL is `/`). `[VERIFIED: curl on wrangler dev; workbox-precaching source; install run]`

What a worker sees of the login (run against a stand-in for Access that 302s to a different origin; WebKit via Playwright; real Access and the iPad are what the spike measures):

| Situation | Observed | Consequence |
|-----------|----------|-------------|
| Session run out, worker installed, navigate to an app route | Served from precache; the server saw no request | The shell opens with no login prompt; an expired session is invisible to the shell. |
| `registration.update()` with the session run out | Rejects: `SecurityError: Script .../sw.js load failed`; the old worker stays and keeps controlling | The "fail cleanly" case holds in WebKit against the stand-in. No offer is ever shown after the session lapses, until sign-in returns (Phase 17). |
| Navigation to `/cdn-cgi/access/authorized?x=1` with the worker installed | Not answered by the worker; reached the (stand-in) edge | The Access callback is not intercepted. |
| Install against a login: cross-origin 302 | Install fails (the fetch is a CORS failure); the old worker stays; cache unchanged | Safe by default. |
| Install against a login: a same-origin 200 login page | Without a guard, the login page is cached under the new revision's key (observed: a stray `index.html?__WB_REVISION__=...` entry). With the guard below: install fails, cache unchanged | The guard is cheap and closes "a sign-in page is kept and shown in place of the app" for success criterion 4. |
| Script `fetch('/api/ping', {redirect: 'manual'})`, session run out | Resolves with `type: "opaqueredirect"`, `status: 0` | Distinguishable from offline: |
| The same fetch with the server down | Rejects `TypeError: Load failed` | (input to SIGN-04; the iPad result is a spike item) |

Navigation requests have redirect mode `manual`, so a login redirect for a passed-through navigation is followed by the browser itself; the worker never has to handle it because it does not answer `/cdn-cgi/` or file shapes. A worker script request never follows a redirect (a redirect to the login makes `update()` fail), which is the safe failure.

Is the Access callback ever seen by the Worker? Access answers `/cdn-cgi/access/*` at the edge, ahead of the Worker (Phase 14's device sign-in completes with `run_worker_first: true`, `14-UAT.md`), but `namesFile('/cdn-cgi/access/authorized')` is `false`, so if a `text/html` navigation to a `/cdn-cgi/` path ever reached the Worker with a 404 from assets, it would answer the app page. Recommended hardening (small, testable): add `cdn-cgi` and `api` to the Worker's file shapes (`parts[0] === 'cdn-cgi' || parts[0] === 'api'`), so neither is ever answered with the app page; Phase 16 adds its `/api` branch before that fallback anyway. `[ASSUMED: that Cloudflare never routes /cdn-cgi/* to a Worker; the hardening makes this not matter]`

The deploy's checks that this phase touches:
- `scanDist` (deploy-checks.mjs): add a check that the build holds `sw.js` and that its precache list names index.html's script and stylesheet (the failure that would strand devices). It already scans `index.html` `src`/`href` and CSS `url()` for outside addresses; `<link rel="manifest" href="/manifest.webmanifest" ...>` passes. `sw.js` and the `workbox-window` chunk contain the text `https://bit.ly/wb-precache` inside a `console.warn` string only; `scanDist` does not scan JS for addresses, and a string is not a request.
- `outsideTargets` (deploy-checks.mjs): add `/sw.js` and `/manifest.webmanifest` as `kind: 'main'` targets so every deploy proves the new top-level files are behind the login (D-10). `deploy-checks.test.mjs:271-300` pins the target list and must change with it.
- `hosting-repo.test.js` line 114 "calls no network API in any non-test file under app/src" scans `app/src` only. The worker lives in `app/sw/`, outside it, so Workbox's `fetch(` in `sw.js` does not trip it; keep any code under `app/src` free of `fetch(`. Line 25-34 `EXPECTED_CONFIG` pins `wrangler.jsonc`: do not touch that file for the spike (below).
- Hosting config: `"assets": { "directory": "./dist", "binding": "ASSETS", "run_worker_first": true }` stays as is. `hosting-repo.test.js` rejects any extra assets key, `not_found_handling` included.
- The staged deploy copies only `wrangler.jsonc` and `worker/index.js` from the commit (deploy.mjs STAGE step); the Worker must stay a single file (no import from `sw/routes.js`). Parity between the two copies of the rule is a test, not shared code.

### Q5. The spike host (D-02, D-03): a second hostname

What exists: one Worker `sprinkles`, one custom domain `sprinkl.es`, one Access application (Phase 14.1). The deploy token is, per Mark's reading, "Workers Routes Write for sprinkl.es" and "Individual Workers Editor for workers > sprinkles" (14.1-dashboard-readings.md). That token cannot create a second Worker: creating one needs Admin at the Workers product scope, and an Editor scoped to a Worker cannot be scoped to one that does not exist yet `[CITED: 14.1-RESEARCH.md citing developers.cloudflare.com/workers/authorization/]`. So the spike host is a second Worker that Mark creates first.

Proposed shape (Claude's Discretion, for Mark to confirm):
- `app/wrangler.spike.jsonc`: same keys as `wrangler.jsonc` with `name: "sprinkles-spike"`, `routes: [{ "pattern": "try.sprinkl.es", "custom_domain": true }]`, `workers_dev: false`, `preview_urls: false`. A sibling file leaves `hosting-repo.test.js` untouched (it reads only `wrangler.jsonc`); add a test pinning the spike file the same way.
- `app/scripts/deploy-spike.mjs`: a separate command, not a flag on `deploy.mjs` (whose header says it "accepts no argument that skips anything"). It reuses `classifyOutside` and the pure helpers from `deploy-checks.mjs`, with its own Keychain item names. It builds from any branch, so the `main`/`origin` gates are replaced by: clean tree outside `.planning/`, the suite passes, no env files, the commit hash printed. This is the plan's proposal on the D-09 main-only gate; Mark confirms. It stages `spike/probe.html` into the spike's `dist` only.
- Outside targets for the spike: `https://try.sprinkl.es/`, `/notebook/x`, `/privacy`, `/sw.js`, `/manifest.webmanifest`, the build's script, `http://try.sprinkl.es/` (kind `http`), and the spike Worker's `workers.dev` and version addresses (kind `other`). Not `www.try.sprinkl.es`: the `www` targets expect a 301 to the apex, that host has no record and is outside the zone's one-level certificate, so it would fail for the wrong reason.

Mark's dashboard steps (hand steps, in order):
1. Create the Worker `sprinkles-spike` (Workers & Pages, a hello-world one). Settings > Domains & Routes: turn workers.dev and preview URLs off.
2. Cut a second API token in its own Keychain item: Editor scoped to Worker `sprinkles-spike` plus Workers Routes Write on the `sprinkl.es` zone only. Prefer this over widening the production token; delete it with the host. (Alternative: add the spike Worker to the existing token; it is one token to remove less but widens production's.)
3. Zero Trust > Access > Applications: a self-hosted application for the hostname `try.sprinkl.es` (no path), one Allow policy with Mark's email, One-time PIN only, application session duration 15 minutes. The dashboard offers durations "from immediate timeout to one month" `[CITED: developers.cloudflare.com/cloudflare-one/access-controls/access-settings/session-management/]`; the exact 15-minute label is `[ASSUMED]`. The hostname can exist before any DNS record (14.1-RESEARCH).
4. Flush the Mac's DNS cache before the first outside check on a brand-new name (the zone's negative TTL is 1800 s, 14.1-dashboard-readings.md).
5. Run `deploy-spike`; the custom domain and its DNS record are created by the deploy (Phase 14 and 14.1 evidence).
6. Run the device spike (below).
7. At the end: delete the custom domain, the Worker, the Access application, the token and its Keychain item.

Facts that shape the spike runs `[CITED: same Cloudflare page]`: an application session expiring while the global session (stored on the team domain, default 24 hours, settable 15 minutes to one month) is still valid is re-issued silently without a login, so a 15-minute application session on its own may not produce a "Sign in again" page; the script request is still redirected, which is what is being measured. "Revoke existing tokens" on the application ends that application's tokens; Users > Action > Revoke "can immediately revoke a single user session across all applications in your account", so the SIGN-06 hand run on the spike also signs Mark out of `sprinkl.es` on every device. Tell Mark before that run.

Device spike runs (plan 1; the instrument is a spike build with the real worker plus `probe.html`), per D-01: the login inside a Home Screen app (iPad, iPhone) and whether it returns to the app; `navigator.standalone`, `display-mode`, user agent and `persisted()` before and after `persist()` on each of: Mac Safari tab, iPad Safari tab, iPad Home Screen app, iPhone Safari tab, iPhone Home Screen app; a precache install and a worker update behind the real login; a worker update after the session has run out; the login return path with the worker installed; the manifest and `apple-touch-icon` loading behind the login (iOS may fetch them without the page's cookies); what `fetch(url, {redirect: 'manual'})` returns on iPad Safari for expired and for revoked sessions versus offline; whether a granted `persist()` is observable and whether the seven-day removal still applies (a week-long wait, or record as unresolved: `[CITED: webkit.org/tracking-prevention]` says the cap applies to script-writable storage and exempts Home Screen web apps; nothing found says whether `persist()` lifts it).

### Q6. `navigator.storage.persist()` and `persisted()`, and detecting a Safari tab on iPad or iPhone

| Browser | Behaviour | Source |
|---------|-----------|--------|
| Safari (macOS, iOS, iPadOS) | No prompt; the request is granted or refused by heuristics: "WebKit currently grants a request based on heuristics like whether the website is opened as a Home Screen Web App." | `[CITED: webkit.org/blog/14403/updates-to-storage-policy/]` |
| Safari on macOS 17 | WebKit bug 271401: `persist()` "always returns false", adding the site to the Dock did not change it; status NEW, last modified 2025-01-04; whether the stored state still changes is asked and unanswered | `[CITED: bugs.webkit.org/show_bug.cgi?id=271401]` |
| Chrome, Edge | No prompt; granted or refused from the user's history with the site | `[CITED: MDN Storage_quotas_and_eviction_criteria]` |
| Firefox | Shows a permission prompt to the user | `[CITED: same MDN page]`. This is not silent; "silently on every open" (D-10) holds for Safari and Chromium only. Whether Firefox re-prompts on every open after a refusal is `[ASSUMED]`. |
| Secure context only | `navigator.storage.persist` is unavailable over plain `http`, so the LAN preview answers "No answer" | `[CITED: MDN StorageManager/persist]` |
| Seven-day rule | WebKit deletes "all cookies created in JavaScript and all other script-writeable storage" (IndexedDB, service worker registrations and cache among them) "after 7 days of no user interaction"; scrolling is not interaction; "The first-party domain of home screen web applications is exempt"; Home Screen data is "kept isolated from Safari" | `[CITED: webkit.org/tracking-prevention/]` |
| `persist()` and the seven days | MDN: "The article doesn't say whether origins granted persistence are exempt from this rule." Unresolved, a spike item | `[CITED: MDN]`; matches sketch 020's "until the spike shows" |

Implementation shape (framework-free, `app/src/offline/persistence.js`):
```js
// persisted() first; ask only when it is false; read again. Never throws.
export async function askToKeepStorage(storage = globalThis.navigator?.storage) {
  if (!storage || typeof storage.persisted !== 'function') return 'no-answer';
  try {
    if (await storage.persisted()) return 'granted';
    if (typeof storage.persist === 'function') await storage.persist();
    return (await storage.persisted()) ? 'granted' : 'not-granted';
  } catch {
    return 'no-answer';
  }
}
```
Read `persisted()` again after `persist()` rather than trusting `persist()`'s return, because bug 271401 reports `persist()` false in a case where the stored mode is unknown. Call it from `main.jsx` without awaiting it (a first paint must not wait on a permission), and let the policy page read `persisted()` itself when it opens (the line "after the silent request on open", sketch 020), leaving the block out of the markup until that answer arrives.

The line's four states are fixed by sketch 020 (README table, words verbatim there). The "Safari tab" state overrides `persisted()`: it applies in a Safari tab on the Mac, iPad or iPhone whatever the answer.

Detecting "a Safari tab on the iPad or iPhone, not a Home Screen app". Pure function over passed-in values, so it tests under node:
- Standalone: `navigator.standalone === true`, or `matchMedia('(display-mode: standalone)').matches`. `navigator.standalone` is non-standard, WebKit on iOS and iPadOS: true for a Home Screen app, false in a Safari tab, undefined elsewhere `[CITED: web.dev/learn/pwa/detection]`. Safari 17 on macOS also has `navigator.standalone` (a W3C thread records Mozilla misdetecting Safari 17 Desktop as an iPad from `MacIntel` plus `'standalone' in navigator`), so the property alone does not say "iPad".
- iPad or iPhone: user agent matches `/iPhone|iPad|iPod/`, or an iPad in desktop-class mode (reports `MacIntel`) with `navigator.maxTouchPoints > 1`; a Mac reports 0 `[ASSUMED: the maxTouchPoints heuristic, not in a source read here; verify in the spike on the iPad, since Mark's iPad is the case that matters]`.
- Safari and not another iOS browser: exclude `/CriOS|FxiOS|EdgiOS/`. `[ASSUMED]` Whether a third-party iOS browser's tab is subject to the same seven-day cap is not established; the spike records the user agent.
So `isIosSafariTab = iosDevice && !standalone && !otherBrowser`, and "Safari tab" for the storage line is Safari on any Apple device and not standalone (`navigator.vendor` and the same exclusions `[ASSUMED]`). The Mac's Safari-tab state shows the storage line only, never the advice (D-11).

### Q7. The library pieces round 3 needs

Snapshots to cite: `.planning/sketches/020-offline-shell/README.md` (acceptance target; decisions and exact words), `update-offer.html`, `policy-storage-and-advice.html`, `home-advice-line.html`, and `.planning/sketches/018-control-library/round-3-amendment.html` with README decisions 41 to 43. Rules as written in `canvas-generators/p15.py` (`BARBTN_CSS`, `READ_CSS`, `HOME_RULE`); conformance is the board and the built app side by side, never prose.

Build list, library first (D-15, the Phase 14 D-19 pattern):
1. `app/src/ui/library/BarButton.jsx` and `BarButton.css` (decision 41): `button.sc-ring.sc-barbtn`, `type="button"`, literal `tabIndex={0}` after the prop spread, an icon `svg.sc-barbtn__icon` (aria-hidden), the caller's words, busy sets `aria-busy` and drops `onClick` (as the library `Button` does), no `disabled`, no `current`, `className` and `style` taken out. Rules per `BARBTN_CSS`, every value an existing token (no new token). Its box holds against `app.css`'s `button:hover` the way the library Button does (the second class-level `.sc-barbtn.sc-barbtn` rule restates border and padding).
2. `ReadingLayout.css` (decision 42, `READ_CSS`): `.sc-read .sc-body + .sc-advice`, `.sc-read .sc-steps + .sc-advice`, `.sc-read .sc-advice + .sc-advice` get `margin-top: var(--gap-m)`; `.sc-read .sc-advice + .sc-body` and `+ .sc-steps` get `var(--gap-s)`.
3. Arrival at a section (decision 43), in `PrivacyPage.jsx`: give the "What stays on this device" `Heading kind="section"` an `id` (`Heading` spreads `...rest`, so an `id` passes through); on mount, if `location.hash` names a section, focus that heading instead of the page title and let the focus scroll it under the sticky bar (`shell.css:70` `scroll-padding-top: var(--app-size-header-h);`). The board's link is `href="/privacy#what-stays"`; the heading stays out of the Tab order (`Heading` carries `tabIndex={-1}`).
4. Decision 15, brought forward: hover and pressed on Search, Import and Export in the bar. These are Shell's own `.shell__place` controls (existing stylesheet `shell.css`), which the frozen-list rules allow to carry element rules. The board's meaning: hover (fine pointer only, under `@media (hover: hover)`) takes `--app-surface-subtle`, pressed `--app-surface-pressed`, nothing changes at rest.
5. Home's foot (`home.css`, `HOME_RULE`): `.home__foot { display: flex; flex-wrap: wrap; column-gap: var(--gap-m); row-gap: var(--gap-l); }` (its margin stays).
6. `/components` (`ComponentsPage.jsx`, `ComponentsActions.jsx`) shows every library piece in its states (`CLAUDE.md`): add the Bar button there.

What `tabindex-scan.test.js` requires of the new files:
- `BarButton.jsx` holds a raw `<button>`: `SHARED_CONTROL_FILES` (tabindex-scan.test.js:37-43, currently `'ui/Button.jsx'`, `'ui/Checkbox.jsx'`, `'ui/Radio.jsx'`, `'ui/Select.jsx'`, `'ui/library/Button.jsx'`) must gain `'ui/library/BarButton.jsx'`, or the "raw buttons ... appear only in" test fails. That is an edit to a test file the plan must name.
- Any new `.jsx` outside `ui/library/` and not on `FROZEN_EXISTING_JSX` is "new": it may hold no raw control or heading, no react-router `Link`/`NavLink` and no old shared control import. `Shell.jsx`, `RecipeList.jsx`, `PrivacyPage.jsx`, `main.jsx` and `router.jsx` are frozen or already library-only, so they may import `BarButton`. A new `UpdateOffer.jsx` would be new and must take its button from the library. Put the offer's logic in a plain `.js` hook (`useNewBuild.js`), which the scan does not read.
- New stylesheets outside the library may select only by their own classes and may name no `sc-` class. `BarButton.css` is inside the library, so it is held by `library-source.test.js` instead: every selector part names an `sc-` class, hover only inside a top-level `@media (hover: hover)`, no `!important`, no literal length or colour, radii from the allowed set, focus ring in the ring's own tokens.
- Every link carries `tabIndex={0}` (the new Home line is a `TextLink`, which carries it).

### Q8. D-16: where the 724 boundary lives in the shell

- JavaScript: `useBelow724()` reading `export const BELOW_724_QUERY = '(max-width: 723.98px)';` (`useBelowDesktop.js:39`), imported by `Shell.jsx:5` and read at `Shell.jsx:279` (`const below724 = useBelow724();`). `RecipeList.jsx` already receives `below724` for Home.
- CSS: `shell.css:1141` opens `@media (max-width: 723.98px)`; inside it `.shell__tools > .shell__place { display: none; }` (shell.css:1285-1287) hides Search, Import and Export below 724.
- **Trap:** the Bar button carries no `shell__place` class, so that rule does not hide it. Update must be absent from the markup when `below724` is true (render `{offerWaiting && !below724 && <BarButton ...>}`), and the "Update ready." announcement must not be made below 724 either. Width-driven: a landscape iPhone at 724 or wider shows Update, as D-16's "below 724" says.
- The advice below 724 (iPhone upright) keeps the Add to Home Screen steps, leaves out Export and Import, and says the Home Screen app starts with the recipes Sprinkles comes with and this tab keeps its own: the advice component reads `useBelow724()`; the words are Sid's to redraw after decision 12 (no 393 board is drawn).
- The bar is not drawn on the print route: `print.css:853` `.shell:has(.print-route) .shell__head,` hides it in print.

### Q9. Test strategy: what can be tested where

| Layer | What | How |
|-------|------|-----|
| Vitest, node | `sw/routes.js`: `isAppRoute`, `precacheGuard` (over `Response` objects, available in Node 24); parity with `worker/index.js` over every route in `router.jsx` and every shape in the Worker's "missing file" cases; `persistence.js` with fake `storage` objects; `safariTab.js` with passed-in values; `deploy-checks`/`deploy-spike` pure functions with fakes (the existing `deploy.test.mjs` pattern) | `npm --prefix app test` (vitest, `environment: 'node'`, `vitest.config.js`) |
| Vitest, jsdom | The offer's state machine (`useNewBuild`): a stub for the register hook; flush order (flush before `updateServiceWorker`, second flush before reload, no reload when a flush fails, no reload in a tab that did not press Update); Shell renders Update only at 724 or wider, first in the tools, `aria-busy` while busy; `flushAllKeptDrafts` over two registered writers; the storage line's four states and its absence until the first answer; the advice's visibility function | The register module's import is isolated in `src/offline/registerSw.js`. `vitest.config.js` is separate from `vite.config.js`, so the plugin's `virtual:pwa-register/react` does not resolve under Vitest: alias it in `vitest.config.js` to `tests/stubs/pwa-register-react.js` (every existing `Shell*.test.jsx` renders Shell and would otherwise fail on the import), or `vi.mock` the one wrapper. |
| Source scans (Vitest) | `tabindex-scan.test.js` (add `BarButton.jsx` to `SHARED_CONTROL_FILES`), `library-source.test.js` (picks up `BarButton.css`), `hosting-repo.test.js` (spike config pinned; no `fetch(` added under `app/src`), `worker/index.test.js` (cache-control for `sw.js`, `/cdn-cgi/`, `/api/` never the app page) | Existing files, extended |
| Playwright WebKit against a production build | Install and offline: kill the server (not `context.setOffline`, which makes every navigation fail in WebKit with "WebKit encountered an internal error", worker or not); every route opens; missing files and `/cdn-cgi/` are not answered; update flow (waiting, offer, takeover without reload, reload on call); the pen restores after the reload; the guard against a cross-origin and a same-origin login; precache keys | A walk script like `14-worker-walk.mjs`, against `wrangler dev` (so the Worker's routing and the `/index.html` 307 are real), with a small Access stand-in in front. A service worker registers on `localhost` over http. `[VERIFIED: the whole list above ran in this session]` Not `vite dev`, and not `vite preview` alone (its fallback is not the Worker's). Playwright WebKit is not the iPad. |
| Mark's devices, hosted address (spike host first, then `sprinkl.es`) | Real Access: install behind the login, the run-out and revoked sessions, the login in a Home Screen app, manifest and icon behind the login, `persist()`/`persisted()` per browser, the seven-day question, criterion 2 on the device (open a pen, type, deploy a new build, take the update, see the pen with its text), Tab-walk of Update on the iPad (iPadOS 27 drops Tab from some controls; sketch 020 says it needs a walk) | Check rows on Mark's List, each step walked in WebKit first (`memory: verify-device-check-steps-before-handing-over`). LAN preview cannot test the worker (plain http: no `navigator.serviceWorker`, `navigator.storage` absent) but is fine for screens. |

Deploy and device ordering reminder: each wave's completion says whether its build is safe to deploy; the first build with a worker is the one that must not be wrong, since a worker that serves a broken shell can only be replaced by a new `sw.js`, which the page's own worker serves from cache first. Recovery path if one ships broken: the plugin's `selfDestroying` option emits a worker that unregisters itself `[VERIFIED: option read in plugin source]`; keep the build flag in mind, do not wire it until needed.

### Pattern 1: the worker (all pieces run in this session)

`app/sw/sw.js` (no exports):
```js
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL, addPlugins } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { isAppRoute, precacheGuard } from './routes.js';

addPlugins([{ fetchDidSucceed: precacheGuard }]);   // before precacheAndRoute
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
registerRoute(
  ({ request, url }) => request.mode === 'navigate' && url.origin === self.location.origin && isAppRoute(url.pathname),
  createHandlerBoundToURL('/index.html'),
);
// No skipWaiting() at install and no clientsClaim(): the page asks (OFFL-02).
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
```
`app/sw/routes.js` holds the pure parts: `isAppRoute(pathname)` (decode; `[]` is an app route; first segment `assets` or `fonts`, `api`, `cdn-cgi`, a leading dot, or a single segment with an extension is not) and `precacheGuard({ request, response })`:
```js
// fetchDidSucceed runs on the raw network response, before Workbox copies a redirected one.
export async function precacheGuard({ request, response }) {
  if (response.type !== 'basic' || new URL(response.url).origin !== self.location.origin) throw new Error('precache: not this origin');
  const wantsPage = new URL(request.url).pathname.endsWith('/index.html');   // decide by the request's URL: the response's is "/"
  const isPage = (response.headers.get('content-type') || '').startsWith('text/html');
  if (wantsPage !== isPage) throw new Error('precache: wrong kind of file');
  if (wantsPage && !(await response.clone().text()).includes('id="root"')) throw new Error('precache: not the app page');
  return response;
}
```
`[VERIFIED: ran with a cross-origin 302 login and a same-origin 200 login: install failed and the cache kept exactly the old entries; a valid update installed and took over]`. `self` is not defined under node: pass the origin in, or read `globalThis.location?.origin`, so the unit test can call it.

### Pattern 2: the config
```js
// app/vite.config.js
import { VitePWA } from 'vite-plugin-pwa'
VitePWA({
  strategies: 'injectManifest',
  srcDir: 'sw',
  filename: 'sw.js',
  registerType: 'prompt',
  injectRegister: false,
  useCredentials: true,
  manifest: { name: 'Sprinkles', short_name: 'Sprinkles', start_url: '/', scope: '/', display: 'standalone',
              theme_color: '#ffffff', background_color: '#ffffff', icons: [/* Open Question 1 */] },
  injectManifest: { globPatterns: ['**/*.{js,css,html,woff2}'] },
})
```
`theme_color` and `background_color` are literals in JSON, because a manifest cannot read a CSS custom property; `#ffffff` is `--app-background: #ffffff;` (tokens.css:332). The "every visual value reads a token" rule scans CSS and library files; the manifest is outside it. Record the exception in a comment and pin equality with a test that reads `tokens.css`.

### Pattern 3: the Update sequence in the hook (shape; the in-app flush does not exist yet)
```js
const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
  onRegisteredSW(_url, registration) { registrationRef.current = registration; },
  onNeedReload() { controlledRef.current = true; if (pressedRef.current) finish(); },   // never reloads on its own
});
async function press() {
  pressedRef.current = true; setBusy(true);
  const ok = await flushAllKeptDrafts();
  if (!ok) { pressedRef.current = false; setBusy(false); return; }
  if (controlledRef.current) return finish();      // another tab already took it
  await updateServiceWorker();                      // SKIP_WAITING; reload comes from onNeedReload
}
async function finish() { await flushAllKeptDrafts(); window.location.reload(); }
```

### Anti-Patterns to Avoid
- **`registerType: 'autoUpdate'`** or any `skipWaiting()` at install: reloads under the maker.
- **A default `NavigationRoute`**: answers `/cdn-cgi/` and file shapes with the app page.
- **`context.setOffline(true)` in Playwright WebKit** to test the worker: it breaks navigations that the worker would answer. Stop the server.
- **A runtime cache for `/api/` or any data request**: a second copy of the data (STACK.md); the worker registers no other route.
- **Reading the Update decision from the worker's lifecycle in two places**: one hook owns the offer.
- **Showing Update below 724 by relying on `.shell__place` CSS**: the Bar button is not hidden by it (Q8).
- **Adding an `env` block, `not_found_handling` or `vars` to `wrangler.jsonc`**: `hosting-repo.test.js` fails.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Precache with revisions, atomic install, old-cache cleanup, redirect copy | A Cache API loop in `install` | `workbox-precaching` (`precacheAndRoute`, `cleanupOutdatedCaches`) | A failed entry fails the install and the old worker stays; a redirected response is copied so it serves a navigation. Observed working here. |
| Registering the worker and the waiting/controlling events | Your own `navigator.serviceWorker` event wiring | `useRegisterSW` from the plugin's virtual module | Handles the `installed`/`waiting`/`controlling` cases, first install vs update, and cross-tab `controlling` (`workbox-window`). |
| The precache manifest | A script listing `dist` files | The plugin's `injectManifest` step | Revisions are content hashes; hashed `/assets/` files need none. |
| Detecting offline vs signed out | `navigator.onLine` alone | `fetch(..., { redirect: 'manual' })`: `opaqueredirect` vs `TypeError` | Observed here against the stand-in; the iPad answer is a spike item for SIGN-04, not this phase's UI. |
| Asking for persistent storage | A retry loop or a timer | One `persisted()`/`persist()` call per open | D-10 is per open, not timed. |

**Key insight:** the risky part of this phase is the edges between three systems (the worker, Access, the draft writer), not the worker itself; each edge above has a run behind it.

## Runtime State Inventory

Not a rename or migration phase. The nearest runtime state is new, not renamed: the worker registration, the Cache Storage entry `workbox-precache-v2-<scope>` and the device's IndexedDB. Taking an update never touches IndexedDB (the worker never reads it, D-05 and Context code insights). Clearing a site's data removes the registration, the cache and the records together (carried decision). None - verified: no existing registration, manifest or cache name in `app/` (`grep` shows no `serviceWorker`, `manifest` or `caches` use in `app/src`).

## Common Pitfalls

### Pitfall 1: the update reloads other tabs under their makers
**What goes wrong:** `controlling` fires in every Sprinkles tab; the register module's default is `window.location.reload()`.
**Why it happens:** the default `onNeedReload` is a reload.
**How to avoid:** always pass `onNeedReload`; keep a `controlledByNew` flag; that tab's Update becomes flush-then-reload.
**Warning signs:** a second tab reloads when the first presses Update.

### Pitfall 2: a reload inside the debounce loses the newest typing
**What goes wrong:** 12 of 12 runs lost the text typed in the last 250 ms before a reload.
**Why it happens:** `pagehide` starts an asynchronous IndexedDB write the page does not wait for.
**How to avoid:** the awaited `flushAllKeptDrafts()` before `SKIP_WAITING` and again before `reload()`.
**Warning signs:** a restored pen holding text one edit behind.

### Pitfall 3: the app page answers a file or the login callback
**What goes wrong:** `NavigationRoute`'s default allowlist matches everything; `/nope.js` and `/cdn-cgi/access/authorized` get `index.html`.
**How to avoid:** the matcher and parity test (Q4). Roadmap criterion 4.

### Pitfall 4: a login page cached as the app
**What goes wrong:** a same-origin 200 login page precached under a new revision key, then reused: `PrecacheStrategy` takes a cache hit before fetching, so a poisoned key would be served as that build's `index.html`.
**How to avoid:** `precacheGuard` (the page must contain `id="root"`; a non-page must not be HTML; only same origin). Cross-origin redirects already fail the fetch.

### Pitfall 5: `srcDir` defaults to `public`
**What goes wrong:** the plugin looks for `app/public/sw.js` and fails.
**How to avoid:** `srcDir: 'sw'`. `[VERIFIED: source]`

### Pitfall 6: exports in the worker entry
**What goes wrong:** the entry builds as an ES module; a trailing `export` is a syntax error in a classic worker.
**How to avoid:** helpers in `sw/routes.js`, no exports in `sw/sw.js`.

### Pitfall 7: an expired session is invisible, and no offer ever comes
**What goes wrong:** with the session run out the shell opens from cache with no login, and `registration.update()` fails (observed `SecurityError`), so a device never hears of a new build until it signs in again.
**How to avoid:** accept in Phase 15; Phase 17's SIGN-04 gives the "Sign in again" path. Do not add recovery code (STACK.md: "do not add code that tries to recover from it"). Say so in the plan so it is not read as a bug.

### Pitfall 8: the first page of a first visit is not controlled
**What goes wrong:** no `clientsClaim` means the worker controls pages from the next navigation, not the one that installed it (observed: `controller: false` then `true` after a reload).
**How to avoid:** this is what the roadmap's "cold start" means; the check "after one visit" must reload once. Do not add `clientsClaim` to "fix" it.

### Pitfall 9: Safari and the manifest and icon behind the login
**What goes wrong:** the manifest fetch without credentials is redirected to the login and ignored; `apple-touch-icon` and manifest icons may be fetched without the page's cookies on iOS.
**How to avoid:** `useCredentials: true` for the manifest (done); the icon question is a spike item. There are no icons in the repo at all (Open Question 1).

### Pitfall 10: Revoke signs Mark out of the real app
**What goes wrong:** Users > Action > Revoke revokes the user's session "across all applications".
**How to avoid:** warn Mark before the SIGN-06 spike run; use the application-level "Revoke existing tokens" for run-outs.

### Pitfall 11: a Firefox permission prompt
**What goes wrong:** D-10's "silently" does not hold in Firefox.
**How to avoid:** none needed if Mark uses Safari or Chromium; ask (Open Question 4).

### Pitfall 12: a stray cache entry after a failed install
**What goes wrong:** a half-finished install leaves entries keyed by the new revision in the shared cache; harmless (old worker keys differ) and removed by the next successful activate. Do not "fix" it; the guard prevents a bad one.

## Code Examples

### The registration wrapper (one importer of the virtual module)
```js
// app/src/offline/registerSw.js: the only file that names the virtual module (Vitest aliases it).
export { useRegisterSW } from 'virtual:pwa-register/react';
```

### Event checks, no timer
```js
useEffect(() => {
  const check = () => registrationRef.current?.update().catch(() => {});   // rejects offline and with the session run out
  const onVisible = () => { if (document.visibilityState === 'visible') check(); };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', check);
  return () => { document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('online', check); };
}, []);
```

### The flush registry (shape)
```js
// useKeptDraft.js, module level
const writers = new Set();
export async function flushAllKeptDrafts() {
  const results = await Promise.allSettled([...writers].map((flush) => flush()));
  return results.every((r) => r.status === 'fulfilled');
}
// inside useDraftWriter: flushPendingDraft() returns the saveDraft promise (or Promise.resolve());
// register on mount, delete on unmount.
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `registerSW` reloads on `controlling` | `onNeedReload` option hands the reload to the app | vite-plugin-pwa 2.0.0 | Makes OFFL-02 a hook, not a patch |
| Plugin `srcDir` default `public` | unchanged; set `srcDir` | — | Pitfall 5 |
| Vite 8 / rolldown: plugin prints an `inlineDynamicImports` deprecation | harmless in 2.0.0 | Vite 8 | Noise only |
| Safari `persist()` | Heuristic; bug 271401 on macOS 17 | 2024 | Storage line reports `persisted()`, not the request's result |

**Deprecated/outdated:** `registerType: 'autoUpdate'` (forbidden here); `onRegistered` in favour of `onRegisteredSW` (types mark it deprecated).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Real Access answers an unauthenticated script request with a redirect (never a same-origin 200) | Q4 | The guard covers it either way; the SIGN-04 input would differ. Spike. |
| A2 | `maxTouchPoints > 1` with `MacIntel` identifies an iPad in desktop-class mode; third-party iOS browsers excluded by `CriOS/FxiOS/EdgiOS` | Q6 | The Home Screen advice shows on the wrong device or not at all. Verify on Mark's iPad in the spike. |
| A3 | Whether Safari tabs on third-party iOS browsers are under the seven-day cap | Q6 | Words say "Safari"; wrong only for that case. |
| A4 | Firefox re-prompts on every `persist()` after a refusal | Q6 | Only if Mark uses Firefox. |
| A5 | Cloudflare never routes `/cdn-cgi/*` to a Worker | Q4 | None if the Worker hardening is built. |
| A6 | A 15-minute option exists for the Access application session | Q5 | The spike runs on the shortest offered value. |
| A7 | Deleting the custom domain removes its DNS record | Q5 | A stale record to remove by hand. |
| A8 | iPad Home Screen apps fire `visibilitychange` on resume | Q3 | Return-to-app checks would not run there; "opening" still checks. Spike. |
| A9 | iOS fetches the apple-touch-icon and manifest icons without the page's cookies | Pitfall 9 | If so, icons behind the login do not show on the Home Screen. Spike. |
| A10 | A plain reload does not activate a waiting worker (the standard lifecycle waits for all clients to close) | D-08 | The next open might start on the new build earlier than D-08 says; harmless. |
| A11 | Browsers fetch the worker script bypassing the HTTP cache by default | Q4 | The explicit `no-cache` in the Worker covers it. |

## Open Questions

1. **App icons.** Nothing in the repo is an icon (no `apple-touch-icon`, no favicon; Chrome's 404 for `/favicon.ico` is recorded in `14-UI-REVIEW.md`). A Home Screen app without one shows a screenshot or a letter on iOS, and a manifest without icons is not installable on Chrome. **DEFERRED to Mark's decide row `decide-manifest-and-icon`:** plan 15-05 Task 3 writes it (row 15 of 15-device-checks.md); plan 15-06 puts it to Mark at Task 2 and records his answer at Task 3; on `icon-first`, plan 15-09 waits for the icon (its precondition).
   - What we know: the manifest and the link tags are cheap; the artwork is not drawn.
   - What's unclear: whether Mark wants a drawn icon in this phase (Sid) or accepts the default for the spike.
   - Recommendation: spike without an icon; ask Mark with the decision-12 row; draw before the Home Screen advice ships if he says advise.
2. **A clean open pen.** Comes back closed after Update (no ink, nothing lost). Success criterion 2 says an open pen "is still there". Recommendation: accept and word the verification as "a pen holding ink"; note it to Mark. The alternative (keep clean pens) changes the kept-draft rules and the Escape rule (D-27) and is out of proportion. **DEFERRED to Mark's decide row `decide-clean-pen`:** plan 15-04 writes it (row 3), puts it to Mark at Task 2 and quotes his answer in 15-SPIKE.md at Task 3; plan 15-07 does not run until 15-SPIKE.md records `accept`, or `keep-clean-pens` with its gap plan built and approved by Mark.
3. **A failed flush.** Recommended behaviour is to stay put with the button back at rest, saying nothing new. Needs Mark's approval only if a line of words is added. **RESOLVED: carried by plan 15-07:** a failed flush returns the button to rest and leaves the offer, with no new words, so nothing waits on Mark; a takeover that does not happen within ten seconds is handled the same way.
4. **Which browser is "the Mac"?** The storage line, the Firefox prompt and bug 271401 differ. Ask once. **DEFERRED to Mark's decide row `decide-mac-browser`:** plan 15-04 writes it (row 2), puts it to Mark at Task 2 and quotes his answer in 15-SPIKE.md at Task 3; every Mac step in plan 15-05's rows uses the browser he names.
5. **The "Update ready." announcement.** Sketch 020 says it is polite and nothing else changes. `.page-status` in `PageNotice.jsx` is `role="status"` but is visible text with a five-second clear and is not drawn on a route that registers its own notice; the Shell's `refuseImport` routes through `pageNoticeRef.current ?? announceShellNotice`. A visually hidden polite region in the Shell is the cleanest reading of the board. Plan to decide; do not announce below 724. **RESOLVED: carried by plan 15-07:** a visually hidden polite region in the Shell, rendered at every width and empty until the offer shows at 724 and above; it does not route through the page notice.
6. **Manifest values.** `name`, `short_name`, `theme_color` and `background_color` are not on any board; propose `Sprinkles` and `#ffffff` (the app background token) for Mark's glance with the decision-12 row. **DEFERRED to Mark's decide row `decide-manifest-and-icon`:** plan 15-01 builds the proposed values (name and short name `Sprinkles`, both colours `#ffffff`, pinned to `--app-background` by a test); plan 15-05 Task 3 writes the row (row 15); plan 15-06 puts it to Mark at Task 2 and, only on `change-words`, changes `app/vite.config.js` and its test at Task 3.
7. **The spike token and Worker.** Second token (recommended) or widen the first; Mark's call. **DEFERRED to Mark's decide row `decide-spike-token`:** plan 15-04 writes it (row 1), puts it to Mark at Task 2, and at Task 3 quotes his answer in 15-SPIKE.md, keeps the matching version of row 4 (`todo-spike-worker-and-token`), and on `widen` sets `SPIKE_SITE.keychainToken` in `app/scripts/deploy-spike.mjs`.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | build, tests | yes | v24.21.0 (plugin needs >=20.19.0) | — |
| npm registry | installing the five packages | yes | 11.x behaviour (install-script warnings) | — |
| wrangler (local dev) | Worker walk against the build | yes | 4.169.0, `wrangler dev --local` ran | — |
| Playwright WebKit | worker and update walks | yes | playwright-core 1.63.0; `webkit-2359` installed | — |
| Cloudflare token and Keychain items | deploys | Mark's machine | — | — |
| Real iPad and iPhone, hosted address | spike and UAT | Mark | — | — |
| `~/.claude` GSD tools | package legitimacy | yes | — | — |

**Missing dependencies with no fallback:** none for planning. The spike needs Mark's dashboard steps (Q5) and devices.

## Test Strategy (requested; `workflow.nyquist_validation` is `false`, so no Validation Architecture section)

See Q9. Framework: Vitest 5.0.0, `npm --prefix app test` (quick: `npm --prefix app test -- sw/routes.test.js`). Wave 0 gaps: `sw/routes.test.js`, `src/offline/*.test.js`, `tests/stubs/pwa-register-react.js` plus the alias in `vitest.config.js`, the `SHARED_CONTROL_FILES` entry, the `deploy-checks`/`deploy-spike` tests, and a walk script under `.planning/phases/15-.../` (the Phase 14 pattern).

| Req | Behaviour | Test type | Command |
|-----|-----------|-----------|---------|
| OFFL-01 | every route answered from precache; a file shape and `/cdn-cgi/` are not | unit (`isAppRoute`, parity) + WebKit walk | `npm --prefix app test -- sw` + the walk |
| OFFL-02 | offer waits; flush before takeover; reload only on press | jsdom hook test + WebKit walk; Mark's device for criterion 2 | `npm --prefix app test -- useNewBuild` |
| OFFL-03 | four storage states; advice visibility | unit + jsdom; device for real answers | `npm --prefix app test -- offline` |
| Criterion 4 | sign-in, missing file, no login page cached | guard unit tests, Worker tests, spike on real Access | `npm --prefix app test -- worker` |

## Security Domain

`security_enforcement` is enabled in `.planning/config.json` (`workflow.security_enforcement: true`, ASVS level 1).

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no (Access does it) | — Phase 14. The worker must not store or answer a login page. |
| V3 Session Management | yes, at the edge | Access sessions; the worker never reads a cookie or header; update failures leave the old worker. |
| V4 Access Control | yes | the whole hostname is behind Access; new top-level files (`/sw.js`, `/manifest.webmanifest`) join the outside check. |
| V5 Input Validation | limited | the worker trusts no request body; `isAppRoute` decodes defensively (a bad escape answers false). |
| V6 Cryptography | no | none added. |
| V14 Configuration | yes | no secret in the bundle (`deploy.mjs` DIST scan); spike token in its own Keychain item, deleted with the host. |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| A login page cached and served as the app | Spoofing / Tampering | `precacheGuard`; Worker and worker never answer `/cdn-cgi/` |
| A broken worker that cannot be replaced | DoS | `sw.js` always revalidated; `selfDestroying` kill switch; spike host first |
| The worker making a request the policy page does not cover | Information disclosure | only same-origin precache fetches and `sw.js` update checks (the app fetched from its host); no runtime caching, no analytics, no beacon; `hosting-repo.test.js` scans `app/src`, add a scan of `app/sw/` for outside addresses |
| A stray `http` fetch of an outside URL in a Workbox string | — | `https://bit.ly/wb-precache` appears in Workbox's warning text in `sw.js`, not as a request; note it so a reviewer does not mistake it |
| Spike Worker left open | Exposure | its own outside check on every spike deploy; workers.dev and preview off; removed at the end |

## Project Constraints (from CLAUDE.md)

- Domain math stays in framework-free modules (`app/src/domain/`); every store access goes through `repository.js`; only `app/src/store/db.js` imports `idb`. The persistence and Safari-tab modules are framework-free and touch no store.
- Every visual value reads a CSS custom property from `tokens.css`; no literals in components or stylesheets. (The manifest's two colours are the one JSON exception; pin them to the token.)
- Notes and prose render as text; no `dangerouslySetInnerHTML`.
- Agent-facing prose, commit messages and browser-test input values are English.
- Device UAT is served from `build` plus `preview --host`, never the dev server; from this phase the worker needs HTTPS or localhost, so device checks of the shell use the hosted address.
- Only one Vite process per workspace.
- Every link carries a literal `tabIndex={0}`; every button, checkbox, radio and select renders through `ui/Button.jsx`, `Checkbox.jsx`, `Radio.jsx`, `Select.jsx` or, on a page new in v2.1, `ui/library/Button.jsx`; `tabindex-scan.test.js` enforces it. A page new in v2.1 takes every control and heading from `app/src/ui/library/`; classes prefixed `sc-`; no caller `className` or `style`; `/components` shows every piece.
- TypeScript is not adopted (the worker and helpers are `.js`).
- Surface structural choices (routing, state, build tooling, test framework) rather than assuming: the plugin and the worker are roadmap-locked; the spike host shape, the flush registry and the Vitest alias are choices to surface in the plan.
- GSD workflow: every edit under `app/` goes through a GSD command; this research edited nothing under `app/` (experiments ran in a scratch copy).
- Mark's List rows for the spike's device checks, one numbered step per line; the SIGN-06 revoke run needs an advance warning row.

## Sources

### Primary (HIGH confidence)
- `vite-plugin-pwa@2.0.0` tarball (`dist/index.js`, `dist/client/build/register.js`, `react.js`, `types/index.d.ts`), `workbox-precaching@7.4.1`, `workbox-window@7.4.1` sources: read this session.
- npm registry: versions, peer dependencies, publish dates, `scripts.postinstall`.
- `gsd-tools query package-legitimacy check`: six packages OK.
- Runs this session in a scratch copy of `app/` (Vite 8.2.2 build; `wrangler dev` 4.169.0; Playwright WebKit 1.63.0): install, offline, update, guard, debounce loss, restore.
- Repository files read in full or in the cited ranges (paths and lines above).
- https://webkit.org/blog/14403/updates-to-storage-policy/ , https://webkit.org/tracking-prevention/ (read via fetch).
- https://developers.cloudflare.com/workers/static-assets/headers/ , .../routing/advanced/html-handling/ , https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/session-management/ (read via fetch).
- https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist , .../Storage_API/Storage_quotas_and_eviction_criteria (read via fetch).

### Secondary (MEDIUM confidence)
- https://bugs.webkit.org/show_bug.cgi?id=271401 (persist() always false on macOS Safari 17; status NEW).
- https://web.dev/learn/pwa/detection (`navigator.standalone`), via web search summary.
- `.planning/research/STACK.md`, `PITFALLS.md`, `FEATURES.md`, `SUMMARY.md` (project research, 2026-11-28).
- `.planning/phases/14.1-.../14.1-RESEARCH.md` and `14.1-dashboard-readings.md` (token scopes, custom domain behaviour).

### Tertiary (LOW confidence)
- W3C thread on `navigator.standalone` in Safari 17 desktop (via web search summary only).
- Everything in the Assumptions Log.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH, built and run against Vite 8.2.2.
- Architecture (worker, offer sequence, guard): HIGH for WebKit-via-Playwright against a stand-in for Access; MEDIUM until the spike runs on real Access and the iPad.
- Draft restore: HIGH for code and tests; the production-build run covers the batch pen only.
- Safari storage behaviour: MEDIUM (documents, one open bug); `persist()` and the seven days unresolved.
- Spike host mechanics: MEDIUM (token and dashboard steps from Phase 14/14.1 evidence and Cloudflare docs, not run).
- Pitfalls: HIGH where observed, as marked.

**Research date:** 2026-12-05
**Valid until:** 2026-12-19 for the Safari and Cloudflare facts (fast-moving); the plugin and Workbox findings hold until the versions move (30 days).
