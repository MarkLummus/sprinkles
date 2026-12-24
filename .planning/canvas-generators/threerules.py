# Sid, 2026-12-24 (Phase 17). Five boards on a canvas page of their own, "v2.1: three rules for windows, Import and drafts", for the rules Mark decided that day
# (.planning/architecture-reviews/2026-12-24/PLAN.md, step 2). Redrawn the same day for Mark's answers: "being used" in place of "being edited" (look-one-editing-window), a press just works when the other window has no form open
# (decide-window-press-nothing-open), TR_Draft approved with discard first (look-kept-draft-no-longer-fits, decide-new-form-beside-old-draft), a refused Import goes to This device (his comment on TR_Import), and TR_Words added
# (decide-words-change-shows-once-you-save). Settled that evening to his comments on TR_Import: the list, This device as the one way and "File imported" are approved, and so are TR_Words' lines (look-three-rules-redrawn).
# The To look at line stays as built (KEPT_LAST): Mark dropped the one that says whose change was kept (look-whose-change-was-kept) for names in Phase 18. NOT APPROVED: TR_Drafts, at the end of this file, and what it changes on TR_Import (look-drafts-on-this-device).
#   TR_Window    One editing window for each browser: at rest, the press, the swap in both windows, the phone's Record tasting (todo-one-editing-window).
#   TR_Controls  Every control that changes something, held or allowed; the ones off the recipe page; words that have no draft (Rename, New recipe); the notice with buttons.
#   TR_Import    Import adds what is missing: what is in the way, listed on This device, and the result (todo-import-never-replaces).
#   TR_Words     Three built lines that are not true after every way a form can end, reworded.
#   TR_Draft     (TR_Drafts, the sixth, at the end: the drafts always listed on This device.) A kept draft that no longer fits: where it is met, how its words read, Discard, each kind (bug-kept-draft-deleted-when-it-no-longer-fits).
# One new piece: the page notice with buttons (the built card, the library's own Button and Word in it). The result of an Import is the built Import panel; the kept words stand in the
# library's State block. OD_Draft's refusal ("This version is open in another tab. ...") is replaced; everything else on OD_Draft and OD_Other stands.
# As built: threerules-capture.mjs (WebKit, 1366 and 393, coarse, Phase 17's dev entry over a scratch build).
#   node threerules-capture.mjs <commit> ; python3 threerules.py measure <out> ; node threerules-measure.mjs <out> [shots] ; python3 threerules.py <canvas.json read from the artifact root> <out>
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import p15, p16, p16e, printstart
from cssscope import TOK, resolve_media, scope_css
CAP = json.load(open(HERE + '/threerules-capture.json')); p16e.CAP = CAP
PM = json.load(open(HERE + '/threerules-measure.json')) if os.path.exists(HERE + '/threerules-measure.json') else {}
CAP_H = 8000; COMMIT = CAP['commit']; PAGE_NAME = 'v2.1: three rules for windows, Import and drafts'
sec, box, cell, row, board = p15.sec, p15.box, p15.cell, p15.row, p15.board
cap, tbox, tbl, bleed, btn, state_block = p16.cap, p16.tbox, p16.tbl, p16.bleed, p16.btn, p16.state_block

# ---- proposed rules. Every value reads an existing token; no new token. ------------------------------------------------------------------------------------------------------------------
ASK_CSS = '''
.page-status--asks{display:flex;flex-wrap:wrap;align-items:center;gap:var(--gap-s) var(--gap-m);max-width:calc(100vw - 2 * var(--gap-page))}
.page-status__words{margin:0;max-width:var(--measure-prose)}
.page-status__acts{display:flex;align-items:center;gap:var(--gap-m);margin-inline-start:auto}
.page-status--asks .sc-ring:focus-visible,.page-status--asks .sc-ring[data-state="focus"]{outline-color:var(--app-background)}
.page-status--asks .sc-link{color:var(--app-background)}
'''
KEPT_CSS = '''
.kept-draft{padding:0 0 var(--gap-l)}
.kept-draft .sc-state{align-items:flex-start}
.kept-draft__words{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:var(--gap-xs) var(--gap-m);margin:var(--gap-s) 0 0;font-family:var(--face-grotesk);font-size:var(--app-notebook-size-body);line-height:var(--app-notebook-desc-leading)}
.kept-draft__words dt{color:var(--app-text-secondary)}
.kept-draft__words dd{margin:0;color:var(--app-text);overflow-wrap:anywhere;white-space:pre-line}
'''
KEPT_NARROW = '.kept-draft{padding-inline:var(--gap-page)} .kept-draft__words{grid-template-columns:minmax(0,1fr);gap:0} .kept-draft__words dd{margin-bottom:var(--gap-xs)}'
NOTE10 = '''
.asw1366 .shell,.as393 .shell{min-height:0}
.asw1366 .shell__head{position:static}
.as393 .page-status{max-width:calc(393px - 2 * var(--gap-page))}
.asw1366 .page-status--asks{max-width:calc(1366px - 2 * var(--gap-page))}
.lb-win--n{border:1px solid #d6dad7}
.lb-words{font:600 14px/20px var(--face-grotesk);color:#141414}
'''
def css():
    fonts = ''.join(re.findall(r'@font-face\{[^}]*\}', CAP['css']['text'].replace('url(/fonts/caveat-regular.woff2)', 'url(%s)' % p15.CAVEAT_BLOB)))
    own = scope_css(ASK_CSS + KEPT_CSS, '.asw1366') + scope_css(ASK_CSS + KEPT_CSS + KEPT_NARROW, '.as393')
    return resolve_media(TOK, 1366, True) + fonts + p16e.app_css_at(1366, '.asw1366') + p16e.app_css_at(393, '.as393') + own + p15.NOTE + p16.NOTE4 + NOTE10 + '[hidden]{display:none !important}'
def pm(path, eng='webkit'):
    v = PM.get(eng, {})
    for k in path.split('.'): v = v.get(k, {}) if isinstance(v, dict) else {}
    return 'not yet measured' if v in ({}, None) else str(v)
def both(path):
    w, c = pm(path), pm(path, 'chromium'); return w if w == c or c == 'not yet measured' else f'{w} ({c} in Chrome)'

# ---- the words. Proposals until Mark's look, but for the ones marked built. -------------------------------------------------------------------------------------------------------------
EDITED = 'Sprinkles is being used in another window. What is typed there is kept.'
LOST_DRAFT = 'Sprinkles is now being used in another window. Your draft is kept.'
LOST_EMPTY = 'Sprinkles is now being used in another window.'
LOST_WORDS = 'Sprinkles is now being used in another window. What you typed is still here.'
NOT_KEPT = 'The other window couldn’t keep its draft. Save or cancel it there.'
KEPT, OTHERKIND = 'Draft kept. Cancel discards it.', 'Batch draft kept. Save or cancel it before opening Next version.'                       # built
IMP_FORM = 'Save or cancel your changes before importing.'                                                                                    # built (Shell.jsx)
IMP_TITLE, IMP_CLEAR = 'Before importing', 'Nothing is in the way now.'
# To look at, a clash: the built line (syncState.js). The three lines drawn on 2026-12-24 that said whose change was kept were dropped by Mark the same day.
# In Phase 18 the line names the browser and the kind of device (todo-name-browser-and-device).
KEPT_LAST = 'Changed on two devices. The last change was kept; the other is saved as a copy.'                                                 # built
HELD_BACK, HELD_BACKS = 'A change from another device waits for it.', '2 changes from other devices wait for it.'                             # TR_Drafts, part 3
PEN_SAID = 'Changed on another device. What you typed is kept, and so is the change.'
HELD_ONE, HELD_MANY = 'Nothing is lost. It waits until you save or cancel your draft.', 'Nothing is lost. Each waits until you save or cancel its draft.'
OVER_CHILD, OVER_CHANGED = 'This version has a later version now. Save as new version instead.', 'This version has changed. Save as new version instead.'
OVER_BATCH = 'This version has a batch now. Save as new version instead.'                                                                     # built (useVersionPen.js)
def FIRST(kind, act): return f'{kind} draft kept. Discard it before {act}.'
DISCARDED = 'Draft discarded.'                                                                                                                # built (NotebookPlace.jsx)
def LEAD(kind): return f'{kind} draft no longer fits'
def DETAIL(what='version'): return f'It can’t be opened on this {what} any more. Your words stay here until you discard them.'
assert CAP['plan']['notice'] == KEPT and CAP['record']['notice'] == KEPT and CAP['n393back']['notice'] == KEPT

# ---- the pages as captured ---------------------------------------------------------------------------------------------------------------------------------------------------------------
P = re.compile(r'<p class="page-status" role="status" aria-live="polite">[^<]*</p>')
def said(words): return f'<p class="page-status" role="status" aria-live="polite">{words}</p>'
def wordlink(words, href): return f'<a data-look="app" class="sc-ring sc-link" tabindex="0" href="{href}">{words}</a>'
def asks(words, *acts):
    assert not ('cancel' in words.lower() and any('Cancel' in a for a in acts)), words      # Mark, 2026-12-24: "cancel" of a draft and a Cancel button that only puts the notice away get conflated
    return f'<div class="page-status page-status--asks" role="group" aria-label="{words}"><p class="page-status__words" tabindex="-1">{words}</p><div class="page-status__acts">{"".join(acts)}</div></div>'
USE, CANCEL, CLOSE = btn('Use it here'), btn('Cancel', 'word'), btn('Close', 'word')
def press(): return asks(EDITED, CANCEL, USE)
def lost(words): return asks(words, CLOSE, USE)
def main(src, note, edit=None):
    m = CAP[src]['main']['html']; assert len(P.findall(m)) == 1, src
    m = P.sub(lambda _: note, m).replace(' data-discover="true"', '')
    return edit(m) if edit else m
def win(src, note, h, key, edit=None, over='', head=None): return f'<div class="lb-win" style="height:{h}px" data-measure="{key}" data-w="1366"><div class="asw1366"><div class="shell">{head or CAP[src]["head"]["html"]}{over}<div class="shell__body">{main(src, note, edit)}</div></div></div></div>'
def phone(src, note, key, scroll=0, h=852, edit=None): return (f'<div class="lb-win lb-win--n" style="width:393px;height:{h}px" data-measure="{key}" data-w="393"><div class="as393"><div class="shell" style="margin-top:-{scroll}px">{CAP[src]["head"]["html"]}<div class="shell__body">{main(src, note, edit)}</div>{CAP[src]["tabs"]["html"]}</div></div></div>')
def strip(note, key, h=104): return f'<div class="lb-win" style="width:1000px;height:{h}px" data-measure="{key}" data-w="1000"><div class="asw1366"><div class="page-status-anchor">{note}</div></div></div>'
def ncell(tag, note, key, say=None, h=104): return row(cell(tag, strip(note, key, h), say, 'lb-stage', 'padding:0'))
BUILT_BY = ('The pages are the build\'s own markup and CSS (a scratch build at %s, the code that is live; Playwright WebKit, coarse pointer, the seed\'s Coconut, version 2; the typed words are made up). Purple words and frames are notes and are not in the app.' % COMMIT)
def SUB(what, state): return f'Drawn 2026-12-24 (Phase 17). {state} {what} {BUILT_BY}'

# ---- 1. one editing window ---------------------------------------------------------------------------------------------------------------------------------------------------------------
def build_window():
    a = sec('1 · At rest', 'A window that only reads looks as it does today, and says nothing. Nothing on it is grey or missing. It opens, reads, searches, exports and prints as normal.',
            bleed(win('cocoRest', said(''), 470, 'wa1')), cap('Window 2, at rest, while window 1 has a form open · as built'))
    b = sec('2 · A press on a control that would change something',
            'Nothing opens. The page\'s own notice says why and offers the way past it. It stands until it is answered, since it holds buttons: Cancel or Escape puts it away and focus goes back to the button that was pressed. '
            'The same notice answers every such control, wherever it stands (TR_Controls).',
            bleed(win('cocoRest', press(), 760, 'wb1')), cap('Window 2 · Next version pressed while window 1 has a form open'))
    c = sec('3 · Use it here: the window that takes over',
            'The other window writes its draft and lets go, and then the button that was pressed does what it does today. So what opens follows the approved boards, with their words.',
            bleed(win('plan', said(KEPT), 760, 'wc1')), cap(f'Window 2 after Use it here · the other window had Next version open on this version · its words come back here · "{KEPT}", as built'),
            tbox('What opens in window 2', tbl(['The other window had open', 'Window 2 shows after Use it here'], [
                ['The same form on this version, with words', f'The form with the words in it. "{KEPT}" (OD_Draft, part 1)'],
                ['Another form on this version, with words', f'That form, with the words in it. "{OTHERKIND}" (OD_Other)'],
                ['A form on another version or recipe', 'The form that was pressed, empty. The other draft stays kept on its own version: Home says "Draft open on this version · Go to draft", as built.'],
                ['A form with nothing typed', 'The form that was pressed, empty.'],
                ['Rename, or the name of a new recipe', 'The form that was pressed. The typed name stays in the other window (TR_Controls, part 3).']])),
            ncell('The other window could not write its draft · nothing is swapped', said(NOT_KEPT), 'wc2', 'A plain notice, gone after five seconds as built. Its form stays open there and nothing is lost.'))
    d = sec('4 · The window that lost it',
            'Its form closes, because the draft is now open in the other window and two copies would drift apart. The page goes back to reading and the notice says what happened. It stands until Close, or until it is no longer true: the other window saved, cancelled or closed. '
            'Use it here swaps back and brings the draft with it.',
            bleed(win('cocoRest', lost(LOST_DRAFT), 760, 'wd1')), cap('Window 1 · Next version was open with words in it'),
            ncell('The form was open with nothing typed', lost(LOST_EMPTY), 'wd2'),
            box('What it does not say', ['A window with no form open is told nothing when another one starts to edit. It has lost nothing.',
                                         'An editor page (New recipe, Edit) closes to where its Cancel leads today, the Notebook or the recipe page, with the same notice. The Notebook\'s Resume row and Resume editing are as built.']))
    e = sec('5 · On the phone: Record tasting', 'The one job the phone has. The same words; the buttons go under them.',
            row(cell('Record tasting pressed · another tab has a form open', phone('n393rest', press(), 'wn1'), None, 'lb-stage', 'padding:0'),
                cell('After Use it here · the tasting typed in the other tab', phone('n393back', said(KEPT), 'wn2', CAP['n393back']['scrollY']), 'As built.', 'lb-stage', 'padding:0'),
                cell('The tab that lost it', phone('n393rest', lost(LOST_DRAFT), 'wn3'), None, 'lb-stage', 'padding:0')))
    q = sec('6 · The other window is open, with no form open in it',
            'A press just works. The place passes to the window you press in, and nothing is said there or here. So the notice shows only while the other window has a form open. (Mark, 2026-12-24, decide-window-press-nothing-open.)')
    s = CAP['swap']
    notes = sec('Notes', 'What the build must hold to, and what was measured.',
                box('Approved words these replace', [
                    '"This version is open in another tab. Save or cancel it there before opening Next version.", and the same with recording a batch, correcting a batch, recording a tasting, opening the draft here and opening Edit (OD_Draft, parts 2 and 4; decide-words-edit-open-in-another-tab): all six are gone, for the one notice of part 2.',
                    'OD_Draft, part 3: "The next press here" while the other tab still has the form is now the notice of part 2. The rest of the table stands.',
                    'They stand: OD_Draft part 1, and every sentence of OD_Other.',
                    '"Window" takes the place of "tab" in these words: it is your word in the rule, and a tab is a window of its own here.']),
                box('Rules', [
                    '<b>"Being used" means a form is open</b>: Next version, Edit, New recipe, Record batch, Correct, Record tasting or Rename, with or without words in it. A kept draft with no form open does not count: the press opens it, as built.',
                    '<b>The draft first, then the swap.</b> The other window writes what is typed and says so, and only then does this one open anything. A Save under way there ends first. While that lasts Use it here holds its pressed look.',
                    '<b>A window that does not answer</b> (a tab the iPad has put to sleep) wrote its words when it was hidden, as built, so the place is taken without it. When it wakes it shows part 4.',
                    '<b>Arriving on a version whose draft would open by itself</b> (Go to draft, a link, a reload) while another window has a form open: the page opens for reading, with the notice of part 2.',
                    '<b>Read aloud and by keyboard:</b> after a press the notice\'s words take focus, then Tab reaches the two buttons, Escape is Cancel (the library\'s In-place choice does the same). In the window that lost it nothing takes focus: the words are said once, politely.',
                    'Two browsers do not see each other. Safari and Chrome each have their own editing window.',
                    'On the LAN preview the browser gives no locks, so no notice shows and two forms are possible, as today.']),
                box('Measured (the board as a plain page, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'The notice after a press: %s, words on %s lines, %s above the foot; Cancel %s, Use it here %s. In the window that lost it: %s.' % (both('wb1.notice'), both('wb1.lines'), both('wb1.foot'), both('wb1.b0'), both('wb1.b1'), both('wd1.notice')),
                    'At 393: %s, words on %s lines, %s above the tab row; past the window: %s.' % (both('wn1.notice'), both('wn1.lines'), both('wn1.footTabs'), both('wn1.past')),
                    'On the notice\'s ink: the words %s to 1, the Filled button\'s blue %s to 1, its label on the blue %s to 1.' % (both('contrast.words'), both('contrast.fill'), both('contrast.label')),
                    'In WebKit, two windows of one browser: seeing that the other holds the place took %s ms, taking it over %s ms, a word there and back %s ms, and the window that lost it knew within %s ms.' % (s['queryMs'], s['stealMs'], s['askMs'], s['lostAfterMs']),
                    'Not verified: nothing on the iPad, the iPhone or real Safari; a tab the iPad has put to sleep was not tried; no screen reader run; none of this is built.']))
    return board('One editing window for each browser', SUB('Your rule: one window can change things, the others read. This board is the press, the swap and what each window shows.', 'Redrawn the same day for your note on look-one-editing-window: "being used", to match Use it here. Nothing else changed.'), a, b, c, d, e, q, notes)

# ---- 2. the controls ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
def with_entry(m):
    """This device with one thing to look at, in the markup the built page writes (p16's library pieces; the words are entryWords' and pageBlock's)."""
    i = m.index('<section class="sc-state">'); j = m.index('</section>', i) + 10; m = m[:i] + state_block('attention', '1 thing to look at', 'Nothing is lost. Each is listed below.', None, btn('Send now', 'outline')) + m[j:]
    sect = p16.section('To look at', p16.entries(p16.entry('Coconut, version 2', KEPT_LAST, wordlink('Open version', '#') + btn('Clear', 'word'))))
    i = m.rindex('<p class="sc-body"><a data-look="app"'); return m[:i] + sect + m[i:]
def device_head():
    h = CAP['device']['head']['html']; m = re.search(r'<a (?:aria-current="page" )?data-status="up-to-date".*?</a>|<a [^>]*data-status="up-to-date".*?</a>', h).group(0); return h.replace(m, p16.status('1 thing to look at', 'attention', current=True))
def build_controls():
    held = sec('1 · Held or allowed, in a window that reads',
               'The rule settles all of these. "Held" means the notice of TR_Window, part 2, and only while another window has a form open. "Allowed" means it works as today.',
               tbox('Held: it would change something', tbl(['Where', 'Control', 'After Use it here'], [
                   ['Recipe page', 'Next version, Edit, Resume editing, Record batch, Record another, Record tasting, Correct, Rename', 'The form opens'],
                   ['Recipe page', 'Save in a Rename left open (part 3); Discard on a kept draft (TR_Draft)', 'It saves; it discards'],
                   ['Notebook', 'New recipe, Resume, Resume editing; Start in a name form left open (part 3)', 'The form or the editor opens'],
                   ['The bar', 'Import', 'Import\'s own checks run: the file picker opens, or This device lists what is in the way (TR_Import)'],
                   ['This device', 'Clear: it changes the list on every device', 'The row goes'],
                   ['The address of an editor, opened directly', 'New recipe, Edit', 'The Notebook or the recipe page shows with the notice; Use it here opens the editor']])),
               tbox('Allowed: it changes nothing you made', tbl(['Where', 'Control', 'Why'], [
                   ['The bar', 'Places, Sprinkles, the sync state, Search, Export', 'Reading'],
                   ['The bar', 'Update', 'It reloads this window only, and nothing is typed here'],
                   ['This device', 'Send now, Check now, Sign in again', 'It sends what is already saved, as every window does by itself when it opens'],
                   ['Recipe page', 'Print sheet, Show changes, History, the folds, every link', 'Reading'],
                   ['Home', 'Record batch, Record tasting, Next version, Keep developing, Adapt, Go to draft', 'They are links: the page opens, and when it would open a form it shows the notice'],
                   ['Getting your copy', 'Start, Try again', 'There is nothing to edit yet']])))
    where = sec('2 · Off the recipe page', 'The same notice, in the same place.',
                bleed(win('notebook', press(), 520, 'ka1')), cap('Notebook · New recipe pressed'),
                bleed(win('device', press(), 560, 'ka2', with_entry, head=device_head()), 28), cap('This device · Clear pressed on a row under To look at · the row stays until Use it here'),
                bleed(win('home', press(), 420, 'ka3'), 28), cap('Home · Import pressed · no file picker opens'))
    words = sec('3 · Words that have no draft: Rename, and the name of a new recipe',
                'These two forms keep no draft today, so closing them would lose the words. They stay open in the window that lost the place, with the words in them. Only Save, or Start, is held.',
                bleed(win('rename', lost(LOST_WORDS), 640, 'kb1')), cap('The window that lost it · Rename was open with a new name typed'),
                bleed(win('newRecipe', lost(LOST_WORDS), 560, 'kb2'), 28), cap('The same on the Notebook · the name of a new recipe'),
                box('Then', [f'Save or Start pressed here while the other window still has a form open: the notice of TR_Window, part 2. Use it here swaps, and the Save goes through.',
                             'If the other window has finished, Save just works.', 'Cancel in these forms always works: it changes nothing.',
                             'A form with nothing changed in it closes, with "%s"' % LOST_EMPTY,
                             'If this tab is closed, or the iPad drops it, the words go, as today.']))
    piece = sec('4 · The notice with buttons · proposed for the control library',
                'The built page notice says one line and goes after five seconds. A notice that asks needs buttons and has to wait. This is the built card with the library\'s own Button and Word in it; the one change is that the Word and the focus ring turn white on the ink.',
                ncell('Rest', press(), 'kc1'),
                ncell('Focus on Use it here', asks(EDITED, CANCEL, btn('Use it here', st='focus')), 'kc2'),
                ncell('Use it here pressed, and held while the other window writes its draft', asks(EDITED, CANCEL, btn('Use it here', busy=True)), 'kc3'),
                box('Rules', ['It stands until it is answered, the page is left, or what it says is no longer true. No timer.',
                              'One notice at a time. While one with buttons stands, a plain one ("Updated from another device.") is said aloud and not drawn.',
                              'Cancel first. After a press the way out reads Cancel; where nothing was pressed it reads Close, the Import panel\'s word.',
                              'No notice says "cancel" of the draft beside a Cancel button: the word throws the draft away, the button only puts the notice away. (Mark, 2026-12-24.)',
                              'It never prints, as built.',
                              'Under 724 the buttons stand under the words, and the card stands above the tab row, as built.']))
    notes = sec('Notes', '',
                box('Measured (WebKit, Chrome in brackets where it differs)', [
                    'Buttons: Cancel %s, its tap area 44 tall by the library\'s rule; Use it here %s.' % (both('kc1.b0'), both('kc1.b1')),
                    'The notice does not cover the Rename form\'s buttons at 1366 by 1024: they end %s down the window.' % both('kb1.formEnd'),
                    'Not verified: nothing on a device; that the file picker opens on the iPad after Use it here (a browser may refuse one that does not follow a tap at once); not built.']))
    return board('Which controls are held, and words with no draft', SUB('Every control in the app that changes something, and what a window that reads does with it.', 'Redrawn the same day with "being used". Nothing is held or allowed that was not before. The line under To look at in part 2 is the built one.'), held, where, words, piece, notes)

# ---- 3. Import -------------------------------------------------------------------------------------------------------------------------------------------------------------------------
def panel(title, *lines):
    h = CAP['importErrors']['html']; i = h.index('<div><p class="shell__import-errors-title">'); j = h.index('</div>', i) + 6; k = h.index('<ul')
    ls = ''.join(f'<p class="shell__import-errors-count">{x}</p>' for x in lines)
    return h[:i].replace('role="alert"', 'role="status"') + f'<div><p class="shell__import-errors-title">{title}</p>{ls}</div>' + h[j:k] + '</div>'
GO = lambda: wordlink('Go to draft', '#')
ROWS = {'plan': ('Coconut, version 2', 'Next version draft kept. Last typed 14:05. Save or cancel it.', GO()), 'create': ('Brown butter', 'New recipe draft kept. Last typed 22 Dec. Save or cancel it.', GO()),
        'misfit': ('Pineapple, version 1', 'Batch draft no longer fits. Last typed 20 Dec. Discard it.', GO()), 'held': ('Coconut, version 2', 'Next version draft kept. Last typed 14:05. Save or cancel it. ' + HELD_BACK, GO()), 'unsent': ('3 changes', 'Not sent yet. Send them.', btn('Send now', 'word'))}
def before(*keys): return p16.section(IMP_TITLE, p16.entries(*[p16.entry(*ROWS[k]) for k in keys]))
CLEAR = p16.section(IMP_TITLE, p16.body(IMP_CLEAR), f'<div class="sc-acts">{btn("Import")}</div>')
WAITING = state_block('waiting', '3 changes waiting', 'Saved on this device, not yet sent.', None, btn('Send now'))
def LOOK(n=1): return state_block('attention', '1 thing to look at', 'Nothing is lost. Each is listed below.', None, btn('Send now', 'outline'))
def look_at(words): return p16.section('To look at', p16.entries(p16.entry('Olive Oil Ice Cream, version 1', words, wordlink('Open version', '#') + btn('Clear', 'word'))))
def reader(html, key): return f'<div class="asw1366" style="width:720px" data-measure="{key}" data-w="720">{html}</div>'
def NOT_SHOWN(*rows): return p16.section('Not shown yet', p16.entries(*[p16.entry(w, 'Changed on another device.', GO()) for w in rows]))
def device(block, *parts):
    """This device as built, with its State block (None: as captured) and the sections given, in the markup the built page writes."""
    def go(m):
        i = m.index('<section class="sc-state">'); j = m.index('</section>', i) + 10; k = m.rindex('<p class="sc-body"><a data-look="app"')
        return m[:i] + (block or m[i:j]) + m[j:k] + ''.join(parts) + m[k:]
    return go
def bar(words=None, state=None):
    h = CAP['device']['head']['html']; m = re.search(r'<a [^>]*data-status="up-to-date".*?</a>', h).group(0); return h if words is None else h.replace(m, p16.status(words, state, current=True))
def build_import():
    a = sec('1 · A refused Import goes to This device', 'No file picker opens. This device opens at a section of its own, "Before importing", with everything in the way at once and the way to each. The heading takes focus and is what you land on. '
            'It is the section that always lists this browser\'s drafts (TR_Drafts), in its own place under the State block: a refused Import changes its heading, says in each row what to do, and adds the changes not sent.',
            bleed(win('device', said(''), 800, 'ia1', device(WAITING, before('plan', 'create', 'misfit', 'unsent')), head=bar('3 changes waiting', 'waiting'))), cap('Import pressed · two drafts kept, one draft that no longer fits, three changes not sent'),
            bleed(win('device', said(''), 560, 'iq1', device(None, before('plan'))), 28), cap('One draft kept, nothing else in the way · the same path (Mark, 2026-12-24)'),
            tbox('The rows', tbl(['In the way', 'First line', 'Second line', 'What it offers'], [
                ['A kept draft', 'Its recipe and version, or its batch ("Batch 12 Nov, Pineapple"), named as in Not shown yet', '"Next version draft kept. Last typed 14:05. Save or cancel it." Also Edit, Batch, Tasting', 'Go to draft'],
                ['A new recipe draft', 'The name typed for it', '"New recipe draft kept. Last typed 22 Dec. Save or cancel it."', 'Go to draft'],
                ['A draft that no longer fits (TR_Draft)', 'The same as a kept draft', '"Batch draft no longer fits. Last typed 20 Dec. Discard it."', 'Go to draft'],
                ['Changes not sent', '"3 changes" or "1 change"', '"Not sent yet. Send them." or "Not sent yet. Send it."', 'Send now, the State block\'s own press'],
                ['The same, with no connection', 'The same', '"Not sent yet. They send when the connection returns."', 'Nothing'],
                ['The same, signed out', 'The same', '"Not sent yet. They send once you sign in."', 'Sign in again, as the State block'],
                ['The same, when an update is needed', 'The same', '"Not sent yet. They send after you update."', 'Nothing: Update is in the bar and the State block']])),
            box('Order', ['Drafts, newest first; then drafts that no longer fit; then changes not sent.']))
    b = sec('2 · Nothing in the way any more', 'A row leaves when its draft is saved, cancelled or discarded, or when the changes have gone. When the last one leaves, the section says so and has Import in it.',
            bleed(win('device', said(''), 560, 'ib1', device(None, CLEAR))), cap('The last row has gone · Import here opens the file picker'),
            box('Getting back to Import', ['After Go to draft and a Save, press Import in the bar from where you are. If nothing else is in the way the file picker opens; if something is, you are back at the list, one row shorter.',
                                           'The browser\'s Back from the draft returns to the list as well, read again.',
                                           'Leaving the page ends it: the next time the section is as on TR_Drafts. Nothing is remembered.']))
    m = sec('3 · Beside To look at', 'To look at never holds an Import. A draft stands in one place: when it also holds back a change from another device, its own row says so (TR_Drafts, part 3).',
            bleed(win('device', said(''), 800, 'im1', device(LOOK(), before('held'), look_at(KEPT_LAST)), head=bar('1 thing to look at', 'attention'))), cap('One draft in the way, and the same draft holding back a change from another device'),
            box('To look at', ['Its line stays as built. The three lines drawn here that said whose change was kept are gone: in Phase 18 it names the browser and the kind of device (Mark, 2026-12-24).']))
            # (lines kept so that the line numbers cited for TR_Draft and TR_Words stand)
            # (lines kept so that the line numbers cited for TR_Draft and TR_Words stand)
            # (lines kept so that the line numbers cited for TR_Draft and TR_Words stand)
    c = sec('4 · What the import did', 'Today a good import says nothing. The built Import panel, the one that says a file can\'t be imported, now says what came of it. It stays until Close, Escape or a page change, as built.',
            bleed(win('home', said(''), 400, 'ic1', over=panel('File imported', 'Added: 1 recipe, 2 versions, 3 batches', 'Already here, not changed: 7 recipes, 13 versions, 9 batches'))), cap('Something was added'),
            bleed(win('home', said(''), 400, 'ic2', over=panel('Nothing to add', 'Everything in this file is already here.')), 28), cap('Nothing was missing'),
            box('Rules', ['"Already here, not changed" also covers what the file has in another state: the file\'s copy is left out, whichever is newer. The panel does not say that they differ.',
                          'A kind with a count of zero is left out. Ingredients, scales, problems, styles and machines from the file are counted the same way ("4 ingredients").',
                          'With everything new, the second line is left out.',
                          'The rejected file and its list of problems are as built: "This file can’t be imported".']))
    notes = sec('Notes', '',
                box('Rules', ['In a window that only reads, the notice of TR_Window comes first. After Use it here, Import does what this board says.',
                              'A form open in this window with words in it is a kept draft: its words are written, as when you leave a page today, and it is listed with Go to draft.',
                              f'Rename, or the name of a new recipe, with words typed has no draft, and leaving would lose them. There Import stays on the page and says today\'s line: "{IMP_FORM}"',
                              'A form with nothing typed is not in the way: Import no longer changes the version it stands on.',
                              'Everything is asked again once the file is chosen. If something came in the way meanwhile, nothing is imported and the list opens.',
                              'With no connection and nothing waiting, Import works, and what it adds waits to be sent like any change.',
                              'Read aloud: the heading on arrival. "Nothing is in the way now." once, politely, when it comes. If the row that had focus leaves, focus goes to the heading.']),
                box('Built words these replace', ['"Cancel the new recipe draft before importing." and "Save or cancel your changes to Coconut before importing." go: the list says both.',
                                                  'The line under To look at is not one of them: it stays as built.']),
                box('Measured (WebKit, Chrome in brackets where it differs)', [
                    'The list with four rows: %s, its heading %s down the window and its last row ending at %s, all in view at 1366 by 1024. With one row: %s.' % (both('ia1.sect'), both('ia1.sectY'), both('ia1.sectEnd'), both('iq1.sect')),
                    'With To look at under it, the page\'s last section ends %s down the window.' % both('im1.lastEnd'),
                    'The longest row, a draft that also holds back a change, takes %s lines.' % both('im1.entryLines'),
                    'The Import button in the section: %s.' % both('ib1.sectBtn'),
                    'The panel: %s with something added, %s with nothing, %s under the bar\'s foot, its right edge %s from the window\'s.' % (both('ic1.panel'), both('ic2.panel'), both('ic1.panelTop'), both('ic1.panelRight')),
                    'Not verified: nothing on a device; no import was run with these rules; not built.  Import stays off the phone, as built.']))
    return board('Import adds what is missing', SUB('Your rule: Import never replaces anything that exists, and refuses while a draft is kept or changes are unsent.', 'Approved by Mark 2026-12-24 (look-three-rules-redrawn, and his comments here): a refused Import always goes to This device, and part 4. For his look, with TR_Drafts: each draft\'s row says when it was last typed, and part 3.'), a, b, m, c, notes)

# ---- 4. a kept draft that no longer fits --------------------------------------------------------------------------------------------------------------------------------------------------
W = CAP['words']
PLAN_WORDS = [('Version name', W['name']), ('Why', W['why']), ('Sucrose', '30 g'), ('Dextrose', '88 g')]
BATCH_WORDS = [('Churned', '21 Dec 2026'), ('Duration', '32 min'), ('At the machine', W['machine'])]
TASTE_WORDS = [('Tasted', '22 Dec 2026'), ('How did it turn out?', W['taste'])]
def kept(kind, words, what='version'):
    dl = '<dl class="kept-draft__words">' + ''.join(f'<dt>{k}</dt><dd>{v}</dd>' for k, v in words) + '</dl>'
    s = state_block('attention', LEAD(kind), DETAIL(what), None, btn('Discard', 'outline')).replace('</div><button', dl + '</div><button'); assert dl in s
    return f'<div class="kept-draft">{s}</div>'
def under_band(block):
    def go(m):
        assert m.count('<div class="notebook-body">') == 1; return m.replace('<div class="notebook-body">', block + '<div class="notebook-body">')
    return go
def build_draft():
    a = sec('1 · Where you meet it', 'On the page of the version it was typed on, under the recipe\'s head and above the Sheet, whenever that page is opened. The page is otherwise as today, and nothing opens by itself. Home still says "Draft open on this version · Go to draft", which leads here.',
            bleed(win('cocoRest', said(''), 900, 'da1', under_band(kept('Next version', PLAN_WORDS)))), cap('Coconut, version 2 · a Next version was kept, and the version has since lost an ingredient'),
            box('How the words read', ['Under the names their form gives them, in the form\'s order. Only what you typed or changed, nothing you left as it was.',
                                       'As plain text you can select and copy, in the App\'s own face. The hand is for words that are saved.',
                                       'Every word in full: no fold and no "more".']))
    b = sec('2 · Discard', f'One press, as Cancel on a form is today. The block goes, the notice says "{DISCARDED}", as built on the Notebook, and focus goes to the version\'s heading. Nothing but this press removes the words.',
            bleed(win('cocoRest', said(DISCARDED), 470, 'db1')), cap('After Discard'))
    c = sec('3 · Another form on that version: discard first', 'One draft for each version stands (Mark, 2026-12-24, decide-new-form-beside-old-draft). While the block is there, the buttons that open a form on that version open nothing and say why. Focus stays on the button. Other versions, Rename and every link are free.',
            bleed(win('cocoRest', said(FIRST('Next version', 'opening Next version')), 940, 'dc1', under_band(kept('Next version', PLAN_WORDS)))), cap('Next version pressed · nothing opens · the built notice, gone after five seconds'),
            box('The words', ['It begins with what is kept: "Next version draft kept.", "Edit draft kept.", "Batch draft kept." (Correct too) or "Tasting draft kept."',
                              'It ends with what was pressed: "Discard it before opening Next version.", "… opening Edit.", "… recording a batch.", "… correcting a batch." or "… recording a tasting."',
                              'It is OD_Other\'s sentence with Discard in place of Save or cancel.']))
    d = sec('4 · The other kinds', 'One block. Only the first words of the heading, the word version or batch, and the names of the fields change.',
            tbox('Kind, heading, where it stands', tbl(['Kept from', 'Heading', 'Where', 'Second line begins'], [
                ['Next version', LEAD('Next version'), 'The version\'s page', 'It can’t be opened on this version any more.'],
                ['Edit', LEAD('Edit'), 'The version\'s page. The Edit page is not opened on it, since its Save could only refuse.', 'It can’t be opened on this version any more.'],
                ['Record batch, Record another', LEAD('Batch'), 'The version\'s page', 'It can’t be opened on this version any more.'],
                ['Correct', LEAD('Batch'), 'The page of its batch; the version\'s page if that batch is gone', 'It can’t be opened on this batch any more.'],
                ['Record tasting', LEAD('Tasting'), 'The same as Correct', 'It can’t be opened on this batch any more.']])),
            row(cell('Correct · on the batch\'s page', f'<div class="asw1366" style="width:720px" data-measure="dd1" data-w="720">{kept("Batch", BATCH_WORDS, "batch")}</div>', None, 'lb-stage--frame', 'padding:0 0 20px'),
                cell('Record tasting, on the phone', phone('n393rest', said(''), 'dd2', 170, 852, under_band(kept('Tasting', TASTE_WORDS, 'batch'))), 'The narrow State block as approved (sketch 018, decision 47).', 'lb-stage', 'padding:0')))
    notes = sec('Notes', '',
                box('Rules', [
                    '<b>The app never deletes a draft.</b> Only Save, Cancel and Discard end one.',
                    '<b>Found on a press</b> (the page was open all along): the block appears, and the press is answered as in part 3.',
                    '<b>It holds nothing back.</b> A draft that can only be read does not keep a change from another device waiting, so "1 change not shown" does not count it.',
                    '<b>It does hold Import</b>, by your rule (TR_Import, part 1).', 'Discard is held in a window that only reads (TR_Controls).',
                    '<b>Read aloud:</b> the heading, once, politely, when the block appears. It takes no focus.',
                    'A kept correction or tasting is on its batch\'s page: a press elsewhere on that version goes there first, as on OD_Other.']),
                box('What the store must keep for this', ['A Next version draft holds its amounts under a row number, with no ingredient name and no record of what the version said before. To show "Dextrose" once that row is gone, and only what you changed, the draft has to carry the version it was typed on.',
                                                          'A draft kept before that change shows everything it holds, and an amount whose ingredient is gone reads "Ingredient no longer here".']),
                box('Approved words these replace', ['None on OD_Draft or OD_Other: both cover drafts that fit.',
                                                     'On opening a kept Edit that no longer fits: "This version changed in another tab. Cancel, then open it again.", "This version has a batch now and can no longer be edited.", "This version has a later version now and can no longer be edited." and "This version can no longer be edited." They stay as the answer to a Save in an editor that is already open, but for the first: it says to Cancel, which would delete the edit, and it still needs words of its own.']),
                box('Measured (WebKit, Chrome in brackets where it differs)', [
                    'The block at 1366: %s, %s under the head, its first line %s down the window; Discard %s. At 393: %s; past the window: %s.' % (both('da1.block'), both('da1.blockTop'), both('da1.leadY'), both('da1.discard'), both('dd2.block'), both('dd2.past')),
                    'With the block, the Sheet starts %s lower.' % both('da1.sheetShift'),
                    'Not verified: nothing on a device; not built.']))
    return board('A kept draft that no longer fits', SUB('Your rule: the app never deletes a kept draft. It keeps the words, and shows them to read or discard.', 'Approved by Mark 2026-12-24 (look-kept-draft-no-longer-fits), with discard first. Part 3 is redrawn to that answer.'), a, b, c, d, notes)

def under_words(m):
    """The open form alone, as a version with no batch has it: "no batch", and Save over this version among its buttons (VersionRow.jsx's own markup)."""
    i = m.index('<form class="notebook-ceremony"'); f = m[i:m.index('</form>', i) + 7]
    f = re.sub(r'(<legend class="notebook-caption">From batch</legend>).*?</fieldset>', r'\1<span class="ink-text">no batch</span></fieldset>', f, count=1, flags=re.S)
    over = '<button type="button" class="notebook-action--outline" tabindex="0">Save over this version</button>'; k = f.index('</div>', f.index('Save as new version</button>')); return f[:k] + over + f[k:]
def refused(words, key):
    f = under_words(CAP['plan']['main']['html']); e = '<p class="form-status" role="status" aria-live="polite"></p>'; assert f.count(e) == 1
    return f'<div class="asw1366" style="width:549px" data-measure="{key}" data-w="549">{f.replace(e, e.replace("></p>", ">" + words + "</p>"))}</div>'
def build_words():
    a = sec('1 · In an open form, when its version changes on another device', 'What happens to the other change depends on how the form ends. Cancel shows it. A Save joins the two or puts the other change under To look at, as a copy. Save as new version puts it under To look at. The line now says what is true of all of them.',
            bleed(win('plan', said(PEN_SAID), 760, 'xa1', head=CAP['plan']['head']['html'].replace(re.search(r'<a [^>]*data-status="up-to-date".*?</a>', CAP['plan']['head']['html']).group(0), p16.status('1 change not shown', 'waiting')))), cap('Next version open · a change to this version arrives · the bar as built'))
    b = sec('2 · On This device, while a draft holds a change back', 'The heading, the section and the link are as approved. Only the line under the heading changes.',
            bleed(win('device', said(''), 520, 'xb1', device(state_block('waiting', '1 change not shown', HELD_ONE, None, btn('Send now', 'outline')), NOT_SHOWN('Coconut, version 2')), head=bar('1 change not shown', 'waiting'))), cap('One change held'),
            bleed(win('device', said(''), 600, 'xb2', device(state_block('waiting', '2 changes not shown', HELD_MANY, None, btn('Send now', 'outline')), NOT_SHOWN('Coconut, version 2', 'Pineapple, version 1')), head=bar('2 changes not shown', 'waiting')), 28), cap('More than one'))
    c = sec('3 · Save over this version, refused', 'The form stays open with everything typed in it. The line names the real cause and the button beside it that saves the words.',
            row(cell('Another device\'s next version arrived under the open form', refused(OVER_CHILD, 'xc1'), None, 'lb-stage--frame'), cell('The version itself is not the one this form was opened on', refused(OVER_CHANGED, 'xc2'), None, 'lb-stage--frame')),
            box('Beside them', [f'"{OVER_BATCH}" is built, and is the pattern both follow.', 'Save as new version keeps what is typed, from the version the form was opened on.']))
    notes = sec('Notes', '',
                box('Built words these replace', ['"Changed on another device. What you typed is kept; the change shows once you save or cancel." (R4_Notices, sketch 021)',
                                                  '"Nothing is lost. It shows once you save or cancel your draft." and "Nothing is lost. Each shows once you save or cancel its draft." (R4_Held, sketch 021, approved 2026-12-19)',
                                                  '"This version changed in another tab. Cancel, then reload the page." It gave the wrong cause, and Cancel deletes what was typed.',
                                                  'R4_Notices and R4_Held are still to be redrawn with them.']),
                box('True after each way a form can end', ['Cancel: the other change shows. A Save: it is joined with yours, or goes to To look at as a copy. Save as new version: it goes to To look at as a copy. In none of them is it lost, and in all of them it waits until then.']),
                box('Measured (WebKit, Chrome in brackets where it differs)', ['The notice: %s, %s line. The refusals stand in the form on %s line and %s line.' % (both('xa1.notice'), both('xa1.lines'), both('xc1.formLines'), both('xc2.formLines')),
                                                                              'Not verified: nothing on a device; not built.']))
    return board('Three lines, reworded', SUB('Your answer on decide-words-change-shows-once-you-save: yes, reword them.', 'Approved by Mark 2026-12-24 (look-three-rules-redrawn).'), a, b, c, notes)

# ---- 6. this browser's drafts, always on This device (Mark, 2026-12-24; built with step 4) ----------------------------------------------------------------------------------------------
DRAFTS_TITLE, OTHERS_TITLE = 'Drafts in this browser', 'Drafts in other browsers'
KEPT_ROWS = {'plan': ('Coconut, version 2', 'Next version draft kept. Last typed 14:05.', GO()), 'create': ('Brown butter', 'New recipe draft kept. Last typed 22 Dec.', GO()),
             'taste': ('Batch 3 May, Olive Oil Ice Cream', 'Tasting draft kept. Last typed 21 Dec.', GO()), 'misfit': ('Pineapple, version 1', 'Batch draft no longer fits. Last typed 20 Dec.', GO()),
             'held': ('Coconut, version 2', 'Next version draft kept. Last typed 14:05. ' + HELD_BACK, GO()),
             'planN': ('Coconut, version 2', 'Next version draft kept. Last typed 14:05. Finish it in a wider window.'), 'createN': ('Brown butter', 'New recipe draft kept. Last typed 22 Dec. Finish it in a wider window.')}
def drafts(*keys): return p16.section(DRAFTS_TITLE, p16.entries(*[p16.entry(*KEPT_ROWS[k]) for k in keys]))
HELD_BLOCK = state_block('waiting', '1 change not shown', HELD_ONE, None, btn('Send now', 'outline'))
def phone_device(*parts):
    head = CAP['n393rest']['head']['html'].replace('<a data-status=', '<a aria-current="page" data-status=')
    m = device(None, *parts)(P.sub(lambda _: said(''), CAP['device']['main']['html'])).replace(' data-discover="true"', ''); tabs = CAP['n393rest']['tabs']['html'].replace(' aria-current="page"', '').replace(' active"', '"')
    return f'<div class="lb-win lb-win--n" style="width:393px;height:852px" data-measure="tn1" data-w="393"><div class="as393"><div class="shell">{head}<div class="shell__body">{m}</div>{tabs}</div></div></div>'
def other(name, checked, *rows): return f'<div style="margin-top:var(--gap-m)"><h3 class="sc-h3" tabindex="-1">{name}</h3>{p16.body(checked, True)}<div style="margin-top:var(--gap-s)">{p16.entries(*[p16.entry(*r) for r in rows]) if rows else ""}</div></div>'
def build_drafts():
    a = sec('1 · Every day', 'One section, always in the same place: under the State block, above To look at. It lists every draft kept in this browser, of every kind, and needs no connection. With no draft kept it is not there, as To look at is not.',
            bleed(win('device', said(''), 700, 'ta1', device(None, drafts('plan', 'create', 'taste', 'misfit')))), cap('This device opened from the bar · four drafts kept'),
            tbox('The rows', tbl(['Draft', 'First line', 'Second line', 'Go to draft leads to'], [
                ['Next version, Edit, Batch', 'Its recipe and version', '"Next version draft kept. Last typed 14:05." Also Edit, Batch', 'The version\'s page; Edit opens in its editor'],
                ['Correct, Tasting', 'Its batch: "Batch 3 May, Olive Oil Ice Cream"', '"Batch draft kept. ..." or "Tasting draft kept. ..."', 'The batch\'s page'],
                ['New recipe', 'The name typed for it, or "Untitled", as on the Notebook', '"New recipe draft kept. Last typed 22 Dec."', 'The editor'],
                ['One that no longer fits (TR_Draft)', 'The same as above', '"Batch draft no longer fits. Last typed 20 Dec."', 'The page where its words can be read and discarded']])),
            box('Order and time', ['Newest first; then drafts that no longer fit, as on TR_Import.', 'The time if it was today, else the day: the rule "Couldn\'t check" has.']))
    b = sec('2 · When Import was refused: the same section', 'Not a second list. The heading becomes "Before importing" and takes focus, each row says what to do, and the changes not sent join at the end. The rows are otherwise the same words in the same place.',
            bleed(win('device', said(''), 760, 'tb1', device(WAITING, before('plan', 'create', 'misfit', 'unsent')), head=bar('3 changes waiting', 'waiting'))), cap('Import pressed · TR_Import, part 1'),
            box('Then', ['When the last row leaves: "Nothing is in the way now." with Import, as approved.', 'When you leave the page, the section goes back to part 1.']))
    c = sec('3 · A draft that holds back a change · the one question', 'Today "Not shown yet" lists the change in a section of its own. With the drafts always listed, the same name and the same Go to draft would stand twice.',
            tbox('Recommended: the draft\'s own row says it', '<p>Each draft stands once. "Not shown yet" stays only for a change held by a form with no draft: one open with nothing typed, or Rename.</p>'),
            bleed(win('device', said(''), 540, 'tc1', device(HELD_BLOCK, drafts('held')), head=bar('1 change not shown', 'waiting'))), cap(f'More than one: "{HELD_BACKS}"'),
            row(cell('The other way: "Not shown yet" as built, under it', reader(drafts('plan') + NOT_SHOWN('Coconut, version 2'), 'tc2'), 'It names the record that changed, which matters when that is a batch of the version and not the version.', 'lb-stage--frame', 'padding:0 20px 20px')))
    n = sec('4 · On the phone', 'The phone reaches This device from the state in its header, so the section is there too. What the phone cannot open has no link and ends in the built words. There is no Import on the phone, so never "Before importing".',
            row(cell('This device at 393', phone_device(drafts('planN', 'createN', 'taste', 'misfit')), None, 'lb-stage', 'padding:0')))
    l = sec('5 · Later, Phase 18 · only to show that it fits', 'Other browsers get a section of their own under this one. Part 1 does not change. Not for approval: the names, the words and how an old browser leaves the list are drawn in Phase 18.',
            row(cell('A sketch of the shape', reader(drafts('plan') + p16.section(OTHERS_TITLE, other('Chrome on Mac', 'Last checked 22 Dec. Open Sprinkles there to finish these.', ('Mocha, version 3', 'Batch draft. Last typed 22 Dec.')), other('Safari on iPad', 'Last checked 09:12. No drafts.')), 'tl1'), None, 'lb-stage--frame', 'padding:0 20px 20px')))
    notes = sec('Notes', '',
                box('Rules', ['It stands in every state of the page, "Update needed" and "Sign in again" included: it reads this browser only.',
                              'A row leaves when its draft is saved, cancelled or discarded, here or in another window. If it had focus, focus goes to the section\'s heading, or to the State block\'s when the section goes too.',
                              'A form open in another window with words in it is listed. Go to draft then follows TR_Window.',
                              '"Last typed" must be true: today the app writes a new time when a kept form is only opened again (read in the code, not run). The build has to keep the old one.',
                              'Home\'s "Draft open on this version" and the Notebook\'s Resume stay as they are.',
                              'No bar state and no count: a kept draft is not a problem.']),
                box('What it changes on approved boards', ['TR_Import: each draft\'s row also says when it was last typed; in part 3 the held change is in the draft\'s row. Its headings, order and the rest stand.',
                                                           'If the answer to part 3 is yes, R4_Held (sketch 021) and TR_Words, part 2, are redrawn: their State block words stay, "Not shown yet" leaves for a change that a draft holds.']),
                box('Measured (WebKit, Chrome in brackets where it differs)', [
                    'Four rows: %s, from %s to %s down the window.' % (both('ta1.sect'), both('ta1.sectY'), both('ta1.sectEnd')),
                    'The row of part 3: %s lines. At 393: the list %s, its first row %s lines, past the window: %s.' % (both('tc1.entryLines'), both('tn1.sect'), both('tn1.entryLines'), both('tn1.wide')),
                    'Not verified: nothing on a device; not built.']))
    return board('Drafts on This device', SUB('Your decision: This device always lists the drafts kept in this browser.', 'For Mark\'s look (look-drafts-on-this-device).'), a, b, c, n, l, notes)

TITLES = {'TR_Window': "v2.1 · Three rules · 1 of 5 · One editing window: the press and the swap · 1366 and 393 (\"being used\")",
          'TR_Controls': "v2.1 · Three rules · 2 of 5 · Which controls are held · 1366 (\"being used\")",
          'TR_Import': "v2.1 · Three rules · 3 of 5 · Import adds what is missing · 1366 (approved; the draft rows for Mark's look)",
          'TR_Draft': "v2.1 · Three rules · 4 of 5 · A kept draft that no longer fits · 1366 and 393 (approved)",
          'TR_Words': "v2.1 · Three rules · 5 of 5 · Three lines, reworded · 1366 (approved)",
          'TR_Drafts': "v2.1 · Three rules · Drafts on This device · 1366 and 393 (for Mark's look)"}
BUILD = (('TR_Window', build_window), ('TR_Controls', build_controls), ('TR_Import', build_import), ('TR_Draft', build_draft), ('TR_Words', build_words), ('TR_Drafts', build_drafts))
assert all(len(t) < 120 for t in TITLES.values()), [len(t) for t in TITLES.values()]
TITLE_NOTE = ("The three rules Mark decided on 2026-12-24 (Phase 17): one editing window for each browser (TR_Window, TR_Controls), Import only adds (TR_Import), and a kept draft is never deleted by the app (TR_Draft). "
              "For Mark's look: TR_Drafts, the drafts always listed on This device, and with it the draft rows on TR_Import. The rest is settled.")

def build_boards(out, plain=False):
    sizes = {}; c = css()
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
        N['tr-title'] = {**dict(x=0, y=-300, kind='title1', page=page), **N.get('tr-title', {}), 'maxW': 2972, 'text': TITLE_NOTE}
        if 'tr-title' not in cv.setdefault('noteOrder', []): cv['noteOrder'].append('tr-title')
        json.dump(cv, open(out + '/project/canvas.json', 'w'), indent=1 if raw.startswith('{\n "') else None, ensure_ascii=False); print(page, {k: B[k + '.dc.html'] for k, _ in BUILD})
