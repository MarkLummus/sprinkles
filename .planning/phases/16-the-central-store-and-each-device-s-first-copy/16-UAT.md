---
status: testing
phase: 16-the-central-store-and-each-device-s-first-copy
source: [16-VERIFICATION.md]
started: 2026-12-14T02:37:02Z
updated: 2026-12-14T02:37:02Z
---

## Current Test

number: 1
name: First copy on the Mac and the iPad (Mark's List rows check-first-copy-mac, check-first-copy-ipad-landscape, check-first-copy-ipad-home-screen, check-first-copy-ipad-portrait)
expected: |
  A device's first sign-in on the hosted address shows Getting your copy, replaces what the device held, ends on Ready with "Sprinkles now works without a connection", and with Wi-Fi off every route opens from that copy (Safari on the Mac, iPad Safari landscape, iPad Home Screen app, iPad portrait with the Tools list).
awaiting: user response

## Tests

### 1. First copy on the Mac and the iPad (Mark's List rows check-first-copy-mac, check-first-copy-ipad-landscape, check-first-copy-ipad-home-screen, check-first-copy-ipad-portrait)
expected: A device's first sign-in on the hosted address shows Getting your copy, replaces what the device held, ends on Ready with "Sprinkles now works without a connection", and with Wi-Fi off every route opens from that copy (Safari on the Mac, iPad Safari landscape, iPad Home Screen app, iPad portrait with the Tools list).
result: [pending]

### 2. The LAN first copy, then Update needed (Mark's List rows check-first-copy-lan, then check-update-needed-lan)
expected: The LAN first copy reaches Ready with no offline sentence (plain http, D-10); the same device against an ahead server shows "This device, Update needed" in the bar, no Update button on This device, Export still downloads sprinkles-store.json, and a save shows "Update needed · 1 waiting".
result: [pending]

### 3. Worker CPU, D1 rows written and the second logical read-back (Mark's List row check-worker-cpu)
expected: Highest Worker CPU time under 10 ms (A5); D1 Rows written flat after the first sign-in (A1); after the second device joins, records still 39 and the maker's seq still 39.
result: [pending]

## Summary

total: 3
passed: 0
issues: 0
pending: 3
skipped: 0
blocked: 0

## Gaps
