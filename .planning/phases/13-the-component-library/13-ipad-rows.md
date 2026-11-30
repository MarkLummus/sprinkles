# Phase 13 iPad check rows (13-10, D-03)

Two check rows for Mark's List. The orchestrator writes them (it holds ArtifactData; the executor does not),
one at a time, reading every timestamp from the clock just before each write, and reads each back. Row text
is data. They are device checks: Playwright WebKit on a Mac cannot stand in for the iPad's own Tab behaviour
or for a finger's pressed look, so nothing here is device-verified until Mark passes both rows.

Every numbered step below was walked in Playwright WebKit at 1366 by 1024 with a coarse pointer, on the
production build, by `13-tab-walk.mjs` before hand-over (arrival, tab, choice, clear, notice; the walk prints
`WALK PASS 7 steps`). Row 2's first four steps are the one exception to "walked": a finger held on a control
cannot be made in WebKit on a Mac, so the walk holds the mouse down on the same four controls and reads the
pressed look from it (Filled rgb(20, 117, 221) to rgb(17, 99, 188), Outline white to rgb(243, 244, 242), the
Word's underline 1px to 2px, the Bar status item clear to rgb(214, 218, 215)); whether `:active` shows under
a finger on the iPad is the flagged assumption A12, and a failure is fixed in `base.css` alone.

Fields common to both rows: kind `check`, owner `mark`, needs `hands`, status `open`, addedBy `claude`,
phase `13`, where `{ label: "Sprinkles on the iPad (Safari, landscape), the /components page, served from the production build" }`.

## Row 1

- id: check-p13-components-tab-walk
- kind: check
- owner: mark
- needs: hands
- status: open
- addedBy: claude
- phase: "13"
- title: Tab reaches every control on /components with a rounded ring, and the last link has a square one
- where: { label: "Sprinkles on the iPad (Safari, landscape), the /components page, served from the production build" }
- source: check-p13-components-taps (row 2 of this check); 13-CONTEXT D-03 and D-18; sketch 018 CONTRACT section 4
- detail:

```
On the Mac, in the repo, run `npm --prefix app run build && npm --prefix app run preview -- --host`, and open the address it prints with /components added in Safari on the iPad, in landscape.
The Magic Keyboard is attached. Full Keyboard Access stays off: tap the page first, then use Tab.
Do not touch the page before step 1. Only the controls tagged Live are Tab stops; the pictures above them are not.
1. Look at the page title just after it opens. Expect: a dark ring with rounded corners round "Components".
2. Tap the title "Components" once, then press Tab. Expect: a rounded ring on the first Send now, a blue button.
3. Keep pressing Tab until the ring is on Sign out, which is 15 stops from the title. Expect: every ring is rounded, in page order, none skipped (four Send now, Clear, four links, three status items, Move focus to the heading, Send now, Sign out).
4. Press Return on Sign out. Expect: a choice opens under it and a ring is on its question, "Keep this device's copy?".
5. Press Tab. Expect: a rounded ring on Cancel.
6. Press Return. Expect: the choice closes and the ring is back on Sign out.
7. Press Tab twice, to the Clear on the first row of the list, and press Return. Expect: the row goes and the ring is on the link of the row that was second.
8. Press Tab until the ring is on the Clear of the last row, and press Return. Expect: the row goes and the ring is on the link of the row above it.
9. Press Tab and then Return, again and again, until no row is left. Expect: the ring ends on the "Entry row" heading above the list.
10. Keep pressing Tab to the last stop on the page, the link "Back to the recipe list". Expect: its ring has square corners, the one ring on the page that does.
Pass: every step reads as written. On a fail, say which step and what you saw.
```

## Row 2

- id: check-p13-components-taps
- kind: check
- owner: mark
- needs: hands
- status: open
- addedBy: claude
- phase: "13"
- title: A finger on a button, a word or a status item shows the pressed look, and a tap beside Clear still clears
- where: { label: "Sprinkles on the iPad (Safari, landscape), the /components page, served from the production build" }
- source: check-p13-components-tab-walk (row 1 of this check); 13-CONTEXT D-03; sketch 018 CONTRACT sections 2 and 3; flagged assumption A12
- detail:

```
On the Mac, in the repo, run `npm --prefix app run build && npm --prefix app run preview -- --host`, and open the address it prints with /components added in Safari on the iPad, in landscape.
Fingers only; the keyboard is not needed. Only the controls tagged Live react; the pictures above them are not touchable.
1. Under "Button · Filled", put a finger on the Send now tagged Live and keep it there for a second. Expect: the button goes a darker blue while the finger is down.
2. Under "Button · Outline", do the same on the Send now tagged Live. Expect: it fills light grey while the finger is down.
3. Under "Button · Word, and Link · Standalone: one drawing", do the same on Clear tagged Live. Expect: its underline goes thicker while the finger is down.
4. Under "Bar status item, with its five Status marks", do the same on the item tagged Live waiting. Expect: it fills grey while the finger is down.
5. Scroll to the list under "Entry row" and tap just above the word Clear on the first row, closer than half the word's height, without touching the word. Expect: the first row goes.
6. Tap just below the word Clear on the new first row, closer than half the word's height. Expect: that row goes too.
7. Scroll to "Page notice · as built" and tap "Show the notice". Expect: a card saying "Batch saved." appears at the foot of the window and goes by itself after about five seconds.
Pass: every step reads as written. On a fail, say which step and what you saw.
```
