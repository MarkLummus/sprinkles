---
phase: quick-261223-mow
verified: 2026-12-24T01:00:34.000Z
status: passed
score: 6/6 must-haves verified
verifier: Bishop, read-only, at f409e111 and again at 92cfab47; written down by the orchestrator from the two reports
---

# Quick 261223-mow: verification

Run in Playwright WebKit and the installed Chrome on the Mac, with the same results in both. Nothing is device-verified.

| Promise | Verdict | Evidence |
|---|---|---|
| A change lands in place: values, scroll, folds, focus, notice | VERIFIED | Task probe 38 checks per engine. The build of 65f8e55d fails its 15 PLACE lines (scroll 500 to 0) |
| Pens, Rename, kept draft and held change as before; no pen opens by itself | VERIFIED | Walks --pens 58 and --two-tabs 40; no pen opened by itself in any run |
| A read under a pen or Rename is not taken, and is made once more at the close | VERIFIED | Held, failed and never-ending reads; two pens over one slow read |
| Focus goes to the version heading when its control goes; body and bar never moved | VERIFIED | Scroll 400 kept, both engines |
| Below 724 a re-read refreshes the held plan and touches no draft | VERIFIED | Probe, unit tests, widening and narrowing under a slow read |
| The remount's code is gone, nothing extra | VERIFIED | No deleted name left; store, central, domain, Shell, DeviceState and EditRoute unchanged |

Full suite at 92cfab47: 216 files, 7389 tests, all passing. All 88 two-window page tests also pass under StrictMode.

## First check: one regression, fixed

A pen opened while the re-read was out filled from the old records. Next version showed 70 where another device had saved 91, and Correct wrote over words another window had just saved, with no kept copy. Fixed in 92cfab47. On the second check every row opened on the new records, with the read held and with nothing held (presses 0 to 20 ms after the notice).

## Left open

- MEDIUM, pre-existing: with Rename open, a pen still opens on old figures. Not part of this task; needs its own row.
- LOW: a drafts read that never ends holds the page (forced only).
- LOW: a kept draft is deleted as a misfit if its version is missing from the read (nothing removes a single version today).
- LOW: if the whole re-read lands before the first draft read ends, a waiting press passes over the kept words (forced only; the next quick task covers it).
- LOW: two test gaps, the order of restore and press, and a throw inside a waited restore.
- Pre-existing: a kept Correct draft restored over newer records saves its own older values over them.

## Not checked

Any device or real Safari, and whether a pen that opens after a wait raises the keyboard or date picker there; hardware Tab, print, the LAN preview, the hosted address, Import on an open recipe page.
