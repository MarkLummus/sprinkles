---
status: complete
phase: 15-sprinkles-opens-with-no-connection
source: [15-VERIFICATION.md]
started: 2026-12-07T14:18:24.000Z
updated: 2026-12-13T01:14:33.000Z
---

## Current Test

[testing complete]

## Tests

### 1. Row 17, check-mac-cold-start-offline (Safari on the Mac)
expected: After quitting Safari and turning Wi-Fi off, sprinkl.es opens Home with the recipes; a recipe version, its print page and /privacy open; /nope.js is not Sprinkles; the 'Kept on this device?' words are written on the row
result: pass
reported: "Mark's List, 2026-12-08T03:48Z: \"7. Kept on this device? Not promised. Safari may clear Sprinkles' copy after about a week without use. If it does, Sprinkles needs a connection to open again. pass.\""

### 2. Row 18, check-ipad-tab-cold-start-offline (iPad Safari tab)
expected: With every tab closed and Airplane Mode on, a new tab to sprinkl.es opens Home with the recipes; each route opens; /nope.js is not Sprinkles; the Safari line reads 'Not promised. Safari may clear ... after about a week without use...'
result: pass
reported: "Mark's List, 2026-12-08T04:00Z: the storage line as expected, \"pass.\""

### 3. Row 20, check-ipad-advice-and-home-screen (iPad Safari, then the Home Screen app)
expected: Home's foot link reaches the policy page at 'What stays on this device' with the advice; after Export, Add to Home Screen and Import the Home Screen app shows the recipes, has no advice link on Home, and opens offline in Airplane Mode
result: pass
reported: "Mark's List, 2026-12-08T04:16Z: \"5. Yes. This browser has agreed to keep Sprinkles' copy, so it will not clear it to make room. pass.\""

### 4. Row 22, check-ipad-tab-order (iPad hardware Tab)
expected: The ring on Places, Sprinkles, Search, Import, Export (Update between Sprinkles and Search when it shows), then Home's foot links; Return on 'Add Sprinkles to Home Screen' lands the ring on 'What stays on this device'
result: pass
reported: "Mark's List, 2026-12-08T04:04Z: \"pass.\""

### 5. Row 23, check-update-across-deploys (iPad, sprinkl.es). Waits for the next deploy of a changed build, so it may fall after this phase
expected: A pen holding ink and a second tab survive a real deploy: Update in the bar, 'Updating', reload, the line and the added word back, 'Draft kept. Cancel discards it.', the second tab not reloaded and still offering Update
result: pass
reported: "Mark's List, 2026-12-13T01:14Z: \"pass.\""
note: "Run after the production deploy of b94f878c (Cloudflare version 0b5352b2, DEPLOY PASS) on 2026-12-13. First skipped on 2026-12-08: the deploy of 2026-12-08T03:55Z (Cloudflare version 814b6281) went out before the check started, so the check waited for the next deploy of a changed build."

### 6. Row 24, check-sign-in-with-the-worker (Mac Safari). Also closes security threat T-15-28
expected: The sign-in completes with Sprinkles installed: after the session runs out, a navigation shows the Access sign-in (or, as on the spike, what shows is written), the sign-in returns to Sprinkles, and /nope.js after sign-in is a blank page, not the sign-in page again (15-device-checks.md row 24)
result: pass
reported: "Mark's List, 2026-12-08T03:52Z: \"1. fail sprinkles home shown. url = https://sprinkl.es/?__cf_access_message=logged_out 5. https://sprinkl.es/nope.js fail.\""
note: "Step 1 expected Cloudflare's signed-out page; the worker answered the post-logout front page from the device's copy instead, as the phase designed. The sign-out took effect: /nope.js led through sign-in and returned to https://sprinkl.es/nope.js. Filed as bug-logout-shows-home-not-signed-out; Mark triaged it Not a bug (2026-12-08T04:20Z). Recorded as pass on that ruling; the sign-in completes with the worker installed (T-15-28)."

## Summary

total: 6
passed: 6
issues: 0
pending: 0
skipped: 0
blocked: 0

## Gaps

[none]

## Deferred Follow-Ups

- test: 5
  idea: "check-update-across-deploys waits for the next deploy of a changed build; Claude tells Mark before that deploy"
  deferred_at: 2026-12-08
  resolved_at: 2026-12-13 (passed on the iPad after the deploy of b94f878c)
