---
sketch: 022
name: leaving-a-device
question: "What does Sign out say about what this browser holds and what goes with the copy, and what shows once signed out; how is a draft read whose version is no longer here; how does a message say which browser a change came from, and what does the list of the maker's browsers show; and which words change on the policy page?"
winner: "Approved by Mark 2026-12-28 as drawn: look-p18-sign-out, look-p18-draft-version-gone (with library decision 49), look-p18-browser-names, look-p18-policy-words. His two answers of the same day: the bar above the Signed out panel has no Places (decide-p18-signed-out-bar-places, A; 18-CONTEXT D-29), and a browser's row says when it holds a change it could not send, with the count sent (decide-p18-failed-send-shown-elsewhere, A; D-28). The options not chosen are gone from the boards."
tags: [sign-out, signed-out, drafts, browser-names, your-browsers, this-device, notices, policy, entry-row, phase-18]
---

# 022 leaving a device, and which browser a change came from

**Approved by Mark, 2026-12-28**, all four boards as drawn, at 1366 only. This is the acceptance target for Phase 18's screens. The words on the boards are the words that ship, but for the policy passages named under "The policy page: start from the built page".

Authority: these boards, CSS included. Conformance is the board and the built app side by side in a browser, never prose or a test count. Purple words, purple lines and the Notes boxes are notes and are not in the app.

The boards still carry the words they were drawn with: "for Mark's look", "Not approved", "Proposed", "Live now". Read those as history. The approval is this README. Every option drawn on them is a target: the two that were not chosen were taken off on 2026-12-29.

Nothing here is device-verified, and nothing here was built when the boards were drawn.

## What is here

| File | Board | What it draws |
|------|-------|---------------|
| `sign-out.html` | `P18_SignOut` | Sign out as the In-place choice in every case (part 2) and on the page (3); a form open in another window (4); the Signed out panel with the copy kept (5) and removed (6); Sign in pressed with no connection (7). Takes the place of sketch 021's `sign-out.html`. |
| `draft-version-gone.html` | `P18_Draft` | A kept draft whose version is no longer here: its row closed (1), open (2) and long (3); after Discard (4); the other kinds, and Import (5); library decision 49 (6). |
| `browser-names.html` | `P18_Names` | The lines that name a browser, under To look at (1), in the page notice (2) and where a change waits for a draft (3); Your browsers on This device (4); Remove from list (5); a change that could not be sent, told in the other browsers (6). |
| `policy-words.html` | `P18_Policy` | The policy page's changed words, old beside new (1), and the page whole (2). Partly built already: see below. |

No canvas holds these boards. They came off the Sprinkles canvas on 2026-12-27, when it stopped opening for Mark (cause not found). The page he read them on, https://claude.ai/artifact/CTssfctU2BKuQDE2iaCUza (version 1798461755-6c2b), holds the boards with both questions still open; its markup for all four equals what `p18.py` made at commit 0ae40518 (compared 2026-12-29). It stays as it is.

### What changed after the approval (2026-12-29)

Only the two questions, settled to his answers:

- `sign-out.html`, part 5: B (Places stays) and the option labels are gone, and the question in the line above. Part 6 says "The same bar." for "Drawn with A's bar."
- `browser-names.html`, part 6: B (leave it out) and the option labels are gone; the title and the line say what is told instead of asking.
- `policy-words.html`, Notes: "is there only if you pick A" now says that a browser's row says so.

`draft-version-gone.html` is the approved board, unchanged.

## How to regenerate

In `canvas-generators/`. Never hand-edit a board or a snapshot.

1. `node p18-capture.mjs <commit>`: the built pages, from a scratch build (the boards use 73763245), into `p18-capture.json`. Not needed to redraw.
2. `python3 p18.py measure <out>`, then `node p18-measure.mjs <out>` (WebKit and Chrome, into `p18-measure.json`).
3. `python3 p18.py boards <out>`, then copy `<out>/project/P18_*.dc.html` into `boards/`.
4. `python3 snapshot022.py ../sketches`: drops the canvas's `support.js` line and points the font at the app's own copy of Caveat. Nothing else changes.

Don't publish these boards to the Sprinkles canvas before the cause of its failure is known.

## Decisions

All Mark's. The D numbers are 18-CONTEXT's, which holds each in full.

| Row | Answer | What it settles | File |
|-----|--------|-----------------|------|
| `look-p18-sign-out` | approved as drawn, 2026-12-28 | D-01 to D-04, D-06, D-07, D-09, D-10 as drawn. | `sign-out.html` |
| `look-p18-draft-version-gone` | approved as drawn, 2026-12-28 | D-05 as drawn, and library decision 49. | `draft-version-gone.html` |
| `look-p18-browser-names` | approved as drawn, 2026-12-28 | D-11 to D-16 as drawn. | `browser-names.html` |
| `look-p18-policy-words` | approved as drawn, 2026-12-28 | The changed words. | `policy-words.html` |
| `decide-p18-signed-out-bar-places` | **A: no Places** | D-29. Above both Signed out panels the bar holds the name Sprinkles only, as plain text, as while Getting your copy shows: no Places, no tools. B (Places stays) is not built. | `sign-out.html`, parts 5 to 7 |
| `decide-p18-failed-send-shown-elsewhere` | **A: say it in the browser's row** | D-28. The count is sent, never which record. B (leave it out) is not built. | `browser-names.html`, parts 4 to 6 |

## The words that ship

### Sign out

- The question: "Keep this device's copy?" Buttons: "Cancel", "Sign out and keep copy" (filled), and the last one, which names all it takes.
- The last button: "Sign out and remove copy" (nothing to lose); "Remove copy and 3 unsent changes"; "Remove copy and 2 drafts"; "Remove copy, 4 unsent changes and 2 drafts"; "Remove copy and anything unsent" (the count could not be read). It counts the changes that wait and those that could not be sent together; one of a thing is "1 unsent change", "1 draft".
- Unsent: "3 changes have not been sent. They stay on this device only, and send when you sign in here again." One: "1 change has not been sent. It stays on this device only, and sends when you sign in here again."
- Could not be sent, by name: "1 could not be sent: Coconut, version 2." Two: "2 could not be sent: Coconut, version 2; Batch 9 Nov, Mexican Chocolate." Never counted in the unsent line.
- Drafts: "2 drafts are only in this browser. Keep the copy and they are here when you sign in again." One: "1 draft is only in this browser. Keep the copy and it is here when you sign in again."
- Count not read: "Couldn't check for unsent changes or drafts. If there are any, removing the copy removes them too." No number anywhere.
- No connection: "No connection. This device signs out fully when it next connects."
- Pressed: "Signing out", "Removing".
- A form open in another window: the built notice, "Sprinkles is being used in another window. What is typed there is kept.", "Cancel", "Use it here".
- The panels, both titled "Signed out" with "Sign in": "A copy is kept on this device. Sign in to open it." and "The copy was removed from this device."
- Sign in pressed with no connection, on both: "No connection. Connect, then sign in."

### A draft whose version is no longer here

- The row: the recipe and the version's label ("Coconut, less sugar"; the label alone if the recipe is not here either), then "Next version draft kept. Last typed 3 Dec. Its version is no longer here." A tasting: "Tasting draft kept. Last typed 2 Dec. Its batch is no longer here." Before an Import: the same line and "Discard it."
- "Show words" and "Hide words". Open: "It can’t be opened any more. Your words stay here until you discard them.", the words under their form's names, "Discard".
- After: "Draft discarded.", the built notice.

### Which browser

- Names: "Safari on iPad", "Safari on iPhone", "Safari on Mac", "Home Screen app on iPad", "Home Screen app on iPhone", "Chrome on Mac", "Firefox on Mac"; "A browser on iPad" when the browser is not known. In a sentence: "the Home Screen app on iPad", and "this browser" for the one in use.
- Two changes met: "The change from Safari on iPad was kept; the one from this browser is saved as a copy." Both names the same: "Changed in two browsers, both Safari on iPad. One change was kept; the other is saved as a copy." One name only: "The change from Safari on iPad was kept; the other is saved as a copy." or "One change was kept; the one from Chrome on Mac is saved as a copy." No name: "Changed on two devices. One change was kept; the other is saved as a copy." Never "the last change".
- Late: "The edit from Safari on iPad arrived late. Version 2 has a batch, so it stays as it was. The edit is saved as a copy." No name: as built.
- Could not be added: "Came from Safari on iPad but could not be added here. Open Sprinkles there to see it. Everything else came." No name: as built.
- Page notices: "Updated from Safari on iPad."; "Updated from Safari on iPad and the Home Screen app on iPad."; "Updated from 3 browsers."; no name, "Updated from another device."; a form open on it, "Changed in Safari on iPad. What you typed is kept, and so is the change."
- Waiting for a draft: "A change from Safari on iPad waits for it."; held by a form with no draft, "Changed in Safari on iPad."
- The list: "Your browsers", "Each as of its last check. A draft opens only in the browser that holds it." Rows: "This browser. Last checked 14:02. Last sent 13:40."; "Last checked 21 Dec. No drafts."
- **In a browser's row, in every other browser (D-28): "1 change could not be sent. Open Sprinkles there to see it."**, first of its lines. Only the line for one is drawn. For more than one: "3 changes could not be sent. Open Sprinkles there to see them." (Mark, 2026-12-29, `look-p18-failed-sends-plural`).
- Drafts held there: "Next version draft of Coconut, version 2. Last typed 09:05."; "New recipe draft. Last typed 22 Dec."; "Batch draft of Olive Oil Ice Cream, version 1. Last typed 24 Dec." The Notes' table holds the rest.
- "Remove from list" asks "Remove Safari on iPad from this list?", "Nothing changes in that browser. Its sign-in, copy and drafts all stay, and it comes back to this list when it is used again.", "Cancel", "Remove from list".

The board's Notes list the approved lines on sketch 021 and the TR boards that these replace.

### The policy page: start from the built page

`app/src/ui/PrivacyPage.jsx` changed on 2026-12-29 (commit a92a4e35), after this board was drawn. **For these three passages the built page is the starting point, not the board:**

- "When Sprinkles sends": built as approved, word for word. The board's "Live now" is the older text.
- The deleted database, under "How to remove everything": built as approved, word for word. Same.
- "Who can read it": three sentences on the record of requests, approved by Mark in chat on 2026-12-28 and not on the board. Part 2 draws the section without them; do not take them out: "It also records each request Sprinkles makes: the time, the address asked for, your network address and roughly where it is, and the kind of browser. It keeps that record for up to 7 days, and only you can read it. Your recipes are not in it."

**The date line is the day of the change** ("Changed 29 Dec 2026" today), not the board's "Changed 27 Dec 2026" and not the day of the approval, which the line above part 2 says.

Still to build, from the board: "What is sent" (three things, and the note about a browser), "What stays on this device" ("What you type in a draft, until you save it, ...") and "Where it is kept" (the sentence on signing out; "with the notes about your browsers").

**Settled by Mark, 2026-12-29** (`decide-p18-random-code-sentence`, B): the approved sentence about the random code stands on the page from the first release, because D-25 sends the browser's random id with every change from then on. Its ending, "so Sprinkles can tell you which browser a change came from", is true only from the second release; he chose it knowing that. The signing-out sentence also comes with the first release, the rest with the second. **Still for planning:** whether the page must name the ids of the maker and the store that D-23 adds to each request.

## The library

Sketch 018 decision 49, approved with `look-p18-draft-version-gone`: an Entry row can hold more under its line, across the whole row. Drawn in part 6 of `draft-version-gone.html`, used there and in `browser-names.html`. The rule is `LIB49` in `canvas-generators/p18.py`; the record is `../018-control-library/README.md` and `CONTRACT.md`. Built before the screens that need it.

## Measured

Playwright WebKit and the installed Chrome (in brackets where it differs), 1366 by 1024, coarse pointer, 2026-12-29, `p18-measure.json`. Every figure for what stayed equals that of 2026-12-27. The rest are in the boards' Notes.

- Board heights: sign-out 7205; draft-version-gone 5782; browser-names 7291 (7269); policy-words 4475 (4480).
- The choice with everything at once: 640 by 341, its buttons on two rows; the last button 344.1 by 44 (341 by 44). On the page it ends 1113.2 down, past a 1024 window, so it must be brought into view.
- Signed out: "Sign in" 87.6 by 44 (87.4 by 44).
- The gone draft's row: 640 by 70 closed, 640 by 288.5 open, 640 by 776 for the long one. "Show words" 90 by 18.2 (90.5), tap area 90 by 44 (90.5). "Discard" 93.7 by 44 (93.3).
- Your browsers with five rows: 640 by 465. The iPad's row with its failed send and two drafts: 640 by 149.5. "Remove from list" 121 by 18.2 (121.3), tap area 121 by 44 (121.3).
- The clash notice: 634.8 by 74 (578.2 by 74), two lines.
- Buttons under 44 tall: none. Text past its box: none.

The four files were opened as plain pages in both engines on 2026-12-29: no error, no failed request, 1366 wide with no sideways scroll, every text drawn. Two things look cut and are the built recipe page behind the first notice in `browser-names.html`, part 2: the frame shows the page's top only, and in WebKit "· Latest" in its History rail wraps under the rail's foot.

## Not verified

- Nothing on the iPad, the iPhone or any device; no screen reader run.
- The boards are drawings: nothing was pressed, and focus, Escape and the read-aloud words are rules, not results.
- What each browser says about itself. Safari on the iPad claims to be a Mac; try it before the names ship.
- Selecting and copying a gone draft's words with a finger.
- Under 724: the gone draft's row, the named lines and the policy page are not drawn there. Sign out and Your browsers are not there at all (D-08).
