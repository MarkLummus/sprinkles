# Sid, 2026-12-13 (v2.1 design round 4, Phases 16 to 18; APPROVED by Mark 2026-12-13 on look-p16-round4-part-a and look-p17-round4-part-b, Done with no note, with his six
# decide answers of the same day): snapshots the approved boards of the canvas page "v2.1 round 4: sync in the bar", so Phases 16 to 18's plans can cite them. Seven go into
# .planning/sketches/021-sync-in-the-bar/; the eighth, R4_Library, is the control library's amendment (sketch 018 decision 44) and goes into
# .planning/sketches/018-control-library/, the library's one authority, as round 3's R3_Library did.
#   python3 snapshot021.py <dir holding project/*.dc.html as read from the artifact root> <.planning/sketches>
# R4_Narrow was left out of the first snapshot: Mark chose option C on decide-p17-bar-724-to-1099, which the board drew as an option and not as a drawing. p16c.py redrew it
# with C only and added R4_ToolsList (sketch 018 decision 45, the Bar list); Mark approved both on look-p17-tools-list-option-c (Done, no note, 2026-12-13) and confirmed it at
# Phase 16 planning (16-CONTEXT D-09). They are snapshotted as served at canvas version 1797131334-25d0: R4_Narrow into sketch 021, R4_ToolsList into sketch 018, the library's
# one authority; p16c.py regenerates both byte for byte at that version (cmp checked). The boards are taken AS SERVED by the canvas (version 1797128168-c59d, read 2026-12-13),
# as snapshot020.py does; p16.py regenerates all nine round 4 boards byte for byte at that version (cmp checked). Each is made to open on its own: the canvas's support.js
# line is dropped and the font upload is pointed at the app's own copy of Caveat. Nothing else changes, so the boards keep the words they were drawn with ("for Mark's look",
# "for Mark's pick", "Not approved", "proposed", "working name"): the approval is recorded in the READMEs, not on the boards. A board not in <dir> is skipped. The canvas wins.
import sys, os
FONT_BLOB = '/_blob/37ac467ba5558024f5fb5a2e5c22a7bc'
FONT_LOCAL = '../../../app/public/fonts/caveat-regular.woff2'
SERVED = {'R4_Place': '021-sync-in-the-bar/place-in-the-bar.html', 'R4_States': '021-sync-in-the-bar/five-states.html',
          'R4_Copy': '021-sync-in-the-bar/getting-your-copy.html', 'R4_Behind': '021-sync-in-the-bar/update-needed.html',
          'R4_Page': '021-sync-in-the-bar/this-device-page.html', 'R4_Notices': '021-sync-in-the-bar/notices.html',
          'R4_SignOut': '021-sync-in-the-bar/sign-out.html', 'R4_Library': '018-control-library/round-4-amendment.html',
          'R4_Narrow': '021-sync-in-the-bar/tools-from-724-to-1099.html', 'R4_ToolsList': '018-control-library/round-4-bar-list.html',
          # 2026-12-13, after the Phase 16 plan review (16-CONTEXT D-11 to D-13): p16d.py's one board, snapshotted as served at canvas version 1797190913-f1f4 so the replan can
          # cite it. NOT APPROVED when snapshotted: its new words wait on Mark's look (look-p16-copy-additions).
          # Later that day, 16-CONTEXT D-14 (no Places while the panel stands): R4_Copy and R4_CopyMore were redrawn and both snapshotted again as served at 1797191511-2615.
          'R4_CopyMore': '021-sync-in-the-bar/getting-your-copy-additions.html',
          # 2026-12-15, Mark's answers of that day to the rows of 2026-12-14, snapshotted as served at canvas version 1797295702-9374. R4_Behind (update-needed.html, above) carries
          # the new section This device when the device is not behind, redrawn with his pick "Nothing to send." (decide-this-device-now-line). R4_NotFound and R4_PanelNoPage are
          # approved as drawn (look-unknown-address-page, Done, no note; sketch 018 decision 46). R4_Under724 and R4_Under724Page are redrawn with A only
          # (decide-sync-state-place-under-724, decide-update-sentence-under-724), and R4_BlockNarrow is approved as drawn (look-state-block-narrow-column, "approve"; sketch 018
          # decision 47); those three are Phase 17's. The same day R4_CopyMore was snapshotted again with the policy step's new words (decide-privacy-tools-words-go).
          'R4_NotFound': '021-sync-in-the-bar/address-not-found.html', 'R4_PanelNoPage': '018-control-library/round-4-no-page-panel.html',
          'R4_Under724': '021-sync-in-the-bar/sync-state-under-724.html', 'R4_Under724Page': '021-sync-in-the-bar/this-device-under-724.html',
          'R4_BlockNarrow': '018-control-library/round-4-narrow-state-block.html',
          # 2026-12-16, p16f.py's one board, approved by Mark that day (look-p17-couldnt-check-board, Done, no note) and redrawn with his two picks only: the button under
          # Couldn't check reads "Check now" (decide-p17-couldnt-check-button) and the state stands until a check goes through (decide-p17-failed-check-after-reopen).
          # Snapshotted as served at canvas version 1797428210-2c3a; sketch 021 decisions 15 to 17. Phase 17's.
          'R4_CheckFailed': '021-sync-in-the-bar/couldnt-check.html',
          # 2026-12-18, p16g.py's two boards, drawn for Mark's answer of that day (decide-sync-change-held-behind-kept-draft, "narrow-and-say"; sketch 021 decision 18) and
          # snapshotted as served at canvas version 1797637599-0324 so the build's plan can cite them. NOT APPROVED when snapshotted: R4_Held waits on his look
          # (look-held-change-board) and R4_HeldPicks on his three picks (decide-held-change-own-state-or-look-at, decide-held-change-words, decide-held-change-place-in-order).
          # Later that day R4_Held was redrawn with the third kind of row, a recipe held behind an Edit of its first version, and what an open Rename form does (the app-side
          # reading for quick task 261218-ppi), and snapshotted again as served at 1797638019-2b22. R4_HeldPicks did not change.
          # 2026-12-19: Mark approved R4_Held (look-held-change-board, Done, note "approved") and answered the three picks with the options it drew (sketch 021 decisions 19
          # to 22). R4_Held was redrawn with his answers only and snapshotted as served at canvas version 1797645888-0208. R4_HeldPicks left the canvas at that version; its
          # snapshot of 1797637599-0324 stays as the record of what was offered, and is skipped from now on because the board is no longer served. R4_Notices (notices.html,
          # above) was snapshotted again at 1797645888-0208 with one frame redrawn: the pen open when the change arrives, its bar reading "1 change not shown".
          # 2026-12-21: R4_Page and R4_Notices (above) redrawn by p16.py for Mark's answers of that day (decide-sync-set-aside-version-name, recipe-and-label;
          # decide-sync-press-answer-shown-twice, hidden-line; sketch 021 decisions 23 and 24) and snapshotted as served at canvas version 1797887132-3ec0. The redraw was
          # approved 2026-12-23 (look-sync-this-device-redrawn, "Approve"); both read again as served at canvas version 1798059805-6f31 that day, unchanged.
          # 2026-12-23: R4_CopyMore (above) snapshotted as served at 1798059805-6f31 with the policy page's date, "Changed 22 Dec 2026" (decide-policy-page-date).
          'R4_Held': '021-sync-in-the-bar/change-held-behind-draft.html', 'R4_HeldPicks': '021-sync-in-the-bar/change-held-behind-draft-picks.html'}
if __name__ == '__main__':
    SRC, DEST = sys.argv[1], sys.argv[2]
    for k, out in SERVED.items():
        f = os.path.join(SRC, 'project', k + '.dc.html')
        if not os.path.exists(f): continue
        s = open(f).read().replace('<script src="./support.js"></script>\n', '', 1).replace('<script src="./support.js"></script>', '', 1).replace(FONT_BLOB, FONT_LOCAL)
        assert 'support.js' not in s and '/_blob/' not in s and 'src="data:' not in s
        os.makedirs(os.path.dirname(os.path.join(DEST, out)), exist_ok=True); open(os.path.join(DEST, out), 'w').write(s)
    print('ok')
