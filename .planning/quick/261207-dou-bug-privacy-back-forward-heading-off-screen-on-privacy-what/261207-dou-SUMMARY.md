---
phase: quick-261207-dou
plan: 01
quick_id: 261207-dou
subsystem: privacy page
tags: [history, scroll-restoration, decision-43, bug]
status: complete
requirements:
  - bug-privacy-back-forward-heading-off-screen
key-files:
  modified:
    - app/src/ui/PrivacyPage.jsx
    - app/src/ui/PrivacyPage.test.jsx
  created:
    - .planning/quick/261207-dou-bug-privacy-back-forward-heading-off-screen-on-privacy-what/261207-dou-back-forward.mjs
decisions:
  - "While PrivacyPage shows #what-stays it sets history.scrollRestoration to 'manual'; the effect's cleanup writes the literal 'auto', never a value read at mount."
actuals:
  tasks: 2
  commits: 4
plan_head_before: ddfd3b562328d1c20b5fcbe3f2645d978c363440
plan_head_after: c63b7fa0e5672050a7c82d18a880d6a9bbe3443a
commits: 4
completed: 2026-12-07
---

# Phase quick-261207-dou Plan 01: Back then Forward at /privacy#what-stays Summary

On /privacy#what-stays, Back then Forward now leaves the focused "What stays on this device" heading at the bar's bottom, by marking only that history entry 'manual' for scroll restoration.

## What changed

- `app/src/ui/PrivacyPage.jsx`: the existing `[hash]` effect, in its heading branch only, sets `window.history.scrollRestoration = 'manual'` before the scroll and focus, and returns a cleanup that sets `'auto'`. The title branch, the scrollIntoView guard, the `preventScroll` focus, the dependency list and every word on the page are unchanged. No other file under `app/src` names scrollRestoration; `router.jsx`, `main.jsx` and `Shell.jsx` are untouched.
- `app/src/ui/PrivacyPage.test.jsx`: four jsdom tests (mode on arrival, no touch without the hash, auto/manual/auto across hash change and unmount, auto on close after arriving already 'manual'), and `delete window.history.scrollRestoration` in `afterEach`.
- `261207-dou-back-forward.mjs`: browser probe, seven cases in WebKit and desktop Chrome at 1366 by 1024, served from a scratch build through wrangler dev on an ephemeral 127.0.0.1 port.

Commits: 922e534e (failing tests), 1ed05763 (fix), 004811b5 (probe, first case), c63b7fa0 (probe, other cases).

## Readings

Heading top, bar bottom, focus, scrollY and the history mode, copied from the probe's READ lines. A correct arrival puts the heading's top at the bar's bottom (57). The "before" build is this worktree's base (app code identical to 6aa1b42e).

| Case | Engine | Before: top / bar / focus / scrollY / mode | After: top / bar / focus / scrollY / mode |
|---|---|---|---|
| back-forward push | WebKit | -221 / 57 / heading / 837 / auto (FAIL) | 57 / 57 / heading / 559 / manual (PASS) |
| back-forward push | Chrome | -269 / 57 / heading / 906 / auto (FAIL) | 57 / 57 / heading / 580 / manual (PASS) |
| back-forward advice link (iPad UA) | WebKit | -570 / 57 / heading / 1186 / auto (FAIL) | 57 / 57 / heading / 559 / manual (PASS) |
| back-forward advice link (iPad UA) | Chrome | -644 / 57 / heading / 1281 / auto (FAIL) | 57 / 57 / heading / 580 / manual (PASS) |
| back-forward hash change | WebKit | -221 / 57 / heading / 837 / auto (FAIL) | 57 / 57 / heading / 559 / manual (PASS) |
| back-forward hash change | Chrome | -269 / 57 / heading / 906 / auto (FAIL) | 57 / 57 / heading / 580 / manual (PASS) |
| reload | WebKit | 57 / 57 / heading / 559 / auto (PASS) | 57 / 57 / heading / 559 / manual (PASS) |
| reload | Chrome | 57 / 57 / heading / 580 / auto (PASS) | 57 / 57 / heading / 580 / manual (PASS) |
| restore /components (700, out, Back) | WebKit | scrollY 700 / auto (PASS) | scrollY 700 / auto (PASS) |
| restore /components | Chrome | scrollY 700 / auto (PASS) | scrollY 700 / auto (PASS) |
| restore /privacy (700, out, Back) | WebKit | scrollY 700 / auto (PASS) | scrollY 700 / auto (PASS) |
| restore /privacy | Chrome | scrollY 700 / auto (PASS) | scrollY 700 / auto (PASS) |
| mode after Home link | WebKit | "/" / auto (PASS) | "/" / auto (PASS) |
| mode after Home link | Chrome | "/" / auto (PASS) | "/" / auto (PASS) |

Unchanged build: `PROBE FAIL 6 lines` (the three back-forward cases, both engines), eight PASS lines. Changed build: `PROBE PASS 14 checks`. Both as the plan expected; no reading departed from it.

Other checks:
- `15-policy-conform.mjs --selftest` against the changed build: last line `CONFORM PASS 1086 elements`; the arrival lines (first load without the hash, focused, under the bar, ring, hash change) all PASS in WebKit and Chrome.
- `npm --prefix app test -- src/ui/PrivacyPage.test.jsx`: 42 tests pass (38 before plus four).
- `npm --prefix app test`: 165 files, 5662 tests, all pass (the tabindex scan included).
- Gates: `scrollRestoration = 'manual'` and `= 'auto'` each appear once in uncommented PrivacyPage.jsx lines; PrivacyPage.jsx is the only non-test file under `app/src` naming scrollRestoration; PrivacyPage.test.jsx names it 10 times. `git diff 6aa1b42e HEAD -- app` names only PrivacyPage.jsx and PrivacyPage.test.jsx.

Bug row for the orchestrator to close: `bug-privacy-back-forward-heading-off-screen`. This executor has no Mark's List access and wrote no row.

## Deviations from Plan

None in the code. Two small notes:
- Of the four new jsdom tests, three fail on the unchanged page. The fourth ("leaves the mode alone at /privacy without the hash") is a guard and passes on both, as the plan's behavior list implies (it asserts no change).
- The probe's first commit holds only the `back-forward push` case, as Task 1 says; Task 2's cases were added in the next commit.

## Known Stubs

None.

## Threat Flags

None. No new endpoint, auth path or file access; the probe talks only to 127.0.0.1. Nothing was built into app/dist, no deploy ran, no vite process was started and PID 14958 was not touched.

## Deferred Human Verification

The iPad, in a Safari tab (not the Home Screen app), Magic Keyboard or touch:

1. Open Sprinkles in a Safari tab.
2. On Home, tap Add Sprinkles to Home Screen. Expect: the What stays on this device heading at the top, under the bar.
3. Scroll to the bottom of the page.
4. Tap Back in Safari's toolbar. Expect: Home.
5. Tap Forward. Expect: the What stays on this device heading at the top, under the bar, again.

Pass when step 5 matches step 2. The probe's `back-forward advice link` case walked these steps in Playwright WebKit and Chrome with the iPad user agent. No reading in this summary is from a device.

## Self-Check: PASSED

- Files exist: PrivacyPage.jsx, PrivacyPage.test.jsx, 261207-dou-back-forward.mjs.
- Commits present: 922e534e, 1ed05763, 004811b5, c63b7fa0.
