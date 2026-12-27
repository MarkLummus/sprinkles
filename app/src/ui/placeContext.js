// Phase 17.1 (D-02, SYNC-06): what a page asks the editing place with. The Shell provides the real answers
// (useEditingPlace.jsx); with no Shell above, everything is granted, so a page alone in a test is as before.
//  - take(form): the place for a form, or null when another window has it. The answer is the call that gives it back;
//    a form's handlers are editingPlace.takePlace's.
//  - refused(again, { pressed, at, back }): draws the notice, with `again` for Use it here. `pressed`: the maker pressed
//    for it. `at`: the address the notice belongs to. `back`: the element that gets the focus when the pressed one has
//    been drawn anew.
//  - run(act): takes the place for as long as the act lasts; refused, the notice. `act(swapped)` is true after Use it here.
//  - press(open): opens at once when nothing seems to hold the place, else through run.
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

export const GRANTED = {
  take: () => Promise.resolve(() => {}),
  refused: () => {},
  run: async (act) => {
    await act();
  },
  press: (open) => open(),
};

export const PlaceContext = createContext(GRANTED);
export const usePlace = () => useContext(PlaceContext);

// The place for a form that keeps no draft: taken while `open`, given back when the form closes or goes. `form`'s
// handlers are read as they are when asked: editingPlace.takePlace's, and `refused()` for a place another window has.
// Answers `retake()`, which asks again for a form that stayed open without the place; for a press, not an effect.
export function usePlaceWhile(open, form) {
  const place = usePlace();
  const formRef = useRef(form);
  formRef.current = form;
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!open) return undefined;
    let release = null;
    let over = false;
    place
      .take({
        saving: () => formRef.current.saving?.(),
        untouched: () => formRef.current.untouched?.() ?? true,
        putAway: () => formRef.current.putAway?.() ?? null,
      })
      .then((got) => {
        if (over) got?.();
        else if (got) release = got;
        else formRef.current.refused?.();
      });
    return () => {
      over = true;
      release?.();
    };
    // The place never changes; another take would give it up and ask again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, round]);
  return () => flushSync(() => setRound((current) => current + 1));
}
