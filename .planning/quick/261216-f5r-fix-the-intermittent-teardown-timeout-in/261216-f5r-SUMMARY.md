---
phase: quick-261216-f5r
plan: 01
quick_id: 261216-f5r
subsystem: testing
tags: [vitest, vite-preview, playwright, teardown, flaky-test]
status: complete
requires: []
provides:
  - "afterAll in two real-engine test files closes the preview server through its own close() under a 60 s hook limit"
affects: [app/tests/first-copy-start.test.js, app/tests/components-ring.test.js]
key-files:
  modified:
    - app/tests/first-copy-start.test.js
    - app/tests/components-ring.test.js
decisions:
  - "Hook limit 60_000: worst measured full-suite teardown total was 6.35 s (rule: 20 s or less gives 60_000)"
  - "Preview server's own close() used instead of closeAllConnections"
commits: 2
plan_head_before: 306f38511011608ec766731db6972a3b886d8975
plan_head_after: 2c7a70ea3d1e0d64fee9badb3365b920a5badc7f
actuals:
  tokens: 1200
  tasks: 3
  commits: 2
completed: 2026-12-16
---

# Quick 261216-f5r: Bound the teardown in the two real-engine test files

The afterAll in `first-copy-start.test.js` and `components-ring.test.js` now closes the browsers, then the vite preview server through its own `close()` (which destroys open connections before it waits), then removes the build folder, under a 60 s hook limit instead of vitest's 10 s default. No test, expect call or file under `app/src` changed.

## Conditions

- Processes before measuring (`pgrep -fl 'vite|vitest'`): one, pid 14958, `node /Users/mark/Documents/projects/sprinkles/app/node_modules/.bin/vite preview --host`, started Dec 5 from the main checkout (Mark's own preview). It was not started by this run and was left alone.
- BASE: `306f3851` (the plan was written at `a69e5534`; the difference is docs only, `git diff a69e5534 HEAD -- app` is empty). Preconditions held: 8 passed in the file alone, the Vite `openSockets.forEach((s) => s.destroy())` line is present once, expect counts 18 and 69.
- BASE full run (Step A): 203 files passed, 6842 tests passed, 27.17 s.

## Measurements before the fix (Step B, milliseconds)

Instrumentation wrote one JSON line per step as each step ended; it was removed again and never committed.

| Run | close WebKit | close Chrome | open connections | close server | remove folder | total |
|-----|-------------|--------------|------------------|--------------|---------------|-------|
| alone-1 | 10 | (never finished) | - | - | - | - |
| alone-2 | 10 | 56 | 0 | 0 | 1 | 67 |
| alone-3 | 10 | 56 | 0 | 0 | 1 | 67 |
| full-1 | 315 | 6038 | 0 | 0 | 1 | 6354 |
| full-2 | 318 | 4913 | 0 | 0 | 1 | 5232 |
| full-3 | 12 | 1142 | 0 | 0 | 1 | 1155 |

Full-suite runs: all three passed, 203 files and 6842 tests each (32.18 s, 26.91 s, 27.43 s).

**alone-1 failed.** The file passed its 8 tests, then the file failed. The log shows WebKit closed in 10 ms and the Chrome close line never appeared, so the hook was still inside the Chrome close. I filtered that run's output and did not save the failure message, and I did not rerun it (the plan says not to). The step that was open is the Chrome close, which is cause (1) in the plan; the "Hook timed out in 10000ms" text is the expected message but I did not read it for this run.

What the numbers point at: slow browser closes. Chrome's close took 4.9 s and 6.0 s under a full suite (against 56 ms alone), and in one alone run it did not finish inside the hook. The server close took 0 ms with 0 open connections every time, so a held connection was not present in any normal run.

## Held-connection probe (Step C, temporary, never committed)

A raw TCP socket to the preview port wrote a GET request line and a Host header with no blank line, so the server held a request that never ended.

- probe-old (old `httpServer.close`): 8 tests passed, the file failed with `Error: Hook timed out in 10000ms.` at the afterAll. Log lines: WebKit 21, Chrome 37, open connections 1, close server 9772 ms, total 10037 ms. The old close had not returned when the 10 s limit hit; the log line for it appears at about the time the limit fired, so it did not return on its own before the limit.
- probe-new (`server?.close()` plus the 60 s limit, same held socket): 8 passed, open connections 1, close server 0 ms, total 271 ms.
- after-alone (probe off): 8 passed, total 84 ms.

This shows what the old and new close do with a held connection. It does not show what caused the one failure on 2026-12-16.

## Fix

- Replaced the hand-made Promise around `server.httpServer.close` with `await server?.close();` (optional chaining keeps the old behaviour when beforeAll failed before the server started).
- Hook limit: 60_000. Rule from the plan: worst full-suite total 6.35 s is 20 s or less, so 60_000 (about 9 times the worst seen). `app/vitest.config.js` is unchanged.
- The preview server's own `close()` was used rather than Node's `closeAllConnections` from Mark's row: Vite 8.2.2 runs `createServerCloseFn`, which destroys every socket it saw connect and then closes the listener, in one line and the same close Vite's preview command uses. The probe confirms it returns with a connection still open.

## Sibling file

A search over every test file under `app/` (node_modules and dist excluded) found two files that start a preview server and launch Playwright: `first-copy-start.test.js` and `components-ring.test.js`. I read `components-ring.test.js` as identical in shape: same three steps in the same order, the server-close line (checked byte for byte at BASE) and the folder-removal line the same, same 10 s default; it closes one WebKit browser where the other closes two. That is a judgment, recorded here so Mark can see it. Both edits were applied there. It was not measured. The 60_000 limit was sized for the two-browser file, so it is an upper bound there. File alone before and after: 13 passed.

## Five full-suite runs

First attempt (five runs, all passed, 203 files and 6842 tests each): run 1 may have overlapped with the components-ring single-file run, because two commands went out in one call. I treat that set as not clean and ran again.

Clean attempt, one run at a time:

| Run | Result |
|-----|--------|
| 1 | 203 files, 6842 tests passed, 27.01 s |
| 2 | 203 files, 6842 tests passed, 27.29 s |
| 3 | 203 files, 6842 tests passed, 27.21 s |
| 4 | 203 files, 6842 tests passed, 27.05 s |
| 5 | FAILED: 1 file failed, 2 tests failed (202 files, 6840 tests passed) |

Run 5 failure, from `src/ui/Shell.catalog.test.jsx` (not a file this task touched, not a teardown):

```
FAIL  |app| src/ui/Shell.catalog.test.jsx > the Shell reloads the catalog before the routed page sees the new store revision (D-03a) > awaits reloadCatalog before storeRevision moves
AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times
 ❯ src/ui/Shell.catalog.test.jsx:116:25
    116|     expect(importStore).toHaveBeenCalledTimes(1);

FAIL  |app| src/ui/Shell.catalog.test.jsx > ... > does not reload when the import is refused
AssertionError: expected "vi.fn()" to not be called at all, but actually been called 1 times
```

Per the plan I stopped and did not rerun to collect five greens. The first attempt's run set did pass five of five, but it is the less clean set. This is a second, separate intermittent failure in an unrelated file (a jsdom Shell test where a file-chooser step did not reach `importStore`). It is out of scope here and is logged rather than fixed. It needs its own bug row.

## What these runs do and do not prove

The teardown failure was seen about once in 15 runs, so an unfixed suite passes five runs in a row about 71% of the time. Green runs lower the odds and do not prove the fix. The probe shows what the old and new server close do with a held connection, not what caused the failure on 2026-12-16, which stays unverified. The measurements do point at one real cause: Chrome's close takes seconds under a full-suite load, and in one alone run (alone-1) it did not finish while the old 10 s hook was running. The 60 s limit covers that; whether a 10 s timeout was the cause on 2026-12-16 is still inferred, not seen.

## Deviations from Plan

None to the plan's edits. Two things to know:

- BASE was `306f3851`, not `a69e5534` (docs-only difference).
- The first set of five runs may have overlapped with one other vitest run (see above); a clean set was run and stopped at run 5 on an unrelated failure.

## Scope

No file under `app/src`, `app/vitest.config.js`, `app/vite.config.js`, `app/package.json` or `app/package-lock.json` changed (`git diff --name-only 306f3851 HEAD -- app` lists only the two test files). The deployed build is not affected and the dist build is safe.

## Self-Check: PASSED

- app/tests/first-copy-start.test.js: guards held (0 `httpServer.close` outside comments, 1 `server?.close()`, 2 hook limits, 0 instrumentation, import line as at BASE, 18 expects, browser-close loop intact, no `hookTimeout` in config).
- app/tests/components-ring.test.js: 0 `httpServer.close`, 1 `server?.close()`, 1 hook limit equal to the other file's, 69 expects, browser close intact.
- Commits `3984b4e2` and `2c7a70ea` are on this branch.
