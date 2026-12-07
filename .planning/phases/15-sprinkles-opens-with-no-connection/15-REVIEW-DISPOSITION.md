---
phase: 15
review: 15-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "Update is a dead button in a tab the service worker does not control"
  - id: IN-01
    severity: info
    disposition: open
    title: "A failed or slow Update press says nothing"
  - id: IN-02
    severity: info
    disposition: open
    title: "`persist()` on every open can prompt in Firefox, against the \"silently\" claim"
  - id: IN-03
    severity: info
    disposition: open
    title: "The `taking` lock is never cleared after `'reloaded'`"
open: 3
total: 4
recorded: 2026-12-07T14:11:58.721Z
---

# Phase 15: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | quick 261207-dos |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
