// /this-device (Phase 16, STORE-04, D-08; Phase 17, SYNC-05): the page the bar's status item leads to, as sketch
// 021's R4_Page draws it (this-device-page.html, couldnt-check.html). A Reading layout with no date line: the
// Page title, then the State block. A page new in v2.1, so every heading, block and button is a library piece
// (COMP-01).
//
// While the device is behind, the State block is Phase 16's: the attention mark, the lead "Update needed", one
// line of detail, and Update when a new build is waiting. Update is the Shell's one Update (useShellUpdate,
// review K53), so it reads Updating together with the bar's and a refusal is said once, in the page notice.
//
// On a joined device that is not behind the block is what pageBlock (src/domain/syncState.js) answers for the
// state the bar shows, and its button is the one the board draws for that state: Send now in every state but
// Couldn't check, where it reads Check now, filled (sketch 021 decisions 15 to 17). The page writes none of
// these words itself. The button is the same press whatever it reads: run('send-now'). While the run lasts past
// SENDING_DELAY_MS the block reads Sending. When the run ends the Result line answers (resultLine of the
// engine's lastResult, none for a run that did not go through), the State block's Lead takes focus and the
// page's own notice says the Result line's words once, as the board's Notes say (K59). That block stands only
// once the device state is known (the open-time check has answered and the counts are read); before that, and in
// a build without the central store, the page shows the Page title only. The title takes focus on arrival
// (sketch 018 decision 30).
import { useEffect, useRef, useState } from 'react';
import { ReadingLayout } from './library/ReadingLayout.jsx';
import { StateBlock } from './library/StateBlock.jsx';
import { Button } from './library/Button.jsx';
import { PageNotice, usePageNotice } from './PageNotice.jsx';
import { useDeviceState } from './deviceStateContext.js';
import { useShellUpdate } from './shellUpdate.js';
import { pageBlock, resultLine } from '../domain/syncState.js';

// The board's words, character for character.
const DETAIL_WITH_BUILD =
  'This device has an older Sprinkles. Changes are saved here and send after you update. You can still read and export.';
const DETAIL_WITHOUT_BUILD =
  'This device has an older Sprinkles. Update shows in the bar when it is ready. You can still read and export.';

export function ThisDevicePage() {
  const titleRef = useRef(null);
  const leadRef = useRef(null);
  const { behind, known, sync, run } = useDeviceState();
  const update = useShellUpdate();
  const [notice, announce] = usePageNotice();
  const [result, setResult] = useState(null);
  const [ended, setEnded] = useState(0);
  const pressingRef = useRef(false);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  // A press's run has ended. This render holds the engine's snapshot as the run left it, so lastResult is the
  // press's own answer (null for a run that did not go through: the State block says the state, DS28).
  useEffect(() => {
    if (ended === 0) return;
    const line = sync?.lastResult ? resultLine(sync.lastResult) : null;
    setResult(line);
    if (line) announce(line);
    leadRef.current?.focus();
    // Once per end; the snapshot read is this render's.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended]);

  // Send now and Check now are one press. A second press while one is in hand does nothing.
  async function press() {
    if (pressingRef.current || !run) return;
    pressingRef.current = true;
    setResult(null);
    try {
      await run('send-now');
    } finally {
      pressingRef.current = false;
      setEnded((count) => count + 1);
    }
  }

  let block = null;
  if (behind) {
    block = (
      <StateBlock
        mark="attention"
        lead="Update needed"
        leadRef={leadRef}
        detail={update.shown ? DETAIL_WITH_BUILD : DETAIL_WITHOUT_BUILD}
        action={
          update.shown ? (
            <Button busy={update.busy} onClick={update.press}>
              {update.busy ? 'Updating' : 'Update'}
            </Button>
          ) : undefined
        }
      />
    );
  } else if (known && sync) {
    const words = pageBlock({
      signedOut: sync.signedOut,
      failed: sync.failed,
      lookAt: sync.lookAt,
      offline: sync.offline,
      sending: sync.sending,
      waiting: sync.waiting,
      sendingCount: sync.sendingCount,
      lastSentAt: sync.lastSentAt,
      lastCheckedAt: sync.lastCheckedAt,
      now: Date.now(),
    });
    block = (
      <StateBlock
        mark={words.mark}
        lead={words.lead}
        leadRef={leadRef}
        detail={words.detail}
        result={result}
        action={
          <Button variant={words.variant} busy={words.busy} onClick={press}>
            {words.label}
          </Button>
        }
      />
    );
  }

  return (
    <>
      <PageNotice message={notice} />
      <ReadingLayout title="This device" titleRef={titleRef}>
        {block}
      </ReadingLayout>
    </>
  );
}
