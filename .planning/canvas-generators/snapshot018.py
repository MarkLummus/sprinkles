# Sid, 2026-11-29 (v2.1 design round 1, COMP-02; APPROVED by Mark 2026-11-29 on look-v21-control-library-settled and decide-v21-lib-sheet-link-and-fold-states): snapshots the
# four boards of the canvas page "v2.1 control library" into .planning/sketches/018-control-library/, so Phase 13's plans can cite them.
#   python3 snapshot018.py <dir holding project/*.dc.html as read from the artifact root> <dest>
#   (read them with the Artifact tool: action read, paths ["project/LIB_Actions.dc.html", "project/LIB_Forms.dc.html", "project/LIB_Pieces.dc.html", "project/LIB_Sheet.dc.html"],
#   out_dir <dir>; never hand-edit a board or a snapshot)
# The boards are taken AS SERVED by the canvas (canvas version 610, 1796070504-df15, read 2026-11-30, after Mark's decisions 34 to 36 of that day were drawn; taken before at version 608,
# 1796005553-d766, after his two answers of that day were drawn as the one look; before
# at version 607, 1795998868-116d, and first at version 606, 1795989095-1a41), as snapshot017.py does; controls.py regenerates all four byte for byte
# (boards/LIB_*.dc.html, cmp checked against the served files), when run with SPRINKLES_STYLES pinned as controls.py's header says. Each is made to open on its own: the canvas's support.js line is dropped. These boards name no upload. Nothing
# else in the markup or the inlined CSS changes. The canvas wins. A board not in <dir> is skipped.
import sys, os
SRC, DEST = sys.argv[1], sys.argv[2]
SERVED = {'LIB_Actions': 'actions-and-places.html', 'LIB_Forms': 'form-controls.html', 'LIB_Pieces': 'page-pieces.html', 'LIB_Sheet': 'sheet-looks.html'}
os.makedirs(DEST, exist_ok=True)
for k, out in SERVED.items():
    if not os.path.exists(os.path.join(SRC, 'project', k + '.dc.html')): continue
    s = open(os.path.join(SRC, 'project', k + '.dc.html')).read()
    s = s.replace('<script src="./support.js"></script>\n', '', 1).replace('<script src="./support.js"></script>', '', 1)
    assert 'support.js' not in s and '/_blob/' not in s and 'src="data:' not in s
    open(os.path.join(DEST, out), 'w').write(s)
print('ok')
