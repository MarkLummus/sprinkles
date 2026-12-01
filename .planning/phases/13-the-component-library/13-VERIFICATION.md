---
phase: 13-the-component-library
verified: 2026-12-01T01:21:25Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - .planning/phases/13-the-component-library/13-01-PLAN.md
  - .planning/phases/13-the-component-library/13-01-SUMMARY.md
  - .planning/phases/13-the-component-library/13-02-PLAN.md
  - .planning/phases/13-the-component-library/13-02-SUMMARY.md
  - .planning/phases/13-the-component-library/13-03-PLAN.md
  - .planning/phases/13-the-component-library/13-03-SUMMARY.md
  - .planning/phases/13-the-component-library/13-04-PLAN.md
  - .planning/phases/13-the-component-library/13-04-SUMMARY.md
  - .planning/phases/13-the-component-library/13-05-PLAN.md
  - .planning/phases/13-the-component-library/13-05-SUMMARY.md
  - .planning/phases/13-the-component-library/13-06-PLAN.md
  - .planning/phases/13-the-component-library/13-06-SUMMARY.md
  - .planning/phases/13-the-component-library/13-07-PLAN.md
  - .planning/phases/13-the-component-library/13-07-SUMMARY.md
  - .planning/phases/13-the-component-library/13-08-PLAN.md
  - .planning/phases/13-the-component-library/13-08-SUMMARY.md
  - .planning/phases/13-the-component-library/13-09-PLAN.md
  - .planning/phases/13-the-component-library/13-09-SUMMARY.md
  - .planning/phases/13-the-component-library/13-10-PLAN.md
  - .planning/phases/13-the-component-library/13-10-SUMMARY.md
  - .planning/phases/13-the-component-library/13-11-PLAN.md
  - .planning/phases/13-the-component-library/13-11-SUMMARY.md
  - .planning/phases/13-the-component-library/13-check.sh
  - .planning/phases/13-the-component-library/13-tab-walk.mjs
  - app/src/router.jsx
  - app/src/styles/tokens.css
  - app/src/styles/tokens.test.js
  - app/src/ui/ComponentsActions.jsx
  - app/src/ui/ComponentsPage.css
  - app/src/ui/ComponentsPage.jsx
  - app/src/ui/ComponentsPage.test.jsx
  - app/src/ui/ComponentsPieces.jsx
  - app/src/ui/ComponentsSheet.jsx
  - app/src/ui/library/Actions.css
  - app/src/ui/library/Actions.jsx
  - app/src/ui/library/BarStatusItem.css
  - app/src/ui/library/BarStatusItem.jsx
  - app/src/ui/library/BarStatusItem.test.jsx
  - app/src/ui/library/Body.css
  - app/src/ui/library/Body.jsx
  - app/src/ui/library/Button.css
  - app/src/ui/library/Button.jsx
  - app/src/ui/library/Button.test.jsx
  - app/src/ui/library/EntryRow.css
  - app/src/ui/library/EntryRow.jsx
  - app/src/ui/library/EntryRow.test.jsx
  - app/src/ui/library/Heading.css
  - app/src/ui/library/Heading.jsx
  - app/src/ui/library/Heading.test.jsx
  - app/src/ui/library/InPlaceChoice.css
  - app/src/ui/library/InPlaceChoice.jsx
  - app/src/ui/library/ReadingLayout.css
  - app/src/ui/library/ReadingLayout.jsx
  - app/src/ui/library/ResultLine.css
  - app/src/ui/library/ResultLine.jsx
  - app/src/ui/library/StateBlock.css
  - app/src/ui/library/StateBlock.jsx
  - app/src/ui/library/StateBlock.test.jsx
  - app/src/ui/library/StatePanel.css
  - app/src/ui/library/StatePanel.jsx
  - app/src/ui/library/StatusMark.css
  - app/src/ui/library/StatusMark.jsx
  - app/src/ui/library/TextLink.css
  - app/src/ui/library/TextLink.jsx
  - app/src/ui/library/TextLink.test.jsx
  - app/src/ui/library/base.css
  - app/src/ui/library/button-box-hold.test.js
  - app/src/ui/library/library-source.test.js
  - app/src/ui/library/pieces.test.jsx
  - app/src/ui/tabindex-scan.test.js
  - app/tests/components-ring.test.js
covered_digest: "v4:sha256:c1552c79ae3dcd6381336febeed64c658d4cff0695413b6b4265b3fc74ab4cf8"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 5/5
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 13: The component library Verification Report

**Phase Goal:** Every control a page new in v2.1 needs exists once, as a shared component that owns its look and takes Sheet or App as its only switch, shown in all its states on a page of its own; a scan test stops a new page from using a raw control in its place; and every existing destination looks and works as it did
**Verified:** 2026-11-30T23:59:12Z
**Status:** passed
**Re-verification:** Yes. The earlier report (2026-11-30T23:59:12Z, `passed`) went stale when quick task 261130-r3z (443fa17a, 4a4b59f3, baf0af1e) changed `app/src/ui/library/EntryRow.jsx`, `EntryRow.test.jsx` and `ComponentsPage.test.jsx` (and `13-tab-walk.mjs`, a gate script). I carried forward what those files do not touch, re-ran the whole gate at HEAD and re-checked the Entry row component and the `/components` page.

The goal is met. No truth failed and no blocker exists. The r3z change narrows one hold rule inside the library's Entry list; it adds no markup or CSS and touches no existing destination.

**Gates note:** for this re-verification Mark chose to scope the code review and state machine audit gates to the three r3z files (run separately by Bishop, read-only), the UI audit was a no-op because r3z changed no markup or CSS, and the security gate passed with `threats_open: 0` in `13-SECURITY.md`. Mark passed the iPad check for r3z on 2026-12-01 (Mark's List row `check-p13-entry-list-quick-presses-on-ipad`; I took this from the orchestrator's account and cannot read Mark's List from here).

## Goal Achievement

### Observable Truths

| # | Truth (ROADMAP Success Criterion) | Status | Evidence |
|---|-----------------------------------|--------|----------|
| 1 | The whole control library is listed with its states and designed in one pass, approved by Mark and snapshotted, before planning | VERIFIED | `.planning/sketches/018-control-library/` holds the boards and `CONTRACT.md`; the ROADMAP records approval on 2026-11-29. The boards were redrawn after the phase (ccfc43e6, 2b0028be: decisions 34, 35, 37 and a split under 8000px). The board check follows the redrawn boards (20452d10) and the gate below passes against them, so the design pass and the built page agree. |
| 2 | Each v2.1 component is built once, owns its look, takes Sheet or App as its only switch, and is shown in every designed state on /components matching the boards side by side in WebKit | VERIFIED | All components exist under `app/src/ui/library/` as real markup (Button, TextLink, StatusMark, BarStatusItem, Heading, Body, Actions, ResultLine, StateBlock, InPlaceChoice, EntryRow, StatePanel, ReadingLayout). `Button.jsx` strips `className`, `style` and `disabled` and sets a literal `tabIndex={0}` after the spread. I re-ran `13-check.sh` myself: `BOARD PASS 103 cells, 19 live`; `PASS coverage` for actions-and-places (72 cells), page-pieces (38) and sheet-looks (7). The cell counts are higher than the old report's 70 and 37 because the boards were redrawn (decisions 34, 35); the check was updated with them and still passes. `TextLink.look` is the only Sheet or App switch. Button, Heading and the rest have no Sheet look, which matches CONTRACT (a Sheet look only where a Sheet needs one). |
| 3 | The form controls (text field, menu, checkbox, radio, segmented) stay designed and unbuilt, and no v2.1 page uses one | VERIFIED | `app/src/ui/library/` holds no text field, menu, checkbox, radio or segmented file. `ComponentsPage.jsx` and its three sections import only from `./library/` and `PageNotice`. The scan fails any new file that imports `ui/Checkbox.jsx`, `Radio.jsx`, `Select.jsx` or `Segmented.jsx`. |
| 4 | A scan test fails when a new page uses a raw control in place of a shared component: shown failing on a planted raw control and passing on the component page | VERIFIED | I planted `app/src/ui/ZzPlanted.jsx` with a raw `<button>` and ran `tabindex-scan.test.js`: `3 failed \| 75 passed (78)`, naming `ui/ZzPlanted.jsx:1 raw <button> outside the shared controls`, `raw control or heading: button` and `<button> lacks tabIndex={0}`. I deleted the file and the scan returned to `78 passed (78)`; `git status` shows no change under `app/`. The component page is a new file and passes. The frozen list matches the phase-start tree (`PASS frozen 50 entries match d640fb72`). |
| 5 | Every existing destination keeps its controls and its look | VERIFIED | `git diff d640fb72 HEAD --name-status -- app/src` shows exactly four modified files: `router.jsx` (3 lines added, 0 removed: one import, one route), `tokens.css` (24 added, 0 removed), `tokens.test.js` and `tabindex-scan.test.js`. Everything else is added. `ui/Button.jsx`, `Checkbox.jsx`, `Radio.jsx`, `Select.jsx`, `Segmented.jsx` and every existing destination file are untouched (`UNCHANGED PASS 49 allowed, 15 untouched`). `ROUTES PASS 11`: eleven states of the existing destinations, shot in WebKit, equal to `13-baseline.json` from before any edit. No existing source file imports `library/`; the only importers are the `Components*.jsx` pages and test files. The post-phase fixes touched only `app/src/ui/library/*` and its stylesheets (and the board check), so they cannot move an existing destination. |

**Score:** 5/5 truths verified (0 present, behavior-unverified).

### Post-phase changes since the earlier reports

| Change | Commit | What I checked |
|--------|--------|----------------|
| A double press on Clear clears one row | afd08ed1, tests 7e64a869 and 51cf63af | Tests are in the 5101 passing. This closes the old N1 warning (`bug-p13-entry-clear-double-press-clears-two`). |
| Escape closes the In-place choice | db361ff2 | Read `InPlaceChoice.jsx`: `onKeyDown` handles `Escape`, stops propagation and calls `onCancel`. Closes the old `decide-p13-in-place-choice-escape` Info item. |
| A Button keeps its size after a tap | 7cbecc88 | `button-box-hold.test.js` is in the suite; Mark confirmed on the iPad (UAT test 2 note). |
| Sketch 018 decisions 34 and 35; the Outline label's pressed blue; every App-look link except Inline takes the Word's 44px tap area | 8bd2e9b6, 20452d10, 6dfc621c | Board check passes against the redrawn boards. Mark passed `check-p13-link-tap-areas-on-ipad`. |
| The Word is drawn in App ink, links stay blue (decision 37) | 4959d4c3 | Gate `PHASE13 PASS` at HEAD. Mark passed the look in chat. |
| An Entry list holds only a second press at the same spot (350 ms, 22 px) | 443fa17a, 4a4b59f3, baf0af1e | Re-checked in full below. |

### Re-check of the r3z change (Entry list hold)

| Check | Evidence | Status |
|-------|----------|--------|
| Scope of the change | `git diff 3105f51a HEAD --name-only -- app .planning/phases/13-the-component-library` lists exactly `EntryRow.jsx`, `EntryRow.test.jsx`, `ComponentsPage.test.jsx` and `13-tab-walk.mjs`. No stylesheet, no `ComponentsPieces.jsx`, no `Button.jsx`, no existing destination. | VERIFIED |
| The rule in the source | `EntryList` in `EntryRow.jsx` reads `DOUBLE_PRESS_MS = 350` and `DOUBLE_PRESS_PX = 22`. `hold` returns for keyboard presses (`detail === 0`) and for anything not inside a `button` (links pass). A press is held only when `now - last.time < 350` and `Math.hypot(dx, dy) <= 22` from the last press that acted; a held press calls `stopPropagation()` and returns without touching `lastPress`. The markup is `<ul className="sc-entries" onClickCapture={hold}>`, so no attribute, class or style was added (test L5 still asserts `['class']`). | VERIFIED |
| Library contract kept (COMP-01) | `EntryList` and `EntryRow` still discard `className` and `style`; `EntryRow` still takes every word from the caller. | VERIFIED |
| Behavior tests exist and pass | `EntryRow.test.jsx` L1 to L7 (L6: the window runs from the press that acted; L7: a press more than 22 px away is never held) and `ComponentsPage.test.jsx` P5 (a press 70 px below, 250 ms later, clears its row) and P6 (five presses at one point, 400 ms apart, clear five rows). I ran `tabindex-scan.test.js` with `EntryRow.test.jsx`: 85 passed. The full suite in the gate: 149 files, 5101 tests passed (up from 5097 by P5, P6, L6, L7). | VERIFIED |
| The double-press invariant still holds | This is the behavior-dependent truth the hold exists for (a double press clears one row). L1 and the page's double-click test still pass under the new rule; the walk's notice step taps 12 px above and 12 px below the first Clear and both remove a row. Mark passed the iPad check on 2026-12-01. | VERIFIED |
| Known give-up, from the r3z summary | A double tap that drifts more than 22 px yet stays inside the moved-up row's 44px hit area, or is slower than 350 ms, still clears two rows. This is a stated trade-off, not a defect against a must-have. | Info |

### Requirements Coverage

Every ID in the plans' `requirements:` frontmatter (COMP-01 to COMP-04) appears in `REQUIREMENTS.md`, marked `[x]` and "Complete" in the traceability table. REQUIREMENTS.md maps no other requirement to Phase 13, so there are no orphans.

| Requirement | Source Plans | Description | Status | Evidence |
|-------------|--------------|-------------|--------|----------|
| COMP-01 | 13-02 to 13-11 | New-in-v2.1 controls are shared components that own their look; the only switch is Sheet or App | SATISFIED | The library above; `className` and `style` are stripped; the scan forbids classless selectors in a new stylesheet and any `sc-` selector outside the library; `library-source.test.js` and `components-ring.test.js` pass. |
| COMP-02 | 13-03 to 13-09, 13-11 | The whole library is listed with its states and designed in one pass; App look complete, Sheet look only where needed | SATISFIED | Sketch 018 plus `/components` with `PASS coverage` over every target cell (117 cells across the three boards). Form controls designed and left unbuilt by decision 17. |
| COMP-03 | 13-04, 13-10 | A scan test fails when a new page uses a raw control in place of a shared component | SATISFIED | Truth 4, with my own planted-file run. |
| COMP-04 | 13-01, 13-10 | Existing destinations keep their controls and their look; none is swapped | SATISFIED | Truth 5. |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/src/ui/library/*.jsx` and `.css` | One shared component per control | VERIFIED | Real markup, each imported by `Components*.jsx` (49 files added or changed under `app/` in all). |
| `app/src/ui/ComponentsPage.jsx`, `ComponentsActions.jsx`, `ComponentsPieces.jsx`, `ComponentsSheet.jsx` | The page of its own, every state | VERIFIED | Routed at `/components` in `router.jsx`, reached by address only. The walk found 31 live Tab stops in page order. |
| `app/src/ui/tabindex-scan.test.js` | New-page scan | VERIFIED | Truth 4. |
| `app/tests/components-ring.test.js` | Ring floor, box stability, hit area in WebKit | VERIFIED | Part of the 5101 passing tests. |
| `13-baseline.json`, `13-route-shots.mjs`, `13-unchanged-check.mjs`, `13-board-check.mjs`, `13-tab-walk.mjs`, `13-check.sh` | Evidence tooling | VERIFIED | I ran `13-check.sh`; it ended `PHASE13 PASS`. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `router.jsx` | `ComponentsPage` | `/components` route | WIRED | Three lines added; no navigation link. |
| `ComponentsPage.jsx` | the three section files and `PageNotice` | imports and render | WIRED | 31 live stops in the walk. |
| Library components | `StatusMark`, `Heading`, `Body`, `Actions`, `ResultLine` | imports | WIRED | `InPlaceChoice` composes `Actions`, `Heading` and `StatusMark` (read in source). |
| Existing destinations | Library | none | Correctly absent | COMP-04. |

### Data-Flow Trace (Level 4)

Not applicable. The library takes every word from the caller and reads no store; `/components` uses literal sample words. `BarStatusItem` takes a state and words only; no real sync state exists until Phases 16 and 17. By design, not a stub.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Whole app suite | `sh 13-check.sh` (vitest inside) | `Test Files 149 passed (149)`, `Tests 5101 passed (5101)` | PASS |
| Frozen list equals the phase-start tree | `13-check.sh` | `PASS frozen 50 entries match d640fb72` | PASS |
| Scan fails on a planted raw control | planted `ZzPlanted.jsx`, ran the scan, deleted it | `3 failed`, then `78 passed` | PASS |
| Boards side by side with `/components` in WebKit | `13-board-check.mjs` | `BOARD PASS 103 cells, 19 live` | PASS |
| Existing destinations equal their baseline | `13-route-shots.mjs compare` | `ROUTES PASS 11` | PASS |
| No existing file changed outside the allowed set | `13-unchanged-check.mjs` | `UNCHANGED PASS 49 allowed, 15 untouched` | PASS (device-independent) |
| Tab walk and taps in WebKit | `13-tab-walk.mjs` | `WALK PASS 7 steps`, 31 live stops, rounded rings, last stop square | PASS |

The build went to a scratch folder. I did not write `app/dist` (its mtime is still Nov 30 20:03), start a dev server or touch port 4173, where the existing `vite preview` still listens. `git status` shows no change under `app/`. The scan was re-run with a planted raw `<button>` in `app/src/ui/ZzPlanted.jsx`: `3 failed`, then the file was deleted and the scan passed.

### Probe Execution

Step 7c: SKIPPED. The phase declares no `scripts/*/tests/probe-*.sh` probes; its gate is `13-check.sh`, which I ran.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `app/src/ui/library/Button.jsx` | 31-41 | A busy `type="submit"` Button still submits its form (a busy Button drops `onClick` only; `type` passes through). Review WR-01. Still present in the current file. | Warning | Unreachable today: no caller uses a form. Must be fixed before a v2.1 page puts a library Button in a form. Carry into Phase 14 onward. |
| `app/src/ui/library/Button.jsx` | 17-21, 31-41 | An unknown `variant` renders Filled silently (`VARIANT_CLASS[variant] ?? VARIANT_CLASS.filled`), and a busy Word has no busy look (WR-04, WR-02). | Warning | No v2.1 caller affected. |
| `app/tests/components-ring.test.js` | n/a | The app suite needs a production build and installed Playwright WebKit (WR-03). | Warning | Without them `npm test` is red; `13-check.sh` runs it. |
| Library files, `ComponentsPieces.jsx` | n/a | IN-01 to IN-05 in `13-REVIEW.md` | Info | None a must-have. |

No `TBD`, `FIXME`, `XXX`, `TODO` or `HACK` marker in a non-test file this phase changed (the old report found none; the post-phase fixes touched library files I read and found none). `13-SECURITY.md` records `threats_open: 0`.

### Human Verification (settled)

Both items from the old report are settled by `13-UAT.md` (status `complete`, 2 of 2 passed, 0 issues, on Mark's iPad):

| Old item | Settled by | Result |
|----------|-----------|--------|
| 1. `check-p13-components-tab-walk` (10 steps, Tab order, rings, the choice, Clear, the last square ring) | UAT test 1; Mark's List row, "pass", 2026-11-30T20:05:45Z | PASS |
| 2. `check-p13-components-taps` (finger held on Filled, Outline, the Word and the Bar status item; taps beside Clear) | UAT test 2; first run showed a size change on press (`bug-p13-press-changes-size`), fixed in 7cbecc88, then `check-p13-library-fixes-on-ipad` and `check-p13-link-tap-areas-on-ipad` passed and Mark confirmed pass in `/gsd-verify-work 13` | PASS |

Mark also passed the Word-in-ink look in chat (decision 37). I took the passes from the UAT file and the orchestrator's account; I cannot read Mark's List from here.

**One loose end, not a blocker:** the UAT note says step 4 (the Bar status item tagged "Live waiting"; Mark said "the fill spaces are different sizes") was not re-checked after the fix. The 261130-log summary says the box did not change size there and Safari's own tap highlight is the likely cause, unconfirmed. Mark nevertheless passed row 2 as a whole. If it comes back, it is a fix in `base.css` or `BarStatusItem.css` alone.

### Gaps Summary

No gaps. All five roadmap success criteria and all four requirement IDs (COMP-01 to COMP-04) are met in the codebase and in the gate I ran myself against HEAD. The only carry-forward is WR-01: fix the busy submit before any page puts a library Button in a form.

---

_Verified: 2026-12-01T01:21:25Z_
_Verifier: Claude (gsd-verifier)_
