# Sid, 2026-12-23 (Phase 17). Two boards on a canvas page of their own, "v2.1: one draft in two windows", for Mark's answer of that day on decide-draft-in-two-windows, one-per-version:
# "One draft per version: opening a pen brings the kept words back, and only one window can have it open". It fixes bug-pen-opened-over-kept-draft-loses-words. NOT APPROVED:
# look-one-draft-two-windows; the second board draws the recommendation of decide-kept-draft-other-button.
#   OD_Draft   Words kept and no pen open anywhere; the pen open in another tab; what this window shows when that one saves, cancels or closes; the phone's Record tasting; the rules.
#   OD_Other   A draft of one kind kept, and the button of another kind pressed (a kept batch, Next version pressed).
# No new piece, class, token or place: the page as built and its own page notice (.page-status). The refusal is the built one of Update and Sign in ("This version is open in another
# tab. Save or cancel it there before updating."; Shell.jsx, ThisDevicePage.jsx) with its last words changed, and it is said on the press, as they say it and as the control library rules
# ("a control that cannot act says so in words when pressed"). Nothing here depends on a page that follows the device's store.
# As built: onedraft-capture.mjs captures the pages from a scratch build of main (SPRINKLES_CENTRAL=on, Phase 17's dev entry, WebKit, 1366 and 393, coarse) and reads today's loss.
#   node onedraft-capture.mjs <commit> ; python3 onedraft.py measure <out> ; node onedraft-measure.mjs <out> [shots] ; python3 onedraft.py <canvas.json read from the artifact root> <out>
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import p15, p16, p16e, printstart
from cssscope import TOK, resolve_media
CAP = json.load(open(HERE + '/onedraft-capture.json'))
p16e.CAP = CAP                                   # p16e.app_css_at reads its module's capture (as p16g.py sets it)
PM = json.load(open(HERE + '/onedraft-measure.json')) if os.path.exists(HERE + '/onedraft-measure.json') else {}
CAP_H = 8000; COMMIT = CAP['commit']; PAGE_NAME = 'v2.1: one draft in two windows'
sec, box, cell, row, board = p15.sec, p15.box, p15.cell, p15.row, p15.board
cap, tbox, tbl, bleed = p16.cap, p16.tbox, p16.tbl, p16.bleed
NOTE9 = '''
.asw1366 .shell,.as393 .shell{min-height:0}
.asw1366 .shell__head{position:static}
.lb-win--n{border:1px solid #d6dad7}
'''
def css():
    fonts = ''.join(re.findall(r'@font-face\{[^}]*\}', CAP['css']['text'].replace('url(/fonts/caveat-regular.woff2)', 'url(%s)' % p15.CAVEAT_BLOB)))
    return resolve_media(TOK, 1366, True) + fonts + p16e.app_css_at(1366, '.asw1366') + p16e.app_css_at(393, '.as393') + p15.NOTE + p16.NOTE4 + NOTE9 + '[hidden]{display:none !important}'
def pm(path, eng='webkit'):
    v = PM.get(eng, {})
    for k in path.split('.'): v = v.get(k, {}) if isinstance(v, dict) else {}
    return 'not yet measured' if v in ({}, None) else str(v)
def both(path):
    w, c = pm(path), pm(path, 'chromium'); return w if w == c or c == 'not yet measured' else f'{w} ({c} in Chrome)'

# ---- the words. Proposals until Mark's look. KEPT is built and approved (sketch 010); the refusal is the built sentence with its last words changed. ---------------------------------------
KEPT = 'Draft kept. Cancel discards it.'
SRC = open(HERE + '/../../app/src/ui/Shell.jsx').read() + open(HERE + '/../../app/src/ui/ThisDevicePage.jsx').read()
BUILT = 'This version is open in another tab. Save or cancel it there before '
assert BUILT + 'updating.' in SRC and BUILT + 'signing in.' in SRC
NEXT, BATCH, CORRECT, OTHER, TASTING, HERE_ = 'opening Next version', 'recording a batch', 'correcting a batch', 'correcting another batch', 'recording a tasting', 'opening the draft here'
def ELSE(act): return BUILT + act + '.'
def OTHERKIND(kind, act): return f'{kind} draft kept. Save or cancel it before {act}.'
for k in ('backNext', 'backRecord', 'backCorrect', 'backBase', 'n393back'): assert CAP[k]['notice'] == KEPT, k
T = CAP['today_close']; TB = CAP['today_batch']
assert T['before'][0]['why'] and T['why'] == '' and T['notice'] == '' and T['after'] == [] and TB['before'][0]['kind'] == 'record' and TB['after'] == []
assert CAP['locks'] == {'next': ['sprinkles-pen:versions:coconut-v2'], 'record': ['sprinkles-pen:versions:coconut-v2'], 'correct': ['sprinkles-pen:batches:coconut-v2-batch-01'], 'none': []}

# ---- the pages as captured, with the notice's words drawn in the build's own element -----------------------------------------------------------------------------------------------------
P = re.compile(r'<p class="page-status" role="status" aria-live="polite">[^<]*</p>')
def main(src, words):
    m = CAP[src]['main']['html'] if 'main' in CAP[src] else CAP[src]['shot']['main']['html']; assert len(P.findall(m)) == 1, src
    return P.sub(f'<p class="page-status" role="status" aria-live="polite">{words}</p>', m).replace(' data-discover="true"', '')
def head(src): return (CAP[src]['head'] if 'head' in CAP[src] else CAP[src]['shot']['head'])['html']
def win(src, words, h, key): return f'<div class="lb-win" style="height:{h}px" data-measure="{key}" data-w="1366"><div class="asw1366"><div class="shell">{head(src)}<div class="shell__body">{main(src, words)}</div></div></div></div>'
def phone(src, words, key, scroll=0, h=852):
    """One 393 by 852 window: the header in the page's flow, the page moved up by what the window has scrolled, the tab row and the notice fixed to the window's foot (the frame holds them)."""
    # The notice's max-width counts the real window (100vw); the frame says 393 in its place, which is what the phone's window is.
    return (f'<div class="lb-win lb-win--n" style="width:393px;height:{h}px" data-measure="{key}" data-w="393"><div class="as393"><div class="shell" style="margin-top:-{scroll}px">{head(src)}<div class="shell__body">{main(src, words)}</div>{CAP[src]["tabs"]["html"]}</div></div></div>')
def notice(words, key): return f'<div class="lb-win" style="width:760px;height:90px" data-measure="{key}" data-w="760"><div class="asw1366"><div class="page-status-anchor"><p class="page-status" role="status" aria-live="polite">{words}</p></div></div></div>'
def ncell(tag, words, key, say=None): return cell(tag, notice(words, key), say, 'lb-stage', 'padding:0')
NOTE_CSS = '.as393 .page-status{max-width:calc(393px - 2 * var(--gap-page))}'

ANSWER = ('Mark\'s answer of 2026-12-23 (decide-draft-in-two-windows): "One draft per version: opening a pen brings the kept words back, and only one window can have it open". '
          'It fixes bug-pen-opened-over-kept-draft-loses-words, where typed words are lost.')
def SUB(what): return (f'Drawn 2026-12-23 (Phase 17). Not approved. {what} {ANSWER} The pages are the build\'s own markup and CSS (a scratch build of main at {COMMIT}, Playwright WebKit, coarse pointer, the seed\'s Coconut, version 2; the typed words are made up). '
                       'Nothing new is drawn on the page: only the words in the page\'s own notice are new. Purple words and frames are notes and are not in the app.')

def build_draft():
    today = sec('Before this is built · not a target',
                'Measured on the build. Next version was opened in window 2, Why was typed in and the window closed: the draft is kept. In window 1, open on the same version all along, Next version was then pressed. Why is blank, no notice shows, and Cancel deleted the kept draft. '
                'The same with a batch: a batch typed and left in window 2 was deleted by Next version and Cancel in window 1.',
                bleed(win('today_close', '', 470, 'od0')), cap('As built · Next version pressed in window 1 · the kept words are not here and nothing says they exist'))
    a = sec('1 · Words are kept, and no window has the pen open',
            'The page looks as it does today and says nothing. It cannot promise more: this window may not have heard of the draft yet. Home still says "Draft open on this version · Go to draft", as built. '
            'The press is where it matters. The button reads the kept draft first, and the pen opens with the words in it and today\'s notice.',
            bleed(win('cocoRest', '', 760, 'oa1')), cap('Window 1, before the press · as built · every button stands and can be pressed'),
            bleed(win('backNext', KEPT, 760, 'oa2'), 28), cap(f'After Next version · the kept words are back · "{KEPT}" as built'),
            '<p class="lb-cap">Record batch, Record another, Correct and Record tasting do the same with their own drafts (Record another\'s form is on OD_Other; Record tasting\'s in part 4).</p>')
    b = sec('2 · The pen is open in another tab',
            'Window 1 still shows its page and every button keeps its label. A press opens nothing and changes nothing, and the page\'s notice says why and where. It is the sentence the app already says when Update or Sign in is pressed at such a moment; only its last words change with the button. '
            'It is said on the press, because only then does the app ask the browser whether another tab has the pen, so the page never shows a reason that is out of date.',
            bleed(win('cocoRest', ELSE(NEXT), 760, 'ob1')), cap('Window 1 · Next version pressed while a pen on this version is open in another tab · no pen opens · focus stays on Next version'),
            bleed(win('baseRest', ELSE(BATCH), 860, 'ob2'), 28), cap('Standard Base, version 2, with no batch yet · Record batch pressed · the same'),
            row(ncell('Record batch, Record another', ELSE(BATCH), 'ob3'), ), row(ncell('Correct', ELSE(CORRECT), 'ob4')), row(ncell('Record tasting', ELSE(TASTING), 'ob5')),
            row(ncell('Opening the page itself, with a draft kept (Go to draft on Home, a link, a reload)', ELSE(HERE_), 'ob6', 'Today the page opens a second pen on the same words here. It now opens for reading, with this notice.')),
            box('Which pens count', ['Any pen on this version, whichever button is pressed here: Next version, Record batch, Record another, Correct and Record tasting share the version\'s one draft. An open pen with nothing typed counts too.',
                                     'Not touched: Rename, Show changes, Print sheet, History and every link. Another version of the recipe is free.']))
    c = sec('3 · When the other tab saves, cancels or closes',
            'The other tab lets go of the pen, and the next press here opens one. Nothing opens by itself and nothing is said when it lets go.',
            tbox('What this window shows, and what the next press does', tbl(['In the other tab', 'This window shows', 'The next press here'], [
                ['<b>Saves</b>', 'The page reads itself again, as built: the new version is in History, or the new batch is on the page. No notice: it was your own save.', 'Opens an empty pen. No draft is kept any more.'],
                ['<b>Cancels</b>', 'No change. The words were discarded there.', 'Opens an empty pen.'],
                ['<b>Closes, with words typed</b>', 'No change.', f'Brings the words back: "{KEPT}"'],
                ['<b>Closes, with nothing typed</b>', 'No change.', 'Opens an empty pen.'],
                ['<b>Reloads</b>', 'No change.', 'The other tab takes its pen up again, so the notice of part 2. If the press here lands during the reload, the pen and the words open here, and the other tab gets the notice.']])),
            box('Someone about to press', [
                'The press is answered by what is true at that moment. A moment too early: the notice; press again and the pen opens. A moment later: the pen opens.',
                'A notice already on screen goes after its five seconds, as every notice does, even if the other tab lets go sooner.',
                'Pressed in two windows at the same moment: one gets the pen, the other the notice.']))
    ph = sec('4 · On the phone: Record tasting',
             'The same two answers at 393, for the one job the phone has here. The notice stands above the tab row, as built.',
             row(cell('Record tasting pressed · the pen is open in another tab', phone('n393rest', ELSE(TASTING), 'on1'), None, 'lb-stage', 'padding:0'),
                 cell('Record tasting pressed · a tasting is kept, no pen open', phone('n393back', KEPT, 'on2', CAP['n393press']['scrollY']), 'The window goes where Record tasting takes it today: the Tasted date.', 'lb-stage', 'padding:0')),
             box('A Next version draft on the phone', ['As built, the phone does not finish one: Record tasting is not drawn and the page says "Draft: Version 3 · less oil. Finish it in a wider window." If that draft was kept after the page opened, the press opens nothing and the page then shows that line, with the button gone.']))
    notes = sec('Notes', 'What the build must hold to, and what was measured.',
                box('Rules', [
                    '<b>One pen for each version, in one window.</b> A press asks for the pen first, then reads the kept draft, then opens. The words come back before anything can be typed, so nothing is written over them.',
                    '<b>Which pen another tab holds.</b> Measured: Next version and Record another hold the version (versions:coconut-v2); Correct holds its batch (batches:coconut-v2-batch-01). So a press here asks about the version and every batch of it.',
                    '<b>The app cannot tell which tab.</b> The browser says only that one has it, so the words say "another tab" and no more. "Tab" is the word the app already uses for this in five sentences; a second window is a tab too.',
                    '<b>Read aloud:</b> the notice, once, politely, as built. Focus stays on the button that was pressed. When the words come back, focus goes where that pen puts it today.',
                    '<b>Edit</b> keeps the same one draft and is held by the same rule: an Edit open in another tab gives the notice of part 2.']),
                box('On the LAN preview', ['The browser gives no locks on an address without https, so the app cannot know that another tab has the pen. No notice shows: the press opens the pen here with the words last kept, and two pens on one draft are possible, as today. The words kept and brought back (part 1) work there. The hosted address has locks.']),
                box('Measured (the board as a plain page, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'The notice at 1366: Next version %s, a batch %s, a correction %s, a tasting %s, opening the page %s; each on %s lines, %s above the foot. The built one, "%s", %s.' % (both('ob1.notice'), both('ob3.notice'), both('ob4.notice'), both('ob5.notice'), both('ob6.notice'), both('ob1.lines'), both('ob1.foot'), KEPT, both('oa2.notice')),
                    'At 393: %s on %s lines, %s above the tab row; nothing past the window (%s).' % (both('on1.notice'), both('on1.lines'), both('on1.footTabs'), both('on1.past')),
                    'The buttons under the notice in part 2: %s. The same as in part 1: %s.' % (both('ob1.openers'), both('sameOpeners')),
                    'Not verified: nothing on the iPad, the iPhone or real Safari; no screen reader run; none of this is built.']))
    return board('One draft for each version, in one window', SUB('What the maker sees when a version has kept words, and when its pen is open in another tab.'), today, a, b, c, ph, notes)

PAIRS = [('Next version', 'Record batch, Record another', OTHERKIND('Next version', BATCH)), ('Next version', 'Correct', OTHERKIND('Next version', CORRECT)), ('Next version', 'Record tasting (Home, from 724 up)', OTHERKIND('Next version', TASTING)),
         ('Record batch, Record another', 'Next version', OTHERKIND('Batch', NEXT)), ('Record batch, Record another', 'Correct', OTHERKIND('Batch', CORRECT)), ('Record batch, Record another', 'Record tasting', OTHERKIND('Batch', TASTING)),
         ('Correct', 'Next version', OTHERKIND('Batch', NEXT)), ('Correct', 'Record another', OTHERKIND('Batch', BATCH)), ('Correct', 'Correct, on another batch', OTHERKIND('Batch', OTHER)), ('Correct', 'Record tasting, on another batch', OTHERKIND('Batch', TASTING)),
         ('Record tasting', 'Next version', OTHERKIND('Tasting', NEXT)), ('Record tasting', 'Record another', OTHERKIND('Tasting', BATCH)), ('Record tasting', 'Correct, on another batch', OTHERKIND('Tasting', OTHER)), ('Record tasting', 'Record tasting, on another batch', OTHERKIND('Tasting', 'recording another tasting'))]
def build_other():
    a = sec('A batch is kept, and Next version is pressed · recommended',
            'The store holds one draft for each version, so the kept batch and a new Next version cannot both stand. The kept form opens, whichever button was pressed, with its words in it, as a reload does today. The notice names what came back and what to do before the button that was pressed. '
            'Nothing is lost and nothing is asked. After Save or Cancel, Next version stands in its place again; it does not open by itself.',
            bleed(win('cocoRest', '', 700, 'oc1')), cap('Before the press · a batch was typed and left; the page says nothing, as in part 1 of OD_Draft'),
            bleed(win('backRecord', OTHERKIND('Batch', NEXT), 900, 'oc2'), 28), cap('After Next version · Record another\'s form, with the words kept in it · focus on Churned, where that form puts it'))
    alt = sec('The other way · for the pick',
              'Nothing opens. The notice names the draft and the button that brings it back. It is one more press for the same end, and the maker still cannot see the words when told about them.',
              row(ncell('Next version pressed · a batch kept', 'Batch draft kept. Finish it in Record another before opening Next version.', 'oc3')))
    words = sec('The words for each pair', 'One sentence, two parts that change: the draft that came back and the button that was pressed. When the button pressed is the kept draft\'s own, it is today\'s: "%s"' % KEPT,
                tbox('Kept draft, button pressed, notice', tbl(['Kept from', 'Pressed', 'The kept form opens and the notice says'], [[k, p, f'"{w}"'] for k, p, w in PAIRS])),
                box('Rules', [
                    'A kept correction or tasting belongs to its batch: when another batch is on screen, the page goes to that batch first, as a reload does today.',
                    'Correct and Record tasting on the same batch open the same form, so either brings the draft back with today\'s notice. Add tasting stands there as built.',
                    'A kept Edit follows the same rule: the press goes to the Edit page, with "%s"' % OTHERKIND('Edit', NEXT),
                    'On the phone a kept Next version is not opened (OD_Draft, part 4).',
                    'If the kept draft\'s pen is open in another tab, that comes first: the notice of OD_Draft, part 2.']),
                box('Measured (WebKit, Chrome in brackets where it differs)', [
                    'The notice drawn %s, lines: %s; the longest of the pairs, "%s", is %d characters against %d for the longest on OD_Draft (%s).' % (both('oc2.notice'), both('oc2.lines'), max((w for _, _, w in PAIRS), key=len), max(len(w) for _, _, w in PAIRS), len(ELSE(HERE_)), both('ob6.notice')),
                    'Not verified: nothing on a device; not built.']))
    return board('A draft of one kind, and the button of another', SUB('What happens to a kept batch when Next version is pressed, and the other pairs. This is decide-kept-draft-other-button; the first section draws the recommendation.'), a, alt, words)

TITLES = {'OD_Draft': "v2.1 · One draft · 1 of 2 · Kept words, and a pen open in another tab · 1366 and 393 (for Mark's look)",
          'OD_Other': "v2.1 · One draft · 2 of 2 · A kept batch, and Next version pressed · 1366 (for Mark's pick)"}
BUILD = (('OD_Draft', build_draft), ('OD_Other', build_other))
assert all(len(t) < 120 for t in TITLES.values()), [len(t) for t in TITLES.values()]
TITLE_NOTE = ("One draft for each version, in one window (Phase 17; decide-draft-in-two-windows, drawn 2026-12-23, for Mark's look): kept words come back on the press, a pen open in another tab is said in words (OD_Draft), "
              "and a kept draft of one kind when the button of another is pressed (OD_Other, for his pick).")

def build_boards(out, plain=False):
    sizes = {}; c = css() + NOTE_CSS
    if plain: c = c.replace(p15.CAVEAT_BLOB, p15.CAVEAT_LOCAL)
    for key, fn in BUILD:
        b = fn(); h = max(int(PM.get(e, {}).get('heights', {}).get(key, 3000)) for e in ('webkit', 'chromium'))
        if plain: open(f'{out}/measure-{key}.html', 'w').write(f'<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0}}{c}</style></head><body>{b}</body></html>')
        else:
            assert h <= CAP_H, (key, h); open(f'{out}/project/{key}.dc.html', 'w').write(printstart.board(TITLES[key], b, 1366, h, c))
        sizes[key] = (1366, h)
    return sizes

if __name__ == '__main__':
    out = sys.argv[2]; os.makedirs(out + '/project', exist_ok=True)
    if sys.argv[1] == 'measure': print(build_boards(out, plain=True))
    else:
        raw = open(sys.argv[1]).read(); cv = json.loads(raw); sizes = build_boards(out); B = cv['boards']; N = cv['notes']
        page = next((p['id'] for p in cv['pages'] if p['name'] == PAGE_NAME), None)
        if page is None:
            page = 'page-%d' % (max(int(p['id'].split('-')[1]) for p in cv['pages'] if re.fullmatch(r'page-\d+', p['id'])) + 1)
            cv['pages'].insert(1 if cv['pages'] and cv['pages'][0]['id'] == 'page-home' else 0, {'id': page, 'name': PAGE_NAME})      # pages newest first, after Home
        x = 0
        for key, _ in BUILD:      # a board already placed keeps its place (Mark may have moved it)
            fn = key + '.dc.html'; w, h = sizes[key]; B[fn] = {**dict(page=page, x=x, y=0), **B.get(fn, {}), 'w': w, 'h': h, 'title': TITLES[key]}
            if fn not in cv['order']: cv['order'].append(fn)
            x += w + 240
        N['od-title'] = {**dict(x=0, y=-300, kind='title1', page=page), **N.get('od-title', {}), 'maxW': 2972, 'text': TITLE_NOTE}
        if 'od-title' not in cv.setdefault('noteOrder', []): cv['noteOrder'].append('od-title')
        json.dump(cv, open(out + '/project/canvas.json', 'w'), indent=1 if raw.startswith('{\n "') else None, ensure_ascii=False); print(page, {k: B[k + '.dc.html'] for k, _ in BUILD})
