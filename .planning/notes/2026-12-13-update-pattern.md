---
date: "2026-12-13"
by: Claude (plan 16-13)
for: STORE-06, the one written update pattern; Phase 16 decisions D-03, D-04, D-12
---

# How a change reaches devices that already hold a copy

Every change to Sprinkles is one of three kinds. Name the kind first; it decides what must be done and what must be tried before a deploy.

Two numbers are involved and they are not the same thing. `DB_VERSION` (`app/src/store/db.js`) is the shape of the device's database: which stores and indexes exist. `DATA_VERSION` (`app/src/domain/dataVersion.js`, and the same number in `app/worker/dataVersion.js`) is the shape of a stored record, and the device and the central store must agree on it (D-03). `STORE_SCHEMA_VERSION` is the export file's number, a third thing again.

## 1. Screens only

A new build changes how things look or behave and touches no stored record, no kept draft, no waiting change. `DB_VERSION` and `DATA_VERSION` stay. A device on the older build keeps working; the Update button in the bar writes the kept drafts and reloads onto the new build (Phase 15). Nothing else is needed.

**Kept pen drafts under this kind** (quick 261224-gjd). The app never deletes one, so:

- A kept draft may gain an optional key with no number moved: the fit check ignores a key it does not know at the record's top level, and drafts are neither synced nor exported (`typedOn` came so).
- Narrowing what a draft may hold sends every kept one to the "no longer fits" block, where it can only be read and discarded. `app/src/domain/keptWords.js` must still read the old fields.
- A lift of stored versions (kind 3) must lift each draft's `typedOn` too, or Save over this version refuses every draft kept before the lift.
- An edit draft's `typedOn` is the editor's payload, not a version (quick 261224-r76). An edit also carries `baseVersion`, the fingerprint of the stored version it began on, so a lift of versions must move that too: lift each kept edit's `baseVersion` and its `typedOn`, or every kept edit goes to the "no longer fits" block.

**A device's own sync rows under this kind** (quick 261225-041). A `syncMeta` row may carry `added`: the body an Import added the record with, kept while the record has no base. It is never sent and never exported, and no number moved for it. A lift of records (kind 3) must lift that body as it lifts the base, or an added record is taken for the maker's change and is sent over newer work.

## 2. A new store or index (the shape of the database)

Raise `DB_VERSION`. Guarded creates only: `if (!db.objectStoreNames.contains(...))`, no drop, no clear, no lift of records. `DATA_VERSION` stays, because no record changed. The ratchets in `app/src/store/db.test.js` hold this. This kind needs the old-shape trial below.

This phase's own change is the worked example: `DB_VERSION` 10 to 11 adds `syncMeta` and `syncState` and nothing else, and a profile at 10 keeps every record. Its trials are `app/tests/db-upgrade-11.test.js` (a hand-built version-10 profile opened through `openStore()`, every record equal, an interrupted upgrade leaving the profile at 10) and, because fake-indexeddb is not WebKit, `16-first-copy-walk.mjs` in the phase folder: `--old-profile` (a profile written by the previous build's own controls, reached through that build's own Update) and `--failed-upgrade` (the upgrade made to throw).

## 3. A change to the shape of a record

Raise `DATA_VERSION` in both modules, together with the pinned numbers in `app/src/domain/dataVersion.test.js` (`DATA_VERSION`, `STORE_SCHEMA_VERSION`, `VERSION_SCHEMA_VERSION`, `BATCH_SCHEMA_VERSION`). That test fails on purpose when a shape number moves without this note being followed.

- **On the device:** write a pure `lift` from the old shape to the new one in `app/src/domain/`. Run it once after the new build opens, over every stored record, every `syncMeta` base and every waiting change, in one transaction, never inside the database upgrade callback. Write the new `syncState.dataVersion` in that same transaction.
- **Central:** a forward-only D1 migration lifts every maker's rows and sets `central_meta.data_version` in the same migration.

## The order

1. The migration is applied before the Worker that expects it is uploaded. The deploy does this itself: its MIGRATE step runs before the upload, and the Worker answers 503 "updating" to a known route while `central_meta` still holds a different number than the Worker, which covers the gap.
2. The Worker and the app deploy together.
3. A device still on the old data version is refused with 426 and told to Update; it can still read and Export meanwhile.

## Tried on a copy in the old shape, before it deploys

- **The device:** a fixture profile at the old `DB_VERSION` holding a record in every store and a kept draft of each kind, opened by the new build; every record equal (or lifted as specified), the indexes intact, an interrupted upgrade leaving the profile at the old version, and the Export of the result valid. In a unit test that is the `db-upgrade-N.test.js` file for the step. In a browser it is the walk above: serve the build of the commit before the change, make the profile through its own controls, stop it, serve the new build at the same origin and port, and let the old build's own Update bring the new one in.
- **D1:** apply migrations 1 to N-1 to a database in a workerd test, insert old-shape rows, apply migration N, assert what the rows became. Migration 0001 is the first, so this phase has no earlier migration to start from; the test is written with the first migration after it (`app/worker/schema.workers.test.js` applies 0001 to a local D1 and is the file to extend).

## When it goes wrong

- **A device upgrade fails.** The browser rolls back the whole upgrade, so the device's copy is as it was, at the old `DB_VERSION`, and the app says so: "Couldn’t open your recipes. Try reloading." (the boot's catch in `app/src/main.jsx`). The next open tries the upgrade again. `--failed-upgrade` shows the page, the database still at 10 and every record equal, and the same profile upgrading when the failure is gone.
- **A D1 migration fails.** The migration that failed is rolled back on its own, but wrangler applies each migration file by itself, so the migrations applied before it in the same run stay applied. The deploy says MIGRATE FAIL and uploads nothing. "The copy is as it was" is therefore not true of D1 after a run of several migrations. The way on is a new migration forward, or D1 Time Travel to a minute before the deploy (7 days on the Free plan, as the policy page says).

## One-line version

Name the kind (screens, a new store, a record shape); raise the number that moved and only that one; migrate before upload; try the step on a copy in the old shape; and know the failed-upgrade line.
