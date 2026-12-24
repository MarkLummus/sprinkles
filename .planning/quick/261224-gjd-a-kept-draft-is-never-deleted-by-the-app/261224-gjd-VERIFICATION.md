---
phase: quick-261224-gjd
verified: 2026-12-24T19:41:49.000Z
status: passed
score: 10/10 must-haves hold; parts of 2, 3, 6 and 9 read only
verifier: Bishop, read-only, at a243e9ad; written down by the orchestrator from the report
---

# Quick 261224-gjd: verification

About 30 hand-written walks in Playwright WebKit, most also in Chrome, two devices through the local entry, old-build windows on a real e46b2a3b build. Nothing is device-verified. **Verdict: safe to land.** With every window on the new build, no walk lost, hid or wrongly saved typed words.

Verified by walks: all four kinds stay when they no longer fit; Discard deletes only the record shown, also pressed twice, from two windows, and while another window writes; a failing store keeps the block and the record; a draft that fits again opens; Rename keeps its text and focus; Save over is refused once the version moved, and Save as new version then leaves the parent alone; drafts of the live build of every kind; nine widths from 724 to 1365.

Read only or not walked: every button against every kind; Batch and Tasting holding a change back; a new Tasting after Discard; the older catalog (the task's probe covers it).

## Findings

1. **Medium, only while a window of the live build is open.** It still deletes a draft that no longer fits when it opens the version. It also drops `typedOn` from a fitting draft it opens, so Save over in the new window can then write older amounts over a newer version, as the live build does today. Update or close every window right after the deploy.
2. **Low, new.** With the block in window 1 and the form open in window 2, each change to the recipe repeats "This version is open in another tab..." in window 1, and its block keeps the older words.
3. **Low, new.** A window that shows the block opens the form by itself when the draft fits again, also when the maker is in another window. That window is then told to "Save or cancel it there", and Cancel deletes the draft.
4. **Low, new.** Discard on a block whose record is already gone takes the block away with no notice, and focus falls to the page body.
5. **Low, wording.** A failed Discard says "Couldn't open your recipes. Try reloading." One refused by another window says "...before opening the draft here."
6. **For the record.** `BatchRow.jsx` and `VersionRow.jsx` changed by one line each (the autofocus of note 2) and stand in neither the plan's list nor the SUMMARY's deviations.

Not checked: iPad, iPhone, Simulator, real Safari; the release check and the sync walks; the kept Edit and the first copy.
