// The library In-place choice (Phase 13, COMP-01): a question answered where it was asked, with no dialog
// and no scrim. The caller renders it under the Button that asked and leaves it out of the markup when it
// is closed; it puts focus on its Block heading once on mount. Each warning leads with the Status mark its
// caller names for that line (the board: the exclamation mark for changes not sent, the offline mark for no
// connection), then its words in ink. The caller's Buttons sit in a button row in the caller's order
// (Cancel first). Every word is the caller's (D-16); a caller chooses words and marks, never a class or a
// style (D-07); an unknown mark throws through StatusMark.
//
// `questionState` is the stills' hook (the board's focused question), which a page never sets: a still sits
// in an inert stage and never takes real focus, so a mount with it given moves none.
import { useEffect, useRef } from 'react';
import './InPlaceChoice.css';
import { Actions } from './Actions.jsx';
import { Heading } from './Heading.jsx';
import { StatusMark } from './StatusMark.jsx';

// className and style are taken out and never applied (COMP-01, D-07).
// eslint-disable-next-line no-unused-vars
export function InPlaceChoice({ question, questionState, warnings = [], onCancel, children, className, style }) {
  const questionRef = useRef(null);
  useEffect(() => {
    if (questionState === undefined) questionRef.current?.focus();
    // Once on mount: a later render never pulls focus back to the question.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const handleKeyDown = (event) => {
    if (event.key !== 'Escape' || !onCancel) return;
    event.stopPropagation();
    onCancel();
  };
  return (
    <div className="sc-choice" onKeyDown={handleKeyDown}>
      <Heading kind="block" ref={questionRef} data-state={questionState}>
        {question}
      </Heading>
      {warnings.map((warning) => (
        <p className="sc-choice__warn" key={warning.text}>
          <StatusMark kind={warning.mark} />
          <span>{warning.text}</span>
        </p>
      ))}
      <Actions>{children}</Actions>
    </div>
  );
}
