---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 01
subsystem: product-decisions
tags: [d16, decision-register, cloudflare, d1, data-version, marks-list]

requires:
  - phase: 15-sprinkles-opens-with-no-connection
    provides: 15-row-check.mjs, the row file format
provides:
  - D16 settled in the decision register (Accepted as revised, 2026-12-13), approved by Mark
  - Claude's recorded choices for the data version protocol and the central schema (16-RECORD.md)
  - 16-device-checks.md, 16-row-check.mjs, 16-RECORD.md for the rest of the phase
affects: [16-06, 16-15, central store, data API]

actuals:
  tokens: 15000
  tasks: 3
  commits: 2
plan_head_before: 20e6f95942ed675fe50ee30524aee8093e43cb87
plan_head_after: 277a4e56d49bae8361ace206b3ac0b89333547db

tech-stack:
  added: []
  patterns: ["a record file per phase (16-RECORD.md) where re-recording replaces a section", "Claude's choices recorded as such under CONTEXT Claude's Discretion"]

key-files:
  created:
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-device-checks.md
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-row-check.mjs
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-RECORD.md
  modified:
    - product-requirements/03-decision-register.md
    - product-requirements/README.md
    - product-requirements/01-product-brief.md
    - product-requirements/04-requirements.md
    - product-requirements/07-framework-handoffs.md
    - .planning/PROJECT.md
    - .claude/CLAUDE.md

key-decisions:
  - "D16 is settled: each device keeps a full copy and works with no connection; one central copy per signed-in maker in Mark's Cloudflare account (Worker plus D1, behind the Cloudflare login); first sign-in replaces and never merges (Mark approved as written, 2026-12-13)"
  - "Data version: DATA_VERSION, first value 1, its own number (not STORE_SCHEMA_VERSION 9), header X-Sprinkles-Data-Version, refusals 400 dataversion / 426 update / 503 updating (Claude's choice)"
  - "Central schema: tables central_meta, makers, records; keys maker_id, tbl, id, rev, seq, body (Claude's choice)"

patterns-established:
  - "The register reads Proposed until Mark approves, then Settled: no prose says settled before his answer"

requirements-completed: [POLICY-03, STORE-04]

duration: 4min of the continuation (the checkpoint wait is not counted)
completed: 2026-12-13
status: complete
---

# Phase 16 Plan 01: D16 settled and the central store's names recorded Summary

**D16 written as proposed, approved by Mark as written, then settled in the register, with the data version protocol and central schema recorded as Claude's choices and "provisional" dropped from the Persistence constraint.**

## Performance

- **Completed:** 2026-12-13T22:48Z
- **Tasks:** 3 (Task 2 was Mark's approval checkpoint)
- **Files modified:** 10 (3 created, 7 edited), plus this summary

## Accomplishments

- D16 appeared in the register as "D16 — Proposed" (table row and section) in the revised format, then, after Mark's answer "Approve as written" (look-d16-settled, resolved 2026-12-13T22:47:41.000Z), became "D16 — Settled", Status "Accepted as revised", Date 2026-12-13 (the answer's date, read from the orchestrator's relay).
- The register's prose at lines 30, 104 and 417 now says D16 was revised and settled in Phase 16 and no longer calls storage open.
- 16-RECORD.md holds the D16 approval, the data version protocol and the central schema (each marked Claude's choice), and the Copy additions look: Mark closed look-p16-copy-additions (resolved 2026-12-13T21:11:46.941Z, no note, no change), so the proposed words No connection, Sign in again and the policy page's Back stand approved. Plan 16-15's deploy gate on that row is met.
- 16-device-checks.md holds the one look row; 16-row-check.mjs (Phase 15's, pointed at this file) ends `ROWS PASS 1 rows`.
- The Persistence constraint reads "settled, D16" in .planning/PROJECT.md and .claude/CLAUDE.md (edited by hand). PROJECT.md lines 86, 88, 123 and 146's Outcome cell, and the four product-requirements lines (README.md:22, 01-product-brief.md:77, 04-requirements.md:5, 07-framework-handoffs.md:19), point at D16. PROJECT.md lines 125, 145 and 146's Decision cell are history and stay as written.

## Task Commits

1. **Task 1: D16 proposed, Claude's choices recorded, look row written** - `daeb7931` (docs)
2. **Task 2: Mark approves D16's words** - checkpoint, resolved by the orchestrator (no commit)
3. **Task 3: Record the answers and drop "provisional"** - `277a4e56` (docs)

**Plan metadata:** the commit holding this summary (docs: complete plan).

## Files Created/Modified

- `product-requirements/03-decision-register.md` - D16 settled, table row and section; prose at lines 30, 104, 417
- `product-requirements/README.md`, `01-product-brief.md`, `04-requirements.md`, `07-framework-handoffs.md` - the storage-is-open sentence now points at D16
- `.planning/PROJECT.md`, `.claude/CLAUDE.md` - Persistence constraint settled with D16; Out of Scope and Key Decisions lines reworded
- `.planning/phases/16-.../16-device-checks.md` - the phase's row file (look-d16-settled)
- `.planning/phases/16-.../16-row-check.mjs` - the row format check
- `.planning/phases/16-.../16-RECORD.md` - answers and Claude's recorded choices

## Decisions Made

Mark approved D16 as written. The data version protocol and central schema names are Claude's choices under 16-CONTEXT.md Claude's Discretion and are in 16-RECORD.md for plan 16-06.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Names for the orchestrator

- PRODUCT.md lines 13 and 119 (both still call D16 open) go to Impeccable `document` (Sid), now that Mark has approved. This plan did not edit PRODUCT.md.
- PROJECT.md line 29 (the clash rule still called open) goes to `/gsd-fast`; it is another decision's record.
- The dist build is unchanged by this plan (no `app/` file), so it stays as safe to deploy as main was.
- Plan 16-06 can read the data version and schema choices from 16-RECORD.md.

## Next Phase Readiness

Mark's approval gate (D-06) is met: later plans may write to the central store, create the remote D1 and deploy the data API. The Copy additions look gate on plan 16-15 is met.

## Self-Check: PASSED

- Files exist: 16-device-checks.md, 16-row-check.mjs, 16-RECORD.md, the register and the six other edited files.
- Commits `daeb7931` and `277a4e56` are on this branch.
- Task verifies pass: row check `ROWS PASS 1 rows`; no line in PROJECT.md or .claude/CLAUDE.md calls the store provisional apart from the exempted history lines; the register has five "Accepted as revised" lines, two "D16 — Settled" and no "D16 — Proposed"; `git diff 38c7c158 -- PRODUCT.md` is empty.

---
*Phase: 16-the-central-store-and-each-device-s-first-copy*
*Completed: 2026-12-13*
