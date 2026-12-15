# API Coverage — Cloudflare (D1, Workers, wrangler, Cloudflare MCP)

> Full coverage by default. Opt-outs are explicit, reasoned decisions.

Phase 17 adds sync to the central store Phase 16 built: two D1 tables (the op log and the kept copies) by migration 0002, GET and POST /api/changes on the Worker, and the CPU readings after the deploy. Each row below is integrated or opted out with its reason.

| capability | decision | reason |
|---|---|---|
| D1 database binding (env.DB, prepare, bind, batch as one transaction) | INTEGRATE | one read batch and one write batch per send (plan 17-05); the write batch's rollback is the race guard |
| wrangler d1 migrations (0002_sync.sql, applied by the deploy's MIGRATE step) | INTEGRATE | |
| D1 local in workerd tests (@cloudflare/vitest-plugin, second local D1) | INTEGRATE | plans 17-03 and 17-05; the second D1 holds the old-shape trial |
| wrangler d1 execute --remote (read-only, through cf.mjs) | INTEGRATE | plan 17-16 reads the new tables back by name only |
| Miniflare and the V8 inspector Profiler (local CPU harness) | INTEGRATE | plan 17-05's 17-cpu-harness.mjs; no network, no account |
| Workers Logs and metrics (observability enabled, Mark's decision of 2026-12-14) | INTEGRATE | read through the read-only Cloudflare MCP for the CPU readings after the deploy (plan 17-16) |
| Workers static assets binding (unchanged from Phase 14) | INTEGRATE | |
| wrangler dev (the dev entry, local and LAN, for the walks and the iPad rows) | INTEGRATE | |
| Workers Paid plan (higher CPU limit) | OPT-OUT | D-14: the phase plans for the free plan; the paid plan is Phase 18's decision with a full day's numbers |
| D1 generated columns (a column over records' JSON) | OPT-OUT | not needed: json_extract inside the read batch does the lookup; an ALTER on records cannot name maker_id, which the central scan requires (research A10 dropped) |
| D1 read replication and Sessions API | OPT-OUT | one maker, one region; bookmarks on every request for no gain at this size |
| D1 Time Travel (restore) | OPT-OUT | not run in this phase; the update pattern note names it as the undo |
| Durable Objects | OPT-OUT | the D1 batch's transaction and the rev check order the writes; one maker needs no coordinator |
| Workers KV, R2, Queues | OPT-OUT | nothing in this phase needs them; D1 holds the records, the op log and the kept copies |
| Access identity endpoint (/cdn-cgi/access/get-identity) | OPT-OUT | the verified token's email is enough, as in Phase 16 |
| Cloudflare MCP writes and deploys | OPT-OUT | the MCP is read-only by grant; writes and deploys stay on deploy.mjs and cf.mjs (Keychain token) |
