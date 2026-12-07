# Phase 15 rows for Mark's List

Written by plan 15-04 on 2026-12-06 (UTC). The orchestrator writes each row to Mark's List word for word: each `detail` is the text inside its fence, and a decide row's `options` are the lines under `- options:` (id, then label; the one ending `(recommended)` carries `recommended`). Every row has status `open`, `addedBy: "claude"`, `owner: "mark"`, `phase: "15"`, and `createdAt` and `updatedAt` read from the clock at the write. Before writing a row, the orchestrator reads its id on Mark's List with `get` and stops if a row with that id exists: an id is never reused or renamed. No row names an email address, an account id or a token; the rows say "your email". Plans 15-05, 15-10 and 15-11 add their rows below.

Row ids carry no phase (the phase goes in the `phase` field). The two rows already on the list from discussion, `decide-p15-below-724-offer-and-advice` and `look-p15-round3-offline-shell`, keep their ids and are not in this file.

Order: rows 1 to 3 were answered first (second-token, safari, accept). Row 4 and row 5 are Mark's hands in the dashboard and the Keychain prompt; write rows 4 and 5 only. Row 6 is run by Claude, not written to Mark's List, and only after rows 4 and 5 are done with main pushed to origin.

Check with `node .planning/phases/15-sprinkles-opens-with-no-connection/15-row-check.mjs` before handing any row to the orchestrator.

Plan 15-05's device runs are rows 7 to 13. Hand over rows 7, 8, 9, 12 and 13 as one batch, in that order. Rows 10 and 11 (the iPhone) are written only if Mark lifts his phone deferral of 2026-11-27 for Phase 15; the orchestrator asks him before the first of them. Every wait is 20 minutes (Session minutes 15, plus 5). Rows 14 and 15 (the decisions) are added by the same plan after Mark's pastes are in.

## 1. decide-spike-token

- id: `decide-spike-token`
- kind: `decide`
- owner: `mark`
- needs: `answer`
- phase: `15`
- title: Token for the spike host
- where.label: Mark's List
- source: Plan 15-04, D-02, research Q5 and open question 7.
- options:
  - `second-token`: A second token: Individual Workers Editor on sprinkles-spike and Workers Routes Write on sprinkl.es, in its own Keychain item. Deleted with the spike host; your deploy token does not change. (recommended)
  - `widen`: Add sprinkles-spike to your deploy token. One token less to delete, but it can deploy a second Worker until you take sprinkles-spike off it at teardown.

detail:

```text
The spike host try.sprinkl.es runs as its own Worker, sprinkles-spike. Your deploy token can deploy only the Worker sprinkles, so the spike needs a token that can deploy sprinkles-spike.
Either way the token lives only in the Keychain and goes when the spike host goes.
```

## 2. decide-mac-browser

- id: `decide-mac-browser`
- kind: `decide`
- owner: `mark`
- needs: `answer`
- phase: `15`
- title: Browser for the Mac checks
- where.label: Mark's List
- source: Research open question 4, D-10.
- options:
  - `safari`: Safari: the browser the storage line's Safari words are about, and no prompt. (recommended)
  - `chrome`: Chrome.
  - `firefox`: Firefox: expect its storage prompt once this phase ships.

detail:

```text
Each Mac check in this phase runs in one browser. The storage line on the policy page answers differently by browser: Safari shows its Safari-tab answer; Firefox shows its own prompt about storing data the first time Sprinkles asks.
```

## 3. decide-clean-pen

- id: `decide-clean-pen`
- kind: `decide`
- owner: `mark`
- needs: `answer`
- phase: `15`
- title: Open pen with nothing typed, after Update
- where.label: Mark's List
- source: Research Q2 and open question 2, D-05.
- options:
  - `accept`: Accept: a recipe-page pen with nothing typed comes back closed; the device check says "a pen holding ink". (recommended)
  - `keep-clean-pens`: Keep empty recipe-page pens too: this changes the kept-draft rules and the Escape rule, needs its own plan, and Update waits until that plan is built and you approve it.

detail:

```text
Pressing Update writes any kept draft first, then reloads. A pen holding ink (anything typed or changed) comes back as it was, with "Draft kept. Cancel discards it."
On a recipe's page, a pen opened with nothing typed (Next version, Develop, Correct, Record tasting) is not kept, so after Update it comes back closed and nothing is lost.
A new recipe keeps its name from Start, and an Edit page reopens from its own address, so both come back either way.
Success criterion 2 says an open pen is still there.
```

## 4. todo-spike-worker-and-token

- id: `todo-spike-worker-and-token`
- kind: `todo`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Run: spike Worker and its token
- where.label: Cloudflare dashboard and Terminal on the Mac
- source: Plan 15-04 for D-02, research Q5. Your answer on decide-spike-token was second-token, so this is the second-token version.

detail:

```text
1. In Cloudflare, open Workers & Pages, choose Create application, then Start with Hello World, name it sprinkles-spike, and Deploy.
Expect: never Git, a template or static files; the first spike deploy replaces Hello World.
2. Open sprinkles-spike, then Settings, then Domains & Routes, and turn off workers.dev and Preview URLs.
Expect: no address listed for sprinkles-spike.
3. Open Manage Account, then Account API Tokens, choose Create Token, then Custom token, and name it sprinkles-spike-deploy.
4. Add a permission: Individual Workers Editor, for the Worker sprinkles-spike only.
5. Add a permission: Workers Routes Write, for the zone sprinkl.es only.
Expect: two permissions; neither names the Worker sprinkles and neither says Admin.
6. Create the token and copy it.
7. In Terminal, run: security add-generic-password -U -a "$USER" -s sprinkles-spike-cloudflare-api-token -w
Expect: a password prompt; paste the token there, never on the command line. Run it again if you pasted wrongly: -U replaces the item.
8. Run: security find-generic-password -s sprinkles-spike-cloudflare-api-token -a "$USER" > /dev/null && echo ok
Expect: ok.
9. Reply on this row with the two permissions as the summary showed them. Never paste the token anywhere.
Pass: the spike token is in its own Keychain item and names neither the Worker sprinkles nor Admin.
```

## 5. todo-spike-access

- id: `todo-spike-access`
- kind: `todo`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Run: login for the spike host
- where.label: Cloudflare Zero Trust dashboard
- source: Plan 15-04 for D-03, T-15-12, research Q5. The 15-minute label is assumed; later checks wait the duration you read here plus 5 minutes.

detail:

```text
1. In Cloudflare Zero Trust, open Access, then Applications, choose Add an application, then Self-hosted.
2. Name it Sprinkles spike, and add a public hostname: subdomain try, domain sprinkl.es, path empty.
3. Set the application session duration to 15 minutes.
Expect: if 15 minutes is not offered, choose the shortest above it. Later checks wait that long plus 5 minutes.
4. Add a policy: action Allow, Include, Emails, your email only.
5. Set login methods to One-time PIN only, with instant authentication off, and save.
6. Open the application Sprinkles and read it.
Expect: one public hostname, sprinkl.es, with its policy, One-time PIN and 1-month session as before.
7. Reply on this row with the spike's session duration as the dashboard shows it, in minutes.
Pass: try.sprinkl.es has its own application with a short session, and Sprinkles is unchanged.
```

## 6. run-spike-deploy

NOT written to Mark's List. Mark chose on decide-spike-deploy-runner that Claude runs the deploys, so this is the orchestrator's run, with Mark's hands needed only if step 4 asks for the DNS flush. It stays in this file so plan 15-05 and the record cite one set of steps.

- id: `run-spike-deploy`
- kind: `todo`
- owner: `claude`
- needs: `none`
- phase: `15`
- title: First spike deploy, run by Claude
- where.label: The main checkout, run by the orchestrator
- source: Plan 15-04 for D-02 and OFFL-03, with decide-spike-deploy-runner. Spike deploys keep every production gate, so main must be pushed and clean outside .planning/. The token is read from its own Keychain item by the script and is never printed.

detail:

```text
Set-up: after todo-spike-worker-and-token and todo-spike-access are both done by Mark and the Keychain item sprinkles-spike-cloudflare-api-token exists, in the main checkout, with main pushed and nothing uncommitted outside .planning/.
1. Run: npm --prefix app install
Expect: it finishes with no error, from the committed lockfile.
2. Run: node app/scripts/deploy-spike.mjs
Expect: GATE PASS lines, the build, then DEPLOY PASS as the last line.
3. If a line says DEPLOY FAIL with a certificate, TLS or handshake error, wait 2 minutes and repeat step 2 only.
4. If a line says DEPLOY FAIL with ENOTFOUND for try.sprinkl.es, wait 30 minutes and repeat step 2. If it still fails, Mark flushes the Mac's DNS cache (a sudo password, his hands): sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder. Then repeat step 2. The flush helps only after the router's own cached answer has expired (the router holds it first, for the zone's negative TTL, 1800 seconds); flushing before that changes nothing.
5. Record every line of the last run in 15-SPIKE.md Deploy; where a Cloudflare address holds an account id, write <account> in its place.
Pass: the last line is DEPLOY PASS.
```

## 7. check-spike-mac

- id: `check-spike-mac`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Spike host on the Mac, with and without Wi-Fi
- where.label: Safari on the Mac
- source: Plan 15-05 for D-01 and OFFL-01. Walked in Playwright WebKit (15-probe-walk.mjs, PROBE PASS 15 checks): the probe's buttons, a missing file reported missing, an offline Ping. Not walkable there: the sign-in and Wi-Fi off.

detail:

```text
1. In Safari, open https://try.sprinkl.es/ and sign in with the code sent to your email.
Expect: Sprinkles' Home, with the recipes Sprinkles comes with.
2. Reload the page once.
Expect: Home again.
3. In a new tab, open https://try.sprinkl.es/nope.js
Expect: a not-found page, not Sprinkles.
4. In a new tab, open https://try.sprinkl.es/assets/probe
Expect: a page titled Sprinkles spike probe, not Sprinkles.
5. On the probe tab, tap Ask to keep storage, Check for update, Ping and Read manifest, one after the other.
6. Tap Copy results and paste them on this row.
7. Turn Wi-Fi off. In a new tab, open https://try.sprinkl.es/privacy
Expect: the policy page opens.
8. On the probe tab, tap Ping.
9. Tap Copy results and paste them on this row.
10. Turn Wi-Fi on.
Pass: both pastes are on this row and steps 1 to 4 and 7 say what showed.
```

## 8. check-spike-ipad-tab

- id: `check-spike-ipad-tab`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Spike host in a Safari tab on the iPad
- where.label: Safari on the iPad
- source: Plan 15-05 for D-01, OFFL-01 and OFFL-03. Walked in Playwright WebKit (15-probe-walk.mjs, PROBE PASS 15 checks): the probe's buttons, a missing file reported missing, an offline Ping. Not walkable there: the sign-in, the iPad itself and Airplane Mode.

detail:

```text
If the first address does not open at all, not even a sign-in page, write that on this row and stop: the router may not know the name yet.
1. In Safari, open https://try.sprinkl.es/ and sign in with the code sent to your email.
Expect: Sprinkles' Home, with the recipes Sprinkles comes with.
2. Reload the page once.
Expect: Home again.
3. In a new tab, open https://try.sprinkl.es/nope.js
Expect: a not-found page, not Sprinkles.
4. In a new tab, open https://try.sprinkl.es/assets/probe
Expect: a page titled Sprinkles spike probe, not Sprinkles.
5. On the probe tab, tap Ask to keep storage, Check for update, Ping and Read manifest, one after the other.
6. Tap Copy results and paste them on this row.
7. Close every try.sprinkl.es tab, then turn on Airplane Mode.
8. Open a new Safari tab and go to try.sprinkl.es
Expect: Sprinkles opens with its recipes.
9. Turn Airplane Mode off.
Pass: the paste is on this row and steps 1 to 4 and 8 say what showed.
```

## 9. check-spike-ipad-home-screen

- id: `check-spike-ipad-home-screen`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Spike host as a Home Screen app on the iPad, signing in inside it
- where.label: The iPad, Home Screen
- source: Plan 15-05 for D-01, D-04, OFFL-01 and OFFL-03. Do this after check-spike-ipad-tab, so you are signed in in Safari. Sprinkles' Home Screen app is left unopened for the wait so its first load has to pass the login. Not walkable in WebKit: the Home Screen, the sign-in inside an app and Airplane Mode.

detail:

```text
Sprinkles' Home Screen app and the probe's are separate apps, each with its own sign-in and storage.
1. In Safari at https://try.sprinkl.es/, tap Share, then View More, then Add to Home Screen. Turn on Open as Web App, then tap Add. Do not open it yet.
Expect: the new icon is named Sprinkles.
2. In Safari at https://try.sprinkl.es/assets/probe, add it to the Home Screen the same way, open it from the Home Screen, and sign in if asked.
3. In the probe app, tap Register worker and wait for its answer, then tap Ask to keep storage, Check for update, Ping and Read manifest.
4. Tap Copy results and paste them on this row.
5. Write the time now, then leave Sprinkles' Home Screen app unopened for 20 minutes.
6. Open Sprinkles from the Home Screen.
Expect: a sign-in page inside the app.
Write which you saw: a sign-in page inside the app, Safari opening, or Sprinkles with no sign-in.
7. Sign in with the code sent to your email, if asked.
Expect: Sprinkles' Home inside the app, not Safari.
Write whether a code was asked for.
8. Wait one minute on Home, close Sprinkles, turn on Airplane Mode, and open Sprinkles from the Home Screen.
Expect: it opens with its recipes.
9. Turn Airplane Mode off.
Pass: step 6 showed a sign-in page inside the app and step 7 came back to Sprinkles inside it. If step 6 showed Sprinkles with no sign-in, write that; the login inside the app then counts as not seen.
```

## 10. check-spike-iphone-tab

- id: `check-spike-iphone-tab`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Spike host in a Safari tab on the iPhone
- where.label: Safari on the iPhone
- source: Plan 15-05 for D-01, OFFL-01 and OFFL-03. Walked in Playwright WebKit (15-probe-walk.mjs, PROBE PASS 15 checks): the probe's buttons, a missing file reported missing, an offline Ping. Not walkable there: the sign-in, the iPhone itself and Airplane Mode. Written to Mark's List only if he lifts the phone deferral for Phase 15.

detail:

```text
If the first address does not open at all, not even a sign-in page, write that on this row and stop: the router may not know the name yet.
1. In Safari, open https://try.sprinkl.es/ and sign in with the code sent to your email.
Expect: Sprinkles' Home, with the recipes Sprinkles comes with.
2. Reload the page once.
Expect: Home again.
3. In a new tab, open https://try.sprinkl.es/nope.js
Expect: a not-found page, not Sprinkles.
4. In a new tab, open https://try.sprinkl.es/assets/probe
Expect: a page titled Sprinkles spike probe, not Sprinkles.
5. On the probe tab, tap Ask to keep storage, Check for update, Ping and Read manifest, one after the other.
6. Tap Copy results and paste them on this row.
7. Close every try.sprinkl.es tab, then turn on Airplane Mode.
8. Open a new Safari tab and go to try.sprinkl.es
Expect: Sprinkles opens with its recipes.
9. Turn Airplane Mode off.
Pass: the paste is on this row and steps 1 to 4 and 8 say what showed.
```

## 11. check-spike-iphone-home-screen

- id: `check-spike-iphone-home-screen`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Spike host as a Home Screen app on the iPhone, signing in inside it
- where.label: The iPhone, Home Screen
- source: Plan 15-05 for D-01, D-04, OFFL-01 and OFFL-03. Do this after check-spike-iphone-tab, so you are signed in in Safari. Sprinkles' Home Screen app is left unopened for the wait so its first load has to pass the login. Not walkable in WebKit: the Home Screen, the sign-in inside an app and Airplane Mode. Written to Mark's List only if he lifts the phone deferral for Phase 15.

detail:

```text
Sprinkles' Home Screen app and the probe's are separate apps, each with its own sign-in and storage.
1. In Safari, go to https://try.sprinkl.es/. Tap the Page Menu button, then Share. Scroll down and tap Add to Home Screen. Turn on Open as Web App, then tap Add. Do not open it yet.
Expect: the new icon is named Sprinkles.
2. In Safari at https://try.sprinkl.es/assets/probe, add it to the Home Screen the same way, open it from the Home Screen, and sign in if asked.
3. In the probe app, tap Register worker and wait for its answer, then tap Ask to keep storage, Check for update, Ping and Read manifest.
4. Tap Copy results and paste them on this row.
5. Write the time now, then leave Sprinkles' Home Screen app unopened for 20 minutes.
6. Open Sprinkles from the Home Screen.
Expect: a sign-in page inside the app.
Write which you saw: a sign-in page inside the app, Safari opening, or Sprinkles with no sign-in.
7. Sign in with the code sent to your email, if asked.
Expect: Sprinkles' Home inside the app, not Safari.
Write whether a code was asked for.
8. Wait one minute on Home, close Sprinkles, turn on Airplane Mode, and open Sprinkles from the Home Screen.
Expect: it opens with its recipes.
9. Turn Airplane Mode off.
Pass: step 6 showed a sign-in page inside the app and step 7 came back to Sprinkles inside it. If step 6 showed Sprinkles with no sign-in, write that; the login inside the app then counts as not seen.
```

## 12. check-spike-run-out

- id: `check-spike-run-out`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Spike session left to run out, on the iPad
- where.label: Safari on the iPad
- source: Plan 15-05 for D-01, D-03 and SIGN-04. The order matters. The first paste (step 3) reads the run-out before any page can renew the session. /privacy (step 4) is an app route, so this device's own copy answers it and it never reaches the login. The probe's address with a query (step 5) is not an app route and is not kept on the device, so only it reaches the login and its return to the address asked for. Not walkable in WebKit: the wait, the sign-in and Airplane Mode.

detail:

```text
After check-spike-ipad-tab, with https://try.sprinkl.es/assets/probe open in a Safari tab.
1. Write the time now, then leave the iPad for 20 minutes. Open nothing on try.sprinkl.es meanwhile.
2. On the probe tab, tap Ping, then Check for update.
3. Tap Copy results and paste them on this row.
4. In a new tab, open https://try.sprinkl.es/privacy
Expect: the policy page, with no sign-in.
Write what showed.
5. In a new tab, open https://try.sprinkl.es/assets/probe?after=1
Expect: a sign-in page.
Write which you saw: a sign-in page, or the probe with no sign-in.
6. If a sign-in page showed, sign in with the code sent to your email.
Expect: the probe, at the address from step 5, not Sprinkles' Home.
7. Turn on Airplane Mode, then tap Ping on this probe tab.
8. Tap Copy results and paste them on this row.
9. Turn Airplane Mode off.
Pass: both pastes are on this row and steps 4 to 6 say what showed.
```

## 13. check-spike-revoke

- id: `check-spike-revoke`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Spike sessions revoked, on the iPad
- where.label: Zero Trust on the Mac, then the iPad
- source: Plan 15-05 for D-03, SIGN-04 and T-15-15. The per-application revoke ends the spike's sessions only; the user-level revoke would sign you out of sprinkl.es everywhere, so this row never uses it. Do this after check-spike-run-out, while its probe tab is still open. Not walkable in WebKit: the dashboard and the iPad.

detail:

```text
This ends the spike's sessions only. Never use Users, then Revoke, in Zero Trust: that signs you out of sprinkl.es on every device.
1. With https://try.sprinkl.es/assets/probe open on the iPad, open Zero Trust on the Mac, then Access, then Applications, then Sprinkles spike, and choose Revoke existing tokens.
Expect: it names Sprinkles spike only.
2. On the iPad, on the probe tab, tap Ping, then Check for update.
3. Tap Copy results and paste them on this row.
4. On the iPad, open try.sprinkl.es in a new tab and write what shows.
5. On the iPad, open https://sprinkl.es/ in a new tab.
Expect: Sprinkles opens without asking you to sign in.
If it asks you to sign in, write that.
Pass: the paste is on this row, step 4 says what showed, and step 5 opened Sprinkles without a sign-in.
```

## 14. decide-home-screen-advice

- id: `decide-home-screen-advice`
- kind: `decide`
- owner: `mark`
- needs: `answer`
- phase: `15`
- title: Decision 12: Home Screen advice
- where.label: Mark's List
- source: Plan 15-05 for D-01, D-04 and D-16, resting on 15-SPIKE.md Findings and D-04; the iPad's words are sketch 020's "The Home Screen advice"; the iPhone's are D-16's, worded here.
- options:
  - `advise`: Advise it: build the advice on Home's foot and the policy page, iPad and iPhone, with these words, the two proposed sentences included, and any change you write; to change or drop either, say so in your answer. (recommended)
  - `hold`: Hold the advice back (D-04): ship the offline shell, Update and the storage line; the Safari-tab line already says Safari may clear an unused site after about a week; no advice is built, so the sentence on clearing website data is not shipped either; OFFL-03 is reworded to: The app asks the browser to keep its storage and shows whether that was granted. In a Safari tab it says plainly that Safari may clear a site that has not been used for about a week. Write any change to that wording in your answer.
  - `require`: Require it: a new design round decides what a Safari tab shows, the proposed sentences with it; nothing for it is built until that round is done, and Phase 15 stays open until it is built, unless you move that part of OFFL-03 to a later phase in your answer.

detail:

```text
What the spike showed (15-SPIKE.md, Findings and D-04). On the iPad, Sprinkles added to the Home Screen showed a sign-in page inside the app, asked for a code, and came back to Sprinkles inside the app; it then opened with its recipes with no connection. A Safari tab on the Mac and on the iPad was refused when it asked the browser to keep its storage; the Home Screen app was granted. That is one device: the iPhone was not tried (phone work is deferred), so it rests on the iPad alone. Not tested: a week without use, which is what the first sentence of the advice rests on (WebKit's published rule, with the grant seen here). Also seen: the Home Screen app asked for its own sign-in code on its first open, although the iPad's Safari tab was already signed in; the words below do not say so.

The advice on the iPad as it would ship (provisional, from sketch 020):
Title: Add Sprinkles to Home Screen
"A Home Screen app is not cleared after a week without use. It starts with its own copy, holding only the recipes Sprinkles comes with, so bring yours across with a file."
Step 1: Export. In this Safari tab, tap Export in the bar.
Step 2: Add to Home Screen. Tap Share, then View More, then Add to Home Screen. Turn on Open as Web App, then tap Add.
Step 3: Import. Open Sprinkles from the Home Screen, tap Import in the bar, and choose the file you exported.
Closing sentence: "The Home Screen app and this tab keep separate copies: what you save in one does not show in the other."

The advice on the iPhone (proposed, per D-16: it keeps the Add to Home Screen step and leaves out Export and Import):
Title: Add Sprinkles to Home Screen
"A Home Screen app is not cleared after a week without use. It starts with its own copy, holding only the recipes Sprinkles comes with, and this tab keeps its own."
Step: Add to Home Screen. Tap the Page Menu button, then Share. Scroll down and tap Add to Home Screen. Turn on Open as Web App, then tap Add.

Proposed, new: not on the approved board. As its own paragraph after the closing sentence on the iPad and after the step on the iPhone: "If you clear Sprinkles' website data in Safari's settings, this tab's copy goes with it, and Sprinkles needs a connection to open again."
Why: clearing a site's data removes the service worker and the device's copy together, and the advice should say so where it matters (15-CONTEXT carries that rule forward).

Proposed, new: for an iPad window narrower than 724 points. It shows on the iPad only in such a window, before the steps: "In a narrow window the bar leaves out Export and Import. Make this window wider first."
Why: below 724 the bar leaves out Export and Import, so in Split View the iPad's steps name tools that are not there.

Write any change to these words in your answer, and say there whether to keep each proposed sentence, change it (with your words) or drop it.
Recommended: advise. The login completed and came back inside the Home Screen app on the iPad, the one device observed; the iPhone is not covered.
```

## 15. decide-manifest-and-icon

- id: `decide-manifest-and-icon`
- kind: `decide`
- owner: `mark`
- needs: `answer`
- phase: `15`
- title: Home Screen name, colour and icon
- where.label: Mark's List
- source: Plan 15-05, research open question 1 and Pitfall 9; the build's manifest in app/vite.config.js.
- options:
  - `as-proposed`: Sprinkles, white, no icon in this phase; an icon is drawn in a later design round. (recommended)
  - `change-words`: Change the name or colour: write them in your answer.
  - `icon-first`: Sid draws an icon first, and the advice waits for it.

detail:

```text
When Sprinkles is added to the Home Screen it takes its name and colours from the build: name and short name "Sprinkles", theme and background white (the app's background). There is no icon, so the Home Screen shows a picture of the page.
On the iPad the icon was added to the Home Screen, but what it was named and what it showed was not written on the row, so this is as built, not as seen.
```

Plan 15-10's rows are 16 to 29, written on 2026-12-07 (UTC). Rows 16, 25 and 27 are deploys run by Claude (Mark's decision of 2026-12-06 that Claude runs the deploys) and are not written to Mark's List. Row 16 is already done: the orchestrator ran it between waves and its readings are in the row. Rows 19 and 21 are the iPhone's and are not written to Mark's List unless he lifts the phone deferral for Phase 15 (it stood at plan 15-05). Row 20 is written because decision 12 is advise. Hand rows 26, 28 and 29 over first, in that order (plan 15-10's checkpoint, before the spike host comes down); rows 17, 18, 20, 22, 23 and 24 are the end-of-phase rows. Every wait is 20 minutes (Session minutes 15, plus 5). Each source line says which steps a script has already walked and in which engine: Playwright WebKit and desktop Chrome are not the iPad or the Mac's Safari, and nothing here runs against the real login.

## 16. run-offline-shell-deploy

- id: `run-offline-shell-deploy`
- kind: `todo`
- owner: `claude`
- needs: `none`
- phase: `15`
- title: Deploy Phase 15 to sprinkl.es, run by Claude
- where.label: The main checkout, run by the orchestrator
- source: Plan 15-10, with Mark's decision of 2026-12-06 that Claude runs the deploys (the Keychain item only, no wrangler login). NOT written to Mark's List. DONE: the orchestrator ran it on 2026-12-07 from main at feec9a53 (wave 6 merged, every check passing).

detail:

```text
Set-up: when the build is safe to deploy, in the main checkout.
1. Run: npm --prefix app install
Expect: it finishes with no error, from the committed lockfile.
2. Run: npm --prefix app run deploy
Expect: DEPLOY PASS as the last line.
3. Record the lines in the phase's record; where a Cloudflare address holds an account id, write <account> in its place.
Pass: the last line is DEPLOY PASS.
Reading, 2026-12-07 (Claude): done from main at feec9a53. Last line DEPLOY PASS; Worker version 9ea17f7b-3c90-43c3-aab2-e66b4cf33a1b. Every outside check passed: every sprinkl.es path answered 302 to the login, http and www answered 301 to sprinkl.es, and every workers.dev address answered 404. sprinkl.es now runs a build with Update.
```

## 17. check-mac-cold-start-offline

- id: `check-mac-cold-start-offline`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Sprinkles opens on the Mac with no connection
- where.label: Safari on the Mac
- source: Plan 15-10 for success criterion 1 (OFFL-01), and criterion 4 for the missing file. Do this after the deploy (run-offline-shell-deploy, done). Walked in Playwright WebKit and desktop Chrome (15-offline-walk.mjs): every route of the app opened online, then opened again with the server really stopped, reaching the same address and words from the worker's copy and the browser's own records; a missing file, /api/ and /cdn-cgi/ not answered by the worker. Not walkable there: Safari itself, the real sign-in, quitting the browser, Wi-Fi off. The policy page's four storage lines were compared with the board in WebKit and Chrome (15-policy-conform.mjs); which of them the Mac's Safari shows is read here.

detail:

```text
1. In Safari, open https://sprinkl.es/ and sign in with the code sent to your email, if asked.
Expect: Home with your recipes.
2. Reload the page once.
Expect: Home again.
3. Open a recipe version, then its print page (Print sheet), then the policy page (Privacy and network policy, at Home's foot).
Expect: each opens.
4. In a new tab, open https://sprinkl.es/nope.js
Expect: a blank or not-found page, not Sprinkles.
5. Quit Safari, turn Wi-Fi off, open Safari and go to sprinkl.es
Expect: Home with your recipes.
6. Open a recipe version, its print page and the policy page (Privacy and network policy, at Home's foot).
Expect: each opens.
7. On the policy page, read the block titled "Kept on this device?" and write its words on this row.
Expect: "Not promised. Safari may clear Sprinkles' copy after about a week without use. If it does, Sprinkles needs a connection to open again."
8. Turn Wi-Fi on.
Pass: steps 1, 5 and 6 show your recipes and each page opens with no connection, step 4 is a blank or not-found page, and step 7's words are written on this row.
```

## 18. check-ipad-tab-cold-start-offline

- id: `check-ipad-tab-cold-start-offline`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Sprinkles opens in an iPad Safari tab with no connection
- where.label: Safari on the iPad
- source: Plan 15-10 for success criterion 1 (OFFL-01), criterion 3 for the storage line, and criterion 4 for the missing file. Walked in Playwright WebKit and desktop Chrome (15-offline-walk.mjs, 15-policy-conform.mjs) as for check-mac-cold-start-offline. Not walkable there: the iPad, its real Safari, Airplane Mode and the sign-in.

detail:

```text
1. In a Safari tab, open https://sprinkl.es/ and sign in with the code sent to your email, if asked.
Expect: Home with your recipes.
2. Reload the page once.
Expect: Home again.
3. Open a recipe version, then its print page (Print sheet), then the policy page (Privacy and network policy, at Home's foot).
Expect: each opens.
4. In a new tab, open https://sprinkl.es/nope.js
Expect: a blank or not-found page, not Sprinkles.
5. Close every Sprinkles tab, then turn on Airplane Mode. Open a new tab and go to sprinkl.es
Expect: Home with your recipes.
6. Open a recipe version, its print page and the policy page (Privacy and network policy, at Home's foot).
Expect: each opens.
7. On the policy page, read the block titled "Kept on this device?" and write its words on this row.
Expect: "Not promised. Safari may clear Sprinkles' copy after about a week without use. If it does, Sprinkles needs a connection to open again."
8. Turn Airplane Mode off.
Pass: steps 1, 5 and 6 show your recipes and each page opens with no connection, step 4 is a blank or not-found page, and step 7's words are written on this row.
```

## 19. check-iphone-tab-cold-start-offline

- id: `check-iphone-tab-cold-start-offline`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Sprinkles opens in an iPhone Safari tab with no connection
- where.label: Safari on the iPhone
- source: Plan 15-10 for success criterion 1 (OFFL-01), criterion 3 for the storage line, and criterion 4 for the missing file. Walked in Playwright WebKit and desktop Chrome (15-offline-walk.mjs, 15-policy-conform.mjs) as for check-mac-cold-start-offline. Not walkable there: the iPhone, its real Safari, Airplane Mode and the sign-in. Written to Mark's List only if he lifts the phone deferral for Phase 15.

detail:

```text
1. In a Safari tab, open https://sprinkl.es/ and sign in with the code sent to your email, if asked.
Expect: Home with your recipes.
2. Reload the page once.
Expect: Home again.
3. Open a recipe version, then its print page (Print sheet), then the policy page (Privacy and network policy, at Home's foot).
Expect: each opens.
4. In a new tab, open https://sprinkl.es/nope.js
Expect: a not-found page, not Sprinkles.
5. Close every Sprinkles tab, then turn on Airplane Mode. Open a new tab and go to sprinkl.es
Expect: Home with your recipes.
6. Open a recipe version, its print page and the policy page (Privacy and network policy, at Home's foot).
Expect: each opens.
7. On the policy page, read the block titled "Kept on this device?" and write its words on this row.
Expect: "Not promised. Safari may clear Sprinkles' copy after about a week without use. If it does, Sprinkles needs a connection to open again."
8. Turn Airplane Mode off.
Pass: steps 1, 5 and 6 show your recipes and each page opens with no connection, step 4 is a not-found page, and step 7's words are written on this row.
```

## 20. check-ipad-advice-and-home-screen

- id: `check-ipad-advice-and-home-screen`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: The Home Screen advice on the iPad, and the Home Screen app it leads to
- where.label: Safari and the Home Screen on the iPad
- source: Plan 15-10 for success criterion 3 (OFFL-03) and criterion 1 in a Home Screen app. Decision 12 is advise. Do this after check-ipad-tab-cold-start-offline, so you are signed in in Safari. Walked in Playwright WebKit and desktop Chrome (15-policy-conform.mjs): Home's foot line and the advice against sketch 020's boards, the arrival at "What stays on this device", the line left out of a page that is not a Safari tab on the iPad. Not walkable there: the iPad, Export, Share, Add to Home Screen, Import into the Home Screen app, the sign-in inside it and Airplane Mode.

detail:

```text
1. In your iPad Safari tab at https://sprinkl.es/, scroll to Home's foot and tap "Add Sprinkles to Home Screen".
Expect: the policy page at "What stays on this device", with the advice after the storage line.
2. Follow the advice's steps exactly as written on the page: Export, Add to Home Screen, then Import.
3. Open Sprinkles from the Home Screen and sign in with the code sent to your email, if asked.
Expect: Sprinkles with your recipes after Import.
4. On Home, look at the foot.
Expect: no "Add Sprinkles to Home Screen".
5. Tap "Privacy and network policy" at Home's foot, then read the block titled "Kept on this device?" and write its words on this row.
6. Close the app, turn on Airplane Mode, and open Sprinkles from the Home Screen.
Expect: Home with your recipes.
7. Turn Airplane Mode off.
Pass: step 1 reached the advice, step 3 showed your recipes, step 4 had no advice link, step 6 opened with your recipes, and step 5's words are written on this row.
```

## 21. check-iphone-advice-and-home-screen

- id: `check-iphone-advice-and-home-screen`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: The Home Screen advice on the iPhone, and the Home Screen app it leads to
- where.label: Safari and the Home Screen on the iPhone
- source: Plan 15-10 for success criterion 3 (OFFL-03) and criterion 1 in a Home Screen app. Decision 12 is advise; the iPhone's advice has the one step and no Export or Import (D-16). Do this after check-iphone-tab-cold-start-offline. Walked in Playwright WebKit and desktop Chrome (15-policy-conform.mjs) as for check-ipad-advice-and-home-screen. Not walkable there: the iPhone, Share, Add to Home Screen, the sign-in inside the app and Airplane Mode. Written to Mark's List only if he lifts the phone deferral for Phase 15.

detail:

```text
1. In your iPhone Safari tab at https://sprinkl.es/, scroll to Home's foot and tap "Add Sprinkles to Home Screen".
Expect: the policy page at "What stays on this device", with the advice after the storage line.
2. Follow the advice's one step exactly as written on the page.
3. Open Sprinkles from the Home Screen and sign in with the code sent to your email, if asked.
Expect: Sprinkles with the recipes Sprinkles comes with.
4. On Home, look at the foot.
Expect: no "Add Sprinkles to Home Screen".
5. Close the app, turn on Airplane Mode, and open Sprinkles from the Home Screen.
Expect: Home with the recipes Sprinkles comes with.
6. Turn Airplane Mode off.
Pass: step 1 reached the advice, step 3 showed the recipes Sprinkles comes with, step 4 had no advice link and step 5 opened with them.
```

## 22. check-ipad-tab-order

- id: `check-ipad-tab-order`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Tab order on the iPad
- where.label: Safari on the iPad
- source: Plan 15-10 for success criteria 2 and 3 (the bar and Home's foot reached by the keyboard). Full Keyboard Access stays off; tap the page, then use Tab on the Magic Keyboard. Walked in Playwright WebKit and desktop Chrome (15-offer-conform.mjs: the Tab order Places, Sprinkles, Update, Search, Import, Export with a build waiting; 15-policy-conform.mjs: the foot's links and the arrival at "What stays on this device"). Not walkable there: the iPad's hardware Tab. Update is not reached here because no build waits on sprinkl.es right after a deploy; check-spike-update-with-pen reaches it on the spike host.

detail:

```text
Set-up: Full Keyboard Access stays off. Use Tab on the Magic Keyboard.
1. On Home, tap the empty middle of the bar, between Sprinkles and Search, then press Tab until the ring is on Export.
Expect: the ring on Places, Sprinkles, Search, Import and Export in turn, with Update between Sprinkles and Search only when it shows.
2. Keep pressing Tab, past every recipe on Home, to Home's foot.
Expect: the ring on "Privacy and network policy", then on "Add Sprinkles to Home Screen" when it shows.
3. Press Return on "Add Sprinkles to Home Screen".
Expect: the policy page, with the ring on "What stays on this device".
Pass: the order in step 1 and step 2 and the arrival in step 3.
```

## 23. check-update-across-deploys

- id: `check-update-across-deploys`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Update with a pen holding ink
- where.label: Safari on the iPad
- source: Plan 15-10 for success criterion 2 (OFFL-02). Success criterion 2's device proof is check-spike-update-with-pen on the spike host; this row confirms it on sprinkl.es and may wait past the phase. Walked in Playwright WebKit (15-offline-walk.mjs --pens: six pens, each kept across a real reload into a newer build) and, for the offer, its press and a second tab, in WebKit and Chrome (--update). Not walkable there: the iPad, the real login, a real deploy.

detail:

```text
Set-up: the first time sprinkl.es runs a build with Update and main holds a newer one that is not yet deployed (the next deployed change after the 2026-12-07 deploy). Claude says when.
1. On the iPad, in a Safari tab, open a recipe version, tap Record another (Record batch on a version with no batch yet), tap At the machine and type a line.
2. Open a second tab on https://sprinkl.es/ and leave it on Home.
3. Ask Claude to deploy (Claude runs npm --prefix app run deploy). Wait for Claude's DEPLOY PASS.
4. In the first tab, switch to another app and back to Safari.
Expect: Update in the bar, left of Search.
5. Type one more word and tap Update at once.
Expect: "Updating", then the page reloads.
6. Look at once: the words leave after five seconds.
Expect: the batch pen is back with your line and the added word, "Draft kept. Cancel discards it." at the foot of the window, and no Update.
7. Go to the second tab.
Expect: it did not reload and still shows Update.
Pass: the line and the word came back after Update, and the second tab waited for its own press.
```

## 24. check-sign-in-with-the-worker

- id: `check-sign-in-with-the-worker`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Sign-in still completes with Sprinkles installed
- where.label: Safari on the Mac
- source: Plan 15-10 for success criterion 4 (the sign-in still completes). After check-mac-cold-start-offline, in the same Mac Safari, where Sprinkles' worker is already installed; not a private window, which has no worker. The worker never answers /cdn-cgi/ or a file address (plan 15-01's isAppRoute), so the sign-in's return through /cdn-cgi/access/authorized reaches Cloudflare with the worker in place. Walked in Playwright WebKit and desktop Chrome (15-offline-walk.mjs, against wrangler dev with no login): a file address, /api/ and /cdn-cgi/ not answered by the worker. Not walkable there: Cloudflare's login, the logout address and the return. Rests on Cloudflare's documented logout address ending the application's session; if it does not sign you out, write that on step 1.

detail:

```text
Set-up: after check-mac-cold-start-offline, in the same Mac Safari, not a private window.
1. Open https://sprinkl.es/cdn-cgi/access/logout
Expect: a Cloudflare page saying you are signed out, not Sprinkles.
2. Open https://sprinkl.es/
Expect: Home with your recipes, from this device's copy, with no sign-in.
3. Open https://sprinkl.es/nope.js
Expect: the sign-in page.
If no sign-in page shows, write that and what showed, and skip to step 6.
4. Sign in with the code sent to your email.
Expect: a blank page whose address ends /nope.js, not the sign-in page again.
5. Write the address the sign-in returned you to.
6. Open https://sprinkl.es/privacy
Expect: the policy page.
Pass: steps 1, 2 and 6 show what they expect, and steps 3 to 5 are written as seen.
```

## 25. run-spike-deploy-2

- id: `run-spike-deploy-2`
- kind: `todo`
- owner: `claude`
- needs: `none`
- phase: `15`
- title: Second spike deploy, run by Claude
- where.label: The main checkout, run by the orchestrator
- source: Plan 15-10 Task 3, with Mark's decision of 2026-12-06 that Claude runs the deploys. NOT written to Mark's List. The same steps as run-spike-deploy; it is a new build because main has moved since the first spike deploy. Every production gate applies.

detail:

```text
Set-up: when check-spike-new-build step 2 says, in the main checkout, with main pushed and nothing uncommitted outside .planning/.
1. Run: npm --prefix app install
Expect: it finishes with no error, from the committed lockfile.
2. Run: node app/scripts/deploy-spike.mjs
Expect: GATE PASS lines, the build, then DEPLOY PASS as the last line.
3. Record every line of step 2 in 15-SPIKE.md Deploy; where a Cloudflare address holds an account id, write <account> in its place.
Pass: the last line is DEPLOY PASS.
```

## 26. check-spike-new-build

- id: `check-spike-new-build`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: New build waiting before the session runs out, on the iPad
- where.label: Safari on the iPad
- source: Plan 15-10 Task 3, case (a) for the spike's concurrency item and D-08. The first spike build has no check of its own when Safari comes back, so the wait is proved through the probe's navigation while the session is fresh. Not walkable in WebKit: the real login, the session running out, the iPad. Mark's readings go in 15-SPIKE.md. Needed before the spike host comes down; a failing run blocks the word safe until it is fixed or you waive it in your own words.

detail:

```text
Set-up: the spike host is up and its session lasts 15 minutes.
1. In a Safari tab open https://try.sprinkl.es/, sign in if asked, then reload the page once.
Expect: Home; its policy page has no "Kept on this device?" (the first spike build).
2. Leave that tab open and ask Claude to run the second spike deploy (run-spike-deploy-2).
Expect: Claude says DEPLOY PASS.
3. On the iPad open https://try.sprinkl.es/assets/probe in a new tab, sign in if asked, tap Check for update, then Read again.
Expect: the update resolved, and a waiting worker in the results.
4. Tap Copy results, paste them on this row, and close the probe tab.
5. Write the time now, then leave the iPad for 20 minutes.
6. Go back to the first tab, switch to another app and back to Safari. On Home, scroll to the foot and tap Privacy and network policy.
Expect: it opens with no "Kept on this device?", and the tab did not reload by itself.
7. Close every try.sprinkl.es tab.
8. Open a new tab and go to try.sprinkl.es
Expect: Sprinkles, or a sign-in page; write which.
9. Sign in if asked, then on Home tap Privacy and network policy at the foot.
Expect: "Kept on this device?" with a sentence: the second build.
Pass: the probe showed the second build waiting before the session ran out, the old build kept working over the run-out session, and the second build ran only after every tab was closed.
```

## 27. run-spike-deploy-3

- id: `run-spike-deploy-3`
- kind: `todo`
- owner: `claude`
- needs: `none`
- phase: `15`
- title: Third spike deploy as a new build, run by Claude
- where.label: The main checkout, run by the orchestrator
- source: Plan 15-10 Task 3, with Mark's decision of 2026-12-06 that Claude runs the deploys. NOT written to Mark's List. Two deploys of one commit are one build, so --next-build marks this one as new (plan 15-12).

detail:

```text
Set-up: when check-spike-update-after-run-out step 5 says, in the main checkout, with main pushed and nothing uncommitted outside .planning/.
1. Run: npm --prefix app install
Expect: it finishes with no error, from the committed lockfile.
2. Run: node app/scripts/deploy-spike.mjs --next-build
Expect: GATE PASS lines, a line starting BUILD next-build, BUILD PASS, then DEPLOY PASS as the last line.
3. Record every line of step 2 in 15-SPIKE.md Deploy; where a Cloudflare address holds an account id, write <account> in its place.
Pass: the last line is DEPLOY PASS and a BUILD next-build line is shown.
```

## 28. check-spike-update-after-run-out

- id: `check-spike-update-after-run-out`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: New build deployed after the session ran out, on the iPad
- where.label: Safari on the iPad
- source: Plan 15-10 Task 3, case (b) for the spike's concurrency item and D-08. Update's check fails quietly while the session is out (research Pitfall 7, seen on the iPad at check-spike-run-out). Not walkable in WebKit: the real login, the session running out, the iPad. Mark's readings go in 15-SPIKE.md. Needed before the spike host comes down; a failing run blocks the word safe until it is fixed or you waive it in your own words.

detail:

```text
Set-up: after check-spike-new-build, on the iPad in Safari. The second spike build checks for a new build each time Safari comes back.
1. Close every try.sprinkl.es tab, open https://try.sprinkl.es/ in a new tab, sign in if asked, then reload the page once.
Expect: Home with the recipes Sprinkles comes with.
2. Open a second tab on https://try.sprinkl.es/ and leave it on Home.
3. In the first tab, open a recipe version, tap Record another and type a line.
4. Write the time now, then leave the iPad for 20 minutes, touching nothing on it.
5. Ask Claude to run the third spike deploy (run-spike-deploy-3).
Expect: Claude says DEPLOY PASS.
6. On the iPad, switch to another app and back to Safari.
Expect: no Update in the bar, no reload, and your line still in the pen.
7. Open https://try.sprinkl.es/assets/probe in a new tab.
Expect: the sign-in page. Sign in.
8. On the probe tap Read again, then Copy results, and paste them on this row.
Expect: a waiting worker in the results.
9. Close the probe tab, go back to the first tab, then switch to another app and back to Safari.
Expect: Update in the bar, left of Search.
Pass: with the session run out the tab showed no Update and kept working, and after signing in the third build waited and Update appeared.
```

## 29. check-spike-update-with-pen

- id: `check-spike-update-with-pen`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Pen kept across Update on the spike host, on the iPad
- where.label: Safari on the iPad
- source: Plan 15-10 Task 3, success criterion 2 on the device (15-CONTEXT Specifics). Steps 1 and 2 were walked in WebKit by plan 15-12's pens mode (the record entry) and step 3 by plan 15-07's other-tab pass, in WebKit and Chrome; step 4 is the bar button's hardware Tab-walk, which check-ipad-tab-order cannot do because no build waits on sprinkl.es right after a deploy. Not walkable there: the iPad and its keyboard. Needed before the spike host comes down; a failing run blocks the word safe until it is fixed or you waive it in your own words.

detail:

```text
Set-up: straight after check-spike-update-after-run-out, with its two tabs open and Update showing.
1. In the first tab, type one more word in the pen and tap Update at once.
Expect: "Updating", then the page reloads.
2. Read the pen.
Expect: the batch pen is back with your line and the word, "Draft kept. Cancel discards it." shows, and there is no Update.
3. Go to the second tab.
Expect: it did not reload by itself and still shows Update.
4. On Home, tap the page and press Tab on the Magic Keyboard until Export.
Expect: the ring on Places, Sprinkles, Update, Search, Import and Export in turn.
5. Press Shift-Tab until the ring is on Update, then press Return.
Expect: "Updating", then the page reloads and Update is gone.
Pass: the line and the last word came back after Update, the second tab waited for its own press, and Tab reached Update.
```

## 30. todo-spike-teardown

- id: `todo-spike-teardown`
- kind: `todo`
- owner: `mark`
- needs: `hands`
- phase: `15`
- title: Run: remove the spike host
- where.label: Cloudflare dashboard, Terminal, and the iPad
- source: DONE: Mark marked it done on 2026-12-07T02:12:48.340Z with the note "pass". Plan 15-11 Task 2, D-02 (the host is removed once the spikes are done). The spike rows check-spike-new-build, check-spike-update-after-run-out and check-spike-update-with-pen passed in your reading (15-SPIKE.md Runs). Steps 4 and 5 are the second-token version of your answer on decide-spike-token (second-token): your deploy token does not change. The iPhone never ran the spike's rows (phone work deferred), so step 6 names the iPad only. Claude has already removed the spike's code and checks the result from outside after you reply: the zone's nameservers for try.sprinkl.es, your readings of steps 1 to 5 and 7, and this Mac's own lookup. 15-SPIKE.md Teardown names the commit the spike can be restored from.

detail:

```text
1. In Cloudflare, open Workers & Pages, then sprinkles-spike, then Settings, then Domains & Routes, and remove try.sprinkl.es.
2. In sprinkles-spike's Settings, delete the Worker.
3. In Zero Trust, open Access, then Applications, and delete Sprinkles spike.
Expect: Sprinkles is still listed, with sprinkl.es only.
4. In Manage Account, Account API Tokens, delete sprinkles-spike-deploy.
Expect: sprinkles-deploy-sprinkl-es is still listed, with Individual Workers Editor on sprinkles and Workers Routes Write on sprinkl.es, nothing else.
5. In Terminal, run: security delete-generic-password -s sprinkles-spike-cloudflare-api-token -a "$USER"
Expect: a line saying the password was deleted.
6. On the iPad, delete the Home Screen apps for Sprinkles spike and the probe (touch and hold the icon, then Delete). Delete only those icons. Do not remove sprinkl.es in Safari's Website Data: Safari files try.sprinkl.es under sprinkl.es, so removing it would erase your Sprinkles records on that device.
7. In the sprinkl.es DNS records, search for "try".
Expect: no record. If one is left, write its name and type here and leave it.
8. Reply on this row.
Pass: no spike piece is left, and sprinkl.es and its login are unchanged.
Reading, 2026-12-07T02:12:48.340Z (Mark): done, status done, note "pass". No separate reading per step; recorded against the pass rule.
```
