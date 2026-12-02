---
phase: 14-the-hosted-address-behind-the-login
plan: 05
subsystem: infra
tags: [cloudflare, access, dns, keychain, hosting]
requires: []
provides:
  - "14-dashboard-readings.md: the outside baseline and Mark's recorded Cloudflare readings"
  - "The sprinkles CNAME decision recorded as answered (delete)"
affects: [14-06, 14-07]
tech-stack:
  added: []
  patterns: []
key-files:
  created:
    - .planning/phases/14-the-hosted-address-behind-the-login/14-dashboard-readings.md
  modified: []
key-decisions:
  - "CNAME decision answered by Mark: delete (decide-p14-sprinkles-cname); no list row written for it"
requirements-completed: [HOST-01, HOST-04, SIGN-01, POLICY-02]
duration: n/a (two sessions; the dashboard work waited on Mark)
completed: 2026-12-02
status: complete
actuals:
  tokens: 2000
  tasks: 3
  commits: 3
plan_head_before: cdff0dbea5f261b044a7e3d9ed6a890ccec85340
plan_head_after: 6516a27b1ef9b0ad037fe6f81d34c1e315a5940c
---

# Phase 14 Plan 05: Cloudflare side ready before the first deploy Summary

Readings file with the outside baseline, Mark's "delete" on the stray sprinkles CNAME, and his dashboard readings (Access, zone rule, token, Keychain) recorded without any secret, email address or account id.

## CNAME decision (plan 14-06's precondition reads this line)

Answered: "delete" on decide-p14-sprinkles-cname, made and carried out by Mark, reported in chat 2026-12-02 (UTC). Task 2 showed no CNAME and no A record for sprinkles.marklummus.com at 1.1.1.1, at 2026-12-02T01:34:48Z. It was checked again after Mark's rows at 2026-12-02T03:35:30Z: still no CNAME and no A record at 1.1.1.1. No Mark's List row was written for it.

## Outside baseline (Task 1)

Read at 2026-12-02T01:34:26Z: `dig +short CNAME` printed nothing (exit 0); `curl` exit 6, host does not resolve, no HTTP status.

## Mark's readings (Task 3), verbatim from his notes

Row todo-p14-cloudflare-access-and-zone (status done; pass rule "steps 1 to 8 saved and read back, nothing zone-wide changed"):

> 1. no sprinkles records. 2. mark-fc5.workers.dev; no worker named sprinkles exists. 7. Disable Zaraz was offered. 8. Bot fight mode is off.

- workers.dev subdomain: mark-fc5.workers.dev
- Worker named sprinkles existed before: no
- Disable Zaraz offered in the Configuration Rule: yes
- Bot Fight Mode: off
- Access application and Configuration Rule: Mark pressed Done on a row whose pass rule requires the read-back in step 6. His note gives no separate figures for the policy's session duration or the application's. The read-back as such is therefore recorded as "done on Mark's Done", not as figures.

Row todo-p14-deploy-token-and-keychain (status done), his note: "done". During the session he showed the token's review screen:
- Name sprinkles-deploy.
- Two policies: "Entire <account> account: Workers Admin" and "marklummus.com in <account>: Workers Routes Write".
- No expiration. All IP addresses allowed.

## Verification run by the executor (Task 3's verify)

- Keychain: `security find-generic-password -s sprinkles-cloudflare-api-token -a "$USER"` present; `... sprinkles-cloudflare-account-id ...` present. Existence only, no -w, no value read. The orchestrator checked the same at 2026-12-02T03:34:48Z. Mine ran at 2026-12-02T03:35:30Z.
- DNS at 1.1.1.1 for sprinkles.marklummus.com: CNAME query empty, A query empty, both exit 0, at 2026-12-02T03:35:30Z. No chatgpt.site CNAME.
- The readings file has 0 "pending" lines and no email address.

Mark's List rows written by the orchestrator: todo-p14-cloudflare-access-and-zone and todo-p14-deploy-token-and-keychain (both now done). No row for decide-p14-sprinkles-cname.

## Notes for later plans

- Plan 14-06 copies the workers.dev subdomain (mark-fc5.workers.dev) into WORKERS_DEV_SUBDOMAIN in app/scripts/deploy-checks.mjs.
- The token has no expiry date (Mark's choice). The row run-p14-narrow-token-and-redeploy after the first deploy narrows it.
- The Access read-back lacks recorded figures for the policy's session (Same as application or 1 month) and the application's session (1 month). Plan 14-07's deploy precondition reads the Access application back; if the 1-month policy duration needs a firm confirmation, that read-back, or Mark, supplies it.

## Deviations from Plan

None - plan executed exactly as written. One note: the on-disk plan-head ledger file could not be written because the sandbox refused the git-dir command; `plan_head_before` is the known base SHA, and `commits: 3` was measured with `git rev-list --count` against it (the SUMMARY commit is not counted).

## Known Stubs

None.

## Threat Flags

None. No application code, endpoint or schema was touched; main and app/ are unchanged by this plan.

## Self-Check: PASSED

- FOUND: .planning/phases/14-the-hosted-address-behind-the-login/14-dashboard-readings.md
- FOUND commits: 9861e089, 5ec0ddfe, 6516a27b (each an ancestor of HEAD)
