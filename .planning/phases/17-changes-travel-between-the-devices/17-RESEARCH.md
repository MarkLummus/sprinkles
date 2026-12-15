# Phase 17: Changes travel between the devices - Research

**Researched:** 2026-12-15
**Domain:** Offline-first two-way sync between per-device IndexedDB copies and a Cloudflare D1 central store behind a Worker (event-driven, server-ordered, merge by batch part)
**Confidence:** MEDIUM-HIGH (the repo, the local D1 and the Mac's WebKit were read or measured this session; iPad behaviour, the production D1 and Cloudflare's CPU accounting are not measured and are tagged)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
### The parts of a batch (CLASH-02)
- **D-01:** **A batch has two parts: `churn` and `tasting`.** These are the two blocks a batch is stored as (`app/src/domain/batch.js`, `buildChurn` and `buildTasting`). When two devices change different parts of one batch offline, both land. When both change the same part, the save that reaches the store last wins and the other copy is kept (D-04). Finer cuts (as-made, readings, notes; or every field) were offered and not chosen. — **Reversibility:** costly — the part boundaries are part of the merge rule on every device and in the central store; changing them later is a protocol change.
- **D-02:** **A part counts as changed only when its content differs from what the device started from.** Correct rewrites both blocks in one save (`completeRecord`), so the comparison is by content against the revision the change started from, never by "this save wrote the block". A Correct that touched only the churn does not clash with a tasting added on another device. This is CLASH-01's "the same content is not a clash" applied per part.
- **D-03:** **Two batches recorded offline for one version both stay, with no word.** Each Record another made its own batch with its own id, so nothing clashed. Both show in the version's list, even with the same churn date. No To look at entry, no new words.

### The kept copy
- **D-04:** **The kept copy lives in the central store.** The store sees the clash, keeps the losing copy beside the record, and every device learns of it at its next sync. The same holds for CLASH-03's late edit. — **Reversibility:** costly — kept copies become stored rows in D1 under each maker, and the To look at entries on every device depend on them.
- **D-05:** **A kept copy is kept, not shown.** Phase 17 keeps the copy and tells the maker as the boards draw: the notice on the page it concerns, the bar's "N things to look at", and the entry on This device with Open (to the record that won) and Clear. There is no screen that shows a kept copy's content and no action that puts one back. That is the deferred choosing screen (REQUIREMENTS, Future Requirements).
- **D-06:** **Kept copies come down to each device and are in the Export.** A device pulls the kept copies with the rest and keeps them in a store of their own, apart from the recipes, versions and batches. Export writes them in their own section of the file. Import ignores that section, so an import never brings a losing copy back to life. Until a screen shows them, the export file is how a kept copy is read.
- **D-07:** **Clear on a clash entry clears it on every device.** Clear travels like any other change, so the entry goes from every device at its next sync and the bar's count agrees across devices. Clear deletes nothing: the kept copy stays in the central store, on each device and in the Export.
- **D-08:** **A set-aside record is tried again at every sync.** A pulled record that fails this device's checks is set aside, the rest of the page applies, and its entry under To look at belongs to this device only (the record is not on this device, so the entry has no link). The device asks for it again at each sync; when it passes it lands and its entry goes by itself. Clear only puts the notice away; the record is still tried.

### Recipes and versions
- **D-09:** **A recipe or an unlocked version is one part.** When two devices save over the same unlocked version, or the same recipe's name and description, while offline, the save that reaches the store last wins, the other is kept as a copy (D-04) and listed under To look at with the same words as a batch clash. A version is never merged from two devices' halves. — **Reversibility:** costly — same reason as D-01.
- **D-10:** **A Save from a pen that was told of a change goes through and wins.** With a pen open and "Changed on another device. What you typed is kept; the change shows once you save or cancel." showing, Save works as it does today. It reaches the store last, so it wins; the other device's change is kept as a copy and listed under To look at. For a batch, a different part from the other device still lands beside it (D-01). Save is never held, and there are no new words.
- **D-11:** **A batch locks the version it was made from, whatever the order of arrival.** If one device saves over version 2 while another records a batch made from version 2 as it was, version 2 ends as what the batch was churned from, and the edit is kept as a copy with the "Edit arrived late" entry. This holds whether the edit or the batch reaches the store first. The batch's send therefore carries which revision of the version it was made from, and the central store enforces the rule as well as the device (ROADMAP Notes, research Pitfall 11).
- **D-12:** **Two children made offline from one parent both land as siblings, with no word.** Each Next version made its own version with its own id. Both show in History under the parent, even with the same version name, until the maker renames one (a new child has no batch, so it can be saved over). Neither is set aside for the name, and there is no To look at entry. The pen's own name check on the device (`versionLineUnique`) stays as it is.

### Failed sends and the CPU limit
- **D-13:** **A failed send gets a few quick tries, then waits for the next event.** One attempt tries again two or three times over a few seconds, which covers a cold Worker and a blip. If it still fails the bar reads "Couldn't send · N waiting" and the next try is the next sync event or Send now. No timer runs between events, so decision 7 holds. A request Cloudflare stops for CPU (Error 1102) is a failed send like any other and loses nothing.
- **D-14:** **Phase 17 plans for the free plan; the paid plan is Phase 18's decision.** Plans budget CPU per request, keep the work on a cold request small, and say what a device shows when a request is stopped (STATE, "Phase 16 → Phase 17"). The phase does not move to Workers Paid on its own, and the free limit is not a condition for closing the phase. Phase 18 measures a full day (STORE-05) and Mark decides on the plan with those numbers.

### Import (SYNC-07)
- **D-15:** **An import is the same as saving each imported record on this device.** Each imported record is sent on as a change from what this device last had from the central store. It clashes only if another device changed that record in the meantime, and then D-04 and D-09 apply. An import never deletes anything, on the device or in the central store. Pulls never go through the all-or-nothing import path (ROADMAP Notes).

### Words under 724
- **D-16:** **The two under-724 sentences are approved as drawn** (Mark, 2026-12-15; closes sketch 021 decision 12):
  - This device, with the new build waiting: "This device has an older Sprinkles. Changes are saved here and send after you update. You can still read." Button: Update.
  - The Too old panel, before the new build has arrived: "This device has an older Sprinkles. Update shows here when it is ready, then your copy comes."

### Carried forward (settled before this discussion; not reopened)
- **Roadmap decisions:** 1 (the clash rule), 5 (kept drafts are never synced), 6 (reference tables are not synced), 7 (events only, no timed polling), 10 (the data version; a device behind is refused before it writes) and 11 (no delete; sync never removes a record).
- **Design:** round 4 as approved in `.planning/sketches/021-sync-in-the-bar/`. The words on the boards are the words that ship:
  - the status item first in the tools, left of Update; its phrases, and their order when more than one is true (Sign in again, Update needed, Couldn't send, N things to look at, Offline, Sending, N changes waiting, Up to date);
  - This device: the State block per state, Send now always there and never disabled, the Result lines, Sign in again, the four kinds of entry under To look at with Open and Clear;
  - the three notices; a record set aside gets no notice;
  - under 724 the status item stands in the header at its right end, first phrase only, and This device offers its own Update (decisions 11 to 13).
- **Built in Phase 16 and reused:** the waiting count (16-CONTEXT D-08), the Tools button from 724 to 1099 (D-09), the data version refusal and "Update needed · N waiting" (D-03), the This device page as far as R4_Behind and the not-behind State block.
- **Deploys:** no build that sends records to the central store deploys until CLASH-01 to CLASH-03 and SYNC-06 are in it. Claude runs deploys after a wave is reported safe; each wave-complete says whether `main` is safe to deploy.
- **Seams:** store access only through `app/src/store/repository.js`, with additive methods; the network only through `app/src/central/client.js`; the merge is a pure module under `app/src/domain/`, tested under Node; a change to a stored shape follows `.planning/notes/2026-12-13-update-pattern.md`.
- **Components:** the status item, the notices, Send now and Sign in again are library pieces (COMP-01); announcements go through the existing announcer; every new control is Tab-walked on the iPad.

### Claude's Discretion
- How many quick tries a send gets and their spacing (D-13), within "two or three over a few seconds".
- The shape and names of the kept-copy rows in D1 and of the device's kept-copy store, and how Clear is recorded so it travels (D-04, D-06, D-07).
- Whether the kept-copy section raises the export file's `STORE_SCHEMA_VERSION` and how an older file without the section imports. The device store is new, so `DB_VERSION` rises; whether the data version rises follows the update pattern.
- How the pull holds a change back from an open pen or a kept draft, and when the held change shows after save or cancel (SYNC-06).
- The cross-tab lock and its fallback if Safari lacks it, the cost of finding what changed, and the unreliable-transport test ladder: settle with the phase's spikes (ROADMAP, Spikes).
- How Sign in again leaves for the login and returns to the same place, on Phase 15's finding about a run-out session.

### Deferred Ideas (OUT OF SCOPE)
- A screen that shows a kept copy's content, and an action that puts it back in place of the winner. Already listed under Future Requirements ("a screen for choosing between two clashing copies"); D-05 and D-06 keep the copy reachable until then.
- Telling the maker when two batches, or two versions with one name, arrive for the same parent (a fifth kind of To look at entry). Offered and not chosen (D-03, D-12).
- The Workers Paid plan: Phase 18, with STORE-05's measured day (D-14).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| STORE-01 | Recipes, versions, batches (with as-made record and tasting) saved on one device are held centrally | Send route + central apply (Patterns 1, 2); bodies are opaque JSON, the batch's two parts live inside the body |
| SYNC-03 | Every save works offline and is sent later; a failed or repeated send loses nothing and duplicates nothing | Waiting set is derived from content (no outbox), content-addressed op key + central op log, CAS on rev (Pattern 2, Pitfalls 1-3, test ladder) |
| SYNC-04 | Change shows on another device at its next sync: open, back online, return, after a save, Send now | Event wiring last (Pattern 10), single-flight sync run with lock (Pattern 4, Spike 2), pull cursor on the existing seq index |
| SYNC-05 | Sync state always in words, announced, never on the Sheet | Eight-phrase state derived from last run + counts (Pattern 7); existing Shell announcer lines; BarStatusItem already built |
| SYNC-06 | A pull never destroys an open pen or a kept draft; maker told the page was updated | Held-incoming rule on the syncMeta row, record-level guard, page refresh key (Pattern 5, 6; Pitfall 4 is verified in code) |
| SYNC-07 | Export works from own copy; import is sent on as changes; import never deletes | Import already makes records "waiting" by content; kept section exported, ignored on import (Pattern 9) |
| SYNC-08 | One bad record does not stop sync | Per-record outcomes on send, per-record set-aside on pull, never importAll semantics (Patterns 1, 5) |
| CLASH-01 | Central store decides order; same content is not a clash | rev + seq assigned in the D1 transaction; equality by sameRecord, never a clock (Pattern 2, 3) |
| CLASH-02 | Different parts of a batch both land; same part last wins, other copy kept, maker told | Pure 3-way merge over the parts churn and tasting with the device's base sent along (Pattern 3, Code Example 3) |
| CLASH-03 | A version with a batch or child stays unchanged; a late edit is kept as a copy | Enforced in the pure apply decision on the Worker and on the device; batch carries the version it was made from (Pattern 2, Pitfall 5) |
| SIGN-04 | "Sign in again" reads differently from offline; return to where they were; no waiting change lost | opaqueredirect already maps to signedOut; reuse the ?signin leave-and-return of FirstCopyProvider; waiting set lives in IndexedDB so nothing is in memory (Pattern 8) |
</phase_requirements>

## Summary

The groundwork from Phase 16 is larger than the roadmap text suggests, and it decides most of the shape. The device already keeps, per record, what it last had from the central store (a `syncMeta` row holding rev, seq and the full base body), already derives "waiting" by content comparison (no outbox, so there is no pending queue to lose or duplicate), the central `records` table already has a per-record rev and a per-maker seq with a unique index on (maker_id, seq), and the client already names every failure kind including the run-out session as an opaque redirect. Phase 17 therefore adds: a POST route that applies changes with a compare-and-swap on rev, a pure merge/decision module shared by the Worker, the device and the test fake, a pull that reads "since cursor" from the existing seq index, a device-side sync run (pull, then push, then adopt what the store answered), the guards that keep a pull out of pens and kept drafts, the kept-copy storage on both sides, and the UI states that Phase 16 deliberately left for this phase.

Three findings change how plans should be cut. First, **nothing under src reacts to a store change except the device-state provider**: every page reads once on mount (verified by grep and by reading useRecipeData; the readers are listed in Pattern 6), so SYNC-06's "the page was updated from another device" needs a new refresh path, and that path must not replace data under an open pen. Second, **a pulled record can silently destroy a kept draft**: on restore, a draft that "no longer fits" the stored version is deleted quietly (useKeptDraft.js:322), so the pull guard must hold back any record a kept draft or open pen is keyed to, not only avoid touching the drafts store. Third, **a duplicate or late-delivered send can fake a clash** unless the central store remembers which sends it has already applied; the pull-before-push order removes the lost-reply case but not a send that is delivered twice, so the plan needs a small op log in D1 (and, because the Worker scan forbids DELETE, an op log that is never pruned; its size is negligible).

The three roadmap spikes are largely answerable now: the device-side cost of finding what changed is linear and small (measured: about 31 ms at 1,000 records and 94 ms at 3,000 in Playwright WebKit on the Mac; the iPad still has to be measured), Web Locks exist in Safari from 15.4 but only in secure contexts, so the LAN http preview and jsdom need a fallback, and the unreliable-transport ladder can be built entirely from the existing fake central store plus a chaos wrapper, if the decision logic is a pure function that the fake and the Worker both call.

**Primary recommendation:** Build the pure decision/merge module first (batch parts, version lock, same-content), call it from the Worker and from an extended fake central store, wire the sync events last so no intermediate build sends records, keep the Worker on one D1 read batch plus one D1 write batch per request, and pull in pages of about 25.

## Project Constraints (from CLAUDE.md)

- Domain math and rules live in framework-free modules under `app/src/domain/` (no framework, DOM or store import); the domain suite runs under Vitest's node environment. The merge is one of these. [CITED: .claude/CLAUDE.md Conventions]
- Every store access goes through `app/src/store/repository.js`; no other module under app/src imports idb; additive repository methods only (ROADMAP Notes). [CITED: .claude/CLAUDE.md]
- The app reaches the central store only through `app/src/central/client.js`, same-origin /api/ only; Worker tests are *.workers.test.js in workerd; a change to a record's shape follows .planning/notes/2026-12-13-update-pattern.md. [CITED: .claude/CLAUDE.md]
- Every visual value reads a token from tokens.css; no literals. Notes and prose render as text; no dangerouslySetInnerHTML. [CITED: .claude/CLAUDE.md]
- A page new in v2.1 takes every control and heading from app/src/ui/library/ (COMP-01, COMP-04); tabindex-scan.test.js enforces it; every new control is Tab-walked on the iPad (iPadOS 27 drops Tab from native input and select). [CITED: .claude/CLAUDE.md, memory]
- Device UAT is served from build + preview, never the dev server; the preview has no central store (SPRINKLES_CENTRAL is on only for the deploy and the phase's walks), so sync checks run on the hosted address after a deploy or through the dev entry with a switch-on build. [CITED: .claude/CLAUDE.md]
- Agent prose, commit messages and browser-test input values are English. One Vite process per workspace.
- Every edit under app/ goes through a GSD command; Impeccable decides design, GSD builds it (the round 4 boards in sketch 021 are the acceptance targets; conformance is the board beside the built app in a browser, never prose).
- Mark's List rows for decisions and device checks: the gsd-executor has no ArtifactData tool, so a plan step that writes a row stops at a checkpoint and the orchestrator writes it. Deploys are run by Claude after a wave reports main safe; each wave-complete must say whether main is safe to deploy. [CITED: project memory]
- State machine audit (project skill) runs after execute and is the right place to look at the sync run, the pen guard and the held-incoming rule.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Deciding the order of writes (rev, seq) | API / Backend (Worker + D1 transaction) | — | CLASH-01: the central store assigns order; seq and rev are allocated inside one D1 batch, never from a device clock |
| Merge by batch part, same-content check, version lock (CLASH-02/03) | A pure module in app/src/domain/ | Worker and device both call it | One definition of the rule; the Worker enforces it, the device applies it to pulled data, the fake central store reuses it so the test ladder tests the real rule |
| Idempotent apply of a repeated send | API / Backend (op log table) | Device sends a content-addressed key | The device keeps no outbox (waiting is derived from content), so only the store can say "I already applied this" |
| What is waiting | Browser / Client (IndexedDB compare against syncMeta base) | — | Already built (waitingCount); cost measured below |
| Pull apply, held-incoming, set-aside | Browser / Client (repository, additive methods) | — | The pull must see pens and drafts, which exist only on the device (SYNC-06) |
| Single-flight sync across tabs | Browser / Client (Web Locks, IndexedDB lease fallback) | Server idempotency makes a double run harmless | Efficiency lock, not a correctness lock |
| Sync state in words, announcements, notices | Browser / Client (Shell, library pieces) | — | Existing BarStatusItem, StateBlock, EntryRow, ResultLine, PageNotice and the Shell's polite region |
| Kept copies (the losing copy) | API / Backend (kept_copies table, own seq) | Browser store 'kept', Export section | D-04 to D-06: the store sees the clash and keeps the copy; devices pull it |
| Sign-in run-out detection | Browser / Client (client.js opaqueredirect -> signedOut) | Access at the edge | Already built; Sign in again reuses the ?signin leave-and-return |
| Authentication, tenancy | API / Backend (verifyAccess, maker_id bound in every statement) | Access | Unchanged; every new statement names maker_id (central-scan.test.js enforces it) |

## Standard Stack

### Core (all already in the repo; Phase 17 installs nothing)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| idb | 8.0.3 | IndexedDB access, only inside store/db.js and repository.js | The seam the project already uses [VERIFIED: app/package.json] |
| react / react-dom | 19.2.8 | UI | Ratified in Phase 1 [VERIFIED: app/package.json] |
| react-router | 8.3.1 | The status item is a router Link | [VERIFIED: app/package.json] |
| jose | 6.2.18 | Access JWT verification in the Worker (unchanged) | [VERIFIED: app/package.json] |
| wrangler | 4.169.0 | Worker, D1 migrations, deploy | [VERIFIED: app/package.json] |
| vitest | 5.0.0 | Two projects: app (node) and worker (workerd, *.workers.test.js) | [VERIFIED: app/vitest.config.js, ran this session] |
| @cloudflare/vitest-plugin | 1.10.0 | Worker tests in workerd with a local D1 | [VERIFIED: app/package.json; a throwaway workerd test ran this session] |
| fake-indexeddb | 6.2.5 | Two device stores in one process (new IDBFactory per repository) | [VERIFIED: FirstCopyPanel.test.jsx:66,88 builds a repository over a fresh IDBFactory] |
| playwright-core | 1.63.0 | WebKit and Chromium walks (WebKit 2359 installed) | [VERIFIED: app/package.json, ~/Library/Caches/ms-playwright] |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| D1 batch with compare-and-swap | A Durable Object per maker to serialise | Adds a second storage model; D1 is single-threaded per database and the maker count is one now. Not worth it [CITED: developers.cloudflare.com/d1/platform/limits, "Each individual D1 database is inherently single-threaded"] |
| A client outbox of pending ops | Waiting derived by content (what exists) | The outbox is a second source of truth that can disagree with the records; the existing derive-by-content design cannot lose a change. Keep it |
| Background Sync / a timer | Events only | Decision 7 locks events only; Safari has no Background Sync anyway [CITED: .planning/research/PITFALLS.md Pitfall 9, secondary sources, MEDIUM] |

**Installation:** none.

## Package Legitimacy Audit

No external packages are installed or upgraded in this phase, so there is nothing to run through the legitimacy gate. If a plan finds it needs one (it should not: Web Locks, BroadcastChannel and crypto.subtle are platform APIs), it must run the gate and add a checkpoint:human-verify before installing.

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

## Architecture Patterns

### System Architecture Diagram

~~~
 EVENTS (decision 7, no timer): app open | window online | return to app (visibilitychange/pageshow)
         | debounced after a store change (a Save) | Send now
                         |
                         v
        +-------------- sync run (src/central/sync.js, one at a time per device) -------------+
        | lock: navigator.locks 'ifAvailable'  -- else IndexedDB lease  -- else skip + flag    |
        |                                                                                     |
        | 0. behind? (data version refused earlier) -> stop, bar says Update needed           |
        | 1. PULL   GET /api/changes?after=cursor&limit=25  (repeat while next)               |
        |      each page -> repository.applyPulled(page)  [ONE IndexedDB transaction]         |
        |         per item: guard? (pen/draft) -> hold on syncMeta.incoming                   |
        |                   local waiting?     -> hold on syncMeta.incoming                   |
        |                   fails checks?      -> set aside (note), page continues            |
        |                   else apply body, base, rev, seq; advance cursor                   |
        | 2. PUSH   waiting = records whose body != syncMeta.base  (existing countWaiting)    |
        |      POST /api/changes {changes:[{tbl,id,baseRev,base,body,opKey,madeFrom?}]}       |
        |      retry 2-3 times over seconds on a failed send, then wait for the next event    |
        |      answer -> repository.applySent(results) [ONE transaction]:                     |
        |         applied/same/merged -> base := what the store holds (never the local body)  |
        |         clash/late          -> adopt the winner, note kept copy                      |
        |         refused             -> device-only note, record stays waiting               |
        | 3. resolve held incoming (guard dropped, local == base) ; refresh pages; announce   |
        +------------------------------------------------------------------------------------+
                         |  fetch (same-origin /api only, client.js)
                         v
   Worker: verifyAccess -> data version -> method+route -> central version (503) -> maker -> route
       GET  /api/changes : records + kept rows with seq > after, ordered by seq, LIMIT n+1
       POST /api/changes : read current rows (1 D1 call) -> pure decide() per change in JS ->
                           ONE db.batch (op log, record upserts with CAS on rev, kept rows,
                           makers.seq) -> per-change results
                         |
                         v
   D1: records(maker_id,tbl,id,rev,seq,body) | applied_ops | kept_copies | makers.seq | central_meta
~~~

### Recommended Project Structure (new or changed; names are Claude's discretion)

~~~
app/src/domain/
  canonical.js        # canonical/sameRecord/fingerprint moved out of firstVersion.js (re-exported there); tiny, so the Worker bundle stays small
  merge.js            # PURE: decideChange({ current, change, links }) and mergeBatch({ base, current, incoming })
  mergeApply.js       # PURE: decidePulled({ local, base, incoming, guard }) for the device
app/src/central/
  client.js           # additive: getChanges, postChanges (POST; one transport call stays in send)
  sync.js             # the run: lock, pull, push, retry, outcome for the bar
  syncState.js        # PURE: the eight phrases and their order from (run outcome, counts, behind)
app/src/store/
  repository.js       # additive: applyPulled, applySent, heldIncoming, keptCopies, setNote/clearNote
  db.js               # DB_VERSION 11 -> 12: guarded creates for 'kept' and 'syncNotes' (kind 2 of the update pattern)
app/worker/
  changes.js          # the GET and POST handlers; api.js ROUTES gains a method per route
  migrations/0002_sync.sql  # applied_ops, kept_copies, records.ref (generated) + index
app/tests/
  fake-central.js     # extended: POST, op log, kept rows, calling the same domain/merge.js
  chaos.js            # transport wrapper for the unreliable-transport ladder
~~~

### Pattern 1: The wire contract (recommended; discretion area)

**What:** Additive routes, so the first-copy contract and its DIST marker stay untouched. [VERIFIED: hosting-repo.test.js:266 holds '/api/copy' to client.js alone]

- **GET /api/changes?after=<seq>&limit=<n>** answers items ordered by seq, records and kept rows in one cursor space: records as today ({tbl,id,rev,seq,body}), kept rows as {kind:'kept', keptId, tbl, id, seq, body, why, clearedAt}. Cursor and next as /api/copy has them. The existing index serves it: [VERIFIED: 0001_central.sql:23] "CREATE UNIQUE INDEX records_by_seq ON records (maker_id, seq);". Rows read equal rows returned, so a sync with nothing new reads about one row.
- **POST /api/changes** body {changes:[...], clears:[keptId...]}. Each change: tbl, id, baseRev (0 for a create), base (the base body, or null for a create), body, opKey, and for a batch madeFrom {versionId, rev, body}. The answer is one result per change keyed by opKey: outcome one of applied, same, merged, clash, late, refused, plus rev, seq and, for merged, the body the store now holds, plus keptId and reason where they apply.
- Both go behind the same pipeline order (sign-in, data version header, method, central version, route). The pipeline today refuses everything but GET: [VERIFIED: api.js:101] "if (request.method !== 'GET') return json(405, { error: 'method' }, { Allow: 'GET' });". ROUTES must carry a method per route; the contract case wrongMethod (POST /api/state expects 405 with Allow GET) stays true.
- CSRF: the request is same-origin with a custom header (X-Sprinkles-Data-Version) and a JSON content type and the Worker sends no CORS header, so a cross-site page cannot make a preflight pass. Require the content type; keep the header check first. [ASSUMED: standard browser behaviour, not tested here]
- Body limits: refuse a body over a fixed size (about 256 KB) before parsing, and a record body over D1's row cap (2,000,000 bytes). [CITED: developers.cloudflare.com/d1/platform/limits]

**Why base is sent:** the 3-way merge needs the revision the change started from. The device already stores that body (syncMeta.base), so the store needs no history table, and the pure merge can be tested with three plain objects.

### Pattern 2: Central apply (what the Worker does for one POST)

1. After the pipeline, read in **one** D1 call (one batch of selects): the current rows for the posted keys; for each posted version edit, whether any batch or child references it; for each posted batch, its version row; the maker's Sheet codes if a new version is posted; the op log entries for the posted opKeys.
2. In JS, call the pure decideChange per change, **in a fixed order**: recipes, then edits to existing versions, then new versions (parents first), then batches. An edit that must apply before a child or a batch made from it must not be judged against that child or batch (Pitfall 5).
3. Write **one** db.batch (one SQLite transaction, one query against the 50-per-invocation cap [CITED: developers.cloudflare.com/d1/platform/limits, "a db.batch() call counts as a single query"]). Each record write is a single guarded upsert; this form was run against the local workerd D1 this session [VERIFIED: throwaway workerd test, removed]:
   ~~~
   INSERT INTO records (maker_id,tbl,id,rev,seq,body,updated_at)
   VALUES (?1,?2,?3,1,(SELECT COALESCE(MAX(seq),0)+1 FROM records WHERE maker_id=?1),?4,?5)
   ON CONFLICT (maker_id,tbl,id) DO UPDATE SET rev = records.rev + 1, seq = excluded.seq, body = excluded.body, updated_at = excluded.updated_at
   WHERE records.rev = ?6   -- compare and swap on the rev the decision was made against
   RETURNING rev, seq
   ~~~
   A stale compare returns no row and changes nothing [VERIFIED: same test, casStale was empty, changes 0]. On an empty RETURNING the Worker re-reads that row and decides again (bounded retry, two), so a concurrent write never loses an update. D1 runs one query at a time per database, so the seq taken from MAX inside the transaction is in commit order. [CITED: developers.cloudflare.com/d1/platform/limits]
4. **Op log (SYNC-03):** insert each applied change's opKey with its result. A repeated send finds its opKey and returns the stored result without touching records. The device's key is content-addressed (tbl, id, baseRev and a canonical hash of body), so it needs no stored state and a retry after an app restart produces the same key. [ASSUMED design; see Assumptions A9]. The Worker scan forbids removal: [VERIFIED: central-scan.test.js:45-51] "const REMOVALS = [ ... [/\bDELETE\b/i, 'DELETE'], [/\bDROP\b/i, 'DROP'], ..." covers every non-test Worker file and every .sql, so the log is never pruned. A row is about 200 bytes; at the free plan's 5 GB it is not a limit.
5. **Kept copies (D-04):** insert into kept_copies with a seq taken from the same MAX expression over both tables (or from makers.seq), so one cursor carries both. Clear is an UPDATE that sets cleared_at and takes a new seq (an UPDATE, not a DELETE, so the scan still passes), and it reaches every device through the pull (D-07).
6. **Sheet code (Pitfall 12):** check new versions with the existing pure sheetCodeProblems over the maker's stored codes before the batch; a clashing record gets outcome refused with a reason and is left out of the batch, so one bad record does not roll the rest back (SYNC-08). A unique index on a generated code column would also work but fails the whole batch, so it is a backstop, not the check.
7. A lookup for "has a batch or a child" is a point read on an index. SQLite accepts a virtual generated column and an index over it in the local D1 [VERIFIED: ALTER TABLE ... GENERATED ALWAYS AS (...) VIRTUAL then CREATE INDEX succeeded in workerd this session]: ref = batches.versionId or versions.parentVersionId. That avoids a backfill and any change to ensureSeeded's inserts. Whether the production D1 accepts it is not verified (A10); the fallback is a plain column written at upsert time plus a backfill UPDATE (which must name maker_id to satisfy ownerProblems). On a table this small the planner chose the primary key (EXPLAIN QUERY PLAN SEARCH ... USING PRIMARY KEY (maker_id=? AND tbl=?)), so a plan may need INDEXED BY or ANALYZE; at hundreds of rows either is fine.

**Decision table the pure function implements** (equality is sameRecord [VERIFIED: firstVersion.js:79], never fingerprint, which is 64-bit and "not a security hash"):

| Case at the store | Outcome |
|-------------------|---------|
| No current row, baseRev 0 | applied (create) |
| baseRev equals current rev | applied (a plain save; a body equal to current is same) |
| baseRev behind, incoming equals current | same: not a clash (CLASH-01); device adopts rev |
| baseRev behind, tbl batches | mergeBatch by part (Pattern 3): parts only the device changed land, parts only the store changed stay, a part both changed with different content is a clash: incoming wins, the store's previous body is kept |
| baseRev behind, tbl recipes or versions | one part (D-09): incoming wins, the store's previous body is kept as a copy |
| incoming is an edit to a version that has a batch or a child at the store, and the edit differs from current | late (CLASH-03): version stays as it is, the edit is kept; the device adopts the store's version |
| a batch arrives whose madeFrom body differs from the store's current version, and the version has no batch yet | D-11: the version is set back to the madeFrom body (new rev), the store's previous version body is kept as "Edit arrived late", the batch is accepted |
| a batch arrives and the version already has an earlier batch made from different content | open question 1; recommended: accept the batch (its snapshot is the truth of what was made), leave the version as the first batch fixed it, keep nothing new |
| record fails the checks (shape, id mismatch, Sheet code, oversize) | refused with a reason; the rest of the send applies |

### Pattern 3: The pure merge module

Batch parts are exactly two blocks: [VERIFIED: batch.js:100,145] "function buildChurn(churnFields) {" and "function buildTasting(tastingFields) {"; and Correct rewrites both: [VERIFIED: batch.js:223] "changed: now,". Rules that fall out:

- A part counts as changed only when sameRecord(device[part], base[part]) is false (D-02). A Correct that touched only the churn leaves the tasting equal to base, so a tasting added elsewhere is not overwritten.
- The other top-level fields are not parts. id, versionId, recordedAt, snapshot and schemaVersion are immutable after creation (createBatch never retakes the snapshot); a change arriving with a different value for one of them is a refused record. changed is stamped with the saving device's clock on every Correct, so it must be resolved, not compared: recommended rule, take the incoming changed when any part is taken from the incoming body, otherwise keep current's. It is display data, not order. [ASSUMED rule; A12]
- Build objects with Object.fromEntries or Object.create(null) when walking row-id keyed maps: asMade and stepChanges are keyed by row ids and step keys, and a row id of __proto__ is legal data (STATE.md carries T-03-10 for exactly this). [VERIFIED: batch.js:100-130 comment "WR-01"]
- Put the same function behind the device (to adopt a pulled batch while a local edit waits) and the Worker; the device's version of the decision is decidePulled, a table below.

### Pattern 4: The sync run (device)

- One run at a time per device. First choice, Web Locks with ifAvailable so a second tab skips instead of queueing; fallback, a lease row (key, owner, expires) in syncState written in one readwrite transaction; if neither can be had, run anyway, because the store is idempotent and the local applies are transactions (the lock is for efficiency). A run that is skipped records "another run in progress" and re-runs once when the holder finishes (BroadcastChannel, or the next event).
- **Pull first, then push.** The pull removes the lost-reply false clash (a device that sent and lost the reply sees its own change come back equal to its local body and rebases) and makes the first request of a run a cheap GET.
- **Never advance the pull cursor from a push answer.** A push result's seq is later than records other devices wrote since the cursor; skipping to it would lose them. The pushed records come back through the next pull and are no-ops there.
- **Adopt the store's answer, not the local body.** A send takes time; the maker may save again meanwhile. After a send, per record, in one transaction: base := the body the store now holds, rev and seq := the store's; if the local body still equals the sent body it now equals the base (no longer waiting); if it changed meanwhile it stays waiting against the new base.
- Retry (D-13): treat failed, updating and a timeout as retryable; signedOut, tooOld and an explicit refusal as not. Recommended: three tries at 0, about 1 s and about 3 s, with a 10 s request timeout for sync requests (client.js already takes timeoutMs per client; first copy keeps 20 s). [ASSUMED numbers; A8]. Offline (a thrown TypeError) needs at most one quick retry; waiting for the next event is right.
- "Sending" shows only once it lasts about half a second (README): a timer for display, not polling. A debounce of about one second after a store change coalesces a Save that writes a version and then a batch.
- Persist `lastSentAt` and `lastCheckedAt` on the 'device' syncState row (an added field, so no DB_VERSION change) for "Last sent 14:02." and "Checked 14:02."; the row today is [VERIFIED: firstCopy.js:278] "state: { key: 'device', dataVersion: DATA_VERSION, cursor, copiedAt: now() },".

### Pattern 5: Applying a pull (SYNC-06, SYNC-08, D-08)

The device never merges; the store is the only merger. For each pulled item, decidePulled looks at (local body, syncMeta base, incoming, guard):

| Local state | Guard (pen open or kept draft on the record's version) | Action |
|-------------|--------|--------|
| no local record | — | apply (new record from another device) |
| local equals base | none | apply: body, base, rev, seq |
| local equals base | guarded | **hold**: store the incoming on the syncMeta row (field incoming: {rev, seq, body}); apply it when the guard drops |
| local differs from base (a waiting change) | any | **hold** on incoming; the push will reconcile at the store and the answer returns the merged body; if the maker reverts the local change, the held incoming applies |
| incoming equals local | — | adopt rev and seq as base, no write to the record |
| incoming fails this device's checks | — | **set aside**: a device-only note (no link), the page still applies, tried again at every sync (D-08); the cursor advances |
| a batch or child arrives for a version with a waiting local edit | — | CLASH-03 on the device: treat the local edit as late (keep it, restore the store's version) rather than showing a locked version with a changed body |

Why the guard is record-level and includes kept drafts: [VERIFIED: useKeptDraft.js:322-377] on restore "A record that no longer fits (an import replaced the version, the batch it corrects is gone) is deleted quietly and the page opens in reading". A pull that rewrites the version a kept draft is keyed to can therefore delete the draft on the next open, without ever touching the drafts store. A draft is keyed by version id (the drafts store keyPath is versionId, [VERIFIED: db.js, createObjectStore('drafts', { keyPath: 'versionId' })]) and covers the version and its batches, so the guard for a pulled recipe/version/batch is "a draft exists with versionId equal to the version this record belongs to".

An open pen with no ink yet has no draft (the writer writes only when dirty, after a 250 ms debounce: [VERIFIED: useKeptDraft.js, "debounce" comments and draftStoredRef]), so the guard also needs an in-memory registry of mounted pens, the same shape as flushAllKeptDrafts (module-level, registered by each pen hook). repository.applyPulled takes the guard as an argument (a set of version ids) so the store module stays free of UI imports, as stepAsideHook does today.

**D-10 follows without special code:** a Save from a pen that was told of a change writes the local body; the held incoming stays on the row; the send carries the old baseRev, the store sees a clash, incoming (the Save) wins and the other body is kept; the answer clears the held incoming.

### Pattern 6: Telling the maker (SYNC-06, CLASH-02, SYNC-08)

- Nothing under app/src re-reads on a store change except the device-state provider: [VERIFIED: grep this session] the only user of subscribeStoreChange is DeviceState.jsx; useRecipeData reads once per versionId and NotebookPlace, RecipeList, IngredientsPlace, PrintSheet, EditRoute, CreationRoute, Shell and DeskOnly read on mount. Plans need one refresh mechanism, not ten edits: a pull revision in a context the Shell provides, used as a React key on the routed page (remount) when no pen is open and no draft is kept for it, deferred otherwise (the "once you save or cancel" notice). The page the maker is on is known from the router; "updated" means a pulled record whose recipe is the page's recipe.
- The notices are three existing-component sentences (README "The words"): "Updated from another device.", "Changed on another device. What you typed is kept; the change shows once you save or cancel.", "Changed on two devices. The last change was kept; the other is saved as a copy." They go through usePageNotice/registerPageNotice (the five second polite notice); a set-aside record gets no notice.
- To look at has four kinds (README, this-device-page.html). Two come from synced rows (kept: clash, late) and two are device-only notes (refused send, set-aside pull). Store the device-only ones in a small new store ('syncNotes'); the kept ones in 'kept'. Both go in DB_VERSION 12 as guarded creates, no drop, no clear (update pattern, kind 2). [VERIFIED: update-pattern note section 2]
- Words are the boards': This device lead lines, detail lines and Result lines are in this-device-page.html; the bar phrase order is "Sign in again, Update needed, Couldn't send, N things to look at, Offline, Sending, N changes waiting, Up to date". [CITED: 021 README, decision row decide-p17-bar-attention-or-offline]
- Shell today shows the status item only while behind and from 724 up: [VERIFIED: Shell.jsx:324] "const showStatus = behind && !below724;". Phase 17 makes it stand whenever the device has joined, and under 724 in the header at its right end (decision 11, 68 tall header). The bar is a named COMP-04 exception already (README).

### Pattern 7: The state derived for the bar and the page (pure)

One pure function from (behind, signedOut, lastRunOutcome, offline, sending, waitingCount, lookAtCount) to a phrase list (first phrase, optional second = the waiting count) and the BarStatusItem state (up-to-date, waiting, sending, offline, attention) in the board's order. Needs-attention is Sign in again, Update needed, Couldn't send and N things to look at. Test it as a table under Node; the Shell and This device page only render it.

### Pattern 8: Sign in again (SIGN-04)

- Detection exists: [VERIFIED: client.js, read()] "if (response.type === 'opaqueredirect') return { ok: false, kind: 'signedOut' };". Phase 15's spike found the same answer on the iPad for GET after a run-out (15-SPIKE.md, "What a script request receives after the session has run out") and that a navigation may show no sign-in page at all, so "Sign in again must not depend on a navigation showing one". POST has not been observed (A5).
- Reuse FirstCopyProvider's flow: ask /api/state first (offline stays on the page; still signed out navigates to the current address with the signin parameter; otherwise run again), and the service worker leaves a ?signin navigation to the network [VERIFIED: sw/routes.js isSignInReturn]. Before leaving, flush kept drafts (flushAllKeptDrafts, registered with the repository for the step-aside case).
- No waiting change is lost because waiting is derived from IndexedDB, not held in memory. After the return, the first sync run sends it.
- The one open item from Phase 15 that bears on this: "the sign-in's return to an address other than /" is not observed (15-SPIKE.md, D-04 determination). Make it a device check on the hosted address from a recipe page.

### Pattern 9: Export and Import (SYNC-07, D-06, D-15)

- Import already makes records "waiting": importAll puts each record, and countWaiting counts a record with no base or a body different from its base. [VERIFIED: waiting.js countWaiting and repository.js:645 waitingCount]. So D-15 needs no new import write path. The sync run pushes them as ordinary changes; a record the device never had a base for and the store already holds goes up with baseRev 0 against an existing row and takes the clash path (incoming wins, the store's copy kept). Add that case to the merge matrix.
- Export gains a keptCopies section; Import ignores it. Recommended: **keep STORE_SCHEMA_VERSION at 9** and make the section an optional top-level key. validateStoreFile requires the exact version and refuses lower ones with OLDER_EXPORT_MESSAGE: [VERIFIED: transfer.js:698-703] "if (typeof parsed.schemaVersion === 'number' && parsed.schemaVersion < STORE_SCHEMA_VERSION) { errors.push(OLDER_EXPORT_MESSAGE); }", so raising to 10 would make every export Mark already holds unimportable. The function reads the arrays it names and has no check for unknown top-level keys (read in full, transfer.js:686-737), so an extra key passes both old and new builds. scanForUnsafeKeys still runs over the file, so kept bodies are scanned. dataVersion.test.js pins the numbers, so it does not need to change if they do not move.
- Pulls never go through importAll or importStore (ROADMAP Notes); applyPulled is its own repository method with per-record outcomes.

### Pattern 10: Wire the events last (the deploy gate)

"No build that sends records deploys until CLASH-01 to CLASH-03 and SYNC-06 are in it." Build the Worker route, the pure modules, the repository methods, the engine and the UI states first, and attach the event listeners (online, return, after-save, open, Send now) in the last plan. Until then no code path calls postChanges, every wave can report main safe to deploy, and the Worker route can deploy early because nothing sends. Keep everything behind the existing __CENTRAL_STORE__ switch, which main.jsx alone reads. [VERIFIED: hosting-repo.test.js:256 "reads __CENTRAL_STORE__ in no file but main.jsx"]. New central modules must stay out of a build made without it (the DIST check counts '/api/copy' in the assets).

## Spikes

### Spike 1: the cost of finding what changed on the iPad with real record counts

**Settled by research now.** At the store the cost is rows returned: the pull reads seq > cursor on the unique index, and D1 bills rows read and written (5,000,000 and 100,000 a day on the free plan). [CITED: developers.cloudflare.com/d1/platform/pricing]. On the device, waitingCount reads four stores whole and deep-compares each body with its base; the base is a full copy, so the volume is twice the records'. It runs on every store change (DeviceState recounts on each revision) and the sync run needs the same list.

**Measured this session** (Playwright WebKit and Chromium on this Mac, a scratch page with the real seed's bodies repeated, mean body 6.5 KB (255,192 bytes over 39 records), the same sameBody comparison as waiting.js, median of five, ms):

| Records | WebKit count | Chromium count | getAllKeys only |
|--------:|-------------:|---------------:|----------------:|
| 40 | 2 | 2 | 0 |
| 200 | 6 | 7 | 0 to 0.4 |
| 1,000 | 31 | 36 | 0 to 1.4 |
| 3,000 | 94 | 101 | 2 to 3.2 |

[VERIFIED: measured this session, scratch harness; Mac, not the iPad]. Linear, about 0.03 ms a record. The central store held 39 records on 2026-12-14 (8 recipes, 19 versions, 12 batches in the seed) [VERIFIED: seed read this session; D1 count 39 in 16-RECORD.md]. **What plans must measure:** the same on the iPad in Safari (a scratch page over the LAN, as the "measure the real app on the device via a proxy" note says), at 200, 1,000 and 3,000, and the cost of the recount after each Save. **Decision rule to put in the plan:** if the iPad's recount at a realistic count (say 500) exceeds roughly 100 ms, add a dirty marker written by each write method inside its own transaction (about ten methods) so the count compares only marked records. Until measured, do not build it; the equality compare stays authoritative either way (D-02).

### Spike 2: Safari and the lock that keeps one sync running

**Settled by research now.** Web Locks (navigator.locks, LockManager.request) shipped in Safari 15.4 and iOS 15.4, BroadcastChannel likewise. [CITED: mdn browser-compat-data api/LockManager.json and api/BroadcastChannel.json: safari version_added 15.4, safari_ios mirror]. Both are secure-context only [CITED: developer.mozilla.org/docs/Web/API/LockManager/request], so on the hosted address (HTTPS) and Home Screen app they exist, but on the http LAN preview (the project's own device-UAT route), jsdom and some test runs they do not. The code needs a guard (navigator.locks present) and a fallback. Because the store is idempotent (op log, CAS) and each local apply is a transaction, the fallback may be as small as an IndexedDB lease row with an expiry; a double run costs requests, not correctness.

**What plans must measure on the iPad:** that request with ifAvailable grants and releases in a Safari tab and in the Home Screen app; what happens to a held lock when iPadOS freezes or discards a backgrounded tab mid-request (A3; the holder's request has a 10 s timeout, so a live holder releases, but a frozen one is the unknown); and that a second tab's skipped run re-runs when the holder finishes.

### Spike 3: the unreliable-transport test ladder

**Settled by research now: the rungs and what each fault must show.** The project already has the pieces: a function-shaped fake central store [VERIFIED: tests/fake-central.js, "It is a function of the shape fetch has"], a contract file both the fake and the Worker are tested against [VERIFIED: tests/api-contract.js header], and two repositories over two IDBFactory instances. What changes: the fake must call the same pure decide/merge as the Worker (otherwise the ladder tests a copy of the rule), implement POST, the op log and kept rows, and the contract gains the POST cases.

| Rung | Where | Faults |
|------|-------|--------|
| R1 | Node, pure | decideChange and mergeBatch as a table: each row of the Pattern 2 table; same-content per part; reverts; a part changed on both with equal content; row ids named __proto__; the edit-then-batch and batch-then-edit orders of D-11 |
| R2 | Node, two repositories + fake central + chaos wrapper | lost reply (commit then throw), a send delivered twice (second after another device wrote), two sends reordered, out-of-date base (the clash path), 426 mid-run, opaque redirect mid-run, 503 updating, an HTML 5xx, a timeout; after each, assert both stores and the central rows equal, no duplicate, nothing lost, kept copy present exactly once |
| R3 | workerd + local D1 | the same contract and the same chaos cases against the real Worker; concurrent POSTs with Promise.all (a batch and an edit at once, both orders, CLASH-03 / Pitfall 11); row counts from D1's meta for STORE-05 groundwork; CPU not measurable here |
| R4 | Playwright WebKit, two contexts (two stores, two cookie jars) against the dev entry | the user-visible states, pen guard with a real pen, notices, Tab order |
| R5 | iPad, hosted address | the device checks (Mark's List rows; walk each step in WebKit first) |

The chaos wrapper is a function (transport) => transport that can: run the inner transport and then throw (lost reply), call it twice, hold a request and release it after the next, or replace the answer with an opaque redirect or an HTML body. It needs no new dependency.

## CPU budget (D-14)

Measured facts to plan from, all from the resolved debug note and Cloudflare's pages:

- Free plan CPU is 10 ms per request; a Worker "infrequently" over is tolerated, "consistently" over is terminated with Error 1102 / "Exceeded CPU Time Limits". [CITED: developers.cloudflare.com/workers/platform/limits/#cpu-time]
- The first API request of an isolate costs about 5 to 8 ms locally more than a warm one (about 15 to 23 ms on Cloudflare at the measured 2.1 to 2.3 factor); a warm /api/state is 1 to 2.5 ms locally and a warm 39-record copy 3.4 to 4.3 ms. A cheap request before it does not warm the API path. [CITED: .planning/debug/resolved/worker-cpu-over-10ms.md, Evidence]. On Cloudflare, per request: first /api/state 21 ms, the next 12 s later 5 ms. No request has been stopped in 24 hours; eight minutes of 62 with traffic had a maximum over 10 ms.
- So the first request of each cold isolate is over the limit whatever Phase 17 does; plan on it. What Phase 17 controls is the warm cost and not adding to the cold one.

Levers to put in plans, in order of value:

1. **One D1 call for the preamble.** Today a request does central_meta, then makers, then (ensureSeeded) seed_rev, plus the route's own queries. Fold the central_meta read, the maker lookup and the seed_rev read into one batch (the debug note measured fewer D1 calls plus a lighter verifier at 7.24 to 5.40 ms cold open locally).
2. **One read batch and one write batch per POST**, as Pattern 2. No per-record round trip.
3. **Small pages.** The pull limit is 25 (first copy keeps its 200); sends are chunked at about 10 changes with a version and the batches made from it in the same chunk (they must be judged together). A 10-record copy page cut cold 9.77 to 7.50 ms and warm about 4 to about 2 locally.
4. **No re-serialising bodies.** Bodies are TEXT in D1; keep them strings end to end. Parse only a posted body (to validate the id and find links), and parse stored bodies only on the clash and lock paths. The response JSON-escapes each body string a second time, which is the cost of a big page.
5. **Measure.** Add Workers-side measurement to the plans the way the debug session did (local V8 profile of the user isolate per route, cold and warm, in a scratch folder), and after the first deploy read the per-minute maximum CPU and Exceeded CPU Time Limits count with the Cloudflare MCP (read-only). Phase 18 owns the full-day STORE-05 measurement and the plan decision.

**What a device shows if a request is stopped.** Error 1102 returns Cloudflare's own page, not the Worker's JSON. The page does not state the HTTP status. [CITED: support error-1102 page, which names the error and not the code; A2]. client.js maps any 503 to 'updating' and any other non-200 to 'failed', so a stopped request reads as one of them. Both must mean Couldn't send and a retry, never data loss: a stopped Worker either committed the whole D1 batch or none of it, and the repeated send is recognised by its opKey. Recommend reading 503 as 'updating' only when the body parses as JSON with error 'updating', else 'failed'. A stopped pull or a stopped state check changes nothing on the device.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Order of writes | Timestamps, vector clocks, a CRDT | rev + seq from the D1 transaction | CLASH-01; the data is append-mostly and has one maker |
| A client outbox | A queue of pending operations | countWaiting: body != syncMeta.base | Already built; cannot disagree with the records |
| Equality of two records | JSON.stringify compare, fingerprint equality | sameRecord (canonical text) | Key order; fingerprint is 64-bit and "not a security hash" |
| Idempotency | "Retry until it works" | content-addressed opKey + op log | A delivered-twice send after another device wrote looks like a clash otherwise |
| A pull apply | importAll / importStore | applyPulled with per-record outcomes | All-or-nothing; one bad row would wedge the cursor (Pitfalls 9, 12) |
| Cross-tab single flight | A homemade flag in localStorage | navigator.locks, else an IndexedDB lease | Atomicity; localStorage is not transactional |
| Cross-tab "something changed" | Polling IndexedDB | BroadcastChannel | Safari 15.4 and later |
| The notice, the status item, the page blocks | New components or classes | PageNotice/usePageNotice, BarStatusItem, StateBlock, EntryList/EntryRow, ResultLine, StatePanel, Button | COMP-01; tabindex-scan fails raw controls |
| Announcements | A new live region | The Shell's ordered polite lines | One region says each state once |
| JWT checking | Custom crypto | jose via verifyAccess (unchanged) | The Worker's own sign-in check |
| Leaving for and returning from the login | New navigation | FirstCopyProvider's signIn and the ?signin marker | Already built, with the service worker's rule |

**Key insight:** this phase is mostly rules, not plumbing. Write the rules once as pure functions and let the Worker, the device and the fake be thin callers.

## Common Pitfalls

### Pitfall 1: A duplicate or late send looks like a clash
**What goes wrong:** Device A sends a change (store rev 1 to 2), the reply is lost, device B saves on top (rev 3), and A's request is delivered again with baseRev 1. The store sees a stale base and different content, calls it a clash, makes A's old change win and keeps B's newer one as a copy. Nothing is lost, but the maker is told of a clash that never happened.
**Why:** equality with the current body is the only repeat test, and it fails once anything has moved.
**How to avoid:** pull before push (covers the lost reply), and the op log keyed by a content-addressed opKey (covers delivered-twice and reordered). Test it on rung R2 with the second delivery after another device's write.
**Warning signs:** a "Changed on two devices" entry after a flaky connection with one device only.

### Pitfall 2: Advancing the pull cursor from a push answer
**What goes wrong:** the send answer carries the new seq; setting the cursor to it skips every record other devices wrote between the old cursor and that seq.
**How to avoid:** only a pull advances the cursor, in the same transaction that applies the page. Pushed records come back in the next pull as no-ops.

### Pitfall 3: Adopting the local body after a send
**What goes wrong:** the maker saved again while the send was out; setting base to the local body marks the second save as already sent and it is never sent.
**How to avoid:** base := the body the store answered with. Waiting stays derived from content.

### Pitfall 4: A pull deletes a kept draft without touching it
**What goes wrong:** the draft restore compares the stored version with the draft and deletes a draft that "no longer fits". A pull that changed the version (or added a batch the amend draft cannot match) makes the draft a misfit. [VERIFIED: useKeptDraft.js:322-377]
**How to avoid:** hold, do not apply, any pulled record whose version has a kept draft or a mounted pen (Pattern 5); apply it when both are gone; test with a real draft and a pull in the same fake-indexeddb store, and with the page remounted.
**Warning signs:** "Draft kept. Cancel discards it." never shows after a sync that touched the page.

### Pitfall 5: The version lock judged in the wrong order
**What goes wrong:** one device edits version V and then records a batch from the edit (or makes a child), and sends both. If the store applies the batch or child first, the edit looks like a late edit to a locked version and is kept as a copy; the batch's snapshot then names content the version never had.
**How to avoid:** inside one send, apply recipes, then edits to existing versions, then new versions parent-first, then batches; keep a version, its child and the batches made from it in one request; carry madeFrom on a batch so the store can restore V to what the batch was made from when an edit from another device got there first (D-11). Test both arrival orders with Promise.all in workerd (research Pitfall 11).

### Pitfall 6: Nothing refreshes the page
**What goes wrong:** every page reads once; a pull writes IndexedDB and the screen stays on the old data (or, worse, a pen saves over data the maker did not see). **How to avoid:** Pattern 6's refresh key, deferred while a pen is open; check each reader (NotebookPlace, RecipeList, IngredientsPlace, PrintSheet, EditRoute, CreationRoute, Shell, DeskOnly, useRecipeData).

### Pitfall 7: batch.changed is the saving device's clock
**What goes wrong:** completeRecord stamps changed with the device's now on every Correct, so two devices' otherwise mergeable bodies always differ at that field and a naive whole-object compare clashes every time. **How to avoid:** compare parts, not the object; resolve changed by rule (Pattern 3).

### Pitfall 8: The Worker and a test fake each implement the rule
**What goes wrong:** the ladder passes against a fake that drifted from the Worker. **How to avoid:** one pure module called by both; the contract file holds the wire shape for both.

### Pitfall 9: Existing tests assert GET only
**What goes wrong:** client.js documents "Every request is a GET", the Worker answers 405 to anything else, and tests/api-contract.js, fake-central.js, and tests/hosting-repo.test.js (the one transport call, literal /api/ paths) encode that. **How to avoid:** change them deliberately in the plan that adds POST: the transport call stays single and inside send, its path argument stays a literal beginning /api/, the 405 case stays for routes that do not take POST.

### Pitfall 10: A Clear that deletes
**What goes wrong:** the obvious Clear is DELETE; central-scan.test.js fails any DELETE, DROP, TRUNCATE, REPLACE INTO or INSERT OR REPLACE in a Worker file or migration, and D-07 says Clear deletes nothing. **How to avoid:** cleared_at plus a new seq (an UPDATE); same for the op log (never pruned).

### Pitfall 11: Counting the wrong thing as waiting or as to-look-at
**What goes wrong:** a pending Clear, a held incoming or a set-aside note counted as "N changes waiting". **How to avoid:** waiting stays exactly countWaiting over the three record stores; looking-at is kept rows not cleared plus device notes. Decide the pending Clear explicitly (Open Question 2).

### Pitfall 12: Time and the bar
**What goes wrong:** "Sending" flickers on a fast send; announcements repeat. **How to avoid:** the half-second display delay, and announcements once per change of phrase through the Shell's ordered lines ("not Sending, and not Up to date after an ordinary save that went straight through").

### Pitfall 13: Two tabs
**What goes wrong:** tab A pulls and applies, tab B's page is stale and B's pen may then save over it; or both sync at once. **How to avoid:** the lock; a BroadcastChannel message on every apply so other tabs refresh with the same guard; the existing store-change signal reaches this tab only (repository.js comment).

### Pitfall 14: Import with no base, record exists centrally
**What goes wrong:** an export from another device holds a record this device never pulled; after import it is "waiting" with no base while the store has the record; sending it as a create fails a unique key. **How to avoid:** a send with baseRev 0 against an existing row is a clash path, not an error (Pattern 2 table); test it.

## Code Examples

### 1. Compare-and-swap upsert (verified in local workerd D1 this session)
~~~sql
-- Source: throwaway workerd test, 2026-12-15 (removed). The table there was a copy of records' key columns.
INSERT INTO records (maker_id, tbl, id, rev, seq, body, updated_at)
VALUES (?1, ?2, ?3, 1, (SELECT COALESCE(MAX(seq), 0) + 1 FROM records WHERE maker_id = ?1), ?4, ?5)
ON CONFLICT (maker_id, tbl, id) DO UPDATE
  SET rev = records.rev + 1, seq = excluded.seq, body = excluded.body, updated_at = excluded.updated_at
  WHERE records.rev = ?6
RETURNING rev, seq;
~~~
The statement names maker_id, which central-scan.test.js's ownerProblems requires of every statement that names records. Keep makers.seq in step with the maximum in the same batch (api.js state() returns it).

### 2. Single flight with a fallback (shape only)
~~~js
// Source: MDN LockManager.request; secure context only (Safari 15.4+).
async function withSyncLock(run) {
  if (globalThis.navigator?.locks) {
    return navigator.locks.request('sprinkles-sync', { ifAvailable: true }, (lock) => (lock ? run() : { skipped: true }));
  }
  return withLease(run); // an IndexedDB row with an expiry; the store is idempotent, so a rare double run is harmless
}
~~~

### 3. The batch merge (pure; shape only, values from batch.js)
~~~js
import { sameRecord } from './canonical.js';
const PARTS = ['churn', 'tasting'];           // D-01: the two blocks buildChurn and buildTasting write
const FIXED = ['id', 'versionId', 'recordedAt', 'snapshot', 'schemaVersion'];

export function mergeBatch({ base, current, incoming }) {
  for (const key of FIXED) if (!sameRecord(incoming[key], current[key])) return { refused: 'fixed-field' };
  const body = { ...current };
  const clashed = [];
  let tookIncoming = false;
  for (const part of PARTS) {
    if (sameRecord(incoming[part], base[part])) continue;          // D-02: unchanged by this device
    if (sameRecord(incoming[part], current[part])) continue;       // same content: not a clash (CLASH-01)
    if (!sameRecord(current[part], base[part])) clashed.push(part); // both changed, content differs: incoming wins
    body[part] = incoming[part];
    tookIncoming = true;
  }
  if (tookIncoming) body.changed = incoming.changed;               // display data, not order
  return { body, clashed, kept: clashed.length > 0 ? current : null };
}
~~~
The kept copy is the store's previous body (D-04). With nothing clashed and both sides' different parts taken, outcome is merged and the device adopts body.

### 4. Chaos transport (shape only)
~~~js
const lostReply = (inner) => async (path, init) => { await inner(path, init); throw new TypeError('Failed to fetch'); };
const twice = (inner) => async (path, init) => { await inner(path, init); return inner(path, init); };
~~~
Both leave the central store's state as a real network failure would, which is what rung R2 asserts on.

## State of the Art

| Old approach | Current approach | When changed | Impact |
|--------------|------------------|--------------|--------|
| Background Sync / timed polling | Event-driven sync (open, online, return, save, Send now) | Decision 7, 2026-11-29 | No timer; Safari lacks Background Sync anyway |
| Device clock last-write-wins | Server-assigned rev and seq; merge per part | CLASH-01, 2026-11-29 | No skew bugs |
| Whole-record conflict | Per-part merge for batches only | D-01, 2026-12-15 | Different parts both land; versions and recipes stay one part |

**Deprecated/outdated:** the research's Pitfall 9 advice of a client-generated operation id per outbox entry; the project has no outbox, so the op key is derived from content instead.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | iPadOS Safari fires visibilitychange or pageshow when returning to the app, and the online event, reliably enough as triggers; navigator.onLine is only a hint | Pattern 4 | A return that does not sync; mitigated by also syncing on open and Send now. Walk it on the iPad |
| A2 | Cloudflare's Error 1102 answers with a non-JSON body whose status the docs do not give | CPU budget | A stopped request might read as 'updating'; both are treated as Couldn't send, so low |
| A3 | A lock held by a frozen or discarded iOS tab is released (or the holder's 10 s timeout releases it) | Spike 2 | Other tabs skip syncing until the holder is gone; the open and Send now events still run; measure |
| A4 | The iPad's IndexedDB read and compare cost is within a few times the Mac numbers | Spike 1 | The recount after every Save is slow at the real count; the dirty-marker fallback exists |
| A5 | A POST with redirect manual after a run-out answers opaqueredirect as GET did on the iPad | Pattern 8 | Sign in again would read as Couldn't send; one device check settles it |
| A6 | DATA_VERSION stays 1: no record shape changes, kept copies and notes are new stores (DB_VERSION 12) and new D1 tables, per kinds 2 and the central migration of the update pattern | Pattern 6 | If Mark wants a Phase 16 device told "Update needed" because it cannot sync, the version must rise and a lift is needed; needs Mark's call (Open Question 6) |
| A7 | STORE_SCHEMA_VERSION stays 9 and the Export's kept section is an optional top-level key | Pattern 9 | A consumer that rejects unknown keys; none exists in the repo |
| A8 | Retry numbers: three tries at 0, 1 and 3 s, 10 s request timeout, 25-record pulls, 10-change sends, 1 s save debounce, 0.5 s Sending delay | Pattern 4, CPU | Tuning only; D-13 gives the range |
| A9 | Content-addressed opKey (tbl, id, baseRev, canonical hash of body) and a never-pruned op log | Pattern 2 | A hash collision or key drift would drop a send; use sha-256 from crypto.subtle (async), not the 64-bit fingerprint |
| A10 | The production D1 accepts a VIRTUAL generated column and an index on it (local workerd D1 did) | Pattern 2 | Fall back to a plain column written at upsert time plus a backfill UPDATE |
| A11 | The Access return keeps the full address and query for a recipe page after Sign in again | Pattern 8 | The maker lands on Home; the changes still send. Device check |
| A12 | Batch changed resolves to the incoming value when any part is taken from the incoming body | Pattern 3 | A wrong "Changed" date on a merged batch; cosmetic, but ask |
| A13 | Cloudflare CPU is about 2.1 to 2.3 times local workerd for the new routes as well | CPU budget | A warm POST might be nearer 10 ms than 5; measure after the first deploy |
| A14 | The cross-site request cannot pass a preflight (custom header, JSON, no CORS answer) | Pattern 1 | A cross-site write; add an Origin check as a second guard |

## Open Questions

1. **Two devices each edit one version and each record a batch from their own edit.**
   - Known: D-11 says a batch locks the version it was made from "whatever the order of arrival"; each batch carries its own snapshot.
   - Unclear: the version can only end as one of the two contents.
   - Recommendation: the first batch to arrive fixes the version; the second batch still lands (it records what was made); the other edit is kept as a copy with the "Edit arrived late" entry. Put to Mark with the planner's other confirmations (it is a rare case).
2. **Does a pending Clear count as a waiting change?** Recommendation: no; Send now and the next event send it; the count stays the three record stores.
3. **Does the policy page need a sentence on kept copies?** It says the central copy holds recipes, versions and batches and ends "This page changes before Sprinkles sends anything it does not name here." A kept copy is a copy of a record it already names; a one-line addition is cheap and the page has a test that holds its words (hosting-repo.test.js:283). Ask Mark.
4. **Does the Phase 16 build on other devices need to be told it cannot sync?** (A6.) A device on the Phase 16 build never pulls or sends and will not say so. The Update offer reaches it through the service worker.
5. **Where does the first request of a run land when the isolate is cold?** Not controllable; D-13 and the idempotent send are the answer. Read the Exceeded CPU Time Limits count after the first deploy.
6. **Raise DATA_VERSION or not.** Recommendation: not (A6).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node / npm | All tests and builds | yes | 24.21.0 / 11.19.0 | — |
| Vitest app project (node) and worker project (workerd) | Pure modules, repository, Worker | yes | 5.0.0; ran worker/schema.workers.test.js and a scratch workerd test this session | — |
| Playwright WebKit and Chromium | Rungs R4, spike 1 on the Mac | yes | webkit-2359, chromium-1243 | — |
| Wrangler (local D1) | Migration 0002 tests | yes | 4.169.0 | — |
| Hosted address and a deploy | Device checks, CPU readings | yes (deploy.mjs run by Claude, Keychain tokens) | — | Dev entry with a switch-on build for everything but the real login |
| Cloudflare MCP (read-only) | Per-minute CPU maximum, invocation statuses after a deploy | yes, read scopes only | — | Mark reads the dashboard |
| The iPad (and its Magic Keyboard) | Spikes 1 and 2, Tab walks, sign-in return | Mark's | iPadOS 27 | none for these; Chromium/WebKit on the Mac stand in only for logic |
| iPhone | — | Phone work is deferred (memory) | — | none; do not plan phone checks |

**Missing dependencies with no fallback:** the iPad measurements and Tab walks are Mark's; plan them as end-of-phase rows (human_verify_mode end-of-phase).

## Validation Architecture

Skipped: workflow.nyquist_validation is false in .planning/config.json. The test ladder is in Spike 3, and the pure-module, workerd and WebKit commands are the existing ones (npm --prefix app test; vitest projects app and worker).

## Security Domain

security_enforcement is on (ASVS level 1, block on high).

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | Access sign-in verified by verifyAccess on every request; unchanged |
| V3 Session Management | yes | Access owns the session; the app only detects the run-out (opaqueredirect) and navigates to sign in; no token or email is read by the app |
| V4 Access Control | yes | maker_id from the verified token bound into every statement, including the new op log, kept_copies and clears; central-scan.test.js's ownerProblems extends to the new files; a Clear may only touch a kept row of the same maker |
| V5 Input Validation | yes | Validate the POST body (tbl allow-list matching the CHECK, string ids, body is a JSON object whose id equals the id, size caps, a changes count cap, the unsafe-keys scan transfer.js already has); parameterised statements only; json_each for any list so the 100-parameter cap holds |
| V6 Cryptography | yes | sha-256 from crypto.subtle for the op key; no hand-rolled hash; no new secret |
| V8 Data Protection | yes | The Worker logs nothing; do not put bodies or ids in error text; kept copies are as private as records and live under maker_id |
| V13 API | yes | JSON only, no CORS headers, method per route, 405 with Allow, custom header required |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Replayed or duplicated send | Tampering | opKey op log and CAS on rev |
| Stale write overwriting a newer record | Tampering | baseRev compare-and-swap; the merge decides, never the device's clock |
| One maker's request reading or clearing another's rows | Information disclosure | maker_id in every statement; scan test |
| Oversized or malformed body | DoS | pre-parse size cap, per-record cap, shape checks; one bad record refused, the rest applied |
| Prototype pollution through a record id or a row-id keyed map | Tampering | Object.fromEntries / null-prototype maps in merge; reject unsafe keys as the file validator does |
| Cross-site POST | Spoofing/CSRF | custom header plus JSON content type, no CORS (A14); consider an Origin check |
| A kept copy shown as markup | XSS | text only; no dangerouslySetInnerHTML (project rule); the Export carries the kept section as data |
| Unbounded op log | DoS | about 200 bytes a send; one maker; the free plan's 5 GB is far away |
| CPU exhaustion by a large send | DoS | chunk and body caps; the request is stopped, not committed, and repeats safely |

## Sources

### Primary (HIGH confidence)
- The repository, read in full this session: app/worker/api.js, index.js, auth.js, seed.js, migrations/0001_central.sql, dataVersion.js, central-scan.test.js, schema.workers.test.js; app/src/central/client.js, firstCopy.js, deviceState.js; app/src/store/repository.js, db.js, transfer.js (validateStoreFile, exportStore, importStore); app/src/domain/batch.js, firstVersion.js, waiting.js, recipe.js; app/src/ui/useKeptDraft.js (restore and writer), useRecipeData.js, DeviceState.jsx, ThisDevicePage.jsx, FirstCopyPanel.jsx, PageNotice.jsx, library/BarStatusItem, StateBlock, EntryRow, ResultLine, StatusMark; app/sw/sw.js, routes.js; app/tests/fake-central.js, api-contract.js; app/vitest.config.js, vite.config.js, package.json, wrangler.jsonc.
- .planning: 17-CONTEXT.md, ROADMAP.md (Phase 17, Before planning), REQUIREMENTS.md, STATE.md, research/PITFALLS.md, notes/2026-12-13-update-pattern.md, debug/resolved/worker-cpu-over-10ms.md, phases/16.../16-RECORD.md, phases/15.../15-SPIKE.md, sketches/021-sync-in-the-bar/README.md, this-device-page.html, notices.html.
- Local measurements this session: a scratch WebKit and Chromium IndexedDB benchmark; a throwaway workerd D1 test (generated column, index, CAS upsert with RETURNING).
- Cloudflare docs (markdown, fetched this session): developers.cloudflare.com/d1/platform/limits, d1/platform/pricing, d1/worker-api/d1-database (batch is one transaction), workers/platform/limits, support/troubleshooting/http-status-codes/cloudflare-1xxx-errors/error-1102.

### Secondary (MEDIUM confidence)
- MDN browser-compat-data (raw GitHub): api/LockManager.json, api/BroadcastChannel.json, api/Navigator.json: Safari and iOS 15.4; MDN LockManager.request page for secure-context and ifAvailable.

### Tertiary (LOW confidence)
- iOS event behaviour for visibilitychange, pageshow and online, and Safari's treatment of a held lock when a tab is frozen: not read from an authoritative source this session (A1, A3).

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — nothing new; versions read from package.json.
- Architecture: MEDIUM-HIGH — built on read code and the local D1; the merge rule edge cases (Open Question 1) and the production D1 generated column are unconfirmed.
- Pitfalls: HIGH for 4, 5, 7, 9, 10 (found in code); MEDIUM for the rest.
- Spikes: Spike 1 measured on the Mac only; Spike 2 platform support cited, iPad behaviour open; Spike 3 designed, not built.

**Research date:** 2026-12-15
**Valid until:** 2026-12-29 (Cloudflare limits and the Worker's cold cost move; re-read the CPU numbers after the first deploy)
