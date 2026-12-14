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

Written by plan 16-14, Task 1, on 2026-12-14 (UTC). Task 3 adds its own lines below (the list before the create, the create, the location choice, the cross-check).

The probe. The orchestrator ran `node app/scripts/cf.mjs d1 list` on 2026-12-14 (UTC) from the main checkout at ff4b7892, because this plan's executor may not read the Keychain. The executor did not run it.

- Exit status: 1.
- What failed: wrangler authenticated with the Keychain token, then the request for the account's D1 database list was refused with "Authentication error [code: 10000]". No database list was returned.
- Whether a database named sprinkles already exists: NOT KNOWN from this probe, because no list came back. Task 3 lists again before any create and decides from that list: a database named sprinkles that this plan did not record creating stops the plan rather than being adopted (review K62).
- Reading: the token lacks D1 access (assumption A2), so the probe failed and the row `todo-token-d1` is written beside `todo-access-aud`, `check-export-before-copy` and `decide-d1-location`.

Nothing else of the probe's output is recorded: no account id, no address, no log path.

Before the create: the orchestrator ran `node app/scripts/cf.mjs d1 list` again from the main checkout on 2026-12-14 (UTC), after Mark's token change (todo-token-d1, done). Exit status: 0. No database named sprinkles exists, so the create may run, and the create needed the token change (assumption A2 held). The executor did not run it. Location choice (decide-d1-location): no-hint, so the create runs with no flag. Nothing else of the output is recorded: no account id, and no other database's name or id.

created by plan 16-14, 2026-12-14 (UTC): the orchestrator ran `node app/scripts/cf.mjs d1 create sprinkles` with no flag (Mark's no-hint choice) from the main checkout, exit status 0 at 2026-12-14T00:59:02Z. This line is written before the database id goes to the config (review round 2 A38).

Provisioned, 2026-12-14 (UTC). The orchestrator ran the create and the cross-check; the executor ran neither.

- Created: the remote D1 database `sprinkles`, by `cf.mjs d1 create sprinkles` with no flag. Location choice: no-hint (decide-d1-location). Cloudflare placed it in ENAM; that is where Cloudflare put it, not a hint Mark gave.
- Written to the config: the database id to `app/wrangler.jsonc` `d1_databases` and Mark's AUD tag to `vars.ACCESS_AUD`, with `EXPECTED_CONFIG` in `app/tests/hosting-repo.test.js` set to the same two values. Migrations were not applied; the deploy's MIGRATE step in plan 16-15 does that.
- The AUD cross-check (review K67): an unauthenticated request to https://sprinkl.es/ was read for the Access login redirect's `kid` parameter and compared with the tag. The verdict: AUD matched. Neither the redirect address nor the team name is recorded here.
- A2: the create needed the token change. The first list was refused; the list after Mark added D1 Edit to the existing deploy token returned exit status 0, and the create then ran.

## Export first

Recorded 2026-12-14T00:58:32Z (read from the clock). Mark's answer on check-export-before-copy: exported. The place he named: Safari on the Mac. Asked whether any place that holds recipes did not show Export or was left unexported, he answered: none. He named no place he could not export.

## Rows walked in WebKit

Written by plan 16-15, Task 1, on 2026-12-14 (UTC). Each end-of-phase row in 16-device-checks.md was walked in Playwright WebKit as far as WebKit reaches it (desktop Chrome as well where the row is Chrome's, or where a step is about the keyboard), against the dev entry (the real Worker and API with a local D1, only the login replaced) serving a switch-on scratch build, by a scratch walker that is not committed (it imports the Phase 15 walk's server helpers). The hosted rows were walked on 127.0.0.1 in a fresh context at 1366 (the Mac with a fine pointer, the iPad with a coarse one) or 1024 by 1366 (portrait); the two LAN rows against `--serve-lan` then `--serve-lan --ahead` at the Mac's private LAN address over plain http. Nothing here is device-verified. A step WebKit cannot reach is named below and is Mark's alone.

- check-api-inside: walked step 5's script, by evaluating 16-inside-check.js's text in a page of the dev entry at /privacy, in WebKit and in Chrome; the line it printed was `INSIDE FAIL 1 200 - | passed 2 3 4`, so check 1 is the only failing check and checks 2, 3 and 4 are shown passing; the script's other lines were walked with request answers routed in the page (a 403 standing in for Access): request 1 refused gave `INSIDE PASS 4 checks`, a 403 audience on request 2 gave `INSIDE FAIL 2 403 audience | passed 1 3 4`, and two refusals gave `INSIDE FAIL 2 403 keys | 3 403 keys | passed 1 4`; not reachable in WebKit: steps 1 to 4 (the hosted Access login, Chrome's Option-Command-J and its allow-pasting prompt) and check 1's real refusal (the dev entry mints a sign-in for every request, so nothing there can be refused for a missing session, and no script outside a signed-in browser can pass Access, D-11), nor the real Access assertion behind check 2's 400 and the real maker's 39 records behind checks 3 and 4 (here the dev entry's test identity and its scratch seed).
- check-first-copy-mac: walked steps 1 to 5 at 1366 with a fine pointer, in WebKit: opening 1, the Phase 15 build (the build of 38c7c158) learning of the new build, Update in the bar, pressed, Getting your copy then Ready with "Your copy is on this device." and "Sprinkles now works without a connection.", Start, Places then Notebook with 8 recipes among them Mexican Chocolate and Pineapple; opening 2, every tab closed with the new build waiting, the next open shows Getting your copy straight away and no Update; not reachable in WebKit: Safari on the Mac itself, the hosted sign-in in steps 1 and 3 (the dev entry signs every request in), sprinkl.es, and the build live on sprinkl.es today (the old build is a scratch build of 38c7c158 served through the dev entry).
- check-first-copy-ipad-landscape: walked steps 1 to 6 at 1366 with a coarse pointer, in WebKit: both openings, Update, Getting your copy then Ready, Start, Places then Notebook with 8 recipes, and /this-device opened by address on a device that is not behind showing its title only ("Sprinkles | Search | Import | Export | This device", nothing below the title); not reachable in WebKit: the iPad and its Safari tab, the hosted sign-in, and typing in Safari's address bar (the walk opens the address).
- check-first-copy-ipad-home-screen: walked steps 1 to 7 at 1366 with a coarse pointer, in WebKit, with the server stopped for real to stand in for Wi-Fi off: both openings' Update path, Getting your copy then Ready, Start to Home with "Pick up where you left off", then with the server stopped and the page closed and opened again, Home opens, Places then Notebook shows 8 recipes, and Pineapple opens; not reachable in WebKit: the Home Screen app itself (standalone mode, the app switcher), Wi-Fi off on the iPad (context.setOffline breaks every navigation in WebKit, research Q9), and the hosted sign-in; This device is not a step of this row, since the page is reached only from the status item, which shows only while a device is behind, and the app has no address bar (the landscape row opens it by address, and 16-first-copy-walk.mjs opens /this-device with the server stopped in both engines).
- check-first-copy-ipad-portrait: walked steps 1 to 9 at 1024 by 1366 with a coarse pointer, in WebKit and in Chrome, by Playwright's keyboard and taps: the bar holds Tools alone (Search, Import and Export are not in the bar's markup), Tab after a tap on the page reaches Tools after Places and Sprinkles (the page's own links first, then the browser boundary), Space opens the list with Tools keeping the focus, three Tabs go Search, Import, Export, a fourth leaves and closes the list, Shift-Tab then Space, Tab and Escape close it with the focus on Tools, an outside tap closes it, a tap on Tools then on Import raises the file chooser inside the tap and closes the list, and a tap on Places then on Tools closes the Places list and opens the Tools list; not reachable in WebKit: the iPad's hardware Tab with the Magic Keyboard under iPadOS 27 (and where the browser's own controls fall in the order), the real Files sheet (the walk sees the file chooser event, not the sheet), and a real finger.
- check-first-copy-lan: walked steps 1 to 3 in WebKit at 1366 with a coarse pointer against `16-first-copy-walk.mjs --serve-lan` at the Mac's private LAN address, port 8391, over plain http: the page is not a secure context and has no service worker, Getting your copy then Ready with "Your copy is on this device." and Start and no offline sentence (D-10), Start, Places then Notebook with 8 recipes; not reachable in WebKit: the iPad itself on the same Wi-Fi (the walk is the Mac's Playwright browser reaching the Mac's own LAN address), and the network between the two.
- check-update-needed-lan: walked steps 1 to 4 in WebKit on the same page after the first server was stopped by its process id and `--serve-lan --ahead` was started at the same address and port: the bar reads "This device, Update needed" (the first words are the link's hidden name) with no Update button, the This device page's detail reads "This device has an older Sprinkles. Update shows in the bar when it is ready. You can still read and export." with no Update button, Export gives a download named sprinkles-store.json, and renaming Pineapple and pressing Save makes the bar read "Update needed · 1 waiting"; not reachable in WebKit: the iPad, and a Safari download sheet.
- check-worker-cpu: walked none; not reachable in WebKit: the Cloudflare dashboard's Workers metrics and D1's Rows written, and nothing is deployed yet to measure.

Earlier deferred device items that no planned row covers (the rows were not widened for them): the wordmark's place and the bar's height on the iPad (57 tall, wordmark at x 92, measured only in WebKit and Chrome by 16-copy-conform.mjs); Magic Keyboard Tab order through the panel, the status item and Update (only Tools and the Bar list are in check-first-copy-ipad-portrait); screen reader lines (what VoiceOver says for each first-copy state and for the Tools list). Covered inside the planned rows: Start's load through the real service worker (Start in the three hosted rows), Import from the Tools list opening the picker and a tap on Tools while the Places list is open (steps 8 and 9 of the portrait row), and This device on a device that is not behind (step 6 of the landscape row).

## Automated

Written by plan 16-15, Task 1, on 2026-12-14T01:35:54Z (read from the clock). `sh .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-check.sh` ran to its last line with no step excepted, in a scratch folder of its own, from a clean tree at commit dd147e9f4b8fa0e5b75e9dd1f66bf6c89bba3068 (`git rev-parse HEAD`). Its last line:

PHASE16 PASS

Counted in that run: the app project 186 files and 6276 tests and the worker project 6 files and 97 tests, all passing (192 files and 6373 tests in all); `WALK PASS` 100, 26 and 10 checks for the Phase 15 walk, `--update` and `--pens` (six "keeps typing across Update" lines); `CONFORM PASS` 124 (the offer) and 1086 (the policy page); `BOARD PASS 122 cells, 22 live` in WebKit and in Chrome over six board specs with six PASS coverage lines each; `ROWS PASS 30 rows` for Phase 15's rows and `ROWS PASS 13 rows` for this phase's; on the switch-on build `CONFORM PASS` 876 (copy, with --selftest), 3806 (copy), 1294 (behind) and 4224 (tools), `FAKE PASS 27 checks`, and `WALK PASS` 50 (default), 34 (--old-profile), 22 (--failed-upgrade), 8 (--two-tabs) and 6 (--second-identity); the inside script holds no document.cookie and no line comment and is the script line of check-api-inside's row byte for byte; the POLICY-03 sweep passed (the register holds "D16 — Settled", PROJECT.md's and .claude/CLAUDE.md's Persistence labels read "settled, D16" and never provisional, and PRODUCT.md's list of what is explicitly undecided has 8 items and no D16). Every result is Playwright WebKit or desktop Chrome on the Mac, a local dev entry standing in for Access, and device-unverified. PHASE16 PASS is the automated gate only, not acceptance: that waits on the end-of-phase rows (see Open at UAT, written after the deploy).

## First deploy

Written by plan 16-15, Task 3, on 2026-12-14T02:23:27Z (read from the clock). The orchestrator announced the deploy in chat (the first build that replaces each device's copy with the central one and seeds the central store, and that no Sprinkles be opened on the iPad, the iPhone or in Safari until check-api-inside was answered) and ran `npm --prefix app run deploy` from the main checkout, clean, on main at commit c202c0ec3f4b5adb45c63f2498167a6cdb70d9d0, from 2026-12-14T02:10:00Z to 2026-12-14T02:11:28Z, exit status 0. Before it, 16-RECORD.md held D16 approval, Export first, Copy additions look and Automated (commit dd147e9f); no file outside .planning/ and .impeccable/ differed between dd147e9f and main's HEAD, so 16-check.sh was not run again; Mark said he had saved nothing since his export ("Nothing saved since") and answered "Deploy now". The plan's executor ran no part of the deploy and no cf.mjs command.

The deploy's lines, in order, quoted as the orchestrator gave them. Two names are left out on purpose, because this repo is public: the account's workers.dev address and the Access login host (they carry the account's subdomain and team name), shown as the bracketed placeholders. Every other line is exact.

```text
GATE PASS args
GATE PASS main
GATE PASS clean
GATE PASS env-files
GATE PASS origin
GATE PASS shell-env
GATE PASS recorded
GATE PASS wrangler
GATE PASS keychain
GATE PASS tests
STAGE PASS
GATE PASS config
BUILD PASS
DIST PASS
PACKAGES PASS
BUNDLE PASS
(11 lines) OUTSIDE PASS https://<workers.dev address> 404   [the account's workers.dev address and ten version addresses, each 404]
GATE PASS alternates
GATE PASS recheck
MIGRATE PASS
OUTSIDE PASS https://sprinkl.es/ 302 -> <the Access login host>
OUTSIDE PASS https://sprinkl.es/notebook/x 302 -> <the Access login host>
OUTSIDE PASS https://sprinkl.es/privacy 302 -> <the Access login host>
OUTSIDE PASS https://sprinkl.es/sw.js 302 -> <the Access login host>
OUTSIDE PASS https://sprinkl.es/manifest.webmanifest 302 -> <the Access login host>
OUTSIDE PASS https://sprinkl.es/api/state 302 -> <the Access login host>
OUTSIDE PASS https://sprinkl.es/api/copy?after=0&limit=1 302 -> <the Access login host>
OUTSIDE PASS https://sprinkl.es/assets/<the build's script file> 302 -> <the Access login host>
OUTSIDE PASS http://sprinkl.es/ 301 -> sprinkl.es
OUTSIDE PASS https://www.sprinkl.es/ 301 -> sprinkl.es
OUTSIDE PASS http://www.sprinkl.es/ 301 -> sprinkl.es
(11 lines) OUTSIDE PASS https://<workers.dev address> 404   [again, now including the new version's address]
DEPLOY PASS
```

A10 (the remote migration runs unattended): held. MIGRATE PASS came with no prompt.

check-api-inside: the orchestrator wrote it to Mark's List alone at 2026-12-14T02:11:33Z; Mark ran the script in a signed-in Chrome tab and replied in chat "pass. INSIDE PASS 4 checks". So check 1 passed on the hosted site (a request carrying no session was refused), check 2 passed (Access sent this Worker a token it verified: A3), and checks 3 and 4 passed (data version 1, total 39, 39 records). After that pass the orchestrator wrote check-first-copy-mac, check-first-copy-ipad-landscape, check-first-copy-ipad-home-screen, check-first-copy-ipad-portrait, check-first-copy-lan and check-worker-cpu to Mark's List at 2026-12-14T02:21:49Z, word for word from 16-device-checks.md. check-update-needed-lan is not written yet: it waits on Mark's answer to check-first-copy-lan and on the restart as `--serve-lan --ahead`.

The central state, read back by the orchestrator with `node app/scripts/cf.mjs d1 execute DB --remote --json --command ...` at 2026-12-14T02:22:55Z, each exit status 0 (no email selected):

- `SELECT value FROM central_meta WHERE key = 'data_version'` gave the value 1 (central_meta data_version 1).
- `SELECT count(*) AS makers FROM makers` gave 1: Mark's sign-in from check-api-inside.
- `SELECT count(*) AS records FROM records` gave 39: the first of the two logical read-backs; the second is owed (see Open at UAT).

## Open at UAT

The phase is accepted only when the end-of-phase rows are answered. PHASE16 PASS (Automated) and DEPLOY PASS (First deploy) are the automated gate and the deploy, not acceptance.

- A3 (Access sends the assertion to this Worker): answered, 2026-12-14, by check-api-inside's second check, which passed (Mark's reply "pass. INSIDE PASS 4 checks").
- A5 (the Worker's CPU time stays under 10 ms): open. Answered by check-worker-cpu: the highest CPU time the Workers metrics show for sprinkles, never a middle figure, against 10 ms.
- A1 (a request that writes nothing counts no rows written on D1): open. Answered only by check-worker-cpu's D1 step, the Rows written figure the D1 dashboard shows for the database, expected flat after check-api-inside's first sign-in; recorded as unverified if that figure cannot be read.
- The logical read-back, kept apart from A1: no record was added by the later joins. Records read 39 with one maker on 2026-12-14T02:22:55Z, before any device joined. Still owed, to run through `node app/scripts/cf.mjs d1 execute DB --remote --json --command ...` once check-first-copy-ipad-landscape (the second copy) is answered: `SELECT count(*) AS records FROM records` and `SELECT seq FROM makers`, expected 39 and 39 (seq has not been read yet). This shows no record was added, which is the logical promise and not D1's write accounting.
- Rows still open on Mark's List: check-first-copy-mac, check-first-copy-ipad-landscape, check-first-copy-ipad-home-screen, check-first-copy-ipad-portrait, check-first-copy-lan, check-worker-cpu; and check-update-needed-lan once it is written. Provisioning todo rows (todo-access-aud, todo-token-d1) close on the deploy that has now landed.

## Device rows answered

Written by the orchestrator on 2026-12-14T03:15Z from Mark's answers on Mark's List. These are Mark's own device runs; nothing else here is device-verified.

- check-first-copy-mac: pass. Update in the bar, no sign-in page, Ready, 8 recipes in Notebook.
- check-first-copy-ipad-landscape: pass. Update, then Ready, then This device.
- check-first-copy-ipad-home-screen: pass. Opened with Update; opened with no connection.
- check-first-copy-ipad-portrait: pass. The only step without a ring was the tap on Tools in step 9, which is expected (a tap shows no ring).
- check-first-copy-lan: pass.
- check-update-needed-lan: pass, against the LAN test copy served ahead (DEV_DATA_VERSION 2; `/api/state` answered 426 to a version 1 request before the row was written). The LAN server was stopped after the answer.
- check-worker-cpu: highest CPU time 22.82 ms, rows written 114. Assumption A5 (under 10 ms) did not hold; which request it was is not known. Filed as bug-worker-cpu-over-10ms for Mark to triage. A1 is not settled by one total: 114 fits one seeding of 39 records with their index writes, but the figure was not broken down by time.
- The second logical read-back, run by the orchestrator with `node app/scripts/cf.mjs d1 execute DB --remote --json --command ...` at 2026-12-14T03:09:33Z, each exit status 0 (no email selected): records 39, the maker's seq 39, makers 1. No record was added by the device joins.
