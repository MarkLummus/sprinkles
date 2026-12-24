---
phase: quick-261224-fkh
plan: 01
quick_id: 261224-fkh
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/central/sync.js
  - app/src/store/repository.js
  - app/src/ui/DeviceState.jsx
  - app/src/central/sync.test.js
  - app/src/ui/DeviceState.events.test.jsx
  - app/src/store/otherTabs.test.js
  - .planning/state-machines/INVENTORY.md
autonomous: true
requirements:
  - bug-save-as-check-ends-waits

estimate:
  tokens: 35000
  raw_tokens: 35000
  tasks: 2
  confidence: low

must_haves:
  truths:
    - "In one window, a Save or a Clear made at any moment of a run is sent by that run or by one that starts a second after it, whatever way the run ends."
    - "A run's own writes ask for no further run, and a run that keeps failing is followed by one run for a save made during it, not by a series."
    - "Nothing polls: no new timer; the one debounce of DeviceState.jsx starts the follow-up."
    - "Nothing about what is saved, sent or shown changes; only when a send starts."
  artifacts:
    - path: app/src/central/sync.js
      provides: "the count of the maker's writes, and a run's end that is decided and shown in one step"
      contains: "savesTaken"
  key_links:
    - from: app/src/store/repository.js
      to: app/src/central/sync.js
      via: "a maker's write raises the change signal with { saved: true }; the engine's own writes raise it bare"
    - from: app/src/central/sync.js
      to: app/src/ui/DeviceState.jsx
      via: "newWork, on every end, makes the runner schedule its one debounced run"
---

<objective>
A save made as a check ends is sent (bug-save-as-check-ends-waits; Mark: Fix, 2026-12-24).

The fault: while a run is going the store-change listener in DeviceState.jsx does nothing and trusts the run's newWork. settle reads what
waits, then awaits two more reads before `running` turns false. A save in between is in neither. On every end but ok, newWork is never
computed at all, so there the gap is the whole run.
Output: one small engine change, its tests, one inventory sentence.
</objective>

<context>
@CLAUDE.md
@.claude/CLAUDE.md
@app/src/central/sync.js
@app/src/ui/DeviceState.jsx

Base: main at 182669e5. The planner built this change in a scratch copy and swept it: a save placed at every repository answer of a run.

| The run ends | Today, a save during it | With the change |
|---|---|---|
| ok | lost to the next event at the last 5 answers of 16 (nothing sent) or of 28 (something sent): waitingChanges, pendingClears, heldBehindDrafts, waitingCount, lookAtEntries | sent about 1 s later |
| offline | waits for the try again after 5 s; at the last 3 answers of 8 no try is armed either | one run after 1 s, then the tries as today |
| failed, updating, signedOut | not sent at any of the 9 answers | one run after 1 s, then as today |
| busy (another window holds the lock) | not sent at any of the 4 answers | one run after 1 s, then as today |
| tooOld (app out of date; read, not swept) | nothing | one run that makes no request |

With the end kept failing, the follow-up run is the only one. A run that only pulled another device's change is followed by none.
The planner's run of the engine, store, DeviceState and This device tests: 1157 passed, 2 failed, both in otherTabs.test.js, which pin
that a tab's own listener is called with no argument.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: the run's end takes in every save</name>
  <files>app/src/central/sync.js, app/src/store/repository.js, app/src/ui/DeviceState.jsx, app/src/central/sync.test.js, app/src/ui/DeviceState.events.test.jsx, app/src/store/otherTabs.test.js</files>
  <behavior>
    DeviceState.events.test.jsx, real database, fake clock, no press. A repository wrapper does one act when answer number k of the run
    arrives, before the engine goes on; k goes up until the run has no more answers, and the test asserts that it reached at least the
    counts in the table, so that a sweep of nothing cannot pass:
    - a Save at each answer, for ends ok (nothing to send), ok (something sent), offline, failed, signedOut, updating and busy; the
      cause is then lifted: within 1 s plus the run nothing waits, and no request follows in the next 4 s
    - the same sweep for ok with the Save started but not awaited
    - a Clear at each answer, for ok
    - the cause not lifted: one follow-up run, then none in 8 s (offline: then only its own tries)
    - a run that lands another device's change, with no save: no run follows
    sync.test.js:
    - a Save after the first run's last read, with a second run joined that fails before it reads: newWork true
    - a Save at rest, then a failed run: newWork false (the K41 case stays as it is)
    otherTabs.test.js: the two "no argument" lines become { saved: true }; nothing else there changes
  </behavior>
  <action>
    repository.js: savedHere and batchSavedHere raise the change signal with { saved: true }. The engine's writes keep raising it bare.
    Correct the comment above it that says "with no argument".

    sync.js: count the maker's writes (`saves`) in the engine's own store-change listener, on `saved` only, before it recounts. Keep
    `savesTaken`, what the run has taken in: set to `saves` in run() when no run is out, in the same step that starts the run, and
    again directly before the waitingChanges read of execute. Do not reset it between joined runs.
    In settle, after the device row is written, repeat until `saves` did not move during the pass: newWork is `saves !== savesTaken`;
    on an ok end the two reads of today decide it instead (they also find the newer body behind an unanswered send, which no save
    announces); then the counts are read. Each read keeps its own catch; a failed one leaves the comparison standing.
    From the last comparison to setState with `running: again` there must be no await: that is what closes the gap, since a save heard
    after it finds `running` false and starts the debounce itself. Say so in the comment there.
    Only a maker's write repeats the pass, so a run's own writes cannot loop it.

    DeviceState.jsx: no code change. Correct the header sentences "A run that ends ok with..." and "A run that ends any other way is
    followed by no run", and the comment above the listener.

    Not touched, and not made worse: a run that ends busy beside a window whose run ends quiet, a failed run's lack of a retry, a Clear
    that waits offline with nothing else. Each gets at most the one follow-up run when the save fell inside the run. None is closed.
    Commit the failing tests first, then the change.
  </action>
  <verify>
    <automated>npm --prefix app test -- --project app src/central src/ui/DeviceState src/store tests/sync-ladder.test.js</automated>
  </verify>
  <done>The sweep was seen to fail at the answers in the table, then to pass; no other assertion changed than the two named.</done>
</task>

<task type="auto">
  <name>Task 2: the inventory, the suite, the builds and one browser reading</name>
  <files>.planning/state-machines/INVENTORY.md, .planning/quick/261224-fkh-a-save-made-as-a-check-ends-is-sent/261224-fkh-SUMMARY.md</files>
  <action>
    INVENTORY.md, part J entry 8: say, dated, that a Save or Clear made during a run is now followed by a run on every end, and that the
    "representable but not meant" case it names is closed for one window. Entry 1: newWork is no longer for an ok end only.
    Full suite once. Both builds (SPRINKLES_CENTRAL=on, and plain) into a scratch folder, never app/dist.
    The browser reading, once in each engine on the committed switch-on build, with eight busy processes beside it, all stopped after:
      TMPDIR=<scratch> PROBE_DIST=<that build> WRANGLER=app/node_modules/.bin/wrangler node \
        /private/tmp/claude-501/s/112315075151/scratchpad/rc/race5.mjs --engine=chrome|webkit
    It opens a page, nudges it and renames, 40 times, and prints NOT SENT for a rename that is not at the store in 4 s. Its last line,
    "PROBE PASS 0 checks", means nothing: count the NOT SENT lines. If the script is gone, use the planner's figures and say so.
    The planner's: 73526755 (same sync code as the base) 4 of 40 in Chrome, 0 of 40 in WebKit; the scratch copy with this change 0 and 0.
    WebKit never showed the fault, so its reading only shows no harm; the proof is the sweep.
    No release-check entry: the sweep proves the order of events exactly, and a browser only meets it by chance.
  </action>
  <verify>
    <automated>npm --prefix app test && grep -c '261224-fkh' .planning/state-machines/INVENTORY.md</automated>
  </verify>
  <done>Suite green, both builds made, the reading and the table's red points are in the SUMMARY.</done>
</task>

</tasks>

<threat_model>
| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|---|---|---|---|---|---|
| T-fkh-01 | Denial of service | follow-up runs that never stop | medium | mitigate | only a maker's write counts; tests for a lasting failure and for a run's own writes |
</threat_model>

<verification>
Red then green, the suite once, both builds, the browser reading. Commits by explicit path. No push, no deploy, no write to Mark's List.
</verification>

<success_criteria>
No moment of a run is left at which a save in that window waits for the next event.
</success_criteria>

<output>
Create `.planning/quick/261224-fkh-a-save-made-as-a-check-ends-is-sent/261224-fkh-SUMMARY.md` when done
</output>
