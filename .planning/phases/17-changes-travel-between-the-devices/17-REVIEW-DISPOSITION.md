---
phase: 17
review: 17-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "A store change during a read drops the held list, and nothing re-reads it"
  - id: WR-02
    severity: warning
    disposition: open
    title: "One failed held read discards the counts and the device row"
  - id: WR-03
    severity: warning
    disposition: open
    title: "Closing the other window does not release a change that this window's own pen also held"
  - id: WR-04
    severity: warning
    disposition: open
    title: "The closed-window watch does start a run; the comments say it does not, and the test cannot see it"
  - id: IN-01
    severity: info
    disposition: open
    title: "A tab running a build from before the lock rename is invisible to the guard"
  - id: IN-02
    severity: info
    disposition: open
    title: "`openPenVersionIds` and `devicePenVersionIds` return `tbl:id` keys"
  - id: IN-03
    severity: info
    disposition: open
    title: "`devicePenVersionIds` awaits lock-request settlement with no bound"
  - id: IN-04
    severity: info
    disposition: open
    title: "Other tabs' list and print pages do not re-read on a `saved` message"
  - id: IN-05
    severity: info
    disposition: open
    title: "A version with no recipe and no label is listed with no name"
open: 8
total: 9
recorded: 2026-12-23T04:58:21.000Z
---

# Phase 17: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | aaceb329 (261220-pyh); no longer reported by the review of 2026-12-23 |
| WR-02 | warning | open | - |
| WR-03 | warning | open | On Mark's List: bug-sync-both-windows-pen-keeps-change-held |
| WR-04 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |
| IN-04 | info | open | On Mark's List: bug-sync-lists-keep-old-name-other-window |
| IN-05 | info | open | On Mark's List: bug-sync-set-aside-version-has-no-name |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
