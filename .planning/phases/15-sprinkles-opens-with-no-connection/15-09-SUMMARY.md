---
phase: 15-sprinkles-opens-with-no-connection
plan: 09
subsystem: offline
tags: [home-screen-advice, safari-tab, policy-page, home-foot, react, vitest, playwright]

requires:
  - phase: 15-sprinkles-opens-with-no-connection
    provides: "plan 15-06's words that ship (15-SPIKE.md, between the words-that-ship markers, Mark's decision 12 answer: advise, no change written); plan 15-08's safariTab.js (isIosSafariTab, iosDevice), the arrival at /privacy#what-stays, 15-policy-conform.mjs"
provides:
  - "Home's foot line 'Add Sprinkles to Home Screen' to /privacy#what-stays, in a Safari tab on the iPad or iPhone only (D-11)"
  - ".home__foot as a wrapping flex row: column gap --gap-m, row gap --gap-l, margin kept"
  - "the Home Screen advice on the policy page after the storage line: titled block, Steps, closing and clearing paragraphs, iPad and iPhone words from the record, the iPad's narrow-window sentence below 724"
  - "15-policy-conform.mjs: the advice and Home's foot against both 020 boards in WebKit and Chrome, the board brought to the recorded words first"
affects: [15-10, 15-12]

actuals:
  tokens: 13700
  tasks: 3
  commits: 3
plan_head_before: 83c65dd93c3ce1fcfba95e753de2731569932a40
plan_head_after: 9b37ff22839ec423962fb0b35c55f8814a849f2e

tech-stack:
  added: []
  patterns:
    - "Advice words held in the component as one object keyed by device, and in the test as a JSON literal between two marker comments that the plan's own check proves equal to the planning record; the app suite reads no planning file"
    - "A conformance script brings the board to the recorded words (substitute each differing element, insert what the board does not draw, NOTE line each) before it measures anything"

key-files:
  created: []
  modified:
    - app/src/ui/RecipeList.jsx
    - app/src/ui/RecipeList.test.jsx
    - app/src/styles/home.css
    - app/src/styles/home.test.js
    - app/src/ui/PrivacyPage.jsx
    - app/src/ui/PrivacyPage.test.jsx
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-policy-conform.mjs

key-decisions:
  - "The advice shows whether or not the storage answer has settled: it depends on the device only, so it is in the markup from the first render and the storage line joins it above when persisted() answers"
  - "The test's words literal is named ADVICE_WORDS, not WORDS (the file already holds a WORDS object for the storage line); the plan's check reads only the text between the markers"
  - "The board is not redrawn: no sentence changed, so the conformance replaced no board word; it inserted the clearing paragraph, which the board does not draw (D-13)"

requirements-completed: [OFFL-03]

coverage:
  - id: D1
    description: "In a Safari tab on the iPad or iPhone only, Home's foot shows a second Standalone link, 'Add Sprinkles to Home Screen', 20px from the policy link, to /privacy#what-stays; elsewhere it is left out of the markup"
    requirement: OFFL-03
    verification:
      - kind: unit
        ref: "app/src/ui/RecipeList.test.jsx#Home's foot advice line (Phase 15, D-11)"
        status: pass
      - kind: other
        ref: "node .planning/phases/15-sprinkles-opens-with-no-connection/15-policy-conform.mjs --selftest (PASS home line *, PASS home line arrives, PASS home foot without the line *), WebKit and Chrome"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit and Chrome are not the iPad; the line on the iPad's Safari tab and its Tab-walk are plan 15-10's rows"
  - id: D2
    description: "The policy page shows the Home Screen advice after the storage line on the iPad (three steps led Export., Add to Home Screen., Import.) and the iPhone (one step), in the recorded words, with the iPad's narrow-window sentence below 724 and the clearing paragraph last"
    requirement: OFFL-03
    verification:
      - kind: unit
        ref: "app/src/ui/PrivacyPage.test.jsx#PrivacyPage Home Screen advice (OFFL-03, D-11, D-12, D-16, sketch 020)"
        status: pass
      - kind: other
        ref: "15-policy-conform.mjs PASS advice * (iPad, against R3_Privacy with the board brought to the record), PASS advice narrow shows below 724, PASS advice narrow absent at 724 and above"
        status: pass
    human_judgment: true
    rationale: "A look at the advice on the iPad and the iPhone is plan 15-10's row; the iPhone has no board and is held to the record by text tests only"
  - id: D3
    description: "The advice never shows in a Home Screen app, on the Mac, on Chrome on iOS, inside a pen or on the Sheet, and is one block of text with no link, button or dialog"
    requirement: OFFL-03
    verification:
      - kind: unit
        ref: "app/src/ui/PrivacyPage.test.jsx (shows no advice on ...; is plain advice, never a nag); app/src/ui/RecipeList.test.jsx (holds exactly the one policy link on ...)"
        status: pass
    human_judgment: false

duration: 70min
completed: 2026-12-07
status: complete
---

# Phase 15 Plan 09: The Home Screen advice Summary

**In a Safari tab on the iPad or iPhone, Home's foot offers "Add Sprinkles to Home Screen" and the policy page shows the advice in Mark's recorded words (the iPad's three steps with the narrow-window sentence, the iPhone's one step), nowhere else; WebKit and Chrome conformance against both 020 boards passes 1086 elements.**

## Performance

- **Duration:** about 70 min
- **Completed:** 2026-12-07T00:22Z
- **Tasks:** 3 (one tracer, two auto; Task 2 `tdd="true"`)
- **Files modified:** 7 (0 created)

## Precondition

15-SPIKE.md "Decision 12" records `advise` on `decide-home-screen-advice` (resolved 2026-12-06T23:58:40Z, no words written) and `as-proposed` on `decide-manifest-and-icon`; "Words that ship" holds the iPad and the iPhone advice. The plan ran as written.

## Accomplishments

- `RecipeList.jsx`: inside `p.home__foot`, after the policy link, a second library `TextLink` to `/privacy#what-stays` renders only when `isIosSafariTab(readDevice())`; otherwise it is left out of the markup.
- `home.css`: `.home__foot` keeps its margin and becomes `display: flex; flex-wrap: wrap; column-gap: var(--gap-m); row-gap: var(--gap-l)`. The link letters stand 20px apart (the links' own 4px of room on each side, 12px between boxes), and a narrow window wraps the second link under the first, 32 apart.
- `PrivacyPage.jsx`: after the storage line, for `iosDevice(...)`, a `ResultLine` advice block (title and sentence), on the iPad below 724 (`useBelow724`, the shell's own cut) the narrow-window `Body` before the steps, `Steps` with each lead as recorded (full stops included), the closing `Body` where the words have one, and the clearing `Body` as the last paragraph. The words are one object keyed `ipad` and `iphone`, copied from the json between the words-that-ship markers.
- `15-policy-conform.mjs` now reads that json from 15-SPIKE.md, brings the board to it (a changed element is replaced in the board's DOM with a `NOTE board word <element> replaced by the recorded words` line; the clearing paragraph, which the board does not draw, is inserted after the closing paragraph with `NOTE board clearing paragraph inserted`; a difference the board has no element for is a FAIL), then compares, in WebKit and Chrome at 1366 by 1024 with a coarse pointer and the iPad Safari user agent:
  - the advice block, Steps (each step's number, lead and words), closing, clearing and the next heading, element by element, plus the 20px above the block (decision 42) and the next heading's offset;
  - the narrow-window sentence by its words and its place at 700, 724 and 1366 wide (the board does not draw it);
  - Home's foot: both links' boxes, words, face, colour, ring and hit area against the Rest cell, the 20px between the letters, the hit areas not meeting, the paragraph's flex rule against the board's page stage, a click arriving at `/privacy#what-stays` with the heading focused;
  - the line Pressed and Focus against the board's cells, Tab from the policy link reaching the line next, and the foot under a Mac Safari tab and a standalone iPad against the board's "as approved" cell.

## Task Commits

1. **Task 1 (tracer): Home's foot line, the arrival and the advice beside the storage line** - `1ab29410` (feat)
2. **Task 2: where the advice shows and does not, the iPhone's words, the pins kept** - `488c5f54` (test)
3. **Task 3: the foot line pressed, focused, reached by Tab, and the foot where it does not show** - `9b37ff22` (test)

**Plan metadata:** the SUMMARY commit follows this file (docs).

## Tracer gate

Task 1's `<verify>` was run end to end (scratch build, `15-policy-conform.mjs --selftest`): `CONFORM PASS 852 elements`, `PASS home line arrives` in both engines. Tracer verified end-to-end; expansion followed. Mutation-checked: setting the `.home__foot` column gap to `--gap-l` made the conformance print `FAIL home line left`, `FAIL home line letters gap` (board 20, app 32), `FAIL home line hit areas do not meet` and `FAIL home line rule columnGap` in both engines; reverted.

## The words, and the board

- The record says no sentence changed, so the conformance replaced no board word. It printed only `NOTE board clearing paragraph inserted` (both engines). **The board does not draw the sentence on clearing website data; the script inserted it after the closing paragraph** and measured it like any board element (`PASS advice clearing <property>`). D-13 lets the advice board be redrawn after decision 12; it was not.
- The substitution path itself was driven by the self-test: a record with a changed sentence and a changed second step reaches the board's DOM with its NOTE lines (`PASS selftest board words replaced by the recorded words`), and a record with a fourth step is refused (`PASS selftest board refuses a difference it has no element for`).
- The test's literal equals the record: the plan's check prints `WORDS MATCH`.
- sprinkl.es is still named exactly twice on the policy page under the default device, the iPad Safari tab and the iPhone Safari tab; the recorded words do not name it, so the count did not change.

## TDD note

Task 2 is `tdd="true"`, but the implementation sits in the Task 1 tracer, as in plan 15-08: the new tests were written against finished code. The RED evidence is the old pins failing against Task 1's code (4 failures: the `.home__foot` margin pin anchored at the end of the rule, and three "one block" storage cases under the iPad user agent), which Task 2 then updated. Test strength was checked by two mutations, each reverted: dropping the `isIosSafariTab` gate on Home's line (9 failures) and dropping the `below724` condition on the narrow-window sentence (the same run).

## Files Created/Modified

- `app/src/ui/RecipeList.jsx`, `app/src/styles/home.css`: the line and the foot's flex rule.
- `app/src/ui/PrivacyPage.jsx`: the advice and its words.
- `app/src/ui/RecipeList.test.jsx`: the foot under the iPad Safari tab, the iPhone Safari tab (two links) and the Mac Safari tab, the iPad in a Home Screen app, Chrome on iOS and the default device (one link).
- `app/src/ui/PrivacyPage.test.jsx`: the advice for the iPad and the iPhone, the narrow-window sentence at both widths, the devices that show nothing, sprinkl.es counted under three devices, no link/button/dialog, the words literal between the markers; the storage cases now count blocks by title and the paragraph total per device.
- `app/src/styles/home.test.js`: the `.home__foot` pin now lists the five declarations exactly.
- `.planning/phases/15-sprinkles-opens-with-no-connection/15-policy-conform.mjs`: described above.

## Decisions Made

- The advice depends on the device only, not on the storage answer, so it renders from the first frame; the storage line appears above it when `persisted()` settles (decision 42's 20px between the two blocks holds either way).
- iPhone words are held to the record by text tests only; no 393 board exists (D-16).

## Deviations from Plan

None - plan executed exactly as written. Two points inside the plan's latitude:

- The test's literal is `ADVICE_WORDS`, not the plan's `WORDS` (the file already has a `WORDS` object for the storage line); the plan's check parses only the text between the markers.
- Task 1's commit leaves four old pins failing until Task 2's commit, as the plan splits them (the plan names those test files under Task 2); the full suite was green at Task 2's commit and at the end.

**Total deviations:** 0.

## Issues Encountered

- First conformance run of Task 3: `FAIL home line pressed text-decoration-thickness: board=2px app=1px` in both engines. Cause: the script, not the app. At 1366 by 1024 Home's foot is below the window (y 1237), so the mouse went to an off-screen point and `:active` never applied. The script now scrolls the line into view before the mouse goes to it; the app's `:active` rule was correct (debugged with a throwaway probe in the scratchpad, not committed).
- The worktree had no `app/node_modules`; the main checkout's was symlinked into `app/` (git does not list it).

## Verification run

- `cd app && npx vitest run`: 167 files, 5709 tests pass.
- Scratch build (`--outDir` in the temp directory, never `app/dist`) and `15-policy-conform.mjs --selftest`: `CONFORM PASS 1086 elements`, no FAIL line outside the self-test's prefixed ones; `PASS home line arrives`, `PASS tab reaches the advice line`, `PASS home foot without the line` (both engines).
- Task 2's words check: `WORDS MATCH`.
- Acceptance greps: `/privacy#what-stays` in RecipeList.jsx 2; the `.home__foot` block holds `column-gap: var(--gap-m)` once; `Add Sprinkles to Home Screen` in PrivacyPage.jsx 2; `useBelow724` 2; `words-that-ship:start` in the script 1 and in PrivacyPage.test.jsx 1; `readFileSync` in the test outside comments 0; `"Export."` in the test 2.

## Known Stubs

None.

## Threat Flags

None. The advice is text and one in-app link; no new request, endpoint or storage; no package installed (T-15-SC). T-15-25 (nagging): rendered only under `isIosSafariTab`, tested on the Mac, a standalone iPad and Chrome on iOS, no dialog, nothing that returns. T-15-46 (the narrow window): the sentence shows below 724 on the iPad only, tested at both widths and checked at 700, 724 and 1366. T-15-26 (the words): copied from the record, held as a literal, equality proven.

## Not verified

- Nothing on a device. Playwright WebKit and Chrome are not the iPad's Safari: the line, its Tab-walk, the advice on the iPad and on the iPhone are plan 15-10's rows (device-unverified).
- The iPhone: not observed, phone work deferred; its advice is checked by text against the record only, and its foot line by the markup tests only.
- Edge-probe row OFFL-03 (unclassified) stays flagged, with "shown only in an iOS Safari tab" as the plan's stated boundary.

## Is main safe to deploy to sprinkl.es

**This plan alone is safe**: the full suite and the conformance pass, and the advice is text and a link with no new request. **Main after wave 6 is safe only if plan 15-12's walk passed every draft kind (D-05).** Wave 5's main already holds plan 15-07's Update, which D-05 holds back until that walk passes; plan 15-12 runs beside this plan and its result is not known to this plan, so this plan cannot say the merged main is safe. The orchestrator decides after 15-12's SUMMARY.

## Next Phase Readiness

- Plan 15-10's rows can now walk the line and the advice on the iPad's Safari tab; the Tab-walk target is "Privacy and network policy" then "Add Sprinkles to Home Screen" on Home.

## Self-Check: PASSED

- All seven modified files exist and carry the changes (grep checks above).
- Commits `1ab29410`, `488c5f54`, `9b37ff22` are on this branch.

---
*Phase: 15-sprinkles-opens-with-no-connection*
*Completed: 2026-12-07*
