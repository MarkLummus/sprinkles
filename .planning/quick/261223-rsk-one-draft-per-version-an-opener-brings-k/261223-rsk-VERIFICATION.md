---
phase: quick-261223-rsk
verified: 2026-12-24T09:22:10.000Z
status: passed_with_gaps
score: 7/8 must-haves verified, 1 with a gap
verifier: Bishop, read-only, at 40ca770e and again at ee9ae7d1; written down by the orchestrator from the two reports
---

# Quick 261223-rsk: verification

Run in Playwright WebKit and the installed Chrome on the Mac, with the same results in both unless said. Nothing is device-verified.

| Promise | Verdict | Evidence |
|---|---|---|
| 1. An opener brings kept words back | VERIFIED | Task probe 317 checks an engine; also after a crashed tab, a frozen tab and a failed read |
| 2. A pen open in another tab: nothing opens, focus stays, the board's sentence | VERIFIED | Edit and Resume editing too, since the fix round |
| 3. A kept draft of another kind opens with the board's message | VERIFIED | Every pair, Home's requests, 393 |
| 4. No path destroys kept words the maker was not shown | GAP | One path left, by an imported problem or scale (below) |
| 5. Two presses at one moment never both open; the claim is let go | VERIFIED | 30 rounds and 16 reload races an engine; random walks of 1283 steps with Rename and Edit: 0 words lost, 0 double pens, 0 stray claims |
| 6. No Web Locks: nothing said, nothing breaks, words come back | VERIFIED | navigator.locks removed on the hosted build; the default build |
| 7. The promises of 261223-mow | VERIFIED | Its probe, 38 checks an engine |
| 8. Only the boards' words and Mark's answer; the notice matches the boards | VERIFIED | Eight frames an engine agree in words, size, line breaks and place |

Full suite at ee9ae7d1: 218 files, 7526 tests, all passing. Walks --pens 58 and --two-tabs 40. Both builds pass.

## First check: failed, then fixed

At 40ca770e a press judged the kept draft on the page's own records and deleted a good draft without a word when the page had not read another window's save. Fixed in 8bafe6fd: an opening reads the store under the claim. The same change fixes bug-pen-opens-on-old-figures-while-rename-open, for another window's save and another device's change. A refused Edit now keeps focus, scroll and history, and a slow Save left early no longer deletes another window's draft.

## Left open

- MEDIUM: a kept new batch that uses a problem or scale this tab's catalog does not know is deleted without a word. It needs an Import in another tab. The press route is new here, the arrival route is older.
- LOW, new: a carried Rename form can reopen after a failed page read and save an old name over a newer one.
- LOW, new: with Rename open, a change that lands during an opening's read is missed.
- LOW, new: the hold on the recipe drops for about 10 ms while a Rename form is carried.

## bug-sync-both-windows-pen-keeps-change-held

It can still happen, only through the recipe's own key: Rename in both windows, or Rename in one and Edit in the other. Not by the row's steps, two kinds of pen, Correct on two batches, Edit in both, or pens on two versions of one recipe. The closed-window watch in DeviceState.jsx, with holdTabLock and whenAnotherTabCloses in openPens.js, is still needed.

## Not checked

Real Safari, iPad and iPhone, the keyboard or date picker after a press, Back into a page left with a pen open, the Update and Import guards with a carried form, a reload with a carried form open, a screen reader.
