---
phase: quick-261214-rnz
plan: 01
quick_id: 261214-rnz
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/PrivacyPage.test.jsx
  - app/src/ui/PrivacyPage.jsx
  - .planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md
autonomous: true
requirements:
  - decide-privacy-tools-words-go

must_haves:
  truths:
    - "In a Safari tab on the iPad, the policy page's Home Screen advice reads at step 1 'Export. In this Safari tab, tap Export in the bar, or in Tools when the window is narrower.' and at step 3 'Import. Open Sprinkles from the Home Screen, tap Import in the bar, or in Tools when the window is narrower, and choose the file you exported.': the two sentences Mark chose on decide-privacy-tools-words-go and sketch 020's R3_Privacy draws"
    - "No other word on the page changes: the advice's title, sentence, leads, step 2, closing, clearing and narrow-window sentences, the iPhone advice, the storage line, the date line 'Changed 3 Dec 2026' and every section stay as they were"
    - "The words-that-ship record in 15-SPIKE.md carries the same two sentences and nothing else in its json changes; the test's literal equals the record (WORDS MATCH)"
    - "15-policy-conform.mjs --selftest, in Playwright WebKit and Chrome, ends CONFORM PASS with no step NOTE line, because the record now equals the board; on the item's base it ended CONFORM FAIL 2 lines"
    - "16-copy-conform.mjs ends with the same CONFORM PASS line before and after, and its 'policy no Home Screen advice' guard passes in both engines"
    - "The full app suite passes, with the same test count as at the item's base"
  artifacts:
    - path: app/src/ui/PrivacyPage.jsx
      provides: "ADVICE.ipad.steps[0] and [2] in the new words"
      contains: "or in Tools when the window is narrower"
    - path: app/src/ui/PrivacyPage.test.jsx
      provides: "the ADVICE_WORDS literal with the new step 1 and 3 sentences, and the before-the-copy negative assertion on the new step 1"
      contains: "or in Tools when the window is narrower"
    - path: .planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md
      provides: "the words-that-ship json with the new step 1 and 3 sentences, which 15-policy-conform.mjs reads"
      contains: "or in Tools when the window is narrower"
  key_links:
    - from: .planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md
      to: .planning/phases/15-sprinkles-opens-with-no-connection/15-policy-conform.mjs
      via: "recordedWords() parses the json between the words-that-ship markers; PREPARE_BOARD brings the board's advice to those words before anything is measured"
      pattern: "words-that-ship:start"
    - from: app/src/ui/PrivacyPage.test.jsx
      to: .planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md
      via: "plan 15-09's WORDS MATCH check: the ADVICE_WORDS literal between // words-that-ship:start and // words-that-ship:end equals the record's json"
      pattern: "words-that-ship:start"
    - from: app/src/ui/PrivacyPage.jsx
      to: app/src/ui/PrivacyPage.test.jsx
      via: "the iPad advice test renders ADVICE and compares each li.sc-step > p.sc-body with ADVICE_WORDS.ipad.steps (line 442 at 98297db4)"
      pattern: "ADVICE_WORDS.ipad"
---

<objective>
Build Mark's answer on `decide-privacy-tools-words-go` ("Build it: the two sentences name Tools"; sketch 020 README, entry "2026-12-15: steps 1 and 3 name Tools"). In the policy page's Home Screen advice, step 1 and step 3 now say where Export and Import are at either width: in the bar, or in Tools when the window is narrower. From 724 to 1099 the bar holds Tools in place of Search, Import and Export (sketch 021, option C).

The two sentences, verbatim:
- Step 1 (lead "Export."): "In this Safari tab, tap Export in the bar, or in Tools when the window is narrower."
- Step 3 (lead "Import."): "Open Sprinkles from the Home Screen, tap Import in the bar, or in Tools when the window is narrower, and choose the file you exported."

The board snapshot `.planning/sketches/020-offline-shell/policy-storage-and-advice.html` (R3_Privacy, line 1291) is the one authority. It already draws both sentences; it was redrawn in commit 3a3d55a3. No other word on the page changes.

Purpose: a maker in a Safari tab at a width where the bar shows Tools can still find Export and Import from the advice.
Output: the two step texts in PrivacyPage.jsx, its test literal and one negative assertion, and the words-that-ship record in 15-SPIKE.md (so 15-policy-conform.mjs compares against the new sentences), with one comment line in each of the three files saying where the two sentences come from. Both conform scripts and the full suite are run before and after, in Playwright WebKit and Chrome. Nothing is checked on a device.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@.claude/CLAUDE.md
@.planning/STATE.md

Read only these (line numbers are at 98297db4; the sibling items 261214-rnx and 261214-rny touch none of these files):
- app/src/ui/PrivacyPage.jsx lines 48-76: the ADVICE object. Step 1's text is on line 58 and step 3's on line 60. The comment above them is lines 48-52.
- app/src/ui/PrivacyPage.test.jsx lines 381-449 and 602-609: the comment above the literal (381-382); the ADVICE_WORDS literal between `// words-that-ship:start` (383) and `// words-that-ship:end` (408), with step 1 on line 389 and step 3 on line 391; the iPad advice test (425-449), whose step-words `toEqual` is line 442; and the before-the-copy test, whose `not.toContain` on step 1 is line 606.
- .planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md lines 616-672 ("### Words that ship"): the lead paragraph on line 618; the Step 1 and Step 3 lines on 630 and 632; and the json between `<!-- words-that-ship:start -->` (645) and `<!-- words-that-ship:end -->` (672), with step 1 on line 652 and step 3 on line 654.
- .planning/sketches/020-offline-shell/README.md lines 81, 83 and 88-108. Lines 81 and 83 show the "(since 2026-12-15; it was "...")" form copied below; the 2026-12-15 entry has the decision, the measures and the note for the build.
- Read and run only, never edit: .planning/phases/15-sprinkles-opens-with-no-connection/15-policy-conform.mjs (header lines 1-54, `recordedWords` 112-129, `PREPARE_BOARD` 241-298, the substitution selftest 1016-1050) and .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-copy-conform.mjs (header 1-42, the policy group 394-422).

Facts recorded at planning time (HEAD 98297db4):
- The two old sentences appear in shipped code only in PrivacyPage.jsx (lines 58 and 60) and PrivacyPage.test.jsx (lines 389, 391 and 606). The Worker, app/tests and every check script name neither. Elsewhere they appear only in history (15-device-checks.md lines 405-407, the Phase 15 check row as it was walked; 15-09-SUMMARY.md; 15-REVIEWS.md; 16-12-PLAN.md and 16-12-SUMMARY.md; 16-17-PLAN.md; 16-REVIEWS.md; 16-REVIEW-COVERAGE.md) and in 15-SPIKE.md. The boards, sketch READMEs and canvas generators (p15.py, p16d.py, 018 CONTRACT.md and README, 021 README, round-3-amendment.html, getting-your-copy-additions.html) already hold the new step 1 (and p15.py the new step 3). Only 15-SPIKE.md among those changes here; the history stays as written.
- `npm --prefix app test -- src/ui/PrivacyPage.test.jsx`: 1 file, 47 tests, all pass.
- `npm --prefix app test`: 193 files, 6407 tests, all pass.
- The WORDS MATCH check (Task 1's verify, plan 15-09's check with the marker names written without the comment delimiters) prints WORDS MATCH at HEAD.
- `15-policy-conform.mjs --selftest` on a default scratch build of HEAD exits 1 and ends `CONFORM FAIL 2 lines`. The two FAIL lines are `FAIL selftest board substitution: notes ["sentence","step 1 text","step 2 text","step 3 text","clearing paragraph inserted"], ...`, one in WebKit and one in Chrome. Each engine also prints `NOTE board word step 1 text replaced by the recorded words`, `NOTE board word step 3 text replaced by the recorded words` and `NOTE board clearing paragraph inserted`. There are 1092 PASS lines: 1086 counted elements plus six `PASS selftest...` lines, which are printed and not counted. Cause: the board already draws the new sentences and the record still holds the old ones. PREPARE_BOARD puts the board back to the old words, so every element comparison passes. But the substitution selftest needs a record equal to the board, one that changes no step 1 text. Once the record carries the new sentences, the step NOTEs go and the selftest passes.
- `16-copy-conform.mjs` on a switch-on scratch build of HEAD exits 0 and ends `CONFORM PASS 3806 checks`. It prints two declared SKIP lines (`SKIP working count-width ...`, one per engine) and `PASS policy no Home Screen advice` in both engines. It measures the boards' frames (copy1 to copy5, copyA, pol1, pol2, nc, si, why1, why2) and, on the app's policy page, only the bar, the column, the back link, title, date, lead and the advice-block titles. That page is a Mac context under the panel, so the advice is not in its markup. Its guard regex (line 411) includes "tap Export in the bar", which the new step 1 still contains, so the guard keeps its meaning. The step 1 quote on getting-your-copy-additions.html is in that board's Notes list, outside every measured frame. Nothing in it changes.
- Heights and line counts: step 1 now wraps to two lines at 1366 (it was one) and step 3 stays at two (sketch 020 README, measured on the boards in both engines). No test or check pins the policy page's height or a line count. The page heights in that README (2096.3, 2118.8, 2191, 2213.5) appear in no check script and nowhere under app/; jsdom has no layout. The only place the new wrap is measured is 15-policy-conform.mjs, which compares each app step's height and the next heading's offset with the board's, and the board's step 1 already runs two lines. 15-board-library.mjs keeps sketch 018 section 42 (whose sample is step 1) as a notTarget, so 13-board-check.mjs does not compare it.
- Line citations: 15-SECURITY.md cites 15-SPIKE.md by line (`:645-672` for the markers, `:676`, `:695`, `:703` and others). Keep 15-SPIKE.md at 711 lines with the markers on 645 and 672. Keep PrivacyPage.jsx at 218 lines and the test at 624.
- Left alone on purpose:
  - The record's narrow-window sentence ("In a narrow window the bar leaves out Export and Import. Make this window wider first."). It is on no board, the item excludes it, and it stays as it is for Mark.
  - The date line "Changed 3 Dec 2026", which the board still draws. The Phase 15 advice was added under the same date.
  - Every history file listed above.
- Tooling: the worktree has no node_modules, so run `npm --prefix app ci` first. That gives playwright-core 1.63.0 and wrangler 4.169.0 under app/node_modules. Playwright's WebKit build 2359 is installed in ~/Library/Caches/ms-playwright and Google Chrome is installed. Both scripts launch `webkit` and then `chromium` with `channel: 'chrome'`. Playwright's own Chromium is not installed.
- PID 14958 is Mark's `vite preview --host` on port 4173, serving app/dist. Never start a Vite dev or preview server, never signal that PID, never build into app/dist, never deploy. Scratch builds use `npm --prefix app run build -- --outDir <scratch> --emptyOutDir`. Both scripts refuse a PROBE_DIST that resolves to app/dist, and serve the build themselves on ephemeral 127.0.0.1 ports (16-copy-conform.mjs also runs `wrangler dev` with a local D1 under its own scratch folder, so it needs TMPDIR set).
- The executor has no ArtifactData and writes no Mark's List row.

Shell variables used throughout, from the worktree root:
- S: `S="${TMPDIR:-/tmp}"; S="${S%/}/sprinkles-rnz"; mkdir -p "$S/tmp"`
- N1: `N1='In this Safari tab, tap Export in the bar, or in Tools when the window is narrower.'`
- N3: `N3='Open Sprinkles from the Home Screen, tap Import in the bar, or in Tools when the window is narrower, and choose the file you exported.'`
- BASE: `BASE="$(cat "$S/base.txt")"` (written in Task 1 step 0)
- P15: `.planning/phases/15-sprinkles-opens-with-no-connection`; P16: `.planning/phases/16-the-central-store-and-each-device-s-first-copy`
</context>

<!-- planner-discipline-allow: tap Export in the bar. -->
<tasks>

<task type="tracer" tdd="true">
  <name>Task 1 (tracer): steps 1 and 3 name Tools, from the test to the page and its record (baseline, RED, GREEN)</name>
  <files>app/src/ui/PrivacyPage.test.jsx, app/src/ui/PrivacyPage.jsx, .planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md</files>
  <precondition>After `npm --prefix app ci`, app/node_modules/playwright-core/index.mjs and app/node_modules/.bin/wrangler exist, and Playwright's WebKit and the installed Google Chrome launch.</precondition>
  <behavior>
    - With the literal changed and the page not yet: in PrivacyPage.test.jsx exactly one test fails, 'shows on the iPad after the storage line: ...', at its step-words toEqual, with a diff that names steps 1 and 3; the other 46 pass.
    - After the page change all 47 pass. The before-the-copy test still finds no advice, now asserted on the new step 1 sentence.
    - The literal equals the record (WORDS MATCH). The record's json differs from the base's only in ipad.steps[0].text and ipad.steps[2].text, which equal N1 and N3 (RECORD OK).
  </behavior>
  <action>
0. Baseline, before editing any file. Set S, then write `git rev-parse HEAD` to "$S/base.txt" (the item's base, for the SUMMARY and Task 2). Run `npm --prefix app ci` if app/node_modules is missing. From the unchanged tree, build twice: `env -u SPRINKLES_CENTRAL npm --prefix app run build -- --outDir "$S/dist-before" --emptyOutDir` and `env SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist-before-central" --emptyOutDir`. Then run each script on its own line, not chained with &&, because the first one exits 1 at the base:
   `TMPDIR="$S/tmp" PROBE_DIST="$S/dist-before" node .planning/phases/15-sprinkles-opens-with-no-connection/15-policy-conform.mjs --selftest > "$S/before-policy.txt" 2>&1`
   `TMPDIR="$S/tmp" PROBE_DIST="$S/dist-before-central" WRANGLER="$(pwd)/app/node_modules/.bin/wrangler" node .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-copy-conform.mjs > "$S/before-copy.txt" 2>&1`
   Expect what the Facts record at 98297db4. before-policy.txt should end `CONFORM FAIL 2 lines`, its only FAIL lines being `FAIL selftest board substitution` (webkit) and (chrome), with the step 1 and step 3 NOTE lines in each engine. before-copy.txt should end `CONFORM PASS 3806 checks`. If before-policy.txt has any other FAIL line, or before-copy.txt does not end with a CONFORM PASS line, stop and report those lines: Task 2's gates cannot be met by this item.

RED, in app/src/ui/PrivacyPage.test.jsx only:
1. In the ADVICE_WORDS literal, the "text" of the ipad step whose lead is "Export." (line 389) becomes N1, and the "text" of the ipad step whose lead is "Import." (line 391) becomes N3. Use double quotes like the literal's other strings. Nothing else in the literal changes, the iPhone's words included.
2. In the test 'leaves the Home Screen advice out of the markup on an iPad Safari tab, and keeps the storage line' (line 606), the string inside `not.toContain(...)` becomes 'Export. In this Safari tab, tap Export in the bar, or in Tools when the window is narrower.', the lead followed by the new step 1. The assertion then still names words the page could show.
3. The two comment lines above the literal (381-382) become exactly these two lines, so the file keeps 624 lines:
   `// The Home Screen advice's words, the json block of the record: decision 12 (advise, no change written), and steps`
   `// 1 and 3 by decide-privacy-tools-words-go; written as JSON so plan 15-09's check can prove it equals the record.`
Run `npm --prefix app test -- src/ui/PrivacyPage.test.jsx > "$S/red.txt" 2>&1`. Expect `Tests  1 failed | 46 passed (47)`, the failure being 'shows on the iPad after the storage line: ...' at its `li.sc-step > p.sc-body` toEqual (line 442), with step 1 and step 3 in the diff. Keep one failure line for the SUMMARY. Commit the test alone: `test(quick-261214-rnz): pin steps 1 and 3 naming Tools on the policy page`.

GREEN, per decide-privacy-tools-words-go:
1. app/src/ui/PrivacyPage.jsx. In ADVICE.ipad.steps, the text of the step led "Export." (line 58) becomes N1 and the text of the step led "Import." (line 60) becomes N3, in double quotes like the file's other strings. Line 52 of the comment above ADVICE becomes exactly:
   `// closing, clearing or narrow is left out of the markup. Steps 1 and 3: decide-privacy-tools-words-go, 2026-12-15.`
   Change no other line. The leads, step 2, title, sentence, closing, clearing, narrow, ADVICE.iphone, KEPT_WORDS, the JSX and the header comment stay as they are. The file stays at 218 lines.
2. .planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md, edited in place so the file stays at 711 lines with the markers on 645 and 672:
   a. In the json between the markers, the "text" of the ipad step led "Export." (line 652) becomes N1 and the "text" of the ipad step led "Import." (line 654) becomes N3. Keep the line's spacing, braces and quoting. Nothing else in the json changes.
   b. On the "- Step 1, lead "Export.":" line (630), the quoted sentence becomes N1. After its closing quote add a space and a parenthetical in exactly the form sketch 020 README line 81 uses: `(since 2026-12-15; it was "` + the sentence this line quoted before the edit + `")`. Do the same on the "- Step 3, lead "Import.":" line (632) with N3 and the form of README line 83.
   c. At the end of line 618, after "**no sentence changed**.", add one space and this sentence: Since 2026-12-15 steps 1 and 3 name Tools, by Mark's answer on `decide-privacy-tools-words-go` ("Build it: the two sentences name Tools"; sketch 020 README, "2026-12-15: steps 1 and 3 name Tools"): the Step 1 and Step 3 lines below and the json carry those two sentences, and nothing else in this section changed.
   Do not change the narrow-window sentence (line 629 and the json's "narrow"), the Decision 12 text, or any other line.
Run `npm --prefix app test -- src/ui/PrivacyPage.test.jsx`: 47 passed. Then run Task 1's verify, which prints WORDS MATCH and RECORD OK. Commit both files together: `feat(quick-261214-rnz): name Tools in the policy page's Export and Import steps`.
No CSS, token, control, link or layout change. No new test and no removed test.
  </action>
  <verify>
    <automated>S="${TMPDIR:-/tmp}"; S="${S%/}/sprinkles-rnz"; BASE="$(cat "$S/base.txt")"; N1='In this Safari tab, tap Export in the bar, or in Tools when the window is narrower.'; N3='Open Sprinkles from the Home Screen, tap Import in the bar, or in Tools when the window is narrower, and choose the file you exported.'; SPIKE=.planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md; npm --prefix app test -- src/ui/PrivacyPage.test.jsx && node --input-type=module -e "import fs from 'node:fs'; const f = String.fromCharCode(96).repeat(3); const pick = (t, a, b) => t.split(a)[1].split(b)[0]; const rec = JSON.parse(pick(pick(fs.readFileSync(process.argv[1], 'utf8'), 'words-that-ship:start', 'words-that-ship:end'), f + 'json', f)); const lit = pick(fs.readFileSync(process.argv[2], 'utf8'), 'words-that-ship:start', '// words-that-ship:end').replace(/^[^{]*/, '').replace(/;\s*$/, ''); const same = JSON.stringify(JSON.parse(lit)) === JSON.stringify(rec); console.log(same ? 'WORDS MATCH' : 'WORDS DIFFER'); process.exit(same ? 0 : 1)" "$SPIKE" app/src/ui/PrivacyPage.test.jsx && node --input-type=module -e "import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; const [file, base, n1, n3] = process.argv.slice(1); const f = String.fromCharCode(96).repeat(3); const pick = (t, a, b) => t.split(a)[1].split(b)[0]; const rec = (t) => JSON.parse(pick(pick(t, 'words-that-ship:start', 'words-that-ship:end'), f + 'json', f)); const now = rec(fs.readFileSync(file, 'utf8')); const was = rec(execFileSync('git', ['show', base + ':' + file], { encoding: 'utf8' })); const ok = now.ipad.steps[0].text === n1 && now.ipad.steps[2].text === n3; was.ipad.steps[0].text = n1; was.ipad.steps[2].text = n3; const same = JSON.stringify(was) === JSON.stringify(now); console.log(ok && same ? 'RECORD OK' : 'RECORD WRONG'); process.exit(ok && same ? 0 : 1)" "$SPIKE" "$BASE" "$N1" "$N3" && test "$(grep -cF "$N1" app/src/ui/PrivacyPage.jsx)" -ge 1 && test "$(grep -cF "$N3" app/src/ui/PrivacyPage.jsx)" -ge 1 && test "$(grep -cF "$N1" app/src/ui/PrivacyPage.test.jsx)" -ge 2 && test "$(grep -cF "$N3" app/src/ui/PrivacyPage.test.jsx)" -ge 1 && test "$(grep -hv '^[[:space:]]*//' app/src/ui/PrivacyPage.jsx app/src/ui/PrivacyPage.test.jsx | grep -cF 'tap Export in the bar.')" -eq 0 && test "$(grep -hv '^[[:space:]]*//' app/src/ui/PrivacyPage.jsx app/src/ui/PrivacyPage.test.jsx | grep -cF 'tap Import in the bar, and choose')" -eq 0 && test "$(wc -l app/src/ui/PrivacyPage.jsx | awk '{print $1}')" -eq 218 && test "$(wc -l app/src/ui/PrivacyPage.test.jsx | awk '{print $1}')" -eq 624 && test "$(wc -l "$SPIKE" | awk '{print $1}')" -eq 711 && grep -Eq 'Tests +1 failed [|] 46 passed' "$S/red.txt" && test -f "$S/before-policy.txt" && test -f "$S/before-copy.txt"</automated>
    Gate baselines (planner's runs at 98297db4):
    - tests passing in PrivacyPage.test.jsx [HEAD=47 EXPECT==47 @98297db4 GUARD MUTATION: a GREEN that leaves step 3 in its old words fails the iPad advice test]
    - failed tests in the RED run, "$S/red.txt" [HEAD=0 EXPECT==1 @98297db4]
    - exit status of the WORDS MATCH check [HEAD=0 EXPECT==0 @98297db4 GUARD MUTATION: a record whose step 1 differs from the literal by one character exits 1] (it exits 1 between the RED and GREEN commits)
    - exit status of the RECORD check against BASE [HEAD=1 EXPECT==0 @98297db4]
    - lines holding N1 in PrivacyPage.jsx [HEAD=0 EXPECT>=1]; lines holding N3 there [HEAD=0 EXPECT>=1]
    - lines holding N1 in PrivacyPage.test.jsx [HEAD=0 EXPECT>=2] (the literal and the not.toContain); lines holding N3 there [HEAD=0 EXPECT>=1]
    - non-comment lines of the page and test holding 'tap Export in the bar.' [HEAD=3 EXPECT==0]; holding 'tap Import in the bar, and choose' [HEAD=2 EXPECT==0]
    - line count of PrivacyPage.jsx [HEAD=218 EXPECT==218 @98297db4 GUARD MUTATION: a comment rewrap onto a new line]; of PrivacyPage.test.jsx [HEAD=624 EXPECT==624 @98297db4 GUARD MUTATION: a comment rewrap onto a new line]; of 15-SPIKE.md [HEAD=711 EXPECT==711 @98297db4 GUARD MUTATION: the provenance sentence written as its own paragraph, which moves the lines 15-SECURITY.md cites]
  </verify>
  <done>Before any edit, "$S/before-policy.txt" and "$S/before-copy.txt" hold the base's runs. The RED commit's run shows only the iPad advice test failing, on steps 1 and 3. The GREEN commit makes all 47 PrivacyPage tests pass. The page, its literal and its record carry the two new sentences and nothing else in them changed. Every gate above meets its EXPECT.</done>
</task>

<task type="auto">
  <name>Task 2: the policy page against its board, and Getting your copy, in WebKit and Chrome after the change; then the full suite</name>
  <files>app/src/ui/PrivacyPage.jsx, .planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md (built and read only; this task changes no file)</files>
  <precondition>Task 1's two commits are made, and "$S/base.txt", "$S/before-policy.txt" and "$S/before-copy.txt" exist.</precondition>
  <action>
1. Build the changed tree twice, never into app/dist: `env -u SPRINKLES_CENTRAL npm --prefix app run build -- --outDir "$S/dist-after" --emptyOutDir` and `env SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist-after-central" --emptyOutDir`. Check the switch: the switch-on bundle names /api/copy and the default one does not (`grep -rqF "/api/copy" "$S/dist-after-central/assets"` succeeds; the same grep on "$S/dist-after/assets" fails).
2. `TMPDIR="$S/tmp" PROBE_DIST="$S/dist-after" node .planning/phases/15-sprinkles-opens-with-no-connection/15-policy-conform.mjs --selftest > "$S/after-policy.txt" 2>&1`. Expect exit 0 and no FAIL line. The last line should be `CONFORM PASS 1086 elements`, the count being before-policy.txt's PASS lines minus its six `PASS selftest` lines. The only NOTE line should be `NOTE board clearing paragraph inserted`, once per engine, with no `NOTE board word step ...` line. `PASS selftest board words replaced by the recorded words` should print in both engines. This is also the check that the new wrap matches: step 1's height and the next heading's offset are compared with the board's two-line step 1.
3. `TMPDIR="$S/tmp" PROBE_DIST="$S/dist-after-central" WRANGLER="$(pwd)/app/node_modules/.bin/wrangler" node .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-copy-conform.mjs > "$S/after-copy.txt" 2>&1`. Expect exit 0, the same last line as before-copy.txt (`CONFORM PASS 3806 checks` at 98297db4), the same two SKIP lines, and `PASS policy no Home Screen advice` in WebKit and in Chrome.
4. The full suite: `npm --prefix app test > "$S/suite.txt" 2>&1`. 13-check.sh records that the npm form has hung inside linked worktrees. If it prints nothing new for 5 minutes, stop that process (its own PID, nothing else) and rename the partial output to "$S/hung-suite.log". Then run the two projects by name from app/, as 16-check.sh does: `npx vitest run --project app > "$S/suite-app.txt" 2>&1` and `npx vitest run --project worker > "$S/suite-worker.txt" 2>&1`. Expect every test passing and the same total as at the base (193 files and 6407 tests at 98297db4). This item adds and removes no test.
5. Leave nothing running that this task started: both scripts close their own servers, and `wrangler dev` children end with them. Check with `pgrep -fl "wrangler|workerd"` and stop only a process this run started. Never touch PID 14958.
6. Write the SUMMARY:
   - the base commit;
   - the RED failure line;
   - the before and after last lines of both scripts, and the NOTE lines before and after;
   - the engines (Playwright WebKit build 2359 through playwright-core 1.63.0, and Google Chrome with the version `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --version` prints);
   - the suite totals;
   - and these statements: nothing was checked on the iPad or any device; the wrap was measured at 1366 only; the narrow-window sentence in the record (and on the page below 724) was left unchanged for Mark; the history files named in the Facts still quote the old sentences on purpose; no Mark's List row was written.
  </action>
  <verify>
    <automated>S="${TMPDIR:-/tmp}"; S="${S%/}/sprinkles-rnz"; BASE="$(cat "$S/base.txt")"; SPIKE=.planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md; grep -rqF "/api/copy" "$S/dist-after-central/assets" && test "$(tail -n 1 "$S/after-policy.txt")" = "CONFORM PASS $(( $(grep -c '^PASS' "$S/before-policy.txt") - $(grep -c '^PASS selftest' "$S/before-policy.txt") )) elements" && ! grep -q '^FAIL' "$S/after-policy.txt" && test "$(grep -c '^NOTE board word step' "$S/after-policy.txt")" -eq 0 && test "$(grep -c '^NOTE board clearing paragraph inserted' "$S/after-policy.txt")" -ge 2 && test "$(grep -c '^PASS selftest board words replaced by the recorded words' "$S/after-policy.txt")" -ge 2 && grep -q '^CONFORM PASS ' "$S/after-copy.txt" && test "$(tail -n 1 "$S/after-copy.txt")" = "$(tail -n 1 "$S/before-copy.txt")" && ! grep -q '^FAIL' "$S/after-copy.txt" && test "$(grep -c '^PASS policy no Home Screen advice' "$S/after-copy.txt")" -ge 2 && ls "$S"/suite*.txt && grep -Eq 'Tests +[0-9]+ passed' "$S"/suite*.txt && ! grep -Eq '[0-9]+ failed' "$S"/suite*.txt && NS_PAGE="$(git diff --numstat "$BASE" HEAD -- app/src/ui/PrivacyPage.jsx)" && NS_TEST="$(git diff --numstat "$BASE" HEAD -- app/src/ui/PrivacyPage.test.jsx)" && NS_SPIKE="$(git diff --numstat "$BASE" HEAD -- "$SPIKE")" && CHANGED="$(git diff --name-only "$BASE" HEAD)" && test "$(printf '%s\n' "$NS_PAGE" | awk '{print $1 " " $2}')" = "3 3" && test "$(printf '%s\n' "$NS_TEST" | awk '{print $1 " " $2}')" = "5 5" && test "$(printf '%s\n' "$NS_SPIKE" | awk '{print $1 " " $2}')" = "5 5" && test -z "$(printf '%s\n' "$CHANGED" | grep -v -e '^app/src/ui/PrivacyPage.jsx$' -e '^app/src/ui/PrivacyPage.test.jsx$' -e '^\.planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE\.md$' -e '^\.planning/quick/261214-rnz-' -e '^$')"</automated>
    Gate baselines (planner's runs on scratch builds of 98297db4):
    - exit status of 15-policy-conform.mjs --selftest [HEAD=1 EXPECT==0 @98297db4]; its FAIL lines [HEAD=2 EXPECT==0]; its counted elements, the before run's PASS lines less its six PASS selftest lines [HEAD=1086 EXPECT==1086 @98297db4 GUARD MUTATION: an app step 1 left on one line fails the step 1 height and the next heading's offset]
    - `NOTE board word step` lines in it [HEAD=4 EXPECT==0]; `NOTE board clearing paragraph inserted` lines [HEAD=2 EXPECT>=2 @98297db4 GUARD MUTATION: a record whose clearing became null]; `PASS selftest board words replaced by the recorded words` lines [HEAD=0 EXPECT>=2]
    - exit status of 16-copy-conform.mjs [HEAD=0 EXPECT==0 @98297db4 GUARD MUTATION: a policy page whose column changes width under the panel]; its checks in the last line [HEAD=3806 EXPECT==3806 @98297db4 GUARD MUTATION: a check group that throws part way lowers the count]; `PASS policy no Home Screen advice` lines [HEAD=2 EXPECT>=2 @98297db4 GUARD MUTATION: the advice left in the markup before the copy fails it]
    - tests passing in the full suite [HEAD=6407 EXPECT==6407 @98297db4 GUARD MUTATION: a GREEN that misses step 3 fails PrivacyPage.test.jsx] (if a sibling item lands in BASE first, the total at BASE)
    - lines added in PrivacyPage.jsx since BASE [HEAD=0 EXPECT==3] (lines 52, 58, 60, each also removed once); in PrivacyPage.test.jsx [HEAD=0 EXPECT==5] (381, 382, 389, 391, 606); in 15-SPIKE.md [HEAD=0 EXPECT==5] (618, 630, 632, 652, 654)
    - files changed since BASE outside the three files and this item's quick folder [HEAD=0 EXPECT==0 @98297db4 GUARD MUTATION: a commit of this item that also edits 15-device-checks.md]
  </verify>
  <done>After the change, in Playwright WebKit and in Chrome: the policy page matches R3_Privacy element by element with the two new sentences and no step NOTE, and the substitution selftest passes; Getting your copy and its policy page conform exactly as at the base. The full suite passes with an unchanged count. Each of the three files differs from the base only on the lines named above. The SUMMARY carries the tallies, the engines, and the statements that nothing is device-verified and the narrow-window sentence is left for Mark.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| page text → maker | Two static step sentences rendered as text through Step and Body; no input crosses into the app. |
| planning record → conformance check | 15-policy-conform.mjs reads the words-that-ship json from 15-SPIKE.md and rewrites the board's DOM to it before measuring, so the record decides what the check compares. |
| conform scripts → local browsers | Each script serves a scratch build (and, for 16-copy-conform.mjs, a local `wrangler dev` with a local D1) on 127.0.0.1 for one run. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261214-rnz-01 | Repudiation | words-that-ship record (15-SPIKE.md) | low | mitigate | The json changes only in the two step texts (RECORD OK against BASE). Line 618 and the Step 1 and Step 3 lines name decide-privacy-tools-words-go and keep the old sentences in the "it was" form, so the record still shows what decision 12 chose and what changed on 2026-12-15. |
| T-261214-rnz-02 | Tampering | the policy page's other words | low | mitigate | The git diff -U0 gates allow 3, 5 and 5 changed lines and no other file; line counts are unchanged; WORDS MATCH holds; and the 47 PrivacyPage tests assert every other sentence, section and link. |
| T-261214-rnz-03 | Tampering | app/dist and Mark's preview (PID 14958) | low | mitigate | Builds go only to "$S/dist-before", "$S/dist-before-central", "$S/dist-after" and "$S/dist-after-central". Both scripts refuse a PROBE_DIST that resolves to app/dist. No Vite server is started, PID 14958 is never signalled, and nothing is deployed. |
| T-261214-rnz-04 | Information disclosure | rendering of the step sentences | low | accept | Static strings rendered as text (no dangerouslySetInnerHTML anywhere under app/src); nothing user-supplied. |
| T-261214-rnz-SC | Tampering | npm installs | low | accept | `npm --prefix app ci` installs the committed lockfile; no package is added, removed or upgraded. |
</threat_model>

<verification>
- `npm --prefix app test -- src/ui/PrivacyPage.test.jsx`: 47 tests pass; the RED run before the page change had 1 failed and 46 passed.
- The WORDS MATCH and RECORD OK checks (Task 1 verify) pass.
- `git log` shows the RED test commit before the feat commit; the item's commits change only the three files.
- 15-policy-conform.mjs --selftest goes from `CONFORM FAIL 2 lines` at the base to `CONFORM PASS 1086 elements`, in Playwright WebKit and Chrome. 16-copy-conform.mjs ends with the same CONFORM PASS line before and after.
- The full `npm --prefix app test` passes, with the same total as at the base (or the two vitest projects by name, if the npm form hangs in the worktree).
- Nothing is device-verified. The iPad's Safari tab is stood in by its user agent in jsdom and in both browsers.
</verification>

<success_criteria>
- In a Safari tab on the iPad, the policy page's step 1 and step 3 read the two sentences of decide-privacy-tools-words-go verbatim, as R3_Privacy draws them, in jsdom and in Playwright WebKit and Chrome at 1366.
- No other word on the page changes, the narrow-window sentence and the date line included.
- 15-SPIKE.md's words-that-ship record carries the two sentences, so 15-policy-conform.mjs compares the page with the board in their new words and its selftest passes again.
- 16-copy-conform.mjs and the full suite are as at the base.
- The SUMMARY says nothing was checked on a device, names the narrow-window sentence as left for Mark, and writes no Mark's List row.
</success_criteria>

<output>
Create `.planning/quick/261214-rnz-policy-page-words-decide-privacy-tools-words-go-sketch-020/261214-rnz-SUMMARY.md` when done
</output>
