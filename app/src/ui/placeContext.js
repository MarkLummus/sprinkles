// Phase 17.1 (D-02, SYNC-06): what a page asks the editing place with. The Shell provides the real answers
// (useEditingPlace.jsx); with no Shell above, everything is granted, so a page alone in a test is as before.
//  - take(form): the place for a form, or null when another window has it. The answer is the call that gives it back;
//    a form's handlers are editingPlace.takePlace's.
//  - refused(again, { pressed, at, back }): draws the notice, with `again` for Use it here. `pressed`: the maker pressed
//    for it. `at`: the address the notice belongs to. `back`: the element that gets the focus when the pressed one has
//    been drawn anew.
//  - run(act): takes the place for as long as the act lasts; refused, the notice.
//  - press(open): opens at once when nothing seems to hold the place, else through run.
import { createContext, useContext } from 'react';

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
