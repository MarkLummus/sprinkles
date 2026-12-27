# Architecture review of Sprinkles, 2026-12-27 (independent, read-only)

Code reviewed: `main` at `73763245`. Nothing in the repository was changed. Nothing here is device-verified.

## Verdict

The central store, the merge rules, the sign-in check and the service worker are sound, and I found no way to lose saved work in ordinary one-person use today. The weak points are all on the device side. A copy does not know which store it belongs to. Nothing fences off a window still running an older build. And the draft and window code has grown past what anyone has written down as states. Phase 18 lands on exactly those three places, and it can be carried only if five things are settled before planning (listed in the Phase 18 section).

Suite on the committed code: 233 files, 8,684 tests, all pass, 59 s. Lint: clean.

## Findings, by severity

### 1. MEDIUM today, HIGH once triggered. A device cannot tell that the store behind `/api` is not the one it copied from

- **Status:** the "other person" half is known and still open (fault 9, queued for Phase 18). The "store put back" half is new. I disagree with COMPARISON.md's "the sync cursor going backwards: small or unreachable" for this case.
- **Where:**
  - `app/src/store/repository.js:1213-1249`: the `device` row holds a data version, a cursor and times, and nothing that names a store or a person.
  - `app/worker/api.js:44-48`: no answer names the maker or the database.
  - `app/src/central/sync.js:413-421`: the run pulls after its cursor and trusts whatever answers.
- **Sequence (ran, real repository, engine and client over the fake central):**
  1. A device joins, saves a recipe description and syncs. Its cursor is 40.
  2. The store is then one that is back at an earlier state, in which another device has since written a change at seq 40.
  3. The device's next run ends `ok`: nothing waiting, not failed, nothing under To look at.
- **Harm:**
  - The device's own saved description is not in the store and is never sent again.
  - The other device's change (seq 40, at or below the cursor) never arrives.
  - A later edit on the device goes up as a clash over the store's record.
  - The same probe, read as another email signing in on that browser, writes one person's edit into the other's copy.
- **Why it is reachable:** the policy page tells Mark the database "can be put back as it was at any time in the last 7 days" (`app/src/ui/PrivacyPage.jsx:153`). Doing that leaves every joined browser silently out of step for good.
- **Smallest fix:**
  - Give the store an identity: the maker id plus a random store id in `central_meta`.
  - Pin it in the `device` row at first copy.
  - Send it in a header on every request.
  - Refuse a mismatch in the Worker before `makeMaker`, `ensureSeeded` or any write (`app/worker/api.js:134-136`).
  - A refused device takes a fresh first copy after its unsent work is named.

### 2. MEDIUM. Nothing fences off a window on an older build unless the database version changes

- **Status:** known as a gap, with no fix planned. PLAN.md says "Every browser needs Update" after each deploy. `17.1-RESULTS.md` says "Nothing in the app tells that today".
- **Where:**
  - `app/src/store/db.js:14`: the last bump was to 12, on 2026-12-16.
  - `app/src/store/repository.js:379`: the sync row is rebuilt from a fixed field list.
  - `app/src/offline/newBuild.js`: no tab reloads by itself, so old windows stay.
- **How I know:** read, plus git history. The `pulled` mark (2026-12-20) and the `added` mark (2026-12-25) changed what a `syncMeta` row means with no version bump. I did not run an old build.
- **Sequence:**
  1. A window from before `cd9df957` is still open.
  2. Mark presses Update in a second window and imports a file there.
  3. The old window hears the save, runs its own sync, counts the added records as new, and sends the file's old bodies.
  4. The store takes them as clashes over newer work. The newer work is kept as copies, but the stored record is the old one.
- **Smallest fix:** bump `DB_VERSION` in every release that changes what a `syncMeta`, `syncState` or draft row means, starting with Phase 18's first release. The step-aside reload already exists and is tested (`db.js:136-148`). Hold the rule with a test, not prose.

### 3. MEDIUM, structure. The draft and window code is larger than its job, and its cleanup step was never planned

- **Status:** an incomplete fix from the plan. Step 5 said "delete the cross-window code it makes unnecessary in a later step". `17.1-09-SUMMARY.md:38` says that step "is not planned".
- **Where:** `app/src/ui/editingPlace.js`, `useEditingPlace.jsx`, `openPens.js` and `useKeptDraft.js`.
- **What I counted:**
  - 1,924 lines in the four files.
  - 32 `useRef` calls in `useKeptDraft.js` alone, plus the draft writer's 13 refs, plus 8 module-level variables in the editing place.
  - Seven families of Web Lock names and three channels.
  - Five effects in `useKeptDraft.js` with a dependency left out by hand.
  - Every failure opens: no answer in 1 s is read as "this window has it".
- **Still in use though the one-window gate covers the same ground:** `claimDraft`, `olderWindowHas`, `markNewWindow`.
- **Inventory:** `.planning/state-machines/INVENTORY.md` has no entry for the editing place. Its kept-draft entry (line 27) describes the code of 2026-11-22.
- **Harm:** none shown. The risk is the next change. Sign-out is a new act in this cluster: it must put forms away, flush drafts and then delete them.
- **Smallest fix:**
  - Before Phase 18 is planned, bring the inventory up to date for these four files: states, writers, combinations that must not happen.
  - Have sign-out enter only through `takeOver` and `flushAllKeptDrafts`, with no new ref.
  - Plan the removal once finding 2's bump makes its first condition true by mechanism.

### 4. LOW. One send that always fails holds back every change in it and after it

- **Status:** new.
- **Where:** `app/src/central/sync.js:366-377` (a failed request ends the run) and `app/worker/api.js:139-145` (every exception becomes a bare 500, with no log line).
- **Sequence (ran):** two recipes edited, with a 500 for any send that carries the first.
  - Three runs all ended `failed`.
  - The unrelated edit never reached the store.
  - Nothing was listed under To look at.
- **Limit of the evidence:** I found no input that makes the real Worker fail this way. The harm would come from a future Worker fault, and Phase 18 changes the send path.
- **Smallest fix:** log the error's name in `handleApi` (no body, no email). After a send fails three times, try the later sends in that run.

### 5. LOW. A Save and the removal of its draft are two transactions

- **Status:** known and still open (fault 12; Mark has not answered it).
- **Where:** `app/src/ui/useVersionPen.js:231-240` and `app/src/ui/useBatchRecording.js:455, 494`.
- **Read only.** Since 17.1 it no longer needs a crash: a form put away while its Save is out skips `discardDraft` on purpose. The saved record and its draft then both exist, and the draft offers the same words to save again.
- **Smallest fix:** delete the draft in the Save's own transaction, as `createRecipeWithVersion` already does (`repository.js:688-715`).

### 6. LOW. An older build under a newer database says "Try reloading" and offers no Update

- **Status:** new.
- **Where:** `app/src/main.jsx:56-67`.
- **Ran the store half:** the repository rejects with `VersionError`. The page half is read: the Update control lives in the Shell, which never mounts.
- **Reach:** a Shift-reload in one tab beside a normal tab. Reloading does not help; closing every tab does.
- **Smallest fix:** on `VersionError`, say to close the other Sprinkles tabs and open it again.

### 7. LOW. Migrations run before the upload, with no way back

- **Status:** new.
- **Where:** `app/scripts/deploy.mjs:453-464`.
- **Read only.** If `wrangler deploy` fails after a migration that raises the data version, the old Worker answers 503 to every device until a deploy succeeds. Work stays safe on the devices.
- **Smallest fix:** say so in the deploy's failure line, with the one command to run next.

### 8. LOW, unverified. Request logging is on at full sampling while the code says the Worker logs nothing

- **Status:** new.
- **Where:** `app/wrangler.jsonc:17`, against the header of `app/worker/index.js` and the policy page, which names only the sign-in record.
- I could not read what Cloudflare keeps for each request without asking Cloudflare.
- **Smallest fix:** read it once in the dashboard, then either turn sampling off or add a sentence to the policy page.

### 9. LOW. The release check reads its scripts from `.planning/quick` and `.planning/phases`

- **Status:** new.
- **Where:** `app/scripts/release-checks.mjs`.
- Archiving a phase folder would make the gate refuse. It fails closed, so no harm; it only surprises.

## Phase 18

**Can the architecture carry it?** The central side can, with one migration. The device side cannot as it stands, for four structural reasons:

- `app/src/store/repository.js:1721` opens the database `sprinkles` when the module loads. 21 modules import that one object, so "which database" cannot be chosen after boot without changing all of them.
- Every lock and channel name is per site, not per database (`sprinkles-sync`, `sprinkles-edit`, `sprinkles-store` and the rest). Two windows on two people's databases would share them.
- The app has no storage outside that one database (no `localStorage` anywhere). "Signed out. The copy was removed" (D-07) has nowhere to live once the copy is gone.
- Nothing removes an old-build window (finding 2).

**What is riskier than the context says**

1. **An owner and a database of its own for the existing copy.**
   - IndexedDB cannot rename. A move is a copy across two databases that is not atomic, doubles the storage for a moment, and leaves any old-build window writing to the old one.
   - "Never lose a record, a waiting change or a draft" is far easier to keep by leaving Mark's copy where it is and stamping it with its owner.
   - A separate database is needed only so a second person can use the browser while the first copy is kept. That is roadmap decision 14, which the context puts out of scope.
   - I disagree with carrying "a separate local database for each person" into this phase.
   - Nothing proves that an unowned copy belongs to whoever signs in first after the update. A browser Mark opens weeks later claims for whoever is signed in then. The claim needs a rule. For example, the Worker confirms that some of the device's own non-seed record ids exist for that maker.
2. **"An owner in every answer" is too late for a send.** By the time the answer names the maker, `POST /api/changes` has written. The owner must travel in the request.
3. **A random key for each change.** I disagree with this choice.
   - The content key gives two things for free. A retry needs no stored state. And a key can never be reused with another body.
   - Ran on the fake central (it decides with the real `merge.js`; the Worker's repeat rule is `app/worker/changes.js:300-308`):
     - A retry under a new key, after another browser wrote in between, is a clash. The store goes back to the older body and the newer one becomes a kept copy.
     - A key reused with a different body is answered "applied" from the log, and that body is never stored.
   - Today `markSent` stores the key (`repository.js:1376-1386`) and nothing reads it back.
   - Smaller and safer: keep the content hash and add the browser id from D-11 (64 + 1 + 36 characters, under the Worker's 128). It closes the same bug, needs no stored key, and keeps the body tied to the key.
4. **Signing out with no connection.**
   - The Access sign-in can only be ended with a request. Offline, the app can only remember that Sign out was pressed. Whether the cookie can be cleared from the page is unverified.
   - Until that request goes out, "Sign in" on the panel may pass straight through and show the kept copy. The panel's words must not claim more than is true.
   - Remove copy by deleting the database has a race. The other windows flush drafts into it, reload, and re-create it empty. With the sign-in still live they can then start a first copy.
   - One clearing transaction that also writes the signed-out mark is atomic and has no such race.
   - The count on the button should be taken again inside that transaction, as Import does (`repository.js:1005`), and refuse if it grew.
5. **A browser id with every change.**
   - `app/worker/migrations/0002_sync.sql` records that an `ALTER` cannot pass `central-scan.test.js`, so new columns need a decision.
   - "Updated from Safari on iPad" needs the last writer of a record, which no table holds today.
   - If a browser reports itself on each check, every pull becomes a write. That write must not move the maker's `seq`, or every check looks like a change to every other device.
6. **The proof.** The busiest of 7 normal days is not the worst case. A send at the caps is up to 100 clears, two statements each, in one batch. I did not check that against the free plan's per-request limits.

**Settle or change first**

1. Bump `DB_VERSION` in release 1, and refuse old builds at the API with the existing 426 path. Old windows then update, and do not sync beside new ones.
2. Store identity (owner plus store id), pinned on the device, sent in the request, and checked before any write. This closes fault 9 and finding 1 together.
3. Stamp the existing copy in place. Move no data.
4. Change key as content hash plus browser id. If Mark keeps "random", the Worker must refuse a repeated key whose body differs.
5. Remove copy as one transaction, and a decision on where the signed-out mark lives.
6. The inventory update of finding 3.
7. New ladder cases: a lost answer with another browser's write in between, a store that is not the device's own, and sign-out during a run.

## Checked and found sound

- **Central store:** seq and rev ordering; the whole-batch rollback by the op row's read-back; the maker bound into every statement.
- **Merge rules:** `app/worker/merge.js` and `app/src/domain/merge.js` are byte-identical, as are the two `canonical.js` files (ran `diff`).
- **Sign-in check:** RS256 only; issuer and audience required; an empty audience refused; identity from the verified token only.
- **Cross-site writes:** a POST must be JSON and no CORS header is sent, so another site cannot write.
- **Network client:** never follows a redirect, never throws, checks every answer's shape.
- **Device transactions:** first copy is one transaction; every guarded write checks `expected` inside its own transaction; Import only adds, and checks inside its transaction.
- **Service worker:** caches no data; takes over only on the Update press; fails its install on a login page; leaves the sign-in return to the network.
- **Content-made change keys within one browser:** I looked for a way to send the same key for two different intents and found none that does harm.
- **JSON round trip:** 115 records built by the domain code (seeds, next versions, save-overs, new and completed batches) all survive it (ran). No guard enforces this at the write.
- **Deploy gates:** clean tree; origin equal; a release record keyed to the `app/` tree and the check scripts; a recheck before upload; the login proven from outside.
- **Draft writer:** deletes only the record it wrote itself.

## Not checked

- Mark's iPad and iPhone, real Safari, live Access, live D1, the live site.
- Any browser run of my own. The 40-minute release check was not run, and I ran no Playwright.
- The real Worker beyond the suite's workerd tests. My protocol probes used the fake central.
- An older build actually running beside this one.
- Cloudflare's free limits, and what its request logs keep.
- The large UI files outside the sync and draft cluster (`BatchRow.jsx`, `IngredientTable.jsx`, `Method.jsx`, `CreationPage.jsx`), print, and the domain maths.
- `transfer.js` beyond the parts sync uses.

## Files

Everything is in `/private/tmp/claude-501/s/005487959964/scratchpad/fable-review/`:

- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-review/suite.txt`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-review/lint.txt`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-review/probes/otherstore.probe.test.js`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-review/probes/headofline.probe.test.js`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-review/probes/keys.probe.test.js`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-review/probes/olderbuild.probe.test.js`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-review/probes/roundtrip.mjs`

The one untracked file in the repository, `.planning/canvas-generators/p18-capture.mjs`, is the designer's, not mine. I filed no rows on Mark's List.
