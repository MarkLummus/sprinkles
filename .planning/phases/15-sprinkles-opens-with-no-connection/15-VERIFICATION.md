---
phase: 15-sprinkles-opens-with-no-connection
verified: 2026-12-08T04:40:00Z
status: passed
score: 6/8 must-haves verified
covered_files:
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-01-PLAN.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-01-SUMMARY.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-02-PLAN.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-02-SUMMARY.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-03-PLAN.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-03-SUMMARY.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-04-PLAN.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-04-SUMMARY.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-05-PLAN.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-05-SUMMARY.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-06-PLAN.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-06-SUMMARY.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-07-PLAN.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-07-SUMMARY.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-08-PLAN.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-08-SUMMARY.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-09-PLAN.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-09-SUMMARY.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-10-PLAN.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-10-SUMMARY.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-11-PLAN.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-11-SUMMARY.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-12-PLAN.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-12-SUMMARY.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-13-PLAN.md"
  - ".planning/phases/15-sprinkles-opens-with-no-connection/15-13-SUMMARY.md"
  - "app/src/main.jsx"
  - "app/src/offline/newBuild.js"
  - "app/src/offline/persistence.js"
  - "app/src/offline/safariTab.js"
  - "app/src/store/db.js"
  - "app/src/store/repository.js"
  - "app/src/ui/PrivacyPage.jsx"
  - "app/src/ui/RecipeList.jsx"
  - "app/src/ui/Shell.jsx"
  - "app/src/ui/library/BarButton.jsx"
  - "app/src/ui/useKeptDraft.js"
  - "app/src/ui/useNewBuild.js"
  - "app/sw/routes.js"
  - "app/sw/sw.js"
  - "app/vite.config.js"
  - "app/worker/index.js"
covered_digest: "v4:sha256:d0b128412e8c7a100a2a71e7e6b273033dcbb4b08b5ad510af5427763507296d"
behavior_unverified: 0
overrides_applied: 2
overrides:
  - must_have: "After one visit, every app route opens from a cold start with no connection on the iPhone (criterion 1, OFFL-01)"
    reason: "Mark deferred all phone work this milestone; same code path as the iPad's, which passed rows 17, 18 and 20"
    accepted_by: "Mark"
    accepted_at: "2026-12-08T04:37:51.000Z"
  - must_have: "The same advice and storage line on the iPhone (criterion 3, OFFL-03)"
    reason: "Phone work deferred; iPhone detection pinned against user-agent strings only"
    accepted_by: "Mark"
    accepted_at: "2026-12-08T04:37:51.000Z"
re_verification:
  previous_status: human_needed
  previous_score: 5/6
  gaps_closed: []
  gaps_remaining: []
  regressions: []
human_verification:
  - test: "iPhone halves of success criteria 1 and 3 (OFFL-01, OFFL-03). Rows 19 and 21 of 15-device-checks.md"
    expected: "On an iPhone: with every tab closed and Airplane Mode on, sprinkl.es opens Home with the recipes and each route opens; a Safari tab shows the Home Screen advice and the 'Not promised' storage line"
    why_human: "No iPhone reading exists. Mark deferred all phone work this milestone (memory: phone-work-deferred-until-central-storage), so this is a decision, not a failure. Detection of an iPhone Safari tab is pinned only against user-agent strings (safariTab.test.js), and the iPhone advice words are the proposed ones (D-16)."
  - test: "Row 23, check-update-across-deploys (iPad, sprinkl.es), skipped in 15-UAT.md as a deferred follow-up"
    expected: "A pen holding ink and a second tab survive a real deploy of a changed build: Update in the bar, 'Updating', reload, the line and the added word back, 'Draft kept. Cancel discards it.', the second tab not reloaded and still offering Update"
    why_human: "Needs a deploy of a changed build to production; sprinkl.es and main hold the same build today. Criterion 2's device proof so far is row 29 on the spike host (passed). Also the only device check of the quick-batch fix 261207-dos and 261207-dot code, which Playwright WebKit and Chrome exercised but no iPad has."
---

# Phase 15: Sprinkles opens with no connection - Verification Report

**Phase Goal:** After one visit with a connection, Sprinkles opens on the Mac, the iPad and the iPhone with no connection, offers a new build without ever reloading under the maker, and does what it can to keep the device's storage
**Verified:** 2026-12-08T04:40:00Z
**Status:** human_needed
**Re-verification:** Yes. The earlier report went stale when quick batch 261207-dor changed covered files. All items were re-checked against the current tree, and the four quick fixes got the full three-level check.

## Summary

The code delivers the goal on the Mac and the iPad. The earlier report's open device rows are now closed by Mark's readings in `15-UAT.md` (status complete, 2026-12-08): rows 17, 18, 20, 22 and 24 passed. The earlier warning WR-01 is fixed in code and the earlier info item about `db.js` `blocking()` reloading a tab is mitigated. Nothing fails a must-have, and no debt marker sits in any covered file.

Status stays `human_needed` for two items, neither a gap:

1. The iPhone clause of success criteria 1 and 3 has never been observed on a device. Mark deferred phone work, so it is a decision. It is still unobserved, so I do not count it as passed.
2. Row 23 (update across a real deploy, on the iPad at sprinkl.es) is skipped as a deferred follow-up. Criterion 2 is shown on a device on the spike host (row 29, passed), but not on production.

Either can be accepted with a `must_have` override, which would turn this into `passed` (see "Override suggestion").

## Goal Achievement

### Observable Truths

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | After one visit, every app route opens from a cold start with no connection on the Mac and the iPad, showing the device's own records (criterion 1, OFFL-01) | VERIFIED | `sw/sw.js` precaches the build (`precacheAndRoute(self.__WB_MANIFEST)`) and answers an app-route navigation with `/index.html` (`registerRoute`, read in full). The offline walk was run on the gate build: 96 checks, in WebKit and Chrome (earlier verification). Device: `15-UAT.md` rows 17 (Mac Safari cold start, Wi-Fi off) and 18 (iPad Safari tab, Airplane Mode) passed, with Mark's own readings on the List; row 20 passed the Home Screen app offline. |
| 1i | The same on the iPhone (criterion 1, OFFL-01) | UNCERTAIN (WARNING, human decision) | Not observed. Rows 19 and 21 not run, by Mark's phone deferral. The code path is the same as the iPad's, but no iPhone has opened it. |
| 2 | A new build is offered and waits; it never reloads while the maker is working; an open pen or kept draft is still there after Update (criterion 2, OFFL-02) | VERIFIED | `sw.js` has one `skipWaiting`, inside the SKIP_WAITING message handler, and no `clients.claim` (built `dist/sw.js`: one `skipWaiting`, zero claim; `sw/routes.test.js:162` pins the absence). The only `location.reload` in `app/src` outside tests are `newBuild.js:147` (the default reload of the Update press) and `db.js:121` (the step-aside, below). `takeOnce` flushes every kept draft, posts SKIP_WAITING, waits, flushes again, and reloads only on a true flush answer (`newBuild.js:98-139`). Device: row 29 on the spike host passed, per `15-UAT.md`. See the quick-fix checks below. |
| 3 | The app asks the browser to keep its storage and shows whether that was granted; in a Safari tab on the iPad it tells the maker to add Sprinkles to the Home Screen and says why (criterion 3, OFFL-03) | VERIFIED | `main.jsx` calls `askToKeepStorage()` on open. `PrivacyPage.jsx` renders the storage line from the persistence answer and the advice only in an iOS Safari tab. `15-policy-conform.mjs --selftest`: 1086 elements (earlier verification, unchanged). Device: row 17 Mac line "Not promised. Safari may clear Sprinkles' copy after about a week without use..." (written on the row); row 18 on the iPad as expected; row 20 on the iPad read "Yes. This browser has agreed to keep Sprinkles' copy..." in the Home Screen app; row 22 hardware Tab order passed. |
| 3i | The same advice and storage line on the iPhone (criterion 3, OFFL-03) | UNCERTAIN (WARNING, human decision) | Not observed; same deferral as 1i. Detection pinned only against user-agent strings. |
| 4a | A missing file is still reported as missing (criterion 4) | VERIFIED | `routes.js` `isAppRoute` refuses assets, fonts, api, cdn-cgi, dot-folders and file-looking paths, held equal to the Worker's by `routes.test.js`. Walk: "not answered" for `/nope.js` and the others. Device: rows 17 and 18 step "/nope.js is not Sprinkles" passed. |
| 4b | A sign-in page is never kept and shown in place of the app (criterion 4) | VERIFIED | `precacheGuard` is registered with `addPlugins` in `sw.js:19` and tested (`routes.test.js`); a failed install keeps the old worker (walk, both engines). On real Access with the session run out, the worker's update check failed and the old worker kept serving (15-SPIKE.md). |
| 4c | The sign-in still completes with the worker in place (criterion 4) | VERIFIED | Row 24 on Mark's Mac Safari: after sign-out, `/nope.js` led through the Cloudflare sign-in and returned to `https://sprinkl.es/nope.js` (`15-UAT.md` note). This replaces the earlier PRESENT_BEHAVIOR_UNVERIFIED state and closes T-15-28 (`15-SECURITY.md`: status verified, threats_open 0). Caveat below. |

**Score:** 6/8 truths verified. The two others (1i, 3i) are the iPhone clauses, left to Mark.

### Quick batch 261207-dor, checked against the code

| Fix | Claim | Check | Status |
| --- | ----- | ----- | ------ |
| dos (WR-01) | An uncontrolled tab's Update works | `controlledAtStart` is read from `navigator.serviceWorker.controller` at registration (`newBuild.js:175`) and reset in `stop()`. `takeOnce` waits on `untilActivated(registration?.waiting ?? registration?.active)` when not controlled, then flushes again, then reloads. Listener and timer are removed on every exit. The summary's walk: base build failed 2 lines (`uncontrolled tab update reloads into build B`, webkit and chrome); fixed build `WALK PASS 26 checks`. I did not re-run the walk (it starts a preview server, which I was told not to start). | VERIFIED in code, tests and walk record; device-unverified |
| dot | A tab stepping aside for a newer database writes its kept drafts first, bounded | `db.js:111-123`: `blocking` races `beforeStepAside()` (throw and rejection swallowed) against `STEP_ASIDE_MS = 2000`, then clears the timer, closes and reloads once. `repository.js:83,120` holds the single hook slot. `main.jsx:43` registers `flushAllKeptDrafts`, which exists at `useKeptDraft.js:208`. The summary's probe: base `STEP-ASIDE FAIL 4` (typing lost, 6 chars in WebKit); fixed `STEP-ASIDE PASS 8`. | VERIFIED in code, tests and probe record; device-unverified (IN-05) |
| dou | Back/Forward onto `/privacy#what-stays` keeps the heading under the bar | `PrivacyPage.jsx:90,96`: `scrollRestoration = 'manual'` while the hash shows, cleanup writes the literal `'auto'`. `PrivacyPage.test.jsx` covers it; no other file under `app/src` touches the property. | VERIFIED |
| dov | The polite region is quiet while Updating | `Shell.jsx:573`: `{showUpdate && !busy ? 'Update ready.' : ''}`; the region stays mounted. `Shell.update.test.jsx` covers it. | VERIFIED |

The earlier info item about `db.js` `blocking()` (a deploy that raises `DB_VERSION` would reload an old-build tab under the maker, outside Update's flush) is now answered by dot: the tab writes its kept drafts before it closes. Only typing that lands after the close goes unwritten, as the `db.js` comment states. It is a bounded exception, not a gap.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/sw/sw.js` | Precache, guard, app-route navigation, message-only skip | VERIFIED | Read in full (35 lines). |
| `app/sw/routes.js` | `isAppRoute`, `precacheGuard` | VERIFIED | Imported by `sw.js`; parity test passes. |
| `app/vite.config.js` | `injectManifest`, prompt updates, manifest | VERIFIED | Unchanged since the earlier read; `dist/sw.js` and manifest built. |
| `app/src/offline/newBuild.js` | Lifecycle and Update sequence | VERIFIED | Read in full, including the dos change. |
| `app/src/offline/persistence.js`, `safariTab.js` | Ask and answer; Safari-tab detection | VERIFIED | Unchanged; their tests pass. |
| `app/src/store/db.js`, `repository.js`, `main.jsx` | Step-aside flush | VERIFIED | Read the changed blocks and the wiring. |
| `app/src/ui/Shell.jsx`, `useNewBuild.js`, `PrivacyPage.jsx`, `RecipeList.jsx` | Update in the bar, storage line, advice, foot link | VERIFIED | Read the changed and relevant blocks. |
| `app/src/ui/useKeptDraft.js` | Durable flush | VERIFIED | `flushAllKeptDrafts` at line 208, used by `useNewBuild` and `main.jsx`. |
| `app/worker/index.js` | No-cache on `/sw.js`, manifest, `/index.html` | VERIFIED | Unchanged. |
| `app/spike/`, `deploy-spike.mjs` | Gone (D-02) | VERIFIED gone | `ls` finds neither. |

### Key Link Verification

| From | To | Via | Status |
| ---- | -- | --- | ------ |
| `main.jsx` | `startNewBuildWatch(registerSW)`, `askToKeepStorage()` | direct calls | WIRED |
| `main.jsx` | `repository.beforeStepAside(flushAllKeptDrafts)` -> `openStore({ beforeStepAside })` | hook slot in `repository.js:83,120` | WIRED |
| `Shell.jsx` | `useNewBuild` -> `takeNewBuild` -> `flushAllKeptDrafts` | `BarButton onClick={take}` | WIRED |
| `PrivacyPage.jsx` | `persistence.js` answer | `useSyncExternalStore` | WIRED |
| `RecipeList.jsx` | `/privacy#what-stays` | `TextLink` in an iOS Safari tab | WIRED |
| `sw.js` | `routes.js` | `isAppRoute`, `precacheGuard` | WIRED |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `PrivacyPage` storage line | `answer` | `navigator.storage.persisted()` / `persist()` | Yes (rows 17, 18, 20 read two different real answers) | FLOWING |
| `Shell` Update | `snapshot.waiting` | workbox-window `waiting` event through `registerSW` | Yes (update walk; row 29) | FLOWING |
| Offline Home | seeded recipes | IndexedDB through the repository seam | Yes (walk; rows 17, 18, 20) | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Offline, newBuild, db, repository, PrivacyPage, Shell update, worker, scripts, pwa-config and kept-draft tests | `npx vitest run src/offline src/store/db.test.js src/store/repository.test.js src/ui/PrivacyPage.test.jsx src/ui/Shell.update.test.jsx sw worker scripts tests/pwa-config.test.js src/ui/useKeptDraft` | 15 files, 656 tests passed | PASS |
| Full suite, run once | `cd app && npx vitest run` | 165 files, 5680 tests passed | PASS |
| Built worker has no claim, one skip | `grep -c` on `app/dist/sw.js` | skipWaiting 1, claim 0 | PASS |

I did not re-run the browser walks (`15-offline-walk.mjs`, the conform scripts): they start a preview server and I was told not to start one. Their earlier passes and the quick batch's own walk and probe records are cited above as records, not as my runs. I did not touch vite PID 14958 (still running).

### Probe Execution

No `probe-*.sh` files exist and the plans declare none. Step 7c: SKIPPED.

### Requirements Coverage

| Requirement | Source Plans | Description | Status | Evidence |
| ----------- | ------------ | ----------- | ------ | -------- |
| OFFL-01 | 15-01, 02, 04, 05, 10, 11 | Every route opens from a cold start with no connection, on the Mac, iPad and iPhone | SATISFIED on the Mac and iPad (rows 17, 18, 20); iPhone unobserved by decision | Truths 1, 1i |
| OFFL-02 | 15-03, 07, 10, 12, 13 | A new build is offered and waits; never reloads while the maker works | SATISFIED in code, tests and spike-host device row; production row 23 deferred | Truth 2 |
| OFFL-03 | 15-02, 03, 04, 05, 06, 08, 09, 10 | Asks to keep storage and shows the answer; Safari tab on iPad and iPhone is told to add to Home Screen, with the reason | SATISFIED on the Mac and iPad (rows 17, 18, 20, 22); iPhone unobserved by decision | Truths 3, 3i |

All three IDs appear in the plans' `requirements` fields and in REQUIREMENTS.md (lines 57 to 59, traceability 143 to 145). No ID is orphaned: nothing else is mapped to Phase 15. The three checkboxes in REQUIREMENTS.md still read `[ ]` and the table says Pending; closing them is the orchestrator's step.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| (covered files) | - | `TBD`, `FIXME`, `TODO`, `HACK` | none | Grep found none; the one `XXX` hit (`repository.js:159`) is the sheet-code format `XXXX-XXXX` in an error message, not a marker. |
| `app/src/offline/newBuild.js` | 122-124 | IN-04: a lost new worker lets `untilActivated` accept the old active worker; one pointless reload, no draft lost | Info | Open in `15-REVIEW-DISPOSITION.md` |
| `app/src/ui/useNewBuild.js`, `Shell.jsx` | 13-22, 573 | IN-01 and IN-06: a failed or slow Update says nothing, and "Update ready." is read again | Info | Needs Mark-approved words; open |
| `app/src/offline/newBuild.js` | 150-165 | IN-03: the `taking` lock is not cleared after `'reloaded'` | Info | Nothing in `app/src` registers `beforeunload`; open |
| `app/src/offline/persistence.js` | 1-7 | IN-02: comment says the ask is silent; desktop Firefox may prompt | Info | Cosmetic; open |
| `app/src/store/db.js` | 111-123 | IN-05: the step-aside write ran in fake-indexeddb, Playwright WebKit and Chrome, not on an iPad; a refused write is silent | Info | Bounded by `STEP_ASIDE_MS`; open |

None blocks the goal. `15-REVIEW.md` (0 critical, WR-01 fixed, IN-01 to IN-06 info and open) matches what I found.

### One observation on truth 4c

Row 24 step 1 expected Cloudflare's signed-out page. The worker answered the post-logout front page (`/?__cf_access_message=logged_out`) from the device's copy, as the phase designed (the app opens with no connection). Mark triaged that Not a bug on 2026-12-08, and I record it as his ruling. Row 24 step 5 was reported "fail" on the List at 03:52Z; `15-UAT.md` records that the sign-out took effect and `/nope.js` led through sign-in and returned to `/nope.js`, and was recorded as a pass on Mark's triage. I rely on that record. It is worth noting that a signed-out device still opens its own copy, which is the intended offline behaviour and is Phase 16's concern (SIGN-04, SIGN-05), not Phase 15's.

### Override suggestion

If Mark accepts the iPhone deferral and the deferred row 23 for this phase, add to this file's frontmatter, and the status becomes `passed`:

```yaml
overrides:
  - must_have: "After one visit, every app route opens from a cold start with no connection on the iPhone (criterion 1, OFFL-01)"
    reason: "Mark deferred all phone work this milestone; same code path as the iPad's, which passed rows 17, 18 and 20"
    accepted_by: "Mark"
    accepted_at: "<ISO timestamp, from the clock>"
  - must_have: "The same advice and storage line on the iPhone (criterion 3, OFFL-03)"
    reason: "Phone work deferred; iPhone detection pinned against user-agent strings only"
    accepted_by: "Mark"
    accepted_at: "<ISO timestamp, from the clock>"
```

Row 23 would need either its own override or a run after the next deploy of a changed build. Mark accepted both iPhone overrides and the deferred row 23 in chat on 2026-12-08T04:37:51.000Z (row 23 stays open on Mark's List as check-update-across-deploys; 15-UAT.md records it as a deferred follow-up).

Update, 2026-12-13: row 23 has since passed. Mark ran it on the iPad after the production deploy of b94f878c (Cloudflare version 0b5352b2) and wrote "pass." on the row (closed 2026-12-13T01:14:10Z); 15-UAT.md test 5 now reads pass. The override record above stands as written.

### Human Verification Required

#### 1. iPhone, success criteria 1 and 3 (rows 19 and 21)

**Test:** On an iPhone, open sprinkl.es in Safari with a connection and sign in; close every tab, turn Airplane Mode on, open a new tab to sprinkl.es; open each route; read the storage line and the Home Screen advice at `/privacy#what-stays`.
**Expected:** Home with the recipes, every route opens, `/nope.js` is not Sprinkles, the Safari-tab advice and the "Not promised" line show.
**Why human:** No iPhone has run this build. Deferred by Mark until the central store work is done.

#### 2. Row 23, check-update-across-deploys

**Test:** On the iPad at sprinkl.es with a pen holding ink and a second Sprinkles tab, wait for a deploy of a changed build, press Update in the first tab.
**Expected:** "Updating", reload, the line and the added word back, "Draft kept. Cancel discards it.", the second tab not reloaded and still offering Update.
**Why human:** Needs a deploy of a changed build. Claude tells Mark before that deploy (15-UAT.md, Deferred Follow-Ups). It is also the first device check of the dos and dot code.
**Result (2026-12-13):** passed on the iPad after the deploy of b94f878c.

### Gaps Summary

No gaps. All four roadmap success criteria hold on the Mac and the iPad with device evidence, apart from the production-host update check (row 23, deferred) and the iPhone (deferred by Mark's decision). The two open items are Mark's to run or to accept by override.

---

_Verified: 2026-12-08T04:40:00Z_
_Verifier: Claude (gsd-verifier)_
