# Sid, 2026-12-13 (Phase 16, after the plan review: 16-REVIEWS.md "Consensus Summary"; Mark's answers of the same day, 16-CONTEXT D-11, D-12 and D-13). One board on the canvas
# page "v2.1 round 4: sync in the bar", 1366 only, beside the approved R4_Copy, which this file does not touch. NOT APPROVED: the new words are proposals until Mark's look.
#   R4_CopyMore   Three additions to Getting your copy, and one note:
#                 D-11  the policy read before the copy: /privacy as a device with no copy sees it (the panel's bar, a Back link to the panel, no Home Screen advice);
#                 D-12  "No connection": a device that holds no copy yet and has no connection when it opens (its own state, not a variant of Couldn't finish);
#                 D-13  "Sign in again": a device that has not finished its first copy and whose sign-in ran out, with Sign in;
#                 and where the reason shows when Update cannot go ahead, pressed on the Too old panel or on This device (review concern 8): the page notice, as R3_UpdateWhy.
# As built: p16-capture.json (the bar and the stylesheet, a scratch build of main at eebcbab1; app/ has not changed since) and p16d-capture.mjs (/privacy from the same build).
# The library pieces are p16.py's, in the markup the built components write.
#   node p16d-capture.mjs <dist> <commit> ; python3 p16d.py measure <out> ; node p16d-measure.mjs <out> ; python3 p16d.py <canvas.json read from the artifact root> <out>
# 2026-12-13, later: 16-CONTEXT D-14 (Mark's answer). Every bar that stands with a panel, and the policy page's bar, is drawn without Places and with the wordmark as plain text, in its
# built place (p16.head(places=False), p16.NOPLACES_CSS); R4_Copy is redrawn the same way by p16.py. The This device frame keeps Places: that device has its copy.
# Snapshotted by snapshot021.py into .planning/sketches/021-sync-in-the-bar/getting-your-copy-additions.html so Phase 16's plans can cite it; the look is still Mark's.
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import p16, p15, printstart
CAPD = json.load(open(HERE + '/p16d-capture.json'))
PM = json.load(open(HERE + '/p16d-measure.json')) if os.path.exists(HERE + '/p16d-measure.json') else {}
KEY = 'R4_CopyMore'
TITLE = 'v2.1 round 4 · A6 · Getting your copy: the policy first, no connection, signed out · 1366 (for Mark\'s look)'
assert len(TITLE) < 120
CAP_H = 8000
COMMIT = p16.COMMIT
sec, box, bleed, cap, tbl, tbox, window, btn, link, panel, head = p16.sec, p16.box, p16.bleed, p16.cap, p16.tbl, p16.tbox, p16.window, p16.btn, p16.link, p16.panel, p16.head

# ---- the words (proposed; Mark approves them on the look row). Reused where round 3 and round 4 already have them. -------------------------------------------------------------------
POLICY = p16.POLICY                                   # "Privacy and network policy", the panel's link, unchanged
BACK = 'Back'                                         # the policy page's Back link on a device with no copy (it reads "Home" once the copy is here)
# D-12. "No connection" is round 4's own phrase (R4_Page's Result line, R4_SignOut's warning); "Nothing was changed on this device." is Couldn't finish's sentence, word for word.
NC_T, NC_B, NC_GO, NC_SAY = 'No connection', 'Sprinkles needs a connection once, to get your copy. Nothing was changed on this device.', p16.STOP_GO, 'No connection.'
# D-13. "Sign in again" and "Your sign-in ran out." are R4_Page's (SIGN-04); "then your copy comes" is R4_Copy's (Too old); the button is R4_SignOut's panel button and D-13's word.
SI_T, SI_B, SI_GO, SI_SAY = 'Sign in again', 'Your sign-in ran out. Nothing was changed on this device. Sign in, then your copy comes.', 'Sign in', 'Sign in again.'
WHY = 'This version is open in another tab. Save or cancel it there before updating.'      # as built: UPDATE_REFUSED_STATUS, app/src/ui/Shell.jsx:58 (R3_UpdateWhy, approved)

def pm(path, fmt='%s', eng='webkit'):
    v = PM.get(eng, {})
    for k in path.split('.'): v = v.get(k, {}) if isinstance(v, dict) else {}
    return 'not yet measured' if v in ({}, None) else fmt % (tuple(v) if isinstance(v, list) else v)
def both(path, fmt='%s'):
    w, c = pm(path, fmt, 'webkit'), pm(path, fmt, 'chromium')
    return w if w == c or c == 'not yet measured' else f'{w} ({c} in Chrome)'

# ---- the pages ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
NOTICE = '<div class="page-status-anchor"><p class="page-status%s" role="status" aria-live="polite">%s</p></div>'
def panel_win(title, words, actions=None, upd=None, measure='', h=400, notice=None, count=None):
    """The State panel in the page's place under the panel's bar (R4_Copy's: the wordmark only, no Places, no tools; Update when a new build waits; D-14). The title has focus."""
    n = NOTICE % (' lb-new', notice) if notice else ''
    return window(head(upd=upd, tools=False, places=False), f'<main class="shell__main">{n}{panel(title, words, count, actions, True)}</main>', 0, h, measure)
def policy_main(focus=True):
    """/privacy as built (p16d-capture.json), with the one change a device with no copy needs: the Back link reads "Back" and leads to the panel. The capture is WebKit on the
    Mac, so it holds the storage line in its Safari state and no Home Screen advice, which is what this board proposes for a device with no copy on the iPad too."""
    m = CAPD['privacyMain']['html']; old = CAPD['back']['html']; assert old in m and '<span>Home</span>' in old and m.count(p15.DATE[0]) == 1
    m = m.replace(*p15.DATE)      # the page's date since 2026-12-23 (decide-policy-page-date)
    new = old.replace('<span>Home</span>', f'<span>{BACK}</span>').replace('class="sc-ring sc-link sc-link--back"', 'class="sc-ring sc-link sc-link--back lb-new"')
    m = m.replace(old, new, 1); t = '<h1 class="sc-h1" tabindex="-1">'; assert t in m
    return m.replace(t, f'<h1 class="sc-h1" tabindex="-1"{p15.FOCUS_ATTR}>', 1) if focus else m
def policy_win(scroll, h, measure, focus=True, upd=None):
    return window(head(upd=upd, tools=False, places=False), policy_main(focus), scroll, h, measure)
assert len(CAPD['blocks']) == 1 and CAPD['blocks'][0]['title'] == 'Kept on this device?' and 'Add Sprinkles to Home Screen' not in CAPD['privacyMain']['html']

def SUB():
    return ('Phase 16, drawn 2026-12-13 for Mark\'s look, after the plan review (16-REVIEWS.md) and his answers of that day (16-CONTEXT D-11, D-12, D-13; D-14, no Places while the panel stands, drawn into every bar here). Three additions to Getting your copy '
            '(R4_Copy, approved, redrawn that day for D-14 only) and one note. 1366 only. Not approved: the new words are proposals. The pages are the build\'s own markup and CSS (a scratch build of main at %s, '
            'Playwright WebKit, coarse pointer); the new parts are the library\'s own pieces. Purple words and frames are notes and are not in the app.' % COMMIT)

def build():
    d11 = sec('D-11 · The policy, read before the copy',
              'The panel\'s link "%s" opens the policy page, /privacy, on a device that has no copy yet. The page shows as built, under the same bar the panel stands under; the panel does not stand in its place. Its Back link reads "%s" and leads to the panel. Nothing in the panel changes: the link is drawn as R4_Copy draws it.' % (POLICY, BACK),
              bleed(panel_win(p16.COPY_T, p16.COPY_B, link(POLICY, '/privacy'), measure='copyA', count=p16.COPY_N)), cap('The panel as approved on R4_Copy, under its bar without Places (D-14). Its link is the library\'s Standalone link, to /privacy.'),
              bleed(policy_win(0, 1024, 'pol1'), 28), cap('The link pressed: the policy page, at its top. The bar is the panel\'s: the wordmark only, as plain text, with no Places (D-14), no status item, no Search, Import or Export. The Page title has focus (decision 30). Framed in purple: the one word that differs from the built page, "%s" where a device with its copy reads "Home".' % BACK),
              bleed(policy_win(max(0, CAPD['staysY'] - 24), 520, 'pol2', focus=False, upd='rest'), 28), cap('Further down, with a new build waiting: Update stands in the bar here as on the panel (round 3, D-05). "Kept on this device?" shows as built. The Home Screen advice is left out of the markup while the device has no copy (see the notes).'),
              box('How it behaves (proposed)', [
                  '<b>The way back.</b> The page\'s own Back link, the library\'s Back link at the head of the Reading layout, where "Home" stands today. It reads "%s" and goes to the address the panel stood on; opened straight at /privacy, to Home\'s address, where the panel stands. It is the one way back: the wordmark is plain text here (D-14). Back shows the panel in the state it has reached: Getting your copy, Ready, or one of the stops.' % BACK,
                  '<b>Why "%s" and not a name.</b> The library\'s Back link names where it goes, and here that is a panel whose title changes with its state (Getting your copy, Ready, Couldn\'t finish, No connection, Sign in again, Update needed). One word that is true in every state.' % BACK,
                  '<b>The bar (D-14, Mark\'s answer of 2026-12-13).</b> The panel\'s bar, as R4_Copy draws it and words it: "The bar holds the wordmark only", with Update when a new build waits. No Places, no status item and no tools until Start. The wordmark is plain text, not a link, and keeps its place: Places\' seat stays empty to its left, so nothing jumps when Places returns.',
                  '<b>Tab order on this page.</b> The bar has no stop of its own, and nothing takes the wordmark\'s place: Update when it is offered, then Back. The stops in the markup, with Update offered: %s.' % both('pol2.stops'),
                  '<b>The Home Screen advice is left out</b> while the device has no copy (in a Safari tab on the iPad or iPhone, where it shows once the copy is here). It was left out because its first step was Export, which this bar does not have. That step went on 2026-12-22, when Mark approved the advice\'s new words (sketch 020). It stays left out: this device gets its own copy first. The storage line "Kept on this device?" stays: it is about this browser, not the copy. Once the copy is here the page is as built.',
                  '<b>Every other word on the page is as built</b> (sketch 019 and sketch 020, approved). The date line does not change: no policy sentence changes.',
                  '<b>Reached from</b> Getting your copy, Couldn\'t finish, No connection and Sign in again, each of which carries the link. The page is part of the app Sprinkles keeps for use without a connection (Phase 15), so it opens with no connection too.']))
    d12 = sec('D-12 · No connection: a device that has no copy yet and cannot reach the central store',
              'A device that already holds records opens the new build for the first time with no connection. Its own state, not a variant of Couldn\'t finish: no copy was started, so nothing "couldn\'t finish". Same panel, same bar, same action as Couldn\'t finish. The line says what is needed and that nothing was changed; it does not say the old records can be opened, because they cannot (D-12).',
              bleed(panel_win(NC_T, NC_B, btn(NC_GO) + link(POLICY, '/privacy'), measure='nc')), cap('The title has focus, so "%s" is said. Try again starts the copy: with a connection the panel turns to Getting your copy; without one it stays as it is.' % NC_T),
              box('When it shows, and when Couldn\'t finish shows instead', [
                  '<b>No connection:</b> the device has no copy and the first request does not get through. Nothing was fetched. Also what Try again shows when pressed on Couldn\'t finish with the connection still down.',
                  '<b>Couldn\'t finish</b> (R4_Copy, unchanged): the copy began, and then the connection dropped or the copy could not be stored.',
                  'Either way nothing the device holds is changed or removed until a first copy succeeds (D-12). The line does not say "your recipes are safe": the copy, when it comes, takes the place of what the device held (decision 4), and Getting your copy says so.',
                  'A device that has never opened Sprinkles cannot reach this state: with no connection it has no app to open.']))
    d13 = sec('D-13 · Sign in again: the sign-in ran out before the first copy finished',
              'The central store answers that this device is not signed in. The panel names that and offers Sign in. No connection advice and no Try again: neither can work (D-13).',
              bleed(panel_win(SI_T, SI_B, btn(SI_GO) + link(POLICY, '/privacy'), measure='si')), cap('The title has focus, so "%s" is said. Sign in loads the page fresh from the network, so the sign-in page (Cloudflare\'s, not drawn) appears; back from it, the panel is Getting your copy.' % SI_T),
              box('How it behaves (proposed)', [
                  'Sign in does not reload from the copy of the app kept on the device: that would show this panel again. It asks the network for the page, and the sign-in answers.',
                  'Pressed with no connection, the panel turns to No connection and the page does not leave: a fresh load with no connection would show the browser\'s own error page.',
                  'The words are round 4\'s: "%s" is the bar\'s and This device\'s phrase for a sign-in that ran out (R4_States, R4_Page); "Your sign-in ran out." is R4_Page\'s; the button is the "Sign in" of R4_SignOut\'s panel, the word D-13 uses. On This device the button reads "Sign in again" (R4_Page): if Mark wants one word in both places, it is that one.' % SI_T,
                  'Not the same as "Signed out" (R4_SignOut): that panel follows a Sign out the maker chose, with a copy kept. Here nothing was chosen and there is no copy yet.']))
    why = sec('Update cannot go ahead, pressed on the Too old panel or on This device: where the reason shows',
              'Review concern 8. Settled already, so nothing new is drawn but the place: the reason is the page notice, at the foot of the window, in the words as built ("%s"), as R3_UpdateWhy drew it for the bar and R4_Notices words the rule ("A reason goes there, never in the bar"). The notice is the shell\'s, so it stands in the same place on every page and under the panel. Update in the bar and Update on the page are one action: pressed, both read "Updating"; refused, both read "Update" again and the notice says why once.' % WHY,
              bleed(panel_win(p16.OLD_T, p16.OLD_B, btn('Update'), upd='rest', measure='why1', h=520, notice=WHY)), cap('The Too old panel (R4_Copy) after its Update was pressed and could not go ahead. Framed in purple: the notice, in its built place.'),
              bleed(window(head(('Update needed', 'attention', None, True), 'rest'), p16.device_top(p16.BEHIND_A, btn('Update')).replace('<main class="shell__main">', '<main class="shell__main">' + NOTICE % (' lb-new', WHY), 1), 0, 520, 'why2'), 28),
              cap('This device (R4_Behind) after its Update was pressed and could not go ahead. The same notice, the same place.'),
              box('What the build has to hold to', [
                  'One reason, one place, whichever Update was pressed: the page notice, polite, 5 seconds, as built for the bar (quick-261208-06w). Never in the bar, never in the panel\'s line, never in the State block.',
                  'One Update: the bar\'s and the page\'s read "Update", "Updating" and "Update" again together. Today each caller of <code>useNewBuild()</code> keeps its own busy and refused (review concern 8), so the two would drift.',
                  'While a panel stands in the page\'s place no pen is open in that tab, so the refusal is not expected there; it is drawn so the place is known if it happens. Not verified: read from the code, not run.']))
    notes = sec('Notes', 'The words, what is said aloud, and what was measured.',
                tbox('The words (proposals until Mark\'s look; then they ship)', tbl(['', 'Title', 'Line', 'Action', 'Said aloud'], [
                    ['No connection (D-12)', NC_T, NC_B, f'{NC_GO}, link "{POLICY}"', f'"{NC_SAY}"'],
                    ['Signed out (D-13)', SI_T, SI_B, f'{SI_GO}, link "{POLICY}"', f'"{SI_SAY}"'],
                    ['The policy before the copy (D-11)', 'Privacy and network policy (as built)', 'as built, without the Home Screen advice', f'Back link "{BACK}"', 'the Page title, on arrival (focus)'],
                    ['Update refused (as built)', '—', WHY, '—', 'the notice, once (polite)']])),
                box('Said aloud', [
                    'Each state\'s title takes focus when the state shows, and the announcer says the title once, politely, as R4_Copy does for "Getting your copy." and "Couldn\'t finish.".',
                    'Back from the policy page the panel\'s title takes focus again, so its state is said.']),
                box('Made of the library only', [
                    'State panel (title, one line, actions), Button (Filled), Standalone link, Back link, Reading layout, Result line\'s Advice, the page notice as built. No new piece, no new token, no class of the page\'s own.']),
                box('Measured (the board as a plain page, 1366, coarse pointer; WebKit, Chrome in brackets where it differs)', [
                    'The panels: title %s, line %s; "%s" %s, the link %s to its right; the Sign in again line runs %s wide in %s line(s).' % (both('nc.h1'), both('nc.body'), NC_GO, both('nc.button'), both('nc.linkGap', '%spx'), both('si.bodyW', '%spx'), both('si.bodyLines')),
                    'The policy page under the panel\'s bar: the Back link %s at x %s, y %s under the bar\'s foot; as built with "Home" it is %s by %s. The Page title %s below it.' % (both('pol1.back'), both('pol1.backX'), both('pol1.backY'), round(CAPD['back']['w'], 1), round(CAPD['back']['h'], 1), both('pol1.backToTitle', '%spx')),
                    'The bar with its tools and Places left out: the lead group %s, the wordmark at x %s, y %s, where it stands with Places (x %s, y %s on the This device frame of this board); the bar %s tall; Update, when offered, at x %s.' % (both('pol1.lead'), both('pol1.brandX'), both('pol1.brandY'), both('why2.brandX'), both('why2.brandY'), both('pol1.barHeight'), both('pol2.updateX')),
                    'The refusal notice: %s under the panel and %s on This device, its foot %s above the window\'s.' % (both('why1.notice'), both('why2.notice'), both('why1.foot', '%spx')),
                    'Not verified: nothing on the iPad; no screen reader run; nothing is built, so no copy was fetched, no sign-in ran out and no Update was refused. The Tab order was read from the markup, not walked with a keyboard.']))
    return p15.board('Getting your copy: the policy first, no connection, signed out', SUB(), d11, d12, d13, why, notes)

def build_board(out, plain=False):
    c = p16.css() + p16.NOPLACES_CSS
    if plain: c = c.replace(p15.CAVEAT_BLOB, p15.CAVEAT_LOCAL)
    b = build(); h = max(int(PM.get(e, {}).get('heights', {}).get(KEY, 3000)) for e in ('webkit', 'chromium'))
    if plain: open(f'{out}/measure-{KEY}.html', 'w').write(f'<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0}}{c}</style></head><body>{b}</body></html>')
    else:
        assert h <= CAP_H, h; open(f'{out}/project/{KEY}.dc.html', 'w').write(printstart.board(TITLE, b, 1366, h, c))
    return (1366, h)

if __name__ == '__main__':
    out = sys.argv[2]; os.makedirs(out + '/project', exist_ok=True)
    if sys.argv[1] == 'measure': print(build_board(out, plain=True))
    else:
        cv = json.load(open(sys.argv[1])); w, h = build_board(out); B = cv['boards']; fn = KEY + '.dc.html'
        page = next(p['id'] for p in cv['pages'] if p['name'] == p16.PAGE_NAME)
        # A free spot: right of everything in the page's top row (Part A), 240 from the rightmost board that reaches into this board's height.
        row = [b for k, b in B.items() if b.get('page') == page and k != fn and b['y'] < h and b['y'] + b['h'] > 0]
        x = max(b['x'] + b['w'] for b in row) + 240 if row else 0
        B[fn] = {**dict(page=page, x=x, y=0), **B.get(fn, {}), 'w': w, 'h': h, 'title': TITLE}
        if fn not in cv['order']: cv['order'].append(fn)
        json.dump(cv, open(out + '/project/canvas.json', 'w'), indent=1, ensure_ascii=False); print(page, B[fn])
