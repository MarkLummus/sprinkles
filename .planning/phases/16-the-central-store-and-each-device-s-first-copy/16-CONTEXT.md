# Phase 16: The central store and each device's first copy - Context

**Gathered:** 2026-12-13
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 16 delivers four things:

- **The central store.** Mark's Cloudflare account holds it: one Worker at `sprinkl.es` serves the app and `/api/*`, and D1 holds the records. It is started from the seed. It answers only requests whose sign-in it can verify itself, and it keeps every record under the maker taken from that verified sign-in (STORE-02, STORE-03, SIGN-02, SIGN-03).
- **Each device's first copy.** A device's first sign-in to the central store shows "Getting your copy" and replaces the device's copy with the central one, without merging. It ends by saying the device is ready to use without a connection (SYNC-01, SYNC-02).
- **The data version and the update pattern.** A device behind the central store's data version is told to update before it can write. The update pattern is written down, and this phase's own storage change follows it (STORE-04, STORE-06).
- **D16.** It is settled in the decision register, and "provisional" comes off persistence in the project record (POLICY-03).

Sending a device's changes to the central store, the five sync states, Send now, clashes, Sign in again and Sign out belong to Phases 17 and 18. No build that sends records to the central store deploys before Phase 17's clash rules are in it.

</domain>

<decisions>
## Implementation Decisions

### Who writes the seed
- **D-01:** **The Worker writes a maker's seed the first time it sees that maker.** The seed is built into the Worker as data at build time; it is not parsed from the JS seed modules at request time. On a maker's first verified request, the Worker writes that maker's seed records with their fixed seed ids in one guarded write, and repeating the write changes nothing. No device ever sends seed records, either as changes or as a special first push. A person invited later starts from the seed the same way. Three empty devices joining in any order therefore end with one copy of every seeded record (STORE-02), because none of them writes the seed. Resolves research Disagreement 4. — **Reversibility:** costly — changing who seeds after makers exist means reconciling seed rows already written under each maker in D1.
- **D-02:** **A later build's seed is added, never applied over what is there.** When a later build adds a seed record with a new fixed id, the Worker adds it to every maker's central copy. A seed record already in a maker's copy is never touched again, even if the build's seed changes its text, because by then it is the maker's record. The server keeps, per maker, a note of which seed it last wrote, so it knows what is new. Consequences:
  - A seed id, once shipped, is never reused or given another meaning.
  - The spike's check that every seeded recipe, version and batch has a fixed id (never `freshId()`) is a hard requirement.

  A device sees an added seed record through the central copy: in this phase only at a first sign-in, and from Phase 17 on the next sync. Mark chose this over "written once" (2026-12-13). — **Reversibility:** costly — the seed-tracking note per maker becomes stored state that later seed changes depend on.

### The data version
- **D-03:** **The data version is its own number, separate from the database version and the build.** It rises only when a record's shape changes (STORE-04).
  - The device's IndexedDB `DB_VERSION` keeps rising when a store is added. This phase's own stores, for what a device last had from the central store, take the database from 10 to 11, and the data version stays at its first value.
  - Each build carries the data version it writes, and the central store holds the current one.
  - A device whose data version is behind is refused before it can write to the central store, and it can still read and Export. A record in a newer shape is never written into its copy.
  - The approved round 4 answer holds: a Save while Update is needed lands on the device and waits (sketch 021, `decide-p16-save-while-update-needed`).

  — **Reversibility:** one-way — once devices and the central store carry the number, merging it into `DB_VERSION` later would be a protocol change on every device and on the server.

### Kept drafts at the first copy
- **D-04:** **Drafts that fit the central copy stay; the rest go with the device's copy.**
  - A kept draft stays and reopens as today when two things hold: its version is in the central copy, and the existing fit test still passes (`draftMatchesVersion`, used by `useKeptDraft.js`, `usePenDraft.js`, `useRecordDraft.js` and `RecipePage.jsx`). Seed versions keep their fixed ids, so drafts on seed versions normally survive.
  - A draft whose version is not in the central copy is removed with the rest of the device's records, as decision 4 (replace, never merge) intends.
  - There are no new words and no new screen for it.
  - The replace never runs inside the database upgrade callback (ROADMAP Notes).

### D16
- **D-05:** **D16 names the provider as well as the shape.** The settled entry says:
  - each device keeps a full copy and works with no connection;
  - one central copy is held for each signed-in maker in Mark's Cloudflare account (a Worker in front of a D1 database, behind the Cloudflare login);
  - the first sign-in replaces and never merges;
  - after that, changes travel on events, never on a timer;
  - kept drafts and the reference tables stay on each device;
  - sync never deletes a record;
  - the record shape has its own data version;
  - not chosen: local-only, cloud-only, Google Drive sync.

  Moving off Cloudflare later reopens D16. The policy page's prose keeps "a hosting service" (Phase 14 D-04), so no on-screen words change. The starting draft is under Specific Ideas.
- **D-06:** **Mark approves D16's words as a look row, before anything writes a record.**
  - The planner makes writing the register entry (`product-requirements/03-decision-register.md`, D16, in the register's own format) Phase 16's first task.
  - The orchestrator then puts a look row on Mark's List.
  - No task that writes a record to the central store, and no deploy of the data API, runs until Mark approves it.
  - After approval, the Persistence constraint in `.planning/PROJECT.md` and the Project section of `.claude/CLAUDE.md` drop "provisional". That section is edited by hand, because `generate-claude-md` is destructive in this repository.

### Settled at planning (Mark, 2026-12-13, after the phase research)
- **D-07:** **A half-made new recipe survives the first copy.** A `create` draft belongs to no stored version, so D-04's test ("its version is in the central copy") does not apply to it. It stays and reopens as today when `draftMatchesCreate` passes. Pen and edit drafts whose version is not in the central copy still go, as D-04 says. The rule lives in one pure function with a test for each draft kind.
- **D-08:** **Phase 16 builds the waiting count.** The bar reads "Update needed · N waiting" as approved in round 4 (`decide-p16-save-while-update-needed`). The count is the device's records that differ from what it last had from the central store. Phase 17 reuses it.
- **D-09:** **Phase 16 builds the Tools button and its list (round 4 option C).** Mark approved option C (boards R4_Narrow B3 and R4_ToolsList B5, library decision 45) on Mark's List row `look-p17-tools-list-option-c` and confirmed it at planning. From 724 to 1099 Search, Import and Export fold into one Tools button, so the status item and Update show from 724 up, the iPad in portrait included. From 1100 up the bar is as today plus the status item. The Bar list is a library piece, built and shown on `/components` before the bar uses it, and decision 45 is recorded as approved in sketch 018. Targets: `.planning/sketches/021-sync-in-the-bar/tools-from-724-to-1099.html` (R4_Narrow; its "For comparison, not a target" section is not a target) and `.planning/sketches/018-control-library/round-4-bar-list.html` (R4_ToolsList), with sketch 021 README "Option C: the bar from 724 to 1099", sketch 018 README "Decision 45" and `CONTRACT.md` §9. The change to `shell.css` and `Shell.jsx` is a named exception to COMP-04, as decision 15 was.
- **D-10:** **Ready never promises what the device cannot do.** Where the app cannot be kept for use without a connection (plain http over the LAN, or a browser with no service worker), the Ready panel shows "Your copy is on this device." and Start, and leaves out "Sprinkles now works without a connection." No new words. On `sprinkl.es` the panel is as drawn.

### Settled after the plan review (Mark, 2026-12-13, answering findings in `16-REVIEWS.md`)
- **D-11:** **The policy can be read before the copy.** The Getting your copy panel's "Privacy and network policy" link opens the `/privacy` page on a device that has no copy yet, with a way back to the panel. The panel does not stand in that page's place. The way back is drawn in sketch 021.
- **D-12:** **An existing device with no connection waits, untouched.** When a device that already holds records opens the new build for the first time with no connection, the panel stands with a line saying the device needs a connection once to get its copy, and Try again. Nothing the device holds is changed or removed until a first copy succeeds. There is no mode that opens the old records meanwhile. The line is drawn in sketch 021.
- **D-13:** **A lapsed sign-in is named, with Sign in.** When a device that has not finished its first copy is signed out, the panel says so and offers Sign in, which loads the page fresh from the network so the login appears. It does not show connection advice or a Try again that cannot work. The state and its words are drawn in sketch 021.
- **D-14:** **No Places while the panel stands.** Until the device has its copy, the bar shows the wordmark only, and Update when one is waiting. The Places button is not rendered, so nothing in the bar leads nowhere. This holds for every panel state (Getting your copy, Couldn't finish, No connection, Sign in again, the too-old case) and for the policy page reached from the panel. Places returns with the copy. The boards in sketch 021 are redrawn to match.
- **Proposed words:** the new states' words on board `R4_CopyMore` (`getting-your-copy-additions.html`) are Sid's proposals until Mark answers the Mark's List row `look-p16-copy-additions`. Plans build to the board and name that row as a gate before the words ship.

### Carried forward (settled before this discussion; not reopened)
- **Already decided:** decisions 4 (replace, never merge, no Export prompt), 5 (kept drafts never synced), 6 (reference tables not synced, they ship with the build), 10 (own data version, refused before writing) and 11 (no delete) (ROADMAP decisions table).
- **Design:** round 4 Part A, as approved by Mark on 2026-12-13 and snapshotted in `.planning/sketches/021-sync-in-the-bar/`:
  - the sync state sits first in the tools, left of Update (`decide-p16-sync-state-place`);
  - the page it leads to is called "This device" (`decide-p16-device-page-name`);
  - Getting your copy, Ready, Couldn't finish, and the copy being too new for this device's app (R4_Copy);
  - Update needed beside round 3's Update (R4_Behind).

  The words on the boards are the words that ship. Library decision 44 (a Reading layout page with no date line) is approved and recorded in sketch 018.
- **Second identity:** shown only by scripted requests, against the local Worker and from outside and inside the login. No second email joins the Access allow list, because that waits on decision 14 (deferred).
- **Sign-in check:** the Worker verifies the Access token itself, against Cloudflare's keys, and never trusts a header. The owner comes from the verified token in every query.
- **First network request:** this is the first request from the app's own code. The no-network gate (`app/tests/hosting-repo.test.js`, POLICY-02) is rewritten to allow requests to the app's own address only, within the published policy.
- **The repository seam:** every store access still goes through `app/src/store/repository.js`, and no module but the seam imports `idb`.
- **Export first:** before the first deploy that can replace a device's copy, the orchestrator puts the export-first row on Mark's List.
- **Deploys:** Claude runs them after the work is reported safe and announces each one first. The deploy keeps its outside checks (Phase 14 D-09, D-10, D-21) and gains checks that `/api/*` refuses a request with no verified sign-in.

### Claude's Discretion
- **What Phase 16 builds of the bar status item:** at least what its criteria need, which is the Update needed state (R4_Behind) and the This device page as far as R4_Behind draws it. The five states, Send now and the rest of R4_Page are Phase 17's.
- **Names and starting value:** the data version's name and first value, and its relation to the existing per-record `VERSION_SCHEMA_VERSION` and `BATCH_SCHEMA_VERSION` (nothing branches on those today). Also whether the export file's `STORE_SCHEMA_VERSION` (9, `app/src/store/transfer.js`) is tied to the data version.
- **Worker testing:** how Worker tests run beside Vitest 5 (`@cloudflare/vitest-plugin` against handlers written as plain functions; research Disagreement 3). Settle it with the phase's spike.
- **Table and key names:** for example `maker_id` and `tbl` (research Disagreement 12). Pick one set before the first migration.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and gates
- `.planning/ROADMAP.md`, Phase 16 (Goal, Success Criteria, Design gate, Spikes, Notes): the scope anchor. Also read its "Before planning" sections: Storage upgrades, Deploys and device checks, the design gate, a device's first sign-in, and the decisions table.
- `.planning/REQUIREMENTS.md`: the rows for STORE-02, STORE-03, STORE-04, STORE-06, SIGN-02, SIGN-03, SYNC-01, SYNC-02 and POLICY-03.

### The decision to settle
- `product-requirements/03-decision-register.md` §D16 ("Keep storage architecture open", 2026-09-05): the entry this phase rewrites (D-05, D-06).
- `.planning/PROJECT.md`, the Persistence constraint, and `.claude/CLAUDE.md`, the Project section: both lose "provisional" after approval.

### Design (acceptance targets)
- `.planning/sketches/021-sync-in-the-bar/README.md` and its board snapshots: round 4, with Mark's eight answers in its Decisions. Phase 16 uses R4_Place, R4_States (the Update needed state), R4_Copy and R4_Behind.
- `.planning/sketches/018-control-library/README.md` and `CONTRACT.md` §8: the control library, including decision 44 (`.sc-read--undated`).
- `.planning/sketches/020-offline-shell/README.md`: round 3's Update offer, which Update needed stands beside.

### Research
- `.planning/research/SUMMARY.md`:
  - "Where the Research Disagrees", items 3 (Worker tests), 4 (who seeds: settled by D-01), 6 (first sign-in: settled by decision 4) and 12 (names, D1 accounting);
  - "Phase 4: Central store" under Implications;
  - the Gaps to Address list (D1 accounting, the Vitest plugin).
- `.planning/research/ARCHITECTURE.md`, `.planning/research/PITFALLS.md` (Pitfalls 3, 7, 8, 13, 14 and 15; the test ladder), `.planning/research/STACK.md` and `.planning/research/FEATURES.md`.

### Earlier phases this builds on
- `.planning/phases/14-the-hosted-address-behind-the-login/14-CONTEXT.md`: D-04 (the policy says "a hosting service"), D-06 (the month-long Access session), D-09, D-10, D-11 and D-21 (the deploy command and its checks; Keychain-only token) and D-16 (the policy is written as limits).
- `.planning/phases/15-sprinkles-opens-with-no-connection/15-CONTEXT.md`: D-05 to D-08 (the Update offer and its flush of kept drafts) and D-16 (no Update below 724).
- `.planning/notes/2026-10-01-engineering-notes.md`: device UAT serves the build; one Vite process.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **`app/src/store/db.js`:** `DB_VERSION` 10. `upgradeStores` uses guarded creates, and its reset is bounded to profiles below 10 by the ratchets in `db.test.js`; the new stores are added as guarded creates with no drop. `openStore` and its `blocking()` step-aside writes kept drafts before an older tab yields (`STEP_ASIDE_MS`).
- **`app/src/store/repository.js`:** the only path to IndexedDB. The sync surface is added here and only added to (`onBlocked` and `beforeStepAside` are already registered from `app/src/main.jsx`).
- **`app/src/store/seed.js` and `app/src/data/`:** `seedIfEmpty` and the seed modules are the source the Worker's built-in seed is made from (D-01). Check that every id is fixed.
- **`app/src/store/transfer.js`:**
  - `STORE_SCHEMA_VERSION` 9, and the refusal of older files (`OLDER_EXPORT_MESSAGE`).
  - Export keeps working from the device's own copy (STORE-04).
  - `importAll` already commits the record stores in one transaction, which is the pattern for applying the first copy.
- **`app/worker/index.js` and `app/worker/index.test.js`:** the Worker in front of the static build. `NEVER_APP_FOLDERS` already holds `api`, and its comment marks where the `/api` branch goes. `app/sw/routes.js` keeps the same lists, with a parity test in `sw/routes.test.js`.
- **`app/scripts/deploy.mjs` and `deploy-checks.mjs`:** the deploy and its outside checks (OUTSIDE PASS lines).
- **The Update offer:** `app/src/ui/useNewBuild.js` and `Shell.jsx`. The offer, and the page notice for why Update did not go ahead (`PageNotice.jsx`, `useAnnouncer.js`).
- **`app/src/ui/library/`:** every control on the new surfaces comes from here (COMP-01).

### Established Patterns
- **Store changes:** every store change goes through the repository seam. No module but `db.js` imports `idb`.
- **Network gate:** `app/tests/hosting-repo.test.js` `networkCalls` fails any `fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket` or `EventSource` under `app/src` (POLICY-02). It is rewritten to allow the app's own address only.
- **Domain code:** domain modules stay framework-free under Node tests.
- **The test ladder:** pure modules under Node; two test stores against a fake server; the real Worker against a local D1; then WebKit (PITFALLS 15).
- **Device checks:** the iPad and iPhone checks run on the hosted address after a deploy, because the data API exists only where the Worker runs.

### Integration Points
- **Boot, `app/src/main.jsx`:** this is where the first-copy flow hooks in. The flow does not run inside the upgrade. Until the copy is ready the bar shows only Places and the wordmark (R4_Copy), and Update stays when it is offered.
- **The Worker's fetch handler:** the `/api` branch goes before the app-page fallback.
- **The bar in `Shell.jsx`:** the status item sits first in the tools, left of Update.

</code_context>

<specifics>
## Specific Ideas

The starting draft of D16, for the planner's first task. Mark approves the final words on the look row (D-06):

> **D16 — Settled (replaces "Keep storage architecture open", 2026-09-05).** Each device keeps a full copy of the maker's recipes, versions and batches, and works with no connection. One central copy is held for each signed-in maker in Mark's Cloudflare account: a Worker in front of a D1 database, behind the Cloudflare login. A device's first sign-in replaces its copy with the central one, and never merges. After that, changes travel between the device and the central copy on events, never on a timer. Kept drafts and the reference tables stay on each device. Sync never deletes a record. The record shape has its own data version, and a device that is behind updates before it writes. Not chosen: local-only storage, cloud-only storage, Google Drive sync.

</specifics>

<deferred>
## Deferred Ideas

None. The discussion stayed within the phase.

</deferred>

---

*Phase: 16-the-central-store-and-each-device-s-first-copy*
*Context gathered: 2026-12-13*
