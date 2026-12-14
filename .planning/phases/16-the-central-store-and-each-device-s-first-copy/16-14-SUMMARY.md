---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 14
subsystem: infra
tags: [cloudflare-d1, access-aud, provisioning, export-first, wrangler-config]
status: complete

requires:
  - phase: 16-13
    provides: the first-copy walk and the update pattern, so the build is ready to be deployed once the config names a real store
  - phase: 16-05
    provides: cf.mjs (the only door to the account) and the deploy's config gate (deployConfigProblems)
  - phase: 16-01
    provides: 16-RECORD.md with Mark's D16 approval, and the row file and its row check
  - phase: 16-20
    provides: the device-checks and record conventions this plan's rows follow
provides:
  - "the remote D1 database sprinkles, created with Mark's no-hint choice (Cloudflare placed it in ENAM)"
  - "app/wrangler.jsonc and the hosting pin hold the real database id and the AUD tag, so the deploy's config gate passes"
  - "16-RECORD.md: the Provisioning section (probe, list before the create, the create, the cross-check) and Export first"
  - "four rows in 16-device-checks.md (todo-access-aud, check-export-before-copy, decide-d1-location, todo-token-d1), all answered by Mark"
affects: [16-15]

requirements-completed: [SIGN-02, STORE-06, POLICY-03]

plan_head_before: ff4b7892844900b88841326a1b7215b3c562d4ed
plan_head_after: cd7603a25741236d7f9128d14c97c92771132d0f
actuals:
  tokens: 2200   # chars/4 over the realized diff of the three task commits (8915 chars); this SUMMARY is not counted
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "the executor writes the rows and the record; the orchestrator runs every cf.mjs command and the curl cross-check and reports only the verdict"
    - "the create is recorded as 'created by plan 16-14' before the database id goes to the config, so an interrupted run can adopt exactly its own database"

key-files:
  created: []
  modified:
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-RECORD.md
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-device-checks.md
    - app/wrangler.jsonc
    - app/tests/hosting-repo.test.js

key-decisions:
  - "Where the central copy is kept: no hint, Mark's answer on decide-d1-location; Cloudflare placed it in ENAM"
  - "The probe's failure (authentication refused on the first list) was read as the token lacking D1 access (A2); Mark added D1 Edit to the existing deploy token, no new token and no Keychain change (D-11)"
  - "Migrations are not applied here: the deploy's MIGRATE step in plan 16-15 applies them, so the first remote write is part of an announced deploy"

coverage:
  - id: D1
    description: "The remote D1 database sprinkles exists and app/wrangler.jsonc and the hosting pin name it with Mark's AUD tag, so the deploy's config gate passes"
    requirement: STORE-06
    verification:
      - kind: unit
        ref: "app/tests/hosting-repo.test.js and app/scripts/deploy-checks.test.mjs: 198 tests pass; the inline provisioned-config check printed PASS provisioned config"
        status: pass
    human_judgment: false
  - id: D2
    description: "The AUD tag equals the application's tag as the Access login redirect carries it (review K67)"
    requirement: SIGN-02
    verification: []
    human_judgment: true
    rationale: "The cross-check ran outside this executor (the orchestrator reported 'AUD matched'); that the Worker accepts the tag is proven by plan 16-15's check-api-inside, not here"
  - id: D3
    description: "Mark exported the copy he named before any deploy that can replace a device's copy, and the answer is in 16-RECORD.md Export first"
    requirement: POLICY-03
    verification: []
    human_judgment: true
    rationale: "Only Mark can say every copy of his recipes was exported; the record holds his words"

duration: 31min
completed: 2026-12-14
---

# Phase 16 Plan 14: Provision the central store Summary

**The remote D1 database sprinkles exists (no hint, placed in ENAM), its id and Mark's AUD tag are in app/wrangler.jsonc and the hosting pin, the login's tag was cross-checked as matched, and Mark exported his copy first.**

## Performance

- **Duration:** about 31 min of wall time, most of it waiting on Mark and the orchestrator
- **Started:** 2026-12-14T00:30:09Z
- **Completed:** 2026-12-14T01:00Z
- **Tasks:** 3 of 3 (Task 2 was Mark's checkpoint)
- **Files modified:** 4

## Accomplishments

- Wrote the Provisioning section of 16-RECORD.md: the probe (exit 1, authentication refused, whether a database named sprinkles existed not known), the list before the create (exit 0, no database of that name, the create needed the token change), the create (`created by plan 16-14`, 2026-12-14 UTC), the location choice, and the AUD cross-check (AUD matched).
- Wrote Export first in 16-RECORD.md before the create: exported, Safari on the Mac, no place named as one Mark could not export.
- Added the four rows to 16-device-checks.md in that file's format; each passes 16-row-check.mjs (`ROWS PASS 5 rows`).
- Replaced the zero placeholders with the real database id and the AUD tag in app/wrangler.jsonc and in EXPECTED_CONFIG; the deploy's config gate now passes. The full suite is green (192 files, 6373 tests).

## Task Commits

1. **Task 1: Probe the token, and write the rows Mark must answer** - `33cc6e47` (docs)
2. **Task 2: Mark gives the AUD tag, chooses where the database is kept, and exports every copy** - a checkpoint; the answers are in the record. Between Tasks 1 and 3, `d088588a` (docs) wrote Export first and "Before the create" to the record and made the export row match the row on Mark's List.
3. **Task 3: Create the remote D1 database and record the real values** - `cd7603a2` (feat)

**Plan metadata:** this SUMMARY's own commit follows (`docs(16-14)`).

## Files Created/Modified

- `.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-RECORD.md` - Provisioning and Export first sections
- `.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-device-checks.md` - rows 2 to 5
- `app/wrangler.jsonc` - the real `database_id` and `ACCESS_AUD`
- `app/tests/hosting-repo.test.js` - EXPECTED_CONFIG set to the same two values

## Decisions Made

- No location hint (Mark's choice, the recommended option): Cloudflare chose ENAM.
- The token needed D1 Edit (A2 held): Mark added it to the existing deploy token; there is no new token.
- Migrations wait for plan 16-15's deploy.

## Deviations from Plan

**Total deviations:** 3 process deviations, no code deviations. **Impact:** none on the result; each is a hand-off the plan's hard limits required or a row-wording correction made before Mark answered.

1. **[Process] The orchestrator, not the executor, ran every cf.mjs command and the curl cross-check.** Executors may not read the Keychain or send anything to the account, so the orchestrator ran the probe (`d1 list`), the second list, the create and the cross-check, and reported the exit statuses, the database id and the verdict. The record says so in each place. The executor ran none of them.
2. **[Process] The export row's wording was first rewritten for the Tools button, on the orchestrator's mistaken note, then restored.** My first row (`33cc6e47`) said Export stands in the bar from 1100 wide and inside Tools from 724 to 1099, from the code on main. Mark exports from sprinkl.es as it is live today (the build from before this phase, commit 20e6f959), where Export is in the bar from 724 wide. `d088588a` restored the plan's wording plus one set-up sentence ("the Tools button is not live yet"), and the file's row matches the row on Mark's List word for word. This was before Mark answered.
3. **[Process] Mark marked the export row done without naming places.** He gave the place (Safari on the Mac) and, asked whether any place that holds recipes did not show Export or was left unexported, answered "none", in a direct reply to the orchestrator. Export first records that.

Two smaller notes, not deviations:

- The comment above `d1_databases` in `app/tests/hosting-repo.test.js` still says "Plan 16-06 writes placeholders ... Plan 16-14 records the real values; until then the deploy gate refuses the placeholders". The dispatch said change nothing else in that file, so I left it; it is now stale and any later edit of that file can reword it.
- The plan wrote the file names as `Shell.jsx:430` and `shell.css:1157`; on main today they are `Shell.jsx:506` and `Shell.jsx:306`, but the row cites the live build's lines (see deviation 2).

## Issues Encountered

None. The first list was refused with an authentication error; that was the plan's A2 and its row `todo-token-d1` was the planned answer.

## Authentication Gates

The probe's refusal (authentication error, code 10000) was the planned A2 gate: the deploy token lacked D1. Mark added D1 Edit to the existing token; the list then returned exit status 0.

## Known Stubs

None.

## Threat Flags

None. The record and the rows hold no token, account id or email; the AUD tag and database id are not secrets and no account id sits beside them.

## Deferred Human Verification

- **Export of every copy.** Mark named Safari on the Mac and said no other place was left unexported. Only he can confirm no other place (the iPad's Safari, the iPad's Home Screen app, an iPhone) holds recipes he has not exported. The export row's iPhone step was read from code and never run on an iPhone.
- **Nothing new saved after the export.** The row asks Mark to save nothing new before the deploy, or to export again; plan 16-15 asks again before it deploys.
- **The AUD tag in the Worker.** "AUD matched" is the login redirect's `kid`; that the Worker accepts a request with this tag is proven by plan 16-15's `check-api-inside`, not here.
- **Row closure.** `todo-access-aud` and `todo-token-d1` stay open on Mark's List until plan 16-15's deploy lands (Done on a todo means built); the orchestrator closes them.

## Self-Check: PASSED

- Files present: 16-RECORD.md, 16-device-checks.md, app/wrangler.jsonc, app/tests/hosting-repo.test.js.
- Commits `33cc6e47`, `d088588a` and `cd7603a2` are ancestors of HEAD.
- Acceptance: no placeholder database id in app/wrangler.jsonc (count 0); `## Export first` count 1; `created by plan 16-14` count 1; `^Before the create` count 1; the Provisioning section names no-hint and "AUD matched"; 16-RECORD.md holds no 32-hex run and no email; `ROWS PASS 5 rows`; `npx vitest run` in app passes (192 files, 6373 tests).
