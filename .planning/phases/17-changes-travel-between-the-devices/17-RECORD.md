# Phase 17 record: the automated run, the deploy, the CPU readings and what is open

Written by plan 17-16, Task 1, on 2026-12-17 (UTC, read from the clock). Task 3 fills "Deploy", "CPU" and "Remote read-back". Nothing is deployed.

Updated by quick item 261216-tsz on 2026-12-17T03:30:58Z (read from the clock). "## Automated" now starts with the run of `17-check.sh` after quick batch 261216-tst; the earlier run stays below it, unchanged. Nothing is deployed.

Updated by the orchestrator on 2026-12-19T13:54:00Z (read from the clock). "## Automated" now starts with the run of `17-check.sh` on main at ea17f678, after quick tasks 261218-ppi and 261218-t4l; the runs below it stay unchanged. Nothing is deployed.

Updated by plan 17-16, Task 3, on 2026-12-19T14:46:00Z (read from the clock). "## Deploy", "## CPU" and "## Remote read-back" are filled, and "## Open at UAT" ends with the rows written after the deploy. The deploy passed; the lines above this one that say "nothing is deployed" were true when they were written.

## Automated

### Run on main after quick tasks 261218-ppi and 261218-t4l (2026-12-19T13:52:42Z, commit ea17f678)

`TMPDIR=/private/tmp/claude-501/s/552133796283/scratchpad/p17-gate sh .planning/phases/17-changes-travel-between-the-devices/17-check.sh` ran once to its last line, from 2026-12-19T13:28:18Z to 2026-12-19T13:52:42Z (read from the clock), from a clean tree at commit ea17f678f93623ac6f2f12f5a068a1c27e7191f1 (`git rev-parse HEAD` at the start), main's HEAD. Every walk ran in Playwright WebKit and desktop Chrome on the Mac against the local dev entry. The output is in the session scratchpad, not the repo: `/private/tmp/claude-501/s/552133796283/scratchpad/p17-gate/17-check.out`, and each step's in `.../p17-gate/sprinkles-17-check/check-NAME.txt`. Its last line, with exit code 0:

PHASE17 PASS

**The automated gate stands at PHASE17 PASS on main's HEAD. This is the automated gate only, not acceptance; nothing is deployed.** The output carries 122 NOTE lines, the same kinds as the run below (board notTarget and skip notes, the sprinkl.es word substitution, selftest hover notes) and the closing device-unverified NOTE.

#### Per-step results (run at ea17f678)

Only the counts that moved since the run at 75bb92e0 are named; every other step reads as in the table below it.

| Step | Result | Last line |
| --- | --- | --- |
| suite-app | PASS | Test Files 205 passed; Tests 7029 passed (was 6964) |
| suite-worker | PASS | Test Files 8 passed; Tests 210 passed |
| sync-pens | PASS | `WALK PASS 58 checks` (was 26) |
| sync-two-tabs | PASS | `WALK PASS 40 checks` (was 36) |
| conform17 | PASS | `CONFORM PASS 336 checks` (was 292) |
| rows17 | PASS | `ROWS PASS 16 rows` (was 14: rows 15 and 16 of `17-device-checks.md`) |
| every other step | PASS | the same last line as the run at 75bb92e0 |

Both vitest projects together: 213 files, 7239 tests, all passing.

The `sync-recount` step's own lines, verbatim (the dirty-marker follow-up, K77, still stands):

```text
INFO recount-ms webkit 30.0 (store change to the bar's count at 539 records: 37.0 ms median of 46.0, 37.0, 36.0; at the seed's 39: 7.0 ms median of 7.0, 7.0, 8.0; the figure is the difference)
RECOUNT OVER 25: webkit 30.0 ms for 500 records
INFO recount-ms chrome 45.3 (store change to the bar's count at 539 records: 67.8 ms median of 72.5, 67.3, 67.8; at the seed's 39: 22.5 ms median of 21.7, 23.3, 22.5; the figure is the difference)
```

Owed from 261218-t4l and still not measured here: the conform frame `hw724` (the bar at 724 with Update offered).

### Run after quick batch 261216-tst (2026-12-17T03:30:58Z, commit 75bb92e0)

`TMPDIR=/private/tmp/claude-501/s/970300341598/scratchpad/tsz-gate sh .planning/phases/17-changes-travel-between-the-devices/17-check.sh` ran once to its last line on 2026-12-17T03:30:58Z (read from the clock; it started at 2026-12-17T03:07:08Z), from a clean tree at commit 75bb92e049a615f4f938f6e4984c27cc433b13db (`git rev-parse HEAD` at the start of the run). Main's HEAD then was 75bb92e049a615f4f938f6e4984c27cc433b13db, with the same files, and the five other items of the batch were merged: 261216-tsu, 261216-tsv, 261216-tsw, 261216-tsx and 261216-tsy. Every walk in it ran in Playwright WebKit and desktop Chrome on the Mac. The output is saved in the session scratchpad, not the repo: `/private/tmp/claude-501/s/970300341598/scratchpad/tsz-gate/17-check.out`, and each step's at `/private/tmp/claude-501/s/970300341598/scratchpad/tsz-gate/sprinkles-17-check/check-NAME.txt`. Its last line, with exit code 0:

PHASE17 PASS

**The automated gate stands at PHASE17 PASS on this commit. This is the automated gate only, not acceptance; the deploy (plan 17-16, Task 2) still waits on Mark's answers to the rows before it; nothing is deployed.** The run's NOTE lines:

```text
NOTE board clearing paragraph inserted (webkit)
NOTE board clearing paragraph inserted (chrome)
NOTE words page-pieces: "sprinkles.marklummus.com" -> "sprinkl.es" in 4 places: Phase 14.1 D-10: the /components Steps specimens quote the policy's step 3, whose host moved to sprinkl.es (D-07, Mark 2026-12-03); sketch 018 stays as approved, so its words are substituted before measuring, as D-09 does for sketch 019
NOTE notTarget actions-and-places "Place · as built": the Place is drawn from the shell as built and not built in v2.1, README decision 10
NOTE notTarget actions-and-places "Tokens to add in Phase 13 · the only values on the four boards that tokens.css does not carry": a table of tokens, which tokens.css carries; not a control
NOTE notTarget actions-and-places "Button · Word, and Link · Standalone: one drawing" #0: as built: the App's .text-control on paper today
NOTE notTarget actions-and-places "Button · Word, and Link · Standalone: one drawing" #1: as built: .text-control in the log today
NOTE notTarget actions-and-places "Button · Word, and Link · Standalone: one drawing" #2: as built: .notebook-link today
NOTE notTarget actions-and-places "Button · Word, and Link · Standalone: one drawing" #10: for scale, as built (the board says "As built.")
NOTE notTarget actions-and-places "Link" #5: Hit area: a board note that draws the Standalone link's hit area dashed (README decision 35); not drawn in the app
NOTE notTarget actions-and-places "Link" #12: as built: the one ring, 2px off
NOTE notTarget actions-and-places "Link" #18: Hit area: a board note that draws the Back link's hit area dashed (README decision 35); not drawn in the app
NOTE notTarget actions-and-places "Bar status item, with its five Status marks" #23: the item placed in the shell bar at 1366: placement is Phase 17 (SYNC-05); the bar does not change in Phase 13
NOTE notTarget actions-and-places "Bar status item, with its five Status marks" #24: the item placed in the shell bar at 1366: placement is Phase 17 (SYNC-05); the bar does not change in Phase 13
NOTE notTarget actions-and-places "Bar status item, with its five Status marks" #25: the item placed in the shell bar at 1366: placement is Phase 17 (SYNC-05); the bar does not change in Phase 13
NOTE notTarget actions-and-places "Bar status item, with its five Status marks" #26: the item placed in the shell bar at 1366: placement is Phase 17 (SYNC-05); the bar does not change in Phase 13
NOTE notTarget page-pieces "Fold row · App look": the Fold row is designed and not built, roadmap decision 17; the built fold rows do not change, COMP-04
NOTE notTarget page-pieces "Entry row" #3: Hit areas: a board note that draws the link's and Clear's hit areas dashed (README decisions 32 and 35); not drawn in the app
NOTE notTarget page-pieces "Reading layout · amendment, approved by Mark 2026-11-30" #0: before the amendment, for comparison only (CONTRACT section 6: the "before" panels are not targets)
NOTE notTarget page-pieces "Reading layout · amendment, approved by Mark 2026-11-30" #1: a bare Reading layout column with a section heading, two paragraphs and no title (board chrome style padding:0;width:600px). The library Reading layout always carries its title and date line, so decision 38 is held in place on /privacy against sketch 019 R2_Policy by 14-policy-conform.mjs (plan 14-02)
NOTE notTarget page-pieces "Reading layout · amendment, approved by Mark 2026-11-30" #4: a bare Reading layout column with a section heading, a paragraph, Steps and a paragraph, no title (board chrome style padding:0;width:600px). The library Reading layout always carries its title and date line, so decision 38 is held in place on /privacy against sketch 019 R2_Policy by 14-policy-conform.mjs (plan 14-02)
NOTE notTarget page-pieces "Reading layout · amendment, approved by Mark 2026-11-30" #5: before the amendment, for comparison only (CONTRACT section 6: the "before" panels are not targets)
NOTE notTarget page-pieces "Reading layout · amendment, approved by Mark 2026-11-30" #6: before the amendment, for comparison only (CONTRACT section 6: the "before" panels are not targets)
NOTE notTarget page-pieces "Reading layout · amendment, approved by Mark 2026-11-30" #7: the focused Page title is not a Tab stop, and this engine reaches focus only by Tab. Decision 40's ring clearance is measured by tests/components-ring.test.js on reading-live (plan 14-01 Task 3) and on /privacy by 14-policy-conform.mjs (plan 14-02)
NOTE notTarget sheet-looks "Step 1 · what stands on Sheet ground, measured": measurements of the build as it is
NOTE notTarget sheet-looks "Fold row · Sheet look, as built": the Fold row is designed and not built (roadmap decision 17)
NOTE notTarget sheet-looks "Heading · Sheet look, already drawn": the Sheet's Heading is drawn from the build and not changed in v2.1 (CONTRACT section 1)
NOTE notTarget sheet-looks "No Sheet look": a note, nothing drawn
NOTE notTarget sheet-looks "Link · Sheet look" #0: as built: the no recipe found page, not swapped (COMP-04)
NOTE notTarget sheet-looks "Link · Sheet look" #1: as built: its focus ring today
NOTE notTarget round-3-amendment "42 · A titled block in a Reading layout · proposed": held by plan 15-08's policy-page conformance against policy-storage-and-advice.html, which draws the rule at the page's own width; /components has no stage at the board's 560
NOTE notTarget round-3-amendment "43 · Arriving at a section · proposed": a page behaviour, held by plan 15-08's arrival check on /privacy
NOTE notTarget round-3-amendment "41 · Bar button · proposed" #5: the icon drawn at 40px for reading, not a size the app draws
NOTE notTarget round-3-amendment "41 · Bar button · proposed" #6: the bar's right end: the built bar is held by plan 15-07's conformance against update-offer.html
NOTE notTarget round-4-bar-list "Opening it, moving through it, closing it": the board's steps: held by BarList.test.jsx (Enter, Space, Tab, Shift+Tab, Escape, a tap outside, choosing a row)
NOTE notTarget round-4-bar-list "The Tab path on the iPad": text: the Tab path, held by BarList.test.jsx; the iPad itself is a device check, not a still
NOTE notTarget round-4-bar-list "What a screen reader hears": text: the roles and states are held by BarList.test.jsx (aria-expanded, aria-controls only while open, list, aria-current)
NOTE notTarget round-4-bar-list "As BarList.css and BarList.jsx would carry it": text: the proposed rules and markup, ported into BarList.css and BarList.jsx and held by the stills
NOTE notTarget round-4-bar-list "Measured": text: the board's own measurements; the runner measures the stills against the board directly
NOTE notTarget round-4-amendment "44 · A Reading layout with no date · proposed" #0: the layout as built, with an empty date line: drawn on the board for comparison only (it leaves 32 under the title), never a target
NOTE skip page-pieces "Heading" #7: offset on .sc-section, .sc-section .sc-h2, .sc-section .sc-body: the board sets style="margin-top:28px" on this .sc-section; the library Section keeps its rule, margin-top var(--gap-l)
NOTE skip page-pieces "Heading" #7: offset on .sc-section, .sc-section .sc-h2, .sc-section .sc-body: the board sets style="margin-top:28px" on this .sc-section; the library Section keeps its rule, margin-top var(--gap-l)
NOTE skip page-pieces "Heading" #7: offset on .sc-section, .sc-section .sc-h2, .sc-section .sc-body: the board sets style="margin-top:28px" on this .sc-section; the library Section keeps its rule, margin-top var(--gap-l)
NOTE skip page-pieces "State panel" #0: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #0: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #0: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #0: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #1: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #1: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #1: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #2: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #2: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #2: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #3: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #3: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #3: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "Reading layout · amendment, approved by Mark 2026-11-30" #8: width on .sc-h1, .sc-date: the board sets style="padding:0;width:520px" on this .sc-read (board chrome), so the title and date line are 520 wide there and as wide as the gallery column here
NOTE selftest live btn-filled-busy hover: same as rest
NOTE selftest live btn-outline-busy hover: same as rest
NOTE selftest live status-current hover: same as rest
NOTE selftest live barbtn-busy hover: same as rest
NOTE words page-pieces: "sprinkles.marklummus.com" -> "sprinkl.es" in 4 places: Phase 14.1 D-10: the /components Steps specimens quote the policy's step 3, whose host moved to sprinkl.es (D-07, Mark 2026-12-03); sketch 018 stays as approved, so its words are substituted before measuring, as D-09 does for sketch 019
NOTE notTarget actions-and-places "Place · as built": the Place is drawn from the shell as built and not built in v2.1, README decision 10
NOTE notTarget actions-and-places "Tokens to add in Phase 13 · the only values on the four boards that tokens.css does not carry": a table of tokens, which tokens.css carries; not a control
NOTE notTarget actions-and-places "Button · Word, and Link · Standalone: one drawing" #0: as built: the App's .text-control on paper today
NOTE notTarget actions-and-places "Button · Word, and Link · Standalone: one drawing" #1: as built: .text-control in the log today
NOTE notTarget actions-and-places "Button · Word, and Link · Standalone: one drawing" #2: as built: .notebook-link today
NOTE notTarget actions-and-places "Button · Word, and Link · Standalone: one drawing" #10: for scale, as built (the board says "As built.")
NOTE notTarget actions-and-places "Link" #5: Hit area: a board note that draws the Standalone link's hit area dashed (README decision 35); not drawn in the app
NOTE notTarget actions-and-places "Link" #12: as built: the one ring, 2px off
NOTE notTarget actions-and-places "Link" #18: Hit area: a board note that draws the Back link's hit area dashed (README decision 35); not drawn in the app
NOTE notTarget actions-and-places "Bar status item, with its five Status marks" #23: the item placed in the shell bar at 1366: placement is Phase 17 (SYNC-05); the bar does not change in Phase 13
NOTE notTarget actions-and-places "Bar status item, with its five Status marks" #24: the item placed in the shell bar at 1366: placement is Phase 17 (SYNC-05); the bar does not change in Phase 13
NOTE notTarget actions-and-places "Bar status item, with its five Status marks" #25: the item placed in the shell bar at 1366: placement is Phase 17 (SYNC-05); the bar does not change in Phase 13
NOTE notTarget actions-and-places "Bar status item, with its five Status marks" #26: the item placed in the shell bar at 1366: placement is Phase 17 (SYNC-05); the bar does not change in Phase 13
NOTE notTarget page-pieces "Fold row · App look": the Fold row is designed and not built, roadmap decision 17; the built fold rows do not change, COMP-04
NOTE notTarget page-pieces "Entry row" #3: Hit areas: a board note that draws the link's and Clear's hit areas dashed (README decisions 32 and 35); not drawn in the app
NOTE notTarget page-pieces "Reading layout · amendment, approved by Mark 2026-11-30" #0: before the amendment, for comparison only (CONTRACT section 6: the "before" panels are not targets)
NOTE notTarget page-pieces "Reading layout · amendment, approved by Mark 2026-11-30" #1: a bare Reading layout column with a section heading, two paragraphs and no title (board chrome style padding:0;width:600px). The library Reading layout always carries its title and date line, so decision 38 is held in place on /privacy against sketch 019 R2_Policy by 14-policy-conform.mjs (plan 14-02)
NOTE notTarget page-pieces "Reading layout · amendment, approved by Mark 2026-11-30" #4: a bare Reading layout column with a section heading, a paragraph, Steps and a paragraph, no title (board chrome style padding:0;width:600px). The library Reading layout always carries its title and date line, so decision 38 is held in place on /privacy against sketch 019 R2_Policy by 14-policy-conform.mjs (plan 14-02)
NOTE notTarget page-pieces "Reading layout · amendment, approved by Mark 2026-11-30" #5: before the amendment, for comparison only (CONTRACT section 6: the "before" panels are not targets)
NOTE notTarget page-pieces "Reading layout · amendment, approved by Mark 2026-11-30" #6: before the amendment, for comparison only (CONTRACT section 6: the "before" panels are not targets)
NOTE notTarget page-pieces "Reading layout · amendment, approved by Mark 2026-11-30" #7: the focused Page title is not a Tab stop, and this engine reaches focus only by Tab. Decision 40's ring clearance is measured by tests/components-ring.test.js on reading-live (plan 14-01 Task 3) and on /privacy by 14-policy-conform.mjs (plan 14-02)
NOTE notTarget sheet-looks "Step 1 · what stands on Sheet ground, measured": measurements of the build as it is
NOTE notTarget sheet-looks "Fold row · Sheet look, as built": the Fold row is designed and not built (roadmap decision 17)
NOTE notTarget sheet-looks "Heading · Sheet look, already drawn": the Sheet's Heading is drawn from the build and not changed in v2.1 (CONTRACT section 1)
NOTE notTarget sheet-looks "No Sheet look": a note, nothing drawn
NOTE notTarget sheet-looks "Link · Sheet look" #0: as built: the no recipe found page, not swapped (COMP-04)
NOTE notTarget sheet-looks "Link · Sheet look" #1: as built: its focus ring today
NOTE notTarget round-3-amendment "42 · A titled block in a Reading layout · proposed": held by plan 15-08's policy-page conformance against policy-storage-and-advice.html, which draws the rule at the page's own width; /components has no stage at the board's 560
NOTE notTarget round-3-amendment "43 · Arriving at a section · proposed": a page behaviour, held by plan 15-08's arrival check on /privacy
NOTE notTarget round-3-amendment "41 · Bar button · proposed" #5: the icon drawn at 40px for reading, not a size the app draws
NOTE notTarget round-3-amendment "41 · Bar button · proposed" #6: the bar's right end: the built bar is held by plan 15-07's conformance against update-offer.html
NOTE notTarget round-4-bar-list "Opening it, moving through it, closing it": the board's steps: held by BarList.test.jsx (Enter, Space, Tab, Shift+Tab, Escape, a tap outside, choosing a row)
NOTE notTarget round-4-bar-list "The Tab path on the iPad": text: the Tab path, held by BarList.test.jsx; the iPad itself is a device check, not a still
NOTE notTarget round-4-bar-list "What a screen reader hears": text: the roles and states are held by BarList.test.jsx (aria-expanded, aria-controls only while open, list, aria-current)
NOTE notTarget round-4-bar-list "As BarList.css and BarList.jsx would carry it": text: the proposed rules and markup, ported into BarList.css and BarList.jsx and held by the stills
NOTE notTarget round-4-bar-list "Measured": text: the board's own measurements; the runner measures the stills against the board directly
NOTE notTarget round-4-amendment "44 · A Reading layout with no date · proposed" #0: the layout as built, with an empty date line: drawn on the board for comparison only (it leaves 32 under the title), never a target
NOTE skip page-pieces "Heading" #7: offset on .sc-section, .sc-section .sc-h2, .sc-section .sc-body: the board sets style="margin-top:28px" on this .sc-section; the library Section keeps its rule, margin-top var(--gap-l)
NOTE skip page-pieces "Heading" #7: offset on .sc-section, .sc-section .sc-h2, .sc-section .sc-body: the board sets style="margin-top:28px" on this .sc-section; the library Section keeps its rule, margin-top var(--gap-l)
NOTE skip page-pieces "Heading" #7: offset on .sc-section, .sc-section .sc-h2, .sc-section .sc-body: the board sets style="margin-top:28px" on this .sc-section; the library Section keeps its rule, margin-top var(--gap-l)
NOTE skip page-pieces "State panel" #0: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #0: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #0: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #0: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #1: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #1: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #1: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #2: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #2: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #2: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #3: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #3: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "State panel" #3: width on .sc-panel, .sc-body, .sc-count, .sc-acts: the board sets style="width:600px" on each .sc-panel (board chrome; the panel stands in a page's own place, D-14): the panel and its block children that fill it (body, count, button row) are 40 px wider in the 640 column
NOTE skip page-pieces "Reading layout · amendment, approved by Mark 2026-11-30" #8: width on .sc-h1, .sc-date: the board sets style="padding:0;width:520px" on this .sc-read (board chrome), so the title and date line are 520 wide there and as wide as the gallery column here
NOTE selftest live btn-filled-busy hover: same as rest
NOTE selftest live btn-outline-busy hover: same as rest
NOTE selftest live status-current hover: same as rest
NOTE selftest live barbtn-busy hover: same as rest
NOTE sync-recount printed RECOUNT OVER 25: plan 17-16 writes todo-sync-dirty-marker (K77)
NOTE device-unverified: the rows in 17-device-checks.md are Mark's; every walk ran in Playwright WebKit and desktop Chrome on the Mac against the local dev entry, never the iPad, never Access, never sprinkl.es; the pens walk of Phase 15 is WebKit only
```

#### Per-step results (this run)

| Step | Result | Last line |
| --- | --- | --- |
| suite-app | PASS | Test Files 205 passed; Tests 6964 passed |
| suite-worker | PASS | Test Files 8 passed; Tests 210 passed |
| build, build-central | PASS | both builds exit 0 into the check's own scratch folder |
| walk, update, pens | PASS | `WALK PASS 104 checks`; `WALK PASS 26 checks`; `WALK PASS 10 checks` (six "keeps typing across Update" lines) |
| offer, policy | PASS | `CONFORM PASS 124 elements`; `CONFORM PASS 1086 elements` |
| board-webkit, board-chrome | PASS | `BOARD PASS 122 cells, 22 live` in each engine |
| rows15 | PASS | `ROWS PASS 30 rows` |
| copy-selftest, copy | PASS | `CONFORM PASS 876 checks`; `CONFORM PASS 3806 checks` |
| behind, tools | PASS | `CONFORM PASS 1294 checks`; `CONFORM PASS 4224 checks` (the pins plan 17-15 moved) |
| fake | PASS | `FAKE PASS 27 checks` |
| first-copy, old-profile, failed-upgrade, two-tabs, second-identity | PASS | `WALK PASS 52`, `34`, `22`, `8`, `6 checks` (the version pins plan 17-04 moved) |
| rows-selftest, rows | PASS | `SELFTEST PASS`; `ROWS PASS 13 rows` |
| inside-script | PASS | `PASS the row holds the script line, check-api-inside is row 6, before 7 device rows` |
| policy-03 | PASS | `PASS POLICY-03: the register holds D16 settled; ...` |
| upgrade | PASS | `WALK PASS 30 checks` |
| upgrade-failed | PASS | `WALK PASS 26 checks` |
| sync (default) | PASS | `WALK PASS 30 checks` |
| sync-clash | PASS | `WALK PASS 36 checks` |
| sync-late | PASS | `WALK PASS 20 checks` |
| sync-pens | PASS | `WALK PASS 26 checks` |
| sync-two-tabs | PASS | `WALK PASS 36 checks` |
| sync-signin | PASS | `WALK PASS 22 checks` |
| sync-offline | PASS | `WALK PASS 12 checks` |
| sync-couldnt-check | PASS | `WALK PASS 46 checks` |
| sync-set-aside | PASS | `WALK PASS 20 checks` |
| sync-import | PASS | `WALK PASS 22 checks` |
| sync-print | PASS | `WALK PASS 6 checks` |
| sync-narrow | PASS | `WALK PASS 80 checks` |
| sync-recount | PASS | `WALK PASS 8 checks` |
| conform17 | PASS | `CONFORM PASS 292 checks` |
| rows17 | PASS | `ROWS PASS 14 rows` |
| privacy-gate | PASS | `PASS app/src/ui/PrivacyPage.jsx is unchanged since 974f6b69 (D-18)` |
| parity | PASS | `PASS merge.js and canonical.js are the same file in app/src/domain and app/worker` |

Both vitest projects together: 213 files, 7174 tests (205 + 8 files; 6964 + 210 tests), all passing. The earlier run read 213 files and 7167 tests.

The `sync-recount` step's own lines, verbatim (the dirty-marker follow-up, K77, still stands: WebKit is over the 25 ms line on the Mac):

```text
INFO recount-ms webkit 27.0 (store change to the bar's count at 539 records: 34.0 ms median of 41.0, 33.0, 34.0; at the seed's 39: 7.0 ms median of 7.0, 7.0, 7.0; the figure is the difference)
RECOUNT OVER 25: webkit 27.0 ms for 500 records
INFO recount-ms chrome 45.3 (store change to the bar's count at 539 records: 67.9 ms median of 75.4, 67.9, 66.6; at the seed's 39: 22.6 ms median of 21.6, 23.1, 22.6; the figure is the difference)
```

Every row comes from the run's own step file, `check-NAME.txt` in `/private/tmp/claude-501/s/970300341598/scratchpad/tsz-gate/sprinkles-17-check/`. The gate run ended PHASE17 PASS, so it reached every step and no continue run was made; no row is marked "(continue run)" and nothing was run a second time.

#### The five steps that failed in the earlier run

All five now pass in this run, in both engines, with no FAIL line in any of the five step files. Nothing was fixed or rerun to get this result.

- `upgrade`: earlier, `WALK FAIL 1 lines` (WebKit only; Chrome passed); this run, `WALK PASS 30 checks`, no FAIL line. Row `bug-sync-upgrade-walk-webkit-syncs-on-open`, Mark answered Fix, targeted by 261216-tsx (`17-upgrade-walk.mjs` holds the device's sync lock while the new build is read; script only). The row is now on Mark's List. Commits: `65d6fdbe` test(261216-tsx): hold the sync lock while the upgrade walk reads the new build; `32626572` test(261216-tsx): the failed-upgrade walk's new page proves no sync request too. The walk's own readings in WebKit: one `/api/` request while the new build was read, `GET /api/state` (the open check), and the open run asked for the lock and was told busy. `upgrade-failed` rose from 22 to 26 checks for the same reason.
- `sync-pens`: earlier, `WALK FAIL 2 lines` (one per engine); this run, `WALK PASS 26 checks`, no FAIL line. Row `bug-sync-pen-cancel-keeps-held-change-back`, Mark answered Fix (major), targeted by 261216-tsu (`app/src/ui/openPens.js`). Commits: `249ba067` test(261216-tsu): measure the lock list after a let-go lock, and probe Rename and edit Cancel; `440e4d66` fix(261216-tsu): a closed pen's own lock no longer holds the change it let go.
- `sync-two-tabs`: earlier, `WALK FAIL 6 lines` (three per engine); this run, `WALK PASS 36 checks`, no FAIL line. Two rows. Its Cancel lines (the page shows B's change after Cancel in tab 2, and says "Updated from another device."): row `bug-sync-pen-cancel-keeps-held-change-back`, Mark answered Fix (major), targeted by 261216-tsu (commits as for `sync-pens`). Its Save lines (tab 2's list shows the name saved in tab 1): row `bug-sync-save-missing-from-other-tab`, Mark answered Fix, targeted by 261216-tsv (`app/src/central/sync.js`, `app/src/ui/DeviceState.jsx`). Commits: `248d76d1` test(261216-tsv): a send-only run's ran message carries the three lists, failing; `17021964` fix(261216-tsv): a send-only run tells the other tabs to read their lists again.
- `sync-offline`: earlier, `WALK FAIL 2 lines` (one per engine); this run, `WALK PASS 12 checks`, no FAIL line. Row `bug-sync-up-to-date-not-said-after-slow-send`, Mark answered Fix, targeted by 261216-tsw (`app/src/domain/syncState.js`, `app/src/ui/Shell.jsx`). Commits: `7f63190f` fix(quick-261216-tsw): say Up to date after Offline when Sending stood between; `fcd00705` test(quick-261216-tsw): pin what is said around Sending.
- `sync-narrow`: earlier, `WALK FAIL 8 lines` (four per engine); this run, `WALK PASS 80 checks`, no FAIL line. Row `bug-sync-clear-tap-area-past-row-narrow`, Mark answered Not a bug (a tap area may reach past its row), targeted by 261216-tsy. The change is to the walk's `--narrow` row line only (nothing under `app/`): a link's tap area may reach past its row's end, while its words stay inside the row and the page does not scroll sideways. Commit: `8c19124d` test(261216-tsy): the narrow walk lets a link's tap area reach past its row (Mark's answer). On the "Open batch -52" figure, 261216-tsy's SUMMARY says: "the Open batch link's box right edge minus its row's right edge, rounded. Unrounded, it is -51.64 in WebKit and -51.52 in Chrome, at both 393 and 375. ... So the link ends about 52 px inside its row, before the Clear Word. ... It is not an overflow." The row's whole 4 px of overflow is the Clear link's box. This run's `INFO` lines for the row still print it, as readings, not failures.

### Earlier run, before quick batch 261216-tst (2026-12-17T01:03:58Z, commit 6f40734a)

`sh .planning/phases/17-changes-travel-between-the-devices/17-check.sh` ran to its last line on 2026-12-17T01:03:58Z (read from the clock), in a scratch folder of its own, from a clean tree at commit 6f40734a906781d0436560d8c7c3418ef24dae14 (the commit that added the script; `git rev-parse HEAD` at the start of the run). Its last line, with exit code 1:

PHASE17 FAIL upgrade

**The automated gate stands at PHASE17 FAIL. This is not a pass and the deploy is held.** The script stops at its first failing step, which is `upgrade` (`17-upgrade-walk.mjs`, plan 17-04's walk), so it never reaches the four known walk failures below. To see every step's result, each step was also run on its own, in the script's order, with the script's own environment, by a copy of the script that goes on after a failing step instead of stopping (it differs from `17-check.sh` only where the script says `exit 1`). The two runs agree where they overlap: every step before `upgrade` passed in both.

#### Per-step results (earlier run: each step run on its own, same commit)

| Step | Result | Last line |
| --- | --- | --- |
| suite-app | PASS | Test Files 205 passed; Tests 6957 passed |
| suite-worker | PASS | Test Files 8 passed; Tests 210 passed |
| build, build-central | PASS | both builds exit 0 into the check's own scratch folder |
| walk, update, pens | PASS | `WALK PASS 104 checks`; `WALK PASS 26 checks`; `WALK PASS 10 checks` (six "keeps typing across Update" lines) |
| offer, policy | PASS | `CONFORM PASS 124 elements`; `CONFORM PASS 1086 elements` |
| board-webkit, board-chrome | PASS | `BOARD PASS 122 cells, 22 live` in each engine |
| rows15 | PASS | `ROWS PASS 30 rows` |
| copy-selftest, copy | PASS | `CONFORM PASS 876 checks`; `CONFORM PASS 3806 checks` |
| behind, tools | PASS | `CONFORM PASS 1294 checks`; `CONFORM PASS 4224 checks` (the pins plan 17-15 moved) |
| fake | PASS | `FAKE PASS 27 checks` |
| first-copy, old-profile, failed-upgrade, two-tabs, second-identity | PASS | `WALK PASS 52`, `34`, `22`, `8`, `6 checks` (the version pins plan 17-04 moved) |
| rows-selftest, rows | PASS | `SELFTEST PASS`; `ROWS PASS 13 rows` |
| inside-script | PASS | `PASS the row holds the script line, check-api-inside is row 6, before 7 device rows` |
| policy-03 | PASS | `PASS POLICY-03: the register holds D16 settled; ...` |
| **upgrade** | **FAIL** | `WALK FAIL 1 lines` (WebKit; Chrome passes) |
| upgrade-failed | PASS | `WALK PASS 22 checks` |
| sync (default) | PASS | `WALK PASS 30 checks` |
| sync-clash | PASS | `WALK PASS 36 checks` |
| sync-late | PASS | `WALK PASS 20 checks` |
| **sync-pens** | **FAIL** | `WALK FAIL 2 lines` |
| **sync-two-tabs** | **FAIL** | `WALK FAIL 6 lines` |
| sync-signin | PASS | `WALK PASS 22 checks` |
| **sync-offline** | **FAIL** | `WALK FAIL 2 lines` |
| sync-couldnt-check | PASS | `WALK PASS 46 checks` |
| sync-set-aside | PASS | `WALK PASS 20 checks` |
| sync-import | PASS | `WALK PASS 22 checks` |
| sync-print | PASS | `WALK PASS 6 checks` |
| **sync-narrow** | **FAIL** | `WALK FAIL 8 lines` |
| sync-recount | PASS | `WALK PASS 8 checks` |
| conform17 | PASS | `CONFORM PASS 292 checks` |
| rows17 | PASS | `ROWS PASS 14 rows` |
| privacy-gate | PASS | `PASS app/src/ui/PrivacyPage.jsx is unchanged since 974f6b69 (D-18)` |
| parity | PASS | `PASS merge.js and canonical.js are the same file in app/src/domain and app/worker` |

Both vitest projects together: 213 files, 7167 tests (the baseline's 7166 and the one test plan 17-16 added for the new address), all passing. The deploy scripts' own three files (`deploy.test.mjs`, `deploy-checks.test.mjs`, `deploy-bundle.test.mjs`): 261 tests, all passing.

#### The five failing steps (earlier run)

The four walk modes are the known lines, each a bug row on Mark's List awaiting his answer; nothing was fixed and no walk line was weakened or skipped:

- `sync-pens` (one line per engine) and `sync-two-tabs` (three lines per engine): Cancel on a pen leaves the other device's held change held, and a Save in tab 1 does not show in tab 2's list. Rows `bug-sync-pen-cancel-keeps-held-change-back` and `bug-sync-save-missing-from-other-tab`.
- `sync-offline` (one line per engine): "Up to date." is not said in the region after Offline, Sending, Up to date for three changes. Row `bug-sync-up-to-date-not-said-after-slow-send`.
- `sync-narrow` (four lines per engine): the Clear link's tap area ends 4 px past its row at 393 and 375. Row `bug-sync-clear-tap-area-past-row-narrow`. (The same lines list "Open batch -52" beside "Clear 4" for one row; the walk's own wording, not read further here.)

The fifth is new and is not on Mark's List: **`upgrade`, `17-upgrade-walk.mjs` in WebKit**. The line is "the recipes, versions, ... and syncMeta deep-equal their snapshot, and the syncState device row's Phase 16 fields are as they were", read as "syncMeta (39 then 40 rows); syncState (the device row's key, dataVersion, cursor or copiedAt moved)". Chrome passes the same line. It failed in two runs of the whole step and in a third run of WebKit alone, the same each time (the output of the first and third are kept in the session scratchpad). Cause, from the evidence: the walk keeps the new build from reaching the server by aborting every `/api/` request of the browser context, and WebKit's context routing does not see the requests of a page a service worker controls (plan 17-14, deviation 1); the walk reports `INFO webkit /api/ requests aborted while the new build was read: 0` against 3 in Chrome. Since plan 17-13 a joined device syncs on its own when it opens, so in WebKit the new build's open run reaches the dev entry, sends the walk's one unsent edit (a new version) and takes a cursor, which adds the syncMeta row and moves the syncState row. Plan 17-04's summary predicted this ("it will matter more once plan 17-13 syncs on open"), and its own WebKit run read 0 aborted too. So this is a fault of the walk's set-up against a build that now does what it should, not a defect of the app. It is a script error of `17-upgrade-walk.mjs`, which plan 17-16 may not edit.

## Readings carried from the summaries

- `--recount` (plan 17-14, run again inside this check): `INFO recount-ms webkit 27.0` (33.0 ms at 539 records, 6.0 ms at the seed's 39) and `RECOUNT OVER 25: webkit 27.0 ms for 500 records`; Chrome `47.6`. Plan 17-14's own runs read 28.0 and 27.0 in WebKit and 48.2 in Chrome. WebKit is over the 25 ms line on the Mac, so the dirty-marker follow-up is owed (K77; the todo row `todo-sync-dirty-marker`, owner claude, is written by the orchestrator, since this plan's executor has no Mark's List tool). The reading includes the store write and the draw, so it overstates the recount alone; the iPad's own figure is not measured (A4). Research's rule is 100 ms on the iPad at 500 records; the 25 ms line is the plan's.
- CPU harness (plan 17-05, `17-cpu-harness.mjs`, local isolate CPU, median of five on a warm isolate, three runs): `CPU changes-get` (a pull page of 25) 2.01, 2.30 and 2.44 ms; `CPU changes-post` (a send of 10 edits) 4.18, 5.75 and 5.33 ms. Cloudflare has read about 2.1 to 2.3 times this kind of local figure, so a warm pull page is about 4 to 6 ms and a send of 10 about 9 to 13 ms there. Not re-run in this task.

## Open at UAT

The phase is accepted only when the rows are answered and the checks above pass. PHASE17 PASS (reached on 75bb92e0, 2026-12-17T03:30:58Z) is the automated gate, not acceptance.

- No longer open after quick batch 261216-tst (the run at 75bb92e0): `bug-sync-upgrade-walk-webkit-syncs-on-open` (on Mark's List; Mark answered Fix; quick 261216-tsx), step `upgrade`: `WALK PASS 30 checks`; `bug-sync-pen-cancel-keeps-held-change-back` (Mark answered Fix; quick 261216-tsu), steps `sync-pens`: `WALK PASS 26 checks` and `sync-two-tabs` (its Cancel lines): `WALK PASS 36 checks`; `bug-sync-save-missing-from-other-tab` (Mark answered Fix; quick 261216-tsv), step `sync-two-tabs` (its Save lines): `WALK PASS 36 checks`; `bug-sync-up-to-date-not-said-after-slow-send` (Mark answered Fix; quick 261216-tsw), step `sync-offline`: `WALK PASS 12 checks`; `bug-sync-clear-tap-area-past-row-narrow` (Mark answered Not a bug; quick 261216-tsy), step `sync-narrow`: `WALK PASS 80 checks`. The steps pass; closing the rows on Mark's List is the orchestrator's. No step fails and no row is still open for a failing step; the lines are under "The five steps that failed in the earlier run".
- A4: the iPad's recount at 500 records is not measured; WebKit on the Mac read 27 to 28 ms (RECOUNT OVER 25), so `todo-sync-dirty-marker` (owner claude) is owed.
- A5: a POST after a run-out sign-in answers as a GET did on the iPad (opaque redirect, read as Sign in again): not observed on the iPad; check-sync-sign-in.
- A11: the sign-in page brings the maker back to the address it was given (this device page) after Sign in again: not observed on the iPad; check-sync-sign-in.
- The pen registry on an engine without Web Locks (plan 17-09's fallback): the Safari address over plain http, such as the LAN entry, has no `navigator.locks`; the fallback is unit-tested and not walked in a browser.
- K71: every open sends both the open check and the open run, one small GET more than the run alone (plan 17-13, deferred and flagged).
- What the revision of 2026-12-16 flagged:
  - plan 17-08: an updating or busy end with nothing waiting keeps the words it had;
  - plan 17-19: a replayed send that never arrived clashes when another device wrote meanwhile;
  - plan 17-09: a pen opened in another tab between the engine's lock query and the write is covered at the save, not held;
  - Couldn't check is undrawn below 1366 and has no iPad row (the walk makes it with a 503 on the pull; `--couldnt-check`, both engines).
- Known open items on Mark's List that no check asserts as wanted: `bug-p17-second-tab-keeps-old-offline-or-signin`, `bug-p17-this-device-block-lags-bar-offline`, `bug-p17-stale-rename-over-own-unsent-save`.
- The rows under "Before the deploy" in `17-device-checks.md`, by id, to be answered before the deploy: `look-sync-entry-words`, `look-sync-narrow-entry-list` (not on the list yet: it needs the walk's `--serve-lan` entry up for the iPad), `look-sync-page-without-signin`, `decide-sync-refused-end-state`, `decide-sync-sending-a-check`, `decide-sync-unreadable-pull-item`. Mark answered on 2026-12-18: `decide-sync-refused-end-state`, `decide-sync-sending-a-check` and `decide-sync-unreadable-pull-item` all `as-built` (no app change), and `decide-sync-change-held-behind-kept-draft` `narrow-and-say` (quick 261218-ppi narrows the guard; the words for the bar and This device wait for Sid's board). The rows under "After the deploy" (`check-sync-mac-ipad` and the seven after it) are written once the deploy has passed.
- Added 2026-12-19: `look-sync-narrow-entry-list` is on Mark's List as a look at two pictures (Playwright WebKit at 393 and 375, main at ea17f678), not on the iPad over the LAN entry: Mark's answer of 2026-12-19, "pictures now, iPad later". The iPad look at the narrow To look at list comes after the deploy, once check-sync-clash-two-devices has made a real entry. Mark also said the deploy does not wait for `bug-sync-held-line-stays-after-draft-dropped` (answered Fix, parked).

### After the deploy (2026-12-19)

The deploy passed (see "## Deploy"). Mark approved the narrow list from the WebKit pictures on 2026-12-19 and said "deploy now"; `look-sync-narrow-entry-list` is answered and closed. The rows now on Mark's List, by id, all open, all Mark's own device runs and none done by anyone yet:

- `check-sync-mac-ipad`: the first two-device run, Mac and iPad. The Cloudflare CPU reading waits on this row.
- `check-sync-clash-two-devices`
- `check-sync-pen-open-ipad`
- `check-sync-two-tabs-ipad`
- `check-sync-sign-in-again`
- `check-sync-offline-ipad`
- `check-sync-under-724-ipad`
- `check-sync-print`
- `check-sync-held-change-says-so`
- `look-sync-narrow-entry-list-ipad`: the look at the narrow To look at list on the iPad, which Mark moved to after the deploy. It needs a real entry first, so it comes after `check-sync-clash-two-devices`.
- `todo-sync-dirty-marker` (owner claude): the dirty-marker follow-up (K77), owed because `sync-recount` still prints `RECOUNT OVER 25` in WebKit on the Mac (30.0 ms for 500 records at ea17f678).

Open and not on Mark's List: row 15 of `17-device-checks.md`, `check-sync-pen-lets-rename-and-batch-in`. Its own source says its steps must be walked in WebKit with two devices first, and nobody has walked them, so it was not written. It stays open here until that walk is done.

Update 2026-12-20: row 15 was walked in Playwright WebKit with two devices (a scratch walk, `WALK PASS 12 checks`, not Chrome), its steps were corrected in `17-device-checks.md`, and it is now on Mark's List as `check-sync-pen-lets-rename-and-batch-in`.

Also open: `bug-sync-held-line-stays-after-draft-dropped` (answered Fix, parked; Mark said the deploy does not wait for it) and the three `bug-p17-` rows named above. The conform frame `hw724` (the bar at 724 with Update offered) is still not measured.

## Deploy

Written by plan 17-16, Task 3, on 2026-12-19T14:46:00Z (read from the clock). The orchestrator announced the deploy in chat (the first build that sends changes between devices on its own, every device taking it on its next open, with migration 0002 for the central store and database version 12 on every device) and ran it from the main checkout, clean, on main at commit 2650b82c86dea55d640e1d42dc9b159977572ca3, the commit whose "## Automated" run ended PHASE17 PASS at ea17f678 (the only change since is under `.planning/`). Mark approved the narrow To look at list from the WebKit pictures and said "deploy now", and he said the deploy does not wait for `bug-sync-held-line-stays-after-draft-dropped`. The plan's executor ran no part of the deploy and no Cloudflare command.

**First attempt, 2026-12-19T14:41:40Z: refused.** `GATE FAIL origin: local main does not equal origin/main` (main was 11 commits ahead of origin). Nothing was uploaded. Main was then pushed (b84cdcca to 2650b82c) and the deploy was run again, and nothing else was changed between the two runs.

**Second run, from 2026-12-19T14:41:58Z to 2026-12-19T14:42:43Z, exit status 0.** The lines, in order, as the orchestrator gave them. Names left out on purpose, because this repo is public: the account's workers.dev address and its ten version addresses, and the Access login host (they carry the account's subdomain and team name), shown as bracketed placeholders. Every other line is exact.

```text
GATE PASS args
GATE PASS main
GATE PASS clean
GATE PASS env-files
GATE PASS origin
GATE PASS shell-env
GATE PASS recorded
GATE PASS wrangler
GATE PASS keychain
GATE PASS tests
STAGE PASS
GATE PASS config
BUILD PASS
DIST PASS
PACKAGES PASS
BUNDLE PASS
(11 lines) OUTSIDE PASS https://<workers.dev address> 404   [the account's workers.dev address and ten version addresses, each 404]
GATE PASS alternates
GATE PASS recheck
MIGRATE PASS
OUTSIDE PASS https://sprinkl.es/ 302 -> <the Access login host>
OUTSIDE PASS https://sprinkl.es/notebook/x 302 -> <the Access login host>
OUTSIDE PASS https://sprinkl.es/privacy 302 -> <the Access login host>
OUTSIDE PASS https://sprinkl.es/sw.js 302 -> <the Access login host>
OUTSIDE PASS https://sprinkl.es/manifest.webmanifest 302 -> <the Access login host>
OUTSIDE PASS https://sprinkl.es/api/state 302 -> <the Access login host>
OUTSIDE PASS https://sprinkl.es/api/copy?after=0&limit=1 302 -> <the Access login host>
OUTSIDE PASS https://sprinkl.es/api/changes?after=0&limit=1 302 -> <the Access login host>
OUTSIDE PASS https://sprinkl.es/assets/index-BFShHpyd.js 302 -> <the Access login host>
OUTSIDE PASS http://sprinkl.es/ 301 -> sprinkl.es
OUTSIDE PASS https://www.sprinkl.es/ 301 -> sprinkl.es
OUTSIDE PASS http://www.sprinkl.es/ 301 -> sprinkl.es
(11 lines) OUTSIDE PASS https://<workers.dev address> 404   [again, now including the new version's address]
DEPLOY PASS
```

What the lines show:

- `/api/changes?after=0&limit=1` answers a stranger with the login from outside, as `/api/state` and `/api/copy` do (T-17-42, K17): the line this plan added to the outside check passed on the first deploy that could ask it.
- `MIGRATE PASS` is the deploy's own line and names no migration (K89); the remote read-back below proves 0002_sync.sql landed.
- The deploy needed no prompt and no retry of a step. The one refusal was the origin gate before anything was uploaded.

## CPU

Written by plan 17-16, Task 3, on 2026-12-19T14:46:00Z (read from the clock).

- Local harness (plan 17-05, `17-cpu-harness.mjs`, local isolate CPU, median of five on a warm isolate, three runs): a pull page of 25 (`CPU changes-get`) 2.01, 2.30 and 2.44 ms; a send of 10 edits (`CPU changes-post`) 4.18, 5.75 and 5.33 ms. Cloudflare has read about 2.1 to 2.3 times this kind of local figure, so a warm pull page is about 4 to 6 ms and a send of 10 about 9 to 13 ms there. These are the figures already under "Readings carried from the summaries"; they were not run again for this section.
- Cloudflare reading: after check-sync-mac-ipad. The orchestrator reads Workers CPU time for the sprinkles Worker through the read-only Cloudflare MCP for the window since the deploy (2026-12-19T14:42:43Z), once Mark has answered that row, split by route only where the reading has it.
  - Read 2026-12-20T21:02Z (clock), window 2026-12-19T14:42:43Z to 2026-12-20T21:02:22Z, after Mark passed check-sync-mac-ipad (resolved 2026-12-20T20:58:40Z) and while the other after-deploy rows were being walked. Source: GraphQL `workersInvocationsAdaptive` (CPU in microseconds) for the totals, Workers Observability events (`cpuTimeMs`, whole milliseconds) for the split by route.
  - Whole Worker: 77 requests, 0 errors. CPU p50 1.16 ms, p90 7.01 ms, p99 and max 11.26 ms.
  - Over 10 ms: three requests. `GET /api/state` 11.26 ms at 2026-12-20T19:53:33Z; `GET /api/changes` 10.76 ms at 20:43:33Z and 10.34 ms at 19:59:04Z.
  - By route (events, whole ms): `GET /api/changes` 23 requests, p50 2, max 10 (the 10.76 and 10.34 above); `GET /api/state` 8, p50 5, max 11; `POST /api/changes` 4, p50 5, max 7; static files (`/`, `/index.html`, `/sw.js`, assets, icons) 42, max 1.
  - Against the local harness: the warm pull page (estimated 4 to 6 ms on Cloudflare) holds at the median, 2 ms; the tail reaches 10.8 ms, and the send of up to 10 edits stayed at 7 ms or under. A request over 10 ms is real on this deploy, as Phase 16 found (22.82 ms then, 11.26 ms now). Not gated here (D-14); recorded for Phase 18's plan decision.
- The 10 ms free limit is recorded for Phase 18 (D-14: the paid plan is Phase 18's decision), not gated here. Phase 16 read 22.82 ms on one request (bug-worker-cpu-over-10ms), so a reading over 10 ms is already known to be possible.

## Remote read-back

Written by plan 17-16, Task 3, on 2026-12-19T14:46:00Z (read from the clock), from the orchestrator's read-back of the remote store after the deploy. Table names only.

`node app/scripts/cf.mjs d1 execute DB --remote --json --command "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('applied_ops', 'kept_copies') ORDER BY name"`, run on 2026-12-19 by the orchestrator, exit status 0 (no email selected). It named two tables:

- `applied_ops`
- `kept_copies`

Both tables migration 0002_sync.sql creates exist in the remote store. The read-only Cloudflare MCP also read the migration list: `d1_migrations` holds `0001_central.sql` and `0002_sync.sql`, 0002_sync.sql applied 2026-12-19 14:42:33 UTC, inside the second run's window (14:41:58Z to 14:42:43Z). No maker row, email or account id was read or recorded.
