# Phase 15 rows for Mark's List

Written by plan 15-04 on 2026-12-06 (UTC). The orchestrator writes each row to Mark's List word for word: each `detail` is the text inside its fence, and a decide row's `options` are the lines under `- options:` (id, then label; the one ending `(recommended)` carries `recommended`). Every row has status `open`, `addedBy: "claude"`, `owner: "mark"`, `phase: "15"`, and `createdAt` and `updatedAt` read from the clock at the write. Before writing a row, the orchestrator reads its id on Mark's List with `get` and stops if a row with that id exists: an id is never reused or renamed. No row names an email address, an account id or a token; the rows say "your email". Plans 15-05, 15-10 and 15-11 add their rows below.

Row ids carry no phase (the phase goes in the `phase` field). The two rows already on the list from discussion, `decide-p15-below-724-offer-and-advice` and `look-p15-round3-offline-shell`, keep their ids and are not in this file.

Order: rows 1 to 3 were answered first (second-token, safari, accept). Row 4 and row 5 are Mark's hands in the dashboard and the Keychain prompt; write rows 4 and 5 only. Row 6 is run by Claude, not written to Mark's List, and only after rows 4 and 5 are done with main pushed to origin.

Check with `node .planning/phases/15-sprinkles-opens-with-no-connection/15-row-check.mjs` before handing any row to the orchestrator.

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
