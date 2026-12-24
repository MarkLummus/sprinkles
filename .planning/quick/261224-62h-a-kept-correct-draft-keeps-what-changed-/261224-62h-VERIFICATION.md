---
phase: quick-261224-62h
verified: 2026-12-24T11:21:18.000Z
status: passed
score: 4/4 must-haves verified
verifier: Bishop, read-only, at 29b65202; written down by the orchestrator from the report
---

# Quick 261224-62h: verification

Run in Playwright WebKit and Chrome on the Mac. Nothing is device-verified. Bishop's verdict on deploying e6378e71..29b65202: GO, with nothing found that is worse than the live build.

| Promise | Verdict | Evidence |
|---|---|---|
| A part the maker did not change keeps the newest saved values | VERIFIED | On screen and on both devices: three returns with a change between each, a change landing just before Save, changed and changed back |
| Both changed one part: the maker's Save wins, the other is kept as a copy | VERIFIED | One copy; 200,000 random drafts give the same saved batch as a pen that stayed open. See defect A |
| The maker's typed words are never lost, hidden or changed by the merge | VERIFIED | A cleared note, 0, an emptied reading, a refused "abc", a removed tasting; marks in the random run only |
| Nothing around it breaks | VERIFIED | Record batch and Next version drafts run; Record tasting, Edit, sync and one draft per version rest on the suite and the walks |

Full suite: 218 files, 7580 tests, all passing. The executor's browser runs, read from their log: this probe 171 checks an engine, walks --clash 36, --pens 58 and --two-tabs 40, the probes of 261223-mow 38, 261223-8u6 67 and 261223-rsk 317 an engine.

## Left open, both also in the live build

- A, minor: any change to the batch on this device that has not been sent yet means no copy is kept when the maker's Save replaces the other churn, not only a change to the same part.
- B, major: a kept Next version draft overwrites a newer version. `bug-kept-next-version-overwrites-newer-version`.

## The upgrade

A tab on the live build and a tab on the new one do not see each other's lock, so both open the same draft; the last words of one can be lost, as between two live tabs today. Reloading both clears it. Drafts kept by the live build open correctly in the new one.

## Not checked

Real Safari, the iPad, the hosted address, a device joining with a draft kept, the Update press in WebKit, an old tab beside a new one when both change the same part or use Edit.
