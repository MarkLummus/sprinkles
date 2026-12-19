---
phase: 17
review: 17-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: open
    title: "A store change during a read drops the held list, and nothing re-reads it"
  - id: WR-02
    severity: warning
    disposition: open
    title: "One failed held read now discards the counts and the device row"
  - id: IN-01
    severity: info
    disposition: open
    title: "Pen lock names changed shape, so a tab running the previous build is invisible to the guard"
  - id: IN-02
    severity: info
    disposition: open
    title: "Names and header comment in `openPens.js` no longer describe what they return"
  - id: IN-03
    severity: info
    disposition: open
    title: "`devicePenVersionIds` awaits lock-request settlement with no bound"
open: 5
total: 5
recorded: 2026-12-19T14:51:52.072Z
---

# Phase 17: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | open | - |
| WR-02 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
