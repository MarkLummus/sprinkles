---
phase: quick-261214-dy3
plan: 01
quick_id: 261214-dy3
subsystem: first-copy / Shell polite region
tags: [accessibility, first-copy, polite-region, bug-fix]
status: complete
requirements: [bug-copy-end-not-said-on-policy-page]
key-files:
  modified:
    - app/src/ui/FirstCopyPanel.jsx
    - app/src/ui/Shell.jsx
    - app/src/ui/Shell.firstCopy.test.jsx
  created:
    - .planning/quick/261214-dy3-bug-copy-end-not-said-on-policy-page-while-getting-your-copy/261214-dy3-copy-end-on-policy.mjs
decisions:
  - "The spoken line is derived in FirstCopyProvider from the run (SPOKEN[stateOf(run)], '' while idle); the panel no longer writes it."
commits: 3
plan_head_before: 56638dc124fbd2538d10ec39ac5ebc99815714a1
plan_head_after: 4e0fb8aef0c5620375294193e9be5edc067301c2
actuals:
  tasks: 2
  commits: 3
---

# Quick 261214-dy3: the copy's end is said on the policy page

One-liner: FirstCopyProvider now derives the Shell's spoken first-copy line from the run itself, so the polite region says how Getting your copy ended while the maker is on /privacy, and says it once.

## What changed

- `app/src/ui/FirstCopyPanel.jsx`: the provider's `spoken` useState pair is gone. `spoken` is now `''` while the run is idle and `SPOKEN[stateOf(run)]` otherwise (the panel's own mapping, both module-level and unchanged). `setSpoken` is out of the context value, the memo dependencies and the panel's destructure, and the panel's "region says each state once" effect is removed. The title-focus effect (decision 30) is untouched. The comment above the SPOKEN_* constants now says the provider derives the line.
- `app/src/ui/Shell.jsx`: comment only (first numbered item of the polite-region comment). No code change.
- `app/src/ui/Shell.firstCopy.test.jsx`: one new describe, five tests (Ready, Couldn't finish, Sign in again, No connection, Update needed). Each opens /privacy while the copy is held, lets it end there, reads the region there, then goes Back and checks a MutationObserver on the region records nothing.
- Probe `261214-dy3-copy-end-on-policy.mjs`: a switch-on build served by the probe's own HTTP server with a held `/api/copy` and four endings (a real 302 for Sign in again), in Playwright WebKit and Google Chrome.

No new words, no new live region, no CSS, token, control or link change. Opening /privacy straight still starts no copy (the run starts only when the panel mounts; FirstCopyPanel.test.jsx lines 434-447 pass unchanged).

## Verification

- RED (commit 5e8b23d3): `npm --prefix app test -- src/ui/Shell.firstCopy.test.jsx` gave 5 failed, 33 passed. Failure line, for each of the five: `expected [ 'Getting your copy.' ] to deeply equal [ 'No connection.' ]` (and the same with `'Sign in again.'`, `"Couldn't finish."`, `'Ready.'`; Update needed: `expected [ 'Getting your copy.' ] to deeply equal []`), at the first assertion after the end.
- GREEN (commit 915dd6c3): `npm --prefix app test -- src/ui/Shell src/ui/FirstCopyPanel src/ui/PrivacyPage`: 11 files, 264 passed (259 before plus 5).
- Gates: `setSpoken` count 0 in FirstCopyPanel.jsx and Shell.jsx; `SPOKEN[stateOf(run)]` present once; the bug id present in the test file. The item's commits name only its four files.
- Browser probe, engines Playwright WebKit build 2359 (reports 26.6) and Google Chrome 158.0.8127.108, both with service workers blocked, 1366 by 1024:
  - Build before the fix (`probe-before.txt`, switch-on build of commit 56638dc1): `PROBE FAIL 16 lines`. `PASS working said` 8 of 8; `FAIL end said` 8 of 8; `FAIL said once` 8 of 8. Example: `READ end said ready (webkit) {"path":"/privacy","region":"Getting your copy."}` then `FAIL end said ready (webkit) on /privacy, region reads "Getting your copy.", wanted "Ready."`. (On the old build Back wrote the line, so `said once` showed 1 change record.)
  - Build after the fix (`probe-after.txt`): last line `PROBE PASS 24 checks`. Example: `READ end said ready (webkit) {"path":"/privacy","region":"Ready."}` and `READ said once ready (webkit) {"path":"/","region":"Ready.","records":0}`. Same readings in Chrome.
  - The scratch outputs are in `$TMPDIR/sprinkles-dy3/` (`probe-before.txt`, `probe-after.txt`, `dist-before`, `dist-after`), not committed.
- The full `npm --prefix app test` was not run; the plan leaves that to the coordinator after the batch merge (it includes tabindex-scan.test.js; no link or control was added here).

## Not checked

Nothing was run on a device: the iPad and iPhone were not checked, and no screen reader (VoiceOver or other) was run. The probe reads the region's text and its change records in WebKit and Chrome on a desktop viewport, which shows what a screen reader would be handed, not what it says.

## Deviations from Plan

None. The plan was executed as written. `npm --prefix app ci` was run in the worktree first because it had no node_modules (the plan was silent; the task constraints said to).

## Known Stubs

None.

## Threat Flags

None. The probe's HTTP server binds 127.0.0.1 on a system-chosen port, serves only files inside the scratch build, and is closed in a finally. app/dist, PID 14958 and any deploy were left alone; no package was added.

## Self-Check: PASSED

- Probe file, three source files and this SUMMARY exist.
- Commits 5e8b23d3, 915dd6c3, 4e0fb8ae are on the branch `worktree-agent-a3decf788ea271318`, forked from 56638dc1.
