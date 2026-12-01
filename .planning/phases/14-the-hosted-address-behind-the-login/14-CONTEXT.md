# Phase 14: The hosted address behind the login - Context

**Gathered:** 2026-11-30
**Status:** Ready for planning. Decision 13 answered (D-01 to D-05, amended by D-16 to D-18). Design round 2 approved by Mark 2026-11-30 and snapshotted into `.planning/sketches/019-policy-page/`; the library amendment (018 decisions 38 to 40) approved and snapshotted into `.planning/sketches/018-control-library/`.

<domain>
## Phase Boundary

Sprinkles is served at `https://sprinkles.marklummus.com` as the build of `main`, deployed only when Mark runs one deploy command, behind Cloudflare Access with a typed one-time code that only Mark's email passes. Every Cloudflare address for the app answers with the login or nothing. Deep links and reloads show their route; a missing file is reported as missing. A plain-words privacy and network policy page can be read in the app from the first deploy, and the hosted page loads nothing from a third party, including anything the Cloudflare zone could add. Each device keeps its own data; nothing syncs, and the app's own code makes no network request in this phase.

Requirements: HOST-01 to HOST-05, SIGN-01, POLICY-01, POLICY-02.

</domain>

<decisions>
## Implementation Decisions

### Carried forward (locked before this discussion; not reopened)
- Address `sprinkles.marklummus.com`, a subdomain, not a path under the portfolio (decision 2, HOST-01). The portfolio at `www.marklummus.com` is unchanged.
- The hosted app changes only when Mark runs one deploy command; Cloudflare's Git builds are not connected (decision 3, HOST-02).
- The login covers the whole address with no public part (decision 8, HOST-04). The Access application and its allow rule on Mark's email exist before the first deploy.
- Sign-in is the typed one-time code, not a link (research Pitfall 18).
- `.gitignore` gains `.dev.vars*` and `.env*` in the first hosting commit.
- No route for any address answers a missing hashed asset or file with `index.html` (research Pitfall 5).
- The policy covers everything v2.1 sends (the sign-in and the central store) and is published once, before any of it. A later phase that sends something the policy does not name changes the policy and gets Mark's approval before it deploys.
- The policy page is a page new in v2.1: every control and heading comes from `app/src/ui/library/` (COMP-01, held by the scan test) and every visual value reads a token. Boards at 1366 only.
- The zone's Web Analytics and Email Address Obfuscation are on for `marklummus.com` (read by Mark, 2026-11-29). They are turned off for the Sprinkles host only, never zone-wide, because the portfolio must stay unchanged (criteria 1 and 5).
- Where `wrangler.jsonc` and the Worker live in the repository is settled in planning (research Disagreement 8).

### Decision 13: what the policy says about removal and naming (answered 2026-11-30)
- **D-01:** Removal is a written checklist, not a command or an in-app action. One checklist covers emptying the central copy, clearing each device's site data and ending the sign-in. Mark practises it once, like the lost-device checklist (SIGN-06). No in-app delete (STORE-03).
- **D-02:** The checklist's steps are on the policy page itself, in the "how it's removed" section, in plain words. They link nowhere outside the app.
- **D-03 (amended by D-17):** The policy says plainly that after removal the hosting service's database keeps an earlier copy for 7 days, then it is gone (D1 Time Travel). The number is confirmed before the wording is final.
- **D-04:** The policy's prose names the holder as "a hosting service", not Cloudflare and not Mark's account. Exception: the removal steps name Cloudflare (its dashboard, the database, the sign-in service) wherever an action happens there, because a step Mark cannot follow is no step.
- **D-05:** The policy says the hosting service records each sign-in (email, time, network address) for a short time and only Mark can read the record. The exact retention and recorded fields are checked before the wording is final; no retention number is printed unless verified.

### The sign-in
- **D-06:** An Access session lasts 1 month (the longest option Access offers from its list). Each device, and later each Home Screen app, keeps its own session. A lost device is handled by revoking the sign-in (SIGN-06), not by a short session.
- **D-07:** The Access application is named "Sprinkles", so the code email and the login page say what is being signed in to. No logo in this phase (see Deferred): Access loads a logo from a public address before sign-in, and neither the gated Sprinkles address (decision 8) nor the portfolio (unchanged) can host it.
- **D-08 (Claude's call, not objected to):** The workers.dev address and preview addresses are turned off in the Worker's configuration, set explicitly so a redeploy cannot turn them back on, rather than left on behind the login. Version addresses follow the same rule where the configuration allows it; otherwise they must answer with the login. Fewer addresses, fewer to check.

### The deploy command
- **D-09:** The one deploy command refuses to run unless all four hold: the checked-out branch is `main`; the working tree has no uncommitted changes; local `main` matches `origin/main` exactly; the whole test suite (`npm --prefix app test`) passes. Only then does it build `app/` and deploy.
- **D-10:** Every deploy ends with the check from outside the login: each address the app has (the main address, workers.dev, preview and version addresses) is requested with no sign-in, and the command fails loudly if any of them returns any part of the app. This runs on every deploy, not only the first.
- **D-11:** The deploy authenticates with a scoped Cloudflare API token, not `wrangler login`. The token lives in the macOS Keychain; the deploy command reads it at run time (`security find-generic-password`) and passes it only to wrangler's process. It is never in a file, a shell profile, the repository or the browser bundle (HOST-05). Setting up the token and the Keychain entry is a step Mark runs by hand. The token's minimum permissions are for research to name.

### The policy page (brief for design round 2)
- **D-12:** The policy page is reached from the Home page only: one line at the foot of the Home recipe list (`/`, `app/src/ui/RecipeList.jsx`). No link in the bar, in Places or on other pages. Home is an existing destination, so this one link is the change to it; the link is the library's text link, and Sid's board shows where it sits on Home.
- **D-13:** The page is one reading page (the library's reading-page layout): a page title, then a section under a library heading for each question: what is sent, where it's kept, who can read it, how it's removed (with the steps, D-02), what it never does, and changes. A plain paragraph or two each, everything visible, with no folds.
- **D-14:** Sid drafts the policy's wording directly on the round 2 board, in plain words, using only facts that have been checked. Mark approves the words and the page in one look on the canvas. The board's words are the words that ship, and that approval is POLICY-01's.
- **D-15:** Facts the policy states are checked before Sid writes them, because the round 2 board comes before the phase researcher runs: the D1 Time Travel window, what Access records per sign-in and for how long, what the Access session stores on the device, and whether the zone can add anything to the page. Where a fact can't be confirmed, the wording leaves it out rather than guessing.

### Round 2 answers (Mark, 2026-11-30, after Sid's fact check `.planning/notes/2026-11-30-p14-policy-facts.md`)
- **D-16:** The policy is written as limits: each sentence says what may leave the device and what never does, and none says "now". It is true on the first deploy and after Phase 17 with no edit.
- **D-17 (amends D-03):** The central copy is removed by deleting the database in Cloudflare's dashboard (Settings > Delete), not by emptying it. Time Travel's 7 days is confirmed only for a database that still exists, so the 7-day line becomes: the hosting service does not say how long it keeps a deleted database. After this step the hosted app has no store; that is accepted for "remove everything".
- **D-18:** After the removal steps, the policy says the sign-in service keeps a record of the email even after the user is removed (Cloudflare: "their user record will remain").
- **D-19:** The library gaps the policy page hit go back to the library first, per the design gate: a space between Body paragraphs in a Reading layout (Sid suggests `--gap-s`, 12px), a numbered steps list, and room between the focused page title's ring and a date line below it. Sid draws them as an amendment to sketch 018's boards for Mark's approval; they are built as Phase 14's first plan, before the policy page.
- **D-20:** Sid's board also departs from D-05 and D-13 in three ways, shown to Mark for approval with the board: the page says "only you can read it" (it speaks to the signed-in person); the removal steps run end the sign-in, then delete the central copy, then clear each device (so no device sends after the copy is gone); and there are eight sections, "When Sprinkles sends" and "What stays on this device" split out of "What is sent".
### Planning answers (Mark, 2026-12-01, after research)
- **D-21 (narrows D-09's clean-tree check):** The deploy refuses on any uncommitted change, tracked or untracked, outside `.planning/` and `.impeccable/`. Those two folders never reach the build; everything under `app/` and at the repository root must be committed. The other three D-09 conditions stand unchanged.
- **D-22 (changes approved policy words):** The policy's sign-in sentence says "cookies", not "a cookie": "Signing in leaves cookies in the browser that keep you signed in for a month. They hold your email and when they run out." Access sets more than one (`CF_Authorization`, `CF_AppSession`). The rest of sketch 019's wording ships unchanged.
- **D-24 (changes the approved date line):** The policy page's date line reads "Changed 1 Dec 2026", the day D-22 changed the words, so the page's own "the date at the top is the day it last changed" stays true. The conformance check substitutes the board's 30 Nov date the same way it substitutes D-22's sentence.
- **D-23:** `wrangler` is installed as an `app/` devDependency pinned exactly at 4.169.0, with no human-verify stop before the install.

- **Open for research:** whether Bot Fight Mode is on for the `marklummus.com` zone. If it is, it adds a `/cdn-cgi/challenge-platform` script that cannot be turned off per host (criterion 5).

### Claude's Discretion
- The policy page's route path (for example `/privacy`) and the Home link's exact words, within Sid's board.
- The deploy command's name and where it lives (an `app/package.json` script or a repo-level script), settled with Disagreement 8 in planning.
- How the outside-the-login check is written (curl or a Node script), as long as it fails the deploy loudly.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and decisions
- `.planning/ROADMAP.md` § "Phase 14: The hosted address behind the login": goal, success criteria, design gate, spikes (including Mark's 2026-11-29 dashboard readings), notes.
- `.planning/ROADMAP.md` § "Mark's decisions" table: decisions 2, 3, 8 (settled) and 13 (answered here).
- `.planning/ROADMAP.md` § "Deploys and device checks" and § "The design gate": round 2 is the policy page; Cloudflare's login page is not drawn.
- `.planning/REQUIREMENTS.md`: HOST-01 to HOST-05, SIGN-01, POLICY-01, POLICY-02 (and SIGN-06 for the revocation checklist that D-01 follows).
- `product-requirements/03-decision-register.md` and `product-requirements/04-requirements.md`: TRUST-01 (no network use without a stated policy).

### Research (v2.1)
- `.planning/research/SUMMARY.md`: § "Where the Research Disagrees" item 8 (where `wrangler.jsonc` lives), § "Implications for Roadmap" Phase 1 (hosting and login deliverables).
- `.planning/research/FEATURES.md` § 9: what a plain-words policy must say (with D-01 to D-05 overriding where they differ, notably "a hosting service" instead of naming the account).
- `.planning/research/PITFALLS.md`: Pitfall 5 (no `index.html` for a missing file), Pitfall 13, Pitfall 14 (policy before network; D1 Time Travel), Pitfall 18 (code, not link), Pitfall 20.
- `.planning/research/STACK.md` and `.planning/research/ARCHITECTURE.md`: Workers static assets, `wrangler`, Access setup.

### Design
- `.planning/sketches/018-control-library/` (`CONTRACT.md`, `README.md`, the board files): the components the policy page is composed from.
- `.impeccable/design-full.md`: the full design text (`DESIGN.md` is a map only).
- `.planning/sketches/019-policy-page/` (`README.md`, `policy-page.html`, `home-link.html`): round 2, approved by Mark 2026-11-30. The acceptance target for the policy page, its approved wording (POLICY-01's approval) and the Home link. Conformance is the board and the built page side by side in WebKit at 1366.
- `.planning/sketches/018-control-library/` decisions 38 to 40 and `CONTRACT.md` §6: the library amendment (12px between Reading-layout paragraphs, the Steps piece, 6px under the Page title), approved 2026-11-30, built as Phase 14's first plan before the policy page (D-19).
- `.planning/notes/2026-11-30-p14-policy-facts.md`: the checked facts behind the wording, with sources and confidence.

### Prior phase
- `.planning/phases/13-the-component-library/13-CONTEXT.md`: library decisions (D-05 to D-11 on the library folder, look prop, scan test boundary).

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/src/ui/library/ReadingLayout.jsx`, `Heading.jsx`, `Body.jsx`, `TextLink.jsx`: the reading page, its title and section headings, prose, and the Home link.
- `app/src/ui/PageNotice.jsx`, `app/src/ui/useAnnouncer.js`: used as they are if the page needs them (Phase 13 D-06).
- `app/src/ui/tabindex-scan.test.js`: the scan that holds a new file to library controls, and the frozen list of existing files.

### Established Patterns
- Fonts are self-hosted (`app/src/styles/fonts.css`, `app/public/fonts/`); `app/index.html` loads only the app's own module script. No `fetch` or external URL in app code today, so POLICY-02 holds at the source; what remains is the zone's own injections.
- Routes are declared in `app/src/router.jsx`; `/components` is a route reached by address only (Phase 13 D-13). The policy route is added the same way, with its one link from Home.
- Device UAT on the iPad and iPhone in this phase runs on the hosted address after a deploy; steps are walked in Playwright WebKit first.

### Integration Points
- `app/src/router.jsx`: the new policy route.
- `app/src/ui/RecipeList.jsx` (Home, an existing destination on the frozen list): the one link at its foot.
- Repository root and `app/`: the Worker configuration, the deploy command and `.gitignore` (location per Disagreement 8).
- Cloudflare dashboard (by Mark): the Access application and allow rule before the first deploy, the API token, and per-host zone settings.

</code_context>

<specifics>
## Specific Ideas

- The removal checklist is written for Mark to follow at arm's length: plain numbered steps naming the Cloudflare screens where an action happens.
- The Access application's display name is exactly "Sprinkles".
- The team domain already exists (`mark-fc5.cloudflareaccess.com`); One-time PIN is a login method; an email off the rule gets no working code (Mark, 2026-11-29). Repeat that check against the app's own address once it exists.

</specifics>

<deferred>
## Deferred Ideas

- A Sprinkles mark on Cloudflare's login page: Sid draws it later, and it ships once there is a public place to host it outside the gated address and the portfolio (a separate public bucket would be a new public address and a policy line).

</deferred>

---

*Phase: 14-the-hosted-address-behind-the-login*
*Context gathered: 2026-11-30*
