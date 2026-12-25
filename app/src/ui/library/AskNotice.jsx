// The library AskNotice (Phase 17.1, D-15): the page notice that asks. The built PageNotice says one line
// and goes; this one has Buttons and stands until it is answered, so it has no timer. The caller places it
// in a .page-status-anchor, renders it only while it stands, and passes library Buttons as children, the
// way out first. It never prints. Every word is the caller's.
//
// Its words take focus only when the caller says so (after a press, not in a window that merely lost its
// place), once for the same words. Escape with focus inside is `onEscape`, and goes no further.
//
// `wordsState` is the stills' hook (the focus ring on the words), which a page never sets: a mount with it
// given moves no focus. A caller's className and style are not taken (COMP-01, D-07).
import { useEffect, useRef } from 'react';
import './base.css';
import './AskNotice.css';

export function AskNotice({ words, takesFocus = false, onEscape, wordsState, children }) {
  const wordsRef = useRef(null);
  const focusedWords = useRef(null);
  useEffect(() => {
    // Other words between two asks make the next ask a new one.
    if (focusedWords.current !== words) focusedWords.current = null;
    if (!takesFocus || wordsState !== undefined || focusedWords.current === words) return;
    focusedWords.current = words;
    wordsRef.current?.focus();
  }, [words, takesFocus, wordsState]);
  const handleKeyDown = (event) => {
    if (event.key !== 'Escape' || !onEscape) return;
    event.stopPropagation();
    onEscape();
  };
  return (
    <div className="sc-ask" role="group" aria-label={words} onKeyDown={handleKeyDown}>
      <p ref={wordsRef} className="sc-ring sc-ask__words" tabIndex={-1} data-state={wordsState}>
        {words}
      </p>
      <div className="sc-ask__acts">{children}</div>
    </div>
  );
}
