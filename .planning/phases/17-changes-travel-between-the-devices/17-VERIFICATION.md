---
phase: 17-changes-travel-between-the-devices
verified: 2026-12-23T05:06:17Z
status: passed
score: 4/6 must-haves verified
covered_files:
  - ".planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-01-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-02-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-02-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-03-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-03-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-04-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-04-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-05-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-05-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-06-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-07-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-07-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-08-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-09-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-09-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-10-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-10-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-11-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-12-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-12-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-13-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-13-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-14-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-14-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-15-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-15-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-16-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-16-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-17-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-17-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-18-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-18-SUMMARY.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-19-PLAN.md"
  - ".planning/phases/17-changes-travel-between-the-devices/17-19-SUMMARY.md"
  - "app/src/central/client.js"
  - "app/src/central/sync.js"
  - "app/src/domain/canonical.js"
  - "app/src/domain/merge.js"
  - "app/src/domain/syncState.js"
  - "app/src/main.jsx"
  - "app/src/router.jsx"
  - "app/src/store/repository.js"
  - "app/src/ui/DeviceState.jsx"
  - "app/src/ui/PageNotice.jsx"
  - "app/src/ui/RecipeBand.jsx"
  - "app/src/ui/RecipePage.jsx"
  - "app/src/ui/Shell.jsx"
  - "app/src/ui/ThisDevicePage.jsx"
  - "app/src/ui/openPens.js"
  - "app/src/ui/shellUpdate.js"
  - "app/src/ui/useNewBuild.js"
  - "app/src/ui/useSyncNotice.js"
  - "app/worker/canonical.js"
  - "app/worker/changes.js"
  - "app/worker/merge.js"
covered_digest: "v4:sha256:0ecf9ea0a9ab23a3ebe3e48af1793ac07d8b0145c89b3ab4649203323ba38083"
behavior_unverified: 0
overrides_applied: 0
overrides:
  - must_have: "A save made with or without a connection is kept, sent, held centrally and shows on another device at its next sync; a failed or repeated send loses and duplicates nothing"
    reason: "One sequence (tasting saved, resaved during the send, then restored) leaves this device showing the old batch until it next changes; nothing is lost (bug-sync-undone-tasting-hides-other-devices-churn, deferred)"
    accepted_by: "Mark"
    accepted_at: "2026-12-23T05:12:13.000Z"
re_verification:
  previous_status: human_needed
  previous_score: 5/6
  gaps_closed:
    - "A clash never loses a change silently (stale Rename across two tabs, fixed in 54421117)"
  gaps_remaining: []
  regressions: []
gaps: []
advisory: []
human_verification:
  - test: "VoiceOver on the iPad, the bar's sync state. With Sprinkles open and reading Up to date, turn VoiceOver on, turn Airplane Mode on, rename a recipe and Save, wait, then turn Airplane Mode off"
    expected: "VoiceOver says the offline line (Offline, 1 waiting) after the Save and says Up to date after the send"
    why_human: "ROADMAP success criterion 2 requires the state to be announced to a screen reader. Only the DOM live region is tested. No device row listened for the bar, and the one VoiceOver reading taken on this device (Send now's answer, another region) was not spoken. Mark's deferral names Send now's answer only."
  - test: "Mark's decision on the deferred corner bug-sync-undone-tasting-hides-other-devices-churn (truth 1)"
    expected: "Either record an override (block in Gaps Summary) accepting it as an exception to SYNC-04 and CLASH-02, or reopen the bug"
    why_human: "The behaviour is certain (reproduced at HEAD). Whether the requirement counts as met with it is the developer's call. A deferral of the bug is not recorded as an override."
---

# Phase 17: Changes travel between the devices Verification Report

**Phase Goal:** A save on any device, made with or without a connection, reaches the central store and shows on the other devices the next time they sync; the maker can always see the sync state in words; a clash never loses a change silently; and nothing that arrives from another device destroys work in progress
**Verified:** 2026-12-23T05:06:17Z
**Status:** human_needed
**Re-verification:** Yes. The 2026-12-19 report (human_needed, 5/6) went stale when covered source changed. HEAD is a1fa7cfa; `app/` is unchanged since the deployed e6378e71.

## Summary

The phase is built, wired and has now been used on Mark's devices. No must-have FAILED, no artifact is missing or a stub, no key link is broken and no debt marker was found. The stale Rename that could lose a change silently is fixed, and I checked the fix by removing it: its test then fails.

Two things keep the status at `human_needed`:

1. **The screen-reader half of success criterion 2 has never been observed** for the sync state itself.
2. **One deferred bug leaves a requirement's wording unmet in a narrow sequence.** After it, one device does not show the other device's change at its next sync, and reads nothing waiting. I reproduced it at HEAD. Nothing is lost.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | A save made with or without a connection is kept, sent, held centrally and shows on another device at its next sync; a failed or repeated send loses and duplicates nothing (ROADMAP SC1) | UNCERTAIN (WARNING, Mark's decision) | Holds in every tested and observed sequence but one. Mark's iPad and Mac runs passed (UAT 1, 5); the ladder, client, engine and Worker tests pass; `applied_ops` answers a repeat. **Exception:** device A saves a tasting; while that send is out, B's churn lands and A saves the tasting again; before A's next run A saves the first words back. A then equals its base and the pull skips the record. My probe at HEAD, after three more runs: `A churn=null`, `B churn=B churn`, `A waiting=0`. A catches up when that batch next changes. Deferred by Mark, 2026-12-22 (`bug-sync-undone-tasting-hides-other-devices-churn`). |
| 2 | The chrome always says the sync state in words, announces it to a screen reader, never prints it; a run-out sign-in says Sign in again, and signing in returns the maker with nothing lost (SC2) | UNCERTAIN (WARNING, screen reader unobserved) | Words, print and sign-in are met: UAT 4 and 5 passed on the iPad; my WebKit conform of the bar at HEAD passes. The live region is wired (`Shell.jsx` `role="status"`, fed by `spokenLine`) and the offline walk reads "Offline · 3 waiting." and "Up to date." in it. No person has heard it. See Human Verification. Caveat: on the iPad the bar turned Offline only after the first save (`bug-bar-offline-late-ipad`, deferred). |
| 3 | An arriving change never destroys an open pen or a kept draft, the maker is told the page was updated, and one bad record is set aside while the rest goes through (SC3) | VERIFIED | Pen and two-tab rows passed on the iPad by Mark; row 15 and the held-change row run on the iPad simulator and accepted by Mark (UAT 3, 6). Set-aside and apply tests pass at HEAD. Warnings WR-02 to WR-04 below; none destroys work. |
| 4a | The store decides the order, not a clock; same content is not a clash; different parts of one batch both land; the same part is last-to-reach-the-store wins with the other copy kept and told; a locked version stays unchanged and a late edit is kept (SC4) | VERIFIED | `decideChange` takes no time input; the two Worker copies of `merge.js` and `canonical.js` are byte-identical to the domain files; Worker tests pass; same-part clash passed on Mac and iPad (UAT 2). Different parts: I ran `17-sync-walk.mjs --clash` on a HEAD build, 36 checks PASS in WebKit and Chrome, "both changes stand on both devices". The screen-side exception is under truth 1. |
| 4b | A clash never loses a change silently (goal wording) | VERIFIED (was UNCERTAIN) | `repository.saveRecipe` now also lowers the rev when the base came from a pull (`row.pulled`) and the form did not read it, so the send clashes and the other recipe is kept. With that condition removed in a scratch copy, the `bug-p17-stale-rename-over-own-unsent-save` test fails; restored, it and its three guard tests pass. The send-side decision is asserted through `decideChange`. |
| 5 | Export works from the device's own copy at any time; imported records are sent on; import never deletes (SC5) | VERIFIED | `exportAll`, `importAll` (puts only) and the derived waiting set are unchanged in shape; `sync-apply.test.js` passes. Not re-walked in a browser this time (`--import` PASS is in `17-RECORD.md`). |

**Score:** 4/6 truths verified (0 present but behavior-unverified).

### The earlier human items, judged against 17-UAT.md

| # | Item | Verdict | Why |
|---|------|---------|-----|
| 1 | Mac and iPad both ways | Satisfied | A name both ways; a version and a batch Mac to iPad. A new recipe was no step, and the store's rows were not read for a real maker; each change crossed through the store, and the create path is covered by tests. |
| 2 | Clash on two devices | Satisfied | Same part seen on devices. **Different parts not seen on a device: does not hold the phase.** The merge happens in the Worker from the same send that devices were seen making, nothing in it is device-specific, and I re-ran the two-device walk for exactly this case at HEAD. |
| 3 | Open pen and kept draft | Satisfied | Mark's iPad, plus one simulator row he accepted. |
| 4 | Sign in again | Satisfied | Run on the iPad. Signing out through Access's logout stands in for expiry. The return is to This device, where the button stands, as the check row stated and Mark passed. |
| 5 | Offline, under 724, print | Satisfied | **724 to 1099 with Update offered not seen on a device: does not hold the phase.** It is layout, and I measured it at HEAD in WebKit against the approved boards (`tools-from-724-to-1099` c10240, c9000, c7600, c7240 with Update and waiting; c10241 to c7241, k1099, k984, k983 with Update and To look at): `CONFORM PASS 106 checks`. The one unmeasured frame, `hw724`, is the held-words variant of the same bar; its words are about the length of the measured ones (judgment, not measured). |
| 6 | Held change says so | Satisfied | Simulator run, accepted by Mark. |
| 7 | Stale Rename decision | Satisfied | Fix, built and checked (truth 4b). |
| 8 | CPU reading | Satisfied | Read and recorded; three requests over 10 ms; the limit is Phase 18's decision. |
| 9 | VoiceOver | **Kept, narrowed** | **VoiceOver not observed: holds the phase.** It is in the success criterion, nothing automated can stand in for a screen reader speaking, and the bar's lines were never listened for and are in no bug row. Send now's answer is deferred and is not asked again. |

### Deferred bugs and the requirements

A deferral is Mark's acceptance of the bug as filed, not proof that a requirement is met.

| Bug | Requirement touched | Leaves it unmet? |
|-----|---------------------|------------------|
| `bug-sync-undone-tasting-hides-other-devices-churn` | SYNC-04, CLASH-02 | **Yes, in that sequence.** The change does not show on one device at its next sync. It is at the store and on the other device, so nothing is lost. |
| `bug-send-now-answer-not-spoken-ipad` | SYNC-05 (screen reader) | **Yes for Send now's answer** on the iPad: it is not spoken. |
| `bug-bar-offline-late-ipad` | SYNC-05 | Partly. Until the first save the bar did not say Offline. Nothing was waiting in that window, but "always see the sync state" is not strictly met there. |
| `bug-first-copy-refused-by-one-record` | SYNC-08 | Not on the send and pull paths, which set one record aside. The first copy (Phase 16's SYNC-01 path) is all or nothing; if "sync" in SYNC-08 includes it, then unmet there. One form is temporary and comes from the ten-per-send chunking. |
| `bug-update-does-not-wait-for-pen-save` | none of Phase 17's | No. SYNC-06 covers changes arriving from another device, not an app update. |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/src/domain/merge.js`, `syncState.js` | The clash rule and the words, pure | VERIFIED | Substantive, imported, tests pass |
| `app/worker/merge.js`, `canonical.js` | Byte copies | VERIFIED | `diff` exits 0 |
| `app/worker/changes.js`, `migrations/0002_sync.sql` | Send and pull, the two tables | VERIFIED | Worker tests pass; remote tables read back in `17-RECORD.md` |
| `app/src/central/sync.js`, `client.js` | Engine and client | VERIFIED | Tests pass; the held list now has its own sequence (WR-01 fixed) |
| `app/src/store/repository.js` | The sync methods behind the seam | VERIFIED | Only `store/db.js` imports `idb` |
| `DeviceState.jsx`, `Shell.jsx`, `ThisDevicePage.jsx`, `openPens.js`, `useSyncNotice.js` | Events, bar, page, pens, notice | VERIFIED | Wired; the walks drive them end to end |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| Provider events | `createSync` run | open, online, return, store change, Send now | WIRED | Offline walk: the send goes out on `online` with no press |
| `sync.js` | `/api/changes` | `client.getChanges` / `postChanges` | WIRED | Walked through the real Worker on a local D1 |
| `sync.js` | device store | repository apply methods only | WIRED | Ladder tests |
| `Shell.jsx` | bar item and live region | `barLine`, `spokenLine` | WIRED | Walk reads both |
| Worker `changes.js` | `decideChange` | per change in `sendOrder` | WIRED | Worker tests |
| Another tab's save | the open recipe page | `sprinkles-store` channel, `useSyncNotice` | WIRED | `otherTabs` and `RecipePage.otherTab` tests |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| Bar status item | counts, held, last sent | repository reads of IndexedDB | Yes | FLOWING |
| Pulled records | `applyPulled(page)` | `GET /api/changes` over D1 | Yes (devices and local Worker) | FLOWING |
| Sent changes | `postChanges` body | `waitingChanges` | Yes | FLOWING |

### Behavioral Spot-Checks

Run by me at HEAD (a1fa7cfa). The test counts of the rows overlap.

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Rule, words, engine, apply, other tabs | `vitest run --project app` on `merge`, `syncState`, `sync`, `mergeApply`, `sync-apply`, `otherTabs` | 6 files, 389 tests | PASS |
| Pens, provider, bar, notice, pages | same, on 11 UI test files | 11 files, 263 tests | PASS |
| Worker | `vitest run worker/` | 12 files, 329 tests | PASS |
| Two-device ladder, fake store, central | `vitest run --project app tests/ src/central/` | 15 files, 386 tests | PASS |
| Stale Rename fix is load-bearing | rule removed in a scratch copy | 1 failed (the bug's test), 3 passed | PASS |
| Deferred corner | scratch probe on the ladder harness | `A churn=null`, `B churn=B churn`, waiting 0 | REPRODUCED |

The full suite was not run here; the orchestrator's run at this source state (216 files, 7309 tests, all passing) is taken as given.

### Probe Execution

The phase's probes are its walks. Run on a central-store build of HEAD made into the session scratchpad, through the local dev entry. No deploy and no Cloudflare call.

| Probe | Command | Result | Status |
|-------|---------|--------|--------|
| `17-sync-walk.mjs` | `--clash` | `WALK PASS 36 checks` (WebKit, Chrome) | PASS |
| `17-sync-walk.mjs` | `--offline` | `WALK PASS 12 checks` | PASS |
| `17-sync-conform.mjs` | `--engine=webkit --only=` 15 cells, 724 to 1099 and under 724 | `CONFORM PASS 106 checks` | PASS |

The other walk modes, `17-upgrade-walk.mjs` and `17-check.sh` as a whole were not re-run.

### Requirements Coverage

All eleven IDs are declared in PLAN frontmatter and mapped to Phase 17 in `REQUIREMENTS.md`. None is orphaned and no plan declares another.

| Requirement | Source plans (17-) | Status | Evidence |
|-------------|--------------------|--------|----------|
| STORE-01 | 03, 05, 07, 14, 16 | SATISFIED | Changes crossed between Mark's devices through the store |
| SYNC-03 | 01, 03, 05, 06, 07, 08, 13, 14, 16, 19 | SATISFIED | Offline row on the iPad; repeat tests |
| SYNC-04 | 02, 03, 05, 07, 08, 13, 14, 16 | **SATISFIED EXCEPT ONE DEFERRED CORNER** | Truth 1 |
| SYNC-05 | 02, 08, 09, 10, 11, 13, 14, 15, 16, 18 | **NEEDS HUMAN**; two deferred iPad bugs | Truth 2 |
| SYNC-06 | 01, 06, 08, 09, 12, 14, 16, 19 | SATISFIED | Truth 3 |
| SYNC-07 | 06, 08, 14, 16 | SATISFIED | Truth 5 |
| SYNC-08 | 01, 02, 04, 05, 06, 08, 10, 11, 14, 15, 16 | SATISFIED for send and pull | First copy note above |
| CLASH-01 | 01, 05, 08, 14, 16, 19 | SATISFIED | Truth 4a |
| CLASH-02 | 01, 02, 04, 05, 06, 08, 10, 11, 12, 14, 15, 16, 19 | **SATISFIED EXCEPT ONE DEFERRED CORNER** | Truths 1, 4a, 4b |
| CLASH-03 | 01, 02, 05, 06, 08, 11, 12, 14, 16, 17 | SATISFIED | Lock and late tests |
| SIGN-04 | 02, 07, 08, 10, 11, 14, 15, 16 | SATISFIED | Sign-in row on the iPad |

### Anti-Patterns Found

No `TBD`, `FIXME`, `XXX`, `TODO` or `HACK` marker and no `dangerouslySetInnerHTML` in the app files changed since ea17f678 (the one `XXXX-XXXX` match in `repository.js` is the Sheet code's format). The open findings of `17-REVIEW.md` (2026-12-23), none critical:

| File | Finding | Severity | Impact |
|------|---------|----------|--------|
| `app/src/central/sync.js` | WR-02: a failed held read discards the counts and device row | WARNING | Needs a failing IndexedDB read; the bar could then open as Up to date |
| `app/src/ui/DeviceState.jsx` | WR-03: with a pen in both windows, closing the other window after this pen does not release the change | WARNING | Stays held, and said to be held, until the next run |
| `app/src/ui/DeviceState.jsx` and its closed-window test | WR-04: the watch does start a run; comments and test say not | WARNING | Harmless request; a test that cannot fail on it |
| several | IN-01 to IN-05 | INFO | IN-04: offline, other tabs' list and print pages of one device stay old until reopened |

### Advisory (New Scope, Unevidenced)

None.

### Human Verification Required

#### 1. VoiceOver says the bar's sync state

**Test:** On the iPad, with Sprinkles reading Up to date:

1. Turn VoiceOver on.
2. Turn Airplane Mode on.
3. Rename a recipe and tap Save.
4. Turn Airplane Mode off.

**Expected:** After step 3 VoiceOver says the offline line ("Offline · 1 waiting"). After step 4 it says "Up to date".
**Why human:** Only a person can hear whether VoiceOver speaks a live region. If it does not, that is a new gap or a second deferral, not a pass.

#### 2. The deferred corner

**Test:** Decide whether `bug-sync-undone-tasting-hides-other-devices-churn` is accepted as an exception to SYNC-04 and CLASH-02.
**Expected:** An override in this file, or the bug reopened.
**Why human:** It is a choice about the requirement, not a fact to check.

## Gaps Summary

No gap is FAILED. I did not mark truth 1 FAILED, although the exception is reproducible, because the requirement holds otherwise, nothing is lost, and Mark has already chosen not to fix it now; a gap plan would go against that. It is not marked VERIFIED either. To accept it, add to this file's frontmatter:

```yaml
overrides:
  - must_have: "A save made with or without a connection is kept, sent, held centrally and shows on another device at its next sync; a failed or repeated send loses and duplicates nothing"
    reason: "One sequence (tasting saved, resaved during the send, then restored) leaves this device showing the old batch until it next changes; nothing is lost (bug-sync-undone-tasting-hides-other-devices-churn, deferred)"
    accepted_by: "Mark"
    accepted_at: "<ISO timestamp>"
```

Bookkeeping for the orchestrator: the eleven requirements still read Pending in `REQUIREMENTS.md`. `17-SECURITY.md` was audited at 2c9d1c12; the later changes were reviewed but not re-audited against the threat register.

---

_Verified: 2026-12-23T05:06:17Z_
_Verifier: Claude (gsd-verifier)_

---

**Added by the orchestrator, 2026-12-23, after Mark's answers.** The score and the text above are the verifier's, from before them. Its two human items are settled, so the status was set to `passed` by the UAT rule (`phase uat-passed --uat-only`), not by a new verifier run:

- Truth 1: Mark accepted the deferred corner as a known exception (the override in the frontmatter; 17-UAT.md, test 11).
- Truth 2: Mark heard VoiceOver say the bar's Offline and Up to date lines on the iPad (`check-sync-bar-spoken-ipad`; 17-UAT.md, test 10). Send now's answer is still not spoken there (`bug-send-now-answer-not-spoken-ipad`, deferred).

**Added by the orchestrator, 2026-12-23, after the phase was marked complete.** The state machine audit (`.planning/state-machines/2026-12-23-audit.md`) then found a case that goes against success criterion 3, "a change arriving from another device never destroys an open pen or a kept draft": with the same version open in two windows of one device, an arriving change opens the pen in the other window, and Cancel there discards the kept words (`bug-sync-pen-opens-by-itself-other-window`, major, waiting on Mark). The verifier did not know of it when it marked truth 3 as verified.
