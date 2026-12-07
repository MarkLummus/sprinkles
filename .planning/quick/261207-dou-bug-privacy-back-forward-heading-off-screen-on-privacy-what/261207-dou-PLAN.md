---
phase: quick-261207-dou
plan: 01
quick_id: 261207-dou
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/PrivacyPage.jsx
  - app/src/ui/PrivacyPage.test.jsx
  - .planning/quick/261207-dou-bug-privacy-back-forward-heading-off-screen-on-privacy-what/261207-dou-back-forward.mjs
autonomous: true
requirements:
  - bug-privacy-back-forward-heading-off-screen

must_haves:
  truths:
    - "On /privacy#what-stays, after scrolling to the bottom, Back, then Forward, the 'What stays on this device' heading has focus and its top is at the bar's bottom (within 1px) in Playwright WebKit and in desktop Chrome at 1366 by 1024. The unchanged build fails the same check in both engines."
    - "The same holds when the page was reached from Home's 'Add Sprinkles to Home Screen' link under the iPad Safari tab's user agent, and when #what-stays was added by a hash change while /privacy was open."
    - "Back keeps restoring scroll everywhere else: /components and /privacy (no hash), scrolled to 700, then out to /privacy#what-stays and Back, land at 700 in both engines, as on the unchanged build. history.scrollRestoration reads 'auto' on every entry except a /privacy#what-stays entry, including the entry pushed by the page's Home link."
    - "First load and hash-change arrivals are unchanged: 15-policy-conform.mjs --selftest prints CONFORM PASS against the changed build."
    - "No new words on screen. No other module under app/src sets history.scrollRestoration, and router.jsx and main.jsx are unchanged (no ScrollRestoration component, no global setting)."
  artifacts:
    - path: app/src/ui/PrivacyPage.jsx
      provides: "The [hash] effect marks only the #what-stays entry 'manual' and writes 'auto' in its cleanup"
      contains: "scrollRestoration = 'manual'"
    - path: app/src/ui/PrivacyPage.test.jsx
      provides: "jsdom tests for the mode on arrival, on a hash change, on close, and on close after arriving at an entry already 'manual'"
      contains: "scrollRestoration"
    - path: .planning/quick/261207-dou-bug-privacy-back-forward-heading-off-screen-on-privacy-what/261207-dou-back-forward.mjs
      provides: "Browser probe, built from Bishop's privacy.mjs and privacy2.mjs, run against a scratch build in WebKit and Chrome"
      contains: "PROBE PASS"
  key_links:
    - from: app/src/ui/PrivacyPage.jsx
      to: app/src/router.jsx
      via: "createBrowserRouter pushes or traverses the history entry before React renders, so the effect's cleanup writes 'auto' on the entry being moved to, never on the #what-stays entry"
      pattern: "scrollRestoration = 'auto'"
    - from: .planning/quick/261207-dou-bug-privacy-back-forward-heading-off-screen-on-privacy-what/261207-dou-back-forward.mjs
      to: .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs
      via: "imports startServer, freePort and sleep (read-only), serving the scratch build through wrangler dev on an ephemeral 127.0.0.1 port"
      pattern: "15-offline-walk.mjs"
---

<objective>
Fix bug-privacy-back-forward-heading-off-screen (state machine audit 2026-12-07, claim 6). On /privacy#what-stays, after Back and then Forward, the "What stays on this device" heading has focus, but the browser restores the entry's old scroll position after PrivacyPage's effect has scrolled the heading into view. The focused heading ends off screen: -221 in WebKit and -269 in Chrome by router push (out-privacy2.txt), and about -570 in WebKit by the advice link on the longer iPad page (audit). Sketch 018 decision 43 says the page scrolls to the section on arrival, and Forward is an arrival.

The fix, chosen as the narrowest of the two the item offers: while PrivacyPage shows #what-stays, set history.scrollRestoration to 'manual'. The effect's cleanup sets it back to 'auto' when the hash goes or the page closes. Why this is narrow and reliable (measured by the planner on the unchanged build, both engines, scratchpad dou-feasibility.mjs and dou-control.mjs):
- Browsers keep the mode on the current history entry. With 'manual' set only on the #what-stays entry, Back then Forward left the heading focused at 57 (the bar's bottom) in WebKit (scrollY 559) and Chrome (580). Every other entry kept 'auto'.
- A pushState copies the current entry's mode onto the new entry. In both engines, the Home link pushed from the marked entry read 'manual' on "/". The cleanup therefore must write the literal 'auto', which is the mode every other route uses (no module under app/src sets it today). It must not write back a value read when the effect starts: after Forward onto the marked entry that value is 'manual', and it would spread to every later entry.
- The other option, scrolling again after the browser's restore, depends on timing that differs by engine. Bishop's readings show the restore lands after React's render in both engines, and the iPad's timing is not the Mac's. It is not used.
- Control on the unchanged build: Back to /components and to /privacy (no hash) restores 700. Back to /ingredients lands at 0 even unchanged, because its list loads after the restore. The regression check therefore uses /components and /privacy, and compares with the unchanged build.
- Every case the probe checks was run at planning on the unchanged build, with and without a simulated per-entry 'manual' (scratchpad dou-feas2.mjs and dou-feas3.mjs):
  - Back then Forward after a hash change: -221 WebKit and -269 Chrome unchanged; 57 in both with the mode.
  - Back then Forward from the advice link under the iPad user agent: -570 WebKit and -644 Chrome unchanged; 57 in both with the mode. Chrome needs the vendor spoofed, because Home draws the advice link only for Apple's vendor.
  - A reload at /privacy#what-stays scrolled to the bottom: 57 in both engines, with or without the mode.

Purpose: decision 43 holds on every arrival, Back and Forward included, without changing Back anywhere else.
Output: a small change to PrivacyPage.jsx's existing effect (per the item, the only app file); four jsdom tests; a browser probe in this quick directory with before and after readings in both engines; SUMMARY with the readings and the deferred iPad check.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@.claude/CLAUDE.md
@.planning/STATE.md

Read in full: app/src/ui/PrivacyPage.jsx (the effect is lines 80-90).
Read only these ranges of app/src/ui/PrivacyPage.test.jsx: 1-56 (mountPage, Navigator, `mounted`), 107-120 (afterEach), 287-340 (the #what-stays arrival tests, which mock Element.prototype.scrollIntoView).
Read for the probe (if the scratchpad still has them): /private/tmp/claude-501/s/406562103699/scratchpad/sma15/privacy.mjs (the iPad-UA context, the advice-link arrival, the `where` reader with `.shell__head` bottom), privacy2.mjs (the `go` router-push helper, the Back/Forward sequence), out-privacy2.txt, and lib.mjs (how they import the walk). If they are gone, the steps below are complete without them.
Read for the server: .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs lines 1-20 (usage, PROBE_DIST and WRANGLER), 60-110 (exports: SCRATCH, sleep, freePort) and 133-180 (startServer(label, dist, port) and stop()). It is imported read-only and never changed. Sibling item 261207-dos may add a pass to it, so import only startServer, freePort and sleep.

Facts recorded at planning time (HEAD 6aa1b42e, batch base):
- `npm --prefix app test -- src/ui/PrivacyPage.test.jsx`: 1 file, 38 tests, all pass.
- No file under app/src mentions scrollRestoration. router.jsx uses createBrowserRouter with no ScrollRestoration component. main.jsx mounts under StrictMode, so in dev the effect runs, cleans up and runs again on the same entry, which leaves it 'manual'.
- jsdom 30.1.1 has no history.scrollRestoration. Assigning it creates a plain own property that reads back, and `delete window.history.scrollRestoration` removes it (read is undefined).
- `git diff --stat 2cf265bf..HEAD -- app/` is empty, so Bishop's readings stand for this HEAD.
- `npm --prefix app run build -- --outDir <scratch> --emptyOutDir` takes under 1 s.
- At 1366 by 1024 the bar's bottom (`.shell__head`) is 57 in both engines, and a correct arrival puts the heading's top there.
- PID 14958 is Mark's `vite preview --host`, which serves app/dist. Never build into app/dist, never signal that PID, and never start vite dev or vite preview. 15-offline-walk.mjs refuses PROBE_DIST=app/dist.

Shell variables used throughout, run from the repo root:
- S: `S="${TMPDIR:-/tmp}"; S="${S%/}/sprinkles-dou"` (as 15-check.sh names its scratch).
- P: `.planning/quick/261207-dou-bug-privacy-back-forward-heading-off-screen-on-privacy-what/261207-dou-back-forward.mjs`.
- W: `"$PWD/app/node_modules/.bin/wrangler"`.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Back then Forward lands the focused heading under the bar (router-push path, red on the unchanged build, green after)</name>
  <files>app/src/ui/PrivacyPage.jsx, app/src/ui/PrivacyPage.test.jsx, .planning/quick/261207-dou-bug-privacy-back-forward-heading-off-screen-on-privacy-what/261207-dou-back-forward.mjs</files>
  <precondition>app/node_modules/playwright-core/index.mjs and app/node_modules/.bin/wrangler exist in the working tree (the probe and 15-offline-walk.mjs import them by relative path).</precondition>
  <behavior>
    - jsdom, mounted at /privacy#what-stays (scrollIntoView mocked as the neighbouring tests do): window.history.scrollRestoration reads 'manual'. Fails on the old code (undefined).
    - jsdom, with the mode set to 'auto' before mounting at /privacy: it still reads 'auto' after mounting, so the page does not touch the mode without the hash.
    - jsdom, mounted at /privacy#what-stays, then navigateTo('/privacy'): the mode reads 'auto' and the Page title has focus. Then navigateTo('/privacy#what-stays'): 'manual' again. Then the root unmounts: 'auto'. Fails on the old code.
    - jsdom, with the mode set to 'manual' before mounting at /privacy#what-stays (as on Forward onto a marked entry), then unmounting: the mode reads 'auto'. Fails on the old code, and on any version whose cleanup writes back a value read at mount.
    - Browser probe, case `back-forward push`: "/" then a router push to /privacy#what-stays, scroll to the bottom and blur, Back, Forward. The heading has focus and its top is within 1px of `.shell__head`'s bottom. FAIL in both engines on the unchanged build, PASS in both after.
  </behavior>
  <action>
1. Before editing any file, build the unchanged code: `npm --prefix app run build -- --outDir "$S/dist-before" --emptyOutDir`. Never build into app/dist.

2. Write the probe at P, ESM, with a header comment in English giving its purpose (this bug, decision 43), usage (`PROBE_DIST=<scratch build> WRANGLER=<wrangler> node <P>`), the output contract below, and that no reading is from a device.
   - Imports: startServer, freePort and sleep from `../../phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs`; webkit and chromium from `../../../app/node_modules/playwright-core/index.mjs`.
   - Server: one startServer per run, label 'dou', with dist process.env.PROBE_DIST, on a freePort port at 127.0.0.1. Stop it in a finally.
   - Engines: 'webkit' (webkit.launch with no options) and 'chrome' (chromium.launch with channel 'chrome', the installed Google Chrome, as Bishop ran). Each case gets a new context with viewport 1366 by 1024.
   - Helpers, taken from privacy.mjs and privacy2.mjs:
     - `where(page)` reads: path (pathname plus hash), history.scrollRestoration, whether document.activeElement is #what-stays, the heading's rounded getBoundingClientRect().top, `.shell__head`'s rounded bottom, and rounded scrollY.
     - `go(page, to)` is Bishop's router push: history.pushState, then dispatch a PopStateEvent.
     - `toBottom(page)` scrolls to document.body.scrollHeight and blurs the active element.
     - Settles as Bishop's: 600 ms after an arrival or Back, 900 ms after Forward, 200 ms after a scroll.
   - Output: each check prints `READ <case> (<engine>) <json of where>`, then `PASS <case> (<engine>)` or `FAIL <case> (<engine>) <short reason>`. The last line is `PROBE PASS <n> checks` when nothing failed, else `PROBE FAIL <m> lines`, and process.exitCode is 1 on any failure. Wrap each engine in try/catch: a throw prints `FAIL threw (<engine>) <message>` and counts as a failure.
   - This task adds one case, `back-forward push`, in each engine. Goto "/" and wait for `.home__foot`. go to /privacy#what-stays. toBottom. page.goBack. page.goForward. The check passes when the heading has focus and |headingTop - barBottom| is at most 1.

3. Run the probe red: `PROBE_DIST="$S/dist-before" WRANGLER=W node P > "$S/probe-before.txt"`. It exits 1. Expect `FAIL back-forward push` for both engines, with heading tops near Bishop's (-221 WebKit, -269 Chrome). If either engine passes on the unchanged build, stop and report: the probe does not reproduce the bug.

4. RED: in PrivacyPage.test.jsx add the four jsdom tests from <behavior>, inside the describe that holds the #what-stays arrival tests, mocking Element.prototype.scrollIntoView with vi.fn() as those tests do. Read and set the mode through window.history.scrollRestoration. For an unmount inside a test, call unmount on the root from `mounted` (a second unmount in afterEach does nothing). Add `delete window.history.scrollRestoration` to the existing afterEach, so no test sees another test's mode. Run `npm --prefix app test -- src/ui/PrivacyPage.test.jsx`: the new tests fail and the 38 old ones pass. Commit the failing tests.

5. GREEN, per decision 43: in PrivacyPage.jsx, change only the existing [hash] effect. In the heading branch (hash is '#what-stays' and the heading exists), set window.history.scrollRestoration to 'manual' before scrollIntoView and focus. Return a cleanup that sets window.history.scrollRestoration to 'auto'. Leave the title branch (decision 30), the jsdom scrollIntoView guard, the preventScroll focus, the dependency list and every word on the page as they are. Do not add a 'scrollRestoration' in history guard: every target browser has it.
   - Add a short English comment above the new lines. The browser keeps the mode on the current history entry, so 'manual' here stops Back and Forward from restoring this entry's old scroll position after the scroll above (audit 2026-12-07, claim 6). A pushState copies the mode onto the next entry, and after Forward onto this entry the mode is already 'manual'. So the cleanup writes 'auto', the mode every other route uses, and never a value read here.
   - Do not touch router.jsx, main.jsx, Shell.jsx or any other app file, and do not set the mode anywhere global.

6. Run the page's test file: all 42 tests pass. Commit the fix.

7. Build the change: `npm --prefix app run build -- --outDir "$S/dist-after" --emptyOutDir`. Run the probe against it: `PROBE_DIST="$S/dist-after" WRANGLER=W node P > "$S/probe-after.txt"`. Expect `PASS back-forward push` for both engines and `PROBE PASS 2 checks`. Commit the probe.
  </action>
  <verify>
    <automated>S="${TMPDIR:-/tmp}"; S="${S%/}/sprinkles-dou"; P=.planning/quick/261207-dou-bug-privacy-back-forward-heading-off-screen-on-privacy-what/261207-dou-back-forward.mjs; npm --prefix app test -- src/ui/PrivacyPage.test.jsx && test "$(grep -v '^[[:space:]]*//' app/src/ui/PrivacyPage.jsx | grep -cF "scrollRestoration = 'manual'")" -ge 1 && test "$(grep -v '^[[:space:]]*//' app/src/ui/PrivacyPage.jsx | grep -cF "scrollRestoration = 'auto'")" -ge 1 && test "$(grep -rlF scrollRestoration app/src | grep -v '\.test\.')" = "app/src/ui/PrivacyPage.jsx" && test "$(grep -cF scrollRestoration app/src/ui/PrivacyPage.test.jsx)" -ge 4 && git diff --quiet 6aa1b42e -- app/src/router.jsx app/src/main.jsx app/src/ui/Shell.jsx && grep -qF 'FAIL back-forward push (webkit)' "$S/probe-before.txt" && grep -qF 'FAIL back-forward push (chrome)' "$S/probe-before.txt" && npm --prefix app run build -- --outDir "$S/dist-after" --emptyOutDir > /dev/null && PROBE_DIST="$S/dist-after" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node "$P" > "$S/probe-after.txt" && grep -qF 'PASS back-forward push (webkit)' "$S/probe-after.txt" && grep -qF 'PASS back-forward push (chrome)' "$S/probe-after.txt" && grep -q '^PROBE PASS ' "$S/probe-after.txt"</automated>
  </verify>
  <done>Gate baselines recorded at planning: PrivacyPage.jsx's uncommented `scrollRestoration = 'manual'` lines [HEAD=0 EXPECT>=1] and `scrollRestoration = 'auto'` lines [HEAD=0 EXPECT>=1]; the non-test files under app/src naming scrollRestoration are exactly app/src/ui/PrivacyPage.jsx (none at HEAD); scrollRestoration lines in PrivacyPage.test.jsx [HEAD=0 EXPECT>=4]; page tests [HEAD=38 EXPECT==42, all passing]. The unchanged build fails `back-forward push` in WebKit and Chrome, and the changed build passes both. Commits: failing tests, then the fix, then the probe.</done>
</task>

<task type="auto">
  <name>Task 2: The other arrivals and Back everywhere else, measured before and after; first-load conformance and full suite</name>
  <files>.planning/quick/261207-dou-bug-privacy-back-forward-heading-off-screen-on-privacy-what/261207-dou-back-forward.mjs</files>
  <action>
1. Extend the probe at P with these cases, each in both engines and each in a new context unless stated. Use the same helpers and the same READ/PASS/FAIL lines. The final count covers every case.
   - `back-forward advice link`: the iPad Safari tab path, as privacy.mjs ran it.
     - The context has userAgent 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15' and hasTouch true.
     - An init script defines Navigator.prototype.maxTouchPoints as 5 when it reads under 2. It also defines Navigator.prototype.vendor as 'Apple Computer, Inc.' when it reads otherwise: Chrome reports Google's vendor, and without that Home draws no advice link there.
     - Goto "/", wait for `.home__foot`, then click the link named 'Add Sprinkles to Home Screen' (getByRole link). Then toBottom, Back, Forward. Same check as `back-forward push`.
     - If the link is missing, print `FAIL back-forward advice link (<engine>) link missing`.
   - `back-forward hash change`: goto "/" and wait for `.home__foot`. go to /privacy, then go to /privacy#what-stays (the same page instance, hash added). toBottom, Back (to /privacy), Forward. Same check.
   - `reload`: go to /privacy#what-stays from "/", toBottom, page.reload, wait for `#what-stays`, then settle 600 ms. Same check (decision 43, first load). It passed at planning on both builds; it is here so that the change cannot break it.
   - `restore /components` and `restore /privacy`, one context each. From "/", go to the route and settle 900 ms. scrollTo 700 and settle 300 ms. go to /privacy#what-stays, settle 600 ms, Back, settle 900 ms. Pass when the path is the route again, scrollY is within 1 of 700 and history.scrollRestoration reads 'auto'. Do not use /ingredients: its list loads after the restore, so it lands at 0 even on the unchanged build (planner's control run).
   - `mode after Home link`: from "/", go to /privacy#what-stays, settle 600 ms. Click the first link named 'Home' and settle 500 ms. Pass when the path is "/" and history.scrollRestoration reads 'auto'. This is the case where the cleanup matters: in both engines a push from the marked entry copies 'manual' onto "/".

2. Run the probe against both builds. If TMPDIR was cleared, rebuild with the commands of Task 1 steps 1 and 7. dist-before needs the batch base's code. Do not stash or revert the working tree for it. Build it from a temporary worktree instead: `git worktree add --detach "$S/base" 6aa1b42e`, build with `--outDir "$S/dist-before"` (that worktree's app has no node_modules, so symlink this tree's app/node_modules into it first), then `git worktree remove --force "$S/base"`.
   - `PROBE_DIST="$S/dist-before" ... > "$S/probe-before.txt"` (exits 1). Expected, as measured at planning: `back-forward push`, `back-forward advice link` and `back-forward hash change` FAIL in both engines, 6 FAIL lines. `reload`, `restore /components`, `restore /privacy` and `mode after Home link` PASS in both, 8 PASS lines.
   - `PROBE_DIST="$S/dist-after" ... > "$S/probe-after.txt"`. Expected: every line PASS, last line `PROBE PASS 14 checks` (seven cases, two engines).
   - If a reading departs from these expectations, record it in SUMMARY and stop. Do not change the check to fit.

3. Run the policy page's conformance against the changed build, unchanged: `PROBE_DIST="$S/dist-after" node .planning/phases/15-sprinkles-opens-with-no-connection/15-policy-conform.mjs --selftest > "$S/policy-after.txt"`. Its last line must be `CONFORM PASS <n> elements`, with the `arrival` lines (first load, hash change, Page title) all PASS. It serves through 08-walk-server.mjs, not Vite.

4. Run the full suite: `npm --prefix app test` (the tabindex scan included). Note it in SUMMARY. The orchestrator runs 15-check.sh after the merge. This plan does not run it, deploy, or start any Vite process.

5. Commit the extended probe. In the SUMMARY, write:
   - A readings table of heading top, bar bottom, focus and scrollY for every case, engine and build, copied from the READ lines.
   - The policy-conform last line and the suite totals.
   - That the bug row is `bug-privacy-back-forward-heading-off-screen`, for the orchestrator. The executor has no Mark's List access and writes no row.
   - A "Deferred Human Verification" block for the iPad, with set-up unnumbered, then one numbered step per line:
     1. Open Sprinkles in a Safari tab.
     2. On Home, tap Add Sprinkles to Home Screen. Expect: the What stays on this device heading at the top, under the bar.
     3. Scroll to the bottom of the page.
     4. Tap Back in Safari's toolbar. Expect: Home.
     5. Tap Forward. Expect: the What stays on this device heading at the top, under the bar, again.
     The pass rule follows unnumbered. Say that the probe's `back-forward advice link` case walked these steps in Playwright WebKit with the iPad user agent, and that no reading is from a device.
  </action>
  <verify>
    <automated>S="${TMPDIR:-/tmp}"; S="${S%/}/sprinkles-dou"; P=.planning/quick/261207-dou-bug-privacy-back-forward-heading-off-screen-on-privacy-what/261207-dou-back-forward.mjs; ( for c in 'back-forward push' 'back-forward advice link' 'back-forward hash change'; do for e in webkit chrome; do grep -qF "FAIL $c ($e)" "$S/probe-before.txt" || exit 1; done; done ) && grep -qx 'PROBE FAIL 6 lines' "$S/probe-before.txt" && npm --prefix app run build -- --outDir "$S/dist-after" --emptyOutDir > /dev/null && PROBE_DIST="$S/dist-after" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node "$P" > "$S/probe-after.txt" && grep -qx 'PROBE PASS 14 checks' "$S/probe-after.txt" && PROBE_DIST="$S/dist-after" node .planning/phases/15-sprinkles-opens-with-no-connection/15-policy-conform.mjs --selftest > "$S/policy-after.txt" && grep -q '^CONFORM PASS ' "$S/policy-after.txt" && npm --prefix app test</automated>
  </verify>
  <done>Against the changed build, the probe prints 14 PASS lines and `PROBE PASS 14 checks`. Against the unchanged build, the three back-forward cases fail in both engines [6 FAIL lines], while `reload`, `restore /components`, `restore /privacy` and `mode after Home link` pass in both [8 PASS lines]. 15-policy-conform.mjs --selftest ends `CONFORM PASS`. The full suite passes. SUMMARY holds the readings table, the bug row id and the iPad steps.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| page → browser session history | PrivacyPage writes history.scrollRestoration, which the browser keeps per entry and copies onto entries pushed from it; every route's Back behaviour reads it. |
| executor → Mark's running preview and the deployment | PID 14958 serves app/dist on the LAN; app/dist is what gets deployed. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261207-dou-01 | Tampering | PrivacyPage [hash] effect cleanup (app/src/ui/PrivacyPage.jsx) | medium | mitigate | The cleanup writes the literal 'auto', never a value read at mount, so the 'manual' a push copies onto the next entry (measured in both engines) is overwritten. Pinned by the jsdom test that mounts on an already-'manual' entry and by the probe's `mode after Home link`, `restore /components` and `restore /privacy` cases. Only PrivacyPage.jsx names scrollRestoration outside tests (gate EXPECT==1). |
| T-261207-dou-02 | Denial of service | Mark's preview (PID 14958) and app/dist | medium | mitigate | Every build goes to `${TMPDIR}/sprinkles-dou` with --outDir; the probe and 15-policy-conform.mjs serve through wrangler dev or 08-walk-server.mjs on ephemeral 127.0.0.1 ports; no vite dev or preview starts; PID 14958 is never signalled; 15-offline-walk.mjs and 15-policy-conform.mjs refuse PROBE_DIST=app/dist. |
| T-261207-dou-03 | Tampering | live deployment | medium | mitigate | No deploy.mjs, deploy-spike.mjs or wrangler deploy runs; wrangler runs only as `dev` inside startServer. |
| T-261207-dou-04 | Information disclosure | the probe | low | accept | It reads only DOM geometry, focus and the history mode of a local build with seeded data, and talks only to 127.0.0.1. |
| T-261207-dou-SC | Tampering | npm installs | low | accept | No package is installed, added or upgraded. |
</threat_model>

<verification>
- `npm --prefix app test -- src/ui/PrivacyPage.test.jsx`: 42 tests pass. The four new ones fail on the old code (the RED commit precedes the fix commit in `git log`).
- Probe at P: the unchanged build fails the three back-forward cases in WebKit and Chrome and passes the other four, and the changed build prints `PROBE PASS 14 checks`.
- `PROBE_DIST="$S/dist-after" node .planning/phases/15-sprinkles-opens-with-no-connection/15-policy-conform.mjs --selftest` ends `CONFORM PASS`.
- `npm --prefix app test`: the full suite passes.
- `git diff 6aa1b42e --stat` names only app/src/ui/PrivacyPage.jsx, app/src/ui/PrivacyPage.test.jsx and the probe, plus this item's SUMMARY.
- Not run here, by the batch's rule: 15-check.sh and the full suite after the merge (orchestrator); any deploy; any device check.
</verification>

<success_criteria>
- After Back then Forward to /privacy#what-stays, the focused heading stands at the top under the bar in WebKit and Chrome, from a router push, from the advice link (iPad UA) and after a hash change.
- Back restores scroll on /components and /privacy (no hash) exactly as before, and no entry but a #what-stays entry is ever 'manual'.
- First-load and hash-change arrivals still conform (15-policy-conform.mjs CONFORM PASS); no new words on screen.
- Only PrivacyPage.jsx changes in app/src (plus its test).
</success_criteria>

<output>
Create `.planning/quick/261207-dou-bug-privacy-back-forward-heading-off-screen-on-privacy-what/261207-dou-SUMMARY.md` when done
</output>
