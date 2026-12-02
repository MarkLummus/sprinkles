---
status: testing
phase: 14-the-hosted-address-behind-the-login
source: [14-VERIFICATION.md]
started: 2026-12-02T04:45:03Z
updated: 2026-12-02T04:45:03Z
---

## Current Test

number: 1
name: Sign in on the Mac, the iPad and the iPhone (rows check-p14-mac-sign-in, check-p14-ipad-sign-in, check-p14-iphone-sign-in)
expected: |
  Cloudflare's sign-in page naming Sprinkles, a code arrives by email, Home shows with the seeded recipes; a recipe reloads to itself; /assets/nope.js is not Sprinkles
awaiting: user response

## Tests

### 1. Sign in on the Mac, the iPad and the iPhone (rows check-p14-mac-sign-in, check-p14-ipad-sign-in, check-p14-iphone-sign-in)
expected: Cloudflare's sign-in page naming Sprinkles, a code arrives by email, Home shows with the seeded recipes; a recipe reloads to itself; /assets/nope.js is not Sprinkles
result: [pending]

### 2. An email off the allow list gets no working code (row check-p14-off-list-emails)
expected: No code for an empty entry, a +test address or another address; a code for his own email
result: [pending]

### 3. The served page loads nothing third-party and carries no Cloudflare injection (step 4 to 6 of check-p14-mac-sign-in)
expected: Network shows only sprinkles.marklummus.com requests (plus /cdn-cgi/access/ for the sign-in); no cloudflareinsights.com, /cdn-cgi/rum, /cdn-cgi/challenge-platform or email-decode.min.js; the page response carries no-transform; page source holds one script
result: [pending]

### 4. The portfolio at www.marklummus.com is unchanged (row check-p14-portfolio-unchanged)
expected: It looks as before and Web Analytics still counts today's visits
result: [pending]

### 5. Narrow the deploy token and redeploy (row run-p14-narrow-token-and-redeploy)
expected: Dashboard shows workers.dev and Version URLs Disabled; redeploy with the narrower token ends DEPLOY PASS. Closes T-14-24 (medium, non-blocking)
result: [pending]

### 6. Practise the policy's three removal steps once (row check-p14-removal-practice)
expected: Each device shows the sign-in page after the revoke; no Sprinkles D1 database exists; a fresh seeded copy after a new sign-in; the page's words match the screens
result: [pending]

## Summary

total: 6
passed: 0
issues: 0
pending: 6
skipped: 0
blocked: 0

## Gaps
