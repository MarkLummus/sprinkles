---
target: What changed on Phase 17's surface since the review of 2026-12-19 (ea17f678..f7d01499). This device (the Result line after a press, the set-aside version's name, a late edit's line), the recipe page when a change arrives (the notice, focus, the place on the page), Update refused by Rename and New recipe, a saved batch's two totals, the Home Screen advice on the policy page, and the bar at 724 to 1099 with Update offered
p3_count: 2
url: 
pr: 
title: "Sprinkles"
total_score: 18
max_score: 20
na_heuristics: 
p0_count: 0
p1_count: 0
p2_count: 1
heuristics: [{"n":1,"dimension":"Accessibility","score":3},{"n":2,"dimension":"Performance","score":4},{"n":3,"dimension":"Theming","score":4},{"n":4,"dimension":"Responsive","score":4},{"n":5,"dimension":"Implementation Integrity","score":3}]
target_identity: "file:/Users/mark/Documents/projects/sprinkles/app/src/ui/ThisDevicePage.jsx"
target_fingerprint: "sha256:ac0e89d5791fbaac5b2b1c05239effe035229d44c8befe25ca3e54608cd258bd"
target_path: /Users/mark/Documents/projects/sprinkles/app/src/ui/ThisDevicePage.jsx
timestamp: 2026-12-23T05-06-20Z
slug: app-src-ui-thisdevicepage-jsx
---
Method: Impeccable audit (5 dimensions, /20), run by Sid as the second Phase 17 UI review (`.claude/skills/gsd-ui-review/`), limited to what changed since 87e4b638.

- **Build:** two scratch builds of main at f7d01499 (`app/src` last changed by c14c7021): one with `SPRINKLES_CENTRAL=on`, one plain for the policy page. `app/dist` and port 4173 were not touched.
- **Served** through the phase walk's own dev entry (local Worker and D1, free 127.0.0.1 ports), with two devices of one maker.
- **Engines and widths:** Playwright WebKit, then Chrome; 1366, fifteen widths from 1366 to 723 for the bar with Update, and 393 for This device.
- **Scope:** `git diff ea17f678..HEAD -- app/src` only.

The target stays `app/src/ui/ThisDevicePage.jsx`, so this snapshot follows the one of 2026-12-19T15-33-49Z, which self-closed when that file changed. The P2 is in `router.jsx` and `RecipePage.jsx`: a change to the target closes this snapshot, not that finding.

Notes for Sid: `.planning/notes/2026-10-01-for-sid-section-rhythm.md` is the one note not promoted; nothing here touches it.

## Audit Health Score

| # | Dimension | Score | Was | Key finding |
|---|-----------|-------|-----|-------------|
| 1 | Accessibility | 3 | 3 | Focus survives a re-read, and the version heading takes it when the control is gone; the browser title is still "Sprinkles" (P3) |
| 2 | Performance | 4 | 4 | Nothing in the bar moves; no animation |
| 3 | Theming | 4 | 4 | The one new rule reads no literal; no colour carries a state |
| 4 | Responsive Design | 4 | 4 | `hw724` measured, equal to the board; no sideways scroll at any width read |
| 5 | Implementation Integrity | 3 | 2 | The four defects on This device are gone; the recipe page loses its place when a change arrives (P2); a late edit of a set-aside version has no name (P3) |
| **Total** | | **18/20** | 17 | **Excellent** (18 to 20) |

## Implementation Integrity Verdict

**Pass.** This device now says one thing at a time, in the board's words, and the redrawn boards hold in both engines. The one thing that departs is on the recipe page: a change that arrives takes the maker's place on the page away.

## Executive Summary

- **18/20**, from 17. P0 0, P1 0, P2 1, P3 2 (one carried).
- Four of the five findings of 2026-12-19 are resolved; the browser title stands.
- `hw724` is measured for the first time: 12.9 clear in WebKit, 19.1 in Chrome, both equal to the approved board.
- Nothing is device-verified.

## The earlier findings

| # | Finding of 2026-12-19 | Now | Commit and reading |
|---|---|---|---|
| 1 | [P2] The Result line outlives the state it answered | **Resolved** | `7727fee6`. Offline, pressed, then online: "Up to date" over "Nothing to send." alone, with no stale line in any redraw between; an answered press, then a failing check: "Couldn't check for changes" with no Result line |
| 2 | [P2] After every press the answer shows twice | **Resolved** | `6125cc12` (the unseen line is `b1c5fae3`). No card after "Nothing to send.", "No connection.", "Sent 1 change." or a Check now that goes through; the hidden polite line holds the same words once |
| 3 | [P3] "Nothing to send." three times on a device that has not sent | **Resolved** | `b1c5fae3`. One line under the Lead: "Nothing to send. Checked HH:MM." |
| 4 | [P3] A set-aside version named by its label alone | **Resolved** | `4ff81c29`. "Coconut, less sugar", as R4_Page draws it since 2026-12-21 |
| 5 | [P3] The browser title | **Stands** | finding 3 below |
| on record | Focus falls to the body when a change lands (`bug-sync-update-from-other-device-drops-focus`) | **Resolved** | `9af4470e`, `05aa8859`. Focus stays on Next version; when Record batch is gone, the version heading takes it with the 2px ink ring, and Tab goes on to the first link after it |

## Measured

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

## Detailed Findings by Severity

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

## Patterns & Systemic Issues

- **A re-read is a new page.** Focus was given back in one task, the missing control in a second, and the place and the folds are left. Anything the page holds and the store does not goes the same way. One rule for what a re-read keeps would end the series.

## Positive Findings

- The Result line leaves in the same redraw as the state it answered; no stale line was seen between.
- Update refuses in the approved card, names the recipe, and leaves the typed words and the form's buttons clear.
- The advice is one step in place of three, at every width.

## Recommended Actions

1. **[P2] Bug row, then `/gsd-quick` (/impeccable harden):** a page read again keeps its place and its folds.
2. **[P3] `/gsd-quick-batch` (/impeccable clarify):** a late entry's name from its kept copy, and "This device · Sprinkles" as the browser title.
3. **/impeccable polish** after the fixes, re-measured in both engines.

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
