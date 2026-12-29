# API Coverage — Cloudflare (Workers, static assets, Access, zone rules, wrangler)

> Full coverage by default. Opt-outs are explicit, reasoned decisions.

Phase 14 hosts the built app on Cloudflare behind Access. The surface below is the Cloudflare capability set this phase touches or could touch; each row is integrated or opted out with its reason.

| capability | decision | reason |
|---|---|---|
| wrangler deploy (Worker plus static assets upload) | INTEGRATE | |
| wrangler versions list --json (version ids for the outside check) | INTEGRATE | |
| wrangler dev (local replay of the routing table) | INTEGRATE | |
| wrangler deploy --dry-run (offline config and bundle proof) | INTEGRATE | |
| Workers static assets binding (env.ASSETS.fetch, run_worker_first) | INTEGRATE | |
| Workers Custom Domain (routes[].custom_domain) | INTEGRATE | |
| workers.dev route | OPT-OUT | turned off in committed config by design (D-08): one address, behind the login |
| Version and preview URLs | OPT-OUT | turned off in committed config by design (D-08); checked from outside on every deploy |
| Access self-hosted application, Emails policy, One-time PIN, session length | INTEGRATE | |
| Access application logo or custom login page | OPT-OUT | deferred by Mark (D-07, Deferred Ideas): no public place to host a logo yet |
| Access JWT check in the Worker (Cf-Access-Jwt-Assertion) | OPT-OUT | not needed yet: SIGN-02 arrives with the data API in Phase 16 |
| Configuration Rules per hostname (RUM, Email Obfuscation, Zaraz, Rocket Loader) | INTEGRATE | |
| Cloudflare REST API read of workers.dev and preview state | OPT-OUT | would pass the token outside wrangler's process (D-11); the outside check proves the same |
| D1 database | OPT-OUT | not needed yet: the central store is Phase 16 |
| Workers vars, secrets, KV, R2, Queues, Durable Objects | OPT-OUT | nothing in this phase needs them; no secret in the Worker or config (HOST-05) |
| Workers Builds (Git-connected builds) | OPT-OUT | explicitly out of scope: decision 3, HOST-02 (only Mark's command deploys) |
| Web Analytics and Real User Monitoring | OPT-OUT | explicitly out of scope: POLICY-02; turned off for the host by the Configuration Rule |
| wrangler tail and Workers logs | OPT-OUT | not needed; the policy promises no tracking of the maker's use. Changed: Workers Logs are on since 2026-12-14, and the policy page names them since aaa01e5c (2026-12-29) |
| Zero Trust session revocation (Users page) | INTEGRATE | |
