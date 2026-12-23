# Sid, 2026-12-12 (v2.1 design round 4, Phases 16 to 18; ROADMAP "The design gate", round 4). Boards on the canvas page "v2.1 round 4: sync in the bar", 1366 only.
# NOT APPROVED: Mark's look and picks on Mark's List. Part A (Phase 16) is drawn first and goes to Mark first; Part B (Phases 17 and 18) follows on the same page.
#   Part A
#   R4_Place    Where the sync state lives in the bar: A, first in the tools, left of Update (where R3_Offer drew its placeholder); B, beside the wordmark. For Mark's pick.
#   R4_States   The Bar status item in its five states (SYNC-05), in place A, with Update beside it; what the bar says when two hold; its words and what is announced.
#   R4_Copy     "Getting your copy" and its ready end (SYNC-01, SYNC-02), with the stop and the case where this device's Sprinkles is too old to take the copy (STORE-04).
#               Redrawn 2026-12-13 for 16-CONTEXT D-14 (Mark's answer): no Places in the bar while the panel stands, the wordmark plain text in its built place.
#   R4_Behind   The "update the app" message (STORE-04), drawn against round 3's Update offer: the bar, the page it leads to, and what a Save does (two answers, for Mark's pick).
#               Added 2026-12-14 (Mark's answer on decide-this-device-not-behind, "Show the ordinary-day State block now"): one section, what This device shows today on a device
#               that is not behind, before Phase 17 builds sending. Redrawn 2026-12-15 with Mark's pick of that day on decide-this-device-now-line, "Nothing to send.": the two
#               lines not chosen are gone, and the waiting block he left as drawn stands. Nothing else on the board changed.
#   R4_Library  The one library gap Part A meets: a Reading layout page with no date line (the page the status item leads to). Proposed sketch 018 decision 44.
#   Part B (P16_PART=B, or all)
#   R4_Page     The page the status item leads to: Send now in the State block (SYNC-04), Sign in again (SIGN-04), To look at with a record set aside (SYNC-08) and a copy kept
#               (CLASH-02, CLASH-03), and the Sign-in section.
#   R4_Notices  The page updated from another device (SYNC-06), with and without a pen open, and a copy kept told on the page it concerns (CLASH-02); no new screen.
#   R4_Narrow   The bar from 724 to 1099 wide holding Update and the status item: as it would stand with no change, and the ways the tools can give way, for Mark's pick.
#               Mark chose C on 2026-12-13 (decide-p17-bar-724-to-1099, tools-menu). p16c.py now draws R4_Narrow with C, with the library's Bar list (R4_ToolsList); this file no
#               longer writes it, and build_narrow stays as the record of the board he picked from (served at canvas version 1797128168-c59d).
#   R4_SignOut  Sign out with its warning and its keep-or-remove choice, as the library's In-place choice (SIGN-05), and what the device shows after.
# As built: p16-capture.mjs captures the shell bar, Home and a recipe page (nothing open, and the batch pen open and typed in) and the build's one stylesheet from a scratch build
# of main (WebKit, 1366, coarse); this file draws with that stylesheet (the library's CSS is in it since Phase 13, the Bar button's since Phase 15), media resolved for 1366 with a
# coarse pointer and scoped to .asb. The library pieces are written in the markup the built components write (app/src/ui/library/*.jsx).
#   node p16-capture.mjs <dist> <commit> ; python3 p16.py measure <out> ; node p16-measure.mjs <out> ; python3 p16.py <canvas.json read from the artifact root> <out>
# Nothing is snapshotted into .planning/sketches/ until Mark approves.
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import p15
from cssscope import TOK, resolve_media, scope_css
import printstart
CAP = json.load(open(HERE + '/p16-capture.json'))
PM = json.load(open(HERE + '/p16-measure.json')) if os.path.exists(HERE + '/p16-measure.json') else {}
p15.CAP = CAP
CAP_H = 8000
PAGE_NAME = 'v2.1 round 4: sync in the bar'
COMMIT = CAP.get('commit')
PART = os.environ.get('P16_PART', 'all')

# ---- the board's own notes (purple, not the app), as round 3 drew them, and a few of this round's --------------------------------------------------------------------------------------
NOTE4 = '''
.lb-cap{margin:6px 0 0;font:600 11px/15px var(--face-grotesk);color:#7a2e8e}
.lb-opt{display:inline-block;margin:0 0 4px;padding:2px 8px;border-radius:4px;background:#7a2e8e;color:#fff;font:700 12px/16px var(--face-grotesk)}
.lb-rec{display:inline-block;margin-left:8px;padding:1px 6px;border:1px solid #7a2e8e;border-radius:4px;color:#7a2e8e;font:700 11px/15px var(--face-grotesk)}
.lb-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.lb-tbl{border-collapse:collapse;margin-top:6px;font:400 13px/18px var(--face-grotesk);color:#141414}
.lb-tbl th,.lb-tbl td{text-align:left;vertical-align:top;padding:5px 14px 5px 0;border-bottom:1px solid #e3e5e3}
.lb-tbl th{font-weight:700;color:#7a2e8e}
.lb-narrow{position:relative;overflow:hidden;border-right:1px dashed #7a2e8e}
.lb-over{box-shadow:0 0 0 2px #b4005a}
.lb-pane{box-sizing:border-box;width:1366px;background:#fff}
.lb-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
'''
# A drawing aid, not the app: the tools' words hidden for option boards (kept for screen readers).
def css():
    return resolve_media(TOK, 1366, True) + p15.app_css() + p15.NOTE + NOTE4 + scope_css(resolve_media(OPT_CSS + LIB44_CSS, 1366, True), '.asb') + '[hidden]{display:none !important}'

# ---- the library's markup, as the built components write it -------------------------------------------------------------------------------------------------------------------------
SHAPES = {'up-to-date': '<path d="M5 12.5l4.5 4.5L19 7.5"></path>', 'waiting': '<circle cx="12" cy="12" r="7"></circle>',
          'sending': '<path d="M12 20V5"></path><path d="M6 11l6-6 6 6"></path>', 'offline': '<circle cx="12" cy="12" r="7"></circle><line x1="7.05" y1="7.05" x2="16.95" y2="16.95"></line>',
          'attention': '<path d="M12 4.5v10"></path><circle cx="12" cy="19" r="1.2"></circle>'}
def mark(kind, lead=False): return f'<svg class="{"sc-state__mark" if lead else "sc-mark"}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">{SHAPES[kind]}</svg>'
PAGE_HREF = '/this-device'
def status(words, state, st=None, current=False, extra=''):
    s = f' data-state="{st}"' if st else ''; c = ' aria-current="page"' if current else ''
    return f'<a tabindex="0" class="sc-ring sc-status{extra}" href="{PAGE_HREF}" data-status="{state}"{c}{s}>{mark(state)}{words}</a>'
def btn(words, variant='filled', busy=False, st=None):
    cls = {'filled': 'sc-ring sc-btn', 'outline': 'sc-ring sc-btn sc-btn--outline', 'word': 'sc-ring sc-link sc-link--word'}[variant]
    b = ' aria-busy="true" data-busy=""' if busy else ''; s = f' data-state="{st}"' if st else ''
    return f'<button type="button" class="{cls}" tabindex="0"{b}{s}>{words}</button>'
def link(words, href='#', st=None): s = f' data-state="{st}"' if st else ''; return f'<a data-look="app" class="sc-ring sc-link" tabindex="0" href="{href}"{s}>{words}</a>'
def h1(words, focus=False): return f'<h1 class="sc-h1" tabindex="-1"{p15.FOCUS_ATTR if focus else ""}>{words}</h1>'
def body(words, quiet=False): return f'<p class="sc-body{" sc-body--quiet" if quiet else ""}">{words}</p>'
def state_block(kind, lead, detail, result=None, action='', focus=False):
    r = f'<p class="sc-result">{result}</p>' if result else ''
    return (f'<section class="sc-state">{mark(kind, True)}<div class="sc-state__words"><h2 class="sc-lead" tabindex="-1"{p15.FOCUS_ATTR if focus else ""}>{lead}</h2>'
            f'{body(detail) if detail is not None else ""}{r}</div>{action}</section>')
def panel(title, words, count=None, actions=None, focus=False):
    c = f'<p class="sc-count">{count}</p>' if count else ''; a = f'<div class="sc-acts">{actions}</div>' if actions else ''
    return f'<div class="sc-panel">{h1(title, focus)}{body(words)}{c}{a}</div>'
def section(title, *parts): return f'<div class="sc-section"><h2 class="sc-h2" tabindex="-1">{title}</h2>{"".join(parts)}</div>'
def entries(*rows): return '<ul class="sc-entries">' + ''.join(rows) + '</ul>'
def entry(what, happened, acts=''):
    a = f'<span class="sc-entry__acts">{acts}</span>' if acts else ''
    return f'<li class="sc-entry"><div><p class="sc-entry__what">{what}</p>{body(happened, True)}</div>{a}</li>'
def choice(question, warnings, buttons, focus=True):
    w = ''.join(f'<p class="sc-choice__warn">{mark(k)}<span>{t}</span></p>' for k, t in warnings)
    return f'<div class="sc-choice"><h3 class="sc-h3" tabindex="-1"{p15.FOCUS_ATTR if focus else ""}>{question}</h3>{w}<div class="sc-acts">{buttons}</div></div>'
UPDATE = p15.update_btn
def reading(*parts, dated=None):
    """The library's Reading layout as the device page uses it: the Page title and no date line (proposed decision 44, R4_Library). dated draws the layout as built, with a date."""
    d = f'<p class="sc-date">{dated}</p>' if dated is not None else ''
    return f'<div class="sc-read{"" if dated is not None else " sc-read--undated"}">{parts[0]}{d}{"".join(parts[1:])}</div>'

# ---- the bar ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
NOPLACES_CSS = '.asb .shell__lead--no-places{padding-inline-start:var(--touch-min);min-height:var(--touch-min)}'   # D-14: Places' seat kept empty, so the wordmark does not move (R4_Copy and R4_CopyMore only)
def head(st=None, upd=None, src='head', place='A', tools=True, places=True):
    """The built bar. st = (words, state[, data-state]) puts the Bar status item in: place A first in the tools (left of Update), place B at the end of the wordmark group.
    upd: None leaves Update out; 'rest' or 'busy' draws it. tools=False leaves Search, Import and Export (and the status item) out, as Getting your copy does."""
    h = CAP[src]['html']
    if not places:
        # D-14 (Mark, 2026-12-13): while a panel stands, and on the policy page reached from it, Places is not in the markup and the wordmark is plain text, in its built place.
        i = h.index('<button type="button" class="shell__menu"'); j = h.index('</button>', i) + len('</button>'); a = '<a tabindex="0" href="/" data-discover="true">Sprinkles</a>'
        assert a in h and h.count('<div class="shell__lead">') == 1
        h = (h[:i] + h[j:]).replace(a, 'Sprinkles', 1).replace('<div class="shell__lead">', '<div class="shell__lead shell__lead--no-places">', 1)
    s = status(*st) if st else ''
    u = UPDATE(busy=(upd == 'busy')) if upd else ''
    if not tools:
        i = h.index('<div class="shell__tools">') + len('<div class="shell__tools">'); j = h.index('<input', i)
        return h[:i] + u + h[j:]
    i = h.index('<div class="shell__tools">') + len('<div class="shell__tools">')
    if place == 'A': return h[:i] + s + u + h[i:]
    j = h.index('</div></div><div class="shell__tools">') + len('</div>')
    h = h[:j] + s + h[j:]
    i = h.index('<div class="shell__tools">') + len('<div class="shell__tools">')
    return h[:i] + u + h[i:]
window, strip, shell, sec, box, cell, row, frag, board = p15.window, p15.strip, p15.shell, p15.sec, p15.box, p15.cell, p15.row, p15.frag, p15.board
def opt(t, rec=False, top=16): return f'<div style="margin-top:{top}px"><span class="lb-opt">{t}</span>' + ('<span class="lb-rec">recommended</span>' if rec else '') + '</div>'
def cap(t): return f'<div class="lb-cap">{t}</div>'
def bleed(html, top=16): return f'<div class="lb-stage--bleed" style="margin-top:{top}px">{html}</div>'
def pm(path, fmt='%s', eng='webkit'):
    v = PM.get(eng, {})
    for k in path.split('.'): v = v.get(k, {}) if isinstance(v, dict) else {}
    return 'not yet measured' if v in ({}, None) else fmt % (tuple(v) if isinstance(v, list) else v)
def both(path, fmt='%s'):
    w, c = pm(path, fmt, 'webkit'), pm(path, fmt, 'chromium')
    return w if w == c or c == 'not yet measured' else f'{w} ({c} in Chrome)'
def tbox(title, *html): return f'<div class="lb-box"><h4>{title}</h4>{"".join(html)}</div>'
def tbl(head_, rows): return '<table class="lb-tbl"><tr>' + ''.join(f'<th>{h}</th>' for h in head_) + '</tr>' + ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows) + '</table>'

# ---- the words. Mark's approval of a board approves the words on it, and those are the words that ship. -------------------------------------------------------------------------------
# The bar: one phrase, or two joined by " · ". The second phrase is only ever the waiting count, when the first does not say it. "Update ready" is not a phrase: round 3's Update says it.
BAR = [  # (state, words, when)
    ('up-to-date', 'Up to date', 'Nothing waiting, and the last check went through.'),
    ('waiting', '1 change waiting', 'Online, one saved change not sent yet.'),
    ('waiting', '3 changes waiting', 'The count in full, however many: no "99+".'),
    ('sending', 'Sending', 'A send or a check is running, shown only once it lasts long enough to read (about half a second), so a save does not flicker the bar.'),
    ('offline', 'Offline', 'No connection, nothing waiting.'),
    ('offline', 'Offline · 3 waiting', 'No connection, changes kept here.'),
    ('attention', 'Sign in again', 'The sign-in ran out (SIGN-04). With no connection this cannot be told apart from Offline, so the bar says Offline.'),
    ('attention', 'Sign in again · 3 waiting', ''),
    ('attention', 'Update needed', 'This device\'s Sprinkles is older than the data (STORE-04): drawn on R4_Behind.'),
    ('attention', 'Couldn\'t send · 3 waiting', 'A send failed or was refused for a reason other than the connection; Sprinkles tries again.'),
    ('attention', '1 thing to look at', 'A record set aside, or a copy kept (SYNC-08, CLASH-02, CLASH-03): listed on the page.'),
    ('attention', '3 things to look at · 12 waiting', 'The longest line.'),
]
ORDER = ['Sign in again', 'Update needed', 'Couldn\'t send', 'N things to look at', 'Offline', 'Sending', 'N changes waiting', 'Up to date']
PAGE_TITLE = 'This device'     # working name; Mark picks on decide-p16-device-page-name

# Getting your copy (SYNC-01, SYNC-02): the library's State panel, its words refined from sketch 018's.
COPY_T, COPY_B, COPY_N = 'Getting your copy', 'Copying your recipes, versions and batches to this device. They take the place of what it held before.', '120 of 340'
READY_T, READY_B, READY_GO = 'Ready', 'Your copy is on this device. Sprinkles now works without a connection.', 'Start'
STOP_T, STOP_B, STOP_GO = 'Couldn\'t finish', 'Nothing was changed on this device. Check the connection, then try again.', 'Try again'
OLD_T, OLD_B, OLD_WAIT = 'Update needed', 'This device has an older Sprinkles. Update it, then your copy comes.', 'This device has an older Sprinkles. Update shows in the bar when it is ready, then your copy comes.'
POLICY = 'Privacy and network policy'

# Update needed (STORE-04) on the page the status item leads to. Answer A (recommended): a save still lands here and waits. Answer B: a save waits for Update.
BEHIND_A = 'This device has an older Sprinkles. Changes are saved here and send after you update. You can still read and export.'
BEHIND_B = 'This device has an older Sprinkles. Update it to save changes. You can still read and export.'
BEHIND_WAIT = 'This device has an older Sprinkles. Update shows in the bar when it is ready. You can still read and export.'
SAVE_HELD = 'Update Sprinkles to save. What you typed is kept.'
# 2026-12-14, This device when the device is not behind, before Phase 17. Mark's pick of 2026-12-15 (decide-this-device-now-line): "Nothing to send." under "Up to date", the first
# sentence of R4_Page's Result line "Nothing to send. Checked 14:02."; the waiting line is R4_Page's own. The lines not chosen ("Your copy is on this device.", no line) are not drawn.
NOW_LINE_A = 'Nothing to send.'; NOW_WAITING = 'Saved on this device, not yet sent.'

def build_place():
    up = ('Up to date', 'up-to-date'); lng = ('3 things to look at · 12 waiting', 'attention')
    a = sec('A · First in the tools, left of Update <span class="lb-rec">recommended</span>',
            'Where round 3 drew its placeholder (R3_Offer, approved: "the Bar status item takes its approved place left of Update"). The state stands beside the one action the bar offers for it; it grows to the left, into the bar\'s empty middle, so Update, Search, Import and Export never move.',
            bleed(window(head(up, 'rest'), CAP['homeMain']['html'], 0, 420, 'placeA')), cap('Home · up to date, with Update offered'),
            bleed(strip(head(('3 changes waiting', 'waiting')), 'placeA2'), 28), cap('Changes waiting, no Update'),
            bleed(strip(head(lng, 'rest'), 'placeA3'), 28), cap('The longest line, with Update'))
    b = sec('B · Beside the wordmark',
            'The state stands with the app\'s name, at the left; the right-hand group stays actions only. It grows to the right, into the same empty middle; nothing on the right moves.',
            bleed(window(head(up, 'rest', place='B'), CAP['homeMain']['html'], 0, 420, 'placeB')), cap('Home · up to date, with Update offered'),
            bleed(strip(head(('3 changes waiting', 'waiting'), place='B'), 'placeB2'), 28), cap('Changes waiting, no Update'),
            bleed(strip(head(lng, 'rest', place='B'), 'placeB3'), 28), cap('The longest line, with Update'))
    notes = sec('Notes', 'What is the same either way, what differs, and what was measured.',
                box('The same in A and B', [
                    'The control is the library\'s Bar status item (sketch 018), a link to the page that says everything (R4_Behind, R4_Page). Words first, then the mark\'s shape; needs attention adds the 1px ink outline. No colour.',
                    'Tab order: Places, Sprinkles, the status item, Update (when offered), Search, Import, Export. The page\'s first stop is still Places.',
                    'Not on the printed Sheet: the bar does not print. Below 724 the bar has no tools; the phone is not drawn (phone work is deferred).',
                    'The bar\'s room is the same: the item takes the same width in either place, so the fit from 724 to 1099 (R4_Narrow) does not depend on this choice.']),
                box('What differs', [
                    '<b>A</b> puts the state beside its action: "Update needed" next to Update, and the place R3_Offer already reserved. It reads as one more tool, though it is a link.',
                    '<b>B</b> reads as part of the app\'s name, never as a tool; but the wordmark group is navigation today (Places, Sprinkles), and the item joins it at the group\'s own gap (measured below), where a page name might be looked for.']),
                box('Measured (the board as a plain page, 1366, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'A, up to date: the item %s at x %s; Update %s at x %s; Search, Import and Export at %s.' % (both('placeA.status.wh'), both('placeA.status.x'), both('placeA.update.wh'), both('placeA.update.x'), both('placeA.toolsX')),
                    'B, up to date: the item %s at x %s, its box %s right of the wordmark (the group\'s gap; its mark stands 20 further in, inside its padding); Search, Import and Export at %s.' % (both('placeB.status.wh'), both('placeB.status.x'), both('placeB.fromLead', '%spx'), both('placeB.toolsX')),
                    'The longest line: in A the tools start at x %s, %s clear of the wordmark group; in B the item ends %s before Update.' % (both('placeA3.toolsStart'), both('placeA3.clear', '%spx'), both('placeB3.clear', '%spx')),
                    'As built, Search, Import and Export stand at %s.' % both('asBuilt')]))
    return board('Where the sync state lives in the bar', SUB('Part A, for Mark\'s pick: two places for the Bar status item, each drawn with Update beside it. The pick holds for Phases 16 to 18.'), a, b, notes)

def SUB(what):
    return (f'v2.1 design round 4, drawn 2026-12-12 (Phases 16 to 18). {what} 1366 only. Not approved. The pages are the build\'s own markup and CSS (a scratch build of main at {COMMIT}, Playwright WebKit, '
            'coarse pointer, the seed\'s recipes); the new parts are the library\'s own pieces. Purple words and frames are notes and are not in the app.')

def build_states():
    strips = []
    for i, (state, words, when) in enumerate(BAR):
        upd = 'rest' if words == 'Update needed' else None
        strips.append(bleed(strip(head((words, state), upd), f'st{i}'), 28 if i else 16) + cap(f'{words}{" · with Update" if upd else ""}' + (f': {when}' if when else '')))
    look = sec('Its looks', 'The library\'s states, drawn in the bar. Hover is not drawn: the iPad has no hover.',
               row(cell('Pressed', frag(status('3 changes waiting', 'waiting', 'pressed'))), cell('Focus · ink ring, 10px corner', frag(status('3 changes waiting', 'waiting', 'focus'))),
                   cell('Current · on its own page: 600, the subtle surface', frag(status('Up to date', 'up-to-date', current=True))),
                   cell('Needs attention, focused', frag(status('Sign in again', 'attention', 'focus')))))
    order = sec('When more than one is true', 'The bar says the most pressing one, from the top of this list down; the page under it says them all. A waiting count rides as the second phrase whenever the first does not say it.',
                tbl(['', 'First phrase', 'Second phrase'], [[str(n), w, '· N waiting' if n <= 5 else '—'] for n, w in enumerate(ORDER, 1)]),
                box('One pick for Mark (decide-p17-bar-attention-or-offline)', [
                    '<b>A, recommended:</b> needs attention before Offline, as drawn. "1 thing to look at" asks for the maker; Offline asks for nothing and passes. With no connection, "Sign in again" and "Couldn\'t send" cannot be known, so the bar says Offline then anyway.',
                    '<b>B:</b> Offline before needs attention. The bar always says first whether this device can send right now; "1 thing to look at" waits until the connection returns.']))
    notes = sec('Notes', 'The words, what is said aloud, and what was measured.',
                tbox('The words (they ship with Mark\'s approval)', tbl(['Mark', 'Words', 'When'], [[s.replace('-', ' '), f'"{w}"', wh or '—'] for s, w, wh in BAR])),
                box('Said aloud (the existing announcer, polite; sketch 018 decision 11)', [
                    'The bar\'s words, once, each time the state changes: "3 changes waiting.", "Offline · 3 waiting.", "Sign in again.".',
                    'Not said: "Sending"; and "Up to date" after an ordinary save that went straight through. "Up to date" is said when it follows Offline, needs attention, or a wait the maker could see.',
                    'Needs attention is said once per cause. The link\'s name is the page\'s and the words: "%s, 3 changes waiting".' % PAGE_TITLE]),
                box('Measured (the board as a plain page, 1366, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'Widths of the item: %s.' % '; '.join(f'"{w}" {both(f"st{i}.status.w")}' for i, (_, w, _) in enumerate(BAR)),
                    'Every strip keeps Search, Import and Export where they are built: %s.' % both('statesToolsSame'),
                    'Not verified: nothing on the iPad; no screen reader run; the Tab order with the item in it is not walked (nothing is built).']))
    return board('The sync state in its five states', SUB('Part A, for Mark\'s look: the Bar status item in place A (R4_Place), in each of SYNC-05\'s five states, needs attention with each of its causes.'),
                 sec('In the bar, state by state', 'On Home at 1366. Update is drawn where a state goes with it; otherwise it is not offered.', *strips), look, order, notes)

def copy_win(title, words, count=None, actions=None, upd=None, measure='', focus=True):
    return window(head(upd=upd, tools=False, places=False), f'<main class="shell__main">{panel(title, words, count, actions, focus)}</main>', 0, 400, measure)

def build_copy():
    w1 = sec('Getting your copy', 'A device signing in for the first time. The State panel stands in the page\'s place under the bar, whatever address was opened; no scrim, nothing covered. The bar holds the wordmark only: there is no copy yet to search, import into, export or report on. Its title has focus (decision 30). The count is records, in figures.',
             bleed(copy_win(COPY_T, COPY_B, COPY_N, link(POLICY, '/privacy'), measure='copy1')))
    w2 = sec('Its ready end', 'Said only once the copy is stored and the app itself is kept for use without a connection (Phase 15). Start goes to the address first opened. Focus moves to the title, so "Ready" is said.',
             bleed(copy_win(READY_T, READY_B, None, btn(READY_GO), measure='copy2')))
    w3 = sec('If it stops', 'The connection drops, or the copy cannot be stored. The replace is all or nothing: no part copy is ever used.',
             bleed(copy_win(STOP_T, STOP_B, None, btn(STOP_GO) + link(POLICY, '/privacy'), measure='copy3')))
    w4 = sec('If this device\'s Sprinkles is too old for the copy (STORE-04)', 'The data is newer than this build. Update is in the bar (round 3\'s offer), and the panel offers the same action. Pressed, either reads "Updating" and the page reloads into Getting your copy.',
             bleed(copy_win(OLD_T, OLD_B, None, btn('Update'), upd='rest', measure='copy4')), cap('With the new build waiting'),
             bleed(copy_win(OLD_T, OLD_WAIT, None, None, measure='copy5'), 28), cap('Before the new build has arrived: no button (the library has no disabled state); Update appears in the bar when it is ready'))
    notes = sec('Notes', 'When it shows, the words, and what was measured.',
                box('When and how (SYNC-01, SYNC-02)', [
                    'Only on a device\'s first sign-in. The central copy takes the place of whatever the device held, and never merges; there is no Export prompt (decision 4). The words say plainly that it replaces: "%s"' % COPY_B,
                    'The count moves as records arrive ("%s"); with nothing counted yet it is left out of the markup.' % COPY_N,
                    'Said aloud: "Getting your copy." when it starts; "Ready. Sprinkles now works without a connection." at the end; "Couldn\'t finish." if it stops. Not every count.',
                    'Update stays in the bar whenever a new build is waiting, here too (round 3, D-05). Nothing else in the bar shows until Start.']),
                box('The bar while the panel stands (16-CONTEXT D-14, Mark\'s answer of 2026-12-13; redrawn that day)', [
                    '<b>No Places.</b> The button is left out of the markup in every state on this board (Getting your copy, Ready, Couldn\'t finish, Too old), in No connection and Sign in again, and on the policy page reached from the panel (R4_CopyMore). It returns on Start, with the tools and the status item.',
                    '<b>The wordmark is plain text, not a link,</b> in the same states: its link goes to Home, and Home is where the panel stands. It is a link again on Start.',
                    '<b>The wordmark does not move.</b> Places\' seat, 44 by 44 (the touch size), stays empty to its left, so nothing jumps when Places returns and the bar keeps its height: in this bar nothing moves when the state changes. Measured: the wordmark at x %s, y %s here, the bar %s tall; with Places, on This device (R4_Behind), at x %s, y %s, the bar %s tall. Without the seat the wordmark would stand at x 48 and the bar would be 51 tall (52 in Chrome).' % (both('copy1.brandX'), both('copy1.brandY'), both('copy1.barHeight'), both('behind1.brandX'), both('behind1.brandY'), both('behind1.barHeight')),
                    '<b>Tab order.</b> The bar has no stop of its own and nothing takes the wordmark\'s place: Update is the first stop when it is offered, then the panel\'s action and its link. Too old before the new build has arrived has no stop at all; the title holds focus until Update appears. The stops in the markup, Too old with Update offered: %s.' % both('copy4.stops')]),
                tbox('The words (they ship with Mark\'s approval)', tbl(['', 'Title', 'Line', 'Action'], [['Working', COPY_T, COPY_B, f'count "{COPY_N}", link "{POLICY}"'], ['Ready', READY_T, READY_B, READY_GO],
                                                           ['Stopped', STOP_T, STOP_B, f'{STOP_GO}, link "{POLICY}"'], ['Too old', OLD_T, OLD_B, 'Update'], ['Too old, update not here yet', OLD_T, OLD_WAIT, '—']])),
                box('Measured (the board as a plain page, 1366, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'The panel\'s title %s; its line %s; the count %s.' % (both('copy1.h1'), both('copy1.body'), both('copy1.count')),
                    'The bar with its tools left out: the lead group %s; Update, when offered, at x %s.' % (both('copy1.lead'), both('copy4.update.x')),
                    'Not verified: nothing on the iPad; no screen reader run; no copy was fetched (nothing is built).']))
    return board('Getting your copy, and its ready end', SUB('Part A, for Mark\'s look: the first sign-in on a device (SYNC-01, SYNC-02), with the stop and the case where the app is too old for the copy (STORE-04).'), w1, w2, w3, w4, notes)

def device_top(text, action, focus_title=False):
    return f'<main class="shell__main">{reading(h1(PAGE_TITLE, focus_title), state_block("attention", "Update needed", text, None, action))}</main>'

def pen_notice(words):
    m = CAP['penNoticeMain']['html']; old = CAP['notice']['html']
    assert old in m
    return m.replace(old, f'<p class="page-status lb-new" role="status" aria-live="polite">{words}</p>')

def build_behind():
    bar = sec('In the bar', 'On a recipe page. A device learns it is behind the moment it checks with the central store (on opening, coming back online, returning to the app, after a save). The status item says so, with Update beside it: the action is round 3\'s, unchanged.',
              bleed(window(head(('Update needed', 'attention'), 'rest', src='recipeHead'), CAP['recipeMain']['html'], 0, 360, 'behind1')))
    page = sec('On the page the item leads to', '"%s", the page every state leads to (R4_Page in Part B draws the whole of it). Its State block says what is true and offers the same Update. Drawn with answer A\'s words (the pick below).' % PAGE_TITLE,
               bleed(window(head(('Update needed', 'attention', None, True), 'rest'), device_top(BEHIND_A, btn('Update'), True), 0, 380, 'behind2')), cap('With the new build waiting · the title has focus on arrival; the item is current'),
               bleed(window(head(('Update needed', 'attention', None, True)), device_top(BEHIND_WAIT, ''), 0, 380, 'behind3'), 28), cap('Before the new build has arrived: no button; Update appears in the bar when it is ready'))
    pick = sec('What a Save does while Update is needed · for Mark\'s pick (decide-p16-save-while-update-needed)',
               'Record another open on Olive Oil, version 1, typed in, Save batch pressed. STORE-04 refuses this device before it can write to the central store; the question is whether a save still lands on this device.',
               opt('A · The save lands here and waits', True),
               bleed(strip(head(('Update needed', 'attention'), 'rest', src='penHead'), 'saveA1'), 12), cap('Before Save'),
               bleed(strip(head(('Update needed · 1 waiting', 'attention'), 'rest', src='penHead'), 'saveA2'), 20), cap('After Save: the batch is saved on this device as it is today, and the bar counts it. Update carries it into the new shape (STORE-06), then it sends.'),
               opt('B · The save waits for Update', top=36),
               bleed(window(head(('Update needed', 'attention'), 'rest', src='penHead'), pen_notice(SAVE_HELD), CAP['penScroll']['y'], 1024, 'saveB'), 12),
               cap('After Save: nothing is saved; the pen stays open with its kept draft, and the page notice says why (where R3_UpdateWhy puts a reason, never in the bar). After Update the pen comes back ("Draft kept. Cancel discards it.") and Save works.'),
               box('A or B', [
                   '<b>A</b> keeps the rule that a save always lands on the device (SYNC-03, "every save works with no connection"), and STORE-06 already carries waiting changes into the new shape. A maker at the machine is never stopped.',
                   '<b>B</b> reads STORE-04\'s "before it can write" as any write. Nothing in the old shape is made after the device is known to be behind, but a save at the machine waits for a reload.',
                   'Either way: every page still reads, Export works from this device\'s copy, and nothing in the newer shape is ever written into it (STORE-04).']))
    after = sec('After Update', 'Round 3\'s press, unchanged: "Updating", the page reloads on the new build, and the item moves on. Drawn for answer A.',
                bleed(strip(head(('Update needed · 1 waiting', 'attention'), 'busy', src='penHead'), 'after1'), 16), cap('Pressed'),
                bleed(strip(head(('Sending', 'sending'), src='penHead'), 'after2'), 20), cap('Reloaded: the waiting change sends'),
                bleed(strip(head(('Up to date', 'up-to-date'), src='penHead'), 'after3'), 20), cap('Sent'))
    # ---- added 2026-12-14: This device on a device that is not behind, as it stands before Phase 17 (decide-this-device-not-behind, Mark: "Show the ordinary-day State block now") ----
    def now_page(block, focus=True): return f'<main class="shell__main">{reading(h1(PAGE_TITLE, focus), block)}</main>'
    def now_cell(tag, block, key, say): return cell(tag, frag(f'<div data-measure="{key}">{block}</div>'), say, 'lb-stage--frame')
    now = sec('This device when the device is not behind · now, before Phase 17 · Mark\'s pick, 2026-12-15: "Nothing to send." (decide-this-device-now-line)',
              'Mark\'s answer of 2026-12-14 on decide-this-device-not-behind: "Show the ordinary-day State block now". Today the page is its Page title and nothing else (measured on the build of 7f52da88: its layout holds one element, the h1). R4_Page draws the ordinary day with "Last sent 14:02." and Send now, and Phase 16 built no sending, so neither can stand yet. This is the State block as it stands until Phase 17: the approved mark and lead, one line, no button. Phase 17 replaces it with R4_Page.',
              bleed(window(head(), now_page(state_block('up-to-date', 'Up to date', NOW_LINE_A)), 0, 380, 'now1')), cap('Nothing waiting · "Up to date" over "Nothing to send." · the title has focus on arrival · the bar is as built in Phase 16: no status item while the device is not behind (D-08)'),
              bleed(window(head(), now_page(state_block('waiting', '3 changes waiting', NOW_WAITING)), 0, 380, 'now2'), 28), cap('Changes saved since the copy: "Up to date" would not be true, so the block is R4_Page\'s waiting block, approved words, without Send now. One change reads "1 change waiting".'),
              '<div style="margin-top:36px"><span class="lb-opt">The two blocks alone</span></div>',
              row(now_cell('Nothing waiting', state_block('up-to-date', 'Up to date', NOW_LINE_A), 'nowA', 'True whenever the block shows: it shows only while nothing waits. It pairs with the waiting block\'s "not yet sent".'),
                  now_cell('Changes waiting · no Send now', state_block('waiting', '3 changes waiting', NOW_WAITING), 'nowW', 'The ring, the count, one line. No button.')),
              box('What shows when', [
                  '<b>Behind:</b> "Update needed", as approved above. Nothing changes there.',
                  '<b>Not behind, nothing waiting:</b> the tick, "Up to date", "%s"' % NOW_LINE_A,
                  '<b>Not behind, changes waiting:</b> the ring, "N changes waiting" ("1 change waiting"), "%s" (R4_Page\'s words). Phase 16 sends nothing, so on a device that has saved since its copy this is what the page says until Phase 17. The count is the one the bar already shows as "Update needed · N waiting".' % NOW_WAITING,
                  '<b>Left out until Phase 17:</b> Send now, the Result line, "Last sent", the Sign-in section and the policy link. None has anything behind it yet. No button stands in the block: the library has no disabled state.',
                  '<b>The bar does not change.</b> In Phase 16 the status item stands only while the device is behind, so this page is reached by its address and by Update: pressed on This device, Update reloads the page in place and lands here. The approved strips under "After Update" show the bar from Phase 17 on.',
                  '<b>Said aloud:</b> nothing new. The Page title takes focus on arrival (decision 30), so "This device" is said.',
                  '<b>One limit, for Mark to know:</b> a device learns it is behind only when its check at opening gets through. Opened with no connection, a device that is in fact behind reads "Up to date" here until the next opening with a connection. Offline gets its own words in Phase 17 (R4_Page).',
                  '<b>Not chosen, and no longer drawn:</b> "Your copy is on this device." under "Up to date", and the block with no line.']),
              box('Measured (the board as a plain page, 1366, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                  'The State block %s with nothing waiting, %s with changes waiting; %s under the Page title (decision 44). No button, no status item in the bar; Search, Import and Export at %s, as built.' % (both('nowA.state'), both('nowW.state'), both('now1.titleGap', '%spx'), both('now1.toolsX')),
                  'As built today (the build of 7f52da88, Playwright WebKit, a joined device that is not behind): the page under the bar holds the Page title only; the same device made behind shows the State block 640 by 121.2, 20 under the title.',
                  'Not verified: nothing on the iPad; nothing is built; the Update press that lands here was read from the code, not run.']))
    notes = sec('Notes', 'The words and what was measured.',
                box('The words (they ship with Mark\'s approval; one set, by his pick)', [
                    'Bar: "Update needed", and "Update needed · 1 waiting" while changes wait (A).',
                    'State block, A: "%s"' % BEHIND_A, 'State block, B: "%s"' % BEHIND_B, 'State block, before the new build has arrived: "%s"' % BEHIND_WAIT,
                    'Page notice on a held Save, B only: "%s"' % SAVE_HELD,
                    'Said aloud: "Update needed." once, when it is found; the existing "Update ready." when the new build arrives (round 3).']),
                box('Measured (the board as a plain page, 1366, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'The item "Update needed" %s, Update beside it %s, %s apart.' % (both('behind1.status.wh'), both('behind1.update.wh'), both('behind1.gap', '%spx')),
                    'The State block %s; its button %s.' % (both('behind2.state'), both('behind2.button')),
                    'The held Save\'s notice (B): %s, its foot %s above the window\'s.' % (both('saveB.notice'), both('saveB.foot', '%spx')),
                    'Not verified: nothing on the iPad; no new build was taken (the boards add Update with the built markup); no screen reader run.']))
    return board('Update needed: the message, and what still works', SUB('Part A, for Mark\'s look and one pick: a device whose data version is behind the central store\'s (STORE-04), drawn against round 3\'s approved Update.'), bar, page, pick, after, now, notes)

# 44 · a Reading layout with no date (proposed): ReadingLayout.css, no new token. Drawn inside .sc-read--undated, as libamend drew 38 to 40 inside .sc-amended.
LIB44_CSS = '.sc-read--undated .sc-h1 + *{margin-top:var(--gap-m)}'
def build_library():
    before = reading(h1(PAGE_TITLE), state_block('up-to-date', 'Up to date', 'Last sent 14:02.', None, btn('Send now', 'outline')), dated='')
    after = reading(h1(PAGE_TITLE), state_block('up-to-date', 'Up to date', 'Last sent 14:02.', None, btn('Send now', 'outline')))
    s = sec('44 · A Reading layout with no date · proposed',
            'The status item leads to a page of its own, and that page has no date to show. The library has one page layout, the Reading layout (sketch 018; policy page), and it always draws its date line. Proposed: with no date the line is left out of the markup, and what follows the Page title stands 20 below it (<code>--gap-m</code>). Nothing else changes. In ReadingLayout.css; existing tokens only.',
            row(cell('As built, with an empty date line', frag(f'<div style="width:720px" data-measure="lib44b">{before}</div>'), 'For comparison only: the layout always writes its date line; given none, an empty line stands in the markup and leaves 32 under the title.', 'lb-stage--frame', 'padding:0'),
                cell('Proposed', frag(f'<div style="width:720px" data-measure="lib44a">{after}</div>'), 'Measured: the title to the State block %s (as built %s).' % (both('lib44a.titleGap', '%spx'), both('lib44b.titleGap', '%spx')), 'lb-stage--frame', 'padding:0')))
    notes = box('Why it goes to the library first', [
        'A page new in v2.1 takes its layout and every control from the library (COMP-01, COMP-03), and rounds 2 to 4 add no piece of their own: a gap goes back to the library first. This is the only gap Part A meets; every other part of Part A is a library piece as approved.',
        'Built before the page that needs it. The page itself is drawn on R4_Behind (its top) and R4_Page (Part B).'])
    return board('Control library amendment for round 4', ('v2.1 design round 4, drawn 2026-12-12 for Mark\'s look: one proposed addition to the control library (sketch 018), numbered after decision 43. Not approved. Drawn with the build\'s CSS (main at %s) and the proposed rule after it. Purple words are notes and are not in the app.' % COMMIT), s, notes)


# ==== Part B =========================================================================================================================================================================
EMAIL = 'name@example.com'
SENT = 'Sent 3 changes.'; NOTHING = 'Nothing to send. Checked 14:02.'; NOCONN = 'No connection. Changes stay on this device.'
SB = {  # the State block per state: (mark, lead, detail, button words, variant)
    'up': ('up-to-date', 'Up to date', 'Last sent 14:02.', 'Send now', 'outline'),
    'waiting': ('waiting', '3 changes waiting', 'Saved on this device, not yet sent.', 'Send now', 'filled'),
    'sending': ('sending', 'Sending', 'Sending 3 changes.', 'Sending', 'busy'),
    'offline': ('offline', 'Offline', 'Changes are kept on this device and send when the connection returns.', 'Send now', 'outline'),
    'signin': ('attention', 'Sign in again', 'Your sign-in ran out. Your changes are safe on this device and send once you sign in.', 'Sign in again', 'filled'),
    'failed': ('attention', 'Couldn\'t send 3 changes', 'Sprinkles will try again. Your changes are safe on this device.', 'Send now', 'filled'),
    'look': ('attention', '3 things to look at', 'Nothing is lost. Each is listed below.', 'Send now', 'outline'),
}
def sblock(k, result=None, focus=False, detail=None):
    m, lead, d, words, v = SB[k]; detail = detail or d
    b = btn(words, 'outline', busy=True) if v == 'busy' else btn(words, v)
    return state_block(m, lead, detail, result, b, focus)
ENTRIES = [  # (what, happened, link words or None)
    ('Batch 12 Nov, Pineapple', 'Changed on two devices. The last change was kept; the other is saved as a copy.', 'Open batch'),
    ('Pineapple, version 2', 'Edit arrived late. Version 2 has a batch, so it stays as it was. The edit is saved as a copy.', 'Open version'),
    ('Batch 9 Nov, Mexican Chocolate', 'Could not be sent. Everything else went. It is still on this device.', 'Open batch'),
    ('Coconut, less sugar', 'Came from another device but could not be added here. Everything else came.', None),
]
# 2026-12-21, two answers of Mark's from the Phase 17 review (17-UI-REVIEW findings 4 and 2; sketch 021 decisions 23 and 24); both boards redrawn for them only.
# The redraw is APPROVED by Mark, 2026-12-23 (look-sync-this-device-redrawn, "Approve"). The boards keep the words they were drawn with.
#   decide-sync-set-aside-version-name, recipe-and-label: a version set aside is named by its recipe and its own label ("Coconut, less sugar"), since a version that is not on
#   this device has no number to count. It read "Coconut, version 3". Every other entry keeps the recipe and the version's number.
#   decide-sync-press-answer-shown-twice, hidden-line: the answer to a press shows in the Result line only; a hidden polite line says it; no card shows.
NAMED = 'A version set aside is named by its recipe and its label (what the maker typed as Version name), because a version that is not on this device has no number here to count. Every other entry keeps its number: "Pineapple, version 2".'
SAID = 'The answer shows in the Result line and nowhere else. A hidden polite line says the same words once. No card shows at the foot of the page.'
def entry_rows(rows=ENTRIES): return entries(*[entry(w, h, (link(l) if l else '') + btn('Clear', 'word')) for w, h, l in rows])
def signin_closed(): return section('Sign-in', body(f'Signed in as {EMAIL}'), f'<div class="sc-acts">{btn("Sign out", "outline")}</div>')
def policy_p(): return '<p class="sc-body" style="margin-top:32px">' + link(POLICY, '/privacy') + '</p>'
def device_page(k='up', looks=None, result=None, focus=False, signin=None):
    parts = [h1(PAGE_TITLE), sblock(k, result, focus)]
    if looks: parts.append(section('To look at', entry_rows(looks)))
    parts.append(signin if signin is not None else signin_closed())
    parts.append(policy_p())
    return f'<main class="shell__main">{reading(*parts)}</main>'
BAR_FOR = {'up': ('Up to date', 'up-to-date'), 'waiting': ('3 changes waiting', 'waiting'), 'sending': ('Sending', 'sending'), 'offline': ('Offline · 3 waiting', 'offline'),
           'signin': ('Sign in again · 3 waiting', 'attention'), 'failed': ('Couldn\'t send · 3 waiting', 'attention'), 'look': ('3 things to look at', 'attention')}
def cur(k): w, s = BAR_FOR[k]; return (w, s, None, True)

def build_page():
    every = sec('The page, on an ordinary day', '"%s" (working name, decide-p16-device-page-name), reached only from the status item, which reads current here. A Reading layout with no date (proposed decision 44): the Page title, the State block with Send now, the Sign-in section, and the policy link. "To look at" is left out of the markup while it is empty.' % PAGE_TITLE,
                bleed(window(head(cur('up')), device_page('up'), 0, 560, 'page1')))
    looks = sec('With things to look at', 'The status item reads "3 things to look at"; the page lists each, newest first. The last one, a version set aside, is named by its recipe and its label. Open goes to the record; Clear puts the notice away and deletes nothing (sketch 018 decision 14). When the last is cleared the section goes and focus moves to the State block\'s Lead.',
                bleed(window(head(cur('look')), device_page('look', ENTRIES), 0, 900, 'page2')))
    cells = [cell(t, frag(f'<div style="width:640px">{sblock(k, r, f, d)}</div>'), say) for t, k, r, f, d, say in [
        ('Up to date · Send now outline', 'up', None, False, None, None),
        ('Changes waiting · Send now filled', 'waiting', None, False, None, 'Filled when changes wait or a send failed.'),
        ('Pressed · Sending (busy)', 'sending', None, False, None, 'The pressed look held, the label changed (decision 9).'),
        ('After the press · the Lead has focus', 'up', SENT, True, None, 'The Result line answers. A hidden polite line says the same words once. No card shows.'),
        ('Nothing waiting, pressed', 'up', NOTHING, True, 'Last sent 13:40.', 'A check runs anyway: changes from other devices come too (SYNC-04). Said the same way: no card.'),
        ('Offline, pressed', 'offline', NOCONN, True, None, 'Said the same way: no card.'),
        ('Couldn\'t send', 'failed', None, False, None, 'A send refused or failed for a reason other than the connection.')]]
    send = sec('Send now, state by state (SYNC-04)', 'The State block\'s one button. Send now is always there and never greyed out (no disabled state, decision 8). It sends what waits and checks for what came from other devices.', *[row(c) for c in cells])
    sig = sec('Sign in again (SIGN-04)', 'The sign-in has run out; it reads differently from Offline (its own mark, its own words, the ink outline). The button leaves for the sign-in page (Cloudflare\'s, not drawn) and comes back here, where the waiting changes send. Nothing waiting is lost, and kept drafts stay where they were.',
              bleed(window(head(cur('signin')), device_page('signin'), 0, 520, 'page3')), cap('Before: the bar says "Sign in again · 3 waiting"'),
              bleed(window(head(('Sending', 'sending', None, True)), device_page('sending'), 0, 300, 'page4'), 28), cap('Back from signing in, on this page: Sending, then Up to date.'))
    notes = sec('Notes', 'The words and what was measured.',
                tbox('The words (they ship with Mark\'s approval)', tbl(['State', 'Lead', 'Line', 'Button'], [[k, SB[k][1], SB[k][2], SB[k][3]] for k in SB]),
                     tbl(['After a press', 'Result line (shown)', 'Hidden polite line (said once)', 'Card'], [[a, w, w, 'none'] for a, w in (('Sent', SENT), ('Nothing waiting', NOTHING), ('No connection', NOCONN))]),
                     tbl(['To look at', 'What', 'Line', 'Link'], [[str(i + 1), w, h, l or '(none: the record is not on this device)'] for i, (w, h, l) in enumerate(ENTRIES)])),
                box('How it behaves', [
                    'Every control is the library\'s: State block, Button (Filled, Outline, Word), Standalone link, Section heading, Entry row, Body. No native field, so no iPad Tab hole.',
                    'On arrival the Page title takes focus (decision 30). After Send now the Lead takes focus and the Result line answers.',
                    f'<b>One answer, shown once</b> (Mark, 2026-12-21, decide-sync-press-answer-shown-twice: hidden-line). {SAID} This holds for every answer in the table above, under Send now, Check now and after Sign in again. A press that fails has no Result line: the Lead says it.',
                    'The card at the foot of the page is for something else: a change that arrives from another device (R4_Notices), or a Sign in again that cannot start because a version is open in another tab.',
                    f'<b>Names in To look at</b> (Mark, 2026-12-21, decide-sync-set-aside-version-name: recipe-and-label). {NAMED}',
                    'Never printed; nothing here is on the Sheet.',
                    'Open on an entry for a copy kept goes to the record that won; where the other copy is kept is Phase 17\'s to settle (ROADMAP Phase 17 notes). The fourth entry has no link: that record is not on this device.']),
                box('Measured (the board as a plain page, 1366, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'The State block %s; the title to it %s.' % (both('page1.state'), both('page1.titleGap', '%spx')),
                    'Not verified: nothing on the iPad; no screen reader run. The two rules of 2026-12-21 were not yet built when this was redrawn.']))
    return board('This device: Send now, Sign in again, To look at', SUB('Part B, approved 2026-12-13: the page the status item leads to, with Send now (SYNC-04), Sign in again (SIGN-04) and To look at (SYNC-08, CLASH-02, CLASH-03). Redrawn 2026-12-21 for two answers of Mark\'s: the name of a version set aside, and no card after a press.').replace('Not approved.', 'The redraw waits on Mark\'s look.'), every, looks, send, sig, notes)

UPDATED = 'Updated from another device.'
# 2026-12-19 (sketch 021 decisions 19 to 22; Mark approved this redraw on look-held-change-board): while the open pen holds the change back the bar reads "1 change not shown"
# with the ring, never "Up to date". Only the status item in the frame not2 changed; the board R4_Held (p16g.py) holds the rule and the words.
HELD_PEN_BAR = ('1 change not shown', 'waiting')
UPDATED_PEN = 'Changed on another device. What you typed is kept; the change shows once you save or cancel.'
KEPT = 'Changed on two devices. The last change was kept; the other is saved as a copy.'
def recipe_notice(words):
    m = CAP['recipeMain']['html']; old = CAP['recipeNotice']['html']; assert old in m
    return m.replace(old, f'<p class="page-status lb-new" role="status" aria-live="polite">{words}</p>')
def build_notices():
    a = sec('The page was updated from another device (SYNC-06)', 'Olive Oil, version 1, with nothing open. A change to this recipe arrives from another device; the page shows it, and the existing page notice says so, polite, at the foot of the window, gone after 5 seconds as every notice is.',
            bleed(window(head(('Up to date', 'up-to-date'), src='recipeHead'), recipe_notice(UPDATED), 0, 1024, 'not1')))
    b = sec('The same, with a pen open', 'Record another open and typed in. Nothing arriving touches an open pen or a kept draft: the page under the pen is not rewritten, and the notice says when the change will show.',
            bleed(window(head(HELD_PEN_BAR, src='penHead'), pen_notice(UPDATED_PEN), CAP['penScroll']['y'], 1024, 'not2')))
    c = sec('A copy kept, told where it happens (CLASH-02)', 'Two devices changed the same part of this batch offline; the later save won. No new screen: the status item turns to needs attention, the notice says it once if the maker is on the page it concerns, and the entry waits on %s (R4_Page).' % PAGE_TITLE,
            bleed(window(head(('1 thing to look at', 'attention'), src='recipeHead'), recipe_notice(KEPT), 0, 1024, 'not3')))
    d = sec('A record set aside (SYNC-08)', 'Found in the background, so no notice: the bar says it and the page lists it. The rest of the sync goes through.',
            bleed(strip(head(('1 thing to look at', 'attention')), 'not4'), 16), cap('The bar on any page'),
            row(cell('The entry on %s' % PAGE_TITLE, frag(f'<div style="width:640px">{entry_rows([ENTRIES[2]])}</div>')), cell('From another device', frag(f'<div style="width:640px">{entry_rows([ENTRIES[3]])}</div>'))))
    notes = sec('Notes', 'The words and what was measured.',
                box('The words (they ship with Mark\'s approval)', [f'Nothing open: "{UPDATED}"', f'A pen or a kept draft open: "{UPDATED_PEN}"', f'A copy kept, on its page: "{KEPT}"',
                    'Said aloud: the notice is the existing polite status region; the bar\'s change is said once ("1 thing to look at.").',
                    'Not a notice: the answer to Send now on This device. It shows in the State block\'s Result line only, and a hidden polite line says it; no card shows (R4_Page; Mark, 2026-12-21, decide-sync-press-answer-shown-twice).',
                    NAMED]),
                box('Where', ['The page notice as built: same card, same place, same 5 seconds (no Staying variant; the library has none). A reason goes there, never in the bar (R3_UpdateWhy).',
                    'With a pen open the notice is said once when the change arrives; after Save or Cancel the page shows the newer record and says "%s" again.' % UPDATED]),
                box('Measured (the board as a plain page, 1366, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'The notice: %s, %s and %s; its foot %s above the window\'s.' % (both('not1.notice'), both('not2.notice'), both('not3.notice'), both('not1.foot', '%spx')),
                    'Not verified: nothing on the iPad; no screen reader run; nothing arrives on this board. The name of 2026-12-21 was not yet built when this was redrawn.']))
    return board('Updated from another device, a copy kept, a record set aside', SUB('Part B, approved 2026-12-13: what the maker is told when a change arrives (SYNC-06), a copy is kept (CLASH-02) or a record is set aside (SYNC-08), with no new screen. Redrawn 2026-12-21: the name of the version set aside, and in Notes who says the answer to Send now.').replace('Not approved.', 'The redraw waits on Mark\'s look.'), a, b, c, d, notes)

# The bar from 724 to 1099: the fly-out bar is the same from 724 to 1589 (shell.css), so the 1366 stylesheet draws it at any width in that range; only the room changes.
OPT_CSS = """
.opt-icons .shell__tools{gap:var(--gap-s)}
.opt-icons .shell__tools > .shell__place{padding:var(--gap-s);gap:0}
.opt-rows .shell__head{flex-wrap:wrap;row-gap:0;padding-bottom:var(--gap-hair)}
.opt-rows .lb-row2{flex-basis:100%;display:flex;justify-content:flex-end;gap:var(--gap-m)}
"""
WORDS = ('Search', 'Import', 'Export')
def icons(h):
    for w in WORDS: h = h.replace(f'</svg>{w}</', f'</svg><span class="lb-sr">{w}</span></', 1)
    return h
MORE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 7h16"></path><path d="M4 12h16"></path><path d="M4 17h16"></path></svg>'
def rows2(h):
    i = h.index('<a tabindex="0" class="shell__place" href="/search"'); j = h.index('<input', i)
    return h[:i] + h[j:].replace('</header>', f'<div class="lb-row2">{h[i:j]}</div></header>', 1)
def menu(h):
    i = h.index('<a tabindex="0" class="shell__place" href="/search"'); j = h.index('<input', i)
    return h[:i] + f'<button type="button" class="shell__place lb-new" tabindex="0" aria-expanded="false">{MORE_SVG}Tools</button>' + h[j:]
def nstrip(head_html, w, key, opt=''):
    over = ' lb-over' if PM.get('webkit', {}).get(key, {}).get('fits') == 'no' else ''
    return f'<div class="lb-narrow{over}" style="width:{w}px" data-measure="{key}" data-w="{w}"><div class="asb"><div class="{opt}"><div class="shell">{head_html}</div></div></div></div>'
NARROW_W = (1024, 900, 760, 724)
LINES = (('3 changes waiting', 'waiting'), ('3 things to look at · 12 waiting', 'attention'))
def short(words): return words.split(' · ')[0]
def build_narrow():
    def grid(opt, fn, short_below=0):
        out = []
        for w in NARROW_W:
            for li, (words, st) in enumerate(LINES):
                ww = short(words) if w < short_below else words
                h = fn(head((ww, st), 'rest'))
                out.append(nstrip(h, w, f'n{opt or "built"}{w}{li}', f'opt-{opt}' if opt else '') + cap(f'{w} wide · "{ww}" with Update'))
        return ''.join(f'<div style="margin-top:18px">{o}</div>' for o in out)
    built = sec('With no change: the status item and Update added to the bar as built', 'Search, Import and Export keep their words and the 20 gap. Measured (below): where the tools run past the right gutter or into the wordmark, the strip says so. A red frame is a note, not the app.',
                grid('', lambda h: h))
    a = sec('A · From 1099 down, the tools show their icons', 'Search, Import and Export keep their icons and lose their visible words (the names are still spoken), 44 square, 12 apart. Update and the status item keep their words; from 760 down the item says its first phrase only ("3 things to look at"), and the page says the rest. One row; nothing moves when the state changes. Measured: %s at 760. At 724 with Update offered the tools reach the wordmark group (%s clear where 20 is wanted) and leave %s of gutter: closing that needs Update without its word, which the library\'s Bar button does not have.' % (pm('nicons7601.fits').replace('yes', 'it fits').replace('no', 'it does not fit'), both('nicons7240.clear', '%spx'), both('nicons7240.rightGutter', '%spx')),
            grid('icons', icons, 761))
    b = sec('B · From 1099 down, the bar takes a second row <span class="lb-rec">recommended</span>', 'Places, the wordmark, the status item and Update on the first row; Search, Import and Export on a second row at the right. Every word stays, every width fits, and nothing new goes into the library. The bar is %s tall in this range (57 as built), and what stands under it moves down by the difference; nothing moves when the state changes.' % both('nrows7240.barH', '%spx'),
            grid('rows', rows2))
    c = sec('C · From 1099 down, Search, Import and Export fold into one button', 'One bar button, "Tools", opens a list of the three. The open list is a control the library does not have: it goes to the library first if picked, and is not drawn here. From 760 down the status item says its first phrase only.',
            grid('menu', menu, 761))
    notes = sec('Notes', 'Why it needs a pick, and what was measured.',
                box('Why', [
                    'Round 3\'s audit (15-UI-REVIEW P2): Update pushes Search, Import and Export between 724 and about 775 today; with the status item as well, the bar stops fitting below about 1033, which catches the iPad\'s 1024 portrait. Mark carried it here (decide-bar-between-724-and-775).',
                    'The bar is the same from 724 to 1589 (the fly-out bar); only its room changes. Below 724 it has no tools (D-16). So one rule, from 1099 down, covers the band.',
                    'Any answer is a change to the shell\'s own tools, as decision 15 was (a named exception to COMP-04). A hides visible words and still misses at 724 with Update offered; B costs height in this range (the iPad held upright has height to spare); C adds a control the library lacks, and a list that opens is a new thing to walk with Tab on the iPad.',
                    'Recommended: B. It is the only one that keeps every word and fits at every width without a new library piece.']),
                tbox('Measured (each strip as a plain page, coarse pointer; WebKit, Chrome in brackets where it differs). Clear: room between the wordmark group and the first item (20 wanted); gutter: room right of the last tool (48 as built). Fits: both, and no word wrapped.',
                    tbl(['Strip', 'Clear', 'Gutter', 'Fits'], [[NAME(k), both(f'{k}.clear', '%spx'), both(f'{k}.rightGutter', '%spx'), both(f'{k}.fits')] for k in NKEYS()])),
                box('Not verified', ['Nothing on the iPad in Split View or Stage Manager; no screen reader run; nothing is built. Each strip is the 1366 bar\'s own CSS, which the build uses unchanged from 724 to 1589.']))
    return board('The bar from 724 to 1099: how the tools give way', SUB('Part B, for Mark\'s pick: the bar with Update and the status item at 1024, 900, 760 and 724, as it would stand with no change and three ways the tools can give way.'), built, a, b, c, notes)
def NAME(k):
    o, rest = next((o, k[1 + len(o):]) for o in ('built', 'icons', 'rows', 'menu') if k[1:].startswith(o))
    return f"{dict(built='As built', icons='A', rows='B', menu='C')[o]} · {rest[:-1]} · {'typical' if rest[-1] == '0' else 'longest'}"
def NKEYS(): return [f'n{o}{w}{li}' for o in ('built', 'icons', 'rows', 'menu') for w in NARROW_W for li in range(len(LINES))]

KEEP_Q = 'Keep this device\'s copy?'
W_WAIT = 'They stay on this device only, and send when you sign in here again.'
def signout(open_=False, waiting=False, offline=False, busy=None):
    acts = btn('Sign out', 'outline')
    if not open_: return section('Sign-in', body(f'Signed in as {EMAIL}'), f'<div class="sc-acts">{acts}</div>')
    warns = ([('attention', '3 changes have not been sent. ' + W_WAIT)] if waiting else []) + ([('offline', 'No connection. This device signs out fully when it next connects.')] if offline else [])
    remove = 'Remove copy and 3 unsent changes' if waiting else 'Sign out and remove copy'
    keep = btn('Signing out', 'filled', busy=True) if busy == 'keep' else btn('Sign out and keep copy')
    rem = btn('Removing', 'outline', busy=True) if busy == 'remove' else btn(remove, 'outline')
    return section('Sign-in', body(f'Signed in as {EMAIL}'), f'<div class="sc-acts">{acts}</div>', choice(KEEP_Q, warns, btn('Cancel', 'outline') + keep + rem, focus=not busy))
def build_signout():
    so = lambda **k: frag(f'<div style="width:640px">{signout(**k)}</div>')
    states = sec('Sign out, as the library\'s In-place choice (SIGN-05)', 'In the Sign-in section of %s. Sign out opens the choice under it, pushing the policy link down; focus goes to the question; Cancel or Escape closes it and puts focus back on Sign out (decision 36). Cancel first; keeping the copy is the filled action in every case.' % PAGE_TITLE,
                 row(cell('Closed', so())), row(cell('Open, nothing waiting', so(open_=True))),
                 row(cell('Open, changes waiting', so(open_=True, waiting=True), 'The warning names the count; the remove button says what goes with it.')), row(cell('Open, changes waiting, no connection', so(open_=True, waiting=True, offline=True), 'The most it says.')),
                 row(cell('Keep, pressed', so(open_=True, waiting=True, busy='keep'))), row(cell('Remove, pressed', so(open_=True, waiting=True, busy='remove'))))
    page = sec('On the page', 'The choice open with changes waiting, in place.',
               bleed(window(head(cur('waiting')), f'<main class="shell__main">{reading(h1(PAGE_TITLE), sblock("waiting"), signout(open_=True, waiting=True), policy_p())}</main>', 0, 760, 'so1')))
    after = sec('After signing out with the copy kept', 'The whole address sits behind the sign-in, so with a connection the next open shows the sign-in page first (not drawn). Opened with no connection, Sprinkles itself opens and shows this panel in place of every page: nothing of the kept copy shows until the same person signs in.',
                bleed(window(head(tools=False), f'<main class="shell__main">{panel("Signed out", "A copy is kept on this device. Sign in to open it.", None, btn("Sign in"), True)}</main>', 0, 400, 'so2')))
    notes = sec('Notes', 'The words, one pick, and what was measured.',
                box('The words (they ship with Mark\'s approval)', [
                    f'Line: "Signed in as {EMAIL}" (the email signed in with); button "Sign out".', f'Question: "{KEEP_Q}"',
                    f'Warning, changes waiting: "3 changes have not been sent. {W_WAIT}"', 'Warning, no connection: "No connection. This device signs out fully when it next connects."',
                    'Buttons: "Cancel", "Sign out and keep copy", "Sign out and remove copy" ("Remove copy and 3 unsent changes" when changes wait). Busy: "Signing out", "Removing".',
                    'After, with no connection: "Signed out", "A copy is kept on this device. Sign in to open it.", "Sign in".']),
                box('One pick for Mark (decide-p18-kept-changes-on-return)', [
                    'The warning\'s second sentence depends on what happens when the same person signs in again on this device. <b>A, recommended (drawn):</b> the kept copy is theirs again and its waiting changes send; "%s" <b>B:</b> signing in again is a first sign-in, so the central copy replaces this one and the waiting changes are lost; the warning would read "They are lost when you next sign in here." A different person signing in is decision 14, deferred: the copy is never shown to them or merged.' % W_WAIT]),
                box('Measured (the board as a plain page, 1366, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'Not verified: nothing on the iPad; no screen reader run; nothing is built.']))
    return board('Sign out: the warning and the keep-or-remove choice', SUB('Part B, for Mark\'s look and one pick: Sign out on %s with its warning about waiting changes and its keep-or-remove choice (SIGN-05), as the library\'s In-place choice.' % PAGE_TITLE), states, page, after, notes)

TITLES = {'R4_Place': 'v2.1 round 4 · A1 · Where the sync state lives in the bar · 1366 (for Mark\'s pick)',
          'R4_States': 'v2.1 round 4 · A2 · The sync state in its five states · 1366 (for Mark\'s look)',
          'R4_Copy': 'v2.1 round 4 · A3 · Getting your copy and its ready end · 1366 (for Mark\'s look)',
          'R4_Behind': 'v2.1 round 4 · A4 · Update needed: the message and what still works · 1366 (for Mark\'s look)',
          'R4_Library': 'v2.1 round 4 · A5 · Library amendment: a page with no date · 1366 (for Mark\'s look)',
          'R4_Page': 'v2.1 round 4 · B1 · This device: Send now, Sign in again, To look at · 1366 (redrawn 2026-12-21, for Mark\'s look)',
          'R4_Notices': 'v2.1 round 4 · B2 · Updated from another device, a copy kept, set aside · 1366 (redrawn 2026-12-21, for Mark\'s look)',
          'R4_Narrow': 'v2.1 round 4 · B3 · The bar from 724 to 1099: how the tools give way (for Mark\'s pick)',
          'R4_SignOut': 'v2.1 round 4 · B4 · Sign out: the warning and the keep-or-remove choice · 1366 (for Mark\'s look)'}
BUILD_A = (('R4_Place', build_place), ('R4_States', build_states), ('R4_Copy', build_copy), ('R4_Behind', build_behind), ('R4_Library', build_library))
BUILD_B = (('R4_Page', build_page), ('R4_Notices', build_notices), ('R4_SignOut', build_signout))   # R4_Narrow: p16c.py since 2026-12-13
def builds(): return BUILD_A + (BUILD_B if PART in ('B', 'all') else ())
assert all(len(t) < 120 for t in TITLES.values()), [len(t) for t in TITLES.values()]

def build_boards(out, plain=False):
    sizes = {}; c = css()
    if plain: c = c.replace(p15.CAVEAT_BLOB, p15.CAVEAT_LOCAL)
    for key, fn in builds():
        b = fn(); h = max(int(PM.get(e, {}).get('heights', {}).get(key, 3000)) for e in ('webkit', 'chromium'))
        if plain: open(f'{out}/measure-{key}.html', 'w').write(f'<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0}}{c}{NOPLACES_CSS if key == "R4_Copy" else ""}</style></head><body>{b}</body></html>')
        else:
            assert h <= CAP_H, (key, h); open(f'{out}/project/{key}.dc.html', 'w').write(printstart.board(TITLES[key], b, 1366, h, c + (NOPLACES_CSS if key == 'R4_Copy' else '')))
        sizes[key] = (1366, h)
    return sizes

if __name__ == '__main__':
    out = sys.argv[2]; os.makedirs(out + '/project', exist_ok=True)
    if sys.argv[1] == 'measure': print(build_boards(out, plain=True))
    else:
        cv = json.load(open(sys.argv[1])); sizes = build_boards(out); B = cv['boards']; N = cv['notes']
        page = next((p['id'] for p in cv['pages'] if p['name'] == PAGE_NAME), None)
        if page is None:
            page = 'page-%d' % (max(int(p['id'].split('-')[1]) for p in cv['pages'] if re.fullmatch(r'page-\d+', p['id'])) + 1)
            cv['pages'].insert(1 if cv['pages'] and cv['pages'][0]['id'] == 'page-home' else 0, {'id': page, 'name': PAGE_NAME})
        x, y = 0, 0
        for i, (key, _) in enumerate(builds()):
            fn = key + '.dc.html'; w, h = sizes[key]
            if key == 'R4_Page': x, y = 0, max(B[k + '.dc.html'].get('y', 0) + B[k + '.dc.html']['h'] for k, _ in BUILD_A) + 900
            B[fn] = {**dict(page=page, x=x, y=y), **B.get(fn, {}), 'w': w, 'h': h, 'title': TITLES[key]}
            if fn not in cv['order']: cv['order'].append(fn)
            x = B[fn]['x'] + w + 240
        N['r4-title'] = {**dict(x=0, y=-300, maxW=8000), **N.get('r4-title', {}), **dict(text='v2.1 design round 4: the sync state in the bar (Phases 16 to 18). Top row, Part A (Phase 16): where it lives, its five states, Getting your copy, Update needed. Second row, Part B (Phases 17 and 18): the page it leads to, the notices, the bar from 724 to 1099, Sign out. For Mark\'s look and picks.', kind='title1', page=page)}
        if 'r4-title' not in cv.get('noteOrder', []): cv.setdefault('noteOrder', []).append('r4-title')
        json.dump(cv, open(out + '/project/canvas.json', 'w'), indent=1, ensure_ascii=False); print(page, sizes)
