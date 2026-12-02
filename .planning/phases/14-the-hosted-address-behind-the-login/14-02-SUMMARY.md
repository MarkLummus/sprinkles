---
phase: 14-the-hosted-address-behind-the-login
plan: 02
subsystem: ui-policy
tags: [privacy-policy, reading-layout, steps, home-link, sketch-019, webkit-conformance]
requires:
  - phase: 14-the-hosted-address-behind-the-login
    provides: Steps and Step, and the Reading layout amendment (plan 14-01)
  - phase: 13-the-component-library
    provides: ReadingLayout, Heading, Body, TextLink, the board-check engine and 08-walk-server
provides:
  - /privacy, the privacy and network policy page, library pieces only, sketch 019's words with D-22's cookie sentence and D-24's date line
  - Home's one foot link to the policy (D-12), the library's Standalone Text link, 32px under the body
  - 14-policy-conform.mjs, a side-by-side WebKit check of /privacy and Home's foot line against sketch 019, with a self-test and a Tab walk
  - The literal "Signing in leaves cookies in the browser" in the production bundle, the string plan 14-04's deploy uses as POLICY_MARKER
affects: [14-04 deploy policy gate]
tech-stack:
  added: []
  patterns:
    - "A new v2.1 page whose every heading, paragraph, step and link is a library piece, with arrival focus on the Page title (ComponentsPage pattern)"
    - "Board-versus-app conformance with the board's own substitutions applied in the board's page before measuring"
key-files:
  created:
    - app/src/ui/PrivacyPage.jsx
    - app/src/ui/PrivacyPage.test.jsx
    - .planning/phases/14-the-hosted-address-behind-the-login/14-policy-conform.mjs
  modified:
    - app/src/router.jsx
    - app/src/ui/RecipeList.jsx
    - app/src/ui/RecipeList.test.jsx
    - app/src/styles/home.css
    - app/src/styles/home.test.js
key-decisions:
  - "Each paragraph's JSX is written one sentence to a source line, except the two D-22 cookie sentences, which share one line so the plan's grep and the bundle hold the sentence whole."
  - "The conformance script reports the self-test's expected failures on lines that begin 'selftest expected FAIL', so they are never counted in the CONFORM verdict."
requirements-completed: [POLICY-01]
duration: 5min
completed: 2026-12-01
status: complete
actuals:
  tokens: 9500
  tasks: 3
  commits: 4
plan_head_before: 154bf60cad905df05fa17ce69a1e02a6db00e44c
plan_head_after: d3f71e019404d8ca31ef1cfedc0bac8160f7d488
---

# Phase 14 Plan 02: The policy page at /privacy and Home's foot link Summary

/privacy shows Mark's approved policy words (sketch 019 R2_Policy, with D-22's cookie sentence and D-24's "Changed 1 Dec 2026") built from library pieces only, Home ends with one Text link to it, and a WebKit side-by-side against both boards ends `CONFORM PASS 48 elements`.

## What was built

- **The page.** `PrivacyPage` returns one `ReadingLayout`: Back link "Home" (`TextLink variant="back"` to `/`), title "Privacy and network policy" with the arrival-focus effect, the date line in one `date` prop, the opening paragraph, then eight sections in the board's order. "How to remove everything" holds a paragraph, `Steps` with three `Step`s led by "End the sign-in.", "Delete the central copy." and "Clear each device.", then the closing paragraph. 13 Body paragraphs in all. The words were generated from the board's markup (asides left out, `&amp;` decoded), not retyped. D-22 replaces the board's last two "Signing in leaves" sentences; D-24 sets the date. No className, style, stylesheet, URL scheme or raw-HTML prop in the file.
- **The route.** `{ path: '/privacy', Component: PrivacyPage }` directly after `/components`, with its import; lines added only.
- **Home's foot link.** `<p className="home__foot"><TextLink to="/privacy">Privacy and network policy</TextLink></p>` after the loading line or HomeBody inside `div.home`, so it stands there under the empty shelf too. One rule in home.css, `.home__foot { margin: var(--gap-l) 0 0; }`. Home only gained lines; HomeBody, HomeLead and RecipeRows are untouched.
- **The conformance script.** `14-policy-conform.mjs` is in the shape of 13-board-check.mjs (PROBE_DIST normalised with `path.resolve`, refuses app/dist, serves the scratch build with 08-walk-server, aborts other origins, WebKit at 1366 by 1024, coarse pointer). It stops with `FAIL board words moved` unless the board's own cookie pair and "Changed 30 Nov 2026" are found exactly once, then applies D-22 and D-24 in the board's page before measuring. It walks the board's `.sc-read` and the app's, compares tag, sc- classes, note-free text, the box relative to the root (0.5px) and 18 computed properties per element, then checks Home's foot line (gap above, link size, colour, size, weight, leading, decoration, text, href, tabindex, and the gutter read against `div.list-page`), the Tab walk, and the self-test.

## Verification results

- `sh -c 'cd app && npx vitest run'`: 153 files, 5200 tests, all passing.
- Task 1 verify (PrivacyPage test, tabindex-scan, library-source): 3 files, 274 tests, passing. PrivacyPage.jsx is read by tabindex-scan as a new file.
- Task 2 verify (RecipeList, home, tabindex-scan): 3 files, 181 tests, passing.
- Conformance run against a scratch build (outside app/dist), last line: **`CONFORM PASS 48 elements`** (36 policy elements and 12 Home foot checks). It also printed `PASS title focused on arrival`, `PASS tab reaches the policy link`, `PASS enter opens /privacy with the title focused` and `PASS selftest`. No FAIL line.
- Self-test: with the third paragraph's margin-top raised 1px, the date line set to "Changed 1 Jan 2000" and the fifth paragraph's first word set to "Never", the comparison reported all three (margin-top board=0px app=1px; both text changes).
- Home's foot line, board against app: 32 above the line (board 32.3 measured earlier in the sketch, 32 in this run on both), link 189.3125 by 18.1875 on both, 48 gutter under it to the foot of `div.list-page` on both, colour rgb(20, 117, 221), 14px, 600.
- The scratch build's `assets/index-*.js` holds the exact string `Signing in leaves cookies in the browser` (plan 14-04's POLICY_MARKER) in one file.
- Acceptance greps: `path: '/privacy'` 1; D-22 sentence 1; `leaves a cookie` 0; `Changed 1 Dec 2026` 1; URL scheme 0; raw-HTML prop 0; library imports 5; `.home__foot` in home.css 1; in home.test.js 5; the diff of RecipeList.jsx and home.css against the plan base removes 0 lines; only RecipeList.jsx links to `/privacy`; `node --check` on the script passes.
- Board-chrome differences found: none. The page and the Home foot line matched on the first run, so nothing had to be settled.

## TDD notes

- **Task 1 (tracer)** was executed like an auto task; its verify is automated only, so the tracer gate re-ran it (it had passed) and expansion continued.
- **Task 2 RED** (`test(14-02)` 03dcb0d1): four tests failed on their planned assertions, not on load errors: no `.home__foot` rule, `home__foot` rendered 0 times (expected 1), no `href="/privacy"` in RecipeList's markup (expected 1), and `home__foot` absent after the loading line (index -1). The fifth, "HomeBody holds no /privacy", passed at RED by design: it is a guard that the link does not go into the body. Semantic assessment: the target tests ran and failed for the intended reason. The tdd-red-evidence classifier was not run: the plan is `type: execute`, not `type: tdd`.
- **Task 2 GREEN** is `feat(14-02)` 969c3e29. No refactor commit.

## Task commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | c16f3d17 | PrivacyPage, its jsdom test, the /privacy route |
| 2 RED | 03dcb0d1 | failing tests for Home's foot link and its rule |
| 2 GREEN | 969c3e29 | the foot link in RecipeList and the one home.css rule |
| 3 | d3f71e01 | 14-policy-conform.mjs |

## Deviations from Plan

None to the work itself. One execution note, not a rule deviation: the build ran as `npx vite build --outDir <scratch> --emptyOutDir` from inside `app/` rather than `npm --prefix app run build -- --outDir`, which the plan's project notes say can hang in a linked worktree. Same command underneath; output went to the session scratch folder, never to app/dist. The `app/node_modules` symlink to the main checkout's copy was removed before returning.

## Known Stubs

None.

## Threat Flags

None. The page links nowhere outside the app (T-14-05 held by the jsdom test, the grep and the board comparison), renders words as text (T-14-04), and its words are held to the board by the conformance script (T-14-03). The one judgment-tier item stays so: the page's words are Mark's approval; the script compares every word with the board but a person approved the board.

## Open items

- Nothing here is device-verified: Playwright WebKit is not the iPad, and the Tab walk and arrival focus are WebKit results.
- No screen reader run, on the Steps list or anywhere.
- The removal steps' device paths are Mark's to walk in the D-01 practice run.

## Is main safe to build and serve after this plan?

Yes. Home gains one link and /privacy exists; no store, domain or network code changed, and nothing sends. A build of main after this plan can be served. The deploy policy marker (`Signing in leaves cookies in the browser`) is in the bundle, so plan 14-04's gate has a real bundle to find it in.

## Self-Check: PASSED

PrivacyPage.jsx, PrivacyPage.test.jsx and 14-policy-conform.mjs exist; commits c16f3d17, 03dcb0d1, 969c3e29 and d3f71e01 are ancestors of HEAD; `commits: 4` measured with `git rev-list --count` from the plan's recorded base 154bf60c.
