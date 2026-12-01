# Phase 14: The hosted address behind the login - Research

**Researched:** 2026-11-30
**Domain:** Cloudflare Workers (static assets) + Cloudflare Access (Zero Trust Free) hosting of a Vite/React SPA; a local-only deploy command; a plain-words policy page built from the control library
**Confidence:** MEDIUM-HIGH. Routing, config keys, wrangler behaviour, Keychain and the existing-DNS finding were run on this machine (HIGH). Access behaviour at the edge, the exact token permission names and what the zone injects into a Worker's response can only be proven on the first real deploy and by Mark in the dashboard (MEDIUM, each gated by a check below).

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Carried forward (locked before this discussion; not reopened)**
- Address `sprinkles.marklummus.com`, a subdomain, not a path under the portfolio (decision 2, HOST-01). The portfolio at `www.marklummus.com` is unchanged.
- The hosted app changes only when Mark runs one deploy command; Cloudflare's Git builds are not connected (decision 3, HOST-02).
- The login covers the whole address with no public part (decision 8, HOST-04). The Access application and its allow rule on Mark's email exist before the first deploy.
- Sign-in is the typed one-time code, not a link (research Pitfall 18).
- `.gitignore` gains `.dev.vars*` and `.env*` in the first hosting commit.
- No route for any address answers a missing hashed asset or file with `index.html` (research Pitfall 5).
- The policy covers everything v2.1 sends (the sign-in and the central store) and is published once, before any of it. A later phase that sends something the policy does not name changes the policy and gets Mark's approval before it deploys.
- The policy page is a page new in v2.1: every control and heading comes from `app/src/ui/library/` (COMP-01, held by the scan test) and every visual value reads a token. Boards at 1366 only.
- The zone's Web Analytics and Email Address Obfuscation are on for `marklummus.com` (read by Mark, 2026-11-29). They are turned off for the Sprinkles host only, never zone-wide, because the portfolio must stay unchanged (criteria 1 and 5).
- Where `wrangler.jsonc` and the Worker live in the repository is settled in planning (research Disagreement 8).

**Decision 13: what the policy says about removal and naming (answered 2026-11-30)**
- **D-01:** Removal is a written checklist, not a command or an in-app action. One checklist covers emptying the central copy, clearing each device's site data and ending the sign-in. Mark practises it once, like the lost-device checklist (SIGN-06). No in-app delete (STORE-03).
- **D-02:** The checklist's steps are on the policy page itself, in the "how it's removed" section, in plain words. They link nowhere outside the app.
- **D-03 (amended by D-17):** The policy says plainly that after removal the hosting service's database keeps an earlier copy for 7 days, then it is gone (D1 Time Travel). The number is confirmed before the wording is final.
- **D-04:** The policy's prose names the holder as "a hosting service", not Cloudflare and not Mark's account. Exception: the removal steps name Cloudflare (its dashboard, the database, the sign-in service) wherever an action happens there, because a step Mark cannot follow is no step.
- **D-05:** The policy says the hosting service records each sign-in (email, time, network address) for a short time and only Mark can read the record. The exact retention and recorded fields are checked before the wording is final; no retention number is printed unless verified.

**The sign-in**
- **D-06:** An Access session lasts 1 month (the longest option Access offers from its list). Each device, and later each Home Screen app, keeps its own session. A lost device is handled by revoking the sign-in (SIGN-06), not by a short session.
- **D-07:** The Access application is named "Sprinkles", so the code email and the login page say what is being signed in to. No logo in this phase (see Deferred): Access loads a logo from a public address before sign-in, and neither the gated Sprinkles address (decision 8) nor the portfolio (unchanged) can host it.
- **D-08 (Claude's call, not objected to):** The workers.dev address and preview addresses are turned off in the Worker's configuration, set explicitly so a redeploy cannot turn them back on, rather than left on behind the login. Version addresses follow the same rule where the configuration allows it; otherwise they must answer with the login. Fewer addresses, fewer to check.

**The deploy command**
- **D-09:** The one deploy command refuses to run unless all four hold: the checked-out branch is `main`; the working tree has no uncommitted changes; local `main` matches `origin/main` exactly; the whole test suite (`npm --prefix app test`) passes. Only then does it build `app/` and deploy.
- **D-10:** Every deploy ends with the check from outside the login: each address the app has (the main address, workers.dev, preview and version addresses) is requested with no sign-in, and the command fails loudly if any of them returns any part of the app. This runs on every deploy, not only the first.
- **D-11:** The deploy authenticates with a scoped Cloudflare API token, not `wrangler login`. The token lives in the macOS Keychain; the deploy command reads it at run time (`security find-generic-password`) and passes it only to wrangler's process. It is never in a file, a shell profile, the repository or the browser bundle (HOST-05). Setting up the token and the Keychain entry is a step Mark runs by hand. The token's minimum permissions are for research to name.

**The policy page (brief for design round 2)**
- **D-12:** The policy page is reached from the Home page only: one line at the foot of the Home recipe list (`/`, `app/src/ui/RecipeList.jsx`). No link in the bar, in Places or on other pages. Home is an existing destination, so this one link is the change to it; the link is the library's text link, and Sid's board shows where it sits on Home.
- **D-13:** The page is one reading page (the library's reading-page layout): a page title, then a section under a library heading for each question: what is sent, where it's kept, who can read it, how it's removed (with the steps, D-02), what it never does, and changes. A plain paragraph or two each, everything visible, with no folds.
- **D-14:** Sid drafts the policy's wording directly on the round 2 board, in plain words, using only facts that have been checked. Mark approves the words and the page in one look on the canvas. The board's words are the words that ship, and that approval is POLICY-01's.
- **D-15:** Facts the policy states are checked before Sid writes them, because the round 2 board comes before the phase researcher runs: the D1 Time Travel window, what Access records per sign-in and for how long, what the Access session stores on the device, and whether the zone can add anything to the page. Where a fact can't be confirmed, the wording leaves it out rather than guessing.

**Round 2 answers (Mark, 2026-11-30, after Sid's fact check `.planning/notes/2026-11-30-p14-policy-facts.md`)**
- **D-16:** The policy is written as limits: each sentence says what may leave the device and what never does, and none says "now". It is true on the first deploy and after Phase 17 with no edit.
- **D-17 (amends D-03):** The central copy is removed by deleting the database in Cloudflare's dashboard (Settings > Delete), not by emptying it. Time Travel's 7 days is confirmed only for a database that still exists, so the 7-day line becomes: the hosting service does not say how long it keeps a deleted database. After this step the hosted app has no store; that is accepted for "remove everything".
- **D-18:** After the removal steps, the policy says the sign-in service keeps a record of the email even after the user is removed (Cloudflare: "their user record will remain").
- **D-19:** The library gaps the policy page hit go back to the library first, per the design gate: a space between Body paragraphs in a Reading layout (Sid suggests `--gap-s`, 12px), a numbered steps list, and room between the focused page title's ring and a date line below it. Sid draws them as an amendment to sketch 018's boards for Mark's approval; they are built as Phase 14's first plan, before the policy page.
- **D-20:** Sid's board also departs from D-05 and D-13 in three ways, shown to Mark for approval with the board: the page says "only you can read it" (it speaks to the signed-in person); the removal steps run end the sign-in, then delete the central copy, then clear each device (so no device sends after the copy is gone); and there are eight sections, "When Sprinkles sends" and "What stays on this device" split out of "What is sent".
- **Open for research:** whether Bot Fight Mode is on for the `marklummus.com` zone. If it is, it adds a `/cdn-cgi/challenge-platform` script that cannot be turned off per host (criterion 5).

### Claude's Discretion
- The policy page's route path (for example `/privacy`) and the Home link's exact words, within Sid's board.
- The deploy command's name and where it lives (an `app/package.json` script or a repo-level script), settled with Disagreement 8 in planning.
- How the outside-the-login check is written (curl or a Node script), as long as it fails the deploy loudly.

### Deferred Ideas (OUT OF SCOPE)
- A Sprinkles mark on Cloudflare's login page: Sid draws it later, and it ships once there is a public place to host it outside the gated address and the portfolio (a separate public bucket would be a new public address and a policy line).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| HOST-01 | Sprinkles served at `sprinkles.marklummus.com` | Worker Custom Domain (`routes[].custom_domain`); the hostname currently holds a stray CNAME that must be deleted first (see Pitfall 1) |
| HOST-02 | Hosted app changes only when Mark runs one deploy command | Local wrangler + one `npm --prefix app run deploy` script with D-09 preconditions; no Workers Builds |
| HOST-03 | Deep links and reloads show their route; a missing file is reported missing | Worker-first routing rule, run and measured under `wrangler dev` (Architecture Pattern 1) |
| HOST-04 | Whole address behind Access; app + allow rule exist before first deploy | Hostname-based self-hosted Access application, Emails selector, created before the Worker exists |
| HOST-05 | No secret / env file in repo or bundle | `.gitignore` additions, Keychain token, repo-state test, bundle scan |
| SIGN-01 | One-time code sign-in, only Mark's email passes | Access One-time PIN with an Emails Include rule (never the Login Methods selector) |
| POLICY-01 | Plain-words policy page, approved by Mark, readable from first deploy | Words are final in `.planning/sketches/019-policy-page/policy-page.html`; library amendment first, then page, route `/privacy`, Home link |
| POLICY-02 | Hosted page loads nothing third-party, including zone injections | Per-host Configuration Rule, `Cache-Control: no-transform` set by the Worker, dist scan, Mark's Network-tab check |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- React 19 + Vite (JSX), no TypeScript. Commands: `npm --prefix app run dev|build`, `npm --prefix app test`. Workspace is `app/`.
- Domain math framework-free under `app/src/domain/`; every store access through `app/src/store/repository.js` (no other module imports `idb`).
- Every visual value reads a CSS custom property from `app/src/styles/tokens.css`; no literals in components or stylesheets.
- No `dangerouslySetInnerHTML` under `app/src`; prose renders as text.
- Agent-facing prose, commit messages and browser-test input values are English.
- Every link (`a`, `Link`, `NavLink`) under `app/src` carries a literal `tabIndex={0}`; controls come from `app/src/ui/*.jsx` or, on a page new in v2.1, `app/src/ui/library/`. A page new in v2.1 takes every control and heading from `app/src/ui/library/` (one CSS file per component, classes prefixed `sc-`, look as a prop, no caller `className` or `style`); `app/src/ui/tabindex-scan.test.js` enforces it, and `/components` shows every piece in its states.
- Device UAT on the iPad or iPhone is served from a build, never the dev server; only one Vite process per workspace.
- Small reviewable steps; surface structural choices rather than assuming. Every edit under `app/` goes through a GSD command. Impeccable owns design; the policy page is an approved board (019), not a free design.
- Mark's List: decisions, device checks and looks that wait on Mark go to the list as rows (`check` rows: one numbered step per line, at most about ten steps). `gsd-executor` has no `ArtifactData`, so plans with list steps stop at a checkpoint for the orchestrator (memory: gsd-executor-has-no-artifactdata).
- `workflow.nyquist_validation` is `false` in `.planning/config.json`, and `/gsd-validate-phase` stays off (Mark, 2026-11-28). The Validation section below is a plain local-versus-Mark map, not the Nyquist artifact. `human_verify_mode` is `end-of-phase`.

## Summary

The hosting design is small and every risky piece was exercised on this machine with wrangler 4.169.0 (`wrangler dev`, `wrangler deploy --dry-run`). One Worker with static assets, deployed from `app/` by a local `wrangler deploy`, served on a Worker Custom Domain `sprinkles.marklummus.com`, with `workers_dev: false` and `preview_urls: false` written into the committed config. A self-hosted Access application on exactly that hostname (Emails Include rule, One-time PIN only) is created in the dashboard before the first deploy; it works whether or not the Worker exists yet, which Worker-level Access does not.

Two findings change the plan. (1) **Pitfall 5 is real and the obvious fix is not enough.** I ran it: with `not_found_handling: "single-page-application"` and no Worker, a missing `/assets/index-NOPE.js` returns `index.html` with 200. With a tiny Worker added, plain requests get 404, but a *browser navigation* to a missing file (`Sec-Fetch-Mode: navigate`) still gets `index.html` 200. Only a Worker that runs first and applies its own fallback rule gives 404 for every missing file and the app for every app route. The rule and its test table are below. (2) **`sprinkles.marklummus.com` already has a DNS-only CNAME to `custom-domains.chatgpt.site`**, and today answers `error code: 1014`. Cloudflare will not create a Custom Domain on a hostname that has a CNAME, so Mark must delete that record before the first deploy (decision for Mark: confirm nothing needs it).

Everything else follows from the locked decisions. Disagreement 8 dissolves because Workers Builds is out: put `wrangler.jsonc` and the Worker in `app/` (one `node_modules`, one lockfile, tests run by the existing `npm --prefix app test`). The deploy script reads the Keychain, runs the D-09 gates, builds, deploys, then requests every address with no sign-in and fails on any 2xx or any app fingerprint. What the zone adds to the served page cannot be seen from outside the login, so POLICY-02 is closed three ways: the Worker sets `Cache-Control: no-transform` on HTML (documented to stop both the Web Analytics beacon and the Bot Fight Mode script), a per-host Configuration Rule turns off RUM, Email Obfuscation, Zaraz and Rocket Loader for that host, and Mark checks the served page in his own signed-in browser.

**Primary recommendation:** Build `app/wrangler.jsonc` + `app/worker/index.js` (worker-first, explicit fallback rule, `no-transform` on HTML) + `app/scripts/deploy.mjs` run as `npm --prefix app run deploy`; sequence the work library amendment, policy page, hosting files, deploy script, then Mark's dashboard steps, then first deploy, then device checks; and put the CNAME removal first on Mark's list.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Login (one-time code, allow rule) | Cloudflare Access (edge, in front of the Worker) | — | Access evaluates the hostname before the Worker runs; the Worker holds no auth code in this phase (SIGN-02 arrives in Phase 16) |
| Serving the SPA and its files | Worker with static assets (CDN/static tier) | — | Files come from `app/dist` uploaded with the Worker |
| Deep-link fallback and 404 for missing files | Worker script (API/backend tier) | — | Only a Worker running first can tell a page request from a file request deterministically |
| Stripping zone injections from the page | Worker response header + zone Configuration Rule | Mark's dashboard check | Header is in code and testable; the rule is dashboard state |
| Policy page | Browser / client (React route `/privacy`) | — | Plain page from the library; no network |
| Per-device data | Browser / client (IndexedDB) | — | Unchanged; nothing syncs |
| Deploy gate and outside check | Developer machine (Node script) | — | HOST-02: only Mark's command changes the host; token never leaves this machine |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| wrangler | 4.169.0 (devDependency of `app/`, exact pin) | `wrangler deploy`, `dev`, `versions list` | Cloudflare's CLI; `wrangler.jsonc` is its recommended config. Registry: 4.169.0 published 2026-11-27, 4.169.1 published 2026-11-29; needs Node >=22.12 (machine has 24.21.0) [VERIFIED: npm registry, `npm view wrangler time`] |

No other new package. The Worker is plain JS with no imports. The deploy script uses Node built-ins only (`node:child_process`, `fetch`). `@cloudflare/vite-plugin`, `jose`, `vite-plugin-pwa` and the vitest plugin from earlier research belong to Phases 15 and 16; do not install them now.

### Supporting
| Tool | Version | Purpose | When to Use |
|------|---------|---------|-------------|
| `security` (macOS) | system | Read token and account id from the login Keychain | Every deploy; `-w` prints only the secret, exit 44 when missing [VERIFIED: ran on this machine with a throwaway item, removed afterwards] |
| Playwright WebKit (already in devDeps as `playwright-core` 1.63.0) | existing | Walk `/privacy` and deep links in WebKit before Mark's device checks | Verification only |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Worker-first with explicit fallback | `not_found_handling: "single-page-application"` alone | Violates Pitfall 5 (measured: missing hashed file returns `index.html` 200) |
| Worker-first with explicit fallback | SPA mode + tiny 404 Worker | Plain requests get 404, but a browser navigation to a missing file URL still gets the app (measured) |
| Worker-first with explicit fallback | `not_found_handling: "404-page"` | No fallback for deep links unless a `404.html` is the app itself, which answers a missing file with the app page |
| Hostname-based Access application | Worker-level Access (Workers & Pages > Settings > Enable Cloudflare Access) | Worker-level needs the Worker to exist first, so it cannot precede the first deploy (HOST-04); it also does not reach `ctx.access` for static-asset Workers [CITED: developers.cloudflare.com/workers/configuration/cloudflare-access/] |
| Local `wrangler deploy` | Workers Builds / wrangler-action | Locked out by decision 3 |

**Installation:**
```bash
npm --prefix app install --save-dev --save-exact wrangler@4.169.0
```
npm 11.19 prints "2 packages have install scripts not yet covered by allowScripts" (esbuild, workerd); wrangler 4.169.0 ran `dev` and `deploy --dry-run` correctly without running them [VERIFIED: scratch install, this session]. Do not approve scripts unless a command fails.

**Version verification:** `npm view wrangler version` = 4.169.1 (2026-11-29); pin 4.169.0 (2026-11-27, the version earlier research used and the one tested here). Unpacked size of the tree is about 267 MB in `node_modules`; acceptable for a devDependency.

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| wrangler | npm | years (4.169.1 published 2026-11-29) | ~46.4M/wk | github.com/cloudflare/workers-sdk | SUS (reason: `too-new`, because the latest version is two days old) | Flagged: planner adds a `checkpoint:human-verify` before the install; pin 4.169.0 |

**Packages removed due to [SLOP] verdict:** none.
**Packages flagged as suspicious [SUS]:** `wrangler`. The only signal is the age of the latest release. Maintainer is `wrangler-publisher <workers-devprod@cloudflare.com>`, repository `cloudflare/workers-sdk`, no `postinstall` on wrangler itself (`npm view wrangler@4.169.0 scripts.postinstall` printed nothing). Transitive `workerd` and `esbuild` have `node install.js` postinstall scripts, which npm 11.19 did not run and which were not needed. The package name comes from Cloudflare's own documentation [CITED: developers.cloudflare.com/workers/wrangler/], but the seam did not return OK, so it is not tagged VERIFIED. The checkpoint is: Mark (or the orchestrator) confirms `wrangler@4.169.0` by name and version before `npm install`.

## Architecture Patterns

### System Architecture Diagram

```
Mark's browser (Mac / iPad / iPhone)
        |  https://sprinkles.marklummus.com/...
        v
Cloudflare edge for the marklummus.com zone
   |-- Configuration Rule (host = sprinkles...): RUM off, Email Obfuscation off, Zaraz off, Rocket Loader off
   |-- Access application "Sprinkles" (hostname-based, Emails allow rule, One-time PIN, 1 month)
   |        no valid CF_Authorization  --> 302 to mark-fc5.cloudflareaccess.com login --> code emailed --> back with cookie
   |        valid                      --> continue
   v
Worker "sprinkles" (Custom Domain; run_worker_first: true)
   |-- env.ASSETS.fetch(request) ------> hit (200 / 304 / redirect)  --> return it
   |                                     miss (404):
   |       GET/HEAD + Accept has text/html + last path segment has no extension?
   |            yes --> env.ASSETS.fetch("/")  = index.html, status 200   (app route)
   |            no  --> the 404 stays a 404                               (missing file)
   |-- HTML responses get "Cache-Control: ..., no-transform"  (stops zone injection)
   v
app/dist (index.html, assets/*.js|css, fonts/*)  uploaded by `wrangler deploy`

Other addresses: workers.dev and version/preview URLs = switched off in config (workers_dev:false, preview_urls:false)

Deploy path (Mark's machine only):
 `npm --prefix app run deploy`
   -> git gates (main, clean, == origin/main) -> `npm --prefix app test` -> `vite build`
   -> dist checks (no external origins in index.html/CSS; every referenced asset exists)
   -> Keychain read -> `wrangler deploy` (token only in the child's env)
   -> outside-login check of every address (no cookies, redirects not followed) -> exit non-zero on any leak
```

### Recommended Project Structure
```
app/
├── wrangler.jsonc            # Worker config (comment-free so tests can JSON.parse it)
├── worker/
│   ├── index.js              # ~25 lines: asset-first, fallback rule, no-transform
│   └── index.test.js         # unit test with a fake env.ASSETS (node env)
├── scripts/
│   ├── deploy.mjs            # gates, build, keychain, wrangler, outside check
│   ├── deploy-checks.mjs     # pure functions: classifyOutside, scanDist, parseGitState
│   └── deploy-checks.test.mjs
└── tests/
    └── hosting-repo.test.js  # .gitignore entries, no tracked env files, config keys
.gitignore                    # root: add .dev.vars*, .env*, .wrangler/
```
Disagreement 8, answered: everything lives in `app/`. Reasons: decision 3 removes Workers Builds, so the "root directory" problem no longer exists; wrangler resolves `main` and `assets.directory` relative to the config file, so `./worker/index.js` and `./dist` are short and local; `app/` already owns the lockfile, the tests and the `npm --prefix app` command grammar; STACK.md's `app/migrations/` for Phase 16 sits beside it. A root `package.json` would be a new structural direction for no gain (CLAUDE.md: surface structural choices; this one avoids creating one). Existing `app/scripts/*.mjs` with colocated `*.test.mjs` is the precedent for the deploy script and its tests.

### Pattern 1: Worker-first routing with an explicit fallback rule
**What:** `assets.run_worker_first: true` and no `not_found_handling`. The Worker asks `env.ASSETS.fetch(request)` first. Only a 404 for a page request (GET or HEAD, `Accept` containing `text/html`, last path segment without a file extension) is answered with the app page.
**When to use:** Always for this phase. Phase 16 adds `/api/*` branches to the same file.
**Measured table** (wrangler 4.169.0 `wrangler dev`, built `app/dist`; "page" = `Accept: text/html`, "plain" = no Accept) [VERIFIED: run this session]:

| Request | Config A: SPA only | Config B: SPA + 404 Worker | Config D: worker-first rule (recommended) |
|---|---|---|---|
| `/` page | 200 html | 200 html | 200 html |
| `/notebook/abc/def` page | 200 html | 200 html | 200 html |
| `/notebook/abc/def` plain (curl) | 200 html | 404 | 404 |
| `/assets/index-NOPE.js` plain | **200 html** | 404 | 404 |
| `/assets/index-NOPE.js` browser navigation (`Sec-Fetch-Mode: navigate`) | **200 html** | **200 html** | 404 |
| `/nope.png` page | 200 html | 200 html | 404 |
| `/assets/index-CpgmQSvk.js` | 200 js | 200 js | 200 js |
| `/index.html` | n/a | n/a | 307 to `/` (asset service's html handling) |

Config C2 (worker-first with SPA mode left on) behaved like Config A: `env.ASSETS.fetch` itself applies the SPA fallback, so the Worker cannot undo it. Leave `not_found_handling` unset (default `none`, 404).

**Example (tested):**
```js
// app/worker/index.js  (Source: written and run this session under wrangler dev 4.169.0)
const hasFileExtension = (pathname) => /\.[A-Za-z0-9]+$/.test(pathname.split('/').pop());

function withNoTransform(response) {
  if (!(response.headers.get('content-type') ?? '').startsWith('text/html')) return response;
  const out = new Response(response.body, response);
  const cc = out.headers.get('cache-control');
  out.headers.set('cache-control', cc ? `${cc}, no-transform` : 'no-transform');
  return out;
}

export default {
  async fetch(request, env) {
    let response = await env.ASSETS.fetch(request);
    if (response.status === 404) {
      const { pathname } = new URL(request.url);
      const wantsPage =
        (request.method === 'GET' || request.method === 'HEAD') &&
        (request.headers.get('accept') ?? '').includes('text/html') &&
        !hasFileExtension(pathname);
      if (wantsPage) response = await env.ASSETS.fetch(new Request(new URL('/', request.url), request));
    }
    return withNoTransform(response);
  },
};
```
Measured result for this exact file: deep links and `/privacy` 200 with `Cache-Control: public, max-age=0, must-revalidate, no-transform`; `/assets/nope.js`, `/nope.png`, `/fonts/nope.woff2` 404 with empty body; hashed JS 200 `text/javascript` untouched; HEAD of a deep link 200; POST to a deep link 404.

Costs and edges to carry into the plan: every request now invokes the Worker (Workers Free is 100,000 requests/day [CITED: developers.cloudflare.com/workers/platform/limits/]; one maker is far under it, and Phase 15's service worker cuts it further). A route param containing a dot would be treated as a file and 404 on reload; the ids are `freshId()` UUID-shaped (`app/src/domain/id.js`), but add a test that every id the seed writes has no `.`. Do not add `_headers`: its docs do not say it applies to `ASSETS.fetch` responses and say it does not apply to Worker-generated ones, so set headers in Worker code [CITED: developers.cloudflare.com/workers/static-assets/headers/].

### Pattern 2: `wrangler.jsonc`
```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "sprinkles",
  "main": "./worker/index.js",
  "compatibility_date": "2026-11-30",
  "workers_dev": false,
  "preview_urls": false,
  "routes": [{ "pattern": "sprinkles.marklummus.com", "custom_domain": true }],
  "assets": { "directory": "./dist", "binding": "ASSETS", "run_worker_first": true }
}
```
`wrangler deploy --dry-run --outdir out` accepted this shape (comments omitted) with no warnings and printed `env.ASSETS  Assets` [VERIFIED: run this session]. Keys and their documented meaning: `workers_dev: false` disables the `workers.dev` route and survives redeploy, whereas disabling it only in the dashboard is re-enabled by the next `wrangler deploy` [CITED: workers-dev docs]; `preview_urls: false` disables Version URLs and, if omitted, wrangler leaves the existing setting unchanged [CITED: workers/configuration/previews/]; `routes[].custom_domain: true` creates the Custom Domain, DNS record and certificate on deploy [CITED: workers/configuration/routing/custom-domains/]. Keep the file free of `vars`, secrets and comments (a test parses it with `JSON.parse`). Set `compatibility_date` to the date written; with worker-first the navigation flag is irrelevant.

### Pattern 3: Access application (dashboard, by Mark, before first deploy)
Zero Trust > Access controls > Applications > Create new application > Self-hosted and private > Add public hostname [CITED: developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/]:
1. Name "Sprinkles" (D-07). Public hostname: subdomain `sprinkles`, domain `marklummus.com`, path empty (whole host).
2. Policy: action Allow, Include selector **Emails** = Mark's address. Never the Login Methods selector: the docs warn a One-time PIN login-method rule in an Allow policy lets anyone with a valid email in [CITED: developers.cloudflare.com/cloudflare-one/access-controls/policies/]. Access is deny-by-default, so only a matching Allow gets in.
3. Accepted identity providers: One-time PIN only. Leave "Apply instant authentication" off.
4. Session duration 1 month (D-06).
5. Optional hardening, [ASSUMED] harmless: tick HttpOnly on the application cookie in Additional settings. The app never reads `CF_Authorization`, and Phase 16 reads the `Cf-Access-Jwt-Assertion` header, not the cookie. Leave SameSite at its default.
Hostname-based Access applies first and "protects only that exact URL"; Worker-level Access covers all hostnames but needs the Worker to exist [CITED: workers/configuration/cloudflare-access/]. Whether the dashboard lets an application be created for a hostname with no DNS record yet is not stated in the docs; if it refuses, create the application after step 1 of the setup order below and before the first deploy (the hostname has no content between those steps).

### Pattern 4: Deploy script (`app/scripts/deploy.mjs`), shape
```js
// Source: shape written for this phase; git/security/wrangler behaviours verified this session
import { execFileSync, spawnSync } from 'node:child_process';
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', ...opts }).trim();

// 1. Gates (D-09). Any failure: print which one, exit 1, change nothing.
if (run('git', ['branch', '--show-current']) !== 'main') fail('not on main');
if (run('git', ['status', '--porcelain'])) fail('uncommitted changes');
run('git', ['fetch', 'origin', 'main']);
if (run('git', ['rev-parse', 'main']) !== run('git', ['rev-parse', 'origin/main'])) fail('main differs from origin/main');
runStreaming('npm', ['--prefix', 'app', 'test']);

// 2. Build and dist checks (no token in scope yet)
runStreaming('npm', ['--prefix', 'app', 'run', 'build']);
scanDist('app/dist');            // pure function from deploy-checks.mjs; throws on external origins or a missing referenced asset

// 3. Token: read at run time, handed only to the wrangler child
const secret = (service) => run('security', ['find-generic-password', '-s', service, '-a', process.env.USER, '-w']);
const env = { ...process.env, CLOUDFLARE_API_TOKEN: secret('sprinkles-cloudflare-api-token'),
              CLOUDFLARE_ACCOUNT_ID: secret('sprinkles-cloudflare-account-id'), WRANGLER_SEND_METRICS: 'false' };
const r = spawnSync('app/node_modules/.bin/wrangler', ['deploy'], { cwd: 'app', env, stdio: 'inherit' });
if (r.status !== 0) fail('wrangler deploy failed');

// 4. Outside check (D-10): no token, no cookies, redirects not followed
await checkOutside();            // exits non-zero with the offending address and status
```
Rules for the planner: spawn with argument arrays and no shell; the token appears only in the `env` option of the wrangler child, never in `process.env` of the parent, argv, a log or a file; `security ... -w` exits 44 when the item is missing, which should print the one-line setup command. Run the script from the repo root so `git` and relative paths agree. `app/package.json` gains `"deploy": "node scripts/deploy.mjs"`; Mark's one command is `npm --prefix app run deploy`. Keychain items (names are Claude's discretion): `sprinkles-cloudflare-api-token` and `sprinkles-cloudflare-account-id`.

### Pattern 5: The outside-login check (Node script, pure classifier)
Use `fetch(url, { redirect: 'manual' })`; in Node 24 this returns the real 302 and its `Location` header, and a missing host throws with `cause.code === 'ENOTFOUND'` [VERIFIED: ran a local server and a `.invalid` host this session]. Rules, applied to every address and to a few paths on the main one:

| Address | Required result |
|---|---|
| `https://sprinkles.marklummus.com/`, `/notebook/x`, `/privacy`, `/assets/<hashed js from dist/index.html>` | **Must** be a 3xx whose `Location` host is the team domain `mark-fc5.cloudflareaccess.com`. This positively proves the Access application is attached. |
| `http://sprinkles.marklummus.com/` | 3xx to https on the same host, or to the team domain; never 2xx |
| `https://sprinkles.<account-subdomain>.workers.dev/` | Anything that is not 2xx and has no app fingerprint: network error, 404/403/1xxx error page, or a 3xx to the team domain |
| Version address `https://<first 8 of version id>-sprinkles.<account-subdomain>.workers.dev/` for each id in `wrangler versions list --json` | Same as workers.dev |

**Fails loudly** on: any 2xx; any body containing a fingerprint of the app (the hashed asset names read from `dist/index.html`, `id="root"`, `<title>Sprinkles</title>`); a 3xx to any host that is not the team domain or the same host over https. The account's workers.dev subdomain is not a secret and is not reachable without a token; to keep D-11 literal (token only in wrangler's process), have Mark record it once as a constant in `deploy-checks.mjs` (dashboard: Workers & Pages overview). The alternative, reading `GET /accounts/{id}/workers/scripts/sprinkles/subdomain` (`enabled`, `previews_enabled`) with the token from the deploy script, gives direct proof but passes the token outside wrangler's process; take it only if Mark relaxes D-11. If the account has never registered a workers.dev subdomain, there is no workers.dev address and that row is skipped. The version-id-prefix address format is documented only as `<version-prefix>-<worker-name>.<subdomain>.workers.dev`; "first 8 characters of the version id" is [ASSUMED]. Because `preview_urls:false` is in config, a 404 or no-answer there is the expected outcome.

### Anti-Patterns to Avoid
- **SPA fallback as the only 404 defence.** Measured to return `index.html` for a missing hashed file.
- **Disabling workers.dev only in the dashboard.** A later `wrangler deploy` turns it back on.
- **Using `Login Methods = One-time PIN` as the Include rule.** Lets any valid email in.
- **Following redirects in the outside check.** You would follow the login page to a 200 and call it a pass.
- **Zone-wide dashboard changes** for Web Analytics, Email Obfuscation or Bot Fight Mode. The portfolio must stay unchanged.
- **`.dev.vars` / `.env` files, `vars` in `wrangler.jsonc`, `VITE_*` variables.** Nothing in this phase needs a secret in the repo or bundle.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Login and allow list | Any auth code in the Worker or app | Cloudflare Access One-time PIN + Emails rule | Access sits in front of the Worker; SIGN-02 (the Worker verifying the JWT) is Phase 16 |
| Certificate and DNS for the host | Manual DNS/cert | `routes[].custom_domain: true` | Cloudflare creates the record and cert on deploy |
| Secret storage | A `.env` file or shell export | macOS Keychain via `security` | D-11, HOST-05 |
| Per-host zone feature switches | Edits to zone-wide settings | Configuration Rule on the hostname | Portfolio must not change |
| The Steps list, paragraph spacing, text link, headings | New CSS or markup on the page | `app/src/ui/library/` (amended in plan 1) | COMP-01; scan test fails a raw control or heading |
| Second `index.html` fallback logic in the SPA | Anything in `router.jsx` | The Worker rule | Routes already work client-side once the page is served |

**Key insight:** every piece that "feels custom" here is one config key or about 25 lines; the real work is order of operations (DNS record, Access application, token, then deploy) and proving the negative cases.

## Common Pitfalls

### Pitfall 1: The hostname already has a CNAME (found this session)
**What goes wrong:** `wrangler deploy` cannot create a Custom Domain on a hostname with an existing CNAME record [CITED: workers/configuration/routing/custom-domains/]. The first deploy would fail, and until then the address is not Mark's.
**Why it happens:** `dig sprinkles.marklummus.com` returns `CNAME custom-domains.chatgpt.site.` (DNS-only, resolving to chatgpt.site's IPs), and `curl -i https://sprinkles.marklummus.com/` returns `HTTP/2 403 ... error code: 1014` [VERIFIED: run 2026-11-30/12-01 UTC, this session]. Error 1014 is Cloudflare's cross-account CNAME block. It is probably left over from an earlier attempt at a ChatGPT-hosted site; nothing in the repo says.
**How to avoid:** Mark opens DNS for `marklummus.com`, looks at the `sprinkles` record (and any related TXT/verification record), confirms nothing uses it, and deletes it. Order: delete the CNAME, create the Access application, then deploy. Deleting is Mark's call; do not automate it.
**Warning signs:** `wrangler deploy` error about an existing record; `dig` still returning the chatgpt.site CNAME after deletion (TTL about 300 s).

### Pitfall 2: Browser navigation to a missing file still returns the app
**What goes wrong:** With SPA mode plus a 404 Worker, typing `/assets/gone.js` in the address bar shows the app. Criterion 3 says a missing file is never answered with the app page.
**How to avoid:** Pattern 1 (worker-first, own fallback rule). Test table in Validation.
**Warning signs:** `curl -s -o /dev/null -w '%{http_code} %{content_type}' -H 'Sec-Fetch-Mode: navigate' $BASE/assets/nope.js` printing `200 text/html`.

### Pitfall 3: The zone adds scripts you cannot see from outside
**What goes wrong:** Web Analytics (on for the zone, injects the beacon from `static.cloudflareinsights.com`), Email Obfuscation (injects `email-decode.min.js`), and, if Bot Fight Mode is on, `/cdn-cgi/challenge-platform/...`. Bot Fight Mode's JavaScript Detections "cannot be disabled" and cannot be skipped by WAF custom rules or Page Rules [CITED: bots/get-started/bot-fight-mode/ ; bots/additional-configurations/javascript-detections/]. Whether any of them acts on a Worker-served page is not documented.
**How to avoid:** three layers, none zone-wide. (a) The Worker sets `Cache-Control: no-transform` on HTML. Cloudflare documents that Web Analytics' automatic beacon is not injected and the JavaScript Detections script is not injected when the origin sends `no-transform` [CITED: web-analytics/get-started/ ; javascript-detections page]. (b) A Configuration Rule for hostname `sprinkles.marklummus.com` with Disable Real User Monitoring on, Email Obfuscation off, Disable Zaraz on, Rocket Loader off (already off zone-wide) [CITED: rules/configuration-rules/settings/; Configuration Rules exist on the Free plan, 10 rules]. (c) Mark's own signed-in check of the served page (see Validation). The index page has no email address, so obfuscation has nothing to rewrite anyway, but turn it off for the host as written.
**Warning signs:** a request in the Network tab to `static.cloudflareinsights.com` or a path starting `/cdn-cgi/challenge-platform` or `/cdn-cgi/rum`; `<script>` tags in the served source that are not `/assets/index-*.js`.

### Pitfall 4: Bot Fight Mode can mask the login in the outside check
**What goes wrong:** A bot-score challenge on a bare script request could answer 403 before Access, so the check cannot tell "login" from "blocked".
**How to avoid:** The main address must return a 302 to the team domain; any other answer fails loudly and Mark looks at Security > Bots. Mark reads whether Bot Fight Mode is on (Security settings > filter "Bot traffic" > Bot Fight Mode) and records the answer; it is no longer a blocker for criterion 5 because of the `no-transform` header, but it can still change what the check sees.

### Pitfall 5: workers.dev is on for a moment on the first deploy
**What goes wrong:** A brand-new Worker is assigned a `workers.dev` route at creation; with `workers_dev: false` wrangler turns it off during the same deploy, but the order inside wrangler is not documented, so a window of seconds is possible, and Access cannot cover an address that did not exist at app-creation time.
**How to avoid:** Accept the window; the D-10 check runs immediately after. If Mark's account has no workers.dev subdomain registered there is no address to expose. Mark checks the Workers & Pages overview before the first deploy. Account-wide "all Workers private by default" exists [CITED: changelog 2026-08-14] but would change any other Worker on the account (the portfolio's host is unknown); not recommended.

### Pitfall 6: Token too wide, or too narrow for the first deploy
**What goes wrong:** Creating a new Worker needs Admin at the Workers product scope; a token scoped to the "Specified Workers" role cannot be scoped to a Worker that does not exist yet. A token without Workers Routes Write on the zone fails when the Custom Domain is created.
**How to avoid:** see Token section below. Tighten after the first deploy.

### Pitfall 7: D-09 versus the working tree as it is today
**What goes wrong:** `git status --porcelain` is non-empty right now: modified `.impeccable/config.json`, `.planning/STATE-ARCHIVE.md`, `.planning/state.json`, and untracked `.review-diagnostics/` folders under `.planning/` (gitStatus at session start). A literal D-09 gate refuses every deploy while GSD bookkeeping files are dirty.
**How to avoid:** plan a decision with Mark (Open Question 1). Do not silently narrow D-09.

### Pitfall 8: Existing origin copies
**What goes wrong:** The hosted origin is new, so each device opens it with an empty store that seeds itself (ROADMAP: "A device's first sign-in" note). Nothing to migrate in this phase; do not promise Mark that his preview-origin data appears at the new address.

## Token and Keychain (D-11)

- **Token type:** an account-owned API token (Manage Account > Account API Tokens). Granular Worker permissions are not available through `wrangler login`, only through an account-owned token with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` [CITED: developers.cloudflare.com/workers/authorization/].
- **First deploy:** Workers product role **Admin** (creating a new Worker needs it) plus **Zone > Workers Routes > Write** on the `marklummus.com` zone only (needed to add the Custom Domain) [CITED: developers.cloudflare.com/workers/authorization/ and /authorization/workers/]. Account Resources: this one account. Zones: this one zone. Set an expiry date if Mark wants one.
- **After the first deploy:** replace it with Workers **Editor** scoped to the Worker `sprinkles` (deploys of an existing Worker need Editor only; a deploy that does not add, update or remove the Custom Domain needs no Routes permission) [CITED: same pages]. Keep Routes Write if Mark prefers not to re-cut the token whenever the host changes. The legacy name "Workers Scripts Edit" maps to Editor at product scope. The dashboard's "Edit Cloudflare Workers" template lists Workers Routes Write and Workers Scripts Write [CITED: Cloudflare API token templates, via search summary; full template contents not confirmed], so it is a wider but acceptable starting point if Mark wants to avoid hand-picking.
- **Account id:** set `CLOUDFLARE_ACCOUNT_ID` so wrangler does not call the memberships API (which may need Account Settings Read). [ASSUMED] that no extra read permission is then needed; the first deploy shows it, and the fix is adding Account Settings Read.
- **Phase 16 will widen the token** (D1 edit for migrations); say so in the token step so Mark expects it.
- **Keychain commands Mark runs by hand** (value prompted, never on the command line; `man security`: "Put at end of command to be prompted (recommended)"):
```bash
security add-generic-password -a "$USER" -s sprinkles-cloudflare-api-token -w
security add-generic-password -a "$USER" -s sprinkles-cloudflare-account-id -w
```
  The first read by `security find-generic-password -w` from node may raise a Keychain access prompt; Mark chooses Always Allow for `security`.
- `WRANGLER_SEND_METRICS=false` is documented to stop anonymous usage data [CITED: workers/wrangler/system-environment-variables/]; the deploy script sets it for the child.
- Wrangler also loads `.env` files in its working directory for dev; none exist (`git ls-files` shows no `.env*` or `.dev.vars*`, and none were found on disk), and the `.gitignore` entries keep it so.

## Setup order for Mark (human actions; none can be automated)

1. Read DNS for `marklummus.com`; delete the `sprinkles` CNAME to `custom-domains.chatgpt.site` once he confirms nothing needs it (Pitfall 1). Also read Workers & Pages for an existing Worker named `sprinkles` and for a registered workers.dev subdomain; record the subdomain or "none".
2. Create the Access application and allow rule (Pattern 3). Read it back. Repeat Mark's 2026-11-29 check: One-time PIN works for his email; an off-list email gets no code. (After the first deploy, repeat against the app's own address.)
3. Create the Configuration Rule for hostname `sprinkles.marklummus.com` (Disable RUM on, Email Obfuscation off, Disable Zaraz on, Rocket Loader off). Read Bot Fight Mode's state and note it.
4. Create the account-owned API token (first-deploy permissions) and the two Keychain items.
5. After plans 1 to 4 are merged and pushed (policy page must be in the first build): run `npm --prefix app run deploy`.
6. Device and dashboard checks (Validation). Then tighten the token.

## Don't-miss details for the policy page work

- The words are final in `.planning/sketches/019-policy-page/policy-page.html` (eight sections, the Steps with leads, the date line "Changed 30 Nov 2026"). Copy them from the board; do not retype from the README. The date line is the day Mark approved the words (30 Nov 2026), per the README's decision table.
- Route `/privacy`, declared in `app/src/router.jsx` beside `/components`, reached from the one link at the foot of Home; the board for the link is `home-link.html` and adds one rule to `home.css`: `.home__foot { margin: var(--gap-l) 0 0; }` [VERIFIED: README `019-policy-page` decision D-12 row, read this session]. Home is on the scan test's frozen list; adding a library `TextLink` import to it is the one change D-12 names.
- Page title takes focus on arrival (the `ComponentsPage.jsx` pattern: `useEffect` focusing `titleRef`), via `ReadingLayout`'s `titleRef`. Back link is a `TextLink variant="back"` to Home.
- Library amendment is plan 1 (018 decisions 38 to 40, CONTRACT §6): `ReadingLayout.css` gets 12px (`--gap-s`) between Body paragraphs and around Steps, and 6px (`--gap-xs`) under the Page title (it is `--gap-hair` today); new `ui/library/Steps.jsx` and `Steps.css` (`ol.sc-steps` with `role="list"`, `li.sc-step`, `span.sc-step__n` aria-hidden, optional `span.sc-step__lead`); `/components` (`ComponentsPage`/`ComponentsPieces`) shows Steps in its state; no new token. Existing tests to extend: `library-source.test.js`, `pieces.test.jsx`, the Phase 13 ring test.
- Policy facts check (items the wording states), re-read this session against Cloudflare's pages:
  - Sign-in log fields: App, User email, User ID, IP address, App UID, App domain, App type, Event, Connection, Allow, Request time, Ray ID, Country; retention row "Access logs": 24 hours on Free [CITED: cloudflare-one/insights/logs/audit-logs/ and /insights/logs/]. The wording ("your email, the time, the network address and country it came from, and whether it was let in ... 24 hours") matches. Confidence MEDIUM on the retention row only because it is labelled "Access logs", not "Access authentication logs".
  - Cookie: `CF_Authorization` holds a signed token (email, country, expiry) on the application domain; there is also a `CF_Authorization` on the team domain, a `CF_AppSession` CSRF token per application (24 hours) and `CF_Device` (30 days, one-time-PIN abuse prevention) [CITED: cloudflare-one/identity/authorization-cookie/]. The approved sentence says "a cookie that keeps you signed in for a month. It holds your email and when it runs out." That is true of `CF_Authorization` but says "a cookie" where Access sets several. This is a wording nit for Mark, not a blocker; changing approved words needs his approval (Open Question 4).
  - Removed users: "their user record will remain" [CITED in the facts note from seat-management docs; not re-fetched].
  - Everything in the facts note's "Left out" list stays out.

## Code Examples

### Worker unit test (fake `ASSETS`, runs in the node environment)
```js
// app/worker/index.test.js  (shape; assertions mirror the measured table)
import { describe, it, expect } from 'vitest';
import worker from './index.js';

const files = { '/': '<div id="root"></div>', '/assets/a.js': 'js' };
const env = { ASSETS: { async fetch(req) {
  const p = new URL(req.url).pathname;
  return p in files
    ? new Response(files[p], { headers: { 'content-type': p === '/' ? 'text/html' : 'text/javascript' } })
    : new Response(null, { status: 404 });
} } };
const call = (path, headers = {}, method = 'GET') =>
  worker.fetch(new Request(`https://x.test${path}`, { method, headers }), env);

it('serves the app for a page request to an app route', async () => {
  const r = await call('/notebook/a/b', { accept: 'text/html' });
  expect(r.status).toBe(200);
  expect(r.headers.get('cache-control')).toContain('no-transform');
});
it('answers a missing file with 404, even for a page request', async () => {
  expect((await call('/assets/nope.js', { accept: 'text/html' })).status).toBe(404);
  expect((await call('/nope.png')).status).toBe(404);
});
it('does not give a non-page request the app', async () => {
  expect((await call('/notebook/a/b')).status).toBe(404);
});
```

### Outside-check classifier (pure, unit-testable)
```js
// app/scripts/deploy-checks.mjs  (shape)
export function classifyOutside({ kind, status, location, body }, { fingerprints, teamHost }) {
  if (status >= 200 && status < 300) return { ok: false, why: `answered ${status}` };
  if (fingerprints.some((f) => body.includes(f))) return { ok: false, why: 'body contains part of the app' };
  const isRedirect = status >= 300 && status < 400;
  const toTeam = isRedirect && new URL(location).host === teamHost;
  if (kind === 'main') return toTeam ? { ok: true } : { ok: false, why: `main address gave ${status}, not the login` };
  return { ok: true }; // other addresses: login or nothing
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Cloudflare Pages + Functions | Workers with static assets, one `wrangler.jsonc` | Cloudflare steers new apps to Workers (earlier research) | One deployable and address |
| Dashboard-only workers.dev switch | `workers_dev` and `preview_urls` in config | documented in current docs | Redeploy cannot re-enable |
| "Preview URLs" | Called Version URLs; field still `preview_urls` | docs now | Both words appear in dashboard and config |
| Per-Worker Access toggle | Worker-level and account-level Worker Access, plus classic hostname applications | 2025-10 and 2026-08 changelogs | Hostname application is still the one that can exist before the Worker |
| `wrangler login` | Account-owned token with granular Worker roles (Editor, Admin) | 2026-09-15 changelog | Basis for the minimum-permission token |

**Deprecated/outdated:** Page Rules for per-host feature switches (use Configuration Rules). `@cloudflare/vitest-pool-workers` for Vitest 5 (earlier research; not relevant until Phase 16).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The Access dashboard lets an application be created for a hostname with no DNS record yet | Pattern 3 | Mark must create it after the CNAME is deleted instead; no content exists in between, so low impact |
| A2 | Unauthenticated requests to the Access-protected hostname get a 302 to `mark-fc5.cloudflareaccess.com` (secondary sources only; no Cloudflare reference page found) | Pattern 5 | The main-address rule needs adjusting after the first deploy (could be 403 or 401 for non-browser clients). The check is built to fail loudly, so the first deploy shows the real answer |
| A3 | A version address prefix is the first 8 characters of the version id | Pattern 5 | A version address is not probed; `preview_urls:false` is still set. Mark can compare one version URL from the dashboard |
| A4 | `Cache-Control: no-transform` on a Worker-served HTML response suppresses the Web Analytics beacon and JS Detections just as for an origin response | Pitfall 3 | Zone injection could still reach the page; the Configuration Rule and Mark's Network-tab check are the backstops |
| A5 | With `CLOUDFLARE_ACCOUNT_ID` set, the token needs no Account Settings Read | Token section | First deploy fails with an auth error; add the permission |
| A6 | `wrangler` creates then disables the workers.dev route in one deploy (short window) | Pitfall 5 | None beyond the window; the post-deploy check catches a persistent leak |
| A7 | Ticking HttpOnly on the Access application cookie breaks nothing in Phases 14 to 16 | Pattern 3 | If Phase 16 reads the cookie, untick; the plan reads the header |
| A8 | Speed Brain (a zone setting, on by default on Free) adds same-origin speculation hints only, not a third-party request | Pitfall 3 | Would still be first-party; no policy impact |
| A9 | The Configuration Rule settings Disable RUM and Email Obfuscation are selectable on the Free plan (the rules feature itself is documented for all plans) | Pitfall 3 | Mark sees the option missing; the `no-transform` header and the host-wide DNS-level path remain |
| A10 | Cloudflare's "Edit Cloudflare Workers" template is a wider alternative to the hand-picked token | Token section | Only a convenience claim |

## Open Questions

1. **D-09 versus a dirty working tree.**
   - What we know: `git status --porcelain` is non-empty today (GSD bookkeeping and untracked `.review-diagnostics/`). The locked wording is "the working tree has no uncommitted changes".
   - What's unclear: whether untracked planning noise counts, and whether Mark wants `.review-diagnostics/` ignored.
   - Recommendation: implement D-09 literally; add `.review-diagnostics/` to `.gitignore` if Mark agrees; ask Mark, do not narrow it on his behalf. Ask before the deploy-script plan is written.
2. **Existing `sprinkles` CNAME to chatgpt.site.** Mark confirms it is safe to delete (Pitfall 1). Blocks the first deploy.
3. **Does Mark's account have a workers.dev subdomain, and a Worker already named `sprinkles`?** Decides whether the workers.dev row of the check applies and whether the name is free.
4. **Cookie wording.** The approved page says "a cookie"; Access sets `CF_Authorization` and `CF_AppSession` on the app domain (and `CF_Device`, a team-domain cookie, in the sign-in flow). Ask Mark whether to leave the approved sentence or amend it; the plan must not change approved words itself.
5. **Bot Fight Mode state.** Mark reads it once (Pitfall 4); the plan does not depend on the answer.
6. **Token relaxation for the workers.dev probe.** Only if Mark wants the API read of `enabled`/`previews_enabled` (needs D-11 relaxed); otherwise the subdomain constant approach holds.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | wrangler (>=22.12), scripts | yes | 24.21.0 | — |
| npm | install, scripts | yes | 11.19.0 | — |
| git, remote `origin` | D-09 gates | yes | origin `https://github.com/MarkLummus/sprinkles.git`, branch `main` | — |
| macOS `security` | token | yes | system | — |
| curl | manual checks | yes | system | Node `fetch` |
| wrangler | deploy | no (not yet a dependency) | 4.169.0 to install | — |
| Playwright WebKit | route walkthroughs | yes (`playwright-core` 1.63.0 in devDeps; WebKit installed per project memory) | — | Chromium (does not prove iPad) |
| Zero Trust Free plan, team domain `mark-fc5.cloudflareaccess.com`, One-time PIN | login | yes (Mark, 2026-11-29) | — | — |
| `sprinkles.marklummus.com` DNS | Custom Domain | **no: blocked by an existing CNAME** | — | None; Mark deletes it |
| Cloudflare API token, Keychain items | deploy | no | — | None; Mark's step |
| Network egress from the sandbox to `*.workers.dev` | local probing | not available here (curl to a workers.dev name returned nothing) | — | The probe runs on Mark's machine at deploy time |

**Missing dependencies with no fallback:** the CNAME removal, the Access application, the token and Keychain items (all Mark).
**Missing dependencies with fallback:** none.

## Validation (local versus Mark-only)

Nyquist validation is off in this project; this is the plain map the planner and verifier need.

### Test framework
| Property | Value |
|----------|-------|
| Framework | Vitest 5.0.0, node environment by default (`app/vitest.config.js`) |
| Quick run | `npm --prefix app test -- worker scripts tests/hosting-repo` |
| Full suite | `npm --prefix app test` |

### What the executor proves locally
| Criterion / req | Check | How |
|---|---|---|
| HOST-03 routes and 404s | Worker rule | `app/worker/index.test.js` (fake ASSETS) plus one scripted `wrangler dev` run against a fresh `app/dist` replaying the measured table (including `Sec-Fetch-Mode: navigate` on a missing file); `/privacy` and a nested route return the app with `Accept: text/html` |
| HOST-03 in a real browser | Cold load of `/privacy` and `/notebook/...` served by `wrangler dev` in Playwright WebKit | one scripted walk, not in the suite |
| HOST-01/02/04 config | `workers_dev === false`, `preview_urls === false`, one `custom_domain` route, `assets.run_worker_first === true`, no `not_found_handling`, no `vars` | `app/tests/hosting-repo.test.js` parsing `wrangler.jsonc` |
| HOST-05 | `.gitignore` lists `.dev.vars*`, `.env*`, `.wrangler/`; `git ls-files` has no `.env*` or `.dev.vars*`; `app/src` has no `VITE_` use; dist JS holds no token-shaped string | repo test + `scanDist` |
| POLICY-02 (source) | `dist/index.html` and built CSS reference only same-origin paths; every `/assets/...` it names exists; app source has no `fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource` (the built bundle has one `fetch(` from Vite's module-preload polyfill, same-origin, so scan the source, not the bundle) | `scanDist` + a source scan test |
| D-09, D-10 logic | gate parser and `classifyOutside` against canned responses (302 to team host, 2xx, error page, fingerprint in body, ENOTFOUND) | `deploy-checks.test.mjs` |
| `wrangler.jsonc` validity | `npx wrangler deploy --dry-run --outdir <tmp>` from `app/` | prints `env.ASSETS  Assets`, exits 0; offline, no token |
| POLICY-01 / library | Steps and amended Reading layout under the existing library tests; scan test passes on the new page; page conformance = board and built page side by side in WebKit at 1366 | existing suites + Playwright |

### What only Mark can confirm (check rows; one numbered step per line; end-of-phase)
- Before first deploy: the CNAME is gone; the Access application and rule exist; the Configuration Rule exists; token and Keychain items exist (a `look`/`todo` row set; the orchestrator writes the rows, not the executor).
- After first deploy, on the Mac: open the address signed out and get the login (not the app); request a code, type it, land on Home; an off-list email gets no code; open DevTools Network and confirm the only hosts are `sprinkles.marklummus.com` (no `static.cloudflareinsights.com`, no `/cdn-cgi/rum`, no `/cdn-cgi/challenge-platform`); View Source shows no extra `<script>`; response header on the page shows `no-transform`. This is the only proof of POLICY-02 on the served page because curl cannot pass the login.
- On the iPad and iPhone: sign in with the typed code, reload a nested route, open `/privacy` from Home (Tab-walk the page and the Home link on the iPad; the Home link is a new tab stop). Walk each step in WebKit first, per the project rule.
- `www.marklummus.com` still looks as before; Mark's Web Analytics for it still reports.
- D-01 practice run of the removal checklist (Mark's, once), including the iPad path Apple does not fully describe.
- Run `npm --prefix app run deploy` a second time with nothing changed: gates pass and the outside check passes again (shows a redeploy keeps `workers_dev` and previews off).

## Security Domain

`security_enforcement` is on (ASVS level 1, block on high).

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | Cloudflare Access One-time PIN, Emails allow rule; no auth code in the app |
| V3 Session Management | yes | Access session 1 month, per device; revocation from Zero Trust Users page (SIGN-06 later) |
| V4 Access Control | yes | Access deny-by-default; Emails selector only (never Login Methods); all other addresses switched off |
| V5 Input Validation | limited | The Worker reads only method, path and `Accept`; no body is parsed |
| V6 Cryptography | no own crypto | TLS and the Access JWT are Cloudflare's |
| V14 Configuration | yes | No secrets in repo or bundle; `.gitignore`; Keychain token; pinned wrangler; telemetry off for the deploy child |

### Known Threat Patterns for this stack
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| App reachable on workers.dev, a version URL or an unprotected host | Information disclosure | `workers_dev:false`, `preview_urls:false` in committed config; post-deploy outside check on every deploy |
| One-time PIN as an Include selector | Elevation of privilege | Emails selector only |
| Token leaked via shell history, `ps`, a file or CI logs | Information disclosure | Keychain, prompted entry, token only in the wrangler child's `env`, argument arrays, no shell |
| Over-wide API token | Elevation of privilege | Account-owned token, one account, one zone; Editor scoped to the Worker after first deploy; expiry |
| Mail scanner consumes a login link | Denial of service | Typed code, not a link (Pitfall 18) |
| Stale HTML shell requests a removed hashed file and gets HTML | Tampering/DoS | 404 for files, tested |
| Third-party script injected by the zone | Information disclosure (a request to a third party) | `no-transform`, Configuration Rule, Mark's Network-tab check |
| Deploying unreviewed code | Tampering | D-09 gates, deploy only from clean `main` equal to `origin/main` |

## Sources

### Primary (HIGH confidence)
- This machine, this session: `wrangler@4.169.0` in a scratch install, `wrangler dev` runs of four configs against a copy of `app/dist`, `wrangler deploy --dry-run`, `wrangler versions list --help`; `security` add/find/delete round-trip with a throwaway item; Node `fetch` `redirect:'manual'`; `dig` and `curl` against `sprinkles.marklummus.com`; `npm view wrangler`.
- https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/ (navigation requests, `run_worker_first`, wrangler 4.20 requirement)
- https://developers.cloudflare.com/workers/static-assets/binding/ (`run_worker_first` boolean/array, negative patterns, 100-entry limit)
- https://developers.cloudflare.com/workers/configuration/routing/custom-domains/ (`custom_domain: true`, auto DNS and certificate, existing CNAME blocks it)
- https://developers.cloudflare.com/workers/configuration/routing/workers-dev/ and /workers/configuration/previews/ (`workers_dev`, `preview_urls`, redeploy behaviour, Version URL format)
- https://developers.cloudflare.com/workers/configuration/cloudflare-access/ (hostname-based versus Worker-level Access, ordering, static-assets caveat)
- https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/ and /access-controls/policies/ (steps, deny-by-default, Emails and Login Methods selectors)
- https://developers.cloudflare.com/workers/authorization/ and /authorization/workers/ (Admin to create, Editor to deploy, Workers Routes Write per zone, account-owned token)
- https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/ and /workers/wrangler/system-environment-variables/ (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `WRANGLER_SEND_METRICS`)
- https://developers.cloudflare.com/rules/configuration-rules/ and /settings/ (Free plan 10 rules; `disable_rum`, `email_obfuscation`, `disable_zaraz`, `rocket_loader`, `response_body_buffering`)
- https://developers.cloudflare.com/bots/get-started/bot-fight-mode/ and /bots/additional-configurations/javascript-detections/ (cannot be disabled or skipped; `no-transform` stops injection; `/cdn-cgi/challenge-platform/`)
- https://developers.cloudflare.com/web-analytics/get-started/ (auto-injection; `no-transform`)
- https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/ (`email-decode.min.js`; per-host via configuration rule)
- https://developers.cloudflare.com/cloudflare-one/insights/logs/ and /logs/audit-logs/ (Access log fields, 24 hours on Free)
- https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/ (cookies and durations)
- https://developers.cloudflare.com/workers/static-assets/headers/ (`_headers` scope)
- https://developers.cloudflare.com/workers/platform/limits/ (Free: 100,000 requests/day)
- https://developers.cloudflare.com/api/resources/workers/subresources/scripts/subresources/subdomain/methods/get/ and /subdomains/methods/get/ (the optional API read)
- npm registry: `wrangler` 4.169.0 and 4.169.1 publish dates, dependencies, maintainer, repository.
- Repository files read this session: `14-CONTEXT.md`, `.planning/notes/2026-11-30-p14-policy-facts.md`, `.planning/sketches/019-policy-page/README.md`, the policy board text, `.planning/sketches/018-control-library/CONTRACT.md` §6, `.planning/research/PITFALLS.md` (Pitfalls 5, 18, 20), `app/package.json`, `app/vite.config.js`, `app/vitest.config.js`, `app/index.html`, `app/src/ui/library/ReadingLayout.{jsx,css}`, `TextLink.jsx`, `Body.jsx`, `app/src/ui/ComponentsPage.jsx`, `app/src/domain/id.js`, root `.gitignore`.

### Secondary (MEDIUM confidence)
- https://blog.cloudflare.com/workers-protected-by-access/ and changelog 2026-08-14 (Worker-level Access covers custom domains; account-wide default)
- Search summaries for the unauthenticated Access response (302) and the "Edit Cloudflare Workers" template contents.

### Tertiary (LOW confidence)
- None used for a recommendation without a flag (see Assumptions Log).

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH. One package, tested here; SUS flag is about release age only.
- Architecture (routing, config, deploy script, Keychain): HIGH for behaviour under `wrangler dev` and offline `deploy --dry-run`; MEDIUM that the edge behaves identically (the post-deploy check and Mark's checks close it).
- Access and token permissions: MEDIUM (docs read; exact token permission names and the 302 shape are confirmed only at first deploy).
- Zone injection (POLICY-02): MEDIUM. Documented levers exist; their effect on a Worker response is unverified until Mark's Network-tab check.
- Pitfalls: HIGH for 1 and 2 (observed here), MEDIUM for the rest.

**Research date:** 2026-11-30
**Valid until:** 2026-12-07 for wrangler version and Cloudflare dashboard wording (fast-moving); the routing measurements hold until the compatibility date or wrangler's asset handling changes.
