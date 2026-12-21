---
phase: quick-261220-pyi
verified: 2026-12-20T19:58:00Z
status: passed
score: 6/6 must-haves verified
covered_files:
  - .planning/quick/261220-pyi-this-device-and-the-recipe-page-keep-their-words-true-bug-sy/261220-pyi-PLAN.md
  - .planning/quick/261220-pyi-this-device-and-the-recipe-page-keep-their-words-true-bug-sy/261220-pyi-SUMMARY.md
  - app/src/router.jsx
  - app/src/ui/RecipePage.jsx
  - app/src/ui/ThisDevicePage.jsx
  - app/src/ui/useSyncNotice.js
covered_digest: "v4:sha256:6d8ebdc4fa1138490319eb21572125d76695aafa15f12139fb1656dbbafd0590"
behavior_unverified: 0
human_verification:
  - test: "iPad, Magic Keyboard: Tab to Next version, rename the recipe from the Mac and let it send, return to the iPad."
    expected: "Updated from another device. and focus still on Next version."
    why_human: "Real hardware Tab and WebKit on the iPad; deferred to Mark's List by the orchestrator."
  - test: "iPad: open the Next version pen, type, change that version from the Mac so the pen sentence shows, press Save as new version."
    expected: "Version saved. stays on the new version's page, with no Updated from another device."
    why_human: "Device check; deferred to Mark's List."
  - test: "iPad: with changes waiting and no connection press Send now (Offline), turn Airplane Mode off and let the sync run."
    expected: "Up to date with no stale Result line."
    why_human: "Device check; deferred to Mark's List."
  - test: "Open product decision: where focus goes when the control it was on is not on the page read again (leave it, version heading, page's first heading; recommended none)."
    expected: "Mark's decision."
    why_human: "Open decision; the orchestrator files the row. Not built, nothing invented, as the plan requires."
---

# Quick 261220-pyi Verification Report

**Goal:** This device's Result line goes when the state it answered changes; a change arriving for the recipe on screen leaves keyboard focus where it was; Save as new version from a pen holding a change keeps its Version saved notice instead of having it replaced by Updated from another device. Each fix has a test that fails before it.
**Status:** passed
**Re-verification:** No, initial verification.

## Observable Truths

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | Result line stands only while the State block's Lead is the one the press ended in; does not return | VERIFIED | `ThisDevicePage.jsx`: `sentWords`/`currentLead` computed above the effects; ended effect stores `{line, lead}`; an effect on `currentLead` clears the stored line when the Lead differs; render shows it only when `result.lead === words.lead`. Press still clears at start and still focuses the Lead and announces. Red at d325c52e: 2 failed (`expected 'No connection...' to be null`, `expected 'Nothing to send. Checked 19:53.' to be null`), 1 guard passed. Green at 7727fee6: 64/64. |
| 2 | Focus ends on the same control after a re-read (nothing open; pen or Rename closing onto a marked page) | VERIFIED | `useSyncNotice.js` exports `focusPlace`/`returnFocus`; both raises go through `rereadRef.current()` which calls `onReread(next)` before `setPageRevision`; `router.jsx` stores `{key, place}` keyed to the key the re-read makes and gives `keepFocus` only to the matching page; `RecipePage.jsx` returns focus once after the reads land. Red at e9d32735: 6 failed (page tests fail on `not to be <body>`, four helper tests on `focusPlace is not a function`, so not an import error). Green at 9af4470e: 160/160 over the four-file set. |
| 3 | Control not on the re-read page: focus left as today, nothing invented | VERIFIED | `returnFocus` returns false and does nothing with no target; helper test C covers it. Fallback decision named in SUMMARY "For Mark". |
| 4 | Save as new version over a held change: Version saved. stands, held change lands on the old version, new page read again with focus kept | VERIFIED | `leftHoldRef` mark set in the `holdKey` effect, cleared first by a new hold, spent by the first rise naming the recipe; the plain `recipeIds` branch reads again without a sentence when `left.versionId !== versionIdRef.current`. Red at e898ceca: 4 failed (3 hook `expected ['Updated from another device.'] to deeply equal []`, real-engine `expected 'Updated...' to be 'Version saved.'`), 2 guards passed (K28 Cancel, nothing held). Green at c713b390 incl. real-engine test: 186/186 across useSyncNotice, ThisDevicePage and tabindex-scan. |
| 5 | Nothing else moves; no new on-screen words | VERIFIED | Diff of the four source files shows no new user-facing string; the one added literal `'Update needed'` already exists in `syncState.js` and `ThisDevicePage.jsx` at base and is used only as the Lead identity. Kept/held branches and `EditRoute` (passes no `onReread`, `versionId`, `holdKey`) unchanged. No debt markers, no `dangerouslySetInnerHTML` in the added lines. |
| 6 | Full suite passes (213+ files); tabindex scan passes; changed files are the planned ones | VERIFIED | `npm --prefix app test` run here at HEAD: Test Files 213 passed (213), Tests 7268 passed (7268). `tabindex-scan.test.js` passed at c713b390 and in the full run. `git diff --name-only db4e54c8 HEAD` lists exactly the six planned files plus `RecipePage.test.jsx` (the one pin change); no CSS, no `useVersionPen.js`. |

**Score:** 6/6

## RecipePage.test.jsx pin

The old pin matched the literal template in `router.jsx`. The new code defines `pageKeyOf = (recipeId, versionId, batchId, revision) => \`${recipeId}::${versionId}::${batchId ?? ''}::${revision}\``, builds `pageKey = pageKeyOf(recipeId, versionId, batchId, pageRevision)` and uses `key={pageKey}`. The key's value is unchanged, so the pin still guards the contract. The pin now asserts the template, its use with `pageRevision` and `key={pageKey}`. The test passes.

## Required Artifacts and Key Links

| Artifact / link | Status | Details |
| --------------- | ------ | ------- |
| `ThisDevicePage.jsx` Result line paired with Lead | VERIFIED | Wired into `StateBlock result=`. |
| `useSyncNotice.js` `focusPlace`, `returnFocus`, re-read step, left-hold rule | VERIFIED | `export function focusPlace` present once. |
| `router.jsx` `keepFocus`, `onReread`, `holdKey`, `versionId` handed to the hook | VERIFIED | Wired to `useSyncNotice` and `RecipePage`. |
| `RecipePage.jsx` `returnFocus` after reads land | VERIFIED | Runs once per instance when `editState !== 'loading'`, the recipe is read and the root exists. |
| router to hook, router to page, page to hook, ThisDevicePage to `pageBlock` | WIRED | All confirmed in the diff. |

## Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Red 1 fails at its own commit | vitest at d325c52e, `-t "the Result line follows the State block"` | 2 failed, 1 passed | PASS |
| Green 1 | vitest at 7727fee6, ThisDevicePage.test.jsx | 64 passed | PASS |
| Red 2 | vitest at e9d32735, `-t "focus across a re-read"` | 6 failed | PASS |
| Green 2 | vitest at 9af4470e, four files | 160 passed | PASS |
| Red 3 | vitest at e898ceca, `-t "Save as new version from a pen holding a change\|a pen that held a change is left"` | 4 failed, 2 passed | PASS |
| Green 3 | vitest at c713b390, useSyncNotice, ThisDevicePage and tabindex-scan | 186 passed | PASS |
| Full suite at HEAD | `npm --prefix app test` | 213 files, 7268 tests passed | PASS |

The red/green pairs ran in a scratch worktree (node_modules symlinked), since removed; `git worktree list` shows only main. I did not touch the vite preview on port 4173.

## Not re-run here

The build, the `SPRINKLES_CENTRAL=on` scratch build and the 17 walk (default `WALK PASS 15 checks`, `--pens` `WALK PASS 29 checks`, WebKit) are SUMMARY claims. I did not re-run them. The full suite and every named test cover the must-haves behaviorally. The walk ran in the executor's own WebKit run and needs a switch-on build with wrangler.

## Anti-Patterns

None in the added lines of the four source files: no TBD/FIXME/XXX/TODO/HACK, no `dangerouslySetInnerHTML`, no stubs.

## Accepted edges (from the plan, not gaps)

Back-edge (a), no-landing edge (b), early-rise edge (c), one-render pen-registration edge (d). In all of them data stays true and at worst one sentence is lost. Focus is returned only to a control found in the page read again.

## Gaps Summary

None. Every must-have is delivered and each red commit fails at its own commit and passes after its fix. Items under `human_verification` wait on Mark's List and do not change the status.

---

_Verified: 2026-12-20_
_Verifier: Claude (gsd-verifier)_
