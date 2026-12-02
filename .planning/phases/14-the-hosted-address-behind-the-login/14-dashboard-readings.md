# Phase 14 dashboard readings

The outside state of sprinkles.marklummus.com before Mark's Cloudflare steps, and the table his readings fill. Plans 14-06 and 14-07 complete it.

## Outside, before Mark's steps

Read at 2026-12-02T01:34:26Z from the executor's machine.

- `dig +short CNAME sprinkles.marklummus.com` printed: (nothing, an empty line), exit 0.
- `curl -s -m 15 https://sprinkles.marklummus.com/` exit code 6 (could not resolve host); no HTTP status, no body.

Research (2026-11-30 and 12-01) saw the CNAME `custom-domains.chatgpt.site.` and a 403 with "error code: 1014". Mark deleted that record himself (reported 2026-12-02 UTC). The baseline now is no CNAME and a host that does not resolve.

## Mark's readings

Source: Mark's notes on the done rows todo-p14-cloudflare-access-and-zone and todo-p14-deploy-token-and-keychain, quoted as he wrote them. Mark's own check results are his; the executor's checks are marked as such.

| item | reading | date |
|------|---------|------|
| CNAME deleted | yes, decision "delete" on decide-p14-sprinkles-cname, made and carried out by Mark, reported in chat 2026-12-02 (UTC); no CNAME and no A record at 1.1.1.1 at 2026-12-02T01:34:48Z; checked again after Mark's rows at 2026-12-02T03:35:30Z (no CNAME, no A record at 1.1.1.1); Mark's row step 1: "no sprinkles records" | 2026-12-02 |
| Access application 'Sprinkles' read back (one policy, Include Emails, the policy's session Same as application or 1 month, One-time PIN, application session 1 month) | done: Mark pressed Done on row todo-p14-cloudflare-access-and-zone, whose pass rule requires the read-back in step 6 ("steps 1 to 8 saved and read back, nothing zone-wide changed"). His note gives no separate figures for the policy's session or the application's session | 2026-12-02 |
| Configuration Rule for sprinkles.marklummus.com saved (Disable Zaraz offered: yes or no) | done (row marked Done); Mark's note: "Disable Zaraz was offered" (yes) | 2026-12-02 |
| Bot Fight Mode on or off | off ("Bot fight mode is off.") | 2026-12-02 |
| workers.dev subdomain (or none) | mark-fc5.workers.dev | 2026-12-02 |
| Worker named sprinkles existed before (yes or no) | no ("no worker named sprinkles exists") | 2026-12-02 |
| API token created (Workers Admin, Workers Routes Write on marklummus.com) | yes; name sprinkles-deploy; the review screen Mark showed listed two policies: "Entire <account> account: Workers Admin" and "marklummus.com in <account>: Workers Routes Write"; no expiration; all IP addresses allowed | 2026-12-02 |
| Keychain items sprinkles-cloudflare-api-token and sprinkles-cloudflare-account-id exist | present, both; existence only, no value read (orchestrator at 2026-12-02T03:34:48Z; executor at 2026-12-02T03:35:30Z) | 2026-12-02 |

## After the first deploy

