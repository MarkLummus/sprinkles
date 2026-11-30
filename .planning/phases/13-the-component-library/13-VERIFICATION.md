---
phase: 13-the-component-library
verified: 2026-11-30T16:05:00Z
status: human_needed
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
  - app/src/router.jsx
  - app/src/styles/tokens.css
  - app/src/ui/ComponentsActions.jsx
  - app/src/ui/ComponentsPage.jsx
  - app/src/ui/ComponentsPieces.jsx
  - app/src/ui/ComponentsSheet.jsx
  - app/src/ui/library/BarStatusItem.jsx
  - app/src/ui/library/Button.jsx
  - app/src/ui/library/EntryRow.jsx
  - app/src/ui/library/Heading.jsx
  - app/src/ui/library/InPlaceChoice.jsx
  - app/src/ui/library/ReadingLayout.jsx
  - app/src/ui/library/StateBlock.jsx
  - app/src/ui/library/StatePanel.jsx
  - app/src/ui/library/TextLink.jsx
  - app/src/ui/tabindex-scan.test.js
  - app/tests/components-ring.test.js
covered_digest: "v4:sha256:3b9a8b5fec5c4c68279b95dbf4b89b84e4e412f82aead3ba6002c879d28cd695"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "check-p13-components-tab-walk (13-ipad-rows.md, row 1, 10 steps): on the iPad in Safari, landscape, Magic Keyboard on, Full Keyboard Access off, from `npm --prefix app run build && npm --prefix app run preview -- --host`, open /components, tap the page, then Tab through it"
    expected: "Every live control takes a rounded ring in page order with none skipped; Return on Sign out opens the choice with the ring on its question; Cancel closes it and the ring returns to Sign out; Clear on the first, last and every row moves the ring as written; the last stop, the Sheet-look 'Back to the recipe list' link, has the one square ring"
    why_human: "Playwright WebKit on a Mac is not the iPad. The iPad's own Tab behaviour with the Magic Keyboard (iPadOS 27 drops Tab from some native controls) cannot be proven by 13-tab-walk.mjs. Walked in WebKit only: WALK PASS 7 steps"
  - test: "check-p13-components-taps (13-ipad-rows.md, row 2, 7 steps): on the iPad, a finger held on a Filled button, an Outline button, the Word and a Bar status item, then a tap just above and just below Clear"
    expected: "The pressed look shows under a finger on each (assumption A12: :active under a finger); a tap beside Clear within the 44 by 44 hit area still clears that row; the first tap after a scroll reaches the Word"
    why_human: "A finger held on a control cannot be made in WebKit on a Mac; the walk held the mouse down instead. A fail is a fix in base.css alone"
---

# Phase 13: The component library Verification Report

**Phase Goal:** Every control a page new in v2.1 needs exists once, as a shared component that owns its look and takes Sheet or App as its only switch, shown in all its states on a page of its own; a scan test stops a new page from using a raw control in its place; and every existing destination looks and works as it did
**Verified:** 2026-11-30T16:05:00Z
**Status:** human_needed
**Re-verification:** No, initial verification

The automated goal is met. I found no failed truth and no blocker. The status is `human_needed` only because the phase is accepted when Mark passes his two iPad rows, and every device-level result so far is Playwright WebKit or jsdom.

## Goal Achievement

### Observable Truths

| # | Truth (ROADMAP Success Criterion) | Status | Evidence |
|---|-----------------------------------|--------|----------|
| 1 | The whole control library is listed with its states and designed in one pass, approved by Mark and snapshotted, before planning | VERIFIED | `.planning/sketches/018-control-library/` holds `actions-and-places.html`, `page-pieces.html`, `sheet-looks.html`, `form-controls.html`, `CONTRACT.md` and `README.md`. The ROADMAP records approval on 2026-11-29 and canvas version 608. CONTRACT section 1 lists what is built and what is designed and unbuilt. CONTRACT section 2 says the Sheet look exists for Link, Fold row and Heading only. The sketch HTML is unchanged against d640fb72 (13-10-SUMMARY, git diff empty). |
| 2 | Each v2.1 component (Filled, Outline and Word buttons, TextLink, Bar status item with five marks, Heading kinds, State block, In-place choice, Entry row, State panel, Reading layout, plus the existing page notice and announcer) is built once, owns its look, takes Sheet or App as its only switch, and is shown in every designed state on /components matching the boards side by side in WebKit | VERIFIED | All exist as real components under `app/src/ui/library/`: Button (variants filled, outline, word; busy), TextLink (variants standalone, inline, back; look app or sheet), StatusMark (five kinds, each its own SVG path), BarStatusItem, Heading (page, lead, section, block), Section, Body, ResultLine, StateBlock, Actions, InPlaceChoice, EntryRow and EntryList, StatePanel, ReadingLayout. `className` and `style` are taken out and never applied, so no caller can restyle one. `tabIndex={0}` is literal after the spread. `/components` is a route in `router.jsx` and renders `ComponentsActions`, `ComponentsPieces` and `ComponentsSheet`. I ran `13-check.sh`: `BOARD PASS 103 cells, 19 live`, with `PASS coverage` for actions-and-places (70), page-pieces (37) and sheet-looks (7). The checks were shown able to fail (167 `PASS selftest` lines). Sheet or App switch: `look` on TextLink is the only look prop. Button, Heading and the rest have no Sheet look, which matches CONTRACT section 2 (a Sheet look only where a Sheet needs one). |
| 3 | The form controls (text field, menu, checkbox, radio, segmented) stay designed and unbuilt (decision 17), and no v2.1 page uses one | VERIFIED | `app/src/ui/library/` holds no text field, menu, checkbox, radio or segmented file. `form-controls.html` is in sketch 018 only. `ComponentsPage.jsx` and its three sections import only from `./library/` and `PageNotice`; the scan test fails any new file that imports `ui/Checkbox.jsx`, `Radio.jsx`, `Select.jsx` or `Segmented.jsx`. |
| 4 | A scan test fails when a new page uses a raw control in place of a shared component: shown failing on a planted raw control and passing on the component page | VERIFIED | `app/src/ui/tabindex-scan.test.js` gained a frozen list of 50 existing `.jsx` files (equal to the d640fb72 tree, `PASS frozen 50 entries match d640fb72`), new-file rules (raw `a`, `button`, `input`, `select`, `textarea`, `h1` to `h6`, react-router `Link` or `NavLink`, imports of the five old shared controls), a rule against any `sc-` selector outside the library, and a rule that new stylesheets select only by their own classes. In-memory fixtures prove each rule can fail. I ran a live plant myself: I wrote `app/src/ui/ZzPlanted.jsx` holding a raw `<button>`, the scan went to `2 failed | 76 passed (78)` naming `ui/ZzPlanted.jsx:1 raw <button> outside the shared controls` and `raw control or heading: button`, and after I deleted the file the scan went back to `78 passed (78)`. The component page itself is a new file and passes. |
| 5 | Every existing destination keeps its controls and its look: the built app's existing pages compare the same before and after, and the existing Button, Checkbox, Radio, Select and Segmented render on them exactly as before | VERIFIED | `git diff d640fb72 HEAD -- app` changes four existing files only: `router.jsx` (one import, one route, no link), `tokens.css` (24 lines added, none removed), `tokens.test.js`, and `tabindex-scan.test.js` (test file); plus `package.json` and `package-lock.json` for the exact `playwright-core` devDependency. `ui/Button.jsx`, `Checkbox.jsx`, `Radio.jsx`, `Select.jsx`, `Segmented.jsx` and every existing destination file are untouched. I ran `13-check.sh`: `ROUTES PASS 11` (eleven states of the existing destinations, shot in WebKit at 1366 with a coarse pointer, equal to `13-baseline.json` taken before any edit) and `UNCHANGED PASS 47 allowed, 15 untouched`. No existing file imports the library (the only importers of `library/` are `Components*.jsx`). The recipe-record-pen baseline holds Segmented, defect Checkbox and tasting-axis Radio in the DOM. |

**Score:** 5/5 truths verified (0 present, behavior-unverified). The device layer of truths 2 and 5 is carried by the two human items below.

### Requirements Coverage

Every ID in the plans' `requirements:` frontmatter is accounted for in `REQUIREMENTS.md`. REQUIREMENTS.md maps no other requirement to Phase 13, so there are no orphans.

| Requirement | Source Plans | Description | Status | Evidence |
|-------------|--------------|-------------|--------|----------|
| COMP-01 | 13-02 to 13-11 | New-in-v2.1 controls are shared components that own their look; the only switch is Sheet or App; no new page styles a control by where it sits | SATISFIED | The components above, with `className` and `style` stripped. The scan's stylesheet rules forbid element or classless selectors in a new page stylesheet and any `sc-` selector outside the library. `library-source.test.js` holds the library's own rules (token-only values, no `dangerouslySetInnerHTML`, no store import). `components-ring.test.js` (five WebKit tests) held the ring, box stability and the Word's hit area. |
| COMP-02 | 13-03 to 13-09, 13-11 | The whole library is listed with its states and designed in one pass; App look complete, Sheet look only where a Sheet needs it | SATISFIED | Sketch 018 (design pass) plus the built `/components` page with `PASS coverage` over all 114 target cells. The form controls are designed and left unbuilt by decision 17. |
| COMP-03 | 13-04, 13-10 | A scan test fails when a new page uses a raw control in place of a shared component | SATISFIED | See truth 4, including my own planted-file run. |
| COMP-04 | 13-01, 13-10 | Existing destinations keep their controls and their look; none is swapped | SATISFIED | See truth 5. |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/src/ui/library/*.jsx` (15 components plus `.css`) | One shared component per control | VERIFIED | Real markup, not stubs (2246 lines across the folder including tests). Each is imported by `Components*.jsx`. |
| `app/src/ui/ComponentsPage.jsx`, `ComponentsActions.jsx`, `ComponentsPieces.jsx`, `ComponentsSheet.jsx` | The page of its own, every state | VERIFIED | Routed at `/components` and reached by address only (no link anywhere, D-13). The title takes focus on arrival. |
| `app/src/ui/tabindex-scan.test.js` | New-page scan | VERIFIED | See truth 4. |
| `app/tests/components-ring.test.js` | D-18 ring floor, box stability, hit area, in WebKit | VERIFIED | Part of the 5070-test suite that passed. Its own scratch mutation failed all five tests. |
| `13-baseline.json`, `13-route-shots.mjs`, `13-unchanged-check.mjs`, `13-board-check.mjs`, `13-tab-walk.mjs`, `13-check.sh` | Evidence tooling | VERIFIED | I ran `13-check.sh`; it ended `PHASE13 PASS`. |
| `13-ipad-rows.md` | Mark's two device rows | VERIFIED | Ten numbered steps and seven; every step walked in WebKit except the finger-held steps. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `router.jsx` | `ComponentsPage` | `{ path: '/components', Component: ComponentsPage }` | WIRED | Confirmed in the diff. No nav link to it. |
| `ComponentsPage.jsx` | the three section files and `PageNotice` | imports and render | WIRED | The built page contains 31 live Tab stops (walk output). |
| Library components | `StatusMark`, `Heading`, `Body`, `Actions`, `ResultLine` | imports | WIRED | Read in source: `StateBlock`, `InPlaceChoice`, `StatePanel`, `ReadingLayout`, `EntryRow` compose them. |
| Existing destinations | Library | none | Correctly absent | COMP-04. |

### Data-Flow Trace (Level 4)

Not applicable. The library takes every word from the caller (D-16) and reads no store; the `/components` page uses literal sample words. `BarStatusItem` takes a state and words only, and no real sync state exists until Phases 16 and 17. This is by design, not a stub.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Whole app suite | `cd app && npx vitest run` (inside `13-check.sh`) | `Test Files 147 passed`, `Tests 5070 passed` | PASS |
| Frozen list equals the phase-start tree | `13-check.sh` frozen step | `PASS frozen 50 entries match d640fb72` | PASS |
| Scan fails on a planted raw control | planted `app/src/ui/ZzPlanted.jsx`, ran `tabindex-scan.test.js`, deleted the file | `2 failed`, then `78 passed` after removal | PASS |
| Boards side by side with `/components` in WebKit | `13-board-check.mjs --selftest --complete --evidence` | `BOARD PASS 103 cells, 19 live` | PASS |
| Existing destinations equal their baseline | `13-route-shots.mjs compare` | `ROUTES PASS 11` | PASS |
| No existing file changed outside the D-19 set | `13-unchanged-check.mjs` | `UNCHANGED PASS 47 allowed, 15 untouched` | PASS |
| iPad rows' steps walked in WebKit | `13-tab-walk.mjs` | `WALK PASS 7 steps`, 31 live stops in page order | PASS (device-unverified) |

The build went to a scratch folder under `$TMPDIR`. I did not write `app/dist`, start a dev server or touch Mark's preview on port 4173. The one file I created, the planted `ZzPlanted.jsx`, is deleted and `git status` shows no `app/` change.

### Probe Execution

Step 7c: SKIPPED. The phase declares no `scripts/*/tests/probe-*.sh` probes; its one gate is `13-check.sh`, which I ran (see above).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `app/src/ui/library/Button.jsx` | 31-41 | A busy `type="submit"` Button still submits its form (a busy Button drops `onClick` only). Code review WR-01. | Warning | Unreachable today: no caller uses a form or `type="submit"`. It must be fixed before a v2.1 page puts a library Button in a form. Bishop reproduced it in a harness (submits 4, onClick 0). Disposition: open. |
| `app/src/ui/library/Button.jsx` | 17-21, 31-41 | An unknown `variant` renders Filled silently (WR-04); a busy Word has no busy look (WR-02). | Warning | Every other library component throws on an unknown value. No v2.1 caller affected. Disposition: open. |
| `app/tests/components-ring.test.js` | n/a | The app suite now needs a production build and an installed Playwright WebKit (WR-03). | Warning | Without them `npm test` is red. `13-check.sh` runs it fine here. Disposition: open. |
| `app/src/ui/ComponentsPieces.jsx` (live Entry list) | n/a | A double press on Clear clears two rows (state machine audit item N1, confirmed). | Warning | Only on /components, no stored data. The 44 by 44 hit area of the next row's Clear covers the first press point. The jsdom tests cannot see it (no layout). Filed as `bug-p13-entry-clear-double-press-clears-two`; not fixed, per the project rule. |
| `app/src/ui/library/InPlaceChoice.jsx` | n/a | Escape does nothing while the choice is open (audit item 3). | Info | A spec gap. Filed as `decide-p13-in-place-choice-escape`. |
| Library files, `ComponentsPieces.jsx` | n/a | IN-01 to IN-05 (a `count` of 0 dropped, warnings keyed by text, `/components` blocks fixed 640px wide, `{...rest}` on the Current span, prototype keys defeat the unknown-value check) | Info | Recorded in `13-REVIEW.md`, none a must-have. |

No `TBD`, `FIXME`, `XXX`, `TODO` or `HACK` marker in any non-test file the phase changed. `dangerouslySetInnerHTML` appears only in test files that assert its absence. `13-SECURITY.md` records `threats_open: 0`. The review has 0 critical findings.

### Notes on assumptions held for Mark

- A1 (the heading ring is drawn on `:focus`, not `:focus-visible`, so a click on a heading's text also shows the ring), A2 (one Heading with a `kind` prop and no `look` prop) and A7 (Body, Section and Actions as small library pieces the boards draw inside the built pieces): planner assumptions, still held for Mark (13-04-SUMMARY). A2 bears on truth 2: Heading has no Sheet switch, which is consistent with CONTRACT section 1 (the Sheet's Heading is drawn from the build and not changed in v2.1). A1 bears on the iPad row 1 step 1 and step 4, where a ring on a heading is expected.
- 13-03's deviation: `.cp-page { font-size: initial }`, so `/components` measures at the board's inherited 16px where the app body is 15px. 13-10 states that no ring, box-stability or hit-area test hardcodes a size that depends on it. The rows' wording "closer than half the word's height" and the walk's 12px taps assume the 18.19px Word that 16px gives. This bears on truth 2, but only for how `/components` is measured, not for how the library components render on a later page.
- The existing page notice and announcer are shown as built (D-06) and are not changed.

### Human Verification Required

#### 1. check-p13-components-tab-walk

**Test:** On the iPad (Safari, landscape, Magic Keyboard, Full Keyboard Access off), served from `npm --prefix app run build && npm --prefix app run preview -- --host`, open /components. Walk the ten steps in `13-ipad-rows.md` row 1.
**Expected:** A rounded ring on the Page title on arrival; Tab reaches every live control in page order with rounded rings; the choice opens with the ring on its question and closes to Sign out; Clear moves the ring to the next row's link, the row above, then the Entry row heading; the last link has the one square ring.
**Why human:** The iPad's own Tab behaviour cannot be proven in Playwright WebKit on a Mac.

#### 2. check-p13-components-taps

**Test:** On the same set-up, walk the seven steps of row 2: a finger held on a Filled button, an Outline button, the Word and a Bar status item, then a tap just above and just below Clear straight after a scroll.
**Expected:** The pressed look shows under a finger on each (A12); a tap in the 44 by 44 area clears the row; the first tap after a scroll reaches the Word.
**Why human:** A finger held on a control cannot be made in WebKit on a Mac.

I could not confirm that the two rows are on Mark's List: I have no ArtifactData here. 13-10-SUMMARY says the orchestrator writes them from `13-ipad-rows.md`.

### Gaps Summary

No gaps. All five roadmap success criteria and all four requirement IDs (COMP-01 to COMP-04) are met in the codebase and in the gate I ran myself. The open items are two device rows, which are Mark's, and the warnings above, none of which a v2.1 page can reach today. The one warning to carry into Phase 14 and later is WR-01: fix the busy submit before any page puts a library Button in a form.

---

_Verified: 2026-11-30T16:05:00Z_
_Verifier: Claude (gsd-verifier)_
