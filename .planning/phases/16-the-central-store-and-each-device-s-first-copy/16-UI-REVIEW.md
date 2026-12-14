# Phase 16 UI review

Sid ran the Impeccable audit of the changed surface, the project's override of the generic 6-pillar audit. It is advisory and does not block verify. Source of truth: `.impeccable/critique/2026-12-14T02-37-42Z__app-src-ui-thisdevicepage-jsx.md`.

## Verdict

**Ships. 16/20, Good** (Accessibility 3, Performance 4, Theming 3, Responsive 3, Implementation integrity 3). No P0 and no P1. Two P2s, both states no board draws, both needing a decision from Mark before any build. Three P3s.

What was drawn is built as one system: library pieces only, the approved words, no colour carrying state, every control 44 tall, every state taking focus on its title and saying itself once. The Phase 15 P2 (Update pushing the tools between 724 and 775) is answered by Tools. **Nothing here is device-verified**, and the deployed sprinkl.es was not read.

Method:
- **Build:** a scratch build of main at 325ae7ad with `SPRINKLES_CENTRAL=on` (app/dist untouched), served by the audit's own static server on a free 127.0.0.1 port, service workers blocked, `/api` answered by `16-api-fake.mjs`'s `routeApi`; a device joined with `joinDevice`, then made behind with a 426. Sign in again from a real 302.
- **Engines and widths:** Playwright WebKit and system Chrome, `hasTouch`, at 1366, 1100, 1099, 1024, 984, 983, 900, 760, 724 and 723.
- **Measures:** real DOM only: boxes, computed styles, contrast, Tab walks, the polite region, focus, pictures read by eye.
- **Not a repeat of board conformance** (3806, 1294 and 4224 checks and 122 cells, all passing): the judgement of the built surface against the design text and the decisions.
- **Not run:** `impeccable detect`, which is blind to JSX. No Vite server started; PID 14958 and port 8391 untouched.

## Measured against the decisions

WebKit first, Chrome in brackets.

| Measure | Decision | Built |
|---|---|---|
| Bar before the copy | D-14 | wordmark only, a paragraph not a link, in all six panel states and on /privacy; 57 tall |
| Panel type | 021 | title 34px/800, body 15px/400 at 598.9 wide (542.1), count 14px/600 tabular; all 18.42:1 |
| Panel actions | 44px target | Start 75.7 x 44, Try again 104.1 x 44, Sign in 87.6 x 44; link 12 right of the button with a 44 hit area; 4.55:1 |
| Said aloud | 021 | one polite region, one line per state; empty on Update needed, where the title's focus says it |
| Try again, still offline | D-12 | title and region go to Getting your copy and back to No connection; focus on the title |
| /privacy before the copy | D-11 | "Back" to the panel's address; the panel comes back at "20 of 39"; no Home Screen advice |
| Status item, behind | D-08 | "Update needed" 165.5 x 44 at x 765 (163 at 771), 1px ink outline, named "This device, Update needed"; Search, Import, Export do not move |
| This device, behind | R4_Behind | State block 640 x 121.2, 20 under the title; lead 28px/700; no button with no build waiting |
| Bar, 1099 to 724 | D-09 | Tools 100.2 x 44 (98.7), gutter 48 and bar 57 at every width, no overflow; 184.3 clear of the wordmark at 724 |
| Tools list, 1024 | 018 decision 45 | 125 x 146, 6 below the bar, no shadow; rows 111 x 44; Tab walks Search, Import, Export; Escape returns focus to Tools |
| Below 724 | 020 D-16 | no tools |

## Findings, most severe first

### [P2] 1. This device is a title on an empty page when the device is not behind, and the page's own Update lands there

- **Violated decision:** the standing axis "blank stays visibly blank", and the sketch as the single authority: `update-needed.html` draws "After Update" as the bar only, and the page's ordinary day is R4_Page, which is Phase 17's.
- **Evidence:** on a joined device at the central version, `main` (967 tall) holds one element, the h1 "This device", 183.9 x 39.1 at y 117. No block, no line, no way on, and no status item in the bar. Both engines. Update reloads the page in place (`newBuild.js:147`), so pressing Update in the State block returns the maker to this page. The press was not run here; the render is measured and the reload is read from the code.
- **Fix, as a brief revision:** Mark decides: (a) show R4_Page's ordinary-day State block, lead and line only, in Phase 16 (recommended); (b) send a device that is not behind to Home until Phase 17; (c) leave it for Phase 17. For (a) or (b), Sid adds the cell to the board first, then **`/gsd-quick`** builds it and extends `16-behind-conform.mjs`.

### [P2] 2. Below 724 wide a behind device says nothing

- **Violated decision:** STORE-04 and D-08 (the bar reads "Update needed · N waiting"). Sketch 020 D-16 left the tools out below 724 for the Update offer, which heals on the next open; it was never asked for a state that does not.
- **Evidence:** behind device at 723, both engines: 0 links to `/this-device`, the polite region empty, "Update needed" nowhere on Home. At 724 the item stands 165.5 x 44 at x 390.3. Saves still land and wait, unseen.
- **Who sees it:** an iPad window under 724 (Split View halves). 393 and the phone are out of scope this phase. Device-unverified.
- **Fix, as a brief revision:** no build now. A decide row for Mark before Phase 17 plans its bar: where the sync state lives below 724. Sid draws the pick; it goes into the **Phase 17 plan** with that phase's other states.

### [P3] 3. An outside tap closes Tools and drops focus to the body

- **Violated decision:** sketch 018 decision 45 as `BarList.jsx` records it (focus returns to Tools when the tap lands on nothing focusable).
- **Evidence:** list open, tap at (500, 700) on blank page: list closes, `document.activeElement` is `BODY`, in both engines, by mouse and by touch. Escape is right (focus on Tools).
- **Fix:** **`/gsd-quick`** (the cause needs measuring in WebKit): restore focus after the click settles, or decide focus follows the tap and correct the comment and its test.

### [P3] 4. The browser title is "Sprinkles" on every new page and state

- **Violated decision:** WCAG 2.4.2; the recipe, creation and print pages set their own.
- **Evidence:** `document.title` is "Sprinkles" on all six panel states, `/this-device` and `/privacy`, both engines.
- **Fix:** **`/gsd-quick-batch`** with finding 3: This device and Privacy set a title in the recipe page's form.

### [P3] 5. Board cell `why1` draws a state the app cannot reach

- **Violated decision:** the sketch as the single authority (`getting-your-copy-additions.html`; no pen is mounted while the panel stands).
- **Fix:** none in `app/`. Sid takes the cell out of `p16d.py` with the queued privacy redraw (the Home Screen steps naming Tools).

## On record, not filed

- An unknown address (for example `/recipes`) shows react-router's bare "Unexpected Application Error! 404 Not Found". Older than this phase; worth a bug row for Mark to triage.
- The Tools list at 1024 crosses the corner of Home's lead card, over no words, as the board measured.

## Not verified

- Nothing on the iPad, the iPhone, the Mac's Safari or sprinkl.es.
- Not rendered in this method (no service worker, no second build): Ready with the offline sentence, Update needed with the Update button, "Updating", the status item beside Update, "Update needed · N waiting". The conformance scripts hold those; this audit did not see them.
- The Sign in press, any screen reader, text scaling, reduced motion, fine-pointer hover.
- 393 and the iPhone: out of scope this phase.
