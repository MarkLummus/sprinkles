# Phase 13: The component library - Pattern Map

**Mapped:** 2026-11-29
**Files analyzed:** 25 new or modified (11 library components, 12 CSS files incl. base, page + its CSS, index.js, 4 existing files edited, 2 new tests)
**Analogs found:** 17 / 25 (the rest take their pattern from sketch 018 boards, which are the acceptance target, D-01)

All analog paths below were checked with `git ls-files` and are tracked. Sketch 018 lives at `.planning/sketches/018-control-library/` (tracked planning source). The boards' CSS and markup are the primary source for every component's look; the app analogs only give the React and test shape.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `app/src/ui/library/Button.jsx` | component (raw button) | request-response | `app/src/ui/Button.jsx` | exact (shape), D-05: not imported |
| `app/src/ui/library/Link.jsx` | component (router link) | request-response | `app/src/ui/UprightRail.jsx` line 48 (current as span) + board "Link" | role-match |
| `app/src/ui/library/BarStatusItem.jsx` | component (pure, props in) | transform | `ui/library/Link.jsx` (new) + board "Bar status item" | role-match |
| `app/src/ui/library/Heading.jsx` | component (static, ref) | transform | `app/src/ui/Placeholder.jsx` line 10 (h1) + `Button.jsx` ref pattern | role-match |
| `app/src/ui/library/StatusMark.jsx` | component (SVG) | transform | board "Status mark" (RESEARCH Code Examples) | no app analog |
| `app/src/ui/library/StateBlock.jsx`, `InPlaceChoice.jsx`, `EntryRow.jsx`, `StatePanel.jsx`, `ResultLine.jsx`, `ReadingLayout.jsx` | component (static layout) | transform | `app/src/ui/Placeholder.jsx` (props to markup) + `page-pieces.html` | role-match |
| `app/src/ui/library/base.css` + one `<Component>.css` each | stylesheet | n/a | boards' inlined `.sc` CSS (actions-and-places.html, page-pieces.html, sheet-looks.html) | board is the source |
| `app/src/ui/library/index.js` | barrel | n/a | none needed | no analog |
| `app/src/ui/ComponentsPage.jsx` (+ `ComponentsPage.css`, prefix `cp-`) | page (route) | request-response, static | `app/src/ui/Placeholder.jsx` (routed page in Shell Outlet) + `PageNotice.jsx` usage | role-match |
| `app/src/router.jsx` (edit: one route line) | route config | n/a | its own `children` array, lines 146-169 | exact |
| `app/src/styles/tokens.css` (edit: eleven tokens) | config | n/a | existing token blocks | exact |
| `app/src/ui/tabindex-scan.test.js` (edit) | test (source scan) | batch | itself | exact |
| `app/src/styles/tokens.test.js` (edit) | test (source scan) | batch | itself | exact |
| `app/src/ui/library/*.test.jsx` (component tests) | test | request-response | `app/src/ui/controls.test.jsx` | exact |
| ring-corner test (browser layer) | test | batch | `.planning/canvas-generators/controls-ring-sweep.mjs` | role-match |
| `.planning/codebase/CONVENTIONS.md`, `.claude/CLAUDE.md` Conventions bullet (doc edit) | doc | n/a | the existing last bullet | exact |

## Pattern Assignments

### `app/src/ui/library/Button.jsx` (component, request-response)

**Analog:** `app/src/ui/Button.jsx` (lines 1-9). Copy the shape, do not import it (D-05).

```jsx
// tabIndex={0} sits after the prop spread so no caller can drop a button out of the Tab order ...
// React 19 passes ref as an ordinary prop, so it goes straight to the native element.
export function Button({ ref, type = 'button', ...props }) {
  return <button ref={ref} type={type} {...props} tabIndex={0} />;
}
```

Library version adds `variant` (filled/outline/word), `busy`, and `sc-` classes; see RESEARCH Pattern 1 for the full example. No `look` prop (D-07). Keep the header comment style (why tabIndex is literal, pointer to `.planning/notes/2026-10-01-engineering-notes.md`).

**State CSS:** RESEARCH Pattern 2 (hover gated to `@media (hover: hover)`, `:active`, `[data-state]` hooks for stills, `:focus-visible`). Restate `border-width` and `padding` on hover because `app.css` lines 59-92 have `button:hover` at (0,1,1) (Pitfall 1).

### `app/src/ui/library/Link.jsx` and `BarStatusItem.jsx` (component, request-response)

**Analog:** `app/src/ui/UprightRail.jsx` line 48 for the "current is not an anchor" shape:

```jsx
<span className="notebook-upright__link" aria-current={entry.inView ? 'page' : undefined}>
```

Imports follow `ui/DeskOnly.jsx` line 2: `import { Link } from 'react-router';`. Every `<Link>` carries a literal `tabIndex={0}` (scan rule 1). Looks via a `look` prop on the element (`data-look="sheet"` on the element itself, never an ancestor). Back chevron path `M14.5 6l-6 6 6 6` and the five mark paths: RESEARCH "Code Examples".

BarStatusItem is pure (D-17): `state` + caller words in, no hook, no store, no sync logic.

### `app/src/ui/library/Heading.jsx` (component, static)

**Analog:** `app/src/ui/Placeholder.jsx` line 10 (`<h1 className="place__title">`) for page-title role; ref-as-prop from `ui/Button.jsx`. Render `tabIndex={-1}` (never a Tab stop; the scan's rule 1 only covers `a/Link/NavLink/button/select/input`, so a heading is not flagged). Arrival focus example: RESEARCH "The heading's arrival focus".

### `StateBlock`, `InPlaceChoice`, `EntryRow`/`EntryList`, `StatePanel`, `ResultLine`, `ReadingLayout` (static layout components)

**Analog:** `app/src/ui/Placeholder.jsx` (lines 9-18): props to markup, caller supplies words, optional pieces left out of the markup when empty.

```jsx
export function Placeholder({ name, note = `${name} is not built yet.`, children }) {
  return (
    <div className="list-page place">
      <h1 className="place__title">{name}</h1>
      {children}
      {note !== null && <p className="place__note">{note}</p>}
    </div>
  );
}
```

Markup and CSS come from `page-pieces.html`. Inside these components, headings come from `library/Heading.jsx` and buttons from `library/Button.jsx`. Render caller text as children only; no `dangerouslySetInnerHTML`.

### `app/src/ui/ComponentsPage.jsx` (page, static) - outside `ui/library/`

**Analog:** `app/src/ui/Placeholder.jsx` (a routed page rendered in Shell's Outlet); notice usage from `app/src/ui/PageNotice.jsx` lines 15-52:

```jsx
export const PageNoticeContext = createContext(() => undefined);
export function usePageNotice() { ... return [message, announce]; }
export function PageNotice({ message }) {
  return (
    <div className="page-status-anchor">
      <p className="page-status" role="status" aria-live="polite">{message}</p>
    </div>
  );
}
```

Use `const [message, announce] = usePageNotice();` and render `<PageNotice message={message} />` before the page root, as the comment says. Live demo calls `announce(...)` from a library Button. Stills sit in `<div inert>`: precedent `app/src/ui/Shell.jsx` line 660 `<main className="shell__main" inert={open}>`. The page must use only library components for controls and headings (it is the scan's real-tree pass, D-12). Own CSS prefix `cp-`; it may mention `.page-status` (Pitfall 8) but never `.sc-`.

### `app/src/router.jsx` (edit)

**Analog:** `router.jsx` lines 146-169, the `children` array. Add one entry and one import, nothing else:

```jsx
import { SheetCodeSearch } from './ui/SheetCodeSearch.jsx';   // import style, line 8
{ path: '/search', Component: SheetCodeSearch },                // route style, line 169
// new:
{ path: '/components', Component: ComponentsPage },
```

### CSS import style

**Analog:** `app/src/main.jsx` lines 3-9 import stylesheets as bare side-effect imports (`import './styles/app.css';`). Library components import `./base.css` then `./<Component>.css` from the `.jsx` (RESEARCH Pattern 3), so `main.jsx` stays untouched (D-19). No component imports CSS today: first of its kind, Vitest should stub it (A3).

### `app/src/ui/tabindex-scan.test.js` (edit in place)

**Analog:** itself. Reuse its file-local helpers. Excerpts to extend:

`SHARED_CONTROL_FILES` (line 26): add the library files that hold a raw control, same commit as the file (Pitfall 2).

```js
const SHARED_CONTROL_FILES = ['ui/Button.jsx', 'ui/Checkbox.jsx', 'ui/Radio.jsx', 'ui/Select.jsx'];
```

Tag regex (line 73) is the one to widen for new files (add `textarea`, `h[1-6]`):

```js
for (const match of clean.matchAll(/<(a|Link|NavLink|button|select|input)(?=[\s/>])/g)) {
```

Real-tree file listing (lines 250-255), reuse verbatim for the frozen-list test:

```js
const labels = readdirSync(srcDir, { recursive: true })
  .map((p) => p.split(path.sep).join('/'))
  .filter((p) => p.endsWith('.jsx') && !p.includes('.test.'))
  .sort();
```

Stale-entry pattern (lines 95-103, `applyAllowlist` returns `{ violations, stale }`): mirror it for the frozen list; a frozen entry with no file fails. In-memory fixture style (lines 105-124, `it.each(kinds)` with an untagged and a tagged source) is the pattern for the D-12 planted-raw-control proof. Import resolution for the old-Button ban must resolve relative paths, since `library/Button.jsx` also ends in `Button.jsx` (Pitfall 10). Generate the frozen list at the phase's first commit: `cd app/src && find . -name '*.jsx' ! -name '*.test.*' | sed 's#^\./##' | sort` (50 files at research time).

Stylesheet rule (D-11): use `readAllRules` from `app/src/styles/css-source.js` so only selectors are read; fail on `(?<![\w-])\.sc-` outside `ui/library/` and `ComponentsPage.css`.

### `app/src/styles/tokens.test.js` (edit in place)

**Analog:** itself. Lines 19, 45-59, 77-80:

```js
const CSS_FILE_NAMES = ['tokens.css', 'app.css', 'home.css', 'shell.css', 'notebook.css', 'print.css'];
function jsSourceFiles(dir) {          // readdirSync(dir): NOT recursive, so ui/library/ is invisible
  return readdirSync(dir).filter((name) => /\.(js|jsx)$/.test(name)).map(...)
}
const jsFiles = [...jsSourceFiles(UI_DIR), ...jsSourceFiles(DOMAIN_DIR)];
```

Add `ui/library/*.css` and `ui/library/*.{js,jsx}` (and `ComponentsPage.css`) to the reference set. In the "nothing is declared and never read" test (line 91 on), add `--app-control-edge`, `--app-size-box`, `--app-radius-box`, `--app-field-w-figure` to `expectedUnread` with a comment citing sketch 018 decision 17, as `--app-pantry` is handled. Add `--focus-outline-offset-inline` to the prefix-discipline shared list. Add the two new blues to the 4.5:1 contrast test using the file's `channels`/`luminance`/`ratio` helpers (read the remainder of the file, beyond line 110, before editing).

### `app/src/styles/tokens.css` (edit)

Add eleven tokens, not ten (Pitfall 4). Values verbatim from `CONTRACT.md` section 5 (lines 49-61), quoted in RESEARCH Pitfall 4. Follow the existing naming and block grouping already in `tokens.css`; read it first.

### `app/src/ui/library/*.test.jsx` (component tests)

**Analog:** `app/src/ui/controls.test.jsx` lines 1-45.

```jsx
// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { act, createRef } from 'react';
import { createRoot } from 'react-dom/client';
function mount(element) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => { root.render(element); });
  return { node: container.firstElementChild, unmount() { act(() => root.unmount()); container.remove(); } };
}
it('keeps tabindex="0" when a caller passes tabIndex={-1}', () => {
  const { node, unmount } = mount(<Button tabIndex={-1}>Go</Button>);
  expect(node.getAttribute('tabindex')).toBe('0');
  unmount();
});
```

Link/Router components need a memory router wrapper in their mounts; no existing analog was opened for that, check how `UprightRail` tests mount.

### Ring-corner test (D-18, browser layer)

**Analog:** `.planning/canvas-generators/controls-ring-sweep.mjs`. Core logic to copy (line 8 of the script): collect elements where `outlineStyle === 'solid' && parseFloat(outlineWidth) >= 2` (also check `::after`), read `borderRadius`; here assert each App-look ring corner is at least 4px, skip `data-look="sheet"`. Do not copy the hard-coded `/Users/mark/.npm/_npx/.../playwright-core/index.mjs` import; the dependency decision is RESEARCH Open Question 1 (a decide row for Mark). Run against `vite build --outDir <scratch>` + `vite preview`, never `app/dist`. Always-on source layer: `readAllRules` over library CSS.

## Shared Patterns

### Literal tabIndex={0} after the spread
**Source:** `app/src/ui/Button.jsx` line 8; enforced by `app/src/ui/tabindex-scan.test.js`.
**Apply to:** every library element that is an `a`, `Link`, `button`, `select` or `input`.

### Look is a prop on the element
**Source:** D-07 (no analog in code; `data-look` on the element only).
**Apply to:** Link (app/sheet). Button, Heading, State block etc. have no look prop.

### Tokens only, no literals
**Source:** `app/src/styles/tokens.test.js` (every `var()` resolves; no literal). Boards' `.sc` CSS already reads existing tokens plus the eleven new ones.
**Apply to:** every library CSS file. Drop the boards' `.sc` wrapper and `.lb-*` / `.asb` board chrome; write state rules at two-class specificity.

### Stills kept out of Tab and the a11y tree
**Source:** `app/src/ui/Shell.jsx` line 660 (`inert={open}`).
**Apply to:** the stills on `ComponentsPage.jsx`; stills use `data-state` through `...rest`.

### Source-reading CSS tests
**Source:** `app/src/styles/css-source.js` (`readAllRules`, `readCustomProperties`, `stripCssComments`; one top-level `@media` level only, other at-rules throw).
**Apply to:** the stylesheet scan, the token test extension, the ring source layer. Library CSS must stay within that contract (no `@supports`, `@keyframes` or nested at-rules unless the parser is extended).

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `ui/library/StatusMark.jsx` | component (SVG) | transform | No icon component exists; use board markup (RESEARCH Code Examples). |
| `ui/library/*.css` (per-component CSS files) | stylesheet | n/a | All app CSS is five shared files (`app.css` 3,177 lines); per-component files are a new pattern (D-08). Source is the boards' inlined CSS. |
| `ui/library/index.js` | barrel | n/a | No barrel in `app/src/ui`. |
| Real-browser ring test inside `npm test` | test | batch | `app/` has no browser-test dependency; pending Mark's answer (RESEARCH Open Question 1). |
| COMP-04 diff check and before/after screenshots | verification | batch | Needs git; a plan verification command, not a Vitest test (RESEARCH Pattern 6). |

## Metadata

**Analog search scope:** `app/src/ui/`, `app/src/styles/`, `app/src/router.jsx`, `app/src/main.jsx`, `.planning/canvas-generators/`
**Files read:** tabindex-scan.test.js, ui/Button.jsx, router.jsx, tokens.test.js (1-110), controls.test.jsx (1-45), css-source.js (header), PageNotice.jsx, Placeholder.jsx, DeskOnly.jsx (head), UprightRail.jsx (line 48), main.jsx (head), controls-ring-sweep.mjs
**Tracked-source check:** `git ls-files` printed all checked app and canvas-generator analogs (no mirror paths)
**Pattern extraction date:** 2026-11-29
