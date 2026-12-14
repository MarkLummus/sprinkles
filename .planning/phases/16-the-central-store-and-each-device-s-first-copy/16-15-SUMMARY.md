---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 15
subsystem: testing
tags: [phase-check, deploy, access, d1, end-of-phase-uat, lan, playwright-webkit]
status: complete

requires:
  - phase: 16-14
    provides: the real database id and AUD in app/wrangler.jsonc, Mark's export-first answer
  - phase: 16-19
    provides: 16-copy-conform.mjs, the first-copy conformance the check runs
  - phase: 16-13
    provides: 16-first-copy-walk.mjs and its five modes, which this plan added --serve-lan to
  - phase: 16-12
    provides: the Tools button from 724 to 1099 and 16-tools-conform.mjs
  - phase: 16-11
    provides: 16-behind-conform.mjs and This device
provides:
  - "16-check.sh: the phase's one check, two scratch builds, every Phase 15 and Phase 16 step, ending PHASE16 PASS"
  - "16-inside-check.js: the scripted inside check of success criterion 4, one line out"
  - "16-first-copy-walk.mjs --serve-lan [--ahead]: the dev entry on the Mac's private LAN address at fixed port 8391"
  - "eight end-of-phase rows (6 to 13 in 16-device-checks.md), each walked in WebKit first"
  - "the first deploy of the data API, with every outside line passing, and check-api-inside passed by Mark (A3 held)"
  - "16-RECORD.md: Rows walked in WebKit, Automated, First deploy, Open at UAT"
affects: [16-20, phase-17]

requirements-completed: [SYNC-01, SIGN-02, STORE-04, POLICY-03, STORE-06]

plan_head_before: c202c0ec3f4b5adb45c63f2498167a6cdb70d9d0
plan_head_after: 2b3f67f27a61ea98f1a4f61f90468b2441e29dde
actuals:
  tokens: 13000   # chars/4 over the realized diff of the four plan commits (52108 chars, diff headers included); this SUMMARY is not counted
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns:
    - "one check script with two scratch builds (default for Phase 15's steps, switch-on for Phase 16's) and the scripts' own scratch folder moved under the run's folder"
    - "an inside check pasted into a signed-in console because no script outside the login can pass Access without a service token (D-11)"
    - "a LAN server that is the walk script itself in a mode, so the orchestrator keeps it up by process id and restarts it ahead at the same port"

key-files:
  created:
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-check.sh
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-inside-check.js
  modified:
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-device-checks.md
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-RECORD.md

key-decisions:
  - "The two vitest projects (app, worker) are two named steps in 16-check.sh, so neither can pass on the other's count"
  - "The Home Screen row leaves out This device: its page is reached only from the status item, which shows only while a device is behind, and the app has no address bar; the Safari tab row opens /this-device by address instead"
  - "Two deferred iPad items went into the portrait row inside its ten steps (Import's file picker, a tap on Tools with the Places list open); no row was added"
  - "The LAN address is the first private IPv4 on any non-internal interface (en1, 192.168/16 here; en0 had none), and --serve-lan exits 1 rather than serve elsewhere"

coverage:
  - id: D1
    description: "16-check.sh runs every Phase 15 and Phase 16 check on the build each needs and ends PHASE16 PASS (192 files, 6373 tests; boards, conformance, walks, row check, POLICY-03 sweep)"
    requirement: POLICY-03
    verification:
      - kind: integration
        ref: "sh 16-check.sh: PHASE16 PASS at dd147e9f, and again as the plan's verify at f6277250"
        status: pass
    human_judgment: false
  - id: D2
    description: "The first deploy of the data API: GATE, BUNDLE, MIGRATE (unattended) and DEPLOY PASS, and OUTSIDE PASS for /api/state and /api/copy from outside the login"
    requirement: SIGN-02
    verification:
      - kind: manual_procedural
        ref: "the deploy's lines in 16-RECORD.md First deploy, run by the orchestrator"
        status: pass
    human_judgment: false
  - id: D3
    description: "A request inside the login: no session refused, the Worker's 400 dataversion (A3), state total 39, 39 seed records"
    requirement: SIGN-02
    verification:
      - kind: manual_procedural
        ref: "check-api-inside: Mark's reply 'pass. INSIDE PASS 4 checks'; the script's lines walked in WebKit and Chrome on the dev entry"
        status: pass
    human_judgment: false
  - id: D4
    description: "Each device joining, updating and being behind on the iPad and the Mac, the Tab walk of the Tools list, and the Worker's CPU time and D1's rows written"
    requirement: SYNC-01
    verification: []
    human_judgment: true
    rationale: "Only the iPad, Safari, the Home Screen app, the Magic Keyboard and the Cloudflare dashboard can answer these; the rows are open on Mark's List"
  - id: D5
    description: "--serve-lan and --serve-lan --ahead serve the dev entry on the Mac's private LAN address at port 8391 and stop cleanly on SIGTERM"
    requirement: STORE-04
    verification:
      - kind: e2e
        ref: "rows walker 'lan' scenario in WebKit: check-first-copy-lan and check-update-needed-lan steps, 9 checks"
        status: pass
    human_judgment: false

duration: about 1h 20m of wall time, most of it waiting on the check and on the orchestrator and Mark
completed: 2026-12-14
---

# Phase 16 Plan 15: The phase's one check, the first deploy and the end-of-phase rows Summary

**16-check.sh ends PHASE16 PASS over two scratch builds, the data API is deployed with every outside line passing and Mark's scripted inside check passing (A3 held), and eight end-of-phase rows are on Mark's List, each walked in WebKit first.**

## Performance

- **Tasks:** 3 (Task 2 was the orchestrator's with Mark)
- **Started:** about 2026-12-14T01:00Z; Task 1 checkpoint returned about 01:45Z; Task 3 at 02:23Z
- **Files:** 2 created, 3 modified under the phase folder; nothing under app/ touched

## Accomplishments

- **16-check.sh.** Two scratch builds under `sprinkles-16` (a default build, and one made with SPRINKLES_CENTRAL=on). On the default build every Phase 15 step as 15-check.sh runs it (the walk, `--update`, `--pens` with exactly six "keeps typing across Update" lines, the offer and policy conformance with `--selftest`, and the boards over the six specs in WebKit and Chrome through `--engine`, six PASS coverage lines each, plus 15-row-check). On the switch-on build 16-copy-conform (with `--selftest`), 16-behind-conform, 16-tools-conform, 16-api-fake `--selftest` and every mode of 16-first-copy-walk. Then the row check, a step for the inside script (no cookie read, no line comment, equal to check-api-inside's script line, check-api-inside the first end-of-phase row, no "median"), and the POLICY-03 sweep. The suite runs as two named projects. It ends `PHASE16 PASS` (192 files, 6373 tests); it ran from a clean tree at dd147e9f and again as the plan's own verify at f6277250.
- **16-inside-check.js.** One line, a block comment first, four same-origin requests run whatever an earlier one returned, one printed line (`INSIDE PASS 4 checks`, or `INSIDE FAIL <check> <status> <word> | ... | passed <numbers or none>`). It never reads a cookie, token or email. Walked in WebKit and Chrome on the dev entry: `INSIDE FAIL 1 200 - | passed 2 3 4`, plus routed answers for the pass and the reason-word lines.
- **--serve-lan.** The dev entry on the Mac's first private IPv4 at port 8391 (`--ahead`: DEV_DATA_VERSION 2), a `LAN http://<address>:8391/` line, up until SIGINT or SIGTERM; with no private address, or the port already answering, a FAIL line and exit 1.
- **Eight end-of-phase rows** (rows 6 to 13 of 16-device-checks.md) quoting only the approved boards' words, each passing the row check, each with a line under "Rows walked in WebKit" naming the steps walked and the steps WebKit cannot reach.
- **The first deploy**, run by the orchestrator: every GATE, BUNDLE, MIGRATE (no prompt, A10), DEPLOY and OUTSIDE line passed. Mark ran the script from a signed-in Chrome tab and replied "pass. INSIDE PASS 4 checks": A3 holds, and a request with no session is refused on the hosted site. The central store reads `central_meta data_version` 1, one maker and 39 records.

## Task Commits

1. **Task 1: the check, the inside script, --serve-lan and the rows** - `01f8a905` (feat); `dd147e9f` (docs: portrait row steps 8 and 9); `f6277250` (docs: Rows walked in WebKit and Automated)
2. **Task 2: the deploy and the rows on Mark's List** - no commit by the executor: the orchestrator ran the deploy and every Mark's List write (see below)
3. **Task 3: First deploy and Open at UAT in 16-RECORD.md** - `2b3f67f2` (docs)

**Plan metadata:** this SUMMARY's commit follows.

## Who did what in Task 2

The orchestrator ran `npm --prefix app run deploy` from the main checkout, every `cf.mjs` command (the read-backs of the central store), the deploy's curl-style outside checks, and wrote every row to Mark's List (check-api-inside alone first, then the other five rows at 2026-12-14T02:21:49Z). The executor ran none of them and read no Keychain. The LAN server was started by the orchestrator from this worktree's copy of 16-first-copy-walk.mjs (the branch was not yet merged) with a scratch build made from main, at port 8391 on interface en1. check-update-needed-lan and the second logical read-back are still owed, by the orchestrator, after Mark's answers (see Deferred Human Verification).

## Deviations from Plan

**Total deviations:** 5 notes, no Rule 1 to 4 fixes. **Impact:** none on the result; rows were made true of the built app.

1. **[Note] This device left out of the Home Screen row.** The plan lists it among the offline pages; its page is reached only from the status item, which shows only while a device is behind, and the Home Screen app has no address bar. The Safari tab row opens `/this-device` by address instead (step 6), which also covers "This device on a device that is not behind". 16-first-copy-walk.mjs already walks `/this-device` offline in both engines.
2. **[Note] Rows widened inside their ten steps** for deferred iPad items: row 8 step 6, and row 10 steps 8 and 9 (Import's picker inside the tap; a tap on Tools while the Places list is open). No row was added.
3. **[Note] The suite is two steps** (`--project app`, `--project worker`), and the check puts os.tmpdir() under its own run folder, so the Phase 15 walk's scratch never collides with another run.
4. **[Note] A heading and a paragraph** (`## End-of-phase rows (plan 16-15, Task 1)`) sit above row 6 in 16-device-checks.md; the row check ignores them.
5. **[Rule 2 note] Row 6's Expect says Chrome may print red "Failed to load resource" lines** beside the script's answer, found in the walk.

## Auth Gates

None for the executor. The deploy needed the Keychain token, which only the orchestrator reads (D-11).

## Issues Encountered

None. PHASE16 PASS was reached on the first full run.

## Known Stubs

None.

## Threat Flags

None. The record and the rows hold no email, account id or token; the workers.dev address and the Access login host were left out of the deploy lines on purpose (this repo is public).

## Deferred Human Verification

Open end-of-phase rows on Mark's List (the phase is accepted only when these are answered):

- `check-first-copy-mac`
- `check-first-copy-ipad-landscape`
- `check-first-copy-ipad-home-screen`
- `check-first-copy-ipad-portrait`
- `check-first-copy-lan` (the LAN server on port 8391 stays up while it waits)
- `check-worker-cpu` (answers A5, and A1 through D1's Rows written, or records A1 unverified)
- `check-update-needed-lan`: not yet written; the orchestrator writes it after Mark answers check-first-copy-lan and the server is restarted `--serve-lan --ahead` at the same port

Also owed by the orchestrator, after check-first-copy-ipad-landscape is answered: the second logical read-back, `SELECT count(*) AS records FROM records` and `SELECT seq FROM makers` through `cf.mjs`, expected 39 and 39 (records read 39 with one maker before any device joined; seq not yet read). It shows no record was added; it is not A1.

Deferred iPad items that no planned row covers, which the orchestrator has put to Mark: the wordmark's place and the bar's height on the iPad; Magic Keyboard Tab order through the panel, the status item and Update; screen reader lines (VoiceOver in each first-copy state and for the Tools list).

## Self-Check: PASSED

- Files present: 16-check.sh, 16-inside-check.js, 16-first-copy-walk.mjs, 16-device-checks.md, 16-RECORD.md.
- Commits 01f8a905, dd147e9f, f6277250 and 2b3f67f2 are ancestors of HEAD.
- Task 3's verify: `## First deploy`, `MIGRATE PASS` and `## Open at UAT` present; `DEPLOY PASS` appears in 16-RECORD.md; no email, account id (no 32-character hex run), token or workers.dev subdomain in 16-RECORD.md; `ROWS PASS 13 rows`.
