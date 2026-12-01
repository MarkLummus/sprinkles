# Phase 14: The hosted address behind the login - Pattern Map

**Mapped:** 2026-12-01
**Files analyzed:** 17
**Analogs found:** 13 / 17 (4 have no codebase analog; use RESEARCH.md)

All analog paths are under `/Users/mark/Documents/projects/sprinkles/app/` and were confirmed git-tracked (library files checked with `git ls-files`; none is a gitignored mirror).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `src/ui/library/ReadingLayout.css` (modify: 12px between Body paragraphs, 6px under page title) | component style | transform | itself (lines 14-28) | exact |
| `src/ui/library/Steps.jsx` + `Steps.css` (new) | component | transform | `src/ui/library/Body.jsx` / `Body.css` (simplest pure piece); `Heading.jsx` for kind validation | role-match |
| `src/ui/library/Steps.test.jsx` (new) | test | request-response | `src/ui/library/TextLink.test.jsx`, `Heading.test.jsx` | exact |
| `src/ui/library/pieces.test.jsx` (modify: ReadingLayout spacing) | test | transform | its `library ReadingLayout` describe (line 373) | exact |
| `src/ui/ComponentsPieces.jsx` (modify: Steps section, ReadingLayout still) | component (gallery) | transform | its `ReadingLayoutSection` / `PolicyReading` (about line 570-620) | exact |
| `src/ui/ComponentsPage.test.jsx` (modify) | test | transform | its Reading layout tests (lines 307, 332, 353) | exact |
| `src/ui/PrivacyPage.jsx` (new; name is Claude's discretion) | component (page) | request-response (static) | `PolicyReading` in `src/ui/ComponentsPieces.jsx`; `src/ui/library/ReadingLayout.jsx` | role-match |
| `src/router.jsx` (modify: add route) | route | request-response | `{ path: '/components', Component: ComponentsPage }` (line 172) | exact |
| `src/ui/RecipeList.jsx` (modify: one foot link) | component | request-response | `HomeBody` return (lines 133-150) | role-match |
| `src/ui/tabindex-scan.test.js` (modify only if needed) | test | batch | itself | exact |
| `worker/index.js` (new) | service (Worker) | request-response | none | none |
| `worker/index.test.js` (new) | test | request-response | `scripts/convert-ingredient-seed.test.mjs` (Vitest structure) | partial |
| `wrangler.jsonc` (new) | config | n/a | none | none |
| `scripts/deploy.mjs` (new) | utility (script) | batch | `scripts/convert-ingredient-seed.mjs` (Node-only, exported functions + runner) | role-match |
| `scripts/deploy.test.mjs` / `scripts/outside-check.*` (new) | test | batch | `scripts/convert-ingredient-seed.test.mjs` | exact |
| `package.json` (modify: `deploy` script, `wrangler` 4.169.0 exact devDependency, D-23) | config | n/a | itself | exact |
| `/Users/mark/Documents/projects/sprinkles/.gitignore` (modify) | config | n/a | itself | exact |

## Pattern Assignments

### `src/ui/library/ReadingLayout.css` (library amendment, D-19)

**Analog:** itself (lines 14-28). Child Headings already own their vertical margins via `margin-block`, so the new rules must use `margin-block` too (13-03 port rule 8) or they tie with the focused-heading `margin-inline`.

```css
.sc-read .sc-h1 { margin-block: var(--gap-s) var(--gap-hair); max-width: var(--measure-prose); }
.sc-read .sc-date { margin: 0 0 var(--gap-l); font-size: var(--app-size-meta); color: var(--app-text-secondary); }
.sc-read .sc-h2 { margin-block: var(--gap-l) var(--gap-xs); }
```

Add, in the same style: `.sc-read .sc-body + .sc-body { margin-top: var(--gap-s); }` (12px, sketch 018 decision 38), and change `.sc-h1` margin-bottom or the date line gap to 6px (decision 40; read the exact token from the board and `src/styles/tokens.css`, no literal). Values come from `.planning/sketches/018-control-library/CONTRACT.md` section 6 and `page-pieces.html`. The `Body.css` base is `margin: 0`, so the spacing belongs in the Reading-layout stylesheet, not in `Body.css`.

### `src/ui/library/Steps.jsx` + `Steps.css` (new piece)

**Analog:** `src/ui/library/Body.jsx` (lines 1-14) for the pattern of a pure piece that swallows `className` and `style`:

```jsx
import './Body.css';
// className and style are taken out and never applied (COMP-01, D-07).
// eslint-disable-next-line no-unused-vars
export function Body({ quiet = false, children, className, style, ...rest }) {
  return (<p {...rest} className={quiet ? 'sc-body sc-body--quiet' : 'sc-body'}>{children}</p>);
}
```

Use an `<ol className="sc-steps">` with `<li>` children, a header comment naming the phase, COMP-01 and D-07, an `sc-` class prefix, and one CSS file reading tokens only (`--measure-prose`, `--gap-*`, `--app-notebook-size-body`, `--app-text`, `--face-grotesk` as in `Body.css`). The CSS file header should cite the board it was ported from (same style as `Body.css` line 1-2 and `Heading.css` lines 1-9). A step that holds a link must use the library `TextLink` (inline variant). Reject unknown props the way `Heading` throws on unknown kind, only if Steps takes a variant (it need not).

### Library tests (`Steps.test.jsx`, `pieces.test.jsx` addition)

**Analog:** `src/ui/library/TextLink.test.jsx` lines 1-25 (jsdom header, `mount()` helper over `createRoot` + `act` inside `MemoryRouter`). Existing ReadingLayout assertions: `pieces.test.jsx` line 373 onwards. Also check `src/ui/library/library-source.test.js`, which scans the library folder (every value a token, no literals); a new `Steps.css` must pass it.

### `src/ui/ComponentsPieces.jsx` and `ComponentsPage.test.jsx` (gallery)

**Analog:** the `PolicyReading` / `POLICY_SECTIONS` / `Bars` block (about lines 571-615) and `ReadingLayoutSection`. Each library piece is shown with `data-board-sec` and `data-board-cell="page-pieces/<Name>/<n>"` attributes; tests at `ComponentsPage.test.jsx` lines 307-353 assert the cells and the nine section headings. Add a Steps section in the same shape and update those tests. Note the grey-bar stand-in comment says "round 2 writes (A8)"; the approved policy now has eight sections (D-20), so the gallery's nine-heading expectation at line 332 may need to change. The file imports only library components (T-13-07: no store, domain or data import).

### `src/ui/PrivacyPage.jsx` (new page; route path e.g. `/privacy`)

**Analog:** `PolicyReading` in `ComponentsPieces.jsx`:

```jsx
<ReadingLayout
  back={<TextLink variant="back" to={TO}>This device</TextLink>}
  title="Privacy and network policy"
  date="Changed 29 Nov 2026"
>
  <Body>...</Body>
  <Heading kind="section">{title}</Heading>
  <Body>...</Body>
</ReadingLayout>
```

Rules: pass section `Heading kind="section"` and `Body` directly as children, never a `Section` (ReadingLayout.jsx header comment, lines 5-7). Import only from `./library/*` (`ReadingLayout`, `Heading`, `Body`, `TextLink`, new `Steps`); no react-router `Link`, raw `<h1>`/`<button>`/`<a>`, no `className` or `style` on library elements, no `dangerouslySetInnerHTML`. Page title ref: `ReadingLayout` takes `titleRef` (Heading is `tabIndex={-1}` and focus is given by the app on arrival; copy how `ComponentsPage.jsx` or another new page focuses its title if the route needs it). Words: ship the text of `.planning/sketches/019-policy-page/policy-page.html` verbatim, with D-22 applied ("cookies"). Back link target: Home `/`. The file is new, so `tabindex-scan.test.js` (`isNewFile`, line 133) holds it to library-only controls automatically; do not add it to `FROZEN_EXISTING_JSX`. Any stylesheet the page adds must not name an `sc-` class (scan rule D-11, line 279); prefer none.

### `src/router.jsx` (route)

**Analog:** line 17 import and line 172:

```jsx
import { ComponentsPage } from './ui/ComponentsPage.jsx';
...
{ path: '/components', Component: ComponentsPage },
```

Add `import { PrivacyPage } from './ui/PrivacyPage.jsx';` and `{ path: '/privacy', Component: PrivacyPage },` beside it. Reached by address and by the Home link only (D-12).

### `src/ui/RecipeList.jsx` (Home foot link, D-12)

**Analog:** the `HomeBody` return (lines 133-150) and file imports (lines 1-12). The file is on the frozen list, so it keeps its raw `Link`; the new link must still be the library `TextLink` (D-12). Add `import { TextLink } from './library/TextLink.jsx';` and, as the last child of the fragment after `RecipeRows`, one `<TextLink to="/privacy">...</TextLink>` using words and wrapper position from `.planning/sketches/019-policy-page/home-link.html` (check whether the board wraps it in an element and which `.home__*` class gives its spacing; that class goes in the existing home stylesheet, tokens only). It must render on the empty-shelf path too if the board shows it there (HomeBody returns early at `versions.length === 0`, around line 55-90). TextLink carries `tabIndex={0}` itself. Do not add a second link anywhere else.

### `worker/index.js` (no codebase analog)

No Worker exists in the repo. Use RESEARCH.md "Architecture Pattern 1" and its test table: `run_worker_first: true`; any request for a real file or a path with a file extension that is missing gets 404 (including `Sec-Fetch-Mode: navigate`); app routes get `index.html`; set `Cache-Control: no-transform` on HTML responses (POLICY-02). Plain JS with no imports, so a Vitest `node`-environment test can import it directly. Use the same style as domain modules: a single exported `fetch` handler, no framework.

### `worker/index.test.js`

Closest structure: `scripts/convert-ingredient-seed.test.mjs` (lines 1-40: Vitest `describe/it/expect` import, named imports of the unit under test, small inline fixtures, no reading outside the repo). Test the research table with fake `env.ASSETS.fetch`. Use the node environment (default in `app/`; jsdom is opt-in per file with `// @vitest-environment jsdom`).

### `wrangler.jsonc`

No analog. Per RESEARCH.md: keep it comment-free so a test can `JSON.parse` it; `main: "./worker/index.js"`, `assets.directory: "./dist"`, `assets.run_worker_first: true`, `routes: [{ pattern: "sprinkles.marklummus.com", custom_domain: true }]`, `workers_dev: false`, `preview_urls: false` (D-08). A config test should assert those keys.

### `scripts/deploy.mjs` and the outside-the-login check

**Analog:** `scripts/convert-ingredient-seed.mjs` and its `.test.mjs`: Node-only ES module, named exports for each pure step (so the test imports them as in the analog's import block), and a small runner at the bottom (the test imports `runConverter`, so runner and logic are separate exports). Mirror that: export `checkGates({...})`, `readToken()`, `outsideCheck(addresses, fetchImpl)` as pure or injectable functions, with `main()` only invoked when run directly. Node built-ins only (`node:child_process`, global `fetch`). The Keychain token (D-11) goes into the wrangler child's `env` only, never logged. Gate order (D-09 narrowed by D-21): branch is `main`; `git status --porcelain` ignoring paths under `.planning/` and `.impeccable/` is empty (tracked and untracked); `git rev-parse main` equals `origin/main` (after `git fetch`); `npm --prefix app test` passes; then build, `wrangler deploy`, then the outside check (D-10) which fails on any 2xx or app fingerprint at every address. Tests inject fake `git`/`fetch` so no network or Keychain access runs in the suite.

### `package.json` and `.gitignore`

**Analog:** itself. `package.json` scripts are one-liners (`"test": "vitest run"`); devDependencies are exact pins with no caret (for example `"vitest": "5.0.0"`). Add `"deploy": "node scripts/deploy.mjs"` and `"wrangler": "4.169.0"` (install with `--save-exact`; D-23, no human-verify stop). Root `.gitignore` is a commented list (`# macOS` / `.DS_Store`); add under a new comment `.dev.vars*`, `.env*`, `.wrangler/`.

## Shared Patterns

### New-file library rule
**Source:** `src/ui/tabindex-scan.test.js` (header lines 21-35, `isNewFile` line 133, FROZEN_COUNT line 65). **Apply to:** `PrivacyPage.jsx`, `Steps.jsx`, any new `.jsx`. A new file may hold no raw control or heading, no react-router `Link`/`NavLink`, no old shared control; library pieces swallow `className` and `style`. Do not edit the frozen list unless a file is removed.

### Token-only styles
**Source:** `src/ui/library/Body.css`, `Heading.css`. **Apply to:** `Steps.css`, `ReadingLayout.css`, any home-link style. Every value is `var(--...)` from `src/styles/tokens.css`; no literal. Library headers cite the board each stylesheet was ported from.

### Link tab stops
**Source:** `src/ui/library/TextLink.jsx` (final line: `tabIndex={0}` after the prop spread). **Apply to:** every link. Use `TextLink` in new pages; the Home foot link included.

### Library piece header comment
**Source:** `Body.jsx`, `Heading.jsx`, `ReadingLayout.jsx` (top comment: phase, COMP-01, D-07, the board item). **Apply to:** `Steps.jsx`.

### Node scripts and tests
**Source:** `scripts/convert-ingredient-seed.mjs` / `.test.mjs`. **Apply to:** deploy script, outside check, Worker test. Pure exported functions, injected dependencies, Vitest `describe/it`. No script or Worker code lives under `app/src` (convention: no network API under `app/src`; `worker/` and `scripts/` sit beside `src/`).

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `worker/index.js` | Worker | request-response | No Worker or edge code exists; use RESEARCH.md Pattern 1 and its test table |
| `wrangler.jsonc` | config | n/a | No Cloudflare config exists; use RESEARCH.md config keys |
| Keychain read (`security find-generic-password`) | utility | request-response | Nothing shells out today; use RESEARCH.md and D-11 |
| Git-gate checks in `deploy.mjs` | utility | batch | No script runs git today; use D-09/D-21 |

## Metadata

**Analog search scope:** `app/src/ui/library/`, `app/src/ui/`, `app/src/router.jsx`, `app/scripts/`, `app/package.json`, root `.gitignore`
**Files scanned:** about 25
**Pattern extraction date:** 2026-12-01

Planning notes: the gallery test expectation of nine policy headings (`ComponentsPage.test.jsx` line 332) and the `POLICY_SECTIONS` stand-in list now disagree with D-20's eight sections; the library-amendment plan should settle that. The 2000-line limit was not an issue; no file was re-read.
