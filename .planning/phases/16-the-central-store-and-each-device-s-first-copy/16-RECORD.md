# Phase 16 record: answers, measurements and deploys

Written by plan 16-01 on 2026-12-13. Later plans append their sections. Re-recording an answer replaces its section's body; it never adds a second section.

## D16 approval

Row: look-d16-settled. Mark answered "Approve as written" (no change to the words); the row was resolved 2026-12-13T22:47:41.000Z (row version 2). The register's D16 Date is 2026-12-13.

Approved text, first sentence: "Each device keeps a full copy of the maker's recipes, versions and batches, and works with no connection."

## Data version protocol

Claude's choice (16-CONTEXT.md, Claude's Discretion: names and starting value). D-03 itself is Mark's and already settled; these are the names and the first value under it.

- Name: `DATA_VERSION`.
- First value: `1`.
- It is its own number (D-03). It is not tied to `STORE_SCHEMA_VERSION` (9), which stays the export file's number, and it is not tied to `DB_VERSION`, `VERSION_SCHEMA_VERSION` or `BATCH_SCHEMA_VERSION`.
- Header on every request: `X-Sprinkles-Data-Version`.
- A request whose header is missing, or is not a positive integer, is refused with 400 and the body `{ "error": "dataversion" }`.
- A request whose header is lower than the central data version is refused with 426 and the body `{ "error": "update", "dataVersion": <central> }`. A header higher than the central value is refused the same way, since a stale Worker must never take a newer shape.
- When the central data version (`central_meta.data_version`) differs from the Worker's own `DATA_VERSION`, the Worker answers 503 with the body `{ "error": "updating" }`. This closes the window between a migration being applied and the Worker being deployed.

## Central schema

Claude's choice (16-CONTEXT.md, Claude's Discretion: table and key names), as in 16-RESEARCH.md "Central schema" (Pattern 2).

- Tables: `central_meta`, `makers`, `records`.
- `central_meta`: `key` (primary key), `value`; holds the row `data_version`, first value `1`.
- `makers`: `maker_id` (primary key, random, made by the Worker; never the email, never Access's sub), `email` (the verified, lowercased claim, unique), `seed_rev`, `seq`, `created_at`.
- `records`: `maker_id`, `tbl` (one of `recipes`, `versions`, `batches`), `id`, `rev`, `seq`, `body`, `updated_at`; primary key `(maker_id, tbl, id)`; index `records_by_seq` on `(maker_id, seq)`.
- Key names: `maker_id` (who owns a record), `tbl` (which kind of record), `id` (the record's own id), `rev` (the revision the device holds as its base), `seq` (the per-maker counter and the cursor for paging).

## Copy additions look

look-p16-copy-additions: answered. Mark closed the row (status done, resolved 2026-12-13T21:11:46.941Z, row version 4) with no note and no change asked, so the boards and their proposed words (No connection, Sign in again, the policy page's Back) stand approved as drawn. Plan 16-15's deploy gate on this row is met.

## Provisioning

Written by plan 16-14, Task 1, on 2026-12-14 (UTC). Task 3 adds its own lines below ("Before the create", "created by plan 16-14", the location choice, the cross-check).

The probe. The orchestrator ran `node app/scripts/cf.mjs d1 list` on 2026-12-14 (UTC) from the main checkout at ff4b7892, because this plan's executor may not read the Keychain. The executor did not run it.

- Exit status: 1.
- What failed: wrangler authenticated with the Keychain token, then the request for the account's D1 database list was refused with "Authentication error [code: 10000]". No database list was returned.
- Whether a database named sprinkles already exists: NOT KNOWN from this probe, because no list came back. Task 3 lists again before any create and decides from that list: a database named sprinkles with no "created by plan 16-14" line stops the plan rather than being adopted (review K62).
- Reading: the token lacks D1 access (assumption A2), so the probe failed and the row `todo-token-d1` is written beside `todo-access-aud`, `check-export-before-copy` and `decide-d1-location`.

Nothing else of the probe's output is recorded: no account id, no address, no log path.

Before the create: the orchestrator ran `node app/scripts/cf.mjs d1 list` again from the main checkout on 2026-12-14 (UTC), after Mark's token change (todo-token-d1, done). Exit status: 0. No database named sprinkles exists, so the create may run, and the create needed the token change (assumption A2 held). The executor did not run it. Location choice (decide-d1-location): no-hint, so the create runs with no flag. Nothing else of the output is recorded: no account id, and no other database's name or id.

## Export first

Recorded 2026-12-14T00:58:32Z (read from the clock). Mark's answer on check-export-before-copy: exported. The place he named: Safari on the Mac. Asked whether any place that holds recipes did not show Export or was left unexported, he answered: none. He named no place he could not export.
