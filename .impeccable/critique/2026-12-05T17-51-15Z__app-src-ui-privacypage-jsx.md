---
target: Phase 14.1's UI surface, wording only. Step 3 of /privacy and its date line, and the two Steps specimens of the policy text on /components (Reading layout amendment), at 1366 coarse and 393
p3_count: 1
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
target_fingerprint: "sha256:c599ad433a107bb2119ca822604eec2e77299919e26cf4a2ccb6c5f5a6827271"
target_path: /Users/mark/Documents/projects/sprinkles/app/src/ui/PrivacyPage.jsx
timestamp: 2026-12-05T17-51-15Z
slug: app-src-ui-privacypage-jsx
---
Method: Impeccable audit (5 dimensions, /20), run by Sid as the Phase 14.1 UI review (`.claude/skills/gsd-ui-review/`). Target: HEAD 6d03ba5d, built with `npm --prefix app run build -- --outDir <scratch>/dist` (app/dist untouched, because Mark deploys it by hand), served by `vite preview --outDir <scratch>/dist` on 127.0.0.1:4173, one Vite process, stopped afterwards. Measured in Playwright WebKit and in system Chrome, each at 1366x1024 and 393x852 with a coarse pointer (hasTouch; `(pointer: coarse)` matched in all four). Real DOM only: `getBoundingClientRect`, `getComputedStyle`, per-character ranges for every line of the steps that name the host, `document.body.innerText`, request and console logs, and full-page pictures read by eye. Nothing here is device-verified.

The target file is `app/src/ui/PrivacyPage.jsx`, so this snapshot self-closes when that file changes. It supersedes the Phase 14 snapshot (2026-12-02T04-34-09Z), which self-closed when this phase changed the file.

Changed surface (`git diff 7fef2fe4..HEAD -- app/src`): two files, words only. `PrivacyPage.jsx`: the date line ("Changed 3 Dec 2026") and the host in step 3, twice. `ComponentsPieces.jsx`: the host in the two Steps specimens of the Reading layout amendment section. No CSS, no markup, no component changed.

Authority: decisions D-07 (step 3 changes the host name only, words approved by Mark 2026-12-03), D-08 (the date line), D-09 (the check substitutes the host; sketch 019 stays as approved, no board redraw) and D-10 (the /components specimen follows the same words) in `14.1-CONTEXT.md`; sketch 019 `policy-page.html` R2_Policy and sketch 018 `page-pieces.html` as drawn. Board match is proved on this build: `14.1-policy-conform.mjs --selftest` ends `CONFORM PASS 48 elements`, with all four self-test failures produced as expected (spacing, date, words, step 3).

Already on record and not filed again: the Phase 14 snapshot's three P3s (Steps reads Notebook-named tokens; the 65ch measure holds up to 92 characters; Back to Home drops focus to the top) and the Phase 13 snapshot's 393 overflow of /components (IN-03, the fixed 640 cell). None of them moved. The Theming score stays at 3 for Phase 14's finding 1, not for anything this phase did.

Note for Sid touched: none. `.planning/notes/2026-10-01-for-sid-section-rhythm.md` (not promoted) is about section rhythm; this phase changed no spacing, and the Phase 14 snapshot's measure of that note on /privacy still stands.

## Audit Health Score

| # | Dimension | Score | Key Finding |
|---|-----------|-------|-------------|
| 1 | Accessibility | 4 | Words only: structure, contrast (date 7.00:1, body 18.42:1) and arrival focus unchanged; the conform run's Tab and Enter walks pass |
| 2 | Performance | 4 | No request to another origin, no 4xx on the page's own requests, in either engine at either width |
| 3 | Theming | 3 | Unchanged by this phase; Phase 14's Notebook-token P3 still stands |
| 4 | Responsive Design | 4 | /privacy scrollWidth = innerWidth at 1366 and 393 in both engines; the host never splits across a line |
| 5 | Implementation Integrity | 4 | Board-exact words under D-07 to D-10; no trace of the old host on either page; the boards' generators still carry it (P3) |
| **Total** | | **19/20** | **Excellent** |

## Implementation Integrity Verdict

**Pass.** The phase changed words and nothing else, and the words are the ones Mark approved (D-07, D-08). The page is still the approved board: the conform check matches 35 policy elements and the Home foot line on this build, with the host and date substituted as D-09 says. `document.body.innerText` contains "marklummus" on neither /privacy nor /components, in either engine at either width. /privacy's own date reads "Changed 3 Dec 2026"; the /components specimens keep their board dates ("Changed 29 Nov 2026", "Changed 30 Nov 2026"), which are specimens of sketch 018, not the policy's date.

| Measure (WebKit; Chrome where different) | Decision | /privacy | /components amendment |
|---|---|---|---|
| Step 3 names the new host | D-07, D-10 | twice ("remove sprinkl.es.", "select sprinkl.es and") | once in each specimen |
| Old host anywhere in the page text | D-07 | none | none |
| Date line | D-08 | "Changed 3 Dec 2026", 14px/400, rgb(89,89,89), 7.00:1 | board dates kept |
| Step 3 box at 1366 | (no size decision; information) | 598.9 x 112.5, 5 lines (542.1 x 113.5, 5) | 598.9 x 45, 2 lines; 598.9 x 22.5, 1 line |
| Step 3 box at 393 | (information) | 353 x 180, 8 lines (353 x 181, 8) | 598.9 wide in the fixed 640 cell (IN-03, on record) |
| Host split across a line end | none | never: "sprinkl.es" whole on its line in every case | never |
| scrollWidth | no overflow | 1366 / 393 | 1366 / 664 at 393 (IN-03, on record) |

**Deterministic scan:** `impeccable detect` was not run: it is blind to JSX, and a null result is not a pass. The diff touches no stylesheet.

## Executive Summary

- Audit Health Score: **19/20** (Excellent). Advisory; nothing blocks verify.
- Issues: P0 0, P1 0, P2 0, P3 1.
- The change does exactly what D-07 to D-10 say, and the page reads as it did. The shorter host lets step 3 wrap cleanly, with no orphaned host fragment at any width.
- The one P3 is not in `app/`: the generators that draw sketches 018 and 019 still write the old host, so the boards and the built page now differ in words that the checks paper over by substitution. Mark decided that (D-09); it is filed so the next regeneration does not quietly redraw the retired host.

## Detailed Findings by Severity

### [P3] 1. The board generators still write the retired host
- **Location:** `.planning/canvas-generators/policy.py` lines 105 and 106 (sketch 019, R2_Policy step 3) and `.planning/canvas-generators/controls.py` lines 567 and 568 (sketch 018, the amendment's two Steps cells). The snapshots `.planning/sketches/019-policy-page/policy-page.html` and `.planning/sketches/018-control-library/page-pieces.html` carry the same words.
- **Category:** Implementation Integrity (the sketch as the authority).
- **Evidence:** grep finds `sprinkles.marklummus.com` four times across the two generators and in both snapshots. The built pages carry `sprinkl.es` in all four places. `14.1-policy-conform.mjs` passes only because it substitutes the host in the board's page before measuring, and stops with "FAIL board words moved" unless the old host is on the board exactly twice. The /components check substitutes the same way: `13-board-pieces.mjs` rewrites the host in sketch 018's four places before `13-board-check.mjs` compares (commit ec8ab112).
- **Decision it meets:** D-09 keeps sketch 019 "as approved" and moves the difference into the check, which Mark chose on 2026-12-03, as he did for D-22's sentence in Phase 14. Against that, the standing rule that the sketch is the single authority: app-side decisions are drawn back into the sketch. Nothing is wrong on screen. The risk is the next regeneration: Phase 14's finding 1 (the type-role token rename) names `libamend.py`, and any rerun of `controls.py` or `policy.py` redraws the retired host onto a board Mark may be asked to look at, while the checks keep passing.
- **Fix:** none in `app/`. Mark's call: either leave D-09 as it is (recorded here, nothing to do), or, at the next regeneration of sketch 018 or 019, carry the substituted words (D-22's sentence, D-08's date, D-07's host) into the generators, regenerate, snapshot, and drop the substitutions from both checks. That is Sid's canvas work plus one `/gsd-fast` for the two check scripts, no build work.

## Patterns & Systemic Issues

- The policy's approved board now differs from the built page in three places (D-22's sentence, D-08's date, D-07's host), each bridged by a substitution in the check. One substitution is a record; three are a pattern. Each further policy change adds one, and the board drifts further from what ships.

## Positive Findings

- **Words only, as decided.** The diff is five lines of text in two files; no class, token or element changed. Board conformance is 48 of 48 on this build, self-test included.
- **The retired host is gone from the screen.** No "marklummus" in the text of /privacy or /components in either engine at either width.
- **The host wraps whole.** Per-character line reads put "sprinkl.es" intact on one line in all 12 renderings of the three steps that name it (two engines, two widths, three steps). Neither engine breaks at the dot.
- **Nothing leaves the origin.** No request to another origin and no 4xx on the page's own requests, on /privacy and /components, in WebKit and Chrome at 1366 and 393.
- **Arrival focus holds.** The conform run's walks pass on this build: Tab reaches Home's policy link, and Enter opens /privacy with the title focused.
- **393 (information only):** /privacy scrollWidth 393 in both engines; step 3 runs eight lines in the 353px column.

## Recommended Actions

1. **[P3] No action, unless Mark asks:** if he wants the boards to carry what ships, Sid redraws step 3's host (with D-22's sentence and D-08's date) through `policy.py` and `controls.py` at the next regeneration, then one `/gsd-fast` drops the substitutions from `14.1-policy-conform.mjs` and `13-board-pieces.mjs`.

## Not verified

- Nothing on the iPad or the iPhone. Taps and widths were asked of the engines, not of a device. D-07's device confirmation (Safari's Website Data list shows `sprinkl.es` by that name) belongs to the phase's device checks (`14.1-device-checks.md`), not to this audit.
- No screen reader run.
- The hosted address `sprinkl.es` (behind Cloudflare Access) was not audited; "no other origin" was measured on the local build only.
- Chrome logged one "Failed to load resource: 404" on its first /privacy load of a fresh profile at 1366, with no 4xx among the page's own responses. As in the Phase 14 snapshot, this is most likely Chrome's own favicon request (the build has no favicon). WebKit logged none.
- The audit-storage copy (`impeccable audit-storage write`) was not run. This snapshot and 14.1-UI-REVIEW.md are the record.
