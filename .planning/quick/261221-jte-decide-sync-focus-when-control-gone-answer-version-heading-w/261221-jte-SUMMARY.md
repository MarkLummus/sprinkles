---
phase: quick-261221-jte
plan: 01
quick_id: 261221-jte
status: complete
commits: 3
plan_head_before: a1b5464cfffe7f02ed6bccd95ac1711fd0fa56be
plan_head_after: ce7c1022
tags: [focus, sync, recipe-page, a11y]
key-files:
  modified:
    - app/src/ui/useSyncNotice.test.jsx
    - app/src/ui/RecipePage.jsx
    - app/src/ui/VersionRow.jsx
---

# Quick 261221-jte: Focus goes to the version heading when the focused control is gone

When a change from another device reads the recipe page again and returnFocus finds no control to give focus back to, the page now asks the version heading (h2.notebook-version__identity) to take focus. This builds Mark's answer "The version heading" on decide-sync-focus-when-control-gone.

## Commits

- 4b7db7c1 test(261221-jte): the failing page test (Edit has focus, another device records a batch, Edit goes away, focus falls to the body)
- 05aa8859 fix(261221-jte): RecipePage uses returnFocus's answer; VersionRow gets a focusVersionAfterReread prop (tabindex -1 on the heading only then, plus one focus call in an effect)
- ce7c1022 test(261221-jte): guard, a re-read with focus on the body moves no focus

## Verification

- Red run (red-1.txt in the sprinkles-jte folder under TMPDIR): 1 failed on the focus assertion (the active element was the body), not on an import or fixture.
- Green: the new test passes. The seven related files pass: 339 tests (338 before, plus the new one), none failed, including the VersionRow identity markup pin and the tabindex scan, untouched.
- Full suite: 216 files, 7295 tests, none failed (7293 before, plus two). `npm --prefix app run build` passes.
- useSyncNotice.js, router.jsx and app/src/styles are unchanged. No CSS, no on-screen words.

## Deviations from Plan

None. The plan was executed as written. One process note: the Write tool refused the main-checkout summary path from inside the worktree, so this file sits in the worktree at the same relative path; the orchestrator copies it to the main checkout.

## For Mark

The answer built: when the control that had focus is not on the page read again, focus goes to the version heading. The heading is never a Tab stop, and its markup on a plain page is unchanged. It takes the browser's own focus ring, not the D-27 landing ring.

Known edges (accepted, not changed):
- (a) returnFocus's same-position rule. When the control is gone but the number of focusable elements on the page read again is unchanged, returnFocus focuses the control now at the same position (the rule for a control whose words changed), so the heading is not used.
- (b) Once the heading has taken focus by this fallback it keeps tabindex -1 for the rest of that page instance. On the next re-read the old page's focusable list is one longer than the new one's, so for that one re-read only the same-position rule is unavailable; the signature match still works.
- (c) A page reached with a landing in its history state (focusVersion or focusBatch) re-runs that landing on each re-read mount. When the re-read finds no control, the version heading now takes focus over a Batch heading landing.
- (d) Focus on the body before the re-read: unchanged, nothing is focused (pinned by the guard test).

## Deferred Human Verification

Not walked in WebKit and not device-verified. The orchestrator files this on Mark's List and closes decide-sync-focus-when-control-gone. Set-up: a recipe with one version and no batch, so Edit shows beside Next version at 1366.

1. On the iPad, open that version.
2. Press Tab until Edit has the ring.
3. On the Mac, record a batch for the same version and save it.
4. On the Mac, press Command-T then Command-W.
5. On the iPad, go to the Home Screen and back to Sprinkles. Expect: "Updated from another device." and no Edit.
6. Press Tab once. Expect: focus on the first control after the version heading in the page's DOM order (the test pins only that the heading itself holds focus after the re-read, so name the control when walking it).

## Self-Check: PASSED

Commits 4b7db7c1, 05aa8859 and ce7c1022 exist on branch worktree-agent-aa21d696cdb8841a2.
