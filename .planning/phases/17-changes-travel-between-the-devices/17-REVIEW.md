---
phase: 17-changes-travel-between-the-devices
reviewed: 2026-12-17T01:14:47Z
depth: standard
diff_base: 185b1558
head: 09291ae4
files_reviewed: 37
files_reviewed_list:
  - app/scripts/deploy-checks.mjs
  - app/src/central/client.js
  - app/src/central/sync.js
  - app/src/domain/canonical.js
  - app/src/domain/firstVersion.js
  - app/src/domain/merge.js
  - app/src/domain/mergeApply.js
  - app/src/domain/syncState.js
  - app/src/router.jsx
  - app/src/store/db.js
  - app/src/store/repository.js
  - app/src/store/transfer.js
  - app/src/styles/shell.css
  - app/src/ui/DeviceState.jsx
  - app/src/ui/EditRoute.jsx
  - app/src/ui/FirstCopyPanel.jsx
  - app/src/ui/RecipeBand.jsx
  - app/src/ui/RecipePage.jsx
  - app/src/ui/Shell.jsx
  - app/src/ui/ThisDevicePage.jsx
  - app/src/ui/deviceStateContext.js
  - app/src/ui/library/EntryRow.css
  - app/src/ui/library/ReadingLayout.css
  - app/src/ui/library/StateBlock.css
  - app/src/ui/openPens.js
  - app/src/ui/shellUpdate.js
  - app/src/ui/signinAddress.js
  - app/src/ui/useBatchRecording.js
  - app/src/ui/useSyncNotice.js
  - app/vitest.config.js
  - app/worker/api.js
  - app/worker/canonical.js
  - app/worker/changes.js
  - app/worker/json.js
  - app/worker/merge.js
  - app/worker/migrations/0002_sync.sql
  - app/worker/seed.js
findings:
  critical: 0
  warning: 2
  info: 4
  total: 6
status: issues_found
---

# Phase 17: Code Review Report

**Reviewed:** 2026-12-17 (UTC), before plan 17-16's deploy step, at main `09291ae4`.
**Depth:** standard. **Scope:** the 37 source files changed under `app/` since `185b1558`, tests left out (48 test files changed as well). The scope was taken from `git diff --name-only 185b1558 HEAD -- app`, not from the scope resolver.

The reviewer returned its findings in its final message and wrote no file; the orchestrator wrote this file from that message. Every finding is read from the code: the reviewer ran no test and no probe (its one command was `cmp`, which confirmed the two merge and canonical pairs match byte for byte). No finding has been fixed. Bishop's verdicts on the defect-shaped findings are added at the end when they exist.

The reviewer read in full every `app/worker/*` file in scope, `sync.js`, `client.js`, `syncState.js`, `mergeApply.js`, `DeviceState.jsx`, `ThisDevicePage.jsx`, `openPens.js`, `useSyncNotice.js` and `signinAddress.js`, and the changed regions of the rest.

## The two commits made outside a plan's text

**d6d5a249 (`sync.js`: separate read sequences for the counts and the device row). Sound; no defect.** The race it fixes was traced: `reread()` takes `mine` and `mineDevice`; a run's end bumps `readSeq` through `readCounts()` but bumps `deviceSeq` only when `settle` wrote the device row (line 473), so a re-read that began before that write is dropped for the row fields only. A re-read that lands between the row write and the bump sets stale values for an instant, and `settle`'s own patch then overwrites them. The commit's diff does not hold the `ran` message; that post (lines 491 to 497) came in other commits and was reviewed with the rest of `settle` (see WR-01 and IN-02).

**ee14762e (`applySent`, `stillSent`, `repository.js` about line 1221). Correct in the case it targets; no regression found.** For a `late` answer on a version edit the answer body equals the base and `rev`/`seq` equal the row's. While the local record is still the sent body and differs from the answer, the code goes on to the rows below: local is overwritten with the store's body, the base is set and the sent mark goes. The short cut still fires when local no longer equals the sent body or already equals the answer. A lost-reply replay of a merged batch goes on to the write rows, which is right. A null `answerBody` cannot take the short cut, as before.

## Warnings

### WR-01: A Save made while another tab's quiet run holds the lock is not sent until some later event

**File:** `app/src/central/sync.js:491-497`, with `app/src/ui/DeviceState.jsx` (the `subscribeRan` listener). **Confidence:** read from the code; the test at `app/src/central/sync.test.js:609-618` pins the cause.

`ran` is posted only when the run wrote, touched, sent something or changed the failed state. Tab A starts a pull-only run that finds nothing and holds the Web Lock for the round trip. Tab B saves; a second later B's debounced run asks for the lock and ends `busy`. A's run ends with nothing to report and posts no `ran`, so B's listener never fires, and `DeviceState.jsx` re-runs a busy run only from that listener (`endedBusy()` and `waiting > 0`). B's change stays "1 change waiting" until the next online, visible or pageshow event or the next Save.

**Fix sketch:** post `ran` at the end of every run that held the lock, or have a `busy` end schedule one debounced retry whatever the other tab does.

### WR-02: The bar and This device read "Up to date" while a pulled change is held behind a kept draft

**File:** `app/src/store/repository.js` about lines 118 to 125 (`readSyncContext`), `app/src/domain/syncState.js` (`whichState`). **Confidence:** read from the code.

`readSyncContext` puts every row of the `drafts` store into the guard set, and drafts last between visits by design. A half-written next-version, record or amend draft therefore guards its version, that version's batches and its recipe for as long as it exists. A change pulled for those records is held (`heldFor: 'guard'`) and retried at each run's `applyHeld`. Held rows count toward neither `waiting` nor `lookAt`, so `whichState` answers `up`. Sequence: on the iPad start Next version and leave it; on the laptop record a batch for that version; the iPad syncs, reads "Up to date", and does not show the batch until the maker finishes or cancels the draft.

**Fix sketch:** count guard-held incoming rows in the device's "not current" signal, or drop plain kept drafts from the guard set once the pen is closed.

**Orchestrator's note:** holding a change behind a kept draft is planned (plans 17-09 and 17-12; `look-sync-entry-words` item 6 puts the sentence the recipe page shows for it to Mark). What the bar says meanwhile, and how wide the guard is (the version's batches and its recipe, not only the version), are not in a board. This is a product question for Mark as much as a defect.

## Info

### IN-01: The lease fallback is not renewed

**File:** `app/src/central/sync.js:24, 235-253`. Only browsers without Web Locks. `LEASE_MS` is 60000, taken once per run and never refreshed. A run with many sends (up to 34 s per failing request) or many pull pages can outlast it; a second tab then takes the lease and the two runs interleave. The op log and the rev guards keep the store safe; the device-side `applySent` and `markSent` calls of the two runs can still interleave. Fix sketch: renew the lease in `tried`, or size it to the worst case.

### IN-02: `failedChanged` is compared with a snapshot that may not be loaded

**File:** `app/src/central/sync.js:434`. `state.failed` starts false until the first `reread` lands. A device whose stored `failed` is true opens and runs ok before the re-read lands: the row becomes false but `failedChanged` is false, so no `ran` is posted and another tab keeps showing the failed state. The reverse case posts a spurious `ran`. Fix sketch: compare with the row's previous value, which `recordSyncOutcome` could return.

### IN-03: A failed `reread` still makes the device state "known"

**File:** `app/src/ui/DeviceState.jsx` (`engine.reread().then(... setCounted(true))`), `app/src/central/sync.js:203`. `reread` swallows its error and resolves, and the provider then sets `counted` and starts the open run. If the IndexedDB read failed, `known` is true over default counts (waiting 0, failed false), and the bar shows "Up to date" until the run settles. Fix sketch: `reread` returns a boolean and `known` stays false on failure.

### IN-04: A pull page is capped by row count, not bytes

**File:** `app/worker/changes.js:10-11, 50-59`. A page holds up to 100 items; the per-body cap is 2 MB and a body travels as JSON text inside JSON. A run of very large bodies could exceed Worker memory, and the cursor cannot move past that page, so the pull would fail at every run. Unlikely with real recipes; a byte budget when slicing `results` would close it.

## Checked and clean

- **Worker scoping and injection.** Every statement in `changes.js` and `api.js` binds `maker_id` as `?1`, from the verified token's email through `makerByEmail`. Every interpolated SQL fragment is a `?N` placeholder built by `at()`; no request text reaches SQL. Lists go through `json_each(?2)`. GET page size is clamped to 100 rows. POST is bounded by a 1 MiB body, 50 changes, 100 clears, a 128-character `opKey`, and a refusal for bodies over 2 MB and for unsafe key names.
- **Worker write correctness.** The op-row read-back holds, and a write that did not land rolls the whole batch back. Seq steps precede every record or kept write. Retry is decided by state signature, not by D1 message; a throw after a successful commit self-heals through the op log. Refused outcomes are not logged, so they can be retried. A repeat is honoured only for the same table and id.
- **Client and run semantics.** The client's answer validation (`isSendAnswer`, `isChangesPage`) is tight. `run()` coalescing, `tried()` and the settled end semantics match the decisions of 2026-12-16. A pending clear never answered `cleared: true` is re-sent each run; harmless.
- **Conventions.** No new `idb` import outside `db.js` and `repository.js` (the one match is a test file); `fetch` stays in `client.js`; no `dangerouslySetInnerHTML`; new links go through `TextLink`; the new CSS uses tokens, apart from the existing 723.98px media cut; `domain/` imports no framework, DOM or store.

## Already recorded, not counted above

The reviewer was told of these and found nothing wider: the pen close counted as open in `openPens.js` (`bug-sync-pen-cancel-keeps-held-change-back`); the second tab's offline and signed-out state, a Save missing from the other tab's lists, and `applyHeld` posting no `ran` (`bug-p17-second-tab-keeps-old-offline-or-signin`, `bug-sync-save-missing-from-other-tab`); This device reading `sync.offline` only (`bug-p17-this-device-block-lags-bar-offline`); `spokenLine` after a slow send (`bug-sync-up-to-date-not-said-after-slow-send`); the stale Rename over the device's own unsent save (`bug-p17-stale-rename-over-own-unsent-save`).

## Bishop's verdicts (2026-12-17, at main f3a767f3)

Checked with single vitest files outside the repo: two tabs as two repositories over one fake-indexeddb, each under a real `DeviceStateProvider` and engine, Node's own lock manager, the suite's fake BroadcastChannel and `tests/fake-central.js`. No browser and no device. The probes are in the session scratchpad (`probe4/`), not in the repo.

| Finding | Verdict | Effect | On Mark's List as |
|---|---|---|---|
| WR-01 | Partly | delay only | `bug-sync-save-waits-when-other-tab-run-ends-quiet` |
| WR-02 | Confirmed | misleads, with no time limit; nothing lost | `decide-sync-change-held-behind-kept-draft` |
| IN-02 | Partly (reachable only through IN-03) | a second tab misled until its next event | folded into the IN-03 row |
| IN-03 | Confirmed, and worse than written | misleads | `bug-sync-up-to-date-when-device-store-unreadable` |

- **WR-01.** The mechanism is as written, the consequence is not: tab A reads what waits after its pull (`sync.js` 383) and its `settle` re-reads it (439), and B's save is in the same database, so A sends it in the same run or runs again a second later (B read Up to date 1.5 to 2.5 s after the save). It sticks only when tab A closes within a second of its run, or when A's run ends offline after holding the lock 4 to 34 s. A quiet ok run holds the lock 2.1 ms after line 383 (median of 20, no network time). Fix: post a bare `ran` after every run that held the lock; the test at `sync.test.js` 609-618 pins the opposite and changes with it.
- **WR-02.** Every row of `drafts`, whatever its kind, guards by `versionId` (`repository.js` 124): that version, every batch of it (new ones included) and the recipe record; sibling versions and their batches are not guarded; a create draft guards nothing. Only the plan kind was probed. Measured: with a kept plan draft on coconut-v2 and no pen open, a new batch of coconut-v2 and a rename from the other device are held, a batch of coconut-v1 is applied, `waiting` and `lookAt` are 0, and the bar and This device read Up to date. The pen sentence shows once, for 5 s, only on a page of that recipe at the moment of the pull; `applyHeld` returns only `applied`, so a hold is announced only by the run that first pulls it. Drafts have no expiry. `notices.html` draws Up to date above the pen sentence under an open pen; no board draws a held change with the maker on another page, or the guard reaching new batches and the recipe's name. No few-line fix: it needs Mark's decision.
- **IN-02.** The comparison is as written, but the open run starts in the `.then` of the provider's `reread`, and with the engine alone the read lands at 4 ms against a run's end at 33 ms. It is reachable when the first reads reject (IN-03). Fix: `recordSyncOutcome` also returns the row's previous `failed`, and `settle` compares with that.
- **IN-03.** (a) First reads reject once: the bar and the State block read Up to date from the `/api/state` answer until the run's first writes land. (b) The store cannot be read at all: `deviceSyncState()` throws at `sync.js` 371, `recordSyncOutcome` throws too, `row` stays null (428-433), `failed` is never set (472-477), and the bar reads Up to date for good; Send now ends failed with no Result line. This breaks `syncState.js` line 12. Fix: in `settle`, a `failed` or `updating` end whose outcome write threw sets `patch.failed = true`; `reread` returns whether it read and the provider sets `counted` only then (one choice for Mark: no status item until a read succeeds).
- **Seen on the way.** A device recovering from Couldn't send shows Couldn't check for about one round trip before Up to date, since the count drops when the answer is applied and `failed` clears only at `settle` (`bug-sync-couldnt-check-flashes-while-recovering`). A tab that opens while another tab's run holds the lock gets no run of its own (the same residual as WR-01).
- **Not checked.** Background-tab timer throttling and iPad tab suspension; the lease fallback for WR-01; `EditRoute`'s notice and the record, amend and edit drafts for WR-02; the Shell's own DOM (bar words were computed with `barLine`).

IN-01 and IN-04 were not put to Bishop and have no row: IN-01 touches only browsers without Web Locks, and IN-04 needs bodies far larger than a recipe.
