# Sid, 2026-11-27 (Mark, chat, 2026-11-27; sketch 011 decision 60). A phone held in landscape is not an editing device: the 724 rung becomes "window 724 or wider AND the device
# screen's short side 600 or more", and a phone in landscape shows the phone arrangement, stretched. The narrow arrangement was drawn and approved at 393 only; these boards show it
# at landscape phone windows for the first time. NOT APPROVED: Mark's look and his one choice (decide-phone-landscape-760-rung).
#   PL_Places    Home, the Notebook, More open and the one-line page: first screens at 852 x 393 and 734 x 343, whole pages at 852, Home and the Notebook at 932 x 430
#   PL_Recipe    the recipe page: with a batch, without one, with a kept Next version draft, awaiting a tasting; first screens at 852 and 734, whole pages at 852
#   PL_Pens      the record pen and the tasting pen open, whole pages at 852 (a board may be 8000 high at most, so they stand apart)
#   PL_Choices   the one choice: what the 760 rung (Home's rows, the Notebook's rows, the Ingredients table) does on a phone in landscape, A and B. The closing words
#                ("in a wider window") are not reopened: Mark chose them on 2026-11-23 with "on the phone there is no wider window to make" written in the option.
# Every panel is the built app's own markup (landscape-capture.mjs: WebKit with touch, a scratch build of main at 3adfd27e whose 724 rung also holds in a short window) under the
# app's own stylesheets, resolved at the panel's window width with the below-724 blocks forced on and the from-724 blocks forced off (a canvas artboard gets no viewport of its
# own). Nothing is drawn over the markup except on PL_Choices: B forces the below-760 blocks on as well (CSS only; the markup is the same). The purple dashed line on a whole page marks where the first screen ends; it is a note, not in the app.
#   node landscape-capture.mjs <scratch dist> <shots dir> ; python3 landscape.py measure <out> ; node landscape-measure.mjs <out>/measure.html ; python3 landscape.py <canvas.json read from the artifact root> <out>
import json, os, re, sys, html as _html
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from cssscope import TOK, APPC, NBC, SHELLC, resolve_media, scope_css, unique_ids, APP_ROOT
import printstart
CAP = json.load(open(HERE + '/landscape-capture.json'))['states']
BM = {r['pid']: r for r in json.load(open(HERE + '/landscape-measure.json'))} if os.path.exists(HERE + '/landscape-measure.json') else {}      # a drawn (B) panel's own page height, from landscape-measure.mjs
HOMEC = open(os.path.join(APP_ROOT, 'home.css')).read() + '\n'
esc = lambda s: _html.escape(str(s), quote=True)
WINS = {852: 393, 932: 430, 734: 343, 814: 380}

def force(css, also760=False):
    """The phone arrangement forced: every below-724 block holds, every from-724 block does not. also760: the below-760 blocks hold too (choice B)."""
    css = css.replace('(max-width: 723.98px)', '(max-width: 99999px)').replace('(min-width: 724px)', '(min-width: 99999px)')
    if also760: css = css.replace('(max-width: 759.98px)', '(max-width: 99999px)')
    return css
# C (Mark's comment on PL_Choices, 2026-11-27: "I actually don't like the full-width filled action buttons"): the phone rows as in B, but in a phone held in landscape Home's
# actions are as wide as their words, at the row's start, as the from-760 rows already draw them. Two declarations over the below-760 block; existing tokens only; 393 upright is not touched.
C_CSS = '.home__actions{width:auto}.home__action{flex:0 0 auto}'
def scoped(W, cls, also760=False, extra=''):
    pc = ''.join(resolve_media(force(c, also760), W, True) for c in (TOK, APPC, NBC, SHELLC, HOMEC)) + extra; pc = re.sub(r'(^|\})(\s*):root\s*\{', r'\1\2body{', pc)
    return scope_css(pc, cls).replace('100vh', f'{WINS[W]}px')
NOTE_CSS = '''
.dl-wrap{font-family:var(--face-grotesk);color:#141414}
.dl-title{font-size:20px;line-height:26px;font-weight:600;margin:0}
.dl-sub{font-size:15px;line-height:21px;color:#595959;margin:4px 0 0}
.dl-cap{font-family:var(--face-grotesk);font-size:15px;line-height:21px;font-weight:600;margin:0;color:#141414}
.dl-cap small{display:block;font-weight:400;font-size:13px;line-height:18px;color:#595959}
.fp-win{box-sizing:border-box;position:relative;outline:1px solid #c9c9c4;overflow:hidden;transform:translateZ(0)}
.pl-fold{position:absolute;left:0;right:0;height:0;border-top:2px dashed #7a2e8e;z-index:50;pointer-events:none}
.pl-fold span{position:absolute;right:4px;top:2px;padding:0 6px;border-radius:3px;background:#7a2e8e;color:#ffffff;font:600 11px/16px var(--face-grotesk)}
'''
USED = {}      # scope class -> (W, also760), filled as panels are made, so a board carries only the stylesheets its panels use
def css_for(classes):
    return printstart.FONT + resolve_media(TOK, 1366, True) + NOTE_CSS + ''.join(scoped(USED[c][0], '.' + c, USED[c][1], USED[c][2]) for c in sorted(classes)) + '[hidden]{display:none !important}'

PANELS = []
def P(pid, key, cap, sub, whole=False, b=False, edit=None, c=False):
    """A panel: one captured state in its own window. whole: the page's full height (as measured in WebKit), with the first screen's end marked; else the window itself."""
    W = int(key.rsplit('_', 1)[1]); H = WINS[W]; s = CAP[key]; h = printstart.drop_hidden(s['html'])
    if edit: h = edit(h)
    b = b or c; cls = f'plw-{W}{"c" if c else "b" if b else ""}'; USED[cls] = (W, b, C_CSS if c else '')
    ph = (BM.get(pid, {}).get('pageH', s['m']['scrollH']) if b else s['m']['scrollH']) if whole else H
    fold = f'<div class="pl-fold" style="top:{H}px"><span>first screen ends · {W} × {H}</span></div>' if whole and ph > H else ''
    PANELS.append(dict(pid=pid, W=W, H=H, cls=cls, h=ph, whole=whole, want=s['m']['scrollH'], cap=cap, sub=sub, html=f'<div class="fp-win {cls}" data-pid="{pid}" data-want="{s["m"]["scrollH"]}" style="width:{W}px;height:{ph}px">{unique_ids(h, pid)}{fold}</div>'))
    return PANELS[-1]
def flow(head, sub, rows_, gap=64, PAD=48, LABH=110):
    y = 48; body = f'<div class="dl-wrap" style="position:absolute;left:{PAD}px;top:{y}px;width:1700px"><p class="dl-title">{esc(head)}</p><p class="dl-sub">{sub}</p></div>'; y += 130; bw = 1800; classes = set()
    for title, desc, cells in rows_:
        if title:
            body += f'<div class="dl-wrap" style="position:absolute;left:{PAD}px;top:{y}px;width:1700px"><p class="dl-cap" style="font-size:17px;line-height:23px">{esc(title)}<small style="font-size:14px;line-height:20px">{desc}</small></p></div>'; y += 84
        x = PAD; rowh = max(c['h'] for c in cells)
        for c in cells:
            classes.add(c['cls'])
            body += f'<div style="position:absolute;left:{x}px;top:{y}px;width:{c["W"]}px"><div class="dl-wrap" style="height:{LABH}px"><p class="dl-cap">{esc(c["cap"])}<small>{c["sub"]}</small></p></div>{c["html"]}</div>\n'
            x += c['W'] + gap
        bw = max(bw, x - gap + PAD); y += LABH + rowh + 72
    return body, int(bw), int(y), classes

M = lambda key: CAP[key]['m']
def ctl(key, words):
    return next(c for c in M(key)['controls'] if c['t'].startswith(words))
def longest(key, el):
    return max((l for l in M(key)['longest'] if l['el'].startswith(el)), key=lambda l: l['perLine'], default=None)

# ---- the boards ------------------------------------------------------------------------------------------------------------------------------------------------------------------
SAFARI = 'the size iOS Safari is expected to give the page on that phone (its bar showing, the notch sides kept clear): a recalled figure, not read from a device'
def build_places():
    tabs = M('home_852')['tabs']['h']; head = M('home_852')['head']['h']
    r1 = [P('pl-home-852', 'home_852', 'Home · 852 × 393', f'The header ({head:g} high) scrolls away; the tab row ({tabs:g} high) stays, so {393 - tabs:g} of 393 show the page. At this width Home draws its from-760 rows (the choice board).'),
          P('pl-home-draft-852', 'home_draft_852', 'Home · a Next version draft kept', 'The lead reads the sentence; Next version, Keep developing in the lead and the record act on that version are left out, as at 393. One line here (two at 393).')]
    r2 = [P('pl-nb-852', 'notebook_852', 'Notebook · 852 × 393', 'No New recipe, as at 393. Counts stand at the right (the from-760 row).'),
          P('pl-more-852', 'more_852', 'More open', 'The panel opens above the tab row at the right edge, as at 393: Ingredients, Kitchen, then Search. No Import or Export. It clears the top of the window.')]
    r3 = [P('pl-new-852', 'new_852', 'New recipe’s address · the one-line page', '“Done in a wider window.”, the words Mark chose on 2026-11-23 with the phone in view. Turning the phone does not make the window wide enough; the sentence does not change.'),
          P('pl-ing-852', 'ingredients_852', 'Ingredients · 852 × 393', 'The library, read-only, in its from-760 form.')]
    r4 = [P('pl-home-734', 'home_734', 'Home · 734 × 343', f'The same phone as Safari lays it out. Below 760, so Home draws its phone rows: no rail, no marks, one filled action as wide as the row ({ctl("home_734", "Record tasting")["w"]:g} wide in the lead). {343 - tabs:g} of 343 show the page.'),
          P('pl-nb-734', 'notebook_734', 'Notebook · 734 × 343', 'Below 760: counts under the name.'),
          P('pl-more-734', 'more_734', 'More open · 734 × 343', 'The panel still clears the top of the window (its top is 115 down).')]
    r5 = [P('pl-home-932', 'home_932', 'Home · 932 × 430', 'The widest phone.'), P('pl-nb-932', 'notebook_932', 'Notebook · 932 × 430', '')]
    r6 = [P('pl-home-852-whole', 'home_852', 'Home · the whole page at 852', 'No sideways scroll at any of the four windows (measured).', whole=True),
          P('pl-nb-852-whole', 'notebook_852', 'Notebook · the whole page at 852', f'The longest description runs {longest("notebook_852", "p.nb__desc")["perLine"]} characters a line.', whole=True)]
    return flow('Phone in landscape · Home, Notebook, More and the one-line page', 'Drawn 2026-11-27 for Mark’s look; not approved. The phone arrangement (below 724) at landscape phone windows, as the build draws it once the rule holds: built markup, nothing drawn over it. 852 × 393 and 932 × 430 are the phones with nothing taken off for the browser; 734 × 343 is ' + SAFARI + '.',
                [('852 × 393 · first screens', 'Each panel is one window: what shows before any scroll.', r1), ('', '', r2), ('', '', r3), ('734 × 343 · first screens', 'The same phone with Safari’s bar and the notch sides taken off (expected; not read from a device).', r4), ('932 × 430 · first screens', '', r5),
                 ('Whole pages at 852', 'The purple dashed line marks the end of the first screen; it is a note. The tab row is drawn at the page’s end here; in the window it stays at the bottom.', r6)])

def build_recipe():
    act = ctl('recipe_tasted_852', 'Record another'); d = longest('recipe_tasted_932', 'p.notebook-recipe__description')
    r1 = [P('pr-tasted-852', 'recipe_tasted_852', 'With a batch, tasted · 852 × 393', f'Title, description, Rename and the version line fill the first screen. The filled action starts {act["y"]:g} down; the tab row covers from {393 - 56}. So Record another and Print sheet need a short scroll (they show at once at 393 upright).'),
          P('pr-draft-852', 'recipe_tasted_draft_852', 'A Next version draft kept', '“Draft: Version 2 · less cream. Finish it in a wider window.” in place of the record act; Print sheet stays. The sentence also starts under the tab row.')]
    r2 = [P('pr-none-852', 'recipe_none_852', 'Without a batch · 852 × 393', f'A recipe with no description: Record batch starts {ctl("recipe_none_852", "Record batch")["y"]:g} down and shows whole.'),
          P('pr-await-852', 'awaiting_852', 'A batch awaiting its tasting', 'Record tasting is the filled action.')]
    r3 = [P('pr-tasted-734', 'recipe_tasted_734', 'With a batch · 734 × 343', f'{343 - 56} of 343 show the page: the first screen ends at the Version label.'),
          P('pr-draft-734', 'recipe_tasted_draft_734', 'A draft kept · 734 × 343', 'The sentence is below the first screen.'),
          P('pr-tasted-932', 'recipe_tasted_932', 'With a batch · 932 × 430', f'The description runs {d["perLine"]} characters a line here ({d["widest"]:g} wide).')]
    r4 = [P('pr-tasted-852-whole', 'recipe_tasted_852', 'With a batch · the whole page at 852', 'Band, the Sheet in one column with the list table (As made under the planned amount), Balance and Watch for folded, Instructions, then the batch record. The table’s figures stand at the two edges, 812 apart. Steps run up to 84 characters a line.', whole=True),
          P('pr-none-852-whole', 'recipe_none_852', 'Without a batch · the whole page at 852', '', whole=True)]
    return flow('Phone in landscape · the recipe page and the batch record', 'Drawn 2026-11-27 for Mark’s look; not approved. Built markup under the phone arrangement, nothing drawn over it. 734 × 343 is ' + SAFARI + '.',
                [('852 × 393 · first screens', '', r1), ('', '', r2), ('734 × 343 and 932 × 430 · first screens', '', r3), ('Whole pages at 852', 'The purple dashed line marks the end of the first screen; it is a note.', r4)], LABH=124)
def build_pens():
    r5 = [P('pr-pen-852-whole', 'pen_852', 'The record pen open (Record batch) · the whole page at 852', 'Recording a batch stays a phone job. The pen takes its phone arrangement: each As made field under its planned amount, the log column stacked. With the keyboard up in landscape very little of it shows at once; that is the phone’s, not the page’s.', whole=True),
          P('pr-tpen-852-whole', 'tasting_pen_852', 'The tasting pen open (Record tasting) · the whole page at 852', 'The log column keeps its own width (it does not stretch to 852), so the scales read as they do at 393.', whole=True)]
    return flow('Phone in landscape · the record pen and the tasting pen', 'Drawn 2026-11-27 for Mark’s look; not approved. Built markup under the phone arrangement at 852 × 393, nothing drawn over it. Opened by the band’s filled action, as at 393.', [('Whole pages at 852', 'The purple dashed line marks the end of the first screen; it is a note.', r5)], LABH=124)

def build_choices():
    a1 = [P('pc-home-a-852', 'home_852', 'A · 852 × 393 · width decides, as today', 'The 760 rung stays a window width. A phone 760 or wider (814 to 932 in landscape) draws the roomier rows: rail, batch marks, Keep developing beside the filled action. Built as it is; nothing to build.', whole=True),
          P('pc-home-a-734', 'home_734', 'A · 734 × 343 · the same phone under Safari', f'Under 760, so the phone rows, each filled action {ctl("home_734", "Record batch")["w"]:g} wide. Two phones, or one phone in two browsers, can show different Homes.', whole=True)]
    b1 = [P('pc-home-b-852', 'home_852', 'B · 852 × 393 · a phone always draws the phone rows', 'The 760 rung takes the same rule as the 724 rung: on a phone, the below-760 rows at every width. One Home on every phone; the filled action is 812 wide here (892 at 932).', whole=True, b=True),
          P('pc-nb-a-852', 'notebook_852', 'A · the Notebook at 852', 'Counts at the right.'), P('pc-nb-b-852', 'notebook_852', 'B · the Notebook at 852', 'Counts under the name, as at 393.', b=True)]
    W_ = lambda pid: BM.get(pid, {}).get('acts', [{}])[0].get('w', 0)
    c1 = [P('pc-home-c-852', 'home_852', 'C · 852 × 393', f'Record tasting is {W_("pc-home-c-852"):g} wide and 44 high (812 in B). No rail, no marks, one action a row, as in B.', whole=True, c=True),
          P('pc-home-c-734', 'home_734', 'C · 734 × 343', f'The same {W_("pc-home-c-734"):g} by 44 (694 in A and B).', whole=True, c=True),
          P('pc-home-c-932', 'home_932', 'C · 932 × 430', f'The same {W_("pc-home-c-932"):g} by 44 (892 in B).', whole=True, c=True),
          P('pc-home-c-draft-852', 'home_draft_852', 'C · a kept draft in the lead · 852 × 393', 'The sentence, then Adapt at its own width.', c=True)]
    return flow('Phone in landscape · one choice for Mark: the 760 rung on a phone', 'Drawn 2026-11-27, C added the same day for Mark’s comment; not decided (decide-phone-landscape-760-rung). Home’s rows, the Notebook’s rows and the Ingredients table change form at a window 760 wide, a second rung inside the landscape phone range (734 to 932). Built markup; B changes only which stylesheet blocks hold, and C adds two declarations over B. Whole pages; the purple dashed line marks the end of the first screen.',
                [('A · the 760 rung stays a window width, as today', 'Nothing to build beyond the 724 rule.', a1), ('B · the 760 rung follows the phone rule', 'On a phone the below-760 form holds at every width: the page Mark approved at 393, stretched. Two more stylesheet blocks join the rule. Mark on this row’s filled action, 2026-11-27: “I actually don’t like the full-width filled action buttons”.', b1),
                 ('C · as B, but turned, the filled action is as wide as its words (recommended)', 'Added 2026-11-27 for Mark’s comment. The phone rows, with each action at the row’s start, as wide as its label and 44 high, the form the from-760 rows already use. Upright at 393 nothing changes: the action there stays full width, as approved.', c1)], LABH=124)

TITLES = {'PL_Places': 'Phone in landscape · Home, Notebook, More, one-line page · 852 × 393, 734 × 343, 932 × 430 (2026-11-27; for Mark’s look)',
          'PL_Recipe': 'Phone in landscape · recipe page with and without a batch, a kept draft · 852, 734, 932 (2026-11-27; for Mark’s look)',
          'PL_Pens': 'Phone in landscape · the record pen and the tasting pen open · 852 × 393 (2026-11-27; for Mark’s look)',
          'PL_Choices': 'Phone in landscape · one choice: the 760 rung on a phone, A, B or C (C added for Mark’s comment) (2026-11-27; not decided)'}
BUILD = (('PL_Places', build_places), ('PL_Recipe', build_recipe), ('PL_Pens', build_pens), ('PL_Choices', build_choices))
PAGE = ('page-29', 'Phone in landscape')

def build_boards(out):
    sizes = {}
    for key, fn in BUILD:
        body, w, h, classes = fn()
        main = f'<div style="position:relative;width:{w}px;height:{h}px;background:#ffffff">{body}</div>'
        open(f'{out}/project/{key}.dc.html', 'w').write(printstart.board(TITLES[key], main, w, h, css_for(classes))); sizes[key] = (w, h)
    return sizes
def measure_html():
    pb = ''.join(p['html'].replace('class="fp-win', 'style2="" class="fp-win pl-measure', 1) for p in PANELS)
    return '<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0}%s.pl-measure{margin:0 0 40px}</style></head><body>%s</body></html>' % (css_for(set(USED)).replace('/_blob/37ac467ba5558024f5fb5a2e5c22a7bc', os.path.join(HERE, '..', '..', 'app', 'public', 'fonts', 'caveat-regular.woff2')), pb)

if __name__ == '__main__':
    out = sys.argv[2]; os.makedirs(out + '/project', exist_ok=True)
    if sys.argv[1] == 'measure':
        build_boards(out); open(out + '/measure.html', 'w').write(measure_html()); print(len(PANELS), 'panels', sorted(USED))
    else:
        c = json.load(open(sys.argv[1])); sizes = build_boards(out); B = c['boards']; N = c['notes']
        if not any(p['id'] == PAGE[0] for p in c['pages']): c['pages'].insert(1, {'id': PAGE[0], 'name': PAGE[1]})      # pages newest first, after Home
        x = 0
        for key, (w, h) in sizes.items():
            fn = key + '.dc.html'; B[fn] = {**dict(x=x, y=0, page=PAGE[0]), **B.get(fn, {}), 'w': w, 'h': h, 'title': TITLES[key]}      # a board Mark has moved keeps its place
            if fn not in c['order']: c['order'].append(fn)
            x = B[fn]['x'] + w + 240
        N['pl-title'] = {**dict(x=0, y=-300, maxW=x), **N.get('pl-title', {}), **dict(text='Phone in landscape: the phone arrangement at 852 × 393 and 932 × 430, for Mark’s look (2026-11-27; sketch 011 decision 60)', kind='title1', page=PAGE[0])}
        if 'noteOrder' in c and 'pl-title' not in c['noteOrder']: c['noteOrder'].append('pl-title')
        json.dump(c, open(out + '/project/canvas.json', 'w'), indent=1, ensure_ascii=False); print(sizes)
