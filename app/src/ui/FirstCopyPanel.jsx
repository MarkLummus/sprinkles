// Phase 16 (SYNC-01, SYNC-02, D-11, D-14): Getting your copy, from a fresh device to Start. The words are
// getting-your-copy.html's and getting-your-copy-additions.html's (.planning/sketches/021-sync-in-the-bar),
// approved by Mark; library pieces only (COMP-01), so no control, heading or class of its own is drawn
// here. Every way the copy can end has its state (plan 16-17): Couldn't finish, No connection (D-12),
// Ready with or without the offline sentence (D-10), and the title takes focus on arrival and on each
// change of state (decision 30).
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
// D-10: where the app cannot be kept for use without a connection the second sentence is left out.
const READY_BODY_PLAIN = 'Your copy is on this device.';
const STOPPED_TITLE = "Couldn't finish";
const STOPPED_BODY = 'Nothing was changed on this device. Check the connection, then try again.';
const NO_CONNECTION_TITLE = 'No connection';
const NO_CONNECTION_BODY = 'Sprinkles needs a connection once, to get your copy. Nothing was changed on this device.';
const POLICY_LINK = 'Privacy and network policy';

// What the Shell's polite region says (the board's Notes: "Said aloud"), through setSpoken.
const SPOKEN_WORKING = 'Getting your copy.';
const SPOKEN_READY = 'Ready. Sprinkles now works without a connection.';
const SPOKEN_READY_PLAIN = 'Ready.';
const SPOKEN_STOPPED = "Couldn't finish.";
const SPOKEN_NO_CONNECTION = 'No connection.';

// The ends a maker can run again: Try again (and, later, Sign in) begin a new run only from one of these.
const RETRYABLE = ['stopped', 'noConnection', 'signedOut'];

const IDLE = { phase: 'idle', received: null, total: null, end: null };

// The run belongs to the provider, not to the panel: leaving the panel for /privacy in the middle of the
// copy and coming back shows the state the copy has reached, and the copy is not started a second time
// (D-11). `repository` is the app's own; `client`, `reload`, `limit` and `runOptions` are injected by tests
// (the run's defaults are the app's own client, a full page load, 200 records a page and runFirstCopy's own
// settings).
//
// Two ways in, kept apart (review round 2 A49): start() begins a run only when none has begun in this tab,
// so a panel mounting again after Back from /privacy shows the state reached and never runs again; retry()
// is the maker's own press (Try again), and begins a new run only when the last one ended in a state that
// has a way on.
export function FirstCopyProvider({
  repository,
  joined: joinedAtBoot,
  openedAt,
  client,
  reload = (url) => window.location.replace(url),
  limit = 200,
  runOptions,
  children,
}) {
  const [joined, markJoined] = useState(() => joinedAtBoot === true);
  const [panelAddress, setPanelAddress] = useState(null);
  const [spoken, setSpoken] = useState('');
  const [run, setRun] = useState(IDLE);
  const startedRef = useRef(false);
  const runningRef = useRef(false);
  const lastEndRef = useRef(null);

  const finish = useCallback((end) => {
    runningRef.current = false;
    lastEndRef.current = end;
    setRun((now) => ({ ...now, phase: 'ended', end }));
  }, []);

  // Runs the copy from after 0. It starts only after main.jsx has opened the store and seeded the
  // reference tables, since this provider mounts after both, and never inside the database upgrade.
  const begin = useCallback(() => {
    runningRef.current = true;
    lastEndRef.current = null;
    setRun({ phase: 'working', received: null, total: null, end: null });
    runFirstCopy({
      repository,
      client,
      limit,
      ...runOptions,
      onProgress: ({ received, total }) => setRun((now) => ({ ...now, received, total })),
    }).then(finish, () => finish({ end: 'stopped', kind: 'failed' }));
  }, [repository, client, limit, runOptions, finish]);

  const start = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    begin();
  }, [begin]);

  const retry = useCallback(() => {
    if (runningRef.current || !RETRYABLE.includes(lastEndRef.current?.end)) return;
    begin();
  }, [begin]);

  const value = useMemo(
    () => ({
      central: true,
      joined,
      openedAt,
      panelAddress,
      spoken,
      run,
      start,
      retry,
      markJoined: () => markJoined(true),
      setPanelAddress,
      setSpoken,
      reload,
      Panel: FirstCopyPanel,
    }),
    [joined, openedAt, panelAddress, spoken, run, start, retry, reload],
  );
  return <FirstCopyContext value={value}>{children}</FirstCopyContext>;
}

// What the panel is showing, from the end the run reached.
function stateOf(run) {
  if (run.end === null) return 'working';
  switch (run.end.end) {
    case 'ready':
      return run.end.offline === true ? 'ready' : 'readyPlain';
    case 'noConnection':
      return 'noConnection';
    default:
      return 'stopped';
  }
}

const SPOKEN = {
  working: SPOKEN_WORKING,
  ready: SPOKEN_READY,
  readyPlain: SPOKEN_READY_PLAIN,
  stopped: SPOKEN_STOPPED,
  noConnection: SPOKEN_NO_CONNECTION,
};

export function FirstCopyPanel() {
  const { run, start, retry, openedAt, markJoined, reload, setPanelAddress, setSpoken } = useContext(FirstCopyContext);
  const location = useLocation();
  const address = location.pathname + location.search + location.hash;
  const titleRef = useRef(null);

  useEffect(() => {
    start();
  }, [start]);

  // The address the panel stands on: the policy page's Back goes here.
  useEffect(() => {
    setPanelAddress(address);
  }, [address, setPanelAddress]);

  const state = run.phase === 'idle' ? 'working' : stateOf(run);

  // The region says each state once, politely, through the provider (review K56).
  useEffect(() => {
    if (run.phase !== 'idle') setSpoken(SPOKEN[state]);
  }, [state, run.phase, setSpoken]);

  // The title takes focus on arrival and on each change of state (decision 30); Back from the policy page
  // is an arrival, so the state is said again.
  useEffect(() => {
    titleRef.current?.focus();
  }, [state]);

  const policy = <TextLink to="/privacy">{POLICY_LINK}</TextLink>;
  const tryAgain = <Button onClick={retry}>Try again</Button>;

  if (state === 'ready' || state === 'readyPlain') {
    // Start marks the device joined and loads the address first opened afresh, so the catalog, the kept
    // draft names and every page's lists are read from the replaced store, with the full bar back (K48).
    return (
      <StatePanel
        titleRef={titleRef}
        title={READY_TITLE}
        body={state === 'ready' ? READY_BODY : READY_BODY_PLAIN}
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
  if (state === 'stopped') {
    return (
      <StatePanel
        titleRef={titleRef}
        title={STOPPED_TITLE}
        body={STOPPED_BODY}
        actions={
          <>
            {tryAgain}
            {policy}
          </>
        }
      />
    );
  }
  if (state === 'noConnection') {
    return (
      <StatePanel
        titleRef={titleRef}
        title={NO_CONNECTION_TITLE}
        body={NO_CONNECTION_BODY}
        actions={
          <>
            {tryAgain}
            {policy}
          </>
        }
      />
    );
  }
  return (
    <StatePanel
      titleRef={titleRef}
      title={WORKING_TITLE}
      body={WORKING_BODY}
      count={run.received === null ? null : `${run.received} of ${run.total}`}
      actions={policy}
    />
  );
}
