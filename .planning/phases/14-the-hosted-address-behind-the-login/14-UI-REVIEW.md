# Phase 14 UI review

Sid ran the Impeccable audit of the changed surface (the project's override of the generic 6-pillar audit). Advisory: it does not block verify. Source of truth: `.impeccable/critique/2026-12-02T04-34-09Z__app-src-ui-privacypage-jsx.md`.

## Verdict

**Ships. 19/20, Excellent** (Accessibility 4, Performance 4, Theming 3, Responsive 4, Implementation integrity 4). No P0, P1 or P2; three P3, none of which needs build work before the deploy.

/privacy is the approved board, made only of library pieces, and it reads well. The amendment holds as decided in both engines:
- 32 above a section heading, 6 under it, and 12 between blocks (decision 38);
- step numbers 12 before the words, on the words' first baseline (0.00), with the list role kept (decision 39);
- 6 under the title, and the focus ring exactly 2.0 clear of the date's box (decision 40).

Home's foot link sits 32.0 under the last row, and a tap lands on it over 190.5x44.5. Phase 13's hit-area finding is closed (decision 35).

The standing axes pass: blank stays blank (nothing on the page is blank), and no colour carries state. The For Sid note on section rhythm (2026-10-01, not promoted) passes its test on this page: a section heading (18/600, 32 above, 6 under) never reads as one more item. **Nothing here is device-verified.**

Method:
- **Build:** HEAD 7c76fdf1 built to a scratch `--outDir` (app/dist untouched, because Mark deploys it by hand), served by `vite preview` on 127.0.0.1:4173. One Vite process, stopped at the end.
- **Engines:** Playwright WebKit at 1366x1024 with a coarse pointer (hasTouch), every measure repeated in system Chrome at the same size and pointer. 393 in both engines, for overflow only.
- **Measures:** real DOM only: `getBoundingClientRect`, `getComputedStyle`, per-character ranges, `elementFromPoint` every quarter px, `ariaSnapshot`, tap, Enter and Tab walks, and full-page pictures read by eye.
- **Board conformance:** re-run on this build: `14-policy-conform.mjs --selftest` ends `CONFORM PASS 48 elements`.
- **Not run:** `impeccable detect`, which is blind to JSX.

## Measured against the decisions

| Measure (WebKit; Chrome where different) | Decision | Built |
|---|---|---|
| Body to Steps, Steps to Body | 38: 12 | 12, 12 |
| Section heading above / under (all eight) | 38: 32 / 6 | 32 / 6 |
| Step to step | 39: 12 | 12, 12 (/privacy and both /components lists) |
| Number to words; baselines | 39: 12; 0 | 12.0; 0.00 on all three |
| Number | 39: Body size, 600, tabular, aria-hidden | 15px/600/tabular-nums, hidden; 9.6 (8.3) wide each |
| List | 39: `role="list"`, 65ch | role list (WebKit tree: list > 3 listitem); 598.9 (542.1) |
| Title to date; ring to date box | 40: 6; 2 clear | 6.0; 2.0 |
| Title on arrival | 30: focused, ringed | yes, by address, by tap from Home and by Enter; 2px ink, 2px off, 4px corner |
| Home foot | D-12: 32 under the last row | 32.0; gutter under it 48; box 189.3x18.2 (187.9), taps 190.5x44.5 (188.5x44.5) |
| Back link | 35: 44 tap | box 69.8x20, taps 70.5x44.5 |
| Contrast on white | AA | body and headings 18.42, date 7.00, both links 4.55 |
| Overflow | none | scrollWidth = innerWidth at 1366 and 393, Home and /privacy, both engines |
| Other origins | "loads only its own files" | 0 requests off the origin, both engines |

## Findings, most severe first

### 1. P3: Steps reads Notebook-named tokens for an App-look library piece

- **Where:** `app/src/ui/library/Steps.css`. `.sc-steps` and `.sc-step__n` read `--app-notebook-size-body`, and `.sc-step__n` reads `--app-notebook-desc-leading`.
- **Measured:** these two tokens are read 9 times across `library/*.css`, in Body, EntryRow, InPlaceChoice and Steps; Steps adds 3. Computed 15px / 22.5px, correct today.
- **Breaks:** two contexts with `app-*` role tokens; shared size tokens stay one value app-wide. A later retune of the Notebook's description would move every v2.1 step and paragraph. This is Phase 13 snapshot finding 5 spreading, as that snapshot predicted.
- **Fix:** `/gsd-quick`, when the type-role token rename is scheduled. Add an app-prefixed body-size and body-leading role token holding today's values; Body, Steps, EntryRow, InPlaceChoice and the board generator `libamend.py` read it. No visible change.

### 2. P3: The 65ch measure holds 70 to 92 characters a line on the one long-prose page

- **Where:** `--measure-prose` as read by `.sc-body` and `.sc-steps` on /privacy.
- **Measured:** every full line of the 13 Body paragraphs, counted by character ranges.
  - WebKit: 29 lines, min 70, median 84, max 92, at 598.9px.
  - Chrome: 36 lines, median 77, max 84, at 542.1px.
  - Why: `ch` is the width of the grotesk's "0", which is wider than its average letter.
- **Breaks:** nothing. DESIGN.md "Prose never runs past a 65ch measure" (`.impeccable/design-full.md` line 493) is met. The sketch 019 README recorded the 92, and Mark approved the page as drawn. This is the first page that is read top to bottom, so the line length shows here first.
- **Fix:** none recommended. Narrowing it for this page alone would be a named exception the board does not draw. If Mark wants it looked at, it is a library board question (the policy drawn at about 60ch beside 65ch), not build work.

### 3. P3: Back to Home lands at the top with focus on the body

- **Where:** the Back link on /privacy, and Home (an existing destination, COMP-04).
- **Measured, both engines:**
  - From Home scrolled to the foot (scrollY 279), a tap on the link opens /privacy at scrollY 0 with the title focused and ringed.
  - Tapping Back gives `/`, scrollY 0, with BODY active.
  - The foot link is Home's last Tab stop at 1366 (32 of 32).
- **Breaks:** no decision. Decision 30 covers arrival on a library page, and Home takes no arrival focus anywhere today.
- **Fix:** none. Recorded so it is not filed again. If return focus is ever drawn, it is app-wide (every way back to Home), and a board question first.

## For Mark

Nothing needs a decision before the deploy. One item could go to Mark if he wants it, as a `look` row: the measure (finding 2). He approved the page at this measure on 2026-11-30, so my recommendation is to leave it.

## Not verified

- **Device:** nothing was checked on the iPad. Taps were asked of the engine, not made with a finger.
- **Screen reader:** none was run; the structure above is the engine's accessibility tree.
- **Hosted address:** not audited (behind Access). "No other origin" holds for the local build only.
- **Chrome 404:** Chrome logged one "Failed to load resource: 404" on a fresh profile's first /privacy load, while no page request returned 4xx. The build has no favicon and `/favicon.ico` answers 404, so it is most likely Chrome's own favicon request. That probably also explains Phase 13's unexplained 404. It is not this phase's surface.
