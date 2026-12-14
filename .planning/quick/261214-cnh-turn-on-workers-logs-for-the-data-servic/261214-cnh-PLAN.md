---
phase: quick-261214-cnh
plan: 01
quick_id: 261214-cnh
type: execute
wave: 1
depends_on: []
files_modified:
  - app/wrangler.jsonc
  - app/tests/hosting-repo.test.js
autonomous: true
requirements:
  - bug-worker-cpu-over-10ms

estimate:
  tokens: 35000
  raw_tokens: 35000
  tasks: 2
  confidence: low

must_haves:
  truths:
    - "app/wrangler.jsonc still parses with JSON.parse and holds a top-level observability block exactly { enabled: true, head_sampling_rate: 1 }; every other key and value is as at HEAD (Mark's decision 2026-12-14, debug session worker-cpu-over-10ms)."
    - "tests/hosting-repo.test.js pins the block in EXPECTED_CONFIG, so 'holds exactly the approved keys and values' still means exactly, and one new test asserts the block is present with enabled true; both fail against the HEAD config."
    - "The real wrangler 4.169.0 dry-run bundle of the staged Worker (scripts/deploy-bundle.test.mjs, which copies the working tree's wrangler.jsonc) still passes with the block, and the worker project still passes 6 files, 97 tests."
    - "Nothing under app/src, app/worker or app/scripts changes: no log line, no code change, PrivacyPage.jsx untouched."
    - "The full suite passes with one test more than the baseline (192 files, 6374 tests against 192 files, 6373)."
    - "The task SUMMARY says the policy page's 'Who can read it' section does not yet mention the per-request log (address, result, CPU time, redacted headers, network address, kept 7 days) and that a follow-up owns it."
    - "Nothing is deployed and nothing is pushed; the orchestrator runs the deploy."
  artifacts:
    - path: app/wrangler.jsonc
      provides: "Workers Logs on for the sprinkles Worker, every invocation logged"
      contains: "\"observability\": { \"enabled\": true, \"head_sampling_rate\": 1 }"
    - path: app/tests/hosting-repo.test.js
      provides: "EXPECTED_CONFIG entry for observability and one test that the block is present with enabled true"
      contains: "observability"
  key_links:
    - from: app/tests/hosting-repo.test.js
      to: app/wrangler.jsonc
      via: "JSON.parse of the file, then configProblems against EXPECTED_CONFIG (unexpected key, missing key, value differs)"
      pattern: "EXPECTED_CONFIG"
    - from: app/scripts/deploy-bundle.test.mjs
      to: app/wrangler.jsonc
      via: "stageWorker copies the working tree's file into a stage and runs the real wrangler deploy --dry-run --outdir over it"
      pattern: "wrangler.jsonc"
    - from: app/vitest.config.js
      to: app/wrangler.jsonc
      via: "cloudflareTest({ wrangler: { configPath: './wrangler.jsonc' } }) builds the worker project's workerd from the same file"
      pattern: "configPath"
---

<objective>
Turn on Workers Logs for the data service, per Mark's decision of 2026-12-14 in debug session
worker-cpu-over-10ms: logs on now, the policy page sentence follows as its own change.

Purpose: the dashboard's 22.82 ms CPU maximum cannot be broken down by request today. With Workers Logs on,
every invocation of the sprinkles Worker is logged (address, result, CPU time), so the next reading names
the request that went past 10 ms.

Output: one top-level block in app/wrangler.jsonc, the config pin in app/tests/hosting-repo.test.js
widened by exactly that block, one new test, and a SUMMARY that records the policy page gap and its
follow-up owner.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md
@app/wrangler.jsonc
@app/tests/hosting-repo.test.js

Facts the planner measured at HEAD (4be7d976), so the executor does not re-derive them:

- app/wrangler.jsonc is strict JSON with no comments; tests/hosting-repo.test.js reads it with JSON.parse
  (line 206, and line 298 for the check-bites copy `good`). A comment in it would break both.
- EXPECTED_CONFIG (lines 30 to 48) holds every key of the file; configProblems (lines 52 to 60) reports any
  key not in EXPECTED_CONFIG as "unexpected key", so the new block must go into EXPECTED_CONFIG too.
- The `good` copy in "check bites" is read from the file, so those tests need no edit.
- app/scripts/deploy-checks.mjs deployConfigProblems checks only d1_databases[0].database_id,
  vars.ACCESS_AUD and vars.ACCESS_TEAM_DOMAIN; it does not reject an unknown top-level key. deploy.mjs's
  CONFIG gate calls only that function. The fake PROVISIONED_CONFIG in scripts/deploy.test.mjs is a fixture
  of its own and is not touched.
- scripts/deploy-bundle.test.mjs runs the real wrangler binary (`deploy --dry-run --outdir`, no account,
  bundleEnv strips tokens) over a stage holding the working tree's wrangler.jsonc. It is in the default
  suite, so the suite itself is the dry run; do not run wrangler by hand.
- app/node_modules/wrangler is 4.169.0 (needs at least 3.78.6). Its config-schema.json has
  definitions.RawConfig.properties.observability pointing at definitions.Observability, whose properties
  include enabled (boolean) and head_sampling_rate (number), per
  https://developers.cloudflare.com/workers/observability/logs/workers-logs/ .
- Baselines: `npm --prefix app test -- tests/hosting-repo.test.js scripts/deploy-bundle.test.mjs` = 2 files,
  52 tests; `npm --prefix app test -- --project worker` = 6 files, 97 tests; full suite = 192 files,
  6373 tests (orchestrator's figure).

Limits from the orchestrator (hard): never deploy; never run wrangler with --remote; never run
app/scripts/cf.mjs or app/scripts/deploy.mjs (nor `npm --prefix app run deploy`); never read the Keychain;
never install a package; never push.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: End-to-end "Workers Logs on" — the block, pinned by the config test and accepted by the real dry run</name>
  <files>app/tests/hosting-repo.test.js, app/wrangler.jsonc</files>
  <behavior>
    - "the hosting config (HOST-01, HOST-04)" > "holds exactly the approved keys and values" passes only when wrangler.jsonc holds the observability block with exactly enabled true and head_sampling_rate 1 (against HEAD it reports "missing key: observability").
    - A new test in the same describe asserts config.observability equals { enabled: true, head_sampling_rate: 1 } (present, enabled true, nothing else in it); against HEAD it fails.
    - Every other test in tests/hosting-repo.test.js and scripts/deploy-bundle.test.mjs passes unchanged once the block is in the file.
  </behavior>
  <action>
    Per Mark's decision of 2026-12-14 (debug session worker-cpu-over-10ms: logs on now), in this order.

    RED. In app/tests/hosting-repo.test.js, add an `observability` entry to EXPECTED_CONFIG after the `vars`
    entry, with the value { enabled: true, head_sampling_rate: 1 }, preceded by one short comment line in the
    style of the existing 16-06 comment, saying Workers Logs are on by Mark's decision of 2026-12-14 (debug
    session worker-cpu-over-10ms) and that the policy page's mention of the log is a separate follow-up.
    Then add one `it` to the describe 'the hosting config (HOST-01, HOST-04)', after the d1 test, named so it
    says Workers Logs are on (for example "turns on Workers Logs: observability is enabled with every
    request sampled"), whose single expectation is that config.observability toEqual
    { enabled: true, head_sampling_rate: 1 }. Touch no other line of the file: the check-bites block reads
    `good` from the file and needs nothing. Run
    `npm --prefix app test -- tests/hosting-repo.test.js` and confirm exactly two failures: the exact-keys
    test (missing key: observability) and the new test.

    GREEN. In app/wrangler.jsonc, add one top-level key after "vars", as the file's last key, written on one
    line in the file's own style: "observability": { "enabled": true, "head_sampling_rate": 1 }. Add the
    comma after the closing brace of "vars". Keep 2-space indentation. Add no comment to this file: it is
    strict JSON and two tests JSON.parse it. Do not add logs.persist, logs.invocation_logs,
    redact_query_string or any other sub-key; enabled true already persists logs with invocation logs on,
    and the orchestrator fixed the block's shape.

    Change nothing else: no log line anywhere in the Worker, no file under app/worker, app/src or
    app/scripts, and not app/src/ui/PrivacyPage.jsx or any policy board (the policy sentence is its own
    follow-up change). Do not run wrangler by hand; scripts/deploy-bundle.test.mjs is the dry run.

    Commit only the two files with an English message such as
    "feat(quick-261214-cnh): turn on Workers Logs for the data service", ending with the attribution lines
    the orchestrator gives. Do not push.
  </action>
  <verify>
    <automated>node -e 'const c=JSON.parse(require("fs").readFileSync("app/wrangler.jsonc","utf8")); const o=c.observability; process.exit(o && o.enabled===true && o.head_sampling_rate===1 && Object.keys(o).length===2 ? 0 : 1)' (exit status) [HEAD=1 EXPECT==0]</automated>
    <automated>grep -c '"observability": { "enabled": true, "head_sampling_rate": 1 }' app/wrangler.jsonc (the file has no comments, so the count is clean) [HEAD=0 EXPECT==1]</automated>
    <automated>npm --prefix app test -- tests/hosting-repo.test.js scripts/deploy-bundle.test.mjs (exit 0, 2 files; tests passed) [HEAD=52 EXPECT==53]</automated>
    <automated>git status --porcelain -- app (before the commit: exactly " M app/tests/hosting-repo.test.js" and " M app/wrangler.jsonc"; after the commit: empty)</automated>
  </verify>
  <done>
    The hosting-repo test failed on the two expected tests before the config change and passes after it;
    wrangler.jsonc holds the block exactly once and still parses; the real dry-run bundle tests pass
    (53 tests across the 2 files); one commit holds exactly app/wrangler.jsonc and
    app/tests/hosting-repo.test.js, and its full sha is recorded as TASK1_SHA (printed by the commit) for
    Task 2's scope check; nothing pushed.
  </done>
</task>

<task type="auto">
  <name>Task 2: Full suite, worker project and scope proof; record the policy page gap in the SUMMARY</name>
  <files>.planning/quick/261214-cnh-turn-on-workers-logs-for-the-data-servic/261214-cnh-SUMMARY.md</files>
  <action>
    Run the full suite, `npm --prefix app test`, and record its file and test counts. Expect 192 files and
    6374 tests passed, 0 failed: the orchestrator's baseline of 192 files and 6373 tests plus the one new
    test. If the total differs from 6374 only because the baseline itself was off (the same total minus
    one at HEAD), say so in the SUMMARY with both numbers rather than treating it as a failure; any failing
    test is a failure.

    Run the worker project, `npm --prefix app test -- --project worker`, and record that it passes 6 files,
    97 tests, unchanged: the workerd pool reads the same wrangler.jsonc, so this shows the block does not
    break it.

    Prove the scope against Task 1's own commit (TASK1_SHA, the full sha Task 1 recorded; never a relative
    anchor, since another session may have committed since): `git diff --stat TASK1_SHA^ TASK1_SHA` lists
    exactly app/wrangler.jsonc and app/tests/hosting-repo.test.js, and
    `git diff --quiet TASK1_SHA^ TASK1_SHA -- app/src app/worker app/scripts` exits 0.

    Write the SUMMARY. Besides the template's sections it must carry a section headed "Policy page
    follow-up" saying, in plain words: the policy page's "Who can read it" section
    (app/src/ui/PrivacyPage.jsx, the Heading at about line 170) does not yet mention the per-request log
    Cloudflare now keeps for the data service (the address asked for, the result, the CPU time, the request
    headers with sensitive ones redacted, the network address, kept 7 days); this task changed the policy
    page and no policy board on purpose (Mark's decision 2026-12-14: logs on now, the sentence follows as
    its own change); a follow-up change owns the sentence. Also record that nothing was deployed or pushed,
    and that the logs start only when the orchestrator deploys this commit. Do not deploy, do not run
    deploy.mjs or cf.mjs, do not push.
  </action>
  <verify>
    <automated>npm --prefix app test (exit 0, 192 files; tests passed, baseline is the orchestrator's figure) [HEAD=6373 EXPECT==6374]</automated>
    <automated>npm --prefix app test -- --project worker (exit 0, 6 files; tests passed; a regression guard, meant to hold before and after) [HEAD=97 EXPECT==97 GUARD MUTATION: an observability value the cloudflareTest pool rejects when it reads app/wrangler.jsonc, for example "enabled": "yes"]</automated>
    <automated>git diff --quiet TASK1_SHA^ TASK1_SHA -- app/src app/worker app/scripts (exit status 0)</automated>
    <automated>grep -c "Who can read it" .planning/quick/261214-cnh-turn-on-workers-logs-for-the-data-servic/261214-cnh-SUMMARY.md (the SUMMARY does not exist at HEAD) [HEAD=0 EXPECT>=1]</automated>
  </verify>
  <done>
    The full suite and the worker project pass with the counts recorded; the task's commit touches only the
    two files; the SUMMARY names the missing policy sentence, what the log holds, the 7 days, and that a
    follow-up owns it; nothing deployed or pushed.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| maker's device to Cloudflare's log store | With Workers Logs on, each request to the sprinkles Worker leaves a log record at Cloudflare (address, result, CPU time, headers with sensitive ones redacted, network address), kept 7 days and readable in the account's dashboard. |
| repository to deploy | wrangler.jsonc is staged from the gated commit by deploy.mjs; the orchestrator, not this task, deploys it. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261214-cnh-01 | Information disclosure | Workers Logs for the sprinkles Worker | medium | accept | Mark decided 2026-12-14 to turn logs on now. No log line is added, so no record body or note text is written to the log; the API's only query string is the copy page's numeric after and limit. The policy page gap is recorded in the SUMMARY and handed to a follow-up change that owns the sentence (Task 2). |
| T-261214-cnh-02 | Tampering | app/wrangler.jsonc config pin | low | mitigate | EXPECTED_CONFIG is widened by exactly the one block and the new test pins its exact value, so any later change to the block or any other new key still fails tests/hosting-repo.test.js (Task 1). |
| T-261214-cnh-03 | Denial of service | deploy of an invalid config | low | mitigate | The real wrangler dry run in scripts/deploy-bundle.test.mjs runs over the working tree's file in the suite, so a key wrangler rejects fails here before the orchestrator's deploy (Task 1 verify). |
| T-261214-cnh-SC | Tampering | npm/pip/cargo installs | high | accept | No package is installed by this task; the orchestrator forbids installs. |
</threat_model>

<verification>
- `node -e` check: wrangler.jsonc parses and observability is exactly { enabled: true, head_sampling_rate: 1 }.
- `npm --prefix app test -- tests/hosting-repo.test.js scripts/deploy-bundle.test.mjs`: 2 files, 53 tests pass (the second file is the real wrangler dry run).
- `npm --prefix app test -- --project worker`: 6 files, 97 tests pass.
- `npm --prefix app test`: 192 files, 6374 tests pass.
- `git diff --quiet TASK1_SHA^ TASK1_SHA -- app/src app/worker app/scripts` exits 0 (TASK1_SHA is Task 1's commit).
- No deploy, no push, no wrangler call outside the suite.
</verification>

<success_criteria>
- Workers Logs are on in the committed config, in the exact shape the orchestrator gave, ready for the orchestrator's deploy.
- The config pin still holds the file to exactly its approved keys, now including the block, and one test names the block.
- Worker code, app source, scripts and the policy page are unchanged.
- The SUMMARY records the policy page gap and its follow-up owner.
</success_criteria>

<output>
Create `.planning/quick/261214-cnh-turn-on-workers-logs-for-the-data-servic/261214-cnh-SUMMARY.md` when done
</output>
