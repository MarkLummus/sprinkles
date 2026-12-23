# Phase 17 UI review

Sid ran the Impeccable audit, the project's override of the generic 6-pillar audit, a second time on 2026-12-23, limited to what changed since the review of 2026-12-19. It is advisory and does not block verify. Source of truth: `.impeccable/critique/2026-12-23T05-06-20Z__app-src-ui-thisdevicepage-jsx.md`. The earlier review is kept whole at the foot.

## Verdict

**Ships. 18/20, Excellent** (Accessibility 3, Performance 4, Theming 4, Responsive 4, Implementation integrity 3); it was 17. No P0 and no P1. One P2, two P3s.

This device now says one thing at a time, in the board's words. The bar at 724 with Update offered is measured for the first time and equals the approved board. The P2 is on the recipe page: a change that arrives sends the maker back to the top. **Nothing here is device-verified.**

- **Build:** two scratch builds of main at f7d01499 (`app/src` last changed by c14c7021): one with `SPRINKLES_CENTRAL=on`, one plain for the policy page. `app/dist` and port 4173 were not touched.
- **Served** through the phase walk's own dev entry (local Worker and D1, free 127.0.0.1 ports), with two devices of one maker.
- **Engines and widths:** Playwright WebKit, then Chrome; 1366, fifteen widths from 1366 to 723 for the bar with Update, and 393 for This device.
- **Scope:** `git diff ea17f678..HEAD -- app/src` only.

## The findings of 2026-12-19

| # | Finding of 2026-12-19 | Now | Commit and reading |
|---|---|---|---|
| 1 | [P2] The Result line outlives the state it answered | **Resolved** | `7727fee6`. Offline, pressed, then online: "Up to date" over "Nothing to send." alone, with no stale line in any redraw between; an answered press, then a failing check: "Couldn't check for changes" with no Result line |
| 2 | [P2] After every press the answer shows twice | **Resolved** | `6125cc12` (the unseen line is `b1c5fae3`). No card after "Nothing to send.", "No connection.", "Sent 1 change." or a Check now that goes through; the hidden polite line holds the same words once |
| 3 | [P3] "Nothing to send." three times on a device that has not sent | **Resolved** | `b1c5fae3`. One line under the Lead: "Nothing to send. Checked HH:MM." |
| 4 | [P3] A set-aside version named by its label alone | **Resolved** | `4ff81c29`. "Coconut, less sugar", as R4_Page draws it since 2026-12-21 |
| 5 | [P3] The browser title | **Stands** | finding 3 below |
| on record | Focus falls to the body when a change lands (`bug-sync-update-from-other-device-drops-focus`) | **Resolved** | `9af4470e`, `05aa8859`. Focus stays on Next version; when Record batch is gone, the version heading takes it with the 2px ink ring, and Tab goes on to the first link after it |

## Measured against the decisions

WebKit first, Chrome in brackets.

| Measure | Decision | Built |
|---|---|---|
| Boards | sketch 021, all seven stages of `17-sync-conform.mjs` | CONFORM PASS 167 (167), with R4_Page and R4_Notices as redrawn 2026-12-21, and the frames with Update needed and Update offered |
| **`hw724`: 724, Update offered, "3 changes not shown"** | R4_Held, approved with 12.9 (19.1) clear | the item at x 218.9, 203.7 wide (225.1, 200.1); Update 442.5, 113.3 (445.2, 112.2); Tools 575.8 to 676 (577.3 to 676). **Clear of the wordmark 12.9 (19.1).** Every box equals the board's in the same engine; one row, 57 tall, no sideways scroll, all three take a tap |
| The same bar, wider | 20 clear from 732 (725) | 19.9 at 731, 20.9 at 732 (20.1 at 725); 48.9 at 760, 188.9 at 900, 271.9 at 983, 312.9 at 1024, 387.9 at 1099 (55.1, 195.1, 278.1, 319.1, 394.1); Tools' gutter 48 throughout |
| The same at 724, on This device | not drawn | 7.4 (11) clear: the item is current, so its words are bold and it is 209.1 (208.1) wide. No overlap |
| Result line, 1366 | R4_Page | under Last sent: block 640 x 124.3, line 14/400, 6 below. Never sent: block 640 x 99.8, line 4 below the Lead |
| Result line, 393 | sketch 018 decision 47 | block 353 wide, the line under the words, Send now 44 tall under it; "No connection. Changes stay on this device." in two lines; no sideways scroll |
| Focus after a press | R4_Page | the Lead, 2px ink ring, offset 2, corner 4 |
| Set-aside names, 1366, 724, 393 | decision 23 | "Coconut, less sugar"; "Olive Oil Ice Cream, circulator, less oil, and the salt back in" one line at 1366, two at 393 |
| Update beside Rename and New recipe | the approved card | "Save or cancel your changes to Pineapple before updating." 467.8 x 50 (465.2); "Start or cancel the new recipe before updating." 382.8 x 50 (378.1); 20 above the foot, one card, at 1366 and 724. The typed words stay; the card covers no control of either form |
| "Updated from another device." | notices.html | 259 x 50 (256), 20 above the foot, 1366 and 724 |
| A saved batch's two totals, 1034.5 g and 1034.1 g | clear gap | 10 (14.78) at 1366, 1024, 984, 900 and 724; at 723 and 393 they stand on two lines |
| Home Screen advice | sketch 020, 2026-12-22 | policy conform PASS 842 readings (both engines); one step, no Export or Import; the iPad's words at 1366 to 507 and the iPhone's at 393, no sideways scroll |

## Findings, most severe first

### [P2] 1. A change that arrives sends the recipe page back to the top

- **Category:** Implementation Integrity (reading place). **Location:** `app/src/router.jsx` (the page's key holds the re-read count, so the page is mounted afresh); `app/src/ui/RecipePage.jsx` gives focus back, and nothing gives the place on the page back.
- **Evidence:** Olive Oil Ice Cream at 1366, no focus, read at the second step (scrollY 1500 of 2885; Chrome 2882). Another device renames the recipe and this page returns to the front: scrollY is **0** within 50 ms (45), "Updated from another device." shows, and a Balance fold that was closed is open again. A Save in **another tab of the same device** does the same with **no sentence**. A change to another recipe leaves the page at 1500. Focus on a control near the top while reading lower down also ends at 0 (from 1123; 1046). Both engines.
- **Decision:** the plan accepted this as DS31 ("the fold and scroll state of the page resets on that re-read"), rated LOW, and its check says RecipePage's local state was not inspected (17-REVIEWS line 4150). No record was found that Mark was asked: no open row and no closed Phase 17 bug row names it, and no board draws it. His answers of 2026-12-20 and 2026-12-21 give keyboard focus back; a maker who reads by touch has no focus to give back. `notices.html` draws the page showing the change, not the page moving.
- **Who sees it:** a maker reading the method on the iPad who returns to Sprinkles after a change on the Mac. Nothing is lost; the way back is to scroll.
- **Not new since the last review:** the key was already there on 2026-12-19, and that review missed it. New since then: 261220-pyf makes a Save in another tab do it too, in silence.
- **Fix:** a bug row for Mark (cause clear, fix recommended), then **`/gsd-quick`**: a page read again keeps its place and its folds. Test: scroll, another device's change, same place.

### [P3] 2. A late edit of a set-aside version has no name, though the device knows it

- **Category:** Implementation Integrity (words). **Location:** `app/src/store/repository.js` `lookAtEntries` (a kept copy's facts are read from the versions on this device, never from the copy's own body, as `setAsideFacts` does for a set-aside record).
- **Evidence:** a version of Coconut set aside here, and a late edit of it: the row opens with an empty name line (0 tall) over "Edit arrived late. This version has a next version, so it stays as it was. The edit is saved as a copy." and Clear, with no link. Two rows below, the same version reads "Coconut, less sugar". The copy written for this check carried the recipe id and the label. At 1366, 724 and 393; the copy with its body in WebKit, an empty copy in both engines. The rows were written into the device's store by hand, not made by two devices.
- **Decision:** R4_Page names every entry; `decide-sync-set-aside-version-name` (recipe and label).
- **Beside:** 17-REVIEW IN-05 covers the case where neither the recipe nor the label is known, which needs a word from Mark. This one needs no new word. 261222-wb8 told the empty first line in its "For Mark"; no row holds it.
- **Fix:** **`/gsd-quick-batch`** with finding 3: a late entry with no version here takes its recipe and label from the kept copy. Rare in use.

### [P3] 3. The browser title is still "Sprinkles" on This device (carried, finding 5 of 2026-12-19, first seen in Phase 16)

- **Category:** Accessibility (WCAG 2.4.2).
- **Evidence:** `document.title` is "Sprinkles" on This device in every state read here, and on the policy page, both engines. Only the recipe, creation, print and not-found pages set one.
- **Fix:** with finding 2: "This device · Sprinkles".

## For Mark

- Bug, cause clear: finding 1. The plan accepted it as DS31; no record was found that he was asked.
- No decision is needed for findings 2 and 3.

## On record, not filed

- **Never-sent, pressed:** the State block keeps an empty paragraph where its line was. The block is 1.1 taller than before the press and nothing shows. No fix asked.
- **The two Update sentences** are Claude's words and stand on no board. Mark meets them in `check-update-waits-for-rename-ipad`.
- **The page's date** "Changed 3 Dec 2026" is `decide-policy-page-date`.
- **Known and not looked for again:** `bug-send-now-answer-not-spoken-ipad`, `bug-bar-offline-late-ipad`, `bug-p17-this-device-block-lags-bar-offline`.

## Not verified

- Nothing on the iPad, the iPhone, the Mac's Safari or sprinkl.es. Every reading is Playwright WebKit and Chrome on the Mac with a coarse pointer.
- No screen reader. "Said" is the hidden line's text.
- Two of the three held changes in `hw724` were written into the device's store, as the conform check writes them; the first was made by a second device.
- The Sign in again press and its return; Sending in WebKit under a service worker; the Rename copy across two tabs (261220-pyf); print; text scaling; forced colours.
- Unchanged surfaces were read only through the board check.
- `impeccable detect` was not run (blind to JSX). The full test suite was not run.

---

## Earlier review, 2026-12-19 (87e4b638)

Kept as written. Its findings are answered in the table above.

Sid ran the Impeccable audit of the changed surface, the project's override of the generic 6-pillar audit. It is advisory and does not block verify. Source of truth: `.impeccable/critique/2026-12-19T15-33-49Z__app-src-ui-thisdevicepage-jsx.md`.

### Verdict

**Ships. 17/20, Good** (Accessibility 3, Performance 4, Theming 4, Responsive 4, Implementation integrity 2). No P0 and no P1. Two P2s, both on This device after Send now: one is a bug with a clear cause, the other needs a decision from Mark. Three P3s, one carried from Phase 16.

The bar is built as one system across thirteen widths and nine states: the approved words, the item's widths as the boards measure them, needs attention as ink outline and shape, never colour, and under 724 in the header as Mark picked. The notices are the board's card, words and place. Both Phase 16 P2s are answered. What departs is the Result line after a press. **Nothing here is device-verified**, and the deployed sprinkl.es was not read.

Method:
- **Build:** a scratch build of main at 2c9d1c12 with `SPRINKLES_CENTRAL=on` (app/dist untouched), served through the phase walk's own dev entry (`17-sync-walk.mjs` `startEntry`: the real Worker and `/api` under `wrangler dev`, a local D1, a free 127.0.0.1 port, nothing sent to Cloudflare). Two devices of one maker, joined by `joinDevice`; every state made with the walk's helpers (the sync lock, a held request, aborted requests with the offline event, a 503 on the pull, both devices offline on one batch, a refused record written to the local D1, a pen with typed words, a pen left on Home, the entry restarted signed out).
- **Engines and widths:** Playwright WebKit (service workers blocked, as the walk does) and system Chrome, `hasTouch`, at 1366, 1100, 1099, 1024, 984, 983, 900, 760, 724, 723, 600, 393 and 375.
- **Measures:** real DOM only: boxes, computed type and colour, contrast, hit areas by `elementFromPoint`, Tab walks, the polite region's record, the page notice, focus, pictures read by eye.
- **Not a repeat of board conformance** (conform17 336 checks, rows17 16 rows, passing): the judgement of the built surface against the design text, sketch 021's decisions 1 to 22 and 17-CONTEXT.
- **Not run:** `impeccable detect` (blind to JSX). No Vite server started; the preview on 4173 (PID 14958) untouched.

### Measured against the decisions

WebKit first, Chrome in brackets.

| Measure | Decision | Built |
|---|---|---|
| Item, Up to date, 1366 | 021 place A | 133.8 x 44 (132.4) at x 796.7 (801.6), 14/400, 18.42:1, named "This device, Up to date" |
| Search, Import, Export | "never move from 1100 up" | 950.5, 1081.4, 1209.8 (954, 1083.8, 1210.8) at 1366 in every state |
| Item widths | five-states, couldnt-check, R4_Held | 1 change waiting 173.5; Offline · 1 waiting 176.8; Couldn't send · 1 waiting 223.8 (221.9); Sign in again · 1 waiting 216 (214.6); 1 thing to look at 172.8 (171.3); 1 change not shown 194.2 (193.1); Couldn't check 167.9 current |
| Needs attention | D-08, no colour | 1px ink outline and the exclamation mark; waiting and offline have none |
| From 983 down | 021 decision 7 | first phrase only (176.8 at 984, 109 at 983); the name keeps "· 1 waiting" |
| 1099 to 724 | option C | Tools 100.2 x 44 (98.7), gutter 48; tightest room to the wordmark at 724, 155.6 (158.3) |
| Under 724 | 021 decision 11 | item at the header's right end, 20 from the edge, header 68 in every state; 44.8 (45.9) clear at 393 for "1 change not shown" |
| Sideways scroll | every width | none, at all 13 widths, every state |
| Tab order | 021 decision 3 | Places, Sprinkles, the item, Search, Import, Export (1366); Places, Sprinkles, the item, Tools (1024) |
| This device | decision 44, R4_Page | title 34/800 focused on arrival; block 640 x 98.7, 20 under; Lead 28/700; line 15/400 |
| Button by state | R4_Page, decision 16 | outline Send now 107.9 x 44 (108.1) for Up to date, Offline, look at, not shown; filled for waiting and Couldn't send; Check now filled 116.1 (116.9); Sign in again filled 127.9 |
| After a press | R4_Page | Lead takes focus; Result line 14/400 under the line; **plus the page notice with the same words** |
| Said aloud | five-states, R4_Held | one line per change, never Sending; "Up to date." only after Offline, attention or a visible Sending; "1 change not shown." once, nothing more when it ends |
| Narrow block and list | 018 decision 47 | 353 wide at 393, button under the words; list rows 353 and 335 wide at 393 and 375; no scroll |
| To look at | R4_Page | title 18/600, 32 under the block; rows 640 x 70 or 92.5; Open batch and Go to draft 44-tall hit areas; Clear 44 x 44; focus after Clear by the library rule |
| Notices | notices.html | pen sentence 634.8 x 74 (578.2 x 74), focus stays in Why, no pen control covered; "Changed on two devices." 626.6 x 50; "Updated from another device." 259 x 50 |

### Findings, most severe first

#### [P2] 1. The Result line outlives the state it answered

- **Violated decision:** R4_Page: the Result line answers the press; the State block says what is true now.
- **Evidence:** offline, Send now: "Offline" over "No connection. Changes stay on this device.", as drawn. When the connection returns the block reads "Up to date", "Nothing to send.", **"No connection. Changes stay on this device."**; when a pull then fails it reads "Couldn't check for changes" over its line and the same Result line. Both engines. Leaving the page clears it. Not one of the listed rows.
- **Fix:** a bug row for Mark (cause clear, fix recommended), then **`/gsd-quick`**: the Result line stands only while the block's state is the one the press ended in, and leaves the markup when the state changes; a ThisDevicePage test for Offline press, back online, no Result line.

#### [P2] 2. After every press the page shows its answer twice

- **Violated decision:** R4_Page "After the press" draws the Result line only; its Notes say "the announcer says it". Plan 17-11 (K59) read "announcer" as the page notice, which `notices.html` also calls the polite status region, so the board allows both readings.
- **Evidence:** after "Sent 1 change.", "Nothing to send. Checked 10:26." and "No connection. Changes stay on this device." the same words stand in the block and in the inverse card at the window's foot for 5 seconds (148.7, 279.1, 363.8 wide; 149.9, 278.3, 361.5), while the Lead takes focus and the bar's region says its own line. Both engines.
- **Fix:** Mark decides: (a) a polite line that is not seen says it, and no card shows (recommended, the board as drawn); (b) the card stays and Sid draws it on R4_Page. Then **`/gsd-quick`**, with conform17 holding the cell.

#### [P3] 3. A device that has not sent yet says "Nothing to send." three times

- **Violated decision:** R4_Page draws the pressed case only under "Last sent 13:40."; decision 9's "Nothing to send." was drawn for Phase 16's page with no button. Together they are not drawn.
- **Evidence:** never-sent device, Send now with nothing waiting: line "Nothing to send.", Result line "Nothing to send. Checked 10:26.", and the notice card again. After a first send the line is "Last sent HH:MM." and the repeat goes.
- **Fix:** Mark decides the words (for example the Result line "Checked 10:26." under "Nothing to send."); Sid draws the cell; **`/gsd-quick-batch`** with findings 4 and 5. Finding 2's answer removes the card's copy.

#### [P3] 4. A set-aside version is named by its label alone

- **Violated decision:** R4_Page names the set-aside entry "Coconut, version 3".
- **Evidence:** a refused version of Pineapple, a recipe this device holds, is listed as "audit aside" (its label) over "Came from another device but could not be added here. Everything else came." With a real label ("v3") the row does not say which recipe. Both engines. The ordinal cannot be counted for a version that is not on the device (K13), but the recipe's name is known.
- **Fix:** Mark decides the name (for example "Pineapple, v3"); Sid draws it; **`/gsd-quick-batch`** changes `recordName` in `syncState.js` and its test.

#### [P3] 5. The browser title is still "Sprinkles" on This device (carried from Phase 16)

- **Violated decision:** WCAG 2.4.2; the recipe page sets "Pineapple · Sprinkles".
- **Evidence:** `document.title` "Sprinkles" in all nine states, both engines.
- **Fix:** **`/gsd-quick-batch`** with findings 3 and 4: "This device · Sprinkles".

### For Mark

- Bug, cause clear: finding 1.
- Decide: finding 2 (who says the press's answer; recommended (a), no card).
- Decide: finding 3 (the never-sent pressed words) and finding 4 (the set-aside version's name); each then a Sid cell on R4_Page.

### On record, not filed

- **Known row seen:** focus falls to the body when a pulled change lands on the page (the clash on the batch page, and Cancel showing a held change), both engines: `bug-sync-update-from-other-device-drops-focus`. No other listed row was reproduced or looked for.
- A full page load says the standing line again ("Offline." and "Couldn't check." twice around a reload by address); moving inside the app does not. The held line was not reloaded here.
- Counts in the item are proportional figures, as the boards draw them; the Counted-in-Grotesk Rule asks for tabular. For the next library pass.
- Send now narrows to Sending (107.9 to 97.3), as drawn.
- Phase 16 P3s on Tools' outside tap and the board cell `why1`: not re-measured.

### Not verified

- Nothing on the iPad, the iPhone, the Mac's Safari or sprinkl.es.
- Not rendered: Update needed with Update offered, so `hw724` (724 with Update and "3 changes not shown") is still unmeasured; Sending in WebKit under a service worker; the Sign in again press and return; a second tab.
- No screen reader. "Said" is the region's and the notice's text, and where focus went.
- Text scaling, reduced motion, forced colours, fine-pointer hover. Print is the gate's walk.
