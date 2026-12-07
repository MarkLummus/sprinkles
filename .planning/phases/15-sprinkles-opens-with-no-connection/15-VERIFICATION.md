---
phase: 15-sprinkles-opens-with-no-connection
verified: 2026-12-07T14:30:00Z
status: human_needed
score: 5/6 must-haves verified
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
covered_digest: "v4:sha256:963a1bc3d22cfc37dfdee6b3462656050682dd8349770e465394f4b08a618825"
behavior_unverified: 1
overrides_applied: 0
behavior_unverified_items:
  - truth: "With the worker in place the sign-in still completes (criterion 4, first clause)"
    test: "Row 24, check-sign-in-with-the-worker: in the Mac Safari that already has the worker, open /cdn-cgi/access/logout, then /, then /nope.js, sign in, and write where the sign-in returned"
    expected: "Home from the device's copy at /; a sign-in page at /nope.js; after the code, a blank page at /nope.js, not the sign-in page again; /privacy opens"
    why_human: "Only Cloudflare Access can complete a sign-in. The worker's refusal of /cdn-cgi/ and of file addresses is proven locally (routes.test.js, offline walk), but no sign-in on any device ran with the worker already installed (15-SPIKE.md Findings, 'The login's return path never answered with the app page')."
human_verification:
  - test: "Row 17, check-mac-cold-start-offline (Safari on the Mac)"
    expected: "After quitting Safari and turning Wi-Fi off, sprinkl.es opens Home with the recipes; a recipe version, its print page and /privacy open; /nope.js is not Sprinkles; the 'Kept on this device?' words are written on the row"
    why_human: "Real Safari, real sign-in, Wi-Fi off. The walk ran Playwright WebKit and Chrome only."
  - test: "Row 18, check-ipad-tab-cold-start-offline (iPad Safari tab)"
    expected: "With every tab closed and Airplane Mode on, a new tab to sprinkl.es opens Home with the recipes; each route opens; /nope.js is not Sprinkles; the Safari line reads 'Not promised. Safari may clear ... after about a week without use...'"
    why_human: "The iPad, real Safari and Airplane Mode. The spike host showed this on the iPad in chat ('Sprinkles, with recipes'); the production host has not been tried."
  - test: "Row 20, check-ipad-advice-and-home-screen (iPad Safari, then the Home Screen app)"
    expected: "Home's foot link reaches the policy page at 'What stays on this device' with the advice; after Export, Add to Home Screen and Import the Home Screen app shows the recipes, has no advice link on Home, and opens offline in Airplane Mode"
    why_human: "Export, Share, Add to Home Screen, Import and the sign-in inside a Home Screen app are not walkable in a test engine."
  - test: "Row 22, check-ipad-tab-order (iPad hardware Tab)"
    expected: "The ring on Places, Sprinkles, Search, Import, Export (Update between Sprinkles and Search when it shows), then Home's foot links; Return on 'Add Sprinkles to Home Screen' lands the ring on 'What stays on this device'"
    why_human: "iPadOS's hardware Tab. The spike host already showed Update in the Tab order (row 29 step 4); this row covers the bar and Home's foot on sprinkl.es."
  - test: "Row 23, check-update-across-deploys (iPad, sprinkl.es). Waits for the next deploy of a changed build, so it may fall after this phase"
    expected: "A pen holding ink and a second tab survive a real deploy: Update in the bar, 'Updating', reload, the line and the added word back, 'Draft kept. Cancel discards it.', the second tab not reloaded and still offering Update"
    why_human: "Needs a real deploy of a different build to production. Criterion 2's device proof so far is row 29 on the spike host."
  - test: "Row 24, check-sign-in-with-the-worker (Mac Safari). Also closes security threat T-15-28"
    expected: "See behavior_unverified_items"
    why_human: "Real Cloudflare Access login with the worker installed."
---

# Phase 15: Sprinkles opens with no connection - Verification Report

**Phase Goal:** After one visit with a connection, Sprinkles opens on the Mac, the iPad and the iPhone with no connection, offers a new build without ever reloading under the maker, and does what it can to keep the device's storage
**Verified:** 2026-12-07T14:30:00Z
**Status:** human_needed
**Re-verification:** No, initial verification

## Summary

The code delivers the goal. I ran the offline walk, the update walk, the pens walk and both conformance self-tests against the orchestrator's build of main, and ran the offline, worker, script and keep-draft test files. All passed. Nothing in the codebase fails a must-have, and I found no debt marker in any file the phase changed.

Status is `human_needed` because what remains is Mark's: the production device rows 17, 18, 20, 22, 23 and 24, and one truth (the sign-in completing with the worker installed) that only the real login can show. Those items are listed, not counted as passed. The iPhone halves of OFFL-01 and OFFL-03 are device-unverified by Mark's phone deferral. That is a decision, not a gap and not a pass.

I weighed WR-01 (Update is a dead button in a tab the worker does not control). It is a real defect on a narrow path and does not defeat the goal in the normal case. It is a warning, not a gap. Reasoning is under "Code review weighing".

## Goal Achievement

### Observable Truths

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | After one visit, every app route opens from a cold start with no connection, showing the device's own records (criterion 1, OFFL-01) | VERIFIED in WebKit and Chrome; device rows pending | `15-offline-walk.mjs` re-run on the gate build: `WALK PASS 96 checks`. It reads its route list from `router.jsx` by regex, so a route added there joins the walk. Each route opens online, then again with the server really stopped, and Home lists the seeded recipes offline. The worker precaches the app page, the hashed files, the font and the manifest (`gate-build/sw.js`: six urls) and answers an app route with `/index.html` (`sw.js` registerRoute). On the iPad, Mark's spike-host reading: a new tab to try.sprinkl.es with every tab closed and Airplane Mode on gave "Sprinkles, with recipes", and so did the Home Screen app (in chat, 15-SPIKE.md). Mac: Mark's "Pass." on `check-spike-mac`, offline ping threw `TypeError`. Those readings are on the spike host. Production rows 17, 18 and 20 are pending. iPhone: not observed, phone work deferred. |
| 2 | A new build is offered and waits; it never reloads while the maker is working; an open pen or kept draft is there after Update (criterion 2, OFFL-02) | VERIFIED (one edge case, see WR-01) | `sw.js` has no `clients.claim` and its one `skipWaiting` sits inside the SKIP_WAITING message handler (grepped in the built `sw.js`: one `skipWaiting`, none of `clients.claim`). `src/` has no `location.reload` outside `newBuild.js`' default `reload` argument. `takeNewBuild` flushes every kept draft, posts SKIP_WAITING, waits for control, flushes again and reloads only on a true answer. `--update` walk re-run: `WALK PASS 20 checks` in WebKit and Chrome (offered, nothing reloaded while it stood, reload into B, second tab not reloaded, closing every tab starts B). `--pens` walk re-run: `WALK PASS 10 checks` (six pen kinds keep typing across a real reload, a refused write keeps the page and retries, a rebuilt build). Device: Mark's iPad pass on `check-spike-update-with-pen` (spike host): "Draft kept shown", second tab "did not update or reload by itself", Tab reached Update. His step 1 and the return of the line and word are covered by his Pass, not separately written. Production row 23 is pending. |
| 3 | The app asks the browser to keep its storage and shows whether that was granted; in a Safari tab on the iPad or iPhone it tells the maker to add Sprinkles to the Home Screen and says why (criterion 3, OFFL-03) | VERIFIED in WebKit and Chrome; device rows pending | `main.jsx` calls `askToKeepStorage()` on every open, unawaited. `persistence.js` reads `persisted()`, asks `persist()`, reads again, and settles one of four answers. `PrivacyPage.jsx` renders "Kept on this device?" from `storageLineState` with the four sketch-020 sentences, and renders the iPad or iPhone advice only when `isIosSafariTab(readDevice())`. `RecipeList.jsx` shows the foot link to `/privacy#what-stays` only in an iOS Safari tab. The advice words match the 15-SPIKE.md "words that ship" block character for character (read side by side). `15-policy-conform.mjs --selftest`: `CONFORM PASS 1086 elements`. Device: the spike found Safari refuses `persist()` in a tab (false, false, false on Mac and iPad) and grants it in a Home Screen app; the Safari line therefore says "Not promised", as shipped. Rows 18 and 20 will show the page on the iPad. iPhone: not observed, phone work deferred. |
| 4a | A missing file is still reported as missing (criterion 4) | VERIFIED | `isAppRoute` refuses `assets`, `fonts`, `api`, `cdn-cgi`, dot-folders and a single-part path ending in an extension; `routes.test.js` holds it equal to the Worker's `namesFile`. Offline walk: "not answered" for `/nope.js`, `/assets/gone.js`, `/api/x`, `/cdn-cgi/access/authorized` and `/sw.js` in WebKit and Chrome. Row 17 step 4 will show it on the Mac. |
| 4b | A sign-in page is never kept and shown in place of the app (criterion 4) | VERIFIED | `precacheGuard` is added with `addPlugins` and runs on every precache fetch: a cross-origin or non-basic answer, a file of the wrong kind, or an app page without `id="root"` throws and fails the install (`routes.test.js`). Offline walk: "failed install keeps the old worker serving" in both engines. Device: on real Access with the session run out, the worker update check failed with `SecurityError` and the old worker kept serving (15-SPIKE.md, "A worker update after the session has run out"). `/index.html`, `/sw.js` and the manifest carry `no-cache` from the Worker. |
| 4c | The sign-in still completes with the worker in place (criterion 4) | PRESENT_BEHAVIOR_UNVERIFIED | The code that keeps the worker off the sign-in's return path is present, wired and tested locally (`isAppRoute` refuses `/cdn-cgi/`; parity with the Worker). The sign-in itself cannot be run without Cloudflare Access. Every real sign-in so far began and ended at `/`, and none ran with the worker already installed (15-SPIKE.md line 507). Row 24 is the check. Security threat T-15-28 is open on this row. |

**Score:** 5/6 truths verified (1 present, behavior unverified: truth 4c)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/sw/sw.js` | Hand-written worker: precache, guard, app-route navigation, message-only skip | VERIFIED | 35 lines, read in full. Built output holds `createHandlerBoundToURL`, one `skipWaiting` in the message handler, no `clients.claim`. |
| `app/sw/routes.js` | `isAppRoute`, `precacheGuard` | VERIFIED | Read in full; 173-line parity test passes. |
| `app/vite.config.js` | `injectManifest`, `registerType: 'prompt'`, manifest | VERIFIED | Built `manifest.webmanifest` read: name, scope, standalone, white, no icons (decision 12 answer `as-proposed`). |
| `app/src/offline/newBuild.js` | Lifecycle and Update sequence | VERIFIED, one edge defect | See WR-01. |
| `app/src/offline/persistence.js` | Ask and answer | VERIFIED | Read in full. |
| `app/src/offline/safariTab.js` | Safari-tab and iPad detection | VERIFIED | Read in full; pinned against the spike's real user agents in `safariTab.test.js`. |
| `app/src/ui/useNewBuild.js`, `Shell.jsx` | Update in the bar, below 724 left out | VERIFIED | `showUpdate = !below724 && offered`; `BarButton` with `busy`; live region says "Update ready." |
| `app/src/ui/PrivacyPage.jsx`, `RecipeList.jsx` | Storage line, advice, foot link | VERIFIED | Read the relevant blocks. |
| `app/src/ui/useKeptDraft.js` | Durable flush before takeover | VERIFIED | Covered by `useKeptDraft` tests and the pens walk. |
| `app/worker/index.js` | No-cache on `/sw.js`, `/manifest.webmanifest`, `/index.html`; HTML `no-cache, no-transform` | VERIFIED | Lines 12 to 51. |
| `app/spike/`, `deploy-spike.mjs`, `wrangler.spike.jsonc` | Gone (D-02) | VERIFIED gone | `ls` shows no `app/spike` and no `deploy-spike.mjs`. |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `main.jsx` | `startNewBuildWatch(registerSW)` | virtual:pwa-register | WIRED | line 28 |
| `main.jsx` | `askToKeepStorage()` | direct call | WIRED | line 31 |
| `Shell.jsx` | `useNewBuild` -> `takeNewBuild` -> `flushAllKeptDrafts` | `BarButton onClick={take}` | WIRED | `useNewBuild.js` imports both |
| `PrivacyPage.jsx` | `persistence.js` answer | `useSyncExternalStore(subscribeKeptAnswer, keptAnswerSnapshot)` | WIRED | |
| `RecipeList.jsx` | `/privacy#what-stays` | `TextLink` when `isIosSafariTab` | WIRED | line 71; `PrivacyPage` scrolls and focuses the heading on that hash |
| `sw.js` | `routes.js` | `isAppRoute`, `precacheGuard` | WIRED | |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `PrivacyPage` storage line | `answer` | `navigator.storage.persisted()` / `persist()` | Yes, a browser answer, with `no-answer` when missing | FLOWING |
| `Shell` Update | `snapshot.waiting` | workbox-window `waiting` event via `registerSW` `onNeedRefresh` | Yes (update walk: offered only when a build B waits) | FLOWING |
| Offline Home | seeded recipes | IndexedDB through the repository seam | Yes (walk: "home lists the seeded recipes offline") | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Every route offline, WebKit and Chrome | `15-offline-walk.mjs` on the gate build | `WALK PASS 96 checks` | PASS |
| Offer, press, second tab, close-all starts B | `15-offline-walk.mjs --update` | `WALK PASS 20 checks` | PASS |
| Six pens survive a real reload | `15-offline-walk.mjs --pens` | `WALK PASS 10 checks` | PASS |
| Bar with Update against sketch 020 | `15-offer-conform.mjs --selftest` | `CONFORM PASS 124 elements` | PASS |
| Storage line, advice, foot line against sketch 020 | `15-policy-conform.mjs --selftest` | `CONFORM PASS 1086 elements` | PASS |
| Offline, worker, scripts, pwa-config, keep-draft tests | `npx vitest run src/offline sw worker scripts tests/pwa-config.test.js src/ui/useKeptDraft` | 11 files, 506 tests passed | PASS |

I did not re-run the full suite (the orchestrator's gate reports 165 files, 5658 tests) or `15-check.sh`. I did not start vite dev or a second preview.

### Probe Execution

No `probe-*.sh` files exist and the plans declare none. The phase's own check script is `15-check.sh`; its parts were run above. Step 7c: SKIPPED (no declared probes).

### Requirements Coverage

| Requirement | Source Plans | Description | Status | Evidence |
| ----------- | ------------ | ----------- | ------ | -------- |
| OFFL-01 | 15-01, 02, 04, 05, 10, 11 | Every route opens from a cold start with no connection, on the Mac, iPad and iPhone | SATISFIED in code and in WebKit and Chrome; Mac and iPad production rows pending; iPhone device-unverified by decision | Truth 1 |
| OFFL-02 | 15-03, 07, 10, 12, 13 | A new build is offered and waits; never reloads while the maker works | SATISFIED, with WR-01 as a warning on one edge | Truth 2 |
| OFFL-03 | 15-02, 03, 04, 05, 06, 08, 09, 10 | Asks to keep storage and shows the answer; Safari tab on iPad and iPhone is told to add to Home Screen, with the reason | SATISFIED in code and in WebKit and Chrome; iPad rows pending; iPhone device-unverified by decision | Truth 3 |

All three IDs appear in REQUIREMENTS.md (lines 57 to 59) and in the plans' `requirements` fields. No ID is orphaned: REQUIREMENTS.md maps only OFFL-01 to OFFL-03 to Phase 15 (lines 143 to 145). The three checkboxes in REQUIREMENTS.md still read `[ ]` and the traceability table still says Pending; closing them is the orchestrator's step, after Mark's rows.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| (23 files changed by the phase) | - | `TBD`, `FIXME`, `XXX`, `TODO`, `HACK` | none found | The only `PLACEHOLDER` hit is `PLACEHOLDER_HTML` in `deploy-checks.mjs`, a deliberate staged page for the deploy gate. |
| `app/src/offline/newBuild.js` | 89-92, 155-168 | Update shown in a tab the worker does not control; the press times out | Warning (WR-01) | See below. |
| `app/src/ui/useNewBuild.js` | 13-22 | A failed or timed-out Update press says nothing | Info (IN-01) | The offer stands and no work is lost; the maker sees no reason. New words need Mark's approval. |
| `app/src/offline/persistence.js` | 1-7, 60-70 | Header says the ask is "silent"; desktop Firefox may prompt | Info (IN-02) | Cosmetic; the target devices are Safari. |
| `app/src/offline/newBuild.js` | 112-124 | The `taking` lock is not cleared after `'reloaded'` | Info (IN-03) | Only matters if a reload is cancelled; nothing in `app/src` registers `beforeunload`. |
| `app/src/store/db.js` | 98-103 | `blocking()` reloads this tab when another tab opens a newer database version (Phase 9 code, not changed here) | Info, for Phase 16 | A deploy that raises `DB_VERSION` would reload an old-build tab under the maker, outside Update's flush. Phase 15 did not raise it, and the walks never did; STORE-04 and STORE-06 in Phase 16 own that pattern. Not a Phase 15 gap, but "never reloads while the maker is working" holds only for a deploy that leaves the data version alone. |

### Code review weighing: WR-01

I read `newBuild.js`, `vite-plugin-pwa` 2.0.0 `dist/client/build/register.js` and `workbox-window` 7.4.1 (`workbox-window.dev.mjs`). The mechanism the review describes is correct:

- `Workbox._isUpdate` is set once at registration from `navigator.serviceWorker.controller` (line 528). In a tab with no controller it is false.
- The `waiting` event is dispatched without `isUpdate` for such a tab (line 380), and `register.js` calls `onNeedRefresh` anyway, so Update shows.
- `onNeedReload` runs only from the `controlling` event and only if `event.isUpdate` is true (`register.js`). An uncontrolled tab's controller does not change, so `untilControlledByNew` waits its full 10 s and returns `'timeout'`. `useNewBuild` resets the button and says nothing.
- `sw.js` has no `clients.claim()` by design, so a tab opened on the very first visit stays uncontrolled until its next load. A hard reload (Shift-reload) also gives an uncontrolled tab.

Why it is an edge case, not the normal case. Every ordinary open (a typed address, a reload, a link, a Home Screen launch) is a navigation, so the page is controlled and the whole path works. That is the path Mark's iPad rows 26, 28 and 29 ran on the spike host, and the path the update and pens walks run. The dead button needs an uncontrolled tab to coexist with a new worker that is still waiting. By the service-worker activation rule (my reading of the spec, not run in an engine here), a new worker activates on its own when no client is controlled by the old one, so a single uncontrolled tab would not leave a waiting worker at all. A waiting worker needs at least one other controlled tab to hold it. That makes the case: one tab from a first visit or a Shift-reload, kept open across a deploy, with another Sprinkles tab open beside it.

What it does and does not break against the goal's words: "offers a new build without ever reloading under the maker" still holds there (nothing reloads); the offer cannot be taken from that one tab, and the maker's work is untouched. It is a defect (a control shown that cannot work) and should be fixed, but it does not make criterion 2 false. I classify it a WARNING. It is not in `gaps:`, so it does not set `gaps_found`. Mark can have it fixed with `/gsd-quick` (the review's fix: record at registration whether the page was controlled; for an uncontrolled page, post SKIP_WAITING, wait for the registration's active worker to change, flush again, then reload; or do not offer Update to an uncontrolled page; add the uncontrolled case to `newBuild.test.js`). The review disposition file still records all four findings as `open`.

### Human Verification Required

Rows are in `15-device-checks.md`. None is counted as passed.

#### 1. Row 17, check-mac-cold-start-offline

**Test:** In Mac Safari, sign in, reload, open a recipe version, its print page and `/privacy`, open `/nope.js`; quit Safari, turn Wi-Fi off, reopen and repeat the routes; read the "Kept on this device?" block.
**Expected:** Home with recipes offline, each route opens, `/nope.js` is not Sprinkles, the Safari-tab words are written on the row.
**Why human:** Real Safari and a real login; the walk was Playwright.

#### 2. Row 18, check-ipad-tab-cold-start-offline

**Test:** The same on the iPad in a Safari tab, with Airplane Mode.
**Expected:** As row 17.
**Why human:** The iPad. (The spike host passed this in chat; production is untried.)

#### 3. Row 20, check-ipad-advice-and-home-screen

**Test:** Follow the foot link to the advice; Export, Add to Home Screen, Import; open the app, check Home's foot, then open it in Airplane Mode.
**Expected:** The advice, recipes after Import, no foot link in the app, offline open with recipes.
**Why human:** Export, Share, Import and the in-app sign-in are not walkable.

#### 4. Row 22, check-ipad-tab-order

**Test:** Hardware Tab through the bar and Home's foot; Return on the advice link.
**Expected:** The ring order in the row, and arrival at "What stays on this device".
**Why human:** iPadOS hardware Tab.

#### 5. Row 23, check-update-across-deploys

**Test:** A pen holding ink and a second tab, then a deploy of a changed build, then Update.
**Expected:** The line and word return; the second tab waits for its own press.
**Why human:** Needs a real deploy of a different build. It may fall after this phase.

#### 6. Row 24, check-sign-in-with-the-worker

**Test:** Log out through `/cdn-cgi/access/logout`, open `/`, open `/nope.js`, sign in, write where it returned, open `/privacy`.
**Expected:** See `behavior_unverified_items`.
**Why human:** Real Cloudflare Access with the worker installed. Closes threat T-15-28 (15-SECURITY.md: 62 of 63 closed).

#### iPhone, by decision

Rows 19 and 21 and the iPhone halves of OFFL-01 and OFFL-03 are device-unverified because Mark deferred all phone work this milestone. Neither a gap nor a pass. The iPhone advice words are the proposed ones (D-16), built on Mark's `advise` answer and not on an iPhone reading. Detection of an iPhone Safari tab is pinned against user-agent strings in `safariTab.test.js`, not against a device.

### Gaps Summary

No gaps. The code and every automated check support the goal. What stands between this phase and `passed` is Mark's device rows (17, 18, 20, 22, 24 now; 23 after a later deploy), with row 24 also holding the one open security threat. The review's WR-01 is a warning to fix, not a block; IN-01 to IN-03 are info. Production at sprinkl.es runs the build deployed at feec9a53. The app since then differs only by the removal of the spike (`app/spike/`, `deploy-spike*`, the spike seam in `deploy.mjs` and `deploy-checks.mjs`, with their tests); no runtime file under `app/src`, `app/sw` or `app/worker` changed.

---

_Verified: 2026-12-07T14:30:00Z_
_Verifier: Claude (gsd-verifier)_
