# Phase 16 rows for Mark's List

Written by plan 16-01 on 2026-12-13 (UTC). The orchestrator writes each row to Mark's List word for word: each `detail` is the text inside its fence. Every row has status `open`, `addedBy: "claude"`, `owner: "mark"`, `phase: "16"`, and `createdAt` and `updatedAt` read from the clock at the write. Before writing a row, the orchestrator reads its id on Mark's List with `get` and stops if a row with that id exists: an id is never reused or renamed. No row names an email address, an account id or a token; the rows say "your sign-in address".

Row ids carry no phase (the phase goes in the `phase` field). The row `look-p16-copy-additions` already exists on Mark's List from discussion; it keeps its id and is not in this file (plan 16-15 deploys only after it is answered).

Check with `node .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-row-check.mjs` before handing any row to the orchestrator. Later plans of this phase add their rows below.

## 1. look-d16-settled

- id: `look-d16-settled`
- kind: `look`
- owner: `mark`
- needs: `answer`
- phase: `16`
- title: D16 settled: the storage decision's words
- where.label: product-requirements/03-decision-register.md, D16
- source: Plan 16-01, Task 1; 16-CONTEXT.md D-05 and D-06.

detail:

```text
Each device keeps a full copy of the maker's recipes, versions and batches, and works with no connection. One central copy is held for each signed-in maker in Mark's Cloudflare account: a Worker in front of a D1 database, behind the Cloudflare login. A device's first sign-in replaces its copy with the central one, and never merges. After that, changes travel between the device and the central copy on events, never on a timer. Kept drafts and the reference tables stay on each device. Sync never deletes a record. The record shape has its own data version, and a device that is behind updates before it writes. Not chosen: local-only storage, cloud-only storage, Google Drive sync.

When you approve, the register marks D16 settled, and four lines in product-requirements that still say storage is open will point at D16.

Approve, or write the change you want.
```

Plan 16-14 (Task 1) adds rows 2 to 5. Row 5 is written because the token probe failed on 2026-12-14 (16-RECORD.md, Provisioning). The orchestrator writes them to Mark's List at Task 2's checkpoint.

## 2. todo-access-aud

- id: `todo-access-aud`
- kind: `todo`
- owner: `mark`
- needs: `hands`
- phase: `16`
- title: Run: read the login's application tag
- where.label: Cloudflare Zero Trust dashboard
- source: Plan 16-14, Task 1, research Q3. The tag is not a secret, but the answer is the tag alone: nothing else from the dashboard.

detail:

```text
1. Open Cloudflare Zero Trust, then Access, then Applications.
2. Open the Sprinkles application.
3. On Overview, copy the Application Audience (AUD) Tag.
Expect: 64 letters and numbers.
4. Write the tag as a note on this row, and nothing else from the dashboard.
Pass: the note holds the 64-character tag.
```

## 3. check-export-before-copy

- id: `check-export-before-copy`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `16`
- title: Every copy of your recipes exported before the central copy replaces it
- where.label: Every place Sprinkles opens: Safari and the Home Screen app on the iPad, Safari on the Mac, the iPhone
- source: Plan 16-14, Task 1, review K63, K64, K65 and round 2 A39. Read from the build live before this phase (commit 20e6f959): the file name is app/src/ui/Shell.jsx:430, and 724 is shell.css:1157 (the window's width, not its orientation). Read from code, not run on an iPhone.

detail:

```text
Set-up: each place Sprinkles opens keeps its own copy. Safari on the iPad and the Home Screen app on the iPad are two copies, and Safari on the Mac and the iPhone are two more. You export from Sprinkles as it is on sprinkl.es today, where Export is in the bar; the Tools button is not live yet.
1. Open Sprinkles in one place that holds recipes.
2. Save or cancel any change in progress, because drafts are not in the file.
3. On an iPhone, turn it sideways.
Expect: Export shows in the bar only when the window is 724 wide or more, which a smaller iPhone does not reach even sideways.
4. Press Export in the bar.
Expect: a file named sprinkles-store.json (Safari may add a number when one is there already).
5. Keep the file.
6. Repeat steps 1 to 5 in every other place that holds recipes.
Pass: reply Done and name the places you exported, and any place where Export did not show. Until the deploy, save nothing new in Sprinkles, or export that place again after you do.
```

## 4. decide-d1-location

- id: `decide-d1-location`
- kind: `decide`
- owner: `mark`
- needs: `answer`
- phase: `16`
- title: Where the central copy is kept
- where.label: Cloudflare D1, set when the database is made
- source: Plan 16-14, Task 1, review K68. Cloudflare's D1 data-location page, https://developers.cloudflare.com/d1/configuration/data-location/ (read 2026-12-13 for the plan, read again by the executor 2026-12-14 UTC; the page is dated 2026-12-08).
- options:
  - `no-hint`: No choice: Cloudflare places it near where it is made, which is this Mac. (recommended)
  - `hint`: A region hint, written in your answer (wnam, enam, weur, eeur, apac or oc): a request Cloudflare may not meet.
  - `eu-jurisdiction`: Kept in the EU, set for good when it is made.

detail:

```text
With no hint, D1 places the database near where it is created from, here this Mac.
A location hint (wnam, enam, weur, eeur, apac or oc) is a request: Cloudflare runs the database in the nearest place to your preference by latency, which may not be the place you named.
An EU jurisdiction can only be set when the database is made and is never added or changed afterwards; Cloudflare's page does not say whether a hint can be changed or the database moved later, so treat this choice as final.
```

## 5. todo-token-d1

- id: `todo-token-d1`
- kind: `todo`
- owner: `mark`
- needs: `hands`
- phase: `16`
- title: Run: let the deploy token use D1
- where.label: Cloudflare dashboard, API tokens
- source: Plan 16-14, Task 1, assumption A2. On 2026-12-14 (UTC) the list of the account's D1 databases was refused with an authentication error, so the deploy token lacks D1 access. No new token and no Keychain change (D-11).

detail:

```text
1. In the Cloudflare dashboard, open API tokens.
2. Edit the Sprinkles deploy token.
3. Add the permission Account, D1, Edit.
4. Save the token.
Expect: the same token, with no new value shown; the Keychain item is unchanged.
5. Reply on this row with done.
Pass: the token's permissions list Account, D1, Edit, and no token value was copied anywhere.
```

## End-of-phase rows (plan 16-15, Task 1)

Plan 16-15 adds rows 6 to 13. The orchestrator writes them to Mark's List after the deploy, in this order and only once `look-p16-copy-additions` is answered (it is: no change, so the boards' words stand as drawn). Every row quotes only the approved boards' words (R4_Copy and R4_Behind). Row 6 is written alone and answered before any device row; rows 7 to 11 and 13 follow on its pass; row 12 is written only after Mark answers row 11, once the dev entry has been restarted ahead (`--serve-lan --ahead`). The two LAN rows carry the token `<LAN URL>`: the orchestrator replaces it with the address on the line `--serve-lan` prints after `LAN ` (it ends in a slash, at the fixed port 8391). Each row was walked in Playwright WebKit as far as WebKit reaches it; 16-RECORD.md, "Rows walked in WebKit", names the steps walked and the steps it cannot reach.

## 6. check-api-inside

- id: `check-api-inside`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `16`
- title: The data service answers inside your sign-in and refuses a request with none
- where.label: Chrome on the Mac, sprinkl.es/privacy, the console
- source: Plan 16-15, Task 1; success criterion 4 (the inside half); review round 2 A40, F10, F11, A41; assumption A3. It comes before every row that opens Sprinkles.

detail:

```text
Set-up: from the deploy until this row is answered, open no Sprinkles on the iPad, the iPhone or in Safari. A Sprinkles that was closed takes the new build the next time it opens and starts its copy, and this check has to come first. The page below is the privacy page, where no copy starts.
1. Open https://sprinkl.es/privacy in Chrome on the Mac.
2. Sign in if asked.
Expect: the page titled Privacy and network policy.
3. Press Option-Command-J.
Expect: Chrome's console opens.
4. If Chrome asks, type allow pasting and press Return.
5. Paste the script below and press Return.
Expect: one line starting INSIDE PASS. Chrome may also print red lines about requests it refused; they are not the answer.
/* Plan 16-15, row check-api-inside: paste into the console of a signed-in Chrome tab on sprinkl.es/privacy; four same-origin requests, one printed line, INSIDE PASS 4 checks or INSIDE FAIL. */ (async () => {const v = { 'X-Sprinkles-Data-Version': '1' };const ask = async (path, headers, credentials) => {try {const r = await fetch(path, { method: 'GET', headers: headers, credentials: credentials, redirect: 'manual', cache: 'no-store' });let body = null;if (r.type !== 'opaqueredirect') { try { body = await r.json(); } catch (e) { body = null; } }return { status: r.status, type: r.type, ok: r.ok, body: body };} catch (e) { return { status: 'threw', type: 'error', ok: false, body: null }; }};const word = (r) => { const b = r.body; if (!b || typeof b !== 'object') return '-'; const w = b.reason || b.error; return typeof w === 'string' && /^[a-z]{1,12}$/.test(w) ? w : '-'; };const kinds = ['recipes', 'versions', 'batches'];const r1 = await ask('/api/state', v, 'omit');const r2 = await ask('/api/state', {}, 'same-origin');const r3 = await ask('/api/state', v, 'same-origin');const r4 = await ask('/api/copy?after=0&limit=200', v, 'same-origin');const done = [[r1, r1.type === 'opaqueredirect' || (r1.status !== 'threw' && !r1.ok)],[r2, r2.status === 400 && !!r2.body && r2.body.error === 'dataversion'],[r3, r3.status === 200 && !!r3.body && r3.body.dataVersion === 1 && r3.body.total === 39],[r4, r4.status === 200 && !!r4.body && Array.isArray(r4.body.records) && r4.body.records.length === 39 && r4.body.records.every((x) => kinds.indexOf(x.tbl) >= 0)]];const failed = [];const passed = [];done.forEach((d, i) => { if (d[1]) passed.push(String(i + 1)); else failed.push((i + 1) + ' ' + d[0].status + ' ' + word(d[0])); });console.log(failed.length === 0 ? 'INSIDE PASS 4 checks' : 'INSIDE FAIL ' + failed.join(' | ') + ' | passed ' + (passed.length ? passed.join(' ') : 'none'));})()
Pass: the line starts INSIDE PASS 4 checks, and your reply is that whole line. A line starting INSIDE FAIL is a fail: put that whole line in your reply.
```

## 7. check-first-copy-mac

- id: `check-first-copy-mac`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `16`
- title: Safari on the Mac takes the new build and gets its copy
- where.label: Safari on the Mac, sprinkl.es
- source: Plan 16-15, Task 1; review K69, round 2 A43, F10. After check-api-inside.

detail:

```text
Set-up: Safari on the Mac keeps its own copy. Getting your copy replaces what it held with the central copy, which holds the seeded recipes only.
1. Open https://sprinkl.es in Safari on the Mac, and sign in if asked.
Expect: the recipes as before with Update in the bar, or Getting your copy straight away. Both are right.
2. If Update shows, press it.
Expect: Getting your copy.
3. If a sign-in page shows, sign in.
Expect: Ready, then the line "Your copy is on this device. Sprinkles now works without a connection."
4. Press Start.
5. Open Places, then Notebook.
Expect: the seeded recipes, 8 recipes, among them Mexican Chocolate and Pineapple.
Pass: reply Done and say which opening you saw.
```

## 8. check-first-copy-ipad-landscape

- id: `check-first-copy-ipad-landscape`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `16`
- title: The iPad's Safari tab takes the new build and gets its copy
- where.label: Safari on the iPad, held in landscape (1366 wide), sprinkl.es
- source: Plan 16-15, Task 1; review K69, round 2 A43, Fable round 2 LOW. After check-first-copy-mac. check-first-copy-ipad-home-screen is the row after it.

detail:

```text
Set-up: use a Safari tab, not the Home Screen app: that is the next row, and it is its own copy. Getting your copy replaces what the tab held with the central copy, which holds the seeded recipes only.
1. Open https://sprinkl.es in the Safari tab, and sign in if asked.
Expect: the recipes as before with Update in the bar, or Getting your copy straight away. Both are right.
2. If Update shows, press it.
Expect: Getting your copy.
3. If a sign-in page shows, sign in.
Expect: Ready, then the line "Your copy is on this device. Sprinkles now works without a connection."
4. Press Start.
5. Open Places, then Notebook.
Expect: the seeded recipes, 8 recipes.
6. Type sprinkl.es/this-device in the address bar.
Expect: a page titled This device with nothing else below its title, because this device is not behind.
Pass: reply Done and say which opening you saw.
```

## 9. check-first-copy-ipad-home-screen

- id: `check-first-copy-ipad-home-screen`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `16`
- title: The Home Screen app gets its copy and opens with no connection
- where.label: The Sprinkles Home Screen app on the iPad, held in landscape (1366 wide)
- source: Plan 16-15, Task 1; review K69, round 2 A43, Fable round 2 LOW. After check-first-copy-ipad-landscape; check-first-copy-ipad-portrait is the row after it. This device is not a step here: its page is reached only from the status item, which shows only while a device is behind, and the app has no address bar (check-first-copy-ipad-landscape opens it by address).

detail:

```text
Set-up: the Home Screen app is its own copy, apart from the Safari tab. Getting your copy replaces what it held with the central copy, which holds the seeded recipes only.
1. Open Sprinkles from its Home Screen icon, and sign in if asked.
Expect: the recipes as before with Update in the bar, or Getting your copy straight away. Both are right.
2. If Update shows, press it.
Expect: Getting your copy.
3. If a sign-in page shows, sign in.
Expect: Ready, then the line "Your copy is on this device. Sprinkles now works without a connection."
4. Press Start.
Expect: Home, with "Pick up where you left off".
5. Turn off Wi-Fi on the iPad, close Sprinkles in the app switcher, and open it again from its icon.
Expect: Home opens.
6. Open Places, then Notebook.
Expect: 8 recipes.
7. Open Pineapple.
Expect: the Pineapple recipe page.
Pass: reply Done and say which opening you saw. Turn Wi-Fi back on.
```

## 10. check-first-copy-ipad-portrait

- id: `check-first-copy-ipad-portrait`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `16`
- title: In portrait the Tools button holds Search, Import and Export, and Tab walks it
- where.label: Safari or the Home Screen app on the iPad with the Magic Keyboard, held in portrait (1024 wide)
- source: Plan 16-15, Task 1; plan 16-12; sketch 021 R4_Narrow and sketch 018 round-4-bar-list. After check-first-copy-ipad-home-screen. The iPad's hardware Tab through the Bar list is unproven (plan 16-04). Full Keyboard Access stays off: tap, then Tab.

detail:

```text
Set-up: the Magic Keyboard is on the iPad, Full Keyboard Access is off, and Sprinkles is past Ready in a Safari tab or the Home Screen app.
1. Hold the iPad in portrait and open Notebook.
Expect: Tools in the bar, and no Search, Import or Export beside it.
2. Tap the page, then press Tab until Tools has the focus ring.
Expect: Places and Sprinkles come before Tools; the page's own links may come first.
3. Press Space.
Expect: a list opens under Tools with Search, Import and Export, and Tools keeps the ring.
4. Press Tab three times.
Expect: the ring goes to Search, then Import, then Export.
5. Press Tab once more.
Expect: the ring leaves the list, and the list closes.
6. Press Shift-Tab until Tools has the ring, press Space, press Tab once, then press Escape.
Expect: the list closes and Tools has the ring.
7. Press Space, then tap the page outside the list.
Expect: the list closes.
8. Tap Tools, then tap Import.
Expect: the iPad's file picker opens. Cancel it.
9. Tap Places, then tap Tools.
Expect: the Places list closes and the Tools list opens.
Pass: reply Done and name any step where the ring went somewhere else, the list stayed open or the picker did not open.
```

## 11. check-first-copy-lan

- id: `check-first-copy-lan`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `16`
- title: The iPad joins over your network and gets its copy
- where.label: Safari on the iPad, held in landscape (1366 wide), at the address Claude gives
- source: Plan 16-15, Task 1; D-10 (no offline sentence over plain http). Claude serves this from the Mac and keeps it up while this row waits. check-update-needed-lan is the row after it.

detail:

```text
Set-up: Claude serves a test copy of Sprinkles from the Mac at <LAN URL> over plain http, so Sprinkles cannot keep itself for use without a connection there. The iPad must be on the same Wi-Fi as the Mac. This address is its own copy, apart from sprinkl.es. The server stays up until you answer.
1. On the iPad, in Safari held in landscape, open <LAN URL>.
Expect: Getting your copy, then Ready with the line "Your copy is on this device." and Start, and no sentence about working without a connection.
2. Press Start.
3. Open Places, then Notebook.
Expect: the seeded recipes, 8 recipes.
Pass: reply Done.
```

## 12. check-update-needed-lan

- id: `check-update-needed-lan`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `16`
- title: A device behind the central copy says Update needed and still reads and exports
- where.label: Safari on the iPad, held in landscape (1366 wide), at the address Claude gives
- source: Plan 16-15, Task 1; R4_Behind; decision `decide-p16-save-while-update-needed`. Claude writes this row after check-first-copy-lan is answered, with a note that the test copy on the Mac is ahead. check-first-copy-lan is the row before it.

detail:

```text
Set-up: use this only after Claude's note on this row says the test copy on the Mac is ahead. It is the same iPad, the same Safari tab and the same address as check-first-copy-lan: <LAN URL>.
1. Reload the same address on the iPad.
Expect: the bar says Update needed.
2. Tap Update needed in the bar.
Expect: the page This device, with a detail line ending "You can still read and export." and no Update button.
3. Press Export in the bar.
Expect: a file named sprinkles-store.json.
4. Open Places, then Notebook, open Pineapple, press Rename, change the name, and press Save.
Expect: the bar reads "Update needed · 1 waiting".
Pass: reply Done.
```

## 13. check-worker-cpu

- id: `check-worker-cpu`
- kind: `check`
- owner: `mark`
- needs: `hands`
- phase: `16`
- title: How much work the data service and its database did
- where.label: Cloudflare dashboard, Workers and Pages, and D1
- source: Plan 16-15, Task 1; assumptions A5 (CPU time under 10 ms) and A1 (a request that writes nothing counts no rows written); review K71, round 2 A42. After check-first-copy-ipad-landscape, so the second copy has joined.

detail:

```text
Set-up: do this after check-first-copy-ipad-landscape is answered. You need the Cloudflare dashboard for your account.
1. Open Workers and Pages, then sprinkles, then Metrics.
2. Set the time range to cover the hours since the deploy.
3. Read the highest CPU time the metrics show, never a middle figure.
Expect: below 10 ms.
4. Open D1, then the sprinkles database, then its Metrics.
5. Read Rows written over the same hours.
Expect: writes only around your first sign-in in check-api-inside, and none at the device joins after it.
Pass: reply with both figures. If the Rows written figure cannot be read, say so.
```
