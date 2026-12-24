These four facts change my recommendation in two places: I **reverse** my earlier rejection of a single-active-window-per-browser rule (Question 6), and I **lower** the real-world urgency of cross-tab and rename-collision bugs relative to kitchen connectivity and new-browser testing bugs (Question 7).

### 1. Patterns from other systems

*(Details of external products below are recalled from memory and unverified.)*

1. **Electronic laboratory notebooks & accounting ledgers (Benchling, double-entry ledgers — unverified):**
   - *Borrow:* **Immutable committed versions.** Once a formula version is saved, it is a historical record referenced by printed sheet codes and batches and never mutates in place; fixes create a new version.
   - *Avoid:* **Strict append-only reversal rows for batch typos** — fixing a mistyped draw temperature should overwrite the batch's churn part, not append an audit correction entry.
2. **Offline field-survey apps (ODK, KoboToolbox — unverified):**
   - *Borrow:* **Append-optimized offline capture.** New observations (batches, tastings) mint client UUIDs and sync idempotently without conflict machinery.
   - *Avoid:* **Locking records on first submission**, because a batch has two phases days apart (churning, then tasting after hardening) plus recent-batch corrections.
3. **Mail clients (Apple Mail, Fastmail — unverified):**
   - *Borrow:* **Drafts decoupled from inbox delivery.** Arriving records land in storage immediately while open compose forms hold their own snapshot in a separate drafts table.
   - *Avoid:* **Syncing half-typed drafts across devices**, which creates constant overwrite races for little gain.
4. **Single-tab web apps & offline issue trackers (WhatsApp Web, Linear — unverified):**
   - *Borrow:* **Single active window per browser with a one-click `"Use here"` hand-over**, paired with an **explicit coalescing mutation outbox**.
   - *Avoid:* **Client-side relational graph rebasing**, when the server already arbitrates order (`app/worker/changes.js:584-606`).
5. **Version control (Git — unverified):**
   - *Borrow:* **Explicit ancestor pointers (`parentVersionId` + `parentRev`)** on every fork or batch so parent history cannot shift silently underneath a child (`Finding 1`).
   - *Avoid:* **Interactive three-way merge prompts** (and CRDTs like Automerge/Yjs — unverified — which silently blend two formulas into an unchurnable hybrid instead of keeping one whole record and saving the other copy).

---

### 2. Constraints that simplify (best five in order)

1. **One active window per browser, with `"Use here"` hand-over.**
   - *Deletes:* `BroadcastChannel('sprinkles-store')` (`app/src/main.jsx:52`, `app/src/store/repository.js:474-501, 542-551`), `subscribeOtherTabs` (`app/src/ui/DeviceState.jsx:330-336`, `app/src/ui/useSyncNotice.js:57, 120-146`), `BroadcastChannel('sprinkles-sync')` + `takeRan`/`subscribeRan` (`app/src/central/sync.js:20, 40, 537-543, 588-606, 656-661`), sync mutexes (`sync.js:264-302`, `repository.js:1140-1157`), and cross-tab locks (`app/src/ui/openPens.js:29-60, 92-206`, `DeviceState.jsx:275-296`).
   - *Removes findings:* **4, 7, 8, 10**, and cross-tab paths of **6, 9, 11**.
   - *Daily cost:* Near zero — he never uses two windows side by side; accidental second tabs hand over in one tap after flushing drafts.
2. **A saved version never changes (any change to a saved version forks a child version).**
   - *Deletes:* `EditRoute` (`app/src/ui/EditRoute.jsx:1-172`, `app/src/router.jsx:220`), edit mode in `app/src/ui/CreationPage.jsx:147-174, 656-659, 736-775`, `saveFirstVersionOver` (`repository.js:649-693`), `saveVersion`/`expected` (`repository.js:26-53, 578-581`), `handleSaveOverVersion`/`canSaveOver` (`app/src/ui/useVersionPen.js:242-280`, `app/src/ui/RecipePage.jsx:248, 453`), `draftMatchesEdit` (`app/src/domain/draft.js:547-559`, `app/src/ui/Shell.jsx:65, 81-83, 299, 650-657, 704-708`, `app/src/ui/NotebookPlace.jsx:42, 70-74, 331, 348-353`), D-11/D-17 version-restore/late-copy rules (`app/src/domain/merge.js:58, 140, 150-169, 202-204`, `app/worker/changes.js:175-176, 226-229, 274, 343-353, 450-457`), and `waitingBatchOnVersion` (`repository.js:206-209`, `app/src/domain/mergeApply.js:52`).
   - *Removes findings:* **1** and **6** completely, plus version-mutation conflicts in **11**.
   - *Daily cost:* Small — fixing a typo on an unchurned Version 1 creates Version 2 in the history rail.
3. **Pulled changes apply immediately to IndexedDB; open forms and kept drafts hold their own `baseRecord` (retiring `"N changes not shown"`).**
   - *Deletes:* `syncMeta.incoming` guard-holding (`repository.js:117-125, 189-193, 339-347, 1415-1478`), `sync.held`/`heldSeq`/`applyHeld` (`sync.js:156, 611-629`, `DeviceState.jsx:263-296`), `openPens.js:1-109`, `saveRecipe`'s `rev - 1` hack (`repository.js:798-802`), and `"Not shown yet"` UI (`app/src/domain/syncState.js:12-14`, `app/src/ui/ThisDevicePage.jsx:331-341`).
   - *Removes findings:* **10** and the entire guard-hold bug class.
   - *Daily cost:* None in workflow; changes arrive immediately and a resumed draft merges/clashes on Save.
4. **No `Import` while any draft is kept, any form is open, or changes/clears wait — and `Import` skips existing versions.**
   - *Deletes:* Ref-based draft tracking in `Shell.jsx:85-102, 293-299, 447-474, 641-665, 687-708` (~90 lines replaced by one transactional emptiness check on `drafts`, waiting changes, and `pendingClears`).
   - *Removes findings:* **11** (and prevents bad imports mixing with unsent local work in **5**).
   - *Daily cost:* Negligible; `Import` is rare.
5. **Edits to already-saved records (`Rename`, batch `Correct`) commit online-only, while new records — *and first tasting on an untasted batch* (or `tastings` split into its own table) — save offline at once.**
   - *Crucial catch:* Today a tasting mutates an existing `batches` row (`app/src/ui/useBatchRecording.js:328, 447-458`). Because recording a tasting offline in the kitchen is a primary job, naive "online-only edits to saved records" would break offline tasting unless `tasting` is its own append-only record (or allowed offline when `batch.tasting === null`).
   - *Deletes (with `tastings` split out):* `mergeBatch` (`merge.js:48, 103-116, 172-182`), `keptAmendOver` (`app/src/domain/recordDraft.js:584-601`), local base rebasing (`repository.js:728-743, 789-805`), and `kept_copies` (`app/worker/migrations/0002_sync.sql:30-43`).
   - *Removes findings:* **2**, kept-copy paths of **9**, and clash state.
   - *Daily cost:* Moderate — if he spots a mistyped churn weight while offline in the kitchen, he cannot `Correct` it until back online.

*(Considered and rejected from top five: **"One main browser per device, others read-only."** Because Mac, iPad, and iPhone still sync offline with each other, read-only secondary browsers delete **zero lines** of sync/merge code while impeding his cross-browser testing.)*

---

### 3. Enforcement

1. **One window per browser:** Enforced at **page/local-store boot** via an exclusive Web Lock plus `BroadcastChannel` hand-over request, backed by a monotonic `tabEpoch` in `syncState` checked inside every `repository.js` write transaction. *Leaks:* **No Web Locks** (insecure LAN HTTP falls back to IDB `tabEpoch`); **frozen window** ignoring hand-over (new window increments `tabEpoch` after `STEP_ASIDE_MS`, causing any late thaw write from the frozen window to abort in IDB); **old build in a tab** (closed by bumping `DB_VERSION` in `app/src/store/db.js:14, 136-148`); **another browser** remains a separate device.
2. **Saved version never changes:** Enforced at **all three layers** — `merge.js:200-210` / `worker/changes.js` (refuse `versions` updates), `repository.js` (remove `saveVersion`/`saveFirstVersionOver`, use `add()` on `versions`), and page UI. *Leaks:* Only an **old cached offline build** before updating (`DATA_VERSION` bump in `app/worker/api.js:106` blocks upload with `426`).
3. **Immediate pulls + form `baseRecord`:** Enforced at **local store** (`repository.js` `applyPulled`) and **page** hooks. *Leaks:* Only an **old build in a tab** (closed by `DB_VERSION` bump); immune to offline, no Web Locks, and frozen windows.
4. **Strict `Import` gate + immutable existing versions:** Enforced in **local store** inside one `importAll` readwrite transaction (`repository.js:892`) after `flushAllKeptDrafts()`. *Leaks:* Only an unpersisted inline `Rename` input if `Rename` has no draft (closed by single-window `importGuardRef` at `Shell.jsx:642`); immune to offline and missing Web Locks.
5. **Online-only edits to saved records:** Enforced at **page + central store** (synchronous `POST /api/changes` with `expectedRev` CAS before local write). *Leaks:* **Connection drop mid-reply** (D1 commits while the client sees `"offline"` until next pull) and **old offline builds** unless `DATA_VERSION` bumps.

---

### 4. One store per physical device

**Not practically possible for a multi-browser web app, and not worth pursuing.** Browsers strictly isolate IndexedDB, OPFS, Service Workers, and Web Locks per browser vendor (and between Safari and Home Screen PWAs on iOS/iPadOS — *unverified version specifics*). Sharing one local store across browsers on one Mac/iPad would require either a native localhost daemon (`127.0.0.1`, impossible without a native app on iPadOS and contrary to `app/src/central/client.js:1-5` single-origin rules) or manual File System Access file-picking (incomplete in WebKit — *unverified specifics* — and unsafe for concurrent writes). Moreover, he uses secondary browsers *partly to test*, where separate storage is actually useful.

---

### 5. Shells and channels

- **Native wrapper (one WebView + native SQLite/file store):** *Does not change recommendation.* Gives one store per device, but adds Xcode/App Store signing across three Apple platforms while keeping 100% of cross-device offline sync between Mac, iPad, and iPhone.
- **Home Screen / Dock app only:** *Does not change code recommendation.* Good habit for storage persistence (`app/src/offline/safariTab.js`), but unenforceable when he tests in browsers, and iPadOS can still open multiple app windows (*unverified iPadOS Stage Manager specifics*).
- **One active window per browser with hand-over:** *Changes recommendation directly* (see Question 6).
- **WebSocket poke channel:** *Does not change recommendation.* Switching between browsers on his Mac already fires `visibilitychange` (`DeviceState.jsx:221-224`), triggering an immediate pull; WebSockets + Durable Objects add infrastructure and free-tier risk (`STORE-05`) for near-zero gain.

---

### 6. Re-evaluating "one active window per browser"

**Yes — my recommendation changes.** Because he does not read and edit across two windows of one browser, adding a ~60-line active-window lease with hand-over is strictly simpler than building multi-tab reactive state.

- **Findings eliminated (4 of 11):** **4** (dual `/notebook/new`), **7** (save-then-close stranding Tab 1 / `BUSY` races), **8** (stale lists across tabs), and **10** (dual `Rename` watch).
- **Findings STILL reachable in one window or across browsers/devices (7 of 11):** **1** (offline child version mutating parent across iPad/Mac), **2** (`opKeyOf` collision across browsers/devices), **3** (missing `makerId` / `applyFirstCopy` leaks), **5** (orphan recipe / split `citedBatchId` bricking `runFirstCopy` in a test browser), **6** (`Rename` bricking a kept `edit` draft in **one** window), **9** (single-window Bar `"Offline"` vs `/this-device` `"Up to date"`, post-send drop message, and unretried offline `Clear`), and **11** (`Import` in **one** window ignoring kept `plan`/`record`/`amend` drafts and overwriting locked versions).
- **What remains of Steps 4, 6, and 7:**
  - *Step 4:* Drop cross-tab `BroadcastChannel` unification; build the ~60-line window hand-over plus the three single-window fixes in Finding 9 (`ThisDevicePage.jsx:122`, `DeviceState.jsx:107`, `sync.js:496`).
  - *Step 6:* Delete cross-tab lock code in `openPens.js:92-206` and `DeviceState.jsx:275-296` immediately; replacing single-tab `syncMeta.incoming` becomes optional cleanup.
  - *Step 7:* Drop `useStoreQuery` (mount reads + `useSyncNotice` suffice in one window); keep only the transactional `outbox`.

---

### 7. Outbox double-offline-edit rule & re-ranked findings

**Exact rule for two offline batch corrections on one device:**
1. **Sequential vs stale check (in `saveBatch`'s IDB transaction):** Compare the form's `expected` snapshot with `stored` in `batches`. Because the second form loaded fresh, `sameRecord(expected, stored)` (`B_1 === B_1`) is **`true`** -> ordinary sequential edit (whereas `false` means a background pull landed meanwhile, merged via `mergeBatch`).
2. **Outbox rule & central-store behavior:**
   - *While the existing outbox row `E1` (`baseRev: r, base: B_0, body: B_1`) is `'waiting'` (normal offline case):* **Coalesce in place** — keep `E1.baseRev = r` and `E1.base = B_0`, replace `E1.body = B_2`, and send **one** row. (Sending two uncoalesced rows that both carry `base: B_0` would make `mergeBatch` at `app/src/domain/merge.js:110` see `current` `B_1 != B_0` on row 2 and falsely clash!)
   - *If `E1` is already `'sent'` (in flight):* Freeze `E1` and queue `E2` with **`base = B_1` (`E1.body`)**. At D1, `E1` writes `B_1`; `E2` runs `mergeBatch({ base: B_1, current, incoming: B_2 })` (`merge.js:107-111`). If no other device intervened (`current === B_1`), `sameRecord(current[part], base[part])` is `true`, so `E2` applies cleanly with `clashed = []`.
3. **Self-clash?** **Never on one browser.** Only if he edits the same part of the same batch to different values in two *different* browsers/devices before syncing.

**11 findings ranked by 1-month likelihood for this maker:**
1. **#9 (Status word mismatches / post-send drop / offline `Clear`):** *Likely* (kitchen Wi-Fi drops). *Real maker steps.*
2. **#8 (Stale Home/Notebook lists in an older background tab):** *Moderate* (accidental background tabs). *Real maker steps (tested via rename; batch saves do the same).*
3. **#7 (Save then `Cmd+W` within 1 s stranding an older tab):** *Moderate-low.* *Real maker steps.*
4. **#1 (Offline child version mutates parent version):** *Low* (requires editing unchurned V1 on Mac while forking V2 offline on iPad). *Real maker steps.*
5. **#11 (`Import` over kept pen draft / locked version):** *Low.* *Code-read scenario.*
6. **#4 (Two tabs on `/notebook/new` losing draft):** *Low* (accidental background tab only). *Real UI steps.*
7. **#5 (`citedBatchId` chunk split / >1 MB version bricking `runFirstCopy`):** *Very low* (needs >10 queued changes + mid-sync drop, or >1 MB version). *Constructed test.*
8. **#6 (`Rename` — or remote batch — bricking a kept `edit` draft):** *Very low* (he rarely renames, though editing description triggers it). *Real single-window steps.*
9. **#2 (`opKeyOf` collision across devices):** *Near zero* (`completeRecord` in `useBatchRecording.js:447` stamps `changed: now` on batches, preventing batch hash collisions; requires two identical renames/version-edits + a third edit). *Constructed test.*
10. **#10 (Dual-open `Rename` stranding hold):** *Near zero.* *Constructed code-read sequence.*
11. **#3 (No `makerId` / `applyFirstCopy` cross-user leak):** *Zero this month* (one allowed email), *100% blocker once sign-out + invitations ship*. *Constructed multi-user test.*

**First change and single rule:** Ask the maker to accept **one active window per browser with a one-click `"Use here"` hand-over** (eliminating the multi-tab bug class at zero cost to his workflow), and **first** add `makerId` + `email` to `/api/*` with per-maker IndexedDB (`sprinkles:<makerId>`) plus random UUID `opKey`s so sign-out and multi-browser sync rest on clean identity and operation boundaries.
