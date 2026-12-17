// Phase 17 (SYNC-06, K50, A25): the pens this device has open. A pen (a version's editing form, a batch's amend
// form) registers its version's id while it is open, so a change pulled from another device for that version waits
// until the pen closes instead of landing under it.
//
// Two answers: openPenVersionIds() is this tab's set, read at the moment it is called (the repository calls it at
// each record's decision, so a pen opened an instant before a write is held); devicePenVersionIds() also asks the
// Web Locks of every tab of the device, so a pen open in another tab holds its version here too. The module
// imports nothing, so the pens reach the engine through the provider, never through the central code.
const LOCK_PREFIX = 'sprinkles-pen:';

// versionId -> { count, release }: how many pens hold the id in this tab, and the call that lets go of its lock.
const open = new Map();
const listeners = new Set();

function tellListeners() {
  for (const listener of [...listeners]) listener();
}

const locksNow = () => globalThis.navigator?.locks ?? null;

// The locks this tab asked for and has not yet seen settle: { released, settled }. `settled` is the promise of the
// request's own end. A lock this tab has let go of stays in the lock list until its request settles, so the list is
// asked for only after every let-go request here has settled (devicePenVersionIds).
const myLocks = new Set();

// Asks for the id's shared lock and holds it until `release` is called. A refused request is no pen the other tabs
// can see; this tab's set still holds the id, and the kept draft guards it from its first keystroke written.
function holdLock(versionId) {
  const locks = locksNow();
  if (!locks || typeof locks.request !== 'function') return () => {};
  const mine = { released: false, settled: Promise.resolve() };
  let letGo = () => {};
  const held = new Promise((resolve) => {
    letGo = resolve;
  });
  const forget = () => {
    myLocks.delete(mine);
  };
  try {
    mine.settled = Promise.resolve(locks.request(LOCK_PREFIX + versionId, { mode: 'shared' }, () => held)).then(
      forget,
      forget,
    );
    myLocks.add(mine);
  } catch {
    // The request was refused at once: this tab holds no lock to wait for.
  }
  return () => {
    mine.released = true;
    letGo();
  };
}

// Registers an open pen for a version and returns its own unregister. The id is in this tab's set before the
// function returns and before the lock is asked for (A25).
export function registerOpenPen(versionId) {
  let entry = open.get(versionId);
  if (entry) {
    entry.count += 1;
  } else {
    entry = { count: 1, release: () => {} };
    open.set(versionId, entry);
  }
  tellListeners();
  if (entry.count === 1) entry.release = holdLock(versionId);
  let done = false;
  return function unregisterOpenPen() {
    if (done) return;
    done = true;
    entry.count -= 1;
    if (entry.count > 0) return;
    if (open.get(versionId) === entry) open.delete(versionId);
    entry.release();
    tellListeners();
  };
}

// The version ids of the pens open in this tab now.
export function openPenVersionIds() {
  return new Set(open.keys());
}

// The version ids of the pens open in any tab of this device: this tab's set joined with every held sprinkles-pen
// lock. With no Web Locks it is this tab's set (K50).
export async function devicePenVersionIds() {
  const ids = openPenVersionIds();
  const locks = locksNow();
  if (!locks || typeof locks.query !== 'function') return ids;
  try {
    // A lock this tab has let go of still shows in the list until its request settles; wait for that, so a pen this
    // tab has just closed is no pen. Every listed pen lock then counts, this tab's own and every other tab's.
    await Promise.all([...myLocks].filter((mine) => mine.released).map((mine) => mine.settled));
    const snapshot = await locks.query();
    for (const lock of snapshot?.held ?? []) {
      if (typeof lock?.name === 'string' && lock.name.startsWith(LOCK_PREFIX)) ids.add(lock.name.slice(LOCK_PREFIX.length));
    }
  } catch {
    // The lock list could not be read; this tab's set stands.
  }
  return ids;
}

// Calls the listener after each change to this tab's set; returns the unsubscribe.
export function subscribeOpenPens(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
