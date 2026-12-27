# Roadmap: Sprinkles

## Milestones

- ✅ **v1 Develop the next olive oil recipe** — Phases 1-4 and the inserted 03.x phases (shipped 2026-10-13). Archive: `milestones/v1-ROADMAP.md`; audit: `milestones/v1-MILESTONE-AUDIT.md`.
- ✅ **v1.1 Groundwork for creation** — Phases 5-7 (shipped 2026-10-15). The code is made ready for recipe creation; no creation UI ships and no screen changes. Archive: `milestones/v1.1-ROADMAP.md`; audit: `milestones/v1.1-MILESTONE-AUDIT.md`.
- ✅ **v2.0 Recipe creation** — Phases 8-12 (shipped 2026-11-28). A maker creates a new recipe from scratch in the Notebook, authors every section of it from a real ingredient library, and makes it from a printed sheet. Archive: `milestones/v2.0-ROADMAP.md`; audit: `milestones/v2.0-MILESTONE-AUDIT.md`.
- 🚧 **v2.1 Central storage and hosting on Cloudflare** — Phases 13-18 (in progress). One Sprinkles at one address, with one set of data across the Mac, iPad and iPhone, that still works with no connection, and every new page built from shared components that own their look.
- 📋 **Balance and batch size** — planned after v2.1 (decided 2026-12-21, decide-balance-and-batch-size-home). Batch size (SCALE-01, D10) and the Balance with the freezing goal (Guelph method, `.planning/notes/2026-10-18-balance-and-process-decisions.md`), which gives PAC its band. Scope: `.impeccable/proposals/2026-12-21-old-calculator-feedback.md`.

## Phases

<details>
<summary>✅ v1 Develop the next olive oil recipe (Phases 1-4, 14 phases incl. insertions) — SHIPPED 2026-10-13</summary>

- [x] **Phase 1: Read the churned recipe** - The churned olive oil recipe and its balance figures are legible in the app instead of on paper (completed 2026-09-05)
- [x] **Phase 2: Record the first batch** - The 2 Aug batch enters Sprinkles as what actually happened, snapshotted against the version it used (completed 2026-09-06)
- [x] **Phase 3: Develop the next version** - Version 2 is created, adjusted, and compared against the churned version without disturbing it (completed 2026-09-08)
- [x] **Phase 03.1: The imprint and the binder** (INSERTED) - The recipe page gains its front-matter band and every control leaves the printed spread; the pen reads as the page; the binder replaces browser chrome (completed 2026-09-09)
- [x] **Phase 03.2: The portion and the reset** (INSERTED) - Portions become the authored amount and the total derives; `step`/`splitStep` retire; the store resets to the new shape and the seed is rewritten, rather than migrating (completed 2026-09-10)
- [x] **Phase 03.3: The front-matter rows and the page in step order** (INSERTED) - The imprint and the tray retire into two front-matter rows; the table reads in step order; the pen's method opens read-only (completed 2026-09-10)
- [x] **Phase 03.3.1: The full battery: the record pen rebuilt from sketch 007** (INSERTED) - The record pen carries the full tasting battery as sketch 007 draws it (completed 2026-09-13)
- [x] **Phase 03.3.1.1: Record pen conformance polish** (INSERTED) - The 18 untriaged conformance gaps between the shipped record pen and the structural contract are closed (completed 2026-09-16)
- [x] **Phase 03.4: The design layer in code** (INSERTED) - The App palette, Sheet-prefixed tokens, the hand and Home land in code (completed 2026-09-22)
- [x] **Phase 03.5: Separate the recipe from the sheet** (INSERTED) - The recipe record and the version's Recipe Sheet are separate in the store, the routes and the page (completed 2026-10-02)
- [x] **Phase 03.6: Per-step shared ingredients** (INSERTED) - A shared ingredient's lines and a step can be removed without touching the other steps (completed 2026-10-06)
- [x] **Phase 03.7: Before you start as its own Sheet section** (INSERTED) - Before you start is its own Sheet section above the Ingredients, and the ingredients table prints by step groups
- [x] **Phase 03.7.1: Hide draw temperature** (INSERTED) - Time to draw temp. no longer shows on any screen
- [x] **Phase 4: Prepare the next version for making** - The new version prints as a bench sheet, matches back to its code, and the whole loop is usable and recoverable (completed 2026-10-13)

Full phase detail, plans and progress: `.planning/milestones/v1-ROADMAP.md`.

</details>

<details>
<summary>✅ v1.1 Groundwork for creation (Phases 5-7) — SHIPPED 2026-10-15</summary>

- [x] **Phase 5: Split the recipe page** (6/6 plans) - The recipe page's draft logic moves into pure domain operations behind hooks, leaving `RecipePage` as the route shell; the maker sees no change (completed 2026-10-14)
- [x] **Phase 6: The ingredient library in the store** (3/3 plans) - The ingredient library becomes an object store behind the repository seam, seeded, exported and imported, and editing it never moves a stored figure (completed 2026-10-14)
- [x] **Phase 7: Creation primitives** (3/3 plans) - Framework-free functions create a recipe with a root version, hand out step keys that are never reused, and build a row from a library ingredient (completed 2026-10-15)

Full phase detail, plans and progress: `.planning/milestones/v1.1-ROADMAP.md`.

</details>

<details>
<summary>✅ v2.0 Recipe creation (Phases 8-12) — SHIPPED 2026-11-28</summary>

- [x] **Phase 8: Split the recipe page along its jobs** (6/6 plans) - `RecipePage` is cut into the modules creating and editing share; the maker sees no change (completed 2026-10-17)
- [x] **Phase 9: The library and the stored shapes, plus the two places** (17/17 plans) - The reviewed library reaches every profile with provenance, every shape creation stores is settled, and the Ingredients and Notebook places open (completed 2026-10-19)
- [x] **Phase 10: The creation editor, without Save** (12/12 plans) - A maker starts a recipe from the Notebook with only a name and authors all of it but its steps against live figures (completed 2026-10-21)
- [x] **Phase 11: Steps, structure, save and print** (14/14 plans) - A maker authors and shapes the Instructions steps, saves the recipe as its first version, and prints it as a bench sheet (completed 2026-11-15)
- [x] **Phase 12: Showing a recipe's own scales and problems, and the whole loop** (16/16 plans) - The record pen, the reading and the printed log show a created recipe's own scales and problems, and a created recipe survives the whole loop on the iPad (completed 2026-11-28)

Full phase detail, plans and progress: `.planning/milestones/v2.0-ROADMAP.md`.

</details>

### 🚧 v2.1 Central storage and hosting on Cloudflare (In Progress)

**Milestone Goal:** One Sprinkles at one address, `sprinkl.es`, behind a login, with one set of data across the Mac, the iPad and the iPhone that still works with no connection; every page new in v2.1 is built from shared components that own their look.

- [x] **Phase 13: The component library** - The controls v2.1's new pages use exist once, as shared components that own their look with Sheet or App as their only switch, shown on a page of their own; a scan test stops a new page using a raw control; existing destinations are unchanged (completed 2026-11-30)
- [x] **Phase 14: The hosted address behind the login** - Sprinkles opens at `sprinkles.marklummus.com` on every device, only Mark's email gets in, and the privacy and network policy can be read in the app from the first deploy; each device still keeps its own data (completed 2026-12-03)
- [x] **Phase 14.1: Move to sprinkl.es** (completed 2026-12-05)
- [x] **Phase 15: Sprinkles opens with no connection** - After one visit, every route opens with no connection on the Mac, the iPad and the iPhone; a new build is offered and never reloads under the maker; the app asks the browser to keep its storage (completed 2026-12-07)
- [x] **Phase 16: The central store and each device's first copy** - D16 is settled; Cloudflare holds the central store, started once from the seed and open only to a verified sign-in; a device's first sign-in replaces its copy with the central one (completed 2026-12-13)
- [x] **Phase 17: Changes travel between the devices** - A save made with or without a connection reaches the other devices, the sync state is always shown in words, a clash never loses a change silently, and nothing that arrives destroys work in progress (completed 2026-12-23)
- [ ] **Phase 17.1: One editing window per browser** - One window of a browser can change things and the others read; a press in a reading window offers Use it here, which keeps the other window's draft and swaps the two
- [ ] **Phase 18: Leaving a device, and the proof on Mark's devices** - Sign out keeps waiting changes safe, a lost device is cut off by a checklist Mark has practised, a day's use is measured inside the free limits, and the whole loop passes on Mark's iPad, iPhone and Mac

## Before planning

These gates apply to the v2.1 phases below. `REQUIREMENTS.md` (confirmed by Mark, 2026-11-29, with the Components group added the same day) is newer than `research/SUMMARY.md` and wins wherever the two differ.

**The component library comes first (Mark, 2026-11-29).** Phase 13 builds the shared components before any v2.1 page exists, so every page the later phases add is made from them (COMP-01) and none has to be rebuilt. Existing destinations are not swapped in v2.1 (COMP-04); swapping them is later work (see Later).

**Build order: the offline shell before the central store. Confirmed by Mark with the roadmap's approval, 2026-11-29.** The research left the order open (`research/SUMMARY.md`, Disagreement 1). This roadmap puts the offline shell (Phase 15) before the central store (Phase 16), for three reasons:

1. The shell is the riskiest part of the milestone and the least documented. How Cloudflare's login, the service worker and Safari on the iPad behave together rests on community reports, not on Cloudflare's documentation. Trying it on the devices before any record depends on it means a bad finding changes one phase, not the sync built on top of it.
2. What Phase 15 learns about a sign-in that has run out decides how the sync client tells "Sign in again" from "offline" (SIGN-04). The sync client in Phase 17 is then built and tested with the service worker already in the path, instead of having one added underneath it later.
3. A device's first copy ends by telling the maker it is ready to use without a connection (SYNC-01). That is only true once the app opens with no connection (OFFL-01).

The cost is that the central store waits one phase. Neither phase needs the other's code, so if the shell's device checks stall (for example, if the login cannot complete inside a Home Screen app), Phase 16's server work can start while that is settled; only the first copy's "ready" end waits for Phase 15.

**Six phases, not the research's seven.** Granularity is coarse. Phase 13, the component library, is Mark's addition and has no research phase. The research's hosting phase and its policy are Phase 14; the Worker's own sign-in check (SIGN-02) arrives with the data API in Phase 16, so the data API never exists without it. The research's sync client and conflict phases are one phase (17), because the clash rule is decided and needs no new screen, and a build that sends changes must carry it. The research's verification phase gains sign out and becomes Phase 18.

**Mark's decisions.** Decisions 1 to 11, 15 and 16 are settled in `REQUIREMENTS.md` (Mark, 2026-11-29) and are not reopened in a phase; the phase named applies the answer. Decisions 12, 13 and 17 are open: each is raised as a decide row before the phase it blocks is planned, and none is resolved here. Decision 14 is deferred.

| # | Decision | Answer | Applies in |
|---|----------|--------|------------|
| 1 | What happens when two devices change the same thing while offline | DECIDED (Mark, 2026-11-29, `decide-v21-clash-rule`): when they change different parts of one batch, both changes land; when they change the same part, the save that reaches the store last wins, the other copy is kept, and the app tells the maker, with no new screen (CLASH-02) | Phase 17 |
| 2 | The address | DECIDED (Mark, 2026-11-29, `decide-v21-address`): `sprinkles.marklummus.com`, a subdomain, not a path under the portfolio's origin (HOST-01). Moved to the bare apex `sprinkl.es` (Mark, 2026-12-03); the first address retired with no redirect. | Phase 14, 14.1 |
| 3 | When the hosted app changes | DECIDED (Mark, 2026-11-29, `decide-v21-deploys`): only when Mark runs one deploy command; nothing deploys on a push (HOST-02) | Phase 14 |
| 4 | A device's first sign-in when it already holds data | DECIDED (Mark, 2026-11-29): the central copy replaces whatever is on the device and never merges; there is no Export prompt (SYNC-02) | Phase 16 |
| 5 | Kept drafts | DECIDED (Mark agreed, 2026-11-29): they stay on the device and are never synced | Phases 16 and 17 |
| 6 | The reference tables (library, machines, styles, scales, problems) | DECIDED (Mark agreed, 2026-11-29): not synced; they ship with the build and are the same on every device | Phase 16 |
| 7 | When sync runs | DECIDED (Mark agreed, 2026-11-29): on events only, with no timed polling (SYNC-04) | Phase 17 |
| 8 | What the login covers | DECIDED (Mark agreed, 2026-11-29): the whole address, with no public part (HOST-04) | Phase 14 |
| 9 | A lost or stolen device | DECIDED (Mark agreed, 2026-11-29): its sign-in is revoked by a written checklist that Mark practises once; no device list (SIGN-06) | Phase 18 |
| 10 | The data version | DECIDED (Mark, 2026-11-29): the data has its own version, separate from the app build, and a device that is behind is refused before it can write (STORE-04); every update follows one written pattern that keeps the maker's data (STORE-06) | Phase 16 |
| 11 | Deleting | DECIDED (Mark, 2026-11-29): the app has no delete this milestone; sync never removes a record on its own, and nothing in it rules out a delete the maker asks for later (STORE-03) | Phase 16 |
| 12 | A Home Screen install on the iPad and iPhone: advised or required | ANSWERED 2026-12-06: advise (Mark, decide-home-screen-advice), on the spike's evidence in phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md (Findings, D-04, Decision 12); the words that ship are there too. OFFL-03 stands as written | Phase 15 |
| 13 | What the privacy policy says about how everything is removed, and whether it names the Cloudflare account and the sign-in logs | DECIDED (Mark, 2026-11-30, in Phase 14's discussion; `14-CONTEXT.md` D-01 to D-05): removal is a written checklist whose steps are on the policy page; the 7-day earlier copy is stated plainly; the prose says "a hosting service", and only the removal steps name Cloudflare; the policy says each sign-in is recorded for a short time and only Mark can read it | Phase 14 |
| 14 | What happens to a copy kept on a device when a different person signs in there: set aside or removed | DEFERRED to Future Requirements, to settle before a second email joins the allow list. Meanwhile SIGN-05 holds: such a copy is never shown to the other sign-in and never merged into it | Nothing in v2.1 |
| 15 | How the control library is designed | DECIDED (Mark, 2026-11-29): the whole library in one pass, before the first screen phase is planned, with the App look complete and the Sheet look only for the controls a Sheet needs (COMP-02); that pass is design round 1 | Phase 13 |
| 16 | Existing destinations | DECIDED (Mark, 2026-11-29): they keep their controls and their look in v2.1; any page or destination new in v2.1 uses only the new components (COMP-01, COMP-04) | Phase 13, and every later v2.1 phase |
| 17 | Whether Phase 13 also builds the form controls (text field, menu, checkbox, radio, segmented), which round 1 designs but no v2.1 page uses, or builds only what v2.1 uses | DECIDED (Mark, 2026-11-29): Phase 13 builds only what v2.1 uses. The form controls are designed in round 1 and stay unbuilt | Phase 13 |

**A device's first sign-in, and what is made at the hosted address before it.** In SYNC-01 and SYNC-02, a device's first sign-in is the first time its app signs in to the central store, which happens in Phase 16; passing Cloudflare's login from Phase 14 on does not count as one. The hosted address is a new origin, so each device's browser opens it with an empty store, which seeds itself as it does today. Anything made at the hosted address before a device's first sign-in is therefore replaced by the central copy at that sign-in (SYNC-02). The copies each device holds today, at the address the preview build is served from, are a different origin, and nothing in v2.1 touches them; Export stays available on both. Before the first deploy that can replace a device's copy (Phase 16's), Mark's List carries a row asking Mark to export anything he wants to keep. An export can still be imported by hand after the first sign-in; from Phase 17 its records are sent on as changes (SYNC-07).

**Storage upgrades.** Since v2.0's Phase 11, no change resets the store, and a change of shape lifts records instead of dropping them. v2.1's first local storage change (where each device keeps what it last had from the central store, in Phase 16) follows the update pattern STORE-06 requires, and that pattern is written and tried on a copy in the old shape in the same phase, before the change deploys. Adding stores changes no record's shape.

**Deploys and device checks.** Claude runs the one deploy command, after Mark's approval for that release (HOST-02; since 2026-12-06). Each wave's completion says whether its build is safe to deploy, as now. No build that sends records to the central store is deployed until Phase 17's clash rules and its guard on open pens and kept drafts are in it (CLASH-01 to CLASH-03, SYNC-06), so no deployed build can lose a change. A service worker registers only over HTTPS, and from Phase 16 the data API exists only where the Worker runs, so from Phase 15 on the iPad and iPhone checks run on the hosted address after a deploy, unless a phase finds a way to serve both over the LAN; screen-only checks (Phase 13's included) can still use the production build over the LAN. Every device check's steps are walked in WebKit first. The iPhone is checked only where these requirements name it (HOST-01, OFFL-01, OFFL-03, DEVICE-01); no other phone work is in v2.1.

**The design gate.** Impeccable owns design, and a phase that puts anything new on screen is planned only after its boards are drawn on the Claude Design canvas, approved by Mark and snapshotted into `.planning/sketches/`. Plans cite the snapshot by path, and conformance is measured side by side in WebKit. Every v2.1 phase adds something to the screen, so every phase has a gate; each lists its surfaces below. Cloudflare's own login page is Cloudflare's and is not drawn. The design work runs in four rounds:

- Round 1, before Phase 13: the whole control library in one pass (COMP-02, decision 15). Every control is listed with its states; the App look is complete and the Sheet look is drawn only for the controls a Sheet needs. It covers the pieces the v2.1 surfaces use (filled and outline button, text link, the bar status item with its five state marks, page title and section heading, the state block with a lead line, a detail line and one action, the in-place choice with a heading, a warning line and a button row with Cancel first, the entry row with a link and an action, the standalone state panel, the existing page notice and screen-reader announcer, and the reading-page layout) and the form controls (text field, menu, checkbox, radio, segmented), whether or not Phase 13 builds them (decision 17).
- Round 2, before Phase 14: the policy page.
- Round 3, before Phase 15: the new-build offer, the line saying whether the browser keeps the storage, and the Home Screen advice.
- Round 4, before Phase 16, for Phases 16 to 18: the sync state in the app chrome and everything that reports through it or beside it (Getting your copy and its ready end, the "update the app" message, Send now, Sign in again, the page updated from another device, a record set aside, a copy kept, and sign out with its warning and its keep-or-remove choice). They share the chrome and the page notice, so the sync state's place is decided once, not phase by phase. The "update the app" message is drawn against Round 3's approved offer, since a device told to update takes that offer. If the round runs long, Phase 16's two surfaces can be approved first and the rest before Phase 17 is planned.

Rounds 2 to 4 compose their pages from Round 1's approved components and add no control of their own; a page that needs a control the library lacks sends that control back to the library first, so the library stays one design. Boards are drawn at 1366 only (Mark, 2026-11-29: 393 boards are not needed yet).

## Phase Details

### Phase 13: The component library

**Goal**: Every control a page new in v2.1 needs exists once, as a shared component that owns its look and takes Sheet or App as its only switch, shown in all its states on a page of its own; a scan test stops a new page from using a raw control in its place; and every existing destination looks and works as it did
**Depends on**: Phase 12 (v2.0, shipped). Planning waits for design round 1 (the whole control library, in one pass). Decision 17 is answered: only what v2.1 uses is built
**Requirements**: COMP-01, COMP-02, COMP-03, COMP-04
**Success Criteria** (what must be TRUE):
  1. Before this phase is planned, the whole control library is listed with its states and designed in one pass, approved by Mark and snapshotted: the App look complete, and the Sheet look drawn only for the controls a Sheet needs
  2. Each component the v2.1 pages use (filled and outline button, the word button (Mark, 2026-11-29: Clear on an entry row is a word, so it is built), text link, the bar status item with its five state marks, page title and section heading, the state block, the in-place choice, the entry row, the standalone state panel and the reading-page layout) is built once, owns its look and takes Sheet or App as its only switch; with the existing page notice and announcer, each is shown in every designed state on a page of its own, which matches the approved boards side by side in WebKit
  3. The form controls the library designs (text field, menu, checkbox, radio, segmented) stay designed and unbuilt (decision 17), and no v2.1 page uses one
  4. A scan test fails when a new page uses a raw control in place of a shared component: shown failing on a planted raw control and passing on the component page
  5. Every existing destination keeps its controls and its look: the built app's existing pages compare the same before and after this phase, and the existing `Button`, `Checkbox`, `Radio`, `Select` and `Segmented` render on them exactly as before

**Plans:** 11/11 plans complete in 9 waves

Plans:
**Wave 1**
- [x] 13-01-PLAN.md — phase-start evidence for COMP-04: the existing destinations shot in WebKit and hashed, and the D-19 file check, before any edit
- [x] 13-02-PLAN.md — playwright-core 1.63.0 as an exact devDependency, behind Mark's package-legitimacy checkpoint; the main checkout's node_modules gains it at a second checkpoint, by Mark's hand or on his word

**Wave 2** *(blocked on 13-01)*
- [x] 13-03-PLAN.md — tracer: /components in the build with the library Button, held to the board by a new side-by-side engine; every Filled and Outline state, the shared ring, the first tokens

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 13-04-PLAN.md — the scan for new pages (COMP-03) and the library's source rules; the Heading in four roles, the Section, the body text and the page's own titles
- [x] 13-11-PLAN.md — the engine's live hover, pressed and focus, its live self-test, --complete and --evidence (split out of 13-03)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 13-05-PLAN.md — the Word and TextLink (Standalone, Inline, Back, the Sheet look)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 13-06-PLAN.md — the five Status marks and the pure Bar status item (state and the caller's words, D-17 as amended 2026-11-30)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 13-07-PLAN.md — the Result line and the State block; the last of CONTRACT section 5's tokens

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 13-08-PLAN.md — the button row, the In-place choice and the Entry row

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 13-09-PLAN.md — the State panel and the Reading layout; the Page notice and Announcer shown as built

**Wave 9** *(blocked on Wave 8 completion and 13-02)*
- [x] 13-10-PLAN.md — the D-18 ring test in the app suite, the iPad rows walked in WebKit, one command for the phase's checks, the convention and sketch notes

**Design gate**: Round 1. The whole control library with its states, in one pass (see The design gate). Drawn, approved by Mark on 2026-11-29 and snapshotted as `.planning/sketches/018-control-library/` (canvas version 608, with Mark's two answers of 2026-11-30 drawn); plans cite that snapshot. Open for planning: the focus ring fallback corner, not drawn and not decided.
**UI hint**: yes
**Spikes**: none expected.
**Notes**: The background is `.planning/notes/2026-11-28-field-chrome-sweep/`: a sweep of the built app found controls whose look depends on where they sit (35 placement-dependent rules). The new components own their look, so a new page cannot inherit that again, and the sweep's defects on existing destinations stay as they are in v2.1 (COMP-04); the two parked bugs about existing destinations stay parked. Structural choices to surface in discussion, not assume: whether the new components wrap or stand beside the existing `ui/Button.jsx`, `Checkbox.jsx`, `Radio.jsx`, `Select.jsx` and `Segmented.jsx`, which existing destinations keep unchanged; how the scan tells a new page from an existing destination (for example a named list of v2.1 routes and modules); whether the existing page notice joins the library's frame without any change on existing destinations; and whether the component page is reachable from the app's navigation or only by its address. The bar status item is built and shown here; it is placed into the existing shell bar in Phase 17 (SYNC-05), and the bar is otherwise unchanged. Every component carries `tabIndex={0}` and passes `tabindex-scan.test.js` (D-19), every visual value reads a token in `tokens.css`, and the component page is Tab-walked on the iPad from the production build. The Mark's List todo `todo-shared-controls-own-their-look` stays open: this phase builds the library for new pages, and swapping existing destinations is later work.

### Phase 14: The hosted address behind the login

**Goal**: Mark finds Sprinkles at one address, `sprinkles.marklummus.com`, from the Mac, the iPad and the iPhone, behind a login that only his email passes, and can read the privacy and network policy in the app from the first deploy. Each device still keeps its own data; nothing syncs yet
**Depends on**: Phase 13 (the policy page is built from its components). Planning waits for decision 13 (what the policy says about removal, and whether it names the Cloudflare account and the sign-in logs) and design round 2
**Requirements**: HOST-01, HOST-02, HOST-03, HOST-04, HOST-05, SIGN-01, POLICY-01, POLICY-02
**Success Criteria** (what must be TRUE):
  1. Mark opens Sprinkles at `https://sprinkles.marklummus.com` from the Mac, the iPad and the iPhone and signs in with a one-time code sent to his email; an email not on the allow list does not get in; the portfolio at `www.marklummus.com` is unchanged
  2. Checked from outside the login, every Cloudflare address for the app (the main address, workers.dev, preview and version addresses) answers with the login or nothing, never with any part of the app; the login was in place before the first deploy
  3. Opening or reloading any app route directly at the hosted address shows that route, and a missing file is reported as missing, never answered with the app page
  4. The hosted app is the build of `main` and changes only when the one deploy command is run, with Mark's approval; no secret and no local environment file is in the repository, and nothing secret is in the browser bundle
  5. The privacy and network policy, in plain words and approved by Mark, can be read in the app from the first deploy and says what is sent, where it is kept, who can read it and how everything is removed; the hosted page loads no third-party script, font, analytics or error reporter, including anything Cloudflare could add to the page

**Plans:** 8/8 plans complete in 5 waves

Plans:
**Wave 1**
- [x] 14-01-PLAN.md — the library amendment first (D-19): 12px between Reading-layout blocks, the Steps piece, 6px under the Page title; shown on /components and held to sketch 018 in WebKit
- [x] 14-03-PLAN.md — the hosting files in app/: wrangler.jsonc (workers.dev and previews off, one custom domain), the worker-first Worker (404 for missing files, no-transform on HTML), .gitignore env lines, wrangler 4.169.0 pinned

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 14-02-PLAN.md — the policy page at /privacy with the approved words (D-22 applied) and Home's one foot link, side by side with sketch 019 in WebKit
- [x] 14-04-PLAN.md — Mark's one deploy command: the D-09/D-21 gates, the Keychain token in wrangler's process only, the build staged from the gated commit, the dist checks, the outside-the-login check on every address

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 14-05-PLAN.md — Mark's Cloudflare steps before any Worker exists: his CNAME answer recorded (deleted by Mark, 2026-12-02) and the name checked empty, the Access application "Sprinkles" with its policy's session read back, the per-host zone rule, the scoped token in the Keychain
- [x] 14-08-PLAN.md — the deploy's first-upload guard: the placeholder run that creates the Worker, the alternates gate that keeps the app off until workers.dev and the version addresses answer closed, and the recheck of commit, tree and staged files right before upload

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 14-06-PLAN.md — Mark's readings recorded and the latch released, the app and the placeholder dry-run offline, the seven end-of-phase device rows written and walked in WebKit first

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 14-07-PLAN.md — the main checkout read as the deploy sees it, the first deploy by Mark (the placeholder first where workers.dev exists), the login confirmed from outside, the rows handed over

**Design gate**: Round 2. The policy page in the app: where it is reached from and how it reads (POLICY-01), composed from Round 1's components. Approved by Mark 2026-11-30 and snapshotted into `.planning/sketches/019-policy-page/`, with a library amendment (sketch 018 decisions 38 to 40) built first. Cloudflare's login page is not drawn.
**UI hint**: yes
**Spikes**: whether Access on the Zero Trust Free plan protects a Worker (unverified in the research; Mark read from his dashboard on 2026-11-29 that the Free plan has 50 seats and requires a payment method, which his account already has); the longest session Access allows, and the length chosen; that an email not on the list gets no working code (Mark, 2026-11-29, on the App Launcher at the team domain `mark-fc5.cloudflareaccess.com`: One-time PIN is in the login methods, an email on the rule got a working code and one off it got none; to repeat against the app's own address once it exists); whether preview and version addresses are covered by the login or must be turned off, and stay so after a redeploy; that nothing the Cloudflare zone adds (its analytics beacon, email obfuscation) reaches the page. Read by Mark from his dashboard on 2026-11-29 (`check-p14-access-session-and-zone-settings`), nothing changed: the longest Access session offered is 1 month, or a custom length; on the marklummus.com zone Web Analytics is on, Email Address Obfuscation is on and Rocket Loader is off. Web Analytics and Email Address Obfuscation are things Cloudflare can add to a page, so the hosted page's settings must account for both (criterion 5).
**Notes**: The Access application and its allow rule on Mark's email exist before the first deploy (HOST-04), and the first deploy ends with a check from outside the login on every address the app has. The Worker's configuration sets the workers.dev route and preview addresses explicitly, so a redeploy cannot turn them back on; where that file and the Worker live in the repository is settled in planning (research Disagreement 8). With no deploy on a push, Cloudflare's Git builds are not connected; the one deploy command builds `app/` and deploys it. `.gitignore` gains `.dev.vars*` and `.env*` in the first hosting commit. Serving a route for any app address must not answer a missing hashed asset or file with `index.html` (research Pitfall 5). Sign-in uses the typed one-time code, not a link, because mail scanners can use up a link (research Pitfall 18). The policy covers what all of v2.1 sends (the sign-in and the central store), so it is published once, before any of it; if a later phase sends something the policy does not name, the policy is changed and Mark approves it before that phase deploys. Nothing in the app's own code makes a network request in this phase, so the Phase 1 rule of no network API under `app/src` still holds until Phase 16. The policy page is a new page, so every control on it is a shared component from Phase 13 (COMP-01, held by the scan test), and every visual value reads a token.

### Phase 14.1: Move to sprinkl.es (INSERTED)

**Goal:** Mark finds Sprinkles at the bare address `sprinkl.es`, behind the same login, from the Mac, the iPad and the iPhone; `sprinkles.marklummus.com` is retired with no redirect
**Decided (Mark, 2026-12-03):** the bare apex `sprinkl.es`, not a subdomain; the zone runs on Cloudflare, the registration stays at INWX; the old address is retired, not redirected, because it was set up the same week and nothing points at it. Phase 14's order holds: the zone, then Access on the new host, then the custom domain, then the deploy and its outside check. Retiring removes the old custom domain, its Access application and its per-host Configuration Rule, and leaves the marklummus.com zone and the portfolio alone. Each device's data belongs to its address, so every device starts with a fresh seed at `sprinkl.es`. Phase 14's rows run-p14-narrow-token-and-redeploy and check-p14-removal-practice wait for this phase: the token needs Workers Routes on the new zone, and the policy's removal steps name the host.
**Requirements**: HOST-01 to HOST-05, SIGN-01, POLICY-01, POLICY-02, proved again at `sprinkl.es`
**Depends on:** Phase 14; must land before Phase 16, whose central-store login is tied to the hostname
**Plans:** 6/6 plans complete

Plans:
**Wave 1**
- [x] 14.1-01-PLAN.md — the route and MAIN_HOST move to sprinkl.es, and every deploy checks both www addresses for the 301 to the apex (D-02, D-13); bundled offline with the pinned wrangler; not deployed
- [x] 14.1-02-PLAN.md — the policy's step 3 and date in Mark's approved words (D-07, D-08), the /components specimen following (D-10), both side-by-side checks substituting the host in the boards as approved (D-09)
- [x] 14.1-03-PLAN.md — Mark's zone work before any deploy: the zone and nameservers, the zone switches, www and no-mail records, the Access hostname, the narrowed token; read from outside at named nameservers

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 14.1-04-PLAN.md — the main checkout and the zone read as the deploy meets them, Mark's first sprinkl.es deploy with the new token, the Q1 outcome recorded, the old token deleted

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 14.1-05-PLAN.md — the iPad path and the policy walked on a build of main, then Mark's four device rows at sprinkl.es; retirement waits for them (D-11)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 14.1-06-PLAN.md — the old address retired in D-12's order and cleared from the devices, proved gone from its own nameservers (D-13), and the records moved to sprinkl.es

### Phase 15: Sprinkles opens with no connection

**Goal**: After one visit with a connection, Sprinkles opens on the Mac, the iPad and the iPhone with no connection, offers a new build without ever reloading under the maker, and does what it can to keep the device's storage
**Depends on**: Phase 14 (the HTTPS address and the login). Planning waits for decision 12 (Home Screen install advised or required; see its row for the evidence) and design round 3
**Requirements**: OFFL-01, OFFL-02, OFFL-03
**Success Criteria** (what must be TRUE):
  1. After one visit with a connection, every app route opens from a cold start with no connection on the Mac, the iPad and the iPhone, showing that device's own records
  2. When a new build is deployed, the app offers it and waits; it never reloads while the maker is working, and an open pen or a kept draft is still there, as it was, after the maker takes the update
  3. The app asks the browser to keep its storage and shows whether that was granted; in a Safari tab on the iPad or the iPhone it tells the maker to add Sprinkles to the Home Screen and says why
  4. With the service worker in place, Phase 14's rules still hold: the sign-in still completes, a missing file is still reported as missing, and a sign-in page is never kept and shown in place of the app

**Plans:** 13/13 plans complete

Plans:
**Wave 1**
- [x] 15-01-PLAN.md — the service worker on a production build: prompt updates, the app-route matcher held equal to the Worker's and refusing /api/ and /cdn-cgi/, a login page kept out of the precache, sw.js and index.html not cached; walked with no connection in WebKit and Chrome, and a failed install keeps the old worker serving
- [x] 15-03-PLAN.md — the library first: the bar button and its /components specimen, the titled-block rule, focus on a section heading on arrival, and decision 15's hover and pressed on Search, Import and Export
- [x] 15-13-PLAN.md — the kept-draft flush made durable: a flush answers true only when the store holds the newest record, with in-flight, refused, retried and drained writes and ended writers tested (D-05)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 15-02-PLAN.md — the spike's instruments: a spike deploy to try.sprinkl.es through every production gate, the deploy's outside checks gaining the worker and the manifest, and the probe page at /assets/probe

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 15-04-PLAN.md — the spike's set-up: the local probe walk, the row check and the spike record, Mark's answers on the token, the Mac's browser and the clean pen, then his spike Worker, token, login and first spike deploy

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 15-05-PLAN.md — the spike on the Mac, the iPad and the iPhone (Safari tab and Home Screen app, a run-out session, the per-application revoke), the findings, and the decide rows for decision 12 and the manifest and icon

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 15-06-PLAN.md — Mark's answer to decision 12 recorded with the words that ship and one outcome line (D-01, D-04)
- [x] 15-07-PLAN.md — the Update offer: it waits, never reloads a tab by itself, waits for 15-13's flush before the new build takes over, and is left out below 724
- [x] 15-08-PLAN.md — asking the browser to keep the storage, the policy page's line saying whether it was granted, and the arrival at "What stays on this device"

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 15-09-PLAN.md — the Home Screen advice in Mark's words, at Home's foot and on the policy page, in a Safari tab on the iPad or the iPhone only (runs only if decision 12 is advise; otherwise 15-06 writes its skip record)
- [x] 15-12-PLAN.md — every draft kind kept across Update in a real reload of a production build (D-05), with measured presses, a refused write and a genuine rebuild, and a second spike deploy of one commit as a new build for the device check

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 15-10-PLAN.md — one command checks the phase, the end-of-phase device rows, and the spike's last runs: a new build waiting before a session runs out, one deployed after it ran out, and a pen kept across Update on the iPad

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 15-11-PLAN.md — the spike's code removed and the spike host taken down by Mark, proved gone from outside (D-02), once the spike rows passed or Mark chose to take it down

**Design gate**: Round 3. The new-build offer that waits for the maker (OFFL-02); the line saying whether the browser keeps the storage, and the Home Screen advice with its reason for a Safari tab on the iPad and the iPhone (OFFL-03), at 1366, composed from Round 1's components. Not drawn yet. Decision 12 sets the advice's wording.
**UI hint**: yes
**Spikes**: high risk; run on the devices first. Whether the login completes inside a Home Screen app on the iPad and the iPhone and returns to the app (low confidence; the evidence for decision 12); what a service worker update does when the session has run out (it must keep the old worker and fail cleanly); that the login's return path is never answered with the app page; that the app's manifest loads behind the login; what a script request receives once the session has run out on iPad Safari, and whether it can be told apart from being offline (its answer is an input to SIGN-04 in Phase 17); whether asking to keep the storage lifts Safari's removal of an unused site's storage after seven days; `vite-plugin-pwa` 2.0.0's option names with Vite 8.
**Notes**: The research's shape: `vite-plugin-pwa` 2.0.0 with a hand-written service worker, prompt updates and never automatic ones, the build precached, and the fallback to the app page refusing `/api/` and `/cdn-cgi/`, with no caching of data requests; `sw.js` and `index.html` served without caching. "While the maker is working" includes an open pen and a kept draft, and taking an update never touches the device's copy or its kept drafts (the screens-only half of STORE-06's pattern, which Phase 16 writes down). Nothing syncs in this phase; each device's records are still its own. "Every route" is every route in `router.jsx`, the print route and Phase 13's component page included. Below 724 the desk's jobs stay left out as today. Clearing a site's data removes the service worker and the device's copy together; the advice says so where it matters. Every control on the offer, the storage line and the advice is a shared component from Phase 13 (COMP-01), and every visual value reads a token.

### Phase 16: The central store and each device's first copy

**Goal**: Mark's Cloudflare account holds the central store, started once from the seed, which answers only requests it can verify and keeps every record under the maker who signed in; a device signing in for the first time gets the central copy in place of its own and is told when it is ready to use without a connection; and D16 is settled in the decision register before the store holds a record
**Depends on**: Phase 14 (the login) and Phase 15 (a device is ready to use without a connection). The server work needs only Phase 14 (see Build order). Planning waits for design round 4, at least its Phase 16 surfaces
**Requirements**: STORE-02, STORE-03, STORE-04, STORE-06, SIGN-02, SIGN-03, SYNC-01, SYNC-02, POLICY-03
**Success Criteria** (what must be TRUE):
  1. Before the central store holds its first record, D16 reads settled in the decision register in wording Mark has approved, and the project record no longer calls persistence provisional
  2. A device's first sign-in shows "Getting your copy", replaces whatever the device held with the central copy without merging, and ends by saying the device is ready to use without a connection; with the connection then turned off, every route opens with that copy
  3. The central store starts once from the seed: three empty devices joining in any order end with one copy of every seeded record, and nothing in the store's protocol removes a record or reads a missing record as deleted
  4. A request to the data API that does not carry a sign-in it can verify is refused, shown by scripted requests from outside and inside the login; every central record belongs to the maker taken from the verified sign-in, so a test with a second identity sees none of Mark's records
  5. A device whose data version is behind the central store's is told to update the app before it can write, and can still read and Export its own copy; a record in a newer shape is never written into an older copy; the update pattern is written down, and this phase's own storage change followed it, tried on a copy in the old shape before it deployed

**Plans:** 20/20 plans complete in 10 waves (replanned 2026-12-13 against the plan review, 16-REVIEW-COVERAGE.md; 16-20 split from 16-10 at the plan check)

Plans:
**Wave 1**
- [x] 16-01-PLAN.md — D16 proposed in the register, then settled on Mark's approval; Claude's data version and schema choices recorded; "provisional" and "storage is open" dropped
- [x] 16-02-PLAN.md — jose 6.2.18 and @cloudflare/vitest-plugin 1.10.0 pinned after the package-legitimacy check
- [x] 16-03-PLAN.md — database version 11 (syncMeta, syncState), applyFirstCopy, the drafts rule (D-04, D-07), the waiting count and the store's change signal (D-08), the old-shape proof
- [x] 16-04-PLAN.md — library: the Bar list (decision 45); the board check in WebKit and Chrome
- [x] 16-05-PLAN.md — deploy: the whole Worker staged with its packages, a real bundle before any remote write, MIGRATE before upload, the config gate, /api/* checked from outside; cf.mjs

**Wave 2** *(blocked on 16-01, 16-02 and 16-04)*
- [x] 16-06-PLAN.md — the workerd test project, the central schema as migration 0001, the D1 binding and Access vars, the data version in both builds
- [x] 16-16-PLAN.md — library: a Reading layout with no date (decision 44), the status item's second phrase from 983 down and its name

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 16-07-PLAN.md — the Worker's own sign-in check (with its reason word), the request pipeline, GET /api/state; jose proven to bundle from a staged tree
- [x] 16-09-PLAN.md — client.js, runFirstCopy (the copy proved whole, then replaced all or nothing; No connection and Sign in again ends), the /api contract and the fake, the network gate rewritten

**Wave 4** *(blocked on 16-07 and 16-09)*
- [x] 16-08-PLAN.md — the seed built into the Worker, written once per maker, GET /api/copy; two makers; nothing removes a record; the Worker held to the /api contract

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 16-10-PLAN.md — Getting your copy from a fresh device to Start under the wordmark-only bar (D-14); the SPRINKLES_CENTRAL build switch; one polite region and one Update
- [x] 16-18-PLAN.md — the local dev entry (signed in, or as a lapsed sign-in), the Phase 15 walk's server able to run it, the Playwright fake and joiner

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 16-11-PLAN.md — Update needed in the bar and on This device, with the waiting count kept fresh; Export still works while behind
- [x] 16-17-PLAN.md — Getting your copy's other ends: No connection (D-12), Couldn't finish, Sign in again (D-13), Too old; D-10's Ready; the policy before the copy (D-11)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 16-12-PLAN.md — Tools and its list from 724 to 1099 (D-09); Export from the list while behind
- [x] 16-19-PLAN.md — every state of Getting your copy held to its two boards in WebKit and Chrome, the sign-in hop walked
- [x] 16-20-PLAN.md — the deploy builds with SPRINKLES_CENTRAL=on and refuses a build without the central client; the switch and the bundle split pinned by hosting tests

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 16-13-PLAN.md — the first-copy walk in WebKit (offline reopen, a real version-10 profile through its own Update, a failed upgrade, two tabs, a second identity); the update pattern written

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 16-14-PLAN.md — provisioning after D16 approval: token probe, AUD tag, where the database is kept, export first, the remote D1 created

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 16-15-PLAN.md — 16-check.sh run to PHASE16 PASS (Phase 15's checks included), the first announced deploy, check-api-inside first, then the device rows with the LAN server kept up for the iPad
**Design gate**: Round 4, its Phase 16 part. "Getting your copy" and its ready end (SYNC-01); the "update the app" message (STORE-04), drawn against Round 3's offer; and the sync state's place in the app chrome, decided in this round for Phases 16 to 18. Not drawn yet.
**UI hint**: yes
**Spikes**: how the Worker is tested beside Vitest 5 (`@cloudflare/vitest-plugin` 1.10.0, or the Worker's handlers written as plain functions and tested in Node; research Disagreement 3); how D1 counts rows written (index entries, unchanged upserts, a batch of statements as one query); that every seeded recipe, version and batch has a fixed id, never one made per device; whether the Worker can be served over the LAN for device checks.
**Notes**: D16 comes first: the register entry is written and Mark approves it before the store holds a record, because neither framework may resolve an open decision by running first. The Persistence constraint in `PROJECT.md` and the Project section of `.claude/CLAUDE.md` follow it; that section is edited by hand, because `generate-claude-md` is destructive in this repository. The research's shape: one Worker at the same address serving the app and `/api/*`, D1 holding the records, and the sign-in token verified in the Worker against Cloudflare's keys, never by trusting a header; the owner comes from the verified token in every query. What the central store holds: recipes, versions and batches, a batch synced as one record with its as-made record and its one tasting; not kept drafts and not the reference tables (decisions 5 and 6). Who writes the seed into the central store, the deploy or the first device to join, is a structural choice for this phase's discussion (research Disagreement 4); either way no device sends seed records as its own changes. Two questions for discussion, not resolved here: what happens to a kept draft whose version the first sign-in's replace takes away (drafts are never synced, decision 5), and whether the data version STORE-04 names is the database version or a number of its own. The replace never runs inside the database upgrade. This is the first network request from the app's own code: the Phase 1 rule of no network API under `app/src` and its gate are rewritten to allow requests to the app's own address only, within the published policy. Every store access still goes through the repository seam, and no module but the seam imports `idb`. The research's test ladder applies (Pitfall 15): pure modules under Node, two test stores against a fake server, the real Worker against a local D1, then WebKit. Every control on the new surfaces is a shared component from Phase 13 (COMP-01). Before the first deploy that can replace a device's copy, the orchestrator puts the export-first row on Mark's List.

### Phase 17: Changes travel between the devices

**Goal**: A save on any device, made with or without a connection, reaches the central store and shows on the other devices the next time they sync; the maker can always see the sync state in words; a clash never loses a change silently; and nothing that arrives from another device destroys work in progress
**Depends on**: Phase 16 (the central store and the first copy), and through it Phase 15 (the service worker in the path; its finding on a run-out session feeds SIGN-04). Planning waits for design round 4's Phase 17 surfaces; decisions 1, 5 and 7 are answered
**Requirements**: STORE-01, SYNC-03, SYNC-04, SYNC-05, SYNC-06, SYNC-07, SYNC-08, CLASH-01, CLASH-02, CLASH-03, SIGN-04
**Success Criteria** (what must be TRUE):
  1. A recipe, version or batch saved on one device with no connection is kept and sent when the connection returns, is held in the central store, and shows on another device the next time that device syncs: on opening the app, on coming back online, on returning to the app, after a save, and on "Send now"; a failed or repeated send loses nothing and duplicates nothing
  2. The app chrome always says the sync state in words (up to date, changes waiting with a count, sending, offline, or needs attention), announces it to a screen reader, and never shows it on the printed Sheet; a sign-in that has run out says "Sign in again", which reads differently from offline, and signing in returns the maker to where they were with no waiting change lost
  3. A change arriving from another device never destroys an open pen or a kept draft, and the maker is told when the page they are on was updated from another device; one bad record is set aside and reported, and the rest goes through
  4. The central store decides the order, never a device's clock, and two devices saving the same content is not a clash; when two devices change different parts of one batch offline both changes land, and when they change the same part the save that reaches the store last wins, the other copy is kept and the app tells the maker, with no new screen; a version that has a batch or a child stays unchanged on every device, and a late edit to it is kept as a copy, not applied over it
  5. Export works from the device's own copy at any time; imported records are sent on as changes, and an import never deletes anything

**Plans:** 19/19 plans complete in 11 waves (revised 2026-12-15 against the cross-AI review, 17-REVIEWS.md; 17-17 added for the has-child guard; 17-18 and 17-19 added 2026-12-16 as follow-ups to built plans, in wave 3 and run before wave 4, 17-HOLD.md)
Plans:
**Wave 1**
- [x] 17-01-PLAN.md — the merge rule as pure functions: canonical moved out, decideChange (every row of the decision table, D-01, D-02, D-09, D-11, D-17), sendOrder, decidePulled
- [x] 17-02-PLAN.md — the sync state's words: barLine in the board's order, the State block, the Result lines, the To look at entries, what is said aloud
- [x] 17-03-PLAN.md — migration 0002 (op log, kept copies), GET /api/changes in one cursor space, methods per route, the one-batch preamble, the old-shape D1 trial
- [x] 17-04-PLAN.md — device database version 12 (kept, syncNotes), tried in fake-indexeddb and through the old build's Update in WebKit and Chrome
- [x] 17-17-PLAN.md — no Save over on a version with a next version: the store refuses it with has-child, the page offers Next version only

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 17-05-PLAN.md — POST /api/changes: the Worker's copy of the rule, the op log, kept copies, D-11 and D-17 restores, clears, the race retry, the CPU harness
- [x] 17-06-PLAN.md — the repository's sync methods: waiting changes, answers, pulled pages held from open pens, set-aside records, To look at and Clear, kept copies in the Export

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 17-07-PLAN.md — the client's two calls, the fake answering by the one rule, the contract cases on the Worker and the fake, chaos on demand
- [x] 17-18-PLAN.md — follow-up to 17-02: a failed check with nothing waiting reads Couldn't check, with Check now and the last check that went through (Mark's decision, 2026-12-16)
- [x] 17-19-PLAN.md — follow-up to 17-01 and 17-06: an unanswered send is settled first (A2); the pens are read at the write and a batch save is checked against what its pen read (A25); a Rename save is checked against what its form read (Bishop F1, Mark's decision 2026-12-16)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 17-08-PLAN.md — the sync run (lock, tries, chunks, second pull, state) and the two-device ladder

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 17-09-PLAN.md — the engine in the device state; open pens seen by every tab; a held change shown once its pen closes

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 17-10-PLAN.md — the status item on every joined device, in the tools at every width; the spoken line; the lists refreshed on a pull
- [x] 17-12-PLAN.md — the recipe page's notices and refresh; open pens and Rename registered on the recipe page, the edit route's notice

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 17-11-PLAN.md — This device as R4_Page: Send now, the Result line, To look at with Open and Clear, Sign in again, the under-724 words and Update

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 17-13-PLAN.md — the events that start a run (open, online, return, a second after a change), another tab's run followed

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 17-14-PLAN.md — the two-device walk in every mode in WebKit and Chrome, two tabs included; the rows before and after the deploy

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 17-15-PLAN.md — the side-by-side check against six sketch 021 boards in WebKit and Chrome; Phase 16's conform pins moved

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 17-16-PLAN.md — 17-check.sh to PHASE17 PASS, /api/changes in the deploy's outside check, Mark's rows before the deploy, the deploy, the CPU readings, the record
**Design gate**: Round 4. The sync state in the app chrome with its five states (SYNC-05) and Send now (SYNC-04); Sign in again (SIGN-04); the notice that the page was updated from another device (SYNC-06); a record set aside and reported (SYNC-08); the notice that a copy was kept (CLASH-02, with no new screen). At 1366. Not drawn yet. Also the bar from 724 to 1099 wide holding both Update and the sync state: Update pushes Search, Import and Export between 724 and about 775 today, and with the status item added the bar stops fitting below about 1033, which catches the iPad's 1024 portrait; Sid draws it and Mark picks how the tools give way (Mark, 2026-12-07, decide-bar-between-724-and-775; 15-UI-REVIEW.md P2).
**UI hint**: yes
**Spikes**: the cost of finding what changed on the iPad with real record counts; whether Safari supports the lock that keeps one sync running at a time across tabs; the test ladder's unreliable transport (a reply lost after the store committed, a send delivered twice, out of order, refused as out of date, or refused because the session ran out).
**Notes**: Sync runs on events only (decision 7). Every send carries the revision the change started from, the central store assigns the order, and repeating a send is harmless (CLASH-01, SYNC-03). What counts as one "part" of a batch for CLASH-02 (for example the as-made record, the churn readings, the tasting, the changed lines) is settled in discussion from the batch's shape in `domain/batch.js`, and where the kept copy lives so the maker can be told of it; the merge itself is a pure module under `domain/`, tested under Node. CLASH-03 is enforced by the central store as well as the device, and is tested with a batch and an edit made at once on two devices (research Pitfall 11). A pull never writes into an open pen or a kept draft (SYNC-06). A pulled record that fails the store file's checks, a Sheet code clash for example, is set aside and the rest of the page still applies (research Pitfalls 9 and 12), so pulls never go through the all-or-nothing import path. Sign in again is built on Phase 15's finding about a session that has run out; if that finding is still open, it is settled first. No build that sends records deploys until CLASH-01 to CLASH-03 and SYNC-06 are in it (see Deploys). Every store access goes through the repository seam with additive methods only. The sync state is Phase 13's bar status item, placed into the existing shell bar, which is otherwise unchanged (COMP-04) except that Search, Import and Export take the library's hover and pressed beside it (Mark, 2026-11-29, a named exception); the notices, Send now and Sign in again are shared components too (COMP-01). Every visual value reads a token, announcements go through the existing announcer, and every new control is Tab-walked on the iPad.

### Phase 17.1: One editing window per browser (INSERTED)

**Goal:** With several windows of one browser open, only one can change things: no two forms can write over each other, no typed word is lost when the maker moves between windows, and a maker with one window notices nothing
**Requirements**: SYNC-06, proved again with one editing window; the rule itself is Mark's of 2026-12-24 (`todo-one-editing-window`)
**Depends on:** Phase 17, and the drafts and Import work of 2026-12-24 and 25 (quicks 261224-gjd, 261224-ov8, 261224-r76, 261225-041)
**Success Criteria** (what must be TRUE):
  1. With a form open in one window, every control in another window of that browser that would change something opens nothing and shows the approved notice; everything that only reads works as before
  2. Use it here writes the other window's words first and then opens what was pressed; if they cannot be written nothing is swapped; the window that lost the place says so and can take it back, with the words
  3. A window that was closed, has crashed or was put to sleep never keeps another from editing, and with one window open nothing new is seen, said or waited for
  4. New recipe or Rename open in two windows can no longer destroy each other's words
  5. A reading window shows what another window saved when the maker comes back to it, the lists of scales and problems included
  6. A window still on the build before this one loses nothing beside a new one, except that New recipe, and a Rename opened in the older window while one is open in the new, are as unsafe as they are today until every window is updated (Mark, 2026-12-25)
**Design gate**: done. TR_Window and TR_Controls, approved by Mark 2026-12-24.
**Plans:** 9 plans in 8 waves

Plans:

**Wave 1**

- [x] 17.1-01-PLAN.md — the notice with buttons in the control library, with its states on /components (may be deployed)
- [x] 17.1-02-PLAN.md — a reading window is up to date when the maker comes back to it; a batch has the scales another window imported (may be deployed)

**Wave 2**

- [x] 17.1-03-PLAN.md — the lock module, a draft writer that deletes only its own record, and the Shell's notice, with no page using them yet (may be deployed)

**Wave 3**

- [x] 17.1-04-PLAN.md — Next version end to end across two windows, and the phase's probe (from here to 17.1-08 main can't be released)

**Wave 4**

- [x] 17.1-05-PLAN.md — the rest of the recipe page: Rename, Discard and every other opener

**Wave 5**

- [x] 17.1-06-PLAN.md — both editors and the Notebook's controls

**Wave 6**

- [x] 17.1-07-PLAN.md — Import and Clear, the last wiring

**Wave 7**

- [x] 17.1-08-PLAN.md — the proof with closed, crashed, frozen and hung windows; the older probes in the new words; the release list (may be deployed once release-check passes)

**Wave 8**

- [x] 17.1-09-PLAN.md — the known faults run again, the deploy, Mark's two device rows, and the later step written down

### Phase 18: Leaving a device, and the proof on Mark's devices

**Goal**: Mark can sign out of a device without losing a waiting change, knows how to cut off a lost device and has practised it, and has seen the milestone work end to end on his own iPad, iPhone and Mac at the hosted address, inside the free limits
**Depends on**: Phase 17.1. Planning waits for design round 4's sign-out surface; decision 9 is answered, and decision 14 stays deferred
**Requirements**: SIGN-05, SIGN-06, STORE-05, DEVICE-01
**Success Criteria** (what must be TRUE):
  1. The maker can sign out; the app warns when changes are still waiting; the device's copy stays unless the maker chooses to remove it; a copy kept after sign-out is never shown to a different sign-in on that device and never merged into it
  2. A written checklist for cutting off a lost or stolen device's access to Sprinkles exists, and Mark has run through it once as a practice drill
  3. A measured count of requests and rows per sync shows that a full day of normal use stays inside the Cloudflare free limits
  4. On the hosted address, Mark makes a change on the iPad with no connection, reconnects, and sees it on the Mac; the same check passes from the iPhone

**Plans**: TBD
**Design gate**: Round 4. Sign out, its warning about waiting changes, and its keep-or-remove choice (SIGN-05), as the library's in-place choice. The lost-device checklist is a written document, not a screen. Not drawn yet.
**UI hint**: yes
**Spikes**: none expected; this phase measures.
**Notes**: What happens instead when a different person signs in on a device holding a kept copy is deferred (decision 14); this phase only guarantees the copy is never shown or merged, and how the app holds it apart is settled in discussion. Sending waiting changes first at sign-out is deferred (Future Requirements); the warning names them. The checklist cuts off access by revoking the device's sign-in in Cloudflare, with no device list (decision 9); the device's own copy stays on it, because a revoked device may hold the only copy of a waiting change. The drill and the device checks go to Mark as check rows, one numbered step per line and at most about ten steps a row, each walked in WebKit first. The count is measured in a test and over a day of Mark's normal use, against the free limits as Cloudflare states them at the time (the research read 100,000 Worker requests, 5 million rows read and 100,000 rows written a day). From the iPhone, the change is one the phone already makes, such as recording a tasting, because below 724 the desk's jobs are left out. Sign out's controls are shared components from Phase 13 (COMP-01). The milestone audit follows this phase, and checks that no existing destination was swapped (COMP-04).

## Progress

**Execution Order:**
Phases execute in numeric order: 13 → 14 → 15 → 16 → 17 → 17.1 → 18. Phase 14 needs Phase 13. Phase 15 needs Phase 14. Phase 16 needs Phase 14, and its first-copy end needs Phase 15; its server work can start before Phase 15 ends (see Build order). Phase 17 needs Phase 16. Phase 17.1 needs Phase 17. Phase 18 needs Phase 17.1.

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 13. The component library | v2.1 | 11/11 | Complete    | 2026-11-30 |
| 14. The hosted address behind the login | v2.1 | 8/8 | Complete    | 2026-12-03 |
| 15. Sprinkles opens with no connection | v2.1 | 13/13 | Complete    | 2026-12-07 |
| 16. The central store and each device's first copy | v2.1 | 20/20 | Complete    | 2026-12-13 |
| 17. Changes travel between the devices | v2.1 | 19/19 | Complete    | 2026-12-23 |
| 17.1 One editing window per browser | v2.1 | 9/9 | Live, two device checks open | - |
| 18. Leaving a device, and the proof on Mark's devices | v2.1 | 0/TBD | Not started | - |

## Later

**After v2.1.** Not phases yet; each is numbered when its milestone is defined with `/gsd-new-milestone` (phase numbering continues at 19). From the v2.0 requirements' Future Requirements (`milestones/v2.0-REQUIREMENTS.md`), Mark's v2.0 scope of 2026-10-16, his decisions during v2.0 and v2.1's Future Requirements (`REQUIREMENTS.md`):

- Version evolution (structure edits on later versions): structure edits on a later version, and batches recording reordered or new steps. Deferred from Phase 03.5 (Mark, 2026-09-23), from v1.1 (Mark, 2026-10-14) and out of v2.0 (Mark, 2026-10-16), which allows structure edits on a first version only, until it has a batch or a child version.
- Show changes for dropped, added and moved steps and rows.
- Library editing (ING-01): creating and editing library ingredients, with provenance; the `importAll` overwrite policy is decided (v2.0 decision 16): stop and ask for each entry that differs.
- Bounded transformation calculations (ING-02).
- The storage upgrade path: lift records instead of dropping stores, and show storage failures in the UI.
- Import hardening: the validator edge cases from the v1 audit.
- The Recipe book, Idea log and Kitchen places, and the Recipe book print format.
- Phone work, deferred until central storage exists (Mark, 2026-11-27; Mark's List `todo-central-storage-across-devices`). v2.1 builds that storage and leaves the phone work itself for later.
- Swapping the existing destinations to the shared components Phase 13 builds (COMP-04 keeps them as they are in v2.1), with the two parked bugs assigned to that work (Mark, 2026-11-28 and 2026-11-29; Mark's List `todo-shared-controls-own-their-look`).
- The engineering safety nets surveyed on 2026-11-28 and not yet decided: CI on push, a linter, an error boundary, a committed end-to-end suite; and the fixes from the 2026-11-28 design critique (Mark, 2026-11-28: quick tasks or a later milestone).
- v2.1's deferred items (`REQUIREMENTS.md`, Future Requirements): a delete the maker asks for, carried by sync as its own record; what a kept copy does when a different person signs in; a "waiting to send" mark on each record; recent sync activity; replacing a device's copy from the central store, with Export first; a list of signed-in devices; sending waiting changes first at sign-out; dated central backups beyond Cloudflare's seven days; inviting another person from inside the app; deploying on every push to `main`; a screen for choosing between two clashing copies.
- The tech debt listed in `milestones/v2.0-MILESTONE-AUDIT.md`: open review warnings in phases 9 to 12, and the security reviews for phases 8 and 12.

---
*Roadmap created: 2026-09-05; Milestone 1 archived 2026-10-14; v1.1 archived 2026-10-15; v2.0 archived 2026-11-28; v2.1 phases added 2026-11-29 and revised the same day (the component library became Phase 13 and the five other phases moved to 14 to 18)*
