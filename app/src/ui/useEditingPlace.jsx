// Phase 17.1 (D-03, D-09, D-11, D-15; board TR_Window): the Shell's one notice about another window, and the one action
// that was pressed. Used by the Shell only. It connects the editing place in every build and gives the pages
// PlaceContext's answers.
//
// The notice is one state: its words, the first button's label, `again` for Use it here, the address it belongs to and
// where focus goes back to. It goes by Cancel or Close, on a move to another address, and, asked once a second while
// it stands on a visible page, when no other window holds the place any more.
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { editingPlace } from './editingPlace.js';
import { flushAllKeptDrafts } from './useKeptDraft.js';
import { markNewWindow } from './openPens.js';
import { AskNotice } from './library/AskNotice.jsx';
import { Button } from './library/Button.jsx';

// The boards' words (TR_Window).
const USED_ELSEWHERE = 'Sprinkles is being used in another window. What is typed there is kept.';
const NOT_KEPT_STATUS = 'The other window couldn’t keep its draft. Save or cancel it there.';
// What the window that lost the place is told, by what its forms left, the strongest first.
const LOST_STATUS = [
  ['typed', 'Sprinkles is now being used in another window. What you typed is still here.'],
  ['draft', 'Sprinkles is now being used in another window. Your draft is kept.'],
  ['empty', 'Sprinkles is now being used in another window.'],
];
const LOOK_MS = 1000;

export function useEditingPlace({ pathname, say }) {
  const [shown, setShown] = useState(null);
  const shownRef = useRef(null);
  const countRef = useRef(0);
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const sayRef = useRef(say);
  sayRef.current = say;
  // The button or link of the last click: a mouse moves no focus to it in WebKit.
  const clickedRef = useRef(null);

  // Everything below reads refs only, so the pages can keep the first render's answers.
  function put(next) {
    shownRef.current = next;
    setShown(next);
  }

  // A notice of its own each time, so that pressing again focuses the words again.
  function ask(next) {
    countRef.current += 1;
    put({ id: countRef.current, before: document.activeElement, busy: false, ...next });
  }

  function giveFocusBack({ element, back, before }) {
    const target = element?.isConnected ? element : (back?.() ?? before);
    target?.focus?.();
  }

  function refused(again, { pressed = false, at = pathnameRef.current, back, element = clickedRef.current } = {}) {
    ask({ words: USED_ELSEWHERE, first: pressed ? 'Cancel' : 'Close', takesFocus: pressed, again, at, back, element: pressed ? element : null });
  }

  // `swapped` tells the act that it runs after Use it here, where the notice took the press's focus with it.
  async function run(act, swapped = false) {
    const element = clickedRef.current;
    const at = pathnameRef.current;
    let end;
    const ended = new Promise((resolve) => {
      end = resolve;
    });
    const release = await editingPlace.takePlace({ saving: () => ended });
    if (!release) {
      // A press the maker has moved away from says nothing.
      if (pathnameRef.current === at) refused(() => run(act, true), { pressed: true, at, element });
      return;
    }
    try {
      await act(swapped);
    } finally {
      end();
      release();
    }
  }

  // `open` draws what it opens at once, so that the form has asked for the place before anyone lets go of it.
  function press(open) {
    return editingPlace.seemsElsewhere() ? run(() => flushSync(open)) : flushSync(open);
  }

  function leave() {
    const mine = shownRef.current;
    put(null);
    if (mine) giveFocusBack(mine);
  }

  async function useItHere() {
    if (!shownRef.current) return;
    const mine = { ...shownRef.current, busy: true };
    put(mine);
    const release = await editingPlace.takeOver();
    // Cancelled, or the page was left, while the answer was out.
    if (shownRef.current !== mine) {
      release?.();
      return;
    }
    put(null);
    if (!release) {
      sayRef.current(NOT_KEPT_STATUS);
      giveFocusBack(mine);
      return;
    }
    try {
      await mine.again?.();
    } finally {
      release();
    }
  }

  function lost(left) {
    for (const [kind, words] of LOST_STATUS) {
      const one = left.find((entry) => entry.kind === kind);
      if (one) {
        ask({ words, first: 'Close', takesFocus: false, lost: true, again: one.again, at: one.at ?? pathnameRef.current });
        return;
      }
    }
  }

  const [value] = useState(() => ({ take: (form) => editingPlace.takePlace(form), refused, run, press }));

  // So that a Rename open in a window on an older build can be told from one of ours (openPens.js, D-19).
  useEffect(() => markNewWindow(), []);

  useEffect(() => {
    const clicked = (event) => {
      clickedRef.current = event.target.closest?.('button, a') ?? clickedRef.current;
    };
    const seen = () => {
      if (document.visibilityState === 'visible') editingPlace.look();
    };
    document.addEventListener('click', clicked, true);
    document.addEventListener('visibilitychange', seen);
    window.addEventListener('pagehide', editingPlace.leaving);
    window.addEventListener('pageshow', editingPlace.back);
    const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('sprinkles-edit') : null;
    const disconnect = editingPlace.connect({ channel, flush: flushAllKeptDrafts, onLost: lost });
    return () => {
      disconnect();
      document.removeEventListener('click', clicked, true);
      document.removeEventListener('visibilitychange', seen);
      window.removeEventListener('pagehide', editingPlace.leaving);
      window.removeEventListener('pageshow', editingPlace.back);
    };
    // lost reads refs only; one connection a mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (shownRef.current && shownRef.current.at !== pathname) put(null);
  }, [pathname]);

  const standing = shown !== null && !shown.busy;
  useEffect(() => {
    if (!standing) return undefined;
    const timer = setInterval(async () => {
      if (document.visibilityState !== 'visible') return;
      const mine = shownRef.current;
      await editingPlace.look();
      // Read, not subscribed to: a hint that was false already tells no listener.
      if (shownRef.current === mine && !editingPlace.seemsElsewhere()) put(null);
    }, LOOK_MS);
    return () => clearInterval(timer);
  }, [standing]);

  const notice = shown && (
    <AskNotice key={shown.id} words={shown.words} takesFocus={shown.takesFocus} onEscape={leave}>
      <Button variant="word" onClick={leave}>
        {shown.first}
      </Button>
      <Button busy={shown.busy} onClick={useItHere}>
        Use it here
      </Button>
    </AskNotice>
  );

  // The lost notice is drawn without taking focus, so the Shell's polite region says its words.
  return { value, notice, spoken: shown?.lost ? shown.words : '' };
}
