// Phase 16 (SYNC-01, SYNC-02, D-11, D-14): Getting your copy, from a fresh device to Start. The words are
// getting-your-copy.html's (.planning/sketches/021-sync-in-the-bar), approved by Mark; library pieces only
// (COMP-01), so no control, heading or class of its own is drawn here. Plan 16-17 completes the other
// states (Couldn't finish, No connection, Sign in again, Update needed), the focus on the title and D-10's
// Ready.
//
// src/main.jsx is the one module that imports this file, and only inside the branch the build switch
// makes live, so a build made without SPRINKLES_CENTRAL holds none of it and none of src/central/ (review
// round 2 A23, F5). The Shell and the policy page reach the first copy through firstCopyContext.js, which
// imports nothing of the central code. The module does nothing at import beyond declaring: no client is
// made and nothing is called at the top level, so a build that never renders it can leave it out.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { runFirstCopy } from '../central/firstCopy.js';
import { FirstCopyContext } from './firstCopyContext.js';
import { StatePanel } from './library/StatePanel.jsx';
import { Button } from './library/Button.jsx';
import { TextLink } from './library/TextLink.jsx';

const WORKING_TITLE = 'Getting your copy';
const WORKING_BODY = 'Copying your recipes, versions and batches to this device. They take the place of what it held before.';
const READY_TITLE = 'Ready';
const READY_BODY = 'Your copy is on this device. Sprinkles now works without a connection.';
const POLICY_LINK = 'Privacy and network policy';

// What the Shell's polite region says (the board's Notes: "Said aloud"), through setSpoken.
const SPOKEN_WORKING = 'Getting your copy.';
const SPOKEN_READY = 'Ready. Sprinkles now works without a connection.';

const IDLE = { phase: 'idle', received: null, total: null, end: null };

// The run belongs to the provider, not to the panel: leaving the panel for /privacy in the middle of the
// copy and coming back shows the state the copy has reached, and the copy is not started a second time
// (D-11). `repository` is the app's own; `client`, `reload` and `runOptions` are injected by tests (the
// run's defaults are the app's own client, a full page load, and runFirstCopy's own settings).
export function FirstCopyProvider({
  repository,
  joined: joinedAtBoot,
  openedAt,
  client,
  reload = (url) => window.location.replace(url),
  runOptions,
  children,
}) {
  const [joined, markJoined] = useState(() => joinedAtBoot === true);
  const [panelAddress, setPanelAddress] = useState(null);
  const [spoken, setSpoken] = useState('');
  const [run, setRun] = useState(IDLE);
  const startedRef = useRef(false);

  // Begins the copy once per tab: a ref holds it through StrictMode's double effect and through a call
  // made while one is running. It starts only after main.jsx has opened the store and seeded the
  // reference tables, since this provider mounts after both, and never inside the database upgrade.
  const start = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    setRun({ phase: 'working', received: null, total: null, end: null });
    runFirstCopy({
      repository,
      client,
      ...runOptions,
      onProgress: ({ received, total }) => setRun((now) => ({ ...now, received, total })),
    }).then(
      (end) => setRun((now) => ({ ...now, phase: 'ended', end })),
      () => setRun((now) => ({ ...now, phase: 'ended', end: { end: 'stopped', kind: 'failed' } })),
    );
  }, [repository, client, runOptions]);

  const value = useMemo(
    () => ({
      central: true,
      joined,
      openedAt,
      panelAddress,
      spoken,
      run,
      start,
      markJoined: () => markJoined(true),
      setPanelAddress,
      setSpoken,
      reload,
      Panel: FirstCopyPanel,
    }),
    [joined, openedAt, panelAddress, spoken, run, start, reload],
  );
  return <FirstCopyContext value={value}>{children}</FirstCopyContext>;
}

export function FirstCopyPanel() {
  const { run, start, openedAt, markJoined, reload, setPanelAddress, setSpoken } = useContext(FirstCopyContext);
  const location = useLocation();
  const address = location.pathname + location.search + location.hash;

  useEffect(() => {
    start();
  }, [start]);

  // The address the panel stands on: the policy page's Back goes here (plan 16-17).
  useEffect(() => {
    setPanelAddress(address);
  }, [address, setPanelAddress]);

  const ready = run.end?.end === 'ready';
  useEffect(() => {
    if (ready) setSpoken(SPOKEN_READY);
    else if (run.phase !== 'idle') setSpoken(SPOKEN_WORKING);
  }, [ready, run.phase, setSpoken]);

  if (ready) {
    // Start marks the device joined and loads the address first opened afresh, so the catalog, the kept
    // draft names and every page's lists are read from the replaced store, with the full bar back (K48).
    return (
      <StatePanel
        title={READY_TITLE}
        body={READY_BODY}
        actions={
          <Button
            onClick={() => {
              markJoined();
              reload(openedAt);
            }}
          >
            Start
          </Button>
        }
      />
    );
  }
  return (
    <StatePanel
      title={WORKING_TITLE}
      body={WORKING_BODY}
      count={run.received === null ? null : `${run.received} of ${run.total}`}
      actions={<TextLink to="/privacy">{POLICY_LINK}</TextLink>}
    />
  );
}
