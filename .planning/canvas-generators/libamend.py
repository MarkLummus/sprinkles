# Sid, 2026-11-30: the control library amendment that design round 2 needed (14-CONTEXT D-19; sketch 018 decisions 38 to 40, APPROVED by Mark 2026-11-30, in chat).
# One source for the rules: controls.py draws them on LIB_Pieces2 (scoped under .sc-amended, so the "before the amendment" panels stay as they were), and policy.py draws the
# policy page with them (scoped under .asb, after the build's own stylesheet). Every value reads an existing token; no new token. Written as the library's own CSS files would carry
# them: 38 and 40 belong in ReadingLayout.css, 39 is a new piece (Steps.css).
AMEND_CSS = '''
.sc-read .sc-h1{margin-block-end:var(--gap-xs)}
.sc-read .sc-body + .sc-body,.sc-read .sc-body + .sc-steps,.sc-read .sc-steps + .sc-body{margin-top:var(--gap-s)}
.sc-steps{margin:0;padding:0;list-style:none;max-width:var(--measure-prose);font-family:var(--face-grotesk);font-size:var(--app-notebook-size-body)}
.sc-step{display:grid;grid-template-columns:auto 1fr;column-gap:var(--gap-s);align-items:baseline}
.sc-step + .sc-step{margin-top:var(--gap-s)}
.sc-step__n{font-size:var(--app-notebook-size-body);font-weight:600;line-height:var(--app-notebook-desc-leading);font-variant-numeric:tabular-nums;color:var(--app-text)}
.sc-step__lead{font-weight:600}
'''

def steps(items):
    """The Steps piece's markup: an ordered list kept a list for VoiceOver (WebKit drops the list role from a list with no marker unless role="list" is set), each step a number
    the screen reader skips (the list already says "1 of 3") and a Body paragraph, led by its name in 600 when it has one. items: [(lead or None, words), ...]."""
    lead = lambda l: '<span class="sc-step__lead">' + l + '</span> ' if l else ''
    li = ''.join('<li class="sc-step"><span class="sc-step__n" aria-hidden="true">%d</span><p class="sc-body">%s%s</p></li>' % (i, lead(l), w) for i, (l, w) in enumerate(items, 1))
    return f'<ol class="sc-steps" role="list">{li}</ol>'
