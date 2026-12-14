// Phase 16 (SYNC-01, SYNC-02, D-11, D-14): Getting your copy, from a fresh device to Start. The words are
// getting-your-copy.html's and getting-your-copy-additions.html's (.planning/sketches/021-sync-in-the-bar),
// approved by Mark; library pieces only (COMP-01), so no control, heading or class of its own is drawn
// here. Every way the copy can end has its state (plan 16-17): Couldn't finish, No connection (D-12),
// Sign in again (D-13), Update needed through the one Update, Ready with or without the offline sentence
// (D-10), and the title takes focus on arrival and on each change of state (decision 30).
//
// src/main.jsx is the one module that imports this file, and only inside the branch the build switch
// makes live, so a build made without SPRINKLES_CENTRAL holds none of it and none of src/central/ (review
// round 2 A23, F5). The Shell and the policy page reach the first copy through firstCopyContext.js, which
// imports nothing of the central code. The module does nothing at import beyond declaring: no client is
// made and nothing is called at the top level, so a build that never renders it can leave it out.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { getState } from '../central/client.js';
import { runFirstCopy } from '../central/firstCopy.js';
import { FirstCopyContext } from './firstCopyContext.js';
import { useShellUpdate } from './shellUpdate.js';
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
const SIGNED_OUT_TITLE = 'Sign in again';
const SIGNED_OUT_BODY = 'Your sign-in ran out. Nothing was changed on this device. Sign in, then your copy comes.';
const TOO_OLD_TITLE = 'Update needed';
const TOO_OLD_BODY = 'This device has an older Sprinkles. Update it, then your copy comes.';
const TOO_OLD_BODY_NOT_YET = 'This device has an older Sprinkles. Update shows in the bar when it is ready, then your copy comes.';
const POLICY_LINK = 'Privacy and network policy';

// What the Shell's polite region says (the board's Notes: "Said aloud"). FirstCopyProvider derives the line
// from the run's state, so it follows the copy on every address, the policy page included, and each state is
// said once (review K56; bug-copy-end-not-said-on-policy-page).
const SPOKEN_WORKING = 'Getting your copy.';
const SPOKEN_READY = 'Ready. Sprinkles now works without a connection.';
const SPOKEN_READY_PLAIN = 'Ready.';
const SPOKEN_STOPPED = "Couldn't finish.";
const SPOKEN_NO_CONNECTION = 'No connection.';
const SPOKEN_SIGNED_OUT = 'Sign in again.';

// The ends a maker can run again: Try again (and, later, Sign in) begin a new run only from one of these.
const RETRYABLE = ['stopped', 'noConnection', 'signedOut'];

// D-13: the address a device comes back to after signing in again carries a signin parameter, so the service
// worker (sw/routes.js, isSignInReturn) leaves that one navigation to the network, where Access answers it.
// The app takes the parameter off as soon as it starts: the provider leaves it out of openedAt, and the panel
// takes it off the router's own location (review round 2 A47, A48); on a device that has its copy, where no
// panel stands, SigninOff does (audit claim 5).
function dropSignin(search) {
  const kept = search
    .replace(/^\?/, '')
    .split('&')
    .filter((part) => part !== '' && part !== 'signin' && !part.startsWith('signin='));
  return kept.length > 0 ? `?${kept.join('&')}` : '';
}

// Splits an address into its path, search and hash, so a parameter is added or taken off the search alone.
function partsOf(address) {
  const hashAt = address.indexOf('#');
  const hash = hashAt === -1 ? '' : address.slice(hashAt);
  const beforeHash = hashAt === -1 ? address : address.slice(0, hashAt);
  const searchAt = beforeHash.indexOf('?');
  return {
    path: searchAt === -1 ? beforeHash : beforeHash.slice(0, searchAt),
    search: searchAt === -1 ? '' : beforeHash.slice(searchAt),
    hash,
  };
}

function withoutSignin(address) {
  if (typeof address !== 'string') return address;
  const { path, search, hash } = partsOf(address);
  return path + dropSignin(search) + hash;
}

function withSignin(address) {
  const { path, search, hash } = partsOf(address);
  const kept = dropSignin(search);
  return `${path}${kept === '' ? '?signin' : `${kept}&signin`}${hash}`;
}

// A device that has its copy shows no panel, so the panel's effect never runs there. This takes the signin
// parameter off the router's own location on that device, by replace, keeping the path, the rest of the
// search and the hash. The Shell renders it from the context (bug-signin-marker-stays-when-joined, audit claim 5).
function SigninOff() {
  const location = useLocation();
  const navigate = useNavigate();
  const search = dropSignin(location.search);
  useEffect(() => {
    if (search !== location.search) navigate(location.pathname + search + location.hash, { replace: true });
  }, [search, location.search, location.pathname, location.hash, navigate]);
  return null;
}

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
  // Start's reload sets the address first opened on the page's own history entry, then loads the page
  // afresh: a replace to the address the page already stands at is only a jump within the page when that
  // address has a #, and loads nothing (16-REVIEW.md WR-02).
  reload = (url) => {
    window.history.replaceState(window.history.state, '', url);
    window.location.reload();
  },
  navigate = (url) => window.location.assign(url),
  limit = 200,
  runOptions,
  children,
}) {
  const [joined, markJoined] = useState(() => joinedAtBoot === true);
  const [panelAddress, setPanelAddress] = useState(null);
  const [run, setRun] = useState(IDLE);
  const startedRef = useRef(false);
  const runningRef = useRef(false);
  const lastEndRef = useRef(null);
  const signingInRef = useRef(false);
  const [signingIn, setSigningIn] = useState(false);
  const opened = useMemo(() => withoutSignin(openedAt), [openedAt]);
  const spoken = run.phase === 'idle' ? '' : SPOKEN[stateOf(run)];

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

  // Sign in (D-13) asks the central store's state first, so a press never leaves the page for nothing: no
  // connection turns the panel to No connection and the page stays; still signed out loads the address the
  // panel stands on with the signin parameter, from the network, so the maker comes back where they opened
  // the app; signed in again elsewhere (or any other answer) runs the copy, which ends where it ends.
  const signIn = useCallback(async () => {
    if (signingInRef.current) return;
    signingInRef.current = true;
    setSigningIn(true);
    try {
      const answer = await (client?.getState ?? getState)();
      if (!answer.ok && answer.kind === 'offline') finish({ end: 'noConnection' });
      else if (!answer.ok && answer.kind === 'signedOut') navigate(withSignin(panelAddress ?? '/'));
      else retry();
    } finally {
      signingInRef.current = false;
      setSigningIn(false);
    }
  }, [client, finish, navigate, panelAddress, retry]);

  const value = useMemo(
    () => ({
      central: true,
      joined,
      openedAt: opened,
      panelAddress,
      spoken,
      run,
      start,
      retry,
      signIn,
      signingIn,
      markJoined: () => markJoined(true),
      setPanelAddress,
      reload,
      Panel: FirstCopyPanel,
      SigninOff,
    }),
    [joined, opened, panelAddress, spoken, run, start, retry, signIn, signingIn, reload],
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
    case 'signedOut':
      return 'signedOut';
    case 'tooOld':
      return 'tooOld';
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
  signedOut: SPOKEN_SIGNED_OUT,
  // Update needed is said by the title taking focus; the standing "Getting your copy." would be false.
  tooOld: '',
};

export function FirstCopyPanel() {
  const { run, start, retry, signIn, signingIn, openedAt, markJoined, reload, setPanelAddress } = useContext(FirstCopyContext);
  const location = useLocation();
  const routerNavigate = useNavigate();
  const update = useShellUpdate();
  const search = dropSignin(location.search);
  const address = location.pathname + search + location.hash;
  const titleRef = useRef(null);

  useEffect(() => {
    start();
  }, [start]);

  // Back from the sign-in: take the signin parameter off the router's own location, so the router and the
  // address agree (history.replaceState would leave the router, made at module load, still holding it).
  useEffect(() => {
    if (search !== location.search) routerNavigate(address, { replace: true });
  }, [search, location.search, address, routerNavigate]);

  // The address the panel stands on: the policy page's Back goes here.
  useEffect(() => {
    setPanelAddress(address);
  }, [address, setPanelAddress]);

  const state = run.phase === 'idle' ? 'working' : stateOf(run);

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
  if (state === 'signedOut') {
    return (
      <StatePanel
        titleRef={titleRef}
        title={SIGNED_OUT_TITLE}
        body={SIGNED_OUT_BODY}
        actions={
          <>
            <Button busy={signingIn} onClick={signIn}>
              Sign in
            </Button>
            {policy}
          </>
        }
      />
    );
  }
  if (state === 'tooOld') {
    // Update is the bar's own, pressed through the Shell (K53): both read Updating together, a refusal is the
    // page notice once. Before the new build has arrived there is no button and the title holds focus.
    return (
      <StatePanel
        titleRef={titleRef}
        title={TOO_OLD_TITLE}
        body={update.shown ? TOO_OLD_BODY : TOO_OLD_BODY_NOT_YET}
        actions={
          update.shown ? (
            <Button busy={update.busy} onClick={update.press}>
              {update.busy ? 'Updating' : 'Update'}
            </Button>
          ) : null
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
