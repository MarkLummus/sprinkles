---
status: diagnosed
trigger: "In Chrome only, a change from another device is not reported as held while a pen is open or a draft is kept: the bar says 'Up to date', the pen shows no notice. Regression in 25094035..e919b117."
created: 2026-12-29
updated: 2026-12-29
---

## Current Focus

hypothesis: confirmed. The walk is wrong, the app is right.
next_action: Mark's or the orchestrator's decision to take the diff below; then release-check again, since its record covers this script

## Symptoms

expected: bar "1 change not shown"; pen notice "Changed on another device..."
actual: bar "Up to date", no notice; Chrome only; timing plays a part (3 or 6 lines)
errors: none known
reproduction: 17-sync-walk.mjs --pens --engine=chrome on a central build
started: between 8bdc5432 (pass) and e919b117 (fail)

## Eliminated

## Evidence

- checked: order of events in Chrome, 5 Saves on e919b117 and 8 on 8bdc5432 (session scratchpad held/order.mjs)
  found: 8bdc5432: pen closed at 18 ms, bar "1 change waiting" at 25, walk reads the bar at 28 (0 of 8 early). e919b117: pen closed at 23, bar at 31, walk reads at 29 or 30, mostly "Up to date"; B looked at 29 ms in one of 5, before A's POST at 1061
  implication: the gap is the same in both builds; the Save takes about 5 ms longer because the draft is written first, and the walk loses a race it used to win by 3 ms

- checked: bisect in Chrome, 15 Saves a build: how often B was sent to look before A's change was at the store
  found: 25094035 0 of 15; 53ff8788 7; 42371a26 8; ecb480c7 8. bd7fb3e8, fddf6512 and e919b117 change no code. Main with only endWith's draft write before the Save taken out: 0 of 12
  implication: 53ff8788, the draft written before the Save. It makes the Save about 5 ms longer
- checked: B's database after each look, all builds, both engines
  found: stored figure 70, the draft's bytes and the kept count never moved; the held change was always the newest one A had sent; one POST a Save
  implication: no pen and no draft was written over; nothing lost or sent twice
- checked: the build before the task (25094035) with its Save made slower and nothing else changed
  found: at one delay (pen closed at 24 to 27 ms) the walk read the old words 5 of 8 times, at shorter and longer delays never; the real --pens walk then fails 'round 2: B's pen notice'
  implication: the race is older than the task. Playwright looks for the button at about 28 ms and next at about 78, so only a pen that closes just before the first look is caught
- checked: WebKit, 15 Saves on 25094035 and on ecb480c7
  found: the bar counts at 11 to 14 ms before and 15 to 21 ms now; the walk reads it at 26 to 28
  implication: WebKit passes because its Save ends well before the walk looks

- checked: the kept-draft case in Chrome on ecb480c7, 10 Saves
  found: B sent to look early 6 of 10; stored figure 70, draft bytes the same and kept 0 in all 20 readings; one POST a Save

## Resolution

root_cause: saveOverWithGrams in 17-sync-walk.mjs returns when the pen has closed, about 8 ms before the bar counts the Save (6 ms before 53ff8788). Its caller then waits for "Up to date" and can read the words from before the Save. B is asked to look at once, A sends 1 s later, and B has nothing to report until its next event. 53ff8788 writes the draft before the Save, which moves the pen's close by about 5 ms, to just before Playwright's first look in Chrome.
fix: saveOverWithGrams also waits until the bar's words end in "waiting". One statement, in the clone only (/private/tmp/claude-501/s/005487959964/scratchpad/live-tree, uncommitted):
  await poll(() => readBar(page), (bar) => /\bwaiting$/.test(bar?.words ?? ''), 5000, 20);
verification: on the ecb480c7 build, Chrome: --pens 32 (three runs), --two-tabs 32, 261223-mow 40, -8u6 67, -rsk 317. Also --late in both engines, 261224-b6t in Chrome, 261225-041 in both, and WebKit --pens, --two-tabs, -mow, -8u6. All pass. -rsk was not run again in WebKit.
regression test: none in Vitest. No app behaviour is wrong, so no app test can be red; the fault is in when Playwright looks.
open: renameRecipe and the batch helpers are followed by the same wait and have the same race; none failed. The six-line run was not seen again.
files_changed: [.planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs (clone only)]


## Confirmed by the orchestrator, 2026-12-29

On the failing build itself (ecb480c7), with a plain wait of 3 s after the Save in place of the fix, --pens passes in Chrome twice (32 checks each). The fix went into 17-sync-walk.mjs; nothing under app/ changed.


## Corrected, 2026-12-31 (Mark)

The first fix waited for the bar to say "waiting" and dropped the result, so a Save that never registered passed that line. Replaced: saveOverWithGrams reads the device rows, throws unless the version first waits and the store then answers for it (`sent: false` for a Save made offline, the late walk), and --pens ends with a negative check, red when the helper ignores its result (seen in Chrome). Run after it: pens in both engines, late, two-tabs and mow in Chrome. Not rerun: 8u6, rsk, b6t, 041, 62h and the full release check.
