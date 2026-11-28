# Pitfalls Research

**Domain:** Adding Cloudflare hosting, a login, and offline-first sync to an existing local-only IndexedDB app (Sprinkles v2.1, Central storage and hosting on Cloudflare)
**Researched:** 2026-11-28
**Confidence:** MEDIUM-HIGH. Cloudflare limits and behaviours were read from developers.cloudflare.com on 2026-11-28 (HIGH). Safari storage behaviour is from WebKit's own posts plus secondary sources (MEDIUM; the persist-versus-seven-day interaction is unresolved). Access-plus-service-worker behaviour is from community post-mortems, not Cloudflare docs (MEDIUM). Items I could not verify are marked **UNVERIFIED** and are listed in Gaps.

Decided by Mark and not reopened here: Cloudflare free tier, a fixed address built from `main`, a login (one maker now, invitees later), every device keeps a full offline copy, the central store starts fresh from the seed. Open and covered at the end under "Open decision": two devices change the same record offline.

## What is specific to this app

These facts, read from the repo, change which generic pitfalls bite hardest.

| Fact (source) | Why it matters for sync |
|---|---|
| Nothing is ever deleted from the synced stores; only `drafts` are deleted, and drafts are never exported (`repository.js` D-14, `db.js`) | Lost deletes are a non-problem as long as it stays true. The danger is inferring a delete from absence. |
| Records carry `createdAt` only; there is no `updatedAt`, revision or owner field (`grep` of `app/src`) | There is nothing to order or conflict-check on. Sync needs a revision the server assigns. |
| A version is editable only until it has a batch or a child; batches embed as-made snapshots; tastings and amendments are separate records (`CLAUDE.md`, PROJECT.md) | Most data is append-only and cannot conflict. The conflict surface is small: an editable version, and the recipe record. The cross-record rule "immutable once it has a batch or child" can be broken by two offline devices. |
| Sheet code is stored on the version, derived once from its id, and `sheetCodeProblems` makes `importAll` abort the whole transaction on a clash or a changed code (`sheetCode.js`, `repository.js`) | A sync that applies pulled rows with `importAll` semantics can wedge forever on one bad row. |
| Seed rows (library 111 entries, four seed tables, seed recipes and batches) are written at boot by `seedIfEmpty`, with fixed `createdAt` constants in the seed files (`seed.js`, `data/*.js`) | Every fresh device creates "local" rows nobody authored. Sync must not treat them as edits. (Seed row ids look fixed; confirm before building: UNVERIFIED.) |
| The seed recipes and Mark's first-batch notes ship inside the JS bundle (`data/seed-recipes.js`, `data/batch-2026-08-02.js`) | The built files are themselves private content. A public address leaks them without any API. |
| `DB_VERSION` is 10; a profile below 10 is dropped and reseeded; an open connection closes and reloads the tab when a newer version wants the database (`db.js`) | A future version bump can destroy local data that has not synced, and a stale tab and a new tab can disagree about schema. |
| One bundle, no `import()`/`lazy` (`grep`), `createBrowserRouter` with real paths, no `serviceWorker` or `navigator.storage` use yet | Deep links need SPA fallback. No chunk-404 risk today; code splitting would add it. |
| Today's device test is `vite preview --host` over the LAN (`CLAUDE.md`) | Plain http on a LAN IP is not a secure context, so a service worker cannot register there. Offline testing needs localhost or the real HTTPS address. |

## Critical Pitfalls

### Pitfall 1: Private recipes reachable on a public address before the login exists

**What goes wrong:** The first deploy makes the whole app, including Mark's seeded recipes and batch notes baked into the bundle, readable by anyone who finds or guesses the URL. Adding Access afterwards does not unpublish what crawlers or a shared link already fetched.

**Why it happens:** A Worker gets a `workers.dev` route by default and it is public (`developers.cloudflare.com/workers/configuration/routing/workers-dev/`). Version URLs (formerly preview URLs) follow the `workers.dev` default, are public, and are separate: disabling `workers.dev` does not disable them (`.../workers/configuration/previews/`). Builds on non-production branches create or update a Preview URL (`.../workers/ci-cd/builds/`). Redeploying with Wrangler re-enables a `workers.dev` route you only disabled in the dashboard unless `workers_dev = false` is in the config. Access is deny-by-default once an application exists, but "without an Access application the published application will be available to anyone on the Internet" (`.../self-hosted-public-app/`).

**How to avoid:**
1. Create the Access application and its Allow policy before the first deploy, or make the first deploy a placeholder page with no app bundle.
2. Put `workers_dev` and `preview_urls` explicitly in the committed Wrangler config. Decide per URL: either set them false, or protect them with the Access toggle the docs describe for `workers.dev`, Preview URLs and Deployment URLs.
3. Use the **Emails** selector (Mark's address; later each invitee) in the Allow policy. Do not use "Login Methods = One-time PIN" as an Include: the policy docs name that as a misconfiguration that lets any valid email in.
4. Make the first milestone phase end with a curl check from outside the login: every URL (production, a branch preview, the `workers.dev` name) answers with an Access redirect, never with `index.html` or a JS file.
5. Do not deploy a branch build for any branch until its Preview URL is covered.

**Warning signs:** `curl -I` on the address returns 200 with no redirect to `*.cloudflareaccess.com`; a Preview URL appears in the Workers dashboard that Access does not list; `workers.dev` reappears after a deploy.

**Phase to address:** First phase (hosting and login together; hosting never ships ahead of the login).

---

### Pitfall 2: Safari quietly deletes the device's whole local database

**What goes wrong:** On the iPad or iPhone, the IndexedDB, the service worker registration and its caches vanish. The next open boots an empty store, reseeds, and the maker's unsynced work is gone. If the sync engine then reads "I have nothing" as the truth, it pushes a bare seed over, or treats every central record as new and duplicates work.

**Why it happens:** WebKit's tracking prevention deletes all script-writable storage (IndexedDB, localStorage, service worker registrations and cache) "after 7 days of no user interaction with the website"; the first-party domain of **home screen web applications is exempt** (`webkit.org/tracking-prevention/`). Interaction means click, tap or keyboard entry; scrolling does not count. The counter counts days Safari was used, not calendar days (secondary sources, MEDIUM). Separately, an origin is best-effort by default and is evicted whole, least-recently-used first, under storage pressure; `navigator.storage.persist()` is granted by WebKit heuristics "like whether the website is opened as a Home Screen Web App" and never prompts (`webkit.org/blog/14403/updates-to-storage-policy/`; MDN storage quotas page). Whether a granted `persist()` also exempts a plain Safari tab from the seven-day cap is **unresolved**: WebKit's tracking-prevention page lists only home screen apps as exempt. A Home Screen app and the Safari tab of the same site have separate storage and separate cookies, so installing it later starts empty.

**How to avoid:**
1. Treat the central store as the recovery copy and say so in the privacy policy: a wiped device re-pulls everything it had synced.
2. Bootstrap rule: a device with no stored sync cursor always pulls first and never pushes seed or "everything I have". An empty local store is not evidence that central should be empty.
3. Track unsynced work explicitly (a persistent outbox of pending changes) and show a plain "N changes not synced yet" line. Sync on every save, on start, on regaining focus, not only on a timer.
4. Call `navigator.storage.persist()` after sign-in and record the answer, but do not rely on it for Safari tabs. Recommend adding to the Home Screen on the iPad and iPhone and test that flow, since Mark's current iPad use is a Safari tab.
5. Decide explicitly what happens to **kept drafts** (version pen, batch record, creation): the `drafts` store is local-only today. They are the most exposed data, since they by definition have not been saved. Either accept that a seven-day wipe takes them (and keep Export available), or sync them as a separate, last-writer-per-device record. Surface this to Mark; do not decide silently.
6. Keep Export working (`transfer.js`) as the offline safety net and make it reachable from the same place as the unsynced-changes line.

**Warning signs:** After a week away the iPad opens on the first-run seed; the service worker is gone (`navigator.serviceWorker.getRegistration()` returns nothing); a freshly booted device pushes rows to central before pulling.

**Phase to address:** Sync design phase (bootstrap and outbox), then offline-shell phase (persist call, install guidance, device check).

---

### Pitfall 3: A service worker strands an old app version against a newer schema or API

**What goes wrong:** A cache-first shell keeps serving build N after build N+1 (with a new `DB_VERSION` or a new sync payload shape) is live. The old code pulls records written by the new code, does not know their fields, and pushes them back with those fields dropped. Or a newer tab opens the database at version 11, the old tab's `blocking` handler closes it and reloads, and the reload is served by the same stale worker, looping back to the old shell.

**Why it happens:** A worker update only occurs if the worker script is byte-different; the update fetch skips the HTTP cache only if the last check was over 24 hours ago (MDN `ServiceWorkerRegistration.update`). Cloudflare's default for static assets is `Cache-Control: public, max-age=0, must-revalidate` (`.../workers/static-assets/headers/`), which is fine for the shell but is not under your control if you serve the worker from a Worker script. A new worker installs and then waits until old clients close unless `skipWaiting()` is called, which swaps code under a running page. Each deployed Worker version has its own asset manifest, and during rollout HTML and assets can come from different versions (`.../workers/static-assets/`).

**How to avoid:**
1. Put a schema/protocol version in every sync request and response. The server refuses pushes from a client older than its minimum (HTTP 426 or a typed error) and tells the client to update; the client stops pushing and shows "Update needed". An old client must never write.
2. Never whitelist fields when pulling or pushing. Store and send the whole record so an old client round-trips fields it does not understand.
3. Prefer "prompt to reload" over `skipWaiting()`: a waiting worker, a visible "New version ready" control, and the reload only when no pen, record or creation draft is open. If `skipWaiting` is used, only at a safe point (no kept draft in the editor).
4. Version bumps of `DB_VERSION` must write a lift branch, never the pre-10 drop-and-reseed. That drop would erase unsynced local data and, if sync infers deletes from absence, delete central data too (Pitfall 7).
5. Keep one JS bundle or precache every chunk; if `lazy()` is ever added, an old shell requesting a chunk that the new version dropped gets `index.html` back (Pitfall 5).
6. Register the worker only in the production build; never in `vite dev`. Test updates by deploying build A, opening it, deploying build B, and watching the old tab.
7. Serve the worker at the site root, give it a revalidating cache header in `_headers` (limit: 100 rules, 2,000 characters per line), and do not let it fall through to the SPA fallback.

**Warning signs:** `DB_VERSION` or the sync payload changes and two devices disagree about what a record contains; a hard refresh "fixes" things; users on an old shell see a blank page after a deploy.

**Phase to address:** Offline-shell phase, with the version gate built in the central store and sync phase.

---

### Pitfall 4: The Access login and the service worker fight each other

**What goes wrong:** The Access session expires (default 24 hours for the cookie, per the authorization-cookie docs). The worker, already serving a cached shell, never goes back to Access. Sync calls fail with a bare `TypeError: Failed to fetch`, which the sync engine reads as "offline" and retries forever, so the maker thinks they are syncing when they are not. Worse, the worker can swallow the Access callback (`/cdn-cgi/access/authorized`) with the app shell, so signing in again fails until site data is cleared.

**Why it happens:** Access answers an unauthenticated request with a cross-origin redirect to the team login. A page's `fetch` cannot see a cross-origin redirect (it surfaces as a network/CORS error), and a worker cannot see it either. Cloudflare's docs do not describe this; the evidence is community post-mortems of PWAs behind Access (for example `geeera/team-console` issue 284 and its fix PR 286, the Actual Budget and Home Assistant recovery work), all MEDIUM confidence. Preflight is a second trap: a preflighted request gets 403 from Access because browsers never send cookies on OPTIONS (`.../authorization-cookie/cors/`).

**How to avoid:**
1. Serve the API from the same hostname as the app (same Worker, `/api/*`). Same-origin fetches skip CORS and need no preflight. Do not put the API on a second `workers.dev` name.
2. Exclude `/cdn-cgi/*` from every worker route and from any navigation fallback so the Access callback always reaches the network.
3. Distinguish "offline" from "signed out": when a sync call fails, probe a tiny endpoint with `fetch(url, { redirect: 'manual' })`; an `opaqueredirect` result means the session expired. Show "Sign in again to sync" with a button that does a full-page navigation so Access can run. Keep working offline meanwhile.
4. Make page navigations network-first with a short timeout, falling back to the cached shell, so an expired session reaches the login while an offline start still works.
5. Raise the Access session duration for the application to something a maker will tolerate (a third-party table says up to one month; Cloudflare's own page for the limit was not found: UNVERIFIED), and tell Mark the iPad's Home Screen app has its own cookie jar and signs in separately.
6. Link the web manifest with `crossorigin="use-credentials"` and test that it loads behind Access (an unauthenticated manifest fetch gets redirected: UNVERIFIED, general web behaviour).

**Warning signs:** Sync status says "offline" while the device is online; sign-in loops or shows the app's own not-found page; devtools shows the login hostname in a failed request.

**Phase to address:** Hosting-and-login phase (policy, hostname layout) and offline-shell phase (navigation handling, expired-session state).

---

### Pitfall 5: SPA fallback serves `index.html` where a file or an API error should be

**What goes wrong:** (a) A request for a hashed JS or CSS file that is no longer in the deployed version returns `index.html` with status 200 instead of 404, so the browser reports a MIME or syntax error and the page goes white. (b) `/sw.js` or the manifest missing from a build gets `index.html`, so registration fails in a confusing way. (c) Deep links such as a recipe or Sheet code URL return 404 because fallback was not configured. (d) `/api/*` typos return HTML.

**Why it happens:** With `assets.not_found_handling = "single-page-application"`, any unmatched request is rewritten to `/index.html` with a 200. With a Worker present, navigation requests (`Sec-Fetch-Mode: navigate`) are served assets without invoking the Worker, while other requests such as `fetch()` invoke it; navigating straight to an API path in the browser returns the HTML shell (`.../static-assets/routing/single-page-application/`). Static asset requests are free and unlimited, but anything matched by `run_worker_first` always invokes the Worker and gets a 429, not the asset, once the free request limit is spent (`.../static-assets/billing-and-limitations/`).

**How to avoid:**
1. Use `not_found_handling: "single-page-application"` so `createBrowserRouter` deep links work; verify a cold load of a nested route in the deployed build, not only under `vite preview`.
2. Use `run_worker_first: ["/api/*"]` (needs Wrangler 4.20.0 or later per the docs) so unknown API paths return JSON errors from the Worker, while the app and its assets stay free and survive a spent request quota.
3. Add a build check that `sw.js` and the manifest exist in the output and that none of the app's own asset URLs resolves to HTML.
4. Keep OAuth-style callbacks off the fallback; here the only callback is Access's `/cdn-cgi/` path (Pitfall 4).
5. Pin Wrangler (4.169.0 on 2026-11-27) and set a `compatibility_date` deliberately; navigation behaviour depends on it (2025-04-01 or later, or the `assets_navigation_prefers_asset_serving` flag).

**Warning signs:** "Unexpected token '<'" in the console; a hashed asset URL returns `content-type: text/html`; refreshing a nested route 404s.

**Phase to address:** Hosting-and-login phase (config and build check).

---

### Pitfall 6: Last-write-wins ordered by device clocks

**What goes wrong:** The iPad's clock is minutes off, or the Mac was asleep and wakes with a stale offline edit. "Latest save wins" picks the wrong side, silently dropping real work. Because the same maker uses all devices, each device's edit looks plausible, so nobody notices.

**Why it happens:** Today's records have only `createdAt` from `new Date().toISOString()` on the device. Reusing a device-stamped time as the merge key makes the weakest clock decide. Worker time is no help as a fix inside one request: `Date.now()` in a Worker returns the time of the last I/O and does not advance during execution (`.../workers/reference/security-model/`).

**How to avoid:**
1. Do not order on client timestamps. Give every mutable record a server-assigned integer revision that increments on each accepted write. A push carries the `baseRev` the edit started from; the server accepts it only if `baseRev` equals the current revision (compare-and-swap), otherwise it is a conflict by construction, with no clock involved.
2. Keep `createdAt` for display only, and never sort or resolve on it.
3. If timestamps are ever shown to the maker next to a conflict ("saved on the iPad at 3:14"), label them as that device's clock.

**Warning signs:** A merge outcome changes when a device's date is changed; tests that pass only with fake timers set equal on all devices.

**Phase to address:** Central store and sync-protocol phase.

---

### Pitfall 7: Lost deletes, or deletes invented from absence

**What goes wrong:** (a) A feature later adds Delete and the record comes back from another device because there is no tombstone. (b) The reverse, specific to this app: the sync engine compares local and central and treats a missing row as a delete. A wiped Safari profile, the pre-10 reset in `upgradeStores`, or `importAll` (which is put-only and "nothing is ever deleted") then turns into a destructive push.

**Why it happens:** The app never deletes recipes, versions, batches, tastings or amendments, so no deletion model exists. Sync engines written for ordinary apps assume one.

**How to avoid:**
1. State in the sync spec: v2.1 has no delete. Sync is add and update only. A row missing locally is "not pulled yet", a row missing centrally is "not pushed yet", never "deleted".
2. The server API has no DELETE route in v2.1, and a test asserts it.
3. If delete is ever added, add a `deletedAt` tombstone on the row first, in the same phase, with a test that a stale device does not resurrect it.
4. Import is a bulk write like any other: after `importAll`, the imported rows enter the outbox as ordinary changes, and an old export cannot overwrite a newer central revision (Pitfall 6 rule). It does not become a "restore" of central.

**Warning signs:** A sync code path with the word "missing", "orphan" or "prune"; a test that wipes the local database and expects central to shrink.

**Phase to address:** Sync design phase.

---

### Pitfall 8: Several devices sync a fresh central store at once and duplicate the seed

**What goes wrong:** Mac, iPad and iPhone each open the new build the first time, each runs `seedIfEmpty`, each pushes. Central ends up with doubled seed recipes, doubled library entries, or a stale device's older seed overwriting a newer one.

**Why it happens:** The seed is written by client code at boot into every empty store. If seed ids are fixed (they appear to be, since seed `createdAt` values are constants and Sheet codes are precomputed in `data/seed-sheet-codes.js`: UNVERIFIED for ids), identical puts collapse harmlessly. The failure comes from any seed record that gets a fresh id (`freshId()`) per device, from a seed edited between builds (the library is 111 entries today and the earlier milestone had 26 or 112 in different docs), and from treating seed rows as local edits to push.

**How to avoid:**
1. Seed the central store once, from the deploy, with idempotent inserts keyed by the fixed seed ids (`INSERT OR IGNORE`, or an `ON CONFLICT DO NOTHING` upsert). Clients never push seed rows.
2. Mark seed-origin rows as non-dirty (a field or a rule "id is in the seed set") so first sync pulls, not pushes, them.
3. Keep the library and the four seed tables (machines, styles, scales, problems) out of the push path entirely: they are read-only in v2.0 and ship with the build. Sync only maker-authored records: recipes, versions, batches, tastings, amendments.
4. Prove it with a test: three simulated empty devices sync against an empty server in every interleaving; the server table counts equal one seed.

**Warning signs:** Row counts on central change after a second device first signs in; two Notebook entries named the same seed recipe; `SheetCodeError` on first sync.

**Phase to address:** Central store phase (server seed) and sync phase (dirty tracking).

---

### Pitfall 9: Partial syncs and retries wedge the sync or double-apply changes

**What goes wrong:** A push dies midway when iOS suspends the tab. A retry resends everything with no idempotency, or half a change set is applied (a batch arrives before the version it cites). A pull applied with `importAll` aborts on one Sheet code clash or catalogue conflict and never advances, so sync is stuck behind one poison row.

**Why it happens:** Safari has no Background Sync (secondary sources agree; the MDN table did not load: MEDIUM), so nothing finishes a push after the page is backgrounded. `navigator.onLine` only says there is a network interface, not that the server is reachable. D1 limits shape the server: a Worker invocation on the free plan may run 50 queries, a `db.batch()` counts as one query and runs as a transaction that rolls back whole on failure, each statement is capped at 100 bound parameters and 100 KB of SQL, and a query may not run past 30 seconds (`.../d1/platform/limits/`, `.../d1/worker-api/d1-database/`). A multi-row `INSERT` of 111 library-like rows with six columns would exceed 100 bound parameters.

**How to avoid:**
1. Every change in the outbox has a client-generated unique operation id (a UUID from `domain/id.js`) and the server records applied operation ids, so a retry after a lost response is a no-op.
2. Push in small groups, one `db.batch()` per group (single-row statements, not a giant multi-row insert). Order within a group so parents come first (recipe, version, batch, then tasting and amendment), and make the server accept a child whose parent is still in the same group; reject otherwise with a retryable code.
3. Pull is cursor-based (`rev > cursor`) and the cursor advances only after the whole page is applied in one local transaction. Applying a pulled page must not run the maker-facing import checks; an unexpected clash is quarantined and reported, and the cursor still advances past it or the next sync halts.
4. Triggers: on start, on a successful save (debounced), on `visibilitychange` to visible, on the `online` event, and on a backoff timer while visible. Treat each as a hint; a failed fetch decides, not the flag. Exponential backoff with jitter; stop the loop when signed out.
5. A push is never "all rows"; it is "outbox entries". See Pitfall 10 for the cost of the alternative.

**Warning signs:** The same record appears twice after a flaky connection; sync status is "syncing" for minutes; one malformed row blocks later changes.

**Phase to address:** Sync engine phase.

---

### Pitfall 10: A chatty sync burns the free tier

**What goes wrong:** Cloudflare stops answering, or stops querying, for the rest of the day. The app keeps working offline, which is the design, but the device silently stops syncing and the maker finds out later.

**Why it happens (numbers verified 2026-11-28, free plan):**

| Limit | Free value | Source |
|---|---|---|
| Worker requests | 100,000 per day, resets 00:00 UTC; over it returns Error 1027 | `workers/platform/limits/` (page dated 2026-11-25) |
| CPU per request | 10 ms | same |
| Subrequests per invocation | 50 | same |
| Static asset requests | free and unlimited (but `run_worker_first` paths always invoke the Worker and get 429 once the quota is spent) | `static-assets/billing-and-limitations/` |
| Static asset files / size | 20,000 files per version, 25 MiB each | `workers/platform/limits/` |
| D1 rows read | 5,000,000 per day | `d1/platform/pricing/` |
| D1 rows written | 100,000 per day | same |
| D1 storage | 5 GB total, 500 MB per database | `d1/platform/limits/` |
| D1 queries per Worker invocation | 50 | same |
| D1 over the daily limit | queries fail until reset, including reads | `d1/platform/pricing/` |
| Rows read | counted by rows scanned, not returned; an unindexed filter scans the table | same |
| Rows written | each row touched by INSERT, UPDATE or DELETE; an indexed column makes it two | same |
| Workers Builds | 3,000 build minutes a month, 1 concurrent, 20 minute timeout | `workers/ci-cd/builds/limits-and-pricing/` |
| Durable Objects (SQLite only on free) | 100,000 requests, 5M rows read, 100,000 rows written per day | `durable-objects/platform/pricing/` |
| Workers KV | 100,000 reads, 1,000 writes per day, one write per second per key | `kv/platform/limits/` |
| Access (Zero Trust Free) | 50 users; sources agree but Cloudflare's own plan page and account-limits page did not state it: UNVERIFIED | third-party pricing pages |

Worked examples for this app (about 300 rows once library, seed tables and a year of recipes are counted: my estimate):
- Three devices polling every 5 seconds for 12 hours each is 3 x 8,640 = 25,920 requests a day, about a quarter of the Worker quota. Polling every second with the screen on would exhaust it in under a day.
- If each poll runs `SELECT * FROM versions` with no `WHERE rev > ?` on an indexed column, each poll reads every row. 300 rows x 25,920 polls = about 7.8 million rows read, over the 5 million daily cap. With an index on `rev` the same poll reads zero to a few rows.
- A push that rewrites 300 rows on every retry, retried every 30 seconds after a failure, spends 100,000 writes in under three hours, and indexed columns double it. Whether an upsert of an unchanged row is counted as a write is **UNVERIFIED**; assume it is, because the docs count every row an INSERT or UPDATE affects.
- KV is the wrong store for synced records: 1,000 writes a day and eventual consistency. A single Durable Object is possible but adds a second storage model; D1 matches the relational shape of the data.

**How to avoid:**
1. Push only outbox entries at commit points (a Save, a saved batch, a saved tasting), never per keystroke. The pen and record drafts debounce to local IndexedDB only, as today.
2. Pull with an indexed `rev` cursor and a page size; poll only while visible, at intervals of 30 to 60 seconds with backoff, plus an immediate pull on focus. No polling when hidden. Skip WebSockets and Durable Objects for one maker.
3. Return the next cursor and a "more" flag so the engine never loops on an empty page.
4. Count rows read and written per sync in a debug panel or a test so a regression shows up before the quota does.
5. Treat quota errors (Error 1027, D1 "daily limit exceeded") as a distinct, calm state: "Sync paused until tomorrow", with local work unaffected.

**Warning signs:** Dashboard request count in the tens of thousands with one user; D1 rows-read in the millions; sync worked in the morning and fails after lunch.

**Phase to address:** Sync protocol and server design, then a measurement step in the verification phase.

---

### Pitfall 11: Two offline devices break the "a version is immutable once it has a batch or child" rule

**What goes wrong:** Offline, the iPad records a batch against version V while the Mac edits V (still allowed because V had no batch there). After sync V has been changed and also has a batch whose as-made snapshot was taken from the old V. Or the Mac creates a child of V while the iPad edits V: the child copied V's old content.

**Why it happens:** The rule lives in app logic across two records. Neither whole-record last-write-wins nor a field merge enforces it. A batch's snapshot keeps its own figures right, but the lineage now tells a false story.

**How to avoid:** Decide the rule centrally and test it: when the server receives a version edit and the version has gained a batch or child since the edit's `baseRev`, the edit is not applied over V. It is kept as a new sibling version of V's parent (or a child of V), marked as coming from a conflict (see the open decision). Append-only records (batches, tastings, amendments) are always accepted by id. Add a server-side check that no accepted write changes a version that already has a batch or child.

**Warning signs:** A version with a batch whose `updatedAt`/revision is newer than the batch; two versions with the same parent and same label.

**Phase to address:** Sync protocol phase (rule) and the conflict-handling phase (what the maker sees).

---

### Pitfall 12: A pulled row breaks a local invariant, such as the Sheet code rule

**What goes wrong:** A pulled version collides with an existing Sheet code, or has a code that "changed" for an id already stored. The local import checks (`sheetCodeProblems`, `catalogConflicts`) throw and the whole page of changes is rejected.

**Why it happens:** Codes derive from the version id with a 40-bit hash (`codeFromVersionId`), so the same id gives the same code everywhere, and the rule requires two ids never to share a code. A clash is astronomically unlikely, but "unlikely" with one poison row stalls every device that pulls it.

**How to avoid:** Run the same Sheet code check on the server at write time (reject a clashing new version with a typed error so one device resolves it), and in the client apply step quarantine rather than abort. Never let a pull use the all-or-nothing maker-import path. Test with a deliberately clashing pair.

**Phase to address:** Sync protocol phase.

---

### Pitfall 13: Secrets in the repo or the bundle; unauthenticated or cross-user API access

**What goes wrong:** A key, the Access application AUD tag, or a signing secret lands in git or in the shipped JavaScript. Or the API trusts a user id sent by the client, so when invitees arrive every one of them can read the maker's recipes. Or a route that bypasses Access (a Version URL, `workers.dev`) skips authentication entirely.

**Why it happens:** Anything Vite exposes (`VITE_*` and `import.meta.env`) ships to every browser. The Wrangler config is plain text in git: Cloudflare says not to use `vars` for sensitive data and to use secrets, set with `wrangler secret put`, and to keep `.dev.vars` and `.env` out of git (`.../workers/configuration/secrets/`). The `.gitignore` here does not yet list `.dev.vars*` or `.env*`. Access sits in front, but the docs still say to validate the `Cf-Access-Jwt-Assertion` header (not the cookie), against the keys at `<team>.cloudflareaccess.com/cdn-cgi/access/certs` (rotated about every six weeks, so fetch them, do not hard-code), checking signature, `aud`, `iss`, `exp` and `nbf` (`.../validating-json/`; `jose` is the library the docs use, 6.2.18 on 2026-11-18).

**How to avoid:**
1. With Access as the login there should be no client-side secret at all. If a secret appears, it is a Worker secret, set with `wrangler secret put`, never a `VITE_` variable. Add `.dev.vars*` and `.env*` to `.gitignore` in the first hosting commit and add a test or hook that fails on those files.
2. The Worker verifies the Access JWT on every `/api` request (the AUD and team domain are config, not secret, but put them in `vars`, not in client code). Reject everything else with 401.
3. Derive the owner from the verified token's identity claim (email or `sub`), never from a request field. Put an `owner` column on every central row and in every query's `WHERE` from day one; adding it later means rewriting every table and index and every sync cursor. One maker now, invitees later is only true if the schema is multi-owner now.
4. The sync cursor and `rev` are per owner, so one user's activity does not change another's cursor or read cost.
5. Build the Worker's logs and errors without echoing the JWT or the record body (recipes are private).

**Warning signs:** `git grep -i "secret\|token\|key"` finds values; `dist/` contains an env value; a query lacks an owner filter; the API answers a request that did not come through Access.

**Phase to address:** Hosting-and-login phase (gitignore, JWT check), then central store phase (owner column).

---

### Pitfall 14: Starting the network before the privacy and network policy exists

**What goes wrong:** The app begins calling the network (sync, and anything else such as analytics or fonts) while TRUST-01 still says no network use without a stated policy. Mark finds out from the dashboard.

**Why it happens:** Sync is the first thing that makes the app talk to a server. It is easy to add the transport first and write the policy last.

**How to avoid:** Write the policy first and have it name exactly what leaves the device (every synced record type, plus which ones do not: drafts, the library), where it is stored (Cloudflare D1, region not chosen here), who can read it (the signed-in owner; Cloudflare as processor), and how to turn sync off and delete the central copy. Sync stays off until sign-in has succeeded. Do not add third-party scripts, analytics or a CDN font. The app already self-hosts Caveat under `public/fonts`; keep that so the page makes no third-party request. Note D1 Time Travel keeps seven days of history on the free plan (`.../d1/reference/time-travel/`), which the policy should mention when it says "deleted".

**Warning signs:** Any `fetch` or `<script src>` to a host that is not the app's own origin.

**Phase to address:** Policy lands before or in the same phase as the first API call.

---

### Pitfall 15: Testing sync by eye on one device, or only against a happy server

**What goes wrong:** The sync passes a manual two-tab test and fails the first time two real devices diverge, the connection drops mid-push, or a stale build talks to a new server. Mark spends an hour on device checks that cannot reach the failing state.

**Why it happens:** Real divergence needs two separate IndexedDB stores, an interruptible network, controllable clocks and versions. Two tabs of one browser share one IndexedDB and one cookie jar, so they are not two devices.

**How to avoid (a test ladder, cheapest first):**
1. **Engine in a pure module.** Keep the sync engine framework-free under `app/src/domain/` or a sibling module with the transport and the clock injected, so it runs under Vitest's `node` environment like the rest of the domain code.
2. **Two device stores in one process.** Create two repositories over `fake-indexeddb` (already a dev dependency, 6.2.5) with different database names, and point both at an in-memory fake server that implements the same contract as the Worker (`baseRev` check, operation-id idempotency, rev cursor). Add a "chaos" transport: drop a response after commit, deliver a request twice, reorder two requests, fail midway, return 426, return an expired-session redirect. Assert convergence: after every interleaving both stores equal the server.
3. **The real Worker API.** Test the Worker and D1 together locally with Wrangler's local D1 and the Workers Vitest integration if it fits Vitest 5 (**UNVERIFIED**, check its supported Vitest version first); assert the contract tests from step 2 pass against it too, and assert the free-tier row counts of a sync.
4. **Two browser contexts as two devices.** Playwright (WebKit is installed here) with two separate browser contexts has two IndexedDB stores and two cookie jars; use `context.setOffline(true)` and a fake clock to take one offline, edit, bring both back. Chromium passing does not stand in for WebKit.
5. **One real device pass**, after the deployed address is live over HTTPS: on the iPad, edit offline in Airplane Mode, reopen cold with no network (the shell must load), then reconnect and watch the Mac. Walk each step in WebKit first, per the existing rule on verifying device-check steps. The worker cannot register over `http://<lan-ip>`, so this check is only valid against the real address or localhost.
6. Include a stale-build case: a client at schema N against a server at N+1 must refuse to push.

**Warning signs:** The only sync test is a happy-path integration test; no test starts from an empty device with a populated server.

**Phase to address:** Built in the sync engine phase and gated in the verification phase.

## Moderate Pitfalls

### Pitfall 16: D1 read replicas and read-your-writes

**What goes wrong:** If read replication is turned on, a device pulls right after its own push from a replica that is behind and does not see its own change, so the cursor logic re-sends or hides it.
**Prevention:** Leave read replication off for one maker. If enabled, use the Sessions API bookmark, or `withSession("first-primary")`, for the pull that follows a write (`.../d1/best-practices/read-replication/`).

### Pitfall 17: Kept drafts, Import and Export interact with sync

**What goes wrong:** Import is refused while a creation draft is kept, and an import replaces local library rows. Under sync an import turns into a large burst of pushes and may overwrite newer central revisions.
**Prevention:** After import, route changes through the outbox (Pitfall 7, item 4), keep the refusal rules, and keep the library out of sync so the "importAll replaces library entries without asking" gap from PROJECT.md cannot reach central.

### Pitfall 18: Access free-plan edges

**What goes wrong:** One-time PIN login is the simplest method and works with just an email. Security scanners can consume a PIN link before the user does, a blocked address still sees "A code has been emailed", and a new PIN invalidates the old one (`.../one-time-pin/`).
**Prevention:** Use the code, not the link, and tell Mark. Expect a 50-user cap before invitees matter (UNVERIFIED, see Gaps).

### Pitfall 19: A new component skips the project's keyboard and token rules

**What goes wrong:** The "update available", "sign in again" and "not synced" controls get a bare `<button>` or a literal colour, failing `tabindex-scan.test.js` or the token rule, or dropping iPad Tab behaviour.
**Prevention:** Build them with `ui/Button.jsx` and the existing tokens, in plain words (no "sync conflict" jargon).

### Pitfall 20: Build and deploy from `main` surprises

**What goes wrong:** Workers Builds has one concurrent build, 3,000 free minutes and a 20 minute timeout; a root directory that does not match the Worker name fails the build; `app/dist` is git-ignored so the build must run in CI. Deploys from `main` ship whatever main holds, including a server schema change that old devices cannot handle (Pitfall 3).
**Prevention:** Set the build root to `app`, build with `npm --prefix app run build`, run `npm --prefix app test` before deploy if the plan allows, and ship server changes backwards-compatibly: new server first, tolerate old clients, then retire.

## Minor Pitfalls

### Pitfall 21: Static Range requests
Workers static assets answer a `Range` request with a full 200, not 206 (`.../billing-and-limitations/`). Irrelevant today; matters only if audio or video is added.

### Pitfall 22: Wrangler and package drift
Cloudflare tooling moves weekly. Wrangler was 4.169.0 and `@cloudflare/vite-plugin` 1.70.2 on 2026-11-27; pin exact versions as the repo does, and re-check docs for the plugin before adopting it.

### Pitfall 23: Clearing site data on the maker's side removes the worker and the local copy together
**Prevention:** The first sign-in after a clear is a bootstrap pull (Pitfall 2), and the unsynced-changes line must be visible before the maker clears anything.

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Whole-record last-write-wins ordered by client time | Smallest code | Silent loss of typed steps; clock-skew bugs | Never for versions; tolerable for a single trivial field only if ordered by server revision |
| Full push and full pull every sync | No cursor code | Free-tier lockout in hours (Pitfall 10) | Never |
| No `owner` column "because one user" | One fewer join | Rewrite of every table, index and cursor when invitees arrive | Never |
| `skipWaiting` plus `clients.claim` for instant updates | New build at once | Swaps code under an open pen or record draft | Only when no draft is open |
| Treating the seed as authored data | No special case | Duplicate seeds, stale seed overwrites | Never |
| Access in front, no JWT check in the Worker | Less code | Bypassed by any route Access does not cover | Never |
| Skipping the privacy policy for the first deploy | Faster first sync | Breaks TRUST-01 | Never |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Cloudflare Access | Public Version URL or `workers.dev` left open; PIN selector as an Include | Access app first; explicit `workers_dev` and `preview_urls`; Emails selector |
| Access with fetch | Treating every failed fetch as offline | `redirect: 'manual'` probe, "sign in again" state, full-page navigation |
| Access with the service worker | Worker handles `/cdn-cgi/*` and cached navigations | Exclude `/cdn-cgi/*`; network-first navigations with a cache fallback |
| Workers static assets | SPA fallback hides missing files and the worker script | Build check; `run_worker_first: ["/api/*"]`; `_headers` for the worker file |
| D1 | Multi-row inserts, unindexed pulls, many queries in one invocation | Single-row statements in `db.batch()`; index on owner and `rev`; page the pull |
| IndexedDB (`idb` 8.0.3) | Open, edit and upgrade under a worker that serves the wrong build | Version gate; lift branches; whole-record round-trip |
| Safari | Relying on `persist()`, Background Sync or `navigator.onLine` | Outbox, foreground triggers, Home Screen install, pull-first bootstrap |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Unindexed "changes since" query | Rows read in the millions | Index on `(owner, rev)` | About 300 rows with three devices polling every 5 s |
| Per-keystroke push | Writes climb | Push on save only | Tens of thousands of writes a day |
| Retry storm with full re-push | Writes hit 100,000 quickly | Idempotent op ids, backoff with jitter | Within hours of one outage |
| Polling while hidden | Requests in the tens of thousands | Visible-only, focus pull | About 100,000 requests a day |
| Large pull payload parsed on 10 ms CPU | Error 1102-style CPU timeouts (UNVERIFIED code) | Page size cap, no JSON re-processing in the Worker | Large first sync of a long history |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Seed recipes and notes inside a public bundle | Private content readable by anyone with the URL | Access in front from the first deploy; no public preview URLs |
| API trusts a client-sent user id | One invitee reads another's recipes | Owner from the verified JWT only |
| Access JWT not verified | Any route Access skips is open | `jose` verify with `aud`, `iss`, `exp`, `nbf` |
| `VITE_` secrets, `.env` and `.dev.vars` in git | Credential leak | `.gitignore` entries, secret scan, `wrangler secret put` |
| Logging record bodies or tokens | Private data in Cloudflare logs | Log ids and counts only |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Silent failure to sync | Maker believes work is safe | Plain "N changes not synced" line, visible always |
| "Offline" shown when the session expired | Maker never signs in again | Separate "Sign in to sync" state |
| Conflict worded in technical terms | Confusion | Plain words, short sentence-case labels, no articles (existing language rule) |
| Update swaps code mid-edit | Lost typing | Prompt to reload at a safe point |
| First launch after install shows an empty app | Looks like data loss | "Getting your recipes" pull-first state with a clear end |

## "Looks Done But Isn't" Checklist

- [ ] **Hosting:** A deep link such as a recipe URL loads cold on the deployed address; `curl` of every URL (production, preview, `workers.dev`) hits the Access login, not the app.
- [ ] **Login:** Sign-out, expired session and a second sign-in all work with the service worker installed; the `/cdn-cgi/` callback is not intercepted.
- [ ] **Offline start:** With Airplane Mode on, a cold launch on the iPad opens the app and every saved recipe; nothing waits on the network before the store opens.
- [ ] **Update:** Build A open, build B deployed, tab A shows the update prompt and an old tab cannot push.
- [ ] **Bootstrap:** A new device and a wiped device both end identical to central; central row counts unchanged by their first sync.
- [ ] **Idempotence:** Every push and pull retried twice leaves the same state.
- [ ] **Quota:** A sync's rows read and written are counted and under budget for three devices.
- [ ] **No delete:** The API has no delete route; the pre-10 reset is not reachable from a synced profile.
- [ ] **Secrets:** `git grep` and `dist/` contain no keys; `.dev.vars*` and `.env*` are ignored.
- [ ] **Policy:** The written policy lists exactly what is synced and nothing else leaves the device.
- [ ] **Immutable versions:** A version with a batch or child cannot be changed by any accepted sync write.

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Public exposure before login | HIGH | Enable Access at once, rotate nothing (no secrets), assume seed text is exposed; restore a private-only address |
| Safari wiped a device | LOW if synced | Sign in, bootstrap pull; unsynced work is gone unless exported |
| Stale shell stuck | MEDIUM | Unregister the worker and clear site data on the device; ship a worker that self-unregisters if needed |
| Duplicate seed on central | MEDIUM | Delete duplicates by id with a one-off script from Time Travel's 7-day history; add the idempotent seed |
| Free-tier lockout | LOW | Wait for 00:00 UTC; fix the poll or retry loop; nothing is lost locally |
| Conflict resolved the wrong way | MEDIUM | Restore from D1 Time Travel (7 days on free) into a copy, then re-enter the record |

## Pitfall-to-Phase Mapping

Phase names are suggestions; the roadmapper owns numbering.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| 1 Public before login | Hosting and login (first) | Outside-the-login `curl` on every URL |
| 2 Safari eviction | Sync design; offline shell | Wipe a device in test and in WebKit; pull-first bootstrap; Home Screen check |
| 3 Stale shell vs schema | Offline shell; version gate in sync | Deploy A then B with an old tab; old client refused |
| 4 Access plus service worker | Hosting and login; offline shell | Expired-session test, callback not intercepted |
| 5 SPA fallback | Hosting and login | Build check; cold deep link; sw file not HTML |
| 6 Clock skew | Sync protocol | Test with skewed device clocks |
| 7 Lost deletes | Sync design | No delete route; wipe test |
| 8 Duplicate seed | Central store; sync | Three empty devices, every interleaving |
| 9 Partial sync and retries | Sync engine | Chaos transport convergence |
| 10 Free-tier burn | Protocol; verification | Counted reads and writes per sync |
| 11 Immutable-version rule | Sync protocol | Concurrent batch-and-edit test |
| 12 Sheet code in pulled rows | Sync protocol | Clashing-pair test |
| 13 Secrets and tenancy | Hosting and login; central store | `git grep`, `dist/` scan, JWT-less request rejected |
| 14 Policy first | Before first API call | Policy file reviewed by Mark |
| 15 Testing | Sync engine; verification | Test ladder in Pitfall 15 |

## Open Decision: two devices change the same thing while offline

Mark decides after this research. Options with their real cost for this data; one recommendation, not a decision.

**What can actually conflict.** Append-only records (batches, tastings, amendments, and a new version or recipe) have unique ids and merge by union: two devices adding different records never conflict. A conflict needs two devices to change the **same existing record** from the same starting point. By the app's rules that is only (a) an editable version (one with no batch or child) and (b) fields of the recipe record, and the second case is rare. Kept drafts are local and are not part of this.

| Option | What it does | Real cost here | Failure mode |
|---|---|---|---|
| **A. Latest save wins, whole record** | The later push replaces the record | Cheapest: a revision per record and one rule. Needs server-ordered "later" (Pitfall 6), not client clocks | Silently drops a version's edited steps, rows or notes from the losing device with no sign anything was lost. Weakest for a version, which is the long text-and-table record |
| **B. Latest wins per field** | Merge the changed fields, later wins per field | A change-set per record and field-level diffing; the version has nested rows and steps, so "field" means a path into arrays, with step and row keys already stable | Interleaves two edits into a combined version neither maker made; the printed Sheet and its stored Sheet code could describe a hybrid nobody reviewed |
| **C. Keep both, say so** | The server accepts one; the other is stored as a sibling version off the same parent, marked "made on the iPad, 14:02, while offline", and a plain notice appears | A `baseRev` check (already needed), one new field on a version, one notice and a way to dismiss or choose; reuses the app's own "child version with lineage" model, so no new storage shape | Clutter: a maker sees two near-identical versions to reconcile; the notice must be in plain words; a rare second conflict on the sibling needs the same rule applied |
| **D. Block and ask** | Hold the second change until the maker chooses | Needs UI before sync can complete and a pending state | Stops sync behind a decision; worst for a phone; not recommended |

**Recommendation (for Mark to accept or change): C for versions, A for everything else.** The version is the one record whose loss hurts and the app already knows how to hold two versions with lineage, so "keep both" is nearly free here and cannot silently destroy a typed recipe. The recipe record's few fields and any other single-valued edits can use whole-record latest-wins ordered by server revision, because losing a stale rename costs a few seconds. Union for append-only records stays automatic. Both rules share one mechanism, the `baseRev` check; the cost of choosing C over A is the sibling-version marker field and one notice component, not a second sync engine. If Mark picks A for versions too, the cost is cheaper code and a documented possibility of silent loss on simultaneous offline edits of one editable version, which for one maker is rare but not zero.

## Gaps to Address

- **Access Free plan size and session limits.** The 50-user figure and the maximum session duration come from third-party pages; the Cloudflare plan page and the account-limits page did not state them. Confirm in the dashboard before promising invitees.
- **Access on `workers.dev` and redeploys.** Docs say Access can protect `workers.dev`, Version URLs and Deployment URLs, but not whether a redeploy resets that. Does Mark own a domain on Cloudflare? If not, `workers.dev` is the only address, and the stability of "a fixed address" depends on the Worker and subdomain names staying fixed.
- **Seed id stability.** Confirm every seed recipe, version, batch and library entry has a fixed id and not `freshId()`.
- **Safari and `persist()` versus the seven-day cap.** Only a real iPad test settles it. Add it to the device-check list.
- **Unchanged-row upsert counting in D1** and the exact CPU cost of a large pull on a 10 ms budget are not documented; measure.
- **Workers Vitest integration.** Check its supported Vitest version before choosing it; Vitest is 5.0.0 here.
- **Web manifest behind Access.** Test `crossorigin="use-credentials"` on the real address.
- **Whether kept drafts should sync.** Mark's call (Pitfall 2).

## Sources

Cloudflare, read 2026-11-28 (HIGH):
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/d1/platform/limits/
- https://developers.cloudflare.com/d1/platform/pricing/
- https://developers.cloudflare.com/d1/worker-api/d1-database/
- https://developers.cloudflare.com/d1/best-practices/read-replication/
- https://developers.cloudflare.com/d1/reference/time-travel/
- https://developers.cloudflare.com/durable-objects/platform/pricing/
- https://developers.cloudflare.com/kv/platform/limits/
- https://developers.cloudflare.com/workers/static-assets/
- https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/
- https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
- https://developers.cloudflare.com/workers/static-assets/headers/
- https://developers.cloudflare.com/workers/configuration/routing/workers-dev/
- https://developers.cloudflare.com/workers/configuration/previews/
- https://developers.cloudflare.com/workers/configuration/secrets/
- https://developers.cloudflare.com/workers/ci-cd/builds/ and .../builds/limits-and-pricing/
- https://developers.cloudflare.com/workers/reference/security-model/
- https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/ (and .../validating-json/, .../cors/)
- https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/
- https://developers.cloudflare.com/cloudflare-one/access-controls/policies/
- https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/
- https://developers.cloudflare.com/cloudflare-one/account-limits/

Browser behaviour (MEDIUM; WebKit primary, rest secondary):
- https://webkit.org/tracking-prevention/ (seven-day cap; Home Screen web apps exempt; IndexedDB, service worker registrations and cache named)
- https://webkit.org/blog/14403/updates-to-storage-policy/ (best-effort versus persistent; persist() granted by heuristics; LRU eviction)
- https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/update
- Background Sync not in Safari: openpwa.net and caniuse search results (secondary)
- Access plus service worker failures (MEDIUM, community): https://github.com/geeera/team-console/issues/284, the Actual Budget PR 4706, and Home Assistant Cloudflare Access recovery projects

Package registry (2026-11-28): wrangler 4.169.0, @cloudflare/vite-plugin 1.70.2, jose 6.2.18, vite-plugin-pwa 2.0.0, workbox-window 7.4.1, idb 8.0.4 (repo pins 8.0.3).

Repo facts: `app/src/store/repository.js`, `db.js`, `seed.js`, `transfer.js`, `domain/sheetCode.js`, `domain/id.js`, `app/package.json`, `.planning/PROJECT.md`.

---
*Pitfalls research for: Cloudflare hosting, login and offline-first sync on an existing IndexedDB app (Sprinkles v2.1)*
*Researched: 2026-11-28*
