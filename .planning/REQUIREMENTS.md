# Requirements: Sprinkles

**Defined:** 2026-11-28
**Core Value:** Make something you like, understand how it turned out, and know what to keep or change next time. If everything else fails, a maker must still be able to develop a recipe, make it from a printed sheet, and get back a record of what happened that the next version can cite.

**Status: Confirmed by Mark, 2026-11-29.** Mark answered three decisions on 2026-11-29 (Mark's List rows `decide-v21-clash-rule`, `decide-v21-address`, `decide-v21-deploys`): the clash rule (CLASH-02), the address (HOST-01) and when the hosted app updates (HOST-02). Mark also agreed five choices the draft had made for him (2026-11-29): kept drafts stay on the device, the reference tables are not synced, sync runs on events only (SYNC-04), the login covers the whole address (HOST-04), and a lost device is handled by revoking the sign-in with no device list (SIGN-06). From his comments on the page the same day: SIGN-06, STORE-03, STORE-04 and SYNC-02 were reworded, SIGN-05 gained a sentence, and STORE-06 was added. Later the same day Mark brought the shared component library into the milestone: the Components group (COMP-01 to COMP-04) was added and shared controls left Out of Scope.

Requirement authority is `product-requirements/04-requirements.md` (TRUST-01, UX-01) and the decision register (D16). This file selects what milestone v2.1 needs and states it as testable criteria. All category IDs are new in v2.1: `HOST`, `SIGN`, `STORE`, `SYNC`, `CLASH`, `OFFL`, `POLICY`, `DEVICE`, `COMP`. Archived: `milestones/v1-REQUIREMENTS.md`, `milestones/v1.1-REQUIREMENTS.md`, `milestones/v2.0-REQUIREMENTS.md`. Research: `.planning/research/SUMMARY.md`.

## v2.1 Requirements — Central storage and hosting on Cloudflare

### Hosting

- [x] **HOST-01**: The maker opens Sprinkles at one fixed HTTPS address on Cloudflare from the Mac, the iPad and the iPhone: `sprinkl.es`, the bare apex of its own domain, its zone on Cloudflare and its registration at INWX (Mark, 2026-12-03). It replaced `sprinkles.marklummus.com` (Mark, 2026-11-29), retired in Phase 14.1 with no redirect. The portfolio site at `www.marklummus.com` is not touched. An address of its own is chosen over `marklummus.com/sprinkles` because a path would share the portfolio's origin, and with it its cookies, browser storage and service worker scope.
- [x] **HOST-02**: The hosted app is the build of `main`, and it changes only when Mark runs one deploy command (Mark, 2026-11-29).
- [x] **HOST-03**: Opening or reloading any app route directly at the hosted address shows that route, and a missing file is reported as missing, never answered with the app page.
- [x] **HOST-04**: No Cloudflare address for the app (the main address, workers.dev, preview and version addresses) returns any part of the app or its data to someone who is not signed in. The login exists before the first deploy.
- [x] **HOST-05**: No secret and no local environment file is committed, and nothing secret is built into the browser bundle.

### Sign in

- [x] **SIGN-01**: The maker signs in with a one-time code sent by email. Only an email on the allow list gets in; this milestone the list holds Mark's email only.
- [x] **SIGN-02**: The data API checks the sign-in itself on every request and refuses any request it cannot verify.
- [x] **SIGN-03**: Every central record belongs to the signed-in maker, taken from the verified sign-in, so a person invited later sees only their own records.
- [x] **SIGN-04**: When the sign-in has run out, the app says "Sign in again", which reads differently from "offline"; signing in returns the maker to where they were and no waiting change is lost.
- [ ] **SIGN-05**: (Mark, 2026-11-29) The maker can sign out. The app warns when changes are still waiting, and the device's copy stays unless the maker chooses to remove it. A copy kept after sign-out is never shown to a different sign-in on that device, and never merged into it.
- [ ] **SIGN-06**: If a device is lost or stolen, there is a written checklist for cutting off its access to Sprinkles, and Mark has run through that checklist once as a practice drill.

### Central store

- [x] **STORE-01**: Recipes, versions and batches (each batch with its as-made record and its tasting) saved on one device are held in the central store in Mark's Cloudflare account.
- [x] **STORE-02**: The central store starts once from the seed. Three empty devices joining in any order end with one copy of every seeded record.
- [x] **STORE-03**: (Mark, 2026-11-29) Sync never removes a record on its own: a record missing on one side is never read as deleted, and nothing a device sends or fails to send deletes a record by accident. This does not rule out a delete the maker asks for; when the app gains one, it travels as its own record.
- [x] **STORE-04**: (Mark, 2026-11-29) The data has its own version, separate from the app build. It changes only when the shape of a record changes, so a build that changes only the screens leaves it alone and a device on an older build keeps syncing. A device whose data version is behind the central store's is refused with an "update the app" message before it can write, but can still read and Export its own copy, and a record in a newer shape is never written into an older local copy.
- [ ] **STORE-05**: A full day of normal use stays inside the Cloudflare free limits, shown by a measured count of requests and rows per sync.
- [x] **STORE-06**: (Mark, 2026-11-29) Every app update follows one written pattern that keeps the maker's data. An update that changes only the screens never touches the device's copy or its waiting changes. An update that changes the shape of a record raises the data version and carries every stored record and every waiting change into the new shape, on the central store and on each device, and it is tried on a copy in the old shape before it is deployed. If it fails on a device, that device's copy is left as it was and the app says so.

### Sync

- [x] **SYNC-01**: On first sign-in a device gets the central copy, with a visible "Getting your copy" state and a clear end that says it is ready to use without a connection.
- [x] **SYNC-02**: (Mark, 2026-11-29) First sign-in on a device replaces whatever is on that device with the central copy, and never merges.
- [x] **SYNC-03**: Every save works with no connection and is sent later. A failed or repeated send loses nothing and duplicates nothing.
- [x] **SYNC-04**: A change saved on one device shows on another the next time that device syncs: on opening the app, on coming back online, on returning to the app, after a save, and on "Send now".
- [x] **SYNC-05**: The maker can always see the sync state in the app chrome: up to date, changes waiting (with a count), sending, offline, or needs attention. It is said in words, announced to a screen reader, and never appears on the printed Sheet.
- [x] **SYNC-06**: A change arriving from another device never destroys an open pen or a kept draft, and the maker is told when the page they are on was updated from another device.
- [x] **SYNC-07**: Export still works from the device's own copy at any time. Imported records are sent on as changes, and import never deletes.
- [x] **SYNC-08**: One bad record does not stop sync: it is set aside and reported, and the rest goes through.

### Clashes

- [x] **CLASH-01**: Order is decided by the central store, never by a device's clock. Two devices saving the same content is not a clash.
- [x] **CLASH-02**: (Mark, 2026-11-29) When two devices change different parts of one batch while offline, both changes land. When they change the same part, the save that reaches the store last wins, the other copy is kept, and the app tells the maker. No new screen.
- [x] **CLASH-03**: A version that has a batch or a child stays unchanged on every device. An edit to it that arrives late is kept as a copy and is not applied over the version.

### Offline

- [x] **OFFL-01**: After one visit with a connection, every route opens from a cold start with no connection, on the Mac, the iPad and the iPhone.
- [x] **OFFL-02**: When a new build is ready the app offers it and waits; it never reloads while the maker is working.
- [x] **OFFL-03**: The app asks the browser to keep its storage and shows whether that was granted. On the iPad and iPhone it tells a maker using a Safari tab to add Sprinkles to the Home Screen, and says why.

### Policy and decision record

- [x] **POLICY-01**: A plain-words privacy and network policy can be read in the app. It says what is sent, where it is kept, who can read it and how everything is removed. Mark approves it, and it is published before the app makes its first network request (TRUST-01).
- [x] **POLICY-02**: The hosted app loads no third-party script, font, analytics or error reporter.
- [x] **POLICY-03**: D16 (storage and synchronization) is settled in the decision register in wording Mark approves, and the "provisional" label on persistence is removed from the project record.

### Device proof

- [ ] **DEVICE-01**: On the hosted address, Mark makes a change on the iPad with no connection, reconnects, and sees it on the Mac; the same check passes from the iPhone.

### Components

- [x] **COMP-01**: (Mark, 2026-11-29) Every control on a page or destination that is new in v2.1 is a shared component that owns its look. Its only switch is Sheet or App. No new page styles a control by where it sits.
- [x] **COMP-02**: (Mark, 2026-11-29) The whole control library is listed with its states and designed in one pass, before the first screen phase is planned. The App look is complete; the Sheet look is drawn only for the controls a Sheet needs.
- [x] **COMP-03**: (Mark, 2026-11-29) A scan test fails when a new page uses a raw control in place of a shared component.
- [x] **COMP-04**: (Mark, 2026-11-29) Existing destinations keep their controls and their look in this milestone; none is swapped to the new components.

## Future Requirements

Deferred. Tracked, not in this roadmap.

- A delete the maker asks for, carried by sync as its own record.
- What happens to a copy kept on a device when a different person signs in there: set aside or removed. To settle before a second email joins the allow list (SIGN-05).
- A "waiting to send" mark on each record.
- Recent sync activity.
- "Replace this device's copy from the central store", with Export first.
- A list of signed-in devices.
- Send waiting changes first at sign-out.
- Dated central backups beyond Cloudflare's seven days.
- Inviting another person from inside the app (this milestone: add an email in the Cloudflare dashboard).
- Deploy on every push to `main`.
- A screen for choosing between two clashing copies (only if Mark picks "keep both and ask me").

## Out of Scope

| Feature | Reason |
|---------|--------|
| Carrying over data from the three devices | Mark, 2026-11-28: fresh from the seed; Export stays available |
| Syncing kept drafts | A draft belongs to one device's pen; a pull could destroy it. Drafts stay on the device |
| Syncing the reference tables (library, machines, styles, scales, problems) | Read-only and shipped with the build, identical on every device |
| Deleting records | Not in this milestone: the app has no delete yet. Mark, 2026-11-29: one is coming, and sync must not rule it out (STORE-03) |
| Live collaboration or automatic merging of text | One maker; far more than the problem needs |
| A password system of our own | Cloudflare's one-time code does the job |
| Background sync while the app is closed | Safari does not support it |
| Timed polling | Costs free-tier requests for little gain; sync runs on events |
| Phone work, engineering safety nets, the 2026-11-28 critique fixes | Mark, 2026-11-28: not in this milestone |
| Swapping existing destinations to the shared components | Mark, 2026-11-29: v2.1 builds the component library and uses it on new pages only (COMP-04) |

## Traceability

Filled in 2026-11-29 when the roadmap was created, and revised the same day when the component library became Phase 13 (`ROADMAP.md`, Phases 13 to 18). Coverage: 39 of 39 v2.1 requirements mapped, each to exactly one phase.

| Requirement | Phase | Status |
|-------------|-------|--------|
| HOST-01 | Phase 14 | Complete |
| HOST-02 | Phase 14 | Complete |
| HOST-03 | Phase 14 | Complete |
| HOST-04 | Phase 14 | Complete |
| HOST-05 | Phase 14 | Complete |
| SIGN-01 | Phase 14 | Complete |
| SIGN-02 | Phase 16 | Complete |
| SIGN-03 | Phase 16 | Complete |
| SIGN-04 | Phase 17 | Complete |
| SIGN-05 | Phase 18 | Pending |
| SIGN-06 | Phase 18 | Pending |
| STORE-01 | Phase 17 | Complete |
| STORE-02 | Phase 16 | Complete |
| STORE-03 | Phase 16 | Complete |
| STORE-04 | Phase 16 | Complete |
| STORE-05 | Phase 18 | Pending |
| STORE-06 | Phase 16 | Complete |
| SYNC-01 | Phase 16 | Complete |
| SYNC-02 | Phase 16 | Complete |
| SYNC-03 | Phase 17 | Complete |
| SYNC-04 | Phase 17 | Complete |
| SYNC-05 | Phase 17 | Complete |
| SYNC-06 | Phase 17 | Complete |
| SYNC-07 | Phase 17 | Complete |
| SYNC-08 | Phase 17 | Complete |
| CLASH-01 | Phase 17 | Complete |
| CLASH-02 | Phase 17 | Complete |
| CLASH-03 | Phase 17 | Complete |
| OFFL-01 | Phase 15 | Complete |
| OFFL-02 | Phase 15 | Complete |
| OFFL-03 | Phase 15 | Complete |
| POLICY-01 | Phase 14 | Complete |
| POLICY-02 | Phase 14 | Complete |
| POLICY-03 | Phase 16 | Complete |
| DEVICE-01 | Phase 18 | Pending |
| COMP-01 | Phase 13 | Complete |
| COMP-02 | Phase 13 | Complete |
| COMP-03 | Phase 13 | Complete |
| COMP-04 | Phase 13 | Complete |

---
*Requirements defined: 2026-11-28*
*Last updated: 2026-11-29, confirmed by Mark*
