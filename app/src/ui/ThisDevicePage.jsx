// /this-device (Phase 16, STORE-04, D-08): the page the bar's status item leads to, as sketch 021's
// update-needed.html draws it (R4_Behind, decision 44's Reading layout with no date line). Part B of the
// round draws the other states; Phase 16 builds only this one. A page new in v2.1, so every heading,
// block and button is a library piece (COMP-01).
//
// While the device is behind, the Page title is followed by a State block: the attention mark, the lead
// "Update needed", one line of detail, and Update when a new build is waiting. The detail differs by that
// one fact. Update is the Shell's one Update (useShellUpdate, review K53), so it reads Updating together
// with the bar's and a refusal is said once, in the page notice. On a device that is not behind the page
// shows the State block of sketch 021 decision 9 in its two cases, with no button: the tick, "Up to date"
// and "Nothing to send." when nothing waits, or the ring, "N changes waiting" and "Saved on this device,
// not yet sent." when changes were saved since the copy. Send now, the Result line, "Last sent", Sign in
// and the policy link wait for Phase 17, which replaces the block with R4_Page. That block stands only once
// the device state is known (the open-time check has answered and the count is read); before that, and in
// a build without the central store, the page shows the Page title only. The title takes focus on arrival
// (sketch 018 decision 30).
import { useEffect, useRef } from 'react';
import { ReadingLayout } from './library/ReadingLayout.jsx';
import { StateBlock } from './library/StateBlock.jsx';
import { Button } from './library/Button.jsx';
import { useDeviceState } from './deviceStateContext.js';
import { useShellUpdate } from './shellUpdate.js';

// The board's words, character for character.
const DETAIL_WITH_BUILD =
  'This device has an older Sprinkles. Changes are saved here and send after you update. You can still read and export.';
const DETAIL_WITHOUT_BUILD =
  'This device has an older Sprinkles. Update shows in the bar when it is ready. You can still read and export.';
const NOTHING_WAITING = 'Nothing to send.';
const SAVED_NOT_SENT = 'Saved on this device, not yet sent.';

export function ThisDevicePage() {
  const titleRef = useRef(null);
  const { behind, waiting, known } = useDeviceState();
  const update = useShellUpdate();
  useEffect(() => {
    titleRef.current?.focus();
  }, []);
  return (
    <ReadingLayout title="This device" titleRef={titleRef}>
      {behind ? (
        <StateBlock
          mark="attention"
          lead="Update needed"
          detail={update.shown ? DETAIL_WITH_BUILD : DETAIL_WITHOUT_BUILD}
          action={
            update.shown ? (
              <Button busy={update.busy} onClick={update.press}>
                {update.busy ? 'Updating' : 'Update'}
              </Button>
            ) : undefined
          }
        />
      ) : known && waiting === 0 ? (
        <StateBlock mark="up-to-date" lead="Up to date" detail={NOTHING_WAITING} />
      ) : known ? (
        <StateBlock mark="waiting" lead={`${waiting} ${waiting === 1 ? 'change' : 'changes'} waiting`} detail={SAVED_NOT_SENT} />
      ) : null}
    </ReadingLayout>
  );
}
