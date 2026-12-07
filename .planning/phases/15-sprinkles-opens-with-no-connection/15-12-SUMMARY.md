---
phase: 15-sprinkles-opens-with-no-connection
plan: 12
subsystem: testing
tags: [playwright, webkit, service-worker, kept-draft, update-offer, deploy-spike, workbox]

requires:
  - phase: 15-sprinkles-opens-with-no-connection
    provides: "15-04 the spike deploy (deploy-spike.mjs, SPIKE_SITE); 15-05 the worker on real Access; 15-07 Update, the walk's helpers (makeBuildB, openControlled, nudge, waitForUpdate, startServer) and takeNewBuild; 15-13 flushAllKeptDrafts"
provides:
  - "15-offline-walk.mjs --pens: six pens across Update in a real WebKit reload, a refused-then-retried drafts write, a genuine rebuild"
  - "markNextBuild(distDir, stamp) and spikeDeps(argv, { spawnSync, now, log }) in app/scripts/deploy-spike.mjs"
  - "node app/scripts/deploy-spike.mjs --next-build: a second spike deploy of one commit as a new build"
affects: [15-10, 15-11]

tech-stack:
  added: []
  patterns:
    - "The walk's per-pen timing is written by an init script into sessionStorage (capture-phase input and click), so the gap from the last keystroke to Update is read from the page that came back after the reload"
    - "One server swap serves six contexts: every pen is set up on build A in its own context, the server swaps once, each context finds build B"
    - "A mutation check on the walk: the built Update with its flush removed fails all six pens"

key-files:
  created: []
  modified:
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs
    - app/scripts/deploy-spike.mjs
    - app/scripts/deploy-spike.test.mjs

key-decisions:
  - "spikeDeps acts only on the argument list ['--next-build']; every other list, including --next-build beside --placeholder, goes to runDeploy whole and ends in GATE FAIL args"
  - "A build that cannot be marked reports as a failed build step (BUILD FAIL next-build: ...) instead of deploying an unmarked build"
  - "The new revision is the first 32 hex characters of the stamp's sha256; the readable stamp goes only in the meta tag"

requirements-completed: [OFFL-02]

actuals:
  tokens: 9100
  tasks: 2
  commits: 3
plan_head_before: 83c65dd93c3ce1fcfba95e753de2731569932a40
plan_head_after: 5a94a82bb8752264596366069721ac3c8028fbfd
commits: 3

coverage:
  - id: D1
    description: "For every draft kind (plan, record, amend opened by Correct, amend opened by Home's Record tasting, create, edit), on a production build under wrangler dev in Playwright WebKit at 1366, a pen holding a line and one more word typed inside the debounce comes back after a real reload into build B with the line and the word, 'Draft kept. Cancel discards it.' shown, no Update, and the kept draft carrying the kind (and amendOpener)"
    requirement: OFFL-02
    verification:
      - kind: e2e
        ref: "15-offline-walk.mjs --pens: PASS pen plan, record, amend correct, amend record-a-tasting, create, edit, each 'keeps typing across Update', each with a TIME line"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit is not the iPad or the Mac's Safari, and the walk runs against wrangler dev with no Access in front; the device run is plan 15-10's spike rows"
  - id: D2
    description: "A press 250 ms or more after the last keystroke fails its entry"
    requirement: OFFL-02
    verification:
      - kind: e2e
        ref: "15-offline-walk.mjs --pens: the entry fails when the measured gap is 250 or more (the six measured gaps were 2 to 5 ms)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A genuine rebuild: the record pen keeps its typing across Update into a build with a changed entry script, the page loads the new script, and the old entry script is gone from every cache the worker holds"
    requirement: OFFL-02
    verification:
      - kind: e2e
        ref: "15-offline-walk.mjs --pens=rebuilt: PASS pen record keeps typing across a rebuilt Update; PASS rebuilt build removes the old entry script"
        status: pass
    human_judgment: false
  - id: D4
    description: "A refused drafts write leaves the page unreloaded with the typing in place and Update at rest and still offered; with writes restored a second press reloads into build B with the typing kept"
    requirement: OFFL-02
    verification:
      - kind: e2e
        ref: "15-offline-walk.mjs --pens=refused: PASS pen record refused write keeps the page; PASS pen record refused write keeps the page and retries"
        status: pass
      - kind: unit
        ref: "app/src/ui/useKeptDraft.flush.test.jsx (plan 15-13: refusal, retry, in-flight, drain cases with deferred promises)"
        status: pass
    human_judgment: false
  - id: D5
    description: "node app/scripts/deploy-spike.mjs --next-build deploys the gated commit as a new build (a sprinkles-spike-build stamp in index.html, a new 32-hex revision for index.html's precache entry, nothing else changed); every production gate still runs; the production deploy refuses the flag; spikeDeps strips it only when it is the sole argument"
    requirement: OFFL-02
    verification:
      - kind: unit
        ref: "app/scripts/deploy-spike.test.mjs#markNextBuild, #spikeDeps, #the production deploy refuses --next-build"
        status: pass
      - kind: integration
        ref: "markNextBuild on a real scratch build ($TMPDIR/sprinkles-15/dist-12n): revision 0582d476... -> 57e90fec..., one stamp in index.html, scanDist reports no problems"
        status: pass
    human_judgment: false

duration: 45min
completed: 2026-12-06
status: complete
---

# Phase 15 Plan 12: Every pen across Update Summary

**Every draft kind comes back after Update through a real WebKit reload of a production build, with no gap found to close, and the spike deploy can now make a second, newer build of one commit with `--next-build`.**

**Main is safe to deploy to sprinkl.es after this plan (D-05), by the rule the plan sets.** Its conditions hold: this plan's walk passed all six pens plus the refused-write and rebuild passes; plan 15-05's SUMMARY says the worker passed on real Access ("safe to deploy, with reservations": iPhone not observed because phone work is deferred; the login's return to a non-app address never exercised on real Access); plan 15-07 says its update walk and conformance passed (`WALK PASS 20 checks`, `CONFORM PASS 124 elements`). Everything here is device-unverified: Playwright WebKit is not the iPad, and the walk runs against `wrangler dev` with no Access in front. Wave 6 also holds plan 15-09; its own SUMMARY says whether its part is safe. The first deploy with Update offers only builds deployed after it.

## Accomplishments

- **`--pens` in `15-offline-walk.mjs`** (WebKit, 1366 by 1024). Six pens, each in its own context on build A, reached through the app's own controls and typed in, given 600 ms to be written, then build B is served once for all of them. Per pen: `nudge`, wait for Update, one more word typed, one mouse click on Update (its box measured beforehand). An init script records the last `input` and the `click` on Update in `sessionStorage`; the gap prints as a `TIME` line and 250 ms or more fails the entry. After the reload: the field holds the line and ends with the word, "Draft kept. Cancel discards it." is shown, no Update is in the bar, and the drafts store (read with `indexedDB` in `page.evaluate`) holds a record of the entry's `kind`, with the word, and for the two amend entries the entry's `amendOpener`.
- **How the pens are reached** (all read from the built page, not assumed): `plan`, `record` and `amend correct` on the seeded Pineapple version (Next version, Record another, Correct); `amend record-a-tasting` from Home's Record tasting link on the first awaiting-tasting recipe (Mexican Chocolate), which carries the opener through route state; `create` by Notebook, New recipe, a name, Start; `edit` by creating a recipe with one Heavy cream ingredient at 500 g, saving it and pressing Edit (no seeded version offers Edit).
- **Refused write**: in the page, `IDBObjectStore.prototype.put` is made to throw for the drafts store, the word is typed and Update pressed. The walk requires no reload, the field still holding line and word, Update at rest (no `aria-busy`) and offered, and the store still without the word (so the refusal is shown to have happened). With `put` restored a second press reloads into build B with the typing kept.
- **Genuine rebuild**: `app/` is copied without `node_modules` to the scratch folder, one line is appended to the copy's `src/main.jsx`, and the copy is built to `dist-12g`. The walk takes the record pen across Update into it and requires the new hashed entry script in the page and the old one absent from every cache the worker holds. The checkout's `app/` is never edited.
- **`--next-build` in `deploy-spike.mjs`**: `markNextBuild(distDir, stamp)` (a `sprinkles-spike-build` meta tag before `</head>`, a new revision for the index.html entry in sw.js; validates everything before writing) and `spikeDeps(argv, { spawnSync, now, log })`. The main guard is `runDeploy({ site, config, ...spikeDeps(process.argv.slice(2)) })`. The mark runs inside the build spawn, after a build that exited 0, so DIST, DIGEST and RECHECK cover the marked files. `deploy.mjs` and `deploy-checks.mjs` are untouched.
- `node app/scripts/deploy-spike.mjs --next-build` is ready for plan 15-10's rows (it needs Mark's Keychain item and a clean, pushed main like the plain spike deploy; I ran no deploy).

## Walk output (the final run, `--pens`)

```
TIME pen plan 3 ms from the last keystroke to Update
PASS pen plan keeps typing across Update
TIME pen record 5 ms from the last keystroke to Update
PASS pen record keeps typing across Update
TIME pen amend correct 4 ms from the last keystroke to Update
PASS pen amend correct keeps typing across Update
TIME pen amend record-a-tasting 4 ms from the last keystroke to Update
PASS pen amend record-a-tasting keeps typing across Update
TIME pen create 2 ms from the last keystroke to Update
PASS pen create keeps typing across Update
TIME pen edit 5 ms from the last keystroke to Update
PASS pen edit keeps typing across Update
PASS pen record refused write keeps the page
PASS pen record refused write keeps the page and retries
PASS pen record keeps typing across a rebuilt Update
PASS rebuilt build removes the old entry script
WALK PASS 10 checks
```

Every press landed 2 to 5 ms after the last keystroke, far inside the 250 ms debounce, so the word reached the store only through the flush.

## Mutation check

A copy of `app/` with `flush: flushAllKeptDrafts` in `useNewBuild.js` replaced by `flush: async () => true` was built as build A and walked (`--pens=pens`): all six pens failed ("the field ended 'walk pen line', not with the line and the word" and "no <kind> draft in the store held the word"), `WALK FAIL 12 lines`. This is the loss RESEARCH Q3 measured without the flush, shown here for every kind, so the passes above are not vacuous.

## Gaps closed

None. All six pens came back on the first run, so no pen's restore path needed a fix and no regression test was added.

## Plan 15-13's tests for the flush cases

All in `app/src/ui/useKeptDraft.flush.test.jsx` (22 cases, deferred promises) plus `app/src/ui/CreationPage.flush.test.jsx`:
- **in flight**: "the write already out" cases (resolves true, false or rejected; no writer), and chained writes (each write starts after the one before settled)
- **refused**: a write answered `false` or rejected, so the flush answers false
- **retried**: retry after refusal and after failure with no new typing, never backwards, and a refused record not put back over a draft that went clean
- **drained**: drain in a second round and the five-round limit (false after five moving rounds)
- also ended writers (a save, a final discard) and two writers; `CreationPage.flush.test.jsx` for the creation save held by hand.

This plan's own real-browser evidence for the same cases is the debounce case per pen, one refused-then-retried write and one genuine rebuild.

## Task Commits

1. **Task 1 (tracer): every pen, typing, Update inside the debounce, a real reload into build B, the pen back with its typing** - `ff1306ac` (test)
2. **Task 2, RED: failing tests for `--next-build`** - `7f173fa0` (test)
3. **Task 2, GREEN: `markNextBuild`, `spikeDeps` and the main guard** - `5a94a82b` (feat)

**Plan metadata:** the commit that adds this SUMMARY (docs).

Tracer feedback gate: auto mode was not active and Task 1's verify is automated only; the verify was re-run end to end (scratch build, `--pens`, the grep checks) before Task 2, and the walk passed first time.

## TDD Gate Compliance

Task 2 (tdd) has its RED commit `7f173fa0` (`test(15-12)`: 12 target tests fail with `TypeError: markNextBuild/spikeDeps is not a function`, 14 existing and production-refusal tests pass) and its GREEN commit `5a94a82b` (`feat(15-12)`). Semantic assessment of RED: the target tests failed because the two exports did not exist, which is the planned reason; the production-refusal tests passing at RED is correct, since `deploy.mjs` is untouched. The plan is `type: execute` and `workflow.tdd_mode` is off, so no RED evidence record or classifier run was made. No REFACTOR commit.

## Verification Results

- `cd app && npx vitest run`: 167 files, 5707 tests, all passing.
- `scripts/deploy-spike.test.mjs` and `scripts/deploy.test.mjs`: 117 tests pass.
- Build to scratch outDirs (`$TMPDIR/sprinkles-15/dist-12`, `dist-12n`, `dist-12g`), never `app/dist`.
- `--pens`: `WALK PASS 10 checks`; six `PASS pen .* keeps typing across Update` lines, six `TIME pen` lines, the refused-write and rebuild lines.
- `markNextBuild` on a real build: revision `0582d47650bd6f2124b97e637499a8d8` to `57e90fec16be2a44733cbb43c6a3094f` (32 lowercase hex), one `sprinkles-spike-build` in index.html, and `scanDist` (the deploy's own dist check) reports no problems on the marked build.
- Acceptance greps: `export function markNextBuild` 1; `spikeDeps(process.argv.slice(2))` 1; non-comment `next-build` in `deploy.mjs` 0; no commit of this plan touches `deploy.mjs` or `deploy-checks.mjs`; `keeps typing across Update`, `record-a-tasting`, `Record tasting`, `New recipe` all present in the walk; `app/src/main.jsx` unchanged; no wrangler or workerd process remains.

## Deviations from Plan

**1. [Rule 2 - Missing critical] A build that cannot be marked reports a failed build step**
- **Found during:** Task 2
- **Issue:** The plan says `spikeDeps` marks a build that exited 0 but not what happens when the mark itself cannot be made (sw.js without exactly one index.html entry, no `</head>`, no `--outDir`). An exception from inside the spawn would crash `runDeploy` mid-run.
- **Fix:** the spawn catches it, logs `BUILD FAIL next-build: <reason>` and returns status 1, so runDeploy ends in its own `BUILD FAIL the build did not finish` and nothing is deployed. Covered by a test.
- **Files modified:** app/scripts/deploy-spike.mjs, app/scripts/deploy-spike.test.mjs
- **Commit:** 7f173fa0, 5a94a82b

**2. [Rule 2 - Missing critical] The stamp is validated before it goes into the meta tag**
- **Found during:** Task 2
- **Issue:** The stamp is written into an HTML attribute; a hand-passed stamp from a caller could break out of it.
- **Fix:** `markNextBuild` refuses a stamp outside letters, digits and `: . _ + -` before writing anything (the default ISO stamp passes). Covered by a test.
- **Files modified:** app/scripts/deploy-spike.mjs, app/scripts/deploy-spike.test.mjs
- **Commit:** 7f173fa0, 5a94a82b

**3. [Rule 3 - Walk usability] `--pens=<pass>` runs one pass**
- **Found during:** Task 1
- **Issue:** Iterating on one of the three passes needed all three each time.
- **Fix:** `--pens` runs all three; `--pens=pens`, `--pens=refused` or `--pens=rebuilt` runs one. The plan's verify uses plain `--pens`.
- **Files modified:** 15-offline-walk.mjs
- **Commit:** ff1306ac

**Total deviations:** 3 (2 hardening, 1 walk option). **Impact on plan:** none on scope. No file outside the plan's list was touched.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-15-31 is mitigated as planned (six pens, measured presses, refused-write and rebuild passes, mutation-checked); T-15-32 and T-15-50 are mitigated by `spikeDeps` and shown by tests (`deploy.mjs` unchanged and still refusing the flag; any list but the lone flag reaching the args gate). T-15-SC: no install in this plan.

## Notes for the next plans

- Plan 15-10's rows can run a pen across Update on the spike host with `node app/scripts/deploy-spike.mjs --next-build`: deploy once, put ink in a pen on the device, deploy again with `--next-build`, press Update. The device run is the only evidence for the iPad's own WebKit; the results here are WebKit under Playwright.
- Plan 15-11 deletes `deploy-spike.mjs` and with it `markNextBuild`, `spikeDeps` and their tests in `deploy-spike.test.mjs`; the `--pens` mode of the walk stays valid on its own.
- A fresh scratch folder is shared by walks and conformance runs (`$TMPDIR/sprinkles-15`); this plan used the labels `pens-pa/pb`, `refused-pa/pb`, `rebuilt-pa/pb`, `app-12g`, `dist-12`, `dist-12g`, `dist-12n`, `dist-12m`, `app-12m`.

## Self-Check: PASSED

- Files exist: `.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs`, `app/scripts/deploy-spike.mjs`, `app/scripts/deploy-spike.test.mjs`.
- Commits `ff1306ac`, `7f173fa0` and `5a94a82b` are on the branch (`git merge-base --is-ancestor` checked below).
- Full suite and the `--pens` walk passed on the final tree.
