---
phase: quick-261221-m79
verified: 2026-12-21T21:16:44Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - ".planning/phases/17-changes-travel-between-the-devices/17-sync-conform.mjs"
  - ".planning/quick/261221-m79-after-any-send-now-check-now-or-sign-in-again-press-on-this/261221-m79-PLAN.md"
  - ".planning/quick/261221-m79-after-any-send-now-check-now-or-sign-in-again-press-on-this/261221-m79-SUMMARY.md"
  - "app/src/ui/ThisDevicePage.jsx"
  - "app/src/ui/ThisDevicePage.test.jsx"
covered_digest: "v4:sha256:4aef2952914baf23f6abe09c74ef50f3d97dd4733fc14b3e9ec4981f252aa55c"
behavior_unverified: 0
overrides_applied: 0
---

# Quick 261221-m79 Verification Report

**Goal:** After any Send now, Check now or Sign in again press on This device, the answer shows only in the State block's Result line, with no card at the foot of the page, for every answer. A hidden polite line still says it once. The sign-in refused notice keeps its card (decide-sync-press-answer-shown-twice, hidden-line).
**Verified:** 2026-12-21T21:16:44Z, main at 26a6335e
**Status:** passed
**Re-verification:** No

## Observable truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Every answer (Sent, Nothing to send, No connection) is seen once, in the Result line, with no card | VERIFIED | `ThisDevicePage.jsx` 143-149 marks every non-null `resultLine` unseen and announces it. `resultLine` has only the three kinds. The tests for each pass. |
| 2 | The hidden polite paragraph holds the same words for five seconds | VERIFIED | `PageNotice.jsx` 52-59 uses one paragraph with `visually-hidden`; `usePageNotice` clears it after 5 s. `expectAnswerOnce` checks it. |
| 3 | No card with a press's words appears later, either when the Result line leaves or after a failed second press | VERIFIED | `unseenLine` is not reset by a run with no answer. The committed tests pass. A MutationObserver probe over Sent, Nothing, offline, failed and Check now presses never saw a non-empty `.page-status`. |
| 4 | The sign-in refusal and the Shell's messages still draw the card | VERIFIED | Their text differs from any Result line. Committed tests cover the refusal. A probe confirmed the card for a refusal after an answered press, and for Shell messages after an answered press. |
| 5 | Never-sent device, nothing to send: the block's detail line stays out while the Result line stands | VERIFIED | `saidOnce` (line 133) and its use at line 264 are unchanged in behaviour. The committed tests pass. |

**Score:** 5/5

## Artifacts and links

| Item | Status | Details |
|------|--------|---------|
| `app/src/ui/ThisDevicePage.jsx` | VERIFIED | Contains `setUnseenLine(line)`. Routed at `/this-device`. |
| `app/src/ui/ThisDevicePage.test.jsx` | VERIFIED | Has the five `press-answer-once` tests. |
| `17-sync-conform.mjs` | VERIFIED (read; not re-run) | Requires an empty card and the Result line in the hidden paragraph. |
| Page to `PageNotice` | WIRED | Line 277: `unseen={notice !== '' && notice === unseenLine}`. |
| Page to `resultLine` | WIRED | The one source of the words shown and said. |

## The two edge cases asked for

**Words equal to an earlier press's line, arriving later from the Shell.** `unseenLine` is never cleared, so such a message would be drawn hidden. A probe through the registrar confirmed this. It cannot happen with the current callers. This device registers only the page-notice registrar, so the Shell can say only the two import-blocked sentences, the edit-draft import sentence (fixed prefix "Save or cancel your changes to"), `PAGE_LOAD_ERROR` and `UPDATE_REFUSED_STATUS`. None can equal a Result line. Info only.

**A changed `unseenLine` while an earlier notice stands.** `setUnseenLine(line)` and `announce(line)` run in the same effect and render together, so no frame pairs the old words with the new flag. The probe saw the paragraph go from one hidden line straight to the next. Not a defect.

## Behavioural checks

| Check | Result |
|-------|--------|
| `npx vitest run --project app src/ui/ThisDevicePage.test.jsx src/ui/PageNotice.test.jsx` | 2 files, 73 passed |
| The five new or changed tests against the 50ee8686 page source, in a scratch copy | 5 failed, so the RED claim holds |
| Four temporary probes, in a scratch copy | 4 passed; findings above and below |

The full suite, both builds and the WebKit conform run were not re-run here, at the orchestrator's instruction. The executor's logs show 7299 passed and `CONFORM PASS 92 checks`; those are its runs, not this verification's.

## Findings (none blocks)

| # | Severity | Finding |
|---|----------|---------|
| 1 | Info | The unreachable equal-words case above. |
| 2 | Info | A second press with identical words within five seconds does not change the paragraph (0 mutations), so it is probably not announced again. This applies to the offline line and to "Nothing to send" within the same minute. `announce` is unchanged, so this predates the item. A VoiceOver check should wait more than five seconds between presses. |
| 3 | Info | When the block's Lead changes right after a press, the Result line leaves and no visible copy of the answer remains. Before, the card stayed up to five seconds. This is what truth 3 specifies. |
| 4 | Info | No committed test covers a refusal or a Shell message that follows an answered press on this page. The behaviour is correct by probe. |

No debt markers in the three changed files. The changes add no on-screen words and no CSS.

## Not verified

The iPad and VoiceOver check: the answer seen once under the block, no card, and heard once. It is tracked as a row on Mark's List and, as instructed, does not make this status `human_needed`.

---

_Verifier: Claude (gsd-verifier)_
