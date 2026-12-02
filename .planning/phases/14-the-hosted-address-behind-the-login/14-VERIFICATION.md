---
phase: 14-the-hosted-address-behind-the-login
verified: 2026-12-02T04:50:00Z
status: human_needed
score: 4/6 must-haves verified
covered_files:
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-01-PLAN.md"
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-01-SUMMARY.md"
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-02-PLAN.md"
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-02-SUMMARY.md"
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-03-PLAN.md"
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-03-SUMMARY.md"
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-04-PLAN.md"
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-04-SUMMARY.md"
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-05-PLAN.md"
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-05-SUMMARY.md"
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-06-PLAN.md"
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-06-SUMMARY.md"
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-07-PLAN.md"
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-07-SUMMARY.md"
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-08-PLAN.md"
  - ".planning/phases/14-the-hosted-address-behind-the-login/14-08-SUMMARY.md"
  - "app/scripts/deploy-checks.mjs"
  - "app/scripts/deploy.mjs"
  - "app/src/router.jsx"
  - "app/src/ui/PrivacyPage.jsx"
  - "app/src/ui/RecipeList.jsx"
  - "app/src/ui/library/Steps.jsx"
  - "app/worker/index.js"
  - "app/wrangler.jsonc"
covered_digest: "v4:sha256:dade0670a95bc6b1447eb169a44543ec745d317a78c5205738c770fab956df1b"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Sign in on the Mac, the iPad and the iPhone (rows check-p14-mac-sign-in, check-p14-ipad-sign-in, check-p14-iphone-sign-in)"
    expected: "Cloudflare's sign-in page naming Sprinkles, a code arrives by email, Home shows with the seeded recipes; a recipe reloads to itself; /assets/nope.js is not Sprinkles"
    why_human: "The sign-in and the emailed code exist only at the hosted address and in Mark's inbox; no cookie-less probe can pass them (SIGN-01, HOST-01 device half)"
  - test: "An email off the allow list gets no working code (row check-p14-off-list-emails)"
    expected: "No code for an empty entry, a +test address or another address; a code for his own email"
    why_human: "Only Cloudflare Access and Mark's mail can show whether a code was sent (SIGN-01 edges)"
  - test: "The served page loads nothing third-party and carries no Cloudflare injection (step 4 to 6 of check-p14-mac-sign-in)"
    expected: "Network shows only sprinkles.marklummus.com requests (plus /cdn-cgi/access/ for the sign-in); no cloudflareinsights.com, /cdn-cgi/rum, /cdn-cgi/challenge-platform or email-decode.min.js; the page response carries no-transform; page source holds one script"
    why_human: "Nothing outside the sign-in can read the served page; the zone's Configuration Rule can only be seen working from behind the login (POLICY-02 served-page half)"
  - test: "The portfolio at www.marklummus.com is unchanged (row check-p14-portfolio-unchanged)"
    expected: "It looks as before and Web Analytics still counts today's visits"
    why_human: "Visual and dashboard reading. The executor only saw www answer 200"
  - test: "Narrow the deploy token and redeploy (row run-p14-narrow-token-and-redeploy)"
    expected: "Dashboard shows workers.dev and Version URLs Disabled; redeploy with the narrower token ends DEPLOY PASS. Closes T-14-24 (medium, non-blocking)"
    why_human: "Dashboard reading and Mark's own Keychain write; the verifier must not touch either"
  - test: "Practise the policy's three removal steps once (row check-p14-removal-practice)"
    expected: "Each device shows the sign-in page after the revoke; no Sprinkles D1 database exists; a fresh seeded copy after a new sign-in; the page's words match the screens"
    why_human: "Acts at Cloudflare and in each device's settings"
---

# Phase 14: The hosted address behind the login Verification Report

**Phase Goal:** Mark finds Sprinkles at one address, `sprinkles.marklummus.com`, from the Mac, the iPad and the iPhone, behind a login that only his email passes, and can read the privacy and network policy in the app from the first deploy. Each device still keeps its own data; nothing syncs yet
**Verified:** 2026-12-02T04:50:00Z
**Status:** human_needed
**Re-verification:** No, initial verification

## Summary

Nothing in the code or the record contradicts the goal. The hosting files, the Worker, the deploy command and the policy page exist, are substantive and are wired, and the live address behaves as the deploy record says. What is left is what only Mark's devices, his inbox and the Cloudflare dashboard can show: the sign-in itself, the off-list email, the served page's lack of injection, the portfolio, the narrower token and the removal practice. These are the seven open rows on Mark's List. They are human verification, not gaps.

Evidence I gathered myself (SUMMARY claims were not taken as evidence):

- `git diff --stat fb0736f1 HEAD -- app/` is empty, so the code on main is the code the first deploy ran from (fb0736f1). `git status --porcelain -- app` is empty.
- No-cookie curl from this machine, 2026-12-02: `https://sprinkles.marklummus.com/`, `/privacy` and `/assets/nope.js` each answer 302 to `mark-fc5.cloudflareaccess.com/cdn-cgi/access/login/sprinkles.marklummus.com`; `http://` answers 301 to https; `https://sprinkles.mark-fc5.workers.dev/` answers 404; the three version addresses (`b81f7e99`, `e7934ae6`, `3d0b6bda`) each answer 404; `/assets/index-DJ0bWYJ9.js` answers 302 to the login; `www.marklummus.com` answers 200.
- `npx vitest run worker scripts src/ui/PrivacyPage.test.jsx` in `app/`: 5 files, 244 tests passed. The orchestrator and 14-REVIEW.md report the full suite at 155 files and 5355 tests passing; I did not rerun the whole suite.

## Goal Achievement

### Observable Truths

| #  | Truth (ROADMAP success criterion) | Status | Evidence |
| -- | --------------------------------- | ------ | -------- |
| 1  | SC1: Mark opens Sprinkles at the address from the Mac, iPad and iPhone and signs in with a one-time code; an off-list email does not get in; the portfolio is unchanged | ? UNCERTAIN (human) | Automated half holds: the address resolves and answers with the Access login redirect (curl above); Access application, One-time PIN, Emails rule and session were read back by Mark (14-dashboard-readings.md, "Mark's readings" and "Closed by plan 14-07"); `www` answers 200. The sign-in, the code, the off-list refusal and the portfolio's look need Mark: rows 1 to 5 |
| 2  | SC2: From outside the login every Cloudflare address for the app answers with the login or nothing; the login was in place before the first deploy | ✓ VERIFIED | Live curl: main 302 to login, workers.dev 404, three version addresses 404, asset path 302. `wrangler.jsonc` sets `workers_dev: false` and `preview_urls: false`. Login first: Mark's Access row was done and read back before any Worker existed (name did not resolve, 14-dashboard-readings.md); the placeholder upload (run 1) held one fixed page and no app, and the login was proven on it by a pinned no-cookie curl; the app uploaded only in run 3 after "GATE PASS alternates" |
| 3  | SC3: Reloading any app route directly shows that route; a missing file is reported as missing, never as the app page | ✓ VERIFIED | `app/worker/index.js`: `run_worker_first`, serves `/` only for a GET/HEAD with `Accept: text/html` on a path that names no file (`assets/`, `fonts/`, dotfiles, top-level file extensions); dotted record ids reload to their route. `app/worker/index.test.js` passes, including a sweep of every route in `router.jsx` with dotted ids and a sweep of `public/` folders. The served half (step 7 and 8 of the Mac row) is Mark's; the Worker's behavior was also walked in workerd by plan 14-03 |
| 4  | SC4: Hosted app is the build of `main` and changes only when Mark runs the one deploy command; no secret or env file in the repo; nothing secret in the bundle | ✓ VERIFIED | `app/scripts/deploy.mjs` gates in order: args (only `--placeholder`), main branch, clean tree, no tracked `.env*`/`.dev.vars*`, main equals origin/main, no token in shell, Keychain items present, suite, staged build from the gated commit, dist scan (policy marker present, no outside address, no Keychain value), alternates gate, recheck, deploy, outside check. No Cloudflare Git build in the config (`wrangler.jsonc` has no build keys). `.gitignore` lines 25 to 27 hold `.dev.vars*`, `.env*`, `.wrangler/`. `git ls-files` lists no env file. Grep of tracked `app/` and `app/dist` for token patterns (`cfut_`, `Bearer `, `CLOUDFLARE_API_TOKEN=`) finds nothing. `package.json` has no `VITE_` use; `tests/hosting-repo.test.js` enforces `envReads` and `networkCalls` rules. Deploy record: run 3 DEPLOY PASS, version `3d0b6bda`, from main fb0736f1 equal to origin/main |
| 5a | SC5 (policy half): The privacy and network policy, in plain words, can be read in the app from the first deploy and says what is sent, where it is kept, who can read it and how everything is removed | ✓ VERIFIED | `app/src/ui/PrivacyPage.jsx` at `/privacy` (`router.jsx:175`), reached by a foot link on Home (`RecipeList.jsx:67`). Sections: What is sent, When Sprinkles sends, What stays on this device, Where it is kept, Who can read it, How to remove everything (three numbered Steps), What Sprinkles never does, Changes. Built only from library pieces. Included in the deployed build (the deploy's dist scan fails without the policy marker `Signing in leaves cookies in the browser`, and `dist/assets/index-DJ0bWYJ9.js` holds the page). Mark approved the board 2026-11-30 (ROADMAP design gate). Page behind the login, so first read on a device is row 3 |
| 5b | SC5 (no-third-party half): The hosted page loads no third-party script, font, analytics or error reporter, including anything Cloudflare could add | ? UNCERTAIN (human) | Code half holds: `dist/index.html` has one module script and one stylesheet, both same-origin; no network API call under `app/src` (grep for `fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource` finds none outside tests); the only `http` string in `src` styles is a font source comment; the font is bundled (`dist/fonts/caveat-regular.woff2`); the deploy's dist scan names no outside address. The Worker adds `Cache-Control: no-transform` to every HTML answer, and Mark saved the per-host Configuration Rule (Disable Zaraz offered: yes) with Bot Fight Mode off. Whether the zone injected anything into the served page can only be read from behind the login: Mac row steps 4 to 6 |
| 6  | Each device still keeps its own data; nothing syncs yet (goal clause) | ✓ VERIFIED | No network API under `app/src`; the Worker has no `/api` branch, no D1 or KV binding (`wrangler.jsonc` holds only name, main, date, two off switches, one route, assets). The app is the Phase 13 build plus the policy page and one foot link |

**Score:** 4/6 truths verified; 2 left to Mark (SC1, SC5b). 0 behavior-unverified (no truth here turns on a state transition or cancellation invariant).

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/wrangler.jsonc` | One custom domain, workers.dev and previews off, worker-first assets | ✓ VERIFIED | Matches the approved key set exactly; `tests/hosting-repo.test.js` pins it |
| `app/worker/index.js` | Route fallback for app routes, 404 for files, no-transform on HTML | ✓ VERIFIED | 50 lines, real logic, tests pass |
| `app/scripts/deploy.mjs`, `deploy-checks.mjs` | The one deploy command and its gates | ✓ VERIFIED | 416 and 221 lines; tests pass; used for three real runs |
| `app/src/ui/PrivacyPage.jsx` | The approved policy | ✓ VERIFIED | Real text, routed, linked from Home |
| `app/src/ui/library/Steps.jsx` (+ css, tests) | Library amendment (D-19) | ✓ VERIFIED | Present, used by the policy page's removal steps; UI review 19/20 |
| `.gitignore` env lines | `.dev.vars*`, `.env*` | ✓ VERIFIED | Lines 25 to 27 |
| `wrangler` 4.169.0 pinned | devDependency | ✓ VERIFIED | `app/package.json` |
| Device-check rows | Seven rows on Mark's List | ? Not read | `14-device-checks.md` holds the seven texts; the orchestrator states the rows are written. I did not read the List itself |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `router.jsx` | `PrivacyPage` | route `/privacy` | WIRED | line 175 |
| `RecipeList.jsx` | `/privacy` | `TextLink` foot link | WIRED | line 67 |
| `wrangler.jsonc` assets | `worker/index.js` `env.ASSETS` | `run_worker_first`, binding `ASSETS` | WIRED | |
| `deploy.mjs` | `deploy-checks.mjs` | named imports, `WORKERS_DEV_SUBDOMAIN = 'mark-fc5'` | WIRED | recorded gate passes |
| Access application | `sprinkles.marklummus.com` | Cloudflare dashboard | WIRED (from outside) | 302 to team host on every path tried |

### Data-Flow Trace (Level 4)

Not applicable: the policy page renders static prose, and no hosting file renders dynamic data.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Main host answers the login | `curl` no cookie, `/`, `/privacy`, `/assets/nope.js` | 302 to `mark-fc5.cloudflareaccess.com` | ✓ PASS |
| http goes to https | `curl http://sprinkles.marklummus.com/` | 301 to https | ✓ PASS |
| workers.dev closed | `curl https://sprinkles.mark-fc5.workers.dev/` | 404 | ✓ PASS |
| Version addresses closed | `curl` for `b81f7e99`, `e7934ae6`, `3d0b6bda` | 404 each | ✓ PASS |
| Worker, deploy and policy tests | `npx vitest run worker scripts src/ui/PrivacyPage.test.jsx` | 244 passed | ✓ PASS |
| app/ unchanged since the deployed commit | `git diff --stat fb0736f1 HEAD -- app/` | empty | ✓ PASS |

### Probe Execution

SKIPPED: no probe scripts are declared in the plans (`scripts/*/tests/probe-*.sh` does not exist for this phase).

### Requirements Coverage

Every ID in the plans' frontmatter `requirements:` appears in REQUIREMENTS.md, and each of the eight Phase 14 IDs is claimed by at least one plan. No orphaned requirement.

| Requirement | Source Plans | Description | Status | Evidence |
| ----------- | ------------ | ----------- | ------ | -------- |
| HOST-01 | 14-03, 14-05, 14-06, 14-07 | One fixed HTTPS address from Mac, iPad, iPhone; portfolio untouched | ? NEEDS HUMAN | Address exists and resolves, answers with the login. The three-device opening and the portfolio check are rows 1 to 5. REQUIREMENTS.md keeps it Pending: correct |
| HOST-02 | 14-04, 14-07, 14-08 | Hosted app is the build of `main`, changes only on Mark's deploy command | ✓ SATISFIED | `deploy.mjs` gates; no Git build; deploy record |
| HOST-03 | 14-03, 14-06 | Reload any route works; missing file is missing | ✓ SATISFIED | Worker and its tests |
| HOST-04 | 14-03 to 14-08 | No Cloudflare address returns the app unsigned; login exists before first deploy | ✓ SATISFIED | Live curl; config; placeholder-first deploy and alternates gate. Token narrowing (T-14-24) is a hardening follow-up, not part of the requirement's wording |
| HOST-05 | 14-03, 14-04 | No secret or env file committed; none in the bundle | ✓ SATISFIED | `.gitignore`, `git ls-files`, token grep, dist scan |
| SIGN-01 | 14-05, 14-06, 14-07 | One-time code by email; only an allow-listed email gets in | ? NEEDS HUMAN | Access configuration read back by Mark; behavior seen only in rows 1 to 3. Pending: correct |
| POLICY-01 | 14-01, 14-02, 14-04, 14-06, 14-07 | Plain-words policy readable in the app, approved, before the first network request | ✓ SATISFIED | `PrivacyPage.jsx`, route, Home link, deploy dist gate |
| POLICY-02 | 14-03 to 14-07 | Hosted app loads no third-party script, font, analytics or error reporter | ? NEEDS HUMAN | Code half verified; served-page half is Mac row steps 4 to 6. Pending: correct |

### Anti-Patterns Found

No `TBD`, `FIXME` or `XXX` marker in any file the phase changed. The only `PLACEHOLDER` hit is the deliberate `PLACEHOLDER_HTML` constant of the placeholder deploy. No stub, empty handler or hollow prop found.

Findings from 14-REVIEW.md (0 critical, 4 warnings, 5 info; all disposition `open`) were read and judged against the goal. None blocks it:

| Finding | Severity | Judgment |
| ------- | -------- | -------- |
| WR-01 `deploy` exits 0 silently when the checkout path holds a symlink | ⚠️ Warning | Does not affect the three runs already made. A silent no-op is a real fault for later deploys; triage it |
| WR-02 `ENOTFOUND` counts as closed for workers.dev and version addresses | ⚠️ Warning | Real answers on the deployed runs were 404, not ENOTFOUND, and my own curl confirms 404. The weakness concerns future runs; triage it |
| WR-03 Policy states the central copy and per-person records as present fact | ⚠️ Warning | Intentional per the ROADMAP note ("the policy covers what all of v2.1 sends ... published once, before any of it") and approved by Mark's board. Mark should confirm he accepts the page reading as present tense before Phase 16 exists |
| WR-04 A test depends on the default config | ⚠️ Warning | Test quality only |
| IN-01 to IN-05 | ℹ️ Info | Necessity and test-hygiene notes; none affects behavior |

### Human Verification Required

Seven rows are open on Mark's List (listed in `14-device-checks.md` and `14-07-SUMMARY.md`). In order:

### 1. check-p14-mac-sign-in
**Test:** Open a Private Safari window at sprinkles.marklummus.com, sign in with a code, inspect Network, headers and page source, reload a recipe, request `/assets/nope.js`.
**Expected:** Sign-in page naming Sprinkles; Home with seeded recipes; only same-host requests (no cloudflareinsights.com, `/cdn-cgi/rum`, `/cdn-cgi/challenge-platform`, `email-decode.min.js`); `no-transform` on the page; one script; the recipe reloads; `/assets/nope.js` is not Sprinkles.
**Why human:** Sign-in and the served page exist only behind Cloudflare Access.

### 2. check-p14-off-list-emails
**Test:** Ask for a code with an empty entry, a `+test` variant and another address, then with his own email.
**Expected:** No code for the first three; a code for his own.
**Why human:** Only Access and his inbox show it.

### 3. check-p14-ipad-sign-in
**Test:** Sign in on the iPad, Tab from "Tasted" to the policy link, open the policy, reload it and a recipe.
**Expected:** As the row's Expects.
**Why human:** Device, keyboard and hosted address.

### 4. check-p14-iphone-sign-in
**Test:** Sign in on the iPhone.
**Expected:** Sign-in page, then Home with seeded recipes.
**Why human:** Device.

### 5. check-p14-portfolio-unchanged
**Test:** Open www.marklummus.com and its Web Analytics.
**Expected:** Looks as before and still counts visits.
**Why human:** Visual and dashboard.

### 6. run-p14-narrow-token-and-redeploy
**Test:** Read the Domains & Routes switches, narrow the token, replace the Keychain item, delete the old token, redeploy.
**Expected:** Switches Disabled; redeploy ends DEPLOY PASS. Closes T-14-24.
**Why human:** Dashboard and Mark's own Keychain write.

### 7. check-p14-removal-practice
**Test:** Practise the policy's three removal steps once, last, because it signs every device out.
**Expected:** As the row's Expects, and the page's words match the screens.
**Why human:** Acts at Cloudflare and on each device.

### Gaps Summary

No gaps. Every must-have that code, tests or an outside probe can show is shown. The two truths left uncertain (SC1 and SC5b) and the three requirements still marked Pending (HOST-01, SIGN-01, POLICY-02) wait only on Mark's device and dashboard checks, as the orchestrator's brief and REQUIREMENTS.md both say. After Mark reports rows 1 to 5 as passed, those three requirements can be marked complete; row 6 closes T-14-24, and row 7 is the removal practice D-01 asks for.

Notes for the orchestrator, none blocking:

- ROADMAP.md still shows Phase 14 as `[ ]` with "8/8 plans executed"; its status is the orchestrator's to set after the rows land.
- 14-REVIEW-DISPOSITION.md has nine findings at `open`; WR-01 and WR-02 are worth a triage before the next deploy (Phase 15 will deploy again).
- I did not read Mark's List itself, so I cannot confirm from here that the seven rows are on it; `14-device-checks.md` holds their texts.
- I ran no deploy, no wrangler against Cloudflare and no Keychain read, and wrote no email address, token or account id.

---

_Verified: 2026-12-02T04:50:00Z_
_Verifier: Claude (gsd-verifier)_
