---
created: 2026-11-21T12:56:32.588Z
title: Run validate-phase for phases 08 and 10 at v2.0 completion
area: planning
severity: minor
files:
  - .planning/phases/08-split-the-recipe-page-along-its-jobs/
  - .planning/phases/10-the-creation-editor-without-save/
audit_acknowledged:
  milestone: v2.0
  at: 2026-11-28
---

## Problem

`/gsd-health` (2026-11-21) reports W009 for two v2.0 phases: each has a Validation Architecture
section in its `RESEARCH.md` but no `VALIDATION.md`.

- Phase 08, split the recipe page along its jobs
- Phase 10, the creation editor without Save

Mark (2026-11-21, in chat) asked that this be done at v2.0 milestone completion, not during
phase 12. Until then the two W009 warnings are expected.

## Solution

When v2.0 completion starts (`/gsd-audit-milestone` or `/gsd-complete-milestone`), run
`/gsd-validate-phase 08` and `/gsd-validate-phase 10` first, then re-run `/gsd-health` and confirm
both W009 warnings are gone.

## Retired, not run (2026-11-29)

Not done and not to be done. `/gsd-validate-phase` is disabled in config and Mark said to leave
validation off (2026-11-28), so neither phase was validated. The two W009 warnings from
`/gsd-health` for Phases 08 and 10 are expected and stay. The file is moved out of pending so it
stops being matched against new phases; "completed" here means closed, not carried out.
