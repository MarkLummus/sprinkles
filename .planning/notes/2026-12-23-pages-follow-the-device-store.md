---
date: "2026-12-23"
promoted: false
---

# Pages follow the device store: scoping

Scoping only. Nothing under app/ was changed, nothing committed, no row written. Read at HEAD 7f5e64a5.
Nothing here is device-verified: the browser runs are Playwright WebKit and Google Chrome on the Mac.

## Answer

1. **Do the small form of the idea: the recipe page reads again in place, with no remount.** Two plans, about 8 app
   files. It removes three open rows and deletes this week's two compensating fixes. A prototype proved it.
2. **Do not build the full form now** (one live-store hook under every page, or a library). It closes no more rows.
3. **The reading behind the question is partly right.** The remount explains 4 of the 38 rows in scope. Most of the
   Phase 17 bug stream is in the sync engine, its triggers and its words, and no page design touches it.
4. **Mark's real use is several browsers, and each browser is a separate device.** What helps that use is item 1
   and one small new trigger (a check when the window gets focus). A one-window rule helps it very little.
5. **One window per browser is worth a decision of its own.** It removes 7 open or parked rows and could replace
   the two-window draft build Sid is drawing. It is not a substitute for item 1.

How sure: high that item 1 works and is small (tested). Medium on plan sizes. Low to medium on the one-window size
(read, not prototyped).

## What was tested, and what was only read

Tested, in a scratch copy of app/:
- A prototype of item 1: 3 files, 15 lines added, 53 removed. The page key drops the revision; the revision is
  handed to `useRecipeData` as a dependency of its reads. All focus and draft carrying was unplugged.
- `vitest run --project app src` on it: 6324 of 6334 pass. The 10 failures are listed under Size.
- A two-window, two-device probe on the phase 17 walk's dev entry, HEAD build and prototype build:

| Reading, a change landing on a page scrolled to 500 with two folds closed | HEAD, WebKit | Prototype, WebKit and Chrome |
|---|---|---|
| Scroll after another window's Save | 500 to 0 | 500 to 500 |
| Scroll after another device's change | 500 to 0 | 500 to 500 |
| Folds | reopened | kept |
| Page reached by a History link, focus on Search in the bar | focus moved to the version heading | stays on Search |
| Same DOM node after the change | no | yes |
| Another window's open pen, then its Rename: pen opens here | no (since 8u6) | no, with the 8u6 rule removed |
| That window's draft row | unchanged | unchanged |
| Change under this window's pen, then Cancel | words kept, new name, "Updated from another device." | the same |
| Only a window focus event after another device saved, 4 s | no check, old name | no check, old name |

- Dexie 4.4.7 on a database made by idb: `liveQuery` fired on a write through Dexie and not on a write through idb.

Read, not tested: the one-window option, Plan 2's Shell line, the race named under New rules, every line count,
every claim about the iPad. The HEAD build was not run in Chrome. The prototype patch and both probes are in the
session's scratch folder, which can be cleared: `/private/tmp/claude-501/s/983642714958/scratchpad/inplace-prototype.patch`,
`/private/tmp/claude-501/s/983642714958/scratchpad/inplace-probe.mjs`, `/private/tmp/claude-501/s/983642714958/scratchpad/dexie-probe/probe.mjs`.

## 1. How it works today

| Page | Reads | Reads again when | How | What is lost |
|---|---|---|---|---|
| Recipe page | 8 reads at mount, `ui/useRecipeData.js:34-204` | a pull that names the recipe, another window's Save, a marked pen closing (`ui/useSyncNotice.js:139-194`) | **remount**: the revision is in the key, `router.jsx:26, :149, :187` | scroll, folds, every once-per-mount step runs again |
| Print sheet | 3 reads at mount | the Shell's `storeRevision` | **remount**, `ui/PrintSheet.jsx:29` | the laid pages, focus |
| Home, Notebook, Ingredients, Search | one effect | the Shell's `storeRevision` | **in place**, an effect dependency: `RecipeList.jsx:37-55`, `NotebookPlace.jsx:58-84`, `IngredientsPlace.jsx:119-133`, `SheetCodeSearch.jsx:54-67` | nothing |
| This device | `lookAtEntries` | every store change, other windows' included | **in place**, `ThisDevicePage.jsx:169` | nothing, except focus on a row that leaves |
| Edit route, creation | once at mount | never (`EditRoute.jsx:80` passes `penOpen: true`) | | |

Signals. The Shell raises `storeRevision` only on an import and on the engine's applied revision
(`Shell.jsx:398-406, :734`). It does not hear the store's own change signal, which is why lists go stale. The
store's signal already has the shape a subscription hook needs (`store/repository.js:1558-1569`), tells other
windows of a maker's Save (`:485-501, :542-551`), and says nothing of a draft write (`:449-452`).

What survives a recipe page remount: only what is carried by hand. Focus (`router.jsx:126-137`,
`useSyncNotice.js:37-69`, `RecipePage.jsx:225-233`), and whether to leave a kept draft shut
(`useKeptDraft.js:380-385, :564`, built today in 261223-8u6).

What runs again on a remount, and so could change if the remount goes:
- the kept-draft restore, once per mount (`useKeptDraft.js:338-453`). This was the cause of the pen that opened by itself.
- the landing focus from `history.state` (`VersionRow.jsx:184-191`). This is the cause of the open bar-focus row.
- the route intents (`useRouteIntents.js:41-74`), the folds (`RecipePage.jsx:372`, `useBelowDesktop.js:126-133`).
- the drafts list, read once (`useRecipeData.js:67-83`), and a plan held shut below 724. The remount refreshed
  these by accident. One existing test depends on that (see Size).

The Rename form is already safe against its recipe being read again under it (`RecipeBand.jsx:27-30, :53-58`).

## 2. Designs compared

| Design | What it is | Verdict |
|---|---|---|
| A. Read again in place | Keep today's three causes of a re-read. Make the re-read a dependency of the reads, not a key. | **Recommended.** Proven above. |
| B. One hook over the store's signal | `useSyncExternalStore(repository.subscribeStoreChange, repository.storeChangeRevision)`, every page reads on it. Needs the signal made whole: engine writes told to other windows, draft writes told at all. Replaces the Outlet context in 6 files. About 10 app files. | Later, if ever. Closes no row that A plus one Shell line does not. Needs a rule that equal data keeps its identity, or every store change re-runs the effects keyed on `version`. |
| C. Keep the remount, carry more across | Carry scroll and folds by hand, as focus is. | No. More rules, and each new cause of a re-read multiplies them (INVENTORY, theme of 2026-12-22). |
| D. Dexie live queries | Replace idb behind the seam. | No. The live query does not see idb's writes (tested), so all of `repository.js` (1575 lines, about 40 write sites) and `db.js` move to Dexie first. |
| E. TanStack Query | A read cache, invalidated on the store's signal. | No. It solves reads, which are the easy part. Its default pauses queries with no connection ("the default network mode is online"); every query would need `networkMode: 'always'`. A new dependency and a state-management direction. |
| F. One window per browser | See its own section. | A separate decision. |

Library facts were checked on 2026-12-23: dexie.org/docs/liveQuery() (tracks Dexie calls; says nothing of other
writers), tanstack.com Network Mode guide, react.dev useSyncExternalStore (snapshot must be immutable and cached;
the revision number meets that). Versions on npm: dexie 4.4.7, @tanstack/react-query 5.108.9.
A library or state-management choice is Mark's. My recommendation is none.

## 3. Pens, drafts, held changes, notices and focus without the remount

- **Open pen and held change.** Unchanged. A re-read is still raised only with no pen and no Rename open, or once
  when one closes. A held change lives in the store's sync rows and the engine; no page rule is involved.
- **Kept draft.** The restore runs once per arrival and never again, so a re-read cannot open one.
- **Notice.** Unchanged. `useSyncNotice` keeps choosing the sentence; only its revision stops being a key.
- **Focus.** The control keeps focus because its node is kept.

Rules that can be deleted, by name, about 115 lines of app code:
`keptFocus`, `onReread`, `draftSettledRef`, `onDraftSettledChange` (router.jsx, about 22 lines);
`focusReturnedRef`, `keepFocus`, `keepDraftShut`, the `draftSettled` layout effect (RecipePage.jsx, about 25);
`focusPlace`, `returnFocus`, `signatureOf`, the `onReread` plumbing (useSyncNotice.js, about 41);
`keepDraftShut` and `draftSettled` (useKeptDraft.js, about 22); `focusVersionAfterReread` (VersionRow.jsx, about 5).
Rules that stay: `staleRef`, `ownStaleRef`, `leftHoldRef`, pen registration, everything in the engine.

New rules needed, about 40 lines:
1. **A read that lands while a pen or Rename is open is not taken; the page reads once more when it closes.** Today
   the remount hides this race. Read, not tested: a pen opened in the few milliseconds between the revision
   rising and the read landing would get a new `version` under it.
2. **When a re-read takes away the control that had focus, focus goes to the version heading** (Mark's answer on
   decide-sync-focus-when-control-gone). The prototype fails this test; it needs about 15 lines.
3. **The page's knowledge of drafts is not refreshed by a re-read.** Decide this with the draft build, below.

## 4. Bug by bug

In scope: 38 Phase 17 bug rows: 11 open, 12 parked, 15 fixed since 2026-12-20.

| Row | Status | In-place pages | One window |
|---|---|---|---|
| bug-sync-arriving-change-scrolls-page-to-top | open, Mark said fix | **removes** | nothing |
| bug-sync-reread-takes-focus-from-bar | open | **removes** | nothing |
| bug-sync-lists-keep-old-name-other-window | open | **removes** (Plan 2's Shell line) | removes |
| bug-pen-opened-over-kept-draft-loses-words | open, major | easier | removes |
| bug-sync-both-windows-pen-keeps-change-held | open | nothing | removes |
| bug-sync-cleared-row-drops-focus | open | nothing | removes |
| bug-sync-save-then-close-window-waits | open | nothing | removes |
| bug-p17-second-tab-keeps-old-offline-or-signin | parked | nothing | removes |
| bug-sync-save-waits-when-other-tab-run-ends-quiet | parked | nothing | removes |
| bug-sync-held-line-stays-after-draft-dropped | parked | easier, only with design B's draft signal | nothing |
| bug-sync-update-from-other-device-drops-focus | fixed | cause removed; its fix is deleted | nothing |
| bug-sync-pen-opens-by-itself-other-window | fixed, major | cause removed; its fix is deleted | would not have existed |
| bug-sync-other-tab-page-keeps-old-name | fixed | same fix, kept | would not have existed |
| bug-sync-own-rename-filed-as-clash | fixed | same fix, kept | would not have existed |
| bug-sync-clear-not-told-to-other-tab | fixed | same fix, kept | would not have existed |
| bug-p17-stale-rename-over-own-unsent-save | fixed | nothing | would not have existed |
| bug-sync-closed-window-pen-keeps-change-held | fixed | nothing | would not have existed |

Neither design touches the other 21: the engine's runs and answers (send-now-says-nothing-to-send,
send-now-says-no-connection-after-sending, clear-during-sync-waits, offline-clear-not-tried-again,
airplane-off-does-not-send, signed-out-reload-flashes-up-to-date, couldnt-check-flashes-while-recovering,
up-to-date-when-device-store-unreadable, held-line-stale-after-save-during-read,
held-line-not-said-after-sending-open), words (version-saved-replaced-by-updated, result-line-outlives-its-state,
late-edit-line-says-null, set-aside-version-has-no-name, this-device-block-lags-bar-offline), merge rules
(first-copy-refused-by-one-record, undone-tasting-hides-other-devices-churn), the iPad (bar-offline-late-ipad,
send-now-answer-not-spoken-ipad), one test (first-copy-start-error-page-assertion-once) and bug-rename-close-drops-focus.

Counts.
- In-place pages, of the 23 rows not yet fixed: **removes 3, eases 2, changes nothing for 18, worsens none.** Of the
  15 fixed: 5 had a cause this design removes or already uses.
- One window, of the 23 not yet fixed: **removes 7.** Of the 15 fixed: 6 would not have existed.
- Both together: 9 of the 23. Fourteen stay as they are.
- A risk in place of a "worse": a page that updates in place can lose the control under focus. This device already
  shows it (bug-sync-cleared-row-drops-focus). New rule 2 is the answer for the recipe page.

## 5. Size

**Plan 1, the recipe page reads again in place.** 6 app files: router.jsx, RecipePage.jsx, useRecipeData.js,
useSyncNotice.js, useKeptDraft.js, VersionRow.jsx. 5 test files: useSyncNotice.test.jsx, RecipePage.otherTab.test.jsx,
RecipePage.test.jsx, RecipePage.shell.test.js, useKeptDraft.test.jsx. Also INVENTORY.md and a walk mode made from the
scratch probe. Lands safely alone. Closes arriving-change-scrolls-page-to-top and reread-takes-focus-from-bar.

**Plan 2, the lists and the triggers.** 2 app files: Shell.jsx raises `storeRevision` on the store's signal as well,
which closes lists-keep-old-name-other-window; DeviceState.jsx starts a check on window focus, if Mark agrees. 2 test
files: Shell.sync.test.jsx, DeviceState.events.test.jsx. Lands safely alone. The print route keeps its remount.

Tests that assume a remount: 10 of 6334 failed on the prototype, in 4 files.
- 6 assume it and are rewritten or inverted: the key carries the revision (RecipePage.test.jsx:987); the node is a new
  one (useSyncNotice.test.jsx:627, :1014); the page goes blank during a re-read (RecipePage.otherTab.test.jsx:417);
  a second mount makes a second draft read (:461, :477).
- 2 read the source text (RecipePage.shell.test.js).
- 2 are real gaps: new rule 2 (useSyncNotice.test.jsx:675) and new rule 3 (RecipePage.otherTab.test.jsx:558, a plan
  another window keeps below 724 is no longer noticed).
- About 10 more tests of the deleted rules go with them (the keepDraftShut block of useKeptDraft.test.jsx, the
  focusPlace and returnFocus unit tests).

Riskiest part: that the pens, the kept draft and the page's many once-per-mount steps survive a re-read in place.
The prototype answers it: 6324 tests pass and both engines keep scroll, folds, focus, pens and the draft row. What is
left is new rule 1 (read, not tested) and the iPad.

## 6. What it does not solve, and the case against

It does not touch 18 of the 23 open and parked rows. It does not make another device's change arrive sooner. It
does not settle how drafts behave in two windows. The strongest argument against: the re-read works today and was verified three times this week. What is left of
the remount is two minor rows and one about lists. Every change in this cluster so far has opened something
beside it (8u6 closed one major row and left another). Phase 18 could go first and nothing would be lost.

Why I would still do it before Phase 18: Mark answered "fix" on the scroll row; with several browsers he meets it on
every change; and both later ideas (a focus trigger, a WebSocket) make re-reads more frequent, which with a remount
means the page jumping to the top while he reads. Plan 1 is already the smaller change; design B is the big one.

## One window per browser, and Mark's several browsers

The idea: one window of a browser is active. Another says Sprinkles is open in another window and offers to use it
here; the hand-over writes the kept drafts first.

**What it reaches.** Windows of one browser only. Each browser has its own store, locks and channels, so Mark's
three browsers on the Mac are three devices, and so are a Private window and a Home Screen app. Mark does not use
two windows of one browser on purpose, so day to day it buys him almost nothing. Its value is that 7 open or
parked rows become unreachable, and that the project can stop building and auditing the two-window case.

**What it could delete**, about 300 lines of app code and about 1,200 of tests: the store channel
(`repository.js:476-501, :537-551`, `main.jsx:52`), the engine's `ran` channel and `takeRan`
(`central/sync.js:20, :538-545, :588-604, :626-627, :656`), the other-tab branches, the life lock and the
closed-window watch (`DeviceState.jsx:231-237, :273-296, :330-336`), the Web Lock half of `openPens.js`
(`:36-62, :93-176`), `ownStaleRef` and `keepDraftShut`. Tests: otherTabs.test.js, RecipePage.otherTab.test.jsx,
DeviceState.closedWindow.test.jsx whole, parts of openPens.test.js and DeviceState.events.test.jsx, the walk's
two-tabs mode. Safer order: build the gate, leave that code in place, delete later.

**What it needs**, about 150 lines, 2 plans, a board and words from Sid: a gate before the store opens (an
exclusive Web Lock), a passive screen, the hand-over (ask, write kept drafts, let the run end, let go, reload), and
a take-over when the active window does not answer. That is a new state machine in the kind of code that has
produced these rows.

**What it breaks, checked in the code.**
- Two versions side by side: no longer possible. No feature needs it; Show changes compares in the page.
- Print in another tab: the app's Print is a link in the same window (`VersionRow.jsx:542`). Nothing under app/src
  uses `target` or `window.open`. A link the maker opens in a new tab would meet the passive screen.
- Update between tabs: today each tab waits for its own Update (`sw/sw.js:7-9`, `offline/newBuild.js:10`). A passive
  window holds nothing and can just reload. The store's step-aside for a newer build (`main.jsx:49`) stays.
- The LAN preview: Web Locks are missing outside a secure context, and the code already falls back to nothing
  (`openPens.js:38, :96, :119`). The gate would not hold there. Nothing is lost that works there today.
- A frozen or crashed active window: a lock goes when its page goes. A hidden tab has already written its draft
  (`useKeptDraft.js:541-546`). A frozen tab still holds the lock, so the take-over must steal it; MDN documents
  `steal` and warns that the old holder's code keeps running. Unverified in Safari.
- Private windows: a separate store, so already a separate device. Not affected.

**Home Screen and Dock apps.** A Home Screen app has its own copy, apart from the Safari tab: seen on Mark's iPad on
2026-12-06 (`15-SPIKE.md:487-491`), and it is what the shipped advice says. Apple's page on Mac web apps says the
same of the Dock app ("shares no browsing history, cookies, website data"). So requiring the install does not give
one copy per device unless the browser tab refuses to run, and it cannot cover three browsers. Decision 12 is
already "advise". Whether a Home Screen app on iPadOS can open a second window: **not found, unverified.** On the
Mac, Apple's page is silent; one guide (iDownloadBlog, 2023) shows a Dock app opening a link in a new window, and a
forum post says the opposite: **unverified.** A React Native app is a rewrite of every screen and of print; out of
proportion to these rows.

**The draft decision.** Mark has answered decide-draft-in-two-windows: one draft per version, open in one window at
a time. The one-window rule is the same promise for the whole app. If it is built, the "only one window, and say
where it is open" half of the draft build is unnecessary. The other half (a pen you open brings kept words back)
shrinks to a safety net of about 10 lines. So Mark should choose between the two before both are built.
Item 1's scope under each answer of that row: one draft per version, no change, and the draft build settles new
rule 3; one draft per window, no change, but a draft's stored shape changes, which is its own phase; leave it, no
change, and `keepDraftShut` is deleted all the same, since the path it guards is gone.

**Changes from another browser.** They come through the central store, so they take the other-device path: the
page is read again, "Updated from another device." is said, and today the page goes to the top.

**No check on window focus: confirmed.** `DeviceState.jsx:217-246` listens for online, visibilitychange, pageshow, a
store change and another tab's run. The probe gave a window its focus event after another device saved: no check
and the old name after 4 s, on HEAD and on the prototype, in WebKit and Chrome. Two browsers side by side can both
stay visible, so moving between them starts nothing. The fix is one listener, about 3 lines: a run already in
progress absorbs a second ask (`central/sync.js` `run`), so focus and visibilitychange together make one run. Cost:
one request per focus. It is safe **after** Plan 1; before it, every click into a stale window would send the page
to the top. Decision 7 lists the events, so this is Mark's to allow, as he allowed the try again on 2026-12-20.
Whether the iPad fires a focus event when he taps between two apps in Split View: unverified.

**The WebSocket.** Several browsers in view at once is exactly the gap the note of 2026-12-20 names. The focus
trigger closes most of it for 3 lines: he has to touch the other browser to use it. The socket would add only "it
changes while I look and do not touch". So the case for it is weaker once the focus trigger exists. If it is built
later, Plan 1 is its precondition: a push would otherwise remount the page at any moment.

**Which, and in what order.** Both. First Plan 1, then Plan 2 with the focus trigger: this is what Mark's own use
needs. Then the one-window gate, in place of the two-window draft build, if Mark agrees to lose side-by-side
windows; before Phase 18 only if he wants those 7 rows closed first, otherwise park them.

## Decisions for Mark

| Decision | Recommendation |
|---|---|
| Read the recipe page again in place, before Phase 18 | Yes: Plans 1 and 2, as a small phase or one quick batch |
| A library (Dexie, TanStack Query) or the one-hook design | None now |
| A check when the window gets focus (amends decision 7) | Yes, after Plan 1 |
| One window per browser | Yes, in place of the two-window draft build; ask Sid to draw the passive screen instead |
| The WebSocket | Not now; look again after the focus trigger has been used for a while |
