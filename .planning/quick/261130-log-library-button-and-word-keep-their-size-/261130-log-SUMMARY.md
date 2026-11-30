---
quick_id: 261130-log
status: complete
requirements: [bug-p13-press-changes-size]
commits: 1
commit: 7cbecc88
date: 2026-11-30
---

# Quick 261130-log: a library button keeps its size after a tap on the iPad

## Cause

After a tap, iPad Safari keeps `:hover` on the button. app.css's unscoped `button:hover, select:hover` (0,1,1: 2px border, 6px padding) then won, because Button.css restates its padding on hover only inside `@media (hover: hover)`. Measured in the iPad Pro 13-inch simulator before the fix (`261130-log-sim-press-log.ndjson`): Filled and Outline went from 107.94 to 81.94 wide, and the Word from 18.19 to 30.19 tall.

## Fix (7cbecc88)

- `app/src/ui/library/Button.css`, 14 lines added and 0 deleted:
  - `.sc-btn.sc-btn { border-width: var(--app-rule-row); padding: var(--gap-s) var(--gap-m); }` after the rest rule.
  - `padding: 0 var(--app-pad-word)` on the existing `.sc-link.sc-link--word` rule.
  - Both are at (0,2,0), which beats app.css's (0,1,1). Hover, pressed and busy rules are at (0,3,0) and (0,4,0), so they still draw their own box.
- Options (a), moving `:hover` rules out of the media query, and (b), `@media (hover: none)`, were not used. Both break `library-source.test.js`'s rule "hover only inside @media (hover: hover)".
- `app/src/styles` is untouched.

## Tests

- `app/src/ui/library/button-box-hold.test.js` has 5 tests. At HEAD 3 failed and 2 passed: Filled/Outline hold, Word hold and drawn states failed; the threat and coverage tests passed. After the fix all 5 pass. With `library-source.test.js` and `Button.test.jsx`: 3 files, 193 tests passed.
- Full suite: 149 files, 5090 tests passed.

## Probes

- `261130-log-tap-probe.mjs` runs in Playwright WebKit at 1366x1024 with touch (hover: none, pointer: coarse):
  - With the fix: `PASS tap btn-filled held 107.94x44.00`, `PASS tap btn-outline held 107.94x44.00`, `PASS tap word-clear held 43.64x18.19`, then `TAPHOLD PASS 3`.
  - Self-test without the holds: Filled and Outline went from 107.94 to 81.94. The Word went from 18.19 to 30.19 tall, and the content below moved from 1403.95 to 1415.95. All three printed `PASS selftest ... bites`.
- iPad Pro 13-inch simulator (iPadOS 27.2 Safari), tested by the orchestrator against a scratch build of the working tree. After a tap, Filled, Outline and the Word each kept their rest box (107.94x44, 107.94x44, 43.64x18.19). The frame probe recorded no size change on either page load.

## Gates

- `13-check.sh`:
  - Passed: `Tests  5090 passed (5090)`; `PASS frozen 50 entries match d640fb72`; the build.
  - Stopped at the board step with `BOARD FAIL 93 lines`. This is the known count. Sketch 018 was redrawn for decisions 34 and 35 (ccfc43e6), and that change is not built yet.
- Board engine run from a detached worktree with the d644076d sketch boards:
  - `PASS coverage actions-and-places 70 cells`, `PASS coverage page-pieces 37 cells`, `PASS coverage sheet-looks 7 cells`, then `BOARD PASS 103 cells, 19 live`.
  - The worktree was removed and pruned afterwards.
- From the main checkout: `ROUTES PASS 11`, `UNCHANGED PASS 49 allowed, 15 untouched`, `WALK PASS 7 steps`, `TAPHOLD PASS 3`.
- Mark's state:
  - Port 4173 listener unchanged (pid 67750).
  - `app/dist/index.html` mtime unchanged.
  - No Playwright process left running.

## Deviation

The executor's `git commit` was refused by the permission classifier. The executor stopped with the three files staged. Mark then approved the commit in chat, and the orchestrator made it.

## Not verified

On the iPad itself. Also open: Mark's step 4 (the Bar status item's fill). The box did not change size there; Safari's own tap highlight around the words is the likely cause, but that is not confirmed.
