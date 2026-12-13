# Phase 16: The central store and each device's first copy - Research

**Researched:** 2026-12-13 (clock date of the session: 2026-12-12 UTC; CONTEXT is dated 2026-12-13)
**Domain:** Cloudflare Worker + D1 central store behind Access, a one-time seed, a device's replace-never-merge first copy over IndexedDB, the data version and the update pattern
**Confidence:** MEDIUM-HIGH (Worker testing, D1 SQL, the LAN spike and the verifier were run in a scratch project this session; production D1 accounting of no-op writes, the Access header on this Worker, CPU time and the deploy token's D1 permission are not verifiable until the first deploy)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Who writes the seed**
- **D-01:** **The Worker writes a maker's seed the first time it sees that maker.** The seed is built into the Worker as data at build time; it is not parsed from the JS seed modules at request time. On a maker's first verified request, the Worker writes that maker's seed records with their fixed seed ids in one guarded write, and repeating the write changes nothing. No device ever sends seed records, either as changes or as a special first push. A person invited later starts from the seed the same way. Three empty devices joining in any order therefore end with one copy of every seeded record (STORE-02), because none of them writes the seed. Resolves research Disagreement 4. — **Reversibility:** costly — changing who seeds after makers exist means reconciling seed rows already written under each maker in D1.
- **D-02:** **A later build's seed is added, never applied over what is there.** When a later build adds a seed record with a new fixed id, the Worker adds it to every maker's central copy. A seed record already in a maker's copy is never touched again, even if the build's seed changes its text, because by then it is the maker's record. The server keeps, per maker, a note of which seed it last wrote, so it knows what is new. Consequences:
  - A seed id, once shipped, is never reused or given another meaning.
  - The spike's check that every seeded recipe, version and batch has a fixed id (never `freshId()`) is a hard requirement.

  A device sees an added seed record through the central copy: in this phase only at a first sign-in, and from Phase 17 on the next sync. Mark chose this over "written once" (2026-12-13). — **Reversibility:** costly — the seed-tracking note per maker becomes stored state that later seed changes depend on.

**The data version**
- **D-03:** **The data version is its own number, separate from the database version and the build.** It rises only when a record's shape changes (STORE-04).
  - The device's IndexedDB `DB_VERSION` keeps rising when a store is added. This phase's own stores, for what a device last had from the central store, take the database from 10 to 11, and the data version stays at its first value.
  - Each build carries the data version it writes, and the central store holds the current one.
  - A device whose data version is behind is refused before it can write to the central store, and it can still read and Export. A record in a newer shape is never written into its copy.
  - The approved round 4 answer holds: a Save while Update is needed lands on the device and waits (sketch 021, `decide-p16-save-while-update-needed`).

  — **Reversibility:** one-way — once devices and the central store carry the number, merging it into `DB_VERSION` later would be a protocol change on every device and on the server.

**Kept drafts at the first copy**
- **D-04:** **Drafts that fit the central copy stay; the rest go with the device's copy.**
  - A kept draft stays and reopens as today when two things hold: its version is in the central copy, and the existing fit test still passes (`draftMatchesVersion`, used by `useKeptDraft.js`, `usePenDraft.js`, `useRecordDraft.js` and `RecipePage.jsx`). Seed versions keep their fixed ids, so drafts on seed versions normally survive.
  - A draft whose version is not in the central copy is removed with the rest of the device's records, as decision 4 (replace, never merge) intends.
  - There are no new words and no new screen for it.
  - The replace never runs inside the database upgrade callback (ROADMAP Notes).

**D16**
- **D-05:** **D16 names the provider as well as the shape.** The settled entry says:
  - each device keeps a full copy and works with no connection;
  - one central copy is held for each signed-in maker in Mark's Cloudflare account (a Worker in front of a D1 database, behind the Cloudflare login);
  - the first sign-in replaces and never merges;
  - after that, changes travel on events, never on a timer;
  - kept drafts and the reference tables stay on each device;
  - sync never deletes a record;
  - the record shape has its own data version;
  - not chosen: local-only, cloud-only, Google Drive sync.

  Moving off Cloudflare later reopens D16. The policy page's prose keeps "a hosting service" (Phase 14 D-04), so no on-screen words change. The starting draft is under Specific Ideas.
- **D-06:** **Mark approves D16's words as a look row, before anything writes a record.**
  - The planner makes writing the register entry (`product-requirements/03-decision-register.md`, D16, in the register's own format) Phase 16's first task.
  - The orchestrator then puts a look row on Mark's List.
  - No task that writes a record to the central store, and no deploy of the data API, runs until Mark approves it.
  - After approval, the Persistence constraint in `.planning/PROJECT.md` and the Project section of `.claude/CLAUDE.md` drop "provisional". That section is edited by hand, because `generate-claude-md` is destructive in this repository.

**Carried forward (settled before this discussion; not reopened)**
- **Already decided:** decisions 4 (replace, never merge, no Export prompt), 5 (kept drafts never synced), 6 (reference tables not synced, they ship with the build), 10 (own data version, refused before writing) and 11 (no delete) (ROADMAP decisions table).
- **Design:** round 4 Part A, as approved by Mark on 2026-12-13 and snapshotted in `.planning/sketches/021-sync-in-the-bar/`: the sync state sits first in the tools, left of Update (`decide-p16-sync-state-place`); the page it leads to is called "This device" (`decide-p16-device-page-name`); Getting your copy, Ready, Couldn't finish, and the copy being too new for this device's app (R4_Copy); Update needed beside round 3's Update (R4_Behind). The words on the boards are the words that ship. Library decision 44 (a Reading layout page with no date line) is approved and recorded in sketch 018.
- **Second identity:** shown only by scripted requests, against the local Worker and from outside and inside the login. No second email joins the Access allow list, because that waits on decision 14 (deferred).
- **Sign-in check:** the Worker verifies the Access token itself, against Cloudflare's keys, and never trusts a header. The owner comes from the verified token in every query.
- **First network request:** this is the first request from the app's own code. The no-network gate (`app/tests/hosting-repo.test.js`, POLICY-02) is rewritten to allow requests to the app's own address only, within the published policy.
- **The repository seam:** every store access still goes through `app/src/store/repository.js`, and no module but the seam imports `idb`.
- **Export first:** before the first deploy that can replace a device's copy, the orchestrator puts the export-first row on Mark's List.
- **Deploys:** Claude runs them after the work is reported safe and announces each one first. The deploy keeps its outside checks (Phase 14 D-09, D-10, D-21) and gains checks that `/api/*` refuses a request with no verified sign-in.

### Claude's Discretion
- **What Phase 16 builds of the bar status item:** at least what its criteria need, which is the Update needed state (R4_Behind) and the This device page as far as R4_Behind draws it. The five states, Send now and the rest of R4_Page are Phase 17's.
- **Names and starting value:** the data version's name and first value, and its relation to the existing per-record `VERSION_SCHEMA_VERSION` and `BATCH_SCHEMA_VERSION` (nothing branches on those today). Also whether the export file's `STORE_SCHEMA_VERSION` (9, `app/src/store/transfer.js`) is tied to the data version.
- **Worker testing:** how Worker tests run beside Vitest 5 (`@cloudflare/vitest-plugin` against handlers written as plain functions; research Disagreement 3). Settle it with the phase's spike.
- **Table and key names:** for example `maker_id` and `tbl` (research Disagreement 12). Pick one set before the first migration.

### Deferred Ideas (OUT OF SCOPE)
None. The discussion stayed within the phase. (Sending a device's changes, the five sync states, Send now, clashes, Sign in again and Sign out belong to Phases 17 and 18. No build that sends records to the central store deploys before Phase 17's clash rules are in it.)
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| STORE-02 | The central store starts once from the seed; three empty devices joining in any order end with one copy of every seeded record | Seed ids verified fixed (39 records, section "Spike 3"); Worker-written guarded seed (D-01), tested with three concurrent first requests in workerd (scratch run, passed); `INSERT ... SELECT ... ON CONFLICT DO NOTHING` pattern |
| STORE-03 | Sync never removes a record; a missing record is never read as deleted | No route but two GETs; source-scan test for `DELETE`/`REPLACE`; first-copy response lists records only; replace is a device-local, first-sign-in-only operation guarded by `syncState` |
| STORE-04 | Own data version; a device behind is refused before it can write but can read and Export; a newer-shape record is never written into an older copy | `DATA_VERSION` constant + `central_meta.data_version` row + `X-Sprinkles-Data-Version` header, 426 gate in the Worker before any write; client re-checks the copy's `dataVersion` before the replace |
| STORE-06 | One written update pattern; this phase's own 10-to-11 change follows it and was tried on a copy in the old shape | Pattern outline (section "The update pattern"); `tests/db-upgrade-11.test.js` modelled on `tests/db-upgrade-10.test.js`; a D1 "apply migration N to a populated N-1 database" test shape |
| SIGN-02 | The data API checks the sign-in itself on every request and refuses any it cannot verify | `jose` `jwtVerify` against the team's JWKS in the Worker; verified in scratch (workerd and Node) for no header, bad key, wrong aud, wrong iss, expired, `alg:none`, HS256, no email, cookie-only |
| SIGN-03 | Every central record belongs to the maker taken from the verified sign-in | `makers` row keyed by verified lowercased email with its own random `maker_id`; every statement filters on `maker_id`; two-maker test (scratch run, passed) |
| SYNC-01 | First sign-in shows "Getting your copy" and ends by saying the device is ready to use without a connection | Boot hook, paged `GET /api/copy`, one-transaction apply, Ready only after the worker is active (section "The device side"); R4_Copy words |
| SYNC-02 | First sign-in replaces whatever is on the device with the central copy, never merges | `repository.applyFirstCopy`, one readwrite transaction over recipes, versions, batches, drafts, syncMeta, syncState; no-op when already joined |
| POLICY-03 | D16 settled in the register in wording Mark approves; "provisional" off persistence | Register format read; the full list of files that say D16 is open or persistence is provisional (section "POLICY-03 sweep") |
</phase_requirements>

## Summary

The phase is mostly a server build with a small, careful client change. The hard unknowns the roadmap listed are answered: the Worker is tested in workerd with `@cloudflare/vitest-plugin` as a second Vitest project beside the existing node project (run in a scratch project against Vitest 5.0.0, wrangler 4.169.0, plugin 1.10.0: passed), the same Access-token verifier tests pass unchanged in Node and in workerd, a local Worker with a local D1 can be served over the LAN with `wrangler dev --ip 0.0.0.0` (run: a LAN address answered the API and the assets), and every seeded recipe, version and batch has a fixed id (39 records, deterministic across processes; one blocker-free finding: the only uuid-shaped id is the seeded batch, and it is a hard-coded constant). D1's docs say nothing about whether a write that changes nothing counts as a row written, so the guarded seed is designed so a repeat issues no write statement at all, and the production count is a named measurement task.

Three findings contradict or sharpen CONTEXT and the roadmap, and the planner must take them into account. (1) D-04 as worded would remove every `create` draft (a half-made new recipe), because a create draft's version never exists in any store; the existing fit test already treats create drafts as independent of any version. This needs one decision (Open Question 1). (2) The deploy script stages exactly two files (`wrangler.jsonc`, `worker/index.js`), `tests/hosting-repo.test.js` pins `wrangler.jsonc` to exactly the current keys with "no vars", and `tests/db-upgrade-10.test.js` asserts `DB_VERSION` is 10; each must be changed on purpose. (3) From outside the login, `/api/*` is answered by Access at the edge and never reaches the Worker, so the deploy's outside check proves Access, not the Worker's own refusal; the Worker's own refusal is proven by workerd tests and by scripted requests from inside Mark's own session.

**Primary recommendation:** Build in this order: D16 register entry (gate D-06) while pure work proceeds in parallel (domain constants, seed builder and ledger, Worker modules with node tests, D1 migration with workerd tests, device stores 10 to 11 with the old-shape test, the update-pattern note, library decision 44); then the first-copy client and the bar item; hold remote D1 creation, remote migration, the Worker deploy and the export-first row until Mark approves D16.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Verify the sign-in and take the owner from it | API / Backend (Worker) | CDN edge (Access gates first) | The Worker must verify the Access JWT itself (SIGN-02); Access only decides who reaches it |
| Seed a maker's records once | API / Backend (Worker) + Database (D1) | — | D-01: server-side, guarded, fixed ids; no device writes seed |
| Hold records per maker | Database / Storage (D1) | — | `maker_id` on every row and in every query (SIGN-03) |
| Central data version and the refusal | API / Backend | Database (`central_meta`) | Gate runs before any write; D1 holds the current number (D-03) |
| First copy: fetch pages, count, apply | Browser / Client (boot hook + repository) | API (paged GET) | Replace is a device-local transaction; the server only serves a read |
| Replace, never merge; keep fitting drafts | Browser / Client (repository seam, IndexedDB) | — | One readwrite transaction; never in the upgrade callback |
| "What this device last had" (bases, cursor, maker, data version) | Browser / Client (new IDB stores, DB 11) | — | Phase 17's scan-diff base; Phase 16 stores it at the copy |
| "Ready without a connection" | Browser / Client (service worker state) | CDN / Static (precache) | True only when the Phase 15 worker is active |
| Update needed state and the This device page | Browser / Client (shell bar + route) | — | Library components only (COMP-01) |
| Never cache `/api/*` | Browser (sw.js routes) + API (`Cache-Control: no-store`) | CDN | The worker's only route is navigation; the API sets no-store |
| Migrations and the deploy | Build / deploy script (`scripts/deploy.mjs`) | wrangler | Stage more than two files; apply D1 migrations before upload |

## The four roadmap spikes: answers

### Spike 1: how the Worker is tested beside Vitest 5 (answered by running it)

**Answer: both, split by rung. Use `@cloudflare/vitest-plugin` as a second Vitest project for anything that needs real D1 or workerd, and keep pure modules (token verifier, routing guard, seed builder, ledger) in the existing node project. Do not build a SQLite shim.**

- Current registry state (2026-12-12): `@cloudflare/vitest-plugin` 1.11.3 (peer `vitest ^4.1.0 || ^5.0.0`), `@cloudflare/vitest-pool-workers` 0.23.0 (peer `vitest ^4.1.0` only, so unusable with Vitest 5.0.0), `wrangler` 4.173.1 (app has 4.169.0), `jose` 6.3.1, `vitest` 5.1.2 (app has 5.0.0). [VERIFIED: npm registry, `npm view`]
- The roadmap's "plugin 1.10.0" is not current but works: I installed `vitest@5.0.0`, `@cloudflare/vitest-plugin@1.10.0`, `wrangler@4.169.0`, `jose@6.2.18` in a scratch folder and ran both projects in one `vitest run`: node project and workerd project passed (D1 migrations applied in a setup file; `exports.default.fetch()` reached a Worker that wrote to D1). Plugin 1.10.0 depends on `miniflare 5.20261127.0-beta`, the same one wrangler 4.169.0 resolves, so there is no second miniflare. [VERIFIED: scratch run, this session]
- The docs confirm: "The plugin supports Vitest `^4.1.0 || ^5.0.0`. Vitest 5 requires `@cloudflare/vitest-plugin` 1.4.0 or later." [CITED: developers.cloudflare.com/workers/testing/vitest-integration/write-your-first-test/]
- The plugin reads `wrangler.jsonc` and did **not** need the `assets.directory` (`./dist`) to exist (my scratch had no `dist` in the first run). [VERIFIED: scratch run]
- Node 24.21.0 is installed; wrangler engines need `>=22.19.0`. [VERIFIED: `node --version`, `npm view wrangler engines`]
- `node:sqlite` loads without a flag on this Node (so a D1 shim is possible) but is not recommended: SQL semantics (`ON CONFLICT`, `WITHOUT ROWID`, `meta.changes`) should be tested where D1's own runtime runs. [VERIFIED: scratch run]

Working configuration (scratch, passed under Vitest 5.0.0). In the app the node project must also exclude the workerd files:

```js
// app/vitest.config.js  (Source: scratch run; shape from developers.cloudflare.com vitest-integration docs)
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'app', environment: 'node', exclude: [...configDefaults.exclude, 'worker/**/*.workers.test.js'] } },
      {
        plugins: [
          cloudflareTest(async () => ({
            wrangler: { configPath: './wrangler.jsonc' },
            miniflare: { bindings: { TEST_MIGRATIONS: await readD1Migrations('./worker/migrations') } },
          })),
        ],
        test: { name: 'worker', include: ['worker/**/*.workers.test.js'], setupFiles: ['./worker/test-setup.js'] },
      },
    ],
  },
});
```

```js
// app/worker/test-setup.js  (runs in workerd)
import { env } from 'cloudflare:workers';
import { applyD1Migrations } from 'cloudflare:test';
await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
```

Commands: `npm --prefix app test` runs both projects (the deploy's `GATE tests` runs this); one project: `cd app && npx vitest run --project worker`. The existing `app/vitest.config.js` today is a flat `test: { environment: 'node' }` (verified by `cat`); moving to `projects` needs the planner to confirm that the 5,000-odd existing tests still pick up their per-file `@vitest-environment jsdom` docblocks (they should: per-file, not root). The plugin gives per-test isolated storage, so tests that write to D1 do not need cleanup.

### Spike 2: how D1 counts rows written, and what it means for the seed write and the first-copy read

What the docs say, and do not say. [CITED: developers.cloudflare.com/d1/platform/pricing/ and /limits/]
- "Rows written measure how many rows were written to D1 database." "Indexes will add an additional written row when writes include the indexed column, as there are two rows written: one to the table itself, and one to the index." Row size does not matter ("A row that is 1 KB and a row that is 100 KB both count as one row").
- Free plan: 5 million rows read per day, 100,000 rows written per day, 500 MB per database, 5 GB per account; limits reset 00:00 UTC; over the limit, queries error.
- "Queries per Worker invocation: 50 (Free)". "a `db.batch()` call counts as a single query against it, not one query per statement." Per-statement limits (100 bound parameters, 100 KB SQL, 2 MB row) apply inside a batch. A batch is one SQLite transaction that rolls back whole.
- **The docs are silent on whether a write that changes nothing (`INSERT OR IGNORE` on a conflict, an upsert whose `WHERE` is false) counts.** [CITED: pricing page read in full; silent]

What I measured, in the local D1 that the plugin and `wrangler dev` use (a simulation; production is not shown by it): [VERIFIED: scratch run]
- `INSERT OR IGNORE` onto an existing key, and an upsert whose `WHERE` is false: `changes: 0`, `rows_written: 0`.
- A `makers` row (table with a TEXT primary key plus a UNIQUE email): `rows_written: 3` in a rowid table, `2` as `WITHOUT ROWID`; a `records` row with one secondary index: `rows_written: 2` (table + index).
- The full guarded seed for a new maker with 39 records is about 2 (maker) + 39 x 2 (record + `records_by_seq` index) + 1 (maker update) = 81 rows written; the first-copy read of 39 records reads about 39 rows. Both are noise against 100,000 and 5,000,000.

**Consequences for the design:**
1. Make "repeating the write changes nothing" true by construction, not by D1's accounting: read the maker's `seed_rev` first (one `SELECT`, one query); when it equals the build's `SEED_REV` issue no write statement. The race guard (two first requests at once) lives in the SQL (`WHERE ... seed_rev < ?`, `ON CONFLICT DO NOTHING`), so a loser's batch writes zero rows. [VERIFIED: scratch run, three concurrent first requests ended with one maker and one copy; a repeat of the guarded batch returned `rows_written` 0 on every statement locally]
2. Do not claim production's no-op count. The measurement task: after Mark approves D16 and the database exists, run the guarded seed once and its repeat against production and read `rows_written` from the response `meta` the first time (a temporary debug field, removed) or from the dashboard's Metrics > Row Metrics or the GraphQL Analytics API (the documented measurement paths). Record both. Phase 18 (STORE-05) owns the day's count. [ASSUMED: production counts no-ops as the local simulation does]
3. Page the first copy by `seq` with the `(maker_id, seq)` index and a limit; one request for 39 records is one query batch of about 41 rows read.

### Spike 3: seed ids are fixed (read from the real code)

Findings, from `app/src/store/seed.js`, `app/src/data/seed-recipes.js` and a Node run over `seedRecipeGroups` (two separate processes gave the same SHA-256 of the whole structure, so nothing in the seed depends on time or randomness at import): [VERIFIED: scratch run]

- 8 recipes, 19 versions, 12 batches: 39 records, 255,192 bytes of JSON in all, largest record 11,333 bytes (`olive-oil-ice-cream-v1`), all 39 ids unique, all 19 Sheet codes unique.
- Recipe ids: `olive-oil-ice-cream`, `mexican-chocolate`, `pineapple`, `coconut`, `standard-base`, `underbelly-light-base`, `strawberry`, `mocha`. Version ids are slugs (`olive-oil-ice-cream-v1`, `mexican-chocolate-v1` ... `mocha-v3`, `strawberry-v2-1`). Batch ids are slugs (`mexican-chocolate-v1-batch-01` ...) except one: `b8cc3566-48a4-4b23-b6e5-749a332afe89`, the 2 Aug 2026 olive oil batch, written as the constant `BATCH_ID` in `app/src/data/batch-2026-08-02.js` and built through `createBatch` with `id` and `now: '2026-08-04T00:00:00.000Z'` passed in.
- `grep` for `freshId`, `randomUUID`, `Math.random`, `new Date`, `Date.now` under `app/src/data/` and `app/src/domain/batch.js` finds only comments. **No `freshId()` or generated id on any seeded record: no blocker.**
- `seedIfEmpty` (seed.js) seeds recipes, then batches, then versions, by `put`, so a local re-seed is idempotent by id.

What the planner must add: a **seed ledger** test. A committed `seed-ledger` (id, table, `addedIn`) plus a test that fails if an id disappears, changes table, or changes `addedIn`, and that fails if the generated Worker seed differs from what `src/data` produces (D-02: "a seed id, once shipped, is never reused or given another meaning").

### Spike 4: can the Worker with a local D1 be served over the LAN (answered by running it)

**Yes.** In a scratch project with the app's exact `wrangler.jsonc` shape (`routes` custom domain, `assets.run_worker_first: true`) plus a D1 binding: `wrangler d1 migrations apply DB --local` created the local database from `migrations/`; `wrangler dev --ip 0.0.0.0 --port 8791` printed `Ready on http://0.0.0.0:8791 ... http://192.168.1.203:8791`; `curl http://192.168.1.203:8791/api/x` returned the Worker's JSON from local D1 and `curl http://192.168.1.203:8791/` returned the asset. [VERIFIED: scratch run, wrangler 4.169.0]

Limits and traps:
- Plain HTTP over a LAN address is not a secure context: no service worker registers, so **the "Ready, works without a connection" end and the offline reopen cannot be checked on the LAN**; they are checked on `127.0.0.1`/`localhost` in Playwright WebKit (Phase 15's `15-offline-walk.mjs` already runs the build under `wrangler dev` there and really stops the server) and on the hosted address. The Getting-your-copy, replace, kept-drafts and Update-needed screens can be checked on the iPad over the LAN. `crypto.randomUUID` and `navigator.locks` are also absent over plain HTTP (`freshId` has a fallback; do not require `navigator.locks` in the first-copy path).
- `wrangler dev` prints a "Local Explorer API"; from the LAN address it answered `403 Invalid Host header`, so it is not reachable from the LAN. [VERIFIED: scratch run]
- Access is absent locally. The Worker's real verifier must still run. Use a **separate dev entry that is never staged**: `app/worker-dev/index.js` + `app/worker-dev/wrangler.jsonc` (outside `app/worker/`, so the deploy's stage list cannot include it). It generates an RS256 key pair at startup, builds a `createLocalJWKSet`, mints a token for a header-named identity (default `dev@sprinkles.test`, `X-Dev-Identity: other@sprinkles.test` for the second one), puts it in `Cf-Access-Jwt-Assertion`, and calls the production handler with the local key resolver. The production `jwtVerify` path (issuer, audience, algorithm, expiry, email) is then exercised unchanged, and nothing in the production entry can accept a test key.
- Serve the **build** (`npm --prefix app run build` then `wrangler dev --config app/worker-dev/wrangler.jsonc --ip 0.0.0.0`), not `vite dev` (the project rule: device UAT serves the build) and not `vite preview` (no `/api`). Only one Vite process per workspace still applies; `wrangler dev` is not Vite.
- The local database lives in `.wrangler/state` (already ignored: `.gitignore` lists `.wrangler/`, asserted by `tests/hosting-repo.test.js`). Use a throwaway local database holding only the seed; never expose a copy of Mark's real records.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `wrangler` | 4.169.0 (already in `app/package.json`) | Worker config, local runtime, D1 create/migrations, deploy | The only supported CLI; pinned exactly in the repo; `d1 migrations apply --local` and `wrangler dev --ip` verified at this version in scratch |
| `jose` | 6.2.18 (pin; 6.3.1 is latest, 4 days old) | Verify the Access JWT against the team's JWKS in the Worker | Cloudflare's own validation page uses `createRemoteJWKSet` + `jwtVerify` from `jose`; runs unchanged in workerd and Node (scratch) |
| D1 (SQLite) | platform | Central records | Decided in research and D-05 |
| `idb` | 8.0.3 (existing) | IndexedDB, only inside `db.js` | Existing seam |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `@cloudflare/vitest-plugin` | 1.10.0 (pin; 1.11.3 latest, 2 days old) | Run Worker tests in workerd with real D1 and migrations | Worker integration tests (second Vitest project) |
| `vitest` | 5.0.0 (existing) | Both projects | Unchanged |
| `fake-indexeddb` | 6.2.5 (existing) | Device-store tests, old-shape fixtures | First copy, 10-to-11 upgrade |
| `playwright-core` + Playwright WebKit | 1.63.0 (existing), webkit build installed | Device-shaped walk against `wrangler dev` | The WebKit rung of the ladder |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `jose` | `crypto.subtle.verify` by hand | More code to get `kid` selection, key rotation, cooldown, `alg` pinning and claim checks right; do not hand-roll |
| `@cloudflare/vitest-plugin` | handlers as plain functions only, tested in Node | Cannot test D1 SQL semantics or the Worker's real entry; fine as a supplement |
| Hono / ORM / zod in the Worker | — | Two GET routes; bodies are opaque; none needed |

**Installation (planner: gate behind the legitimacy checkpoint below):**
```bash
npm --prefix app install --save-exact jose@6.2.18
npm --prefix app install --save-dev --save-exact @cloudflare/vitest-plugin@1.10.0
```
`jose` is bundled into the Worker by wrangler from `node_modules`; either `dependencies` or `devDependencies` works. The browser bundle must not import it (a scan test keeps `src/` free of `jose`).

**Version verification (2026-12-12):** `jose` 6.2.18 published 2026-11-18, 6.3.1 published 2026-12-08; `@cloudflare/vitest-plugin` 1.10.0 published 2026-11-27, 1.11.3 published 2026-12-10; no `postinstall` script on any of them. [VERIFIED: `npm view`]

## Package Legitimacy Audit

Package names come from Cloudflare's own documentation fetched this session (Workers Vitest integration, Access JWT validation), which is an authoritative source; the seam still ran.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| `@cloudflare/vitest-plugin` | npm | versions from 2026-11 (the line is newer than 8 days only at its latest tag) | 3.76M/wk | github.com/cloudflare/workers-sdk | SUS (reason: `too-new`, the latest tag was published 2026-12-10) | Flagged. Pin 1.10.0 (published 2026-11-27); planner adds `checkpoint:human-verify` before install |
| `jose` | npm | years | 264M/wk | github.com/panva/jose | SUS (reason: `too-new`, latest tag 2026-12-08) | Flagged for the same reason. Pin 6.2.18 (2026-11-18); planner adds the checkpoint |
| `wrangler` | npm | years | 54M/wk | github.com/cloudflare/workers-sdk | SUS (`too-new`, latest tag 2026-12-10) | Already installed at 4.169.0; no change; no install task |
| `miniflare` | npm | years | 64M/wk | github.com/cloudflare/workers-sdk | SUS (`too-new`) | Transitive of wrangler and the plugin; not installed directly |

**Packages removed due to SLOP verdict:** none.
**Packages flagged SUS:** `@cloudflare/vitest-plugin`, `jose` (and the two transitive/installed ones). The only signal is that the registry's newest tag is days old; every one has a public source repo, tens of millions of weekly downloads, no `postinstall` script, and an older pinned version that is not new. `[VERIFIED: gsd-tools package-legitimacy check, npm view]`

## Architecture Patterns

### System Architecture Diagram

```
 device (Mac / iPad / iPhone)                         Cloudflare edge                    Worker (sprinkl.es)                        D1
 ───────────────────────────                          ───────────────                    ───────────────────                        ──
 boot: seedIfEmpty (local, as today)
   │
   ├─ syncState.joined? ── yes ──► mount app ──► GET /api/state (on open) ──► ... same path ... ──► 200 {dataVersion} or 426
   │            │
   │            no
   ▼
 "Getting your copy" panel (bar: Places + wordmark only)
   │ GET /api/copy?after=0&limit=N   (header X-Sprinkles-Data-Version: 1; cookie CF_Authorization)
   ▼
                                     Access: no valid session ──► 302 to team login (never reaches Worker)
                                     valid ──► adds Cf-Access-Jwt-Assertion ───────────────►  1. method GET only, else 405
                                                                                              2. verify JWT (jose): sig, iss, aud, exp/nbf, RS256, email  → else 403
                                                                                              3. header version == central? else 426 {dataVersion}
                                                                                              4. batch[ SELECT data_version ; SELECT maker ] ───────────►  read
                                                                                              5. no maker or seed_rev < SEED_REV:
                                                                                                 batch[ INSERT maker; INSERT seed rows ... ON CONFLICT DO NOTHING;
                                                                                                        UPDATE maker.seed_rev, seq ] ───────────────────►  one guarded write
                                                                                              6. page: SELECT ... WHERE maker_id=? AND seq>? ORDER BY seq LIMIT ? ──►  read
                                                                                              7. JSON, Cache-Control: no-store
   ◄───────────────────────────────────────────────────────────────────────────────────────  { dataVersion, maker, total, cursor, records[], next }
   │ collect every page in memory; validateStoreFile over (copy + this device's own reference tables)
   │ any failure: "Couldn't finish", nothing changed
   ▼
 repository.applyFirstCopy  — ONE readwrite tx: re-check not joined; clear recipes/versions/batches; put copy;
                              delete drafts whose version is not in the copy (keep create drafts: Q1);
                              put syncMeta bases + syncState {joined, makerId, dataVersion, cursor}
   ▼
 wait for the Phase 15 worker to be active ──► "Ready" panel ──► Start (first address)
```

### Recommended Project Structure
```
app/
├── wrangler.jsonc                  # + d1_databases, vars (team domain, AUD), migrations_dir
├── worker/
│   ├── index.js                    # route table: /api branch BEFORE the app-page fallback (existing logic stays)
│   ├── auth.js                     # verifyAccess({ keys, issuer, audience })  (pure; node + workerd tests)
│   ├── api.js                      # handleApi(request, env, { keys }) : gates, maker, seed, copy, state
│   ├── seed.js                     # seedStatements(db, email, now) + SEED_REV
│   ├── seed.generated.js           # COMMITTED: built from app/src/data; bodies are pre-serialised JSON strings
│   ├── dataVersion.js              # DATA_VERSION (parity-tested against src/domain/dataVersion.js)
│   ├── test-setup.js               # applies migrations in workerd
│   ├── *.test.js                   # node project: auth, gates, ledger, parity, scans
│   ├── *.workers.test.js           # workerd project: SQL, seed, copy, two makers
│   └── migrations/0001_central_store.sql
├── worker-dev/                     # NEVER staged: dev entry with locally signed tokens for LAN and WebKit walks
│   ├── index.js
│   └── wrangler.jsonc
├── scripts/build-worker-seed.mjs   # writes worker/seed.generated.js; a test regenerates and compares byte for byte
└── src/
    ├── domain/dataVersion.js       # DATA_VERSION = 1 (framework-free)
    ├── domain/waiting.js           # pure: which local records differ from their base (Q7)
    ├── store/db.js                 # DB_VERSION 11, guarded creates of syncMeta, syncState
    ├── store/repository.js         # + getSyncState, applyFirstCopy, waitingCount (additive only)
    ├── central/client.js           # the ONLY file under src that calls fetch; same-origin /api only
    ├── central/firstCopy.js        # orchestration: pages, validate, apply, ready (no React)
    └── ui/ (FirstCopy panel, DevicePage, status item placement in Shell.jsx)
```

### Pattern 1: The Worker's request pipeline (order matters)
**What:** `/api` branch first, then fail closed: method, token, data version, maker, seed, read. Everything under `/api/` answers `Cache-Control: no-store`, JSON, no `Set-Cookie`, no CORS headers.
**When to use:** every `/api/*` request, including unknown paths (an unauthenticated request learns nothing about which paths exist: 403 before 404).
**Detail:**
- Unknown `/api/*` after a verified token: 404 JSON. A non-GET: 405 with `Allow: GET`. There is no DELETE/PUT/PATCH/POST handler, and a source-scan test (no `DELETE FROM`, `DROP`, `TRUNCATE`, `REPLACE INTO`, `INSERT OR REPLACE` in non-test files under `app/worker/`; no `DELETE` in migrations) enforces STORE-03 mechanically.
- Require `X-Sprinkles-Data-Version` on every request (400 when missing or not an integer). It does double duty: the version gate (STORE-04) and a CSRF barrier for Phase 17's writes, because a cross-site request cannot add a custom header without a preflight and the Worker sends no CORS headers.
- 426 body: `{ "error": "update", "dataVersion": <central> }`. Behind means `header < central`; ahead (`header > central`) is also refused (a stale Worker must never take a newer shape) with the same status.
- Verify exactly this and no more of the token: `Cf-Access-Jwt-Assertion` header only (never the cookie), `algorithms: ['RS256']`, `issuer: https://<team>.cloudflareaccess.com`, `audience: <AUD tag>`, `requiredClaims: ['exp','iat']`, a non-empty string `email`. Lowercase the email. A service token has no `email` and is refused as "not a maker". [CITED: developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/ and /application-token/]
- Create the key resolver once per isolate (`createRemoteJWKSet(new URL('https://<team>/cdn-cgi/access/certs'))` at module level, lazily). jose caches keys 10 minutes and refetches an unknown `kid` at most every 30 seconds; Access rotates the signing key about every six weeks and keeps the previous one valid for seven days. [VERIFIED: jose 6.2.18 `remote.d.ts` defaults; CITED: Access validating-json page]
- Never log the token or a body (the Worker "logs nothing" today; keep that).

### Pattern 2: D1 schema (names settled: `maker_id`, `tbl`, `seq`, `rev`)

```sql
-- app/worker/migrations/0001_central_store.sql   (Source: scratch run; schema shape from ARCHITECTURE.md, simplified)
CREATE TABLE central_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;
INSERT INTO central_meta (key, value) VALUES ('data_version', '1');

CREATE TABLE makers (
  maker_id   TEXT PRIMARY KEY,              -- random, made by the Worker; never the email, never Access's sub
  email      TEXT NOT NULL UNIQUE,          -- the verified, lowercased claim
  seed_rev   INTEGER NOT NULL DEFAULT 0,    -- D-02: which seed this maker's copy last received
  seq        INTEGER NOT NULL DEFAULT 0,    -- per-maker counter; the first copy's and Phase 17's cursor
  created_at TEXT NOT NULL
) WITHOUT ROWID;

CREATE TABLE records (
  maker_id   TEXT NOT NULL,
  tbl        TEXT NOT NULL CHECK (tbl IN ('recipes', 'versions', 'batches')),
  id         TEXT NOT NULL,
  rev        INTEGER NOT NULL DEFAULT 1,    -- what the device stores as its base (Phase 17 compares)
  seq        INTEGER NOT NULL,
  body       TEXT NOT NULL,                 -- the record exactly as the store file carries it; the Worker never interprets it
  updated_at TEXT NOT NULL,
  PRIMARY KEY (maker_id, tbl, id)
) WITHOUT ROWID;
CREATE INDEX records_by_seq ON records (maker_id, seq);
```
- The scratch run used exactly this schema (minus nothing): migrations applied through `readD1Migrations` + `applyD1Migrations`; concurrent first requests, repeat, later-seed and two-maker tests passed. [VERIFIED: scratch run]
- A foreign key from `records.maker_id` to `makers` was left out on purpose: whether D1 enforces it by default was not checked here, and every seed statement takes `maker_id` from the `makers` row by email, so an orphan cannot be written. [ASSUMED: D1 foreign-key default]
- `device_id` and tombstone columns are Phase 17's/18's; adding a nullable column later is an additive migration.
- Reserve `central_meta.data_version` for the update pattern: the Worker reads it on every request (one row, in the same batch as the maker lookup). If it differs from the Worker's own `DATA_VERSION`, answer 503 `{ error: "updating" }`: this closes the window between "migration applied" and "Worker deployed".

### Pattern 3: The guarded seed write (D-01, D-02) — verified in workerd

```js
// app/worker/seed.js  (Source: scratch run, workerd D1; the form `INSERT ... SELECT ... ON CONFLICT` needs the WHERE)
// One batch = one SQLite transaction = one query against the 50-per-invocation limit.
export function seedStatements(db, email, now, seedRev, seed) {
  const insert = db.prepare(
    `INSERT INTO records (maker_id, tbl, id, rev, seq, body, updated_at)
     SELECT m.maker_id, ?1, ?2, 1, m.seq + ?3, ?4, ?5 FROM makers m
     WHERE m.email = ?6 AND ?7 > m.seed_rev
     ON CONFLICT (maker_id, tbl, id) DO NOTHING`);
  const fresh = seed.filter((r) => r.addedIn <= seedRev);           // JS narrows to what the read said is new
  return [
    ...fresh.map((r, i) => insert.bind(r.tbl, r.id, i + 1, r.body, now, email, r.addedIn)),
    db.prepare('UPDATE makers SET seed_rev = ?1, seq = seq + ?2 WHERE email = ?3 AND seed_rev < ?1')
      .bind(seedRev, fresh.length, email),
  ];
}
// request path: 1) batch([ SELECT data_version, SELECT maker ]) ; 2) only if no maker or seed_rev < SEED_REV:
//   batch([ INSERT OR IGNORE INTO makers (maker_id, email, created_at) VALUES (randomUUID(), ?, ?),
//           ...seedStatements(...), SELECT maker row ])
```
- Race: the loser of two simultaneous first requests has its maker insert ignored (email is unique) and its seed inserts select the winner's `maker_id` by email, so it writes nothing or the same rows. [VERIFIED: scratch run]
- Later seed: only records with `addedIn > maker.seed_rev` insert; a record the maker already holds (even edited) is untouched. [VERIFIED: scratch run: an edited body survived `SEED_REV` 1 to 2, only the new record was added]
- Sequence numbers: number only the records the read said are new, or accept gaps (a gap appeared in the scratch run when the offset counted already-present records; gaps are harmless to a cursor).
- The seed lives in `app/worker/seed.generated.js` as `{ tbl, id, addedIn, body }` with `body` already a JSON string: no `JSON.parse` of 255 KB at request time and no per-request stringify (the 10 ms free CPU limit). A committed generated file plus a byte-for-byte regeneration test keeps the deploy's stage list simple (it stages from git) and fails when `src/data` changes without regenerating. The module also exports `SEED_REV` (1 now; bumped only when a record is added).

### Pattern 4: The device's first copy (SYNC-01, SYNC-02, D-04)

**Boot hook** (`app/src/main.jsx` today: render a boot line, `seedIfEmpty`, read tables, mount `App`): after the reference tables are read, read `repository.getSyncState()`. Not joined: render the first-copy panel in place of the app, never inside the upgrade. Joined: mount as today and check `GET /api/state` in the background for "behind".

**The flow** (`central/firstCopy.js`, no React, injectable `fetch`, `now`, and `serviceWorkerReady` so the node test ladder can run it against a fake server):
1. Pages: `GET /api/copy?after=<seq>&limit=<n>` until `next` is null; the first page carries `total` (the "120 of 340" count counts records received). Use `redirect: 'manual'`, `credentials: 'same-origin'`, `cache: 'no-store'`. Classify: thrown `TypeError` = offline; `type === 'opaqueredirect'` = the session ran out (the Phase 15 spike saw exactly this on iPad Safari: `opaqueredirect`, status 0; and a thrown "Load failed" offline on the Mac); 426 = too old (R4_Copy "Update needed"); anything else = "Couldn't finish". A non-JSON 200 (the SPA fallback in a dev server with no Worker) is a failure, not data. [CITED: 15-SPIKE.md Findings]
2. Validate before touching anything: assemble `{ app: 'sprinkles', schemaVersion: STORE_SCHEMA_VERSION, recipes, versions, batches, library, machines, styles, scales, problems }` with the device's own reference tables and run the existing `validateStoreFile` (one validator set serves import and sync). Also require `response.dataVersion === DATA_VERSION` here (STORE-04: never write a newer shape).
3. `repository.applyFirstCopy({ records, bases, state })` is one readwrite transaction over `recipes`, `versions`, `batches`, `drafts`, `syncMeta`, `syncState` (the `importAll` pattern: queue every request, abort by hand on failure, quiet the rejections). It first reads `syncState`; if already joined (another tab won) it returns `{ applied: false }` and writes nothing. Then: clear the three record stores and put the copy; delete drafts that do not fit (below); write one `syncMeta` row per record `{ key: 'tbl:id', tbl, id, rev, seq, base: <record> }`; write `syncState` `{ key: 'device', makerId, dataVersion, cursor, copiedAt }`. `store.clear()` lives in `repository.js`, not `db.js`, so the static ratchet in `db.test.js` (which scans only `db.js`) is unaffected; add a test that the clear is reachable only from `applyFirstCopy`.
4. "Ready" is said only when the copy is stored and `navigator.serviceWorker.ready` has resolved with an active worker (Phase 15's worker installs only after its precache finished, so an active worker is the signal that the app itself is kept). Bounded wait. An unsupported or insecure context has no honest Ready: Open Question 2.
5. Until Start, the bar holds Places and the wordmark only; Update stays when offered (R4_Copy). Focus moves to the panel title (decision 30); the announcer says "Getting your copy.", "Ready. Sprinkles now works without a connection.", "Couldn't finish." (R4_Copy words, below).

**Kept drafts (D-04), as the code works:** `draftMatchesVersion` (domain/draft.js line 316) is `if (record.kind === 'create' || record.kind === 'edit') return false;` and its doc says a create draft "belongs to no stored version". Draft kinds and keys: `plan`, `record`, `amend` (a pen on a stored version, key = that version's id), `edit` (key = a saved first version's id), `create` (key = an id no stored version holds yet). The restore paths already delete a misfitting pen draft quietly, so the replace only needs to drop drafts whose **version is absent from the copy**: pens and edit drafts whose `versionId` is not among the copy's version ids. A `create` draft names no version, so D-04's wording ("its version is in the central copy") would delete every half-made new recipe at first sign-in. Recommend keeping a create draft when `draftMatchesCreate` passes (Open Question 1). `listDrafts` consumers (`NotebookPlace.jsx`, `DeskOnly.jsx`, `CreationRoute.jsx`, `CreationPage.jsx`) already filter by `draftMatchesCreate`.

### Pattern 5: The data version (D-03) and where it is checked

- `DATA_VERSION = 1`. Two leaf modules with the same constant, `app/src/domain/dataVersion.js` and `app/worker/dataVersion.js`, held equal by a parity test (the existing `sw/routes.js` / `worker/index.js` pattern: the Worker stays importable without app code and the deploy stage stays "files under `worker/`").
- It is not `DB_VERSION`, not `STORE_SCHEMA_VERSION` (9, the export file's shape, `app/src/store/transfer.js:63`), not `VERSION_SCHEMA_VERSION` (6) nor `BATCH_SCHEMA_VERSION` (4). Make "it rises only when a record's shape changes" enforceable: one ratchet test pins the four shape numbers together (`{ DATA_VERSION: 1, STORE_SCHEMA_VERSION: 9, VERSION_SCHEMA_VERSION: 6, BATCH_SCHEMA_VERSION: 4 }`); changing any of them fails the test until the pin is edited deliberately, which is the prompt to raise `DATA_VERSION` and write a lift. [ASSUMED: the 6 and 4 values come from ARCHITECTURE.md ("VERSION_SCHEMA_VERSION 6, BATCH_SCHEMA_VERSION 4"); the planner reads the two constants]
- Checked in three places: the Worker's 426 gate (every request), the client's check of `dataVersion` in the copy before applying, and `GET /api/state` on open for a joined device. Phase 16 has no write route; test the write-side refusal on `POST /api/anything` (expect 426 for a behind device, then 405 for an up-to-date one: the gate runs before routing) so Phase 17 inherits a gate that exists.
- The device keeps `syncState.dataVersion` (the shape of its copy) and learns "behind" from a 426 or from `GET /api/state`. A behind device keeps reading, searching, printing and Exporting; a Save lands locally ("Update needed · 1 waiting", `decide-p16-save-while-update-needed`).

### Pattern 6: IndexedDB 10 to 11 (guarded creates only)

- `DB_VERSION` goes to 11 (`app/src/store/db.js:8`, quoted verbatim: `export const DB_VERSION = 10;`). Add two guarded creates after the existing ones in `upgradeStores`: `if (!db.objectStoreNames.contains('syncMeta')) db.createObjectStore('syncMeta', { keyPath: 'key' });` and the same for `syncState`. Do not touch the reset block (`if (oldVersion > 0 && oldVersion < 10) {`); update the comment above `DB_VERSION`.
- Neither store is exported (`FILE_STORES` stays eight stores), so `STORE_SCHEMA_VERSION` stays 9 and the export format does not change. Adding stores changes no record's shape, so `DATA_VERSION` stays 1.
- Tests that must change on purpose: `app/tests/db-upgrade-10.test.js:118` asserts `expect(DB_VERSION).toBe(10);` and will fail (change it to assert `>= 10` or move the 10-specific proof to a fixture that does not read the live constant); `app/src/store/db.test.js` `ALL_STORES` (line 36) gains the two stores; the comment block at its top says "DB_VERSION 10". The ratchet `a version-10 profile with a record in every store survives an upgrade to DB_VERSION + 1` reads `DB_VERSION + 1`, so it keeps passing and now exercises 10 to 12 (keep it; add the exact 10-to-11 test below).

### Pattern 7: Deploy changes (scripts/deploy.mjs)

Today `staged` is exactly `wrangler.jsonc` and `worker/index.js` (`app/scripts/deploy.mjs:213-216`, quoted: `{ file: 'wrangler.jsonc', spec: `${commit}:app/wrangler.jsonc` }`, `{ file: 'worker/index.js', spec: `${commit}:app/worker/index.js` }`). A multi-file Worker with migrations needs:
1. **Stage every file under `app/worker/` that is not a test** (`git ls-tree -r --name-only <commit> app/worker`, drop `*.test.js`, `*.workers.test.js`, `test-setup.js`) including `worker/migrations/*.sql`, plus `wrangler.jsonc`. `app/worker-dev/` is outside the list by construction. The stage digest (`stageDigest`) and `RECHECK` already cover whatever is staged.
2. A `MIGRATE` step between `RECHECK` and `wrangler deploy`: `wrangler d1 migrations apply DB --remote` run in the stage directory with the Keychain env, through `d.exec` (piped, so non-interactive; locally wrangler printed "Using fallback value in non-interactive context: yes"). A failed migration stops before upload with exit 1. [VERIFIED locally: `--local`; remote not tried]
3. Migrations must be backward compatible with the Worker that is still running when they apply (expand, then contract in a later build), because a failed `wrangler deploy` after a successful migration leaves the new schema under the old Worker. The `central_meta.data_version` 503 check covers the version-changing case.
4. Outside checks gain `/api/state` and `/api/copy?after=0&limit=1` as `kind: 'main'` targets in `outsideTargets` (expecting the 302 to the team host). **They prove Access answers a stranger, not that the Worker refuses**: from outside, Access never forwards the request. The Worker's own refusal is proven by the workerd tests and by the scripted inside checks below.
5. The first deploy that creates the database needs `wrangler d1 create sprinkles` once (the policy page's removal steps already say "select the Sprinkles database": keep that name), whose `database_id` then goes into `wrangler.jsonc`. The Keychain token's D1 permission is unverified: the Phase 14 reading lists only "Workers Admin" and "Workers Routes Write" policies. [ASSUMED: it lacks D1 Edit; Environment Availability]
6. `placeholder` mode keeps skipping migrations.

### Pattern 8: Worker config and the config gate

`wrangler.jsonc` gains `d1_databases: [{ binding: 'DB', database_name: 'sprinkles', database_id: '<from d1 create>', migrations_dir: 'worker/migrations' }]` and `vars: { ACCESS_TEAM_DOMAIN: 'mark-fc5.cloudflareaccess.com', ACCESS_AUD: '<the Access application's AUD tag>' }`. Neither is secret (the team host is already committed in `deploy-checks.mjs:8`: `export const TEAM_HOST = 'mark-fc5.cloudflareaccess.com';`); Cloudflare says secrets do not belong in `vars`, and these are not secrets. `tests/hosting-repo.test.js` pins the file: `EXPECTED_CONFIG` (lines 29-34 hold `compatibility_date`, `workers_dev`, `preview_urls`, `routes`, `assets`) and the comment "no vars, no secrets, no other key", with a "check bites" test `configProblems reports an extra vars key`. Amend `EXPECTED_CONFIG` deliberately: allow exactly `d1_databases` and `vars` with exactly the two named keys, keep every other key as is, and keep a test that no `vars` value looks like a token (long opaque string other than the 64-hex AUD).

### Pattern 9: The rewritten network gate (POLICY-02)

Today `networkCalls` fails any `fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket` or `EventSource` in any non-test file under `app/src` (`tests/hosting-repo.test.js:48-51`). Rewrite so the rule is: (a) `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource` stay banned everywhere; (b) `fetch(` is allowed in exactly one file, `app/src/central/client.js`, and nowhere else (an allow-list of one path, asserted to exist); (c) in that file every request URL is a string beginning `/api/` (no `http:`, `https:` or `//` literal, no template that starts with a variable); (d) `index.html`, the stylesheets and the build still name no outside address. Add "check bites" tests (a planted `fetch('https://x')` in the client file fails; a `fetch('/x')` elsewhere fails). `envReads` still allows only `import.meta.env.DEV`, so a dev bypass may use `import.meta.env.DEV` but not `PROD`.

### Pattern 10: The service worker and `/api/*`

`app/sw/sw.js` has one `registerRoute`, for `request.mode === 'navigate'` on an app route, plus `precacheAndRoute(self.__WB_MANIFEST)` (index.html, `/assets/*.{js,css}`, `/fonts/*.woff2` per `vite.config.js`), so a `fetch('/api/...')` from the page is never intercepted and never cached; `isAppRoute` already excludes `api` and `cdn-cgi` (`app/sw/routes.js:10`, quoted: `const NOT_APP_FIRST_PARTS = ['assets', 'fonts', 'api', 'cdn-cgi'];`). Keep both lists as they are (`app/worker/index.js:28`: `const NEVER_APP_FOLDERS = ['api', 'cdn-cgi'];`; the parity sweep stays green). Add: (a) a test that reads `sw.js` and fails on any `registerRoute` other than the navigation one or any runtime-caching strategy; (b) every `/api/*` response carries `Cache-Control: no-store`. In `worker/index.test.js` the case "`/api/x` page request answers 404, never the app page" must change to "answers a refusal (403 with no token), never the app page". The Worker's `/api` branch goes before `env.ASSETS.fetch`, so it never reaches the asset service.

### Pattern 11: The test ladder for this phase (PITFALLS 15)

| Rung | What | Where | Command |
|------|------|-------|---------|
| 1 | Pure modules: `verifyAccess` (the nine refusal cases below), `seedStatements` shape, ledger, parity (data version, route lists), scans (no DELETE, one fetch file, no `jose` in `src`), `domain/waiting.js`, drafts-at-replace rule | node project | `npm --prefix app test` |
| 2 | Two device stores (two `createRepository()` over differently named fake-indexeddb databases) against a **fake server** with a chaos transport: drop a page, 426, `opaqueredirect`, offline throw, a second tab's apply | node project | same |
| 3 | The real Worker against local D1: seed once, three concurrent first requests, every interleaving of three devices, second maker sees none of the first's, 426/403/405/400/503 gates, copy paging and cursor, repeat seed writes nothing | workerd project | `cd app && npx vitest run --project worker` |
| 4 | Playwright WebKit against `wrangler dev` (dev entry) on `127.0.0.1`: empty device gets the copy, a device with a version-10 profile and a kept draft replaces correctly, offline reopen after Ready (really stop the server, as `15-offline-walk.mjs` does) | a `.planning/phases/16-.../16-first-copy-walk.mjs` script like Phase 15's | node script |
| 5 | LAN iPad: Getting your copy, Update needed panel; hosted address: Ready and offline reopen; the real Access token | Mark's List check rows (steps walked in WebKit first) | — |

### Pattern 12: Design — what Phase 16 builds, from the sketches

Read: `.planning/sketches/021-sync-in-the-bar/README.md` in full; board text extracted from `getting-your-copy.html` and `update-needed.html`; `.planning/sketches/018-control-library/CONTRACT.md` section 8.

**The words that ship** (R4_Copy, README "The words"): [CITED: sketch 021 `getting-your-copy.html`]
| State | Title | Line | Action |
|-------|-------|------|--------|
| Working | Getting your copy | Copying your recipes, versions and batches to this device. They take the place of what it held before. | count `120 of 340` (records in figures; left out of the markup when nothing is counted), link "Privacy and network policy" |
| Ready | Ready | Your copy is on this device. Sprinkles now works without a connection. | Start |
| Stopped | Couldn't finish | Nothing was changed on this device. Check the connection, then try again. | Try again, link "Privacy and network policy" |
| Too old | Update needed | This device has an older Sprinkles. Update it, then your copy comes. | Update |
| Too old, new build not here yet | Update needed | This device has an older Sprinkles. Update shows in the bar when it is ready, then your copy comes. | none |

R4_Behind (`update-needed.html`): the bar reads "Update needed" (or "Update needed · 1 waiting") with Update beside it; the page is **This device** with a State block: lead "Update needed", detail "This device has an older Sprinkles. Changes are saved here and send after you update. You can still read and export." and the one action Update; with no new build waiting the detail is "This device has an older Sprinkles. Update shows in the bar when it is ready. You can still read and export." and no button. Tab order: Places, Sprinkles, status item, Update (when offered), Search, Import, Export. The title has focus on arrival; the item is current (`aria-current`).

**Library components present** (`app/src/ui/library/`): `StatePanel` (A7: title, body, count, actions; takes `titleRef`), `StateBlock` (mark, lead, detail, result, one action; `mark="attention"` is the Update needed mark), `BarStatusItem` (state `attention`; "placement and its Tab order are Phase 17" per its own header comment, so Phase 16 places it), `BarButton` (Update), `Button`, `TextLink`, `Heading`, `Body`, `Actions`, `ReadingLayout`, `StatusMark`, `InPlaceChoice`, `ResultLine`, `Steps`, `EntryRow`.

**Missing from the library (build first, "Built before the page that needs it"):**
1. **Decision 44, `.sc-read--undated`** (approved with Part A). `app/src/ui/library/ReadingLayout.jsx:21` always renders `<p className="sc-date">{date}</p>` and `ReadingLayout.css` has no undated rule (`grep undated app/src` finds nothing). Required: a layout given no `date` leaves the line out of the markup and adds the modifier class; what follows the Page title stands 20px (`--gap-m`) below it; no new token; show the state on `/components` (COMP rule) and keep `reading-layout-rules.test.js` and `library-source.test.js` green. The board's markup for This device is `<div class="sc-read sc-read--undated"><h1 class="sc-h1" ...>This device</h1><section class="sc-state">...`.
2. **The Tools button and Bar list** (sketch 018 proposed decision 45) is NOT approved: README says "C chosen, drawing pending ... until he approves them nothing about the bar from 724 to 1099 is a target". It belongs to the 724-to-1099 bar. Phase 16 must not invent it (Open Question 4).

**Route and shell:** a new route (recommend `/device`) with the Page title "This device"; it is not a Place, so it is not in `PLACES`. The status item goes first in `.shell__tools`, left of Update (`Shell.jsx` today renders `{showUpdate && <BarButton .../>}` as the first tool). `tests/tabindex-scan.test.js` fails a new-since-Phase-13 file that uses a raw control, a react-router `Link`/`NavLink`, or an old shared control; the status item and the page use the library only (`BarStatusItem` wraps the router link internally). Add a Shell test for the tab order and for the announcer ("Update needed." said once per change).

**Scope line for the bar (Claude's discretion):** build the status item for exactly one state in this phase, `attention` / "Update needed" (with "· N waiting" when Q7 is accepted), shown only on a joined device behind the central data version; nothing for Up to date, Offline, Sending or Couldn't send (Phase 17).

### Pattern 13: The update pattern (STORE-06) — what must be written down

Write one short note, `.planning/notes/<date>-update-pattern.md`, and add one pointer line to Conventions in `.claude/CLAUDE.md` by hand. Content (decided here from REQUIREMENTS STORE-06, ROADMAP Notes and the code):

1. **Classify the change**: (a) screens only, (b) a new store or index, (c) a change to the shape of a record.
2. **(a) Screens only:** a new build touches no stored record, no kept draft, no waiting change, does not raise `DATA_VERSION`, and a device on an older build keeps working (Phase 15: Update flushes kept drafts and reloads; nothing else).
3. **(b) New store/index:** raise `DB_VERSION`, guarded creates only, no drop, no clear, no lift; ratchets in `db.test.js` hold. `DATA_VERSION` unchanged. Needs the old-shape test (below).
4. **(c) Record shape:** raise `DATA_VERSION` and the four pinned shape numbers together; write a pure `lift(N-1 to N)` in `domain/`; run it on the device once after the new build opens, over every stored record, every `syncMeta` base and every waiting change, in one transaction, never inside the upgrade callback; write the new `syncState.dataVersion` in that transaction; on failure leave the copy as it was and say so ("Couldn't open your recipes. Try reloading." is the existing line for an open that fails). Central side: a forward-only D1 migration lifts every maker's rows and sets `central_meta.data_version` in the same migration; it must be applied before the Worker that expects it is uploaded (the 503 check covers the gap); D1 Time Travel (7 days on the Free plan, as the policy already says) is the undo.
5. **Order:** migration before upload; Worker and app deploy together; a device on the old data version is refused with 426 and told to Update; it can read and Export meanwhile.
6. **Tried on a copy in the old shape before it deploys:** a fixture profile at the old `DB_VERSION` holding a record in every store, a kept draft of each kind and (from Phase 17) waiting changes, opened by the new build, asserting every record equal or lifted as specified, indexes intact, an interrupted upgrade leaving the profile at the old version, and the Export of the result valid; for D1, apply migrations `1..N-1` to a workerd test database, insert old-shape rows, apply migration `N`, assert.

**This phase's own change (10 to 11) and what "tried on a copy in the old shape" means concretely:** a new `app/tests/db-upgrade-11.test.js`, modelled on `tests/db-upgrade-10.test.js` (it opens raw IndexedDB to build the fixture and imports no `idb`): build a version-10 profile with the nine stores of `VERSION_10_STORES` in `db.test.js` (versions, batches with the `by-version` index, recipes, drafts, library, machines, styles, scales, problems), put a record in each including a pen draft and a create draft, open through `openStore()`, assert `db.version === 11`, every record deep-equal, the batches index present, `syncMeta` and `syncState` present and empty, an interrupted upgrade (abort the versionchange transaction) leaves the profile at 10, and `exportStore` produces the same file as before the upgrade. Then, because fake-indexeddb is not WebKit, one Playwright WebKit pass: serve the build of the commit before this phase on a port, populate through the app's own controls, stop it, serve the new build at the same origin and port (Phase 15's `15-offline-walk.mjs --update` already swaps build A for build B this way), reload, and read the records back.

### Anti-Patterns to Avoid
- **A device sending seed records, or the app reading "no records on the server" as "push mine".** D-01 forbids it; the first copy is a read.
- **Running the replace inside `upgradeStores`.** It cannot fail gracefully and the ratchets forbid clears outside the reset block in `db.js`.
- **Trusting `Cf-Access-Jwt-Assertion` without verifying it, trusting the cookie, or deriving the owner from the request.** The owner is `makers.maker_id` found by the verified email.
- **A test-only key path in the production entry.** The dev entry is a different file the deploy cannot stage.
- **Using Access's `sub` as the owner key.** It is unique per email per account and changes if the user is removed and re-added; use the stored `maker_id`.
- **`SELECT *` over `records` with no `maker_id` in the `WHERE`.** Every statement filters on `maker_id`; add a test that scans the Worker's SQL strings for it.
- **Parsing the 255 KB seed in the Worker per request.** Pre-serialised strings only.
- **Allowing `fetch` outside `central/client.js`, or any absolute URL in it.**

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Access JWT verification, key selection, rotation, caching | A `crypto.subtle` verifier and a key cache | `jose` `jwtVerify` + `createRemoteJWKSet` (injectable resolver for tests) | `kid` matching, 10-minute cache, 30-second refetch cooldown, `alg` pinning and claim checks are done and tested |
| Schema migrations | A "create if not exists" block run per request | `wrangler d1 migrations` (`worker/migrations/*.sql`), `readD1Migrations` + `applyD1Migrations` in tests | Ordered, recorded, rolled back whole on failure |
| Worker test runtime | A fake D1 | `@cloudflare/vitest-plugin` workerd project | Real SQLite/D1 semantics, `meta` fields, isolation per test |
| Maker ids | Hashing the email, or using Access's `sub` | `crypto.randomUUID()` in the Worker, stored in `makers` | Survives an email being re-added; no id derived from personal data |
| Record validation on arrival | A second validator set | The existing `validateStoreFile` over (copy + device reference tables) | One validator set serves import and first copy; Sheet code and catalog rules included |
| One-transaction apply | New transaction plumbing | The `importAll` pattern in `repository.js` (queue, abort by hand, quiet rejections) | Already tested against partial failure |
| Progress, errors, panels | New components | `StatePanel`, `StateBlock`, `BarStatusItem`, `BarButton` | COMP-01, scan-enforced |
| Canonical equality for "waiting" | `JSON.stringify` compare of objects | A small pure deep-equal ignoring key order in `domain/waiting.js`, or compare to a stored canonical string | Key order can differ between a record rebuilt by code and the stored base; `domain/firstVersion.js` `fingerprint()` is BigInt-per-character and is not assumed fast enough |

**Key insight:** the Worker does auth, partitioning, gating and paging, and never interprets a record body; every shape rule stays in the one validator set the app already has.

## Common Pitfalls

### Pitfall 1: The deploy ships a Worker that imports files the stage does not contain
**What goes wrong:** `wrangler deploy` in the stage directory fails to resolve `./auth.js`, or worse, bundles a stale tree.
**Why it happens:** `deploy.mjs` stages two files by name (lines 213-216).
**How to avoid:** stage by listing `app/worker/` from the gated commit (minus tests), include `worker/migrations/`; add a deploy test with the fake `exec` that asserts the staged set; never stage `app/worker-dev/`.
**Warning signs:** `STAGE FAIL` naming a new file; a Worker that works with `wrangler dev` and not after deploy.

### Pitfall 2: `tests/hosting-repo.test.js` and `db-upgrade-10.test.js` fail for the right reason and get "fixed" wrongly
**What goes wrong:** someone loosens `EXPECTED_CONFIG` to allow any key, or deletes `expect(DB_VERSION).toBe(10)`.
**How to avoid:** amend each to the exact new truth (two named `vars`, one `d1_databases` entry; the 10-specific test reads a fixture, not the live constant) and keep the "check bites" tests.

### Pitfall 3: A create draft is removed at the first copy
**What goes wrong:** D-04's literal rule deletes a maker's half-made new recipe, which belongs to no version. **How to avoid:** Open Question 1; whichever way Mark decides, put the rule in one pure function with a test per draft kind.

### Pitfall 4: First-copy gate breaks `npm run dev` and every test that mounts the app
**What goes wrong:** with no Worker, `/api/copy` returns the SPA page (200 `text/html`) or 404 and the gate never opens.
**How to avoid:** the gate lives in the boot module (`main.jsx` and the `central/` modules), not in `App`/`Shell`, so component tests are unaffected; treat a non-JSON answer as failure; for developers, a gate bypass only under `import.meta.env.DEV` (the one env read the gate allows) with the real flow exercised through `wrangler dev` on the built app.

### Pitfall 5: "Ready" said when the app is not actually kept for offline use
**What goes wrong:** the panel promises "works without a connection" in an insecure context (LAN http) or when the worker is not active. **How to avoid:** Open Question 2; test with `serviceWorker.ready` faked to never resolve.

### Pitfall 6: Access is the only gate in the dashboard
**What goes wrong:** a dashboard change (a bypass rule, a second hostname) exposes `/api/*`. **How to avoid:** the Worker verifies on every request and fails closed; AUD is checked, so a token from a different Access application on the same team is refused.

### Pitfall 7: A seed record's text is edited in a later build and the maker never sees it, or is overwritten
**What goes wrong:** the opposite of D-02 expectations. **How to avoid:** the ledger test; `ON CONFLICT DO NOTHING`; a test that an edited central row survives a `SEED_REV` bump (verified in scratch).

### Pitfall 8: `INSERT ... SELECT ... ON CONFLICT` without a WHERE
**What goes wrong:** SQLite's parser reads `ON` as a join clause. **How to avoid:** the statement always has a `WHERE` (it does: `WHERE m.email = ?6 AND ?7 > m.seed_rev`).

### Pitfall 9: `wrangler dev` over the LAN is not a secure context
**What goes wrong:** the iPad check of "Ready" and the offline reopen cannot pass over `http://192.168.x.x`. **How to avoid:** split the checks as in Spike 4; walk them in WebKit first on `127.0.0.1`.

### Pitfall 10: The first copy applies while another tab holds a pen
**What goes wrong:** replace under an open pen in an old tab. **How to avoid:** the `DB_VERSION` bump makes the old tab flush kept drafts and reload (`blocking()` in `db.js`), and the apply transaction re-checks `syncState` so only one tab applies; the other sees `applied: false` and proceeds.

### Pitfall 11: A request from outside proves nothing about the Worker
**What goes wrong:** the new `/api` outside check passes and is read as "the Worker refuses". **How to avoid:** the deploy line is named for Access; the Worker's refusal has its own tests.

### Pitfall 12: Bar overflow from 724 to 1099
**What goes wrong:** "Update needed" (165.5 wide) plus Update (113.3) plus Search/Import/Export do not fit a 724-wide bar. **How to avoid:** Open Question 4; measure the real bar in WebKit before and after.

## Code Examples

### The verifier (run in workerd and in Node, scratch; nine cases pass in both)
```js
// app/worker/auth.js  (Source: scratch run; calls and options per jose 6.2.18 types and Cloudflare's validating-json page)
import { jwtVerify } from 'jose';

export async function verifyAccess(request, { keys, issuer, audience }) {
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!token) return { ok: false, why: 'no-token' };
  try {
    const { payload } = await jwtVerify(token, keys, { issuer, audience, algorithms: ['RS256'], requiredClaims: ['exp', 'iat'] });
    if (typeof payload.email !== 'string' || payload.email === '') return { ok: false, why: 'no-email' };
    return { ok: true, email: payload.email.toLowerCase() };
  } catch {
    return { ok: false, why: 'bad-token' };
  }
}
```
The nine cases (all must be in the committed test): valid token (email lowercased); no header; signed by another key; wrong audience; wrong issuer; service token with no `email` (`common_name` only); expired; `alg: none`; HS256; the token only in the `CF_Authorization` cookie. The test builds keys with `generateKeyPair('RS256')`, `exportJWK`, `createLocalJWKSet`, and signs with `SignJWT`. Production wiring: `keys = createRemoteJWKSet(new URL(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`))` once per isolate; `issuer = `https://${env.ACCESS_TEAM_DOMAIN}``.

### First-copy replace (shape; follows `importAll` in `repository.js`)
```js
// Source: pattern of repository.js importAll; names are the recommendation of this research
async applyFirstCopy({ recipes, versions, batches, bases, state }) {
  const db = await dbPromise;
  const tx = db.transaction(['recipes', 'versions', 'batches', 'drafts', 'syncMeta', 'syncState'], 'readwrite');
  const done = tx.done;
  const queued = [];
  try {
    if (await tx.objectStore('syncState').get('device')) { await done; return { applied: false }; }
    for (const name of ['recipes', 'versions', 'batches']) queued.push(tx.objectStore(name).clear());
    const rows = { recipes, versions, batches };
    for (const name of Object.keys(rows)) for (const row of rows[name]) queued.push(tx.objectStore(name).put(row));
    const kept = new Set(versions.map((v) => v.id));
    for (const draft of await tx.objectStore('drafts').getAll()) {
      if (!draftSurvives(draft, kept)) queued.push(tx.objectStore('drafts').delete(draft.versionId));   // pure, tested per kind
    }
    for (const base of bases) queued.push(tx.objectStore('syncMeta').put(base));
    queued.push(tx.objectStore('syncState').put(state));
    await Promise.all([...queued, done]);
    return { applied: true };
  } catch (error) {
    try { tx.abort(); } catch { /* already finished */ }
    for (const request of [...queued, done]) request.catch(() => {});
    throw error;
  }
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `@cloudflare/vitest-pool-workers` | `@cloudflare/vitest-plugin` (`cloudflareTest()` Vite plugin) | pool 0.23.0 peers Vitest 4.1 only; plugin supports 4.1 and 5 | Use the plugin; the pool would force a Vitest downgrade |
| `env`/`SELF` from `cloudflare:test` | `env`, `exports` from `cloudflare:workers`; `SELF` is deprecated in the plugin's types | current plugin | Use `exports.default.fetch()` |
| First device pushes the seed (research ARCHITECTURE) | The Worker seeds per maker (D-01) | CONTEXT 2026-12-13 | No client seed push |
| Git-triggered Workers Builds (research STACK) | One deploy command run by Claude/Mark (Phase 14 D-09/D-10) | Phase 14 | Migrations apply inside `deploy.mjs` |

**Deprecated/outdated in the milestone research:** the plugin version `1.10.0` as "current" (now 1.11.3), `app/migrations/` as the migrations location (this research puts them under `app/worker/migrations/` so the stage list is one folder), "Workers Builds" deploy commands.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Production D1 counts a no-op write (`INSERT OR IGNORE` conflict, false-`WHERE` upsert) as zero rows written, as the local simulation does; the docs are silent | Spike 2 | Row budget slightly higher on repeats; design does not depend on it (repeat issues no write) |
| A2 | The deploy API token in the Keychain lacks D1 Edit | Pattern 7, Environment | Deploy cannot create the database or apply migrations; needs a Mark step |
| A3 | Access sets `Cf-Access-Jwt-Assertion` on requests to this Worker (custom domain, whole-hostname application) | Pattern 1 | If absent in production, every request is refused; found on the first deploy check |
| A4 | An active service worker (after the precache) is the right "kept for offline use" signal for the Ready end | Pattern 4 | "Ready" could be said early or never; walk it offline in WebKit |
| A5 | JWT verification plus a 255 KB first-copy response stay under the free 10 ms CPU | Pattern 1 | 1102-style errors; measure from the dashboard after the first deploy; page size is the lever |
| A6 | D1 enforces foreign keys by default (so none was added) | Pattern 2 | None either way: the schema does not need one |
| A7 | `VERSION_SCHEMA_VERSION` is 6 and `BATCH_SCHEMA_VERSION` is 4 | Pattern 5 | The pin test would show the real numbers; planner reads the two constants |
| A8 | A Service Auth token's JWT carries `common_name` and no `email`; `sub` is empty (from Cloudflare's token reference and its example) | Open Question 6 | Only matters if Mark chooses a service token for the inside check |
| A9 | A client-set `Cf-Access-Jwt-Assertion` on a request that passes Access is overwritten by Access | Open Question 6 | Only changes what an inside script can prove |
| A10 | `wrangler d1 migrations apply --remote` runs unattended through a piped `exec` | Pattern 7 | A prompt would hang the deploy; seen non-interactive locally only |

## Open Questions

1. **Does a half-made new recipe (a `create` draft) survive the first copy?**
   - What we know: D-04 keeps a draft when "its version is in the central copy" and it fits; a create draft belongs to no version by construction (`draft.js` header and `draftMatchesVersion` line 316); consumers filter it with `draftMatchesCreate`.
   - What's unclear: D-04's wording reads as removing it; the intent ("no new words, nothing lost without reason") reads as keeping it.
   - Recommendation: keep create drafts that pass `draftMatchesCreate`; remove pen and edit drafts whose version is absent from the copy. Put it to Mark as a one-line decide row (it changes a locked decision's reading).
2. **What does the panel say when the copy is stored but the app cannot be kept for offline use (no worker: plain http, unsupported browser)?** R4_Copy draws only Ready, with the offline promise. Recommendation: do not say Ready; planner asks Mark for a board or a one-line rule; on the hosted address with the Phase 15 worker this does not occur.
3. **Mark's reading of the Access application's AUD tag** (dashboard, Zero Trust, Access, Applications, Sprinkles; non-secret) and a confirmation that the team host is still `mark-fc5.cloudflareaccess.com` after Phase 14.1. A "hands" row.
4. **The bar from 724 to 1099.** `look-p17-tools-list-option-c` (and sketch 018 decision 45) is not approved; the Update-needed item does not fit a 724 bar next to Update and three tools. Orchestrator: read that row before the Shell task is planned; until it is approved, either place the item only from 1100 up (and say what shows below), or wait for the Tools list.
5. **Token permission for D1.** Before the first deploy of the data API the Keychain token must be able to create the database and apply migrations (A2). A "hands" row; the existing token is edited, not replaced.
6. **The "inside the login" scripted check (success criterion 4).** Options: (a) no new credential: scripted requests from Mark's own signed-in browser session (the Claude-in-Chrome tab on `sprinkl.es`, or his device check) proving a missing/old data-version header gets 400/426 and the real first copy returns his records; the second identity and the forged-token cases are proven locally (dev entry, workerd tests); (b) a Service Auth policy and a short-lived service token on the Access application, which adds a non-email credential to the gate and so touches HOST-04 and the "no second email" decision. Recommend (a); (b) only if Mark asks for a deploy-time inside check.
7. **Does Phase 16 show "Update needed · N waiting"?** The approved `save-lands` answer says the bar reads "Update needed · 1 waiting". That needs a count of local records that differ from their base. Phase 16 stores the bases anyway; a pure `domain/waiting.js` and a `repository.waitingCount()` are small. Recommend: build the count in Phase 16 so the approved words ship; Phase 17 reuses it.
8. **PRODUCT.md line 119** ("Storage and synchronization architecture (D16)" under "Explicitly undecided") is Impeccable-owned. Route it through Impeccable `document`, not a GSD edit.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | everything | yes | 24.21.0 (wrangler needs >=22.19.0) | — |
| npm | installs | yes | 11.19.0 | — |
| `wrangler` | dev, D1, deploy | yes (in `app/node_modules`) | 4.169.0 (4.173.1 exists; do not bump in this phase) | — |
| `workerd` (via wrangler/miniflare) | workerd tests, `wrangler dev` | yes | 1.20261127.1 (ran) | — |
| Playwright WebKit | device-shaped walks | yes | `playwright-core` 1.63.0, `webkit-2359` in `~/Library/Caches/ms-playwright` | Chrome walk is not a substitute |
| LAN address | iPad checks over HTTP | yes | `192.168.1.203` on this Mac today | — |
| Cloudflare account, Access application | hosted checks | yes (Phase 14) | team host `mark-fc5.cloudflareaccess.com` | — |
| Access AUD tag | Worker `vars` | no (not recorded in the repo) | — | Mark reads it (Q3); no workaround |
| Keychain token with D1 permission | create DB, remote migrations | unknown | — | Mark edits the token (Q5) |
| A D1 database `sprinkles` | everything remote | no | — | `wrangler d1 create sprinkles` after D16 approval |
| `node:sqlite` | optional only | yes | SQLite 3.53.4 | not needed |

**Missing dependencies with no fallback:** the AUD tag and the token's D1 permission (both short Mark steps), and Mark's approval of D16 before anything writes a record.
**Missing dependencies with fallback:** none.

## Security Domain

`security_enforcement` is enabled (absent = enabled), ASVS level 1, block on high.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | Cloudflare Access one-time PIN at the edge; the Worker verifies the JWT itself with `jose` (RS256, `iss`, `aud`, `exp`, `iat`, email) |
| V3 Session Management | yes (Access's) | Access cookie, 1 month (Phase 14 D-06); the Worker reads only the header, sets no cookie |
| V4 Access Control | yes | `maker_id` from the verified email in every query; two-maker test; no cross-maker path |
| V5 Input Validation | yes | `after` and `limit` parsed as safe integers and clamped; required header parsed; path allow-list; method allow-list; bound parameters only |
| V6 Cryptography | yes | `jose` and WebCrypto only; never hand-rolled; `crypto.randomUUID()` for `maker_id` |
| V7 Error Handling and Logging | yes | JSON errors with no detail; never log a token or a body |
| V8 Data Protection | yes | `Cache-Control: no-store` on every API response; recipes are private (policy page) |
| V13 API | yes | GET only this phase; custom required header; no CORS headers; 426/403/405 contracts |
| V14 Configuration | yes | `vars` hold only the team host and AUD tag; `.dev.vars*`, `.env*`, `.wrangler/` stay ignored (asserted); the dev entry cannot be staged |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Forged `Cf-Access-Jwt-Assertion` on a path that bypasses Access (workers.dev, version URL) | Spoofing | Signature, issuer, audience, expiry verified against Cloudflare's keys; `workers_dev` and `preview_urls` false; deploy outside checks on every address |
| Token from another Access application on the same team | Spoofing | `aud` must equal this application's tag |
| Service token or tokenless identity reaching the Worker | Elevation | No `email` claim: refused ("not a maker") |
| One maker reading another's rows | Information disclosure | Owner from the verified token; `maker_id` in every `WHERE`; SQL-string scan test; two-maker test |
| SQL injection via `after`/`limit` | Tampering | Prepared statements with `bind`; integer parsing |
| Cross-site request to the API | Tampering | Required custom header (forces a preflight the Worker never allows); no CORS headers; GET-only now |
| Stale or poisoned cache | Tampering | `no-store`; service worker has no `/api` route; navigation fallback denies `/api/` |
| Old client writing an old shape over a new one | Tampering | 426 gate before routing; client re-check of the copy's `dataVersion` |
| Unbounded response / CPU on the 10 ms free limit | Denial of service | Page size cap (limit clamp), pre-serialised bodies, indexed cursor |
| A record deleted by the protocol | Tampering | No delete route, scan test, replace only at first sign-in on the device |

## Sources

### Primary (HIGH confidence)
- Scratch project run this session (not in the repo): `vitest@5.0.0` + `@cloudflare/vitest-plugin@1.10.0` + `wrangler@4.169.0` + `jose@6.2.18`: two Vitest projects; D1 migrations; verifier cases in Node and workerd; guarded seed, concurrency, later seed, two makers; `wrangler d1 migrations apply --local`; `wrangler dev --ip 0.0.0.0` answering on the LAN address; Local Explorer `403 Invalid Host header` from the LAN.
- Real code read: `app/src/store/db.js`, `repository.js`, `transfer.js`, `seed.js`, `db.test.js`, `tests/db-upgrade-10.test.js`, `tests/hosting-repo.test.js`; `app/worker/index.js` and its test; `app/sw/sw.js`, `routes.js`, `routes.test.js`; `app/scripts/deploy.mjs`, `deploy-checks.mjs`; `app/src/main.jsx`, `ui/Shell.jsx`, `ui/library/*` (`BarStatusItem`, `StatePanel`, `StateBlock`, `ReadingLayout`, `StatusMark`), `ui/useNewBuild.js`, `ui/PrivacyPage.jsx`, `domain/draft.js`, `domain/id.js`, `data/seed-recipes.js`, `data/batch-2026-08-02.js`; `vite.config.js`, `vitest.config.js`, `wrangler.jsonc`; `.planning/config.json`.
- Sketch 021 README and board text (`getting-your-copy.html`, `update-needed.html`, `five-states.html`); sketch 018 CONTRACT section 8; sketch 020 not re-read (round 3's Update is built and tested in `Shell.update.test.jsx`).
- `.planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md` (expired session gives `opaqueredirect`, offline throws `TypeError` "Load failed"); `14-dashboard-readings.md` (token policies, team host).
- Cloudflare docs: developers.cloudflare.com/d1/platform/pricing/, /d1/platform/limits/, /d1/worker-api/return-object/, /d1/worker-api/d1-database/, /workers/platform/limits/, /workers/testing/vitest-integration/ and /write-your-first-test/, /cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/ and /application-token/, /cloudflare-one/access-controls/service-credentials/service-tokens/.
- npm registry (`npm view`, 2026-12-12) for versions, peers, publish times, `postinstall`.

### Secondary (MEDIUM confidence)
- Milestone research (`.planning/research/SUMMARY.md`, ARCHITECTURE.md, PITFALLS.md, STACK.md), 2026-11-28; superseded where this document says so.
- Web search summary for the service-token JWT claim shape (`common_name`, empty `sub`), consistent with the application-token page.

### Tertiary (LOW confidence)
- None relied on.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH, installed and run at the pinned versions in scratch.
- Architecture: MEDIUM-HIGH, SQL, verifier, testing and LAN verified; production Access header, CPU and no-op accounting not exercised.
- Pitfalls: MEDIUM-HIGH, from code reading and the milestone research.

**Research date:** 2026-12-12
**Valid until:** 2026-12-27 (wrangler, jose and the plugin release every few days; re-check peers before installing)

## Project Constraints (from CLAUDE.md)

- Surgical changes; touch only what the task requires; match existing style; no abstractions for single-use code; state assumptions and surface structural choices (routing, state management, build tooling, testing framework): the Vitest `projects` change and the new test project are such a choice and belong in the plan as a named, reviewable step.
- The workspace is `app/`; commands `npm --prefix app run dev|build`, `npm --prefix app test`. JSX, no TypeScript. Domain modules framework-free, tested under `node`.
- Every store access through `app/src/store/repository.js`; only `db.js` imports `idb`.
- Every visual value reads a token from `app/src/styles/tokens.css`; no literals. Notes and prose render as text; no `dangerouslySetInnerHTML`.
- Every link carries literal `tabIndex={0}`; every control comes from `app/src/ui/Button.jsx`, `Checkbox.jsx`, `Radio.jsx`, `Select.jsx`, or on a page new in v2.1 from `app/src/ui/library/`; a page new in v2.1 takes every control and heading from the library, no caller `className` or `style`; `tabindex-scan.test.js` enforces it; `/components` shows every piece in its states.
- Agent-facing prose, commit messages and browser-test input values are English.
- Device UAT serves the build (`build` then `preview --host`), never the dev server; here: `wrangler dev` serving the build, or the hosted address. One Vite process per workspace.
- Any edit under `app/` goes through a GSD command; Impeccable decides design and writes `.impeccable/`, `DESIGN.md`, `PRODUCT.md`.
- `generate-claude-md` is destructive here: edit the `.claude/CLAUDE.md` Project section by hand.
- Mark's List: the orchestrator writes rows (the executor has no ArtifactData); a decision, device check, or look the phase leaves Mark becomes a row; timestamps are read from the clock. Check rows list one numbered step per line, walked in WebKit first; a single task is said in chat unless several land at once.
- Tell Mark when a dist build is safe to deploy after each wave; Claude runs deploys after that and announces each.
- Sketch findings: `Skill("sketch-findings-sprinkles")` before UI work; the sketch is the authority, measured side by side in a browser, not by prose or test count.

## POLICY-03 sweep (files that say D16 is open or persistence is provisional)

For the register task and the approval follow-up (the planner lists each as a step; edit by hand):
- `product-requirements/03-decision-register.md`: the table row at line 22 (`| D16 — Accepted | Keep storage and synchronization architecture open | ...`), the section `### D16 — Keep storage architecture open` (line 429; fields Status, Date, Owner, Scope, Decision, Rationale, Open questions, Revisit trigger, Affected artifacts), and three prose mentions that say D16 stays open: line 30 ("D01–D16 remain accepted"), line 104 ("D16's storage question stays open"), line 417 ("D16's open storage decision remain in force"). D14 in the same file shows the register's revised-decision format (`**Status:** Accepted as revised`, a `**Supersedes:**` line).
- `.planning/PROJECT.md`: line 86 (out of scope list: "D16 keeps it open; milestone 1 uses a provisional local store"), lines 27 and 75 (already say D16 is to be settled), line 123, line 131 (`**Persistence (provisional)**` constraint), line 143 and 146 (Key Decisions rows).
- `.claude/CLAUDE.md` line 17 (`**Persistence (provisional)**`); its Technology Stack paragraph already says "no longer provisional" for the stack.
- `PRODUCT.md` line 119: Impeccable-owned (Open Question 8). `product-requirements/README.md` line 9 ("D01–D16 retain their origin") needs a read, not necessarily an edit.
