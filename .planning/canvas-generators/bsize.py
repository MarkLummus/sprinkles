# Sid, 2026-12-21. Batch size, the first piece of the Balance and batch size milestone (decide-balance-and-batch-size-home: new-milestone). Two boards on a new canvas page,
# "Balance and batch size: batch size", 1366 only (creation and authoring are not drawn at 393). Not approved.
# Mark's answer of 2026-12-21 on decide-scaled-batch-saves-as, "both": a maker can save a scaled recipe as a new version, or scale just the print and leave the version as written.
# It answers todo-scale-recipe-up (.planning/todos/pending/2026-12-20-scale-a-recipe-up-when-saving-or-when-printing.md). Sid's read: .impeccable/proposals/2026-12-21-old-calculator-feedback.md.
# Mark's old calculator is evidence, not authority (D13): its look is not copied. Held to SCALE-01 and D10: mix mass, churned volume and machine capacity kept apart, every mass-to-volume
# guess named, no fit asserted where the machine's most is not known. D12 left the Scale label open; Mark's answer of 2026-12-21 on decide-bsize-words, scale-both ("I don't like Batch size"):
# the Word that opens the choice, its heading and the apply button all say Scale. The other words are as first drawn.
#   BS_Pen     (a) In the Next version pen: scale to a new total or to one ingredient's new amount (Mark's full can), the rounding shown, the scaled amounts saved as a new version.
#   BS_Print   (b) On the print route: scale only the Sheet's amounts; the stored version is unchanged and the print says what it was scaled to.
#   BS_Record  (c) Record batch for a batch made from a scaled print (2026-12-21, Mark's answer on decide-bsize-batch-from-scaled-print, record-knows-factor: "The batch records the factor, and
#              its plan is the scaled amounts"). The maker says it in the pen, with Scale, from a number on the Sheet (Mark, 2026-12-22, decide-bsize-record-factor-source,
#              say-it-in-pen); so a print scaled by total also prints the total asked for (BS_Print, redrawn 2026-12-22), and the pen's first line by total points to it.
#              Drawn over bsize-record-capture.mjs (a scratch build of main at 50ee8686: the recording pen, the same with every amount typed at twice the plan, and that batch saved).
# As built: bsize-capture.mjs captures the pages from a scratch build of main (WebKit, 1366, coarse pointer, the seed's Coconut, version 2), and bsize-figures.mjs computes every scaled amount,
# share and Balance figure with the app's own domain modules. The new parts are the library's pieces (sketch 018): the In-place choice, Block heading, Body, Actions and Button are built;
# Segmented, Menu and the figure Field are designed and not built, drawn with sketch 018's own CSS (form-controls.html). One proposed library amendment (the In-place choice holding fields) and
# two rules for existing destinations (the pen's rounded-row line, the Sheet's scale line) are drawn in purple frames' sections and written out under Notes.
#   node bsize-capture.mjs <dist> <commit> [shots] ; node bsize-figures.mjs ; python3 bsize.py measure <out> ; node bsize-measure.mjs <out> ; python3 bsize.py <canvas.json read from the artifact root> <out>
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import p15, p16, p16e, printstart
from cssscope import TOK, resolve_media
CAP = json.load(open(HERE + '/bsize-capture.json'))
p15.CAP = CAP; p16e.CAP = CAP                    # p16e.app_css_at reads its module's capture: these boards' stylesheet is this capture's, its range conditions read (p16c.py)
REC = json.load(open(HERE + '/bsize-record-capture.json'))   # BS_Record's pages; the app's stylesheet is the same in both captures
FIG = json.load(open(HERE + '/bsize-figures.json'))
PM = json.load(open(HERE + '/bsize-measure.json')) if os.path.exists(HERE + '/bsize-measure.json') else {}
CAP_H = 8000
def pm(path, fmt='%s', eng='webkit'):
    v = PM.get(eng, {})
    for k in path.split('.'): v = v.get(k, {}) if isinstance(v, dict) else {}
    return 'not yet measured' if v in ({}, None) else fmt % (tuple(v) if isinstance(v, list) else v)
def both(path, fmt='%s'):
    w, c = pm(path, fmt, 'webkit'), pm(path, fmt, 'chromium')
    return w if w == c or c == 'not yet measured' else f'{w} ({c} in Chrome)'
COMMIT = CAP.get('commit')
PAGE_NAME = 'Balance and batch size: batch size'
sec, box, cell, row, board, window = p15.sec, p15.box, p15.cell, p15.row, p15.board, p15.window
btn, cap, tbox, tbl, opt, bleed = p16.btn, p16.cap, p16.tbox, p16.tbl, p16.opt, p16.bleed
def body(t, quiet=False): return p16.body(t, quiet)

# ---- the figures (bsize-figures.json, the app's own domain modules) ------------------------------------------------------------------------------------------------------------------------
MASS = FIG['mass']; ING = FIG['byIngredient']; TOT = FIG['byTotal']; EQ = FIG['equipment']; OVERRUN = FIG['overrun']
assert MASS == 800.5 and ING['factor'] == 2 and ING['roundedTotal'] == 1601 and TOT['to'] == 1500 and EQ['machine'] == 'Whynter' and EQ['minFillG'] == 700 and EQ['maxFillG'] is None
def g1(x): return f'{x:.1f} g'                                   # the app's computed-total format (formatGrams: one decimal), as the table's Total row prints it
def amt(x): return (f'{x:.1f}'.rstrip('0').rstrip('.') if x != int(x) else str(int(x))) + ' g'     # a typed amount, as the row prints it ("0.5 g", "190 g")
def fx(f): s = f'{f:.2f}'.rstrip('0').rstrip('.'); return '× ' + s       # the factor, two decimals at most: "× 2", "× 1.87"
DENSITY = 1.1                                                     # g per mL: the guess the churned line names (the old calculator's own: 1543 g read as 1.4 L)
def litres(mass): return f'{mass / DENSITY * (1 + OVERRUN) / 1000:.1f} L'
assert litres(1601) == '1.9 L'
ROUNDED = [r for r in TOT['rows'] if r['changed']]
B0, BR = FIG['balance'], TOT['balanceRounded']
def f1(x): return f'{x:.1f}'
MOVED = [k for k in ('fat', 'msnf', 'sugar', 'solids') if f1(B0[k]) != f1(BR[k])] + [k for k in ('pac', 'pod') if f1(B0[k]) != f1(BR[k])]
assert MOVED == ['msnf'], MOVED                                    # at 1500 g only Milk solids reads differently after rounding: 7.8% to 7.7%

# ---- the words. Scale decided (decide-bsize-words: scale-both, 2026-12-21); the rest as first drawn. Plain, short, sentence case, Cancel first. --------------------------------------------------------------------------
OPEN = 'Scale'                          # the Word beside the Total, and on the print route (decide-bsize-words: scale-both)
TITLE = 'Scale'                         # the In-place choice's Block heading (follows the Word: Mark rejected Batch size as a label)
DO = 'Scale'                            # the filled action
BY = 'Scale by'; BY_TOTAL = 'Total'; BY_ONE = 'One ingredient'
NEW_TOTAL = 'New total'; INGR = 'Ingredient'; NEW_AMT = 'New amount'
RESET = 'As written'                    # the print route's Word that drops the scale
def NOW(mass): return f'Now {g1(mass)} of mix. Every amount changes by the same factor.'
def MIX(f, mass): return f'{fx(f)}: {g1(mass)} of mix.'
NOTHING = 'Nothing to round.'
def ROUNDING(n, of, total): return f'{n} of {of} amounts rounded, to whole grams and under 10 g to 0.1 g. They add to {g1(total)}.'
def CHURNED(mass): return f'About {litres(mass)} once churned. A guess: the mix taken as {DENSITY} g per mL, with {round(OVERRUN * 100)}% air, this version\'s overrun.'
def MACHINE(state, mass=None, most=None):
    if state == 'unknown': return f'The {EQ["machine"]} takes {EQ["minFillG"]} g at least. Its most is not recorded, so the fit is not checked.'
    if state == 'fits': return f'Fits the {EQ["machine"]}: {EQ["minFillG"]} g at least, {most} g at most.'
    if state == 'over': return f'Over the {EQ["machine"]}\'s most, {most} g, by {mass - most:.0f} g.'
    if state == 'under': return f'Under the {EQ["machine"]}\'s least, {EQ["minFillG"]} g, by {EQ["minFillG"] - mass:.0f} g.'
    if state == 'none': return 'No machine on this version, so the fit is not checked.'
def DONE(f, mass, rounded): return f'Scaled {fx(f)} from {g1(mass)}. ' + ('Nothing rounded.' if not rounded else f'{rounded} amounts rounded.')
def _round(g): return round(g * 10) / 10 if g < 10 else round(g)
def BEFORE(exact, rounded):
    t = f'{exact:.2f}'
    if _round(float(t)) != rounded: t = f'{exact:.3f}'
    return f'{t} before rounding'
AS_WRITTEN_LINE = f'As written: {g1(MASS)} of mix.'
def SCALED_LINE(f, mass): return f'Scaled {fx(f)}: {g1(mass)} of mix. As written: {g1(MASS)}.'
def SHEET_LINE(f, rounded, asked=None):      # asked: the new total typed, for a print scaled by total; one ingredient's asked amount is already in its row
    return f'Scaled {fx(f)}' + (f' to a new total of {amt(asked)}' if asked else '') + f' from {g1(MASS)}, the recipe as written.' + (' Rounded to whole grams, and under 10 g to 0.1 g.' if rounded else '')
def FOOT(f): return f' · {fx(f)}'

# ---- the library's form controls, designed and not built: sketch 018's own CSS (form-controls.html), drawn inside .sc as that board draws them ------------------------------------------
_s = open(os.path.join(HERE, '..', 'sketches', '018-control-library', 'form-controls.html')).read()
_st = re.findall(r'<style[^>]*>(.*?)</style>', _s, re.S)[0]
FORM_CSS = ''.join(r for r in re.findall(r'(\.sc [^{}@]*\{[^}]*\})', _st) if re.search(r'sc-(field|caption|helper|feedback|input|unitrow|unit|head|seg)(?![a-z])', r.split('{')[0]))
assert '.sc .sc-seg__opt' in FORM_CSS and '.sc .sc-input--figure' in FORM_CSS and '.sc .sc-input--menu' in FORM_CSS
def seg(caption, opts, picked):
    o = ''.join(f'<label class="sc-seg__opt{" is-picked" if t == picked else ""}">{t}</label>' for t in opts)
    return f'<div class="sc-field"><div class="sc-head" style="width:100%"><span class="sc-caption">{caption}</span></div><div class="sc-seg">{o}</div></div>'
def figure(caption, value, unit='g', key=''):
    return f'<div class="sc-field" data-measure="{key}"><span class="sc-caption">{caption}</span><span class="sc-unitrow"><textarea rows="1" class="sc-input sc-input--figure" tabindex="0">{value}</textarea><span class="sc-unit">{unit}</span></span></div>'
def menu(caption, value, w=260):
    return f'<div class="sc-field" style="width:{w}px"><span class="sc-caption">{caption}</span><select class="sc-input sc-input--menu" tabindex="0"><option>{value}</option></select></div>'

# ---- proposed: the In-place choice holding fields (a library amendment), and two rules for existing destinations. Existing tokens only. ----------------------------------------------------
AMEND_CSS = '''
.asb .sc-choice{max-width:100%}
.asb .sc-choice__fields{display:flex;flex-wrap:wrap;align-items:flex-end;gap:var(--gap-s) var(--gap-m);margin-top:var(--gap-s)}
.asb .sc-choice__fields + .sc-body{margin-top:var(--gap-m)}
.asb .sc-choice .sc-body + .sc-body{margin-top:var(--gap-xs)}
'''
ROUTE_CSS = '.asb .print-route__scale .sc-link--word + .sc-link--word{margin-left:var(--gap-m)}'
ROW_CSS = '.asb .ingredient-table__rounded{display:block;margin-top:var(--gap-hair);font-family:var(--face-grotesk);font-size:var(--sheet-type-control);font-weight:400;color:var(--app-text-secondary)}'
SHEET_CSS = '.asb .ps-scaled{margin:var(--gap-xs) 0 0;font-family:var(--face-grotesk);font-size:var(--sheet-size-small-print);line-height:var(--sheet-leading-helper);color:var(--sheet-ink)}'
NOTE_BS = '''
.bs-pics{display:flex;gap:36px;align-items:flex-start;margin-top:16px}
.bs-pic{width:612px;height:792px;overflow:hidden;border:1px solid #d6dad7}
.bs-pic > .asb{width:816px;transform:scale(.75);transform-origin:0 0}
.bs-foot{width:816px;height:110px;overflow:hidden;border:1px solid #d6dad7}
.lb-new{outline:2px solid #7a2e8e;outline-offset:3px;border-radius:12px}
'''
def css(extra=''):
    fonts = ''.join(re.findall(r'@font-face\{[^}]*\}', CAP['css']['text'].replace('url(/fonts/caveat-regular.woff2)', 'url(%s)' % p15.CAVEAT_BLOB)))
    return resolve_media(TOK, 1366, True) + fonts + p16e.app_css_at(1366, '.asb') + FORM_CSS + AMEND_CSS + ROW_CSS + ROUTE_CSS + SHEET_CSS + p15.NOTE + NOTE_BS + extra + '[hidden]{display:none !important}'

# ---- the panel: the In-place choice (built) with the fields (designed) and Body lines (built), Cancel first ------------------------------------------------------------------------------
def panel(by, lines, value=None, ingredient=None, mass=MASS, key='panel', new=True):
    fields = seg(BY, (BY_TOTAL, BY_ONE), by)
    fields += (menu(INGR, ingredient) + figure(NEW_AMT, value, key=key + 'Field')) if by == BY_ONE else figure(NEW_TOTAL, value, key=key + 'Field')
    acts = f'<div class="sc-acts">{btn("Cancel", "outline")}{btn(DO)}</div>'
    return (f'<div class="sc-choice{" lb-new" if new else ""}" data-measure="{key}"><h3 class="sc-h3" tabindex="-1">{TITLE}</h3>{body(NOW(mass), True)}'
            f'<div class="sc sc-choice__fields">{fields}</div>{"".join(body(l) for l in lines)}{acts}</div>')
LINES_CAN = [MIX(ING['factor'], ING['roundedTotal']), NOTHING, CHURNED(ING['roundedTotal']), MACHINE('unknown')]
LINES_TOT = [MIX(TOT['factor'], TOT['roundedTotal']), ROUNDING(len(ROUNDED), len(TOT['rows']), TOT['roundedTotal']), CHURNED(TOT['roundedTotal']), MACHINE('unknown')]

# ---- the pen, as built, with the new parts ---------------------------------------------------------------------------------------------------------------------------------------------
PEN = CAP['pen']['html']; HEAD = CAP['head']['html']
TFOOT_OLD = f'<tr aria-label="Total, plan {MASS} grams"><td class="ingredient-table__col-grams"><span class="ingredient-table__plan-grams">{g1(MASS)}</span></td><td class="ingredient-table__col-name">Total</td><td class="ingredient-table__col-numeric"></td></tr>'
assert PEN.count(TFOOT_OLD) == 1 and PEN.count('</table></section>') >= 1
def word(new=True): return btn(OPEN, 'word').replace('class="sc-ring sc-link sc-link--word"', 'class="sc-ring sc-link sc-link--word' + (' lb-new' if new else '') + '"')
def pen(after_table='', rows=None, total=None, word_on=True, msnf=None, name=None):
    """The pen's main column as captured, with the Word on the Total row, something under the table, and (rows) the scaled amounts in place."""
    m = PEN
    t = total if total is not None else MASS
    foot = TFOOT_OLD.replace(f'Total, plan {MASS} grams', f'Total, plan {t:g} grams').replace(f'>{g1(MASS)}</span>', f'>{g1(t)}</span>')
    if word_on: foot = foot.replace('<td class="ingredient-table__col-name">Total</td>', f'<td class="ingredient-table__col-name">Total<span class="ingredient-table__remove-gap"> </span>{word(rows is None)}</td>')
    m = m.replace(TFOOT_OLD, foot)
    if rows:
        for r in rows:
            nm = r['name']; lab = f'aria-label="{nm}, grams">'
            assert m.count(lab) == 1, nm
            i = m.index(lab); j = m.index('</textarea>', i); m = m[:i] + lab + f'{r["rounded"]:g}' + m[j:]
            tr0 = m.rfind('<tr aria-label="', 0, i); tr1 = m.index('">', tr0)
            m = m[:tr0] + re.sub(r', [\d.]+ g', f', {r["rounded"]:g} g', m[tr0:tr1], count=1) + m[tr1:]
            # the share column: the app's own formatShareOfBatch at one decimal over the rounded total
            k = m.index('<td class="ingredient-table__col-numeric">', i); k2 = m.index('</td>', k)
            m = m[:k] + f'<td class="ingredient-table__col-numeric">{100 * r["rounded"] / t:.1f}%' + m[k2:]
            if r.get('changed'):
                n0 = m.rindex('<td class="ingredient-table__col-name">', 0, k); n1 = m.index('</td>', n0)
                fr = ' lb-new' if r is next(x for x in rows if x.get('changed')) else ''
                m = m[:n1] + f'<span class="ingredient-table__rounded{fr}">{BEFORE(r["exact"], r["rounded"])}</span>' + m[n1:]
    if msnf:
        i = m.index('<span class="graduated-rule__label-word">Milk solids</span>'); j = m.index('<span class="graduated-rule__value">', i) + len('<span class="graduated-rule__value">'); k = m.index('</span>', j)
        m = m[:j] + msnf + m[k:]
    if name:
        m = m.replace('placeholder="e.g. less oil" aria-label="Version name"></textarea>', f'placeholder="e.g. less oil" aria-label="Version name">{name}</textarea>')
    if after_table:
        i = m.index('</table></section>') + len('</table>'); m = m[:i] + after_table + m[i:]
    return m
SCROLL = 880                                     # the window opens at the Ingredients heading (the region stands at %s in the page)
assert abs(CAP['penBoxes']['.ingredient-table-region']['y'] - 57 - SCROLL) < 80
def result(t): return f'<p class="sc-result lb-new" data-measure="result">{t}</p>'

def SUB(what):
    return (f'Drawn 2026-12-21 for Mark\'s look. 1366 only: creation and authoring are not drawn at 393. Not approved. {what} Mark\'s answer of 2026-12-21 (decide-scaled-batch-saves-as): both, a scaled version or a scaled print. '
            f'The pages are the build\'s own markup and CSS (a scratch build of main at {COMMIT}, Playwright WebKit, 1366, coarse pointer, the seed\'s Coconut, version 2, 800.5 g); every scaled amount, share and Balance figure is computed by the app\'s own domain modules. '
            'The new controls are the library\'s pieces (sketch 018). Redrawn 2026-12-21 for Mark\'s answer on decide-bsize-words (scale-both): Scale opens the choice, heads it and applies it. Purple words and frames are notes and are not in the app.')

def build_pen():
    can_rows = ING['rows']
    open_ = sec('Where it opens',
                f'The Next version pen as built, on Coconut, version 2. One new control: the Word "{OPEN}" on the Total row, after the word Total, where each row\'s Remove stands after its name. It opens the In-place choice under the table; the table, the Balance and the rest of the pen do not move until then.',
                bleed(window(HEAD, pen(), SCROLL + 270, 540, 'p0')), cap(f'Coconut, version 2, Next version open · "{OPEN}" on the Total row, framed'))
    can = sec('By one ingredient: a full can',
              f'Mark\'s case. Coconut Milk, Trader Joe\'s is {amt(ING["now"])} in version 2; a full can is {amt(ING["to"])}. "{BY_ONE}" picks the row from a menu of this version\'s ingredients and takes its new amount; the factor follows from it. '
              'The lines under the fields answer as the maker types, before anything changes: the factor and the mix, the rounding, the churned volume as a named guess, and the machine. Mix mass, churned volume and the machine each have their own line and their own unit. '
              f'Cancel closes it and changes nothing. "{DO}" writes the new amounts into the pen.',
              bleed(window(HEAD, pen(panel(BY_ONE, LINES_CAN, f'{ING["to"]:g}', ING['name'], key='pc')), SCROLL + 270, 1020, 'p1')),
              cap(f'"{BY_ONE}" · {ING["name"]} · {amt(ING["to"])} · {fx(ING["factor"])} · nothing to round · the Whynter\'s most is not recorded, so no fit is claimed'))
    after = sec(f'After {DO}, then Save as new version',
                f'The pen\'s own table takes the new amounts; the shares and the Balance read the same, since every amount changed by the same factor. A Result line under the table says what the last press did: "{DONE(ING["factor"], MASS, 0)}" '
                'From here the maker tunes amounts as in any Next version, with the Balance live, and saves. The Version name is the maker\'s ("full can" here), as is Why. Nothing is saved until Save as new version; Cancel on the pen discards the scale with the rest of the draft.',
                bleed(window(HEAD, pen(result(DONE(ING['factor'], MASS, 0)), can_rows, ING['roundedTotal']), SCROLL, 830, 'p2')),
                cap(f'Every amount {fx(ING["factor"])}: Total {g1(ING["roundedTotal"])} · shares and Balance as before · the Result line, framed'),
                bleed(window(HEAD, pen(name='full can'), 0, 470, 'p3'), 28),
                cap('The pen\'s top, as built: Version name "full can" typed by the maker; Save as new version saves version 3 with the scaled amounts. Version 2 stays as written.'))
    tot = sec('By total, with the rounding shown',
              f'"{BY_TOTAL}" takes the new mix in grams. {TOT["to"]:g} g from {g1(MASS)} is {fx(TOT["factor"])}, so most amounts land between grams. Each is rounded to whole grams, and under 10 g to 0.1 g; the line says how many and what they add to. '
              f'After {DO}, each rounded row says, quietly, what it was before rounding, until the maker types in that row or saves. The rounded amounts are what is saved and what the Balance reads.',
              row(cell(f'"{BY_TOTAL}" · {TOT["to"]:g} g', '<div class="asb" style="width:640px">' + panel(BY_TOTAL, LINES_TOT, f'{TOT["to"]:g}', key='pt', new=False) + '</div>')),
              bleed(window(HEAD, pen(result(DONE(TOT['factor'], MASS, len(ROUNDED))), TOT['rows'], TOT['roundedTotal'], msnf=f1(BR['msnf']) + '%'), SCROLL, 1000, 'p4'), 28),
              cap(f'After {DO}: {len(ROUNDED)} rows rounded, each with its line (framed) · Total {g1(TOT["roundedTotal"])}, {TOT["to"] - TOT["roundedTotal"]:g} g under the {TOT["to"]:g} asked · rounding moves one Balance figure: Milk solids {f1(B0["msnf"])}% to {f1(BR["msnf"])}%'))
    def lines(*ls): return f'<div class="asb" style="width:528px">{"".join(body(l) for l in ls)}</div>'
    mach = sec('The machine line, in each case',
               f'The version carries its machine (the seed\'s Whynter: {EQ["minFillG"]} g at least, its most not recorded). The line compares the mix with both and says only what it knows. A fit is said only when both ends are recorded and the mix lies between them; it never says the texture will be the same. '
               f'Over or under is said, never prevented: {DO} stays. The churned line is a guess and says so; no capacity is compared with it.',
               row(cell('As seeded: the most not recorded', lines(MACHINE('unknown')), None, 'lb-stage--frame', 'width:576px'),
                   cell('Both recorded, and the mix between them (2,000 g at most, for the drawing)', lines(MACHINE('fits', 1601, 2000)), None, 'lb-stage--frame', 'width:576px')),
               row(cell('Over the most (1,400 g, for the drawing)', lines(MACHINE('over', 1601, 1400)), None, 'lb-stage--frame', 'width:576px'),
                   cell('Under the least (scaled down to 600 g)', lines(MACHINE('under', 600)), None, 'lb-stage--frame', 'width:576px')),
               row(cell('No machine on the version (a recipe made in the app)', lines(MACHINE('none')), 'A version made in the creation editor has no equipment block yet, so it has no machine to compare with.', 'lb-stage--frame', 'width:576px')))
    notes = sec('Notes', 'The words, the rules, what is new, what was measured, and what is open.',
                tbox('The words (decide-bsize-words: scale-both, 2026-12-21; the rest as first drawn)', tbl(['Where', 'Words'], [
                    ['Decided', f'Mark, 2026-12-21, decide-bsize-words: scale-both, "Scale opens it and applies it" ("I don\'t like Batch size"). The Word, the heading and the filled action all say "{DO}".'],
                    ['The Word on the Total row', f'"{OPEN}"'], ['Block heading', f'"{TITLE}"'], ['First line', f'"{NOW(MASS)}"'],
                    ['Segmented', f'"{BY}": "{BY_TOTAL}", "{BY_ONE}"'], ['Fields', f'"{NEW_TOTAL}" (g) · "{INGR}" (menu) and "{NEW_AMT}" (g)'],
                    ['Mix', f'"{MIX(ING["factor"], ING["roundedTotal"])}"'], ['Rounding', f'"{NOTHING}" · "{ROUNDING(len(ROUNDED), len(TOT["rows"]), TOT["roundedTotal"])}"'],
                    ['Churned', f'"{CHURNED(ING["roundedTotal"])}"'], ['Machine', f'"{MACHINE("unknown")}" and the four other cases above'],
                    ['Actions', f'Cancel (outline), "{DO}" (filled)'],
                    ['How it reads', f'"{DO}" four times while the choice is open: the Word on the Total row (still on screen above it), the heading, the start of "{BY}", and the filled action. Kept as decided; no third word. The Word and the filled action share a name: a screen reader lists two "{DO}" buttons, told apart only by the Word\'s expanded state.'], ['Result line', f'"{DONE(ING["factor"], MASS, 0)}" · "{DONE(TOT["factor"], MASS, len(ROUNDED))}"'],
                    ['A rounded row', f'"{BEFORE(ROUNDED[0]["exact"], ROUNDED[0]["rounded"])}" · two decimals, or three where two would read as the other side of the cut ("{BEFORE(ROUNDED[4]["exact"], ROUNDED[4]["rounded"])}")']])),
                box('Rules', [
                    f'<b>Proportions.</b> One factor for every row: the new total over the mix now, or the ingredient\'s new amount over its amount now. A row split across steps scales each portion, and the row\'s total is their sum. A removed row is left out. Coefficients do not change: a version keeps its own.',
                    '<b>Rounding.</b> Each amount is rounded to whole grams, and under 10 g to 0.1 g (the version\'s kitchen scale reads 1 g; it carries a precision scale for the small ones). The ingredient scaled to is set to exactly the amount typed. The Total is the sum of the rounded amounts, so it can miss the total asked by a little, and the line says what it adds to.',
                    '<b>Mix, churned, machine.</b> Three lines, three units, never merged. Mix is grams, the only thing weighed. Churned is litres and always a guess with its two assumptions named (1.1 g per mL; this version\'s overrun). The machine line reads the version\'s machine in grams and says nothing it does not know.',
                    f'<b>What is saved.</b> The rounded amounts, in a new version, through the pen\'s own Save as new version. The version as written is never changed. A pen whose amounts were scaled and then tuned saves like any other.',
                    f'<b>Down as well as up.</b> The same control scales down (a factor under 1); the machine line then watches the least fill.',
                    '<b>Not here:</b> the freezing goal, PAC\'s band and the curve; they start with a calibration spike, not a board.']),
                box('New, and where it lives', [
                    '<b>Library (sketch 018), built:</b> In-place choice, Block heading, Body, Actions, Button (Outline, Filled, Word), Result line.',
                    '<b>Library, designed and not built:</b> Segmented, Menu, the figure Field with its unit. Built before this surface, as every v2.1 gap was. The figure fields are one-line textareas, as the pen\'s own grams fields are, so the iPad\'s hardware Tab keeps the page; the Menu parks focus beside it as Select.jsx does.',
                    '<b>Proposed library amendment:</b> the In-place choice holds fields between its heading and its actions (a row, 20 apart, wrapping, 12 under the lines above; the lines after them 20 below), and takes its column\'s width when the column is narrower than 640 (the pen\'s Ingredients column is 528). Existing tokens only.',
                    '<b>Existing destination, the pen (COMP-04 keeps its own controls):</b> the Word after "Total" in the Total row, spaced as a row\'s Remove; the In-place choice and the Result line under the table; a rounded row\'s quiet line (13/400, secondary, 2 under the name). One rule each, existing tokens.']),
                box('Measured (the board as a plain page with the stylesheet inlined, 1366; WebKit, Chrome in brackets where it differs)', [
                    f'The In-place choice at 528 in the pen: {both("pc.box")}; its figure field {both("pcField.box")}; at 640 alone {both("pt.box")}.',
                    f'The Word on the Total row: {both("word.box")}; the Total row {both("tfoot.box")}.',
                    f'The Result line {both("result.box")}. Nothing wider than its column: {both("overflow")}.',
                    'Not verified: nothing on the iPad or any device; nothing built; no screen reader run; the Tab order (the Word, then Segmented, the Menu, the field, Cancel, Scale) read from the markup, not walked. The figures are the domain modules\' own; the churned litres are this board\'s arithmetic on the named guess.']))
    return board('Scale in the version pen', SUB('Scale a version to a new total or to one ingredient\'s new amount, see the rounding, and save the scaled amounts as a new version.'),
                 open_, can, after, tot, mach, notes)

# ---- 2026-12-22, for decide-bsize-record-factor-source: shared by BS_Print and BS_Record ------------------------------------------------------------------------------------------------------------
_o = FIG['readBack']['otherRow']
OTHER_ROW = f'Over whole gram amounts of {ING["name"]} from half to three times, a number typed from another row gives back every printed amount in {100 * _o["same"] / _o["tries"]:.0f}% of {_o["tries"]:,} tries, and is off by up to {_o["worstG"]:g} g in the rest.'
SUPERSEDED = '<b>The rounding shown is superseded</b> (Mark, 2026-12-22: micro ingredients to 0.01 g, everything else whole grams) and will be redrawn.'

# ---- the print route --------------------------------------------------------------------------------------------------------------------------------------------------------------------
PRINT = CAP['printMain']['html']; SHEET1 = CAP['printSheet1']['html']
H1_END = '</span></span></h1></div><button type="button" class="notebook-action" tabindex="0">Print</button></header>'
assert PRINT.count(H1_END) == 1
def print_main(line=None, words=(), panel_html=''):
    m = PRINT
    if line is not None:
        w = ' '.join(words)
        m = m.replace(H1_END, H1_END.replace('</h1></div>', f'</h1><p class="sc-body print-route__scale lb-new" data-measure="line">{line} {w}</p></div>'))
    if panel_html: m = m.replace('</header>', '</header>' + f'<div style="margin-bottom:20px">{panel_html}</div>', 1)
    return m
def sheet(rows=None, total=None, f=None, rounded=False, msnf=None, asked=None):
    s = SHEET1
    if rows:
        for r in rows:
            i = s.index(f'<td class="ps-col-name">{r["name"]}'); g0 = s.rindex('<td class="ps-col-grams">', 0, i); g1_ = s.index('</td>', g0)
            s = s[:g0] + f'<td class="ps-col-grams">{amt(r["rounded"])}' + s[g1_:]
        s = s.replace(f'<td class="ps-col-grams">{g1(MASS)}</td>', f'<td class="ps-col-grams">{g1(total)}</td>')
        s = s.replace('</tfoot></table>', f'</tfoot></table><p class="ps-scaled lb-new">{SHEET_LINE(f, rounded, asked)}</p>', 1)
    if msnf:
        i = s.index('<span class="graduated-rule__label-word">Milk solids</span>'); j = s.index('<span class="graduated-rule__value">', i) + len('<span class="graduated-rule__value">'); k = s.index('</span>', j)
        s = s[:j] + msnf + s[k:]
    return s
def pic(html): return f'<div class="bs-pic"><div class="asb"><div class="notebook print-route print-pages--webkit"><div class="print-route__pages" style="--sheet-print-picture-scale: 1;">{html}</div></div></div></div>'
def foot(f=None):
    m = PRINT; i = m.index('<div class="print-route__picture" role="img" aria-label="Batch log">'); j = m.index('<div class="print-route__picture" role="img" aria-label="Tasting log">')
    p = m[i:j]
    if f: p = p.replace(' · Side 1 of 2</div>', f'{FOOT(f)} · Side 1 of 2</div>')
    return f'<div class="bs-foot"><div class="asb"><div class="notebook print-route print-pages--webkit"><div class="print-route__pages" style="--sheet-print-picture-scale: 1;"><div style="margin-top:-946px">{p}</div></div></div></div></div>'

def build_print():
    asb = sec('Before this is built · not a target',
              'The print route as built: the id line, Print, then the pictures of the pages, the Batch log and the Tasting log first and the Sheet after them. It reads the saved version only, and prints it as written.',
              bleed(window(HEAD, PRINT, 0, 200, 'q0')), cap('Coconut, version 2 · Print sheet · as built'))
    where = sec('Where it opens',
                f'One line under the id line: what the print is written for, and the Word "{OPEN}". It opens the same In-place choice as the pen, with the same fields and lines, under the head.',
                bleed(window(HEAD, print_main(AS_WRITTEN_LINE, [word()]), 0, 230, 'q1')), cap(f'"{AS_WRITTEN_LINE}" · "{OPEN}"'),
                bleed(window(HEAD, print_main(AS_WRITTEN_LINE, [word(False)], panel(BY_ONE, LINES_CAN, f'{ING["to"]:g}', ING['name'], key='qc')), 0, 700, 'q2'), 28),
                cap(f'Open: "{BY_ONE}", {ING["name"]}, {amt(ING["to"])} · the same lines as in the pen · {DO} changes the print only'))
    done = sec('Scaled',
               f'After {DO} the line says what the print is scaled to and what the recipe is written for, with "{OPEN}" to change it and "{RESET}" to drop it. Print prints the scaled pages. Nothing is saved: the version stays as written, and the scale lasts while the page is open '
               '(kept in the page\'s address, so a reload keeps it; a new visit starts as written).',
               bleed(window(HEAD, print_main(SCALED_LINE(ING['factor'], ING['roundedTotal']), [word(False), btn(RESET, 'word')]), 0, 230, 'q3')),
               cap(f'"{SCALED_LINE(ING["factor"], ING["roundedTotal"])}" · "{OPEN}" · "{RESET}"'))
    sheets = sec('What the Sheet prints',
                 'The amounts and the Total are the scaled ones; under the Total one line says the factor, what the recipe is written for and, when anything was rounded, how. Scaled by total, the line also says the new total asked for, since rounding can move the Total printed above it: Record batch asks for that number. The Balance prints the figures of the amounts printed, so the page agrees with itself. '
                 'The As made column stays blank for the maker\'s pen.',
                 '<div class="bs-pics">' + pic(sheet(ING['rows'], ING['roundedTotal'], ING['factor'], False)) + pic(sheet(TOT['rows'], TOT['roundedTotal'], TOT['factor'], True, f1(BR['msnf']) + '%', TOT['to'])) + '</div>',
                 cap(f'Left: {fx(ING["factor"])}, the full can, nothing rounded. Right: {TOT["to"]:g} g asked, {fx(TOT["factor"])}, {len(ROUNDED)} amounts rounded, Total {g1(TOT["roundedTotal"])}, Milk solids {f1(BR["msnf"])}%; the line names the {amt(TOT["to"])}. Both at three quarters size; the new line framed.'))
    logs = sec('The log pages',
               'The Batch log and the Tasting log carry no amounts. Their foot line, which names the version and its Sheet code, adds the factor, so a filled-in log says which print it came from.',
               f'<div style="margin-top:16px">{foot()}</div>', cap('As built'), f'<div style="margin-top:16px">{foot(ING["factor"])}</div>', cap(f'Scaled: "…{FOOT(ING["factor"])} · Side 1 of 2"'))
    notes = sec('Notes', 'The words, the rules, what is new, what is open.',
                tbox('The words (decide-bsize-words: scale-both, 2026-12-21; the rest as first drawn)', tbl(['Where', 'Words'], [
                    ['Decided', f'"{OPEN}" opens the choice, heads it and applies it, as in the pen. Scaled, the line reads "{OPEN}" beside "{RESET}".'],
                    ['Line, as written', f'"{AS_WRITTEN_LINE}"'], ['Line, scaled', f'"{SCALED_LINE(ING["factor"], ING["roundedTotal"])}"'],
                    ['Words on the line', f'"{OPEN}" · "{RESET}" (scaled only)'], ['The choice', 'as in the pen (BS_Pen), word for word'],
                    ['Sheet, under the Total', f'"{SHEET_LINE(ING["factor"], False)}" · by total: "{SHEET_LINE(TOT["factor"], True, TOT["to"])}"'],
                    ['Log foot', f'"Coconut · Version 2 · v2 · 1F87-0MQK{FOOT(ING["factor"])} · Side 1 of 2"']])),
                box('Rules', [
                    'The same factor, the same rounding and the same lines as the pen: one In-place choice, two places.',
                    'The route still reads the saved version only and writes nothing (PRINT-05 stands). The scale is the page\'s, in its address, never stored.',
                    'The Sheet\'s Balance reads the printed amounts. At a whole factor it is the version\'s own; at 1,500 g rounding moves Milk solids by 0.1 point, and the print says the figure for what it prints.',
                    'The Sheet code stays the version\'s: a scaled print is the same version, made bigger.',
                    SUPERSEDED]),
                box('Decided: the number Record batch asks for (decide-bsize-record-factor-source: say-it-in-pen, 2026-12-22)', [
                    'Mark: "You say it in Record batch: Scale, then a number from the Sheet; the Sheet also prints the number you asked for". Record batch is drawn on BS_Record.',
                    f'<b>By total:</b> the line names the new total asked for, {amt(TOT["to"])}, in the words of the field it was typed in ("{NEW_TOTAL}"). The Total above it stays the sum of the amounts printed, {g1(TOT["roundedTotal"])}.',
                    f'<b>By one ingredient:</b> the line is unchanged. The amount asked for is already printed exactly, in that ingredient\'s own row ({ING["name"]}, {amt(ING["to"])}), since the ingredient scaled to is never rounded.',
                    f'<b>Open:</b> the line does not say which ingredient that was. At a whole factor any row will do; otherwise only that row is exact. {OTHER_ROW}']),
                box('New, and where it lives', [
                    '<b>Library:</b> the same pieces as BS_Pen, the In-place choice amendment included; the line is a Body paragraph with Word buttons.',
                    '<b>Existing destination, the print route and print.css:</b> the line under the id line; the Sheet\'s scale line (small print, Sheet ink, 6 under the Total); the factor in the log foot.']),
                box('Measured (WebKit, Chrome in brackets where it differs)', [
                    f'The line {both("line.box")}; the In-place choice on the print route {both("qc.box")}. Nothing wider than its column: {both("overflow")}.',
                    f'The Sheet\'s line at print size, in a column {both("sheetCol")} px wide: by one ingredient {both("sheetOne.box")}, by total {both("sheetTotal.box")}, {both("sheetTotalLines")} lines. The page\'s content ends {both("sheetRoom")} px above the foot of the print area. Cut off: {both("sheetCut")}.',
                    'Not verified: nothing printed, on paper or to PDF, in Safari or Chrome; Safari prints differently (sketch 010); nothing on the iPad; nothing built; no screen reader run.']))
    return board('Scale at print', SUB('Scale only the printed Sheet: the stored version is unchanged, and the print says what it was scaled to. Redrawn 2026-12-22 for Mark\'s answer on decide-bsize-record-factor-source (say-it-in-pen): a print scaled by total also names the total asked for.'), asb, where, done, sheets, logs, notes)

# ---- Record batch from a scaled print (BS_Record, 2026-12-21) ---------------------------------------------------------------------------------------------------------------------------------
REC_CSS = '''
.asb .ingredient-table__scale{margin:0 0 var(--gap-s)}
.asb .ingredient-table__scale .sc-link--word + .sc-link--word{margin-left:var(--gap-m)}
.asb .ingredient-table__scale + .sc-choice{margin:0 0 var(--gap-m)}
'''
BACK = FIG['readBack']; SHORT = {'Dextrose': 160}                    # what was weighed: every amount as printed but one, 2 g short
REC_FIRST = f'Now {g1(MASS)} of mix. Type a number from the Sheet you printed; the other amounts follow.'
REC_FIRST_TOTAL = f'Now {g1(MASS)} of mix. Type the new total printed under the Sheet\'s Total; the amounts follow.'      # by total: the words of the Sheet's line, and not its Total
SCALED_REC = SCALED_LINE(ING['factor'], ING['roundedTotal'])
MADE = {x['name']: SHORT.get(x['name'], x['rounded']) for x in ING['rows']}; MADE_TOTAL = sum(MADE.values())
assert ING['roundedTotal'] == 1601 and MADE_TOTAL == 1599 and BACK['totals'] == 2001
H2 = '<h2 class="region-name">Ingredients</h2>'
def rec_line(line, words='', key='', new=True): return f'<p class="sc-body ingredient-table__scale{" lb-new" if new else ""}" data-measure="{key}">{line}{" " + words if words else ""}</p>'
def rec(page, line='', choice='', scaled=False, made=False):
    """A captured record page with the scale line under the Ingredients heading, the choice under it, the plan at the batch's scale and, in the pen, the amounts typed."""
    m = REC[page]['html']; assert m.count(H2) == 1; m = m.replace(H2, H2 + line + choice)
    if scaled:
        for x in ING['rows']:
            now, new = amt(x['now']), amt(x['rounded']); lab = f'<tr aria-label="{x["name"]}, {now}'
            assert m.count(lab) == 1, lab
            i = m.index(lab); j = m.index('</tr>', i); t = m[i:j].replace(lab, lab.replace(now, new))
            t = t.replace(f'<span class="ingredient-table__plan-grams">{now}</span>', f'<span class="ingredient-table__plan-grams">{new}</span>'); assert f'>{new}</span></td>' in t, x['name']
            if made and page == 'pen': t = t.replace('as made, grams"></textarea>', f'as made, grams">{MADE[x["name"]]:g}</textarea>')
            if page == 'saved':
                was = f'{2 * x["now"]:g} g'; t = t.replace(f'as made {was}', f'as made {MADE[x["name"]]:g} g').replace(f'<span class="sheet-hand">{was}</span>', f'<span class="sheet-hand">{MADE[x["name"]]:g} g</span>')
            m = m[:i] + t + m[j:]
        m = m.replace(f'Total, plan {MASS} grams', f'Total, plan {g1(ING["roundedTotal"])[:-2]} grams').replace(f'<span class="ingredient-table__plan-grams">{g1(MASS)}</span>', f'<span class="ingredient-table__plan-grams">{g1(ING["roundedTotal"])}</span>')
        if page == 'saved':
            t = '<td class="ingredient-table__col-numeric"><span class="sheet-hand">1601.0 g</span>'; assert m.count(t) == 1        # the saved Total takes the pen's own live-total class, or two four-digit totals touch
            m = m.replace('as made 1601.0 grams', f'as made {MADE_TOTAL:.1f} grams').replace(t, f'<td class="ingredient-table__col-numeric ingredient-table__live-total"><span class="sheet-hand">{g1(MADE_TOTAL)}</span>')
        elif made: m = m.replace('ingredient-table__live-total"></td>', f'ingredient-table__live-total"><span class="sheet-hand">{g1(MADE_TOTAL)}</span></td>')
    if page == 'saved':
        a = 'churned 12 Dec 2026</span><span class="notebook-upright__meta">Not yet tasted'; assert m.count(a) == 1
        if scaled: m = m.replace(a, f'churned 12 Dec 2026</span><span class="notebook-upright__meta"><span class="lb-new" data-measure="recMeta">{fx(ING["factor"])}</span> · Not yet tasted')
        m = re.sub(r'<p class="page-status"[^>]*>Batch saved\.</p>', '', m)
    return m
def rec_panel(by, value, lines, ingredient=None, key='recPanel'):
    return panel(by, lines, value, ingredient, key=key).replace(NOW(MASS), REC_FIRST_TOTAL if by == BY_TOTAL else REC_FIRST)
REC_SCROLL = 560; TOP = REC['penBoxes']['.ingredient-table-region']['y']
def build_record():
    n = len(ING['rows']); pct = lambda k: f'{100 * BACK[k] / BACK["totals"]:.0f}%'
    asb = sec('Before this is built · not a target',
              f'The Record batch pen as built, on Coconut, version 2, for a batch made from the {fx(ING["factor"])} print on BS_Print. The plan beside each field is the recipe as written, so every amount typed from that print is twice its plan and the Total reads 1601.0 g beside {g1(MASS)}.',
              bleed(window(REC['head']['html'], REC['typed']['html'], REC_SCROLL, 860, 'rec0')), cap('As built: all ten amounts read as changes, and none is one'))
    where = sec('Where it starts',
                f'One line under Ingredients, above the first amount, so it is read before anything is typed: "{AS_WRITTEN_LINE}" and the Word "{OPEN}". It is the print route\'s own line, word for word (BS_Print). A batch made from an unscaled print needs nothing here: type the amounts as today.',
                bleed(window(REC['head']['html'], rec('pen', rec_line(AS_WRITTEN_LINE, word(False), 'recLine')), REC_SCROLL, 500, 'rec1')), cap('Record batch opens as written · the new line, framed'))
    open_ = sec('Say which print you made it from',
                f'Mark\'s answer of 2026-12-22 (decide-bsize-record-factor-source): the maker says it in the pen, from a number on the Sheet. "{OPEN}" opens the same choice as in the version pen and at print. The Sheet on the counter says Coconut Milk 400 g; type that and every other amount follows. '
                f'For a print scaled by total, the number is the new total the Sheet names under its Total ({amt(TOT["to"])}), not the Total itself ({g1(TOT["roundedTotal"])}); the first line says so. '
                f'The churned and machine lines are left out: the batch is already made.',
                bleed(window(REC['head']['html'], rec('pen', rec_line(AS_WRITTEN_LINE, word(False)), rec_panel(BY_ONE, f'{ING["to"]:g}', LINES_CAN[:2], ING['name'])), REC_SCROLL, 860, 'rec2')),
                cap(f'"{BY_ONE}" · {ING["name"]} · {amt(ING["to"])}, as the Sheet prints it · {fx(ING["factor"])}'),
                row(cell(f'"{BY_TOTAL}" · {TOT["to"]:g} g, for a print scaled by total', '<div class="asb" style="width:528px">' + rec_panel(BY_TOTAL, f'{TOT["to"]:g}', LINES_TOT[:2], key='recTotal') + '</div>', None, 'lb-stage--frame', 'width:576px')))
    after = sec('Scaled: the plan is the amounts on the print',
                f'After {DO} the plan beside each field is the scaled amount, the same number the Sheet printed. An amount typed as printed equals its plan. A real difference still shows as one: here {n - 1} amounts match and Dextrose is {amt(160)} of {amt(162)}, so the Total is {g1(MADE_TOTAL)} beside {g1(ING["roundedTotal"])}. '
                'The shares and the Balance do not move at × 2.',
                bleed(window(REC['head']['html'], rec('pen', rec_line(SCALED_REC, word(False) + btn(RESET, 'word'), 'recScaled'), scaled=True, made=True), REC_SCROLL, 860, 'rec3')),
                cap(f'"{SCALED_REC}" · "{OPEN}" to change it, "{RESET}" to drop it'))
    saved = sec('Saved',
                f'The batch keeps its scale. The same line stands above the table, without its Words, wherever this batch\'s amounts show, and Batches names it: "{fx(ING["factor"])} · Not yet tasted". The other batch, made as written, shows no line and the amounts as written. Correct opens the pen with the scale in place.',
                bleed(window(REC['head']['html'], rec('saved', rec_line(SCALED_REC, key='recSaved'), scaled=True), REC_SCROLL, 700, 'rec4')), cap('After Save batch · the line and the mark in Batches, framed'))
    notes = sec('Notes', 'What is decided, the words and the rules.',
                box('Decided', ['Mark, 2026-12-21, decide-bsize-batch-from-scaled-print: record-knows-factor, "The batch records the factor, and its plan is the scaled amounts".']),
                box('Decided: how the pen learns the factor (decide-bsize-record-factor-source: say-it-in-pen, 2026-12-22)', [
                    'Mark: "You say it in Record batch: Scale, then a number from the Sheet; the Sheet also prints the number you asked for". Nothing new is kept before the batch is saved, and it works whichever device printed.',
                    f'<b>By total:</b> the Sheet\'s line on BS_Print now reads "{SHEET_LINE(TOT["factor"], True, TOT["to"])}" The pen\'s field is "{NEW_TOTAL}", the same words, and typing {amt(TOT["to"])} is always exact.',
                    f'<b>Why not the Total.</b> Over all {BACK["totals"]:,} whole totals from half to three times this recipe, the Total printed on the Sheet gives back every amount in {pct("fromPrintedTotal")} of them (off by at most {BACK["worstFromTotalG"]:g} g in the rest), and the printed factor in {pct("fromPrintedFactor")} (at most {BACK["worstFromFactorG"]:g} g).',
                    f'<b>By one ingredient:</b> the ingredient the print was scaled to is printed exactly in its own row, and typing it is always exact. At a whole factor (× 2) any row is.',
                    f'<b>Open:</b> the Sheet does not say which ingredient that was. {OTHER_ROW}',
                    '<b>Not chosen:</b> the app remembers the last scaled print; the maker types the printed factor.']),
                tbox('The words', tbl(['Where', 'Words'], [
                    ['Line, as written', f'"{AS_WRITTEN_LINE}" "{OPEN}" (BS_Print\'s)'], ['Line, scaled', f'"{SCALED_REC}" "{OPEN}" "{RESET}" (BS_Print\'s)'], ['Line, on a saved batch', 'the same, without the Words'],
                    ['The choice', 'as in the pen (BS_Pen), but for its first line'], ['Its first line', f'By one ingredient "{REC_FIRST}" · by total "{REC_FIRST_TOTAL}" (new)'], ['Batches', f'"{fx(ING["factor"])} · Not yet tasted" (new)']])),
                box('Rules', [
                    'The plan is the scaled amounts, rounded as the print rounds them. As made stays blank until the maker types; a blank amount counts as its plan in the Total, as today, and that plan is now the scaled one.',
                    f'Amounts already typed stay as typed when the scale changes. "{RESET}" puts the plan back and keeps them too.',
                    'The version as written never changes. Next version and Print sheet still start from it as written.',
                    'The Balance and Watch for read the scaled amounts. At × 2 the Balance is the same; Watch for is not always (Guar is 0.5 g as written and 1 g here). Watch for is not drawn.',
                    SUPERSEDED,
                    'The recipe page opens on its newest batch, as built. So after a × 2 batch it opens with the × 2 amounts, and this line says so and gives the total as written.']),
                box('For the build, after v2.1', [
                    'The batch keeps the exact scale, not the two decimals shown. That is a change to the batch record\'s shape: it follows the update pattern (.planning/notes/2026-12-13-update-pattern.md). Batches made before it read as written.',
                    'Existing destination, the recipe page: one line under the Ingredients heading and the In-place choice under it, 12 and 20 above the table; the factor first in the Batches row\'s small line. Existing tokens only.',
                    f'The saved Total takes the class the pen\'s Total already has (ingredient-table__live-total). As built, two four-digit totals stand {pm("totalAsBuilt")} px apart in WebKit once saved and read as one number; with it, {pm("totalGap")} px. Any recipe of 1000 g or more meets this today; a × 2 batch makes it common.']),
                box('Measured (the board as a plain page, 1366; WebKit, Chrome in brackets where it differs)', [
                    f'The line as written {both("recLine.box")}; scaled {both("recScaled.box")}; the choice {both("recPanel.box")} by one ingredient, {both("recTotal.box")} by total; the table is {both("recTable.box")}. Nothing wider than its column: {both("recOverflow")}.',
                    'Not verified: nothing on the iPad or any device; nothing built; no screen reader run; Tab order not walked.']))
    return board('Record batch from a scaled print', (f'Drawn 2026-12-21 for Mark\'s look. 1366 only. Not approved. For a milestone after v2.1; nothing is built from it now. Mark\'s answer of that day (decide-bsize-batch-from-scaled-print): the batch records the factor, and its plan is the scaled amounts. '
                 f'The pages are the build\'s own markup and CSS (a scratch build of main at {REC["commit"]}, Playwright WebKit, 1366, coarse pointer), on the recipe BS_Print uses: Coconut, version 2, {g1(MASS)}, printed {fx(ING["factor"])}. Redrawn 2026-12-22 for Mark\'s answer on decide-bsize-record-factor-source (say-it-in-pen). Purple words and frames are notes and are not in the app.'),
                 asb, where, open_, after, saved, notes)

TITLES = {'BS_Record': 'Balance and batch size · 3 · Record batch from a scaled print · 1366 (for Mark\'s look)',
          'BS_Pen': 'Balance and batch size · 1 of 2 · Scale in the version pen · 1366 (for Mark\'s look)',
          'BS_Print': 'Balance and batch size · 2 of 2 · Scale at print, the version unchanged · 1366 (for Mark\'s look)'}
BUILD = (('BS_Pen', build_pen), ('BS_Print', build_print), ('BS_Record', build_record))
assert all(len(t) < 120 for t in TITLES.values())

def build_boards(out, plain=False):
    sizes = {}
    for key, fn in BUILD:
        c = css(p16.NOTE4 + REC_CSS if key == 'BS_Record' else '')            # BS_Pen stays byte for byte as published
        if plain: c = c.replace(p15.CAVEAT_BLOB, p15.CAVEAT_LOCAL)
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
        raw = open(sys.argv[1]).read(); cv = json.loads(raw); sizes = build_boards(out); B = cv['boards']; N = cv.setdefault('notes', {})
        page = next((p['id'] for p in cv['pages'] if p['name'] == PAGE_NAME), None)
        if page is None:
            page = 'page-%d' % (max(int(p['id'].split('-')[1]) for p in cv['pages'] if re.fullmatch(r'page-\d+', p['id'])) + 1)
            cv['pages'].insert(1 if cv['pages'] and cv['pages'][0]['id'] == 'page-home' else 0, {'id': page, 'name': PAGE_NAME})      # pages newest first, after Home
        x = 0
        for key, _ in BUILD:
            fn = key + '.dc.html'; w, h = sizes[key]
            B[fn] = {**dict(page=page, x=x, y=0), **B.get(fn, {}), 'w': w, 'h': h, 'title': TITLES[key]}
            if fn not in cv['order']: cv['order'].append(fn)
            x = B[fn]['x'] + w + 240
        N['bs-title'] = {**dict(x=0, y=-300), **N.get('bs-title', {}), **dict(maxW=4578, text='Balance and batch size: batch size (drawn 2026-12-21, redrawn that day with Scale as the only word, decide-bsize-words; for Mark\'s look). Scale in the Next version pen and save a new version (BS_Pen), or scale only the print (BS_Print). Record batch from a scaled print (BS_Record), drawn the same day (decide-bsize-batch-from-scaled-print). BS_Print and BS_Record redrawn 2026-12-22: a print scaled by total names the total asked for (decide-bsize-record-factor-source). Freezing goal not drawn: it starts with a calibration spike.', kind='title1', page=page)}
        if 'bs-title' not in cv.get('noteOrder', []): cv.setdefault('noteOrder', []).append('bs-title')
        json.dump(cv, open(out + '/project/canvas.json', 'w'), indent=1 if raw.startswith('{\n "') else None, ensure_ascii=False); print(page, {k: B[k + '.dc.html'] for k, _ in BUILD})
