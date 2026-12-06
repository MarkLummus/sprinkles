// Phase 15 (D-05 to D-08): the one owner of the service worker's lifecycle in the page. Framework-free
// and with no import at all, so no test needs an alias: main.jsx hands it registerSW from
// virtual:pwa-register. Plan 15-07 adds the Update sequence here.
//
// The state is one frozen object, replaced on every change, so a snapshot read between two changes is
// the same object (a React store reads it as is). `waiting` is a new build installed and waiting;
// `controlledByNew` is that build having taken the page over.
//
// Nothing here reloads. onNeedReload is supplied only so vite-plugin-pwa does not fall back to its own
// window.location.reload() when a new worker takes over (D-08: no tab ever reloads by itself).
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

// Registers the worker once. Returns stop(), which puts everything back (for tests).
export function startNewBuildWatch(registerSW) {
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
    },
    onRegisterError() {},
  });
  return function stop() {
    snapshot = START;
    registration = undefined;
    updateWorker = undefined;
    listeners.clear();
  };
}
