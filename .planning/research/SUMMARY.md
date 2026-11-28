# Project Research Summary

**Project:** Sprinkles
**Milestone:** v2.1 Central storage and hosting on Cloudflare (v2.1, not v3.0)
**Domain:** A single-maker, offline-first recipe app (React/Vite SPA over IndexedDB) gaining a Cloudflare-hosted address behind a login, a central D1 store, and per-device sync
**Researched:** 2026-11-28
**Confidence:** MEDIUM overall (HIGH on Cloudflare products, limits and package versions; MEDIUM or LOW on how Access, the service worker and iPad Safari behave together, which no source exercises)

Source files: `STACK.md`, `FEATURES.md`, `ARCHITECTURE.md`, `PITFALLS.md` in this directory. This summary integrates them and lists where they disagree. It does not choose between the disagreements; Mark decides those.

## Executive Summary

Sprinkles v2.1 turns a local-only app into a hosted one. The app is served from one fixed Cloudflare address (a Worker with static assets, built from `main`), sits behind Cloudflare Access with a one-time PIN login for Mark's email, and keeps a full offline copy in each device's IndexedDB. A small `/api/*` Worker stores each maker's records in D1 and gives each record a server-assigned revision. Devices sync in the page, not in the background, because Safari has no Background Sync that this plan can rely on. No sync library fits the existing repository seam, so the sync engine is hand-rolled: a scan-diff of each record against a saved copy of what the server last had, a push-then-pull call, and a revision check on every write. This is cheap to build because almost nothing in this app is ever deleted, ids are UUIDs, and immutable versions and as-made snapshots carry most of the history.

The recommended stack is Workers static assets, `wrangler` 4.169.0, D1, Cloudflare Access (Zero Trust Free), `jose` 6.2.18 for verifying the Access token inside the Worker, and `vite-plugin-pwa` 2.0.0 in `injectManifest` mode for the service worker. The browser bundle gains no runtime dependency. Free-tier headroom is large for one maker (a few hundred API calls a day against 100,000 Worker requests and 100,000 D1 writes), provided sync is triggered by events and not by timers.

The main risks are integration risks, not volume risks. (1) Access, the service worker and iPad Safari interact badly in documented community reports: an expired session can turn sync into a silent "offline" state, and the shell can cache a login redirect. This is the riskiest integration and needs an early device spike. (2) Safari deletes an unused site's IndexedDB after seven days, which can take unsynced changes with it; Home Screen installs are exempt. (3) The conflict rule for two devices editing one record offline is undecided, and the four files recommend four different rules. Mark has to decide it before the last sync phase. Detection and parking can be built before that decision, so it gates only the final phase.

## Corrections and Scope Notes

- **Tastings and amendments are embedded in the batch record, not separate records.** ARCHITECTURE.md corrected the brief and confirmed it in `domain/batch.js`: a batch holds `tasting` (zero or one) and `changed`, and its snapshot is immutable. The roadmap must carry this. A batch is a mutable aggregate that is synced as one record, merged by section where possible.
- **Two files still describe tastings as separate or multiple.** PITFALLS.md (Pitfall 11, and the "append-only" framing in its open-decision section) treats tastings and amendments as append-only records that sync by id. FEATURES.md (conflict table, option B-versions) says "two tastings on one batch both stay" and a "union of tasting entries". Both conflict with the embedded, zero-or-one tasting model in ARCHITECTURE.md and STACK.md. Treat those passages as superseded by the correction; see Disagreements, item 10.
- **Reference tables (library, machines, styles, scales, problems) are read-only and seeded from the build.** Three files say they do not sync. FEATURES.md (T7) says eight stores sync, including all five reference tables. See Disagreements, item 5.
- **All four files were researched the same day (2026-11-28)** against the same Cloudflare pages and npm versions, so there is no date drift between them.

## Key Findings

### Recommended Stack (STACK.md)

Verdict list from STACK.md, with the one-line reason for each:

- **One Worker with static assets, not Pages.** One deployable, one address, one `wrangler.jsonc`. Cloudflare steers new full-stack apps to Workers; static asset requests are free and unlimited, so only `/api/*` counts against the request quota (`run_worker_first: ["/api/*"]`). Pages lacks the Vite plugin and Cron/Logs features.
- **D1 (SQLite) for the central store.** One table of opaque JSON records plus a monotonic change sequence; batched statements are transactions that roll back whole, which is the atomic push the sync needs. Free plan: 5M rows read and 100,000 written per day, 500 MB per database, 7-day Time Travel. Not KV (1,000 writes/day, eventual consistency), not R2 (no queries), not Durable Objects (not needed without live push).
- **Cloudflare Access (Zero Trust Free, one-time PIN by email)** in front of the whole Worker. Login without an identity provider, no passwords, inviting later is adding an email to the policy. Access is edge-enforced before the Worker runs.
- **`jose` 6.2.18 in the Worker** to verify `Cf-Access-Jwt-Assertion` against the team's remote JWKS, checking `iss`, `aud`, `exp`, `nbf`. The Worker must not trust the header or `ctx.access` alone: `ctx.access` is not passed to a Worker that serves static assets.
- **Hand-rolled sync** in the repository seam: outbox or scan-diff, push then pull, run from the page on open, on `online`, on `visibilitychange`, after a debounced save, and on a manual "send now". Rejected libraries: Replicache (maintenance mode), Zero, PowerSync, Dexie Cloud, ElectricSQL, Yjs/Automerge, TinyBase (each needs a non-Cloudflare server, a different store model, or a CRDT format).
- **Service worker via `vite-plugin-pwa` 2.0.0, `injectManifest`, `registerType: 'prompt'`.** Workbox precache of the build, navigation fallback to `index.html` with `/api/` denied, and no caching of API responses. Never `autoUpdate`.
- **Deploy from `main` with Workers Builds** (Git integration). GitHub Actions with `wrangler-action@v4` is the fallback if deploys must be gated on tests. The project has no CI and CI on push is out of scope.
- **Testing:** the existing Vitest 5 suite stays unchanged. Worker tests use `@cloudflare/vitest-plugin` 1.10.0 as a separate Vitest project (its peer range includes Vitest 5). Do not use `@cloudflare/vitest-pool-workers` 0.23.0 (peers Vitest ^4.1 only). See Disagreements, item 3.
- **Versions to pin exactly** (repo convention): `wrangler` 4.169.0, `@cloudflare/vite-plugin` 1.70.2 (optional, see Gaps), `@cloudflare/vitest-plugin` 1.10.0, `vite-plugin-pwa` 2.0.0, `workbox-*` 7.4.1, `jose` 6.2.18. `vitest` stays 5.0.0.
- **Avoid:** Hono or any Worker framework (four routes), Zod or Valibot in the Worker (bodies are opaque), ORMs, TypeScript, KV or R2 as the store, Cron Triggers, Queues, WebSockets, service-worker Background Sync, caching `/api` responses, device clocks for conflict decisions, `wrangler.toml`, and `registerType: 'autoUpdate'`.

**Free-tier budget (verified 2026-11-28):** Worker requests 100,000/day (a few hundred expected); Worker CPU 10 ms per request (JWT verify plus a 50-200 record page; measure once); D1 rows read 5M/day and written 100,000/day (roughly 3 writes per saved record); D1 queries 50 per invocation (`db.batch()` counts as one); D1 row 2 MB; Workers Builds 3,000 minutes/month, one concurrent build; Zero Trust 50 users (seat count unverified on an official page). One maker cannot realistically reach any of these, so the design must avoid polling and unindexed scans, not manage volume.

### Expected Features (FEATURES.md)

**Table stakes (v2.1 must have):**
- T1 Hosted app at one fixed HTTPS address built from `main` (workers.dev or a custom domain; whether Mark has a Cloudflare-hosted domain is unknown).
- T2 Login gate with an explicit Allow rule on Mark's email (not "Login Methods = One-time PIN" as the only include rule).
- T3 The data API verifies the Access token itself and fails closed with 403.
- T4 Owner id on every central record and on the local copy's tag, from the verified identity, so invitees later cost little.
- T5 First sign-in pull with a visible "Getting your copy" state and a clear "Ready to use without a connection" end.
- T6 Offline shell: service worker precache, every route loads offline, the login redirect is never cached, manifest with credentials.
- T7 Local-first writes through the repository seam with a change log; sync as a separate module.
- T8 Sync triggers: open, back online, return to tab, after a debounced save, manual "send now". No timers while hidden.
- T9 Sync state with five states (up to date, changes waiting with a count, sending, offline, failed or sign-in needed), words plus shape, announced via `useAnnouncer`, chrome only, never on the printed Sheet.
- T10 Safe failure: idempotent retries with backoff, plain error, nothing lost.
- T11 Conflict rule with no silent loss of authored records (decision below).
- T12 Sign out with keep or remove choices and a warning about waiting changes.
- T13 Lost-device procedure written down and tested once (Zero Trust revoke; the local copy stays on the device).
- T14 Update prompt that never reloads mid-work; versioned local database and sync protocol; old clients refused.
- T15 Export unchanged and always available from the local copy; import merges by id and sends as changes; import never deletes.
- T16 `navigator.storage.persist()` request and an install hint for Safari tabs.
- T17 Central store seeded once from the seed data, not migrated from devices.
- T18 Plain-words privacy and network policy in the app, shipped before or with the first synced build (TRUST-01).
- T19 "Sign in again" path: a top-level navigation to a gated route that returns the maker to where they were.
- T20 A check that usage stays inside free limits.

**Should have (differentiators, v2.1.x or later):** D2 per-record "waiting to send" marker; D5 recent activity; D3 repair action ("replace this device's copy from the server", export first); D4 device list (needed before revoking a lost device with confidence); D6 send-first at sign out; D7 server-side dated snapshots beyond the 7-day Time Travel window; D8 draft sync (decided against; defer).

**Anti-features (do not build):** silent whole-record last-write-wins; auto-wipe on sign-out or revocation (a signed-out device may hold the only copy of waiting changes); silent first-sync merge or wipe; an "import and replace everything" that would need tombstones; CRDT or real-time collaboration; a custom password system; auto-reload on a new version; colour-only or toast-only sync state; polling every few seconds; third-party analytics, error reporters or CDN fonts; syncing drafts; an in-app invite or sharing UI this milestone.

### Architecture Approach (ARCHITECTURE.md)

Sync sits beside the repository seam, not in front of it. Existing methods stay unchanged; the new engine reads and writes through a small additive sync surface.

**Major components:**
1. **`wrangler.jsonc` and the Worker (`worker/`)**: `index.js` routes `/api/whoami`, `/api/sync`, `/api/session`; `auth.js` verifies the Access JWT with `jose` and fails closed; `sync.js` does revision-checked upserts, cursor pulls and the seed guard; `migrations/*.sql` for D1.
2. **D1 schema**: `makers` (email, random `maker_id`, per-maker sequence counter, `seeded_at`, `min_shape`) and `records` (`maker_id`, table, id, `rev`, `seq`, opaque `body` JSON, `device_id`, timestamp; primary key on maker, table, id; index on maker and `seq`). The Worker never interprets `body`.
3. **`app/src/sync/engine.js`** (no React, no idb): scan-diff, push, pull, merge, apply, scheduling, single-flight via `navigator.locks`.
4. **`app/src/sync/client.js`**: fetch wrapper with `redirect: 'manual'` that classifies outcomes as offline, signed out, server error, or success.
5. **`app/src/domain/syncMerge.js`** (pure, node tests): three-way merge by path with per-table policy; the one place the conflict decision lands.
6. **`repository.js` (additive only)**: `listSyncCandidates`, `applySyncPage` (one readwrite transaction for writes, sync metadata and the cursor), `getSyncState`/`putSyncState`, `markSynced`, `listConflicts`.
7. **`db.js`**: `DB_VERSION` 10 to 11, additive guarded `createObjectStore` for `syncMeta` and `syncState` (and `conflicts`). No drop, no reset.
8. **Service worker (`vite-plugin-pwa`)** precaching the build, navigation fallback that denies `/api/` and `/cdn-cgi/`, and a "new version ready" prompt.
9. **UI**: a quiet `SyncStatus` in the shell built from `ui/Button.jsx` and tokens; a `PageNotice` for "Updated from another device" and "sign in again". Impeccable owns the design.

**Key patterns:** scan-diff against a saved base (no write path can be missed; the base also serves as the merge base); server-assigned revisions, never device clocks; opaque bodies on the server; idempotent everything (identical-body pushes succeed); fail closed on auth, soft on network; the page drives sync and the service worker only serves the shell. Records are synced as the same JSON the store file carries, so one validator set serves import and sync; a pulled record with a newer shape is not written.

**Not synced:** drafts (per-device scratch tied to one device's view; restore deletes a misfit draft, so a pull could destroy a pen) and reference tables (see Disagreements, item 5).

### Critical Pitfalls (PITFALLS.md)

1. **Private recipes reachable before the login exists.** A `workers.dev` route, Version URLs and Preview URLs are public by default; disabling `workers.dev` does not disable Version URLs; redeploy can re-enable the route unless `workers_dev = false` is in the config. *Prevent:* create the Access application and Emails Allow rule before the first deploy; set `workers_dev` and `preview_urls` explicitly; finish phase 1 with an outside-the-login `curl` on every URL.
2. **Safari deletes the local database after seven days of non-use (not Home Screen apps).** Unsynced work is lost, and an empty store can look like "new device" and push a bare seed. *Prevent:* the first sync on any device without a cursor is a pull, never a push of seed; an explicit outbox with a visible "N changes not synced" line; `persist()` called and its answer recorded; install to Home Screen on iPad and iPhone; Export reachable from the same place.
3. **A stale cached shell against a newer schema or API.** An old client can push records with fields it dropped. *Prevent:* a schema/protocol version in every request; the server refuses pushes from clients below `min_shape` with a typed "update the app" error; never whitelist fields (round-trip whole records); prompt to reload rather than `skipWaiting`; `DB_VERSION` bumps must be lift branches, never the pre-10 drop-and-reseed.
4. **Access and the service worker fight.** An expired session turns fetches into cross-origin redirects that look like network failures; the Access callback `/cdn-cgi/access/authorized` can be swallowed by the shell's navigation fallback; the manifest is fetched without cookies. *Prevent:* `redirect: 'manual'` probe and a "Sign in again" state distinct from "offline"; exclude `/cdn-cgi/*` and `/api/*` from navigation fallback; `crossorigin="use-credentials"` on the manifest link; keep the worker updated only when the session is valid and treat a failed update as "keep the old worker". (Evidence is community reports, MEDIUM. This is the item that needs a real device spike.)
5. **SPA fallback hides broken files.** `single-page-application` returns `index.html` with status 200 for any unmatched path, including a missing hashed asset or `sw.js`. *Prevent:* cold-load a nested route on the deployed build; `run_worker_first: ["/api/*"]` so unknown API paths return JSON; a build check that `sw.js` and the manifest exist and no asset URL returns HTML; pin Wrangler and set `compatibility_date` deliberately.
6. **Last-write-wins ordered by device clocks.** iPad and Mac clocks disagree, and a stale offline edit can beat a newer one. *Prevent:* server-assigned integer revisions; a push carries `baseRev`; compare-and-swap; `createdAt` for display only.
7. **Deletes inferred from absence.** No delete exists, so a missing row must mean "not pulled yet" or "not pushed yet", never "deleted". *Prevent:* state in the spec that v2.1 is add-and-update only; no DELETE route, with a test; any future delete adds a tombstone first.
8. **Duplicate seed across devices.** Three devices each running `seedIfEmpty` can double recipes or library rows if any seed id is generated per device. *Prevent:* idempotent central seed keyed by fixed ids; seed-origin rows are never dirty; a test with three empty devices in every interleaving.
9. **Retries and partial pulls wedge sync.** A pull applied through the all-or-nothing import path aborts on one bad Sheet code and never advances. *Prevent:* pull through `applySyncPage` in one transaction; the cursor advances with the page; a bad row is quarantined and reported; every push retry is idempotent by record id and revision.
10. **A chatty sync burns the free tier.** Unindexed "changes since" reads and per-keystroke pushes are the failure modes; a tight poll loop is the largest single risk to the quota. *Prevent:* indexed `seq` cursor; push on save only; event triggers (see Disagreements, item 7); count rows read and written per sync in a test.
11. **Two offline devices break "a version is immutable once it has a batch or child".** *Prevent:* the server refuses to apply a version edit whose `baseRev` predates a batch or child; the edit is kept as a sibling, not applied over the version. Test with a concurrent batch-and-edit.
12. **A pulled row breaks a local invariant (Sheet code).** A clash in `sheetCodeProblems` must not stall every device. *Prevent:* check on the server at write time with a typed error; quarantine on the client; never use the all-or-nothing import path for pulls.
13. **Secrets and tenancy.** Anything `VITE_*` ships to every browser; the API must derive the owner only from the verified token and must reject requests that did not come through Access; `.dev.vars*` and `.env*` are not ignored yet. *Prevent:* `.gitignore` entries in the first hosting commit; `wrangler secret put` for any secret; owner from the JWT in every query.
14. **Network before the policy.** Sync is the first thing that talks to a server. *Prevent:* policy drafted in phase 1 and published before the first app-initiated request (`/api/whoami`); no third-party scripts or fonts; Caveat stays self-hosted.
15. **Testing sync by eye.** Two tabs of one browser share IndexedDB and cookies; they are not two devices. *Prevent:* a test ladder: the engine as a pure module; two `fake-indexeddb` stores against an in-memory fake server with a chaos transport (drop after commit, duplicate delivery, reorder, 426, expired-session redirect); the real Worker against local D1; two Playwright contexts (WebKit, which is installed) with `setOffline`; one device pass on the real HTTPS address.

Moderate and minor pitfalls (read in PITFALLS.md): D1 read replication and read-your-writes (keep replication off); drafts and import interacting with sync; Access free-plan edges (use the PIN code, not the link, because scanners can consume links); new UI skipping the tabindex and token rules; Workers Builds surprises (build root, one concurrent build, a server change that old devices cannot handle, so ship server changes backwards-compatibly); static Range requests; Wrangler drift; clearing site data removes the worker and the local copy together.

## Where the Research Disagrees

The files are not in conflict on the broad shape (Workers, D1, Access with `jose`, hand-rolled sync, `vite-plugin-pwa` with prompt updates, state-based revisions). They disagree on the points below. Each is stated plainly; none is resolved here.

**1. Build order: service worker before or after the central store.**
- ARCHITECTURE.md (explicit): hosting, then login in code, then offline shell (step 3), then central store (step 4). Reason: the shell is the riskiest integration and "do it before data depends on it".
- PITFALLS.md: the pitfall-to-phase map places the offline shell and the version gate in the same window as sync design and the central store; it does not order them.
- STACK.md and FEATURES.md: silent on order.
- Reading of the dependencies: the only hard requirement is that the service worker needs HTTPS (phase 1). The central store needs only the login (phase 2). The server-side version gate is needed before any client sync exists, but not before the service worker. So neither order is forced by the research. Recommendation from ARCHITECTURE.md: shell before store. Roadmapper and Mark to confirm.

**2. The conflict rule (the open decision). Four files, four recommendations.**

The files use the letters A to D differently, so the table maps the options by what they do, not by label.

| Rule (plain description) | STACK.md | FEATURES.md | ARCHITECTURE.md | PITFALLS.md |
|---|---|---|---|---|
| Latest by server order, no trace | Option A: rejected as the whole answer | Option A: rejected ("silent loss") | Option A: rejected for batches | Option A: recommended for everything except versions |
| Latest wins, overwritten copy kept and a plain notice shown | Option C, the "recommended middle": build A's plumbing with retained losing body and "see the other copy" | Option A2: acceptable if nothing new may appear on screen | Option B: losing copy kept in a server table, no UI | Not offered |
| Keep both as sibling or separate copy, with a resolve surface | Option B: "roughly a phase on its own" | Option C and B-versions: recommended for versions and the recipe record | Option C: rejected as the first step; kept as the eventual surface | Option C: recommended for versions (sibling version off the same parent) |
| Merge by path first, keep both only on a true collision | Not offered | Option D not offered; field merge rejected (C in FEATURES) | Option D: recommended with C for batches and versions | Option B (per-field merge): rejected |
| Summary recommendation | Build A's plumbing with C's retention; B stays open | B-versions for versions and recipe; latest-wins by revision for the rest | Path merge for batches (S2 merges silently) and versions kept as a parked conflict; latest-wins for the recipe record | Keep both for versions; latest-wins by server revision for everything else |

Points that all four agree on: detection is a server revision compared with the base revision the edit started from; server order decides, never device clocks; identical content is not a conflict; new records union; the has-batch or has-child guard is needed under every option; the decision gates only the final sync phase (ARCHITECTURE, and STACK says the revision check is required for every option).

Points where they differ and matter most: whether a batch's two offline edits (a tasting from one device and a churn correction from the other) merge silently (ARCHITECTURE: yes, by section) or are a conflict (FEATURES: "one tasting is lost" under latest-wins, so keep both or merge); and whether a version edit that collides becomes a sibling version (FEATURES, PITFALLS) or a parked copy outside the version lists (ARCHITECTURE, which warns against a second version because it pollutes History and Sheet code search).

**3. How Worker tests run against Vitest 5.**
- STACK.md: `@cloudflare/vitest-plugin` 1.10.0 runs in workerd as a separate Vitest project under Vitest 5 (npm peer range `^4.1.0 || ^5.0.0`; the Cloudflare docs say Vitest 5 requires plugin 1.4.0 or later). `@cloudflare/vitest-pool-workers` 0.23.0 peers Vitest 4 only and would force a downgrade.
- ARCHITECTURE.md: `@cloudflare/vitest-pool-workers` cannot share the app's runner. Options: write the Worker handlers as plain functions over a minimal db interface and test them in Node with a SQLite-compatible fake inside the existing Vitest 5 setup; or give `worker/` its own Vitest 4 project. "Decide in the store phase."
- PITFALLS.md: the Workers Vitest integration's supported Vitest version is unverified; check before choosing.
- Status: STACK.md's claim rests on npm peer ranges and a docs statement, which is stronger evidence than the others have. It has not been exercised. The disagreement is whether to trust that evidence now (STACK) or to design the Worker so it does not need workerd in tests (ARCHITECTURE). A spike in phase 4 settles it.

**4. Who seeds the central store, and how.**
- ARCHITECTURE.md: the first device that joins an empty maker pushes its local seed records at revision 0 in one guarded batch; a second device joining at once is harmless. The seed is JS modules, and parsing it in a 10 ms Worker is a risk.
- PITFALLS.md (Pitfall 8) and FEATURES.md (T17): seed the central store once from the deploy, with idempotent inserts keyed by the fixed seed ids; clients never push seed rows.
- Also a conflict inside PITFALLS.md: Pitfall 2 says a device with no cursor "never pushes seed", while ARCHITECTURE.md has the first device do exactly that. Both pull first; the difference is who writes the seed.

**5. Reference tables sync or not.**
- FEATURES.md (T7 and the table of record types): eight stores sync, including library, machines, styles, scales and problems. Catalogue conflicts (the four-core-scale rule) must still hold after a merge.
- ARCHITECTURE.md and PITFALLS.md: reference tables do not sync; they ship in the build and are identical on every device; syncing adds drift risk and no benefit.
- STACK.md: seed tables are not synced; they ship in the build or stay on the device.
- Three files against one. The question also decides whether the central store needs the library at all.

**6. First sign-in when the device already has local data.**
- FEATURES.md (section 2 table): if local and central data both exist, union by id; the same id with different content goes to the conflict rule. Local-only data is sent.
- ARCHITECTURE.md (join flow): if the maker is empty, push the local seed; if the maker is not empty, replace the local record stores with the central copy, gated by an "Export first" prompt only when real local records exist; wipe only when local records are provably seed rows. Never inside the IndexedDB upgrade callback.
- These are different data-loss rules. FEATURES' union keeps local records; ARCHITECTURE's replace discards local records that are not seed. This decision belongs to Mark before the join flow is planned. The research agrees that local data must not be silently merged or wiped on the first sign-in.

**7. Sync triggers: events only, or visible polling.**
- FEATURES.md, STACK.md, ARCHITECTURE.md: event triggers only (open, online, visibility change, after save, manual). ARCHITECTURE says "triggers should be events, not a tight timer"; FEATURES lists polling every few seconds as an anti-feature.
- PITFALLS.md (Pitfall 9 item 4 and Pitfall 10 item 2): a backoff timer while visible, polling every 30 to 60 seconds, plus a focus pull.
- Both are within the free tier for one maker. The difference is whether a foreground maker sees changes from another device without re-opening or re-focusing the app. Mark decides; the default that the most files support is events only.

**8. Where the Workers Builds root and `wrangler.jsonc` live.**
- STACK.md: Workers Builds root directory `app`; `wrangler.jsonc` `main` is `worker/index.js`; the build command is `npm ci && npm run build` and the deploy command includes `wrangler d1 migrations apply`.
- ARCHITECTURE.md: `wrangler.jsonc` at the repo root with `assets.directory` `./app/dist`; `worker/` at the repo root; build command `npm --prefix app ci && npm --prefix app run build`; deploy `npx wrangler deploy`.
- With root directory `app`, the repo-root `wrangler.jsonc` in ARCHITECTURE would not be seen by Workers Builds. This must be settled in phase 1, not during the first failed build.

**9. Whether kept drafts sync.**
- ARCHITECTURE.md, FEATURES.md, STACK.md: no. Drafts stay on the device.
- PITFALLS.md (Pitfall 2 item 5): raised as an open question for Mark. The most exposed data is a kept draft, because a seven-day wipe takes it. Accept the loss with Export as the safety net, or sync drafts as a per-device record. PITFALLS asks that this not be decided silently.

**10. How many tastings a batch holds.**
- STACK.md, ARCHITECTURE.md, and the domain code cited there: a batch holds zero or one embedded tasting; "Record a tasting later" replaces it.
- FEATURES.md (B-versions, the conflict table): "two tastings on one batch both stay" and "the batch tasting case becomes a union of tasting entries".
- PITFALLS.md: tastings are append-only records merged by id.
- The embedded model is the current code. FEATURES' union would be a model change, not a sync rule. The correction in this summary applies: a second tasting on one batch is not a sync question until the model changes.

**11. Access on the whole origin, or a public shell.**
- FEATURES.md raises a choice: gate only the data API and sign-in, and leave the static shell public (it holds app code and the seed library, no private recipe data). It recommends the whole-origin gate first.
- STACK.md, ARCHITECTURE.md, PITFALLS.md: the whole origin is behind Access. PITFALLS notes that the seed recipes and Mark's first-batch notes ship inside the JS bundle, which makes a public shell expose private content.
- The bundle contains private seed content; the public-shell option would expose it. The recommendation of all files is the whole-origin gate. Mark's call, because the decision is about his data.

**12. Minor disagreements (lower stakes).**
- Table and key names differ (`user_id` and `store` in STACK; `maker_id` and `tbl` in ARCHITECTURE). Pick one before migrations.
- D1 rows-written accounting: STACK assumes 3 to 4 writes per record write, ARCHITECTURE assumes 3, PITFALLS says assume unchanged upserts also count. All within budget.
- Library size: 111 entries (ARCHITECTURE, FEATURES) against "26 or 112 in different docs" (PITFALLS). Confirm against `data/`.
- Export and import: FEATURES says import should show "last sent" in the export panel; the other files do not mention it.

## Implications for Roadmap

The research supports a six-phase structure with a short verification phase. Phase numbers are suggestions; the roadmapper owns numbering. Phases 1 and 2 can be one phase if the Access spike is quick.

### Phase 1: Hosting and login (first; nothing ships ahead of the login)
**Rationale:** Every later phase needs a fixed secure address and a gate in front of it. The Access and Worker-level plan questions are cheapest to answer first.
**Delivers:** `wrangler.jsonc` (SPA fallback, `run_worker_first: ["/api/*"]`, `workers_dev` and `preview_urls` explicit); Workers Builds on `main` with the root directory settled (Disagreement 8); Access application with an Emails Allow rule and one-time PIN (added in the dashboard before the first deploy); a curl check that every URL redirects to Access; `.gitignore` for `.dev.vars*` and `.env*`; a build check that `sw.js` and the manifest exist; a cold deep-link load; settled decision on custom domain or workers.dev.
**Addresses:** T1, T2 (and the shell-is-private part of T6).
**Avoids:** Pitfalls 1, 5, 13 (and 20).
**Uses:** Workers static assets, Workers Builds, Access, `wrangler` 4.169.0.
**Research flag:** Needs a short spike: whether Worker-level Access works on the Zero Trust Free plan without a payment method (STACK, UNVERIFIED); the Access session duration; that the policy blocks unlisted emails.

### Phase 2: Login in code and the privacy policy
**Rationale:** The Worker must verify the token before any data API exists. The policy must exist before the first app-initiated request.
**Delivers:** `worker/index.js` and `worker/auth.js` with `jose` verification (JWKS cached, `iss`, `aud`, `exp`, `nbf`, fail closed with 403); `/api/whoami`; `/api/session` as the top-level re-authentication path; "signed in as" in the app; the plain-words TRUST-01 policy drafted and reviewed by Mark, published before `/api/whoami` is called from the app; the `workers_dev`/preview decision enforced by a test.
**Addresses:** T3, T19 (sign-in part), the policy half of T18.
**Avoids:** Pitfalls 13, 14, 4 (partly); a JWT-less request must be rejected.
**Uses:** `jose` 6.2.18.
**Research flag:** Spike the expired-session path on iPad Safari: whether `fetch` with `redirect: 'manual'` gives a detectable opaque redirect (STACK and ARCHITECTURE, UNVERIFIED).

### Phase 3: Offline shell
**Rationale:** Offline open is the decided requirement and the riskiest integration. It depends only on HTTPS and login, not on data, so it can be proven before data depends on it.
**Delivers:** `vite-plugin-pwa` 2.0.0 `injectManifest` with `src/sw.js` (Workbox precache, `NavigationRoute` to `/index.html` denying `/api/` and `/cdn-cgi/`); `registerType: 'prompt'` and a "new version ready" banner that never reloads mid-work; `crossorigin="use-credentials"` manifest; `navigator.storage.persist()` requested and its answer recorded; Add to Home Screen guidance on iPad and iPhone; `_headers` for `/sw.js` and `/index.html` (no-cache).
**Addresses:** T6, T14 (update prompt), T16.
**Avoids:** Pitfalls 3, 4, 5, 2 (install guidance and persist).
**Uses:** `vite-plugin-pwa`, `workbox-precaching`, `workbox-routing`, `workbox-window` 7.4.1.
**Research flag:** Yes, high risk. Device spike on iPad Safari: airplane-mode cold start, expired session, Access callback not intercepted, a new build while an old tab is open, service worker update failing cleanly after expiry, whether the Access login completes inside a Home Screen app (LOW confidence; may need a fallback to a Safari tab). Whether `vite-plugin-pwa` 2.0.0 option names and Vite 8 behaviour match (unverified).

### Phase 4: Central store
**Rationale:** The server is independent of the client and can be built and tested with scripted requests before any device sync exists. It needs the login but not the service worker, so it can come before or after Phase 3 (Disagreement 1).
**Delivers:** D1 database and migrations (`wrangler d1 migrations`, forward only); `makers` and `records` tables with the index on maker and `seq`; `/api/sync` with conditional upsert in `db.batch()` (`rev` compare-and-swap, identical-body no-op), server sequence blocks, cursor pull with a page size cap, `min_shape` refusal, body size cap (256 KB or 1 MB, the two files differ), a table allow-list and no DELETE route; idempotent seed with fixed ids (from the deploy or the first device, Disagreement 4); the Sheet code uniqueness check on the server; Worker tests (Disagreement 3).
**Addresses:** T4, T17, T10 (server half), T20.
**Avoids:** Pitfalls 6, 7, 8, 10, 12, 13 (owner column), 3 (version gate).
**Uses:** D1, `jose` (from Phase 2), `@cloudflare/vitest-plugin` 1.10.0 or the plain-function alternative.
**Research flag:** Yes, for the Vitest approach (Disagreement 3) and D1 accounting (unchanged-row upserts, index writes, the 50-query limit with batches; all UNVERIFIED). Exercise with scripted requests before the client exists.

### Phase 5: Sync client, local schema and status
**Rationale:** This is the spine of the milestone. It depends on the server contract (Phase 4) and, for the join flow, on the offline shell (Phase 3). Detection and parking can be built before the conflict decision.
**Delivers:** `DB_VERSION` 11 with additive guarded stores (`syncMeta`, `syncState`, and `conflicts` if chosen); `repository.js` sync surface (additive only); `sync/engine.js` (scan-diff against the saved base, push then pull in one call, `applySyncPage` in one transaction, single-flight lock, bounded rounds); `sync/client.js` (outcome classification; never marks records unsynced on error); event triggers (Disagreement 7); the join and first-pull flow with the chosen local-data rule (Disagreement 6) and the "Export first" gate; device id; the five-state sync status built from `ui/Button` and tokens, announced via `useAnnouncer`; "Updated from another device" notice; sign-out with keep or remove choices and a warning about waiting changes; a quota-paused state; import and export reconciled with sync (import sends as changes; never deletes); kept-pen protection when a pull touches the same unbatched version.
**Addresses:** T5, T7, T8, T9, T10, T12, T15, D2 (if cheap).
**Avoids:** Pitfalls 2, 7, 8 (dirty tracking), 9, 15 (test ladder), 17, 19, 23.
**Uses:** `fake-indexeddb` 6.2.5 (already installed), `idb` 8.0.3 unchanged, `navigator.locks`.
**Research flag:** Yes. Scan-diff cost on an iPad with real record counts (measure; the fingerprint helper may be too slow); join edge cases (evicted devices, two devices joining at once, a device with real records); the chaos-transport convergence tests.

### Phase 6: Conflict rule and its surface
**Rationale:** The one decision that gates this phase is Mark's. Everything before it can be built with the detection and parking in place, so a late decision does not block the milestone.
**Delivers:** The chosen resolver in `syncMerge.js` (Disagreement 2); the batch merge by section, if chosen; parked copies in `conflicts` (or a sibling version), never a second batch; the plain-words notice and the "see the other copy" or "needs a look" surface, designed by Impeccable first; tests S2 to S5 with two devices in the same process; the has-batch or has-child guard enforced by the server (Pitfall 11).
**Addresses:** T11, and D1 if keep-both is chosen.
**Avoids:** Pitfalls 6, 11, 12 (and the silent-loss anti-feature).
**Research flag:** Yes. Design surface (Impeccable brief, then a GSD plan), copy in plain words, and the rule for a conflict on a sibling. If Mark chooses latest-wins with a notice (A2), this phase is small.

### Phase 7: Verification and device UAT
**Rationale:** Only real devices can show that the Access, service worker, IndexedDB and sync chain works on Safari. Do this after the deployed HTTPS address is live.
**Delivers:** Offline matrix across Mac, iPad and iPhone including a wiped device; the Playwright WebKit two-context test; the iPad pass (airplane mode, reconnect, watch the Mac); the stale-build refusal test; a measured rows-read and rows-written count per sync; the sign-out and lost-device procedure tested once (T13); the policy checked against what is sent.
**Addresses:** T13, T20, the verification of all P1 items.
**Avoids:** Pitfall 15 (testing by eye) and the "looks done but isn't" list in PITFALLS.md.
**Research flag:** Standard once the earlier spikes are done; device steps must be walked in WebKit first (existing rule).

### Phase Ordering Rationale

- The login comes before any data API, because the Worker must verify the token before it serves anything, and because hosting never ships ahead of the gate.
- The offline shell and the central store are independent: each needs only phase 1 or 2. Shell before store is ARCHITECTURE's recommendation, because the shell is the largest unknown and should be proven before data depends on it. Store before shell is equally supported by the dependency reading.
- The client sync waits for both the server contract and the shell, because the join flow needs the offline copy to survive a reload.
- The conflict decision is isolated in the last sync phase. Detection, revisions and parking are the same under every option, so the decision blocks only Phase 6.
- Policy (Phase 2) precedes any app-initiated network call (`/api/whoami`), which satisfies TRUST-01.

### Research Flags

Needs a research spike or decision during planning:
- **Phase 1:** Worker-level Access on the Zero Trust Free plan; session duration; custom domain or workers.dev.
- **Phase 2:** expired-session behaviour of a script `fetch` on iPad Safari.
- **Phase 3:** service worker plus Access plus iPad Safari, including the Home Screen login and update-after-expiry; `vite-plugin-pwa` 2.0.0 option names with Vite 8; interaction with the Cloudflare Vite plugin if used.
- **Phase 4:** Worker test runner choice (Disagreement 3); D1 write accounting; the seed id stability check (PITFALLS: confirm every seed id is fixed, not `freshId()`; ARCHITECTURE says the recipe slugs are fixed, from `data/seed-recipes.js`).
- **Phase 5:** scan-diff cost on device; the join flow for evicted and fresh devices; the local-data rule.
- **Phase 6:** the conflict surface design.

Standard patterns, research can be skipped at planning time:
- **Phase 1 hosting configuration** once the Access spike is answered: Workers static assets with SPA fallback and Workers Builds are documented and HIGH confidence.
- **Phase 4 D1 schema and revision-checked upsert:** plain SQL and documented `batch()` semantics.
- **Phase 7 offline matrix** is execution, not research.

## Decisions for Mark

The research does not resolve these. Each needs an answer before the phase named.

| # | Decision | Options from the research | Needed before |
|---|---|---|---|
| 1 | Conflict rule for the same record edited offline on two devices | See Disagreements 2 (A2, B, C, D; FEATURES recommends B-versions for versions and the recipe; PITFALLS recommends keep-both for versions; ARCHITECTURE recommends path merge plus keep-both for batches and versions; STACK recommends latest-wins kept plus notice) | Phase 6 (detection can start earlier) |
| 2 | First sign-in with local data on a device | Union by id (FEATURES) or replace with an Export gate (ARCHITECTURE) (Disagreement 6) | Phase 5 join flow |
| 3 | Who seeds central, and whether reference tables sync | Disagreements 4 and 5 | Phase 4 |
| 4 | Sync triggers: events only, or visible polling every 30 to 60 s | Disagreement 7 | Phase 5 |
| 5 | Address: workers.dev or a custom domain (does Mark have a domain on Cloudflare?) | Both work for Access and the fixed address; a custom domain needs its nameservers on Cloudflare | Phase 1 |
| 6 | Whole-origin Access gate, or public shell (Disagreement 11) | Recommended: whole origin | Phase 1 |
| 7 | Drafts: keep device-local (recommended by most files), or sync | Disagreement 9 | Phase 5 |
| 8 | Accept the Safari seven-day eviction risk for Safari tabs, or require Home Screen installs on iPad and iPhone | STACK and PITFALLS recommend Home Screen install; the Access login inside a Home Screen app is unverified | Phase 3 |
| 9 | Deploy gate: Workers Builds (recommended) or GitHub Actions gating on tests | STACK; ARCHITECTURE notes the change in habit: a push to `main` now deploys | Phase 1 |
| 10 | Whether the policy names the Cloudflare account and the Access logs, and how "delete everything" is performed | FEATURES section 9 and PITFALLS Pitfall 14 | Phase 2 |
| 11 | Whether a lost device needs a device list before the first sign-out feature is built | FEATURES D4 (deferred) | Phase 6 or later |

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH on Cloudflare products, limits and npm versions; MEDIUM on integration | Read from developers.cloudflare.com and npm on 2026-11-28. Access plus service worker plus iPad, the Cloudflare plugin with `vite-plugin-pwa`, and LAN `vite preview` with the Worker are not exercised in any source. |
| Features | MEDIUM | Code and Cloudflare limits are HIGH. Comparable apps (Paprika, Joplin, Notion, Dropbox) are vendor or secondary sources; Notion and Dropbox are LOW. The Access seat count and the Home Screen login are LOW. |
| Architecture | MEDIUM-HIGH | Code-based reasoning is HIGH; the sync design itself is MEDIUM until a spike proves it. The service worker and Access interplay is MEDIUM (community reports). |
| Pitfalls | MEDIUM-HIGH | Cloudflare limits are HIGH. Safari storage is MEDIUM (WebKit primary, the persist-versus-seven-day interaction unresolved). Access plus service worker is MEDIUM (community post-mortems, not Cloudflare docs). |

**Overall confidence:** MEDIUM. The hosting, database, login and free-tier parts are well documented. The sync design is sound on paper but untested, and the riskiest integration (Access, service worker, iPad Safari) has only community evidence. The conflict rule is undecided.

### Gaps to Address

Every item the four researchers marked unverified, grouped by file. Each needs a spike, a dashboard check, or a device check before the phase that depends on it. None has been confirmed.

**STACK.md (Unverified, to settle by a spike or by Mark):**
1. Worker-level Access on Zero Trust Free, and whether enabling Zero Trust asks for a payment method. Phase 1.
2. What a script `fetch` receives from Access after expiry (status, redirect, CORS), and whether `redirect: 'manual'` yields a detectable opaque redirect on iPad Safari. Phase 2.
3. The maximum Access session duration (the configurable range was not stated on a readable page). Phase 1.
4. Email-PIN login inside an iOS or iPadOS Home Screen web app. Phase 3.
5. `vite preview --host` serving the Worker over the LAN, and the Cloudflare Vite plugin and `vite-plugin-pwa` in one Vite config. Phases 3 and 7.
6. Whether index entries count toward D1 "rows written" (assumed yes). Phase 4.
7. The free-plan per-object Durable Object storage limit (docs contradict themselves). Not needed unless Durable Objects are adopted.
8. The Cloudflare Vite plugin working with `vite-plugin-pwa` (both use the Vite environment API; not tested together). Phase 3.

**FEATURES.md (flagged LOW or unverified):**
9. Zero Trust Free seat count and what the sign-up asks for (LOW; the sign-up asks for payment details). Phase 1.
10. The Access login completes inside an iPad Home Screen app and returns to the app (LOW). Phase 3.
11. A signed-out fetch from the service worker arrives as an opaque redirect distinguishable from offline (MEDIUM). Phase 2 or 5.
12. A service worker update succeeds or fails cleanly when the session has expired (MEDIUM). Phase 3.
13. D1: whether a batch of statements counts as one of the 50 queries per invocation, and rows read counted by rows scanned (MEDIUM). Phase 4.
14. Safari: Background Sync absent (MDN table not read), whether `persist()` overrides the seven-day rule, and Add to Dock on Mac Safari (LOW to MEDIUM). Phase 3.
15. Whether Mark has a domain on Cloudflare (MEDIUM). Phase 1.
16. Whether Preview URLs are protected for the Worker in his account (HIGH that it needs checking). Phase 1.
17. Access log retention of 24 hours (LOW, third-party only). Phase 2 (policy).
18. Notion and Dropbox conflict behaviour (LOW; secondary sources only).
19. Access and CORS for a cross-origin `fetch` and the expired-session flow in a PWA (MEDIUM).

**ARCHITECTURE.md (unverified or to confirm in a spike):**
20. Access Free seat count from an official page (secondary sources say 50). Phase 1.
21. `vite-plugin-pwa` 2.0.0 option names and behaviour with Vite 8 (unverified; "check at phase time"). Phase 3.
22. The exact response an expired Access cookie gives a same-origin fetch on iPad Safari (opaque redirect or error). Phase 2.
23. Safari support for Background Sync (assumed absent) and Web Locks (assumed present in current Safari). Phase 5.
24. Whether Mark has a Cloudflare-hosted domain (the workers.dev name exposes his account subdomain). Phase 1.
25. A `_headers` file for cache control of `sw.js` and hashed assets on Workers assets. Phase 3.
26. Real quantity and size of records on the three devices (sets scan cost and the wipe decision). Phase 5; a precondition for the join flow.
27. D1 rows-written accounting beyond the documented index rule. Phase 4.

**PITFALLS.md (Gaps to Address):**
28. Access Free plan size and session limits (third-party pages only). Phase 1.
29. Access on `workers.dev` and whether a redeploy resets its protection. Phase 1.
30. Seed id stability: confirm every seed recipe, version, batch and library entry has a fixed id, not `freshId()` (ARCHITECTURE reports the recipe slugs are fixed, from `data/seed-recipes.js`; PITFALLS marks it UNVERIFIED). Phase 4, a precondition for the seed decision.
31. Safari and `persist()` against the seven-day cap; add to the device-check list. Phase 3 and 7.
32. Unchanged-row upsert counting in D1, and the CPU cost of a large pull on a 10 ms budget. Phase 4 and 7.
33. The Workers Vitest integration's supported Vitest version (PITFALLS) versus `@cloudflare/vitest-plugin` peer range (STACK). Phase 4 (Disagreement 3).
34. Web manifest behind Access with `crossorigin="use-credentials"` on the real address. Phase 3.
35. Whether kept drafts should sync (Mark's call). Phase 5 (Decision 7).
36. Access one-time PIN scanners consuming the link before the user (Pitfall 18; the code, not the link, is the workaround). Phase 2.
37. Pitfall 10 quota figures that are the authors' estimates (about 300 rows; polling costs), not measured. Phase 7.
38. Error 1102-style CPU timeouts for large pulls (UNVERIFIED code, flagged in PITFALLS). Phase 4 and 7.

**Cross-file gaps (not flagged by one file alone):**
39. Whether the Access login and the service worker update can both work once the session expires (Phases 2 and 3; the most important single spike).
40. Library size: 111 entries (ARCHITECTURE, FEATURES) against "26 or 112" (PITFALLS). Confirm against `data/` before the reference-table decision (Disagreement 5).

## Sources

Aggregated from the four research files. Cloudflare and WebKit pages were read on 2026-11-28; community and vendor pages are MEDIUM or LOW as marked.

**HIGH (official docs and npm, 2026-11-28):**
- Workers platform limits and pricing; static assets (SPA fallback, `run_worker_first`, `_headers`, billing); Pages to Workers migration guide; Workers Vite plugin; `wrangler.jsonc` configuration; Workers Builds and limits; workers.dev and preview URLs; Access on Workers and the Access JWT validation page (`jose`); Access session management, CORS and authorization cookie; One-time PIN; Access policies; Zero Trust plan page (Free, 50 users per secondary sources); D1 pricing, limits, Worker API (`batch`), read replication, Time Travel; Durable Objects and KV pricing; R2 pricing; Workers Vitest integration (`@cloudflare/vitest-plugin`).
- WebKit: tracking prevention (seven-day cap, Home Screen exemption); storage policy and `persist()` heuristics; Safari 17.2 cookie copy to Home Screen apps; WWDC23 "What's new in web apps".
- npm registry (`npm view`, 2026-11-28): wrangler 4.169.0, `@cloudflare/vite-plugin` 1.70.2, `@cloudflare/vitest-plugin` 1.10.0, `@cloudflare/vitest-pool-workers` 0.23.0, jose 6.2.18, vite-plugin-pwa 2.0.0, workbox 7.4.1, vitest 5.0.0 and 5.1.2, and the alternatives considered (better-auth, Replicache, Zero, PowerSync, Dexie Cloud, ElectricSQL, Yjs, Automerge, TinyBase).
- Code read (ARCHITECTURE and FEATURES): `app/src/store/db.js`, `repository.js`, `transfer.js`, `seed.js`, `domain/batch.js`, `domain/id.js`, `domain/sheetCode.js`, `domain/firstVersion.js`, `domain/draft.js`, `ui/useBatchRecording.js`, `main.jsx`, `router.jsx`; `.planning/PROJECT.md`; `product-requirements/04-requirements.md` (TRUST-01, UX-01) and `03-decision-register.md` (D16).

**MEDIUM (community reports, vendor help pages, secondary):**
- Access with PWA manifests and service workers: Cloudflare Community "Cloudflare access manifest.json issues"; GitHub `geeera/team-console` issue 284 (and its fix PR 286), `vjt/grappa-irc` issue 2530, `nocoo/giraffe` PR 147, `tkgstrator/rialto` PR 557, `angular/angular` issue 36068; Gramps Web community thread on expired Access sessions; Actual Budget PR 4706; Home Assistant Cloudflare Access recovery projects.
- `vite-plugin-pwa` releases and inject-manifest guide.
- Paprika sync modes (Android guide and support article); Joplin conflict help (joplinapp.org/help/apps/conflict/, MEDIUM-HIGH).
- MDN Background Synchronization API (limited availability); MDN storage quotas; MDN `ServiceWorkerRegistration.update`.
- caniuse Background Sync pages (via search summary).

**LOW (secondary or general knowledge only):**
- Notion offline conflict behaviour (third-party write-ups); Dropbox "conflicted copy" (general knowledge, not re-checked); Zero Trust Free "50 users" and Access log retention of 24 hours (third-party pricing pages only).

---
*Synthesized for: Sprinkles v2.1 Central storage and hosting on Cloudflare*
*Researched: 2026-11-28*
*Ready for roadmap: yes, once Decisions 1 to 4 have answers or are carried as open questions into the phase plans*
