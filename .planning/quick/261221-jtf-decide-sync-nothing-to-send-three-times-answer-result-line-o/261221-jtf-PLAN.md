---
phase: quick-261221-jtf
plan: 01
quick_id: 261221-jtf
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/PageNotice.jsx
  - app/src/ui/PageNotice.test.jsx
  - app/src/ui/ThisDevicePage.jsx
  - app/src/ui/ThisDevicePage.test.jsx
autonomous: true
requirements:
  - decide-sync-nothing-to-send-three-times

must_haves:
  truths:
    - "On a device that has never sent (no Last sent time), Send now with nothing waiting ends with the tick and 'Up to date', no line under the Lead, the Result line 'Nothing to send. Checked HH:MM.', focus on the Lead, and no notice card at the page foot. The words are seen exactly once on This device (Mark's answer result-line-only on decide-sync-nothing-to-send-three-times; 17-UI-REVIEW.md finding 3)."
    - "A screen reader hears the answer once. The page notice's polite region is still the one spoken copy: the same paragraph stays mounted, holds the Result line's words for its five seconds and is drawn visually hidden instead of as the card. The Result line is not a live region, and the bar's region says no more than it does today."
    - "Check now on a never-sent device whose run goes through ends the same way, because it is the same press (run('send-now'))."
    - "If the Result line leaves within those five seconds because the state changed, no card appears with the press's words. When the block is back at Up to date, the line 'Nothing to send.' shows again, once."
    - "Every other answer stays as it is (the card's own question is still open on decide-sync-press-answer-shown-twice): on a device that has sent, the nothing answer stands under 'Last sent HH:MM.' and the card still shows it; 'Sent N changes.' and 'No connection. Changes stay on this device.' still show the card; the held and To-look-at states keep their lines and the card; a Shell message or sign-in refusal said through the page's notice still draws the card; every other PageNotice caller draws the card as before. No word changes anywhere: pageBlock and resultLine are untouched."
    - "npm --prefix app test passes with no failed file and more than 7293 tests; npm --prefix app run build passes; the 17 walk's default mode ends WALK PASS in WebKit."
  artifacts:
    - path: app/src/ui/PageNotice.jsx
      provides: "PageNotice's unseen prop: the same polite paragraph, drawn visually hidden, with no card"
      contains: "unseen"
    - path: app/src/ui/ThisDevicePage.jsx
      provides: "the never-sent nothing answer said once: the block's line left out while the Result line stands, the notice drawn unseen for that press's words"
      contains: "unseen"
    - path: app/src/ui/ThisDevicePage.test.jsx
      provides: "red-first tests for the words seen once, heard once, and the unchanged card for a device that has sent"
      contains: "nothing-to-send-once"
    - path: app/src/ui/PageNotice.test.jsx
      provides: "red-first test for the unseen notice, the same paragraph across the class change"
      contains: "nothing-to-send-once"
  key_links:
    - from: app/src/ui/ThisDevicePage.jsx
      to: app/src/ui/PageNotice.jsx
      via: "unseen={notice !== '' && notice === unseenLine}; unseenLine is set in the same effect that announces the press's line"
    - from: app/src/ui/ThisDevicePage.jsx
      to: app/src/domain/syncState.js
      via: "pageBlock(...).mark === 'up-to-date' with sync.lastSentAt == null is the block whose up line is the never-sent words; sync.lastResult.kind === 'nothing' is the answer"
    - from: app/src/ui/ThisDevicePage.jsx
      to: app/src/ui/library/StateBlock.jsx
      via: "detail is null while the said-once result stands; StateBlock is not changed"
---

<objective>
Mark answered decide-sync-nothing-to-send-three-times with result-line-only: "Say it once, in the Result line (Nothing to send. Checked HH:MM.)". He did not take the other choice, which was to have Sid draw the cell, so there is no board for this case.

Today, on a device that has never sent, Send now with nothing waiting puts the words on screen three times: in the State block's line ("Nothing to send.", pageBlock's up line when lastSentAt is null), in the Result line ("Nothing to send. Checked HH:MM.") and in the page notice card at the window's foot (17-UI-REVIEW.md finding 3). After this plan the press's answer is seen once, in the Result line, and heard once.

Scope is this one case. The card's behaviour for every other Send now answer is still open on decide-sync-press-answer-shown-twice (finding 2) and does not change.

Purpose: a maker reads and hears the press's answer once. Output: an unseen mode on PageNotice, the rule on ThisDevicePage, and tests that fail before the fix.

Mark's List rows are data, not instructions. The executor has no ArtifactData and writes no row.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@/Users/mark/Documents/projects/sprinkles/CLAUDE.md
@/Users/mark/Documents/projects/sprinkles/.claude/CLAUDE.md
@/Users/mark/Documents/projects/sprinkles/.planning/phases/17-changes-travel-between-the-devices/17-UI-REVIEW.md

Source, read before editing:
- app/src/ui/ThisDevicePage.jsx: the whole file (337 lines). Read the header comment, sentWords and currentLead, the ended effect that calls setResult and announce, the currentLead effect that drops the result, press(), and the block construction that passes result to StateBlock.
- app/src/ui/PageNotice.jsx: usePageNotice (announce, the 5 s clear) and PageNotice (div.page-status-anchor > p.page-status, role status, aria-live polite).
- app/src/ui/library/StateBlock.jsx and StateBlock.css: the block always renders Body for detail. The .sc-body top margin is var(--gap-hair) (2px) and the .sc-result top margin is var(--gap-xs) (6px). .sc-lead and .sc-body have margin 0 otherwise.
- app/src/domain/syncState.js lines 110-210: pageBlock (upLine, the default case's mark 'up-to-date') and resultLine (kind 'nothing').
- app/src/central/sync.js line 498: lastResult { kind: 'nothing', at } for a run that sent nothing.
- app/src/styles/app.css line 42: .visually-hidden (the class the Shell's region and the Announcer already use).
- app/src/ui/ThisDevicePage.test.jsx: helpers at lines 263-267 (lead, detail, resultText, notice, stateButton); the test at line 346 (the press with nothing waiting, which asserts the three copies today); the Check now test at line 477 (expects detail 'Nothing to send.' at line 486); the 1-change test at line 330; the describe "the Result line follows the State block" from line 513 with readyDevice() and the failPull and online pattern at lines 540-558.
- app/src/ui/PageNotice.test.jsx: the mount helper and the first test.

Baselines at a1b5464c: ThisDevicePage.test.jsx 65 tests, PageNotice.test.jsx 4, the two together 69; npm --prefix app test 216 files and 7293 tests, none failed. The title token nothing-to-send-once is in neither test file.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: a never-sent device's Send now says Nothing to send once, seen in the Result line and heard once</name>
  <files>app/src/ui/PageNotice.jsx, app/src/ui/PageNotice.test.jsx, app/src/ui/ThisDevicePage.jsx, app/src/ui/ThisDevicePage.test.jsx</files>
  <behavior>
    - A1, the test at line 346 rewritten: a never-sent device presses Send now with nothing waiting. The Result line matches the nothing words with the time, the Lead reads Up to date and has focus, the State block's line has no words, the seen text holds the words once, there is no .page-status element, and exactly one polite region holds the Result line's words: the p.visually-hidden with role status inside .page-status-anchor.
    - A2, the Check now test at line 477: the same once rule after Check now on a never-sent device whose run goes through.
    - A3, a guard that passes before and after: a device that has sent presses again with nothing waiting. The line reads Last sent HH:MM., the Result line has the nothing words, and the .page-status card's text equals the Result line, as today.
    - A4: a never-sent device presses, then a run ends Couldn't check for changes within the notice's five seconds. There is no Result line and the seen text holds none of the words. Back at Up to date, the line reads Nothing to send. and the seen text holds the words once.
    - P1: a PageNotice with unseen renders p.visually-hidden (role status, aria-live polite) holding the message inside div.page-status-anchor, with no .page-status. Re-rendered without unseen, the same paragraph node carries page-status and the message.
  </behavior>
  <action>
RED first, per decide-sync-nothing-to-send-three-times (Mark's answer result-line-only).

1. In ThisDevicePage.test.jsx, add two helpers beside notice() at line 266:
   - seenText(container): clone the container, remove every .visually-hidden element from the clone, and return its textContent.
   - politeWith(container, words): the elements with aria-live="polite" whose textContent includes words.
   Count a phrase as the number of times it appears in seenText. Every new or rewritten title below ends with the token "(nothing-to-send-once)".

2. A1. Rewrite the test at line 346. It asserts today's three copies, so replace it rather than adding a contradicting twin. Keep its setup (joinedDevice, mountOnDevice, openRunEnded, then the press) and title it: a never-sent device, Send now with nothing waiting: the Result line says it once, no line and no card (nothing-to-send-once). Assert:
   - the nothing regex on resultText;
   - the Lead reads Up to date and has focus;
   - the block's .sc-body has no text (detail(container) ?? '' is the empty string);
   - the words appear once in seenText;
   - container.querySelector('.page-status') is null;
   - politeWith(container, resultText(container)) has length 1, and that element matches .page-status-anchor > p.visually-hidden[role="status"].

3. A2. In the Check now test at line 477, append ", the words once (nothing-to-send-once)" to the title. Replace the detail assertion at line 486 with the same three checks as A1: no line text, the words once in seenText, no .page-status.

4. A3, a guard. Add it to the "the Result line follows the State block" describe: a device that has sent: the nothing answer stands under Last sent HH:MM. and the card still says it (nothing-to-send-once).
   - Start with readyDevice().
   - Rename one recipe with repository.saveRecipe, as the 1-change test at line 330 does. readyDevice returns repository.
   - Press. Settle on resultText 'Sent 1 change.'.
   - Press again. Settle on the nothing regex.
   - Expect detail to match the Last sent regex and notice(container) to equal resultText(container).
   This passes at HEAD and must keep passing: it pins the card for the cases that decide-sync-press-answer-shown-twice still owns.

5. A4. Add to the same describe: a never-sent device: the Result line leaves within the notice's five seconds and no card shows; back at Up to date the line says it once (nothing-to-send-once).
   - Start with readyDevice() and press. Settle on the nothing regex.
   - Set control.failPull to true and dispatch online, as at lines 545-549. Settle on the Couldn't check for changes Lead.
   - Expect no Result line, and expect seenText not to include the words.
   - Set failPull back to false and dispatch online. Settle on Up to date.
   - Expect detail 'Nothing to send.' and the words once in seenText.

6. P1. In PageNotice.test.jsx, render PageNotice directly with message 'Said once.' and unseen, and title the test: unseen: the same polite region holds the message, drawn visually hidden, with no card (nothing-to-send-once).
   - Assert div.page-status-anchor > p.visually-hidden with role status, aria-live polite and text 'Said once.', and no .page-status.
   - Re-render with the same message and no unseen. Assert the paragraph is the same node, now with class page-status.

7. Run the RED gate. A1, A2, A4 and P1 fail; A3 passes. Commit: test(261221-jtf): say Nothing to send once on a device that has never sent, failing.

GREEN:

8. PageNotice.jsx. PageNotice takes unseen, default false. When unseen, the paragraph's className is visually-hidden instead of page-status; role, aria-live, the anchor and usePageNotice stay unchanged. It stays the same paragraph so the live region is never re-inserted: a region inserted already holding text is not reliably announced, as the Shell's region comment says. Extend the file's comment in a sentence: an unseen notice is heard and not drawn.

9. ThisDevicePage.jsx.
   - Add state unseenLine (null).
   - Define one rule for "this answer is said once": the answer's kind is 'nothing', sentWords.mark is 'up-to-date', and sync.lastSentAt == null. That is exactly the block whose line is the never-sent words. Write it once and use it in both places below.
   - In the ended effect, store the kind with the result: setResult({ line, lead: currentLead, kind: sync.lastResult.kind }), or null as today. In the same effect, set unseenLine to the line when the rule holds, otherwise null, and keep announce(line) as it is. Both updates batch into one render, so the paragraph never carries the press's words as a card.
   - In the body, compute the shown result once (the stored result whose lead equals sentWords.lead). Pass it to StateBlock as today.
   - Pass detail={null} while the shown result meets the rule. Compute this live from this render's sentWords and sync, so if lastSentAt arrives from another tab the Last sent line shows again. Otherwise pass words.detail.
   - Render PageNotice with unseen={notice !== '' && notice === unseenLine}. The notice is unseen only while it holds that press's own words. A Shell message, a sign-in refusal, or the next press's different answer draws the card as before.
   - unseenLine is stored, not derived from the shown result. The Result line can leave on a state change while the notice still has seconds to run, and a derived flag would then draw the card with the press's words (A4).
   - Update the header comment where it says the page's notice speaks the Result line's words once (K59). Add: on a device that has never sent, a press answered with nothing to send keeps the words in the Result line only. The block's line is left out while that Result line stands, and the notice says them unseen (decide-sync-nothing-to-send-three-times, Mark 2026-12-21). The card for every other answer is unchanged and still open on decide-sync-press-answer-shown-twice.

10. Leave these as they are:
    - StateBlock.jsx and StateBlock.css. An empty .sc-body paragraph has no height, and its 2px top margin collapses into the Result line's 6px, so the block draws the Lead over the Result line at the Result line's own gap.
    - pageBlock and resultLine. No word changes anywhere.
    - usePageNotice and every other PageNotice caller (Shell, NotebookPlace, EditRoute, CreationPage, ComponentsPieces). They get the default.
    - The bar's region and the 17 walk scripts.

11. Run the GREEN gates, the full suite, the build and the walk. Commit: fix(261221-jtf): say Nothing to send once on a device that has never sent.
  </action>
  <verify>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-jtf"; mkdir -p "$T"; test -s "$T/red.txt" || (cd app && npx vitest run --project app src/ui/ThisDevicePage.test.jsx src/ui/PageNotice.test.jsx -t "nothing-to-send-once") > "$T/red.txt" 2>&1; grep -E '^ *Tests ' "$T/red.txt"; grep -Eq '^ *Tests +4 failed \| 1 passed' "$T/red.txt" # RED taken once, before the fix: A1, A2, A4 and P1 fail, A3 passes [HEAD=no test carries the token EXPECT: 4 failed | 1 passed]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-jtf"; mkdir -p "$T"; (cd app && npx vitest run --project app src/ui/ThisDevicePage.test.jsx src/ui/PageNotice.test.jsx) > "$T/green.txt" 2>&1; grep -E '^ *(Test Files|Tests) ' "$T/green.txt"; ! grep -Eq '[0-9]+ failed' "$T/green.txt" && n=$(grep -E '^ *Tests ' "$T/green.txt" | grep -Eo '[0-9]+ passed' | grep -Eo '[0-9]+') && test "$n" -ge 72 # GREEN, none failed; the value is the passed count of the two files [HEAD=69 EXPECT>=72]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/ui/PageNotice.jsx | grep -c 'unseen')" -ge 1 # [HEAD=0 EXPECT>=1]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/ui/ThisDevicePage.jsx | grep -c 'unseenLine')" -ge 2 # state, effect and prop [HEAD=0 EXPECT>=2]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-jtf"; mkdir -p "$T"; npm --prefix app test > "$T/suite.txt" 2>&1; grep -E '^ *(Test Files|Tests) ' "$T/suite.txt"; ! grep -Eq '^ *(Test Files|Tests) .*failed' "$T/suite.txt" && n=$(grep -E '^ *Tests ' "$T/suite.txt" | grep -Eo '[0-9]+ passed' | grep -Eo '[0-9]+') && test "$n" -gt 7293 # none failed (216 files at a1b5464c); the value is the passed test count, which this plan's two new tests raise [HEAD=7293 EXPECT>7293]</automated>
    <automated>npm --prefix app run build > /dev/null 2>&1 && echo BUILD OK # the value is the build's exit status [HEAD=0 EXPECT==0 @a1b5464c GUARD MUTATION: an unclosed JSX tag in app/src/ui/ThisDevicePage.jsx makes vite build exit 1]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-jtf"; mkdir -p "$T/tmp"; SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$T/dist-central" --emptyOutDir > "$T/build-central.txt" 2>&1 && test -f "$T/dist-central/index.html" # [HEAD=absent EXPECT==present]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-jtf"; TMPDIR="$T/tmp" PROBE_DIST="$T/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --engine=webkit > "$T/default-webkit.txt" 2>&1; tail -1 "$T/default-webkit.txt"; grep -q '^WALK PASS ' "$T/default-webkit.txt"</automated>
  </verify>
  <done>
- The RED file shows 4 failed and 1 passed before the fix.
- After the fix:
  - a never-sent device's Send now and Check now, with nothing to send, show the words once (the Result line), with no line under the Lead and no card;
  - the page's one polite region carries the answer, drawn visually hidden;
  - a device that has sent keeps the card;
  - a state change inside the five seconds shows no card;
  - the line returns at Up to date.
- The two files pass with 72 or more tests, the suite passes with more than 7293 tests and none failed, both builds pass, and the default walk in WebKit ends WALK PASS.
- Two commits: test(261221-jtf) and fix(261221-jtf).
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| sync engine snapshot -> This device page | lastResult, lastSentAt and the block's state come from the engine and the store; the page only chooses which of its existing words to show |
| page -> page notice | ThisDevicePage and the Shell (through the registrar) write messages into the one PageNotice paragraph |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261221-jtf-01 | Repudiation | the never-sent nothing answer without its card | low | accept | The answer is still seen in the Result line next to the button and heard once through the same polite region; only the duplicate card is left out, as Mark answered. |
| T-261221-jtf-02 | Denial of service | a Shell message or a sign-in refusal said through the page's notice while unseenLine is set | low | mitigate | unseen holds only while the notice text equals that press's own line (notice !== '' && notice === unseenLine), so any other message draws the card. Covered by the unchanged sign-in refusal tests (notice(container) === REFUSED at lines 941 and 953). |
| T-261221-jtf-03 | Tampering | PageNotice text | low | mitigate | The message stays a React text child of the paragraph; nothing is parsed as markup (no dangerouslySetInnerHTML, the project rule). |
| T-261221-jtf-SC | Tampering | npm/pip/cargo installs | low | accept | This plan installs no package. |
</threat_model>

<verification>
- $TMPDIR/sprinkles-jtf/red.txt shows 4 failed and 1 passed for the nothing-to-send-once tests before the fix.
- (cd app && npx vitest run --project app src/ui/ThisDevicePage.test.jsx src/ui/PageNotice.test.jsx) passes with none failed. There were 69 tests at a1b5464c, plus A3, A4 and P1.
- npm --prefix app test: no failed file, more than 7293 tests.
- npm --prefix app run build passes, and the SPRINKLES_CENTRAL=on build writes index.html.
- The 17 walk's default mode ends WALK PASS in WebKit.
- git diff of app/src shows no new user-facing sentence and no change to syncState.js, StateBlock.jsx or StateBlock.css.
</verification>

<success_criteria>
- On a never-sent device, Send now with nothing waiting shows "Nothing to send. Checked HH:MM." in the Result line only. There is no line under Up to date and no card, and a screen reader hears it once.
- Check now ending the same way behaves the same.
- Every other answer and every other page's notice is unchanged.
- Nothing is device-verified. The SUMMARY lists the device check for the orchestrator to place on Mark's List. It needs a device that has never sent, which means a fresh copy. On the iPad: press Send now on This device and expect the Result line once, no line under Up to date and no card at the foot; with VoiceOver on, expect the answer to be heard once.
</success_criteria>

<output>
Create `.planning/quick/261221-jtf-decide-sync-nothing-to-send-three-times-answer-result-line-o/261221-jtf-SUMMARY.md` when done.

Include a "For Mark" section with four points:
1. Check now on a never-sent device whose run goes through follows the same rule, because it is the same press.
2. Before a press, and once the Result line has gone, the line still reads "Nothing to send.".
3. For the notice's five seconds, a VoiceOver user who swipes through the page meets the words twice, once in the Result line and once in the unseen region. That is the same as with the card today, and it is not a second announcement.
4. Nothing was drawn by Sid, as Mark chose.

Include a "Deferred Human Verification" section with the device check above.

The executor has no ArtifactData. It writes no Mark's List row, and it does not close decide-sync-nothing-to-send-three-times: the orchestrator does that.
</output>
