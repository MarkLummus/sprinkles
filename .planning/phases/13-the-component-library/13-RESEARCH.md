# Phase 13: The component library - Research

**Researched:** 2026-11-29
**Domain:** A React 19 + Vite JSX component library with plain CSS and design tokens, a source-reading scan test, a browser ring test, and a component page. No new runtime dependency.
**Confidence:** HIGH for the code facts (files opened this session); MEDIUM for iPad touch behaviour (not measured here).

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Carried forward (locked before this discussion)**
- **D-01:** Sketch 018 is the acceptance target: the four board files, markup and inlined CSS included, with the 33 decisions in its README. Conformance is the built `/components` page and the boards side by side in WebKit at 1366, never prose or a test count.
- **D-02:** The ten tokens in `CONTRACT.md` §5 are added to `app/src/styles/tokens.css`. Every visual value in the library reads a token; no literal.
- **D-03:** Every interactive library component carries a literal `tabIndex={0}` and passes `app/src/ui/tabindex-scan.test.js` (D-19). The `/components` page is Tab-walked on the iPad from the production build (build + `preview --host`), with steps walked in Playwright WebKit first.
- **D-04:** No disabled state. Hover, pressed, busy, focus and the Round Ring Rule are as the contract states (§3, §4). On arrival at a new page the Page title takes focus; a heading is never a Tab stop.

**Beside or wrapping**
- **D-05:** The library components stand beside the existing ones, in a folder of their own under `app/src/ui/`. The library Button holds its own raw `<button>` with `tabIndex={0}`; it does not render or import the existing `ui/Button.jsx`. The existing `Button.jsx`, `Checkbox.jsx`, `Radio.jsx`, `Select.jsx` and `Segmented.jsx` are not touched. — **Reversibility:** costly — every v2.1 page will import from the library folder; moving it later touches each of them.
- **D-06:** The existing Page notice (`ui/PageNotice.jsx`) and Announcer (`ui/useAnnouncer.js`) are used as they are. New pages import them directly. No library twin, no re-export, no move. The `/components` page shows the notice as built, as the board does.
- **D-07:** The look is a prop on each component: App by default, Sheet where a Sheet uses it. A component with no Sheet look (Button, for one) has no such prop. The look is never taken from a surrounding wrapper, React context or a CSS ancestor.
- **D-08:** Library CSS is a small common base file plus one CSS file per component, all inside the library folder; not one large stylesheet (Mark, in his words: "a file per component, or a common base, with a file per component with deltas might be better than one huge CSS file"). The base holds only what every component shares (the Round Ring Rule's ring, the hover and pressed conventions). Tokens stay in `tokens.css`. Library class names carry one prefix of their own, so no rule in `app.css`, `notebook.css`, `shell.css`, `home.css` or `print.css` can reach a library component, and none of those files changes.

**Scan test boundary**
- **D-09:** The scan tells new from existing by a frozen list: the test carries the list of non-test `.jsx` files that exist under `app/src` when the phase starts. Those are existing destinations and are left alone. Any file not on the list (and not inside the library folder) is new and must pass the scan. A stale entry on the list fails the test, as the tabindex allowlist does today.
- **D-10:** On a new file the scan fails on: a raw `button`, `a`, `input`, `select`, `textarea` or heading tag (`h1` to `h6`); react-router's `Link` or `NavLink` used directly; and an import of the old `ui/Button.jsx`, `Checkbox.jsx`, `Radio.jsx`, `Select.jsx` or `Segmented.jsx`. A new page gets every control and heading from the library.
- **D-11:** The scan covers the stylesheets too: it fails if any stylesheet outside the library folder has a selector that mentions the library's class prefix. This is COMP-01's "no new page styles a control by where it sits", checked at the source.
- **D-12:** Success criterion 4 stands as written: the scan is shown failing on a planted raw control and passing on the `/components` page.

**Component page**
- **D-13:** The page is a real route in the production build at `/components`, reached by address only. No link in the bar, in Places or anywhere else; the shell's navigation does not change.
- **D-14:** The page renders inside the app shell like every other route. The State panel, drawn standing alone on the board, gets a framed cell of its own.
- **D-15:** For each component the page shows every designed state as a still, in the board's order and grouping, and the component once live. Stills are kept out of the Tab order; the live instances are the Tab-walk's stops and show real hover, pressed and focus.
- **D-16:** The specimens carry the same sample words as the sketch 018 boards. Components take their words from the caller; nothing on this page fixes the wording of any v2.1 page.
- **D-17:** The Bar status item is a pure component: it takes the state and the count as props and draws them. `/components` feeds it each of the five states. No sync state source, hook or stand-in logic is written in this phase.

**Fallback ring corner**
- **D-18:** The `:where(:focus-visible)` fallback corner is dropped. Each library component sets its own ring corner. A test runs the ring sweep over the `/components` page and fails on any App-look focus ring with a corner under 4px (Sheet-look rings are square and outside the rule). This closes the one item sketch 018's README lists as open.

**Existing pages unchanged**
- **D-19:** Success criterion 5 is proven two ways. First, a check that the phase changes no existing component or stylesheet beyond the named ones: `router.jsx` (the route), `tokens.css` (the ten tokens), `main.jsx` only if the library's CSS needs an import there, and test files. Second, Bishop compares screenshots of the existing routes before and after in Playwright WebKit at 1366. No device check for this criterion.

### Claude's Discretion
- The library folder's name and the class prefix.
- Whether the scan extends `tabindex-scan.test.js` or is a file of its own, and how the frozen list is stored.
- How the library's CSS files are imported (from each component or from one entry), given Vite bundles them into one stylesheet either way. If the existing source-reading style tests (`app/src/styles/css-source.js`, `tokens.test.js`, `cross-cutting.test.js`) must read the new folder to keep the token rule provable, they are extended.
- How the ring-sweep test runs (the existing `canvas-generators/controls-ring-sweep.mjs` is the pattern).
- The page is built for 1366 only. No phone arrangement is designed or built (phone work is deferred until central storage).

### Deferred Ideas (OUT OF SCOPE)
- Swapping existing destinations to the library, with the two parked bugs (`bug-p12-from-batch-menu-crowds-its-caption`, `bug-ipad-ingredients-tab-focus-off-screen`): later work, tracked by Mark's List `todo-shared-controls-own-their-look`.
- Building the form controls, the Fold row and the Place: when a page needs them.
- A stale pending todo, `.planning/todos/pending/2026-11-21-run-validate-phase-for-phases-08-and-10-at-v2-0-completion.md`: validation is off by Mark's word, so the file should be retired; not this phase's work.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| COMP-01 | Every control on a page or destination that is new in v2.1 is a shared component that owns its look. Its only switch is Sheet or App. No new page styles a control by where it sits. | Components own a class prefix and take `look` as a prop; the scan reads stylesheets for the prefix (D-11); the global bare-element rules are the thing to defeat (Pitfall 1) |
| COMP-02 | The whole control library is listed with its states and designed in one pass, before the first screen phase is planned. App look complete; Sheet look drawn only for the controls a Sheet needs. | Done: sketch 018 is approved and snapshotted. Phase work is to build the v2.1 subset to match it. Component API table and board map below |
| COMP-03 | A scan test fails when a new page uses a raw control in place of a shared component. | Frozen-list scan extending `tabindex-scan.test.js`; its mechanics, the planted-control proof and the exact regex changes are in "Pattern 4" |
| COMP-04 | Existing destinations keep their controls and their look in this milestone; none is swapped to the new components. | Zero edits to existing UI/CSS files beyond the named ones; the diff check and the before/after screenshot plan are in "Pattern 6" |
</phase_requirements>

## Summary

The design is finished and approved; this phase is a faithful port of one CSS block and one body of markup from three boards into React components and per-component CSS files. The library CSS on the boards is the 17 KB of `.sc` rules appended after the app's own stylesheet in `actions-and-places.html`, `page-pieces.html` and `sheet-looks.html` (the same bytes on all three). Every `var()` those rules read already exists in `tokens.css` except the eleven new tokens. Nothing needs designing; the work is to port the rules, replace the board's forced state classes (`.is-hover`) with real pseudo-classes plus a forced-state hook for stills, and prove the result in WebKit.

The three things that will go wrong if the plan follows the boards literally: (1) the boards wrap everything in `.sc`, which raises every selector to two classes. The app has no wrapper (D-07), and `app.css` has bare `button`, `button:hover`, `a` and `:focus-visible` rules that outrank a single-class library rule on hover. (2) Three existing tests will fail or silently skip the new folder: `tabindex-scan.test.js` (its second rule flags any raw `<button>` outside four named files, which includes the library Button), `tokens.test.js` (reads `ui/` non-recursively, so a subfolder is invisible, and it fails on tokens that nothing reads), and the prefix-discipline list. (3) The ring test (D-18) needs a real browser; `app/` has no browser-test dependency, and the Playwright scripts in `.planning/canvas-generators/` import from a hard-coded `npx` cache path.

**Primary recommendation:** Build `app/src/ui/library/` with one JSX + one CSS file per component and a `base.css`; prefix every class `sc-` (the boards' own prefix, unused anywhere in `app/src`); port the boards' CSS with the `.sc` wrapper dropped and every state rule restated at two-class specificity; render forced-state stills through a `data-state` attribute inside `inert` containers; put the `/components` page file outside the library folder so the scan covers it; extend `tabindex-scan.test.js`, `tokens.test.js` and `css-source`-based tests in place; and surface the Playwright devDependency to Mark before planning the ring test.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Control rendering, look, states | Browser / Client | — | Pure React components and static CSS; no server in this phase |
| `/components` route | Browser / Client (react-router) | CDN / Static (SPA fallback) | A client route in `router.jsx`; production serves `index.html` for it like every other route |
| Look switch (Sheet or App) | Browser / Client (a prop on the element) | — | D-07: never from a wrapper, context or ancestor |
| Scan test (COMP-03) | Build / test tooling (Vitest, node) | — | Reads `.jsx` and `.css` as text; no layout engine needed |
| Ring-corner test (D-18) | Build / test tooling (real browser) | — | A computed corner needs a layout engine; jsdom cannot give one |
| Existing-pages-unchanged proof (COMP-04) | Build / test tooling (git diff + WebKit screenshots) | — | A diff check plus Bishop's before/after pass |
| Bar status item placement | Out of scope | — | Phase 17 (SYNC-05); this phase builds and shows it only |

## Standard Stack

### Core (all already installed; no new runtime dependency)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react / react-dom | 19.2.8 | Components; `ref` as an ordinary prop; `inert` as a boolean prop | The project stack [VERIFIED: app/package.json, read this session] |
| react-router | 8.3.1 | `Link` inside the library Link and Bar status item; the `/components` route | Already the router; `Link` renders `<a href>` [VERIFIED: app/package.json] |
| vite / @vitejs/plugin-react | 8.2.2 / 6.1.1 | Bundles per-component CSS imports into one stylesheet | The project stack [VERIFIED: app/package.json] |
| vitest / jsdom | 5.0.0 / 30.1.1 | Component tests (jsdom docblock per file) and source-reading tests (node) | Existing pattern: `controls.test.jsx` mounts through `createRoot` and `act` [VERIFIED: app/src/ui/controls.test.jsx:1-30] |

### Supporting (a decision for Mark; not installed)

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| playwright-core | 1.63.0 (exact pin) | Runs the ring-corner test and the before/after screenshots from inside the repo | Only if Mark agrees to a browser-test devDependency (Open Question 1). 1.63.0 is the version whose `browsers.json` names WebKit revision 2359, the one installed at `~/Library/Caches/ms-playwright/webkit-2359` [VERIFIED: /Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/browsers.json, `"name": "webkit"`, `"revision": "2359"`; package.json version 1.63.0] |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| In-repo `playwright-core` devDependency | Keep the sweep as a checked-in `.mjs` run by hand, importing Playwright from the npx cache as `controls-ring-sweep.mjs` does | No new dependency, but D-18 asks for a test that fails; a hand-run script is not part of `npm --prefix app test` and the hard-coded `/Users/mark/.npm/_npx/e41f203b7505f1fb/...` path breaks on any other machine or after an npx cache clear |
| Real-browser ring test | A source test over library CSS (every rule that sets `outline` on a library class sits beside a `border-radius` token in the allowed set, never `0`) | Runs under `npm test` with no browser. Proves the declared corner, not the computed one. Recommended as the second, always-on layer beside the browser test |

**Installation (only if Open Question 1 is answered yes):**
```bash
npm --prefix app install --save-dev --save-exact playwright-core@1.63.0
```

**Version verification:** `npm view playwright-core version` returned 1.65.1 (modified 2026-11-29); the installed WebKit pairs with 1.63.0, so pin 1.63.0, not latest. `npm view playwright-core scripts.postinstall` printed nothing (no postinstall script) [VERIFIED: npm registry, this session].

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| playwright-core | npm | long-established; latest 1.65.1 published within weeks | about 188M/wk | github.com/microsoft/playwright | SUS (reason: `too-new`, because the latest release is recent) | Flagged. The planner must add a `checkpoint:human-verify` before installing. `[ASSUMED]` as a package name per the provenance rule: it was found in this repo's own scripts, not confirmed against official docs this session |
| playwright | npm | same | about 167M/wk | github.com/microsoft/playwright | SUS (`too-new`) | Not recommended: the full package adds the test runner and a browser download; `playwright-core` is all the ring test needs |

**Packages removed due to [SLOP] verdict:** none.
**Packages flagged as suspicious [SUS]:** playwright-core, playwright. The `too-new` signal is about the latest release, not the project; the seam call was `query package-legitimacy check --ecosystem npm playwright-core` and `... playwright` [VERIFIED: seam output, this session].

No other package is proposed. Every runtime piece is already in `app/package.json`.

## Architecture Patterns

### System Architecture Diagram

```
 caller page (new in v2.1)                     /components page (new)
   imports from ui/library/*                     imports ui/library/*, PageNotice, useAnnouncer
            |                                                |
            v                                                v
 ui/library/<Component>.jsx  --- owns raw element + literal tabIndex={0}
   props: variant, look (Link only), busy, current, words from caller
            |
            | className="sc-..."  (one prefix, no ancestor, no context)
            v
 ui/library/base.css  +  ui/library/<Component>.css     (bundled by Vite into the one stylesheet)
   reads only tokens.css custom properties
            |
            v
 browser: rest | :hover (fine pointer only) | :active (every pointer) | :focus-visible | busy
          stills: [data-state="..."] inside an inert wrapper

 guards (Vitest, node):
   tabindex-scan.test.js  --- reads every non-test .jsx under app/src as text
        frozen list of 50 existing files -> skipped for the new-file rules
        any other file outside ui/library/ -> raw control / old import / prefix scan
   tokens.test.js (extended) --- reads ui/library/*.css; every var() resolves; no literals
 guard (real browser, WebKit):
   ring sweep over /components --- Tab through live instances + forced focus stills; fail on App ring corner < 4px
 guard (git + WebKit):
   diff of app/src against the phase start commit = the named files only; before/after screenshots of existing routes
```

### Recommended Project Structure

```
app/src/ui/library/            # folder name is Claude's discretion; "library" avoids a clash with "lib" meaning other things
├── base.css                   # the ring, hover and pressed conventions; nothing component-specific
├── Button.jsx / Button.css    # variants: filled | outline | word; busy
├── Link.jsx / Link.css        # variants: standalone | inline | back; look: app | sheet; current
├── Heading.jsx / Heading.css  # four roles (see Open Question 4)
├── StatusMark.jsx             # five SVGs; styled by the item or block that holds it
├── BarStatusItem.jsx / .css
├── StateBlock.jsx / .css
├── InPlaceChoice.jsx / .css
├── EntryRow.jsx / .css        # a list and its rows
├── StatePanel.jsx / .css
├── ResultLine.jsx / .css      # plain | advice
├── ReadingLayout.jsx / .css
└── index.js                   # one import place for pages
app/src/ui/ComponentsPage.jsx  # OUTSIDE the library folder, so the scan covers it (D-12)
app/src/ui/ComponentsPage.css  # the page's own frame (cells, tags); uses a different prefix (`cp-`); must not mention `.sc-`
```

The page file must not be inside `ui/library/`: D-09 exempts the library folder from the new-file rules, so a page placed there could never "pass the scan" in any meaningful sense (D-12). Put it beside the other routed pages.

### Component API (recommended; board source named so the planner can cite it)

| Component | Element | Props | Look / states | Board section |
|-----------|---------|-------|---------------|---------------|
| Button | `<button type="button" tabIndex={0}>` | `variant` filled (default) / outline / word; `busy`; `...rest` | no `look` prop (D-07). Rest, hover, pressed, focus, busy. Word is drawn as the Standalone link plus a 44 by 44 hit area (`.sc-link--word::after`) | `actions-and-places.html`: "Button · Filled", "Button · Outline", "Button · Word, and Link · Standalone: one drawing" |
| Link | react-router `<Link tabIndex={0}>` | `variant` standalone / inline / back; `look` app (default) / sheet; `current` | Current renders `<span aria-current="page">`, not an anchor, as `UprightRail.jsx` does for the row in view | "Link" (Standalone, Inline, Back), `sheet-looks.html` "Link · Sheet look" |
| Heading | `h1` / `h2` / `h3` per role | `role`, `ref`, `...rest`; carries `tabIndex={-1}` | Not interactive. Focused only when the app puts focus there | `page-pieces.html` "Heading" |
| StatusMark | inline `<svg aria-hidden="true">` | `kind` | five shapes (see Code Examples); no states | "Status mark · five shapes" |
| BarStatusItem | react-router `<Link tabIndex={0}>` | `state` (five), phrases/words from caller (Open Question 7), `current` | Rest, hover, pressed, focus, current, attention (1px ink outline, inside the box) | "Bar status item, with its five Status marks" |
| StateBlock | `<section>` | children: mark, Lead heading, detail, Result line, one Button | Rest only | "State block" |
| InPlaceChoice | `<div>` | children; renders only when open; focuses its Block heading on mount | closed = left out of the markup | "In-place choice" |
| EntryRow / EntryList | `<ul class="sc-entries">` / `<li class="sc-entry">` | what, happened, actions | Rest; removed = caller moves focus | "Entry row" |
| StatePanel | `<div>` | Page title, body, optional count, actions | four variants are data, not props | "State panel" |
| ResultLine | `<p>` | `variant` plain / advice | empty = left out of the markup | "Result line" |
| ReadingLayout | `<div>` | children | one 640 column inside `--gap-page` padding | "Reading layout" |

The Page notice and Announcer are not rebuilt (D-06).

### Pattern 1: A component owns its element, its tab stop and its classes

**What:** One raw element, `tabIndex={0}` after the prop spread (as the existing `Button.jsx` does so no caller can drop it), library classes built from props, no `look` read from anywhere but the prop.
**When to use:** Every interactive library component.
**Example:**
```jsx
// Source: pattern from app/src/ui/Button.jsx (read this session); classes and states from the 018 boards
import './base.css';
import './Button.css';

export function Button({ ref, type = 'button', variant = 'filled', busy = false, onClick, className, ...props }) {
  const classes = ['sc-ring', variant === 'word' ? 'sc-link sc-link--word' : `sc-btn${variant === 'outline' ? ' sc-btn--outline' : ''}`, className];
  return (
    <button
      ref={ref}
      type={type}
      aria-busy={busy || undefined}
      data-busy={busy || undefined}
      onClick={busy ? undefined : onClick}
      className={classes.filter(Boolean).join(' ')}
      {...props}
      tabIndex={0}
    />
  );
}
```

### Pattern 2: Real states plus a forced-state hook for stills

The boards draw states with `.is-hover`, `.is-pressed`, `.is-focus`, `.is-busy` classes under a `.sc` wrapper, because the canvas ignores real hover. The app needs real pseudo-classes, and the `/components` page needs stills (D-15). Do both with one selector list per state, and have the page pass `data-state` through the component's `...rest`:

```css
/* Source: rules ported from the boards' .sc-btn block (actions-and-places.html CSS); selectors re-expressed */
@media (hover: hover) {
  .sc-btn:hover { background: var(--app-blue-hover); border-color: var(--app-blue-hover); border-width: var(--app-rule-row); padding: var(--gap-s) var(--gap-m); }
}
.sc-btn:active,
.sc-btn[data-state="pressed"],
.sc-btn[data-busy],
.sc-btn[data-state="busy"] { background: var(--app-blue-pressed); border-color: var(--app-blue-pressed); }
.sc-btn[data-state="hover"] { background: var(--app-blue-hover); border-color: var(--app-blue-hover); }
.sc-btn:focus-visible,
.sc-btn[data-state="focus"] { outline: var(--focus-outline-width) solid var(--app-text); outline-offset: var(--focus-outline-offset); }
```

Stills sit in an `inert` wrapper (`<div inert>`): React 19 supports the boolean prop and `Shell.jsx` already uses it (`<main className="shell__main" inert={open}>`) [VERIFIED: app/src/ui/Shell.jsx:660]. `inert` removes the stills from the Tab order and the accessibility tree and blocks pointer events, so D-15's "stills kept out of the Tab order" needs no change to any component. Hover must be gated to `@media (hover: hover)` (the contract: "Hover (fine pointer)"); pressed is not gated ("Pressed (every pointer)"). `css-source.js` parses exactly one top-level `@media` level, which this uses [VERIFIED: app/src/styles/css-source.js:18-26 header comment].

### Pattern 3: CSS files, specificity and order

- `base.css` holds the ring (`.sc-ring:focus-visible { outline… }`) and the shared hover and pressed conventions. Each component's `.jsx` imports `./base.css` first and then its own `.css`; Vitest stubs CSS imports (no component imports CSS today, so this is a first, but `css` handling defaults to stubbing under Vitest), and Vite bundles them into the one stylesheet. Importing from each component leaves `main.jsx` untouched, which keeps the D-19 diff shorter.
- Never rely on file order for a tie. Write every state and override rule with at least two class-level selectors in specificity (a class plus a pseudo-class, or two classes), so `.sc-link--inline.sc-ring:focus-visible` beats `.sc-ring:focus-visible` regardless of which file the bundle lists first.
- The boards' purple `.lb-*` classes and the `.asb` overrides are board chrome. None goes in the library.

### Pattern 4: The scan (COMP-03) extends `tabindex-scan.test.js`

Facts about the existing file [VERIFIED: app/src/ui/tabindex-scan.test.js, read in full]: it reads every `.jsx` under `app/src` not containing `.test.`, strips comments, matches `<(a|Link|NavLink|button|select|input)(?=[\s/>])`, requires a literal `tabIndex={0}`, and its second rule flags raw `button`, `select` and `input` outside `SHARED_CONTROL_FILES`. The constant reads, verbatim:

```js
const SHARED_CONTROL_FILES = ['ui/Button.jsx', 'ui/Checkbox.jsx', 'ui/Radio.jsx', 'ui/Select.jsx'];
```

What the phase must change in that file:

1. **Add the library's raw-control files to `SHARED_CONTROL_FILES`** (the library `Button.jsx` and the Bar status item only if it renders a button; the library Link renders react-router `Link`, which rule 2 does not flag). Without this the existing suite goes red the moment the library Button lands (D-05 puts a raw `<button>` there).
2. **Add the frozen list.** Generate it at phase start, before any new file: `cd app/src && find . -name '*.jsx' ! -name '*.test.*' | sed 's#^\./##' | sort`. At research time that gave 50 files, from `main.jsx`, `router.jsx` and 48 under `ui/` (including `ui/catalog.fixtures.jsx`, which has no `.test.` in its name) [VERIFIED: find output, this session]. A frozen entry with no matching file fails the test (D-09), mirroring `applyAllowlist`'s `stale` result.
3. **New-file rules (D-10).** For a file not on the frozen list and not under `ui/library/`: widen the tag regex to `<(a|button|input|select|textarea|h[1-6]|Link|NavLink)(?=[\s/>])` and report every hit; report any import whose resolved path is one of `ui/Button.jsx`, `Checkbox.jsx`, `Radio.jsx`, `Select.jsx`, `Segmented.jsx`. Resolve the import relative to the importing file: a plain `/Button\.jsx` match would also catch `library/Button.jsx`.
4. **Stylesheet rule (D-11).** Read every `.css` under `app/src` outside `ui/library/` (and outside the page's own `ComponentsPage.css`, which uses a different prefix), strip comments, and fail on `(?<![\w-])\.sc-` in a selector. Use `readAllRules` from `css-source.js` to take selectors only, so the declaration `var(--app-notebook-desc-leading)` is never a false hit [VERIFIED: app.css, shell.css, notebook.css contain `desc-leading` where "sc-" is not preceded by a dot].
5. **Prove it fails (D-12).** Keep the file's own pattern: in-memory fixtures that run each new rule on a planted raw control and on a clean component source, plus the real-tree pass. The scan's helpers (`stripComments`, `tagEnd`, `applyAllowlist`) are file-local, so extending the file in place reuses them with no extraction.

Known blind spots stay as stated in the file's header (a computed tag name, a tag built at runtime).

### Pattern 5: The ring test (D-18)

jsdom has no layout and does not resolve `var()` in a computed corner reliably, so the corner check needs a real engine. Two layers:

- **Always-on source layer (`npm test`, node):** with `readAllRules` over every library CSS file, every rule whose selector ends in `:focus-visible`, `[data-state="focus"]` or the heading's focus selector must sit with a `border-radius` on the same class that reads one of `--app-radius-control`, `--app-radius-word`, or (for the Sheet-look link) `0`; none may set `border-radius: 0` on an App-look class.
- **Browser layer (WebKit, then Chrome):** serve the production build, open `/components`, Tab through the live instances and also read the forced-focus stills, and for each element with a solid outline of at least 2px read the four longhands (`border-top-left-radius` and the other three). Fail on any App-look ring with a corner under 4px. The Sheet-look link is skipped by its `data-look="sheet"`. No Segmented or Axis mark is built, so the exemption list is empty in this phase. The existing script's logic (collect `outlineStyle === 'solid' && parseFloat(outlineWidth) >= 2`, read `borderRadius`) is the pattern [VERIFIED: .planning/canvas-generators/controls-ring-sweep.mjs, read in full]. For the heading, send a key press and then call `focus()`, so `:focus-visible` matches by the heuristic.
- **Build into a scratch directory, not `app/dist`.** Mark deploys `dist` by hand between waves (memory: "Tell Mark when the dist build is safe"); `app/dist` is gitignored [VERIFIED: app/.gitignore:11]. Use `vite build --outDir <scratch>` and `vite preview` against it. One Vite process per workspace (CLAUDE.md convention) applies to the dev server; do not start a second one.

### Pattern 6: Proving COMP-04 (D-19)

- **File check:** a script (or a verification command in the plan, not a Vitest test, since it needs git) lists `git diff --name-only <phase-start-sha>..HEAD -- app/src` and fails on any path outside: `ui/library/**`, `ui/ComponentsPage.jsx`, `ui/ComponentsPage.css`, `router.jsx`, `styles/tokens.css`, `main.jsx` (only if needed), and test files. The plan should name the start SHA in its first task. `styles/tokens.test.js` and `ui/tabindex-scan.test.js` are test files and are allowed to change.
- **Screenshot check:** capture baseline PNGs of the existing routes from a build of the start commit before the first edit, then repeat after the last edit and compare. The route list is the one in the 2026-11-28 sweep: `/`, `/notebook`, `/notebook/new`, `/ingredients`, `/search`, `/recipe-book`, `/idea-log`, `/kitchen`, a recipe page such as `/notebook/olive-oil-ice-cream/olive-oil-ice-cream-v1`, and its `/print` route [VERIFIED: field-chrome-sweep.md "States visited"]. Pages that print a date can differ by day; fix the clock in the context or mask the date.

### Anti-Patterns to Avoid
- **A `.sc` ancestor, a React context or a `data-look` on a wrapper.** D-07 forbids all three. `data-look` is allowed on the element itself, set from the prop.
- **Wrapping the old `Button.jsx`.** D-05.
- **A fallback `:where(:focus-visible) { border-radius }` rule.** D-18 dropped it.
- **Styling a library component from a page stylesheet.** That is COMP-01's failure; the scan catches the prefix.
- **Putting the `/components` page in the library folder.** Hides it from the scan.
- **`border-radius: 0` or no radius on any App element that can take focus.** The global `button { border-radius: 0 }` and bare `a` (no radius) mean a library element that forgets its own radius draws a square ring.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Navigation links | A hand-written `<a href onClick>` with `history.pushState` | react-router `Link` inside the library Link | Client-side navigation, correct `href`, already how every in-app link works; the scan allows it only inside the library |
| Keeping stills out of Tab and the accessibility tree | `tabIndex={-1}` on every specimen, or per-component "still" flags | `<div inert>` around the stills | One attribute; no component changes; `Shell.jsx` already uses `inert` |
| Parsing CSS in tests | A new regex CSS parser | `readAllRules`, `readCustomProperties`, `stripCssComments` in `app/src/styles/css-source.js` | One reader for every style suite, with a stated one-level `@media` contract |
| Page notice and announcer | Library twins | `usePageNotice` / `PageNotice` and `useAnnouncer` / `useStructureWord` as they are | D-06 |
| The five marks | Icon packages | The five SVG fragments below, 24 viewBox, 1.5 stroke, `currentColor` | The shell's own icon grammar; no dependency |
| Contrast maths | A new luminance helper | The `channels` / `luminance` / `ratio` helpers inside `tokens.test.js` | Already the authority for companion contrast |

**Key insight:** the cost of this phase is not writing components; it is that three existing guards and two global CSS rule families were written for a world with one control file per kind and no library folder. Each needs a named, small edit, and each is a place where a literal port of the boards fails quietly.

## Common Pitfalls

### Pitfall 1: Global bare-element rules outrank a single-class library rule
**What goes wrong:** On hover, a library button grows a 2px border and 6px padding, or a Word shifts sideways.
**Why it happens:** `app.css` has `button, select { border: 1px solid ink; border-radius: 0; background: none; padding: calc(...) }`, `button:hover, select:hover { border-width: 2px; padding: var(--gap-xs) }`, `a { color: ink; text-decoration: underline… }` and `:focus-visible { outline… }` [VERIFIED: app.css:59-92 and :195-201, read this session]. `button:hover` has specificity (0,1,1); a library `.sc-btn` is (0,1,0). The boards hid this: `.sc .sc-btn` is (0,2,0) and the boards use `.is-hover` classes, not `:hover`.
**How to avoid:** Every library state rule restates every property the global rule could change: `border-width` and `padding` on `:hover` for every button-based class (`.sc-btn`, `.sc-link--word`, `.sc-status` if a button), and `outline` and `outline-offset` on focus. Write them as `.sc-x:hover`, never a bare `.sc-x`. A real-browser check reads computed `padding` and `border-width` at rest and hovered for each live instance and fails on any change that is not the designed 1 to 2px border swap.
**Warning signs:** the box size changes under the pointer; a Word moves; a ring is 1px/offset 2px of the wrong colour.

### Pitfall 2: The existing tabindex scan fails on the library Button
**What goes wrong:** `npm --prefix app test` goes red the moment `ui/library/Button.jsx` exists.
**Why it happens:** rule 2 (`rawControlsOutsideShared`) flags any raw `button`, `select` or `input` outside the four files in `SHARED_CONTROL_FILES`.
**How to avoid:** Add the library file to that list in the same commit that adds the file (Pattern 4, change 1).

### Pitfall 3: `tokens.test.js` cannot see the library folder, and fails on unread tokens
**What goes wrong:** (a) a typo'd `var(--…)` in a library CSS file is never caught; (b) the "nothing is declared and never read" test fails once the new tokens land.
**Why it happens:** the test builds its reference set from `['tokens.css','app.css','home.css','shell.css','notebook.css','print.css']` and from `.js`/`.jsx` files directly inside `ui/` and `domain/` (`readdirSync`, not recursive) [VERIFIED: app/src/styles/tokens.test.js:19-80]. Four of the new tokens are read only by controls that are designed and not built: `--app-control-edge` (segmented option, box, dot), `--app-size-box`, `--app-radius-box` (checkbox box, dot) and `--app-field-w-figure` (number field) [VERIFIED: rule-by-rule check of the boards' library CSS, this session]. The other seven have a built consumer.
**How to avoid:** extend `CSS_FILE_NAMES` handling to include `ui/library/*.css` and `ui/library/*.jsx`; add those four names to `expectedUnread` with a comment citing decision 17, as `--app-pantry` is today; add `--focus-outline-offset-inline` to the `SHARED_SPACING_AND_RULES` list in the prefix-discipline test (it is neither `--sheet-` nor `--app-`). Contrast: add the white label on `--app-blue-hover` and on `--app-blue-pressed` to the 4.5:1 test; the boards report 5.04:1 and 5.94:1 [CITED: actions-and-places.html "Tokens to add" table].

### Pitfall 4: "Ten tokens" is eleven
**What goes wrong:** a plan built to "ten tokens" leaves one out and a library rule reads an undeclared name.
**Why it happens:** CONTEXT D-02 and the roadmap say ten; `CONTRACT.md` §5 lists eleven [VERIFIED: CONTRACT.md:49-61]. The table, verbatim:

```
| `--app-blue-hover` | `#136ed0` | new name, existing value |
| `--app-blue-pressed` | `#1163bc` | new colour |
| `--app-surface-pressed` | `var(--app-divider)` | new name, existing value |
| `--app-control-edge` | `var(--app-text-secondary)` | new name, existing value |
| `--app-size-box` | `16px` | new name, existing value |
| `--app-radius-box` | `var(--app-radius-rail)` | new name, existing value |
| `--app-field-w-figure` | `64px` | new size |
| `--app-radius-word` | `var(--app-radius-rail)` | new name, existing value |
| `--app-pad-word` | `4px` | new name, existing value |
| `--focus-outline-offset-inline` | `0px` | new value |
| `--app-col-page` | `640px` | new name, existing value |
```

**How to avoid:** add all eleven. A script check: every `var(--…)` read in the boards' `.sc` block is either in `tokens.css` or one of these eleven; this research ran that check and found no other missing name [VERIFIED: scripted comparison against tokens.css, this session].

### Pitfall 5: The Word's hit area needs `position: relative`, and a ring sweep may read the wrong box
**What goes wrong:** the 44 by 44 target does not appear, or the sweep reads the `::after` as the ring box.
**How to avoid:** copy `.sc-link--word { position: relative }` and `.sc-link--word::after { content:""; position:absolute; top:50%; left:50%; width:100%; min-width:var(--touch-min); height:var(--touch-min); transform:translate(-50%,-50%) }` from the boards (build from the boards' CSS, per CONTEXT "Specific Ideas"). The word's box stays 43.6 by 18.2 and the ring stays 52 by 26.2 [CITED: sketch 018 README, "The two answers of 2026-11-30, measured"].

### Pitfall 6: Heading focus modality
**What goes wrong:** the focused Page title shows no ring on arrival after a tap or click.
**Why it happens:** script `focus()` after a pointer press does not match `:focus-visible` in Chromium or WebKit. The app already hit this: `.is-landing-focus:focus` exists because "the page-level effect … follows a mouse-driven Save click, so the page's one :focus-visible rule … draws no ring for it" [VERIFIED: app.css:594-613].
**How to avoid:** recommended: the heading ring uses `:focus-visible` (so a mouse click on heading text shows no ring), and the arrival effect is correct for keyboard and assistive arrivals. If Mark wants the ring after a tap-arrival too, use `:focus` on the heading only (it is never a Tab stop, so `:focus` can only be script or click focus). This is a small choice for Mark; see Open Question 6. Not measured here.

### Pitfall 7: Pressed on the iPad
**What goes wrong:** the pressed look never shows on a tap.
**Why it happens:** `:active` on iOS Safari has historically needed a touch listener on the page; whether iPadOS 27 Safari still needs one is not established.
**How to avoid:** the contract says pressed shows on every pointer, and the boards were measured with a coarse pointer in Playwright, which does not prove touch `:active`. Plan an explicit iPad check of Button, Word and Bar status item pressed on the production build; if it fails, add the smallest `pointerdown`/`pointerup` data attribute in `base.css`'s companion hook, not a per-component fix. [ASSUMED]

### Pitfall 8: Page-notice stills
**What goes wrong:** three Page notice specimens stack at the window foot, or a page stylesheet reaches into the library.
**Why it happens:** `.page-status` is `position: absolute` inside `.page-status-anchor`, which is `position: fixed` to the window foot [VERIFIED: app.css:345-366 and :408-412]. The boards neutralise it with `.asb .page-status{margin:0}` and `.asb .page-status-anchor{position:static}`.
**How to avoid:** the page's own `ComponentsPage.css` supplies a `cp-still` wrapper that makes the anchor and card static for specimens (the stylesheet mentions `.page-status`, not `.sc-`, so D-11 allows it; `app.css` is untouched, D-19). Show the real one live through `usePageNotice` with a button that calls `announce(...)`.

### Pitfall 9: Conventions text now disagrees with the code
**What goes wrong:** `.planning/codebase/CONVENTIONS.md` and the Conventions block of `.claude/CLAUDE.md` say "every button … renders through `app/src/ui/Button.jsx, Checkbox.jsx, Radio.jsx or Select.jsx`". D-05 puts a second raw `<button>` in the library [VERIFIED: CONVENTIONS.md, last bullet].
**How to avoid:** a doc task edits that bullet to name the library files, and edits the same bullet in `.claude/CLAUDE.md` by hand. Do not run the CLAUDE.md generator on the real file (memory: `generate-claude-md` is destructive here; only Conventions has a source).

### Pitfall 10: Two unrelated components named `Button.jsx`
**What goes wrong:** a new page imports `./Button.jsx` meaning the library one and the scan flags it (or the reverse).
**How to avoid:** the import rule resolves paths (Pattern 4, change 3). Pages import from `./library/index.js`. Keep the filename `Button.jsx` in the library for parity with the roadmap's words.

### Pitfall 11: Browser tests and the dist folder
Covered in Pattern 5: build to a scratch `--outDir`; never to `app/dist`.

## Code Examples

### The five Status marks (verbatim from the board markup)
```jsx
// Source: .planning/sketches/018-control-library/actions-and-places.html, "Status mark · five shapes"
const MARKS = {
  upToDate: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  waiting: <circle cx="12" cy="12" r="7" />,
  sending: (<><path d="M12 20V5" /><path d="M6 11l6-6 6 6" /></>),
  offline: (<><circle cx="12" cy="12" r="7" /><line x1="7.05" y1="7.05" x2="16.95" y2="16.95" /></>),
  attention: (<><path d="M12 4.5v10" /><circle cx="12" cy="19" r="1.2" /></>),
};
// Wrapper on every one: viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"
```
The mapping of mark to meaning (up to date = tick, changes waiting = open circle, sending = arrow up, offline = circle with slash, needs attention = exclamation) was read off the five items in the "five meanings" row [VERIFIED: board markup, this session]. The Back chevron is `<path d="M14.5 6l-6 6 6 6" />` in the same wrapper.

### The route
```jsx
// Source: app/src/router.jsx children array (read this session); one line added
{ path: '/components', Component: ComponentsPage },
```
No nav link is added; `Shell.jsx` does not change (D-13).

### The heading's arrival focus
```jsx
// A new page's Page title takes focus on arrival (CONTRACT.md section 4); the heading is never a Tab stop
const titleRef = useRef(null);
useEffect(() => { titleRef.current?.focus(); }, []);
return <Heading role="page" ref={titleRef}>Components</Heading>;   // renders <h1 tabIndex={-1}>
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Control look from where the control sits (35 placement-dependent rules) | Control owns its look through its own class | This phase | The field-chrome sweep's defects stay on existing pages (COMP-04) and cannot recur on new ones |
| Sketch states as `.is-hover` classes under a `.sc` wrapper | Real `:hover` (fine pointer), `:active`, `:focus-visible`, plus `data-state` for stills | This phase | Required to be a working control |
| `ui/Button.jsx` as a bare tab-stop carrier | A library Button that owns its look and its tab stop | This phase | Beside, not wrapping (D-05) |

**Deprecated/outdated:** the roadmap and CONTEXT say "ten tokens" and name only "page title and section heading" for Heading. The contract has eleven tokens and four heading roles (Open Questions 3 and 4).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `playwright-core` is a safe name to add as a devDependency (found in this repo's scripts, not confirmed against official docs this session; seam says SUS for recency) | Standard Stack | Low: it is the Microsoft project, but the planner gates the install behind a human-verify task |
| A2 | `:active` pressed look works on iPadOS 27 Safari without a touch listener | Pitfall 7 | Pressed look missing on iPad; fix is a small base-CSS hook |
| A3 | Vitest stubs CSS imports from component files so jsx tests run without CSS processing | Pattern 3 | If not, component tests fail on `import './x.css'`; trivial to see on the first test |
| A4 | A script focus after a key press matches `:focus-visible` in WebKit, so the ring sweep can focus headings | Pattern 5 | The heading ring cannot be swept that way; use a Tab-reachable proxy or `:focus` |
| A5 | React 19 and react-router `Link` do not pass a `javascript:` URL through unsafely when `to` comes from a caller | Security Domain | Callers pass internal paths only; a lint-level rule can be added to the scan |
| A6 | `vite preview` serves `index.html` for `/components` like every other route | Pattern 5 | If the SPA fallback is off, the ring test cannot open the page; existing routes already depend on it |

## Open Questions (RESOLVED)

1. **A browser-test devDependency for the ring test (D-18).** RESOLVED by Mark, 2026-11-30, as recorded in 13-02-PLAN.md (its objective and first truth: "Mark agreed the devDependency on 2026-11-30"): 13-02 pins playwright-core 1.63.0 exact behind the package-legitimacy checkpoint, and 13-10's ring test runs WebKit inside the app suite, where a skipped test fails its check.
   - What we know: `app/package.json` has no Playwright; the existing sweep scripts import `/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs` by absolute path; WebKit 2359 is installed and pairs with playwright-core 1.63.0.
   - What's unclear: whether Mark accepts a new devDependency and a browser test inside `npm --prefix app test`. The working agreement says a testing-framework choice is surfaced, not assumed.
   - Recommendation: add `playwright-core@1.63.0` exact, run the ring and hover-stability tests in a separate file that skips with a clear message when WebKit is not installed, and keep the source layer (Pattern 5) always on. If Mark says no, D-18 is met by the source layer plus a checked-in script run by hand in the phase's verification step. Orchestrator: this is a decide row for Mark.
2. **Fallback ring corner.** RESOLVED by 13-CONTEXT D-18: dropped; 13-10 Task 3 appends the settling sentence to the README Open item and CONTRACT line 43 without adding a line. Settled, not open: CONTEXT D-18 drops it. The sketch 018 README "Open" section and `CONTRACT.md` line 43 still list it. Recommendation: one sentence appended under "Open" in the README, with no line shifted, pointing to D-18 (memory: keep line numbers stable while research cites them).
3. **Token count and four unread tokens.** RESOLVED in the plans by this recommendation (no answer from Mark recorded; the recommendation asks him only if he wants the four held back): 13-03 adds the tokens and lists `--app-control-edge`, `--app-size-box`, `--app-radius-box` and `--app-field-w-figure` in `expectedUnread`, and 13-07 adds `--app-col-page`, the eleventh. Eleven, not ten; four have no built consumer. Recommendation: add all eleven, list the four in `expectedUnread` (Pitfall 3). Confirm with Mark only if he wants the four held back until the form controls are built.
4. **Heading roles.** RESOLVED in the plans, from the board (D-01), as 13-04-PLAN.md flagged assumption A2: all four roles as one `Heading` whose prop is `kind`, not `role`, so `role` keeps its ARIA meaning; a planning choice shown to Mark through 13-04's summary, not an answer he gave. CONTEXT and the roadmap name Page title and Section heading; the board draws four roles (Page title 34/800, Lead 28/700, Section heading 18/600, Block heading 14/600) and the State block needs the Lead and the In-place choice the Block heading [VERIFIED: page-pieces.html "Heading"]. Recommendation: build all four as one `Heading` with a `role` prop.
5. **The Sheet look of Heading.** RESOLVED for planning, not by Mark: it rests on 13-04-PLAN.md flagged assumption A2 (no `look` prop on Heading, since CONTRACT section 1 keeps the Sheet's Heading as built), which the plans show to Mark through 13-04's summary; the confirmation asked for below is still his to give. `CONTRACT.md` §1 lists "the Sheet's Heading" as "Drawn from the build and not changed in v2.1"; `sheet-looks.html` shows the Sheet title and region name "as built". Recommendation: Heading has no `look` prop in this phase; Link is the only built Sheet look. Confirm at plan review.
6. **Heading focus ring on `:focus-visible` or `:focus`.** RESOLVED for planning, not by Mark: it rests on 13-04-PLAN.md flagged assumption A1, which departs from this recommendation and draws the heading ring on `:focus` (WebKit draws no `:focus-visible` after a script focus that follows a tap); one selector list in Heading.css, which Mark can switch at plan review or after the iPad walk. Pitfall 6. Recommendation: `:focus-visible`; ask Mark only if he wants the ring after a tap arrival.
7. **Bar status item props (D-17).** RESOLVED by Mark, 2026-11-30: D-17 as amended in 13-CONTEXT.md (`state` and the caller's words as children, a count part of the words, no count prop); built in 13-06. The board's attention state carries different words ("Sign in again", "Update needed", "Couldn't send"), so the words cannot be fixed per state. Recommendation: `state` (one of five: picks the mark; `attention` adds the 1px ink outline) and the words from the caller as one or two phrases joined by " · ", never wrapping; no hook or logic.
8. **Where the sketch's page words live.** RESOLVED by D-16 as the plans apply it: the sample words live in the Components page files (`ComponentsPage.jsx`, `ComponentsActions.jsx`, `ComponentsPieces.jsx`, `ComponentsSheet.jsx`), never in a component; 13-06 and 13-07 carry it as a MUST NOT truth. D-16 says specimens carry the boards' words; keep them in `ComponentsPage.jsx` only, never in a component.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | build, tests | yes | v24.21.0 | none needed |
| Vitest, jsdom, Vite | tests, build | yes | 5.0.0 / 30.1.1 / 8.2.2 | none needed |
| Playwright WebKit browser | ring test, screenshots | yes | webkit-2359 at `~/Library/Caches/ms-playwright/webkit-2359` | none; this is the engine that matters |
| playwright-core (in repo) | ring test inside `npm test` | no (not in `app/package.json`) | 1.63.0 only in the npx cache | Open Question 1 |
| Google Chrome | cross-check | yes | `/Applications/Google Chrome.app` | Chromium via Playwright |
| iPad on the LAN | Tab-walk (D-03) | not checkable here | — | Mark runs it from `build && preview --host`; walk the steps in WebKit first (memory) |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** an in-repo Playwright (Open Question 1).

The existing suite passes before any change: `tabindex-scan.test.js` ran 34 tests, all green, in this session.

## Security Domain

`security_enforcement` is enabled (absent or true in `.planning/config.json`: true). This phase renders caller-supplied words as text and has no input, storage, network or auth.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | — |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation / output encoding | yes (output only) | Components render `children` as React text; no `dangerouslySetInnerHTML` (project convention, no occurrence in `app/src`); the scan could add it to the new-file rules cheaply |
| V6 Cryptography | no | — |
| V14 Configuration | marginal | `/components` ships in the production build and is public once hosted (Phase 14 onward); it holds no data, only sample words |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| XSS through a prop rendered as markup | Tampering | Render as text only; keep `dangerouslySetInnerHTML` out of the library |
| Unsafe `to` on a library Link (a `javascript:` or off-site URL from a caller) | Tampering | Library Link and Bar status item accept internal paths; pages pass constants. [ASSUMED] A5 |
| A demo route exposing real data | Information disclosure | The page uses fixed sample words and does not touch the repository seam |

Accessibility is the live risk, not security: contrast on the two new blues (Pitfall 3), the Word's 44px hit area, and ring corners.

## Sources

### Primary (HIGH confidence; opened this session)
- `/Users/mark/Documents/projects/sprinkles/.planning/phases/13-the-component-library/13-CONTEXT.md` (the 19 decisions)
- `/Users/mark/Documents/projects/sprinkles/.planning/sketches/018-control-library/README.md`, `CONTRACT.md`, and the markup and inlined CSS of `actions-and-places.html`, `page-pieces.html`, `sheet-looks.html` (read through a script that split the style block from the markup); `form-controls.html` only to confirm what stays out
- `/Users/mark/Documents/projects/sprinkles/app/src/ui/tabindex-scan.test.js`, `Button.jsx`, `Checkbox.jsx`, `Radio.jsx`, `Select.jsx`, `Segmented.jsx`, `PageNotice.jsx`, `useAnnouncer.js`, `UprightRail.jsx` (header), `Placeholder.jsx`, `DeskOnly.jsx`, `controls.test.jsx` (head)
- `/Users/mark/Documents/projects/sprinkles/app/src/router.jsx`, `main.jsx`, `styles/tokens.css` (token lines), `styles/tokens.test.js`, `styles/css-source.js`, `styles/app.css` (global rules at lines 14-92, 195-201, 318-420, 586-625)
- `/Users/mark/Documents/projects/sprinkles/.planning/notes/2026-11-28-field-chrome-sweep/field-chrome-sweep.md`, `2026-11-29-v21-control-inventory-draft.md`, `2026-10-01-engineering-notes.md`, `.planning/codebase/CONVENTIONS.md`, `.planning/canvas-generators/controls-ring-sweep.mjs`
- `/Users/mark/Documents/projects/sprinkles/.planning/REQUIREMENTS.md` (COMP-01 to COMP-04) and `ROADMAP.md` (Phase 13 section)
- npm registry via `npm view` and the `package-legitimacy` seam

### Secondary (MEDIUM confidence)
- Sketch 018's own measured figures (WebKit and Chrome at 1366, coarse pointer, not device-verified), cited where used

### Tertiary (LOW confidence)
- iPad `:active` behaviour and `:focus-visible` after script focus (training knowledge, not measured here): A2, A4

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH. Nothing new at runtime; versions read from `package.json`.
- Architecture: HIGH. Folder, CSS and scan mechanics follow D-05 to D-12 and the files read.
- Pitfalls: HIGH for 1 to 5, 8 to 10 (read from source); MEDIUM for 6 and 7 (browser behaviour not measured here).

**Research date:** 2026-11-29
**Valid until:** 2026-12-29 (the design snapshot is fixed; the existing source files move with each phase, so re-generate the frozen list at the phase's first commit, not from this document)
