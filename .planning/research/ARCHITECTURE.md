# Architecture Research

**Domain:** Offline-first recipe app (React/Vite SPA over IndexedDB) gaining Cloudflare hosting, a login, and a central store that each device syncs with
**Milestone:** v2.1 Central storage and hosting on Cloudflare (call it v2.1, not v3.0)
**Researched:** 2026-11-28
**Confidence:** MEDIUM-HIGH. Cloudflare limits and product behaviour are HIGH where tagged [verified] (read from developers.cloudflare.com on 2026-11-28). The sync design is reasoned from the code in app/src/store and is MEDIUM until a spike proves the Access plus service-worker plus iPad Safari interplay (flagged below). Anything tagged [unverified] was not confirmed against an official source.

## Verdicts up front

| Question | Answer |
|----------|--------|
| Where does sync sit? | Beside the repository seam, not in front of it. A new framework-free engine reads and writes through a small **additive sync surface in repository.js**. Every existing repository method, every domain module and every UI component stays as it is. |
| How are local changes found? | By **comparing each stored record with a saved copy of what the server last had** (a scan-diff), not by hooking each write. No write path can be missed, importAll is covered, and nothing in the domain changes. A decorator on the repository only nudges "something changed, sync soon". |
| What does a record need to be syncable? | Almost nothing new inside the record. Ids are already collision-free UUIDs (domain/id.js). Sync bookkeeping lives in **side stores** (syncMeta, syncState), so the records, the store file format (STORE_SCHEMA_VERSION 9) and export/import do not change. No tombstones (nothing is ever deleted). No timestamps (a server revision number detects change). |
| Server | One Cloudflare Worker serving the built app as static assets and a small JSON API under /api/*, with **D1** (SQLite) holding records as opaque JSON bodies keyed by (maker_id, table, id). Partition by maker_id taken only from the verified login token, never from the request. |
| Login | **Cloudflare Access** in front of the whole hostname (one-time PIN by email), plus the Worker verifying the Cf-Access-Jwt-Assertion token itself. Inviting someone later is adding an email to the Access policy. |
| Drafts | **Do not sync.** They are per-device scratch with structural fit checks tied to one device's view of a version. |
| Conflicts | Detection is built the same way whatever Mark decides (a per-record revision check). What differs is one pure resolver function, so the open decision does not block the build until the last sync phase. See "The open decision". |
| Biggest hidden work | A **service worker** (the app has none today, and "fully offline" needs one) and making it coexist with Access. This is the riskiest integration and has documented failure modes. |

## Facts about the existing store that drive the design (read from code, 2026-11-28)

- app/src/store/db.js opens IndexedDB database sprinkles at DB_VERSION 10 with stores versions, batches (index by-version), recipes, drafts (keyPath versionId), library, machines, styles, scales, problems. It is the only importer of idb.
- repository.js is the seam. It has **no delete for recipes, versions or batches**. importAll puts and never deletes (D-14). Only drafts are deleted. So **tombstones are not needed in v2.1**.
- **Correction to the brief:** tastings and amendments are **not** separate records. createBatch in domain/batch.js embeds `tasting` (zero or one) and `changed` (a timestamp) in the batch; completeRecord replaces `churn` and `tasting` wholesale and stamps `changed`. A batch is therefore a **mutable aggregate** (Correct, Record a tasting later), with an immutable `snapshot` (rows, coefficients, scale and problem definitions cloned once, never retaken).
- Records carry no updatedAt. Version has createdAt, batch has recordedAt and changed. Drafts have updatedAt. Change detection must not rely on clocks.
- New ids come from freshId() (UUID v4, domain/id.js). Seed records have fixed slug ids (e.g. olive-oil-ice-cream-v1) from data/seed-recipes.js (7 recipe groups).
- Sheet code is derived from the version id (codeFromVersionId) and stored; the same id gives the same code on any device. sheetCodeProblems enforces uniqueness across stored versions inside putVersionChecked and importAll; catalogConflicts guards scales and problems in importAll.
- Version writes: createVersion, saveVersion with expected (refuses has-batch and changed with VersionChangedError), createRecipeWithVersion, saveFirstVersionOver (refuses has-batch, has-child, changed). A version is editable until it has a batch (pen save-over) or, for a first version, until it has a batch or a child.
- Reference tables (library 111 entries, machines, styles, scales, problems) are seeded from the build when empty and are read-only in the UI. Versions and batches embed clones, so a reference row never moves a stored figure.
- Existing multi-tab guards (expected checks, single-transaction seeds, the blocking handler in db.js that closes and reloads) already treat another writer as a normal case. A sync writer is "another tab" to them.
- The app makes no network calls today (fonts are vendored). Any fetch is new and falls under TRUST-01.

## System overview

```
 Device (each of Mac, iPad, iPhone)                          Cloudflare (one account, free tier)
┌──────────────────────────────────────────────────────┐   ┌──────────────────────────────────────┐
│ React UI (ui/*)  ── unchanged ──┐                    │   │  Access (login, OTP email)           │
│ Domain (domain/*) ── unchanged ─┤                    │   │     │ Cf-Access-Jwt-Assertion         │
│                                 ▼                    │   │     ▼                                 │
│                    repository.js (the seam)          │   │  Worker                               │
│        existing methods unchanged + NEW sync surface │   │   ├─ static assets (app/dist, SPA     │
│                      │                               │   │   │  fallback)  ← free, no Worker run │
│                      ▼                               │   │   └─ /api/*  (run_worker_first)       │
│        db.js (idb)  IndexedDB  DB_VERSION 11         │   │        verify JWT (jose) → maker_id   │
│   recipes versions batches drafts library …          │   │        POST /api/sync  push+pull      │
│   + syncMeta + syncState (+ conflicts)  NEW stores   │   │        GET  /api/whoami               │
│                      ▲                               │   │          │                            │
│   sync/engine.js (NEW, no React) ── fetch /api ──────┼───┼──────────┘                            │
│    scan-diff · push · pull · merge · apply           │   │          ▼                            │
│   domain/syncMerge.js (NEW, pure)                    │   │   D1: makers, records  (+ superseded) │
│   service worker (NEW): precaches the build          │   └──────────────────────────────────────┘
└──────────────────────────────────────────────────────┘
```

## Component responsibilities: new vs modified

| Component | New / Modified | Responsibility |
|-----------|----------------|----------------|
| wrangler.jsonc (repo root) | NEW | Worker name, assets.directory ./app/dist, not_found_handling single-page-application, run_worker_first ["/api/*"], D1 binding, compatibility_date 2025-04-01 or later |
| Cloudflare git integration (Workers Builds) | NEW (dashboard) | Build and deploy on push to main; build command `npm --prefix app ci && npm --prefix app run build`, deploy `npx wrangler deploy` |
| Access application + policy | NEW (dashboard) | Login gate for the production hostname and preview URLs; email allow-list |
| worker/index.js | NEW | Tiny fetch handler, three routes, no framework |
| worker/auth.js | NEW | Verify the Access JWT (jose), return email, fail closed with 403 |
| worker/sync.js | NEW | Revision-checked upserts, cursor pull, seed-once, min-shape check |
| worker/migrations/*.sql | NEW | D1 schema, applied with `wrangler d1 migrations apply` |
| app/src/sync/engine.js | NEW (no React, no idb) | Scan-diff, push, pull, merge, apply, scheduling, single-flight lock |
| app/src/sync/client.js | NEW | fetch wrapper: same-origin, redirect manual, maps outcomes to offline / signed-out / error |
| app/src/domain/syncMerge.js | NEW (pure, node tests) | Three-way merge by path; per-table policy; the one place the conflict decision lands |
| app/src/store/repository.js | MODIFIED, additive only | Adds listSyncCandidates, applySyncPage, getSyncState/putSyncState, markSynced, listConflicts. No existing method changes. |
| app/src/store/db.js | MODIFIED | DB_VERSION 11; guarded additive createObjectStore for syncMeta, syncState (and conflicts). No reset. db.test.js ratchets updated. |
| app/src/store/transfer.js | MODIFIED (small) | Export the per-record validators so pulled records are validated before they are written |
| app/src/main.jsx | MODIFIED | After seedIfEmpty and mount, start sync without awaiting it. Boot never waits on the network. |
| app/src/ui/Shell.jsx + SyncStatus | MODIFIED + NEW | A quiet status (last synced, offline, signed out, needs a look). Built from Button.jsx and tokens; Impeccable owns the design. |
| ui/PageNotice | REUSED | "Updated from another device" and "sign in again" lines |
| Service worker (via vite-plugin-pwa) | NEW | Precache the build, navigation fallback with denylist, update prompt |
| app/vite.config.js, app/package.json | MODIFIED | PWA plugin; no Cloudflare Vite plugin needed for v2.1 |
| Privacy and network policy | NEW (doc) | TRUST-01 requirement; written before the first fetch ships |
| domain/*, ui/* pages, seed.js, seedTables.js | **UNCHANGED** | |

Not needed: Hono (three routes), zod, a state library, Durable Objects, KV, R2, Queues.

## Recommended structure

```
wrangler.jsonc
worker/
├── index.js            # route table: /api/whoami, /api/sync, /api/session
├── auth.js             # jose JWT verify against the team JWKS, audience check
├── sync.js             # push/pull/seed handlers over a small db interface
└── migrations/0001_init.sql
app/src/
├── sync/
│   ├── engine.js       # orchestration, scheduling, single-flight (navigator.locks)
│   └── client.js       # fetch + outcome classification
├── domain/syncMerge.js # pure merge and policy
└── store/repository.js # + sync surface (only idb path stays db.js)
```

Rationale: the Worker stays a separate directory with its own tiny surface so Vitest 5 and the Vite build never import it. The engine is plain JS with no idb import (repository.js is the only path to the store, per the project convention). The merge lives in domain/ because it is pure and knows the record shapes; it runs under the node test environment like the rest of domain/.

## What each record type needs, and how it behaves under sync

| Record | Mutation profile (from code) | Sync behaviour |
|--------|------------------------------|----------------|
| recipes {id, name, description} | Rename (saveRecipe); written with a first version | Synced. Tiny, cosmetic; field-level merge makes name vs description edits never collide. |
| versions | Created once; editable by pen save-over until a batch exists; first version editable until batch or child; sheetCode and createdAt never change | Synced. **A version that has a batch is treated as frozen by the merge.** An incoming edit to a frozen version is not applied; it is parked as a conflict (see S5 below). New child versions are inserts with unique ids: never conflict. |
| batches | Created with immutable snapshot; later churn and tasting replaced wholesale (Correct, Record a tasting) | Synced as one record, **merged by section**: snapshot never differs; churn and tasting are independent sections; changed takes the later value. This makes the most likely real collision (tasting added on one device, churn corrected on another) merge cleanly. |
| tastings, amendments | **Embedded in the batch**, not records | No separate handling. |
| drafts | Keyed by versionId, one per version, kinds plan/record/amend/create/edit, deleted on save/cancel/misfit | **Not synced** (below). |
| library, machines, styles, scales, problems | Seeded from the build when empty; read-only in UI | **Not synced in v2.1.** Identical on every device from the same build; syncing adds drift risk and no benefit. Revisit when library editing lands (decision already flagged in PROJECT.md for importAll). |

Ids: no change. UUID v4 for everything new; seed slugs for seed rows. Per-record version: a **server revision (rev)** per (table, id), stored on the device in syncMeta. Device id: a random UUID stored in syncState, sent with pushes so a parked conflict can say "changed on another device"; it carries no personal data. Tombstones: not built. Rule recorded for later: the first feature that deletes a synced record must add a deleted marker to the wire and the merge.

### Should kept drafts sync? No.

- A draft is a half-typed pen or creation tied to one device's view of a version. Restore runs draftMatchesVersion, which **deletes** a draft that no longer fits. Syncing drafts would make a pull on the Mac able to silently destroy the iPad pen (or the reverse).
- Drafts write on a 250 ms debounce. Syncing them is a request per few keystrokes and sends unfinished private text to the server for no durable benefit; it also widens what the TRUST-01 policy must disclose.
- Keep the existing line: drafts stay on the device and are not exported. A later "continue on another device" would be an explicit user action, not background sync.
- Integration hazard that remains: a **pull can change a version under a kept pen draft** (only possible when two devices edited the same unbatched version). Because saveVersion carries expected, the pen's Save already refuses (VersionChangedError "changed"). The engine should skip applying a remote change to a version that has a kept draft on this device and park it instead; do not let the draft's misfit check delete the maker's work.

## Server on Cloudflare

### Hosting [all verified 2026-11-28 unless noted]

- Workers static assets serve app/dist. SPA fallback: `assets.not_found_handling = "single-page-application"` returns /index.html for unmatched paths; with compatibility_date 2025-04-01 or later navigations do not invoke the Worker. Needed because the app uses createBrowserRouter (/notebook/r/:id, print routes). (developers.cloudflare.com/workers/static-assets/routing/single-page-application/)
- API routing: `run_worker_first: ["/api/*"]` sends only /api/* to the Worker; everything else is served as an asset. Needs Wrangler 4.20.0+ (current 4.169.0, npm, 2026-11-28).
- Static asset requests are free and do not count against the Worker request budget (Pages-to-Workers migration page). Limits: 20,000 files per version, 25 MiB per file (app/dist is 872 KB).
- Pages is not deprecated, but Cloudflare's own docs steer new work to Workers ("distinctly broader set of features", Durable Objects simpler). Use Workers, not Pages. No end-of-life date is stated.
- Git build from main: Workers Builds connects the GitHub repo; builds of the production branch become the active deployment, other branches become previews. The Worker name in the dashboard must equal `name` in the wrangler config. Free plan: 3,000 build minutes a month, 20-minute timeout, one concurrent build per account (workers/ci-cd/builds/limits-and-pricing).
- Address: `<worker>.<account-subdomain>.workers.dev` is fixed and free ("treated as a Free website", meant for personal projects). A custom domain needs a domain on Cloudflare; whether Mark has one is **not known**: ask. Disable preview/workers.dev exposure deliberately (`workers_dev = false` must be in the config file, or the next deploy re-enables it) or put them behind Access too.
- Service workers require a secure context. The LAN vite preview over plain HTTP cannot register one, so **the hosted HTTPS address is the first place the offline shell can be tested on a device** [reasoning from platform rules; MEDIUM].

### Login: Access in front, JWT verified in the Worker

- Access protects the hostname; Mark's one-time PIN (email code, valid 10 minutes, single use) works without an identity provider. OTP is **not** enabled by default on new Zero Trust organisations; add it (verified, one-time-pin page). Allowlisted people only receive a code.
- Inviting later = adding an email to the Access policy. No code, no user table of passwords.
- Free tier: Zero Trust Free is $0 for up to 50 users per secondary sources; Cloudflare's own pages I fetched did not state seats **[unverified against an official page]**. One maker is far inside any plausible limit. Confirm in the dashboard (Settings, Cloudflare One plan) when enabling.
- The Worker must verify the token itself. ctx.access (the convenient identity helper) is **not passed to Workers that serve static assets** because they run behind an internal router (workers/configuration/cloudflare-access). So: read the Cf-Access-Jwt-Assertion header (not the cookie), verify with jose (`createRemoteJWKSet` on `<team>.cloudflareaccess.com/cdn-cgi/access/certs`, check iss and the application AUD tag, exp, nbf). Fail closed with 403 when the header or the config is missing. jose 6.2.18 is current (npm).
- Claims available: email (verified by the IdP) and sub (a user id unique per email per account, changes if the user is removed and re-added). Therefore **key the maker on the verified email into a makers row that holds its own random maker_id**; use maker_id everywhere else. Do not use sub as the partition key.
- Sessions: application and global sessions can last up to one month (default 24 h). Set both long. Offline use never needs the cookie, but every sync does, so the app must handle expiry (below).
- Preview URLs need their own Access coverage (the Worker's Access tab offers "previews only" or "all traffic") or branch builds expose the shell. With more than one hostname there can be more than one AUD tag: the Worker accepts a short configured list.

### API shape: two data calls, no more

```
POST /api/sync
  { deviceId, shape: 9, cursor: 1234,
    changes: [ { table: "batches", id, baseRev: 3, body: "<record JSON>" }, ... ≤ 50 ] }
→ { results: [ { table, id, status: "ok", rev: 4 }
             | { table, id, status: "conflict", server: { rev, body, deviceId } } ],
    changes: [ { table, id, rev, seq, body, deviceId } ... ],   // pulled page, ordered by seq
    cursor: 1290, more: false, minShape: 9 }
GET /api/whoami  → { email }      // proves the login, provisions the makers row
```

One request does push then pull, which halves Worker requests and keeps the cursor and the result consistent. Pages of at most 50 pushed and about 200 pulled records keep each request inside the **10 ms CPU limit of Workers Free** [verified: workers/platform/limits, page dated 2026-11-25]; the Worker never parses record bodies beyond a size check (≤ 256 KB) and a table whitelist. Deep validation happens on the receiving device with the validators the app already has.

D1 sketch (Worker never interprets `body`):

```sql
CREATE TABLE makers (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, seq INTEGER NOT NULL DEFAULT 0,
                     seeded_at TEXT, min_shape INTEGER NOT NULL DEFAULT 9, created_at TEXT NOT NULL);
CREATE TABLE records (maker_id TEXT NOT NULL, tbl TEXT NOT NULL, id TEXT NOT NULL,
                      rev INTEGER NOT NULL, seq INTEGER NOT NULL, body TEXT NOT NULL,
                      device_id TEXT NOT NULL, at TEXT NOT NULL,
                      PRIMARY KEY (maker_id, tbl, id)) WITHOUT ROWID;
CREATE INDEX records_by_seq ON records (maker_id, seq);
-- optional: superseded(maker_id, tbl, id, rev, body, device_id, at) keeps every overwritten body
```

- Revision-checked write per record, atomic with a D1 `batch()` (batched statements are a SQL transaction that rolls back on failure [verified]): `INSERT … ON CONFLICT (maker_id,tbl,id) DO UPDATE SET rev = rev+1, seq = ?, body = excluded.body … WHERE records.rev = ?baseRev OR records.body = excluded.body` then read `meta.changes`: 0 means conflict. A new record is baseRev 0. **Identical-body pushes succeed as no-ops**, which also makes a retry after a lost response safe.
- seq: per-maker counter on makers. Reserve a block in one atomic batch (`UPDATE makers SET seq = seq + N` then `SELECT seq`), then number the records. Gaps are harmless. Cursor pull is `WHERE maker_id = ? AND seq > ? ORDER BY seq LIMIT 200` using the index.
- Free-tier arithmetic (D1 Free: 5 M rows read/day, 100,000 rows written/day, 5 GB account storage, 500 MB per database, 50 queries per invocation, 100 bound parameters per query [verified: d1/platform/pricing and limits]). A write to an indexed table costs two rows written (table plus index); plus one for the makers counter: about three per record. A busy day of 200 saved records is about 600 writes (0.6 percent of the budget). Reads: an empty poll reads one makers row. Even three devices polling every minute all day is about 4,300 requests of the 100,000 Worker requests/day and a few thousand rows read. **Triggers should be events (open, return to foreground, online, after a write), not a tight timer.** Batched statements count as one query against the 50-per-invocation limit [verified].
- Over the free daily limit D1 returns errors until 00:00 UTC. The client must treat a 5xx as "try later", never as data loss.
- Not needed: D1 read replication and the Sessions API (opt-in; a single maker reads their own writes from the primary by default [verified]).
- Durable Objects (SQLite-backed, allowed on Free: 100,000 requests/day, 5 M rows read, 100,000 rows written, 13,000 GB-s [verified]) would give one-actor-per-maker serialisation, but D1's single primary plus the rev check already gives correct ordering. Choose D1; it is simpler and its tooling (migrations, local dev) is plain SQL.

### Per-maker partition for invites

Every statement carries maker_id derived from the verified email (INSERT OR IGNORE into makers on first sight; Access already decided who may arrive). The id never comes from the body or a query string. Sharing between makers is out of scope (recipes are private per TRUST-01); a later share feature would add a table, not change this key.

## Where sync sits and how it works

### The repository sync surface (additive, in repository.js)

- `listSyncCandidates()`: one readonly transaction over recipes, versions, batches and syncMeta; returns records with their saved base and rev.
- `applySyncPage({ writes, meta, cursor, conflicts })`: **one readwrite transaction** over recipes, versions, batches, syncMeta, syncState (and conflicts). A page of pulled changes appears atomically (a recipe never shows without its version). Puts go straight in; it deliberately bypasses putVersionChecked's Sheet code scan (the data was valid where it was written; a 40-bit code clash would otherwise throw and wedge every sync), but it still runs the per-record validators and refuses a record whose shape is newer than this build.
- `markSynced`, `get/putSyncState`, `listConflicts`.
- The existing guarded writers are untouched, so every existing test and every caller keeps meaning exactly what it did.

### Change detection: scan-diff against a saved base

syncMeta keeps, per `table:id`, the server rev and a **copy of the record as last synced (the base)**. A record is dirty when it differs from its base (or has no base). Reasons to prefer this over an outbox written inside each write:

- No existing write method changes, so there is no way to forget one (importAll, future writers, pen saves, the five save paths in useVersionPen, useBatchRecording and RecipePage are all covered).
- No deletes exist, so the one thing a scan cannot see (a missing record) cannot happen.
- The base is also exactly what a three-way merge needs.
- Cost: a scan of a few hundred records per sync and roughly double the stored bytes. The tree today is on the order of hundreds of records; **measure on the iPad** and, if slow, compare via a cheap hash kept in syncMeta (the existing fingerprint() in domain/firstVersion.js is BigInt-per-character and should not be assumed fast enough).
- Weakness: a scan cannot tell *when* something changed, so the nudge matters. A thin wrapper (or a repository change event) calls `engine.nudge()` after any successful write; the engine debounces (2 to 5 s) and syncs if online. The scan, not the nudge, is the source of truth, so a missed nudge only delays a sync.

### Sync loop (engine, single-flight via navigator.locks)

1. Triggers: boot (after mount, never awaited), the `online` event, `visibilitychange` to visible, the nudge, a manual "Sync now". **Background Sync is not available to rely on in Safari** (MDN marks the API limited availability and not Baseline; Safari status not confirmed from the page, from general knowledge it is unsupported [MEDIUM]), so an unsynced iPad change goes out the next time the app is open and online, not while it is closed. The status line must say how long ago the last sync was.
2. Scan-diff, push dirty records (≤ 50 per request, order recipes then versions then batches), receive results and the next pull page in the same response.
3. For each pulled change: if the local record is clean, take the remote. If both changed, run `syncMerge` (three-way, base from syncMeta). If a version is frozen locally (has a batch) or has a kept draft, park rather than apply.
4. Apply the page with `applySyncPage`, advance the cursor in the same transaction, repeat while `more`, stop after a bounded number of rounds.
5. Classify failures in client.js: network error or timeout means offline (retry on the next trigger, silently); redirect or 401/403 means **signed out**; 5xx means try later. Use `fetch(..., { redirect: "manual" })`: an expired Access cookie redirects cross-origin to the login host and a followed redirect surfaces on iOS Safari as an indistinguishable "Load failed" (documented in community reports, MEDIUM). Never wipe or mark records unsynced on an error.

### Refreshing what the maker is looking at

Pages read on mount and there is no live cross-tab refresh today. Applying a pull under an open page needs a defined behaviour: apply at once (the expected-checks protect writes), and show a PageNotice line "Updated from another device" with a way to reload the view. Do not rewrite state under a dirty pen. This is a small UI addition, not a rewrite of the pages.

## Seeding the central store once

- Local seeding stays exactly as is (seed.js, seedTables.js): a device that has never been online must still open with the seed. The 5 reference tables never sync.
- The central store gets the 7 seed recipe groups (recipes, versions, batches) **from the first device that joins an empty maker**, not from the Worker (the seed is JS modules; parsing it in a 10 ms Worker is a risk, and the client already builds it).
- Join, on a device whose syncState has no `joinedAt`: pull first. If the maker is empty (seeded_at null), push the local seed records at baseRev 0 and set seeded_at in the same batch (a guarded insert, `WHERE (SELECT seeded_at FROM makers WHERE id = ?) IS NULL`, plus the identical-body no-op rule, makes two devices joining at once harmless). If the maker is not empty, **replace the local record stores with the central copy**, which also overwrites the device's own seed copies.
- This **is** the "no migration" decision from Mark (2026-11-28): any other device data is not carried over. Concrete risks to settle before building:
  - A device with real recipes or batches made since v2.0 would lose them on join. Mark's memory says devices hold the seed and throwaway tests, but **check the three devices before building the confirm step**; if anything real exists, the join shows a one-time "Export first" gate (Export already works).
  - A device whose Safari storage was evicted (7-day cap, below) looks new, and may have offline work made after the eviction. Rule: wipe only when local records are provably seed (id and content equal the build's seed). Otherwise show the same gate. This is the one case where "no migration" needs a human answer.
  - Never do the wipe inside the IndexedDB upgrade callback: it cannot prompt, and db.test.js ratchets deliberately close the reset window opened in v2.0.

## Versioning: IndexedDB, wire and D1 alongside each other

Counters that exist today: DB_VERSION 10 (db.js), STORE_SCHEMA_VERSION 9 (transfer.js, the file and **the wire shape**), VERSION_SCHEMA_VERSION 6, BATCH_SCHEMA_VERSION 4, DRAFT_SHAPE_VERSION 1. v2.1 adds:

| Counter | Where | Rule |
|---------|-------|------|
| DB_VERSION 11 | db.js | **Additive only**: guarded createObjectStore for syncMeta, syncState (and conflicts). No drop, no reset, no lift of existing stores; the existing guarded-create pattern is the template. Export format and STORE_SCHEMA_VERSION are untouched because the side stores are never exported. |
| wire shape | request `shape` = STORE_SCHEMA_VERSION | Records go over the wire as the same JSON the store file carries, so one validator set serves import and sync. |
| makers.min_shape | D1 | The server stays dumb: it stores opaque bodies and refuses pushes from a client below min_shape. A future shape change ships as a client lift (run locally and pushed) plus a bump of min_shape; older devices are told "update the app" and stop syncing instead of writing old shapes over new. |
| D1 migrations | worker/migrations | Plain SQL, forward only, applied with wrangler d1 migrations. They change only when sync bookkeeping columns change, which is rare because bodies are opaque. |

A pulled record whose shape is newer than the build is **not written**; the engine shows "update the app" and the service worker update prompt (below) is the way out.

## Service worker and the offline shell (the riskiest integration)

Today there is no service worker, so a closed-tab reload with no connection shows nothing. "Fully offline" needs one. Recommendation: vite-plugin-pwa 2.0.0 (peers Vite up to ^8, workbox-build ^7.4.1; npm 2026-11-28) with a generated precache and `registerType: "prompt"` so a new build never reloads a page mid-pen. The db.js blocking handler already reloads an old tab when a newer DB version opens; keep the update prompt as the only way a new build takes over an open tab so the two do not fight. Exact plugin option names for 2.0.0 are **[unverified]**: check at phase time.

Documented failure modes of service workers behind Cloudflare Access (community issues, MEDIUM; reproduce in a spike on iPad Safari before building anything on top):

1. The shell's navigation fallback served the cached app for Access's own callback path /cdn-cgi/access/authorized, so the Access cookie was never set and login never completed. **Deny /cdn-cgi/ in navigation fallback.**
2. After cookie expiry an installed PWA could not re-authenticate because every navigation was answered from cache. **Deny /api/ in navigation fallback and re-authenticate by a top-level navigation to a protected /api/session path that redirects back to /**; Access then runs its login.
3. The web manifest is fetched without cookies by default, so Access answered with its login redirect. **Use `<link rel="manifest" crossorigin="use-credentials">`**.
4. Service worker scripts and manifests cannot follow redirects; keep sw.js and the manifest on paths Access serves, and treat a failed SW update after expiry as "keep the old worker".
5. Do not let the worker cache /api/* responses.

Storage: iPad and iPhone Safari delete script-writable storage (IndexedDB and service worker caches) after 7 days of Safari use without interacting with the site; Home Screen web apps keep their own use count and WebKit says it does not expect their data to be deleted (webkit.org/blog/10218). Quotas in Safari 17+: up to 60 percent of disk per origin in the browser, 15 percent elsewhere; `navigator.storage.persist()` is available and granted by heuristics such as being a Home Screen app (webkit.org/blog/14403). Consequences: **the central copy turns this from data loss into a re-download**, but unsynced work on an evicted device is lost, so show "last synced" and recommend Add to Home Screen on iPad and iPhone.

## The open decision: two devices change the same record while offline

How often it really happens for this data: new batches, new versions, new recipes get fresh UUIDs and **never collide**, so the common offline day (record a batch at the bench on the iPad, taste it on the Mac next day) is conflict-free under any option. A true collision needs the same record edited on two devices between syncs:

| # | Scenario | Likelihood for one maker |
|---|----------|--------------------------|
| S1 | New batch, version or recipe on one device | Common, no conflict |
| S2 | Tasting added to a batch on one device, churn corrected on another | Rare, plausible |
| S3 | Recipe renamed on two devices | Very rare |
| S4 | Same unbatched version saved over on two devices | Rare |
| S5 | A version edited on one device while a batch is recorded against its older state on another | Rare; the batch's snapshot keeps its figures right, but the version-with-a-batch rule is broken by the merge unless handled |
| S6 | Sheet code clash | Negligible (40-bit codes, derived from ids) |

Options, with real cost for this app:

| Option | What the maker sees | Build cost | Risk for this data |
|--------|---------------------|------------|--------------------|
| A. Latest save wins, no trace | Newest-arriving copy replaces the other | Lowest: no merge, no conflicts store, no UI | **Silent loss of as-made numbers or a tasting.** The Core Value is a trustworthy record of what happened; this is the one option that can quietly falsify it. If "latest" means the maker's own clock, a new updatedAt must be stamped in every write path (touches the seam's writers) and device clocks can disagree; arrival order avoids clocks but makes a late-syncing old edit win. |
| B. Latest save wins, loser kept out of sight | Same as A on screen; the overwritten copy stays in the server superseded table and a local note | Low: one extra table and insert; no UI | Nothing is destroyed but nothing tells Mark; recovery is a manual database query. Cheap insurance under A. |
| C. Keep both and say so | A plain line (for example "this batch was changed on two devices") and a way to look at both and keep one or the other | Highest: a conflicts store, a resolution surface (list, side-by-side, choose) designed by Impeccable, a new maker-facing word set (D11/D12 limit new vocabulary), and every reader must never see the parked copy. **Keep it in a separate store, never as a second batch or version**, or lists, the History rail, lastEvent and Sheet code search would show duplicates. | Real UI and copy to design and device-check; but no data is ever dropped. |
| D. Merge by path first, keep both only on a true collision | S2 merges silently (a tasting and a churn correction touch different sections); S3 merges (name vs description); only the same field changed two ways, or S5, reach C | Medium on top of C: a ~100-line three-way merge by path (objects descend, arrays and scalars atomic, changed takes the later value), with tests per record type; needs the saved base (already kept) | The merge must know that a batch's tasting-null-versus-object and asMade per-row arrays are atoms. Without D, even S2 shows up as a conflict. |

**Recommendation (not a decision):** build detection and parking so no option can lose data, and start with D feeding C for batches and versions; accept latest-wins (B) for the recipe record's name and description. Reasons: collisions are rare, so the C surface is rarely seen; the batch is the one record whose silent loss defeats the product's purpose; and D removes the only collision likely in practice (S2). If Mark chooses A or B instead, the engine, wire, D1 schema and merge scaffolding are the same; only the resolver function in syncMerge.js and the absence of the conflicts surface differ. Because detection is identical, **this decision gates only the last sync phase**.

## Patterns to follow

1. **Sync beside the seam, one additive surface.** Existing methods are never edited to carry sync concerns. Test: the full existing suite (4,708 tests at the v2.0 audit) passes unmodified except the db ratchets.
2. **State-based sync with a saved base.** Detect by comparing, merge three ways, never by replaying an operation log; correct because no deletes exist and records are small.
3. **Opaque bodies on the server.** The Worker does auth, partitioning, revision checks and ordering; it does not know recipes. Shape changes never need a server release.
4. **Idempotent everything.** Identical-body pushes are successes; seeds are guarded; pages apply in one transaction; a retry after any failure is safe.
5. **Fail closed on auth, fail soft on network.** No JWT means 403; no network means silence, not an error screen.

## Anti-patterns to avoid

- **Wrapping or rewriting repository methods to add an outbox.** Why bad: seven writers, atomicity with each transaction, ratchet tests. Instead: scan-diff plus a nudge.
- **Syncing drafts, or syncing reference tables.** Covered above.
- **Awaiting the network in main.jsx.** The existing boot is "seed, read catalog, render"; keep it. A sync that blocks boot breaks offline-first.
- **Using sub or the client's claim as the partition key.** Use the verified email mapped to a stored maker_id.
- **Parking a conflicting copy as a second batch or version.** It pollutes History, Sheet code search and balance lists.
- **Letting the service worker answer /cdn-cgi/ or /api/ navigations.**
- **Tombstones, timestamps or CRDTs "for later".** Nothing deletes; revisions detect change. Add when the first delete or the first real-time need exists.
- **Cloudflare Access alone with no Worker check.** One mistake in the dashboard would expose the API. Verify the JWT in code and fail closed.

## Data flow

```
Record a batch on the iPad, offline
 UI → repository.saveBatch (unchanged) → IndexedDB; nudge (no network, ignored)

Back online (online event / app foregrounded)
 engine (lock) → scan-diff finds the new batch (no base) → POST /api/sync { changes:[batch, baseRev 0] }
 Worker: verify JWT → maker_id → conditional upsert → { ok, rev 1 } + pulled page after cursor
 engine → merge pulled records → applySyncPage (one transaction: writes, syncMeta, cursor)
 UI: PageNotice "Updated from another device" if an open page's records changed

On the Mac later
 foreground → POST /api/sync { cursor } → pulled batch → applied → History shows it
```

## Free-tier risk register

| Limit (Free) | Value [verified] | Pressure from this design |
|--------------|------------------|---------------------------|
| Worker requests | 100,000 per day; static assets free | Low (event-driven sync). |
| Worker CPU per request | 10 ms | **The one to watch**: JWT verification plus JSON size checks and a 50-record page. Keep bodies opaque, cache the JWKS in the isolate, cap page sizes, measure in a spike. The $5 Workers Paid plan removes it but is outside the budget. |
| Subrequests per invocation | 50 | Low (one JWKS fetch). |
| D1 rows written / read | 100,000 / 5 M per day | Low. Index (maker_id, seq) is what keeps reads small. |
| D1 queries per invocation | 50 (a batch is one) | Use batch(). |
| D1 storage | 500 MB per database, 5 GB account | Far above one maker's data. |
| Builds | 3,000 minutes per month, 1 concurrent | Low. |
| Access seats | 50 users per secondary source [unverified] | Not a constraint. |

## Integration points

### External services

| Service | Pattern | Notes |
|---------|---------|-------|
| Cloudflare Workers + static assets | wrangler.jsonc at the repo root pointing at app/dist | Name must match the dashboard Worker for Workers Builds |
| Cloudflare Access | Dashboard application and policy, JWT verified in the Worker | Protects previews too; exclude nothing |
| D1 | One database, binding DB, migrations in worker/ | Local dev with wrangler; Worker logic written over a small db interface so it tests without the runtime |
| GitHub (Workers Builds) | Production branch main | Mark's "deploy by hand between waves" habit changes: a push to main now deploys. Existing note "tell Mark when the dist build is safe" becomes a gate on merging to main |

Testing note: @cloudflare/vitest-pool-workers 0.23.0 requires Vitest ^4.1, and the app is on Vitest 5.0.0, so it cannot share the app's runner **[verified via npm peer ranges]**. Write the Worker handlers as plain functions over a minimal db interface and test them in node (with a SQLite-compatible fake) inside the existing Vitest 5 setup, or give worker/ its own Vitest 4 project. Decide in the store phase.

### Internal boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| engine ↔ store | repository.js sync surface only | No idb import outside db.js |
| engine ↔ merge | pure function call | syncMerge.js has no store, DOM or fetch import |
| engine ↔ UI | a small status object and an event | UI never calls fetch |
| UI ↔ domain | unchanged | |
| Worker ↔ app | JSON over same-origin fetch | Same origin means no CORS; do not add cross-origin calls |
| New UI ↔ conventions | Button.jsx and friends, tokens only, tabIndex rules, English strings, no dangerouslySetInnerHTML | Server-supplied text (names, notes) renders as text only |

## Suggested build order

Dependencies: a hosted HTTPS address precedes the service worker (SW needs a secure context); login precedes any API; the API and D1 precede the client; the client precedes conflict handling; the privacy and network policy precedes the first fetch the app makes (TRUST-01).

1. **Hosting.** wrangler.jsonc, SPA fallback, Workers Builds on main, workers.dev (or Mark's domain) address, Access in front from the first deploy as a dashboard step so the shell is never public. Write the TRUST-01 policy draft and settle D16 here. App code unchanged. Verify: the app runs from the address on all three devices, sign-in works, deep links reload.
2. **Login in code.** worker/ with /api/whoami, jose verification, fail-closed, makers row not yet needed. App shows "signed in as" and a sign-out/re-auth path via /api/session. Spike: expired-session behaviour with redirect manual on iPad Safari. No D1 yet.
3. **Offline shell.** vite-plugin-pwa, denylist /cdn-cgi/ and /api/, manifest with credentials, update prompt, persist() request, Add to Home Screen guidance. Device UAT of: airplane-mode reload, expired session, Access callback, new build available. This phase is the riskiest; do it before data depends on it.
4. **Central store.** D1 database, migrations, makers and records tables, /api/sync with revision checks, cursor pull, seed guard, min_shape. Worker tests. No client sync yet; exercise with scripted requests.
5. **Sync client.** DB_VERSION 11 additive stores; repository sync surface; engine (scan-diff, push, pull, apply in one transaction); device id; join and seed-once flow with the Export gate; status UI; "Updated from another device" notice. Conflicts are detected and **parked** (never overwritten) with a plain status line, whatever the owner decides. Verify by an offline matrix across Mac, iPad and iPhone including a wiped device.
6. **Conflict policy and surface.** The owner's decision lands here: the resolver in syncMerge.js, and for C or D the conflicts surface (Impeccable brief, then GSD plan). Then proof of S2 to S5 on devices.

Phases that likely need deeper research: 3 (service worker plus Access on iPad Safari), 5 (scan-diff cost on the iPad, join edge cases), 6 (surface design). Phases 1, 2 and 4 follow documented patterns.

## Unverified or to confirm in a spike

- Access Free seat count from an official page (secondary sources say 50).
- vite-plugin-pwa 2.0.0 option names and its behaviour with Vite 8.
- The exact response an expired Access cookie gives a same-origin fetch on iPad Safari (opaque redirect versus an error).
- Safari support for Background Sync (assumed absent) and Web Locks (assumed present in current Safari).
- Whether Mark has a Cloudflare-hosted domain; the workers.dev name exposes his account subdomain.
- A _headers file for cache control of sw.js and the hashed assets on Workers assets.
- Real quantity and size of records on the three devices (sets scan cost and the wipe decision).
- D1 rows-written accounting beyond the documented index rule.

## Sources

- Workers limits (Free, page dated 2026-11-25): https://developers.cloudflare.com/workers/platform/limits/ [HIGH]
- Static assets SPA routing and run_worker_first: https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/ [HIGH]
- Pages to Workers: https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/ [HIGH]
- Workers Builds and limits: https://developers.cloudflare.com/workers/ci-cd/builds/ and /limits-and-pricing/ [HIGH]
- workers.dev and Access: https://developers.cloudflare.com/workers/configuration/routing/workers-dev/ [HIGH]
- Access on Workers, ctx.access and static assets: https://developers.cloudflare.com/workers/configuration/cloudflare-access/ [HIGH]
- Access JWT validation: https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/ [HIGH]
- Access token claims: .../authorization-cookie/application-token/ [HIGH]
- Access CORS and expired sessions: .../authorization-cookie/cors/ [HIGH]
- Access session management: https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/session-management/ [HIGH]
- One-time PIN: https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/ [HIGH]
- D1 pricing and limits: https://developers.cloudflare.com/d1/platform/pricing/ and /limits/ [HIGH]; D1 Worker API (batch, sessions): https://developers.cloudflare.com/d1/worker-api/d1-database/ [HIGH]; read replication: https://developers.cloudflare.com/d1/best-practices/read-replication/ [HIGH]
- Durable Objects pricing: https://developers.cloudflare.com/durable-objects/platform/pricing/ [HIGH]
- WebKit storage policy: https://webkit.org/blog/14403/updates-to-storage-policy/ and https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/ [HIGH]
- MDN Background Synchronization API (limited availability): https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API [MEDIUM for Safari status]
- Service worker with Access failures: github.com/geeera/team-console issue 284, github.com/vjt/grappa-irc issue 2530, and manifest-credentials fixes in several projects [MEDIUM, community]
- Zero Trust Free seats: secondary sources only [LOW]
- Package versions on npm, 2026-11-28: wrangler 4.169.0, @cloudflare/vite-plugin 1.70.2 (peers Vite ^6 to ^8), jose 6.2.18, vite-plugin-pwa 2.0.0, workbox-window 7.4.1, @cloudflare/vitest-pool-workers 0.23.0 (peer vitest ^4.1), hono 4.13.23 (not used)
- Code read: app/src/store/db.js, repository.js, seed.js, transfer.js (header), domain/batch.js, draft.js, firstVersion.js, sheetCode.js, newRecipe.js, id.js, recipe.js, main.jsx, router.jsx

---
*Architecture research for: Sprinkles v2.1 Central storage and hosting on Cloudflare*
*Researched: 2026-11-28*
