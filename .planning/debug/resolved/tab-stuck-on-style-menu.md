---
status: resolved
trigger: "Tab from the Style menu does not move to Serving temperature on the iPad (bug-p12-tab-stuck-on-style-menu)"
created: 2026-11-27T20:48:25Z
updated: 2026-11-28T15:48:02Z
---

## Current Focus

goal: find_and_fix
status_note: "Device round 1 answered and read (Evidence 21:19:26Z): H-SL confirmed, candidate B confirmed by both paths. Mark's decisions (via orchestrator): fix all four menus through one shared app/src/ui/Select.jsx, scan test fails on a raw <select> elsewhere, keep the native select. Fix built and committed (d2a2e862), app/dist rebuilt from it (index-Dy5fMpU2.js), served by Mark's preview on 4173."
next_action: "None: resolved. Device check round 2 passed on every step (Evidence 2026-11-28T15:48:02Z); session archived to .planning/debug/resolved/. The orchestrator closes bug-p12-tab-stuck-on-style-menu and run-debug-tab-stuck-on-style-menu. The probe server on 8098 was already stopped at close-out (no process, port free). The earlier fallback plan for Shift-Tab onto a menu (group A step 5) is not needed: A5 and A8 passed."
checkpoint_round_2:
  answered: "2026-11-28, relayed by the orchestrator: Mark ran Groups A, B, C and D (Style; Category in the ingredient picker; Category in Ingredients; From batch in Next version) on the iPad, Safari, Magic Keyboard, Full Keyboard Access off, against the build of d2a2e862. Answer: all pass. Confirmed fixed, including the Shift-Tab onto a menu steps (A5, A8)."
  served: "app/dist built from d2a2e862 (index-Dy5fMpU2.js, index-C1qmhZqF.css), Mark's vite preview --host on 4173. Probe server on 8098 left running."
  steps_walked: "scratchpad/walk/steps.mjs, Playwright WebKit 26.6 at 1366 with the iPad signature (maxTouchPoints 5 on the Macintosh UA) and a stand-in for :open (desktop WebKit draws no list on keyboard arrival). Every step reachable; positions as expected."
  group_d_caveat: "Group D records a real batch on Pineapple v1 in the iPad's store (Cite a batch only shows with two or more batches on the version; every seeded version has one)."
reasoning_checkpoint:
  hypothesis: "On iPadOS 27.2 Safari a hardware Tab pressed while a native <select> is the DOM focused element is taken by the OS and never reaches the page; on the iPad the select stays focused after its list closes (pick or dismissal), so the Tab from Style (and every other app menu) is lost and focus leaves the page."
  confirming_evidence:
    - "device-log-1 seq 15 and seq 26: 'window blur' with active SELECT 'Menu A' and no keydown/keyup Tab, after a dismissal (step 3) and after a pick (step 4)."
    - "device-log-1 seq 45 and seq 63: with focus parked on a tabindex -1 span right after the select, keydown Tab reaches the page (target SPAN) and focus lands on the next field (seq 47, seq 65), after a dismissal (parkB why=closed, seq 43) and after a pick (parkB why=change, seq 61)."
    - "2026-11-01 session: the same loss from every <input>, none from textarea/contenteditable/button; WebKit's isSingleLineInputType puts Select with the inputs."
  falsification_test: "If the app's Select, built on B, still loses the Tab on the iPad after a pick or a Command-period dismissal (window blur, no ring on the next field), the park does not reach the device in the real app (for example the iPad gate is false, or the :open poll does not fire), or the platform treats the real app differently from the bare page."
  fix_rationale: "No app code can catch a key the page never gets, so the fix removes the precondition: the select is not the focused element when Tab is pressed. Parking focus on a non-field element right after the select, once its list has closed, is exactly the state the device log shows working; Tab from there advances by WebCore's own order to the next control."
  blind_spots: "Shift+Tab from the park on the device (desktop WebKit only); VoiceOver with an aria-hidden focused span (no device AT check); the iPad gate's user-agent signature on a future iPadOS; a trackpad click on the iPad (pointerType mouse) is not distinguished and should behave like a tap; iPhone is left out of the gate on purpose (its picker wheel may fire change while open)."
  candidate_causes:
    - "environment: iPadOS 27 UIKit/Safari key routing takes Tab from single-line focused elements (select included) - CONFIRMED by device log."
    - "code: an app key handler or focus effect swallows Tab on the select - ELIMINATED: the bare probe page (no Sprinkles code) shows the same loss, and the select has no key/focus handler (Evidence 20:54:52Z)."
    - "config: the select lacks tabindex or Safari's tab-to-highlight preference gates it - ELIMINATED: Mark reaches the select by Tab (steps 2 and 5), the loss is leaving it."
  and_gate: "yes, two conditions together: (1) the platform drops Tab from a focused select, and (2) on the iPad the select keeps DOM focus after its list closes (accessoryDone does not blur on a non-small screen). The fix acts on (2), the only one the page controls."
bug_class: "Bohrbug on the device as reported (both paths fail every time), with its mechanism in iPadOS UIKit/Safari key routing that no local engine models. SBFL skipped: the suite runs under jsdom/node; desktop Playwright WebKit has no iPadOS hardware-keyboard path."
known_pattern_candidate: "ipad-magic-keyboard-tab-create: iPadOS 27 Safari loses a hardware Tab from every <input> (window blur, no keydown); <textarea>, contenteditable and <button> keep it."
hypothesis: "H-SL: iPadOS 27 takes a hardware Tab away from the page whenever WebKit's focused element is a 'single-line' input type. WebKit's isSingleLineInputType (Shared/FocusedElementInformation.h:67-91) returns true for every <input> type AND for Select, false for TextArea, ContentEditable and None (buttons); WKContentView publishes it as the singleLineDocument text-input trait (WKContentViewInteraction.mm:7449-7454). On iPad the select stays focused after its menu closes (accessoryDone does not blur on a non-small screen, :2135-2165), so Tab from it is lost the same way as from an <input>: no keydown Tab, window blur."
test: "Device round on a bare page (no Sprinkles code): A = select tabindex 0 then a one-row textarea (the Sprinkles shape); B = the same select whose change moves focus to a tabindex -1 sentinel right after it (a candidate that keeps the select). Event log to a beacon sink on the Mac."
expecting: "H-SL true: A logs no keydown Tab and a window blur on each Tab from the focused select, by both paths. B after a pick logs keydown Tab on the sentinel and focus moves to its after-field. H-SL false: A logs keydown Tab with target SELECT (then the cause is in WebCore/the app, and a keydown handler can act)."
checkpoint_round_1:
  answered: "2026-11-27, relayed by the orchestrator: step 2 a list opened on Menu A, closed with Command-period (no Escape key on his Magic Keyboard); step 3 no ring anywhere; step 4 no ring anywhere; step 5 ring on After B; step 6 ring on After B. Log saved as scratchpad/probe/device-log-1.saved.txt. Probe server (pid 67911) left running for a possible later round."
  probe_server: "plain node (not Vite) at /private/tmp/claude-501/-Users-mark-Documents-projects-sprinkles/c2fb3560-37ed-4e8a-9de3-f86b71f68fbd/scratchpad/probe/server.mjs on 0.0.0.0:8098, serving site/select.html, beacons to probe.log (cleared at 2026-11-27T20:57:11Z). app/dist and Mark's Vite preview on 4173 untouched."
  page: "http://192.168.1.133:8098/ = Menu Tab probe. A: [Start A button] [select 'Menu A' tabindex 0] [After A: textarea rows 1]. B: [Start B button] [select 'Menu B' tabindex 0] [span tabindex -1 'Sentinel B', 1px] [After B: textarea rows 1]; Menu B's change, and its :open going true->false, move focus to Sentinel B (logged as parkB with why=change|closed); CSS rings Menu B while the sentinel has focus."
  steps_asked: |
    1. Safari, keyboard attached, open 192.168.1.133:8098
    2. Tap Start A, press Tab. Did a list open on Menu A? If it did, press Escape (or Command-period).
    3. Press Tab. Where is the blue outline now?
    4. Tap Menu A, pick Custard, press Tab. Where is the outline?
    5. Tap Start B, press Tab (Escape if a list opens), then Tab. Where is the outline?
    6. Tap Menu B, pick Custard, press Tab. Where is the outline?
  predicted_if_H-SL: "3 and 4: no outline on the page, log shows window blur and no keydown Tab with target SELECT. 5 and 6: outline in After B, log shows parkB then keydown Tab target SPAN 'Sentinel B' then focusin After B."
  desktop_baseline: "Playwright WebKit 26.6 at 1366: Start A -Tab-> Menu A -Tab-> After A; Menu B pick -> parkB(change) -> Sentinel B -Tab-> After B; :open supported (false at rest). Log copy scratchpad/probe/selftest-webkit-desktop.log."

## Symptoms

expected: "In the creation editor's Setup, with the Style menu focused, a Magic Keyboard Tab moves focus to Serving temperature, the next field."
actual: "Tab from the Style menu does not reach Serving temperature. Mark (2026-11-27): nothing visible happens; the outline disappears or stays on the Style menu, and the next Tab does nothing useful. Everything else in the Tab walk through the creation editor passed."
errors: "None reported."
reproduction: "Mark's iPad, Safari, landscape, Magic Keyboard attached, Full Keyboard Access OFF. Production build served with `npm --prefix app run build && npm --prefix app run preview -- --host`. New recipe, name it, Start. Reach the Style menu either by tapping it and picking a style, or by Tab from the control before it without picking; press Tab. Both ways fail (Mark, 2026-11-27)."
started: "First seen 2026-11-27 on check-p12-ipad-steps-move-tab-keys, step 6. Mark had not Tabbed through Setup on the device before, so it is not known whether it ever worked."

## Context

- Mark's List row bug-p12-tab-stuck-on-style-menu (Mark answered Fix it); run row run-debug-tab-stuck-on-style-menu. The orchestrator closes both when the fix lands.
- The Style menu is `<select className="ink-field mk-menu" aria-label="Style" tabIndex={0}>` in app/src/ui/CreationSetup.jsx. Serving temperature after it is already a one-row `<textarea>` (the 261101-lec fix for iPadOS 27 losing Tab from `<input>`).
- Prior sessions to read first: .planning/debug/ipad-magic-keyboard-tab-create.md (the iPadOS 27 `<input>` finding and the device-logging method that found it), ipad-recipe-page-tab-skips-controls.md, ipad-tab-never-enters-app.md, ipad-keyboard-locks-after-tab.md; and .planning/notes/2026-10-01-engineering-notes.md (D-19, tabIndex).
- Hardware Tab on iPadOS cannot be reproduced in desktop Playwright WebKit or proven in the iOS Simulator. A pass there proves nothing about the device. Device-verified only when Mark confirms.
- Mark is available at the iPad. Ask him one short, concrete thing at a time. Full Keyboard Access stays off (turning it on locks the keyboard until a power cycle).
- Device tests are served from the production build and preview, never the dev server. Only one Vite process per workspace. Say before rebuilding app/dist.
- Any change to the Style control's element or look is a design matter: the menu was drawn as a native menu. A fix that replaces the select with another control needs Mark's approval before it is built; a fix that keeps the select does not.
- Keep the fix minimal, run `npm --prefix app test`, commit messages in English ending with:
  Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01VWwTRQuvQx3gVMUgbT3zon

## Eliminated

## Evidence

- timestamp: 2026-11-27T20:54:52Z
  checked: ".planning/debug/knowledge-base.md (one entry, phone-record-cancel-focus: no keyword match); prior sessions ipad-magic-keyboard-tab-create, ipad-recipe-page-tab-skips-controls, ipad-keyboard-locks-after-tab, ipad-tab-never-enters-app; engineering notes D-19"
  found: "ipad-magic-keyboard-tab-create (2026-11-01, iPadOS 27.0.1): hardware Tab is lost from every <input> type tried (text, search, number, tel, decimal, in a form, enterkeyhint=next): no keydown, window blur, focus leaves the page. <textarea rows=1>, contenteditable and <button tabindex=0> receive keydown Tab and move on. ipad-recipe-page-tab-skips-controls: <select> is ungated by WebKit's form-control keyboard gate (HTMLSelectElement.cpp:620-625), so reaching it by Tab is expected; the engineering note says the selects were never measured on WebKit."
  implication: "The select is reachable (Mark reaches it). The open question is only what happens to a Tab pressed while it is focused. The <input> finding is the leading pattern."

- timestamp: 2026-11-27T20:54:52Z
  checked: "app/src/ui/CreationSetup.jsx 145-191; notebook.css 642-658; app.css 64-95; grep '<select' app/src"
  found: "Style region DOM order: [Clear <Button tabIndex 0> only when a style is set] -> <select class='ink-field mk-menu' aria-label=Style tabIndex=0 value onChange=handleStyle> (no key or focus handler) -> <label><textarea rows=1 aria-label='Serving temperature, degrees Celsius' onKeyDown=holdReturn>. Nothing focusable between them; no app key handler on the select. CSS: appearance none, chevron. The app has four <select> elements: CreationSetup.jsx:162 (Style), VersionRow.jsx:303, IngredientsPlace.jsx:211, IngredientPicker.jsx:77."
  implication: "Nothing in the app intercepts Tab on the select; WebCore's own order would go select -> Serving temperature. If the cause is the platform, the other three selects share it."

- timestamp: 2026-11-27T20:54:52Z
  checked: "WebKit main (fetched 2026-11-27): WKFormSelectControl.mm 66-97, WKFormSelectPicker.mm 509-760 (WKSelectPicker), WKContentViewInteraction.mm 2135-2205 (endEditingAndUpdateFocusAppearanceWithReason), 6316-6327 (accessoryDone), 7449-7454 (singleLineDocument trait), 2810-2855 (_shouldShowAutomaticKeyboardUI / _requiresKeyboardWhenFirstResponder), 8472-8580 (_elementDidFocus), 10409-10437; WebPage.cpp 4667-4670 (keyEvent sets m_userIsInteracting), 8366-8376, 8464-8520 (elementDidFocus); Shared/FocusedElementInformation.h 67-91 (isSingleLineInputType); Document.cpp 6845-6860, 7015-7060 (focus navigation starting node)"
  found: |
    1. A select is a WebKit 'assisted' element like a text field: WebPage::elementDidFocus starts an input session for HTMLSelectElement. A hardware Tab arrives in WebPage::keyEvent with m_userIsInteracting = true, so reaching the select by Tab shows its input view: on iPad with context-menu form controls, WKSelectPicker::controlBeginEditing presents the option menu (UIContextMenu) at the last interaction point.
    2. When that menu ends (a pick or a dismissal), willEndForConfiguration calls accessoryDone -> endEditingAndUpdateFocusAppearanceWithReason(AccessoryDone). On a non-small screen shouldBlurFocusedElement is false, so on the iPad the select STAYS the DOM focused element and WebKit's focused-element information stays elementType = Select.
    3. isSingleLineInputType returns true for Select and for every input type (Text, Password, Search, Email, URL, Phone, Number, NumberPad, Date..., Color), false for TextArea, ContentEditable and None. WKContentView sets the singleLineDocument text-input trait from it. That split matches the 2026-11-01 device results exactly: every <input> lost Tab; textarea, contenteditable and button kept it.
    4. _requiresKeyboardWhenFirstResponder returns YES after any hardware keydown in a non-editable element (_seenHardwareKeyDownInNonEditableElement), so after Mark's Tab walk the keyboard session is live with the select as its context.
    5. Document::setFocusedElement(nullptr) (blur()) resets the focus navigation starting node to null (Document.cpp:6857), so blurring the select from script would send the next Tab to the top of the page, not to Serving temperature.
  implication: "H-SL is the leading hypothesis: the select falls on the same side of WebKit's single-line split as <input>, so iPadOS 27 is predicted to take the Tab from it. Not provable from source (UIKit and Safari are closed); needs the device log. A script blur() is ruled out as a fix by item 5. A candidate that keeps the select: after the menu closes, move focus to a tabindex -1 sentinel placed right after the select (InputType None, like a button), so the next Tab reaches WebCore and advances to Serving temperature."

- timestamp: 2026-11-27T20:57:11Z
  checked: "WebKit main HTMLSelectElement.cpp 2605-2624, WebPageIOS.mm 1289-1293"
  found: "The iOS UI process reports the option menu's open state to the page (setSelectElementIsOpen -> HTMLSelectElement::setPopupIsVisible), which drives the :open pseudo-class. So el.matches(':open') going true -> false is a page-visible signal that the menu closed, for a pick and for a dismissal alike (a dismissal fires no change event and, on iPad, no blur)."
  implication: "If Safari 27 exposes :open, a fix can react to the menu closing without a pick too. The probe logs :open for both menus every 100 ms."

- timestamp: 2026-11-27T20:57:11Z
  checked: "Probe built: scratchpad/probe/server.mjs (static + POST /log sink, 0.0.0.0:8098) and scratchpad/probe/site/select.html (see checkpoint_round_1 in Current Focus). Logs every keydown/keyup/keypress, beforeinput/input/change, focusin/focusout with relatedTarget, pointer and click, window focus/blur, visibility, errors, and a 100 ms poll of activeElement, document.hasFocus() and :open for both menus. Desktop Playwright WebKit 26.6 self-test through the LAN address."
  found: "Beacons arrive. Desktop: Tab Start A -> Menu A -> After A; a pick in Menu B parks focus on Sentinel B (parkB why=change) and the next Tab goes to After B; :open is supported and false at rest."
  implication: "The instrument and candidate B work on the engine. Any departure on the device is the iPadOS key-routing layer."

- timestamp: 2026-11-27T21:19:26Z
  checked: "Device log round 1 (Mark's iPad, Safari 27.2, desktop-class UA 'Macintosh ... Version/27.2 Safari', maxTouchPoints 5, 1366x848), saved as scratchpad/probe/device-log-1.saved.txt (identical to probe.log), read against site/select.html"
  found: |
    Step 2: seq 8 keydown Tab target BUTTON 'Start A' -> seq 10 focusin SELECT 'Menu A'; seq 12 openA true (a list opened on Tab-in, no pointer). seq 13 openA false at t=73203, seq 14 keyup Meta (Command-period; its keydown never reached the page); no change, no focusout, select stays active.
    Step 3: seq 15 'window blur' at t=91502 with active SELECT 'Menu A', hasFocus false. No keydown or keyup Tab anywhere around it.
    Step 4: seq 17-20 tap Menu A (pointerType touch), window focus; seq 22 openA true; seq 23-24 input/change custard; seq 25 openA false, select still active; seq 26 'window blur' at t=154599, again with no keydown Tab.
    Step 5: seq 35 keydown Tab on 'Start B' -> seq 37 focusin SELECT 'Menu B'; seq 39 openB true (list opened on Tab-in); seq 40 keyup Meta at t=181522 (closed with Command-period, no change event); seq 41-43 focus SELECT -> SPAN 'Sentinel B', parkB why=closed at t=181572 (the :open true->false poll); seq 45 keydown Tab target SPAN 'Sentinel B'; seq 47 focusin TEXTAREA 'After B'.
    Step 6: seq 50-54 tap Menu B (touch); seq 56 openB true; seq 57-58 input/change custard; seq 60-61 focus -> Sentinel B, parkB why=change; seq 63 keydown Tab target SPAN 'Sentinel B'; seq 65 focusin TEXTAREA 'After B'.
  implication: "H-SL CONFIRMED as an observation: on iPadOS 27.2 Safari a hardware Tab pressed while a <select> is the focused element never reaches the page (no keydown, window blur, focus leaves the page), by both paths (after a dismissal and after a pick), exactly like <input>. Candidate B is what it seemed, by both paths: the :open true->false signal fires on the device for a dismissal (Command-period, no change event) and parks focus; change parks it after a pick; the Tab from the parked tabindex -1 span reaches WebCore (keydown on the span) and lands on the next field. Also learned: the iPad opens the list by itself when the select is reached by Tab (steps 2 and 5), and :open is supported on Safari 27.2. The UIKit mechanism (singleLineDocument trait) remains inferred from source; the observed behaviour is what the fix relies on."

- timestamp: 2026-11-27T21:37:05Z
  checked: "The fix (commit d2a2e862): app/src/ui/Select.jsx and the four call sites, app.css ring rule, tabindex-scan.test.js, controls.test.jsx, binder.test.js. npm test; npm run build; manual mutants at each fix site; Playwright walks of the built app on 4173 (scratchpad/walk/walk.mjs, steps.mjs, arrows.mjs, look.mjs)."
  found: |
    npm test: 138 files, 4705 tests pass. Build clean; a rebuild from the committed tree gives the same asset hashes as the walked build.
    Manual mutants (Stryker not configured), each killed by the driving test: drop the park on change -> 'on the iPad, a pick ... moves focus to the stop' fails; drop the park on the :open close -> 'the list closing without a pick moves focus to the stop' fails; drop the Shift+Tab tabIndex -1 -> the Shift+Tab test fails; widen the gate to maxTouchPoints >= 0 -> 'a Mac ... is not the iPad' fails. A raw <select> put back in CreationSetup.jsx fails both real-tree scan tests ('raw <select> outside the shared controls', '<select> lacks tabIndex={0}').
    walk.mjs, iPad signature, all four menus (Style, picker Category, Ingredients Category, Cite a batch): WebKit 60/60 and Chromium (system Chrome) 60/60 checks pass: Tab in reaches the menu; a list close without a pick parks focus on the stop; the menu wears a solid 2px ring meanwhile and loses it when focus moves on; Tab from the stop reaches the next control (Serving temperature / first ingredient row / Cancel; Clear filters after a category pick); Shift+Tab from the stop reaches the control before the menu (Add step or Clear, Name, Why) and the select's tabindex is back to 0 after; a pick parks and reaches the app (value set, Clear/Clear filters appear).
    walk.mjs, desktop (no iPad signature): WebKit 40/40 and Chromium 40/40: the stop never takes focus; Tab order prev -> menu -> next and back unchanged; the menu shows the :focus-visible ring on Tab arrival; a pick leaves focus on the menu. arrows.mjs: on macOS both engines open the native list on ArrowDown/Space (value unchanged, as before); type-ahead 'fr' picks Fruit with focus kept on the menu and the list filtered.
    look.mjs: the stop is position absolute, 1x1, clip-path inset(50%); screenshots show the parked Style ring identical to the textarea's ring, nothing else moved.
  implication: "The app's code path does what probe B did, in both engines, and changes nothing off the iPad. What only the device can show: the Tab and Shift+Tab from the stop in the real app, the :open close firing after Command-period there, whether Shift-Tab onto a menu opens its list, and VoiceOver with the aria-hidden stop."

- timestamp: 2026-11-28T15:48:02Z
  checked: "Device check round 2 (checkpoint_round_2): Mark's iPad, Safari, Magic Keyboard, Full Keyboard Access off, the production build of d2a2e862 on his preview at 4173. Groups A (Style), B (Category in the ingredient picker), C (Category in Ingredients), D (From batch in Next version). Answer relayed by the orchestrator. Close-out re-run on main at d2a2e862: app/src/ui/controls.test.jsx and app/src/ui/tabindex-scan.test.js, 59 tests pass."
  found: "All pass, in every group, including the Shift-Tab onto a menu steps (A5, A8). Tab from each menu reaches the next control in the real app on the device, after a pick and after a dismissal. During the check Mark also reported an unrelated defect: the From batch menu has square corners where other fields are rounded. It is out of scope for this session and is filed as its own bug row; not investigated here."
  implication: "Confirmed fixed on the device. The falsification test (Tab still lost in the real app after a pick or a Command-period dismissal) did not occur. Not covered by the device check: VoiceOver with the aria-hidden stop, a trackpad click on the iPad, and the iPad gate's user-agent signature on a later iPadOS."

## Resolution

root_cause: "On iPadOS 27.2 Safari a hardware Tab pressed while a native <select> has DOM focus never reaches the page (no keydown, window blur, focus leaves the page) - the same loss as from every <input>; AND on the iPad the select keeps DOM focus after its list closes, by a pick or a dismissal. So every Tab from an app menu was lost. Device log 1: seq 15 and seq 26 (window blur, active SELECT, no keydown Tab) vs seq 45/47 and 63/65 (keydown Tab on the parked span, focus on the next field)."
fix: "app/src/ui/Select.jsx, the one shared select (tabIndex={0} after the spread, like Button/Checkbox/Radio), renders the select and a hidden aria-hidden tabindex -1 stop right after it. On the iPad only (iPad UA, or Macintosh UA with maxTouchPoints > 1), when the list closes (change, or :open going true->false, checked every 100 ms while the select has focus), focus moves to the stop; Tab from there reaches the page and goes to the next control; Shift+Tab from the stop drops the select out of the Tab order for that one key so the browser's step back lands on the control before it. app.css rings the select while the stop has focus (select:has(+ .select-stop:focus), plain :focus). The four menus (CreationSetup Style, VersionRow Cite a batch, IngredientsPlace and IngredientPicker Category) render through it; tabindex-scan.test.js covers select and fails on a raw <select> outside Select.jsx."
oracle_type: "derived - contract: on the iPad, focus is not on a <select> once its list has closed, and Tab/Shift+Tab from that state go to the next/previous control; off the iPad nothing moves. Boundary neighbours tested: dismissal without a pick, a pick, Shift+Tab, Tab, change while focus is elsewhere, a Mac UA with zero touch points, blur and unmount stop the check."
verification:
  target_test: { result: pass, tests: "app/src/ui/controls.test.jsx Select (11 tests); app/src/ui/tabindex-scan.test.js (34 tests)" }
  mutation_check: { result: pass, reason_if_skipped: "Stryker not configured; four manual mutants seeded at the fix sites plus a raw <select> in CreationSetup.jsx", mutant_killed: true }
  no_op_deletion: { result: pass, deletion_justified_by_rca: true, note: "Deletions are the call sites' own tabIndex={0} (now carried by Select) and the two comments saying the scan cannot see a select (no longer true)." }
  adjacent_tests: { result: pass, suites_run: ["npm --prefix app test: 138 files, 4705 tests"] }
  revert_and_reconfirm: { result: pass_on_device_mechanism, bug_returned_on_revert: true, fixed_on_reapply: true, note: "The device A/B on the bare page is the revert pair (A = no move: Tab lost; B = move: Tab works). Locally, removing each move restores the 'select stays focused' state in the tests. The in-app device confirmation is the pending human-verify." }
  engines: "Playwright WebKit 26.6 and system Chrome via Playwright, built app on 4173, 1366 wide, iPad signature and desktop."
  device: "verified - Mark, 2026-11-28, iPad Safari with Magic Keyboard (Full Keyboard Access off), production build of d2a2e862: checkpoint_round_2 Groups A-D all pass, including Shift-Tab onto a menu (A5, A8)."
  guardrail_verdict: accepted
files_changed:
  - app/src/ui/Select.jsx
  - app/src/ui/CreationSetup.jsx
  - app/src/ui/VersionRow.jsx
  - app/src/ui/IngredientsPlace.jsx
  - app/src/ui/IngredientPicker.jsx
  - app/src/styles/app.css
  - app/src/styles/binder.test.js
  - app/src/ui/tabindex-scan.test.js
  - app/src/ui/controls.test.jsx

## Prevention

five_whys:
  environment: "Why was the Tab lost? iPadOS 27 Safari takes a hardware Tab from the page whenever a single-line control has focus, and WebKit counts a <select> as single-line. Why was that not known for the menus? The 2026-11-01 finding (ipad-magic-keyboard-tab-create) was measured on <input> only, and the engineering note recorded the selects as never measured on WebKit. Why were they never measured? The rule 'Tab-walk every new native control on the iPad' fires when a control is new; the four menus predated it, and no device Tab walk had reached Setup's Style menu before check-p12-ipad-steps-move-tab-keys."
  code: "Why did the select keep focus after its list closed? On a non-small screen WebKit's accessoryDone does not blur the select, so focus stays on it after a pick or a dismissal. Why did the app not move it? The menus were four raw <select> elements at four call sites with no shared component, and the Tab-stop scan could not see a select, so there was no single place for a platform workaround and no test that would notice a fifth raw select."
why_not_caught: "No gate existed for this class. The unit suite runs under jsdom and node, and neither desktop Playwright WebKit nor the iOS Simulator has the iPadOS hardware-keyboard path, so no local test can show a Tab the page never receives. The tabindex scan did not cover <select>. The only gate that can catch it is a device Tab walk, and that is what caught it (check-p12-ipad-steps-move-tab-keys, step 6)."
recurrence_guard: "app/src/ui/Select.jsx is the one select; app/src/ui/tabindex-scan.test.js 'raw buttons, checkboxes, radios and selects appear only in Button.jsx, Checkbox.jsx, Radio.jsx, Select.jsx and the one allowlisted rule' fails on any raw <select> outside it; app/src/ui/controls.test.jsx describe 'Select' holds the iPad contract (a pick, and the list closing without a pick, move focus to the stop; Shift+Tab; a Mac is not the iPad; the check stops on blur and unmount). Both files pass on main at d2a2e862 (59 tests). The behaviour itself is proven only on the device: Tab-walk every new native control on the iPad."
