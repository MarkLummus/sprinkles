# Sid, 2026-12-05 (v2.1 design round 3, Phase 15; APPROVED by Mark 2026-12-05 on look-p15-round3-offline-shell, "looks good"; 15-CONTEXT D-15, with D-16 for below 724): snapshots
# the boards of the canvas page "v2.1 round 3: offline shell", so Phase 15's plans can cite them. Three go into .planning/sketches/020-offline-shell/; the fourth, R3_Library, is the
# control library's amendment (sketch 018 decisions 41 to 43) and goes into .planning/sketches/018-control-library/, the library's one authority.
#   python3 snapshot020.py <dir holding project/*.dc.html as read from the artifact root> <.planning/sketches>
#   (read them from the artifact: project/R3_Offer.dc.html, project/R3_Library.dc.html, project/R3_Privacy.dc.html, project/R3_Home.dc.html; never hand-edit a board or a snapshot)
# The boards are taken AS SERVED by the canvas (version 1796504036-7d21, read 2026-12-05), as snapshot017.py and snapshot019.py do; p15.py regenerates all four byte for byte (cmp
# checked against the served files at that version). Each is made to open on its own: the canvas's support.js line is dropped and the font upload is pointed at the app's own copy of
# Caveat. Nothing else in the markup or the inlined CSS changes, so the boards still carry the words they were drawn with ("for Mark's look", "Not approved", "proposed"): the
# approval is recorded in the two READMEs, not on the boards. A board not in <dir> is skipped. The canvas wins.
import sys, os
FONT_BLOB = '/_blob/37ac467ba5558024f5fb5a2e5c22a7bc'
FONT_LOCAL = '../../../app/public/fonts/caveat-regular.woff2'
SERVED = {'R3_Offer': '020-offline-shell/update-offer.html', 'R3_Privacy': '020-offline-shell/policy-storage-and-advice.html', 'R3_Home': '020-offline-shell/home-advice-line.html',
          'R3_Library': '018-control-library/round-3-amendment.html'}
if __name__ == '__main__':
    SRC, DEST = sys.argv[1], sys.argv[2]
    for k, out in SERVED.items():
        f = os.path.join(SRC, 'project', k + '.dc.html')
        if not os.path.exists(f): continue
        s = open(f).read().replace('<script src="./support.js"></script>\n', '', 1).replace('<script src="./support.js"></script>', '', 1).replace(FONT_BLOB, FONT_LOCAL)
        assert 'support.js' not in s and '/_blob/' not in s and 'src="data:' not in s
        os.makedirs(os.path.dirname(os.path.join(DEST, out)), exist_ok=True); open(os.path.join(DEST, out), 'w').write(s)
    print('ok')
