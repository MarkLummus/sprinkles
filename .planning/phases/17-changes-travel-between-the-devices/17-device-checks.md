# Phase 17 rows for Mark's List

Written by plan 17-14 on 2026-12-16 (UTC). Plan 17-16 writes each row to Mark's List word for word: each `detail` is the text inside its fence. Every row has status `open`, `addedBy: "claude"`, `owner: "mark"`, `phase: "17"`, and `createdAt` and `updatedAt` read from the clock at the write. Before writing a row, plan 17-16 reads its id on Mark's List with `get` and stops if a row with that id exists: an id is never reused or renamed. No row names an email address, an account id or a token; the rows say "your sign-in address".

Row ids carry no phase (the phase goes in the `phase` field). The decide rows `decide-p17-updating-reads-couldnt-check` and the failed-check-with-nothing-waiting row already stand answered on Mark's List from planning; neither is in this file.

Check with `node .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-row-check.mjs .planning/phases/17-changes-travel-between-the-devices/17-device-checks.md` before handing any row to plan 17-16.

Each check row was walked in WebKit first, through the steps of the walk mode named in its `source` (`17-sync-walk.mjs`), with the two devices standing in for the Mac and the iPad. The iPad steps themselves are for Mark's hands. The CPU readings are plan 17-16's after the deploy and get no row: the free limit is Phase 18's decision (D-14).

## Before the deploy (plan 17-16 writes these first and deploys only once Mark has answered)

## 1. look-sync-entry-words

- id: `look-sync-entry-words`
- kind: `look`
- owner: `mark`
- needs: `answer`
- phase: `17`
- title: Words no board draws, for approval before the deploy
- where.label: This device, under To look at, and the recipe and version pages
- source: Plans 17-02, 17-11, 17-12 and 17-17, "Flagged assumptions"; review K10. The words are read from app/src/domain/syncState.js and the pages as built.

detail:

```text
Each line below is a sentence or a name no board draws. Approve them, or write the change you want.
1. A recipe that clashed is named by its recipe name, with the link "Open recipe" (a batch clash is named "Batch 2 Aug, Recipe name" with "Open batch").
2. A version is named "Recipe name, version 2", by its number among the recipe's versions. When the recipe is not on the device, the version's own label stands alone.
3. A late edit to a version that has a next version says: "Edit arrived late. Version 2 has a next version, so it stays as it was. The edit is saved as a copy." With a batch it says "Version 2 has a batch".
4. A device that has never sent anything says "Nothing to send." in the up state, where it would say "Last sent HH:MM." after a send.
5. The recipe page says "Updated from another device." when a late kept edit arrives.
6. A change held for a kept draft with no pen open (a plan draft kept shut below 724) says the pen's sentence: "Changed on another device. What you typed is kept; the change shows once you save or cancel."
7. When the kept drafts cannot be written before a sign-in, the page says: "This version is open in another tab. Save or cancel it there before signing in."
8. A version that has a next version no longer offers Save over; Save as new version stays. If the next version arrives after the page was read, the page says: "This version changed in another tab. Cancel, then reload the page."
Approve, or write the change you want.
```

## 2. look-sync-narrow-entry-list

- id: `look-sync-narrow-entry-list`
- kind: `look`
- owner: `mark`
- needs: `hands`
- phase: `17`
- title: The To look at list on the iPad in Split View, narrow
- where.label: This device, on the iPad in Split View, under 724 wide
- source: Plan 17-11, review K62: this-device-under-724.html draws no entry, so the list takes the column's width and nobody has drawn it. The walk (`--narrow`, plan 17-14) measures it at 393 and 375 from layout boxes; it does not look at it.

detail:

```text
Set-up: a device with a clash entry and a set-aside entry under To look at. The walk's readings at 393 and 375 wide: no sideways scroll, every row ends inside the page column, and the words stay inside their rows. Its one reading that fails is the Clear link's tap area, which stands 4 pixels past the row's right edge, still inside the window.
1. On the iPad, put Sprinkles in Split View at its narrow width.
2. Tap This device in the bar.
Expect: the page, with To look at above the State block's foot link.
3. Look at each entry: its name, its sentence, its link and Clear.
Expect: the words wrap inside the column, the links stand under or beside the sentence, and nothing reaches the edge.
Pass: reply Approve, or ask Sid to draw the narrow list.
```

## 3. look-sync-page-without-signin

- id: `look-sync-page-without-signin`
- kind: `look`
- owner: `mark`
- needs: `answer`
- phase: `17`
- title: This device page without the Sign-in section, until Phase 18
- where.label: This device, at 1366 wide
- source: Plan 17-15, review K86; Phase 17 CONTEXT line 18. The approved board, this-device-page.html, carries a Sign-in section: its heading, the signed-in line and Sign out. Sign out is Phase 18's. Plan 17-15 takes the section out of the board before measuring and prints INFO board-section-left-out Sign-in.

detail:

```text
The page is built and measured without the board's Sign-in section: its heading, the signed-in line and Sign out. The foot link stands under the State block, or under To look at when there is something to look at.
Approve the page without it until Phase 18, or ask for a change.
```

## 4. decide-sync-refused-end-state

- id: `decide-sync-refused-end-state`
- kind: `decide`
- owner: `mark`
- needs: `answer`
- phase: `17`
- title: A change the store refuses for what is in it
- where.label: The central store's answer to a send; This device, under To look at
- source: Plan 17-06, G3 and K37. Decided at planning as built; put to Mark before the deploy.
- options:
  - `as-built`: A record refused for its own body is not sent again until it changes, and it is listed under To look at. (recommended)
  - `every-run`: It is sent again at every run, and counted as waiting until the store takes it.

detail:

```text
Sometimes the store refuses a change because of what is in it, not because of the connection or a missing neighbour. A refusal for a missing recipe, version or parent is sent again at every run, since the thing it names may arrive.
As built, a refusal for the record's own words is not sent again while those words stay as they are. It is not counted as waiting, and it is listed under To look at as "Could not be sent. Everything else went. It is still on this device." Changing the record makes it wait and send again.
The other choice sends it again at every run and counts it as waiting, so the bar says N changes waiting until the store takes it.
```

## 5. decide-sync-sending-a-check

- id: `decide-sync-sending-a-check`
- kind: `decide`
- owner: `mark`
- needs: `answer`
- phase: `17`
- title: What This device says while a check with nothing to send runs
- where.label: This device, the State block, while a run lasts past half a second
- source: Plan 17-02's flagged assumption; review K91. Sketch 021's five-states.html Notes say Sending is "A send or a check is running", but no board draws the line for a check.
- options:
  - `as-built`: The lead says Sending over the up state's line, "Last sent HH:MM." or "Nothing to send.", with the busy Sending button. (recommended)
  - `checking-line`: A line of its own such as "Checking for changes.", in words you give.
  - `draw`: Sid draws the state.

detail:

```text
A check with nothing to send that lasts past half a second reads Sending in the bar, as the board's Notes say. No board draws the line This device shows for it, since the page's board draws only "Sending 3 changes."
As built, the lead says Sending, the line under it stays the up state's ("Last sent HH:MM." or "Nothing to send."), and the button reads Sending and is busy. It never says "Sending 0 changes."
```

## 6. decide-sync-unreadable-pull-item

- id: `decide-sync-unreadable-pull-item`
- kind: `decide`
- owner: `mark`
- needs: `answer`
- phase: `17`
- title: A pulled item the device cannot read
- where.label: The bar, and This device, when the central store holds a record the device cannot read
- source: Plan 17-08's flagged assumption; review K40. Mark's decision of 2026-12-16 settled the words for a stuck device; one question is left.
- options:
  - `as-built`: No, the page is refused whole. Nothing is written or lost, the changes keep waiting, and the device says Couldn't send or Couldn't check until the store is fixed. (recommended)
  - `skip-item`: Yes, the device steps past the item by its seq and lists it under To look at, in words Sid draws.

detail:

```text
A pulled item the device cannot read, which only a Worker defect makes, stops this device's pulls and its sends at that page on every run until the store is fixed.
With changes waiting, the bar says Couldn't send · N waiting. With nothing waiting it says Couldn't check, and This device says when the last check went through, on every opening until the store is fixed (your decision of 2026-12-16). So the device no longer reads Up to date while it is behind the others.
One question is left: may the device step past the item?
As built, no: the page is refused whole, nothing is written or lost, and the changes keep waiting.
The other choice steps past the item and lists it under To look at. Later items then land, and that record's change is missing on this device until it changes again.
```

## After the deploy

Step wording corrected 2026-12-20 to name what makes each device check for changes (there is no sync timer); Mark's List holds the same text.

## 7. check-sync-mac-ipad

- id: `check-sync-mac-ipad`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `17`
- title: An edit on the iPad reaches the Mac, and back
- where.label: Safari on the iPad and Safari on the Mac, both at https://sprinkl.es/
- source: Plan 17-14, walk mode default (one edit travels in WebKit and Chrome) and `--two-tabs`. Both devices signed in and past their first copy.

detail:

```text
Set-up: Sprinkles open on both, on the same recipe's page, each bar reading Up to date. A device checks for changes when you open Sprinkles, come back to its tab, go back online, save, or press Send now; it does not check on a timer.
1. On the iPad, tap Rename on the recipe and add the word iPad to the end of its name. Tap Save.
Expect: the bar says 1 change waiting, then Up to date within a few seconds.
2. On the Mac, press Command-T to open a new Safari tab, then Command-W to close it and come back to Sprinkles.
Expect: the recipe's name ends with iPad, and the page says Updated from another device.
3. On the Mac, click Rename and add the word Mac to the end of the name. Click Save.
Expect: the Mac's bar reaches Up to date.
4. On the iPad, go to the Home Screen, then open Safari again.
Expect: the name ends with iPad Mac, and the page says Updated from another device.
Pass: both devices show the same name, and both bars read Up to date.
```

## 8. check-sync-clash-two-devices

- id: `check-sync-clash-two-devices`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `17`
- title: The same batch changed on both devices leaves one entry to look at
- where.label: The Mac and the iPad, This device and a batch's page
- source: Plan 17-14, walk mode `--clash`. Walked in WebKit with two devices; the iPad steps are the same on the page.

detail:

```text
Set-up: both devices signed in and Up to date, each on the same batch's page. Pick a batch with a note under Next time. A device checks for changes when you open Sprinkles, come back to its tab, go back online, save, or press Send now; it does not check on a timer.
1. Turn off Wi-Fi on the Mac and Airplane Mode on the iPad.
2. On each device choose Correct on the batch, write a different Next time note, and choose Save batch.
Expect: each bar says Offline · 1 waiting.
3. Turn the Mac's Wi-Fi on, and wait for its bar to say Up to date.
4. Turn off Airplane Mode on the iPad.
Expect: the iPad's bar says 1 thing to look at.
5. On the Mac, press Command-T for a new tab, then Command-W to come back to Sprinkles.
Expect: the Mac's bar says 1 thing to look at too.
6. On either device choose This device in the bar.
Expect: under To look at, the batch with "Changed on two devices. The last change was kept; the other is saved as a copy." and the links Open batch and Clear.
7. On the Mac, click Clear.
Expect: the entry goes at once and the Mac's bar says Up to date.
8. On the iPad, go to the Home Screen, then open Safari again, and open This device.
Expect: the entry has gone from the iPad too.
Pass: one note stands on both devices, the other is gone with the entry, and both bars read Up to date. Do look-sync-narrow-entry-list-ipad at step 6, before Clear.
```

## 9. check-sync-pen-open-ipad

- id: `check-sync-pen-open-ipad`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `17`
- title: A change that arrives while a pen is open waits for the pen
- where.label: Safari on the iPad, with the Mac making the other change
- source: Plan 17-14, walk mode `--pens`. Walked in WebKit. Known open item: the walk's Cancel step reads "Updated from another device." only at the next run (the held change did not show at once), so the Cancel step below may take a nudge. Not asserted as wanted.

detail:

```text
Set-up: both devices Up to date. On the iPad open a recipe version that has no batch. A device checks for changes when you open Sprinkles, come back to its tab, go back online, save, or press Send now; it does not check on a timer.
1. On the iPad tap Next version, and type a few words into Why.
2. On the Mac open the same version and click Next version. Change the Sucrose grams by 1, give it a version name, and click Save over this version.
Expect: the Mac's bar reaches Up to date.
3. On the iPad, go to the Home Screen, then open Safari again.
Expect: the iPad's page says "Changed on another device. What you typed is kept; the change shows once you save or cancel." The words you typed stay, and the pen's own grams do not change.
4. On the iPad tap Cancel.
Expect: the page shows the Mac's grams and says Updated from another device. If it does not within a few seconds, go to the Home Screen and back, and say so in your reply.
5. On the iPad tap Next version again and type a few words into Why.
6. On the Mac save over the same version again with a different Sucrose.
7. On the iPad, go to the Home Screen, then open Safari again.
Expect: the page says "Changed on another device..." and your words stay.
8. On the iPad change the Sucrose grams, give it a version name, and tap Save over this version.
Expect: the iPad's page says "Changed on two devices. The last change was kept; the other is saved as a copy." Its bar says 1 thing to look at.
Pass: both devices show the Sucrose grams the iPad saved, and This device lists one entry for that version saying "Changed on two devices. The last change was kept; the other is saved as a copy."
```

## 10. check-sync-two-tabs-ipad

- id: `check-sync-two-tabs-ipad`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `17`
- title: Two Safari tabs on the iPad stay in step
- where.label: Two Safari tabs of Sprinkles on the iPad
- source: Plan 17-14, walk mode `--two-tabs` (the Mac's Save over is device B's, which tab 1 pulls, as the walk does; steps corrected 2026-12-20 after Mark found step 4 could not be done from tab 1); review K76. Walked in WebKit with two pages of one device. Known open items on the walk: a Save in one tab does not show in the other tab's list or bar until that tab's next run (the other tab's lists refresh on its own events), and the other tab keeps an old Offline or Sign in again until its next run. Neither is asserted as wanted.

detail:

```text
Set-up: two Safari tabs of Sprinkles on the iPad and Sprinkles on the Mac, all on the same version's page, all bars Up to date. Pick the latest version of a recipe, with no batch: only such a version offers Save over this version. A device checks for changes when you open Sprinkles, come back to its tab, go back online, save, or press Send now; it does not check on a timer.
1. In tab 1 tap Rename, change the name, and tap Save.
Expect: tab 1's bar says 1 change waiting, then Up to date.
2. Switch to tab 2.
Expect: the bar says Up to date. Say in your reply whether the name has changed yet.
3. In tab 2 tap Next version and type a few words into Why.
4. On the Mac open the same version and click Next version. Change the Sucrose grams by 1, give it a version name, and click Save over this version.
Expect: the Mac's bar reaches Up to date.
5. On the iPad switch to tab 1.
Expect: tab 1's bar says 1 change not shown.
6. Switch to tab 2.
Expect: the page says "Changed on another device. What you typed is kept; the change shows once you save or cancel." The words you typed stay, and the bar says 1 change not shown.
7. In tab 2 tap Cancel.
Expect: the page shows the Mac's Sucrose grams and says Updated from another device. The bar reads Up to date.
Pass: the words in the pen were kept until Cancel, the Mac's grams show in both tabs after it, and This device has nothing under To look at.
```

## 11. check-sync-sign-in-again

- id: `check-sync-sign-in-again`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `17`
- title: A run-out sign-in reads Sign in again, not Offline
- where.label: Safari on the iPad or the Mac, signed in at https://sprinkl.es/
- source: Plan 17-14, walk mode `--signin`; research A11 (the sign-in page brings the maker back to the address it was given: not observed for a run-out sign-in on the iPad). Walked in WebKit with the sign-in taken away.

detail:

```text
Set-up: Sprinkles open and Up to date. You need your sign-in to run out: wait until Cloudflare asks you to sign in again, or sign out at the Cloudflare login in another tab.
1. Make a change: rename a recipe and tap Save.
Expect: the bar says Sign in again · 1 waiting, not Offline.
2. Tap This device in the bar.
Expect: the lead says Sign in again, with "Your sign-in ran out. Your changes are safe on this device and send once you sign in." and a button that reads Sign in again.
3. Tap Sign in again and sign in with your sign-in address.
Expect: the page comes back at This device, not the home page.
Pass: the bar then says Up to date, and the change reached your other device.
```

## 12. check-sync-offline-ipad

- id: `check-sync-offline-ipad`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `17`
- title: Changes made offline wait, then send when the connection returns
- where.label: Safari on the iPad
- source: Plan 17-14, walk mode `--offline`. Walked in WebKit. The walk's one reading that fails: after Offline, Sending and Up to date for three changes, the polite line does not say "Up to date." (plan 17-10 flagged it); the check below reads the bar only.

detail:

```text
Set-up: Sprinkles open on the iPad, Up to date.
1. Turn on Airplane Mode.
Expect: the bar changes to Offline.
2. Rename three recipes, tapping Save each time.
Expect: the bar says Offline · 3 waiting.
3. Tap This device in the bar.
Expect: the lead says Offline, and the button reads Send now.
4. Turn Airplane Mode off.
Expect: the bar says Sending for a moment, then Up to date.
Pass: your other device shows the three new names.
```

## 13. check-sync-under-724-ipad

- id: `check-sync-under-724-ipad`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `17`
- title: The status item and the Tab walk in Split View under 724
- where.label: Safari on the iPad in Split View, under 724 wide, with the Magic Keyboard
- source: Plan 17-14, walk mode `--narrow` (header readings at 678, 600 and 393); the iPadOS 27 Tab rules (a Tab from an input leaves the page, so tap a link first). Full Keyboard Access stays off. The Update sentence shows only on a device that is behind, which the walk reaches (checked in WebKit at 600 wide) with the dev entry's data version 2; the deployed site does not reach it, so step 5 is skipped when the page does not say Update needed.

detail:

```text
Set-up: Split View so Sprinkles is narrower than 724. Full Keyboard Access off.
1. Look at the header.
Expect: the status item is the first control in the header's tools, with its first phrase shown (Up to date), and the header is one row.
2. Tap the word Sprinkles at the top left, then press Tab once on the Magic Keyboard.
Expect: the focus ring is on the status item.
3. Keep pressing Tab.
Expect: first the page's own controls, then the tab row at the foot, in that order.
4. Tap the status item.
Expect: This device opens, with no Export in the bar.
5. If the page says Update needed, read the sentence under it.
Expect: "This device has an older Sprinkles. Update shows here when it is ready. You can still read." and, once a build waits, an Update button on the page.
Pass: the order was Sprinkles, the item, the page, the tab row.
```

## 14. check-sync-print

- id: `check-sync-print`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `17`
- title: Printing from the iPad shows no status item
- where.label: Safari on the iPad, a version's print page
- source: Plan 17-14, walk mode `--print`. Walked in WebKit under the print medium on the print route (the shell's chrome goes under print there only).

detail:

```text
1. Open a recipe version and tap Print sheet.
Expect: the print page, with a Print button.
2. Tap Print.
Expect: the print preview shows the Sheet pages.
3. Look at the top of each page in the preview.
Expect: no This device item and no bar.
Pass: the pages show the Sheet only.
```

## 15. check-sync-pen-lets-rename-and-batch-in

- id: `check-sync-pen-lets-rename-and-batch-in`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `17`
- title: A rename and a new batch from the Mac arrive while a pen is open on the iPad
- where.label: Safari on the iPad, with the Mac making the other change
- source: Quick 261218-ppi (Mark's answer `narrow-and-say` on `decide-sync-change-held-behind-kept-draft`, 2026-12-18), the two human checks of `261218-ppi-VERIFICATION.md`. Walked in Playwright WebKit on 2026-12-20 with two contexts as two devices (a scratch walk, `WALK PASS 12 checks`, main at 6ff95bbe, the app unchanged since the deployed ea17f678); not walked in Chrome. No seeded recipe offers Edit (each first version has a batch or a later version), so the walk wrote a one-version recipe into the local D1 first; the set-up below says so. The walk corrected the steps: Version name is the field Edit offers to change, the refusal's words are quoted, and the page keeps the old name while the pen is open.

detail:

```text
Set-up: both devices Up to date. You need a recipe with one version, no batch and no later version: only such a page offers Edit, beside Next version. If you have none, make one on the Mac with New recipe. A device checks for changes when you open Sprinkles, come back to its tab, go back online, save, or press Send now; it does not check on a timer.
1. On the iPad open that recipe's version and tap Next version. Type a few words into Why.
2. On the Mac open the same recipe, click Rename, change the name, and click Save.
Expect: the Mac's bar reaches Up to date.
3. On the iPad, go to the Home Screen, then open Safari again.
Expect: the words you typed stay, the page does not say "Changed on another device...", and the bar reads Up to date. The name on the page may still be the old one.
4. On the iPad tap Cancel.
Expect: the page shows the new name and says Updated from another device.
5. On the iPad tap Edit, beside Next version, and add a word to Version name.
6. On the Mac, on the same version, click Record batch, fill in the date and a line under At the machine, and click Save batch.
Expect: the Mac's bar reaches Up to date.
7. On the iPad, go to the Home Screen, then open Safari again, and tap Save.
Expect: Save is refused with "This version has a batch now and can no longer be edited."
8. On the iPad tap Cancel.
Expect: the version page shows the Mac's batch, and the version name is as it was.
Pass: the rename and the batch arrive without waiting for the pen, and the Edit says why it cannot be saved.
```

## 16. check-sync-held-change-says-so

- id: `check-sync-held-change-says-so`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `17`
- title: The iPad says when a change from the Mac waits behind a draft
- where.label: Safari on the iPad, with the Mac making the other change
- source: Quick 261218-t4l, sketch 021 decisions 18 to 22 and the board `change-held-behind-draft.html`. Walked in WebKit: the kept-draft round of `17-sync-walk.mjs --pens` (ending WALK PASS 29 checks in WebKit and in Chrome) leaves a draft on Home, checks the bar, This device with its Send now press, and Go to draft, then Cancel; two Playwright devices stood in for the Mac and the iPad. The iPad's own taps and what Safari shows are not walked.

detail:

```text
Set-up: after the deploy, both devices Up to date. Pick a recipe version with no batch.
1. On the iPad open that version, tap Next version and type a few words into Why.
2. On the iPad tap Sprinkles, the name at the top left, to go Home.
3. On the Mac open the same version and tap Next version.
4. On the Mac change the Sucrose grams by 1 and give it a version name.
5. On the Mac tap Save over this version.
Expect: the Mac's bar reaches Up to date.
6. On the iPad, switch away from the Sprinkles tab and back.
Expect: the iPad's bar reads "1 change not shown" with a ring.
7. On the iPad tap "1 change not shown" in the bar.
Expect: This device reads "1 change not shown" over "Nothing is lost. It shows once you save or cancel your draft." Under "Not shown yet" one row names the version, says "Changed on another device." and has the link Go to draft.
8. On the iPad tap Go to draft.
Expect: the version's page opens with your words back in the pen, and the bar still reads "1 change not shown".
9. On the iPad tap Cancel.
Expect: the page shows the Mac's grams and says Updated from another device. The bar reads Up to date.
Pass: the bar and This device say the change waits behind your draft until you save or cancel it, and the link leads to the draft.
```

## Open at UAT

- Couldn't check has no iPad row. A device that cannot check, with nothing waiting, reads Couldn't check only when the central store answers badly, which the iPad cannot be made to do; the walk makes it by answering GET /api/changes with status 503 (`--couldnt-check`, both engines) and Mark answered the words on 2026-12-16. It stands in the walk alone.
- The three open items on Mark's List, which the walk does not assert as wanted: `bug-p17-second-tab-keeps-old-offline-or-signin`, `bug-p17-this-device-block-lags-bar-offline`, `bug-p17-stale-rename-over-own-unsent-save`.
