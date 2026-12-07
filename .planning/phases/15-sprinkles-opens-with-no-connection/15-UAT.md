---
status: testing
phase: 15-sprinkles-opens-with-no-connection
source: [15-VERIFICATION.md]
started: 2026-12-07T14:18:24.000Z
updated: 2026-12-07T14:18:24.000Z
---

## Current Test

number: 1
name: Row 17, check-mac-cold-start-offline (Safari on the Mac)
expected: |
  After quitting Safari and turning Wi-Fi off, sprinkl.es opens Home with the recipes; a recipe version, its print page and /privacy open; /nope.js is not Sprinkles; the 'Kept on this device?' words are written on the row
awaiting: user response

## Tests

### 1. Row 17, check-mac-cold-start-offline (Safari on the Mac)
expected: After quitting Safari and turning Wi-Fi off, sprinkl.es opens Home with the recipes; a recipe version, its print page and /privacy open; /nope.js is not Sprinkles; the 'Kept on this device?' words are written on the row
result: [pending]

### 2. Row 18, check-ipad-tab-cold-start-offline (iPad Safari tab)
expected: With every tab closed and Airplane Mode on, a new tab to sprinkl.es opens Home with the recipes; each route opens; /nope.js is not Sprinkles; the Safari line reads 'Not promised. Safari may clear ... after about a week without use...'
result: [pending]

### 3. Row 20, check-ipad-advice-and-home-screen (iPad Safari, then the Home Screen app)
expected: Home's foot link reaches the policy page at 'What stays on this device' with the advice; after Export, Add to Home Screen and Import the Home Screen app shows the recipes, has no advice link on Home, and opens offline in Airplane Mode
result: [pending]

### 4. Row 22, check-ipad-tab-order (iPad hardware Tab)
expected: The ring on Places, Sprinkles, Search, Import, Export (Update between Sprinkles and Search when it shows), then Home's foot links; Return on 'Add Sprinkles to Home Screen' lands the ring on 'What stays on this device'
result: [pending]

### 5. Row 23, check-update-across-deploys (iPad, sprinkl.es). Waits for the next deploy of a changed build, so it may fall after this phase
expected: A pen holding ink and a second tab survive a real deploy: Update in the bar, 'Updating', reload, the line and the added word back, 'Draft kept. Cancel discards it.', the second tab not reloaded and still offering Update
result: [pending]

### 6. Row 24, check-sign-in-with-the-worker (Mac Safari). Also closes security threat T-15-28
expected: The sign-in completes with Sprinkles installed: after the session runs out, a navigation shows the Access sign-in (or, as on the spike, what shows is written), the sign-in returns to Sprinkles, and /nope.js after sign-in is a blank page, not the sign-in page again (15-device-checks.md row 24)
result: [pending]

## Summary

total: 6
passed: 0
issues: 0
pending: 6
skipped: 0
blocked: 0

## Gaps
