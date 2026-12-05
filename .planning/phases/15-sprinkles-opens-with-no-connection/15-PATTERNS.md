# Phase 15: Sprinkles opens with no connection - Pattern Map

**Mapped:** 2026-12-05
**Files analyzed:** 22 new/modified
**Analogs found:** 19 / 22 (3 have no in-repo analog: the worker, the register wrapper, the manifest config)

All analog paths below were checked as git-tracked under `app/` (library files confirmed with `git ls-files`). Acceptance target for every screen: `.planning/sketches/020-offline-shell/` and `.planning/sketches/018-control-library/round-3-amendment.html`. CSS values for the library amendments are given verbatim in `.planning/canvas-generators/p15.py` (`BARBTN_CSS`, `READ_CSS`, `HOME_RULE`, lines 48-62).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `app/sw/sw.js` | service worker | event-driven / request-response | none in repo (RESEARCH Pattern 1); rule mirrors `app/worker/index.js` `namesFile` | no analog |
| `app/sw/routes.js` | utility (pure) | transform | `app/worker/index.js` `namesFile` (lines 18-30) | exact (same rule) |
| `app/sw/routes.test.js` | test | transform | `app/worker/index.test.js` (route sweep) | exact |
| `app/vite.config.js` (modify) | config | n/a | itself (7 lines) | trivial |
| `app/vitest.config.js` (modify: alias) | config | n/a | itself | trivial |
| `app/tests/stubs/pwa-register-react.js` | test stub | n/a | none | no analog |
| `app/src/offline/registerSw.js` | service (wrapper) | event-driven | none (only importer of the virtual module) | no analog |
| `app/src/offline/persistence.js` | utility (framework-free) | request-response | `app/src/store/transfer.js` (pure, injectable) | role-match |
| `app/src/offline/safariTab.js` | utility (pure) | transform | `app/src/ui/useBelowDesktop.js` (media-query consts) | partial |
| `app/src/ui/useNewBuild.js` | hook | event-driven | `app/src/ui/useKeptDraft.js` | role-match |
| `app/src/ui/useKeptDraft.js` (modify: awaitable flush, `flushAllKeptDrafts`) | hook | CRUD/event-driven | itself, lines 45-54, 121 | exact |
| `app/src/ui/library/BarButton.jsx` + `BarButton.css` | component | request-response | `app/src/ui/library/Button.jsx` + `Button.css` | exact |
| `app/src/ui/library/ReadingLayout.css` (modify) | stylesheet | n/a | itself, lines 28-33 | exact |
| `app/src/ui/Shell.jsx` (modify: Update in `.shell__tools`) | component | event-driven | itself, lines 586-600 | exact |
| `app/src/styles/shell.css` (modify: hover/pressed on `.shell__place`) | stylesheet | n/a | itself; `library/Button.css` hover blocks | role-match |
| `app/src/ui/PrivacyPage.jsx` (modify: storage line, advice, hash arrival) | component | request-response | itself | exact |
| `app/src/ui/RecipeList.jsx` (modify: `.home__foot` advice line) | component | request-response | itself, lines 64-68 | exact |
| `app/src/styles/home.css` (modify: `.home__foot` flex) | stylesheet | n/a | `HOME_RULE` in p15.py | exact |
| `app/src/ui/ComponentsPage.jsx` / `ComponentsActions.jsx` (modify) | component | n/a | existing Button entries there | role-match |
| `app/src/ui/tabindex-scan.test.js` (modify: SHARED_CONTROL_FILES) | test | n/a | itself, lines 37-43 | exact |
| `app/worker/index.js` + `index.test.js` (modify: `cdn-cgi`/`api` file shapes, no-cache on `sw.js`) | worker | request-response | itself | exact |
| `app/scripts/deploy-checks.mjs` + test (modify) | utility | batch | itself, `outsideTargets` lines 144-159 | exact |
| `app/wrangler.spike.jsonc`, `app/scripts/deploy-spike.mjs` (+ test), `app/spike/probe.html` | config / script | batch | `app/wrangler.jsonc`, `app/scripts/deploy.mjs`, `deploy.test.mjs` | role-match |
| `app/src/main.jsx` (modify: persist call, register) | bootstrap | event-driven | itself | exact |

## Pattern Assignments

### `app/src/ui/library/BarButton.jsx` + `BarButton.css` (component, request-response)

**Analog:** `app/src/ui/library/Button.jsx` (whole file, 46 lines) and `Button.css`.

Copy the header-comment style, the imports (`./base.css`, own css), and this body (Button.jsx lines 27-46):
```jsx
// eslint-disable-next-line no-unused-vars
export function Button({ ref, type = 'button', variant = 'filled', busy = false, onClick, className, style, disabled, ...rest }) {
  return (
    <button ref={ref} type={type} {...rest}
      className={VARIANT_CLASS[variant] ?? VARIANT_CLASS.filled}
      onClick={busy ? undefined : onClick}
      aria-busy={busy ? 'true' : undefined}
      data-busy={busy ? '' : undefined}
      tabIndex={0} />
  );
}
```
BarButton: class `sc-ring sc-barbtn`, an `svg.sc-barbtn__icon` (aria-hidden) before `children`, same `busy` rule (drop `onClick`, `aria-busy`), literal `tabIndex={0}` after the spread, `className`/`style`/`disabled` taken out. Note the CSS selects `[aria-busy="true"]` for pressed, so no `data-busy` needed.

**CSS:** take `BARBTN_CSS` from p15.py lines 48-55 verbatim. The doubled `.sc-barbtn.sc-barbtn` rule is the same hold-the-box trick as `Button.css` lines 38-41 (against `app.css` `button:hover`). Hover only inside `@media (hover: hover)` (as Button.css lines 44-51). `library-source.test.js` enforces: every selector names `sc-`, no `!important`, no literal length/colour, tokens only.

**Test:** copy `Button.test.jsx` structure (busy drops onClick, tabIndex 0, className ignored).

---

### `app/src/ui/library/ReadingLayout.css` (modify)

**Analog:** itself, lines 28-33 (`.sc-read .sc-body + .sc-body ...{margin-top: var(--gap-s)}`). Append `READ_CSS` (p15.py 57-60): `.sc-read .sc-body + .sc-advice, .sc-steps + .sc-advice, .sc-advice + .sc-advice {margin-top: var(--gap-m)}` and `.sc-advice + .sc-body, .sc-advice + .sc-steps {margin-top: var(--gap-s)}`. The existing header comment cites README decisions 38 and 40; add 42.

---

### `app/src/ui/useKeptDraft.js` (modify)

**Analog:** itself. Current non-awaitable flush (lines 45-54):
```js
function flushPendingDraft() {
  if (endedRef.current) return;
  if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
  draftTimerRef.current = null;
  const record = pendingDraftRef.current;
  if (!record) return;
  pendingDraftRef.current = null;
  draftStoredRef.current = true;
  Promise.resolve().then(() => repository.saveDraft(record)).catch(() => {});
}
```
Change: return the `saveDraft` promise (resolved when nothing pending or `endedRef` set); keep the `.catch(() => {})` for existing callers by returning a promise that rejects only to `flushAllKeptDrafts`. Writer returns an object at line 121 (`return { draftStoredRef, ..., flushPendingDraft, ... }`); register each mounted writer's `flushPendingDraft` in a module-level `Set` (add in an effect, delete on cleanup) and export `flushAllKeptDrafts()` using `Promise.allSettled`, returning `true` only if all fulfilled. Existing page-away flush (`pagehide`/`visibilitychange`/unmount, lines ~421-432) must keep working. Tests extend the `RecipePage.drafts.test.jsx` remount style.

---

### `app/src/ui/useNewBuild.js` (hook, event-driven)

**Analog:** `useKeptDraft.js` for hook structure (refs for latest values, effects with cleanup). No existing worker-lifecycle hook. Use RESEARCH Pattern 3 shape:
```js
const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
  onRegisteredSW(_url, registration) { registrationRef.current = registration; },
  onNeedReload() { controlledRef.current = true; if (pressedRef.current) finish(); },
});
async function press() {
  pressedRef.current = true; setBusy(true);
  const ok = await flushAllKeptDrafts();
  if (!ok) { pressedRef.current = false; setBusy(false); return; }
  if (controlledRef.current) return finish();
  await updateServiceWorker();
}
async function finish() { await flushAllKeptDrafts(); window.location.reload(); }
```
Import the register hook only through `../offline/registerSw.js`. Add `registration.update().catch(() => {})` on `visibilitychange` to visible and on `online`; no timer. File must be `.js` (the tabindex scan does not read it; a new `.jsx` outside the library may not hold raw controls).

---

### `app/src/ui/Shell.jsx` (modify)

**Analog:** itself, `.shell__tools` block (lines 586-600) and `below724 = useBelow724()` (line 279). Render first in the tools:
```jsx
<div className="shell__tools">
  {offerWaiting && !below724 && (
    <BarButton busy={busy} onClick={press}><UpdateIcon />Update</BarButton>
  )}
  <NavLink to="/search" className="shell__place" tabIndex={0}> ...
```
Trap (RESEARCH Q8): the BarButton has no `shell__place` class, so `shell.css:1285` (`.shell__tools > .shell__place {display:none}` below 724) does not hide it; the `!below724` guard is required, and so is skipping the "Update ready." announcement below 724. Existing icons (`SearchIcon`, `ImportIcon`, `ExportIcon`) show the inline-SVG convention for the new icon. Words from `update-offer.html`, verbatim.

---

### `app/src/ui/PrivacyPage.jsx` (modify)

**Analog:** itself. Imports and pattern (lines 6-12):
```jsx
import { useEffect, useRef } from 'react';
import { ReadingLayout } from './library/ReadingLayout.jsx';
import { Heading } from './library/Heading.jsx';
import { Body } from './library/Body.jsx';
import { TextLink } from './library/TextLink.jsx';
import { Steps, Step } from './library/Steps.jsx';
```
Add: `id="what-stays"` on `<Heading kind="section">What stays on this device</Heading>` (Heading spreads `...rest`); in the mount effect, if `location.hash === '#what-stays'` focus that heading instead of `titleRef` (decision 43; `scroll-padding-top` in `shell.css:70` handles the sticky bar). Storage line: a titled block (`sc-advice`, the Result line's Advice) after the "What stays" Body; leave it out of markup until `persisted()` answers. Words from `policy-storage-and-advice.html`; the four states are in `020-offline-shell/README.md`.

---

### `app/src/ui/RecipeList.jsx` + `home.css` (modify)

**Analog:** itself, lines 64-68:
```jsx
<p className="home__foot">
  <TextLink to="/privacy">Privacy and network policy</TextLink>
</p>
```
Add the advice as a second `TextLink` linking `/privacy#what-stays`, shown only when `isIosSafariTab` (not standalone, not Mac, not in a pen, not Sheet). `home.css`: add `HOME_RULE` (`display:flex; flex-wrap:wrap; column-gap:var(--gap-m); row-gap:var(--gap-l)`), margin unchanged. Home keeps its own CSS (COMP-04). Words from `home-advice-line.html`.

---

### `app/src/offline/persistence.js` (utility)

**Analog:** `app/src/store/transfer.js` for injectable-dependency style; code is given in RESEARCH Q6 (`askToKeepStorage(storage = globalThis.navigator?.storage)` returning `'granted' | 'not-granted' | 'no-answer'`; reads `persisted()` again after `persist()`; never throws). Call from `main.jsx` without `await`. Test with fake storage objects under node.

### `app/src/offline/safariTab.js` (utility)

**Analog:** `app/src/ui/useBelowDesktop.js` (exports constants such as `BELOW_724_QUERY = '(max-width: 723.98px)'`, line 39). Pure function over passed-in values (`userAgent`, `platform`, `maxTouchPoints`, `standalone`, `displayModeStandalone`); logic in RESEARCH Q6. Advice below 724 reads `useBelow724()` for the iPhone wording (D-16).

---

### `app/sw/routes.js` and `app/sw/routes.test.js`

**Analog:** `app/worker/index.js` lines 18-30:
```js
const STATIC_FOLDERS = ['assets', 'fonts'];
function namesFile(pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return true; }
  const parts = decoded.split('/').filter(Boolean);
  if (parts.length === 0) return false;
  if (STATIC_FOLDERS.includes(parts[0])) return true;
  if (parts[0].startsWith('.')) return true;
  return parts.length === 1 && /\.[A-Za-z0-9]+$/.test(parts[0]);
}
```
`isAppRoute = !namesFile(...)` plus `api` and `cdn-cgi` as non-routes. The Worker must stay a single file (deploy stages only `wrangler.jsonc` and `worker/index.js`), so parity is a test, not shared code. Test: copy `worker/index.test.js`'s sweep (every route in `router.jsx` with params set to a dotted id, and the `public/` folder sweep). `precacheGuard` code is in RESEARCH Pattern 1; read origin from `globalThis.location?.origin` so node tests can call it.

### `app/worker/index.js` + `index.test.js` (modify)

Add `parts[0] === 'api' || parts[0] === 'cdn-cgi'` to `namesFile`; make `sw.js`/`manifest.webmanifest`/HTML `no-cache` explicit by extending `withNoTransform` (lines 32-37). Test uses the fake `ASSETS` with a `cache` field (index.test.js lines 8-24). `hosting-repo.test.js` pins `wrangler.jsonc` keys (lines 25-34): do not edit that file.

### `app/scripts/deploy-checks.mjs` (modify)

`outsideTargets` (lines 144-159) builds `['/', '/notebook/x', '/privacy', assetPath]` as `kind: 'main'`; add `/sw.js` and `/manifest.webmanifest` there, and extend `scanDist` with a `sw.js`-lists-the-entry-script check. `deploy-checks.test.mjs:271-300` pins the target list and changes with it.

### Spike files

**Analogs:** `app/wrangler.jsonc` (copy keys, change `name: "sprinkles-spike"` and pattern `try.sprinkl.es`), `app/scripts/deploy.mjs` plus `deploy.test.mjs` (pure helpers with fakes; reuse `classifyOutside`). Keep as a sibling script, not a flag on `deploy.mjs`, and add a config-pin test like `hosting-repo.test.js` `configProblems`.

### Tests to extend (names only)

- `app/src/ui/tabindex-scan.test.js` line 37: add `'ui/library/BarButton.jsx'` to `SHARED_CONTROL_FILES`.
- `vitest.config.js`: alias `virtual:pwa-register/react` to `tests/stubs/pwa-register-react.js` (every Shell test would otherwise fail on the import).

## Shared Patterns

**Tab order (D-19).** Every control from a library piece carries literal `tabIndex={0}` after the prop spread (`Button.jsx` line 43, `BarStatusItem.jsx`). Apply to BarButton and every new link (`TextLink` carries it). Enforced by `tabindex-scan.test.js`.

**Library rules (COMP-01/03).** `className`, `style`, `disabled` are destructured away and never applied; no disabled state, busy drops `onClick`. New `.jsx` outside `ui/library/` and not on `FROZEN_EXISTING_JSX` may hold no raw control, heading or react-router `Link`; put logic in `.js` hooks and keep `UpdateOffer`-style markup inside `Shell.jsx` (frozen).

**Tokens only.** Every value reads a custom property from `tokens.css`; the manifest's `theme_color`/`background_color` are the one literal exception (`#ffffff` = `--app-background`, tokens.css:332) and need an equality test.

**Store seam.** No module outside `store/` imports `idb`; the worker never touches IndexedDB. Flush goes through `repository.saveDraft`.

**No network API under `app/src`.** `hosting-repo.test.js:114` scans `app/src` for `fetch(`; the worker lives in `app/sw/` to stay outside it. Keep `app/src/offline/*` free of `fetch(`.

**Words as text.** No `dangerouslySetInnerHTML`; words come verbatim from the 020 boards (D-14), advice marked provisional until decision 12.

**Below 724.** Read `useBelow724()` (`Shell.jsx:279`); Update absent from markup and the announcement skipped when true (D-16).

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `app/sw/sw.js` | service worker | event-driven | No worker exists; use RESEARCH Pattern 1 (Workbox precache, `registerRoute` with the `isAppRoute` matcher, `SKIP_WAITING` message, no `skipWaiting`/`clientsClaim` at install) |
| `app/src/offline/registerSw.js`, `tests/stubs/pwa-register-react.js` | wrapper / stub | event-driven | First use of `virtual:pwa-register/react`; RESEARCH Q1 and Q9 |
| `app/vite.config.js` `VitePWA({...})` | config | n/a | RESEARCH Pattern 2 gives the exact options (`srcDir: 'sw'` required, `injectRegister: false`, `useCredentials: true`, `globPatterns` with `woff2`); icons are Open Question 1 |

## Metadata

**Analog search scope:** `app/src/ui/`, `app/src/ui/library/`, `app/worker/`, `app/scripts/`, `app/tests/`, `app/wrangler.jsonc`, `.planning/canvas-generators/p15.py`
**Files read:** about 14 (large ones read by range)
**Not read in detail (planner should open):** `Shell.jsx` icon components, `shell.css` `.shell__place` rules, `ComponentsPage.jsx`, `RecipePage.drafts.test.jsx`, the three 020 sketch HTML files and `020-offline-shell/README.md` (exact words and the four storage states)
**Pattern extraction date:** 2026-12-05
