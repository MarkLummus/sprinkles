# Sid, 2026-12-24 (Phase 17). Four boards on a canvas page of their own, "v2.1: three rules for windows, Import and drafts", for the rules Mark decided that day
# (.planning/architecture-reviews/2026-12-24/PLAN.md, step 2). NOT APPROVED: look-one-editing-window, look-import-only-adds, look-kept-draft-no-longer-fits.
#   TR_Window    One editing window for each browser: at rest, the press, the swap in both windows, the phone's Record tasting (todo-one-editing-window).
#   TR_Controls  Every control that changes something, held or allowed; the ones off the recipe page; words that have no draft (Rename, New recipe); the notice with buttons.
#   TR_Import    Import adds what is missing: each refusal with the way past it, and the result (todo-import-never-replaces).
#   TR_Draft     A kept draft that no longer fits: where it is met, how its words read, Discard, each kind (bug-kept-draft-deleted-when-it-no-longer-fits).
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
EDITED = 'Sprinkles is being edited in another window. What is typed there is kept.'
LOST_DRAFT = 'Sprinkles is now being edited in another window. Your draft is kept.'
LOST_EMPTY = 'Sprinkles is now being edited in another window.'
LOST_WORDS = 'Sprinkles is now being edited in another window. What you typed is still here.'
NOT_KEPT = 'The other window couldn’t keep its draft. Save or cancel it there.'
KEPT, OTHERKIND = 'Draft kept. Cancel discards it.', 'Batch draft kept. Save or cancel it before opening Next version.'                       # built
IMP_DRAFT, IMP_FORM = 'Save or cancel your changes to Coconut before importing.', 'Save or cancel your changes before importing.'            # built (Shell.jsx)
IMP_MISFIT = 'Discard your kept draft on Coconut before importing.'
IMP_3, IMP_1 = '3 changes have not been sent. Send them before importing.', '1 change has not been sent. Send it before importing.'
DISCARDED = 'Draft discarded.'                                                                                                                # built (NotebookPlace.jsx)
def LEAD(kind): return f'{kind} draft no longer fits'
def DETAIL(what='version'): return f'It can’t be opened on this {what} any more. Your words stay here until you discard them.'
assert CAP['plan']['notice'] == KEPT and CAP['record']['notice'] == KEPT and CAP['n393back']['notice'] == KEPT

# ---- the pages as captured ---------------------------------------------------------------------------------------------------------------------------------------------------------------
P = re.compile(r'<p class="page-status" role="status" aria-live="polite">[^<]*</p>')
def said(words): return f'<p class="page-status" role="status" aria-live="polite">{words}</p>'
def wordlink(words, href): return f'<a data-look="app" class="sc-ring sc-link" tabindex="0" href="{href}">{words}</a>'
def asks(words, *acts): return f'<div class="page-status page-status--asks" role="group" aria-label="{words}"><p class="page-status__words" tabindex="-1">{words}</p><div class="page-status__acts">{"".join(acts)}</div></div>'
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
def SUB(what): return f'Drawn 2026-12-24 (Phase 17). Not approved. {what} {BUILT_BY}'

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
    q = sec('For Mark\'s pick · the other window is open, with no form open in it',
            '<b>Drawn and recommended: the press just works.</b> The editing place passes to the window you press in, and nothing is said. The notice then always speaks the truth: it shows only when something really is being edited. '
            'You meet it only with a form open in two places. One window at a time can still change things, whichever way you pick.',
            row(cell('The other way · the first window keeps the place until you take it', strip(asks('Sprinkles is open for editing in another window.', CANCEL, USE), 'wq1'), 'Every first press in a second window or a forgotten tab asks, with nothing open anywhere.', 'lb-stage', 'padding:0')))
    s = CAP['swap']
    notes = sec('Notes', 'What the build must hold to, and what was measured.',
                box('Approved words these replace', [
                    '"This version is open in another tab. Save or cancel it there before opening Next version.", and the same with recording a batch, correcting a batch, recording a tasting, opening the draft here and opening Edit (OD_Draft, parts 2 and 4; decide-words-edit-open-in-another-tab): all six are gone, for the one notice of part 2.',
                    'OD_Draft, part 3: "The next press here" while the other tab still has the form is now the notice of part 2. The rest of the table stands.',
                    'They stand: OD_Draft part 1, and every sentence of OD_Other.',
                    '"Window" takes the place of "tab" in these words: it is your word in the rule, and a tab is a window of its own here.']),
                box('Rules', [
                    '<b>Editing means a form is open</b>: Next version, Edit, New recipe, Record batch, Correct, Record tasting or Rename, with or without words in it. A kept draft with no form open is not editing: the press opens it, as built.',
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
    return board('One editing window for each browser', SUB('Your rule: one window can change things, the others read. This board is the press, the swap and what each window shows.'), a, b, c, d, e, q, notes)

# ---- 2. the controls ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
def with_entry(m):
    """This device with one thing to look at, in the markup the built page writes (p16's library pieces; the words are entryWords' and pageBlock's)."""
    i = m.index('<section class="sc-state">'); j = m.index('</section>', i) + 10; m = m[:i] + state_block('attention', '1 thing to look at', 'Nothing is lost. Each is listed below.', None, btn('Send now', 'outline')) + m[j:]
    sect = p16.section('To look at', p16.entries(p16.entry('Coconut, version 2', 'Changed on two devices. The last change was kept; the other is saved as a copy.', wordlink('Open version', '#') + btn('Clear', 'word'))))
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
                   ['The bar', 'Import', 'Import\'s own checks run (TR_Import), then the file picker opens'],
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
                ncell('With a link in place of the button (TR_Import)', asks(IMP_DRAFT, CANCEL, wordlink('Go to draft', '#')), 'kc4'),
                box('Rules', ['It stands until it is answered, the page is left, or what it says is no longer true. No timer.',
                              'One notice at a time. While one with buttons stands, a plain one ("Updated from another device.") is said aloud and not drawn.',
                              'Cancel first. After a press the way out reads Cancel; where nothing was pressed it reads Close, the Import panel\'s word.',
                              'It never prints, as built.',
                              'Under 724 the buttons stand under the words, and the card stands above the tab row, as built.']))
    notes = sec('Notes', '',
                box('Measured (WebKit, Chrome in brackets where it differs)', [
                    'Buttons: Cancel %s, its tap area 44 tall by the library\'s rule; Use it here %s; Go to draft %s.' % (both('kc1.b0'), both('kc1.b1'), both('kc4.b1')),
                    'The notice does not cover the Rename form\'s buttons at 1366 by 1024: they end %s down the window.' % both('kb1.formEnd'),
                    'Not verified: nothing on a device; that the file picker opens on the iPad after Use it here (a browser may refuse one that does not follow a tap at once); not built.']))
    return board('Which controls are held, and words with no draft', SUB('Every control in the app that changes something, and what a window that reads does with it.'), held, where, words, piece, notes)

# ---- 3. Import -------------------------------------------------------------------------------------------------------------------------------------------------------------------------
def panel(title, *lines):
    h = CAP['importErrors']['html']; i = h.index('<div><p class="shell__import-errors-title">'); j = h.index('</div>', i) + 6; k = h.index('<ul')
    ls = ''.join(f'<p class="shell__import-errors-count">{x}</p>' for x in lines)
    return h[:i].replace('role="alert"', 'role="status"') + f'<div><p class="shell__import-errors-title">{title}</p>{ls}</div>' + h[j:k] + '</div>'
def build_import():
    THIS = wordlink('This device', '/this-device'); GO = wordlink('Go to draft', '#')
    head3 = CAP['home']['head']['html']; assert 'data-status="up-to-date"' in head3
    m = re.search(r'<a data-status="up-to-date".*?</a>', head3).group(0)
    head3 = head3.replace(m, p16.status('3 changes waiting', 'waiting'))
    a = sec('1 · A draft is kept', 'No file picker opens. The notice names the recipe and leads to the draft, and stands until it is answered. It covers every kind of draft; today only New recipe and Edit are checked.',
            bleed(win('homeDraft', asks(IMP_DRAFT, CANCEL, GO), 480, 'ia1')), cap('Home · Import pressed · a Next version is kept on Coconut · Go to draft opens it, as the link on Home does'),
            box('Which draft', ['With more than one kept, it names the newest. After that one is saved or cancelled, Import names the next.',
                                'A new recipe is named by the name typed for it: "Save or cancel your changes to Brown butter before importing."',
                                f'With a form open in this window it is today\'s line, with no button, since the form is on the page: "{IMP_FORM}"',
                                f'A draft that no longer fits (TR_Draft) has no Save: "{IMP_MISFIT}", with Go to draft.']),
            ncell('A kept draft that no longer fits', asks(IMP_MISFIT, CANCEL, GO), 'ia2'))
    b = sec('2 · Changes have not been sent', 'The way past it is This device: its State block says whether they are waiting, offline, or need a sign-in, and has the button for each.',
            bleed(win('home', asks(IMP_3, CANCEL, THIS), 480, 'ib1', head=head3)), cap('Home · Import pressed · three changes waiting'),
            ncell('One change', asks(IMP_1, CANCEL, THIS), 'ib2'),
            box('Order', ['A form open here, then another window editing (TR_Window, part 2), then a kept draft, then changes not sent. One reason at a time.',
                          'All of it is asked again once the file is chosen, and the same words are said if something changed meanwhile.',
                          'With no connection and nothing waiting, Import works, and what it adds waits to be sent like any change.']))
    c = sec('3 · What the import did', 'Today a good import says nothing. The built Import panel, the one that says a file can\'t be imported, now says what came of it. It stays until Close, Escape or a page change, as built.',
            bleed(win('home', said(''), 400, 'ic1', over=panel('File imported', 'Added: 1 recipe, 2 versions, 3 batches', 'Already here, not changed: 7 recipes, 13 versions, 9 batches'))), cap('Something was added'),
            bleed(win('home', said(''), 400, 'ic2', over=panel('Nothing to add', 'Everything in this file is already here.')), 28), cap('Nothing was missing'),
            box('Rules', ['"Already here, not changed" also covers what the file has in another state: the file\'s copy is left out, whichever is newer. The panel does not say that they differ.',
                          'A kind with a count of zero is left out. Ingredients, scales, problems, styles and machines from the file are counted the same way ("4 ingredients").',
                          'With everything new, the second line is left out.',
                          'The rejected file and its list of problems are as built: "This file can’t be imported".']))
    notes = sec('Notes', '',
                box('Approved words these replace', ['"Cancel the new recipe draft before importing." goes: a new recipe can be saved now, so the line of part 1 covers it.',
                                                     f'"{IMP_DRAFT}" is built, for Edit only; it now covers every kind and gains Go to draft.', '"3 changes have not been sent." is the first sentence of Sign out\'s warning (sketch 021).']),
                box('Measured (WebKit, Chrome in brackets where it differs)', [
                    'The refusal for a draft: %s, %s line; for changes not sent: %s.' % (both('ia1.notice'), both('ia1.lines'), both('ib1.notice')),
                    'The panel: %s with something added, %s with nothing, %s under the bar\'s foot, its right edge %s from the window\'s. The built one with one problem is %s by %s.' % (both('ic1.panel'), both('ic2.panel'), both('ic1.panelTop'), both('ic1.panelRight'), round(CAP['importErrors']['w']), round(CAP['importErrors']['h'])),
                    'Not verified: nothing on a device; no import was run with these rules; not built. Import stays off the phone, as built.']))
    return board('Import adds what is missing', SUB('Your rule: Import never replaces anything that exists, and refuses while a draft is kept or changes are unsent.'), a, b, c, notes)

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
    c = sec('For Mark\'s pick · starting a new form while the old words are kept',
            '<b>Drawn and recommended: the form opens, and the old words stay on the page</b> until you discard them. You can read them while you type them again, which is what they are kept for. It means the store holds a second draft for that version, one that can only be read.',
            bleed(win('planEmpty', said(''), 940, 'dc1', under_band(kept('Next version', PLAN_WORDS)))), cap('Next version pressed · an empty form, and the old words on the same page'),
            row(cell('The other way · discard first', strip(said('Next version draft kept. Discard it before opening Next version.'), 'dc2', 90), 'No form opens on this version until the old words are gone. Less to build, but you have to copy the words somewhere else first.', 'lb-stage', 'padding:0')))
    d = sec('3 · The other kinds', 'One block. Only the first words of the heading, the word version or batch, and the names of the fields change.',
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
                    '<b>Found on a press</b> (the page was open all along): the block appears and the form that was pressed opens, by the pick above.',
                    '<b>It holds nothing back.</b> A draft that can only be read does not keep a change from another device waiting, so "1 change not shown" does not count it.',
                    '<b>It does hold Import</b>, by your rule (TR_Import, part 1).', 'Discard is held in a window that only reads (TR_Controls).',
                    '<b>Read aloud:</b> the heading, once, politely, when the block appears. It takes no focus.',
                    'A second draft of the same version can stop fitting too. Then there are two blocks, newest first.']),
                box('What the store must keep for this', ['A Next version draft holds its amounts under a row number, with no ingredient name and no record of what the version said before. To show "Dextrose" once that row is gone, and only what you changed, the draft has to carry the version it was typed on.',
                                                          'A draft kept before that change shows everything it holds, and an amount whose ingredient is gone reads "Ingredient no longer here".']),
                box('Approved words these replace', ['None on OD_Draft or OD_Other: both cover drafts that fit.',
                                                     'On opening a kept Edit that no longer fits: "This version changed in another tab. Cancel, then open it again.", "This version has a batch now and can no longer be edited.", "This version has a later version now and can no longer be edited." and "This version can no longer be edited." They stay as the answer to a Save in an editor that is already open.']),
                box('Measured (WebKit, Chrome in brackets where it differs)', [
                    'The block at 1366: %s, %s under the head, its first line %s down the window; Discard %s. At 393: %s; past the window: %s.' % (both('da1.block'), both('da1.blockTop'), both('da1.leadY'), both('da1.discard'), both('dd2.block'), both('dd2.past')),
                    'With the block, the Sheet starts %s lower.' % both('da1.sheetShift'),
                    'Not verified: nothing on a device; not built.']))
    return board('A kept draft that no longer fits', SUB('Your rule: the app never deletes a kept draft. It keeps the words, and shows them to read or discard.'), a, b, c, d, notes)

TITLES = {'TR_Window': "v2.1 · Three rules · 1 of 4 · One editing window: the press and the swap · 1366 and 393 (for Mark's look)",
          'TR_Controls': "v2.1 · Three rules · 2 of 4 · Which controls are held · 1366 (for Mark's look)",
          'TR_Import': "v2.1 · Three rules · 3 of 4 · Import adds what is missing · 1366 (for Mark's look)",
          'TR_Draft': "v2.1 · Three rules · 4 of 4 · A kept draft that no longer fits · 1366 and 393 (for Mark's look)"}
BUILD = (('TR_Window', build_window), ('TR_Controls', build_controls), ('TR_Import', build_import), ('TR_Draft', build_draft))
assert all(len(t) < 120 for t in TITLES.values()), [len(t) for t in TITLES.values()]
TITLE_NOTE = ("The three rules Mark decided on 2026-12-24 (Phase 17), for his look: one editing window for each browser (TR_Window, TR_Controls), Import only adds (TR_Import), and a kept draft is never deleted by the app (TR_Draft). "
              "Two picks are drawn, one on TR_Window and one on TR_Draft.")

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
