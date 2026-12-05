# Phase 15: Sprinkles opens with no connection - Context

**Gathered:** 2026-12-05
**Status:** Ready to plan (design round 3 approved by Mark 2026-12-05; D-15, D-16)

<domain>
## Phase Boundary

After one visit with a connection, Sprinkles opens on the Mac, the iPad and the iPhone with no connection, every route in `app/src/router.jsx` included (the print route and `/components` too). A new build is offered and never reloads under the maker. The app asks the browser to keep its storage and says whether it did, and a Safari tab on the iPad or iPhone is told to add Sprinkles to the Home Screen and why (OFFL-01, OFFL-02, OFFL-03). Nothing syncs in this phase: each device's records are still its own. Phase 14's rules still hold with the service worker in place.

</domain>

<decisions>
## Implementation Decisions

### Carried forward (locked before this discussion; not reopened)
- Research shape (ROADMAP Phase 15 Notes): `vite-plugin-pwa` 2.0.0 with a hand-written service worker (`injectManifest`). Updates are prompted, never automatic. The build is precached. The navigation fallback to the app page refuses `/api/` and `/cdn-cgi/`. Data requests are never cached. `sw.js` and `index.html` are served without caching.
- Taking an update never touches the device's copy or its kept drafts (the screens-only half of STORE-06; Phase 16 writes the pattern down).
- Phase 14 and 14.1 decisions all stand: one deploy command run by Mark (HOST-02, D-09, D-21), the outside check on every deploy (D-10), a 1-month Access session (D-06), workers.dev and preview addresses off (D-08), no `index.html` for a missing file, and the sign-in a typed one-time code.
- Every control on the offer, the storage line and the advice comes from `app/src/ui/library/` (COMP-01, held by `tabindex-scan.test.js`), and every visual value reads a token. A gap in the library goes back to the library first: Sid draws an amendment to sketch 018 and it is built before the screen that needs it (the Phase 14 D-19 pattern).
- Boards are drawn at 1366. Below 724 the desk's jobs stay left out, as they are today.
- Device checks of the shell run on the hosted address after a deploy, because a service worker registers only over HTTPS. Screen-only checks can still use the production build over the LAN.
- Clearing a site's data removes the service worker and the device's copy together. The advice says so where it matters.

### Decision 12 and the spikes
- **D-01:** Evidence first. **Plan 1 is the device spike.** Decision 12 (Home Screen install advised or required) goes to Mark as a decide row carrying the spike's result, and the Home Screen advice is built only after he answers. The roadmap's full spike list stands: the login inside a Home Screen app on the iPad and the iPhone, and whether it returns to the app; a worker update after the session has run out (it must keep the old worker and fail cleanly); the login's return path never answered with the app page; the manifest loading behind the login; what a script request receives after the session has run out on iPad Safari, and whether that can be told apart from offline (an input to SIGN-04 in Phase 17); whether asking to keep storage lifts Safari's seven-day removal; and `vite-plugin-pwa` 2.0.0's option names with Vite 8.
- **D-02:** The spikes run on a **temporary spike host** under `sprinkl.es` (for example `try.sprinkl.es`), never on `sprinkl.es` itself, so a broken worker or a cached login page cannot stick on the address Mark uses, and his copy there is untouched. The host is removed once the spikes are done. While it exists, the deploy's outside check covers it. — **Reversibility:** reversible — one hostname, one Access application and one Worker route, removed after.
- **D-03:** The spike host has **its own Access application**: Mark's email only, One-time PIN, and a **short session (about 15 minutes)** so a run-out session can be produced on demand. `sprinkl.es` keeps its month. There is also **one run where Mark revokes his session by hand** in Zero Trust (the SIGN-06 path), to see whether a revoked session answers differently from an expired one. Both findings are recorded for SIGN-04.
- **D-04:** **If the login does not complete inside a Home Screen app:** the phase still ships the offline shell (OFFL-01), the new-build offer (OFFL-02) and the storage line. The Home Screen advice is held back. In a Safari tab the storage line says plainly that Safari may clear a site that has not been used for about a week. Decision 12 is reopened with the evidence, and the change to OFFL-03's wording goes back to Mark for approval.

### The new-build offer
- **D-05:** The offer shows **as soon as a new build is waiting**, whatever page is open and whether or not a pen is open. Taking it first flushes any kept-draft write still waiting out its debounce (`useDraftWriter`'s flush in `app/src/ui/useKeptDraft.js`), then activates the new worker and reloads. An open pen comes back as it was through the existing restore ("Draft kept. Cancel discards it."). This is how success criterion 2 is met. Research must confirm that every pen kind restores after a reload (a version's pens, creation, edit, recording a batch and a tasting). Any that does not is a gap this phase closes before the offer ships.
- **D-06:** The offer sits **in the shell bar** (`app/src/ui/Shell.jsx`) on every route, beside the place where Phase 17 will put the Bar status item, so Sid draws them together. It has **one control, Update**, and it never appears on the printed Sheet.
- **D-07:** **No dismiss.** The offer stays until it is taken or the app is closed.
- **D-08:** An offer that is not taken leaves the **standard worker lifecycle** in place: once every Sprinkles tab or Home Screen app is closed, the next open starts on the new build. No code holds a waiting worker back across cold opens.

### The storage line and the Home Screen advice
- **D-09:** The line that says whether the browser keeps Sprinkles' storage is a **live line on the policy page** (`/privacy`, `app/src/ui/PrivacyPage.jsx`), in the "What stays on this device" section. It shows this device's answer, for example that the browser has agreed to keep the copy, or that it may clear it. The approved policy sentences do not change; the line is added beside them. The policy is written as limits with no "now" (Phase 14 D-16), so the line must read as this device's state, not as policy. Sid draws how.
- **D-10:** The app **asks the browser to keep its storage silently on every open until it is granted**, and after that only reads the answer. Safari's answer can change once Sprinkles is on the Home Screen, and asking again catches that.
- **D-11:** The Home Screen advice shows **only in a Safari tab on the iPad or iPhone** (OFFL-03): never in a Home Screen app, never on the Mac, never inside a pen and never on the Sheet. It is a **short line at the foot of Home** (`app/src/ui/RecipeList.jsx`, next to the policy link from Phase 14 D-12) that leads to the full steps and the reason on the **policy page, beside the storage line**. Home is an existing destination, so this line is the second change to it.
- **D-12:** The advice says that a Home Screen app **starts with its own copy, from the seed**, and tells the maker to **Export in the Safari tab and Import in the Home Screen app** to bring records across (`app/src/store/transfer.js`, which is built). Until Phase 16 there is no central copy to fetch.

### Design round 3 and planning order
- **D-13:** **The gate stays as written.** Sid draws round 3 at 1366, composed from round 1's components: the offer in the bar, the storage line on the policy page, and the advice on Home's foot and on the policy page. Mark approves the board, and then `/gsd-plan-phase 15` runs. In execution the spike (D-01) still comes first, and the advice board may be redrawn after it and after decision 12.
- **D-14:** **Sid drafts the words on the board**, using only checked facts: the offer, the storage line in each of its states, and the advice. Mark's approval of the board approves the words that ship, as with the policy in Phase 14 (D-14). The advice's words are marked provisional until decision 12 is answered.
- **D-15:** **Round 3 is approved.** Mark approved the four boards on 2026-12-05 (`look-p15-round3-offline-shell`, "looks good"): `R3_Offer`, `R3_Library`, `R3_Privacy` and `R3_Home` on the canvas page "v2.1 round 3: offline shell". The approval covers the words on the boards (D-14; the advice's words stay provisional until decision 12), sketch 018 decisions 41 to 43 (the Bar button, a titled block in a Reading layout, arriving at a section), and bringing decision 15 (library hover and pressed on Search, Import and Export) forward from Phase 17 to Phase 15. The library amendment is built before the screens that need it. The approved boards are not yet snapshotted into `.planning/sketches/`; planning takes that snapshot first.
- **D-16:** **Below 724 there is no Update** (Mark, 2026-12-05, `decide-p15-below-724-offer-and-advice`, option `upright-left-out`). A new build starts on the next open (D-08). On the iPhone the advice keeps the Add to Home Screen steps and leaves out Export and Import. It says the Home Screen app starts with the recipes Sprinkles comes with, and this tab keeps its own. No 393 board is drawn (phone work is deferred).

### Claude's Discretion
- The spike host's name, and how its build is deployed (for example a separate Worker or environment). Whether the D-09 main-only gate applies to spike builds is for the plan to propose and Mark to confirm, since spike builds may not be `main`. The D-10 outside check applies to the spike host either way.
- When the app checks for a new build: on events only (opening, returning to the app, coming back online), with no interval timer, in line with the milestone's "no timed polling" rule.
- How the reload waits for the draft flush (the order of flush, skip-waiting and reload).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope
- `.planning/ROADMAP.md` § "Phase 15: Sprinkles opens with no connection": goal, success criteria, the design gate, the spike list, and the Notes (research shape, every route, below 724, clearing site data).
- `.planning/ROADMAP.md` decision table, row 12 (Home Screen advised or required: evidence first), and the design rounds list (round 3).
- `.planning/REQUIREMENTS.md`: OFFL-01, OFFL-02, OFFL-03; STORE-06 (the screens-only update half); SIGN-04 (fed by the expiry spike); the Out of Scope rows (no background sync, no timed polling).

### Research
- `.planning/research/SUMMARY.md`: Phase 3 "Offline shell" (now Phase 15) deliverables and the research flag, plus open question 8 and the unverified items 4 and 10.
- `.planning/research/STACK.md`: `vite-plugin-pwa`, `persist()`, Safari eviction, and "If Mark wants Add to Home Screen on the iPad".
- `.planning/research/PITFALLS.md`: Pitfall 2 (Safari eviction), the Access, service worker and expired-session pitfalls, and Pitfall 5 (no app page for a missing file).
- `.planning/research/FEATURES.md` § 6: opening offline from a Home Screen icon or bookmark; Home Screen storage is separate; Safari 17.2 copies cookies only.
- `.planning/research/ARCHITECTURE.md` (storage, the offline shell build order).

### Prior phases carried
- `.planning/phases/14-the-hosted-address-behind-the-login/14-CONTEXT.md`: D-06 session, D-08 addresses off, D-09/D-21 deploy gates, D-10 outside check, D-12 Home link, D-14 words on the board, D-16 policy as limits, D-19 library gaps first.
- `.planning/phases/14-the-hosted-address-behind-the-login/14-RESEARCH.md`: Access, the Worker with `run_worker_first`, custom domains, token permissions.
- `.planning/phases/14.1-move-to-sprinkl-es/14.1-CONTEXT.md`: the `sprinkl.es` zone, the Access application, `www` redirect, outside-check addresses.
- `.planning/phases/14.1-move-to-sprinkl-es/14.1-dashboard-readings.md`: dashboard state, plus the negative-DNS-cache note that applies to a brand-new spike hostname.

### Design
- `.planning/sketches/018-control-library/` (README.md, CONTRACT.md, actions-and-places.html): the library round 3 composes from, including the Bar status item and its placement note (first in the bar's tools, needs an iPad Tab-walk).
- `.planning/sketches/019-policy-page/` (policy-page.html, home-link.html): the approved policy page and Home link that the storage line and advice sit beside.

### Engineering
- `.planning/notes/2026-10-01-engineering-notes.md`: device UAT serves the build, one Vite process, the tabindex rule.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/src/ui/useKeptDraft.js`: `useDraftWriter` debounces kept-draft writes by 250 ms and has a flush. `useKeptDraft` restores on load with `DRAFT_KEPT_STATUS`. The update path reuses both (D-05).
- `app/src/ui/library/`: Button, TextLink, BarStatusItem (a router link with a state; there is no bar button yet, so a possible library gap), StatusMark, ResultLine, StatePanel, StateBlock, Body, ReadingLayout, Heading.
- `app/src/store/transfer.js`: Export and Import, which the advice points to (D-12).
- `app/scripts/deploy.mjs` and `deploy-checks.mjs`: the deploy command and outside check that the spike host joins (D-02).

### Established Patterns
- `app/wrangler.jsonc` serves `./dist` through the `ASSETS` binding with `run_worker_first: true`. `app/worker/index.js` decides what answers a missing file; the precache and `sw.js`/`index.html` cache headers must keep that rule.
- Kept drafts live in the `drafts` IndexedDB store through the repository seam; the worker never touches IndexedDB.
- Domain code stays framework-free. Every store access goes through `app/src/store/repository.js`.

### Integration Points
- `app/src/main.jsx`: worker registration and the persist request on open.
- `app/src/ui/Shell.jsx`: the bar that holds the offer (D-06).
- `app/src/ui/PrivacyPage.jsx`: the storage line and the full advice (D-09, D-11).
- `app/src/ui/RecipeList.jsx`: the advice line at Home's foot (D-11).
- `app/vite.config.js`: `vite-plugin-pwa` with `injectManifest`.

</code_context>

<specifics>
## Specific Ideas

- The spike host's short-session Access application is a test instrument, not a product address. It is removed with the host.
- Criterion 2's proof on the device: open a pen, type, deploy a new build, take the update, and see the pen come back with the typed text.

</specifics>

<deferred>
## Deferred Ideas

- Advice for a Safari tab on the Mac ("Add to Dock"): OFFL-03 names only the iPad and the iPhone. The storage line covers the Mac. Raise it with Mark only if the spike shows the seven-day removal bites on the Mac.

</deferred>

---

*Phase: 15-sprinkles-opens-with-no-connection*
*Context gathered: 2026-12-05*
