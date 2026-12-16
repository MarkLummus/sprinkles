---
phase: 17-changes-travel-between-the-devices
plan: 11
subsystem: ui
tags: [sync, this-device, state-block, send-now, to-look-at, sign-in, react, library]

requires:
  - phase: 17-changes-travel-between-the-devices
    provides: "syncState.js pageBlock, resultLine, entryWords (17-02, 17-18); the device state's sync and run (17-09); the bar and ShellUpdateContext.offered (17-10); lookAtEntries and clearEntry (17-06); the pen holds (17-12)"
provides:
  - "This device as R4_Page: the State block in every state pageBlock answers, Send now (Check now under Couldn't check), the Result line, To look at with Open and Clear, the policy link"
  - "signIn in the device state (DeviceState.jsx): asks /api/state, runs once offline, writes kept drafts before leaving, refuses when they cannot be written"
  - "app/src/ui/signinAddress.js (withSignin, withoutSignin, dropSignin, partsOf moved unchanged out of FirstCopyPanel.jsx)"
  - "The under-724 words and the page's own Update for This device and the Too old panel"
affects: [17-13, 17-14, 17-15, 17-16]

actuals:
  tokens: 15700
  tasks: 3
  commits: 5
plan_head_before: 55cc16fc568ebc6a9f07b245c0b15b4400974c6c
plan_head_after: 0cbe263a6f030c50bfd6db444c91038c23b99922

tech-stack:
  added: []
  patterns:
    - "A press's run end is read in the render after it: setEnded in the press's finally, an effect keyed on it reads the snapshot that render holds, so the Result line is the press's own answer"
    - "Focus after a Clear is decided at the press (next row's first focusable, else the previous row's, else the Lead) and applied in an effect on the redrawn list"

key-files:
  created:
    - app/src/ui/signinAddress.js
  modified:
    - app/src/ui/ThisDevicePage.jsx
    - app/src/ui/ThisDevicePage.test.jsx
    - app/src/ui/DeviceState.jsx
    - app/src/ui/FirstCopyPanel.jsx
    - app/src/ui/Shell.behind.test.jsx
    - app/src/ui/library/StateBlock.css
    - app/src/ui/library/ReadingLayout.css
    - app/src/ui/library/EntryRow.css

key-decisions:
  - "Send now, Check now and Sign in again are one engine path each: the first two are run('send-now'); Sign in again is the provider's signIn, chosen by sync.signedOut && !sync.offline (the same precedence whichState uses)"
  - "The Result line stands from a press's end until the next press; a press of Sign in again that ends in a run ('ran' or 'offline') answers like Send now (Result line, Lead focus)"
  - "The page reads lookAtEntries itself (and on each store change) for the list, and sync.lookAt for the lead and the bar, so the list and the count both follow the store's one change signal"
  - "A To look at entry whose route names no recipe gets no Open link even where entryWords has words for one"

requirements-completed: [SYNC-05, SIGN-04, CLASH-02, CLASH-03, SYNC-08]

coverage:
  - id: D1
    description: "This device on a joined device that is not behind shows the State block pageBlock answers, with Send now (outline when nothing waits, filled when changes wait), Sending while a run lasts past 500 ms, the Result line, the Lead's focus and the page notice after a press"
    requirement: SYNC-05
    verification:
      - kind: unit
        ref: "app/src/ui/ThisDevicePage.test.jsx#Send now on a joined device that is not behind"
        status: pass
    human_judgment: false
  - id: D2
    description: "Couldn't check: the block stands from the stored failed state on the first render with its three forms of the last-checked sentence and Check now, filled; a failed press gives no Result line; a press that goes through reads Up to date with Send now; a Save turns it to Couldn't send"
    requirement: SYNC-05
    verification:
      - kind: unit
        ref: "app/src/ui/ThisDevicePage.test.jsx#Couldn't check on This device"
        status: pass
    human_judgment: false
  - id: D3
    description: "To look at lists each entry newest first with Open and Clear; Clear removes at once and the bar's count drops; focus follows the library's rule; the foot link to /privacy stands --gap-l below"
    requirement: SYNC-08
    verification:
      - kind: unit
        ref: "app/src/ui/ThisDevicePage.test.jsx#To look at on This device"
        status: pass
    human_judgment: false
  - id: D4
    description: "Sign in again asks /api/state first, runs once offline, writes every kept draft before leaving for the sign-in page and does not leave when they cannot be written"
    requirement: SIGN-04
    verification:
      - kind: unit
        ref: "app/src/ui/ThisDevicePage.test.jsx#Sign in again on This device"
        status: pass
    human_judgment: false
  - id: D5
    description: "Below 724 the page's behind words, the page's own Update, the Too old panel's sentence and the narrow State block, entry list and foot rules"
    requirement: CLASH-03
    verification:
      - kind: unit
        ref: "app/src/ui/ThisDevicePage.test.jsx#This device below 724"
        status: pass
    human_judgment: true
    rationale: "No browser look: the narrow rules are read from the stylesheet text; their measures at 393 and 375 are plan 17-14's --narrow mode and 17-15's conformance, and the narrow To look at list is undrawn (Mark's look row holds it)"

duration: 62min
completed: 2026-12-16
status: complete
---

# Phase 17 Plan 11: This device sends, lists and signs in again Summary

**This device is now R4_Page: the State block in every sync state with Send now (Check now, filled, under Couldn't check), the Result line and Lead focus after a press, To look at with Open and Clear, the policy link, and Sign in again that writes kept drafts before it leaves.**

## What was built

- **`app/src/ui/ThisDevicePage.jsx`.** On a joined device that is not behind and known, the State block is `pageBlock(...)` over the engine's snapshot (signedOut, failed, lookAt, offline, sending, waiting, sendingCount, lastSentAt, lastCheckedAt, and `now`); its button is the library Button in the variant and label pageBlock answers, busy only while Sending. The page writes none of the block's words. A press runs `run('send-now')` whatever the label says; the press's end raises a counter, and an effect on it reads the snapshot of that render (`lastResult`), sets the Result line (`resultLine`, none for a run that did not go through), says it once through `usePageNotice` and moves focus to the Lead. Below the block: `To look at` (library `Section`, `EntryList`, `EntryRow`) from `repository.lookAtEntries()` read on mount and on each `subscribeStoreChange`, each row `entryWords`' two lines, Open (a `TextLink` to the batch, version or recipe route; none for a set-aside record) and Clear (`Button` word). A Clear removes the row at once, then `clearEntry`; focus goes to the next row's first focusable (its link, or its Clear when it has none), else the previous row's, else the Lead when the section goes. The foot is the library link to `/privacy` in a Body. Behind keeps Phase 16's block; below 724 it says the D-16 sentences and stands its own Update from `offered`.
- **`app/src/ui/DeviceState.jsx`.** The value gains `signIn` and the provider a `navigate` prop (default `window.location.assign`). `signIn` guards a second press with a ref ('busy'), asks `getState` through the provider's client, runs the engine once on an offline answer ('offline'), on a signed-out answer writes every kept draft (`flushAllKeptDrafts`; a false or a throw is 'flush-failed') and only then navigates to `withSignin('/this-device')` ('left'), and runs on any other answer ('ran').
- **`app/src/ui/signinAddress.js`.** `dropSignin`, `partsOf`, `withoutSignin` and `withSignin`, moved unchanged from `FirstCopyPanel.jsx`, which imports them. `FirstCopyPanel.jsx` is still imported by `main.jsx` alone.
- **`app/src/ui/FirstCopyPanel.jsx`.** The Too old panel below 724 says "This device has an older Sprinkles. Update shows here when it is ready, then your copy comes." and, once a build is `offered`, "Update it, then your copy comes." with its own Update; from 724 up it is as Phase 16 built it.
- **CSS, one rule each, every value a token.** `StateBlock.css`: sketch 018 decision 47's rule under `max-width: 723.98px`, copied from the board. `ReadingLayout.css`: a Body after a State block or a section stands `--gap-l` below it (the board's 32). `EntryRow.css`: `.sc-entries { max-width: 100% }` under 723.98px.

## Task commits

1. **Task 1 (tracer): Send now sends what waits and says what it did** - `6bb5e9b5`. Its `<verify>` was automated only, so it was re-run after the commit (120 tests in the three files passed) and expansion continued.
2. **Task 2 RED** - `646cd57d`. 15 tests failed for the missing features.
3. **Task 2 GREEN: To look at, the policy link, the under-724 words and rules** - `2380126e`.
4. **Task 3 RED** - `a3b53d65` (also holds the signinAddress.js move, which the tests do not depend on). 8 tests failed.
5. **Task 3 GREEN: Sign in again and the Too old panel's words** - `0cbe263a`.

## Boards read, and what was taken from them

Read in full, CSS and Notes included (as text, the markup and Notes tables extracted): `this-device-page.html`, `couldnt-check.html`, `this-device-under-724.html`, `round-4-narrow-state-block.html`. From them: the page's order (title, State block with the Result line inside it, To look at section, [Sign-in section, not built], the link at the foot), the two lines and links of each entry, "Open" absent for the set-aside record, the Check now words and its three endings, the under-724 sentences, decision 47's CSS. The plan and the boards agree; no word, state or measure was invented. Couldn't check is drawn at 1366 only: below it the block is the same library piece under the narrow State block rule, and Check now below 724 is not measured (as the plan says).

## Executor notes and dispositions recorded

The plan has no "Executor note" section; its "Review Dispositions Ledger" is built as written: K57 (Sign in again navigates only on a true flush, refusal said, busy guard, T-17-60), K58 (the four helpers moved, gates pass), K59 (Lead focus and the notice after a press, the library's focus rule after a Clear), K60 (one ReadingLayout rule at `--gap-l`), K61 (the two Shell.behind pins moved), K62 (the EntryRow rule; measured later by plan 17-14), K63 (not safe to deploy, below), K91 (sendingCount passed; a held run of 3 reads "Sending 3 changes." and fails if the field is dropped, shown by mutation), K86 (no Sign-in section), N29 (offline runs once), DS28 (no Result line for busy, updating, tooOld, signedOut or failed), X46/E18 (newest first is the store's order, kept), the 2026-12-16 revision (T-17-78: tests of the first render, a failed press and a press that goes through).

## Deviations from Plan

**1. [Rule 3 - moved pins, on purpose] `Shell.behind.test.jsx` lines 412 and 452 (as the plan says).** Each now asserts the State block's one button reads "Send now" instead of no button, each with a line saying plan 17-11 moved it. I also renamed the first test (it said "no button, no status item", both stale since 17-10 and now this plan) to "...and Send now, the Up to date status item". The file is in `files_modified`.

**2. The Phase 16 context-only tests for the not-behind block were replaced.** `ThisDevicePage.test.jsx` had two tests (the tick and "Nothing to send." with no button; the ring with each count and no button) that gave the page a hand-made `{ behind, waiting, known }` and no `sync`. The page's not-behind block now needs the engine's snapshot, which only the provider supplies, so those two are replaced by provider-based tests (the same cases, plus Send now). The "not known yet" and "no provider" title-only tests stand, as does every behind test.

**3. The Sign in again press that ends in a run answers like Send now.** The plan gives the run's end a Result line and Lead focus for Send now; for Sign in again it says "runs" and "offline leaves the page as it is". I treated a run that the press made ('ran' or 'offline') as a press end (Result line from the engine's lastResult, Lead focus), because that run's end is the same as a Send now press's and the offline answer's words ("No connection. Changes stay on this device.") are the board's "Offline, pressed" cell. A press that leaves, or is refused, does neither. Say if the offline press should leave no line.

No other deviation. Total: 3 (one moved pin as planned, one test replacement, one reading of an open line).

## Known gaps

- **The block and the bar can disagree when the browser goes offline.** 17-10 turns the bar Offline on the browser's own offline event (`sync.offline || !online`). This plan's text never names `navigator.onLine`, and the board does not say, so the page reads `sync.offline` only, as `pageBlock`'s inputs are written. With the connection dropped and no run yet, the bar says Offline and the State block still says what it said (Up to date, N changes waiting, ...) until the next run ends offline. I did not invent a rule; it needs Mark's or Sid's word (reading `online` in the page the way the Shell does is the one-line fix).
- **A tab whose run ended `busy` does not hear the other tab's offline or signedOut until its own next run** (Mark's List row bug-p17-second-tab-keeps-old-offline-or-signin; not this plan's). The page shows the engine's state, so it inherits it.
- **The narrow To look at list and the narrow Check now are undrawn** (the plan's flagged assumptions). The list takes the column's width by one rule (`max-width: 100%`); a long unbroken word in a row can still push the grid's `1fr` column past it, which only a browser walk (plan 17-14's `--narrow` at 393 and 375) will show; a WALK FAIL is fixed in this rule.
- **The Sign-in section with Sign out is not built** (Phase 18's); plan 17-14's `look-sync-page-without-signin` row tells Mark.
- **The Result line stands until the next press**, even if the block moves on (a Save after "Sent 3 changes." leaves the line under "1 change waiting"). The plan says "after a press"; nothing says when it goes. Not invented.
- **The list and the count read the store separately.** The lead and the bar use the engine's `lookAt`; the list reads `lookAtEntries` itself on each store change. They agree once both reads land; for an instant after a pull the count can lead the list.
- **`deviceStateContext.js` was not touched** (not in `files_modified`): with no provider the value has no `signIn`, as it has no sync to show. Only a joined device's provider supplies the engine the page needs.

## Browser

Nothing in this plan was looked at in a browser; no Vite or preview server was started. jsdom has no layout, so the measures (the State block at 600, 507 and 375, the entry list inside the window, the 32 above the foot link, the focus ring on Clear) are plan 17-14's `--narrow` mode and plan 17-15's conformance. Not run on an iPad or WebKit.

## Verification

- Full suite once, `npm --prefix app test`: **212 files, 7135 tests, all passing** (baseline 212 files, 7096 tests: +0 files, +39 tests). The three verify commands (`ThisDevicePage`, `Shell.behind`, `tabindex-scan`; `src/ui` with `tests/hosting-repo.test.js`) pass: 107 files, 3200 tests.
- Acceptance greps: `send-now` in ThisDevicePage.jsx 2 (at least 1); `Check now` in ThisDevicePage.test.jsx 11; `lastCheckedAt` in ThisDevicePage.jsx 2; `pageBlock` 3; `723.98px` in StateBlock.css 1 and EntryRow.css 1; `gap-l` in ReadingLayout.css 4 (at least 3); `git diff --quiet 55cc16fc -- app/src/ui/PrivacyPage.jsx` exits 0; `function withSignin` and `function partsOf` in FirstCopyPanel.jsx 0; `flushAllKeptDrafts` in DeviceState.jsx 2; the Too old narrow sentence in FirstCopyPanel.jsx 1.
- Mutations tried and caught: `sendingCount` not passed (the held-run test); `lastCheckedAt` not passed (three tests); the Lead's focus removed (four); the next/previous focus order swapped (the middle-row test, added after the first swap went uncaught); the Lead target after the last Clear removed (one); the flush's false answer ignored (three); the second-press guards removed (one).

## Deploy

**Main is not safe to deploy once this lands, and stays not safe until plan 17-16 deploys it** (K63). This is the first build with a button that sends. What a deployed build would now do that it did not before: on a joined device, **Send now** and **Check now** run the engine once against the central store: `GET /api/changes` to pull what other devices wrote, `POST /api/changes` with the waiting changes (the first writes this app makes to the central copy), then a pull again; **Sign in again** asks `GET /api/state` and, with the sign-in out, writes kept drafts and loads `/this-device?signin` from the network. Nothing else runs on its own: the events that ask for a run are plan 17-13's. Against a Worker that does not yet have `/api/changes` (plan 17-16 deploys it with this build), a press would end failed or updating and show Couldn't check or Couldn't send; against one that has it, a press writes real changes to the maker's D1 copy, before Mark has seen the words and the page.

## Self-Check: PASSED

- FOUND: app/src/ui/ThisDevicePage.jsx, ThisDevicePage.test.jsx, DeviceState.jsx, FirstCopyPanel.jsx, signinAddress.js, Shell.behind.test.jsx, library/StateBlock.css, library/ReadingLayout.css, library/EntryRow.css.
- FOUND commits (ancestors of HEAD): 6bb5e9b5, 646cd57d, 2380126e, a3b53d65, 0cbe263a.
- Full suite: 212 files, 7135 tests passing.
