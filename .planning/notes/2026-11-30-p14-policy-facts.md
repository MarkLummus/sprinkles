---
date: "2026-11-30"
by: Sid
for: Phase 14 design round 2 (POLICY-01), 14-CONTEXT D-03, D-05, D-15
---

# Phase 14 policy facts, checked before the wording

Each fact the round 2 policy board states, checked against Cloudflare's (or Apple's) own documentation on 2026-11-30 with WebFetch. A fact not confirmed by an official source is marked and left out of the wording (D-05, D-15). Confidence: HIGH = the official page says it in so many words; MEDIUM = the official page says it with a gap the wording must respect; LOW = not found in an official source.

## (a) D1 Time Travel on the Workers Free plan

| Fact | Confidence | Source |
|---|---|---|
| A database can be restored "to any minute within the last 7 days on the Workers Free plan" (30 days on Workers Paid). | HIGH | https://developers.cloudflare.com/d1/reference/time-travel/ ; the limits table says "30 days (Workers Paid) / 7 days (Free)": https://developers.cloudflare.com/d1/platform/limits/ |
| Time Travel "is always on"; nothing has to be turned on, and the page gives no way to turn it off. | HIGH | https://developers.cloudflare.com/d1/reference/time-travel/ |
| A `DELETE` without a `WHERE` clause is one of the cases Time Travel is for, so rows emptied out of a database can be brought back for 7 days. "Bookmarks outside your plan's retention window cannot be used as a restore point." | HIGH | https://developers.cloudflare.com/d1/reference/time-travel/ |
| What happens to Time Travel history when the whole database is deleted. | LOW: not stated anywhere checked (time-travel, limits, FAQ, wrangler `d1 delete`) | https://developers.cloudflare.com/d1/reference/faq/ ; https://developers.cloudflare.com/d1/wrangler-commands/ |
| Deleting a database in the dashboard: D1 SQL database page, select the database, Settings, Delete, type the name to confirm. Running SQL in the dashboard: select the database, Console, paste, Execute. | HIGH | https://developers.cloudflare.com/d1/get-started/ |

So the 7-day earlier copy (D-03) is confirmed for a central copy that is emptied (rows deleted). It is not confirmed for a database that is deleted. That is why the board puts the removal method to Mark (question 2).

## (b) What Access records per sign-in, and for how long (Zero Trust Free)

| Fact | Confidence | Source |
|---|---|---|
| Each Access authentication event records: App, User email, User ID, IP address, App UID, App domain, App type, Event, Connection (for example `onetimepin`), Allow (true or false), Request time, Ray ID, Country. No user agent is listed. | HIGH | https://developers.cloudflare.com/cloudflare-one/insights/logs/audit-logs/ |
| Read at Zero Trust > Insights > Logs > Access authentication logs. | HIGH | same page |
| Retention table row "Access logs": Free 24 hours, Standard 30 days, Access 30 days, Gateway 24 hours, Enterprise 180 days. Admin logs: 18 months on every plan. | MEDIUM: the row says "Access logs", not "Access authentication logs" by name; Mark's account is on the Zero Trust Free plan (his dashboard, 2026-11-29) | https://developers.cloudflare.com/cloudflare-one/insights/logs/ |
| The Users page (Zero Trust > Team & Resources > Users) shows each user's identity, seat usage and "Recent activities": "The user's five most recent Access login attempts". | HIGH that it exists; LOW on how long the five attempts stay and which fields they show | https://developers.cloudflare.com/cloudflare-one/team-and-resources/users/users/ |
| Removing a user's seat keeps the user: "their user record will remain in your Zero Trust Organization." No way to delete the user record is described. | HIGH | https://developers.cloudflare.com/cloudflare-one/team-and-resources/users/seat-management/ |
| An admin can revoke one user's session "across all applications in your account" from the Users page's Action menu, or every session of one application with "Revoke existing tokens". | HIGH | https://developers.cloudflare.com/cloudflare-one/identity/users/session-management/ |

So "each sign-in is recorded for a short time" (D-05) holds for the sign-in log: 24 hours, stated as a number. But the hosting service also keeps the user record, with the email, after that and after removal. The board puts that to Mark (question 3).

## (c) What the Access session stores on the device

| Fact | Confidence | Source |
|---|---|---|
| Access sets a cookie named `CF_Authorization` on the application's domain, holding a JSON Web Token. | HIGH | https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/ |
| The token's claims: aud, email, exp, iat, nbf, iss, type, identity_nonce, sub (the user's ID), country. | HIGH | https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/application-token/ |
| The cookie's expiry follows the policy's session duration if set, else the application's, else 24 hours. HttpOnly and SameSite are the admin's choice (default none). | HIGH | https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/ |
| Session durations "range from immediate timeout to one month. The default value is 24 hours." | HIGH | https://developers.cloudflare.com/cloudflare-one/identity/users/session-management/ |
| A second, global session cookie on the team domain (`mark-fc5.cloudflareaccess.com`). | MEDIUM: the cookie page's table is headed "(Access application domain)", implying another; its claims were not read | https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/ |

The wording says only "a cookie that keeps you signed in for a month; it holds your email and when it runs out". The month is D-06's setting, made in Phase 14.

## (d) Can the zone add anything to a page a Worker serves on a custom domain, and can it be turned off per hostname

| Fact | Confidence | Source |
|---|---|---|
| A Worker on a Custom Domain "is treated as an origin". No official page says whether zone features that rewrite HTML (Web Analytics injection, Email Obfuscation) apply to a Worker's responses. Treat them as applying until the deploy's own check shows the served page. | MEDIUM | https://developers.cloudflare.com/workers/configuration/routing/custom-domains/ ; https://developers.cloudflare.com/workers/static-assets/ (says nothing) |
| Email Address Obfuscation "injects a small decode script (`email-decode.min.js`)". It does not apply to HTML "specifically added by a Worker". It can be limited to or kept off hostnames "use a configuration rule". | HIGH | https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/ |
| Web Analytics automatic setup on a proxied zone is "enabled by default" and injects the JS snippet on every page unless Rules limit it. The beacon script is `static.cloudflareinsights.com/beacon.min.js` (named in the page's own script tags; a third-party host); automatic setup reports to the site's own `/cdn-cgi/rum`. `Cache-Control: no-transform` on the response also stops injection. | HIGH for injection and off-switches; MEDIUM for the beacon's host (code sample only) | https://developers.cloudflare.com/web-analytics/get-started/ ; https://developers.cloudflare.com/web-analytics/faq/ |
| Configuration Rules can, per hostname or path: Disable Real User Monitoring (`disable_rum`), Email Obfuscation off (`email_obfuscation: false`), Rocket Loader, Disable Zaraz (`disable_zaraz`), Automatic HTTPS Rewrites, Fonts (rewrites Google Fonts), Polish, Markdown for Agents, and Response Body Buffering `none`, under which "features that change HTML response bodies do not apply their changes". | HIGH | https://developers.cloudflare.com/rules/configuration-rules/settings/ |
| Bot Fight Mode turns on JavaScript Detections, which inject a script from `/cdn-cgi/challenge-platform/...` into HTML pages; under Bot Fight Mode it "is automatically enabled and cannot be disabled". No per-hostname switch is described. | HIGH | https://developers.cloudflare.com/bots/additional-configurations/javascript-detections/ |

Not read by Mark on 2026-11-29: whether Bot Fight Mode is on for `marklummus.com`. If it is, its script reaches the Sprinkles host and no configuration rule turns it off; whether Response Body Buffering `none` stops it is not stated. For the phase researcher and Mark's dashboard check, not for the wording: the policy promises "only its own files", and POLICY-02's deploy check proves it on the served page.

## Device steps (removal step 3)

| Fact | Confidence | Source |
|---|---|---|
| Mac Safari: Safari > Settings > Privacy > Manage Website Data, select the website, Remove (not Remove All). | HIGH | https://support.apple.com/guide/safari/manage-cookies-sfri11471/mac |
| iPad and iPhone: Settings > Apps > Safari > Advanced > Website Data. Apple's page describes only "Remove All Website Data" there; removing one site from that list is not described. | HIGH for the path; MEDIUM for one site | https://support.apple.com/en-us/105082 |
| Deleting a Home Screen web app removes its storage. | LOW: not found | (none) |

The wording names the path and "remove sprinkl.es" (the host changed in Phase 14.1, D-07, Mark 2026-12-03), and says "if Sprinkles is on a Home Screen, delete it there too" as a step, not as a claim about what that removes. Mark walks these once in the D-01 practice; they are not device-verified.

## Left out of the wording because not confirmed

- How long a deleted D1 database is kept, or whether Time Travel covers it.
- How long the Users page keeps the five most recent sign-in attempts, and their fields.
- Whether deleting a Home Screen app removes its data.
- The database's region (not chosen yet).
