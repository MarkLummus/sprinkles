---
phase: 13
review: 13-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: open
    title: "A busy `type=\"submit\"` Button still submits its form, defeating the busy guard (T-13-25)"
  - id: WR-02
    severity: warning
    disposition: open
    title: "A busy Word (`variant=\"word\"`) has no busy look, so its dropped click is invisible"
  - id: WR-03
    severity: warning
    disposition: open
    title: "`npm test` now needs a production build and an installed Playwright WebKit; without it the whole run is red"
  - id: WR-04
    severity: warning
    disposition: open
    title: "An unknown Button `variant` silently renders a Filled button, unlike every other library component"
  - id: IN-01
    severity: info
    disposition: open
    title: "`StatePanel` drops a numeric `count` of 0"
  - id: IN-02
    severity: info
    disposition: open
    title: "`InPlaceChoice` keys warnings by text and crashes on `warnings={null}`"
  - id: IN-03
    severity: info
    disposition: open
    title: "`/components` blocks are fixed 640 px wide and overflow a narrower viewport"
  - id: IN-04
    severity: info
    disposition: open
    title: "`TextLink` Current renders `{...rest}` on a non-interactive span"
  - id: IN-05
    severity: info
    disposition: open
    title: "Prototype keys defeat the \"unknown value throws\" checks"
open: 9
total: 9
recorded: 2026-11-30T15:48:21.551Z
---

# Phase 13: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | open | - |
| WR-02 | warning | open | - |
| WR-03 | warning | open | - |
| WR-04 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |
| IN-04 | info | open | - |
| IN-05 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
