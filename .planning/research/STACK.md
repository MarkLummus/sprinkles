# Stack Research

**Domain:** Hosting an existing offline-capable React/Vite SPA on Cloudflare behind a login, with a central Cloudflare-held store that each device's IndexedDB copy syncs to (milestone v2.1, stack additions only)
**Researched:** 2026-11-28
**Confidence:** HIGH on Cloudflare products, limits and versions (official docs and npm registry read on 2026-11-28); MEDIUM on integration behaviour that no source exercises together (Access plus service worker plus iOS Safari, Cloudflare Vite plugin plus PWA plugin); LOW where flagged "UNVERIFIED".

Method note: Cloudflare pages were read with WebFetch on developers.cloudflare.com and cloudflare.com; package versions come from `npm view` on 2026-11-28. The GSD research-plan cache seam was not used. Anything the page did not state is marked UNVERIFIED rather than filled from memory.

## Verdict

1. **Host as one Cloudflare Worker with static assets, not Pages.** The Worker serves `dist/` and a small `/api/*` sync API. One deployable, one address, one `wrangler.jsonc`.
2. **Store in D1** (one table of JSON records plus a monotonic change sequence). Not KV, R2 or Durable Objects.
3. **Login with Cloudflare Access (Zero Trust Free, email one-time PIN)**, and have the Worker verify the Access JWT itself with `jose`. No app-level auth code, no passwords, no auth library. Users are added later by adding emails to a policy; data is keyed by the verified email/subject.
4. **Sync is hand-rolled** inside the repository seam: a local outbox plus a server change log, push then pull, run from the page (not the service worker). No sync library fits this stack (table below).
5. **Offline shell via a service worker** generated with `vite-plugin-pwa` in `injectManifest` mode (Workbox precache, navigation fallback, `/api/*` never cached).
6. **Deploy from `main` with Workers Builds** (Git integration), build root `app`. GitHub Actions is the fallback.
7. **Tests:** keep the existing Vitest 5 suite untouched; add a second Vitest project for the Worker using `@cloudflare/vitest-plugin` (the successor to `@cloudflare/vitest-pool-workers`, which does NOT support Vitest 5).

Runtime dependencies added to the browser bundle: **none** (the service worker's Workbox modules are bundled into `sw.js`, not the app). Runtime dependency added to the Worker: **`jose`** only.

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Cloudflare Workers + static assets | `compatibility_date` = date you write the file | Hosts `dist/` and the `/api/*` Worker at one address | Cloudflare's own Pages page says "For new static sites and full-stack applications, start with Cloudflare Workers." Static asset requests are "free and unlimited" on the Free plan; only Worker invocations (the `/api` calls) count against 100,000 requests/day. A Worker can sit behind Access with one toggle (see login). Pages has no Vite plugin, no Cron Triggers, no Workers Logs. Source: workers/platform/pricing, pages, static-assets/migration-guides/migrate-from-pages. HIGH |
| `wrangler` | 4.169.0 (needs Node >=22.12; local Node is 24.21, Workers Builds default is 24.22.1) | Deploy, D1 migrations, secrets, local runtime | The only supported CLI. `wrangler.jsonc` is the format Cloudflare recommends for new projects. HIGH |
| `@cloudflare/vite-plugin` | 1.70.2 (peer `vite ^6.1 \|\| ^7 \|\| ^8`, `wrangler ^4.168`). Do not use the 2.0.0-rc.x tag. | Runs the Worker inside the Vite dev server and `vite preview` (workerd), builds client and Worker together | One process serves the SPA and `/api` same-origin in dev and in the device-UAT preview, matching the existing "one Vite process per workspace" rule. `assets.directory` is filled in automatically. Fallback if it fights the PWA plugin: skip it, build the SPA with plain `vite build`, point `assets.directory` at `./dist` and run `wrangler dev` for the Worker. MEDIUM (plugin works with Vite 8 per peer range; LAN `preview --host` with the Worker not exercised) |
| Cloudflare D1 (SQLite) | n/a | Central store: one `records` table, one change sequence per user | Free plan: 5 million rows read/day, 100,000 rows written/day, 5 GB total storage, 10 databases; 500 MB per database; 2 MB max row; 50 queries per Worker invocation (a `db.batch()` counts as one). A batch is a transaction that rolls back whole on failure, which is exactly the atomic push the sync needs. Time Travel restores any minute in the last 7 days on Free. Source: d1/platform/pricing, d1/platform/limits, d1/worker-api/d1-database, d1/reference/time-travel. HIGH |
| Cloudflare Access (Zero Trust Free) | Free plan: "50 users", $0, no time limit | Login in front of the whole Worker, assets included | Edge-enforced before the Worker runs, so the app code and the data are private; one-time PIN by email needs no identity provider; "Cloudflare only sends the email if the user is allowed by an Access policy." Inviting a person later = add their email to the policy. Worker-level protection (added 2026-08-14) covers the workers.dev hostname, routes and custom domains together. Source: cloudflare.com/plans/sase-zero-trust.md, workers/configuration/cloudflare-access, one-time-pin. HIGH on the facts; UNVERIFIED that Worker-level Access works on the Free Zero Trust plan without a payment method on file (no page says either way; try it in Phase 1). Fallback documented on the same page: a hostname-based self-hosted Access application for the workers.dev hostname |
| `jose` | 6.2.18 | Verify `Cf-Access-Jwt-Assertion` in the Worker | Cloudflare's own validation example uses `jose` (`createRemoteJWKSet` + `jwtVerify`) and says to check `iss` (team domain), `aud` (application AUD tag), `exp`, `nbf`. Needed because the Worker must not trust a header it cannot verify, and because `ctx.access` is not available to a Worker that has static assets ("the router does not pass `ctx.access` to the user Worker"). Access rotates signing keys about every 6 weeks, so use the remote JWKS, never hard-coded keys. Source: access-controls/.../validating-json, workers/configuration/cloudflare-access. HIGH |
| `vite-plugin-pwa` | 2.0.0 (peer `vite ... ^8.0.0`, `workbox-build ^7.4.1`, `workbox-window ^7.4.1`) | Build the service worker, inject the precache manifest | `strategies: 'injectManifest'` lets us write a ~40-line `src/sw.js` that precaches the build, serves `index.html` for every navigation except `/api/*`, and never caches the API. Vite 8 support arrived in 1.3.0 (2026-05-05); 2.0.0 (2026-10-03) only changed peers/docs/publishing per its release notes. MEDIUM (not exercised beside the Cloudflare plugin) |
| `workbox-precaching`, `workbox-routing` | 7.4.1 | Inside `sw.js` | `precacheAndRoute(self.__WB_MANIFEST)`, `NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/^\/api\//] })`. HIGH |
| `@cloudflare/vitest-plugin` | 1.10.0 (peer `vitest ^4.1.0 \|\| ^5.0.0`) | Run Worker tests in workerd with a real local D1 | The page states "Vitest 5 requires `@cloudflare/vitest-plugin` 1.4.0 or later." The older `@cloudflare/vitest-pool-workers` (latest 0.23.0) peers `vitest ^4.1.0` only and would force a downgrade of the 4,708-test suite. Provides `readD1Migrations`, `applyD1Migrations`, `reset()`, `exports.default.fetch()`. HIGH |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `workbox-window` | 7.4.1 | Register the service worker and show "update ready" | Use with `registerType: 'prompt'`. A silent auto-update that reloads mid-pen is worse than a one-line banner; drafts survive, but the maker should choose the moment. Web copy follows the plain-words rule. |
| `fake-indexeddb` | 6.2.5 (already installed) | Test the client sync engine against the real repository code | Sync engine tests run in the existing node environment against an in-memory fake server (a plain function), so the browser side needs no Worker pool. |
| `@cloudflare/workers-types` | not installed | Types | Not needed: no TypeScript. It is an optional peer of `wrangler` (`peerDependenciesMeta` confirms optional). |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| `wrangler d1 migrations create/apply` (`--local`, `--remote`) | Versioned SQL for the central schema | Apply is rolled back whole if a migration fails and skips the prompt in CI. Put SQL in `app/migrations/`. Run `apply --remote` in the deploy command, before `wrangler deploy`. |
| `access.dev` block in `wrangler.jsonc` | Simulate a signed-in user under `wrangler dev` / the Vite plugin | Per the Access-for-Workers page it takes an `aud` and an optional `identity`. With the Worker verifying the JWT itself, local dev also needs a bypass (an env flag that accepts a fixed dev identity only when `env.DEV === 'true'`, absent in production) or a locally signed test JWT. Decide in Phase 1. |
| Workers Builds (Git integration) | Build and deploy on push to `main` | See "Deploy" below. |
| `.wrangler/` | Local D1 state | Add to `.gitignore`. |

## Cloudflare free-tier budget for one maker (verified numbers)

| Resource | Free limit | Expected use | Verdict |
|----------|-----------|--------------|---------|
| Worker requests | 100,000/day (static assets do not count) | A few hundred `/api` calls/day (sync on open, on regaining connection, after a save) | Fine, about 0.5% |
| Worker CPU | 10 ms per invocation | JWT verify (JWKS cached in the isolate) plus JSON parse of a few records | Fine; the first full pull of a few hundred records should be measured once, and paged (e.g. 200 records per page) |
| Subrequests | 50 per request | JWKS fetch only | Fine |
| D1 rows written | 100,000/day | A save writes the record row plus its index entries and a counter row | Fine; assume 3 to 4 row-writes per record write (index writes counted per docs wording, UNVERIFIED) |
| D1 rows read | 5,000,000/day | Pull is `WHERE user_id = ? AND seq > ?` on an index, so it reads only new rows | Fine, but an unindexed scan would still be about 2,000 rows per call; index it |
| D1 size | 500 MB per database (page also lists 5 GB total) | Recipes, versions, batches as JSON; kilobytes each | Fine |
| D1 row | 2 MB max string/BLOB/row | A version with rows and steps is tens of KB | Fine; reject bodies over 1 MB in the Worker |
| Static assets | 20,000 files, 25 MiB per file | About 10 files, a 705 KB JS bundle | Fine |
| Workers Builds | 3,000 build minutes/month, 20 minute timeout, 1 concurrent build | One build per push to `main` | Fine |
| Zero Trust | 50 users | 1 | Fine |

Limits reset at 00:00 UTC; at the limit operations fail with an error (Workers: error 1027 on the request cap). One maker cannot realistically reach any of these. KV (1,000 writes/day free, eventual consistency "up to 60 seconds or more") and R2 are not needed.

## Data store choice against this record shape

The records are few, small JSON documents (recipes, versions, batches with the tasting and amendment list embedded in the batch, kept drafts that never leave the device, seed tables that ship in the build). Reads are "everything since sequence N for this user". Writes are small batches.

| Option | Fit | Why / why not |
|--------|-----|---------------|
| **D1 (recommended)** | Best | Relational enough for a change log (`seq`, `rev`, `deleted`), transactional `batch()`, inspectable in the dashboard and by `wrangler d1 execute`, 7-day Time Travel on Free, migrations. One primary, so no read-your-writes surprise for one maker; the Sessions API is only needed for read replication, not needed here. |
| Durable Objects (SQLite) | Possible, more than needed | Free plan allows SQLite-backed DOs only (100,000 requests/day, 13,000 GB-s duration, 5 million rows read, 100,000 rows written, 5 GB total). A Durable Object per user would give single-writer ordering and WebSocket push to open devices. The brief asks for sync when the connection returns, not live push, so this buys a feature nobody asked for. The limits page contradicts itself on the Free per-object storage cap (10 GB table vs "1 GB on the Free plan" in the FAQ), another reason to avoid depending on it. Revisit only if live cross-device updates are wanted. |
| KV | No | 1,000 writes/day free and eventual consistency make a change log unreliable. |
| R2 | No (backups only) | Object storage, no queries. Export already exists in the app. |

Sync data model, kept deliberately generic so the domain never leaks into the Worker:
`records(user_id, store, id, rev, seq, deleted, body_json, updated_at, PRIMARY KEY(user_id, store, id))` plus index `(user_id, seq)` and a per-user counter row. The Worker validates only the envelope (store name in an allow-list of `recipes`, `versions`, `batches`; id string; size cap). It does not re-implement domain rules. Seed tables (`library`, `machines`, `styles`, `scales`, `problems`) and `drafts` are not synced: they ship in the build or stay on the device.

## Login: Access versus app-level auth

| Criterion | Cloudflare Access (recommended) | App-level auth (e.g. Better Auth 1.7.29 on D1, or passkeys via `@simplewebauthn/server` 14.1.0) |
|-----------|--------------------------------|------------------------------|
| Code to write and secure | A policy in the dashboard plus about 30 lines of JWT verification | Sessions, cookies, CSRF, account recovery, email delivery for codes or links, rate limiting |
| Invite someone later | Add an email to the policy | Build an invite flow |
| Protects the app shell too | Yes, edge-enforced, nothing is served without a session | Only if the Worker runs first for every request, which spends the 100,000/day request budget on every asset |
| Offline behaviour | See pitfall below: the session expires and the sync call must handle it | Cleaner: a plain 401 JSON the app understands |
| Cost | $0 up to 50 users | $0 but all of the maintenance is yours |

Recommendation: Access. App-level auth is the better answer only if Access cannot be enabled on the free plan for a Worker (Phase 1 check) or if the offline re-login behaviour proves unworkable on iPad.

Per-user separation for the "invited people later" requirement needs no extra product: the Worker derives `user_id` from the verified JWT (`sub`, with `email` for display) and every query is scoped by it. One maker this milestone, many later, same schema.

Integration facts that shape the client (all from the Access docs unless marked):
- The validated token arrives in `Cf-Access-Jwt-Assertion`. Validate that header, not the `CF_Authorization` cookie.
- The cookie lives 24 hours if no session duration is set. The configurable range was not stated on a page I could read (the session-management URL returned 404): UNVERIFIED; set the longest allowed in the dashboard.
- With static assets, the Worker should run first only for `/api/*` (`run_worker_first: ["/api/*"]`). `_headers` rules do not apply to Worker-generated responses, so the Worker sets its own `Cache-Control: no-store` on API responses.
- Expired session while offline-first: the app shell comes from the service worker cache and opens without ever touching Access. The first sync call after expiry hits Access, which redirects to `<team>.cloudflareaccess.com`. A `fetch` to that cross-origin login fails with a CORS error; Cloudflare's pages do not say what status or redirect a script `fetch` gets, so treat this as UNVERIFIED and test it. A real-world report (Gramps Web, a PWA behind Access) shows exactly this failure: a blank page when a service worker served stale shell and the manifest and scripts were redirected to the login page. Design: send sync requests with `redirect: 'manual'` and `Accept: application/json`, treat any opaque redirect or network-looking failure with a good `navigator.onLine` as "signed out", and offer a "Sign in again" link to a non-precached, non-API-cached path that is a top-level navigation (for example `/api/session`, which the Worker answers with a 302 to `/` after Access has authenticated it). Add `/api/` to the service worker navigation denylist so that navigation reaches the network.
- The web manifest is fetched without credentials unless the link says otherwise: use `<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials">` or the manifest request is redirected to the login page and blocked. (General web behaviour, MEDIUM; the Gramps report shows the symptom.)
- Service worker script updates are fetched same-origin with cookies. When the session has expired the update fetch fails and the old worker keeps running. That is the safe failure; do not add code that tries to recover from it.
- iOS Home Screen web apps keep their website data separate from Safari (WebKit tracking-prevention page), so a Home Screen install needs its own Access login. Whether the Access email-PIN flow completes inside a standalone Home Screen app on iPadOS/iOS is UNVERIFIED; test before recommending Add to Home Screen to Mark.

## Offline: service worker and iOS Safari

What exists today: no service worker, no manifest. What to add:

| Piece | Choice | Why |
|-------|--------|-----|
| Precache | Workbox precache of the built files (about 705 KB JS, 122 KB CSS, 56 KB fonts, `index.html`) | The whole app opens with no connection. About 0.9 MB. |
| Navigations | `NavigationRoute` to the precached `/index.html`, denylist `/api/` | react-router uses `createBrowserRouter`, so every path must return the shell. Workers static assets does the same online via `not_found_handling: "single-page-application"` (returns 200 with `index.html`). |
| API | Network only, never cached by the service worker | The IndexedDB copy is the offline copy; a second cache of API responses is a second source of truth. |
| Sync trigger | In the page: on boot, `online`, `visibilitychange` to visible, and a debounce after local writes; `navigator.locks` to keep two tabs from syncing at once | iOS Safari does not support the Background Sync API or Periodic Background Sync (caniuse, via search, MEDIUM). Do not design anything that depends on a service-worker `sync` event. |
| Update policy | `registerType: 'prompt'` | Same reasoning as the existing `blocking()` handler in `db.js` that reloads old tabs: control when the page reloads. |
| Persistence | Call `navigator.storage.persist()` once and record the answer | WebKit "grants a request based on heuristics like whether the website is opened as a Home Screen Web App" (webkit.org storage policy). Browser origin quota is up to 60% of disk. |
| Eviction | Safari deletes script-writable storage (IndexedDB, service worker registrations and cache) after 7 days with no user interaction on the site; Home Screen web apps are exempt (webkit.org/tracking-prevention). | This is the real offline risk for a device left unused for a week: the local copy and the offline shell are gone, and any unsynced change goes with them. The central store makes the loss recoverable, so sync early and often, show "not yet saved to the central store" in the UI, and make the first thing a freshly wiped device does a full pull. |

## Offline-first sync: hand-rolled change log, not a library

| Option | Version | Verdict | Reason |
|--------|---------|---------|--------|
| **Hand-rolled outbox plus change log (recommended)** | none | Use | Fits the repository seam: every write already goes through one module, often in one multi-store transaction (`createRecipeWithVersion`, `saveFirstVersionOver`, `importAll`). Marking the record dirty in the same transaction is the only way to avoid "saved locally but never queued". About 150 lines in the Worker and a few hundred in `store/`. The data is immutable-heavy, so a general merge engine buys little. |
| Replicache | 15.3.0 | No | Maintenance mode ("no new features are being added"; Rocicorp moved to Zero). Replaces idb with its own store and rewrites every write as a named mutator. |
| Zero | 1.12.0 | No | Needs Postgres and a long-running `zero-cache` server; cannot run on Workers Free. |
| PowerSync | `@powersync/web` 2.7.0 | No | Needs the PowerSync service plus a Postgres, MongoDB or MySQL source; data would not be Cloudflare-held. |
| Dexie Cloud | `dexie-cloud-addon` 4.4.16 | No | Hosted by Dexie (the central store would not be on Cloudflare, contradicting the decision); replaces idb with Dexie; TRUST-01 would need a second provider's policy. |
| ElectricSQL | `@electric-sql/client` 1.5.28 | No | Read-path sync from Postgres only. |
| Yjs / Automerge | 13.6.33 / 3.5.0 | No | CRDT documents would replace plain records; version immutability, export/import, the Sheet-code rule and as-made snapshots would all need re-expression. Their strength (merging text edits) is not this app's problem. |
| TinyBase | 10.1.0 | No | Replaces the store model; no Cloudflare synchronizer was found on its sync guide (UNVERIFIED beyond that page). |

What the hand-rolled design needs from the existing code (integration points, not designs; ARCHITECTURE.md owns the detail):
- `app/src/store/db.js`: new stores (outbox, sync metadata with the cursor and per-record last-seen `rev`) means `DB_VERSION` 11 and a new `upgradeStores` branch. Note the open question for requirements: Mark said the central store starts fresh with no migration of device data. Whether each device also resets its local profile (as the version-10 upgrade did, "prefer reset over migration"), or keeps local-only records that then must not upload, is a decision to take before planning. Export remains the safety copy.
- `app/src/store/repository.js`: stays the sole path; add a sync-aware wrapper so every write method records an outbox entry in its own transaction. `app/src/store/transfer.js` `importAll` must enqueue everything it writes or deliberately not.
- Server order, not device clocks: the Worker assigns `seq` and `rev`; clients never compare timestamps. Safari devices' clocks are the weakest input available.
- Existing guards (`VersionChangedError`, `sameRecord`, the "a version with a batch or child is immutable" rule) become the client half of conflict detection; the server adds the cross-device half (a push carries the `rev` the device last saw).

## Open decision for Mark: two devices change the same record while offline

Do not read this as decided. The stack is the same in all three options: `rev` and base-`rev` checking is required for each, so the choice can be made late and changed later.

What can actually conflict, given how this app's records behave:

| Record | Can two offline devices change it? | Notes |
|--------|------------------------------------|-------|
| Version with a batch or child | No (immutable) | Cannot conflict by construction. |
| Version still editable (first version, no batch, no child) | Yes, rarely | Editable through `Edit` until first batch. Also the Sheet code is written once. |
| Batch (as-made snapshot, embedded tasting, replaced amendment list) | Yes | One record holds the as-made column, the tasting and the amendments, so two devices adding a tasting note and an amendment to one batch both touch one record. This is the most likely conflict. |
| Recipe | Yes, rarely | Small record. |
| New records made offline on two devices | No | Different ids, no conflict; merging is just union. |
| Drafts, seed tables | No | Not synced. |

| Option | Real cost for this data | Risk |
|--------|------------------------|------|
| **A. Latest save wins** (server order; whole-record) | Lowest. Same `rev` check, server just overwrites; no UI. About one afternoon of server and client work plus tests. | Silent loss. Because a batch is one record, a tasting entered on the iPad can be erased by an unrelated amendment saved later from the iPhone. For an app whose core value is "a record of what happened that the next version can cite", silent loss is the cost. |
| **B. Keep both and say so** | Highest. Needs: a conflict marker or sibling-copy rule per record type, a way to show "two copies of this batch", a resolve action (keep this, keep that, or merge by hand), copy in plain words, a design brief and boards, Sheet and print implications, and tests for every record kind. Versions can fork naturally (lineage already exists), but a duplicated batch would read as two batches made, and a batch holds at most one tasting. Roughly a phase on its own. | Over-building for one maker whose devices are used one at a time; conflicts are rare, so the UI is seldom exercised and easy to get wrong. |
| **C. Latest wins, overwritten copy kept** (recommended middle) | Low to moderate. Same as A plus: the server keeps the losing body in a small `overwritten` table (or a `rev` history), and the app says once, in words, "Your iPad copy of X was replaced by a newer one from your iPhone" with a "See the other copy" view limited to read-only text and a "Use this one instead" action that is just another save. No new domain record type. | The "other copy" view is a small screen to design; still no merge. |

Recommendation (not a decision): build A's plumbing with C's retention. It stops silent loss, costs a fraction of B, and leaves B open: B is C plus a resolve surface. Per-record last-writer-wins is acceptable specifically because immutable versions and as-made snapshots carry most of the app's history.

## Deploy from main

| Option | Verdict | Notes |
|--------|---------|-------|
| **Workers Builds (recommended)** | Use | Connect the GitHub repo in the dashboard (Settings > Builds). Root directory `app`; build command `npm ci && npm run build`; deploy command `npx wrangler d1 migrations apply DB --remote && npx wrangler deploy` (the default deploy command is `npx wrangler deploy`). Production branch defaults to `main`; other branches get preview builds. Free plan: 3,000 minutes/month, 20-minute timeout, 1 concurrent build. The Worker name in the dashboard must equal `name` in `wrangler.jsonc`. Default Node 24.22.1 (preinstalled 22.23.4 too); default npm 10.9.2, change it only via `packageManager` in `package.json` (the repo uses npm 11.19 locally). No tokens to manage. |
| GitHub Actions + `cloudflare/wrangler-action@v4` | Fallback | Needs `CLOUDFLARE_API_TOKEN` (Edit Cloudflare Workers permission) and `CLOUDFLARE_ACCOUNT_ID` as repo secrets. Choose this only if Mark wants `npm test` to gate the deploy; the project has no CI yet and "CI on push" is explicitly not in v2.1. |

Do not put `npm test` in the Workers Builds build command unless Mark wants a 4,708-test run on every push (UNVERIFIED how long it takes in the build container).

Preview URLs and version URLs are separate from production; with Worker-level Access they are protected too.

Address: the default is `<worker>.<account-subdomain>.workers.dev`, which Cloudflare describes as "a Free website for personal or hobby projects". A custom domain is an optional upgrade that requires the domain's nameservers to be on Cloudflare ("Workers does not support any domain whose nameservers are not managed by Cloudflare"). Whether Mark wants a custom name is a decision for him; workers.dev meets "a fixed address".

## Local development and testing

| Layer | Tool | Notes |
|-------|------|-------|
| Browser code, domain | Existing Vitest 5 (node env, jsdom per file) | Unchanged. |
| Client sync engine | Vitest + `fake-indexeddb` + an in-memory fake server | Pure JS; also lets the existing "offline, then online" scenarios be tested without Cloudflare. |
| Worker and D1 | `@cloudflare/vitest-plugin` `cloudflareTest({ wrangler: { configPath } })` as a separate Vitest project (Vitest 5 projects keep the node-environment domain suite provable) | `readD1Migrations()` in Node, `applyD1Migrations(env.DB, migrations)` in a setup file, `reset()` in `afterEach`, `exports.default.fetch()` for integration tests. |
| Whole stack on a laptop | `npm --prefix app run dev` with the Cloudflare Vite plugin (workerd plus local D1 under `.wrangler/`) | One Vite process; apply migrations with `wrangler d1 migrations apply DB --local`. |
| Device UAT | `npm --prefix app run build && npm --prefix app run preview -- --host` | The plugin's docs say `vite preview` previews the built app and gives a `/__debug` route; Worker over LAN with `--host` is UNVERIFIED. If it does not work, deploy a preview build (non-production branch) and test on the real https address, which is a truer test of the service worker anyway. Service workers require https or localhost: a LAN `http://192.168...` preview will NOT register one on iPad. |
| Real-device offline | Deployed workers.dev address | The only place the whole chain (Access, service worker, IndexedDB, sync) can be checked on Safari. |

## Installation

```bash
# From app/
# Worker side and tooling (dev dependencies; nothing here ships in the browser bundle except sw.js)
npm install -D wrangler@4.169.0 @cloudflare/vite-plugin@1.70.2 @cloudflare/vitest-plugin@1.10.0
npm install -D vite-plugin-pwa@2.0.0 workbox-window@7.4.1 workbox-precaching@7.4.1 workbox-routing@7.4.1 workbox-build@7.4.1

# Worker runtime dependency (bundled into the Worker by wrangler)
npm install jose@6.2.18
```

The repo pins exact versions (`"idb": "8.0.3"`), so pin these too. `vitest` stays at 5.0.0 (latest on npm is 5.1.2; no reason to move). `idb` 8.0.4 exists; the pin stays at 8.0.3 unless a task needs the fix.

`wrangler.jsonc` shape (illustrative; set `compatibility_date` to the day it is written):

```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "sprinkles",
  "main": "worker/index.js",
  "compatibility_date": "2026-11-28",
  "assets": { "not_found_handling": "single-page-application", "run_worker_first": ["/api/*"] },
  "d1_databases": [{ "binding": "DB", "database_name": "sprinkles", "database_id": "<from wrangler d1 create>" }],
  "vars": { "ACCESS_TEAM_DOMAIN": "https://<team>.cloudflareaccess.com", "ACCESS_AUD": "<application audience tag>" }
}
```

`public/_headers` for the static files only: `/sw.js` and `/index.html` with `Cache-Control: no-cache` so a new build is seen on the next load.

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Workers static assets | Cloudflare Pages | Only if the project must serve a custom domain whose DNS is not on Cloudflare (the one thing the migration guide lists as Pages-only). Not the case for a workers.dev address. |
| D1 | Durable Object per user (SQLite) | If live push to devices that are open at the same moment becomes a requirement. |
| Access + `jose` | App-level auth (Better Auth 1.7.29, passkeys) | If Worker-level Access is unavailable on Free, or the re-login-while-offline behaviour fails on iPad and cannot be fixed. |
| Hand-rolled sync | Replicache/Zero/PowerSync/Dexie Cloud | When the central store may live outside Cloudflare and Mark accepts the second provider and its policy. Not under the stated decision. |
| `vite-plugin-pwa` `injectManifest` | Hand-written `sw.js` plus `workbox-build` run from `app/scripts/` | If `vite-plugin-pwa` and the Cloudflare Vite plugin conflict (both use the Vite environment API; not tested together). |
| Workers Builds | GitHub Actions + wrangler-action v4 | If deploys should be gated on tests. |
| `@cloudflare/vitest-plugin` | `wrangler dev` plus manual curl | Never for the sync endpoints; the conflict rules need automated tests. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `@cloudflare/vitest-pool-workers` | Latest 0.23.0 peers `vitest ^4.1.0`; this repo is on Vitest 5.0.0 | `@cloudflare/vitest-plugin` 1.10.0 |
| Cloudflare Pages | Cloudflare points new projects to Workers; Pages lacks the Vite plugin and other Worker-only features | Workers static assets |
| Hono, itty-router, or any Worker framework | Four routes (`pull`, `push`, `session`, `health`); a framework is more surface than code | A `switch` on `url.pathname` |
| Zod / Valibot in the Worker | The Worker treats record bodies as opaque JSON; domain validation already exists client-side and must not fork | Envelope checks by hand |
| Drizzle, Kysely, any ORM | One table, five statements | Raw `env.DB.prepare().bind()` and `db.batch()` |
| TypeScript, `@cloudflare/workers-types` | Project convention is JSX without TypeScript | JS with JSDoc if types are wanted |
| KV or R2 as the store | KV: 1,000 writes/day and eventual consistency; R2: no queries | D1 |
| Cloudflare Workers Cron Triggers, Queues, Workflows | Nothing is scheduled; devices pull | none |
| WebSockets / Durable Objects realtime | Not requested; Worker-level Access also returns 403 on WebSocket upgrades (use hostname-based Access if this ever changes) | Pull on open and on reconnect |
| Service-worker Background Sync | Not supported on iOS Safari | Page-driven sync |
| Caching `/api` responses in the service worker or Workbox runtime caching | A second copy of the data, and stale-while-revalidate hides sync errors | Network only |
| Device clocks for conflict decisions | Unreliable across Mac, iPad, iPhone | Server-assigned `seq` and `rev` |
| Trusting the `Cf-Access-Authenticated-User-Email` header or `ctx.access` alone | `ctx.access` is not passed through when the Worker has static assets; unverified headers are spoofable if Access is ever misconfigured | Verify the JWT with `jose` |
| `wrangler.toml` | Cloudflare recommends `wrangler.jsonc` for new projects; some new features are JSON-only | `wrangler.jsonc` |
| `vite-plugin-pwa` `registerType: 'autoUpdate'` | Reloads under a maker who may be mid-pen | `'prompt'` |

## Stack Patterns by Variant

**If Worker-level Access is not available on the Zero Trust Free plan:**
- Create a hostname-based self-hosted Access application for the workers.dev hostname (documented on the Access-for-Workers page), or move to a custom domain on Cloudflare.
- Because hostname Access needs "an active domain on Cloudflare" for custom domains, and workers.dev support is documented only on the Workers page, check this first in Phase 1.

**If Mark wants Add to Home Screen on the iPad:**
- Add a manifest with `crossorigin="use-credentials"`, `display: standalone`, icons.
- Gains the exemption from the 7-day storage cap; costs a separate Access login inside the installed app and an untested email-PIN flow there.

**If sync CPU or payload grows (hundreds of batches):**
- Page the pull (`limit`, cursor), gzip is automatic at the edge, and keep `body_json` out of list endpoints.

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| `vite@8.2.2` | `@cloudflare/vite-plugin@1.70.2` | Peer range includes `^8.0.0`; requires `wrangler ^4.168.0`. |
| `vite@8.2.2` | `vite-plugin-pwa@2.0.0` | Peer range includes `^8.0.0`. Combined use with the Cloudflare plugin not verified. |
| `vitest@5.0.0` | `@cloudflare/vitest-plugin@1.10.0` | Peer `^4.1.0 \|\| ^5.0.0`. NOT compatible with `@cloudflare/vitest-pool-workers@0.23.0`. |
| `wrangler@4.169.0` | Node >=22.12.0 | Local Node 24.21.0 and the Workers Builds default 24.22.1 both satisfy this. |
| `react-router@8.3.1` | Workers static assets SPA mode | `createBrowserRouter` needs the 200-with-`index.html` fallback that `not_found_handling: "single-page-application"` provides. |
| `idb@8.0.3` | Safari 7-day storage cap | Not a version issue; see offline section. |

## Unverified, to settle by a spike or by Mark

1. Worker-level Access on Zero Trust Free (plan wording absent from the pages read), and whether enabling Zero Trust asks for a payment method.
2. What a script `fetch` receives from Access when the session has expired (status, redirect, CORS), and whether `redirect: 'manual'` yields a detectable opaque redirect on iPad Safari.
3. The maximum Access session duration.
4. Email-PIN login inside an iOS/iPadOS Home Screen web app.
5. `vite preview --host` serving the Worker over the LAN, and the Cloudflare plugin and `vite-plugin-pwa` in one Vite config.
6. Whether index entries count toward D1 "rows written" (assumed yes for budgeting).
7. Free-plan per-object Durable Object storage limit (docs contradict themselves); irrelevant unless Durable Objects are adopted.

## Sources

- https://developers.cloudflare.com/workers/platform/pricing/ (Free: 100,000 requests/day, 10 ms CPU, static assets free and unlimited) - HIGH
- https://developers.cloudflare.com/workers/platform/limits/ (50 subrequests, 20,000 asset files, 25 MiB per asset, 100 Workers) - HIGH
- https://developers.cloudflare.com/workers/static-assets/ (`not_found_handling`, `run_worker_first`) - HIGH
- https://developers.cloudflare.com/workers/static-assets/headers/ (`_headers`, not applied to Worker responses) - HIGH
- https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/ and https://developers.cloudflare.com/pages/ - HIGH
- https://developers.cloudflare.com/workers/vite-plugin/ , /get-started/ , /reference/static-assets/ , /reference/debugging/ - HIGH
- https://developers.cloudflare.com/workers/wrangler/configuration/ (`wrangler.jsonc` recommended) - HIGH
- https://developers.cloudflare.com/d1/platform/pricing/ , /limits/ , /worker-api/d1-database/ , /reference/time-travel/ , /best-practices/read-replication/ - HIGH
- https://developers.cloudflare.com/workers/wrangler/commands/d1/ (migrations create/list/apply) - HIGH
- https://developers.cloudflare.com/kv/platform/pricing/ and /kv/concepts/how-kv-works/ - HIGH
- https://developers.cloudflare.com/r2/pricing/ - HIGH
- https://developers.cloudflare.com/durable-objects/platform/pricing/ and /limits/ - HIGH (with the noted contradiction)
- https://developers.cloudflare.com/workers/configuration/cloudflare-access/ and https://developers.cloudflare.com/changelog/post/2026-08-14-workers-access/ , https://blog.cloudflare.com/workers-protected-by-access/ - HIGH on mechanism; plan availability UNVERIFIED
- https://developers.cloudflare.com/workers/configuration/routing/workers-dev/ (workers.dev scope and limits) - HIGH
- https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/ (`jose`, claims, JWKS) - HIGH
- https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/ - HIGH
- https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/ (cookie, 24 h default, SameSite) - HIGH
- https://www.cloudflare.com/plans/sase-zero-trust.md (Free plan 50 users, $0) - HIGH
- https://developers.cloudflare.com/workers/ci-cd/builds/ , /configuration/ , /limits-and-pricing/ , /build-image/ - HIGH
- https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/ (wrangler-action@v4) - HIGH
- https://developers.cloudflare.com/workers/testing/vitest-integration/ , /get-started/write-your-first-test/ , /test-apis/ (`@cloudflare/vitest-plugin`, Vitest 5 needs 1.4.0+) - HIGH
- npm registry, `npm view`, 2026-11-28: wrangler 4.169.0, @cloudflare/vite-plugin 1.70.2, @cloudflare/vitest-plugin 1.10.0, @cloudflare/vitest-pool-workers 0.23.0, jose 6.2.18, vite-plugin-pwa 2.0.0, workbox-* 7.4.1, better-auth 1.7.29, dexie-cloud-addon 4.4.16, replicache 15.3.0, @rocicorp/zero 1.12.0, @powersync/web 2.7.0, @electric-sql/client 1.5.28, yjs 13.6.33, @automerge/automerge 3.5.0, tinybase 10.1.0, vitest 5.1.2 - HIGH
- https://webkit.org/tracking-prevention/ (7-day cap, Home Screen exemption, separate website data) - HIGH
- https://webkit.org/blog/14403/updates-to-storage-policy/ (origin quota, `persist()` heuristics) - HIGH
- https://github.com/vite-pwa/vite-plugin-pwa/releases and https://vite-pwa-org.netlify.app/guide/inject-manifest.html - MEDIUM
- https://gramps.discourse.group/t/cannot-access-gramps-web-once-cloudflare-access-session-expires/9386 (PWA behind Access, blank page on expiry) - MEDIUM (community report)
- caniuse Background Sync pages and Replicache homepage, via web search summary - MEDIUM

---
*Stack research for: Sprinkles v2.1 Central storage and hosting on Cloudflare*
*Researched: 2026-11-28*
