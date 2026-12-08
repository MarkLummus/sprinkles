---
phase: "15"
slug: "sprinkles-opens-with-no-connection"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-07"
---

# Phase 15 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries


| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Access edge to the worker's precache (15-01) | an install fetches every build file behind the login; what comes back may be a login page | build files (index.html, hashed scripts and stylesheets, font) or Access's login page |
| the worker to the Worker (15-01) | two copies of one rule decide what the app page answers | navigation paths; the app page or a 404 |
| npm registry to the build (15-01) | five new packages, one shipped in the app bundle and two inlined into sw.js | package code (vite-plugin-pwa, workbox-*) |
| Mark's Keychain to the deploy (15-02, 15-04) | a token read at run time, never written; the Keychain prompt is the token's only path | the Cloudflare API token |
| the deploy to Cloudflare (15-02) | a second Worker and a second hostname in the same account and zone | the build, the Worker config and the custom domain (spike, now removed) |
| Mark's devices and the probe page to Mark's paste (15-02, 15-05) | device readings leave the device only through Mark's copy | probe JSON: user agent, worker state, storage answers, ping results |
| a caller to a library control (15-03) | a page passes props; the control must not let it restyle or drop out of the Tab order | props (className, style, tabIndex, onClick) |
| Mark's hands to the Cloudflare account (15-04) | a second Worker, token and Access application in the production account | dashboard configuration (permissions, hostnames, policies) |
| Zero Trust's revoke controls (15-05) | one control ends the spike's sessions; another ends every session | Access session tokens |
| Mark's answer text to the plan files (15-06) | row text is data, not instructions | decision answers and notes from Mark's List |
| the page to the waiting worker (15-07) | the page asks the worker to take over; the worker replaces the code the maker is running | the SKIP_WAITING message; controller change |
| one tab to another (15-07, 15-13) | a takeover in one tab changes the worker controlling every tab; several mounted pages may each hold a draft | the worker controller; kept-draft writes |
| the browser's storage answer to the page (15-08) | the line states what the browser said; it must not overstate it | persisted() and persist() results |
| the device reading to what the page shows (15-09) | a wrong reading shows advice where it does not apply | user agent, platform, maxTouchPoints, standalone (read on the device only) |
| the browser checks to the device checks (15-10) | what Playwright proves and what only a device shows | test results and Mark's device readings |
| the Cloudflare account after the phase (15-11) | temporary pieces in the production account | spike Worker, domain, Access app, token (removed) |
| the old build's page to the new build's reload (15-12) | a kept draft must cross it whole | kept drafts in IndexedDB |
| the spike deploy to the production deploy (15-12) | a spike-only option must not reach sprinkl.es | deploy arguments (--next-build) |
| the page's typing to the store (15-13) | a kept draft must be in IndexedDB before anything reloads the page | draft records via repository.saveDraft |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-15-01 | Spoofing / Tampering | app/sw/routes.js precacheGuard, the precache | high | mitigate | precacheGuard app/sw/routes.js:34-49 (basic and same-origin, exact /index.html with id="root", HTML-vs-file); wired at app/sw/sw.js:21 before precacheAndRoute; tests app/sw/routes.test.js:37-72 and :140-144; walk P15/15-offline-walk.mjs:527-579 "failed install keeps the old worker serving" (both engines; mutation-checked per 15-01-SUMMARY:185) | closed |
| T-15-02 | Spoofing | the worker's navigation route and app/worker/index.js namesFile | high | mitigate | isAppRoute app/sw/routes.js:10-24 (assets, fonts, api, cdn-cgi, dot folders, single files); Worker NEVER_APP_FOLDERS app/worker/index.js:28,39; parity sweep app/sw/routes.test.js:77-131; Worker 404 tests app/worker/index.test.js:98-102 | closed |
| T-15-03 | Denial of service | a broken sw.js that cannot be replaced | medium | mitigate | NO_CACHE_PATHS incl. /sw.js app/worker/index.js:44-53; tests app/worker/index.test.js:126-143; spike deploy (P15/15-SPIKE.md "Deploy", run 2, 2026-12-06) preceded the production deploy (P15/15-10-SUMMARY.md:52, 2026-12-07); selfDestroying noted P15/15-RESEARCH.md:393 | closed |
| T-15-04 | Information disclosure | the worker caching data requests | medium | mitigate | one registerRoute (navigation only) app/sw/sw.js:27-31; test "registers exactly one route and no runtime route" app/sw/routes.test.js:150-153 | closed |
| T-15-05 | Information disclosure | a request the policy page does not name | low | mitigate | no address in app/sw/ (grep for http(s):// outside tests: none); test "exports nothing and names no address" app/sw/routes.test.js:165-168 | closed |
| T-15-33 | Denial of service | the precache list in app/vite.config.js and precacheGuard's page test | medium | mitigate | globPatterns app/vite.config.js:25; pinned app/tests/pwa-config.test.js:24; exact pathname /index.html app/sw/routes.js:42 with test routes.test.js:69-71; walk failed-install case P15/15-offline-walk.mjs:527-579 | closed |
| T-15-SC (15-01) | Tampering | npm installs | high | mitigate | Package Legitimacy Audit OK for all six P15/15-RESEARCH.md:119-133; exact pins app/package.json, held by app/tests/pwa-config.test.js:48-66; app/package-lock.json tracked; lockfile install scripts (esbuild, fsevents, workerd) all predate the phase (3 at base, 3 now) | closed |
| T-15-06 | Elevation of privilege | the spike token | medium | mitigate | second-token answer and scope P15/15-SPIKE.md:19, Mark's read-back :36 (Workers Editor on sprinkles-spike, Routes Write on sprinkl.es); own Keychain item, row 4 P15/15-device-checks.md:78-107; token and item deleted, teardown P15/15-SPIKE.md:703 (Mark's "pass") | closed |
| T-15-07 | Tampering | runDeploy's site seam regressing the production deploy | high | mitigate | Removed: the site seam is gone (720f49c0, "runDeploy has no site parameter again"); the net phase diff of app/scripts/deploy.mjs only adds requireWorker (:256); the production deploy tests pass with only additive changes | closed |
| T-15-08 | Information disclosure | the probe page and its copied results | medium | mitigate | Removed: app/spike/probe.html deleted (720f49c0); while it was live it answered the login from outside, P15/15-SPIKE.md:56-57 and :102; no email or account id in the pasted results (grep: 0) | closed |
| T-15-09 | Information disclosure | a build without the worker, or sw.js and the manifest reachable without the login | medium | mitigate | scanDist requireWorker app/scripts/deploy-checks.mjs:187-206, called at app/scripts/deploy.mjs:256; outside targets /sw.js and /manifest.webmanifest app/scripts/deploy-checks.mjs:146; tests app/scripts/deploy-checks.test.mjs:401-451 and app/scripts/deploy.test.mjs:544-561; live OUTSIDE PASS /sw.js 302 P15/15-SPIKE.md:100-101 | closed |
| T-15-34 | Denial of service | the probe's address under Sprinkles' worker | high | mitigate | Removed: the probe and deploy-spike.test.mjs were deleted (720f49c0); while live, isAppRoute refuses /assets/* (app/sw/routes.js:21) and the probe walk passed, P15/15-SPIKE.md:13 ("PROBE PASS 15 checks") | closed |
| T-15-35 | Repudiation | a spike failure hint naming the production Worker or command | medium | mitigate | Removed: deploy-spike.mjs deleted and "hints name the production Worker and command" again (720f49c0 message); only production hints remain in app/scripts/deploy.mjs | closed |
| T-15-36 | Tampering | an extraDist file missing from the gated commit | medium | mitigate | STAGE FAIL on a non-zero git show app/scripts/deploy.mjs:220; test "STAGE reads the gated commit" app/scripts/deploy.test.mjs:731-738; extraDist itself removed with the spike (720f49c0) | closed |
| T-15-SC (15-02) | Tampering | npm installs | high | mitigate | No install: app/package.json and the lockfile changed only in a62ba7a5 (15-01) | closed |
| T-15-10 | Denial of service | BarButton dropped from the iPad Tab order | medium | mitigate | literal tabIndex={0} after the spread app/src/ui/library/BarButton.jsx:35,40; SHARED_CONTROL_FILES entry app/src/ui/tabindex-scan.test.js:44; iPad Tab to Update, Mark's reading P15/15-SPIKE.md:474 ("Tabbing with focus rings works as expected.") | closed |
| T-15-11 | Tampering | a busy Update pressed twice | low | mitigate | onClick={busy ? undefined : onClick} app/src/ui/library/BarButton.jsx:37; test app/src/ui/library/BarButton.test.jsx:72-80 | closed |
| T-15-37 | Repudiation | a /components specimen that cannot show the state the board check claims to measure | medium | mitigate | data-state stills app/src/ui/ComponentsActions.jsx:361-365; [data-state] rules app/src/ui/library/BarButton.css:50-58 and app/src/ui/library/base.css:15; board spec P15/15-board-library.mjs; board check with --selftest P15/15-check.sh:104-111 (BOARD PASS 111 cells, 15-11-SUMMARY:127) | closed |
| T-15-SC (15-03) | Tampering | npm installs | high | mitigate | No install (package files changed only in 15-01) | closed |
| T-15-12 | Elevation of privilege | the spike's Access application | high | mitigate | row 5 P15/15-device-checks.md:109-133 (try.sprinkl.es only, Allow your email only, One-time PIN only, read back sprinkl.es unchanged); Mark's done, P15/15-SPIKE.md:32; every spike path answered the login, P15/15-SPIKE.md:97-104; the application was deleted, :703 | closed |
| T-15-13 | Information disclosure | the token in shell history, a row or chat | high | mitigate | Keychain -w prompt and "never paste" row 4 steps 7 and 9, P15/15-device-checks.md:101-105; row check rule (no email, no 32-hex, no token text) P15/15-row-check.mjs:11-12, run: ROWS PASS 30 rows; auditor grep of 15-SPIKE.md and 15-device-checks.md: 0 emails, 0 32-hex ids | closed |
| T-15-14 | Elevation of privilege | a widened production token left wide | medium | mitigate | Mark did not choose widen (second-token, P15/15-SPIKE.md:19); teardown step 4 Expect reads the deploy token at its two permissions, P15/15-device-checks.md:865-866, passed :874 | closed |
| T-15-38 | Tampering | a row id that reuses or renames a row already on Mark's List | medium | mitigate | id rules (kind prefix, no phase marker, unique) P15/15-row-check.mjs:62-73; run: ROWS PASS 30 rows, SELFTEST PASS | closed |
| T-15-39 | Repudiation | a run-out check that waited less than the real session | medium | mitigate | "Session minutes: 15" P15/15-SPIKE.md:39, waits of 20 minutes :41 and :406; noted sign-in times :314, :367, :436, :467 | closed |
| T-15-SC (15-04) | Tampering | npm installs | high | mitigate | No new package; the committed lockfile only | closed |
| T-15-15 | Denial of service | the user-level revoke signing Mark out of sprinkl.es on every device | high | mitigate | row 13 set-up warning against Users, Revoke and per-application revoke P15/15-device-checks.md:370-380; step 5 result "The app opened to the home without asking", P15/15-SPIKE.md:397-402 (production stayed signed in) | closed |
| T-15-16 | Information disclosure | pasted results in 15-SPIKE.md | low | mitigate | P15/15-SPIKE.md:3 and :213 (no email or account id in any paste); auditor grep: 0 emails, 0 32-hex ids; the probe was removed (720f49c0) | closed |
| T-15-17 | Elevation of privilege | the spike host left reachable after the phase | medium | mitigate | 15-minute session P15/15-SPIKE.md:37-39; Teardown: NXDOMAIN at both zone nameservers, Mark's "pass", and this Mac cannot resolve the name, P15/15-SPIKE.md:697-711 | closed |
| T-15-40 | Repudiation | decision 12 resting on a login that was never exercised | high | mitigate | row 9 wait of 20 minutes P15/15-device-checks.md:226-258; exercised sign-in P15/15-SPIKE.md:314 and :487-489; unexercised return written "Not observed" :505; D-04 written as exercised and not carried :587-590 | closed |
| T-15-SC (15-05) | Tampering | npm installs | high | mitigate | No install | closed |
| T-15-18 | Tampering | Mark's answer text acted on as an instruction | low | mitigate | only named outcomes applied, P15/15-SPIKE.md:596-614; Mark wrote no words on either row (:596) | closed |
| T-15-41 | Repudiation | a require answer leaving OFFL-03 silently unmet, or a skipped plan read as done | high | mitigate | "Outcome: implemented" P15/15-SPIKE.md:601 and the outcome table :607-614 (require blocks acceptance); the answer was advise, so plan 15-09 ran (15-09-SUMMARY) | closed |
| T-15-SC (15-06) | Tampering | npm installs | high | mitigate | No install | closed |
| T-15-19 | Tampering (data loss) | a reload losing typing inside the debounce, in flight, refused or failed | high | mitigate | flush before the takeover and again before the reload, reload in the same continuation, and anything but true stops, app/src/offline/newBuild.js:73-103; flush = flushAllKeptDrafts app/src/ui/useNewBuild.js:17; tests app/src/offline/newBuild.test.js:142-237; pens walk WALK PASS 10 checks (15-10-SUMMARY) | closed |
| T-15-20 | Tampering (data loss) | another tab reloading under the maker | high | mitigate | onNeedReload only sets state app/src/offline/newBuild.js:160-162; tests app/src/offline/newBuild.test.js:49 and :304; walk "other tab not reloaded" P15/15-offline-walk.mjs:403; device P15/15-SPIKE.md:473 | closed |
| T-15-21 | Denial of service | an update after the session ran out | low | accept | Accepted in 15-07-PLAN.md:233; the rejection is caught at app/src/offline/newBuild.js:136; spike finding P15/15-SPIKE.md:495-501 | closed |
| T-15-22 | Information disclosure | timed polling making requests the maker did not cause | low | mitigate | event checks only (visibility and online) app/src/offline/newBuild.js:133-153; test "starts no timer and no interval" app/src/offline/newBuild.test.js:365 and :336-350 | closed |
| T-15-44 | Tampering | a double press posting SKIP_WAITING twice or racing two time limits | low | mitigate | lock `if (taking) return taking` app/src/offline/newBuild.js:113-123; test app/src/offline/newBuild.test.js:238 | closed |
| T-15-SC (15-07) | Tampering | npm installs | high | mitigate | No install | closed |
| T-15-23 | Repudiation (a false claim) | the storage line saying the copy is kept when it is not | medium | mitigate | precedence (awaiting, no-answer, safari, yes, not-promised) app/src/offline/persistence.js:72-77; askToKeepStorage never throws, :60-70; tests app/src/offline/persistence.test.js:36-150 | closed |
| T-15-45 | Repudiation (a false claim) | an in-app web view or another iOS browser read as a Safari tab, or the reverse | medium | mitigate | isSafariTab (vendor, Version/, Safari/, refuses OTHER_BROWSERS and standalone) app/src/offline/safariTab.js:14,33-41; tests for OPiOS, GSA, DuckDuckGo and web views app/src/offline/safariTab.test.js:51-59,101-112,152 | closed |
| T-15-24 | Information disclosure | reading the user agent | low | accept | Accepted in 15-08-PLAN.md:209; the UA is read only in app/src/offline/safariTab.js:25 (and the older app/src/ui/Select.jsx:10); no fetch, sendBeacon or XHR anywhere in app/src | closed |
| T-15-SC (15-08) | Tampering | npm installs | high | mitigate | No install | closed |
| T-15-25 | Denial of service (nagging) | the advice shown in a Home Screen app, on the Mac, or as anything but one line | low | mitigate | gated by isIosSafariTab app/src/ui/PrivacyPage.jsx:77 and app/src/ui/RecipeList.jsx:71; tests app/src/ui/PrivacyPage.test.jsx:439-450 and :493, app/src/ui/RecipeList.test.jsx (Mac, Home Screen app, Chrome on iOS) | closed |
| T-15-46 | Repudiation (a false promise) | the iPad's steps naming Export and Import in a window where the bar leaves them out | medium | mitigate | narrow sentence below 724, iPad only, app/src/ui/PrivacyPage.jsx:79,133 (the iPhone has narrow: null, :66); tests app/src/ui/PrivacyPage.test.jsx:458-479; checked at 700, 724 and 1366, P15/15-policy-conform.mjs:832-848 | closed |
| T-15-26 | Repudiation (a false promise) | the advice's words | medium | mitigate | literal app/src/ui/PrivacyPage.jsx:45-68 and test literal app/src/ui/PrivacyPage.test.jsx:344-369; auditor's compare: both equal the json between the words-that-ship markers in P15/15-SPIKE.md:645-672; also P15/15-policy-conform.mjs:112-125 | closed |
| T-15-SC (15-09) | Tampering | npm installs | high | mitigate | No install | closed |
| T-15-27 | Repudiation | a device check reported as passed without Mark's reading | medium | mitigate | rows are Mark's (owner mark); every pass is quoted from his notes, and a Fail is kept as written, P15/15-SPIKE.md:318; "No required row failed, so no bug row was drafted" P15/15-10-SUMMARY.md:78; device-unverified NOTE P15/15-check.sh:115 | closed |
| T-15-28 | Denial of service | a new build or a run-out session leaving a tab on a sign-in page or a blank app | high | mitigate | Present: rows 26, 28 and 29 passed on real Access (P15/15-SPIKE.md:410-479, 559-581); guard and route tests (app/sw/routes.test.js:14, 56-59, 77-131; app/worker/index.test.js:97-98); update walk and pens walk (15-check.sh). Row 24 (check-sign-in-with-the-worker) recorded 2026-12-08 in 15-UAT.md test 6: after Access logout the app opened from the device's copy, and /nope.js led through the sign-in back to https://sprinkl.es/nope.js; the step 1 surprise was filed as bug-logout-shows-home-not-signed-out and triaged Not a bug by Mark. app/sw and app/worker are unchanged since the build tested (feec9a53). Quick 261207-dos (newBuild.js) keeps the two true flushes before reload and a bounded wait (tests U1-U10) | closed |
| T-15-47 | Repudiation | a failed required row, or a WebKit-only walk, reported as wider proof than it is | medium | mitigate | conditions for "safe" P15/15-10-SUMMARY.md:52; coverage by engine or device :80-84; failing required row blocks acceptance :120; engine NOTE P15/15-check.sh:115 | closed |
| T-15-SC (15-10) | Tampering | npm installs | high | mitigate | No install beyond the committed lockfile | closed |
| T-15-29 | Elevation of privilege | the spike host, Worker or Access application left reachable | medium | mitigate | row 30 P15/15-device-checks.md:847-874; three separate observations P15/15-SPIKE.md:697-711 (NXDOMAIN with aa at both nameservers, Mark's "pass", and "Could not resolve host") | closed |
| T-15-30 | Elevation of privilege | the spike token, its Keychain item, or a widened deploy token left | high | mitigate | row 30 steps 4 and 5, with step 4's Expect reading the deploy token at two permissions, P15/15-device-checks.md:865-868; Mark's "pass" P15/15-SPIKE.md:695 and :703 (his reading only: a token cannot be shown gone from outside, :711) | closed |
| T-15-48 | Tampering (data loss) | Mark removing sprinkl.es in Safari's Website Data while tidying the spike | high | mitigate | row 30 step 6 warning with the reason P15/15-device-checks.md:869; Mark's "pass" covers step 6 "with Safari's Website Data left alone" P15/15-SPIKE.md:703 | closed |
| T-15-49 | Denial of service | the only tested environment removed while a spike failure is untriaged | medium | mitigate | precondition held (three spike rows Pass) P15/15-SPIKE.md:676; restore commit recorded first, P15/15-SPIKE.md:678-691, commit 17429feb comes before the deletion 720f49c0 | closed |
| T-15-SC (15-11) | Tampering | npm installs | high | mitigate | No install | closed |
| T-15-31 | Tampering (data loss) | a draft kind losing its typing across Update | high | mitigate | pens walk P15/15-offline-walk.mjs:588-830 (six pens, presses under 250 ms, a refused write, a rebuild), WALK PASS 10 checks (15-10-SUMMARY, 15-12-SUMMARY); 15-13 flush tests app/src/ui/useKeptDraft.flush.test.jsx | closed |
| T-15-32 | Tampering | a marked build reaching sprinkl.es | medium | mitigate | deploy-spike.mjs deleted (720f49c0); the production args gate refuses everything except a lone --placeholder, app/scripts/deploy.mjs:131-133, tests app/scripts/deploy.test.mjs:285-294 and :835-839 | closed |
| T-15-50 | Tampering | --next-build combined with --placeholder deploying the placeholder while ignoring the mark | low | mitigate | Removed: spikeDeps went with deploy-spike.mjs (720f49c0); app/scripts/deploy.mjs:131-133 refuses any argument list but a lone --placeholder (test ['--placeholder','--force'] app/scripts/deploy.test.mjs:285-294) | closed |
| T-15-SC (15-12) | Tampering | npm installs | high | mitigate | No install | closed |
| T-15-42 | Tampering (data loss) | flushPendingDraft and flushAllKeptDrafts reporting a draft written while its write is out, refused or failed, or while newer typing waits | high | mitigate | chained writes using saveDraft's own result, with refused or failed records put back, app/src/ui/useKeptDraft.js:69-95; generation rounds :208-222; unmount writes waited for :538-542; deferred-promise tests app/src/ui/useKeptDraft.flush.test.jsx:200-535 | closed |
| T-15-43 | Tampering (data loss) | a reload while CreationPage's save is out, leaving the last typing only in the held record | high | mitigate | endDraft(savePromise) on both save paths app/src/ui/CreationPage.jsx:753-756 and :779-782; waitForEnd app/src/ui/useKeptDraft.js:102-107; tests app/src/ui/CreationPage.flush.test.jsx:109-110 and app/src/ui/useKeptDraft.flush.test.jsx:372-500 | closed |
| T-15-SC (15-13) | Tampering | npm installs | high | mitigate | No install | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

T-15-28 closed on 2026-12-08: Mark's reading of row 24 is recorded in 15-UAT.md test 6, and the gsd-security-auditor re-verified the code that keeps the worker off the sign-in's return path (app/sw/routes.js isAppRoute, app/worker/index.js NEVER_APP_FOLDERS, the parity sweep in app/sw/routes.test.js). Steps 2, 3, 4 and 6 of row 24 carry no words from Mark; that the sign-in page showed at step 3 is inferred from his step 5 answer. Enough at ASVS L1.

---

## Accepted Risks Log


| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-15-01 | T-15-21 | An update check after the Access session has run out rejects, and the old worker keeps serving (RESEARCH Pitfall 7; seen on the iPad, P15/15-SPIKE.md:495-501). The rejection is caught (app/src/offline/newBuild.js:136), and the maker signs in on the next navigation. | 15-07-PLAN.md (threat_model, line 233) | 2026-12-05 |
| AR-15-02 | T-15-24 | The user agent is read on the device only, to choose the storage words and the advice, and is never sent; no request carries it (app/src contains no fetch, sendBeacon or XHR). | 15-08-PLAN.md (threat_model, line 209) | 2026-12-05 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-07 | 63 | 62 | 1 | gsd-security-auditor (execute-phase verify:post) |
| 2026-12-08 | 63 | 63 | 0 | gsd-security-auditor (secure-phase, T-15-28 only) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed (2026-12-08, row 24 recorded in 15-UAT.md)
