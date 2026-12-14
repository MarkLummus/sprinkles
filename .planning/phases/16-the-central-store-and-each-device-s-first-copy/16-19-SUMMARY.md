---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 19
subsystem: testing
tags: [conformance, playwright-webkit, chrome, first-copy, sign-in-hop, service-worker, dev-entry, boards]
status: complete

requires:
  - phase: 16-10
    provides: the build switch, the panel (Working, Ready) and the D-14 bar
  - phase: 16-11
    provides: 16-behind-conform.mjs, the nearest working example (dev entry, build B, board cells read by one function)
  - phase: 16-17
    provides: the other ends (Couldn't finish, No connection, Sign in again, Update needed, D-10 Ready) and the policy page before the copy
  - phase: 16-18
    provides: routeApi (split, holdPage, stopOnPage, offline, tooOld), the dev entry with DEV_SIGNED_OUT and DEV_DATA_VERSION, startServer's dev option
provides:
  - "16-copy-conform.mjs: the panel and its bar held to R4_Copy and R4_CopyMore in WebKit and Chrome, every state the app can reach"
  - "D-13's sign-in hop and the sign-in return rule walked through a live service worker in both engines"
affects: [16-15, 16-20]

requirements-completed: [SYNC-01, POLICY-03]

plan_head_before: e78a98b4e2565951b7819981bafba9aa841b6725
plan_head_after: c36012f513deac206af8a4f736bd5c2f0257cda7
actuals:
  tokens: 8140   # chars/4 over the realized diff (32543 chars)
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns:
    - "one in-page measuring function for the board cell and the built page, flattened into named keys and compared key by key, so a key either side lacks is a FAIL line"
    - "Tab order walked from a throwaway span put first in the body, so the walk begins before the bar and not at the title; the document's own tabbable list is compared as well"
    - "Sign in again made real by filling the service worker's precache from /privacy (no panel mounts there), then restarting the dev entry as DEV_SIGNED_OUT: the first request answers a real 302 in either engine"

key-files:
  created:
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-copy-conform.mjs
  modified: []

key-decisions:
  - "Both tasks went into one commit: the script is one file, written whole, and Task 2's groups share Task 1's measuring function, boards and helpers"
  - "--selftest runs the Working group only (then plants a 1px move of the wordmark); 15-offer-conform.mjs and 16-behind-conform.mjs run everything again. The plan states the planted FAIL and the CONFORM PASS line, both held"
  - "The count's width is skipped with its text (both are the fixture's 39 against the board's 340); its box left and top, height, face, size, weight and colour are held"
  - "The policy page's 'no Home Screen advice' line checks for the advice's own words, not 'Home Screen': the page's step 3 says 'If Sprinkles is on a Home Screen, delete it there too.' on the board and in the app alike, and the advice itself shows only in an iPad or iPhone Safari tab"

coverage:
  - id: D1
    description: "Working with its count ('20 of 39' with page 2 held), its D-14 bar and its Tab order, held to R4_Copy copy1 and R4_CopyMore copyA, in WebKit and Chrome; the count's width is a declared SKIP"
    requirement: SYNC-01
    verification:
      - kind: e2e
        ref: "node 16-copy-conform.mjs: PASS working lines (438 per engine), SKIP working count-width, PASS working hold, PASS working-tab hold, CONFORM PASS 3806 checks"
        status: pass
    human_judgment: false
  - id: D2
    description: "Ready as drawn with a real active worker (dev entry), Couldn't finish, No connection, Too old with Update (dev entry ahead, then build B) and Too old before the new build arrived, each held to its board cell with its Tab order, in both engines; D-10's Ready as a measured line of its words"
    requirement: SYNC-01
    verification:
      - kind: e2e
        ref: "node 16-copy-conform.mjs: PASS ready, stopped, no-connection, too-old-update, too-old-waiting lines in both engines; PASS D-10 Ready with no worker"
        status: pass
    human_judgment: false
  - id: D3
    description: "Sign in again (D-13) held to its cell, then pressed through the real service worker to /cdn-cgi/access/login titled Dev sign-in; with the dev entry stopped, Sign in turns the panel to No connection and the address does not change; the device held no syncState row before the signed-out reload"
    requirement: SYNC-01
    verification:
      - kind: e2e
        ref: "node 16-copy-conform.mjs: PASS sign-in-again no-syncstate, hop address, hop title, offline lines, in WebKit and Chrome"
        status: pass
    human_judgment: true
    rationale: "Playwright on the Mac, a dev stand-in for Access: a real lapsed Access session on the iPad is plan 16-15's row"
  - id: D4
    description: "The policy page under the panel's bar (D-11): Back, the Page title, the date and lead held to pol1; one titled block 'Kept on this device?'; Back reads Back and returns to Working's title at the same count; released within 15000 ms"
    requirement: POLICY-03
    verification:
      - kind: e2e
        ref: "node 16-copy-conform.mjs: PASS policy lines (235 per engine), PASS policy hold 374 ms (webkit), 397 ms (chrome)"
        status: pass
    human_judgment: true
    rationale: "The Home Screen advice shows only in an iPad or iPhone Safari tab, so on the Mac the line proves only that its words are not on the page; the rule for the tab is plan 16-17's jsdom test"
  - id: D5
    description: "The script's own power to fail: a 1px move of the wordmark is reported in both engines (--selftest), and the boards are left as they were"
    verification:
      - kind: e2e
        ref: "node 16-copy-conform.mjs --selftest: CONFORM PASS 876 checks; git status --porcelain -- .planning/sketches is empty"
        status: pass
    human_judgment: false

completed: 2026-12-14
duration: 55min
---

# Phase 16 Plan 19: Getting your copy held to its two boards Summary

**16-copy-conform.mjs measures the built panel and its wordmark-only bar side by side with R4_Copy and R4_CopyMore in WebKit and Chrome, in every state the app can reach, and the app matches both boards: CONFORM PASS 3806 checks, no difference to route.**

## Performance

- **Duration:** about 55 min
- **Completed:** 2026-12-14T00:12Z
- **Tasks:** 2 (Task 1 tracer, Task 2 auto), one commit
- **Files:** 1 created (`16-copy-conform.mjs`), nothing under `app/` or `.planning/sketches/` touched

## Accomplishments

- **One measuring function for the board and the app.** The board cell (`[data-measure="copy1"]` and the rest) and the built `body` are read by the same in-page function: the bar (height, lead box, the wordmark's element and words box and style, tools, Update), Places and the wordmark link counted, the panel (title, line, count, each action: tag, words, element box, words box, computed style), and for the policy page the Back link (box and words), the Page title, date, lead and the titled blocks. Both are flattened into named keys (`wordmark box x`, `count style font-size`) and compared key by key at 0.5 for boxes and 0.01 for other lengths, as `15-offer-conform.mjs` and `16-behind-conform.mjs` do. A key one side lacks is a FAIL line.
- **States held (both engines, 1366 by 1024, coarse pointer):** working (copy1 and copyA), ready (copy2), stopped (copy3), no-connection (nc), sign-in-again (si), too-old-update (copy4), too-old-waiting (copy5), policy (pol1), plus the D-10 line. Lines per engine: working 438, ready 183, stopped 224, no-connection 224, sign-in-again 229, too-old-update 224, too-old-waiting 143, policy 235.
- **D-14 in every state:** no element named Places, the wordmark is not a link, wordmark words at x 92 (built 92, board 92), bar 57 tall (built 57, board 57), bar tools empty or Update; the Tab order the README lists, as the document's tabbable list and as walked with Tab from a span before the bar: Working, the policy link; Ready, Start; Couldn't finish and No connection, Try again then the policy link; Sign in again, Sign in then the policy link; Too old with Update, Update then Update; Too old before the new build arrives, no stop and the title holds focus; the policy page, Back.
- **Three hold groups, each in a fresh context with its own hold:** `PASS working hold 12 ms (webkit)`, `PASS working-tab hold 3 ms (webkit)`, `PASS policy hold 374 ms (webkit)`; Chrome 9, 11 and 397 ms. All far under the 15000 ms bound (the client's abort is at 20000 ms).
- **D-11:** from Working the policy link opens `/privacy` under the panel's bar; the title takes focus; one block "Kept on this device?"; Back reads Back and returns to `/notebook` showing Getting your copy at "20 of 39"; releasing page 2 then reaches Ready.
- **D-13 through a live worker, in both engines:** the precache is filled from `/privacy` (no panel mounts there), the script requires the worker's cache to hold the app page and the device to hold no `syncState` row, the dev entry is restarted with `DEV_SIGNED_OUT`, `/notebook` opens from the worker and the first request meets a real 302, giving Sign in again held to `si`; pressing Sign in ends at `/cdn-cgi/access/login` titled Dev sign-in; with the dev entry stopped, Sign in turns the panel to No connection and the address does not change.
- **`--selftest`:** plants a 1px move of the wordmark in the built page and requires the comparison to FAIL (it reports wordmark x, the wordmark's words x and its position in both engines), then `CONFORM PASS 876 checks`.

## What 16-17 could not measure, and now does

| Item | Now measured? | Engines | How |
|---|---|---|---|
| Sign in again | Yes, boxes and Tab order against `si`, and the hop | WebKit and Chrome | the dev entry's `DEV_SIGNED_OUT` (plan 16-18) with the app page already in the worker's precache, so a real 302 answers the first request; Playwright WebKit's inability to fulfil routeApi's 302 is not needed |
| Update needed with Update offered | Yes, against `copy4`, Tab Update then Update | WebKit and Chrome | the dev entry at `DEV_DATA_VERSION` 2 gives the 426 to a controlled device, then build B at the same port (`makeBuildB`, `nudge`, `waitForUpdate`) |
| Ready as drawn with a real active worker | Yes, against `copy2`, whose line says "Sprinkles now works without a connection." | WebKit and Chrome | the dev entry with service workers allowed |
| The sign-in return rule in a live worker | Yes: `/notebook?signin` leaves the worker and reaches the network | WebKit and Chrome | the hop above; had the worker served it from the precache the panel would have come back instead of the login page |

## Differences between the built app and the boards

None. Every line compared PASS in both engines: no board cell differs from the built page in any measured box, style, word or Tab order. Nothing under `app/` was edited and the script was not loosened. The one declared skip is the count's width and text (the board draws "120 of 340", the fixture holds 39 records): `SKIP working count-width board 120 of 340 built 20 of 39`, one line per engine.

## Not measured, and why

- **Too old with the page notice of a refused Update (board cell `why1` in `R4_CopyMore`).** The app cannot show it: the notice comes only from a kept draft that cannot be written, and no pen is mounted while the panel stands (`useKeptDraft.js:208-221` answers true with no writer; `newBuild.js:104-110`). The one-notice rule for a refused Update through the shared press is plan 16-17's jsdom test. **For Sid:** raise this unreachable board cell on `look-p16-copy-additions` (review round 2 A56, F16); a measured state would force an invented way to cause it, which the acceptance (`too-old-refused` count 0) rules out.
- **`why2` (This device with the notice)** belongs to plan 16-11's device, not to the panel; it is not in this plan.
- **The Home Screen advice on the policy page.** It shows only in an iPad or iPhone Safari tab (`PrivacyPage.jsx`), so in Playwright on the Mac its absence proves nothing about the tab. Plan 16-17's jsdom test holds the rule; the check here is that its words are not on the page.
- **A narrower window than 1366.** The boards draw 1366 only; the panel's bar from 724 to 1099 and below 724 is not drawn or measured.

## Task Commits

1. **Tasks 1 and 2: the conformance script, whole** - `c36012f5` (test)

The tracer gate: Task 1's `<verify>` is automated only and `human_verify_mode` is end-of-phase, so the verify (build, full run, self-test) was run end to end before the rest was relied on; it ended `TASK1_VERIFY_OK`. Task 2's verify (the same run, all states) ended `CONFORM PASS 3806 checks`.

## Deviations from Plan

1. **[Note] One commit for two tasks.** The script was written as one file whose second half shares the first's measuring function, boards and helpers; there was no honest intermediate state to commit that Task 1's verify would have run on alone (its acceptance already needs the dev-entry groups' states to share the engine setup). Task 1's verify and Task 2's verify both pass on the commit.
2. **[Note] `--selftest` runs the Working group only**, then plants the wordmark move; the plan's wording ("moves one measured property by 1px ... and requires a FAIL, as 15-offer-conform.mjs does") and its verify (`CONFORM PASS`) are both held. A full second run would repeat 3806 checks and about 15 wrangler starts for the same planted check.
3. **[Note] The Home Screen check's words** (see key decisions): the first version looked for "Home Screen" and failed on the page's own step 3, which the board carries identically; the check now looks for the advice's words.

**Total deviations:** 0 of Rules 1 to 4; 3 notes. **Impact:** none on scope.

## Issues Encountered

None beyond deviation 3. The tool ran green on its second run; the only FAIL (the Home Screen check) was the script's own over-broad assertion, not a difference in the app.

## Deferred Human Verification

Nothing here is device-verified: Playwright WebKit and Chrome on the Mac, a local dev entry standing in for Access. Only Mark's iPad (a switch-on build over the LAN, plan 16-15's convention) can confirm:

1. The panel, its bar, the wordmark at x 92 and the bar 57 tall in each state on the iPad's WebKit at 1366 coarse (the measured figures are the Mac's).
2. Sign in again against a real lapsed Access session: Sign in leaves the page, Access answers it from the network and the return lands on the panel then Ready; here the dev entry's stand-in login and its 302 proved the worker's rule, not Access.
3. The Tab order on the Magic Keyboard under iPadOS 27 (including Too old before the new build arrives, which has no stop and where Tab goes from the title is not known on the device), and that Tab from the policy page's Back behaves.
4. That a screen reader says each first-copy line once and the policy page's title on arrival.
5. The policy page's Home Screen advice left out in an iPad or iPhone Safari tab.
6. Ready on the device with its own active worker saying "Sprinkles now works without a connection."

## Next Phase Readiness

- Plan 16-15's rows and 16-20's deploy have the conformance script; it needs a `SPRINKLES_CENTRAL=on` scratch build and a `TMPDIR` of its own (the walk's folder is `os.tmpdir()/sprinkles-15`).
- Plan 16-12 (Shell.jsx, shell.css: Search, Import and Export move into a Bar list below desktop width) changes the bar's tools below 1100; this script measures 1366 and the panel's bar has no tools, so it should be unaffected, but it was run only on this plan's base, without 16-12's change.
- Not deployable on its own: the config gate refuses until plan 16-14.

## Threat Flags

None beyond the plan's register. T-16-41 (a board edited to pass): the script never writes under `.planning/sketches`, and `git status --porcelain -- .planning/sketches` is empty after the run. T-16-50 (a Sign in again walk on a device that already joined): the precache is filled from `/privacy` and the script requires no `syncState` row before the signed-out reload (`PASS sign-in-again no-syncstate`, both engines).

## Self-Check

- Created: `16-copy-conform.mjs` present.
- Commit `c36012f5` is an ancestor of HEAD (`git rev-list --count e78a98b4..HEAD` is 1 before this summary).
- Acceptance: `grep -c 'too-old-refused'` in the script is 0; `git status --porcelain -- .planning/sketches` is empty; one `PASS working hold`, one `PASS working-tab hold`, one `PASS policy hold` and one `SKIP working count-width` per engine, all holds under 15000 ms; PASS lines for working, ready, stopped, no-connection, sign-in-again, too-old-update, too-old-waiting and policy in both engines, the D-10 line, `PASS sign-in-again no-syncstate`, the two hop lines.
- Verify: Task 1's command passes (build, `CONFORM PASS 3806 checks`, `--selftest` `CONFORM PASS 876 checks`); Task 2's command passes (the same full run). No wrangler or workerd process of mine is left running (`ps` shows none under the scratch folder).

## Self-Check: PASSED
