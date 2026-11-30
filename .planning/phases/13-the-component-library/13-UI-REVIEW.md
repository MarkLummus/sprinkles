# Phase 13 UI review

Impeccable audit of the changed surface (project override of the generic 6-pillar audit), run by Sid. Advisory; does not block verify. Source of truth: `.impeccable/critique/2026-11-30T15-57-22Z__app-src-ui-componentspage-jsx.md`.

## Verdict

**Ships. 16/20, Good** (Accessibility 3, Performance 4, Theming 3, Responsive 3, Implementation integrity 3). No P0, no P1; three P2, three P3. The library is right, not only matched: one component per piece, the look a prop on the element, every value a token, every live ring present and rounded as decisions 18 to 22 say, no colour carrying a sync state. Two of the three P2 findings are gaps in sketch 018 rather than build faults, and need Mark before any build work: the Outline button's pressed and busy label fails contrast, and the Standalone and Back links never got the Word's 44px hit area. Blank stays blank: passes. No colour carries state: passes for every sync state; one way to break it is open (finding 3). **Nothing here is device-verified.**

Method: HEAD d31145c2 built to a scratch `--outDir "$TMPDIR/sprinkles-13-ui/dist"` (app/dist and Mark's `vite preview` on 4173 untouched; no Vite process started), served on an ephemeral 127.0.0.1 port by `08-walk-server.mjs`, driven in Playwright WebKit at 1366x1024 with a coarse pointer (hasTouch), every measure repeated in system Chrome at the same size and pointer. 393 measured for information only. Real DOM only (`getBoundingClientRect`, `getComputedStyle`, `elementFromPoint` every quarter px, a 60-press Tab walk). In-page detector run as a URL scan of /components (6 findings, 2 confirmed, 2 judged false positives, 2 advisory). Board conformance not redone (BOARD PASS 103 cells, 19 live; ROUTES PASS 11). Known items not re-filed: 13-REVIEW.md WR-01 to WR-04, IN-01 to IN-05.

## Findings, most severe first

### 1. P2: The Outline button's pressed and busy label fails contrast

- **Where:** `app/src/ui/library/Button.css`, the `.sc-btn.sc-btn.sc-btn--outline:active, [data-state="pressed"], [data-busy]` rule; the same on `actions-and-places.html`.
- **Measured:** label #1475dd on #f3f4f2 = 4.12:1 at 14px/600 (needs 4.5:1). Detector: low-contrast on the pressed still and the three busy Outline stills. Busy is held for the length of the work: the State block's busy Outline reads "Sending" on that surface. Rest 4.55:1 and hover pass.
- **Violates:** WCAG 2.2 SC 1.4.3 (AA). Decision 9 chose the surface; the label colour fell through from rest and was never chosen.
- **Fix:** board first (Sid, `controls.py`): the label takes `--app-blue-pressed` #1163bc, 5.38:1 on #f3f4f2, the colour Filled already uses for pressed, so no new colour. **Mark decides** (decide row needed; recommended: as above). Then `/gsd-quick`: `color: var(--app-blue-pressed)` on that one rule; re-run `13-board-check.mjs` against the new snapshot.

### 2. P2: The Standalone and Back links take an 18px tap; the Word beside them takes 44

- **Where:** `app/src/ui/library/TextLink.css` (no hit area), `Button.css` (`.sc-link--word::after`); the boards draw the same.
- **Measured (WebKit, coarse; Chrome within 1px):** Entry row "Open batch" 86.1x18.2, takes taps over 87x19; "Clear" beside it 43.6x18.2, takes taps over 44.5x44.5. Back link "This device" (Reading layout) 106.6x20, taps over 107.5x20.5. "Privacy and network policy" 189.3x18.2, taps 19 tall. In every Entry row the action that goes somewhere is the smaller target.
- **Violates:** the house floor, 44px on a coarse pointer, one value app-wide (app.css `@media (pointer: coarse)`; sketch findings). Passes WCAG 2.5.8 by its spacing exception. Decision 13 says the Standalone link "is drawn the same" as the Word; decision 32 settled the hit area for the Word only. A gap in my board.
- **Fix: Mark decides** (decide row needed). Recommended: the Standalone and Back links take the same unseen hit area, 44 tall and at least 44 wide; the Inline link (inside a sentence) and the Sheet look do not. Board first, then `/gsd-quick`: move the `::after` rule from `.sc-link--word` to every App-look `.sc-link` that is not `--inline`, `position: relative` on `.sc-link`; re-run the board check and a hit sweep on the Entry row (Open batch and Clear stand 20px apart; their areas must not meet).

### 3. P2: Busy can be carried by colour alone

- **Where:** `app/src/ui/library/Button.jsx`; the "Live busy" cells in `app/src/ui/ComponentsActions.jsx`.
- **Measured:** a busy Filled button differs from rest only in shade (#1163bc against #1475dd): same box, same border, same words unless the caller changes them. /components' one live busy example reads "Send now", background rgb(17, 99, 188), `aria-busy="true"`: the page's working example models the use the contract forbids. A busy Outline has a second cue, its 2px border.
- **Violates:** CONTRACT section 3 ("Busy: the pressed look held, the label changed"); DESIGN.md Don't (interaction state on colour alone); the standing axis, no colour carries state.
- **Fix:** `/gsd-quick`: the "Live busy" cells say "Sending"; Button.jsx's header states that a busy caller changes the words. The state rows' Busy stills stay as the board draws them. WR-02 (busy Word, no look) stays as filed.

### 4. P3: /components' heading outline has three h1 and skips levels

- **Where:** `app/src/ui/ComponentsPieces.jsx`, the live State panel and Reading layout cells.
- **Measured:** 32 live headings (35 more inside inert stills): h1 "Components", h1 "Couldn't finish", h1 "Privacy and network policy"; h2 "To look at" and "Up to date" under h3 section headings; h1 then h3 (detector, skipped-heading). Both engines.
- **Cause:** A2 fixes the level by kind, and two pieces are whole pages. On a real v2.1 page they are the page.
- **Fix:** none recommended; recorded so it is not filed again.

### 5. P3: App-look pieces read Sheet and Notebook tokens

- **Where:** `Heading.css` (`--sheet-leading-section`, `--app-notebook-identity-size`, `--app-notebook-name-leading`, `--app-notebook-pen-cue-line-h`), `TextLink.css` App look (`--sheet-leading-control`), `ResultLine.css` (`--sheet-leading-helper`), `Body.css`, `EntryRow.css`, `InPlaceChoice.css` (`--app-notebook-size-body`, `--app-notebook-desc-leading`). The board writes the same.
- **Violates:** two contexts, `sheet-*` and `app-*` prefixes (the code rename is pending). A retune of the Notebook's version heading or the Sheet's helper leading would move every v2.1 section heading and result line.
- **Fix:** with the pending token rename, a `/gsd-quick`: app-prefixed role tokens (body, section heading, block heading, link leading) pointing at today's values, so one value is kept; the library and the board generator read them. No visible change.

### 6. P3: Two rhythms for a heading over its words; a block heading smaller than its body

- **Where:** `Heading.css` (`.sc-section > .sc-h2`, 12px under), `ReadingLayout.css` (`.sc-read .sc-h2`, 6px under); the block heading in `InPlaceChoice.jsx` and `ResultLine.jsx`.
- **Measured:** a section heading stands 12px over its body in a Section and 6px in the Reading layout. The block heading is 14/600 over 15/400 (the In-place choice's question over its warnings, the Advice title over its body): told apart by weight alone. ReadingLayout.jsx's comment says a Section inside it ties margins; nothing guards it.
- **Touches:** the note for Sid on section rhythm (2026-10-01, not promoted): on new pages a section heading must not read as one more item. The section heading meets it; the block heading only just.
- **Fix:** no build work now. A board question for round 2: one heading-to-body gap and the block heading's size. Then a `/gsd-quick`.

## Asked of this review

- **The 16px base on /components (`.cp-page { font-size: initial }`, 13-03 deviation): it does not matter; keep it.** With `.cp-page` set back to the app body's 15px, 0 of 415 library elements change size by more than 0.5px in either engine (largest: the Reading layout specimen, 0.37px taller in WebKit, from the page's own grey bars). The only inherited value in the library is `.sc-advice`'s `65ch` (634.8px at 16, 598.9px at 15), and its own body text already caps it at 598.9. The pieces set their own sizes, so they look the same on a 15px page.
- **A1 (heading ring on `:focus`): keep.** WebKit: script focus on arrival matches `:focus-visible`, but after a tapped action ("Move focus to the heading") focus lands on h2 "To look at" with `:focus-visible` false, and the ring shows only because of `:focus`. With `:focus-visible` the board's "After a press: the Lead has focus" ring would vanish on the iPad. The cost, measured in both engines: a click or tap on a heading's text draws its ring. That ring tells the truth, since the next Tab goes on from there. Confirm on the iPad walk.
- **A2 (one Heading with `kind`, no `look`): keep.** The four kinds are the board's four roles; a fixed element per kind suits v2.1's flat pages. The only cost is finding 4, on the specimen page. Add no `level` prop until a page needs one.
- **A7 (Body, Section, Actions as library pieces): keep Body and Actions; keep Section with its rhythm open.** Body carries the library's body role onto new pages; Actions holds the button row in the caller's order (Cancel first). Section's 12px disagrees with the Reading layout's 6px and cannot stand inside it (finding 6); settle that in round 2.

## What works

- 31 live Tab stops in page order in both engines, none of the stills reachable; every ring 2px ink, 2px off, 10px corner on boxes and items, 4px on words and links, square on the Sheet-look link. The Page title takes focus on arrival with its ring.
- Sync state is said in words, then the mark's shape; attention adds an ink outline, never a colour.
- No spinner, no disabled state: busy is the pressed surface and the caller's words.
- The In-place choice puts the safe answer in the Filled button and the one that loses data in an Outline, Cancel first.
- No overflow at 1366 in either engine; zero console errors in WebKit.

## Information only

- 393 (phone work deferred): `scrollWidth` 664 at `innerWidth` 393, 271 elements past the right edge. The fixed 640 widths are IN-03.
- Contrast that passes: Filled white on #1475dd 4.55:1, on hover 5.04:1, on pressed 5.94:1; quiet body #595959 on white 7.0:1; Bar status item pressed, ink on #d6dad7, 13.0:1.

## Not verified

- Nothing on the iPad. Hit areas were asked of the engine, not tapped. `:active` under a finger is A12, held for the 13-ipad-rows check.
- `(hover: hover)` was false in both engines under coarse emulation; the real hover looks were seen only as stills.
- No screen reader; the heading outline was read from the DOM.
- Chrome's first run logged one 404 console error that a second run did not reproduce.

## Next

1. Two decide rows for Mark (findings 1 and 2). Sid redraws the boards on his answers.
2. One `/gsd-quick-batch` for findings 1, 2 and 3 once he has answered.
3. Findings 5 and 6 wait: the token rename, and the round 2 boards.
