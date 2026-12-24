## 1. The design as you find it

- **Central store (`app/worker/migrations/0001_central.sql:5-23`, `0002_sync.sql:16-43`):** D1 holds `makers` (per-maker `seq` counter), `records` (`recipes`, `versions`, `batches` with monotonic `rev` and `seq`), `applied_ops` (idempotency log keyed by `maker_id, op_key`), and `kept_copies` (`clash`, `late-batch`, `late-child`, `cleared_at`). Written only by the Worker in `ensureSeeded` (`app/worker/seed.js:25-59`) and `applyChanges` (`app/worker/changes.js:584-606`) via optimistic D1 `db.batch` CAS guards and pure `decideChange` (`app/worker/merge.js:189-211`).
- **Stored records and notes (`app/src/store/db.js:3-103`):** IndexedDB `sprinkles` (v12) holds `recipes`, `versions`, `batches`, `kept`, `syncNotes`, and five reference tables (`library`, `machines`, `styles`, `scales`, `problems`). Written only through `app/src/store/repository.js` by UI saves/clears/imports, `applyFirstCopy` (`:1078-1114`), and sync (`applySent` `:1256`, `applyPulled` `:1353`, `retrySetAside` `:1396`, `applyHeld` `:1457`).
- **Sync base and device state (`app/src/store/db.js:87-92`, `app/src/store/repository.js:1059-1240`):** `syncMeta` (`tbl:id`) stores last-known central `base`, `rev`, `seq`, in-flight `sent`, and held `incoming`; `syncState` (`device`, `lease`) stores `cursor`, timestamps, `failed`, `signedOut`, `keptPulled`, and fallback lease. Written by `repository.js` during `applyFirstCopy`, sync methods, and local conflict rebasing in `saveBatch` (`:738-740`) and `saveRecipe` (`:798-802`). There is no outbox: waiting changes are recomputed by full-store deep comparison against `syncMeta.base` (`:1162-1226`).
- **Kept drafts (`app/src/store/db.js:67-69`, `app/src/ui/useKeptDraft.js:45-205`):** IndexedDB `drafts` (keyed by `versionId`, shared across `plan`, `record`, `amend`, `edit`, `create`) holds unsaved typing on this browser only. Written by `NotebookPlace.jsx:145` and `useKeptDraft` (250 ms debounce plus `pagehide`, `visibilitychange`, unmount, and DB `blocking` flushes); deleted on Save, Cancel, misfit restore (`:484`), or `applyFirstCopy` (`repository.js:1100`).
- **Page state (`app/src/ui/Shell.jsx:273`, `DeviceState.jsx:135-165`, `useRecipeData.js:46-131`):** Each tab mounts its own `repository` (`repository.js:1575`) and `createSync` snapshot (`app/src/central/sync.js:131-146`), while each route (`RecipeList.jsx:31-34`, `NotebookPlace.jsx:35-42`, `RecipePage.jsx:124`, `CreationPage.jsx:206`, `ThisDevicePage.jsx:97`) holds its own React state copy of records/drafts plus active form state (`useVersionPen.js`, `useBatchRecording.js`, `RecipeBand.jsx`).
- **Other windows and keeping copies in step:** Tabs coordinate through five partial channels — `BroadcastChannel('sprinkles-store')` (`app/src/main.jsx:52`, maker saves/clears only), `BroadcastChannel('sprinkles-sync')` (`sync.js:20, 538`, sync runs that wrote/sent/failed), Web Lock `sprinkles-sync` (`sync.js:19, 288`), shared locks `sprinkles-pen:<tbl>:<id>` plus tab life locks `sprinkles-tab:<id>` (`app/src/ui/openPens.js:10-12`), and exclusive locks `sprinkles-draft:<versionId>` (`openPens.js:114`). Separate browsers/devices stay in step only via event-driven HTTP pull–send–pull runs (`DeviceState.jsx:7-18`, `sync.js:403-450`).

---

## 2. Findings

### 1. Parent version with an offline child version is mutated on pull, losing the original parent with no kept copy
- **Severity:** HIGH (violates fixed fact *"A version that has a batch or a child version must not change"* and Requirements 1 and 5; saved parent record is overwritten without a kept copy and child diffs become silently wrong).
- **Evidence:** `app/src/store/repository.js:206-209`, `app/src/store/repository.js:291-306`, `app/src/domain/mergeApply.js:39-55`, `app/src/store/repository.js:1214-1221`, `app/src/domain/merge.js:150-169`, `app/src/domain/merge.js:195-198`, `app/src/domain/diff.js:109-150`.
- **Sequence:**
  1. Devices A and B both hold unchurned version `V1` (`rev = 1`).
  2. Offline on Device A, the maker opens `Next version` on `V1`, edits grams/steps, and clicks `Save as new version` (`app/src/ui/useVersionPen.js:200-229`), saving child `V2` (`parentVersionId: V1.id`).
  3. Online on Device B, the maker edits `V1` (`Save over` or `Edit` route) to `V1_edited` and syncs (`V1` reaches `rev = 2` on D1).
  4. Device A comes online and runs `sync`: `pullAll` (`app/src/central/sync.js:413`) runs before `waitingChanges`. Because `decidePulled` checks `waitingBatchOnVersion` (`mergeApply.js:52`) but never checks whether a local or waiting child version names `V1` as `parentVersionId`, `V1` is overwritten in place with `V1_edited`. Next, `V2` is sent without `madeFrom` (`repository.js:1215` only attaches `madeFrom` to `batches`) and `decideChange` (`merge.js:195-198`) applies `V2` without restoring `V1` or saving a kept copy.
  5. Both devices and D1 now hold mutated `V1_edited` with child `V2`; `V1@rev1` is gone (`kept` and `lookAt` are empty); and `Show changes` on `V2` (`diff.js:109-150`) diffs `V2` against `V1_edited`, inventing false changes.
- **Confirmation:** Confirmed by running a temporary Vitest test against `createSync`, `createRepository`, and `fakeCentral` (removed after run).

### 2. Deterministic content-hashed `opKeyOf` collides across devices in `applied_ops`, silently dropping a later offline save
- **Severity:** HIGH (violates Requirements 1 and 5: a later-arriving offline save is treated as a network retry of an earlier device's save, silently overwritten, and produces neither a kept copy nor a clash notice).
- **Evidence:** `app/src/central/sync.js:52-58`, `app/src/central/sync.js:421`, `app/src/central/sync.js:444`, `app/src/store/repository.js:1210-1223`, `app/src/store/repository.js:1312-1335`, `app/worker/migrations/0002_sync.sql:16-28`, `app/worker/changes.js:295-303`.
- **Sequence:**
  1. Devices A and B hold recipe `R1` at `rev = 1` (`"Coconut"`).
  2. Offline on Device A, the maker renames `R1` to `"Toasted Coconut"` (`baseRev = 1`).
  3. Online on Device B, the maker renames `R1` to `"Toasted Coconut"` (`baseRev = 1`) and syncs — logging `opKey = SHA256({ tbl, id, baseRev: 1, body: "Toasted Coconut" })` in `applied_ops` (`PRIMARY KEY (maker_id, op_key)`, `rev = 2, seq = 50, body = null`) — then renames `R1` again to `"Young Coconut"` and syncs (`rev = 3, seq = 51`).
  4. Device A reconnects and syncs: `pullAll` holds `"Young Coconut"` (`rev = 3`) in `syncMeta.incoming` behind Device A's waiting change; `opKeyOf` (`sync.js:52-58`) computes the exact same `opKey` as step 3 because `opKeyOf` includes no operation UUID or device ID (and `waitingChanges` at `repository.js:1213` discards `row.sent.opKey`).
  5. `worker/changes.js:295-303` matches `logged` in `applied_ops` and returns `{ outcome: 'applied', rev: 2, seq: 50 }` without touching D1; `applySent` (`repository.js:1334`) sets `base` to `"Toasted Coconut"` at `rev = 2` while keeping `incoming` (`rev = 3, seq = 51`); and `applyHeld` (`sync.js:444`) immediately overwrites Device A with `"Young Coconut"`, erasing `"Toasted Coconut"` with zero kept copies and zero notice. (On non-HTTPS LAN without `crypto.subtle`, `sync.js:55` also degrades `opKey` to 64-bit FNV-1a.)
- **Confirmation:** Confirmed by running a temporary Vitest test against `createSync` and `fakeCentral` (removed after run).

### 3. Local storage stores no maker identity and `applyFirstCopy` leaves `kept`, `syncNotes`, and drafts behind
- **Severity:** HIGH (violates multi-user isolation and sign-out requirement: *"never show or merge a kept copy into another person's sign-in"*).
- **Evidence:** `app/src/central/client.js:14-15`, `app/worker/api.js:44-48`, `app/worker/api.js:64-80`, `app/worker/changes.js:50-60`, `app/src/central/firstCopy.js:275-279`, `app/src/main.jsx:63`, `app/src/store/repository.js:1078-1104`, `app/src/domain/firstCopyDrafts.js:26-36`.
- **Sequence:**
  1. Neither `/api/state`, `/api/copy`, nor `/api/changes` returns `maker_id` or `email`, and `syncState` `'device'` (`firstCopy.js:278`) stores no identity.
  2. Maker A uses Sprinkles on a shared browser, saves private recipe `R_A` while offline or after Cloudflare Access expires (`"Sign in again"`), and leaves.
  3. Maker B signs in at Cloudflare Access on `/this-device?signin` (`app/src/ui/DeviceState.jsx:319`). `main.jsx:63` checks `(await repository.deviceSyncState()) != null` (`true`), mounts `DeviceStateProvider`, displays Maker A's entire local database to Maker B, and `runner.start('open')` (`DeviceState.jsx:203`) POSTs Maker A's waiting `R_A` straight into Maker B's central D1 account.
  4. Even if `applyFirstCopy` runs (`repository.js:1080-1102`), its transaction omits `kept`, `syncNotes`, and imported catalog tables (`library`, `scales`, `problems`), and `draftsKeptAtFirstCopy` (`firstCopyDrafts.js:32-34`) preserves every `'create'` draft plus any draft on shared seed version IDs.
- **Confirmation:** Confirmed cross-account waiting-change upload via a temporary Vitest test (removed after run) and verified `applyFirstCopy` / `draftsKeptAtFirstCopy` by reading the code.

### 4. `/notebook/new` (`CreationRoute`) skips `claimDraft`, letting two windows open one creation draft and destroy typed words
- **Severity:** HIGH (typed words in a live editor or kept creation draft are silently deleted or overwritten across two windows of one browser; violates Requirement 4).
- **Evidence:** `app/src/ui/CreationRoute.jsx:35-54`, `app/src/ui/useKeptDraft.js:403-415`, `app/src/ui/NotebookPlace.jsx:170`, `app/src/store/repository.js:986-1006`, `app/src/ui/CreationPage.jsx:645-655`, `app/src/ui/CreationPage.jsx:789-800`.
- **Sequence:**
  1. Maker opens `/notebook/new` in Window A and also opens `/notebook/new` (or clicks `Resume` on `/notebook`) in Window B. Unlike `EditRoute.jsx:95`, `CreationRoute.jsx` never calls `claimDraft(versionId)`, and `useKeptDraft.js:404` (`if (creating) land = await readNow(); else { ... claimDraft ... }`) bypasses `claimDraft` whenever `creating` is `true`. Both windows mount `CreationPage` on the same `versionId` with no warning.
  2. Maker types ingredients and steps in Window A; after the 250 ms debounce (`useKeptDraft.js:632`), IndexedDB holds Window A's draft and `pendingDraftRef.current` resets to `null` (`:90`).
  3. Maker switches to Window B and clicks `Cancel` (`CreationPage.jsx:649`, deleting the draft in IndexedDB) or types a single character (`repository.js:1004`, overwriting IndexedDB with Window B's stale state).
  4. Window A closes, reloads, or accepts an `Update` (`flushAllKeptDrafts` at `useKeptDraft.js:223` sees `pendingDraftRef.current === null` and returns `true`): `flushPendingDraft` (`:89`) writes nothing, losing all of Window A's typed work. (Conversely, if Window A clicks `Save` first, clicking `Save` in Window B hits `savedElsewhere` at `CreationPage.jsx:794-799` and silently discards everything typed in Window B.)
- **Confirmation:** Confirmed by running a temporary jsdom Vitest test with two mounted `CreationRoute` instances over shared `fake-indexeddb` (removed after run).

### 5. Central store accepts orphan recipes and unreferenced `citedBatchId`s that brick `runFirstCopy` on new browsers/devices
- **Severity:** HIGH (violates Requirement 6 *"One bad record does not stop the sync"* and Requirement 2: a single bad/split record in D1 stops every new browser or device on `"Couldn't finish"`).
- **Evidence:** `app/src/central/sync.js:27-32`, `app/src/central/sync.js:77-114`, `app/src/central/sync.js:420-431`, `app/worker/changes.js:241-249`, `app/worker/changes.js:291-294`, `app/worker/changes.js:357-369`, `app/src/domain/merge.js:139-146`, `app/src/domain/merge.js:260`, `app/src/store/transfer.js:878-908`, `app/src/central/firstCopy.js:79-95`, `app/src/central/firstCopy.js:243-265`.
- **Sequence:**
  1. **Orphan recipe path:** Device A saves new recipe `R1` with root version `V1` whose wire JSON exceeds `MAX_CHANGE_BYTES` (`1,000,000` in `sync.js:32`, while `MAX_BODY_BYTES` is `2,000,000` in `merge.js:55`). `sync.js:424` refuses `V1` locally (`tooBig`) and sends `[R1]` alone. In `worker/changes.js:362`, rule X8 (`if (versions.length === 0 || ...) continue;`) skips the check when `versions` is empty and inserts `R1` into D1 with zero versions.
  2. **Dangling `citedBatchId` path:** Offline on Device A, the maker records batch `B1`, creates child version `V2` citing `B1` (`citedBatchId: B1.id`) plus 9 other edits, and briefly reconnects so Send #1 (`cutSends` max 10, ordered by `sendOrder` at `merge.js:260` with new versions *before* batches) lands `V2` on D1 while Send #2 (`B1`) drops offline (or `V2` was imported via `transfer.js` with an absent `citedBatchId`, which neither `importStore` nor `worker/changes.js` checks).
  3. Unlike `applyPulled` (`repository.js:1353`), which sets a bad record aside in `syncNotes`, `runFirstCopy` (`firstCopy.js:80, 88, 251, 264`) runs `wholeCopyProblems` and `validateStoreFile` across the entire central copy and aborts with `{ end: 'stopped', kind: 'invalid' }`, blocking every new browser/device from joining.
- **Confirmation:** Confirmed both paths by running temporary Vitest tests in `workerd` D1 (`handleApi`) and `fakeCentral` + `runFirstCopy` (removed after run).

### 6. Using `Rename` while an `edit` draft is kept or open permanently bricks the `edit` draft
- **Severity:** HIGH (unsaved typed recipe edits in `Edit` become permanently unsaveable even in a single window; only `Cancel` works, discarding the work).
- **Evidence:** `app/src/ui/RecipePage.jsx:248`, `app/src/ui/RecipePage.jsx:529`, `app/src/ui/RecipeBand.jsx:23-63`, `app/src/ui/RecipeBand.jsx:145`, `app/src/store/repository.js:665-672`, `app/src/store/repository.js:782-807`, `app/src/ui/EditRoute.jsx:129-142`, `app/src/ui/CreationPage.jsx:736-740`.
- **Sequence:**
  1. Maker opens `/notebook/:r/:v/edit` on a first version, edits ingredients/steps/scales (saved after 250 ms as an `'edit'` draft carrying `baseFingerprint` of `draftFromVersion(version, recipe, ...)`), and returns to `/notebook/:r/:v`.
  2. `RecipePage.jsx:529` renders `RecipeBand` without `editState`, leaving `Rename` active right beside `Resume editing`, and `repository.saveRecipe` (`:782-807`) does not check for a kept `'edit'` draft. Maker clicks `Rename`, updates the recipe description, and saves.
  3. Maker clicks `Resume editing`: `EditRoute.jsx:129-140` recomputes `seedFingerprint` (which includes `recipe.name` and `recipe.description`), sees `keptEdit.baseFingerprint !== seedFingerprint`, and mounts `CreationPage` with `closedReason = 'changed'` (`"This version changed in another tab. Cancel, then open it again."`).
  4. `CreationPage.jsx:736` refuses `Save` unconditionally, `CreationPage` has no `Save as new version` fallback (likewise if another device recorded a batch while `Edit` was kept, `:151-152`), `exportAll` (`repository.js:938`) omits drafts, and `Cancel` deletes the draft.
- **Confirmation:** Confirmed by running a temporary Vitest test against `createRepository`, `draftFromVersion`, `fingerprint`, and `saveFirstVersionOver` (removed after run).

### 7. Saving in one window and closing it within 1 s (or hitting `BUSY` against a quiet sync) strands waiting changes in other open windows
- **Severity:** MEDIUM (violates Requirement 2 when working across multiple windows of one browser).
- **Evidence:** `app/src/ui/DeviceState.jsx:50`, `app/src/ui/DeviceState.jsx:72-78`, `app/src/ui/DeviceState.jsx:231-237`, `app/src/central/sync.js:537-543`.
- **Sequence:**
  1. Windows 1 and 2 are open and online (`Up to date`).
  2. In Window 2, the maker saves a batch or recipe rename (`DEBOUNCE_MS = 1000` armed in Window 2; `{ type: 'saved' }` posted on `sprinkles-store`) and closes Window 2 within 1 s.
  3. Window 1 updates its bar to `"1 change waiting"` via `recountOnChange`, skips scheduling because `DeviceState.jsx:232` has `if (event?.otherTab === true) return;`, and sends zero requests until another event happens in Window 1. (Similarly, if Window 2 stays open, hits `BUSY` while Window 1 holds `sprinkles-sync` for a clear-only send or repeat-failed check, `sync.js:537` posts no `ran` message and Window 2's `subscribeRan` at `DeviceState.jsx:235` never retries.)
- **Confirmation:** Confirmed by running a temporary jsdom Vitest test verifying `1 change waiting` and `0` POSTs past 1.2 s in Window 1 (removed after run).

### 8. Home, Notebook, Ingredients, Search, and Print routes stay stale across windows — even after that window sends the change and reads `"Up to date"`
- **Severity:** MEDIUM (a window shows `"Up to date"` in its bar while displaying stale recipe names, counts, and draft indicators on screen).
- **Evidence:** `app/src/ui/Shell.jsx:398-406`, `app/src/ui/Shell.jsx:734`, `app/src/ui/Shell.jsx:948`, `app/src/ui/RecipeList.jsx:29-55`, `app/src/ui/NotebookPlace.jsx:30, 58-84`, `app/src/central/sync.js:383-401`, `app/src/central/sync.js:521-528`, `app/src/store/repository.js:986-1052`.
- **Sequence:**
  1. Window 1 stands on Home (`/`) or Notebook (`/notebook`).
  2. Window 2 renames `"Coconut"` to `"Malibu Coconut"` (or saves a new recipe/version/batch, or runs Import) and closes within 1 s (or the device is offline). `Shell.jsx` does not subscribe to `repository.subscribeStoreChange`, so `storeRevision` stays `0` and Window 1 keeps showing `"Coconut"`.
  3. Maker returns to Window 1 (`visibilitychange`), which sends `"Malibu Coconut"` to D1 and gets `outcome: 'applied'`. Because `applySent` (`repository.js:1334`) only updates `syncMeta`, `acc.wrote` in `sync.js:521` is `false` (`state.applied.revision` does not rise in the sending tab, and `BroadcastChannel` does not echo `ran` to its sender). Window 1's bar reads `"Up to date"` while Home right below it still says `"Coconut"`. (`saveDraft`/`deleteDraft` also never notify other tabs.)
- **Confirmation:** Confirmed by running a temporary jsdom Vitest test reproducing steps 1–3 end-to-end (removed after run).

### 9. Sync state words disagree between the bar and `/this-device`, across tabs on `Clear`/`signedOut`, and after a post-send network drop
- **Severity:** MEDIUM (violates Requirement 3: sync state is shown in contradictory or false words).
- **Evidence:** `app/src/ui/Shell.jsx:23`, `app/src/ui/Shell.jsx:348`, `app/src/ui/ThisDevicePage.jsx:122`, `app/src/central/sync.js:233`, `app/src/central/sync.js:324-340`, `app/src/central/sync.js:438-443`, `app/src/central/sync.js:457-463`, `app/src/central/sync.js:496-501`, `app/src/central/sync.js:537-543`, `app/src/domain/syncState.js:209`, `app/src/store/repository.js:1365-1370`, `app/src/ui/DeviceState.jsx:94, 107, 236`.
- **Sequence:**
  1. **Bar vs page mismatch:** On `/this-device` while `"Up to date"`, Wi-Fi drops (`offline` event). `Shell.jsx:348` passes `offline: sync.offline || !online` (`"Offline"`), while `ThisDevicePage.jsx:122` passes `offline: sync.offline` (`false`), so the bar says `"Offline"` while `/this-device` right underneath says `"Up to date"` (or `"Sign in again"` with an active button).
  2. **False unsent notice:** Maker saves 1 change and presses `Send now`. `sendOne` (`sync.js:439`) succeeds (`waiting` becomes `0`), then the post-send `pullAll` (`:443`) drops offline: `lastSentAt` stays unset and `lastResult` becomes `{ kind: 'offline' }`, printing `"No connection. Changes stay on this device."` after all changes were already sent.
  3. **Cross-tab `Clear` and `signedOut` drift:** Pulling `clearedAt` on an existing `kept` row (`repository.js:1366-1369`) skips `out.kept.push`, so `acc.wrote` is `false` and `sync.js:537` posts no `ran` message, leaving Tab 2 stuck on `"1 thing to look at"`; `DeviceState.jsx:94, 107, 236` checks `waiting > 0` without `pendingClears()`, stranding offline/busy clears; and `sync.js:233, 537` never syncs `signedOut` across open tabs.
- **Confirmation:** Confirmed sequences 1, 2, and pulled-`clearedAt` tab drift via temporary Vitest tests (removed after run); read code for `pendingClears` and `signedOut`.

### 10. Closed-window watch misses dual-open `Rename` forms, stranding `"1 change not shown"` after both windows close their forms
- **Severity:** MEDIUM (real multi-window fault leaving a pulled change held behind nothing).
- **Evidence:** `app/src/ui/RecipeBand.jsx:57-63`, `app/src/router.jsx:109-115`, `app/src/ui/DeviceState.jsx:263-296`, `app/src/central/sync.js:611-629`.
- **Sequence:**
  1. Windows 1 and 2 both click `Rename` on Recipe `R1` (`Rename` uses shared lock `sprinkles-pen:recipes:R1` with no exclusive `claimDraft`).
  2. Another device renames `R1` and Window 1 pulls it: `sync.held` lists `recipes:R1`. In Window 1, `DeviceState.jsx:283-284` sees `mine.has('recipes:R1')` is `true`, so `foreign` is `false` and `whenAnotherTabCloses` is not started.
  3. Maker cancels `Rename` in Window 1: `DeviceState.jsx:269` runs `engine.applyHeld()`, which still sees Window 2's shared lock, so `sync.held` does not change; because the effect at `:296` depends only on `[engine, heldNames]` and not `subscribeOpenPens`, Window 1 still starts no watch.
  4. Maker closes Window 2: no pen or draft remains anywhere, yet Window 1 stays stuck on `"1 change not shown"` until another sync run.
- **Confirmation:** Read `DeviceState.jsx:263-296`, `openPens.js:63-109, 168-206`, `sync.js:611-629`, and `router.jsx:109-115`.

### 11. `Import` bypasses other windows' open pens, kept pen drafts, and locked-version immutability
- **Severity:** MEDIUM (violates fixed fact on immutable locked versions and Requirement 4).
- **Evidence:** `app/src/ui/Shell.jsx:641-665`, `app/src/ui/Shell.jsx:697-709`, `app/src/store/transfer.js:862-968`, `app/src/store/repository.js:892-935`, `app/src/ui/useKeptDraft.js:479-500`, `app/src/domain/merge.js:57-58, 134, 140`.
- **Sequence:**
  1. Window 2 has an open `plan` pen on `V1` (or `V1` has a kept `plan`/`record`/`amend` draft, or `V1` already has a recorded batch `B1`).
  2. In Window 1 on `/`, the maker imports a valid JSON file carrying an altered `V1`. `Shell.jsx` checks only Window 1's `importGuardRef` plus `create` and `edit` drafts, letting the import run.
  3. `importAll` (`repository.js:922`) overwrites locked `V1` in place without running `putVersionChecked`; opening `V1` silently deletes any kept `plan` draft whose rows no longer match (`useKeptDraft.js:484`); and if `VERSION_FIXED` (`createdAt`, `parentVersionLabel`) differed from `syncMeta.base`, the Worker refuses `V1` with `reason: 'fixed'` (`merge.js:140`), leaving Device 1 permanently diverged from D1.
- **Confirmation:** Read `Shell.jsx:641-715`, `transfer.js:862-968`, `repository.js:892-935`, and `merge.js:134-146`.

---

## 3. Is the shape the cause?

**Yes on the client; no on the Worker.** Two distinct bug classes are mixed together here:

1. **Ordinary domain/protocol bugs that could happen in any custom sync design (Findings 1, 2, 3, 5, and the `importAll` validator gap in Finding 11):**
   - Omitting `madeFrom` / parent-lock checks on offline child versions (`Finding 1`), hashing content instead of generating a UUID for `opKey` (`Finding 2`), omitting `makerId` before multi-user sign-out (`Finding 3`), and mismatched validation between `POST /api/changes`, `sendOrder`, and `runFirstCopy` (`Finding 5`) are localized logic omissions. The central D1 architecture itself — one per-maker `seq` cursor across `records` and `kept_copies`, pure `decideChange`/`mergeBatch`, and single-batch D1 CAS guards (`app/worker/changes.js:390-519`) — is small, clear, and sound.

2. **Structural faults produced directly by the client's shape (Findings 4, 6, 7, 8, 9, 10, and the whack-a-mole pattern of recent fixes):**
   - **Holding server records outside the database (`syncMeta.incoming`) to protect UI forms:** Requirement 4 says an arriving change must never destroy an open form or kept draft. Instead of isolating open forms on their own opening snapshot while letting IndexedDB always apply server truth, the design blocks IndexedDB writes whenever *any* window holds a pen, Rename form, or kept draft (`repository.js:137-144, 339-347`). That couples database state to ephemeral UI mounts across windows, requiring Web Lock queries (`openPens.js:92-109`), tab-death lock watchers (`whenAnotherTabCloses` `:168-206`, `Finding 10`), `heldBehindDrafts` + `heldSeq` (`sync.js:156`), `leftHoldRef` (`useSyncNotice.js:60`), and `rev - 1` base-rewinding in `saveRecipe` (`repository.js:799`).
   - **Per-tab sync engines + split notification channels:** Every tab runs its own `createRepository` and `createSync` and stitches state back together across two `BroadcastChannel`s (`sprinkles-store` and `sprinkles-sync`), each firing on hand-picked subsets of transitions. Every unenumerated transition (closing a tab inside the 1 s debounce in `Finding 7`, sending a save from another tab in `Finding 8`, pulling `clearedAt` or `signedOut` in `Finding 9`) leaves tabs out of step.
   - **One overloaded `drafts` key (`versionId`) across five editor kinds:** Sharing `versionId` across `plan`, `record`, `amend`, `edit`, and `create` required `draftFamily` guards, cross-route redirects, phone-width `holdShut`/`planGuard` flags, and ad-hoc route locks that missed `CreationRoute` (`Finding 4`) and `Rename` (`Finding 6`).

**Unnecessary copies of state:**
- **Per-tab `sync` snapshot fields (`app/src/central/sync.js:131-146`):** `waiting`, `lookAt`, `held`, `failed`, `signedOut`, `lastSentAt`, and `lastCheckedAt` duplicate IndexedDB + `navigator.onLine` in every tab (`Shell.jsx:348` vs `ThisDevicePage.jsx:122`).
- **`syncMeta.incoming` guard holds, `sync.held`, and `openPens` shared/life locks (`repository.js:339-347, 1415-1478`, `openPens.js:10-109, 145-206`, `DeviceState.jsx:263-296`):** Duplicate held copies of server records that exist only because open forms read live store tables instead of their own opening `baseRecord`.
- **Diff-derived waiting state + `syncMeta.pulled` + `rev - 1` rebasing (`repository.js:331, 799, 1162-1226`):** Recomputes queued operations by scanning all records against `syncMeta.base` instead of storing an explicit `outbox` of mutations.
- **Five overlapping invalidation counters/refs:** `repository` `revision` (`repository.js:461`), `sprinkles-store` messages (`:542`), `sync.applied.revision` (`sync.js:523`), `Shell` `storeRevision` (`Shell.jsx:273`), and `useSyncNotice` `pageRevision`/`staleRef`/`ownStaleRef`/`leftHoldRef` (`useSyncNotice.js:41, 55-65`).
- **Per-route record/draft shadow state:** `RecipeList.jsx:31-34`, `NotebookPlace.jsx:35-42`, `Shell.jsx:293-299` (`creationStateRef`, `editNameRef`), `ThisDevicePage.jsx:97`, `RecipePage` manual setters (`setBatches`, `setVersions`, `setVersion`, `setRecipe`, `setDrafts` in `useRecipeData.js:130`), and triple `joined` state (`main.jsx:55`, `FirstCopyPanel.jsx:99`, `syncState` `'device'`).

---

## 4. The simplest design that meets the requirements for this user

### Recommended design: Per-maker single local source of truth + explicit outbox + form-snapshot isolation (keeping the D1 Worker)

1. **Per-maker IndexedDB isolation (`sprinkles:<makerId>`):** `/api/state`, `/api/copy`, and `/api/changes` return `{ makerId, email }`. A tiny `localStorage` key (`sprinkles:session`) holds `{ activeMakerId, email }` for boot/offline routing, and `repository` opens `sprinkles:<makerId>` (behind `repository`'s existing module singleton via an internal DB handle set in `main.jsx` before React mounts, so callers keep importing `repository` unchanged). Sign-out with *"keep copy"* clears `sprinkles:session` while leaving `sprinkles:<makerId>` intact; sign-out with *"remove copy"* deletes `sprinkles:<makerId>`; signing in as Maker B opens `sprinkles:<makerB>` and can never see or upload Maker A's data.
2. **One reactive device store + explicit `outbox`:** Every maker mutation writes the updated record into `recipes`/`versions`/`batches` and appends/updates an `outbox` row `{ opKey: crypto.randomUUID(), tbl, id, baseRev, base, body, madeFrom }` in the **same IndexedDB transaction**, then emits `{ tables, recipeIds }` on one `BroadcastChannel('sprinkles-db:<makerId>')`. A shared reactive store cache (`useStoreQuery`) invalidates on local writes and channel messages, feeding all list, search, print, `/this-device`, and recipe pages (plus `navigator.onLine` in one place). One live tab holds an exclusive leader Web Lock `sprinkles-sync:<makerId>` (or any tab wakes on `db-changed`/`online`/`visibilitychange` whenever `outbox` or `pendingClears` is non-empty); if a tab saves and closes immediately, the surviving tab's lock/channel observer sends the `outbox` 1 s later.
3. **Form-local snapshot isolation (no IndexedDB guard-holding):** Pulled records apply straight to `recipes`/`versions`/`batches` in IndexedDB unless the record (or its child version/batch in `outbox`) has an unsent `outbox` entry. Open forms (`plan`, `record`, `amend`, `edit`, `create`, `Rename`) hold `{ baseRecord, baseRev, draft }` in React state and persist `{ baseRecord, baseRev, payload }` in `drafts` (keyed by `${kind}:${targetId}`, guarded uniformly by `claimDraft` across all editors including `CreationRoute` and `Rename`). Arriving changes update reading views immediately without touching the open form's fields or kept draft (`useSyncNotice` announces `"Changed on another device. What you typed is kept."`). On Save, `amend` merges by part against `baseRecord`, `Rename` submits against `baseRev` (clashing cleanly on D1), and both `plan` and `Edit` offer `Save as new version` if the version gained a batch or child meanwhile.
4. **Worker/protocol fixes:** Attach `madeFrom` to new child versions so D1 preserves parent versions (`Finding 1`); fix Worker `X8` (`versions.length === 0`) and order cited batches before citing versions in `sendOrder`, while making `runFirstCopy` set aside invalid non-seed records like `applyPulled` (`Finding 5`).

- **What it deletes:** `syncMeta.incoming` guard-holding (`heldBehindDrafts`, `applyHeld`, `sync.held`, `heldSeq`), `openPens.js`'s `sprinkles-pen:*` and `sprinkles-tab:*` locks + `whenAnotherTabCloses`, `saveRecipe`'s `rev - 1`/`pulled` hack, `waiting.js` full-store diffing, the second `BroadcastChannel`, `Shell`'s `creationStateRef`/`editNameRef`, and manual `setBatches`/`setVersions`/`setRecipe`/`setDrafts` mutations.
- **What it adds:** `outbox` object store (~80 LOC), `useStoreQuery` reactive store cache (~100 LOC), per-maker DB switcher in `db.js`/`main.jsx` (~60 LOC), `makerId`/`email` in Worker responses (~15 LOC), and `"Save as new version"` fallback in `CreationPage` edit mode (~40 LOC).
- **What it makes worse:** Drops the `"N changes not shown"` / `"Not shown yet"` bar and `/this-device` state (since pulled changes are no longer hidden behind kept drafts; instead, the store shows current data and a kept draft merges/clashes or forks when resumed and saved). Requires a one-time local DB migration.
- **Migration path:** On first load with the new build, if legacy `sprinkles` DB exists and `sprinkles:<makerId>` does not, copy its stores into `sprinkles:<makerId>`, synthesize `outbox` rows once from `waitingChanges()` for any currently unsent records, apply any pending `syncMeta.incoming` rows that have no waiting conflict, and delete legacy `sprinkles` after commit. D1 needs zero schema migration (`0001` and `0002` already have `maker_id` and `op_key`).
- **Rough size in files:** ~14–16 files modified, 2 small files added (`store/liveStore.js`, `store/outbox.js`), 2 deleted (`domain/waiting.js` and most of `ui/openPens.js`); net reduction of ~400–600 lines.

---

### Comparison with alternatives

#### Alternative 1: Keep today's design and finish it (patch in place)
Keep diff-based `waitingChanges`, `syncMeta.incoming` guard-holding, `openPens` + `whenAnotherTabCloses`, two `BroadcastChannel`s, and per-route state; patch Findings 1–11 directly and add a `makerId` field on `syncState` `'device'` (archiving or blocking sign-in on mismatch).
- **What it deletes:** Nothing (0 files).
- **What it adds:** `opKey` persistence in `syncMeta`, `waitingChildOnVersion` + child `madeFrom`, `claimDraft` in `CreationRoute` and `RecipeBand`, `subscribeOpenPens` inside `DeviceState`'s closed-window watch, `subscribeStoreChange` in `Shell`, cross-tab `pendingClears`/`signedOut` propagation, unsent-change adoption on tab close, and multi-account archive/swap logic for sign-out's *"keep copy"* requirement.
- **What it makes worse:** Leaves all ~15 implicit state machines, 4 Web Lock namespaces, 2 `BroadcastChannel`s, and `syncMeta.incoming` intact; *sign-out with "keep copy"* inside a single `sprinkles` IndexedDB becomes especially error-prone because Maker A's kept copy must be stashed aside and swapped out when Maker B signs in, risking data loss or cross-account leakage on every new store added later.
- **Migration path:** Bump `DB_VERSION` to 13 in `db.js` (or backfill `makerId` into `syncState` `'device'` on the first authenticated `/api/state` or `/api/changes` response); zero D1 migration.
- **Rough size in files:** ~18–22 existing files patched, ~2–3 new files for sign-out/archive (~400–500 lines added, 0 deleted).

#### Alternative 2: Adopt an existing sync library or service
*(Note: details below about external libraries' licensing, APIs, bundle sizes, and Cloudflare D1 integration are recalled from memory and **unverified**.)*
Options include hosted sync services (PowerSync, Dexie Cloud, Zero/Triplit, ElectricSQL, Supabase) or local CRDT/replication libraries (Replicache, RxDB, Automerge, Yjs, PouchDB).
- **Why they fit poorly here:** Hosted third-party sync services violate `POLICY-02` (`app/src/central/client.js:1-5`, enforced by `tests/hosting-repo.test.js`: requests may go only to same-origin `/api/`). CRDT libraries (Automerge, Yjs — unverified bundle/API details) merge peer state automatically without a central arbiter, directly violating Requirement 5 (*"The central store decides the order... For the same part, the last save to reach the store wins, the other copy is kept, and the maker is told"*) and the domain rule that a version locked by a batch or child rejects late edits into `kept_copies` (`CLASH-03`). Client-server replicators like Replicache or RxDB (unverified licensing/bundle details in 2026: Replicache historically required commercial licensing/poke plumbing and shifted toward Zero; RxDB adds significant runtime/schema overhead) still require writing custom server push/pull mutators on D1 for `mergeBatch`, D-11 version restore, and `kept_copies` — meaning you still maintain `domain/merge.js` and `worker/changes.js` while wrapping them in a foreign abstraction.
- **What it deletes:** `src/central/sync.js`, `domain/waiting.js`, parts of `repository.js` sync plumbing (~3–4 files).
- **What it adds:** Third-party runtime dependency (`package.json`), custom D1 adapter/mutator endpoints in `app/worker/`, schema adapters for 8 tables + `kept_copies`, and policy updates (`POLICY-01`/`POLICY-02`).
- **What it makes worse:** Larger bundle, external dependency risk, mismatch with `kept_copies`/CLASH-02/CLASH-03 domain rules, and still does **not** solve Sprinkles' local draft-sharing (`CreationRoute`, `Edit` vs `Rename`) bugs, since drafts are device-local and unsynced.
- **Migration path:** Full local IndexedDB rebuild from `/api/copy` plus custom Worker endpoints alongside `/api/changes` until older cached builds update (`STORE-04`).
- **Rough size in files:** ~25–35 files touched/rewritten across `app/src/` and `app/worker/`.

#### Alternative 3: Add a push channel (Durable Object WebSocket) + SharedWorker, or narrow requirements
- **Push channel consideration:** Adding a Cloudflare Durable Object per maker to push `{ seq }` pokes over WebSocket (plus a browser `SharedWorker` owning one WebSocket + one sync engine per browser) would make changes appear live across open browsers on the Mac (Safari <-> Chrome) without waiting for `visibilitychange`, and `SharedWorker` would centralize multi-tab sync on desktop. **However:** *(unverified from memory)* iOS/iPadOS Safari `SharedWorker` support has historically had lifecycle/PWA quirks and WebSockets drop aggressively when backgrounded on iPadOS; Durable Objects also complicate Cloudflare's free-tier ceiling (`STORE-05`) and Cloudflare Access cookie renewal on long-lived upgrades, whileRequirement 2 explicitly asks only that a change show *"the next time that device syncs"* (no live push required).
- **Dropping or narrowing a requirement:**
  1. *Worth narrowing:* Narrow the *implementation-invented* `"N changes not shown"` / `"Not shown yet"` hold UI (`domain/syncState.js:12-14`) — which is **not** one of the 7 standing requirements — so Requirement 4 is met by isolating open forms/drafts on their `baseRecord` while letting IndexedDB apply pulled changes immediately.
  2. *Not worth narrowing:* Blocking second windows of the same browser (`"Sprinkles is open in another window"`) would eliminate multi-window bugs in ~40 lines, but needlessly hurts the maker's real workflow on Mac/iPad (reading one recipe sheet in Window 1 while editing another in Window 2) when `claimDraft` per active form + one reactive store already solves it cleanly.
- **What Push + SharedWorker deletes:** Per-tab `createSync` instances, `BroadcastChannel('sprinkles-sync')`, `sprinkles-sync` Web Lock.
- **What it adds:** Durable Object class + `wrangler.jsonc` binding/migrations, WebSocket client with exponential backoff/Access re-auth, `SharedWorker` script + message RPC proxy + fallback for environments without `SharedWorker`.
- **What it makes worse:** Operational/billing complexity on Cloudflare (`STORE-05`), dual codepaths if `SharedWorker` needs a fallback on iOS/tests, and WebSocket auth edge cases.
- **Migration path:** Additive Worker deploy (`wrangler.jsonc` Durable Object migration); zero stored-data migration.
- **Rough size in files:** ~12–18 files added/modified across `app/worker/`, `app/wrangler.jsonc`, and `app/src/central/`.

---

## 5. Repair or replace

**Recommendation:** **Keep and repair the D1 Worker and domain merge protocol; incrementally replace the client's cross-tab notification and guard-hold plumbing** (moving to per-maker IndexedDB, a single cross-tab reactive store signal, and form-local snapshot isolation).

Each step below leaves the app shippable and all existing behavior intact:

### Do BEFORE building sign-out (Steps 1–4)
1. **Add maker identity to API responses and isolate IndexedDB per maker (`Finding 3`):**
   - Have `/api/state`, `/api/copy`, and `/api/changes` include `makerId` and `email` from the verified Access token (`app/worker/api.js:134`).
   - Persist `{ activeMakerId, email }` locally and back `repository` with per-maker DB `sprinkles:<makerId>` (migrating existing `sprinkles` data to `sprinkles:<makerId>` on the first authenticated response). Also clear `kept` and `syncNotes` and drop foreign drafts in `applyFirstCopy` (`app/src/store/repository.js:1080-1102`).
   - *Why before sign-out:* Sign-out directly needs `email` for display (`sign-out.html`) and needs airtight per-maker DB separation so *"keep copy"* vs *"remove copy"* cannot leak or merge data into another person's sign-in.
2. **Fix the three data-integrity / `firstCopy`-bricking protocol bugs (`Findings 1, 2, 5`):**
   - Mint a random `crypto.randomUUID()` `opKey` when a change first becomes waiting (persisted in `syncMeta` until `outbox` lands in Step 7) instead of content-hashing `opKeyOf` (`app/src/central/sync.js:52-58`).
   - Hold pulled parent edits when a waiting or stored child version references that parent (`app/src/domain/mergeApply.js:39-55`) and send `madeFrom` on new child versions so `decideChange` (`app/src/domain/merge.js:195-198`) preserves the parent version just as it does for batches.
   - Fix Worker `X8` (`app/worker/changes.js:362`) to refuse versionless new recipes (`versions.length === 0 && !view.recipesWithVersions.has(change.id)`), order cited batches before citing versions in `sendOrder` (`app/src/domain/merge.js:260`), and let `runFirstCopy` (`app/src/central/firstCopy.js:243-265`) set aside individual invalid non-seed records into `syncNotes` rather than bricking the whole device copy.
3. **Close the two immediate editor draft-loss holes and `Import` guard gaps (`Findings 4, 6, 11`):**
   - Call `claimDraft(record.versionId)` in `CreationRoute.jsx` (and `claimDraft` for `Rename` in `RecipeBand.jsx`), disable `Rename` while an `'edit'` draft is kept or open (`RecipePage.jsx:529`, `repository.js:782`), and check `devicePenVersionIds()`, kept pen drafts, and locked-version immutability in `Shell.jsx:641` / `repository.js:892`.
4. **Unify cross-tab store notifications, unsent-work scheduling, and status words (`Findings 7, 8, 9`):**
   - Emit one cross-tab `BroadcastChannel` message from `repository` on *every* committed write (`recipes`, `versions`, `batches`, `drafts`, `kept`, `syncNotes`, `syncState`).
   - Subscribe `Shell.jsx` (`storeRevision`) to `repository.subscribeStoreChange` so Home, Notebook, Ingredients, Search, and Print update immediately on any window's local or synced write.
   - Let any visible open tab schedule/retry sync whenever `waitingCount() + pendingClears().length > 0` (including when another tab saved and closed, or after a `busy` end), share `online` (`navigator.onLine`) between `Shell` and `ThisDevicePage`, and preserve `sentCount`/`lastSentAt` when a post-send pull drops offline.
   - *Why before sign-out:* Sign-out's warning (*"warn about changes that have not been sent"*) relies on accurate waiting/unsent counts across all open windows.

### Build sign-out here (Step 5)
5. **Implement Sign-out on `/this-device`:** Flush open drafts across tabs (`flushAllKeptDrafts`), warn if `waitingCount() + pendingClears().length > 0` (or unsaved open forms exist in another tab), clear `activeMakerId` (keeping `sprinkles:<makerId>`) or delete `sprinkles:<makerId>` per the maker's choice, notify sibling tabs via `BroadcastChannel` to return to signed-out state, and navigate to Access logout.

### Can wait until after sign-out (Steps 6–7)
6. **Replace IndexedDB guard-holding (`syncMeta.incoming`) with form-local `baseRecord` snapshots (`Finding 10`):**
   - Store `{ baseRecord, baseRev }` on open forms and inside kept `drafts` rows (keyed by `${kind}:${targetId}` rather than overloaded `versionId`), add `"Save as new version"` fallback to `CreationPage` (`mode === 'edit'`), let pulled records apply directly to IndexedDB, and delete `syncMeta.incoming` guard-holding, `heldBehindDrafts`, `applyHeld`, `whenAnotherTabCloses`, and `saveRecipe`'s `rev - 1` hack.
7. **Replace diff-based `waitingChanges` with an explicit transactional `outbox` and shared `useStoreQuery` hook:**
   - Write `outbox` entries atomically inside each repository save/clear/import transaction, delete `domain/waiting.js` full-table diffing and `syncMeta.sent`/`pulled`, and replace per-page `useEffect` fetch boilerplate with `useStoreQuery`.

---

## 6. The strongest argument against your own recommendation

The strongest case for **Alternative 1 (patching today's design in place and stopping after Step 5, skipping Steps 6–7 and per-maker DB names)** rests on three facts about this codebase and its user:

1. **Plain JavaScript + working chaos-tested invariants:** Sprinkles has no TypeScript compiler to catch shape mismatches during a refactor, while its existing `repository.js` and `sync.js` already pass extensive unit, `chaos.js` (lost replies, duplicate deliveries, out-of-order sends), and Playwright multi-engine suites. Replacing `syncMeta` diffing with an `outbox` and removing `syncMeta.incoming` guard-holding rewrites persistence invariants that already work for single-window offline kitchen use, trading known edge-case bugs for the risk of fresh data-migration bugs.
2. **Product UX churn on already-approved boards:** Removing `syncMeta.incoming` guard-holding (Step 6) retires the `"N changes not shown"` bar state and `"Not shown yet"` section on `/this-device` (`app/src/domain/syncState.js:12-14`, `app/src/ui/ThisDevicePage.jsx:331-341`), which the maker already reviewed and approved in sketch 021 (`change-held-behind-draft.html`), replacing it with a different UX (showing updated records immediately and handling conflicts/forks inside the form).
3. **Scale of one maker:** With a single maker today and a few dozen recipes/versions/batches, scanning IndexedDB stores in `waitingChanges()` takes under 2 ms. If Steps 1–4 fix the concrete data-loss and cross-tab event bugs (~200–300 lines of targeted fixes, keeping one `sprinkles` DB with a `makerId` guard in `syncState` until a second email is actually invited per `REQUIREMENTS.md:83`), the remaining complexity in `openPens.js` and `syncMeta.incoming` is a paid sunk cost rather than an active bottleneck to shipping milestone v2.1.

*(Why I still recommend Steps 1–4 now and Steps 6–7 next: per-maker DB isolation makes sign-out's "keep copy" vastly safer than multi-tenant archiving inside one DB, and history over the past week shows that leaving `syncMeta.incoming` + `openPens` + overloaded `versionId` drafts in place keeps generating new multi-window interactions every time a feature like sign-out or record deletion is added.)*

---

## 7. What you did not check

- **Real devices, browsers, and assistive tech:** Did not run real Safari/WebKit or Chrome on macOS, iPadOS, or iPhone hardware, touch gestures, iPad Magic Keyboard focus behavior, VoiceOver announcements, or real Service Worker precache installs and physical airplane-mode transitions (all dynamic checks ran in Node, `jsdom`, and `workerd` via Vitest).
- **Live Cloudflare Access and production D1:** Did not inspect the deployed Cloudflare Access application configuration (cookie lifetimes, `/cdn-cgi/access/logout` behavior, redirect headers), `scripts/deploy.mjs`, or real D1 CPU/row-read counts against Cloudflare free-tier limits (`STORE-05`).
- **Non-sync subsystems:** Did not audit CSS/visual layout (`app/src/styles/`), print pagination measurement (`PrintSheetPages.jsx`, `PrintLogPages.jsx`), ice-cream formulation math (`domain/composition.js`, `domain/figures.js`, `domain/axes.js`), or seed recipe culinary values (`app/src/data/`).
- **Full repository test run:** Ran `src/central/sync.test.js` (71 tests) and targeted temporary Vitest probes across `node`, `jsdom`, and `workerd` (removed after running), rather than the full Vitest and Playwright suites.
