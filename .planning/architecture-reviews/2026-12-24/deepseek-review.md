## 1. The design as I find it

- **Stored records** live in IndexedDB stores `recipes`, `versions` and `batches` (`app/src/store/db.js:53-63`). Only `repository.js` writes them (`app/src/store/repository.js:425-428`): local saves, import, first copy, and the sync operations `applySent`, `applyPulled` and `applyHeld`.
- **Sync base and queue** live in `syncMeta`, one row per `tbl:id`, holding `rev`, `seq`, the last server body as `base`, and optionally `sent`, `incoming` and `pulled` (`app/src/store/repository.js:129-154`, `:179`). `markSent`, `applySent`, `applyPulled`, `applyHeld` and the checked local saves write it (`:1230`, `:1256`, `:1353`, `:1457`, `:739`, `:798`).
- **Kept drafts** live in `drafts`, keyed by `versionId`: one of plan, record, amend, create or edit (`app/src/store/db.js:64-69`). The page writer debounces writes (`app/src/ui/useKeptDraft.js:45-111`), and restore either reopens or deletes a draft that no longer fits (`:396-535`). Drafts are not exported (`app/src/store/repository.js:936-940`).
- **Kept copies and sync notes** live in `kept` and `syncNotes`: overwritten server bodies, refused sends and set-aside incoming records (`app/src/store/db.js:93-102`; `app/src/store/repository.js:1353-1391`, `:1485-1557`).
- **Page state** is a separate React copy of the store: `useRecipeData` copies version, recipe, batches, versions, drafts and all batches (`app/src/ui/useRecipeData.js:46-63`), while form contents are separate hook state (`app/src/ui/RecipePage.jsx:105-106`). Open pens also exist in a module map and Web Locks (`app/src/ui/openPens.js:18-20`, `:62-83`).
- **Other windows** share IndexedDB. Maker writes are announced on `sprinkles-store` (`app/src/main.jsx:52`; `app/src/store/repository.js:542-551`) and engine runs on `sprinkles-sync` (`app/src/central/sync.js:20`, `:537-543`, `:606`). Each tab has its own engine and snapshot (`app/src/ui/DeviceState.jsx:141-164`). Web Locks coordinate sync, open pens, draft claims and tab life (`app/src/central/sync.js:19`; `app/src/ui/openPens.js:10-12`, `:114`, `:148`).
- **Central store**: D1 holds per-maker `records` with `rev`, `seq`, `body`, plus `kept_copies` and `applied_ops` (`app/worker/migrations/0001_central.sql:13-22`; `app/worker/migrations/0002_sync.sql:16-43`). The Worker turns the verified email into a maker id (`app/worker/api.js:121-136`), decides changes by `decideChange`/`sendOrder` (`app/src/domain/merge.js:189-260`; `app/worker/changes.js:282-371`), and advances the maker’s `seq` (`app/worker/changes.js:385`, `:418-419`). Devices pull after a cursor and post changes with deterministic op keys (`app/src/central/sync.js:371-443`); the cursor sits in the `device` row (`app/src/store/repository.js:1384-1387`).

## 2. Findings

### 1. Local data has no owner, so a kept copy can be used by the next person
**HIGH — next sign-out requirement is structurally unmet.**  
Evidence: `app/src/main.jsx:63` treats any device with a `syncState` row as joined; `app/src/store/repository.js:1084-1086` makes first copy refuse only when that row exists; the row has no account owner (`app/src/store/repository.js:1120-1134`); every Worker statement is bound to the signed-in email’s maker id (`app/worker/api.js:121-136`; `app/worker/changes.js:1-5`).  
Sequence: A signs out keeping the copy → B signs in on the same browser → the app sees a device row, skips first copy, shows A’s records, and sync sends them to B’s maker id. **Structural; read only** (sign-out does not exist yet).

### 2. A kept draft that no longer fits its record is silently deleted
**HIGH — typed words can be lost; requirement 4 is not met.**  
Evidence: `app/src/ui/useKeptDraft.js:449-453` states the policy, and `:479-499` calls `deleteDraft` and suppresses the error. Import refuses only an open pen, a kept creation or a kept edit (`app/src/ui/Shell.jsx:638-661`), so a kept plan or record draft does not block it. `importAll` replaces versions and batches (`app/src/store/repository.js:920-923`).  
Sequence: keep a plan or record draft → import a file containing that version with changed rows → reopen the page → `fitsPage` fails → the draft is deleted quietly. **Read; pinned by the existing test “deletes a stored create draft that does not fit”, which I ran (1 passed).**

### 3. Import can change a version that already has a batch or child
**HIGH — breaks the fixed immutability rule.**  
Evidence: local edits check batches and children in `putVersionChecked` (`app/src/store/repository.js:31-38`), and the Worker returns `late` for a locked version (`app/src/domain/merge.js:202-204`). Import checks only parent, recipe, Sheet code and catalog conflicts (`app/src/store/transfer.js:860-946`); `importAll` reads versions, scales and problems, never batches or children, then writes every file version (`app/src/store/repository.js:907-923`).  
Sequence: import a backup whose version differs although the current store already has a batch or child under that id → the local version changes immediately; until a later successful sync reverses it, the page and an export carry a changed locked version. **Read only.**

### 4. A body-refused local record blocks every incoming change to itself forever
**HIGH — requirement 2 fails for that record, with no way out in the UI.**  
Evidence: a refusal writes an `unsent` note and clears `sent` (`app/src/store/repository.js:1273-1295`); `waitingChanges` hides records refused for body-only reasons (`:73-76`, `:195-203`); `decidePulled` holds an incoming record whenever the local body differs from its base (`app/src/domain/mergeApply.js:48-53`); `applyHeld` repeats the same decision (`app/src/store/repository.js:1457-1477`), while the held list includes only guard holds (`:1415-1437`).  
Sequence: a local edit is refused for `fixed` (for example after import changed a fixed field) or `toolarge` → the change will never be sent again → another device changes that record → the incoming body is stored as `incoming`, then held on every retry because the local body still differs from base. The note can be cleared but the local body is never reconciled. **Read only.**

### 5. Other windows keep stale sync words and stale To-look-at lists
**HIGH — requirement 3 is not met across windows.**  
Evidence: a run posts a `ran` message only when it wrote, touched, sent changes or changed the failed flag (`app/src/central/sync.js:530-543`). Writing `signedOut` itself sends nothing (`:466-468`). In `take`, a kept item that arrives already cleared is skipped without setting `wrote` (`:331-339`). A clear-only send has no results, so `progress.sentChanges` stays 0 (`:391`, `:399`); the follow-up pull writes `clearedAt` locally, but no message is posted. Engine writes never use the maker store channel, which is only called by `savedHere` (`app/src/store/repository.js:485-500`).  
Sequence: window A has a kept copy; the maker clears it in A; A sends the clear and pulls `clearedAt`, but posts no `ran`, so window B keeps listing it. Or session expiry writes `signedOut` in A with no message, leaving B showing its old state. **Read only.**

### 6. A save made during a failed run can sit unsent with no retry scheduled
**MEDIUM — the UI promises another try that is not armed.**  
Evidence: store changes are ignored while the engine is running (`app/src/ui/DeviceState.jsx:231-234`); after a run, the runner schedules more work only from `newWork` or an offline end (`:104-108`); `newWork` is computed only when the run ended `ok` (`app/src/central/sync.js:477-485`).  
Sequence: a run is out; the maker saves; the run ends `failed`; the save produced no debounce because a run was running, and `newWork` is false because the end was not `ok`. No timer starts; the change waits until another event or reload. **Read only.**

### 7. Cross-window safety depends on Web Locks and silently disappears without them
**MEDIUM — two windows can overwrite one draft or miss each other’s pens.**  
Evidence: without Web Locks, a pen is held only in this tab (`app/src/ui/openPens.js:27`, `:36-38`, `:93-97`) and `claimDraft` grants every claim (`:119-122`). Drafts share one `versionId` key (`app/src/store/db.js:64-69`), and `saveDraft` rejects only a different draft family, not another tab of the same family (`app/src/store/repository.js:995-1005`).  
Sequence: in a browser without Web Locks (the code explicitly contemplates a non-secure LAN origin for other APIs, and this path has no equivalent), two tabs open the same version; both claims are granted; A types, writing the version’s draft, then B types and writes the same key, replacing A’s words. Sync in one tab also cannot see the other tab’s open pen. **Read only.**

### 8. A recipe page is assembled from several transactions and then cached
**MEDIUM — the page can render records from different moments.**  
Evidence: `readRecords` starts version, batches, drafts, versions and all batches in parallel, then reads the recipe only after they finish; the draft read waits separately on `draftsSettled` (`app/src/ui/useRecipeData.js:33-43`). Each repository read opens its own transaction (`app/src/store/repository.js:553-559`, `:705-707`, `:761-763`, `:1053-1055`), and `land` draws the combined result (`app/src/ui/useRecipeData.js:75-90`).  
Sequence: the page reads old version and batches; a sync or another window writes a new version and recipe; the page then reads the new recipe (or draft), and draws a mixture. Every save handler must then defend against a combination the store never held. **Read only.**

### 9. First copy deletes local drafts quietly and leaves old kept copies and notes behind
**MEDIUM — unsaved typing can disappear, and stale reminders can survive a fresh copy.**  
Evidence: `draftsKeptAtFirstCopy` sends every draft not belonging to a copy version to `remove` (`app/src/domain/firstCopyDrafts.js:26-37`); `applyFirstCopy` deletes those drafts without asking (`app/src/store/repository.js:1088-1100`). Its transaction covers records, drafts, `syncMeta` and `syncState` only, so `kept` and `syncNotes` are neither cleared nor scoped (`:1080`, `:1094-1101`).  
Sequence: a profile with local records and a kept creation or pen draft runs the first copy → records are replaced and the draft is deleted with no warning. Any old kept rows or notes remain and appear in To look at under the new copy. **Read only.**

### 10. The idempotency log grows forever
**LOW — storage cost, not a correctness fault.**  
Evidence: `applied_ops` stores every sent change key, outcome, rev, seq and sometimes the whole body (`app/worker/migrations/0002_sync.sql:16-28`; `app/worker/changes.js:425-426`). I found no delete or retention statement anywhere under `app/worker/`.  
Sequence: every distinct save permanently adds a row, including bodies up to the send cap. **Read only; structural.**

## 3. Is the shape the cause?

Partly yes. The design’s recurring fault class is **duplicated state plus event-based reconciliation**:

- `syncMeta.base` duplicates the last server body beside the record.
- `sent` duplicates the body being sent; `incoming` duplicates a pulled body waiting for a guard.
- Every tab keeps its own engine snapshot, held list and applied lists.
- Every page copies records and drafts into React state and patches them by hand.
- Drafts share one `versionId` key, so ownership needs families, claims and locks.
- Open pens live in another registry that only some paths consult.

The worst structural decision is treating requirement 4 (“do not destroy an open form or kept draft”) as “do not apply the incoming record”. That forces records to be frozen behind UI state, which creates held bodies, `applyHeld`, open-pen locks, cross-window life-lock watches, stale cursors and incomplete notifications. It is unnecessary: an open form already holds its own typed state. An incoming record can land in the store without touching the form or the draft; the next save should merge or conflict against the new record. Likewise, a draft needs its own identity and a record reference, not a claim on the record’s edit slot.

Ordinary bugs that would exist in any design include the import path forgetting the version lock, deleting a misfit draft instead of preserving it, missing retries after one run outcome, reading a page in several transactions, and an unbounded idempotency log. But several of those are made reachable by the shape: import is a second writer that bypasses sync’s locks; misfit deletion exists because guards are expected to make misfits impossible; the page is fragile because it is a manually maintained copy.

The clearly unnecessary copies are: the stored base body; the held incoming body as part of sync metadata; per-tab sync/held snapshots; page copies of unchanged store arrays; one draft slot per version with family and lock protocols; and the cross-tab open-pen registry for sync purposes.

## 4. The simplest design that meets the requirements for this user

### Recommended: one account-scoped local store with an outbox and explicit operations

- **One IndexedDB database per account**, containing records, an outbox, drafts keyed by their own draft id with a record reference, and an inbox of overwritten copies. A record carries only its last server `rev`; there is no second base body.
- **A save writes the record and its operation in one transaction.** An operation is exact intent: a recipe/version put with `baseRev`, or a batch part patch naming `churn` and/or `tasting` and their values. Editing a batch twice offline updates the same pending operation by part. The form’s baseline is the form’s own opening snapshot, not a store-wide copy.
- **The central Worker keeps D1, `seq`, changes-by-seq and idempotent operation ids**, but applies these explicit operations: versions check the lock, recipes check `baseRev`, batch parts are last-writer-wins by part with the previous body archived. No server-side three-way merge from a client-supplied base is needed.
- **Pulls write records only.** They never touch form state or drafts. If a form is open, it stays as typed; saving it either sends a part patch or a put against its old `baseRev`, and receives a clash/late answer with the other copy kept. If a resumed draft no longer fits the record, it is kept and shown as an orphan copy, never deleted silently.
- **Any tab may sync.** Draining the outbox is idempotent and serialized by IndexedDB transactions; no device-wide sync lock or per-tab held state is needed. UI reads one store subscription; pages hold form state plus the current record, not separate arrays of records, drafts and batches.
- **Sign-out is part of the storage boundary**: count pending outbox operations (including clears and refused items) for the warning; keep leaves the account database closed and labelled with that account; remove deletes it. Sign-in opens only a database whose owner matches the signed-in account; first copy only creates a new empty database.

This deletes the base body, `incoming`/holding, `applyHeld`, open-pen sync guards, per-tab engine snapshots and most of the two cross-tab notification protocols. It adds an outbox, account ownership and explicit batch-part operations. It touches roughly 8–12 files under `app/src`, 2 Worker files and one migration, and deletes or hollows out `mergeApply.js`, large parts of `sync.js`, and the claim/family machinery in `useKeptDraft.js` and `openPens.js`.

### Alternatives

- **Keep today’s design and finish it.** Deletes nothing. Adds account ownership to every store, more lock/re-notification paths and more guards. It is the smallest immediate code change but preserves the reason faults keep appearing; expect 15+ files and continuing edge cases. Migration is an in-place database bump plus owner stamping. It is the safest short-term option for today’s single account, not the sound long-term shape.
- **Use an existing sync library or service.** From memory, unverified: RxDB has IndexedDB storage and replication plugins with conflict handlers; PowerSync and ElectricSQL replicate a server database to clients but generally expect their own service/Postgres and sync rules; TinyBase has persistence and sync providers; PouchDB/CouchDB provides revision trees and conflict records; Automerge/Yjs provide CRDT merges that do not naturally express immutable versions or batch-part rules. None removes the need for the server’s recipe-specific rules, and integrating a Cloudflare Worker/D1 backend may mean a second service. It would delete most of `central/sync.js`, op keys, cursors and locks, while adding a dependency, a service and a custom conflict adapter. Migration needs an export into the library’s schema. Rough size: 6–10 app files plus service/config, with real uncertainty about D1 compatibility.
- **Add a push channel (SSE, WebSocket or Durable Object).** It deletes no copies and fixes none of the findings; it only makes another device’s change arrive sooner. Requirement 2 already says “the next time that device syncs”. It adds connection lifecycle, reconnection and auth handling for little benefit at this scale. Rough size: 2–4 files plus Worker/Durable Object changes.
- **Narrow requirement 4.** This is what the recommendation does: guarantee the form and draft are never overwritten, not that the stored record is frozen while a form is open. It removes the hold layer. If still too much, a further narrow option is one writer window per device with other windows read-only, which removes cross-window edit collisions but makes the maker close a window before editing in another. It deletes the pen/claim machinery but adds leader election and UI restrictions; roughly 4–6 files change.

Push is not worth it now. A library is a reasonable choice only if the team wants to own less transport code and accepts a service or a substantial adapter; for one maker and one central Worker, the small explicit outbox above is less machinery.

## 5. Repair or replace

**Recommendation: replace the local sync/hold layer and simplify drafts and page reads, while keeping D1, the Worker’s sequence and change log, and the existing domain validators.** Do not finish the current lock-and-hold design, and do not build sign-out on top of it.

Ordered steps, each leaving the app usable:

1. **Stop current loss paths.** Make a misfit draft be kept and reported, not deleted (`useKeptDraft.js`); make import refuse any version that has a batch or child, in the same transaction that writes (`transfer.js`/`repository.js`). This is small and independent.
2. **Give local data an owner.** Introduce an account id on the local database and in the device row; on upgrade, stamp the existing database after the next verified request. First copy only fills an empty database; a database belonging to another account is inaccessible.
3. **Add an outbox for pending operations**, initially alongside today’s sync plumbing. Convert current unsent records, sent marks and pending clears into outbox entries during upgrade. This gives an exact “not sent” count, a retry that does not depend on run outcomes, and a durable record for sign-out.
4. **Build sign-out here**: warn from the outbox, keep by closing the labelled account database, remove by deleting it. Sign-in opens only a matching owner. This meets the new requirement without waiting for the rest of the sync rewrite.
5. **Move the Worker and client to explicit operations** (version/recipe puts with `baseRev`, batch part masks with `changed` parts). Keep the old endpoint working under the data-version gate while devices update. Then delete `base`/`incoming`, `applyHeld`, sync’s open-pen guards and the retry of held bodies. Pulls apply straight to records; forms remain independent.
6. **Simplify windows and pages.** Drafts keyed by draft id with a record reference; one store subscription per page; remove the per-tab snapshot/held channels and hand-maintained page arrays.

Before sign-out: steps 1–3, especially account ownership and an accurate unsent count that includes clears, notes and refused records. The current `waitingCount` does not count those, and a sign-out warning built on it would be false. Steps 5–6, a push channel, and any library migration can wait. Existing data migrates by assigning ownership, converting pending records and clears to outbox operations, and copying drafts and kept copies into the account store; no central data needs rewriting.

## 6. The strongest argument against this recommendation

The current sync code is large, but it has tests for many awkward cases: lost replies, clashes, late batches, restores and cross-device merges. Replacing it re-implements that idempotence and merge logic and risks introducing loss during migration, when it is hardest to notice. Forms also currently rely on the hold layer in places: for example, a version plan opened over a version that another device locks with a batch cannot be saved as an ordinary version edit; without holding incoming, that form must clearly fork or refuse, and each form type needs that path checked. For one maker and low write volume, finishing the existing design and adding account ownership might be cheaper and safer than a rewrite. The strongest reply is that every new guarantee currently becomes another lock, guard or notification path; the findings above are not isolated omissions but direct results of those copies.

## 7. What I did not check

- I did not run the full test suite, a browser, a real iPad/Mac setup, IndexedDB, Web Locks, BroadcastChannel, the service worker, or a real Worker/D1 concurrency race. I ran one existing Vitest case to confirm that misfit drafts are intentionally deleted; everything else is from reading the code.
- I did not examine every UI save hook, Creation/Edit/Record pen, the service worker, deployment configuration, or all `.planning/` material. I did not inspect the deleted planning notes shown by `git status`.
- I did not verify current browser support for Web Locks on the target devices, or import any existing production data into the proposed model. Claims about sync libraries and services are from memory and unverified.
