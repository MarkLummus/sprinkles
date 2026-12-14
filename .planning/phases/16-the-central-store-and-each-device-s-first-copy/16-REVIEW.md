---
phase: 16-the-central-store-and-each-device-s-first-copy
reviewed: 2026-12-13T21:40:00Z
depth: standard
files_reviewed: 95
files_reviewed_list:
  - app/package.json
  - app/scripts/build-worker-seed.mjs
  - app/scripts/cf.mjs
  - app/scripts/cf.test.mjs
  - app/scripts/deploy-bundle.test.mjs
  - app/scripts/deploy-checks.mjs
  - app/scripts/deploy-checks.test.mjs
  - app/scripts/deploy.mjs
  - app/scripts/deploy.test.mjs
  - app/src/central/client.js
  - app/src/central/client.test.js
  - app/src/central/deviceState.js
  - app/src/central/deviceState.test.js
  - app/src/central/firstCopy.js
  - app/src/central/firstCopy.test.js
  - app/src/domain/dataVersion.js
  - app/src/domain/dataVersion.test.js
  - app/src/domain/firstCopyDrafts.js
  - app/src/domain/firstCopyDrafts.test.js
  - app/src/domain/waiting.js
  - app/src/domain/waiting.test.js
  - app/src/main.jsx
  - app/src/router.jsx
  - app/src/store/db.js
  - app/src/store/db.test.js
  - app/src/store/first-copy.test.js
  - app/src/store/repository.js
  - app/src/store/seed-data-scan.test.js
  - app/src/store/seed.js
  - app/src/store/seed.test.js
  - app/src/styles/shell.css
  - app/src/ui/ComponentsActions.jsx
  - app/src/ui/ComponentsPage.css
  - app/src/ui/ComponentsPage.test.jsx
  - app/src/ui/ComponentsPieces.jsx
  - app/src/ui/DeviceState.jsx
  - app/src/ui/deviceStateContext.js
  - app/src/ui/firstCopyContext.js
  - app/src/ui/FirstCopyPanel.jsx
  - app/src/ui/FirstCopyPanel.test.jsx
  - app/src/ui/library/BarButton.jsx
  - app/src/ui/library/BarList.css
  - app/src/ui/library/BarList.jsx
  - app/src/ui/library/BarList.test.jsx
  - app/src/ui/library/BarStatusItem.css
  - app/src/ui/library/BarStatusItem.jsx
  - app/src/ui/library/BarStatusItem.test.jsx
  - app/src/ui/library/pieces.test.jsx
  - app/src/ui/library/reading-layout-rules.test.js
  - app/src/ui/library/ReadingLayout.css
  - app/src/ui/library/ReadingLayout.jsx
  - app/src/ui/PrivacyPage.jsx
  - app/src/ui/PrivacyPage.test.jsx
  - app/src/ui/Shell.behind.test.jsx
  - app/src/ui/Shell.firstCopy.test.jsx
  - app/src/ui/Shell.flyout.test.jsx
  - app/src/ui/Shell.jsx
  - app/src/ui/Shell.tools.test.jsx
  - app/src/ui/shellUpdate.js
  - app/src/ui/tabindex-scan.test.js
  - app/src/ui/ThisDevicePage.jsx
  - app/src/ui/ThisDevicePage.test.jsx
  - app/src/ui/useBelowDesktop.js
  - app/sw/routes.js
  - app/sw/routes.test.js
  - app/sw/sw.js
  - app/tests/api-contract.js
  - app/tests/db-upgrade-10.test.js
  - app/tests/db-upgrade-11.test.js
  - app/tests/fake-central.js
  - app/tests/fake-central.test.js
  - app/tests/hosting-repo.test.js
  - app/vite.config.js
  - app/vitest.config.js
  - app/worker-dev/index.js
  - app/worker-dev/index.test.js
  - app/worker-dev/wrangler.jsonc
  - app/worker/api.js
  - app/worker/api.workers.test.js
  - app/worker/auth.js
  - app/worker/auth.test.js
  - app/worker/central-scan.test.js
  - app/worker/contract.workers.test.js
  - app/worker/copy.workers.test.js
  - app/worker/dataVersion.js
  - app/worker/index.js
  - app/worker/index.test.js
  - app/worker/index.workers.test.js
  - app/worker/migrations/0001_central.sql
  - app/worker/schema.workers.test.js
  - app/worker/seed-source.test.js
  - app/worker/seed.js
  - app/worker/seed.workers.test.js
  - app/worker/test-setup.js
  - app/wrangler.jsonc
findings:
  critical: 0
  warning: 3
  info: 2
  total: 5
  necessity: 0
status: issues_found
---

# Phase 16: Code Review Report

**Reviewed:** 2026-12-13T21:40:00Z
**Depth:** standard
**Files Reviewed:** 95
**Status:** issues_found

## Summary

Review order followed the brief: the Worker and its auth first, then the device's first copy and store upgrade, then the deploy path, the service worker rules, the Shell and library pieces, and the dev entry. Spent depth in that order. Test files were read for tests that cannot fail, assert the wrong thing, or depend on order or on `app/dist`.

The Worker is sound against what I could prove.
- `auth.js` pins RS256, issuer, audience and required `exp`/`iat`, refuses an empty issuer or audience before any key fetch, and reads no cookie. Error mapping order is right: `JWTExpired` is checked before its parent class.
- `api.js` runs its checks in the documented order. Every statement that touches `records` binds `maker_id`, and `central-scan.test.js` enforces that. The `ROUTES` lookup cannot reach a prototype key because every key starts `/api/`.
- `seed.js` races correctly. Its inserts are guarded by `? > m.seed_rev` in one D1 batch, and the conflict target is named. The three-concurrent-first-requests test passes.
- The migration is minimal and consistent with the queries.

The deploy path also holds up.
- The stage takes only `app/worker/` non-test files from the gated commit. `app/worker-dev` is never staged: `stagedWorkerFiles` filters on the `app/worker/` prefix with a trailing slash, which `app/worker-dev/` does not match.
- The Keychain values are read after the build and bundle steps and never reach a child that does not need them.
- `cf.mjs` refuses before it reads the Keychain, passes no shell, and its single-statement rule is conservative.
- `worker/index.workers.test.js` and the other workerd tests do not depend on `app/dist`. I ran the worker project in a scratch copy with no `dist` folder and it passed. The full worker project (6 files, 97 tests) and the `src/central`, `first-copy`, `waiting`, `firstCopyDrafts`, `auth` and `central-scan` suites pass in place.
- I found no account id, token or email in the phase's diff. The `database_id` and `ACCESS_AUD` in `wrangler.jsonc` are the project's declared exceptions.

I found no BLOCKER. The three warnings are on the device side, in the first-copy hand-off, and one of them is a data-loss exposure that the live build can hit. Nothing in this review rests on the necessity rubric (read at standard depth; no necessity findings).

## Warnings

### WR-01: Start's reload and Sign in's navigation take the page's own pathname as a URL, so a `//host` path leaves the origin

**File:** `app/src/main.jsx:73-76`, `app/src/ui/FirstCopyPanel.jsx:115-120`, `app/src/ui/FirstCopyPanel.jsx:165`, `app/src/ui/FirstCopyPanel.jsx:274-277`
**Issue:** `main.jsx` builds `openedAt` as `window.location.pathname + search + hash`. On a device with no copy, Start calls `reload(openedAt)`, which is `window.location.replace(url)`. Sign in calls `navigate(withSignin(panelAddress))`, which is `window.location.assign(url)`. If the opened address is `https://sprinkl.es//other.example/x`, `pathname` is `//other.example/x`. A scheme-relative string passed to `replace` or `assign` navigates to `other.example`.

The Worker serves the app page for that path. `namesFile` filters empty segments, and a two-segment path has no file extension on its first part, so it falls through to `/`. Whether Cloudflare's edge merges the slashes before the Worker sees them I could not check from the repo. If it does, this is closed at the edge; if it does not, a crafted link plus pressing Start (or Sign in) is an open redirect for a signed-in maker. The same raw `pathname` also feeds `withoutSignin(openedAt)`.

**Fix:** Resolve against the origin and refuse anything that leaves it, in one helper both call sites use. `main.jsx` can pass `openedAt` through it, and so can the `reload` and `navigate` defaults:
```js
// Keeps only a same-origin path, search and hash; anything else becomes '/'.
export function sameOriginAddress(address, base = window.location.origin) {
  try {
    const url = new URL(address, base);
    return url.origin === base ? url.pathname.replace(/^\/{2,}/, '/') + url.search + url.hash : '/';
  } catch {
    return '/';
  }
}
```
Add a test that `//other.example/x` becomes `/other.example/x` (or `/`), and that Start's `reload` is never handed a string beginning `//`.

### WR-02: Start does not reload when the opened address carries a fragment, so the replaced store is never re-read

**File:** `app/src/ui/FirstCopyPanel.jsx:273-278`, `app/src/main.jsx:73-76`
**Issue:** The comment on Start says it "loads the address first opened afresh, so the catalog, the kept draft names and every page's lists are read from the replaced store". That holds only when `openedAt` differs from the current URL, or has no fragment. `window.location.replace(url)` to the URL the document is already at, with a non-null fragment, is a fragment navigation per the HTML navigation algorithm, not a reload. A device that first opened at `https://sprinkl.es/notebook#top` and sits on the panel at that address will, on Start, call `markJoined()` (flipping the Shell to the full chrome) and then fail to reload.

The page then runs with:
- the catalog and lists read before the copy,
- no `DeviceStateProvider` (it is mounted at boot only when `joined` was true),
- the recipes, versions and batches the copy just wrote not reflected until a manual reload.

The injected `reload` in `FirstCopyPanel.test.jsx` hides this, because the test never exercises the real `location.replace`.

**Fix:** Do not depend on `replace` semantics for a reload. Either drop the fragment from the address you replace to and restore it afterward, or force a real reload when the address is unchanged:
```js
reload = (url) => {
  const target = new URL(url, window.location.href);
  if (target.href === window.location.href) window.location.reload();
  else window.location.replace(url);
},
```
Add a test for an `openedAt` with a hash that asserts a real reload is requested.

### WR-03: The first copy starts on its own and replaces the device's records with no in-app chance to export them first

**File:** `app/src/ui/FirstCopyPanel.jsx:233-235`, `app/src/ui/Shell.jsx` (the `noCopy` branches), `app/src/store/repository.js:615-641`
**Issue:** `FirstCopyPanel` calls `start()` in an effect on mount, so the copy begins the moment the page opens on a device with no sync row. `applyFirstCopy` then clears `recipes`, `versions`, `batches` and `syncMeta` and writes the central copy. While the panel stands, the Shell leaves out the nav, Import and Export (`noCopy`). Phase 16 has no write path to the central store, so anything the device holds that the central copy lacks is destroyed with no way back.

That is exactly the state of a device that ran the Phase 15 build on `sprinkl.es` and kept real batches: it upgrades from DB 10 to 11, has `joined = false`, and loses its records on the first load. The panel's body says "They take the place of what it held before", but the copy has already begun, and there is no Export button on the page. `CLAUDE.md` and the engineering notes carry this as a process rule ("first Save-capable build needs an export first"), not as a guard in the app. The decision to replace (decision 4) is not in question here. The gap is that nothing in the app stops a run on a device that holds records.

**Fix:** Before `start()` runs the copy, have the provider check whether the device holds any recipe, version or batch (one `repository` read). If it does, stop at a state that offers Export and a deliberate "Replace with my copy" press, and run the copy only after that press. If the project would rather keep the process-only answer, record that decision next to `applyFirstCopy` and add a test that pins "a device holding records still copies without asking", so the choice is visible to the next reader.

## Info

### IN-01: A 403 body names why the sign-in failed, against the module's own "reveals nothing" claim

**File:** `app/worker/api.js:95`, `app/worker/auth.js:3-6`
**Issue:** `auth.js` says a refusal is "a word, never the token or the email, so the caller can say why in a body that reveals nothing". The 403 body is `{ error: 'signin', reason }`, and `reason` takes `config`, `keys`, `issuer`, `audience`, `expired`, `claims`, `email` or `signature`. Anyone who reaches the Worker with a bad token learns whether the deploy is misconfigured (`config`, `keys`) and which claim failed. Access sits in front, so only a request that already holds a validly shaped but wrong token gets here, and the exposure is small. The contract (`api-contract.js`, `SIGNIN_REASONS`) pins these words, so changing it is a decision, not a quick fix.
**Fix:** Either leave the words in and reword the comment ("reveals no token or email"), or send `reason` only for `expired` (the one a client can act on) and `signin` for the rest. If the second, update `SIGNIN_REASONS` and the contract tests with it.

### IN-02: `countWaiting` counts a record as waiting when only an `undefined`-valued key separates it from its base

**File:** `app/src/domain/waiting.js:9-17`
**Issue:** The bases are parsed from the central copy's JSON, which never carries a key whose value is `undefined`. A record the app has saved since can carry such a key, because IndexedDB's structured clone keeps `undefined`. `sameBody` compares `Object.keys(a).length` with `Object.keys(b).length`, so `{ id, parentVersionId: undefined }` is "different" from `{ id }` and the record counts as waiting even though its meaning is unchanged. The effect is an over-count in the bar's "N waiting", not a lost record.
**Fix:** Compare after dropping `undefined` values, for example compare `JSON.parse(JSON.stringify(body))` with the base. Add a test with a record that differs only by an `undefined` key.

---

_Reviewed: 2026-12-13T21:40:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
