---
target: Phase 15's UI surface. Update in the shell bar (Shell.jsx, shell.css, the library Bar button), the storage line and the Home Screen advice on /privacy (PrivacyPage.jsx, ReadingLayout.css), the advice line at Home's foot (RecipeList.jsx, home.css), the Bar button specimen on /components, and CreationPage.jsx's flush-only change. Measured at 1366, 1024, 768, 724, 723 and 393, with a coarse pointer
p3_count: 1
url: 
pr: 
title: "Sprinkles"
total_score: 18
max_score: 20
na_heuristics: 
p0_count: 0
p1_count: 0
p2_count: 1
heuristics: [{"n":1,"dimension":"Accessibility","score":4},{"n":2,"dimension":"Performance","score":4},{"n":3,"dimension":"Theming","score":3},{"n":4,"dimension":"Responsive","score":3},{"n":5,"dimension":"Implementation Integrity","score":4}]
target_identity: "file:/Users/mark/Documents/projects/sprinkles/app/src/ui/Shell.jsx"
target_fingerprint: "sha256:9faca092fa2b340830aa1bf5d96672b61b96698643b5f9803c88ea069a6e1373"
target_path: /Users/mark/Documents/projects/sprinkles/app/src/ui/Shell.jsx
timestamp: 2026-12-07T14-15-25Z
slug: app-src-ui-shell-jsx
---
Method: Impeccable audit (5 dimensions, /20), run by Sid as the Phase 15 UI review (`.claude/skills/gsd-ui-review/`, the verify:post hook). Target: main at 5e54b794. The last commit to touch the app is 488c5f54, and nothing under `app/src` changed after e8155d9c. The build is the scratch gate build (`/private/tmp/claude-501/s/406562103699/scratchpad/gate-build`, built after 488c5f54; app/dist untouched). It was served the way the phase walk serves it: `wrangler dev` on 127.0.0.1 through `15-offline-walk.mjs`'s exported `startServer`, with a free port for each run and every server stopped afterwards. No Vite process was started, and the existing `vite preview` (PID 14958) was not touched.

Engines: Playwright WebKit and system Chrome (`channel: 'chrome'`), with `hasTouch`. `(pointer: coarse)` matched and `(hover: hover)` did not in every context. Widths: 1366, 1024, 768, 724, 723 and 393; Home was also measured at 320. Update was shown with the walk's own technique: build A is installed and controlling, the server is swapped to build B (`makeBuildB`: a marker in index.html and a new precache revision), and the page's visibility check is nudged. The Safari tab, the Mac, the Home Screen app and the four storage answers were stood in with an init script before any app script, as `15-policy-conform.mjs` does: the spike's iPad user agent with five touch points, an iPhone user agent, Chrome's user agent, `standalone`, and `navigator.storage` granted, refused, missing, or never answering. Real DOM only: `getBoundingClientRect`, `getComputedStyle`, `elementFromPoint` scans for hit areas, keyboard Tab walks, WCAG contrast computed from the computed colours, request and console logs, and pictures read by eye. Nothing here is device-verified.

The target is `app/src/ui/Shell.jsx`, because the one P2 lives in the shell bar, so this snapshot self-closes when that file changes. It also covers the rest of the changed surface. It supersedes the Phase 14.1 snapshot (2026-12-05T17-51-15Z, PrivacyPage.jsx), which self-closed when this phase changed that file. That snapshot's P3 (the board generators write the retired host) is still open: `policy.py` and `controls.py` hold `marklummus` twice each.

Changed surface (`git diff a62ba7a5^..HEAD -- app/src`): `Shell.jsx` and `shell.css` (Update, the polite region, hover and pressed on Search, Import and Export), `library/BarButton.jsx` and `.css` (new), `useNewBuild.js` and `offline/newBuild.js` (the offer), `PrivacyPage.jsx` and `library/ReadingLayout.css` (the storage line, the advice, the arrival at `#what-stays`, decision 42's spacing), `RecipeList.jsx` and `home.css` (the foot line), `ComponentsActions.jsx` (the specimen), `CreationPage.jsx` (save-promise ordering only).

Authority: sketch 020 (`.planning/sketches/020-offline-shell/`: `update-offer.html` R3_Offer, `policy-storage-and-advice.html` R3_Privacy, `home-advice-line.html` R3_Home), sketch 018 decisions 41 to 43 (`round-3-amendment.html` R3_Library) and decision 15, 15-CONTEXT D-05 to D-16, and the words that ship in 15-SPIKE.md (Decision 12, `advise`). The words were not judged. Only their rendering was checked, and it has no defect.

Note for Sid touched: `.planning/notes/2026-10-01-for-sid-section-rhythm.md` (not promoted), and only in the respect the v2.1 sync-surfaces draft names: a section heading must not read as one more item. On /privacy it does not. The section heading is 18px/600, the two block titles are 14px/600 and the body is 15px/400. The space is 6 under the section heading, 20 above each block and 32 to the next section. Nothing beyond that was acted on.

## Audit Health Score

| # | Dimension | Score | Key Finding |
|---|-----------|-------|-------------|
| 1 | Accessibility | 4 | Update is a named button of 44px; the Tab order runs Update, Search, Import, Export; the polite region is mounted at every width and says "Update ready." only from 724; the arrival focuses the section heading under the bar; every new text is 18.42:1 |
| 2 | Performance | 4 | No request to another origin, no page error and no 4xx on /, /privacy, /components or /notebook/new in either engine |
| 3 | Theming | 3 | Every new value reads a token. Phase 14's Steps-on-Notebook-tokens P3 still stands, and the advice's Steps inherit it |
| 4 | Responsive Design | 3 | From 724 to about 775 Update does not fit the bar: Search, Import and Export move right by up to 30.8px and the right gutter drops from 48 to 17.2 (P2) |
| 5 | Implementation Integrity | 4 | Board-exact at 1366: Update 113.3 x 44 at x 817.2, and the README figure is the same. Decision 42's 20/20/12/12 hold at every width. R3_Privacy does not draw the clearing paragraph or the narrow-window sentence (P3) |
| **Total** | | **18/20** | **Excellent** |

## Implementation Integrity Verdict

**Pass.** At 1366 (Mark's iPad) the built surface is the approved boards. Update stands 113.3 x 44 at x 817.2 in WebKit (112.2 x 44 at 821.8 in Chrome), 20 from Search. Search, Import and Export stand where they stood before Update appeared (950.5, 1081.4, 1209.8), and these are the README's figures to the tenth. On /privacy every block is at the board's spacing: paragraph to storage line 20, storage line to advice 20, advice to Steps 12, Steps to closing 12, closing to clearing 12, a block heading to its words 2, and the last block to the next section 32. The words are the record's in every state, and the gating is right everywhere it was tried:

| Device stood in (WebKit and Chrome, 1366) | Home foot line | /privacy blocks |
|---|---|---|
| iPad Safari tab | shown | "Kept on this device?" (Safari words) + iPad advice |
| Mac Safari (Apple vendor, no touch) | absent | "Kept on this device?" (Safari words), no advice |
| iPad Home Screen app (standalone) | absent | "Kept on this device?" (not-promised words), no advice |
| Chrome, Mac | absent | the Yes, Not promised or No answer words by answer; no advice |
| Answer never arrives | as device | storage block left out of the markup; on the iPad the advice stands 20 under the paragraph |

The CreationPage change moves no markup. The diff only reorders the save promise and `endDraft`, with no JSX, class or style line changed, and `/notebook/new` renders with no page error in either engine.

**Deterministic scan:** `impeccable detect` was not run. It is blind to JSX, and a null result is not a pass.

## Executive Summary

- Audit Health Score: **18/20** (Excellent). Advisory; nothing blocks verify.
- Issues: P0 0, P1 0, P2 1, P3 1.
- At Mark's 1366 the phase is exactly the approved round 3. The one defect is in the bar between 724 and about 775 wide, a width no board drew: Update does not fit, so it pushes the three tools right and eats the bar's right gutter. Pressing it ("Updating", 12px wider) moves them again. That breaks D-06's "Search, Import and Export never move". Phase 17 widens the band, because its status item goes left of Update.
- The P3 is a board record: R3_Privacy does not draw the clearing paragraph or the narrow-window sentence, which shipped under Mark's decision 12, and the conformance inserts the paragraph before it measures. This is Sid's canvas work, not build work.

## Detailed Findings by Severity

### [P2] 1. Between 724 and about 775 wide, Update pushes Search, Import and Export and eats the bar's gutter
- **Location:** `app/src/styles/shell.css` (`.shell__head`, `.shell__tools { gap: var(--gap-m) }`) with `app/src/ui/Shell.jsx` (Update first in `.shell__tools`, shown from 724 by `!below724`).
- **Category:** Responsive.
- **Evidence (WebKit; Chrome in brackets):**

| Window | Lead's right edge | Update x | Lead to Update | Search x before → with Update | Export right edge (gutter) | Busy "Updating" moves Search |
|---|---|---|---|---|---|---|
| 1366 | 206 | 817.2 (821.8) | 611.2 | 950.5 → 950.5 | 1318 (48) | 0 |
| 1024 | 206 | 475.2 (479.8) | 269.2 | 608.5 → 608.5 | 976 (48) | 0 |
| 768 | 206 | 219.2 (223.8) | 13.2 (17.8) | 352.5 → 352.5 | 720 (48) | 0 |
| 760 | 206 | 211.2 (215.8) | 5.2 (9.8) | not taken | 712 (48) | about +6.7 (calculated) |
| 740 | 206 | 206 (206) | 0 | not taken | 706.8 (33.2) | about +11.9 (calculated) |
| 724 | 206 | 206 (206) | 0 | 308.5 → 339.3, +30.8 (312 → 338.2, +26.2) | 706.8, 17.2 (702.2, 21.8) | +12 (+11.4) |

  The tools with Update are 500.8 wide (496.2) and the bar keeps a 48 gutter, so Update fits only from 754.8 (750.2). It clears the tools' own 20px gap to the wordmark group only from 774.8 (770.2). Busy grows Update by 11.9 (11.4), so a press moves the other three tools below about 767 (762). The hit areas of the wordmark (right edge 188.3) and Update (left edge 206) stay 17.7 apart and never meet. `scrollWidth` equals the window at every width, so nothing overflows the page. The fault is movement and a lopsided bar (48 on the left, 17.2 on the right at 724), not clipping. Picture: `/private/tmp/claude-501/s/406562103699/scratchpad/p15audit/bar-webkit-724.png` (scratch, not kept).
- **Decision it breaks:** 020 README D-06: "Search, Import and Export never move, and Update never moves once shown." Also the bar's 48 gutter and the tools' 20 gap (`--gap-m`). The boards were drawn at 1366 only. D-16 settled below 724, so the band from 724 to 775 was never drawn.
- **Who sees it:** an iPad window 724 to about 775 wide (Stage Manager, or a Split View width that lands there; the 12.9" halves fall below 724), or a Mac window. Mark's full-screen 1366 and the 1024 portrait are clear. The layout reads the same in both engines. Whether Mark ever opens such a window is device-unverified.
- **Forward risk (Phase 17, not a Phase 15 defect):** the README measures the status item with its longest line, starting the tools at x 538.9 (547.8) at 1366. That makes the tools about 779 wide, so with the status item the bar stops fitting below about 1033 (1024) and is closer than 20 below about 1053. The 1024 iPad portrait falls inside that.
- **Fix:** a design decision first, then build. Sid draws the bar from 724 to 1099 with Update, and with Phase 17's status item, on the canvas. Mark picks how the tools give way: the tools' gap steps down to `--gap-s` in the fly-out range, the tools drop their words for icons with names, Update takes the status item's place, or he accepts the band as it is. Then `/gsd-quick` for the `shell.css` rule and `15-offer-conform.mjs` at the band's widths. The most natural home is Phase 17's bar round, which has to solve the same fit at 1024.
- **Suggested command:** /impeccable adapt (via the canvas, then `/gsd-quick`).

### [P3] 2. R3_Privacy does not draw two blocks that ship
- **Location:** `.planning/canvas-generators/p15.py` → `.planning/sketches/020-offline-shell/policy-storage-and-advice.html` (R3_Privacy).
- **Category:** Implementation Integrity (the sketch as the single authority).
- **Evidence:** the clearing paragraph ("If you clear Sprinkles' website data…") ships on the iPad after the closing paragraph and on the iPhone after the step. On the iPad it measures 598.9 x 45 at 1366, 12 under the closing paragraph and 32 above "Where it is kept". The board does not draw it, and `15-policy-conform.mjs` passes by inserting it into the board (`NOTE board clearing paragraph inserted`, 15-09-SUMMARY). The narrow-window sentence shows below 724 on the iPad, 12 under the advice and 12 above the Steps, and nothing draws it. The iPhone advice has no board either; that one is by D-16 (phone work deferred). The 020 README records all three under "Known differences". The 14.1 snapshot named this pattern, a board bridged to what ships by substitution, and the policy board now carries four such bridges.
- **Decision it meets:** Mark's decision 12 (`advise`, the clearing sentence and the narrow-window sentence included) and D-13 ("the advice board may be redrawn after decision 12"; it was not). Against it stands the standing rule that app-side decisions are drawn back into the sketch. Nothing is wrong on screen.
- **Fix:** none in `app/`. Sid's canvas work: add the clearing paragraph and a narrow-window frame to `p15.py`'s R3_Privacy, regenerate, read the artifact root, publish the changed board, and snapshot into `020-offline-shell`. Then one `/gsd-fast` drops the insertion from `15-policy-conform.mjs`. The same pass can carry the 14.1 P3 (the retired host in `policy.py` and `controls.py`).
- **Suggested command:** none in the app (Sid's canvas regeneration, then `/gsd-fast`).

## Patterns & Systemic Issues

- **The bar is drawn at 1366 and built for every width from 724 up.** Each new bar item has been proved at the width the board was drawn at, and the fly-out range (724 to 1589) has no drawn bar with all its tools. Update exposes this at 724 to 775. The Phase 17 status item will expose it at 1024. One bar board covering the fly-out range, with every tool shown, settles both.
- **Boards bridged by substitution.** The policy board now differs from the build in four places (D-22's sentence, D-08's date, D-07's host, the inserted clearing paragraph), and each is bridged in a conformance script.

## Positive Findings

- **Board-exact at 1366.** Update's box, padding (12/20), 20px icon, 6px gap, 14px/400 grotesk, 10px corner and transparent rest all match the board in both engines. Search, Import and Export do not move when it appears. Busy grows Update leftwards only (Update x −12, Search 0).
- **Hard to hear wrong.** The polite region is one `p[role=status]` mounted from the first render at every width, 1 x 1 with `clip-path: inset(50%)`. It reads "Update ready." from 724 and is empty at 723 and 393 while a new build waits (`registration.waiting` true). This is the 15-REVIEWS advice, built.
- **Keyboard and focus.** From the wordmark, Tab reaches Update, Search, Import and Export in that order in both engines at 724, 740, 760 and 1366. Update's ring is 2px solid ink at a 2px offset with `:focus-visible`. `/privacy#what-stays` lands the heading at y 57 (57.2), exactly under the 57px sticky bar, focused with its ring, at 724 and up. Below 724 the bar is static, the heading lands at y 0, and the arrival works by tap from Home's line as well as on load. Without the hash the page title takes focus.
- **Home's foot as drawn.** The letters are 20 apart and the hit areas are 44 tall and 10.7 (11.6) apart at 724 and up. At 393 and 320 the links wrap: the second sits 32 under the first, and their hit areas stand 6.2 apart, never meeting. The policy link never moves. Both links are 14px and 4.55:1, Phase 14's TextLink colour, unchanged.
- **No overflow.** `scrollWidth` equals the window on /privacy, Home and the bar at every width measured in both engines.
- **Blank stays blank; no colour carries state.** While the storage answer is awaited, the block is absent, not empty. Busy is the pressed surface plus the word "Updating", never a colour alone.
- **Nothing leaves the origin.** No other-origin request and no page error in either engine.

## Recommended Actions

1. **[P2] /impeccable adapt (via the canvas, then `/gsd-quick`):** Sid draws the bar from 724 to 1099 with Update and the Phase 17 status item; Mark picks how the tools give way; `/gsd-quick` builds the rule and extends `15-offer-conform.mjs` to the band. Best folded into Phase 17's bar round.
2. **[P3] No app work:** Sid redraws R3_Privacy with the clearing paragraph and the narrow-window frame (and the 14.1 host P3), then one `/gsd-fast` removes the insertion from `15-policy-conform.mjs`.
3. **/impeccable polish** after the bar fix, re-measured at 724, 760, 768 and 1024 in both engines.

## On record, not filed again

- Code review (15-REVIEW.md, disposition open): WR-01, a dead Update in a tab the worker does not control; IN-01, a failed or slow press says nothing (a feedback gap against "feedback is co-located with the action", whose words need Mark); IN-02 and IN-03. None was re-measured here.
- Phase 14 P3s: Steps reads Notebook-named tokens (the Theming 3), the 65ch measure holds up to 92 characters, and Back to Home drops focus to the top. Phase 13 IN-03: /components overflows at 393. None moved.
- 14.1 P3: the retired host in `policy.py` and `controls.py`. Still open.

## Not verified

- Nothing on the iPad, the iPhone or the Mac's Safari. Safari tabs, Home Screen apps and storage answers were stood in by script, not read from a device. The P2's band needs a window of that width, which full-screen 1366 never gives.
- No screen reader ran on "Update ready.", "Updating" or the arrival.
- Update was never pressed in a real reload here. The busy width was measured by putting the word "Updating" into the built button and on the /components specimen (125.2 x 44, 123.6 in Chrome). The press, the flush and the reload are the phase walk's (`--update`, `--pens`).
- Chrome logged one "Failed to load resource: 404" on a fresh-profile load with no 4xx among the page's own responses. As in Phases 14 and 14.1, this is most likely its favicon request. WebKit logged none.
- The audit-storage copy (`impeccable audit-storage write`) was not run. This snapshot and 15-UI-REVIEW.md are the record.
