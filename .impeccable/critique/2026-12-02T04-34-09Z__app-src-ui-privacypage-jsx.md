---
target: Phase 14's UI surface at 1366 coarse. The policy page at /privacy, Home's foot link, and the Reading layout amendment (Steps, 12px between blocks, 6px under the Page title) with its /components section
p3_count: 3
url: 
pr: 
title: "Sprinkles"
total_score: 19
max_score: 20
na_heuristics: 
p0_count: 0
p1_count: 0
p2_count: 0
heuristics: [{"n":1,"dimension":"Accessibility","score":4},{"n":2,"dimension":"Performance","score":4},{"n":3,"dimension":"Theming","score":3},{"n":4,"dimension":"Responsive","score":4},{"n":5,"dimension":"Implementation Integrity","score":4}]
target_identity: "file:/Users/mark/Documents/projects/sprinkles/app/src/ui/PrivacyPage.jsx"
target_fingerprint: "sha256:1f3613f892f0b4dd2a0425f3277b0ecb5e6219781835a15d7bafcbbc4566bb02"
target_path: /Users/mark/Documents/projects/sprinkles/app/src/ui/PrivacyPage.jsx
timestamp: 2026-12-02T04-34-09Z
slug: app-src-ui-privacypage-jsx
---
Method: Impeccable audit (5 dimensions, /20), run by Sid as the Phase 14 UI review (`.claude/skills/gsd-ui-review/`). Target: HEAD 7c76fdf1, built with `npm --prefix app run build -- --outDir <scratch>/dist` (app/dist untouched, because Mark deploys it by hand), served by `vite preview --outDir <scratch>/dist` on 127.0.0.1:4173, one Vite process, stopped afterwards. Measured in Playwright WebKit at 1366x1024 with a coarse pointer (hasTouch), and in system Chrome at the same size and pointer. Both engines were also measured at 393 for overflow only (phone work is deferred). Real DOM only: `getBoundingClientRect`, `getComputedStyle`, per-character ranges, `elementFromPoint` every quarter pixel, `ariaSnapshot`, and full-page pictures read by eye. Nothing here is device-verified.

The target file is `app/src/ui/PrivacyPage.jsx`, so this snapshot self-closes when that file changes.

Changed surface (`git diff --stat cdff0dbe HEAD -- app/src`): `PrivacyPage.jsx` and its route in `router.jsx`; the foot line in `RecipeList.jsx` and `.home__foot` in `home.css`; `library/Steps.jsx` and `Steps.css` (new); `library/ReadingLayout.css`; the amendment section in `ComponentsPieces.jsx`.

Authority: sketch 019 (`policy-page.html` R2_Policy, `home-link.html` R2_HomeLink, README decisions D-12 to D-24); sketch 018 decisions 30, 32, 35, 37 to 40 and CONTRACT section 6. Board match is already proved, and I re-ran it on this build: `14-policy-conform.mjs --selftest` ends `CONFORM PASS 48 elements`, selftest included. This audit judges whether the pieces are right, not whether they match.

Already on record and not filed again: the Phase 13 snapshot (2026-11-30, /components) findings 3 to 6. Its finding 2, the link hit area, is closed by decision 35 and measured closed below.

Note for Sid touched: `.planning/notes/2026-10-01-for-sid-section-rhythm.md` (not promoted). Its test, that a section heading must not read as one more item, is measured on /privacy below. It holds. No action beyond this audit.

## Audit Health Score

| # | Dimension | Score | Key Finding |
|---|-----------|-------|-------------|
| 1 | Accessibility | 4 | Clean outline (one h1, eight h2), list role kept in WebKit, title focused with its ring on arrival by tap and by Enter, 44px taps; the Back link's 4.55:1 is the narrowest pass |
| 2 | Performance | 4 | No request leaves the origin, no console error in WebKit; the page is plain text in the main chunk |
| 3 | Theming | 3 | Every value is a token, but Steps reads two more Notebook-named tokens (the Phase 13 finding 5 pattern, spreading as predicted) |
| 4 | Responsive Design | 4 | No overflow at 1366 or 393 in either engine; the long host name wraps inside the 353px column |
| 5 | Implementation Integrity | 4 | Library pieces only, no caller class or style, literal tabIndex on both links, words board-exact |
| **Total** | | **19/20** | **Excellent** |

## Implementation Integrity Verdict

**Pass.** /privacy is one Reading layout made of library pieces: one Back TextLink, one Page title, a date line, eight section Headings, 13 Body paragraphs, three of them the led steps of one Steps list. No raw control, no caller `className` or `style`, no markup from strings. Home gains one Standalone TextLink and one rule naming no `sc-` class (COMP-03, COMP-04). The amendment's numbers are what decisions 38 to 40 say, in both engines:

| Measure (WebKit; Chrome where different) | Decision | /privacy | /components amendment |
|---|---|---|---|
| Body to Steps, Steps to Body (the page has no Body directly after Body) | 38: 12 | 12, 12 | n/a |
| Section heading above / under | 38: 32 / 6 | 32 / 6, all eight | n/a |
| Step to step | 39: 12 | 12, 12 | 12, 12 (both lists) |
| Number to words | 39: 12 | 12.0 | n/a |
| Number baseline to words' first baseline | 39: 0 | 0.00, all three | n/a |
| Number | 39: Body size, 600, tabular, aria-hidden | 15px/600/tabular-nums, aria-hidden="true" | 9.6 wide (8.3) each |
| List width | 39: 65ch | 598.9 (542.1) | 598.9 (542.1) |
| `role` on the list | 39: list | list; `ariaSnapshot` gives list > 3 listitem in WebKit | list |
| Lead | 39: 600, absent when empty | 600 | no leading space without a lead |
| Title to date / ring to date box | 40: 6 / 2 clear | 6.0 / 2.0 | 6.0 |

**Deterministic scan:** `impeccable detect` was not run: it is blind to JSX, and a null result is not a pass. The CSS diff is 46 added lines; every value is `var()`.

## Executive Summary

- Audit Health Score: **19/20** (Excellent). Advisory; nothing blocks verify.
- Issues: P0 0, P1 0, P2 0, P3 3.
- The page is what Mark approved, and it reads well. The amendment does its job: a heading holds its paragraph (6), paragraphs stay one section (12), and sections stand apart (32). Nothing here needs fixing before the deploy.
- The three P3s: token names (a later `/gsd-quick` with the token rename), the measure holding up to 92 characters (record only, or a board question if Mark wants it), and Back to Home dropping focus to the top (record only).

## Detailed Findings by Severity

### [P3] 1. Steps reads Notebook-named tokens for an App-look library piece
- **Location:** `app/src/ui/library/Steps.css`: `.sc-steps` and `.sc-step__n` font-size read `--app-notebook-size-body`; `.sc-step__n` line-height reads `--app-notebook-desc-leading`.
- **Category:** Theming.
- **Evidence:** 9 reads of those two tokens across `library/*.css` (Body, EntryRow, InPlaceChoice, Steps); Steps adds 3. Computed 15px / 22.5px, which is right today.
- **Decision it meets:** two contexts, Sheet and App, with `sheet-*`/`app-*` role tokens; shared size tokens stay one value app-wide. This is the Phase 13 snapshot's finding 5, which said the pattern would spread with every v2.1 piece. Steps is the first case of it.
- **Fix:** no visible change. Fold into the pending type-role token rename as one `/gsd-quick`: an app-prefixed body-size and body-leading role token pointing at today's values, with Body, Steps, EntryRow, InPlaceChoice and the board generator `libamend.py` reading it.

### [P3] 2. The 65ch measure holds 70 to 92 characters a line on the one long-prose page
- **Location:** `--measure-prose` as read by `.sc-body` and `.sc-steps` on /privacy.
- **Category:** Responsive / readability.
- **Evidence:** per-character ranges over every full line of the 13 Body paragraphs: WebKit 29 full lines, min 70, median 84, max 92 characters at 598.9px; Chrome 36 lines, median 77, max 84 at 542.1px. `ch` is the width of the grotesk's "0", wider than its average letter, so the 65ch measure holds about 84 characters of running prose.
- **Decision it meets:** DESIGN.md "Prose never runs past a 65ch measure" (`.impeccable/design-full.md` line 493). The page meets the decision. The sketch 019 README recorded the 92 and kept the library's measure, and Mark approved the page as drawn. On the recipe pages prose comes in short runs. This is the first page that is read top to bottom, so the line length shows here first.
- **Fix:** none recommended now. One value app-wide: narrowing it for this page alone would be a named exception the board does not draw. If Mark wants it looked at, it is a board question for the library (draw the policy at about 60ch beside 65ch), not build work.

### [P3] 3. Back to Home lands at the top with focus on the page body
- **Location:** `PrivacyPage.jsx` Back link to `/`, and Home (an existing destination, COMP-04).
- **Category:** Accessibility (focus order).
- **Evidence:** both engines: from Home scrolled to the foot (scrollY 279), tapping the link opens /privacy at scrollY 0 with the title focused and ringed (outline solid 2px; `:focus-visible` false after a tap, so the ring comes from `:focus`, A1). Tapping Back gives `/`, scrollY 0, `document.activeElement` BODY. Home's foot link is the last Tab stop on Home at 1366 (32 of 32), so a keyboard user who leaves from it starts again at the bar.
- **Decision it meets:** none breaks. Decision 30 governs arrival on a library page, and Home does not take arrival focus anywhere in the app today.
- **Fix:** none now. Recorded so a later audit does not file it again. If return focus is ever drawn, it is app-wide (every Back link to Home), a board question first.

## Patterns & Systemic Issues

- The library now carries a page from first word to last with no page-level CSS. That is the point of COMP-01, and it works.
- Type-role tokens are still borrowed from the Notebook (finding 1). Every new piece adds reads, so the rename gets more costly the longer it waits.

## Positive Findings

- **The section rhythm note is answered on this page.** Section heading 18/600 over Body 15/400, 32 above, 6 under, 12 between paragraphs. In the full-page picture each heading clearly heads its section and never reads as one more item. This is the 2026-10-01 note's test.
- **Arrival focus.** The title is focused on arrival by direct address, by tap from Home and by Enter from the foot link, ring 2px ink, 2px off, 4px corner. The ring stands exactly 2.0 clear of the date's box in both engines (decision 40). Shift+Tab from the title reaches the Back link.
- **Hit areas closed.** Phase 13 finding 2 is fixed by decision 35. Home's foot link: box 189.3x18.2, takes taps over 190.5x44.5 (Chrome 187.9 / 188.5x44.5). The Back link: box 69.8x20, taps 70.5x44.5. The sketch 019 README figures are 191x45 and 189x45.
- **Contrast:** body and headings 18.42:1, date line 7.00:1, Back link and foot link 4.55:1 on white.
- **Structure:** WebKit's accessibility tree gives link "Home", heading level 1, eight level-2 headings, 11 paragraphs (the date line among them), and a list of three listitems, each one paragraph. The drawn numbers are hidden, so the list carries the order. No colour carries state, and nothing on the page is blank.
- **What the page says, the page does:** "Sprinkles loads only its own files". Across Home, /privacy and /components in both engines, no request went to another origin, and no 4xx response came from the page's own requests.
- **Home's foot:** 32.0 under the last row, 48 gutter under it, 4px inset like every App-look link so the words align with the rows' text at x=48 (link box at 44). Home grows to 1303 tall, as the board measured.
- **393 (information only):** scrollWidth 393 on Home and /privacy in both engines. The title wraps to two lines, and the long host name in step 3 wraps inside the 353px column.

## Recommended Actions

1. **[P3] `/impeccable typeset`, then `/gsd-quick`** when the type-role token rename is scheduled: app-prefixed body size and leading for the library (Body, Steps, EntryRow, InPlaceChoice) and `libamend.py`. No visible change.
2. **[P3] No action**, unless Mark asks: the measure as a library board question.
3. **[P3] No action**: return focus to Home stays recorded.

## Not verified

- Nothing on the iPad. Taps were asked of the engine, not made with a finger. The ring after a real finger tap on the iPad is held for the phase's device checks (`14-device-checks.md`).
- No screen reader run. The structure above is the engine's accessibility tree, not VoiceOver.
- The hosted address (behind Cloudflare Access) was not audited. "No other origin" was measured on the local build only, and anything the host injects is outside it.
- Chrome logged one "Failed to load resource: 404" on its first /privacy load of a fresh profile, and no page request returned 4xx. The build has no favicon and `GET /favicon.ico` answers 404 on the preview, so it is most likely Chrome's own favicon request. That probably also explains the unexplained 404 in the Phase 13 snapshot. It is not phase 14's surface. WebKit logged none.
- The audit-storage copy (`impeccable audit-storage write`) was not run. This snapshot and 14-UI-REVIEW.md are the record.
