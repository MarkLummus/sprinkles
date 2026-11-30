# Sid, 2026-11-29 (v2.1 design round 1, COMP-02; APPROVED by Mark 2026-11-29 on look-v21-control-library-settled and decide-v21-lib-sheet-link-and-fold-states): snapshots the
# boards of the canvas page "v2.1 control library" into .planning/sketches/018-control-library/, so Phase 13's plans can cite them.
#   python3 snapshot018.py <dir holding project/*.dc.html as read from the artifact root> <dest>
#   (read them with the Artifact tool: action read, paths ["project/LIB_Actions.dc.html", "project/LIB_Actions2.dc.html", "project/LIB_Forms.dc.html", "project/LIB_Pieces.dc.html",
#   "project/LIB_Pieces2.dc.html", "project/LIB_Sheet.dc.html"], out_dir <dir>; never hand-edit a board or a snapshot)
# The boards are taken AS SERVED by the canvas, as snapshot017.py does; controls.py regenerates them byte for byte (boards/LIB_*.dc.html, cmp checked against the served files), when
# run with SPRINKLES_STYLES pinned as controls.py's header says. Each is made to open on its own: the canvas's support.js line is dropped. These boards name no upload. A board not in
# <dir> is skipped. The canvas wins.
# Since 2026-11-30 the canvas holds six boards for four sketch files: it keeps a board to 8000px tall, so the second half of board 1 (LIB_Actions2: the Bar status item and the tokens
# table) and of board 3 (LIB_Pieces2) stand on boards of their own (Mark, 2026-11-30). Every board holds its sections in one div.lb-part; a continuation's names its main board and the
# joined file's height (data-join-into, data-join-height). join() puts the continuation's sections at the end of the main board's lb-part, and the joined file takes that height.
# Nothing else changes: the four files keep their sections and cells in order. The parts are found with a parser, since the canvas's editor rewrites a board's markup when Mark saves it.
import sys, os, re
from html.parser import HTMLParser
SERVED = {'LIB_Actions': 'actions-and-places.html', 'LIB_Forms': 'form-controls.html', 'LIB_Pieces': 'page-pieces.html', 'LIB_Sheet': 'sheet-looks.html'}
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}

def part(doc):
    """(where div.lb-part's start tag ends, where its end tag starts, its attributes) in doc. There must be exactly one."""
    lines = doc.splitlines(keepends=True); base = [0]
    for l in lines: base.append(base[-1] + len(l))
    found = []
    class P(HTMLParser):
        depth = None
        def at(self): r, c = self.getpos(); return base[r - 1] + c
        def handle_starttag(self, tag, attrs):
            if tag in VOID: return
            if self.depth is not None: self.depth += 1
            elif tag == 'div' and 'lb-part' in (dict(attrs).get('class') or '').split():
                self.depth = 0; self.start = self.at() + len(self.get_starttag_text()); self.attrs = dict(attrs)
        def handle_endtag(self, tag):
            if self.depth is None or tag in VOID: return
            if self.depth == 0: found.append((self.start, self.at(), self.attrs)); self.depth = None
            else: self.depth -= 1
    P(convert_charrefs=False).feed(doc); assert len(found) == 1, len(found)
    return found[0]

def join(main, cont):
    """The main board's document with the continuation's sections added after its own, and the continuation's joined height where the main board's frame names one."""
    s0, e0, _ = part(main); s1, e1, a = part(cont); h = a['data-join-height']
    out = main[:e0] + cont[s1:e1] + main[e0:]
    p = re.search(r'data-props=\'\{"\$preview": \{"width": \d+, "height": (\d+)\}\}\'', out)
    if p:
        h0 = p.group(1); assert out.count(f' height: {h0}px;') == 1
        out = out.replace(f'"height": {h0}}}}}', f'"height": {h}}}}}', 1).replace(f' height: {h0}px;', f' height: {h}px;', 1)
    return out

if __name__ == '__main__':
    SRC, DEST = sys.argv[1], sys.argv[2]
    os.makedirs(DEST, exist_ok=True)
    P = os.path.join(SRC, 'project'); docs = {f[:-8]: open(os.path.join(P, f)).read() for f in sorted(os.listdir(P)) if f.startswith('LIB_') and f.endswith('.dc.html')}
    for k, out in SERVED.items():
        if k not in docs: continue
        s = docs[k]
        for c, cd in docs.items():
            if c != k and part(cd)[2].get('data-join-into') == k: s = join(s, cd)
        s = s.replace('<script src="./support.js"></script>\n', '', 1).replace('<script src="./support.js"></script>', '', 1)
        assert 'support.js' not in s and '/_blob/' not in s and 'src="data:' not in s and 'data-join-into' not in s
        open(os.path.join(DEST, out), 'w').write(s)
    print('ok')
