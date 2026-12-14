---
phase: "16"
slug: "the-central-store-and-each-device-s-first-copy"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-14"
---

# Phase 16 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

The register was authored at plan time (all 20 plans carry a threat model). The auditor verified each planned mitigation against the implementation at ASVS level 1, with `block_on: high`; it did not scan for new threats. Hosted evidence (the outside and inside checks, the deploy) is taken from `16-RECORD.md`: the auditor may not reach the hosted site or the Cloudflare account. Nothing here is device-verified.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Browser to the hosted address | Cloudflare Access sits in front of every path; the Worker checks the Access token itself on `/api` | a maker's records (recipes, versions, batches), the sign-in token |
| Worker to D1 | every records statement binds the maker from the verified token | a maker's records |
| App to the central store | one module (`app/src/central/client.js`), same-origin `/api/` only | the whole copy, read only in this phase |
| Service worker to network | `/api` and sign-in navigations always go to the network, never the cache | sign-in redirects, API answers |
| Terminal to the Cloudflare account | `deploy.mjs` and `cf.mjs`, token from the Keychain only | the API token (never printed or written), D1 reads |
| Repository (public) to the world | records and rows carry no email, account id or token | the D1 database id and Access AUD tag (not secrets, by decision) |
| LAN dev entry | `app/worker-dev`, private addresses only, never staged or deployed | the seed only, under two test identities |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-16-01 | Information disclosure | 16-device-checks.md, 16-RECORD.md | medium | mitigate | 16-row-check.mjs:98-100 refuses an email, a 32-hex run and CLOUDFLARE_API_TOKEN (ROWS PASS 13 rows); a grep of 16-RECORD.md and 16-device-checks.md finds no email, no 32-hex run, no token and no team host (plans: 16-01) | closed |
| T-16-02 | Repudiation | D16 approval | low | accept | Accepted in 16-01-PLAN threat table; 16-RECORD.md:7 holds Mark's answer and resolvedAt (plans: 16-01) | closed |
| T-16-03 | Tampering | lockfile drift | medium | mitigate | Re-checked: 38c7c158 to HEAD lockfile, 0 entries moved or removed, 4 added; 64f38820 is the only Phase 16 commit touching app/package*.json; deploy.mjs:306-321 PACKAGES gate (deploy-checks.mjs:308-314) (plans: 16-02) | closed |
| T-16-04 | Elevation of privilege | install scripts | high | mitigate | Re-checked: none of jose, @cloudflare/vitest-plugin, zod, cjs-module-lexer declares preinstall/install/postinstall/prepare; 16-02-SUMMARY "npm view captures" and the --ignore-scripts installs (process) (plans: 16-02) | closed |
| T-16-05 | Tampering | applyFirstCopy | high | mitigate | repository.js:604-640 one readwrite transaction over six stores, hand abort at :631-638; first-copy.test.js:151 (all or nothing); firstCopy.js:252 and :264 prove the copy before the one apply at :275; firstCopy.test.js:193 (plans: 16-03, 16-09) | closed |
| T-16-06 | Denial of service | upgrade 10 to 11 | medium | mitigate | db.js:85-90 guarded creates only; reset block still bounded to below 10 (:40-46); blocked/step-aside at :111-136; db-upgrade-11.test.js:213 (aborted upgrade stays 10), :265 (blocked path) (plans: 16-03) | closed |
| T-16-07 | Tampering | BarList rows | low | accept | Accepted in 16-04-PLAN; no dangerouslySetInnerHTML outside comments under app/src; scan in src/ui/library/library-source.test.js and pieces.test.jsx (plans: 16-04) | closed |
| T-16-08 | Information disclosure | cf.mjs output | high | mitigate | cf.mjs:54-56 and :101-103 mask both Keychain values in both streams; :83-86 refuses shell token variables; no file-writing call; cf.test.mjs:199 (mask), :216 (writes no file), :143 (shell vars) (plans: 16-05) | closed |
| T-16-09 | Tampering | central store from a terminal | high | mitigate | cf.mjs:25-30 one read only (SELECT, PRAGMA table_list, table_info(name)), :33-52 exact command allow-list checked before the Keychain; cf.test.mjs:67-92 (INSERT, UPDATE, DELETE, DROP, write PRAGMAs, "SELECT 1; DROP", WITH ... INSERT refused) (plans: 16-05) | closed |
| T-16-10 | Spoofing | /api/* exposed without Access | critical | mitigate | deploy-checks.mjs:151 adds /api/state and /api/copy to the outside targets; :95-98 a main address passes only on a https redirect to the team host; deploy.mjs:467-497 exit 2 otherwise; deploy.test.mjs:520, :528; hosted run 16-RECORD.md:120-121 (record, not re-observed) (plans: 16-05) | closed |
| T-16-11 | Information disclosure | wrangler.jsonc vars | medium | mitigate | tests/hosting-repo.test.js:208 exact keys and values, :216-220 vars only ACCESS_TEAM_DOMAIN and ACCESS_AUD, each the team domain or 64 lowercase hex; planted extra key :358 (plans: 16-06) | closed |
| T-16-12 | Tampering | central schema | medium | mitigate | 0001_central.sql:15 CHECK on tbl, :21 PRIMARY KEY (maker_id, tbl, id), :23 UNIQUE (maker_id, seq); worker/central-scan.test.js:85 finds no DELETE/DROP/TRUNCATE/REPLACE in Worker files or the migration; schema.workers.test.js:25, :35 (plans: 16-06) | closed |
| T-16-13 | Spoofing | verifyAccess | critical | mitigate | auth.js:14 empty issuer/audience refused before any key, :16 header only, :21-26 jwtVerify RS256 + issuer + audience + exp/iat; worker/auth.test.js 24 named tests plus it.each, incl. cookie never read (:56), HS256 (:71), none (:82), issuer, audience, expired, no exp, no iat (plans: 16-07) | closed |
| T-16-14 | Elevation of privilege | maker identity | critical | mitigate | auth.js:31-33 email from the verified payload only; api.js:112-114 maker from access.email; the only request headers the Worker reads are auth.js:16 and api.js:97 (plus Accept in index.js:94); central-scan.test.js:111-138; api.workers.test.js:102 (plans: 16-07) | closed |
| T-16-15 | Information disclosure | logs and caches | high | mitigate | worker/index.test.js:195-206 no console call in any Worker file; api.js:22-27 is the only Response builder (no-store, no cookie, no CORS); api.workers.test.js:64-69 asserts no-store, no set-cookie, no access-control-* on every answer (plans: 16-07) | closed |
| T-16-16 | Tampering | write through the API | high | mitigate | api.js:99 (426) before :101 (405, GET only); no route but /api/state and /api/copy (:86-89); api.workers.test.js:193 (426 before 405, no D1 call), :213 (POST/PUT/PATCH/DELETE 405, nothing written) (plans: 16-07) | closed |
| T-16-17 | Information disclosure | GET /api/copy | critical | mitigate | api.js:44 and :69 bind maker_id from the token-derived maker; central-scan.test.js:111-138 every records statement names maker_id, planted breach :124; copy.workers.test.js:99-149 two makers (plans: 16-08) | closed |
| T-16-18 | Tampering | seed over maker records | high | mitigate | seed.js:41-47 guarded insert (?7 > m.seed_rev) with ON CONFLICT (maker_id, tbl, id) DO NOTHING; seed.workers.test.js:147 changed body kept, :69 concurrent first requests; seed-source.test.js:46 every committed ledger (plans: 16-08) | closed |
| T-16-19 | Denial of service | paging | medium | mitigate | api.js:54-62 limit clamped to 200, malformed after/limit gives null, :110 400 paging; copy.workers.test.js:152 (clamp), :168-184 (refused, nothing written) (plans: 16-08) | closed |
| T-16-20 | Tampering | runFirstCopy | high | mitigate | firstCopy.js:59-116 wholeCopyProblems, :120-169 paging rules, :138 dataVersion, :264 validateStoreFile, all before the one apply at :275; firstCopy.test.js:130-247 (each end and each probe case leaves every store as before) (plans: 16-09) | closed |
| T-16-21 | Information disclosure | client.js | high | mitigate | client.js:58-88 one transport call, GET, credentials same-origin (:74), literal /api/ paths (:92, :97); hosting-repo.test.js:103-131 (clientProblems, networkCalls), :244, planted breaches :366-412 (plans: 16-09) | closed |
| T-16-22 | Spoofing | redirect to a login page | medium | mitigate | client.js:73 redirect manual; :32 opaqueredirect is signedOut before any body read; client.test.js:26; firstCopy.test.js:153, :157 (plans: 16-09) | closed |
| T-16-23 | Spoofing | worker-dev/index.js | critical | mitigate | deploy-checks.mjs:272-277 stages app/worker/ only, deploy-checks.test.mjs:651 drops app/worker-dev; worker-dev/index.js:27-42 and :79 local/private hosts only (address and Host header), :20 and :91-92 two test identities; worker-dev/index.test.js:24-87 (plans: 16-18) | closed |
| T-16-24 | Tampering | replace while a pen is open | high | mitigate | Shell.jsx:856-857 the Panel takes the place of every routed page on a device with no copy (only /privacy is exempt and holds no pen); main.jsx:53-64 store open and seed awaited before the provider mounts, FirstCopyPanel.jsx:128-147 run starts from the panel's effect, never in the upgrade; db.js:124-136 an older tab flushes kept drafts and steps aside (plans: 16-10) | closed |
| T-16-25 | Tampering | behind device writes a newer shape | high | mitigate | No write route (api.js:101, :86-89); client.js:71 GET only, only getState/getCopyPage; Shell.behind.test.jsx:212 (a Save lands on the device and nothing is sent), :397 (no request but GET reaches /api) (plans: 16-11) | closed |
| T-16-26 | Denial of service | Import from the list | low | accept | Accepted in 16-12-PLAN; 16-12-SUMMARY: chooseImportFile reused unchanged (plans: 16-12) | closed |
| T-16-27 | Tampering | working tree during the old-build pass | low | mitigate | 16-first-copy-walk.mjs:277-289 old build from git archive into the scratch folder; 16-13-SUMMARY records the tree clean after (process); tree clean at audit time (plans: 16-13) | closed |
| T-16-28 | Information disclosure | record and rows | medium | mitigate | 16-row-check.mjs:98-100; 16-RECORD.md:48 nothing of the probe output recorded; grep of the record finds no email, 32-hex run, token or team host (plans: 16-14) | closed |
| T-16-29 | Elevation of privilege | token scope | high | mitigate | Process: 16-RECORD.md:41-46 probe refused (code 10000), :50 and :59 D1 Edit added to the existing token after that probe; cf.mjs:35 refuses every non-d1 command (no wrangler login) (plans: 16-14) | closed |
| T-16-30 | Repudiation | replacing device copies | high | mitigate | Process: 16-RECORD.md:61-63 export-first answer at 00:58:32Z ("none" left unexported); :90 deploy at 02:10Z after "Nothing saved since". Residual: 16-REVIEW.md WR-03 (no in-app guard), open as Mark's call (plans: 16-14) | closed |
| T-16-31 | Spoofing | /api/* on sprinkl.es | critical | mitigate | deploy-checks.mjs:151 plus :95-98; hosted OUTSIDE PASS for /api/state and /api/copy at 16-RECORD.md:120-121; 16-inside-check.js (4 checks); Mark's "INSIDE PASS 4 checks" at 16-RECORD.md:132 (record, not re-observed) (plans: 16-15) | closed |
| T-16-32 | Repudiation | device copies replaced | high | mitigate | Process: 16-RECORD.md:61-63 export-first answer before the deploy; :90 deploy announced in chat, Mark answered "Deploy now". Residual WR-03 as for T-16-30 (plans: 16-15) | closed |
| T-16-33 | Tampering | D1 migrated under a Worker that never uploads | high | mitigate | deploy.mjs:323-331 BUNDLE runs before SECRETS (:355), ALTERNATES (:369), MIGRATE (:419) and DEPLOY (:437) and ends the run on failure; link to app/node_modules :247; deploy-bundle.test.mjs:63-90 real dry-run, unresolved import fails, removal leaves app/node_modules whole (plans: 16-05) | closed |
| T-16-34 | Tampering | ReadingLayout and BarStatusItem words | low | accept | Accepted in 16-16-PLAN; same no-innerHTML scan as T-16-07 (plans: 16-16) | closed |
| T-16-35 | Tampering | Try again after a stop | medium | mitigate | firstCopy.js:125 every run pages from after 0; FirstCopyPanel.jsx:149-152 retry only from a stopped end; Shell.firstCopy.test.jsx:207, :222, :233 (stored once after Try again), :249, :262 (plans: 16-17) | closed |
| T-16-36 | Spoofing | dev entry served on the LAN | low | accept | Accepted in 16-15-PLAN; backed by worker-dev/index.js:27-42, :79; 16-RECORD.md:159 LAN server stopped after the answer (plans: 16-15) | closed |
| T-16-37 | Information disclosure | the 403 reason word | low | accept | Accepted in 16-07-PLAN; nine fixed words in tests/api-contract.js:33; api.workers.test.js:150 token never echoed. 16-REVIEW.md IN-01 is the same exposure (plans: 16-07) | closed |
| T-16-38 | Tampering | a build without the central store deployed | medium | mitigate | deploy.mjs:271 SPRINKLES_CENTRAL on; :300-303 DIST FAIL when no asset holds '/api/copy'; deploy.test.mjs:698-722 (plans: 16-20) | closed |
| T-16-39 | Information disclosure | the switch as an env read | low | mitigate | vite.config.js:13 define is JSON.stringify(SPRINKLES_CENTRAL === 'on'); hosting-repo.test.js:249-257 one reader and the define's form, planted :324-337 (plans: 16-10, 16-20) | closed |
| T-16-40 | Denial of service | the signin parameter | low | accept | The written reason is wrong in one reachable case: "the app takes the parameter off on its next start" holds only while no copy exists (FirstCopyPanel.jsx:237-241 runs only in the panel). On a joined device ?signin stays, and sw/sw.js:31 with sw/routes.js:32 sends that address to the network, so it fails offline. Confirmed in .planning/state-machines/2026-12-14-audit.md claim 5 (bug-signin-marker-stays-when-joined, minor) (plans: 16-17) | open — below high threshold (non-blocking) |
| T-16-41 | Tampering | a board edited to pass | low | mitigate | 16-copy-conform.mjs makes no file write; `git status --porcelain -- .planning/sketches` empty at audit time; 16-19-SUMMARY (plans: 16-19) | closed |
| T-16-42 | Tampering | central code leaking into default builds | medium | mitigate | firstCopyContext.js:5-16 imports no central code; hosting-repo.test.js:265-268 main.jsx is FirstCopyPanel.jsx's only importer, planted :346; build counts 0 and 1 in 16-10-SUMMARY (one-time); deploy.mjs:300-303 (plans: 16-10, 16-20) | closed |
| T-16-43 | Tampering | delayed record seed over a saved record | medium | mitigate | main.jsx:56 records: !__CENTRAL_STORE__; seed.js:46; seed.test.js:215-216 (plans: 16-10) | closed |
| T-16-44 | Denial of service | failed join read leaving the boot line | low | mitigate | main.jsx:53-64 deviceSyncState read inside the try that renders the failure line and rethrows; FirstCopyPanel.test.jsx:386-394 (plans: 16-10) | closed |
| T-16-45 | Information disclosure | default builds asking /api/state | low | mitigate | main.jsx:73 and :84-90 provider mounted only when switch on and joined; hosting-repo.test.js:270-274, planted :313-322; default-build bundle names no /api/state (16-11-SUMMARY; audit claim 41) (plans: 16-11, 16-20) | closed |
| T-16-46 | Repudiation | ahead fixture proving the wrong state | low | mitigate | 15-offline-walk.mjs:183-186 moves the local central_meta row to DEV_DATA_VERSION; 16-api-fake.mjs:306-308 self-test, 426 for header 1 and 200 for header 2, never 503 (plans: 16-18) | closed |
| T-16-47 | Tampering | a consistently short or mislabelled copy | medium | mitigate | firstCopy.js:70 seed ids, :81 recipe has a version, :232 envelope id equals body id, :88-90 cited batch, :91-99 newer schema, :110-114 catalog conflicts, :156 and :163 seq order and cursor; firstCopy.test.js:212-238, :265-290, :293-370 (plans: 16-09) | closed |
| T-16-48 | Information disclosure | the network gate's allowance | low | mitigate | hosting-repo.test.js:69 one sentence, :127 removed once in one file, :276 exactly once, :414-430 planted second "fetches" and doubled or missing sentence (plans: 16-09) | closed |
| T-16-49 | Tampering | second copy run started by a remount | medium | mitigate | FirstCopyPanel.jsx:143-147 start() once per tab (startedRef), :149-152 retry only on a retryable end; Shell.firstCopy.test.jsx:288-329 Back from /privacy after Couldn't finish, Ready, No connection (plans: 16-17) | closed |
| T-16-50 | Repudiation | Sign in again walk on a joined device | low | mitigate | 16-copy-conform.mjs:494-496 precache filled from /privacy, :518-531 requires no syncState row (PASS sign-in-again no-syncstate in 16-19-SUMMARY) (plans: 16-19) | closed |
| T-16-51 | Tampering | a device joining before the inside check | high | mitigate | 16-RECORD.md:90 announcement asked that no Sprinkles be opened (process); 16-inside-check.js runs on /privacy, where Shell.jsx:856 mounts no panel; a wrong sign-in tag gives 403, which client.js:43 names failed and firstCopy.test.js:179 ends stopped with stores unchanged (plans: 16-15) | closed |
| T-16-52 | Information disclosure | console script output in a reply | medium | mitigate | 16-inside-check.js reads no cookie, token or email, prints only status, a word matching /^[a-z]{1,12}$/, and pass numbers; 16-RECORD.md:86 recorded no document.cookie (plans: 16-15) | closed |
| T-16-53 | Repudiation | deploy of a build other than the checked one | medium | mitigate | 16-RECORD.md:90; re-checked: `git diff --name-only dd147e9f c202c0ec` lists 0 files outside .planning/ and .impeccable/; no app/ change from c202c0ec to HEAD (plans: 16-15) | closed |
| T-16-54 | Tampering | a database of unknown origin adopted | medium | mitigate | Process: 16-RECORD.md:50 list before the create showed none named sprinkles; :52 "created by plan 16-14" written before the id went to the config (plans: 16-14) | closed |
| T-16-55 | Repudiation | an offline proof over a hand-picked route list | low | mitigate | 16-first-copy-walk.mjs:172 paths read from router.jsx, :243 fails below MIN_PATHS (:70, 18) (plans: 16-13) | closed |
| T-16-56 | Denial of service | two capture-phase Escape listeners | low | mitigate | Shell.jsx:345 and :360-363 the list is closed whenever the fly-out or error panel opens; Shell.tools.test.jsx:452 spy proves at most one capture listener (plans: 16-12) | closed |
| T-16-57 | Repudiation | a specimen renumbering board cells | low | mitigate | ComponentsPage.test.jsx:144-155 cell 23 absent, status-second drawn once (plans: 16-16) | closed |
| T-16-58 | Repudiation | a board claim the runner cannot measure | low | mitigate | 16-board-barlist.mjs:5-8 and :18 live entry holds rest, hover, pressed, focus only; open list and current row are stills (plans: 16-04) | closed |
| T-16-59 | Tampering | MIGRATE PASS on changed wrangler wording | medium | mitigate | deploy-checks.mjs:299-304 'unknown' for unrecognised output; deploy.mjs:429 requires 'none'; deploy-bundle.test.mjs:95-116 real --local run pins both strings (plans: 16-05) | closed |
| T-16-60 | Denial of service | a live defect during the deploy freeze | low | accept | Accepted in 16-05-PLAN; freeze stated at 16-05-SUMMARY.md:118 (plans: 16-05) | closed |
| T-16-61 | Tampering | a seed record dropped on a seq clash | medium | mitigate | seed.js:45 named conflict target; seed.workers.test.js:215 clash fails the batch, records as before (plans: 16-08) | closed |
| T-16-62 | Repudiation | a look approved on words that differ from the register | low | mitigate | 16-01-PLAN.md:153 gate="blocking-human"; 16-RECORD.md:7 "Approve as written" (no change, so no second look was needed); register D16 decision text matches the quoted first sentence (16-RECORD.md:9) (plans: 16-01) | closed |
| T-16-SC | Tampering | npm/pip/cargo installs | high | accept / mitigate | app/package.json exact pins (jose 6.2.18, @cloudflare/vitest-plugin 1.10.0); 64f38820 is the only commit in 20e6f959..HEAD touching app/package*.json, so no other plan installed; 16-02-SUMMARY Task 1 records Mark's npmjs.com approval (process) (plans: all 20 (accept in 19, mitigate in 16-02)) | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

### Open, non-blocking

- **T-16-40 (low).** The plan accepted this on the ground that "the app takes the parameter off on its next start". That holds only while the device has no copy: on a device that has its copy, `?signin` stays on the address and that address does not open offline (`app/src/ui/FirstCopyPanel.jsx:237-241`, `app/sw/routes.js:32`, `app/sw/sw.js:31`). Confirmed by the state machine audit (`.planning/state-machines/2026-12-14-audit.md`, claim 5) and on Mark's List as `bug-signin-marker-stays-when-joined`. It closes when that fix lands or when Mark accepts it with a corrected reason.

### Noted, outside the register

- The first copy replaces a device's records with no guard in the app (16-REVIEW.md WR-03). The planned mitigation for T-16-30 and T-16-32, the one-time export-first gate, was carried out and recorded, so both are closed; whether the app should guard is Mark's decision (`decide-export-before-first-copy`).
- A `//host` path on Start or Sign in (16-REVIEW.md WR-01) is in no threat register. The state machine audit judged it unreachable as an open redirect, because the router matches no route at such a path; the hosted edge's handling of `//` was not tested.

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-16-01 | T-16-02 | The D16 approval is Mark's own row answer with its resolvedAt; the register date is read from it. | plan threat model (approved with the plans) | 2026-12-13 |
| AR-16-02 | T-16-07 | BarList words render as text and come from code, not data. | plan threat model (approved with the plans) | 2026-12-13 |
| AR-16-03 | T-16-26 | The existing Import path and its error panel are reused unchanged; only where the button stands moves. | plan threat model (approved with the plans) | 2026-12-13 |
| AR-16-04 | T-16-34 | ReadingLayout and BarStatusItem words render as text and come from code, not data. | plan threat model (approved with the plans) | 2026-12-13 |
| AR-16-05 | T-16-36 | The LAN dev entry answers only private addresses and holds only the seed in a scratch local D1 under two test identities; it runs only while a LAN row waits and is stopped by its process id. | plan threat model (approved with the plans) | 2026-12-13 |
| AR-16-06 | T-16-37 | The 403 reason is one of nine fixed words, never the token or email; only requests Access already let through reach it (16-REVIEW.md IN-01 is the same exposure). | plan threat model (approved with the plans) | 2026-12-13 |
| AR-16-07 | T-16-60 | sprinkl.es was frozen from 16-05's merge to 16-15's deploy; a defect that could not wait would have gone to Mark as a decide row. | plan threat model (approved with the plans) | 2026-12-13 |
| AR-16-08 | T-16-SC | No install in 19 plans; 16-02 mitigates with Mark's package check, exact pins and --ignore-scripts. | plan threat model (approved with the plans) | 2026-12-13 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-14 | 63 | 62 | 1 (low, below the high threshold) | gsd-security-auditor |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-14
