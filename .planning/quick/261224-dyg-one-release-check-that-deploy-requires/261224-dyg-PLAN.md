---
phase: quick-261224-dyg
plan: 01
quick_id: 261224-dyg
type: execute
wave: 1
depends_on: []
files_modified:
  - app/scripts/release-checks.mjs
  - app/scripts/release-record.mjs
  - app/scripts/release-check.mjs
  - app/scripts/release-check.test.mjs
  - app/scripts/deploy.mjs
  - app/scripts/deploy.test.mjs
  - app/package.json
  - CLAUDE.md
  - .planning/architecture-reviews/2026-12-24/PLAN.md
autonomous: true
requirements:
  - release-check-required-by-deploy

estimate:
  tokens: 60000
  raw_tokens: 60000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "`npm --prefix app run release-check` takes no argument, refuses a dirty tree by deploy's rule, runs every listed check once, one at a time, and ends RELEASE CHECK PASS or RELEASE CHECK FAIL naming each failure and the folder with its output."
    - "A check passes only when it exits 0 and its last line is exactly the listed one, count included. A missing script fails. One failure never stops the rest, and nothing is run a second time."
    - "Only a full pass leaves a record. It is keyed by the git tree of app/ and by the bytes of the list and the scripts, so a docs commit keeps it and any change to app/ or to a script voids it."
    - "Deploy refuses before its test gate when the key has no record, and names the one command. Only --placeholder goes without it, and says so."
    - "Interrupted at any point, the run leaves no process, no scratch folder and no record."
    - "app/dist and port 4173 are not touched; this quick changes nothing under app/src or app/worker (261224-fkh does)."
  artifacts:
    - path: app/scripts/release-checks.mjs
      provides: "the list, as data"
    - path: app/scripts/release-record.mjs
      provides: "the key and the record's path, one function used by the command and by deploy"
    - path: app/scripts/release-check.mjs
      provides: "the command"
  key_links:
    - from: app/scripts/deploy.mjs
      to: app/scripts/release-record.mjs
      via: "the release-check gate and the recheck compute the key the command recorded under"
---

<objective>
One command runs the fixed browser checks and records what passed; deploy refuses anything else.

Purpose: the hand-kept list of probes before a deploy becomes something a program enforces.
Output: three small scripts, one deploy gate, two shorter documents, one real run.
</objective>

<context>
@CLAUDE.md
@.claude/CLAUDE.md
@app/scripts/deploy.mjs
@app/scripts/deploy-checks.mjs
@app/scripts/deploy.test.mjs

Tried by the planner on 73526755, on scratch builds:
- Every walk mode in the list below ran in both engines and ended with twice the count given here (`--engine=` halves it).
- `--engine=<unknown>` runs nothing and ends "PASS 0 checks", exit 0. Hence the exact last line, never a pattern.
- The walk starts wrangler in its own process group. Killing the walk's group leaves it running; stopping the walk, listing
  its descendants by parent id (`ps -axo pid=,ppid=`) and killing each left nothing, WebKit and workerd included.
- With only PATH, HOME, TMPDIR, PROBE_DIST, PROBE_PLAIN and WRANGLER set, `--signin` ran in Chrome and WebKit; no other check was tried so.
- Counts seen here: every walk mode, b6q (plain build only), b6t, 62h in WebKit, mow and 8u6 in Chrome. The rest are from the SUMMARYs.
- Walks run side by side sometimes failed with "Address already in use" from wrangler. Run nothing else beside the real run.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: the list, the command, the record and the gate</name>
  <files>app/scripts/release-checks.mjs, app/scripts/release-record.mjs, app/scripts/release-check.mjs, app/scripts/release-check.test.mjs, app/scripts/deploy.mjs, app/scripts/deploy.test.mjs, app/package.json</files>
  <behavior>
    The command, with a fake git, runner, files and log:
    - any argument, a dirty path outside .planning/ and .impeccable/, or a failed build: exit 1, no check run, no record
    - all pass: record written after the last check, PASS, exit 0, scratch folder removed
    - each of these fails its check, the later checks still run, no record is left, exit 1: a non-zero exit with the right last
      line; exit 0 with another count; a missing script
    - an older record under the same key is gone after a failed run; a record under another key stays
    - the tree dirty, or the key different, at the end: FAIL, no record
    - each run gets exactly its listed environment and a TMPDIR of its own; a stray WALK_SHOTS or SPRINKLES_CENTRAL is not passed
    - real processes: a node child with a detached grandchild; after the stop function both are gone
    The key: same for another commit with the same app/ tree; different when the tree, an entry, a script or a shared file changes
    Deploy:
    - no record: GATE FAIL release-check with the command in it, exit 1, no suite, build or secret read; with a record it passes
    - a script file that cannot be read is a refusal, not a throw
    - the record gone by the recheck: GATE FAIL recheck, nothing uploaded
    - --placeholder: no record needed, and one SKIP line
  </behavior>
  <action>
    release-checks.mjs is data only. Each entry: name, script (repo-relative), args, engines, env (each name with which value it gets:
    the switch-on build, the plain build or wrangler), last.
    One run per engine with `--engine=<engine>` added; every count below is for one engine. b6q's script takes no engine flag and runs
    both itself: engines null, one run; it is served without a Worker, so its PROBE_DIST is the plain build (on the other build it
    fails). Entries, short ones first:
      261224-b6q "PROBE PASS 14 checks" (both engines in one), 261224-b6t 33, 261223-mow 38, 261223-8u6 67, 261224-62h 171,
      261223-rsk 317 (62h and rsk also need PROBE_PLAIN);
      17-sync-walk.mjs, "WALK PASS n checks" for each engine: default 15, --clash 18, --late 10, --pens 29, --two-tabs 20,
      --offline 6, --import 11, --signin 11, --couldnt-check 23, --set-aside 10, --print 3, --narrow 40.
    A comment names what is left out and why: --recount (a timing; over its limit it prints a line and still passes),
    --serve-lan (no walk, serves until stopped), 17-cpu-harness.mjs (its header: a reading, not a gate).
    The same file lists the shared files the scripts read under .planning: 15-offline-walk.mjs, 16-api-fake.mjs, and rsk's
    boards/OD_Draft.dc.html, boards/OD_Other.dc.html and onedraft-measure.json in canvas-generators.

    release-record.mjs: one function, given git, a file reader and the list, returns the record's path or the reason there is none.
    Path: `git rev-parse --git-common-dir`, then release-check/<tree of HEAD:app>-<sha256>.json. The digest covers the list, each
    distinct script and each shared file, read from disk, because the clean rule does not look under .planning. The file's
    existence is the pass; it holds the commit, the time and the lines, for a reader only.

    release-check.mjs, main guarded like deploy.mjs. In order: arguments, root, clean (dirtyPaths and deploy's own git status
    arguments), key, delete the record under this key (so a failed or interrupted run leaves none), a mkdtemp scratch folder, the
    two builds with --outDir there (SPRINKLES_CENTRAL=on for one only), the checks, then clean and key again, then the record.
    Environment as listed in the context plus what each entry names; absolute paths; WRANGLER is the repo's own. Children run with
    cwd at the root, detached, output to a log file per run. One line per run: PASS or FAIL, name, engine, seconds, and on FAIL
    the last line seen. On FAIL keep the scratch folder and print its path; on PASS remove it.
    SIGINT, SIGTERM and SIGHUP: stop the child (SIGSTOP), collect its descendants, SIGKILL all, remove the scratch folder, exit 130.
    A check that runs past 20 minutes is stopped the same way and fails, with TIMEOUT in its line (orchestrator, 2026-12-24: a hung check must not hang the command). No rerun, no option.

    deploy.mjs: gate `release-check` after keychain and before tests. In RECHECK ask the same function again and add "the release
    check" to what changed. With --placeholder print "SKIP release-check: placeholder, no page of the app" and leave it out of RECHECK too. Correct
    the header comment, which says the placeholder changes no gate; the commit's Worker still goes up with it. Extend the fake run in deploy.test.mjs so that every existing case has a record.
    package.json: "release-check": "node scripts/release-check.mjs".
    Commit the failing tests first, then the code.
  </action>
  <verify>
    <automated>npm --prefix app test -- scripts/release-check.test.mjs scripts/deploy.test.mjs</automated>
  </verify>
  <done>The new cases were seen to fail, then pass; every older deploy case passes with its expectations unchanged, except any that lists the exact gates.</done>
</task>

<task type="auto">
  <name>Task 2: the two documents</name>
  <files>CLAUDE.md, .planning/architecture-reviews/2026-12-24/PLAN.md</files>
  <action>
    The mow and 8u6 scripts stay as they are. Their now-and-then failure in Chrome is put down to a fault of the app (a save made as
    a check ends was not sent; reproduced on their set-up steps, not in a run of the probes), fixed by quick 261224-fkh.

    CLAUDE.md, "Process by risk": replace the bullet "Do not rerun earlier jobs' probes or walks..." by one, shorter: do not rerun
    them; `npm --prefix app run release-check` runs the fixed list and deploy refuses without its pass; a job adds its probe as one
    entry in `app/scripts/release-checks.mjs`. Nothing else in the file changes.
    Architecture PLAN.md, "Before the next deploy, once": replace the list by the command. Keep in one short clause that
    `17-cpu-harness.mjs` is a reading, still to be taken once by hand for 261224-b6t.
  </action>
  <verify>
    <automated>grep -c 'npm --prefix app run release-check' CLAUDE.md .planning/architecture-reviews/2026-12-24/PLAN.md</automated>
  </verify>
  <done>Each document names the command once and is shorter than before; no probe script changed.</done>
</task>

<task type="auto">
  <name>Task 3: the suite once, then one real run on the committed tree</name>
  <files>.planning/quick/261224-dyg-one-release-check-that-deploy-requires/261224-dyg-SUMMARY.md</files>
  <precondition>Quick 261224-fkh and tasks 1 and 2 are committed on main, the checkout is clean, and nothing else is writing, building or testing in it.</precondition>
  <action>
    Run the full suite once. Then the real run, in the main checkout and in the background (about 40 minutes, longer than one Bash call
    may take).
    First start the command, interrupt it by SIGINT while a WebKit check runs, and read that no process with its scratch folder or
    from its tree is left, the folder is gone, and there is no record. Then the full run, untouched to its end.
    Report its lines as they are. If a check fails: no second run, no change to a check or a count to make it pass; read its log, say
    what failed and whether it looks like the app, the script or the Mac, and stop there. Main is then not cleared for deploy.
    Never run deploy. In the SUMMARY, note: the run's lines and total time; that archiving `.planning/phases/` when v2.1 closes makes every
    check fail as missing until the list's paths are changed; that SIGKILL of the command itself cannot be cleaned up after.
  </action>
  <verify>
    <automated>npm --prefix app test && git diff --quiet HEAD -- app</automated>
    The run's last line, and `ls "$(git rev-parse --git-common-dir)/release-check"`: one file after a pass, none after a fail.
  </verify>
  <done>Suite green, the interrupted run left nothing, and the full run's result is in the SUMMARY as it came out.</done>
</task>

</tasks>

<threat_model>
| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|---|---|---|---|---|---|
| T-dyg-01 | Tampering | a pass recorded for code or scripts other than those deployed | high | mitigate | key from the app/ tree and the scripts' bytes, taken before and after the run, again in deploy's gate and recheck |
| T-dyg-02 | Repudiation | a check that ran nothing counts as passed | high | mitigate | exact last line with its count; missing script fails |
| T-dyg-03 | Information disclosure | a Cloudflare token reaching a check | medium | mitigate | each child gets a listed environment, not the shell's |
| T-dyg-04 | Elevation | a record written by hand in .git | low | accept | one person, one Mac; a guard against mistakes, not against its owner |
</threat_model>

<verification>
Unit tests red then green, the suite once, deploy's refusal shown by its tests only, one interrupted and one full real run.
Commits by explicit path. No push, no deploy, no write to Mark's List.
</verification>

<success_criteria>
Deploy cannot upload an app whose exact tree has not passed the whole list, and adding a check is one entry.
</success_criteria>

<output>
Create `.planning/quick/261224-dyg-one-release-check-that-deploy-requires/261224-dyg-SUMMARY.md` when done
</output>
