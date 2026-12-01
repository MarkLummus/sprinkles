# Sid, 2026-11-30 (v2.1 design round 2, POLICY-01; 14-CONTEXT D-01 to D-05 and D-12 to D-15). Two boards on the canvas page "v2.1 round 2: policy page", 1366 only:
#   R2_Policy    the privacy and network policy page in the app shell, App look, made only of library pieces (Reading layout, Heading page and section, Body, Text link back),
#                with the wording drafted for Mark's approval (D-14), the questions the wording leaves him drawn side by side, and the notes (facts, library gaps, measures).
#   R2_HomeLink  Home as built, with the one new line at the foot of the recipe list (D-12): the library's Standalone Text link, and the link's states in place.
# Facts the wording states: .planning/notes/2026-11-30-p14-policy-facts.md (checked 2026-11-30). A fact not confirmed there is not in the wording (D-05, D-15).
# As built: policy-capture.mjs captures the shell bar, Home and the build's one stylesheet (library CSS included) from a scratch build of main, WebKit, 1366, coarse; this file draws
# with that stylesheet, media resolved for 1366 with a coarse pointer and scoped to .asb, so every piece is the build's own CSS, not a redrawing.
#   node policy-capture.mjs <dist> <commit> ; python3 policy.py measure <out> ; node policy-measure.mjs <out> <dist> ; python3 policy.py <canvas.json read from the artifact root> <out>
# Not yet approved: nothing is snapshotted into .planning/sketches/ until Mark approves (then a snapshot script, as for 018).
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from cssscope import TOK, resolve_media, scope_css, _block_end, _top_commas
import printstart
CAP = json.load(open(HERE + '/policy-capture.json'))
PM = json.load(open(HERE + '/policy-measure.json')) if os.path.exists(HERE + '/policy-measure.json') else {}
CAP_H = 8000
PAGE_NAME = 'v2.1 round 2: policy page'

# ---- the build's stylesheet, as the iPad gets it at 1366 ---------------------------------------------------------------------------------------------------------------------------------
def app_css():
    css = CAP['css']['text']
    for at in ('@font-face', '@page'):          # the hand's font is not on these boards (Home's lead carries no Next time in the seed); print rules are not the screen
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
    return scope_css(''.join(out), '.asb')

# ---- the board's own notes (not the app): purple words, hairline frames. As controls.py draws them. -----------------------------------------------------------------------------------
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
.lb-q{box-sizing:border-box;margin-top:28px;padding:16px 20px 20px;border:2px solid #7a2e8e;border-radius:8px;max-width:1270px}
.lb-q > h4{margin:0;font:700 16px/22px var(--face-grotesk);color:#7a2e8e}
.lb-q > p{margin:4px 0 0;max-width:1180px;font:400 13px/19px var(--face-grotesk);color:#141414}
.lb-margin{float:right;clear:right;box-sizing:border-box;width:400px;margin:2px 0 8px;padding:6px 10px;border-left:2px solid #7a2e8e;font:400 12px/16px var(--face-grotesk);color:#7a2e8e}
.lb-margin b{font-weight:700}
.asb .shell{min-height:0}
.asb .shell__head{position:static}
.asb .home__foot{margin:var(--gap-l) 0 0}
'''
# The one rule the Home board adds to the build: the wrapper of the new line, in home.css (Home keeps its own CSS, COMP-04; the link inside is the library's and takes no class or style).
NEW_HOME_RULE = '.home__foot {\n  margin: var(--gap-l) 0 0;\n}'

def board_css(): return resolve_media(TOK, 1366, True) + app_css() + NOTE + '[hidden]{display:none !important}'

# ---- the library's markup, as the built components write it (ReadingLayout.jsx, Heading.jsx, Body.jsx, TextLink.jsx) -----------------------------------------------------------------
BACKSVG = '<svg class="sc-back" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"></path></svg>'
def back(words, href='/'): return f'<a data-look="app" class="sc-ring sc-link sc-link--back" tabindex="0" href="{href}" data-discover="true">{BACKSVG}<span>{words}</span></a>'
def link(words, href, state=None, extra=''): s = f' data-state="{state}"' if state else ''; return f'<a data-look="app" class="sc-ring sc-link{extra}" tabindex="0" href="{href}" data-discover="true"{s}>{words}</a>'
def h1(words, focus=False): return f'<h1 class="sc-h1" tabindex="-1"{" data-state=focus" if focus else ""}>{words}</h1>'.replace('data-state=focus', 'data-state="focus"')
def h2(words): return f'<h2 class="sc-h2" tabindex="-1">{words}</h2>'
def body(words): return f'<p class="sc-body">{words}</p>'
def reading(back_html, title_html, date, children): return f'<div class="sc-read">{back_html}{title_html}<p class="sc-date">{date}</p>{children}</div>'
def margin(html): return f'<aside class="lb-margin">{html}</aside>'

# ---- the wording (D-14). Words that ship; Mark approves them in one look. Plain words, sentence case, no book vocabulary; the prose says "the hosting service" and only the removal
# steps name Cloudflare (D-04). Every fact is in the facts note; nothing unconfirmed is stated (D-05, D-15). Where a question for Mark changes a line, Q[...] holds each option's words.
TITLE = 'Privacy and network policy'
DATE = 'Changed 30 Nov 2026'
INTRO = 'Sprinkles keeps your recipes on this device. This page says what leaves it, where it goes, who can read it, and how to remove all of it.'
SENT = ('Opening Sprinkles fetches the app from its hosting service, as any website does. Beyond that, Sprinkles sends two things: your sign-in and your recipes. '
        'Your sign-in is your email and the one-time code emailed to you, so your email provider carries the code too. '
        'Your recipes, versions and batches, each batch with what you made and how it tasted, go to one central copy, so every device you sign in on has the same recipes.')
WHEN = 'A device sends your recipes only when you open Sprinkles, come back to it, come back online, save, or ask it to send. It never sends on a timer, and never while Sprinkles is closed.'
STAYS = 'Drafts, the files you export, and the lists Sprinkles comes with: ingredients, machines, styles, scales and problems. None of these is sent.'
KEPT = ('On each device, in the browser\'s own storage. Anyone who can unlock the device and open Sprinkles can read that copy. '
        'The central copy is kept in a database at the hosting service, which keeps its earlier states too: the database can be put back as it was at any time in the last 7 days. '
        'Signing in leaves a cookie in the browser that keeps you signed in for a month. It holds your email and when it runs out.')
WHO = ('You, on any device you have signed in on. Only emails on the sign-in list can sign in, and each person sees only their own records. '
       'The hosting service runs the computers that serve Sprinkles and hold the central copy, so everything sent passes through it, as with any host. '
       'It records each sign-in: your email, the time, the network address and country it came from, and whether it was let in. It keeps that record for 24 hours, and only you can read it.')
REMOVE_LEAD = 'Export first if you want to keep anything. Then do these three steps, in this order.'
STEP1 = '1. End the sign-in. In Cloudflare Zero Trust, go to Team &amp; Resources, then Users. Select your email and, from the Action menu, revoke its session. Every device is signed out at once.'
STEP3 = ('3. Clear each device. On the iPad and iPhone, open Settings, then Apps, Safari, Advanced, Website Data, and remove sprinkles.marklummus.com. '
         'On the Mac, in Safari, choose Safari, Settings, Privacy, Manage Website Data, select sprinkles.marklummus.com and click Remove. '
         'In another browser, remove the site\'s data in its settings. If Sprinkles is on a Home Screen, delete it there too.')
NEVER = 'No analytics, no advertising and no tracking. Sprinkles loads only its own files, so no fonts, scripts or anything else come from anywhere else. It sends nothing to an AI service.'
CHANGES = 'This page changes before Sprinkles sends anything it does not name here. The date at the top is the day it last changed.'

Q = {
    'day1': {
        'A': {'words': [], 'say': 'Recommended. No line is added. Every sentence on the page says what may leave the device and what never does, and none says "now", so the page is true on the first deploy, when only the sign-in leaves, and stays true once the central copy starts (Phases 16 and 17), with no edit. Cost: on the first deploy the page describes a central copy that does not exist yet.'},
        'B': {'words': ['The central copy is not turned on yet. Until it is, only your sign-in is sent.'], 'say': 'This line is added at the end of "What is sent". The page says exactly what happens on the first deploy. Cost: the line must come out when the central copy starts, a change to this page that Mark approves before that phase deploys.'},
    },
    'central': {
        'A': {'step': '2. Empty the central copy. In Cloudflare, go to the D1 SQL database page and select the Sprinkles database. Select Console, paste the command below, and select Execute. If there is no Sprinkles database, skip this step.',
              'after': 'The database keeps an earlier copy for 7 days. After that, it can no longer be put back.',
              'say': 'Keeps D-03 as decided: the 7-day earlier copy is confirmed for rows emptied out of the database (D1 Time Travel, Workers Free). Costs: the command names tables that exist only from Phase 16, so this step is not complete until then, and the page changes then; a pasted command is a command, which D-01 set aside; and a command line on the page is a piece the library lacks (monospace text).'},
        'B': {'step': '2. Delete the central copy. In Cloudflare, go to the D1 SQL database page and select the Sprinkles database. Select Settings, then Delete, and type the database\'s name to confirm. If there is no Sprinkles database, skip this step.',
              'after': 'The hosting service does not say how long it keeps a database after it is deleted.',
              'say': 'Recommended. Three clicks and a name, every one confirmed in Cloudflare\'s own steps; true from the first deploy, with no later change; no command (D-01). Cost: Cloudflare does not say whether its 7-day restore covers a deleted database, so the page cannot promise the 7-day line D-03 asked for, and says plainly that it does not know.'},
    },
    'list': {
        'A': {'words': 'After these steps, the hosting service still has your email, on its list of people who have signed in.',
              'say': 'Recommended. Cloudflare keeps a user record for every email that has signed in: "their user record will remain", even when the user is removed, and no way to delete it is described. The page says so where it matters, after removal.'},
        'B': {'words': None,
              'say': 'No line. The page says only what D-05 asked for: each sign-in is recorded for 24 hours and only you can read it. Cost: it leaves out a record that outlasts removal.'},
    },
}
REC = {'day1': 'A', 'central': 'B', 'list': 'A'}

def policy_children(choice=REC, notes=True):
    """The page's sections, in order, with the chosen option of each question. notes=False leaves out the purple margin notes (the measure compares the two)."""
    m = (lambda h: margin(h)) if notes else (lambda h: '')
    c = choice; ca = Q['central'][c['central']]
    lst = Q['list']['A']['words'] if c['list'] == 'A' else None
    after = ' '.join(x for x in (lst, ca['after'].replace('The hosting service does', 'It does') if lst else ca['after']) if x)
    return ''.join([
        body(INTRO),
        h2('What is sent'), m('<b>Question 1, option ' + c['day1'] + ' drawn.</b> The page names everything v2.1 sends, as limits: what may leave, and what never does.'), body(SENT), *(body(w) for w in Q['day1'][c['day1']]['words']),
        h2('When Sprinkles sends'), body(WHEN),
        h2('What stays on this device'), body(STAYS),
        h2('Where it is kept'), m('<b>Fact:</b> 7 days is D1 Time Travel on Workers Free; the month is D-06\'s session; the cookie holds the email and its end (Cloudflare\'s token claims).'), body(KEPT),
        h2('Who can read it'), m('<b>Fact:</b> each sign-in logs email, time, network address, country, and allowed or not; Access logs are kept 24 hours on the Zero Trust Free plan.'), body(WHO),
        h2('How to remove everything'),
        m('<b>Library gap.</b> A Reading layout puts no space between two Body paragraphs, so the lead and the three steps stand line under line. Drawn as the library builds it; nothing invented. <b>Question 2, option ' + c['central'] + ' drawn</b> in step 2. <b>Question 3, option ' + c['list'] + ' drawn</b> in the last line.'),
        body(REMOVE_LEAD), body(STEP1), body(ca['step']), body(STEP3), body(after) if after else '',
        h2('What Sprinkles never does'), body(NEVER),
        h2('Changes'), m('<b>The date</b> at the top becomes the day Mark approves these words.'), body(CHANGES),
    ])

def shell(main_inner):
    head = CAP['head']['html']; notice = '<div class="page-status-anchor"><p class="page-status" role="status" aria-live="polite"></p></div>'
    return f'<div class="asb"><div class="shell">{head}<main class="shell__main">{notice}{main_inner}</main></div></div>'

def policy_page(choice=REC, notes=True):
    return shell(reading(back('Home'), h1(TITLE, focus=True), DATE, policy_children(choice, notes)))

# ---- board helpers ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
def sec(title, desc, *parts): return f'<section class="lb-sec"><h3>{title}</h3><p>{desc}</p>{"".join(parts)}</section>'
def box(title, items): return f'<div class="lb-box"><h4>{title}</h4><ul>{"".join(f"<li>{i}</li>" for i in items)}</ul></div>'
def cell(tag, html, say=None, rec=False, stage='lb-stage--frame', style=''):
    f = '<b>recommended</b>' if rec else ''
    return f'<div class="lb-cell"><span class="lb-tag">{tag}{f}</span><div class="lb-stage {stage}" style="{style}">{html}</div>{f"<span class=lb-say>{say}</span>" if say else ""}</div>'
def row(*cells): return '<div class="lb-row">' + ''.join(cells) + '</div>'
def frag(*parts): return f'<div class="asb">{"".join(parts)}</div>'
def pm(path, fmt='%s', eng='webkit'):
    v = PM.get(eng, {})
    for k in path.split('.'): v = v.get(k, {}) if isinstance(v, dict) else {}
    return 'not yet measured' if v in ({}, None) else fmt % (tuple(v) if isinstance(v, list) else v)
def both(path, fmt='%s'):
    w, c = pm(path, fmt, 'webkit'), pm(path, fmt, 'chromium')
    return w if w == c or c == 'not yet measured' else f'{w} ({c} in Chrome)'

SUB1 = ('v2.1 design round 2, drawn 2026-11-30 for Mark\'s approval (POLICY-01; 14-CONTEXT D-12 to D-15). 1366 only. The words on the page are the words that ship (D-14). '
        'The page is made only of the control library\'s pieces (sketch 018): the Reading layout, the Back link, the Page title, a Section heading per question, Body text. Its CSS is the build\'s own, '
        'taken from a build of main at %s. Purple words are notes and are not in the app. Three questions for Mark are drawn below the page, each with its options side by side; the page shows the recommended option of each.' % CAP.get('commit'))
SUB2 = ('v2.1 design round 2, drawn 2026-11-30 for Mark\'s approval (D-12). 1366 only. Home as built (a build of main at %s, Playwright WebKit, coarse pointer, the seed\'s recipes), '
        'with one new line at the foot of the recipe list: the library\'s Standalone Text link to the policy page. Nothing else on Home changes. Purple words are notes and are not in the app.' % CAP.get('commit'))

def conform_says():
    out = []
    for e in ('webkit', 'chromium'):
        d = PM.get(e, {}).get('conformDiffs')
        if d is None: continue
        rest = [x for x in d if not x.startswith('read.fontSize')]
        out.append(('every value equal' if not rest else '%d values differ: %s' % (len(rest), '; '.join(rest))) + (' but the column\'s own inherited size (16px on /components, whose specimen frame sets font-size: initial; 15px here under the shell, as on the real page; no piece reads it)' if len(rest) < len(d) else '') + (' in WebKit' if e == 'webkit' else ' in Chrome'))
    if len(out) == 2 and out[0].replace(' in WebKit', '') == out[1].replace(' in Chrome', ''): return out[0].replace(' in WebKit', ' in WebKit and Chrome')
    return '; '.join(out) if out else 'not yet measured'

def build_policy():
    page = sec('The page, as it would ship',
               'Under the bar, as on any page. On arrival the Page title takes focus (sketch 018 decision 30), so its ring shows; the drawing is that first moment. The page is one column at the page\'s own left edge, every line held to the 65ch measure; everything is visible, with no folds (D-13).',
               f'<div class="lb-stage--bleed" data-measure="page">{policy_page()}</div>')
    def q(key, title, why):
        opts = []
        for o in ('A', 'B'):
            d = Q[key][o]
            if key == 'day1': html = frag(h2('What is sent'), body('&hellip; every device you sign in on has the same recipes.'), *(body(w) for w in d['words'])) if d['words'] else frag(h2('What is sent'), body('&hellip; every device you sign in on has the same recipes.'))
            elif key == 'central': html = frag(h2('How to remove everything'), body(STEP1), body(d['step']), *(['<p class="lb-say" style="margin:4px 0">Here the command, written once Phase 16 has made the tables: a monospace line, a piece the library lacks.</p>'] if o == 'A' else []), body(STEP3), body(d['after']))
            else: html = frag(h2('How to remove everything'), body('&hellip; If Sprinkles is on a Home Screen, delete it there too.'), *( [body(d['words'])] if d['words'] else []))
            name = {'day1': {'A': 'Limits only', 'B': 'Limits, and a "not yet" line'}, 'central': {'A': 'Empty it', 'B': 'Delete the database'}, 'list': {'A': 'Say the list keeps the email', 'B': 'Leave the list out'}}[key][o]
            opts.append(cell(f'Option {o} · {name}', html, d['say'], rec=REC[key] == o, style='width:540px'))
        return f'<div class="lb-q" data-q="{key}"><h4>{title}</h4><p>{why}</p>{row(*opts)}</div>'
    questions = sec('Questions for Mark',
                    'Three choices the wording cannot settle by itself. Each is drawn with its options side by side, in the page\'s own pieces; the page above shows the one marked recommended.',
                    q('day1', 'Question 1 for Mark · The first deploy', 'On the first deploy only the sign-in leaves the device; the central copy starts in Phases 16 and 17. The brief asks for words true on both days without a rewrite.'),
                    q('central', 'Question 2 for Mark · How the central copy is removed (step 2)', 'D-01 asks for a checklist, not a command; D-03 asks the page to state the 7-day earlier copy. Checked against Cloudflare\'s docs, the two pull apart: the 7 days is confirmed for rows emptied out of a database, and not stated for a database that is deleted.'),
                    q('list', 'Question 3 for Mark · The sign-in record that stays', 'D-05: each sign-in is recorded for a short time and only Mark can read it. Checked: the sign-in log is kept 24 hours on the Zero Trust Free plan, but Cloudflare also keeps a user record with the email, which removing the user does not delete.'))
    notes = sec('Notes', 'What the page is made of, what it leaves the library to settle, what the words rest on, and what was measured.',
                box('Made of the library only (sketch 018; app/src/ui/library)', [
                    'Reading layout: Back link, Page title, date line, then the sections. Heading kind page (h1) and kind section (h2); Body (p.sc-body, not quiet); Text link, variant back, App look. No other piece, no class or style of the page\'s own.',
                    'The Back link reads "Home": the page is reached from Home only (D-12). The route is <code>/privacy</code> (Claude\'s discretion, 14-CONTEXT).',
                    'Section headings are sentence case and plain: What is sent, When Sprinkles sends, What stays on this device, Where it is kept, Who can read it, How to remove everything, What Sprinkles never does, Changes. D-13\'s six questions, with two more split out of "What is sent" so each section stays one paragraph (see the gap below).',
                    'No word on the page is in the hand; Caveat is not loaded.']),
                box('Library gaps (sent back to the library, not invented here)', [
                    '<b>Space between paragraphs.</b> A Reading layout has no rule for two Body paragraphs in a row: each is margin 0, so they stand line under line (measured: %s between them). D-13 allows a paragraph or two per section; every section here but one is one paragraph, so only "How to remove everything" shows it.' % both('gapBodyBody', '%spx'),
                    '<b>Numbered steps.</b> The library has no numbered list. The three removal steps are Body paragraphs with the number in the words ("1. ", "2. ", "3. "), so a screen reader reads the number but not a list.',
                    '<b>A command line</b> (monospace) is needed only if Mark picks option A in question 2.',
                    '<b>The focused title meets the date line.</b> On arrival the Page title takes focus (decision 30), and its ring, 4px outside the title, stands %s into the date line\'s box, %s above the date\'s letters. Round 1 drew the focused title alone, never above a date line. Drawn as built.' % (both('ringIntoDate', '%spx'), both('ringToDateInk', '%spx'))]),
                box('What the words rest on (.planning/notes/2026-11-30-p14-policy-facts.md, checked 2026-11-30 against Cloudflare\'s and Apple\'s own pages)', [
                    'D1 Time Travel: restore to any minute in the last 7 days on Workers Free; always on. HIGH. Not stated for a deleted database. LOW.',
                    'Access sign-in log: email, time, IP address, country, allowed or denied (and app, method, IDs). HIGH. Kept 24 hours on the Zero Trust Free plan ("Access logs" row). MEDIUM. Cloudflare keeps a user record after a user is removed. HIGH.',
                    'Access cookie <code>CF_Authorization</code>: a token holding the email, the country and when it runs out; sessions run up to one month. HIGH.',
                    'Zone additions: Web Analytics injects its beacon by default; Email Obfuscation injects a decode script; each can be turned off for one hostname with a configuration rule. HIGH. Bot Fight Mode injects a script that cannot be turned off; not read on the zone yet. For Phase 14, not for the words.',
                    'Device steps: the Mac Safari path is Apple\'s, HIGH; the iPad path is Apple\'s, removing one site there is not described by Apple, MEDIUM. Not device-verified: Mark walks them in the practice run (D-01).',
                    'The page speaks to "you", the person signed in; only Mark\'s email is on the sign-in list, so "only you can read it" is D-05\'s "only Mark". The page changes before a second email joins the list.']),
                box('Measured (plain page, 1366, coarse pointer)', [
                    'The page: %s tall under the bar; the bar %s tall. Title %s; date %s; section heading %s; Body %s.' % (both('pageH', '%spx'), both('headH', '%spx'), both('h1Font'), both('dateFont'), both('h2Font'), both('bodyFont')),
                    'The 65ch measure is %s wide: 65 widths of the digit 0 at 15px. With these words a line holds up to %s characters, so the measure reads longer than its name. It is the library\'s, approved in round 1 and shared app-wide (<code>--measure-prose</code>); not changed here.' % (both('measurePx', '%spx'), both('maxChars')),
                    'Section heading %s above and %s under; the date line %s above the first paragraph.' % (both('h2Above', '%spx'), both('h2Below', '%spx'), both('dateToBody', '%spx')),
                    'Same CSS as the build: the Reading layout\'s column, title, date, section heading, body and Back link on this board read the same computed font, size, weight, leading, spacing, colour, underline, measure and margins as the built /components page\'s Reading layout, %s.' % conform_says(),
                    'The margin notes change nothing on the page: every element of the page stands where it stands without them (largest difference %s).' % both('notesShift', '%spx'),
                    'Contrast on white: body %s; date line %s; Back link %s.' % (both('contrast.body'), both('contrast.date'), both('contrast.back')),
                    'Not verified: nothing on the iPad; no screen reader run; the canvas page itself not opened.']))
    return board('Privacy and network policy page', SUB1, page, questions, notes)

def build_home():
    main = CAP['main']['html']; foot = '<p class="home__foot">' + link(TITLE, '/privacy') + '</p>'
    assert main.endswith('</ul></div></div></main>'), main[-60:]
    inner = main[len('<main class="shell__main">'):-len('</main>')]
    inner = inner[:-len('</div></div>')] + foot + '</div></div>'
    note = margin('<b>New:</b> one line at the foot of the recipe list, the library\'s Standalone Text link, "%s". %s above it (<code>--gap-l</code>).' % (TITLE, both('home.gapAbove', '%spx')))
    page = sec('Home, as built, with the one new line', 'Home at 1366 with the seed\'s eight recipes; the drawing runs to the foot of the page. The line stands at the foot of the recipe list, on the column\'s left edge under the rows, the last thing on Home.',
               f'<div class="lb-stage--bleed" data-measure="home">{shell(inner.replace(foot, note + foot))}</div>')
    still = lambda st, extra='': frag(f'<p class="home__foot" style="margin:0">{link(TITLE, "/privacy", st, extra)}</p>')
    states = sec('The line in its states', 'The library\'s Standalone link, approved in round 1, drawn in place on Home\'s white. Hover is not drawn: the iPad has no hover, and the library shows it only under a fine pointer.',
                 row(cell('Rest', still(None)), cell('Pressed · underline 2px', still('pressed')), cell('Focus · ink ring, 4px corner', still('focus')),
                     cell('Hit area · 44 tall, dashed here only', frag(f'<p class="home__foot" style="margin:0;padding:13px 0">{link(TITLE, "/privacy", None, " lb-hit")}</p>'), 'The unseen box behind the link, 44 tall and as wide as the words (sketch 018 decision 35). Measured: a tap lands on it over %s, asked every quarter pixel; the box stands across pixel edges, so it takes one more row and column.' % both('home.hit'))))
    notes = sec('Notes', 'What the line is, the one rule it adds to Home, and what was measured.',
                box('The line', [
                    'The words are the page title, "%s", so the link says where it goes. One link, from Home only: not in the bar, not in Places, not on other pages (D-12).' % TITLE,
                    'Built: the Text link in a paragraph of Home\'s own at the end of Home\'s body, after the recipe list. Placed after the body, it stands at the foot of Home whatever Home shows; with no recipes, Home shows its empty shelf and the line stands under it the same way (not drawn: the hosted address seeds itself, and the app has no delete, so Home is never empty in v2.1).',
                    'Home keeps its own controls and look (COMP-04); this line is the one change to it. The link takes no class or style; its wrapper is Home\'s, with one new rule in <code>home.css</code>: <code>%s</code>.' % NEW_HOME_RULE.replace('\n', ' ')]),
                box('Measured (plain page, 1366, coarse pointer)', [
                    'Link box %s; a tap lands on it over %s; colour %s on white, %s.' % (both('home.box'), both('home.hit'), both('home.color'), both('home.contrast')),
                    'From the last row\'s foot to the link\'s box: %s; from the link\'s box to the foot of Home: %s. Home grows from %s to %s tall.' % (both('home.gapAbove', '%spx'), both('home.gapBelow', '%spx'), CAP['page']['scrollH'], both('home.pageH')),
                    'Focus ring as drawn: %s.' % both('home.ring'),
                    'Not verified: nothing on the iPad; the hit area was asked of the engine, not tapped.']))
    return board('Home with the policy link', SUB2, page, states, notes)

def board(title, subtitle, *parts): return f'<div class="lb"><p class="lb-title">{title}</p><p class="lb-sub">{subtitle}</p>{"".join(parts)}</div>'

TITLES = {'R2_Policy': 'v2.1 round 2 · 1 of 2 · Privacy and network policy page · 1366 (for Mark\'s approval)',
          'R2_HomeLink': 'v2.1 round 2 · 2 of 2 · Home with the policy link · 1366 (for Mark\'s approval)'}
assert all(len(t) < 120 for t in TITLES.values())
BUILD = (('R2_Policy', build_policy), ('R2_HomeLink', build_home))

def build_boards(out, plain=False):
    sizes = {}; css = board_css()
    for key, fn in BUILD:
        b = fn(); h = int(PM.get('webkit', {}).get('heights', {}).get(key, 3000))
        if plain:
            open(f'{out}/measure-{key}.html', 'w').write(f'<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0}}{css}</style></head><body>{b}</body></html>')
        else:
            assert h <= CAP_H, (key, h); open(f'{out}/project/{key}.dc.html', 'w').write(printstart.board(TITLES[key], b, 1366, h, css))
        sizes[key] = (1366, h)
    if plain:   # the page without its margin notes, for the measure's "notes change nothing" check
        open(f'{out}/measure-clean.html', 'w').write(f'<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0}}{css}</style></head><body><div class="lb"><div class="lb-stage--bleed" data-measure="page">{policy_page(notes=False)}</div></div></body></html>')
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
        N['r2-title'] = {**dict(x=0, y=-300, maxW=2972), **N.get('r2-title', {}), **dict(text='v2.1 design round 2: the privacy and network policy page (POLICY-01; for Mark\'s approval)', kind='title1', page=page)}
        if 'r2-title' not in c.get('noteOrder', []): c.setdefault('noteOrder', []).append('r2-title')
        json.dump(c, open(out + '/project/canvas.json', 'w'), indent=1, ensure_ascii=False); print(page, sizes)
