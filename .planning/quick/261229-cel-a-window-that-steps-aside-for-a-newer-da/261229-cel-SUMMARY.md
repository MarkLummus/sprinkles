---
phase: quick-261229-cel
plan: 01
quick_id: 261229-cel
status: complete
completed: 2026-12-29
requirements-completed: [bug-save-during-database-upgrade-keeps-draft, bug-other-tab-upgrade-discards-form-text]
key-files:
  created:
    - .planning/quick/261229-cel-a-window-that-steps-aside-for-a-newer-da/261229-cel-probe.mjs
    - .planning/quick/261229-cel-a-window-that-steps-aside-for-a-newer-da/261229-cel-bfcache.mjs
    - .planning/quick/261229-cel-a-window-that-steps-aside-for-a-newer-da/261229-cel-bfcache.swift
    - .planning/quick/261229-cel-a-window-that-steps-aside-for-a-newer-da/261229-cel-proof.txt
  modified:
    - app/src/store/repository.js
    - app/src/store/db.js
    - app/src/main.jsx
    - app/src/ui/useKeptDraft.js
    - app/src/ui/useBatchRecording.js
    - app/src/ui/useVersionPen.js
    - app/src/ui/RecipePage.jsx
    - app/src/ui/CreationPage.jsx
    - app/src/ui/shellUpdate.js
    - .planning/state-machines/INVENTORY.md
decisions:
  - A Save removes only the draft its own form left in the store, inside its own transaction
  - A window with typed text that no draft keeps waits, with no time limit, before it steps aside
actuals:
  tokens: 42600
  tasks: 3
  commits: 9
plan_head_before: 250940356dbe4af0e3c6bf3434022fe88b73088e
plan_head_after: 9d563c9e1da31f1a251c77c07db2e8bef5abaf3d
---

# Quick 261229-cel: a window that steps aside for a newer database

A Save now writes its record and removes that form's draft in one transaction, and a window holding a typed
Rename or New recipe name keeps its connection until the maker saves, cancels or clears it. `DB_VERSION` stays 12,
there are no new words on screen and no record changes shape. Not pushed, not deployed.

## What was built

- **The Save ends its draft.** `endOwnDraft` in `repository.js`, used by `saveBatch`, `createVersion`,
  `saveVersion` and `saveFirstVersionOver`. It deletes only a stored draft equal leaf by leaf to the one given.
  The pens call the writer's new `endWith`, which takes the draft record at the press and writes it before the
  Save. Only that write waits for the lock list, so words typed after the press are never in the draft removed.
  The page's registered flush now answers only once a Save under way has ended.
- **The step aside waits.** `updateFreed()` in `shellUpdate.js`; `blocking` in `db.js` loops over the flush and
  the hold, and closes the connection on `pagehide`. The recipe page holds while it reads for a typed Rename that
  has come along from another address.

## Commits

| Commit | What |
| --- | --- |
| `bd7fb3e8` | Task 1 tests |
| `53ff8788` | Task 1: a Save ends its draft in the same write |
| `fddf6512` | Task 2 tests |
| `42371a26` | Task 2: a window with typed text waits |
| `e919b117` | Task 3: the two probe scripts and the inventory |
| `aaac0042` | First summary and proof |
| `b8d90eea` | After the check: tests for the hung window, the typed words and the two mutations |
| `391e2cd3` | After the check: a window that hung writes over nobody at its Save |
| `9d563c9e` | After the check: the hung window in two real windows, Save timing, the inventory |

## The fault the check found, and its fix

A Correct open in window A, which hangs; window B takes the place and types a next version; A wakes with a key and
Save already queued. `e919b117` wrote A's words before A heard that the place was gone, so A's draft replaced B's.
The live build keeps B's.

The fix first proposed (ask the lock list, then write) cured that and was not taken: the write then held words typed
while the list was out, and the Save removed them. With the form put away and the Save landing, no draft was left.
So the record is taken at the press and only its write waits.

| Test | Seen red |
| --- | --- |
| A window that hung wakes to a key and a Save (page) | on `e919b117` |
| Words typed while the lock list is out, form then put away (page) | with the first proposed fix; passes on `e919b117` |
| The hung window in two real windows (probe) | on `e919b117`, WebKit and Chrome |
| `main.jsx` hands `updateFreed` to the step aside (`app/tests/step-aside-wiring.test.js`) | with that argument removed |
| The Edit page's Save waits for its draft write (page) | with that `await` removed |

The wiring test loads `main.jsx` through a Vite server of its own with stand-ins, because Vitest cannot resolve
`virtual:pwa-register`. It reads no source text and changes no config.

## Red runs

- **Task 1:** 18 failed, 307 passed. The stored draft stayed after a Save (the store, the four pens with the later
  delete failing, the form put away while Save as new version was out); `endWith` did not exist; the flush answered
  before the Save had ended; `saveFirstVersionOver` removed another window's changed draft. Every guard passed.
- **Task 2:** 11 failed, 257 passed. The connection closed with a form holding; the second hook was never asked;
  `updateFreed` did not exist; the page held nothing while it read. The failed-read guard passed.

## Proof, on `9d563c9e` (full output in `261229-cel-proof.txt`)

| Run | Result |
| --- | --- |
| Full suite | 235 files, 8806 tests passed |
| Lint | exit 0 |
| Build, to a scratch folder | exit 0 |
| Two-window probe, WebKit and Chrome | PROBE PASS 85 checks |
| Back/forward cache, the Mac's own WebKit | PROBE PASS 6 checks |

On a build of `25094035`, before the change, the probe failed 32 lines (27 passed) and the cache script failed 2
(4 passed): typed Rename and New recipe lost, and a draft left beside each Save pressed as the newer window asked.
The guards (nothing typed, words typed after the press, gone to another site) passed there too.

An ordinary Save, press to stored, median of 15, before the task (`25094035`) and now:

| | WebKit | Chrome |
| --- | --- | --- |
| Draft already written | 4 ms, then 5 ms | 1.9 ms, then 2.1 ms |
| Typed just before the press | 2 ms, then 7 ms | 0.9 ms, then 5.1 ms |

The second row is the draft being written ahead of the Save. The probe fails a difference above 50 ms; it times
this only when `PROBE_BEFORE` names the earlier build.

Neither script is on the release list: each needs a second build with a raised database version, and Vitest holds
the rules on every run.

## Departures from the plan

One, after the check: `endWith` no longer writes through `flushInTime`, as the plan had it. It takes the record at
the press and has only the write wait for the lock list. In the tests:

- One guard added beyond the listed cases: a failed read leaves no form and holds nothing.
- Two test helpers gained a line each, with no existing case changed: `loadWindow` in
  `RecipePage.oneDraft.test.jsx` hands out `updateHeldLine`, and the harness in `useKeptDraft.store.test.jsx`
  passes a `savingRef`.
- The "within 250 ms" page guard sends `pageshow` after its `pagehide`; a page that is away hears of no place taken.
- For the hidden-window scene the probe starts Chrome by hand and joins it with Playwright's overrides off, because
  a tab Playwright drives always reads as visible.
- Comments the change made untrue were also corrected in `main.jsx`, `useVersionPen.js` and `useKeptDraft.js`.

## What still cannot be helped

- **A page that closes while the lock list is out** (a few thousandths of a second, at most one second) can lose what
  was typed in the last quarter of a second before Save.
- **A window that has lost the place writes no draft at its Save,** so words typed in that last quarter of a second
  are lost if the Save then fails too. The live build does the same.
- **A window the iPad has put to sleep.** It runs no code, so it can neither step aside nor say that it holds text.
  The newer window waits until that window wakes or is closed, as today, and reads "Opening your recipes…" rather
  than the line about other tabs. On waking with typed text the window now keeps it and the newer one goes on
  waiting. If the iPad throws the sleeping tab away, the text goes with it, as today.
- **Words typed after Save was pressed, when that Save lands and the form is still there.** The form closes and those
  words go, as today. The cure would be a form that takes no typing while its Save is out; that is Mark's to decide.
- **A page that closes while its Save waits behind a busy store.** What was typed before the press is kept, what was
  typed after it is not. The live build does the same.
- **The Edit page's words typed within 250 ms of Save,** when the place is then taken by another window and the Save
  fails. They are lost, as in the live build. "Typed words are in the store before the Save runs" holds for the four
  pens only, not the Edit page.
- **The place taken while the draft write before a Save is still out,** and both landing: the draft stays beside the
  saved batch, as today. Not fixed.
- **A typed Rename that Safari brings back with Back** after the newer window has opened. The words show, but Save
  cannot work, since the connection is closed. A reload ends it.
- **The window that holds says nothing.** Only the newer one does.
- **A third window** reads "Opening your recipes…" until the hold ends, then all open on the new build.
- **New recipe in a window narrower than 724** draws no form but keeps its typed name, so it holds.
- **A pen whose draft the store refuses to write** still steps aside, as today.
- **The same words saved twice** stays possible when the place is taken while a Save is out, the form is opened again
  before that Save ends, and Save is pressed with nothing changed.

## Not verified

- The iPad and iPhone, and Mac Safari as a browser. The cache script uses the Mac's WebKit in a window of its own.
- The central build (`SPRINKLES_CENTRAL` on), with a Save under way when the newer window asks. Both probes use
  plain builds with no service worker.
- A sleeping or discarded tab with this build.
- The deployed address. The two List rows can be closed only once this is deployed.

## For Phase 18

- This must be live before the release that raises `DB_VERSION`: both faults happen in the window still on the build
  before it.
- Run both scripts against the live build (`PROBE_DIST`) and the phase's own (`PROBE_NEWER`).
- A sentence in the holding window, saying why the newer one is waiting.
- A better line in the newer window while a sleeping one blocks it; that belongs to the newer build.

## Self-Check: PASSED

The four new files in the quick folder and `app/tests/step-aside-wiring.test.js` exist, and every commit in the
table is an ancestor of HEAD.

## The last check, 2026-12-29

Passed, on 33b58fcc: safe to deploy. The other window's draft stays, in both engines. A failed Save after the place is taken keeps at least what the live build (71309cce) keeps. One moment is worse than live: a page that goes while the lock list is out holds the last words in memory only. Seen in windows closed at the press itself: WebKit lost them in both builds (11 of 12 live, 12 of 12 here), Chrome in neither; closed 5 ms later, nothing was lost.
