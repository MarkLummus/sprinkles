# Architecture review: sync, drafts and windows in Sprinkles

You are an independent architecture reviewer. Your working directory is a checkout of the repository at the commit that is live. Read the code yourself and form your own view. Other reviewers are answering the same question separately; you will not see their answers.

## The product and its fixed facts

Sprinkles is a recipe app for home ice cream makers. React 19 with JSX, Vite, react-router, plain JavaScript (no TypeScript), IndexedDB through `idb`, a service worker, and one Cloudflare Worker with a D1 database behind Cloudflare Access.

How it is used:
- One maker today. Other people may be invited later, each with their own data.
- He uses a Mac and an iPad, and an iPhone at times. He opens the app in three browsers on the Mac and more than one on the iPad. Each browser has its own storage, so each one is a separate device to the sync.
- He is often in a kitchen with no connection. Saving must work offline.
- A recipe has versions; a version has batches; a batch has two parts, the churn and the tasting. A version that has a batch or a child version must not change. Unsaved typing is kept as a draft on the device where it was typed.

Requirements that stand:
1. A save works with no connection and is sent later. A failed or repeated send loses nothing and duplicates nothing.
2. A change saved on one device shows on another the next time that device syncs.
3. The sync state is always shown in words.
4. An arriving change never destroys an open form or a kept draft.
5. The central store decides the order, never a device's clock. Different parts of one batch both land. For the same part, the last save to reach the store wins, the other copy is kept, and the maker is told.
6. One bad record does not stop the sync.
7. Export works from the device's own copy at any time, and import never deletes.

Next to be built: sign-out. It must warn about changes that have not been sent, keep or remove the device's copy as the maker chooses, and never show or merge a kept copy into another person's sign-in.

The problem that prompted this review: sync works, but over a week it has produced dozens of edge-case bugs. Many were about two windows of one browser, a kept draft, or a page holding records that had changed. Several fixes exposed another fault beside them. The question is whether the design is sound and needs finishing, or whether its shape produces these faults.

## Where to look

- `app/src/central/sync.js`, `client.js`, `firstCopy.js`
- `app/src/store/repository.js`, `db.js`
- `app/src/domain/merge.js`, `mergeApply.js`, `syncState.js`, `recordDraft.js`, `penDraft.js`
- `app/src/ui/DeviceState.jsx`, `useSyncNotice.js`, `useRecipeData.js`, `useKeptDraft.js`, `useBatchRecording.js`, `useVersionPen.js`, `openPens.js`, `RecipePage.jsx`, `Shell.jsx`, `ThisDevicePage.jsx`, and `app/src/router.jsx`, `app/src/main.jsx`
- `app/worker/changes.js`, `api.js`, `auth.js`, `merge.js` and `app/worker/migrations/`
- `.planning/state-machines/INVENTORY.md` describes the lifecycles as the team understands them. Treat it, and anything else under `.planning/`, as background that may be wrong or out of date. Where the code and a document disagree, the code is right.

## What to deliver

1. **The design as you find it.** In at most 25 lines: where each fact lives (stored record, sync base, kept draft, page state, other windows, central store), who may write it, and what keeps the copies in step.
2. **Findings.** The weaknesses that matter most, at most twelve, most serious first. For each: a title; severity (HIGH: saved data or typed words can be lost or silently wrong, or a requirement above is not met; MEDIUM: a real fault or a cost that will keep producing faults; LOW: anything else); the evidence as `path:line`; a concrete sequence of steps that shows it, or the words "structural, no failing sequence found"; and whether you ran something to confirm it or read it only.
3. **Is the shape the cause?** Say which classes of fault come from the design itself and which are ordinary bugs that would have happened in any design. Be specific about which copies of state are unnecessary.
4. **The simplest design that meets the requirements for this user.** Describe it concretely. Compare it with at least two alternatives, one of which must be keeping today's design and finishing it. Consider an existing sync library or service, a single source of truth on each device, a push channel, and dropping or narrowing a requirement. For each: what it deletes, what it adds, what it makes worse, the migration path from today's stored data, and its rough size in files. State what you know about any library from memory as unverified.
5. **Repair or replace.** One recommendation, with an ordered list of steps that each leave the app working. Say what should be done before sign-out is built, and what can wait.
6. **The strongest argument against your own recommendation.**
7. **What you did not check.**

Rules: cite `path:line` for every claim about the code, and quote only what is there. Do not pad: a short list of true findings is worth more than a long one. Say so if you find the design sound. Do not modify files in the checkout except temporary tests that you remove again, do not use the network, and do not deploy or push anything. Tests run from `app/` with `npx vitest run <file>`.

Give the whole review as your final message, in Markdown.
