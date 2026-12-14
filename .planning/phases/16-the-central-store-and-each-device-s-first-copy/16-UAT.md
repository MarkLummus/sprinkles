---
status: complete
phase: 16-the-central-store-and-each-device-s-first-copy
source: [16-VERIFICATION.md]
started: 2026-12-14T02:37:02Z
updated: 2026-12-14T03:19:11.969Z
---

## Current Test

[testing complete]

## Tests

### 1. First copy on the Mac and the iPad (Mark's List rows check-first-copy-mac, check-first-copy-ipad-landscape, check-first-copy-ipad-home-screen, check-first-copy-ipad-portrait)
expected: A device's first sign-in on the hosted address shows Getting your copy, replaces what the device held, ends on Ready with "Sprinkles now works without a connection", and with Wi-Fi off every route opens from that copy (Safari on the Mac, iPad Safari landscape, iPad Home Screen app, iPad portrait with the Tools list).
result: pass
source: Mark's answers on Mark's List, 2026-12-14 (recorded in 16-RECORD.md, Device rows answered)

### 2. The LAN first copy, then Update needed (Mark's List rows check-first-copy-lan, then check-update-needed-lan)
expected: The LAN first copy reaches Ready with no offline sentence (plain http, D-10); the same device against an ahead server shows "This device, Update needed" in the bar, no Update button on This device, Export still downloads sprinkles-store.json, and a save shows "Update needed · 1 waiting".
result: pass
source: Mark's answers on Mark's List, 2026-12-14 (recorded in 16-RECORD.md, Device rows answered)

### 3. Worker CPU, D1 rows written and the second logical read-back (Mark's List row check-worker-cpu)
expected: Highest Worker CPU time under 10 ms (A5); D1 Rows written flat after the first sign-in (A1); after the second device joins, records still 39 and the maker's seq still 39.
result: skipped
reason: "Deferred follow-up: highest CPU time: 22.82ms, rows written: 114. Mark chose to record it as a follow-up and close the phase; it is bug-worker-cpu-over-10ms on Mark's List. The read-back held: records 39, seq 39."

## Summary

total: 3
passed: 2
issues: 0
pending: 0
skipped: 1
blocked: 0

## Gaps

## Deferred Follow-Ups

- test: 3
  idea: "highest CPU time: 22.82ms, rows written: 114 (expected under 10 ms); find which request it is: bug-worker-cpu-over-10ms on Mark's List"
  deferred_at: 2026-12-14
