---
phase: quick-261227-faf
plan: 01
quick_id: 261227-faf
type: execute
wave: 1
depends_on: []
files_modified:
  - app/package.json
  - app/package-lock.json
  - app/eslint.config.js
  - app/scripts/deploy.mjs
  - app/scripts/deploy.test.mjs
  - app/src/router.jsx
  - app/src/store/db.js
  - app/src/domain/{penDraft,recordDraft}.js
  - app/src/ui/{BatchRow,CreationRoute,DeskOnly,EditRoute,IngredientTable,Method,NotebookPlace,NotebookRedirects,RecipePage,Shell,ThisDevicePage,VersionRow}.jsx
  - app/src/ui/{placeContext,useBatchRecording,useKeptDraft,useRecipeData,useRouteIntents}.js
  - app/src/ui/useEditingPlace.jsx
  - app/src/ui/library/BarList.jsx
  - app/worker/changes.js
  - "59 files that only lose dead eslint-disable lines, nearly all tests"
  - "the tests named in task 2, and app/tests/fake-central.js"
  - CLAUDE.md
autonomous: true
requirements: [step-7-eslint]
estimate:
  tokens: 80000
  raw_tokens: 80000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "`npm --prefix app run lint` ends without a finding in about 2 seconds."
    - "An effect that misses a dependency, a hook called wrongly, unused code, an undefined name or a disable comment that disables nothing makes it fail."
    - "Deploy refuses with GATE FAIL lint, ESLint's own lines above it and the command to run, before it asks for a release check."
    - "The app behaves as before: only unused code left the built files."
    - "Each effect that leaves a dependency out says why, beside the comment."
  artifacts:
    - path: app/eslint.config.js
      provides: "the rules, and nothing about style"
      contains: "reportUnusedDisableDirectives"
    - path: app/scripts/deploy.mjs
      provides: "the lint gate"
      contains: "GATE PASS lint"
  key_links:
    - from: app/scripts/deploy.mjs
      to: app/package.json
      via: "spawns npm run lint in app/, as it does the suite"
---

<objective>
ESLint, for React hooks and unused code only, runs by hand and before each deploy, and starts from zero findings.

Risk: **moderate**. It touches the deploy command and, by comments, the draft hooks. No behaviour may change; the proof is below. The orchestrator reviews this plan and compares the commits with it.
</objective>

<context>
@CLAUDE.md
@app/scripts/deploy.mjs
@app/scripts/deploy.test.mjs

**Today's findings** (a copy of 03aaf995, 436 files, 2 s):

| | App | Tests |
|---|---|---|
| effects that miss a dependency | 34 | 2 |
| hooks called wrongly | 0 | 0 |
| unused code | 7 | 15 |
| undefined names, once the build's switch is declared | 0 | 0 |
| dead disable comments, of 151 | 11 | 126 |

**All 36 effects were read against the code: 36 deliberate, no real fault.** The suspicion of 2026-12-23, that Escape could run an outdated Cancel (RecipePage.jsx 471), does not hold: both Cancels use refs, state setters and the page's own version id, and nothing that an older render could hold differently. Nothing goes on Mark's List.

**Decided here**
- **The rules:** `react-hooks/rules-of-hooks`, `react-hooks/exhaustive-deps`, `no-unused-vars`, and `no-undef`. The last was part of the trial Mark approved (its four findings are in the 42) and is what the third package, `globals`, is for. It proves that nothing still in use was deleted.
- **`ignoreRestSiblings` is on.** `const { seq: _seq, ...entry }` is this code's way to drop a key. Without it there are 23 more findings, all of that kind. With it 7 more disable comments in the library go.
- **The plugin's compiler rules stay off.** Its recommended set would add 114 findings in the app: `refs` 79, `set-state-in-effect` 25, `immutability` 7, `purity` 2, `use-memo` 1. Most are the pattern this code uses on purpose, a ref written during a render so that a listener reads the newest. The app does not use the compiler.
- **The gate stands before the release-check gate**, not after it: a finding is then shown before anybody is sent to run 40 minutes, since its fix voids the pass. Release-check itself does not change, and ESLint writes no cache, so the gate can neither void a pass nor lengthen one.
- **`--placeholder` runs it too,** as it runs the suite.
- `derivePenState` loses its `reason`: the prop removed below was its only reader.

**Tried in a copy.** Installing the three leaves the build byte for byte the same; one package already there moves, a build tool's own (`brace-expansion` 5.1.2 to 5.1.6). None of the three has an install script; they come from the eslint, facebook/react and sindresorhus repositories. Removing the 137 dead comments changed no token in 59 files, and the build stayed the same. The app's unused code was removed too, and the difference between the two unminified builds was exactly the lines of task 2.

**Tools**, in `/private/tmp/claude-501/s/472054619142/scratchpad/step7/`: `drop-dead.mjs <app>` deletes the dead disable lines (ESLint's own `--fix` leaves blank lines behind); `tokens.mjs <app> <commit>` compares every changed script with a commit, comments and layout apart, and names each file whose code changed. The tried `eslint.config.js` is there as well.

**Environment.** Note the first commit as BASE. Commit by explicit path. No push, deploy or release check, and never run `deploy.mjs` itself. Builds go to a scratch folder, never `app/dist`. Commit messages are plain English and end with the Co-Authored-By line of the model that makes them and `Claude-Session: https://claude.ai/code/session_01VWwTRNByUfz49SgwBPmRQQ`.
</context>

<tasks>

<task type="tracer">
  <name>Task 1: ESLint, the dead comments, and the reason beside each effect</name>
  <files>app/package.json, app/package-lock.json, app/eslint.config.js, and the files of the table</files>
  <action>
    Before anything else build BASE to scratch twice with `SPRINKLES_CENTRAL=on`: as it is (`base`), and with `--minify false` (`base-plain`).
    Install as exact development dependencies: eslint 10.17.0, eslint-plugin-react-hooks 7.1.1, globals 17.15.1. Look at the lock file's removed lines: only brace-expansion's may be there.
    Write `app/eslint.config.js` with the four rules above as errors, unused disable comments as errors, JSX on, the browser, node and service worker globals, `__CENTRAL_STORE__` as a read-only global, and `dist/` ignored. No preset is spread in. Add the script `"lint": "eslint ."`.
    Run drop-dead.mjs: 137 go.
    Then put a disable comment for `react-hooks/exhaustive-deps` over the dependency list of each effect below, with its reason on the line above, as the five that exist have it (ThisDevicePage.jsx 261 is one). Where the comment over the effect already gives the reason, the disable line stands alone. Never touch a dependency list. The reasons carry no ids and no line numbers. Lines are those of 03aaf995.

    | Where | Deliberate, because |
    |---|---|
    | router.jsx 154 | The landing word is the event; the address is read as it was then. |
    | BatchRow.jsx 569, 592 | The pen opening or closing is the event; the opener is read at the open, the width at Cancel. |
    | BatchRow.jsx 666 | One focus a press; pendingUndo comes in the same render. |
    | CreationRoute.jsx 78 | The flag is used once. |
    | CreationRoute.jsx 112 | One opening a mount; another would drop the open form. |
    | DeskOnly.jsx 87 | Read once an address; a new catalog must not blank the line. |
    | EditRoute.jsx 174 | One opening an address; another would drop the open form. |
    | IngredientTable.jsx 634 | One focus a refused Save. |
    | Method.jsx 189 | Asked once a close: the question uses up its own answer. |
    | Method.jsx 212, 777 | One focus, and one opening, a refused Save. |
    | NotebookPlace.jsx 101 | Used up once: the entry's state is then null. |
    | NotebookRedirects.jsx 41, 70 | One redirect an address. |
    | RecipePage.jsx 381 | Used up once, at the mount. |
    | RecipePage.jsx 471 | Both Cancels read refs and setters only, so an older one does the same. |
    | Shell.jsx 488 | closeImportPanel reads the two widths, which are listed, and refs. |
    | ThisDevicePage.jsx 220 | The page's first focus, once; a width crossed later must not move it. |
    | ThisDevicePage.jsx 226 | Each arrival is the event, not a width crossed. |
    | ThisDevicePage.jsx 238 | Said once, when it comes. |
    | VersionRow.jsx 167 | The opener is read at the open. |
    | library/BarList.jsx 141 | armRestore reads refs only. |
    | placeContext.js 52 | The place never changes; another take would give it up and ask again. |
    | useEditingPlace.jsx 150 | lost reads refs only; one connection a mount. |
    | useKeptDraft.js 839 | One opening, once the version is read; openDraft reads the newest render through refs. |
    | useKeptDraft.js 843, 851 | letGo reads refs only; a second run would let the claim go under an open pen. |
    | useKeptDraft.js 985 | Runs when what is typed or stored changes; the rest is refs, or fixed for the page's life. |
    | useKeptDraft.js 1012 | One registration a mount; the writer reads refs only. |
    | useRecipeData.js 132 | A read for a new version, revision or hold; land and isOpen read refs. |
    | useRouteIntents.js 36, 52, 69 | Used once; the openers are those of the render that brought the version. |
    | RecipePage.place.test.jsx 234, Shell.place.test.jsx 61 | Stands for a page that takes the place once. |

    Commit `chore(261227-faf-01)`.
  </action>
  <verify>
    <automated>node /private/tmp/claude-501/s/472054619142/scratchpad/step7/tokens.mjs "$PWD/app" $BASE</automated>
    <automated>SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir $SCRATCH/one --emptyOutDir && diff -r $SCRATCH/base $SCRATCH/one</automated>
    <automated>cd app && npx eslint . --rule 'no-unused-vars: off'</automated>
  </verify>
  <done>tokens.mjs ends "0 with a change outside comments", the build is byte for byte BASE's, and ESLint finds nothing apart from the 22 pieces of unused code. The new eslint.config.js is the only new code.</done>
</task>

<task type="auto">
  <name>Task 2: The unused code goes</name>
  <files>the files named in the action</files>
  <action>
    The app, nothing else in it:
    - VersionRow.jsx: the prop `allBatches`, and RecipePage.jsx's passing of it to VersionRow. RecipeHistory keeps its own.
    - BatchRow.jsx: the prop `penReason`; in RecipePage.jsx its passing, its destructuring, and its name in the comment above that; in penDraft.js the `reason` of `derivePenState`'s four answers.
    - Shell.jsx: the import `createContext`.
    - recordDraft.js: `batchSavedStatus`, which ignores its argument. useBatchRecording.js says `BATCH_SAVED_STATUS` in both places. The comment above it loses its last sentence.
    - store/db.js: `newVersion` and `transaction`, in `upgradeStores` and in the `upgrade` callback that calls it. Nothing else in that file.
    - worker/changes.js: the constant `MAX_BODY_BYTES`. The limit is enforced in merge.js, which stays.

    The tests: remove what is unused in firstCopy (`p`), sync (`B2`), seed-recipes (`versionsById`), cross-cutting (`fourValueShorthands` with its comment), BatchRow.dates (`props`), CreationStructure (`type`), PrintLogPages (`count`), Shell.creationGuard (`beforeEach`), ThisDevicePage (`planHeld`, `amendHeld`, `editVersionHeld`, `editRecipeHeld`, and the second of the two `rerender` helpers; the first is used) and tests/fake-central.js (`BODY_TABLES`). Run ESLint again until nothing new turns up. With them the arguments and props that the app no longer takes: `penReason`, `allBatches` on VersionRow, the extra arguments of `upgradeStores` in four tests. The two tests of `batchSavedStatus` go, and so does the test of `reason` in RecipePage.test.jsx with the two other `reason` assertions there.
    One is not dead code but a test that checks nothing: BatchRow.test.jsx, "renders the six goldilocks axes", never uses `name`. Look for `id="axis-name-` followed by the name in lower case and a closing quote. Tried: it passes.
    Commit `refactor(261227-faf-02)`.
  </action>
  <verify>
    <automated>npm --prefix app run lint</automated>
    <automated>SPRINKLES_CENTRAL=on npm --prefix app run build -- --minify false --outDir $SCRATCH/two --emptyOutDir; diff $SCRATCH/base-plain/assets/index-*.js $SCRATCH/two/assets/index-*.js; diff $SCRATCH/base-plain/assets/index-*.css $SCRATCH/two/assets/index-*.css</automated>
    <automated>node /private/tmp/claude-501/s/472054619142/scratchpad/step7/tokens.mjs "$PWD/app" $BASE</automated>
  </verify>
  <done>Lint ends with nothing. The unminified script differs only in the app pieces above, and the CSS not at all; put that diff in the SUMMARY. tokens.mjs names only files listed in this task, and package.json is outside its reach.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 3: The gate, and the full proof</name>
  <files>app/scripts/deploy.mjs, app/scripts/deploy.test.mjs, CLAUDE.md</files>
  <behavior>
    - The full chain calls `lint` once, after the second keychain-check and before git-common-dir; `--placeholder` calls it too, before the suite. Teach the test's `label` the name `lint`: today every npm script but test reads as a build.
    - Lint failing: exit 1, "GATE FAIL lint" with the command in it, and no later step (a row in the table of gates, with git-common-dir as the later step).
    - With lint failing and no release check recorded, the answer names lint and not the release check.
    - It runs in app/, through the same `spawn` as the suite, so ESLint's lines are on the screen.
  </behavior>
  <action>
    Tests first, red, commit `test(261227-faf-03)`.
    In deploy.mjs add the gate between the keychain and the release-check gates, in the form of the tests gate. The refusal: "ESLint did not pass; its lines are above. Run: npm --prefix app run lint (after a new clone or a pull, npm --prefix app install first)". Name lint in the file's first comment, beside the suite. release-check.mjs, release-checks.mjs and release-record.mjs do not change.
    In CLAUDE.md add `npm --prefix app run lint` to the line of commands, and in "Process by risk" make the Routine cell of Tests "Targeted, the full suite and lint". So a finding is met while building, not after a release check.
    Run lint and the full suite once on the committed code and save the output for the reviewer. Commit `feat(261227-faf-03)`.
  </action>
  <verify>
    <automated>npm --prefix app test -- scripts/deploy.test.mjs scripts/release-check.test.mjs</automated>
    <automated>npm --prefix app run lint && npm --prefix app test</automated>
  </verify>
  <done>The new gate tests were red and pass. Lint is clean. The full suite passes: 8596 tests, less the three removed, plus the new ones. `git status` is clean after lint, so it wrote nothing.</done>
</task>

</tasks>

<threat_model>
ASVS level 1; blocks on high.

## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| npm registry to this Mac | three development packages and what they bring; nothing of them ships |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-faf-SC | Tampering | npm install | high | mitigate | Mark approved the three packages; exact versions; source repositories and the absence of install scripts checked in planning; the lock file's removed lines are read, and the build stays identical |
| T-faf-01 | Tampering | an effect that behaves differently after the clean-up | high | mitigate | No dependency list changes; task 1 must leave the built files identical |
| T-faf-02 | Tampering | the database upgrade loses an argument it needs | high | mitigate | Neither is read in the function; the diff of the build and the db-upgrade tests show it |
</threat_model>

<verification>
Task 1 leaves the built files identical. Task 2's build differs only by the listed pieces. Task 3 runs lint and the full suite once on the committed code. No browser: nothing a browser runs has changed but arguments and props that nobody read.
</verification>

<success_criteria>
Lint is clean and guards each deploy, every left-out dependency has its reason beside it, and the app does what it did.
</success_criteria>

<output>
Create `.planning/quick/261227-faf-eslint-for-hooks-and-unused-code-before-/261227-faf-SUMMARY.md` when done, with the diff of the unminified builds.
</output>
