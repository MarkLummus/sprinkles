---
phase: 16
review: 16-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: open
    title: "Start's reload and Sign in's navigation take the page's own pathname as a URL, so a `//host` path leaves the origin"
  - id: WR-02
    severity: warning
    disposition: open
    title: "Start does not reload when the opened address carries a fragment, so the replaced store is never re-read"
  - id: WR-03
    severity: warning
    disposition: open
    title: "The first copy starts on its own and replaces the device's records with no in-app chance to export them first"
  - id: IN-01
    severity: info
    disposition: open
    title: "A 403 body names why the sign-in failed, against the module's own \"reveals nothing\" claim"
  - id: IN-02
    severity: info
    disposition: open
    title: "`countWaiting` counts a record as waiting when only an `undefined`-valued key separates it from its base"
open: 5
total: 5
recorded: 2026-12-14T02:32:54.637Z
---

# Phase 16: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | open | - |
| WR-02 | warning | open | - |
| WR-03 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
