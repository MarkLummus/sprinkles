---
phase: 15-sprinkles-opens-with-no-connection
reviewed: 2026-12-07T14:11:18Z
depth: standard
files_reviewed: 23
files_reviewed_list:
  - app/package.json
  - app/scripts/deploy-checks.mjs
  - app/scripts/deploy.mjs
  - app/src/main.jsx
  - app/src/offline/newBuild.js
  - app/src/offline/persistence.js
  - app/src/offline/safariTab.js
  - app/src/styles/home.css
  - app/src/styles/shell.css
  - app/src/ui/ComponentsActions.jsx
  - app/src/ui/CreationPage.jsx
  - app/src/ui/PrivacyPage.jsx
  - app/src/ui/RecipeList.jsx
  - app/src/ui/Shell.jsx
  - app/src/ui/library/BarButton.css
  - app/src/ui/library/BarButton.jsx
  - app/src/ui/library/ReadingLayout.css
  - app/src/ui/useKeptDraft.js
  - app/src/ui/useNewBuild.js
  - app/sw/routes.js
  - app/sw/sw.js
  - app/vite.config.js
  - app/worker/index.js
findings:
  critical: 0
  warning: 1
  info: 3
  total: 4
  necessity: 0
status: issues_found
---

# Phase 15: Code Review Report

**Reviewed:** 2026-12-07T14:11:18Z
**Depth:** standard
**Files Reviewed:** 23
**Status:** issues_found

## Summary

I reviewed the phase 15 changes against `a62ba7a5^`. I read every listed file in full. I also read the installed `vite-plugin-pwa` 2.0.0 register script and `workbox-window` 7.4.1 to check the claims `newBuild.js` makes about them. The related test files pass (10 files, 489 tests under `src/offline`, `sw`, `worker`, `scripts` and `src/ui/useKeptDraft`).

The code is largely sound. I traced these paths and found no defect:

- The `precacheGuard` and `isAppRoute` logic, and their parity with `namesFile` in the Worker.
- The flush chain in `useKeptDraft.js`, including the failed-write retry, the generation check, the `waitForEnd` ordering against `resumeDraft` after a refused save, and the `CreationPage.jsx` `savePromise` microtask order.
- The `takeNewBuild` lock.
- The deploy gate `scanDist` with `requireWorker`.
- The Worker's `Response` copies for 304 and 307.
- All BarButton and Shell CSS tokens exist.
- `Heading` takes `ref`, `id` and `tabIndex={-1}`.

One real defect remains: the Update button does nothing in a tab the worker does not control yet. It sits in the new-build path (WR-01). Three smaller items follow.

## Warnings

### WR-01: Update is a dead button in a tab the service worker does not control

**File:** `app/src/offline/newBuild.js:89-92` (also `app/sw/sw.js:6-9`, `app/src/offline/newBuild.js:155-168`)
**Issue:** `sw.js` deliberately has no `clients.claim()`, so a tab opened on the first visit is not controlled. A tab opened with a hard reload (Shift-reload) is not controlled either. Such a tab still gets the `waiting` event when a later deploy installs a new worker.

- The `waiting` event fires without `isUpdate` (`workbox-window.dev.mjs:380`, where `_isUpdate = Boolean(navigator.serviceWorker.controller)` is false).
- `register.js` therefore calls `onNeedRefresh`, and `change({ waiting: true })` shows Update.
- On press, `takeOnce` flushes the drafts and posts SKIP_WAITING through `updateWorker(true)`.
- `untilControlledByNew` then waits for `onNeedReload`. That callback only runs from the `controlling` event, and only when `event.isUpdate` is true. In this tab no controller changes, so `controlling` never fires, and `isUpdate` would be false if it did.
- After 10 seconds the result is `'timeout'`. `useNewBuild` resets `busy`, the offer stays, and the maker gets no word. The next press repeats this.
- The new worker does activate, after SKIP_WAITING. Nothing in the page reloads, though, so the tab keeps the old build and offers Update again.

I confirmed this by reading `register.js` and `workbox-window`. The window is narrow (first-visit tab or hard-reload tab left open across a deploy), but the control is shown and cannot work there.

**Fix:** Record at registration whether the page was controlled, for example in `startNewBuildWatch`:

```js
const controlledAtStart = Boolean(globalThis.navigator?.serviceWorker?.controller);
```

When it was not controlled, `takeOnce` should skip `untilControlledByNew`. Post SKIP_WAITING, wait for the registration's `active` worker to change (or for `onRegisteredSW`'s registration to report an `activated` state), run the second flush, then call `reload()`. A reload after activation is controlled by the new build. Alternatively, do not set `waiting` for an uncontrolled page, so no dead Update shows, and let the next open pick the build up. Add a test for the uncontrolled case to `newBuild.test.js`.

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

**File:** `app/src/offline/newBuild.js:112-124`
**Issue:** After `reload()` returns, the lock stays set so a double press does not post twice. If the reload does not happen (a `beforeunload` handler cancels it, or the browser blocks it), the lock holds a resolved `'reloaded'` promise. Every later press returns `'reloaded'` at once, and the button stays busy, because `useNewBuild` only clears `busy` for results other than `'reloaded'`. This is hard to hit today, since nothing in `app/src` registers `beforeunload`.
**Fix:** Clear the lock a few seconds after `reload()` (`setTimeout(() => { if (taking === run) taking = undefined; }, 5000)`), or leave it and record in a comment that `reload()` is assumed to unload the page.

---

_Reviewed: 2026-12-07T14:11:18Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
