---
phase: quick-261218-t4l
verified: 2026-12-19T03:23:38Z
status: human_needed
score: 11/11 must-haves verified
covered_files:
  - .planning/phases/17-changes-travel-between-the-devices/17-device-checks.md
  - .planning/phases/17-changes-travel-between-the-devices/17-sync-conform.mjs
  - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
  - .planning/quick/261218-t4l-say-when-a-change-is-held-behind-a-draft/261218-t4l-PLAN.md
  - .planning/quick/261218-t4l-say-when-a-change-is-held-behind-a-draft/261218-t4l-SUMMARY.md
  - app/src/central/sync.js
  - app/src/central/sync.test.js
  - app/src/domain/syncState.js
  - app/src/domain/syncState.test.js
  - app/src/store/repository.js
  - app/src/store/sync-apply.test.js
  - app/src/ui/Shell.jsx
  - app/src/ui/Shell.sync.test.jsx
  - app/src/ui/ThisDevicePage.jsx
  - app/src/ui/ThisDevicePage.test.jsx
covered_digest: "v4:sha256:0be672f48d5c91c5b57e40a18841cda9be6af700adc99a01a6fede1126e2fc8a"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Row 16 of 17-device-checks.md (check-sync-held-change-says-so) on the iPad in Safari with the Mac, on the hosted address after a deploy: keep a Next version draft on the iPad, go Home, save over the same version on the Mac, switch away from the iPad tab and back, tap the bar item, tap Go to draft, tap Cancel."
    expected: "The iPad's bar reads \"1 change not shown\" with a ring; This device reads \"1 change not shown\" over \"Nothing is lost. It shows once you save or cancel your draft.\" with one row under \"Not shown yet\" and the link Go to draft; the link opens the version's page with the typed words back and the bar unchanged; Cancel shows the Mac's grams, the page says \"Updated from another device.\" and the bar reads \"Up to date\"."
    why_human: "Nothing has been on a device. Playwright WebKit on the Mac is not iPad Safari; the walk raises the run with a synthetic nudge, not a real tab switch; the central store is on only in the deploy."
  - test: "With VoiceOver on, repeat the moment the change arrives (step 6 of row 16) and the Cancel (step 9)."
    expected: "\"1 change not shown.\" is heard once when the bar's words become it, not again on a reload, and \"Up to date.\" is not heard when the hold ends."
    why_human: "No screen reader was run. The tests and the walk read the polite region's text, not what a screen reader says."
---

# Quick 261218-t4l: Say when a change is held behind a draft, Verification Report

**Goal:** the app says when a change from another device is held behind a draft, in the bar and on the This device page, as Mark approved on 2026-12-19 (sketch 021 decisions 19 to 22, board `change-held-behind-draft.html`).
**Verified:** 2026-12-19T03:23:38Z (UTC), against main at 8400cbc3, base b84cdcca.
**Status:** human_needed
**Re-verification:** No, initial verification.

No must-have failed. The status is human_needed because nothing has been on a device. Two limits were confirmed by running the code and are listed under Warnings; both were named in the plan as known and not fixed.

## What I ran myself

| Run | Result |
|---|---|
| `npm --prefix app test` on main | `Test Files 213 passed (213)`, `Tests 7239 passed (7239)`, exit 0 |
| The five changed test files against the base versions of the five source files (scratch copy from `git archive`, main checkout untouched) | `Tests 41 failed, 357 passed (398)`, no load or syntax error: every new describe fails at the base; the 9 new tests that pass there are the ones that pin unchanged behaviour (other lines win, held 0 reads Up to date) |
| Direct calls to `barLine`, `pageBlock`, `spokenLine`, `heldWords` | 128 combinations of the other inputs: held changes no other line and never leaves Up to date; words as the board has them |
| `17-sync-walk.mjs --pens --engine=webkit` on `dist-central` | `WALK PASS 29 checks`, exit 0 |
| `17-sync-conform.mjs --engine=webkit --stages=notices,look,held` with the eleven held cells and not1 to not3 | `CONFORM PASS 42 checks`, 0 FAIL lines; hb1, hp1, hp2, hl2, not2, hl1, hk4, hb3, hn600, hn678, hn375, not1, not3 each PASS |
| Board window and shell heights of not1 to not3 and hl1, hl2, in WebKit and Chrome | not1 to not3: window 1024, shell 1024 in both engines; hl1, hl2: window 500, shell 2210 (WebKit) and 2098 (Chrome) |
| Three engine probes in a scratch copy (stale-list cases, below) | results quoted under point 5 |
| The same scratch copy with `recountOnChange` reading the held list | K91 fails, and only K91 (67 of 68 pass): the executor's reason for deviation 1 is true |
| `16-row-check.mjs` on `17-device-checks.md` | `ROWS PASS 16 rows` |
| GSD `verify.artifacts`, `verify.key-links`, `verify.commits` | 8 of 8, 5 of 5, all seven commits valid |

Read from the executors' saved files, not rerun: the two full `--selftest` conform runs (`CONFORM PASS 168 checks` each, 0 FAIL lines), `--pens` in Chrome (`WALK PASS 29 checks`), `--two-tabs` in both engines (`WALK PASS 20 checks`, with "both tabs' bars read 1 change not shown" and "tab 1 hears the end from tab 2's ran message" among the lines), the base-build baseline (`CONFORM FAIL 10 lines`, all `notices not2`), and the default `npm run build` (not rerun: it writes `app/dist`, which the user's preview at pid 14958 serves).

I started only the walk's and the conform's own local entries; none is left running. Pid 14958 was not touched. The main checkout is clean apart from this file.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|---|---|---|
| 1 | The bar reads "1 change not shown" / "N changes not shown", ring, no second phrase, name "This device, 1 change not shown", on every page | VERIFIED | `syncState.js:69,101-102`; `Shell.jsx:351,816`; Shell tests fail at base and pass now; my walk: "B's bar reads 1 change not shown, the waiting kind, named This device, 1 change not shown", on the recipe page and on Home |
| 2 | Held takes Up to date's place only | VERIFIED | `syncState.js:62-70` (held tested after waiting, before the default); my probe over 128 combinations: 0 differences on every other line, 0 Up to date with held |
| 3 | A reload with a held record shows the held line from the first rendered item | VERIFIED | `sync.js:195-216` (held in the same patch as the counts); tracer test in `Shell.sync.test.jsx` records every item text and never sees Up to date; the conform's held stage reloads four times and reads the held line each time |
| 4 | This device: ring, Lead, the one and the many line, outline Send now; a press answers and the hold stands | VERIFIED | `syncState.js:188-196`; `ThisDevicePage.jsx:225`; my walk: block, button class, "Send now answers Nothing to send. Checked HH:MM. and the hold stands"; conform hp1, hk4 |
| 5 | Section "Not shown yet" under To look at, above the policy link, one row per record, no Clear, absent when nothing is held, two rows for an Edit | VERIFIED | `ThisDevicePage.jsx:286-313`; unit tests (four entries, both sections, none when empty); walk (one row, one link, 0 buttons); conform hp2 (3548 readings) |
| 6 | "Go to draft" leads to the page whose draft holds the record | VERIFIED | `ThisDevicePage.jsx:75-83`; `repository.js:1366-1373`; unit tests for plan, record, amend, edit and pen; walk for the plan case. See Warning 2 for a holder that is stale in a second window |
| 7 | Only a guard hold of a body the device does not show counts | VERIFIED | `repository.js:1375-1383` (`heldFor !== 'guard'` skipped, `sameRecord` skipped); eight repository tests that fail at base (waiting, batch, equal body, several pulls, held answer, live pen set as a function) |
| 8 | The region says the line once, not on a first render or reload, never "Up to date." when the hold ends | VERIFIED | `syncState.js:284-293`; my probe of `spokenLine`; walk: said once in both rounds, no "Up to date." after either Cancel |
| 9 | The hold ends with Save or Cancel or the pen or Rename form closing, in this tab and every other tab; Send now does not end it | VERIFIED | `DeviceState.jsx:204-212` to `sync.js:581-599`; engine tests (applyHeld empties held and posts ran, with and without anything landing; a second engine follows the message); walk (Cancel, Save in round 2, Send now). See Warning 1 for a draft that goes without a pen closing |
| 10 | A held row that leaves while its link has focus hands focus to the Lead | VERIFIED | `ThisDevicePage.jsx:144-157`; unit test fails at base and passes now. Not seen in a browser: no walk makes a row leave while This device is open |
| 11 | The board is matched by measurement in WebKit and Chrome; walks pass; suite and build pass | VERIFIED | WebKit: my own conform and walk runs. Chrome, the full selftest runs, two-tabs and the default build: the executors' saved outputs |

**Score:** 11/11 truths verified (0 present, behavior-unverified)

### Words (point 2)

Read from the board's frames and its Notes table, extracted by script from line 3345.

| Where | Board | Code | Match |
|---|---|---|---|
| Bar, one | "1 change not shown" | `syncState.js:102` | yes |
| Bar, N | "3 changes not shown", count in full | same; probe gives "1234 changes not shown" | yes |
| Link name | "This device, 1 change not shown" | `BarStatusItem` name plus the words; walk reads it | yes |
| Lead | "1 change not shown" | `syncState.js:191` | yes |
| Line, one | "Nothing is lost. It shows once you save or cancel your draft." | `syncState.js:192` | yes |
| Line, more | "Nothing is lost. Each shows once you save or cancel its draft." | `syncState.js:192` | yes |
| Button | "Send now", outline | `syncState.js:193-194` | yes |
| Section | "Not shown yet" | `ThisDevicePage.jsx:287` | yes |
| Row | "Changed on another device." | `syncState.js:231` | yes |
| Link | "Go to draft" | `syncState.js:231` | yes |
| Said aloud | "1 change not shown." | `spoken()` adds the full stop | yes |

No invented word in the added source lines. No Clear and no button in a held row.

### Only guard holds (point 4)

`heldBehindDrafts` keeps a row only when `decideItem` answers `heldFor: 'guard'` and the held body differs from the record (`repository.js:1375-1383`). `decidePulled` tests the guard before waiting and batch (`mergeApply.js:43`), so a hold for the device's own waiting change or batch is `'waiting'` or `'batch'` and is skipped. The pens come as a function through `guarded` (`sync.js:238-241`), joined with the drafts at each decision (`repository.js:139-143`), so an open Rename form and a pen with nothing typed count. Tests for each pass now and fail at the base. In a browser only the kept-draft and typed-pen cases were walked.

### The `decideItem` extraction (point 6)

`git diff b84cdcca 8400cbc3 -- app/src/store/repository.js`: `landItems` now calls `decideItem(ctx, item, problems)`, which reads the same `row` and `local` from the same context and passes `decidePulled` the nine inputs it had, name for name. `readSyncContext` gains one returned field, `drafts`. No other line of the apply path changed.

### Tests (point 7)

New tests fail at the base: shown above (41 of 50). Removed lines across every test file: two, an import line that gained `heldWords` and the `mount()` helper's context value, which gained `sync` and `run`. No assertion removed or loosened, no skip, only or todo added.

### The conform change (point 8)

`measureCell` now sizes the app window to the board window's height only for scope `head+notice`, and only when the shell sits in an `.lb-win`. Five cells have that scope: not1, not2, not3, hl1, hl2. For not1 to not3 the window and the shell are both 1024 in both engines (measured), so they are read at the size they were read before; the change cannot loosen them. No other older cell has that scope.

The new cells are not vacuous. A cell with no shell on either side fails ("could not be read"). hl1 and hl2 have 767 readings against 714 for a header-only cell: the page notice is a record on both sides, and the executors' first run failed on its `box y` (built 2116, board 406), which shows it is compared. not2 failed ten lines on the base build and passes now. One standing limit of the conform, older than this task: an entry row's name (`p.sc-entry__what`) is compared by place and height, not by words; the row names are held by the unit tests and, for one version row, by the walk.

### Project rules (point 9)

| Rule | Result |
|---|---|
| No file under `app/src/ui/library`, no stylesheet changed | `git diff --stat` for both: empty |
| No new class, token or `sc-` name outside the library | none in the added source lines |
| Links | the one new link is the library `TextLink` (literal `tabIndex={0}` inside it) |
| Domain framework-free | `syncState.js` imports `./batch.js` only |
| Repository seam | the engine calls `repository.heldBehindDrafts`; the page reads `sync.held` |
| `dangerouslySetInnerHTML` | none |
| Debt markers in changed files | none added |

### Device-check row 16 (point 11)

Nine numbered steps, one short sentence each, six Expect lines, unnumbered Set-up and Pass lines; the row check passes. Its `source` says truthfully that the kept-draft round stood in for it and that the iPad's taps are not walked.

| Step | Walked by the kept-draft round of `--pens` |
|---|---|
| 1 open the version, Next version, type into Why | yes |
| 2 tap Sprinkles to go Home | yes (`.shell__brand a`) |
| 3 to 5 the Mac's Next version, grams and name, Save over | yes (`saveOverWithGrams`) |
| 6 switch away from the tab and back | no: a synthetic nudge raises the run, not a real tab switch |
| 7 tap the bar item | yes (`goThisDevice` clicks the item) |
| 8 Go to draft, words back, bar unchanged | yes |
| 9 Cancel | yes |

The walk also presses Send now, which the row does not ask for.

## Point 5: the two deviations

### (a) `recountOnChange` does not re-read the held list

Every event that can make or end a guard hold, or change what holds a record:

| Event | Held list re-read? |
|---|---|
| A pull in this tab's run | Yes, at the run's end (`sync.js:461`). Other tabs: the run posts ran, they re-read (`sync.js:558-560`) |
| A store answer held under a guard | Yes, same run's end |
| A set-aside record retried and held | Yes, same run's end |
| Reload or reopening | Yes, the opening re-read (`sync.js:232`, `DeviceState.jsx:142`) |
| Cancel in a pen | Yes: the pen's registration goes after the draft's delete has landed (`router.jsx:99-106`, `RecipePage.jsx:115-124`), the provider calls `engine.applyHeld` (`DeviceState.jsx:204-212`), which re-reads (`sync.js:589`). Walked in WebKit twice |
| Save in a pen | Yes, the same path; the record then waits, so the hold is the device's own and the list empties. Engine test and round 2 of the walk |
| Rename form closing, Edit route closing | Yes, the same path (`router.jsx:107-113`, `EditRoute.jsx:51-61`) |
| Another tab's pen closing | Yes: that tab's `applyHeld` posts ran when something landed or its list changed (`sync.js:596-597`) |
| A pen or Rename form opening in this tab | No. It can only turn a hold for the device's own waiting change or batch into a guard hold, and the bar then reads "N changes waiting", which wins. The section on This device lacks the row until the next run or pen close |
| Another tab's pen opening | No (named in the plan). Same reasoning |
| The first keystroke in a pen that turns a pen-only hold into a draft hold | No. Writing a draft raises no store-change signal at all, so reading on store change would not have caught it either |
| A draft row deleted while its pen stays open (the ink back to clean, `useKeptDraft.js:504`) | No, same reason |
| A draft deleted with no pen open | No. See below |
| A local Save or an Import in this tab | No held read at the change (this is the deviation). The same change starts a run one second later (`DeviceState.jsx:173-175`), whose end re-reads; if a run is in progress, its end re-reads |

The three cases asked about:

- **Cancel or Save in a pen.** Re-read at once. Not affected by the deviation.
- **Discarding a kept draft from Home with no pen open.** There is no such control: Home's draft row has "Go to draft" only, and `deleteDraft` is called only from `useKeptDraft.js` (lines 130, 374, 504). The one way a kept draft goes with no pen closing is the quiet delete of a draft that no longer fits its version, when its page mounts (line 374). I ran it against the engine (probe P1): after the delete the list still holds `versions:standard-base-v2` with holder `plan`. So the bar keeps "1 change not shown", This device keeps the row, its "Go to draft" opens a page with no draft, and the line "It shows once you save or cancel your draft" is no longer true. This lasts until the next run in any tab of the device. There is no timer: the next run comes from the tab becoming visible, an online event, any Save plus one second, a Send now press or a reload. That run lands the change and empties the list (P1: title "From B" after it). The change itself is also unshown for that same time, as it was before this task, so the count is still literally true; the link and the sentence are what is wrong. A re-read with no run in that state (a reload, for the seconds before the opening run ends) reads "Up to date" while the change is still parked (P1: list empty, incoming still on the row, old title on the device).
- **The first keystroke.** Probe P2: the holder stays `pen` after the draft is written and after a local Save of another record; when the pen closes with the draft kept, the list reads holder `plan` and `{ type: 'ran' }` is posted. In the same tab this cannot be seen: leaving the pen's page for This device closes the pen, which re-reads. In a second tab or window of the device the row's link leads to the recipe's page (`/notebook/<recipeId>`) instead of the version's page for as long as the pen stays open in the first tab.

"Up to date" after a hold began: I found no lasting case. A hold begins only inside a run, and every run's end re-reads in this tab and tells the others.

One hazard the deviation adds. The recount and the held reads share one sequence (`readSeq`). A recount that starts while a held read is out discards that read's answer (`sync.js:189`, `206`), and its own answer carries no held list. Before the deviation every read carried the list, so the newer read would have delivered it. Probe P3 shows it: a re-read overtaken by a local Save leaves the list empty while the store holds one record; the next quiet re-read gives it. In the app the window is the few milliseconds of a held read (the opening read, a run's end, a pen's close, another tab's message), it needs a local Save to land inside it, the bar then reads "1 change waiting" in any case, and that Save starts a run one second later whose end reads the list. So the bar is not left wrong; the section on This device can lack its rows for about a second plus one run.

Is the reason for the deviation true? Yes: with `recountOnChange` reading the held list, K91 fails and no other test in the file does (sending is false at 500 ms). The likely cause is the test's own set-up, not the product: its three Saves' recounts are still out when the fake timers are installed, so the run's first request, and the 500 ms display timer with it, start later in fake time. I did not prove that cause.

Judgment: the deviation cannot leave the bar wrong for longer than one second plus one run, and in the cases it touches the bar reads a waiting line anyway. The stale cases that last longer (the draft deleted with no pen, the holder after the first keystroke) come from draft writes raising no signal, not from the deviation. If it is ever tidied, the clean fix is a sequence of its own for the held list, as `deviceSeq` is for the device row, so that a recount cannot discard a held answer.

### (b) `heldBehindDrafts` returns early when no `syncMeta` row has `incoming`

No guard hold can be missed. Every hold is written as `incoming` on the record's `syncMeta` row: `landItems` on a pull or a retry (`repository.js:335-339`) and `applySent` for a held answer (`repository.js:1263-1267`). The early test (`isObject(row.incoming)`, line 1361) is the same test the main loop applies (line 1376), over all rows, so the probe is never stricter than the loop. The probe and the main read are two transactions; a hold written between them is written by a run, whose end reads again, in this tab and through ran in the others.

## Warnings (no must-have failed; for Mark's decision or a todo)

1. **A draft deleted with no pen open leaves the held line, with a link to no draft, until the next run.** Named in the plan and the SUMMARY as a known limit; confirmed by probe P1. No timer ends it.
2. **The holder is not re-read when a draft row is first written or deleted under an open pen.** Seen only from a second tab or window, where "Go to draft" leads to the recipe's page instead of the version's page until the pen closes. Confirmed by probe P2.
3. **A recount can discard a held read in flight** (deviation 1). Self-heals within about a second plus one run. Confirmed by probe P3.
4. **A hold first pulled by an opening run whose first shown line is "Sending" is not said aloud** (`syncState.js:285`). The board says the line is said once when the bar's words become it. Named in the SUMMARY.
5. **The plan's iteration command for the conform, `--stages=notices,held`, does not stand alone.** The held stage needs the look stage first: my run without it stopped at "the bar reads Up to date" with "1 thing to look at" left by the notices stage. With `notices,look,held` it passes. The full run is not affected.
6. **`hw724` is owed** (Update offered at 724 with the held line), as the SUMMARY says. It is named in the conform's INFO line and not measured.

## What is only claimed, and what only the iPad can confirm

Only claimed (saved outputs read, not rerun): the two full conform runs with `--selftest`, every Chrome run, `--two-tabs` in both engines, the default build.

Unit tests only, never seen in a browser: a pen with nothing typed and an open Rename form raising the bar line; the amend, edit and pen targets of "Go to draft"; batch and recipe row names; focus going to the Lead when a focused row leaves.

Only Mark's iPad: the whole of row 16 on iPad Safari with the Mac on the hosted address; that a real tab switch raises the run; the ring and the words as iPad WebKit draws them; what VoiceOver says; the Tab order through "Go to draft" with the Magic Keyboard; the narrow widths (678, 375, 600 were measured in Playwright only).

## Human Verification Required

### 1. Row 16 on the iPad

**Test:** `check-sync-held-change-says-so` in `17-device-checks.md`, nine steps, after a deploy, in Safari on the iPad with the Mac making the other change.
**Expected:** as the row's Expect lines say; the bar reads "1 change not shown" with a ring until Cancel, then "Up to date".
**Why human:** nothing has been on a device; the walk uses a synthetic nudge in place of the tab switch.

### 2. What is said aloud

**Test:** with VoiceOver on, the moment the change arrives and the Cancel.
**Expected:** "1 change not shown." once; no "Up to date." when the hold ends.
**Why human:** no screen reader was run.

## Gaps Summary

No gaps. Every must-have holds in the code on main, the new tests fail against the base and pass now, no existing test was weakened, and the board is matched by measurement in WebKit in my own runs. The two device items above remain, and the six warnings are for a decision or a todo, not for a fix before this task can close.

---

_Verified: 2026-12-19T03:23:38Z_
_Verifier: Claude (gsd-verifier)_
