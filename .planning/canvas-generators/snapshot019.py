# Sid, 2026-11-30 (v2.1 design round 2, POLICY-01; APPROVED by Mark 2026-11-30, in chat: the words, the layout and the three D-20 departures, with R2_HomeLink): snapshots the
# boards of the canvas page "v2.1 round 2: policy page" into .planning/sketches/019-policy-page/, so Phase 14's plans can cite them.
#   python3 snapshot019.py <dir holding project/*.dc.html as read from the artifact root> <dest>
#   (read them with the Artifact tool: action read, paths ["project/R2_Policy.dc.html", "project/R2_HomeLink.dc.html"], out_dir <dir>; never hand-edit a board or a snapshot)
# The boards are taken AS SERVED by the canvas, as snapshot018.py does; policy.py regenerates them byte for byte (cmp checked against the served files at canvas version 625).
# Each is made to open on its own: the canvas's support.js line is dropped. These boards name no upload. A board not in <dir> is skipped. The canvas wins.
import sys, os
SERVED = {'R2_Policy': 'policy-page.html', 'R2_HomeLink': 'home-link.html'}
if __name__ == '__main__':
    SRC, DEST = sys.argv[1], sys.argv[2]; os.makedirs(DEST, exist_ok=True)
    for k, out in SERVED.items():
        f = os.path.join(SRC, 'project', k + '.dc.html')
        if not os.path.exists(f): continue
        s = open(f).read().replace('<script src="./support.js"></script>\n', '', 1).replace('<script src="./support.js"></script>', '', 1)
        assert 'support.js' not in s and '/_blob/' not in s and 'src="data:' not in s
        open(os.path.join(DEST, out), 'w').write(s)
    print('ok')
