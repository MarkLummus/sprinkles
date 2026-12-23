---
sketch: 020
name: offline-shell
question: "Where does the new-build offer stand and what does it say; how does the policy page say whether this device keeps Sprinkles' copy; and what does the Home Screen advice say, on the policy page and at the foot of Home?"
winner: "Approved by Mark 2026-12-05 on look-p15-round3-offline-shell, 'looks good' (v2.1 design round 3; 15-CONTEXT D-15): Update in the shell bar as drawn on R3_Offer, the storage line and the Home Screen advice as drawn on R3_Privacy, the advice's line at the foot of Home as drawn on R3_Home, and the words on them; the advice's words provisional until roadmap decision 12. With the library amendment they use (sketch 018 decisions 41 to 43, approved the same day) and his answer for below 724 (15-CONTEXT D-16: no Update; the iPhone advice without Export and Import). On 2026-12-15 he decided that the advice's Export and Import steps name Tools (decide-privacy-tools-words-go, 'Build it: the two sentences name Tools'); R3_Privacy was redrawn with those two sentences and snapshotted again."
tags: [offline, service-worker, update, shell-bar, storage, home-screen, policy, home, phase-15]
---

# 020 the offline shell: the offer, the storage line, the Home Screen advice

**Approved by Mark, 2026-12-05**, on `look-p15-round3-offline-shell` ("looks good"); 15-CONTEXT D-15. v2.1 design round 3 (OFFL-02, OFFL-03), at 1366 only. This is the acceptance target for Phase 15's new-build offer, storage line and Home Screen advice. The words on the boards are the words that ship (15-CONTEXT D-14); the advice's words are **provisional until roadmap decision 12** (15-CONTEXT D-01: the device spike first, then Mark's answer, then the advice is built, and its board may be redrawn).

Authority: these boards, CSS included. Conformance is the board and the built app side by side in a browser, never prose or a test count. Purple words and purple frames are notes and are not in the app.

The boards are taken as served, so they still carry the words they were drawn with before the approval: "for Mark's look", "Not approved", "proposed". Read those as history. The approval is this README and 15-CONTEXT D-15.

Nothing here is device-verified. The boards were measured in Playwright WebKit and in Chrome at 1366 with a coarse pointer, as plain pages, not inside the canvas and not on the iPad.

## What is here

Canvas page "v2.1 round 3: offline shell" (https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#page-795fbde2ba58), snapshotted at canvas version 1796504036-7d21, read 2026-12-05. Drawn at version 1796497722-cf67 (seq 628) the same day; the boards did not change between the two.

| File | Canvas board | What it draws |
|------|--------------|---------------|
| `update-offer.html` | `R3_Offer` (https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-07aa006e0cc6) | Update in the shell bar: on Home; on Olive Oil version 1 with Record another open and typed in; the same page after Update, the pen back with the built notice "Draft kept. Cancel discards it."; the place Phase 17's Bar status item takes, as a faded placeholder; the bar's Tab order; the print route; the notes and measures. |
| `policy-storage-and-advice.html` | `R3_Privacy` (https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-a8d00775325c) | The policy page as built, in a Safari tab on the iPad, on arrival from Home's advice line (the section heading focused): under the approved paragraph of "What stays on this device", the storage line and then the Home Screen advice; then the storage line in each of its four states; the notes (the words, what each rests on, the measures). Snapshotted again as served at canvas version 1797295702-9374, read 2026-12-15, with steps 1 and 3 in their new words (see "2026-12-15: steps 1 and 3 name Tools" under Decisions); the file still has 1302 lines with the whole board on line 1291. Snapshotted again at canvas version 1797999805-fc5d, read 2026-12-22, with the advice's approved words of that day (see "2026-12-22" under Decisions). Snapshotted again at canvas version 1798059805-6f31, read 2026-12-23, with the page's new date. |
| `home-advice-line.html` | `R3_Home` (https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-00ee5d1b0338) | Home as built at 1366 with the seed's recipes, and the advice's line beside the policy link at the foot; the line in Rest, Pressed, Focus and with its hit area dashed; the foot where the line does not show; the notes, with the one rule it changes in `home.css`. |
| `../018-control-library/round-3-amendment.html` | `R3_Library` (https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-7a49094db853) | The fourth board of the round, the control library's amendment: the Bar button, a titled block in a Reading layout, arriving at a section (sketch 018 decisions 41 to 43). It is kept in sketch 018, the library's one authority, and not copied here. |

## How to regenerate

`canvas-generators/p15.py`. Never hand-edit a board or a snapshot.

1. `node p15-capture.mjs <dist> <commit>`: the shell bar, Home, `/privacy`, the recipe page with the batch pen open (and after a reload), the bar's Tab order, the print route's bar and the build's one stylesheet, from a scratch build of main (drawn against eb3f1454), WebKit, 1366, coarse, into `p15-capture.json`.
2. `python3 p15.py measure <out>`, then `node p15-measure.mjs <out>` (WebKit and Chrome, into `p15-measure.json`); repeat once so the notes' figures and the heights settle.
3. `python3 p15.py <canvas.json read from the artifact root> <out>`, then publish the changed boards after reading the artifact root.
4. `python3 snapshot020.py <dir holding the served project/*.dc.html> .planning/sketches`. It writes the three files here and `round-3-amendment.html` in sketch 018. The served boards at version 1796504036-7d21 equal what `p15.py` generates, byte for byte (checked with cmp). The snapshot drops the canvas's `support.js` line and points the font upload at the app's own copy of Caveat; nothing else changes.

The pages draw with the build's stylesheet, media resolved for 1366 with a coarse pointer and scoped to `.asb`, then the round's new rules; each frame height is the taller of the two engines.

## Decisions

All Mark's, on 2026-12-05 (15-CONTEXT, Phase 15's discussion, the look row and the below-724 answer), as they apply to the boards.

### The offer (`update-offer.html`)

| # | Decision | Decided by |
|---|----------|------------|
| D-06 | Placement: in the shell bar, on every route, first in the bar's tools, left of Search. In Phase 17 the Bar status item takes its approved place left of Update. Search, Import and Export never move, and Update never moves once shown. Tab order: Places, Sprinkles, (status item, Phase 17), Update, Search, Import, Export. Never on the printed Sheet: Update stands inside the bar and the bar does not print. | Mark, 2026-12-05 |
| D-06 | One control: the library's Bar button, with the word "Update" (sketch 018 decision 41). | Mark, 2026-12-05 |
| D-07 | No dismiss. The offer stays until it is pressed or Sprinkles is closed. | Mark, 2026-12-05 |
| D-05 | It shows as soon as a new build is waiting, whatever page is open and whether or not a pen is open. Nothing covers the pen and nothing reloads until Update is pressed. | Mark, 2026-12-05 |
| D-05 | Busy label: pressed, the button reads "Updating", the pressed look held (sketch 018 decision 9), until the page reloads. Any kept-draft write still waiting is written first, then the new build takes over and the page reloads. An open pen comes back through the existing restore, "Draft kept. Cancel discards it.", and Update is gone. | Mark, 2026-12-05 |
| D-14 | The announcement: when the offer appears, the announcer says "Update ready." once, politely (sketch 018 decision 11). Nothing else on the page changes. | Mark, 2026-12-05 (the board's words) |
| D-08 | Not pressed: once every Sprinkles tab or Home Screen app is closed, the next open starts on the new build. It never reloads by itself. | Mark, 2026-12-05 |
| D-16 | Below 724 there is no Update: the bar has no tools there. A new build starts on the next open (D-08). The board left this to Mark; this is his answer (`decide-p15-below-724-offer-and-advice`, option `upright-left-out`). Not drawn. | Mark, 2026-12-05 |

### The storage line (`policy-storage-and-advice.html`)

A live line on the policy page (`/privacy`), in "What stays on this device", under the approved paragraph, which does not change (D-09). It is the Result line's Advice: a Block heading over Body. The title asks the question and the first words answer it, so it reads as this device's answer and not as policy. The app asks the browser silently on every open until it is granted (D-10); nothing is pressed here. The date line read "Changed 3 Dec 2026" when this was drawn; since 2026-12-23 it reads "Changed 22 Dec 2026" (see "2026-12-23" under Decisions). While the first answer is awaited, the block is left out of the markup.

Title, in every state: "Kept on this device?"

| State | When | Exact words |
|-------|------|-------------|
| Yes | `navigator.storage.persisted()` is true and Sprinkles is not in a Safari tab | "Yes. This browser has agreed to keep Sprinkles' copy, so it will not clear it to make room." |
| Not promised | `persisted()` is false and Sprinkles is not in a Safari tab | "Not promised. This browser may clear Sprinkles' copy if this device runs short of space. Sprinkles asks it again each time it opens." |
| Not promised, Safari tab | In a Safari tab on the Mac, the iPad or the iPhone, whatever `persisted()` says, until the spike shows whether a granted request lifts the seven days (D-01, D-04) | "Not promised. Safari may clear Sprinkles' copy after about a week without use. If it does, Sprinkles needs a connection to open again." |
| No answer | `navigator.storage` or `persisted()` is missing, or the call fails (seen over plain http, so the build served over the LAN shows this line) | "No answer. This browser does not say whether it will keep Sprinkles' copy." |

Approved by Mark, 2026-12-05 (D-09, D-10, D-14).

### The Home Screen advice (words replaced 2026-12-22)

**The words in this section are history.** The words that ship are under "2026-12-22" below. Where and when the advice shows, and the line on Home, stand.

Shown only in a Safari tab on the iPad or iPhone: never in a Home Screen app, never on the Mac, never inside a pen and never on the Sheet (D-11). Approved as drawn by Mark, 2026-12-05; the words stay provisional until roadmap decision 12 is answered, and the advice is built only after that (D-01, D-13, D-14).

On the policy page, after the storage line's Safari-tab state (`policy-storage-and-advice.html`), as the Result line's Advice, then Steps, then Body:

- Title: "Add Sprinkles to Home Screen"
- "A Home Screen app is not cleared after a week without use. It starts with its own copy, holding only the recipes Sprinkles comes with, so bring yours across with a file."
- Step 1: "**Export.** In this Safari tab, tap Export in the bar, or in Tools when the window is narrower." (since 2026-12-15; it was "In this Safari tab, tap Export in the bar.")
- Step 2: "**Add to Home Screen.** Tap Share, then View More, then Add to Home Screen. Turn on Open as Web App, then tap Add."
- Step 3: "**Import.** Open Sprinkles from the Home Screen, tap Import in the bar, or in Tools when the window is narrower, and choose the file you exported." (since 2026-12-15; it was "Open Sprinkles from the Home Screen, tap Import in the bar, and choose the file you exported.")
- After the steps: "The Home Screen app and this tab keep separate copies: what you save in one does not show in the other."

At the foot of Home (`home-advice-line.html`): one line, the library's Standalone link, "Add Sprinkles to Home Screen", beside "Privacy and network policy", its letters 20px to the right. It goes to `/privacy#what-stays`, where the section heading "What stays on this device" takes focus (sketch 018 decision 43). Home's foot paragraph changes its rule in `home.css` to `.home__foot { display: flex; flex-wrap: wrap; column-gap: var(--gap-m); row-gap: var(--gap-l); }`, its margin kept. Where the line does not show it is left out of the markup, and the foot is sketch 019's, unchanged.

### 2026-12-15: steps 1 and 3 name Tools

1. **The Export and Import steps name Tools.** Row `decide-privacy-tools-words-go` on Mark's List (source `todo-privacy-tools-words`); Mark's answer, 2026-12-15: "Build it: the two sentences name Tools". From 724 to 1099 the bar holds Tools in place of Search, Import and Export (sketch 021, option C), so the two steps say where the tool is at either width. The two sentences, exactly:
   - Step 1: "In this Safari tab, tap Export in the bar, or in Tools when the window is narrower."
   - Step 3: "Open Sprinkles from the Home Screen, tap Import in the bar, or in Tools when the window is narrower, and choose the file you exported."

   Those two sentences only: the leads ("Export.", "Import."), step 2, the title, the sentence above the steps and the one after them are as approved on 2026-12-05. Redrawn by `p15.py` (`ADV_STEPS`) on three boards, each republished at canvas version 1797295702-9374 and snapshotted as served (each equals what its generator makes, byte for byte): `policy-storage-and-advice.html` here (the page, and the Notes line that lists the steps), `../018-control-library/round-3-amendment.html` (step 1, as the sample of sketch 018 decision 42; sketch 018 decision 48) and `../021-sync-in-the-bar/getting-your-copy-additions.html` (step 1, quoted in a Notes box; `p16d.py`; sketch 021 decision 14). The words are the ones Mark chose and the build goes ahead on them; the redrawn boards are on Mark's List as `look-privacy-tools-words-boards`. Approved by Mark 2026-12-15 on that row (Done, note "approved"): the two sentences as redrawn on the three boards.

   Measured 2026-12-15 (`p15-measure.mjs` into `p15-measure.json`, and a line probe of the old pages against the new; Playwright WebKit and the installed Chrome, 1366 x 1024, coarse pointer, the boards as plain pages; WebKit first, Chrome in brackets):
   - Step 1 ran one line and now runs two, in both engines, in a column 577.3 wide (521.8). Its longest line ends 47.4 inside the column's right edge (14.5).
   - Step 3 ran two lines and still runs two, in both engines. Its longest line ends 32.4 inside the column's right edge (25.8).
   - Nothing runs past its column, and the page is still 1366 wide. The 65ch measure is unchanged: 598.9 (542.1).
   - The policy page under the bar is one line taller: 2118.8 (2213.5); it was 2096.3 (2191). The spaces are unchanged: 20 above the advice, 12 to its Steps, 12 from the Steps to the last line.
   - The Notes line that lists the steps runs two lines before and after.
   - Board height 4447 (4521), and its canvas frame takes 4521; it was 4424 (4498). `R3_Library` 2286 (2284); it was 2263 (2261). `R3_Offer` and `R3_Home` regenerate byte for byte and were not sent.
   - The snapshot opened as a plain page in both engines: no failed request, no page error, 1366 wide.

   Line numbers: no file gained or lost a line. In `policy-storage-and-advice.html` the board is still on line 1291 of 1302.

   Not verified: nothing on the iPad or any device; the wrap was measured at 1366 only, the one width the board draws; the build's page was not measured with the new words (nothing is built yet).

   For the build: `15-policy-conform.mjs` brings this board's advice to the words recorded between the words-that-ship markers in `15-SPIKE.md` before it measures, so the record there has to carry the two new sentences when the page does. The record's own narrow-window sentence ("In a narrow window the bar leaves out Export and Import. Make this window wider first.") is not on any board and is not changed here.

### 2026-12-22: new words for the Home Screen advice, APPROVED

**Approved by Mark, 2026-12-22**, in chat, as proposed, with no change (told to Sid by the orchestrator; row `look-home-screen-advice-words`). They follow his answer on `bug-home-screen-advice-out-of-date`, "Fix it: Sid writes new words for you to approve": the advice was settled on 2026-12-06, before devices synced, and said the Home Screen app starts without your recipes. These are the words that ship; they replace the ones above.

**iPad:**

- Title: "Add Sprinkles to Home Screen"
- "A Home Screen app is not cleared after a week without use. It has its own copy on this device and gets your recipes when you sign in there. A draft you have not saved stays in this tab, so save it first."
- One step: "**Add to Home Screen.** Tap Share, then View More, then Add to Home Screen. Turn on Open as Web App, then tap Add."
- "If you clear Sprinkles' website data in Safari's settings, this tab's copy goes with it, and Sprinkles needs a connection to open again."
- Gone: the Export and Import steps, "The Home Screen app and this tab keep separate copies: what you save in one does not show in the other.", and below 724 "In a narrow window the bar leaves out Export and Import. Make this window wider first." The same words show at every width.

**iPhone** (words only, no phone layout drawn): the same title, sentence and last line; its own step: "**Add to Home Screen.** Tap the Page Menu button, then Share. Scroll down and tap Add to Home Screen. Turn on Open as Web App, then tap Add."

Redrawn on three boards at canvas version 1797999805-fc5d, read 2026-12-22, and snapshotted as served; each equals what its generator makes, byte for byte:
- `policy-storage-and-advice.html` (`p15.py`): the page with the new words and, for the first time, the line on clearing website data, which the build added; the iPhone's words in a section of their own; the notes. The comparison of old and new words that Mark approved from is in commit 8742a9a6. Still 1302 lines with the whole board on line 1291.
- `../018-control-library/round-3-amendment.html` (`p15.py`): the sample of decision 42 quotes the new sentence and step.
- `../021-sync-in-the-bar/getting-your-copy-additions.html` (`p16d.py`): one Notes line, why the advice is left out before the copy.

`R3_Offer` and `R3_Home` regenerate byte for byte and were not sent. Home's line, "Add Sprinkles to Home Screen", is still true.

What the words rest on, checked 2026-12-22:
- Not cleared after a week, and a copy of its own: webkit.org/tracking-prevention says Home Screen apps are exempt from the seven-day cap and kept apart from Safari. Neither the clearing nor the exemption has been observed on a device.
- Gets your recipes on sign-in: the first copy (Phase 16), passed by Mark in the iPad's Home Screen app (`check-first-copy-ipad-home-screen`). Not seen on the iPhone.
- "When you sign in there": in the spike the iPad's app asked for its own sign-in, 20 minutes after it was added. Whether iPadOS ever carries Safari's sign-in across is not known.
- A draft stays: the drafts store is never sent (`repository.js`), as the page says.
- The clearing line: true of this tab's copy. What it does to the Home Screen app's copy is not stated and not known.
- The steps: Apple's iPad and iPhone User Guides, read again; not walked on a device.

Measured (Playwright WebKit, Chrome in brackets; 1366 x 1024, coarse pointer, the boards as plain pages): the policy page under the bar is 2027.3 tall (2097.5); it was 2118.8 (2213.5) without the clearing line. The spaces are unchanged: 20 above the advice, 12 to its step, 12 to the last line. Board heights: `R3_Privacy` 4693 (4743; the frame takes 4743), `R3_Library` 2286 (2284) and `R4_CopyMore` 6737, both as before. The built page was not measured.

For the build's check: the board now draws the clearing line, and `15-policy-conform.mjs` was written for a board that does not. It needs a change before it is run again (`PREPARE_BOARD`).

### 2026-12-23: the policy page's date

Mark, 2026-12-23, `decide-policy-page-date`: "Change it to 22 Dec 2026". The page reads "Changed 22 Dec 2026", the day the Home Screen advice took its new words; what Sprinkles sends has not changed. The option not chosen was that only a change to what is sent moves the date. The app's side is commit b543fbca.

Redrawn at canvas version 1798059805-6f31 and snapshotted as served, each equal to what its generator makes, byte for byte: `policy-storage-and-advice.html` here (`p15.py`: the date, and the Notes line about it) and `../021-sync-in-the-bar/getting-your-copy-additions.html` (`p16d.py`: the date, in its two frames of the page). `../019-policy-page/policy-page.html` keeps "Changed 30 Nov 2026", the day it was approved. `R3_Offer`, `R3_Library` and `R3_Home` regenerate byte for byte and were not sent.

Measured (Playwright WebKit, Chrome in brackets; 1366, coarse pointer): nothing on the drawn page moves. `R3_Privacy` is 4712 tall (4762; the frame takes 4762), 19 more, for the longer Notes line; `R4_CopyMore` is 6737 as before.

### D-16: below 724 (not drawn)

Mark, 2026-12-05, `decide-p15-below-724-offer-and-advice`, option `upright-left-out`. No 393 board is drawn: phone work is deferred.

- No Update below 724. A new build starts on the next open.
- On the iPhone the advice keeps the Add to Home Screen steps and leaves out Export and Import. It says the Home Screen app starts with the recipes Sprinkles comes with, and this tab keeps its own.

### The library amendment

Sketch 018 decisions 41 to 43 (the Bar button, a titled block in a Reading layout 20px below what stands above it, arriving at a section), approved with this round, and decision 15 (library hover and pressed on Search, Import and Export) brought forward from Phase 17 to Phase 15. Built before the screens that need it. See `../018-control-library/README.md` and `round-3-amendment.html` there.

## Known differences: the build follows D-16

The boards were drawn before Mark answered `decide-p15-below-724-offer-and-advice`, and they are not redrawn. Where a board and D-16 differ, the build follows D-16.

- `update-offer.html` says below 724 "is Mark's choice". Answered: no Update below 724.
- `policy-storage-and-advice.html` draws the iPad's advice only, with the Export and Import steps (steps 1 and 3) and the sentence ending "so bring yours across with a file." Its notes give the iPhone's wording for step 2 ("Tap the Page Menu button, then Share. Scroll down and tap Add to Home Screen. Turn on Open as Web App, then tap Add.", from Apple's iPhone User Guide) and leave Export and Import on the iPhone to Mark. Answered: on the iPhone the advice has the Add to Home Screen step only, with no Export and no Import, and says the Home Screen app starts with the recipes Sprinkles comes with and this tab keeps its own.
- (Until 2026-12-22; `policy-storage-and-advice.html` now draws them, as words only.) No board holds the iPhone advice's sentences. D-16 gives what they say, not their exact words. They are provisional with the rest of the advice, and go to Mark with decision 12.
- `home-advice-line.html` says a narrow window wraps the second link under the first, 32 apart. That is a rule, not a drawing: nothing is drawn at 393.
- Every board says "Not approved" and "for Mark's look", and the library board says "proposed". They are approved (D-15).

## The facts

The facts the words state, all read 2026-12-05 (the header of `p15.py`): webkit.org/tracking-prevention and webkit.org/blog/10218 (the seven-day cap in Safari on macOS, iOS and iPadOS; Home Screen apps exempt and kept apart), webkit.org/blog/14403 (best-effort and persistent storage; `persist()` granted by heuristics such as a Home Screen app), MDN (persistent storage is cleared only by the user; best-effort under storage pressure; `persist()` needs HTTPS), Apple's iPad and iPhone User Guides, "Open as Web App" (the Add to Home Screen steps). Not stated, as not checked: where the exported file lands, whether the sign-in carries into the Home Screen app (the spike, D-01), whether deleting the app removes its data.

## Measured

`canvas-generators/p15-measure.mjs` (`p15-measure.json`), Playwright WebKit and Chrome, 1366 x 1024, coarse pointer, the boards as plain pages. WebKit first, Chrome in brackets where it differs.

- Update: 113.3 by 44 at x 817.2 (112.2 by 44 at x 821.8), 20px from Search. Search, Import and Export stand at the same x as built, to the half pixel: 950.5, 1081.4, 1209.8 (954, 1083.8, 1210.8).
- Phase 17, with the status item reading up to date: the status item 133.8 by 44 (132.4 by 44); with its longest line the tools start at x 538.9 (547.8), 332.9px (341.8px) clear of the wordmark group.
- The pen page: the window scrolled 215px, as the build scrolled it to the pen; after the reload the pen is open with "Bowl frozen overnight. Base rested 4 h." typed and the date 2026-08-02, and the notice reads "Draft kept. Cancel discards it." (build, WebKit).
- The policy page grows from 1716.8 to 2096.3 (2191) tall under the bar; to 2118.8 (2213.5) since 2026-12-15, when step 1 took a second line. The focused section heading's ring is 230 by 32.3 (234.7 by 32.3), corner 4px.
- The approved paragraph to the storage line 20px; the storage line to the advice 20px; the advice's words to its Steps 12px; Steps to the last line 12px; a Block heading to its words 2px. Block heading 14px/600; words 15px/400.
- Every new line keeps the 65ch measure: 598.9px (542.1px), the widest new block the same. The margin notes move nothing on the page (largest difference 0px).
- Home's new link: box 213.1 by 18.2 (212.3 by 18.2); a tap lands on it over 215 by 45 (213 by 45); its letters 20px from the policy link's (boxes 12px apart, each holding 4px of ring room); on the same line. The two hit areas stand 10.5px (11.4px) apart and do not meet.
- The policy link does not move. Home's height under the bar is 1246.2 with the line and without it.
- Board heights: `R3_Offer` 4731 (4712), `R3_Privacy` 4424 (4498; its canvas frame takes 4498), `R3_Home` 2707, `R3_Library` 2263 (2261). Since 2026-12-15: `R3_Privacy` 4447 (4521; the frame takes 4521), `R3_Library` 2286 (2284).
- The snapshot files, opened as plain pages in both engines at 1366 with a coarse pointer after the snapshot (2026-12-05): each loads with no failed request and no page error, 1366 wide, at its frame height.

## Not verified

- Nothing on the iPad, the iPhone or any device. The colours are computed, not seen.
- No new build was taken: no service worker exists yet. The reload on `update-offer.html` stands in for the update.
- Only the batch pen was reloaded, not the version, creation, edit or tasting pens (D-05 asks research to confirm each restores).
- The `persisted()` answers were not read on any device or browser; the spike does that. Which state a given device shows is not known.
- Whether asking to keep storage lifts Safari's seven days, and whether the sign-in completes inside a Home Screen app (D-01, D-04). The advice and the Safari-tab state both wait on these.
- The Add to Home Screen steps were read from Apple's guides, not walked on a device.
- The bar's Tab order with Update in it was not walked: nothing is built. It needs a Tab-walk on the iPad once built.
- The hit areas were asked of the engine, not tapped.
- No screen reader run, on the announcement "Update ready." or anywhere.
- Nothing below 724 is drawn or measured.
- The boards inside the canvas page itself (they were opened as plain pages).
