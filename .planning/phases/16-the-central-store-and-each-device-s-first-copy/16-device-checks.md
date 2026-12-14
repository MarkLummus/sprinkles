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
- source: Plan 16-14, Task 1, review K63, K64, K65 and round 2 A39. The file name is from app/src/ui/Shell.jsx:506. Where Export stands is from app/src/ui/Shell.jsx:306 and :307 with app/src/ui/useBelowDesktop.js:39 and :60: the bar reads the window's width, not its orientation. Read from code, not run on an iPhone.

detail:

```text
Set-up: each place Sprinkles opens keeps its own copy. Safari on the iPad and the Home Screen app on the iPad are two copies, and Safari on the Mac and the iPhone are two more.
1. Open Sprinkles in one place that holds recipes.
2. Save or cancel any change in progress, because drafts are not in the file.
3. On an iPhone, turn it sideways.
Expect: Export is offered only when the window is 724 wide or more, which a smaller iPhone does not reach even sideways.
4. Press Export.
Expect: it stands in the bar when the window is 1100 wide or more, and inside the Tools button in the bar from 724 to 1099 wide.
5. Keep the file.
Expect: a file named sprinkles-store.json (Safari may add a number when one is there already).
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
