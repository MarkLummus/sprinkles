---
phase: 17-changes-travel-between-the-devices
reviewed: 2026-12-23T04:57:23Z
depth: standard
files_reviewed: 19
files_reviewed_list:
  - app/src/central/sync.js
  - app/src/domain/syncState.js
  - app/src/main.jsx
  - app/src/router.jsx
  - app/src/store/repository.js
  - app/src/styles/app.css
  - app/src/ui/DeviceState.jsx
  - app/src/ui/NotebookPlace.jsx
  - app/src/ui/PageNotice.jsx
  - app/src/ui/PrivacyPage.jsx
  - app/src/ui/RecipeBand.jsx
  - app/src/ui/RecipePage.jsx
  - app/src/ui/Shell.jsx
  - app/src/ui/ThisDevicePage.jsx
  - app/src/ui/VersionRow.jsx
  - app/src/ui/openPens.js
  - app/src/ui/shellUpdate.js
  - app/src/ui/useNewBuild.js
  - app/src/ui/useSyncNotice.js
findings:
  critical: 0
  warning: 3
  info: 5
  total: 8
status: issues_found
---

# Phase 17: Code Review Report (incremental)

**Reviewed:** 2026-12-23
**Depth:** standard
**Files Reviewed:** 19
**Status:** issues_found
**Scope:** `git diff ea17f678..HEAD -- app/src` (quick tasks 261220-pyf, -pyg, -pyh, -pyi, 261221-jte, -jtf, -m79, -m7a, 261222-wb6, -wb7, -wb8 and commit 37dbff06). In the larger files the changed hunks and the code they call were read, not every line.

## Summary

I found no Critical defect. One real gap remains in the new closed-window watch: when both windows have a pen on the same record and this one closes its pen first, the held change stays held after the other window is closed (WR-03, reproduced). The same watch also starts a sync run, although the comments say it does not, and its test cannot see the request (WR-04, reproduced). WR-02 from the last review still stands.

I found no defect in these paths: the Offline try-again timer (when it arms, stops and restarts), the `sentClears` follow-up run, the Update hold for Rename and New recipe, the stored sign-in state, and the focus return after a re-read.

Triaged bug rows are not repeated. The three-edit Rename overlap that keeps an unneeded copy is already recorded under "Not fixed" in the 261220-pyf summary, so it is not listed here. Necessity was checked and gave no finding; the `necessity:` key is left out to keep the file's shape.

WR-02, WR-03 and WR-04 were checked with temporary tests in a scratch copy of `app/`, over fake IndexedDB and Node's lock manager. Nothing was checked in Safari or on a device.

## Earlier findings

| Id | State | Note |
|----|-------|------|
| WR-01 | Resolved by `aaceb329` (261220-pyh) | The held list has its own sequence (`heldSeq`, `sync.js:172, 192, 205, 228`), and a counts-only recount no longer drops a held read. |
| WR-02 | Stands | Below. |
| IN-01 | Stands | Below. |
| IN-02 | Stands, narrower | Below. |
| IN-03 | Stands | Below. |

## Warnings

### WR-02: One failed held read discards the counts and the device row

**File:** `app/src/central/sync.js:193-197` (`readCounts`) and `:217-222` (`reread`)
**Issue:** `repository.heldBehindDrafts` is still in the same `Promise.all` as `waitingCount`, `lookAtEntries` and `deviceSyncState`. If it rejects, none of them lands. With a stored `failed: true` and a `lastSentAt`, a throwing held read left the snapshot at `waiting: 0, failed: false, lastSentAt: null`. The new opening read also takes `signedOut` through this call, so a failed held read now loses the sign-in state too, and the bar can open reading "Up to date".
**Fix:** Isolate the held read in both places and leave it out of the patch when it fails:
```js
const heldRead = guarded((pens) => repository.heldBehindDrafts({ openPens: pens })).catch(() => undefined);
// ...
if (held !== undefined && mineHeld === heldSeq) patch.held = held;
```

### WR-03: Closing the other window does not release a change that this window's own pen also held

**File:** `app/src/ui/DeviceState.jsx:281-296`
**Issue:** The watch starts only when a held entry has a pen this tab does not hold (`!mine.has(entry.key)`), and its effect re-runs only when `sync.held` changes. Take two windows with a pen on the same version and a change from another device held in both:

1. This window cancels its pen. `applyHeld` finds the record still held by the other window's pen.
2. The held entry is identical (`holder.kind: 'pen'`), so `setState` keeps the same array and the effect does not run again. No watch exists.
3. The other window is closed. Nothing hears it.

In the reproduction, after the other window's locks were released the held list still had one entry, the stored version was still the old one, and no life-lock request had ever been queued. The bar keeps "1 change not shown" until a later run (online, visible, a Save or Send now). This is the case `bug-sync-closed-window-pen-keeps-change-held` set out to fix, and its test covers only a window with no pen of its own.

**Fix:** Restart the watch when this tab closes a pen. I tried this in the scratch copy: the held change then landed.
```js
const [penCloses, setPenCloses] = useState(0);
// in the subscribeOpenPens callback
if (closed) {
  setPenCloses((n) => n + 1);
  engine.applyHeld().catch(() => {});
}
// the watch effect
}, [engine, heldNames, penCloses]);
```

### WR-04: The closed-window watch does start a run; the comments say it does not, and the test cannot see it

**File:** `app/src/ui/DeviceState.jsx:19-20, 276-280, 231-234`; `app/src/ui/DeviceState.closedWindow.test.jsx:156-157`
**Issue:** When the watch's `applyHeld` lands a change, the repository calls `changed()` with no argument. The provider's store-change listener then calls `runner.schedule()`, and a run goes out one second later. Both comments say the watch "starts no run and makes no request". The test asserts `requests` is empty after 30 ms, well inside the 1000 ms debounce, so it passes whatever happens. With that wait raised to 1500 ms the test fails with `GET /api/changes?after=40&limit=25`.
**Fix:** The request does no harm, and a pen close already behaves this way (lines 261-262). Correct the two comments to say the landing starts the debounced run, and change the test to wait past the debounce and expect that one GET and no POST. If the watch must stay request-free, suppress the schedule for this path and keep the assertion with the longer wait.

## Info

### IN-01: A tab running a build from before the lock rename is invisible to the guard

**File:** `app/src/ui/openPens.js:48, 103`
**Issue:** Lock names are `sprinkles-pen:<tbl>:<id>`; the older form was `sprinkles-pen:<versionId>`. Neither build matches the other's names, so the older tab's open pen holds nothing in a newer tab. This matters only while such a tab is still open.
**Fix:** None needed if every tab has reloaded since the rename.

### IN-02: `openPenVersionIds` and `devicePenVersionIds` return `tbl:id` keys

**File:** `app/src/ui/openPens.js:87, 93`; `app/src/ui/DeviceState.jsx:153, 264-267, 283`
**Issue:** The doc comments now say "record keys", but the function names still say version ids. A caller who passes a bare version id to the guard would guard nothing.
**Fix:** Rename to `openPenKeys` and `devicePenKeys`.

### IN-03: `devicePenVersionIds` awaits lock-request settlement with no bound

**File:** `app/src/ui/openPens.js:100`
**Issue:** Every guarded repository call waits on the promises of released lock requests, with no timeout. A browser that stalls one would stall the sync engine. This rests on a browser fault, so it is judgment.
**Fix:** Race the wait against a short timeout, then query the locks.

### IN-04: Other tabs' list and print pages do not re-read on a `saved` message

**File:** `app/src/main.jsx:51-52`; consumer only at `app/src/ui/useSyncNotice.js` (`subscribeOtherTabs`)
**Issue:** The comment says other tabs are told of each Save "so their pages read again". Only the recipe page and This device do. Home, Notebook, Ingredients, sheet-code search and the print sheet read again on `storeRevision`, which rises on the engine's `applied` revision or an import. Online, the saving tab's run raises it about a second later. Offline, signed out or after a failed run, those pages stay old until they are left and opened again, the print sheet included.
**Fix:** Have the Shell raise `storeRevision` on a store change with `otherTab: true`, or narrow the comment to the two pages that follow.

### IN-05: A version with no recipe and no label is listed with no name

**File:** `app/src/domain/syncState.js:225` (`recordName`)
**Issue:** With `recipeName` null, the function returns `versionLabel`, which can be null. `entryWords` then answers `what: null` and the To look at row has no name. 261222-wb8 gave the sentence a fallback ("This version") but not the name. This needs a set-aside or unsent version whose recipe is not on this device, so it is rare.
**Fix:** `if (!recipeName) return versionLabel || 'Version';` (the word is Mark's to choose).

---

_Reviewed: 2026-12-23_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
