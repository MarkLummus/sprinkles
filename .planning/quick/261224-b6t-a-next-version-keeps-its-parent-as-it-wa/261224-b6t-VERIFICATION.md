---
phase: quick-261224-b6t
verified: 2026-12-24T14:29:21.000Z
status: passed
score: 6/7 must-haves verified, 1 not walked in the app
verifier: Bishop, read-only, at 5bbf8366; written down by the orchestrator from the report
---

# Quick 261224-b6t: verification

Walked in Playwright WebKit on the Mac, with Chrome for part of it. Nothing is device-verified. Bishop's verdict: safe to land. In every walk both devices ended with the same records, every save was in a version or a kept copy, and nothing was left waiting.

| Promise | Verdict | Evidence |
|---|---|---|
| The parent ends as the maker saw it; the other save is kept | VERIFIED | A kept draft on a device that is behind, a chain made offline, three devices |
| The parent does not change while the next version waits; one restore, one copy | VERIFIED | Offline, and sends that never arrived. The lost reply rests on the task's probe. Just after the send lands, see finding 1 |
| A parent fixed first stands; the made-from body is kept once (D-17) | VERIFIED | With a batch and with a next version as the lock |
| Siblings make no copy (D-12); a change to a stored next version leaves its parent alone | VERIFIED, second half read only | Two siblings from an unchanged parent |
| A later edit of the parent is late and kept | VERIFIED | A third device |
| madeFrom on every new version; a large new recipe goes in pieces | NOT WALKED in the app | The suite and the plan review's 78 cases over the fake store |
| Mixed builds lose and block nothing; a batch is unchanged | VERIFIED, the batch half read only | The build of 9193c98b beside the new one, both on the new Worker; the new app on the old Worker |

The sentence under To look at is the built one, Open version goes to the version, and Clear on one device clears both.

## Findings, none blocking

1. **Low, there before, better now.** B has a pen open that holds A's change and saves as new version; the send lands and the check after it fails; B opens and cancels a pen. B's parent shows A's body until the next check, then is right again. Before, it stayed wrong.
2. **Low, from this change.** "the change shows once you save or cancel" (useSyncNotice.js) and "It shows once you save or cancel your draft." with its plural (syncState.js) are not so after Save as new version: the change goes to To look at.
3. **Low, there before, better now.** Checks arrive and sends fail: a next version, a save over it, then a next version of that. The maker's own first save is listed as "Edit arrived late".
4. **Note, there before.** Another device's next version arrives under an open pen: Save over this version is refused with "This version changed in another tab. Cancel, then reload the page."
5. **Note, by design (17-CONTEXT D-05).** No screen shows a kept copy's content, and such copies are now more common.

The app and the Worker must be deployed together: the new app on the old Worker still has the bug.

## Not checked

iPad, iPhone, real Safari and the hosted address; a new recipe made on the creation pages and the sending in pieces, in the app; a next version refused for its Sheet code; an Import past an open pen; mixed builds in Chrome; CPU and request sizes.
