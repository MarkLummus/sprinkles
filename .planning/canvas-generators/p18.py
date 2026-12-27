# Sid, 2026-12-27 (Phase 18; 18-CONTEXT D-01 to D-22 and its "Design gate"). Four boards on a canvas page of their own, 1366 only. NOT APPROVED: for Mark's look (look-p18-*) and two answers
# (decide-p18-signed-out-bar-places, decide-p18-failed-send-shown-elsewhere). Nothing is snapshotted into .planning/sketches/ until he approves.
#   P18_SignOut  Sign out: the choice in every case, on the page, and the two Signed out panels. Supersedes R4_SignOut (sketch 021, sign-out.html), which stays as it is.
#   P18_Draft    A draft whose version is no longer here: its row in the drafts list, closed and open, with a long one. Proposes library decision 49 (an Entry row can hold more under its line).
#   P18_Names    The lines that name a browser, the lines that cannot, and Your browsers on This device.
#   P18_Policy   The policy page's changed words, old beside new, and the page whole.
# As built: p18-capture.mjs (WebKit, 1366, coarse, Phase 17's dev entry over a scratch build). The library's pieces are written in the markup the built components write.
#   node p18-capture.mjs <commit> ; python3 p18.py measure <out> ; node p18-measure.mjs <out> [shots] ; python3 p18.py <canvas.json read from the artifact root> <out>
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import p15, p16, p16e, printstart
from cssscope import TOK, resolve_media, scope_css
CAP = json.load(open(HERE + '/p18-capture.json')); p16e.CAP = CAP
PM = json.load(open(HERE + '/p18-measure.json')) if os.path.exists(HERE + '/p18-measure.json') else {}
CAP_H = 8000; COMMIT = CAP['commit']; PAGE_NAME = 'v2.1: sign-out and browser names'
sec, box, cell, row, board, frag = p15.sec, p15.box, p15.cell, p15.row, p15.board, p15.frag
cap, tbox, tbl, bleed, btn, link, body, section, entries, entry, choice, h1 = p16.cap, p16.tbox, p16.tbl, p16.bleed, p16.btn, p16.link, p16.body, p16.section, p16.entries, p16.entry, p16.choice, p16.h1
state_block, panel, opt = p16.state_block, p16.panel, p16.opt

# ---- 49 · proposed for the control library (EntryRow.css): an Entry row can hold more under its line, across the whole row. Existing tokens only; the words list is the built .sc-state__entries.
LIB49 = '''
.sc-entry__more{grid-column:1 / -1;margin-top:var(--gap-s)}
.sc-entry__more .sc-choice{width:auto;margin-top:0}
.sc-entry__lines{margin:0;padding:0;list-style:none}
'''
NOTE18 = '''
.asb .shell{min-height:0}
.asb .shell__head{position:static}
.asb .sc-ask{max-width:calc(1366px - 2 * var(--gap-page))}
.lb-mk{background:none;color:inherit;text-decoration:underline;text-decoration-color:#7a2e8e;text-decoration-thickness:2px;text-underline-offset:4px}
.lb-pair{display:grid;grid-template-columns:600px 600px;gap:0 40px;margin-top:24px;align-items:start}
.lb-pair + .lb-pair{margin-top:28px}
.lb-pair .lb-tag{display:block;margin-bottom:4px}
.lb-pair .sc-h2{margin:0 0 6px}
.lb-two{display:grid;grid-template-columns:640px 640px;gap:32px 36px;margin:20px -23px 0;align-items:start}
.lb-two > div{border-top:1px solid #d6dad7;padding-top:6px}
.lb-two .lb-tag{display:block;margin-bottom:10px;white-space:normal}
.lb-two .lb-say{display:block;margin-top:8px}
.lb .lb-two .sc-section:first-child > .sc-h2{margin-top:0}
'''
def css():
    fonts = ''.join(re.findall(r'@font-face\{[^}]*\}', CAP['css']['text'].replace('url(/fonts/caveat-regular.woff2)', 'url(%s)' % p15.CAVEAT_BLOB)))
    return resolve_media(TOK, 1366, True) + fonts + p16e.app_css_at(1366, '.asb') + scope_css(LIB49, '.asb') + p15.NOTE + p16.NOTE4 + NOTE18 + '[hidden]{display:none !important}'
def pm(path, eng='webkit'):
    v = PM.get(eng, {})
    for k in path.split('.'): v = v.get(k, {}) if isinstance(v, dict) else {}
    return 'not yet measured' if v in ({}, None) else str(v)
def both(path):
    w, c = pm(path), pm(path, 'chromium'); return w if w == c or c == 'not yet measured' else f'{w} ({c} in Chrome)'

# ---- the pages as captured ----------------------------------------------------------------------------------------------------------------------------------------------------------------
EMPTY = '<p class="page-status" role="status" aria-live="polite"></p>'
STATUS = re.compile(r'<a [^>]*class="sc-ring sc-status".*?</a>')
def bar(words, state, src='device', current=True):
    h = CAP[src]['head']['html']; assert len(STATUS.findall(h)) == 1
    return STATUS.sub(lambda _: p16.status(words, state, current=current), h)
def noted(m, words=None, ask=None):
    assert m.count(EMPTY) == 1
    return m.replace(EMPTY, ask or (EMPTY.replace('></p>', f'>{words}</p>') if words else EMPTY))
def asks(words, *acts): return f'<div class="sc-ask" role="group" aria-label="{words}"><p class="sc-ring sc-ask__words" tabindex="-1">{words}</p><div class="sc-ask__acts">{"".join(acts)}</div></div>'
def win(head, main, h, key): return f'<div class="lb-win" style="height:{h}px" data-measure="{key}" data-w="1366"><div class="asb"><div class="shell">{head}<div class="shell__body">{main}</div></div></div></div>'
FOOT = re.search(r'<p class="sc-body"><a data-look="app".*?</a></p>', CAP['device']['main']['html']).group(0)
def device(*parts, words=None, ask=None):
    """This device as built, holding the parts given, with its built foot."""
    m = CAP['device']['main']['html']; i = m.index('<section class="sc-state">'); j = m.rindex(FOOT)
    return noted(m[:i] + ''.join(parts) + m[j:], words, ask)
def recipe(words): return noted(CAP['recipe']['main']['html'], words)
def panel_main(p, words=None):
    m = CAP['firstCopy']['main']['html']; i = m.index('<div class="sc-panel">'); return noted(m[:i] + p + '</main>', words)
NO_PLACES = CAP['firstCopy']['head']['html']
_h = CAP['device']['head']['html']; WITH_PLACES = _h[:_h.index('<div class="shell__tools">')] + NO_PLACES[NO_PLACES.index('<div class="shell__tools">'):]     # as R4_SignOut drew it: Places and the wordmark's link, no tools
def piece(html, key, w=640): return f'<div class="asb" style="width:{w}px" data-measure="{key}" data-w="{w}"><div class="sc-read" style="padding:0">{html}</div></div>'
def pcell(tag, html, key, say=None): return f'<div><span class="lb-tag">{tag}</span>{piece(html, key)}{f"<span class=lb-say>{say}</span>" if say else ""}</div>'
def two(*cells): return f'<div class="lb-two">{"".join(cells)}</div>'      # two of the page's 640 columns side by side

# ---- the words. New ones are proposals until Mark's look; the ones marked built or approved are not changed. -----------------------------------------------------------------------------
EMAIL = 'name@example.com'                                                                                                                    # invented
Q = 'Keep this device\'s copy?'                                                                                                               # approved, R4_SignOut
def n(count, one, many=None): return f'{count} {one if count == 1 else (many or one + "s")}'
def W_UNSENT(c): return ('1 change has not been sent. It stays on this device only, and sends when you sign in here again.' if c == 1
                         else f'{c} changes have not been sent. They stay on this device only, and send when you sign in here again.')        # approved (the plural)
def W_DRAFTS(c): return ('1 draft is only in this browser. Keep the copy and it is here when you sign in again.' if c == 1 else f'{c} drafts are only in this browser. Keep the copy and they are here when you sign in again.')
def W_REFUSED(*names): return f'{len(names)} could not be sent: {"; ".join(names)}.'                                                            # D-03
W_UNREAD = 'Couldn\'t check for unsent changes or drafts. If there are any, removing the copy removes them too.'
W_OFFLINE = 'No connection. This device signs out fully when it next connects.'                                                               # approved
KEEP, REMOVE_ALL, REMOVE_UNREAD = 'Sign out and keep copy', 'Sign out and remove copy', 'Remove copy and anything unsent'
def REMOVE(unsent=0, drafts=0):
    a = ([n(unsent, 'unsent change')] if unsent else []) + ([n(drafts, 'draft')] if drafts else [])
    return REMOVE_ALL if not a else f'Remove copy and {a[0]}' if len(a) == 1 else f'Remove copy, {a[0]} and {a[1]}'
OUT_T, OUT_KEPT, OUT_GONE = 'Signed out', 'A copy is kept on this device. Sign in to open it.', 'The copy was removed from this device.'      # approved; D-07
OUT_NOCONN = 'No connection. Connect, then sign in.'
USED = 'Sprinkles is being used in another window. What is typed there is kept.'                                                              # built
def signout(unsent=0, drafts=0, refused=(), offline=False, unread=False, open_=True, busy=None, focus=True):
    base = section('Sign-in', body(f'Signed in as {EMAIL}'), f'<div class="sc-acts">{btn("Sign out", "outline")}</div>', '{C}')
    if not open_: return base.replace('{C}', '')
    warns = ([('attention', W_UNREAD)] if unread else ([('attention', W_UNSENT(unsent))] if unsent else []) + ([('attention', W_REFUSED(*refused))] if refused else []) + ([('attention', W_DRAFTS(drafts))] if drafts else []))
    warns += [('offline', W_OFFLINE)] if offline else []
    rem = REMOVE_UNREAD if unread else REMOVE(unsent + len(refused), drafts)
    b = btn('Cancel', 'outline') + (btn('Signing out', busy=True) if busy == 'keep' else btn(KEEP)) + (btn('Removing', 'outline', busy=True) if busy == 'remove' else btn(rem, 'outline'))
    return base.replace('{C}', choice(Q, warns, b, focus=focus and not busy))
COCO2, BATCH9 = 'Coconut, version 2', 'Batch 9 Nov, Mexican Chocolate'
GO = lambda: link('Go to draft')
CLEAR = lambda: btn('Clear', 'word')
DR_PLAN, DR_TASTE = ('Pineapple, version 1', 'Next version draft kept. Last typed 14:05.', GO()), ('Batch 3 May, Olive Oil Ice Cream', 'Tasting draft kept. Last typed 21 Dec.', GO())
DR_NEW = ('Brown butter', 'New recipe draft kept. Last typed 22 Dec.', GO())
def drafts(*rows): return section('Drafts in this browser', entries(*rows))
UNSENT_E = entry(COCO2, 'Could not be sent. Everything else went. It is still on this device.', link('Open version') + CLEAR())               # built
def LOOK(c=1): return state_block('attention', f'{n(c, "thing")} to look at', 'Nothing is lost. Each is listed below.', None, btn('Send now', 'outline'))
UP = state_block('up-to-date', 'Up to date', 'Last sent 13:40.', None, btn('Send now', 'outline'))
BUILT_BY = f'The pages are the build\'s own markup and CSS (a scratch build at {COMMIT}, Playwright WebKit, coarse pointer); names, times and the email are made up. Purple words and lines are notes and are not in the app.'
def SUB(what): return f'Phase 18, drawn 2026-12-27, for Mark\'s look. Not approved. {what} 1366 only. {BUILT_BY}'

# ---- 1. sign out ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
def build_signout():
    def c(tag, key, say=None, **k): return pcell(tag, signout(**k), key, say)
    a = sec('1 · Before the press', 'In the Sign-in section, the last one on This device. As approved.', two(c('At rest', 'so0', open_=False)))
    b = sec('2 · Sign out pressed: what it says in each case', 'The question, its place under the button, Cancel first and keeping as the filled action are as approved. A line shows only when it is true. The last button names everything it takes.',
            two(c('Nothing waiting, no drafts', 'so1'), c('Unsent changes only', 'so2', unsent=3),
                c('Kept drafts only', 'so3', drafts=2), c('A change that could not be sent, by name', 'so4', refused=(COCO2,)),
                c('Everything at once, no connection', 'so5', unsent=3, drafts=2, refused=(COCO2,), offline=True, say='The button counts all four changes: the three that wait and the one that could not be sent.'),
                c('The count could not be read', 'so6', unread=True, say='No number anywhere, and the button still says there may be something to lose.'),
                c('One of each', 'so7', unsent=1, drafts=1), c('Two that could not be sent', 'so8', refused=(COCO2, BATCH9)),
                c('Keep, pressed', 'so9', unsent=3, drafts=2, busy='keep'), c('Remove, pressed', 'so10', unsent=3, drafts=2, busy='remove')))
    page = sec('3 · On the page', 'Everything at once, in place. Each thing the warning counts is listed above it on the same page.',
               bleed(win(bar('1 thing to look at · 3 waiting', 'attention'), device(LOOK(), drafts(entry(*DR_PLAN), entry(*DR_TASTE)), section('To look at', entries(UNSENT_E)), signout(3, 2, (COCO2,), True)), 1240, 'so11')))
    other = sec('4 · A form is open in another window', 'Sign out follows the one-window rule, with its built notice. Use it here keeps that window\'s draft first, then the choice opens and counts it.',
                bleed(win(bar('Up to date', 'up-to-date'), device(UP, signout(open_=False), ask=asks(USED, btn('Cancel', 'word'), btn('Use it here'))), 550, 'so12')))
    kept = panel(OUT_T, OUT_KEPT, None, btn('Sign in'), True); gone = panel(OUT_T, OUT_GONE, None, btn('Sign in'), True)
    after = sec('5 · Signed out, the copy kept', 'In place of every page, in every window of this browser, with a connection and without one: Sprinkles opens from the device. Nothing of the copy shows until you sign in. One question: does the bar keep Places?',
                opt('A · No Places', True), bleed(win(NO_PLACES, panel_main(kept), 340, 'so13'), 12), cap('The wordmark only, as while Getting your copy shows. Every place would lead back to this panel.'),
                opt('B · Places stays', top=36), bleed(win(WITH_PLACES, panel_main(kept), 340, 'so14'), 12), cap('As the board of 12 December drew it. Places opens, and each place shows this panel.'))
    after2 = sec('6 · Signed out, the copy removed', 'Proof that it worked. It stays until you sign in, also after a reload. Drawn with A\'s bar.',
                 bleed(win(NO_PLACES, panel_main(gone), 340, 'so15')))
    nocon = sec('7 · Sign in pressed with no connection', 'The panel stays and the page\'s own notice answers, on both panels.', bleed(win(NO_PLACES, panel_main(kept, OUT_NOCONN), 420, 'so16')))
    notes = sec('Notes', '',
                box('What it changes on R4_SignOut (approved 2026-12-13)', [
                    'This board takes its place once approved. R4_SignOut stays on its own page as it was.',
                    'Corrected: its note says that with a connection the next open shows the sign-in page first. That is not so. The panel shows either way.',
                    'New: the drafts line, the line for a change that could not be sent, the count that could not be read, the removed panel and part 7. The rest is as approved, word for word.']),
                box('Rules', [
                    'The whole choice comes into view when it opens: on a full page its buttons would otherwise stand under the window\'s foot.',
                    'The choice opens once the counts have been read. If either cannot be read, it says the line of "The count could not be read" and no numbers.',
                    'Drafts count whatever their state: also one that no longer fits, and one whose version is no longer here (P18_Draft).',
                    'A change that could not be sent is counted once, in its own line, and never among those that "send when you sign in here again".',
                    'A Clear that has not travelled is not mentioned.',
                    'This browser only. Your other browsers stay signed in. The approved words say "this device": where the iPad has a Safari tab and a Home Screen app, each has its own copy, and signing out of one leaves the other\'s.',
                    'A sign-in that runs out by itself never brings this panel: your recipes still show, with Sign in again, as built.',
                    'Read aloud: the question on opening, then its lines; "Signed out" when the panel comes. Escape is Cancel.']),
                box('Measured (WebKit, Chrome in brackets where it differs)', [
                    'The three buttons: %s with everything at once, on %s rows; the longest is %s.' % (both('so5.choice'), both('so5.btnRows'), both('so5.last')),
                    'In part 3 the choice ends %s down a window that is 1024 tall, so the page has to scroll to it.' % both('so11.choiceEnd'),
                    'The Signed out panel\'s Sign in: %s. Buttons under 44 tall: %s. Text past its box: %s.' % (both('so13.btn0'), both('all.P18_SignOut.small'), both('all.P18_SignOut.over')),
                    'Not verified: nothing on a device; no screen reader run; none of this is built.']))
    return board('Sign out: what this browser holds, and what goes', SUB('Your decisions D-01 to D-10. Replaces R4_SignOut.'), a, b, page, other, after, after2, nocon, notes)

# ---- 2. a draft whose version is no longer here ------------------------------------------------------------------------------------------------------------------------------------------------
GONE_NAME = 'Coconut, less sugar'; GONE_LINE = 'Next version draft kept. Last typed 3 Dec. Its version is no longer here.'
STAY = 'It can’t be opened any more. Your words stay here until you discard them.'
SHORT = [('Version name', 'softer'), ('Why', 'Less sucrose, to try a softer scoop.'), ('Sucrose', '30 g'), ('Dextrose', '88 g')]
LONG = [('Version name', 'toasted, slower chill'),
        ('Why', 'The last batch tasted of coconut only at the end. Toasting half of the flakes should bring it forward, and a slower chill may keep the fat from clumping at the paddle.\nIf it is still flat, try the salt next and leave the toast alone.'),
        ('Coconut milk', '412 g'), ('Heavy cream', '188 g'), ('Sucrose', '96 g'), ('Dextrose', '41 g'), ('Skim milk powder', '38 g'), ('Salt', 'Removed'),
        ('Step 1, instruction', 'Toast half of the coconut flakes in a dry pan over low heat until they are the color of straw. Stir the whole time. Take them out of the pan at once, since they go on browning.'),
        ('Step 2, instruction', 'Warm the coconut milk with the toasted flakes to 70 °C, cover, and leave for 40 minutes. Strain, and press the flakes well: they hold back about 30 g.'),
        ('Step 2, aside', 'Weigh what comes through and make it up to 412 g with more coconut milk.'),
        ('Step 4, target 1', 'Hold at 82 °C'), ('Step 5, instruction', 'Chill in the bath for an hour, then overnight at 4 °C. Do not stir while it cools.'), ('Before you start', 'Freeze the bowl for 24 hours. Two trays, not one.')]
def words_list(rows): return '<dl class="sc-state__entries">' + ''.join(f'<dt>{k}</dt><dd>{v}</dd>' for k, v in rows) + '</dl>'
def more(li, html): assert li.endswith('</li>'); return li[:-5] + f'<div class="sc-entry__more">{html}</div></li>'
def showing(open_, st=None): return btn('Hide words' if open_ else 'Show words', 'word', st=st).replace('<button ', f'<button aria-expanded="{"true" if open_ else "false"}" ')
def gone_row(words=None, name=GONE_NAME, line=GONE_LINE):
    li = entry(name, line, showing(words is not None))
    return li if words is None else more(li, body(STAY) + words_list(words) + f'<div class="sc-acts">{btn("Discard", "outline")}</div>')
MISFIT = entry(COCO2, 'Batch draft no longer fits. Last typed 20 Dec.', GO())
def build_draft():
    a = sec('1 · Closed', 'The row stands in the drafts list, last, after the drafts that open and the ones that no longer fit. Every other row has a page to go to. This one has none, so it opens where it stands.',
            bleed(win(bar('Up to date', 'up-to-date'), device(UP, drafts(entry(*DR_PLAN), entry(*DR_NEW), MISFIT, gone_row()), signout(open_=False)), 890, 'dg1')))
    b = sec('2 · Open', 'The words are read as on "A kept draft that no longer fits" (TR_Draft): under the names their form gives them, only what you typed, as plain text you can select and copy. Discard is one press, as there.',
            bleed(win(bar('Up to date', 'up-to-date'), device(UP, drafts(entry(*DR_PLAN), entry(*DR_NEW), MISFIT, gone_row(SHORT)), signout(open_=False)), 1110, 'dg2')))
    l = sec('3 · A long one', 'Every word, in full. The page grows and scrolls; nothing folds inside. Discard comes after the words, so you pass them first.',
            two(pcell('A Next version with steps rewritten', drafts(gone_row(LONG)), 'dg3')))
    d = sec('4 · After Discard', 'The row goes and the built notice says so. Focus goes to the section\'s heading, or to the State block\'s when it was the last draft.',
            bleed(win(bar('Up to date', 'up-to-date'), device(UP, drafts(entry(*DR_PLAN), entry(*DR_NEW), MISFIT), signout(open_=False), words='Draft discarded.'), 820, 'dg4')))
    e = sec('5 · The other kinds, and Import', '',
            two(pcell('A tasting whose batch is no longer here', drafts(gone_row(name='Pineapple, first try', line='Tasting draft kept. Last typed 2 Dec. Its batch is no longer here.')), 'dg5'),
                pcell('The recipe is not here either: the version\'s label alone', drafts(gone_row(name='less sugar')), 'dg6')),
            two(pcell('Import pressed: this draft is in the way too', section('Before importing', entries(gone_row(line=GONE_LINE + ' Discard it.'))), 'dg7')))
    lib = sec('6 · Proposed for the control library: an Entry row can hold more under its line (decision 49)', 'The library\'s row holds a name, a line and its controls. This adds one place under them, as wide as the row. P18_Names uses it too. Existing tokens only.',
              two(pcell('Show words, focused', entries(entry(GONE_NAME, GONE_LINE, showing(False, 'focus'))), 'dg8'), pcell('Show words, pressed', entries(entry(GONE_NAME, GONE_LINE, showing(False, 'pressed'))), 'dg9')))
    notes = sec('Notes', '',
                box('Rules', [
                    'When it can happen: only in a browser last used before the central store, at the moment its first copy arrives without that version.',
                    'The name is the recipe and the version\'s label, as for a version that was set aside: it has no number here to count.',
                    'If the version arrives later, the row becomes an ordinary one with Go to draft.',
                    'It holds back no change from another device. It does hold Import, as any draft does, and Sign out counts it.',
                    'Show words and Hide words keep focus. Discard follows the one-window rule.',
                    'Under 724 the names stand over the words, as the built block does. Not drawn.']),
                box('What the store must keep for this', [
                    'The first copy replaces the versions. Before it does, the draft has to take the old version and the recipe\'s name with it. Without them the row has no name, an amount reads "Ingredient no longer here", and the list shows everything the form held instead of what you typed.']),
                box('Measured (WebKit, Chrome in brackets where it differs)', [
                    'The row closed: %s. Open: %s. The long one: %s.' % (both('dg1.lastRow'), both('dg2.lastRow'), both('dg3.lastRow')),
                    'Show words: %s, its tap area %s. Discard: %s.' % (both('dg1.lastWord'), both('dg1.lastWordHit'), both('dg2.discard')),
                    'Buttons under 44 tall: %s. Text past its box: %s.' % (both('all.P18_Draft.small'), both('all.P18_Draft.over')),
                    'Not verified: selecting and copying the words with a finger on the iPad; no screen reader run; not built.']))
    return board('A draft whose version is no longer here', SUB('Your decision D-05: it stays, and is read in the drafts list.'), a, b, l, d, e, lib, notes)

# ---- 3. names ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
IPAD, MAC, HOME, PHONE = 'Safari on iPad', 'Chrome on Mac', 'Home Screen app on iPad', 'Safari on iPhone'
THE_HOME = 'the ' + HOME      # inside a sentence
def CLASH(a, b): return f'The change from {a} was kept; the one from {b} is saved as a copy.'
CLASH_OLD = 'Changed on two devices. One change was kept; the other is saved as a copy.'
CLASH_SAME = f'Changed in two browsers, both {IPAD}. One change was kept; the other is saved as a copy.'
LATE = f'The edit from {IPAD} arrived late. Version 2 has a batch, so it stays as it was. The edit is saved as a copy.'
ASIDE = f'Came from {IPAD} but could not be added here. Open Sprinkles there to see it. Everything else came.'
UPD, UPD_OLD = f'Updated from {IPAD}.', 'Updated from another device.'
PEN = f'Changed in {IPAD}. What you typed is kept, and so is the change.'
WAITS = f'A change from {IPAD} waits for it.'
def E(what, line, open_='Open batch'): return entry(what, line, (link(open_) if open_ else '') + CLEAR())
B_TITLE, B_INTRO = 'Your browsers', 'Each as of its last check. A draft opens only in the browser that holds it.'
RM = 'Remove from list'
RM_Q = f'Remove {IPAD} from this list?'
RM_W = 'Nothing changes in that browser. Its sign-in, copy and drafts all stay, and it comes back to this list when it is used again.'
def browser(name, line, held=(), this=False, choosing=False, st=None):
    li = entry(name, ('This browser. ' if this else '') + line, '' if this else btn(RM, 'word', st=st))
    ls = ('<ul class="sc-entry__lines">' + ''.join(f'<li>{body(x)}</li>' for x in held) + '</ul>') if held else ''
    ch = choice(RM_Q, [('attention', RM_W)], btn('Cancel', 'outline') + btn(RM), focus=True) if choosing else ''
    return more(li, ls + (f'<div style="margin-top:var(--gap-s)">{ch}</div>' if ls and ch else ch)) if ls or ch else li
D1, D2 = 'Next version draft of Coconut, version 2. Last typed 09:05.', 'New recipe draft. Last typed 22 Dec.'
FAILED = '1 change could not be sent. Open Sprinkles there to see it.'
THIS = lambda: browser(MAC, 'Last checked 14:02. Last sent 13:40.', this=True)
B_IPAD = lambda failed=True, **k: browser(IPAD, 'Last checked 09:12. Last sent 09:12.', ([FAILED] if failed else []) + [D1, D2], **k)
B_IPAD2 = lambda: browser(IPAD, 'Last checked 18 Nov. Last sent 2 Nov. No drafts.')
B_HOME = lambda: browser(HOME, 'Last checked 26 Dec. Last sent 24 Dec.', ['Batch draft of Olive Oil Ice Cream, version 1. Last typed 24 Dec.'])
B_PHONE = lambda: browser(PHONE, 'Last checked 21 Dec. No drafts.')
def browsers(*rows): return section(B_TITLE, body(B_INTRO, True) + '<div style="margin-top:var(--gap-s)">' + entries(*rows) + '</div>')
def build_names():
    a = sec('1 · To look at', 'Each line says which browser, and what to do there when there is something to do. Drawn in Chrome on Mac.',
            bleed(win(bar('5 things to look at', 'attention'), device(LOOK(5), section('To look at', entries(
                E('Batch 12 Nov, Pineapple', CLASH(IPAD, 'this browser')), E('Batch 3 May, Olive Oil Ice Cream', CLASH(IPAD, THE_HOME)), E('Pineapple, version 2', LATE, 'Open version'), E('Coconut, less sugar', ASIDE, None), E(BATCH9, CLASH_OLD))), signout(open_=False)), 1075, 'nm1')),
            cap('Top to bottom: one of the two is this browser; neither is; an edit that came late; one that could not be added here; an old entry with no name'),
            two(pcell('Seen from a third browser: both by name', entries(E('Batch 12 Nov, Pineapple', CLASH(IPAD, MAC))), 'nm2'),
                pcell('Both read the same, and neither is this one', entries(E('Batch 12 Nov, Pineapple', CLASH_SAME)), 'nm3'),
                pcell('Only the kept change has a name', entries(E('Batch 12 Nov, Pineapple', f'The change from {IPAD} was kept; the other is saved as a copy.')), 'nm4'),
                pcell('Only the copy has a name', entries(E('Batch 12 Nov, Pineapple', f'One change was kept; the one from {MAC} is saved as a copy.')), 'nm5')),
            box('Old entries', [f'"{CLASH_OLD}" It no longer says "the last change": the store keeps the one sent last, which can be the one you typed first.',
                                'Late, no name: "Edit arrived late. ..." as built. Could not be added, no name: "Came from another device but could not be added here. ..." as built.']))
    b = sec('2 · On the page', 'The same notice, in the same place, gone after five seconds, as built.',
            bleed(win(bar('Up to date', 'up-to-date', 'recipe', False), recipe(UPD), 560, 'nn1')), cap('A change arrived, nothing open'),
            '<div style="margin-top:28px"></div>', *[row(cell(t, f'<div class="lb-win" style="width:1270px;height:{h}px" data-measure="{k}" data-w="1270"><div class="asb"><div class="page-status-anchor">{EMPTY.replace("></p>", ">" + w + "</p>")}</div></div></div>', None, 'lb-stage', 'padding:0')) for t, w, k, h in [
                ('No name', UPD_OLD, 'nn2', 84), ('From two browsers at once · from more: "Updated from 3 browsers."', f'Updated from {IPAD} and {THE_HOME}.', 'nn3', 84), ('A form is open on it', PEN, 'nn4', 84), ('Two changes met here', CLASH(IPAD, 'this browser'), 'nn5', 110)]])
    c = sec('3 · A change that waits for a draft', 'The two built lines that say "another device" name it too.',
            two(pcell('In the draft\'s own row', drafts(entry(COCO2, 'Next version draft kept. Last typed 14:05. ' + WAITS, GO())), 'nh1'), pcell('Held by a form with no draft', section('Not shown yet', entries(entry(COCO2, f'Changed in {IPAD}.', GO()))), 'nh2')))
    d = sec('4 · Your browsers, on This device', 'A new section under To look at and above Sign-in. This browser first, then by last check, newest first. This browser\'s drafts have their own section above, so they are not said twice.',
            bleed(win(bar('Up to date', 'up-to-date'), device(UP, drafts(entry(*DR_PLAN)), browsers(THIS(), B_IPAD(), B_HOME(), B_PHONE(), B_IPAD2()), signout(open_=False)), 1245, 'nb1')),
            cap('Two read "Safari on iPad": the last check tells them apart · a draft of a new recipe says "New recipe draft" and its time, never the name you typed'))
    r = sec('5 · Remove from list', 'It asks first, because the name could be taken for signing that browser out. It is not that, and the question says so.',
            two(pcell('Pressed', browsers(THIS(), B_IPAD(choosing=True), B_HOME()), 'nr1', 'Remove from list again: the row goes, on all your devices. Focus goes to the next row\'s button, else to the heading. A browser that signs out with Remove copy leaves the list by itself.'),
                pcell('Only this browser', browsers(THIS()), 'nr2', 'No Remove on this one: it would come straight back.')))
    q = sec('6 · One question: is a failed send told in your other browsers?', 'When a browser holds a change the central store would not take, only that browser says so today. Your purpose for the names was to be sent to the right browser when something needs solving. But saying it elsewhere means one more thing is sent: a count.',
            two(pcell('<span class="lb-opt">A · Say it in the browser\'s row</span><span class="lb-rec">recommended</span>', browsers(B_IPAD()), 'nq1', 'The count only. Which record it is, you see there. The policy page names it (P18_Policy).'),
                pcell('<span class="lb-opt">B · Leave it out</span>', browsers(B_IPAD(False)), 'nq2', 'You find out when you next open Sprinkles on that iPad.')))
    notes = sec('Notes', '',
                tbox('The names', tbl(['Read as', 'When'], [['Safari on iPad · Safari on iPhone · Safari on Mac', 'A Safari tab'], ['Home Screen app on iPad · on iPhone', 'Opened from the Home Screen. In a sentence: "from the Home Screen app on iPad"'], ['Chrome on Mac, Firefox on Mac, and so on', 'Another browser'], ['A browser on iPad', 'The kind is known and the browser is not']]),
                     '<p>What each browser really says about itself has to be tried before this ships: Safari on the iPad claims to be a Mac.</p>'),
                tbox('A draft in another browser', tbl(['What is known here', 'The line'], [
                    ['The recipe and version', '"Next version draft of Coconut, version 2. Last typed 09:05."'], ['The recipe, not the version', '"Next version draft of Coconut. Last typed 09:05."'], ['Neither', '"Next version draft. Last typed 09:05."'],
                    ['A new recipe', '"New recipe draft. Last typed 22 Dec."'], ['A correction or a tasting', '"Batch draft of ..." or "Tasting draft of ...", with the recipe and version. Not which batch: that is not among the things you agreed to send (D-16).'],
                    ['It no longer fits, or its version is gone there', 'The same lines. Whether it still opens is not sent.']])),
                box('Rules', [
                    'Time as built: the hour if it was today, else the day. "Last sent" is left out for a browser that has sent nothing.',
                    'A browser that signed out and kept its copy stays in the list, since the copy and drafts are still there.',
                    'With no connection the list shows as last fetched, and Remove from list travels later, as Clear does.',
                    'A browser still on the older Sprinkles has no row until it updates.',
                    'Below 724 the list is not there; the named lines are.',
                    'TR_Drafts, part 5, put the other browsers right under the drafts. Here To look at comes first: it asks something of you.']),
                box('Lines these replace', [
                    'On R4_Page and R4_Notices (sketch 021): "Changed on two devices. The last change was kept; the other is saved as a copy.", "Edit arrived late. ...", "Came from another device ..." and "Updated from another device." where a name is known.',
                    'On TR_Words: "Changed on another device. What you typed is kept, and so is the change." Its approved words are not built yet: the app still says "the change shows once you save or cancel". Both can go in one edit.',
                    'On TR_Drafts and R4_Held: "A change from another device waits for it." and "Changed on another device."']),
                box('Measured (WebKit, Chrome in brackets where it differs)', [
                    'Your browsers with five rows: %s, ending %s down a page that ends at %s.' % (both('nb1.browsers'), both('nb1.browsersEnd'), both('nb1.pageEnd')),
                    'The longest line under To look at: %s lines. The clash notice: %s, %s lines.' % (both('nm1.maxLines'), both('nn5.notice'), both('nn5.lines')),
                    'Remove from list: %s, its tap area %s.' % (both('nr1.word'), both('nr1.wordHit')),
                    'Buttons under 44 tall: %s. Text past its box: %s.' % (both('all.P18_Names.small'), both('all.P18_Names.over')),
                    'Not verified: nothing on a device; no screen reader run; none of this is built.']))
    return board('Which browser: the lines that name one, and the list', SUB('Your decisions D-11 to D-16.'), a, b, c, d, r, q, notes)

# ---- 4. the policy page ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
def mk(t): return f'<mark class="lb-mk">{t}</mark>'
FETCH = 'Opening Sprinkles fetches the app from its hosting service, as any website does. '
SIGNIN_S = 'Your sign-in is your email and the one-time code emailed to you, so your email provider carries the code too. '
RECIPES = 'Your recipes, versions and batches, each batch with what you made and how it tasted, go to one central copy, so every device you sign in on has the same recipes.'
LISTS = 'the files you export, and the lists Sprinkles comes with: ingredients, machines, styles, scales and problems. None of these is sent.'
COPY1 = 'On each device, in the browser\'s own storage. Anyone who can unlock the device and open Sprinkles can read that copy. '
COPY2 = ' at the hosting service, which keeps its earlier states too: the database can be put back as it was at any time in the last 7 days. Signing in leaves cookies in the browser that keep you signed in for a month. They hold your email and when they run out.'
AFTER1 = 'After these steps, the hosting service still has your email, on its list of people who have signed in. '
EVENTS = 'when you open Sprinkles, come back to it, come back online, save, or '      # as built
POL = [  # (heading, note, [old paragraphs], [new paragraphs])
    ('What is sent', 'Phase 18', [FETCH + 'Beyond that, ' + mk('Sprinkles sends two things: your sign-in and your recipes.') + ' ' + SIGNIN_S + RECIPES],
     [FETCH + 'Beyond that, ' + mk('Sprinkles sends three things: your sign-in, your recipes, and a note about each browser you use.') + ' ' + SIGNIN_S + RECIPES,
      mk('The note about a browser says what it is, such as Safari on iPad, when it last checked and last sent, how many changes it could not send, and which drafts it holds: the kind of draft, its recipe and version, and when you last typed. It never says what you typed. '
         'Each browser also gets a random code, sent with every change, so Sprinkles can tell you which browser a change came from.')]),
    ('When Sprinkles sends', 'Out of date today', ['A device sends ' + mk('your recipes') + ' only ' + EVENTS + mk('ask it to send. It never sends on a timer, and never while Sprinkles is closed.')],
     ['A device sends only ' + EVENTS + mk('click or tap in it. If a send fails, it tries again while Sprinkles is on screen. It never sends while Sprinkles is closed.')]),
    ('What stays on this device', 'Phase 18', [mk('Drafts,') + ' ' + LISTS], [mk('What you type in a draft, until you save it,') + ' ' + LISTS]),
    ('Where it is kept', 'Phase 18', [COPY1 + 'The central copy is kept in a database' + COPY2],
     [COPY1 + mk('If you sign out and keep the copy, it stays in that storage, and Sprinkles does not show it until you sign in again.') + ' The central copy' + mk(', with the notes about your browsers,') + ' is kept in a database' + COPY2]),
    ('How to remove everything · its last paragraph', 'Out of date today', [AFTER1 + mk('It does not say how long it keeps a database after it is deleted.')],
     [AFTER1 + mk('A deleted database can be put back for 7 days. The hosting service does not say when it erases it after that.')])]
bare = lambda t: t.replace('<mark class="lb-mk">', '').replace('</mark>', '')
def policy_new():
    m = CAP['policy']['main']['html']
    text = lambda s: s.replace('&amp;', '&')
    for _, _, old, new in POL:
        o = '<p class="sc-body">' + bare(old[0]) + '</p>'; assert m.count(o) == 1, bare(old[0])[:80]
        m = m.replace(o, ''.join(f'<p class="sc-body">{t}</p>' for t in new))
    assert m.count('Changed 22 Dec 2026') == 1; return m.replace('Changed 22 Dec 2026', mk('Changed 27 Dec 2026'))
def build_policy():
    def side(tag, title, paras, key): return f'<div><span class="lb-tag">{tag}</span><div class="asb" data-measure="{key}" data-w="600"><div class="sc-read" style="padding:0"><h2 class="sc-h2" tabindex="-1">{title}</h2>{"".join(body(t) for t in paras)}</div></div></div>'
    pairs = ''.join(f'<div class="lb-pair">{side("Live now", t.split(" · ")[0], old, f"po{i}")}{side("Proposed · " + ("because of Phase 18" if why == "Phase 18" else "not true today either"), t.split(" · ")[0], new, f"pn{i}")}</div>' for i, (t, why, old, new) in enumerate(POL))
    a = sec('1 · The words that change, old beside new', 'Purple lines mark what goes and what comes. Every other word on the page stays.', pairs)
    b = sec('2 · The page with the new words', 'As it would read in full. The date becomes the day you approve the words.', bleed(win(CAP['policy']['head']['html'], policy_new(), 2140, 'pp1')))
    notes = sec('Notes', '',
                box('Why each one', [
                    '<b>What is sent.</b> From the second release every browser sends its kind and its drafts\' kind, recipe, version and time. "How many changes it could not send" is there only if you pick A on P18_Names, part 6.',
                    '<b>When Sprinkles sends.</b> "Never on a timer" is not true of the app today: after a failed send it tries again on a timer while its window is on screen, and a click or tap can start a check (read in the code, not run). The new words cover both, and Clear, Remove from list and Sign out.',
                    '<b>What stays.</b> That a draft exists is sent, so "Drafts" can no longer stand among the things that are not. What you type in it still can.',
                    '<b>Where it is kept.</b> The sentence on signing out is needed with the first release, which brings Sign out. The rest goes with the second.',
                    '<b>A deleted database.</b> Read on Cloudflare\'s own pages, 2026-12-27.']),
                tbox('What Cloudflare says about a deleted database', tbl(['It says', 'Where'], [
                    ['"now only accepts requests for databases that were deleted within the last 7 days." Dated 23 October 2026', 'developers.cloudflare.com/changelog/post/2026-10-23-undelete-seven-day-window/'],
                    ['"A database can only be undeleted within 7 days (7 * 24 hours) of its deletion."', 'developers.cloudflare.com/d1/wrangler-commands/ , under d1 undelete'],
                    ['When the data itself is erased: not found, on those pages or on Time Travel, Limits and FAQ. So the page says that it is not said.', 'developers.cloudflare.com/d1/reference/time-travel/ , /d1/platform/limits/ , /d1/reference/faq/'],
                    ['Still true: a database that exists can be put back to any minute of the last 7 days on the free plan', 'developers.cloudflare.com/d1/reference/time-travel/']])),
                box('Measured (WebKit, Chrome in brackets where it differs)', ['The page is %s tall with the new words, %s as live.' % (both('pp1.page'), f"{round(CAP['policy']['main']['h'])}px"), 'Text past its box: %s.' % both('all.P18_Policy.over'), 'Not verified: nothing on a device; nothing here is built.']))
    return board('The policy page: the words that change', SUB('What is sent changes with the names, so the page changes first.'), a, b, notes)

TITLES = {'P18_SignOut': "v2.1 · Phase 18 · 1 of 4 · Sign out: what this browser holds, and what goes · 1366 (for Mark's look)",
          'P18_Draft': "v2.1 · Phase 18 · 2 of 4 · A draft whose version is no longer here · 1366 (for Mark's look)",
          'P18_Names': "v2.1 · Phase 18 · 3 of 4 · Which browser: the lines and the list · 1366 (for Mark's look)",
          'P18_Policy': "v2.1 · Phase 18 · 4 of 4 · The policy page: the words that change · 1366 (for Mark's look)"}
BUILD = (('P18_SignOut', build_signout), ('P18_Draft', build_draft), ('P18_Names', build_names), ('P18_Policy', build_policy))
assert all(len(t) < 120 for t in TITLES.values()), [len(t) for t in TITLES.values()]
TITLE_NOTE = 'Phase 18: signing out, a draft whose version is gone, which browser a change came from, and the policy page. For Mark\'s look and two answers. Nothing here is approved.'

def build_boards(out, plain=False):
    sizes = {}; c = css()
    if plain: c = c.replace(p15.CAVEAT_BLOB, p15.CAVEAT_LOCAL)
    for key, fn in BUILD:
        b = fn(); h = max(int(PM.get(e, {}).get('heights', {}).get(key, 3000)) for e in ('webkit', 'chromium'))
        assert '—' not in b.replace('4.2% — 31%', ''), key      # no em dash on screen; the one is the built Sheet's own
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
        N['p18-title'] = {**dict(x=0, y=-300, kind='title1', page=page), **N.get('p18-title', {}), 'maxW': 6184, 'text': TITLE_NOTE}
        if 'p18-title' not in cv.setdefault('noteOrder', []): cv['noteOrder'].append('p18-title')
        json.dump(cv, open(out + '/project/canvas.json', 'w'), indent=1 if raw.startswith('{\n "') else None, ensure_ascii=False); print(page, {k: B[k + '.dc.html'] for k, _ in BUILD})
