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
