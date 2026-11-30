---
phase: 13
reviewers: [codex, opencode]
reviewed_at: 2026-11-30T12:36:32.000Z
plans_reviewed: [13-01-PLAN.md, 13-02-PLAN.md, 13-03-PLAN.md, 13-04-PLAN.md, 13-05-PLAN.md, 13-06-PLAN.md, 13-07-PLAN.md, 13-08-PLAN.md, 13-09-PLAN.md, 13-10-PLAN.md]
models:
  codex: "gpt-6.1-sol (reasoning=high)"
  opencode: "openrouter/google/gemini-4-carbon#high"
model_sources:
  codex: "banner"
  opencode: "pinned"
---

# Cross-AI Plan Review — Phase 13

<!-- gsd:plan-revision-conflicts:begin -->
## Plan-Revision Conflicts
<!-- gsd:plan-revision-conflicts:end -->

## Codex Review

Reviewed all 10 plans against the repository. The existing tabindex and token suites passed **61 tests**. WebKit aborted during launch in this review environment, so rendered outcomes remain unverified. No repository files were changed.

Plan-file citations below refer to `.planning/phases/13-the-component-library/`.

## 13-01

**Summary:** The baseline-first approach is appropriate, but the record-pen capture names the wrong control for the specified viewport.

**Strengths**

- The reused server supports scratch builds, SPA fallback and loopback binding: [08-walk-server.mjs:43](/Users/mark/Documents/projects/sprinkles/.planning/milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs:43), [08-walk-server.mjs:67](/Users/mark/Documents/projects/sprinkles/.planning/milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs:67).
- The unchanged check includes committed, uncommitted and untracked changes, avoiding a HEAD-only verification gap: [13-01-PLAN.md:135](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-01-PLAN.md:135).

**Concerns**

- **HIGH:** The capture specifies the version’s filled record act at 1366px. That act renders only below 724px; at desktop width the filled action is **Next version**. **Record another** lives in `BatchRow` as a text control. The specified capture mechanism therefore needs correction: [13-01-PLAN.md:100](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-01-PLAN.md:100), [VersionRow.jsx:485](/Users/mark/Documents/projects/sprinkles/app/src/ui/VersionRow.jsx:485), [BatchRow.jsx:822](/Users/mark/Documents/projects/sprinkles/app/src/ui/BatchRow.jsx:822).
- **MEDIUM:** An empty `git status app/` cannot prove `app/dist` was untouched because `dist` is ignored: [13-01-PLAN.md:118](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-01-PLAN.md:118), [app/.gitignore:11](/Users/mark/Documents/projects/sprinkles/app/.gitignore:11).

**Suggestions**

- Target the seeded batch’s actual `Record another` control and assert that the expected record form and controls opened before shooting.
- Verify deployed-build preservation with before/after content hashes or filesystem snapshots.

**Risk Assessment: MEDIUM.** The approach is sound; the capture prerequisite and one safety assertion need repair.

## 13-02

**Summary:** This is a narrowly scoped tooling addition with a useful launch smoke test. Its dependency-drift check is incomplete.

**Strengths**

- The dependency is currently absent, so adding it explicitly replaces reliance on the existing harness’s absolute cache import: [app/package.json:18](/Users/mark/Documents/projects/sprinkles/app/package.json:18), [controls-ring-sweep.mjs:4](/Users/mark/Documents/projects/sprinkles/.planning/canvas-generators/controls-ring-sweep.mjs:4).
- Verification checks actual browser launch, rather than treating installation as sufficient: [13-02-PLAN.md:82](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-02-PLAN.md:82).

**Concerns**

- **MEDIUM:** The claimed lockfile-drift mitigation checks `package.json`, while the unchanged checker permits any `package-lock.json` modification. Existing transitive packages have range dependencies, so an unchanged direct-dependency list does not establish an unchanged dependency graph: [13-02-PLAN.md:111](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-02-PLAN.md:111), [13-01-PLAN.md:137](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-01-PLAN.md:137), [package-lock.json:30](/Users/mark/Documents/projects/sprinkles/app/package-lock.json:30).

**Suggestions**

- Compare existing lockfile package entries before and after installation, including versions, resolved URLs and integrity hashes.
- Record the successful browser revision alongside the package version. The launch failure observed here reinforces the value of keeping that smoke test blocking.

**Risk Assessment: MEDIUM.** Runtime scope is small; dependency reproducibility needs a stronger check.

## 13-03

**Summary:** The tracer connects the right layers, but its comparison engine can accept incorrect designed states and carries substantial implementation scope.

**Strengths**

- Keeping literal `tabIndex={0}` after the spread follows the established working implementation: [Button.jsx:7](/Users/mark/Documents/projects/sprinkles/app/src/ui/Button.jsx:7).
- Adding the route under Shell’s existing children preserves shell integration without changing navigation: [router.jsx:142](/Users/mark/Documents/projects/sprinkles/app/src/router.jsx:142), [13-03-PLAN.md:179](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-03-PLAN.md:179).

**Concerns**

- **HIGH:** The engine permits **1px tolerance for computed lengths**, including underline thickness. Rest, hover and pressed use 1px, 1.5px and 2px. A missing hover change can therefore pass. The width/font mutation self-test does not expose this blind spot: [13-03-PLAN.md:137](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-03-PLAN.md:137), [tokens.css:76](/Users/mark/Documents/projects/sprinkles/app/src/styles/tokens.css:76), [actions-and-places.html:8953](/Users/mark/Documents/projects/sprinkles/.planning/sketches/018-control-library/actions-and-places.html:8953).
- **MEDIUM:** The engine contract lacks an explicit app-ready/font-ready barrier. Boot awaits IndexedDB and seed reads before mounting the app, making immediate measurements vulnerable to timing failures: [main.jsx:30](/Users/mark/Documents/projects/sprinkles/app/src/main.jsx:30), [13-03-PLAN.md:133](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-03-PLAN.md:133).
- **MEDIUM:** The first tracer task also implements the entire comparison framework—coverage accounting, mutations, live interaction and evidence export—before proving its first cell: [13-03-PLAN.md:182](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-03-PLAN.md:182).

**Suggestions**

- Reserve 1px tolerance for geometry; compare rule weights and underline thickness with tight tolerances.
- Add mutations that independently remove hover, pressed and focus styling.
- Require app readiness, `document.fonts.ready` and settled frames.
- Stage engine capabilities across internal tasks so the tracer remains small.

**Risk Assessment: HIGH.** This engine becomes the acceptance authority for every subsequent component; its false-pass behavior should be fixed first.

## 13-04

**Summary:** The scan design closely follows existing conventions. Its permanent test dependencies and token-reference collection need refinement.

**Strengths**

- Frozen-list stale checks build on an existing pattern that already rejects unused exemptions: [tabindex-scan.test.js:95](/Users/mark/Documents/projects/sprinkles/app/src/ui/tabindex-scan.test.js:95).
- Reusing `readAllRules` preserves the project’s explicit parser limitations instead of silently accepting unsupported CSS: [css-source.js:15](/Users/mark/Documents/projects/sprinkles/app/src/styles/css-source.js:15).

**Concerns**

- **MEDIUM:** `jsSourceFiles()` includes test files. Extending it to the library means fixture strings can count as token consumers, potentially masking unused production tokens or upsetting `expectedUnread`: [tokens.test.js:45](/Users/mark/Documents/projects/sprinkles/app/src/styles/tokens.test.js:45), [13-03-PLAN.md:181](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-03-PLAN.md:181).
- **MEDIUM:** Running `git ls-tree d640fb72` inside the permanent app suite introduces a full-history prerequisite. A shallow checkout or source archive can fail despite valid source: [13-04-PLAN.md:158](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-04-PLAN.md:158).
- **MEDIUM:** The stylesheet guard catches `.sc-` selectors but permits placement selectors such as `.new-page button`. Such a rule can still restyle a library control through its ancestor: [13-04-PLAN.md:156](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-04-PLAN.md:156), [app.css:83](/Users/mark/Documents/projects/sprinkles/app/src/styles/app.css:83).

**Suggestions**

- Exclude tests and fixtures from production token-reference collection.
- Keep frozen-list provenance verification in the phase audit; keep normal app tests independent of historical Git objects.
- Add placement-selector fixtures or explicitly document that code review must cover this remaining COMP-01 gap.

**Risk Assessment: MEDIUM.** The principal guards are useful, but their boundaries should be accurately stated.

## 13-05

**Summary:** The component API and Word hit-area approach match the approved design. The shared hover padding rule would break Inline links.

**Strengths**

- The Word uses the board’s actual pseudo-element hit-area mechanism: [actions-and-places.html:8968](/Users/mark/Documents/projects/sprinkles/.planning/sketches/018-control-library/actions-and-places.html:8968).
- The explicit Sheet look preserves its square ring independently of surrounding wrappers: [sheet-looks.html:8964](/Users/mark/Documents/projects/sprinkles/.planning/sketches/018-control-library/sheet-looks.html:8964), [13-05-PLAN.md:181](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-05-PLAN.md:181).

**Concerns**

- **HIGH:** Task 1 adds `padding: 0 var(--app-pad-word)` to shared `.sc-link` hover and pressed selectors. Those selectors have greater specificity than `.sc-link--inline`, whose approved padding is zero. Consequently both real and forced Inline states acquire horizontal padding and can change wrapping: [13-05-PLAN.md:138](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-05-PLAN.md:138), [actions-and-places.html:8956](/Users/mark/Documents/projects/sprinkles/.planning/sketches/018-control-library/actions-and-places.html:8956).

**Suggestions**

- Scope the global-button padding correction to `.sc-link--word`.
- Verify Inline link padding and sentence wrapping through rest, hover and pressed, including the two-line specimen.

**Risk Assessment: HIGH.** The prescribed CSS conflicts directly with the prescribed board comparisons.

## 13-06

**Summary:** This is a well-contained implementation of the amended status-item decision. Combined interactive states deserve a clearer verification rule.

**Strengths**

- The API follows Mark’s amended `state + caller’s words` decision, including removal of the count prop: [13-CONTEXT.md:43](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-CONTEXT.md:43).
- Attention is represented through shape and ink border rather than color, using the approved rules: [actions-and-places.html:8971](/Users/mark/Documents/projects/sprinkles/.planning/sketches/018-control-library/actions-and-places.html:8971), [actions-and-places.html:8975](/Users/mark/Documents/projects/sprinkles/.planning/sketches/018-control-library/actions-and-places.html:8975).

**Concerns**

- **MEDIUM:** Only the waiting item receives live-state comparisons. Current and pressed both set background, and the proposed selectors have equal specificity; their precedence therefore matters when a current item is pressed. Static current/attention cells do not exercise that interaction: [13-06-PLAN.md:117](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-06-PLAN.md:117), [13-06-PLAN.md:123](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-06-PLAN.md:123).

**Suggestions**

- State the intended current-plus-pressed precedence.
- Add live checks for attention focus and current interaction without introducing sync logic.

**Risk Assessment: MEDIUM.** The basic component is straightforward; the gap concerns state composition.

## 13-07

**Summary:** The components and token sequencing are coherent. One structural promise is expressed only as a caller convention.

**Strengths**

- Adding `--app-col-page` here has an immediate real consumer in `.sc-state`, avoiding an unused-token staging problem: [page-pieces.html:9034](/Users/mark/Documents/projects/sprinkles/.planning/sketches/018-control-library/page-pieces.html:9034), [13-07-PLAN.md:114](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-07-PLAN.md:114).
- The plan preserves empty-result omission and caller-controlled focus through the Lead ref: [13-07-PLAN.md:110](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-07-PLAN.md:110), [13-07-PLAN.md:112](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-07-PLAN.md:112).

**Concerns**

- **MEDIUM:** “At most one Button” is not enforced by the proposed `action` slot, which renders arbitrary React content unchanged. The tests cover no action but not multiple actions: [13-07-PLAN.md:104](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-07-PLAN.md:104), [13-07-PLAN.md:112](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-07-PLAN.md:112).

**Suggestions**

- Either constrain and test the single-action API or describe it explicitly as a caller obligation.
- Exercise the live result-and-focus transition in this plan’s verification, rather than waiting until the final wave.

**Risk Assessment: LOW.** The implementation is small and has no persistence or network responsibility.

## 13-08

**Summary:** The list semantics and focus policy are appropriate. The specimen wording and deletion-edge coverage need clarification.

**Strengths**

- Native `ul`/`li` structure matches the approved entry-list markup: [page-pieces.html:9063](/Users/mark/Documents/projects/sprinkles/.planning/sketches/018-control-library/page-pieces.html:9063).
- The plan explicitly covers focus return on Cancel and neighbor/fallback focus after Clear: [13-08-PLAN.md:118](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-08-PLAN.md:118).

**Concerns**

- **MEDIUM:** “Without action” on the board still contains navigation links; only Clear is absent. “Cell 2 the list without actions” is ambiguous because the component’s `actions` slot holds both links and Clear: [13-08-PLAN.md:116](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-08-PLAN.md:116), [page-pieces.html:9063](/Users/mark/Documents/projects/sprinkles/.planning/sketches/018-control-library/page-pieces.html:9063).
- **MEDIUM:** The last-row and empty-list focus branches are specified but absent from primitive tests and the final walkthrough, which clears only the first row: [13-08-PLAN.md:105](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-08-PLAN.md:105), [13-10-PLAN.md:155](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-10-PLAN.md:155).

**Suggestions**

- Explicitly retain `TextLink` in the “Without action” specimen.
- Add integration checks for clearing the last row, clearing every row and returning focus after Cancel.

**Risk Assessment: MEDIUM.** Most risk lies in focus behavior after changing the rendered tree.

## 13-09

**Summary:** Reuse of the existing notice and announcer is correct. The panel fixture width and heading-focus cascade prevent this plan from being reliably executable as written.

**Strengths**

- The proposed notice integration follows the existing API and placement contract: [PageNotice.jsx:45](/Users/mark/Documents/projects/sprinkles/app/src/ui/PageNotice.jsx:45).
- The announcer already supports the proposed polite, self-clearing form message: [useAnnouncer.js:42](/Users/mark/Documents/projects/sprinkles/app/src/ui/useAnnouncer.js:42).

**Concerns**

- **HIGH:** Panels are drawn at 640px while the board uses 600px. Skipping width only on `.sc-panel` and `.sc-acts` is insufficient: the count paragraph is also a measured library element and its block width changes with the panel. The first panel therefore still produces a width mismatch: [13-09-PLAN.md:125](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-09-PLAN.md:125), [13-09-PLAN.md:129](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-09-PLAN.md:129), [page-pieces.html:9049](/Users/mark/Documents/projects/sprinkles/.planning/sketches/018-control-library/page-pieces.html:9049).
- **MEDIUM:** `.sc-panel .sc-h1` and `.sc-read .sc-h1` reset margins with the same specificity as the proposed `.sc-h1:focus` rule. This makes the heading’s negative horizontal focus-room margin depend on stylesheet order, contrary to the port rule: [page-pieces.html:9048](/Users/mark/Documents/projects/sprinkles/.planning/sketches/018-control-library/page-pieces.html:9048), [page-pieces.html:9054](/Users/mark/Documents/projects/sprinkles/.planning/sketches/018-control-library/page-pieces.html:9054), [13-04-PLAN.md:201](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-04-PLAN.md:201).

**Suggestions**

- Reproduce the board’s 600px specimen width through an explicitly approved page-only fixture value.
- Preserve horizontal focus-room margins independently of composite spacing, and test focused panel/reading titles.

**Risk Assessment: HIGH.** The existing skips do not cover the actual layout differences.

## 13-10

**Summary:** The final verification combines the necessary evidence and correctly retains device checks. Two assertions currently overstate what they prove.

**Strengths**

- The browser suite builds into a fresh temporary directory and explicitly closes its resources: [13-10-PLAN.md:120](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-10-PLAN.md:120).
- The plan clearly distinguishes WebKit automation from iPad keyboard and finger verification: [13-10-PLAN.md:163](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-10-PLAN.md:163).

**Concerns**

- **HIGH:** The Tab-walk requires every live control to have a rounded ring, but `link-sheet` deliberately has a square ring. The browser test exempts Sheet look; the walkthrough and device expectations need the same exemption: [13-10-PLAN.md:124](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-10-PLAN.md:124), [13-10-PLAN.md:155](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-10-PLAN.md:155), [CONTRACT.md:41](/Users/mark/Documents/projects/sprinkles/.planning/sketches/018-control-library/CONTRACT.md:41).
- **MEDIUM:** Measuring the horizontal and vertical span of hit-test points does not prove a full 44×44 target. A cross-shaped or disconnected region can satisfy both spans: [13-10-PLAN.md:127](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-10-PLAN.md:127).
- **MEDIUM:** “Focusable” needs a precise definition in the expected Tab-stop set. The live Heading is programmatically focusable with `tabIndex=-1`, but must not be expected in the Tab traversal: [13-10-PLAN.md:124](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-10-PLAN.md:124), [13-04-PLAN.md:211](/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-04-PLAN.md:211).

**Suggestions**

- Apply the Sheet exemption consistently in scripts and human rows.
- Check a contiguous 44×44 hit region and actual activation at representative edge points.
- Define expected Tab stops using nonnegative `tabIndex`, visibility and inert ancestry.
- Keep phase acceptance pending until Mark passes both device rows; automated `PHASE13 PASS` should not imply device completion.

**Risk Assessment: HIGH.** The final gate contains a direct contradiction and two potential false assurances.

## Overall assessment

**Coverage: 10/10 plans reviewed. Overall risk: HIGH until the verification defects are corrected.**

The component architecture and scope boundaries are largely sound. The most important revisions are:

1. Tighten the comparison engine’s state-property tolerances.
2. Restrict Word-specific padding corrections to the Word.
3. Match the State panel’s fixture width.
4. Correct the desktop record-pen opener.
5. Exempt square Sheet rings consistently.

These are targeted plan corrections. They do not require redesigning the library or expanding the milestone.

---

## OpenCode Review

## 13-01

### Summary
Plan `13-01` establishes the pre-edit COMP-04 / D-19 baseline by capturing double-shot SHA-256 hashes of eleven existing app states in Playwright WebKit at `1366×1024` (`13-route-shots.mjs` + `13-baseline.json`) and enforcing an allowlist diff guard against phase-start commit `d640fb72` (`13-unchanged-check.mjs`). While the dual-proof structure (source diff + deterministic WebKit screenshots with a fixed clock and scratch `--outDir`) is sound, two concrete source mismatches in Task 1 will break or weaken the baseline run as written: an unnormalized `PROBE_DIST` path that causes `08-walk-server.mjs` to return `404` for every request on macOS, and a `recipe-record-pen` step that looks for a `VersionRow.jsx` button only rendered below `724px` while leaving the tasting battery (`Radio` and defect `Checkbox` controls) unrendered.

### Strengths
- **Verified phase-start anchor and zero-removal line checks:** `d640fb72` matches the current `app/` tree with zero diff, and both `app/src/router.jsx:169` (`{ path: '/search', Component: SheetCodeSearch },` already has a trailing comma) and `app/src/styles/tokens.css:579-580` end cleanly before `}`, so `git diff -U0 d640fb72` can genuinely pass with zero removed lines when lines are appended.
- **Byte-stability proof before baseline commit:** Shooting each state twice in fresh browser contexts with `context.clock.setFixedTime` and failing on unstable bytes prevents flaky date/IndexedDB state from entering `13-baseline.json`.
- **Working-tree + tracked coverage in `13-unchanged-check.mjs`:** Combining `git diff --name-status --find-renames d640fb72 -- app` (which diffs `d640fb72` against the working tree, covering both committed and uncommitted tracked edits) with `git ls-files --others --exclude-standard -- app` (which skips gitignored `app/dist`) catches every change without duplicating staged files, and parses `app/package.json:18-24` as JSON so trailing-comma churn on `"vitest": "5.0.0"` does not cause a false fail.

### Concerns
- **[HIGH] Unnormalized `PROBE_DIST` triggers `404 Not found` on every request in `08-walk-server.mjs` on macOS:** Task 1's `<verify>` sets `S="${TMPDIR:-/tmp}/sprinkles-13"` and `PROBE_DIST="$S/dist-13-01"`, and Task 1 instructs passing `startServers({ appRoot: PROBE_DIST })`. On macOS, `$TMPDIR` ends with a trailing slash (`/var/folders/.../T/`), leaving a doubled slash `//` in `PROBE_DIST`. In `.planning/milestones/v2.0-phases/08-split-the-recipe-page-along-its-jobs/08-walk-server.mjs:39,48`, `let filePath = path.join(root, relPath)` collapses `//` to `/` (and strips `./` on relative paths), after which `!filePath.startsWith(root)` evaluates to `true` because `root` still contains `//` — returning HTTP `404` for every route. Note that `.planning/milestones/v2.0-phases/12-showing-a-recipe-s-own-scales-and-problems-and-the-whole-loo/12-board-check.mjs:138-139` had to add `path.resolve(...)` with an explicit comment for this exact macOS `$TMPDIR` bug.
- **[HIGH] `recipe-record-pen` misidentifies `VersionRow.jsx`'s below-724 button and leaves `Radio` / defect `Checkbox` controls unrendered:** `<interfaces>` and Task 1 instruct clicking *"the version's filled record act (find it by its words from `VersionRow.jsx`'s map, Record batch, Record tasting or Record another)"* at `1366×1024` *"so the record pen with its Segmented, Checkbox, Radio and axis-mark controls is in the shot."* At `1366px`, `below724` is `false`: in `app/src/ui/VersionRow.jsx:485-500`, `RECORD_ACT_WORDS[standing]` (`className="notebook-action"`) renders **only when `below724` is true**, while at `1366px` the version band's filled button is `"Next version"`. On `/notebook/olive-oil-ice-cream/olive-oil-ice-cream-v1` (which has seeded batch `augustSecondBatch`), `"Record another"` lives in `app/src/ui/BatchRow.jsx` inside `.notebook-log` as an underlined `.text-control.batch-row__record` button (`app/src/ui/BatchRow.test.jsx:225`), not a filled button. Worse, clicking `"Record another"` calls `openNew('log')` (`app/src/ui/useRecordDraft.js:143-149`), where `draft.tastingOpen` starts `false` (`app/src/ui/BatchRow.jsx:962-969`), so `AxesGrid` (`Radio` axis stops at `BatchRow.jsx:1120`) and the tasting defects (`Checkbox` chips) are **not in the DOM at all**.
- **[LOW] `app/dist` protection is stated as a truth but not enforced in `13-route-shots.mjs`:** Unlike `.planning/milestones/v2.0-phases/12-showing-a-recipe-s-own-scales-and-problems-and-the-whole-loo/12-device-steps.mjs:44-59`, `13-route-shots.mjs` does not reject `PROBE_DIST` when `realpathSync(DIST)` resolves to `app/dist`.
- **[LOW] Wave 1 parallel/order assumption on `0 allowed`:** Both `13-01` and `13-02` declare `wave: 1` and `depends_on: []`. Task 2 requires `UNCHANGED PASS 0 allowed, 15 untouched`, which holds only if `13-01` runs before `13-02` modifies `app/package.json` and `app/package-lock.json` (`2 allowed`).

### Suggestions
- Resolve `const DIST = path.resolve(process.env.PROBE_DIST)` before calling `startServers({ appRoot: DIST })`, and reject `DIST` if `realpathSync(DIST)` resolves to `path.join(REPO_ROOT, 'app', 'dist')` (matching `12-device-steps.mjs:44-59`).
- For `recipe-record-pen` at `1366px`, either click `.notebook-log`'s `"Correct"` button (`useRecordDraft.js:158-165`, which opens `amendDraftFromBatch` on `augustSecondBatch` with `tastingOpen: true`) or click `"Record another"` in `.notebook-log` followed by `"Add tasting"` (`BatchRow.jsx:1225`) so `Segmented`, `Checkbox`, and `Radio` (`AxesGrid`) are all genuinely rendered in the shot.

### Risk Assessment
**MEDIUM** — No production source is modified, so regression risk is zero, but the two Task 1 script bugs (`PROBE_DIST` `//` 404 in `08-walk-server.mjs:48` and the `VersionRow.jsx:485` / `BatchRow.jsx:969` selector and tasting-fold mismatch) will either block Task 1 execution or omit `Radio` / defect `Checkbox` coverage from the COMP-04 baseline.

---

## 13-02

### Summary
Plan `13-02` adds `playwright-core@1.63.0` as an exact `devDependency` in `app/package.json`, gated behind a `checkpoint:human-verify` task for package legitimacy and paired with the locally cached WebKit build (`webkit-2359`). Inspecting `/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/package.json:1-34` confirms version `1.63.0` has Apache-2.0 licensing, Microsoft authorship, zero `dependencies`, and no lifecycle `scripts`; the primary execution risks are GSD linked-worktree `node_modules` symlink handling and Wave 1 barrier blocking.

### Strengths
- **Supply-chain discipline:** Pinning `--save-exact playwright-core@1.63.0`, verifying `npm view playwright-core@1.63.0 scripts` has no install hooks before running `npm install`, skipping browser downloads, and locking `app/package.json:18-24` to a single added key directly mitigates install-time tampering.
- **Exact engine pairing verified:** `/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/package.json:3,18-23` exports `./index.mjs` at `1.63.0` and launches the already-installed `webkit-2359` without network fetches.

### Concerns
- **[MEDIUM] Linked-worktree `app/node_modules` symlink handling is set up to halt or mutate main prematurely:** Task 2 checks `test -L app/node_modules` and instructs the agent to run `npm --prefix app install --save-dev --save-exact playwright-core@1.63.0`, then *stop and report* if npm replaces the symlink with a directory or if the main checkout lacks `playwright-core`. When `app/node_modules` is a symlink in a GSD worktree, npm either replaces the symlink (triggering the planned stop) or mutates the main checkout's `node_modules` before the branch merges. In addition, `.planning/milestones/v2.0-phases/12-showing-a-recipe-s-own-scales-and-problems-and-the-whole-loo/12-check.sh:25-26` explicitly notes that `npm --prefix app ...` has hung inside linked worktrees (`cd app && ...` avoids it).
- **[LOW] `gate="blocking-human"` in `wave: 1` stalls Waves 2–8 if wave barriers are strict:** Although `13-03` declares `depends_on: ["13-01"]` and `13-03`–`13-09` have the npx-cache `playwright-core` fallback, GSD wave execution waits for all Wave 1 plans before starting Wave 2, so `13-02`'s human gate blocks Waves 2–8 until approved (though once approved in Wave 1, Waves 2–8 immediately gain `app/node_modules/playwright-core`). Also add `depends_on: ["13-01"]` (or move `13-02` after `13-01`) if sequential non-worktree runs must preserve `13-01` Task 2's `0 allowed` assertion.

### Suggestions
- Run `npm install` and `npm ls` from inside `app` (`(cd app && npm install --save-dev --save-exact playwright-core@1.63.0)`) rather than `npm --prefix app ...` (`12-check.sh:25-26`), and if executing in a worktree with a symlinked `app/node_modules`, use `--package-lock-only` in the worktree followed by `npm ci` in the main checkout on merge (or run `13-02` directly in the main checkout).

### Risk Assessment
**LOW** — Scoped to one zero-script devDependency pin in `app/package.json`; only worktree symlink mechanics require care.

---

## 13-03

### Summary
Plan `13-03` is the architectural tracer: it introduces `app/src/ui/library/Button.jsx`, `base.css`, `Button.css`, the `/components` route (`ComponentsPage.jsx`, `ComponentsActions.jsx`, `ComponentsPage.css`), six tokens in `tokens.css`, guard updates in `tabindex-scan.test.js` and `tokens.test.js`, and the new side-by-side browser engine `13-board-check.mjs` with `13-board-actions.mjs`. All 15 cells of `"Button · Filled"` (7 cells) and `"Button · Outline"` (8 cells) in `.planning/sketches/018-control-library/actions-and-places.html:8940-8951` match the plan's indices and sample text, **but** tracing the code reveals a deterministic Wave 3 test failure seeded by how `tokens.test.js` scans `LIBRARY_DIR`, a missing `busy` click guard in `Button.jsx`, a `:hover` vs `:active`/`[data-busy]` specificity tie in `Button.css`, and three gaps in `13-board-check.mjs`.

### Strengths
- **Complete isolation from placement-dependent rules:** Stripping caller `className`, `style`, and `disabled` in `Button.jsx` while placing literal `tabIndex={0}` after `{...rest}` (matching `app/src/ui/Button.jsx:8`) makes COMP-01, D-03, D-04, and D-07 hold by construction.
- **Explicit defense against `app.css` bare-button rules:** Restating `border-width` and `padding` on hover/pressed counters `app/src/styles/app.css:83-87` (`button:hover { border-width: var(--rule-hover); padding: var(--gap-xs); }`, specificity `(0, 1, 1)`).
- **Verified contrast and token coverage:** In `app/src/styles/tokens.test.js:223-238`, `#ffffff` (`--app-background`) against `#136ed0` (`--app-blue-hover`) and `#1163bc` (`--app-blue-pressed`) clears 4.5:1 (`5.04:1` and `5.94:1`), and adding `'ui/library/Button.jsx'` to `SHARED_CONTROL_FILES` (`app/src/ui/tabindex-scan.test.js:26`) prevents immediate breakage on rule 2 (`tabindex-scan.test.js:90-93`).

### Concerns
- **[HIGH] `jsSourceFiles(LIBRARY_DIR)` in `tokens.test.js` reads `.test.js` files and deterministically breaks Wave 3 (`13-04`):** In `app/src/styles/tokens.test.js:45-52`, `jsSourceFiles(dir)` filters `/\.(js|jsx)$/` **without excluding `.test.` files**, and `allRefs` (`tokens.test.js:68-80`) extracts every `var(--[\w-]+)` across `jsFiles`. Task 1 step 8 adds `jsSourceFiles(LIBRARY_DIR)` to `jsFiles`, and Task 2 adds `--app-radius-box` (with `--app-control-edge`, `--app-size-box`, `--app-field-w-figure`) to `expectedUnread` (`tokens.test.js:124-135`). In Wave 3 (`13-04` Task 1), `app/src/ui/library/library-source.test.js` is created inside `LIBRARY_DIR` with the literal string `'var(--app-radius-box)'` in its allowed-radius list (plus planted `var(--...)` test fixtures). `tokens.test.js` will scan `library-source.test.js`, see `var(--app-radius-box)` as referenced, drop `--app-radius-box` from `unread`, and **fail** `nothing is declared and never read` (`tokens.test.js:91-136`) as well as failing `every var() read resolves` (`tokens.test.js:83-89`) on any synthetic `var(--fake)` fixture. (Verified against current `app/src`: zero tokens in `tokens.css` rely on `.test.` files to be marked read.)
- **[HIGH] `Button.jsx` omits `busy` click/activation suppression after dropping `disabled`:** Because D-04 bans `disabled` (`Button.jsx` strips `disabled`), `13-RESEARCH.md:499` (Pattern 1) explicitly wrote `onClick={busy ? undefined : onClick}`. `13-03-PLAN.md` Task 1 drops that guard and spreads `{...rest}` directly onto `<button>`, meaning clicking or pressing Enter/Space on a `busy` `Button` ("Sending") will still fire `onClick` and cause duplicate actions unless every caller re-implements the guard.
- **[HIGH] `:hover` vs `:active` and `[data-busy]` specificity tie in `Button.css` (and Port Rule 3):** Under `13-board-check.mjs`'s live context (`hasTouch: false`), `@media (hover: hover)` matches while pressing the mouse down at the button's centre (`:hover` AND `:active` both match simultaneously) or hovering a `[data-busy]` button. `.sc-btn:hover`, `.sc-btn:active`, and `.sc-btn[data-busy]` all have specificity `(0, 2, 0)` (and `.sc-btn.sc-btn--outline:...` all tie at `(0, 3, 0)`). `@media` adds zero specificity: if `@media (hover: hover)` is placed at the bottom of `Button.css` (common CSS convention), `.sc-btn:hover` overrides `.sc-btn:active` (painting `--app-blue-hover` instead of `--app-blue-pressed`, failing `live btn-filled pressed` and `live btn-outline pressed`) and overrides `[data-busy]` on hover (violating `CONTRACT.md:28`: *"Busy: the pressed look held"*).
- **[MEDIUM] Three gaps in `13-board-check.mjs`'s engine contract that surface in later waves:**
  1. `PROBE_DIST` must be passed through `path.resolve(...)` before `startServers({ appRoot })`, or `08-walk-server.mjs:48` returns `404` when `$TMPDIR` has a trailing slash.
  2. `skips` (`{ cell, element, check, reason }`) is unused in `13-03`, while `13-04` and `13-09` pass compound CSS selector lists like `element: '.sc-section, .sc-section .sc-h2, .sc-section .sc-body'`. The contract does not state that `skip.element` is a CSS selector tested via `el.matches(skip.element)` rather than equality against `<element>`'s label string.
  3. The element comparison checks `tagName`, `sc-` classes, `textContent`, boxes, and CSS properties, but ignores `<svg>` child shapes (`path`/`circle`/`line` attributes). All five `StatusMark` icons (`13-06`–`13-08`) have identical outer `<svg class="sc-mark">` tags, empty text, `20×20` boxes, and identical CSS, making `13-board-check.mjs` completely blind to wrong status icons.

### Suggestions
- In `app/src/styles/tokens.test.js:47` (or when reading `LIBRARY_DIR`), exclude test files (`!name.includes('.test.')`) so `library-source.test.js` and `*.test.jsx` never pollute `allRefs`.
- In `Button.jsx`, destructure `onClick` and pass `onClick={busy ? undefined : onClick}`, and add a `Button.test.jsx` case asserting a click on `<Button busy onClick={fn}>` does not call `fn`.
- Amend Port Rule 3 so `:active` and `[data-busy]` strictly outrank `:hover` (either by selector specificity such as `.sc-btn:active:active` / `.sc-btn[data-busy][data-busy]` or by an enforced rule in `library-source.test.js` that `@media (hover: hover)` precedes `:active` and `[data-busy]` rules).
- In `13-board-check.mjs`, normalize `PROBE_DIST` with `path.resolve`, specify `appEl.matches(skip.element)` for skips, and compare `<svg>` child element tag names + geometry attributes (`d`, `cx`, `cy`, `r`, `x1`, `y1`, `x2`, `y2`, `viewBox`).

### Risk Assessment
**HIGH** — As the tracer that defines `13-board-check.mjs`, the CSS port rules, and `tokens.test.js` integration for seven downstream waves, any defect here propagates across the phase; the `tokens.test.js` `.test.js` scan collision is guaranteed to break `13-04` unless fixed here.

---

## 13-04

### Summary
Plan `13-04` locks down COMP-03 and the port rules via `tabindex-scan.test.js` (`FROZEN_EXISTING_JSX` of 50 files at `d640fb72`, raw-tag/router-Link/old-control bans, and `.sc-` stylesheet prefix scanning) and `library-source.test.js`, then builds `Heading` (four roles), `Section`, and `Body` alongside the `"Heading"` section of `page-pieces.html`. Verifying `git ls-tree -r --name-only d640fb72 -- app/src` confirms the exact 50-file count, and `page-pieces.html`'s `"Heading"` section matches all 8 cells; the main risks are an inconsistency with `13-PATTERNS.md` over `library/index.js`, a CSS margin-collapsing trap in `"Heading"` cell `#7`, and avoiding over-copying `print.test.js`'s `font-weight` check.

### Strengths
- **Tamper-resistant frozen-list check:** Verifying `FROZEN_EXISTING_JSX` against both disk existence (stale check, matching `app/src/ui/tabindex-scan.test.js:95-103`) and `git ls-tree d640fb72` (exact 50-entry count, verified via git) prevents future agents from silencing COMP-03 by appending new pages to the frozen list.
- **Path-resolved import ban and prelude-only CSS scan:** Resolving relative specifiers with `path.posix` distinguishes `./Button.jsx` (`ui/Button.jsx`, banned) from `./library/Button.jsx` (allowed), and scanning CSS preludes before `{` rather than `readAllRules` avoids throwing on `app/src/styles/fonts.css`'s `@font-face` (`app/src/styles/css-source.js:63-77`) and ignores `var(--app-notebook-desc-leading)` declarations.
- **Pragmatic heading `:focus` choice (A1):** Using `:focus` on `.sc-h1/.sc-lead/.sc-h2/.sc-h3` aligns with `app/src/styles/app.css:610-624` (`.is-landing-focus:focus` and `select:has(+ .select-stop:focus)`), ensuring programmatic `titleRef.current?.focus()` on arrival paints the 2px ring in WebKit even without prior keyboard input.

### Concerns
- **[MEDIUM] Contradiction between `13-PATTERNS.md`/`13-RESEARCH.md` (`ui/library/index.js`) and `library-source.test.js`:** `.planning/phases/13-the-component-library/13-PATTERNS.md:20` (loaded in `13-03`'s `<context>`) and `13-RESEARCH.md:178` list `app/src/ui/library/index.js` as a barrel file, while no plan creates it AND `13-04` Task 1 instructs `library-source.test.js` to read *"every `.jsx` and `.js` there that is not a test"* and assert *"every library component file imports its own stylesheet."* If an executor adds `index.js` per `13-PATTERNS.md`, `library-source.test.js` fails because `index.js` imports no `./index.css`.
- **[MEDIUM] Margin-collapsing trap on `"Heading"` cell `#7` (`div.sc-section` height):** On `.planning/sketches/018-control-library/page-pieces.html` `"Heading"` cell `#7`, `<div class="sc-section" style="margin-top:28px">` contains `<h2 class="sc-h2">This device</h2>` (which has `margin-bottom: var(--gap-s)` = `12px` from `.sc-section > .sc-h2`, `actions-and-places.html:9052`) followed directly by `<p class="sc-body" style="margin-top:6px">`. In WebKit, the `12px` bottom margin and `6px` top margin collapse to `12px`, giving `div.sc-section` a height of `58.8px`. Task 2 wraps `<Body>` inside `<Section>` in a `cp-` wrapper with `margin-top: var(--gap-xs)`: if the executor writes `padding-top: var(--gap-xs)` or `display: flex` on that wrapper instead of `display: block; margin-top: var(--gap-xs)` (with no padding/border), margins will not collapse (`12 + 6 = 18px`), growing `div.sc-section` to `64.8px` and failing `13-board-check.mjs` (since cell `#7`'s skip only covers `offset`, not `height`).
- **[LOW] `print.test.js` `read_first` hazard on numeric `font-weight` and `line-height`:** Task 1 points `read_first` at `app/src/styles/print.test.js:120-175`, where lines `151-152` reject numeric `font-weight` (`/\b\d{3}\b/`) and numeric `line-height`. The sketch 018 `.sc` rules (`actions-and-places.html:8941,9024-9027`) use numeric `font-weight: 400 / 600 / 700 / 800` (like `shell.css:76`); copying `print.test.js:151` would fail `Button.css` and `Heading.css`.
- **[LOW] Planted-file cleanup without `trap` and shallow-clone sensitivity:** Task 1's `<verify>` writes `app/src/ui/PlantedRawControl.jsx` and `app/src/styles/planted-prefix.css` into `app/src` without `trap 'rm -f "$f" "$c"' EXIT`, leaving tracked directories dirty if interrupted; and `execFileSync('git', ['ls-tree', ..., 'd640fb72'])` inside Vitest will fail on shallow CI clones (`fetch-depth: 1`) if CI is enabled in a future milestone.

### Suggestions
- Explicitly state that `ui/library/index.js` is not created (pages import `./library/<Component>.jsx` directly, matching `app/src/ui/`'s existing zero-barrel style), or scope the stylesheet-import check in `library-source.test.js` to `.jsx` component files.
- Note in Task 2 that inside `<Section title="This device">` in cell `#7`, `.sc-section > .sc-h2` already provides `12px` bottom margin (which collapsed with the board's `margin-top: 6px`), so either pass `<Body>` directly inside `<Section>` or ensure the `cp-` wrapper is a plain block `div` with `margin-top: var(--gap-xs)` and zero padding/border.
- Add `trap 'rm -f "$f" "$c"' EXIT` to Task 1's `<verify>` shell snippet, and explicitly note not to copy `print.test.js:151`'s `font-weight` check into `library-source.test.js`. Also clarify that rule (3) checks that each comma-separated selector branch *contains* `.sc-` (so `.sc-link--back span` in `13-05` passes).

### Risk Assessment
**MEDIUM** — High-leverage guard suite; assuming `13-03` fixes `tokens.test.js`'s `.test.` file filter, tightening the `Heading` cell `#7` wrapper styling and `index.js` guidance makes execution straightforward.

---

## 13-05

### Summary
Plan `13-05` implements the `word` variant of `Button` (with its 44×44 `::after` hit area) and `TextLink` (`standalone`, `inline`, `back` variants; `app` and `sheet` looks; `current` rendered as `<span aria-current="page">`), adds `--focus-outline-offset-inline: 0px`, and wires the `"Button · Word"`, `"Link"`, and `sheet-looks.html` `"Link · Sheet look"` sections. Tracing the CSS rules against `actions-and-places.html:8952-8969` and `sheet-looks.html` exposes a **critical CSS regression** between Task 1 and Task 2: Task 1 places `padding: 0 var(--app-pad-word)` onto `.sc-link`'s hover and pressed rules, which in Task 2 will add `4px` inline padding on hover/press to both Inline links and Sheet-look links — breaking board layout, box stability, and four board cells.

### Strengths
- **Coarse-pointer `min-height: auto` override on `.sc-link--word`:** Catching `app/src/styles/app.css:2520-2527` (`@media (pointer: coarse) { button, ... { min-height: var(--touch-min); } }`) and setting `min-height: auto` on `.sc-link--word` keeps the Word's visible box at `43.6×18.2` while preserving the `44×44` `::after` hit target (`actions-and-places.html:8968-8969`).
- **Accessible `current` link pattern:** Rendering `<span aria-current="page">` with no `tabIndex` when `current` is true matches `app/src/ui/UprightRail.jsx:48`, and `tagMap` cleanly accounts for the board's `<a class="sc-link is-current">` on cell `#4` (`actions-and-places`) and cell `#6` (`sheet-looks`).
- **Complete `sheet-looks.html` coverage:** All 5 sections of `sheet-looks.html` and all 7 cells of `"Link · Sheet look"` (`0..1` in `notTargets`, `2..6` in `cells`) match the HTML source verbatim.

### Concerns
- **[HIGH] `padding: 0 var(--app-pad-word)` on `.sc-link` hover/pressed corrupts Inline and Sheet-look links in Task 2:** Task 1 instructs writing `TextLink.css` so `.sc-link`'s hover (`:hover` and `[data-state="hover"]`) and pressed (`:active` and `[data-state="pressed"]`) rules *"also restate `padding: 0 var(--app-pad-word)` (port rule 3)"* because the Word is a `<button>` affected by `app.css:83-87` (`button:hover { padding: var(--gap-xs); }`). However:
  1. `TextLink` renders `<a>` or `<span>`, which `button:hover` **never matches** — only `Button` `variant="word"` (`.sc-link--word`) is a `<button>`.
  2. Both `.sc-link--inline` (`actions-and-places.html:8956`: `padding: 0`) and `.sc-link[data-look="sheet"]` (`actions-and-places.html:8964`: `padding: 0`) also carry `.sc-link`! Because `.sc-link:hover`, `.sc-link[data-state="hover"]`, `.sc-link:active`, and `.sc-link[data-state="pressed"]` have specificity `(0, 2, 0)`, they tie or beat `.sc-link--inline` and `.sc-link[data-look="sheet"]`, injecting `padding: 0 4px` on hover and press! That widens `Link · Sheet look` `#3` and `#4` from `147.8px` to `155.8px`, widens and reflows `Link` `#7` and `#8` inside the sentence, and fails `13-board-check.mjs` on stills, live hover/pressed, and `13-10`'s box-stability test.
- **[MEDIUM] Specificity ties across `.sc-link` variants and states in `TextLink.css`:**
  - `.sc-link[aria-current="page"]` `(0, 2, 0)` (`color: var(--app-text); font-weight: 700; text-decoration: none`) and `.sc-link[data-look="sheet"]` `(0, 2, 0)` (`color: var(--sheet-ink); font-weight: 400`) tie at `(0, 2, 0)` on `color`; `.sc-link[data-look="sheet"][aria-current="page"]` `(0, 3, 0)` should declare `color: var(--sheet-ink); font-weight: 700; text-decoration: none` so it does not rely on rule order.
  - `.sc-link--inline` and `.sc-link--back` must be written `.sc-link.sc-link--inline` and `.sc-link.sc-link--back` `(0, 2, 0)` so they outrank `.sc-link` `(0, 1, 0)` regardless of file/rule order (Port Rule 3).
  - `:active` must outrank `:hover` on both `.sc-link` and `.sc-link--back span` so live `pressed` under `@media (hover: hover)` renders `2px` (`--rule-hover`) rather than `1.5px` (`--rule-baseline`).

### Suggestions
- Keep `TextLink.css` hover/pressed rules setting `text-decoration-thickness` **only** (exact port of `actions-and-places.html:8953-8954`), and place the `button:hover` defense (`padding: 0 var(--app-pad-word)`) in `Button.css` on `.sc-link.sc-link--word:hover` and `.sc-link.sc-link--word:active` where the `<button>` element actually lives.
- Qualify variant selectors as `.sc-link.sc-link--inline` and `.sc-link.sc-link--back`, ensure pressed outranks hover, and set `color: var(--sheet-ink); font-weight: 700; text-decoration: none` on `.sc-link[data-look="sheet"][aria-current="page"]`.

### Risk Assessment
**HIGH** — Putting `padding: 0 var(--app-pad-word)` on `.sc-link` hover/pressed in Task 1 will directly fail Task 2's Inline and Sheet-look board checks unless moved to `.sc-link.sc-link--word` in `Button.css`.

---

## 13-06

### Summary
Plan `13-06` builds `StatusMark` (the five SVG status icons at `20px` icon and `28px` lead sizes) and the pure `BarStatusItem` (`state`, `to`, `current`, and caller words as `children` per Mark's 2026-11-30 D-17 amendment), adds `--app-surface-pressed: var(--app-divider)` to `tokens.css`, and completes `actions-and-places.html` coverage (`--complete`). Checking `actions-and-places.html:8970-8975` and all 27 cells of `"Bar status item, with its five Status marks"` confirms cell indices `0..22` and `notTargets` `23..26` are exact; the primary concerns are `:hover` vs `:active`/`[aria-current="page"]` specificity in `BarStatusItem.css` and ensuring `StatusMark` SVG shapes are actually verified.

### Strengths
- **Faithful D-17 purity and enforcement:** `BarStatusItem` takes `state` and `children` with no count prop, store import, or sync hook, and `BarStatusItem.test.jsx` explicitly inspects source imports to keep it pure until Phase 17 places it in `Shell.jsx`.
- **Non-growing attention border arithmetic:** Porting `.sc-status[data-status="attention"]` (`actions-and-places.html:8975`) with `border: var(--app-rule-row) solid var(--app-text); padding: calc(var(--gap-s) - var(--app-rule-row)) calc(var(--gap-m) - var(--app-rule-row))` keeps all 23 item states at an exact `44px` height without colour-only signalling.
- **Exact `actions-and-places.html` section accounting:** Top-level `notTargets` (`'Place · as built'` and `'Tokens to add in Phase 13 · the only values on the four boards that tokens.css does not carry'`) match the board's exact `<h3>` strings.

### Concerns
- **[MEDIUM] `:hover` vs `:active` and `[aria-current="page"]` specificity tie in `BarStatusItem.css`:** `.sc-status:hover` (`background: var(--app-surface-subtle)`), `.sc-status:active` (`background: var(--app-surface-pressed)`), and `.sc-status[aria-current="page"]` (`background: var(--app-surface-subtle); font-weight: 600`) all have specificity `(0, 2, 0)`. In `13-board-check.mjs`'s live context (`hasTouch: false`), pressing the mouse on `status-waiting` matches both `:hover` and `:active`; if `@media (hover: hover) { .sc-status:hover { ... } }` appears after `.sc-status:active`, `:hover` wins and `live status-waiting pressed` fails (`#f3f4f2` vs `#d6dad7`). Similarly, pressing a `current` item should still show `--app-surface-pressed`.
- **[MEDIUM] Board check does not distinguish the five `StatusMark` SVGs on cells `0..14`:** In cells `11..14` (two-phrase lines: `offline`, `up-to-date`, `attention`, `attention`), `attention` adds a border, but `offline`, `up-to-date`, `waiting`, and `sending` differ **only** in their inner `<svg>` child paths. Unless `13-board-check.mjs` (`13-03`) compares `<svg>` child geometry, passing the wrong `state` among those four on `/components` passes `13-board-check.mjs` silently.

### Suggestions
- Ensure `.sc-status:active` (and `[data-state="pressed"]`) outranks both `.sc-status:hover` and `.sc-status[aria-current="page"]` in `BarStatusItem.css` (e.g., `.sc-status.sc-status:active, .sc-status.sc-status[data-state="pressed"]`).
- Pair `BarStatusItem.test.jsx`'s SVG path assertions with SVG child comparison in `13-board-check.mjs` (`13-03`) so cells `0..14` verify every mark on the rendered page.

### Risk Assessment
**LOW** — Small, self-contained pure components; resolving the `:hover`/`:active` specificity order ensures the live pressed check passes on the first run.

---

## 13-07

### Summary
Plan `13-07` builds `ResultLine` (`plain` and `advice` variants, omitted from the DOM when empty) and `StateBlock` (lead-sized `StatusMark`, `Heading` kind `lead`, `Body` detail, optional `ResultLine`, and optional right-hand `Button`), appends the eleventh and final token (`--app-col-page: 640px`) to `tokens.css`, and wires `"State block"` (8 cells) and `"Result line"` (6 cells) onto `ComponentsPieces.jsx` and `13-board-pieces.mjs`. Checking `.planning/sketches/018-control-library/page-pieces.html` and `actions-and-places.html:9031-9038` confirms every CSS selector, specificity relationship, cell index, and `tagMap` (`span` → `p` on `"Result line"` cell `#4`) aligns cleanly.

### Strengths
- **Clean CSS specificity across component boundaries:** `.sc-advice .sc-body` and `.sc-state__words .sc-body` / `.sc-state__words .sc-result` (`actions-and-places.html:9033,9037-9038`) all sit at `(0, 2, 0)`, cleanly outranking `Body.css`'s `.sc-body` `(0, 1, 0)` and `ResultLine.css`'s `.sc-result` `(0, 1, 0)` regardless of Vite bundle order.
- **Complete token verification:** Task 1's acceptance criterion programmatically verifies all eleven tokens from `CONTRACT.md:49-61` exist in `app/src/styles/tokens.css`, closing Pitfall 4 ("ten tokens is eleven").
- **Verified `tagMap` geometry on `"Result line"` cell `#4`:** Inside the `display: inline-flex; align-items: center; gap: var(--gap-s)` wrapper, `<p class="sc-result">` (`margin: 0`) becomes a flex item with identical computed `display: block`, `69.5×19.6` box, and `(119.9, 12.2)` offset to the board's `<span class="sc-result">`.

### Concerns
- **[LOW] Live `StateBlock` press interaction is required by `must_haves` but untested until Wave 9 (`13-10`):** `must_haves.truths` states *"on `/components` the live State block's Send now shows its Result line and moves focus to its Lead"*, yet `StateBlock.test.jsx`'s `<behavior>` list only tests static `StateBlock` / `ResultLine` mounts and `13-board-pieces.mjs` only checks `live: [{ id: 'state-live', rest: 0 }]`. Any mistake in `ComponentsPieces.jsx`'s `Send now` handler or `leadRef.current?.focus()` goes undetected in Wave 6 and only surfaces in Wave 9 (`13-tab-walk.mjs`).
- **[LOW] Empty-string/whitespace handling and `leadState` attribute cleanliness:** `ResultLine` checks `children === null || children === undefined || children === '' || children === false`; ensure `leadState` on `StateBlock` passes `data-state={leadState || undefined}` so live instances do not emit `data-state=""`.

### Suggestions
- Add one jsdom interaction test in `ComponentsPage.test.jsx` (or `StateBlock.test.jsx`) that clicks `"Send now"` inside `[data-live="state-live"]` and asserts the `ResultLine` `"No connection. Changes stay on this device."` appears and `document.activeElement` moves to the `"Offline"` `<h2>` Lead heading.

### Risk Assessment
**LOW** — Very clean alignment with `page-pieces.html` and `CONTRACT.md` §5; minimal layout or specificity risk.

---

## 13-08

### Summary
Plan `13-08` builds `Actions`, `InPlaceChoice`, and `EntryList`/`EntryRow`, placing `"In-place choice"` (4 cells) and `"Entry row"` (3 cells) into `ComponentsPieces.jsx` between `"State block"` and `"Result line"` to preserve board order. Inspecting the actual HTML of `.planning/sketches/018-control-library/page-pieces.html` reveals **one high-severity functional/design bug** (`InPlaceChoice` hardcodes `StatusMark kind="attention"`, contradicting cell `#3` on the board which uses the `offline` mark on its second warning line) and **one medium-severity board mismatch** (Task 1 misdescribes `"Entry row"` cell `#2` as having no actions, when the board actually renders two rows that still carry their `Open batch` / `Open version` links without `Clear`).

### Strengths
- **Caller-controlled button order in `Actions`:** Rendering children verbatim in `<div className="sc-acts">` preserves the contract's Cancel-first rule (`actions-and-places.html` `"Button · Outline"` cell `#6` and `page-pieces.html` `"In-place choice"` cells `#1..#3`) without magic prop sorting.
- **Keyboard focus recovery on row removal and choice cancel:** Moving focus to the next row's link (or previous row / section heading when last) on `Clear`, and returning focus to `Sign out` on `Cancel`, prevents keyboard focus loss (`T-13-19`).

### Concerns
- **[HIGH] `InPlaceChoice` hardcodes `<StatusMark kind="attention" />` on every warning, violating `page-pieces.html` `"In-place choice"` cell `#3`:** `must_haves.truths`, `<behavior>`, and `<action>` specify `warnings = []` as strings rendered as `<p className="sc-choice__warn"><StatusMark kind="attention" /><span>{warning}</span></p>`. Inspecting `.planning/sketches/018-control-library/page-pieces.html` `"In-place choice"` cell `#3` (`[Open, with two lines]`) shows two different marks:
  - Line 1 (`"3 changes have not been sent. They stay on this device only."`): `<path d="M12 4.5v10"/><circle cx="12" cy="19" r="1.2"/>` (**`attention`**)
  - Line 2 (`"No connection. This device signs out fully when it next connects."`): `<circle cx="12" cy="12" r="7"/><line x1="7.05" y1="7.05" x2="16.95" y2="16.95"/>` (**`offline`**)
  Hardcoding `kind="attention"` draws the wrong mark on `/components` cell `#3` and prevents Phase 18's sign-out choice from showing the offline mark designed in sketch 018.
- **[MEDIUM] `"Entry row"` cell `#2` (`[Without action]`) is misdescribed in `<action>`:** Task 1 instructs rendering *"cell 2 the list without actions."* In `.planning/sketches/018-control-library/page-pieces.html` `"Entry row"` cell `#2`, `"Without action"` means **without the `Clear` Word button**, not without `actions`: cell `#2` renders **two** entries (`Batch 12 Nov, Pineapple` and `Pineapple, version 2`), and **each still renders `<span class="sc-entry__acts"><a class="sc-link" data-look="app" tabindex="0">Open batch</a></span>` / `Open version`** (`11` `sc-` elements total, text column `541.9px` wide). If the executor passes no `actions` prop for cell `#2`, `EntryRow` omits `<span className="sc-entry__acts">` and `<TextLink>`, failing `13-board-check.mjs` on element count (`7` vs `11`) and row widths (`640px` vs `541.9px`).
- **[LOW] `InPlaceChoice` runs `questionRef.current?.focus()` on mount inside `inert` stills:** Cells `1..3` mount three open `InPlaceChoice` stills inside `<div className="cp-stage" inert>` with `questionState="focus"`. On initial page mount, React runs child effects before `ComponentsPage`'s parent effect so `ComponentsPage` reclaims focus onto `<h1>Components</h1>`, but in `jsdom` (which does not block `.focus()` inside `inert`) any standalone re-mount of `ComponentsPieces` would move `document.activeElement` into an inert still.

### Suggestions
- Support `{ mark = 'attention', text }` objects (or strings defaulting to `mark: 'attention'`) in `InPlaceChoice`'s `warnings` prop, and pass `{ mark: 'offline', text: 'No connection. This device signs out fully when it next connects.' }` for cell `#3`'s second warning.
- Clarify in Task 1 that `"Entry row"` cell `#2` on `/components` renders the board's two entries with their `Open batch` / `Open version` `TextLink` in `actions` (and no `Clear` button), while keeping the unit test in `pieces.test.jsx` that `EntryRow` omits `span.sc-entry__acts` when `actions` is omitted.
- Guard `InPlaceChoice`'s mount focus effect with `if (!questionState && !questionRef.current?.closest('[inert]')) questionRef.current?.focus();`.

### Risk Assessment
**MEDIUM** — Both board discrepancies (`InPlaceChoice` cell `#3`'s `offline` mark and `EntryRow` cell `#2`'s retained links) are straightforward to fix once identified, and fixing them prevents guaranteed board/design mismatches.

---

## 13-09

### Summary
Plan `13-09` completes the component library and `page-pieces.html` by building `StatePanel` and `ReadingLayout`, rendering the existing `PageNotice` and `useAnnouncer` unchanged (D-06), and running `13-board-check.mjs` with `--complete` across all three boards. Measuring `.planning/sketches/018-control-library/page-pieces.html` directly in Playwright WebKit at `1366×1024` uncovers **two deterministic `13-board-check.mjs` layout failures** in Task 1: the `State panel` width skip list omits `.sc-body` and `.sc-count` (which widen by `40px` when moving from the board's `600px` panel to the plan's `640px` wrapper), and `.cp-stage--bleed` inside flex `.cp-row > .cp-cell` shrink-wraps instead of stretching to `1366px` for `Reading layout`.

### Strengths
- **Zero-touch reuse of `PageNotice` and `useAnnouncer` (D-06):** Rendering `<PageNotice message={message} />` before `.cp-page` matches `app/src/ui/PageNotice.jsx:48-57`, neutralising `.page-status-anchor` and `.page-status` (`app/src/styles/app.css:345-364,408-413`) only inside `.cp-notice-still` mirrors `.asb` on the board (`actions-and-places.html:8932,8935`), and keeping notice stills inside `inert` stages prevents spurious screen-reader live announcements (`T-13-18`).
- **Clean separation of board placeholder bars (`A8`):** Keeping `.sc-bars` out of `ReadingLayout.css` and rendering `.cp-bars` in `ComponentsPieces.jsx` avoids shipping specimen-only rules in the library.

### Concerns
- **[HIGH] `State panel` width skips omit `.sc-body` and `.sc-count`, causing a guaranteed `40px` width failure on cells `#0..#3`:** On `.planning/sketches/018-control-library/page-pieces.html`, each `.sc-panel` has inline `style="width:600px"` and `padding: var(--gap-page)` (`48px`), giving a `504px` content box. Measured in WebKit at `1366×1024`, block children `<p class="sc-body">` (`max-width: var(--measure-prose)` = `65ch` ≈ `598.9px` > `504px`) and `<p class="sc-count">` both fill that box at **`504px` wide**. Task 1 places each `StatePanel` inside a `cp-` wrapper of `width: var(--app-col-page)` (`640px` → `544px` content box), where `p.sc-body` and `p.sc-count` measure **`544px` wide** (`+40px` wider than the board, while height stays `22.5px`). Because Task 1 sets `skips` only on `element: '.sc-panel, .sc-acts'`, `13-board-check.mjs` will fail cells `#0..#3` on `p.sc-body` width (`board=504 app=544`) and cell `#0` on `p.sc-count` width (`board=504 app=544`).
- **[HIGH] `.cp-stage--bleed` inside flex `.cp-row > .cp-cell` shrink-wraps to ~`513px` instead of spanning `1366px`:** In `13-03-PLAN.md`, `.cp-row` has `display: flex; align-items: flex-start` and `.cp-cell` has `display: flex; flex-direction: column; align-items: flex-start`. On `page-pieces.html`, `.lb-stage--bleed` has explicit `width: 1366px; margin-left: -48px` and `<div class="sc-read" style="width:1366px">`, making `div.sc-read` `1366px` wide and `p.sc-date` `1270px` wide in WebKit. In Task 1, `cp-stage--bleed` is given only `display: block; padding: 0; margin-inline: calc(-1 * var(--gap-page))`: inside a shrink-to-fit `.cp-cell` with `align-items: flex-start`, `width: auto` with negative inline margins does **not** expand to `1366px` — it shrink-wraps to the widest intrinsic heading (`h1.sc-h1` ≈ `417.4px` + `96px` = `513.4px`), failing `Reading layout #0` (and `reading-live`) on both `div.sc-read` (`513.4px` vs `1366px`) and `p.sc-date` (`417.4px` vs `1270px`).
- **[LOW] `ReadingLayout` children convention vs `<Section>`:** On `page-pieces.html` `"Reading layout"` cell `#0`, `div.sc-read` holds bare `<h2 class="sc-h2">` headings styled by `.sc-read .sc-h2 { margin: var(--gap-l) 0 var(--gap-xs) }` (`actions-and-places.html:9056`, specificity `(0, 2, 0)`), not `<Section>` (`div.sc-section > h2.sc-h2`, `actions-and-places.html:9051-9052`, also `(0, 2, 0)` with `margin-top: 32px` on `.sc-section` and `margin-bottom: 12px` on `.sc-h2`). Without a header comment on `ReadingLayout.jsx`, Phase 14's policy page could nest `<Section>` inside `<ReadingLayout>` and get double top spacing plus a `(0, 2, 0)` bottom-margin tie.

### Suggestions
- Expand the `State panel` width skip in `13-board-pieces.mjs` to `element: '.sc-panel, .sc-body, .sc-count, .sc-acts'`.
- In `ComponentsPage.css`, stretch the bleed cell and stage (`width: 100%` on the `.cp-cell` holding `.cp-stage--bleed`, e.g. `.cp-cell:has(> .cp-stage--bleed) { width: 100%; }`, and `align-self: stretch` on `.cp-stage--bleed`) so `div.sc-read` naturally measures `1366px` and `p.sc-date` measures `1270px` with no width skips needed (verified in headless WebKit at `1366×1024`: `clientWidth` is `1366` in both `hasTouch: true` and `hasTouch: false`).
- Document in `ReadingLayout.jsx`'s header comment that callers pass `<Heading kind="section">` + `<Body>` children directly rather than `<Section>`.

### Risk Assessment
**HIGH** — Both the `State panel` width skip omission (`504px` vs `544px`) and the `.cp-stage--bleed` flexbox shrink-wrap (`513px` vs `1366px`) are guaranteed to fail `13-board-check.mjs` in Task 1's `<verify>` until adjusted.

---

## 13-10

### Summary
Plan `13-10` delivers the final verification and documentation layer: `app/tests/components-ring.test.js` (D-18 WebKit focus-ring corner sweep, hover/pressed box stability, and `word-clear` 44×44 hit-area check inside `npx vitest run`), `13-tab-walk.mjs` + `13-ipad-rows.md` (D-03 WebKit walk and Mark's List iPad check rows), `13-check.sh` (single end-to-end phase gate), and updates to `CONVENTIONS.md`, `.claude/CLAUDE.md`, and sketch 018's `README.md`/`CONTRACT.md` without shifting line numbers. Checking line counts (`wc -l` is `141` on `README.md` and `63` on `CONTRACT.md`) and probing Vite 8 `preview()` + WebKit confirm the overall harness works, **but** two concrete bugs in Task 1 and Task 2 will break `components-ring.test.js` and `13-tab-walk.mjs` / `13-ipad-rows.md` as written.

### Strengths
- **Real-engine D-18 proof with negative self-test:** Building into `fs.mkdtempSync(path.join(os.tmpdir(), ...))`, serving via Vite's `preview()` on `127.0.0.1` (verified against `app/node_modules/vite`: returns `200` with SPA fallback on `/components`), testing both stills and live Tab stops in WebKit, and injecting `border-radius: 0 !important` to prove the sweep fails closes D-18 completely without touching `app/dist`.
- **Line-stable documentation updates:** `README.md` (`141` lines, Open item at line `72`) and `CONTRACT.md` (`63` lines, Open item at line `43`) keep their exact line counts so research and audit citations never drift, and `.claude/CLAUDE.md:38-50` is edited by hand rather than running the destructive generator.

### Concerns
- **[HIGH] `components-ring.test.js` Test 5 (`document.elementFromPoint` on `word-clear`) fails without `scrollIntoView({ block: 'center' })`:** `document.elementFromPoint(x, y)` takes **viewport** coordinates (`0 <= y < 1024`) and returns `null` outside the viewport. On `/components`, `data-live="word-clear"` sits after the shell header, page title, and both `Button · Filled` and `Button · Outline` sections (~`950–1080px` from the top — near or past `y = 1024` at `scrollY = 0`). Furthermore, if scrolled with default `el.scrollIntoView()` (`block: 'start'`), `app/src/styles/shell.css:69-71` (`html { scroll-padding-top: var(--app-size-header-h); }` = `57px`) aligns the `18.2px`-tall button's top edge at `y = 57px`, meaning the top `12.9px` of its `44px` `::after` hit area (`y = 44.1..57px`) sits **underneath sticky `<header class="shell__head">`** (`0..57px`, `z-index: 11`, `shell.css:50-62`), so `elementFromPoint` returns `.shell__head` instead of `word-clear` and measures only ~`31px` tall!
- **[HIGH] `13-tab-walk.mjs` and `13-ipad-rows.md` assert a "rounded ring" on every live Tab stop, forgetting `link-sheet` (`data-look="sheet"`) has a square ring:** `ComponentsSheet` (`13-05`) renders `data-live="link-sheet"` (`<TextLink look="sheet" to="/components">Back to the recipe list</TextLink>`) at the bottom of `.cp-page`. By `CONTRACT.md:41` and D-18, Sheet-look rings are **square (`border-radius: 0`)**. While Task 1 Test 2 explicitly exempts `[data-look="sheet"]`, Task 2's `13-tab-walk.mjs` (*"the live controls come in page order, each with a rounded ring"*) and `<human-check>` / `13-ipad-rows.md` (*"every control reached by Tab with a rounded ring"*) omit the Sheet-look exemption — causing `13-tab-walk.mjs` to fail on `link-sheet` and giving Mark an inaccurate expectation on the final Tab stop on his iPad.
- **[MEDIUM] Inverted wording in `components-ring.test.js` Test 2 (`"focusable elements carrying or holding data-live"`) and `tabindex="-1"` live headings:** On composite live specimens (`link-inline`, `state-live`, `choice-live`, `entries-live`, `panel-live`, `reading-live`), `data-live` sits on an **ancestor wrapper** around the `[tabindex="0"]` controls (`el.closest('[data-live]')`), whereas *"holding `data-live`"* reads as `el.querySelector('[data-live]')` (the inverse). In addition, `heading-section`, `StateBlock`'s Lead `h2`, and `StatePanel`/`ReadingLayout`'s `h1` carry `tabindex="-1"` inside `[data-live]` (programmatically focusable, not sequential Tab stops).
- **[MEDIUM] Vitest's default `5000ms` per-test timeout (`app/vitest.config.js:6-9`) and `PROBE_DIST` normalization in `13-tab-walk.mjs`:** Task 1 sets a `120s` timeout on `beforeAll` for `vite build`, but leaves the 5 `it(...)` tests at Vitest's `5000ms` default; under full-suite parallel worker load (`npx vitest run`), ~35–45 sequential WebKit `Tab` presses in Test 2 or hover/mousedown loops in Test 4 can exceed `5s`. Also, `13-tab-walk.mjs` needs `path.resolve(process.env.PROBE_DIST)` so `08-walk-server.mjs:48` does not return `404` on `$TMPDIR` `//`.
- **[LOW] Entering `/components` from iPad Safari's URL bar can leave UIKit responder in browser chrome:** Because `/components` is reachable by URL only (D-13, unlike `/notebook/new` in `12-ipad-rows.md` which navigated in-app), `.planning/debug/ipad-tab-never-enters-app.md:28-35` and `.planning/notes/2026-10-01-engineering-notes.md:18` document that iPadOS Safari may keep keyboard focus in Safari's toolbar until the maker taps inside the page once.

### Suggestions
- In `components-ring.test.js` Test 5, call `await word.evaluate((el) => el.scrollIntoView({ block: 'center' }))` before reading `getBoundingClientRect()` and probing `document.elementFromPoint`.
- In `13-tab-walk.mjs` and `13-ipad-rows.md` (`check-p13-components-tab-walk`), state explicitly that every App-look live control shows a rounded ring (`>= 4px`) while the Sheet-look link (`Back to the recipe list`, `[data-look="sheet"]`) at the end shows a square ring (`0px`).
- In `components-ring.test.js` Test 2, define the expected Tab-stop set explicitly as `[...document.querySelectorAll('.cp-page [tabindex="0"]')].filter((el) => el.closest('[data-live]') && !el.closest('[inert]'))`, and pass `{ timeout: 30_000 }` on the `describe` block (or per test).
- In `13-ipad-rows.md` set-up, note that after opening `/components` from Safari's address bar (with Full Keyboard Access off), if `Tab` moves across Safari's toolbar rather than from the ringed `"Components"` title, tap the `"Components"` heading once and then press `Tab`; also normalize `PROBE_DIST` with `path.resolve(...)` in `13-tab-walk.mjs`.

### Risk Assessment
**MEDIUM** — No app source files change in `13-10`, so build safety is preserved, but fixing the `word-clear` viewport centering, the `[data-look="sheet"]` square-ring exemption in `13-tab-walk.mjs`/`13-ipad-rows.md`, and the Test 2 selector/timeout prevents avoidable failures in the final gate.

---

## Cross-Plan Comparison & Overall Phase Assessment

### Architecture & Goal Alignment
Across the 10 plans, the phase design is remarkably faithful to `13-CONTEXT.md` (D-01 through D-19), `CONTRACT.md`, and COMP-01..COMP-04:
- **Board completeness verified:** Checking all three HTML boards (`actions-and-places.html`, `page-pieces.html`, `sheet-looks.html`) confirms every section title, cell count, `notTargets` entry, and `tagMap` entry across `13-03` through `13-09` sums to 100% of the boards' `.lb-sec` and `.lb-cell` elements, and all 11 tokens from `CONTRACT.md:49-61` are accounted for across `13-03`, `13-04`, `13-05`, `13-06`, and `13-07`.
- **Sequential wave bottleneck (low structural friction, worth noting):** Plans `13-03` through `13-10` form an 8-wave serial chain (`Wave 2` → `Wave 9`) because every component plan edits `ComponentsActions.jsx`/`ComponentsPieces.jsx`, `tokens.css`, and the shared board spec files (`13-board-actions.mjs`, `13-board-pieces.mjs`). That serialization intentionally eliminates merge conflicts in GSD worktree execution at the cost of running `vite build` + WebKit checks at every wave.

### Top Must-Fix Items Before Execution (`HIGH` Severity)
1. **`08-walk-server.mjs:48` `PROBE_DIST` `path.resolve` (`13-01`, `13-03`, `13-10`):** Normalize `process.env.PROBE_DIST` with `path.resolve(...)` in `13-route-shots.mjs`, `13-board-check.mjs`, and `13-tab-walk.mjs` so macOS `$TMPDIR`'s trailing slash (`//`) does not make `!filePath.startsWith(root)` return `404` on every request.
2. **`tokens.test.js:47` `.test.` file exclusion (`13-03` → breaks `13-04`):** Filter out `.test.` files when scanning `LIBRARY_DIR` (or in `jsSourceFiles`) so `library-source.test.js` mentioning `'var(--app-radius-box)'` does not break `expectedUnread` in `tokens.test.js:124-135`.
3. **Move `padding: 0 var(--app-pad-word)` off `.sc-link` hover/pressed onto `.sc-link.sc-link--word` (`13-05`):** Keeping `padding: 0 4px` on `.sc-link` hover/pressed corrupts `.sc-link--inline` and `.sc-link[data-look="sheet"]` (`padding: 0`), breaking four board cells and box stability.
4. **`:hover` vs `:active`/`[data-busy]` specificity and `Button` `busy` `onClick` guard (`13-03`, `13-05`, `13-06`):** Ensure `:active` and `[data-busy]` outrank `:hover` under `@media (hover: hover)`, and suppress `onClick` when `busy` is true in `Button.jsx`.
5. **`InPlaceChoice` per-warning mark kind (`13-08` + `13-03` SVG check):** Support `offline` alongside `attention` in `InPlaceChoice` `warnings` (matching `page-pieces.html` `"In-place choice"` cell `#3`), clarify `"Entry row"` cell `#2` keeps its navigation links, and compare `<svg>` child geometry in `13-board-check.mjs`.
6. **`State panel` width skips and `.cp-stage--bleed` flexbox stretching (`13-09`):** Add `.sc-body, .sc-count` to `State panel`'s width skip (`504px` at `600px` vs `544px` at `640px`), and set `width: 100%` on the bleed `.cp-cell` + `align-self: stretch` on `.cp-stage--bleed` so `Reading layout` spans `1366px`.
7. **`13-01` `recipe-record-pen` selector/tasting state & `13-10` `word-clear` centering + Sheet-look square ring:** Open `"Correct"` (or `"Record another"` + `"Add tasting"`) in `.notebook-log` at `1366px` in `13-01`; center `word-clear` with `scrollIntoView({ block: 'center' })` clear of sticky `.shell__head` in `13-10` Task 1; and exempt `link-sheet`'s square ring in `13-tab-walk.mjs` and `13-ipad-rows.md`.

### Overall Phase Risk: **MEDIUM**
The product and visual contract are completely settled in sketch 018, existing destinations remain untouched (COMP-04), and there are no runtime dependencies added. Resolving the seven concrete CSS/test/harness mechanics above before running Wave 1 turns probable mid-phase test failures into a smooth, deterministic pass.

---

## Consensus Summary

Two reviewers ran: Codex (gpt-6.1-sol) and OpenCode (gemini-4-carbon). Both read the repository and cite `file:line` evidence, so both count at full weight. Codex could not launch WebKit in its environment; OpenCode reports measuring the boards in WebKit. Neither finding below has been re-verified by the orchestrator. Both reviewers judge the component design and the scope boundaries sound; every concern is about the checks, the CSS port, or a harness detail, and each is a targeted plan correction.

### Agreed Strengths

- The baseline-first order and the unchanged-files check (committed, uncommitted and untracked changes) genuinely prove COMP-04 (13-01).
- The `playwright-core` addition is narrow, exact-pinned and gated on a real browser launch (13-02).
- The library Button keeps a literal `tabIndex={0}` after the spread, following the working `app/src/ui/Button.jsx` (13-03).
- The frozen-list scan builds on the existing stale-exemption pattern in `tabindex-scan.test.js` (13-04).
- The Word button's 44 by 44 pseudo-element tap area and the explicit Sheet look match the board (13-05).
- BarStatusItem follows the amended D-17: state plus the caller's words, no count prop; attention is shown by shape and border, not colour (13-06).
- The `--app-col-page` token lands with a real consumer; empty Result lines are omitted (13-07).
- Focus return after Cancel and after Clear is planned (13-08).
- PageNotice and the announcer are reused unchanged (13-09).
- The final suite builds into a temporary directory and keeps device checks separate from automation (13-10).

### Agreed Concerns

Raised by both reviewers, highest priority:

1. **13-01, HIGH: the record-pen baseline shot targets a control that does not render at 1366.** The version's filled record act renders only below 724 (`app/src/ui/VersionRow.jsx:485`); "Record another" is a text control in `BatchRow.jsx`. OpenCode adds that opening it leaves the tasting controls (Radio, defect Checkbox) out of the DOM, so the baseline would miss them.
2. **13-05, HIGH: the hover and pressed padding is put on `.sc-link`, not on the Word only.** It outranks the zero padding of Inline links and Sheet-look links, so they gain 4px of side padding on hover and press, which breaks the board comparison and box stability. Move it to `.sc-link--word`.
3. **13-09, HIGH: the State panel is drawn at 640 where the board uses 600, and the width skips do not cover the body and count paragraphs.** The board check fails on a 40px width difference.
4. **13-10, HIGH: the Tab walk and the iPad row expect a rounded ring on every live control, but the Sheet-look link has a square ring by contract.** The browser test exempts it; the walk script and the iPad steps do not.
5. **13-03/13-04, MEDIUM to HIGH: `jsSourceFiles()` in `tokens.test.js` reads test files.** Extending it to the library lets fixture strings count as token consumers. OpenCode traces this to a certain failure in wave 3, where `library-source.test.js` names `var(--app-radius-box)` while that token sits in `expectedUnread`.
6. **13-10, MEDIUM: the expected Tab-stop set is loosely worded.** Live headings carry `tabindex="-1"` and must not be expected in the Tab order.
7. **13-08, MEDIUM: "Entry row, without action" still carries its Open links on the board;** only Clear is absent. The plan's wording reads as no actions at all.
8. **13-04, MEDIUM/LOW: `git ls-tree d640fb72` inside the permanent test suite needs full history** and fails on a shallow checkout.
9. **Pressed against hover and current precedence (13-06, both; 13-03 and 13-05, OpenCode):** the state selectors tie on specificity, so which look wins depends on rule order.
10. **13-01, MEDIUM/LOW: `app/dist` being untouched is asserted, not enforced;** `git status` cannot see it because it is ignored.
11. **13-07, MEDIUM/LOW: the live Send now result-and-focus behaviour is not exercised until wave 9.**

### Divergent Views

Raised by one reviewer only; worth checking before replanning:

- **OpenCode, HIGH (13-01, 13-03, 13-10): `PROBE_DIST` built from macOS `$TMPDIR` has a doubled slash, and `08-walk-server.mjs:48` then answers 404 to every request.** Needs `path.resolve`. Phase 12's board check carries a comment about exactly this.
- **OpenCode, HIGH (13-03): the library Button drops the research's `onClick={busy ? undefined : onClick}` guard,** so a busy button still fires its action.
- **OpenCode, HIGH (13-08): `InPlaceChoice` hardcodes the attention mark,** while the board's two-line cell uses the offline mark on its second line.
- **OpenCode, MEDIUM (13-03, 13-06): the board check does not compare SVG child shapes,** so a wrong status mark passes.
- **OpenCode, HIGH (13-09): the full-bleed Reading layout stage shrink-wraps inside the flex cell** (about 513px against 1366px).
- **OpenCode, HIGH (13-10): the tap-area test probes `elementFromPoint` without scrolling the Word button clear of the sticky header.**
- **OpenCode, MEDIUM (13-02): `npm --prefix app` has hung in linked worktrees before** (`12-check.sh:25`); the install step should `cd app`.
- **OpenCode, MEDIUM (13-10): Vitest's 5 second default per-test timeout** against a long WebKit Tab sweep.
- **OpenCode, MEDIUM (13-04): research and the pattern map still list a `library/index.js` barrel** that no plan creates; the source test would fail if an executor adds it. Also a margin-collapse trap in Heading cell 7.
- **Codex, HIGH (13-03): the board check allows 1px tolerance on lengths, including underline thickness,** where rest, hover and pressed are 1px, 1.5px and 2px. A missing hover change can pass.
- **Codex, MEDIUM (13-03): no app-ready or fonts-ready barrier before measuring; and the tracer task carries the whole comparison engine.**
- **Codex, MEDIUM (13-02): the lockfile is on the allow list, so transitive drift is not checked.**
- **Codex, MEDIUM (13-04): the stylesheet guard does not catch placement selectors** such as `.new-page button` that restyle a library control from an ancestor (a COMP-01 gap).
- **Codex, MEDIUM (13-09): heading focus margins tie with the panel and reading-layout margin resets.**
- **Codex, MEDIUM (13-10): spans of hit-test points do not prove a contiguous 44 by 44 target.**
- **Codex, MEDIUM (13-07): "at most one Button" is a caller convention, not enforced.**
- **Overall risk:** Codex says HIGH until the verification defects are fixed; OpenCode says MEDIUM. They agree nothing needs redesign.
