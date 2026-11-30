---
phase: 13-the-component-library
reviewed: 2026-11-30T00:00:00Z
depth: standard
files_reviewed: 46
files_reviewed_list:
  - app/package.json
  - app/src/router.jsx
  - app/src/styles/tokens.css
  - app/src/styles/tokens.test.js
  - app/src/ui/ComponentsActions.jsx
  - app/src/ui/ComponentsPage.css
  - app/src/ui/ComponentsPage.jsx
  - app/src/ui/ComponentsPage.test.jsx
  - app/src/ui/ComponentsPieces.jsx
  - app/src/ui/ComponentsSheet.jsx
  - app/src/ui/library/Actions.css
  - app/src/ui/library/Actions.jsx
  - app/src/ui/library/BarStatusItem.css
  - app/src/ui/library/BarStatusItem.jsx
  - app/src/ui/library/BarStatusItem.test.jsx
  - app/src/ui/library/base.css
  - app/src/ui/library/Body.css
  - app/src/ui/library/Body.jsx
  - app/src/ui/library/Button.css
  - app/src/ui/library/Button.jsx
  - app/src/ui/library/Button.test.jsx
  - app/src/ui/library/EntryRow.css
  - app/src/ui/library/EntryRow.jsx
  - app/src/ui/library/Heading.css
  - app/src/ui/library/Heading.jsx
  - app/src/ui/library/Heading.test.jsx
  - app/src/ui/library/InPlaceChoice.css
  - app/src/ui/library/InPlaceChoice.jsx
  - app/src/ui/library/library-source.test.js
  - app/src/ui/library/pieces.test.jsx
  - app/src/ui/library/ReadingLayout.css
  - app/src/ui/library/ReadingLayout.jsx
  - app/src/ui/library/ResultLine.css
  - app/src/ui/library/ResultLine.jsx
  - app/src/ui/library/StateBlock.css
  - app/src/ui/library/StateBlock.jsx
  - app/src/ui/library/StateBlock.test.jsx
  - app/src/ui/library/StatePanel.css
  - app/src/ui/library/StatePanel.jsx
  - app/src/ui/library/StatusMark.css
  - app/src/ui/library/StatusMark.jsx
  - app/src/ui/library/TextLink.css
  - app/src/ui/library/TextLink.jsx
  - app/src/ui/library/TextLink.test.jsx
  - app/src/ui/tabindex-scan.test.js
  - app/tests/components-ring.test.js
findings:
  critical: 0
  warning: 4
  info: 5
  total: 9
  necessity: 0
status: issues_found
---

# Phase 13: Code Review Report

**Reviewed:** 2026-11-30
**Depth:** standard
**Files Reviewed:** 46
**Status:** issues_found

## Summary

Reviewed (scope: the listed files other than CLAUDE.md) the new library components (`ui/library/*`), the `/components` showcase (`ComponentsPage/Actions/Pieces/Sheet`), the router entry, the token additions, and the guard tests. Ran the jsdom/node suites for the library, `/components`, the tabindex scan and the token gate: 406 tests pass. I did not run `tests/components-ring.test.js` (needs a production build and Playwright WebKit).

Checked and found sound: every `var(--...)` read in the library and page stylesheets resolves to a declared token (the three `--cp-specimen-w-*` names are declared in `ComponentsPage.css` under the A6 exception); no `dangerouslySetInnerHTML`; no store, domain or old-control imports in the library; `tabIndex` literals sit after the prop spread on links and buttons; the specificity ladders in `Button.css`, `TextLink.css` and `BarStatusItem.css` hold (hover below pressed below busy, no ties on the shared properties); focus-return logic in `LiveEntries`, `LiveChoice` and `LiveStateBlock` handles the last-row and empty-list cases.

No security issue and no data-loss path found. The defects are in the library's stated contracts (busy, "unknown value throws") and in one test's environment dependency.

## Warnings

### WR-01: A busy `type="submit"` Button still submits its form, defeating the busy guard (T-13-25)

**File:** `app/src/ui/library/Button.jsx:31-42`
**Issue:** Busy is implemented by dropping the caller's `onClick` (`onClick={busy ? undefined : onClick}`). That only stops the JS handler. `type` is caller-controlled (`type = 'submit'` is accepted), and a busy submit button inside a `<form>` still triggers native form submission on click, Enter or Space, because the library has no `disabled` to lean on. The header comment says a busy button means "a second press, Enter or Space does not run the action again"; for a submit button that is false. Today no caller uses `type="submit"` (the showcase uses the default `button`), so this is latent, but the form controls and Save flows of later phases are the obvious users. `Button.test.jsx` only exercises `onClick`.
**Fix:** Make busy force a non-submitting button, and add a test with a real `<form onSubmit>`:
```jsx
<button
  ref={ref}
  {...rest}
  type={busy ? 'button' : type}
  ...
```
(`type` is destructured with a default, so keep it out of `rest`; the spread order above is only illustrative.) Alternatively, when busy, also `preventDefault` through an `onClick` that does nothing but `event.preventDefault()`.

### WR-02: A busy Word (`variant="word"`) has no busy look, so its dropped click is invisible

**File:** `app/src/ui/library/Button.css:116-119` (pressed rule), `app/src/ui/library/Button.jsx:23-27, 38-40`
**Issue:** `base.css` states "Busy is the pressed look held, with the caller's label". Filled and Outline have `[data-busy]` rules (`Button.css:52, 86`). The Word shares the `busy` prop and sets `data-busy`, `aria-busy` and drops `onClick`, but no selector in `Button.css` or `TextLink.css` matches `.sc-link--word[data-busy]` (`grep data-busy` finds only the two `.sc-btn` rules). A busy Word therefore looks identical to a resting one while ignoring clicks: the user presses it and nothing happens, with nothing to say why. The showcase draws no busy Word cell, which is why the gap is not visible on `/components`.
**Fix:** Either hold the pressed underline for the Word:
```css
.sc-link.sc-link.sc-link--word[data-busy] {
  text-decoration-thickness: var(--rule-hover);
}
```
(and add it to the shared `.sc-link` pressed rule's specificity ladder), or make `busy` on the Word a thrown caller bug like an unknown variant, and cover it in `Button.test.jsx`.

### WR-03: `npm test` now needs a production build and an installed Playwright WebKit; without it the whole run is red

**File:** `app/tests/components-ring.test.js:34-49`, `app/package.json:22`
**Issue:** `vitest.config.js` has no `include`/`exclude`, so `app/tests/components-ring.test.js` runs with every `npm --prefix app test`. Its `beforeAll` spawns `npx vite build` (up to 120 s) and then `webkit.launch()`. `playwright-core` ships no browsers; the test passes here only because `~/Library/Caches/ms-playwright/webkit-2359` happens to exist. On a machine, CI runner or fresh clone without that browser the `beforeAll` throws and all five tests fail, which turns "run the suite" into a red result unrelated to the code. It also makes the default suite slow (a full build per run) and the project's stated rule "the domain test suite runs under Vitest's `node` environment ... provable" is no longer about a fast hermetic run. The comment concedes the results are "device-unverified", so the cost is paid for a Playwright-WebKit proxy.
**Fix:** Keep the file out of the default run and give it its own entry, e.g. exclude `tests/components-ring.test.js` in `vitest.config.js` and add `"test:ring": "vitest run tests/components-ring.test.js"`; or skip with a clear message when the browser is missing:
```js
beforeAll(async () => {
  try { browser = await webkit.launch(); } catch { ctx.skip(); }
```
Also add `npx playwright-core install webkit` to the phase's documented setup.

### WR-04: An unknown Button `variant` silently renders a Filled button, unlike every other library component

**File:** `app/src/ui/library/Button.jsx:37`
**Issue:** `className={VARIANT_CLASS[variant] ?? VARIANT_CLASS.filled}`. `Heading`, `TextLink`, `StatusMark`, `BarStatusItem` and `StateBlock` all treat an unknown kind/variant/look/state/action as "a caller bug" and throw (and the tests pin it). `Button` does the opposite: `variant="outlined"` or `variant="primary"` quietly draws the strongest, filled blue button. In this app Filled is the one primary action and Cancel is Outline; a typo on a destructive "Cancel" turns it into a second primary action with no error. `Button.test.jsx` has no unknown-variant case, so the inconsistency is unguarded.
**Fix:**
```jsx
const className = VARIANT_CLASS[variant];
if (!className) throw new Error(`Button: unknown variant "${variant}"; use filled, outline or word`);
```
and add the matching test.

## Info

### IN-01: `StatePanel` drops a numeric `count` of 0

**File:** `app/src/ui/library/StatePanel.jsx:20`
**Issue:** `{count ? <p className="sc-count">{count}</p> : null}`. The header says the count is "in figures". A caller passing the number `0` ("0 of 340") gets no count line, because `0` is falsy. A string `'0'` works, so behaviour depends on the caller's type. `ResultLine` already does the explicit null/undefined/''/false check for the same reason.
**Fix:** `count !== undefined && count !== null && count !== '' && count !== false ? ... : null`, with a test for `count={0}`.

### IN-02: `InPlaceChoice` keys warnings by text and crashes on `warnings={null}`

**File:** `app/src/ui/library/InPlaceChoice.jsx:19, 31-32`
**Issue:** `key={warning.text}` collides when two warnings share the same words (React warns and may drop or duplicate lines). `warnings = []` defaults only for `undefined`; `warnings={null}` throws `Cannot read properties of null (reading 'map')`, which a caller computing `hasUnsent ? [..] : null` will hit.
**Fix:** Key by index plus mark (`key={`${warning.mark}-${index}`}`) and use `(warnings ?? []).map(...)`.

### IN-03: `/components` blocks are fixed 640 px wide and overflow a narrower viewport

**File:** `app/src/styles/tokens.css` (`--app-col-page: 640px`), `app/src/ui/library/EntryRow.css:5`, `StateBlock.css:9`, `InPlaceChoice.css:5`
**Issue:** `.sc-entries`, `.sc-state` and `.sc-choice` use `width: var(--app-col-page)` rather than `max-width` with `width: 100%`. Below about 640 px plus page padding they overflow horizontally. Phone work is deferred, so this is not a current defect, but the components are the library for v2.1 pages and the fixed width is baked in rather than a cap.
**Fix:** `width: 100%; max-width: var(--app-col-page);` if the boards allow it; otherwise record the 1366-only assumption in the component headers.

### IN-04: `TextLink` Current renders `{...rest}` on a non-interactive span

**File:** `app/src/ui/library/TextLink.jsx:46-51`
**Issue:** The contract is "current renders a span with aria-current="page" and no tab stop". Because `{...rest}` is spread on the span with no `tabIndex` override (unlike the anchor path), a caller passing `tabIndex={0}`, `onClick` or `href` gets a focusable or clickable "current" span, contradicting the contract. The test only checks the default.
**Fix:** Pin `tabIndex={undefined}`/omit it explicitly, or destructure and drop `tabIndex`, `onClick`, `href` for the Current branch.

### IN-05: Prototype keys defeat the "unknown value throws" checks

**File:** `app/src/ui/library/StatusMark.jsx:35`, `TextLink.jsx:32`, `Heading.jsx:23`
**Issue:** `kind in SHAPES` and `variant in VARIANT_CLASS` walk the prototype chain, so `kind="toString"`, `"constructor"` or `"hasOwnProperty"` pass the guard. `TextLink variant="constructor"` then builds the class string `sc-linkfunction Object() { [native code] }` with no error; `StatusMark kind="toString"` passes a function as a React child (a warning, not a throw). `Heading` uses `KINDS[kind]` truthiness, so `kind="constructor"` throws only incidentally (`Tag` is undefined) with a confusing React message. Not reachable from the current callers, which pass literals.
**Fix:** Use `Object.hasOwn(SHAPES, kind)` / `Object.hasOwn(VARIANT_CLASS, variant)` / `Object.hasOwn(KINDS, kind)`.

---

_Reviewed: 2026-11-30_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
