---
phase: 16-the-central-store-and-each-device-s-first-copy
verified: 2026-12-14T02:45:00Z
status: human_needed
score: 4/5 must-haves verified
covered_files:
  - app/scripts/deploy.mjs
  - app/src/central/client.js
  - app/src/central/deviceState.js
  - app/src/central/firstCopy.js
  - app/src/store/db.js
  - app/src/store/repository.js
  - app/src/ui/FirstCopyPanel.jsx
  - app/worker/api.js
  - app/worker/auth.js
  - app/worker/index.js
  - app/worker/migrations/0001_central.sql
  - app/worker/seed.js
  - app/wrangler.jsonc
  - product-requirements/03-decision-register.md
covered_digest: "v4:sha256:4b0813d86c5de5ada546f5471eb8528533aec0a8dfa205035d1e552e8f39177d"
behavior_unverified: 0
overrides_applied: 0
gaps: []
human_verification:
  - test: "check-first-copy-mac, check-first-copy-ipad-landscape, check-first-copy-ipad-home-screen, check-first-copy-ipad-portrait (Mark's List rows)"
    expected: "A device's first sign-in on the hosted address shows Getting your copy, replaces what the device held, ends on Ready with 'Sprinkles now works without a connection', and with Wi-Fi off every route opens from that copy (Safari on the Mac, iPad Safari landscape, iPad Home Screen app, iPad portrait with the Tools list)"
    why_human: "Success criterion 2 is a behavior on real devices over the hosted Access login. Everything was walked in Playwright WebKit and Chrome against a local dev entry that stands in for Access; the Home Screen app, Wi-Fi off, the hosted sign-in and the iPad's hardware Tab are unreachable there."
  - test: "check-first-copy-lan then check-update-needed-lan"
    expected: "The LAN first copy reaches Ready with no offline sentence (plain http, D-10); the same device against an ahead server shows 'This device, Update needed' in the bar, no Update button on This device, Export still downloads sprinkles-store.json, and a save shows 'Update needed · 1 waiting'"
    why_human: "Success criterion 5's read-and-Export-while-behind is covered in WebKit; the iPad's own run is Mark's. check-update-needed-lan is not yet written to Mark's List (it waits on the LAN row)."
  - test: "check-worker-cpu (Cloudflare dashboard) and the second logical read-back"
    expected: "Highest Worker CPU time under 10 ms (A5); D1 Rows written flat after the first sign-in (A1); after the second device joins, records still 39 and the maker's seq still 39"
    why_human: "Needs the Cloudflare dashboard and the Cloudflare account, which this verification may not reach. These are budget assumptions and a no-added-record read-back, not a must-have truth, but 16-RECORD.md lists them open at UAT."
---

# Phase 16: The central store and each device's first copy, Verification Report

**Phase Goal:** Mark's Cloudflare account holds the central store, started once from the seed, which answers only requests it can verify and keeps every record under the maker who signed in; a device signing in for the first time gets the central copy in place of its own and is told when it is ready to use without a connection; and D16 is settled in the decision register before the store holds a record.
**Verified:** 2026-12-14T02:45:00Z
**Status:** human_needed
**Re-verification:** No, initial verification

## What was and was not observed

Observed here, in the repository: the Worker, the migration, the seed, the client, the first-copy module, the repository transaction, the Shell and panel wiring, the deploy script, the register and project record. I ran the worker project (`npx vitest run --project worker`: 6 files, 97 tests, all pass) and 14 app test files covering the client, first copy, the version-10 upgrade, the fake central store, Shell behind and first-copy, the panel, This device, the central scan, the seed source, the data version and the hosting gate (291 tests, all pass). The orchestrator's full run (192 files, 6373 tests) and the `PHASE16 PASS` run at dd147e9f were not repeated; I did not build and did not touch port 8391.

Taken from `16-RECORD.md` and not re-observed (the hosted site and Cloudflare account were out of reach by design): the deploy's gate lines, the outside 302 checks, Mark's `INSIDE PASS 4 checks`, and the central read-back (data_version 1, makers 1, records 39).

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Before the store holds its first record, D16 reads settled in the register in wording Mark approved, and the project record no longer calls persistence provisional | VERIFIED | `product-requirements/03-decision-register.md` line 22 "D16 — Settled", section "D16 — Settled: a full copy on each device, one central copy in Cloudflare", Date 2026-12-13. `.planning/PROJECT.md:131` and `.claude/CLAUDE.md:17` read "Persistence (settled, D16)"; `PRODUCT.md:13` "Persistence is settled (D16)". Remaining "provisional" hits are history lines (`PROJECT.md:125,146`, Phase 1 stack). Mark's approval ("Approve as written", row resolved 2026-12-13T22:47Z) precedes the first sign-in that seeded the store (deploy 2026-12-14T02:10Z) per `16-RECORD.md`. |
| 2 | A first sign-in shows "Getting your copy", replaces what the device held without merging, ends by saying the device is ready to use without a connection; with the connection off every route opens with that copy | UNCERTAIN (human) | Code: `main.jsx` mounts `FirstCopyProvider` for a never-joined device; `FirstCopyPanel` starts `runFirstCopy`, titles "Getting your copy", ready body "Your copy is on this device. Sprinkles now works without a connection." only when a service worker is active in a secure context (D-10); `repository.applyFirstCopy` clears recipes, versions, batches and syncMeta and writes the copy in one transaction, and a second apply is a no-op. Tests pass. Not exercised on a device: the hosted Access hop, Home Screen app, Wi-Fi off. See Human Verification. |
| 3 | The store starts once from the seed: three empty devices in any order end with one copy of every seeded record; nothing in the protocol removes a record or reads a missing record as deleted | VERIFIED | `worker/seed.js` writes the built-in seed per maker, guarded by `? > m.seed_rev`, named conflict target. `seed.workers.test.js` runs all six join orders of three devices and three concurrent first requests, each ending with 39 records, seq 1 to 39. `central-scan.test.js` fails on DELETE, DROP, TRUNCATE, REPLACE INTO, INSERT OR REPLACE in the Worker; the API accepts GET only (405 otherwise, tested). Read-back of the hosted store: 39 records (record). |
| 4 | A request without a verifiable sign-in is refused, shown by scripted requests from outside and inside the login; every record belongs to the maker from the verified sign-in; a second identity sees none of Mark's records | VERIFIED (hosted evidence is the record) | `worker/auth.js` pins RS256, issuer, audience, exp and iat, refuses empty config. `api.js` runs verifyAccess first, before data version, method or D1; the maker comes from the token's email and `maker_id` is bound in every records statement (`central-scan.test.js`). `api.workers.test.js`: no token gives 403 on GET, POST, unknown path and DELETE with no D1 call. `copy.workers.test.js` "two makers": each gets their own 39 under their own maker_id. Outside: 8 `OUTSIDE PASS ... 302` lines including `/api/state` and `/api/copy` (record). Inside: Mark's `INSIDE PASS 4 checks`, run from `16-inside-check.js` (record). |
| 5 | A device behind the central data version is told to update before it can write, can still read and Export its copy; a newer-shaped record is never written into an older copy; the update pattern is written and this phase's storage change followed it on a copy in the old shape | VERIFIED | `api.js` answers 426 before 405, and 400 for a missing header (`api.workers.test.js`); `client.js` maps 426 to `tooOld`; `deviceState.checkOnOpen` returns `behind`; `Shell.behind.test.jsx` and `ThisDevicePage.test.jsx` pass (Export stays). `firstCopy.wholeCopyProblems` refuses a version or batch whose schemaVersion exceeds the build's and a page whose dataVersion differs. `.planning/notes/2026-12-13-update-pattern.md` is written; `tests/db-upgrade-11.test.js` (hand-built version-10 profile through `openStore()`, interrupted upgrade stays at 10) passes; `16-RECORD.md` records `WALK PASS` for `--old-profile` and `--failed-upgrade`. The iPad's own run of the Update needed state is an open row (check-update-needed-lan), not a gap. |

**Score:** 4/5 truths verified. Truth 2 is human-needed, not failed.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/worker/migrations/0001_central.sql` | central_meta, makers, records, records_by_seq | VERIFIED | Matches the names in 16-RECORD.md; `schema.workers.test.js` passes (7 tests). Applied by the deploy's MIGRATE PASS (record). |
| `app/worker/api.js`, `auth.js`, `seed.js`, `index.js` | The pipeline, the check, the seed, the route | VERIFIED | Read in full; wired: `index.js` sends every `/api` path to `handleApi`, `handleApi` calls `verifyAccess` then `ensureSeeded`. |
| `app/worker/seed.generated.js` | Fixed-id seed, 39 records | VERIFIED | `seed-source.test.js` regenerates it and compares byte for byte. |
| `app/src/central/client.js`, `firstCopy.js`, `deviceState.js` | The one network module, the whole-copy proof, the behind check | VERIFIED | Read in full; imported by `FirstCopyPanel.jsx` and the device-state provider. |
| `app/src/store/repository.js` `applyFirstCopy`, `db.js` v11 | One transaction, never inside the upgrade | VERIFIED | Read; `first-copy.test.js`, `db-upgrade-11.test.js` pass. |
| `app/src/ui/FirstCopyPanel.jsx`, Shell, `ThisDevicePage.jsx` | The states of Getting your copy and Update needed | VERIFIED (code); device unverified | Tests pass; see Human Verification. |
| `app/wrangler.jsonc` | D1 binding and Access vars | VERIFIED | Real database id and AUD tag present; `hosting-repo.test.js` pins both. |
| `app/scripts/deploy.mjs` | Builds with SPRINKLES_CENTRAL=on, refuses a build without the client, migrates before upload | VERIFIED | Lines 271, 298 to 301, 419 read. |

### Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| Worker entry | API pipeline | `isApiPath` then `handleApi` | WIRED |
| Pipeline | seed | `makerFor` then `ensureSeeded` before the route answers | WIRED |
| `main.jsx` | first copy | `__CENTRAL_STORE__` then `FirstCopyProvider joined={...}` | WIRED |
| `FirstCopyPanel` | `runFirstCopy` | `begin()` in the provider | WIRED |
| `runFirstCopy` | repository | `repository.applyFirstCopy` after the proof | WIRED |
| Client | `/api` | one transport call, same-origin, `redirect: 'manual'` | WIRED |

### Data-Flow Trace (Level 4)

Device store to screen: central D1 rows to `/api/copy` pages (`records`, `total`, `cursor`, `next`) to `pageThroughCopy` (every page re-checked) to `applyFirstCopy` to IndexedDB to the pages on Start's full reload. The data is real at each hop: FLOWING (D1 query in `api.js` `copy`, no static fallback). The hosted read-back of 39 records is from the record.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Worker project in workerd with local D1 | `npx vitest run --project worker` | 6 files, 97 tests passed | PASS |
| Client, first copy, v10 upgrade, Shell behind/first-copy, panel, hosting gate and 6 others | `npx vitest run --project app <14 files>` | 291 tests passed | PASS |
| Debt markers (TBD, FIXME, XXX) in files changed since 20e6f959 | grep over non-test files | none | PASS |

### Probe Execution

SKIPPED: no `scripts/*/tests/probe-*.sh` and the plans declare none. The phase's own gate is `16-check.sh`, which builds and starts local servers; not re-run (see above), its last recorded line is `PHASE16 PASS` at dd147e9f.

### Requirements Coverage

| Requirement | Source Plans | Description | Status | Evidence |
|-------------|--------------|-------------|--------|----------|
| STORE-02 | 16-08, 16-13 | Store starts once from the seed; three devices, any order, one copy | SATISFIED | `seed.workers.test.js` (six orders, concurrent first requests); 39 records on the hosted store (record) |
| STORE-03 | 16-03, 16-08 | Sync never removes a record | SATISFIED | `central-scan.test.js`; GET-only API; `applyFirstCopy` is the only device clear and runs once |
| STORE-04 | 16-01, 16-06, 16-07, 16-09, 16-10, 16-11, 16-12, 16-15, 16-16, 16-17, 16-20 | Own data version; behind device refused before writing, can still read and Export; newer shape never written | SATISFIED (iPad run open) | 400/426/503 tests; `Shell.behind`, `ThisDevicePage` tests; `wholeCopyProblems` |
| STORE-06 | 16-03, 16-05, 16-06, 16-13, 16-14, 16-15 | One written update pattern, tried on a copy in the old shape | SATISFIED | `2026-12-13-update-pattern.md`; `db-upgrade-11.test.js`; deploy MIGRATE before upload |
| SIGN-02 | 16-02, 16-05, 16-07, 16-14, 16-15, 16-18 | The API checks the sign-in itself and refuses what it cannot verify | SATISFIED | `auth.js`; `api.workers.test.js`; outside and inside checks (record) |
| SIGN-03 | 16-07, 16-08 | Every record belongs to the maker from the verified sign-in | SATISFIED | maker from token email, `maker_id` bound in every statement, two-maker tests |
| SYNC-01 | 16-04, 16-09, 16-10, 16-13, 16-15, 16-17, 16-18, 16-19, 16-20 | Getting your copy with a clear ready end | NEEDS HUMAN | Code and WebKit walks pass; device rows open |
| SYNC-02 | 16-03, 16-09, 16-10, 16-13, 16-17 | First sign-in replaces, never merges | SATISFIED (device unverified) | `applyFirstCopy`; `first-copy.test.js`; walks `--old-profile`, `--second-identity` |
| POLICY-03 | 16-01, 16-14, 16-15, 16-17, 16-19 | D16 settled with Mark's approved wording; "provisional" removed from the project record | SATISFIED | register line 22 and section; project record lines above |

All nine IDs in the phase brief are claimed by at least one plan's `requirements`; none is orphaned (REQUIREMENTS.md maps exactly these nine to Phase 16). Note that REQUIREMENTS.md already marks all nine `[x]`/Complete; SYNC-01 should be read as pending Mark's device rows.

### Anti-Patterns Found

None blocking. No TBD, FIXME or XXX in changed non-test files; no `dangerouslySetInnerHTML` introduced.

### Code Review Findings (from 16-REVIEW.md, all `open`)

| Finding | Weighed here |
|---------|--------------|
| WR-03 first copy replaces records without an in-app Export | Not an unmet must-have. SYNC-02 and ROADMAP decision 4 say the central copy replaces what is on the device and "there is no Export prompt"; process cover is the Export-first row, which Mark completed on 2026-12-14T00:58Z before the first deploy ("Nothing saved since"). It stays a product question for Mark, being routed to him. |
| WR-02 Start does not reload when the opened address has a fragment | Real, in-scope defect on a narrow path (a device first opened at an address with a `#`): `window.location.replace` to the same URL with a fragment is a fragment navigation, so the replaced store is not re-read until a manual reload. Does not fail truth 2 for the ordinary open at `/` or a route. Warning. |
| WR-01 `//host` pathname fed to `replace`/`assign` | Possible open redirect for a signed-in maker if the edge does not collapse slashes; unconfirmed from the repo. Warning. |
| IN-01, IN-02 | Informational; neither touches a must-have. |

### Human Verification Required

1. **First copy on the Mac, the iPad (landscape, Home Screen, portrait)**. Test: the four rows on Mark's List. Expected: Getting your copy, Ready with the offline sentence, Start, every route opens with Wi-Fi off. Why human: hosted Access hop, Home Screen app, Wi-Fi off, hardware Tab.
2. **The LAN first copy and the Update needed check**. Expected: as in the frontmatter. `check-update-needed-lan` is not yet on Mark's List.
3. **Worker CPU, D1 rows written, and the second logical read-back** (records 39, seq 39 after the second device joins). Why human: Cloudflare dashboard and account, out of reach here.

### Gaps Summary

No must-have failed. The status is `human_needed` because success criterion 2, and with it SYNC-01 and the device side of SYNC-02, rests on Mark's device rows, which are open; nothing is device-verified beyond Mark's inside check. The three review warnings are recorded; WR-02 deserves a fix before any user relies on a fragment address, and WR-03 is Mark's call.

---

_Verified: 2026-12-14T02:45:00Z_
_Verifier: Claude (gsd-verifier)_
