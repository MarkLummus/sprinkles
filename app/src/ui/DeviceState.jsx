// Phase 16 (STORE-04, D-08) and Phase 17 (SYNC-05, SYNC-06): what the app knows about this device against the
// central store. The provider makes the one sync engine of this mount (src/central/sync.js) and the value carries
// its state: whether the device is behind (asked once, when it opens, and again by a run), how many of its
// records wait to be sent (the engine's count, kept fresh by the store's change signal, so a Save in this tab moves
// it with no Import and no reload), and `run`, which asks the engine for a run. Nothing runs on its own here: the
// events that ask for a run are plan 17-13's.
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
import { devicePenVersionIds, openPenVersionIds, subscribeOpenPens } from './openPens.js';
import { withSignin } from './signinAddress.js';
import { flushAllKeptDrafts } from './useKeptDraft.js';

// Where the sign-in brings the maker back to: the page the button is on.
const SIGNIN_RETURN_ADDRESS = '/this-device';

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
  if (engineRef.current === null) {
    const config = { repository, openPens: devicePenVersionIds, tabPens: openPenVersionIds };
    if (client) config.client = client;
    if (sleep) config.sleep = sleep;
    engineRef.current = createSync(config);
    firstStateRef.current = engineRef.current.getState();
  }
  const engine = engineRef.current;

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
  // the value known. The engine makes its own read when it is made; this one lands over it.
  // The app opening is the first event that starts a run (SYNC-03, D-13): one run per mount, shared under
  // StrictMode's second effect by a ref, so what waits on a joined device is sent with no press (plan 17-13). It
  // starts once that first read has landed: a run's end re-counts what waits, and a re-read it overtook would
  // leave the value known with the engine's first, empty counts.
  const openRunRef = useRef(false);
  useEffect(() => {
    let live = true;
    engine.reread().then(
      () => {
        if (!live) return;
        setCounted(true);
        if (openRunRef.current) return;
        openRunRef.current = true;
        engine.run('open').catch(() => {});
      },
      () => {},
    );
    return () => {
      live = false;
    };
  }, [engine]);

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
  useEffect(() => {
    let before = openPenVersionIds();
    return subscribeOpenPens(() => {
      const after = openPenVersionIds();
      const closed = [...before].some((id) => !after.has(id));
      before = after;
      if (closed) engine.applyHeld().catch(() => {});
    });
  }, [engine]);

  const run = useCallback((reason) => engine.run(reason), [engine]);

  const signingInRef = useRef(false);
  const signIn = useCallback(async () => {
    if (signingInRef.current) return 'busy';
    signingInRef.current = true;
    try {
      const answer = await (client?.getState ?? getState)();
      if (!answer.ok && answer.kind === 'offline') {
        await engine.run('sign-in');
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
      await engine.run('sign-in');
      return 'ran';
    } finally {
      signingInRef.current = false;
    }
  }, [client, engine, navigate]);
  const behind = openBehind || sync.behind;
  const waiting = sync.waiting;
  const known = checked && counted;
  const value = useMemo(() => ({ behind, waiting, known, sync, run, signIn }), [behind, waiting, known, sync, run, signIn]);
  return <DeviceStateContext value={value}>{children}</DeviceStateContext>;
}
