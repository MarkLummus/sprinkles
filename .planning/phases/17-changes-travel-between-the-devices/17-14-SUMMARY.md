---
phase: 17-changes-travel-between-the-devices
plan: 14
subsystem: sync-walk
tags: [walk, webkit, chrome, two-devices, rows, mark-list]
requires:
  - phase: 17
    provides: "the sync engine, the bar item, This device, notices and pens (plans 17-08 to 17-13, 17-19)"
provides:
  - "17-sync-walk.mjs: a browser walk of changes travelling between two devices, in 14 modes, WebKit and Chrome"
  - "17-device-checks.md: 14 rows for Mark's List (6 before the deploy, 8 after)"
affects: [17-15, 17-16]
tech-stack:
  added: []
  patterns:
    - "two devices as two browser contexts of one engine against the real Worker and a local D1"
    - "offline made by aborting a context's /api/ route, never context.setOffline"
key-files:
  created:
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
    - .planning/phases/17-changes-travel-between-the-devices/17-device-checks.md
  modified: []
key-decisions:
  - "A failing check that names a page or engine defect stays failing; the walk was fixed only where the walk was wrong"
status: complete
actuals:
  tokens: 33000
  tasks: 3
  commits: 3
plan_head_before: d7ff809dcda53b4936bac214aa11a64883953d30
plan_head_after: 15192aeae14e22bae2a2cda6ea32cf9219a5e8a1
commits: 3
duration: one session
completed: 2026-12-16
---

# Phase 17 Plan 14: The two-device walk and the rows for Mark's List Summary

A walk that puts two devices (two browser contexts, one engine) against the real Worker and a local D1 and reads every word from the page, in 14 modes and both engines, with the rows Mark answers before and after the deploy. Nine modes end WALK PASS. Four end WALK FAIL on lines that report what the app does not do; none of those lines was weakened or skipped, and nothing under `app/` was touched.

## Commits

- `01f3e32b` feat(17-14): the two-device walk, one edit travels in WebKit and Chrome (Task 1, the tracer)
- `63cc70d5` feat(17-14): every other mode of the two-device walk, in WebKit and Chrome (Task 2)
- `15192aea` docs(17-14): Phase 17 rows for Mark's List, six before the deploy and eight after (Task 3)

(This SUMMARY follows as one more commit.)

## Results by mode and engine (final runs, each engine on its own local entry)

| Mode | WebKit | Chrome |
| --- | --- | --- |
| default | 15 pass, 0 fail | 15 pass, 0 fail |
| `--clash` | 18 pass, 0 fail | 18 pass, 0 fail |
| `--late` | 10 pass, 0 fail | 10 pass, 0 fail |
| `--pens` | 13 pass, 1 FAIL | 13 pass, 1 FAIL |
| `--two-tabs` | 15 pass, 3 FAIL | 15 pass, 3 FAIL |
| `--signin` | 11 pass, 0 fail | 11 pass, 0 fail |
| `--offline` | 5 pass, 1 FAIL | 5 pass, 1 FAIL |
| `--couldnt-check` | 23 pass, 0 fail | 23 pass, 0 fail |
| `--set-aside` | 10 pass, 0 fail | 10 pass, 0 fail |
| `--import` | 11 pass, 0 fail | 11 pass, 0 fail |
| `--print` | 3 pass, 0 fail | 3 pass, 0 fail |
| `--narrow` | 36 pass, 4 FAIL | 36 pass, 4 FAIL |
| `--recount` | 4 pass, 0 fail | 4 pass, 0 fail |

Whole-mode last lines: default `WALK PASS 30 checks`; `--clash` `WALK PASS 36 checks`; `--late` `WALK PASS 20 checks`; `--pens` `WALK FAIL 2 lines`; `--two-tabs` `WALK FAIL 6 lines`; `--signin` `WALK PASS 22 checks`; `--offline` `WALK FAIL 2 lines`; `--couldnt-check` `WALK PASS 46 checks`; `--set-aside` `WALK PASS 20 checks`; `--import` `WALK PASS 22 checks`; `--print` `WALK PASS 6 checks`; `--narrow` `WALK FAIL 8 lines`; `--recount` `WALK PASS 8 checks`. `--serve-lan` is not a walk; it was written and syntax-checked but not started (it would open a port on the Mac's LAN address; the verify loop does not list it).

The Task 2 verify command in the plan stops at the first mode whose last line is not WALK PASS, so it would end WALK FAIL at `--pens`. Each mode was run to the end on its own instead.

## `--recount` readings

Store change to the waiting count in the bar, read in the page with its own clock (`performance.now`), the median of three, at 539 records (39 seed records plus 500 batches put there by the app's own Import and sent, so each has a base). The figure is that median less the same reading at the seed's 39 records.

```
INFO recount-ms webkit 28.0 (store change to the bar's count at 539 records: 34.0 ms median of 46.0, 34.0, 32.0; at the seed's 39: 6.0 ms median of 6.0, 5.0, 6.0; the figure is the difference)
RECOUNT OVER 25: webkit 28.0 ms for 500 records
INFO recount-ms chrome 48.2 (store change to the bar's count at 539 records: 70.2 ms median of 77.5, 69.1, 70.2; at the seed's 39: 22.0 ms median of 22.0, 21.0, 23.1; the figure is the difference)
```

An earlier WebKit run read 27.0. WebKit's figure is over the 25 ms line on the Mac, so plan 17-16 turns RECOUNT OVER 25 into a todo for the dirty marker (K77). The iPad's own figure is not measured (A4); the Mac's stands for it. The reading includes the store write and the draw as well as the recount, so it overstates the recount alone.

## Defects found (candidate app defects; each left failing)

Evidence pictures are under `/private/tmp/claude-501/s/457082030324/scratchpad/shots/` (a `WALK_SHOTS` folder; the walk keeps one picture per failing step when the variable is set).

1. **A pen's Cancel does not show the change that was held** (`--pens` and `--two-tabs`, WebKit and Chrome). Step: a pen is open with typed words, another device saves over the version, the pen's device pulls and shows the pen sentence, then Cancel. Expected (17-09, 17-12): the page shows the other device's grams (71 g) with "Updated from another device." Found: the page still reads 70 g, the bar reads Up to date, no notice; the syncMeta row for the version still holds `incoming {rev 2}` four seconds later. The change lands only at the next run (a nudge), then with the notice. Picture: `/private/tmp/claude-501/s/457082030324/scratchpad/shots/webkit-pens-cancel.png` (and `chrome-pens-cancel.png`, `webkit-two-tabs-cancel.png`, `chrome-two-tabs-cancel.png`). Seen in the one-tab case (a debug script) too, so it is not a two-tab artefact. The kept draft is deleted and no lock stands at that moment.
2. **A Save in one tab does not show in the other tab's list** (`--two-tabs`, both engines). Tab 1 renames a recipe; tab 2's list keeps the old name and tab 2's bar shows nothing for it. A send-only `ran` message carries no lists and the store-change signal is per tab. This is the known 17-13 gap, near `bug-p17-second-tab-keeps-old-offline-or-signin`; the walk does not assert it as wanted. Pictures: `webkit-two-tabs-list.png`, `chrome-two-tabs-list.png`.
3. **"Up to date." is not said in the region after Offline, Sending, Up to date for three changes** (`--offline`, both engines). Found: the region says only "Offline · 3 waiting."; the bar showed Sending, then Up to date. The send of three changes lasted past 500 ms, so the bar read Sending, and `spokenLine` counts a wait as visible only when it stood through a run end. five-states.html's Notes say Up to date is said after Offline. 17-10's SUMMARY flagged this exact reading as a question. With a single change (a fast run) "Up to date." is said. Picture: `webkit-offline-region.png`, `chrome-offline-region.png`.
4. **The Clear link's tap area stands 4 px past its row** (`--narrow`, both engines, 393 and 375 wide, both entries). `scrollWidth` 357 over `clientWidth` 353 at 393 (339 over 335 at 375). The link's box ends at 377 against a row that ends at 373, still inside the 393 window. The words stay inside their rows, there is no sideways scroll, and every row ends inside the window and the page column; those checks pass. The line follows plan 17-11's rule as the plan words it ("no row's scrollWidth above its clientWidth"); it may be the link's deliberate 44 px tap area, which is Mark's look row to judge (`look-sync-narrow-entry-list`). Pictures: `webkit-narrow-393.png`, `chrome-narrow-393.png`, and the 375 ones.

Known open items on Mark's List, not asserted as wanted by any check: `bug-p17-second-tab-keeps-old-offline-or-signin` (item 2 is near it), `bug-p17-this-device-block-lags-bar-offline` (the default mode reads the This device block as Offline after the online run ended busy; the check reads `Send now` and a lead other than Up to date, not Offline), `bug-p17-stale-rename-over-own-unsent-save` (not run into).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] WebKit contexts block service workers.** WebKit's `context.route` does not see the requests of a page a service worker controls, so the Sending and offline checks saw only the first `/api/copy`. `openDevice` gives WebKit contexts `serviceWorkers: 'block'` (Chrome keeps the worker and routing works). With the worker blocked, `joinDevice` takes about 10 s longer. The walk therefore does not exercise the worker's own offline open in WebKit; Phase 15's walk does.

**2. [Rule 3 - Blocking] `navigator.onLine` is overridden by an init script.** Offline is the context's `/api/` route aborted plus the window's `offline` event plus an init-script override of `navigator.onLine` kept in `sessionStorage['walk-online']`, so a reload keeps it (K79; `context.setOffline` is never used).

**3. [Rule 3 - Blocking] The lock-holder page stands at `/sw.js`.** `/robots.txt` does not exist in the build; `/sw.js` is a plain file with no app and no engine. Per Bishop's executor note, the lock is taken from this second page of the same context, which stays put.

**4. [Rule 1 - Walk bug] Default mode holds the lock across the online event.** The online event's own run would send the change before the press, so Send now had nothing to report. The lock is held across the event and released before the press. The block then reads Offline (the last run ended offline, the online run ended busy), so that check reads the button and a lead other than Up to date.

**5. `--couldnt-check`: the first failing run from Up to date legitimately reads Sending during its tries.** The check was rewritten to: never Up to date through the tries, and a further nudge while Couldn't check stands keeps exactly "This device, Couldn't check".

**6. `--two-tabs`: tab 2's pen is opened before the other device saves**, since tab 2's page load runs an open run that would otherwise pull the change first. An extra check was added: the other device's change pulled by tab 1 shows in tab 2's list (item 2 above) beside the plan's literal "Save in tab 1" check.

**7. `saveOverWithGrams` fills "Version name"** from the page's own `.notebook-helper` "was ..." text, since the version pen refuses a blank name.

**8. `--import`: the "The file was imported. Reload the page to see it." line is not checked.** That line stands only when the file changes the library's catalog (Shell `catalogStale`); the files the walk imports carry the catalog as it was, so the page changes without it. The checks read the stores and the bars instead.

**9. `--print` reads the print route, not the recipe page.** `print.css` hides the shell's chrome under the print medium on the print route only (`.shell:has(.print-route)`), so that is the page the walk prints.

**10. `--set-aside` makes its bad record with a Sheet code of its own** (`WA2K-A5DE`); the first try shared the seed version's code and was refused for that reason, not for the declared scale.

**11. `--narrow`: first phrase and Tab order.** The bar item holds its first phrase as a bare text node, so the walk reads its box from a range. The Tab walk reloads the page first, since Chrome keeps the sequential focus start where the last walk ended (the first Chrome run failed at 600 and 393 for that reason; fixed in the walk).

**12.** A formatting hook reformats `17-sync-walk.mjs` on write, so line breaks differ from what was typed.

None of these touched `app/`.

## Known gaps, not walked

- `--serve-lan` was not started (it would open a port on the Mac's LAN address). It prints `LAN http://<address>:8392/` and stays up until a signal, as Phase 16's mode does, and was written from that mode; run it before the iPad rows.
- The iPad and the iPhone were not walked; the rows are for Mark's hands. WebKit is the Mac's Playwright WebKit, not Safari on the iPad (no hardware Tab, touch or print).
- The Update sentence under 724 ("This device has an older Sprinkles. Update shows here when it is ready. You can still read.") was reached once in WebKit at 600 wide with the dev entry at data version 2 (a debug script, not a walk mode); the deployed site cannot reach it.
- `--late` walks the "has a batch" lock only; the "has a next version" late sentence is in the rows file but has no walk line.
- Couldn't check has no iPad row (the rows file's "Open at UAT" names it); the walk makes it with a 503 on GET /api/changes.
- The three open bug rows are not asserted by any check.

## Known Stubs

None. The walk reads real pages; nothing is mocked except the identity provider in the dev entry and the offline route aborts.

## Threat Flags

None. The walk reaches only the local dev entry and a local D1 (`wrangler d1 execute --local`, `CLOUDFLARE_*` removed from the environment); no remote, deploy or token command exists in the file (the plan's grep reads 0). The rows file holds no email address, account id or token.

## Self-Check

- `17-sync-walk.mjs`, `17-device-checks.md`: present and committed.
- Commits `01f3e32b`, `63cc70d5`, `15192aea`: on the branch.
- `node .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-row-check.mjs .planning/phases/17-changes-travel-between-the-devices/17-device-checks.md` ends `ROWS PASS 14 rows`.
- Rows greps: two `decide-sync-(sending-a-check|unreadable-pull-item)` headings; "Couldn't check" 3; three `decide-` headings; one `## Before the deploy`; `look-sync-page-without-signin` twice; no `p17` in any id.
- Walk greps: `holdSyncLock` 7, `sprinkles-sync` 1, remote or deploy pattern 0, `setOffline(` outside comments 0.
- Full suite once at the end: 213 files, 7163 tests, all passing (the baseline; no move).
- Nothing of this plan's is left running (`pgrep -fl "wrangler|workerd|vite"` shows only the main checkout's `vite preview --host`, pid 14958, which is not mine).

## Self-Check: PASSED

Deploy safety: main is NOT safe to deploy (main holds the sending build of 17-11 and 17-13); plan 17-16 deploys after PHASE17 PASS and Mark's answers.
