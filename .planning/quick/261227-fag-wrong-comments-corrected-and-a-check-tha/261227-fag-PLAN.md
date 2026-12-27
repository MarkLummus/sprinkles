---
phase: quick-261227-fag
plan: 01
quick_id: 261227-fag
type: execute
wave: 2
depends_on: [261227-faf]
files_modified:
  - app/src/data/{coconut,mexican-chocolate,mocha,pineapple,standard-base,strawberry,underbelly-light-base}.js
  - app/src/domain/{draft,penDraft}.js
  - app/src/central/sync.js
  - app/src/store/repository.js
  - app/src/ui/{BatchRow,CreationSetup,DeviceState,IngredientTable,Method,Select}.jsx
  - app/src/ui/useBelowDesktop.test.js
  - app/src/styles/{app,fonts,home,notebook,shell,tokens}.css
  - app/scripts/comment-counts.mjs
  - app/tests/comment-scan.test.js
  - app/tests/comment-counts.json
  - app/package.json
  - CLAUDE.md
autonomous: true
requirements: [step-7-comments]
estimate:
  tokens: 60000
  raw_tokens: 60000
  tasks: 2
  confidence: low
must_haves:
  truths:
    - "Each comment listed in task 1 says what the code does today."
    - "The built JavaScript and CSS are byte for byte what they were."
    - "The suite fails when a source file gains a citation of a line number or of a plan, quick, bug or decision id in its comments, and when a new file has one."
    - "The failure names the file, both numbers and the citations, and says what to do."
    - "One command lowers the stored counts and never raises one."
  artifacts:
    - path: app/tests/comment-scan.test.js
      provides: "the scan and its ratchet"
    - path: app/tests/comment-counts.json
      provides: "today's count for each file that has any"
    - path: app/scripts/comment-counts.mjs
      provides: "the counting, and the command that lowers the counts"
  key_links:
    - from: app/tests/comment-scan.test.js
      to: app/scripts/comment-counts.mjs
      via: "imports the one counting function, so the test and the command agree"
---

<objective>
The comments found wrong are corrected, and a check in the suite stops new ones from citing what goes stale fastest.

Risk: **routine**. Comments, one test, one script. The proof is that no built byte moves.
</objective>

<context>
@CLAUDE.md
@app/src/ui/tabindex-scan.test.js

**What was read.** Every entry of the audit of 2026-12-23, against today's code: two are gone (Shell.jsx "can only refuse here", RecipePage.jsx "this fetch above"). In `tokens.css`, `app.css`, `shell.css` and `notebook.css`: the 446 of 549 comments that a word search picked as naming a width, a count, a file, a token or another rule. Claims that a search of the code can settle were checked, and a script looked up the classes, tokens, files and functions they name. The wrong ones are in task 1. Not checked: measurements made on a device or in a browser, what a sketch says, and what a rule is said to achieve. So the CSS is better, not certified.

**Decided here**
- **Citations are counted, not comments.** A comment that already cites one id could otherwise take a second for free.
- **What counts:** a line number (`app.css:12`, "line 12", "lines 12"); a plan id (`03.5-12`, `14-06`) or a quick id (six digits, a hyphen, three characters); a `bug-` or `decide-` slug; `D-` and a number; "decision 12". A date does not count. Requirement, threat and review ids (SYNC-06, T-17-04, WR-02) do not: they were not asked for.
- **Tests are left out** (`*.test.*` and `app/tests/`): a regression test names the bug it guards, and that is its reason. Counted: `.js`, `.jsx`, `.mjs` and `.css` under src, worker, worker-dev, sw and scripts, and the config files at the root of app/.
- **At 03aaf995: 201 files hold 2,210 citations** (app.css 273, notebook.css 140, tokens.css 119). The store is one line a file.
- **A text scan is enough.** The expression of tabindex-scan's `stripComments` gave the same counts as a real parser on every script (no differences).
- **A file given a new name** counts as a new file; its key is renamed in the JSON by hand. The message says so.
- `openPenVersionIds` and `devicePenVersionIds` return `tbl:id` keys: the names are wrong, the comments right. Nothing to correct here.

**Tried in a copy:** one comment edited in app.css, and one in mocha.js, each left the build identical, and two builds of the same code are identical. The patterns ran on every file: `/private/tmp/claude-501/s/472054619142/scratchpad/step7/count.mjs`. `tokens.mjs` beside it (use: `tokens.mjs <app> <commit>`) names each script whose code changed outside comments; it needs the ESLint of 261227-faf.

**Environment.** Starts after 261227-faf is committed; note that commit as BASE. Commit by explicit path. No push, deploy or release check. Builds go to a scratch folder, never `app/dist`. Commit messages are plain English and end with the Co-Authored-By line of the model that makes them and `Claude-Session: https://claude.ai/code/session_01VWwTRNByUfz49SgwBPmRQQ`.
</context>

<tasks>

<task type="auto">
  <name>Task 1: The wrong comments say what is true</name>
  <files>the source and style files of the frontmatter</files>
  <action>
    First build BASE to scratch with `SPRINKLES_CENTRAL=on`.
    Find each comment by its words; CSS lines are those of 03aaf995. Correct the wrong clause and leave the rest of the comment as it is: no trimming, no rewording beside it. Prefer words that can't go stale: drop a count or a place in a row ("seventh block") instead of updating it. Add no id, no line number and no count. Read the code named before you write, and if a claim turns out true, leave it and say so in the SUMMARY.

    JavaScript:
    - The seven data files, "Nothing here is wired into store/seed.js": it is seeded, through seed-recipes.js.
    - penDraft.js, over `penDraftFromVersion`, "Everything else ... never defaulted from the parent": the Sheet's title and description, the method and the notes are copied from the parent; the version line, the reason and the cited batch start empty.
    - sync.js, head, "the provider's one try again ... is the only timer": the provider has one timer, which serves a series of tries after such a run and the wait after a Save. At `TRY_WAITS_MS`, "about 3 s": the third try is about 4 s after the first.
    - DeviceState.jsx, head, "Neither starts a run or makes a request", and over the closed-window watch, "This starts no run and makes no request": neither asks for a run, but a change that lands raises the store's change signal, which starts one a second later.
    - repository.js, over `createRepository`: the sync stores (syncMeta, syncState, kept, syncNotes) go through it too.
    - Select.jsx: the note is under `.planning/debug/resolved/`. BatchRow.jsx, "caps the frame at --pen-w": `--sheet-pen-w`. draft.js, "blankRecordDraft (RecipePage.jsx)": domain/recordDraft.js. Method.jsx, "RecipePage.jsx's own restoreStepFromVersion": domain/penDraft.js.
    - Wrong line numbers, drop the number and keep the pointer: CreationSetup.jsx (`usePenDraft.js:41-45`), IngredientTable.jsx (`IngredientTable.jsx:518-521 pre-Task-2`), BatchRow.jsx on the status region ("007 line 304").
    - useBelowDesktop.test.js, "224 side nav + 3 x 32 gutters + ... 696 + ... 350": the nav is a fly-out at 1366, so the sum is 3 x 32 + 920 + 350.

    tokens.css:
    - 8 "unused on screen this phase": it is used on screen. 40 "44px below 760px": under a coarse pointer. 54 "four boxes, one gutter": other rules read it too; drop the count. 113 "The four ... outline sites": there are three; drop the count.
    - 186 names a probe that is deleted: drop the sentence. 248 "(723.98px, 600px)": there is no 600px block. 277 "below 724px": under any coarse pointer, and in the log from 1366. 581 "The remaining five tokens ... land with their first reader": they are declared below; the four for form controls are still unread.
    - 433 "the Sheet's two-column minimum (696) + the gutter (32) + the log (350)" adds up to 1078, not 1482: say that it is the widest the Sheet, the gutter and the log grow together. The same words stand in notebook.css 26.

    app.css:
    - 5 "shell.css's one html rule": the phone block has another, with the same one property. 97 "44px below 760px, the 759.98px block below": under a coarse pointer. 174 and 207 "the two selects": every select with `.ink-field`. 440 "DESIGN.md:215", "the fifth box", "The Sprinkles Jar world": drop the number, the count and the retired name. 523 `.recipe-band__row-version below`: that rule is gone. 611 "the one documented exception": others exist. 913 "(text-align: right on the cell)": an auto start margin, in notebook.css. 1571 "no visible label word": the fields have captions. 1929 "unlike every other field row's bottom alignment": every field row aligns to the top now.
    - 2100 "the three anchor words only": some scales show two. 2485 "the app's first at-rule": it is not; and "The version row also collapses to one column here": notebook.css does that. 2628 "A second top-level @media block", 2839 "a seventh", 2892 "A fourth ... sibling to the three above", 2942 "the seventh ... sibling to the six above": drop the places in the row, keep "top-level, never nested". 2649 "three boxes step together": drop the count.

    shell.css: 64 "The shell file's one root rule": the phone block has the other. 990 `app.css:594-607`: drop the numbers.
    notebook.css: 1 "this file never reads a Sheet token and app.css never reads a --app-notebook-* one": both do; and the end on a 759.98px step and a 600 in app.css: neither exists. 44 "the 759.98px rung gives the band its own inline padding once the frame's drops to zero": there is no such rung. 635 "-12.5 does not fit the figure width": the audit found that it fits, on a stand-in page; say the field is wider to leave room for the sign and the decimal. 1307 "(line 393 above)": drop the number.
    fonts.css 3 "history.css": notebook.css. home.css 127 "(home.css:224)" and 295 "(board 170 lines 94-100)": drop the numbers.
    Commit `docs(261227-fag-01)`.
  </action>
  <verify>
    <automated>SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir $SCRATCH/after --emptyOutDir && diff -r $SCRATCH/base $SCRATCH/after</automated>
    <automated>node /private/tmp/claude-501/s/472054619142/scratchpad/step7/tokens.mjs "$PWD/app" $BASE</automated>
    <automated>npm --prefix app test -- src/styles src/data worker/seed-source.test.js src/ui/useBelowDesktop.test.js</automated>
  </verify>
  <done>The two builds are identical, `sw.js` and the hashed names included; tokens.mjs ends "0 with a change outside comments"; no Worker file changed; each entry is corrected or explained in the SUMMARY.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: The scan, its counts and the rule</name>
  <files>app/tests/comment-scan.test.js, app/scripts/comment-counts.mjs, app/tests/comment-counts.json, app/package.json, CLAUDE.md</files>
  <behavior>
    The counting function, on short texts:
    - One citation each: `app.css:12`, "lines 12 to 20", a plan id with and without dots, a quick id, a bug slug, a decide slug, `D-19`, "decision 33". Two in one comment count two.
    - None: a date, "4 lines", a SYNC-06, an id in a string or in code, a URL.
    - An id broken over two lines of one comment counts ("decision" at the end of a line, the number on the next), in a block comment and in `//` lines.
    The check, on made-up counts: a file over its number fails; one at or under it passes; a file with no entry and one citation fails; an entry whose file is gone passes.
    The command, on made-up counts: it lowers, drops an entry that reached 0 or lost its file, and never raises or adds one.
    The real tree passes.
  </behavior>
  <action>
    Tests first, red. Put the counting, the walk of the folders and the lowering in `app/scripts/comment-counts.mjs`; run as a script it writes `app/tests/comment-counts.json` (sorted, one line a file, a last newline) and prints the total before and after. With no JSON there yet it writes today's counts: that is how the file is made, after task 1. Read the folders from the disk, not from git, so a new file counts before it is committed. Add the script `"comment-counts": "node scripts/comment-counts.mjs"`.
    The new script is scanned as well, so its own comments cite nothing; examples stand in the test file, as strings.
    One failure lists every file over its number, like this:
    `src/ui/X.jsx: 4 citations in comments, 3 stored: decision 33, D-19, ...`
    then: "A comment says why. Take out the line number or the plan, quick, bug or decision id; the commit and .planning hold the history. For a renamed file, rename its key in app/tests/comment-counts.json. After taking some out: npm --prefix app run comment-counts."
    Prove the ratchet once on the real tree and put the output in the SUMMARY: add one citation to a counted file, see it fail, and take it out again.
    In CLAUDE.md, "Working", add one bullet after the one on changing only what is needed: "A comment says why, in three lines at most, and counts nothing that the code can change. The suite refuses line numbers and plan ids in it."
    Commit `test(261227-fag-02)`, then run lint and the full suite once on the committed code and save the output.
  </action>
  <verify>
    <automated>npm --prefix app test -- tests/comment-scan.test.js</automated>
    <automated>npm --prefix app run comment-counts && git diff --exit-code app/tests/comment-counts.json</automated>
    <automated>npm --prefix app run lint && npm --prefix app test</automated>
  </verify>
  <done>The new tests were red and pass. The stored total is no more than 2,210; the SUMMARY gives it. Running the command again changes nothing. Suite and lint pass, and a build is still identical to BASE.</done>
</task>

</tasks>

<threat_model>
ASVS level 1; blocks on high. No boundary is crossed: comments, one test, and one script that writes one file in the repository.

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-fag-01 | Tampering | a comment edit that swallows a CSS rule | high | mitigate | The builds are compared byte for byte |
| T-fag-02 | Repudiation | counts raised to get past the check | low | accept | The command never raises one; a raise by hand shows in the diff |
</threat_model>

<verification>
The build of the last commit equals the build of BASE. `git diff --name-only $BASE` lists only the files of the frontmatter and this folder.
</verification>

<success_criteria>
The listed comments are true, nothing built has changed, and the next line number or plan id in a source comment fails the suite with a message that says what to do.
</success_criteria>

<output>
Create `.planning/quick/261227-fag-wrong-comments-corrected-and-a-check-tha/261227-fag-SUMMARY.md` when done: each entry corrected or left and why, the stored total, the failed run of the ratchet.
</output>
