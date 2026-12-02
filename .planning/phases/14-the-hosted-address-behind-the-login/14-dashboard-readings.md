# Phase 14 dashboard readings

The outside state of sprinkles.marklummus.com before Mark's Cloudflare steps, and the table his readings fill. Plans 14-06 and 14-07 complete it.

## Outside, before Mark's steps

Read at 2026-12-02T01:34:26Z from the executor's machine.

- `dig +short CNAME sprinkles.marklummus.com` printed: (nothing, an empty line), exit 0.
- `curl -s -m 15 https://sprinkles.marklummus.com/` exit code 6 (could not resolve host); no HTTP status, no body.

Research (2026-11-30 and 12-01) saw the CNAME `custom-domains.chatgpt.site.` and a 403 with "error code: 1014". Mark deleted that record himself (reported 2026-12-02 UTC). The baseline now is no CNAME and a host that does not resolve.

## Mark's readings

| item | reading | date |
|------|---------|------|
| CNAME deleted | yes, decision "delete" on decide-p14-sprinkles-cname, made and carried out by Mark, reported in chat 2026-12-02 (UTC); no CNAME and no A record at 1.1.1.1 at 2026-12-02T01:34:48Z | 2026-12-02 |
| Access application 'Sprinkles' read back (one policy, Include Emails, the policy's session Same as application or 1 month, One-time PIN, application session 1 month) | pending | |
| Configuration Rule for sprinkles.marklummus.com saved (Disable Zaraz offered: yes or no) | pending | |
| Bot Fight Mode on or off | pending | |
| workers.dev subdomain (or none) | pending | |
| Worker named sprinkles existed before (yes or no) | pending | |
| API token created (Workers Admin, Workers Routes Write on marklummus.com) | pending | |
| Keychain items sprinkles-cloudflare-api-token and sprinkles-cloudflare-account-id exist | pending | |

## After the first deploy

