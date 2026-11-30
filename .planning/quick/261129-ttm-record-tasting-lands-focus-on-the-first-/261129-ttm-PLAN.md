---
phase: quick-261129-ttm
plan: 01
quick_id: 261129-ttm
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/BatchRow.jsx
  - app/src/ui/useBatchRecording.js
  - app/src/ui/BatchRow.dates.test.jsx
  - app/src/ui/RecipePage.recordTasting.test.jsx
autonomous: true
requirements:
  - bug-ipad-empty-date-field-shows-today

estimate:
  tokens: 45000
  raw_tokens: 45000
  tasks: 2
  confidence: low

must_haves:
  truths:
    - "Mark's decision of 2026-11-29: after the band's Record tasting (below 724) or Home's Record tasting (the desk and iPad opener) on a batch with no tasting, document.activeElement is the first focusable control of the first scale the Tasting section renders. On an unmarked tasting that is Hardness's first stop, a radio with name axis-hardness and value 1. This holds in the jsdom tests and in the Playwright probe, in WebKit and in Chrome, against the production build."
    - "The pen's Add tasting (Correct, then Add tasting) lands focus on the same control."
    - "None of these three opens calls focus() on either date input. The Record tasting open focuses no date at all. The Tasted date's value stays '' and it is not the active element. Nothing anywhere prefills a date."
    - "The Churned date keeps autoFocus={addTastingAttempt == null}, unchanged. Correct and Record another still land on the Churned date (BatchRow.dates.test.jsx F2 and F4, RecipePage.recordTasting.test.jsx T5, all unchanged and green)."
    - "A tasting saved without touching the Tasted date is stored with tastedDate null, which the app reads as 'tasted date unknown'."
    - "In every probe run the focused control's bounding rect lies inside the viewport. The probe runs on a plain Node static server on a free 127.0.0.1 port, never Vite. Mark's vite preview on 4173 (pid 47996) is still listening, untouched, after the run."
    - "npm --prefix app test passes, app/src/ui/tabindex-scan.test.js included, and npm --prefix app run build succeeds. The SUMMARY says the iPad behaviour is device-unverified until Mark checks it, and never says device-verified."
  artifacts:
    - path: app/src/ui/BatchRow.jsx
      provides: "The addTastingAttempt focus effect, which now lands on the first rendered scale's first focusable control. Also the rewritten comments on that effect and on the Churned date's autoFocus."
      contains: "tastingSectionRef"
    - path: app/src/ui/BatchRow.dates.test.jsx
      provides: "F1 and F3 rewritten: no date focus at all, the active element is the first scale's first stop, the Tasted date is empty"
      contains: "axis-hardness"
    - path: app/src/ui/RecipePage.recordTasting.test.jsx
      provides: "Every Record tasting focus assertion moved to the first scale control, a new pen Add tasting test, and T4 checks that the saved tastedDate is null"
      contains: "firstScaleControl"
    - path: app/src/ui/useBatchRecording.js
      provides: "Comments on handleStartAmending and handleAddTasting that name the new focus landing"
      contains: "2026-11-29"
  key_links:
    - from: app/src/ui/BatchRow.jsx
      to: app/src/ui/AxisMark.jsx
      via: "The focus effect looks up the first .axis-mark (AxisMark's root class) inside the Tasting section, then that element's first 'button, input': the Clear Button when the scale holds a mark, otherwise the first Radio stop"
    - from: app/src/ui/useBatchRecording.js
      to: app/src/ui/BatchRow.jsx
      via: "handleStartAmending (the 'record-a-tasting' opener) and handleAddTasting increment addTastingAttempt, which RecipePage.jsx line 562 passes to BatchRow as the addTastingAttempt prop"
---

<objective>
Fix bug-ipad-empty-date-field-shows-today. Record tasting, and the pen's Add tasting, must stop putting focus on the Tasted date.

The cause is recorded in .planning/debug/ios-tasting-date-picker.md (from WebKit source). When an empty date input begins editing, controlBeginEditing writes today's date into it. The addTastingAttempt effect in BatchRow.jsx focuses the empty Tasted date during the tap, so iOS opens the calendar and fills in today's date. Mark decided on 2026-11-29 that focus lands on the first tasting mark control in the Tasting section instead, meaning the first focusable control of the first tasting axis as rendered. That applies on every device and for every opener that increments addTastingAttempt. The Tasted date stays empty until the maker opens it, a tasting saved without a date still saves as "tasted date unknown", and no date is prefilled. The Churned date's autoFocus={addTastingAttempt == null} rule stays as it is.

Purpose: a maker who taps Record tasting on the iPad should no longer get today's date in the Tasted field without choosing it.
Output: one source change in app/src/ui/BatchRow.jsx, updated comments in app/src/ui/useBatchRecording.js, updated and new tests, and a WebKit and Chrome probe against the production build. The probe lives in a temp folder and is not committed.

Device status: this change is unverified on the iPad until Mark checks it on the device. Neither the plan nor the SUMMARY may call it device-verified.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md
@.planning/debug/ios-tasting-date-picker.md
@app/src/ui/BatchRow.jsx
@app/src/ui/AxisMark.jsx
@app/src/ui/BatchRow.dates.test.jsx

Facts already established while planning (HEAD d9968b61). The executor does not need to rediscover them:
- BatchRow.jsx line 623 declares tastedDateRef. Lines 624-626 hold the addTastingAttempt effect that focuses the Tasted date. stripDateValueAttributes (lines 639-645) and the Tasted input (line 1021) still need tastedDateRef, so the ref stays.
- BatchRow.jsx line 870 holds the Churned date's autoFocus={addTastingAttempt == null}. The comment above it, lines 858-862, says the Record tasting open targets the Tasted date, and must be rewritten.
- BatchRow.jsx line 970 is the Tasting section element, section aria-label="Tasting". Inside it, AxesGrid (line 1120) renders AxisMark per scale. In both arrangements (stacked below 724 or with the log beside the Sheet, row-major otherwise) the first rendered axis is core[0], Hardness. AxisMark's root is div.axis-mark. Its only focusable controls, in DOM order, are the Clear Button (drawn only when the scale holds a mark) and then five Radio stops (name axis-{key}, value 1 to 5). The Radio and Button components already carry tabIndex={0}.
- Every opener that increments addTastingAttempt opens a tasting side with no marks and no From freezer pick. There are three: handleStartAmending with opener 'record-a-tasting' (useBatchRecording.js lines 303-305), which serves both the band's Record tasting and Home's Record tasting through startTasting, and handleAddTasting (lines 340-351). The record-a-tasting opener only ever opens a batch awaiting tasting, and Add tasting only shows while the section is closed, which means the tasting fields are blank (domain/recordDraft.js removeTastingSection and draftFromBatch). So the scales are always rendered when the effect fires, and on these paths the first control is always Hardness's first stop.
- The comments that name the Tasted date as this focus landing are at useBatchRecording.js lines 287-296 and 335-339 and BatchRow.jsx lines 618-622 and 858-862. No other non-test source names it (checked with grep over app/src).
- The tests that assert focus on the Tasted date: BatchRow.dates.test.jsx F1 (lines 141-146) and F3 (lines 156-163). RecipePage.recordTasting.test.jsx T1 (title line 220, assertion 230), T6 (line 339), W3 (line 589), W4 (line 603), and the From freezer describe's first test (title line 794, assertion 798). BatchRow.test.jsx has no Tasted-date focus assertion. Its line 546 is a markup check and stays.
- Records outside app/ that still name the Tasted date as the Add tasting focus landing. Do NOT edit them; list them in the SUMMARY as now disagreeing with Mark's 2026-11-29 decision: .planning/sketches/007-full-battery/README.md line 131 (a sketch contract), and .impeccable/surfaces/route-recipe-batch.md line 64 (an Impeccable brief, which is Impeccable's to revise).
- Baseline: npm --prefix app test passes at HEAD, 4720 tests in about 10 s. The two target test files pass, 45 tests.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Record tasting and Add tasting land on the first tasting scale, not the Tasted date</name>
  <files>app/src/ui/BatchRow.jsx, app/src/ui/useBatchRecording.js, app/src/ui/BatchRow.dates.test.jsx, app/src/ui/RecipePage.recordTasting.test.jsx</files>
  <read_first>
    - app/src/ui/BatchRow.jsx lines 609-646 (the date refs, the addTastingAttempt effect, stripDateValueAttributes), lines 855-877 (the Churned date and its comment), lines 962-1028 (the Tasting section head and the Tasted field row) and lines 1104-1130 (AxesGrid inside the section)
    - app/src/ui/AxisMark.jsx (the whole file, 124 lines: root class axis-mark, Clear Button, Radio stops)
    - app/src/ui/BatchRow.dates.test.jsx (the whole file, 295 lines)
    - app/src/ui/RecipePage.recordTasting.test.jsx lines 167-241 (helpers and T1), 272-345 (T4, T5, T6), 584-609 (W3, W4) and 790-802
    - app/src/ui/useBatchRecording.js lines 282-351
  </read_first>
  <behavior>
    - F1 (BatchRow.dates.test.jsx, the Record tasting open): no focus() call reaches a date input (dateFocuses is an empty array). document.activeElement is the first 'button, input' inside the first .axis-mark under section[aria-label="Tasting"], with name axis-hardness and value '1'. dateInput('Tasted').value is ''.
    - F3 (Add tasting inside an open Correct pen): after the attempt prop changes, dateFocuses stays empty and the same three facts hold.
    - F2 and F4 (Correct, Record another) are unchanged and still pass: exactly one focus, on the Churned date.
    - RecipePage T1, T6, W3, W4 and the From freezer test at line 794: after the opener, the active element is firstScaleControl() with name axis-hardness and value '1', tastedInput().value is '', and the active element is not tastedInput(). The rest of each test is unchanged. W3 and W4 still return focus to Correct on Cancel.
    - New RecipePage test (the pen's Add tasting): on VERSION_PATH with [awaiting] at the default 393 match, click .batch-row__correct, then click the pen's .save-ceremony__add-tasting. Focus lands on firstScaleControl() (axis-hardness, value '1'), tastedInput().value is '', and the active element is not tastedInput().
    - T4 also asserts saved.tasting.tastedDate is null (the "tasted date unknown" save, untouched Tasted date).
  </behavior>
  <action>
RED first. Rewrite the tests below, run them, and confirm the new focus assertions fail against the current code before touching any source.

1. app/src/ui/BatchRow.dates.test.jsx (per Mark's 2026-11-29 decision):
   - Add a small helper beside dateInput, named firstScaleControl. It returns the first element matching 'button, input' inside the first .axis-mark under current.container's section[aria-label="Tasting"], or null.
   - Rewrite F1 and F3 to the behaviour block above. Make the test titles say that no date takes focus and that focus lands on the first scale's first stop.
   - Leave F2, F4, the reset describe, and every helper other than the new one as they are.
   - In the file's header comment (lines 6-7), describe the focus contract as "at most one date focus per opener: none for Record tasting and Add tasting, one for Correct and Record another".
   - Retitle the first describe so it reads at most one date focus per opener and cites 261003-by3 and 261129-ttm.

2. app/src/ui/RecipePage.recordTasting.test.jsx:
   - Add a helper firstScaleControl() next to tastedInput(). It returns the first 'button, input' inside the first .axis-mark under pen()'s section[aria-label="Tasting"], or null. Keep tastedInput(); the not-null checks still use it.
   - In T1, T6, W3, W4 and the From freezer test at line 794, replace each assertion that the active element is the Tasted input with the behaviour-block assertions. Retitle T1 and the line-794 test so they no longer say the Tasted date is focused; say focus lands on the first scale instead.
   - Add one new test inside the first describe, after T5, for the pen's Add tasting, as described in the behaviour block. Name it with the next free T number (T7) and a plain English title.
   - In T4, add the assertion that saved.tasting.tastedDate is null.
   - Do not change any other assertion.

GREEN, in app/src/ui/BatchRow.jsx (per Mark's 2026-11-29 decision; D-01's focus-landing contract now names the scale):
   - Add a ref named tastingSectionRef and attach it to the section aria-label="Tasting" element (line 970).
   - Change the addTastingAttempt effect so that, when the attempt is non-null, it focuses the first 'button, input' inside the first .axis-mark under tastingSectionRef.current. Use optional chaining at each step, matching the file's other focus effects. The Tasted date receives no focus call from this effect any more.
   - Keep the tastedDateRef declaration, because stripDateValueAttributes and the Tasted input still use it.
   - Keep the dependency array as [addTastingAttempt].
   - Do not call scrollIntoView, do not pass preventScroll, and do not add a focus-visible class. The browser's own focus scroll brings the control into view, and the probe in Task 2 measures that.
   - Rewrite the comment above the effect (lines 618-622). It should say the landing is the first focusable control of the first scale the Tasting section renders (Hardness's first stop on an unmarked tasting, Clear when that scale holds a mark), and name Mark, 2026-11-29, and bug-ipad-empty-date-field-shows-today. It should say why the Tasted date is never the landing: on iOS a focus on an empty date input begins editing, and WebKit then writes today's date into it (.planning/debug/ios-tasting-date-picker.md). The Tasted date stays empty until the maker opens it. Keep the existing once-per-press, attempt-counter explanation.
   - Rewrite the comment above the Churned date input (lines 858-862). It should say that the openers that set addTastingAttempt (Record tasting and Add tasting) land focus on the first tasting scale, so this mount focus must not take the tap. A date focus inside the tap opens iOS's calendar, and on an empty date that writes today's date. Correct and Record another keep this mount focus.
   - Do not change the autoFocus expression itself.

Comments in app/src/ui/useBatchRecording.js:
   - Above handleStartAmending (lines 287-296), replace the clause that says the Tasted date receives focus through the attempt counter. The new clause says focus lands on the first tasting scale through the same attempt counter Add tasting uses (Mark, 2026-11-29).
   - Above handleAddTasting (lines 335-339), say the handler opens the tasting section and moves focus to the first tasting scale's first control. Keep the rest of that comment (the section opening and the focus landing are themselves the evidence; only the status line is cleared).
   - No code change in this file.

Constraints:
   - No new buttons, links, checkboxes, radios or menus, so app/src/ui/tabindex-scan.test.js stays green untouched.
   - No CSS and no visual literals.
   - Do not touch RecipePage.jsx, AxisMark.jsx, AxesGrid, the sketches or .impeccable/.
   - No date prefill anywhere.

When the two files are green, run the full suite and the build. Then commit.
   - Stage only the four files, by name: app/src/ui/BatchRow.jsx, app/src/ui/useBatchRecording.js, app/src/ui/BatchRow.dates.test.jsx and app/src/ui/RecipePage.recordTasting.test.jsx.
   - Never use git add -A or git add with a dot. .impeccable/config.json, .planning/state.json and five .review-diagnostics folders are someone else's uncommitted work.
   - Check that git diff --cached --name-only lists exactly those four files.
   - Commit with a plain English subject. A suitable one: Record tasting lands focus on the first tasting scale, not the Tasted date. Add a short body naming Mark's 2026-11-29 decision and the bug id.
   - End the message with exactly these two lines:
     Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>
     Claude-Session: https://claude.ai/code/session_01VWwTRQNBSNgnffaC26dGde
   - Do not push.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/BatchRow.dates.test.jsx src/ui/RecipePage.recordTasting.test.jsx && npm --prefix app test && npm --prefix app run build</automated>
  </verify>
  <acceptance_criteria>
    - grep -v '^\s*//' app/src/ui/BatchRow.jsx | grep -c 'tastedDateRef.current?.focus' [HEAD=1 EXPECT==0]
    - grep -c 'tastingSectionRef' app/src/ui/BatchRow.jsx [HEAD=0 EXPECT>=2]
    - grep -c 'autoFocus={addTastingAttempt == null}' app/src/ui/BatchRow.jsx [HEAD=1 EXPECT==1 @d9968b61 GUARD MUTATION: removing-or-rewriting-the-Churned-date-autoFocus-expression] (a regression guard: Mark, 2026-11-29, keeps this rule exactly as it is)
    - grep -c 'Record tasting open already targets the Tasted date' app/src/ui/BatchRow.jsx [HEAD=1 EXPECT==0] (this literal only ever occurs in a comment; the check is meant to cover comments)
    - grep -c 'moves focus to the Tasted date' app/src/ui/useBatchRecording.js [HEAD=1 EXPECT==0] (comment check, deliberate)
    - grep -c 'date takes focus through the same attempt counter' app/src/ui/useBatchRecording.js [HEAD=1 EXPECT==0] (comment check, deliberate)
    - grep -c "activeElement).toBe(tastedInput())" app/src/ui/RecipePage.recordTasting.test.jsx [HEAD=5 EXPECT==0]
    - grep -c "activeElement).toBe(dateInput('Tasted'))" app/src/ui/BatchRow.dates.test.jsx [HEAD=2 EXPECT==0]
    - grep -c "toEqual(\['Tasted'\])" app/src/ui/BatchRow.dates.test.jsx [HEAD=2 EXPECT==0]
    - grep -c 'axis-hardness' app/src/ui/RecipePage.recordTasting.test.jsx [HEAD=0 EXPECT>=6]
    - grep -c 'axis-hardness' app/src/ui/BatchRow.dates.test.jsx [HEAD=0 EXPECT>=2]
    - grep -c 'tastedDate).toBeNull()' app/src/ui/RecipePage.recordTasting.test.jsx [HEAD=0 EXPECT>=1]
    - The rewritten F1 and F3, and the RecipePage assertions, failed before the BatchRow.jsx edit (RED seen) and pass after it.
    - npm --prefix app test passes, about 4721 tests or more, tabindex-scan.test.js included. npm --prefix app run build exits 0.
    - git show --stat HEAD lists exactly the four files, and the commit message ends with the two given lines. git status still shows .impeccable/config.json and .planning/state.json modified and the five .review-diagnostics folders untracked, untouched.
  </acceptance_criteria>
  <done>The band's and Home's Record tasting and the pen's Add tasting land focus on Hardness's first stop in jsdom, with no date focus and an empty Tasted date. Correct and Record another still land on the Churned date. Every comment that named the Tasted date as this landing now names the scale. The full suite and the build are green, and one commit holds exactly the four files.</done>
</task>

<task type="auto">
  <name>Task 2: Probe the built app in WebKit and Chrome: focus on the first scale, Tasted date empty, control in view</name>
  <files>(none in the repo; the probe and its static server live in a temp folder outside the repo and are not committed)</files>
  <precondition>app/dist was built by Task 1 from the committed code. ls -d ~/.npm/_npx/*/node_modules/playwright prints a Playwright 1.63 directory, ~/Library/Caches/ms-playwright/webkit-2359 exists, and /Applications/Google Chrome.app exists. If any of these is missing, stop and report. Do not install packages or browsers.</precondition>
  <read_first>
    - .planning/debug/ios-tasting-date-picker.md (the Evidence entry for the earlier probe: taps, not clicks; HTMLElement.prototype.focus instrumented; WebKit dispatches focus but not focusin on a date input)
    - app/src/ui/RecipeList.jsx lines 265-280 (Home's Record tasting link: a.home__action, text Record tasting, state startTasting)
  </read_first>
  <action>
This task stays clear of Mark's server and touches nothing in the repo.
   - Mark's vite preview on port 4173 (pid 47996) is the only Vite process and must stay untouched. Do not kill it, restart it, or start another Vite process.
   - Before starting, record lsof -nP -iTCP:4173 -sTCP:LISTEN.
   - Make a temp folder outside the repo: the executor's session scratchpad, or mktemp -d. Write two files there, nothing in the repo.

serve.mjs: a plain node:http static server.
   - Bind 127.0.0.1 only, on port 0, so the OS picks a free port. Print the chosen port.
   - Serve files from the absolute path of app/dist, passed as an argument.
   - Decode and resolve each request path, and refuse with 403 any path that resolves outside dist.
   - Fall back to dist/index.html for any path with no file, so router addresses like /notebook/coconut/coconut-v2 load.
   - Send content types for html, js, css, woff2, svg, png and json.
   - Start it in the background, keep its own pid, and kill only that pid at the end.

probe.mjs: import Playwright's index.mjs from the npx-cache directory found by the precondition, passed in the environment and loaded with pathToFileURL. Run two engines: webkit.launch(), and chromium.launch with channel 'chrome' (the installed Google Chrome; no browser download). Use a fresh browser context for every run, so each starts with an empty IndexedDB and the app seeds itself. In each context:
   - Add an init script that wraps HTMLElement.prototype.focus and records every call on an input of type date in a window-level array.
   - Use taps, via locator.tap, with hasTouch and isMobile true.

Three runs per engine:
   - R1, the band's Record tasting: viewport 393x852, deviceScaleFactor 3. Go to /notebook/coconut/coconut-v2 (Coconut v2's batch has no tasting and no churn date) and tap the .notebook-version__acts .notebook-action whose text is Record tasting.
   - R2, Home's Record tasting (the iPad opener): viewport 1366x1024, deviceScaleFactor 2. Go to /, record the href of the first a.home__action whose text is Record tasting, and tap it.
   - R3, the pen's Add tasting: viewport 1366x1024, deviceScaleFactor 2. Go to /notebook/coconut/coconut-v2, tap .batch-row__correct, and wait for .batch-margin--pen. Then empty the date-focus array (Correct's own Churned date focus is expected and is not the subject) and tap the pen's .save-ceremony__add-tasting.

After each opener, wait for .batch-margin--pen section[aria-label="Tasting"], then two animation frames and 300 ms. Read, in the page:
   - expected: the first 'button, input' inside the first .axis-mark of that section
   - active: document.activeElement
   - tasted: the input of type date inside the label whose .pen-caption text is Tasted
   - the active element's getBoundingClientRect, plus innerWidth and innerHeight
   - the date-focus array

Assert, failing the run on any miss:
   - expected is not null, active is expected, and active is a radio.
   - tasted.value is '' and active is not tasted.
   - The date-focus array is empty. For R1 and R2 that means the Record tasting open focused no date at all. For R3 it means Add tasting focused no date.
   - The rect has top >= 0, left >= 0, bottom <= innerHeight and right <= innerWidth.
   - After a further 500 ms, active and tasted.value are unchanged.

Report, without asserting: active.name and active.value (axis-hardness and 1 are expected), whether active matches :focus-visible, the R2 href, and the rect.

Print one JSON line per engine and run, and exit non-zero if any assertion failed. Kill the static server's own pid. Re-run lsof on port 4173 and confirm it still shows pid 47996 listening. Do not commit the probe files and do not copy them into the repo.

If a run fails, read the failure before changing anything.
   - A real app defect (wrong focus, a date focus, a filled Tasted date) goes back to BatchRow.jsx as a fix commit, staged by name with the same two message lines.
   - A probe mistake (selector, timing) is fixed in the probe.
   - Record which it was in the SUMMARY.

The SUMMARY must include:
   - A table of engine x run with every asserted and reported value.
   - The statement that the iPad behaviour is device-unverified until Mark checks it on the device. Never say device-verified.
   - The two records that now disagree with Mark's 2026-11-29 decision and were not edited: .planning/sketches/007-full-battery/README.md line 131 and .impeccable/surfaces/route-recipe-batch.md line 64.
   - An observation, not a change: Correct on a batch saved with no churn date (Coconut v2) still mounts the empty Churned date with autoFocus. By the same WebKit mechanism that may fill today's date into the Churned field on the iPad. Mark said to keep that rule, so it is left for him to triage.
   - The note that app/dist was rebuilt from the committed code: Mark's preview on 4173 serves it after a reload, and pid 47996 was never touched. Also whether this dist is safe for Mark to deploy. It changes no stored shape and adds no Save path.
   - The note that the executor wrote no Mark's List rows (it has no ArtifactData). The orchestrator owns the bug row and the iPad check.
  </action>
  <verify>
    <automated>node "$PROBE_DIR/probe.mjs" (exit 0, with serve.mjs on a free 127.0.0.1 port serving app/dist; PROBE_DIR is the temp folder made in this task) && lsof -nP -iTCP:4173 -sTCP:LISTEN | grep -q 47996</automated>
  </verify>
  <acceptance_criteria>
    - Six runs (WebKit and Chrome, each R1, R2 and R3) all pass every assertion. The SUMMARY table shows active equal to expected, a radio, Tasted value '', no date focus, the rect inside the viewport, and the state stable after 500 ms.
    - The SUMMARY reports active.name and active.value for each run (axis-hardness and 1 expected) and the :focus-visible reading.
    - lsof shows pid 47996 still listening on 4173 after the run, the probe's own server is gone, and no Vite process was started.
    - git status lists no probe file, and the repo working tree carries no change from this task beyond any fix commit the failure rule calls for.
    - The SUMMARY says device-unverified for the iPad, lists the two disagreeing records, the Churned-date observation, the dist note, and the Mark's List note.
  </acceptance_criteria>
  <done>The built app, served by a plain static server, lands focus on the first tasting scale's first stop after the band's Record tasting, Home's Record tasting and the pen's Add tasting, in WebKit and Chrome. No date takes focus, the Tasted date stays empty, and the control is in view. Mark's 4173 preview is untouched. The SUMMARY records the results and states the iPad is device-unverified.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| probe static server to the local machine | A throwaway node:http server serves app/dist to the local Playwright browsers only |
| executor to the shared working tree | Other people's uncommitted files (.impeccable/config.json, .planning/state.json, .review-diagnostics folders) share the tree |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261129-ttm-01 | Information disclosure | probe serve.mjs | low | mitigate | Bind 127.0.0.1 on port 0, resolve every request inside app/dist and refuse anything outside with 403, kill the server's own pid at the end |
| T-261129-ttm-02 | Denial of service | Mark's vite preview on 4173 (pid 47996) | medium | mitigate | Never kill, restart or start Vite. Check lsof on 4173 before and after the probe |
| T-261129-ttm-03 | Tampering | git index (others' uncommitted work) | medium | mitigate | Stage the four files by name, check git diff --cached --name-only before committing, never git add -A or a dot, do not push |
| T-261129-ttm-04 | Tampering | maker's tasting record (an unchosen date) | medium | mitigate | No date input takes focus on these openers and no prefill exists. The tests and the probe assert the Tasted value is '' and that no date focus happens |
| T-261129-ttm-SC | Tampering | npm/pip/cargo installs | low | accept | No package-manager install in this plan. Playwright 1.63 is reused from the existing npx cache, and Chrome via channel 'chrome'. If either is missing the task stops and does not install |
</threat_model>

<verification>
- npm --prefix app test passes, app/src/ui/tabindex-scan.test.js included. npm --prefix app run build succeeds.
- The Playwright probe passes all six runs (WebKit and Chrome, each R1, R2 and R3) against app/dist on a plain static server.
- Mark's 4173 preview, pid 47996, is still listening and untouched.
- The commit holds exactly the four files, and nothing is pushed.
- The iPad is device-unverified until Mark checks it on the device.
</verification>

<success_criteria>
- Record tasting (the band's and Home's) and the pen's Add tasting land focus on the first tasting scale's first control, per Mark's 2026-11-29 decision, on every opener that increments addTastingAttempt.
- The Tasted date stays empty and unfocused on those opens, and a tasting saved without it stores tastedDate null.
- The Churned date's autoFocus rule is unchanged, and Correct and Record another still land on it.
- Every test and comment that named the Tasted date as this landing is updated. The sketch 007 README and the route-recipe-batch brief are listed in the SUMMARY, not edited.
</success_criteria>

<output>
Create `.planning/quick/261129-ttm-record-tasting-lands-focus-on-the-first-/261129-ttm-SUMMARY.md` when done
</output>
