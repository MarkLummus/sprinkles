# Review of all testing in Sprinkles, at commit a88af9ed

Nothing was changed, committed, pushed or deployed. Everything ran in a copy at `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/repo`; that copy is clean again (`git status` empty).

**Left out, because of the coordinator's stop at 16:16 UTC:** the browser probes against mutated builds. Three were planned (the gjd probe on a draft fault, b6q and r76 on a rename fault, gjd and r76 on a layout fault). Only the clean baseline of the three plain-build probes finished. One of my gjd probe runs overlapped the start of your release check by about 90 seconds before I stopped it; if a timed check there reads oddly, that is a possible cause.

## 1. Verdict

The core of the suite earns its place. I broke production code in 80 places that matter and Vitest caught 69 by a test of behaviour, 6 only by a test that reads source text, and missed 5. The waste is at the edges: tests that hold CSS text, markup and source text, and a release check that grows by one probe per fix and never sheds one. The weakest high-risk spot is recording a batch: three faults in `useBatchRecording.js` were caught only by accident. Most of the suite should stay; the gain is in the rules for new tests and the release list, not in a large deletion.

## 2. What I measured

- **Size:** 234 Vitest files, 8,687 tests, 113,852 lines, against 40,962 lines of source (2.8 to 1). Since 15 December: tests +33,584 lines, source +9,234, probe scripts +10,975.
- **Time:** the full suite takes 67 s wall, 315 s CPU and 581 s of test time. jsdom is 72% of the test time.
- **Slowest files** (all under `/Users/mark/Documents/projects/sprinkles/app/`):

| File | Seconds |
|---|---|
| `src/ui/RecipePage.otherTab.test.jsx` | 63.5 |
| `src/ui/RecipePage.oneDraft.test.jsx` | 56.8 |
| `src/ui/DeviceState.events.test.jsx` | 55.2 |
| `src/ui/RecipePage.misfit.test.jsx` | 49.2 |
| `tests/sync-ladder.test.js` | 47.4 |
| `src/ui/RecipePage.place.test.jsx` | 36.3 |
| `tests/components-ring.test.js` | 30.4 |
| `worker/import-behind.workers.test.js` | 20.8 |

- **Why they are slow:** 173 waits of the form `settle(() => false, N)` in six files. Each one sleeps in real time for nothing to happen.
- **Coverage** (node and jsdom): 93.1% of lines, 88.7% of branches. It says little here, since nearly everything is executed. The exceptions matter: `src/main.jsx` 0%, `src/ui/NotebookRedirects.jsx` 0%, `sw/sw.js` 0%, `src/ui/useBatchRecording.js` 80%.
- **Mutation:** 83 full-suite runs, one fault each, plus 30 scoped runs that each deleted one CSS declaration. Sampled: figures, version and batch saves, drafts, both copies of the merge rule, the device's pull rule, the sync engine, the Worker's SQL, the sign-in check, the first copy, import, the database upgrade, print pagination, boot, the service worker, and approved wording.
- **Order and flakiness:** a run shuffled inside files (seed 20261229) had 0 failures of 8,687. Across about 87 full runs one test failed for no reason of the mutation.
- **Release check:** 22 entries, 41 runs, about 2,130 check executions. It took 38.6 min on 24 December and 48.2 min on 27 December. Ten passes are recorded in four days.

## 3. Layers and classes

| Layer or class | Files / tests / lines | Time | What it alone can catch | Judgement |
|---|---|---|---|---|
| ESLint | 1 config | 2.9 s | Imports across boundaries, markup as HTML, unused code | Keep and grow; it is two days old and the scans predate it |
| Domain, pure | 38 / 1,591 / 14,421 | 1.9 s | Figures, the merge and pull rules, pagination, words | Best value in the suite; alone caught 4 of my faults |
| Seed data | 4 / 156 / 1,656 | 0.1 s | Seed shape; the tightest numeric check of the balance | Keep |
| Store over fake-indexeddb | 24 / 804 / 10,712 | 11 s | Transactions, guards, import, lease | Keep; alone caught 7 |
| Client, sync engine, first copy | 4 / 205 / 2,610 | 16 s | Retry, send order, lost replies | Keep; alone caught 3 |
| Two-device ladder, chaos, fake store | 3 / 117 / 1,920 | 48 s | Multi-step scenarios between devices | Keep, but point it at the real Worker; alone caught 0 of 10 |
| Worker in workerd with D1 | 9 / 245 / 2,774 | 23 s | SQL guards, competing sends, the contract | Keep; alone caught 4, all SQL |
| Worker, service worker, offline in node | 9 / 305 / 1,688 | 0.4 s | Sign-in reasons, route lists | Keep |
| UI static markup | about 29 / 1,273 / 15,600 | 11 s | Rendered words and attributes | Mixed; breaks on harmless change |
| UI in jsdom | 84 / 2,527 / 48,540 | 421 s | Effects, focus requests, notices, wiring to the store | Keep; needs a shared kit; 24% of its lines are per-file setup |
| CSS text | 11 / 679 / 6,165 | 0.1 s | Token discipline | Keep about 75 generic tests; the roughly 350 declaration pins are unproven |
| Source scans | 13 / 533 / 3,277 | 0.1 s | Rules about source shape | Move what ESLint can hold; keep the SQL and comment scans |
| Database upgrade trials | 6 / 50 / 1,831 | 0.5 s | "A profile at 10 or above keeps every record" | Keep the 10, 11, 12 trials; thin the old reset |
| Scripts (deploy, release check, converter) | 6 / 420 / 3,308 | 14 s | Deploy gates | Keep |
| Browser inside Vitest | 2 / 21 / 943 | 34 s | Focus rings, hit areas, a real page load | Keep |
| `node --test` for hooks and the List | 3 / 92 / 323 | 0.3 s | Hook rules | No command runs them |
| Release check | 11 scripts / 8,934 lines | 48 min | Real locks, windows, focus, the real Worker over wrangler | Keep the class; add a budget and an exit |
| Other browser scripts under `.planning` | 291 of 302 | never rerun | Nothing now | Print, offline, upgrade and Tab walks are among them |
| Deploy gates and the outside check | in `deploy.mjs` | — | That every address is behind the login | Keep; it cannot show the app works signed in |
| Device checks by Mark | outside the repository | — | Hardware Tab, touch, Safari print, Home Screen, real sign-in | Not examined |

**What you did not list:**
- 31 tracked test files of an old copy at `/Users/mark/Documents/projects/sprinkles/phase-0-audit-2026-09-11/tmp/app`.
- Four probe tests at `/Users/mark/Documents/projects/sprinkles/.planning/architecture-reviews/2026-12-27/probes`, whose config points at a scratch folder that is gone.
- The deploy command's own gates and outside check.
- The D1 upgrade trial in `worker/schema.workers.test.js`.
- `npm test` will fetch `https://workers.cloudflare.com/cf.json` on the first run after 12 January. Miniflare refreshes its cache after 30 days and the cached file is dated 13 December. My runs made no such request; the file's date is unchanged.

## 4. Remove

All claims here rest on which tests failed under my mutations. I did not delete the files and run again.

1. **The two stale copies named above.** Nothing runs them, so nothing is lost.

2. **Duplicates of the old-profile reset: 6 tests, about 300 lines.**
   - Files: `/Users/mark/Documents/projects/sprinkles/app/tests/db-reset.test.js` (3 tests), the version 6 and version 8 cases in `/Users/mark/Documents/projects/sprinkles/app/src/store/db.test.js`, and the version 8 case in `/Users/mark/Documents/projects/sprinkles/app/src/store/library.test.js`.
   - Why: `db.js` has one branch, `oldVersion > 0 && oldVersion < 10`, tested from versions 3, 5, 6, 7, 8 and 9. Version 10 dates from 18 October and the hosted address from December, so no profile at sprinkl.es can be below 10. Only an old LAN preview profile can take the branch.
   - What still catches the fault:
     - Reset reaching version 10 (real records dropped): 8 tests fail, none of them in the six.
     - Reset switched off: still caught by the version 9 case in `tests/db-upgrade-11.test.js` and the version 5 and 7 cases in `db.test.js`.
     - Reset only at exactly 9: still caught by the version 5 and 7 cases.
     - The figures case in `db-reset.test.js` also failed under three figure faults; each has at least four other catchers.

3. **28 tests in `/Users/mark/Documents/projects/sprinkles/app/src/ui/RecipePage.shell.test.js` that ESLint now holds:** 9 "imports nothing it does not use", 14 "render as text, never as markup", 5 "domain modules stay pure". A planted unused import was reported by both; planted markup and planted domain imports by ESLint.

4. **About 60 tests that pin `tabindex` per component, across 40 files.** Removing the `tabIndex` from the shared `Button.jsx` failed 72 tests in 24 files. `src/ui/controls.test.jsx` (2) and `src/ui/tabindex-scan.test.js` (1) catch it without the rest. A link that lost its `tabIndex` was caught by the scan.

5. **Nine trivial tests.** Three "its own test file carries no environment docblock" cases, and the "is exported as a function" assertions in `/Users/mark/Documents/projects/sprinkles/app/src/ui/useBelowDesktop.test.js`.

## 5. Unproven: candidates I could not show

- **CSS declaration pins, about 350 tests.** Deleting one random declaration was caught 7 times in 30. Writing one rule as two equal rules failed 1 test; renaming one class consistently failed 16. I could not show that a browser check catches what they catch.
- **Markup structure pins**, for example the 273 tests in `src/ui/BatchRow.test.jsx`. Reordering two attributes on the shared button failed 34 tests in 7 files. In jsdom tests 1,558 of 2,401 `querySelector` calls select by class name, 293 distinct names.
- **The other 51 tests in `RecipePage.shell.test.js`.** They pin which module owns which setter. They are also the only catch for three recording faults (section 6), so they cannot go before those tests exist.
- **The ladder against the fake store.** It caught 10 of my faults and none alone. My faults were single points and its value is in sequences, so I do not call it removable.
- **Release probes that run tables through a browser.** 261224-62h is a three-by-four matrix of batch parts in two engines, 398 s. 261223-rsk is 868 s, 30% of the check. By the project's own rule, save order and conflicts belong in Vitest and workerd. Showing it needs those probes run on mutated builds with wrangler, which I did not do.
- **About 72 tests that pin an absence of something retired.**
- **`scripts/convert-ingredient-seed.test.mjs` is not removable.** The converter ran once in October, but its tests and `src/data/library-seed-db.test.js` were the only catch for a small PAC error.
- **The TASTE-03 cases in `tests/db-upgrade-10.test.js`.** They test marks surviving table changes but are built on the version 9 reset. Move them onto a fresh profile; do not delete them.

## 6. Correct

In order of severity.

1. **A test named for a behaviour that asserts a constant.** `/Users/mark/Documents/projects/sprinkles/app/src/ui/RecipePage.test.jsx:834`:
   ```js
   it('gives a recoverable storage failure without discarding the draft', () => {
     expect(BATCH_SAVE_ERROR).toBe('Couldn’t save the batch. Try again.');
   });
   ```
   I made a failed new-batch Save close the pen and delete the draft in silence. No behavioural test failed; one source-text test did. Fix: one jsdom test where `saveBatch` rejects, asserting the pen is open, the words and the draft remain, and the sentence is said. The same for Correct.

2. **Recording a batch is held by accident.** In `/Users/mark/Documents/projects/sprinkles/app/src/ui/useBatchRecording.js`, a problem chip wired to the wrong list and a step change that is not kept were each caught only because an import became unused. A miswire that leaves both imports used would pass everything. Coverage agrees: `handleChangeDefect`, `handleToggleDeclaredDefect`, `handleChangeStepChange`, `handleClearAxisMark` and `handleUndoRemove` are never called. Fix: in `RecipePage.recordTasting.test.jsx`, press each control and assert the saved batch.

3. **The first copy's revision is never checked against the store.** `/Users/mark/Documents/projects/sprinkles/app/src/central/firstCopy.test.js:103` asserts `rev: 1` on a seed record whose rev is 1. Giving every base rev 1 failed one test, in `sync.test.js`, about something else. Fix: copy a record the store holds at rev 3 and assert base rev 3.

4. **A test that asserts inside an 80 ms real-time window.** `/Users/mark/Documents/projects/sprinkles/app/src/ui/RecipePage.oneDraft.test.jsx:948-970` delays `deleteDraft` by a timer, waits 30 ms and expects the hold. It failed once in about 87 runs, under a figures mutation. Fix: hold the delete with a promise gate, as `heldCall` does a few lines above.

5. **The algorithm tests pass for another reason.** Removing `algorithms: ['RS256']` from `/Users/mark/Documents/projects/sprinkles/app/worker/auth.js` failed nothing. The HS256 and `none` cases in `worker/auth.test.js` pass because jose refuses them against an RSA key anyway. Fix: one token signed RS512 with the right key, refused. The real risk is small.

6. **The printed-sheet check is too loose to hold the arithmetic.** `/Users/mark/Documents/projects/sprinkles/app/src/domain/composition.test.js` asserts within 0.1. A lactose fraction of 0.55 and a PAC divided by a slightly wrong mass both passed it and were caught only elsewhere. Fix: one hand-computed fixture with round numbers, asserted to three places.

7. **73 fixed sleeps in tests and 275 in the listed probes.** Three intermittent tests were fixed on 16 December for this cause.

8. **A tautology.** `composition.test.js`, "reports a single row as 100% of batch", divides a number by itself.

## 7. Missing, by risk

1. **A Save the store fails** (quota, an aborted transaction) on Record batch and Correct. Layer: jsdom.
2. **The tasting controls writing the right record.** Layer: jsdom.
3. **Boot wiring.** Removing `repository.beforeStepAside(flushAllKeptDrafts)` from `src/main.jsx` failed nothing, so at the next database version typed words can be lost when a tab steps aside. The seed switch there is held only by a regex. Layer: jsdom, once boot is a function that can be called; and the upgrade walk at the next version bump.
4. **Print in WebKit.** Print is the core value, and the release check has three print checks, all about the status item. Pagination is tested only with made-up measures. `sheetpages-verify.mjs` and `11-print-check.mjs` exist under `.planning`; I did not check they still run. Safari's own print stays a device check.
5. **Opening with no connection.** `sw/sw.js` is held by a text-shape test, and the release list runs the offline walk only as a helper. Layer: one browser check: load, cut the network, reload.
6. **The store in real WebKit.** Every repository test runs on fake-indexeddb, which keeps a transaction alive in ways Safari may not. Layer: a small set of repository cases in a Playwright WebKit page. I found no recorded bug of this kind; this is a judgement of risk.
7. **Layout.** Deleting the kept-draft block's bottom padding passed all 8,687 tests. Whether the gjd probe's board measures catch it is the experiment I could not finish.
8. **Old addresses.** `NotebookRedirects.jsx` has no test; a broken `/recipe/:id` redirect failed nothing. Layer: jsdom, two cases.
9. **A pull page that does not move on.** The guard at `src/central/sync.js:386` is untested. Layer: node, one case.
10. **Date and random calls in the domain.** A planted `Date.now()` and `Math.random()` in `src/domain` was caught by nothing. Layer: ESLint.

## 8. The shape I propose

**Layers, one sentence each:**
- **ESLint:** every rule about source shape (who imports what, forbidden calls, required attributes); never a regex over files.
- **Domain:** every figure, rule, decision table and sentence, with literal expected values; no store, no DOM.
- **Store:** what needs a transaction, an order or an abort; no React.
- **workerd:** SQL, competing sends, the contract, and two devices against the real Worker; the fake store serves jsdom only.
- **jsdom:** effects, focus requests, notices and the wiring from a control to a saved record, found by role, label and words; not layout, not class names.
- **Browser, on the release list:** layout against the board, real focus, locks across windows, page lifecycle, the service worker, print media; no tables of cases.
- **Device:** what only the iPad, iPhone or Safari can tell, as a List row, device-unverified until Mark passes it.

**A new test finds its place by the first question it answers yes to:** a source rule, a pure rule, a transaction, SQL or two devices, React wiring, a real engine, a real device.

**Rules a program can hold:**
1. Move the tab-stop, raw-control, network and `idb` scans into ESLint. I tried it: about 12 lines of config reported all four planted breaches. On the clean tree it reported only `GraduatedRule.jsx:80`, the one exemption the scan already allows. The trial config is `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/eslint.experiment.config.js`.
2. ESLint for test files: no bare timer sleep outside one shared kit, and no reading of `src/**` as text outside one folder of rule tests.
3. One shared kit for jsdom tests (mount, press, type, wait until, two windows, media queries). Today 23 files define their own `settle` and 39 their own `matchMedia`.
4. The release list gets a time budget and each entry states what only it can catch. `release-check.mjs` already measures seconds; it should refuse a list over budget, so a new probe displaces an old one.
5. Keep a mutation command for high-risk changes: break the changed lines and show the new tests fail. It would have caught items 1 to 3 of section 6. My harness is 60 lines.
6. Run the three `node --test` files from one command.

**Cost:** the suite's 67 s is not the problem. The costs are the 48-minute release check run ten times in four days, files of 1,500 to 3,200 lines that an agent must read to edit, and nearly five lines of test and probe per line of source in the last fortnight.

## 9. Order of work, safest first

1. Delete the two stale copies. Saves confusion; no risk.
2. Add the missing tests of section 7, items 1 and 2, and correct section 6, item 1. Protects recorded batches.
3. Correct section 6, items 3 to 6: four small edits.
4. Move the scans into ESLint, then remove the 28 duplicate shell tests and the scanner's own tests. Saves about 700 lines.
5. Remove the six duplicate reset tests. Then ask Mark whether the reset branch itself can go; that is his decision, since it changes what an old LAN profile does.
6. Extract boot from `main.jsx` into a function and test it. Protects drafts at the next database version. It is a structure change, so it needs Mark's yes.
7. Write the jsdom kit and replace the 173 unconditional waits. My estimate is that the suite's wall time roughly halves; I did not measure it.
8. Put a budget on the release list; add a print check and an offline check; move the 62h matrix into Vitest and workerd once it is shown that they catch the same faults.
9. Run the ladder against the real Worker.
10. Only then decide on the CSS and markup pins, with board checks in a browser to replace them.

## 10. What I did not check

- The probes on mutated builds, as said at the top. So what the browser layer alone catches, and what it repeats, is argued here, not shown, apart from the clean baseline (b6q 14 checks in 14 s, r76 54 in 11 s, gjd 62 in 109 s, all passing in my copy).
- No walk and no probe that needs wrangler was run. Release times are from the records in `.git/release-check`.
- Mark's List and the device checks.
- I read a small part of 114,000 lines of tests closely. The static scan found few tests with no assertion, and those I opened used helpers that assert. I did not hunt further for names that differ from their checks.
- A full hunt for tests of retired features.
- Whether a mutant I call caught was caught for the right reason, beyond the cases named.
- Shuffling the order of files, and repeated runs to estimate flakiness properly.
- Nothing was run on the iPad, iPhone or Safari; every statement about WebKit behaviour is device-unverified.

## Scripts and raw output

All under `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/`.

**Scripts:**
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/mutate.mjs` (the harness)
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/mut1.json`, `mut2.json`, `mut3.json`, `mut5.json`, `mut6.json`, `mut7.json`, `mut_css.json` in the same folder (the mutations)
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/gen_css_mut.mjs`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/plants.mjs`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/probe_run.mjs`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/sole_catch.mjs`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/ast_scan.mjs`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/flake_scan.mjs`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/scripts_inventory.mjs`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/scripts_coverage.mjs`

**Output:**
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/out/mutations/summary.tsv` (one line per mutation; a JSON file per mutation beside it names the failing tests)
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/out/inventory.txt`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/out/coverage.txt`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/out/ast_scan.txt`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/out/plants.txt`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/out/eslint_experiment_clean.txt`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/out/eslint_experiment_plants.txt`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/out/shuffle.json`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/out/release_times.txt`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/out/probes/summary.tsv`
- `/private/tmp/claude-501/s/005487959964/scratchpad/fable-tests/out/baseline.json`

The copy holds one extra package, `@vitest/coverage-v8`, installed there only.
