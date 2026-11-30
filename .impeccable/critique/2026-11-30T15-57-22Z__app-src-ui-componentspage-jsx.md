---
target: the Phase 13 control library (app/src/ui/library/) and the /components page that shows it, at 1366 coarse
p3_count: 3
url: 
pr: 
title: "Sprinkles"
total_score: 16
max_score: 20
na_heuristics: 
p0_count: 0
p1_count: 0
p2_count: 3
heuristics: [{"n":1,"dimension":"Accessibility","score":3},{"n":2,"dimension":"Performance","score":4},{"n":3,"dimension":"Theming","score":3},{"n":4,"dimension":"Responsive","score":3},{"n":5,"dimension":"Implementation Integrity","score":3}]
target_identity: "file:/Users/mark/Documents/projects/sprinkles/app/src/ui/ComponentsPage.jsx"
target_fingerprint: "sha256:54d017db5d7cd633cf209a57138cc80a4c03e17ff7b5c94c3462274183b935dd"
target_path: /Users/mark/Documents/projects/sprinkles/app/src/ui/ComponentsPage.jsx
timestamp: 2026-11-30T15-57-22Z
slug: app-src-ui-componentspage-jsx
---
Method: Impeccable audit (5 dimensions, /20), run by Sid as the Phase 13 UI review (`.claude/skills/gsd-ui-review/`). Target: HEAD d31145c2, built with `vite build --outDir $TMPDIR/sprinkles-13-ui/dist` (app/dist untouched, no Vite process started), served from that scratch build by `08-walk-server.mjs` on an ephemeral 127.0.0.1 port. Measured in Playwright WebKit 1366x1024 with a coarse pointer (hasTouch), and checked in system Chrome at the same size and pointer. 393 measured for information only (phone work is deferred). Nothing here is device-verified.

The target file is `app/src/ui/ComponentsPage.jsx`, the page that renders every library piece; this snapshot self-closes when that file changes.

Authority: sketch 018 (`.planning/sketches/018-control-library/`, README decisions 1 to 33, CONTRACT sections 1 to 5, the four boards with their CSS). The board match itself is already proved by the phase (BOARD PASS 103 cells, 19 live; ROUTES PASS 11). This audit judges whether the pieces are right, not whether they match.

Already on record and not re-filed: 13-REVIEW.md WR-01 to WR-04 and IN-01 to IN-05 (IN-03 is the fixed 640 width).

## Audit Health Score

| # | Dimension | Score | Key Finding |
|---|-----------|-------|-------------|
| 1 | Accessibility | 3 | Outline pressed and busy label 4.12:1 (needs 4.5:1); Standalone and Back links take an 18 to 20px tap on a coarse pointer while the Word beside them takes 44 |
| 2 | Performance | 4 | No motion, no layout reads in loops; /components is in the main chunk (not measured further) |
| 3 | Theming | 3 | Every value is a token, but App-look pieces read `--sheet-*` and Notebook-named tokens |
| 4 | Responsive Design | 3 | No overflow at 1366 in either engine; 393 overflows (information only, IN-03) |
| 5 | Implementation Integrity | 3 | One library owns every look; busy can be shown by colour alone; two heading-to-body rhythms |
| **Total** | | **16/20** | **Good** |

## Implementation Integrity Verdict

**Pass.** The library is a coherent, product-specific system: one component per piece, the look a prop on the element, no caller class or style, every value a token, the Round Ring Rule held on every live control. Measured on /components in WebKit: 31 Tab stops, every one in page order, none of the stills reachable; every ring 2px ink, 2px off, with a 10px corner on boxes and items and a 4px corner on words and links, and a square ring on the one Sheet-look link (0px), as decisions 18 to 22 say. Chrome gives the same 31 stops and corners. The Page title takes focus on arrival with its ring (decision 30). Zero console errors in WebKit.

**Deterministic scan (in-page detector, URL scan of /components at 1366x1024, Chromium):** 6 findings.
- low-contrast: text #1475dd on #f3f4f2, 4.1:1 (need 4.5:1), the Outline pressed still "and 3 more" (the three busy Outline stills). Confirmed; finding 1.
- skipped-heading: h1 "Couldn't finish" followed by h3 "Result line". Confirmed; finding 4.
- heading-rhythm on `h3.sc-h3` "Keep this device's copy?" and `h2.sc-h2` "To look at": judged false positives, both are specimen cells in the page's grid, not page structure.
- straggler (advisory) on two sample sentences ("short.", "copy."): the boards' sample words, which the board fixes for pieces, not wording (README, Open). Not filed.

## Executive Summary

- Audit Health Score: **16/20** (Good). Advisory; nothing blocks verify.
- Issues: P0 0, P1 0, P2 3, P3 3.
- The pieces are right. Three things are not yet right, and two of them are mine (the board), not the build's: the Outline's pressed and busy label fails contrast, and the Standalone and Back links never got the Word's 44px hit area.
- Next: two decide rows for Mark (Outline pressed label colour; link hit area), then one `/gsd-quick-batch` once he answers.

## Detailed Findings by Severity

### [P2] 1. The Outline button's pressed and busy label fails contrast
- **Location:** `app/src/ui/library/Button.css` (the `.sc-btn.sc-btn.sc-btn--outline:active`, `[data-state="pressed"]` and `[data-busy]` rule); the same rule on `actions-and-places.html`.
- **Category:** Accessibility.
- **Evidence:** label `--app-blue-text` #1475dd on `--app-surface-subtle` #f3f4f2 = 4.12:1, at 14px/600 (not large text). The detector flags the pressed still and the three busy Outline stills. Busy is held for as long as the work takes: the State block's busy cell is an Outline reading "Sending" on that surface. Rest (4.55:1 on white) and hover pass.
- **Standard:** WCAG 2.2 SC 1.4.3 (AA).
- **Decision it meets:** README decision 9 (pressed: the subtle surface with the 2px border). The decision is about the surface; the label colour was never chosen, it fell through from rest.
- **Fix:** board first (Sid, canvas generator `controls.py`): the Outline pressed and busy label takes `--app-blue-pressed` #1163bc, 5.38:1 on #f3f4f2, the colour Filled already uses for pressed, so no new colour. Mark decides. Then `/gsd-quick`: add `color: var(--app-blue-pressed)` to that one rule in Button.css, re-run `13-board-check.mjs` against the new snapshot.

### [P2] 2. The Standalone and Back links take an 18px tap; the Word beside them takes 44
- **Location:** `app/src/ui/library/TextLink.css` (no hit area), `Button.css` (`.sc-link--word::after`); the boards draw the same.
- **Category:** Responsive (touch targets).
- **Evidence (WebKit, coarse, `elementFromPoint` every quarter px):** Entry row "Open batch" box 86.1x18.2, takes taps over 87x19; "Clear" next to it 43.6x18.2, takes taps over 44.5x44.5. Back link "This device" (Reading layout, the way out of a read page) 106.6x20, taps over 107.5x20.5. Standalone "Privacy and network policy" 189.3x18.2, taps 19 tall. Chrome agrees within 1px. So in every Entry row the action that goes somewhere is a smaller target than the one that puts a notice away.
- **Standard:** passes WCAG 2.5.8 (AA) by the spacing exception (no 24px circle overlaps another target in the rows measured). Fails the house floor: 44px on a coarse pointer, one value app-wide (app.css `@media (pointer: coarse)` floor; sketch findings "44px touch targets").
- **Decision it meets:** decision 13 ("the Word's one drawing ... 44px hit area. The Standalone link is drawn the same"); decision 32 settled the hit area for the Word only, and the README says the Standalone link "was not part of the question". This is a gap in my board, not a build fault.
- **Fix:** Mark decides (recommended: the Standalone and Back links take the same unseen 44x44-minimum hit area; Inline links and the Sheet look do not, being inside sentences and on paper). Board first, then `/gsd-quick`: move the `::after` rule from `.sc-link--word` to every App-look `.sc-link` that is not `--inline`, give `.sc-link` `position: relative`, re-run the board check and a hit sweep on the Entry row (Open batch and Clear stand 20px apart; their hit areas must not meet).

### [P2] 3. Busy can be carried by colour alone
- **Location:** `app/src/ui/library/Button.jsx` (busy keeps the caller's words), `app/src/ui/ComponentsActions.jsx` ("Live busy" cell).
- **Category:** Implementation Integrity.
- **Evidence:** a busy Filled button differs from rest only by shade, #1163bc against #1475dd: same box, same border, same words unless the caller changes them. On /components the one live busy example reads "Send now" busy (background rgb(17, 99, 188), `aria-busy="true"`), the words unchanged, so the page's one working example models the use the contract forbids. (A busy Outline does carry a second cue, its 2px border.)
- **Decision it breaks:** CONTRACT section 3 ("Busy: the pressed look held, the label changed"); DESIGN.md Don't ("make interaction state depend on color alone"); the standing audit axis, no colour carries state.
- **Fix:** `/gsd-quick`: the "Live busy" cells on /components read "Sending"; Button.jsx's header says a busy caller must change the words, as the contract does. The Busy cells of the state rows stay as the board draws them (they show the look; the next cell shows the words). WR-02 (busy Word has no look) is the same family and stays as filed.

### [P3] 4. /components' heading outline has three h1 and skips levels
- **Location:** `app/src/ui/ComponentsPieces.jsx` (live State panel and Reading layout cells).
- **Category:** Accessibility.
- **Evidence:** 32 live headings (35 more are inside inert stills): h1 "Components", h1 "Couldn't finish" (live State panel), h1 "Privacy and network policy" (live Reading layout); h2 "To look at" and h2 "Up to date" under h3 section headings; h1 then h3 (detector, skipped-heading). Both engines.
- **Cause:** A2 fixes a heading's level by its kind, and two pieces are whole pages. On a real v2.1 page they are the page, so this shows only on the specimen page, reached by address only.
- **Fix:** none recommended. Recorded so a later audit does not file it again.

### [P3] 5. App-look pieces read Sheet and Notebook tokens
- **Location:** `Heading.css` (`--sheet-leading-section`, `--app-notebook-identity-size`, `--app-notebook-name-leading`, `--app-notebook-pen-cue-line-h`), `TextLink.css` App look (`--sheet-leading-control`), `ResultLine.css` (`--sheet-leading-helper`), `Body.css`, `EntryRow.css`, `InPlaceChoice.css` (`--app-notebook-size-body`, `--app-notebook-desc-leading`). My board writes the same.
- **Category:** Theming.
- **Decision it meets:** two contexts, Sheet and App, `sheet-*` and `app-*` prefixes (2026-09-23; the code rename is still pending); one value app-wide (shared size tokens).
- **Why it matters:** a later retune of the Notebook's version heading or the Sheet's helper leading would move every v2.1 section heading and result line with no one asking for it.
- **Fix:** fold into the pending token rename: app-prefixed role tokens for the library's body, section heading, block heading and link leading, each pointing at today's value (one value kept), the library and the board generator reading them. A `/gsd-quick` when that rename is scheduled; no visible change.

### [P3] 6. Two rhythms for a heading over its words, and a block heading smaller than its body
- **Location:** `Heading.css` (`.sc-section > .sc-h2`, 12px under), `ReadingLayout.css` (`.sc-read .sc-h2`, 6px under), `InPlaceChoice.jsx` and `ResultLine.jsx` (block heading).
- **Category:** Implementation Integrity.
- **Evidence:** a section heading stands 12px over its body in a Section and 6px in the Reading layout. The block heading is 14/600 over 15/400 lines (the In-place choice's question over its warnings, the Advice title over its body), so it is told apart by weight alone. ReadingLayout.jsx's own comment says a Section inside it would tie margins, and nothing guards it.
- **Note for Sid (2026-10-01, section rhythm, not promoted):** the sync surfaces brief takes one thing from it for new pages: a section heading must not read as one more item. The section heading (18/600 over 15/400) meets it; the block heading meets it narrowly.
- **Fix:** no build work now. A board question for round 2 (page composition): one heading-to-body gap for the library, and whether the block heading takes the body's size. Then a `/gsd-quick`.

## Patterns & Systemic Issues

- The library carries the board's choices faithfully, so the gaps found are gaps in the board: the Outline's pressed label and the link hit area were never drawn as decisions. The fix order is board, Mark, then build.
- Type roles borrow tokens named for other places (finding 5). The pattern will spread with every v2.1 page unless the roles get names of their own.

## Positive Findings

- The ring: 31 live stops in both engines, all present, all in page order, every corner as decisions 18 to 22 say, the Sheet ring square. Arrival focus on the Page title works and shows its ring.
- No colour carries a sync state: the Bar status item says it in words, then the mark's shape, and attention adds an ink outline, never a colour.
- Busy has no spinner and no disabled state; the pressed surface plus the caller's words is quiet and honest.
- The In-place choice puts the safe answer in the Filled button and the one that loses data in an Outline, Cancel first.
- The 16px question (13-03 deviation), measured: with `.cp-page` at the app body's 15px instead of 16px, 0 of 415 library elements change size by more than 0.5px in either engine. The only inherited value is `.sc-advice`'s `65ch` (634.8px at 16, 598.9px at 15), which its own body text already caps at 598.9. It does not matter; keep it.

## The three held assumptions (Sid's view)

- **A1 (heading ring on `:focus`): keep.** Measured in WebKit: script focus on arrival matches `:focus-visible` (true), but after a tapped action ("Move focus to the heading") focus lands on h2 "To look at" with `:focus-visible` false, and the ring shows only because of `:focus`. With `:focus-visible` the board's "After a press: the Lead has focus" ring would vanish on the iPad. The cost is real but small: a click or tap on a heading's text draws its ring (both engines), and that ring tells the truth, because the next Tab goes on from there. Confirm on the iPad walk.
- **A2 (one Heading, a `kind` prop, no `look`): keep.** The four kinds are the board's four roles, and fixing the element by kind suits v2.1's flat pages. Its only cost is finding 4, on the specimen page. Add no `level` prop until a real page needs one.
- **A7 (Body, Section, Actions as library pieces): keep Body and Actions; keep Section, but its rhythm is open.** Body is what gives new pages the library's body role, and Actions holds the button row without reordering it. Section's 12px gap disagrees with the Reading layout's 6px, and it cannot stand inside a Reading layout (finding 6). Settle that in round 2.

## Recommended Actions

1. **[P2] `/impeccable shape`, then `/gsd-quick`**: Outline pressed and busy label to `--app-blue-pressed` (board, Mark's decide row, then Button.css).
2. **[P2] `/impeccable adapt`, then `/gsd-quick`**: the Standalone and Back links take the Word's hit area (board, Mark's decide row, then TextLink.css and Button.css).
3. **[P2] `/impeccable clarify`, as a `/gsd-quick`**: the Live busy cells say "Sending"; Button.jsx's header states the changed-words rule.
4. **[P3] `/impeccable typeset`**: app-prefixed type-role tokens with the pending token rename.
5. **[P3] `/impeccable layout`**: one heading-to-body gap and the block heading's size, in the round 2 boards.
6. **`/impeccable polish`** after the above lands, then re-audit /components.

Items 1 to 3 fit one `/gsd-quick-batch` once Mark has answered 1 and 2.

## Not verified

- Nothing on the iPad. Hit areas were asked of the engine, not tapped with a finger. `:active` under a finger is A12, held for the 13-ipad-rows check.
- `(hover: hover)` was false in both engines under coarse emulation, so the real hover looks were seen only as stills; whether the iPad with a trackpad reports hover is not known.
- No screen reader was run. The heading outline was read from the DOM, not from an accessibility tree.
- Chrome's first run logged one 404 console error that a second run on /components and / did not reproduce; WebKit logged none.
- The audit-storage copy (`impeccable audit-storage write`) was not run: this snapshot and 13-UI-REVIEW.md are the record, and nothing left the machine.
