---
phase: quick-261214-rny
plan: 01
quick_id: 261214-rny
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/NotFoundPage.jsx
  - app/src/ui/NotFoundPage.test.jsx
  - app/src/router.jsx
  - app/tests/first-copy-start.test.js
  - app/src/ui/library/StatePanel.jsx
  - app/src/ui/library/pieces.test.jsx
  - app/src/ui/ComponentsPieces.jsx
  - app/src/ui/ComponentsPage.test.jsx
  - app/worker/index.test.js
  - app/sw/routes.test.js
  - .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs
  - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs
  - .planning/quick/261214-rny-not-found-page-look-unknown-address-page-approved-bug-unkn/261214-rny-board-nopage.mjs
  - .planning/quick/261214-rny-not-found-page-look-unknown-address-page-approved-bug-unkn/261214-rny-conform.mjs
autonomous: true
requirements:
  - bug-unknown-address-shows-router-error
  - look-unknown-address-page

must_haves:
  truths:
    - "An address the router has no page for (for example /nothing-here) shows the Shell's bar as on any page and, in the page's place, the State panel's fifth variant: the title 'Page not found', the line 'Sprinkles has no page at this address.' and one Standalone link 'Home' to /. It has no count and no button (sketch 021 decision 10, sketch 018 decision 46)."
    - "The title takes focus on arrival. The browser tab reads 'Page not found · Sprinkles' while the page stands and 'Sprinkles' after leaving it. Nothing is added to the polite region."
    - "The address is not written on the page, and no place is current: nothing in the bar, the Places fly-out, the rail or the tab row carries aria-current."
    - "A notebook-form address that names no recipe or version (/notebook/no-such-recipe/no-such-version, /notebook/no-such-recipe) keeps its own page: 'No recipe found for this version.' with 'Back to the recipe list'."
    - "In a build with SPRINKLES_CENTRAL=on, a device with no copy opened at /nothing-here shows Getting your copy. Start then loads /nothing-here afresh onto the not-found page under the full bar, in Playwright WebKit and in Chrome."
    - "The unknown address reaches the app online through the Worker (run under wrangler dev) and with the server stopped through the service worker, in both engines. Neither app/worker/index.js nor app/sw/routes.js changes."
    - "/components shows the fifth variant beside the other four, held side by side to round-4-no-page-panel.html. The built page is held side by side to address-not-found.html's frames nf1, nf2 and nf3 in Playwright WebKit and in Chrome. Nothing is device-verified."
  artifacts:
    - path: app/src/ui/NotFoundPage.jsx
      provides: "The not-found page: library StatePanel with a TextLink to /, its title focused on arrival, the tab title set while it stands"
      contains: "Page not found · Sprinkles"
    - path: app/src/router.jsx
      provides: "The catch-all as the Shell route's last child"
      contains: "{ path: '*', Component: NotFoundPage }"
    - path: app/src/ui/ComponentsPieces.jsx
      provides: "The fifth variant's stills (round-4-no-page-panel cells 1 to 3) in the State panel section"
      contains: "round-4-no-page-panel"
    - path: .planning/quick/261214-rny-not-found-page-look-unknown-address-page-approved-bug-unkn/261214-rny-conform.mjs
      provides: "The side-by-side check of the built page against nf1, nf2 and nf3 in WebKit and Chrome, through the no-copy path"
      contains: "address-not-found.html"
    - path: .planning/quick/261214-rny-not-found-page-look-unknown-address-page-approved-bug-unkn/261214-rny-board-nopage.mjs
      provides: "13-board-check.mjs spec for round-4-no-page-panel.html"
      contains: "round-4-no-page-panel"
  key_links:
    - from: app/src/router.jsx
      to: app/src/ui/NotFoundPage.jsx
      via: "The Shell route's last child, the catch-all, renders NotFoundPage in the Shell's Outlet. react-router ranks it below every other route."
      pattern: "{ path: '*', Component: NotFoundPage }"
    - from: app/src/ui/Shell.jsx
      to: app/src/ui/FirstCopyPanel.jsx
      via: "With no copy, the Shell renders the provider's Panel in place of the Outlet on every address but /privacy. A catch-all inside the Shell therefore shows Getting your copy, and Start reloads openedAt (main.jsx:76), here /nothing-here."
      pattern: "noCopy && pathname !== '/privacy'"
    - from: .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs
      to: app/src/router.jsx
      via: "ROUTES is read from router.jsx's raw text, and fill turns the catch-all into /nothing-here. That address is opened online through the Worker and again with the server stopped, from the service worker."
      pattern: "/nothing-here"
---

<objective>
Build the page Mark approved for an address that does not exist (`look-unknown-address-page`, Done with no note; sketch 021 decision 10; sketch 018 decision 46). This closes `bug-unknown-address-shows-router-error`. Today an address the router does not know shows react-router's bare error page ("Unexpected Application Error!", "404 Not Found"). It has no bar and no way on. The Shell never mounts, so a device with no copy opened there asks `/api` for nothing.

The fix is a catch-all route as the last child of the Shell. It renders a new page made only of library pieces: the State panel's fifth variant, with the title "Page not found", the line "Sprinkles has no page at this address.", one Standalone link "Home" to `/`, and the browser tab "Page not found · Sprinkles". The title takes focus on arrival. The address is never written, and no place is current. A recipe address that names no recipe keeps its own page. Because the page sits inside the Shell, a device with no copy opened at such an address shows Getting your copy, and Start lands on this page.

Decision 46 is a library change with no new CSS, token or prop. The library's account of the State panel changes to five variants, `/components` shows the fifth variant with the other four, and tests pin it.

Purpose: a mistyped or stale address lands inside Sprinkles with its bar and a way Home, never on a bare router error.
Output: `NotFoundPage.jsx` and its test, one route in `router.jsx`, a real-engine case in `first-copy-start.test.js`, the fifth variant's stills on `/components` with their tests and a board-check spec, every reader of router.jsx's paths taught what the catch-all stands for, and a side-by-side conform script. Nothing is device-verified.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@.claude/CLAUDE.md
@.planning/STATE.md

Work in the git worktree you were given. It has no node_modules: run `npm --prefix app ci` first. That installs the lockfile's existing set and adds or upgrades nothing. Write no Mark's List rows.

The authority is the snapshots themselves, CSS included. Conformance means the board and the built page measured side by side in the same engine. It is never prose or a test count.
- `.planning/sketches/021-sync-in-the-bar/address-not-found.html`: the whole board is on line 2375, and its CSS is on lines 10 to 2372. Frames `data-measure="nf1"` (1366 wide by 420, a device that is not behind), `nf2` (1366 by 420, a device that is behind: the bar holds the status item "This device, Update needed", with no Update button) and `nf3` (678 by 460: the header, the panel and the tab row). `nf0` is the router's error as built and is not a target. The board's markup has no purple `lb-new` frame (that class appears only in its CSS). Its README section "The page for an address that does not exist" (`.planning/sketches/021-sync-in-the-bar/README.md` lines 269 to 294) holds the words, the behaviour and the measures.
- `.planning/sketches/018-control-library/round-4-no-page-panel.html`: the whole board is on line 2375. It has one section, titled "46 · State panel, a fifth variant: no page at this address · proposed", with four cells. Cell 0 (`p46a`) is "No page · on arrival, the title has focus" (the h1 carries `data-state="focus"`), cell 1 (`p46b`) is "No page · at rest", cell 2 (`p46c`) is "The link · pressed" (the link carries `data-state="pressed"`) and cell 3 (`p46d`) is "The link · focus" (the link carries `data-state="focus"`). Each panel stands in a `div` 600 wide. See also `.planning/sketches/018-control-library/README.md` decision 46 (line 123) and `CONTRACT.md` section 10 (lines 104 to 111). The boards still say "proposed" and "Not approved"; read those words as history.

Read these (line ranges at HEAD 98297db4):
- app/src/router.jsx lines 130-182: the Shell layout route and its 18 children.
- app/src/ui/Shell.jsx lines 308-317 (noCopy, Panel), 686-719 (the bar's lead: Places, the wordmark), 820-872 (main: the provider's Panel takes the Outlet's place on every address but /privacy) and 887-926 (the tab row). Read only; it does not change.
- app/src/ui/ThisDevicePage.jsx: the title takes focus on arrival through `titleRef` in an effect with no dependencies.
- app/src/ui/RecipePage.jsx lines 51-58 (`RecipeNotFound`) and 202-210 (the tab title is set while mounted and goes back to 'Sprinkles' on cleanup).
- app/src/ui/library/StatePanel.jsx (whole) and app/src/ui/library/TextLink.jsx lines 29-58.
- app/src/ui/FirstCopyPanel.jsx lines 116-132 (the reload default) and 281-301 (Start: `markJoined()` then `reload(openedAt)`). app/src/main.jsx lines 73-95 (openedAt). Read only.
- app/src/ui/Shell.firstCopy.test.jsx lines 1-170: the jsdom Shell harness to copy.
- app/tests/first-copy-start.test.js (whole, 122 lines).
- app/src/ui/ComponentsPieces.jsx lines 1-41 (Still, Live), 316 (`TO`), 421-501 (the State panel section) and 684-702 (decision 44's section, the precedent for a round-4 board's stem and section title). app/src/ui/ComponentsPage.test.jsx lines 1-30 (mountPage), 50-61 (the rule that the live State panel and Reading layout are the only other live h1s) and 309-332. app/src/ui/library/pieces.test.jsx lines 322-371.
- .planning/phases/13-the-component-library/13-board-check.mjs lines 1-30 (usage, output lines), 13-board-pieces.mjs lines 50-90 (the State panel spec and its width skips) and .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-board-round4.mjs (a round-4 spec's shape).
- app/worker/index.js lines 29-49 and 86-100, and app/sw/routes.js lines 10-24. Read only.
- app/worker/index.test.js lines 164-177, app/sw/routes.test.js lines 95-145, 15-offline-walk.mjs lines 1-20, 255, 268-281 and 550-600, and 16-first-copy-walk.mjs lines 1-20, 173-176 and 240-270.
- .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-behind-conform.mjs lines 1-310 (one measuring function for board and app, the compare, the report and the selftest), and .planning/quick/261214-dy6-bug-tools-list-drops-focus-from-724-to-1099-wide-closing-the/261214-dy6-tools-focus.mjs lines 1-80 (its own `vite preview` on a free 127.0.0.1 port with --strictPort, refusing app/dist).

Facts recorded at planning time (HEAD 98297db4):
- router.jsx has no catch-all and no errorElement. An unknown address falls to react-router's default error outside the Shell (sketch 021 nf0, measured on the build of 7f52da88 at 1366, 724, 723, 678, 600, 507 and 375).
- The service worker: `isAppRoute('/nothing-here')` is true. No first part is assets, fonts, api or cdn-cgi, and there is no dot, so the navigation route answers it from the precached app page. The Worker: `namesFile('/nothing-here')` is false, so an `Accept: text/html` GET that the asset service answers 404 gets the app page with status 200 (index.js:90-97). No change outside the router is needed for the page to show online or with no connection. A file-shaped address (/x.png, /assets/..., /fonts/...) keeps its plain 404 and never reaches the router; that is by design (HOST-03) and is not changed. The deployed address is not probed: it is behind Access, and nothing is deployed here. The walks run the same Worker file under wrangler dev.
- Four readers take every `path: '...'` from router.jsx's raw text, comments included: app/worker/index.test.js:166, app/sw/routes.test.js:108, 15-offline-walk.mjs:255 and 16-first-copy-walk.mjs:175. With a `'*'` path, the two Vitest sweeps would pass without testing anything: `https://x.test*` parses with host `x.test*` and path `/`. The two walks would open base + '*' and fail. So each reader learns that '*' stands for `/nothing-here`, and the comment beside the new route must not hold the text `path: '`.
- The board-check engine keys a page still by `data-board-cell="<stem>/<board section h3>/<index>"`. `--complete` needs every board cell either listed or excused, and every page stage with the spec's stem listed. The page-pieces State panel stills stand in `cp-w640` (640 wide) with the width of `.sc-panel, .sc-body, .sc-count, .sc-acts` declared a skip, because the board uses 600. The fifth variant follows the same rule.
- StatePanel already takes `title`, `titleRef`, `body` and `actions`, and passes no other prop to its Heading. A standalone TextLink in the App look renders `a.sc-ring.sc-link[data-look="app"][tabindex="0"]`. Decision 46 therefore needs no library code. A still in an inert stage cannot hold focus, and StatePanel takes no prop that would force the title's focused look, so board cell 0 cannot be drawn as a still. It is excused in the spec. The focused Page title's look is already page-pieces Heading cell 6, and the built page is held to nf1, whose title is focused.
- `npm --prefix app test -- src/ui/ComponentsPage.test.jsx src/ui/library/pieces.test.jsx sw/routes.test.js worker/index.test.js`: 4 files, 208 tests, all pass.
- Google Chrome is installed (`channel: 'chrome'`). Playwright's own Chromium is not. PID 14958 is Mark's `vite preview --host` on port 4173, serving app/dist. Never signal it, never write app/dist, never start a Vite dev server, and never deploy.

What each part of the item is delivered by:
| Part of the item | Task |
|---|---|
| Page inside the Shell; title, line and Home link; no count, no button | 1 (jsdom, route), 3 (nf1, nf2, nf3) |
| Title focus on arrival; browser tab title; nothing new in the polite region | 1, 3 |
| Address not written; no place current | 1, 3 |
| Recipe address that names no recipe keeps its page | 1 (route ranking), 3 (real build) |
| No copy at /nothing-here shows Getting your copy; Start lands on the page | 1 (Vitest real engine), 3 (conform) |
| State panel fifth variant: library account, /components specimen, tests | 2 |
| Unknown address reaches the app with no connection and from the Worker | 3 (both walks, both sweeps) |
| Side by side with nf1, nf2 and nf3 in WebKit and Chrome | 3 |
| Nothing device-verified | 3 and the SUMMARY |
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1 (tracer): the catch-all inside the Shell renders the not-found page, end to end from an unknown address to Home (RED tests first, then the page and the route)</name>
  <files>app/src/ui/NotFoundPage.test.jsx, app/tests/first-copy-start.test.js, app/src/ui/NotFoundPage.jsx, app/src/router.jsx</files>
  <precondition>app/node_modules/.bin/vitest exists (run `npm --prefix app ci` in the worktree first) and Google Chrome is installed at /Applications/Google Chrome.app.</precondition>
  <behavior>
    - At /nothing-here, 1366 wide, in a Shell with no first-copy provider (a default build): the bar renders as on any page (`.shell__head`, with the Search link in `.shell__tools`). `main.shell__main` holds exactly one `div.sc-panel`, whose children are H1, P and DIV: `h1.sc-h1` with tabindex -1 reading "Page not found", `p.sc-body` reading "Sprinkles has no page at this address.", and `div.sc-acts` holding exactly one child, an A with class "sc-ring sc-link", data-look "app", tabindex "0", href "/" and text "Home". The panel has no `.sc-count` and no button.
    - The h1 is document.activeElement after mount.
    - document.title is "Page not found · Sprinkles" while the page stands. After a click on Home, the "Home page" stub shows and document.title is "Sprinkles".
    - At /no-such-place-zq7/deeper, the panel shows and the container's text holds neither "no-such-place-zq7" nor "deeper".
    - No element in the document carries aria-current, at 1366 and at 678. At 678 the tab row `.shell__tabs` is present, so the check covers it.
    - The Shell's polite region (`.shell > p.visually-hidden[role="status"]`) reads "".
    - router.jsx, with comments stripped, imports `NotFoundPage` from './ui/NotFoundPage.jsx'. In that comment-stripped source, the entry `{ path: '*', Component: NotFoundPage }` is the last entry of the children array of the route whose Component is Shell. The raw source, comments included, holds `path: '*'` exactly once.
    - Real engines (switch-on build, WebKit and Chrome): a device with no copy opened at /nothing-here shows the h1 "Getting your copy" while /api is held, and the polite region reads "Getting your copy.". Once /api is let through it reaches Ready. Start loads a new document whose URL is exactly baseUrl + '/nothing-here'. That document shows the h1 "Page not found", which is document.activeElement. page.title() is "Page not found · Sprinkles". The wordmark is a link again (`.shell__brand a[href="/"]`). The panel's `.sc-acts a[href="/"]` reads "Home", the region reads "", and no text "Unexpected Application Error" appears.
  </behavior>
  <action>
RED first, committed on its own.

1. Create app/src/ui/NotFoundPage.test.jsx with the `@vitest-environment jsdom` docblock. Its header comment names quick 261214-rny, sketch 021 decision 10 and sketch 018 decision 46. Copy Shell.firstCopy.test.jsx's harness (lines 1-60 and the mount shape at 111-170):
   - the fake-indexeddb import;
   - the repository mock answering listDrafts with an empty list, and the useKeptDraft mock;
   - installMatchMedia;
   - startNewBuildWatch with a fake registerSW in beforeEach;
   - IS_REACT_ACT_ENVIRONMENT, and unmounting with matchMedia restored in afterEach.

   Mount with no FirstCopyProvider (the Shell of a default build). Nest StrictMode > CatalogFixture > MemoryRouter (initialEntries one entry) > Routes > a Route whose element is Shell, with three children: '/' renders a `<p>` "Home page", '/notebook' renders a `<p>` "Notebook page", and '*' renders NotFoundPage. Set document.title to 'Sprinkles' in beforeEach and again in afterEach. Write one `it` per bullet of the behavior block except the last, which belongs to step 2. For the router-source bullet, read '../router.jsx' with readFileSync. Strip the comments as notebookPaths.test.js:110-112 does. Assert the import line and that the comment-stripped text matches a regex: `Component:\s*Shell,\s*children:\s*\[`, then anything, then `\{\s*path:\s*'\*',\s*Component:\s*NotFoundPage\s*\}`, then only an optional comma and whitespace before `\]`. Count `path: '*'` on the raw text and expect exactly 1, and say why in a one-line comment: the Worker and service-worker sweeps and the Phase 15 and 16 walks read router.jsx's raw text. Every test value is English.

2. In app/tests/first-copy-start.test.js, add one line to the header comment: 261214-rny adds a device with no copy opened at an address the router has no page for. Then add one `it` inside the existing describe.each over the two engines, after the it.each. Title: "<engine>: a device with no copy opened at /nothing-here shows Getting your copy, and Start lands on the not-found page". Timeout 40_000. It takes the same context options and init script as the existing cases. The difference is the /api route handler: before it answers any request, it awaits a gate, a promise that the test resolves once it has seen the heading. The steps:
   - goto baseUrl + '/nothing-here', and wait for the level 1 heading named exactly 'Getting your copy' (timeout 20_000);
   - expect the REGION to read 'Getting your copy.' and the page to hold no text 'Unexpected Application Error';
   - resolve the gate, then wait for 'Ready';
   - start the load waiter before the click, as the existing cases do, and click Start; expect a load;
   - wait for the level 1 heading 'Page not found' (timeout 10_000);
   - then expect every assertion the behavior block's last bullet lists. Read the active element with page.evaluate, comparing its tagName with 'H1' and its textContent with 'Page not found'.

   Leave tests/fake-central.js and the six existing cases unchanged.

3. Run `npm --prefix app test -- src/ui/NotFoundPage.test.jsx tests/first-copy-start.test.js`. Expect NotFoundPage.test.jsx to fail as a suite, because './NotFoundPage.jsx' does not exist. Expect the two new real-engine cases to fail at the 'Getting your copy' heading wait (the router's error shows, with no Shell), and the six existing cases to pass. If anything else fails, or the new cases fail elsewhere, stop and report it: the harness is wrong. Record the failing lines for the SUMMARY. Commit the two test files alone: `test(quick-261214-rny): pin the not-found page inside the Shell and its first-copy path`.

GREEN.

4. Create app/src/ui/NotFoundPage.jsx. It is a new v2.1 page, so it uses library pieces only (COMP-01): no raw control or heading, no react-router Link or NavLink, and no className or style. Its header comment says, in the project's comment voice:
   - this is the page for an address the router has no page for, as sketch 021's address-not-found.html draws it (R4_NotFound, approved by Mark on look-unknown-address-page; decision 10);
   - it is the State panel's fifth variant (sketch 018 decision 46);
   - the title takes focus on arrival (sketch 018 decision 30), and nothing is added to the polite region;
   - the address is never read or written, so a long or odd one never reaches the page's words;
   - no place is current, because no route in PLACES matches;
   - it stands inside the Shell (router.jsx), so a device with no copy shows Getting your copy at the address and Start lands here.

   Use module constants for the board's words, character for character: TITLE 'Page not found', LINE 'Sprinkles has no page at this address.' and TAB_TITLE 'Page not found · Sprinkles'. Write TAB_TITLE as a single-quoted literal; the middle dot is U+00B7, as in RecipePage's titles. The page does three things:
   - an effect with no dependencies focuses `titleRef`, as ThisDevicePage does;
   - a second effect with no dependencies sets document.title to TAB_TITLE, and its cleanup sets it back to 'Sprinkles', as RecipePage.jsx:202-210 does;
   - it returns StatePanel with titleRef, title TITLE, body LINE, and as actions one TextLink to '/' with the words 'Home', using the defaults (standalone, App look).

   No useLocation, no useParams, no other import.

5. In app/src/router.jsx, import NotFoundPage from './ui/NotFoundPage.jsx' after the ThisDevicePage import. Add `{ path: '*', Component: NotFoundPage },` as the last child of the Shell route, after /this-device. Above it, add a two-or-three-line comment in the file's voice. It says that any address no route above names gets the not-found page inside the Shell (quick 261214-rny; sketch 021 decision 10), so the bar stands and a device with no copy shows Getting your copy there. It also says that react-router ranks this route below every other, so a notebook-form address that names no recipe keeps RecipeNotFound. The comment must not contain the text `path: '`: four readers count those on the raw file. Change no other route.

6. Run the verify command below. Commit: `feat(quick-261214-rny): show the not-found page inside the Shell for an address with no page`.

Do not start vite dev, write app/dist or touch PID 14958. No CSS, token or new word other than the board's.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/NotFoundPage.test.jsx tests/first-copy-start.test.js src/ui/Shell.firstCopy src/ui/tabindex-scan src/ui/notebookPaths src/ui/RecipePage.test.jsx && test -f app/src/ui/NotFoundPage.jsx && test "$(grep -cF "path: '*'" app/src/router.jsx)" -eq 1 && test "$(grep -v '^[[:space:]]*//' app/src/router.jsx | grep -cF "{ path: '*', Component: NotFoundPage }")" -eq 1 && test "$(grep -v '^[[:space:]]*//' app/src/ui/NotFoundPage.jsx | grep -cF "'Page not found · Sprinkles'")" -eq 1 && test "$(grep -cF '/nothing-here' app/tests/first-copy-start.test.js)" -ge 1</automated>
    Gate baselines:
    - `grep -cF "path: '*'" app/src/router.jsx` (raw, comments included) [HEAD=0 EXPECT==1 @98297db4]
    - router.jsx, comment lines filtered, `{ path: '*', Component: NotFoundPage }` [HEAD=0 EXPECT==1 @98297db4]
    - app/src/ui/NotFoundPage.jsx [HEAD=absent EXPECT==present @98297db4]
    - NotFoundPage.jsx, comment lines filtered, `'Page not found · Sprinkles'` [HEAD=absent EXPECT==1 @98297db4]
    - app/tests/first-copy-start.test.js `/nothing-here` [HEAD=0 EXPECT>=1 @98297db4]
    - tests in app/tests/first-copy-start.test.js [HEAD=6 EXPECT==8 @98297db4]
    - The RED commit's run: the NotFoundPage.test.jsx suite fails to import, the two new real-engine cases fail at the 'Getting your copy' wait, and the six existing cases pass. This is recorded in the SUMMARY, not gated here.
  </verify>
  <done>The RED commit holds only the two test files and fails as stated. After the GREEN commit, /nothing-here renders the not-found page inside the Shell (title focused, tab title set, address absent, nothing current, region empty). The switch-on build in WebKit and Chrome shows Getting your copy at /nothing-here and lands there on Start. Every gate meets its EXPECT, app/dist is untouched and PID 14958 still runs.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: the State panel's fifth variant in the library: its account, its stills on /components beside the other four, its tests, and its board side by side</name>
  <files>app/src/ui/ComponentsPage.test.jsx, app/src/ui/library/pieces.test.jsx, app/src/ui/library/StatePanel.jsx, app/src/ui/ComponentsPieces.jsx, .planning/quick/261214-rny-not-found-page-look-unknown-address-page-approved-bug-unkn/261214-rny-board-nopage.mjs</files>
  <behavior>
    - ComponentsPage.test.jsx: for i in 1, 2 and 3, the cell `[data-board-cell="round-4-no-page-panel/46 · State panel, a fifth variant: no page at this address · proposed/<i>"]` exists. Inside it, `.sc-panel .sc-h1` reads "Page not found" and `.sc-body` reads "Sprinkles has no page at this address.". `.sc-acts` has exactly one child, an `a.sc-link` reading "Home". The cell has no `.sc-count` and no button. Cell 2's link carries data-state "pressed", cell 3's carries data-state "focus", and cell 1's carries no data-state. Cell 0 does not exist. Each of the three cells' closest `[data-board-sec]` is "State panel", so they stand with the other four. The page-pieces State panel cells 0 to 3 and every existing test are unchanged.
    - pieces.test.jsx, in 'library StatePanel': a StatePanel given the title "Page not found", the body "Sprinkles has no page at this address." and one TextLink to "/" reading "Home" as its actions renders `div.sc-panel` with the children H1, P and DIV. The H1 is `.sc-h1` with tabindex -1. The DIV is `.sc-acts` holding one `a.sc-ring.sc-link` with data-look "app", tabindex "0" and href "/". There is no `.sc-count` and no button. This test passes at HEAD by design: decision 46 needs no library code.
    - 13-board-check.mjs, run in WebKit and in Chrome over 13-board-pieces.mjs and the new spec, ends `BOARD PASS`. It prints `PASS coverage round-4-no-page-panel 4 cells` (3 compared, 1 excused) and at least three `PASS round-4-no-page-panel ...` cell lines.
  </behavior>
  <action>
RED first.
1. In app/src/ui/ComponentsPage.test.jsx, add one `it` after 'draws the State panel variants with the board's words, the count only on the working one'. Title: "draws the State panel's fifth variant (sketch 018 decision 46) beside the other four: round-4-no-page-panel cells 1 to 3, the board's words, one link and no count or button; cell 0 is not drawn". It asserts the behavior block's first bullet, using the existing mountPage.
2. In app/src/ui/library/pieces.test.jsx, add one `it` to the 'library StatePanel' describe, titled "the fifth variant, no page (decision 46): a title, a line and one TextLink to / as its actions", asserting the second bullet.
3. Run `npm --prefix app test -- src/ui/ComponentsPage.test.jsx src/ui/library/pieces.test.jsx`. Expect exactly the new ComponentsPage test to fail, because the cells are absent. The new pieces test passes; say in the SUMMARY that it passes at HEAD by design. Commit the two test files: `test(quick-261214-rny): pin the State panel's fifth variant on /components and in the library`.

GREEN. Per decision 46, there is no new CSS, token or prop.
4. In app/src/ui/library/StatePanel.jsx, change only the header comment's account of the piece. The panel stands in for a page that cannot be shown, either yet or, for an address the router has no page for, at all. It has five variants (working, done, stopped, signed out, and no page: sketch 018 decision 46), which are the caller's words and actions, not props. No code line changes.
5. In app/src/ui/ComponentsPieces.jsx:
   - Next to PANELS, add constants for the board's stem 'round-4-no-page-panel' and its section title, copied verbatim from the board's h3: "46 · State panel, a fifth variant: no page at this address · proposed". The precedent is decision 44's ROUND_4 and its section title.
   - Add a small still component, used only here. It renders a Still with that board and section, the cell's index and tag, and stage "cp-stage--frame". Inside is a `div` with className "cp-w640", the same 640 column the other four stand in. That div holds StatePanel with the title "Page not found", the body "Sprinkles has no page at this address." and, as actions, one TextLink to TO (A11: the page's sample links lead to /components) reading "Home". The link carries the cell's data-state when one is given.
   - In StatePanelSection, add a third `cp-row` after the two rows of the four stills and before the Live row. It holds cell 1, tagged "No page · at rest" with no data-state; cell 2, tagged "The link · pressed" with data-state "pressed"; and cell 3, tagged "The link · focus" with data-state "focus". The tags are the board's.
   - Add a comment above the still component: board cell 0 ("No page · on arrival, the title has focus") is not drawn. A still in an inert stage cannot hold focus, and StatePanel takes no prop that would force the look (decision 46: no new prop). The focused Page title is the Heading section's cell 6, and the built page is held to sketch 021's nf1, whose title is focused.
   - Update the comment at line 424 ("The board's four variants of the State panel") so it names the four page-pieces variants and decision 46's fifth.
   - Add no Live fifth panel: ComponentsPage.test.jsx:55-59 holds the live State panel and the Reading layout as the only other live h1s.
6. Create .planning/quick/261214-rny-not-found-page-look-unknown-address-page-approved-bug-unkn/261214-rny-board-nopage.mjs in 16-board-round4.mjs's shape. Its header comment: quick 261214-rny, the spec for sketch 018's round-4-no-page-panel.html (decision 46), read by 13-board-check.mjs. The default export:
   - board '.planning/sketches/018-control-library/round-4-no-page-panel.html';
   - stem 'round-4-no-page-panel';
   - one section with the verbatim title above and cells [1, 2, 3];
   - section notTargets: cell 0, with the reason from step 5's comment;
   - skips: for each of cells 1, 2 and 3, element '.sc-panel, .sc-body, .sc-acts' and check 'width'. The reason, worded as 13-board-pieces.mjs's State panel skips are: the board stands each panel in a 600-wide block (board chrome), while /components stands it in the 640 column with the other four, so the panel and the block children that fill it are 40 px wider;
   - spec-level notTargets: [].
7. Make a default scratch build and run the board check in both engines exactly as the verify command does. If a cell fails on anything but the declared width, the stills differ from the board: fix the page side, never the spec's targets. Keep the four PNG pairs from each `--evidence` folder for the SUMMARY. Commit: `feat(quick-261214-rny): show the State panel's fifth variant on /components (decision 46)`.

Scratch builds go under "$S" with --outDir, never app/dist. No vite dev, and PID 14958 is never signalled.
  </action>
  <verify>
    <automated>Q=.planning/quick/261214-rny-not-found-page-look-unknown-address-page-approved-bug-unkn; S="${TMPDIR:-/tmp}"; S="${S%/}/sprinkles-rny"; mkdir -p "$S" && npm --prefix app test -- src/ui/ComponentsPage.test.jsx src/ui/library/pieces.test.jsx src/ui/tabindex-scan tests/components-ring.test.js && test "$(grep -cF 'round-4-no-page-panel' app/src/ui/ComponentsPieces.jsx)" -ge 1 && npm --prefix app run build -- --outDir "$S/dist" --emptyOutDir > "$S/build.txt" 2>&1 && for E in webkit chrome; do PROBE_DIST="$S/dist" node .planning/phases/13-the-component-library/13-board-check.mjs .planning/phases/13-the-component-library/13-board-pieces.mjs "$Q/261214-rny-board-nopage.mjs" --selftest --complete --evidence "$S/board-evidence-$E" --engine "$E" > "$S/board-$E.txt" 2>&1 || exit 1; grep -qx 'PASS coverage round-4-no-page-panel 4 cells' "$S/board-$E.txt" || exit 1; test "$(grep -c '^PASS round-4-no-page-panel ' "$S/board-$E.txt")" -ge 3 || exit 1; done</automated>
    Gate baselines:
    - ComponentsPieces.jsx 'round-4-no-page-panel' [HEAD=0 EXPECT>=1 @98297db4]
    - board-check line `PASS coverage round-4-no-page-panel 4 cells`, per engine (the spec does not exist at HEAD) [HEAD=absent EXPECT==present @98297db4]
    - board-check `^PASS round-4-no-page-panel ` cell lines, per engine [HEAD=0 EXPECT>=3 @98297db4]
    - `npm --prefix app test -- src/ui/ComponentsPage.test.jsx src/ui/library/pieces.test.jsx` passing tests: the 4-file baseline above gave 208 for these two files plus the two route sweeps; after this task the two files hold 2 more tests than at HEAD. This is recorded in the SUMMARY, not gated.
  </verify>
  <done>StatePanel's account names five variants with no code change. /components shows round-4-no-page-panel cells 1 to 3 in the State panel section with the board's words. Cell 0 is excused with its reason. The board check passes in WebKit and in Chrome with full coverage, and the existing page-pieces stills still pass. All named test files pass.</done>
</task>

<task type="auto">
  <name>Task 3: every reader of router.jsx's paths learns what the catch-all stands for; the page side by side with nf1, nf2 and nf3 in WebKit and Chrome; the unknown address online and with no connection</name>
  <files>app/worker/index.test.js, app/sw/routes.test.js, .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs, .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs, .planning/quick/261214-rny-not-found-page-look-unknown-address-page-approved-bug-unkn/261214-rny-conform.mjs</files>
  <precondition>Tasks 1 and 2 are committed in this worktree, app/node_modules/.bin/wrangler exists, and Google Chrome is installed.</precondition>
  <action>
1. The four readers. In each, the catch-all stands for /nothing-here, sketch 021's own address with no page. Add a one-line comment naming quick 261214-rny. No other line changes.
   - app/worker/index.test.js:166: map each match so that '*' becomes '/nothing-here' and every other path stays as it is.
   - app/sw/routes.test.js:108: in the same map, '*' becomes '/nothing-here' before the param replacement.
   - 15-offline-walk.mjs (fill, line 555) and 16-first-copy-walk.mjs (fill, line 244): fill returns '/nothing-here' for '*' and otherwise fills params as now.

   The Worker sweep then asks the Worker for /nothing-here and gets the app page. The parity sweep holds isAppRoute('/nothing-here') equal to the Worker's answer. Each walk opens /nothing-here online and again with the server really stopped.

2. Create .planning/quick/261214-rny-not-found-page-look-unknown-address-page-approved-bug-unkn/261214-rny-conform.mjs. Its pattern is 16-behind-conform.mjs (one self-contained measuring function run on the board and on the app alike, a compare, a report, a selftest), served as 261214-dy6-tools-focus.mjs serves.

   Header comment: what it holds (the built not-found page against address-not-found.html's frames nf1, nf2 and nf3; nf0 is not a target); that the board, CSS included, is the authority; how a device is made (below); usage from the repo root; the output lines; that Playwright WebKit and Chrome are not the iPad, so every result is device-unverified.

   Imports:
   - playwright-core from '../../../app/node_modules/playwright-core/index.mjs';
   - fakeCentral from '../../../app/tests/fake-central.js';
   - DATA_VERSION from '../../../app/src/domain/dataVersion.js';
   - node built-ins only otherwise.

   Inputs:
   - PROBE_DIST is required. Refuse it when it or its realpath is app/dist.
   - `--selftest` is optional.
   - `--evidence <dir>` is optional. Refuse a folder inside PROBE_DIST or app/.

   Serving: spawn `node app/node_modules/vite/bin/vite.js preview --outDir <PROBE_DIST> --host 127.0.0.1 --port <free> --strictPort` with cwd app/. Wait until GET / answers 200 (15 s), and kill that child in a finally. It is the only process the script signals.

   The board: open the file URL of .planning/sketches/021-sync-in-the-bar/address-not-found.html in a context of 1366 by 1024 with hasTouch true and deviceScaleFactor 1. Wait for document.fonts.ready and two animation frames.

   Run WebKit (webkit.launch()) first, then Chrome (chromium.launch with `channel: 'chrome'`). For each engine and each frame, use one app context. The frames are nf1 (1366 by 420, not behind), nf2 (1366 by 420, behind) and nf3 (678 by 460, not behind). Each app context:
   - viewport is the frame's size, hasTouch true, deviceScaleFactor 1, serviceWorkers 'block', plus the init script deleting Navigator.prototype.serviceWorker (as app/tests/first-copy-start.test.js);
   - /api goes through context.route to a swappable fakeCentral(), held behind a gate as in Task 1's real-engine case.

   Joining, every line prefixed with the engine ('WebKit' or 'Chrome') and the frame:
   - goto base + '/nothing-here' and see the h1 "Getting your copy", which prints `PASS <E> <frame> no copy at /nothing-here shows Getting your copy`;
   - release the gate and wait for Ready;
   - for nf2, swap to fakeCentral({ dataVersion: DATA_VERSION + 1 });
   - wait for a load around the Start click, then for the h1 "Page not found" (for nf2 also `.shell__tools > a.sc-status`), with the URL exactly base + '/nothing-here'. That prints `PASS <E> <frame> Start lands on Page not found at /nothing-here`;
   - settle: fonts ready, two frames.

   App-only checks, each a PASS or FAIL line `<E> <frame> <what>`:
   - matchMedia('(pointer: coarse)') matches (the board is drawn coarse);
   - the active element is the h1 "Page not found";
   - document.title is "Page not found · Sprinkles";
   - no element carries aria-current;
   - body text does not contain "nothing-here";
   - the region reads "" for nf1 and nf3 and "Update needed." for nf2;
   - no text "Unexpected Application Error".

   Measure while the title still holds its arrival focus (the board draws it focused). The measuring function takes a root selector: `[data-measure="<frame>"]` on the board, 'body' in the app. It returns:
   - the bar (`.shell__head`): its height, and the wordmark (`.shell__brand`) x, y and width relative to the bar;
   - each visible control in `.shell__tools`, leaving out input.shell__file-input: tag, classes, text, x relative to the bar, width and height;
   - the panel (`main .sc-panel`): top relative to the bar's bottom, width and height;
   - the title `.sc-panel > .sc-h1`: x, y, width and height relative to the panel, and font-size, font-weight, line-height, color, outline-style and outline-width;
   - the line `.sc-panel > .sc-body`: its box, font-size, font-weight and color;
   - the link `.sc-panel .sc-acts a`: its box relative to the panel, its top minus the line's bottom, its left minus the title's left, font-size, font-weight, color, text-decoration-line, text-decoration-thickness and href;
   - counts: `.sc-acts` children, `.sc-count`, and buttons in the panel;
   - for nf3 only: `.shell__tabs` height and width, and overflow, which is scrollWidth minus the root's width (the app uses documentElement and innerWidth; the board uses the frame's scrollWidth and clientWidth) and must be 0 or less;
   - the stops: visible elements with tabIndex 0 or more, in document order, none inside [inert], each named by aria-label or else by its collapsed text.

   Compare lengths within 0.5 px (16-behind-conform's BOX_TOLERANCE) and everything else exactly. Print a READ line with both JSON objects, one PASS or FAIL line per compared item, and on a FAIL the board and app values. Then press Tab once in the app: the active element must be the panel's Home link (`PASS <E> <frame> Tab from the title lands on Home`).

   With --evidence, save the board frame's screenshot as `<frame>-<engine>-board.png` and the app viewport's as `<frame>-<engine>-app.png`, with the engine in lowercase.

   In the nf1 context only:
   - With --selftest, add a style tag in the app page that sets `.sc-panel .sc-acts` margin-top to the token plus 1px, measure again, and require at least one mismatch. Print those lines with the prefix "selftest expected FAIL" and do not count them. The result is `PASS <E> selftest nudge caught`, or `FAIL <E> selftest blind`. Remove the tag afterwards.
   - Then goto base + '/notebook/no-such-recipe/no-such-version' and base + '/notebook/no-such-recipe'. Each must show "No recipe found for this version." and the link "Back to the recipe list", with no "Page not found". Each prints `PASS <E> recipe <address> keeps No recipe found for this version.`.

   Close every context. The last line is `CONFORM PASS <n> checks`, or `CONFORM FAIL <m> lines`, with exit 0 or 1 to match.

   If a compared item fails, the built page is wrong: fix it in the page (Task 1's files), never by loosening the check. If the board's own markup is ambiguous about an item, leave that item out with a NOTE line naming why. The board is never edited.

3. Run, each on its own: the walks take minutes, so use a 600000 ms timeout or run them in the background. TMPDIR goes to a folder of your own.
   - First, `npm --prefix app test`. If the npm form hangs in the worktree, run `npx vitest run --project app` and then `npx vitest run --project worker` from app/, as 16-check.sh does.
   - Then the two scratch builds, the Phase 15 walk on the default build, the Phase 16 first-copy walk (default mode) on the switch-on build, and the conform with --selftest and --evidence on the switch-on build, all exactly as in the verify command.

   For the SUMMARY, record the READ numbers for nf1, nf2 and nf3 in both engines next to the board's, the walk lines for '*', and the evidence folders.

   Commit: `test(quick-261214-rny): hold the not-found page to its board and walk it with no connection`.

4. The SUMMARY gets a section "Not device-verified": everything ran in Playwright WebKit and Google Chrome on the Mac against scratch builds served locally. Nothing ran on the iPad or the iPhone, no screen reader was run, the Tab order was checked by one Tab press and the markup's stops, and the deployed address was not probed. It also names the change to the two closed-phase walks (the fill line only).

No deploy.mjs, wrangler deploy or remote command. Never write app/dist, never start vite dev, never signal PID 14958. No Mark's List rows.
  </action>
  <verify>
    <automated>Q=.planning/quick/261214-rny-not-found-page-look-unknown-address-page-approved-bug-unkn; S="${TMPDIR:-/tmp}"; S="${S%/}/sprinkles-rny"; mkdir -p "$S/tmp" && test "$(grep -cF '/nothing-here' app/worker/index.test.js)" -ge 1 && test "$(grep -cF '/nothing-here' app/sw/routes.test.js)" -ge 1 && test "$(grep -cF '/nothing-here' .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs)" -ge 1 && test "$(grep -cF '/nothing-here' .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs)" -ge 1 && npm --prefix app test && npm --prefix app run build -- --outDir "$S/dist" --emptyOutDir > "$S/build.txt" 2>&1 && SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist-central" --emptyOutDir > "$S/build-central.txt" 2>&1 && { TMPDIR="$S/tmp" PROBE_DIST="$S/dist" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs > "$S/walk15.txt" 2>&1 || exit 1; } && test "$(grep -c '^PASS .*route \* -> /nothing-here' "$S/walk15.txt")" -ge 2 && { TMPDIR="$S/tmp" PROBE_DIST="$S/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs > "$S/walk16.txt" 2>&1 || exit 1; } && test "$(grep -cF 'offline route * -> /nothing-here "Page not found"' "$S/walk16.txt")" -ge 2 && { PROBE_DIST="$S/dist-central" node "$Q/261214-rny-conform.mjs" --selftest --evidence "$S/conform-evidence" > "$S/conform.txt" 2>&1 || exit 1; } && grep -Eqx 'CONFORM PASS [0-9]+ checks' "$S/conform.txt" && for E in WebKit Chrome; do for F in nf1 nf2 nf3; do grep -qx "PASS $E $F no copy at /nothing-here shows Getting your copy" "$S/conform.txt" && grep -qx "PASS $E $F Start lands on Page not found at /nothing-here" "$S/conform.txt" && grep -qx "PASS $E $F Tab from the title lands on Home" "$S/conform.txt" || exit 1; done; grep -qx "PASS $E selftest nudge caught" "$S/conform.txt" && grep -qx "PASS $E recipe /notebook/no-such-recipe/no-such-version keeps No recipe found for this version." "$S/conform.txt" || exit 1; done && test -f "$S/conform-evidence/nf1-webkit-board.png" && test -f "$S/conform-evidence/nf3-chrome-app.png"</automated>
    Gate baselines:
    - '/nothing-here' in each of app/worker/index.test.js, app/sw/routes.test.js, 15-offline-walk.mjs and 16-first-copy-walk.mjs [HEAD=0 EXPECT>=1 @98297db4]
    - 15 walk lines `PASS <engine> [after the failed install: ]route * -> /nothing-here` (no catch-all at HEAD) [HEAD=0 EXPECT>=2 @98297db4]
    - 16 walk lines `offline route * -> /nothing-here "Page not found"` [HEAD=0 EXPECT>=2 @98297db4]
    - the conform script [HEAD=absent EXPECT==present @98297db4]. Its last line is `CONFORM PASS <n> checks`, and its selftest lines prove that it can fail.
    - `npm --prefix app test`, full: every file passes. The file and test counts before and after go in the SUMMARY.
  </verify>
  <done>The four readers treat the catch-all as /nothing-here. The full app suite passes. Both walks end WALK PASS, with /nothing-here opened online through the Worker and with the server stopped through the service worker in WebKit and Chrome. The conform ends CONFORM PASS, holding the built page to nf1, nf2 and nf3 in both engines through the no-copy path, with the selftest caught and both recipe addresses keeping RecipeNotFound. The evidence PNGs exist. The SUMMARY says that nothing is device-verified.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| address bar → router and NotFoundPage | Any path a maker types or follows reaches the catch-all. The page must not reflect it. |
| executor → Mark's preview and app/dist | PID 14958 serves the main checkout's app/dist on port 4173, and app/dist is what gets deployed. |
| test and probe processes → 127.0.0.1 | Scratch builds are served on 127.0.0.1 only. /api is answered inside the browser context, or by the local dev entry in the walks. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261214-rny-01 | Tampering | app/src/ui/NotFoundPage.jsx | low | mitigate | The page never reads the address: it has no useLocation or useParams, and its words are constants rendered as React text. A crafted address therefore cannot put markup or text on the page. Task 1's jsdom test asserts that the address is absent. |
| T-261214-rny-02 | Spoofing | the Home link | low | mitigate | Its destination is the constant '/', and nothing from the address reaches a link. |
| T-261214-rny-03 | Information disclosure | the Worker's answer for an unknown address | low | accept | Since Phase 14 (HOST-03), an app-route-shaped path gets the app page with status 200 behind Access. The page holds no data and says it has no page. File-shaped paths stay plain 404s. Nothing in the Worker changes. |
| T-261214-rny-04 | Denial of service | Mark's preview (PID 14958) and app/dist | medium | mitigate | Every build uses --outDir under "$S". The conform and the board check refuse a PROBE_DIST of app/dist. The conform serves only its own preview, on a free 127.0.0.1 port with --strictPort, and kills it in a finally. No vite dev starts, and PID 14958 is never signalled. |
| T-261214-rny-05 | Tampering | live deployment | low | accept | No deploy.mjs, deploy-spike.mjs, wrangler deploy or remote command runs. The walks run wrangler dev locally with the CLOUDFLARE_ variables removed, as they always have. |
| T-261214-rny-SC | Tampering | npm installs | low | accept | `npm --prefix app ci` installs the lockfile's existing set, and no package is added or upgraded. vite, vitest, playwright-core and wrangler are existing devDependencies, and Chrome is the installed browser. |
</threat_model>

<verification>
- `npm --prefix app test` passes in full, including NotFoundPage.test.jsx, the eight real-engine cases in tests/first-copy-start.test.js, the new ComponentsPage and pieces tests, and both route sweeps with '/nothing-here'.
- 13-board-check.mjs over 13-board-pieces.mjs and 261214-rny-board-nopage.mjs ends BOARD PASS in WebKit and Chrome, with `PASS coverage round-4-no-page-panel 4 cells`.
- 15-offline-walk.mjs (default build) and 16-first-copy-walk.mjs (switch-on build) each end WALK PASS, with /nothing-here online and offline in both engines.
- 261214-rny-conform.mjs --selftest ends CONFORM PASS. nf1, nf2 and nf3 match in WebKit and Chrome, the no-copy path lands on the page, and the recipe addresses keep RecipeNotFound.
- `git log` shows each task's RED test commit before its GREEN commit.
- Not device-verified: no iPad or iPhone run and no screen reader run. The deployed address was not probed.
</verification>

<success_criteria>
- An unknown address shows "Page not found" with "Sprinkles has no page at this address." and Home, inside the Shell with its bar, at 1366 and at 678, on a device that is behind and on one that is not, matching sketch 021's frames in Playwright WebKit and Chrome.
- The title is focused on arrival and the tab reads "Page not found · Sprinkles". The address is not written, no place is current, and nothing new is said in the polite region.
- A device with no copy opened at such an address shows Getting your copy, and Start lands on the page.
- A notebook-form address that names no recipe keeps "No recipe found for this version.".
- The State panel's fifth variant is in the library's account and on /components beside the other four, held to its board.
- No change to the Worker, the service worker's rules, CSS or tokens. app/dist is untouched and nothing is deployed.
</success_criteria>

<output>
Create `.planning/quick/261214-rny-not-found-page-look-unknown-address-page-approved-bug-unkn/261214-rny-SUMMARY.md` when done.
</output>
