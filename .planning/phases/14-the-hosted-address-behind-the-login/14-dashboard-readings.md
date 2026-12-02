# Phase 14 dashboard readings

The outside state of sprinkles.marklummus.com before Mark's Cloudflare steps, and the table his readings fill. Plans 14-06 and 14-07 complete it.

## Outside, before Mark's steps

Read at 2026-12-02T01:34:26Z from the executor's machine.

- `dig +short CNAME sprinkles.marklummus.com` printed: (nothing, an empty line), exit 0.
- `curl -s -m 15 https://sprinkles.marklummus.com/` exit code 6 (could not resolve host); no HTTP status, no body.

Read again by plan 14-06 at 2026-12-02T03:38:36Z from the executor's machine:

- `dig +short CNAME sprinkles.marklummus.com` printed: (nothing, an empty line), exit 0. `dig +short A` printed nothing too. No CNAME, as since Mark deleted the chatgpt.site record.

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

Recorded in the deploy (plan 14-06): `WORKERS_DEV_SUBDOMAIN = 'mark-fc5'` in app/scripts/deploy-checks.mjs, from the workers.dev reading above. The deploy's `recorded` gate now passes.

No Worker named sprinkles existed, so the first deploy creates it and replaces nothing.

Bot Fight Mode is off, so the deploy's main-address check should see the login, not a challenge.

Open item carried to plan 14-07: Mark's Done on the Access row stands for the read-back, but no figures were written for the policy's session or the application's session (1 month). Plan 14-07's read-back before the deploy confirms them.

First deploy: `npm --prefix app run deploy -- --placeholder`, then `npm --prefix app run deploy`. The account has the workers.dev subdomain mark-fc5, so the placeholder must create the Worker first: the deploy's alternates gate refuses the app until the Worker exists with workers.dev and Version URLs answering closed (plan 14-08).

## Just before the first deploy

Read by plan 14-07 at 2026-12-02T03:46:27Z from the executor's machine. Nothing in the main checkout (/Users/mark/Documents/projects/sprinkles) was changed.

- Branch of the main checkout: main (`git worktree list --porcelain`, first entry: HEAD fb0736f1, branch refs/heads/main).
- main: fb0736f1. origin/main: fb0736f1. Equal.
- Clean result: the executor's worktree is isolated and the harness refused `git -C` into the main checkout, so `git status --porcelain=v1 -z --untracked-files=all` through dirtyPaths was not run by the executor. What it could read without git: all 519 tracked files outside .planning/ and .impeccable/ in the main checkout are byte-identical to main's tree (blob hashes compared, 0 differ). Untracked files outside those two folders are not covered by that read; the orchestrator runs the porcelain read through dirtyPaths in the main checkout before relaying the deploy.
- Recorded subdomain: `WORKERS_DEV_SUBDOMAIN = 'mark-fc5'`, imported from the main checkout's app/scripts/deploy-checks.mjs (not undefined).
- wrangler in the main checkout's app/node_modules: no (neither .bin/wrangler nor wrangler/package.json). Task 2 step 1 installs it.
- Outside, no cookie: `dig +short sprinkles.marklummus.com` printed nothing, exit 0; `curl -s -o /dev/null -m 20 -A sprinkles-deploy-check/1 -w '%{http_code} %{redirect_url}' https://sprinkles.marklummus.com/` printed `000 ` with exit 6 (could not resolve host). No record yet, as expected before the first deploy.
- Access session figures: still the open item above. Mark's Done on the Access row stands for the read-back; no figures for the policy's session or the application's session are written yet.
- Runs to relay, from the "First deploy:" line: `npm --prefix app run deploy -- --placeholder`, then `npm --prefix app run deploy`.

## After the first deploy

