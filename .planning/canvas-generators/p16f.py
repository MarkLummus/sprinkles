# Sid, 2026-12-16 (Phase 17, on hold after wave 1; 17-HOLD.md). One board on the canvas page "v2.1 round 4: sync in the bar", in a fourth row.
# APPROVED by Mark 2026-12-16 on look-p17-couldnt-check-board (Done, no note), with his two picks of the same day: decide-p17-couldnt-check-button, check-now (the button under
# Couldn't check reads "Check now", filled; not Sid's recommendation, which was "Send now"; every other state keeps "Send now") and decide-p17-failed-check-after-reopen, stands
# (Couldn't check stands across the automatic tries and across a reload or reopening, until a check goes through). Sketch 021 decisions 15 to 17. Redrawn the same day with the
# decided answer only: the cell that drew "Send now" under Couldn't check is gone, the page and every block of this state draw "Check now", and the note on the state standing
# is stated as decided. No word Mark approved changed.
#   R4_CheckFailed   A run that failed with nothing waiting. Mark decided on 2026-12-16 that a sync run which cannot establish that the device's copy is current never reports
#                    success, so the bar and This device never read "Up to date" after a failed check. The approved boards (R4_States, R4_Page) draw no state for it: the plans
#                    let it fall through to "Up to date" (17-02, K09; 17-08's stuck page). This board draws it: "Couldn't check" in the bar, its State block on This device,
#                    what is said aloud, where it stands in the order, and the button's words (Mark's pick, "Check now"). 1366 only; no phone board.
# As built: drawn over p16e-capture.json (a scratch build of main at 7f52da88 with the central store on, WebKit, coarse). No stylesheet, no shell file and no library component
# has changed on main since that commit except StatePanel.jsx's comment (git diff 7f52da88 HEAD -- app/src, checked 2026-12-16 after wave 1 merged), so no new capture was taken.
# The status item is written as BarStatusItem.jsx writes it (p16e.status); the State block, the Reading layout, the section and the entry rows as p16.py writes them.
#   python3 p16f.py measure <out> ; node p16f-measure.mjs <out> [shots] ; python3 p16f.py <canvas.json read from the artifact root> <out>
# The index step places the board 900 under the page's lowest board, at the page's left edge, and adds one sentence to the page's title note. p16e.py's index step rewrites that
# note whole, so run this file after it.
# The index step also swaps the sentence it added while the board was not approved for the approved one.
# Snapshotted as served by snapshot021.py into .planning/sketches/021-sync-in-the-bar/couldnt-check.html.
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import p15, p16, p16e, printstart
from cssscope import TOK, resolve_media
CAP = p16e.CAP
PM = json.load(open(HERE + '/p16f-measure.json')) if os.path.exists(HERE + '/p16f-measure.json') else {}
CAP_H = 8000
COMMIT = CAP.get('commit')
PAGE_NAME = p16.PAGE_NAME
KEY = 'R4_CheckFailed'
sec, box, cell, row, board = p15.sec, p15.box, p15.cell, p15.row, p15.board
cap, tbox, tbl, btn, h1, state_block, reading, bleed = p16.cap, p16.tbox, p16.tbl, p16.btn, p16.h1, p16.state_block, p16.reading, p16.bleed
status = p16e.status

NOTE7 = '''
.asw1366 .shell{min-height:0}
.asw1366 .shell__head{position:static}
'''
def css():
    fonts = ''.join(re.findall(r'@font-face\{[^}]*\}', CAP['css']['text'].replace('url(/fonts/caveat-regular.woff2)', 'url(%s)' % p15.CAVEAT_BLOB)))
    return resolve_media(TOK, 1366, True) + fonts + p16e.app_css_at(1366, '.asw1366') + p15.NOTE + p16.NOTE4 + NOTE7 + '[hidden]{display:none !important}'
def pm(path, fmt='%s', eng='webkit'):
    v = PM.get(eng, {})
    for k in path.split('.'): v = v.get(k, {}) if isinstance(v, dict) else {}
    return 'not yet measured' if v in ({}, None) else fmt % (tuple(v) if isinstance(v, list) else v)
def both(path, fmt='%s'):
    w, c = pm(path, fmt, 'webkit'), pm(path, fmt, 'chromium')
    return w if w == c or c == 'not yet measured' else f'{w} ({c} in Chrome)'

# ---- the words. Mark's approval of the board approves the words on it, and those are the words that ship. -----------------------------------------------------------------------------
FIRST = 'Couldn\'t check'                       # the bar's first phrase; no second phrase (the second phrase is only ever the waiting count, and nothing waits)
LEAD = 'Couldn\'t check for changes'            # the State block's Lead, as "Couldn't send" reads "Couldn't send 3 changes" on the page
LINE = 'Sprinkles will try again. Changes from other devices may not be here yet.'
LAST_TODAY, LAST_DAY = 'Last checked 13:40.', 'Last checked 12 Dec.'     # the last check that went through: its time today, its day and month on an earlier day
BTN, BTN_ELSE = 'Check now', 'Send now'         # Mark's pick, 2026-12-16 (decide-p17-couldnt-check-button): "Check now" under Couldn't check; every other state keeps "Send now"
SAID = 'Couldn\'t check.'
NAME = 'This device, Couldn\'t check'
ST = (FIRST, 'attention')
SEND = ('Couldn\'t send', 'attention', '3 waiting')
ORDER = [('Sign in again', '· N waiting'), ('Update needed', '· N waiting'),
         ('Couldn\'t send, when changes wait<br><b>Couldn\'t check, when nothing waits</b>', '· N waiting<br>none'),
         ('N things to look at', '· N waiting'), ('Offline', '· N waiting'), ('Sending', 'none'), ('N changes waiting', 'none'), ('Up to date', 'none')]

# ---- the markup, as the build writes it ---------------------------------------------------------------------------------------------------------------------------------------------
TOOLS = '<div class="shell__tools">'
def head(st=None, src='head', current=False):
    """The bar as captured at 1366 (src 'head' on Home, 'deviceHead' on This device), with the status item first in its tools."""
    h = CAP[src]['html']; i = h.index(TOOLS) + len(TOOLS)
    s = status(st[0], st[1], st[2] if len(st) > 2 else None, current) if st else ''
    return h[:i] + s + h[i:]
def win(head_html, main_html, h, key): return p16e.win1366(head_html, main_html, h, key)
def strip(head_html, key): return f'<div class="lb-win" data-measure="{key}" data-w="1366" data-strip=""><div class="asw1366"><div class="shell">{head_html}</div></div></div>'
ANCHOR = '<div class="page-status-anchor"><p class="page-status" role="status" aria-live="polite"></p></div>'
assert CAP['deviceMain']['html'].startswith('<main class="shell__main">' + ANCHOR + '<div class="sc-read sc-read--undated">')      # the built page's own frame
def block(last=LAST_TODAY, words=BTN, focus=False, variant='filled'):
    return state_block('attention', LEAD, LINE + (' ' + last if last else ''), None, btn(words, variant), focus)
def device_main(blk, looks=None, focus_title=False):
    """This device as R4_Page draws it (the Page title, the State block, To look at when it holds anything, the Sign-in section, the policy link), inside the built page's frame."""
    parts = [h1(p16.PAGE_TITLE, focus_title), blk]
    if looks: parts.append(p16.section('To look at', p16.entry_rows(looks)))
    parts += [p16.signin_closed(), p16.policy_p()]
    return f'<div class="shell__body"><main class="shell__main">{ANCHOR}{reading(*parts)}</main></div>'
def alone(blk, key): return f'<div class="asw1366"><div style="width:640px" data-measure="{key}">{blk}</div></div>'
def bcell(tag, blk, key, say=None): return cell(tag, alone(blk, key), say, 'lb-stage--frame')

def SUB():
    return ('Drawn 2026-12-16 (Phase 17). Approved by Mark 2026-12-16 (look-p17-couldnt-check-board, Done with no note), and redrawn that day with his two picks only: '
            f'the button reads "{BTN}" (decide-p17-couldnt-check-button), and Couldn\'t check stands until a check goes through (decide-p17-failed-check-after-reopen). '
            'Mark\'s decision of that day: a sync run that cannot establish that this device\'s copy is current never reports success, '
            'so the bar and This device never read "Up to date" after a failed check. The approved boards draw no state for a run that failed with nothing waiting (R4_States, R4_Page); this is that state. '
            f'1366 only. The pages are the build\'s own markup and CSS (a scratch build of main at {COMMIT} with the central store on, Playwright WebKit, coarse pointer; '
            'no stylesheet or library piece has changed on main since); the new parts are the library\'s own pieces. Purple words and frames are notes and are not in the app.')

def build():
    bar = sec('In the bar',
              'On Home at 1366. The last run could not read the central copy, for a reason other than the connection, the sign-in or an older Sprinkles, and nothing waits on this device. '
              'The Bar status item as approved, in needs attention: the exclamation mark and the 1px ink outline. One phrase; there is no second phrase.',
              bleed(win(head(ST), p16e.home_main(CAP), 420, 'fc1')), cap(f'Home · "{FIRST}" · the item leads to This device, as in every state'),
              bleed(strip(head(SEND), 'fc2'), 28),
              cap('For comparison, approved (R4_States): the same failed run with changes waiting, "Couldn\'t send · 3 waiting". The two never hold together: with anything waiting the bar says Couldn\'t send, with nothing waiting it says Couldn\'t check. A save while the check is failing moves the bar from one to the other.'))
    page = sec('On This device',
               'The page as R4_Page draws it, with this state\'s State block: the exclamation mark, the Lead, one line, and the block\'s one button, filled, as it is filled when a send failed. The status item is current. '
               'The Sign-in section is Phase 18\'s, as on R4_Page.',
               bleed(win(head(ST, 'deviceHead', True), device_main(block(), focus_title=True), 520, 'fp1')),
               cap('Nothing waiting, the last check failed · the title has focus on arrival'),
               bleed(win(head(ST, 'deviceHead', True), device_main(block(), p16.ENTRIES[:2]), 800, 'fp2'), 28),
               cap('With things to look at as well: the bar and the block say the failed check, and To look at lists each entry under it, as approved. The page says them all.'),
               '<div style="margin-top:36px"><span class="lb-opt">The State block alone</span></div>',
               row(cell('For comparison, approved (R4_Page): a send that failed, with changes waiting', alone(p16.sblock('failed'), 'fb0'), 'The other wording of the same failed run. Same mark, same first sentence. Its button keeps "Send now".', 'lb-stage--frame')),
               row(bcell('The last check went through today', block(), 'fb1', 'The time of the last check that went through, 24-hour, as "Last sent 14:02." is written. Here the last run that went through was at 13:40.')),
               row(bcell('The last check went through on an earlier day', block(LAST_DAY), 'fb2', 'Its day and month in place of the time (the form of "Batch 12 Nov"). A device that fails the same way on every run reads like this, and the date is what tells it from a one-off.')),
               row(bcell('No check on record', block(None), 'fb3', 'A device that has not checked since it got its copy: the last sentence is left out.')),
               '<div style="margin-top:36px"><span class="lb-opt">After a press</span></div>',
               row(bcell('It failed again · the Lead has focus', block(focus=True), 'fb4', 'No Result line: the Lead says it, as planned for Couldn\'t send. The block does not change.')),
               row(cell('It went through · approved (R4_Page, "Nothing waiting, pressed")', alone(p16.sblock('up', p16.NOTHING, True, 'Last sent 13:40.'), 'fb5'),
                        'The block is Up to date again, its button "Send now" as approved, and the Result line answers. Nothing new here.', 'lb-stage--frame')))
    pick = sec('The button\'s words · Mark\'s pick, 2026-12-16',
               f'The State block has one button. Here nothing waits to be sent, and a press tries the check again. Under Couldn\'t check it reads "{BTN}", filled.',
               row(cell(BTN, alone(block(), 'fbb'), 'The button says what the press does here.', 'lb-stage--frame')),
               box('Decided', [
                   f'<b>"{BTN}", filled.</b> Mark\'s pick of 2026-12-16 (decide-p17-couldnt-check-button). Not Sid\'s recommendation, which was "{BTN_ELSE}"; that cell is no longer drawn.',
                   f'<b>Under Couldn\'t check only.</b> Every other state keeps "{BTN_ELSE}" for the same press (R4_Page). So the button\'s words follow the state: a save while the check is failing turns the block to Couldn\'t send and its button to "{BTN_ELSE}"; a check that goes through turns it to Up to date and "{BTN_ELSE}".',
                   'The button is filled and the press runs the same sync run. Nothing else on the board changes.']))
    order = sec('When more than one is true',
                'The approved order (R4_States; decide-p17-bar-attention-or-offline), with the new phrase in it. One place, two wordings: a failed run is "Couldn\'t send" when changes wait and "Couldn\'t check" when none do.',
                tbl(['', 'First phrase', 'Second phrase'], [[str(n), w, s] for n, (w, s) in enumerate(ORDER, 1)]),
                box('Against Offline', [
                    '<b>Offline is said, as today.</b> With no connection a failed check cannot be known, as "Sign in again" and "Couldn\'t send" cannot (R4_States), so the bar says Offline. That is honest: Offline never says this device is up to date.',
                    'When the connection returns the device checks. If that check fails, the bar says "Couldn\'t check"; it does not pass through "Up to date" on the way.']),
                box('Against "N things to look at"', [
                    '<b>The failed check wins.</b> It takes Couldn\'t send\'s place, above "N things to look at". A failed run then stands in one place in the order whether or not a change happens to be waiting; below it, the bar would say "Couldn\'t send" over "1 thing to look at" but "1 thing to look at" over a failed check, for the same failure.',
                    'Nothing is hidden for good: both are needs attention (the same mark and outline), the item leads to This device either way, and the page lists every entry under the block (drawn above).',
                    '<b>Not sharing the line.</b> "Couldn\'t check · 1 to look at" would be a new kind of second phrase. The second phrase stays the waiting count and nothing else (R4_States).',
                    'This changes what the plans build today: with a failed check and one entry, the bar reads "1 thing to look at" (17-02, K09).']))
    notes = sec('Notes', 'The words, the three answers, what is said aloud, and what was measured.',
                tbox('The words (approved by Mark 2026-12-16; they ship)', tbl(['Where', 'Words'], [
                    ['Bar, first phrase', f'"{FIRST}" · mark: attention'],
                    ['Bar, second phrase', 'none'],
                    ['The link\'s name', f'"{NAME}"'],
                    ['State block, Lead', f'"{LEAD}"'],
                    ['State block, line', f'"{LINE} {LAST_TODAY}"'],
                    ['The line, last check on an earlier day', f'"{LINE} {LAST_DAY}"'],
                    ['The line, no check on record', f'"{LINE}"'],
                    ['Button', f'"{BTN}", filled (Mark\'s pick). Under Couldn\'t check only: every other state keeps "{BTN_ELSE}"'],
                    ['Result line', 'none after a press that fails again; "Nothing to send. Checked 14:02." when it goes through (approved)'],
                    ['Said aloud', f'"{SAID}"']])),
                box('The second phrase, and the time', [
                    '<b>The bar carries no second phrase and no time.</b> The second phrase is only ever the waiting count (R4_States), and in this state nothing waits. From 983 down the bar shows its first phrase only in any case.',
                    '<b>The page carries the time, and it is the last check that went through,</b> not the last send: "Last checked 13:40." "Up to date" carried "Last sent 14:02." because sending was what it reported. Here what is in doubt is how old this device\'s picture of the other devices is, and the last good check answers that.',
                    'On an earlier day the line gives the day and month and no time ("Last checked 12 Dec."), so an old check never reads as today\'s. The device already keeps this time (17-08, lastCheckedAt). "Last sent" under Up to date is not changed here.']),
                box('A one-off, or the same failure on every run (17-08: a pulled page this device cannot read)', [
                    '<b>The same words. Recommended: no second state.</b> The device cannot tell the maker anything more useful: in both cases Sprinkles tries again at the next event, nothing on this device is lost, and there is nothing for the maker to do but press the button or wait.',
                    'What tells them apart is the date. A one-off reads "Last checked 13:40." and is gone at the next run. A device stuck behind an unreadable page reads "Last checked 12 Dec." day after day, and the bar keeps "Couldn\'t check" the whole time, which is the plain truth: this device has not been able to check since then.',
                    'Different words would need the device to count failures or to name causes, and would promise a fix the maker cannot make. Whether the device may step past the bad item is its own open row (decide-sync-unreadable-pull-item) and is not drawn here.']),
                box('When it shows, when it ends, what is said aloud', [
                    '<b>Shows</b> when a run ends without having read the central copy, after its quick tries (D-13), with nothing waiting: the store answered with an error, the request was stopped, or a pulled page could not be read. Not for no connection (Offline), a sign-in that ran out (Sign in again) or an older Sprinkles (Update needed): those keep their own words.',
                    '<b>Ends</b> only when a check goes through (then "Up to date"), or when something higher in the order holds. <b>Decided by Mark 2026-12-16 (decide-p17-failed-check-after-reopen): it stands.</b> It stands through the tries in between, so the bar does not flicker to "Sending" and back, and it stands through a reload or a reopening: the device keeps the failed state, and does not go back to "Up to date" on its own.',
                    f'<b>Said aloud</b> (the existing announcer, polite): "{SAID}" once, when the bar\'s words become it, as every needs-attention phrase is. Not again while it stands, however many tries fail: the words have not changed. When a check next goes through, "Up to date." is said, since it follows needs attention (R4_States).',
                    'On the page, after a press that fails again, focus moves to the Lead, so its words are read. No Result line.']),
                box('Measured (the board as a plain page with the stylesheet inlined, 1366, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'The item "%s": %s at x %s; "Couldn\'t send · 3 waiting": %s. Search, Import and Export at %s in both (%s): the item grows to the left and the tools do not move.' % (FIRST, both('fc1.status.wh'), both('fc1.status.x'), both('fc2.status.wh'), both('fc1.toolsX'), both('toolsSame')),
                    'The State block %s, %s under the Page title; its line in %s line(s); the button "%s" %s. On an earlier day %s; with no check on record %s (its line in %s).' % (both('fp1.state'), both('fp1.titleGap', '%spx'), both('fp1.lines'), BTN, both('fp1.button'), both('fb2.state'), both('fb3.state'), both('fb3.lines')),
                    'For comparison, the approved Couldn\'t send block: %s, its line in %s line(s), its button "%s" %s. The built Update needed block is 640 by 121.2 (p16e-capture, the build of 7f52da88).' % (both('fb0.state'), both('fb0.lines'), BTN_ELSE, both('fb0.button')),
                    'Not verified: nothing on the iPad or any device; nothing is built (the sync run is not built yet); no screen reader run; the Tab order was read from the markup, not walked. Not drawn: any window under 724 (the item shows its first phrase there, as approved on R4_Under724) and the phone.']))
    return board('A check that failed with nothing waiting', SUB(), bar, page, pick, order, notes)

TITLE = 'v2.1 round 4 · D1 · A check that failed with nothing waiting: Couldn\'t check · 1366 (approved 2026-12-16)'
assert len(TITLE) < 120, len(TITLE)
NOTE_OLD = ' Fourth row, 2026-12-16, not approved: a check that failed with nothing waiting, "Couldn\'t check" (D1; Phase 17\'s).'      # the sentence while the board waited on Mark
NOTE_ADD = ' Fourth row, 2026-12-16, approved by Mark that day: a check that failed with nothing waiting, "Couldn\'t check", its button "Check now" (D1; Phase 17\'s).'

def build_board(out, plain=False):
    c = css(); b = build(); h = max(int(PM.get(e, {}).get('heights', {}).get(KEY, 3000)) for e in ('webkit', 'chromium'))
    if plain:
        c = c.replace(p15.CAVEAT_BLOB, p15.CAVEAT_LOCAL)
        open(f'{out}/measure-{KEY}.html', 'w').write(f'<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0}}{c}</style></head><body>{b}</body></html>')
    else:
        assert h <= CAP_H, h; open(f'{out}/project/{KEY}.dc.html', 'w').write(printstart.board(TITLE, b, 1366, h, c))
    return (1366, h)

if __name__ == '__main__':
    out = sys.argv[2]; os.makedirs(out + '/project', exist_ok=True)
    if sys.argv[1] == 'measure': print(build_board(out, plain=True))
    else:
        raw = open(sys.argv[1]).read(); cv = json.loads(raw); w, h = build_board(out); B = cv['boards']; fn = KEY + '.dc.html'
        page = next(p['id'] for p in cv['pages'] if p['name'] == PAGE_NAME)
        on = [b for k, b in B.items() if b.get('page') == page and k != fn]
        # A board already placed keeps its place (Mark may have moved it); a new one stands 900 under the page's lowest board, at the page's left edge.
        B[fn] = {**dict(page=page, x=min(b['x'] for b in on), y=max(b['y'] + b['h'] for b in on) + 900), **B.get(fn, {}), 'w': w, 'h': h, 'title': TITLE}
        if fn not in cv['order']: cv['order'].append(fn)
        t = cv['notes']['r4-title']; t['text'] = t['text'].replace(NOTE_OLD, '')
        if NOTE_ADD.strip() not in t['text']: t['text'] += NOTE_ADD
        json.dump(cv, open(out + '/project/canvas.json', 'w'), indent=1 if raw.startswith('{\n "') else None, ensure_ascii=False); print(page, B[fn])
