# Feature Research

**Domain:** A hosted, single-maker recipe app with offline-first sync: the app served from Cloudflare behind a login, a central Cloudflare-held store, and a full offline copy on every device (Mac browser, iPad Safari, iPhone Safari)
**Milestone:** v2.1 Central storage and hosting on Cloudflare (subsequent milestone; the recipe, version, batch, print and creation features already exist and are not re-researched)
**Researched:** 2026-11-28
**Confidence:** MEDIUM overall. HIGH on what the code and the Cloudflare limits pages say (fetched 2026-11-28). MEDIUM on how comparable apps behave (vendor docs and help pages, no hands-on use). LOW where marked: Zero Trust free-plan seat count (not on a Cloudflare docs page I could fetch), Access behaviour inside an iPad Home Screen app (needs a hardware test), and anything about Notion/Dropbox-style conflict behaviour (secondary sources).

Decided by Mark on 2026-11-28 and not reopened here: Cloudflare on his existing free account; fixed address built from main; a login, one maker now, invited people later; every device keeps its own copy and works fully offline; the central store starts fresh from the seed with no migration. Open and laid out below, not decided: what happens when two devices change the same record while offline.

## Findings that change the plan

These came out of reading the code against the question, and each one changes what a phase has to contain.

1. **The hosted address is a new browser origin, so "data already on a device" is not on the new origin at all.** Today's copies live in IndexedDB under the LAN address served by vite preview. IndexedDB is per origin, so the hosted address starts with an empty database on every device. The "first sync with data already on the device" problem mostly dissolves: the first sign-in pulls the central store (which holds the seed) into an empty local database. The old LAN copies stay where they are until Mark exports from them. Export and Import (transfer.js) are the whole bridge. This also means every Home Screen icon and bookmark on the old address has to be replaced. (HIGH, follows from origin rules and the code; Mark's "no migration" decision fits it.)
2. **A device that signs in already holds data in a few real cases** (signed out and kept the copy, evicted and re-signed-in, imported before the first pull finished, a second user on a shared device). Those need explicit rules, not a silent merge or wipe. See "First sign-in and first sync".
3. **Most of this app's data cannot conflict.** Ids are UUIDs made on the device (domain/id.js), the Sheet code is derived from the version id (domain/sheetCode.js), nothing deletes a recipe, version or batch (repository.js has no delete for them; only drafts delete), import "never deletes" (transfer.js), and a version is immutable once it has a batch or a child. So new recipes, new versions and new batches from two devices simply union. Real conflicts exist for only four shapes: the recipe record, a first version still editable, a batch being completed (tasting added), and a first version edited on one device while another device records a batch on it. That is why the open decision is cheap to carry out either way for this data shape.
4. **Safari can delete an offline copy.** WebKit deletes all script-writable storage (IndexedDB, service worker registrations and caches) for a site after seven days of Safari use without interaction, but exempts Home Screen web apps. A bookmark in a Safari tab is therefore the weak case for "works offline" on the iPad, iPhone and Mac Safari. Anything already sent to the central store survives; only changes still waiting to send are at risk. (HIGH: webkit.org/tracking-prevention.)
5. **Safari has no background sync that this plan can rely on.** Sync can only run while the app is open (on open, on coming back online, on returning to the tab, after a save, and on a button). A change made offline and never followed by another open stays waiting. The "waiting to send" count is therefore the most important thing the sync state shows. (MEDIUM: MDN marks Background Sync as limited availability and not Baseline; Safari's exact status was not in the page text I could read.)
6. **The Access login and a service worker interact badly if nothing handles it.** An expired Access session turns a fetch into a redirect to the login page; community reports show service workers caching that redirect, manifests failing without credentials, and the service worker script itself failing to update. Sync must tell "signed out" apart from "offline" and "server error", and the shell must never cache a login redirect. (MEDIUM: Cloudflare CORS page plus GitHub and community reports; none is an official statement about service workers.)
7. **upgradeStores in db.js drops and recreates stores below version 10.** That was right with no live data. Once a device can hold changes not yet sent, a shape change that resets local stores destroys them. From v2.1 on, a local reset is only safe after "send everything, then re-pull". (HIGH, from the code.)
8. **Workers preview URLs are public unless protected.** A Workers Builds branch other than main creates a preview with its own workers.dev URL; turning off the workers.dev route does not turn off preview URLs. The data API must check the Access token itself, not rely on the gate in front. (HIGH: developers.cloudflare.com workers-dev page.)

## How comparable apps behave (what makers expect)

| App | Sync trigger | Conflict behaviour | Confidence |
|-----|--------------|--------------------|------------|
| Paprika (recipe manager with its own cloud) | Three modes: automatic (every 5 minutes on any network, on start, and after a change) or manual with a sync button. Same account on every device; the usual failure is being signed into different accounts | Not documented; search found no official conflict rule | MEDIUM (Paprika Android guide, via search) |
| Joplin (notes, own or third-party sync) | Fixed interval of a few minutes, or manual | Copies the local note into a "Conflicts" notebook and downloads the remote one; the person compares and merges by hand. Joplin's own page says to sync before editing on another device | MEDIUM-HIGH (joplinapp.org/help/apps/conflict/) |
| Notion (offline mode) | Syncs on reconnect | Text edits merge; structured properties can be overwritten, "(Conflict)" duplicates appear in some cases | LOW (third-party write-ups only; no official page found) |
| Dropbox-style file sync | On change | Keeps both, names the second "conflicted copy" | LOW (general knowledge, not re-checked) |

What this says for Sprinkles: makers of single-user apps expect (a) it just syncs and shows it did, (b) a visible manual "sync now", (c) nothing lost when it cannot tell which side is right. Joplin's keep-both-and-name-it pattern is the closest precedent for the "keep both and say so" option. None of these is a competitor in the ice cream domain; the comparison is only about sync behaviour.

## Behaviour by topic (what is expected, and what Sprinkles should do)

### 1. First sign-in on a new device

Expected: open the address, sign in once, see the app with your things in it, and be told when it is ready to work without a connection.

- Access shows its own login page, hosted at the team domain, not styled as Sprinkles. One-time PIN by email is the simplest login for one maker: the PIN lasts 10 minutes, works once, and a mail scanner that opens links can burn it ("already used", request another). Add Mark's email as an explicit Allow rule; Cloudflare's docs warn that "Login Methods = One-time PIN" as the only include rule lets in anyone who can receive email. (HIGH: developers.cloudflare.com one-time-pin and policies/access pages.)
- Setting up Zero Trust asks for payment details even on the Free plan (the page says you are not charged). The seat count for the Free plan (commonly stated as 50 users) was found only on a Cloudflare product page's text and third-party summaries: LOW, verify in the dashboard. One maker is far inside it either way.
- After login the app has no local data. It must show a short "Getting your copy" state while it pulls (a few hundred rows at most: 111 library entries plus seed tables and recipes), and must say clearly when it is done: "Ready to use without a connection". Until then the app does not claim to work offline.
- Session length: Access allows 15 minutes to one month for the global session and an application session from immediate to one month (default 24 hours). Choose the long end for one maker, so re-login is a monthly event. When it expires while offline nothing breaks: the app opens from its own cache; only sending pauses (see sync state).
- iPad/iPhone: adding to the Home Screen creates a separate storage container. Safari 17.2 and later copies cookies (so the Access session carries over) but copies no IndexedDB, local storage or caches, so a new Home Screen icon is a new device that does its own first pull. Keep the login in a cookie only, as Apple's WWDC23 session recommends. (HIGH: webkit.org Safari 17.2 post; Apple WWDC23 "What's new in web apps".) Whether the Access login flow completes inside a standalone Home Screen app (the login page is outside the app's scope) is not verified: needs an iPad hardware check, LOW.

### 2. First sync, and what happens to data already on a device when the central store starts fresh

Central starts fresh from the seed (decided). Rules for a device that signs in:

| Situation | What the maker should see | Rule |
|-----------|---------------------------|------|
| New origin, empty local database (the normal case for every device) | "Getting your copy", then ready | Pull everything; the seed arrives from the central store. Do not run the local seed first on a signed-in device |
| Old LAN-address copy with recipes in it | Nothing changes there; the hosted app starts empty | Export there, Import on the hosted app; the imported rows become waiting changes and send like any other |
| Local data exists, central is empty (for example the first device after an import) | "N things on this device are not on the server yet", sends them | Treat as own data; send. Identical seeded rows (same ids and content) are not changes |
| Local data and central data both exist | Union by id; same id with different content goes to the conflict rule | Same behaviour as the existing importStore ("file wins per id, local rows the file lacks stay, never deletes"), but decided by the conflict rule, not by "file wins" |
| Local copy belongs to a different signed-in person (invited people later) | "This copy on this device belongs to someone else" with Export and Remove, no merge | Tag the local database with the owner id at first pull; refuse a cross-user merge. Cheap now, painful to add later |

Seeded records must have identical ids and content on the central store and on every device (they already have fixed ids: data/seed-recipes.js, data/seed-sheet-codes.js, seedTables.js). The seeded Olive Oil recipe and its seeded 2 Aug batch are rows like any other.

### 3. Showing sync state (synced, pending, offline, failed) without colour alone

Expected: a small always-present indicator that says what is true now, with a last-synced time, and a way to try again.

| State | Words (candidates; labels belong to the design pass under the plain-words rule) | Shape cue | Announce |
|-------|-------------------------------------------------------|-----------|----------|
| Up to date | "Up to date, 14:02" | check mark | polite, only on change into it |
| Waiting to send | "3 changes waiting to send" (count, never just a dot) | open circle with number | none per change; polite when sending starts |
| Sending / getting | "Sending..." | progress mark | none |
| Offline | "Offline. Changes are kept here." | slash or cloud-off mark | polite on change |
| Failed | "Couldn't send 3 changes. Try again." with a button | triangle or cross | assertive, once per failure run |
| Sign in needed | "Sign in again to send 3 changes" with a link | key or person mark | assertive, once |

- Rules from UX-01 apply: not colour alone, keyboard reachable, WCAG 2.2 AA. useAnnouncer.js already exists for status announcements; reuse it. Every link and button goes through the existing ui components (tabindex-scan rule).
- "Up to date" must only show when the outbox is empty and the last pull succeeded. Never show a green-equivalent while changes wait.
- Show the state in the app chrome only; never on the printed Sheet or the printed logs.
- Offline is a normal state, not an error: no alarming copy, no modal, no blocked work.
- Distinguishing the states needs the client to tell apart: fetch rejected (offline), a redirect to the Access login or an opaque/CORS failure (signed out), a 4xx/5xx from the API (server problem). Use `redirect: 'manual'` and treat an opaque redirect as "sign in needed". (MEDIUM.)

### 4. Conflict handling as the maker experiences it

See "Open decision" below. What the maker should experience either way: it never happens in the middle of work, nothing authored disappears without a trace, and when it happens the app says which thing, which device, and when, in plain words.

### 5. Signing out and a lost device

Expected: "Sign out" on a device, and a way to cut off a stolen or lost one.

- **Sign out on a device.** Offer three plain choices when changes are waiting: send first, sign out and keep this copy, sign out and remove this copy (warns that the waiting changes are lost). With nothing waiting: sign out, keeping or removing. Ending the server session means going to Access's logout path (/cdn-cgi/access/logout on the app domain or the team domain); it revokes the session across all apps and issued tokens stop being accepted within 20 to 30 seconds. (HIGH: session-management page.) Signing out offline cannot end the server session; say so, and still offer removing the local copy.
- **Lost device.** In Zero Trust the owner revokes the user's sessions (Team and Resources, Users, revoke), after which that person cannot log in for up to a minute. For a single maker that signs Mark out everywhere, which is acceptable and should be stated in the policy. (HIGH, same page.)
- **What neither does:** the lost device's local copy stays on it. The offline copy opens without the server, so the login protects the server, not the copy. The honest protection is the device passcode and Find My erase; say so in the policy. A server-triggered wipe cannot work because a revoked device is blocked before it can be told to wipe.
- An in-app device list ("iPad, last sent 27 Nov") would help Mark know what to revoke; deferred (see differentiators).

### 6. Opening offline from a Home Screen icon or bookmark

- A service worker caches the built shell so every route (the app uses react-router) loads offline, with navigations falling back to the cached index page. Manifest with display standalone, icons and an Apple touch icon make the icon behave as an app on iPadOS and iPhone.
- Home Screen app and Safari tab are separate storage containers with separate copies and separate first pulls. Bookmark use is subject to the seven-day eviction above. Recommend installing to the Home Screen on the iPad and iPhone, "Add to Dock" on Mac Safari, and ask for persistent storage (`navigator.storage.persist()`); WebKit decides by heuristic, one factor being Home Screen installation, and persistent origins are not evicted. Whether persist() also overrides the seven-day rule is not stated in the docs I read: LOW.
- If the Access gate covers the whole origin, the service worker script and the manifest are also behind it. The manifest link needs `crossorigin="use-credentials"` (the common fix in community reports). A service worker script cannot follow a redirect, so an expired session blocks service worker updates until the next login. Cheaper alternative, to raise with Mark: gate the data API and the sign-in route, leave the static shell public (it holds the app code and the seed library, no private recipe data). That conflicts with "a login guards the hosted app" read literally, so it is Mark's call; the recommendation is the whole-origin gate first, with the service worker passing redirected navigations through uncached.
- Static asset requests are free and unlimited on Workers; send only API paths to the Worker (run_worker_first with an array of patterns) so the 100,000 requests a day cap on the Free plan is never touched by page loads. (HIGH: static-assets billing and platform limits pages.)

### 7. Updates to the app while offline copies exist

Expected: updates arrive without surprise; old data keeps working.

- The deploy is a new build from main. Devices hold the old shell until they come online and the service worker finds the new one. The app should say "A new version is ready" with a Reload button, and apply it when the maker chooses or at next launch, never by reloading under an open pen, creation draft or batch record. (Kept drafts survive a reload, but a surprise reload is still the wrong behaviour.)
- Two contracts have to be versioned: the local database shape (DB_VERSION, today 10) and the sync protocol. A client sends its schema version; the server answers "update needed" to an old one instead of misreading its changes. An old tab and a new tab on one device already have handling in db.js (onBlocked, the newer-version-wants-the-database case, WR-08); reuse it.
- A local shape change must carry waiting changes across (migrate in place) or send them first. The drop-and-recreate in upgradeStores is no longer safe (finding 7).
- Free build budget: Workers Builds gives 3,000 build minutes a month and one concurrent build on the Free plan. (HIGH.) A push to main builds and, if set to deploy, becomes the active deployment; builds from other branches create previews.

### 8. Export and import alongside sync

- Export stays a first-class action, always from the local copy, works offline, and is the "take a copy first" step Mark named. Add "last sent" to the export panel so the maker knows how current the file is relative to the server.
- Import today replaces rows by id and keeps other local rows, one transaction, refused while a kept draft exists. With sync, an import is a batch of changes that sends. That is safe because import never deletes, which means no deletions propagate. Keep it that way; do not add an "import and replace everything" that would need tombstones (anti-feature below).
- An import over a different recipe with the same id is a conflict under the open decision, not a silent file-wins. importStore's "the file wins" must be reconciled with the chosen rule, and its warning about library entries ("importAll replaces a local library entry with the imported one without asking", PROJECT.md) matters more once the library is central.
- Drafts stay on the device and are not exported (FILE_STORES in repository.js excludes them). Keep it that way and say so in the policy.
- The central store is not a backup against mistakes by itself: a bad edit syncs everywhere. D1 Time Travel restores a database to any minute in the last 7 days on the Free plan (30 days on Paid), is always on, and restores destructively in place with an undo bookmark. (HIGH: developers.cloudflare.com/d1/reference/time-travel/; the D1 overview page says 30 days, which is the Paid figure.) Regular Export files remain Mark's own copy.

### 9. What a plain-words privacy and network policy must say (TRUST-01)

TRUST-01 requires a stated policy before the app uses a network. It should be one short page in the app, readable at the sign-in and in the app, in the app's plain-words style, covering:

1. **What leaves the device:** recipes, versions, batches, tastings, notes, and the library, after you sign in; your sign-in email. Nothing is sent before you sign in.
2. **What stays on the device:** unsaved drafts; the Export files you make; the local copy itself.
3. **Where it goes and who can see it:** the Cloudflare account Mark owns (the app host, the database, the sign-in service). Cloudflare can see traffic metadata as the host. Only people on the allowed list can sign in; each person's records are their own (until a sharing feature exists, which this milestone does not build).
4. **When the app connects:** on open, after a change, when the connection returns, when you press send, and for app updates; never while offline; no timers while closed.
5. **What it does not do:** no analytics, no advertising, no tracking, no third-party fonts or scripts (the app has no external URLs today; fonts are bundled), no sending to an AI service (TRUST-01's rule for external model calls still holds: a separate policy first).
6. **How long it is kept:** until Mark removes it; 7-day point-in-time restore on the database; how to delete everything (a documented action, not a promise).
7. **This device:** the offline copy is readable by anyone who unlocks the device and opens the app; sign out and remove copy; what to do about a lost device (revoke in Zero Trust).
8. **Changes to the policy:** where the date is and what counts as a change; any new network use needs a policy change first.

Do not write a legal-sounding policy; it is a promise Mark can keep. (MEDIUM: derived from TRUST-01, the code, and Cloudflare's documented behaviour. Cloudflare's own retention for Access logs (24 hours on Free) is from third-party summaries only: LOW.)

## Open decision: two devices change the same record while offline

**Not decided. Mark decides after this research.** Laid out for this app's data, with a recommendation.

### Where a conflict can happen in this data

| Record | How it is written | Conflict possible? | Notes |
|--------|-------------------|--------------------|-------|
| Recipe (name, description) | saveRecipe, rewritten whole | Yes, rare | Two devices rename or re-describe one recipe offline |
| Version, first, still editable | saveFirstVersionOver, with an expected-record check | Yes, rare | Same-record edit on two devices; the code already refuses a stale write between tabs (VersionChangedError: gone, has-batch, changed) |
| Version, once it has a batch or child | immutable | No | Never rewritten |
| Version created on one device | createVersion, new UUID | No | Union |
| Batch created | createBatch, new UUID | No | Union |
| Batch completed (tasting added) | saveBatch rewrites the whole record | Yes, rare | Two devices complete the same batch; each adds a tasting. Under "latest wins" one tasting is lost even though both are additive |
| Cross-record: first version edited on device A, a batch recorded on it from device B | invariant "immutable once it has a batch" | Yes, rare | Neither record is overwritten; the edit would alter a version a batch cites. The batch holds its own snapshot, so no figure moves, but the rule is broken |
| Library and seed tables (machines, styles, scales, problems) | read-only in the app today | No | Changes come from a deploy, not a device. Merged scales and problems must still satisfy catalogConflicts (the four-core-scale rule) |
| Sheet code | derived from version id, stored | No in practice | 40-bit hash; the central store should still reject a duplicate code rather than trust it (sheetCodeProblems exists) |
| Drafts | device-local | Not synced | |
| Delete vs edit | no delete exists for recipes, versions, batches | No | No tombstones needed; keep it so |

For one maker and three devices, a true conflict needs Mark to change the same recipe or first version on two devices without a sync between. It is rare; the question is what a rare event costs.

### Options and their real cost

| Option | What the maker sees | Cost to build | Cost when it happens | Risk |
|--------|---------------------|---------------|----------------------|------|
| A. Latest save wins, per record | Nothing, unless told | LOW: a revision number on each record and a rule. Should compare server receive order, not device clocks (the iPad clock can be wrong, and an edit made Monday and sent Thursday would overwrite a Tuesday edit made online) | Silent loss of one side's authored words or one tasting | Highest harm for the least work; also needs the has-batch guard, or an offline edit can rewrite a version that now has a batch |
| A2. Latest wins and tell the maker ("The iPad's change to X replaced the Mac's from 27 Nov") with the replaced copy kept in a log for some days | A one-line notice and an undo | MEDIUM: a small local history of replaced records | Recoverable if noticed | Notice can be missed; the history is another store to carry |
| B. Keep both and say so | A "Needs a look" item naming the record, the two devices and times; both copies exist | MEDIUM-HIGH: conflict detection by base revision; a place to keep the second copy; a screen listing them; resolve action (keep this one, keep that one, keep both) | A small decision, shown where Mark will see it, no data lost | More UI to design and test; a conflict that is ignored leaves two records |
| B-versions. Keep both, using the app's own model: a conflicting edit to a first version is kept as a sibling version from the same parent, named for its device and date; a conflicting recipe rename keeps one name and shows the other as a note; two tastings on one batch both stay | Familiar objects, no new "conflict" concept | MEDIUM: reuses lineage and versions; the batch tasting case becomes a union of tasting entries | Mark sees an extra version he can keep or ignore | The sibling needs a new id and so a new Sheet code (fine: derived from id) |
| C. Field-level or text merge (three-way, CRDT such as Automerge or Yjs) | Edits merge automatically | HIGH: new dependency, a sync format that is not plain rows, history growth | Rarely visible | Overbuilt: a handful of fields, one writer, rare conflicts; prose merges badly without a person |
| D. Prevent: lock a record while another device edits it | n/a | Cannot work offline | n/a | Rejected: offline means no lock server |

### Recommendation (not a decision)

Use B-versions with these rules:

- Create-only things union with no conflict (new recipes, versions, batches; tastings merged as a union by id inside a batch).
- Detect a conflict by a revision number the edit started from (a "base revision"). Identical content on both sides is not a conflict (seeded rows).
- For a conflict on a first version or a recipe, keep the server's current record in place and keep the other device's edit as a sibling version or a note, with a plain line naming the device and day. Never overwrite the older one without keeping it.
- A first version that has since gained a batch or child on the server is frozen; an offline edit to it lands as a sibling version.
- Why not A: the data is the maker's authored recipe words and tasting notes, the thing the core value says must be recoverable ("get back a record of what happened that the next version can cite"). Silent loss is the one outcome the product cannot afford, and the engineering saved by A is small because the has-batch guard and revision numbers are needed anyway.
- Choose A2 instead if Mark would rather see nothing new on screen this milestone: it is the cheapest honest option, provided the notice and the retained copy ship with it.

## Feature Landscape

### Table Stakes (a maker would call the app broken without these)

| # | Feature | Why Expected | Complexity | Notes / dependency on existing |
|---|---------|--------------|------------|--------------------------------|
| T1 | Hosted app at one fixed HTTPS address, built from main | The reason for the milestone: one place to find it | LOW-MEDIUM | Workers with static assets (SPA fallback) plus Workers Builds on main; 3,000 free build minutes; decide workers.dev address or a custom domain (a custom domain needs a domain on Cloudflare: unverified whether Mark has one). Vite build already produces the bundle |
| T2 | Login gate on the hosted origin, an explicit allow list of one email | The decided login | LOW | Access with one-time PIN and an Allow rule on Mark's email; not "Login Methods" alone. Zero Trust onboarding asks for payment details on Free |
| T3 | The data API validates the Access token itself | Preview URLs and the workers.dev route can stay public; defence in depth is the documented pattern | LOW-MEDIUM | Check Cf-Access-Jwt-Assertion with the team domain's published keys (jose createRemoteJWKSet), audience tag; 403 otherwise |
| T4 | Owner id on every central record, and a local copy tagged with its owner | "Invited people later" cheaply; stops a cross-user merge | MEDIUM | Owner from the verified token's identity; added to the sync format from day one. Inviting later is adding an email to the Access policy; no in-app invite UI this milestone |
| T5 | First sign-in pull with a visible "Getting your copy" and a "Ready to use without a connection" moment | Without it the maker cannot tell whether offline will work | MEDIUM | Replaces seeding an empty local database on a signed-in device; central holds the seed |
| T6 | Offline shell: service worker precache, every route loads offline, never caches a login redirect | The decided offline requirement | MEDIUM-HIGH | Needs a service worker toolchain (a Vite PWA plugin or hand-written; stack research decides). Manifest with credentials, standalone display, icons |
| T7 | Local-first writes through the repository seam, with an outbox | Every save works offline and instantly, as today | HIGH | Repository stays the only path to idb; add a change log and revision numbers; sync is a separate module that reads and writes through the seam. Eight stores sync: recipes, versions, batches, library, machines, styles, scales, problems. Drafts do not |
| T8 | Sync triggers: on open, on coming back online, on returning to the tab, after a save (debounced), and a visible "send now" | No background sync in Safari | MEDIUM | online event, visibilitychange; no timers while hidden |
| T9 | Sync state display with five states, words plus shape, a count, last-sent time, live-region announcements | UX-01 forbids colour alone; trust depends on it | MEDIUM | Reuse useAnnouncer.js and ui components; chrome only, never printed |
| T10 | Safe failure: retries with backoff, plain error, nothing lost, never blocks work | Offline-first means failure is normal | MEDIUM | Idempotent pushes by record id and revision so a retry is safe; paged pulls (Free Workers: 10 ms CPU per request, 50 subrequests, D1: 50 queries per invocation: shape batches to fit; verify) |
| T11 | Conflict rule from the open decision, with no silent loss of authored records | Core value | MEDIUM-HIGH | See Open decision; the has-batch guard is needed under every option |
| T12 | Sign out with keep or remove choices and a warning about waiting changes | Shared or lent devices; policy promise | MEDIUM | Ends the Access session via the logout path; removing the copy clears the local stores |
| T13 | Lost-device procedure written down and tested once | The decided login is the cut-off | LOW | Zero Trust revoke; states plainly that the local copy stays on the device |
| T14 | App update prompt that never reloads mid-work; versioned database and sync protocol | An offline copy outlives the build that made it | MEDIUM-HIGH | Local shape changes migrate or send-first; server rejects an old client with "update needed"; reuse db.js blocked handling |
| T15 | Export from the local copy at all times; import merges by id and sends as changes | Mark's stated safety copy; the bridge from the old LAN copies | LOW-MEDIUM | transfer.js mostly as is; reconcile "file wins" with T11; keep "import never deletes" |
| T16 | Persistent storage request and an install hint for Safari tabs | Seven-day eviction of tab copies | LOW-MEDIUM | navigator.storage.persist() at a user action; text on the sync indicator when changes wait and the app is not installed |
| T17 | Central store seeded once from the seed data, not migrated | Decided | LOW-MEDIUM | Seed script with the same ids as the device seeds; D1 (SQLite) tables or similar; identical rows are not changes |
| T18 | Written privacy and network policy in the app, in plain words | TRUST-01 requires it before any network use | LOW (writing) MEDIUM (placing) | Ships before or with the first synced build; any later network use updates it first |
| T19 | Reconnect-after-expiry path: a "Sign in again" action that returns to where the maker was | Access sessions expire (up to one month) | MEDIUM | Top-level navigation to a gated route so Access redirects through login and back; waiting changes remain; not an iframe or fetch |
| T20 | Data stays within the free tier for one maker | Decided budget | LOW | Free limits (all fetched 2026-11-28): Workers 100,000 requests a day, 10 ms CPU; D1 5 million rows read and 100,000 written a day, 5 GB total, 500 MB a database; static asset requests free and unlimited. A few hundred syncs a day is far below these |

### Differentiators (set the app apart; not required)

| # | Feature | Value Proposition | Complexity | Notes |
|---|---------|-------------------|------------|-------|
| D1 | Keep-both conflict result shown in the app's own words and objects (sibling version, note) | Matches the product's lineage idea; nothing lost | MEDIUM | Only if Mark picks B; see Open decision |
| D2 | "Waiting to send" marker on the single record in the Notebook and the batch list | Shows exactly which work is not safe yet | LOW-MEDIUM | Needs a per-record pending flag from the outbox |
| D3 | "Replace this device's copy from the server" repair action, with an export prompt first | Recovers from a bad local state without a reinstall | MEDIUM | Only offered when nothing is waiting, or after Export |
| D4 | Device list with last-sent times and a device name | Tells Mark which device to revoke after a loss | MEDIUM | Needs a device id per install and a small table |
| D5 | Recent activity ("12 changes sent at 14:02, 2 received") | Makes sync trustworthy without a debugger | LOW-MEDIUM | From the outbox and pull log |
| D6 | "Send first" before sign-out, then sign out | Prevents the worst sign-out mistake | LOW | Part of T12 if cheap |
| D7 | Server-side periodic export (a dated JSON snapshot to a private store) | Backup beyond the 7-day Time Travel window | MEDIUM | R2 or a scheduled Worker; needs its own policy line and free-tier check |
| D8 | Sync drafts across devices | Start a recipe on the Mac, finish on the iPad | HIGH | Drafts are device-local by decision; defer |

### Anti-Features (commonly requested, often problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Silent whole-record "last write wins" with no notice | Simplest to build | Overwrites authored recipe words or a tasting with no trace; offline edits sent days later beat newer online edits | Option B-versions or A2 with notice; revision numbers |
| Auto-wipe the local copy on sign-out or revocation | "Secure a lost device" | A signed-out device may hold the only copy of waiting changes; a revoked device cannot be told anyway | Sign out with an explicit keep or remove choice; passcode and Find My |
| Silent first-sync merge or wipe of a device's existing data | Tidy first-run | The one moment a person can lose a recipe without knowing | Rules table above; Export first; owner tag |
| Import that replaces everything, central included | Familiar "restore" | Needs tombstones; one wrong file removes everything on every device | Import by id with no deletes; Time Travel for restores by the owner |
| Real-time collaboration or a CRDT library | "Proper" sync | One writer, three devices, rare conflicts; adds a dependency and a non-row format | Rows, revisions, a conflict rule |
| Own password system or own session store | "Invited people later" | Credentials, reset flow and breach duty for no gain | Access with email PIN now; add an identity provider later if people are invited |
| Auto-reload on a new version | Fast updates | Destroys an open pen, creation draft or batch record | "New version ready" with Reload |
| Colour-only or toast-only sync status | Looks clean | UX-01; toasts vanish; the maker misses "failed" | Persistent text plus shape plus announcement |
| Polling every few seconds | Feels live | Burns the free request cap for one maker with no benefit | Triggers listed in T8 |
| Third-party analytics, error reporters or CDN fonts | Insight | Breaks the network policy and TRUST-01 | Console, the local export, self-hosted assets |
| Syncing drafts | "Continue anywhere" | Half-finished state conflicts constantly | Drafts stay on the device |
| In-app invite and sharing UI this milestone | "Built for invited people" | Not requested; needs permissions model | Owner column plus Access allow list |

## Feature Dependencies

```
T2 login gate ──requires──> T1 hosted address
T3 API verifies token ──requires──> T2
T4 owner id ──requires──> T3 (identity from the verified token)
T5 first pull ──requires──> T17 central seed, T7 sync engine, T3
T6 offline shell ──requires──> T1; ──interacts──> T2 (login redirect must not be cached)
T7 local-first sync engine ──requires──> existing repository seam, revision numbers
T8 triggers ──requires──> T7
T9 sync state ──requires──> T7 (outbox count), T19 (signed-out detection), existing useAnnouncer
T10 safe failure ──requires──> T7 (idempotent changes)
T11 conflict rule ──requires──> T7 (base revisions); ──decided by──> Mark's open decision
T12 sign out ──requires──> T2, T7 (waiting count); D6 enhances it
T13 lost device ──requires──> T2
T14 update flow ──requires──> T6; ──constrains──> any local shape change (db.js upgradeStores)
T15 export/import ──requires──> existing transfer.js; ──reconciled with──> T11
T16 persist and install hint ──requires──> T6, T9
T18 policy ──requires──> decisions on T7 triggers, T4, T13 (it describes them); must ship before any network use
D1 keep-both ──requires──> T11 choice B
D3 repair ──requires──> T5, T15
D4 device list ──requires──> T7 device id, T4
D7 server snapshot ──enhances──> T15 and Time Travel
T11 option A ──conflicts──> core value unless the has-batch guard and a notice exist
Local shape reset (upgradeStores) ──conflicts──> T7 waiting changes
```

### Dependency Notes

- **T7 is the spine.** Everything user-visible (T5, T8, T9, T10, T11, T12) sits on the outbox, revision numbers and the pull cursor. It touches the repository seam, but db.js stays the only idb user, so sync belongs beside the seam, not inside the UI.
- **T18 depends on the sync design.** The policy describes what T7 sends and when; write it with the sync design, publish it with the first synced build.
- **T11 depends on a decision from Mark** but the work that is needed under every option (revision numbers, the has-batch guard, identical-content-is-not-a-conflict, union of create-only records) can be built first.
- **T14 and the existing reset-based migration conflict.** From the first synced build, local shape changes must preserve waiting changes.
- **Existing items this reuses:** repository.js (seam, transactions, saveFirstVersionOver and VersionChangedError), transfer.js (export and importStore, seed-table merge by id), seed.js and seedTables.js (ids and content to match centrally), db.js (blocked and newer-version handling), useAnnouncer.js, ui/Button, Checkbox, Radio, Select and the tabindex rules, tokens.css for any new indicator.

## MVP Definition

### Launch With (v2.1)

- [ ] T1, T2, T3: the hosted, gated app with a verifying API: the fixed address and the login Mark decided
- [ ] T17, T5, T7, T8, T10: central seed, first pull, local-first sync, triggers, safe failure
- [ ] T6, T16, T14: offline open, install hint, update flow that cannot lose waiting changes
- [ ] T9, T19: the sync state and the "Sign in again" path
- [ ] T11 with the has-batch guard and revision numbers (the option Mark picks decides the extra UI)
- [ ] T4: owner id in the sync format and on the local copy
- [ ] T12, T13: sign out choices and the lost-device procedure
- [ ] T15: export unchanged, import reconciled with the conflict rule
- [ ] T18: the plain-words policy, shipped with the first build that syncs
- [ ] T20: a check that usage stays inside free limits

### Add After Validation (v2.1.x)

- [ ] D2, D5: per-record waiting marker and recent activity; trigger: Mark asks "did that go?" in use
- [ ] D3: repair action; trigger: first bad local state
- [ ] D4: device list; trigger: a second person is invited or a device is lost
- [ ] D6: send-first at sign out if not already in T12

### Future Consideration (v3+)

- [ ] D7 server snapshots; trigger: the 7-day Time Travel window feels short
- [ ] D8 draft sync; defer (decided device-local)
- [ ] Invite and sharing UI, per-person libraries; needs a permissions design
- [ ] An app lock on the offline copy; needs its own decision

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| T7 local-first sync engine | HIGH | HIGH | P1 |
| T11 conflict rule without silent loss | HIGH | MEDIUM-HIGH | P1 |
| T6 offline shell | HIGH | MEDIUM-HIGH | P1 |
| T14 update flow and versioned shape | HIGH | MEDIUM-HIGH | P1 |
| T9 sync state | HIGH | MEDIUM | P1 |
| T5 first pull | HIGH | MEDIUM | P1 |
| T1, T2, T3 hosting, login, token check | HIGH | LOW-MEDIUM | P1 |
| T18 policy | HIGH (required by TRUST-01) | LOW-MEDIUM | P1 |
| T12, T13 sign out, lost device | MEDIUM-HIGH | MEDIUM, LOW | P1 |
| T15 export and import | HIGH | LOW-MEDIUM | P1 |
| T4 owner id | MEDIUM now, HIGH later | MEDIUM | P1 (cheap now, costly later) |
| T16 persist and install hint | MEDIUM-HIGH | LOW-MEDIUM | P1 |
| T19 sign in again | HIGH | MEDIUM | P1 |
| D2, D5 | MEDIUM | LOW-MEDIUM | P2 |
| D3, D4, D6 | MEDIUM | MEDIUM | P2 |
| D7, D8 | LOW-MEDIUM | MEDIUM-HIGH | P3 |

**Priority key:** P1 must have for the milestone; P2 add when possible; P3 future.

## What to check on hardware or in the dashboard before relying on it

| Item | Why | Confidence now |
|------|-----|----------------|
| The Access login completes inside an iPad Home Screen app and returns to the app | The login page is outside the app's scope; Apple says out-of-scope navigation opens in an in-app browser | LOW |
| A signed-out fetch from the service worker arrives as an opaque redirect that can be told apart from offline | The state display depends on it | MEDIUM |
| Service worker update succeeds (or fails cleanly) when the Access session has expired | Community reports of failure | MEDIUM |
| Zero Trust Free plan seats and what the dashboard asks for at sign-up | Seat count seen only on a product page's text and third-party summaries | LOW |
| D1: whether a batch of statements counts as one of the 50 queries per invocation; rows read counted by rows scanned | Shapes the first-pull size; irrelevant to daily limits at this scale | MEDIUM |
| Safari: Background Sync absent, persist() effect on the seven-day rule, Add to Dock on Mac Safari | MDN page text lacked the compatibility table; WebKit pages are silent on persist and the seven-day rule | LOW-MEDIUM |
| A custom domain, or a workers.dev address | Fixed address and Access both work on either per Cloudflare's pages; whether Mark has a domain on Cloudflare is unknown | MEDIUM |
| Whether Preview URLs are protected for the Worker in his account | Public by default unless Access covers them | HIGH that it needs checking |

## Sources

HIGH (Cloudflare and WebKit documentation, fetched 2026-11-28):

- Workers platform limits (Free: 100,000 requests a day, 10 ms CPU, 50 subrequests): https://developers.cloudflare.com/workers/platform/limits/
- Workers static assets (SPA fallback, run_worker_first): https://developers.cloudflare.com/workers/static-assets/ ; billing (asset requests free and unlimited): https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
- D1 pricing (Free: 5 million rows read, 100,000 rows written a day, 5 GB): https://developers.cloudflare.com/d1/platform/pricing/ ; limits (500 MB a database, 50 queries per invocation): https://developers.cloudflare.com/d1/platform/limits/ ; Time Travel (7 days Free, 30 days Paid): https://developers.cloudflare.com/d1/reference/time-travel/ ; read replication and sessions: https://developers.cloudflare.com/d1/best-practices/read-replication/
- Workers Builds limits (Free: 3,000 build minutes a month, one concurrent build): https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/ ; branch behaviour: https://developers.cloudflare.com/workers/ci-cd/builds/
- Access policies and one-time PIN: https://developers.cloudflare.com/cloudflare-one/policies/access/ ; https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/
- Access session management, revoke, logout: https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/session-management/
- Validating the Access JWT in a Worker: https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/
- Access and CORS for fetch: https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/cors/
- workers.dev, preview URLs and Access: https://developers.cloudflare.com/workers/configuration/routing/workers-dev/
- Zero Trust sign-up requires payment details on Free: https://developers.cloudflare.com/cloudflare-one/setup/
- WebKit tracking prevention (seven days, Home Screen apps exempt): https://webkit.org/tracking-prevention/ ; storage policy and persist heuristics: https://webkit.org/blog/14403/updates-to-storage-policy/ ; Safari 17.2 cookie copy to Home Screen apps and no other storage: https://webkit.org/blog/14787/webkit-features-in-safari-17-2/ ; Apple WWDC23 "What's new in web apps": https://developer.apple.com/videos/play/wwdc2023/10120/
- Joplin conflicts: https://joplinapp.org/help/apps/conflict/
- MDN Storage quotas and eviction: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria ; Background Synchronization (limited availability): https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API

MEDIUM (community reports and vendor help pages, via search):

- Access with PWA manifests and service workers: Cloudflare Community "Cloudflare access manifest.json issues" https://community.cloudflare.com/t/cloudflare-access-manifest-json-issues/228716 ; GitHub nocoo/giraffe PR 147, tkgstrator/rialto PR 557, angular/angular issue 36068
- Paprika sync modes: Paprika Android guide https://www.paprikaapp.com/help/v3/android/ ; support article on devices not syncing https://paprikaapp.zendesk.com/hc/en-us/articles/114094153514

LOW (secondary or unverified):

- Zero Trust Free plan "up to 50 users": stated on Cloudflare's Access product page text (https://www.cloudflare.com/zero-trust/products/access/) and third-party summaries (for example https://freetier.wiki/services/cloudflare-zero-trust/); no Cloudflare docs page confirmed it. Access log retention of 24 hours is third-party only.
- Notion offline conflict behaviour: third-party write-ups only (for example https://thomasjfrank.com/notion-offline-mode-the-ultimate-guide/); Dropbox "conflicted copy" is general knowledge, not re-checked.

Code and project sources read for this file: .planning/PROJECT.md; app/src/store/repository.js, transfer.js, db.js, seed.js; app/src/domain/id.js, sheetCode.js; app/src/ui/useBatchRecording.js; product-requirements/04-requirements.md (TRUST-01, UX-01) and 03-decision-register.md (D16).

---
*Feature research for: hosted single-maker app with offline-first sync on Cloudflare (v2.1)*
*Researched: 2026-11-28*
