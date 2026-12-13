# Sid, 2026-12-13 (v2.1 design round 4, Phase 17): option C of decide-p17-bar-724-to-1099, which Mark chose on 2026-12-13 over the recommended B. Two boards on the canvas page
# "v2.1 round 4: sync in the bar", for Mark's look (source decide-p17-bar-724-to-1099). NOT APPROVED.
#   R4_Narrow     Redrawn with C only: from 1099 down to 724, Search, Import and Export fold into one Tools button with a list; at 1024, 900, 760 and 724 with the typical and
#                 the longest status line beside Update; at the cuts (1100 and 1099, 984 and 983); the list open over Home at 1024 and 724; the bar with no change, for comparison.
#                 It replaces p16.py's board of the same name, which drew A, B and C as options (p16.py no longer writes it; build_narrow stays there as the record of A and B).
#   R4_ToolsList  The library piece C needs, proposed sketch 018 decision 45: the Bar list, a Bar button that opens a list of bar tools under it. Every state in the App look,
#                 how it opens and closes, the iPad Tab path, what a screen reader hears, and its CSS and markup.
# As built: p16-capture.mjs (the bar and Home, a scratch build of main at eebcbab1) and p16c-capture.mjs (Home at 1024 and 724 from the same build: the same markup as at 1366).
# The build's stylesheet writes its width conditions in range syntax, "(width<=1099.98px)", which cssscope.resolve_media does not read (it reads max-width and min-width only),
# so p15.py and p16.py drop every one of those blocks. This file rewrites them to max-width and min-width first (ranges()), then resolves the stylesheet for the width a
# frame stands at: 1024 for every bar strip and the 1024 window (no rule that touches the bar changes from 724 to 1589: checked, and measured against the build's bar), 724
# for the 724 window.
#   python3 p16c.py measure <out> ; node p16c-measure.mjs <out> ; python3 p16c.py <canvas.json read from the artifact root> <out>
# Nothing is snapshotted until Mark approves; then R4_Narrow goes to sketch 021 and R4_ToolsList to sketch 018.
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import p16, p15, printstart
from cssscope import TOK, resolve_media, scope_css, _block_end, _top_commas
CAP = p16.CAP
CAPC = json.load(open(HERE + '/p16c-capture.json'))
PM = json.load(open(HERE + '/p16c-measure.json')) if os.path.exists(HERE + '/p16c-measure.json') else {}
CAP_H = 8000
COMMIT = CAP.get('commit')
sec, box, cell, row, board = p15.sec, p15.box, p15.cell, p15.row, p15.board
cap, tbox, tbl = p16.cap, p16.tbox, p16.tbl

# ---- the build's stylesheet at a given width ---------------------------------------------------------------------------------------------------------------------------------------
def ranges(css):
    css = re.sub(r'\(width\s*<=\s*([\d.]+)px\)', r'(max-width:\1px)', css)
    return re.sub(r'\(width\s*>=\s*([\d.]+)px\)', r'(min-width:\1px)', css)
def app_css_at(width, scope):
    """p15.app_css, with the range conditions read, resolved for `width` with a coarse pointer and scoped to `scope`. The @font-face rules are left to css()."""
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

# ---- 45 · the Bar list (proposed): new BarList.jsx and BarList.css. Every value reads an existing token; no new token. ------------------------------------------------------------------
# The Tools button is the library's Bar button (decision 41) with aria-expanded; open, it holds the pressed look (busy is the pressed look held with the label changed; open is
# the pressed look held with the label kept). The list hangs 6 below the bar's foot at the button's right edge, where the Import error panel stands (sketch 011 decision 52 B),
# on the App ground with a hairline and the control radius, no shadow, no scrim (the Import error panel and More's open list are drawn the same way). Each row is the Bar
# button's drawing at the list's width: a link where the tool goes somewhere (Search), a button where it does something (Import, Export).
BARLIST_CSS = '''
.sc-barlist{position:relative;display:inline-flex}
.sc-barlist > .sc-barbtn.sc-barbtn[aria-expanded="true"]{background:var(--app-surface-pressed)}
.sc-barlist__list{position:absolute;z-index:var(--app-z-import-errors);inset-block-start:calc(100% + 2 * var(--gap-xs) + var(--app-rule-row));inset-inline-end:0;box-sizing:border-box;display:flex;flex-direction:column;width:max-content;min-width:100%;margin:0;padding:var(--gap-xs);list-style:none;background:var(--app-background);border:var(--app-rule-row) solid var(--app-divider);border-radius:var(--app-radius-control)}
.sc-barlist__list > li{display:flex;margin:0;padding:0}
.sc-baritem{box-sizing:border-box;appearance:none;-webkit-appearance:none;display:flex;flex:1 1 auto;align-items:center;gap:var(--gap-xs);min-height:var(--touch-min);margin:0;padding:var(--gap-s) var(--gap-m);border:0 solid transparent;border-radius:var(--app-radius-control);background:none;color:var(--app-text);font-family:var(--face-grotesk);font-size:var(--app-size-meta);font-weight:400;line-height:normal;white-space:nowrap;text-decoration:none;text-align:start;cursor:pointer}
.sc-baritem.sc-baritem{border-width:0;padding:var(--gap-s) var(--gap-m)}
.sc-baritem > svg{flex:none;width:var(--app-size-icon);height:var(--app-size-icon)}
@media (hover: hover){.sc-baritem:hover{background:var(--app-surface-subtle)}}
.sc-baritem[data-state="hover"]{background:var(--app-surface-subtle)}
.sc-baritem[aria-current="page"]{background:var(--app-surface-subtle)}
.sc-baritem.sc-baritem:active,.sc-baritem.sc-baritem[data-state="pressed"]{background:var(--app-surface-pressed)}
'''
NOTE5 = '''
.asw1024 .shell,.asw724 .shell{min-height:0}
.asw1024 .shell__head,.asw724 .shell__head{position:static}
.lb-end{box-sizing:border-box;width:290px}
.lb-end .shell__head{justify-content:flex-end}
.lb-pre{margin:6px 0 0;padding:10px 12px;background:#f6f3f7;border-radius:4px;font:400 11.5px/16px ui-monospace,Menlo,monospace;color:#141414;white-space:pre-wrap;word-break:break-word}
.lb-badge{display:inline-block;min-width:18px;margin-right:6px;padding:0 4px;border-radius:9px;background:#7a2e8e;color:#fff;font:700 11px/18px var(--face-grotesk);text-align:center}
'''
def css(narrow=False):
    fonts = ''.join(re.findall(r'@font-face\{[^}]*\}', CAP['css']['text'].replace('url(/fonts/caveat-regular.woff2)', 'url(%s)' % p15.CAVEAT_BLOB)))
    c = resolve_media(TOK, 1366, True) + fonts + app_css_at(1024, '.asw1024') + scope_css(resolve_media(BARLIST_CSS, 1024, True), '.asw1024')
    if narrow: c += app_css_at(724, '.asw724') + scope_css(resolve_media(BARLIST_CSS, 724, True), '.asw724')
    return c + p15.NOTE + p16.NOTE4 + NOTE5 + '[hidden]{display:none !important}'

# ---- the markup ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
H = CAP['head']['html']
def _tool(words):
    """The icon the built bar draws before `words`: the last <svg> before the words, up to its close."""
    e = H.index('</svg>' + words + '<') + len('</svg>'); return H[H.rindex('<svg', 0, e):e]
ICON = {w: _tool(w) for w in ('Search', 'Import', 'Export')}
TOOLS_SVG = '<svg class="sc-barbtn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 7h16"></path><path d="M4 12h16"></path><path d="M4 17h16"></path></svg>'
_n = [0]
def item(words, st=None, current=False):
    s = f' data-state="{st}"' if st else ''
    if words == 'Search':
        c = ' aria-current="page"' if current else ''
        return f'<li><a tabindex="0" class="sc-ring sc-baritem" href="/search"{c}{s}>{ICON[words]}Search</a></li>'
    return f'<li><button type="button" class="sc-ring sc-baritem" tabindex="0"{s}>{ICON[words]}{words}</button></li>'
def barlist(open_=False, btn=None, items=None, current=False):
    """The Bar list as BarList.jsx would write it. Closed, the list is left out of the markup and the button carries no aria-controls (no reference to an id that is not there)."""
    s = f' data-state="{btn}"' if btn else ''
    if not open_:
        return f'<div class="sc-barlist"><button type="button" class="sc-ring sc-barbtn" tabindex="0" aria-expanded="false"{s}>{TOOLS_SVG}Tools</button></div>'
    _n[0] += 1; lid = f'bar-tools-{_n[0]}'; items = items or {}
    rows = ''.join(item(w, items.get(w), current and w == 'Search') for w in ('Search', 'Import', 'Export'))
    return (f'<div class="sc-barlist"><button type="button" class="sc-ring sc-barbtn" tabindex="0" aria-expanded="true" aria-controls="{lid}"{s}>{TOOLS_SVG}Tools</button>'
            f'<ul class="sc-barlist__list" id="{lid}" role="list">{rows}</ul></div>')
def short(words): return words.split(' · ')[0]
def bar(w, words=None, state=None, upd='rest', fold=None, shorten=True, **kw):
    """The built bar at width w (724 to 1589 draws one bar; only the room changes). From 1099 down (or fold=True) Search, Import and Export give their place to the Bar list;
    from 983 down the status item says its first phrase only. The hidden file input stays in the tools, outside the list."""
    fold = (w <= 1099) if fold is None else fold
    h = p16.head((short(words) if (shorten and w <= 983) else words, state) if words else None, upd)
    if fold:
        i = h.index('<a tabindex="0" class="shell__place" href="/search"'); j = h.index('<input', i)
        h = h[:i] + barlist(**kw) + h[j:]
    return h

# ---- frames ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
def pm(path, fmt='%s', eng='webkit'):
    v = PM.get(eng, {})
    for k in path.split('.'): v = v.get(k, {}) if isinstance(v, dict) else {}
    return 'not yet measured' if v in ({}, None) else fmt % (tuple(v) if isinstance(v, list) else v)
def both(path, fmt='%s'):
    w, c = pm(path, fmt, 'webkit'), pm(path, fmt, 'chromium')
    return w if w == c or c == 'not yet measured' else f'{w} ({c} in Chrome)'
def nstrip(head_html, w, key):
    over = ' lb-over' if PM.get('webkit', {}).get(key, {}).get('fits') == 'no' else ''
    return f'<div class="lb-narrow{over}" style="width:{w}px" data-measure="{key}" data-w="{w}"><div class="asw1024"><div class="shell">{head_html}</div></div></div>'
def nwin(head_html, w, h, key, main=None):
    main = main if main is not None else CAPC['home%d' % w]['main']['html']
    return (f'<div class="lb-win" style="width:{w}px;height:{h}px" data-measure="{key}" data-w="{w}" data-open=""><div class="asw{w}"><div class="shell">{head_html}'
            f'<div class="lb-clip" style="height:{h - 57}px">{main}</div></div></div></div>')
def spec(html, key, h=236):
    """A specimen: the right end of the bar at 1024 (the list hangs from the bar's foot), 290 wide."""
    return f'<div class="asw1024"><div class="shell lb-end" style="height:{h}px" data-measure="{key}"><header class="shell__head"><div class="shell__tools">{html}</div></header></div></div>'
def scell(tag, html, key, say=None, h=236): return cell(tag, spec(html, key, h), say, 'lb-stage--frame', 'padding:0')
def gap(html, top=18): return f'<div style="margin-top:{top}px">{html}</div>'

TYP = ('3 changes waiting', 'waiting'); LONG = ('3 things to look at · 12 waiting', 'attention')
WIDTHS = (1024, 900, 760, 724)
def SUB(what):
    return (f'v2.1 design round 4, drawn 2026-12-13 for Mark\'s look (Phase 17; decide-p17-bar-724-to-1099, option C). {what} Not approved. The bar is the build\'s own markup and CSS (a scratch build of main at {COMMIT}, '
            'Playwright WebKit, coarse pointer), the stylesheet read for the width each frame stands at; the new parts are the library\'s own pieces. Purple words and frames are notes and are not in the app.')

def build_narrow():
    grid = []
    for w in WIDTHS:
        for li, (words, st) in enumerate((TYP, LONG)):
            shown = short(words) if w <= 983 else words
            grid.append(gap(nstrip(bar(w, words, st), w, f'c{w}{li}')) + cap(f'{w} wide · "{shown}" · Update · Tools'))
    c = sec('C · From 1099 down, Search, Import and Export fold into Tools',
            'One Bar button, "Tools", stands where Export stood, last in the bar, its right edge on the gutter. Its list holds the three (R4_ToolsList, proposed library decision 45). Update and the status item stand left of it, as at 1366, and keep their words. From 983 down the status item says its first phrase only ("3 things to look at"); the page says the rest, and the link\'s name keeps both phrases. One row, 57 tall; nothing moves when the state changes.',
            ''.join(grid))
    cuts = sec('At the cuts', 'Tools from 1099 down, the three tools from 1100 up; the first phrase only from 983 down. Both cuts are ones the build already has (shell.css and the page CSS cut at 1099.98 and 983.98), so the bar adds no new width. Drawn with the longest line, the hardest case.',
               gap(nstrip(bar(1100, *LONG), 1100, 'k1100'), 16) + cap('1100 wide · as today: Search, Import and Export, with the status item and Update left of them'),
               gap(nstrip(bar(1099, *LONG), 1099, 'k1099')) + cap('1099 wide · Tools'),
               gap(nstrip(bar(984, *LONG), 984, 'k984')) + cap('984 wide · Tools, the whole line'),
               gap(nstrip(bar(983, *LONG), 983, 'k983')) + cap('983 wide · Tools, the first phrase only'))
    opened = sec('Open: where the list stands',
                 'Over the page, 6 below the bar\'s foot, its right edge on the gutter under Tools: the place the Import error panel takes (sketch 011 decision 52 B), so opening the list closes that panel. On the App ground with a hairline and the 10px corner, no shadow and no scrim; the page under it stays live and is not dimmed. The bar does not move or grow.',
                 gap(nwin(bar(1024, *TYP, open_=True, btn='focus'), 1024, 460, 'o1024'), 16),
                 cap('1024 wide (the iPad held upright), Home · opened with Enter: focus stays on Tools, the list follows it in the Tab order'),
                 gap(nwin(bar(724, *TYP, open_=True, items={'Search': 'focus'}), 724, 460, 'o724'), 28),
                 cap('724 wide, Home · one Tab later: focus on Search'))
    built = []
    for w in WIDTHS:
        for li, (words, st) in enumerate((TYP, LONG)):
            built.append(gap(nstrip(bar(w, words, st, fold=False, shorten=False), w, f'b{w}{li}')) + cap(f'{w} wide · "{words}" · Update'))
    asb = [gap(nstrip(bar(w, upd=None, fold=False), w, f'a{w}')) + cap(f'{w} wide · as built today, nothing added') for w in (1024, 724)]
    comp = sec('For comparison, not a target: the bar with no change',
               'The status item and Update added to the bar as built, as R4_Narrow first drew it: from 1024 with the longest line down, the tools run past the gutter or into the wordmark group (a red frame is a note). Then the bar exactly as built, to check the drawing against the build.',
               ''.join(built) + ''.join(asb))
    rows_ = [[NAME(k), both(f'{k}.clear', '%spx'), both(f'{k}.rightGutter', '%spx'), both(f'{k}.tools', '%s'), both(f'{k}.fits')] for k in CKEYS()]
    notes = sec('Notes', 'The rule, the Tab order, and what was measured.',
                box('The rule (shell.css and Shell.jsx; a change to the shell\'s own tools, as decision 15 was, a named exception to COMP-04)', [
                    'From 1099 down to 724 the bar holds Tools in place of Search, Import and Export, and the three stand only in Tools\' list. From 1100 up Tools is not in the markup and the three stand as today. Below 724 the bar has no tools (sketch 020 D-16); More holds Search.',
                    'Tools is last in the bar\'s tools, its right edge on the gutter (48), where Export stood. The status item and Update stand left of it, 20 apart, and grow to the left.',
                    'From 983 down the status item shows its first phrase only; the second phrase (the waiting count) stays in the link\'s name, so a screen reader still hears "This device, 3 things to look at, 12 waiting". Above 983 nothing changes.',
                    'The list closes on a route change, when the window crosses 1100 or 724, when the fly-out opens, and when the Import error panel opens. The hidden file input stays in the tools, outside the list, so Import keeps working after the list closes.']),
                box('Tab order (the Tab path through the list: R4_ToolsList)', [
                    'Closed: Places, Sprinkles, the status item, Update (when offered), Tools, then the page.',
                    'Open: Places, Sprinkles, the status item, Update, Tools, Search, Import, Export, then the page. %s' % ('Measured on the 1024 window, DOM order, WebKit: ' + pm('tab.order') if PM else '')]),
                tbox('Measured (each frame as a plain page, coarse pointer; WebKit, Chrome in brackets where it differs). Clear: room between the wordmark group and the first item (20 wanted); gutter: room right of the last tool (48 as built); tools: where the right end stands.',
                     tbl(['Strip', 'Clear', 'Gutter', 'Tools', 'Fits'], rows_)),
                box('Measured, the open list and the build', [
                    'At 1024: the list %s, its top %s below the bar\'s foot, its right edge %s from the window\'s. Words of Home under it: %s (it stands over the lead block\'s top right corner).' % (both('o1024.list'), both('o1024.below', '%spx'), both('o1024.right', '%spx'), both('o1024.under')),
                    'At 724: the list %s, its top %s below the bar\'s foot, its right edge %s from the window\'s. Words of Home under it: %s.' % (both('o724.list'), both('o724.below', '%spx'), both('o724.right', '%spx'), both('o724.under')),
                    'Tools %s; its words and icon as Update\'s (14/400, icon 20).' % both('c10240.toolsBtn'),
                    'The longest line, whole, needs %s with Tools beside Update; the first-phrase cut stands at 983, the nearest cut the build has above that.' % both('fullFrom', '%spx'),
                    'The bar exactly as built, drawn at 1024: Search, Import, Export at x %s (the build in WebKit, measured by p16-capture.mjs: %s); at 724: %s (the build in WebKit: %s).' % (both('a1024.toolsX'), ', '.join(str(i['x']) for i in CAP['barAt']['1024']['items']), both('a724.toolsX'), ', '.join(str(i['x']) for i in CAP['barAt']['724']['items']))]),
                box('Not verified', ['Nothing on the iPad, upright or in Split View or Stage Manager; no screen reader run; nothing is built. The Tab order was walked in Playwright on the board, not on the iPad with the Magic Keyboard. Escape and an outside tap are drawn, not run.']))
    return board('The bar from 724 to 1099: Search, Import and Export fold into Tools', SUB('Option C, redrawn for Mark\'s look: at 1024, 900, 760 and 724 with the typical and the longest line beside Update; the cuts; the list open; the bar with no change.'),
                 c, cuts, opened, comp, notes)
def CKEYS(): return [f'c{w}{li}' for w in WIDTHS for li in (0, 1)] + ['k1100', 'k1099', 'k984', 'k983'] + [f'b{w}{li}' for w in WIDTHS for li in (0, 1)]
def NAME(k):
    if k[0] == 'k': return f'Cut · {k[1:]} · longest'
    return f"{'C' if k[0] == 'c' else 'No change'} · {k[1:-1]} · {'typical' if k[-1] == '0' else 'longest'}"

def build_library():
    closed = sec('45 · The Bar list · proposed',
                 'A Bar button (decision 41) that opens a list of bar tools under it. The bar from 1099 down needs it (decide-p17-bar-724-to-1099, option C): "Tools" holds Search, Import and Export. A disclosure, not an app menu: the button says whether it is open (aria-expanded), and the list is a plain list of a link and two buttons that Tab walks in order. App look only; it never prints (it stands in the bar). New BarList.jsx and BarList.css; existing tokens only, no new token, no shadow, no scrim.',
                 row(scell('Rest', barlist(), 'l-rest', h=57), scell('Hover · fine pointer only, subtle surface', barlist(btn='hover'), 'l-hover', h=57),
                     scell('Pressed · the pressed surface', barlist(btn='pressed'), 'l-pressed', h=57), scell('Focus · ink ring, 10px corner', barlist(btn='focus'), 'l-focus', h=57)),
                 row(scell('Open · the pressed look held, words kept', barlist(True), 'l-open'), scell('Open, Tools focused', barlist(True, btn='focus'), 'l-openfocus'),
                     scell('Open, Search focused', barlist(True, items={'Search': 'focus'}), 'l-row-focus')),
                 row(scell('A row, hover · fine pointer only', barlist(True, items={'Import': 'hover'}), 'l-row-hover'), scell('A row, pressed', barlist(True, items={'Import': 'pressed'}), 'l-row-pressed'),
                     scell('On the Search page: Search is current (the subtle surface, as Search in the bar today)', barlist(True, current=True), 'l-current', 'The words keep 400, as the bar\'s Search does today, so the list keeps its width on every page. Tools itself is never current, as More\'s summary is not.')))
    seq = sec('Opening it, moving through it, closing it',
              'Each step as it stands after the key or tap. No arrow keys: Tab and Shift+Tab are the way through, as everywhere in the bar.',
              row(scell('1 · Tab reaches Tools', barlist(btn='focus'), 'q1', h=57), scell('2 · Enter, Space or a tap: open, focus stays on Tools', barlist(True, btn='focus'), 'q2'),
                  scell('3 · Tab: Search', barlist(True, items={'Search': 'focus'}), 'q3')),
              row(scell('4 · Tab: Import', barlist(True, items={'Import': 'focus'}), 'q4'), scell('5 · Tab: Export', barlist(True, items={'Export': 'focus'}), 'q5'),
                  scell('6 · Tab again: focus goes on to the page, and the list closes', barlist(), 'q6', 'Shift+Tab from Search goes back to Tools and the list stays open; Shift+Tab from Tools goes to Update and the list closes.', h=57)),
              row(scell('Escape, with focus on Tools or in the list: closed, focus on Tools', barlist(btn='focus'), 'q7', 'As the In-place choice (decision 36): Escape acts only while focus is on Tools or inside the list.', h=57),
                  scell('A tap outside: closed', barlist(), 'q8', 'Focus goes where the tap puts it. If it was in the list and the tap lands on nothing that takes focus, it goes to Tools, so it is never lost with the list.', h=57),
                  scell('Tools pressed again: closed, focus on Tools', barlist(btn='focus'), 'q9', h=57)),
              tbox('Choosing a row', tbl(['Row', 'What it does', 'The list', 'Focus after'], [
                  ['Search', 'Goes to Search, as the bar\'s Search does today.', 'Closes.', 'The Search page\'s own arrival focus, as today.'],
                  ['Import', 'Opens the file picker, as Import does today; the hidden file input stays outside the list.', 'Closes before the picker opens.', 'Tools, once the picker is closed. If the file is refused, the Import error panel opens where the list stood, and its Close puts focus back on Tools.'],
                  ['Export', 'Hands the file, as Export does today.', 'Closes.', 'Tools.']])))
    ipad = sec('The Tab path on the iPad',
               'iPadOS 27 drops the hardware Tab from a native menu (select) and from an input. The Bar list has neither, so Tab never leaves the page from it.',
               box('Why it holds', [
                   'Every stop is a button or a link with a literal tabindex 0 (D-19): Tools, Search (a link), Import and Export (buttons). WebKit on the iPad Tabs only into controls that carry one.',
                   'The list follows Tools in the markup, so Tab goes from Tools into the list and out of it to the page with no focus moved by script. Opening it moves nothing.',
                   'The hidden file input keeps tabindex -1 and stays outside the list, as built.',
                   'Closed, the list is left out of the markup (not hidden), and Tools carries no aria-controls then: nothing points at an id that is not there.',
                   'To walk on the iPad once built: tap the page, Tab to Tools, Space, Tab three times, Tab once more to leave; then Escape from inside, and an outside tap.']))
    sr = sec('What a screen reader hears', 'VoiceOver on the iPad, in the words it uses. Nothing is announced on opening beyond the button\'s own state: no live region.',
             tbl(['Where', 'Heard'], [
                 ['Tools, closed', '"Tools, button, collapsed"'],
                 ['Tools, open', '"Tools, button, expanded"'],
                 ['Into the list', '"list, 3 items", then "Search, link"; on the Search page "Search, current page, link"'],
                 ['Import, Export', '"Import, button", "Export, button"'],
                 ['After the list', 'the page\'s first stop; the list is gone from the reading order'],
                 ['The icons', 'nothing: each is aria-hidden']]))
    code = sec('As BarList.css and BarList.jsx would carry it',
               'The rows are the Bar button\'s drawing at the list\'s width. Hover, pressed and current are decision 9\'s; busy is not needed (no row stays busy: the list closes on a press).',
               box('BarList.css (proposed)', [f'<pre class="lb-pre">{BARLIST_CSS.strip().replace("<", "&lt;")}</pre>']),
               box('The markup, open (closed: the button with aria-expanded="false", no aria-controls, and no list)', [
                   '<pre class="lb-pre">' + barlist(True).replace(TOOLS_SVG, '[icon]').replace(ICON['Search'], '[icon]').replace(ICON['Import'], '[icon]').replace(ICON['Export'], '[icon]').replace('bar-tools-' + str(_n[0]), 'bar-tools').replace('<', '&lt;').replace('&lt;li', '\n  &lt;li').replace('&lt;/ul', '\n&lt;/ul') + '</pre>',
                   'The caller passes the words ("Tools"), the icon name and the rows (each an icon name and words, and either where it goes or what it does); never a class or a style (COMP-01). The library gains four icon names: tools (three lines), search, import and export (the shell\'s own drawings).']))
    meas = sec('Measured', 'The specimens as plain pages, coarse pointer; WebKit, Chrome in brackets where it differs.',
               box('Sizes', [
                   'Tools %s; each row %s; the list %s, its padding 6.' % (both('l-rest.btn'), both('l-open.row'), both('l-open.list')),
                   'The list\'s top %s below the bar\'s foot; its right edge on Tools\' right edge (%s apart).' % (both('l-open.below', '%spx'), both('l-open.rightTo', '%spx')),
                   'A focused row\'s ring stands %s inside the list\'s edge (it never touches the border); Tools\' ring %s.' % (both('l-row-focus.ringRoom', '%spx'), both('l-openfocus.ring')),
                   'Every box keeps its size from rest to hover, pressed, focus, open and current: %s.' % both('sameBoxes')]),
               box('Not verified', ['Nothing on the iPad; no screen reader run (the words above are what VoiceOver says for these roles, not a recording); nothing is built. The Tab path was walked in Playwright WebKit and Chrome on the board, not with the Magic Keyboard.']))
    return board('Control library amendment for round 4: the Bar list', ('v2.1 design round 4, drawn 2026-12-13 for Mark\'s look: one proposed addition to the control library (sketch 018), numbered after decision 44, for option C of decide-p17-bar-724-to-1099. Not approved. App look only. Drawn with the build\'s CSS (main at %s) read at 1024, where Tools stands, and the proposed rules after it. Purple words are notes and are not in the app.' % COMMIT),
                 closed, seq, ipad, sr, code, meas)

TITLES = {'R4_Narrow': 'v2.1 round 4 · B3 · The bar from 724 to 1099: Tools, option C (for Mark\'s look)',
          'R4_ToolsList': 'v2.1 round 4 · B5 · Library amendment: the Bar list for Tools · 1366 (for Mark\'s look)'}
BUILDS = (('R4_Narrow', build_narrow, True), ('R4_ToolsList', build_library, False))
assert all(len(t) < 120 for t in TITLES.values())

def build_boards(out, plain=False):
    sizes = {}
    for key, fn, narrow in BUILDS:
        _n[0] = 0; b = fn(); c = css(narrow); h = max(int(PM.get(e, {}).get('heights', {}).get(key, 3000)) for e in ('webkit', 'chromium'))
        if plain: open(f'{out}/measure-{key}.html', 'w').write(f'<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0}}{c.replace(p15.CAVEAT_BLOB, p15.CAVEAT_LOCAL)}</style></head><body>{b}</body></html>')
        else:
            assert h <= CAP_H, (key, h); open(f'{out}/project/{key}.dc.html', 'w').write(printstart.board(TITLES[key], b, 1366, h, c))
        sizes[key] = (1366, h)
    return sizes

if __name__ == '__main__':
    out = sys.argv[2]; os.makedirs(out + '/project', exist_ok=True)
    if sys.argv[1] == 'measure': print(build_boards(out, plain=True))
    else:
        cv = json.load(open(sys.argv[1])); sizes = build_boards(out); B = cv['boards']; N = cv['notes']
        page = next(p['id'] for p in cv['pages'] if p['name'] == p16.PAGE_NAME)
        so = B['R4_SignOut.dc.html']
        for key, _, _ in BUILDS:
            fn = key + '.dc.html'; w, h = sizes[key]
            place = dict(page=page, x=so['x'] + so['w'] + 240, y=so['y']) if key == 'R4_ToolsList' else {}
            B[fn] = {**place, **B.get(fn, {}), 'w': w, 'h': h, 'title': TITLES[key]}
            if fn not in cv['order']: cv['order'].append(fn)
        N['r4-title']['text'] = ('v2.1 design round 4: the sync state in the bar (Phases 16 to 18). Top row, Part A (Phase 16): where it lives, its five states, Getting your copy, Update needed. '
                                 'Second row, Part B (Phases 17 and 18): the page it leads to, the notices, Sign out; and option C for the bar from 724 to 1099 (B3) with the library\'s Bar list (B5), for Mark\'s look.')
        json.dump(cv, open(out + '/project/canvas.json', 'w'), indent=1, ensure_ascii=False); print(page, sizes)
