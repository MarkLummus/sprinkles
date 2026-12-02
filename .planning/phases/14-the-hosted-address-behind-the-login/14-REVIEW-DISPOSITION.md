---
phase: 14
review: 14-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: open
    title: "The main-module guard makes `deploy` a silent exit 0 when the repo path contains a symlink"
  - id: WR-02
    severity: warning
    disposition: open
    title: "`ENOTFOUND` counts as proof that workers.dev and the version addresses are closed"
  - id: WR-03
    severity: warning
    disposition: open
    title: "The privacy page states the not-yet-built central copy and sign-in rules as present fact"
  - id: WR-04
    severity: warning
    disposition: open
    title: "A test's title and assertion depend on the default config, and it would fail for the account that is actually deployed"
  - id: IN-01
    severity: info
    disposition: open
    title: "The `recorded` gate can no longer fail"
  - id: IN-02
    severity: info
    disposition: open
    title: "The shell-env gate repeats what `childEnv` already guarantees"
  - id: IN-03
    severity: info
    disposition: open
    title: "`childEnv` hands wrangler the whole parent environment"
  - id: IN-04
    severity: info
    disposition: open
    title: "`hosting-repo.test.js` parses `wrangler.jsonc` with `JSON.parse`"
  - id: IN-05
    severity: info
    disposition: open
    title: "The worker tests send a `sec-fetch-mode` header the Worker never reads"
open: 9
total: 9
recorded: 2026-12-02T04:41:26.889Z
---

# Phase 14: Code Review Disposition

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
