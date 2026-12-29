---
phase: quick-261229-caf
plan: 01
subsystem: sync
tags: [sync, worker, high-risk]
requires: []
provides:
  - "A send the store fails no longer holds back the other changes"
  - "One log line for a 500, naming the route and the fault"
affects: [app/src/central/sync.js, app/src/store/repository.js, app/worker/api.js]
key-files:
  modified:
    - app/src/central/sync.js
    - app/src/store/repository.js
    - app/worker/api.js
    - app/worker/index.js
    - app/tests/chaos.js
    - .planning/state-machines/INVENTORY.md
decisions:
  - "A listed change's failure counts as the run's first failure when judging whether a send was taken after it"
  - "A run that stops early, or whose clear fails, still makes the closing pull"
status: complete
completed: 2026-12-29
commits: 3
plan_head_before: a88af9ed917df3b3801a96291a476c533ed5f862
plan_head_after: ceaeccf474aae22698c80fb5fcea27b997bcf031
actuals:
  tokens: 27900
  tasks: 3
  commits: 3
---

# Quick 261229-caf: One failing send no longer holds back the others

A send the store fails is left and the rest go on. The change at fault is found by sending what is left in its smallest parts, then listed under To look at while it still waits. A 500 from the Worker leaves one log line.

## What was built

- `sync.js`: `sendAll` works in passes, as the plan's six steps say. `tried` takes a one-try option; `partsOf` and `madeFromKeys` are the two small pure functions; `refuseHere` serves both the too-big refusal and the listing.
- `repository.js`: the note reason `failed` (sent again, counted, holds no Import); `markSent` takes `failed`; a flagged mark no longer decides the body; `applySent` keeps the mark for `failed`.
- `api.js`: `console.error('api failed', route or 'other', name or 'unknown')`. The headers of `api.js` and `index.js` corrected.
- Tests in the engine, repository, ladder, Import, `DeviceState` timer and workerd files. No existing test was altered, except the Worker's "logs nothing" group, as the plan says.
- Inventory: dated notes on Part J entries 1, 2, 8 and 11.
- Comments the change made untrue are corrected in `sync.js` and `repository.js`.

No change to `DB_VERSION`, the data version, any record's shape, `app/src/domain/`, `client.js`, `DeviceState.jsx`, `useKeptDraft.js`, the pens, `db.js` or any words on screen.

## Commits

- `029b06b4` fix: a send the store fails no longer holds back the other changes
- `49cfeea3` test: the cases that could lose, repeat or wrongly list a change
- `ceaeccf4` fix: a 500 from the Worker leaves one line naming the route and the fault

## Proof

On `ceaeccf4`, saved in `261229-caf-proof.txt`: `npm --prefix app test` 234 files, 8747 tests passed, exit 0; `npm --prefix app run lint` exit 0.

Seen failing first: the engine and repository cases of task 1 (the run ended `failed`, the other change never sent, a corrected record repeated as first sent) and the Worker's log cases (nothing logged). Task 2's cases were written against built code, so seven rules were broken one at a time and each turned at least one test red: the kept sent mark, the present body after a failure, the flag at the failed send, the repeat before listing, the wait for what a change is made from, and the first two departures below.

## Departures from the planner's trial diff

The plan makes the trial a guide. In three places its text and the trial differ, and the text was followed.

1. **A listed change's failure counts as "the first failure of the run"** (context step 5). The trial counted only unlisted failures, so a new bad change behind a listed one, in a later send than every good one, was never listed. A test holds this. The cost: while a listed change exists, one send taken after it turns off the stop at ten failures, so an outage that begins mid-run costs one send for each change still waiting, once. That is the plan's known limit, reached more easily.
2. **The stop at more than ten failures returns instead of throwing**, so the run still makes the closing pull and `applyHeld` ("A run that must end failed still makes the closing pull and applyHeld first"). A test holds this.
3. **A failed clear is caught for the same reason.** The run ends `failed` as before and the pull still runs.

## Seen in passing

- A further pass follows any pass that took something, so a listed change can be posted twice in one run (once first, once more at the end). This is the plan's step 5.
- `app/worker/index.js` says the Worker "reads no body", which was already untrue under `/api` before this task. Left as it is.
- `app/src/central/client.js` says the engine "tries three times a run", now once for a send after a failure. The plan forbids changing that file.

## Known gaps

The plan's known limits stand, with no code for them: ten or more bad changes at once with nothing taken before them list nothing; the repeat cannot see an outage of writes only; "Everything else went" is not quite true when changes wait behind the listed one; no result line after Send now when only a listed change waits; two rare cases keep one extra copy of the maker's own earlier words.

## Not verified

- No browser and no device. Nothing new is drawn.
- Nothing pushed or deployed. The log line is proved in workerd only, not read from Cloudflare's log, and no real D1 fault has been seen.
- An older window beside the new one: the planner ran this on its trial; not rerun here.
- The planner's measurements (60 generated devices, at most 24 sends in a run) were made on the trial diff and not repeated on this code.
- Check after the build (2026-12-29): passed; three tests added to `sync.test.js`, each seen red against the break it guards. Still unproven: two live windows with real locks, a browser or device.

## Known Stubs

None.

## Self-Check: PASSED

The three commits are ancestors of HEAD, and `261229-caf-proof.txt` names `ceaeccf4` before and after the runs. `STATE.md` and `ROADMAP.md` were left to the orchestrator.
