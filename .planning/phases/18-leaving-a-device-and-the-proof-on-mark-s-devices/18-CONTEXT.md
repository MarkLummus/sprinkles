# Phase 18: Leaving a device, and the proof on Mark's devices - Context

**Gathered:** 2026-12-27
**Status:** Decisions complete and the boards approved. Planning waits for the items under "Before planning, beside the boards".

<domain>
## Phase Boundary

Phase 18 delivers four things:

- **Sign-out (SIGN-05).** Mark can sign out of a browser from This device, is told what only that browser holds, and keeps or removes its copy. A copy has an owner, and is never shown to or merged into another sign-in.
- **Browser and device names (`todo-name-browser-and-device`).** Every change, kept copy and problem says which browser and kind of device it came from, and This device lists the maker's browsers with the drafts each holds.
- **The lost-device checklist (SIGN-06),** written and practised once.
- **The proof (STORE-05, DEVICE-01):** a measured week against Cloudflare's free limits, and the offline change from the iPad and from the iPhone seen on the Mac.

It also closes `bug-same-change-on-two-devices-taken-for-repeat` and the part of `decide-first-copy-keeps-drafts` left open.

Not in: Sign out or the list of browsers below 724, a browser name the maker types, drafts that travel, sending waiting changes first at sign-out, what finally happens to a copy kept when a different person signs in (roadmap decision 14), a stored list of changes to send, any screen that shows a kept copy.

</domain>

<decisions>
## Implementation Decisions

### Drafts and unsent work at sign-out (Mark, 2026-12-27)
- **D-01:** **Remove copy also removes the kept drafts, and names them first.** The warning says how many drafts this browser holds and that they exist only here; the button names everything that goes, for example "Remove copy, 3 unsent changes and 2 drafts". Pressing it is Mark's word, so it keeps the rule that the app never deletes a draft by itself. The number includes drafts that no longer fit and drafts whose version is not on the device. — **Reversibility:** reversible in code; a press cannot be undone.
- **D-02:** **Sign out and keep copy keeps the drafts too.** They are there when the same person signs in again. (Follows from the approved "the kept copy is yours again"; told to Mark as part of it, not asked separately.)
- **D-03:** **A record the central store refused gets its own line, by name:** "1 could not be sent: Coconut, version 2." It is not in the count of changes that "send when you sign in here again", because it will not. A Clear that has not travelled is left out: losing it loses no work.
- **D-04:** **The warning never reads as nothing when the count could not be read.** It says that it could not check, and Remove copy does not claim that nothing goes with it. (From the architecture review's plan.)
- **D-05:** **A kept draft whose version is not in the browser's first copy stays, and is read in the drafts list.** It gets a row under "Drafts in this browser" on This device, which opens in place to show the typed words, to read and copy, with Discard. No new page. Today such a draft is deleted by the first copy, and one without its version would be left out of the list. This replaces the second part of D-04 in 16-CONTEXT.md.

### Signing out (Mark, 2026-12-27)
- **D-06:** **The Signed out panel offers Sign in only.** A kept copy cannot be removed from there; that takes signing in, or clearing the site's data in the browser. The panel's words stay as approved.
- **D-07:** **After Remove copy, a Signed out panel says so:** "Signed out. The copy was removed from this device." with Sign in. It is proof that the removal worked. Not on the approved board.
- **D-08:** **No Sign out below 724 in this phase.** The iPhone's sign-in is ended from Cloudflare and its copy removed in the phone's Settings. The list of browsers (D-14) is left out there too.
- **D-09:** **The Signed out panel shows with and without a connection.** The approved board's note says that with a connection the next open shows the login page first. That is not so: the service worker opens the app from the device (Mark, 2026-12-08, not a bug). The board's note is corrected.
- **D-10:** Told to Mark on 2026-12-27 as assumptions, and not objected to:
  - Sign out counts as a change under 17.1's rule: with a form open in another window it shows the notice with Use it here, which keeps that draft first.
  - It signs out this browser only. Other browsers and devices stay signed in.
  - A sign-in that runs out, or is revoked, works as today: the recipes still show, with Sign in again. Only a pressed Sign out puts the panel up.

### Browser and device names
- **D-11:** **Each browser has a random id of its own, kept with its copy, and every change and kept copy carries it** (Mark, 2026-12-24). The name is a guess from what the browser says: the browser, and Mac, iPad or iPhone, for example "Safari on iPad" or "Home Screen app on iPad". Which iPad is never known. A Home Screen app, a Private tab and a browser whose data was cleared each count as a new one. — **Reversibility:** costly — the id becomes part of stored rows in D1 and of the send protocol.
- **D-12:** **No name of the maker's own** (Mark, 2026-12-27). Two that read the same are told apart by when they last checked.
- **D-13:** **Every message about a change or a problem that another browser holds names that browser and says what to do there** (Mark, 2026-12-24): "The change from Safari on iPad was kept; the one from Chrome on Mac is saved as a copy.", "Updated from Safari on iPad." This corrects "The last change was kept": the store keeps the change sent last, which can be the one typed first. Entries made before this release have no name and need a line that is true without one.
- **D-14:** **This device lists the maker's browsers:** each with when it last checked and last sent, and the drafts it holds, as of its last check. A draft opens only in the browser that holds it.
- **D-15:** **A browser leaves the list when Mark takes it off** with Remove from list, or when it signs out with Remove copy. Removing it touches nothing in that browser, and it returns when it is used again. Nothing leaves the list by age.
- **D-16:** **What is sent about a draft is its kind, recipe, version and time, never typed words.** A new recipe's draft is sent as "New recipe" and its time; its typed name is not sent.

### The lost device (Mark, 2026-12-27)
- **D-17:** **The checklist is one Markdown file in the repository,** which is public, so Mark can open it on GitHub from any browser with no Sprinkles sign-in. It names Cloudflare's menus and holds no email, account name, key or other private detail. It is not on the policy page.
- **D-18:** **Its order: lock the device or cut off its mail, then revoke.** A lost iPad or iPhone usually has Mark's mail on it and the login code comes by email, so a revoke alone lets the finder sign in again. Cloudflare revokes a person or the whole app, never one device, so the revoke signs out every browser of Mark's; the list says so, and says how to sign in again. The lost device keeps its own copy (roadmap decision 9), which is another reason to lock it.
- **D-19:** **The drill revokes for real and reads the rest.** One device plays the lost one, with a change waiting. Revoke; it can no longer send or fetch; sign in on another device; sign the "lost" one in again; its change arrives. The Find My and mail steps are read through, with where to find them checked.

### The proof (Mark, 2026-12-27)
- **D-20:** **The measured day is the busiest of 7 days of normal use** after the phase's last release. Claude reads Cloudflare's figures (its connection is read-only) and reports that day against the limits as Cloudflare states them then. A test also counts requests and rows per sync. The phase stays open for the week.
- **D-21:** **The paid plan is decided when Mark sees the numbers.** No threshold is set. Claude brings the week's requests, rows, computing time and any stopped request, with a recommendation.

### Order of work
- **D-22 [informational]:** **One phase, two releases.** First the owner on each copy, the browser's id in each change's key, and sign-out. Then the browser names, the list and the policy page. The 7 days start after the second. Each release needs Mark's yes and the release check. The first also carries quick 261227-l36, which is built and not deployed.

### After Fable's architecture review (the orchestrator, 2026-12-27; told to Mark, who may change it)
Report and check: `.planning/architecture-reviews/2026-12-27/`.
- **D-23:** **A copy knows its owner and its store, and every request says so.** The device holds the maker and a random id of the central store; each request carries both; the Worker refuses a mismatch before it writes anything, the maker's own first row and seed included. An owner only in the answers is too late: a send has already written by then. This also closes `bug-store-put-back-leaves-devices-out-of-step`, if Mark answers Fix. A store put back in Cloudflare keeps its id, so planning must also settle how a put-back store is told apart. — **Reversibility:** costly — part of the protocol and of every device's row.
- **D-24:** **The first release raises the local database's version,** so that a window on an older build in the same browser reloads and cannot work beside the new one, and so does every later release that changes what a sync or draft row means; a test holds that rule. How the Worker treats a build that sends no owner is for planning. STORE-04 keeps the data version for changes of a record's shape.
- **D-25:** **A change's key is made from its content and the browser's id,** not random. It closes the same bug, needs nothing stored between tries, and cannot be used for two different bodies. With a random key, a lost key would undo another browser's work and a reused one would drop a change (both run). So the browser's id of D-11 comes with the first release; the names come with the second.

### Answered by Mark, 2026-12-27 (Mark's List)
- **D-26:** **The copy already in each browser is marked with its owner where it is. Nothing moves, and there is no database for each person** (`decide-p18-copy-stamped-or-own-database`). When a different person signs in on a browser that holds a kept copy, Sprinkles refuses to open it for them and they get no copy of their own there. It can become a database for each person later, before a second email joins the list. — **Reversibility:** reversible — nothing is moved; a later move is its own work.
- **D-27:** **The two bugs that D-24 wakes are fixed in a small release before this phase's first one** (`decide-p18-two-deferred-bugs-wake`): `bug-other-tab-upgrade-discards-form-text` and `bug-save-during-database-upgrade-keeps-draft`. They happen in the window still on the older build, so the fix must be live first.
- **D-28:** **A browser that holds a change it could not send says so in its row under Your browsers,** in every other browser: "1 change could not be sent. Open Sprinkles there to see it." The count is sent, not which record (`decide-p18-failed-send-shown-elsewhere`). It adds to D-16's list of what is sent, and the approved policy words name it.
- **D-29:** **The bar above the Signed out panel has no Places,** the name Sprinkles only, as while Getting your copy shows (`decide-p18-signed-out-bar-places`, part 5 of P18_SignOut, option A).

### Answered by Mark, 2026-12-29 (Mark's List)
- **D-30:** **The policy page uses the approved sentence about the browser's random code from the first release on:** "Each browser also gets a random code, sent with every change, so Sprinkles can tell you which browser a change came from." (`decide-p18-random-code-sentence`, B; Mark knows that its ending is true only from the second release.) The rest of "What is sent" about the note on each browser comes with the second release.
- **D-31:** **For more than one failed send:** "3 changes could not be sent. Open Sprinkles there to see them." (`look-p18-failed-sends-plural`; D-28 holds the line for one.)

### Carried forward, not reopened
- The sign-out board as approved on 2026-12-13, but for what D-01, D-03, D-07 and D-09 change: "Keep this device's copy?", Cancel first, keeping as the filled action, and the no-connection line.
- `decide-p18-kept-changes-on-return`: the same person signing in again gets the kept copy back and its waiting changes send.
- From the architecture review's plan (step 8): an owner on every device copy, checked by the server. How is D-23 and D-26: no separate database for each person.
- `bug-same-change-on-two-devices-taken-for-repeat`, answered Fix; the way is D-25.
- The app never deletes a draft unless Mark says so. Sync never removes a record.

### Claude's Discretion
- How the owner is named to the device and checked, and how the copy already on each device gets its owner without losing a record, a waiting change or a draft, and without being claimed for the wrong person. **This is the riskiest step of the phase** and follows the update pattern.
- How a sign-out made with no connection is remembered and finished at the next connection. Until then the login may still let the same browser straight in, so no words may claim more.
- How Remove copy is done in one transaction that also writes the signed-out mark and counts again what goes, refusing if the count grew; deleting the database instead races with other windows.
- Where the browsers are stored in D1, when a browser reports itself and its drafts, and what that costs in requests and rows (D-20 measures it).
- Where the checklist file sits in the repository.

</decisions>

<design_gate>
## Before planning, beside the boards

- Done 2026-12-29: the small release of D-27 is live (`a5ac71ff`, Worker version a295b81c). Every window of every browser needs Update before Phase 18's first release.
- Done 2026-12-29: `.planning/state-machines/INVENTORY.md`, Part K, holds the one editing window and what sign-out meets there. Read it before planning sign-out.

## Design gate: before planning

**All four boards are approved by Mark as drawn, 2026-12-28** (`look-p18-sign-out`, `look-p18-draft-version-gone`, `look-p18-browser-names`, `look-p18-policy-words`), with library decision 49, an Entry row that holds more under its line. **Plans cite the snapshot, `.planning/sketches/022-leaving-a-device/`:** `README.md` (the decisions, the words that ship, the measures), `sign-out.html`, `draft-version-gone.html`, `browser-names.html`, `policy-words.html`. It is settled to D-28 and D-29. For the policy page's passages changed on 2026-12-29 the built page is the starting point; the README says which. To read the boards as Mark saw them, with both questions open: https://claude.ai/artifact/CTssfctU2BKuQDE2iaCUza.

What was asked for, at 1366 only:

1. **Sign out, redrawn from `R4_SignOut`:** the warning with drafts (D-01), with a refused record by name (D-03), with everything at once and no connection, and when the count could not be read (D-04); the Signed out panel after Remove copy (D-07); the corrected note (D-09). The bar above it: D-29.
2. **The drafts list** with a draft whose version is gone, closed and open (D-05).
3. **Names:** the lines of D-13 in To look at and in the notices, old entries without a name, and the list of browsers on This device with its drafts and Remove from list (D-14 to D-16).
4. **The policy page's changed words** (see Specific Ideas), which ship only with Mark's approval.

</design_gate>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and earlier decisions
- `.planning/ROADMAP.md`, Phase 18, and "Before planning" (decisions 5, 9, 14; Storage upgrades; Deploys and device checks)
- `.planning/REQUIREMENTS.md`: SIGN-05, SIGN-06, STORE-05, DEVICE-01, STORE-03, STORE-06, Future Requirements
- `.planning/architecture-reviews/2026-12-24/PLAN.md`, step 8, and `COMPARISON.md` beside it, faults 9, 10 and 13
- `.planning/architecture-reviews/2026-12-27/CHECK.md` and `fable-review.md` beside it, above all its Phase 18 section
- `.planning/phases/17-changes-travel-between-the-devices/17-CONTEXT.md`: D-01 to D-17 (parts, kept copies, Clear, failed sends)
- `.planning/phases/17.1-one-editing-window-per-browser/17.1-CONTEXT.md`: the rule Sign out joins (D-10)
- `.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-CONTEXT.md`: D-03, D-04 (its second part replaced by D-05 here), D-07, D-11 to D-14
- `.planning/notes/2026-12-13-update-pattern.md`: any change to a stored shape
- `CLAUDE.md`, "Process by risk": this phase is high risk

### Design
- `.planning/sketches/022-leaving-a-device/README.md` and its four boards: the acceptance target. It supersedes 021's `sign-out.html`
- `.planning/sketches/021-sync-in-the-bar/README.md`, `this-device-page.html`, `notices.html`
- `.planning/canvas-generators/boards/TR_Drafts.dc.html`, `TR_Import.dc.html`, `TR_Window.dc.html`, `TR_Controls.dc.html`
- `.planning/sketches/018-control-library/README.md` and `CONTRACT.md`: the In-place choice (decision 36), the State panel, the entry row
- `.planning/sketches/019-policy-page/README.md` and `policy-page.html`

### Facts about Cloudflare
- `.planning/debug/resolved/worker-cpu-over-10ms.md`: computing time on a cold request (D-21)
- `.planning/notes/2026-11-30-p14-policy-facts.md`: what the login records
- https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/session-management/ : logout addresses and revoking (read 2026-12-27)
- https://developers.cloudflare.com/d1/platform/pricing/ and https://developers.cloudflare.com/workers/platform/limits/ (read 2026-12-27)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/src/ui/ThisDevicePage.jsx`: the page Sign out, the browser list and "Drafts in this browser" stand on; `app/src/ui/draftNotice.js` (`keptRowWords`) words a draft's row.
- `app/src/ui/library/`: the In-place choice, State panel, entry row and Buttons. `/components` already shows a live Sign out choice that signs nothing out.
- `app/src/ui/signinAddress.js` and `isSignInReturn` in `app/sw/routes.js`: how the app leaves for the login and returns. `/cdn-cgi/` is never answered by the service worker.
- `app/src/ui/FirstCopyPanel.jsx`: the panel that stands in place of every page before a copy; the Signed out panel is the same kind of thing.
- `app/src/ui/editingPlace.js`, `useEditingPlace.jsx`: 17.1's one editing window.

### What stands in the way today
- `app/src/store/db.js`: one database, `sprinkles`, for the whole browser, with no owner. The `device` row in `syncState` holds the data version, the cursor and the times, and no person.
- `app/worker/api.js`: no answer names the maker, so the device cannot tell whose copy it holds. The maker is a random `maker_id` found by the verified email.
- `app/src/store/repository.js`: `waitingCount` leaves out refused records and Clears and knows nothing of drafts; `keptDrafts` leaves out a draft with no version (`draftHasAPlace`); `applyFirstCopy` deletes the drafts `draftsKeptAtFirstCopy` (`app/src/domain/firstCopyDrafts.js`) does not keep.
- `app/src/central/sync.js` (`opKeyOf`): a change's key is made from its content alone (D-25).
- `repository.js` opens the one database when the module loads, and 21 modules import it; lock and channel names are per site. The app keeps nothing outside that database, so the signed-out mark needs a place that outlives Remove copy.
- "The last change was kept" is written in two places: `app/src/ui/useSyncNotice.js` and `app/src/domain/syncState.js`.
- `app/worker/migrations/`: two so far, forward only. `applied_ops` and `kept_copies` have no column for a browser.

### Established Patterns
- Store access only through `repository.js`, the network only through `app/src/central/client.js`, Worker tests as `*.workers.test.js`.
- A build that needs a new server answer must still work with, or refuse cleanly, a window on the older build.

</code_context>

<specifics>
## Specific Ideas

- **Mark's purpose for the names** (2026-12-24): "for changes and resolving problems, it will help if we have device and browser to direct the user".
- **The policy page today says** "Drafts, the files you export, and the lists ... None of these is sent", and "Sprinkles sends two things". Both stop being true with D-11 and D-16: the browser's id, its kind and the drafts' kind, recipe, version and time are sent. The page changes, with a new date, before the release that sends them.
- **One more sentence there may be out of date:** "It does not say how long it keeps a database after it is deleted." Cloudflare's D1 changelog now says a deleted database can be restored for 7 days. Check it and correct it with the same edit.
- **For research, not settled:**
  - Does Cloudflare's logout address for the app end only this browser's sign-in (D-10)? Its documentation says it ends "a user's current session", and there is a second, team-wide address. Try it with two browsers signed in.
  - Does the login ask for a new code after logout, or sign the same person straight in again?
  - What a browser says about itself in Safari, Chrome and a Home Screen app on the iPad, where Safari claims to be a Mac.
  - The free limits count per day from midnight UTC, and every file the Worker serves counts as a request (`run_worker_first`). How long Cloudflare keeps the figures the week needs.
- **DEVICE-01 from the iPhone** uses a change the phone already makes, such as recording a tasting (ROADMAP). Device check steps are walked in WebKit first and go to Mark as check rows, at most about ten steps each.

</specifics>

<deferred>
## Deferred Ideas

- Sign out, and the list of browsers, on the iPhone (D-08).
- A name the maker gives a browser (D-12); it needs the text field the control library designed and never built.
- Drafts that travel between browsers (`todo-drafts-travel-between-devices`); a copy kept when a different person signs in (decision 14, before a second email joins the list); sending waiting changes first at sign-out. All were deferred before this discussion.

</deferred>

---

*Phase: 18-leaving-a-device-and-the-proof-on-mark-s-devices*
*Context gathered: 2026-12-27*
