---
phase: quick-261130-log
plan: 01
quick_id: 261130-log
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/library/Button.css
  - app/src/ui/library/button-box-hold.test.js
  - .planning/quick/261130-log-library-button-and-word-keep-their-size-/261130-log-tap-probe.mjs
autonomous: true
requirements:
  - bug-p13-press-changes-size

estimate:
  tokens: 50000
  raw_tokens: 50000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "Mark's List bug-p13-press-changes-size, answer fix: on a device without hover, a library Button keeps its rest box after a tap. In Playwright WebKit at 1366 x 1024 with touch (hover: none, pointer: coarse), a tap on the live Filled Send now, the live Outline Send now and the live Word Clear on /components leaves each one's width, height, padding and border width as they were at rest, and the next section below does not move. Before the fix the same tap made Filled and Outline 26px narrower (padding 6, border 2) and the Word 12px taller (padding 6)."
    - "On that device a lingering :hover takes no desktop hover look either: after the tap, each one's background, border colour, label colour and underline thickness equal its rest values."
    - "On a device with hover, hover and pressed look exactly as sketch 018 draws them (decision 9): the board engine run from a detached worktree of d644076d, against this build, prints BOARD PASS 103 cells, 19 live and three PASS coverage lines."
    - "app.css is not changed and no existing destination moves: git diff of app/src/styles is empty, and the routes, unchanged and walk steps print ROUTES PASS 11, UNCHANGED PASS and WALK PASS."
    - "The library's port rule stands: no :hover rule sits outside a top-level @media (hover: hover) block in any library stylesheet, and the fix adds no media block. library-source.test.js passes unchanged, and the Button.css diff only adds lines."
    - "A CSS-source test fails at HEAD and passes after the change. It proves that every library hover rule that sets padding or a border width belongs to a component whose rest padding and rest border width are restated outside any media query, with no state in the selector, at a specificity above app.css's button:hover (0,1,1). Every state rule that draws a box other than rest still outranks that restatement."
    - "Mark's app/dist and his preview on port 4173 are untouched, no Playwright process is left running, and the temporary worktree is removed. Every result is Playwright WebKit or Node. Nothing is device-verified."
  artifacts:
    - path: app/src/ui/library/Button.css
      provides: "The rest-box hold for Filled and Outline (a new two-class rule with no state) and the Word's rest padding on its existing two-class rule"
      contains: ".sc-btn.sc-btn {"
    - path: app/src/ui/library/button-box-hold.test.js
      provides: "Node-environment CSS-source test: the holds exist, outrank button:hover, cover every box-touching library hover rule, and stay below every drawn state"
      contains: "button:hover"
    - path: .planning/quick/261130-log-library-button-and-word-keep-their-size-/261130-log-tap-probe.mjs
      provides: "WebKit probe at 1366 with touch: rest against after-tap on btn-filled, btn-outline and word-clear, with a self-test that removes the holds and must see the shrink"
      contains: "TAPHOLD"
  key_links:
    - from: app/src/ui/library/Button.css
      to: app/src/styles/app.css
      via: ".sc-btn.sc-btn (0,2,0) and .sc-link.sc-link--word (0,2,0) restate the rest box above app.css's unscoped button:hover (0,1,1), with no :hover in either selector"
    - from: app/src/ui/library/button-box-hold.test.js
      to: app/src/styles/css-source.js
      via: "readAllRules reads Button.css, TextLink.css, every library stylesheet and app.css as text, with each rule's media condition"
    - from: .planning/quick/261130-log-library-button-and-word-keep-their-size-/261130-log-tap-probe.mjs
      to: app/src/ui/ComponentsActions.jsx
      via: "The live elements [data-live=btn-filled], [data-live=btn-outline] and [data-live=word-clear], which have no onClick, so a tap changes nothing but the hover state"
---

<objective>
Fix Mark's List bug-p13-press-changes-size (answer "fix"). On the iPad, a library Button (Filled, Outline or the Word) must keep its rest box when Safari leaves :hover on it after a tap. Every drawn state stays as sketch 018 draws it, and app.css does not change.

Purpose: a tap on a button must not shrink the button or push the content below it down.
Output: one new rule and one added declaration in app/src/ui/library/Button.css, a CSS-source test, and a WebKit tap probe kept in the task folder. Everything goes in one commit.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md
@app/src/ui/library/Button.css

Facts established while planning, at HEAD 5fa49da0. The executor does not need to rediscover them.

The cause, as measured in the simulator (log: .planning/quick/261130-log-library-button-and-word-keep-their-size-/261130-log-sim-press-log.ndjson):
- app.css lines 83-87 hold `button:hover, select:hover`, which sets border-width var(--rule-hover) and padding var(--gap-xs). The rule sits outside any media query, at specificity (0,1,1).
- The rest rules .sc-btn (Button.css) and .sc-link (TextLink.css) have one class each, (0,1,0), so they lose to that rule. The library restates the box on hover only inside @media (hover: hover). On the iPad that media query does not match, but Safari keeps :hover on a control after a tap, so app.css's rule wins until the next tap elsewhere.

The fix chosen, and why. The orchestrator offered two options:
- (a) Move the hover restatements out of the media query.
- (b) Add a @media (hover: none) rule.

Neither is used. Both fail an existing Phase 13 port rule: library-source.test.js, rule 'hover only inside @media (hover: hover)', reports any rule naming :hover whose media is not exactly (hover: hover). That covers both (a) and (b). Either option would mean rewriting that rule.

The fix restates the rest box outside any media query with no state in the selector, at two class-level parts:
- Filled and Outline: a new rule .sc-btn.sc-btn.
- The Word: its existing rule .sc-link.sc-link--word.

At (0,2,0) these outrank button:hover in every state, on every device, whatever the hover and pointer media queries report (an iPad with a trackpad included). The port rule needs no change. It is the app's own answer to this same app.css rule (notebook.css after quick 261004-ly5 and shell.css after quick 261005-w3j), without the :hover.

The specificity map after the fix (Button.css unless named):
- .sc-btn (0,1,0) is the rest. app.css button:hover is (0,1,1). The hold .sc-btn.sc-btn is (0,2,0).
- Filled hover .sc-btn:hover, inside the media query, and .sc-btn[data-state="hover"] are (0,2,0). They restate the same values as the hold, so the tie draws nothing different.
- Outline hover, inside the media query, and Outline [data-state="hover"] are (0,3,0). Filled pressed and busy are (0,3,0) and Outline pressed and busy (0,4,0). Each still draws its own box above the hold.
- The Word: .sc-link (TextLink.css, (0,1,0)) has padding 0 var(--app-pad-word) and border none. The rule .sc-link.sc-link--word (0,2,0) takes the padding. The Word's hover and [data-state="hover"] rules are (0,3,0) and its pressed rules (0,4,0). All three already restate the same padding.
- In TextLink.css, the (0,2,0) rules that set padding are .sc-link--inline and [data-look="sheet"]. Neither ever lands on a Word, because Button.jsx gives the Word exactly "sc-ring sc-link sc-link--word".

Measured while planning, in Playwright WebKit (app/node_modules/playwright-core 1.63.0), 1366 x 1024, on a blank page carrying the real tokens.css, app.css, base.css, TextLink.css and Button.css:
- A context with hasTouch: true matches (hover: none) and (pointer: coarse). Adding isMobile changes nothing.
- page.tap() leaves the hover rules applied to the tapped button, as the iPad does.
- Without the fix, Filled and Outline went from 110.70 x 44 to 84.70 x 44 (padding 6px, border 2px), and the Word from 43.64 x 18.19 to 47.64 x 30.19. The widths differ from the simulator's 107.94 because of fonts; the 26px loss is the same.
- With the two holds added, all three were unchanged after the tap, with rest colours and a 1px underline.
- In a hasTouch: false context, hover still drew the boards' looks: Filled at rgb(19, 110, 208), Outline with a 2px border and 11px 19px padding, the Word's underline at 1.5px.
- Element.matches(':hover') returned false in WebKit even while the hover rules applied. The probe must read computed style, never matches(':hover').

/components: the live Buttons btn-filled and btn-outline ("Send now") and word-clear ("Clear") are in app/src/ui/ComponentsActions.jsx. None has an onClick, so a tap does nothing but leave :hover. The Bar status item is an a element, which button:hover does not reach. Leave it alone.

The gate:
- 13-check.sh runs suite, frozen, build, board, routes, unchanged and walk. It stops at the board step with BOARD FAIL 93 lines, because ccfc43e6 redrew the sketch 018 boards for decisions 34 and 35, which are not built yet.
- From d644076d to HEAD, 13-board-check.mjs and its three spec files are unchanged. The four board HTML files, the README and 13-tab-walk.mjs (by quick 261130-l60) changed.
- The board engine resolves each board against its own location (REPO_ROOT is three folders up from the script). So running d644076d's copy from a detached worktree measures this build against the approved d644076d boards. Quick 261130-l61 did the same and got BOARD PASS 103 cells, 19 live.
- The worktree has no node_modules. Pass PLAYWRIGHT_CORE as the main checkout's app/node_modules/playwright-core/index.mjs.
- Run routes, unchanged and walk from the main checkout. The walk changed after d644076d.
- 13-unchanged-check.mjs allows any added or modified file under app/src/ui/library/ and any test file.

Environment:
- TMPDIR ends in a slash. Write every scratch path as ${TMPDIR%/}/...
- Mark's vite preview listens on port 4173 (node pid 67750 at planning time). app/dist is gitignored and is his.
- git status has other people's uncommitted work: .impeccable/config.json, .planning/STATE-ARCHIVE.md, .planning/state.json and several .review-diagnostics folders. Never stage them.

The next change (sketch 018 decisions 34 and 35) will edit the Outline pressed and busy rule's label colour, and the Word's ::after hit area and position: relative. Leave those lines and their comments exactly as they are, so that change applies cleanly on top of this one.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: A CSS-source test that fails at HEAD, then the two rest-box holds in Button.css</name>
  <files>app/src/ui/library/button-box-hold.test.js, app/src/ui/library/Button.css</files>
  <read_first>
    - app/src/ui/library/Button.css (whole file)
    - app/src/ui/library/TextLink.css lines 1-30 (the .sc-link rest rule)
    - app/src/ui/library/library-source.test.js lines 1-70 (the imports, declarationsOf, splitOutside and partsOf, and the port rule 'hover only inside @media (hover: hover)')
    - app/src/styles/css-source.js lines 80-125 (readAllRules returns selector, declarations and media for each rule)
    - app/src/styles/app.css lines 64-87 (the button and button:hover rules; read only)
  </read_first>
  <behavior>
    - Threat test: app.css has a rule outside any media query whose selector list includes the part button:hover. It declares padding and border-width, and the specificity the test computes for that part is [0,1,1]. This passes at HEAD. Later tests compare against the computed value, never a typed (0,1,1).
    - Filled and Outline hold (RED at HEAD): Button.css has a rule outside any media query with a selector part made only of the .sc-btn class, repeated. That part names no state (no colon, no attribute selector). Its specificity is above button:hover's. Its border-width equals the width token of .sc-btn's border shorthand (var(--app-rule-row)), and its padding equals .sc-btn's padding (var(--gap-s) var(--gap-m)). Both rest values are read from the .sc-btn rule, not typed. At HEAD only .sc-btn (0,1,0) exists, so the test fails.
    - Word hold (RED at HEAD): Button.css has a rule outside any media query with a selector part made only of .sc-link and .sc-link--word, and including .sc-link--word. It names no state, its specificity is above button:hover's, and its padding equals the padding of TextLink.css's .sc-link rule (0 var(--app-pad-word)). That .sc-link rule's border is none, so app.css's border-width draws nothing on the Word. At HEAD, .sc-link.sc-link--word declares no padding, so the test fails.
    - Coverage: in every stylesheet in app/src/ui/library/, a rule whose selector names :hover and which declares padding, border-width or border names .sc-btn or .sc-link--word, so one of the two holds covers it. This passes at HEAD and catches a future box-changing hover on another component.
    - Drawn states stay above the hold: in Button.css, in any media, a selector part that names a state (:hover, :active, [data-state=...] or [data-busy]) and belongs to a component, where its rule declares a border-width or padding different from that component's rest value, has a specificity above that component's hold part. Examples are the Outline hover and Outline pressed parts. RED at HEAD, because there is no hold to compare with. It must report the offending part by text.
  </behavior>
  <action>
RED first. Create app/src/ui/library/button-box-hold.test.js as a plain .js test. vitest.config.js defaults to the node environment, so add no environment docblock.

The header comment, in plain English, says:
- It guards Mark's List bug-p13-press-changes-size: on the iPad, Safari keeps :hover on a button after a tap, and app.css's button:hover is not inside a hover media query.
- Node cannot evaluate :hover, so the test reads the CSS as text through readAllRules, as library-source.test.js does.
- The board check and the task's WebKit tap probe measure the rendered boxes.

Write three small local helpers:
- A declarations parser shaped like library-source.test.js's declarationsOf. Collapse whitespace in values.
- A comma split of a selector into parts, outside parentheses and brackets.
- A specificity function for one part. It returns [ids, class-level, types]. Class-level counts classes, attribute selectors and pseudo-classes. Pseudo-elements (a double colon) count for nothing. Types are the element names that lead a compound. Compare results lexicographically.

Do not import helpers from library-source.test.js; it exports nothing. Read the files with readFileSync, using paths built from import.meta.url as library-source.test.js does. Write the five tests in the behavior block with plain English titles. Run the file and confirm that the Filled and Outline hold, the Word hold and the drawn-states tests fail at HEAD, before touching Button.css.

GREEN, in app/src/ui/library/Button.css only:
- Add a new rule directly after the .sc-btn rest rule and before the comment "Filled: hover is a darker blue". Its selector is .sc-btn.sc-btn. It has exactly two declarations: border-width: var(--app-rule-row) and padding: var(--gap-s) var(--gap-m).
- Put a comment above that rule. In plain words it says:
  - this rule holds the rest box on every device;
  - app.css's button:hover is not inside a hover media query, and on the iPad Safari keeps :hover on a button after a tap, while this file's hover rules apply only under (hover: hover);
  - two class-level parts outrank button:hover in every state, and the Outline's hover and every pressed and busy rule (three and four parts) still draw their own box above it;
  - it answers Mark's List bug-p13-press-changes-size.
  Describe the declarations in words. Do not copy a declaration into the comment.
- In the existing .sc-link.sc-link--word rule (position: relative and min-height: auto), add one declaration after min-height: auto: padding: 0 var(--app-pad-word).
- Add a short comment of its own between the existing comment block and that rule. Do not extend the existing block, because that would edit its closing line. It says the padding holds the Word's rest padding on every device against app.css's button:hover, for the same reason. Do not copy the declaration into the comment.
- The Button.css diff only adds lines. No existing line changes; the verify line checks this.

Do not do any of these:
- Edit app.css or any file other than these two.
- Move, remove or reword an existing hover, [data-state], pressed or busy rule, the file's header comment, or any other existing comment.
- Touch the Outline pressed and busy rule. Decision 34 is next.
- Touch the ::after hit area or position: relative. Decision 35 is next.
- Add a rule naming :hover outside @media (hover: hover), or any @media (hover: none) block. Both break library-source.test.js's port rule.
- Use a literal value. Every value is a token, as now.

Run the verify command. If library-source.test.js fails, the change broke a port rule. Fix the change, never that test. Do not commit yet: the item commits once, in Task 3.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/library/button-box-hold.test.js src/ui/library/library-source.test.js src/ui/library/Button.test.jsx && test "$(grep -cE '^\.sc-btn\.sc-btn \{$' app/src/ui/library/Button.css)" -ge 1 && test "$(grep -c 'padding: 0 var(--app-pad-word);' app/src/ui/library/Button.css)" -ge 4 && NS="$(git diff --numstat -- app/src/ui/library/Button.css)" && test "$(printf '%s' "$NS" | cut -f2)" = 0 && git diff --quiet -- app/src/styles</automated>
    Gates:
    - the hold's selector line in Button.css [HEAD=0 EXPECT>=1];
    - the Word's padding declaration in Button.css [HEAD=3 EXPECT>=4];
    - deleted lines in the Button.css diff [HEAD=absent EXPECT==0]. At HEAD there is no diff, so the gate fails until the additions land, and any edit to an existing line also fails it.
    - The app/src/styles diff check is a guard that holds at HEAD by design. app.css must not change.
  </verify>
  <done>Three of the new tests fail at HEAD; the threat and coverage tests pass at HEAD. After the change all five pass, and library-source.test.js and Button.test.jsx still pass. The Button.css diff only adds lines: the new commented .sc-btn.sc-btn rule, the Word's padding line and the Word's new comment. Every gate holds.</done>
</task>

<task type="auto">
  <name>Task 2: In WebKit at 1366 with touch, a tap leaves Filled, Outline and the Word at rest</name>
  <files>.planning/quick/261130-log-library-button-and-word-keep-their-size-/261130-log-tap-probe.mjs</files>
  <read_first>
    - .planning/phases/13-the-component-library/13-board-check.mjs lines 1-92 (the PROBE_DIST and app/dist guards and how playwright-core is loaded) and lines 309-372 (newContext with the off-origin abort, frames, barrier, finish, openApp)
    - .planning/milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs lines 75-97 (startServers takes appRoot and returns appUrl and close)
    - app/src/ui/ComponentsActions.jsx lines 100-108 and 360-400 (the three live Buttons)
  </read_first>
  <action>
Before anything else, record Mark's state into ${TMPDIR%/}/log-mark-before.txt:
- the output of lsof -nP -iTCP:4173 -sTCP:LISTEN;
- the output of stat -f %m app/dist/index.html;
- the output of pgrep -fl playwright.

Write the probe at .planning/quick/261130-log-library-button-and-word-keep-their-size-/261130-log-tap-probe.mjs. It is an ES module modelled on 13-board-check.mjs, with a header comment saying what it does and that WebKit is not the iPad. It does the following:
- REPO_ROOT is three folders up from the script's folder.
- It imports startServers from REPO_ROOT's .planning/milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs. It loads webkit with a dynamic import through pathToFileURL, from process.env.PLAYWRIGHT_CORE or else REPO_ROOT's app/node_modules/playwright-core/index.mjs.
- PROBE_DIST is required and passed through path.resolve. Copy the board check's guards: refuse app/dist by path and realpath, and require index.html. On a failed guard it prints a line starting FAIL and exits 1.
- It serves PROBE_DIST with startServers({ appRoot }). It launches WebKit with one context: viewport 1366 x 1024, hasTouch true, deviceScaleFactor 1, serviceWorkers block, and the board check's route that aborts every request off the app origin except file, data and blob.
- It opens appUrl/components and waits as the board check's barrier does: .cp-page present and no .app-boot, at most 15 s, then document.fonts.ready, then two animation frames.
- If (hover: none) or (pointer: coarse) does not match, it prints FAIL context and exits 1.
- The targets are [data-live="btn-filled"], [data-live="btn-outline"] and [data-live="word-clear"]. Each must match exactly one element; otherwise it prints FAIL.
- One reading of a target, taken in the page, holds:
  - its bounding width and height;
  - the computed padding-top, padding-right, padding-bottom and padding-left;
  - border-top-width and border-left-width;
  - background-color, border-top-color and color;
  - text-decoration-thickness;
  - "below": the top, in page coordinates (rect top plus scrollY), of the next element sibling of the target's closest section, or null.
- For each target in turn:
  1. Move the mouse to 0,0 and wait two frames.
  2. Take the rest reading.
  3. page.tap() the target and wait two frames.
  4. Take the after reading.
  5. Compare field by field: numbers within 0.01, strings exactly.
  6. Print PASS tap ID held WxH, or one line per field that differs: FAIL tap ID FIELD rest=VALUE after=VALUE.
  Never use matches(':hover').
- With --selftest, after the main run:
  1. Reload the page and wait again.
  2. Walk every stylesheet's rules, recursing into grouping rules.
  3. For each style rule whose selectorText, split on commas and trimmed, has the part exactly .sc-btn.sc-btn, remove its padding and border-width properties.
  4. For each whose parts include exactly .sc-link.sc-link--word, remove its padding property.
  5. Count both kinds. If either count is 0, print FAIL selftest hold not found in the build.
  6. Run the same per-target routine with its FAIL lines held back. A target with at least one differing field prints PASS selftest ID bites; a target with none prints FAIL selftest ID blind.
- It always closes the browser and the servers, in a finally block. The last line is TAPHOLD PASS 3 when no FAIL line was printed; otherwise it is TAPHOLD FAIL followed by the number of FAIL lines, and the probe exits 1.

Build the current tree into a scratch folder of this task's own: npm --prefix app run build -- --outDir "${TMPDIR%/}/sprinkles-log/dist" --emptyOutDir. Never build without --outDir. Never start vite or a preview server, and never touch port 4173.

Run the probe with --selftest against that build, as in the verify line.
- If a tap FAIL appears, the fix in Task 1 is not reaching the build. Read the built CSS under the scratch dist for the .sc-btn.sc-btn rule before changing anything, and fix it under Task 1's rules.
- If FAIL selftest hold not found appears, the build wrote the selectors in another form. Read the built CSS and match its form in the probe's self-test. Never weaken the main comparison.

Do not commit yet.
  </action>
  <verify>
    <automated>npm --prefix app run build -- --outDir "${TMPDIR%/}/sprinkles-log/dist" --emptyOutDir > "${TMPDIR%/}/log-build.txt" 2>&1 && PROBE_DIST="${TMPDIR%/}/sprinkles-log/dist" node .planning/quick/261130-log-library-button-and-word-keep-their-size-/261130-log-tap-probe.mjs --selftest > "${TMPDIR%/}/log-tap.txt" 2>&1 && tail -n 1 "${TMPDIR%/}/log-tap.txt" | grep -qx 'TAPHOLD PASS 3' && test "$(grep -c '^PASS tap ' "${TMPDIR%/}/log-tap.txt")" -ge 3 && test "$(grep -c '^PASS selftest ' "${TMPDIR%/}/log-tap.txt")" -ge 3</automated>
    Gates: PASS tap lines [HEAD=0 EXPECT>=3]; PASS selftest lines [HEAD=0 EXPECT>=3]; last line TAPHOLD PASS 3. The probe does not exist at HEAD.
  </verify>
  <done>The probe exists. Against the fixed build it prints PASS tap for btn-filled, btn-outline and word-clear, PASS selftest ... bites for all three (so it can see the shrink), and ends with TAPHOLD PASS 3. Mark's state before the run is recorded in ${TMPDIR%/}/log-mark-before.txt.</done>
</task>

<task type="auto">
  <name>Task 3: Full suite, the Phase 13 gate with the d644076d boards, Mark's state, one commit</name>
  <files>app/src/ui/library/Button.css, app/src/ui/library/button-box-hold.test.js, .planning/quick/261130-log-library-button-and-word-keep-their-size-/261130-log-tap-probe.mjs</files>
  <read_first>
    - .planning/phases/13-the-component-library/13-check.sh (whole file: the steps, the scratch folder ${TMPDIR%/}/sprinkles-13 and each step's command)
    - .planning/quick/261130-l61-escape-closes-the-in-place-choice-mark-s-list-decide-p13-in/261130-l61-SUMMARY.md, section "Gate results"
  </read_first>
  <precondition>git cat-file -e 'd644076d^{commit}' succeeds, and git worktree list shows only the main checkout.</precondition>
  <action>
Run the gate in this order. Keep each step's output in a file under ${TMPDIR%/} and read only its PASS, FAIL and last lines.

1. Run npm --prefix app test > "${TMPDIR%/}/log-suite.txt" 2>&1. Every test must pass.

2. Run sh .planning/phases/13-the-component-library/13-check.sh > "${TMPDIR%/}/log-check.txt" 2>&1. It is expected to exit 1 at the board step, so do not chain it with &&.
   - Check that log-check.txt shows the suite passed and holds the line PASS frozen 50 entries match d640fb72.
   - Check that ${TMPDIR%/}/sprinkles-13/dist-check/index.html exists.
   - Check that log-check.txt holds a BOARD FAIL line. Note its count; the known count is 93.
   - If the count is not 93, compare its FAIL lines with step 3's output and report the difference in the SUMMARY. Every FAIL against the redrawn boards must be of the known kinds from decisions 34 and 35: Outline pressed and busy colours, link cells and thickness, hit areas, Entry row cell coverage, and selftest live link-* blind.
   - A failure in suite, frozen or build is a real failure. Fix it under Task 1's rules.

3. The board against the approved boards:
   - git worktree add --detach "${TMPDIR%/}/log-wt-d644" d644076d.
   - From the repo root, run node on the worktree's copy of 13-board-check.mjs, with these environment variables:
     - PROBE_DIST="${TMPDIR%/}/sprinkles-13/dist-check";
     - PLAYWRIGHT_CORE set to the absolute path of this checkout's app/node_modules/playwright-core/index.mjs.
   - Pass these arguments, in order:
     - the worktree's 13-board-actions.mjs, 13-board-pieces.mjs and 13-board-sheet.mjs, all from its .planning/phases/13-the-component-library/;
     - --selftest --complete --evidence "${TMPDIR%/}/log-evidence".
   - Redirect the output to "${TMPDIR%/}/log-board-d644.txt".
   - It must end BOARD PASS 103 cells, 19 live and hold three PASS coverage lines.
   - Then run git worktree remove --force "${TMPDIR%/}/log-wt-d644" and git worktree prune, even if the run failed. Check that git worktree list shows only the main checkout.
   - If a live btn-, word- or Button cell fails, the hold flattened a drawn state. Fix it under Task 1's rules and repeat from step 2.

4. Run the remaining steps from the main checkout against the same build, with PROBE_DIST="${TMPDIR%/}/sprinkles-13/dist-check" set:
   - node .planning/phases/13-the-component-library/13-route-shots.mjs compare .planning/phases/13-the-component-library/13-baseline.json --shots "${TMPDIR%/}/sprinkles-13/shots-end" > "${TMPDIR%/}/log-routes.txt" 2>&1. It must print ROUTES PASS 11.
   - node .planning/phases/13-the-component-library/13-unchanged-check.mjs > "${TMPDIR%/}/log-unchanged.txt" 2>&1. It must print a line starting UNCHANGED PASS.
   - node .planning/phases/13-the-component-library/13-tab-walk.mjs > "${TMPDIR%/}/log-walk.txt" 2>&1. It must print a line starting WALK PASS.
   - The Task 2 probe with --selftest, against this build, into "${TMPDIR%/}/log-tap-gate.txt". Its last line must be TAPHOLD PASS 3.

5. Repeat the three readings in ${TMPDIR%/}/log-mark-before.txt:
   - The lsof line and the app/dist mtime must equal the recorded ones.
   - pgrep -fl playwright must show no process that was not there before. If a gate script left one, kill that pid only.

6. Commit:
   - Stage exactly these three files, by name: app/src/ui/library/Button.css, app/src/ui/library/button-box-hold.test.js and .planning/quick/261130-log-library-button-and-word-keep-their-size-/261130-log-tap-probe.mjs.
   - Never use git add -A or git add with a dot. Others' uncommitted files are listed in the context section, and the task folder's PLAN, SUMMARY and ndjson log belong to the orchestrator's docs commit.
   - Check that git diff --cached --name-only lists exactly the three files.
   - Write the subject in plain English with no persona. For example: A library button keeps its size after a tap on the iPad.
   - In the body, name Mark's List bug-p13-press-changes-size and give the cause in one sentence (app.css's button:hover is not limited to hover devices, and Safari keeps :hover after a tap). Say what the fix is: the rest box restated outside any media query at two class-level parts, with no hover look on a device without hover and no drawn state changed. Say that it is measured in Playwright WebKit and not device-verified.
   - End the message with exactly these two lines:
     Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
     Claude-Session: https://claude.ai/code/session_01VWwTRPmxA6KzBdXmAEEEUc
   - Do not push.

In the SUMMARY, report:
- the fix chosen and why (a) and (b) were not used (the library-source.test.js port rule);
- the RED failures seen at HEAD;
- the probe's numbers;
- the HEAD-board BOARD FAIL count and the d644076d BOARD PASS line, and ROUTES, UNCHANGED and WALK;
- Mark's state before and after;
- that nothing was checked on the iPad, so the fix is not device-verified, and that the executor opened or closed no Mark's List row (it has no ArtifactData), so the orchestrator handles bug-p13-press-changes-size.
  </action>
  <verify>
    <automated>grep -Eq 'Tests +[0-9]+ passed' "${TMPDIR%/}/log-suite.txt" && ! grep -Eq '[0-9]+ failed' "${TMPDIR%/}/log-suite.txt" && grep -qx 'PASS frozen 50 entries match d640fb72' "${TMPDIR%/}/log-check.txt" && tail -n 1 "${TMPDIR%/}/log-board-d644.txt" | grep -qx 'BOARD PASS 103 cells, 19 live' && test "$(grep -c '^PASS coverage' "${TMPDIR%/}/log-board-d644.txt")" -ge 3 && grep -qx 'ROUTES PASS 11' "${TMPDIR%/}/log-routes.txt" && grep -q '^UNCHANGED PASS ' "${TMPDIR%/}/log-unchanged.txt" && grep -q '^WALK PASS ' "${TMPDIR%/}/log-walk.txt" && tail -n 1 "${TMPDIR%/}/log-tap-gate.txt" | grep -qx 'TAPHOLD PASS 3' && WT="$(git worktree list)" && test "$(printf '%s\n' "$WT" | wc -l | tr -d ' ')" -eq 1 && C="$(git log -1 --format=%H -- app/src/ui/library/button-box-hold.test.js)" && test -n "$C" && git diff --quiet "$C^" "$C" -- app/src/styles && FILES="$(git show --name-only --format= "$C")" && test "$(printf '%s\n' "$FILES" | LC_ALL=C sort | tr '\n' ' ')" = ".planning/quick/261130-log-library-button-and-word-keep-their-size-/261130-log-tap-probe.mjs app/src/ui/library/Button.css app/src/ui/library/button-box-hold.test.js "</automated>
    The commit is pinned as C, the commit that added button-box-hold.test.js, never a relative HEAD anchor.
  </verify>
  <done>The full suite passes. 13-check.sh passes suite, frozen and build, and stops at the known board failure. The d644076d board run ends BOARD PASS 103 cells, 19 live. ROUTES PASS 11, UNCHANGED PASS, WALK PASS and TAPHOLD PASS 3 all hold. The worktree is gone. The 4173 listener and the app/dist mtime are unchanged and no new Playwright process is running. One commit holds exactly the three files, and git status shows none of them modified afterwards.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| app.css → library Buttons | An unscoped rule from the existing app's binder reaches every button element, the library's included |
| executor → Mark's workspace | Builds, browsers, a temporary git worktree and a commit run beside Mark's preview, his app/dist and other people's uncommitted files |
| probe server → network | The probe and the gate serve a scratch build on 127.0.0.1 and drive WebKit |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261130-log-01 | Tampering | Button.css hold flattening a drawn state (Outline hover 2px, any pressed or busy look) | medium | mitigate | The drawn-states test requires every state part that draws a box other than rest to outrank the hold. The d644076d board run (stills in a touch context, live hover, pressed and focus in a hover context, self-tests) must print BOARD PASS 103 cells, 19 live |
| T-261130-log-02 | Tampering | Existing destinations via app.css | medium | mitigate | No edit to app/src/styles (git diff gate). ROUTES PASS 11 and UNCHANGED PASS |
| T-261130-log-03 | Denial of service | Mark's preview on 4173 and his app/dist | medium | mitigate | Builds go only to ${TMPDIR%/}/sprinkles-log and ${TMPDIR%/}/sprinkles-13 with --outDir. No vite or preview start. The probe refuses app/dist. lsof on 4173 and the app/dist mtime are compared before and after |
| T-261130-log-04 | Tampering | git index and worktrees (others' uncommitted work) | medium | mitigate | Stage three files by name and check git diff --cached --name-only. Never git add -A or a dot. Remove and prune the d644076d worktree and check git worktree list has one entry. Do not push |
| T-261130-log-05 | Information disclosure | Probe and gate servers | low | mitigate | startServers binds 127.0.0.1 on an ephemeral port only. Every request off the app origin is aborted in the WebKit context |
| T-261130-log-SC | Tampering | npm/pip/cargo installs | low | accept | No package-manager install in this plan. Playwright is the existing playwright-core 1.63.0 devDependency the gate already uses |
</threat_model>

<verification>
- npm --prefix app test -- src/ui/library/button-box-hold.test.js src/ui/library/library-source.test.js src/ui/library/Button.test.jsx passes, and the new file's hold tests failed at HEAD.
- npm --prefix app test passes in full.
- The tap probe ends TAPHOLD PASS 3, with three PASS selftest ... bites lines.
- The d644076d board run ends BOARD PASS 103 cells, 19 live. ROUTES PASS 11, UNCHANGED PASS and WALK PASS hold.
- app/src/styles is unchanged. Port 4173's listener and app/dist are as they were, no browser is left running, and the worktree is removed.
</verification>

<success_criteria>
- After a tap, on a device without hover, Filled, Outline and the Word keep their rest box and their rest look; the content below stays put.
- On a device with hover, hover and pressed are as sketch 018 draws them. app.css and every existing destination are unchanged.
- The library port rule stands unchanged.
- One commit of three files, in plain English, not pushed. The fix is not device-verified: Mark's iPad check is the orchestrator's to raise.
</success_criteria>

<output>
Create `.planning/quick/261130-log-library-button-and-word-keep-their-size-/261130-log-SUMMARY.md` when done
</output>
