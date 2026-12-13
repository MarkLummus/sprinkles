# Phase 16: The central store and each device's first copy - Pattern Map

**Mapped:** 2026-12-12
**Files analyzed:** 27 new or modified
**Analogs found:** 22 / 27 (5 have no in-repo analog: Worker-side D1, jose verifier, seed builder, dev entry, central client; RESEARCH.md code is the reference for those)

All analog paths below were checked with `git ls-files` and are tracked. Line numbers are as read on 2026-12-12 (all under `/Users/mark/Documents/projects/sprinkles/app/`). Paths are relative to `app/` from here on.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `worker/index.js` (modify: `/api` branch first) | route / Worker entry | request-response | itself | exact |
| `worker/index.test.js` (modify: `/api/x` case) | test | request-response | itself | exact |
| `worker/auth.js` (new, `verifyAccess`) | utility | request-response | none in repo; RESEARCH "The verifier" | no analog |
| `worker/api.js` (new, `handleApi`) | controller | request-response, CRUD read | `worker/index.js` (shape only) | partial |
| `worker/seed.js`, `worker/seed.generated.js` (new) | service / generated data | batch | `src/store/seed.js` (source of data) | partial |
| `worker/dataVersion.js`, `src/domain/dataVersion.js` (new) | utility (constant) | n/a | `sw/routes.js` + parity test | role-match |
| `worker/migrations/0001_central_store.sql` (new) | migration | n/a | none; RESEARCH Pattern 2 | no analog |
| `worker/test-setup.js`, `worker/*.workers.test.js` (new) | test | request-response | `worker/index.test.js` | role-match |
| `vitest.config.js` (modify: `projects`) | config | n/a | itself | exact |
| `wrangler.jsonc` (modify: d1, vars) | config | n/a | itself + `tests/hosting-repo.test.js` pin | exact |
| `worker-dev/index.js`, `worker-dev/wrangler.jsonc` (new, never staged) | Worker entry (dev) | request-response | `worker/index.js` | role-match |
| `scripts/build-worker-seed.mjs` (new) | script | batch / transform | `scripts/convert-ingredient-seed.mjs` | role-match |
| `scripts/deploy.mjs` (modify: stage list, MIGRATE) | script | batch | itself | exact |
| `scripts/deploy-checks.mjs` (modify: `/api` outside targets) | utility | request-response | itself (`outsideTargets`) | exact |
| `src/store/db.js` (modify: 10 to 11) | store | CRUD | itself (`upgradeStores`) | exact |
| `src/store/repository.js` (modify: additive sync surface, `applyFirstCopy`) | store seam | CRUD, one transaction | `createRecipeWithVersion` / `importAll` | exact |
| `src/central/client.js` (new, only `fetch` in `src`) | service | request-response | none | no analog |
| `src/central/firstCopy.js` (new, no React) | service | request-response, batch | `src/offline/newBuild.js` (injectable, no React) | partial |
| `src/domain/waiting.js` (new, optional Q7) | utility | transform | `src/domain/firstVersion.js` `sameRecord` | role-match |
| `src/main.jsx` (modify: boot hook) | bootstrap | event-driven | itself | exact |
| `src/ui/FirstCopy*.jsx` (new panel) | component | request-response | `src/ui/PrivacyPage.jsx` focus + library `StatePanel` | role-match |
| `src/ui/DevicePage.jsx` (new, route `/device`) | component | request-response | `src/ui/PrivacyPage.jsx` | exact |
| `src/ui/Shell.jsx` (modify: status item first in tools) | component | event-driven | itself (Update `BarButton`) | exact |
| `src/ui/library/ReadingLayout.jsx` + `.css` (modify: undated, decision 44) | component | n/a | itself | exact |
| `tests/db-upgrade-11.test.js` (new) | test | CRUD | `tests/db-upgrade-10.test.js` | exact |
| `tests/db-upgrade-10.test.js`, `src/store/db.test.js` (modify) | test | CRUD | themselves | exact |
| `tests/hosting-repo.test.js` (modify: `EXPECTED_CONFIG`, `networkCalls`) | test | n/a | itself | exact |
| `product-requirements/03-decision-register.md` (D16 entry) | doc | n/a | D14 revised-decision format in same file | exact |

## Pattern Assignments

### `worker/index.js` (route, request-response) - add `/api` branch

**Analog:** itself, lines 22-68. The `/api` branch goes before `env.ASSETS.fetch` (line 58). `NEVER_APP_FOLDERS` already holds `api` (line 28) and must stay as is (parity with `sw/routes.js:10`).

**Existing entry to extend** (lines 55-67):
```js
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    let response = await env.ASSETS.fetch(request);
    if (response.status === 404) {
      const wantsPage =
        (request.method === 'GET' || request.method === 'HEAD') &&
        (request.headers.get('accept') ?? '').includes('text/html') &&
        !namesFile(pathname);
      if (wantsPage) response = await env.ASSETS.fetch(new Request(new URL('/', request.url), request));
    }
    return withCacheRules(pathname, response);
  },
};
```
Add before line 58: `if (pathname === '/api' || pathname.startsWith('/api/')) return handleApi(request, env, { keys })` with `keys` a lazily created per-isolate `createRemoteJWKSet`. The file header (line 20-21) says "reads no body and no cookie, logs nothing"; keep that, update the "Phase 16 adds its /api branch here" note. Imports are new: the Worker was "one file with no import" (`sw/routes.js:5`); the deploy stage list must change (see deploy section).

### `worker/index.test.js` (test, request-response)

**Analog:** itself. Fake `ASSETS` binding and `call` helper, lines 17-39:
```js
const env = { ASSETS: { async fetch(request) { /* FILES table */ } } };
const call = (path, headers = {}, method = 'GET') =>
  worker.fetch(new Request(`https://x.test${path}`, { method, headers }), env);
```
Change the case "`/api/x` page request answers 404, never the app page" to "answers a refusal (403 with no token), never the app page". Add `env.DB` / `env.ACCESS_*` stubs only if node-project API tests share this file; prefer a new `worker/api.test.js` (node) and `*.workers.test.js` (workerd).

### `worker/auth.js`, `worker/api.js`, `worker/seed.js`, `worker/migrations/0001_central_store.sql` (no in-repo analog)

Use RESEARCH.md as the reference, verbatim: "Code Examples: The verifier" (`verifyAccess`, nine refusal cases), Pattern 1 (request pipeline order: method 405, token 403, data-version header 400/426, maker, seed, page, `no-store`), Pattern 2 (schema, names `maker_id`, `tbl`, `seq`, `rev`), Pattern 3 (`seedStatements` guarded batch). Structural conventions to copy from `worker/index.js`: plain ES module, `export default { async fetch }`, pure helper functions at module level, comment header stating what the file reads and that it logs nothing.

### `worker/dataVersion.js` and `src/domain/dataVersion.js` (utility, constant) + parity test

**Analog:** `sw/routes.js` (list duplicated from `worker/index.js`, held equal by a parity sweep). `sw/routes.js` lines 1-10:
```js
// This mirrors namesFile in app/worker/index.js ... The Worker is one file with no import, so the two copies
// are held equal by the parity sweep in routes.test.js. ...
// Plain ES module with nothing at module scope that touches the worker global, so a test imports it.
const NOT_APP_FIRST_PARTS = ['assets', 'fonts', 'api', 'cdn-cgi'];
```
Copy the shape: two leaf modules each `export const DATA_VERSION = 1;`, one parity test reading both. Domain file must import nothing (`src/domain/` rule). Test file: copy `sw/routes.test.js` structure (tracked).

### `worker/test-setup.js`, `worker/*.workers.test.js`, `vitest.config.js`

**Analog for config:** `vitest.config.js` (whole file, 10 lines):
```js
import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { environment: 'node' } });
```
Convert to `projects` per RESEARCH Spike 1 (node project `name: 'app'` with `exclude: [...configDefaults.exclude, 'worker/**/*.workers.test.js']`, workerd project via `cloudflareTest`). Keep the header comment's rule: default environment stays `node`; components opt into jsdom per file by docblock. This is a structural choice (CLAUDE.md "Working agreement"): name it as its own reviewable plan step. Gate behind the package legitimacy checkpoint (`jose@6.2.18`, `@cloudflare/vitest-plugin@1.10.0`, pinned exact).

**Analog for test shape:** `worker/index.test.js` (`call` helper over a fake env; for workerd use `exports.default.fetch()` and the real `env.DB`).

### `wrangler.jsonc` and `tests/hosting-repo.test.js` (config + pin)

**Analog:** `tests/hosting-repo.test.js` lines 25-46 pins every key:
```js
const EXPECTED_CONFIG = {
  $schema: './node_modules/wrangler/config-schema.json',
  name: 'sprinkles',
  main: './worker/index.js',
  compatibility_date: '2026-11-30',
  workers_dev: false,
  preview_urls: false,
  routes: [{ pattern: 'sprinkl.es', custom_domain: true }],
  assets: { directory: './dist', binding: 'ASSETS', run_worker_first: true },
};
function configProblems(config) { /* unexpected key / missing key / value mismatch */ }
```
Add exactly `d1_databases` and `vars` (two named keys) to `EXPECTED_CONFIG`; keep the "check bites" test pattern (`configProblems reports an extra vars key`) and add one for a token-looking `vars` value. Do not loosen to "any key".

**Network gate rewrite** (lines 48-51):
```js
function networkCalls(source) {
  return [...stripComments(source).matchAll(/\bfetch\s*\(|\bXMLHttpRequest\b|\bsendBeacon\b|\bWebSocket\b|\bEventSource\b/g)].map((m) => m[0]);
}
```
Keep `XMLHttpRequest|sendBeacon|WebSocket|EventSource` banned everywhere; allow `fetch(` only in `src/central/client.js`, and in that file require every URL literal to start `/api/`. Reuse `stripComments`, `sourceFiles`, `CODE` (lines 19-21, 70-86). Add planted-breach "check bites" tests.

### `worker-dev/index.js` and `worker-dev/wrangler.jsonc` (never staged)

**Analog:** `worker/index.js` for entry shape and `wrangler.jsonc` for config shape. Logic per RESEARCH Spike 4 (generates RS256 pair, `createLocalJWKSet`, mints token from `X-Dev-Identity`, calls the production `handleApi` with the local key resolver). Must live outside `worker/` so the stage list cannot include it; add a deploy test asserting it is absent from the staged set.

### `scripts/deploy.mjs` (script) - stage list and MIGRATE step

**Analog:** itself. Current stage (lines 213-226):
```js
const staged = [
  { file: 'wrangler.jsonc', spec: `${commit}:app/wrangler.jsonc` },
  { file: 'worker/index.js', spec: `${commit}:app/worker/index.js` },
];
for (const { file, spec } of staged) {
  const shown = git('show', spec);
  if (shown.status !== 0) { log(`STAGE FAIL app/${file} is not in commit ${commit.slice(0, 8)}`); return 1; }
  d.stage.write(stageDir, file, shown.stdout);
}
log('STAGE PASS');
```
Replace the literal list with `git ls-tree -r --name-only <commit> app/worker` filtered to drop `*.test.js`, `*.workers.test.js`, `test-setup.js`, keep `worker/migrations/*.sql`. Add a `MIGRATE` step through `d.exec` between RECHECK and `wrangler deploy` (`wrangler d1 migrations apply DB --remote`), failing with exit 1 before upload. Keep `log('STAGE FAIL ...')` / `GATE PASS` line vocabulary. Tests: `scripts/deploy.test.mjs` (tracked) uses a fake `d`; extend it for the staged set.

### `scripts/deploy-checks.mjs` (utility) - `/api` outside targets

**Analog:** itself, `outsideTargets` lines 144-160:
```js
const targets = ['/', '/notebook/x', '/privacy', '/sw.js', '/manifest.webmanifest', ...(assetPath ? [assetPath] : [])].map((p) => ({
  url: `https://${mainHost}${p}`,
  kind: 'main',
}));
```
Add `/api/state` and `/api/copy?after=0&limit=1` to the path list (same `kind: 'main'`, expecting the 302 to the team host). Name the resulting line for Access, not the Worker (RESEARCH Pitfall 11). Extend `scripts/deploy-checks.test.mjs`.

### `src/store/db.js` (store, CRUD) - 10 to 11

**Analog:** itself. Guarded creates only, no drop; do not touch the reset block at line 36 (`if (oldVersion > 0 && oldVersion < 10)`). Style to copy (lines 73-77):
```js
for (const name of ['machines', 'styles', 'scales', 'problems']) {
  if (!db.objectStoreNames.contains(name)) {
    db.createObjectStore(name, { keyPath: 'id' });
  }
}
```
New (after the loop, before the closing brace): `if (!db.objectStoreNames.contains('syncMeta')) db.createObjectStore('syncMeta', { keyPath: 'key' });` and the same for `syncState`. Change line 8 to `export const DB_VERSION = 11;` and extend the comment at lines 4-7 (keep it saying nothing branches on the per-record schema versions). `upgradeStores` must stay free of `async`/`await` (comment lines 10-19).

### `src/store/repository.js` (store seam, one transaction) - `applyFirstCopy`, `getSyncState`

**Analog:** `createRecipeWithVersion` (lines 173-198) and the `putVersionChecked` helper (lines 19-45): the queue-then-abort-by-hand transaction. Copy this skeleton:
```js
const db = await dbPromise;
const tx = db.transaction(['recipes', 'versions', 'drafts'], 'readwrite');
const done = tx.done;
const queued = [];
try {
  /* reads, checks */
  queued.push(tx.objectStore('recipes').put(recipe));
  await Promise.all([...queued, done]);
} catch (error) {
  try { tx.abort(); } catch { /* The transaction already finished or aborted itself. */ }
  for (const request of [...queued, done]) request.catch(() => {});
  throw error;
}
```
For a business refusal that resolves rather than throws (the "already joined, `applied: false`" case) copy `saveFirstVersionOver` lines 235-239: `done.catch(() => {}); tx.abort(); return { saved: false, reason };`. Method is additive only (CONTEXT: "added to, never changed"); `store.clear()` lives here, not in `db.js`, so the `db.test.js` static ratchet is unaffected. Stores in the transaction: `recipes, versions, batches, drafts, syncMeta, syncState`. The pure "which drafts survive" rule goes in `src/domain/draft.js` next to `draftMatchesVersion` (line 316), with one test per draft kind (RESEARCH Open Question 1: create drafts).

Constants to reuse: `FILE_STORES` (line 62, eight stores, unchanged so `STORE_SCHEMA_VERSION` 9 stays), `familyOrNull` (lines 49-55) for draft kinds.

### `src/central/firstCopy.js` and `src/central/client.js` (service, request-response)

**Analog for first-copy orchestration:** `src/offline/newBuild.js` (tracked, framework-free module with injectable inputs, consumed by `useNewBuild.js`). Copy its split: a React-free module with injectable `fetch`, `now`, `serviceWorkerReady`, plus a thin hook in `ui/`. `useNewBuild.js` lines 12-34 show the hook shape (busy/refused flags, `take`, resolves with result).

**Validation:** reuse `validateStoreFile` (`src/store/transfer.js:686`) over `{ app: 'sprinkles', schemaVersion: STORE_SCHEMA_VERSION, recipes, versions, batches, library, machines, styles, scales, problems }`. `client.js` has no analog: write per RESEARCH Pattern 4 step 1 (`redirect: 'manual'`, `credentials: 'same-origin'`, `cache: 'no-store'`, `opaqueredirect` and `TypeError` classification; non-JSON 200 is failure).

### `src/main.jsx` (bootstrap, event-driven) - first-copy hook

**Analog:** itself, lines 45-69. The gate goes after `lists = await readSeedTables(repository)` and before `root.render(<StrictMode>...)`; render a first-copy panel in place of `<App />` while not joined. Error style to copy (lines 49-52):
```js
} catch (err) {
  root.render(<p className="app-boot">Couldn’t open your recipes. Try reloading.</p>);
  throw err;
}
```
Boot lines use `<p className="app-boot">`. Do not put the gate in `App`/`Shell` (component tests unaffected, RESEARCH Pitfall 4). Existing hooks to preserve: `repository.onBlocked` (line 37), `repository.beforeStepAside(flushAllKeptDrafts)` (line 43), `startNewBuildWatch(registerSW)` (line 29).

### `src/ui/DevicePage.jsx` (component, route `/device`)

**Analog:** `src/ui/PrivacyPage.jsx` (library Reading layout page, Phase 13+). Imports (lines 18-28) and focus-the-title pattern:
```jsx
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router';
import { ReadingLayout } from './library/ReadingLayout.jsx';
import { Heading } from './library/Heading.jsx';
import { Body } from './library/Body.jsx';
import { TextLink } from './library/TextLink.jsx';
...
const titleRef = useRef(null);            // line 71
...
titleRef.current?.focus();                // line 83, inside an effect
<ReadingLayout ... titleRef={titleRef}>   // lines 100-107
```
Use `StateBlock` (`mark="attention"`, lead, detail, one action) per R4_Behind; no `date` prop once decision 44 lands. Every control and heading from `src/ui/library/` only; `src/ui/tabindex-scan.test.js` fails a raw control or react-router `Link`.

### `src/ui/library/ReadingLayout.jsx` + `ReadingLayout.css` (decision 44, `.sc-read--undated`)

**Analog:** itself. Current markup always renders the date line (lines 14-23):
```jsx
export function ReadingLayout({ back, title, titleRef, date, children, className, style }) {
  return (
    <div className="sc-read">
      {back}
      <Heading kind="page" ref={titleRef}>{title}</Heading>
      <p className="sc-date">{date}</p>
      {children}
    </div>
  );
}
```
Change to `className={date ? 'sc-read' : 'sc-read sc-read--undated'}` and `{date ? <p className="sc-date">{date}</p> : null}`. Keep `className`/`style` taken out (D-07). CSS: the element after the title stands `var(--gap-m)` below; no new token. Keep `reading-layout-rules.test.js` and `library-source.test.js` green and show the state on `/components`.

### `src/ui/Shell.jsx` (component) - status item first in tools

**Analog:** itself, the Update button (lines 620-632), already "first in the bar's tools, left of Search". Place `BarStatusItem` before it in `.shell__tools`:
```jsx
<div className="shell__tools">
  {showUpdate && (
    <BarButton icon="update" busy={busy} onClick={pressUpdate}>
      {busy ? 'Updating' : 'Update'}
    </BarButton>
  )}
  <NavLink to="/search" className="shell__place" tabIndex={0}>
```
`BarStatusItem` (`src/ui/library/BarStatusItem.jsx` lines 22-39) takes `to`, `state` (only `attention` this phase), `current`, children as the caller's words ("Update needed", "Update needed · 1 waiting"); it already carries literal `tabIndex={0}`. Gate `showUpdate`-style condition is at line 293: `const showUpdate = !below724 && offered;`. Mind RESEARCH Open Question 4 (724-1099 bar, Tools list not approved). Test: copy `src/ui/Shell.update.test.jsx` for tab order and announcer ("Update needed." said once).

### `tests/db-upgrade-11.test.js` (test, CRUD)

**Analog:** `tests/db-upgrade-10.test.js`. Imports and fixture style (lines 13-17, 37-39, 63-70):
```js
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, it, beforeEach, expect } from 'vitest';
import { DB_NAME, DB_VERSION, upgradeStores } from '../src/store/db.js';
beforeEach(() => { globalThis.indexedDB = new IDBFactory(); });
async function storeVersion9Profile() {
  const oldDb = await new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 9);
    request.onupgradeneeded = () => { const db = request.result; db.createObjectStore('versions', { keyPath: 'id' }); /* ... */ };
```
Raw IndexedDB builds the version-10 fixture (nine stores per `VERSION_10_STORES` in `src/store/db.test.js`), imports no `idb`. Assert `db.version === 11`, every record deep-equal incl. a pen draft and a create draft, `by-version` index present, `syncMeta`/`syncState` present and empty, interrupted upgrade (abort the versionchange tx) stays at 10, `exportStore` unchanged. Also edit `tests/db-upgrade-10.test.js:118` (`expect(DB_VERSION).toBe(10)`) and `src/store/db.test.js` `ALL_STORES` (line 36) on purpose.

### `src/domain/waiting.js` (optional, Q7)

**Analog:** `sameRecord` in `src/domain/firstVersion.js` (imported by `repository.js` line 3). Pure, framework-free, no store import. Do not use `fingerprint()` (per RESEARCH).

### `product-requirements/03-decision-register.md` (D16 entry)

**Analog:** D14 in the same file (revised-decision format: `**Status:** Accepted as revised`, `**Supersedes:**`). Fields per the current D16 section (line 429): Status, Date, Owner, Scope, Decision, Rationale, Open questions, Revisit trigger, Affected artifacts. Wording from CONTEXT Specific Ideas. First task; gates every record-writing task (D-06). Edit also: table row line 22, prose lines 30, 104, 417; then PROJECT.md lines 86/131/143/146 and `.claude/CLAUDE.md` line 17 after approval, by hand.

## Shared Patterns

### One-transaction write with abort-by-hand
**Source:** `src/store/repository.js` lines 19-45, 173-198
**Apply to:** `applyFirstCopy` and any new multi-store write. Queue requests, `await Promise.all([...queued, done])`, in the catch `tx.abort()` in a try, then `request.catch(() => {})` for every queued request and `done`, rethrow.

### Library-only UI
**Source:** `src/ui/library/` (`StatePanel`, `StateBlock`, `BarStatusItem`, `BarButton`, `Heading`, `Body`, `TextLink`, `ReadingLayout`); enforced by `src/ui/tabindex-scan.test.js`
**Apply to:** the first-copy panel, `DevicePage`, Shell status item. No caller `className` or `style`; every link `tabIndex={0}`; every visual value via `src/styles/tokens.css` (no literals).

### Fixed ids in the seed
**Source:** `src/store/seed.js`, `src/data/seed-recipes.js`, `src/data/batch-2026-08-02.js` (`BATCH_ID` constant)
**Apply to:** `scripts/build-worker-seed.mjs` and the seed ledger test. Never `freshId()`; a shipped id is never reused (D-02).

### Parity-held duplicate constants
**Source:** `sw/routes.js` and `sw/routes.test.js` against `worker/index.js`
**Apply to:** `DATA_VERSION` in `src/domain/` and `worker/`, and any other constant the Worker shares with the app (the Worker must not import app code).

### Static scan tests ("check bites")
**Source:** `tests/hosting-repo.test.js` (`stripComments`, `sourceFiles`, planted-breach tests)
**Apply to:** no `DELETE FROM|DROP|TRUNCATE|REPLACE INTO|INSERT OR REPLACE` under `worker/` non-test files (STORE-03); `fetch` only in `src/central/client.js`; no `jose` import in `src/`; `maker_id` present in every Worker SQL string.

### Framework-free domain, seam-only store
**Source:** `.claude/CLAUDE.md` Conventions. No `idb` import outside `src/store/db.js`; no `dangerouslySetInnerHTML`; English commit messages.

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `worker/auth.js` | utility | request-response | No JWT or key code anywhere; use RESEARCH "The verifier" |
| `worker/api.js` | controller | request-response | The Worker today only fronts assets; use RESEARCH Pattern 1 |
| `worker/seed.js`, `worker/seed.generated.js` | service | batch | No server-side data code; use RESEARCH Pattern 3 |
| `worker/migrations/0001_central_store.sql` | migration | n/a | No SQL in repo; use RESEARCH Pattern 2 |
| `src/central/client.js` | service | request-response | The app has never made a request (POLICY-02); use RESEARCH Pattern 4 step 1 and Pattern 9 |

## Metadata

**Analog search scope:** `app/worker`, `app/sw`, `app/scripts`, `app/tests`, `app/src/store`, `app/src/ui` (Shell, PrivacyPage, useNewBuild, library), `app/src/offline`, `app/src/domain/draft.js`, `app/vitest.config.js`, `app/wrangler.jsonc`
**Files read:** 12 (worker index and test head, db.js, main.jsx, hosting-repo test head, vitest config, repository.js two ranges, db-upgrade-10 head, deploy.mjs stage range, deploy-checks `outsideTargets`, BarStatusItem, ReadingLayout, StatePanel, PrivacyPage imports, Shell tools range, useNewBuild)
**Pattern extraction date:** 2026-12-12
