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
