---
phase: quick-261224-ov8
verified: 2026-12-24T23:21:35.000Z
status: passed
verifier: Bishop, read-only, at 1e400690; written down by the orchestrator from the report
---

# Quick 261224-ov8: verification

**Verdict: safe to land.** Real windows in Playwright WebKit and Chrome, at 1366 and at 393 by touch. Nothing is device-verified.

- **Failed delete, refused, already gone, replaced:** each holds, run in both engines at both widths. No Discard deleted a record other than the one shown.
- **Two windows pressing within 3 ms of each other:** 48 rounds, one "Draft discarded." in each; the other window was refused or told the draft was gone, and its second press cleared the block.
- **Notices:** inside the window, unclipped, no sideways scroll, none over Discard.

## Findings, both low, both need two windows, neither fixed

1. At 393 the block can vanish with no notice in view, when window 2 discarded the draft and kept a new one that fits. Focus falls to the body. The new draft is safe. The build before does the same.
2. When the replacement does not fit either, the block swaps to its words with no notice; a quick second press would discard them. Read, the second press not run.

Not checked: iPad, iPhone, Simulator, real Safari; a page read again while the press waits, in a browser (Vitest only); a kept Batch draft; a draft replaced by a kept Edit; other widths; screen readers; sync walks; the release check.
