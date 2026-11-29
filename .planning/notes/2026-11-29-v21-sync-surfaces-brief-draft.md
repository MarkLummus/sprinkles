# Surface brief (for confirmation): sending, sign-in and this device, v2.1

**Status:** shaped by Sid 2026-11-29 from Mark's three answers of the same day; revised the same day to name the shared components (COMP-01 to COMP-04). Not confirmed. No board, no code, nothing written under `.impeccable/`, `DESIGN.md` or `PRODUCT.md`.
**Mode:** Operate, except the policy page, which is Read.
**Context:** App, never the Sheet. Nothing here prints.
**Authority for what the surfaces must do:** `.planning/REQUIREMENTS.md` (confirmed 2026-11-29).

Words in "quotes" are proposed screen words. Every one is a proposal until Mark approves it. Lines marked **Assumption** are mine and Mark can overturn them.

Component names are with a capital first letter (Button, State block) and are defined in `v21-control-inventory.md`, beside this file. They are names for the library, not screen words.

Two working words are used throughout and both are open labels (see part 7): **this device's copy** for what is stored on the device, and **online copy** for the central store.

---

## 1. Job and audience

Mark, on the Mac, the iPad or the iPhone, in the middle of something else: developing a recipe, or recording a batch at the machine with wet hands. He did not come to manage storage. He needs three things from these surfaces, in this order:

1. **To know without asking that his work is safe.** One glance at the bar tells him whether what he saved has been sent, how much is still waiting, and whether anything needs him.
2. **To deal with a problem when he chooses.** Nothing covers the page and nothing stops a save. A save always lands on the device.
3. **To find the few actions in one place:** send now, sign in again, sign out, update, see whether the browser will keep the copy, read the policy.

Later people on the allow list have the same three needs.

## 2. Outcome and proof

- **Primary task:** read one short line in the bar and carry on. Success is that Mark never wonders "did that go?" and never loses a save to a sign-in, an update or a lost connection.
- **Secondary task:** open one page, see everything that is true about this device, and press at most one button.
- **Product truth these surfaces must tell honestly:**
  - Sending only happens while the app is open (Safari sends nothing in the background). So the **count of waiting changes** is the most important thing the bar says.
  - "Up to date" is said only when nothing is waiting and the last check succeeded. It is never shown while changes wait.
  - Offline is a normal state, not a fault. Its words are calm and ask for nothing.
  - A Safari tab's copy can be cleared by Safari after seven days without use; a Home Screen copy is kept. Only changes still waiting are at risk. That is the reason given for the Home Screen advice.
  - The Home Screen app is a separate copy: it signs in once and gets its own copy.

## 3. Selected direction

**Visual authority:** the built App context, unchanged: the shell bar, the place control (`.shell__place`), the filled and outline actions, the one 10px radius, the 44px floor, the page notice card, the App grotesk. No new colour, face, shadow or motion. This is not a new visual world.

**Thesis: one line and one page.**

- **The line** is the **Bar status item**: a **Status mark** and words, in the Place's shape. It is always there, it always says the most pressing true thing, and it is always a link to the page. It never becomes a button, a menu or a banner.
- **The page** is one new destination. It opens with a **State block** (the same words said large, their detail and one **Button**), and under it holds the sections that do not change: Sign-in, This device, App, Policy.
- **Everything else rides on those two.** Only two surfaces sit outside them: "Getting your copy" (there is no app to show yet) and the existing page notice for "updated from another device" (it is about the page the maker is on).

**How state is carried without colour.** Words first, then the shape of the mark, then (for needs attention) an outline around the item. The mark and the words are App ink in every state. No destination colour, no rail, no sprinkle, no underline: those mean place. No red, amber or green anywhere.

| State | Mark (shape only, ink) |
|---|---|
| Up to date | tick |
| Changes waiting | open circle |
| Sending | arrow up |
| Offline | circle with a slash |
| Needs attention | exclamation mark, and the item takes a 1px ink outline at the App radius |

**Assumption:** the needs-attention outline is in ink, so it cannot be read as the blue outline action. The marks are still (no spin); the App has no approved motion beyond its one 120ms transition.

**Focal moment:** the **State block**. One sentence as a Block heading (lead-name role) saying what is true, one line under it saying what that means, and one button. When all is well it reads "Up to date" and the button is "Send now" as an outline action.

**Sequence the maker lives through:** first sign-in ("Getting your copy", then "Ready") → ordinary use (the line moves between Up to date, waiting, Sending, Offline) → about once a month "Sign in again" → after Mark deploys, "Update ready" → rarely, "1 thing to look at".

**Implementation consequence:** one new route, one Bar status item, one Announcer in the shell, one State panel that stands in for the routed page, and the Page notice. Every control on these surfaces is a shared component from the library; none is styled by where it sits (COMP-01). The shell itself is not swapped (COMP-04): only the Bar status item is added to it. No dialog component, no banner component, no toast beyond the Page notice.

## 4. Scope and boundaries

**In scope (one brief, one grammar):** the twelve items listed in the inventory below.

**Draw targets:** 1366 wide only, iPad landscape and Mac. At 1366 the shell is in its fly-out state (724 to 1589), so the bar is the sticky 57px bar.

**Untouched:** the Sheet, print, the six places and their colours, the rail order, Search, Import and Export and their words, the page notice's shape and position, every existing save notice. Saving a batch still says what it says today; no sending words are added to it.

**Not ours:** Cloudflare's login page and its one-time code email.

**Anti-goals**

- No dialog, sheet, scrim, banner or anything that covers the page or moves it.
- No state shown by colour, and no coloured dot.
- No words from the technical vocabulary on screen: sync, conflict, session, server, cache, service worker, storage quota, build, token, queue.
- No use of the word "version" for the app. A version is a recipe's version. The app has an "update".
- No screen for choosing between two copies (CLASH-02).
- No per-record waiting mark, no activity list, no device list, no "send first" at sign-out (all deferred in REQUIREMENTS).
- Nothing in the hand. The app wrote every word here.
- No phone boards.

### Inventory

| # | Surface | Req | Lives | Proposed words |
|---|---|---|---|---|
| 1 | Sending state | SYNC-05 | Bar status item, State block, Announcer | See the state list in part 5 |
| 2 | Send now | SYNC-04 | State block | Button "Send now". After: "Sent 14:02" or "Nothing to send. Checked 14:02" |
| 3 | First sign-in | SYNC-01, SYNC-02 | State panel, in place of the routed page | Title "Getting your copy". Line "Recipes, versions and batches are being copied to this device." End: title "Ready", line "Your copy is on this device. Sprinkles now works without a connection.", button "Start" |
| 4 | Sign in again | SIGN-04 | Bar status item (needs attention), State block | Bar "Sign in again". Page: "Sign in again", "Your sign-in ran out. Your changes are safe on this device and will send once you sign in.", button "Sign in again" |
| 5 | Sign out | SIGN-05 | Page, Sign-in section: In-place choice | Line "Signed in as mark@…". Button "Sign out". Opened: "Keep this device's copy?", warning when changes wait "3 changes have not been sent. They stay on this device only.", buttons "Cancel", "Sign out and keep copy", "Sign out and remove copy" |
| 6 | Update the app | STORE-04 | Bar status item (needs attention), State block | Bar "Update needed". Page: "Update needed", "This device has an older Sprinkles. Changes will send after you update. You can still read and export.", button "Update now" |
| 7 | New update ready | OFFL-02 | Bar status item (second phrase), page App section | Bar "· Update ready". Page: "Update ready", "Update when you like. It also happens next time you open Sprinkles.", button "Update now" |
| 8 | Kept storage and Home Screen advice | OFFL-03 | Page, This device section | Granted: "Browser will keep this copy." Not granted: "Browser may clear this copy if Sprinkles goes unused." Advice (iPad and iPhone, Safari tab only): "Add Sprinkles to Home Screen", "Safari can clear a tab's copy after seven days without use. Home Screen copy is kept. Tap Share, then Add to Home Screen. You will sign in once there." From the Home Screen: "Opened from Home Screen. Copy is kept." |
| 9 | Updated from another device | SYNC-06 | Page notice, on the page concerned | Nothing open: "Updated from another device." With a form or a kept draft open: "Changed on another device. Your changes are safe. You will see it after you save or cancel." |
| 10 | A clash | CLASH-02, CLASH-03 | Bar status item (needs attention), Entry row in "To look at" | Bar "1 thing to look at". Entry, same part changed twice: "Batch 12 Nov, Pineapple. Changed on two devices. Last change was kept. Other copy is saved." Entry, late edit to a fixed version: "Pineapple, version 2. Edit arrived late. Version 2 has a batch, so it stays as it was. Edit is saved as copy." Controls: link "Open batch" or "Open version", button "Clear" |
| 11 | A record set aside | SYNC-08 | Bar status item (needs attention), Entry row in "To look at" | Entry: "Batch 12 Nov, Pineapple. Could not be sent. Everything else went. It is still on this device." Controls: link "Open batch", button "Clear" |
| 12 | Privacy and network policy | POLICY-01 | Its own page (Read), linked from the page's Policy section and from "Getting your copy" | Link "Privacy and network policy". Headings: "What is sent", "Where it is kept", "Who can read it", "What stays on this device", "When Sprinkles connects", "What Sprinkles never does", "How to remove everything", "Lost device", "Changes to this policy" with a date |

Two surfaces the requirements imply and do not name, listed so a builder does not invent them:

| # | Surface | Req | Lives | Proposed words |
|---|---|---|---|---|
| 13 | Could not send | SYNC-03 | Bar status item (needs attention), State block | Bar "Couldn't send". Page: "Couldn't send 3 changes", "Sprinkles will try again. Your changes are safe on this device.", button "Send now" |
| 14 | Signed out, copy kept | SIGN-05 | State panel, in place of the routed page | "Signed out", "A copy is kept on this device. Sign in to open it.", button "Sign in". **Assumption:** nothing of the copy is readable while signed out; see part 7 |

### What each surface is built from

Every part is a library component. Nothing below is a raw control.

| # | Surface | Components |
|---|---|---|
| 1 | Sending state | Bar status item with a Status mark; State block (Status mark, Block heading, Result line, Button); Announcer |
| 2 | Send now | Button (Filled when changes wait or a send failed, Outline otherwise) in the State block; Result line |
| 3 | First sign-in | State panel (Working, Done, Stopped) with a Page title, a count in words, Button Filled "Start" or "Try again", Link Standalone to the policy |
| 4 | Sign in again | Bar status item in attention; State block with Button Filled |
| 5 | Sign out | Section heading; Result line "Signed in as …"; Button Outline "Sign out"; In-place choice (Block heading, warning line, Button Outline "Cancel", Button Filled "Sign out and keep copy", Button Outline "Sign out and remove copy") |
| 6 | Update the app | Bar status item in attention; State block with Button Filled |
| 7 | New update ready | Bar status item, second phrase; Section heading; Result line; Button Outline "Update now" |
| 8 | Kept storage and Home Screen advice | Section heading; Result line Plain for the storage line; Result line Advice for the Home Screen advice |
| 9 | Updated from another device | Page notice, Timed or Staying; Announcer through the notice |
| 10 | A clash | Bar status item in attention; Section heading "To look at"; Entry row with Link Standalone and Button Word "Clear" |
| 11 | A record set aside | As 10 |
| 12 | Policy | Reading layout with Page title, Section headings, Link Back; reached by Link Standalone |
| 13 | Could not send | Bar status item in attention; State block with Button Filled |
| 14 | Signed out, copy kept | State panel (Signed out) with Page title and Button Filled "Sign in" |

Not used on any v2.1 surface: Text field, Prose field, Menu, Checkbox, Radio, Segmented, Axis mark, Chip toggle, Field, Fold row. They are designed in the same pass and built in the library phase (COMP-02).

## 5. States and ranges

### The line in the bar: what it says

The line is one phrase, or two joined by a middle dot. It never wraps.

**First phrase, the state.** Exactly one, taken from the top of this list down:

| Order | State (SYNC-05) | When | Bar status item words | State block, Result line | Button in the State block |
|---|---|---|---|---|---|
| 1 | Needs attention | Sign-in ran out | "Sign in again" | "Your sign-in ran out. Your changes are safe on this device and will send once you sign in." | "Sign in again" (Filled) |
| 2 | Needs attention | Data version behind | "Update needed" | "This device has an older Sprinkles. Changes will send after you update. You can still read and export." | "Update now" (Filled) |
| 3 | Needs attention | A send was refused or failed, not for lack of a connection | "Couldn't send" | "Sprinkles will try again. Your changes are safe on this device." | "Send now" (Filled) |
| 4 | Needs attention | Entries in "To look at" | "1 thing to look at" / "3 things to look at" | "Nothing is lost. See below." | "Send now" (Outline) |
| 5 | Offline | No connection | "Offline" | "Changes are kept on this device and send when the connection returns." | "Send now" (Outline) |
| 6 | Sending | A send or a check is running | "Sending" (a check with nothing to send: "Checking") | "Sending 3 changes." | "Send now" (Outline) |
| 7 | Changes waiting | Online, changes not yet sent | "3 changes waiting" / "1 change waiting" | "Saved on this device, not yet sent." | "Send now" (Filled) |
| 8 | Up to date | Nothing waiting and the last check succeeded | "Up to date" | "Last sent 14:02." (a date as well when not today) | "Send now" (Outline) |

**Second phrase, at most one**, in this order: the waiting count when the first phrase does not already say it ("· 3 waiting"), otherwise "· Update ready". Examples: "Offline · 3 waiting", "Sign in again · 3 waiting", "Up to date · Update ready".

**Rules**

- The bar says the most pressing thing; the page says everything. So "1 thing to look at" can hide "Offline" in the bar; the page still says both. **Assumption**, and Mark may prefer Offline to win.
- Offline and a run-out sign-in cannot be told apart without a connection. With no connection the line says "Offline".
- "Sending" is shown only when it lasts long enough to read, so an ordinary save does not make the bar flicker. **Assumption:** the threshold is the builder's to measure, about half a second.
- The time lives on the page, not in the bar, so the bar's words change only when the state does. **Assumption** (the research put the time in the bar).
- "Send now" is always present and never disabled (the App has no approved disabled state). Pressed with no connection it answers in the State block's Result line: "No connection. Changes stay on this device."

**Announcing (screen reader).** One Announcer (polite) in the shell, separate from the Bar status item. It speaks the bar words, once, on each change of state, with these limits: it does not speak "Sending" or "Checking"; it does not speak "Up to date" after an ordinary save that went straight through; it does speak "Up to date" on coming back from Offline, from needs attention, or from a wait the maker could see. Needs attention is spoken once per cause. **Assumption:** polite, not assertive, because Mark chose "never interrupt"; the research proposed assertive for failures. The link's accessible name is the page's name followed by the words, for example "[page name]: 3 changes waiting".

**Ranges**

| Thing | Least | Usual | Most | Note |
|---|---|---|---|---|
| Waiting count | 0 | 0 to 3 | dozens after an Import or a long offline spell | The number is said in full; no "99+" |
| Bar words | "Offline" | "Up to date" | "3 things to look at · 12 waiting" | The longest must fit the 1366 bar beside Search, Import and Export; measure it on the board in WebKit |
| "To look at" entries | 0 (section left out of the markup) | 0 | a handful | Newest first; each is cleared by hand |
| Records on first sign-in | the seed | a few hundred | a few thousand in time | Progress in words: "120 of 340" |
| Email | short | Mark's | long | Wraps; never truncated |
| Policy | — | one page, nine short sections | — | Reading measure about 65 characters |

### Other states that matter

- **Getting your copy:** getting (with a count), ready, and stopped: "Couldn't finish. Nothing was changed on this device.", button "Try again". No part-copy is ever usable. "Ready" is said only when both the records and the app itself are stored for use without a connection.
- **Sign out:** closed; opened with nothing waiting; opened with changes waiting (the warning line appears and "Sign out and remove copy" becomes "Remove copy and 3 unsent changes"); opened with no connection (adds "No connection. This device signs out fully when it next connects."). "Sign out and keep copy" is the filled action in every case.
- **Kept storage:** granted; not granted; the browser gives no answer ("Browser did not say whether it will keep this copy.").
- **Update:** none; ready; needed and ready; needed and not yet downloaded ("Connect to get the update.").

## 6. Interaction and layout

**Bar status item.** Sits in the bar's tools group as its first item, to the left of Search, so its changing width grows into the empty middle of the bar and Search, Import and Export never move. It is a link that owns its look, 44px tall, in the Place's shape. On its own page it takes the current-place treatment like any place (subtle surface, weight 600). **Assumption:** first in the group also means first in Tab order in the bar's tools, ahead of Search. Today Search is the document's first focusable control and the iPad's Tab exit depends on that boundary, so this needs a Tab-walk on the iPad before it is called done.

**The page, top to bottom, one column at the App's reading width.** Each section has a heading that reads as a heading, in a role the items under it do not share.

1. **Heading, Page title:** the page's name (open label).
2. **State block:** Status mark, Block heading, Result line, one Button. Always present.
3. **To look at:** a Section heading and Entry rows, only when there are entries; left out of the markup when empty. Each Entry row: what and when, what happened in a plain sentence, then a Link (Standalone) and a Button (Word) "Clear".
4. **Sign-in:** "Signed in as …", "Sign out". The keep-or-remove question is an In-place choice: it opens under the Button, pushes the rest down, and puts focus on its Block heading. "Cancel" is first and closes it, returning focus to "Sign out".
5. **This device:** the kept-storage line, then the Home Screen advice when it applies.
6. **App:** "Update ready" and "Update now" when there is one; otherwise one quiet line, "Sprinkles is current."
7. **Policy:** the link "Privacy and network policy".

**Controls.** Button and Link only, from the library. No native input, select, checkbox or radio on these surfaces, so iPadOS has no Tab hole to fall into. The keep-or-remove choice is two buttons, not radios.

**Feedback.** Every button's result is said in words next to it and through the polite region: "Send now" changes the State block; "Clear" removes the entry and moves focus to the next entry, or to the State block's heading when it was the last. Nothing moves except where the maker pressed.

**Getting your copy.** The shell's bar is drawn; the main area holds a State panel: Page title, one line, the count in words and a Link to the policy. No scrim. The places lead nowhere useful yet, so the nav is not offered until "Start". "Start" goes to the address the maker first opened.

**Sign in again.** The button leaves for Cloudflare's page and comes back to the page it was pressed on, with every waiting change and every kept draft intact. **Assumption:** "where they were" in SIGN-04 means the page the maker pressed the button on. A maker in the middle of a batch record can finish and save first; the save lands on the device.

**Updated from another device.** Uses the Page notice exactly as built: polite, bottom of the window, five seconds when nothing is open. When a form or a kept draft is open the notice stays until the form closes, and the page under the form is not rewritten.

**Policy page.** The Reading layout, in the App context: title, the date it was last changed, nine short sections with plain headings, a way back to the page. Body in the App body role at a reading measure. The wording of the policy is Mark's to approve as its own piece (POLICY-01), not settled by this brief.

**Width.** Drawn at 1366. The page is a single column, so it holds at 393 without a board. Below 724 the bar scrolls away and its tools live in More, so the line is not always in view on a phone; see part 7.

## 7. Constraints and open decisions

**Constraints a builder must hold**

- Every control on these surfaces is a shared component that owns its look, switched only by Sheet or App; here always App (COMP-01). A scan test fails on a raw control (COMP-03). The library phase comes first; these surfaces are built on it. No existing destination is swapped (COMP-04).
- Every visual value through a token in `tokens.css`; no literals. The five marks are drawn in the shell's own icon grammar (20px, 1.5 stroke).
- State is never carried by colour. Check each state in forced colours.
- Every control reachable by Tab on the iPad; the library's Button and Link carry the Tab rule; `tabindex-scan.test.js` must pass.
- Nothing here appears in print: the bar is already outside the printed pages, and the new page and the first-run state need no print form.
- "Ready" and "Up to date" are promises. Neither is shown until it is true.
- No third-party script or font (POLICY-02). The marks are inline, like the shell's.
- Measured in Playwright WebKit at 1366 with a coarse pointer as well as Chromium. Device results stay unverified until Mark confirms them on the iPad.
- The existing note for Sid on section rhythm (`.planning/notes/2026-10-01-for-sid-section-rhythm.md`, not promoted) applies to the new page in one respect only: its section headings must not read as one more item. This brief does not act on that note otherwise.

**Open decisions (Mark's)**

1. **The page's name.** Candidates: "This device", "Your copy", "Sign-in and device". Not chosen. The name also leads the Bar status item's spoken name.
2. **The name for the central store on screen.** Candidates: "online copy", "main copy", "central copy". This brief avoids needing it in most lines, but the policy and the clash entries need one word.
3. **What a maker can do with a kept copy (CLASH-02, CLASH-03).** The requirement says the other copy is kept and the maker is told, with no new screen. Options: (a) told only, and the copy is reached through Export; (b) each entry also offers "Save copy" as a file; (c) a late edit to a fixed version shows as its own version in History. This brief draws (a) and nothing more.
4. **What "Clear" does to a record that was set aside (SYNC-08).** Options: (a) it only removes the entry and the record stays on the device, unsent; (b) the entry cannot be cleared until the record goes. This brief draws (a).
5. **After sign-out with the copy kept, what the device shows.** This brief assumes a "Signed out" page with "Sign in" and nothing readable. The other option is that the kept copy can still be read and exported while signed out.
6. **Signing in again on a device that kept a copy with unsent changes.** SYNC-02 says first sign-in replaces what is on the device; SIGN-04 says no waiting change is lost. Which rule governs the same person returning after "Sign out and keep copy" decides the warning's wording.
7. **Where the line lives below 724.** On a phone the bar scrolls away, so the state is not always in view. Phone boards are out of this milestone. Options: (a) accept it for now, with the line in the bar and in More; (b) draw a phone placement now. This brief assumes (a) and says plainly that SYNC-05's "always" is not met on the iPhone until it is drawn.
8. **Home Screen advice at the "Ready" moment.** Mark placed the advice on the page. It could also appear as one line under "Ready" on an iPad or iPhone Safari tab, which is the moment it is most useful and before a second copy has been fetched. Not drawn unless Mark asks.
9. **Whether the page is also listed in the rail.** This brief assumes no: the Bar status item is its one door, as Search's is.
10. **Polite or assertive for needs attention.** This brief assumes polite.
11. **The library's own open decisions** are listed in `v21-control-inventory.md` (the two App field variants, segmented corners, the prose field's box, the editors' paper column, the App checkbox, disabled, hover and pressed, Place, Word against Link). Hover and pressed bear on these surfaces; the form-control ones do not.
12. **The policy's wording.** A separate look for Mark; this brief fixes only its headings and where it is reached.

**Assumptions made, in one list:** the two working words; the ink outline for needs attention; still marks; the bar says the most pressing thing and may hide Offline; "Sending" shown only when readable; the time on the page and not in the bar; "Send now" never disabled; polite announcements with the limits given; the Bar status item first in the tools group and first in its Tab order; "where they were" means the page the button was pressed on; a local save still lands while "Update needed" shows; surfaces 13 and 14; decisions 3, 4, 5, 7, 9 and 10 drawn as stated until Mark answers.
