# The orchestrator's check of Fable's review, 2026-12-27

`fable-review.md` is Fable 5.2's report, unchanged, on `main` at `73763245`. Its probes are in `probes/`; they were written to run from the session's scratch folder, so `vitest.config.mjs` names that path. All four probe files were run again and pass. Nothing here is device-verified.

| Finding | Check | Where it went |
|---|---|---|
| 1. A device does not know which store it copied from | Confirmed: probe run again, output read | `bug-store-put-back-leaves-devices-out-of-step`; Phase 18, D-23 |
| 2. Nothing fences off a window on an older build | Read, not run. The dates hold: DB_VERSION 12 is from 2026-12-16, the `added` mark from 2026-12-25 | Phase 18, D-24 |
| 3. The draft and window code outgrew its inventory | The missing clean-up step is confirmed in 17.1-09-SUMMARY.md; Fable's counts were not repeated | Phase 18, before planning |
| 4. One failing send holds back the rest | Confirmed: probe run again | `bug-one-failing-send-holds-back-the-rest` |
| 5. A Save and its draft's removal are two writes | Confirmed as code. Narrower than the report reads: an ordinary hand-over waits for a Save under way (`editingPlace.js`), so it takes a window that did not answer, or a stop between the two writes | Fault 12 of 2026-12-24; fix with `bug-save-during-database-upgrade-keeps-draft` if Mark chooses it |
| 6. "Try reloading" beside a newer database | Probe passes; the page half read | `bug-older-build-says-try-reloading` |
| 7. Migrations run before the upload | Confirmed by reading `deploy.mjs` | Phase 18, the plan that adds a migration |
| 8. Request logging against the policy page | Settled from Cloudflare's documentation: address, headers and network address, up to 7 days, no bodies | `bug-policy-page-leaves-out-request-log` |
| 9. The release check reads scripts under `.planning/` | Confirmed; fails closed | Known when phases are archived; no row |

**Missed by the review:** raising DB_VERSION wakes two bugs that Mark deferred "until a build raises the database version" (`bug-other-tab-upgrade-discards-form-text`, `bug-save-during-database-upgrade-keeps-draft`). They run in the window on the old build, so a fix must ship in an earlier release: `decide-p18-two-deferred-bugs-wake`.

**One thing to weigh in its advice:** it would refuse old builds at the server with the data version's 426. STORE-04 says that number changes only when a record's shape does, so Phase 18 needs another way to refuse them, or Mark's word on changing that rule.
