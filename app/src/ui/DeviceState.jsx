// Phase 16 (STORE-04, D-08) and Phase 17 (SYNC-05, SYNC-06): what the app knows about this device against the
// central store. The provider makes the one sync engine of this mount (src/central/sync.js) and the value carries
// its state: whether the device is behind (asked once, when it opens, and again by a run), how many of its
// records wait to be sent (the engine's count, kept fresh by the store's change signal, so a Save in this tab moves
// it with no Import and no reload), and `run`, which asks the engine for a run.
//
// A run starts on these events and no others (SYNC-03 to SYNC-05, D-13, roadmap decision 7; plan 17-13): the app
// opening (once per mount, after the engine's first read of the device), the browser's online event, the page
// becoming visible again (visibilitychange to visible, and pageshow from the back-forward cache), a click or a touch
// into the window (Mark's yes of 2026-12-24 and 2026-12-27), one second after the last store change, the press of Send
// now, and one timer that tries again. A click or a touch is a pointerdown or the window getting focus: iPadOS sends no
// focus when both windows are in sight (seen in the iPad Simulator 2026-12-27). It asks for a run in a visible page,
// one second later or, sooner than 10 s after the last run's start, when those 10 s are over; it asks for nothing while
// a run is out or in the first second after one started, which that run answers, or before the open run. The other
// events start a run at once. The offline event starts nothing (the Shell redraws on it). A run that did not take in a
// Save or a Clear made during it, or that ends ok with something it had not sent, is followed by one debounced run,
// whatever way it ended, so a Save or a Clear made during a run goes out.
// The timer is armed by a run that ends Offline, failed, updating or busy (another window was syncing), and by a Save
// or a Clear made in another window of the device. It waits RETRY_WAITS_MS and runs only in a visible page. When it
// fires it runs if the device is Offline or the last run failed, and otherwise only while a Save or a Clear is unsent.
// The series ends on a run that goes through or ends signed out or too old, and on a hidden page. A window relies on
// its own clock and not on another's message, since a closed window says nothing. Mark accepted a try again after an
// Offline end on 2026-12-20 (bug-sync-airplane-off-does-not-send), amending D-13, and on 2026-12-26 that it covers
// these cases too, with nothing waiting while Offline.
//
// A held change is let in when this tab's pen for it closes, and when the window that held it goes (the tab-lock
// watch: another window's life lock is let go, 261220-pyf). Neither asks for a run or makes a request, but a change
// that lands raises the store's change signal, which starts a run a second later if none is out. A Save or a Clear
// made in another window of the device starts no debounce here: that window sends it, and this one only reads again
// unless it is still unsent when the timer fires.
//
// src/main.jsx is the one module that imports this file, and mounts it only in a build with the central
// store and only on a device that has joined, so a default build never asks /api/state (review round 2 F8,
// A27, F9). The Shell and the This device page read the value through deviceStateContext.js, which imports
// nothing of the central code. The module does nothing at import beyond declaring. The value also says
// whether both answers are in (`known`), so the This device page never says "Up to date" before the check
// has answered (sketch 021 decision 9).
//
// `signIn` is the press of Sign in again (SIGN-04, plan 17-11), kept here so the page imports no central code. It
// asks /api/state first, so a press never leaves the page for nothing: no connection runs the engine once (its
// own end sets Offline, N29); a sign-in still out writes every kept draft and, only when that answers true, leaves
// for the sign-in page with the signin parameter, so the maker comes back to /this-device (K57); any other answer
// is a run. It answers 'left', 'flush-failed', 'offline', 'ran', or 'busy' for a press while one is in hand, and it
// never discards a waiting change or a draft. `navigate` is injectable for tests.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { getState } from '../central/client.js';
import { checkOnOpen } from '../central/deviceState.js';
import { createSync } from '../central/sync.js';
import { repository as appRepository } from '../store/repository.js';
import { DeviceStateContext } from './deviceStateContext.js';
import { devicePenVersionIds, holdTabLock, openPenVersionIds, subscribeOpenPens, whenAnotherTabCloses } from './openPens.js';
import { withSignin } from './signinAddress.js';
import { flushAllKeptDrafts } from './useKeptDraft.js';

// Where the sign-in brings the maker back to: the page the button is on.
const SIGNIN_RETURN_ADDRESS = '/this-device';

// One second after the last store change.
const DEBOUNCE_MS = 1000;
// A click or a touch this soon after a run's start asks for nothing: it came with a return, and that run answers it.
const ENTRY_SAME_MS = 1000;
// The least time from a run's start to the run a click or a touch asks for, so that steady tapping stays cheap.
const ENTRY_APART_MS = 10000;

// The waits of the try again, each counted from the end of the last run. A run's own tries already cover the first 4 s
// or so after an event (0, 1 s, 3 s), so 5 s puts the first try about 9 s after the event: the window Wi-Fi needs to
// come back. The waits double, so a connection that is back is found quickly and a long outage stays cheap, and the
// last wait repeats: a device whose connection is back with someone looking at it sends within about a minute. There is
// no limit on the number of tries, since a limit would leave changes unsent with nothing trying. One window in sight
// settles at under one run a minute and a hidden one runs none; the Web Lock keeps two windows apart. One timer serves
// this and the debounce, never two.
const RETRY_WAITS_MS = [5000, 10000, 20000, 40000, 60000];
// The ends a try again follows. ok has nothing left to do, and a try cannot mend signedOut or tooOld.
const TRIED_AGAIN = ['offline', 'failed', 'updating', 'busy'];

// What starts runs for one engine: the one timer (the debounce, the check a click or a touch asks for, or the try
// again, never two). Every run it starts clears a timer that waits, since that run does what the timer would and, unless
// the try again started it, starts the series over. A debounce replaces whatever waits. A click or a touch gives way to
// a waiting debounce or check and replaces a try again, which stops when nothing is unsent and so is no check. What the
// try again does is judged when it fires and not when it is armed: by the engine's state and then by what the store
// holds unsent (a Clear is not in the engine's count). Nothing is scheduled once it has been let go of (the provider
// unmounted).
function makeRunner(engine, repository) {
  let timer = null;
  // What the timer waits for: 'change', 'retry' or 'entry'.
  let waitsFor = null;
  let step = 0;
  let active = false;
  // When the last run of this window started, by performance.now(), which a changed clock can't move.
  let startedAt = null;
  const clear = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    waitsFor = null;
  };
  const visible = () => typeof document === 'undefined' || document.visibilityState === 'visible';
  function schedule(reason = 'change', wait = DEBOUNCE_MS) {
    if (!active) return;
    clear();
    waitsFor = reason;
    timer = setTimeout(() => {
      timer = null;
      start(reason).catch(() => {});
    }, wait);
  }
  // A click or a touch into the window. The wait is never under the debounce's, so a form the press opens holds its
  // pen before a change can arrive.
  function enter() {
    if (waitsFor === 'change' || waitsFor === 'entry' || startedAt === null || engine.getState().running) return;
    const since = performance.now() - startedAt;
    if (since >= ENTRY_SAME_MS) schedule('entry', Math.max(DEBOUNCE_MS, ENTRY_APART_MS - since));
  }
  const unsent = async () => {
    try {
      return (await repository.waitingCount()) > 0 || (await repository.pendingClears()).length > 0;
    } catch {
      return true;
    }
  };
  // The try again: the next wait of the series, armed only when no timer waits.
  function tryLater() {
    if (!active || timer !== null || !visible()) return;
    const wait = RETRY_WAITS_MS[Math.min(step, RETRY_WAITS_MS.length - 1)];
    step += 1;
    waitsFor = 'retry';
    timer = setTimeout(async () => {
      timer = null;
      waitsFor = null;
      const { offline, failed } = engine.getState();
      if (!offline && !failed && !(await unsent())) step = 0;
      else if (timer === null && visible()) start('retry').catch(() => {});
    }, wait);
  }
  function start(reason) {
    startedAt = performance.now();
    clear();
    if (reason !== 'retry') step = 0;
    return engine.run(reason).then((result) => {
      if (result.newWork) schedule();
      else if (TRIED_AGAIN.includes(result.end)) tryLater();
      else step = 0;
      return result;
    });
  }
  return {
    start,
    enter,
    schedule,
    tryLater,
    hold() {
      active = true;
    },
    // The page went hidden: a waiting try again or check goes (a screen lock hides the page; the return makes its own
    // check); a waiting debounce stays.
    hidden() {
      if (waitsFor === 'change') return;
      clear();
      step = 0;
    },
    release() {
      active = false;
      clear();
    },
  };
}

// `repository` is the app's own unless a test hands in one over its own database; `client` likewise
// (checkOnOpen's and the engine's default is the app's own client).
// `sleep` is the engine's wait between the tries of a request, injectable so a test need not wait out the real one.
export function DeviceStateProvider({ repository = appRepository, client, sleep, navigate = (url) => window.location.assign(url), children }) {
  const [openBehind, setOpenBehind] = useState(false);
  const [checked, setChecked] = useState(false);
  const [counted, setCounted] = useState(false);
  // The one open-time check, held in a ref so StrictMode's double effect shares it: one request per mount.
  const checkRef = useRef(null);
  // The one engine of this mount. Every tab's pens guard a pull (openPens), and this tab's pens are read by the
  // repository at each record's decision (tabPens, A25).
  const engineRef = useRef(null);
  const firstStateRef = useRef(null);
  // Whether the page was loaded at the return from the sign-in page (the signin marker). Read in this first render and
  // not in an effect, because SigninOff, a child, takes the marker off the address in its own effect, and React runs
  // child effects before the parent's.
  const returnedFromSigninRef = useRef(null);
  if (returnedFromSigninRef.current === null) {
    returnedFromSigninRef.current = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('signin');
  }
  if (engineRef.current === null) {
    const config = { repository, openPens: devicePenVersionIds, tabPens: openPenVersionIds };
    if (client) config.client = client;
    if (sleep) config.sleep = sleep;
    engineRef.current = createSync(config);
    firstStateRef.current = engineRef.current.getState();
  }
  const engine = engineRef.current;
  const runner = useMemo(() => makeRunner(engine, repository), [engine, repository]);

  // The third argument is the server snapshot: without it a two-argument call throws "Missing
  // getServerSnapshot" under renderToStaticMarkup (review K51; round 2 F8).
  const sync = useSyncExternalStore(engine.subscribe, engine.getState, () => firstStateRef.current);

  useEffect(() => {
    let live = true;
    checkRef.current ??= checkOnOpen({ client });
    checkRef.current.then(
      (answer) => {
        if (!live) return;
        if (answer === 'behind') setOpenBehind(true);
        setChecked(true);
      },
      () => {
        if (live) setChecked(true);
      },
    );
    return () => {
      live = false;
    };
    // Asked once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The engine's first read of the counts, the device row's stored failed state and its times: the one that makes
  // the value known. The engine makes its own read when it is made; this one lands over it. The opening read also
  // takes the sign-in state the last run found, so a reload while signed out shows Sign in again from the first known
  // state, except on the return from the sign-in page, which must not show it before its open run has ended.
  // The app opening is the first event that starts a run (SYNC-03, D-13): one run per mount, shared under
  // StrictMode's second effect by a ref, so what waits on a joined device is sent with no press (plan 17-13). It
  // starts once that first read has landed: a run's end re-counts what waits, and a re-read it overtook would
  // leave the value known with the engine's first, empty counts.
  const openRunRef = useRef(false);
  useEffect(() => {
    let live = true;
    engine.reread({ opening: !returnedFromSigninRef.current }).then(
      () => {
        if (!live) return;
        setCounted(true);
        if (openRunRef.current) return;
        openRunRef.current = true;
        runner.start('open').catch(() => {});
      },
      () => {},
    );
    return () => {
      live = false;
    };
  }, [engine, runner]);

  // The events after the first: the online event, the page becoming visible, and a second after a store change. The
  // engine's own writes during a run raise the store's change signal too, so a change that comes while a run is in
  // progress starts no debounce (T-17-36); a Save or a Clear made then is in the run's newWork, on every end.
  // A Save or a Clear made in another window of the device (an event with otherTab true) starts no debounce here: that
  // window sends it, and this one only reads again (the engine's counts and the page's lists subscribe on their own).
  // It arms the try again, so it is sent from here if that window is closed or cannot send it.
  useEffect(() => {
    runner.hold();
    const go = (reason) => runner.start(reason).catch(() => {});
    const onOnline = () => go('online');
    const onVisibility = () => {
      if (document.visibilityState === 'visible') go('visible');
      else runner.hidden();
    };
    const onPageShow = (event) => {
      if (event.persisted) go('pageshow');
    };
    // Only a click or a touch waits or gives way. A return is never skipped for one just before it, whose run may
    // have ended busy.
    const onEnter = () => {
      if (document.visibilityState === 'visible') runner.enter();
    };
    window.addEventListener('focus', onEnter);
    window.addEventListener('pointerdown', onEnter, true);
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pageshow', onPageShow);
    const stopChange = repository.subscribeStoreChange((event) => {
      if (event?.otherTab === true) runner.tryLater();
      else if (!engine.getState().running) runner.schedule();
    });
    return () => {
      window.removeEventListener('focus', onEnter);
      window.removeEventListener('pointerdown', onEnter, true);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pageshow', onPageShow);
      stopChange();
      runner.release();
    };
  }, [engine, runner, repository]);

  // The engine is given back when the provider goes. StrictMode's simulated unmount and mount run in one
  // synchronous step, so the check waits a microtask and disposes only when no mount follows.
  const mounts = useRef(0);
  useEffect(() => {
    mounts.current += 1;
    return () => {
      mounts.current -= 1;
      queueMicrotask(() => {
        if (mounts.current === 0) engine.dispose();
      });
    };
  }, [engine]);

  // A pen closing lets its held change in: the engine applies what is no longer held, which raises its applied
  // revision (K48). The apply makes no request; the store change it raises may start a run, which is an event.
  // Each close is also counted, so the watch below is decided again with the pens this window has left.
  const [pensClosed, setPensClosed] = useState(0);
  useEffect(() => {
    let before = openPenVersionIds();
    return subscribeOpenPens(() => {
      const after = openPenVersionIds();
      const closed = [...before].some((id) => !after.has(id));
      before = after;
      if (!closed) return;
      setPensClosed((count) => count + 1);
      engine.applyHeld().catch(() => {});
    });
  }, [engine]);

  // This tab's life lock, for the provider's life, so another window can tell that this one has gone. Under
  // StrictMode's double effect the same name is let go and taken again.
  useEffect(() => holdTabLock(), []);

  // A pen held by another tab's window holds a change here too, and that window can go without its pen ever closing in
  // this one (a closed window). While the held list names a pen this tab does not hold itself, wait for another tab's
  // life lock to be let go, then let in what is no longer held. It is decided when the held list changes and when a
  // pen of this window closes, which can leave the list as it was with only another window holding (both had the
  // record open); the tabs waited for are those open then. Only a real close ends the wait; either of those two
  // starts it over and unmount aborts it. This asks for no run and makes no request, but a change that lands raises
  // the store's change signal, which starts a run a second later if none is out.
  const heldNames = sync.held;
  useEffect(() => {
    const mine = openPenVersionIds();
    const foreign = (heldNames ?? []).some((entry) => entry?.holder?.kind === 'pen' && !mine.has(entry.key));
    if (!foreign) return undefined;
    const controller = new AbortController();
    (async () => {
      while (!controller.signal.aborted) {
        if (!(await whenAnotherTabCloses({ signal: controller.signal }))) return;
        await engine.applyHeld().catch(() => {});
      }
    })();
    return () => controller.abort();
  }, [engine, heldNames, pensClosed]);

  // Every run asked for through the value (Send now, Check now) goes through the runner, so it clears a waiting debounce.
  const run = useCallback((reason) => runner.start(reason), [runner]);

  const signingInRef = useRef(false);
  const signIn = useCallback(async () => {
    if (signingInRef.current) return 'busy';
    signingInRef.current = true;
    try {
      const answer = await (client?.getState ?? getState)();
      if (!answer.ok && answer.kind === 'offline') {
        await runner.start('sign-in');
        return 'offline';
      }
      if (!answer.ok && answer.kind === 'signedOut') {
        let written = false;
        try {
          written = (await flushAllKeptDrafts()) === true;
        } catch {
          written = false;
        }
        if (!written) return 'flush-failed';
        navigate(withSignin(SIGNIN_RETURN_ADDRESS));
        return 'left';
      }
      await runner.start('sign-in');
      return 'ran';
    } finally {
      signingInRef.current = false;
    }
  }, [client, runner, navigate]);
  // What a recipe's page hears of the device's other tabs: each Save or Clear they make, as { otherTab: true,
  // recipeIds } (repository.js), and this tab's own Import, as recipeIds null (261225-041). It starts no run here; the
  // page reads again (useSyncNotice.js). Absent with no provider.
  const subscribeOtherTabs = useCallback(
    (listener) =>
      repository.subscribeStoreChange((event) => {
        if (event?.otherTab === true || event?.recipeIds === null) listener(event);
      }),
    [repository],
  );
  const behind = openBehind || sync.behind;
  const waiting = sync.waiting;
  const known = checked && counted;
  const value = useMemo(
    () => ({ behind, waiting, known, sync, run, signIn, subscribeOtherTabs }),
    [behind, waiting, known, sync, run, signIn, subscribeOtherTabs],
  );
  return <DeviceStateContext value={value}>{children}</DeviceStateContext>;
}
