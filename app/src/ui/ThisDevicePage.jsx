// /this-device (Phase 16, STORE-04, D-08): the page the bar's status item leads to, as sketch 021's
// update-needed.html draws it (R4_Behind, decision 44's Reading layout with no date line). Part B of the
// round draws the other states; Phase 16 builds only this one. A page new in v2.1, so every heading,
// block and button is a library piece (COMP-01).
//
// While the device is behind, the Page title is followed by a State block: the attention mark, the lead
// "Update needed", one line of detail, and Update when a new build is waiting. The detail differs by that
// one fact. Update is the Shell's one Update (useShellUpdate, review K53), so it reads Updating together
// with the bar's and a refusal is said once, in the page notice. When the device is not behind the page
// shows the Page title only: the status item is not in the bar to lead here, and round 4 does not draw
// this case (raised for Sid at verify). The title takes focus on arrival (sketch 018 decision 30).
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

export function ThisDevicePage() {
  const titleRef = useRef(null);
  const { behind } = useDeviceState();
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
      ) : null}
    </ReadingLayout>
  );
}
