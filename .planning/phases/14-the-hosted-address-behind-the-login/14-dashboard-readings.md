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

Closed by plan 14-07 on 2026-12-02 (UTC). Mark in chat: "policy session is Same as application, app session 1 month".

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
- The clean read the executor could not run: the orchestrator ran it in the main checkout at about 03:48Z and got "PASS main equals origin/main (fb0736f1)", "PASS clean outside .planning and .impeccable", "PASS recorded mark-fc5". No .env file was tracked and no CLOUDFLARE_ or CF_ variable was set in its shell.

## After the first deploy

Recorded by plan 14-07 at 2026-12-02T04:20:06Z. Deployed commit: main fb0736f1, equal to origin/main fb0736f1. Every run read main at fb0736f1, and main did not move between them. Mark ran all three runs from the main checkout. Before them he installed wrangler 4.169.0 in its app/node_modules with `--no-save` (Task 2 step 1). The lines below are his pastes, verbatim.

### Run 1: `npm --prefix app run deploy -- --placeholder` (about 03:53Z), DEPLOY FAIL

The upload went through, but the deploy's outside check could not resolve the new name from the Mac. The Mac's resolver still held a negative-cache entry from earlier lookups, made before the name existed (zone SOA negative TTL 1800s). This upload was the one-file placeholder, so no part of the app was exposed.

```
Uploaded 1 of 1 asset
✨ Success! Uploaded 1 file (0.63 sec)

Total Upload: 1.53 KiB / gzip: 0.72 KiB
Your Worker has access to the following bindings:
Binding            Resource      
env.ASSETS         Assets        

Uploaded sprinkles (2.76 sec)
Deployed sprinkles triggers (1.03 sec)
  sprinkles.marklummus.com (custom domain)
Current Version ID: b81f7e99-8ae1-42e4-a972-7f0753edde1b
OUTSIDE FAIL https://sprinkles.marklummus.com/: ENOTFOUND; the login could not be proven
OUTSIDE FAIL https://sprinkles.marklummus.com/notebook/x: ENOTFOUND; the login could not be proven
OUTSIDE FAIL https://sprinkles.marklummus.com/privacy: ENOTFOUND; the login could not be proven
OUTSIDE FAIL http://sprinkles.marklummus.com/: ENOTFOUND; the login could not be proven
OUTSIDE PASS https://sprinkles.mark-fc5.workers.dev/ 404
OUTSIDE PASS https://b81f7e99-sprinkles.mark-fc5.workers.dev/ 404
Check Workers & Pages > sprinkles > Settings > Domains & Routes, and the Access application.
DEPLOY FAIL: the login could not be proven at https://sprinkles.marklummus.com/
```

The orchestrator diagnosed the failure at 03:55:33Z:
- Cloudflare's authoritative nameserver (ali.ns.cloudflare.com), 1.1.1.1 and 8.8.8.8 all answered 172.67.218.120 and 104.21.51.19. The Mac's system resolver answered nothing.
- With curl pinned to 104.21.51.19 and no cookie, `/`, `/notebook/x` and `/privacy` each answered 302 to https://mark-fc5.cloudflareaccess.com/cdn-cgi/access/login/sprinkles.marklummus.com, and `http://` answered 301 to https.
- Because the login was proven from outside, the domain was not turned off. Mark flushed the Mac's DNS cache, and after that the name resolved.

### Run 2: `npm --prefix app run deploy -- --placeholder` (the placeholder again), DEPLOY PASS

wrangler printed "Read 1 file" and "No updated asset files to upload".

```
GATE PASS tests
STAGE PASS
BUILD placeholder
DIST PASS
SKIP alternates: the placeholder is the upload that creates the Worker
GATE PASS recheck
Current Version ID: e7934ae6-9917-4997-ace2-8be0568a5b60
OUTSIDE PASS https://sprinkles.marklummus.com/ 302 -> mark-fc5.cloudflareaccess.com
OUTSIDE PASS https://sprinkles.marklummus.com/notebook/x 302 -> mark-fc5.cloudflareaccess.com
OUTSIDE PASS https://sprinkles.marklummus.com/privacy 302 -> mark-fc5.cloudflareaccess.com
OUTSIDE PASS http://sprinkles.marklummus.com/ 301 -> sprinkles.marklummus.com
OUTSIDE PASS https://sprinkles.mark-fc5.workers.dev/ 404
OUTSIDE PASS https://b81f7e99-sprinkles.mark-fc5.workers.dev/ 404
OUTSIDE PASS https://e7934ae6-sprinkles.mark-fc5.workers.dev/ 404
DEPLOY PASS
```

After this run, at 04:13:21Z, the orchestrator ran a no-cookie curl from this Mac with system DNS and got the same 302, 301 and 404 answers.

### Run 3: `npm --prefix app run deploy` (the app, about 04:20Z), DEPLOY PASS

```
OUTSIDE PASS https://sprinkles.mark-fc5.workers.dev/ 404
OUTSIDE PASS https://b81f7e99-sprinkles.mark-fc5.workers.dev/ 404
OUTSIDE PASS https://e7934ae6-sprinkles.mark-fc5.workers.dev/ 404
GATE PASS alternates
GATE PASS recheck
Read 7 files from the assets directory
Found 5 new or modified static assets to upload: /index.html, /assets/index-fIZYInaZ.css, /fonts/OFL.txt, /assets/index-DJ0bWYJ9.js, /fonts/caveat-regular.woff2
Uploaded sprinkles; Deployed sprinkles triggers; sprinkles.marklummus.com (custom domain)
Current Version ID: 3d0b6bda-e517-4466-ab34-9a2e81c5b2a3
OUTSIDE PASS https://sprinkles.marklummus.com/ 302 -> mark-fc5.cloudflareaccess.com
OUTSIDE PASS https://sprinkles.marklummus.com/notebook/x 302 -> mark-fc5.cloudflareaccess.com
OUTSIDE PASS https://sprinkles.marklummus.com/privacy 302 -> mark-fc5.cloudflareaccess.com
OUTSIDE PASS https://sprinkles.marklummus.com/assets/index-DJ0bWYJ9.js 302 -> mark-fc5.cloudflareaccess.com
OUTSIDE PASS http://sprinkles.marklummus.com/ 301 -> sprinkles.marklummus.com
OUTSIDE PASS https://sprinkles.mark-fc5.workers.dev/ 404
OUTSIDE PASS https://b81f7e99-sprinkles.mark-fc5.workers.dev/ 404
OUTSIDE PASS https://e7934ae6-sprinkles.mark-fc5.workers.dev/ 404
OUTSIDE PASS https://3d0b6bda-sprinkles.mark-fc5.workers.dev/ 404
DEPLOY PASS
```

### Task 2's outside answer (the executor, after run 3)

- The executor's run at 2026-12-02T04:20:06Z: `curl -s -o /dev/null -m 20 -A sprinkles-deploy-check/1 -H 'Accept: text/html' -w '%{http_code} %{redirect_url}' https://sprinkles.marklummus.com/` exited 0 with `302` to `https://mark-fc5.cloudflareaccess.com/cdn-cgi/access/login/sprinkles.marklummus.com?…` (query left out), so the verification's result is "PASS login answers from outside". It read no cookie and passed no sign-in.
- wrangler in the main checkout's app/node_modules: 4.169.0, so "PASS main node_modules wrangler 4.169.0".
- The main checkout's tracked files, compared without git: all 519 outside .planning/ and .impeccable/ are byte-identical to main fb0736f1, app/package.json and app/package-lock.json among them. The orchestrator also confirmed that no tracked file changed after the install.
- Between runs 1 and 2, Mark added an `observability` block to app/wrangler.jsonc in the main checkout, then restored the file before runs 2 and 3. No deployed version has logging.

