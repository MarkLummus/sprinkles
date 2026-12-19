---
phase: "17"
slug: "changes-travel-between-the-devices"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-19"
---

# Phase 17 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

The register was authored at plan time (all 19 plans carry a threat model): 99 rows, 81 distinct threats (T-17-01 to T-17-80, plus T-17-SC, which every plan carries). The auditor verified each planned mitigation against the implementation at ASVS level 1, with `block_on: high`, at main 2c9d1c12; it did not scan for new threats. It re-ran the Worker project (8 files, 210 tests) and 22 app test files (1109 tests), all passing. Hosted evidence (the outside checks, MIGRATE, the remote read-back) is taken from `17-RECORD.md`: the auditor may not reach the hosted site or the Cloudflare account. The answers to two look rows (T-17-66) were read from Mark's List by the orchestrator. Nothing here is device-verified.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Device to Worker | A device sends its changes to `/api/changes` and pulls others', behind the Cloudflare Access login on sprinkl.es; same-origin only (`app/src/central/client.js`) | the maker's records (recipes, versions, batches, notes), op keys, revisions |
| Worker to D1 | The Worker decides every change against the stored record and writes `records`, `applied_ops` and `kept_copies` per maker | the maker's records and the kept copies of a clash |
| Another device to this device's store | Pulled records are decided and applied by the repository; an open pen or kept draft holds them back | records written by another device |
| Tab to tab | Tabs of one device share the sync lock and pen locks (Web Locks) and a `sprinkles-sync` BroadcastChannel | lock names and run messages, no record bodies |

---

## Threat Register

| Threat ID | Category | Severity | Disposition | Status | Evidence |
|-----------|----------|----------|-------------|--------|----------|
| T-17-01 | Tampering | high | mitigate | closed | app/src/domain/merge.js:208-210 baseRev against current.rev; a stale different body is clash with keep: current.body; merge.test.js:373-402 (D-09 rows), :48; changes-post.workers.test.js:233-254, :635-648 (Promise.all both orders, "never a lost body") (plans: 17-01) |
| T-17-02 | Tampering | medium | mitigate | closed | merge.js:67-82 own keys by Object.keys, explicit stack, no assignment through a key; :103-116 mergeBatch takes parts named by BATCH_PARTS whole; merge.test.js:260 (row id __proto__, no prototype moved), :561, :570 (UNSAFE_NAMES pinned to UNSAFE_KEYS) (plans: 17-01) |
| T-17-03 | Denial of service | low | mitigate | closed | merge.js:55 MAX_BODY_BYTES 2000000, :125 'toolarge' inside refusalReason, which runs before any merge (:190-191); merge.test.js:556; worker byteSize changes.js:105-109; changes-post.workers.test.js:379 (plans: 17-01) |
| T-17-04 | Tampering | high | mitigate | closed | merge.js:202-204 a locked version answers late with write false, before every rev row; merge.test.js:418-457 (incl. :436 baseRev equal is late), D-11 :301, D-17 :318, :329; changes-post.workers.test.js:256-317 (plans: 17-01) |
| T-17-44 | Tampering | medium | mitigate | closed | merge.js:130-133 madeFrom shape, versionId and carriesUnsafeName(madeFrom.body), inside refusalReason before decideNewBatch's restore or keep (:150-169); merge.test.js:353 (array, other version, non-object body, __proto__) (plans: 17-01) |
| T-17-45 | Tampering | low | mitigate | closed | merge.js:58 VERSION_FIXED recipeId, sheetCode, parentVersionId, parentVersionLabel, createdAt (a superset of the device store's fixed sheetCode and createdAt, repository.js:621, plus the Sheet code rule); :140; merge.test.js:488 per field; :237 batch fixed fields (plans: 17-01) |
| T-17-05 | Tampering | low | mitigate | closed | syncState.js:243-264 entryWords returns plain strings; no dangerouslySetInnerHTML in any non-test file under app/src (grep: one comment, RecipeList.jsx:213); ThisDevicePage.test.jsx:597, :1149 (plans: 17-02) |
| T-17-06 | Information disclosure | high | mitigate | closed | app/worker/changes.js:27-33 both halves of MIXED and KEPT_ONLY bind maker_id = ?1; :52 bind(makerId, ...); central-scan.test.js:59-67 ownerProblems now reads records, applied_ops and kept_copies, planted :137-142; changes.workers.test.js:171 two makers (plans: 17-03) |
| T-17-46 | Information disclosure | medium | mitigate | closed | changes.js:27-28, :33 kept-only statement binds ?1; :20 only absent or 'kept', else null -> api.js:131 400 paging; changes.workers.test.js:182 two-maker kept-only; :159-160 only=records and only= refused (plans: 17-03) |
| T-17-07 | Denial of service | low | mitigate | closed | changes.js:10-25 limit default 25, clamped to 100, after and limit whole numbers by regex and isSafeInteger; api.js:129-131; changes.workers.test.js:140 (500 clamped to 100), :154-168 (400 paging, nothing written) (plans: 17-03) |
| T-17-08 | Tampering | medium | mitigate | closed | app/worker/migrations/0002_sync.sql:16-43 two CREATE TABLE and two CREATE INDEX only, no ALTER, no removal; central-scan.test.js:38-43 reads .sql files, removal scan :87-90, ownerProblems on each .sql statement :114-117 (an ALTER TABLE records without maker_id fails it); schema.workers.test.js:52-93 old-shape trial on UPGRADE_DB, rows deep-equal after (plans: 17-03) |
| T-17-09 | Elevation of privilege | low | mitigate | closed | api.js:87-96 methods per route; :111 405 with Allow before the first D1 call at :121; changes.workers.test.js:225-235 (Allow 'GET, POST' / 'GET'), :297-298 (405 with 0 D1 calls, counted) (plans: 17-03) |
| T-17-10 | Tampering | high | mitigate | closed | app/src/store/db.js:14 DB_VERSION 12, :97-102 guarded creates of kept and syncNotes only; tests/db-upgrade-12.test.js:124 (deep-equal), :165 (failed upgrade stays 11, next open upgrades), :215; phase dir 17-upgrade-walk.mjs (WebKit and Chrome through the old build's Update), 17-RECORD.md:198-199 WALK PASS 30 / 26 (record, not re-observed) (plans: 17-04) |
| T-17-11 | Denial of service | medium | mitigate | closed | 17-upgrade-walk.mjs --failed-upgrade (failedUpgradeEngine, ~:358-420: boot line, stays at 11, next open at 12); db-upgrade-12.test.js:165; 17-RECORD.md:199 upgrade-failed WALK PASS 26 (record) (plans: 17-04) |
| T-17-47 | Repudiation | low | mitigate | closed | 17-upgrade-walk.mjs:273-279 context.route aborts /api/ (acts in Chrome only, :28-33); WebKit compensated by holding the sync lock and recording requests, :130-135 (only GET /api/state allowed); :177-182 syncState compared on its Phase 16 fields only (plans: 17-04) |
| T-17-12 | Tampering | high | mitigate | closed | changes.js:375-383 statement() makes ?1 the maker in every write; :182-192 every read binds makerId; central-scan.test.js:113-148; changes-post.workers.test.js:533 (two makers, same ids), :437 (another maker's kept id clears false) (plans: 17-05) |
| T-17-13 | Tampering | high | mitigate | closed | changes.js:442-447 UPDATE ... AND rev = expectedRev (CAS); :390-428 op row rev read back through a VALUES subquery into applied_ops.rev NOT NULL (0002_sync.sql:22), so a missed write rolls the batch back; :584-606 re-read and re-decide; changes-post.workers.test.js:635-648 Promise.all both orders, :689-736 rollback and retry (plans: 17-05) |
| T-17-14 | Denial of service | medium | mitigate | closed | changes.js:62-86 1 MiB (Content-Length and bytes), 50 changes, 100 clears, all in readChanges, which api.js:117-118 runs before the first D1 call (:121); 2,000,000 bytes a record in decideChange (merge.js:125), reached after the read batch but unreachable through the 1 MiB cap; changes.js:558, :605 three tries then 503 busy; changes-post.workers.test.js:470-507 (0 D1 calls), :710 (plans: 17-05) |
| T-17-15 | Repudiation | low | mitigate | closed | changes.js:295-304 a logged opKey is a repeat; :495 no write for a repeat; :534-543 answered from the log; changes-post.workers.test.js:148, :159, :291 (plans: 17-05) |
| T-17-16 | Spoofing | medium | accept | closed | Accepted in 17-05-PLAN threat table and flagged as A14 in 17-05-SUMMARY Threat Flags; backed by changes.js:69 415 for a non-JSON Content-Type (changes-post.workers.test.js:471-472) and the hosted login on /api/changes, 17-RECORD.md:378 OUTSIDE PASS 302 (record) (plans: 17-05) |
| T-17-17 | Tampering | medium | mitigate | closed | changes.js:311-317 decideChange runs on every live change; merge.js:126 unsafe on body, :132 on madeFrom.body, both before any merge, restore or keep; changes-post.workers.test.js:346 (unsafe refused, nothing written) (plans: 17-05) |
| T-17-48 | Tampering | high | mitigate | closed | changes.js:262-278 guardsFor (lock, code, stands), :403-418 folded into the op row's NOT NULL read-back; changes-post.workers.test.js:752-803, :806-827, :841-924 (Promise.all both orders, it.each) (plans: 17-05) |
| T-17-49 | Tampering | low | mitigate | closed | changes.js:297-302 repeat honoured only when logged.tbl and logged.id match, else refused opkey; changes-post.workers.test.js:387 (plans: 17-05) |
| T-17-50 | Denial of service | low | mitigate | closed | changes.js:165, :180-192 every list bound once as JSON through json_each; :509 the read-back likewise; changes-post.workers.test.js:545 (50 changes and 100 clears answered in full) (plans: 17-05) |
| T-17-18 | Tampering | high | mitigate | closed | repository.js:228-287 checkItems (recordProblems = the import's validators + unsafe scan + schemaVersion bound, transfer.js:678-697; both Sheet code rules :244-253) runs at :315 before any write; :345-358 a failing record becomes a setAside note, never written; sync-apply.test.js:564-602 (plans: 17-06) |
| T-17-19 | Tampering | high | mitigate | closed | mergeApply.js:43 guarded -> hold; repository.js:189-193 isGuarded, :300, :336-344 hold writes incoming only; sync-apply.test.js:609-654, :1398-1560 per guard (scope narrowed by Mark to the record a pen or draft edits, quick 261218-ppi) (plans: 17-06) |
| T-17-20 | Information disclosure | medium | mitigate | closed | repository.js:1130-1167 waitingChanges reads recipes, versions, batches, syncMeta, syncNotes only (no drafts store); sync-apply.test.js:142 (a kept draft is never listed) (plans: 17-06) |
| T-17-21 | Tampering | low | mitigate | closed | repository.js:420 FILE_STORES excludes kept, :863-865 importAll writes FILE_STORES only; transfer.js:838-841 keptCopies exported only; transfer.test.js:2027 (import leaves kept unchanged), :2040 (plans: 17-06) |
| T-17-51 | Tampering | high | mitigate | closed | repository.js:1263-1268 a guarded record's answer body goes to syncMeta incoming (answer: true), the record is not written; guard = device pens (DeviceState.jsx:100 devicePenVersionIds) + drafts store (repository.js:137); sync-apply.test.js:266, :288-324, :1098, :1560-1598 (plans: 17-06) |
| T-17-52 | Tampering | high | mitigate | closed | mergeApply.js:41 skip at or below the base rev; repository.js:328 apply/adopt keep an incoming only above the new rev; :1256 applySent drops incoming at or below the answer seq; applyHeld :1398-1419 and retrySetAside :1337-1350 go through landItems -> decideItem with every input; sync-apply.test.js:493, :819, :834, :849 (plans: 17-06) |
| T-17-53 | Tampering | medium | mitigate | closed | repository.js:244-253 Sheet code rules (changed and duplicate), :255-285 reference gates to a fixed point; retried by retrySetAside; sync-apply.test.js:525, :547, :564, :572, :778 (plans: 17-06) |
| T-17-22 | Information disclosure | high | mitigate | closed | app/src/central/client.js:147 the one transport call; literal /api/ paths :170, :175, :182, :191; tests/hosting-repo.test.js unchanged in 185b1558..HEAD, clientProblems :106, networkCalls :127, and passing at audit time (plans: 17-07) |
| T-17-23 | Spoofing | high | mitigate | closed | client.js:151 redirect 'manual'; :40 opaqueredirect -> signedOut before any body read; :60-67 non-200 or non-JSON 200 -> failed; client.test.js:26, :38, :228 (plans: 17-07) |
| T-17-24 | Tampering | medium | mitigate | closed | tests/fake-central.js:40, :257 the fake decides by decideChange and sendOrder from src/domain/merge.js; tests/api-contract.js:286ff sequence cases; worker/contract.workers.test.js:103-111 and tests/fake-central.test.js:137 run the same API_SEQUENCES (clash, lateBatch, lateChild, restore, merged) (plans: 17-07) |
| T-17-55 | Tampering | medium | mitigate | closed | client.js:70-125 isChangesPage and isSendAnswer, :184, :197 -> failed; client.test.js:161 (string rev, missing cursor), :236 (a result missing), :242, :261 (plans: 17-07) |
| T-17-25 | Tampering | medium | mitigate | closed | app/src/central/sync.js:269-283 navigator.locks 'sprinkles-sync' ifAvailable, :249-267 lease row fallback (repository.js:1081-1098); :255 neither -> run proceeds on the store's op log and CAS; sync.test.js:235-335 (plans: 17-08) |
| T-17-26 | Denial of service | medium | mitigate | closed | sync.js:22, :338-349 three tries a request then RunStop; no interval: sync.test.js:1174, DeviceState.events.test.jsx:262; sync.test.js:336-391 (plans: 17-08) |
| T-17-27 | Repudiation | medium | mitigate | closed | changes.js:295-304, :534-543 the op log answers the repeat; sync.js:48-57 opKey from tbl, id, baseRev, body; tests/sync-ladder.test.js:347, :359 (lost answer, no second copy) (plans: 17-08) |
| T-17-28 | Tampering | low | accept | closed | Accepted in 17-08-PLAN threat table and flagged at sync.js:48-50 (fingerprint fallback only where crypto.subtle is missing, :53-54); the hosted address is https (17-RECORD.md OUTSIDE lines) (plans: 17-08) |
| T-17-56 | Denial of service | medium | mitigate | closed | sync.js:450-457 newWork only on an ok end; repository.js:1057-1076 recordSyncOutcome writes syncState only and never calls changed(); sync.test.js:620 (no store-change signal), :1043 (newWork per end) (plans: 17-08) |
| T-17-57 | Information disclosure | medium | mitigate | closed | sync.js:389-392 once-per-device only=kept pull from 0 with moveCursor false, then keptPulled; sync.test.js:802, :814; tests/sync-ladder.test.js:718 (late joiner) (plans: 17-08) |
| T-17-71 | Repudiation | high | mitigate | closed | sync.js:436-444 ok end writes lastCheckedAt and failed false; failed or updating end writes failed true; no other end touches either; :214 a new engine reads failed from the device row; sync.test.js:488 (per end and over a new engine), :521 (plans: 17-08) |
| T-17-72 | Tampering | high | mitigate | closed | sync.js:397 the run sends waitingChanges; repository.js:1151-1154 an unanswered send is listed as sent (body and rev) first; tests/sync-ladder.test.js:737 three-step, :771 one opKey, :795 merged-answer (plans: 17-08) |
| T-17-73 | Tampering | high | mitigate | closed | sync.js:238-241 guarded() hands the repository a function joining this tab's pens at call time; repository.js:139-143, :191 called at each record's decision; sync.test.js:684 (pen opened after the engine's read is held) (plans: 17-08) |
| T-17-29 | Tampering | high | mitigate | closed | DeviceState.jsx:100 openPens feeds the guard; :204-212 applyHeld only when a pen closes; sync-apply.test.js:308 (pen still open leaves it held), :314; DeviceState.test.jsx:233 (plans: 17-09) |
| T-17-30 | Information disclosure | low | mitigate | closed | app/src/main.jsx:22 the only importer of DeviceState.jsx, mounted inside __CENTRAL_STORE__ (:73, :85); main.jsx unchanged in the phase; hosting-repo.test.js:277 deviceStateImporters, planted :320-324, unchanged and passing (plans: 17-09) |
| T-17-58 | Tampering | medium | mitigate | closed | app/src/ui/openPens.js:34-58 shared Web Lock 'sprinkles-pen:<key>' held while open, :91-107 devicePenVersionIds reads every held pen lock; openPens.test.js:87 (fake locks object, second tab); 17-RECORD.md:30 sync-two-tabs WALK PASS 40 (record) (plans: 17-09) |
| T-17-74 | Tampering | high | mitigate | closed | openPens.js:62-71 the key is in this tab's set before the lock is asked for; repository.js:139-143 pens read at each decision; openPens.test.js:179; sync-apply.test.js:1067, :1079 (plans: 17-09) |
| T-17-75 | Tampering | high | mitigate | closed | app/src/ui/useBatchRecording.js:460-462 saveBatch(record, { expected: amendedFrom }) then getBatch read-back; RecipePage.staleBatchPen.test.jsx:167 (other part), :183 (same part), :199, :226 (plans: 17-09) |
| T-17-76 | Tampering | medium | mitigate | closed | Flagged as not held by the guard; covered at the save: saveBatch with expected (useBatchRecording.js:460), saveRecipe with expected (RecipePage.jsx:452), saveVersion with expected (useVersionPen.js:257), saveFirstVersionOver with expected (repository.js:597-641); 17-RECORD.md Open at UAT names the gap (plans: 17-09) |
| T-17-80 | Tampering | high | mitigate | closed | app/src/ui/RecipeBand.jsx filledFromRef (set at mount and at each opening), onSave(renamed, filledFrom); RecipePage.jsx:450-455 saveRecipe(next, { expected }) then getRecipe read-back; RecipePage.staleRename.test.jsx:152 (stale form), :189 (unchanged form), :205 (newer prop under open Rename) (plans: 17-09) |
| T-17-31 | Repudiation | medium | mitigate | closed | syncState.js barLine: Sign in again state 'attention' vs Offline state 'offline'; Shell.sync.test.jsx:463 (different words and states, SIGN-04) (plans: 17-10) |
| T-17-59 | Repudiation | low | mitigate | closed | app/src/ui/Shell.jsx:24-32 navigator.onLine through the online and offline events, :348 offline: sync.offline or !online; Shell.sync.test.jsx:456 (no run), :475 (plans: 17-10) |
| T-17-77 | Repudiation | high | mitigate | closed | Shell.jsx:341-352 barLine given failed from the engine's stored state, only once known; Shell.sync.test.jsx:388 (first render), :413 (run in progress), :421 (return from Offline), never Up to date before an ok end (plans: 17-10) |
| T-17-33 | Tampering | low | mitigate | closed | No dangerouslySetInnerHTML in non-test app/src (grep); ThisDevicePage.test.jsx:597 (entries render as text, T-17-33), :1149 (plans: 17-11) |
| T-17-34 | Information disclosure | medium | mitigate | closed | DeviceState.jsx:227-235 flushAllKeptDrafts before leaving; drafts never listed for sending (repository.js:1130-1167; sync-apply.test.js:142); ThisDevicePage.test.jsx:823, :902 (plans: 17-11) |
| T-17-35 | Spoofing | low | mitigate | closed | app/src/ui/signinAddress.js:38-42 withSignin, moved unchanged (function bodies identical to FirstCopyPanel.jsx at 185b1558, re-checked by diff); DeviceState.jsx:40, :235 the address is the literal '/this-device' (plans: 17-11) |
| T-17-60 | Tampering | medium | mitigate | closed | DeviceState.jsx:228-235 navigate only when flushAllKeptDrafts() === true, else 'flush-failed'; ThisDevicePage.jsx:180 refusal said; ThisDevicePage.test.jsx:841 (false answer), :851 (throw) (plans: 17-11) |
| T-17-78 | Repudiation | high | mitigate | closed | ThisDevicePage.jsx:217-230 pageBlock given sync.failed and lastCheckedAt, only when known; sync.js:466-472 no lastResult after a failed end; ThisDevicePage.test.jsx:418 (first render), :458 (failed press, no Result line), :477 (press goes through) (plans: 17-11) |
| T-17-32 | Tampering | high | mitigate | closed | app/src/ui/useSyncNotice.js:55-65 page revision rises only with no pen or Rename open, else marked; :72-82 once on close; router.jsx:99, :117, :152; useSyncNotice.test.jsx:195-254, :406-460 (plans: 17-12) |
| T-17-61 | Tampering | medium | mitigate | closed | router.jsx:107-113 Rename registers an open pen (recipes:<id> since quick 261218-ppi, not the version as planned) and holding includes renaming (:99); useSyncNotice.test.jsx:223, :488, :595 (half-typed Rename kept, also over a real engine) (plans: 17-12) |
| T-17-36 | Denial of service | medium | mitigate | closed | DeviceState.jsx:173-175 no debounce while a run is in progress; sync.js:403, :453 newWork only for a body not listed in the run (sent or refused); DeviceState.events.test.jsx:323, :364 (plans: 17-13) |
| T-17-37 | Denial of service | medium | mitigate | closed | Events only (DeviceState.jsx:7-14, no setInterval: DeviceState.events.test.jsx:262); coalesced runs sync.js:530-553 (sync.test.js:236); small pages sync.js:25 PULL_LIMIT 25, :26 10 changes a send, Worker max 100 (changes.js:11); readings: local harness in 17-RECORD.md "## CPU". The hosted Cloudflare CPU reading is not read yet (waits on check-sync-mac-ipad, as plan 17-16 schedules it) (plans: 17-13) |
| T-17-62 | Denial of service | low | mitigate | closed | DeviceState.jsx:176-178 a busy end runs once more on another tab's ran message when something waits; DeviceState.events.test.jsx:438, :468, :481 (plans: 17-13) |
| T-17-38 | Information disclosure | medium | mitigate | closed | phase-16 dir 16-row-check.mjs:98-100 refuses an email, a standing 32-hex run and CLOUDFLARE_API_TOKEN; re-run at audit over 17-device-checks.md: ROWS PASS 16 rows (plans: 17-14) |
| T-17-39 | Tampering | high | mitigate | closed | 17-sync-walk.mjs:107-110 CLOUDFLARE_ variables removed, :237-239 every wrangler d1 call --local on the scratch site's dev config; the plan's grep gate (wrangler deploy, 'deploy', --remote, CLOUDFLARE_API_TOKEN) re-run at audit: 0 in 17-sync-walk.mjs and 0 in 17-sync-conform.mjs (plans: 17-14) |
| T-17-63 | Tampering | medium | mitigate | closed | As T-17-39: 17-sync-walk.mjs:107-110, :237-249; 17-sync-conform.mjs writes through the walk's helpers (its :45 import); grep gate 0 in both (plans: 17-14) |
| T-17-40 | Repudiation | medium | mitigate | closed | 17-sync-conform.mjs:1200-1201 WebKit and Chrome; :35-36, :401-402 --selftest shifts the item 2 px and requires FAIL; 17-RECORD.md:31 conform17 CONFORM PASS 336 (record) (plans: 17-15) |
| T-17-64 | Tampering | low | mitigate | closed | 17-sync-conform.mjs:12 own scratch folder sprinkles-17-conform (the walk's is sprinkles-17, 17-check.sh's sprinkles-17-check, :7-9, :73); wave order is process (plans: 17-15) |
| T-17-41 | Information disclosure | high | mitigate | closed | Re-run at audit over 17-RECORD.md: 0 email shapes, 0 standing 32-hex runs, 0 CLOUDFLARE_API_TOKEN; the read-back at 17-RECORD.md:401-410 names tables only; deploy lines use placeholders for the workers.dev and login hosts (:348) (plans: 17-16) |
| T-17-42 | Elevation of privilege | high | mitigate | closed | app/scripts/deploy-checks.mjs:152 /api/changes?after=0&limit=1 among the outside targets; deploy.test.mjs asked-address lists include it; hosted run 17-RECORD.md:378 OUTSIDE PASS 302 -> the Access login (record, not re-observed) (plans: 17-16) |
| T-17-43 | Tampering | high | mitigate | closed | 17-RECORD.md:15-17 PHASE17 PASS at ea17f678 from a clean tree; deploy from 2650b82c (:344); re-checked: git diff ea17f678 2650b82c lists 0 files outside .planning/; deploy.mjs GATE lines, MIGRATE PASS and DEPLOY PASS at 17-RECORD.md:351-384 (record) (plans: 17-16) |
| T-17-65 | Information disclosure | medium | mitigate | closed | The gate pattern \b[0-9a-f]{32}\b matches a standing 32-hex run and not the record's 40-character commit hashes; re-run at audit: 0 hits, 0 email shapes, 0 token name in 17-RECORD.md (plans: 17-16) |
| T-17-66 | Repudiation | medium | mitigate | closed | Every "Before the deploy" row was answered before the deploy started (2026-12-19T14:41:58Z): the three decide rows (17-RECORD.md:319, 17-HOLD.md:162, 2026-12-18), look-sync-narrow-entry-list (17-RECORD.md:324, 2026-12-19), and on Mark's List look-sync-entry-words (note "approve", resolvedAt 2026-12-17T02:15:55Z) and look-sync-page-without-signin (note "approve until Phase 18", resolvedAt 2026-12-17T02:16:16Z), read by the orchestrator on 2026-12-19 (plans: 17-16) |
| T-17-54 | Tampering | high | mitigate | closed | repository.js:26-53 putVersionChecked, :37 'has-child' inside the readwrite transaction; RecipePage.jsx:385 canSaveOver false when a version names it as parent; repository.test.js:879, :896; RecipePage.stalePen.test.jsx:230 (child gained in another tab), :270-281 (plans: 17-17) |
| T-17-67 | Repudiation | high | mitigate | closed | syncState.js:61-64 failed (not offline) answers Couldn't send or Couldn't check before any later state; syncState.test.js:362 every combination with failed true and waiting 0 never answers Up to date (plans: 17-18) |
| T-17-68 | Tampering | high | mitigate | closed | mergeApply.js:48-52 an unanswered send counts as waiting; repository.js:201-204 isWaiting includes row.sent; :1151-1154 the sent body is listed first; sync-ladder.test.js:737, :771 (one opKey), :795; sync-apply.test.js:886-1065 (plans: 17-19) |
| T-17-69 | Tampering | high | mitigate | closed | repository.js:133-143, :189-193 the pens function is called at each record's decision inside the transaction; sync-apply.test.js:1067, :1079, :1098, :1113 (plans: 17-19) |
| T-17-70 | Tampering | high | mitigate | closed | repository.js:669-693 saveBatch with expected merges by part (mergeBatch) and sets the syncMeta base to expected; sync-apply.test.js:1149-1245; sync-ladder.test.js:818-850 (plans: 17-19) |
| T-17-79 | Tampering | high | mitigate | closed | repository.js:724-749 saveRecipe with expected sets base to expected and rev one below (never below 0), holding the stored recipe; sync-apply.test.js:1246-1397 (incl. :1285 the store's answer); sync-ladder.test.js:866 (plans: 17-19) |
| T-17-SC | Tampering | high | accept | closed | Accepted in all 19 plans (no install); re-checked: no package.json, package-lock.json or other dependency manifest changed in 185b1558..HEAD (plans: all 19) |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-17-01 | T-17-16 | A request through Access with a JSON body is the maker's own; a non-JSON Content-Type is refused with 415 and the hosted address answers only behind the login (A14). | plan threat model (approved with the plans) | 2026-12-15 |
| AR-17-02 | T-17-28 | The fingerprint falls back from crypto.subtle only where it is missing; the hosted address is https, so the fallback does not run there. | plan threat model (approved with the plans) | 2026-12-15 |
| AR-17-03 | T-17-SC | No install in 19 plans; no dependency manifest changed in 185b1558..HEAD. | plan threat model (approved with the plans) | 2026-12-15 |

*Accepted risks do not resurface in future audit runs.*

---

## Notes outside the register

- T-17-14: the 2,000,000-byte check on a record runs inside `decideChange`, after one D1 read batch, where the plan put it before any D1 call. A body that size cannot pass the 1 MiB request cap, which does run before any D1 call.
- T-17-37: the Cloudflare CPU reading is not taken yet; it waits on `check-sync-mac-ipad`. Phase 16 read 22.82 ms on one request, over the 10 ms free limit; D-14 leaves that decision to Phase 18.
- T-17-47: the upgrade walk's `/api/` abort works only in Chrome; in WebKit the walk holds the sync lock and records the requests instead.
- T-17-61: Rename now registers the recipe key, not the version as planned (quick 261218-ppi); still mitigated and tested.

---

## Security Audit Trail

## Security Audit 2026-12-19

| Metric | Count |
|--------|-------|
| Threats found | 81 |
| Closed | 81 |
| Open | 0 |
