# Phase 17: Changes travel between the devices - Pattern Map

**Mapped:** 2026-12-15
**Files analyzed:** 17 (new or modified; names are Claude's discretion per RESEARCH.md)
**Analogs found:** 16 / 17
All analog paths are git-tracked under `app/` (checked with git ls-files).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `app/src/domain/merge.js` (+ `mergeApply.js`, `canonical.js`) | domain utility | transform | `app/src/domain/waiting.js`, `app/src/domain/firstVersion.js` | role-match |
| `app/src/central/sync.js` | service | request-response + event-driven | `app/src/central/firstCopy.js` | role-match |
| `app/src/central/syncState.js` | domain utility (pure phrases) | transform | `app/src/central/deviceState.js` / `app/src/domain/waiting.js` | partial |
| `app/src/central/client.js` (modify: getChanges, postChanges) | service | request-response | itself (`send`, `read`) | exact |
| `app/src/store/repository.js` (modify: applyPulled, applySent, heldIncoming, keptCopies, notes) | repository | CRUD, transactional | `applyFirstCopy` (l.604-640), `waitingCount` (l.645-661) | exact |
| `app/src/store/db.js` (DB_VERSION 11 to 12) | config / migration | CRUD | the Phase 16 syncMeta/syncState guarded creates (l.82-90) | exact |
| `app/src/store/transfer.js` (kept section in export, ignored on import) | utility | file-I/O | itself | exact |
| `app/worker/changes.js` (GET + POST) | controller | request-response | `copy()` in `app/worker/api.js` l.66-82 | role-match |
| `app/worker/api.js` (modify: method per route) | controller / pipeline | request-response | itself l.86-115 | exact |
| `app/worker/migrations/0002_sync.sql` | migration | CRUD | `app/worker/migrations/0001_central.sql` | exact |
| `app/tests/fake-central.js` (extend: POST, op log, kept rows) + `chaos.js` | test support | request-response | `app/tests/fake-central.js` | exact |
| `app/worker/changes.workers.test.js` | test | request-response | `app/worker/copy.workers.test.js` | exact |
| `app/worker/central-scan.test.js` (keep passing) | test | static scan | itself | exact |
| `app/src/ui/DeviceState.jsx` (modify: sync events, state) | provider | event-driven | itself | exact |
| `app/src/ui/Shell.jsx` (status item, announcer) + `app/src/ui/library/BarStatusItem.jsx` (reuse) | component | event-driven | `BarStatusItem.jsx` | exact |
| `app/src/ui/ThisDevicePage.jsx` (Send now, Sign in again, To look at) | component | request-response | itself + `StateBlock`, `EntryRow`, `ResultLine` in `app/src/ui/library/` | exact |
| `app/src/ui/PageNotice.jsx` use, `useRecipeData.js` + `useKeptDraft.js` (refresh path, pull guard) | hook / component | event-driven | `app/src/ui/useRecipeData.js`, `app/src/ui/useKeptDraft.js` (l.322 silent draft delete) | role-match |

## Pattern Assignments

### `app/src/central/client.js` additions (service, request-response)
**Analog:** same file.
- Header contract (l.1-24): one transport call inside private `send`, literal `/api/` path, failures named never thrown (`offline`, `signedOut`, `tooOld`, `updating`, `failed`).
- `read(response)` (l.31-51) maps opaqueredirect to signedOut, 426 to tooOld, 503 to updating, non-200 to failed. Reuse unchanged for the POST.
- Transport call (l.70-77) is GET-only with headers `X-Sprinkles-Data-Version`, `redirect: 'manual'`, `credentials: 'same-origin'`, `cache: 'no-store'`, `signal`. Generalise `send(path, init)` to take a method and JSON body while keeping a single transport call; add `Content-Type: application/json`. Keep the timeout race (l.58-66).
- `createClient({ transport, timeoutMs })` is the test injection point; new methods must be reachable through it so `fake-central` works. Note tests/hosting-repo.test.js:266 holds `/api/copy` to client.js; new routes are additive.

### `app/src/central/sync.js` (service; pull, push, adopt)
**Analog:** `app/src/central/firstCopy.js`
- Takes an injected `client` (never a request function); no React, no DOM; does nothing at import (l.1-15).
- Imports (l.16-23): `DATA_VERSION`, domain checks, `getCopyPage` from `./client.js`. Page loop with `DEFAULT_LIMIT`, `TABLES = ['recipes','versions','batches']`.
- Device-side checks before any write (`wholeCopyProblems`, l.59): reuse the same checks per pulled record for set-aside (SYNC-08, D-08); never go through `importAll`.
- Single write through one repository method, so a stop leaves the device as it was (l.1-4).
- `app/src/central/deviceState.js` l.12-15: `checkOnOpen({ client })` returns a name, never throws; mirror for the run outcome.

### `app/src/store/repository.js` additions (repository, transactional CRUD)
**Analog:** `applyFirstCopy` (l.604-640) and `waitingCount` (l.645-661).
```js
const db = await dbPromise;
const tx = db.transaction(['recipes','versions','batches','drafts','syncMeta','syncState'], 'readwrite');
const done = tx.done; const queued = [];
try {
  if (await tx.objectStore('syncState').get('device')) { await done; return { applied: false }; }
  for (const base of bases) queued.push(tx.objectStore('syncMeta').put(base));
  await Promise.all([...queued, done]);
  changed();
  return { applied: true };
} catch (error) {
  try { tx.abort(); } catch { /* already finished */ }
  for (const request of [...queued, done]) request.catch(() => {});
  throw error;
}
```
Copy: one transaction per page, queue every request, hand-abort on failure, call `changed()` after commit (drives `subscribeStoreChange`, l.665-673). `applyPulled` must read `drafts` and the pen guard inside the same transaction (SYNC-06). Additive methods only. `waitingCount` shows the "waiting = body differs from syncMeta.base" derivation using `countWaiting` from `app/src/domain/waiting.js` (l.25-32, `sameBody` l.9-17); the push list reuses it.

### `app/src/store/db.js` (migration)
**Analog:** l.82-90 (guarded create, no async, no index).
```js
if (!db.objectStoreNames.contains('syncMeta')) {
  db.createObjectStore('syncMeta', { keyPath: 'key' });
}
```
Add guarded creates for `kept` and `syncNotes`; bump `DB_VERSION` 11 to 12 with a header comment as at l.4-12. Do not touch the below-10 reset block (l.40-46). Tests: `app/tests/db-upgrade-11.test.js` is the template for a db-upgrade-12 test; follow `.planning/notes/2026-12-13-update-pattern.md`.

### `app/worker/changes.js` and `app/worker/api.js` (controller)
**Analog:** `app/worker/api.js`
- Pipeline order (l.94-114): verifyAccess, data-version header, method, central_meta check (503), route, `route.ask(url)` (null gives 400), `makerFor`, `ensureSeeded`, `route.answer(env.DB, makerId, asked, dataVersion)`.
- The method gate at l.101 (`if (request.method !== 'GET') return json(405, ...)`) must become per-route; keep `POST /api/state` answering 405 with `Allow: GET`.
- ROUTES (l.86-89) gains `'/api/changes'` with GET and POST.
- Read + page pattern from `copy()` (l.66-82): `db.batch([...])`, `WHERE maker_id = ?1 AND seq > ?2 ORDER BY seq LIMIT ?3` with `limit + 1` to detect `next`, cursor from the last row. Use for GET /api/changes, adding kept rows in the same cursor space.
- POST: one D1 read, pure `decide()` per change, ONE `db.batch` write (op log, CAS upsert on rev, kept rows, `makers.seq`).
- `handleApi` wraps in try/catch returning `json(500, { error: 'failed' })` (l.117-123).

### `app/worker/migrations/0002_sync.sql`
**Analog:** `0001_central.sql` (l.13-23): `WITHOUT ROWID` tables, `maker_id TEXT NOT NULL` first in the key, `CREATE UNIQUE INDEX ... (maker_id, seq)`. New `applied_ops` and `kept_copies` must name `maker_id` in every statement; no DELETE, DROP, TRUNCATE or REPLACE (central-scan.test.js l.46, 85-137 enforces it, so the op log is never pruned).

### `app/worker/changes.workers.test.js`
**Analog:** `app/worker/copy.workers.test.js` l.1-36: workerd, `cloudflare:workers` env, `generateKeyPair` + `SignJWT` signed requests, `handleApi(new Request(...), { DB: env.DB }, OPTIONS)`, one maker email per test because D1 rows persist across tests in a file.

### `app/tests/fake-central.js` and `chaos.js`
**Analog:** `app/tests/fake-central.js` l.1-60: switch list in the header (offline, offlineFromPage, redirect, stall, failOn, tamper, `requests`), `answer(status, body)`, `opaqueRedirect()`, `stalled(signal)`. Extend with POST, op log, kept rows, and call the same `domain/merge.js` as the Worker. Pair with `tests/api-contract.js` so Worker and fake share the contract cases.

### `app/src/domain/merge.js` (pure)
**Analog:** `app/src/domain/waiting.js` (no framework/store/DOM import; deep `sameBody` that ignores key order) and `app/src/domain/firstVersion.js` (l.1-8 header, refusal-reason function shared by page, route and store transaction so they never disagree; l.58+ canonical string compare to be moved into `canonical.js` and re-exported). `firstVersionRefusal({ version, versions, batches })` (l.25-32, 'has-batch', 'has-child') is the version-lock rule for CLASH-03. Batch parts are `churn` and `tasting` (`app/src/domain/batch.js` `buildChurn`, `buildTasting`; `completeRecord` l.218 rewrites both). Tests: sibling `*.test.js` under Node.

### `app/src/ui/DeviceState.jsx` and Shell (event wiring)
**Analog:** `app/src/ui/DeviceState.jsx` l.11-50: injectable `repository`/`client` props, `useSyncExternalStore(repository.subscribeStoreChange, repository.storeChangeRevision, () => 0)` (the third arg is required, review K51), once-per-mount check held in a ref for StrictMode, `live` flag cleanup. Add the sync events (open, online, pageshow/visibilitychange, debounced after store change, Send now) here, last, so no earlier build sends records. Mounted only in main.jsx for a central build.

### `BarStatusItem` / `ThisDevicePage` / library pieces
**Analog:** `app/src/ui/library/BarStatusItem.jsx` l.31-40: states `up-to-date, waiting, sending, offline, attention`, words come from the caller via children plus `second` and `name`; unknown state throws; literal `tabIndex={0}`. Phase 17 supplies the eight phrases from a pure `syncState.js`. Use library `StateBlock`, `EntryRow`, `ResultLine`, `Button`, `Heading`; no caller className/style; `tabindex-scan.test.js` applies. Notices use `app/src/ui/PageNotice.jsx`. Tests alongside: `ThisDevicePage.test.jsx`, `Shell.behind.test.jsx`.

### Pull guard (SYNC-06)
**Analog:** `app/src/ui/useKeptDraft.js` (restore path around l.322 silently deletes a draft that no longer fits) and `app/src/ui/useRecipeData.js` (reads once on mount, so a refresh key is new). `draftsKeptAtFirstCopy` (used at repository.js l.616) is the existing pure rule for which drafts survive; mirror it for "hold back a record a draft or pen is keyed to".

## Shared Patterns

### Named failures, never thrown
**Source:** `app/src/central/client.js` l.17-24, 31-51. Apply to sync.js, deviceState, all UI mapping.

### One transaction, hand-abort, change signal
**Source:** `app/src/store/repository.js` l.604-640. Apply to every new repository write.

### Maker scoping and no removal
**Source:** `app/worker/central-scan.test.js` l.46, 85-137; `app/worker/api.js` l.66-70. Apply to every new SQL string.

### Seams
Store only via `repository.js`; network only via `client.js` (tests/hosting-repo.test.js); domain modules import no framework/store; every visual value a token.

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| cross-tab lock (Web Locks with IndexedDB lease fallback) inside sync.js | utility | event-driven | nothing under src uses navigator.locks; use RESEARCH.md Pattern 4 and Spike 2 |

## Metadata
**Analog search scope:** app/src/central, app/src/store, app/src/domain, app/src/ui, app/src/ui/library, app/worker, app/tests
**Files read:** client.js, firstCopy.js (head), deviceState.js, waiting.js, firstVersion.js (head), db.js, repository.js (l.560-679), api.js, 0001_central.sql, fake-central.js (head), copy.workers.test.js (head), DeviceState.jsx (head), BarStatusItem.jsx (head)
**Pattern extraction date:** 2026-12-15
