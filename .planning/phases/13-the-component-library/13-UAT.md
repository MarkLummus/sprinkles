---
status: testing
phase: 13-the-component-library
source: [13-VERIFICATION.md]
started: 2026-11-30T15:58:44.000Z
updated: 2026-11-30T15:58:44.000Z
---

## Current Test

number: 1
name: check-p13-components-tab-walk (13-ipad-rows.md, row 1, 10 steps): on the iPad in Safari, landscape, Magic Keyboard on, Full Keyboard Access off, from the production build with preview --host, open /components, tap the page, then Tab through it
expected: |
  Every live control takes a rounded ring in page order with none skipped; Return on Sign out opens the choice with the ring on its question; Cancel closes it and the ring returns to Sign out; Clear on the first, last and every row moves the ring as written; the last stop, the Sheet-look 'Back to the recipe list' link, has the one square ring
awaiting: user response

## Tests

### 1. check-p13-components-tab-walk (13-ipad-rows.md, row 1, 10 steps): on the iPad in Safari, landscape, Magic Keyboard on, Full Keyboard Access off, from the production build with preview --host, open /components, tap the page, then Tab through it
expected: Every live control takes a rounded ring in page order with none skipped; Return on Sign out opens the choice with the ring on its question; Cancel closes it and the ring returns to Sign out; Clear on the first, last and every row moves the ring as written; the last stop, the Sheet-look 'Back to the recipe list' link, has the one square ring
result: [pending]
source: Mark's List row check-p13-components-tab-walk

### 2. check-p13-components-taps (13-ipad-rows.md, row 2, 7 steps): on the iPad, a finger held on a Filled button, an Outline button, the Word and a Bar status item, then a tap just above and just below Clear
expected: The pressed look shows under a finger on each (assumption A12: :active under a finger); a tap beside Clear within the 44 by 44 hit area still clears that row; the first tap after a scroll reaches the Word
result: [pending]
source: Mark's List row check-p13-components-taps

## Summary

total: 2
passed: 0
issues: 0
pending: 2
skipped: 0
blocked: 0

## Gaps
