// Phase 15 (D-05 to D-08): the one owner of the service worker's lifecycle in the page. Framework-free
// and with no import at all, so no test needs an alias: main.jsx hands it registerSW from
// virtual:pwa-register. takeNewBuild below is the Update sequence plan 15-07 adds.
//
// The state is one frozen object, replaced on every change, so a snapshot read between two changes is
// the same object (a React store reads it as is). `waiting` is a new build installed and waiting;
// `controlledByNew` is that build having taken the page over.
//
// Nothing here reloads by itself. onNeedReload is supplied only so vite-plugin-pwa does not fall back to
// its own window.location.reload() when a new worker takes over (D-08: no tab ever reloads by itself);
// the one reload is takeNewBuild's, after the maker pressed Update in that tab.
//
// A tab the worker does not control is the first visit (sw.js claims no page) or a Shift-reload. No
// onNeedReload ever reaches it: vite-plugin-pwa calls it only from a `controlling` event with isUpdate
// set, and isUpdate is fixed when the worker registers (a controlled page only). So there the press waits
// for the new worker to be activated instead, then writes again and reloads, and a reload after that is
// served by the new build. WR-01, .planning/phases/15-sprinkles-opens-with-no-connection/15-REVIEW.md.
//
// The update function registerSW returns, as read from the installed vite-plugin-pwa 2.0.0
// (dist/client/build/register.js): `updateServiceWorker = async (_reloadPage = true) => ...`. The
// argument is ignored: it waits for the registration and posts SKIP_WAITING to the waiting worker,
// nothing else. onNeedReload is attached to the `controlling` event inside the waiting prompt (the same
// place onNeedRefresh is called), whatever the argument says. Call it with no argument or with true,
// never with false, so the call reads the same if a later version honours the argument as its name says.
const START = Object.freeze({ waiting: false, controlledByNew: false });

let snapshot = START;
let registration;
let updateWorker;
let detachChecks;
let controlledAtStart = false;
let taking;
const listeners = new Set();

function change(patch) {
  snapshot = Object.freeze({ ...snapshot, ...patch });
  for (const listener of [...listeners]) listener();
}

export function subscribeNewBuild(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function newBuildSnapshot() {
  return snapshot;
}

// Resolves true when the new build has taken the page over, false when `timeoutMs` pass first. The
// listener is in place before the update function is called, so a takeover that lands at once is not
// missed.
function untilControlledByNew(timeoutMs) {
  return new Promise((resolve) => {
    if (snapshot.controlledByNew) {
      resolve(true);
      return;
    }
    let unsubscribe;
    const timer = setTimeout(() => {
      unsubscribe();
      resolve(false);
    }, timeoutMs);
    unsubscribe = subscribeNewBuild(() => {
      if (!snapshot.controlledByNew) return;
      clearTimeout(timer);
      unsubscribe();
      resolve(true);
    });
  });
}

// Resolves true when the new build's worker is activated, so a reload is served by it, false when it goes
// redundant or `timeoutMs` pass first. The listener is in place before the update function is called, so
// an activation that lands at once is not missed. With no worker only the time limit runs.
function untilActivated(worker, timeoutMs) {
  return new Promise((resolve) => {
    if (worker?.state === 'activated') {
      resolve(true);
      return;
    }
    let onChange;
    const timer = setTimeout(() => {
      worker?.removeEventListener('statechange', onChange);
      resolve(false);
    }, timeoutMs);
    onChange = () => {
      if (worker.state !== 'activated' && worker.state !== 'redundant') return;
      clearTimeout(timer);
      worker.removeEventListener('statechange', onChange);
      resolve(worker.state === 'activated');
    };
    worker?.addEventListener('statechange', onChange);
  });
}

async function takeOnce({ flush, reload, timeoutMs }) {
  if (!snapshot.waiting && !snapshot.controlledByNew) return 'nothing';

  // D-05, RESEARCH Pattern 3, plan 15-13: flush() resolves true only when every kept draft's newest
  // record is in the store (a write still out, refused or failed answers false), so a true answer is
  // enough to let the page go. Anything else, a throw included, stops everything: no takeover, no reload.
  let written;
  try {
    written = (await flush()) === true;
  } catch {
    written = false;
  }
  if (!written) return 'flush-failed';

  // Another tab already took the build over: this tab keeps its offer until its own press, and the
  // press only has to write and reload. The reload runs in the continuation of the flush's true answer,
  // with nothing awaited between them, so no keystroke can land after the check.
  if (snapshot.controlledByNew) {
    reload();
    return 'reloaded';
  }

  // The offer came from the waiting worker. When none waits any more at the press, the build has already
  // activated (another tab's press, or every controlled tab closed), and registration.active is that worker.
  const taken = controlledAtStart
    ? untilControlledByNew(timeoutMs)
    : untilActivated(registration?.waiting ?? registration?.active, timeoutMs);
  // True or no argument, never false (see the header). It posts SKIP_WAITING to the waiting worker.
  Promise.resolve(updateWorker?.(true)).catch(() => {});
  if (!(await taken)) return 'timeout';

  // The worker took over while typing may have landed: write again, and reload only on a true answer,
  // in that same continuation.
  try {
    written = (await flush()) === true;
  } catch {
    written = false;
  }
  if (!written) return 'flush-failed';
  reload();
  return 'reloaded';
}

// The Update press (D-05): write every kept draft, ask the waiting worker to take over, wait for it to
// control the page (or, in a tab it did not control, to be activated), write again, and reload. Returns
// 'nothing' (no build waits), 'flush-failed' (a kept draft was not written, so nothing took over or
// reloaded), 'timeout' (the new worker did not take over or activate within timeoutMs) or 'reloaded'. One call at a time: a call while one is out adopts it, so two presses
// before the busy state shows never post SKIP_WAITING twice or start two time limits. The lock clears on
// every result but 'reloaded', and stop() clears it.
export async function takeNewBuild({ flush, reload = () => globalThis.location.reload(), timeoutMs = 10000 }) {
  if (taking) return taking;
  const run = takeOnce({ flush, reload, timeoutMs });
  taking = run;
  try {
    const result = await run;
    if (result !== 'reloaded' && taking === run) taking = undefined;
    return result;
  } catch (error) {
    if (taking === run) taking = undefined;
    throw error;
  }
}

// Registers the worker once. Returns stop(), which puts everything back (for tests).
//
// The page also asks the browser for a new build when the tab becomes visible again and when the device
// comes back online (D-07: no dismiss and no timer). There is no timer on purpose: a poll would make
// requests the maker did not cause. The browser also checks on its own at every navigation. After the
// sign-in session has run out the check fails and the old worker stays (RESEARCH Pitfall 7), which is
// why a rejection is caught and nothing more.
export function startNewBuildWatch(
  registerSW,
  { doc = globalThis.document, win = globalThis.window, nav = globalThis.navigator } = {},
) {
  // This is the fact workbox-window reads as isUpdate when it registers (workbox-window 7.4.1,
  // build/workbox-window.dev.mjs:528). It decides whether onNeedReload can ever be called. sw.js claims no
  // page, so it cannot change while the page is open.
  controlledAtStart = Boolean(nav?.serviceWorker?.controller);
  function checkForNewBuild() {
    try {
      Promise.resolve(registration?.update()).catch(() => {});
    } catch {
      // The check is best-effort.
    }
  }
  function onVisibility() {
    if (doc.visibilityState === 'visible') checkForNewBuild();
  }
  function attachChecks() {
    detachChecks?.();
    doc?.addEventListener('visibilitychange', onVisibility);
    win?.addEventListener('online', checkForNewBuild);
    detachChecks = () => {
      doc?.removeEventListener('visibilitychange', onVisibility);
      win?.removeEventListener('online', checkForNewBuild);
      detachChecks = undefined;
    };
  }

  updateWorker = registerSW({
    immediate: true,
    onNeedRefresh() {
      change({ waiting: true });
    },
    onNeedReload() {
      change({ controlledByNew: true });
    },
    onRegisteredSW(_url, current) {
      registration = current;
      attachChecks();
    },
    onRegisterError() {},
  });
  return function stop() {
    detachChecks?.();
    controlledAtStart = false;
    snapshot = START;
    registration = undefined;
    updateWorker = undefined;
    taking = undefined;
    listeners.clear();
  };
}
