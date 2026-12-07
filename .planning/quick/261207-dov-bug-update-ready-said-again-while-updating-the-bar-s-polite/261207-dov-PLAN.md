---
phase: quick-261207-dov
plan: 01
quick_id: 261207-dov
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/Shell.jsx
  - app/src/ui/Shell.update.test.jsx
autonomous: true
requirements:
  - bug-update-ready-said-again-while-updating

must_haves:
  truths:
    - "At 1366 with a build waiting, the polite region says 'Update ready.' and Update shows first in the bar's tools (unchanged)."
    - "After pressing Update, while the button reads 'Updating', the polite region is empty."
    - "Narrowing to 700 and widening back to 1366 while the button still reads 'Updating' keeps the same region element and leaves it empty, so 'Update ready.' is not said a second time."
    - "The region stays mounted at every width from the first render, with no tabIndex; every existing Shell test still passes."
  artifacts:
    - path: app/src/ui/Shell.jsx
      provides: "The polite region's text follows the offer only while it is not busy"
      contains: "showUpdate && !busy ? 'Update ready.' : ''"
    - path: app/src/ui/Shell.update.test.jsx
      provides: "A test that presses Update, narrows to 700, widens to 1366, and finds the same region empty each time"
      contains: "says nothing again"
  key_links:
    - from: app/src/ui/useNewBuild.js
      to: app/src/ui/Shell.jsx
      via: "busy from useNewBuild() (Shell.jsx line 284) now gates the region text as well as the BarButton's busy prop; busy is the hook's own state inside Shell, so it survives the button unmounting below 724"
      pattern: "showUpdate && !busy"
---

<objective>
Fix the Mark's List bug row `bug-update-ready-said-again-while-updating`. Today the bar's polite live region in app/src/ui/Shell.jsx holds "Update ready." whenever `showUpdate` is true. After the press, while the button reads "Updating", narrowing the window below 724 empties the region and widening it again puts the text back, so a screen reader says "Update ready." a second time during the update. The fix, as the row states it: the region's text follows the offer only while it is not busy (`showUpdate && !busy`), so it stays quiet while Updating. The region stays mounted at every width, as its D-14 comment requires.

Purpose: the D-14 promise that "Update ready." is said once, politely, holds through a width change during the press.
Output: a one-expression change and a one-sentence comment addition in Shell.jsx, plus one new test in Shell.update.test.jsx that fails on the old code.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@.claude/CLAUDE.md
@.planning/STATE.md

Read only these:
- app/src/ui/Shell.jsx lines 280-286 (`below724`, `useNewBuild()`, `showUpdate`) and 563-609 (the D-14 comment, the region at 570-572, and the D-06 Update button at 601-609). Nothing else in Shell.jsx changes.
- app/src/ui/useNewBuild.js (24 lines): `busy` is the hook's own `useState`, set true at the press and set false again on every takeover result except 'reloaded'. Read for understanding only; NOT changed.
- app/src/ui/Shell.update.test.jsx in full (389 lines): the helpers `mountShellAt`, `setWidth`, `buildWaits`, `region`, `updateButton`; the existing press test "pressing Update shows \"Updating\" with aria-busy while the takeover is out" (lines 189-208), whose fake-timer setup and press sequence the new test copies; the 'below 724 (D-16)' describe block (lines 220-251) where the new test goes.

Facts recorded at planning time (HEAD 6aa1b42e):
- `npm --prefix app test -- src/ui/Shell.update.test.jsx`: 1 file, 12 tests, all pass.
- `npm --prefix app test -- src/ui/Shell`: 6 files, 105 tests, all pass.
- `afterEach` calls `stopWatch()`, which clears newBuild.js's module-level take lock, so a press left pending by an earlier test does not carry into the next one.
- The phase-15 conformance scripts (15-offer-conform.mjs, 15-offline-walk.mjs) read the region only before the press or after the reload, never while Updating, so neither is affected.
- Known consequence of the row's expression, not to be changed here: when `busy` returns to false with the offer still standing (a refused or failed flush, or the takeover's time limit), the button reads "Update" again and the region says "Update ready." again. The row asks for exactly `showUpdate && !busy`; do not add any guard for that case.
- Sibling item 261207-dos changes app/src/offline/newBuild.js (the takeover path). This plan does not touch that file. The new test relies on the same state the existing press test pins (busy held after the press under faked setTimeout), so if that test passes after the merge, this one sees the same busy state.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1 (tracer): pressing Update empties the polite region, and a pass below 724 and back while Updating says nothing again (RED test, then the fix)</name>
  <files>app/src/ui/Shell.update.test.jsx, app/src/ui/Shell.jsx</files>
  <behavior>
    - New test, in the 'below 724 (D-16)' describe block, after "narrowing from 1366 to 700 takes Update away and empties the same region": at 1366 with a build waiting the region says 'Update ready.'; after the press the button reads 'Updating' and the same region element is empty; at 700 there is no Update and the same region element is empty; back at 1366 the button reads 'Updating' again and the same region element is still empty.
    - On the old code the new test fails at the first region assertion after the press (expected '', received 'Update ready.').
    - Every existing test in the file still passes unchanged: the region is present and empty with nothing waiting, says 'Update ready.' at 1366 with a build waiting, is present and empty at 700, and is the same element across both width changes.
  </behavior>
  <action>
RED. In app/src/ui/Shell.update.test.jsx add one `it` at the end of the 'below 724 (D-16)' describe block, titled exactly: 'pressing Update empties the region, and a pass below 724 and back while Updating says nothing again'. Reuse the file's helpers only; add no new helper, fake or describe block. Steps, in order:
1. Fake the timers exactly as the existing press test does (`vi.useFakeTimers` faking only setTimeout and clearTimeout), so the takeover's 10 s limit never runs; the file's afterEach already restores real timers.
2. `mountShellAt(1366)`, then `buildWaits()`. Keep the region element in a local `before` and assert its text is 'Update ready.'.
3. Press exactly as the existing press test does: click `updateButton(container)` inside `act`, then one more `act` that awaits a resolved promise.
4. Assert `updateButton(container).textContent` is 'Updating', `region(container)` is `before`, and `before.textContent` is ''.
5. `setWidth(700)`. Assert `updateButton(container)` is null, `region(container)` is `before`, and `before.textContent` is ''.
6. `setWidth(1366)`. Assert `updateButton(container).textContent` is 'Updating', `region(container)` is `before`, and `before.textContent` is ''.
Do not assert on `fake.update`: this test pins the region, not the takeover (the existing press test pins that). Do not edit any existing test or the file's header comment.
Run `npm --prefix app test -- src/ui/Shell.update.test.jsx` and confirm exactly one test fails, the new one, at step 4's text assertion (expected '', received 'Update ready.'). Record that failure line for the SUMMARY. Commit the test alone: `test(quick-261207-dov): pin the polite region empty while Updating, across a pass below 724`.

GREEN, in app/src/ui/Shell.jsx only:
1. In the polite region (line 571), change the condition of the text expression so it reads `showUpdate && !busy`, keeping 'Update ready.' and the empty string as its two results. `busy` is already in scope from `useNewBuild()` at line 284. Do not move, wrap or condition the `<p>` itself, and do not add a key or tabIndex to it: it stays mounted at every width from the first render (D-14, D-16).
2. In the D-14 comment above it (lines 565-569), add this sentence immediately before "Nothing else on the page changes.", rewrapping only the comment lines it touches: "While Updating it stays empty too, so a pass below 724 and back during the press does not say it again."
Change nothing else: not the BarButton block, not `showUpdate` at line 285, not useNewBuild.js, not newBuild.js. Put no new words on screen (the region only goes empty while busy). No CSS, token, control or link changes.
Run `npm --prefix app test -- src/ui/Shell`: 6 files, 106 tests, all pass. Commit: `fix(quick-261207-dov): keep the polite region quiet while Updating`.

Do not start vite dev or a vite preview, do not touch PID 14958, and do not deploy. The full suite and .planning/phases/15-sprinkles-opens-with-no-connection/15-check.sh run after the batch merge, not in this task.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/Shell && grep -q "showUpdate && .busy ? 'Update ready.' : ''" app/src/ui/Shell.jsx && grep -qF "says nothing again" app/src/ui/Shell.update.test.jsx && ! grep -qF "showUpdate ? 'Update ready" app/src/ui/Shell.jsx</automated>
    Gate baselines:
    - app/src/ui/Shell.jsx "showUpdate && .busy ? 'Update ready.' : ''" (the `.` stands for the `!`, kept out of the shell command) [HEAD=absent EXPECT==present @6aa1b42e]
    - app/src/ui/Shell.update.test.jsx "says nothing again" (the new test's title) [HEAD=absent EXPECT==present @6aa1b42e]
    - app/src/ui/Shell.jsx "showUpdate ? 'Update ready" (the old condition, must be gone) [HEAD=present EXPECT==absent @6aa1b42e]
    - passing tests in `npm --prefix app test -- src/ui/Shell` [HEAD=105 EXPECT==106 @6aa1b42e]
  </verify>
  <done>The RED commit's run shows the new test failing with expected '' and received 'Update ready.' after the press; the fix commit makes all 106 Shell tests pass; the region is still unconditionally mounted and only its text condition and the D-14 comment changed in Shell.jsx; every gate above meets its EXPECT.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Shell → assistive technology | The polite live region's text is what a screen reader announces; the change only decides when that text is present. No input crosses into the app. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261207-dov-01 | Tampering | polite region in app/src/ui/Shell.jsx | low | mitigate | Only the text condition changes; the `<p role="status" aria-live="polite">` stays unconditionally mounted, and the existing tests that find the same region element at 700 and 1366 keep passing alongside the new one. |
| T-261207-dov-02 | Denial of service | announcement of the offer after a failed press | low | accept | When busy returns to false with the offer standing (refused flush or takeover time limit), the region says "Update ready." again, which tells the maker the offer stands. This is the row's stated expression, and the button reads "Update" again at the same time. |
| T-261207-dov-SC | Tampering | npm installs | low | accept | No package is installed, added or upgraded by this task. |
</threat_model>

<verification>
- `npm --prefix app test -- src/ui/Shell.update.test.jsx`: 13 tests pass, including the new one.
- `npm --prefix app test -- src/ui/Shell`: 6 files, 106 tests pass.
- `git log` shows the RED test commit before the fix commit.
- `git diff 6aa1b42e --stat -- app/` names only app/src/ui/Shell.jsx and app/src/ui/Shell.update.test.jsx.
- After the batch merge (the coordinator, not this task): `npm --prefix app test` in full and `sh .planning/phases/15-sprinkles-opens-with-no-connection/15-check.sh`.
</verification>

<success_criteria>
- "Update ready." is said once when the offer shows at 724 and up, and is not said again while the button reads "Updating", whatever the window width does during the press.
- The polite region is mounted at every width from the first render, with no tabIndex.
- No new words on screen; no CSS, token, control or link change.
</success_criteria>

<output>
Create `.planning/quick/261207-dov-bug-update-ready-said-again-while-updating-the-bar-s-polite/261207-dov-SUMMARY.md` when done
</output>
