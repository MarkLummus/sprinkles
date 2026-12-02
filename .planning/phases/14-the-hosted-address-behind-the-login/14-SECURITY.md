---
phase: "14"
slug: "the-hosted-address-behind-the-login"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-02"
---

# Phase 14 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

Audited on 2026-12-02 against main f0f04885. Nothing under app/ changed after the deployed commit fb0736f1 (app version 3d0b6bda). Full suite: 155 files, 5355 tests passing. The no-cookie probes at 2026-12-02T04:26:49Z returned:

- 302 to the Access login on mark-fc5.cloudflareaccess.com for /, /notebook/x, /privacy and /assets/nope.js;
- 301 to https for http://;
- 404 for workers.dev and the three version addresses (b81f7e99, e7934ae6, 3d0b6bda).

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Browser to Cloudflare Access | Every request to sprinkles.marklummus.com meets Access first. Only the one email in the Emails rule passes, by One-time PIN. | Sign-in email, the Access cookie (high) |
| Access to the Worker | The Worker serves the built app from its assets. It reads only the method, URL and Accept header. | Requests for static files (low) |
| Alternate addresses | workers.dev and the per-version URLs bypass the custom domain's Access app, so they must stay off. | The app bundle if exposed (high) |
| The Mac's deploy to Cloudflare's API | The Keychain token, used only by wrangler child processes after every gate passes. | API token with Workers Admin (high) |
| Repository to the npm registry | wrangler 4.169.0, pinned in the lockfile, installed with --ignore-scripts. | Build tooling (medium) |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-14-01 | Tampering | library Steps | low | mitigate | Children rendered as React children; raw-HTML scan over ui/library (Steps.jsx:15-37, library-source.test.js) | closed |
| T-14-02 | Info disclosure | /components amendment | low | mitigate | Library pieces only; import scan over Components*.jsx | closed |
| T-14-03 | Repudiation | policy page wording | medium | mitigate | D-22 sentence and date pinned; 14-policy-conform.mjs CONFORM PASS 48 | closed |
| T-14-04 | Tampering | PrivacyPage | low | mitigate | No dangerouslySetInnerHTML; library imports only | closed |
| T-14-05 | Info disclosure | PrivacyPage links | low | mitigate | One link, back to "/"; no external scheme (PrivacyPage.test.jsx:96-98) | closed |
| T-14-06 | Info disclosure | alternate addresses | high | mitigate | workers_dev and preview_urls false (wrangler.jsonc:6-7), config pinned by hosting-repo.test.js, the deploy probes every alternate; live 404 | closed |
| T-14-07 | Tampering | Worker routing | medium | mitigate | Only GET/HEAD with Accept text/html on a non-file path gets the app page (worker/index.js:17-51); WALK PASS 18 | closed |
| T-14-26 | DoS | Worker deep links | medium | mitigate | First-segment routing swept over every router.jsx route; import validation not narrowed | closed |
| T-14-08 | Info disclosure | edge rewrites | high | mitigate | no-transform on every text/html response; Configuration Rule saved for the hostname. Served-page check pending in check-p14-mac-sign-in steps 4-5 | closed |
| T-14-09 | Info disclosure | secrets in the repository | high | mitigate | .gitignore env patterns, 0 tracked env files, a vars key refused by test, the deploy's env-files gate | closed |
| T-14-SC (14-03) | Tampering | wrangler install | high | mitigate | Exact pin 4.169.0 with integrity; 0 earlier lockfile entries changed; no .npmrc or script approvals | closed |
| T-14-11 | Info disclosure | deploy token | high | mitigate | Keychain read only after the gates; childEnv only to the wrangler spawns; shell token refused; sentinel tests | closed |
| T-14-12 | Tampering | deploy source | high | mitigate | Branch, untrimmed -z porcelain, origin and suite gates; tested on real git in throwaway repositories | closed |
| T-14-13 | Info disclosure | outside check | high | mitigate | Every address probed with no cookie; manual redirects; https and an exact team host required; exit 2 on any app answer. Runs 2 and 3 passed | closed |
| T-14-14 | Spoofing | Location parsing | medium | mitigate | try/catch parse; https and exact host match; tests for other host, http, relative, missing, unparsable | closed |
| T-14-15 | Elevation of privilege | child processes | medium | mitigate | spawnSync with argument arrays only; no shell; args gate admits only --placeholder | closed |
| T-14-16 | Info disclosure | third-party loads in dist | medium | mitigate | scanDist over index.html and CSS; source-level scan. The data: exemption has no test (14-04 deviation 1) | closed |
| T-14-29 | Info disclosure | outside check outcome | high | mitigate | classifyOutside fails by default; ENOTFOUND passes only for the alternates. Run 1 failed closed in production | closed |
| T-14-17 | Elevation of privilege | Access policy | high | mitigate | Access application read back (Mark's Done on todo-p14-cloudflare-access-and-zone; sessions confirmed in chat); the address answers 302 to the team host. Behaviour check pending in check-p14-off-list-emails | closed |
| T-14-18 | Info disclosure | order of setup | high | mitigate | Access and Keychain done 03:34-03:35Z, before the first run at about 03:53Z; deploy requires the 302 | closed |
| T-14-19 | Info disclosure | zone settings | medium | mitigate | Configuration Rule scoped to sprinkles.marklummus.com; nothing zone-wide changed. Portfolio check pending in check-p14-portfolio-unchanged | closed |
| T-14-20 | Elevation of privilege | token scope | medium | mitigate | Two policies read back: Workers Admin on the account, Workers Routes Write on marklummus.com. No expiry and all IPs allowed (informational) | closed |
| T-14-21 | Info disclosure | Keychain setup | high | mitigate | setupHint ends in a bare -w, so security prompts; the gate checks existence only | closed |
| T-14-30 | Spoofing | workers.dev label | medium | mitigate | WORKERS_DEV_SUBDOMAIN 'mark-fc5' matches the reading; the host resolves and answers 404 | closed |
| T-14-31 | Info disclosure | planning files | medium | mitigate | 0 email-shaped strings, 0 32-hex strings in the readings, rows and SUMMARYs | closed |
| T-14-22 | Info disclosure | first deploy | high | mitigate | The `recorded` gate; Access read back first; 302 seen by runs 2 and 3 and two later probes | closed |
| T-14-23 | Info disclosure | the creating upload | high | mitigate | Run 1 was the one-file placeholder (b81f7e99); run 3 passed the alternates gate before upload | closed |
| T-14-25 | Tampering | existing Worker | medium | mitigate | No Worker named sprinkles existed | closed |
| T-14-32 | Tampering | main moving mid-deploy | low | mitigate | Origin gate and RECHECK; main at fb0736f1 through all three runs | closed |
| T-14-SC (14-07) | Tampering | wrangler in the main checkout | medium | mitigate | 4.169.0 installed with --no-save; no tracked file changed. The readings file names --no-save only; the SUMMARY names --ignore-scripts too | closed |
| T-14-27 | Info disclosure | alternates before upload | high | mitigate | ALTERNATES gate refuses on an unlistable Worker (exit 1) or an open address (exit 2); placeholder holds nothing of the app | closed |
| T-14-28 | Tampering | staged build | medium | mitigate | mkdtemp staging from the gated commit; DIGEST and RECHECK before wrangler deploy | closed |
| T-14-24 | Elevation of privilege | deploy token breadth | medium | mitigate | Narrow the token to Workers Editor on the sprinkles Worker, delete the old token and redeploy: row run-p14-narrow-token-and-redeploy, not yet run | open — below high threshold (non-blocking) |
| T-14-10 | Elevation of privilege | Worker input | low | accept | See Accepted Risks Log | closed |
| T-14-SC (14-01) | Tampering | packages | low | accept | See Accepted Risks Log | closed |
| T-14-SC (14-02) | Tampering | packages | low | accept | See Accepted Risks Log | closed |
| T-14-SC (14-04) | Tampering | packages | low | accept | See Accepted Risks Log | closed |
| T-14-SC (14-05) | Tampering | packages | low | accept | See Accepted Risks Log | closed |
| T-14-SC (14-06) | Tampering | packages | low | accept | See Accepted Risks Log | closed |
| T-14-SC (14-08) | Tampering | packages | low | accept | See Accepted Risks Log | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-14-01 | T-14-10 | The Worker reads only request.method, request.url and the Accept header (worker/index.js:41-48). It parses no body or cookie and holds no auth code, so it has no privilege to escalate. | Plan 14-03 (Mark-approved plans) | 2026-12-02 |
| AR-14-02 | T-14-SC (14-01) | The plan adds no package. | Plan 14-01 | 2026-12-02 |
| AR-14-03 | T-14-SC (14-02) | The plan adds no package. | Plan 14-02 | 2026-12-02 |
| AR-14-04 | T-14-SC (14-04) | package.json gained only the deploy script line. | Plan 14-04 | 2026-12-02 |
| AR-14-05 | T-14-SC (14-05) | Dashboard work only; no package change. | Plan 14-05 | 2026-12-02 |
| AR-14-06 | T-14-SC (14-06) | npm ci --ignore-scripts ran in a scratch folder; no repository package file changed. | Plan 14-06 | 2026-12-02 |
| AR-14-07 | T-14-SC (14-08) | Only app/scripts/ changed. | Plan 14-08 | 2026-12-02 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-02 | 40 | 39 | 1 (T-14-24, medium, non-blocking) | gsd-security-auditor |

Informational: the observability block Mark added to app/wrangler.jsonc between runs 1 and 2 was restored before runs 2 and 3; no deployed version had it, and hosting-repo.test.js refuses it.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-02 (T-14-24 closes when run-p14-narrow-token-and-redeploy is done)
