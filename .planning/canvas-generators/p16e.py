# Sid, 2026-12-14 (after Phase 16; Mark's answers of that day on Mark's List). Five boards on the canvas page "v2.1 round 4: sync in the bar", in a third row. NOT APPROVED.
#   decide-unknown-address-page ("Sid draws a not-found page with the bar, then a quick task builds it"), Phase 16:
#     R4_PanelNoPage    Proposed sketch 018 decision 46: the State panel's fifth variant, for an address that has no page. Drawn first, as 44 and 45 were.
#     R4_NotFound       The page for an address that does not exist, inside the shell, with the bar as built, made only of library pieces. Its words are proposals.
#   decide-sync-state-below-724 ("Sid draws it before phase 17 is planned"), Phase 17:
#     R4_Under724       Where the sync state shows in a window under 724 wide (a Split View half of the iPad, a narrow Mac window), three options for Mark's pick, and Phase 17's
#                       states in the recommended place. Not phone work: no iPhone job and no creation or authoring surface is drawn.
#     R4_Under724Page   This device and the Too old panel under 724: what "Update shows in the bar when it is ready" says there, two options for Mark's pick.
#     R4_BlockNarrow    Proposed sketch 018 decision 47: the State block in a column narrower than 640 (as built it runs past the window under 680).
# The third job of the day, decide-this-device-not-behind, is a section of R4_Behind and lives in p16.py.
# As built: p16e-capture.mjs captures the pages from a scratch build of main at 7f52da88 made with SPRINKLES_CENTRAL=on (WebKit, coarse; a joined device, then the same device
# behind; 1366 and five widths under 724). This file draws with that build's one stylesheet, its range conditions rewritten (as p16c.py does) and resolved once for 1366 and once
# for a window under 724 (no rule changes between 0 and 723.98, so one resolution draws every narrow frame), each scoped to its own class. A canvas artboard gets no narrow
# viewport, so the narrow rules are forced in this way; the boards are measured as plain pages with the stylesheet inlined (p16e-measure.mjs, WebKit and Chrome).
#   node p16e-capture.mjs <dist> <commit> ; python3 p16e.py measure <out> ; node p16e-measure.mjs <out> ; python3 p16e.py <canvas.json read from the artifact root> <out>
# The index step also carries the day's layout: R4_Behind's new height (p16.py's section), the page's second row moved down to clear it, and the title note.
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import p15, p16, printstart
from cssscope import TOK, resolve_media, scope_css, _block_end, _top_commas
CAP = json.load(open(HERE + '/p16e-capture.json'))
PM = json.load(open(HERE + '/p16e-measure.json')) if os.path.exists(HERE + '/p16e-measure.json') else {}
CAP_H = 8000
COMMIT = CAP.get('commit')
PAGE_NAME = p16.PAGE_NAME
sec, box, cell, row, board = p15.sec, p15.box, p15.cell, p15.row, p15.board
cap, tbox, tbl, opt, btn, link, h1, body, panel, state_block, reading, mark = p16.cap, p16.tbox, p16.tbl, p16.opt, p16.btn, p16.link, p16.h1, p16.body, p16.panel, p16.state_block, p16.reading, p16.mark
N678, N600 = CAP['narrow']['678'], CAP['narrow']['600']

# ---- the build's stylesheet at a given width ---------------------------------------------------------------------------------------------------------------------------------------
def ranges(css):
    css = re.sub(r'\(width\s*<=\s*([\d.]+)px\)', r'(max-width:\1px)', css)
    return re.sub(r'\(width\s*>=\s*([\d.]+)px\)', r'(min-width:\1px)', css)
def app_css_at(width, scope):
    css = CAP['css']['text'].replace('url(/fonts/caveat-regular.woff2)', 'url(%s)' % p15.CAVEAT_BLOB)
    for at in ('@font-face', '@page'):
        while at in css:
            j = css.find(at); k = css.index('{', j); css = css[:j] + css[_block_end(css, k):]
    css = resolve_media(ranges(css), width, True); out = []; i = 0
    while True:
        k = css.find('{', i)
        if k < 0: break
        m = _block_end(css, k); parts = [p.strip() for p in _top_commas(css[i:k].strip())]
        parts = ['body' if p == ':root' else p for p in parts if p != 'html']
        if parts: out.append(','.join(parts) + css[k:m])
        i = m
    return scope_css(''.join(out), scope)

# ---- proposed rules. Every value reads an existing token; no new token. --------------------------------------------------------------------------------------------------------------
# 47 · the State block in a narrow column (proposed; StateBlock.css, inside its own @media (max-width: 723.98px), a cut the build has). Drawn inside .lib47, as 44 was drawn
# inside .sc-read--undated: the block is as wide as its column and no wider than 640, and its action stands under the words, at the words' left edge.
LIB47_CSS = ('.lib47 .sc-state{width:auto;max-width:var(--app-col-page);display:grid;grid-template-columns:auto minmax(0,1fr);row-gap:var(--gap-s)}'
             '.lib47 .sc-state > .sc-btn{grid-column:2;justify-self:start}')
LIB47_SHOWN = ('@media (max-width: 723.98px) {\n  .sc-state {\n    width: auto;\n    max-width: var(--app-col-page);\n    display: grid;\n    grid-template-columns: auto minmax(0, 1fr);\n    row-gap: var(--gap-s);\n  }\n'
               '  .sc-state > .sc-btn {\n    grid-column: 2;\n    justify-self: start;\n  }\n}')
# Place A (proposed; shell.css, inside its block for windows under 724): the header keeps the height of its tallest control with the status item or without it, so nothing moves
# when the item arrives or changes (62 today, 68 from then on). The seat rule of 16-CONTEXT D-14 does the same for the bar from 724 up.
PLACE_A_CSS = '.placeA .shell__lead{min-height:var(--touch-min)}'
# Place C (an option): a line of its own, fixed above the tab row, as the Import error panel is fixed there under 724.
PLACE_C_CSS = ('.placeC .lb-line{position:fixed;inset-inline:0;inset-block-end:var(--app-size-tab-h);box-sizing:border-box;display:flex;align-items:center;padding:0 var(--gap-xs);background:var(--app-background);border-top:var(--app-rule-row) solid var(--app-divider)}'
               '.placeC .shell__main{padding-bottom:calc(var(--app-size-tab-h) + var(--touch-min) + var(--app-rule-row))}')
NOTE6 = '''
.asw1366 .shell,.aswn .shell{min-height:0}
.asw1366 .shell__head{position:static}
.lb-win--n{border:1px solid #d6dad7}
.lb-newin{outline:2px solid #7a2e8e;outline-offset:-3px;border-radius:8px}
.lb-raw{box-sizing:border-box;padding:8px;background:#fff;color:#000;font-family:Times,"Times New Roman",serif}
.lb-raw h2{margin:.83em 0;font:bold 1.5em Times,"Times New Roman",serif}
.lb-raw h3{margin:1em 0;font:italic bold 1.17em Times,"Times New Roman",serif}
.lb-pre{margin:6px 0 0;padding:10px 12px;background:#f6f3f7;border-radius:4px;font:400 11.5px/16px ui-monospace,Menlo,monospace;color:#141414;white-space:pre-wrap;word-break:break-word}
.lb-col{box-sizing:border-box;background:#fff;outline:1px dashed #7a2e8e}
'''
def css():
    fonts = ''.join(re.findall(r'@font-face\{[^}]*\}', CAP['css']['text'].replace('url(/fonts/caveat-regular.woff2)', 'url(%s)' % p15.CAVEAT_BLOB)))
    return (resolve_media(TOK, 1366, True) + fonts + app_css_at(1366, '.asw1366') + app_css_at(600, '.aswn') + scope_css(LIB47_CSS + PLACE_A_CSS + PLACE_C_CSS, '.aswn')
            + p15.NOTE + p16.NOTE4 + NOTE6 + '[hidden]{display:none !important}')

# ---- the markup, as the build writes it ---------------------------------------------------------------------------------------------------------------------------------------------
def pm(path, fmt='%s', eng='webkit'):
    v = PM.get(eng, {})
    for k in path.split('.'): v = v.get(k, {}) if isinstance(v, dict) else {}
    return 'not yet measured' if v in ({}, None) else fmt % (tuple(v) if isinstance(v, list) else v)
def both(path, fmt='%s'):
    w, c = pm(path, fmt, 'webkit'), pm(path, fmt, 'chromium')
    return w if w == c or c == 'not yet measured' else f'{w} ({c} in Chrome)'
def status(words, state, second=None, current=False, st=None):
    """The Bar status item as BarStatusItem.jsx writes it since Phase 16: the page's name for the link's name, the mark, the words, and the second phrase in its own span
    (hidden from 983 down by the library, kept in the name)."""
    c = ' aria-current="page"' if current else ''; s = f' data-state="{st}"' if st else ''
    w = f'<span class="sc-status__words">{words}<span class="sc-status__second"> · {second}</span></span>' if second else words
    return f'<a data-status="{state}"{c} class="sc-ring sc-status" tabindex="0" href="/this-device"{s}><span class="sc-status__name">This device, </span>{mark(state)}{w}</a>'
_built = CAP['behindHead']['html']; assert status('Update needed', 'attention', current=True).replace(' href="/this-device"', ' href="/this-device" data-discover="true"') in _built    # the capture's own item
TOOLS = '<div class="shell__tools">'
def head1366(st=None):
    h = CAP['head']['html']; i = h.index(TOOLS) + len(TOOLS); return h[:i] + (status(*st) if st else '') + h[i:]
def headn(st=None, plain=False, extra=''):
    """The header under 724 as built (the wordmark and no tools), with the status item first in its tools when st is given. plain: the panel's header, the wordmark as plain text."""
    h = N678['homeHead']['html']; assert h == N600['homeHead']['html']
    if plain:
        a = '<a tabindex="0" href="/" data-discover="true">Sprinkles</a>'; assert a in h; h = h.replace(a, 'Sprinkles', 1)
    i = h.index(TOOLS) + len(TOOLS); return h[:i] + (status(*st) if st else '') + extra + h[i:]
TABS = N678['tabs']['html']; assert TABS == N600['tabs']['html']
TABS_OPEN = N678['moreOpen']['html']      # captured on Home, More open: Home is current
TABS_HOME = TABS_OPEN.replace('<details class="shell__more" open="">', '<details class="shell__more">'); assert TABS_HOME != TABS_OPEN
assert TABS_HOME.replace(' aria-current="page"', '').replace(' active"', '"') == TABS    # the row captured on This device, where no place is current
def main_of(inner): return f'<div class="shell__body"><main class="shell__main">{inner}</main></div>'
def win1366(head_html, main_html, h, key):
    return f'<div class="lb-win" style="height:{h}px" data-measure="{key}" data-w="1366"><div class="asw1366"><div class="shell">{head_html}{main_html}</div></div></div>'
def winn(w, h, head_html, main_html, key, tabs=TABS, cls='', after=''):
    """One window under 724, w by h: the header in the page's flow (it is not sticky there), the page, and the tab row fixed to the window's foot (the frame is its containing block)."""
    return (f'<div class="lb-win lb-win--n" style="width:{w}px;height:{h}px" data-measure="{key}" data-w="{w}"><div class="aswn"><div class="shell {cls}">{head_html}{main_html}{after}{tabs}</div></div></div>')
def stripn(w, head_html, key, cls='placeA'):
    return f'<div class="lb-win lb-win--n" style="width:{w}px" data-measure="{key}" data-w="{w}" data-strip=""><div class="aswn"><div class="shell {cls}">{head_html}</div></div></div>'
def gap(html, top=18): return f'<div style="margin-top:{top}px">{html}</div>'
def home_main(n): return '<div class="shell__body">' + n['homeMain']['html'] + '</div>'
def device_main(block, focus=True, lib47=True):
    return f'<div class="shell__body{" lib47" if lib47 else ""}"><main class="shell__main">{reading(h1(p16.PAGE_TITLE, focus), block)}</main></div>'
def SUB(what, phase):
    return (f'Drawn 2026-12-14 ({phase}). {what} Not approved. The pages are the build\'s own markup and CSS (a scratch build of main at {COMMIT} with the central store on, Playwright WebKit, coarse pointer); '
            'the new parts are the library\'s own pieces. Purple words and frames are notes and are not in the app.')

# ==== Job 2 · an address that does not exist ==========================================================================================================================================
# The words (proposals until Mark's look). Plain, short, sentence case; the title in the form of the panel's other titles ("No connection", "Sign in again").
NF_T, NF_B, NF_GO = 'Page not found', 'Sprinkles has no page at this address.', 'Home'
NF_TAB = 'Page not found · Sprinkles'
def nf_panel(focus=True, st=None): return panel(NF_T, NF_B, None, link(NF_GO, '/', st), focus)
RAW = '<div class="lb-raw"><h2>Unexpected Application Error!</h2><h3>404 Not Found</h3></div>'
assert CAP['unknown']['text'] == 'Unexpected Application Error!\n404 Not Found' and not CAP['unknown']['head'] and CAP['unknown']['links'] == 0
assert CAP['noCopyUnknown']['text'].startswith('Unexpected Application Error!') and CAP['noCopyUnknown']['apiRequests'] == [] and CAP['noCopyHome']['h1'] == 'Getting your copy'
assert 'No recipe found for this version.' in CAP['unknownRecipe']['text']

def build_panel46():
    def spec(html, key): return f'<div class="asw1366"><div style="width:600px" data-measure="{key}">{html}</div></div>'
    s = sec('46 · State panel, a fifth variant: no page at this address · proposed',
            'The State panel stands in for a page that cannot be shown, in the page\'s own place under the bar: a Page title, one line, then what the variant needs (sketch 018, page-pieces.html; four variants: Working, Done, Stopped, Signed out). An address that has no page is a fifth: a title, one line, and one Standalone link to Home. Nothing new is drawn: the panel, the heading, the line and the link are the built pieces, in the built CSS.',
            row(cell('No page · on arrival, the title has focus', spec(nf_panel(True), 'p46a'), 'The title takes focus on arrival (decision 30), so its words are said. No count, no button.', 'lb-stage--frame', 'padding:0'),
                cell('No page · at rest', spec(nf_panel(False), 'p46b'), None, 'lb-stage--frame', 'padding:0')),
            row(cell('The link · pressed', spec(nf_panel(False, 'pressed'), 'p46c'), 'The Standalone link, as approved: underline 2px pressed.', 'lb-stage--frame', 'padding:0'),
                cell('The link · focus', spec(nf_panel(False, 'focus'), 'p46d'), 'Ink ring, 4px word corner, 44px hit area behind the word (decision 35).', 'lb-stage--frame', 'padding:0')))
    notes = box('What the amendment says', [
        '<b>A fifth variant.</b> "No page": the Page title, one line of Body, and one Standalone link in the panel\'s Actions. No count, no button: nothing can be tried again.',
        '<b>Under the whole bar.</b> The four variants of Getting your copy stand under the panel\'s bar (the wordmark only; 16-CONTEXT D-14). This one stands on a device that has its copy, so the bar is the bar as built, with Places, the status item and the tools. The panel itself is the same.',
        '<b>No new CSS, no new token, no new prop.</b> <code>StatePanel.jsx</code> already takes a title, a line and actions; the link is <code>TextLink</code>. What changes is the library\'s own account of the piece ("four variants", "a page that cannot be shown yet") and its page: /components shows the fifth variant with the other four.',
        '<b>Why the State panel and not the Reading layout.</b> The Reading layout is a page with content of its own and a Back link at its head. Here there is no page: something stands in its place, which is what the State panel is for.',
        '<b>Measured</b> (WebKit, Chrome in brackets where it differs): the title %s, the line %s, the link %s, %s under the line; the panel %s at 600 wide.' % (both('p46b.h1'), both('p46b.body'), both('p46b.link'), both('p46b.linkTop', '%spx'), both('p46b.panel')),
        'Built before the page that needs it (R4_NotFound, beside this board). Not verified: nothing on the iPad, no screen reader run, nothing built.'])
    return board('Control library amendment: a State panel for an address with no page', SUB('One proposed addition to the control library (sketch 018), numbered after decision 45, for Mark\'s look with R4_NotFound (decide-unknown-address-page).', 'Phase 16'), s, notes)

def build_notfound():
    today = sec('Today, as built · not a target',
                'A mistyped address, /nothing-here, on a device that has its copy. The router has no page for it and shows its own error: no bar, no way on, the browser\'s own type. Measured on the build: no shell, no link, no button, at every width tried (1366, 724, 723, 678, 600, 507, 375).',
                p16.bleed(f'<div class="lb-win" style="height:200px" data-measure="nf0">{RAW}</div>'), cap('As built (bug-unknown-address-shows-router-error). The browser tab reads "Sprinkles".'))
    page = sec('The page · proposed',
               'The same address inside the shell. The bar is the bar as built; under it the State panel\'s fifth variant (proposed decision 46, R4_PanelNoPage) stands in the page\'s place. The title has focus on arrival. One link, to Home.',
               p16.bleed(win1366(head1366(), main_of(nf_panel(True)), 420, 'nf1')), cap('At 1366, on a device that has its copy and is not behind · the bar as built in Phase 16 · no place is current'),
               p16.bleed(win1366(head1366(('Update needed', 'attention')), main_of(nf_panel(True)), 420, 'nf2'), 28), cap('The same page on a device that is behind: the bar is whatever it is on every other page. The status item is not current here.'))
    narrow = sec('In a window under 724 · the same panel',
                 'The header and the tab row as built under 724; the panel takes the page\'s place between them. Where the sync state shows under 724 is its own question (R4_Under724) and is not drawn here.',
                 row(cell('678 wide · a Split View half of the iPad', winn(678, 460, headn(), main_of(nf_panel(True)), 'nf3'), None, 'lb-stage', 'padding:0')))
    notes = sec('Notes', 'The words, how it behaves, and what was measured.',
                tbox('The words (proposals until Mark\'s look; then they ship)', tbl(['', 'Words'], [
                    ['Title', NF_T], ['Line', NF_B], ['Link', f'{NF_GO} (to Home\'s address, /)'], ['Browser tab', f'{NF_TAB} (the recipe page\'s form, "name · Sprinkles")'],
                    ['Said aloud', f'the title, on arrival, by focus: "{NF_T}". Nothing is added to the polite region.']])),
                box('How it behaves (proposed)', [
                    '<b>Which addresses.</b> Any address the router has no page for. An address of the notebook\'s form that names no recipe or version keeps its own built page ("No recipe found for this version.", with "Back to the recipe list"); it is not changed here.',
                    '<b>A device with no copy</b> opened at such an address shows Getting your copy, as it does at every other address, and Start then lands on this page. No second panel is drawn for it. Today it does not: measured on the build, a device with no copy opened at /nothing-here shows the router\'s error and asks the central store for nothing, because the shell never mounts. The quick task puts this page inside the shell, which also puts the panel there.',
                    '<b>The address is not written on the page.</b> It is in the address bar; a long or odd one never reaches the page\'s words.',
                    '<b>Tab order:</b> the bar\'s stops as on any page, then Home. In the markup at 1366: %s.' % both('nf1.stops'),
                    '<b>No place is current</b> in Places or the tab row, and Search, Import and Export work as on any page.',
                    '<b>Made of the library only:</b> State panel, Page title, Body, Actions, Standalone link. No class or style of the page\'s own.']),
                box('Measured (the board as a plain page, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'At 1366: the bar %s tall, Search, Import and Export at %s, as built; the title %s, the line %s, the link %s; the panel %s.' % (both('nf1.barH'), both('nf1.toolsX'), both('nf1.h1'), both('nf1.body'), both('nf1.link'), both('nf1.panel')),
                    'At 678: the header %s tall and the tab row %s, as built (62 and 56); the panel %s; nothing runs past the window (%s).' % (both('nf3.barH'), both('nf3.tabsH'), both('nf3.panel'), both('nf3.overflow')),
                    'Not verified: nothing on the iPad or any device; nothing is built; no screen reader run; the Tab order was read from the markup, not walked.']))
    return board('An address that does not exist', SUB('The page for a mistyped address, inside the shell, for Mark\'s look (decide-unknown-address-page; source bug-unknown-address-shows-router-error). Its words are new and are proposals.', 'Phase 16'), today, page, narrow, notes)

# ==== Job 3 · the sync state in a window under 724 ====================================================================================================================================
# Phase 17's lines in the order the bar says them (decide-p17-bar-attention-or-offline), each with the second phrase it can carry. Under 724, as from 983 down, the item shows
# its first phrase and keeps the second in the link's name.
LINES = [('Sign in again', 'attention', '3 waiting'), ('Update needed', 'attention', '1 waiting'), ('Couldn\'t send', 'attention', '3 waiting'), ('3 things to look at', 'attention', '12 waiting'),
         ('Offline', 'offline', '3 waiting'), ('Sending', 'sending', None), ('3 changes waiting', 'waiting', None), ('Up to date', 'up-to-date', None)]
LONGEST = LINES[3]
BEHIND = ('Update needed', 'attention')
def tabs_b(open_=True, attention=True):
    """Option B: the state as a row in More's list, and the attention mark in More's tile when the state needs attention."""
    t = TABS_OPEN if open_ else TABS_HOME; sm = '<summary class="shell__place" tabindex="0">'
    dots = t[t.index(sm) + len(sm):t.index('More</summary>')]
    if attention: t = t.replace(sm + dots + 'More</summary>', sm.replace('shell__place"', 'shell__place lb-newin"') + mark('attention').replace(' class="sc-mark"', '') + 'More</summary>', 1)
    if open_:
        rowb = ('<li class="shell__more-sep" aria-hidden="true"><hr class="shell__divider"></li><li><a tabindex="0" class="shell__place lb-newin" href="/this-device"><span class="sc-status__name">This device, </span>'
                + mark('attention').replace(' class="sc-mark"', '') + 'Update needed</a></li>')
        t = t.replace('</ul></details>', rowb + '</ul></details>', 1)
    return t
def line_c(st): return f'<div class="lb-line">{status(*st)}</div>'

def build_under():
    today = sec('Today, as built · not a target',
                'Home on a device that is behind, in a window 678 wide. Under 724 the header holds the wordmark and nothing else (sketch 020 D-16), so the device says nothing: no "Update needed", no link to This device, nothing said aloud. Saves still land and wait, unseen. Phase 17\'s states would fall in the same gap.',
                row(cell('678 by 460 · as built', winn(678, 460, headn(), home_main(N678), 'u0', tabs=TABS_HOME), 'Measured on the build at 723, 678, 600, 507 and 375: no link to /this-device and an empty polite region. At 724 the item stands in the bar.', 'lb-stage', 'padding:0')))
    A = (opt('A · In the header, at its right end', True, 36) +
         '<p class="lb-cap" style="max-width:1180px">The Bar status item as approved, first in the header\'s tools, where it stands from 724 up. The header is in the page\'s flow under 724 (as built), so the item is at the top of every page and scrolls away with the wordmark. It leads to This device. No new piece.</p>' +
         row(cell('678 by 720 · a Split View half of the iPad (1366 wide)', winn(678, 720, headn(BEHIND), home_main(N678), 'uA678', cls='placeA', tabs=TABS_HOME), None, 'lb-stage', 'padding:0')) +
         row(cell('600 by 640 · a narrow Mac window', winn(600, 640, headn(BEHIND), home_main(N600), 'uA600', cls='placeA', tabs=TABS_HOME), None, 'lb-stage', 'padding:0')))
    B = (opt('B · In More', top=36) +
         '<p class="lb-cap" style="max-width:1180px">The state is a row at the foot of More\'s list, a tile like the others, and leads to This device. Closed, More\'s tile shows the attention mark in place of its three dots while the state needs attention; the quiet states (Up to date, N changes waiting, Sending, Offline) show only in the open list. Framed in purple: what is new.</p>' +
         row(cell('678 by 560 · More open', winn(678, 560, headn(), home_main(N678), 'uB1', tabs=tabs_b(True)), None, 'lb-stage', 'padding:0'),
             cell('The tab row, More closed', f'<div class="lb-win lb-win--n" style="width:540px;height:56px" data-measure="uB2" data-w="540"><div class="aswn"><div class="shell">{tabs_b(False)}</div></div></div>', 'The only sign while More is closed: a mark, no words.', 'lb-stage', 'padding:0')))
    C = (opt('C · A line of its own above the tab row', top=36) +
         '<p class="lb-cap" style="max-width:1180px">The status item on a line fixed above the tab row, where the Import error panel is fixed under 724. Always in view, on every page, however far the page is scrolled. It takes %s of the window\'s height for good.</p>' % both('uC.lineH', '%spx') +
         row(cell('678 by 560', winn(678, 560, headn(), home_main(N678), 'uC', cls='placeC', after=line_c(BEHIND), tabs=TABS_HOME), None, 'lb-stage', 'padding:0')))
    pick = sec('Where the state shows under 724 · three options · for Mark\'s pick (decide-sync-state-place-under-724)',
               'Each drawn on Home, on a device that is behind, which is the one state Phase 16 can show. The item\'s words, mark and link are the approved ones in every option.', A, B, C,
               box('A, B or C', [
                   '<b>A (recommended)</b> keeps one rule at every width: the state is the first of the bar\'s tools and leads to This device. It is the approved piece in its approved look, words included, and it stays on the wordmark\'s row down to a window 375 wide (below). Its cost: the header scrolls away under 724, so a change of state deep in a page is not seen until the top is back in view. It is still said aloud once.',
                   '<b>B</b> costs no room, but a state that needs something (Update needed, Sign in again, Couldn\'t send) is a mark on More until More is opened, and a mark with no words is what round 4 avoided in the bar. It also needs a new drawing: a state tile in More\'s list, which grows to fit the tile\'s words (%s here, 101.5 by 186 as built).' % both('uB1.more'),
                   '<b>C</b> is always in view, which A is not. It takes %s of every page\'s height at the foot, in a window that is already short, and stacks a second fixed row on the tab row.' % both('uC.lineH', '%spx'),
                   'In every option the tab row, More and the header\'s wordmark are as built, there is still no Update in the header (sketch 020 D-16), and nothing here is phone work: the frames are an iPad Split View half and a narrow Mac window.']))
    strips = ''.join(gap(stripn(678, headn((w, s, sec2)), f'uS{i}')) + cap(f'{w}' + (f' · in full "{w} · {sec2}", the second phrase kept in the link\'s name' if sec2 else '')) for i, (w, s, sec2) in enumerate(LINES))
    fit = ''.join(gap(stripn(wd, headn(LONGEST), f'uF{wd}')) + cap(f'{wd} wide') for wd in (723, 507, 375, 320))
    states = sec('Phase 17\'s states in place A',
                 'The header at 678 with each of the eight lines, in the order the bar says them when more than one is true (decide-p17-bar-attention-or-offline). Under 724 the item shows its first phrase only, as it does from 983 down (the library\'s rule, as built); the waiting count stays in the link\'s name.',
                 strips, '<div style="margin-top:32px"><span class="lb-opt">The longest first phrase, at four more widths</span></div>', fit,
                 cap('723 is the widest window under the cut; 507 is a Split View half of the iPad held upright; 375 is the narrowest window the 1366 iPad makes (Slide Over, a Split View third). At each of the three the item stays on the wordmark\'s row. At 320 (a smaller iPad\'s Slide Over) the longest phrase does not fit beside the wordmark and the item stands under it, as the header wraps today; the other phrases are in the measures below.'))
    notes = sec('Notes', 'The rule for place A, how This device is reached, and what was measured.',
                box('The rule (place A, proposed)', [
                    'Under 724 the header holds the wordmark and, at its right end, the Bar status item: whenever the bar from 724 up would hold it (in Phase 16 while the device is behind; from Phase 17 always). Nothing else joins the header: no Update, no Search, no Import, no Export (sketch 020 D-16; More holds Search).',
                    'The item shows its first phrase only; its name is whole ("This device, Update needed, 1 waiting"). Its looks are the approved ones (rest, pressed, focus, current, needs attention).',
                    'The header stands %s tall with the item or without it, so nothing moves when the item arrives or its words change. It is 62 today: its wordmark group gets the height of a control, as the seat rule gave it from 724 up (16-CONTEXT D-14). The page under it starts 6 lower, once.' % both('uA678.barH'),
                    '<b>How This device is reached:</b> by the item, as from 724 up. On This device the item is current. There is no second way in: not in More, not in the tab row.',
                    '<b>Tab order:</b> Sprinkles, the status item, the page, then the tab row. In the markup at 678, the header: %s; the tab row: %s.' % (both('uA678.headStops'), both('uA678.tabStops')),
                    '<b>Said aloud:</b> the bar\'s words, once per change, as from 724 up ("Update needed."). Today the line is said from 724 up only; it is said at every width once the item stands at every width.']),
                box('Measured (the board as a plain page with the stylesheet inlined, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'As built under 724, the board against the build: the header %s tall (62), the wordmark group %s (114 by 38), the tab row %s tall (56), a tile %s wide at 678 (135.6).' % (both('u0.barH'), both('u0.lead'), both('u0.tabsH'), both('u0.tileW')),
                    'Place A at 678: the item "Update needed" %s, its right edge %s from the window\'s (the page gutter), %s clear of the wordmark group; the header %s tall. At 600: the item %s, %s clear.' % (both('uA678.status.wh'), both('uA678.rightGutter', '%spx'), both('uA678.clear', '%spx'), both('uA678.barH'), both('uA600.status.wh'), both('uA600.clear', '%spx')),
                    'The eight lines at 678: from %s ("%s") to %s ("%s") wide; the header %s tall in every one.' % (both('uS4.status.w'), LINES[4][0], both('uS3.status.w'), LINES[3][0], both('stripsBarH')),
                    'The longest first phrase ("%s", %s wide): %s clear of the wordmark group at 723, %s at 507, %s at 375, on one row. At 320 it is on a second row (the header %s tall); there the room beside the wordmark is %s, and %s.' % (LONGEST[0], both('uS3.status.w'), both('uF723.clear', '%spx'), both('uF507.clear', '%spx'), both('uF375.clear', '%spx'), both('uF320.barH'), both('fit320.room', '%spx'), both('fit320.which')),
                    'Option B: More\'s list %s with the state tile, %s as built. Option C: the line %s tall, its top %s above the window\'s foot, the item in it %s.' % (both('uB1.more'), '101.5 by 186', both('uC.lineH', '%spx'), both('uC.lineFromFoot', '%spx'), both('uC.lineStatus')),
                    'Not verified: nothing on the iPad, in Split View, Slide Over or Stage Manager, or in the Mac\'s Safari; nothing is built; no screen reader run; the Tab order was read from the markup, not walked. Not drawn: the iPhone (phone work is deferred), any creation or authoring surface, and the status item\'s pressed and focus looks, which are R4_States\'s.']))
    return board('The sync state in a window under 724', SUB('Where the sync state shows, and how This device is reached, in a narrow window on the iPad or the Mac, for Mark\'s pick (decide-sync-state-below-724; 16-UI-REVIEW.md finding 2). Not phone work.', 'for Phase 17\'s planning'), today, pick, states, notes)

# The sentence under 724 (proposals). From 724 up nothing changes: "…Update shows in the bar when it is ready. You can still read and export." (approved, as built).
S1_WAIT = 'This device has an older Sprinkles. Update shows here when it is ready. You can still read.'
S1_READY = 'This device has an older Sprinkles. Changes are saved here and send after you update. You can still read.'
S2_PAGE = 'This device has an older Sprinkles. Changes are saved here and send after you update. Update it in a wider window.'
P1_WAIT = 'This device has an older Sprinkles. Update shows here when it is ready, then your copy comes.'
P2_PANEL = 'This device has an older Sprinkles. Update it in a wider window, then your copy comes.'
CUR = ('Update needed', 'attention', None, True)
def page_win(w, h, text, action, key, lib47=True, st=CUR, cls='placeA'):
    return winn(w, h, headn(st), device_main(state_block('attention', 'Update needed', text, None, action), lib47=lib47), key, cls=cls)
def panel_win(w, h, text, actions, key):
    return winn(w, h, headn(plain=True), main_of(panel(p16.OLD_T, text, None, actions, True)), key, tabs='', cls='placeA')

def build_underpage():
    today = sec('Today, as built · not a target',
                'This device on a device that is behind, in a window 600 wide, reached by typing its address (nothing leads to it under 724). Two things are wrong: the block says "Update shows in the bar when it is ready", and under 724 the bar never shows Update (sketch 020 D-16), nor does the page; and the State block is 640 wide whatever the window, so under 680 it runs past the window\'s edge and the page scrolls sideways.',
                row(cell('600 by 420 · as built', page_win(600, 420, p16.BEHIND_WAIT, '', 'p0', lib47=False, st=None, cls=''), 'Measured on the build: the block 640 by 121.2 at x 20; the page 660 wide in a window of 600, 507 or 375. It also says "You can still read and export", and there is no Export under 724.', 'lb-stage', 'padding:0')))
    one = (opt('A · Update shows on the page', True, 36) +
           '<p class="lb-cap" style="max-width:1180px">Under 724 the header still has no Update (D-16 stands for the offer). A device that is behind is a different case: it needs the update, so This device and the Too old panel offer their own Update at every width, as they do from 724 up. Before the new build has arrived the sentence says where it will show: here.</p>' +
           row(cell('678 by 420 · before the new build has arrived', page_win(678, 420, S1_WAIT, '', 'p1a'), 'No button (the library has no disabled state).', 'lb-stage', 'padding:0')) +
           row(cell('678 by 460 · with the new build waiting', page_win(678, 460, S1_READY, btn('Update'), 'p1b'), 'Update in the State block, under the words (proposed decision 47). Pressed, it reads "Updating" and the page reloads, as from 724 up.', 'lb-stage', 'padding:0')) +
           row(cell('600 by 460 · with the new build waiting', page_win(600, 460, S1_READY, btn('Update'), 'p1c'), None, 'lb-stage', 'padding:0')))
    two = (opt('B · No Update under 724; the sentence sends the maker to a wider window', top=36) +
           '<p class="lb-cap" style="max-width:1180px">D-16 read to the letter: under 724 nothing offers Update, here or in the header. The sentence says where it can be done, in the words the phone pages already use ("in a wider window"). One sentence, with the new build waiting or not.</p>' +
           row(cell('678 by 420', page_win(678, 420, S2_PAGE, '', 'p2'), None, 'lb-stage', 'padding:0')))
    pick = sec('What the Update sentence says under 724 · two options · for Mark\'s pick (decide-update-sentence-under-724)',
               'Drawn with the status item in place A (R4_Under724), current on its own page. From 724 up nothing changes: the approved sentence stays as built.', one, two,
               box('A or B', [
                   '<b>A (recommended)</b> lets a behind device in a narrow window update where it is told it must. The header rule of D-16 is untouched; what changes is that the page\'s own Update, which Phase 16 built for 724 and up, also shows under 724.',
                   '<b>B</b> changes no behaviour, only words. The maker must widen the window (or leave Split View) to update; where the window cannot be widened, the new build still starts once Sprinkles has been closed and opened again (15-CONTEXT D-08).',
                   '<b>Either way the last sentence changes under 724:</b> "You can still read and export." is not true there, because Export is not offered under 724 (PHONE-01). A says "You can still read."; B ends on the wider window.']))
    pan = sec('The Too old panel under 724 · the same pick',
              'A device with no copy yet whose Sprinkles is too old for it (R4_Copy). Its bar under 724 is the wordmark as plain text and no tab row, as built. Drawn for option A; option B\'s sentence is in the table below.',
              row(cell('678 by 380 · A, before the new build has arrived', panel_win(678, 380, P1_WAIT, None, 'pp1'), None, 'lb-stage', 'padding:0')),
              row(cell('678 by 420 · A, with the new build waiting', panel_win(678, 420, p16.OLD_B, btn('Update'), 'pp2'), 'The approved sentence and the panel\'s own Update, as from 724 up.', 'lb-stage', 'padding:0')))
    p17 = sec('Phase 17 on this page under 724 · the State block with its action',
              'Two of R4_Page\'s blocks at 600, with their approved words, to show the block in a narrow column: the action under the words, at the words\' left edge (proposed decision 47, R4_BlockNarrow). The rest of R4_Page (To look at, Sign-in, the policy link) is not redrawn here.',
              row(cell('600 by 400 · 3 changes waiting', winn(600, 400, headn(('3 changes waiting', 'waiting', None, True)), device_main(p16.sblock('waiting')), 'p3a', cls='placeA'), None, 'lb-stage', 'padding:0')),
              row(cell('600 by 400 · Up to date', winn(600, 400, headn(('Up to date', 'up-to-date', None, True)), device_main(p16.sblock('up')), 'p3b', cls='placeA'), None, 'lb-stage', 'padding:0')))
    notes = sec('Notes', 'The words and what was measured.',
                tbox('The words under 724 (proposals until Mark\'s pick; from 724 up the approved words stay)', tbl(['Where', 'From 724 up (approved, as built)', 'Under 724 · A', 'Under 724 · B'], [
                    ['This device, before the new build has arrived', p16.BEHIND_WAIT, S1_WAIT, S2_PAGE],
                    ['This device, with the new build waiting', p16.BEHIND_A + ' Button: Update', S1_READY + ' Button: Update', S2_PAGE + ' No button'],
                    ['Too old panel, before the new build has arrived', p16.OLD_WAIT, P1_WAIT, P2_PANEL],
                    ['Too old panel, with the new build waiting', p16.OLD_B + ' Button: Update', p16.OLD_B + ' Button: Update', P2_PANEL + ' No button']])),
                box('Where the words come from', [
                    '"here" is the approved block\'s own word ("Changes are saved here"). "in a wider window" is the phone pages\' ("Done in a wider window.", "Finish it in a wider window."). "You can still read." is the approved sentence without "and export".',
                    'A third way, not drawn: one sentence at every width ("Update shows here when it is ready."), which would change the approved words from 724 up as well. Say so in a note if you want it.']),
                box('Measured (the board as a plain page with the stylesheet inlined, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'As built at 600, the board against the build: the State block %s at x %s (640 by 121.2 at x 20), running %s past the window\'s edge.' % (both('p0.state'), both('p0.stateX'), both('p0.stateOver', '%spx')),
                    'A at 678: the block %s before the build arrives, %s with Update under the words; Update %s, its left edge on the words\' (%s apart). At 600: the block %s. Nothing runs past the window (%s).' % (both('p1a.state'), both('p1b.state'), both('p1b.button'), both('p1b.btnToWords', '%spx'), both('p1c.state'), both('p1c.overflow')),
                    'B at 678: the block %s. The panel at 678: its line %s wide in %s line(s); Update %s.' % (both('p2.state'), both('pp1.bodyW', '%spx'), both('pp1.bodyLines'), both('pp2.button')),
                    'Phase 17 at 600: "3 changes waiting" %s with Send now %s under the words.' % (both('p3a.state'), both('p3a.button')),
                    'Not verified: nothing on the iPad or any device; nothing is built; no new build was taken and no Update was pressed; no screen reader run.']))
    return board('This device under 724, and the Update sentence', SUB('What This device and the Too old panel say under 724, where the bar cannot show Update, for Mark\'s pick (decide-sync-state-below-724; state machine audit of 2026-12-14, claim 2). Not phone work.', 'for Phase 17\'s planning'), today, pick, pan, p17, notes)

def build_block47():
    def col(w, block, key, lib=True): return f'<div class="aswn"><div class="lb-col{" lib47" if lib else ""}" style="width:{w}px" data-measure="{key}" data-col="{w}">{block}</div></div>'
    wait = lambda: p16.sblock('waiting'); plain = lambda: state_block('attention', 'Update needed', S1_WAIT)
    s = sec('47 · The State block in a narrow column · proposed',
            'The State block is 640 wide (<code>--app-col-page</code>) whatever it stands in. In a window under 680 that is wider than the page\'s column, so it runs past the window and the page scrolls sideways (measured on the build at 600, 507 and 375). Proposed: under 724 the block is as wide as its column, never wider than 640, and its action stands under the words, at the words\' left edge. From 724 up nothing changes. The dashed frame is the column.',
            row(cell('As built · a column of 560 (a window of 600) · for comparison only', col(560, wait(), 'b0', False), 'The block is 640 in a column of 560.', 'lb-stage', 'padding:0')),
            row(cell('Proposed · a column of 638 (a window of 678)', col(638, wait(), 'b1'), None, 'lb-stage', 'padding:0')),
            row(cell('Proposed · a column of 560 (a window of 600)', col(560, wait(), 'b2'), None, 'lb-stage', 'padding:0'), ),
            row(cell('Proposed · a column of 335 (a window of 375)', col(335, wait(), 'b3'), None, 'lb-stage', 'padding:0'),
                cell('Proposed · no action · a column of 335', col(335, plain(), 'b4'), None, 'lb-stage', 'padding:0')),
            f'<div class="lb-box"><h4>As StateBlock.css would carry it</h4><pre class="lb-pre">{LIB47_SHOWN}</pre></div>')
    notes = box('What the amendment says', [
        '<b>Under 724 only</b>, at 723.98, a cut the build already has. From 724 up the block is as approved: 640 wide, the action to the right of the words.',
        '<b>The action under the words</b> at every width under 724, not only where the row runs out of room: one rule, and the block does not change shape as a window is dragged.',
        '<b>Nothing else changes:</b> the mark, the lead, the line, the Result line, the padding, the border and the corner are as built. Existing tokens only.',
        '<b>Measured</b> (WebKit, Chrome in brackets where it differs): as built %s in a column of 560, %s past it. Proposed: %s at 638, %s at 560, %s at 335; the action %s, its left edge %s from the words\'; without an action %s at 335.' % (both('b0.state'), both('b0.over', '%spx'), both('b1.state'), both('b2.state'), both('b3.state'), both('b3.button'), both('b3.btnToWords', '%spx'), both('b4.state')),
        'Known and left alone: from 724 to 735 the page\'s column is 628 to 639 wide and the block, at 640, stands up to 12 into the page\'s right gutter. It does not reach the window\'s edge.',
        'Built before the page shows under 724 (R4_Under724Page). Not verified: nothing on the iPad, nothing built.'])
    return board('Control library amendment: the State block in a narrow column', SUB('One proposed addition to the control library (sketch 018), numbered after proposed decision 46, for Mark\'s look (decide-sync-state-below-724).', 'for Phase 17\'s planning'), s, notes)

TITLES = {'R4_PanelNoPage': 'v2.1 round 4 · C1 · Library amendment: a State panel for an address with no page (for Mark\'s look)',
          'R4_NotFound': 'v2.1 round 4 · C2 · An address that does not exist: the page, in the shell (for Mark\'s look)',
          'R4_Under724': 'v2.1 round 4 · C3 · The sync state under 724: where it shows (for Mark\'s pick)',
          'R4_Under724Page': 'v2.1 round 4 · C4 · This device under 724 and the Update sentence (for Mark\'s pick)',
          'R4_BlockNarrow': 'v2.1 round 4 · C5 · Library amendment: the State block in a narrow column (for Mark\'s look)'}
BUILD = (('R4_PanelNoPage', build_panel46), ('R4_NotFound', build_notfound), ('R4_Under724', build_under), ('R4_Under724Page', build_underpage), ('R4_BlockNarrow', build_block47))
assert all(len(t) < 120 for t in TITLES.values())
ROW2 = ('R4_Page', 'R4_Notices', 'R4_Narrow', 'R4_SignOut', 'R4_ToolsList')
TITLE_NOTE = ('v2.1 design round 4: the sync state in the bar (Phases 16 to 18). Top row, Part A (Phase 16): where it lives, its five states, Getting your copy, Update needed. Second row, Part B (Phases 17 and 18): '
              'the page it leads to, the notices, Sign out; and option C for the bar from 724 to 1099 (B3) with the library\'s Bar list (B5). Third row, 2026-12-14, for Mark\'s look and picks: an address that does not exist '
              '(C1, C2) and the sync state under 724 (C3 to C5); A4 has a new section, This device when the device is not behind.')

def build_boards(out, plain=False, only=None):
    sizes = {}; c = css()
    if plain: c = c.replace(p15.CAVEAT_BLOB, p15.CAVEAT_LOCAL)
    for key, fn in BUILD:
        if only and key not in only: continue
        b = fn(); h = max(int(PM.get(e, {}).get('heights', {}).get(key, 3000)) for e in ('webkit', 'chromium'))
        if plain: open(f'{out}/measure-{key}.html', 'w').write(f'<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0}}{c}</style></head><body>{b}</body></html>')
        else:
            assert h <= CAP_H, (key, h); open(f'{out}/project/{key}.dc.html', 'w').write(printstart.board(TITLES[key], b, 1366, h, c))
        sizes[key] = (1366, h)
    return sizes

if __name__ == '__main__':
    out = sys.argv[2]; os.makedirs(out + '/project', exist_ok=True); only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
    if sys.argv[1] == 'measure': print(build_boards(out, plain=True))
    else:
        raw = open(sys.argv[1]).read(); cv = json.loads(raw); sizes = build_boards(out, only=only); B = cv['boards']
        page = next(p['id'] for p in cv['pages'] if p['name'] == PAGE_NAME)
        # R4_Behind grew by its new section (p16.py): its height, and the second row moved down to stand 900 under the top row's tallest board, as p16.py first placed it.
        B['R4_Behind.dc.html']['h'] = max(int(p16.PM.get(e, {}).get('heights', {}).get('R4_Behind', 0)) for e in ('webkit', 'chromium'))
        top = max(B[k + '.dc.html']['h'] for k, _ in p16.BUILD_A); y2 = top + 900
        for k in ROW2: B[k + '.dc.html']['y'] = y2
        # The third row: 900 under the second row's tallest board, 240 apart, left to right in BUILD's order. A board already placed keeps its place (Mark may have moved it).
        y3 = y2 + max(B[k + '.dc.html']['h'] for k in ROW2) + 900; x = 0
        for key, _ in BUILD:
            fn = key + '.dc.html'
            if key in sizes or fn in B:
                w, h = sizes.get(key, (B.get(fn, {}).get('w', 1366), B.get(fn, {}).get('h', 3000)))
                B[fn] = {**dict(page=page, x=x, y=y3), **B.get(fn, {}), 'w': w, 'h': h, 'title': TITLES[key]}
                if fn not in cv['order']: cv['order'].append(fn)
            x += 1366 + 240
        cv['notes']['r4-title']['text'] = TITLE_NOTE
        json.dump(cv, open(out + '/project/canvas.json', 'w'), indent=1 if raw.startswith('{\n "') else None, ensure_ascii=False); print(page, sizes)
