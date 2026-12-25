---
phase: quick-261224-r76
verified: 2026-12-25T01:38:29.000Z
status: passed
verifier: Bishop, read-only, at c7adf79f; written down by the orchestrator from the report
---

# Quick 261224-r76: verification

**Verdict: safe to land.** Playwright WebKit and installed Chrome at 1366; nothing is device-verified. The saved proof is from the committed code: three rebuilt builds are byte-identical to it.

Tried, and holds: a window on a3867ada beside a new one; two devices against the local Worker, 30 checks in each engine (held while the Edit fits, landing under the block when it does not, a batch in the same pull); a cleared target; the page and /edit while the editor is open elsewhere; Rename open as the block arrives; no Web Locks, but for finding 2; the changed old tests, none of which drops a rule.

## Findings, all low

1. An old window does a little more than the SUMMARY first said. The SUMMARY is corrected.
2. With no Web Locks, a Discard pressed at the very moment another window's editor closes can be undone by that editor's last write: the draft comes back. No word is lost. The known limit of `openPens.js`; not new.
3. Closing Rename drops focus. Not new: `bug-rename-close-drops-focus`.
4. The later-version sentence was no longer pinned as text: fixed. Nothing tests that focus returns to Save after a refused save: older than this change, open.

The same on both builds: words typed less than about 250 ms before a reload are lost, and a failed draft write says nothing (the next one writes everything).

Not checked: any device or real Safari; 393 with old and new windows together; an Import by an old window; an old build syncing; a later version arriving through a real pull; the release check.
