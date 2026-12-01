# Sid, 2026-11-29 (v2.1 design round 1, COMP-02: the whole control library in one pass; the brief is .planning/notes/2026-11-29-v21-control-inventory-draft.md at 85d8b2ab).
# Four boards on the canvas page "v2.1 control library". APPROVED by Mark 2026-11-29 (look-v21-control-library-settled, decide-v21-lib-sheet-link-and-fold-states); snapshot 018. 1366 only.
#   LIB_Actions   Button (Filled, Outline, Word), Link (Inline, Standalone, Back), the Place as built (bar, fly-out, tab row), the Bar status item with its five Status marks.
#   LIB_Forms     Field, Text field (text, number with unit, date), Prose field, Menu, Checkbox, Radio, Segmented, Axis mark, Chip toggle.
#   LIB_Pieces    Heading, State block, In-place choice, Entry row, State panel, Result line, Page notice, Fold row, Reading layout, Announcer.
#   LIB_Sheet     what step 1 measured on the read Sheet and in print, and the Sheet looks that leaves standing: Link, Fold row, Heading. No Button, no Word.
#   Since 2026-11-30 the canvas holds LIB_Actions and LIB_Pieces in two parts each (LIB_Actions2 from the Bar status item on, LIB_Pieces2 from the State panel on), each part
#   below the first, since the canvas keeps a board to 8000px; snapshot018.py joins them back into the four sketch files (see TITLES). Mark, 2026-11-30: the Word is ink and links
#   stay blue (decision 37; decide-v21-lib-word-vs-link-look); controls-word-ink-measure.mjs measures it:
#   node controls-word-ink-measure.mjs <the four sketch files before> <measure out>   -> controls-word-ink-measure.json, which the notes of boards 1 and 3 read.
# After the critique review of 2026-11-28 (Mark, 2026-11-29, in chat): five settled fixes (the version name message, the Required hint, the visible caption, the Fold row's target markup, the Page
# title's focus on arrival) and two questions drawn as options. Mark answered both on 2026-11-30 and they are drawn as the one look: the exclamation mark leads every field error
# (LIB_Forms; decide-v21-lib-error-leading-mark) and the Word's 44px target is a hit area behind the word (LIB_Actions; decide-v21-lib-word-hit-area). controls-fix-measure.mjs measures both.
# Every state is a static variant side by side (the canvas ignores `hidden` and real hover). Every library value reads a token of app/src/styles/tokens.css; a value no token
# carries is a PROPOSED token, declared once in LIB below (.sc) and named on the board. "As built" pieces are the build's own markup (controls-capture.mjs, WebKit, coarse, a
# scratch build of main at 85d8b2ab) under the app's own stylesheets, scoped to .asb (1366) and .asb393 (the tab row). Purple words are notes, not in the app.
# On 2026-11-30 Mark decided three more on Mark's List, drawn here: the Outline button's label, pressed and busy, takes --app-blue-pressed (decision 34;
# decide-p13-outline-pressed-label-contrast); every App-look link but Inline takes the Word's 44px hit area (decision 35; decide-p13-link-hit-area); Escape closes the In-place
# choice as Cancel does (decision 36; decide-p13-in-place-choice-escape, a note on LIB_Pieces). controls-fix-measure.mjs measures 34 and 35 (outline, links).
#   node controls-measure.mjs <dist> <commit> ; node controls-capture.mjs <dist> <commit> ; python3 controls.py measure <out> ; node controls-board-measure.mjs <out> [chromium] ;
#   python3 controls.py <canvas.json read from the artifact root> <out>
# Run every step with SPRINKLES_STYLES set to a folder holding tokens.css, app.css, notebook.css, shell.css and home.css from app/src/styles at da2d8301 (git show), the styles the
# boards were drawn against. Phase 13 adds the proposed tokens to app/src/styles/tokens.css, so the live folder no longer regenerates the served boards byte for byte (2026-11-30).
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from cssscope import TOK, APPC, NBC, SHELLC, APP_ROOT, resolve_media, scope_css
import printstart
HOMEC = open(os.path.join(APP_ROOT, 'home.css')).read() + '\n'
CAP = json.load(open(HERE + '/controls-capture.json'))
MEAS = json.load(open(HERE + '/controls-measure.json'))
BM = json.load(open(HERE + '/controls-board-measure.json')) if os.path.exists(HERE + '/controls-board-measure.json') else {}
FX = json.load(open(HERE + '/controls-fix-measure.json')) if os.path.exists(HERE + '/controls-fix-measure.json') else {}
AM = json.load(open(HERE + '/libamend-measure.json')) if os.path.exists(HERE + '/libamend-measure.json') else {}   # the amendment of 2026-11-30 (decisions 38 to 40, approved by Mark 2026-11-30 in chat), libamend-measure.mjs
from libamend import AMEND_CSS, steps as am_steps
esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')

# ---- contrast, for the notes -----------------------------------------------------------------------------------------------------------------------------------------------------
def _lum(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]; return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
def ratio(a, b):
    la, lb = sorted((_lum(a), _lum(b)), reverse=True); return '%.2f:1' % ((la + 0.05) / (lb + 0.05))

# ---- the proposed tokens: the only values on these boards that tokens.css does not carry ------------------------------------------------------------------------------------------
PROPOSED = [
    ('--app-blue-hover', '#136ed0', 'a Filled button under the pointer. The value --app-blue-text-on-subtle already carries (the blue companion scaled by 0.94). White on it reads %s.' % ratio('#136ed0', '#ffffff'), 'new name, existing value'),
    ('--app-blue-pressed', '#1163bc', 'a Filled button pressed, and held while busy; the Outline button\'s label, pressed and busy (Mark, 2026-11-30). The blue companion scaled by 0.85. White on it reads %s; on the subtle surface it reads %s.' % (ratio('#1163bc', '#ffffff'), ratio('#1163bc', '#f3f4f2')), 'NEW COLOUR'),
    ('--app-surface-pressed', 'var(--app-divider)', 'a Place or the Bar status item pressed: one step under the subtle surface. #d6dad7, the divider\'s own value.', 'new name, existing value'),
    ('--app-control-edge', 'var(--app-text-secondary)', 'the grey border of a segmented option, a scale stop, the box and the dot. #595959, as built on the segmented options and the chip\'s box; %s on white.' % ratio('#595959', '#ffffff'), 'new name, existing value'),
    ('--app-size-box', '16px', 'the one size of the checkbox, the chip\'s box and the radio\'s dot. The value --app-notebook-checkbox-size already carries.', 'new name, existing value'),
    ('--app-radius-box', 'var(--app-radius-rail)', 'the box\'s 4px corner (Mark, decision 5). The rail mark\'s own value.', 'new name, existing value'),
    ('--app-field-w-figure', '64px', 'a number field beside its unit. 56 held "−12.5" at 6px padding; the one App field has 10px, so the box needs 8 more.', 'NEW SIZE'),
    ('--app-radius-word', 'var(--app-radius-rail)', 'the corner of a word, a link or a heading, which shows only as the corner of its focus ring. 4px, the rail mark\'s own value. As built a word has no radius and its ring is square.', 'new name, existing value'),
    ('--app-pad-word', '4px', 'the room a word or a link keeps on each side inside its focus ring, taken back by an equal negative margin so the word does not move. The value --gap-field-unit carries.', 'new name, existing value'),
    ('--focus-outline-offset-inline', '0px', 'the ring\'s distance from a link inside a sentence, where the ring must stay inside the word space. Everywhere else the ring keeps --focus-outline-offset (2px).', 'NEW VALUE'),
    ('--app-col-page', '640px', 'the one column of a page that is read and acted on (the State block, the Entry rows, the In-place choice). The value --sheet-pen-w carries.', 'new name, existing value'),
]
PROP_DECL = ''.join('%s:%s;' % (n, v) for n, v, _, _ in PROPOSED)

# ---- the library's own rules. Written unscoped; every selector takes the .sc prefix below, so each outranks the app's bare a{} and button{} rules where an as-built piece holds one.
LIB = '''
.sc-btn{box-sizing:border-box;appearance:none;-webkit-appearance:none;display:inline-flex;align-items:center;justify-content:center;min-height:var(--touch-min);margin:0;padding:var(--gap-s) var(--gap-m);border:var(--app-rule-row) solid var(--app-blue-text);border-radius:var(--app-radius-control);background:var(--app-blue-text);color:var(--app-background);font-family:var(--face-grotesk);font-size:var(--app-size-meta);font-weight:600;line-height:normal;white-space:nowrap;text-decoration:none;cursor:pointer}
.sc-btn.is-hover{background:var(--app-blue-hover);border-color:var(--app-blue-hover)}
.sc-btn.is-pressed,.sc-btn.is-busy{background:var(--app-blue-pressed);border-color:var(--app-blue-pressed)}
.sc-btn.optb.is-hover{background:var(--app-blue-text);border-color:var(--app-blue-text)}
.sc-btn.optb.is-pressed{background:var(--app-blue-text-on-subtle);border-color:var(--app-blue-text-on-subtle)}
.sc-btn.optc.is-hover{background:var(--app-blue-text);border-color:var(--app-blue-text);border-width:var(--rule-hover);padding:calc(var(--gap-s) + var(--app-rule-row) - var(--rule-hover)) calc(var(--gap-m) + var(--app-rule-row) - var(--rule-hover))}
.sc-btn.optc.is-pressed{background:var(--app-blue-text);border-color:var(--app-blue-text);border-width:var(--rule-hover);padding:calc(var(--gap-s) + var(--app-rule-row) - var(--rule-hover)) calc(var(--gap-m) + var(--app-rule-row) - var(--rule-hover))}
.sc-btn--outline{background:var(--app-background);color:var(--app-blue-text)}
.sc-btn--outline.is-hover,.sc-btn--outline.is-pressed,.sc-btn--outline.is-busy{border-color:var(--app-blue-text);border-width:var(--rule-hover);padding:calc(var(--gap-s) + var(--app-rule-row) - var(--rule-hover)) calc(var(--gap-m) + var(--app-rule-row) - var(--rule-hover));background:var(--app-background)}
.sc-btn--outline.is-pressed,.sc-btn--outline.is-busy{background:var(--app-surface-subtle);color:var(--app-blue-pressed)}
.is-focus{outline:var(--focus-outline-width) solid var(--app-text);outline-offset:var(--focus-outline-offset)}

.sc-link{box-sizing:border-box;appearance:none;-webkit-appearance:none;display:inline-block;margin:0 calc(-1 * var(--app-pad-word));padding:0 var(--app-pad-word);border:none;border-radius:var(--app-radius-word);background:none;color:var(--app-blue-text);font-family:var(--face-grotesk);font-size:var(--app-size-meta);font-weight:600;line-height:var(--sheet-leading-control);text-decoration:underline;text-decoration-thickness:var(--rule-ink-field);text-underline-offset:var(--offset-link-underline);white-space:nowrap;cursor:pointer}
.sc-link--word{color:var(--app-text)}
.sc-link.is-hover{text-decoration-thickness:var(--rule-baseline)}
.sc-link.is-pressed{text-decoration-thickness:var(--rule-hover)}
.sc-link.is-current{color:var(--app-text);font-weight:700;text-decoration:none}
.sc-link--inline{display:inline;margin:0;padding:0;font-size:inherit;font-weight:400;line-height:inherit;white-space:normal}
.sc-link--inline.is-focus{outline-offset:var(--focus-outline-offset-inline)}
.sc-link--inline.is-spaced{margin-inline:var(--app-pad-word)}
.sc-link--back{display:inline-flex;align-items:center;gap:var(--gap-hair);text-decoration:none}
.sc-link--back span{text-decoration:underline;text-decoration-thickness:var(--rule-ink-field);text-underline-offset:var(--offset-link-underline)}
.sc-link--back.is-hover span{text-decoration-thickness:var(--rule-baseline)}
.sc-link--back.is-pressed span{text-decoration-thickness:var(--rule-hover)}
.sc-link--back svg{width:var(--app-size-icon);height:var(--app-size-icon);flex:none}
.sc-link[data-look="sheet"]{margin:0;padding:0;border-radius:0;color:var(--sheet-ink);font-size:var(--sheet-size-table-body);font-weight:400;line-height:normal}
.sc-link[data-look="sheet"].is-current{font-weight:700}
.sc-h1.is-focus,.sc-lead.is-focus,.sc-h2.is-focus,.sc-h3.is-focus{margin-inline:calc(-1 * var(--app-pad-word));padding-inline:var(--app-pad-word)}
.sc-words{display:flex;flex-wrap:wrap;align-items:center;gap:var(--gap-m)}
.sc-link:not(.sc-link--inline):not([data-look="sheet"]){position:relative}
.sc-link:not(.sc-link--inline):not([data-look="sheet"]):not(.is-current)::after{content:"";position:absolute;top:50%;left:50%;width:100%;min-width:var(--touch-min);height:var(--touch-min);transform:translate(-50%,-50%)}

.sc-status{box-sizing:border-box;display:inline-flex;align-items:center;gap:var(--gap-xs);min-height:var(--touch-min);padding:var(--gap-s) var(--gap-m);border-radius:var(--app-radius-control);background:none;color:var(--app-text);font-family:var(--face-grotesk);font-size:var(--app-size-meta);font-weight:400;line-height:normal;white-space:nowrap;text-decoration:none;cursor:pointer}
.sc-mark{width:var(--app-size-icon);height:var(--app-size-icon);flex:none;color:var(--app-text)}
.sc-status.is-hover{background:var(--app-surface-subtle)}
.sc-status.is-pressed{background:var(--app-surface-pressed)}
.sc-status.is-current{background:var(--app-surface-subtle);font-weight:600}
.sc-status.is-attention{border:var(--app-rule-row) solid var(--app-text);padding:calc(var(--gap-s) - var(--app-rule-row)) calc(var(--gap-m) - var(--app-rule-row))}
.shell__place.is-hover{background:var(--app-surface-subtle)}
.shell__place.is-pressed{background:var(--app-surface-pressed)}

.sc-field{box-sizing:border-box;display:flex;flex-direction:column;align-items:flex-start;gap:var(--app-notebook-gap-hairline);font-family:var(--face-grotesk)}
.sc-caption{font-size:var(--app-size-label);font-weight:600;letter-spacing:var(--app-tracking-label);line-height:var(--sheet-leading-section);text-transform:uppercase;color:var(--app-text-secondary)}
.sc-helper{font-size:var(--sheet-type-control);line-height:var(--sheet-leading-helper);color:var(--app-text-secondary);margin:0}
.sc-feedback{font-size:var(--app-size-label);line-height:var(--sheet-leading-helper);color:var(--app-text-secondary);margin:0}
.sc-feedback.is-error{font-size:var(--sheet-type-control);font-weight:600;color:var(--app-text)}
.sc-feedback.has-mark{display:flex;align-items:flex-start;gap:var(--gap-xs)}
.sc-feedback.has-mark .sc-mark{margin-block:calc((var(--sheet-leading-helper) * var(--sheet-type-control) - var(--app-size-icon)) / 2)}
.sc-input{box-sizing:border-box;appearance:none;-webkit-appearance:none;display:block;width:100%;min-height:var(--touch-min);margin:0;padding:var(--app-notebook-field-pad-x);border:var(--app-rule-row) solid var(--app-divider);border-radius:var(--app-radius-control);background-color:var(--app-background);color:var(--app-text);font-family:var(--face-grotesk);font-size:var(--sheet-type-note);font-variant-numeric:tabular-nums;line-height:var(--sheet-leading-field);resize:none;overflow:hidden;white-space:nowrap}
.sc-input.is-hover{border-width:var(--rule-hover);padding:calc(var(--app-notebook-field-pad-x) + var(--app-rule-row) - var(--rule-hover))}
.sc-input.is-invalid{border:var(--rule-hover) solid var(--app-text);padding:calc(var(--app-notebook-field-pad-x) + var(--app-rule-row) - var(--rule-hover))}
.sc-input.is-edge{border-color:var(--app-control-edge)}
.sc-input.is-blue{color:var(--sheet-pen-blue)}
.sc-input--figure{width:var(--app-field-w-figure);text-align:right}
.sc-input--date{width:var(--sheet-field-w-date);height:var(--touch-min);padding-block:0;display:inline-flex;align-items:center}
.sc-input--prose{min-height:calc(3 * var(--sheet-leading-note) * var(--sheet-type-note) + 2 * var(--app-notebook-field-pad-x) + 2 * var(--app-rule-row));line-height:var(--sheet-leading-note);white-space:pre-wrap;font-variant-numeric:normal}
.sc-input--menu{padding-right:calc(var(--app-notebook-field-pad-x) + var(--gap-select-chevron-room));background-image:linear-gradient(45deg,transparent 50%,var(--app-text) 50%),linear-gradient(135deg,var(--app-text) 50%,transparent 50%);background-position:calc(100% - var(--sheet-inset-select-chevron-x)) calc(50% - var(--sheet-inset-select-chevron-y) + var(--sheet-size-select-chevron) / 2),calc(100% - var(--sheet-inset-select-chevron-x) + var(--sheet-size-select-chevron)) calc(50% - var(--sheet-inset-select-chevron-y) + var(--sheet-size-select-chevron) / 2);background-size:var(--sheet-size-select-chevron) var(--sheet-size-select-chevron),var(--sheet-size-select-chevron) var(--sheet-size-select-chevron);background-repeat:no-repeat;cursor:pointer}
.sc-input--menu.is-hover,.sc-input--menu.is-invalid{padding-right:calc(var(--app-notebook-field-pad-x) + var(--gap-select-chevron-room) + var(--app-rule-row) - var(--rule-hover))}
.sc-unitrow{display:flex;align-items:center;gap:var(--gap-xs)}
.sc-unit{font-size:var(--app-size-meta);color:var(--app-text-secondary)}
.sc-list{box-sizing:border-box;margin:var(--gap-hair) 0 0;padding:var(--gap-xs) 0;border:var(--app-rule-row) solid var(--app-divider);border-radius:var(--app-radius-control);background:var(--app-background);font-size:var(--sheet-type-note);line-height:var(--sheet-leading-field)}
.sc-list div{padding:var(--gap-xs) var(--app-notebook-field-pad-x)}

.sc-check{box-sizing:border-box;appearance:none;-webkit-appearance:none;display:inline-flex;align-items:center;gap:var(--app-notebook-gap-tight);min-height:var(--touch-min);margin:0;padding:0;border:none;border-radius:var(--app-radius-box);background:none;color:var(--app-text);font-family:var(--face-grotesk);font-size:var(--app-size-meta);font-weight:400;line-height:var(--sheet-leading-control);cursor:pointer}
.sc-box{box-sizing:border-box;flex:none;display:inline-flex;width:var(--app-size-box);height:var(--app-size-box);border:var(--rule-graduation) solid var(--app-control-edge);border-radius:var(--app-radius-box);background:var(--app-background);color:var(--app-blue-text)}
.sc-box svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:var(--rule-hover);stroke-linecap:round;stroke-linejoin:round}
.sc-dot{box-sizing:border-box;flex:none;display:inline-flex;align-items:center;justify-content:center;width:var(--app-size-box);height:var(--app-size-box);border:var(--rule-graduation) solid var(--app-control-edge);border-radius:50%;background:var(--app-background)}
.sc-dot i{display:block;width:calc(var(--app-size-box) / 2);height:calc(var(--app-size-box) / 2);border-radius:50%;background:var(--app-blue-text)}
.sc-check.is-hover .sc-box,.sc-check.is-hover .sc-dot,.sc-check.is-pressed .sc-box,.sc-check.is-pressed .sc-dot{border-width:var(--rule-hover)}
.sc-check.is-pressed .sc-box,.sc-check.is-pressed .sc-dot{background:var(--app-surface-subtle)}
.sc-check.is-invalid .sc-box{border:var(--rule-hover) solid var(--app-text)}
.sc-box.s13{width:var(--sheet-size-lead-mark);height:var(--sheet-size-lead-mark)}
.sc-box.s20{width:var(--app-size-icon);height:var(--app-size-icon)}
.sc-box.is-fill{background:var(--app-blue-text);border-color:var(--app-blue-text);color:var(--app-background)}
.sc-group{display:flex;flex-direction:column}
.sc-group--row{flex-direction:row;flex-wrap:wrap;column-gap:var(--gap-defect-col)}

.sc-head{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-s);min-height:var(--sheet-caption-line-h)}
.sc-seg{display:inline-flex;isolation:isolate}
.sc-seg__opt{box-sizing:border-box;position:relative;display:inline-flex;align-items:center;justify-content:center;min-width:var(--touch-stop-width);min-height:var(--touch-min);padding:var(--sheet-seg-pad-y) var(--sheet-seg-pad-x);margin-left:calc(-1 * var(--rule-ink-field));border:var(--rule-ink-field) solid var(--app-control-edge);background:var(--app-background);color:var(--app-text);font-family:var(--face-grotesk);font-size:var(--app-size-meta);line-height:var(--sheet-leading-control);white-space:nowrap;cursor:pointer}
.sc-seg__opt:first-child{margin-left:0;border-top-left-radius:var(--app-radius-control);border-bottom-left-radius:var(--app-radius-control)}
.sc-seg__opt:last-child{border-top-right-radius:var(--app-radius-control);border-bottom-right-radius:var(--app-radius-control)}
.sc-seg__opt.is-picked{z-index:1;background:var(--app-blue-text);border-color:var(--app-blue-text);color:var(--app-background)}
.sc-seg__opt.is-hover,.sc-seg__opt.is-pressed{z-index:2;border-width:var(--rule-hover);padding:calc(var(--sheet-seg-pad-y) + var(--rule-ink-field) - var(--rule-hover)) calc(var(--sheet-seg-pad-x) + var(--rule-ink-field) - var(--rule-hover))}
.sc-seg__opt.is-pressed{background:var(--app-surface-subtle)}
.sc-seg__opt.is-focus{z-index:3}
.sc-seg--stops .sc-seg__opt{width:var(--touch-stop-width);padding:0}
.sc-anchors{display:flex;justify-content:space-between;width:var(--sheet-track-stop-narrow);margin-top:var(--gap-hair);font-size:var(--sheet-type-control);color:var(--app-text-secondary)}
.sc-axis-state{font-size:var(--app-size-label);color:var(--app-text-secondary);margin-right:auto}

.sc-h1{margin:0;font-family:var(--face-grotesk);font-size:var(--app-size-title);font-weight:800;letter-spacing:var(--app-tracking-name);line-height:var(--app-notebook-name-leading);color:var(--app-text)}
.sc-lead{margin:0;font-family:var(--face-grotesk);font-size:var(--app-size-lead-name);font-weight:700;letter-spacing:var(--app-tracking-name);line-height:var(--app-notebook-name-leading);color:var(--app-text)}
.sc-h2{margin:0;font-family:var(--face-grotesk);font-size:var(--app-notebook-identity-size);font-weight:600;line-height:var(--sheet-leading-section);color:var(--app-text)}
.sc-h3{margin:0;font-family:var(--face-grotesk);font-size:var(--app-size-meta);font-weight:600;line-height:var(--app-notebook-pen-cue-line-h);color:var(--app-text)}
.sc-h1,.sc-lead,.sc-h2,.sc-h3{width:fit-content;max-width:100%;border-radius:var(--app-radius-word)}
.sc-body{margin:0;max-width:var(--measure-prose);font-family:var(--face-grotesk);font-size:var(--app-notebook-size-body);line-height:var(--app-notebook-desc-leading);color:var(--app-text)}
.sc-body--quiet{color:var(--app-text-secondary)}
.sc-result{margin:0;font-family:var(--face-grotesk);font-size:var(--app-size-meta);line-height:var(--sheet-leading-helper);color:var(--app-text)}
.sc-advice{max-width:var(--measure-prose)}
.sc-advice .sc-body{margin-top:var(--gap-hair)}

.sc-state{box-sizing:border-box;display:flex;align-items:center;column-gap:var(--gap-m);width:var(--app-col-page);padding:var(--gap-m);border:var(--app-rule-row) solid var(--app-text);border-radius:var(--app-radius-control);font-family:var(--face-grotesk)}
.sc-state__mark{flex:none;width:var(--app-size-lead-name);height:var(--app-size-lead-name);align-self:flex-start;margin-top:var(--gap-hair);color:var(--app-text)}
.sc-state__words{flex:1 1 auto;min-width:0}
.sc-state__words .sc-body{margin-top:var(--gap-hair)}
.sc-state__words .sc-result{margin-top:var(--gap-xs)}
.sc-choice{box-sizing:border-box;width:var(--app-col-page);margin-top:var(--gap-s);padding:var(--gap-m);border:var(--app-rule-row) solid var(--app-divider);border-radius:var(--app-radius-control);font-family:var(--face-grotesk)}
.sc-choice__warn{display:flex;align-items:flex-start;gap:var(--gap-xs);margin:var(--gap-xs) 0 0;font-size:var(--app-notebook-size-body);line-height:var(--app-notebook-desc-leading);color:var(--app-text)}
.sc-choice__warn .sc-mark{margin-top:var(--gap-hair)}
.sc-acts{display:flex;flex-wrap:wrap;align-items:center;gap:var(--gap-s);margin-top:var(--gap-m)}
.sc-entries{width:var(--app-col-page);margin:0;padding:0;list-style:none;border-bottom:var(--app-rule-row) solid var(--app-divider)}
.sc-entry{box-sizing:border-box;display:grid;grid-template-columns:1fr auto;align-items:center;column-gap:var(--gap-m);padding:var(--gap-s) 0;border-top:var(--app-rule-row) solid var(--app-divider);font-family:var(--face-grotesk)}
.sc-entry__what{margin:0;font-size:var(--app-notebook-size-body);font-weight:600;line-height:var(--app-notebook-desc-leading);color:var(--app-text)}
.sc-entry__acts{display:flex;align-items:center;gap:var(--gap-m)}
.sc-panel{box-sizing:border-box;padding:var(--gap-page);font-family:var(--face-grotesk);background:var(--app-background)}
.sc-panel .sc-h1{margin:var(--gap-l) 0 var(--gap-s)}
.sc-panel .sc-count{margin:var(--gap-s) 0 0;font-size:var(--app-size-meta);font-weight:600;font-variant-numeric:tabular-nums;color:var(--app-text)}
.sc-panel .sc-acts{margin-top:var(--gap-m)}
.sc-section{margin-top:var(--gap-l)}
.sc-section > .sc-h2{margin-bottom:var(--gap-s)}
.sc-read{box-sizing:border-box;padding:var(--gap-page);background:var(--app-background);font-family:var(--face-grotesk)}
.sc-read .sc-h1{margin:var(--gap-s) 0 var(--gap-hair);max-width:var(--measure-prose)}
.sc-read .sc-date{margin:0 0 var(--gap-l);font-size:var(--app-size-meta);color:var(--app-text-secondary)}
.sc-read .sc-h2{margin:var(--gap-l) 0 var(--gap-xs)}
.sc-bars{max-width:var(--measure-prose)}
.sc-bars i{display:block;height:var(--gap-xs);margin:calc(var(--gap-s) + var(--gap-hair)) 0;border-radius:var(--app-radius-sprinkle);background:var(--app-surface-subtle)}
'''
LIB = '.sc{' + PROP_DECL + '}\n' + scope_css(LIB, '.sc') + scope_css(AMEND_CSS, '.sc .sc-amended')   # the amendment's rules (approved 2026-11-30) apply inside .sc-amended: the Reading layout panels; the "before the amendment" panels stand outside it

# ---- the board's own notes (not the app): purple words, hairline frames ---------------------------------------------------------------------------------------------------------
NOTE = '''
.lb{box-sizing:border-box;width:1366px;padding:48px 48px 72px;background:#ffffff;color:#141414;font-family:var(--face-grotesk)}
.lb-title{margin:0;font:800 34px/40px var(--face-grotesk);letter-spacing:-0.02em}
.lb-sub{margin:8px 0 0;max-width:1180px;font:400 15px/22px var(--face-grotesk);color:#595959}
.lb-sec{margin-top:56px;padding-top:14px;border-top:2px solid #141414}
.lb-sec > h3{margin:0;font:700 22px/28px var(--face-grotesk)}
.lb-sec > p{margin:4px 0 0;max-width:1180px;font:400 14px/20px var(--face-grotesk);color:#595959}
.lb-sub2{margin:28px 0 0;font:600 14px/20px var(--face-grotesk);color:#141414}
.lb-sub2 small{display:block;max-width:1180px;font:400 13px/19px var(--face-grotesk);color:#595959}
.lb-row{display:flex;flex-wrap:wrap;align-items:flex-start;gap:28px 36px;margin-top:16px}
.lb-cell{display:flex;flex-direction:column;align-items:flex-start;gap:8px}
.lb-tag{font:600 11px/15px var(--face-grotesk);color:#7a2e8e;white-space:nowrap}
.lb-tag b{font-weight:600;padding:0 5px;margin-left:4px;border-radius:3px;background:#7a2e8e;color:#ffffff}
.lb-say{max-width:300px;font:400 12px/16px var(--face-grotesk);color:#7a2e8e;white-space:normal}
.lb-stage{box-sizing:border-box;display:flex;align-items:center;min-height:60px;padding:8px 0}
.lb-stage--sheet{padding:16px 20px;background:var(--sheet-ground)}
.lb-stage--frame{display:block;padding:0;border:1px solid #d6dad7;overflow:hidden}
.lb-stage--bleed{display:block;padding:0;margin-left:-48px;width:1366px}
.lb-hit-after::after{outline:1px dashed #7a2e8e;outline-offset:0}
.lb-box{box-sizing:border-box;margin-top:20px;padding:14px 18px;border:1px dashed #7a2e8e;border-radius:6px;max-width:1270px;font:400 13px/19px var(--face-grotesk);color:#141414}
.lb-box h4{margin:0 0 6px;font:700 14px/20px var(--face-grotesk);color:#7a2e8e}
.lb-box p{margin:0 0 4px}
.lb-box ul,.lb-box ol{margin:4px 0 0;padding-left:20px}
.lb-box li{margin:2px 0}
.lb-box b{font-weight:600}
.lb-box code{font:400 12px/18px ui-monospace,Menlo,monospace}
.lb-table{border-collapse:collapse;margin-top:8px;font:400 13px/18px var(--face-grotesk)}
.lb-table td,.lb-table th{padding:5px 14px 5px 0;border-bottom:1px solid #d6dad7;text-align:left;vertical-align:top}
.lb-table th{font-weight:600}
.lb-table code{font:400 12px/18px ui-monospace,Menlo,monospace}
.asb .shell__head,.asb .shell__rail,.asb .shell__tabs,.asb393 .shell__tabs,.asb .page-status,.asb .page-status-anchor{position:static}
.asb .shell__rail{height:auto;inset:auto;overflow:visible}
.asb393 .shell__tabs{position:relative}
.asb .page-status{margin:0}
.asb .notebook{display:block;min-height:0;max-width:none;margin:0;padding:0}
.asb .notebook-body{display:block;margin:0;padding:0}
.asb .notebook-log{padding:0;width:auto}
.asb .recipe-page{display:block;min-height:0}
'''

def built_css():
    def scoped(W, coarse, cls):
        pc = ''.join(resolve_media(c, W, coarse) for c in (TOK, APPC, NBC, SHELLC, HOMEC)); pc = re.sub(r'(^|\})(\s*):root\s*\{', r'\1\2body{', pc); return scope_css(pc, cls)
    return scoped(1366, True, '.asb') + scoped(393, True, '.asb393')
def board_css(built): return resolve_media(TOK, 1366, True) + (built_css() if built else '') + NOTE + LIB + '[hidden]{display:none !important}'

# ---- layout helpers ---------------------------------------------------------------------------------------------------------------------------------------------------------------
def cell(tag, html, say=None, stage='', style='', flag=None):
    if flag == 'proposed': flag = None   # nothing drawn on these boards is proposed any longer: Mark approved them as drawn, 2026-11-29 (the Invalid look on look-v21-control-library-settled; the Sheet-look link and both fold rows on decide-v21-lib-sheet-link-and-fold-states), and answered the two questions of the review on 2026-11-30
    f = f'<b>{flag}</b>' if flag else ''
    return f'<div class="lb-cell"><span class="lb-tag">{tag}{f}</span><div class="lb-stage {stage}" style="{style}">{html}</div>{f"<span class=lb-say>{say}</span>" if say else ""}</div>'
def row(*cells): return '<div class="lb-row">' + ''.join(cells) + '</div>'
def sub(title, small=''): return f'<div class="lb-sub2">{title}{f"<small>{small}</small>" if small else ""}</div>'
def sec(title, desc, *parts): return f'<section class="lb-sec"><h3>{title}</h3><p>{desc}</p>{"".join(parts)}</section>'
def box(title, body): return f'<div class="lb-box"><h4>{title}</h4>{body}</div>'
def decided(title, text, on='2026-11-29'): return box(f'Decided · Mark, {on} · {title}', f'<p>{text}</p>')
PROP = '<b>proposed</b>'
def board(title, subtitle, *parts, into=None):
    """A board. Its sections stand in one div.lb-part (no style of its own), so snapshot018.join can put a continuation board's sections back into the board it continues (the canvas keeps
    a board to 8000px tall, Mark 2026-11-30). A continuation's lb-part names its main board and the height of the joined sketch file. An element, not a comment: the canvas's editor
    rewrites a board's markup when Mark saves it (seen 2026-11-30 on LIB_Actions), and a parser finds an element in what it writes."""
    j = f' data-join-into="{into}" data-join-height="{int(BM.get("heights", {}).get(into, 3000))}"' if into else ''
    return f'<div class="lb sc"><p class="lb-title">{title}</p><p class="lb-sub">{subtitle}</p><div class="lb-part"{j}>{"".join(parts)}</div></div>'
SUBTITLE = 'v2.1 design round 1 (COMP-02), drawn 2026-11-29 from the confirmed inventory. 1366 only. Every state is a still drawing beside the others. Purple words are notes and are not in the app. No disabled state anywhere (decision 6): a control that cannot act says so in words, or shows busy. Focus is the ink ring, 2px, 2px off, in both looks; on a link inside a sentence it sits on the link. Approved by Mark 2026-11-29, the Invalid look and the Sheet-look link and fold row states included. Two questions opened after the review of 2026-11-28 were answered by Mark on 2026-11-30 and are drawn as the one look: the exclamation mark leads every field error (board 2), and the Word\'s 44px target is a hit area behind the word (board 1). On 2026-11-30 he also decided that the Word is ink and links stay blue (decision 37; boards 1, 2 and 3).'
SPLIT = ' On the canvas this board stands in two parts, the second below the first, since the canvas keeps a board to 8000px; the sketch file joins them.'

# ---- the Status marks: the shell's own icon grammar (viewBox 24, stroke 1.5, no fill, drawn 20px) --------------------------------------------------------------------------------
def svg(inner, cls='sc-mark'): return f'<svg class="{cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">{inner}</svg>'
MARKS = {'tick': '<path d="M5 12.5l4.5 4.5L19 7.5"></path>', 'circle': '<circle cx="12" cy="12" r="7"></circle>', 'up': '<path d="M12 20V5"></path><path d="M6 11l6-6 6 6"></path>',
         'slash': '<circle cx="12" cy="12" r="7"></circle><line x1="7.05" y1="7.05" x2="16.95" y2="16.95"></line>', 'bang': '<path d="M12 4.5v10"></path><circle cx="12" cy="19" r="1.2"></circle>'}
MARK_NAME = {'tick': 'Tick', 'circle': 'Open circle', 'up': 'Arrow up', 'slash': 'Circle with slash', 'bang': 'Exclamation mark'}
mark = lambda k, cls='sc-mark': svg(MARKS[k], cls)
BACK = svg('<path d="M14.5 6l-6 6 6 6"></path>', 'sc-back')
TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"></path></svg>'

def btn(words, cls=''): return f'<button type="button" class="sc-btn {cls}" tabindex="0">{words}</button>'
def obtn(words, cls=''): return btn(words, 'sc-btn--outline ' + cls)
def word(words, cls='', look='app'): return f'<button type="button" class="sc-link sc-link--word {cls}" data-look="{look}" tabindex="0">{words}</button>'
def link(words, cls='', look='app'): return f'<a class="sc-link {cls}" data-look="{look}" tabindex="0">{words}</a>'
def back(words, cls=''): return f'<a class="sc-link sc-link--back {cls}" tabindex="0">{BACK}<span>{words}</span></a>'
def status(k, words, cls=''): return f'<a class="sc-status {cls}" tabindex="0">{mark(k)}{words}</a>'
def states(fn, words, names=('Rest', 'Hover', 'Pressed', 'Focus'), classes=('', 'is-hover', 'is-pressed', 'is-focus'), flags=(None, 'proposed', 'proposed', None), say=()):
    say = list(say) + [None] * len(names); return [cell(n, fn(words, c), say[i], flag=flags[i] if i < len(flags) else None) for i, (n, c) in enumerate(zip(names, classes))]

# ==== board 1: actions and places ====================================================================================================================================================
def asb(html, cls='asb', style=''): return f'<div class="{cls}" style="{style}">{html}</div>'
def bar(item='', search_current=False):
    h = CAP['headSearch']['html'] if search_current else CAP['head']['html']; assert '<div class="shell__tools">' in h
    return asb(h.replace('<div class="shell__tools">', '<div class="shell__tools">' + item), style='width:1366px')
def place(words, cls='', style=''):
    m = re.search(r'<a tabindex="0" class="shell__place" href="/search"[^>]*>(<svg.*?</svg>)Search</a>', CAP['head']['html']); assert m
    return asb(f'<a tabindex="0" class="shell__place {cls}" style="{style}">{m.group(1)}{words}</a>')
def rail_place(slug, cls='', style=''):
    m = re.search(r'<a [^>]*class="shell__place shell__place--%s[^"]*"[^>]*>.*?</a>' % slug, CAP['rail']['html']); assert m, slug
    h = re.sub(r' aria-current="page"', '', m.group(0)).replace('class="shell__place', 'class="shell__place ' + cls + ' ')
    return h if not style else h.replace('<a ', f'<a style="{style}" ', 1)
FOCUS = 'outline:var(--focus-outline-width) solid var(--app-text);outline-offset:var(--focus-outline-offset)'
FOLDRING = FOCUS + ';border-radius:var(--app-radius-control);padding-inline:var(--gap-s);margin-inline:calc(-1 * var(--gap-s));width:calc(100% + 2 * var(--gap-s))'   # the Fold row's ring: the control corner, 12px room each side, the label kept on the column edge

def _sweep_says():
    f = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'controls-ring-sweep.json')
    if not os.path.exists(f): return 'not yet measured.'
    d = json.load(open(f)).get('now', {}); out = []
    for eng in ('webkit', 'chromium'):
        allr = [r for r in d.get(eng, []) if r['board'] != 'LIB_Sheet']; app = [r for r in allr if 'sc-seg__opt' not in r['el']]; low = [r for r in app if min(float(x[:-2]) for x in r['radius'].split()) < 4]
        out.append('%d App-look rings in %s, %d of them the excepted Segmented and Axis mark; of the other %d, %d under 4px' % (len(allr), 'WebKit' if eng == 'webkit' else 'Chrome', len(allr) - len(app), len(app), len(low)))
    return '; '.join(out) + '.'
SWEEP_SAYS = _sweep_says()
WORDS = lambda h: f'<span class="sc-words">{h}</span>'
INLINE_MEASURED = (lambda r: 'Measured on this board, ring to the nearest letter (WebKit, then Chrome; a minus is overlap): ' + '; '.join('%s before %s and %s, after %s and %s' % ({'a': 'as built', 'b': 'settled'}[k], r['webkit'][k][0], r['chromium'][k][0], r['webkit'][k][1], r['chromium'][k][1]) for k in 'ab') + '.' if r else '')(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'controls-ring-measure.json'))).get('inline') if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'controls-ring-measure.json')) else None)
WRAPNOTE = 'Measured on this board, WebKit and Chrome alike: one closed ring per line, every corner rounded. The two rings do not join.'

def fx(path, fmt='%s'):
    """A figure of controls-fix-measure.json, WebKit then Chrome, as 'a (b in Chrome)' or just 'a' when they agree."""
    def get(e):
        v = FX.get(e, {})
        for k in path.split('.'): v = v.get(k, {}) if isinstance(v, dict) else {}
        return None if v == {} else v
    f = lambda v: fmt % (tuple(v) if isinstance(v, list) else v)
    w, c = get('webkit'), get('chromium')
    if w is None: return 'not yet measured'
    return f(w) if w == c or c is None else '%s (%s in Chrome)' % (f(w), f(c))
def fxf(get, fmt='%s'):
    """As fx, for a figure found by a function of one engine's results (None when it is not there)."""
    f = lambda v: fmt % (tuple(v) if isinstance(v, list) else v)
    w, c = (get(FX[e]) if e in FX else None for e in ('webkit', 'chromium'))
    if w is None: return 'not yet measured'
    return f(w) if w == c or c is None else '%s (%s in Chrome)' % (f(w), f(c))
def lk(board, kind, text, key, cls=''):
    """One link's figure from controls-fix-measure.json's links (decision 35)."""
    return lambda E: next((l[key] for l in E.get('links', {}).get('all', []) if l['board'] == board and l['kind'] == kind and l['text'] == text and l['cls'] == cls), None)
WI = json.load(open(HERE + '/controls-word-ink-measure.json')) if os.path.exists(HERE + '/controls-word-ink-measure.json') else {}
def wif(get, fmt='%s'):
    """As fxf, for a figure of controls-word-ink-measure.json's run after the change (decision 37)."""
    f = lambda v: fmt % (tuple(v) if isinstance(v, list) else v)
    w, c = (get(WI[e]['after']) if e in WI and 'after' in WI[e] else None for e in ('webkit', 'chromium'))
    if w is None: return 'not yet measured'
    return f(w) if w == c or c is None else '%s (%s in Chrome)' % (f(w), f(c))
def word_ink_says():
    S = lambda k: (lambda R: R['summary'].get(k))
    st = lambda s: wif(lambda R: R['summary']['word_by_state'].get(s))
    return ('Measured on the four boards (WebKit; Chrome where it differs): ' + wif(S('words')) + ' Words, every one ' + wif(lambda R: ', '.join(R['summary']['word_colors'])) + ' with an ink underline. '
            'On what stands behind each: rest ' + st('rest') + ', hover ' + st('hover') + ', pressed ' + st('pressed') + ' (a Word\'s pressed look is the 2px underline, on no surface), focus ' + st('focus') + ', the ink ring on the same ground ' + wif(S('ring')) + '. '
            'No Word is drawn busy: busy is a box\'s state. Were a Word ever to stand on a grey, ink reads %s on the subtle surface (#f3f4f2) and %s on the pressed surface (#d6dad7), both over 4.5:1. ' % (ratio('#141414', '#f3f4f2'), ratio('#141414', '#d6dad7')) +
            'In blue the Word read ' + wif(lambda R: R['summary'].get('before_word_rest')) + ' on white. Every link stays ' + wif(lambda R: ', '.join(R['summary']['link_colors'])) + '. Nothing moved: ' + wif(S('moved')) + ' of ' + wif(S('compared')) + ' Words and links changed their box or their place in the cell.')
def word_ink_entry_says():
    e = lambda k: (lambda R: R['summary'].get('entry', {}).get(k))
    return ('Measured on this board (WebKit; Chrome where it differs): Clear reads ' + wif(e('clear')) + ' on the row\'s white, "Open batch" ' + wif(e('link')) + '. ' + wif(e('words')) + ' Words stand on this board, all Clear on the Entry rows; the State block and the In-place choice draw none (their actions are boxes). Nothing on the row moved.')
def outline_says():
    r = fxf(lambda E: sorted({o['ratio'] for o in E.get('outline', [])}) or None, '%s'); n = fxf(lambda E: len(E.get('outline', [])) or None)
    return 'measured on these boards: the label reads %s:1 on the subtle surface in all %s Outline pressed and busy cells' % (r.strip('[]'), n)
def overlap_says():
    """Where a link's hit area meets another control (decision 35); the Word's own meetings on board 2 are decision 32's and are said apart."""
    def get(E):
        L = lambda t: re.match(r'(standalone|back) ', t)
        o = [x for x in E.get('links', {}).get('overlaps', []) if L(x['a']) or L(x['b'])]
        return None if 'links' not in E else ('none' if not o else '; '.join('%s and %s, %s by %s' % (x['a'], x['b'], x['meet'][0], x['meet'][1]) for x in o))
    return fxf(get)
def build_actions():
    P = MEAS['pointer']
    filled = sec('Button · Filled', 'The one main action on a page. Blue companion fill and border, white label 14/600, 10px radius, 44px floor, 12 by 20 padding: the Notebook\'s and Home\'s filled action as built (measured 44 tall, border 1px rgb(20, 117, 221)). One look; Record batch in the log keeps its grey border until that page is swapped (COMP-04).',
        row(*states(btn, 'Send now', ('Rest', 'Hover', 'Pressed', 'Focus', 'Busy'), ('', 'is-hover', 'is-pressed', 'is-focus', 'is-busy'), (None, 'proposed', 'proposed', None, 'proposed'),
                    ('', 'Fill --app-blue-hover.', 'Fill --app-blue-pressed.', 'Ink ring, as built.', '')), ),
        row(cell('Busy: the label says what is happening', btn('Sending', 'is-busy'), 'The pressed fill, held. No spinner: the App has no motion for it. Announced through the Announcer; a second press does nothing.', flag='proposed'),
            cell('Real words', btn('Sign in again') + '&nbsp;&nbsp;' + btn('Update now') + '&nbsp;&nbsp;' + btn('Start') + '&nbsp;&nbsp;' + btn('Sign out and keep copy'), 'Short sentence-case labels, no articles.')))
    outline = sec('Button · Outline', 'Any other action. White fill, blue companion border and label, same box as Filled: the Notebook\'s outline action as built. Hover is the built rule (the Hover-Is-Weight Rule: border 1 to 2px, padding gives up the same, box unchanged at 44).',
        row(*states(obtn, 'Send now', ('Rest', 'Hover', 'Pressed', 'Focus', 'Busy'), ('', 'is-hover', 'is-pressed', 'is-focus', 'is-busy'), (None, None, 'proposed', None, 'proposed'),
                    ('', 'As built: 2px border.', '2px border, on --app-surface-subtle; the label takes --app-blue-pressed.', 'Ink ring, as built.', 'The pressed look, held.'))),
        row(cell('Busy', obtn('Sending', 'is-busy'), None, flag='proposed'), cell('Real words, Cancel first', obtn('Cancel') + '&nbsp;&nbsp;' + btn('Sign out and keep copy') + '&nbsp;&nbsp;' + obtn('Sign out and remove copy'), 'A row of actions: Cancel first, one Filled.'), cell('Others', obtn('Sign out') + '&nbsp;&nbsp;' + obtn('Clear') + '&nbsp;&nbsp;' + obtn('Try again'))),
        decided("the Outline button's label, pressed and busy", 'The pressed blue, --app-blue-pressed (#1163bc), the Filled button\'s pressed fill. No new colour (decide-p13-outline-pressed-label-contrast). The border stays the blue companion at 2px and the box does not change. In the blue companion the label read %s on the subtle surface; %s (WebKit; Chrome where it differs). The State block\'s Busy button on board 3 is one of them.' % (ratio('#1475dd', '#f3f4f2'), outline_says()), on='2026-11-30'))
    built3 = [('Today 1 · .text-control on paper', '<button type="button" class="text-control" tabindex="0">Clear</button>', 'Ink, 13/400, underline 1px, 2px off. 45 call sites; on the paper column.', 'asb'),
              ('Today 2 · .text-control in the log', '<div class="notebook"><aside class="notebook-log"><button type="button" class="text-control" tabindex="0">Clear</button></aside></div>', 'Blue companion, 14/600, underline 1px, 2px off (measured).', 'asb'),
              ('Today 3 · .notebook-link', '<button type="button" class="notebook-link" tabindex="0">Rename</button>', 'Blue companion, 14/600, underline at the browser\'s own thickness, 3px off (measured "auto").', 'asb')]
    wordsec = sec('Button · Word, and Link · Standalone: one drawing', 'A quiet action set as an underlined word (Clear, Correct, Rename). One drawing with the Standalone link, in two colours: the Word is App ink and the link the blue companion (Mark, 2026-11-30); size, weight, underline, states, focus ring and hit area are the same. It is a Button because it does something here, a Link when it goes somewhere (decision 10). Built in v2.1 for the Entry row\'s Clear (Mark, 2026-11-29). A word never does what cannot be taken back.',
        sub('The App\'s three drawings today, as built', 'The built stylesheet, the build\'s own classes.'),
        row(*[cell(t, asb(h), s) for t, h, s, c in built3]),
        sub('The one drawing', 'Today 2 with nothing left to the browser, in App ink (--app-text) since 2026-11-30: 14/600 (--app-size-meta), underline 1px (--rule-ink-field) 2px off (--offset-link-underline). A Standalone link is the same drawing in the blue companion (--app-blue-text). The word is its own height; a 44px hit area stands behind it from 724 up: an unseen box, 44 tall and at least 44 wide, centred on the word (a pseudo-element of the word; no new token). It takes the tap and draws nothing.'),
        row(*states(word, 'Clear', say=('', 'Underline 1.5px (--rule-baseline), as .text-control does today.', 'Underline 2px (--rule-hover).', 'Ink ring round the word, 4px corners (--app-radius-word), 4px room each side.')),
            cell('Hit area', word('Clear', 'lb-hit-after'), 'The dashed box is the hit area behind the word: where the engine says a tap lands on Clear, ' + fx('hit.hit', '%s by %s') + '. It is not drawn in the app.'),
            cell('Real words', WORDS(word('Clear') + word('Correct', 'is-focus') + word('Rename') + word('Record another')), 'Words in a row stand 20px apart (--gap-m). The ring reaches 8px, so 12px stay clear of the next word.')),
        decided("the word's one drawing, restated", 'Decision 13, restated (decide-v21-lib-word-vs-link-look, "Word in ink, links stay blue"): the Word is ink; links stay blue. App ink (--app-text, #141414), 14/600, underline 1px, 2px off, with a 44px hit area; a Standalone link is the same drawing in the blue companion (--app-blue-text). Size, weight, underline, states, focus ring and the 44px tap area stay as drawn. The built pages already work this way: their action words are ink and their links blue. ' + word_ink_says() + ' The three drawings as built stay above to show the difference.', on='2026-11-30'),
        decided("how the Word gets its 44px target", 'A hit area behind the word (decide-v21-lib-word-hit-area). An unseen box behind the word, 44 tall and at least 44 wide, centred on it, takes the tap. The word\'s own box, its focus ring, its row and any caption line it stands on stay as approved; nothing drawn changes. Measured on these boards by asking the engine what a tap lands on, every quarter pixel round the word (WebKit; Chrome where it differs): the word\'s box is ' + fx('hit.box', '%s by %s') + ' and a tap lands on Clear over ' + fx('hit.hit', '%s by %s') + ' whole pixels; the ring as drawn is ' + fx('hit.ring', '%s by %s') + '; a row of words is ' + fx('hit.row_h') + ' tall with the letters 20px apart; a caption line with Clear on it is ' + fx('hit.cap.head_h') + ' tall (board 2); an Entry row is ' + fx('hit.entry.row_h') + ' tall and the whole hit area lies inside it (board 3). Its one cost: the hit area reaches past a caption line, and a control that lies on top of it there takes those taps. Over an Axis mark the stop takes ' + fx('hit.axis.lost_to_option') + 'px, so Clear\'s target is ' + fx('hit.axis.hit', '%s by %s') + ' there. Not tapped with a finger; not seen on the iPad.', on='2026-11-30'),
        sub('The focus ring on a word or a link', 'Measured in the built app, WebKit and Chrome: the one ring (2px ink, 2px off) follows its control\'s corner. On a 10px control it is already rounded; on a word (Rename, radius 0) it is square in both engines.'),
        row(cell('Settled · rounded 4px, 4px room each side', WORDS(word('Clear', 'is-focus') + link('Privacy and network policy', 'is-focus')), 'The word takes a 4px corner and 4px room each side (--app-pad-word, taken back by a negative margin so the word does not move); the ring, 2px off, follows. Letters to ring: 6px each side, about 6 above and below. As built it was 2px each side.'),
            cell('For scale · a 10px control', obtn('Clear', 'is-focus'), 'As built.')),
        decided('the focus ring on a word or a link', 'Rounded, with room. App words, links and focused headings take a 4px corner (--app-radius-word) and 4px room each side inside the ring (--app-pad-word), so the ring stands 6px off the letters. Words and links in a row stand 20px apart (--gap-m), which leaves 12px clear of the ring. The Fold row in the App look takes the 10px control corner (board 3): no App ring is square, save the Segmented and Axis mark exception in the rule below. A link and a fold row on Sheet ground keep the square ring (board 4).'),
        box('Rule · The Round Ring Rule (Mark, 2026-11-29)', '<p><b>In the App look every focus ring has rounded corners. The only exceptions are two of the library\'s own, named below; a builder can reach no other.</b></p><ul><li><b>How the library forces it.</b> The ring is an outline, and an outline takes the corner of the element it is drawn on. So every App component that can take focus carries a corner of its own: the control corner (--app-radius-control, 10px) on a box, a field, a place or a full row; the word corner (--app-radius-word, 4px) on a word, a link, a heading that takes focus, and the box-and-word row of a checkbox, a radio or a chip.</li><li><b>The smallest corner allowed is 4px</b>, carried by --app-radius-word. Nothing that takes focus in the App look may compute to less on any corner.</li><li><b>Open, for Phase 13 planning: a fallback.</b> Not drawn, not tested and not decided: the library\'s one focus rule could also set the word corner at no weight, <code>:where(:focus-visible) { border-radius: var(--app-radius-word) }</code> inside the App look, so a new component that forgets its corner still gets a rounded ring. As written it would round a middle Segmented option and break the exception below, so either the two excepted controls opt out or the fallback goes. The rule does not depend on it.</li><li><b>The exception (Mark, 2026-11-29).</b> A Segmented option and an Axis mark stop keep the ring of their own joined shape: an end option 10px on its outer corners and square on its inner ones, a middle option square (board 2).</li><li><b>What a test can check</b> (Phase 13\'s scan): render each library control in the App look, give it focus, find the box that draws the ring, and fail if any of its four computed corner radii is under 4px, or if a component sets <code>border-radius: 0</code> on a box that draws a ring. It skips Segmented and Axis mark by name, and nothing else. Measured on these boards in WebKit and Chrome: ' + SWEEP_SAYS + '</li></ul><p style="margin-top:6px">The Sheet look is outside this rule: its ring is square (Mark, 2026-11-29; board 4).</p>'))
    linksec = sec('Link', 'Going somewhere. Visited is the same as rest, on purpose. Three variants.',
        sub('Standalone', 'A word or phrase on its own line or in a row. The Word\'s drawing above in the blue companion (--app-blue-text), with the Word\'s 44px hit area behind it (Mark, 2026-11-30). The colour tells a link from a Word: a link is blue, a Word is ink (decision 37).'),
        row(*states(link, 'Privacy and network policy'), cell('Current', link('Privacy and network policy', 'is-current'), 'The page you are on: bold ink, no underline, not a link (aria-current), as the upright list\'s row in view is built. Not a link, so no hit area.'),
            cell('Hit area', link('Privacy and network policy', 'lb-hit-after'), 'The dashed box is the hit area behind the link, 44 tall and as wide as the link: a tap lands on it over ' + fxf(lk('LIB_Actions', 'standalone', 'Privacy and network policy', 'hit', 'lb-hit-after'), '%s by %s') + '. It is not drawn in the app.'),
            cell('Real words', WORDS(link('Open batch') + link('Open version') + link('Enter Sheet code')), 'Letters 20px apart; the hit areas ' + fxf(lambda E: E.get('links', {}).get('row', {}).get('hit_gaps'), '%spx and %spx') + ' apart.')),
        sub('Inline', 'Inside a sentence. Takes the sentence\'s size and weight 400, in the blue companion with the same underline. The sentence is a sample; the policy\'s wording is round 2\'s.'),
        row(*[cell(n, f'<p class="sc-body" style="max-width:300px">What is sent is listed in the <a class="sc-link sc-link--inline {c}" tabindex="0">Privacy and network policy</a>.</p>', flag=f) for n, c, f in (('Rest', '', None), ('Hover', 'is-hover', 'proposed'), ('Pressed', 'is-pressed', 'proposed'), ('Focus', 'is-focus', None))],
            cell('Focus · wrapped over two lines', '<p class="sc-body" id="wrapfocus" style="max-width:250px">What is sent is listed in the <a class="sc-link sc-link--inline is-focus" tabindex="0">Privacy and network policy</a>.</p>', WRAPNOTE)),
        sub('The ring on a link inside a sentence', 'A sentence has no gap to give: the word space is about 4px and the full stop touches the link. ' + INLINE_MEASURED),
        row(*[cell(t, f'<p class="sc-body inl-{k}" style="max-width:420px">What is sent is listed in the <a class="sc-link sc-link--inline is-focus" style="{st}" tabindex="0">Privacy and network policy</a>. It is short.</p>', n) for k, t, st, n in (
            ('a', 'As built · the one ring, 2px off', 'outline-offset:var(--focus-outline-offset)', 'Reaches 4px. Touches the word before and covers the full stop.'),
            ('b', 'Settled · on the link, 0px off', '', 'Reaches 2px: clear of the word before. The full stop still sits under the ring line.'))]),
        decided('the ring on a link inside a sentence', 'On the link, 0px off (--focus-outline-offset-inline), for inline links only. It clears the neighbouring words; a full stop directly after the link still sits under the ring line. Every other ring keeps 2px.'),
        sub('Back', 'The way back from a page that is read. The Standalone link with one mark before it: a chevron in the shell\'s icon grammar (20px box, 1.5 stroke). The word names where it goes. "This device" is a working name; the page\'s name is still open (surfaces brief, decision 1).'),
        row(*states(back, 'This device'), cell('Hit area', back('This device', 'lb-hit-after'), 'The dashed box is the hit area behind the link: a tap lands on it over ' + fxf(lk('LIB_Actions', 'back', 'This device', 'hit', 'lb-hit-after'), '%s by %s') + '. It is not drawn in the app.')),
        decided('the tap area on every App link', 'Every App-look link but Inline takes the Word\'s 44px hit area (decide-p13-link-hit-area): the Standalone link, the Back link and the Entry row\'s link (board 3). The Word\'s rule, in the same CSS: an unseen box, 44 tall and at least 44 wide, centred on the link (a pseudo-element; no new token). It takes the tap and draws nothing: the link\'s box, its ring, its row and the Entry row stay as drawn. An Inline link has none, since it stands in a sentence; a Sheet-look link has none, since the Sheet is outside the App look; Current is not a link and has none. Measured on these boards by asking the engine what a tap lands on (WebKit; Chrome where it differs): "Privacy and network policy" is ' + fxf(lambda E: (lambda a: a[2:] if a else None)(lk('LIB_Actions', 'standalone', 'Privacy and network policy', 'at')(E)), '%s by %s') + ' and a tap lands on it over ' + fxf(lk('LIB_Actions', 'standalone', 'Privacy and network policy', 'hit'), '%s by %s') + '; Back "This device" over ' + fxf(lk('LIB_Actions', 'back', 'This device', 'hit'), '%s by %s') + '. Where a link\'s hit area meets another control on the four boards: ' + overlap_says() + '. (The Word\'s still meets an Axis mark stop and the longest Segmented option on board 2, as measured for decision 32; those take the taps where they meet.) Not tapped with a finger; not seen on the iPad.', on='2026-11-30'))
    # the Place, as built
    rail = CAP['rail']['html']
    P_s = MEAS['states']['home-places-open']
    placesec = sec('Place · as built', 'A destination in the bar, the fly-out and the tab row. Listed, drawn from the shell as built, and not built or changed in v2.1 (decision 8, COMP-04). Measured in WebKit at 1366, coarse pointer: icon 20px at 1.5 stroke, word 14/400, padding 12 by 20, radius 10, 44 tall; the bar is 57 tall with 6 by 48 padding and a 1px divider; its tools stand 20 apart (Search 111 wide at x 950.5, Import 108.4, Export 108.2, ending at 1318).',
        sub('The bar at 1366, as built'), row(cell('The shell\'s bar (the menu button shows because the nav is the fly-out from 724 to 1589)', bar(), stage='lb-stage--bleed')),
        sub('The fly-out (the rail) and the tab row, as built', 'The rail is 224 wide; at 1366 it is the fly-out, opened by the menu button, with the edge shadow. The tab row exists only below 724: measured at 393, 56 tall, tiles 78.6 by 55, icon over a 12px word. Home is the current place in the fly-out, Notebook in the tab row.'),
        row(cell('Fly-out, open, on Home', asb(rail, style='width:224px'), stage='lb-stage--frame'), cell('Tab row at 393, on Notebook', asb(CAP['tabs']['html'], 'asb393', 'width:393px'), 'Not a 1366 thing; shown so the Place is whole. More opens a panel of the same tiles.', stage='lb-stage--frame')),
        sub('States', 'Rest, focus and current are as built. As built a place has no hover and no pressed look (measured: nothing changes). Hover and pressed are the library\'s: Search, Import and Export take them when the status item lands in Phase 17 (Mark, 2026-11-29; a named exception to COMP-04). His answer names the bar\'s three tools; the rail and the tab row are drawn as built.'),
        row(cell('Rest · link', place('Search')), cell('Rest · button', asb(re.search(r'<button type="button" class="shell__place" tabindex="0">.*?Import</button>', CAP['head']['html']).group(0))),
            cell('Hover', place('Search', 'is-hover'), 'Subtle surface.', flag='proposed'), cell('Pressed', place('Search', 'is-pressed'), '--app-surface-pressed.', flag='proposed'), cell('Focus', place('Search', style=FOCUS), 'As built.'),
            cell('Current · in the bar', asb(re.search(r'<a [^>]*class="shell__place[^"]*"[^>]*href="/search"[^>]*>.*?</a>', CAP['headSearch']['html']).group(0)), 'As built on /search: subtle surface, weight 400. The bar\'s tools never take 600.'),
            cell('Current · in the rail', asb(f'<nav class="shell__rail shell__rail--open" style="padding:0;box-shadow:none;width:auto">{re.search(r"<a [^>]*shell__place--home.*?</a>", rail).group(0)}</nav>'), 'As built: subtle surface, 600, the on-subtle companion.')))
    # the Bar status item
    five = [('tick', 'Up to date'), ('circle', '3 changes waiting'), ('up', 'Sending'), ('slash', 'Offline'), ('bang', 'Sign in again')]
    bw = BM.get('bar', {})
    fit = (f'Measured on this board in WebKit: the longest line is {bw.get("longest_w", "?")} wide and starts at x {bw.get("longest_x", "?")} of 1366; the wordmark group ends at x {bw.get("lead_end", "?")}, so {bw.get("free", "?")}px stay clear. Search, Import and Export do not move ({bw.get("search_x", "?")} in every bar).') if bw else 'Not measured yet.'
    statussec = sec('Bar status item, with its five Status marks', 'Says in the bar what is true of this device\'s copy, and leads to its page. New in v2.1. A link in the Place\'s shape: mark 20px, words 14/400 in App ink, 12 by 20 padding, 10 radius, 44 tall. State is carried by the words, then the mark\'s shape, then an ink outline for needs attention; never by colour. The marks are still.',
        sub('Status mark · five shapes', 'A still drawing in App ink, hidden from screen readers. The shell\'s icon grammar: 24 viewBox drawn at 20px (--app-size-icon), 1.5 stroke, no fill. No states.'),
        row(*[cell(MARK_NAME[k], mark(k)) for k, _ in five], cell('In the State block, beside the lead line', f'<span style="display:inline-flex;gap:12px">{"".join(mark(k, "sc-state__mark") for k, _ in five)}</span>', 'The same drawing at the lead line\'s size (--app-size-lead-name, 28px). The stroke scales with it, to 1.75.')),
        sub('The five meanings', 'Data, not states of the control.'),
        row(*[cell(n, status(k, w, 'is-attention' if k == 'bang' else '')) for (k, w), n in zip(five, ('Up to date', 'Changes waiting', 'Sending', 'Offline', 'Needs attention'))]),
        sub('Two phrases', 'At most two, joined by a middle dot. It never wraps.'),
        row(cell('State and waiting count', status('slash', 'Offline · 3 waiting')), cell('State and update', status('tick', 'Up to date · Update ready')), cell('Attention and count', status('bang', 'Sign in again · 3 waiting', 'is-attention')), cell('The longest', status('bang', '3 things to look at · 12 waiting', 'is-attention'))),
        sub('States'),
        row(cell('Rest', status('circle', '3 changes waiting')), cell('Hover', status('circle', '3 changes waiting', 'is-hover'), 'Subtle surface.', flag='proposed'), cell('Pressed', status('circle', '3 changes waiting', 'is-pressed'), '--app-surface-pressed.', flag='proposed'),
            cell('Focus', status('circle', '3 changes waiting', 'is-focus')), cell('Current', status('circle', '3 changes waiting', 'is-current'), 'On its own page: subtle surface and 600, as a place in the rail.'),
            cell('Attention', status('bang', 'Update needed', 'is-attention'), '1px ink outline at the App radius, inside the box: the item does not grow.'), cell('Attention, focus', status('bang', 'Update needed', 'is-attention is-focus')), cell('Attention, current', status('bang', "Couldn't send", 'is-attention is-current'))),
        sub('In the bar at 1366', 'First in the tools group, left of Search, so its changing width grows into the empty middle. ' + fit),
        row(cell('Up to date', bar(status('tick', 'Up to date')), stage='lb-stage--bleed')), row(cell('Offline, with changes waiting', bar(status('slash', 'Offline · 3 waiting')), stage='lb-stage--bleed')),
        row(cell('The longest line, needs attention', bar(status('bang', '3 things to look at · 12 waiting', 'is-attention')), stage='lb-stage--bleed')), row(cell('On its own page: current', bar(status('tick', 'Up to date', 'is-current')), stage='lb-stage--bleed')),
        decided('hover and pressed beside the built places', "Search, Import and Export take the library's hover and pressed when the status item lands in the bar in Phase 17: a named exception to COMP-04, two CSS rules. Nothing changes at rest."),
        box('Also on this board, for Mark\'s eye', '<ul><li>On its own page the item takes weight 600 with the subtle surface (the brief). The built Search place takes the surface only, at 400. Both are drawn above; the item follows the rail, not the bar\'s tools.</li><li>The item is first in the bar\'s tools, so it is first in Tab order ahead of Search. That needs a Tab-walk on the iPad before it is called done (the brief\'s own note).</li></ul>'))
    seven = decided('hover and pressed in the App (inventory decision 7)', 'Weight where there is a line, surface where there is none. Hover (fine pointer only): a border goes 1 to 2px and an underline 1 to 1.5px, and the box never changes size; a Filled button takes a darker blue; a Place and the Bar status item take the subtle surface. Pressed shows on every pointer, so on the iPad too: Filled a darker blue again (--app-blue-pressed, #1163bc, the one new colour), Outline and the form boxes the subtle surface, a Place the divider grey, a word a 2px underline. Busy is the pressed look held, with the label changed.')
    return (board('Control library · 1 of 4 · Actions and places', SUBTITLE + SPLIT, seven, filled, outline, wordsec, linksec, placesec),
            board('Control library · 1 of 4, part 2 · Bar status item, and the tokens to add', 'Board 1 from the Bar status item on, below its first part, since the canvas keeps a board to 8000px. actions-and-places.html joins the two.', statussec, build_tokens(), into='LIB_Actions'))

def build_tokens():
    """Board 1's last section; it stands on the board's second part on the canvas (Mark, 2026-11-30)."""
    rows_ = ''.join(f'<tr><td><code>{n}</code></td><td><code>{v}</code></td><td>{kind}</td><td>{use}</td></tr>' for n, v, use, kind in PROPOSED)
    tokens = sec('Tokens to add in Phase 13 · the only values on the four boards that tokens.css does not carry', 'Everything else reads an existing token. No new face, shadow or motion. One new colour, one new size and one new offset; the rest are new names for values the file already holds.', f'<table class="lb-table"><tr><th>Token</th><th>Value</th><th>Kind</th><th>For</th></tr>{rows_}</table>')
    return tokens

# ==== board 2: form controls inside Field ============================================================================================================================================
def errmark(feedback): return f'<p class="sc-feedback is-error has-mark">{mark("bang")}<span>{feedback}</span></p>'   # every field error, a group's too: the exclamation Status mark leads (Mark, 2026-11-30)
def field(caption, control, helper=None, feedback=None, error=False, w=280):
    h = f'<p class="sc-helper">{helper}</p>' if helper else ''
    f = errmark(feedback) if error else f'<p class="sc-feedback">{feedback}</p>' if feedback else ''
    return f'<div class="sc-field" style="width:{w}px"><span class="sc-caption">{caption}</span>{h}{control}{f}</div>'
def text(value='', cls='', extra=''): return f'<textarea rows="1" class="sc-input {cls}" tabindex="0" {extra}>{value}</textarea>'
def date(value='', cls=''): return f'<input type="date" class="sc-input sc-input--date {cls}" value="{value}" tabindex="0">'
def menu(value, cls=''): return f'<select class="sc-input sc-input--menu {cls}" tabindex="0"><option>{value}</option></select>'
def figure(value, unit, cls=''): return f'<span class="sc-unitrow">{text(value, "sc-input--figure " + cls)}<span class="sc-unit">{unit}</span></span>'
def check(words, on=False, cls='', box=''): return f'<label class="sc-check {cls}"><span class="sc-box {box}">{TICK if on else ""}</span>{words}</label>'
def chip(words, on=False, cls=''): return f'<button type="button" class="sc-check {cls}" aria-pressed="{"true" if on else "false"}" tabindex="0"><span class="sc-box">{TICK if on else ""}</span>{words}</button>'
def radio(words, on=False, cls=''): return f'<label class="sc-check {cls}"><span class="sc-dot">{"<i></i>" if on else ""}</span>{words}</label>'
def seg(options, picked=None, mod=None, stops=False):
    mod = mod or {}; return f'<div class="sc-seg{" sc-seg--stops" if stops else ""}">' + ''.join(f'<label class="sc-seg__opt {"is-picked" if i == picked else ""} {mod.get(i, "")}">{o}</label>' for i, o in enumerate(options)) + '</div>'
def segfield(caption, options, picked=None, mod=None, clear=False, feedback=None, w=None):
    head = f'<div class="sc-head" style="width:100%"><span class="sc-caption">{caption}</span>{word("Clear") if clear else ""}</div>'
    f = errmark(feedback) if feedback else ''
    return f'<div class="sc-field" style="{f"width:{w}px" if w else ""}">{head}{seg(options, picked, mod)}{f}</div>'
def axis(name, picked=None, mod=None, numbered=True, low='soft', mid='right', high='hard'):
    state = f'<span class="sc-axis-state">({picked + 1})</span>' if picked is not None else ''
    head = f'<div class="sc-head" style="width:var(--sheet-track-stop-narrow)"><span class="sc-caption">{name}</span>{state}{word("Clear") if picked is not None else ""}</div>'
    anchors = f'<div class="sc-anchors"><span>{low}</span>{f"<span>{mid}</span>" if mid else ""}<span>{high}</span></div>'
    return f'<div class="sc-field">{head}{seg([str(i) if numbered else "" for i in range(1, 6)], picked, mod, stops=True)}{anchors}</div>'

def build_forms():
    fm = BM.get('forms', {})
    fieldsec = sec('Field', 'The frame every form control sits in: caption, an optional helper, the control, and one feedback line. The caption is the App label role (12/600, 0.08em, uppercase, secondary text), 4px above the control. The quiet "Required" hint and an error share one place: the error replaces the hint and never adds a second line. Not interactive itself.',
        row(cell('Without helper · rest', field('Recipe name', text('Pineapple'))), cell('With helper · rest', field('Recipe description', text('', 'sc-input--prose'), helper='A line or two a reader sees first.'), 'Helper: 13/400, secondary text, between caption and control.'),
            cell('Required', field('Recipe name', text(''), feedback='Required'), '"Required": 12/400, secondary text.'), cell('Invalid', field('Recipe name', text('', 'is-invalid'), feedback='Enter a recipe name.', error=True), 'The message takes the hint\'s place: 13/600, ink, led by the exclamation Status mark (20px, 6px before the words). The control\'s border goes to 2px ink. No red: the mark, the words and their weight carry it.', flag='proposed')),
        decided('the "Required" hint', 'It shows only while the field is empty and goes once the field is filled. A filled field has no line under it, as every Filled drawing on this board shows, until there is an error to say. Measured on this board: the field is ' + fx('mark.hint_field') + ' tall with the hint and ' + fx('mark.filled_field') + ' filled, so what stands under it moves up by the hint\'s line and its gap when the first letter is typed.'),
        decided('a visible caption on every field', 'No field stands without its caption in view. A placeholder or a screen-reader-only name is not a caption. A step field is a Field like any other; it has no drawing of its own.'),
        decided('a leading mark on a field error', 'The exclamation mark leads (decide-v21-lib-error-leading-mark). The library\'s exclamation Status mark (20px, --app-size-icon, 6px before the words) stands before every field error, the message of a Radio or Segmented group too, as the In-place choice\'s warning line already does. It is hidden from screen readers; the words carry it. A second line starts under the words, not under the mark. Measured on this board (WebKit; Chrome where it differs): the mark is ' + fx('mark.cells.field.mark', '%s by %s') + ' and the words start ' + fx('mark.cells.field.words_x') + 'px in from the field\'s edge, so a message has 26px less to stand in. A one-line message is ' + fx('mark.cells.field.msg_h') + ' tall, as it was without the mark, so the field keeps its height (' + fx('mark.cells.field.field_h') + '). In the 190 wide number field the long message takes ' + fx('mark.cells.figure.lines') + ' lines (2 without the mark) and the field is ' + fx('mark.cells.figure.field_h') + ' tall (104.6 without); the date field\'s message there takes ' + fx('mark.cells.date.lines') + ' lines (1 without) and its field is ' + fx('mark.cells.date.field_h') + ' tall (86.4 without). ' + fx('mark.marked') + ' of the ' + fx('mark.messages_drawn') + ' messages drawn on this board carry the mark; the Checkbox\'s Invalid cell draws its box only.', on='2026-11-30'))
    textsec = sec('Text field', 'One line of typed entry. One App look (decision 1): white, 1px divider border, 10px radius, 10px padding, 16px text, 44 tall. A one-line field is a one-row textarea, as built, so the iPad keeps Tab. Typed words are App ink. No disabled, no read-only.',
        sub('Text'), row(cell('Rest, empty', field('Recipe name', text(''))), cell('Hover', field('Recipe name', text('', 'is-hover')), 'Border 2px, padding gives up 1: the built rule.', flag='proposed'), cell('Focus', field('Recipe name', text('', 'is-focus')), 'Ink ring.'), cell('Filled', field('Recipe name', text('Olive Oil Ice Cream, circulator')))),
        row(cell('Required', field('Version', text(''), feedback='Required')), cell('Invalid', field('Version', text('', 'is-invalid'), feedback='Enter a version name.', error=True), flag='proposed'), cell('Filled, long', field('Recipe name', text('Mexican Chocolate with toasted milk powder and cinnamon')), 'One line, scrolled to the caret; never wraps.')),
        sub('Number with unit', 'A short figure, right-aligned, tabular, with its unit word beside the box in secondary text. ' + (f'Measured on this board in WebKit: "−12.5" needs {fm.get("figure_need", "?")}px of the box\'s {fm.get("figure_inner", "?")}px inside.' if fm else '')),
        row(cell('Rest, empty', field('Duration', figure('', 'minutes'), w=150)), cell('Filled', field('Duration', figure('42', 'minutes'), w=150)), cell('Filled, signed', field('Out of machine', figure('−12.5', '°C'), w=150)), cell('Hover', field('Duration', figure('42', 'minutes', 'is-hover'), w=150), flag='proposed'),
            cell('Focus', field('Duration', figure('42', 'minutes', 'is-focus'), w=150)), cell('Invalid', field('Out of machine', figure('−x', '°C', 'is-invalid'), feedback='Enter a temperature, such as −6, or leave blank.', error=True, w=190), 'With the mark the message takes ' + fx('mark.cells.figure.lines') + ' lines at 190 wide.', flag='proposed')),
        sub('Date', 'The browser\'s own date control in the field\'s box. ' + (f'Measured on this board in WebKit: a filled date needs {fm.get("date_need", "?")}px inside; the box gives {fm.get("date_inner", "?")}.' if fm else '') + ' So the date keeps its 120 (--sheet-field-w-date). In Chrome the date fits too but its calendar button is cut off (the control wants 137 inside). The iPad\'s own date control is device-unverified.'),
        row(cell('Rest, empty', field('Churned', date(''), w=150)), cell('Filled', field('Churned', date('2026-11-12'), w=150)), cell('Hover', field('Churned', date('2026-11-12', 'is-hover'), w=150), flag='proposed'), cell('Focus', field('Churned', date('2026-11-12', 'is-focus'), w=150)),
            cell('Required', field('Churned', date(''), feedback='Required', w=150)), cell('Invalid', field('Churned', date('', 'is-invalid'), feedback='Enter the date you churned.', error=True, w=190), 'With the mark the message takes ' + fx('mark.cells.date.lines') + ' lines at 190 wide (1 without).', flag='proposed')),
        box('What one field look costs, for Mark\'s eye', '<ul><li>Decision 1 gives every field 10px padding; the log\'s number and date fields were sized for 6px (56 and 120). Measured here: the date still fits its 120; a number box needs 64 (one token to add), since "−12.5" needs ' + str(fm.get('figure_need', '?')) + 'px and 56 leaves 34. The log\'s row of Churned, Out of machine and Duration then takes 120 + 120 + 64, leaving 46 of its 350 column for the two gaps, so it still stands on one line. Nothing changes in v2.1 (the log is not swapped, COMP-04).</li><li>The field\'s border is the divider grey as built: ' + ratio('#d6dad7', '#ffffff') + ' against white. It is found by its caption, and hover, focus and invalid all add weight. Drawn as built; the darker control edge is shown under Menu for comparison only.</li></ul>'))
    PROSE = 'Churned slowly today. The base was colder than usual going in, about 2 °C.'
    prosesec = sec('Prose field', 'Several lines of the maker\'s words. Always boxed in the App (decision 3): the Text field\'s box, three lines tall when empty, growing with its content, no resize grip. Typed in the grotesk at 16px with the note leading (1.5); the saved words are shown in the hand elsewhere, never typed in it.',
        row(cell('Rest, empty', field('At the machine', text('', 'sc-input--prose'))), cell('Hover', field('At the machine', text('', 'sc-input--prose is-hover')), flag='proposed'), cell('Focus', field('At the machine', text('', 'sc-input--prose is-focus'))), cell('Filled', field('At the machine', text(PROSE, 'sc-input--prose')))),
        row(cell('Filled, grown', field('How did it turn out?', f'<div class="sc-input sc-input--prose" style="white-space:normal">{PROSE} Texture came out smoother than batch 2, with less ice on the second day. Sweetness is right. The olive oil is clear but not loud.</div>'), 'Five lines: the box grows; nothing scrolls inside it.'),
            cell('Required', field('Why', text('', 'sc-input--prose'), feedback='Required')), cell('Invalid', field('Why', text('', 'sc-input--prose is-invalid'), feedback='Enter a version name.', error=True), 'Sample message; a prose field has no error of its own today.', flag='proposed')),
        decided('the colour of typed words in an App field', "App ink (--app-text) in every App field. The log's four prose fields and the version's Why type in sheet pen blue today; that is their built look until their pages are swapped (COMP-04)."))
    menusec = sec('Menu', 'Picking one from a long or changing list. The Text field\'s box with the built two-triangle chevron in App ink; the list itself stays the browser\'s. It shows the picked value. On the iPad the built Select parks focus beside the menu, and the ring is drawn on the menu.',
        row(cell('Rest, a value shown', field('Category', menu('All'), w=180)), cell('Hover', field('Category', menu('All', 'is-hover'), w=180), flag='proposed'), cell('Focus', field('Category', menu('All', 'is-focus'), w=180)), cell('Picked value', field('Style', menu('Philadelphia'), w=180)),
            cell('Invalid', field('Style', menu('No style', 'is-invalid'), feedback='Required', error=True, w=180), 'Sample: no menu has an error today.', flag='proposed')),
        row(cell('Open', field('Style', menu('Philadelphia', 'is-focus') + '<div class="sc-list" style="width:100%"><div>No style</div><div>Philadelphia</div><div>French</div><div>Gelato</div><div>Sorbet</div></div>', w=180), 'The list is the browser\'s own and is not designed: this box only stands in for it. On the iPad it is the system picker.'),
            cell('For comparison only: the control edge on a field', field('Category', menu('All', 'is-edge'), w=180), 'Border --app-control-edge (#595959, ' + ratio('#595959', '#ffffff') + '). Not proposed: fields stay as built.')))
    sizes = ''.join(f'<span style="display:inline-flex;flex-direction:column;gap:6px;margin-right:36px">{check("Skipped", False, box=b)}{check("Skipped", True, box=b)}<span class="lb-tag">{n}</span></span>' for b, n in (('s13', '13px · the chip today'), ('', '16px · recommended'), ('s20', '20px · the icon box')))
    checksec = sec('Checkbox, and the Chip toggle\'s box: one drawing', 'One yes or no. Decision 5: grey border (--app-control-edge, 1px), 4px corner, an app-blue tick (the blue companion, 2px stroke, round ends) on white. The word is 14/400 in App ink; the row is the 44px target. The same box leads a Chip toggle.',
        row(*[cell(n, check('Skipped', on, c), s, flag=f) for n, on, c, s, f in (('Rest', False, '', None, None), ('Hover', False, 'is-hover', 'Box border 2px, as built.', None), ('Pressed', False, 'is-pressed', 'On the subtle surface.', 'proposed'), ('Focus', False, 'is-focus', 'Ring round box and word.', None),
                                                                              ('Checked', True, '', None, None), ('Checked, hover', True, 'is-hover', None, None), ('Checked, focus', True, 'is-focus', None, None), ('Invalid', False, 'is-invalid', 'Box border 2px ink, with the Field\'s message and its mark (drawn under Field).', 'proposed'))]),
        decided("the box's one size", "16px (--app-size-box) for the checkbox, the chip's box and the radio's dot."))
    radiosec = sec('Radio', 'Picking one from a short list set out as a list. A dot the box\'s size with the same grey border; picked is a blue companion dot half as wide inside it. No stand-alone radio exists today. Invalid is said on the group, in the Field\'s feedback line.',
        row(*[cell(n, radio('Right in the middle', on, c), flag=f) for n, on, c, f in (('Rest', False, '', None), ('Hover', False, 'is-hover', None), ('Pressed', False, 'is-pressed', 'proposed'), ('Focus', False, 'is-focus', None), ('Picked', True, '', None), ('Picked, focus', True, 'is-focus', None))]),
        row(cell('A group, one picked', f'<div class="sc-field"><span class="sc-caption">Kind</span><div class="sc-group">{radio("Right in the middle", True)}{radio("Low to high")}</div></div>'),
            cell('A group, invalid', f'<div class="sc-field"><span class="sc-caption">Kind</span><div class="sc-group">{radio("Right in the middle")}{radio("Low to high")}</div>{errmark("Required")}</div>', 'The message only, led by the mark; the dots do not change.', flag='proposed')))
    MELT = ['Watery, weeping', 'Creamy puddle', 'Stable foam']; DRAW = ['Nothing to note', 'Not evaluated']
    segsec = sec('Segmented', 'Picking one of two to four short words (two and three exist today). Options are joined (decision 2): one hairline between neighbours, 10px corners on the outside only, grey border (--app-control-edge), 44 tall, 14/400. Picked fills the blue companion with a white word and sits on top. As built in the record pen (measured: border 1px rgb(89, 89, 89), outer corners 10, inner 0).',
        sub('Without Clear', 'The pick can be changed, not taken away.'),
        row(cell('Rest, none picked', segfield('Melt style', MELT)), cell('Picked', segfield('Melt style', MELT, 1)), cell('Hover on an option', segfield('Melt style', MELT, 1, {2: 'is-hover'}), 'Border 2px in place, above its neighbours: as built.'),
            cell('Pressed', segfield('Melt style', MELT, 1, {2: 'is-pressed'}), 'On the subtle surface.', flag='proposed')),
        row(cell('Focus on an option', segfield('Melt style', MELT, None, {0: 'is-focus'})), cell('Focus on the picked option', segfield('Melt style', MELT, 1, {1: 'is-focus'})), cell('Invalid', segfield('Kind', ['Right in the middle', 'Low to high'], feedback='Required'), 'On the group, with its message, led by the mark. The options do not change.'),
            cell('Two options', segfield('At draw', DRAW, 0))),
        sub('With Clear', 'Once something is picked, Clear stands at the end of the caption line as a Word, in ink. The caption line keeps its height, so picking moves nothing.'),
        row(cell('None picked: no Clear', segfield('At draw', DRAW, w=260)), cell('Picked', segfield('At draw', DRAW, 0, clear=True, w=260)), cell('Picked, the longest words', segfield('Exit consistency', ['Smooth ribbon', 'Wet, soupy', 'Chunky, separated'], 2, clear=True), 'No group of four exists today; three is the most.')))
    axissec = sec('Axis mark', 'A scale\'s five stops (the tasting battery). It follows the Segmented: five joined 44 by 44 boxes on the 216 track, picked filled. The caption line carries the picked stop in brackets and Clear; the words under the track name its ends, and its middle on a core scale.',
        sub('Core scale', 'Numbered stops; ends and middle named.'),
        row(cell('Rest (cleared)', axis('Hardness')), cell('Picked', axis('Hardness', 3)), cell('Hover on a stop', axis('Hardness', 3, {1: 'is-hover'})), cell('Pressed', axis('Hardness', 3, {1: 'is-pressed'}), flag='proposed'), cell('Focus', axis('Hardness', 3, {3: 'is-focus'}))),
        sub('Recipe\'s own scale', 'A Low to high scale: no numbers on the stops, only its two ends named, as built since 2026-11-16.'),
        row(cell('Rest (cleared)', axis('Chocolate', None, numbered=False, low='faint', mid=None, high='deep')), cell('Picked', axis('Chocolate', 4, numbered=False, low='faint', mid=None, high='deep')), cell('Focus', axis('Chocolate', None, {0: 'is-focus'}, numbered=False, low='faint', mid=None, high='deep'))))
    chipsec = sec('Chip toggle', 'Marking one of several that may all apply (problems). A button (aria-pressed) drawn as the Checkbox\'s box and a word; on is the tick. The word never bolds and the button never fills.',
        row(*[cell(n, chip('Coarse, icy', on, c), flag=f) for n, on, c, f in (('Rest', False, '', None), ('Hover', False, 'is-hover', None), ('Pressed', False, 'is-pressed', 'proposed'), ('Focus', False, 'is-focus', None), ('On', True, '', None), ('On, focus', True, 'is-focus', None))]),
        row(cell('Several, two on', f'<div class="sc-field"><span class="sc-h3">Any problems?</span><div class="sc-group sc-group--row">{chip("Coarse, icy", True)}{chip("Sandy, gritty")}{chip("Gummy, elastic")}{chip("Greasy film", True)}</div></div>', 'The group\'s heading is the Block heading (14/600), not a caption, so it does not read as one more item.')),
        box('Changed against today, for Mark\'s eye', '<p>Today a marked chip fills its 13px box blue with no tick. Decision 5 makes the box and the checkbox one drawing with an app-blue tick, so a marked chip here is a white box with a blue tick. A segmented option and a scale stop still fill when picked.</p>'))
    return board('Control library · 2 of 4 · Form controls inside Field', SUBTITLE + ' None of these is built in v2.1 (roadmap decision 17) and no v2.1 page uses one.', fieldsec, textsec, prosesec, menusec, checksec, radiosec, segsec, axissec, chipsec)

# ==== board 3: page pieces ===========================================================================================================================================================
def state(k, lead, line, button=None, result=None, lead_cls=''):
    r = f'<p class="sc-result">{result}</p>' if result else ''
    return f'<section class="sc-state">{mark(k, "sc-state__mark")}<div class="sc-state__words"><h2 class="sc-lead {lead_cls}" tabindex="-1">{lead}</h2><p class="sc-body">{line}</p>{r}</div>{button or ""}</section>'
ENTRIES = [('Batch 12 Nov, Pineapple', 'Changed on two devices. Last change was kept. Other copy is saved.', 'Open batch'),
           ('Pineapple, version 2', 'Edit arrived late. Version 2 has a batch, so it stays as it was. Edit is saved as copy.', 'Open version'),
           ('Batch 9 Nov, Mexican Chocolate', 'Could not be sent. Everything else went. It is still on this device.', 'Open batch'),
           ('Batch 2 Nov, Olive Oil Ice Cream, circulator', 'Changed on two devices. Last change was kept. Other copy is saved.', 'Open batch'),
           ('Coconut, version 2', 'Edit arrived late. Version 2 has a batch, so it stays as it was. Edit is saved as copy.', 'Open version')]
def entries(items, clear, focus=None, lcls=''):
    lis = ''.join(f'<li class="sc-entry"><div><p class="sc-entry__what">{w}</p><p class="sc-body sc-body--quiet">{h}</p></div><span class="sc-entry__acts">{link(l, ("is-focus " if i == focus else "") + lcls)}{clear}</span></li>' for i, (w, h, l) in enumerate(items))
    return f'<ul class="sc-entries">{lis}</ul>'
def target(h):
    """The library's Fold row markup: the build's, with a space between label, control word and slot, so the heading's text does not run together. The row is a flex line, so the spaces draw nothing."""
    return h.replace('<span class="fold-row__control"', ' <span class="fold-row__control"').replace('<span class="fold-row__count"', ' <span class="fold-row__count"')
FOLDRULE = ('<p><b>The library\'s Fold row must not read out its heading and its button as one string.</b> In the build the label, the control word and the slot touch in the markup, so the heading\'s text is "' + fx('fold.built_text') + '". The library keeps them apart in the text: "' + fx('fold.target_text') + '". The row is a flex line, so the spaces draw nothing: measured, the label, the control word and the slot stand in the same place in both markups (largest difference ' + fx('fold.max_shift') + 'px).</p>'
            '<p>Measured name of the heading (Chrome\'s accessibility tree; in WebKit Playwright\'s own reckoning, not the engine\'s): "' + fx('fold.built_name') + '" in the build\'s markup and "' + fx('fold.target_name') + '" in the library\'s, both from the button\'s label. So the fault is in the text, which is what a tool or reader that skips the label gets. No screen reader was run.</p>')
def chain(html, parts):
    for p in parts:
        p, _, style = p.partition('|'); tag, _, cls = p.partition('.'); html = f'<{tag} class="{cls.replace(".", " ")}" style="{style}">{html}</{tag}>'
    return html

def sheet_chain(captured, w):
    """A captured ancestor list up to the Sheet's article, which is drawn as a small piece of paper."""
    i = next(k for k, p in enumerate(captured) if p.startswith('article.recipe-page')); return captured[:i] + [f'article.recipe-page|padding:12px 20px;width:{w}px', 'div.notebook-body__sheet', 'div.notebook-body', 'div.notebook']

def am(path, fmt='%s'):
    """A figure of libamend-measure.json, WebKit then Chrome, as 'a (b in Chrome)' or just 'a' when they agree."""
    def get(e):
        v = AM.get(e, {})
        for k in path.split('.'): v = v.get(k, {}) if isinstance(v, dict) else {}
        return None if v in ({}, None) else v
    f = lambda v: fmt % (tuple(v) if isinstance(v, list) else v)
    w, c = get('webkit'), get('chromium')
    if w is None: return 'not yet measured'
    return f(w) if w == c or c is None else '%s (%s in Chrome)' % (f(w), f(c))

PENDING = 'approved 2026-11-30'
def build_amendment():
    """Sketch 018 decisions 38 to 40, proposed 2026-11-30 (14-CONTEXT D-19) and APPROVED by Mark the same day, in chat: what the policy page (design round 2) needed and the library lacked.
    Each drawn beside the library before the amendment; the rules (libamend.py) apply inside .sc-amended."""
    rd = lambda inner, key, prop=True, w=600: ('<div class="sc-amended">' if prop else '<div>') + f'<div class="sc-read" data-am="{key}" style="padding:0;width:{w}px">{inner}</div></div>'
    body = lambda t: f'<p class="sc-body">{t}</p>'
    KEPT1 = 'On each device, in the browser\'s own storage. Anyone who can unlock the device and open Sprinkles can read that copy.'
    KEPT2 = 'The central copy is kept in a database at the hosting service. It does not say how long it keeps a deleted database.'
    paras = '<h2 class="sc-h2" tabindex="-1">Where it is kept</h2>' + body(KEPT1) + body(KEPT2)
    S1 = ('End the sign-in.', 'In Cloudflare Zero Trust, go to Team &amp; Resources, then Users. Select your email and, from the Action menu, revoke its session. Every device is signed out at once.')
    S2 = ('Delete the central copy.', 'In Cloudflare, go to the D1 SQL database page and select the Sprinkles database. Select Settings, then Delete, and type the database\'s name to confirm.')
    S3 = ('Clear each device.', 'On the iPad and iPhone, open Settings, then Apps, Safari, Advanced, Website Data, and remove sprinkles.marklummus.com.')
    PLAIN = [(None, 'Open Settings, then Apps, then Safari.'), (None, 'Select Advanced, then Website Data.'), (None, 'Remove sprinkles.marklummus.com.')]
    removal = ('<h2 class="sc-h2" tabindex="-1">How to remove everything</h2>' + body('Export first if you want to keep anything. Then do these three steps, in this order.')
               + am_steps([S1, S2, S3]) + body('After these steps, the hosting service still has your email, on its list of people who have signed in. It does not say how long it keeps a database after it is deleted.'))
    title = lambda focus: f'<h1 class="sc-h1{" is-focus" if focus else ""}" tabindex="-1">Privacy and network policy</h1><p class="sc-date">Changed 30 Nov 2026</p>'
    p38 = ('Every block of a Reading layout stands %s from the block above it: paragraph after paragraph, and a Steps list before or after a paragraph. A section heading keeps 32 above and 6 under. So the heading holds to its first paragraph (6), the paragraphs stay one section (12), and the next section stands apart (32). One existing token, <code>--gap-s</code>; the line gap inside a paragraph is %s, so 12 reads as a new paragraph without reading as a new section. Measured: before the amendment %s between two paragraphs, now %s.'
           % ('12px', am('lineGap', '%spx'), am('para.before', '%spx'), am('para.after', '%spx')))
    p39 = ('A new piece for numbered steps a person follows in order, at arm\'s length. An ordered list (<code>ol</code> with <code>role="list"</code>, which WebKit needs to keep it a list once the marker is gone); each step a number in its own column, then a Body paragraph, led by the step\'s name in 600 when it has one. The number is Body size, 600, tabular figures, in App ink, set on the words\' first baseline (measured %s apart), %s before the words, and hidden from screen readers, which say "1 of 3" themselves. Steps stand %s apart, the paragraph space of decision 38. The list keeps the 65ch measure, so the words end where a paragraph\'s do. The grammar of the recipe\'s own method steps (number in a column, words on its baseline, <code>.method-step</code>), at App body size. Not a control: Rest only, no hover, pressed or focus. A link inside a step is the Inline link with its own states.'
           % (am('steps.baselineDiff', '%spx'), am('steps.colGap', '%spx'), am('steps.stepGap', '%spx')))
    p40 = ('On arrival the Page title takes focus (decision 30) and its ring stands 4px outside it (2px off, 2px wide). Before the amendment the title kept 2px (<code>--gap-hair</code>) under it, so the ring stood %s into the date line\'s box, %s above its letters. Now: 6px (<code>--gap-xs</code>) under the title, at rest as when focused, so the date never moves when focus arrives: the ring then stands %s clear of the date line\'s box and %s above its letters, as far from the date as it stands from the title. The date line sits 4px lower than before at rest; it still reads as the title\'s.'
           % (am('ring.before.box', '%spx').replace('-', ''), am('ring.before.ink', '%spx'), am('ring.after.box', '%spx'), am('ring.after.ink', '%spx')))
    return sec('Reading layout · amendment, approved by Mark 2026-11-30',
               'Design round 2 drew the policy page with the library as built and found three things missing (14-CONTEXT D-19). Each is drawn here beside the library before the amendment. Mark approved all three on 2026-11-30, in chat; the panels tagged "approved 2026-11-30" are the target, the "before" panels are for comparison only. Every value reads an existing token: no new token. They are built as Phase 14\'s first plan, before the policy page.',
               sub('Decision 38 · a space between paragraphs', p38),
               row(cell('Before the amendment · paragraphs touch', rd(paras, 'para-before', prop=False)), cell('12px between paragraphs (--gap-s)', rd(paras, 'para-after'), flag=PENDING)),
               sub('Decision 39 · Steps, a new piece', p39),
               row(cell('Steps, each led by its name', rd(am_steps([S1, S2, S3]), 'steps-lead'), 'The policy\'s removal steps, shortened.', flag=PENDING), cell('Steps without a lead', rd(am_steps(PLAIN), 'steps-plain'), flag=PENDING)),
               row(cell('In a Reading layout: a paragraph, Steps, a paragraph', rd(removal, 'steps-in-read'), 'Decision 38\'s space stands before and after the list.', flag=PENDING),
                   cell('Before the amendment, for comparison · the same words as paragraphs, number in the words', rd('<h2 class="sc-h2" tabindex="-1">How to remove everything</h2>' + body('Export first if you want to keep anything. Then do these three steps, in this order.') + ''.join(body(f'{i}. {l} {w}') for i, (l, w) in enumerate([S1, S2, S3], 1)), 'steps-before', prop=False))),
               sub('Decision 40 · room under the focused Page title', p40),
               row(cell('Before the amendment · focused, 2px under the title', rd(title(True), 'ring-before', prop=False, w=520)), cell('Focused, 6px under the title (--gap-xs)', rd(title(True), 'ring-after', w=520), flag=PENDING), cell('At rest', rd(title(False), 'ring-rest', w=520), flag=PENDING)),
               box('Approved by Mark 2026-11-30, in chat · the rules, as the library will carry them', '<p>Decisions 38 and 40 in <code>ReadingLayout.css</code>; decision 39 a new piece, <code>Steps.jsx</code> and <code>Steps.css</code>, in <code>app/src/ui/library/</code>. No new token.</p><ul>' + ''.join(f'<li><code>{esc(r)}</code></li>' for r in AMEND_CSS.strip().splitlines()) + '</ul><p>Measured on this board as plain pages, Playwright WebKit and Chrome, 1366, coarse pointer. Not device-verified; no screen reader run on the list.</p>'))

def build_pieces():
    headsec = sec('Heading', 'Naming a page, a section or a block. Not interactive: no hover, no pressed. Four roles, each an App type role that already exists. The inventory listed three; the State block\'s sentence and a block\'s small heading are two different sizes, so they are two roles here. A section heading (18/600) is a role the items under it (15/400) do not share, so it cannot read as one more item.',
        row(cell('Page title · 34/800 · the Title role', '<h1 class="sc-h1">This device</h1>', 'Once per page. "This device" is a working name.'), cell('Lead · 28/700 · the Lead name role', '<h2 class="sc-lead">3 changes waiting</h2>', 'The State block\'s sentence only.'),
            cell('Section heading · 18/600 · the Identity role', '<h2 class="sc-h2">To look at</h2>'), cell('Block heading · 14/600 · the Group cue role', '<h3 class="sc-h3">Keep this device\'s copy?</h3>', 'A block inside a section: the In-place choice\'s question, an Advice\'s title.')),
        row(cell('Focused · when the app moves focus to it', '<h2 class="sc-h2 is-focus" tabindex="-1">To look at</h2>', 'The ink ring. Only when the app puts focus there: on arrival at a new page (the Page title) or after an action. A heading is not a Tab stop.'), cell('Focused · Lead', '<h2 class="sc-lead is-focus" tabindex="-1">Up to date</h2>'),
            cell('Focused · Page title, on arrival', '<h1 class="sc-h1 is-focus" tabindex="-1">This device</h1>', 'On arrival at a new page the Page title takes focus (Mark, 2026-11-29). For pages new in v2.1; built pages are tracked by bug-keyboard-focus-and-structure-holes-v2.'),
            cell('A section heading over its items', '<div style="width:420px"><h2 class="sc-h2">Sign-in</h2><p class="sc-body" style="margin-top:6px">Signed in as name@example.com</p><div class="sc-section" style="margin-top:28px"><h2 class="sc-h2">This device</h2><p class="sc-body" style="margin-top:6px">Browser will keep this copy.</p></div></div>', '32px above a section heading, 6 to 12 under it.')))
    statesec = sec('State block', 'The one place a page says what is true now and offers the one action. Kin of Home\'s lead block, as built: a 1px ink border at the App radius, 20px padding. A Status mark at the lead line\'s size, the Lead, one line of detail (body, 15/400), a Result line once a press has an answer, and at most one Button at the right. Rest only; its Lead takes focus after an action and its Button has its own states. 640 wide (--app-col-page).',
        row(cell('With button · Up to date', state('tick', 'Up to date', 'Last sent 14:02.', obtn('Send now'))), cell('With button · changes waiting', state('circle', '3 changes waiting', 'Saved on this device, not yet sent.', btn('Send now')), 'Filled when changes wait or a send failed; Outline otherwise.')),
        row(cell('Needs attention · the longest detail', state('bang', 'Sign in again', 'Your sign-in ran out. Your changes are safe on this device and will send once you sign in.', btn('Sign in again'))), cell('Needs attention · the longest lead', state('bang', "Couldn't send 3 changes", 'Sprinkles will try again. Your changes are safe on this device.', btn('Send now')))),
        row(cell('Busy', state('up', 'Sending', 'Sending 3 changes.', obtn('Sending', 'is-busy')), flag='proposed'), cell('After a press: the Lead has focus, the Result line answers', state('slash', 'Offline', 'Changes are kept on this device and send when the connection returns.', obtn('Send now'), 'No connection. Changes stay on this device.', 'is-focus'))),
        row(cell('Without button', state('tick', 'Up to date', 'Last sent 12 Nov, 14:02.'), 'For a page whose state offers nothing to press.'), cell('Update needed', state('bang', 'Update needed', 'This device has an older Sprinkles. Changes will send after you update. You can still read and export.', btn('Update now')))))
    SIGNED = '<p class="sc-result" style="margin-bottom:12px">Signed in as name@example.com</p>'
    choice = lambda warn, last: f'<div class="sc-choice"><h3 class="sc-h3 is-focus" tabindex="-1">Keep this device\'s copy?</h3>{warn}<div class="sc-acts">{obtn("Cancel")}{btn("Sign out and keep copy")}{obtn(last)}</div></div>'
    WARN = f'<p class="sc-choice__warn">{mark("bang")}<span>3 changes have not been sent. They stay on this device only.</span></p>'
    WARN2 = '<p class="sc-choice__warn">' + mark('slash') + '<span>No connection. This device signs out fully when it next connects.</span></p>'
    choicesec = sec('In-place choice', 'A question answered where it was asked, with no dialog and no scrim. It opens under the Button that asked, pushes the rest of the page down, and puts focus on its Block heading. A 1px divider border at the App radius, 20px padding; a row of Buttons with Cancel first and one Filled. Closed, it is left out of the markup: only the Button stands.',
        row(cell('Closed', f'<div style="width:640px">{SIGNED}{obtn("Sign out")}</div>', 'Nothing of the choice is in the page.'), cell('Open, without warning line', f'<div>{SIGNED}{obtn("Sign out")}{choice("", "Sign out and remove copy")}</div>', 'Focus is on the question. Cancel or Escape closes it and returns focus to Sign out.')),
        row(cell('Open, with warning line', f'<div>{SIGNED}{obtn("Sign out")}{choice(WARN, "Remove copy and 3 unsent changes")}</div>', 'The warning: an exclamation Status mark and one sentence in ink at body size. No colour.'),
            cell('Open, with two lines', f'<div>{SIGNED}{obtn("Sign out")}{choice(WARN + WARN2, "Remove copy and 3 unsent changes")}</div>', 'The most it says: changes waiting and no connection.')),
        decided('Escape on the In-place choice', 'Escape closes it as Cancel does and puts focus back on the Button that opened it (Sign out here), as the app\'s own in-place choosers do (decide-p13-in-place-choice-escape). Behaviour, not a drawing: nothing on these panels changes.', on='2026-11-30'))
    entrysec = sec('Entry row', 'One thing in a list: what it is (15/600), what happened in a plain sentence (15/400, secondary text), and what can be done at the right: a Standalone link and one Word. A 1px divider above each row and under the last, 12px above and below. Rest only; when a row is removed, focus moves to the next row\'s link, or to the State block\'s Lead when it was the last.',
        sub('Five entries', 'Clear is a Word, in ink; the link is blue (Mark, 2026-11-29 and 2026-11-30). The link and the word stand 20px apart.'), row(cell('With action · five entries', entries(ENTRIES, word('Clear')))),
        row(cell('Removed: the second entry was cleared, focus moved to the next', entries(ENTRIES[:1] + ENTRIES[2:], word('Clear'), focus=1)), cell('Without action', entries(ENTRIES[:2], ''), 'What it is, what happened, a link.')),
        row(cell('Hit areas', entries(ENTRIES[:1], word('Clear', 'lb-hit-after'), lcls='lb-hit-after'), 'The dashed boxes are the hit areas behind the link and Clear, 44 tall, each as wide as its word or 44. They are not drawn in the app.')),
        decided('Clear on an Entry row', 'The Word. So the Word is built in v2.1. Clear puts a notice away and deletes nothing; if Clear ever deletes a record it must become a box.'),
        decided('Clear in ink beside the blue link', 'The Word is ink; links stay blue (decision 37, decide-v21-lib-word-vs-link-look; board 1). On this row "Open batch" goes somewhere and is blue, Clear acts here and is ink; both keep the underline, the size and the hit area. ' + word_ink_entry_says(), on='2026-11-30'),
        decided("the Entry row's link takes the Word's hit area", 'As every App link but Inline does (decide-p13-link-hit-area; board 1). Measured on this board by asking the engine what a tap lands on (WebKit; Chrome where it differs): "Open batch" is ' + fxf(lambda E: E.get('links', {}).get('entry', {}).get('link_box'), '%s by %s') + ' and takes taps over ' + fxf(lambda E: E.get('links', {}).get('entry', {}).get('link_hit'), '%s by %s') + '; Clear over ' + fxf(lambda E: E.get('links', {}).get('entry', {}).get('clear_hit'), '%s by %s') + '. Their letters stand ' + fxf(lambda E: E.get('links', {}).get('entry', {}).get('letters'), '%spx') + ' apart and their hit areas ' + fxf(lambda E: E.get('links', {}).get('entry', {}).get('hit_gap'), '%spx') + ' apart: they do not meet. The row is ' + fxf(lambda E: E.get('links', {}).get('entry', {}).get('row_h')) + ' tall and both hit areas lie inside it (' + fxf(lambda E: E.get('links', {}).get('entry', {}).get('room_in_row'), '%s above and %s below') + '). Nothing drawn moved. Not tapped with a finger; not seen on the iPad.', on='2026-11-30'))
    POLICY = link('Privacy and network policy')
    def panel(title, line, count='', acts=''): return f'<div class="sc-panel" style="width:600px"><h1 class="sc-h1" tabindex="-1">{title}</h1><p class="sc-body">{line}</p>{f"<p class=sc-count>{count}</p>" if count else ""}<div class="sc-acts">{acts}</div></div>'
    panelsec = sec('State panel', 'Stands in for a page that cannot be shown yet, in the page\'s own place under the bar: no scrim, nothing covered. Kin of the built "not built yet" page: a Page title, one line of body, then what the variant needs. Rest only. Four variants. The main area is drawn; the bar above it is the shell\'s.',
        row(cell('Working, with a count in words', panel('Getting your copy', 'Recipes, versions and batches are being copied to this device.', '120 of 340', POLICY), 'The count is words and figures, tabular, 14/600. No bar, no spinner.', stage='lb-stage--frame'),
            cell('Done', panel('Ready', 'Your copy is on this device. Sprinkles now works without a connection.', acts=btn('Start')), stage='lb-stage--frame')),
        row(cell('Stopped', panel("Couldn't finish", 'Nothing was changed on this device.', acts=btn('Try again') + POLICY), stage='lb-stage--frame'), cell('Signed out', panel('Signed out', 'A copy is kept on this device. Sign in to open it.', acts=btn('Sign in')), stage='lb-stage--frame')))
    resultsec = sec('Result line', 'Says beside a control what its last press did. Empty, it is left out of the markup. Plain is one line, 14/400 in App ink. Advice is a short titled paragraph: a Block heading over body text at the 65-character measure.',
        row(cell('Plain', '<p class="sc-result">Sent 14:02</p>'), cell('Plain', '<p class="sc-result">Nothing to send. Checked 14:02</p>'), cell('Plain', '<p class="sc-result">No connection. Changes stay on this device.</p>'), cell('Plain, a standing fact', '<p class="sc-result">Browser may clear this copy if Sprinkles goes unused.</p>')),
        row(cell('Beside its control', f'<span style="display:inline-flex;align-items:center;gap:var(--gap-s)">{obtn("Send now")}<span class="sc-result">Sent 14:02</span></span>', 'To the right of the control where the row has room; under it where it has none.'),
            cell('Advice', '<div class="sc-advice"><h3 class="sc-h3">Add Sprinkles to Home Screen</h3><p class="sc-body">Safari can clear a tab\'s copy after seven days without use. Home Screen copy is kept. Tap Share, then Add to Home Screen. You will sign in once there.</p></div>')))
    NOT = CAP['notice']['html']; assert '>Batch saved.<' in NOT
    noticesec = sec('Page notice · as built', 'A short word about the page the maker is on. Built and approved 2026-10-25, and not changed: the ink card (App ink ground, white words, 16px, 12 by 20 padding, 10 radius, the notice shadow), 20px above the window\'s foot, centred, polite, hidden in print. Measured in WebKit: "Batch saved." is 135.1 by 50. Timed and Staying are one drawing; they differ only in how long they stay. Empty, the card is not drawn.',
        row(cell('Timed · five seconds · as built', asb(NOT), 'The build\'s own words.'), cell('Timed · a v2.1 line', asb(NOT.replace('Batch saved.', 'Updated from another device.'))),
            cell('Staying · until the form closes · the longest v2.1 line', asb(NOT.replace('Batch saved.', 'Changed on another device. Your changes are safe. You will see it after you save or cancel.')), 'Wraps at the 65-character measure.')))
    f_open = CAP['appFold'][1]['html']; f_plain = re.sub(r'<span class="fold-row__count">.*?</span>', '', f_open); f_closed = f_open.replace('aria-expanded="true"', 'aria-expanded="false"').replace('>Hide<', '>Show<')
    LOGCHAIN = ['div.batch-row__head-lead', 'div.batch-row__head', 'section.batch-row', 'aside.notebook-log', 'div.notebook-body', 'div.notebook']
    fold = lambda h, style='': asb(chain(h if not style else h.replace('<button ', f'<button style="{style}" ', 1), LOGCHAIN), style='width:350px')
    f_built = f_open; f_open, f_closed, f_plain = target(f_open), target(f_closed), target(f_plain)
    HOVW = 'text-decoration-thickness:var(--rule-baseline)'
    foldsec = sec('Fold row · App look', 'Showing or hiding a section. One full-row button, 44 tall: the label (label role, 600, uppercase, secondary text), then Show or Hide as an underlined word in ink, then an optional count or date 32px on. Drawn from the build\'s own markup (the log\'s Batch fold) under the built stylesheet; the first panel is that markup untouched, the others the library\'s, which differs only by spaces in the text (the rule below). As built it has no hover and no pressed look (measured: nothing changes). Not used on a v2.1 page.',
        row(cell('Open, with a date slot · as built · the build\'s markup', fold(f_built)), cell('Open, with a date slot · the library\'s markup', fold(f_open), 'Looks the same; the words are kept apart in the text.'), cell('Closed, with a date slot', fold(f_closed), 'The closed section is left out of the markup.'), cell('Open, without a slot', fold(f_plain))),
        row(cell('Hover', fold(f_open.replace('class="fold-row__control"', f'class="fold-row__control" style="{HOVW}"')), 'The control word\'s underline goes to 1.5px, as a Word does.', flag='proposed'),
            cell('Pressed', fold(f_open.replace('class="fold-row__control"', 'class="fold-row__control" style="text-decoration-thickness:var(--rule-hover)"')), 'The control word\'s underline goes to 2px.', flag='proposed'), cell('Focus', f'<div style="padding:0 16px">{fold(f_open, FOLDRING)}</div>', 'The ring takes the whole row, so it takes the 10px control corner (--app-radius-control) and 12px room each side (--gap-s), taken back by a negative margin so the label stays on the column\'s edge. As built the ring is square and sits 2px off the label.')),
        box('Rule · the build\'s markup is not the target (Mark, 2026-11-29)', FOLDRULE + '<p>The first panel above is the build\'s markup; every other panel in this section is the library\'s. The fold rows built on existing pages keep theirs until their page is swapped (COMP-04; bug-keyboard-focus-and-structure-holes-v2).</p>'))
    HEADS = ['What is sent', 'Where it is kept', 'Who can read it', 'What stays on this device', 'When Sprinkles connects', 'What Sprinkles never does', 'How to remove everything', 'Lost device', 'Changes to this policy']
    bars = lambda n, last: '<div class="sc-bars">' + ''.join(f'<i style="width:{100 if i < n - 1 else last}%"></i>' for i in range(n)) + '</div>'
    body = ''.join(f'<h2 class="sc-h2">{h}</h2>{bars(3 + i % 2, 35 + 13 * (i % 4))}' for i, h in enumerate(HEADS))
    read = f'<div class="sc-read" style="width:1366px">{back("This device")}<h1 class="sc-h1" tabindex="-1">Privacy and network policy</h1><p class="sc-date">Changed 29 Nov 2026</p>{bars(2, 60)}{body}</div>'
    readsec = sec('Reading layout', 'A page that is read, not worked. One column at the page\'s own left edge (48px), every line held to the 65-character measure: a Back link, the Page title, a date line (14/400, secondary text), Section headings 32px above and 6 under, body at 15/400 with 1.5 leading. Rest only. The nine headings were round 1\'s working list and the grey bars stand for the wording; the policy page as approved, with its own eight headings and words, is sketch 019. Drawn with the amendment of 2026-11-30 (decision 40: 6px under the title). The body role itself is shown in the State block and the Advice above.',
        row(cell('The policy page\'s main area, under the bar', '<div class="sc-amended">' + read + '</div>', stage='lb-stage--bleed')))
    amendsec = build_amendment()
    annsec = sec('Announcer', 'Says a change to a screen reader. It has no look in either context, so nothing is drawn.',
        box('States, in words', '<ul><li><b>Silent:</b> an empty polite region in the shell, separate from the Bar status item.</li><li><b>Speaking:</b> it holds the words once, for example "3 changes waiting", "Offline", "Sign in again", "Up to date".</li><li>Polite only; no assertive announcement (decision 9).</li><li>It does not speak "Sending" or "Checking", nor "Up to date" after an ordinary save that went straight through. It does speak "Up to date" on coming back from Offline, from needs attention, or from a wait the maker could see. Needs attention is spoken once per cause.</li><li>The Page notice speaks through its own polite region, as built.</li></ul>'))
    return (board('Control library · 3 of 4 · Page pieces', SUBTITLE + ' The words are the surfaces brief\'s proposed words; this board fixes the pieces, not the wording.' + SPLIT, headsec, statesec, choicesec, entrysec),
            board('Control library · 3 of 4, part 2 · Page pieces', 'Board 3 from the State panel on, below its first part, since the canvas keeps a board to 8000px. page-pieces.html joins the two. The words are the surfaces brief\'s proposed words; this board fixes the pieces, not the wording.', panelsec, resultsec, noticesec, foldsec, readsec, amendsec, annsec, into='LIB_Pieces'))

# ==== board 4: Sheet looks ===========================================================================================================================================================
def build_sheet():
    sw = MEAS['sweep']; n = len(sw); folds = sum(x.count('button.fold-row') for r in sw for x in [' '.join(r['onSheet'])]); rules = sum(' '.join(r['onSheet']).count('button.graduated-rule') for r in sw)
    other = sorted({x for r in sw for k in ('onSheet', 'showChanges') for x in r.get(k, []) if 'fold-row' not in x and 'graduated-rule' not in x})
    assert not other, other
    pr = [r for r in MEAS['states']['print-route-print']['controls'] if r['tag'] in ('button', 'a', 'select', 'input', 'textarea', 'summary')]
    measured = sec('Step 1 · what stands on Sheet ground, measured', f'WebKit (Playwright), 1366 by 1024, coarse pointer, a scratch build of main at {MEAS["commit"]}; the real DOM of every seeded recipe\'s reading page ({n} recipes), every fold opened, and Show changes on where a version has it. "On Sheet ground" means the first painted background behind the control is --sheet-ground. Not device-verified.',
        '<table class="lb-table"><tr><th>Question</th><th>Measured</th><th>So</th></tr>'
        f'<tr><td>Does a button stand on the read Sheet?</td><td>No binder box and no filled or outline action on any of the {n} Sheets. The only buttons on Sheet ground are {folds} fold rows (Balance and Watch for on each) and {rules} graduated rules (six on each).</td><td><b>Button has no Sheet look.</b> The graduated rule is a Sheet signature, not a library control.</td></tr>'
        f'<tr><td>Does a button show in print?</td><td>On the print route in print media: {len(pr)} buttons, links or fields are rendered. The Print button and the name link are screen-only.</td><td><b>No print look for any control.</b></td></tr>'
        f'<tr><td>Does an underlined-word action stand on the read Sheet at 1366?</td><td>None on any of the {n} Sheets, with Show changes on or off. Rename, Print sheet, Correct and Record another are on App ground (the band and the log).</td><td><b>The Word has no Sheet look.</b></td></tr>'
        '<tr><td>Which folds stand on Sheet ground?</td><td>Two: Balance and Watch for. Version, Batch and Tasting are on App ground at 1366.</td><td><b>Fold row keeps a Sheet look</b>, as built.</td></tr>'
        '<tr><td>Does a link stand on Sheet ground?</td><td>None on a read Sheet. One on the "no recipe found" page, which keeps its Sheet ground: "Back to the recipe list", ink, 15/400, underline 1px, 2px off.</td><td><b>Link keeps a Sheet look</b>, as built.</td></tr></table>',
        box('Seen while measuring, not part of this round', '<p>The reading page has no print form of its own: opened in print media it renders as on screen, bar and buttons included. Printing is done from the print route, which renders no control. Reported only.</p>'))
    NF = CAP['notFound']['html']; A = re.search(r'<a [^>]*>.*?</a>', NF).group(0)
    nf = lambda style: asb(NF.replace(A, A.replace('<a ', f'<a style="{style}" ', 1)) if style else NF, style='width:420px')
    slink = lambda cls: f'<p style="margin:0;font:400 var(--sheet-size-table-body)/1.4 var(--face-grotesk);color:var(--sheet-ink)">{link("Back to the recipe list", cls, "sheet")}</p>'
    linksec = sec('Link · Sheet look', 'Links on a Sheet-ground page: in ink with the hairline underline (1px, 2px off), at the size and weight of the text they stand in. As built on the "no recipe found" page, which is not swapped. As built a link has no hover and no pressed look.',
        row(cell('As built · the "no recipe found" page', nf(''), stage='lb-stage--frame'), cell('Focus · as built', nf(FOCUS), stage='lb-stage--frame')),
        sub('The library\'s Link in its Sheet look'), row(cell('Rest', slink(''), stage='lb-stage--sheet'), cell('Hover', slink('is-hover'), 'Underline 1.5px.', stage='lb-stage--sheet', flag='proposed'), cell('Pressed', slink('is-pressed'), 'Underline 2px.', stage='lb-stage--sheet', flag='proposed'),
            cell('Focus', slink('is-focus'), 'Square, as built.', stage='lb-stage--sheet'), cell('Current', slink('is-current'), 'Bold ink, no underline, not a link.', stage='lb-stage--sheet', flag='proposed')))
    def sfold(h, style='', which=0):
        if style: h = h.replace('<button ', f'<button style="{style}" ', 1)
        return asb(chain(h, sheet_chain(CAP['sheetFold'][which]['chain'], 304)))
    F = CAP['sheetFold'][0]['html']; FC = CAP['sheetFoldClosed']
    ctl = lambda h, style: h.replace('class="fold-row__control"', f'class="fold-row__control" style="{style}"')
    foldsec = sec('Fold row · Sheet look, as built', 'The Sheet\'s own section folds: Balance and Watch for. The label is the region name (the section role in bookcloth, uppercase, 0.04em), then Show or Hide beside it, 44 tall, 264 wide in the side column. The build\'s own markup under the built stylesheet. No count slot stands on a Sheet today. As built it has no hover and no pressed look.',
        row(cell('Open · as built', sfold(F)), cell('Closed · as built', sfold(FC), 'The closed section is left out of the markup.'), cell('Open · Watch for', sfold(CAP['sheetFold'][1]['html'], which=1))),
        row(cell('Hover · the library\'s markup', sfold(ctl(target(F), 'text-decoration-thickness:var(--rule-baseline)')), 'The control word\'s underline goes to 1.5px.', flag='proposed'), cell('Pressed · the library\'s markup', sfold(ctl(target(F), 'text-decoration-thickness:var(--rule-hover)')), 'The control word\'s underline goes to 2px.', flag='proposed'), cell('Focus · as built', sfold(F, 'outline:var(--focus-outline-width) solid var(--sheet-ink);outline-offset:var(--focus-outline-offset)'), 'Square.')),
        decided('the focus ring on Sheet ground', 'The Sheet\'s focus ring is square; the App\'s is always rounded. The Link and the Fold row on Sheet ground keep the ring as built.'),
        box('Rule · the build\'s markup is not the target (Mark, 2026-11-29)', '<p><b>The library\'s Fold row must not read out its heading and its button as one string.</b> The panels tagged "as built" are the build\'s markup, whose heading text runs together ("' + fx('fold.sheet_built_text') + '"). The library\'s Fold row keeps the label and the control word apart in the text ("' + fx('fold.sheet_target_text') + '"), drawn in the Hover and Pressed panels; it looks the same (measured: largest difference ' + fx('fold.sheet_max_shift') + 'px). The rule and the measured names are on board 3. The Sheet\'s built fold rows keep their markup until their page is swapped (COMP-04).</p>'))
    headsec = sec('Heading · Sheet look, already drawn', 'Nothing new to design. The Sheet\'s title and region name as built, shown so the board is whole.',
        row(cell('Sheet title · as built', asb(chain(CAP['sheetTitle']['html'], sheet_chain(CAP['sheetTitle']['chain'], 520)))), cell('Region name · as built', asb(chain(CAP['regionName']['html'], sheet_chain(CAP['regionName']['chain'], 300))), 'The section role in bookcloth; the only place bookcloth appears on type.')))
    none = sec('No Sheet look', 'Drawn nowhere, because no Sheet uses them.',
        box('By measurement and by decision 4', '<ul><li><b>Button</b> (Filled, Outline, Word): no button stands on the read Sheet or in print. The paper column\'s Cancel, Save batch, Done and Done differently are App (decision 4).</li><li><b>Text field, Prose field, Menu, Checkbox, Radio, Segmented, Axis mark, Chip toggle, Field:</b> every one stands on the editors\' paper column or in the App; the paper column is all App look (decision 4).</li><li><b>Place, Bar status item, Status mark, State block, In-place choice, Entry row, State panel, Result line, Page notice, Reading layout:</b> App only. The Announcer has no look.</li></ul>'))
    return board('Control library · 4 of 4 · Sheet looks', SUBTITLE + ' The Sheet look is drawn only for the read Sheet and print, and only where a Sheet uses the control.', measured, linksec, foldsec, headsec, none)

# The canvas keeps a board to 8000px tall and a title to 120 characters, and cuts the rest without saying (seen 2026-11-30: LIB_Actions and LIB_Pieces stood at 8000 though they
# measured 8322 and 9764). So the second half of board 1 (the Bar status item and the tokens table) and of board 3 stand on boards of their own, each below the board it continues; snapshot018.py joins each
# back into its sketch file, whose sections and cells keep their order (Mark, 2026-11-30).
TITLES = {'LIB_Actions': 'Control library 1 · Actions and places · Button, Link, Place · 1366 (approved by Mark 2026-11-29)',
          'LIB_Actions2': 'Control library 1 · Actions and places, part 2 · Bar status item, tokens · 1366 (approved by Mark 2026-11-29)',
          'LIB_Forms': 'Control library 2 · Form controls inside Field · 1366 (approved by Mark 2026-11-29)',
          'LIB_Pieces': 'Control library 3 · Page pieces · 1366 (approved by Mark 2026-11-29)',
          'LIB_Pieces2': 'Control library 3 · Page pieces, part 2 · 1366 (approved 2026-11-29; amendment approved 2026-11-30)',
          'LIB_Sheet': 'Control library 4 · Sheet looks · 1366 (approved by Mark 2026-11-29)'}
assert all(len(t) < 120 for t in TITLES.values()), [len(t) for t in TITLES.values()]
_built = {}
def part(fn, i):
    if fn not in _built: _built[fn] = fn()
    return _built[fn][i]
BUILD = (('LIB_Actions', lambda: part(build_actions, 0), True), ('LIB_Actions2', lambda: part(build_actions, 1), True), ('LIB_Forms', build_forms, False), ('LIB_Pieces', lambda: part(build_pieces, 0), True), ('LIB_Pieces2', lambda: part(build_pieces, 1), True), ('LIB_Sheet', build_sheet, True))
SERVED = ('LIB_Actions', 'LIB_Forms', 'LIB_Pieces', 'LIB_Sheet')   # the four sketch files' boards; a continuation board joins into the one its lb-part's data-join-into names
PAGE_NAME = 'v2.1 control library'
CAP_H = 8000

def build_boards(out, plain=False):
    """Canvas mode: project/<key>.dc.html for the six boards, each as tall as measured (part-<key>). Measure mode: measure-part-<key>.html for the six, and measure-<key>.html for the
    four sketch files as joined, which the other measure scripts (controls-fix-measure.mjs, controls-ring-sweep.mjs) read as before."""
    from snapshot018 import join
    sizes = {}; docs = {}
    for key, fn, built in BUILD:
        body = fn(); css = board_css(built); w = 1366; h = int(BM.get('heights', {}).get('part-' + key, 3000))
        if plain: docs[key] = f'<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0}}{css}</style></head><body>{body}</body></html>'; open(f'{out}/measure-part-{key}.html', 'w').write(docs[key])
        else: open(f'{out}/project/{key}.dc.html', 'w').write(printstart.board(TITLES[key], body, w, h, css))
        sizes[key] = (w, h)
    if plain:
        for key in SERVED:
            d = docs[key]
            for c, cd in docs.items():
                if f'data-join-into="{key}"' in cd: d = join(d, cd)
            open(f'{out}/measure-{key}.html', 'w').write(d)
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
        x = 0; prev = None
        for key, _, _ in BUILD:
            fn = key + '.dc.html'; w, h = sizes[key]; assert h <= CAP_H, (key, h)
            at = dict(x=B[prev]['x'], y=B[prev]['y'] + B[prev]['h'] + 240) if key not in SERVED and prev else dict(x=x, y=0)   # a continuation stands below the board it continues
            B[fn] = {**dict(page=page, **at), **B.get(fn, {}), 'w': w, 'h': h, 'title': TITLES[key]}
            if fn not in c['order']: c['order'].append(fn)
            if key in SERVED: x = B[fn]['x'] + w + 240; prev = fn
        N['lib-title'] = {**dict(x=0, y=-300, maxW=6000), **N.get('lib-title', {}), **dict(text='v2.1 design round 1: the whole control library in one pass (COMP-02; approved by Mark 2026-11-29)', kind='title1', page=page)}
        if 'lib-title' not in c['noteOrder']: c['noteOrder'].append('lib-title')
        json.dump(c, open(out + '/project/canvas.json', 'w'), indent=1, ensure_ascii=False); print(page, sizes)
