---
status: complete
phase: 14-the-hosted-address-behind-the-login
source: [14-VERIFICATION.md]
started: 2026-12-02T04:45:03Z
updated: 2026-12-04T02:07:18.137Z
---

## Current Test

[testing complete]

## Tests

### 1. Sign in on the Mac, the iPad and the iPhone (rows check-p14-mac-sign-in, check-p14-ipad-sign-in, check-p14-iphone-sign-in)
expected: Cloudflare's sign-in page naming Sprinkles, a code arrives by email, Home shows with the seeded recipes; a recipe reloads to itself; /assets/nope.js is not Sprinkles
result: pass
evidence: "Mark's List rows check-p14-mac-sign-in, check-p14-ipad-sign-in, check-p14-iphone-sign-in, all answered pass"

### 2. An email off the allow list gets no working code (row check-p14-off-list-emails)
expected: No code for an empty entry, a +test address or another address; a code for his own email
result: pass
evidence: "Mark's List row check-p14-off-list-emails, answered pass"

### 3. The served page loads nothing third-party and carries no Cloudflare injection (step 4 to 6 of check-p14-mac-sign-in)
expected: Network shows only sprinkles.marklummus.com requests (plus /cdn-cgi/access/ for the sign-in); no cloudflareinsights.com, /cdn-cgi/rum, /cdn-cgi/challenge-platform or email-decode.min.js; the page response carries no-transform; page source holds one script
result: pass
evidence: "Mark's List row check-p14-mac-sign-in steps 4 to 6, answered pass"

### 4. The portfolio at www.marklummus.com is unchanged (row check-p14-portfolio-unchanged)
expected: It looks as before and Web Analytics still counts today's visits
result: pass
evidence: "Mark's List row check-p14-portfolio-unchanged, answered pass"

### 5. Narrow the deploy token and redeploy (row run-p14-narrow-token-and-redeploy)
expected: Dashboard shows workers.dev and Version URLs Disabled; redeploy with the narrower token ends DEPLOY PASS. Closes T-14-24 (medium, non-blocking)
result: skipped
reason: "Deferred follow-up: defer (held until the move to sprinkl.es, Phase 14.1; Mark, 2026-12-03)"

### 6. Practise the policy's three removal steps once (row check-p14-removal-practice)
expected: Each device shows the sign-in page after the revoke; no Sprinkles D1 database exists; a fresh seeded copy after a new sign-in; the page's words match the screens
result: pass
evidence: "Mark's List row check-p14-removal-practice, answered pass on sprinkles.marklummus.com; Phase 14.1 rewords the steps for sprinkl.es and plans its own practice"

## Summary

total: 6
passed: 5
issues: 0
pending: 0
skipped: 1
blocked: 0

## Gaps

## Deferred Follow-Ups

- test: 5
  idea: "defer: narrow the deploy token and redeploy after the move to sprinkl.es (the token needs Workers Routes on the new zone); row run-p14-narrow-token-and-redeploy stays open"
  deferred_at: 2026-12-04
