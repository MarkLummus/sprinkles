---
target: Phase 16's UI surface. Getting your copy and its endings (FirstCopyPanel.jsx, Shell.jsx's first-copy bar), Update needed in the bar and on This device (DeviceState.jsx, ThisDevicePage.jsx, the Bar status item's second phrase), Tools from 724 to 1099 (the Bar list, shell.css), the library pieces on /components, and /privacy before a copy exists (PrivacyPage.jsx). Measured at 1366, 1100, 1099, 1024, 984, 983, 900, 760, 724 and 723, with a coarse pointer
p3_count: 3
url: 
pr: 
title: "Sprinkles"
total_score: 16
max_score: 20
na_heuristics: 
p0_count: 0
p1_count: 0
p2_count: 2
heuristics: [{"n":1,"dimension":"Accessibility","score":3},{"n":2,"dimension":"Performance","score":4},{"n":3,"dimension":"Theming","score":3},{"n":4,"dimension":"Responsive","score":3},{"n":5,"dimension":"Implementation Integrity","score":3}]
target_identity: "file:/Users/mark/Documents/projects/sprinkles/app/src/ui/ThisDevicePage.jsx"
target_fingerprint: "sha256:7e957788c429b1e23ef98fc152a89aefe2f1d1ac5649fc34520f7a13bea8a513"
target_path: /Users/mark/Documents/projects/sprinkles/app/src/ui/ThisDevicePage.jsx
timestamp: 2026-12-14T02-37-42Z
slug: app-src-ui-thisdevicepage-jsx
---
Method: Impeccable audit (5 dimensions, /20), run by Sid as the Phase 16 UI review (`.claude/skills/gsd-ui-review/`, the verify:post hook). Target: main at 325ae7ad; the last commit to touch `app/src` is 13b24461. The build is a scratch build made with `SPRINKLES_CENTRAL=on` into `/private/tmp/claude-501/s/758992768309/scratchpad/sid-ui-review/dist` (app/dist untouched). It was served by a small static server of the audit's own on a free 127.0.0.1 port, service workers blocked, with `/api` answered by the phase's `routeApi` (`16-api-fake.mjs`) and a device joined by its `joinDevice`. Sign in again was made with a real HTTP 302 from the audit's server, because WebKit refuses a fulfilled 302. A behind device was made by joining and then answering `/api/state` with 426. No Vite server was started; the existing `vite preview` (PID 14958) and the LAN test server on 8391 were not touched or read.

Engines: Playwright WebKit and system Chrome (`channel: 'chrome'`), `hasTouch`, 1366 by 1024 unless a width is named. WebKit first, Chrome in brackets where it differs. This is not a repeat of the phase's board conformance (copy 3806 checks, behind 1294, tools 4224, boards 122 cells, all passing); it is the judgement of the built surface against `.impeccable/design-full.md`, PRODUCT.md, the decision register, 16-CONTEXT D-08 to D-14 and sketches 018 and 021.

The target is `app/src/ui/ThisDevicePage.jsx`, because the first P2 lives there, so this snapshot self-closes when that file changes. It supersedes the Phase 15 snapshot (2026-12-07T14-15-25Z, Shell.jsx), which self-closed when this phase changed that file. That snapshot's P2 (Update pushing Search, Import and Export between 724 and about 775) is answered by this phase's Tools button; see Positive Findings.

Notes for Sid touched: `.planning/notes/2026-10-01-for-sid-section-rhythm.md` (not promoted), only in that a block's lead must not read as one more page title: on This device the title is 34px/800 and the State block's lead 28px/700 inside a 1px ink box, 20 under the title. `.planning/notes/2026-11-29-v21-sync-surfaces-brief-draft.md` is the brief these surfaces came from. Nothing beyond this audit was acted on.

## Audit Health Score

| # | Dimension | Score | Key Finding |
|---|-----------|-------|-------------|
| 1 | Accessibility | 3 | Every state moves focus to its title and says itself once; every control is 44 tall and named; but the browser title is "Sprinkles" on every new page and state (P3), and an outside tap on the open Tools list drops focus to the body (P3) |
| 2 | Performance | 4 | No animation, no page error, no request to another origin by the app; the first-copy code is only in the switch-on build |
| 3 | Theming | 3 | Every new value reads a token; no literal in the new CSS. Phase 14's Steps-on-Notebook-tokens P3 is carried, not re-measured |
| 4 | Responsive Design | 3 | 724 to 1099 is now sound (bar 57 tall, gutter 48, no overflow at any width). Below 724 a behind device says nothing anywhere (P2) |
| 5 | Implementation Integrity | 3 | /this-device with nothing to say is a title on an empty page, and it is where the page's own Update lands (P2); one board cell cannot be reached (P3) |
| **Total** | | **16/20** | **Good** |

## Implementation Integrity Verdict

**Pass, with two undrawn states.** What was drawn is built as one system: library pieces only, App context, grotesk throughout, ink outline and a shape for attention, no colour for state, the approved words character for character. The two gaps are both states no board draws: This device when the device is not behind, and the sync state below 724.

## Executive Summary

- Audit Health Score: **16/20** (Good).
- Issues: P0 0, P1 0, P2 2, P3 3.
- Top issues: (1) This device is an empty page when the device is not behind, reached by the page's own Update; (2) below 724 a behind device shows no sign; (3) focus falls to the body after an outside tap closes Tools; (4) the browser title never names the page.
- Next steps: two decisions for Mark (what This device shows on an ordinary day in Phase 16; where the sync state lives below 724), then one `/gsd-quick-batch` for the two P3s, and Sid's canvas pass for the board cell.
- Nothing here is device-verified. The app was deployed to sprinkl.es on 2026-12-13; this audit did not read it.

## Measured

| Measure (WebKit; Chrome in brackets) | Decision | Built |
|---|---|---|
| The bar before the copy, every panel state and /privacy | D-14 | wordmark only, a `p` not a link, 114 x 26 at x 92; no Places, no tools; bar 57 tall, sticky |
| Panel title | 021 "title 34/800" | 34px/800, 18.42:1, at y 137; takes focus in every state, ring 2px solid ink, offset 2, corner 4 |
| Panel body | 021 "line 15/400" | 15px/400, line height 22.5, 598.9 wide (542.1), one or two lines (28 to 102 characters), 12 under the title |
| Count | Counted-in-Grotesk Rule | "20 of 39", 14px/600, tabular, 12 under the body |
| Actions | 44px touch target | Start 75.7 x 44 (74.4), Try again 104.1 x 44 (102.4), Sign in 87.6 x 44 (87.4), 20 under the body; the policy link 12 right of the button, its words 18.2 tall with the library's 44 hit area |
| Button and link contrast | WCAG AA | 4.55:1 (14px/600 on the filled action; the TextLink colour, as Phase 14) |
| Said aloud | 021 "Said aloud" | one polite `p[role=status]`: "Getting your copy.", "Ready.", "Couldn't finish.", "No connection.", "Sign in again."; empty on Update needed, where the title's focus says it |
| Try again while still offline | D-12 | title goes to "Getting your copy" and back to "No connection"; the region says both; focus returns to the title |
| Tab order on the panel | decision 30 | Working: the policy link. Endings: the button, then the policy link. Ready: Start. Update needed with no build: nothing to Tab to, the title holds focus |
| /privacy before the copy | D-11 | Back link reads "Back", goes to the panel's address ("/" when opened straight); Back shows the panel at "20 of 39" with the title focused; no Home Screen advice in an iPad Safari user agent; every other word as after the copy ("Home") |
| Panel at 1024, 724, 723 | none drawn | `scrollWidth` = window; below 724 the bar is static and 62 tall, the page gutter 20 |
| Status item, behind, 1366 | D-08, 021 place A | "Update needed", 165.5 x 44 at x 765 (163 at 771), 20 left of Search; 1px ink outline, corner 10, attention mark `aria-hidden`; name "This device, Update needed" |
| Status item on its own page | 018 current | subtle surface, weight 600, 169.3 wide: grows 3.8 to the left, Search does not move (950.5) |
| Search, Import, Export with the item | "never move from 1100 up" | 950.5, 1081.4, 1209.8 (954, 1083.8, 1210.8), as built before |
| This device, behind, no build waiting | R4_Behind behind3 | title at y 117; State block 640 x 121.2, 20 under the title, 1px ink, corner 10; lead 28px/700; detail 15px/400, 550 wide, 2 lines; no button |
| Bar from 1099 to 724, behind | D-09 | Tools 100.2 x 44 (98.7), right gutter 48 at every width; the item 20 left of Tools; bar 57 tall; `scrollWidth` = window at 1099, 1024, 984, 983, 900, 760, 724 |
| Room, wordmark group to the item at 724 | 20 wanted | 184.3 (188.3) with "Update needed" and no Update |
| Tools list open at 1024 | 018 decision 45 | 125 x 146 (123.8 x 146), 6 below the bar, right gutter 48, no shadow, corner 10, 1px divider border; rows 111 x 44 (109.8), 14px/400; `aria-expanded` true, `aria-controls` the list; focus stays on Tools |
| Tools keyboard | decision 45 | Tab: Search, Import, Export, then the page (list closes); Escape from a row closes and focuses Tools |
| At 723 | sketch 020 D-16 | no tools in the bar |
| /components | D-09 "library first" | 11 Bar list specimens (6 open), the second-phrase status item, the undated Reading layout; `scrollWidth` 1366 |

## Detailed Findings by Severity

### [P2] 1. This device is a title on an empty page when the device is not behind, and the page's own Update lands there
- **Location:** `app/src/ui/ThisDevicePage.jsx` (the `behind ? … : null` branch); `app/src/offline/newBuild.js:147` (`location.reload()` in place).
- **Category:** Implementation Integrity (an undrawn state).
- **Evidence:** on a joined device at the central version, `/this-device` renders one element in `main`: the h1 "This device", 183.9 x 39.1 at y 117, in a main 967 tall. No State block, no line, no link out; the bar has no status item, so nothing in the bar is current either. The same in both engines. Update reloads the page where it stands (`takeNewBuild`'s `location.reload()`), so a maker who presses Update in the State block comes back to this empty page. The press itself was not run here (no service worker in this method); the empty render is measured and the reload target is read from the code.
- **Decision it breaks:** the standing axis "blank stays visibly blank" (a page with nothing to say must say so, not look unfinished), and the sketch as the single authority: `update-needed.html` draws "After Update" as the bar only ("the page reloads on the new build, and the item moves on"), and the ordinary day is `this-device-page.html` (R4_Page), which is Phase 17's. Phase 16 ships the route without either.
- **Who sees it:** every maker who updates from the page's own button, and anyone who opens the address or goes Back to it. Deployed today.
- **Fix:** a decision for Mark, then `/gsd-quick`. Options: (a) Phase 16 shows R4_Page's ordinary-day State block lead and line only (approved words, no Send now, no list), recommended; (b) the page sends a device that is not behind to Home until Phase 17 builds the rest; (c) leave it until Phase 17. If (a) or (b), Sid adds the cell to `update-needed.html`'s generator first so `16-behind-conform.mjs` has a board cell to hold it to.
- **Suggested command:** /impeccable shape (the cell), then `/gsd-quick`.

### [P2] 2. Below 724 wide a behind device says nothing
- **Location:** `app/src/ui/Shell.jsx` and `app/src/styles/shell.css` (the tools are left out below 724).
- **Category:** Responsive Design.
- **Evidence:** behind device, 723 wide, both engines: 0 links to `/this-device` on Home, the polite region empty, the words "Update needed" nowhere on Home. At 724 the item is there (165.5 x 44 at x 390.3). The page itself fits when opened by address at 723 (State block 20 to 660, `scrollWidth` 723). Saves still land and wait (D-08), so the maker's changes queue with no sign.
- **Decision it meets and the one it misses:** sketch 020 D-16 ("Below 724 there is no Update: the bar has no tools there. A new build starts on the next open") was Mark's answer for the Update offer, which heals itself on the next open. It was never asked for a state: "Update needed" with no build waiting does not heal on the next open, and Phase 17's Offline, Sign in again and Couldn't send will have the same hole. STORE-04 and D-08 say the bar reads "Update needed · N waiting"; below 724 nothing reads anything.
- **Who sees it:** an iPad window under 724 (the 12.9-inch Split View halves) and any phone. Phone work is deferred, so 393 was not audited; this is the iPad's narrow window. Device-unverified.
- **Fix:** no build now. A decide row for Mark before Phase 17 plans its bar: where the sync state lives below 724 (a line in More beside Search, a line at Home's head, or nothing until phone work opens). Sid draws the pick; Phase 17's plan builds it with its other states.
- **Suggested command:** /impeccable adapt (on the canvas, into the Phase 17 plan).

### [P3] 3. An outside tap closes Tools and drops focus to the body
- **Location:** `app/src/ui/library/BarList.jsx` (`handlePointerDown`).
- **Category:** Accessibility.
- **Evidence:** Tools opened by keyboard, then a tap on a blank part of the page at (500, 700): the list closes and `document.activeElement` is `BODY`, in both engines, by mouse and by touch, whether focus was on Tools or on the Search row. The component's own comment says focus returns to Tools when the tap lands on nothing focusable; the handler's `focus()` runs on pointerdown and the browser's own mousedown then clears it. Escape is right: the list closes and Tools has focus.
- **Decision it breaks:** sketch 018 decision 45 as the component records it (BarList.jsx's closing rules); the board says only "an outside tap" closes it. WCAG 2.4.3 is not failed, since the next Tab starts from the tap, but a hardware-keyboard maker on the iPad loses their place. Device-unverified.
- **Fix:** `/gsd-quick` (the cause needs measuring in WebKit): restore focus after the click settles, or decide focus is meant to follow the tap and correct the comment and its test.
- **Suggested command:** /impeccable harden.

### [P3] 4. The browser title is "Sprinkles" on every new page and state
- **Location:** `FirstCopyPanel.jsx`, `ThisDevicePage.jsx`, `PrivacyPage.jsx`.
- **Category:** Accessibility (WCAG 2.4.2, Page Titled).
- **Evidence:** `document.title` is "Sprinkles" on all six panel states, on `/this-device` and on `/privacy`, in both engines. RecipePage, CreationPage and PrintSheet set their own. A tab list or a Safari tab overview cannot tell "Sign in again" from Home.
- **Fix:** `/gsd-quick-batch` with finding 3: This device and Privacy set "This device · Sprinkles"-style titles in the form the recipe page uses; the panel keeps "Sprinkles" (Mark may prefer that; it is one line either way).
- **Suggested command:** /impeccable harden.

### [P3] 5. Board cell `why1` draws a state the app cannot reach
- **Location:** `.planning/canvas-generators/p16d.py` → `.planning/sketches/021-sync-in-the-bar/getting-your-copy-additions.html`.
- **Category:** Implementation Integrity (the sketch as the single authority).
- **Evidence:** `why1` draws the Too old panel with the page notice of a refused Update. The notice comes only from a kept draft that cannot be written, and no pen is mounted while the panel stands; `16-copy-conform.mjs` declares it not measured. Nothing is wrong on screen.
- **Fix:** none in `app/`. Sid's canvas work: take the cell out of `p16d.py` (or mark it as not a target), regenerate, read the artifact root, publish and snapshot. It rides with the privacy-page redraw Mark decided on 2026-12-14 (the Home Screen steps naming Tools), which is queued separately.
- **Suggested command:** none in the app.

## Patterns & Systemic Issues

- **A route ships before its ordinary state is drawn.** Phase 16 built `/this-device` for one state of a page whose other states are Phase 17's. A page that exists must have its quiet state drawn in the phase that ships the route.
- **Below 724 keeps being answered one item at a time.** D-16 answered Update. The sync state was not asked. The next phase adds five more states to the same hole.

## Positive Findings

- **The Phase 15 P2 is gone.** From 724 to 1099 the bar holds the status item and Tools with a 48 gutter at every width measured, 57 tall, nothing moving, 184 clear of the wordmark at 724.
- **No colour carries state.** Update needed is words first, then the attention mark's shape, then a 1px ink outline. The panel's endings differ by title, sentence and button, never by colour. The one filled colour is the companion-blue action.
- **Blank stays blank on the panel.** No count is drawn before the first page arrives; Update needed with no build waiting draws no button and says so in words ("Update shows in the bar when it is ready").
- **Nothing in the bar leads nowhere before the copy** (D-14): the wordmark is a paragraph, not a link, in all six states and on /privacy.
- **Honest failure states.** Every ending says "Nothing was changed on this device", and Ready leaves out the offline sentence where there is no service worker (D-10: "Your copy is on this device.").
- **Focus and speech.** The title takes focus on every arrival and change, including Back from the policy; the region says each state once; a repeated failure is seen and said again.
- **Touch.** Every button and row is 44 tall; the policy link carries the library's 44 hit area.
- **Library discipline.** The panel, the page and the list are library pieces; the new CSS holds no literal.

## Recommended Actions

1. **[P2] /impeccable shape, then `/gsd-quick`:** Mark decides what This device shows when the device is not behind in Phase 16; Sid draws the cell; one quick task builds it and extends `16-behind-conform.mjs`.
2. **[P2] /impeccable adapt (canvas, into Phase 17's plan):** Mark decides where the sync state lives below 724; Sid draws it; Phase 17 builds it with its other states.
3. **[P3] /impeccable harden via `/gsd-quick-batch`:** focus after an outside tap on Tools; page titles for This device and Privacy.
4. **[P3] No app work:** Sid takes `why1` out of `p16d.py` with the queued privacy redraw.
5. **/impeccable polish** after the fixes, re-measured in both engines.

## On record, not filed again

- An address the router does not know (for example `/recipes`) shows react-router's bare "Unexpected Application Error! 404 Not Found" with no bar, before and after the copy. Older than this phase (the router had no error element at 20e6f959); seen here by accident. Worth a bug row for Mark to triage.
- The Tools list at 1024 stands over the top right corner of Home's lead card (list foot at y 209, card top at about 180), over its border and no words, as the board measured.
- Under Chrome's emulated forced colours the attention mark keeps its own ink (stroke rgb(20, 20, 20)) while the item's words take the system colour. The words still say the state. iPadOS has no such mode.
- Phase 14 P3s (Steps on Notebook-named tokens, the 65ch measure, Back dropping focus) and the Phase 15 P3 (R3_Privacy's undrawn blocks): not re-measured, not known to have moved.
- The privacy page's Home Screen steps naming Tools (Mark, 2026-12-14): queued for Sid, not part of this audit.

## Not verified

- Nothing on the iPad, the iPhone, the Mac's Safari or sprinkl.es. Every result is Playwright WebKit and Chrome and is device-unverified.
- Not rendered here, because this method has no service worker and no second build: Ready with "Sprinkles now works without a connection.", Update needed with the Update button (panel and This device), "Updating", the status item beside Update, and "Update needed · N waiting". The phase's conformance scripts hold those to the boards; this audit did not see them.
- The Sign in press and its hop to the login were not run; the panel state was made with a 302 from the audit's own server (Chrome logged that redirect's target, `127.0.0.1:1/login`, which is the stand-in's, not the app's).
- No screen reader ran. What is "said" is the text of the polite region and where focus went.
- 393 and the iPhone: out of scope this phase (phone work deferred). The panel was glanced at 393 for overflow only (`scrollWidth` 393); This device and Tools were not.
- Text scaling, reduced motion and hover under a fine pointer were not exercised.
- `impeccable detect` was not run (blind to JSX), and the audit-storage copy was not written. This snapshot and 16-UI-REVIEW.md are the record.
