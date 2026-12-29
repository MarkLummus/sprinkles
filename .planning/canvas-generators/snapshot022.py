# Sid, 2026-12-29 (Phase 18; APPROVED by Mark 2026-12-28 on look-p18-sign-out, look-p18-draft-version-gone, look-p18-browser-names and look-p18-policy-words, with his answers to
# decide-p18-signed-out-bar-places and decide-p18-failed-send-shown-elsewhere): snapshots Phase 18's four boards into .planning/sketches/022-leaving-a-device/, so its plans can cite them.
#   python3 p18.py boards <out> ; cp <out>/project/P18_*.dc.html boards/ ; python3 snapshot022.py ../sketches
# Unlike snapshot021.py, the boards are taken from boards/, not from a canvas: no canvas holds them as settled. The page Mark read
# (https://claude.ai/artifact/CTssfctU2BKuQDE2iaCUza, version 1798461755-6c2b) holds them with both questions open, and stays as it is. Each file is made to open on its own, as
# snapshot021.py does: the canvas's support.js line is dropped and the font upload is pointed at the app's own copy of Caveat. Nothing else changes, so the boards still say
# "for Mark's look", "Not approved" and "Proposed": the approval is recorded in the README there, not on the boards.
import os, sys
from snapshot021 import FONT_BLOB, FONT_LOCAL
HERE = os.path.dirname(os.path.abspath(__file__))
FILES = {'P18_SignOut': 'sign-out.html', 'P18_Draft': 'draft-version-gone.html', 'P18_Names': 'browser-names.html', 'P18_Policy': 'policy-words.html'}
if __name__ == '__main__':
    dest = os.path.join(sys.argv[1], '022-leaving-a-device'); os.makedirs(dest, exist_ok=True)
    for k, out in FILES.items():
        s = open(os.path.join(HERE, 'boards', k + '.dc.html')).read().replace('<script src="./support.js"></script>\n', '', 1).replace(FONT_BLOB, FONT_LOCAL)
        assert 'support.js' not in s and '/_blob/' not in s and 'src="data:' not in s
        open(os.path.join(dest, out), 'w').write(s)
    print('ok')
