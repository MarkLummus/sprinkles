---
phase: 14-the-hosted-address-behind-the-login
reviewed: 2026-12-01T23:50:00Z
depth: standard
files_reviewed: 25
files_reviewed_list:
  - .gitignore
  - app/package.json
  - app/wrangler.jsonc
  - app/worker/index.js
  - app/worker/index.test.js
  - app/scripts/deploy.mjs
  - app/scripts/deploy-checks.mjs
  - app/scripts/deploy.test.mjs
  - app/scripts/deploy-checks.test.mjs
  - app/tests/hosting-repo.test.js
  - app/tests/components-ring.test.js
  - app/src/router.jsx
  - app/src/ui/PrivacyPage.jsx
  - app/src/ui/PrivacyPage.test.jsx
  - app/src/ui/RecipeList.jsx
  - app/src/ui/RecipeList.test.jsx
  - app/src/styles/home.css
  - app/src/styles/home.test.js
  - app/src/ui/ComponentsPieces.jsx
  - app/src/ui/ComponentsPage.test.jsx
  - app/src/ui/library/Steps.jsx
  - app/src/ui/library/Steps.css
  - app/src/ui/library/Steps.test.jsx
  - app/src/ui/library/ReadingLayout.css
  - app/src/ui/library/pieces.test.jsx
findings:
  critical: 0
  warning: 4
  info: 5
  total: 9
  necessity: 2
status: issues_found
---

# Phase 14: Code Review Report

**Reviewed:** 2026-12-01T23:50:00Z
**Depth:** standard
**Files Reviewed:** 25
**Status:** issues_found

## Summary

I read the 25 files in the phase-14 diff and ran the vitest suite once: 155 files and 5355 tests passed. I did not run the deploy, wrangler against Cloudflare, or any `security ... -w` call. I did not read `deploy-checks.test.mjs`, `PrivacyPage.test.jsx`, `home.test.js` or `ComponentsPage.test.jsx` in full. I read `deploy.test.mjs` for the gate, token-env, recheck and real-git sections.

The token handling holds up. The token is read only after the suite and the build have run, so neither sees it. It is trimmed and never logged. It sits only in the `env` option of the `wrangler versions list` and `wrangler deploy` children. `childEnv` strips every `CLOUDFLARE_*` and `CF_*` key from the parent, so a base-URL override cannot redirect the token. The dist is scanned for the token and account-id values before upload. The staged-digest recheck, the clean, main and origin gates, and the exit-code split all work as written. I found no Critical issue.

I found four warnings. One is a silent no-op: the deploy's main-module guard can exit 0 without doing anything. One is a false-pass path in the outside check. The other two are the policy page's present-tense claims and a test that couples its result to the default config.

## Warnings

### WR-01: The main-module guard makes `deploy` a silent exit 0 when the repo path contains a symlink

**File:** `app/scripts/deploy.mjs:414`
**Issue:** The guard compares `import.meta.url` with `pathToFileURL(process.argv[1]).href`. Node resolves the entry module to its real path for `import.meta.url`, but `process.argv[1]` is only made absolute and is not passed through realpath. If the checkout is reached through a symlinked directory, the two differ, `runDeploy()` is never called, and `npm --prefix app run deploy` prints nothing and exits 0. A deploy command that reports success without running a single gate is the worst failure mode for this script. I reproduced the mismatch with a symlinked directory in the scratchpad: the real path printed RUNS and the symlinked path printed SILENT. The repo path today (`/Users/mark/Documents/projects/sprinkles`) resolves to itself, so it works now. A moved or aliased checkout would break it without any message.
**Fix:**
```js
import { realpathSync } from 'node:fs';
const isMain = process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href;
if (isMain) runDeploy().then((code) => process.exit(code));
```
Alternatively, drop the guard and move the entry call into a separate `bin` file, so the module never has to detect "am I main".

### WR-02: `ENOTFOUND` counts as proof that workers.dev and the version addresses are closed

**File:** `app/scripts/deploy-checks.mjs:97`
**Issue:** For `kind: 'other'`, `if (error === 'ENOTFOUND') return pass();` passes the alternates gate (before upload) and the post-upload check on a failed DNS lookup. The account has a workers.dev subdomain, so `sprinkles.<sub>.workers.dev` and every `<id8>-sprinkles.<sub>.workers.dev` normally resolve. I cannot show from the repo that Cloudflare answers NXDOMAIN for a disabled address. A local resolver failure is indistinguishable from "no such host": a blocking resolver (Pi-hole or a filtering DNS service), a captive network, or a flaky resolver. On such a network the one gate that exists to prove the app is never open on workers.dev (HOST-04) reports a pass. The pre-upload alternates gate only requests these `other` addresses. If wrangler can still reach the API and only `*.workers.dev` is filtered, the gate passes with nothing proven. The main-host probes do not cover this, because they fail on any DNS error.
**Fix:** Do not treat a lookup failure as closed. Pass only a 404/410 without the app, or the login redirect. If a no-such-host answer from Cloudflare is expected, record the observed answer from Mark's reading and match that exact shape. Otherwise remove the `ENOTFOUND` line and the fake-fetch default in `deploy.test.mjs:138-140` that depends on it.

### WR-03: The privacy page states the not-yet-built central copy and sign-in rules as present fact

**File:** `app/src/ui/PrivacyPage.jsx:36-38, 54-55, 60-63`
**Issue:** The page says that today "Sprinkles sends two things: your sign-in and your recipes". It says the recipes "go to one central copy", that the copy is "a database at the hosting service" restorable for 7 days, and that "each person sees only their own records". `app/worker/index.js` is a static-asset fronting Worker with no `/api` branch, no D1 binding and no per-user logic (its own header says "Phase 16 adds its /api branch"). `app/wrangler.jsonc` binds no database. The hosting policy is therefore a statement about a future system. A reader who finds the page today, and the Access-only deployment it fronts, is told data leaves the device and sits in a central database when nothing does. The step "If there is no Sprinkles database, skip this step" shows the author knew. I note the copy was approved by Mark on 2026-11-30 (D-14), so this is an accuracy and sequencing decision to confirm, not an implementation slip. The "Changes" section promises the page "changes before Sprinkles sends anything it does not name here"; it does not promise the reverse.
**Fix:** Either scope the sync paragraphs to the phase that ships them, or say plainly what is true now (nothing but the sign-in leaves the device) and add the central-copy text with the phase that adds `/api`. If Mark wants the full text now, record that as an explicit decision so the page is not later mistaken for a description of shipped behaviour.

### WR-04: A test's title and assertion depend on the default config, and it would fail for the account that is actually deployed

**File:** `app/scripts/deploy.test.mjs:366-383`
**Issue:** "the token and account id are only in the env of the wrangler deploy spawn" asserts `holdsToken === (label === 'deploy')` for every child. It passes only because `makeRun()` defaults to `workersDevSubdomain: null`, so no `versions` call is made. The real constant is now a string, and with a subdomain the code (correctly) hands the token to `wrangler versions list` as well. The test at line 190 asserts exactly that. The two tests disagree about which children hold the token. The weaker one protects nothing for the production path, and it would turn red the moment someone runs it with `ACCT`. The deploy's header comment ("only ... the env option of wrangler's child process") has the same narrowness.
**Fix:** Run this case with `config: ACCT` and assert the holders are exactly the wrangler children (`versions` and `deploy`) and no `npm`, `git`, `security` or stage call. Reword the title and the header comment to "wrangler's child processes".

## Info

### IN-01: The `recorded` gate can no longer fail

**File:** `app/scripts/deploy.mjs:184-187`
**Category:** necessity
**Issue:** The gate refuses when `workersDevSubdomain === undefined` and points to "plan 14-06 records it in deploy-checks.mjs". `WORKERS_DEV_SUBDOMAIN` is now a committed string constant (`deploy-checks.mjs:10`), and `runDeploy` takes it from there unless a test overrides it. Production cannot reach the refusal. The only things that exercise it are `deploy.test.mjs:291` and a stale plan reference. This is a placeholder guard for a state the repo has left. Evidence: the constant is defined at `deploy-checks.mjs:10` and `d.config` is built from it at `deploy.mjs:114`.
**Fix:** Remove the gate and its test row. If the tri-state (`string | null`) is still wanted, keep the `typeof subdomain` branches and drop only the `undefined` check.

### IN-02: The shell-env gate repeats what `childEnv` already guarantees

**File:** `app/scripts/deploy.mjs:176-181` and `app/scripts/deploy-checks.mjs:204-214`
**Category:** necessity
**Issue:** `childEnv` deletes every `CLOUDFLARE_*` and `CF_*` key before wrangler is spawned, so a token in the shell can never reach wrangler. The gate then refuses the run when one is set. It is defensible as the D-11 "no token in a shell profile" policy and I left it at Info for that reason. It does not guard against any state the child env permits. A one-line comment saying it is policy rather than protection would stop a later reader trusting it as the real defence. The real defence is the strip.
**Fix:** Keep it, and say in the comment that it enforces D-11 rather than shields wrangler.

### IN-03: `childEnv` hands wrangler the whole parent environment

**File:** `app/scripts/deploy-checks.mjs:204-214`
**Issue:** Only `CLOUDFLARE_*` and `CF_*` are removed. Any other secret in Mark's shell (`GITHUB_TOKEN`, `NPM_TOKEN`, cloud credentials) goes to wrangler and to whatever it runs. A narrow allow-list (`PATH`, `HOME`, `TMPDIR`, `LANG`, `TERM`, proxy and CA variables, `NODE_*`) would keep the Keychain token the only secret in that process. Wrangler is a pinned devDependency, so the exposure is small.
**Fix:** Build `env` from a named allow-list and add the three wrangler keys. Add a test with a planted `FAKE_SECRET` in the parent env.

### IN-04: `hosting-repo.test.js` parses `wrangler.jsonc` with `JSON.parse`

**File:** `app/tests/hosting-repo.test.js:90`
**Issue:** `.jsonc` allows comments and trailing commas. The first comment added to `wrangler.jsonc` makes `JSON.parse` throw at describe time, and the whole config suite fails with a syntax error instead of an assertion. The sentence "holds exactly the approved keys" turns into a parse failure the next time someone documents a key.
**Fix:** Strip `//` and `/* */` comments, and trailing commas, before parsing, or use wrangler's own `unstable_readConfig`.

### IN-05: The worker tests send a `sec-fetch-mode` header the Worker never reads

**File:** `app/worker/index.test.js:31`
**Issue:** `NAV` includes `'sec-fetch-mode': 'navigate'`, and the comments and test names read as if navigation intent were checked. `worker/index.js` reads only the method, the path and Accept. The header proves nothing, and a reader could assume the Worker distinguishes navigations from fetches.
**Fix:** Drop the header, or rename `NAV` to `PAGE_WITH_DOTTED_ID` so the tests do not imply a navigation check the Worker does not make.

---

_Reviewed: 2026-12-01T23:50:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
