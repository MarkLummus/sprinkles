---
target: Phase 17's UI surface. The Bar status item and its sync words (Up to date, N changes waiting, Sending, Offline, Offline · N waiting, Sign in again, Couldn't send · N waiting, Couldn't check, N things to look at, N changes not shown), This device's State block with Send now, Check now and Sign in again and its Result line, To look at (entries, Open, Clear), Not shown yet with Go to draft, the page notices (Updated from another device; the pen sentence; Changed on two devices), the polite region, and the narrow To look at list. Measured at 1366, 1100, 1099, 1024, 984, 983, 900, 760, 724, 723, 600, 393 and 375, with a coarse pointer
p3_count: 3
url: 
pr: 
title: "Sprinkles"
total_score: 17
max_score: 20
na_heuristics: 
p0_count: 0
p1_count: 0
p2_count: 2
heuristics: [{"n":1,"dimension":"Accessibility","score":3},{"n":2,"dimension":"Performance","score":4},{"n":3,"dimension":"Theming","score":4},{"n":4,"dimension":"Responsive","score":4},{"n":5,"dimension":"Implementation Integrity","score":2}]
target_identity: "file:/Users/mark/Documents/projects/sprinkles/app/src/ui/ThisDevicePage.jsx"
target_fingerprint: "sha256:b7225a0304ca6895262fbd77ea9edc8edce2be16dfebaff4fd5b9fac724a586e"
target_path: /Users/mark/Documents/projects/sprinkles/app/src/ui/ThisDevicePage.jsx
timestamp: 2026-12-19T15-33-49Z
slug: app-src-ui-thisdevicepage-jsx
---
Method: Impeccable audit (5 dimensions, /20), run by Sid as the Phase 17 UI review (`.claude/skills/gsd-ui-review/`, the verify:post hook). Target: main at 2c9d1c12; the last commit to touch `app/src` is 1b328dee; the phase's diff is 185b1558..HEAD under `app/src` (57 files, the UI ones `Shell.jsx`, `ThisDevicePage.jsx`, `DeviceState.jsx`, `EditRoute.jsx`, `RecipePage.jsx`, `RecipeBand.jsx`, `FirstCopyPanel.jsx`, `useSyncNotice.js`, `openPens.js`, `shell.css` and three library stylesheets). The build is a scratch build made with `SPRINKLES_CENTRAL=on` into `/private/tmp/claude-501/s/552133796283/scratchpad/sid17/dist-central` (app/dist untouched). It was served through the phase walk's own dev entry (`17-sync-walk.mjs` `startEntry`: the real Worker and `/api` under `wrangler dev` with a local D1, on a free 127.0.0.1 port, nothing sent to Cloudflare), with two devices of one maker joined by `joinDevice`, and the states made by the walk's own helpers: the sync lock held (N changes waiting), a held request (Sending), aborted requests with the offline event (Offline), a 503 on the pull (Couldn't check, Couldn't send), both devices offline on one batch (a copy kept), a record this build refuses written to the local D1 (set aside), a pen with typed words when the other device saves over its version (the pen sentence, N changes not shown), a pen left on Home (Not shown yet), and the entry restarted with `DEV_SIGNED_OUT` (Sign in again). The audit's scripts are `audit17.mjs` and `audit17b.mjs` in the session scratchpad, not the repo. No Vite server was started; the `vite preview` on 4173 (PID 14958) was not touched.

Engines: Playwright WebKit (service workers blocked, as the walk does) and system Chrome (`channel: 'chrome'`), `hasTouch`, 1366 by 1024 unless a width is named. WebKit first, Chrome in brackets where it differs. This is not a repeat of the phase's board conformance (conform17 336 checks, rows17 16 rows, both passing); it is the judgement of the built surface against `.impeccable/design-full.md`, PRODUCT.md, the decision register, 17-CONTEXT D-01 to D-19 and sketch 021 (decisions 1 to 22, `this-device-page.html`, `five-states.html`, `notices.html`, `couldnt-check.html`, `sync-state-under-724.html`, `change-held-behind-draft.html`).

The target is `app/src/ui/ThisDevicePage.jsx`, because both P2s live there, so this snapshot self-closes when that file changes. It supersedes the Phase 16 snapshot (2026-12-14T02-37-42Z, the same file), which self-closed when this phase changed it. Its two P2s are answered by this phase (see Positive Findings); its P3 on the browser title is carried here, not answered.

Notes for Sid touched: `.planning/notes/2026-10-01-for-sid-section-rhythm.md` (not promoted), only in reading: the new Sections "To look at" and "Not shown yet" head their rows at 18/600 over row names at 15/600, 32 under the block, so a section heading does not read as one more row. Nothing beyond this audit was acted on.

## Audit Health Score

| # | Dimension | Score | Key Finding |
|---|-----------|-------|-------------|
| 1 | Accessibility | 3 | One polite line per change, focus to the Lead after a press, every control 44 tall or with a 44 hit area, the right Tab order; but the browser title is still "Sprinkles" on This device (P3, carried), and focus falls to the body when a pulled change lands on the page (known: bug-sync-update-from-other-device-drops-focus) |
| 2 | Performance | 4 | No layout shift: the item grows to the left and Search, Import and Export never move; no animation. The waiting recount in WebKit at 500 records is over the plan's 25 ms line (K77, todo-sync-dirty-marker, known) |
| 3 | Theming | 4 | The four new CSS rules read tokens only; no colour carries a state; the attention outline is ink |
| 4 | Responsive Design | 4 | No sideways scroll at any of the 13 widths in any state; under 724 the item stands at the header's right end, 68 tall, as decided; the narrow State block and list keep to the column |
| 5 | Implementation Integrity | 2 | The Result line outlives the state it answered (P2); the press's answer is shown twice, three times on a device that has not sent yet (P2, P3); a set-aside version is named by its label alone (P3) |
| **Total** | | **17/20** | **Good** |

## Implementation Integrity Verdict

**Pass, with two P2s, both on This device after Send now.** The bar is built as one system across thirteen widths and nine states: the approved words, the item's widths to the tenth of a pixel of the boards, needs attention as the ink outline and the shape, the order as decided, and under 724 in the header as Mark picked. The notices are the board's card in the board's place with the board's words. What departs is the Result line: it stays on the block after the state it answered has gone, and it is shown a second time, in the page notice, which the board does not draw.

## Executive Summary

- Audit Health Score: **17/20** (Good).
- Issues: P0 0, P1 0, P2 2, P3 3 (one carried from Phase 16).
- Top issues: (1) "Up to date" or "Couldn't check for changes" over "No connection. Changes stay on this device.", left from an earlier press; (2) after every press the Result line is also the page notice at the window's foot, so the page shows the same sentence twice; (3) on a device that has not sent since its copy, "Nothing to send." stands three times on one screen; (4) a set-aside version is listed as its bare label ("audit aside"), not "Pineapple, version …".
- Next steps: one bug for Mark to triage (finding 1, cause clear); three decisions for Mark (findings 2 to 4: the press's announcer, the never-sent words, the set-aside name), each then a Sid cell where words change and a `/gsd-quick`; the carried title P3 rides with them.
- Nothing here is device-verified. Sprinkl.es was deployed on 2026-12-19; this audit did not read it.

## Measured

| Measure (WebKit; Chrome in brackets) | Decision | Built |
|---|---|---|
| Item, Up to date, 1366 | 021 R4_Place A, five-states | 133.8 x 44 (132.4) at x 796.7 (801.6), 14/400, 18.42:1, mark 20 x 20 `aria-hidden`; name "This device, Up to date" |
| Search, Import, Export with the item | "never move from 1100 up" | 950.5, 1081.4, 1209.8 (954, 1083.8, 1210.8) in every state at 1366 |
| Item widths, 1366 | five-states, couldnt-check, R4_Held | Offline 111.5 current; Offline · 1 waiting 176.8; 1 change waiting 173.5; Couldn't send · 1 waiting 223.8 (221.9); Sign in again · 1 waiting 216 (214.6); 1 thing to look at 172.8 (171.3); 1 change not shown 194.2 (193.1) at x 736.3; Couldn't check 167.9 current (as the board's 167.9) |
| Needs attention | D-08, no colour for state | 1px solid ink outline, corner 10, the exclamation mark; waiting and offline have no outline |
| Second phrase from 983 down | 021 decision 7 | "Offline · 1 waiting" 176.8 at 984, 109 at 983; the name keeps "· 1 waiting" |
| Tools, 1099 to 724 | option C | 100.2 x 44 (98.7), right edge 48 from the window at 1099, 1024, 724 |
| Room, item to wordmark group, 724 | 20 wanted | 155.6 (158.3) for "1 change not shown", the tightest; 216 (218.9) for Up to date (no Update offered) |
| Header under 724 | 021 decision 11 | 68 tall in every state at 723, 600, 393; item's right edge 20 from the window; 44.8 (45.9) clear of the wordmark at 393 for "1 change not shown" |
| Sideways scroll | every width | `scrollWidth` = window at 1366, 1100, 1099, 1024, 984, 983, 900, 760, 724, 723, 600, 393, 375, every state |
| Tab order, bar | 021 decision 3 | 1366: Places, Sprinkles, "This device, Up to date", Search, Import, Export, page. 1024: Places, Sprinkles, the item, Tools, page. Both engines |
| This device, title and block | decision 44, R4_Page | title 34/800 at y 117, focused on arrival (2px ink ring, offset 2, corner 4); block 640 x 98.7, 20 under it; Lead 28/700; line 15/400, 18.42:1 |
| Button by state | R4_Page, couldnt-check | Up to date, Offline, N things to look at, N changes not shown: Send now outline 107.9 x 44 (108.1), 4.55:1. Waiting, Couldn't send: Send now filled. Couldn't check: Check now filled 116.1 (116.9). Sign in again: filled 127.9 (127.8). Sending: busy, outline-pressed, 97.3 (96.5), `aria-busy` |
| After a press | R4_Page "After the press" | Lead takes focus (ring 2px ink); Result line 14/400, 18.42:1, under the line; block 640 x 124.3; **and the page notice says the same words at the foot** (279.1 x 50, 20 above the foot, 5 s) |
| Polite region | five-states "Said aloud" | "1 change waiting.", then "Up to date." after a Sending the maker saw; "Offline · 1 waiting."; "Couldn't check."; "1 thing to look at."; "1 change not shown." once; nothing on Cancel of a hold (the page notice says "Updated from another device."). Same in both engines |
| Narrow State block, 723 to 393 | sketch 018 decision 47 | 640 wide at 723, 560 at 600, 353 at 393; button under the words at their left edge, 12 below |
| To look at, 1366 | R4_Page | section title 18/600, 32 under the block; rows 640 x 70 (one-line sentence) and 92.5 (two); name 15/600; sentence 15/400 at 7:1; Open batch 86.1 x 18.2 with a 44-tall hit area; Clear 43.6 x 18.2 with 44 x 44 |
| To look at, 393 and 375 | look-sync-narrow-entry-list | rows 353 and 335 wide, the clash sentence in 3 and 4 lines; Clear's words 4 past the row (Mark: not a bug); no sideways scroll |
| Clear | library rule, R4_Page | the last of two rows cleared: focus to the row above's Clear; the last entry cleared: focus to the Lead, region "Up to date." |
| Not shown yet | R4_Held | block "1 change not shown" over the one-held line in one line at 1366, two at 393; section 32 under; row 640 x 70; "Go to draft" 80.8 x 18.2 (80.1), 44 tall hit area; Tab: Send now, Go to draft, policy link; lands on the version's page with "Draft kept. Cancel discards it." and the words back in Why |
| The pen sentence | notices.html | 634.8 x 74 (578.2 x 74), 20 above the foot, 18.42:1; focus stays in Why; covers no control of the pen |
| Changed on two devices | notices.html | 626.6 x 50 (578.2 x 74), on the batch page B stood on |
| Updated from another device | notices.html | 259 x 50 (256 x 50) after Cancel shows the held change |

## Detailed Findings by Severity

### [P2] 1. The Result line outlives the state it answered
- **Location:** `app/src/ui/ThisDevicePage.jsx` (`result` is set when a press's run ends and cleared only by the next press).
- **Category:** Implementation Integrity.
- **Evidence:** offline, Send now: "Offline" over "No connection. Changes stay on this device." (as drawn). The connection returns and the bar reads "Up to date": the block reads "Up to date", "Nothing to send.", **"No connection. Changes stay on this device."**. A failing pull follows: the block reads "Couldn't check for changes" over its line and the same "No connection. Changes stay on this device." Both engines (`audit17b.mjs` online-again; `audit17.mjs` page-couldnt-check). Leaving the page and coming back clears it.
- **Decision it breaks:** R4_Page: the Result line "answers" the press ("After the press · the Lead has focus"); the State block is "the one place a page says what is true now" (the library's State block). A line that says there is no connection under a Lead that says Up to date tells two states at once.
- **Who sees it:** anyone who presses Send now and stays on the page while the state changes, which is what a maker waiting for the connection does.
- **Not a known row:** not bug-p17-this-device-block-lags-bar-offline (the block's Lead) or bug-sync-send-now-says-nothing-to-send (a press just after returning).
- **Fix:** a bug row for Mark (cause clear, fix recommended), then `/gsd-quick`: the Result line stands only while the block's state is the one the press ended in; any later change of state (or a run that ends) takes it out of the markup. A ThisDevicePage test for Offline press, online, Up to date with no Result line.
- **Suggested command:** /impeccable harden, via `/gsd-quick`.

### [P2] 2. After every press the page shows its answer twice
- **Location:** `app/src/ui/ThisDevicePage.jsx` (`announce(line)` into `PageNotice`, plan 17-11's K59).
- **Category:** Implementation Integrity.
- **Evidence:** after "Sent 1 change.", "Nothing to send. Checked 10:26." and "No connection. Changes stay on this device.", the Result line stands in the block and the page notice card shows the same words at the window's foot for 5 seconds: 148.7, 279.1 and 363.8 wide (149.9, 278.3, 361.5), 50 tall, 20 above the foot, the inverse ink card. The Lead also takes focus and the bar's region says its line ("Up to date."). Both engines.
- **Decision it meets and the one it misses:** R4_Page draws "After the press" with the Result line only, and its Notes say "The Result line answers; the announcer says it." The plan read "the announcer" as the page notice, which `notices.html` also calls "the existing polite status region", so the board is open to both readings. What is on screen is two copies of one sentence, which no board draws.
- **Fix:** Mark decides: (a) the Result line is said by a polite region that is not seen (the page's own hidden status line), and no card shows, recommended: the board as drawn; (b) the card stays, and Sid draws it on R4_Page's "After the press". Then `/gsd-quick`, and conform17 holds the cell.
- **Suggested command:** /impeccable clarify (a decide row), then `/gsd-quick`.

### [P3] 3. On a device that has not sent since its copy, "Nothing to send." stands three times
- **Location:** `app/src/domain/syncState.js` (`pageBlock`'s line when nothing has been sent; `resultLine`), with finding 2.
- **Category:** Implementation Integrity (words).
- **Evidence:** a joined device that has never sent, Send now with nothing waiting: Lead "Up to date", line "Nothing to send.", Result line "Nothing to send. Checked 10:26.", and the notice card "Nothing to send. Checked 10:26." Once the device has sent, the line reads "Last sent 10:26." and the repeat goes. Both engines.
- **Decision:** R4_Page draws the pressed case only with "Last sent 13:40." above it; decision 9's "Nothing to send." was drawn for Phase 16's page, which had no button. The case of both together is not drawn.
- **Fix:** Mark decides the words (for example the Result line "Checked 10:26." when the line already says "Nothing to send."); Sid draws the cell on R4_Page; `/gsd-quick` builds it. Finding 2's answer takes the third copy away by itself.
- **Suggested command:** /impeccable clarify.

### [P3] 4. A set-aside version is named by its label alone
- **Location:** `app/src/domain/syncState.js` `recordName` (a version with no ordinal is named by its label, K13).
- **Category:** Implementation Integrity (words).
- **Evidence:** a version this build refuses, of Pineapple, which this device holds: the entry reads "audit aside" (its label), then "Came from another device but could not be added here. Everything else came." Both engines, every width. With a real label ("v3", "less sugar") the row does not say which recipe it is.
- **Decision:** R4_Page draws the set-aside entry as "Coconut, version 3". The ordinal cannot be counted for a version that is not on this device, but the recipe's name is known.
- **Fix:** Mark decides the name when the recipe is on the device and the version is not (for example "Pineapple, v3", the recipe and the label); Sid draws it on R4_Page; `/gsd-quick` changes `recordName` and its test.
- **Suggested command:** /impeccable clarify.

### [P3] 5. The browser title is still "Sprinkles" on This device (carried from Phase 16, finding 4)
- **Location:** `app/src/ui/ThisDevicePage.jsx`.
- **Category:** Accessibility (WCAG 2.4.2).
- **Evidence:** `document.title` is "Sprinkles" in all nine states, both engines; a recipe page reads "Pineapple · Sprinkles". The tab of a device that needs the maker ("Sign in again") cannot be told from Home's.
- **Fix:** `/gsd-quick`, with finding 1 or on its own: "This device · Sprinkles", in the recipe page's form.
- **Suggested command:** /impeccable harden.

## Patterns & Systemic Issues

- **What happens after a press is drawn as a still, not as time.** R4_Page draws the moment after the press, not what the block shows a minute later when the state has moved on, nor which "announcer" says it. Both P2s live in that gap. A board that draws an answer to a press should draw when the answer goes.
- **Words for combinations no board drew.** The never-sent line with the pressed answer, and a version named when its ordinal cannot be counted, were each settled by a plan, not drawn. Each produced words Mark has not seen.

## Positive Findings

- **Both Phase 16 P2s are answered.** This device on an ordinary day is the approved State block with Send now, not a bare title. Under 724 the item stands at the header's right end in every state, 68 tall, 20 from the window's edge, and reaches the page.
- **Nothing moves.** Search, Import and Export stand at 950.5, 1081.4, 1209.8 (954, 1083.8, 1210.8) at 1366 in every state measured, of all five kinds; from 1099 to 724 Tools keeps its 48 gutter; the item grows to the left.
- **No colour carries a state.** Needs attention is words, then the exclamation shape, then a 1px ink outline; waiting and offline are words and the ring or the struck ring only, all in ink.
- **Said once.** Every change of line is said once and Sending never; "Up to date." follows only Offline, needs attention or a Sending the maker saw; the held line is said once and its end is the page's "Updated from another device.", not "Up to date." on top.
- **The pen is respected.** With a pen open and words typed when the change arrives, focus stays in Why, the words stay, the pen's own figure stays, the sentence covers no control of the pen, and the bar reads "1 change not shown".
- **The narrow pieces carry the new states.** The State block, To look at and Not shown yet keep to the column at 723, 600, 393 and 375 with no sideways scroll.
- **Touch.** Every button is 44 tall; every link and Word has a 44-tall hit area (Clear 44 x 44).
- **Library discipline.** The page, the block, the sections, the rows and the links are library pieces; the four new CSS rules read tokens only.

## Recommended Actions

1. **[P2] Bug row, then `/gsd-quick`:** the Result line goes when the state it answered goes (finding 1).
2. **[P2] Decide row, then `/gsd-quick`:** who says the press's answer: a hidden polite line and no card (recommended), or the card drawn on R4_Page (finding 2).
3. **[P3] Decide rows, Sid's cells on R4_Page, then one `/gsd-quick-batch`:** the never-sent pressed words (finding 3), the set-aside version's name (finding 4), with the carried page title (finding 5).
4. **/impeccable polish** after the fixes, re-measured in both engines.

## On record, not filed again

- **Known rows seen here.** Focus falls to the body when a pulled change lands on the page under the maker: on the batch page with "Changed on two devices." and after Cancel shows a held change with "Updated from another device.", both engines (bug-sync-update-from-other-device-drops-focus). No other listed row was reproduced; none was looked for on purpose.
- **A full page load says the standing line again.** Around a reload by address the region said "Offline." twice and "Couldn't check." twice; moving between pages inside the app does not. `five-states.html` says once per change of state; `change-held-behind-draft.html` says the held line is not said again after a reload (that line was not reloaded here). Worth a word from Mark if it reads as noise on the iPad.
- **Counts in the item are proportional figures** (`font-variant-numeric: normal`), as the boards draw them; the Counted-in-Grotesk Rule asks for tabular figures for counted values. Approved as drawn; noted for the next library pass.
- **The busy button narrows**: Send now 107.9 to Sending 97.3, as the board draws each at its own width; at 1366 its right edge stays put.
- **The waiting recount** in WebKit at 500 records (K77, todo-sync-dirty-marker): not measured here.
- Phase 16 P3s (Tools outside tap drops focus; `why1` on the board) and the Phase 14 and 15 P3s: not re-measured.

## Not verified

- Nothing on the iPad, the iPhone, the Mac's Safari or sprinkl.es. Every result is Playwright WebKit and Chrome on the Mac against the local dev entry, and is device-unverified.
- Not rendered: Update needed with Update offered (no second build), so the frame `hw724` (724 with Update and "3 changes not shown", 12.9 clear where 20 is wanted) is still not measured; Sending in WebKit with a service worker (blocked there, as in the walk); the Sign in again press and its return; a second tab.
- No screen reader ran. What is "said" is the text of the polite region and of the page notice, and where focus went.
- Text scaling, reduced motion, forced colours and hover under a fine pointer were not exercised. Print is the gate's `--print` walk's, not this audit's.
- `impeccable detect` was not run (blind to JSX). This snapshot and 17-UI-REVIEW.md are the record.
