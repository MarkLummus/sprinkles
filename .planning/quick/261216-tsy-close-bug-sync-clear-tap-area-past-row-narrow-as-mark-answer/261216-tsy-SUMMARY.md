---
phase: quick-261216-tsy
plan: 01
quick_id: 261216-tsy
subsystem: phase-17 sync walk
tags: [walk, narrow, tap-area, bug-closure]
status: complete
completed: 2026-12-16
key-files:
  modified:
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
    - .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md
decisions:
  - "A link's tap area (class sc-link) may reach past its row's end, as Mark answered bug-sync-clear-tap-area-past-row-narrow. Words, other elements and overflow beyond the links' reach still fail."
actuals:
  tasks: 3
  commits: 1
plan_head_before: 34b31d4890e2e3cf0fdcec9cac627f0b300fc632
---

# Quick 261216-tsy: the --narrow row line lets a link's tap area reach past its row

The two-device walk's `--narrow` row line now passes a link's box reaching past its row, and still fails a row whose words, other elements or total overflow go further. `--narrow` ends `WALK PASS 80 checks` in WebKit and Chrome (it ended `WALK FAIL 8 lines` before). Nothing under `app/` changed, so the dist build is unchanged by this item.

TSY_BASE: `34b31d4890e2e3cf0fdcec9cac627f0b300fc632` (the task's base; the plan's own base was 636971bd).

## Task 1: the readings before any change

Run on the unchanged old row line, with a temporary reading added (never committed). The last line was `WALK FAIL 8 lines`.

The 8 FAIL lines, word for word:

```
FAIL webkit at 393: nothing in the row runs past its box, controls included ("walk aside") scrollWidth 357 over clientWidth 353; controls past the row's right edge by ["Clear 4"]
FAIL webkit at 393: nothing in the row runs past its box, controls included ("Batch 2 Aug, Olive Oil Ice Cream, circulator") scrollWidth 357 over clientWidth 353; controls past the row's right edge by ["Open batch -52","Clear 4"]
FAIL webkit at 375: nothing in the row runs past its box, controls included ("walk aside") scrollWidth 339 over clientWidth 335; controls past the row's right edge by ["Clear 4"]
FAIL webkit at 375: nothing in the row runs past its box, controls included ("Batch 2 Aug, Olive Oil Ice Cream, circulator") scrollWidth 339 over clientWidth 335; controls past the row's right edge by ["Open batch -52","Clear 4"]
FAIL chrome at 393: nothing in the row runs past its box, controls included ("walk aside") scrollWidth 357 over clientWidth 353; controls past the row's right edge by ["Clear 4"]
FAIL chrome at 393: nothing in the row runs past its box, controls included ("Batch 2 Aug, Olive Oil Ice Cream, circulator") scrollWidth 357 over clientWidth 353; controls past the row's right edge by ["Open batch -52","Clear 4"]
FAIL chrome at 375: nothing in the row runs past its box, controls included ("walk aside") scrollWidth 339 over clientWidth 335; controls past the row's right edge by ["Clear 4"]
FAIL chrome at 375: nothing in the row runs past its box, controls included ("Batch 2 Aug, Olive Oil Ice Cream, circulator") scrollWidth 339 over clientWidth 335; controls past the row's right edge by ["Open batch -52","Clear 4"]
```

The 8 INFO readings, word for word (figures relative to the row's own box; negative is inside):

```
INFO webkit at 393: entry row {"what":"walk aside","reading":{"rowLeft":20,"rowRight":373,"scrollWidth":357,"clientWidth":353,"links":[{"text":"Clear","tag":"button","boxLeft":313.36,"boxRight":4,"wordsLeft":317.37,"wordsRight":-0.01}],"texts":[{"text":"walk aside","left":0,"right":-278.15},{"text":"Came from another device but c","left":0,"right":-76.75},{"text":"Clear","left":317.37,"right":-0.01}],"others":[]}}
INFO webkit at 393: entry row {"what":"Batch 2 Aug, Olive Oil Ice Cream, circulator","reading":{"rowLeft":20,"rowRight":373,"scrollWidth":357,"clientWidth":353,"links":[{"text":"Open batch","tag":"a","boxLeft":215.22,"boxRight":-51.64,"wordsLeft":219.22,"wordsRight":-55.65},{"text":"Clear","tag":"button","boxLeft":313.36,"boxRight":4,"wordsLeft":317.37,"wordsRight":-0.01}],"texts":[{"text":"Batch 2 Aug, Olive Oil Ice Cre","left":0,"right":-173.89},{"text":"Changed on two devices. The la","left":0,"right":-159.19},{"text":"Open batch","left":219.22,"right":-55.65},{"text":"Clear","left":317.37,"right":-0.01}],"others":[]}}
INFO webkit at 375: entry row {"what":"walk aside","reading":{"rowLeft":20,"rowRight":355,"scrollWidth":339,"clientWidth":335,"links":[{"text":"Clear","tag":"button","boxLeft":295.36,"boxRight":4,"wordsLeft":299.37,"wordsRight":-0.01}],"texts":[{"text":"walk aside","left":0,"right":-260.15},{"text":"Came from another device but c","left":0,"right":-58.75},{"text":"Clear","left":299.37,"right":-0.01}],"others":[]}}
INFO webkit at 375: entry row {"what":"Batch 2 Aug, Olive Oil Ice Cream, circulator","reading":{"rowLeft":20,"rowRight":355,"scrollWidth":339,"clientWidth":335,"links":[{"text":"Open batch","tag":"a","boxLeft":197.22,"boxRight":-51.64,"wordsLeft":201.22,"wordsRight":-55.65},{"text":"Clear","tag":"button","boxLeft":295.36,"boxRight":4,"wordsLeft":299.37,"wordsRight":-0.01}],"texts":[{"text":"Batch 2 Aug, Olive Oil Ice Cre","left":0,"right":-155.89},{"text":"Changed on two devices. The la","left":0,"right":-156.9},{"text":"Open batch","left":201.22,"right":-55.65},{"text":"Clear","left":299.37,"right":-0.01}],"others":[]}}
INFO chrome at 393: entry row {"what":"walk aside","reading":{"rowLeft":20,"rowRight":373,"scrollWidth":357,"clientWidth":353,"links":[{"text":"Clear","tag":"button","boxLeft":313.48,"boxRight":4,"wordsLeft":317.48,"wordsRight":0}],"texts":[{"text":"walk aside","left":0,"right":-277.22},{"text":"Came from another device but c","left":0,"right":-60.67},{"text":"Clear","left":317.48,"right":0}],"others":[]}}
INFO chrome at 393: entry row {"what":"Batch 2 Aug, Olive Oil Ice Cream, circulator","reading":{"rowLeft":20,"rowRight":373,"scrollWidth":357,"clientWidth":353,"links":[{"text":"Open batch","tag":"a","boxLeft":215.94,"boxRight":-51.52,"wordsLeft":219.94,"wordsRight":-55.52},{"text":"Clear","tag":"button","boxLeft":313.48,"boxRight":4,"wordsLeft":317.48,"wordsRight":0}],"texts":[{"text":"Batch 2 Aug, Olive Oil Ice Cre","left":0,"right":-172.47},{"text":"Changed on two devices. The la","left":0,"right":-161.56},{"text":"Open batch","left":219.94,"right":-55.52},{"text":"Clear","left":317.48,"right":0}],"others":[]}}
INFO chrome at 375: entry row {"what":"walk aside","reading":{"rowLeft":20,"rowRight":355,"scrollWidth":339,"clientWidth":335,"links":[{"text":"Clear","tag":"button","boxLeft":295.48,"boxRight":4,"wordsLeft":299.48,"wordsRight":0}],"texts":[{"text":"walk aside","left":0,"right":-259.22},{"text":"Came from another device but c","left":0,"right":-63.8},{"text":"Clear","left":299.48,"right":0}],"others":[]}}
INFO chrome at 375: entry row {"what":"Batch 2 Aug, Olive Oil Ice Cream, circulator","reading":{"rowLeft":20,"rowRight":355,"scrollWidth":339,"clientWidth":335,"links":[{"text":"Open batch","tag":"a","boxLeft":197.94,"boxRight":-51.52,"wordsLeft":201.94,"wordsRight":-55.52},{"text":"Clear","tag":"button","boxLeft":295.48,"boxRight":4,"wordsLeft":299.48,"wordsRight":0}],"texts":[{"text":"Batch 2 Aug, Olive Oil Ice Cre","left":0,"right":-154.47},{"text":"Changed on two devices. The la","left":0,"right":-159.69},{"text":"Open batch","left":201.94,"right":-55.52},{"text":"Clear","left":299.48,"right":0}],"others":[]}}
```

What "Open batch -52" is: the Open batch link's box right edge minus its row's right edge, rounded. Unrounded, it is -51.64 in WebKit and -51.52 in Chrome, at both 393 and 375. Its words end at -55.65 (WebKit) and -55.52 (Chrome). So the link ends about 52 px inside its row, before the Clear Word. It is printed only because the old line listed every control. It is not an overflow. The row's whole 4 px of overflow is the Clear Word's box (right edge +4.00); Clear's words end at -0.01 (WebKit) or 0 (Chrome).

Checks (a) to (e) all held in both engines at both widths:
- (a) the Open batch box and words are inside the row on both edges (box left 197 to 216, right -51.6 to -51.5).
- (b) no element other than a link, and no text, stands past either edge (`others` empty, every text right edge at or below 0, left at 0 or more).
- (c) the Clear words end at -0.01 or 0.
- (d) scrollWidth minus clientWidth is 4, and the farthest link reach is 4, so 4 is at most 4 + 1.
- (e) the "page has no sideways scroll" line passed (the only 8 failures were the old row line).

Stop rule did not fire.

## Task 2: the new line

New wording of the `--narrow` row line: "nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("<row>")". It passes a row when `wordsOut` is empty (no text, a link's words included, more than 0.5 px past either edge), `othersOut` is empty (no non-link element, or element inside a link, more than 0.5 px past either edge, with non-zero size), and `scrollWidth - clientWidth <= linkReach + 1` (linkReach is the farthest an `.sc-link` box ends past the row's right edge, never below 0). The failure detail gives scrollWidth, clientWidth, linkReach, wordsOut and othersOut. A short comment above it records Mark's answer. No other check line changed; the INFO print and temporary reading were removed.

17-11-PLAN.md line 34 now ends its parenthesis with "and nothing past a row's end but a link's tap area, whose words stay inside the row, as Mark answered bug-sync-clear-tap-area-past-row-narrow". One line changed; `frontmatter.validate --schema plan` returns valid.

Run result (last line `WALK PASS 80 checks`, exit 0), the 8 PASS lines:

```
PASS webkit at 393: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("walk aside")
PASS webkit at 393: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("Batch 2 Aug, Olive Oil Ice Cream, circulator")
PASS webkit at 375: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("walk aside")
PASS webkit at 375: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("Batch 2 Aug, Olive Oil Ice Cream, circulator")
PASS chrome at 393: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("walk aside")
PASS chrome at 393: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("Batch 2 Aug, Olive Oil Ice Cream, circulator")
PASS chrome at 375: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("walk aside")
PASS chrome at 375: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("Batch 2 Aug, Olive Oil Ice Cream, circulator")
WALK PASS 80 checks
```

Scope gates: `node --check` passes; the walk imports with 48 export names and `holdSyncLock` is a function; `git diff --name-only` against TSY_BASE lists exactly the two files; `git diff --quiet` against TSY_BASE over `app/` exits 0.

Commit: `8c19124d` test(261216-tsy): the narrow walk lets a link's tap area reach past its row (Mark's answer).

## Task 3: negative proof (never committed)

Two temporary faults, set afresh at each width at the start of the row-reading `page.evaluate`:
- Fault 1: in the first `.sc-entry`, a 1 by 1 px block `span` that is not a link and holds no words, moved by `translateX` so its box ends 12 px past the row's right edge.
- Fault 2: in the second `.sc-entry`, its last `.sc-link` (the Clear Word) set to `translateX(12px)`, so its words end 12 px past.

Last line `WALK FAIL 8 lines`, and all 8 are the new line:

```
FAIL webkit at 393: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("walk aside") scrollWidth 365 over clientWidth 353; a link's box reaches 4 past the row; words past the row []; other elements past the row [{"el":"span.","past":12}]
FAIL webkit at 393: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("Batch 2 Aug, Olive Oil Ice Cream, circulator") scrollWidth 369 over clientWidth 353; a link's box reaches 16 past the row; words past the row [{"text":"Clear","past":11.99}]; other elements past the row []
FAIL webkit at 375: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("walk aside") scrollWidth 347 over clientWidth 335; a link's box reaches 4 past the row; words past the row []; other elements past the row [{"el":"span.","past":12}]
FAIL webkit at 375: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("Batch 2 Aug, Olive Oil Ice Cream, circulator") scrollWidth 351 over clientWidth 335; a link's box reaches 16 past the row; words past the row [{"text":"Clear","past":11.99}]; other elements past the row []
FAIL chrome at 393: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("walk aside") scrollWidth 365 over clientWidth 353; a link's box reaches 4 past the row; words past the row []; other elements past the row [{"el":"span.","past":12}]
FAIL chrome at 393: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("Batch 2 Aug, Olive Oil Ice Cream, circulator") scrollWidth 369 over clientWidth 353; a link's box reaches 16 past the row; words past the row [{"text":"Clear","past":12}]; other elements past the row []
FAIL chrome at 375: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("walk aside") scrollWidth 347 over clientWidth 335; a link's box reaches 4 past the row; words past the row []; other elements past the row [{"el":"span.","past":12}]
FAIL chrome at 375: nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("Batch 2 Aug, Olive Oil Ice Cream, circulator") scrollWidth 351 over clientWidth 335; a link's box reaches 16 past the row; words past the row [{"text":"Clear","past":12}]; other elements past the row []
WALK FAIL 8 lines
```

No other line failed. No-trace checks after `git checkout --`: `git diff --quiet HEAD` over the walk and `app/` exits 0, `git status --porcelain -- app .planning/phases/17-changes-travel-between-the-devices` prints nothing, no `data-fault` text remains in the walk, and no wrangler or workerd process of this run is left.

## Deviations from Plan

None - plan executed exactly as written. The worktree had no `app/node_modules`, so it was symlinked to the main checkout's (gitignored, nothing installed), as the plan allows.

## Known Stubs

None.

## Self-Check: PASSED

Commit 8c19124d exists on the branch; both modified files exist; `git diff --name-only` against TSY_BASE lists only those two.
