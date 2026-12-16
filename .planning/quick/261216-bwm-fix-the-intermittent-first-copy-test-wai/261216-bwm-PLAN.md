---
phase: quick-261216-bwm
plan: 01
quick_id: 261216-bwm
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/Shell.firstCopy.test.jsx
autonomous: true
requirements:
  - bug-flaky-first-copy-back-shows-ready-test

estimate:
  tokens: 35000
  raw_tokens: 35000
  tasks: 2
  confidence: low

must_haves:
  truths:
    - "The test 'after Ready, Back shows Ready and the copy was asked for once' presses Back only once the copy has ended, read from the Shell's polite region (its working line 'Getting your copy.' gone), not after a fixed 60 ms timer. It still asserts the title 'Ready' and exactly 4 copy requests."
    - "endOnPolicyPage waits the same way. Its five tests still assert the exact words said on the policy page, that the region keeps the same span, that Back changes nothing in the region, and for Update needed an empty region."
    - "With applyFirstCopy delayed 200 ms by a temporary probe (never committed), the old test fails at its title check and the new one passes, so the new wait holds where the old timer did not."
    - "The file passes alone (42 tests), and the full suite passes 5 runs in a row with the same counts (203 files, 6842 tests at f9524401)."
    - "No file outside app/src/ui/Shell.firstCopy.test.jsx changes, and the count of expect( calls in it stays 127."
  artifacts:
    - path: app/src/ui/Shell.firstCopy.test.jsx
      provides: "copyEnded, a wait for the copy's end, used by the Ready Back test and by endOnPolicyPage in place of the fixed 60 ms timer"
      contains: "copyEnded"
  key_links:
    - from: app/src/ui/Shell.firstCopy.test.jsx
      to: app/src/ui/Shell.jsx
      via: "copyEnded reads spokenOf(container), the spans of the Shell's one polite region (Shell.jsx lines 676-683), whose first line is firstCopy.spoken (line 328)"
      pattern: "spokenOf\\(container\\)"
    - from: app/src/ui/Shell.jsx
      to: app/src/ui/FirstCopyPanel.jsx
      via: "firstCopy.spoken is derived in FirstCopyProvider from run (line 142, SPOKEN[stateOf(run)]): the same run the panel's title reads (line 270) when Back mounts the panel again"
      pattern: "SPOKEN\\[stateOf\\(run\\)\\]"
---

<objective>
Fix the intermittent test reported in Mark's List row `bug-flaky-first-copy-back-shows-ready-test` (Mark answered "fix"). The test 'after Ready, Back shows Ready and the copy was asked for once' (app/src/ui/Shell.firstCopy.test.jsx lines 307-329) opens the gate, waits for four copy requests, then sleeps a fixed 60 ms inside act() (line 324) before it presses Back and expects the title 'Ready'. It failed once in 9 full-suite runs and never when run alone. The failing message was not captured, so the cause is unverified.

What the code shows (read at f9524401): after the fourth request is counted, runFirstCopy (app/src/central/firstCopy.js lines 214-284) still parses 39 bodies, reads the device through repository.exportAll, checks the copy, writes it in one applyFirstCopy transaction, and only then returns. FirstCopyProvider's finish then sets run to ended (FirstCopyPanel.jsx lines 144-148). The title read on Back comes from that run (line 270). Two fake-indexeddb transactions under full-suite load (about 470% CPU) can plausibly take longer than 60 ms. While the policy page is open the panel is not mounted, so the title cannot be read there. The Shell's polite region can: it is mounted on every address, and its first line is the provider's spoken line, derived from the same run (FirstCopyPanel.jsx line 142, Shell.jsx lines 328 and 676-683). The line reads 'Getting your copy.' exactly while run.end is null and changes in the same render that ends the run: to the ending's words, or to nothing at Update needed. The repository's stored state is not used: it is written before finish sets the run, it changes only on Ready, and the failure endings store nothing.

The fix replaces the fixed timer with a wait for that condition, in the Ready Back test and in the helper endOnPolicyPage (line 461), which sleeps the same 60 ms after the same request wait. The wait uses the file's settled helper and swallows settled's timeout, as markerGone does (line 621). A copy that does not end, or a region that keeps the working line, then fails at the test's own assertions with their own messages, not at a timeout. Every assertion stays as it is, including the copy being asked for exactly 4 times and the request-count waits on lines 323 and 460.

Why a probe as well: five green full runs are weak evidence. At the observed rate of 1 failure in 9 runs, an unfixed suite passes five runs in a row about 55% of the time ((8/9)^5). Task 1 therefore delays applyFirstCopy on purpose, in a temporary edit that is never committed. The old timer then fails and the new wait passes. That shows the mechanism, not the cause of the one observed failure, and the SUMMARY says so.

Purpose: the full suite stops failing at random on this test, and the tests keep checking everything they checked.
Output: one edited test file (a new wait helper and two replaced lines), two commits, and a SUMMARY that records the probe result, the five run counts, and that the cause stays unverified unless a failing run was captured.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@.claude/CLAUDE.md
@.planning/STATE.md
@app/src/ui/Shell.firstCopy.test.jsx

Read only these ranges of the app code; nothing in them changes:
- app/src/ui/FirstCopyPanel.jsx lines 104-244 (the run, finish, spoken, stateOf, SPOKEN)
- app/src/ui/Shell.jsx lines 325-331 and 656-683 (the region's lines and its markup)
- app/src/central/firstCopy.js lines 204-285 (what runs after the last page)

Interfaces in the test file the executor uses (line numbers at f9524401):
- `settled(until, { turns = 400 } = {})` (line 180): loops act() turns of 5 ms until `until()` holds. Otherwise it throws 'the screen did not reach the expected state'.
- `spokenOf(container)` (line 195): the texts of the region's child spans, in order. It is [] when the region holds none.
- `reached(container, name)` (line 202): settled on the panel's title. It cannot be used on the policy page, where no panel stands.
- `markerGone` (line 621): the file's existing pattern of a settled wait with `.catch(() => {})`, so a failing device fails at the next assertion, not at a timeout.
- The 'two tabs' test (lines 750-776) wraps a repository by spreading it and replacing applyFirstCopy. The temporary probe copies that shape.

Planner contributions (plan:pre), applied:
- security: applies; the threat_model below is at ASVS level 1, blocking on high. No threat here is high.
- ai-integration (API coverage): does not apply. No external API is integrated. The test drives the in-repo fake central store (app/tests/fake-central.js), and a quick task has no phase scope or seal gate for the detector.
- assumption-delta: does not apply. Nothing goes from singular to plural, required to optional, or derived to chosen, and the query is phase-scoped.
- schema-gate: does not apply. No ORM schema file is touched.

Rules for this run:
- Test file only. No change to any file under app/ other than app/src/ui/Shell.firstCopy.test.jsx, and no new file except the SUMMARY.
- If app/node_modules is absent (a fresh worktree), run `npm --prefix app ci` first. It installs the lockfile's packages and adds none. Do not run npm install.
- Run no two vitest runs of this workspace at once. Start no Vite server and no build, and deploy nothing.
- Commit messages and code comments are plain English. Commit scope: `test(quick-261216-bwm): ...`.
- Write no Mark's List row. The orchestrator closes `bug-flaky-first-copy-back-shows-ready-test` after this lands.
</context>

<tasks>

<task type="tracer">
  <name>Task 1: The Ready Back test waits for the copy's end, shown against a slowed copy</name>
  <files>app/src/ui/Shell.firstCopy.test.jsx</files>
  <precondition>`npm --prefix app test -- src/ui/Shell.firstCopy.test.jsx` runs in this checkout and reports 42 passed before any edit. Record `BASE=$(git rev-parse HEAD)` for the scope check in Task 2.</precondition>
  <action>
Step A, probe before the fix (temporary, never committed). In the 'after Ready, Back shows Ready and the copy was asked for once' test only, pass mountShell a repository built by spreading `repository`, as the 'two tabs' test does at lines 754-764. Replace its applyFirstCopy with one that waits 200 ms on a timer and then calls the real `repository.applyFirstCopy(copy)`. Change nothing else. Run the file alone. Expected: exactly this test fails, at `expect(title(container)).toBe('Ready')`, receiving 'Getting your copy'; the other 41 pass. Copy the failure message into the SUMMARY. If this test passes, or fails anywhere else, stop: revert the probe, make no fix, and report what the run showed. The plan's reading of the code would then be wrong.

Step B, the fix. Directly after the `reached` helper (line 202), add a module-level helper `copyEnded(container)`. It returns `settled(() => !spokenOf(container).includes('Getting your copy.')).catch(() => {})`. Put a short plain-English comment above it with three points. It waits until the copy has ended, whichever way. The region's working line goes when the provider's run ends, and that run is what the panel's title reads on Back. A copy that does not end fails at the test's own checks, not at a timeout, as markerGone does. In the Ready Back test, replace only the line that awaits a fixed 60 ms timer inside act() (line 324) with `await copyEnded(container);`. Keep line 323 (the settled wait for 4 copy requests), the comment on line 319, and every expect exactly as they are. Leave the same 60 ms line in endOnPolicyPage for Task 2. Run the file alone with the probe still in place. Expected: 42 passed.

Step C, remove the probe. Restore the test's own `repository` argument to mountShell, so the probe leaves no trace. Run the file alone again. Expected: 42 passed. The diff of the file against BASE is now only the helper with its comment and the one replaced line in the Ready Back test.

Commit: `test(quick-261216-bwm): wait for the copy to end before Back in the Ready test`.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/Shell.firstCopy.test.jsx</automated>
    <automated>grep -c 'setTimeout(resolve, 60)' app/src/ui/Shell.firstCopy.test.jsx # [HEAD=2 EXPECT==1 @f9524401]</automated>
    <automated>grep -v '^[[:space:]]*//' app/src/ui/Shell.firstCopy.test.jsx | grep -c 'copyEnded' # [HEAD=0 EXPECT==2 @f9524401]</automated>
    <automated>grep -c 'applyFirstCopy' app/src/ui/Shell.firstCopy.test.jsx # [HEAD=2 EXPECT==2 @f9524401 GUARD MUTATION: leaving the Step A probe's applyFirstCopy wrapper in the file makes it 3]</automated>
    <automated>grep -c 'expect(' app/src/ui/Shell.firstCopy.test.jsx # [HEAD=127 EXPECT==127 @f9524401 GUARD MUTATION: removing or adding any expect call, e.g. dropping the toBe(4) check]</automated>
    <automated>grep -c 'copyRequests(central)).toBe(4)' app/src/ui/Shell.firstCopy.test.jsx # [HEAD=1 EXPECT==1 @f9524401 GUARD MUTATION: deleting or loosening the Ready Back test's exactly-4 request check]</automated>
    <automated>grep -c 'settled(() => copyRequests(central) === 4)' app/src/ui/Shell.firstCopy.test.jsx # [HEAD=1 EXPECT==1 @f9524401 GUARD MUTATION: replacing the 4-request wait instead of the timer line after it]</automated>
  </verify>
  <done>Step A's run failed only the Ready Back test, at its title check, and the message is in the SUMMARY. With the probe and the fix, and then with the fix alone, the file reports 42 passed. The probe is gone (applyFirstCopy count 2) and one 60 ms timer line remains (endOnPolicyPage's). copyEnded is defined once and used once. Every expect and both request-count checks are unchanged. One commit names only app/src/ui/Shell.firstCopy.test.jsx.</done>
</task>

<task type="auto">
  <name>Task 2: endOnPolicyPage waits the same way, then the full suite passes five times in a row</name>
  <files>app/src/ui/Shell.firstCopy.test.jsx</files>
  <action>
In the helper endOnPolicyPage (lines 448-463 at f9524401), replace only the line that awaits a fixed 60 ms timer inside act() (line 461) with `await copyEnded(container);`. Keep the line before it, the settled wait until copyRequests(central) equals `requests`. This does not weaken the five tests that use the helper. The wait reads only that the working line has gone, which every ending must bring about: Ready, Couldn't finish, Sign in again and No connection say their own line, and Update needed says nothing (FirstCopyPanel.jsx SPOKEN, line 243). It does not wait for any ending's words. The tests still assert those words, the same span (spanBefore), no mutation on Back, and for Update needed an empty region. Because the wait swallows settled's timeout, a region that keeps the working line still fails at `expect(spokenOf(container)).toEqual([said])` with its own diff. The MutationObserver is attached only after the helper returns, as before.

Run the file alone: 42 passed. Commit: `test(quick-261216-bwm): wait for the copy to end in endOnPolicyPage`.

Then run the full suite five times in a row with the loop in verify, from the checkout root, with no other vitest run of this workspace going. Every run must pass, and all five must report the same counts: 203 test files and 6842 tests at f9524401. If the tree has moved, all five must still match each other, and the SUMMARY gives the counts seen. If any run fails, stop. Do not rerun to collect five greens. Put the failing test's name and full message from that run's log in the SUMMARY and report it, whether or not it is this file's test.

The SUMMARY records:
- the probe's failure message from Task 1, Step A, as the mechanism shown;
- the five runs' counts;
- in plain words, that the cause of the one observed failure stays unverified unless one of these runs captured a failing message for this test;
- that no app code changed, so the deployed build is not affected.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/Shell.firstCopy.test.jsx</automated>
    <automated>grep -c 'setTimeout(resolve, 60)' app/src/ui/Shell.firstCopy.test.jsx # [HEAD=2 EXPECT==0 @f9524401]</automated>
    <automated>grep -v '^[[:space:]]*//' app/src/ui/Shell.firstCopy.test.jsx | grep -c 'copyEnded' # [HEAD=0 EXPECT==3 @f9524401]</automated>
    <automated>grep -c 'expect(' app/src/ui/Shell.firstCopy.test.jsx # [HEAD=127 EXPECT==127 @f9524401 GUARD MUTATION: removing or adding any expect call, e.g. dropping a spokenOf check in the policy-page tests]</automated>
    <automated>grep -c 'settled(() => copyRequests(central) === requests)' app/src/ui/Shell.firstCopy.test.jsx # [HEAD=1 EXPECT==1 @f9524401 GUARD MUTATION: replacing endOnPolicyPage's request wait instead of the timer line after it]</automated>
    <automated>git diff --name-only "$BASE" HEAD -- app # prints exactly one path: app/src/ui/Shell.firstCopy.test.jsx</automated>
    <automated>( S=$(mktemp -d) && for i in 1 2 3 4 5; do npm --prefix app test > "$S/full-$i.log" 2>&1 || { echo "full run $i FAILED, log at $S/full-$i.log"; exit 1; }; echo "run $i: $(grep -E 'Test Files|Tests ' "$S/full-$i.log" | tr -s ' ' | tr '\n' ';')"; done ) # exits 0 and prints five lines, each with Test Files 203 passed (203) and Tests 6842 passed (6842) at f9524401</automated>
  </verify>
  <done>Neither 60 ms timer line remains. copyEnded is defined once and used twice. The 127 expect calls and both request-count waits are unchanged. The file passes alone with 42 tests. Five consecutive full runs pass with identical counts (203 files, 6842 tests at f9524401). Two commits since BASE touch only app/src/ui/Shell.firstCopy.test.jsx. The SUMMARY records the probe message, the five counts, and whether the cause stays unverified.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| none crossed | Test code only, run by Vitest under jsdom with fake-indexeddb and the in-repo fake central store. No network call, no user input, no app code, no package added. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261216-bwm-01 | Tampering | the verification signal of Shell.firstCopy.test.jsx (a fix that hides a real defect) | low | mitigate | Every assertion stays: the expect count is pinned at 127, and both request-count waits are pinned. The wait reads only that the working line has gone, never an ending's words, and it swallows settled's timeout, so a copy that never ends or a region that keeps the working line fails at the tests' own assertions. Task 1's probe shows the new wait still requires the copy to end before Back. |
| T-261216-bwm-02 | Denial of service | full-suite run time | low | accept | copyEnded is bounded by settled's 400 turns of 5 ms, the same bound every reached() wait in the file already has. On a passing run it returns as soon as the copy ends, usually sooner than the 60 ms it replaces. |
| T-261216-bwm-SC | Tampering | npm installs | low | accept | No package is added. `npm --prefix app ci`, run only when a fresh worktree lacks node_modules, installs the committed lockfile as earlier quick tasks did (261214-rnx). The scope check shows package.json and the lockfile unchanged. |
</threat_model>

<verification>
- `npm --prefix app test -- src/ui/Shell.firstCopy.test.jsx`: 42 passed, after each task.
- Task 1, Step A: with applyFirstCopy delayed 200 ms, the old Ready Back test fails at its title check. With the fix it passes, and the probe is then removed (applyFirstCopy count back to 2).
- `grep -c 'setTimeout(resolve, 60)' app/src/ui/Shell.firstCopy.test.jsx` prints 0, and `grep -c 'expect(' app/src/ui/Shell.firstCopy.test.jsx` prints 127.
- Five consecutive `npm --prefix app test` runs pass with identical counts (203 files, 6842 tests at f9524401).
- `git diff --name-only "$BASE" HEAD -- app` lists only app/src/ui/Shell.firstCopy.test.jsx.
</verification>

<success_criteria>
- Neither the Ready Back test nor endOnPolicyPage sleeps a fixed time. Both wait until the provider's run has ended, read from the region that is on screen on the policy page.
- Every assertion in the file is unchanged, including exactly 4 copy requests and the words said on the policy page.
- The file passes alone, and the full suite passes five times in a row.
- The SUMMARY says plainly that the cause of the one observed failure is unverified, unless a failing run was captured.
- No app code changed, so the deployed build is not affected.
</success_criteria>

<output>
Create `.planning/quick/261216-bwm-fix-the-intermittent-first-copy-test-wai/261216-bwm-SUMMARY.md` when done. The orchestrator, not the executor, closes Mark's List row `bug-flaky-first-copy-back-shows-ready-test` once the commits land, with a one-line reply naming the change and whether the cause stays unverified.
</output>
