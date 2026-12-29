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
  tokens: 33000
  tasks: 3
  commits: 5
plan_head_before: 250940356dbe4af0e3c6bf3434022fe88b73088e
plan_head_after: e919b11781a771ad38f3b333ecff2f9c7e50e820
---

# Quick 261229-cel: a window that steps aside for a newer database

A Save now writes its record and removes that form's draft in one transaction, and a window holding a typed
Rename or New recipe name keeps its connection until the maker saves, cancels or clears it. `DB_VERSION` stays 12,
there are no new words on screen and no record changes shape. Not pushed, not deployed.

## What was built

- **The Save ends its draft.** `endOwnDraft` in `repository.js`, used by `saveBatch`, `createVersion`,
  `saveVersion` and `saveFirstVersionOver`. It deletes only a stored draft equal leaf by leaf to the one given.
  The pens call the writer's new `endWith`, which writes the newest words first. The page's registered flush now
  answers only once a Save under way has ended.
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

## Red runs

- **Task 1:** 18 failed, 307 passed. The stored draft stayed after a Save (the store, the four pens with the later
  delete failing, the form put away while Save as new version was out); `endWith` did not exist; the flush answered
  before the Save had ended; `saveFirstVersionOver` removed another window's changed draft. Every guard passed.
- **Task 2:** 11 failed, 257 passed. The connection closed with a form holding; the second hook was never asked;
  `updateFreed` did not exist; the page held nothing while it read. The failed-read guard passed.

## Proof, on `e919b117` (full output in `261229-cel-proof.txt`)

| Run | Result |
| --- | --- |
| Full suite | 234 files, 8802 tests passed |
| Lint | exit 0 |
| Build, to a scratch folder | exit 0 |
| Two-window probe, WebKit and Chrome | PROBE PASS 75 checks |
| Back/forward cache, the Mac's own WebKit | PROBE PASS 6 checks |

On a build of `25094035`, before the change, the probe failed 32 lines (27 passed) and the cache script failed 2
(4 passed): typed Rename and New recipe lost, and a draft left beside each Save pressed as the newer window asked.
The guards (nothing typed, words typed after the press, gone to another site) passed there too.

Neither script is on the release list: each needs a second build with a raised database version, and Vitest holds
the rules on every run.

## Departures from the plan

None in what was built. In the tests:

- One guard added beyond the listed cases: a failed read leaves no form and holds nothing.
- Two test helpers gained a line each, with no existing case changed: `loadWindow` in
  `RecipePage.oneDraft.test.jsx` hands out `updateHeldLine`, and the harness in `useKeptDraft.store.test.jsx`
  passes a `savingRef`.
- The "within 250 ms" page guard sends `pageshow` after its `pagehide`; a page that is away hears of no place taken.
- For the hidden-window scene the probe starts Chrome by hand and joins it with Playwright's overrides off, because
  a tab Playwright drives always reads as visible.
- Comments the change made untrue were also corrected in `main.jsx`, `useVersionPen.js` and `useKeptDraft.js`.

## What still cannot be helped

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

The four new files are in the quick folder and `bd7fb3e8`, `53ff8788`, `fddf6512`, `42371a26` and `e919b117` are
ancestors of HEAD.
