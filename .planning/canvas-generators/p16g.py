# Sid, 2026-12-18 (Phase 17, after 17-REVIEW.md WR-02). Two boards on the canvas page "v2.1 round 4: sync in the bar", in a fifth row.
# NOT APPROVED: for Mark's look (R4_Held) and three picks (R4_HeldPicks) on Mark's List.
# Mark's answer of 2026-12-18 on decide-sync-change-held-behind-kept-draft, narrow-and-say: "Hold only a change to the very record the draft edits, let new batches and a rename
# in at once, and when something is held say so in the bar and on This device (Sid draws it)." Sketch 021 decision 18. The narrowing is the app's, built by a GSD quick task;
# these boards draw the saying.
#   R4_Held        A change from another device held behind a draft: what the device says today (measured, not a target); the bar's line; This device with its State block and
#                  the held records listed with a link to the draft; where that link lands; the moment the change arrives under an open pen; whether the narrow pieces carry
#                  it; the words, what is said aloud, when it shows and ends. Drawn with the recommended answer to each pick.
#   R4_HeldPicks   The three choices the drawing leaves to Mark, each drawn: a state of its own or counted in "N things to look at"; the words; its place in the bar's order
#                  and its mark.
# As built: p16g-capture.mjs captures the pages from a scratch build of main (SPRINKLES_CENTRAL=on, served through Phase 17's dev entry; WebKit, 1366, coarse; two devices of
# one maker), and reads what the build says while a change is held. This file draws with that build's one stylesheet, resolved once for 1366 and once for a window under 724
# (p16e.app_css_at), each scoped to its own class. The status item, the State block, the section and the entry rows are written as the built components write them; the
# asserts below hold the board's markup to the capture's.
#   node p16g-capture.mjs <commit> ; python3 p16g.py measure <out> ; node p16g-measure.mjs <out> [shots] ; python3 p16g.py <canvas.json read from the artifact root> <out>
# The index step places R4_Held 900 under the page's lowest board at the page's left edge and R4_HeldPicks 240 to its right, and adds one sentence to the page's title note.
# p16e.py's index step rewrites that note whole, so run this file after it (and after p16f.py).
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import p15, p16, p16e, printstart
from cssscope import TOK, resolve_media
CAP = json.load(open(HERE + '/p16g-capture.json'))
p16e.CAP = CAP                                   # p16e.app_css_at reads its module's capture: this board's stylesheet is this capture's (as p16.py sets p15.CAP)
PM = json.load(open(HERE + '/p16g-measure.json')) if os.path.exists(HERE + '/p16g-measure.json') else {}
CAP_H = 8000
COMMIT = CAP.get('commit')
PAGE_NAME = p16.PAGE_NAME
sec, box, cell, row, board = p15.sec, p15.box, p15.cell, p15.row, p15.board
cap, tbox, tbl, btn, link, h1, state_block, reading, bleed, section, entries, entry, opt = p16.cap, p16.tbox, p16.tbl, p16.btn, p16.link, p16.h1, p16.state_block, p16.reading, p16.bleed, p16.section, p16.entries, p16.entry, p16.opt
status, winn, stripn, gap = p16e.status, p16e.winn, p16e.stripn, p16e.gap

NOTE8 = '''
.asw1366 .shell,.aswn .shell,.asw724 .shell{min-height:0}
.asw1366 .shell__head,.asw724 .shell__head{position:static}
.lb-win--n{border:1px solid #d6dad7}
'''
def css():
    fonts = ''.join(re.findall(r'@font-face\{[^}]*\}', CAP['css']['text'].replace('url(/fonts/caveat-regular.woff2)', 'url(%s)' % p15.CAVEAT_BLOB)))
    return resolve_media(TOK, 1366, True) + fonts + p16e.app_css_at(1366, '.asw1366') + p16e.app_css_at(600, '.aswn') + p16e.app_css_at(724, '.asw724') + p15.NOTE + p16.NOTE4 + NOTE8 + '[hidden]{display:none !important}'
def pm(path, fmt='%s', eng='webkit'):
    v = PM.get(eng, {})
    for k in path.split('.'): v = v.get(k, {}) if isinstance(v, dict) else {}
    return 'not yet measured' if v in ({}, None) else fmt % (tuple(v) if isinstance(v, list) else v)
def both(path, fmt='%s'):
    w, c = pm(path, fmt, 'webkit'), pm(path, fmt, 'chromium')
    return w if w == c or c == 'not yet measured' else f'{w} ({c} in Chrome)'

# ---- the words. PROPOSALS until Mark's look: his approval of the board approves the words on it, and those are then the words that ship. ---------------------------------------------
def n(count, one, many): return f'{count} {one if count == 1 else many}'
def FIRST(count=1): return n(count, 'change', 'changes') + ' not shown'           # the bar's first phrase and the State block's Lead (recommended; the other wording is on R4_HeldPicks)
def FIRST_B(count=1): return n(count, 'change', 'changes') + ' held'               # the other wording, for Mark's pick
LINE_ONE = 'Nothing is lost. It shows once you save or cancel your draft.'
LINE_MANY = 'Nothing is lost. Each shows once you save or cancel its draft.'
def LINE(count=1): return LINE_ONE if count == 1 else LINE_MANY
SECTION, SECTION_B = 'Not shown yet', 'Held by a draft'
HAPPENED = 'Changed on another device.'                                             # the first sentence of the approved notice (R4_Notices)
OPEN = 'Go to draft'                                                                # built and approved: Home's own link to a kept draft ("Draft open on this version · Go to draft", sketch 016)
BTN = 'Send now'                                                                    # approved (R4_Page): the block's one button in every state but Couldn't check
RESULT = p16.NOTHING                                                                # approved: "Nothing to send. Checked 14:02."
def SAID(count=1): return FIRST(count) + '.'
def NAME(count=1): return 'This device, ' + FIRST(count)
PEN = p16.UPDATED_PEN; UPDATED = p16.UPDATED; DRAFT_KEPT = 'Draft kept. Cancel discards it.'      # approved and built; not changed here
assert CAP['notice']['words'] == DRAFT_KEPT and CAP['landNotice'] == DRAFT_KEPT and '>' + OPEN + '</a>' in CAP['todayHomeMain']['html']
MARK = 'waiting'                                                                    # the ring, as "3 changes waiting" has it (recommended; needs attention is on R4_HeldPicks)
def ST(count=1, current=False): return (FIRST(count), MARK, None, current)
# The held records, named as To look at names a record (entryWords: "Recipe, version N", "Batch 12 Nov, Recipe", and a recipe by its name alone). Three kinds can be held after the
# narrowing (quick task 261218-ppi, the orchestrator's reading of "the very record the draft edits", 2026-12-18): a version, a batch, and a recipe, behind an Edit of its first version
# (that Save writes both the version and the recipe) or an open Rename form. The last two rows are one Edit draft holding both.
HELD = [('Standard Base, version 2', 'the Next version draft kept on it'), ('Batch 12 Nov, Pineapple', 'a correction to that batch, left open'), ('Olive Oil, version 1', 'an Edit kept on it'), ('Olive Oil', 'the same Edit: it saves the recipe too')]
# The order when more than one is true (decide-p17-bar-attention-or-offline; sketch 021 decision 15), with the new line in the recommended place and in the other.
ORDER_A = [('Sign in again', '· N waiting'), ('Update needed', '· N waiting'), ('Couldn\'t send, when changes wait<br>Couldn\'t check, when nothing waits', '· N waiting<br>none'), ('N things to look at', '· N waiting'),
           ('Offline', '· N waiting'), ('Sending', 'none'), ('N changes waiting', 'none'), ('<b>N changes not shown</b>', '<b>none</b>'), ('Up to date', 'none')]
ORDER_B = ORDER_A[:4] + [('<b>N changes not shown</b>', '<b>· N waiting</b>')] + ORDER_A[4:7] + ORDER_A[8:]

# ---- the markup, as the build writes it ---------------------------------------------------------------------------------------------------------------------------------------------
ITEM = re.compile(r'<a data-status="[^"]*"[^>]*>.*?</a>')
def built(html): return html.replace(' data-discover="true"', '')
# The capture's own item is the item this file writes. Reached by a press of the link, React sets aria-current after the other attributes; the order is the only difference.
assert status('Up to date', 'up-to-date') in built(CAP['head']['html']) and status('Up to date', 'up-to-date', current=True) in built(CAP['narrow']['600']['head']['html'])
assert status('Up to date', 'up-to-date') in built(CAP['deviceHead']['html']).replace(' aria-current="page"', '') and ' aria-current="page"' in CAP['deviceHead']['html']
def head(st, src='head'):
    """The bar as captured (src: 'head' on Home, 'deviceHead' on This device, 'landHead' on the version's page), its status item swapped for the one drawn."""
    h = CAP[src]['html']; assert len(ITEM.findall(h)) == 1, src
    return ITEM.sub(lambda m: status(st[0], st[1], st[2] if len(st) > 2 else None, st[3] if len(st) > 3 else False), h)
def headn(st, w):
    h = CAP['narrow'][str(w)]['head']['html']; assert len(ITEM.findall(h)) == 1, w
    return ITEM.sub(lambda m: status(st[0], st[1], st[2] if len(st) > 2 else None, st[3] if len(st) > 3 else False), h)
def head724(st):
    """The bar as captured at 724, the narrowest with tools (Tools in place of Search, Import and Export; R4_Narrow), its item swapped and Update beside it, as R4_Narrow draws its tightest strip."""
    h = CAP['narrow']['724']['head']['html']; assert len(ITEM.findall(h)) == 1 and CAP['narrow']['724']['tools'] == ['This device, Up to date', 'Tools']
    return ITEM.sub(lambda m: status(st[0], st[1]) + p16.UPDATE(), h)
def strip724(st, key): return f'<div class="lb-win lb-win--n" style="width:724px" data-measure="{key}" data-w="724" data-strip=""><div class="asw724"><div class="shell">{head724(st)}</div></div></div>'
def win(head_html, main_html, h, key):
    return f'<div class="lb-win" style="height:{h}px" data-measure="{key}" data-w="1366"><div class="asw1366"><div class="shell">{head_html}<div class="shell__body">{main_html}</div></div></div></div>'
def strip(head_html, key): return f'<div class="lb-win" data-measure="{key}" data-w="1366" data-strip=""><div class="asw1366"><div class="shell">{head_html}</div></div></div>'
ANCHOR = '<div class="page-status-anchor"><p class="page-status" role="status" aria-live="polite"></p></div>'
def policy(): return '<p class="sc-body">' + link(p16.POLICY, '/privacy') + '</p>'
def device_main(blk, *sections, focus_title=False):
    """This device as built in Phase 17: the Page title, the State block, the sections that hold anything, the policy link. The Sign-in section (R4_Page) is Phase 18's."""
    return f'<main class="shell__main">{ANCHOR}{reading(h1(p16.PAGE_TITLE, focus_title), blk, *sections, policy())}</main>'
# The board's page, drawn with the built block's words, is the captured page, character for character.
assert device_main(state_block('up-to-date', 'Up to date', 'Nothing to send.', None, btn(BTN, 'outline'))) == built(CAP['deviceMain']['html'])
assert built(CAP['narrow']['600']['main']['html']) == built(CAP['deviceMain']['html'])
def block(count=1, focus=False, result=None, first=FIRST, mark=MARK): return state_block(mark, first(count), LINE(count), result, btn(BTN, 'outline'), focus)
def held_rows(rows): return entries(*[entry(what, HAPPENED, link(OPEN)) for what, _ in rows])
def held_section(rows, title=SECTION): return section(title, held_rows(rows))
def look_section(rows): return section('To look at', p16.entry_rows(rows))
def alone(html, key, w=640): return f'<div class="asw1366"><div style="width:{w}px" data-measure="{key}">{html}</div></div>'
def bcell(tag, html, key, say=None): return cell(tag, alone(html, key), say, 'lb-stage--frame')
def notice_main(src, words):
    m = CAP[src]['html']; old = CAP['notice']['html']; assert m.count(old) == 1
    return m.replace(old, f'<p class="page-status" role="status" aria-live="polite">{words}</p>')

def met():
    """The window width from which the line stands the wanted 20 clear of the wordmark group beside Update and Tools, from the measured room at 724 (the bar's room grows 1 for 1 with the window)."""
    out = []
    for eng in ('webkit', 'chromium'):
        c = PM.get(eng, {}).get('hw724', {}).get('clear')
        if c is None: return 'not yet measured'
        out.append(724 + max(0, -int(-(20 - c) // 1)))
    return str(out[0]) if out[0] == out[1] else f'{out[0]} ({out[1]} in Chrome)'
def SUB(what):
    return (f'Drawn 2026-12-18 (Phase 17). {what} Not approved. Mark\'s answer of 2026-12-18 (decide-sync-change-held-behind-kept-draft): "Hold only a change to the very record the draft edits, '
            'let new batches and a rename in at once, and when something is held say so in the bar and on This device (Sid draws it)." His decision of 2026-12-16 stands over it: a device never reads '
            '"Up to date" when it cannot say its copy is current, and a device that knows it holds a change is such a device. '
            f'The pages are the build\'s own markup and CSS (a scratch build of main at {COMMIT} with the central store on, Playwright WebKit, 1366, coarse pointer); the new parts are the library\'s own pieces, '
            'with no new piece, class, token or mark. Purple words and frames are notes and are not in the app.')

def build_held():
    t = CAP['todayHeld']; assert len(t) == 1 and t[0]['key'] == 'versions:' + CAP['version'] and CAP['todayBar']['words'] == 'Up to date' and CAP['todaySaid'] == [] and CAP['todayBlock']['lead'] == 'Up to date'
    today = sec('Today, as built · not a target',
                'Two devices of one maker. On this one, Next version was opened on Standard Base, version 2, typed in and left, so a draft is kept. On the other, that same version was saved over and sent. '
                'This device then checked. Measured on the build: it holds the change back (one record, %s, held), its bar reads "%s", nothing is said aloud, no notice shows, and This device reads "%s" over "%s" with nothing listed. '
                'The version on this device is still the old one, and nothing on any page says so. A draft has no end date, so this can last for days.' % (t[0]['key'].replace(':', ' '), CAP['todayBar']['words'], CAP['todayBlock']['lead'], CAP['todayBlock']['line']),
                bleed(win(CAP['todayHead']['html'], CAP['todayHomeMain']['html'], 320, 'ht0')),
                cap('Home on the device that holds the change, as built (17-REVIEW.md WR-02). The bar reads "Up to date".'))
    bar = sec('In the bar · proposed',
              f'The same moment, with the line this board proposes. Wherever the bar would read "Up to date" while this device holds a change back, it reads "{FIRST()}" in its place: the count, in full, of records with a change held. '
              'The ring, the mark "3 changes waiting" has: something has not gone through yet, and nothing is wrong. One phrase, no second phrase. The item leads to This device, as in every state.',
              bleed(win(head(ST()), CAP['todayHomeMain']['html'], 340, 'hb1')), cap(f'Home · "{FIRST()}" · on every page, for as long as the draft is kept'),
              bleed(strip(head(ST(3)), 'hb3'), 28),
              cap(f'Three records held: "{FIRST(3)}". The approved "3 changes waiting" (R4_States) is the same mark for the other direction: changes saved here and not yet sent. When both hold, the bar says the waiting ones first; they send within moments, and the bar then says what is not shown.'))
    page = sec('On This device · proposed',
               'The page as built in Phase 17, with this state\'s State block and one new section. The block: the ring, the Lead, one line that says how it ends, and the block\'s one button, "Send now", outline, as under Up to date (a press checks; the change stays held). '
               f'Under it, "{SECTION}" lists each record with a change held, and each row\'s one link, Home\'s own "Go to draft", goes to the draft that holds it. No Clear: the row leaves by itself when the draft is saved or cancelled. The section is left out of the markup while nothing is held.',
               bleed(win(head(ST(current=True), 'deviceHead'), device_main(block(), held_section(HELD[:1]), focus_title=True), 500, 'hp1')),
               cap('One record held · the title has focus on arrival · the status item is current'),
               bleed(win(head(('3 things to look at', 'attention', None, True), 'deviceHead'), device_main(p16.sblock('look'), look_section(p16.ENTRIES[:3]), held_section(HELD[:4])), 1022, 'hp2'), 28),
               cap('With things to look at as well: the bar and the block say "3 things to look at", which comes first in the order, and the page says them all. To look at stands first, then Not shown yet, so the list the block speaks of is always the one right under it. '
                   'The three kinds of row: a version (a Next version draft is kept on it), a batch (a correction is left open on it), and a recipe. The last two rows are one Edit draft: an Edit of a first version saves the version and its recipe, so it holds both, and both rows lead to the same draft.'),
               '<div style="margin-top:36px"><span class="lb-opt">The State block alone</span></div>',
               row(bcell('The four rows above, once nothing is left to look at · the line for more than one', block(4), 'hk4', f'One count for each row. "{LINE_MANY}" With one held: "{LINE_ONE}" After a press of Send now the check runs, the approved Result line answers ("{RESULT}") and the hold stands.')))
    land = sec('Where "Go to draft" lands · as built',
               'The version\'s page, with the kept draft back in its pen and the build\'s own notice. This is the page as it stands today, captured; only the bar\'s line is new. Cancel, or either Save, ends the hold. '
               'What follows is approved and built (R4_Notices): the page shows the change and says "%s", or, when the Save changed the same record, a copy is kept and the page says so.' % UPDATED,
               bleed(win(head(ST(), 'landHead'), CAP['landMain']['html'], 500, 'hl1')), cap(f'Standard Base, version 2 · the draft restored · "{DRAFT_KEPT}" as built · the bar still says what is not shown'))
    pen = sec('The moment the change arrives, with the pen open',
              'The maker is typing in that same pen when the change comes in. The approved sentence is said, as today, and the bar now changes with it. R4_Notices draws this moment with the bar reading "Up to date"; if this board is approved, that frame is redrawn to match.',
              bleed(win(head(ST(), 'landHead'), notice_main('landMain', PEN), 500, 'hl2')), cap(f'"{PEN}" (approved) · the bar: "{FIRST()}"'))
    lk = ('3 things to look at', 'attention')
    narrow = sec('Under 724, and from 724 to 1099 · what the approved pieces carry',
                 'Nothing new is drawn for narrow windows. The frames below are checks, not targets: the approved header item (R4_Under724), the bar with Tools (R4_Narrow), the approved narrow State block (sketch 018 decision 47) and the built entry rows, holding this state\'s words. They carry it, with one shortfall of a few pixels at 724, measured below.',
                 gap(strip724(ST(3), 'hw724')) + cap(f'724 wide, the narrowest bar with tools, with Update offered · "{FIRST(3)}"'),
                 gap(strip724(lk, 'hw724l')) + cap('The same bar with the longest first phrase R4_Narrow fitted, "3 things to look at", for comparison (approved)'),
                 gap(stripn(678, headn(ST(3), 678), 'hn678', '')) + cap(f'678 wide · "{FIRST(3)}" in the header, at its right end'),
                 gap(stripn(375, headn(ST(3), 375), 'hn375', '')) + cap('375 wide · the narrowest window the 1366 iPad makes'),
                 row(cell('600 by 600 · This device, one record held', winn(600, 600, headn(ST(current=True), 600), f'<div class="shell__body">{device_main(block(), held_section(HELD[:1]))}</div>', 'hn600', tabs=CAP['narrow']['600']['tabs']['html']), None, 'lb-stage', 'padding:0')),
                 box('What carries, one shortfall and one limit', [
                     f'<b>The line is wider than the longest one the narrow boards were fitted to.</b> "{FIRST(3)}" is {both("hw724.status.w")} wide; "3 things to look at" is {both("hw724l.status.w")}.',
                     f'<b>At 724 with Update offered</b> it stands {both("hw724.clear", "%spx")} clear of the wordmark group, where 20 is wanted and "3 things to look at" has {both("hw724l.clear", "%spx")}. Nothing overlaps and nothing wraps (the item on one row: {both("hw724.sameRow")}; the gutter right of Tools {both("hw724.rightGutter", "%spx")}). The 20 is met once the window is {met()} wide, and at every width when Update is not offered. Proposed: leave it; no rule changes. The shorter wording on R4_HeldPicks does not have the shortfall.',
                     f'<b>Under 724</b> the item stays on the wordmark\'s row at 678 and at 375 ({both("hn375.clear", "%spx")} clear at 375; on one row: {both("hn375.sameRow")}). At 320 it stands under the wordmark, as "3 things to look at" does on R4_Under724.',
                     f'<b>This device under 724:</b> the block is as wide as its column with Send now {both("hn600.btnUnder")}, and the rows keep to the column. Measured at 600: the block {both("hn600.state")}, the list {both("hn600.listW", "%spx")} wide, nothing past the window ({both("hn600.overflow")}).',
                     '<b>One limit, as built:</b> under 724 a kept Next version or Edit draft cannot be finished; its page says "Finish it in a wider window." So in a narrow window "Go to draft" lands on that sentence, and the hold ends in a wider one. A batch draft can be saved or cancelled at any width.']))
    notes = sec('Notes', 'The words, what is said aloud, when it shows and ends, and what was measured.',
                tbox('The words (proposed; they ship with Mark\'s approval)', tbl(['Where', 'Words'], [
                    ['Bar, first phrase', f'"{FIRST()}", "{FIRST(3)}" · the count in full · mark: the ring (waiting)'],
                    ['Bar, second phrase', 'none'],
                    ['The link\'s name', f'"{NAME()}"'],
                    ['State block, Lead', f'"{FIRST()}", "{FIRST(3)}"'],
                    ['State block, line, one held', f'"{LINE_ONE}"'],
                    ['State block, line, more than one', f'"{LINE_MANY}"'],
                    ['Button', f'"{BTN}", outline (approved; nothing here waits to be sent)'],
                    ['Result line after a press', f'"{RESULT}" (approved)'],
                    ['Section', f'"{SECTION}"'],
                    ['A row', f'the record\'s name, as To look at names it · "{HAPPENED}" · link "{OPEN}" · no Clear'],
                    ['Said aloud', f'"{SAID()}"']])),
                box('Said aloud (the existing announcer, polite; R4_States)', [
                    f'<b>The bar\'s words, once, when they become it:</b> "{SAID()}" Said again only when the words change ("{SAID(2)}"). Not again while it stands, on any page, after a reload or a reopening.',
                    f'<b>With the pen open on that record,</b> the page notice says the approved sentence ("{PEN}") and the bar\'s line is said too: two polite lines, as when a copy is kept (R4_Notices).',
                    f'<b>When the hold ends,</b> the record\'s page says "{UPDATED}" (approved). "Up to date." is not said on top of it: this line is not needs attention, and Up to date is said only after Offline, needs attention or a wait the maker could see (R4_States). After a Save the bar goes through "1 change waiting" as after any save.',
                    'On This device, after a press, focus moves to the Lead and the Result line is said, as approved. A row that leaves while it has focus hands focus to the Lead, the library\'s rule for an entry that goes.']),
                box('When it shows, and when it ends', [
                    '<b>Shows</b> from the run that pulls the change, on every page, while this device keeps a change to a record back because a draft or an open pen is on that very record. A Next version or Record batch draft holds its version; a correction holds its batch; an Edit of a first version saves the version and its recipe, so it holds both. Not held: a new batch, a change to another batch, and a rename of a recipe with no Edit and no Rename form on it.',
                    '<b>Stands</b> across reloads and reopening, for as long as the draft is kept. The device already stores what it holds, so the line can be told from the store at opening and never passes through "Up to date".',
                    '<b>Ends</b> with Save or Cancel on that draft, and only then. Send now does not end it.',
                    '<b>In the order</b> (recommended, and drawn here) it takes Up to date\'s place and nothing else\'s: every other line wins over it, and the page under the bar says them all. The other answer and the table are on R4_HeldPicks.',
                    '<b>The count</b> is records, one for each row: a record changed three times on the other device is one, and an Edit whose version and recipe both changed is two, two rows with the same link.',
                    '<b>The rows</b> name each record as To look at names one: a version ("Standard Base, version 2"), a batch ("Batch 12 Nov, Pineapple"), a recipe by the name this device still shows ("Olive Oil"). The recipe row follows from the reading of "the very record the draft edits" that is being built now (quick task 261218-ppi); Mark has not been asked about that reading separately.',
                    f'<b>An open Rename form</b> holds its recipe while it is open, and keeps no draft. Proposed: the same rule, no exception. If a change to that recipe arrives meanwhile, the page says the approved sentence, as today, and the bar reads "{FIRST()}", said once, until Save or Cancel closes the form. The maker is on that recipe\'s page throughout; This device can show the row only from a second window, and its link leads to the recipe\'s page. An open pen with nothing typed is the same: no draft, and the hold ends when the pen closes.']),
                box('Measured (the board as a plain page with the stylesheet inlined, 1366, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'Today, on the build of %s (WebKit, two devices, the local dev entry): after the check the device held %s (rev %s), asked "%s", and its bar read "%s"; the polite region said nothing; This device read "%s", "%s", with %s rows.' % (COMMIT, t[0]['key'], t[0]['rev'], CAP['todayAsked'][0].split('?')[0], CAP['todayBar']['words'], CAP['todayBlock']['lead'], CAP['todayBlock']['line'], CAP['todayBlock']['entries']),
                    'The item "%s": %s at x %s; "%s": %s; the approved "3 things to look at" is 182.2 (178.3 in Chrome) and the longest line 258.3 (254). Search, Import and Export at %s (%s).' % (FIRST(), both('hb1.status.wh'), both('hb1.status.x'), FIRST(3), both('hb3.status.wh'), both('hb1.toolsX'), both('toolsSame')),
                    'The State block %s, %s under the Page title, its line in %s line(s), "%s" %s; with four held %s (%s line(s)).' % (both('hp1.state'), both('hp1.titleGap', '%spx'), both('hp1.lines'), BTN, both('hp1.button'), both('hk4.state'), both('hk4.lines')),
                    'The section: its title %s under the block; a row %s; the link "%s" %s. The landing page\'s notice %s, %s above the window\'s foot (as built: 256.5 by 50, 20).' % (both('hp1.sectionGap', '%spx'), both('hp1.entry'), OPEN, both('hp1.entryLink'), both('hl1.notice'), both('hl1.noticeFoot', '%spx')),
                    'Not verified: nothing on the iPad or any device; the new line, block and section are not built; no screen reader run; the Tab order was read from the markup (the bar\'s stops, Send now, Go to draft per row, the policy link), not walked.']))
    return board('A change held behind a draft', SUB('For Mark\'s look: what the bar and This device say while a change from another device is held behind a draft, and the way from there to the draft. Drawn with the recommended answer to each of three picks, which are on the board beside this one (R4_HeldPicks).'), today, bar, page, land, pen, narrow, notes)

def build_picks():
    own = sec('1 · A state of its own, or counted in "N things to look at" (decide-held-change-own-state-or-look-at)',
              'The first choice settles the other two. Either a held change has its own line in the bar and its own section on This device, as R4_Held draws it; or it is one more thing to look at.',
              opt('A · A state of its own, as drawn on R4_Held', True),
              bleed(strip(head(ST()), 'pa1'), 12), cap(f'The bar: "{FIRST()}"'),
              row(cell('This device', alone(block() + held_section(HELD[:1]), 'pa2'), None, 'lb-stage--frame')),
              opt('B · Counted in "N things to look at"', top=36),
              bleed(strip(head(('1 thing to look at', 'attention')), 'pb1'), 12), cap('The bar: the approved phrase, needs attention (the exclamation mark and the 1px ink outline). No new phrase and no new place in the order.'),
              row(cell('This device', alone(state_block('attention', '1 thing to look at', 'Nothing is lost. Each is listed below.', None, btn(BTN, 'outline')) + section('To look at', entries(entry(HELD[0][0], 'Changed on another device. It shows once you save or cancel your draft.', link(OPEN)))), 'pb2'), 'The approved block; the row joins To look at with its own sentence, "Go to draft" and no Clear.', 'lb-stage--frame')),
              box('A or B', [
                  '<b>A, recommended.</b> To look at is a list of things that happened and are over: each has Clear, which puts the notice away. A held change is a state that is still true, and it ends by what the maker does to the draft, not by Clear. A keeps the two apart, and keeps needs attention for things that went wrong: nothing has gone wrong here, the maker left a draft.',
                  '<b>B</b> is less to build: no new phrase, no new place in the order, no new section. Its costs: a row in To look at with no Clear, beside rows that all have one; the ink outline and the exclamation mark in the bar for as long as a draft is kept, which can be days; and "1 thing to look at" for something there is nothing to look at, only a draft to finish.',
                  'With B, picks 2 and 3 fall away: the words are the row\'s sentence above, and the place is "N things to look at"\'s.']))
    words = sec('2 · The words (decide-held-change-words)',
                'What the bar and the Lead call it. The count is in full either way; the State block\'s line and the link are the same.',
                opt('A · "N changes not shown"', True),
                bleed(strip(head(ST(3)), 'wa1'), 12),
                row(cell(f'The block and the section · "{SECTION}"', alone(block(3) + held_section(HELD[:1]), 'wa2'), None, 'lb-stage--frame')),
                opt('B · "N changes held"', top=36),
                bleed(strip(head((FIRST_B(3), MARK)), 'wb1'), 12),
                row(cell(f'The block and the section · "{SECTION_B}"', alone(block(3, first=FIRST_B) + held_section(HELD[:1], SECTION_B), 'wb2'), None, 'lb-stage--frame')),
                box('A or B', [
                    '<b>A, recommended.</b> It says what the maker would see: there is a change, and this device is not showing it. It pairs with the approved sentence under the pen, "the change shows once you save or cancel", and with "3 changes waiting" for the other direction.',
                    '<b>B</b> is shorter, and is the word the plans and the review use. "Held" does not say by what or from whom; on its own in the bar it reads as if something is stuck.',
                    f'<b>Measured:</b> "{FIRST(3)}" is {both("wa1.status.w")} wide and "{FIRST_B(3)}" {both("wb1.status.w")}; the longest first phrase the narrow bars were fitted to, "3 things to look at", is 182.2 (178.3 in Chrome). So A is wider than that one and B is not. A\'s cost, measured on R4_Held: at 724 with Update offered it stands {both("hw724.clear", "%spx")} clear of the wordmark group where 20 is wanted, until the window is {met()} wide. Nothing overlaps or wraps.']))
    at = ('1 change not shown', 'attention')
    place = sec('3 · Its place in the order, and its mark (decide-held-change-place-in-order)',
                'The approved order, first to last, is Sign in again, Update needed, Couldn\'t send or Couldn\'t check, N things to look at, Offline, Sending, N changes waiting, Up to date (decide-p17-bar-attention-or-offline; sketch 021 decision 15). Where the new line stands is not decided. The mark goes with the place: a line above Offline is needs attention.',
                opt('A · In Up to date\'s place: last but one, the ring', True),
                bleed(strip(head(ST()), 'oa1'), 12),
                tbl(['', 'First phrase', 'Second phrase'], [[str(i), w, s] for i, (w, s) in enumerate(ORDER_A, 1)]),
                opt('B · With needs attention: after "N things to look at", before Offline', top=36),
                bleed(strip(head(at), 'ob1'), 12), bleed(strip(head(('1 change not shown', 'attention', '3 waiting')), 'ob2'), 20), cap('The exclamation mark and the ink outline, and the waiting count as a second phrase when changes wait.'),
                row(cell('The block under B', alone(block(mark='attention'), 'ob3'), 'The same words under the exclamation mark.', 'lb-stage--frame')),
                tbl(['', 'First phrase', 'Second phrase'], [[str(i), w, s] for i, (w, s) in enumerate(ORDER_B, 1)]),
                box('A or B', [
                    '<b>A, recommended.</b> One rule, and it is the one Mark\'s decision of 2026-12-16 asks for: where the bar would say "Up to date" and the device holds a change back, it says so. Nothing else in the order moves, and no approved line is ever hidden by it. It is calm: the ring, no outline, for a state the maker made by leaving a draft.',
                    '<b>B</b> shows it over Offline, Sending and N changes waiting, and marks it as needing the maker. That is true in one sense, since only the maker can end it. Its cost is the ink outline in the bar for days over a draft kept on purpose, and "Up to date." said aloud when it ends, on top of the page\'s "Updated from another device."',
                    'Either way the page under the bar says everything that is true, and the section lists each record.']))
    return board('A change held behind a draft: three picks', SUB('For Mark\'s three picks: the choices the drawing on R4_Held leaves open. Each option is drawn; the recommended one is the one R4_Held draws. Once he answers, R4_Held is redrawn with the answers only and this board goes.'), own, words, place)

TITLES = {'R4_Held': 'v2.1 round 4 · E1 · A change held behind a draft: the bar and This device · 1366 (for Mark\'s look)',
          'R4_HeldPicks': 'v2.1 round 4 · E2 · A change held behind a draft: three picks · 1366 (for Mark\'s picks)'}
BUILD = (('R4_Held', build_held), ('R4_HeldPicks', build_picks))
assert all(len(t) < 120 for t in TITLES.values()), [len(t) for t in TITLES.values()]
NOTE_ADD = ' Fifth row, 2026-12-18, not approved: a change from another device held behind a draft, the bar\'s line and This device (E1), with three picks (E2); Phase 17\'s.'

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
        raw = open(sys.argv[1]).read(); cv = json.loads(raw); sizes = build_boards(out); B = cv['boards']; mine = [k + '.dc.html' for k, _ in BUILD]
        page = next(p['id'] for p in cv['pages'] if p['name'] == PAGE_NAME)
        on = [b for k, b in B.items() if b.get('page') == page and k not in mine]
        # A board already placed keeps its place (Mark may have moved it); a new one stands 900 under the page's lowest board, from the page's left edge, 240 apart.
        x, y = min(b['x'] for b in on), max(b['y'] + b['h'] for b in on) + 900
        for key, _ in BUILD:
            fn = key + '.dc.html'; w, h = sizes[key]
            B[fn] = {**dict(page=page, x=x, y=y), **B.get(fn, {}), 'w': w, 'h': h, 'title': TITLES[key]}
            if fn not in cv['order']: cv['order'].append(fn)
            x += w + 240
        t = cv['notes']['r4-title']
        if NOTE_ADD.strip() not in t['text']: t['text'] += NOTE_ADD
        json.dump(cv, open(out + '/project/canvas.json', 'w'), indent=1 if raw.startswith('{\n "') else None, ensure_ascii=False); print(page, {k: B[k + '.dc.html'] for k, _ in BUILD})
