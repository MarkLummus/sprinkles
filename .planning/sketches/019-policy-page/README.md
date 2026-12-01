---
sketch: 019
name: policy-page
question: "What does the privacy and network policy page say and look like in the app, built only from the control library, and where on Home is it reached from?"
winner: "Approved by Mark 2026-11-30, in chat (v2.1 design round 2): the policy page as drawn on R2_Policy, its words, its layout and the three D-20 departures (this is POLICY-01's approval of the words), and the one link at the foot of Home's recipe list as drawn on R2_HomeLink. With his answers of the same day (14-CONTEXT D-16 to D-20) and the library amendment it uses (sketch 018 decisions 38 to 40, approved the same day)."
tags: [policy, privacy, network, reading-layout, steps, home, phase-14]
---

# 019 the privacy and network policy page

**Approved by Mark, 2026-11-30, in chat.** v2.1 design round 2 (POLICY-01): the policy page and its one link on Home, at 1366 only. This is the acceptance target for Phase 14's policy page and Home link. The words on `policy-page.html` are the words that ship (14-CONTEXT D-14).

Authority: these boards, CSS included. Conformance is the board and the built app side by side in a browser, never prose or a test count. Purple words are notes and are not in the app.

Nothing here is device-verified. The boards were measured in Playwright WebKit and in Chrome at 1366 with a coarse pointer, as plain pages, not inside the canvas and not on the iPad.

## What is here

Canvas page "v2.1 round 2: policy page" (https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#page-90f026b3c37d), snapshotted at canvas version 625, 1796096534-3d7b, read 2026-11-30. Drawn first at version 622 with three questions for Mark, redrawn at 623 with his answers, titled approved at 624.

| File | Canvas board | What it draws |
|------|--------------|---------------|
| `policy-page.html` | `R2_Policy` (https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-c1e50340eea7) | The policy page under the shell bar, App look, on arrival (the Page title focused): Back link "Home", the title "Privacy and network policy", the date line, an opening paragraph, eight sections, the removal steps as the library's Steps; the D-20 departures and the date as purple notes; then the notes (Mark's answers as drawn, the pieces used, the facts, the measures). |
| `home-link.html` | `R2_HomeLink` (https://claude.ai/artifact/JHwDoAYHDf9yQ1CcUZyATq#artboard-8d1f6e7215ee) | Home as built at 1366 with the seed's recipes, and one new line at the foot of the recipe list: the library's Standalone Text link "Privacy and network policy"; the link in Rest, Pressed, Focus and with its hit area dashed; the notes, with the one rule it adds to `home.css`. |

## How to regenerate

`canvas-generators/policy.py`, with `canvas-generators/libamend.py` (the library amendment's rules and the Steps markup, shared with `controls.py`). Never hand-edit a board or a snapshot.

1. `node policy-capture.mjs <dist> <commit>`: the shell bar, Home and the build's one stylesheet from a scratch build of main (drawn against 389071ec), WebKit, 1366, coarse, into `policy-capture.json`.
2. `python3 policy.py measure <out>`, then `node policy-measure.mjs <out> <dist>` (WebKit and Chrome, into `policy-measure.json`; it also reads the built `/components` page's Reading layout); repeat once so the notes' figures and the heights settle.
3. `python3 policy.py <canvas.json read from the artifact root> <out>`, then publish the changed boards after reading the artifact root.
4. `python3 snapshot019.py <dir holding the served project/*.dc.html> .planning/sketches/019-policy-page`. The served boards at version 625 equal what `policy.py` generates, byte for byte (checked with cmp).

The page draws with the build's stylesheet scoped to `.asb`, then the amendment's rules; the frame height is the taller of the two engines.

## Decisions

All Mark's, on 2026-11-30 (14-CONTEXT, Phase 14's discussion and the round 2 answers), as they apply to the page.

| # | Decision | Decided by |
|---|----------|------------|
| D-12 | The page is reached from Home only: one line at the foot of the Home recipe list, the library's Text link. No link in the bar, in Places or on other pages. Drawn: "Privacy and network policy", 32px under the last row (`.home__foot { margin: var(--gap-l) 0 0; }`, the one rule it adds to `home.css`), standing after Home's body, so it stands under the empty shelf too. | Mark, 2026-11-30 |
| D-13 | One reading page, the library's Reading layout: a page title, then a section under a library heading for each question, a plain paragraph or two each, everything visible, no folds. | Mark, 2026-11-30 |
| D-14 | Sid drafted the wording on the board, in plain words, from checked facts only; the board's words are the words that ship. | Mark, 2026-11-30 |
| D-15 | Facts are checked before they are written; a fact that cannot be confirmed is left out. The facts note is below. | Mark, 2026-11-30 |
| D-01, D-02 | Removal is a written checklist, its steps on the page, in plain words, linking nowhere outside the app. Drawn as the library's Steps, each led by its name. | Mark, 2026-11-30 |
| D-04 | The prose names the holder as "the hosting service"; only the removal steps name Cloudflare, where an action happens there. | Mark, 2026-11-30 |
| D-05 | Each sign-in is recorded for a short time and only the person signed in can read it: "It keeps that record for 24 hours, and only you can read it." (24 hours: the Zero Trust Free plan's Access logs.) | Mark, 2026-11-30 |
| D-16 | Written as limits: each sentence says what may leave the device and what never does; none says "now". True on the first deploy and after Phase 17 with no edit. | Mark, 2026-11-30 |
| D-17 (amends D-03) | The central copy is removed by deleting the database in Cloudflare's dashboard (Settings, Delete). The page says the hosting service does not say how long it keeps a deleted database. The 7-day earlier copy stays under "Where it is kept", for a database that still exists. | Mark, 2026-11-30 |
| D-18 | After the removal steps: "the hosting service still has your email, on its list of people who have signed in." | Mark, 2026-11-30 |
| D-19 | The library gaps went back to the library first: sketch 018 decisions 38 to 40 (12px between paragraphs, the Steps piece, 6px under the focused title), approved the same day; built as Phase 14's first plan, before this page. | Mark, 2026-11-30 |
| D-20 | Three departures, approved with the page: "only you can read it" (the page speaks to the person signed in); the removal steps run end the sign-in, delete the central copy, clear each device (so no device sends after the copy is gone); eight sections, "When Sprinkles sends" and "What stays on this device" split out of "What is sent". | Mark, 2026-11-30, in chat |
| Wording | The page's words, its layout and the three departures, as drawn on `policy-page.html`: POLICY-01's approval. The date line becomes the day the words were approved, 30 Nov 2026. The route is `/privacy` (Claude's discretion, 14-CONTEXT). | Mark, 2026-11-30, in chat |
| Home link | `home-link.html` as drawn. | Mark, 2026-11-30, in chat |

## The facts

`.planning/notes/2026-11-30-p14-policy-facts.md`: every fact the words state, with its official source and confidence, checked 2026-11-30 against Cloudflare's and Apple's own pages. Left out because not confirmed: how long a deleted D1 database is kept, or whether Time Travel covers it; how long the Users page keeps the last five sign-in attempts; whether deleting a Home Screen app removes its data; the database's region. Not for the words but for Phase 14: whether Bot Fight Mode is on for the zone (its script cannot be turned off per hostname), and the Web Analytics and Email Obfuscation rules for the Sprinkles host.

## Measured

`canvas-generators/policy-measure.mjs` (`policy-measure.json`), Playwright WebKit and Chrome, 1366 x 1024, coarse pointer, the boards as plain pages. WebKit first, Chrome in brackets where it differs.

- The page: 1716.8 (1808.5) tall under the 57px bar. Title 34/800, leading 39.1; date 14/400; section heading 18/600, leading 24.3; Body 15/400, leading 22.5. Section heading 32 above and 6 under; the date line 32 above the first paragraph.
- Steps: a paragraph to the list 12, the list to the next paragraph 12, step to step 12; each number 9.6 (8.3) wide, 12 before the words, 0 between their baselines; the words end at the 65ch measure, 598.9 (542.1). The list keeps `role="list"`.
- The focused title's ring stands 2 clear of the date line's box and 5.7 (4.8) above its letters.
- The 65ch measure holds up to 92 (84) characters of these words per line; it is the library's (`--measure-prose`), not changed here.
- Same CSS as the build: the Reading layout's column, title, date, section heading, body and Back link read the same computed values as the built `/components` page's Reading layout in both engines, but for the title's margins (the amendment) and the column's own inherited size (16px there, 15px here; no piece reads it).
- The margin notes move nothing on the page (largest difference 0px). Contrast on white: body 18.42:1, date line 7.00:1, Back link 4.55:1.
- The Home link: box 189.3 (187.9) by 18.2; a tap lands on it over 191 (189) by 45, asked every quarter pixel; #1475dd, 4.55:1 on white; 32.3 (32) under the last row, 48 above the foot of Home; Home grows from 1253 to 1303.5 (1303.2) tall; the focus ring 197.3 (195.9) by 26.2, 4px corner, 2px off.
- Home on the board matches the build: Home at 137 and the list at 389 under the bar, as captured.
- Board heights: `R2_Policy` 3254 (3327; its canvas frame takes 3327), `R2_HomeLink` 2578 (2577).

## Not verified

- Nothing on the iPad or any device; the colours are computed, not seen.
- No screen reader run, on the Steps list or anywhere.
- The link's hit area was asked of the engine, not tapped.
- The removal steps' device paths are not walked on a device; Mark walks them in the D-01 practice run.
- The boards inside the canvas page itself (they were opened as plain pages).
