---
phase: quick-261227-ibz
plan: 01
quick_id: 261227-ibz
type: execute
wave: 1
depends_on: []
files_modified:
  - app/package.json
  - app/package-lock.json
  - app/scripts/deploy-checks.mjs
  - .claude/CLAUDE.md
autonomous: true
requirements: [step-7-security-notes]
must_haves:
  truths:
    - "npm audit names none of vite, react-router, wrangler, vitest, @cloudflare/vitest-plugin, or what they alone bring in."
    - "The app, the Worker and the deploy's reading of wrangler's words work as before."
  artifacts:
    - path: app/package.json
      provides: "the lowest exact versions that clear the notes"
      contains: "\"vite\""
  key_links:
    - from: app/scripts/deploy-checks.mjs
      to: wrangler
      via: "migrationsLeft reads the words of `d1 migrations list`, measured on one wrangler version"
---

<objective>
The packages with security notes move to versions without them, and nothing else moves.

Risk: **moderate.** React Router is under every page, Vite makes the build, Wrangler carries the deploy. No app code is meant to change.
</objective>

<context>
@CLAUDE.md
@app/package.json
@app/scripts/deploy-checks.mjs

**Decided here**
- **The lowest exact version that clears the note**, in the present minor where one exists (Vite 8.2.5 or later in 8.2; Vitest 5.0.3 or later in 5.0), else the next one that does. React Router needs 8.5.1 at least: take the newest patch of 8.5. No version younger than 7 days, unless it is the only one that clears the note; then say so.
- **`workbox-build` and `vite-plugin-pwa` stay.** npm offers only an older major. Their note is on file name patterns that this build writes itself. `parse5`, `undici` and `source-map-js`: move them in the lock file only if `npm audit fix` without `--force` does it inside the ranges, and look at what else it moves.
- **Not the app's exposure:** the React Router notes are on server rendering and the framework mode, which this app does not use. Vite's critical one is the development server opened with `--host`.
</context>

<tasks>

<task type="auto">
  <name>Task 1: The versions, and what they change</name>
  <files>app/package.json, app/package-lock.json</files>
  <action>
    Before anything: build with and without `SPRINKLES_CENTRAL=on` to scratch, and save `npm audit --json`.
    Read the changelog of each package between the two versions, for breaking changes and for what this app uses: React Router (`createBrowserRouter`, `useBlocker`, `flushSync` and `state` on navigate, `matchPath`, scroll restoration), Vite (the preview server, `define`, CSS output), Wrangler (`d1 migrations list` and `apply`, `deploy --dry-run`, `versions`), Vitest (fake timers, projects). Put what matters in the SUMMARY.
    Install the exact versions. Look through the lock file's diff: every package that moved is named in the SUMMARY with the reason. No package may have a new install script.
    Run lint and the full suite. A test that fails is read and explained; it is changed only if it pinned the library's own behaviour, and never made weaker.
    Commit `chore(261227-ibz-01)`.
  </action>
  <verify>
    <automated>npm --prefix app run lint && npm --prefix app test</automated>
    <automated>npm --prefix app run build -- --outDir $SCRATCH/plain --emptyOutDir && SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir $SCRATCH/central --emptyOutDir</automated>
  </verify>
  <done>Audit names none of the five. Suite and lint pass, both builds end without an error, and the SUMMARY gives the size of the built script and CSS before and after.</done>
</task>

<task type="auto">
  <name>Task 2: Wrangler's words, and the app in two engines</name>
  <files>app/scripts/deploy-checks.mjs, .claude/CLAUDE.md</files>
  <action>
    Wrangler: with `--local` on a scratch state, measure again the words that `deploy-checks.mjs` reads (`migrationsLeft`, `versionIdsFrom`), with a migration left and with none, and run the dry-run bundle as the deploy does. Never `--remote`, never a real deploy. If the words moved, stop and report. If not, correct the version in the comment.
    Browser: the 17.1 one-window probe, the sync walk's default, two-tabs and pens modes, and the 261223-mow probe, in both engines, with `WRANGLER=$PWD/app/node_modules/.bin/wrangler`, on the committed code. Save the output. They cover Back, the blocker, the swap, the sync and the scroll place. The release check runs the rest later.
    In `.claude/CLAUDE.md` correct the version numbers under "Technology Stack", and nothing else.
    Commit `chore(261227-ibz-02)`.
  </action>
  <verify>
    <automated>PROBE_DIST=$SCRATCH/central PROBE_PLAIN=$SCRATCH/plain WRANGLER=$PWD/app/node_modules/.bin/wrangler node .planning/phases/17.1-one-editing-window-per-browser/17.1-probe.mjs</automated>
  </verify>
  <done>Each ends on the line that release-checks.mjs names.</done>
</task>

</tasks>

<output>
Create `261227-ibz-SUMMARY.md` in this folder when done.
</output>
