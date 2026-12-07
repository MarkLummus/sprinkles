# Phase 15 UI review

Sid ran the Impeccable audit of the changed surface, the project's override of the generic 6-pillar audit. It is advisory and does not block verify. Source of truth: `.impeccable/critique/2026-12-07T14-15-25Z__app-src-ui-shell-jsx.md`.

## Verdict

**Ships. 18/20, Excellent** (Accessibility 4, Performance 4, Theming 3, Responsive 3, Implementation integrity 4). No P0 and no P1. There is one P2, which needs a design decision before any build, and one P3, which is not build work.

At Mark's 1366 the phase is the approved round 3, to the tenth of a pixel. Update stands 113.3 x 44 at x 817.2 in WebKit, the same as the 020 README, and Search, Import and Export do not move when it appears. /privacy holds decision 42's spacing (20, 20, 12, 12, 12) at every width, in all four storage states. The advice and Home's line show only in an iPad or iPhone Safari tab. The words render as the record has them, with no defect. The Theming 3 is Phase 14's Steps-token P3, unchanged; the new advice's Steps inherit it.

The standing axes pass. Blank stays blank: while the storage answer is awaited, the block is absent. No colour carries state: busy is the pressed surface plus the word "Updating". The For Sid section-rhythm note (2026-10-01) is touched only in the respect the v2.1 brief names, and it holds: the section heading is 18/600, the block titles are 14/600 and the body is 15/400, with 6 under the heading, 20 above each block and 32 to the next section. **Nothing here is device-verified.**

Method:
- **Build:** the scratch gate build of main (last app commit 488c5f54; `app/src` unchanged since e8155d9c; HEAD 5e54b794), served by `wrangler dev` through `15-offline-walk.mjs`'s `startServer` on free ports. Every server was stopped afterwards. No Vite process was started, and PID 14958 was not touched.
- **Update shown** the walk's way: build A controlling, the server swapped to `makeBuildB`'s build B, the visibility check nudged.
- **Devices stood in** by an init script, as `15-policy-conform.mjs` does: the spike's iPad Safari user agent with 5 touch points, an iPhone, a Mac in Safari, a Home Screen app (`standalone`), Chrome; storage granted, refused, missing, or never answering.
- **Engines and widths:** Playwright WebKit and system Chrome, `hasTouch`, with `(pointer: coarse)` matched in every context, at 1366, 1024, 768, 760, 740, 724, 723 and 393 (Home also at 320).
- **Measures:** real DOM only. `getBoundingClientRect`, `getComputedStyle`, `elementFromPoint` hit-area scans, Tab walks, computed contrast, request and console logs, pictures read by eye.
- **Not run:** `impeccable detect`, which is blind to JSX.

## Measured against the decisions

| Measure (WebKit; Chrome where different) | Decision | Built |
|---|---|---|
| Update at 1366 | D-06, 018 decision 41 | 113.3 x 44 at x 817.2 (112.2 x 44 at 821.8), 20 from Search; padding 12/20, icon 20, gap 6, 14px/400, corner 10, no fill at rest |
| Search, Import, Export with Update shown, 1366/1024/768 | D-06 "never move" | 0.0 movement at each width |
| Busy "Updating", 1366 | D-05, decision 9 | 125.2 wide (123.6); grows leftwards, Search moves 0 |
| Update below 724 | D-16 | absent at 723 and 393 while `registration.waiting` is true |
| "Update ready." | D-14 | one `p[role=status][aria-live=polite]`, mounted at every width; text from 724, empty below |
| Tab order in the bar | D-06 | Update, Search, Import, Export at 724, 740, 760 and 1366; ring 2px ink, offset 2 |
| Update in print | D-06 | the print route hides the bar; the button is not rendered in print |
| /privacy blocks | decision 42 | paragraph→storage line 20, →advice 20, →Steps 12, →closing 12, →clearing 12, →next section 32; title→words 2; at 1366, 1024, 768, 724, 723, 393 |
| Narrow-window sentence | Decision 12 words | iPad only, at 723 and below, 12 under the advice and 12 above Steps; absent at 724 |
| Storage states | D-09, 020 README | Yes, Not promised, Safari, No answer words by answer; awaiting leaves the block out |
| Gating | D-11 | Home line and advice: iPad and iPhone Safari tabs only; absent for Mac Safari, Home Screen app, Chrome |
| `#what-stays` arrival | decision 43 | heading focused at y 57 (57.2) under the 57 bar from 724; y 0 below 724 (bar static); also by tapping Home's line |
| Home's foot | R3_Home | letters 20 apart, hit areas 44 tall and 10.7 (11.6) apart; wraps at 393 and 320 with the second link 32 under the first and hit areas 6.2 apart |
| Contrast | WCAG AA | new text 18.42:1; Home's links 4.55:1 (Phase 14's TextLink, unchanged) |
| Overflow | none | `scrollWidth` = window on /, /privacy and the bar at every width |
| Requests | policy | no other origin, no page error, both engines |
| CreationPage | flush only | no JSX, class or style line changed; /notebook/new renders with no error |

## Findings, most severe first

### [P2] 1. Between 724 and about 775 wide, Update pushes Search, Import and Export and eats the bar's right gutter

- **Violated decision:** 020 README D-06, "Search, Import and Export never move, and Update never moves once shown"; also the bar's 48 gutter and the tools' 20 gap (`--gap-m`). The boards were drawn at 1366 only, and D-16 settled only below 724.
- **Evidence:** the tools with Update are 500.8 wide (496.2), so Update fits only from 754.8 (750.2) and keeps its 20 from the wordmark group only from 774.8 (770.2).

  | Window | Lead to Update | Search x before → with Update | Export's gutter | A press ("Updating") moves Search |
  |---|---|---|---|---|
  | 768 | 13.2 (17.8) | 352.5 → 352.5 | 48 | 0 |
  | 760 | 5.2 (9.8) | not taken | 48 | about +6.7 (calculated) |
  | 740 | 0 | not taken | 33.2 | about +11.9 (calculated) |
  | 724 | 0 | 308.5 → 339.3, **+30.8** (312 → 338.2, +26.2) | **17.2** (21.8) | **+12** (+11.4) |

  The page never overflows (`scrollWidth` = window), and the wordmark's and Update's hit areas stay 17.7 apart. The fault is that three tools jump right when the offer appears and again when it is pressed, and the bar ends up lopsided: 48 on the left, 17.2 on the right.
- **Who sees it:** an iPad window between 724 and about 775 wide (Stage Manager, or a Split View width that lands there) or a Mac window. Full-screen 1366 and the 1024 portrait are clear. The layout reads the same in both engines; whether Mark ever opens such a window is device-unverified.
- **Forward risk for Phase 17:** the README's status-item measure (tools from x 538.9 at 1366, about 779 wide) means the bar with the status item stops fitting below about 1033 and loses its 20 below about 1053. The iPad's 1024 portrait falls inside that.
- **Fix, as a brief revision:** a design decision first. Sid draws the bar from 724 to 1099 with Update and the Phase 17 status item on the canvas. Mark picks how the tools give way: the tools' gap steps down to `--gap-s` in the fly-out range; icons with names instead of words; or accept the band. Then **`/gsd-quick`** changes the `shell.css` rule and extends `15-offer-conform.mjs` to 724, 740, 760 and 1024. Best folded into **Phase 17's plan** for the bar, which has to solve the same fit at 1024.

### [P3] 2. R3_Privacy does not draw two blocks that ship

- **Violated decision:** none outright. Decision 12 (`advise`) ships the clearing paragraph and the iPad's narrow-window sentence, and D-13 allowed the advice board to be redrawn after decision 12; it was not. That sits against the standing rule that the sketch is the single authority.
- **Evidence:** the clearing paragraph renders 598.9 x 45 at 1366, 12 under the closing paragraph. `15-policy-conform.mjs` passes by inserting it into the board (`NOTE board clearing paragraph inserted`). The narrow-window sentence (iPad, below 724) is drawn nowhere. The iPhone advice has no board, by D-16. The 020 README lists all three as known differences. The policy board now differs from the build in four bridged places: D-22's sentence, D-08's date, D-07's host, and this paragraph.
- **Fix, as a brief revision:** none in `app/`. Sid adds the clearing paragraph and a narrow-window frame to `.planning/canvas-generators/p15.py`, regenerates, reads the artifact root, publishes the changed board, and snapshots into `020-offline-shell`. The same pass can clear the open 14.1 P3 (the retired host still in `policy.py` and `controls.py`, twice each). Then one **`/gsd-fast`** drops the insertion from `15-policy-conform.mjs`.

### On record, not filed again

- Code review 15-REVIEW.md (disposition open): WR-01, a dead Update in an uncontrolled tab; IN-01, a failed or slow press says nothing (a feedback gap; its words would need Mark); IN-02; IN-03.
- Phase 14 P3s (Steps on Notebook-named tokens, the 92-character measure, Back to Home focus) and Phase 13 IN-03 (/components at 393). None moved.

## What Mark decides

- **Finding 1:** whether the 724 to 775 band is fixed now with a `/gsd-quick` once Sid has drawn it, or carried into Phase 17's bar round together with the 1024 fit. Sid recommends the latter: one bar board for the fly-out range with every tool shown.

## Not verified

- Nothing on the iPad, the iPhone or the Mac's Safari. Devices and storage answers were stood in by script.
- No screen reader ran.
- Update was not pressed into a real reload here. Busy was measured by putting "Updating" into the built button and on the /components specimen. The press, flush and reload are the phase walk's.
- Chrome logged one 404 on a fresh-profile load with no 4xx among the page's own responses, most likely its favicon request, as in Phases 14 and 14.1. WebKit logged none.
