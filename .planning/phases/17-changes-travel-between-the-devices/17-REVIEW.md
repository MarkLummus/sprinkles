---
phase: 17-changes-travel-between-the-devices
reviewed: 2026-12-19T00:00:00Z
depth: standard
files_reviewed: 10
files_reviewed_list:
  - app/src/central/sync.js
  - app/src/domain/mergeApply.js
  - app/src/domain/syncState.js
  - app/src/router.jsx
  - app/src/store/repository.js
  - app/src/ui/EditRoute.jsx
  - app/src/ui/RecipePage.jsx
  - app/src/ui/Shell.jsx
  - app/src/ui/ThisDevicePage.jsx
  - app/src/ui/openPens.js
findings:
  critical: 0
  warning: 2
  info: 3
  total: 5
status: issues_found
---

# Phase 17: Code Review Report (incremental)

**Reviewed:** 2026-12-19
**Depth:** standard
**Files Reviewed:** 10
**Status:** issues_found
**Scope:** `git diff f3a767f3..HEAD` on the ten files (quick tasks 261216-tsu, -tsv, -tsw, 261218-ppi, 261218-t4l), with commit d6d5a249's `deviceSeq` change in `sync.js` read as context. Necessity review was not assessed in this pass, so there is no `necessity:` count.

## Summary

The changed hunks are mostly sound. I traced these paths and found no defect in them:

- The narrowed guard: `draftGuardKeys` and `isGuarded` against `penKey` and `metaKey`. Both build `tbl:id`, so a pen key and a draft key meet.
- `decideItem`, which both `landItems` and `heldBehindDrafts` use.
- The `spokenLine` held and Sending rules and the `beforeSendingRef` bookkeeping in Shell.
- The `applyHeld` channel posts. The receiving tab only re-reads and never calls `applyHeld`, so there is no ping-pong.
- The ThisDevicePage focus-restore effect. `TextLink` takes `ref` as a prop and carries `tabIndex={0}`.
- The `openPens.js` rewrite, which now waits for a let-go lock's request to settle instead of subtracting it.

Two real defects sit in how `sync.js` reads the new held list: it can go stale, and one failed read takes down the counts. Both come from the new `heldBehindDrafts` call that was placed inside `readCounts` and `reread`. Three lower-severity items follow.

## Warnings

### WR-01: A store change during a read drops the held list, and nothing re-reads it

**File:** `app/src/central/sync.js:182-190`, and its callers at `:224` (recountOnChange), `:461` (settle) and `:589` (applyHeld)
**Issue:** `readCounts` takes one sequence number, `readSeq`, for the counts and for the held list. `recountOnChange` calls `readCounts({ withHeld: false })`, which also bumps `readSeq`. A run-end, pen-close or `applyHeld` read of the held list that is in flight at that moment therefore returns `null`, and its held list is thrown away.

The overtaking read supplies `waiting` and `lookAt` but, by design, no `held`. So `state.held` keeps its pre-run value until the next pull, pen close or other tab's `ran` message.

The comment at `:178-181` says a store change leaves the list as it stands, so the staleness is not intended. The window is wide: it covers the `guarded()` call, which awaits `openPens()` (a `locks.query()` plus the new settle wait in `devicePenVersionIds`), then the `syncMeta` probe and the eight-store read.

Any store change in this tab inside that window causes it, including the run's own `applyPulled` or `applySent` writes, which raise `changed()`. Visible results:
- The bar can read "Up to date" when a hold was just raised by this very pull.
- After a pen close, `applyHeld` finds `counts === null` and posts a bare `ran`, but `state.held` is not refreshed, so "N changes not shown" can linger after the hold has ended.

d6d5a249 fixed the same shape of bug for the device row by giving it its own sequence. The held list needs the same treatment.

**Fix:** Give the held list its own sequence and stop `recountOnChange` from invalidating it:
```js
let heldSeq = 0;
async function readCounts({ withHeld = true } = {}) {
  const mine = (readSeq += 1);
  const mineHeld = withHeld ? (heldSeq += 1) : 0;
  const [waiting, entries, held] = await Promise.all([...]);
  const out = {};
  if (mine === readSeq) { out.waiting = waiting; out.lookAt = entries.length; }
  if (withHeld && mineHeld === heldSeq) out.held = held;
  return Object.keys(out).length ? out : null;
}
```
Apply the same split in `reread`, where `patch.held` is currently tied to `readSeq`. Alternatively, have `recountOnChange` leave `readSeq` alone when it carries no held list.

### WR-02: One failed held read now discards the counts and the device row

**File:** `app/src/central/sync.js:184-188` (readCounts) and `:199-204` (reread)
**Issue:** `repository.heldBehindDrafts` is added to the same `Promise.all` as `waitingCount`, `lookAtEntries` and `deviceSyncState`. If it rejects, nothing lands:
- `reread`'s `catch` swallows the error, so `waiting`, `lookAt`, `lastSentAt`, `lastCheckedAt` and `failed` all stay as they were. The device can open reading a stale failed state, which is the bug d6d5a249 fixed.
- At run end, `settle` catches the error from `readCounts`, so `counts` is `null` and the run's patch carries no `waiting` or `lookAt`.

`heldBehindDrafts` is a new, heavier read (eight stores, `decidePulled` per held row, `entryFacts`). It can fail for a reason that has nothing to do with the counts, such as a malformed incoming body or an `openPens()` error. The held list is a display extra and should not be able to blank the bar's counts.

**Fix:** Isolate the held read and omit it from the patch when it fails:
```js
const heldRead = guarded((pens) => repository.heldBehindDrafts({ openPens: pens })).catch(() => undefined);
// ...
if (held !== undefined) patch.held = held;
```
Do the same in `readCounts`.

## Info

### IN-01: Pen lock names changed shape, so a tab running the previous build is invisible to the guard

**File:** `app/src/ui/openPens.js:46, 101`
**Issue:** The lock name went from `sprinkles-pen:<versionId>` to `sprinkles-pen:<tbl>:<id>`. During a deploy, a tab still running the old build holds old-form locks. `devicePenVersionIds` in a new-build tab reads those as ids (`<versionId>`) that never equal any `tbl:id` key, so the old tab's open pen no longer holds anything. The reverse also holds, because the old tab reads `versions:<id>` as a version id that matches nothing. The window is the mixed-tab period only. Not a defect once every tab has reloaded.
**Fix:** None needed if accepted. Optionally also read bare-id locks as `versions:<id>` for one release.

### IN-02: Names and header comment in `openPens.js` no longer describe what they return

**File:** `app/src/ui/openPens.js:85, 91`, consumers `app/src/ui/DeviceState.jsx:35, 100, 205`
**Issue:** `openPenVersionIds`, `devicePenVersionIds` and the "Two answers" paragraph still say version ids. They now return `tbl:id` record keys, and the file header says so in the same file. A later reader passing a bare version id to the repository's guard would silently guard nothing.
**Fix:** Rename to `openPenKeys` and `devicePenKeys`, or at least fix the doc line.

### IN-03: `devicePenVersionIds` awaits lock-request settlement with no bound

**File:** `app/src/ui/openPens.js:98` (the `await Promise.all(... mine.settled)` line)
**Issue:** Every `guarded()` call (pull, send, `applyHeld`, and now every `readCounts` and `reread`) passes through this await. It waits on the promise of a Web Locks request this tab has already released. In a conforming browser that promise settles within a few microtasks of `letGo()`. If a request is released before it was granted, or a browser stalls it, the whole sync engine waits on it with no timeout. The earlier code never waited on a request. The hang needs a browser fault, so this is judgment, not provable here.
**Fix:** Race the settle wait against a short timeout (for example 250 ms), then fall through to the query.

---

_Reviewed: 2026-12-19_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
