// Phase 16 (STORE-04, D-08): what the app knows about this device against the central store: whether it is
// behind (asked once, when it opens) and how many of its records wait to be sent (kept fresh by the store's
// change signal, so a Save in this tab moves the count with no Import and no reload).
//
// src/main.jsx is the one module that imports this file, and mounts it only in a build with the central
// store and only on a device that has joined, so a default build never asks /api/state (review round 2 F8,
// A27, F9). The Shell and the This device page read the value through deviceStateContext.js, which imports
// nothing of the central code. The module does nothing at import beyond declaring. The value also says
// whether both answers are in (`known`), so the This device page never says "Up to date" before the check
// has answered (sketch 021 decision 9).
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { checkOnOpen } from '../central/deviceState.js';
import { repository as appRepository } from '../store/repository.js';
import { DeviceStateContext } from './deviceStateContext.js';

// `repository` is the app's own unless a test hands in one over its own database; `client` likewise
// (checkOnOpen's default is the app's own client).
export function DeviceStateProvider({ repository = appRepository, client, children }) {
  const [behind, setBehind] = useState(false);
  const [waiting, setWaiting] = useState(0);
  const [checked, setChecked] = useState(false);
  const [counted, setCounted] = useState(false);
  // The one open-time check, held in a ref so StrictMode's double effect shares it: one request per mount.
  const checkRef = useRef(null);

  // The third argument is the server snapshot: without it a two-argument call throws "Missing
  // getServerSnapshot" under renderToStaticMarkup (review K51; round 2 F8).
  const revision = useSyncExternalStore(repository.subscribeStoreChange, repository.storeChangeRevision, () => 0);

  useEffect(() => {
    let live = true;
    checkRef.current ??= checkOnOpen({ client });
    checkRef.current.then(
      (answer) => {
        if (!live) return;
        if (answer === 'behind') setBehind(true);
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

  useEffect(() => {
    let live = true;
    repository.waitingCount().then(
      (count) => {
        if (!live) return;
        setWaiting(count);
        setCounted(true);
      },
      () => {},
    );
    return () => {
      live = false;
    };
  }, [repository, revision]);

  const known = checked && counted;
  const value = useMemo(() => ({ behind, waiting, known }), [behind, waiting, known]);
  return <DeviceStateContext value={value}>{children}</DeviceStateContext>;
}
