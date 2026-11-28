---
phase: quick-261128-fav
plan: 01
quick_id: 261128-fav
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/styles/notebook.test.js
  - app/src/styles/notebook.css
  - .planning/quick/261128-fav-from-batch-menu-square-corners-in-the-ne/261128-fav-SUMMARY.md
autonomous: true
requirements:
  - bug-p12-from-batch-menu-square-corners

estimate:
  tokens: 80000
  raw_tokens: 80000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "In the Next version pen with two or more batches on the version, the From batch menu (select[aria-label=\"Cite a batch\"]) has the same computed radius on all four corners as the Why field beside it (the one App control radius, --app-radius-control). This is measured on a scratch build in Playwright WebKit and in Chrome at 1366 x 1024, with a fine pointer and with a coarse one."
    - "Nothing else about the From batch menu moves. Comparing before and after shows only its four border-*-radius longhands changed, in every run. Its chevron (background-image, padding-right) and its iPad focus ring (the select's outline while its .select-stop has focus, app.css select:has(+ .select-stop:focus)) read the same before and after."
    - "The Style menu (creation editor Setup), the Category menu in the ingredient picker (Add ingredient), the Category menu in the Ingredients place, Why and Version name read the same before and after in every run. The SUMMARY says whether either Category menu is square, and changes neither."
    - "The new rule is top-level (no @media), as the .notebook-field .ink-field radius is, so the menu and the field beside it take the same radius at every width. A contract test in app/src/styles/notebook.test.js pins this. It failed before the CSS change and passes after."
    - "npm --prefix app test passes (138 files, 4706 tests at HEAD plus the new ones) and the scratch build passes. app/dist, port 4173, app/src/ui/Select.jsx and app/src/styles/app.css are unchanged. The SUMMARY records the numbers and says plainly what still differs. It says Device-unverified and claims no device verification."
  artifacts:
    - path: app/src/styles/notebook.css
      provides: "The From batch menu's App control radius, one declaration, top-level"
      contains: ".notebook-ceremony__batch-fieldset .ink-field {"
    - path: app/src/styles/notebook.test.js
      provides: "The failing-first contract for the menu's corner and the every-width guard"
      contains: "bug-p12-from-batch-menu-square-corners"
    - path: .planning/quick/261128-fav-from-batch-menu-square-corners-in-the-ne/261128-fav-SUMMARY.md
      provides: "Before and after measurements, the remaining differences, the other three menus, Device-unverified"
      contains: "Device-unverified"
  key_links:
    - from: app/src/styles/notebook.css
      to: app/src/styles/tokens.css
      via: "border-radius: var(--app-radius-control) in the .notebook-ceremony__batch-fieldset .ink-field rule"
    - from: app/src/ui/VersionRow.jsx
      to: app/src/styles/notebook.css
      via: "fieldset.notebook-ceremony__batch-fieldset > select.ink-field (the Select at VersionRow.jsx line 304) is what the new rule matches"
---

<objective>
Fix bug-p12-from-batch-menu-square-corners (Mark's List; Mark answered "Fix it" on 2026-11-28). In the Next version pen the From batch menu is drawn with square corners, while Why and the pen's other fields are rounded. Mark saw it on the iPad.

Purpose: the pen's controls share one App control radius (sketch 011 decision 38 B; tokens.css line 387 names "the pen's fields and actions"). The From batch menu was left out.

Output: one top-level rule in app/src/styles/notebook.css, two contract tests in app/src/styles/notebook.test.js, and a SUMMARY with the before and after measurements from WebKit and Chrome.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md
@app/src/ui/VersionRow.jsx
@app/src/ui/Select.jsx
@app/src/styles/notebook.css
@app/src/styles/notebook.test.js
@.planning/phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs

<planning_observations>
Observed live at planning time (HEAD b1c9a262). These are the facts this plan rests on.

- Markup. VersionRow.jsx lines 288-321: with two or more batches, the From batch menu is the Select with className "ink-field" and aria-label "Cite a batch". It sits inside fieldset.notebook-ceremony__batch-fieldset, not inside label.notebook-field. Version name (a textarea.ink-field) and Why (textarea.notebook-ceremony__why) each sit inside label.notebook-field.
- Cascade. notebook.css lines 868-880: `.notebook-field .ink-field, .notebook-field input, .notebook-field textarea` gives the radius (with padding shorthand, divider border, App background, font and colour) only to fields inside .notebook-field. Line 648 rounds only `.notebook .notebook-log .mk-menu` (Style), and line 1779 only `.notebook-log .ink-field`. app.css lines 64-68 set `button, select` to border-radius 0. app.css lines 1576-1582 set `.ink-field` to border-radius 0. app.css lines 179 and 214-227 (`select.ink-field`, 0,1,1) give the select its padding and chevron, including padding-right var(--gap-select-chevron-room).
- Measured premise (planning probe, WebKit 26.6, 1366 x 1024, hasTouch so pointer coarse, scratch build of HEAD). The From batch select: border-top-left-radius 0px, border 1px solid rgb(20, 20, 20), background rgba(0, 0, 0, 0), font-size 16px, height 44. It is inside neither .notebook-field nor .notebook-log. Why: border-top-left-radius 10px, border 1px solid rgb(214, 218, 215), background rgb(255, 255, 255), font-size 16px, height 42. So border colour and background also differ, as well as the corners.
- The walk that reached the menu in that probe: go to /notebook/olive-oil-ice-cream/olive-oil-ice-cream-v1 (one "Record another" button). Click it. Fill getByLabel('Churned') with an ISO date. Click the first "Save batch" and wait for the URL to change (it lands on .../batch/<id>). Click the first "Next version". Wait for select[aria-label="Cite a batch"]. Every seeded version has at most one batch, so the second batch must be recorded.
- Tools. playwright-core at /Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs exports chromium and webkit. WebKit 26.6 and Chrome 158 (executablePath '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless true) both launch. hasTouch true gives matchMedia('(pointer: coarse)') true in both engines, and false gives false. .planning/phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs exports startServers({ appRoot }), which serves a dist on an ephemeral 127.0.0.1 port. `npm --prefix app run build -- --outDir <scratch> --emptyOutDir` builds without writing app/dist.
- Mark's own `vite preview --host` listens on port 4173 and serves app/dist (index.html mtime 2026-11-27 16:34). This plan never writes app/dist and never starts a Vite server. The brief asked for a preview on a free port. This plan instead serves the scratch build through 08-walk-server.mjs, the way 261123-ghh and 261123-iqe measured. No Vite server runs, so nothing can collide with 4173. It is the same measurement under a stricter rule.
- Baselines. The full suite passes at HEAD: 138 files, 4706 tests. app/src/styles/notebook.test.js passes 125 tests. `git status --short -- app` is empty. The working tree has unrelated changes outside app (.impeccable/config.json, .planning/state.json, untracked .review-diagnostics folders), so commit by explicit path only.
- Planner-contribution checkpoints. The API coverage detector returned detected:false. The assumption-delta scan returned skipped (phase_unresolved: a quick task has no roadmap phase). No schema or ORM file is in scope. None of the three fires.

Scope decision (Claude's discretion, per the brief's "say plainly what still differs"): this plan changes the corner only, which is what the row reports. The probe also shows the border colour (ink against divider) and the background (none against the App background) differ. These are measured and reported, not changed. Changing them would be a look decision for Mark, and the field rule's padding shorthand would also take the chevron's room (see Task 2).
</planning_observations>
</context>

<tasks>

<task type="tracer">
  <name>Task 1: Measure the From batch menu, Why and the other menus in WebKit and Chrome before any edit</name>
  <files>(scratch only, nothing in the repo) "$S/measure.mjs", "$S/before.json", "$S/base", "$S/suite-before", "$S/dist-mtime", "$S/pid-4173"</files>
  <precondition>playwright-core exists at /Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs and Chrome at /Applications/Google Chrome.app/Contents/MacOS/Google Chrome (both present and launching at planning time)</precondition>
  <action>
This is the end-to-end measuring path the fix is proven through: scratch build, static server, both engines, the walk into the pen, computed styles. It runs before any edit, as the brief requires. It touches no repo file.

Setup. Set S="${TMPDIR%/}/sprinkles-261128-fav" and create it. Write `git rev-parse HEAD` to "$S/base". Run `npm --prefix app test` and save its last lines to "$S/suite-before". It must pass. If it does not, stop and report: a red suite at the start is not this task's. Write `stat -f %m app/dist/index.html` to "$S/dist-mtime". Write the PID from `lsof -nP -iTCP:4173 -sTCP:LISTEN -t` to "$S/pid-4173" (Mark's preview; never kill it, never connect to it).

Build. Run `npm --prefix app run build -- --outDir "$S/dist-before" --emptyOutDir`. Never write app/dist. Never start a dev or preview server. Run no build while another is running.

Write "$S/measure.mjs" (scratch, never in the repo). It imports chromium and webkit from the playwright-core path in the precondition, and startServers from .planning/phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs by absolute path. It has three commands.

`measure DIST OUT` makes four runs: webkit-fine, webkit-coarse, chrome-fine, chrome-coarse. Chrome is chromium.launch with the Chrome executablePath and headless true. Every run uses a viewport of 1366 x 1024. Coarse runs set hasTouch true and fine runs false. In every page, read matchMedia('(pointer: coarse)').matches and throw unless it equals the run's mode. Abort every request whose hostname is not 127.0.0.1. Each group below gets its own fresh context, so each one starts on an empty IndexedDB that seeds itself:
- Group pen. Do the walk recorded in planning_observations (olive-oil-ice-cream-v1, Record another, Churned, the first Save batch, wait for the URL change, the first Next version). Read fromBatch = select[aria-label="Cite a batch"], why = textarea[aria-label="Why"] and versionName = textarea[aria-label="Version name"]. For fromBatch, also record whether it is inside .notebook-field, .notebook-log and .notebook-ceremony__batch-fieldset (closest()).
- Group editor. Go to /notebook/new. Read style = select[aria-label="Style"] (in Setup; if Setup is not the open tab, open it by its tab). Open the picker with the first button whose name starts "Add ingredient". Read pickerCategory = the Category select inside the open picker (getByLabel('Category') scoped to the picker's .pick element).
- Group place. Go to /ingredients. Read placeCategory = getByLabel('Category').
If a control cannot be reached, record it as unreachable with the reason and go on. Do not guess at it.

For every control, read from getComputedStyle: the four border-*-radius longhands; border-top-width, border-top-style and border-top-color; the four paddings; font-family, font-size, line-height and color; background-color and background-image; min-height. Read width and height from getBoundingClientRect. For the four selects, also read the focus ring: call focus({ preventScroll: true }) on el.nextElementSibling (Select.jsx's .select-stop), read the select's outline-style, outline-width, outline-color and outline-offset, then blur. Write JSON keyed run, then control, then property.

`compare BEFORE AFTER` prints one line per value that differs, as "DIFF run control property before -> after". It then prints ONLY-RADIUS and exits 0 if and only if two things hold. First, the differing set is exactly the four border-*-radius longhands of fromBatch, in all four runs. Second, each of those after values equals why's border-top-left-radius in the same run's AFTER. Otherwise it prints UNEXPECTED and exits 1. After that, it prints a table for AFTER that sets fromBatch beside why and versionName for every property, in every run. That table is the "what still differs" list.

`premise FILE` exits 0 only if, in every run, fromBatch's border-top-left-radius is "0px" and why's is a px value above zero. Otherwise it prints the values and exits 1.

Run `node "$S/measure.mjs" measure "$S/dist-before" "$S/before.json"`, then `node "$S/measure.mjs" premise "$S/before.json"`. If the premise fails in either engine, stop: the cause is not the one the brief names. Report the numbers and do not edit CSS. No commit: nothing in the repo changed.
  </action>
  <verify>
    <automated>S="${TMPDIR%/}/sprinkles-261128-fav" && test -s "$S/base" && grep -q "passed" "$S/suite-before" && test -s "$S/dist-mtime" && node "$S/measure.mjs" premise "$S/before.json" && git status --short -- app > "$S/app-status-1" && test ! -s "$S/app-status-1"</automated>
  </verify>
  <done>"$S/before.json" holds four runs (webkit and chrome, fine and coarse, 1366 x 1024), each with fromBatch, why, versionName, style, pickerCategory and placeCategory, or a stated reason a control was unreachable. The premise holds in every run: fromBatch is 0px and why is above 0. `git status --short -- app` is empty [HEAD=empty EXPECT empty].</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Failing-first contract test, then the one radius rule for the From batch menu</name>
  <files>app/src/styles/notebook.test.js, app/src/styles/notebook.css</files>
  <behavior>
    - Test A (red at HEAD): a top-level rule (media undefined) exists whose selector is exactly `.notebook-ceremony__batch-fieldset .ink-field`, and its declaration list is exactly ['border-radius: var(--app-radius-control)']. Only the corner changes, so the select's chevron, padding, border colour and font stay as built.
    - Test B (guard, already green at HEAD): no media-scoped rule whose selector includes `.notebook-ceremony__batch-fieldset` declares border-radius, and no media-scoped rule whose selector includes `.notebook-field .ink-field` declares border-radius. So the menu and the field beside it take the same radius at every width, narrow ones included.
    - Existing: the `.notebook-field .ink-field, .notebook-field input, .notebook-field textarea` rule still declares border-radius: var(--app-radius-control) (line 706 test, unchanged).
  </behavior>
  <action>
RED. Add a new describe directly after the one at notebook.test.js line 703 ("the ceremony fields and actions share the App control radius"). Name it for the row: "the From batch menu takes the pen's control radius at every width (bug-p12-from-batch-menu-square-corners)". Give it tests A and B from the behavior block. Use a local declarationList helper written like the one at line 672 (split on ';', trim, drop empties), as each describe in this file keeps its own. Put a one-line comment in the describe giving the measured cause: the menu sits in fieldset.notebook-ceremony__batch-fieldset, outside label.notebook-field, and measured 0px against the Why's 10px in WebKit and Chrome at 1366. Run `npm --prefix app test -- src/styles/notebook.test.js` and save its output to "$S/red.txt". Test A must fail and every other test must pass, B included (B is a guard, not a red test; say so in the SUMMARY). Commit only app/src/styles/notebook.test.js, by explicit path, never -A. Message: "test: the From batch menu in the Next version pen takes the pen's control radius (bug-p12-from-batch-menu-square-corners)", then a blank line, then the two attribution lines: Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com> and Claude-Session: https://claude.ai/code/session_01VWwTRQuvQx3gVMUgbT3zon.

GREEN. In app/src/styles/notebook.css, directly after the `.notebook-ceremony__batch-fieldset` rule (lines 985-992), add one top-level rule. Its selector is `.notebook-ceremony__batch-fieldset .ink-field` and its single declaration is border-radius: var(--app-radius-control). Above it, write a short plain-English comment in the file's style. It says that the From batch menu sits in the fieldset, not in label.notebook-field, so `.notebook-field .ink-field` never reached it, and app.css's `.ink-field` and `button, select` left it square. It gives the measurement (0px against the Why's 10px, WebKit and Chrome at 1366), names bug-p12-from-batch-menu-square-corners and the one App control radius (sketch 011 decision 38 B), and notes that the rule is top-level, like the field's radius, so it holds at every width. Specificity: two classes (0,2,0) outrank app.css `.ink-field` (0,1,0) and `button, select` (0,0,1). No other rule sets this select's radius. The selector starts with ".notebook", so the file's scoping guard (notebook.test.js line 36) still holds.

Do not add the fieldset to the `.notebook-field .ink-field` selector list instead. That rule also sets the padding shorthand, the divider border, the App background, the font and the colour. At (0,2,0), its padding shorthand would override app.css `select.ink-field`'s padding-right (0,1,1) and take away the chevron's room. Only the corner was reported (see the scope decision in planning_observations).

Do not touch app/src/styles/app.css (the iPad ring rule `select:has(+ .select-stop:focus)` stays as is), app/src/ui/Select.jsx, app/src/ui/VersionRow.jsx, app/src/styles/tokens.css, or any rule for the Style or Category menus. No literal values: the one value read is the token.

Run `npm --prefix app test -- src/styles/notebook.test.js src/styles/tokens.test.js src/styles/binder.test.js`. All pass. tokens.test.js line 202 allows var(--app-radius-control) in every border-radius, and binder.test.js line 181 still finds `button, select` at 0. Commit only app/src/styles/notebook.css, by explicit path. Message: "fix: round the From batch menu's corners like the pen's other fields (bug-p12-from-batch-menu-square-corners)", then a blank line and the same two attribution lines.
  </action>
  <verify>
    <automated>S="${TMPDIR%/}/sprinkles-261128-fav" && grep -Eq "failed|FAIL" "$S/red.txt" && test "$(grep -cxF '.notebook-ceremony__batch-fieldset .ink-field {' app/src/styles/notebook.css)" = 1 && npm --prefix app test -- src/styles/notebook.test.js src/styles/tokens.test.js src/styles/binder.test.js</automated>
  </verify>
  <done>"$S/red.txt" shows test A failing at the red commit. `grep -cxF '.notebook-ceremony__batch-fieldset .ink-field {' app/src/styles/notebook.css` is 1 [HEAD=0 EXPECT==1]. The three style suites pass. Two commits exist, test then fix, each naming the row id and touching only its one file.</done>
</task>

<task type="auto">
  <name>Task 3: Re-measure after the fix, run the full gates, write the SUMMARY</name>
  <files>.planning/quick/261128-fav-from-batch-menu-square-corners-in-the-ne/261128-fav-SUMMARY.md</files>
  <action>
Re-measure. Run `npm --prefix app run build -- --outDir "$S/dist-after" --emptyOutDir` (this is also the build gate; app/dist is never written). Then run `node "$S/measure.mjs" measure "$S/dist-after" "$S/after.json"` and `node "$S/measure.mjs" compare "$S/before.json" "$S/after.json" > "$S/compare.txt"`. The compare must exit 0 and print ONLY-RADIUS. If it prints UNEXPECTED, read the DIFF lines. If the rule reached a control it should not, narrow the selector, re-run Task 2's suites, commit the correction with the same message form, and re-measure. Never accept a difference you cannot explain, and never edit the compare so that a difference passes.

Gates. Run `npm --prefix app test`. It must pass with 138 files and at least 4708 tests (4706 at HEAD plus the two new ones). `git diff --name-only "$(cat "$S/base")" HEAD -- app` must list exactly app/src/styles/notebook.css and app/src/styles/notebook.test.js. `git status --short -- app` must be empty. `stat -f %m app/dist/index.html` must equal "$S/dist-mtime". `lsof -nP -iTCP:4173 -sTCP:LISTEN -t` must still print the PID in "$S/pid-4173".

SUMMARY. Write .planning/quick/261128-fav-from-batch-menu-square-corners-in-the-ne/261128-fav-SUMMARY.md from the summary template, in plain English. It records:
- What changed: the one rule, the two tests (A red first, B a guard), and the commit hashes.
- Before: per run (webkit-fine, webkit-coarse, chrome-fine, chrome-coarse), a table of fromBatch, why and versionName with border-radius, border, padding, font-size, line-height, color, background, height and width. Also fromBatch's closest() results.
- After: the same table. Then the compare.txt DIFF lines and its ONLY-RADIUS line.
- What still differs: say plainly, per property, where the From batch menu and Why still disagree after the fix. The planning probe expects border colour (ink against divider) and background (none against the App background), plus padding and height. Give the measured values, not the expectation. Say these were left alone because the row reported only the corners, and that changing them is Mark's look to decide.
- The other three menus: Style, the picker's Category and the Ingredients place's Category, before and after, unchanged. State whether either Category menu is square (its measured radius). Neither was changed.
- Chevron and focus ring: fromBatch's background-image, padding-right and its outline while .select-stop has focus, the same before and after in both engines.
- Narrow widths: the new rule is top-level, as the .notebook-field .ink-field radius is, and test B guards that no media block sets either. So the menu and Why agree at every width. No phone-width measurement was made (phone work is deferred project-wide).
- Device: the line "Device-unverified: measured in Playwright WebKit and Chrome only; Mark's look on the iPad is what verifies the fix." Claim no device verification.
- For the orchestrator: the bug row bug-p12-from-batch-menu-square-corners and telling Mark are the orchestrator's job (the executor has no Mark's List access). It is a CSS-only change: no stored record changes. app/dist was not rebuilt.

Commit only the SUMMARY, by explicit path. Message: "docs: summary for the From batch menu's square corners (bug-p12-from-batch-menu-square-corners)", then a blank line and the same two attribution lines.
  </action>
  <verify>
    <automated>S="${TMPDIR%/}/sprinkles-261128-fav" && grep -qx 'ONLY-RADIUS' "$S/compare.txt" && npm --prefix app test && git diff --name-only "$(cat "$S/base")" HEAD -- app > "$S/app-diff" && test "$(sort "$S/app-diff" | tr '\n' ' ')" = "app/src/styles/notebook.css app/src/styles/notebook.test.js " && git status --short -- app > "$S/app-status" && test ! -s "$S/app-status" && test "$(stat -f %m app/dist/index.html)" = "$(cat "$S/dist-mtime")" && grep -q "Device-unverified" .planning/quick/261128-fav-from-batch-menu-square-corners-in-the-ne/261128-fav-SUMMARY.md</automated>
  </verify>
  <done>compare.txt prints ONLY-RADIUS: in all four runs only fromBatch's four corners moved, to Why's radius. The full suite passes with at least 4708 tests [HEAD=4706 EXPECT>=4708]. The app diff since BASE is exactly the two style files. app/dist and port 4173 are untouched. The SUMMARY holds the before and after tables, what still differs, the three other menus and whether each Category menu is square, and the Device-unverified line. It is committed.</done>
</task>

</tasks>

<threat_model>
No external API and no ORM schema is involved, so the API-coverage and schema-push checkpoints do not apply. The assumption-delta scan was skipped (no roadmap phase for a quick task).

## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| stylesheet to rendered controls | A CSS selector decides which controls a declaration reaches. A selector that is too broad changes controls the row never named. |
| measurement scripts to the host | Scratch scripts start browsers and a static server on the developer's machine, beside Mark's own preview on 4173. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261128-fav-01 | Tampering | the new notebook.css rule | low | mitigate | The selector is scoped to .notebook-ceremony__batch-fieldset and carries one declaration (test A pins the exact list). Task 3's compare fails unless the only changes in all four runs are fromBatch's four corners, so the Style and Category menus, Why and Version name are proven unchanged. |
| T-261128-fav-02 | Denial of service | the iPad focus ring and chevron on the menu | low | mitigate | app.css and Select.jsx are not touched (diff gate). The compare covers the select's outline while .select-stop has focus, its background-image and its padding-right, before and after, in both engines. |
| T-261128-fav-03 | Denial of service | Mark's preview on 4173 and app/dist | low | mitigate | Builds go to scratch outDirs. The server is 08-walk-server.mjs on an ephemeral 127.0.0.1 port, and no Vite server starts. Task 3 checks that app/dist/index.html's mtime and the 4173 PID are unchanged. Requests off 127.0.0.1 are aborted. |
| T-261128-fav-SC | Tampering | npm/pip/cargo installs | high | accept | No package is installed. The measurement uses the playwright-core copy already in the npx cache (used by the Phase 12 gate and 261123-ghh) and the installed Google Chrome. Neither is added to app/package.json. |
</threat_model>

<verification>
- Each task's automated command passes as written.
- git log shows the red test commit, the fix commit and the SUMMARY commit, in that order. Each is in English with a conventional prefix, names bug-p12-from-batch-menu-square-corners, and ends with the two attribution lines.
- `git show --stat` for the two app commits lists only app/src/styles/notebook.test.js and app/src/styles/notebook.css respectively.
- No Vite dev or preview server was started, port 4173 was not contacted, and app/dist is untouched.
- Nothing under .planning/phases, .planning/sketches or app/src/ui changed.
</verification>

<success_criteria>
- The From batch menu's corners match Why's in WebKit and Chrome at 1366, with fine and coarse pointers, and nothing else about any measured control moved.
- The fix is one token-reading declaration in one top-level rule, pinned by a test that failed first.
- Full suite and scratch build green.
- The SUMMARY says plainly what still differs, whether each Category menu is square, and that the fix is Device-unverified.
</success_criteria>

<output>
Create `.planning/quick/261128-fav-from-batch-menu-square-corners-in-the-ne/261128-fav-SUMMARY.md` when done, and commit it (Task 3).
</output>
