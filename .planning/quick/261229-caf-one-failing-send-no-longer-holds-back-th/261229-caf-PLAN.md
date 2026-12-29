---
phase: quick-261229-caf
plan: 01
quick_id: 261229-caf
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/central/sync.js
  - app/src/central/sync.test.js
  - app/src/store/repository.js
  - app/src/store/sync-apply.test.js
  - app/src/store/import-adds.test.js
  - app/src/ui/DeviceState.events.test.jsx
  - app/tests/chaos.js
  - app/tests/chaos.test.js
  - app/tests/sync-ladder.test.js
  - app/worker/api.js
  - app/worker/index.js
  - app/worker/api.workers.test.js
  - app/worker/index.test.js
  - .planning/state-machines/INVENTORY.md
autonomous: true
requirements: [bug-one-failing-send-holds-back-the-rest]
estimate:
  tokens: 70000
  raw_tokens: 70000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "With two recipes changed and a server that answers 500 for any send carrying the first, one run sends the second, and lists the first under To look at."
    - "The listed change still waits: it is counted, every later run tries it, and its entry goes by itself when it is sent."
    - "After a change was answered 500, the next run offers the record as it stands now. A maker who corrects what the server cannot handle, or puts it back, is not stuck."
    - "A change made from the failing one (a version of its new recipe, a batch of its new version) is not sent past it and is not listed for it. It goes in the run that sends the failing one."
    - "When the server takes no send, or stops taking them during the run, nothing is newly listed: the bar reads Couldn't send and the tries go on as today."
    - "A run whose only failure is listed starts no timer. The next event tries the change again."
    - "A send answered 500 that the server had in fact written is taken as sent by the next pull, also when the record was edited meanwhile. Nothing is lost."
    - "When the server answers 500 its log holds one line: the route and the fault's name, and nothing of the maker's."
  artifacts:
    - path: app/src/central/sync.js
      provides: "sendAll, the passes that send what can go and find what cannot"
      contains: "async function sendAll"
    - path: app/src/store/repository.js
      provides: "the note reason 'failed' (listed, still waiting), and a sent mark that says its send was answered failed"
      contains: "'failed'"
    - path: app/worker/api.js
      provides: "one log line for a 500"
      contains: "console.error"
    - path: app/tests/chaos.js
      provides: "failFor, a server that fails the sends a test names"
      contains: "failFor"
  key_links:
    - from: app/src/central/sync.js
      to: app/src/store/repository.js
      via: "applySent with outcome refused and reason failed writes the unsent note; waitingChanges marks that change failed, so the next run sends it first and alone"
    - from: app/src/central/sync.js
      to: app/src/store/repository.js
      via: "markSent with failed true, at each failed send; waitingChanges then offers the present body, and the pull still knows the sent one"
    - from: app/src/store/repository.js
      to: app/src/domain/syncState.js
      via: "lookAtEntries gives the note as kind unsent, which entryWords already words"
---

<objective>
One change the server cannot handle no longer holds back the others, and the server records the fault.

Purpose: today a failed request ends the run, and a send holds up to 10 changes, so one bad change stops every other for ever, with nothing listed and no reason kept.

Output: the send loop in `sync.js` works in passes; one new reason in the existing `unsent` note and one flag inside the sent mark; one log line in the Worker; tests; the inventory brought up to date.

Risk: **high** (sync). The independent review is taken in (this is its one revision); one recheck follows. Bishop after the build, on what has not been tried.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@.claude/CLAUDE.md
@app/src/central/sync.js

**The approach.** `cutSends` stays as it is. The loop that posts its sends becomes `sendAll`:

1. Changes listed by an earlier run go first, each in a send of its own, with one try. So a known bad change never takes a new Save down with it, and later runs lose no time to it.
2. The rest go in the usual sends. The first of these to fail gets its three tries (about 4 s). After that every send gets one try, so finding the fault adds requests but no waiting.
3. A send that fails is left, and the run goes on. What is left goes again in its smallest parts: one change each, except that a new recipe keeps the version that follows it, because the store refuses a recipe with none.
4. A change is not sent while a record it is made from is still here unsent.
5. Passes repeat while a pass gets something through. The run ends with everything sent, or with a pass of smallest parts that got nothing through. What failed in that last pass is listed if the server took a send **after** the first failure of the run. Otherwise the run ends `failed`, as today.
6. Before anything new is listed, the last send the store took is repeated once. The store answers a repeat from its log. If the repeat fails, the server has stopped: the run ends `failed` and nothing new is listed.

**An edit to a change that failed.** Today an unanswered send is offered again as it was first sent, so an edit waits behind it. After a 500 that would hold a corrected record back for ever. So each failed send puts `failed: true` in the record's sent mark, at once, listed or not, and also when the run then gives up. The next run offers the present body, and `markSent` replaces the mark. A send that ended `offline` gets no such flag and is repeated as sent, as today. The mark keeps the body that failed until the pull that opens the next run, so if the store had written it, that pull takes it as the base and the edit goes out on top of it.

**What the maker reads.**

| Case | Bar | This device | Tried again |
|---|---|---|---|
| One bad change, the others sent | 1 thing to look at · 1 waiting | the same lead; the entry reads "Could not be sent. Everything else went. It is still on this device." | by the next event; no timer |
| The next run, only the listed change waiting | the same | the same | the same |
| He presses Clear on the entry | 1 change waiting | 1 change waiting | the same |
| He corrects the change, or puts it back | the next run sends it: Up to date | Up to date, the entry gone | not needed |
| The bad change is the only one waiting, and was never listed | Couldn't send · 1 waiting | Couldn't send 1 change | the timer, as today |
| The server takes no send, or stops during the run | Couldn't send · N waiting | Couldn't send N changes | the timer, as today |
| One listed, and now the server takes no send of a new change | Couldn't send · N waiting (this line comes before things to look at) | the same, with the entry still under To look at | the timer, as today |
| The server is mended | Up to date | Up to date, the entry gone | not needed |

**Settled with the orchestrator.** A change an earlier run listed stays listed when a later run has nothing to compare it with, and that run ends `ok`; otherwise the timer would run about once a minute for ever. The log tells a code fault (`TypeError`) from a database fault (D1's all have the name `Error`) and no more, since no message text may be logged.

**Known limits, with no code for them.**

- Ten or more bad changes at once, with nothing taken before them, end the run as today: nothing listed, and a good change that comes after them waits. A correction goes out for those the run reached; one it never reached alone can stay stuck until fewer are bad.
- The repeat in step 6 is answered from the log and writes nothing, so it cannot see an outage of writes only. A server that fails sends at random can also have a change listed that is not at fault (3 of 40 runs with six sends in ten failing, none with four in ten). It goes in the next run.
- An outage that begins after the store has taken a send in the search costs one send for each change still waiting, once in that run.
- "Everything else went" is not quite true when changes made from the listed one wait behind it. The bar's count says so ("1 thing to look at · 3 waiting"). Those changes hold an Import back, and Import's row says "Send them" though a press cannot send them yet.
- After Send now there is no result line when only a listed change waits.
- A 500 for a send the store had written, and then an edit to the same part of the record, keeps one copy of his own earlier words in two cases: when another device changed the other part of that batch before the write, and when a form on the record is open at the next pull. Nothing is lost. The old rule avoided the copy by repeating the first body, which is what held a corrected record back.

**Why the note's new reason is safe in an older window** (decision 8; run on the live code against a database the new code had written). An older window does not know the reason `failed`, so it leaves that change out of what it sends and counts, and lists it with the same words. It sends a version whose new recipe is stuck; the store refuses it for want of the recipe, and it is listed too, still waiting. Its Import reads 0. An older window that reads a mark with the new flag ignores it: it repeats the first body, as it does today, and the edit goes from the new window (seen: two runs). Nothing was lost or marked sent, and once the server was mended the new window sent everything and all three entries went. The one difference left: in an older window, a batch listed this way does not hold back another device's edit to its version, as a batch refused for its shape does not today. `DB_VERSION`, the data version and every record's shape are unchanged.

**The policy page** needs nothing. It says the record holds each request's address and time and none of the recipes. The new line holds the address again and the name of a fault, and nothing about the maker.

**Tried while planning** (a copy of `app/`; the change as a diff is `/private/tmp/claude-501/s/005487959964/scratchpad/caf-plan/trial.diff`, a guide and not the deliverable):

- With the change and no test altered, every existing test of the engine, the store, `DeviceState` and the sync ladder passes.
- The reviewer's script (`/private/tmp/claude-501/s/005487959964/scratchpad/caf-plan/app/src/central/rev.test.js`), with a server that fails by content: a corrected record, one put back, and a bad first version saved over all go out in the next run. So does one corrected record among eleven bad ones.
- Written but answered 500, with the closing pull cut and the record edited: the edit stands, no copy. The same with another device's edit in between: his stands and the other's is one copy, as for any two edits.
- An outage that begins in the middle of a run, with 12, 25 and 60 changes: ends failed, nothing listed.
- 60 generated devices (recipes, chains of versions, batches, about one record in five failing): each time exactly the failing changes and those made from them stayed, only the failing ones were listed, and all was sent once the server was mended. At most 24 sends in a run.
- A server that takes nothing, with 25 changes waiting: 13 sends in the run against 3 today, the same 4 s of waiting, nothing listed.

No browser is needed: nothing new is drawn. The words, their order and the entry are existing ones that Vitest already proves.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: The other changes go, and the failing one is listed</name>
  <files>app/src/central/sync.js, app/src/central/sync.test.js, app/src/store/repository.js, app/src/store/sync-apply.test.js, app/tests/chaos.js, app/tests/chaos.test.js</files>
  <read_first>
    - app/src/central/sync.js: cutSends, and in execute: tried, sendOne, the too-big branch, the send loop and what follows it
    - app/src/store/repository.js: DEPENDENCY_REASONS and its comment, refusedAsItIs, refusedForItsBody, waitingChanges, markSent, the refused branch of applySent
    - app/src/central/sync.test.js: device, makeGate, snapshot, and the test of a change over 1,000,000 bytes
    - .planning/architecture-reviews/2026-12-27/probes/headofline.probe.test.js (the reproduction)
  </read_first>
  <behavior>
    First, failing on the present code:
    - Two recipes changed, the server fails any send that carries the first. One run: ends ok with newWork false; the store holds the second; waitingCount 1; lookAtEntries is the one unsent entry for the first; state has failed false, lookAt 1, waiting 1; lastResult is sent, count 1; the sleeps are 1000 and 3000 only.
    - The search ends with one repeat of the last send the store took.
    - The server fails by content (the first recipe's words) and he corrects them: the next run sends the corrected record in one send, nothing waits, the entry is gone. The same when that change was the only one waiting and was never listed.
    - The next run, with nothing edited, makes one send, of the first alone, with no sleep; the entry stays with its createdAt; lastResult is null.
    - The server is mended: the next run sends it, nothing waits, the entry is gone.
    In sync-apply.test.js:
    - applySent with outcome refused and reason failed writes the note, keeps the row's sent mark, and leaves the record waiting; waitingChanges lists it with failed true.
    - The same when the record has since gone back to its base: the mark stays (every other refusal still takes it off, as the present test holds).
    - markSent with failed true flags the mark; waitingChanges then lists the present body, at the row's rev and base. markSent without it takes the flag off, and the sent body is listed again.
    - A pull that brings the flagged mark's body takes it as the base, and the record's edit still waits.
    - An applied answer afterwards removes the note and the mark. A repeat of the same failure keeps cleared and createdAt.
  </behavior>
  <action>
    chaos.js: add the plan key failFor, an object with test (a function given the parsed changes of a POST, so a test can fail by id, by content or by count, and change its mind between requests) and landed (false by default). A POST for which test answers true gets 500 with the Worker's failed body; with landed true the store receives it first. Record it in requests as failed. Document it with the other keys and give it one case in chaos.test.js. Write the failing engine test, see it fail, then build.

    repository.js, per decisions 4, 6 and 8. Add 'failed' to the set of reasons that are sent again at each run, and give the set a name and comment that are true of it now (it no longer holds dependency reasons only); it has two uses. In applySent's refused branch, a reason of failed is a send whose outcome nobody knows: it keeps the sent mark, and it does not take the early exit for a record that equals its base. In markSent, take an option failed that puts failed true inside the sent mark beside opKey and body; a call without it writes the mark with no flag. In waitingChanges, a flagged mark no longer decides the body: list the record's present one, and leave the rev and base as they are. In the same place, set failed true on a change whose unsent note has that reason. toWire and opKeyOf pick their fields, so the flag never reaches the wire or the key; keep it so. Correct the markSent, applySent and waitingChanges comments where they say an unanswered send is always listed as it was sent.

    sync.js, per decisions 1, 2, 3 and 6. Next to cutSends add two small pure functions: one that cuts a list of entries into its smallest parts (each change alone, a new recipe with the version directly after it when that version is its own), and one that names the records a new change is made from (a version: its recipe and its parent; a batch: its version; anything at a base rev above 0: none). In execute, let tried take an option that stops trying after one failed answer; offline keeps its three tries, and signedOut, tooOld and updating still end the run at once. Pass the option through sendOne.

    Replace the send loop with sendAll, as the six steps in the context say. Details that matter: keep one set of the keys still unsent, taking out recipes the store already holds, since an edit to a recipe is in no version's way; remove a key when its send is answered, whatever the outcome; judge "made from something still here" part by part, letting a parent earlier in the same send count as going with it. Only a RunStop whose end is failed is caught; everything else ends the run as today. In that catch, before anything else, call markSent for every change of the send with failed true, so the flag stands whether or not the change is listed later and also when the run gives up. A listed change's failure does not use up the three tries of the others, and does not count toward the stop below. While the server has taken nothing since the first failure, more failures than one send can hold changes ends the run failed: that bounds an outage to one whole send and each of its changes. Keep the last send taken after the first failure: it says both that there was one and what to repeat. When the last pass ends, list what failed if every one of them was listed already, or if there is such a send and a repeat of it is answered. The repeat goes through tried with the one-try option straight to client.postChanges; its answer is not applied and it marks nothing, since its records are settled. A repeat that fails means the run ends failed with nothing new listed; one that ends offline, signedOut, tooOld or updating ends the run that way. When listing, of a new recipe and its version, name the recipe. Otherwise the run must end failed.

    Listing is applySent with a result made here, as the too-big branch does; make one small helper serve both, including the count into progress.sentChanges, without which the line after Send now would say there was nothing to send. List before the closing pull, so a send the store did write is taken as sent by that pull, which removes the note and the mark.

    The clears go after the changes in sends of their own, through sendOne with its three tries, so a clear that fails holds no change back. A run that must end failed still makes the closing pull and applyHeld first, so copies kept by the sends that went arrive in the same run.

    Do not change cutSends, settle, client.js, DeviceState.jsx or any words. Comments say why, in three lines at most, with no line numbers and no ids.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/central/sync.test.js src/store/sync-apply.test.js tests/chaos.test.js tests/comment-scan.test.js</automated>
  </verify>
  <done>The reproduction fails on the old code and passes on the new; every existing engine and store test passes unaltered. Committed as fix.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: The cases that could lose, repeat or wrongly list a change</name>
  <files>app/src/central/sync.test.js, app/tests/sync-ladder.test.js, app/src/store/import-adds.test.js, app/src/ui/DeviceState.events.test.jsx, .planning/state-machines/INVENTORY.md</files>
  <read_first>
    - app/tests/sync-ladder.test.js: device, and the groups on lost answers and on failures mid-run
    - app/src/ui/DeviceState.events.test.jsx: openedRecorded, withFakeClock, and the tests of the try again (R5, R6)
    - app/src/store/import-adds.test.js: the group on unsent changes on a joined device
    - .planning/state-machines/INVENTORY.md, section J, entries 1, 2, 8 and 11
  </read_first>
  <behavior>
    Which change (sync.test.js):
    - Two failing changes among twelve, in different sends: ten arrive, both are listed, only those two.
    - A failing new recipe with two versions and a batch, beside another recipe: the other arrives; the recipe alone is listed; four wait; no version or batch was ever sent without the recipe before it. Mended, all four arrive with nothing listed.
    - A failing next version with a batch on it: its recipe and first version arrive, it is listed, its batch waits unlisted.
    - A failing edit to a version the store holds, with a new batch of it: the batch waits. Mended, both arrive and no copy is kept.
    - A Save beside a listed change goes at its first try, in a send without the listed one, with no sleep.
    An edit to a failed change (a server that fails by content):
    - Edited; put back as it was; and a new recipe's bad first version saved over: each goes in the next run, with nothing listed and nothing waiting. Edited to other bad words: it stays listed, and counts nothing against an Import.
    - Eleven bad changes and nothing else: the run ends failed. The first of them corrected: the next run sends it.
    - A send that was written and answered 500, then an edit to the same part, (a) when another device had changed the batch's other part, and (b) when a form on the record was open at the pull: the maker's edit stands, the other device's part is kept, and there is one kept copy.
    - An edit made during the search ends the run with newWork true and goes in the next.
    - A send that ended offline and was then edited is still repeated as it was sent, as today.
    Who is not blamed:
    - The server takes no send, 25 changes waiting: ends failed, nothing listed, 13 sends, sleeps 1000 and 3000.
    - It takes the first send and none after: ends failed, nothing listed, what went is not waiting.
    - It fails the first send, takes the second and then nothing, with 25 waiting: ends failed, nothing listed. The next run, with the server back, sends the rest.
    - The repeat before listing is the request that goes offline: ends offline, nothing new listed.
    - One change waiting, never listed, failing: ends failed, nothing listed, three sends.
    - A failure that ends while the run looks for it (the first send's three tries fail, then all is well): everything arrives, nothing listed.
    - One listed and one new change, the server taking neither: ends failed, only the first listed.
    Cut connections, each during the search and each followed by a run that settles everything: offline, signedOut, tooOld (a new engine after it) and updating end the run with their own end, and list nothing new.
    - A clear that waits beside a failing change is sent; a clear whose own send fails ends the run failed after the changes have gone.
    Nothing lost or doubled (sync-ladder.test.js, two devices, failFor):
    - landed true: the store wrote the change and answered 500. It is not listed at the end, both devices are equal, no copy.
    - The same with that run's closing pull cut off, and a second Save of the record before the next run: the second Save stands on both devices with no copy. This one proves that the flagged mark still says what was sent.
    - The same again with the other device's edit of the recipe between the write and the next pull: the second Save stands and the other device's recipe is one copy.
    - A Save of another record during the search ends the run with newWork true and goes in the next. A Save of the failing record during the search is kept and stands at the store at the end.
    - The other device changes the same recipe while this one is stuck: once mended, his stands and the other's is one copy, as for any two edits.
    Import (import-adds.test.js): reason failed joins the refusals that do not hold an Import, and still counts in waitingCount.
    The timer (DeviceState.events.test.jsx, fake clock): a run that ends with one listed change leaves no timer, and no request follows in 200 s; a click into the window then makes one run. A run with one unlisted failing change tries again at 5 s, as today. The bar's words are checked with barLine in both.
  </behavior>
  <action>
    Write these tests against Task 1's code, with chaos's failFor and the files' own helpers. They cover decisions 1 to 6. An older window is not in the suite: the suite holds one build, and the check is in the context. A test that fails for a fault in Task 1 is fixed there, in its own commit. If a case shows a rule in the context to be wrong, stop and say so; do not bend the test. The table of what the maker reads is the expected result: check barLine and pageBlock over the engine's state for every row but the third and the last.

    Bring INVENTORY.md up to date in its own dated style, one addition to each of entries 1 (sendAll's passes, and a failed send that no longer ends the run), 2 (an ok end may now leave a listed change that failed), 8 (such a run arms no try again) and 11 (the reason failed: listed, waiting; the sent mark's failed flag, and the present body offered under it).
  </action>
  <verify>
    <automated>npm --prefix app test -- src/central/sync.test.js tests/sync-ladder.test.js src/store/import-adds.test.js src/ui/DeviceState.events.test.jsx</automated>
  </verify>
  <done>Every case above is a passing test. The inventory says what the engine now does. Committed.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 3: The Worker names the fault, and the full proof</name>
  <files>app/worker/api.js, app/worker/index.js, app/worker/api.workers.test.js, app/worker/index.test.js</files>
  <read_first>
    - app/worker/api.js: the header, ROUTES, handleApi
    - app/worker/index.js: the header paragraph on what the Worker reads
    - app/worker/api.workers.test.js: call, and the two tests that answer 500
    - app/worker/index.test.js: the last group, which holds every file to no console call
  </read_first>
  <behavior>
    - A database that rejects, asked at /api/state: 500 as before, and console.error was called once with exactly 'api failed', '/api/state', 'Error'.
    - A TypeError at a path that is no route, with a query: the line reads 'other' and 'TypeError'; neither the path nor the query is in it.
    - A POST to /api/changes whose write fails: the line holds '/api/changes' and the name, and nowhere the signed-in email, the record's id, its words or the fault's message.
    - Every answer that is not a 500 (200, 403, 405, 426, 503 updating) logs nothing.
  </behavior>
  <action>
    Per decision 7, handleApi's catch takes the error and calls console.error once with three plain words: 'api failed', the route and the fault's name. The route is the path only when it is one of ROUTES' own keys, otherwise 'other', so nothing a caller types reaches the log. A thrown value with no name reads 'unknown'. Never pass the error, its message or its stack. The answer to the device does not change.

    Correct the headers of api.js and index.js, which both say the Worker logs nothing: a 500 leaves one line with the route and the fault's name, and nothing else is logged. In index.test.js the last group keeps every Worker file to no console call except api.js, which has exactly one; correct its title and comment too. The policy page stays as it is (see the context).

    Then the full proof, once, on the committed code: the full suite and lint, with the output and the commit's hash saved to 261229-caf-proof.txt in this quick folder. Redirect to the file and read the exit codes; do not pipe the runs. Run it again only if the code changes.

    Stage files by name: other work may be changing .planning. Do not push or deploy.
  </action>
  <verify>
    <automated>npm --prefix app test -- worker/api.workers.test.js worker/index.test.js</automated>
    <automated>npm --prefix app test && npm --prefix app run lint</automated>
  </verify>
  <done>The Worker tests pass, the two headers are true, and the saved proof shows the full suite and lint passing on the last code commit.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| device to Worker | A request carries the maker's records, email token and ids |
| Worker to Cloudflare's log | What the Worker logs is kept for up to 7 days |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-caf-01 | Tampering | applySent, reason failed | high | mitigate | The sent mark keeps the failed body until the next run's opening pull, so a send that did land is recognised before the edit goes; Task 2's ladder cases prove it. Two rare cases keep one extra copy and lose nothing (known limits) |
| T-caf-02 | Tampering | sendAll, order | high | mitigate | A change is not sent while a record it is made from is unsent, so no version is put back and no copy is made for it; Task 2 proves it for new versions, new recipes and edits |
| T-caf-03 | Denial of service | sendAll, requests | medium | mitigate | One try after the first failure, a stop at one send's worth of failures while nothing is taken, one repeat before listing, no timer for a listed change |
| T-caf-04 | Information disclosure | console.error in api.js | high | mitigate | Three fixed words only: no message, stack, path typed by the caller, email, id or body; workerd tests read the logged arguments |
| T-caf-05 | Repudiation | handleApi's 500 | low | mitigate | One log line for each fault |
| T-caf-SC | Tampering | npm installs | low | accept | No package is added |
</threat_model>

<verification>
- `npm --prefix app test` and `npm --prefix app run lint` pass on the committed code; the output is saved in this folder.
- `git diff` over the task's commits shows no change to DB_VERSION, the data version, `app/src/domain/`, `client.js`, `DeviceState.jsx` or any words on screen.
- The probe's sequence, now a test, sends the innocent change in the first run.
</verification>

<success_criteria>
One failing change holds back only what is made from it. It is listed in the approved words, still waits, and goes by itself once the server can take it or the maker corrects it. When the server takes nothing, no change is newly listed. A 500 leaves a line that says where and what kind.
</success_criteria>

<output>
Create `.planning/quick/261229-caf-one-failing-send-no-longer-holds-back-th/261229-caf-SUMMARY.md` when done.
</output>
