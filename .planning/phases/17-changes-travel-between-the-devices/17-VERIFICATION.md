---
phase: 17-changes-travel-between-the-devices
verified: 2026-12-19T15:20:00Z
status: human_needed
score: 5/6 must-haves verified
covered_files:
  - .planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-01-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-02-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-02-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-03-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-03-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-04-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-04-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-05-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-05-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-06-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-07-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-07-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-08-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-09-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-09-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-10-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-10-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-11-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-12-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-12-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-13-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-13-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-14-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-14-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-15-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-15-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-16-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-16-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-17-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-17-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-18-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-18-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-19-PLAN.md
  - .planning/phases/17-changes-travel-between-the-devices/17-19-SUMMARY.md
  - app/src/central/sync.js
  - app/src/domain/merge.js
  - app/src/domain/syncState.js
  - app/src/store/repository.js
  - app/src/ui/DeviceState.jsx
  - app/src/ui/Shell.jsx
  - app/src/ui/openPens.js
  - app/worker/changes.js
covered_digest: "v4:sha256:eb3294e718e8a73f4e10c79c91f6122c05cc7f8be9edb06510883e8ce3190c7f"
behavior_unverified: 0
overrides_applied: 0
gaps: []
human_verification:
  - test: "check-sync-mac-ipad: save a recipe, version and batch on the Mac, open the iPad, then save on the iPad and return to the Mac"
    expected: "Each save shows on the other device after its next sync (open, return to the app, online, a second after a save, Send now); the bar reads Up to date on both; the central store holds the records"
    why_human: "Every walk ran in Playwright WebKit and desktop Chrome against the local dev entry, never the iPad, never Access, never sprinkl.es. STORE-01 against a real maker row is not read by anyone (the remote read-back named table names only, by design)."
  - test: "check-sync-clash-two-devices: change the same part of one batch on two devices while offline, then different parts"
    expected: "Different parts: both changes land. Same part: the later save to reach the store wins, the other copy is kept, the maker is told in To look at, and no new screen appears"
    why_human: "CLASH-02 is proved at the Worker in workerd and in the two-device ladder, not on two real devices over the real Worker and Access."
  - test: "check-sync-pen-open-ipad and check-sync-two-tabs-ipad: leave a pen open and a draft kept on one device, change the same record on the other and sync"
    expected: "The open pen and the kept draft are untouched; the bar says N changes not shown; the page says it was updated from another device once the pen closes"
    why_human: "The pen guard rests on Web Locks across tabs (navigator.locks). Walked in WebKit and Chrome on the Mac; Safari on the iPad is unobserved. Row 15 (check-sync-pen-lets-rename-and-batch-in) has not been walked by anyone, even in WebKit."
  - test: "check-sync-sign-in-again: let the Cloudflare session run out, press Sign in again, sign in"
    expected: "The bar says Sign in again (not Offline); signing in returns to /this-device; nothing waiting is lost"
    why_human: "Open assumptions A5 (a POST after a run-out session answers as an opaque redirect on the iPad) and A11 (the sign-in page returns the maker to the address it was given) are 'not observed on the iPad' per 17-RECORD.md. Note the return address is the This device page (K57), not the page the maker was on before; whether that satisfies SIGN-04's 'where they were' is Mark's call."
  - test: "check-sync-offline-ipad, check-sync-under-724-ipad, check-sync-print"
    expected: "Offline reads Offline then Up to date after a send; between 724 and 1099 wide the bar fits Update and the sync state; the sync state never shows on the printed Sheet; the screen reader announces each state change"
    why_human: "Device, real print and VoiceOver behaviour. The conform frame hw724 (the bar at 724 with Update offered) is still not measured (17-RECORD.md)."
  - test: "check-sync-held-change-says-so"
    expected: "A change held back by a kept draft or open pen is named in the bar and on This device in words"
    why_human: "Built in quick 261218-t4l after Mark's answer 'narrow-and-say'; never seen on a device. Code review warnings WR-01 and WR-02 bear on this display (see Gaps Summary)."
  - test: "Mark's decision on bug-p17-stale-rename-over-own-unsent-save (see truth 5)"
    expected: "Mark answers Fix, Defer or Not-a-bug; if the residual is accepted, record it as an override on truth 5"
    why_human: "The project rule is that Mark triages bug rows; the verifier does not decide whether a known silent-loss corner is acceptable."
  - test: "Cloudflare CPU reading after check-sync-mac-ipad"
    expected: "Workers CPU time per route read through the read-only MCP; known risk of over 10 ms on the free plan (Phase 16 read 22.82 ms once)"
    why_human: "Waits on the first real two-device run. The 10 ms limit is Phase 18's decision (D-14), not a Phase 17 gate."
---

# Phase 17: Changes travel between the devices Verification Report

**Phase Goal:** A save on any device, made with or without a connection, reaches the central store and shows on the other devices the next time they sync; the maker can always see the sync state in words; a clash never loses a change silently; and nothing that arrives from another device destroys work in progress
**Verified:** 2026-12-19T15:20:00Z
**Status:** human_needed
**Re-verification:** No, initial verification

## Summary

The code is present, substantive and wired for every requirement. I read the clash rule, the Worker's send and pull, the engine, the provider that starts runs, the status line words and the repository's apply and guard paths. I re-ran the targeted suites and they pass. The phase stays short of a full pass for two reasons:

1. Nothing has been seen on Mark's iPad or Mac against the deployed Worker. All eight device rows are open.
2. One acknowledged corner can still lose a change silently (a Rename across two tabs of one device), which the goal's "never loses a change silently" does not allow. It sits on an open bug row for Mark to triage. I did not invent a verdict on it.

No FAILED must-have, no missing artifact, no unwired link and no debt marker (`TBD`, `FIXME`, `XXX`) was found in the phase's files.

## Goal Achievement

### Observable Truths

The ROADMAP's five success criteria are the contract. Criterion 4 is split in two because its two halves resolve differently.

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | A recipe, version or batch saved with no connection is kept, sent when the connection returns, held in the central store, shows on another device at its next sync (open, online, return, after a save, Send now); a failed or repeated send loses nothing and duplicates nothing | VERIFIED (code and tests); real devices open | `app/src/store/repository.js` `waitingCount`/`waitingChanges` (line ~1103-1165) derive "waiting" from body versus syncMeta base, so an offline save is kept by construction. `app/src/central/sync.js` `execute()` pulls, sends in `sendOrder` chunks, pulls again; three tries at 0/1 s/3 s. `app/src/ui/DeviceState.jsx` starts a run on open, `online`, `visibilitychange`, `pageshow`, one second after a store change, and Send now; no timer (decision 7). Worker `app/worker/changes.js` `applyChanges` logs every opKey in `applied_ops` and answers a repeat from the log; tests "a repeat of an applied opKey answers the stored result and writes nothing", "two sends of one opKey answer the same result, leave one op row", and the rollback-and-decide-again tests, all in `changes-post.workers.test.js` (passes). The 2650b82c deploy is recorded as DEPLOY PASS with `applied_ops` and `kept_copies` read back remotely. Not seen on a device. |
| 2 | The app chrome always says the sync state in words, announces it to a screen reader, never shows it on the printed Sheet; a run-out sign-in says "Sign in again" (different from offline) and signing in returns the maker with no waiting change lost | VERIFIED (code and tests); device rows open | `app/src/domain/syncState.js` `barLine`/`whichState` give the order Sign in again, Update needed, Couldn't send, Couldn't check, N things to look at, Offline, Sending, N changes waiting, N changes not shown, Up to date; offline hides Sign in again (a separate word). `app/src/ui/Shell.jsx` renders it through `BarStatusItem` in every state on a joined device and feeds `spokenLine` to a `role="status"` `aria-live="polite"` region. `app/src/central/client.js:40` maps an opaque redirect to `signedOut`, `redirect: 'manual'` at line 151. `DeviceState.jsx` `signIn` flushes every kept draft and only then navigates with the `signin` parameter; waiting changes live in IndexedDB so none is dropped. Print: the Mac walk `--print` passes; the iPad, real print and VoiceOver are not observed. Assumptions A5 and A11 are "not observed on the iPad" (17-RECORD.md). |
| 3 | A change arriving from another device never destroys an open pen or a kept draft, the maker is told the page they are on was updated from another device, and one bad record is set aside and reported while the rest goes through | VERIFIED (code and tests); device rows open; two display warnings | `repository.applyPulled`/`applySent`/`applyHeld`/`retrySetAside` take `openPens` and hold a guarded record's incoming on its `syncMeta` row instead of writing it. `app/src/ui/openPens.js` shares pens across tabs by Web Lock, read again at each record's decision (plan 17-19). Tests in `src/store/sync-apply.test.js` (a pen holds only its own version; a held record applies after the pen closes; "sets aside a version whose recipe is not stored ... and applies the rest of the page"; "a body that is not JSON is set aside"; a pull never goes through `importAll`). `useSyncNotice.js` is wired from `router.jsx` and `EditRoute.jsx`. 284 tests across `sync-apply`, `openPens`, `DeviceState`, `Shell.sync`, `useSyncNotice` and `ThisDevicePage` pass. Warnings WR-01 and WR-02 (17-REVIEW.md) can leave the held list stale or drop the counts on a failed held read. Safari on the iPad is unobserved. |
| 4a | The central store decides the order, never a device's clock; two devices saving the same content is not a clash; different parts of one batch both land; the same part is last-to-reach-the-store-wins with the other copy kept and the maker told, with no new screen; a version that has a batch or a child stays unchanged, a late edit is kept as a copy | VERIFIED (code and tests); real two-device run open | `app/src/domain/merge.js` `decideChange` has no time input; equality is `sameRecord`; batches merge by part (`mergeBatch`, churn and tasting); a locked version answers `late` and writes nothing; a clash writes the incoming body and keeps the stored one. `app/worker/merge.js` and `app/src/domain/merge.js` are byte-identical (diff exit 0), as are the two `canonical.js`. In `changes.js` the only clock use is `created_at`/`updated_at`/`kept_at` columns; the order is the per-maker `seq` counter and the rev check, and a write batch rolls back whole if a record moved, a lock appeared or a Sheet code was taken between read and write (tests "a version edit and what locks the version, at once", "two new versions with one Sheet code", "a D-11 restore and what races it"). Device-side `has-child` refusal: `repository.js:37`, `CreationPage.jsx:164`. `merge.test.js`, `changes-post`, `changes`, `contract` Worker tests pass (126 Worker tests). |
| 4b | A clash never loses a change silently (the goal's wording) | UNCERTAIN (WARNING, Mark's decision) | Known residual, recorded in `17-19-SUMMARY.md` "Known gaps" and `17-HOLD.md`, on Mark's List as `bug-p17-stale-rename-over-own-unsent-save`: with two tabs on one device, a pull lands, tab 2 saves its own Rename over it (unsent), then tab 1's form (filled before the pull) saves. The row is left alone, the send goes through, and the pulled change is gone with no kept copy. This contradicts "never silently" in one corner. It is narrow (one maker, two tabs, a Rename, a particular order) and the fix was declined in planning because lowering the rev there would make clashes of the device's own saves. I confirmed the shape in `repository.saveRecipe` (lines ~714-747: when the stored recipe differs from its base the row is "left alone"). Per project rule, Mark triages bug rows; I did not decide it. |
| 5 | Export works from the device's own copy at any time; imported records are sent on as changes; an import never deletes | VERIFIED (code and tests) | `repository.exportAll` reads the eight stores plus `kept` in one readonly transaction and adds `keptCopies`. `importAll` only `put`s inside one transaction ("nothing is ever deleted (D-14)"), then calls `changed()`. Because "waiting" is derived (body differs from the syncMeta base), imported records are listed by `waitingChanges` and go out on the next run. The `--import` walk passes (`WALK PASS 22 checks`). Pulls never use `importAll` (test at `sync-apply.test.js:750`). |

**Score:** 5/6 truths verified (0 present but behavior-unverified). Truth 4b is UNCERTAIN and routes to Mark.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/src/domain/merge.js` | The one clash rule, pure | VERIFIED | 261 lines, `decideChange`, `mergeBatch`, `sendOrder`; imports only `canonical.js` |
| `app/worker/merge.js`, `app/worker/canonical.js` | Byte copies for the Worker | VERIFIED | `diff` against `app/src/domain/` exits 0; the `parity` step of 17-check.sh is recorded PASS |
| `app/worker/migrations/0002_sync.sql` | `applied_ops`, `kept_copies` | VERIFIED | Both tables with maker-scoped keys; remote read-back names both tables |
| `app/worker/changes.js` | GET and POST `/api/changes` | VERIFIED | 606 lines; one read batch, one write batch, three tries, 503 busy |
| `app/src/central/sync.js` | The engine | VERIFIED | 633 lines; lock then lease, pull, send, pull, held; repository and `client.js` only |
| `app/src/central/client.js` | `getChanges`, `postChanges` | VERIFIED | Same-origin `/api/`, no redirect followed, opaque redirect read as signed out |
| `app/src/domain/syncState.js` | The words | VERIFIED | 297 lines; pure, one function per surface |
| `app/src/ui/DeviceState.jsx`, `Shell.jsx`, `ThisDevicePage.jsx`, `openPens.js`, `useSyncNotice.js` | Events, bar, page, pens, notice | VERIFIED | All imported and used (see key links) |
| `app/src/store/repository.js` sync methods | Additive repository seam | VERIFIED | `waitingChanges`, `markSent`, `applySent`, `applyPulled`, `heldBehindDrafts`, `applyHeld`, `retrySetAside`, `lookAtEntries`, `pendingClears`, `takeSyncLease` |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `main.jsx` | `DeviceStateProvider` | mounted when the build has the central store and the device has joined | WIRED | lines 78-90 |
| `DeviceStateProvider` | `createSync` | one engine per mount, `openPens: devicePenVersionIds`, `tabPens: openPenVersionIds` | WIRED | `DeviceState.jsx:99-104` |
| `DeviceStateProvider` | run events | open, online, visibility, pageshow, store change +1 s, Send now, another tab's `ran` | WIRED | `DeviceState.jsx:138-187` |
| `sync.js` | `/api/changes` | `client.getChanges` / `client.postChanges` | WIRED | `execute()` |
| `sync.js` | the device store | `repository.applyPulled/applySent/markSent/...` only | WIRED | no `idb` import in the module |
| `Shell.jsx` | `barLine`, `spokenLine`, `BarStatusItem` | state from `useDeviceState().sync`; live region | WIRED | lines 338-400, 757, 814 |
| `router.jsx`, `EditRoute.jsx` | `useSyncNotice` | the updated-from-another-device notice | WIRED | `router.jsx:117`, `EditRoute.jsx:80` |
| Worker `changes.js` | `decideChange` | `decideAll` per change in `sendOrder` | WIRED | `changes.js:317` |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| Bar status item | `barLine(...)` inputs | `sync` snapshot from engine reads of IndexedDB (`waitingCount`, `lookAtEntries`, `heldBehindDrafts`, `deviceSyncState`) | Yes | FLOWING |
| Pulled records | `applyPulled(page)` | `GET /api/changes` over D1 `records` and `kept_copies` | Yes | FLOWING (local workerd and fake; the deployed Worker is not read with a real maker's data) |
| Sent changes | `postChanges` body | `waitingChanges` listing | Yes | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Clash rule, state words, engine, apply | `npx vitest run --project app src/domain/merge.test.js src/domain/syncState.test.js src/central/sync.test.js src/domain/mergeApply.test.js` | 4 files, 250 tests passed | PASS |
| Worker send and pull | `npx vitest run worker/changes-post.workers.test.js worker/changes.workers.test.js worker/contract.workers.test.js` | 3 files, 126 tests passed | PASS |
| Apply paths, pens, provider, bar, notice, page | `npx vitest run --project app src/store/sync-apply.test.js src/ui/openPens.test.js src/ui/DeviceState.test.jsx src/ui/Shell.sync.test.jsx src/ui/useSyncNotice.test.jsx src/ui/ThisDevicePage.test.jsx` | 6 files, 284 tests passed | PASS |
| Worker parity | `diff app/worker/merge.js app/src/domain/merge.js`; same for `canonical.js` | identical | PASS |

I did not run the full suite, `17-check.sh`, the deploy or any Cloudflare command, as instructed. The orchestrator's figures (213 files, 7239 tests; `PHASE17 PASS` at ea17f678) are taken from `17-RECORD.md` and not re-measured here.

### Probe Execution

No `scripts/*/tests/probe-*.sh` exists for this phase; its probes are the `17-*.mjs` walks run by `17-check.sh`. I did not run them (instruction). `17-RECORD.md` records them PASS in Playwright WebKit and Chrome on the Mac against the dev entry. That is the orchestrator's run, not mine.

### Requirements Coverage

All eleven IDs appear in at least one PLAN's `requirements:` and in `REQUIREMENTS.md` mapped to Phase 17. No ID is orphaned. `REQUIREMENTS.md` still shows all eleven as Pending (and ROADMAP shows 17-16 unticked, "18/19 plans executed"); updating those is bookkeeping for the orchestrator after this verdict.

| Requirement | Source plans | Description | Status | Evidence |
|-------------|--------------|-------------|--------|----------|
| STORE-01 | 03, 05, 07, 14, 16 | Records held centrally | SATISFIED in code; NEEDS HUMAN on a real maker row | POST writes `records`; deployed with remote table read-back; no maker row read |
| SYNC-03 | 01, 03, 05, 06, 07, 08, 13, 14, 16, 19 | Saves work offline and send later; repeat loses and duplicates nothing | SATISFIED | derived waiting set; `applied_ops` op log; repeat tests |
| SYNC-04 | 02, 03, 05, 07, 08, 13, 14, 16 | Shows on other devices at next sync, on five events | SATISFIED in code; NEEDS HUMAN across real devices | `DeviceState.jsx` event wiring; GET `/api/changes` |
| SYNC-05 | 02, 08, 09, 10, 11, 13, 14, 15, 16, 18 | State in words in the chrome, announced, not printed | SATISFIED in code; NEEDS HUMAN on iPad, VoiceOver, print | `barLine`, live region, `BarStatusItem`; WR-01/WR-02 warnings |
| SYNC-06 | 01, 06, 08, 09, 12, 14, 16, 19 | Arriving change never destroys a pen or kept draft; maker told | SATISFIED in code; NEEDS HUMAN on Safari locks | guard in apply methods; `useSyncNotice`; WR-01 |
| SYNC-07 | 06, 08, 14, 16 | Export from own copy; import sent on; never deletes | SATISFIED | `exportAll`, `importAll`, derived waiting |
| SYNC-08 | 01, 02, 04, 05, 06, 08, 10, 11, 14, 15, 16 | One bad record set aside and reported | SATISFIED | set-aside tests; `lookAtEntries`; To look at |
| CLASH-01 | 01, 05, 08, 14, 16, 19 | Order by the store, same content not a clash | SATISFIED | no clock in `decideChange`; seq and rev guards |
| CLASH-02 | 01, 02, 04, 05, 06, 08, 10, 11, 12, 14, 15, 16, 19 | Different parts both land; same part last-wins with copy kept and told | SATISFIED in code; one silent-loss corner (truth 4b); NEEDS HUMAN | `mergeBatch`, `decideChange`, `kept_copies` |
| CLASH-03 | 01, 02, 05, 06, 08, 11, 12, 14, 16, 17 | Version with a batch or child unchanged; late edit kept | SATISFIED | `late` outcome, lock guards, device `has-child` |
| SIGN-04 | 02, 07, 08, 10, 11, 14, 15, 16 | "Sign in again" differs from offline; return with nothing lost | SATISFIED in code; NEEDS HUMAN (A5, A11 unobserved on iPad) | opaque-redirect mapping, `signIn`, `whichState` |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `app/src/central/sync.js` | 182-190, 224, 461, 589 | One `readSeq` shared by counts and held list (WR-01) | WARNING | A store change during a held read drops the held list; "N changes not shown" can linger or be missed, and the bar can read Up to date while a hold stands |
| `app/src/central/sync.js` | 184-188, 199-204 | `heldBehindDrafts` inside the same `Promise.all` as the counts (WR-02) | WARNING | One failed held read discards the counts and the device row for that read |
| `app/src/ui/openPens.js` | 46, 101 | Lock name shape changed (IN-01) | INFO | A tab on the previous build is invisible to the guard during a deploy window |
| `app/src/ui/openPens.js`, `DeviceState.jsx` | 85, 91 | Names still say version ids (IN-02) | INFO | Readability; a caller passing a bare id would guard nothing |
| `app/src/ui/openPens.js` | 98 | Unbounded wait on lock-request settlement (IN-03) | INFO | Needs a browser fault to hang every sync read |
| `app/src/ui/openPens.test.js` | 87 | Test title still says `sprinkles-pen:<id>` | INFO | Stale title; the test passes |

No `TBD`, `FIXME` or `XXX` in the phase's modified source; no `dangerouslySetInnerHTML` outside a comment. `Date.now` appears in `sync.js` only for check/sent times and the lease, never for ordering. All five review findings are `open` in `17-REVIEW-DISPOSITION.md`; none is critical.

### Human Verification Required

See the `human_verification` list in the frontmatter. In short: the eight rows on Mark's List (`check-sync-mac-ipad` and the seven after it), the unwalked row 15, the A5/A11 sign-in assumptions, `hw724` unmeasured, the Cloudflare CPU reading, and Mark's triage of the stale-Rename row.

## Gaps Summary

No gap is FAILED. Two matters keep the status at `human_needed` rather than `passed`:

- **Device proof is entirely outstanding.** The phase's own record says so ("This is the automated gate only, not acceptance"). The deployed build has never been used by a person on two devices, and the central store's contents were never read for a real maker.
- **Truth 4b: a known silent-loss corner.** The goal says a clash never loses a change silently. The stale Rename across two tabs of one device does, and is on Mark's List. If Mark answers Defer or Not-a-bug, add an override to this file's frontmatter so the next verification reads it as accepted:

```yaml
overrides:
  - must_have: "A clash never loses a change silently"
    reason: "Two tabs of one device, a Rename across a pull: accepted as a known corner (bug-p17-stale-rename-over-own-unsent-save)"
    accepted_by: "Mark"
    accepted_at: "<ISO timestamp>"
```

Recommended before or alongside the device run, from the code review (not blockers): WR-01 and WR-02 in `app/src/central/sync.js` (give the held list its own sequence and isolate its failure), since the "changes not shown" line is what tells the maker a hold exists.

Bookkeeping left for the orchestrator: tick 17-16 in `ROADMAP.md`, update its plan count, and flip the eleven requirements in `REQUIREMENTS.md` only after the device rows are answered.

---

_Verified: 2026-12-19T15:20:00Z_
_Verifier: Claude (gsd-verifier)_
