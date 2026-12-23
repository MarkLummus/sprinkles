---
status: testing
phase: 17-changes-travel-between-the-devices
source: [17-VERIFICATION.md]
started: 2026-12-19T14:56:03Z
updated: 2026-12-23T05:12:13.000Z
---

## Current Test

number: 10
name: VoiceOver on the iPad says the bar's sync state
expected: |
  VoiceOver says the offline line after the Save and says Up to date after the send
awaiting: user response

## Tests

### 1. check-sync-mac-ipad: save a recipe, version and batch on the Mac, open the iPad, then save on the iPad and return to the Mac
expected: Each save shows on the other device after its next sync (open, return to the app, online, a second after a save, Send now); the bar reads Up to date on both; the central store holds the records
result: pass
source: "Mark's List: check-sync-mac-ipad, passed by Mark on the iPad and the Mac, 2026-12-20."
note: "That row carried a recipe's name both ways. A saved version and a new batch went from the Mac to the iPad in check-sync-pen-open-ipad and check-sync-focus-version-heading-ipad, both passed by Mark. A new recipe was not a step of any row. The central store's rows were not read back for a real maker; each change crossed through it."

### 2. check-sync-clash-two-devices: change the same part of one batch on two devices while offline, then different parts
expected: Different parts: both changes land. Same part: the later save to reach the store wins, the other copy is kept, the maker is told in To look at, and no new screen appears
result: pass
source: "Mark's List: check-sync-clash-two-devices, passed by Mark on the Mac and the iPad, 2026-12-20."
note: "The row covers the same part of one batch. Different parts were not a step on Mark's devices: that half rests on the two-device walk in WebKit and Chrome (17-sync-walk.mjs, a churn change on A and a tasting change on B) and the Worker tests."

### 3. check-sync-pen-open-ipad and check-sync-two-tabs-ipad: leave a pen open and a draft kept on one device, change the same record on the other and sync
expected: The open pen and the kept draft are untouched; the bar says N changes not shown; the page says it was updated from another device once the pen closes
result: pass
source: "Mark's List: check-sync-pen-open-ipad and check-sync-two-tabs-ipad, passed by Mark, 2026-12-20. Row 15, check-sync-pen-lets-rename-and-batch-in, was run by Claude in Safari on the iPad simulator and accepted by Mark, 2026-12-22; not run on the iPad itself."

### 4. check-sync-sign-in-again: let the Cloudflare session run out, press Sign in again, sign in
expected: The bar says Sign in again (not Offline); signing in returns to /this-device; nothing waiting is lost
result: pass
source: "Mark's List: check-sync-sign-in-again, passed by Mark on the iPad at cbbab111, 2026-12-22."
note: "Signed out through sprinkl.es/cdn-cgi/access/logout, not by waiting for the session to run out."

### 5. check-sync-offline-ipad, check-sync-under-724-ipad, check-sync-print
expected: Offline reads Offline then Up to date after a send; between 724 and 1099 wide the bar fits Update and the sync state; the sync state never shows on the printed Sheet; the screen reader announces each state change
result: pass
source: "Mark's List: check-sync-offline-ipad failed at step 4 on 2026-12-20 (bug-sync-airplane-off-does-not-send, fixed in 546b0b76); its replacement check-sync-offline-retry-ipad passed on the iPad, 2026-12-22. check-sync-under-724-ipad and check-sync-print passed on the iPad, 2026-12-22. All by Mark."
note: "In check-sync-offline-retry-ipad the bar turned Offline only after the first rename (bug-bar-offline-late-ipad, deferred by Mark). The print check was the iPad's print preview. Not observed on a device: the bar between 724 and 1099 wide with Update offered; hw724 was measured in WebKit and Chrome on 2026-12-23 and equals the approved board (17-UI-REVIEW.md). The screen reader part is test 9."

### 6. check-sync-held-change-says-so
expected: A change held back by a kept draft or open pen is named in the bar and on This device in words
result: pass
source: "Mark's List: check-sync-held-change-says-so, run by Claude in Safari on the iPad simulator, accepted by Mark, 2026-12-22. Not run on the iPad itself."

### 7. Mark's decision on bug-p17-stale-rename-over-own-unsent-save (see truth 5)
expected: Mark answers Fix, Defer or Not-a-bug; if the residual is accepted, record it as an override on truth 5
result: pass
source: "Mark answered Fix. Fixed in 54421117 (quick 261220-pyf), so no override is needed on truth 5: a stale Rename now keeps the other device's recipe as a copy."

### 8. Cloudflare CPU reading after check-sync-mac-ipad
expected: Workers CPU time per route read through the read-only MCP; known risk of over 10 ms on the free plan (Phase 16 read 22.82 ms once)
result: pass
source: "17-RECORD.md, CPU, read 2026-12-20T21:02Z: 77 requests, 0 errors, p50 1.16 ms, p90 7.01 ms, max 11.26 ms."
note: "The test asks for the reading, not for a figure under 10 ms. Three requests were over 10 ms; the limit is Phase 18's decision (D-14)."

### 9. VoiceOver on the iPad says each sync state change and Send now's answer (split from test 5)
expected: The screen reader announces each state change; after Send now it says the answer once
result: skipped
reason: "Deferred follow-up: Mark ran check-sync-press-answer-once-ipad on 2026-12-22 and VoiceOver did not say Send now's answer (bug-send-now-answer-not-spoken-ipad, deferred by Mark). That row and check-sync-nothing-to-send-once-ipad passed on screen and are parked with the bug. The bar's own state changes were not listened for in any row."

### 10. VoiceOver on the iPad, the bar's sync state. With Sprinkles open and reading Up to date, turn VoiceOver on, turn Airplane Mode on, rename a recipe and Save, wait, then turn Airplane Mode off
expected: VoiceOver says the offline line (Offline, 1 waiting) after the Save and says Up to date after the send
result: [pending]

### 11. Mark's decision on the deferred corner bug-sync-undone-tasting-hides-other-devices-churn (truth 1)
expected: Either record an override (block in Gaps Summary) accepting it as an exception to SYNC-04 and CLASH-02, or reopen the bug
result: pass
source: "Mark in chat, 2026-12-23: accepted as a known exception. The override is recorded in 17-VERIFICATION.md; the bug stays deferred."

## Summary

total: 11
passed: 9
issues: 0
pending: 1
skipped: 1
blocked: 0

## Gaps

## Deferred Follow-Ups

- test: 9
  idea: "VoiceOver on the iPad does not say Send now's answer: bug-send-now-answer-not-spoken-ipad on Mark's List, with its two parked checks"
  deferred_at: 2026-12-22
