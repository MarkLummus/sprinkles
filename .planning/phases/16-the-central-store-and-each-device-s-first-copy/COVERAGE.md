# API Coverage — Cloudflare (D1, Access JWT, Workers, wrangler)

> Full coverage by default. Opt-outs are explicit, reasoned decisions.

Phase 16 adds the central store: a D1 database behind the Worker, the Worker's own check of the Access token, and the first copy. Phase 14's matrix opted D1 and the Access JWT check out until this phase; each row below is integrated or opted out with its reason.

| capability | decision | reason |
|---|---|---|
| D1 database binding (env.DB, prepare, bind, batch) | INTEGRATE | |
| wrangler d1 migrations (worker/migrations, apply --remote in the deploy) | INTEGRATE | |
| wrangler d1 create, list, info, execute --remote (read-only, through cf.mjs) | INTEGRATE | |
| D1 data location on create (--location or --jurisdiction eu, through cf.mjs) | INTEGRATE | Mark's choice on decide-d1-location (plan 16-14); a jurisdiction can only be set at creation |
| D1 local in workerd tests (@cloudflare/vitest-plugin) | INTEGRATE | |
| Access JWT check in the Worker (Cf-Access-Jwt-Assertion, team certs, AUD) | INTEGRATE | |
| Access identity endpoint (/cdn-cgi/access/get-identity) | OPT-OUT | the verified token's email is enough; a second call adds a dependency and no fact (SIGN-03) |
| Access service tokens | OPT-OUT | refused by design: a token with no email is not a maker; no second identity joins (decision 14 deferred) |
| D1 Time Travel (restore) | OPT-OUT | not run in this phase; named in the update pattern note as the undo, as the policy already says |
| D1 read replication and Sessions API | OPT-OUT | one maker, one region; adds bookmarks to every request for no gain at this size |
| Workers KV, R2, Durable Objects, Queues | OPT-OUT | nothing in this phase needs them; D1 holds the records |
| Workers secrets | OPT-OUT | no secret in the Worker: ACCESS_AUD and the team domain are plain vars, checked by the hosting test (HOST-05) |
| wrangler tail and Workers logs | OPT-OUT | the policy promises no tracking; the Worker logs nothing. Changed: Workers Logs are on since 2026-12-14, and the policy page names them since aaa01e5c (2026-12-29) |
| wrangler dev (local API through the dev entry, LAN for the iPad) | INTEGRATE | |
| Workers static assets binding (unchanged from Phase 14) | INTEGRATE | |
