# Phase 17: Changes travel between the devices - Context

**Gathered:** 2026-12-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 17 delivers the two-way travel of changes between a device and the central store:

- **Sending.** A recipe, version or batch saved on a device, with or without a connection, is kept, sent when it can be, and held in the central store. A failed or repeated send loses nothing and duplicates nothing (STORE-01, SYNC-03).
- **Pulling.** A device gets what other devices sent the next time it syncs: on opening the app, on coming back online, on returning to the app, after a save, and on Send now. There is no timer (SYNC-04, decision 7).
- **The sync state in words.** The bar status item with its states, the This device page with Send now, Sign in again and To look at, all as drawn in round 4 (SYNC-05, SIGN-04).
- **Clashes.** The central store decides the order. Different parts both land; the same part is last wins with the other copy kept and the maker told; a version with a batch or a child stays unchanged (CLASH-01 to CLASH-03).
- **Nothing arriving destroys work.** A pull never writes into an open pen or a kept draft; one bad record is set aside and the rest goes through (SYNC-06, SYNC-08).
- **Export and import.** Export works from the device's own copy; imported records are sent on as changes and import never deletes (SYNC-07).

Sign out, the lost-device checklist, the free-limit measurement (STORE-05) and the device proof (DEVICE-01) are Phase 18. Reading a kept copy on screen, or putting one back, is not in this phase.

</domain>

<decisions>
## Implementation Decisions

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
  - Replaced on 2026-12-24 by Mark: Import only adds (quick 261225-041).

### Words under 724
- **D-16:** **The two under-724 sentences are approved as drawn** (Mark, 2026-12-15; closes sketch 021 decision 12):
  - This device, with the new build waiting: "This device has an older Sprinkles. Changes are saved here and send after you update. You can still read." Button: Update.
  - The Too old panel, before the new build has arrived: "This device has an older Sprinkles. Update shows here when it is ready, then your copy comes."

### Answered at planning (Mark, 2026-12-15)
- **D-17:** **When two devices each edit one version offline and each record a batch from their own edit, the first batch to reach the store fixes the version.** The version ends as what that batch was churned from. The second batch still lands with its own as-made record, and the other edit is kept as a copy with the "Edit arrived late" entry (D-04, D-11). — **Reversibility:** costly — part of the merge rule on every device and in the central store.
- **D-18:** **The policy page is not changed in this phase.** A kept copy is a copy of a record the page already names. No plan edits the policy page's words.
- **D-19:** **A device on the Phase 16 build is not refused.** The data version stays 1; the Update offer reaches that device through the service worker. No lift is planned for this.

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

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and gates
- `.planning/ROADMAP.md`, Phase 17 (Goal, Success Criteria, Design gate, Spikes, Notes) and its "Before planning" sections: Storage upgrades, Deploys and device checks, the decisions table (decisions 1, 5, 7, 10, 11).
- `.planning/REQUIREMENTS.md`: STORE-01, SYNC-03 to SYNC-08, CLASH-01 to CLASH-03, SIGN-04; Future Requirements (the choosing screen, the waiting mark, recent activity) and Out of Scope.
- `.planning/STATE.md`: the entries "v2.1 → Phase 17" (no sending build before the clash rules) and "Phase 16 → Phase 17" (the Worker's CPU cost on a cold request).
- `.planning/debug/resolved/worker-cpu-over-10ms.md`: the CPU measurements behind D-14.

### Design (acceptance targets)
- `.planning/sketches/021-sync-in-the-bar/README.md`: round 4's decisions 1 to 14, "The words", and "Answered 2026-12-15" (the under-724 boards and their sentences, D-16).
- `.planning/sketches/021-sync-in-the-bar/five-states.html` (R4_States): the bar's phrases and their order.
- `.planning/sketches/021-sync-in-the-bar/this-device-page.html` (R4_Page): Send now state by state, Sign in again, To look at and its four kinds of entry.
- `.planning/sketches/021-sync-in-the-bar/notices.html` (R4_Notices): the three notices and what is said aloud.
- `.planning/sketches/021-sync-in-the-bar/place-in-the-bar.html` and `tools-from-724-to-1099.html`: the item's place and the bar from 724 to 1099.
- `.planning/sketches/021-sync-in-the-bar/sync-state-under-724.html` and `this-device-under-724.html`: the header item and the page under 724.
- `.planning/sketches/018-control-library/README.md` and `CONTRACT.md`: the library pieces, including decisions 44, 45 and 47 (`round-4-narrow-state-block.html`).

### Research
- `.planning/research/SUMMARY.md`, `ARCHITECTURE.md` and `PITFALLS.md`: Pitfalls 9 and 12 (a bad record; pulls outside the import path), 11 (a batch and an edit at once on two devices), 15 (the test ladder).

### Earlier phases this builds on
- `.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-CONTEXT.md`: D-01 to D-04 and D-07 to D-14 (the seed, the data version, drafts at the first copy, the waiting count, the Tools button, the panel states).
- `.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-RECORD.md` and `16-RESEARCH.md`: what was built and measured, and the assumptions A1 and A5.
- `.planning/phases/15-sprinkles-opens-with-no-connection/15-CONTEXT.md`: the Update offer, the flush of kept drafts, and the finding on a session that has run out (SIGN-04).
- `.planning/phases/14-the-hosted-address-behind-the-login/14-CONTEXT.md`: D-06 (the Access session), D-09 to D-11 and D-21 (the deploy and its checks).
- `.planning/notes/2026-12-13-update-pattern.md`: the pattern for any change to a stored shape.
- `.planning/notes/2026-10-01-engineering-notes.md`: device UAT serves the build; one Vite process; the iPad Tab rules.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **`app/src/domain/batch.js`:** a batch is `churn` and `tasting` (`buildChurn`, `buildTasting`); `completeRecord` replaces both in one save. These are D-01's two parts.
- **`app/src/domain/lineage.js`:** `saveOverVersion` (an unlocked version saved over), `createChildVersion`, `versionLineUnique` (the pen's name check, D-12).
- **`app/src/store/repository.js`:** `deviceSyncState`, `applyFirstCopy` (takes `bases` and `state`: what the device last had from the central store), `waitingCount`, `subscribeStoreChange`, `storeChangeRevision`; `saveVersion` already takes `{ expected }`; `importAll` and `exportAll`.
- **`app/src/central/client.js`:** the only network path; today `getState` (`/api/state`) and `getCopyPage` (`/api/copy`). Sending and pulling changes are added here.
- **`app/src/central/deviceState.js` and `firstCopy.js`:** the check on open and the first-copy flow.
- **`app/worker/api.js`:** the request pipeline and its route table (`/api/state`, `/api/copy`); `app/worker/auth.js`, `dataVersion.js`, `migrations/0001_central.sql`. Worker tests run in workerd as `*.workers.test.js`.
- **`app/src/ui/library/`:** `BarStatusItem`, `StateBlock`, `StatePanel`, `StatusMark`, the Bar list.
- **`app/src/ui/ThisDevicePage.jsx`, `DeviceState.jsx`, `deviceStateContext.js`, `Shell.jsx`:** the page and the bar the status item sits in. `PageNotice.jsx` and `useAnnouncer.js` are the existing notice and the polite status region.

### Established Patterns
- Domain modules are framework-free and tested under Node; the merge goes there.
- The test ladder: pure modules under Node; two test stores against a fake server; the real Worker against a local D1; then WebKit.
- The network gate in `app/tests/hosting-repo.test.js` allows the app's own address only.
- `app/src/ui/tabindex-scan.test.js` holds new pages to library controls.

### Integration Points
- No sync event listeners exist yet: nothing under `app/src` listens for online, a return to the app or a save. Phase 17 adds them.
- The pens and their drafts (`useKeptDraft.js`, `usePenDraft.js`, `useRecordDraft.js`, `useBatchRecording.js`, `useVersionPen.js`) are what a pull must not write into.
- `app/src/store/transfer.js` (`STORE_SCHEMA_VERSION` 9) gains the kept-copy section on Export and ignores it on Import (D-06).

</code_context>

<specifics>
## Specific Ideas

- The case Mark's parts rule is built for: the churn recorded on the iPad in the kitchen, the tasting added days later on another device. Both must land.
- A batch is the record of what was actually made, so it outranks an edit to its version whatever the order of arrival (D-11).
- The board's own note stands: "Open on an entry for a copy kept goes to the record that won". Where the other copy is kept is now settled by D-04 to D-06.

</specifics>

<deferred>
## Deferred Ideas

- A screen that shows a kept copy's content, and an action that puts it back in place of the winner. Already listed under Future Requirements ("a screen for choosing between two clashing copies"); D-05 and D-06 keep the copy reachable until then.
- Telling the maker when two batches, or two versions with one name, arrive for the same parent (a fifth kind of To look at entry). Offered and not chosen (D-03, D-12).
- The Workers Paid plan: Phase 18, with STORE-05's measured day (D-14).

</deferred>

---

*Phase: 17-changes-travel-between-the-devices*
*Context gathered: 2026-12-15*
