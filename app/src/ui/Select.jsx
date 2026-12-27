import { useEffect, useRef } from 'react';

// How often the iPad's open list is checked for closing, in milliseconds.
const LIST_CHECK_MS = 100;

// iPadOS Safari sends a Mac user agent by default; only its touch screen tells
// it apart from a Mac. The iPhone is left out: its picker wheel can change the
// value while the wheel is still open, and moving focus then would close it.
function isIpad() {
  const { userAgent = '', maxTouchPoints = 0 } = globalThis.navigator ?? {};
  return /iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

// The :open pseudo-class (the list is showing). An engine without it throws,
// and then only a pick moves focus on.
function listIsOpen(select) {
  try {
    return select.matches(':open');
  } catch {
    return false;
  }
}

// The one shared select (D-19). tabIndex={0} sits after the prop spread, as on
// Button, Checkbox and Radio, so no caller can drop a menu out of the Tab order.
//
// bug-p12-tab-stuck-on-style-menu: on the iPad (iPadOS 27 Safari) a hardware
// Tab pressed while a select has focus never reaches the page, the same loss as
// from an input, and the select keeps focus after its list closes. So on the
// iPad, once the list closes, by a pick or without one, focus moves to the
// hidden stop right after the select. A Tab reaches the page from there and
// goes on to the next control; Shift+Tab goes back to the control before the
// select, as it would from the select itself, since the select still wears the
// ring (app.css). The stop is aria-hidden so a screen reader has nothing to
// announce there. Nothing moves on any other device. The device log and the
// reasoning: .planning/debug/resolved/tab-stuck-on-style-menu.md.
export function Select({ onChange, ...props }) {
  const selectRef = useRef(null);
  const stopRef = useRef(null);
  const watchRef = useRef(null);

  useEffect(() => () => clearInterval(watchRef.current), []);

  const moveToStop = () => {
    if (document.activeElement === selectRef.current) stopRef.current.focus({ preventScroll: true });
  };

  const handleFocus = () => {
    clearInterval(watchRef.current);
    if (!isIpad()) return;
    let wasOpen = false;
    watchRef.current = setInterval(() => {
      const open = listIsOpen(selectRef.current);
      if (wasOpen && !open) moveToStop();
      wasOpen = open;
    }, LIST_CHECK_MS);
  };

  const handleBlur = () => clearInterval(watchRef.current);

  const handleChange = (event) => {
    onChange?.(event);
    if (isIpad()) moveToStop();
  };

  // Shift+Tab from the stop: the select leaves the Tab order for this one key,
  // so the browser's own step back lands on the control before it.
  const handleStopKeyDown = (event) => {
    if (event.key !== 'Tab' || !event.shiftKey) return;
    const select = selectRef.current;
    select.tabIndex = -1;
    setTimeout(() => {
      select.tabIndex = 0;
    }, 0);
  };

  return (
    <>
      <select
        ref={selectRef}
        {...props}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        tabIndex={0}
      />
      <span
        ref={stopRef}
        className="visually-hidden select-stop"
        tabIndex={-1}
        aria-hidden="true"
        onKeyDown={handleStopKeyDown}
      />
    </>
  );
}
