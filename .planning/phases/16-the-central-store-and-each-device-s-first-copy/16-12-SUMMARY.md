---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 12
subsystem: ui
tags: [bar, tools, bar-list, shell, use-below-1100, playwright-webkit, conformance]
status: complete

requires:
  - phase: 16-04
    provides: the library Bar list (BarList, its ref to the Tools button, capture-phase Escape)
  - phase: 16-10
    provides: first-copy mode of the Shell (wordmark-only bar), the polite region, shellUpdate
  - phase: 16-11
    provides: the status item and Update stand first in the tools; 16-behind-conform.mjs; Shell.behind.test.jsx's stubs
  - phase: 16-16
    provides: BarStatusItem's second phrase, hidden from 983.98 down and kept in its name
  - phase: 16-17
    provides: first copy's other ends and the policy page (first-copy bar kept as is)
provides:
  - useBelow1100 at (max-width: 1099.98px)
  - from 1099 down to 724 the bar holds one Tools button (the Bar list) with Search, Import and Export in its list; from 1100 up the three stand as before; below 724 the bar has no tools
  - the list's closing rules (route, crossing 1100 or 724, the fly-out opening, the Import error panel opening) and the never-together rule with the Places fly-out
  - 16-tools-conform.mjs, the bar from 724 to 1099 held to R4_Narrow in WebKit and Chrome
affects: [16-13, 16-14, 16-15, 16-19]

requirements-completed: [STORE-04]

plan_head_before: e78a98b4e2565951b7819981bafba9aa841b6725
plan_head_after: 862b18aebbbc7579b14eb30d41b4afd092efd858
actuals:
  tokens: 18000   # chars/4 over the realized diff (72007 chars), tests and the conformance script included
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "the list's open state is derived (open only while Tools is in the bar and neither the fly-out nor the Import error panel is) and reset by effects, so two capture-phase Escape listeners are never on document at once"
    - "the row's onPress runs inside BarList's click, so chooseImportFile and the picker stay inside the user's tap"

key-files:
  created:
    - app/src/ui/Shell.tools.test.jsx
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-tools-conform.mjs
  modified:
    - app/src/ui/useBelowDesktop.js
    - app/src/ui/Shell.jsx
    - app/src/ui/Shell.flyout.test.jsx

key-decisions:
  - "No rule was added to shell.css: every rule the board's tools need (the gaps, the list's place under Tools, its z-index) is already in the library's BarList.css and the shell's own .shell__tools gap, so the six-@media pin and the 1099.98 block's .place-only rule in shell.test.js hold untouched"
  - "Opening the list closes the Import error panel and the Places fly-out and puts focus on Tools (not on Places, not left on a closed fly-out), because a tap on a button does not always focus it on WebKit"
  - "The three tools are no longer rendered below 724 (they were in the markup and hidden by CSS); the must_have says none of them is in the markup there"

coverage:
  - id: D1
    description: "From 1099 down to 724 the bar holds Tools last, its right edge on the gutter (48), with Search, Import and Export only in its list; from 1100 up the three stand; below 724 none of Tools, Search, Import, Export or the status item is in the bar"
    requirement: STORE-04
    verification:
      - kind: unit
        ref: "app/src/ui/Shell.tools.test.jsx (where Tools is in the bar: 1100, 1099, 723, 724, the list's rows, /search current, first-copy mode)"
        status: pass
      - kind: e2e
        ref: "16-tools-conform.mjs: three phases at 1024, 900, 760, 724, 1100, 1099, 984, 983 against R4_Narrow in WebKit and Chrome (CONFORM PASS 4224 checks)"
        status: pass
    human_judgment: true
    rationale: "Only Playwright WebKit and Chrome on the Mac: no iPad, no portrait or Split View, no Magic Keyboard"
  - id: D2
    description: "The list closes on a route change, on crossing 1100 or 724, when the fly-out opens and when the Import error panel opens; opening it closes both; one Escape closes only the list; at no moment do two capture-phase Escape listeners stand"
    requirement: STORE-04
    verification:
      - kind: unit
        ref: "app/src/ui/Shell.tools.test.jsx (the list closes; Tools and the Places fly-out are never open together)"
        status: pass
      - kind: e2e
        ref: "16-tools-conform.mjs: the fly-out and the list in both engines, Escape, an outside tap"
        status: pass
    human_judgment: false
  - id: D3
    description: "Import from the list runs chooseImportFile inside the same tap with every guard, and a refused file's Close returns focus to Tools; Export from the list works; a behind device at 1024 still Exports sprinkles-store.json with GET only to /api and its status item still reading Update needed"
    requirement: STORE-04
    verification:
      - kind: unit
        ref: "app/src/ui/Shell.tools.test.jsx (Import from the list runs the bar's own path; Export from the list; [STORE-04] on a behind device at 1024)"
        status: pass
    human_judgment: true
    rationale: "WebKit's rule that a file picker opens only inside the user's tap is held by a jsdom spy (the click is counted before the handler returns), not by a picker opening on the iPad"
  - id: D4
    description: "Tab order closed (Places, Sprinkles, the status item, Update, Tools, then the page) and open (Tools, Search, Import, Export, then the page)"
    requirement: STORE-04
    verification:
      - kind: unit
        ref: "app/src/ui/Shell.tools.test.jsx (the Tab order)"
        status: pass
      - kind: e2e
        ref: "16-tools-conform.mjs: Playwright Tab walks in WebKit and Chrome"
        status: pass
    human_judgment: true
    rationale: "The iPad's hardware Tab through the Bar list is unproven (16-04): iPadOS 27 behaviour with the Magic Keyboard"
---

# Phase 16 Plan 12: Tools from 724 to 1099 Summary

**From 1099 down to 724 the bar holds one library Tools button (the Bar list) in place of Search, Import and Export, so the status item and Update fit beside it on the iPad in portrait; the bar is held to the approved R4_Narrow board at eight widths in WebKit and Chrome (`CONFORM PASS 4224 checks`).**

## Performance

- **Tasks:** 3 (one tracer, one TDD-marked, one auto); 3 commits before this summary
- **Files:** 2 created, 3 modified (shell.css untouched, see Decisions)
- **Suite:** 192 files, 6358 tests, all passing (baseline 191 files, 6331 tests; 27 added: 26 in Shell.tools.test.jsx, 1 twin in Shell.flyout.test.jsx)
- **Conformance:** `16-tools-conform.mjs` `CONFORM PASS 4224 checks`, no FAIL line; `--selftest` (Tools' padding moved 1px) `CONFORM PASS 3890 checks` with the move reported in both engines (that run was before the status item's inner mark and words lines were added); `16-behind-conform.mjs` `CONFORM PASS 1294 checks` on the final build

## Accomplishments

- **useBelow1100** at `(max-width: 1099.98px)`, node-guarded like its neighbours, so every static render keeps the three tools.
- **The bar.** In `Shell.jsx`, from 724 to 1099 (and not in first-copy mode) one `BarList` stands last in `.shell__tools` with icon `tools`, label Tools and rows Search (to `/search`, current on `/search`), Import (`onPress: chooseImportFile`) and Export (`handleExport`). From 1100 up the three stand as before and Tools is not in the markup. Below 724 none of them is in the bar (the hidden file input stays in the tools at every width).
- **Closing and never together.** `Shell` holds the open state. The list is open only while Tools is in the bar and neither the Places fly-out nor the Import error panel is open (`listOpen`, derived), and effects reset the held state on a route change, on a change of `showTools` (crossing 1100 or 724), when the fly-out opens and when the Import error panel opens, so the list does not return when the other closes. Opening the list closes the panel and the fly-out without `closePlaces`' return of focus to Places; focus goes to Tools. This is what keeps the fly-out's, the panel's and the list's capture-phase Escape listeners from ever standing together.
- **Import and Close.** BarList calls the row's `onPress` inside its own click, so `chooseImportFile` runs inside the tap, every guard holds (an open pen, a creation, an edit path, an unknown drafts read) and the picker opens inside the tap. The Import error panel's Close puts focus on Tools through BarList's ref (`toolsRef`) while Tools is in the bar.
- **Tests.** `Shell.tools.test.jsx` (26 named tests) and the two K57 changes in `Shell.flyout.test.jsx`.
- **Conformance.** `16-tools-conform.mjs`, described below.

## Task Commits

1. **Task 1 (tracer): useBelow1100, the Shell's Tools and the closing rules, the flyout test changes** - `6e88ced3` (feat)
2. **Task 2 (TDD-marked): the tests, plus a focus line in Shell.jsx** - `13b24461` (test)
3. **Task 3: the conformance script** - `862b18ae` (test)

The tracer gate: the tracer's `<verify>` is automated only, auto mode is not set and `human_verify_mode` is end-of-phase, so the verify (Shell, Shell.flyout, Shell.update, shell.test.js and tabindex-scan tests) was run end to end after Task 1 and passed (222 tests) before Task 2; no checkpoint.

## What was measured, where, and what was not

`16-tools-conform.mjs` ran on a `SPRINKLES_CENTRAL=on` build in the scratchpad (TMPDIR a folder of my own), served by the dev entry (the real Worker and a local D1, nothing remote), in Playwright WebKit and then Chrome (`channel: 'chrome'`), 1366-wide context with a coarse pointer, the one page resized to each width. A fresh device joined, the dev entry was restarted with `DEV_DATA_VERSION` 2 (the device is behind), then three real Saves (Rename on three recipes) made "3 waiting", then the dev entry was restarted on build B so Update shows. Each of three states was measured at 1024, 900, 760, 724 and the cuts 1100, 1099, 984 and 983, the board's strip read by the same function in the same engine (`R4_Narrow`'s `c1024`.. `k983` strips; the board's "For comparison, not a target" section is not read):

- **State A** (behind, no build, "Update needed"), **B** ("Update needed · 3 waiting", no build), **C** (3 waiting, Update beside Tools; the strip the board draws).
- **Held** (0.5 px for boxes, 0.01 for styles) in every state: the bar's width and one row 57 tall, the wordmark group and the Places button, Tools' box and styles, Tools' right edge on the gutter (48; Export's at 1100), the Update button's box, words and styles, the 20 gaps (status item to its neighbour, Update to Tools), the status item's top, height, styles, mark box, and its words' left, top and height. At 1100 the three tools' boxes.
- **First phrase only from 983 down, name kept:** the item reads "Update needed" at 983 and below and "Update needed · 3 waiting" from 984 up; its name is "This device, Update needed · 3 waiting" at every width; Playwright's accessibility snapshot of the item at 983 names it with the second phrase in both engines.
- **The open list** at 1024 and 724: 125 by 146 (WebKit 124.95 by 146; the board's own number), 6 below the bar's foot, right edge on the gutter (48), z-index the Import error panel's, each row's box and styles, Tools' pressed look while open. Escape closes it and leaves focus on Tools; a tap outside closes it.
- **Tab walks** (Playwright): closed Places, Sprinkles, the status item, Update, Tools, then the page; open Tools, Search, Import, Export, then the page with the list closed.
- **Fly-out and list never together** (real clicks): opening the fly-out closes the list; opening Tools closes the fly-out with focus on Tools; one Escape closes only the list.
- **723:** none of Tools, Search, Import, Export or the status item is in the bar; the file input is.

**MEASURED, not held** (the board draws other words, review round 2 A31): the status item's width and x with the app's own words, printed as `MEASURED status-width <width> <engine> (...)`. WebKit: 165.53 for "Update needed", 235.53 for "Update needed · 3 waiting" (the second phrase's span is 70.0); Chrome: 163 and 230.94. The room left between the wordmark group and the status item, the build's tightest case (Update offered, 724 wide, first phrase only): 51.0 in WebKit and 56.2 in Chrome (20 wanted). The widest case beside Update and Tools, at 984: 241.0 clear in WebKit, 248.2 in Chrome. The bar without Update beside Tools (not drawn on the board) is printed as `MEASURED no-update` lines (32 of them) and its fixed geometry, which is the same rule, passes the same checks.

## Deferred Human Verification

Not device-verified. Only Mark's iPad (or an iPad over the LAN against a switch-on build, plan 16-15's convention) can confirm:

1. The bar from 724 to 1099 on the iPad's WebKit (portrait; also Split View and Stage Manager widths between 724 and 1099): Tools, the status item and Update look as the board does (the numbers above are Playwright WebKit and Chrome on the Mac, not Safari or the iPad).
2. The Magic Keyboard Tab walk on iPadOS 27 through the bar: Places, Sprinkles, the status item, Update, Tools, and with the list open Search, Import, Export. The Bar list's Tab on the iPad was unproven at plan 16-04 and still is; so is whether Tab leaves the list closed as it does here.
3. That Import from Tools opens the file picker on the iPad (WebKit opens a picker only inside the user's tap; here a jsdom spy counts the input's click before the handler returns, and nothing opened a picker in a browser).
4. That tapping Tools while the Places fly-out is open leaves focus on Tools and the list open on a touch device (Playwright's mouse click is not a tap).
5. That a screen reader says the status item as "This device, Update needed · 3 waiting" from 983 down with only its first phrase on screen (Playwright's snapshot is not VoiceOver; sketch 021's Not verified list names it).
6. Whether Mark keeps the policy page's words "tap Export in the bar" and "tap Import in the bar", which from 724 to 1099 now point at Tools (the decide row below).

## Deviations from Plan

None of Rule 4. Notes and small auto-fixes, each recorded:

1. **[Rule 1 - Bug] A third `Shell.flyout.test.jsx` check pinned Search in the bar at 1024.** The plan named two checks (lines 332-333 and 425-432). "Tab cycles the bar and the places (I5)" also took `header a[href="/search"]` as the bar's middle stop at 1024. From 1099 down Search is in the list, so I changed that stop to the Tools button; the assertion (a Tab on a stop that is not the last place is left alone) is unchanged. The file is in `files_modified`.
2. **[Notes] The three tools are no longer rendered below 724.** They were in the markup and hidden by `shell.css`'s `.shell__tools > .shell__place { display: none }` in the phone block. The must_have says none of them is in the markup at 723, and Tools (not a `.shell__place`) would not be hidden by that rule, so the Shell decides by width. That CSS rule is now dead for the three tools but is left (it still hides nothing else; it is pre-existing and not mine to remove).
3. **[Notes] `shell.css` is unchanged.** The plan lists it, and says to add only what the board's CSS adds at these widths. The board's rules for Tools are the library's (`BarList.css`, `BarButton`, `BarStatusItem`) and the shell's existing `.shell__tools` gap; the conformance run passes at every width with no shell rule, so none was written and `shell.test.js` is unedited (its six-@media and 1099.98 `.place`-rule pins hold).
4. **[Notes] Focus goes to Tools when opening the list closes the fly-out or the Import error panel.** The plan says "leaves focus with the list, not on Places"; on WebKit a tap on a button does not reliably focus it, so focus would be left on a link in a closed fly-out. `changeToolsOpen` sets it. A test holds it. (Included in the Task 2 commit.)
5. **[Notes] 16-behind-conform.mjs is not edited.** The dispatch expected it to fail once the three tools moved into the Bar list. It runs at 1366 wide, where Tools is not in the markup and the three stand as today; it ended `CONFORM PASS 1294 checks` in WebKit and Chrome on the final build, so its asserted bar order and tool list are unchanged (what it asserts: the order status item, Update, Search, Import, Export at 1366). It will need Tools' order only if someone points it at 724 to 1099.
6. **[Notes] The status item's in-the-bar 0.5 px conformance with its second phrase (plan 16-16's deferral)** is held by `16-tools-conform.mjs` in state B and C at 1024, 1100, 1099 and 984: its top, height, styles, mark box, and its words' left, top and height equal the board's attention item's, and its gap to its neighbour is 20; only its width differs, as the board's words differ. The board does not draw its width with these words, so that is MEASURED above.

**Total deviations:** 1 auto-fixed (Rule 1), five notes. **Impact:** none on scope.

## TDD Gate Compliance (Task 2)

The plan is `type: execute` and `workflow.tdd_mode` is off, so the gate is advisory. Task 1's action text already builds every behaviour Task 2 names (the closing rules, the Import path, Q6's never-together rule), so Task 2's tests passed on their first real run: **unexpected green, no RED commit** (a `test(16-12)` commit follows the `feat(16-12)` commit, not the reverse). I did not fake a RED. The first full run of `Shell.tools.test.jsx` failed two tests, both test bugs (the Import tests ran before the Shell's first drafts read had settled, so Import was refused as "unknown"; the Tab-order test looked for a page link that carries no tabindex), fixed in the test file, not in the code.

Evidence in its place: I broke `Shell.jsx` sixteen ways, ran `Shell.tools.test.jsx` and `Shell.flyout.test.jsx` against each, and reverted each from a saved copy. Thirteen failed at least one test the first time; three survived: two because the reset effect hides a missing derived guard from a test that looks only at the settled screen (I added the listener-peak test until both were killed), and one because my mutation changed nothing (redone, killed).

| Mutation | Failed tests |
| --- | --- |
| the list not excluded while the fly-out stands | none at first (the reset effect hides it from a checkpoint test); the "at no moment two capture-phase Escape listeners" test added, now fails |
| the list not excluded while the Import error panel stands | same: survived, then killed by that test |
| opening the list leaves the fly-out open | three |
| opening the list leaves the Import error panel open | one |
| no focus to Tools after the fly-out closes | two |
| Close's focus goes to the Import ref (not Tools) | two |
| route change keeps the list's state | one |
| crossing 1100 or 724 keeps the list's state | two |
| the fly-out and panel reset effect removed | three |
| Tools stands below 724 | two |
| the three tools stand below 724 (my first version of this mutation did not change anything and "survived"; redone as `(!below1100 \|\| below724)`) | one |
| Import's press delayed by a timer | one (the same-tap count) |
| Export's row does nothing | two (including the behind device's Export) |
| Search never current | one |
| Tools shown in first-copy mode | one |
| Tools' cut moved to the fly-out's | three |

## Known Stubs and Limits

- None that flow to the UI.
- **A default build also shows Tools from 724 to 1099** (the Shell decides by width, not by the build switch). The status item and Update need the switch-on build; Tools does not. sprinkl.es is frozen until plan 16-15's deploy, so nothing on screen for Mark changes in production yet.
- The Places fly-out and Tools together are drawn on neither board nor named in 16-CONTEXT.md; opening Tools closes the fly-out (mirror of the rule already planned): reversible in one call (review round 2 Q6).

## Threat Flags

None beyond the plan's register. T-16-56 (two capture-phase Escape listeners at once) is held by a named test with a spy on `document.addEventListener` and by the real clicks in both engines; T-16-26 (Import from the list) reuses `chooseImportFile` unchanged.

## Not deployable

The config gate refuses until plan 16-14. No deploy, no remote wrangler command, no token was touched. Every server I started (the dev entry inside the conformance script, on ports of its own, with `TMPDIR` set to a folder of my own) was stopped by the script itself; no wrangler or workerd process of mine is left running.

## Notes for the orchestrator

- **Decide row for Mark** (the plan's output asks the orchestrator to add it; I have no `ArtifactData`): the policy page's Home Screen steps say "In this Safari tab, tap Export in the bar." and "Open Sprinkles from the Home Screen, tap Import in the bar, and choose the file you exported." (`PrivacyPage.jsx` lines 58 and 60 now; the plan's 50 and 52 are older line numbers). From 724 to 1099 those two are in Tools.
  - `id`: `decide-privacy-tools-words`; `kind`: `decide`; `owner`: `mark`; `needs`: `answer`; `phase`: `16`; `addedBy`: `claude`; status `open`
  - `title`: "Policy page: where to tap Export and Import in the bar"
  - `where`: label "Privacy page, Home Screen steps (PrivacyPage.jsx lines 58 and 60)"
  - `detail`: "The Home Screen steps say 'tap Export in the bar' and 'tap Import in the bar'. From 724 to 1099 wide (the iPad in portrait) Search, Import and Export are in one Tools button, so those two words point at a button that is not in the bar. Keep your wording, or name Tools."
  - `options`: `keep` ("Keep the words as they are"), `name-tools` ("In this Safari tab, tap Export in the bar, or in Tools when the window is narrower." and "Open Sprinkles from the Home Screen, tap Import in the bar, or in Tools when the window is narrower, and choose the file you exported."; `recommended`)
  - His answer is built through `/gsd-fast` (a PrivacyPage.jsx edit); the words are his, so this plan changes none.
- **Wave 7 siblings**: no shared files; I own `Shell.jsx` and `shell.css` (the latter untouched).
- No new Mark's List row beyond that one and the Deferred Human Verification items above (which the orchestrator may turn into rows).

## Self-Check

- Files present: `app/src/ui/Shell.tools.test.jsx`, `.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-tools-conform.mjs` (checked below with `[ -f ]`).
- Commits `6e88ced3`, `13b24461`, `862b18ae` are ancestors of HEAD (`git rev-list --count e78a98b4..HEAD` is 3 before this summary).
- Acceptance: `BarList` in `Shell.jsx` 5; `useBelow1100` in `useBelowDesktop.js` 1; `createObjectURL` in `Shell.tools.test.jsx` 1; `git diff e78a98b4 -- app/src/styles/shell.test.js app/src/styles/shell.css` prints nothing; `shell.test.js` passes.
- Verify: Task 1's command passes (222 tests); Task 2's command (`src/ui`) passes (98 files, 2948 tests at that time) and the whole suite 192 files, 6358 tests; Task 3's command passes (`CONFORM PASS 4224 checks`, no FAIL line).

## Self-Check: PASSED
