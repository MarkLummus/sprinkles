# Sid, 2026-12-07 (Phase 15; Mark's answer on decide-update-says-why-it-did-not-update, option say-why: "a short line by the bar when Update cannot go ahead"). One board on the
# canvas page "v2.1 round 3: offline shell", 1366 only, beside the approved four (p15.py). NOT APPROVED: Mark approves its words on a look row before anything is built.
#   R3_UpdateWhy  The case Bishop reached for the state machine audit's claim 1 (.planning/state-machines/2026-12-07-audit.md; 15-REVIEW.md IN-01): a version's Edit open in tab 1,
#                 the same version's Next version typed in tab 2, then tab 1 typed in and Update pressed. Tab 1's kept-draft write is refused, so Update does not reload. Drawn: tab 1
#                 after the press, with the line in the page notice; the press step by step; tab 2 as it stands; the notes.
# As built: p15why-capture.mjs walks those steps on a scratch build of main (WebKit, 1366, coarse), confirms the refusal in the drafts store, and presses Import in tab 1's bar so the
# build puts its own page notice in its own place; this file swaps only the notice's words, and adds Update to the bar with the built Bar button's markup (a plain static server
# takes no new build, so the build does not offer Update there).
#   node p15why-capture.mjs <dist> <commit> ; python3 p15why.py measure <out> ; node p15why-measure.mjs <out> ; python3 p15why.py <canvas.json read from the artifact root> <out>
# Nothing is snapshotted into .planning/sketches/020-offline-shell/ until Mark approves (as for the round's four boards).
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import p15
from cssscope import TOK, resolve_media
import printstart
WHY = json.load(open(HERE + '/p15why-capture.json'))
PM = json.load(open(HERE + '/p15why-measure.json')) if os.path.exists(HERE + '/p15why-measure.json') else {}
KEY = 'R3_UpdateWhy'
TITLE = 'v2.1 round 3 · Update cannot go ahead: the line that says why · 1366 (for Mark\'s look)'
assert len(TITLE) < 120

# ---- the words (proposed; Mark approves them on the look row) ---------------------------------------------------------------------------------------------------------------------------
# The cause, then what to do, in the shape the app already uses when a bar tool does not act (Import on this page: "Save or cancel your changes before importing.") and when a
# save is held by another tab (EDIT_DRAFT_HELD: "This version has a Next version or a batch open in another tab. Close it there, then save."). "Save or cancel", not "Close":
# closing the other tab leaves its kept draft in the store, so Update would still not go ahead.
LINE = 'This version is open in another tab. Save or cancel it there before updating.'
IMPORT_WORDS = 'Save or cancel your changes before importing.'

def css():
    p15.CAP = WHY                    # the build's stylesheet as this capture took it (main at WHY['commit']), media resolved for 1366 with a coarse pointer and scoped to .asb
    return resolve_media(TOK, 1366, True) + p15.app_css() + p15.NOTE + '[hidden]{display:none !important}'

BTN = lambda busy=False: p15.update_btn(busy=busy)      # the built BarButton's markup (app/src/ui/library/BarButton.jsx), word "Update", busy "Updating"
def head(src, btn):
    h = WHY[src]['html']; i = h.index('<div class="shell__tools">') + len('<div class="shell__tools">')
    return h[:i] + btn + h[i:]
def edit_main(words=LINE, mark=True):
    m = WHY['editMain']['html']; old = f'<p class="page-status" role="status" aria-live="polite">{IMPORT_WORDS}</p>'
    assert old in m, 'the page notice is not where the capture left it'
    cls = 'page-status lb-new' if mark else 'page-status'
    return m.replace(old, f'<p class="{cls}" role="status" aria-live="polite">{words}</p>')
def edit_quiet():
    return WHY['editMain']['html'].replace(f'>{IMPORT_WORDS}</p>', '></p>')

def both(path, fmt='%s'):
    p15.PM = PM; return p15.both(path, fmt)

def build():
    sec, box, window, strip, board = p15.sec, p15.box, p15.window, p15.strip, p15.board
    tab1 = sec('Tab 1, after Update was pressed: Edit, still open',
               'Vanilla bean, version 1, in Edit, with "%s" typed in Recipe description. Update was pressed; Update could not write the kept draft, so it did not reload, and the line says why at the foot of the window, in the page notice. Update stands as before, ready for the next press. Framed in purple: the one new thing.' % 'Less sugar, more vanilla.',
               f'<div class="lb-stage--bleed">{window(head("editHead", BTN()), edit_main(), 0, 1024, "tab1")}</div>')
    press = sec('The press, step by step',
                'In the bar, as built. Nothing else on the page moves.',
                f'<div class="lb-stage--bleed" style="margin-top:20px">{strip(head("editHead", BTN()), "s1")}</div>',
                '<p style="margin:6px 0 0;font:600 11px/15px var(--face-grotesk);color:#7a2e8e">1 · Update offered ("Update ready." was said once when it appeared)</p>',
                f'<div class="lb-stage--bleed" style="margin-top:28px">{strip(head("editHead", BTN(True)), "s2")}</div>',
                '<p style="margin:6px 0 0;font:600 11px/15px var(--face-grotesk);color:#7a2e8e">2 · Pressed: "Updating", the pressed look held, while it tries to write the kept draft (about 300 ms in Bishop\'s run)</p>',
                f'<div class="lb-stage--bleed" style="margin-top:28px">{strip(head("editHead", BTN()), "s3")}</div>',
                '<p style="margin:6px 0 0;font:600 11px/15px var(--face-grotesk);color:#7a2e8e">3 · The write was refused: "Update" again, and the line at the foot of the window, as drawn above. Today step 3 has no line.</p>')
    tab2 = sec('Tab 2, as it stands: what holds the version',
               'The same version in a second tab, Next version open with "%s" typed in Why. Its kept draft is the version\'s one draft, so tab 1\'s draft cannot be written while it stands. Save or Cancel here clears it; closing this tab does not (the draft is kept for the next open; measured). Update is offered here too, as in every tab; nothing on this tab changes.' % 'Try honey for half the sugar.',
               f'<div class="lb-stage--bleed">{window(head("penHead", BTN()), WHY["penMain"]["html"], WHY["penScroll"]["y"], 1024, "tab2")}</div>')
    notes = sec('Notes', 'The words, when they show, and what was measured.',
                box('The line (proposed, for Mark\'s look)', [
                    '<b>"%s"</b>' % LINE,
                    'The cause, then what to do, in the shape the app already uses: Import on this page says "%s"; a refused Save of this Edit says "This version has a Next version or a batch open in another tab. Close it there, then save." It says "Save or cancel", not "Close": closing the other tab keeps its draft, and Update would still not go ahead.' % IMPORT_WORDS,
                    'It does not say the changes are safe. Nothing is lost, but the typing is on this page only until the draft can be written.']),
                box('Where and how', [
                    'In the page notice: the card at the foot of the window where a bar tool already says why it did not act (Import, above). Same card, same place, gone after 5 seconds as Import\'s is. Pressing Update again while tab 2 still holds the version shows it again.',
                    'Not inside the bar: the bar\'s layout is not redrawn here (the bar between 724 and 775 is Phase 17\'s decision), and a line hung under the bar would be a new library piece.',
                    'A screen reader hears it: the notice is a polite status region (<code>role="status"</code>, <code>aria-live="polite"</code>, read from the build). Only the line is said after the press. "Update ready." is not said a second time when the button returns from Updating; today the hidden region empties while Updating and fills again, which would say it again (read from Shell.jsx, not measured).',
                    'Once tab 2 saves or cancels, the next press goes ahead: the draft is written, the page reloads, and the pen comes back with "Draft kept. Cancel discards it.", as approved on R3_Offer.',
                    'Below 724 there is no Update (D-16), so there is no line.']),
                box('When it shows, and when it does not', [
                    'It shows when Update stops because a kept draft\'s write was refused while another tab holds a draft of the same version: Edit here and Next version or a batch pen there (drawn; reached in WebKit by the capture for this board, the drafts store holding tab 2\'s plan draft and none of tab 1\'s words: %s; and by Bishop in WebKit and Chrome). The reverse, a pen here and Edit there, is the same refusal in <code>saveDraft</code>, read from the code, not walked.' % ('refused' if WHY['refusal']['refused'] else 'NOT REFUSED'),
                    'If tab 2 is closed instead, its draft stays and the line still shows, though no tab has the version open (measured, WebKit, 2026-12-07: tab 2 closed, tab 1 typed again, the store still held only tab 2\'s draft). Opening the version again brings the pen back with "Draft kept. Cancel discards it."; Cancel there let tab 1\'s draft be written (measured). The words are not quite true in that case; "open in another tab" is kept because it is true in the usual one and matches the approved Edit line.',
                    'Found in the code, not walked, and not given this line: a new recipe already saved from another tab while this tab still has it open (its draft is refused, but there is nothing left to save or cancel there); a write that fails outright, such as a storage error; and a takeover slower than 10 seconds (<code>timeout</code>). The words above do not fit them. They stay silent as built unless one is reached.']),
                box('Measured (the board as a plain page, 1366, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'The notice with the line: %s; %s; centred in the window: %s; its foot %s above the window\'s foot, as the build puts Import\'s (%s by %s, %spx above the foot, WebKit, the build).' % (both('tab1.box'), both('tab1.lines'), both('tab1.centre'), both('tab1.foot', '%spx'), round(WHY['notice']['w'], 1), round(WHY['notice']['h'], 1), WHY['notice']['bottomGap']),
                    'Its type: %s; the card\'s colours are the notice\'s own, no new value.' % both('tab1.font'),
                    'Update in the bar: %s, as measured on R3_Offer. Busy, "Updating": %s, grown to the left with its right edge kept: %s. Back at rest after the refused write, the same box as before the press: %s.' % (both('press.box'), both('press.busy'), both('press.rightEdge'), both('press.back')),
                    'Not verified: nothing on the iPad; no new build was taken (the board adds Update with the built markup); no screen reader run.']))
    sub = ('Phase 15, drawn 2026-12-07 for Mark\'s look, after his answer on decide-update-says-why-it-did-not-update ("Say why"). 1366 only. Not approved. The pages are the build\'s own markup and CSS (a scratch build of main at %s, Playwright WebKit, coarse pointer), walked into the case where Update cannot go ahead; the one new thing is the line, framed in purple. Purple words are notes and are not in the app.' % WHY['commit'])
    return board('When Update cannot go ahead', sub, tab1, press, tab2, notes)

def build_board(out, plain=False):
    c = css(); b = build(); h = max(int(PM.get(e, {}).get('height', 3000)) for e in ('webkit', 'chromium'))
    if plain:
        c = c.replace(p15.CAVEAT_BLOB, p15.CAVEAT_LOCAL)
        open(f'{out}/measure-{KEY}.html', 'w').write(f'<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0}}{c}</style></head><body>{b}</body></html>')
    else:
        assert h <= p15.CAP_H, h; open(f'{out}/project/{KEY}.dc.html', 'w').write(printstart.board(TITLE, b, 1366, h, c))
    return (1366, h)

if __name__ == '__main__':
    out = sys.argv[2]; os.makedirs(out + '/project', exist_ok=True)
    if sys.argv[1] == 'measure': print(build_board(out, plain=True))
    else:
        cv = json.load(open(sys.argv[1])); w, h = build_board(out); B = cv['boards']
        page = next(p['id'] for p in cv['pages'] if p['name'] == p15.PAGE_NAME)
        fn = KEY + '.dc.html'
        if fn not in B:      # beside the round's last board, R3_Home, wherever Mark has put it
            home = B['R3_Home.dc.html']; B[fn] = dict(page=page, x=home['x'] + home['w'] + 240, y=home.get('y', 0))
        B[fn] = {**B[fn], 'w': w, 'h': h, 'title': TITLE}
        if fn not in cv['order']: cv['order'].append(fn)
        json.dump(cv, open(out + '/project/canvas.json', 'w'), indent=1, ensure_ascii=False); print(page, fn, (w, h))
