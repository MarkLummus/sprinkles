# Sid, 2026-12-05 (v2.1 design round 3, Phase 15; 15-CONTEXT D-05 to D-14). Four boards on the canvas page "v2.1 round 3: offline shell", 1366 only. NOT APPROVED: Mark's look
# (look-p15-round3-offline-shell) and one choice (decide-p15-below-724-offer-and-advice).
#   R3_Offer    Update in the shell bar (D-05 to D-08): on Home, on a recipe page with the batch pen open, and the same page after Update (the pen back as it was); with the place
#               Phase 17's Bar status item takes, drawn as a placeholder; the bar's Tab order; the printed Sheet.
#   R3_Library  The amendment to sketch 018 the round needs (D-19 pattern): the Bar button (proposed decision 41: Update is an action, the Bar status item a link), a titled block's
#               space in a Reading layout (42), and arrival at a section (43).
#   R3_Privacy  The policy page as built, with the live storage line in "What stays on this device" (D-09, D-10) and, in a Safari tab on the iPad, the Home Screen advice beside it
#               (D-11, D-12; provisional until decision 12); the line's four states.
#   R3_Home     Home as built, with the advice's short line beside the policy link at the foot (D-11; provisional until decision 12), and the line's states.
# Facts the words state: webkit.org/tracking-prevention and webkit.org/blog/10218 (the seven-day cap, Safari on macOS, iOS and iPadOS, Home Screen apps exempt and kept apart),
# webkit.org/blog/14403 (best-effort and persistent; persist() granted by heuristics such as a Home Screen app), MDN (persistent storage is cleared only by the user; best-effort
# under storage pressure; persist() needs HTTPS), Apple's iPad and iPhone User Guides, "Open as Web App" (the Add to Home Screen steps). All read 2026-12-05. Nothing else is stated.
# As built: p15-capture.mjs captures the shell bar, Home, /privacy, the recipe page with the batch pen open (and again after a reload) and the build's one stylesheet from a scratch
# build of main, WebKit, 1366, coarse; this file draws with that stylesheet, media resolved for 1366 with a coarse pointer and scoped to .asb, then the round's new rules.
#   node p15-capture.mjs <dist> <commit> ; python3 p15.py measure <out> ; node p15-measure.mjs <out> ; python3 p15.py <canvas.json read from the artifact root> <out>
# Not yet approved: nothing is snapshotted into .planning/sketches/ until Mark approves (then a snapshot script, as for 018 and 019).
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from cssscope import TOK, resolve_media, scope_css, _block_end, _top_commas
import printstart
CAP = json.load(open(HERE + '/p15-capture.json'))
PM = json.load(open(HERE + '/p15-measure.json')) if os.path.exists(HERE + '/p15-measure.json') else {}
CAP_H = 8000
PAGE_NAME = 'v2.1 round 3: offline shell'
CAVEAT_BLOB = '/_blob/37ac467ba5558024f5fb5a2e5c22a7bc'      # the hand's font, already uploaded to this canvas (landscape.py, p12pm.py)
CAVEAT_LOCAL = 'file://' + os.path.join(HERE, '..', '..', 'app', 'public', 'fonts', 'caveat-regular.woff2')

# ---- the build's stylesheet, as the iPad gets it at 1366 ----------------------------------------------------------------------------------------------------------------------------------
def app_css():
    css = CAP['css']['text'].replace('url(/fonts/caveat-regular.woff2)', 'url(%s)' % CAVEAT_BLOB)
    fonts = re.findall(r'@font-face\{[^}]*\}', css)
    for at in ('@font-face', '@page'):
        while at in css:
            j = css.find(at); k = css.index('{', j); css = css[:j] + css[_block_end(css, k):]
    css = resolve_media(css, 1366, True); out = []; i = 0
    while True:                                 # :root becomes the panel itself; the one html rule means nothing inside a panel
        k = css.find('{', i)
        if k < 0: break
        m = _block_end(css, k); parts = [p.strip() for p in _top_commas(css[i:k].strip())]
        parts = ['body' if p == ':root' else p for p in parts if p != 'html']
        if parts: out.append(','.join(parts) + css[k:m])
        i = m
    return ''.join(fonts) + scope_css(''.join(out), '.asb')

# ---- the round's new rules. Proposed; every value reads an existing token, no new token. Written as the library's own files and home.css would carry them. ----------------------------
# 41 · the Bar button (new BarButton.jsx and BarButton.css): the Bar status item's drawing as a <button>. Its hover and pressed are the status item's (sketch 018 decision 9);
#      app.css's button:hover (0,1,1) is held off as the library Button holds it (two class-level parts restate border and padding), so the box never changes size.
BARBTN_CSS = '''
.sc-barbtn{box-sizing:border-box;appearance:none;-webkit-appearance:none;display:inline-flex;align-items:center;gap:var(--gap-xs);min-height:var(--touch-min);margin:0;padding:var(--gap-s) var(--gap-m);border:0 solid transparent;border-radius:var(--app-radius-control);background:none;color:var(--app-text);font-family:var(--face-grotesk);font-size:var(--app-size-meta);font-weight:400;line-height:normal;white-space:nowrap;cursor:pointer}
.sc-barbtn.sc-barbtn{border-width:0;padding:var(--gap-s) var(--gap-m)}
.sc-barbtn__icon{flex:none;width:var(--app-size-icon);height:var(--app-size-icon)}
@media (hover: hover){.sc-barbtn:hover{background:var(--app-surface-subtle)}}
.sc-barbtn[data-state="hover"]{background:var(--app-surface-subtle)}
.sc-barbtn.sc-barbtn:active,.sc-barbtn.sc-barbtn[data-state="pressed"],.sc-barbtn.sc-barbtn[aria-busy="true"]{background:var(--app-surface-pressed)}
'''
# 42 · a titled block (the Result line's Advice) in a Reading layout: 20 (--gap-m) below a paragraph, a Steps list or another titled block; what follows it 12 (--gap-s). In ReadingLayout.css.
READ_CSS = '''
.sc-read .sc-body + .sc-advice,.sc-read .sc-steps + .sc-advice,.sc-read .sc-advice + .sc-advice{margin-top:var(--gap-m)}
.sc-read .sc-advice + .sc-body,.sc-read .sc-advice + .sc-steps{margin-top:var(--gap-s)}
'''
# Home's foot holds two links in a row when the advice shows (home.css; Home keeps its own CSS, COMP-04): 20 apart as links in a row are (sketch 018 decision 18).
HOME_RULE = '.home__foot {\n  display: flex;\n  flex-wrap: wrap;\n  column-gap: var(--gap-m);\n  row-gap: var(--gap-l);\n}'
NEW_CSS = BARBTN_CSS + READ_CSS + HOME_RULE

# ---- the board's own notes (not the app): purple words, hairline frames. As policy.py draws them. --------------------------------------------------------------------------------------
NOTE = '''
.lb{box-sizing:border-box;width:1366px;padding:48px 48px 72px;background:#ffffff;color:#141414;font-family:var(--face-grotesk)}
.lb-title{margin:0;font:800 34px/40px var(--face-grotesk);letter-spacing:-0.02em}
.lb-sub{margin:8px 0 0;max-width:1180px;font:400 15px/22px var(--face-grotesk);color:#595959}
.lb-sec{margin-top:56px;padding-top:14px;border-top:2px solid #141414}
.lb-sec > h3{margin:0;font:700 22px/28px var(--face-grotesk)}
.lb-sec > p{margin:4px 0 0;max-width:1180px;font:400 14px/20px var(--face-grotesk);color:#595959}
.lb-row{display:flex;flex-wrap:wrap;align-items:flex-start;gap:28px 36px;margin-top:16px}
.lb-cell{display:flex;flex-direction:column;align-items:flex-start;gap:8px}
.lb-tag{font:600 11px/15px var(--face-grotesk);color:#7a2e8e;white-space:nowrap}
.lb-tag b{font-weight:600;padding:0 5px;margin-left:4px;border-radius:3px;background:#7a2e8e;color:#ffffff}
.lb-say{max-width:560px;font:400 12px/16px var(--face-grotesk);color:#7a2e8e;white-space:normal}
.lb-stage{box-sizing:border-box;display:flex;align-items:center;min-height:60px;padding:8px 0}
.lb-stage--frame{display:block;padding:20px 24px;border:1px solid #d6dad7;background:#ffffff}
.lb-stage--bleed{display:block;padding:0;margin:16px 0 0 -48px;width:1366px;border-top:1px solid #d6dad7;border-bottom:1px solid #d6dad7}
.lb-hit::after{outline:1px dashed #7a2e8e;outline-offset:0}
.lb-box{box-sizing:border-box;margin-top:20px;padding:14px 18px;border:1px dashed #7a2e8e;border-radius:6px;max-width:1270px;font:400 13px/19px var(--face-grotesk);color:#141414}
.lb-box h4{margin:0 0 6px;font:700 14px/20px var(--face-grotesk);color:#7a2e8e}
.lb-box p{margin:0 0 4px}
.lb-box ul,.lb-box ol{margin:4px 0 0;padding-left:20px}
.lb-box li{margin:2px 0}
.lb-box b{font-weight:600}
.lb-box code{font:400 12px/18px ui-monospace,Menlo,monospace}
.lb-margin{float:right;clear:right;box-sizing:border-box;width:400px;margin:2px 0 8px;padding:6px 10px;border-left:2px solid #7a2e8e;font:400 12px/16px var(--face-grotesk);color:#7a2e8e}
.lb-margin b{font-weight:700}
.lb-prov{display:inline-block;margin-top:8px;padding:3px 8px;border:1px solid #7a2e8e;border-radius:4px;font:700 12px/16px var(--face-grotesk);color:#7a2e8e}
.lb-ph{position:relative;display:inline-flex;opacity:.55;outline:1px dashed #7a2e8e;outline-offset:2px;border-radius:10px}
.lb-new{outline:2px solid #7a2e8e;outline-offset:3px;border-radius:12px}
.lb-win{position:relative;transform:translateZ(0);overflow:hidden;width:1366px;background:#ffffff}
.lb-clip{overflow:hidden}
.lb-strip{position:relative;overflow:hidden;width:1366px}
.asb .shell{min-height:0}
.asb .shell__head{position:static}
'''

def board_css(fonts_local=False):
    css = resolve_media(TOK, 1366, True) + app_css() + scope_css(resolve_media(NEW_CSS, 1366, True), '.asb') + NOTE + '[hidden]{display:none !important}'
    return css.replace(CAVEAT_BLOB, CAVEAT_LOCAL) if fonts_local else css

# ---- the library's markup, as the built components write it --------------------------------------------------------------------------------------------------------------------------
UPDATE_SVG = '<svg class="sc-barbtn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.05-4.95"></path><path d="M17 3.3v3.75h-3.75"></path></svg>'
BIG_ICON = UPDATE_SVG.replace('<svg ', '<svg style="width:40px;height:40px" ')
def update_btn(state=None, busy=False, extra=''):
    s = f' data-state="{state}"' if state else ''
    b = ' aria-busy="true" data-busy=""' if busy else ''
    return f'<button type="button" class="sc-ring sc-barbtn{extra}" tabindex="0"{s}{b}>{UPDATE_SVG}{"Updating" if busy else "Update"}</button>'
TICK = '<svg class="sc-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>'
EXCL = '<svg class="sc-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 4.5v10"></path><circle cx="12" cy="19" r="1.2"></circle></svg>'
def status_item(words='Up to date', state='up-to-date'):
    mark = EXCL if state == 'attention' else TICK
    return f'<span class="lb-ph"><a class="sc-ring sc-status" data-status="{state}" tabindex="0" href="#">{mark}{words}</a></span>'
def link(words, href, state=None, extra=''): s = f' data-state="{state}"' if state else ''; return f'<a data-look="app" class="sc-ring sc-link{extra}" tabindex="0" href="{href}" data-discover="true"{s}>{words}</a>'
FOCUS_ATTR = ' data-state="focus"'
def h2(words, focus=False): return f'<h2 class="sc-h2" tabindex="-1"{FOCUS_ATTR if focus else ""}>{words}</h2>'
def h3(words): return f'<h3 class="sc-h3" tabindex="-1">{words}</h3>'
def body(words): return f'<p class="sc-body">{words}</p>'
def advice(title, words): return f'<div class="sc-advice">{h3(title)}{body(words)}</div>'
def steps(items):
    lead = lambda l: '<span class="sc-step__lead">' + l + '</span> ' if l else ''
    li = ''.join('<li class="sc-step"><span class="sc-step__n" aria-hidden="true">%d</span><p class="sc-body">%s%s</p></li>' % (i, lead(l), w) for i, (l, w) in enumerate(items, 1))
    return f'<ol class="sc-steps" role="list">{li}</ol>'
def margin(html): return f'<aside class="lb-margin">{html}</aside>'

# ---- the words (D-14). Mark's approval of the board approves the words that ship; the advice's words are provisional until decision 12. ----------------------------------------------
# The offer: one control, Update (D-06). Busy is the pressed look with the label changed (sketch 018 decision 9). The polite announcement when it appears (decision 11).
OFFER_WORD, OFFER_BUSY, OFFER_SAY = 'Update', 'Updating', 'Update ready.'
# The storage line: a titled block under the approved paragraph. Its title asks; the first words answer. The title and the one-word answer make it read as this device's answer,
# where every policy sentence is a limit (Phase 14 D-16).
KEPT_Q = 'Kept on this device?'
STATES = [
    ('granted', 'Yes', 'Yes. This browser has agreed to keep Sprinkles\' copy, so it will not clear it to make room.',
     'The browser says it keeps the storage (<code>navigator.storage.persisted()</code> is true) and Sprinkles is not in a Safari tab: Chrome, Firefox or Edge anywhere, or the Home Screen app on the iPad or iPhone. Rests on: persistent storage is cleared only by the user (MDN); WebKit grants it by heuristics such as a Home Screen app (webkit.org/blog/14403); a Home Screen app is exempt from the seven-day cap (webkit.org/tracking-prevention).'),
    ('best-effort', 'Not promised', 'Not promised. This browser may clear Sprinkles\' copy if this device runs short of space. Sprinkles asks it again each time it opens.',
     'The browser has not agreed (<code>persisted()</code> is false) and Sprinkles is not in a Safari tab. Rests on: best-effort storage is cleared when the device runs short of space, least recently used first (MDN; webkit.org/blog/14403). "Asks it again": D-10, the silent request on every open until granted.'),
    ('safari-tab', 'Not promised, Safari tab', 'Not promised. Safari may clear Sprinkles\' copy after about a week without use. If it does, Sprinkles needs a connection to open again.',
     'In a Safari tab on the Mac, the iPad or the iPhone, whatever <code>persisted()</code> says, until the spike shows whether a granted request lifts the seven days (D-01, D-04). Rests on: Safari deletes a site\'s storage, its service worker and its cache included, after seven days of Safari use without a tap, click or typing on the site, on macOS, iOS and iPadOS (webkit.org/blog/10218; webkit.org/tracking-prevention). On the iPad and iPhone the advice follows this line.'),
    ('no-answer', 'No answer', 'No answer. This browser does not say whether it will keep Sprinkles\' copy.',
     'The browser has no answer to give: <code>navigator.storage</code> or <code>persisted()</code> is missing, or the call fails. Seen in practice over plain http, since <code>persist()</code> needs HTTPS (MDN): the build served over the LAN shows this line. While the first answer is awaited, the block is left out of the markup.'),
]
# The advice (D-11, D-12). PROVISIONAL until decision 12 (advised or required). iPad words; the iPhone's step 2 is in the notes (decide-p15-below-724-offer-and-advice).
ADV_LINK = 'Add Sprinkles to Home Screen'
ADV_TITLE = 'Add Sprinkles to Home Screen'
ADV_BODY = 'A Home Screen app is not cleared after a week without use. It starts with its own copy, holding only the recipes Sprinkles comes with, so bring yours across with a file.'
# Steps 1 and 3 name Tools since 2026-12-15 (Mark on decide-privacy-tools-words-go, "Build it: the two sentences name Tools"; source todo-privacy-tools-words): from 724 to 1099
# the bar holds Tools in place of Export and Import (sketch 021, option C). Nothing else on the round's boards changed.
ADV_STEPS = [('Export.', 'In this Safari tab, tap Export in the bar, or in Tools when the window is narrower.'),
             ('Add to Home Screen.', 'Tap Share, then View More, then Add to Home Screen. Turn on Open as Web App, then tap Add.'),
             ('Import.', 'Open Sprinkles from the Home Screen, tap Import in the bar, or in Tools when the window is narrower, and choose the file you exported.')]
ADV_AFTER = 'The Home Screen app and this tab keep separate copies: what you save in one does not show in the other.'
ADV_IPHONE_2 = 'Tap the Page Menu button, then Share. Scroll down and tap Add to Home Screen. Turn on Open as Web App, then tap Add.'

# New words for the advice, PROPOSED 2026-12-22, NOT APPROVED (Mark on bug-home-screen-advice-out-of-date, "Fix it: Sid writes new words for you to approve"; look-home-screen-advice-words).
# They are drawn only in the first section of R3_Privacy, beside the words as built. ADV_* above stay the words that ship, on the page drawing and on R3_Library, until Mark approves.
# [[...]] marks the words that differ: the board shades them; the app does not.
ADV_CLEAR = 'If you clear Sprinkles\' website data in Safari\'s settings, this tab\'s copy goes with it, and Sprinkles needs a connection to open again.'      # as built, both devices; kept
ADV_NARROW = 'In a narrow window the bar leaves out Export and Import. Make this window wider first.'      # as built, iPad below 724, before the steps
WEEK = 'A Home Screen app is not cleared after a week without use. '
OLD_IPAD = WEEK + '[[It starts with its own copy, holding only the recipes Sprinkles comes with, so bring yours across with a file.]]'
OLD_IPHONE = WEEK + '[[It starts with its own copy, holding only the recipes Sprinkles comes with, and this tab keeps its own.]]'
NEW_BODY = WEEK + '[[It has its own copy on this device and gets your recipes when you sign in there. A draft you have not saved stays in this tab, so save it first.]]'
def shade(t): return t.replace('[[', '<span style="background:#f0e2f5">').replace(']]', '</span>')
def bare(t): return t.replace('[[', '').replace(']]', '')
assert bare(OLD_IPAD) == ADV_BODY

# ---- the pages, as built, with the new parts in place ---------------------------------------------------------------------------------------------------------------------------------
def head(phase17=None, btn=None, src='head'):
    """The built bar, with Update first in the tools (left of Search) and, for Phase 17, the Bar status item placeholder left of Update. btn=None leaves Update out."""
    h = CAP[src]['html']; i = h.index('<div class="shell__tools">') + len('<div class="shell__tools">')
    add = (status_item(*phase17) if phase17 else '') + (btn if btn is not None else '')
    return h[:i] + add + h[i:]

def shell(head_html, main_html): return f'<div class="asb"><div class="shell">{head_html}{main_html}</div></div>'

def window(head_html, main_html, scroll=0, h=1024, measure=''):
    """One window of the app at 1366 x h, scrolled to `scroll`: the sticky bar on top, the page under it. The frame is the containing block of the page notice (fixed in the app)."""
    return (f'<div class="lb-win" style="height:{h}px" data-measure="{measure}"><div class="asb"><div class="shell">{head_html}'
            f'<div class="lb-clip" style="height:{h - 57}px"><div style="margin-top:-{scroll}px">{main_html}</div></div></div></div></div>')

def strip(head_html, measure=''): return f'<div class="lb-strip" data-measure="{measure}">{shell(head_html, "")}</div>'

def privacy_main(state='safari-tab', advice_on=True, notes=True, focus_section=False):
    m = CAP['privacyMain']['html']
    stays = '<h2 class="sc-h2" tabindex="-1">What stays on this device</h2>'
    j = m.index(stays); k = m.index('</p>', j) + 4
    st = next(s for s in STATES if s[0] == state)
    new = advice(KEPT_Q, st[2])
    if advice_on: new += advice(ADV_TITLE, ADV_BODY) + steps(ADV_STEPS) + body(ADV_AFTER)
    mark = margin('<b>New, this device\'s state:</b> the titled block under the approved paragraph. The paragraph does not change.') if notes else ''
    mark2 = margin('<b>New, Safari tab on the iPad or iPhone only. Words provisional until decision 12.</b> The full advice: why, the three steps, what stays apart.') if (notes and advice_on) else ''
    sec = m[j:k]
    if focus_section: sec = sec.replace(stays, h2('What stays on this device', focus=True))
    if focus_section: m = m.replace('class="sc-h1" tabindex="-1" data-state="focus"', 'class="sc-h1" tabindex="-1"')
    return m[:j] + mark + mark2 + sec + new + m[k:]      # the margin notes stand before the section, so no note stands between two blocks

def section_only(state, advice_on=False):
    """The section by itself, in the page's column: the approved heading and paragraph, then the new block (the four states)."""
    st = next(s for s in STATES if s[0] == state)
    inner = h2('What stays on this device') + body('Drafts, the files you export, and the lists Sprinkles comes with: ingredients, machines, styles, scales and problems. None of these is sent.') + advice(KEPT_Q, st[2])
    if advice_on: inner += advice(ADV_TITLE, ADV_BODY) + steps(ADV_STEPS) + body(ADV_AFTER)
    return f'<div class="asb"><div class="sc-read" style="padding:0">{inner}</div></div>'

def home_main(advice_on=True):
    m = CAP['homeMain']['html']; old = '<p class="home__foot">' + link('Privacy and network policy', '/privacy') + '</p>'
    assert old in m, m[-300:]
    new = '<p class="home__foot">' + link('Privacy and network policy', '/privacy') + (link(ADV_LINK, '/privacy#what-stays', extra=' lb-new') if advice_on else '') + '</p>'
    return m.replace(old, new)

# ---- board helpers ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
def sec(title, desc, *parts): return f'<section class="lb-sec"><h3>{title}</h3><p>{desc}</p>{"".join(parts)}</section>'
def box(title, items): return f'<div class="lb-box"><h4>{title}</h4><ul>{"".join(f"<li>{i}</li>" for i in items)}</ul></div>'
def cell(tag, html, say=None, stage='lb-stage--frame', style=''):
    return f'<div class="lb-cell"><span class="lb-tag">{tag}</span><div class="lb-stage {stage}" style="{style}">{html}</div>{f"<span class=lb-say>{say}</span>" if say else ""}</div>'
def row(*cells): return '<div class="lb-row">' + ''.join(cells) + '</div>'
def frag(*parts): return f'<div class="asb">{"".join(parts)}</div>'
def board(title, subtitle, *parts): return f'<div class="lb"><p class="lb-title">{title}</p><p class="lb-sub">{subtitle}</p>{"".join(parts)}</div>'
def pm(path, fmt='%s', eng='webkit'):
    v = PM.get(eng, {})
    for k in path.split('.'): v = v.get(k, {}) if isinstance(v, dict) else {}
    return 'not yet measured' if v in ({}, None) else fmt % (tuple(v) if isinstance(v, list) else v)
def both(path, fmt='%s'):
    w, c = pm(path, fmt, 'webkit'), pm(path, fmt, 'chromium')
    return w if w == c or c == 'not yet measured' else f'{w} ({c} in Chrome)'
PROV = '<span class="lb-prov">Words provisional until decision 12</span>'
COMMIT = CAP.get('commit')

# ---- R3_Offer ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
def build_offer():
    U = update_btn(extra=' lb-new')
    tab = CAP['tabOrder']
    ordinary = sec('On an ordinary page: Home',
                   'Home at 1366, the first screen. Update stands first in the bar\'s tools, left of Search, as soon as a new build is waiting (D-05). The purple frame marks what is new; it is not in the app.',
                   f'<div class="lb-stage--bleed">{window(head(btn=U), CAP["homeMain"]["html"], 0, 760, "home")}</div>')
    pen = sec('On a page with a pen open: recording a batch',
              'Olive Oil, version 1, with Record another open and something typed, scrolled to the pen, as a maker at the machine would have it. Update shows here too, the same way (D-05): nothing covers the pen and nothing reloads until Update is pressed.',
              f'<div class="lb-stage--bleed">{window(head(btn=U, src="penHead"), CAP["penMain"]["html"], CAP["penScroll"]["y"], 1024, "pen")}</div>')
    ar = CAP.get('afterReload', {})
    after = sec('After Update: the same pen, back as it was',
                'Pressing Update shows Updating, writes any kept draft still waiting out its 250 ms, takes the new build and reloads. The pen comes back through the restore that exists today, with the built notice "%s", and Update is gone. Drawn from the build: the pen was typed in, the page reloaded, and the pen came back with what was typed.' % (ar.get('notice') or ''),
                f'<div class="lb-stage--bleed">{window(CAP["penHead"]["html"], CAP.get("afterMain", CAP["penMain"])["html"], CAP.get("afterScroll", CAP["penScroll"]["y"]), 1024, "after")}</div>')
    place = sec('Where it stands, now and in Phase 17',
                'Update is first in the tools in Phase 15. In Phase 17 the Bar status item takes its approved place, first in the tools (sketch 018), so it stands left of Update: drawn as a faded placeholder, dashed. Search, Import and Export never move; Update never moves once shown; the status item grows to the left as before.',
                f'<div class="lb-stage--bleed" style="margin-top:28px">{strip(head(btn=update_btn()), "strip15")}</div>',
                '<p style="margin:6px 0 0;font:600 11px/15px var(--face-grotesk);color:#7a2e8e">Phase 15 · no status item yet</p>',
                f'<div class="lb-stage--bleed" style="margin-top:36px">{strip(head(("Up to date", "up-to-date"), update_btn()), "strip17")}</div>',
                '<p style="margin:6px 0 0;font:600 11px/15px var(--face-grotesk);color:#7a2e8e">Phase 17 · up to date</p>',
                f'<div class="lb-stage--bleed" style="margin-top:36px">{strip(head(("3 things to look at · 12 waiting", "attention"), update_btn()), "strip17long")}</div>',
                '<p style="margin:6px 0 0;font:600 11px/15px var(--face-grotesk);color:#7a2e8e">Phase 17 · the longest status line (sketch 018)</p>')
    notes = sec('Notes', 'How the offer behaves, its words, and what was measured.',
                box('The offer (D-05 to D-08)', [
                    'One control, the Bar button "%s" (sketch 018 amendment, decision 41, on the board beside this one). No dismiss: it stays until pressed or until Sprinkles is closed (D-07).' % OFFER_WORD,
                    'It shows as soon as a new build is waiting, on every route, whatever page is open and whether or not a pen is open (D-05). When it appears, the announcer says "%s" once, politely (sketch 018 decision 11). Nothing else on the page changes.' % OFFER_SAY,
                    'Pressed: the label reads "%s" (the pressed look held, decision 9), any kept-draft write still waiting is written first, then the new build takes over and the page reloads. An open pen comes back through the existing restore, "Draft kept. Cancel discards it."' % OFFER_BUSY,
                    'Not pressed: once every Sprinkles tab or Home Screen app is closed, the next open starts on the new build (D-08). It never reloads by itself.',
                    'Never on the printed Sheet: Update stands inside the bar, and the bar does not print. Measured on the print route: the bar is <code>display: %s</code> on screen and <code>%s</code> in print (WebKit, print media).' % (CAP['printRoute']['screen'], CAP['printRoute']['print']),
                    'Below 724 the bar has no tools, so this board does not place Update there; that is Mark\'s choice on decide-p15-below-724-offer-and-advice.']),
                box('Tab order in the bar (measured on the build, WebKit, 1366, Tab from the top of Home)', [
                    'As built: %s.' % ', '.join(tab[:5]),
                    'Phase 15: Places, Sprinkles, <b>Update</b>, Search, Import, Export. Phase 17: Places, Sprinkles, the status item, <b>Update</b>, Search, Import, Export. Update comes after the wordmark, so the page\'s first stop (Places) does not change.',
                    'Needs a Tab-walk on the iPad once built, with the status item\'s (sketch 018\'s own note). Not walked: nothing is built.']),
                box('Measured (the boards as plain pages, 1366, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'Update: %s, %s from Search. Search, Import and Export: %s.' % (both('offer.box'), both('offer.toSearch', '%spx'), both('offer.toolsSame')),
                    'Phase 17, up to date: the status item %s; the longest line: the tools start at x %s, %s clear of the wordmark group.' % (both('offer.status17'), both('offer.longStart'), both('offer.longClear', '%spx')),
                    'The pen page: the window is scrolled %spx, as the build scrolled it to the pen; after the reload the pen is open with "%s" typed and the date %s, and the notice reads "%s" (build, WebKit).' % (CAP['penScroll']['y'], ar.get('typed'), ar.get('date'), ar.get('notice')),
                    'Not verified: nothing on the iPad; no new build was taken (the reload stands in for it); only the batch pen was reloaded, not the version, creation, edit or tasting pens (D-05 asks research to confirm each).']))
    return board('Update in the bar', SUB_OFFER, ordinary, pen, after, place, notes)

SUB_OFFER = ('v2.1 design round 3, drawn 2026-12-05 for Mark\'s look (Phase 15, OFFL-02; 15-CONTEXT D-05 to D-08). 1366 only. Not approved. The pages are the build\'s own markup and CSS (a scratch build of main at %s, Playwright WebKit, coarse pointer, the seed\'s recipes); the one new thing is Update in the bar, framed in purple. Purple words are notes and are not in the app.' % COMMIT)

# ---- R3_Library -------------------------------------------------------------------------------------------------------------------------------------------------------------------------
def build_library():
    bb = lambda st=None, busy=False, extra='': frag(update_btn(st, busy, extra))
    btn = sec('41 · Bar button · proposed',
              'An action in the bar. The Bar status item is a link that goes to its page; Update does something here, so it is a button (sketch 018 decision 12). The Bar button is the status item\'s drawing as a <code>&lt;button&gt;</code>: a 20px icon in the shell\'s icon grammar, words 14/400 in App ink, 12 by 20 padding, 10 radius, 44 tall, no border, no fill. It is the look Import and Export already have in the bar, made a library piece. No disabled state (decision 8); no current (a button is never where you are).',
              row(cell('Rest', bb()), cell('Hover · fine pointer only', bb('hover'), 'Subtle surface. The iPad has no hover; drawn so the Mac is whole.'),
                  cell('Pressed', bb('pressed'), '<code>--app-surface-pressed</code>.'), cell('Focus', bb('focus'), 'The ink ring, 2px, 2px off, the 10px control corner (Round Ring Rule).'),
                  cell('Busy', bb(busy=True), 'The pressed look held, the label changed (decision 9). Until the page reloads.')),
              row(cell('The icon · 24 viewBox at 20px, 1.5 stroke, no fill', frag('<span style="display:inline-flex;color:var(--app-text)">' + BIG_ICON + '</span>'), 'A circle with an arrow at its end: "take the new one". Not one of the five Status marks: it is the button\'s icon, as Import and Export have theirs.'),
                  cell('Beside the built tools · the bar\'s right end', '<div style="margin-left:-646px">' + strip(head(btn=update_btn('focus')), 'libstrip') + '</div>', 'Same height, padding, gap and corner as Search, Import and Export. Drawn focused, as a Tab from the wordmark leaves it.', 'lb-stage--frame', 'padding:0;width:720px;overflow:hidden')))
    btn_notes = box('41 · what it is, where it sits, the Tab order', [
        'Markup: <code>button.sc-ring.sc-barbtn</code>, <code>type="button"</code>, literal <code>tabIndex={0}</code> after the prop spread (D-19 rule, as every library control); the icon <code>svg.sc-barbtn__icon</code>, aria-hidden; the words are the caller\'s. Busy sets <code>aria-busy</code> and drops the caller\'s onClick, as the library Button does.',
        'Its box holds against app.css\'s <code>button:hover</code> the way the library Button does: two class-level parts restate border and padding, so no state changes its size. The rules are on this board, scoped as BarButton.css would carry them; every value an existing token, no new token.',
        'Where it sits: first in the bar\'s tools, left of Search, in Phase 15; in Phase 17 the Bar status item stands left of it (R3_Offer). So in Tab order it comes after the wordmark and before Search, and after the status item once that lands.',
        'iPad Tab order: Places, Sprinkles, (status item), Update, Search, Import, Export, measured from the build\'s order today. To be Tab-walked on the iPad once built.',
        'Decision 15 (Mark, 2026-11-29) gives Search, Import and Export the library\'s hover and pressed "when the status item lands in Phase 17". Update is the first library piece in the bar and lands in Phase 15, so this amendment brings those two CSS rules forward to Phase 15, and the four tools behave alike from the start. Nothing changes at rest.'])
    def read_pair(sel): return f'<div class="asb"><div class="sc-read" style="padding:0">{sel}</div></div>'
    st = STATES[2]
    before_css = '<style>.lb-before .sc-read .sc-body + .sc-advice,.lb-before .sc-read .sc-advice + .sc-body,.lb-before .sc-read .sc-advice + .sc-steps,.lb-before .sc-read .sc-advice + .sc-advice{margin-top:0}</style>'
    sample = h2('What stays on this device') + body('Drafts, the files you export, and the lists Sprinkles comes with: ingredients, machines, styles, scales and problems. None of these is sent.') + advice(KEPT_Q, st[2]) + advice(ADV_TITLE, ADV_BODY) + steps(ADV_STEPS[:1])
    gap = sec('42 · A titled block in a Reading layout · proposed',
              'The policy page now holds two titled blocks (the Result line\'s Advice: a Block heading over Body). As built, the Reading layout spaces paragraphs and Steps 12 apart (decision 38) but says nothing of a titled block, so it touches the paragraph above it. Proposed: a titled block stands 20 (<code>--gap-m</code>) below a paragraph, a Steps list or another titled block, and what follows it stands 12 (<code>--gap-s</code>). So, inside a section: heading 6, paragraphs 12, a titled block 20, the next section 32. In ReadingLayout.css; existing tokens only.',
              row(cell('Before the amendment · touches', f'<div class="lb-before">{before_css}{read_pair(sample)}</div>', 'For comparison only.', 'lb-stage--frame', 'width:560px'),
                  cell('Proposed', read_pair(sample), 'Measured: paragraph to block %s, block to block %s, block to Steps %s; Block heading to its words %s.' % (both('read.bodyToAdv', '%spx'), both('read.advToAdv', '%spx'), both('read.advToSteps', '%spx'), both('read.h3ToBody', '%spx')), 'lb-stage--frame', 'width:560px')))
    arrive = sec('43 · Arriving at a section · proposed',
                 'Decision 30: on arrival the Page title takes focus. When a link names a section of the page (Home\'s advice line names "What stays on this device"), that section\'s heading takes focus instead, and the page scrolls so it stands under the bar. The heading is still never a Tab stop. Drawn on the policy page board.',
                 row(cell('Arrived from Home\'s advice line', read_pair(h2('What stays on this device', focus=True) + body('Drafts, the files you export, and the lists Sprinkles comes with: ingredients, machines, styles, scales and problems. None of these is sent.')), 'The ink ring, 4px word corner, as on a focused Page title.', 'lb-stage--frame', 'width:560px')))
    return board('Control library amendment for round 3', SUB_LIB, btn, btn_notes, gap, arrive)

SUB_LIB = ('v2.1 design round 3, drawn 2026-12-05 for Mark\'s look, with R3_Offer, R3_Privacy and R3_Home: three proposed additions to the control library (sketch 018), numbered after decision 40. Not approved. A gap goes back to the library first (the Phase 14 D-19 pattern; 15-CONTEXT "Carried forward"), so each is built before the screen that needs it. Drawn with the build\'s CSS (main at %s) and the proposed rules after it. Purple words are notes and are not in the app.' % COMMIT)

# ---- R3_Privacy -------------------------------------------------------------------------------------------------------------------------------------------------------------------------
def build_privacy():
    add_ipad, add_iphone = ADV_STEPS[1], (ADV_STEPS[1][0], ADV_IPHONE_2)
    said = lambda key, *parts: f'<div class="asb"><div class="sc-read" style="padding:0" data-measure="{key}">{"".join(parts)}</div></div>'
    old = lambda t: ('[[%s]]' % t[0], '[[%s]]' % t[1])
    W = 'width:617px;padding:16px 8px'      # 599 of words: the page's own 65ch measure in WebKit (598.9)
    title = '<span class="lb-tag">%s<b>%s</b></span>'
    def words_cell(dev, tag, key, say, *parts): return f'<div class="lb-cell">{title % (dev, tag)}<div class="lb-stage lb-stage--frame" style="{W}">{said(key, *parts)}</div><span class="lb-say">{say}</span></div>'
    proposed = sec('New words for the Home Screen advice · proposed 2026-12-22, not approved',
                   'The advice was written before devices synced. Now each device you sign in on has the same recipes, the Home Screen app too, so there is nothing to carry across with a file. On the left, the words in the app today; on the right, the new words. Shaded: what goes, and what is new. The shading is not in the app.',
                   row(words_cell('iPad', 'Now', 'ipad-now', 'Below 724 one more line stands before the steps, and goes too: "%s"' % ADV_NARROW,
                                  advice(ADV_TITLE, shade(OLD_IPAD)), steps([tuple(map(shade, old(ADV_STEPS[0]))), add_ipad, tuple(map(shade, old(ADV_STEPS[2])))]), body(shade('[[%s]]' % ADV_AFTER)), body(ADV_CLEAR)),
                       words_cell('iPad', 'Proposed', 'ipad-new', 'One step is left. The same words at every width.', advice(ADV_TITLE, shade(NEW_BODY)), steps([add_ipad]), body(ADV_CLEAR))),
                   row(words_cell('iPhone, words only', 'Now', 'iphone-now', 'Drawn at the iPad\'s width to compare the words. No phone page is drawn.', advice(ADV_TITLE, shade(OLD_IPHONE)), steps([add_iphone]), body(ADV_CLEAR)),
                       words_cell('iPhone, words only', 'Proposed', 'iphone-new', 'The iPad\'s new words, with the iPhone\'s own step, which does not change.', advice(ADV_TITLE, shade(NEW_BODY)), steps([add_iphone]), body(ADV_CLEAR))),
                   box('What the new words rest on', [
                       '"Not cleared after a week without use": kept. WebKit exempts Home Screen apps from Safari\'s seven-day clearing (webkit.org/tracking-prevention, read again 2026-12-22). Not seen on a device.',
                       '"Its own copy": WebKit keeps a Home Screen app\'s data apart from Safari\'s (the same page).',
                       '"Gets your recipes when you sign in there": the first copy (Phase 16). Mark passed it in the Home Screen app on the iPad, 2026-12-14. On the iPad the app asked for its own sign-in (the spike, 2026-12-06), 20 minutes after it was added; whether it always asks is not known. Not seen on the iPhone.',
                       '"A draft you have not saved stays in this tab": drafts are never sent, as this page says under "What stays on this device". Saving sends the change, once there is a connection.',
                       'The clearing line does not change: it is about this tab\'s copy, and still true.']))
    page = sec('The page in a Safari tab on the iPad',
               'The advice here keeps the words as drawn 2026-12-15, without the clearing line the build added; it is redrawn when Mark approves the new words above. The policy page as built, on arrival from Home\'s advice line: "What stays on this device" has focus and the page scrolls to it (proposed decision 43); the whole page is drawn. Under the approved paragraph, which does not change: the storage line, in its Safari-tab state, then the Home Screen advice. Everything else on the page is as built.',
               '<div style="margin-top:12px">' + PROV + '</div>',
               f'<div class="lb-stage--bleed" data-measure="privacy">{shell(CAP["head"]["html"], privacy_main("safari-tab", True, True, True))}</div>')
    cells = []
    for key, tag, words, when in STATES:
        cells.append(cell(tag, section_only(key), when, 'lb-stage--frame', 'width:560px'))
    states = sec('The storage line in each of its states',
                 'The same section, as it reads on each device. The block\'s title asks the question and the first words answer it, so the line reads as this device\'s answer and not as policy: every policy sentence is a limit with no "now" (Phase 14 D-16). The Home Screen advice follows the Safari-tab state on the iPad and iPhone only; it is left out of these four so the line can be compared.',
                 row(*cells[:2]), row(*cells[2:]))
    words = sec('Notes', 'The words, what each rests on, and what was measured.',
                box('The words that ship with Mark\'s approval (D-14)', [
                    'Title: "%s"' % KEPT_Q] + ['%s: "%s"' % (tag, w) for _, tag, w, _ in STATES]),
                box('The advice on this page, provisional until decision 12 (D-11, D-12)', [
                    'Title: "%s". Then: "%s"' % (ADV_TITLE, ADV_BODY),
                    'Steps: ' + ' '.join('%d. %s %s' % (i, l, w) for i, (l, w) in enumerate(ADV_STEPS, 1)),
                    'After them: "%s"' % ADV_AFTER,
                    'Shown only in a Safari tab on the iPad or iPhone: never in a Home Screen app, never on the Mac, never on the Sheet (D-11). The steps are the iPad\'s (Apple\'s iPad User Guide). On the iPhone step 2 reads "%s" (Apple\'s iPhone User Guide); and the iPhone held upright has no Export or Import in its bar (PHONE-01), which is Mark\'s choice on decide-p15-below-724-offer-and-advice.' % ADV_IPHONE_2,
                    'Rests on: a Home Screen app\'s data is kept apart from Safari and is exempt from the seven-day cap (webkit.org/tracking-prevention); an empty store is seeded on open (<code>main.jsx</code>), so a new Home Screen app holds only what Sprinkles comes with; Export and Import move a whole store as a file (<code>transfer.js</code>). Not stated, as not checked: where the exported file lands, whether the sign-in carries into the Home Screen app (the spike, D-01), whether deleting the app removes its data.']),
                box('Made of the library only', [
                    'The storage line and the advice are each the Result line\'s Advice (a Block heading, h3, over Body); the steps are Steps, each led by its name; the closing line is Body. The spacing is proposed decision 42 (R3_Library). No class or style of the page\'s own.',
                    'The storage line is live: it shows what <code>navigator.storage.persisted()</code> answers on this device when the page opens (D-09), after the silent request on open (D-10). Nothing is pressed here.',
                    'The date line stays "Changed 3 Dec 2026": no policy sentence changes. The two blocks are this device\'s answer and help, not policy, so they do not date the page.']),
                box('Measured (the board as a plain page, 1366, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'The page grows from %s to %s tall under the bar; the section heading\'s focus ring is %s.' % (round(CAP['privacyMain']['h'], 1), both('privacy.pageH'), both('privacy.ring')),
                    'The approved paragraph to the storage line %s; the storage line to the advice %s; the advice\'s words to its Steps %s; Steps to the last line %s.' % (both('privacy.bodyToAdv', '%spx'), both('privacy.advToAdv', '%spx'), both('privacy.advToSteps', '%spx'), both('privacy.stepsToBody', '%spx')),
                    'Every new line keeps the 65ch measure: %s; Block heading %s; words %s.' % (both('privacy.measure'), both('privacy.h3Font'), both('privacy.bodyFont')),
                    'The margin notes move nothing on the page (largest difference %s).' % both('privacy.notesShift', '%spx'),
                    'Not verified: nothing on the iPad; no screen reader run; the persisted() answers were not read on any device (the spike does that).']))
    return board('Policy page: the storage line and the Home Screen advice', SUB_PRIV, proposed, page, states, words)

SUB_PRIV = ('2026-12-22: the first section proposes new words for the Home Screen advice, for Mark to approve; everything under it is as it was. v2.1 design round 3, drawn 2026-12-05 for Mark\'s look (Phase 15, OFFL-03; 15-CONTEXT D-09 to D-12). 1366 only. Not approved. The policy page as built (sketch 019, approved, with D-22 and D-24 as built; a scratch build of main at %s) with two new blocks in "What stays on this device"; the approved sentences do not change. The advice\'s words are provisional until decision 12. Purple words are notes and are not in the app.' % COMMIT)

# ---- R3_Home ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
def build_home():
    page = sec('Home in a Safari tab on the iPad',
               'Home at 1366 with the seed\'s recipes, run to its foot. The policy link stays where it is; the advice\'s line stands beside it, 20 to its right, as links in a row stand (sketch 018 decision 18). Framed in purple: the one new line. It leads to the policy page, to "What stays on this device", where the full steps and the reason are.',
               '<div style="margin-top:12px">' + PROV + '</div>',
               f'<div class="lb-stage--bleed" data-measure="home">{shell(CAP["head"]["html"], home_main(True))}</div>')
    still = lambda st=None, extra='': frag(f'<p class="home__foot" style="margin:0">{link("Privacy and network policy", "/privacy")}{link(ADV_LINK, "/privacy#what-stays", st, extra)}</p>')
    states = sec('The line in its states, and where it does not show',
                 'The library\'s Standalone link, drawn in place. Hover is not drawn: the iPad has no hover.',
                 row(cell('Rest', still()), cell('Pressed · underline 2px', still('pressed')), cell('Focus · ink ring, 4px corner', still('focus'))),
                 row(cell('Hit areas · 44 tall, dashed here only', frag(f'<p class="home__foot" style="margin:0;padding:13px 0">{link("Privacy and network policy", "/privacy", None, " lb-hit")}{link(ADV_LINK, "/privacy#what-stays", None, " lb-hit")}</p>'), 'Measured: the two hit areas stand %s apart; they do not meet.' % both('home.hitApart', '%spx')),
                     cell('Mac, Home Screen app, any other browser · as approved', frag(f'<p class="home__foot" style="margin:0">{link("Privacy and network policy", "/privacy")}</p>'), 'The line is left out of the markup; Home\'s foot is sketch 019\'s, unchanged.')))
    notes = sec('Notes', 'The line, the one rule it changes on Home, and what was measured.',
                box('The line (D-11), provisional until decision 12', [
                    'Words: "%s", the advice itself, and Apple\'s own name for the step. It goes to <code>/privacy#what-stays</code>; there the section heading takes focus (proposed decision 43).' % ADV_LINK,
                    'Shows only in a Safari tab on the iPad or iPhone. Never in a Home Screen app, never on the Mac, never inside a pen (Home holds no pen) and never on the Sheet.',
                    'Home keeps its own controls and look (COMP-04); this is the second change to it. The link is the library\'s and takes no class or style; Home\'s foot paragraph changes its rule in <code>home.css</code>: <code>%s</code> (its margin stays). On a narrow window the second link wraps under the first, 32 apart, so the hit areas never meet; not drawn at 393 (phone work is deferred).' % HOME_RULE.replace('\n', ' ')]),
                box('Measured (the board as a plain page, 1366, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'The new link: box %s; a tap lands on it over %s; its letters stand %s from the policy link\'s (boxes %s apart, each box holding 4px of ring room); on the same line: %s.' % (both('home.box'), both('home.hit'), both('home.letters', '%spx'), both('home.gap', '%spx'), both('home.sameLine')),
                    'The policy link does not move: %s.' % both('home.policyMoved'),
                    'Home\'s height under the bar: %s. The line takes no room of its own, since it shares the policy link\'s line.' % both('home.pageH'),
                    'Not verified: nothing on the iPad; the hit areas were asked of the engine, not tapped.']))
    return board('Home with the Home Screen line', SUB_HOME, page, states, notes)

SUB_HOME = ('v2.1 design round 3, drawn 2026-12-05 for Mark\'s look (Phase 15, OFFL-03; 15-CONTEXT D-11). 1366 only. Not approved. Home as built (sketch 019\'s foot, approved; a scratch build of main at %s, Playwright WebKit, coarse pointer, the seed\'s recipes), with the advice\'s short line beside the policy link. Words provisional until decision 12. Purple words are notes and are not in the app.' % COMMIT)

TITLES = {'R3_Offer': 'v2.1 round 3 · 1 of 4 · Update in the bar · 1366 (for Mark\'s look)',
          'R3_Library': 'v2.1 round 3 · 2 of 4 · Library amendment: Bar button, titled block, arrival · 1366 (for Mark\'s look)',
          'R3_Privacy': 'v2.1 round 3 · 3 of 4 · Policy page: storage line and Home Screen advice · 1366 (for Mark\'s look)',
          'R3_Home': 'v2.1 round 3 · 4 of 4 · Home with the Home Screen line · 1366 (for Mark\'s look)'}
assert all(len(t) < 120 for t in TITLES.values()), [len(t) for t in TITLES.values()]
BUILD = (('R3_Offer', build_offer), ('R3_Library', build_library), ('R3_Privacy', build_privacy), ('R3_Home', build_home))

def build_boards(out, plain=False):
    sizes = {}; css = board_css(fonts_local=plain)
    for key, fn in BUILD:
        b = fn(); h = max(int(PM.get(e, {}).get('heights', {}).get(key, 3000)) for e in ('webkit', 'chromium'))
        if plain:
            open(f'{out}/measure-{key}.html', 'w').write(f'<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0}}{css}</style></head><body>{b}</body></html>')
        else:
            assert h <= CAP_H, (key, h); open(f'{out}/project/{key}.dc.html', 'w').write(printstart.board(TITLES[key], b, 1366, h, css))
        sizes[key] = (1366, h)
    if plain:   # the policy page without its margin notes, for the "notes move nothing" check
        open(f'{out}/measure-clean.html', 'w').write(f'<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0}}{css}</style></head><body><div class="lb"><div class="lb-stage--bleed" data-measure="privacy">{shell(CAP["head"]["html"], privacy_main("safari-tab", True, False, True))}</div><div class="lb-stage--bleed" data-measure="homeclean">{shell(CAP["head"]["html"], CAP["homeMain"]["html"])}</div>{strip(CAP["head"]["html"], "strip0")}</div></body></html>')
    return sizes

if __name__ == '__main__':
    out = sys.argv[2]; os.makedirs(out + '/project', exist_ok=True)
    if sys.argv[1] == 'measure': print(build_boards(out, plain=True))
    else:
        c = json.load(open(sys.argv[1])); sizes = build_boards(out); B = c['boards']; N = c['notes']
        page = next((p['id'] for p in c['pages'] if p['name'] == PAGE_NAME), None)
        if page is None:
            page = 'page-%d' % (max(int(p['id'].split('-')[1]) for p in c['pages'] if re.fullmatch(r'page-\d+', p['id'])) + 1)
            c['pages'].insert(1 if c['pages'] and c['pages'][0]['id'] == 'page-home' else 0, {'id': page, 'name': PAGE_NAME})      # pages newest first, after Home
        x = 0
        for key, _ in BUILD:
            fn = key + '.dc.html'; w, h = sizes[key]
            B[fn] = {**dict(page=page, x=x, y=0), **B.get(fn, {}), 'w': w, 'h': h, 'title': TITLES[key]}
            if fn not in c['order']: c['order'].append(fn)
            x = B[fn]['x'] + w + 240
        N["r3-title"] = {**dict(x=0, y=-300, maxW=6184), **N.get('r3-title', {}), **dict(text='v2.1 design round 3: the offline shell (Phase 15; OFFL-02, OFFL-03): Update in the bar, the storage line and the Home Screen advice. For Mark\'s look.', kind='title1', page=page)}
        if 'r3-title' not in c.get('noteOrder', []): c.setdefault('noteOrder', []).append('r3-title')
        json.dump(c, open(out + '/project/canvas.json', 'w'), indent=1, ensure_ascii=False); print(page, sizes)
