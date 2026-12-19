---
status: testing
phase: 17-changes-travel-between-the-devices
source: [17-VERIFICATION.md]
started: 2026-12-19T14:56:03Z
updated: 2026-12-19T14:56:03Z
---

## Current Test

number: 1
name: check-sync-mac-ipad: save a recipe, version and batch on the Mac, open the iPad, then save on the iPad and return to the Mac
expected: |
  Each save shows on the other device after its next sync (open, return to the app, online, a second after a save, Send now); the bar reads Up to date on both; the central store holds the records
awaiting: user response

## Tests

### 1. check-sync-mac-ipad: save a recipe, version and batch on the Mac, open the iPad, then save on the iPad and return to the Mac
expected: Each save shows on the other device after its next sync (open, return to the app, online, a second after a save, Send now); the bar reads Up to date on both; the central store holds the records
result: [pending]

### 2. check-sync-clash-two-devices: change the same part of one batch on two devices while offline, then different parts
expected: Different parts: both changes land. Same part: the later save to reach the store wins, the other copy is kept, the maker is told in To look at, and no new screen appears
result: [pending]

### 3. check-sync-pen-open-ipad and check-sync-two-tabs-ipad: leave a pen open and a draft kept on one device, change the same record on the other and sync
expected: The open pen and the kept draft are untouched; the bar says N changes not shown; the page says it was updated from another device once the pen closes
result: [pending]

### 4. check-sync-sign-in-again: let the Cloudflare session run out, press Sign in again, sign in
expected: The bar says Sign in again (not Offline); signing in returns to /this-device; nothing waiting is lost
result: [pending]

### 5. check-sync-offline-ipad, check-sync-under-724-ipad, check-sync-print
expected: Offline reads Offline then Up to date after a send; between 724 and 1099 wide the bar fits Update and the sync state; the sync state never shows on the printed Sheet; the screen reader announces each state change
result: [pending]

### 6. check-sync-held-change-says-so
expected: A change held back by a kept draft or open pen is named in the bar and on This device in words
result: [pending]

### 7. Mark's decision on bug-p17-stale-rename-over-own-unsent-save (see truth 5)
expected: Mark answers Fix, Defer or Not-a-bug; if the residual is accepted, record it as an override on truth 5
result: [pending]

### 8. Cloudflare CPU reading after check-sync-mac-ipad
expected: Workers CPU time per route read through the read-only MCP; known risk of over 10 ms on the free plan (Phase 16 read 22.82 ms once)
result: [pending]

## Summary

total: 8
passed: 0
issues: 0
pending: 8
skipped: 0
blocked: 0

## Gaps
