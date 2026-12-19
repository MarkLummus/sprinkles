# Phase 17 UI review

Sid ran the Impeccable audit of the changed surface, the project's override of the generic 6-pillar audit. It is advisory and does not block verify. Source of truth: `.impeccable/critique/2026-12-19T15-33-49Z__app-src-ui-thisdevicepage-jsx.md`.

## Verdict

**Ships. 17/20, Good** (Accessibility 3, Performance 4, Theming 4, Responsive 4, Implementation integrity 2). No P0 and no P1. Two P2s, both on This device after Send now: one is a bug with a clear cause, the other needs a decision from Mark. Three P3s, one carried from Phase 16.

The bar is built as one system across thirteen widths and nine states: the approved words, the item's widths as the boards measure them, needs attention as ink outline and shape, never colour, and under 724 in the header as Mark picked. The notices are the board's card, words and place. Both Phase 16 P2s are answered. What departs is the Result line after a press. **Nothing here is device-verified**, and the deployed sprinkl.es was not read.

Method:
- **Build:** a scratch build of main at 2c9d1c12 with `SPRINKLES_CENTRAL=on` (app/dist untouched), served through the phase walk's own dev entry (`17-sync-walk.mjs` `startEntry`: the real Worker and `/api` under `wrangler dev`, a local D1, a free 127.0.0.1 port, nothing sent to Cloudflare). Two devices of one maker, joined by `joinDevice`; every state made with the walk's helpers (the sync lock, a held request, aborted requests with the offline event, a 503 on the pull, both devices offline on one batch, a refused record written to the local D1, a pen with typed words, a pen left on Home, the entry restarted signed out).
- **Engines and widths:** Playwright WebKit (service workers blocked, as the walk does) and system Chrome, `hasTouch`, at 1366, 1100, 1099, 1024, 984, 983, 900, 760, 724, 723, 600, 393 and 375.
- **Measures:** real DOM only: boxes, computed type and colour, contrast, hit areas by `elementFromPoint`, Tab walks, the polite region's record, the page notice, focus, pictures read by eye.
- **Not a repeat of board conformance** (conform17 336 checks, rows17 16 rows, passing): the judgement of the built surface against the design text, sketch 021's decisions 1 to 22 and 17-CONTEXT.
- **Not run:** `impeccable detect` (blind to JSX). No Vite server started; the preview on 4173 (PID 14958) untouched.

## Measured against the decisions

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

## Findings, most severe first

### [P2] 1. The Result line outlives the state it answered

- **Violated decision:** R4_Page: the Result line answers the press; the State block says what is true now.
- **Evidence:** offline, Send now: "Offline" over "No connection. Changes stay on this device.", as drawn. When the connection returns the block reads "Up to date", "Nothing to send.", **"No connection. Changes stay on this device."**; when a pull then fails it reads "Couldn't check for changes" over its line and the same Result line. Both engines. Leaving the page clears it. Not one of the listed rows.
- **Fix:** a bug row for Mark (cause clear, fix recommended), then **`/gsd-quick`**: the Result line stands only while the block's state is the one the press ended in, and leaves the markup when the state changes; a ThisDevicePage test for Offline press, back online, no Result line.

### [P2] 2. After every press the page shows its answer twice

- **Violated decision:** R4_Page "After the press" draws the Result line only; its Notes say "the announcer says it". Plan 17-11 (K59) read "announcer" as the page notice, which `notices.html` also calls the polite status region, so the board allows both readings.
- **Evidence:** after "Sent 1 change.", "Nothing to send. Checked 10:26." and "No connection. Changes stay on this device." the same words stand in the block and in the inverse card at the window's foot for 5 seconds (148.7, 279.1, 363.8 wide; 149.9, 278.3, 361.5), while the Lead takes focus and the bar's region says its own line. Both engines.
- **Fix:** Mark decides: (a) a polite line that is not seen says it, and no card shows (recommended, the board as drawn); (b) the card stays and Sid draws it on R4_Page. Then **`/gsd-quick`**, with conform17 holding the cell.

### [P3] 3. A device that has not sent yet says "Nothing to send." three times

- **Violated decision:** R4_Page draws the pressed case only under "Last sent 13:40."; decision 9's "Nothing to send." was drawn for Phase 16's page with no button. Together they are not drawn.
- **Evidence:** never-sent device, Send now with nothing waiting: line "Nothing to send.", Result line "Nothing to send. Checked 10:26.", and the notice card again. After a first send the line is "Last sent HH:MM." and the repeat goes.
- **Fix:** Mark decides the words (for example the Result line "Checked 10:26." under "Nothing to send."); Sid draws the cell; **`/gsd-quick-batch`** with findings 4 and 5. Finding 2's answer removes the card's copy.

### [P3] 4. A set-aside version is named by its label alone

- **Violated decision:** R4_Page names the set-aside entry "Coconut, version 3".
- **Evidence:** a refused version of Pineapple, a recipe this device holds, is listed as "audit aside" (its label) over "Came from another device but could not be added here. Everything else came." With a real label ("v3") the row does not say which recipe. Both engines. The ordinal cannot be counted for a version that is not on the device (K13), but the recipe's name is known.
- **Fix:** Mark decides the name (for example "Pineapple, v3"); Sid draws it; **`/gsd-quick-batch`** changes `recordName` in `syncState.js` and its test.

### [P3] 5. The browser title is still "Sprinkles" on This device (carried from Phase 16)

- **Violated decision:** WCAG 2.4.2; the recipe page sets "Pineapple · Sprinkles".
- **Evidence:** `document.title` "Sprinkles" in all nine states, both engines.
- **Fix:** **`/gsd-quick-batch`** with findings 3 and 4: "This device · Sprinkles".

## For Mark

- Bug, cause clear: finding 1.
- Decide: finding 2 (who says the press's answer; recommended (a), no card).
- Decide: finding 3 (the never-sent pressed words) and finding 4 (the set-aside version's name); each then a Sid cell on R4_Page.

## On record, not filed

- **Known row seen:** focus falls to the body when a pulled change lands on the page (the clash on the batch page, and Cancel showing a held change), both engines: `bug-sync-update-from-other-device-drops-focus`. No other listed row was reproduced or looked for.
- A full page load says the standing line again ("Offline." and "Couldn't check." twice around a reload by address); moving inside the app does not. The held line was not reloaded here.
- Counts in the item are proportional figures, as the boards draw them; the Counted-in-Grotesk Rule asks for tabular. For the next library pass.
- Send now narrows to Sending (107.9 to 97.3), as drawn.
- Phase 16 P3s on Tools' outside tap and the board cell `why1`: not re-measured.

## Not verified

- Nothing on the iPad, the iPhone, the Mac's Safari or sprinkl.es.
- Not rendered: Update needed with Update offered, so `hw724` (724 with Update and "3 changes not shown") is still unmeasured; Sending in WebKit under a service worker; the Sign in again press and return; a second tab.
- No screen reader. "Said" is the region's and the notice's text, and where focus went.
- Text scaling, reduced motion, forced colours, fine-pointer hover. Print is the gate's walk.
