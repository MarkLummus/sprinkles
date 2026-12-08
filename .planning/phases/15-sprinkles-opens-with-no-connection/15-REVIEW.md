---
phase: 15-sprinkles-opens-with-no-connection
reviewed: 2026-12-07T15:10:00Z
depth: standard
files_reviewed: 12
files_reviewed_list:
  - .impeccable/critique/2026-12-07T14-15-25Z__app-src-ui-shell-jsx.md
  - app/src/main.jsx
  - app/src/offline/newBuild.js
  - app/src/offline/newBuild.test.js
  - app/src/store/db.js
  - app/src/store/db.test.js
  - app/src/store/repository.js
  - app/src/store/repository.test.js
  - app/src/ui/PrivacyPage.jsx
  - app/src/ui/PrivacyPage.test.jsx
  - app/src/ui/Shell.jsx
  - app/src/ui/Shell.update.test.jsx
findings:
  critical: 0
  warning: 1
  info: 6
  total: 7
  necessity: 0
status: issues_found
---

# Phase 15: Code Review Report

**Reviewed:** 2026-12-07T15:10:00Z
**Depth:** standard
**Files Reviewed:** 12
**Status:** issues_found

## Summary

This is an incremental review of quick batch 261207-dor (diff base 5920acda): the four fixes dos (uncontrolled tab waits for activation), dot (kept drafts written before the store steps aside), dou (PrivacyPage scroll-restoration mode) and dov (polite region silent while Updating). I read each diff against the full file, plus `flushAllKeptDrafts` in `useKeptDraft.js` and `useNewBuild.js`, which the diffs depend on.

No new defect that changes behaviour in a normal path. I traced these and found them sound:

- `db.js` `blocking`: a hook that throws synchronously is caught (the throw happens inside the `Promise` executor); a hook that rejects is caught; a hook that never settles is cut by `STEP_ASIDE_MS`; the timer is cleared on the settle path; `close()` and `reload()` run exactly once because `Promise.race` resolves once.
- `repository.beforeStepAside` / `main.jsx`: the hook is registered before the first `await`, and an unregistered slot returns `undefined`, so a `blocking` event before registration still closes and reloads.
- `PrivacyPage`: the cleanup writes `'auto'` after a `pushState` has already moved the current entry, so it lands on the new entry (which copied `'manual'`) and leaves the Privacy entry `'manual'`, which is the intent. StrictMode's double effect ends at `'manual'`. No other code under `app/src` touches `scrollRestoration`.
- `newBuild.js`: `controlledAtStart` is read once at registration (the same fact workbox-window reads as `isUpdate`), reset in `stop()`; the `statechange` listener and timer are both removed on every exit of `untilActivated`.
- `Shell.jsx`: `!busy` only empties the text; the region stays mounted.

One earlier warning (WR-01) is carried forward below as fixed, so the code comment in `newBuild.js` that cites this file still resolves. Three new Info items follow, IN-04 to IN-06. IN-01 to IN-03 are unchanged from the earlier review and still open. I did not run the tests or any vite process.

## Warnings

### WR-01: Update is a dead button in a tab the service worker does not control

**Status:** fixed by 261207-dos (see `15-REVIEW-DISPOSITION.md`). Kept here because `app/src/offline/newBuild.js:17` cites this file.

**File:** `app/src/offline/newBuild.js` (`takeOnce`, `untilControlledByNew`)
**Issue:** `sw.js` has no `clients.claim()`, so a first-visit tab or a Shift-reload tab is not controlled. It still gets the `waiting` event and shows Update, but `onNeedReload` fires only from a `controlling` event with `isUpdate` set, and `isUpdate` is fixed at registration from `navigator.serviceWorker.controller`. In such a tab the press timed out after 10 seconds, reset `busy`, and the offer stayed with no word.
**Fix:** Applied: `controlledAtStart` is recorded in `startNewBuildWatch`, and an uncontrolled tab waits for the new worker to be activated (`untilActivated`), writes again, then reloads.

## Info

### IN-01: A failed or slow Update press says nothing

**File:** `app/src/ui/useNewBuild.js:13-22`
**Issue:** `take` clears `busy` for `'flush-failed'`, `'timeout'` and a thrown error, and shows nothing else. When a kept draft could not be written, the offer stands, which is correct, but the maker sees "Updating" for a moment, then "Update" again, with no reason. This is the one case where the app declines to reload to protect their work, and it is invisible.
**Fix:** Announce the reason through the page notice already used for `DRAFT_KEPT_STATUS` (`PageStatus`), or a short line in the polite live region. A word for `'flush-failed'` is the one that matters. The words would need Mark's approval under the project's copy rules.

### IN-02: `persist()` on every open can prompt in Firefox, against the "silently" claim

**File:** `app/src/offline/persistence.js:1-7, 60-70`
**Issue:** The header and D-10 say the ask is silent. Chromium decides without a prompt, and Safari answers false. Desktop Firefox shows a permission prompt for `navigator.storage.persist()`. Because the ask repeats on every open until it is granted, a maker who dismisses it sees it again each time. The target device is the iPad, so this is cosmetic, but the comment overclaims.
**Fix:** Soften the comment to "silent in Chromium and Safari", or skip the ask when `storage.persisted()` is false and the browser is Firefox. If the repeat is wanted, leave the code and correct the comment.

### IN-03: The `taking` lock is never cleared after `'reloaded'`

**File:** `app/src/offline/newBuild.js:112-124` (now about 150-165)
**Issue:** After `reload()` returns, the lock stays set so a double press does not post twice. If the reload does not happen (a `beforeunload` handler cancels it, or the browser blocks it), the lock holds a resolved `'reloaded'` promise. Every later press returns `'reloaded'` at once, and the button stays busy, because `useNewBuild` only clears `busy` for results other than `'reloaded'`. This is hard to hit today, since nothing in `app/src` registers `beforeunload`.
**Fix:** Clear the lock a few seconds after `reload()` (`setTimeout(() => { if (taking === run) taking = undefined; }, 5000)`), or leave it and record in a comment that `reload()` is assumed to unload the page.

### IN-04: `untilActivated` can accept the old worker as "the new build"

**File:** `app/src/offline/newBuild.js:122-124`
**Issue:** The press waits on `registration?.waiting ?? registration?.active`. If the waiting worker is gone at the press because it went redundant (a failed install, or it was replaced), `registration.active` is the OLD worker, whose state is already `'activated'`. `untilActivated` then resolves true at once, the second flush runs, and the tab reloads and reports `'reloaded'` onto the build it already had. `snapshot.waiting` is never cleared on a redundant worker, so the offer stays stale until that reload. The cost is one pointless reload in a narrow case (uncontrolled tab, new worker lost before the press); no draft is lost, since both flushes ran. The U3 test pins only the benign branch (active is the new build).
**Fix:** Either accept it and say so in the comment above line 122, or record the new worker's `scriptURL`/identity when `onNeedRefresh` fires and require `registration.active` to match it (otherwise return `'timeout'`).

### IN-05: The step-aside write is verified only against fake-indexeddb, and a refused write is silent

**File:** `app/src/store/db.js:111-124`, `app/src/store/db.test.js` (new tests)
**Issue:** Two things.
1. The fix depends on an engine letting an existing connection open new transactions while another tab's versionchange request is pending and `blocking` has fired. The spec allows it until `close()`, and fake-indexeddb passes, but no test runs in WebKit, the engine on the iPad (project note: "Verify in the engine that matters"). If an engine refused the transaction, every write would fail, the race would run to the 2-second bound, and the reload would drop the typing exactly as before the change, with the newer tab sitting on its "close other tabs" line for 2 seconds.
2. The hook's answer is discarded. `flushAllKeptDrafts()` resolves false when a write is refused or fails after five rounds, and the code closes and reloads anyway. That is the designed trade (the newer tab must not wait forever), but nothing records that a draft was lost, and no word reaches the maker.
**Fix:** Check once on the iPad (or in the Playwright WebKit install) with two tabs: type in the old build, open the new build in a second tab, and confirm the kept draft is present after the old tab reloads. For item 2, leave as is, or log the false answer to the console so a lost draft is traceable.

### IN-06: The polite region re-announces "Update ready." after a failed press

**File:** `app/src/ui/Shell.jsx:572-574`
**Issue:** The region text is `showUpdate && !busy ? 'Update ready.' : ''`. When a press ends in `'flush-failed'` or `'timeout'`, `busy` drops and the text goes from empty back to "Update ready.", which a screen reader announces a second time. The comment and the new test say the aim is that the phrase is not said again during the press; they do not cover the end of a failed press, where the repeat is the only feedback and it reads as a fresh offer rather than a failure. This is the visible face of IN-01.
**Fix:** Settle with IN-01: either keep the repeat on purpose and say so in the comment, or give the failure its own words. No code change is needed on its own.

---

_Reviewed: 2026-12-07T15:10:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
