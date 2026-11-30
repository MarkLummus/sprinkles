# Phase 13: The component library - Context

**Gathered:** 2026-11-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Every control a page new in v2.1 needs is built once, as a shared component that owns its look and takes Sheet or App as its only switch, and is shown in every designed state on a page of its own. A scan test stops a new page from using a raw control in place of a shared component. Every existing destination looks and works as it did (COMP-01 to COMP-04).

Built in this phase (sketch 018 `CONTRACT.md` §1, roadmap decision 17): Button (Filled, Outline, Word), Link (Standalone, Inline, Back), Heading (Page title, Section heading), Bar status item with its five Status marks, State block, In-place choice, Entry row, State panel, Result line, Reading layout. The existing Page notice and Announcer are shown with them, unchanged.

Not built: the form controls (Field, Text field, Prose field, Menu, Checkbox, Radio, Segmented, Axis mark, Chip toggle), the Fold row and the Place. They are designed and stay unbuilt. No existing destination is swapped. The Bar status item is not placed in the shell bar (Phase 17).

</domain>

<decisions>
## Implementation Decisions

### Carried forward (locked before this discussion)
- **D-01:** Sketch 018 is the acceptance target: the four board files, markup and inlined CSS included, with the 33 decisions in its README. Conformance is the built `/components` page and the boards side by side in WebKit at 1366, never prose or a test count.
- **D-02:** The ten tokens in `CONTRACT.md` §5 are added to `app/src/styles/tokens.css`. Every visual value in the library reads a token; no literal. **Exception A6, 2026-11-30 (Mark, at plan review; copied here from 13-04-PLAN.md "Approved exception (Mark, 2026-11-30)" and 13-05-PLAN.md, and from commit a4867ac1, which recorded it):** outside the library, the `/components` page's own `ComponentsPage.css` declares three page-only widths for the boards' inline `max-width` values, `--cp-specimen-w-300`, `--cp-specimen-w-250` and `--cp-specimen-w-420`, each once and read only by a `cp-` wrapper; none in the library or `tokens.css`, and no fourth.
- **D-03:** Every interactive library component carries a literal `tabIndex={0}` and passes `app/src/ui/tabindex-scan.test.js` (D-19). The `/components` page is Tab-walked on the iPad from the production build (build + `preview --host`), with steps walked in Playwright WebKit first.
- **D-04:** No disabled state. Hover, pressed, busy, focus and the Round Ring Rule are as the contract states (§3, §4). On arrival at a new page the Page title takes focus; a heading is never a Tab stop.

### Beside or wrapping
- **D-05:** The library components stand beside the existing ones, in a folder of their own under `app/src/ui/`. The library Button holds its own raw `<button>` with `tabIndex={0}`; it does not render or import the existing `ui/Button.jsx`. The existing `Button.jsx`, `Checkbox.jsx`, `Radio.jsx`, `Select.jsx` and `Segmented.jsx` are not touched. — **Reversibility:** costly — every v2.1 page will import from the library folder; moving it later touches each of them.
- **D-06:** The existing Page notice (`ui/PageNotice.jsx`) and Announcer (`ui/useAnnouncer.js`) are used as they are. New pages import them directly. No library twin, no re-export, no move. The `/components` page shows the notice as built, as the board does.
- **D-07:** The look is a prop on each component: App by default, Sheet where a Sheet uses it. A component with no Sheet look (Button, for one) has no such prop. The look is never taken from a surrounding wrapper, React context or a CSS ancestor.
- **D-08:** Library CSS is a small common base file plus one CSS file per component, all inside the library folder; not one large stylesheet (Mark, in his words: "a file per component, or a common base, with a file per component with deltas might be better than one huge CSS file"). The base holds only what every component shares (the Round Ring Rule's ring, the hover and pressed conventions). Tokens stay in `tokens.css`. Library class names carry one prefix of their own, so no rule in `app.css`, `notebook.css`, `shell.css`, `home.css` or `print.css` can reach a library component, and none of those files changes.

### Scan test boundary
- **D-09:** The scan tells new from existing by a frozen list: the test carries the list of non-test `.jsx` files that exist under `app/src` when the phase starts. Those are existing destinations and are left alone. Any file not on the list (and not inside the library folder) is new and must pass the scan. A stale entry on the list fails the test, as the tabindex allowlist does today.
- **D-10:** On a new file the scan fails on: a raw `button`, `a`, `input`, `select`, `textarea` or heading tag (`h1` to `h6`); react-router's `Link` or `NavLink` used directly; and an import of the old `ui/Button.jsx`, `Checkbox.jsx`, `Radio.jsx`, `Select.jsx` or `Segmented.jsx`. A new page gets every control and heading from the library.
- **D-11:** The scan covers the stylesheets too: it fails if any stylesheet outside the library folder has a selector that mentions the library's class prefix. This is COMP-01's "no new page styles a control by where it sits", checked at the source.
- **D-12:** Success criterion 4 stands as written: the scan is shown failing on a planted raw control and passing on the `/components` page.

### Component page
- **D-13:** The page is a real route in the production build at `/components`, reached by address only. No link in the bar, in Places or anywhere else; the shell's navigation does not change.
- **D-14:** The page renders inside the app shell like every other route. The State panel, drawn standing alone on the board, gets a framed cell of its own.
- **D-15:** For each component the page shows every designed state as a still, in the board's order and grouping, and the component once live. Stills are kept out of the Tab order; the live instances are the Tab-walk's stops and show real hover, pressed and focus.
- **D-16:** The specimens carry the same sample words as the sketch 018 boards. Components take their words from the caller; nothing on this page fixes the wording of any v2.1 page.
- **D-17:** The Bar status item is a pure component: it takes the state and the count as props and draws them. `/components` feeds it each of the five states. No sync state source, hook or stand-in logic is written in this phase. **Amended 2026-11-30 (Mark, after the plan check):** it takes `state` and the caller's words as children; a count is part of the words the caller passes (as in "Offline · 3 waiting"), and there is no count prop.

### Fallback ring corner
- **D-18:** The `:where(:focus-visible)` fallback corner is dropped. Each library component sets its own ring corner. A test runs the ring sweep over the `/components` page and fails on any App-look focus ring with a corner under 4px (Sheet-look rings are square and outside the rule). This closes the one item sketch 018's README lists as open.

### Existing pages unchanged
- **D-19:** Success criterion 5 is proven two ways. First, a check that the phase changes no existing component or stylesheet beyond the named ones: `router.jsx` (the route), `tokens.css` (the ten tokens), `main.jsx` only if the library's CSS needs an import there, and test files. Second, Bishop compares screenshots of the existing routes before and after in Playwright WebKit at 1366. No device check for this criterion.

### Claude's Discretion
- The library folder's name and the class prefix.
- Whether the scan extends `tabindex-scan.test.js` or is a file of its own, and how the frozen list is stored.
- How the library's CSS files are imported (from each component or from one entry), given Vite bundles them into one stylesheet either way. If the existing source-reading style tests (`app/src/styles/css-source.js`, `tokens.test.js`, `cross-cutting.test.js`) must read the new folder to keep the token rule provable, they are extended.
- How the ring-sweep test runs (the existing `canvas-generators/controls-ring-sweep.mjs` is the pattern).
- The page is built for 1366 only. No phone arrangement is designed or built (phone work is deferred until central storage).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### The design (the acceptance target)
- `.planning/sketches/018-control-library/README.md` — the 33 decisions, the ring sweep, the measured figures, "Not verified"
- `.planning/sketches/018-control-library/CONTRACT.md` — what is a target, the looks, states, focus, and the ten tokens to add
- `.planning/sketches/018-control-library/actions-and-places.html` — Button, Link, Bar status item, Status marks, Round Ring Rule (read the inlined CSS)
- `.planning/sketches/018-control-library/page-pieces.html` — Heading, State block, In-place choice, Entry row, State panel, Result line, Page notice as built, Reading layout, Announcer
- `.planning/sketches/018-control-library/sheet-looks.html` — the Sheet look of Link and Heading
- `.planning/sketches/018-control-library/form-controls.html` — designed, not built; read only to know what stays out
- `.planning/notes/2026-11-29-v21-control-inventory-draft.md` — the inventory and every answer behind the boards
- `.planning/notes/2026-11-29-v21-sync-surfaces-brief-draft.md` — where the v2.1 pages use each piece (the boards' sample words come from it)
- `DESIGN.md` and `.impeccable/design-full.md` — tokens and the full design text (a `DESIGN.md` section citation resolves in the second file)

### Scope and requirements
- `.planning/ROADMAP.md` §"Phase 13: The component library", §"Before planning" decisions 15 to 17, §"The design gate" — goal, success criteria, notes
- `.planning/REQUIREMENTS.md` §Components — COMP-01 to COMP-04
- `.planning/notes/2026-11-28-field-chrome-sweep/field-chrome-sweep.md` — the 35 placement-dependent rules this phase must not repeat

### Rules the code must keep
- `.planning/notes/2026-10-01-engineering-notes.md` — why `tabIndex={0}`, device UAT from the build, one Vite process
- `app/src/ui/tabindex-scan.test.js` — the existing scan and its allowlist pattern
- `.planning/codebase/CONVENTIONS.md` — project conventions

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/src/ui/PageNotice.jsx` (`usePageNotice`, `PageNoticeContext`) and `app/src/ui/useAnnouncer.js`: used as they are by new pages (D-06).
- `app/src/ui/tabindex-scan.test.js`: reads every non-test `.jsx` under `app/src` as text, with a shared-file list and an allowlist whose stale entries fail. The pattern for the new scan.
- `.planning/canvas-generators/controls-ring-sweep.mjs` and `controls-fix-measure.mjs`: Playwright WebKit and Chrome measuring scripts for the boards; the pattern for the ring test and the side-by-side comparison.
- `app/src/styles/css-source.js` and the `*.test.js` files beside it: source-reading tests over the stylesheets.

### Established Patterns
- The existing `ui/Button.jsx` is a bare `tabIndex` carrier with no look; its look comes from caller classes and placement rules. The library Button is the opposite: it owns its classes.
- All CSS today is five shared files imported in `app/src/main.jsx` (`app.css` alone is 3,177 lines). Per-component CSS files are a new pattern, chosen by Mark for the library (D-08).
- Every visual value reads a custom property from `tokens.css`; no `dangerouslySetInnerHTML`; links carry a literal `tabIndex={0}`.

### Integration Points
- `app/src/router.jsx`: the `/components` route joins the shell's children.
- `app/src/styles/tokens.css`: ten new tokens.
- `app/src/ui/Shell.jsx`: not changed in this phase. The Bar status item lands there in Phase 17.
- Phase 15 counts `/components` among "every route" for the offline check.

</code_context>

<specifics>
## Specific Ideas

- Mark on CSS: he asked about best practices and file size came up; a file per component, or a common base with per-component deltas, in preference to one huge CSS file.
- The board's Word hit area (`.sc-link--word::after`, 44 by 44 behind the word) and the exclamation Status mark are in the boards' own CSS; build from that CSS, not from a description of it.
- The Fold row is not built here, so its "BatchHide" markup fix (decision 29) has nothing to build in this phase.

</specifics>

<deferred>
## Deferred Ideas

- Swapping existing destinations to the library, with the two parked bugs (`bug-p12-from-batch-menu-crowds-its-caption`, `bug-ipad-ingredients-tab-focus-off-screen`): later work, tracked by Mark's List `todo-shared-controls-own-their-look`.
- Building the form controls, the Fold row and the Place: when a page needs them.
- A stale pending todo, `.planning/todos/pending/2026-11-21-run-validate-phase-for-phases-08-and-10-at-v2-0-completion.md`: validation is off by Mark's word, so the file should be retired; not this phase's work.

The todo matcher's six hits were keyword matches on parked or unrelated todos. None was folded and none belongs to this phase.

</deferred>

---

*Phase: 13-The component library*
*Context gathered: 2026-11-29*
