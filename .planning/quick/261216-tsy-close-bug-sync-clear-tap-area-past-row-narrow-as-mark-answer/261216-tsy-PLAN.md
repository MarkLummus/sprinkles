---
phase: quick-261216-tsy
plan: 01
quick_id: 261216-tsy
type: execute
wave: 1
depends_on: []
files_modified:
  - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
  - .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md
autonomous: true
requirements:
  - bug-sync-clear-tap-area-past-row-narrow

must_haves:
  truths:
    - "Before any change, the walk's --narrow mode is run as it stands in WebKit and Chrome, and the SUMMARY says what 'Open batch -52' is, from readings taken in both engines at 393 and 375: the Open batch link's box right edge minus its row's right edge, rounded. The planning probe read -51.64 in WebKit and -51.52 in Chrome, with the link's words ending about 55.6 px inside the row, so the link ends inside its row and is no overflow. If any reading shows the Open batch link, or anything in a row other than a link's box, past the row's edge, the executor stops and reports and changes nothing."
    - "The --narrow mode's row line ('nothing in the row runs past its box, controls included') is replaced, one check for one check, by a line worded 'nothing in the row runs past its box but a link's tap area, and a link's words stay inside it'. It passes a row only when three things hold. No element of the row other than a link, or inside one, has a box past either edge of the row by more than 0.5 px. No text in the row, a link's words included, has a box past either edge by more than 0.5 px. The row's scrollWidth over its clientWidth is no more than the farthest a link's box reaches past the row's right edge, plus 1 px. A link is an element with the class sc-link: the library's Standalone link (an a) and its Word (a button), as Clear is."
    - "Every other line of --narrow stays as it is: no sideways scroll, every row inside the window and the page column, the row's words inside it, its controls inside the window, and the header and Tab lines at 678, 600 and 393."
    - "--narrow ends 'WALK PASS 80 checks' (exit 0) in WebKit and Chrome. At 636971bd it ended 'WALK FAIL 8 lines' (17-RECORD.md; 36 pass and 4 fail per engine in 17-14-SUMMARY.md)."
    - "A deliberately overflowing row still fails the new line in both engines. With two temporary faults, never committed, the run ends 'WALK FAIL 8 lines', and all 8 are the new line at 393 and 375 in each engine. The first fault is an element that is not a link and holds no words, ending 12 px past its row. The second is a row's Clear Word moved 12 px right, so its words end 12 px past its row. Afterwards the walk equals its committed state and nothing under app/ has changed."
    - "17-11-PLAN.md's narrow-list truth (line 34) says nothing may stand past a row's end except a link's tap area, whose words stay inside the row, as Mark answered bug-sync-clear-tap-area-past-row-narrow. Only that line changes, and the file's frontmatter still validates."
    - "Nothing under app/ changes. holdSyncLock and every export of 17-sync-walk.mjs stay as they are (48 export names), because 17-sync-conform.mjs and batch item 261216-tsx import from it."
  artifacts:
    - path: .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
      provides: "the --narrow row line under Mark's rule: a link's tap area may reach past its row; its words, every other element and any further overflow may not"
      contains: "runs past its box but a link"
    - path: .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md
      provides: "the narrow-list truth worded to match the walk's line"
      contains: "but a link's tap area, whose words stay inside the row"
  key_links:
    - from: .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
      to: app/src/ui/library/TextLink.css
      via: "the line's link is the class sc-link. TextLink.css gives every Standalone link and Word 4 px of room each side of its words (margin and padding of --app-pad-word) and a hit area of at least 44 px. Button.jsx's word variant takes the same class, and Clear is one."
      pattern: "sc-link"
    - from: .planning/phases/17-changes-travel-between-the-devices/17-check.sh
      to: .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
      via: "step sync-narrow runs --narrow and needs a WALK PASS line (lines 319-320); the check script is not changed"
      pattern: "step sync-narrow"
---

<objective>
Close bug-sync-clear-tap-area-past-row-narrow as Mark answered it: Not a bug. A tap area may reach past its row, so the walk's line changes. The two-device walk's --narrow line is changed so that a link's tap area may reach past its row's end, while it still fails real overflow: the link's words stay inside the row, nothing else may stand past it, and the page does not scroll sideways. Plan 17-11's rule wording is brought into line with it. Nothing under app/ changes.

Background. 17-RECORD.md lists sync-narrow among the five failing steps: four lines per engine, "the Clear link's tap area ends 4 px past its row at 393 and 375". In each failing line, the walk prints every control's figure, and the same lines list "Open batch -52" beside "Clear 4" for one row. 17-15-SUMMARY.md ("The Clear reading") measured the approved board this-device-page.html drawing the same 4 px overhang at 1366 (692 over 688, scrollWidth 644 over clientWidth 640). The walk's line is at 17-sync-walk.mjs line 1616 at 636971bd, inside narrowEngine (lines 1554-1622). Its reading is the page.evaluate at lines 1595-1607, where each control's figure is its box right edge minus the row's box right edge, rounded.

Planning-time observations, 2026-12-16 at 636971bd. These came from a scratch probe outside the repo that imported the walk's exported helpers and built the clash row as narrowEngine does (both devices offline, the tasting amended on each, then online). Only the clash row was built, because the set-aside entry needs helpers the walk does not export. No repo file was edited. Readings are relative to the row's own edges, in px; a negative number is inside the row.
- WebKit, 393 and 375 alike. Open batch (a): box right -51.64, words right -55.65, box left +215.22 at 393 (+197.22 at 375). Clear (button): box right +4.00, words right -0.01, width 43.64. The row's scrollWidth minus clientWidth was 4. No other element and no text stood past either edge. The page scrollWidth equalled innerWidth.
- Chrome, the same: Open batch box right -51.52, words right -55.52. Clear box right +4.00, words right 0.00, width 43.52. Overflow 4, nothing else past, no sideways scroll.
- So "Open batch -52" is the Open batch link ending about 52 px inside its row, before the Clear Word. It is printed because the line lists every control, not because the link overflows. The row's whole 4 px of overflow is the Clear Word's box.
- The rows end 20 px inside the window at both widths: 373 of 393 and 355 of 375.
- Two faults were tried in the page. A 1 by 1 px element that is not a link, appended to the row and moved by a CSS transform to end 12 px past it: it was listed past the row, the overflow read 12 against a link reach of 4, and the page scrollWidth stayed at innerWidth. Clear moved 12 px right by a transform: its words read 11.99 (WebKit) and 12 (Chrome) past the row, the reach and the overflow both read 16, its box ended at 389 of 393 and 371 of 375, and there was no sideways scroll. Both engines gave the same figures.
The executor still takes these readings itself in Task 1, on both rows, in the real walk. Mark's answer and the item require it, and the set-aside row was not probed.

Stop rule. If Task 1's readings show a real overflow, the executor stops and reports with the readings, and changes no line. A real overflow is the Open batch link, or any element or words in any row other than a link's box, past a row's edge. It is not to widen the rule to cover such a reading.

Not in this plan: 17-RECORD.md (batch item 261216-tsz updates it after the whole batch merges), 17-upgrade-walk.mjs (item 261216-tsx), 17-check.sh, anything under app/, Mark's List (the executor has no tool for it; the orchestrator closes the bug row), and any phone check row or phone board. No external API is integrated: the walk reaches only the local dev entry and its local D1. No singular-to-plural or required-to-optional change in an identity model. No schema file.

Output: the changed line in 17-sync-walk.mjs, the one changed line in 17-11-PLAN.md, and the quick SUMMARY with the readings, the passing run and the negative proof.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md

Read these ranges, not whole files:
- .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs lines 1-80 (usage, PROBE_DIST, WRANGLER, os.tmpdir()), 620-660 (shot, the engines, inEngine) and 1473-1622 (headerBoxes and narrowEngine; the row reading at 1595-1607, the four row lines at 1612-1617)
- .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md lines 53-61 ("The five failing steps")
- .planning/phases/17-changes-travel-between-the-devices/17-14-SUMMARY.md lines 83-92 (Defects found, item 4) and 17-15-SUMMARY.md lines 102-104 ("The Clear reading")
- .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md line 34 (the narrow-list truth)
- .planning/phases/17-changes-travel-between-the-devices/17-check.sh lines 64-97 (the TMPDIR and step pattern) and 319-320 (step sync-narrow)
- app/src/ui/library/EntryRow.css, app/src/ui/library/TextLink.css lines 1-30 and 130-150, app/src/ui/ThisDevicePage.jsx lines 210-245 (read only: Open is a TextLink, Clear is a Button of variant word)

Running the walk. Every run below uses one scratch folder of the executor's own, so no other batch item's walk shares the walk's folder. The walk keeps its sites under os.tmpdir()/sprinkles-17, and the batch's other items may run the same walk at the same time. Follow 17-check.sh's pattern:
- S is "$(cd "${TMPDIR:-/tmp}" && pwd -P)/sprinkles-261216-tsy". The pwd -P gives the real path, not a symlinked one.
- The build is env SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist-central" --emptyOutDir. It is 17-check.sh line 134, into the executor's own folder, never app/dist. Build once in Task 1; nothing under app/ changes, so Tasks 2 and 3 reuse it.
- Every walk runs from the repo root as TMPDIR="$S/tmp" PROBE_DIST="$S/dist-central" WRANGLER="$(pwd)/app/node_modules/.bin/wrangler" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --narrow, with its output sent to a file under $S.
- One run walks WebKit and then Chrome and takes a few minutes. Allow up to 10 minutes per run.
- After each run, pgrep -fl "wrangler|workerd" should show nothing of the executor's own. If it does, stop only those processes, by pid.
- Start no Vite server.
- A formatting hook may reformat 17-sync-walk.mjs on write (17-14-SUMMARY.md deviation 12), so find lines by their text, not their number.
</context>

<tasks>

<task type="auto">
  <name>Task 1: Read what "Open batch -52" is, in WebKit and Chrome, before any change</name>
  <files>.planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs (a reading only, never committed; kept in the working copy for Task 2, or restored if the stop rule fires)</files>
  <precondition>app/node_modules/.bin/wrangler and app/node_modules/playwright-core/index.mjs exist. In a linked worktree without app/node_modules, symlink it to the main checkout's: the path is gitignored, and nothing is installed or committed for it.</precondition>
  <read_first>
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs lines 1554-1622
    - .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md lines 53-61
    - .planning/phases/17-changes-travel-between-the-devices/17-15-SUMMARY.md lines 102-104
  </read_first>
  <action>
Run git rev-parse HEAD and note the hash in the SUMMARY as TSY_BASE. Tasks 2 and 3 use it. Confirm git status --porcelain -- .planning/phases/17-changes-travel-between-the-devices app prints nothing.

Make the build described in the context, into "$S/dist-central".

Add a reading to the --narrow mode's row reading, the page.evaluate that maps each .sc-entry. Change no check yet. The old row line stays as it is, so this run shows its FAIL lines word for word. For each row, the reading collects four things. Figures are relative to the row's own box, to two decimals:
- the row's left and right edges, its scrollWidth and clientWidth
- every link in the row: every element with the class sc-link, an a or a button. For each: its words, its tag, its box left and right, and its words' box left and right. The words' box is a Range over the link's contents, read with getBoundingClientRect.
- every text node in the row with words. Walk the row with a TreeWalker over text nodes and skip text that is only white space. For each: its first 30 characters and its box left and right, from a Range over that node.
- every element in the row that is not a link and not inside one, with a box of non-zero size, whose box starts before the row's left edge or ends past its right edge by more than 0.5 px
Print one line per row per width. It begins "INFO " followed by say('entry row ') (so it reads "INFO webkit at 393: entry row ..."), then the reading as JSON. That makes 2 rows by 2 widths by 2 engines, 8 INFO lines.

Run --narrow once, saving its output to "$S/narrow-task1.txt". Expected: the last line is WALK FAIL 8 lines, and the 8 FAIL lines are the old row line, as at 636971bd. Copy the 8 FAIL lines and the 8 INFO lines into the SUMMARY word for word.

Then say in the SUMMARY what "Open batch -52" is, from the figures. -52 is the Open batch link's box right edge minus the row's right edge, rounded. Give the unrounded figure in each engine at each width (the planning probe read -51.64 and -51.52), and its words' right edge. Say whether it is an overflow.

Stop rule. Check each of these for every row, width and engine. If any one fails, restore the walk with git checkout -- .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs, confirm git diff --quiet on it, write the SUMMARY with the readings and the failed check, and stop before Task 2. Report it as a blocker. Do not widen the rule to cover it.
- (a) The Open batch link's box and its words lie inside the row on both edges, within 0.5 px.
- (b) No element other than a link, or inside one, and no text, stands past either edge of the row by more than 0.5 px.
- (c) The Clear Word's words end no more than 0.5 px past the row's right edge.
- (d) The row's scrollWidth minus clientWidth is no more than the farthest any link's box reaches past the row's right edge, plus 1 px.
- (e) The mode's own line "the page has no sideways scroll" passed at 393 and 375 in both engines.

When every check holds, keep the reading in the working copy for Task 2, and do not commit it.
  </action>
  <verify>
    <automated>S="$(cd "${TMPDIR:-/tmp}" && pwd -P)/sprinkles-261216-tsy"; F="$S/narrow-task1.txt"; [ "$(tail -n 1 "$F")" = "WALK FAIL 8 lines" ] && [ "$(grep -c "^FAIL .*nothing in the row runs past its box, controls included" "$F")" -ge 8 ] # [HEAD=error:2 EXPECT>=8] the run's output does not exist before the task; WALK FAIL 8 lines is the walk's whole failure count, so with at least 8 old-label FAIL lines every failure is the old row line</automated>
    <automated>S="$(cd "${TMPDIR:-/tmp}" && pwd -P)/sprinkles-261216-tsy"; [ "$(grep -Ec "^INFO (webkit|chrome) at (393|375): entry row " "$S/narrow-task1.txt")" -ge 8 ] # [HEAD=error:2 EXPECT>=8] one INFO reading per row, width and engine</automated>
    <automated>git diff --quiet HEAD -- app # [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: any edit under app/]</automated>
  </verify>
  <done>The SUMMARY holds TSY_BASE, the 8 old FAIL lines and the 8 INFO readings word for word, and a plain statement of what "Open batch -52" is in both engines at both widths. Checks (a) to (e) are recorded as holding. If any had failed, the walk would be restored and the executor stopped here. Nothing is committed.</done>
</task>

<task type="auto">
  <name>Task 2: The --narrow row line follows Mark's answer, and 17-11's wording matches it</name>
  <files>.planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs, .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md</files>
  <read_first>
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs lines 1592-1618 (with Task 1's reading in the working copy)
    - .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md line 34
  </read_first>
  <action>
In 17-sync-walk.mjs, inside narrowEngine, turn Task 1's reading into the row line.

Remove the INFO print. From the reading, keep what the new line needs, each row giving four things:
- linkReach: the farthest any link's box (class sc-link) ends past the row's right edge, never below 0
- wordsOut: the text nodes whose box stands past either edge by more than 0.5 px, links' words included, each with its first 30 characters and how far past it stands
- othersOut: the elements that are not a link or inside one, with a box of non-zero size, standing past either edge by more than 0.5 px, each as tag and class with how far past it stands
- the row's scrollWidth and clientWidth
The row's existing what, right, wordsPast and controls fields stay, because the three row lines above it read them.

Replace the check whose label begins "nothing in the row runs past its box, controls included" with one check, so the mode keeps 40 checks per engine. Its label is say(`nothing in the row runs past its box but a link's tap area, and a link's words stay inside it ("${row.what}")`). It passes when three things hold: wordsOut is empty, othersOut is empty, and the row's scrollWidth minus its clientWidth is no more than linkReach plus 1. The 1 px allows for scrollWidth being a whole number. Its detail on failure gives the scrollWidth and the clientWidth, linkReach, and wordsOut and othersOut as JSON, so a failing line names what stands past and by how much.

Above it, put a comment of two to four lines in plain words. It says this is Mark's answer to bug-sync-clear-tap-area-past-row-narrow: a link's tap area may reach past its row's end. The board this-device-page.html draws the Clear Word 4 px past its row at 1366 (plan 17-15). A link's words may not reach past, and nothing else in the row may. The row may overflow by no more than its links reach. The page's own sideways scroll is the line before.

Change no other line of the mode or the file. The other three row lines, the no-sideways-scroll line, the list-length line, the header and Tab lines, and the header comment all stay as they are. holdSyncLock and every export stay where and as they are (48 export names). 17-sync-conform.mjs imports the walk's helpers, and batch item 261216-tsx imports from this file.

In 17-11-PLAN.md, change line 34 (the truth beginning "Below 724 the To look at list takes the page column's width") in one place only. The parenthesis "(no sideways scroll, every entry row inside the window and the page column, no row's words past it)" becomes "(no sideways scroll, every entry row inside the window and the page column, no row's words past it, and nothing past a row's end but a link's tap area, whose words stay inside the row, as Mark answered bug-sync-clear-tap-area-past-row-narrow)". The truth is a double-quoted YAML string, so add no double quote. Change no other line of the file.

Run node --check on the walk. Run --narrow once, saving its output to "$S/narrow-task2.txt". Expected: last line WALK PASS 80 checks, with 8 PASS lines of the new label. Copy the 8 PASS lines and the last line into the SUMMARY. If the run fails a line, read it. A failing new line means Task 1's readings and the run disagree: report both and stop, and do not loosen the line. A failing line of some other check is reported with its words.

Commit the two files together, with the message "test(261216-tsy): the narrow walk lets a link's tap area reach past its row (Mark's answer)".
  </action>
  <verify>
    <automated>S="$(cd "${TMPDIR:-/tmp}" && pwd -P)/sprinkles-261216-tsy"; F="$S/narrow-task2.txt"; mkdir -p "$S/tmp"; TMPDIR="$S/tmp" PROBE_DIST="$S/dist-central" WRANGLER="$(pwd)/app/node_modules/.bin/wrangler" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --narrow > "$F" 2>&1; [ "$(tail -n 1 "$F")" = "WALK PASS 80 checks" ] && [ "$(grep -Ec "^PASS (webkit|chrome) at (393|375): nothing in the row runs past its box but a link.s tap area" "$F")" -ge 8 ] # [HEAD=0 EXPECT>=8 UNPINNED] the label does not exist at 636971bd (the source gate below reads 0); the walk prints WALK PASS only with no failing line, and at 636971bd it ended WALK FAIL 8 lines</automated>
    <automated>grep -c "runs past its box but a link" .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs # [HEAD=0 EXPECT>=1 @636971bd]</automated>
    <automated>grep -c "bug-sync-clear-tap-area-past-row-narrow" .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs # [HEAD=0 EXPECT>=1 @636971bd]</automated>
    <automated>grep -c "but a link's tap area, whose words stay inside the row" .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md # [HEAD=0 EXPECT>=1 @636971bd]</automated>
    <automated>V=$(gsd_run query frontmatter.validate .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md --schema plan) && grep -q '"valid": true' <<<"$V" # [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: a double quote or a broken line in the line 34 truth]</automated>
    <automated>node --check .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs && S="$(cd "${TMPDIR:-/tmp}" && pwd -P)/sprinkles-261216-tsy" && TMPDIR="$S/tmp" PROBE_DIST="$S/dist-central" WRANGLER="$(pwd)/app/node_modules/.bin/wrangler" node --input-type=module -e "const m = await import(process.cwd() + '/.planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs'); process.exit(Object.keys(m).length === 48 && typeof m.holdSyncLock === 'function' ? 0 : 1)" # [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: an export moved, renamed or removed; 48 export names at 636971bd, and importing runs nothing (K83)]</automated>
    <automated>git diff --quiet TSY_BASE -- app && N=$(git diff --name-only TSY_BASE HEAD) && [ "$N" = "$(printf '%s\n%s' .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs)" ] # [HEAD=1 EXPECT==0 UNPINNED] run after the commit with TSY_BASE replaced by Task 1's hash: nothing under app/, exactly the two files, which git lists in this sorted order</automated>
  </verify>
  <done>--narrow ends WALK PASS 80 checks in WebKit and Chrome, with the new line passing for both rows at 393 and 375 in each engine. 17-11-PLAN.md line 34 says the same rule, its frontmatter valid. One commit holds the two files and nothing under app/ changed.</done>
</task>

<task type="auto">
  <name>Task 3: A deliberately overflowing row still fails the new line in both engines, and leaves no trace</name>
  <files>.planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs (a temporary edit, never committed, restored to Task 2's commit)</files>
  <read_first>
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs narrowEngine's row reading and the new line (Task 2)
  </read_first>
  <action>
Start from Task 2's commit with a clean tree: git status --porcelain -- .planning/phases/17-changes-travel-between-the-devices app prints nothing.

Make a temporary edit to the --narrow row reading only. At the very start of the page.evaluate that reads the rows, put two faults into the live page, so nothing re-renders between the faults and the reading. Set them afresh at each width: first take out any fault element and transform left from the last width, then compute each fault from the boxes measured at this width.
- Fault 1, other content, in the first .sc-entry of the list: append an element that is not a link and holds no words, displayed as a block, 1 px by 1 px. Move it with a CSS transform translateX so its box ends 12 px past the row's right edge. Compute the shift from the row's box and the element's box.
- Fault 2, a link's words, in the second .sc-entry: take its last sc-link (its Clear Word) and set a CSS transform of translateX(12px), so its words end 12 px past the row's right edge.
A transform moves the boxes without moving any grid track, row or other line. Both faults stay inside the window, because the rows end 20 px inside it at 393 and at 375. So the mode's other lines still pass, and only the new line can catch them.

Run --narrow once, saving its output to "$S/narrow-task3.txt". Expected, from the planning probe's figures:
- The last line is WALK FAIL 8 lines, and all 8 FAIL lines are the new line: the first and second rows at 393 and 375, in WebKit and in Chrome.
- The first row's detail lists the element in othersOut about 12 px past, with the overflow above linkReach plus 1.
- The second row's detail lists "Clear" in wordsOut about 12 px past.
- Every other line passes, the no-sideways-scroll line and the controls-inside-the-window line among them.
Copy the 8 FAIL lines and the last line into the SUMMARY word for word, with a short description of the two faults.
If a fault does not fail the new line, the proof has failed. Report it with the reading and stop, and do not adjust the line in this task. If some other line fails as well, record it beside the proof.

Then restore the walk with git checkout -- .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs. Confirm it equals Task 2's commit: git diff --quiet HEAD on it exits 0, and git status --porcelain -- app .planning/phases/17-changes-travel-between-the-devices prints nothing. The faults are never committed and leave nothing in the script, the app or the repo. There is no need to run the walk again, because the restored file is byte for byte the one that passed in Task 2. Nothing is committed in this task.
  </action>
  <verify>
    <automated>S="$(cd "${TMPDIR:-/tmp}" && pwd -P)/sprinkles-261216-tsy"; F="$S/narrow-task3.txt"; [ "$(tail -n 1 "$F")" = "WALK FAIL 8 lines" ] && [ "$(grep -Ec "^FAIL (webkit|chrome) at (393|375): nothing in the row runs past its box but a link.s tap area" "$F")" -ge 8 ] # [HEAD=error:2 EXPECT>=8] the faulted run's output does not exist before the task; WALK FAIL 8 lines is the whole failure count, so all 8 failures are the new line</automated>
    <automated>git diff --quiet HEAD -- .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs app && T=$(git status --porcelain -- app .planning/phases/17-changes-travel-between-the-devices) && [ -z "$T" ] # [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: a fault left in the walk, or any edit under app/ or the phase directory]</automated>
  </verify>
  <done>In both engines, an element that is not a link ending past its row, and a link's words ending past its row, each fail the new line at 393 and 375. The SUMMARY has the 8 FAIL lines word for word. The walk equals Task 2's commit, nothing under app/ changed, and the tree is clean.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| walk -> local dev entry | The walk drives two browser contexts against the local dev entry (app/worker-dev) and its local D1 only. It runs no remote wrangler command, deploy or token, and removes every CLOUDFLARE_ variable from what it starts (17-sync-walk.mjs lines 59-61, 105-110). This plan does not change that code. |
| walk result -> phase gate | 17-check.sh's sync-narrow step trusts the walk's last line. A line that passes over real overflow would let PHASE17 PASS stand on a false reading. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261216-tsy-01 | Repudiation | the --narrow row line (a widened rule hiding a real overflow) | medium | mitigate | The exemption covers only the box of an element of class sc-link. Every word in the row, a link's included, and every other element must stay inside the row within 0.5 px, and the overflow may not exceed the links' reach plus 1 px. Task 1 reads Open batch -52 and both rows before any change and stops on any real overflow. Task 3 proves in both engines that an element past its row, and a link's words past its row, fail the line. |
| T-261216-tsy-02 | Tampering | 17-sync-walk.mjs (the temporary reading or faults left in place or committed) | medium | mitigate | Task 1's reading is uncommitted and either becomes Task 2's line or is restored. Task 3's faults are restored with git checkout and checked by git diff --quiet HEAD and an empty git status over app/ and the phase directory. Task 2's scope gate lists exactly the two planned files and nothing under app/. |
| T-261216-tsy-03 | Denial of service | the walk's scratch folder shared with the batch's parallel items | low | mitigate | Every run sets TMPDIR to the executor's own folder (sprinkles-261216-tsy under the real temporary path), as 17-check.sh does. So the walk's os.tmpdir()/sprinkles-17 is not one another item empties. Only processes the executor started are stopped, by pid. |
| T-261216-tsy-04 | Tampering | exports other scripts import (holdSyncLock for 261216-tsx, the helpers for 17-sync-conform.mjs) | low | mitigate | No export moves or is renamed. Task 2's import smoke checks 48 export names, with holdSyncLock a function. |
| T-261216-tsy-SC | Tampering | npm installs | low | accept | No package is added and nothing is installed. A missing app/node_modules in a worktree is symlinked to the main checkout's, never installed. |
</threat_model>

<verification>
- Task 1: --narrow as it stood ended WALK FAIL 8 lines. The SUMMARY says what "Open batch -52" is from WebKit and Chrome readings at 393 and 375, and checks (a) to (e) held.
- Task 2: --narrow ends WALK PASS 80 checks in WebKit and Chrome, with 8 PASS lines of the new label. 17-11-PLAN.md line 34 carries the rule and its frontmatter validates. The walk keeps 48 export names. One commit holds exactly the two files, and nothing under app/ changes against TSY_BASE.
- Task 3: with the two temporary faults, --narrow ends WALK FAIL 8 lines, all 8 the new line. Afterwards git diff --quiet HEAD over the walk and app/ exits 0 and the tree is clean.
</verification>

<success_criteria>
- The --narrow line lets a link's tap area reach past its row, as Mark answered bug-sync-clear-tap-area-past-row-narrow. It still fails a row whose words, a link's included, or whose other content stand past the row, and the unchanged no-sideways-scroll line still fails a page that scrolls sideways.
- "Open batch -52" is read and named from measurements in both engines before the change, and found to be no overflow.
- --narrow passes in WebKit and Chrome. A deliberately overflowing row fails it in both, and the proof leaves no trace.
- Plan 17-11's wording matches the walk. Nothing under app/ changes.
</success_criteria>

<output>
Create `.planning/quick/261216-tsy-close-bug-sync-clear-tap-area-past-row-narrow-as-mark-answer/261216-tsy-SUMMARY.md` when done. Include:
- TSY_BASE
- Task 1's 8 FAIL lines and 8 INFO readings word for word, and the statement of what "Open batch -52" is in each engine
- Task 2's 8 PASS lines and last line, and Task 3's 8 FAIL lines and last line, with the two faults described
- the no-trace checks
- a line that nothing under app/ changed, so the dist build is unchanged by this item
Do not write to 17-RECORD.md or Mark's List: the orchestrator closes bug-sync-clear-tap-area-past-row-narrow, and item 261216-tsz updates the record.
</output>
